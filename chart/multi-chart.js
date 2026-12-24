/* TradeNata Multi-Chart Layouts (1-8 tampilan) — tiap pane punya Symbol & TF sendiri */
(function () {
  'use strict';
  const WS = document.querySelector('.workspace');
  const sel = document.getElementById('layoutSel');
  if (!WS || !sel || !window.TradeNataChart || !window.TN) return;

  const LAYOUT_KEY = 'tradenata_layout_v1';
  const PANES_KEY = 'tradenata_layout_panes_v1';
  const DEFAULT_PANES = [
    { sym: 'XAUUSD_LOCAL', tf: 'M15' },
    { sym: 'XAUUSD_LOCAL', tf: 'H1' },
    { sym: 'XAUUSD_LOCAL', tf: 'H4' },
    { sym: 'XAUUSD_LOCAL', tf: 'D1' },
    { sym: 'XAUUSD_LOCAL', tf: 'M5' },
    { sym: 'XAUUSD_LOCAL', tf: 'H12' },
    { sym: 'XAUUSD_LOCAL', tf: 'W1' }
  ];
  const LOCAL_TFS = [['M1', '1m'], ['M2', '2m'], ['M4', '4m'], ['M6', '6m'], ['M12', '12m'], ['M5', '5m'], ['M15', '15m'], ['M30', '30m'], ['H1', '1h'], ['H4', '4h'], ['H12', '12h'], ['D1', '1D'], ['W1', '1W'], ['MN', '1M'], ['M3', '3m'], ['M10', '10m'], ['M45', '45m'], ['H2', '2h'], ['H3', '3h'], ['H6', '6h'], ['H8', '8h'], ['D3', '3D'], ['MN3', '3M'], ['MN6', '6M']];
  const BT_TFS = [['M1', '1m'], ['M5', '5m'], ['M15', '15m'], ['M30', '30m'], ['H1', '1h'], ['H2', '2h'], ['H4', '4h'], ['H8', '8h'], ['H12', '12h'], ['D1', '1D'], ['W1', '1W']];
  const panes = [];
  let layoutN = 1;

  function isLocal(sym) { return !sym || sym === 'XAUUSD_LOCAL'; }

  function symbolOptions() {
    const opts = [{ id: 'XAUUSD_LOCAL', label: 'XAUUSD' }];
    const P = window.TNBittime && window.TNBittime.PAIRS ? window.TNBittime.PAIRS : {};
    const list = Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return p && p.id !== 'XAUUSD_LOCAL' && p.label; });
    list.sort(function (a, b) { return String(a.label).localeCompare(String(b.label)); });
    list.forEach(function (p) { opts.push({ id: p.id, label: p.label }); });
    return opts;
  }
  function tfListFor(sym) { return isLocal(sym) ? LOCAL_TFS : BT_TFS; }
  function defaultTfFor(sym) { return isLocal(sym) ? 'M15' : 'M15'; }

  function paneTheme() {
    const C = window.TradeNataChart;
    return {
      layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#94a3b8', fontFamily: "'JetBrains Mono', monospace" },
      grid: { vertLines: { color: 'rgba(255,255,255,0.032)' }, horzLines: { color: 'rgba(255,255,255,0.032)' } },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.07)' },
      timeScale: { borderColor: 'rgba(255,255,255,0.07)', timeVisible: true, secondsVisible: false },
      crosshair: {
        mode: C.CrosshairMode ? C.CrosshairMode.Normal : 0,
        vertLine: { color: 'rgba(148,163,184,0.42)', width: 1, style: C.LineStyle ? C.LineStyle.Dashed : 2, labelBackgroundColor: '#363a45' },
        horzLine: { color: 'rgba(148,163,184,0.42)', width: 1, style: C.LineStyle ? C.LineStyle.Dashed : 2, labelBackgroundColor: '#363a45' }
      }
    };
  }

  function paintPaneData(p, keepRange) {
    const shift = ((window.TN && window.TN.state && window.TN.state.tzHours) || 7) * 3600;
    const rows = p.rows;
    let prec = 2;
    if (rows.length) {
      const lastP = Math.abs(rows[rows.length - 1][4]);
      if (lastP >= 10000) prec = 0; else if (lastP >= 1000) prec = 2; else if (lastP >= 1) prec = 4; else prec = 6;
    }
    try { p.candle.applyOptions({ priceFormat: { type: 'price', precision: prec, minMove: Math.pow(10, -prec) } }); } catch (e) {}
    p.candle.setData(rows.map(function (r) { return { time: r[0] + shift, open: r[1], high: r[2], low: r[3], close: r[4] }; }));
    p.vol.setData(rows.map(function (r) { return { time: r[0] + shift, value: r[5], color: r[4] >= r[1] ? 'rgba(38,166,154,0.30)' : 'rgba(239,83,80,0.30)' }; }));
    if (keepRange) { try { p.chart.timeScale().setVisibleLogicalRange(keepRange); } catch (e) {} }
    else { p.chart.timeScale().fitContent(); }
  }

  let scrollTimer = null;
  function scheduleOlderCheck(p) {
    if (p.loadingOlder || p.noMoreOlder) return;
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { loadOlderPane(p); }, 160);
  }

  async function loadOlderPane(p) {
    if (p.loadingOlder || p.noMoreOlder || !p.rows.length) return;
    const lr = p.chart.timeScale().getVisibleLogicalRange();
    if (!lr || lr.from > 80) return;
    p.loadingOlder = true;
    const myReq = p.reqId;
    try {
      const firstT = p.rows[0][0];
      let url;
      if (isLocal(p.sym)) {
        url = '/api/candles?' + new URLSearchParams({ tf: p.tf, to: String(firstT - 1), limit: '3000', dir: 'desc' }).toString();
      } else {
        url = '/api/bittime/candles?' + new URLSearchParams({ symbol: p.sym, tf: p.tf, to: String(firstT - 1), limit: '720' }).toString();
      }
      const res = await fetch(url);
      const data = await res.json();
      if (myReq !== p.reqId) return;
      const older = ((data && data.candles) || []).filter(function (r) { return r[0] < firstT; }).sort(function (a, b) { return a[0] - b[0]; });
      if (!older.length) { p.noMoreOlder = true; return; }
      // buang yg duplikat (time < firstT sudah difilter)
      const cur = p.chart.timeScale().getVisibleLogicalRange();
      p.rows = older.concat(p.rows);
      const added = older.length;
      paintPaneData(p, cur ? { from: cur.from + added, to: cur.to + added } : null);
    } catch (e) {} finally { p.loadingOlder = false; }
  }

  async function loadPane(p) {
    const myReq = ++p.reqId;
    p.loadingOlder = false; p.noMoreOlder = false;
    try {
      let url;
      if (isLocal(p.sym)) {
        url = '/api/candles?' + new URLSearchParams({ tf: p.tf, limit: '3000', dir: 'desc' }).toString();
      } else {
        url = '/api/bittime/candles?' + new URLSearchParams({ symbol: p.sym, tf: p.tf, limit: '1000' }).toString();
      }
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (myReq !== p.reqId || data.error) return;
      p.rows = (data.candles || []).slice().sort(function (a, b) { return a[0] - b[0]; });
      paintPaneData(p, null);
      p.lastDataOk = p.rows.length > 0;
    } catch (e) {}
  }

  function rebuildTfSelect(p, sym, keepTf) {
    const list = tfListFor(sym);
    p.selTf.innerHTML = '';
    list.forEach(function (o) { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; p.selTf.appendChild(op); });
    const valid = list.some(function (o) { return o[0] === keepTf; });
    p.selTf.value = valid ? keepTf : defaultTfFor(sym);
    p.tf = p.selTf.value;
  }

  function createPane(idx, cfg) {
    const syms = symbolOptions();
    const sym = (cfg && cfg.sym && syms.some(function (s) { return s.id === cfg.sym; })) ? cfg.sym : 'XAUUSD_LOCAL';
    const tf = (cfg && cfg.tf) || (DEFAULT_PANES[idx % DEFAULT_PANES.length] || DEFAULT_PANES[0]).tf;

    const el = document.createElement('div');
    el.className = 'mc-pane';
    el.innerHTML = '<div class="mc-head"><select class="mc-symsel" title="Ganti simbol / pair pane ini"></select><select class="mc-tf" title="Timeframe pane ini"></select></div><div class="mc-chart"></div>';
    const selSym = el.querySelector('.mc-symsel');
    const selTf = el.querySelector('.mc-tf');
    syms.forEach(function (s) { const op = document.createElement('option'); op.value = s.id; op.textContent = s.label; selSym.appendChild(op); });
    selSym.value = sym;
    WS.appendChild(el);

    const chartEl = el.querySelector('.mc-chart');
    const chart = window.TradeNataChart.createChart(chartEl, Object.assign({}, paneTheme(), {
      width: Math.max(50, chartEl.clientWidth || 300), height: Math.max(50, chartEl.clientHeight || 200)
    }));
    const candle = chart.addCandlestickSeries({
      upColor: '#089981', downColor: '#f23645', borderVisible: false,
      wickUpColor: '#089981', wickDownColor: '#f23645',
      priceFormat: { type: 'price', precision: 2, minMove: 0.01 }
    });
    const vol = chart.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: '' });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });

    const p = { el: el, chart: chart, candle: candle, vol: vol, selSym: selSym, selTf: selTf, sym: sym, tf: tf, reqId: 0, rows: [], loadingOlder: false, noMoreOlder: false };
    rebuildTfSelect(p, sym, tf);
    panes.push(p);

    selSym.addEventListener('change', function () {
      p.sym = selSym.value;
      rebuildTfSelect(p, p.sym, p.tf);
      loadPane(p); savePanes();
    });
    selTf.addEventListener('change', function () { p.tf = selTf.value; loadPane(p); savePanes(); });
    el.addEventListener('pointerdown', function () {
      panes.forEach(function (x) { x.el.classList.toggle('mc-active', x === p); });
    }, true);
    try {
      new ResizeObserver(function () {
        try { chart.applyOptions({ width: Math.max(50, chartEl.clientWidth), height: Math.max(50, chartEl.clientHeight) }); } catch (e) {}
      }).observe(el);
    } catch (e) {}
    try {
      chart.timeScale().subscribeVisibleLogicalRangeChange(function (lr) {
        if (!lr || lr.from > 80) return;
        scheduleOlderCheck(p);
      });
    } catch (e) {}
    setTimeout(function () { loadPane(p); }, 30);
    return p;
  }

  function destroyPane() {
    const p = panes.pop();
    if (!p) return;
    try { if (p.chart && p.chart.remove) p.chart.remove(); } catch (e) {}
    p.el.remove();
  }

  function savePanes() {
    try { localStorage.setItem(PANES_KEY, JSON.stringify(panes.map(function (p) { return { sym: p.sym, tf: p.tf }; }))); } catch (e) {}
  }

  function setLayout(n) {
    if ([1, 2, 3, 4, 6, 8].indexOf(n) < 0) n = 1;
    layoutN = n;
    WS.classList.toggle('multi', n > 1);
    ['layout-2', 'layout-3', 'layout-4', 'layout-6', 'layout-8'].forEach(function (c) { WS.classList.remove(c); });
    if (n > 1) WS.classList.add('layout-' + n);
    sel.querySelectorAll('.layout-btn').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.n) === n); });

    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(PANES_KEY) || '[]') || []; } catch (e) {}
    const need = n - 1;
    while (panes.length < need) createPane(panes.length, saved[panes.length]);
    while (panes.length > need) destroyPane();

    setTimeout(function () {
      try {
        const c = document.getElementById('chartContainer');
        if (window.TN && window.TN.chart && c) window.TN.chart.applyOptions({ width: c.clientWidth, height: c.clientHeight });
      } catch (e) {}
      panes.forEach(function (p) {
        try {
          const ch = p.el.querySelector('.mc-chart');
          p.chart.applyOptions({ width: Math.max(50, ch.clientWidth), height: Math.max(50, ch.clientHeight) });
        } catch (e) {}
      });
    }, 80);
    try { localStorage.setItem(LAYOUT_KEY, String(n)); } catch (e) {}
    savePanes();
  }

  sel.addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('.layout-btn') : null;
    if (!b) return;
    setLayout(Number(b.dataset.n));
  });

  // katalog Bittime bisa selesai dimuat belakangan → refresh opsi symbol di semua pane
  setTimeout(function () {
    const syms = symbolOptions();
    if (syms.length < 3) return;
    panes.forEach(function (p) {
      const cur = p.selSym.value;
      p.selSym.innerHTML = '';
      syms.forEach(function (s) { const op = document.createElement('option'); op.value = s.id; op.textContent = s.label; p.selSym.appendChild(op); });
      p.selSym.value = cur;
    });
  }, 2500);

  let savedLayout = 1;
  try { savedLayout = Number(localStorage.getItem(LAYOUT_KEY) || '1') || 1; } catch (e) {}
  if (savedLayout !== 1) setTimeout(function () { setLayout(savedLayout); }, 150);

  window.TNLayout = { setLayout: setLayout, getLayout: function () { return layoutN; }, panes: panes };
})();
