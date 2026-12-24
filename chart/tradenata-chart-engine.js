/* ==================== TRADENATA IN-HOUSE CANVAS 2D CHART ENGINE ====================
 * 100% Custom Proprietary Rendering Engine for TradeNata (Zero Third-Party Chart Libs)
 * Features: HiDPI Retina Candlesticks, Volume Histogram, Multi-MA Overlays,
 * Cursor-Anchored Wheel Zoom, Smooth Pan, Vertical Price-Axis Scaling,
 * Smart Adaptive Time Axis, Crosshair Telemetry, & O(1) Real-time / Replay Updates.
 * ==================================================================================== */
(function (global) {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function niceStep(range, targetTicks) {
    if (!isFinite(range) || range <= 0) return 1;
    const rough = range / Math.max(2, targetTicks);
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / mag;
    let nice = 1;
    if (norm <= 1.2) nice = 1;
    else if (norm <= 2.2) nice = 2;
    else if (norm <= 3.2) nice = 2.5;
    else if (norm <= 7) nice = 5;
    else nice = 10;
    return nice * mag;
  }

  function bsearchTimeGE(arr, t) {
    let lo = 0, hi = arr.length - 1, ans = arr.length;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid].time >= t) { ans = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    return ans;
  }

  function fmtAxisTime(sec, spanSec) {
    const d = new Date(sec * 1000);
    const pad = n => String(n).padStart(2, '0');
    const yr = String(d.getUTCFullYear()).slice(2);
    const mo = MONTHS[d.getUTCMonth()];
    const day = pad(d.getUTCDate());
    const hh = pad(d.getUTCHours());
    const mm = pad(d.getUTCMinutes());
    if (spanSec > 86400 * 320) return `${mo} '${yr}`;
    if (spanSec > 86400 * 25)  return `${day} ${mo} '${yr}`;
    if (spanSec > 86400 * 2.5) return `${day} ${mo} ${hh}:${mm}`;
    return `${day} ${mo} ${hh}:${mm}`;
  }

  function fmtCrossTime(sec) {
    const d = new Date(sec * 1000);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }

  let pricePrecisionOverride = -1;
  function formatPrice(p) {
    if (!isFinite(p)) return '--';
    // konversi mata uang bila user memilih selain USD (sumbu, HUD, label drawing)
    var _cur = (typeof window !== 'undefined') ? window.TNCurrency : null;
    if (_cur && _cur.rate && _cur.rate !== 1) p = p * _cur.rate;
    if (pricePrecisionOverride >= 0) return p.toFixed(pricePrecisionOverride);
    const a = Math.abs(p);
    if (a >= 10000) return Math.round(p).toLocaleString('en-US');
    if (a >= 100)   return p.toFixed(2);
    if (a >= 1)     return p.toFixed(3);
    if (a >= 0.01)  return p.toFixed(5);
    return p.toFixed(7);
  }

  function fmtCompactVol(v) {
    const a = Math.abs(v);
    const s = v < 0 ? '-' : '';
    if (a >= 1e9) return s + (a / 1e9).toFixed(1) + 'B';
    if (a >= 1e6) return s + (a / 1e6).toFixed(1) + 'M';
    if (a >= 1e4) return s + Math.round(a / 1e3) + 'K';
    if (a >= 1e3) return s + (a / 1e3).toFixed(1) + 'K';
    if (a >= 10)  return s + Math.round(a);
    if (a >= 1)   return s + a.toFixed(1);
    if (a >= 0.01)return s + a.toFixed(2);
    return s + a.toFixed(3);
  }

  function createChart(container, initialOpts) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    container.innerHTML = '';
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const BOTTOM_AXIS_H = 34;

    let width = Math.max(100, (initialOpts && initialOpts.width) || container.clientWidth || 800);
    let height = Math.max(100, (initialOpts && initialOpts.height) || container.clientHeight || 500);

    let theme = {
      bg: 'transparent',
      textColor: '#94a3b8',
      gridColor: 'rgba(255, 255, 255, 0.032)',
      borderColor: 'rgba(255, 255, 255, 0.07)',
      crossColor: 'rgba(148, 163, 184, 0.42)',
      crossLabelBg: '#363a45',
      watermarkColor: 'rgba(112, 241, 255, 0.115)',
      watermarkSub: 'IN-HOUSE BACKTEST ENGINE · XAUUSD SPOT',
      axisBg: 'rgba(2, 6, 23, 0.35)',
      sessionBreakColor: 'rgba(148,163,184,0.4)'
    };

    let watermarkVisible = true;
    let watermarkOpacity = null; // 0..1; null = default per mode
    let watermarkColorHex = '';  // '' = auto (cyan di dark, ink di light)
    let watermarkSize = 46;      // px teks utama
    let gridHVisible = true, gridVVisible = true, sessionBreaksVisible = false, crosshairVisible = true;
    function applyThemeFromOpts(opts) {
      if (!opts) return;
      if (opts.width) width = Math.max(50, opts.width);
      if (opts.height) height = Math.max(50, opts.height);
      if (typeof opts.watermarkSub === 'string') theme.watermarkSub = opts.watermarkSub;
      if (opts.layout) {
        if (opts.layout.textColor) theme.textColor = opts.layout.textColor;
        if (opts.layout.background && opts.layout.background.color) theme.bg = opts.layout.background.color;
      }
      if (opts.grid && opts.grid.vertLines && opts.grid.vertLines.color) {
        theme.gridColor = opts.grid.vertLines.color;
      }
      if (opts.rightPriceScale && opts.rightPriceScale.borderColor) {
        theme.borderColor = opts.rightPriceScale.borderColor;
      }
      if (opts.crosshair && opts.crosshair.vertLine) {
        if (opts.crosshair.vertLine.color) theme.crossColor = opts.crosshair.vertLine.color;
        if (opts.crosshair.vertLine.labelBackgroundColor) theme.crossLabelBg = opts.crosshair.vertLine.labelBackgroundColor;
      }
      const isLight = document.body.classList.contains('light');
      theme.axisBg = isLight ? 'rgba(248, 250, 252, 0.85)' : 'rgba(2, 6, 23, 0.35)';
      var wmBase = isLight ? '15, 23, 42' : '112, 241, 255';
      if (watermarkColorHex && /^#?[0-9a-fA-F]{3,8}$/.test(watermarkColorHex)) {
        var hx = watermarkColorHex.replace('#', '');
        if (hx.length === 3) hx = hx[0] + hx[0] + hx[1] + hx[1] + hx[2] + hx[2];
        var rr = parseInt(hx.slice(0, 2), 16), gg = parseInt(hx.slice(2, 4), 16), bb = parseInt(hx.slice(4, 6), 16);
        if (!isNaN(rr) && !isNaN(gg) && !isNaN(bb)) wmBase = rr + ', ' + gg + ', ' + bb;
      }
      var wmAlpha = (watermarkOpacity == null) ? (isLight ? 0.07 : 0.115) : Math.max(0, Math.min(1, watermarkOpacity));
      theme.watermarkColor = 'rgba(' + wmBase + ', ' + wmAlpha + ')';
    }
    applyThemeFromOpts(initialOpts);

    // Series registry
    let candleData = [];
    let candleOpts = { upColor: '#22c55e', downColor: '#ef4444', wickUpColor: '#22c55e', wickDownColor: '#ef4444', bodyVisible: true, borderVisible: false, wickVisible: true, borderUpColor: '', borderDownColor: '' };
    let lastPriceLineVisible = true, crossW = 1, crossDash = [4, 4];
    let timeToIdx = new Map();

    let volumeData = [];
    let lineSeriesList = [];
    let orderLines = [];
    let indicatorLayers = []; // { id, title, overlay, plots, fills, hlines, shapes, boxes, bgcolors, barcolors, yMin, yMax }
    let chartType = 'candles'; // candles | hollow | bars | vol_candles | high_low | line | line_markers | stepline | area | baseline | columns | heikin_ashi | renko | orderflow_footprint | orderflow_delta

    // Viewport state
    let viewFrom = 0;
    let axisLabelSkips = [];
    let viewTo = 160;
    let autoScale = true;
    let pMin = 0;
    let pMax = 100;

    // Crosshair & Interaction state
    let mouseX = -1, mouseY = -1;
    let dragMode = null; // 'pan' | 'priceScale' | 'timeScale'
    let dragStartX = 0, dragStartY = 0;
    let dragStartFrom = 0, dragStartTo = 0;
    let dragStartPMin = 0, dragStartPMax = 0;
    let movedDist = 0;

    // Listeners
    const rangeListeners = [];
    const crosshairListeners = [];
    const clickListeners = [];

    function getSubPanes() {
      return indicatorLayers.filter(l => l && !l.overlay);
    }
    function getSubPaneH() {
      const subs = getSubPanes();
      if (!subs.length) return 0;
      const avail = Math.max(180, height - BOTTOM_AXIS_H);
      const maxTotal = Math.floor(avail * 0.52);
      return Math.max(70, Math.min(116, Math.floor(maxTotal / subs.length)));
    }
    function totalSubH() {
      return getSubPanes().length * getSubPaneH();
    }
    let _axisMeasureCtx = null;
    function getRightAxisW() {
      // lebar sumbu mengikuti panjang label harga sebenarnya (hug teks, seperti TradingView)
      try {
        if (pMax == null || pMin == null || !isFinite(pMax) || !isFinite(pMin)) return 72;
        if (!_axisMeasureCtx) _axisMeasureCtx = document.createElement('canvas').getContext('2d');
        _axisMeasureCtx.font = "600 12.5px 'JetBrains Mono', monospace";
        const mid = (pMax + pMin) / 2;
        let w = 0;
        [formatPrice(pMax), formatPrice(pMin), formatPrice(mid)].forEach(function (t) { w = Math.max(w, _axisMeasureCtx.measureText(t).width); });
        return Math.max(64, Math.min(176, Math.ceil(w) + 16));
      } catch (e) {
        const m = Math.max(Math.abs(pMax || 0), Math.abs(pMin || 0));
        if (m >= 100000000) return 112;
        if (m >= 100000) return 100;
        return 96;
      }
    }
    function plotW() { return Math.max(20, width - getRightAxisW()); }
    function plotH() { return Math.max(80, height - BOTTOM_AXIS_H - totalSubH()); }

    function syncCanvasSize() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function logicalToCoordinate(l) {
      const span = Math.max(1e-6, viewTo - viewFrom);
      return ((l - viewFrom) / span) * plotW();
    }

    function coordinateToLogical(x) {
      return viewFrom + (x / plotW()) * (viewTo - viewFrom);
    }

    function computeAutoPriceRange() {
      if (!candleData.length) return;
      const n = candleData.length;
      const i0 = Math.max(0, Math.floor(viewFrom));
      const i1 = Math.min(n - 1, Math.ceil(viewTo));
      let lo = Infinity, hi = -Infinity;
      if (i0 <= i1) {
        for (let i = i0; i <= i1; i++) {
          const b = candleData[i];
          if (b.low < lo) lo = b.low;
          if (b.high > hi) hi = b.high;
        }
      }
      if (!isFinite(lo) || !isFinite(hi)) {
        const last = candleData[n - 1];
        lo = last.low; hi = last.high;
      }
      const span = Math.max(hi - lo, Math.max(1e-9, Math.abs(hi) * 0.0008));
      pMin = lo - span * 0.16; // room for volume histogram at bottom
      pMax = hi + span * 0.10; // room for inline legend at top
    }

    function priceToCoordinate(price) {
      if (!isFinite(price) || pMax <= pMin) return null;
      const h = plotH();
      return ((pMax - price) / (pMax - pMin)) * h;
    }

    function coordinateToPrice(y) {
      const h = plotH();
      if (h <= 0 || pMax <= pMin) return null;
      return pMax - (y / h) * (pMax - pMin);
    }

    function emitRangeChange() {
      const r = { from: viewFrom, to: viewTo };
      for (let i = 0; i < rangeListeners.length; i++) {
        try { rangeListeners[i](r); } catch (e) {}
      }
    }

    function emitCrosshair() {
      const pw = plotW(), ph = plotH();
      let param = {};
      if (mouseX >= 0 && mouseX <= pw && mouseY >= 0 && mouseY <= ph && candleData.length) {
        const logical = coordinateToLogical(mouseX);
        const idx = Math.round(logical);
        const bar = (idx >= 0 && idx < candleData.length) ? candleData[idx] : null;
        param = {
          point: { x: mouseX, y: mouseY },
          logical,
          time: bar ? bar.time : undefined
        };
      }
      for (let i = 0; i < crosshairListeners.length; i++) {
        try { crosshairListeners[i](param); } catch (e) {}
      }
    }

    function computeProfileBins(idxFrom, idxTo, rows, vaPct) {
      const i0 = Math.max(0, idxFrom), i1 = Math.min(candleData.length - 1, idxTo);
      if (i0 > i1) return null;
      let lo = Infinity, hi = -Infinity;
      for (let i = i0; i <= i1; i++) {
        const b = candleData[i];
        if (b.low < lo) lo = b.low;
        if (b.high > hi) hi = b.high;
      }
      const span = hi - lo;
      if (!isFinite(span) || span <= 0) return null;
      const R = Math.max(8, Math.min(120, Math.round(rows || 48)));
      const step = span / R;
      const buyVol = new Float64Array(R);
      const sellVol = new Float64Array(R);

      for (let i = i0; i <= i1; i++) {
        const b = candleData[i];
        const vol = (volumeData[i] && volumeData[i].value > 0) ? volumeData[i].value : Math.max(1, (b.high - b.low) * 100);
        const rng = Math.max(1e-9, b.high - b.low);
        const clv = Math.max(0.12, Math.min(0.88, (b.close - b.low) / rng));
        const b0 = Math.max(0, Math.min(R - 1, Math.floor((b.low - lo) / step)));
        const b1 = Math.max(0, Math.min(R - 1, Math.floor((b.high - lo) / step)));
        const bodyLo = Math.min(b.open, b.close), bodyHi = Math.max(b.open, b.close);

        let wSum = 0;
        for (let k = b0; k <= b1; k++) {
          const midP = lo + (k + 0.5) * step;
          wSum += (midP >= bodyLo && midP <= bodyHi) ? 2.2 : 1.0;
        }
        for (let k = b0; k <= b1; k++) {
          const midP = lo + (k + 0.5) * step;
          const w = ((midP >= bodyLo && midP <= bodyHi) ? 2.2 : 1.0) / Math.max(1e-9, wSum);
          const vSlice = vol * w;
          buyVol[k] += vSlice * clv;
          sellVol[k] += vSlice * (1 - clv);
        }
      }

      let maxV = 0, pocIdx = 0, totalV = 0;
      const tot = new Float64Array(R);
      for (let k = 0; k < R; k++) {
        tot[k] = buyVol[k] + sellVol[k];
        totalV += tot[k];
        if (tot[k] > maxV) { maxV = tot[k]; pocIdx = k; }
      }
      if (maxV <= 0) return null;

      // Expand outward from POC until reaching vaPct% (classic Market Profile 70% Value Area)
      const targetV = totalV * (Math.max(10, Math.min(95, vaPct || 70)) / 100);
      let acc = tot[pocIdx], loIdx = pocIdx, hiIdx = pocIdx;
      while (acc < targetV && (loIdx > 0 || hiIdx < R - 1)) {
        const upV = hiIdx < R - 1 ? tot[hiIdx + 1] : -1;
        const dnV = loIdx > 0 ? tot[loIdx - 1] : -1;
        if (upV >= dnV) { hiIdx++; acc += tot[hiIdx]; }
        else { loIdx--; acc += tot[loIdx]; }
      }

      return {
        lo, hi, step, rows: R, buyVol, sellVol, tot, maxV, totalV,
        pocIdx, loIdx, hiIdx,
        pocPrice: lo + (pocIdx + 0.5) * step,
        vahPrice: lo + (hiIdx + 1) * step,
        valPrice: lo + loIdx * step
      };
    }

    function calcTvBarGeometry(x, barStep, ratio = 0.76) {
      const cx = Math.round(x);
      if (barStep < 2.2) {
        return { wx: cx + 0.5, rx: cx, rw: Math.max(1, barStep * 0.72) };
      }
      // Proportional TradingView scaling — NO 28px cap!
      let rw = Math.max(1, Math.floor(barStep * ratio));
      const minGap = barStep >= 10 ? Math.max(2, Math.round(barStep * 0.16)) : (barStep >= 4 ? 1 : 0);
      const maxAllowed = Math.max(1, Math.floor(barStep) - minGap);
      if (rw > maxAllowed) rw = maxAllowed;
      // Odd width guarantees dead-center alignment with 1px wick at wx = cx + 0.5
      if (rw >= 2 && rw % 2 === 0) rw -= 1;
      return {
        wx: cx + 0.5,
        rx: cx - (rw - 1) / 2,
        rw
      };
    }

    function drawOrderflowBadge(label, y, color, pw) {
      ctx.save();
      ctx.font = "700 12px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(label).width + 10;
      const bx = Math.max(4, pw - tw - 6);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, y - 8, tw, 16, 4) : ctx.rect(bx, y - 8, tw, 16);
      ctx.fill();
      ctx.fillStyle = '#070a12';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 5, y + 0.5);
      ctx.restore();
    }

    function computeHeikinAshi() {
      const n = candleData.length;
      const ha = new Array(n);
      for (let i = 0; i < n; i++) {
        const b = candleData[i];
        const haClose = (b.open + b.high + b.low + b.close) * 0.25;
        const haOpen = i === 0 ? (b.open + b.close) * 0.5 : (ha[i - 1].open + ha[i - 1].close) * 0.5;
        const haHigh = Math.max(b.high, haOpen, haClose);
        const haLow = Math.min(b.low, haOpen, haClose);
        ha[i] = { time: b.time, open: haOpen, high: haHigh, low: haLow, close: haClose };
      }
      return ha;
    }

    function computeRenkoBricks() {
      const n = candleData.length;
      if (n < 2) return candleData;
      // Auto ATR-based brick size from visible range or dataset
      let sumTr = 0, cnt = 0;
      const start = Math.max(1, n - 120);
      for (let i = start; i < n; i++) {
        const cur = candleData[i], prev = candleData[i - 1];
        sumTr += Math.max(cur.high - cur.low, Math.abs(cur.high - prev.close), Math.abs(cur.low - prev.close));
        cnt++;
      }
      const brick = Math.max(1e-8, (sumTr / Math.max(1, cnt)) * 1.15);
      const out = new Array(n);
      let curOpen = candleData[0].open;
      let curClose = curOpen;
      for (let i = 0; i < n; i++) {
        const c = candleData[i].close;
        const diff = c - curClose;
        if (Math.abs(diff) >= brick) {
          const steps = Math.floor(Math.abs(diff) / brick);
          const dir = diff > 0 ? 1 : -1;
          curOpen = curClose + dir * Math.max(0, steps - 1) * brick;
          curClose = curClose + dir * steps * brick;
        }
        out[i] = {
          time: candleData[i].time,
          open: curOpen,
          close: curClose,
          high: Math.max(curOpen, curClose),
          low: Math.min(curOpen, curClose)
        };
      }
      return out;
    }

    function renderFootprintLayer(iStart, iEnd, barStep, pw, ph, fcfg, isPrimaryChart) {
      const rowsPerBar = Math.max(4, Math.min(14, Math.round((fcfg && fcfg.rows) || 8)));
      const imbRatio = Math.max(1.5, Number((fcfg && fcfg.imbalanceRatio) || 2.5));
      const forceHeatmap = Boolean(fcfg && fcfg.heatmapOnly);
      const showFullNumbers = !forceHeatmap && barStep >= 38;
      const showHeatClusters = barStep >= 9;
      const deltaRowH = 30;
      const showDeltaRow = (!fcfg || fcfg.showDeltaRow !== false);

      if (isPrimaryChart && !showFullNumbers && !forceHeatmap) {
        ctx.save();
        ctx.font = "600 13px 'Inter', sans-serif";
        const hint = 'Order Flow Footprint · Scroll zoom-in untuk angka Bid × Ask';
        const tw = ctx.measureText(hint).width + 18;
        ctx.fillStyle = 'rgba(12, 17, 29, 0.85)';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(pw - tw - 10, 10, tw, 24, 7) : ctx.rect(pw - tw - 10, 10, tw, 24);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(hint, pw - tw - 1, 22);
        ctx.restore();
      }

      if (showDeltaRow && showHeatClusters) {
        ctx.save();
        ctx.fillStyle = 'rgba(7, 10, 18, 0.88)';
        ctx.fillRect(0, ph - deltaRowH, pw, deltaRowH);
        ctx.strokeStyle = theme.borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, ph - deltaRowH + 0.5); ctx.lineTo(pw, ph - deltaRowH + 0.5); ctx.stroke();
        ctx.font = "700 11px 'JetBrains Mono', monospace";
        ctx.fillStyle = '#7c8ca3';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText('Δ', 4, ph - deltaRowH + 9);
        ctx.fillText('V', 4, ph - deltaRowH + 22);
        ctx.restore();
      }

      for (let i = iStart; i <= iEnd; i++) {
        const b = candleData[i];
        const x = logicalToCoordinate(i);
        const vol = (volumeData[i] && volumeData[i].value > 0) ? volumeData[i].value : Math.max(1, (b.high - b.low) * 100);
        const rng = b.high - b.low;
        const isUp = b.close >= b.open;
        const clv = rng > 0 ? Math.max(0.10, Math.min(0.90, (b.close - b.low) / rng)) : (isUp ? 0.65 : 0.35);
        const barDelta = vol * clv - vol * (1 - clv);

        if (showDeltaRow && barStep >= 24) {
          const cellW = barStep - 2;
          ctx.save();
          ctx.fillStyle = barDelta >= 0 ? 'rgba(8, 153, 129, 0.24)' : 'rgba(242, 54, 69, 0.24)';
          ctx.fillRect(x - cellW / 2, ph - deltaRowH + 2, cellW, 13);
          ctx.font = "700 11.5px 'JetBrains Mono', monospace";
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = barDelta >= 0 ? '#2dd4bf' : '#fb7185';
          ctx.fillText((barDelta >= 0 ? '+' : '') + fmtCompactVol(barDelta), x, ph - deltaRowH + 9);
          ctx.fillStyle = '#94a3b8';
          ctx.font = "500 11px 'JetBrains Mono', monospace";
          ctx.fillText(fmtCompactVol(vol), x, ph - deltaRowH + 22);
          ctx.restore();
        }

        // Draw thin side candle spine so direction stays crisp
        if (isPrimaryChart) {
          const yHiS = priceToCoordinate(b.high), yLoS = priceToCoordinate(b.low);
          const yO = priceToCoordinate(b.open), yC = priceToCoordinate(b.close);
          const spineX = x - Math.max(4, barStep * 0.36);
          ctx.strokeStyle = isUp ? '#089981' : '#f23645';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(spineX, yHiS); ctx.lineTo(spineX, yLoS); ctx.stroke();
          ctx.fillStyle = isUp ? '#089981' : '#f23645';
          ctx.fillRect(spineX - 1.5, Math.min(yO, yC), 3, Math.max(1.5, Math.abs(yC - yO)));
        }

        if (!showHeatClusters || rng <= 0) continue;
        const yHi = priceToCoordinate(b.high), yLo = priceToCoordinate(b.low);
        const pixH = Math.abs(yLo - yHi);
        if (pixH < 8) continue;

        const actualRows = Math.max(2, Math.min(rowsPerBar, Math.floor(pixH / (showFullNumbers ? 13 : 5))));
        const stepP = rng / actualRows;
        const bodyLo = Math.min(b.open, b.close), bodyHi = Math.max(b.open, b.close);

        let wSum = 0, maxCellV = 0, pocRow = 0;
        const rowBuy = new Float64Array(actualRows);
        const rowSell = new Float64Array(actualRows);
        const weights = new Float64Array(actualRows);
        for (let r = 0; r < actualRows; r++) {
          const midP = b.low + (r + 0.5) * stepP;
          const inBody = midP >= bodyLo && midP <= bodyHi;
          const distFromClose = 1 - Math.min(1, Math.abs(midP - b.close) / rng);
          weights[r] = (inBody ? 2.0 : 0.85) * (0.65 + 0.7 * distFromClose);
          wSum += weights[r];
        }
        for (let r = 0; r < actualRows; r++) {
          const midP = b.low + (r + 0.5) * stepP;
          const rv = vol * (weights[r] / Math.max(1e-9, wSum));
          const levelPos = (midP - b.low) / rng;
          const localBias = Math.max(0.08, Math.min(0.92, clv + (isUp ? (levelPos - 0.5) * 0.38 : (0.5 - levelPos) * -0.38)));
          rowBuy[r] = rv * localBias;
          rowSell[r] = rv * (1 - localBias);
          if (rv > maxCellV) { maxCellV = rv; pocRow = r; }
        }

        const cellH = pixH / actualRows;
        const clusterW = Math.max(5, barStep - (isPrimaryChart ? 8 : 6));
        const leftX = x - clusterW / 2 + (isPrimaryChart ? 1.5 : 0);

        for (let r = 0; r < actualRows; r++) {
          const yCellTop = priceToCoordinate(b.low + (r + 1) * stepP);
          const buyV = rowBuy[r], sellV = rowSell[r];
          const totV = buyV + sellV;
          const ratio = Math.max(buyV / Math.max(1e-9, sellV), sellV / Math.max(1e-9, buyV));
          const isImb = ratio >= imbRatio;
          const isBuyDom = buyV >= sellV;
          const intensity = Math.min(0.68, 0.16 + (totV / Math.max(1e-9, maxCellV)) * 0.48);

          ctx.fillStyle = isBuyDom
            ? (isImb ? 'rgba(16, 185, 129, 0.62)' : `rgba(8, 153, 129, ${intensity.toFixed(2)})`)
            : (isImb ? 'rgba(244, 63, 94, 0.62)' : `rgba(242, 54, 69, ${intensity.toFixed(2)})`);
          ctx.fillRect(leftX, yCellTop + 0.5, clusterW, Math.max(1.5, cellH - 1));

          if (r === pocRow) {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(leftX + 0.5, yCellTop + 0.5, clusterW - 1, Math.max(2, cellH - 1));
          }

          if (showFullNumbers && cellH >= 11) {
            ctx.font = (r === pocRow || isImb) ? "700 9px 'JetBrains Mono', monospace" : "500 8.5px 'JetBrains Mono', monospace";
            ctx.textBaseline = 'middle';
            const cy = yCellTop + cellH / 2 + 0.5;
            ctx.fillStyle = (!isBuyDom && isImb) ? '#fecdd3' : '#e2e8f0';
            ctx.textAlign = 'right';
            ctx.fillText(fmtCompactVol(sellV), leftX + clusterW / 2 - 3, cy);
            ctx.fillStyle = 'rgba(148,163,184,0.6)';
            ctx.textAlign = 'center';
            ctx.fillText('×', leftX + clusterW / 2, cy);
            ctx.fillStyle = (isBuyDom && isImb) ? '#a7f3d0' : '#e2e8f0';
            ctx.textAlign = 'left';
            ctx.fillText(fmtCompactVol(buyV), leftX + clusterW / 2 + 3, cy);
          }
        }
      }
    }

    let rafId = null;
    function scheduleRender() {
      if (rafId != null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        render();
      });
    }

    function render() {
      if (autoScale) computeAutoPriceRange();

      const pw = plotW(), ph = plotH();
      ctx.clearRect(0, 0, width, height);

      if (theme.bg && theme.bg !== 'transparent') {
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, width, height);
      }

      // Watermark dinamis: nama pair (symbol) aktif + timeframe
      if (watermarkVisible) {
        var wmSym = 'XAUUSD', wmTf = '';
        try {
          var st = window.TN && window.TN.state;
          if (st && st.symbol) wmSym = String(st.symbol).replace('_LOCAL', '').toUpperCase();
          if (st && st.tf) wmTf = String(st.tf);
        } catch (e) {}
        var wmMain = wmSym;
        var wmSub = (wmTf ? wmTf + ' · ' : '') + 'TRADENATA · ' + wmSym + ' CHART';
        ctx.save();
        ctx.font = "800 italic " + Math.round(wmSym.length > 7 ? watermarkSize * 0.82 : watermarkSize) + "px 'Outfit', sans-serif";
        ctx.fillStyle = theme.watermarkColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(wmMain, pw / 2, ph / 2 - 12);
        ctx.font = "600 " + Math.max(9, Math.round(watermarkSize * 0.27)) + "px 'JetBrains Mono', monospace";
        ctx.fillText(wmSub, pw / 2, ph / 2 + Math.round(watermarkSize * 0.44));
        ctx.restore();
      }

      const n = candleData.length;
      const spanBars = Math.max(1, viewTo - viewFrom);
      const barStep = pw / spanBars;

      // Clip to main chart plot area
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, pw, ph);
      ctx.clip();

      // 1. Horizontal Price Grid
      // step dihitung dalam mata uang tampilan supaya label konversi tetap angka bulat (mis. IDR 84,750,000)
      const _curRate = (typeof window !== 'undefined' && window.TNCurrency && window.TNCurrency.rate) || 1;
      const pStep = niceStep((pMax - pMin) * _curRate, Math.max(3, Math.round(ph / 58))) / _curRate;
      const pFirst = Math.ceil(pMin / pStep) * pStep;
      ctx.strokeStyle = theme.gridColor;
      ctx.lineWidth = 1;
      if (gridHVisible) for (let p = pFirst; p <= pMax; p += pStep) {
        const y = Math.round(priceToCoordinate(p)) + 0.5;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(pw, y); ctx.stroke();
      }

      // 2. Vertical Time Grid & Visible Index Bounds
      const iStart = Math.max(0, Math.floor(viewFrom) - 1);
      const iEnd   = Math.min(n - 1, Math.ceil(viewTo) + 1);
      const labelMinPx = 105;
      const tickBarStep = Math.max(1, Math.ceil(labelMinPx / Math.max(0.05, barStep)));
      const firstTick = Math.max(0, Math.ceil(iStart / tickBarStep) * tickBarStep);

      const timeTicks = [];
      for (let i = firstTick; i <= iEnd; i += tickBarStep) {
        if (!candleData[i]) continue;
        const x = Math.round(logicalToCoordinate(i)) + 0.5;
        if (x < 0 || x > pw) continue;
        if (gridVVisible) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ph); ctx.stroke(); }
        timeTicks.push({ x, time: candleData[i].time });
      }

      // 2a. Session breaks (pemisah ganti hari untuk TF intraday)
      if (sessionBreaksVisible && n > 3 && iStart <= iEnd) {
        let stepSec = Math.abs(candleData[n - 1].time - candleData[n - 2].time);
        if (n > 5) {
          const d0 = candleData[n - 2].time - candleData[n - 3].time;
          const d1 = candleData[n - 3].time - candleData[n - 4].time;
          stepSec = Math.max(stepSec, d0, d1);
        }
        if (stepSec > 0 && stepSec < 36000) {
          ctx.save();
          ctx.strokeStyle = theme.sessionBreakColor;
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);
          for (let i = Math.max(1, iStart); i <= Math.min(n - 1, iEnd); i++) {
            const dayCur = Math.floor(candleData[i].time / 86400);
            const dayPrev = Math.floor(candleData[i - 1].time / 86400);
            if (dayCur !== dayPrev) {
              const x = Math.round(logicalToCoordinate(i)) + 0.5;
              if (x >= 0 && x <= pw) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ph); ctx.stroke(); }
            }
          }
          ctx.restore();
        }
      }

      // 2b. Overlay Indicator Background Tints & Boxes (e.g. FVG / Session Shading)
      const overlayLayers = indicatorLayers.filter(l => l && l.overlay);
      let barColorOverride = null;
      if (overlayLayers.length && n > 0 && iStart <= iEnd) {
        for (let li = 0; li < overlayLayers.length; li++) {
          const lay = overlayLayers[li];
          if (lay.bgcolors && lay.bgcolors.length) {
            for (let i = iStart; i <= iEnd; i++) {
              const bgc = lay.bgcolors[i];
              if (!bgc) continue;
              const x = logicalToCoordinate(i);
              ctx.fillStyle = bgc;
              ctx.fillRect(x - barStep / 2, 0, Math.max(1, barStep), ph);
            }
          }
          if (lay.boxes && lay.boxes.length) {
            for (let bi = 0; bi < lay.boxes.length; bi++) {
              const bx = lay.boxes[bi];
              const isExtR = !!bx.extendRight || bx.x2 > n + 40;
              if (!isExtR && (bx.x2 < iStart || bx.x1 > iEnd)) continue;
              const x1 = logicalToCoordinate(bx.x1);
              const x2raw = logicalToCoordinate(Math.min(n + 12, bx.x2));
              // extend.right ala TV: berhenti di ujung kanan area candle (+margin kecil), TIDAK ditarik sampai tepi pane saat ada ruang kosong
              const x2 = isExtR ? Math.min(pw, logicalToCoordinate(n + 5)) : Math.min(pw, x2raw);
              if (x2 <= 0 || x1 >= pw) continue;
              const y1 = priceToCoordinate(bx.top);
              const y2 = priceToCoordinate(bx.bot);
              if (y1 == null || y2 == null) continue;
              const ry = Math.min(y1, y2), rh = Math.max(2, Math.abs(y2 - y1));
              const rx = Math.max(-2, Math.min(x1, pw)), rw = Math.max(2, x2 - rx);
              ctx.save();
              ctx.fillStyle = bx.bg || 'rgba(49,199,232,0.12)';
              ctx.fillRect(rx, ry, rw, rh);
              const bst = String(bx.borderStyle || '');
              if (bx.border) {
                ctx.strokeStyle = bx.border;
                ctx.lineWidth = Math.max(1, +(bx.borderWidth || 1));
                ctx.setLineDash(bst.indexOf('dashed') >= 0 ? [6, 4] : bst.indexOf('dotted') >= 0 ? [2, 3] : []);
                ctx.strokeRect(rx + 0.5, ry + 0.5, Math.max(1, rw - 1), Math.max(1, rh - 1));
              }
              if (bx.label && rw > 28) {
                const TSz = { tiny: 10, small: 11, normal: 12, large: 14, huge: 16 };
                const fsz = TSz[String(bx.textSize || 'normal').replace('size.', '')] || 12;
                ctx.font = "600 " + fsz + "px 'Inter', sans-serif";
                let tcol = bx.textColor && String(bx.textColor).indexOf('chart.') < 0 ? bx.textColor : (bx.border || '#e2e8f0');
                const ha = String(bx.textHalign || 'center');
                const va = String(bx.textValign || 'middle');
                ctx.textAlign = ha.indexOf('left') >= 0 ? 'left' : (ha.indexOf('right') >= 0 ? 'right' : 'center');
                ctx.textBaseline = 'middle';
                ctx.fillStyle = tcol;
                const tx = ctx.textAlign === 'left' ? rx + 5 : (ctx.textAlign === 'right' ? rx + rw - 5 : rx + rw / 2);
                const ty = va.indexOf('top') >= 0 ? ry + 4 + fsz / 2 : (va.indexOf('bottom') >= 0 ? ry + rh - 4 - fsz / 2 : ry + rh / 2);
                ctx.fillText(bx.label, tx, ty);
              }
              ctx.restore();
            }
          }
          if (lay.fills && lay.fills.length) {
            for (let fi = 0; fi < lay.fills.length; fi++) {
              const fl = lay.fills[fi];
              if (!fl.a || !fl.b) continue;
              ctx.save();
              ctx.fillStyle = fl.color || 'rgba(49,199,232,0.12)';
              ctx.beginPath();
              const ptsA = [], ptsB = [];
              for (let i = iStart; i <= iEnd; i++) {
                const va = fl.a[i], vb = fl.b[i];
                if (va == null || vb == null || !isFinite(va) || !isFinite(vb)) {
                  if (ptsA.length >= 2) {
                    ctx.moveTo(ptsA[0].x, ptsA[0].y);
                    for (let k = 1; k < ptsA.length; k++) ctx.lineTo(ptsA[k].x, ptsA[k].y);
                    for (let k = ptsB.length - 1; k >= 0; k--) ctx.lineTo(ptsB[k].x, ptsB[k].y);
                    ctx.closePath();
                  }
                  ptsA.length = 0; ptsB.length = 0;
                  continue;
                }
                const x = logicalToCoordinate(i);
                ptsA.push({ x, y: priceToCoordinate(va) });
                ptsB.push({ x, y: priceToCoordinate(vb) });
              }
              if (ptsA.length >= 2) {
                ctx.moveTo(ptsA[0].x, ptsA[0].y);
                for (let k = 1; k < ptsA.length; k++) ctx.lineTo(ptsA[k].x, ptsA[k].y);
                for (let k = ptsB.length - 1; k >= 0; k--) ctx.lineTo(ptsB[k].x, ptsB[k].y);
                ctx.closePath();
              }
              ctx.fill();
              ctx.restore();
            }
          }
          if (lay.barcolors && lay.barcolors.length) barColorOverride = lay.barcolors;
        }
      }

      // 3. Volume Histogram (bottom 17% of plot; hidden on Order Flow charts which have their own Δ/V strip)
      if (volumeData.length && iStart <= iEnd && chartType !== 'orderflow_footprint' && chartType !== 'orderflow_delta') {
        const volMaxH = ph * 0.16;
        let maxV = 1;
        const vEnd = Math.min(volumeData.length - 1, iEnd);
        for (let i = iStart; i <= vEnd; i++) {
          if (volumeData[i] && volumeData[i].value > maxV) maxV = volumeData[i].value;
        }
        for (let i = iStart; i <= vEnd; i++) {
          const vb = volumeData[i];
          if (!vb) continue;
          const g = calcTvBarGeometry(logicalToCoordinate(i), barStep, 0.72);
          const vh = Math.max(1, (vb.value / maxV) * volMaxH);
          ctx.fillStyle = vb.color || 'rgba(34, 197, 94, 0.25)';
          ctx.fillRect(g.rx, ph - vh, g.rw, vh);
        }
      }

      // 4. Primary Price Series (15 TradingView-style Chart Types + Order Flow Footprint!)
      if (n > 0 && iStart <= iEnd) {
        const upC = candleOpts.upColor || '#089981';
        const dnC = candleOpts.downColor || '#f23645';
        const wUp = candleOpts.wickUpColor || upC;
        const wDn = candleOpts.wickDownColor || dnC;
        const drawData = chartType === 'heikin_ashi'
          ? computeHeikinAshi()
          : (chartType === 'renko' ? computeRenkoBricks() : candleData);

        if (chartType === 'orderflow_footprint' || chartType === 'orderflow_delta') {
          renderFootprintLayer(iStart, iEnd, barStep, pw, ph, {
            rows: 8, imbalanceRatio: 2.5, showDeltaRow: true,
            heatmapOnly: chartType === 'orderflow_delta'
          }, true);
        } else if (chartType === 'line' || chartType === 'line_markers' || chartType === 'stepline' || chartType === 'area') {
          const pts = [];
          for (let i = iStart; i <= iEnd; i++) {
            const b = drawData[i];
            pts.push({ x: logicalToCoordinate(i), y: priceToCoordinate(b.close), up: b.close >= b.open });
          }
          if (pts.length >= 1) {
            if (chartType === 'area') {
              const grad = ctx.createLinearGradient(0, 0, 0, ph);
              grad.addColorStop(0, 'rgba(49, 199, 232, 0.34)');
              grad.addColorStop(1, 'rgba(49, 199, 232, 0.01)');
              ctx.save();
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.moveTo(pts[0].x, ph);
              for (let k = 0; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
              ctx.lineTo(pts[pts.length - 1].x, ph);
              ctx.closePath(); ctx.fill();
              ctx.restore();
            }
            ctx.save();
            ctx.strokeStyle = '#31c7e8';
            ctx.lineWidth = 2;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) {
              if (chartType === 'stepline') ctx.lineTo(pts[k].x, pts[k - 1].y);
              ctx.lineTo(pts[k].x, pts[k].y);
            }
            ctx.stroke();
            if (chartType === 'line_markers' && barStep >= 6) {
              for (let k = 0; k < pts.length; k++) {
                ctx.fillStyle = pts[k].up ? upC : dnC;
                ctx.beginPath(); ctx.arc(pts[k].x, pts[k].y, Math.min(3.8, Math.max(2, barStep * 0.16)), 0, Math.PI * 2); ctx.fill();
              }
            }
            ctx.restore();
          }
        } else if (chartType === 'baseline') {
          let sumC = 0, cntC = 0;
          for (let i = iStart; i <= iEnd; i++) { sumC += drawData[i].close; cntC++; }
          const baseP = cntC ? sumC / cntC : drawData[n - 1].close;
          const baseY = priceToCoordinate(baseP);
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, baseY); ctx.lineTo(pw, baseY); ctx.stroke();
          ctx.restore();

          // Upper green clip
          ctx.save();
          ctx.beginPath(); ctx.rect(0, 0, pw, Math.max(0, baseY)); ctx.clip();
          const gUp = ctx.createLinearGradient(0, 0, 0, Math.max(10, baseY));
          gUp.addColorStop(0, 'rgba(8,153,129,0.34)'); gUp.addColorStop(1, 'rgba(8,153,129,0.03)');
          ctx.fillStyle = gUp; ctx.beginPath(); ctx.moveTo(logicalToCoordinate(iStart), baseY);
          for (let i = iStart; i <= iEnd; i++) ctx.lineTo(logicalToCoordinate(i), priceToCoordinate(drawData[i].close));
          ctx.lineTo(logicalToCoordinate(iEnd), baseY); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = upC; ctx.lineWidth = 1.9; ctx.beginPath();
          for (let i = iStart; i <= iEnd; i++) {
            const px = logicalToCoordinate(i), py = priceToCoordinate(drawData[i].close);
            if (i === iStart) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke(); ctx.restore();

          // Lower red clip
          ctx.save();
          ctx.beginPath(); ctx.rect(0, Math.max(0, baseY), pw, Math.max(0, ph - baseY)); ctx.clip();
          const gDn = ctx.createLinearGradient(0, baseY, 0, ph);
          gDn.addColorStop(0, 'rgba(242,54,69,0.03)'); gDn.addColorStop(1, 'rgba(242,54,69,0.34)');
          ctx.fillStyle = gDn; ctx.beginPath(); ctx.moveTo(logicalToCoordinate(iStart), baseY);
          for (let i = iStart; i <= iEnd; i++) ctx.lineTo(logicalToCoordinate(i), priceToCoordinate(drawData[i].close));
          ctx.lineTo(logicalToCoordinate(iEnd), baseY); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = dnC; ctx.lineWidth = 1.9; ctx.beginPath();
          for (let i = iStart; i <= iEnd; i++) {
            const px = logicalToCoordinate(i), py = priceToCoordinate(drawData[i].close);
            if (i === iStart) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke(); ctx.restore();
        } else if (chartType === 'columns') {
          for (let i = iStart; i <= iEnd; i++) {
            const b = drawData[i];
            const g = calcTvBarGeometry(logicalToCoordinate(i), barStep, 0.72);
            const yC = priceToCoordinate(b.close);
            const isUp = b.close >= b.open;
            ctx.fillStyle = isUp ? 'rgba(8,153,129,0.72)' : 'rgba(242,54,69,0.72)';
            ctx.fillRect(g.rx, yC, g.rw, Math.max(1, ph - yC));
          }
        } else if (chartType === 'bars') {
          const tickW = Math.max(2, Math.round(barStep * 0.36));
          for (let i = iStart; i <= iEnd; i++) {
            const b = drawData[i];
            const x = Math.round(logicalToCoordinate(i)) + 0.5;
            const yO = Math.round(priceToCoordinate(b.open)) + 0.5;
            const yC = Math.round(priceToCoordinate(b.close)) + 0.5;
            const yH = priceToCoordinate(b.high), yL = priceToCoordinate(b.low);
            const isUp = b.close >= b.open;
            ctx.strokeStyle = (barColorOverride && barColorOverride[i]) || (isUp ? upC : dnC);
            ctx.lineWidth = Math.max(1, Math.min(2, barStep >= 24 ? 1.5 : 1));
            ctx.beginPath();
            ctx.moveTo(x, yH); ctx.lineTo(x, yL);
            ctx.moveTo(x - tickW, yO); ctx.lineTo(x, yO);
            ctx.moveTo(x, yC); ctx.lineTo(x + tickW, yC);
            ctx.stroke();
          }
        } else if (chartType === 'high_low') {
          for (let i = iStart; i <= iEnd; i++) {
            const b = drawData[i];
            const g = calcTvBarGeometry(logicalToCoordinate(i), barStep, 0.68);
            const yH = priceToCoordinate(b.high), yL = priceToCoordinate(b.low);
            const isUp = b.close >= b.open;
            ctx.fillStyle = isUp ? 'rgba(8,153,129,0.28)' : 'rgba(242,54,69,0.28)';
            ctx.strokeStyle = isUp ? upC : dnC;
            ctx.lineWidth = 1;
            const hRect = Math.max(2, yL - yH);
            ctx.fillRect(g.rx, yH, g.rw, hRect);
            ctx.strokeRect(g.rx + 0.5, Math.round(yH) + 0.5, Math.max(1, g.rw - 1), Math.max(1, Math.round(hRect) - 1));
          }
        } else {
          // TradingView-Proportional Candles / Hollow Candles / Volume Candles / Heikin Ashi / Renko
          let maxVisV = 1;
          if (chartType === 'vol_candles' && volumeData.length) {
            for (let i = iStart; i <= Math.min(volumeData.length - 1, iEnd); i++) {
              if (volumeData[i] && volumeData[i].value > maxVisV) maxVisV = volumeData[i].value;
            }
          }
          const isLightTheme = document.body.classList.contains('light');
          const hollowBg = isLightTheme ? '#ffffff' : '#070a12';
          for (let i = iStart; i <= iEnd; i++) {
            const b = drawData[i];
            const rawX = logicalToCoordinate(i);
            const yO = priceToCoordinate(b.open);
            const yC = priceToCoordinate(b.close);
            const yH = priceToCoordinate(b.high);
            const yL = priceToCoordinate(b.low);
            const isUp = b.close >= b.open;
            const ovC = barColorOverride && barColorOverride[i] ? barColorOverride[i] : null;
            const ratio = (chartType === 'vol_candles' && volumeData[i])
              ? (0.24 + 0.62 * (volumeData[i].value / maxVisV))
              : 0.76;
            const g = calcTvBarGeometry(rawX, barStep, ratio);
            const cMain = ovC || (isUp ? upC : dnC);
            const cWick = ovC || (isUp ? wUp : wDn);

            // Razor-sharp dead-center wick (exact 1px hairline at all zoom levels like TradingView!)
            if (chartType !== 'renko' && candleOpts.wickVisible !== false) {
              ctx.strokeStyle = cWick;
              ctx.lineWidth = barStep >= 40 ? 1.25 : 1;
              const topW = Math.round(yH);
              const botW = Math.round(yL);
              ctx.beginPath();
              ctx.moveTo(g.wx, topW);
              ctx.lineTo(g.wx, botW);
              ctx.stroke();
            }

            // Pixel-snapped symmetric body (scales proportionally with zoom, NO 28px cap!)
            const yTop = Math.round(Math.min(yO, yC));
            const yBot = Math.round(Math.max(yO, yC));
            const bh = Math.max(1, yBot - yTop);
            if (candleOpts.bodyVisible !== false) {
            if (chartType === 'hollow' && isUp && g.rw >= 3 && bh >= 3) {
              ctx.fillStyle = hollowBg;
              ctx.fillRect(g.rx, yTop, g.rw, bh);
              ctx.strokeStyle = cMain;
              ctx.lineWidth = 1;
              ctx.strokeRect(g.rx + 0.5, yTop + 0.5, Math.max(1, g.rw - 1), Math.max(1, bh - 1));
            } else {
              ctx.fillStyle = cMain;
              ctx.fillRect(g.rx, yTop, g.rw, bh);
              // Subtle crisp edge on wide candles / flat dojis (TradingView polish)
              if (candleOpts.borderVisible || (g.rw >= 5 && bh >= 3 && chartType !== 'renko')) {
                ctx.strokeStyle = candleOpts.borderVisible
                  ? ((isUp ? candleOpts.borderUpColor : candleOpts.borderDownColor) || cMain)
                  : (isUp ? 'rgba(8, 153, 129, 0.95)' : 'rgba(242, 54, 69, 0.95)');
                ctx.lineWidth = 1;
                ctx.strokeRect(g.rx + 0.5, yTop + 0.5, Math.max(1, g.rw - 1), Math.max(1, bh - 1));
              }
            }
            }
          }
        }
      }

      // 5b. Custom Pine & Built-in Overlay Plots, HLines & Shapes
      if (overlayLayers.length && n > 0 && iStart <= iEnd) {
        for (let li = 0; li < overlayLayers.length; li++) {
          const lay = overlayLayers[li];
          if (lay.hlines && lay.hlines.length) {
            for (let hi = 0; hi < lay.hlines.length; hi++) {
              const hl = lay.hlines[hi];
              const hy = Math.round(priceToCoordinate(hl.price)) + 0.5;
              if (hy < 0 || hy > ph) continue;
              ctx.save();
              ctx.strokeStyle = hl.color || 'rgba(148,163,184,0.4)';
              ctx.lineWidth = hl.lineWidth || 1;
              if (hl.dash) ctx.setLineDash(hl.dash);
              ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(pw, hy); ctx.stroke();
              ctx.restore();
            }
          }
          if (lay.plots && lay.plots.length) {
            for (let pi = 0; pi < lay.plots.length; pi++) {
              const pl = lay.plots[pi];
              const vals = pl.values || [];
              const cols = pl.colors || null;
              const style = pl.style || 'line';
              const lw = pl.lineWidth || 1.7;
              ctx.save();
              ctx.lineWidth = lw;
              ctx.lineJoin = 'round';
              if (style === 'circles' || style === 'cross') {
                for (let i = iStart; i <= iEnd; i++) {
                  const v = vals[i];
                  if (v == null || !isFinite(v)) continue;
                  const x = logicalToCoordinate(i), y = priceToCoordinate(v);
                  const c = (cols && cols[i]) || pl.color || '#31c7e8';
                  ctx.fillStyle = c; ctx.strokeStyle = c;
                  if (style === 'circles') {
                    ctx.beginPath(); ctx.arc(x, y, Math.max(2, lw + 0.8), 0, Math.PI * 2); ctx.fill();
                  } else {
                    const r = Math.max(3, lw + 1.5);
                    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
                  }
                }
              } else {
                // Segment-aware line/stepline (handles per-bar color changes like Supertrend!)
                let prevX = null, prevY = null, prevC = null;
                for (let i = iStart; i <= iEnd; i++) {
                  const v = vals[i];
                  if (v == null || !isFinite(v)) { prevX = null; prevY = null; prevC = null; continue; }
                  const x = logicalToCoordinate(i), y = priceToCoordinate(v);
                  const c = (cols && cols[i]) || pl.color || '#31c7e8';
                  if (prevX != null && prevC === c) {
                    ctx.strokeStyle = c;
                    ctx.beginPath();
                    ctx.moveTo(prevX, prevY);
                    if (style === 'stepline') ctx.lineTo(x, prevY);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                  }
                  prevX = x; prevY = y; prevC = c;
                }
              }
              ctx.restore();
            }
          }
          if (lay.shapes && lay.shapes.length) {
            for (let si = 0; si < lay.shapes.length; si++) {
              const sh = lay.shapes[si];
              if (sh.idx < iStart || sh.idx > iEnd) continue;
              const bar = candleData[sh.idx];
              if (!bar) continue;
              const x = logicalToCoordinate(sh.idx);
              const isAbove = sh.loc === 'abovebar' || sh.loc === 'top';
              const baseY = sh.loc === 'top' ? 18 : (sh.loc === 'bottom' ? ph - 18 : priceToCoordinate(isAbove ? bar.high : bar.low));
              const y = isAbove ? baseY - 12 : baseY + 12;
              const col = sh.color || (isAbove ? '#f23645' : '#089981');
              ctx.save();
              ctx.fillStyle = col;
              if (sh.shape === 'triangleup' || sh.shape === 'labelup') {
                ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - 5.5, y + 4); ctx.lineTo(x + 5.5, y + 4); ctx.closePath(); ctx.fill();
              } else if (sh.shape === 'triangledown' || sh.shape === 'labeldown') {
                ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x - 5.5, y - 4); ctx.lineTo(x + 5.5, y - 4); ctx.closePath(); ctx.fill();
              } else {
                ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
              }
              if (sh.text) {
                ctx.font = "700 12px 'JetBrains Mono', monospace";
                ctx.fillStyle = sh.textColor || col;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(sh.text, x, isAbove ? y - 12 : y + 13);
              }
              ctx.restore();
            }
          }

          // --- VPVR: VISIBLE RANGE VOLUME PROFILE (POC + VAH + VAL) ---
          if (lay.vpvr) {
            const cfg = lay.vpvr;
            const prof = computeProfileBins(Math.max(0, Math.floor(viewFrom)), Math.min(n - 1, Math.ceil(viewTo)), cfg.rows || 48, cfg.vaPct || 70);
            if (prof) {
              const maxBarW = Math.min(220, pw * ((cfg.widthPct || 26) / 100));
              const onRight = cfg.side !== 'left';
              const yVah = priceToCoordinate(prof.vahPrice);
              const yVal = priceToCoordinate(prof.valPrice);
              const yPoc = priceToCoordinate(prof.pocPrice);

              // Subtle Value Area Background Band
              if (cfg.showVA !== false && yVah != null && yVal != null) {
                ctx.save();
                ctx.fillStyle = 'rgba(49, 199, 232, 0.045)';
                ctx.fillRect(0, Math.min(yVah, yVal), pw, Math.abs(yVal - yVah));
                ctx.restore();
              }

              // Horizontal Buy/Sell Profile Bars
              for (let k = 0; k < prof.rows; k++) {
                const tv = prof.tot[k];
                if (tv <= 0) continue;
                const yTopB = priceToCoordinate(prof.lo + (k + 1) * prof.step);
                const yBotB = priceToCoordinate(prof.lo + k * prof.step);
                if (yTopB == null || yBotB == null) continue;
                const bh = Math.max(1.5, Math.abs(yBotB - yTopB) - 1);
                const yB = Math.min(yTopB, yBotB);
                const fullW = (tv / prof.maxV) * maxBarW;
                const buyW = fullW * (prof.buyVol[k] / tv);
                const sellW = fullW - buyW;
                const inVA = k >= prof.loIdx && k <= prof.hiIdx;
                const isPoc = k === prof.pocIdx;

                const buyCol = isPoc ? 'rgba(245, 158, 11, 0.85)' : (inVA ? 'rgba(8, 153, 129, 0.52)' : 'rgba(8, 153, 129, 0.22)');
                const sellCol = isPoc ? 'rgba(251, 191, 36, 0.65)' : (inVA ? 'rgba(242, 54, 69, 0.48)' : 'rgba(242, 54, 69, 0.20)');

                if (onRight) {
                  ctx.fillStyle = buyCol;
                  ctx.fillRect(pw - buyW, yB, buyW, bh);
                  ctx.fillStyle = sellCol;
                  ctx.fillRect(pw - fullW, yB, sellW, bh);
                } else {
                  ctx.fillStyle = buyCol;
                  ctx.fillRect(0, yB, buyW, bh);
                  ctx.fillStyle = sellCol;
                  ctx.fillRect(buyW, yB, sellW, bh);
                }
              }

              // VAH & VAL Lines
              if (cfg.showVA !== false) {
                ctx.save();
                ctx.setLineDash([4, 4]);
                ctx.lineWidth = 1.1;
                ctx.strokeStyle = 'rgba(49, 199, 232, 0.65)';
                if (yVah != null && yVah >= 0 && yVah <= ph) {
                  const y1 = Math.round(yVah) + 0.5;
                  ctx.beginPath(); ctx.moveTo(0, y1); ctx.lineTo(pw, y1); ctx.stroke();
                  drawOrderflowBadge(`VAH ${formatPrice(prof.vahPrice)}`, y1, '#31c7e8', pw);
                }
                if (yVal != null && yVal >= 0 && yVal <= ph) {
                  const y2 = Math.round(yVal) + 0.5;
                  ctx.beginPath(); ctx.moveTo(0, y2); ctx.lineTo(pw, y2); ctx.stroke();
                  drawOrderflowBadge(`VAL ${formatPrice(prof.valPrice)}`, y2, '#31c7e8', pw);
                }
                ctx.restore();
              }

              // POC (Point of Control) Golden Institutional Line
              if (cfg.showPOC !== false && yPoc != null && yPoc >= 0 && yPoc <= ph) {
                const yp = Math.round(yPoc) + 0.5;
                ctx.save();
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 1.8;
                ctx.setLineDash([6, 3]);
                ctx.beginPath(); ctx.moveTo(0, yp); ctx.lineTo(pw, yp); ctx.stroke();
                ctx.restore();
                drawOrderflowBadge(`POC ${formatPrice(prof.pocPrice)}`, yp, '#f59e0b', pw);
              }
            }
          }

          // --- SESSION VOLUME PROFILE (DAILY/SESSION POC + NAKED POC EXTENSIONS) ---
          if (lay.svp && lay.svp.sessions && lay.svp.sessions.length) {
            const sessList = lay.svp.sessions;
            for (let si = 0; si < sessList.length; si++) {
              const s = sessList[si];
              if (s.endIdx < iStart && (!s.extendNaked || (s.nakedEndIdx != null && s.nakedEndIdx < iStart))) continue;
              if (s.startIdx > iEnd) continue;
              const x0 = logicalToCoordinate(s.startIdx);
              const x1 = logicalToCoordinate(s.endIdx);
              const sessW = Math.max(8, x1 - x0);
              const maxBarW = Math.min(sessW * 0.65, 95);

              // Draw session profile bars if visible
              if (s.endIdx >= iStart && s.prof) {
                const prof = s.prof;
                for (let k = 0; k < prof.rows; k++) {
                  const tv = prof.tot[k];
                  if (tv <= 0) continue;
                  const yT = priceToCoordinate(prof.lo + (k + 1) * prof.step);
                  const yB = priceToCoordinate(prof.lo + k * prof.step);
                  if (yT == null || yB == null) continue;
                  const bh = Math.max(1.2, Math.abs(yB - yT) - 0.8);
                  const w = (tv / prof.maxV) * maxBarW;
                  const inVA = k >= prof.loIdx && k <= prof.hiIdx;
                  ctx.fillStyle = (k === prof.pocIdx) ? 'rgba(245, 158, 11, 0.78)' : (inVA ? 'rgba(49, 199, 232, 0.30)' : 'rgba(148, 163, 184, 0.14)');
                  ctx.fillRect(x0, Math.min(yT, yB), w, bh);
                }
              }

              // Session POC + Naked POC Extension Line
              if (s.pocPrice != null) {
                const yp = Math.round(priceToCoordinate(s.pocPrice)) + 0.5;
                if (yp >= 0 && yp <= ph) {
                  const endX = s.nakedEndIdx != null ? logicalToCoordinate(s.nakedEndIdx) : pw;
                  ctx.save();
                  ctx.strokeStyle = s.isNaked ? 'rgba(245, 158, 11, 0.85)' : 'rgba(245, 158, 11, 0.42)';
                  ctx.lineWidth = s.isNaked ? 1.5 : 1.1;
                  ctx.setLineDash(s.isNaked ? [5, 4] : []);
                  ctx.beginPath();
                  ctx.moveTo(Math.max(0, x0), yp);
                  ctx.lineTo(Math.min(pw, endX), yp);
                  ctx.stroke();
                  if (s.isNaked) {
                    ctx.font = "700 11.5px 'JetBrains Mono', monospace";
                    ctx.fillStyle = '#f59e0b';
                    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
                    ctx.fillText(`nPOC ${formatPrice(s.pocPrice)}`, Math.min(pw - 6, endX - 4), yp - 2);
                  }
                  ctx.restore();
                }
              }
            }
          }

          // --- VOLUME FOOTPRINT / BID x ASK ORDERFLOW CLUSTERS & INTRA-BAR POC ---
          if (lay.footprint) {
            renderFootprintLayer(iStart, iEnd, barStep, pw, ph, lay.footprint, false);
          }
        }
      }

      // 5. Moving Average / Line Series Overlays
      if (n > 0 && iStart <= iEnd && candleData[iStart] && candleData[iEnd]) {
        const tStart = candleData[iStart].time;
        const tEnd = candleData[iEnd].time;
        for (let s = 0; s < lineSeriesList.length; s++) {
          const ls = lineSeriesList[s];
          const arr = ls.data;
          if (!arr.length) continue;
          const idx0 = Math.max(0, bsearchTimeGE(arr, tStart) - 1);
          ctx.save();
          ctx.strokeStyle = ls.opts.color || '#31c7e8';
          ctx.lineWidth = ls.opts.lineWidth || 1.6;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          let started = false;
          for (let j = idx0; j < arr.length; j++) {
            const pt = arr[j];
            if (pt.time > tEnd && started) {
              const li = timeToIdx.get(pt.time);
              if (li != null) ctx.lineTo(logicalToCoordinate(li), priceToCoordinate(pt.value));
              break;
            }
            const li = timeToIdx.get(pt.time);
            if (li == null) continue;
            const lx = logicalToCoordinate(li);
            const ly = priceToCoordinate(pt.value);
            if (!started) { ctx.moveTo(lx, ly); started = true; }
            else ctx.lineTo(lx, ly);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Last Price Dashed Reference Line
      let lastBar = n > 0 ? candleData[n - 1] : null;
      if (lastBar && lastPriceLineVisible) {
        const ly = Math.round(priceToCoordinate(lastBar.close)) + 0.5;
        const isUp = lastBar.close >= lastBar.open;
        if (ly >= 0 && ly <= ph) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = isUp ? 'rgba(34, 197, 94, 0.7)' : 'rgba(239, 68, 68, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(pw, ly); ctx.stroke();
          ctx.restore();
        }
      }

      // 6b. Active Order / Entry Lines (Simulasi & Live Bittime)
      if (orderLines.length) {
        for (let oi = 0; oi < orderLines.length; oi++) {
          const ol = orderLines[oi];
          if (!ol || !isFinite(ol.price)) continue;
          const oy = Math.round(priceToCoordinate(ol.price)) + 0.5;
          if (oy < 2 || oy > ph - 2) continue;
          const col = ol.color || (ol.side === 'SELL' ? '#ef4444' : '#22c55e');
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(pw, oy); ctx.stroke();
          ctx.setLineDash([]);
          const lbl = ol.label || `${ol.side || 'BUY'} @ ${formatPrice(ol.price)}`;
          ctx.font = "700 12.5px 'JetBrains Mono', monospace";
          const tw = ctx.measureText(lbl).width + 14;
          const bx = Math.max(12, pw - tw - 10);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(bx, oy - 9.5, tw, 19, 4) : ctx.rect(bx, oy - 9.5, tw, 19);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, bx + 7, oy + 0.5);
          ctx.restore();
        }
      }

      // 7. Crosshair Lines
      if (crosshairVisible && mouseX >= 0 && mouseX <= pw && mouseY >= 0 && mouseY <= ph) {
        ctx.save();
        ctx.setLineDash(crossDash);
        ctx.strokeStyle = theme.crossColor;
        ctx.lineWidth = crossW;
        const cx = Math.round(mouseX) + 0.5;
        const cy = Math.round(mouseY) + 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, 0); ctx.lineTo(cx, ph);
        ctx.moveTo(0, cy); ctx.lineTo(pw, cy);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // End main plot clip

      // 8. Right Price Axis, Sub-Pane Oscillators & Bottom Time Axis
      const rightAxisW = getRightAxisW();
      // expose lebar sumbu harga ke CSS (--tn-axis-w) supaya overlay HTML (tabel Pine, dsb) tidak menimpa sumbu saat lebar berubah mis. IDR
      try {
        const __stEl = document.getElementById('chartStage') || document.querySelector('.chart-stage');
        if (__stEl) { const __w = rightAxisW + 'px'; if (__stEl.style.getPropertyValue('--tn-axis-w') !== __w) __stEl.style.setProperty('--tn-axis-w', __w); }
      } catch (e) {}
      const timeAxisY = height - BOTTOM_AXIS_H;
      const subPanes = getSubPanes();
      const subH = getSubPaneH();

      ctx.fillStyle = theme.axisBg;
      ctx.fillRect(pw, 0, rightAxisW, height);
      ctx.fillRect(0, timeAxisY, pw, BOTTOM_AXIS_H);

      ctx.strokeStyle = theme.borderColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(pw) + 0.5, 0); ctx.lineTo(Math.round(pw) + 0.5, height);
      ctx.moveTo(0, Math.round(ph) + 0.5); ctx.lineTo(width, Math.round(ph) + 0.5);
      ctx.moveTo(0, Math.round(timeAxisY) + 0.5); ctx.lineTo(width, Math.round(timeAxisY) + 0.5);
      ctx.stroke();

      // Right Price Labels (Main Plot) — ritme seragam ala TradingView
      ctx.font = "500 12.5px 'JetBrains Mono', monospace";
      ctx.fillStyle = theme.textColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lastLy = lastBar ? priceToCoordinate(lastBar.close) : null;
      const _axisTopPad = (typeof window !== 'undefined' && window.TNCurrency) ? 36 : 10; // ruang selector mata uang di puncak sumbu
      for (let p = pFirst; p <= pMax; p += pStep) {
        const y = priceToCoordinate(p);
        if (y < _axisTopPad || y > ph - 10) continue;
        // label basic disembunyikan bila tertimpa pil posisi (penuh selebar sumbu) atau pil harga terakhir
        let blocked = false;
        for (let sk = 0; sk < axisLabelSkips.length; sk++) {
          if (Math.abs(axisLabelSkips[sk] - y) < 11) { blocked = true; break; }
        }
        if (!blocked && lastLy != null && lastLy >= 8 && lastLy <= ph - 8 && Math.abs(lastLy - y) < 11) blocked = true;
        if (blocked) continue;
        ctx.fillText(formatPrice(p), pw + 6, y);
      }

      // Last Close Price Pill on Right Axis
      if (lastBar) {
        const ly = priceToCoordinate(lastBar.close);
        const pillBlocked = axisLabelSkips.some(function (sk) { return Math.abs(sk - ly) < 20; });
        if (ly >= ((typeof window !== 'undefined' && window.TNCurrency) ? 36 : 8) && ly <= ph - 8 && !pillBlocked) {
          const isUp = lastBar.close >= lastBar.open;
          ctx.fillStyle = isUp ? '#089981' : '#f23645';
          ctx.fillRect(pw, Math.round(ly) - 10, rightAxisW, 21);
          ctx.fillStyle = '#ffffff';
          ctx.font = "600 12.5px 'JetBrains Mono', monospace";
          ctx.textAlign = 'left';
          ctx.fillText(formatPrice(lastBar.close), pw + 6, Math.round(ly) + 0.5);
        }
      }

      // 8b. Render Stacked Sub-Pane Oscillators (RSI, MACD, Stochastic, ATR, Custom overlay=false Pine Scripts!)
      for (let sp = 0; sp < subPanes.length; sp++) {
        const pane = subPanes[sp];
        const yTop = ph + sp * subH;
        const yBot = yTop + subH;

        // Top hairline divider
        ctx.strokeStyle = theme.borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, Math.round(yTop) + 0.5); ctx.lineTo(width, Math.round(yTop) + 0.5);
        ctx.stroke();

        // Compute Y scale for visible range
        let sMin = Infinity, sMax = -Infinity;
        if (pane.yMin != null && pane.yMax != null) {
          sMin = pane.yMin; sMax = pane.yMax;
        } else {
          const pls = pane.plots || [];
          for (let pi = 0; pi < pls.length; pi++) {
            const vals = pls[pi].values || [];
            for (let i = iStart; i <= iEnd; i++) {
              const v = vals[i];
              if (v != null && isFinite(v)) {
                if (v < sMin) sMin = v;
                if (v > sMax) sMax = v;
              }
            }
          }
          if (pane.hlines) {
            for (let hi = 0; hi < pane.hlines.length; hi++) {
              const hv = pane.hlines[hi].price;
              if (isFinite(hv)) { if (hv < sMin) sMin = hv; if (hv > sMax) sMax = hv; }
            }
          }
          if (!isFinite(sMin) || !isFinite(sMax)) { sMin = 0; sMax = 100; }
          const spSpan = Math.max(1e-6, sMax - sMin);
          sMin -= spSpan * 0.14;
          sMax += spSpan * 0.16;
        }

        const subY = (v) => yTop + 16 + ((sMax - v) / Math.max(1e-9, sMax - sMin)) * (subH - 22);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, yTop + 1, pw, subH - 2);
        ctx.clip();

        // Vertical time grid inside sub-pane
        ctx.strokeStyle = theme.gridColor;
        ctx.lineWidth = 1;
        for (let k = 0; k < timeTicks.length; k++) {
          ctx.beginPath(); ctx.moveTo(timeTicks[k].x, yTop); ctx.lineTo(timeTicks[k].x, yBot); ctx.stroke();
        }

        // HLines & optional band fill (e.g. RSI 70/30)
        if (pane.hlines && pane.hlines.length) {
          if (pane.bandFill && pane.hlines.length >= 2) {
            const yA = subY(pane.hlines[0].price), yB = subY(pane.hlines[1].price);
            ctx.fillStyle = pane.bandFill;
            ctx.fillRect(0, Math.min(yA, yB), pw, Math.abs(yB - yA));
          }
          for (let hi = 0; hi < pane.hlines.length; hi++) {
            const hl = pane.hlines[hi];
            const hy = Math.round(subY(hl.price)) + 0.5;
            ctx.save();
            ctx.strokeStyle = hl.color || 'rgba(148,163,184,0.32)';
            ctx.lineWidth = 1;
            ctx.setLineDash(hl.dash || [4, 4]);
            ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(pw, hy); ctx.stroke();
            ctx.restore();
          }
        }

        // Sub-pane plots (histogram + lines)
        const pls = pane.plots || [];
        let lastMainVal = null, lastMainCol = '#31c7e8';
        const valSummary = [];
        for (let pi = 0; pi < pls.length; pi++) {
          const pl = pls[pi];
          const vals = pl.values || [];
          const cols = pl.colors || null;
          const style = pl.style || 'line';
          if (n > 0) {
            for (let k = n - 1; k >= 0; k--) {
              if (vals[k] != null && isFinite(vals[k])) {
                const vc = (cols && cols[k]) || pl.color || '#31c7e8';
                if (lastMainVal == null || style !== 'histogram') { lastMainVal = vals[k]; lastMainCol = vc; }
                valSummary.push({ title: pl.title || '', val: vals[k], color: vc });
                break;
              }
            }
          }
          if (style === 'histogram') {
            const yZero = subY(0);
            const bw = Math.max(1.5, Math.min(22, barStep * 0.68));
            for (let i = iStart; i <= iEnd; i++) {
              const v = vals[i];
              if (v == null || !isFinite(v)) continue;
              const x = logicalToCoordinate(i), y = subY(v);
              ctx.fillStyle = (cols && cols[i]) || pl.color || (v >= 0 ? 'rgba(8,153,129,0.7)' : 'rgba(242,54,69,0.7)');
              ctx.fillRect(x - bw / 2, Math.min(y, yZero), bw, Math.max(1, Math.abs(yZero - y)));
            }
          } else {
            ctx.save();
            ctx.lineWidth = pl.lineWidth || 1.6;
            ctx.lineJoin = 'round';
            let prevX = null, prevY = null;
            for (let i = iStart; i <= iEnd; i++) {
              const v = vals[i];
              if (v == null || !isFinite(v)) { prevX = null; prevY = null; continue; }
              const x = logicalToCoordinate(i), y = subY(v);
              const c = (cols && cols[i]) || pl.color || '#31c7e8';
              if (prevX != null) {
                ctx.strokeStyle = c;
                ctx.beginPath(); ctx.moveTo(prevX, prevY); ctx.lineTo(x, y); ctx.stroke();
              }
              prevX = x; prevY = y;
            }
            ctx.restore();
          }
        }

        // Crosshair vertical line through sub-pane
        if (crosshairVisible && mouseX >= 0 && mouseX <= pw) {
          ctx.save();
          ctx.setLineDash(crossDash);
          ctx.strokeStyle = theme.crossColor;
          ctx.lineWidth = crossW;
          const cx = Math.round(mouseX) + 0.5;
          ctx.beginPath(); ctx.moveTo(cx, yTop); ctx.lineTo(cx, yBot); ctx.stroke();
          ctx.restore();
        }

        // Pane Title & Live Values (top-left of pane)
        ctx.font = "700 12.5px 'Inter', sans-serif";
        ctx.fillStyle = theme.textColor;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        let tx = 10;
        const pTitle = pane.title || 'Oscillator';
        ctx.fillText(pTitle, tx, yTop + 5);
        tx += ctx.measureText(pTitle).width + 10;
        ctx.font = "600 12.5px 'JetBrains Mono', monospace";
        for (let vi = 0; vi < valSummary.length; vi++) {
          const vs = valSummary[vi];
          const showTitle = vs.title && vs.title !== pTitle; // hindari "RSI RSI" / "MACD MACD"
          const str = `${showTitle ? vs.title + ' ' : ''}${formatPrice(vs.val)}`;
          ctx.fillStyle = vs.color;
          ctx.fillText(str, tx, yTop + 5);
          tx += ctx.measureText(str).width + 10;
        }
        ctx.restore();

        // Right-axis ticks for sub-pane
        ctx.font = "500 12.5px 'JetBrains Mono', monospace";
        ctx.fillStyle = theme.textColor;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const ticks = (pane.hlines && pane.hlines.length) ? pane.hlines.map(h => h.price) : [sMax, (sMax + sMin) / 2, sMin];
        const _subLy = lastMainVal != null ? Math.max(yTop + 10, Math.min(yBot - 10, subY(lastMainVal))) : null;
        for (let ti = 0; ti < ticks.length; ti++) {
          const tv = ticks[ti];
          const ty = subY(tv);
          if (ty < yTop + 9 || ty > yBot - 9) continue;
          if (_subLy != null && Math.abs(_subLy - ty) < 18) continue; // jangan tumpuk pil nilai terakhir
          ctx.fillText(formatPrice(tv), pw + 6, ty);
        }
        if (lastMainVal != null) {
          const ly = _subLy;
          ctx.fillStyle = lastMainCol;
          ctx.fillRect(pw, ly - 9.5, rightAxisW, 19);
          ctx.fillStyle = '#ffffff';
          ctx.font = "600 12.5px 'JetBrains Mono', monospace";
          ctx.fillText(formatPrice(lastMainVal), pw + 6, ly + 0.5);
        }
      }

      // Bottom Time Labels
      const visSpanSec = (candleData[iEnd] && candleData[iStart]) ? Math.max(60, candleData[iEnd].time - candleData[iStart].time) : 86400;
      ctx.font = "500 13px 'JetBrains Mono', monospace";
      ctx.fillStyle = theme.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let k = 0; k < timeTicks.length; k++) {
        const tk = timeTicks[k];
        if (tk.x < 36 || tk.x > pw - 36) continue;
        ctx.fillText(fmtAxisTime(tk.time, visSpanSec), tk.x, timeAxisY + BOTTOM_AXIS_H / 2 + 0.5);
      }

      // Crosshair Axis Labels (Price + Time)
      if (mouseX >= 0 && mouseX <= pw && mouseY >= 0 && mouseY <= timeAxisY) {
        if (mouseY <= ph) {
          const hp = coordinateToPrice(mouseY);
          if (hp != null) {
            ctx.fillStyle = theme.crossLabelBg;
            ctx.fillRect(pw + 1, mouseY - 10, rightAxisW - 2, 20);
            ctx.fillStyle = '#ffffff';
            ctx.font = "600 13px 'JetBrains Mono', monospace";
            ctx.textAlign = 'left';
            ctx.fillText(formatPrice(hp), pw + 7, mouseY + 0.5);
          }
        }
        if (n > 0) {
          const li = Math.round(coordinateToLogical(mouseX));
          let tsVal = null;
          if (li >= 0 && li < n) tsVal = candleData[li].time;
          else if (n >= 2) {
            const stepT = Math.max(60, candleData[n - 1].time - candleData[n - 2].time);
            tsVal = li >= n ? candleData[n - 1].time + (li - (n - 1)) * stepT : candleData[0].time + li * stepT;
          }
          if (tsVal != null) {
            const tStr = fmtCrossTime(tsVal);
            ctx.font = "600 13px 'JetBrains Mono', monospace";
            const tw = ctx.measureText(tStr).width + 14;
            const bx = Math.max(2, Math.min(pw - tw - 2, mouseX - tw / 2));
            ctx.fillStyle = theme.crossLabelBg;
            ctx.fillRect(bx, timeAxisY + 2, tw, BOTTOM_AXIS_H - 4);
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText(tStr, bx + tw / 2, timeAxisY + BOTTOM_AXIS_H / 2 + 0.5);
          }
        }
      }
    }

    // ==================== NATIVE INTERACTIONS (PAN, CURSOR-ANCHORED ZOOM, AXIS SCALE) ====================
    canvas.addEventListener('dragstart', (e) => e.preventDefault());
    // Space = temporary Hand/Pan tool (like TradingView), also works while a drawing tool is armed
    let spacePanDown = false;
    function setSpacePan(on) {
      if (spacePanDown === on) return;
      spacePanDown = on;
      const st = document.getElementById('chartStage');
      if (st) st.classList.toggle('space-pan', on);
    }
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space') return;
      const t = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
      setSpacePan(true);
      if (document.activeElement === document.body) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') setSpacePan(false); });
    window.addEventListener('blur', () => setSpacePan(false));

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      e.preventDefault();
      if (window.getSelection) { try { window.getSelection().removeAllRanges(); } catch (err) {} }
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      dragStartX = x; dragStartY = y;
      dragStartFrom = viewFrom; dragStartTo = viewTo;
      dragStartPMin = pMin; dragStartPMax = pMax;
      movedDist = 0;

      const forcePan = e.button === 1 || spacePanDown;
      if (forcePan && x < plotW() && y < plotH()) {
        dragMode = 'pan';
      } else if (x >= plotW() && y < plotH()) {
        dragMode = 'priceScale';
        autoScale = false;
      } else if (y >= plotH() && x < plotW()) {
        dragMode = 'timeScale';
      } else if (x < plotW() && y < plotH()) {
        dragMode = 'pan';
      }
      if (dragMode) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      mouseX = x; mouseY = y;

      if (dragMode === 'pan') {
        const dx = x - dragStartX, dy = y - dragStartY;
        movedDist = Math.max(movedDist, Math.hypot(dx, dy));
        const span = dragStartTo - dragStartFrom;
        const dBars = -(dx / plotW()) * span;
        viewFrom = dragStartFrom + dBars;
        viewTo = dragStartTo + dBars;
        // Drag vertikal → skala harga jadi manual & chart ikut naik/turun (seperti TradingView)
        if (autoScale && Math.abs(dy) > 3) autoScale = false;
        if (!autoScale) {
          const dPrice = (dy / plotH()) * (dragStartPMax - dragStartPMin);
          pMin = dragStartPMin + dPrice;
          pMax = dragStartPMax + dPrice;
        } else {
          computeAutoPriceRange();
        }
        emitRangeChange();
        scheduleRender();
        return;
      }

      if (dragMode === 'priceScale') {
        const dy = y - dragStartY;
        movedDist = Math.max(movedDist, Math.abs(dy));
        const factor = Math.exp(dy * 0.006);
        const mid = (dragStartPMin + dragStartPMax) / 2;
        const half = Math.max(Math.max(1e-9, Math.abs(mid) * 1e-5), ((dragStartPMax - dragStartPMin) / 2) * factor);
        pMin = mid - half;
        pMax = mid + half;
        scheduleRender();
        return;
      }

      if (dragMode === 'timeScale') {
        const dx = x - dragStartX;
        movedDist = Math.max(movedDist, Math.abs(dx));
        const factor = Math.exp(-dx * 0.005);
        const oldSpan = dragStartTo - dragStartFrom;
        const newSpan = Math.max(12, Math.min(Math.max(4000, candleData.length + 200), oldSpan * factor));
        viewFrom = dragStartTo - newSpan;
        viewTo = dragStartTo;
        emitRangeChange();
        scheduleRender();
        return;
      }

      emitCrosshair();
      scheduleRender();
    });

    canvas.addEventListener('pointerup', (e) => {
      const wasPan = dragMode === 'pan';
      dragMode = null;
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      if (wasPan && movedDist < 5 && candleData.length) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        if (x >= 0 && x <= plotW() && y >= 0 && y <= plotH()) {
          const logical = coordinateToLogical(x);
          const idx = Math.round(logical);
          const bar = (idx >= 0 && idx < candleData.length) ? candleData[idx] : null;
          const param = { point: { x, y }, logical, time: bar ? bar.time : undefined };
          for (let i = 0; i < clickListeners.length; i++) {
            try { clickListeners[i](param); } catch (err) {}
          }
        }
      }
    });

    canvas.addEventListener('pointercancel', () => {
      dragMode = null;
    });

    canvas.addEventListener('pointerleave', () => {
      mouseX = -1; mouseY = -1;
      emitCrosshair();
      scheduleRender();
    });

    canvas.addEventListener('dblclick', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (x >= plotW()) {
        autoScale = true;
        scheduleRender();
      } else if (y >= plotH()) {
        timeScaleApi.fitContent();
      }
    });

    // Cursor-Anchored Smooth Wheel Zoom (like LuxAlgo Vela)
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!candleData.length) return;
      const r = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(plotW(), e.clientX - r.left));
      const frac = x / plotW();
      const anchor = coordinateToLogical(x);
      const oldSpan = viewTo - viewFrom;
      const factor = e.deltaY > 0 ? 1.14 : 0.875;
      const maxSpan = Math.max(3000, candleData.length + 200);
      const newSpan = Math.max(12, Math.min(maxSpan, oldSpan * factor));
      viewFrom = anchor - frac * newSpan;
      viewTo = viewFrom + newSpan;
      if (autoScale) computeAutoPriceRange();
      emitRangeChange();
      scheduleRender();
    }, { passive: false });

    // ==================== PUBLIC COMPATIBLE API ====================
    const timeScaleApi = {
      getVisibleLogicalRange: () => ({ from: viewFrom, to: viewTo }),
      setVisibleLogicalRange: (range) => {
        if (!range || !isFinite(range.from) || !isFinite(range.to) || range.to <= range.from) return;
        viewFrom = range.from;
        viewTo = range.to;
        if (autoScale) computeAutoPriceRange();
        emitRangeChange();
        scheduleRender();
      },
      fitContent: () => {
        if (!candleData.length) return;
        autoScale = true;
        const n = candleData.length;
        const show = Math.min(n, 2400);
        viewFrom = Math.max(0, n - show);
        viewTo = n + Math.max(4, Math.round(show * 0.03));
        computeAutoPriceRange();
        emitRangeChange();
        scheduleRender();
      },
      logicalToCoordinate,
      coordinateToLogical,
      height: () => BOTTOM_AXIS_H + totalSubH(),
      subscribeVisibleLogicalRangeChange: (cb) => { if (typeof cb === 'function') rangeListeners.push(cb); }
    };

    const rightPriceScaleApi = {
      width: () => getRightAxisW(),
      applyOptions: () => {}
    };

    syncCanvasSize();

    return {
      applyOptions: (opts) => {
        applyThemeFromOpts(opts);
        if (opts && typeof opts.watermarkVisible === 'boolean') watermarkVisible = opts.watermarkVisible;
        if (opts && typeof opts.watermarkOpacity === 'number') { watermarkOpacity = opts.watermarkOpacity; applyThemeFromOpts(initialOpts); }
        if (opts && typeof opts.watermarkColor === 'string') { watermarkColorHex = opts.watermarkColor; applyThemeFromOpts(initialOpts); }
        if (opts && typeof opts.watermarkSize === 'number' && opts.watermarkSize > 0) { watermarkSize = opts.watermarkSize; }
        if (opts && opts.grid) {
          if (opts.grid.vertLines && typeof opts.grid.vertLines.visible === 'boolean') gridVVisible = opts.grid.vertLines.visible;
          if (opts.grid.horzLines && typeof opts.grid.horzLines.visible === 'boolean') gridHVisible = opts.grid.horzLines.visible;
        }
        if (opts && typeof opts.sessionBreaks === 'boolean') sessionBreaksVisible = opts.sessionBreaks;
        if (opts && typeof opts.sessionBreakColor === 'string') theme.sessionBreakColor = opts.sessionBreakColor;
        if (opts && opts.crosshair) {
          if (typeof opts.crosshair.visible === 'boolean') crosshairVisible = opts.crosshair.visible;
          if (typeof opts.crosshair.width === 'number') crossW = Math.max(1, opts.crosshair.width);
          if (typeof opts.crosshair.style === 'string') crossDash = opts.crosshair.style === 'solid' ? [] : (opts.crosshair.style === 'dotted' ? [1, 3] : [4, 4]);
        }
        if (opts && typeof opts.lastPriceLine === 'boolean') lastPriceLineVisible = opts.lastPriceLine;
        if (opts && typeof opts.bodyVisible === 'boolean') candleOpts.bodyVisible = opts.bodyVisible;
        if (opts && typeof opts.borderVisible === 'boolean') candleOpts.borderVisible = opts.borderVisible;
        if (opts && typeof opts.wickVisible === 'boolean') candleOpts.wickVisible = opts.wickVisible;
        if (opts && typeof opts.borderUpColor === 'string') candleOpts.borderUpColor = opts.borderUpColor;
        if (opts && typeof opts.borderDownColor === 'string') candleOpts.borderDownColor = opts.borderDownColor;
        if (opts && typeof opts.pricePrecision === 'number') pricePrecisionOverride = opts.pricePrecision;
        syncCanvasSize();
        scheduleRender();
      },
      setCandleColors: (up, down) => {
        if (typeof up === 'string' && up) { candleOpts.upColor = up; candleOpts.wickUpColor = up; }
        if (typeof down === 'string' && down) { candleOpts.downColor = down; candleOpts.wickDownColor = down; }
        scheduleRender();
      },
      setWickColors: (wUp, wDn) => {
        if (typeof wUp === 'string' && wUp) candleOpts.wickUpColor = wUp;
        if (typeof wDn === 'string' && wDn) candleOpts.wickDownColor = wDn;
        scheduleRender();
      },
      setAxisLabelSkips: (arr) => {
        axisLabelSkips = Array.isArray(arr) ? arr.slice() : [];
        scheduleRender();
      },
      setOrderLines: (lines) => {
        orderLines = Array.isArray(lines) ? lines : [];
        scheduleRender();
      },
      setIndicatorLayers: (layers) => {
        indicatorLayers = Array.isArray(layers) ? layers : [];
        if (autoScale) computeAutoPriceRange();
        scheduleRender();
      },
      setChartType: (type) => {
        chartType = type || 'candles';
        scheduleRender();
      },
      getChartType: () => chartType,
      timeScale: () => timeScaleApi,
      priceScale: () => rightPriceScaleApi,
      subscribeCrosshairMove: (cb) => { if (typeof cb === 'function') crosshairListeners.push(cb); },
      subscribeClick: (cb) => { if (typeof cb === 'function') clickListeners.push(cb); },
      addCandlestickSeries: (opts) => {
        candleOpts = Object.assign(candleOpts, opts || {});
        return {
          setData: (arr) => {
            candleData = Array.isArray(arr) ? arr : [];
            timeToIdx = new Map();
            for (let i = 0; i < candleData.length; i++) timeToIdx.set(candleData[i].time, i);
            autoScale = true;
            computeAutoPriceRange();
            scheduleRender();
          },
          update: (bar) => {
            if (!bar) return;
            const n = candleData.length;
            if (n > 0 && candleData[n - 1].time === bar.time) {
              candleData[n - 1] = bar;
            } else {
              timeToIdx.set(bar.time, n);
              candleData.push(bar);
            }
            if (autoScale) computeAutoPriceRange();
            scheduleRender();
          },
          priceToCoordinate,
          coordinateToPrice
        };
      },
      addHistogramSeries: () => ({
        setData: (arr) => { volumeData = Array.isArray(arr) ? arr : []; scheduleRender(); },
        update: (bar) => {
          if (!bar) return;
          const n = volumeData.length;
          if (n > 0 && volumeData[n - 1].time === bar.time) volumeData[n - 1] = bar;
          else volumeData.push(bar);
          scheduleRender();
        },
        priceScale: () => ({ applyOptions: () => {} })
      }),
      addLineSeries: (opts) => {
        const entry = { opts: Object.assign({ color: '#31c7e8', lineWidth: 1.6 }, opts || {}), data: [] };
        lineSeriesList.push(entry);
        return {
          applyOptions: (o) => { Object.assign(entry.opts, o || {}); scheduleRender(); },
          setData: (arr) => { entry.data = Array.isArray(arr) ? arr : []; scheduleRender(); },
          update: (pt) => {
            if (!pt) return;
            const n = entry.data.length;
            if (n > 0 && entry.data[n - 1].time === pt.time) entry.data[n - 1] = pt;
            else entry.data.push(pt);
            scheduleRender();
          }
        };
      }
    };
  }

  global.TradeNataChart = {
    createChart,
    formatPrice,
    CrosshairMode: { Normal: 0 },
    LineStyle: { Solid: 0, Dotted: 1, Dashed: 2 }
  };
})(window);
