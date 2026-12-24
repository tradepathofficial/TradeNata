/* ==================== TRADENATA INDICATORS LIBRARY & PINE SCRIPT™ v5 STUDIO ====================
 * 100% In-House Indicator Engine + Pine Script v4/v5 Transpiler & Runtime
 * - 12 Pro Built-In Indicators (Overlays, Oscillators, & Smart Money FVG/Swing)
 * - Unlimited Custom Indicators on Chart (Multiple Overlays + Stacked Bottom Oscillator Panes)
 * - Dockable Pine Script Editor (Templates, Syntax Error Console, Save to "My Scripts", Add to Chart)
 * - Dynamic Indicator Inputs Settings Modal + Interactive On-Chart Legend (Eye / Gear / Code / Remove)
 * ================================================================================================= */
(function () {
  const TN = window.TN;
  if (!TN) return;

  const ACTIVE_KEY = 'tradenata_active_indicators_v1';
  const SCRIPTS_KEY = 'tradenata_my_pine_scripts_v1';

  // ==================== PINE COLOR & STYLE CONSTANTS ====================
  const PINE_COLORS = {
    aqua: '#31c7e8', blue: '#3b82f6', fuchsia: '#e879f9', gray: '#94a3b8', grey: '#94a3b8',
    green: '#089981', lime: '#22c55e', maroon: '#991b1b', navy: '#1e3a8a', olive: '#84cc16',
    orange: '#f59e0b', purple: '#a855f7', red: '#f23645', silver: '#cbd5e1', teal: '#14b8a6',
    white: '#f8fafc', yellow: '#eab308', black: '#0f172a'
  };

  function colorToRgba(col, transp = 0) {
    if (!col) return null;
    let c = String(col).trim();
    if (PINE_COLORS[c.toLowerCase()]) c = PINE_COLORS[c.toLowerCase()];
    const alpha = Math.max(0, Math.min(1, 1 - (Number(transp) || 0) / 100));
    if (c.startsWith('rgba(') || c.startsWith('rgb(')) return c;
    let hex = c.replace('#', '');
    if (hex.length === 8) hex = hex.slice(0, 6); // RRGGBBAA → ambil RGB saja
    else if (hex.length === 4) hex = hex.slice(0, 3);
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    if (hex.length !== 6) return `rgba(49,199,232,${alpha})`;
    const num = parseInt(hex, 16);
    if (isNaN(num)) return `rgba(49,199,232,${alpha})`;
    return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha.toFixed(3)})`;
  }

  // ==================== VECTORIZED TA STANDARD LIBRARY ====================
  function makeTA(candles) {
    const N = candles.length;
    const open = new Float64Array(N);
    const high = new Float64Array(N);
    const low = new Float64Array(N);
    const close = new Float64Array(N);
    const volume = new Float64Array(N);
    const hl2 = new Float64Array(N);
    const hlc3 = new Float64Array(N);
    const ohlc4 = new Float64Array(N);
    const timeArr = new Float64Array(N);

    for (let i = 0; i < N; i++) {
      const r = candles[i];
      timeArr[i] = r[0]; open[i] = r[1]; high[i] = r[2]; low[i] = r[3]; close[i] = r[4]; volume[i] = r[5] || 0;
      hl2[i] = (r[2] + r[3]) * 0.5;
      hlc3[i] = (r[2] + r[3] + r[4]) / 3;
      ohlc4[i] = (r[1] + r[2] + r[3] + r[4]) * 0.25;
    }

    function toArr(s) {
      if (s instanceof Float64Array || Array.isArray(s)) return s;
      if (typeof s === 'string') {
        const k = s.toLowerCase();
        if (k === 'open') return open;
        if (k === 'high') return high;
        if (k === 'low') return low;
        if (k === 'hl2') return hl2;
        if (k === 'hlc3') return hlc3;
        if (k === 'ohlc4') return ohlc4;
        if (k === 'volume') return volume;
        return close;
      }
      const out = new Array(N).fill(Number(s));
      return out;
    }

    function sma(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const out = new Array(N).fill(null);
      let sum = 0, valid = 0;
      for (let i = 0; i < N; i++) {
        const v = a[i];
        if (v != null && isFinite(v)) { sum += v; valid++; }
        if (i >= P) {
          const old = a[i - P];
          if (old != null && isFinite(old)) { sum -= old; valid--; }
        }
        if (i >= P - 1 && valid === P) out[i] = sum / P;
      }
      return out;
    }

    function ema(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const out = new Array(N).fill(null);
      const k = 2 / (P + 1);
      let prev = null, seedSum = 0, seedCnt = 0;
      for (let i = 0; i < N; i++) {
        const v = a[i];
        if (v == null || !isFinite(v)) continue;
        if (prev == null) {
          seedSum += v; seedCnt++;
          if (seedCnt === P) { prev = seedSum / P; out[i] = prev; }
        } else {
          prev = v * k + prev * (1 - k);
          out[i] = prev;
        }
      }
      return out;
    }

    function rma(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const out = new Array(N).fill(null);
      const alpha = 1 / P;
      let prev = null, seedSum = 0, seedCnt = 0;
      for (let i = 0; i < N; i++) {
        const v = a[i];
        if (v == null || !isFinite(v)) continue;
        if (prev == null) {
          seedSum += v; seedCnt++;
          if (seedCnt === P) { prev = seedSum / P; out[i] = prev; }
        } else {
          prev = alpha * v + (1 - alpha) * prev;
          out[i] = prev;
        }
      }
      return out;
    }

    function wma(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const out = new Array(N).fill(null);
      const denom = (P * (P + 1)) / 2;
      for (let i = P - 1; i < N; i++) {
        let sum = 0, ok = true;
        for (let j = 0; j < P; j++) {
          const v = a[i - j];
          if (v == null || !isFinite(v)) { ok = false; break; }
          sum += v * (P - j);
        }
        if (ok) out[i] = sum / denom;
      }
      return out;
    }

    function stdev(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 20));
      const m = sma(a, P);
      const out = new Array(N).fill(null);
      for (let i = P - 1; i < N; i++) {
        if (m[i] == null) continue;
        let sq = 0;
        for (let j = 0; j < P; j++) {
          const d = a[i - j] - m[i];
          sq += d * d;
        }
        out[i] = Math.sqrt(sq / P);
      }
      return out;
    }

    function tr() {
      const out = new Array(N).fill(0);
      for (let i = 0; i < N; i++) {
        if (i === 0) out[i] = high[i] - low[i];
        else out[i] = Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1]));
      }
      return out;
    }

    function atr(len) {
      return rma(tr(), len || 14);
    }

    function rsi(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const gains = new Array(N).fill(0), losses = new Array(N).fill(0);
      for (let i = 1; i < N; i++) {
        const chg = a[i] - a[i - 1];
        gains[i] = chg > 0 ? chg : 0;
        losses[i] = chg < 0 ? -chg : 0;
      }
      const avgG = rma(gains, P), avgL = rma(losses, P);
      const out = new Array(N).fill(null);
      for (let i = 0; i < N; i++) {
        if (avgG[i] == null || avgL[i] == null) continue;
        if (avgL[i] === 0) out[i] = 100;
        else {
          const rs = avgG[i] / avgL[i];
          out[i] = 100 - 100 / (1 + rs);
        }
      }
      return out;
    }

    function macd(src, fast, slow, sig) {
      const f = ema(src, fast || 12), s = ema(src, slow || 26);
      const mLine = new Array(N).fill(null);
      for (let i = 0; i < N; i++) if (f[i] != null && s[i] != null) mLine[i] = f[i] - s[i];
      const sLine = ema(mLine, sig || 9);
      const hist = new Array(N).fill(null);
      for (let i = 0; i < N; i++) if (mLine[i] != null && sLine[i] != null) hist[i] = mLine[i] - sLine[i];
      return [mLine, sLine, hist];
    }

    function bb(src, len, mult) {
      const mid = sma(src, len || 20);
      const sd = stdev(src, len || 20);
      const m = Number(mult != null ? mult : 2);
      const up = new Array(N).fill(null), lo = new Array(N).fill(null);
      for (let i = 0; i < N; i++) {
        if (mid[i] != null && sd[i] != null) {
          up[i] = mid[i] + m * sd[i];
          lo[i] = mid[i] - m * sd[i];
        }
      }
      return [mid, up, lo];
    }

    function supertrend(mult, atrLen) {
      const m = Number(mult != null ? mult : 3);
      const a = atr(atrLen || 10);
      const st = new Array(N).fill(null);
      const dir = new Array(N).fill(1);
      const upper = new Array(N).fill(null);
      const lower = new Array(N).fill(null);
      for (let i = 0; i < N; i++) {
        if (a[i] == null) continue;
        const basicUp = hl2[i] + m * a[i];
        const basicLo = hl2[i] - m * a[i];
        if (i === 0 || upper[i - 1] == null) {
          upper[i] = basicUp; lower[i] = basicLo;
          dir[i] = -1; st[i] = lower[i];
        } else {
          upper[i] = (basicUp < upper[i - 1] || close[i - 1] > upper[i - 1]) ? basicUp : upper[i - 1];
          lower[i] = (basicLo > lower[i - 1] || close[i - 1] < lower[i - 1]) ? basicLo : lower[i - 1];
          const prevDir = dir[i - 1];
          if (prevDir === -1) {
            dir[i] = close[i] < lower[i] ? 1 : -1;
          } else {
            dir[i] = close[i] > upper[i] ? -1 : 1;
          }
          st[i] = dir[i] === -1 ? lower[i] : upper[i];
        }
      }
      return [st, dir];
    }

    function highest(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const out = new Array(N).fill(null);
      for (let i = P - 1; i < N; i++) {
        let mx = -Infinity;
        for (let j = 0; j < P; j++) if (a[i - j] != null && a[i - j] > mx) mx = a[i - j];
        if (isFinite(mx)) out[i] = mx;
      }
      return out;
    }

    function lowest(src, len) {
      const a = toArr(src), P = Math.max(1, Math.round(len || 14));
      const out = new Array(N).fill(null);
      for (let i = P - 1; i < N; i++) {
        let mn = Infinity;
        for (let j = 0; j < P; j++) if (a[i - j] != null && a[i - j] < mn) mn = a[i - j];
        if (isFinite(mn)) out[i] = mn;
      }
      return out;
    }

    function vwap(src) {
      const a = src ? toArr(src) : hlc3;
      const out = new Array(N).fill(null);
      let cumPV = 0, cumV = 0, prevDay = -1;
      for (let i = 0; i < N; i++) {
        const day = Math.floor(timeArr[i] / 86400);
        if (day !== prevDay) { cumPV = 0; cumV = 0; prevDay = day; }
        const v = Math.max(1e-6, volume[i] || 1);
        cumPV += a[i] * v; cumV += v;
        out[i] = cumPV / cumV;
      }
      return out;
    }

    function stoch(c, h, l, len) {
      const ca = toArr(c), ha = toArr(h), la = toArr(l);
      const hh = highest(ha, len || 14), ll = lowest(la, len || 14);
      const out = new Array(N).fill(null);
      for (let i = 0; i < N; i++) {
        if (hh[i] == null || ll[i] == null) continue;
        const d = hh[i] - ll[i];
        out[i] = d > 0 ? ((ca[i] - ll[i]) / d) * 100 : 50;
      }
      return out;
    }

    function cci(src, len) {
      const a = toArr(src || hlc3), P = Math.max(1, Math.round(len || 20));
      const m = sma(a, P);
      const out = new Array(N).fill(null);
      for (let i = P - 1; i < N; i++) {
        if (m[i] == null) continue;
        let md = 0;
        for (let j = 0; j < P; j++) md += Math.abs(a[i - j] - m[i]);
        md /= P;
        out[i] = md > 0 ? (a[i] - m[i]) / (0.015 * md) : 0;
      }
      return out;
    }

    function crossover(a, b) {
      const aa = toArr(a), bb2 = toArr(b);
      const out = new Array(N).fill(false);
      for (let i = 1; i < N; i++) {
        if (aa[i] != null && bb2[i] != null && aa[i - 1] != null && bb2[i - 1] != null) {
          out[i] = aa[i - 1] <= bb2[i - 1] && aa[i] > bb2[i];
        }
      }
      return out;
    }

    function crossunder(a, b) {
      const aa = toArr(a), bb2 = toArr(b);
      const out = new Array(N).fill(false);
      for (let i = 1; i < N; i++) {
        if (aa[i] != null && bb2[i] != null && aa[i - 1] != null && bb2[i - 1] != null) {
          out[i] = aa[i - 1] >= bb2[i - 1] && aa[i] < bb2[i];
        }
      }
      return out;
    }

    function change(src, len = 1) {
      const a = toArr(src), k = Math.max(1, Math.round(len));
      const out = new Array(N).fill(null);
      for (let i = k; i < N; i++) if (a[i] != null && a[i - k] != null) out[i] = a[i] - a[i - k];
      return out;
    }

    function roc(src, len = 9) {
      const a = toArr(src), k = Math.max(1, Math.round(len));
      const out = new Array(N).fill(null);
      for (let i = k; i < N; i++) if (a[i] != null && a[i - k]) out[i] = ((a[i] - a[i - k]) / a[i - k]) * 100;
      return out;
    }

    function pivothigh(src, left = 5, right = 5) {
      const a = toArr(src || high), L = Math.round(left), R = Math.round(right);
      const out = new Array(N).fill(null);
      for (let i = L + R; i < N; i++) {
        const p = i - R, pv = a[p];
        let ok = true;
        for (let j = p - L; j <= p + R; j++) {
          if (j !== p && a[j] >= pv) { ok = false; break; }
        }
        if (ok) out[i] = pv;
      }
      return out;
    }

    function pivotlow(src, left = 5, right = 5) {
      const a = toArr(src || low), L = Math.round(left), R = Math.round(right);
      const out = new Array(N).fill(null);
      for (let i = L + R; i < N; i++) {
        const p = i - R, pv = a[p];
        let ok = true;
        for (let j = p - L; j <= p + R; j++) {
          if (j !== p && a[j] <= pv) { ok = false; break; }
        }
        if (ok) out[i] = pv;
      }
      return out;
    }

    return {
      N, open, high, low, close, volume, hl2, hlc3, ohlc4, time: timeArr,
      toArr, sma, ema, rma, wma, stdev, tr, atr, rsi, macd, bb, supertrend,
      highest, lowest, vwap, stoch, cci, crossover, crossunder, change, mom: change, roc, pivothigh, pivotlow
    };
  }

  // ==================== PINE SCRIPT™ v4/v5 TRANSPILER & SANDBOXED EVALUATOR ====================
  function parsePineHeaderAndInputs(code) {
    let title = 'Custom Pine Script';
    let overlay = false;
    const indMatch = code.match(/(?:indicator|study)\s*\(([\s\S]*?)\)/);
    if (indMatch) {
      const inside = indMatch[1];
      const tM = inside.match(/["']([^"']+)["']/);
      if (tM) title = tM[1];
      const ovM = inside.match(/overlay\s*=\s*(true|false)/i);
      if (ovM) overlay = ovM[1].toLowerCase() === 'true';
    }
    // gabungkan statement multi-baris (input.(...) yang panjang) berdasarkan keseimbangan kurung
    const srcLines = code.split(/\r?\n/);
    const stmts = [];
    let acc = '', depth = 0;
    for (let li = 0; li < srcLines.length; li++) {
      let ln = srcLines[li];
      // buang komentar // di luar string (pendekatan sederhana)
      const ci = ln.indexOf('//');
      if (ci >= 0 && (ln.slice(0, ci).match(/['"]/g) || []).length % 2 === 0) ln = ln.slice(0, ci);
      if (!ln.trim() && depth === 0) continue;
      acc += (acc ? ' ' : '') + ln.trim();
      for (const ch of ln) { if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--; }
      if (depth <= 0) { if (acc.trim()) stmts.push(acc.trim()); acc = ''; depth = 0; }
    }
    if (acc.trim()) stmts.push(acc.trim());
    const inputs = [];
    for (let si = 0; si < stmts.length; si++) {
      const st = stmts[si];
      const m = st.match(/^([a-zA-Z_]\w*)\s*=\s*input(?:\.(int|float|bool|color|source|string|timeframe|symbol|session))?\s*\(([\s\S]*)\)\s*$/);
      if (!m) continue;
      const varName = m[1];
      let kind = (m[2] || 'auto').toLowerCase();
      const argsStr = m[3] || '';
      const args = splitTopLevelArgs(argsStr);
      let titleTxt = varName, rawDef = '', grp = '', inl = '', tip = '', opts = null;
      args.forEach(function (a) {
        const tm = a.match(/^\s*title\s*=\s*["']([^"']*)["']/); if (tm && titleTxt === varName) titleTxt = tm[1];
        const dm = a.match(/^\s*defval\s*=\s*([\s\S]+)$/); if (dm && !rawDef) rawDef = dm[1].trim();
        const gm = a.match(/^\s*group\s*=\s*["']([^"']*)["']/); if (gm) grp = gm[1];
        const im = a.match(/^\s*inline\s*=\s*["']([^"']*)["']/); if (im) inl = im[1];
        const tp = a.match(/^\s*tooltip\s*=\s*["']([\s\S]*)["']\s*$/); if (tp) tip = tp[1];
        const om = a.match(/^\s*options\s*=\s*\[([\s\S]*)\]\s*$/);
        if (om) { opts = []; const re = /["']([^"']*)["']/g; let mm; while ((mm = re.exec(om[1]))) opts.push(mm[1]); }
      });
      if (!rawDef && args.length) rawDef = args[0].trim();
      // title positional ke-2 (gaya input("Title", defval=...))
      if (titleTxt === varName && args.length > 1 && /^["']/.test(args[1].trim()) && !/^\s*(title|defval|type|minval|maxval|step|tooltip|group|inline)\s*=/.test(args[1])) titleTxt = args[1].trim().replace(/^[\"']|[\"']$/g, '');
      let val = rawDef, type = kind;
      if (rawDef === 'true' || rawDef === 'false') { val = rawDef === 'true'; type = 'bool'; }
      else if (/^color(\.new)?\s*\(/.test(rawDef) || /^color\.[a-zA-Z_]+/.test(rawDef) || /^["']#[0-9a-fA-F]{3,8}["']$/.test(rawDef)) {
        // color.new(#00e676, 75) | color(color.red, 50) | color.orange | #ff9800
        let cn = rawDef.replace(/[\"']/g, '').trim();
        let transp = 0, hex8 = '';
        const cnM = cn.match(/^color(?:\.new)?\(\s*(#[0-9a-fA-F]{3,8}|color\.[a-zA-Z_]+)\s*(?:,\s*(\d+))?\s*\)$/);
        if (cnM) {
          const base = cnM[1];
          transp = cnM[2] !== undefined ? Number(cnM[2]) : 0;
          if (base.charAt(0) === '#') {
            if (base.length === 9) { hex8 = base; } else { hex8 = base; }
          } else {
            hex8 = PINE_COLORS[base.replace(/^color\./i, '').toLowerCase()] || '#31c7e8';
          }
        } else if (cn.charAt(0) === '#') {
          hex8 = cn;
        } else {
          hex8 = PINE_COLORS[cn.replace(/^color\./i, '').toLowerCase()] || '#ff9800';
        }
        if (/^#[0-9a-fA-F]{6}$/.test(hex8) && transp > 0) {
          const a = Math.max(0, Math.min(255, Math.round((100 - transp) / 100 * 255)));
          hex8 = hex8.slice(0, 7) + a.toString(16).padStart(2, '0');
        }
        val = hex8; type = 'color';
      } else if (/^(close|open|high|low|hl2|hlc3|ohlc4|volume)$/.test(rawDef)) { val = rawDef; type = 'source'; }
      else if (!isNaN(Number(rawDef)) && rawDef !== '') {
        val = Number(rawDef);
        if (type === 'auto') type = Number.isInteger(val) ? 'int' : 'float';
      } else {
        val = rawDef.replace(/^["']|["']$/g, '');
        if (type === 'auto') type = 'string';
        if (type === 'timeframe' || type === 'symbol' || type === 'session') type = 'string';
      }
      if (opts && opts.length) { type = 'enum'; val = (typeof val === 'string' && val) ? val : opts[0]; if (opts.indexOf(val) < 0) val = opts[0]; }
      inputs.push({ key: varName, label: titleTxt, type: type, defaultVal: val, options: opts || undefined, group: grp || undefined, inline: inl || undefined, tooltip: tip || undefined });
    }
    return { title, overlay, inputs };
  }

  function splitTopLevelArgs(argStr) {
    const out = [];
    let cur = '', depth = 0, inStr = null;
    for (let i = 0; i < argStr.length; i++) {
      const ch = argStr[i];
      if (inStr) {
        cur += ch;
        if (ch === inStr && argStr[i - 1] !== '\\') inStr = null;
      } else {
        if (ch === '"' || ch === "'") { inStr = ch; cur += ch; }
        else if (ch === '(' || ch === '[' || ch === '{') { depth++; cur += ch; }
        else if (ch === ')' || ch === ']' || ch === '}') { depth--; cur += ch; }
        else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function convertNamedArgsCall(callName, argStr) {
    const args = splitTopLevelArgs(argStr);
    const pos = [], named = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      const nm = a.match(/^([a-zA-Z_]\w*)\s*=\s*([\s\S]+)$/);
      if (nm && !a.startsWith('==') && !nm[2].startsWith('=')) {
        named.push(`${nm[1]}: ${nm[2]}`);
      } else {
        pos.push(a);
      }
    }
    if (!named.length) return `${callName}(${pos.join(', ')})`;
    return `${callName}({ ${named.join(', ')}, __pos: [${pos.join(', ')}] })`;
  }

  // PineTS runtime (LuxAlgo, AGPL) — interpreter Pine Script v6 lengkap di browser
  let PineTSClass = null;
  const pineTSLoading = import('/vendor/pinets.min.browser.es.js')
    .then(function (m) { PineTSClass = m.PineTS; return m; })
    .catch(function (e) { console.warn('[PineTS] gagal dimuat:', e); return null; });

  function rewriteSpecialCalls(line) {
    const funcs = ['plot', 'hline', 'fill', 'plotshape', 'bgcolor', 'barcolor', 'input', 'input.int', 'input.float', 'input.bool', 'input.color', 'input.source', 'input.string'];
    let out = line;
    for (const fn of funcs) {
      const esc = fn.replace('.', '\\.');
      const re = new RegExp(`\\b${esc}\\s*\\(`, 'g');
      let match;
      while ((match = re.exec(out)) !== null) {
        const startIdx = match.index;
        const openParen = match.index + match[0].length - 1;
        let depth = 1, j = openParen + 1, inStr = null;
        while (j < out.length && depth > 0) {
          const ch = out[j];
          if (inStr) { if (ch === inStr && out[j - 1] !== '\\') inStr = null; }
          else {
            if (ch === '"' || ch === "'") inStr = ch;
            else if (ch === '(') depth++;
            else if (ch === ')') depth--;
          }
          j++;
        }
        if (depth === 0) {
          const inner = out.slice(openParen + 1, j - 1);
          const jsFn = fn.startsWith('input') ? '__input' : `__${fn}`;
          const repl = convertNamedArgsCall(jsFn, inner);
          out = out.slice(0, startIdx) + repl + out.slice(j);
          re.lastIndex = startIdx + repl.length;
        } else break;
      }
    }
    return out;
  }

  function evaluatePineScriptLegacy(code, candles, userInputs = {}) {
    const meta = parsePineHeaderAndInputs(code);
    const TA = makeTA(candles);
    const N = TA.N;
    if (!N) return { title: meta.title, overlay: meta.overlay, plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [], tables: [] };

    // Pre-process Pine lines into clean vectorized JS!
    // normalisasi karakter non-ASCII (kutip miring, NBSP, dash) supaya tidak jadi 'Invalid token'
    const normCode = String(code)
      .replace(/\u00A0/g, ' ')
      .replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\r/g, '');
    // Ubah named-argument Pine (title="X", text_color=color.red) menjadi objek argumen terakhir
    function rewriteNamedArgs(line) {
      function splitTop(str) {
        const parts = []; let d = 0, cur = '', inS = null;
        for (let i = 0; i < str.length; i++) {
          const c = str[i];
          if (inS) { cur += c; if (c === inS && str[i - 1] !== '\\') inS = null; continue; }
          if (c === '"' || c === "'") { inS = c; cur += c; continue; }
          if (c === '(' || c === '[' || c === '{') d++;
          if (c === ')' || c === ']' || c === '}') d--;
          if (c === ',' && d === 0) { parts.push(cur); cur = ''; continue; }
          cur += c;
        }
        if (cur.trim() !== '' || parts.length) parts.push(cur);
        return parts.length ? parts : [''];
      }
      function proc(expr) {
        let i = 0, out = '', guard = 0;
        while (i < expr.length && guard++ < 4000) {
          const ch = expr[i];
          if (ch === '"' || ch === "'") {
            let j = i + 1;
            while (j < expr.length) { if (expr[j] === ch && expr[j - 1] !== '\\') break; j++; }
            j = Math.min(expr.length, j + 1);
            out += expr.slice(i, j); i = j; continue;
          }
          if (/[A-Za-z_$]/.test(ch)) {
            let j = i; while (j < expr.length && /[\w.$]/.test(expr[j])) j++;
            const name = expr.slice(i, j);
            if (expr[j] === '(') {
              let depth = 0, k = j, inS = null;
              for (; k < expr.length; k++) {
                const c = expr[k];
                if (inS) { if (c === inS && expr[k - 1] !== '\\') inS = null; continue; }
                if (c === '"' || c === "'") { inS = c; continue; }
                if (c === '(') depth++;
                else if (c === ')') { depth--; if (depth === 0) break; }
              }
              if (k < expr.length) {
                const inner = expr.slice(j + 1, k);
                const args = splitTop(inner).map(a => proc(a.trim()));
                const hasNamed = args.some(a => /^[A-Za-z_]\w*\s*=(?!=)/.test(a));
                let newArgs = args;
                if (hasNamed) {
                  const pos = [], named = [];
                  args.forEach(a => {
                    const m = a.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]*)$/);
                    if (m) named.push(m[1] + ': ' + m[2]); else pos.push(a);
                  });
                  newArgs = pos.concat(['{' + named.join(', ') + '}']);
                }
                out += name + '(' + newArgs.join(', ') + ')';
                i = k + 1; continue;
              }
            }
            out += name; i = j; continue;
          }
          out += ch; i++;
        }
        return out;
      }
      return proc(line);
    }
    const rawSrc = normCode.split(/\n/);
    // gabung pemanggilan multi-baris (kurung belum seimbang) jadi satu logical line
    const rawLines = [];
    for (let ri = 0; ri < rawSrc.length; ri++) {
      let acc = rawSrc[ri];
      const balOf = (t) => (t.replace(/\/\/.*$/, '').match(/\(/g) || []).length - (t.replace(/\/\/.*$/, '').match(/\)/g) || []).length;
      let bal = balOf(acc);
      while (bal > 0 && ri + 1 < rawSrc.length) {
        ri++;
        acc += ' ' + rawSrc[ri].trim();
        bal += balOf(rawSrc[ri].trim());
      }
      rawLines.push(acc);
    }
    // Dukungan `type` (User-Defined Type): type Nama \n    float field = na ...  → konstruktor objek
    const __typeNames = new Set();
    (function collectTypes() {
      for (let i = 0; i < rawLines.length; i++) {
        const tm = rawLines[i].match(/^\s*type\s+([A-Za-z_]\w*)\s*$/);
        if (!tm) continue;
        const tname = tm[1];
        __typeNames.add(tname);
        const baseIndent = (rawLines[i].match(/^\s*/) || [''])[0].length;
        const fields = [];
        let j = i + 1;
        for (; j < rawLines.length; j++) {
          if (!rawLines[j].trim()) { rawLines[j] = ''; continue; }
          const ind = (rawLines[j].match(/^\s*/) || [''])[0].length;
          if (ind <= baseIndent) break;
          const fl = rawLines[j].trim().match(/^(?:int|float|bool|color|string|line|label|box|table|array<[^>]+>|matrix<[^>]+>|map<[^>]+>|[A-Z]\w*)\s+([A-Za-z_]\w*)(?:\s*=\s*([\s\S]+))?$/);
          if (fl) fields.push({ name: fl[1], def: fl[2] !== undefined ? fl[2].trim() : 'null' });
          rawLines[j] = '';
        }
        rawLines[i] = '@@TYPE ' + tname + ' ' + JSON.stringify(fields);
      }
    })();

    // buka blok `if barstate.islast` (isi blok dijalankan langsung, indentasi dipotong)
    (function unwrapLastBlock() {
      for (let i = 0; i < rawLines.length; i++) {
        const m = rawLines[i].match(/^(\s*)if\s+barstate\.islast\s*$/);
        if (!m) continue;
        const baseIndent = m[1].length;
        rawLines[i] = '';
        for (let j = i + 1; j < rawLines.length; j++) {
          const ind = (rawLines[j].match(/^(\s*)/) || [''])[0].length;
          if (!rawLines[j].trim()) continue;
          if (ind <= baseIndent) break;
          rawLines[j] = rawLines[j].slice(Math.min(ind, baseIndent + 4));
        }
      }
    })();
    const jsLines = [];
    const jsSrc = []; // nomor baris sumber untuk pesan error
    const declared = new Set(['open', 'high', 'low', 'close', 'volume', 'hl2', 'hlc3', 'ohlc4', 'bar_index', 'time', 'na']);

    for (let li = 0; li < rawLines.length; li++) {
      let ln = rawLines[li].replace(/\/\/.*$/, '').trim();
      if (!ln) continue;
      if (ln.indexOf('@@TYPE ') === 0) {
        const parts = ln.slice(7).split(' ');
        const tname = parts[0];
        let fields = [];
        try { fields = JSON.parse(ln.slice(7 + tname.length + 1)); } catch (e) {}
        const init = fields.map(function (f) { return 'this.' + f.name + " = (cfg && cfg['" + f.name + "'] !== undefined) ? cfg['" + f.name + "'] : (" + f.def + ');'; }).join(' ');
        jsLines.push('var ' + tname + ' = function (cfg) { cfg = cfg || {}; ' + init + ' }; ' + tname + '.new = function (o) { return new ' + tname + '(o || {}); };');
        jsSrc.push(li + 1);
        continue;
      }
      if (/^(?:indicator|study|strategy)\s*\(/.test(ln)) continue;
      // tolak konstruksi blok yang belum didukung, dengan pesan jelas
      const blkM = ln.match(/^(if|else|for|while|switch|type|method)\b/);
      if (blkM) throw new Error(`Baris ${li + 1}: blok '${blkM[1]}' belum didukung interpreter Pine lokal (pakai seriesOp / ekspresi vektor)`);
      if (/=>\s*$/.test(ln)) throw new Error(`Baris ${li + 1}: fungsi multi-baris (=>) belum didukung — tulis 1 baris, mis. f(x) => x*2`);
      // literal warna Pine #RRGGBB[AA] → string
      ln = ln.replace(/=([ \t]*)#([0-9a-fA-F]{3,8})\b/g, '=$1"#$2"');
      ln = ln.replace(/\bcolor\.from_gradient\s*\(([^,]+),([^,]+),([^,]+)\)/g, 'color.new(($1) >= ($2) ? ($3) : ($2), 0)');
      // history operator: close[1] / ema[2] → shift(close, 1)
      ln = ln.replace(/\b([A-Za-z_][A-Za-z0-9_]*)\[(\d+)\]/g, 'shift($1, $2)');
      // fungsi 1-baris: f(x) => expr
      const fnOne = ln.match(/^([A-Za-z_]\w*)\s*\(([^)]*)\)\s*=>\s*(.+)$/);
      if (fnOne) {
        const fname = fnOne[1];
        declared.add(fname);
        jsLines.push(`var ${fname} = (${fnOne[2]}) => (${fnOne[3]});`); jsSrc.push(li + 1);
        continue;
      }

      // Replace Pine keywords with JS equivalents
      ln = ln.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!');
      ln = ln.replace(/:=/g, '=');
      // Strip Pine type annotations like `float x =` or `int n =` or `var float x =`
      const __typeAlt = __typeNames.size ? ('|' + Array.from(__typeNames).join('|')) : '';
      ln = ln.replace(new RegExp('^(?:varip|var)\\s+(?:(?:int|float|bool|color|string|series|table|line|label|box|array|matrix|map' + __typeAlt + ')\\s+)?'), 'var ');
      ln = ln.replace(new RegExp('^(?:int|float|bool|color|string|table|line|label|box|array|matrix|map' + __typeAlt + ')\\s+([a-zA-Z_]\\w*\\s*=)'), '$1');

      // Rewrite special Pine calls (plot, hline, fill, plotshape, bgcolor, barcolor, input.*)
      ln = rewriteSpecialCalls(ln);
      // named-arg generik (table.new(..., border_width=1), table.cell(..., text_color=...))
      if (ln.indexOf('__') !== 0 && ln.indexOf('__plot') < 0 && ln.indexOf('__input') < 0 && ln.indexOf('__hline') < 0 && ln.indexOf('__resolveInput') < 0) ln = rewriteNamedArgs(ln);

      // Rewrite Pine `input` assignments to read from userInputs overrides
      const inpAssign = ln.match(/^(?:var\s+)?([a-zA-Z_]\w*)\s*=\s*__input\(([\s\S]*)\)$/);
      if (inpAssign) {
        const vName = inpAssign[1];
        declared.add(vName);
        jsLines.push(`var ${vName} = __resolveInput("${vName}", ${inpAssign[2]});`);
        continue;
      }

      // Tuple destructuring: [a, b, c] = ...
      const tupM = ln.match(/^\[([a-zA-Z0-9_,\s]+)\]\s*=\s*([\s\S]+)$/);
      if (tupM) {
        const names = tupM[1].split(',').map(s => s.trim()).filter(Boolean);
        names.forEach(nm => declared.add(nm));
        jsLines.push(`var [${names.join(', ')}] = ${tupM[2]};`); jsSrc.push(li + 1);
        continue;
      }

      // Standard assignment: foo = expr
      const assignM = ln.match(/^(?:var\s+)?([a-zA-Z_]\w*)\s*=\s*([\s\S]+)$/);
      if (assignM && !ln.includes('==')) {
        const vName = assignM[1];
        const prefix = declared.has(vName) ? '' : 'var ';
        declared.add(vName);
        jsLines.push(`${prefix}${vName} = ${assignM[2]};`); jsSrc.push(li + 1);
        continue;
      }

      jsLines.push(ln + ';'); jsSrc.push(li + 1);
    }

    // Wrap series operators cleanly via helper functions for vectorized Pine execution
    const plots = [];
    const fills = [];
    const hlines = [];
    const shapes = [];
    const bgcolors = new Array(N).fill(null);
    const barcolors = new Array(N).fill(null);

    function unpack(arg) {
      if (arg && typeof arg === 'object' && !Array.isArray(arg) && !(arg instanceof Float64Array) && Array.isArray(arg.__pos)) {
        return { pos: arg.__pos, named: arg };
      }
      return { pos: [arg], named: {} };
    }

    function toSeries(val) {
      if (val instanceof Float64Array) return Array.from(val);
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        const k = val.toLowerCase();
        if (k === 'close') return Array.from(TA.close);
        if (k === 'open') return Array.from(TA.open);
        if (k === 'high') return Array.from(TA.high);
        if (k === 'low') return Array.from(TA.low);
        if (k === 'hl2') return Array.from(TA.hl2);
        if (k === 'hlc3') return Array.from(TA.hlc3);
        if (k === 'ohlc4') return Array.from(TA.ohlc4);
        if (k === 'volume') return Array.from(TA.volume);
      }
      return new Array(N).fill(val);
    }

    function __resolveInput(key, rawArg) {
      if (userInputs && userInputs[key] !== undefined) {
        const u = userInputs[key];
        if (typeof u === 'string' && /^(close|open|high|low|hl2|hlc3|ohlc4|volume)$/.test(u)) return TA.toArr(u);
        return u;
      }
      if (rawArg && typeof rawArg === 'object' && Array.isArray(rawArg.__pos)) {
        return rawArg.defval !== undefined ? rawArg.defval : rawArg.__pos[0];
      }
      return rawArg;
    }

    function __plot(...args) {
      let pos = args, named = {};
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && Array.isArray(args[0].__pos)) {
        pos = args[0].__pos; named = args[0];
      }
      const series = toSeries(named.series !== undefined ? named.series : pos[0]);
      const title = named.title || pos[1] || `Plot ${plots.length + 1}`;
      const rawCol = named.color !== undefined ? named.color : (pos[2] || '#31c7e8');
      const lw = Number(named.linewidth !== undefined ? named.linewidth : (pos[3] || 1.7));
      const style = named.style || pos[4] || 'line';
      const isColArr = Array.isArray(rawCol);
      const entry = {
        id: plots.length,
        title: String(title),
        values: series,
        color: isColArr ? '#31c7e8' : colorToRgba(rawCol, 0),
        colors: isColArr ? rawCol.map(c => (c ? colorToRgba(c, 0) : null)) : null,
        lineWidth: lw,
        style: String(style)
      };
      plots.push(entry);
      return entry;
    }

    function __hline(...args) {
      let pos = args, named = {};
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && Array.isArray(args[0].__pos)) {
        pos = args[0].__pos; named = args[0];
      }
      const price = Number(named.price !== undefined ? named.price : pos[0]);
      const title = named.title || pos[1] || '';
      const color = colorToRgba(named.color !== undefined ? named.color : (pos[2] || '#64748b'), 30);
      const hl = { price, title, color, dash: [4, 4] };
      hlines.push(hl);
      return hl;
    }

    function __fill(...args) {
      let pos = args, named = {};
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && Array.isArray(args[0].__pos)) {
        pos = args[0].__pos; named = args[0];
      }
      const p1 = named.plot1 || named.hline1 || pos[0];
      const p2 = named.plot2 || named.hline2 || pos[1];
      const col = colorToRgba(named.color !== undefined ? named.color : (pos[2] || 'rgba(49,199,232,0.12)'), 0);
      if (p1 && p2 && p1.values && p2.values) {
        fills.push({ a: p1.values, b: p2.values, color: col });
      } else if (p1 && p2 && p1.price != null && p2.price != null) {
        // Fill between two hlines (e.g. RSI 70/30)
        fills.push({ hlineBand: true, color: col });
      }
    }

    function __plotshape(...args) {
      let pos = args, named = {};
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && Array.isArray(args[0].__pos)) {
        pos = args[0].__pos; named = args[0];
      }
      const condArr = toSeries(named.series !== undefined ? named.series : pos[0]);
      const shape = named.style || pos[2] || 'triangleup';
      const loc = named.location || pos[3] || 'belowbar';
      const col = colorToRgba(named.color !== undefined ? named.color : (pos[4] || '#089981'), 0);
      const text = named.text || pos[6] || '';
      const textColor = named.textcolor ? colorToRgba(named.textcolor, 0) : col;
      for (let i = 0; i < N; i++) {
        if (condArr[i]) shapes.push({ idx: i, shape, loc, color: col, text, textColor });
      }
    }

    function __bgcolor(...args) {
      let pos = args, named = {};
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && Array.isArray(args[0].__pos)) {
        pos = args[0].__pos; named = args[0];
      }
      const c = named.color !== undefined ? named.color : pos[0];
      if (Array.isArray(c)) {
        for (let i = 0; i < N; i++) if (c[i]) bgcolors[i] = colorToRgba(c[i], 0);
      } else if (c) {
        const rgba = colorToRgba(c, 0);
        for (let i = 0; i < N; i++) bgcolors[i] = rgba;
      }
    }

    function __barcolor(...args) {
      let pos = args, named = {};
      if (args.length === 1 && args[0] && typeof args[0] === 'object' && Array.isArray(args[0].__pos)) {
        pos = args[0].__pos; named = args[0];
      }
      const c = named.color !== undefined ? named.color : pos[0];
      if (Array.isArray(c)) {
        for (let i = 0; i < N; i++) if (c[i]) barcolors[i] = colorToRgba(c[i], 0);
      } else if (c) {
        const rgba = colorToRgba(c, 0);
        for (let i = 0; i < N; i++) barcolors[i] = rgba;
      }
    }

    // Pine helper: map across series for user expressions (also supports pine.when / iff / map)
    function iff(cond, a, b) {
      const ca = toSeries(cond), aa = toSeries(a), ba = toSeries(b);
      const out = new Array(N);
      for (let i = 0; i < N; i++) out[i] = ca[i] ? aa[i] : ba[i];
      return out;
    }
    function nz(x, repl = 0) {
      if (Array.isArray(x) || x instanceof Float64Array) {
        const out = new Array(N);
        for (let i = 0; i < N; i++) out[i] = (x[i] == null || !isFinite(x[i])) ? repl : x[i];
        return out;
      }
      return (x == null || !isFinite(x)) ? repl : x;
    }
    function isNa(x) { return x == null || Number.isNaN(x); }
    function shift(arr, k = 1) {
      const s = toSeries(arr), out = new Array(N).fill(null);
      for (let i = k; i < N; i++) out[i] = s[i - k];
      return out;
    }
    function seriesOp(fn, ...sArgs) {
      const arrs = sArgs.map(toSeries);
      const out = new Array(N);
      for (let i = 0; i < N; i++) out[i] = fn(...arrs.map(a => a[i]), i);
      return out;
    }

    const colorObj = Object.assign({}, PINE_COLORS, {
      new: (c, t = 0) => colorToRgba(c, t),
      rgb: (r, g, b, t = 0) => `rgba(${r},${g},${b},${Math.max(0, Math.min(1, 1 - t / 100)).toFixed(3)})`
    });
    const plotObj = {
      style_line: 'line', style_stepline: 'stepline', style_histogram: 'histogram',
      style_columns: 'histogram', style_circles: 'circles', style_cross: 'cross', style_area: 'line'
    };
    const shapeObj = {
      triangleup: 'triangleup', triangledown: 'triangledown', labelup: 'labelup',
      labeldown: 'labeldown', circle: 'circle', cross: 'circle', arrowup: 'triangleup', arrowdown: 'triangledown'
    };
    const locationObj = { abovebar: 'abovebar', belowbar: 'belowbar', top: 'top', bottom: 'bottom' };
    const hlineObj = { style_dashed: 'dashed', style_dotted: 'dotted', style_solid: 'solid' };
    const mathObj = {
      abs: Math.abs, max: Math.max, min: Math.min, sqrt: Math.sqrt, pow: Math.pow,
      round: Math.round, floor: Math.floor, ceil: Math.ceil, log: Math.log,
      avg: (...xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
    };

    const taApi = {
      sma: TA.sma, ema: TA.ema, rma: TA.rma, wma: TA.wma, stdev: TA.stdev,
      tr: TA.tr, atr: TA.atr, rsi: TA.rsi, macd: TA.macd, bb: TA.bb,
      supertrend: TA.supertrend, highest: TA.highest, lowest: TA.lowest,
      vwap: TA.vwap, stoch: TA.stoch, cci: TA.cci,
      crossover: TA.crossover, crossunder: TA.crossunder,
      change: TA.change, mom: TA.mom, roc: TA.roc,
      pivothigh: TA.pivothigh, pivotlow: TA.pivotlow
    };

    // table.* / str.* / text.* / position.* / size.* (untuk script seperti panel statistik TradingView)
    const tablesOut = [];
    const tableApi = {
      new: function (position, columns, rows, opts) {
        const t = { position: position || 'top_right', cols: Number(columns) || 1, rows: Number(rows) || 1, opts: opts || {}, cells: {}, merges: [] };
        tablesOut.push(t); return t;
      },
      cell: function (t, col, row, text, o) { if (!t) return; t.cells[col + ',' + row] = { text: text == null ? '' : String(text), o: o || {} }; },
      merge_cells: function (t, c1, r1, c2, r2) { if (t) t.merges.push([c1, r1, c2, r2]); },
      clear: function (t) { if (t) t.cells = {}; },
      set_border_color: function () {}, set_border_width: function () {}, set_frame_color: function () {}, set_frame_width: function () {}, delete: function (t) { const i = tablesOut.indexOf(t); if (i >= 0) tablesOut.splice(i, 1); }
    };
    const strApi = {
      tostring: function (v, fmt) {
        if (v == null || !isFinite(v)) return 'NaN';
        const f = fmt == null ? '' : String(fmt);
        if (f.indexOf('.') >= 0) { const d = (f.split('.')[1].match(/[#0]/g) || []).length; return Number(v).toFixed(d); }
        return String(Math.round(Number(v) * 100) / 100);
      },
      format: function (v, fmt) { return strApi.tostring(v, fmt); },
      tonumber: function (v) { return Number(v); },
      length: function (v) { return String(v == null ? '' : v).length; }
    };
    const textApi = { align_left: 'left', align_right: 'right', align_center: 'center' };
    const positionApi = { top_right: 'top_right', top_left: 'top_left', top_center: 'top_center', middle_right: 'middle_right', middle_left: 'middle_left', middle_center: 'middle_center', bottom_right: 'bottom_right', bottom_left: 'bottom_left', bottom_center: 'bottom_center' };
    const sizeApi = { tiny: '10px', small: '11px', normal: '12px', large: '14px', huge: '16px', auto: '11px' };
    const barstateApi = { islast: true, isfirst: false, isnew: false, isconfirmed: true, isrealtime: false, ishistory: true, isreno: false };
    // strategy.* / syminfo / timeframe / chart / request / ticker / array / label / line / box (stub supaya script TradingView jalan)
    const __noop = function () { return null; };
    const strategyApi = {
      long: 'long', short: 'short', cash: 'cash', fixed: 'fixed', percent_of_equity: 'percent_of_equity',
      closedtrades: 0, wintrades: 0, losstrades: 0, eventrades: 0, opentrades: 0,
      grossprofit: 0, grossloss: 0, netprofit: 0, grossprofit_percent: 0, netprofit_percent: 0,
      max_drawdown: 0, max_runup: 0, equity: 10000, initial_capital: 10000, openprofit: 0, position_size: 0,
      position_avg_price: 0, winrate: 0, profit_factor: 0,
      entry: __noop, exit: __noop, close: __noop, close_all: __noop, cancel: __noop, cancel_all: __noop, order: __noop, risk: __noop
    };
    const syminfoApi = { tickerid: 'XAUUSD', ticker: 'XAUUSD', prefix: '', root: 'XAUUSD', currency: 'USD', basecurrency: 'XAU', type: 'forex', description: 'Gold Spot', mintick: 0.01, pointvalue: 1, timezone: 'UTC', session: '24x7' };
    const timeframeApi = { period: 'D', multiplier: 1, isdaily: true, isweekly: false, ismonthly: false, isintraday: false, isseconds: false, isminutes: false, isticks: false, isdwm: true };
    const chartApi = { bg_color: '#131722', fg_color: '#d1d4dc', is_renko: false, is_kagi: false, is_linebreak: false, is_heikinashi: false, is_standard: true };
    const requestApi = { security: function (a, b, c, d) { const e = (c !== undefined) ? c : d; return e; }, security_lower_tf: function (a, b) { return b; } };
    const tickerApi = { new: function () { return {}; } };
    function __makeArrayInit(v) { return { __arr: new Array(Math.max(1, Number(v) || 0)).fill(NaN) }; }
    const arrayApi = {
      new_float: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v == null ? NaN : v) }; },
      new_int: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v == null ? 0 : v) }; },
      new_bool: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(!!v) }; },
      new_color: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v || '#000000') }; },
      new_string: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v || '') }; },
      new_line: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v || null) }; },
      new_label: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v || null) }; },
      new_box: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v || null) }; },
      new_table: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v || null) }; },
      new: function (s, v) { return { __arr: new Array(Number(s) || 0).fill(v == null ? NaN : v) }; },
      push: function (a, v) { if (a && a.__arr) a.__arr.push(v); return a; },
      get: function (a, i) { return a && a.__arr ? a.__arr[Number(i) || 0] : NaN; },
      set: function (a, i, v) { if (a && a.__arr) a.__arr[Number(i) || 0] = v; },
      size: function (a) { return a && a.__arr ? a.__arr.length : 0; },
      sum: function (a) { return a && a.__arr ? a.__arr.reduce(function (x, y) { return x + (isFinite(y) ? y : 0); }, 0) : 0; },
      avg: function (a) { if (!a || !a.__arr || !a.__arr.length) return NaN; const f = a.__arr.filter(isFinite); return f.length ? f.reduce(function (x, y) { return x + y; }, 0) / f.length : NaN; },
      max: function (a) { return a && a.__arr && a.__arr.length ? Math.max.apply(null, a.__arr.filter(isFinite)) : NaN; },
      min: function (a) { return a && a.__arr && a.__arr.length ? Math.min.apply(null, a.__arr.filter(isFinite)) : NaN; },
      clear: function (a) { if (a && a.__arr) a.__arr.length = 0; },
      pop: function (a) { return a && a.__arr ? a.__arr.pop() : NaN; },
      shift: function (a) { return a && a.__arr ? a.__arr.shift() : NaN; },
      unshift: function (a, v) { if (a && a.__arr) a.__arr.unshift(v); return a; }
    };
    const labelApi = { new: function (o) { return { _t: 'label', html: (o && o.text) || '', x: o && o.x, y: o && o.y }; }, delete: __noop, set_text: __noop, set_xy: __noop, set_x: __noop, set_y: __noop };
    const lineApi = { new: function () { return { _t: 'line' }; }, delete: __noop, set_xy1: __noop, set_xy2: __noop, set_color: __noop, set_width: __noop };
    const boxApi = { new: function () { return { _t: 'box' }; }, delete: __noop, set_top: __noop, set_bottom: __noop, set_left: __noop, set_right: __noop };
    const labelStyleApi = { style_none: 'none', style_label_up: 'up', style_label_down: 'down', style_label_left: 'left', style_label_right: 'right', style_triangleup: 'up', style_triangledown: 'down' };
    const textAlignApi = textApi;
    const sizeApiRef = sizeApi;
    const __barIdx = new Array(N); for (let __bi = 0; __bi < N; __bi++) __barIdx[__bi] = __bi;

    const scopeNames = [
      'open', 'high', 'low', 'close', 'volume', 'hl2', 'hlc3', 'ohlc4', 'time', 'na',
      'table', 'str', 'text', 'position', 'size', 'barstate',
      'strategy', 'syminfo', 'timeframe', 'chart', 'request', 'ticker', 'array', 'label', 'line', 'box', 'bar_index', 'label_style', 'text_style',
      'ta', 'math', 'color', 'plot', 'shape', 'location', 'hline',
      'sma', 'ema', 'rma', 'wma', 'stdev', 'atr', 'rsi', 'macd', 'bb', 'supertrend',
      'highest', 'lowest', 'vwap', 'stoch', 'cci', 'crossover', 'crossunder', 'change', 'pivothigh', 'pivotlow',
      'iff', 'nz', 'shift', 'seriesOp',
      '__resolveInput', '__plot', '__hline', '__fill', '__plotshape', '__bgcolor', '__barcolor'
    ];
    const scopeVals = [
      TA.open, TA.high, TA.low, TA.close, TA.volume, TA.hl2, TA.hlc3, TA.ohlc4, TA.time, null,
      tableApi, strApi, textApi, positionApi, sizeApi, barstateApi,
      strategyApi, syminfoApi, timeframeApi, chartApi, requestApi, tickerApi, arrayApi, labelApi, lineApi, boxApi, __barIdx, labelStyleApi, labelStyleApi,
      taApi, mathObj, colorObj, plotObj, shapeObj, locationObj, hlineObj,
      TA.sma, TA.ema, TA.rma, TA.wma, TA.stdev, TA.atr, TA.rsi, TA.macd, TA.bb, TA.supertrend,
      TA.highest, TA.lowest, TA.vwap, TA.stoch, TA.cci, TA.crossover, TA.crossunder, TA.change, TA.pivothigh, TA.pivotlow,
      iff, nz, shift, seriesOp,
      __resolveInput, __plot, __hline, __fill, __plotshape, __bgcolor, __barcolor
    ];

    const fnBody = `"use strict";\n${jsLines.join('\n')}`;
    let runner;
    try {
      runner = new Function(...scopeNames, fnBody);
    } catch (e) {
      // cari baris sumber pertama yang bikin sintaks JS invalid
      let bad = 0;
      for (let k = 1; k <= jsLines.length; k++) {
        try { new Function(...scopeNames, '"use strict";\n' + jsLines.slice(0, k).join('\n')); }
        catch (e2) { bad = k; break; }
      }
      const srcLine = jsSrc[Math.max(0, bad - 1)] || 0;
      const snippet = bad ? jsLines[bad - 1].slice(0, 90) : '';
      throw new Error(`Sintaks tidak dikenali di baris ${srcLine}: ${e.message}` + (snippet ? ` → ${snippet}` : ''));
    }
    try { runner(...scopeVals); }
    catch (e) { throw new Error('Runtime: ' + e.message); }

    const bandFillObj = fills.find(f => f.hlineBand);
    return {
      title: meta.title,
      overlay: meta.overlay,
      plots,
      fills: fills.filter(f => !f.hlineBand),
      bandFill: bandFillObj ? bandFillObj.color : null,
      hlines,
      shapes,
      boxes: [],
      bgcolors,
      barcolors,
      tables: tablesOut
    };
  }

  // ==================== PineTS (v5/v6 full runtime) → hasil konversi ke layer engine ====================
  async function evaluateViaPineTS(code, candles, userInputs) {
    const meta = parsePineHeaderAndInputs(code) || {};
    const N = candles.length;
    if (!N) return { title: meta.title, overlay: meta.overlay, plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [], tables: [], _labels: [], _lines: [] };
    const MAXB = 1500; // batasi bar untuk PineTS (lebih cepat, tetap cukup untuk indikator)
    const start = Math.max(0, N - MAXB);
    const sub = candles.slice(start);
    const rows = sub.map(function (c) { return { openTime: c[0] * 1000, open: +c[1], high: +c[2], low: +c[3], close: +c[4], volume: +(c[5] || 0) }; });
    const __symRaw = String(TN.state.symbol || 'XAUUSD_LOCAL');
    const sym = (!TN.state.symbol || __symRaw === 'XAUUSD_LOCAL') ? 'XAUUSD' : __symRaw.toUpperCase();
    // PineTS dengan data kustom tidak mengisi syminfo.mintick → SL/TP jadi NaN; isi manual sesuai instrumen
    const __mintick = __symRaw === 'XAUUSD_LOCAL' ? '0.01' : (/idr$/i.test(__symRaw) ? '1' : '0.01');
    code = String(code).replace(/syminfo\.mintick/g, __mintick);
    const tfMap = { M1: '1', M3: '3', M5: '5', M10: '10', M15: '15', M20: '20', M30: '30', M45: '45', H1: '60', H2: '120', H3: '180', H4: '240', H5: '300', H6: '360', H8: '480', H12: '720', D1: 'D', W1: 'W', MN: 'M' };
    const engine = new PineTSClass(rows, sym, tfMap[TN.state.tf] || '60');
    const out = await engine.run(code);
    const plotsRaw = (out && out.plots) || {};
    const timeMap = new Map();
    for (let i = start; i < N; i++) timeMap.set(candles[i][0] * 1000, i);
    function styleNorm(st) {
      if (!st) return 'line';
      st = String(st);
      if (st.indexOf('histogram') >= 0 || st.indexOf('columns') >= 0) return 'histogram';
      if (st.indexOf('stepline') >= 0) return 'stepline';
      if (st.indexOf('circles') >= 0) return 'circles';
      return 'line';
    }
    const plots = [];
    Object.keys(plotsRaw).forEach(function (key) {
      if (key.indexOf('__') === 0) return;
      const arr = (plotsRaw[key] && plotsRaw[key].data) || [];
      if (!Array.isArray(arr) || !arr.length) return;
      const values = new Array(N).fill(null);
      let color = '#31c7e8', lw = 1.7, style = 'line', title = key;
      arr.forEach(function (p) {
        if (!p) return;
        const idx = timeMap.get(p.time);
        if (idx === undefined) return;
        if (p.value !== undefined && p.value !== null && isFinite(p.value)) values[idx] = p.value;
        if (p.options) {
          if (p.options.color) color = p.options.color;
          if (p.options.linewidth) lw = +p.options.linewidth;
          if (p.options.style) style = styleNorm(p.options.style);
        }
        if (p.title) title = p.title;
      });
      plots.push({ id: plots.length, title: title, values: values, color: color, colors: null, lineWidth: lw, style: style });
    });
    function special(name) {
      const sp = plotsRaw[name];
      if (!sp || !sp.data || !sp.data.length) return [];
      const last = sp.data[sp.data.length - 1];
      const val = last && last.value;
      return Array.isArray(val) ? val.filter(function (d) { return d && !d._deleted; }) : [];
    }
    const rawBoxes = special('__boxes__'), rawLabels = special('__labels__'), rawLines = special('__lines__'), rawTables = special('__tables__');
    const n = N;
    try { window.__dbgBox = rawBoxes[0]; window.__dbgBoxN = rawBoxes.length; window.__dbgLab = rawLabels.slice(0, 2); window.__dbgLabN = rawLabels.length; } catch (e) {}
    // ==== Normalisasi ala Vela-pinets (LuxAlgo): Series {data,offset}, xloc bar_time, size/align numerik ====
    function tvNum(v) {
      if (typeof v === 'number') return isFinite(v) ? v : undefined;
      if (v && typeof v === 'object' && Array.isArray(v.data)) {
        const off = typeof v.offset === 'number' ? v.offset : 0;
        const x = v.data[v.data.length - 1 - off];
        return typeof x === 'number' && isFinite(x) ? x : undefined;
      }
      if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v))) return Number(v);
      return undefined;
    }
    function tvX(v, xloc) {
      const val = tvNum(v);
      if (val === undefined) return undefined;
      if (String(xloc || '').toLowerCase().indexOf('time') >= 0) {
        // xloc.bar_time → cari bar index terdekat dari timestamp
        if (!candles || !candles.length) return undefined;
        let lo = 0, hi = candles.length - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (candles[mid][0] < val) lo = mid + 1; else hi = mid; }
        if (lo > 0 && Math.abs(candles[lo - 1][0] - val) <= Math.abs(candles[lo][0] - val)) lo = lo - 1;
        return lo; // sudah index penuh (bukan relatif start)
      }
      return val + start;
    }
    function tvSize(v) {
      if (typeof v === 'number' && isFinite(v)) return v <= 10 ? 'tiny' : (v <= 11 ? 'small' : (v <= 13 ? 'normal' : (v <= 16 ? 'large' : 'huge')));
      const t = String(v || 'normal').toLowerCase().replace('size.', '');
      return ['tiny', 'small', 'normal', 'large', 'huge'].indexOf(t) >= 0 ? t : 'normal';
    }
    function tvH(v) { const t = String(v || '').toLowerCase(); return t.indexOf('left') >= 0 ? 'left' : (t.indexOf('right') >= 0 ? 'right' : 'center'); }
    function tvV(v) { const t = String(v || '').toLowerCase(); return t.indexOf('top') >= 0 ? 'top' : (t.indexOf('bottom') >= 0 ? 'bottom' : 'middle'); }
    function tvColor(v) {
      if (typeof v !== 'string') return '';
      const t = v.trim(); if (!t) return '';
      const lo = t.toLowerCase();
      if (lo === 'na' || lo === 'nan') return '';
      const h8 = /^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(t);
      if (h8 && parseInt(h8[1], 16) === 0) return '';
      if (/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/i.test(t)) return '';
      return t;
    }
    const boxes = rawBoxes.map(function (b) {
      const x1 = tvX(b.left, b.xloc), x2r = tvX(b.right, b.xloc), top = tvNum(b.top), bot = tvNum(b.bottom);
      if (x1 === undefined || x2r === undefined || top === undefined || bot === undefined) return null;
      const ext = String(b.extend || '');
      const rightExt = ext.indexOf('r') >= 0 || ext.toLowerCase() === 'extend.right';
      const x2 = rightExt ? (n + 500) : Math.max(x2r, x1 + 1);
      const hasText = b.text && String(b.text).length > 0;
      const fmt = String(b.text_formatting || '').toLowerCase();
      return { x1: x1, x2: Math.max(x2, x1 + 1), top: top, bot: bot, bg: tvColor(b.bgcolor) || 'rgba(49,199,232,0.10)', border: tvColor(b.border_color) || null,
        borderWidth: Math.max(0, tvNum(b.border_width) ?? 1), borderStyle: String(b.border_style || ''),
        label: hasText ? String(b.text) : '', textColor: tvColor(b.text_color), textSize: tvSize(b.text_size),
        textHalign: tvH(b.text_halign), textValign: tvV(b.text_valign), bold: fmt.indexOf('bold') >= 0, italic: fmt.indexOf('italic') >= 0, extendRight: rightExt };
    }).filter(Boolean);
    const labels = rawLabels.map(function (l) {
      const x = tvX(l.x, l.xloc), y = tvNum(l.y);
      if (x === undefined) return null;
      return { x: x, y: y === undefined ? 0 : y, yloc: String(l.yloc || ''), text: l.text == null ? '' : String(l.text), textcolor: tvColor(l.textcolor) || '#e2e8f0',
        color: tvColor(l.color), style: String(l.style || ''), size: tvSize(l.size), align: tvH(l.textalign) };
    }).filter(Boolean);
    const lines = rawLines.map(function (l) {
      const x1 = tvX(l.x1, l.xloc), x2 = tvX(l.x2, l.xloc), y1 = tvNum(l.y1), y2 = tvNum(l.y2);
      if (x1 === undefined || x2 === undefined || y1 === undefined || y2 === undefined) return null;
      const ext = String(l.extend || '');
      return { x1: x1, y1: y1, x2: x2, y2: y2, color: tvColor(l.color) || '#94a3b8', width: Math.max(1, tvNum(l.width) ?? 1), style: String(l.style || 'style_solid'), extendRight: ext.indexOf('r') >= 0 };
    }).filter(Boolean);
    const tables = rawTables.map(function (t) {
      const cells = {};
      const rowsArr = t.cells || [];
      for (let r = 0; r < rowsArr.length; r++) {
        const row = rowsArr[r] || [];
        for (let c = 0; c < row.length; c++) {
          const cell = row[c];
          if (!cell || cell._merged) continue;
          cells[c + ',' + r] = { text: cell.text == null ? '' : String(cell.text), o: { text_color: tvColor(cell.text_color) || '', bgcolor: tvColor(cell.bgcolor) || '', text_halign: tvH(cell.text_halign), text_size: tvSize(cell.text_size) } };
        }
      }
      return { position: String(t.position || 'top_right'), cols: t.columns || 1, rows: t.rows || rowsArr.length || 1, opts: { bgcolor: tvColor(t.bgcolor) || '', border_color: tvColor(t.border_color) || tvColor(t.frame_color) || '', frame_width: t.frame_width || 0, border_width: t.border_width || 0 }, merges: Array.isArray(t.merges) ? t.merges : [], cells: cells };
    });

    return {
      title: meta.title || 'Pine Script', overlay: meta.overlay,
      plots: plots, fills: [], bandFill: null, hlines: [], shapes: [],
      boxes: boxes, bgcolors: new Array(N).fill(null), barcolors: new Array(N).fill(null),
      tables: tables, _labels: labels, _lines: lines
    };
  }

  // Script Pine v4 lama (study/security/transp/bare TA) → di-upgrade ke v5 agar jalan di PineTS
  function upgradePineV4(code) {
    if (!/^\s*\/\/@version=4/m.test(code)) return code;
    let out = code.replace(/^\s*\/\/@version=4[^\n]*/m, '//@version=5');
    out = out.replace(/\bstudy\s*\(/g, 'indicator(');
    out = out.replace(/\bsecurity\s*\(/g, 'request.security(');
    out = out.replace(/(?<![\w.])(rsi|sma|ema|wma|rma|atr|stdev|crossover|crossunder|cross|valuewhen|pivothigh|pivotlow|highest|lowest|change|mom|roc|cci|linreg|vwap|rising|falling|barssince|cum|tr)\s*\(/g, 'ta.$1(');
    out = out.replace(/(?<![\w.])(abs|max|min|round|floor|ceil|sqrt|pow|log|log10|exp|avg|sign|mod)\s*\(/g, 'math.$1(');
    out = out.replace(/(?<![\w.])(tostring|tonumber|format)\s*\(/g, 'str.$1(');
    out = out.replace(/,\s*transp\s*=\s*\d+/g, '');
    out = out.replace(/\bcolor\(\s*(color\.[a-zA-Z_]+)\s*,\s*(\d+)\s*\)/g, 'color.new($1, $2)');
    // input(...) gaya v4 → input.int/float/bool/string/color/source sesuai default-nya
    out = out.replace(/\binput\(\s*([^,()]+?)\s*,\s*("[^"]*"|'[^']*')([^()]*)\)/g, function (m, defv, title, rest) {
      const dv = defv.trim();
      let fn = 'input.float';
      if (/^["']/.test(dv)) fn = 'input.string';
      else if (/^color\./.test(dv)) fn = 'input.color';
      else if (/^(true|false)$/.test(dv)) fn = 'input.bool';
      else if (/^(close|open|high|low|volume|hl2|hlc3|ohlc4)$/.test(dv)) fn = 'input.source';
      else if (/^-?\d+$/.test(dv) && rest.indexOf('step') < 0) fn = 'input.int';
      return fn + '(' + dv + ', ' + title + rest + ')';
    });
    return out;
  }

  async function evaluatePineScript(code, candles, userInputs = {}) {
    try { await pineTSLoading; } catch (e) {}
    if (!PineTSClass) return evaluatePineScriptLegacy(code, candles, userInputs);
    try {
      return await evaluateViaPineTS(upgradePineV4(code), candles, userInputs);
    } catch (e) {
      let msg = String(e && e.message || e);
      const lm = msg.match(/line\s+(\d+)/i);
      if (lm) msg = 'Baris ' + lm[1] + ': ' + msg;
      throw new Error(msg);
    }
  }

  // ==================== 12 PRO BUILT-IN INDICATORS (INCLUDING PINE SOURCE + SMC FVG) ====================
  const BUILTIN_INDICATORS = [
    {
      id: 'ema', name: 'EMA (Moving Average Exponential)', cat: 'builtin', overlay: true,
      desc: 'Rata-rata bergerak eksponensial responsif untuk membaca arah tren.',
      pine: `//@version=5\nindicator("EMA", overlay=true)\nlength = input.int(20, title="Periode")\nsrc = input.source(close, title="Sumber")\ncol = input.color(color.orange, title="Warna")\nout = ta.ema(src, length)\nplot(out, title="EMA", color=col, linewidth=2)`
    },
    {
      id: 'sma', name: 'SMA (Simple Moving Average)', cat: 'builtin', overlay: true,
      desc: 'Rata-rata bergerak sederhana klasik (50, 100, 200).',
      pine: `//@version=5\nindicator("SMA", overlay=true)\nlength = input.int(50, title="Periode")\nsrc = input.source(close, title="Sumber")\ncol = input.color(color.aqua, title="Warna")\nout = ta.sma(src, length)\nplot(out, title="SMA", color=col, linewidth=2)`
    },
    {
      id: 'ema_ribbon', name: 'EMA Ribbon + Cross Signals (20/50/200)', cat: 'builtin', overlay: true,
      desc: '3 EMA sekaligus + sinyal panah Golden Cross / Death Cross & trend cloud.',
      pine: `//@version=5\nindicator("EMA Ribbon", overlay=true)\nfastLen = input.int(20, title="Fast EMA")\nslowLen = input.int(50, title="Slow EMA")\ntrendLen = input.int(200, title="Trend EMA")\nfast = ta.ema(close, fastLen)\nslow = ta.ema(close, slowLen)\ntrend = ta.ema(close, trendLen)\np1 = plot(fast, title="EMA Fast", color=color.orange, linewidth=1.7)\np2 = plot(slow, title="EMA Slow", color=color.aqua, linewidth=1.7)\nplot(trend, title="EMA Trend", color=color.purple, linewidth=1.8)\nfill(p1, p2, color=color.new(color.aqua, 88))\nbuy = ta.crossover(fast, slow)\nsell = ta.crossunder(fast, slow)\nplotshape(buy, title="Buy", style=shape.triangleup, location=location.belowbar, color=color.green, text="BUY")\nplotshape(sell, title="Sell", style=shape.triangledown, location=location.abovebar, color=color.red, text="SELL")`
    },
    {
      id: 'bb', name: 'Bollinger Bands (20, 2.0)', cat: 'builtin', overlay: true,
      desc: 'Pita volatilitas Upper, Basis, Lower lengkap dengan arsiran area band.',
      pine: `//@version=5\nindicator("Bollinger Bands", overlay=true)\nlength = input.int(20, title="Periode")\nmult = input.float(2.0, title="StdDev Mult")\n[basis, upper, lower] = ta.bb(close, length, mult)\nplot(basis, title="Basis", color=color.orange, linewidth=1.4)\np1 = plot(upper, title="Upper", color=color.aqua, linewidth=1.5)\np2 = plot(lower, title="Lower", color=color.aqua, linewidth=1.5)\nfill(p1, p2, color=color.new(color.aqua, 88))`
    },
    {
      id: 'supertrend', name: 'Supertrend Pro (Buy / Sell Signals)', cat: 'pro', overlay: true,
      desc: 'Trailing stop dinamis berbasis ATR dengan sinyal BUY / SELL otomatis.',
      pine: `//@version=5\nindicator("Supertrend", overlay=true)\natrLen = input.int(10, title="ATR Period")\nfactor = input.float(3.0, title="Multiplier")\n[st, dir] = ta.supertrend(factor, atrLen)\nstCol = seriesOp((d) => d < 0 ? color.green : color.red, dir)\nplot(st, title="Supertrend", color=stCol, linewidth=2.1)\nbuySig = seriesOp((d, i) => i > 0 && d < 0 && dir[i - 1] > 0, dir)\nsellSig = seriesOp((d, i) => i > 0 && d > 0 && dir[i - 1] < 0, dir)\nplotshape(buySig, title="Buy", style=shape.triangleup, location=location.belowbar, color=color.green, text="BUY")\nplotshape(sellSig, title="Sell", style=shape.triangledown, location=location.abovebar, color=color.red, text="SELL")`
    },
    {
      id: 'vwap', name: 'VWAP (Session Volume Weighted Avg)', cat: 'builtin', overlay: true,
      desc: 'Harga rata-rata tertimbang volume harian — favorit scalper & institusi.',
      pine: `//@version=5\nindicator("VWAP", overlay=true)\ncol = input.color(color.yellow, title="Warna")\nv = ta.vwap(hlc3)\nplot(v, title="VWAP", color=col, linewidth=2)`
    },
    {
      id: 'donchian', name: 'Donchian Channels (20 Breakout)', cat: 'builtin', overlay: true,
      desc: 'Channel tertinggi & terendah N bar untuk deteksi breakout struktur.',
      pine: `//@version=5\nindicator("Donchian Channels", overlay=true)\nlength = input.int(20, title="Periode")\nhi = ta.highest(high, length)\nlo = ta.lowest(low, length)\nmid = seriesOp((a, b) => (a != null && b != null) ? (a + b) / 2 : null, hi, lo)\np1 = plot(hi, title="Upper", color=color.blue, linewidth=1.4)\np2 = plot(lo, title="Lower", color=color.blue, linewidth=1.4)\nplot(mid, title="Mid", color=color.orange, linewidth=1.2)\nfill(p1, p2, color=color.new(color.blue, 90))`
    },
    {
      id: 'auto_elliott', name: 'Auto Elliott Wave (1-2-3-4-5 / ABC / WXY)', cat: 'smc', overlay: true,
      desc: 'Deteksi otomatis Elliott Wave lalu digambar memakai tools Elliott Wave yang sudah ada (Impulse 1-2-3-4-5, Correction A-B-C, Double Combo W-X-Y). Bisa dimatikan kapan saja lewat tombol ✕ di legend indikator.',
      native: 'auto_elliott',
      inputsMeta: [
        { key: 'swingLen', label: 'Swing Pivot Length', type: 'int', defaultVal: 3 },
        { key: 'maxPatterns', label: 'Maks Pola Ditampilkan', type: 'int', defaultVal: 2 },
        { key: 'showImpulse', label: 'Tampilkan Impulse (1-2-3-4-5)', type: 'bool', defaultVal: true },
        { key: 'showCorrection', label: 'Tampilkan Correction (A-B-C)', type: 'bool', defaultVal: true },
        { key: 'showCombo', label: 'Tampilkan Double Combo (W-X-Y)', type: 'bool', defaultVal: true }
      ],
      pine: `// Built-in Native Auto Elliott Wave Engine\n// Digambar sebagai gambar Elliott Wave: pakai alat Elliott Impulse / Correction / Double Combo yang sudah ada.`
    },
    {
      id: 'smc_fvg', name: 'Smart Money: FVG & Swing Structure (ICT)', cat: 'smc', overlay: true,
      desc: 'Deteksi otomatis Bullish/Bearish Fair Value Gap (FVG) & Swing High/Low ala LuxAlgo.',
      native: 'smc_fvg',
      inputsMeta: [
        { key: 'swingLen', label: 'Swing Pivot Length', type: 'int', defaultVal: 5 },
        { key: 'maxFvg', label: 'Maks Zona FVG Aktif', type: 'int', defaultVal: 14 },
        { key: 'extendBars', label: 'Panjang Zona FVG (Bar)', type: 'int', defaultVal: 28 }
      ],
      pine: `// Built-in Native Smart Money Engine (FVG + Swing Structure)\n// Kamu bisa modifikasi parameter Swing Pivot & Zona FVG di ikon Settings (⚙)!`
    },
    {
      id: 'rsi', name: 'RSI (Relative Strength Index 14)', cat: 'builtin', overlay: false,
      desc: 'Oscillator momentum bawah chart dengan area jenuh beli (70) & jenuh jual (30).',
      pine: `//@version=5\nindicator("RSI", overlay=false)\nlength = input.int(14, title="Periode RSI")\nob = input.int(70, title="Overbought")\nos = input.int(30, title="Oversold")\nr = ta.rsi(close, length)\nh1 = hline(ob, title="OB", color=color.red)\nh2 = hline(os, title="OS", color=color.green)\nhline(50, title="Mid", color=color.gray)\nfill(h1, h2, color=color.new(color.purple, 90))\nplot(r, title="RSI", color=color.purple, linewidth=1.8)`
    },
    {
      id: 'macd', name: 'MACD (12, 26, 9)', cat: 'builtin', overlay: false,
      desc: 'Moving Average Convergence Divergence + Histogram momentum di pane bawah.',
      pine: `//@version=5\nindicator("MACD", overlay=false)\nfast = input.int(12, title="Fast Length")\nslow = input.int(26, title="Slow Length")\nsig = input.int(9, title="Signal Smoothing")\n[macdLine, sigLine, histLine] = ta.macd(close, fast, slow, sig)\nhistUp = histLine >= 0 ? histLine : na\nhistDn = histLine < 0 ? histLine : na\nhline(0, title="Zero", color=color.gray)\nplot(histUp, title="Hist +", color=color.new(color.green, 25), style=plot.style_histogram)\nplot(histDn, title="Hist -", color=color.new(color.red, 25), style=plot.style_histogram)\nplot(macdLine, title="MACD", color=color.aqua, linewidth=1.6)\nplot(sigLine, title="Signal", color=color.orange, linewidth=1.5)`
    },
    {
      id: 'stoch', name: 'Stochastic Oscillator (14, 3, 3)', cat: 'builtin', overlay: false,
      desc: 'Oscillator %K dan %D dengan zona Overbought 80 / Oversold 20.',
      pine: `//@version=5\nindicator("Stochastic", overlay=false)\nkLen = input.int(14, title="%K Length")\nkSmooth = input.int(3, title="%K Smooth")\ndSmooth = input.int(3, title="%D Smooth")\nkRaw = ta.stoch(close, high, low, kLen)\nk = ta.sma(kRaw, kSmooth)\nd = ta.sma(k, dSmooth)\nh1 = hline(80, title="OB", color=color.red)\nh2 = hline(20, title="OS", color=color.green)\nfill(h1, h2, color=color.new(color.aqua, 91))\nplot(k, title="%K", color=color.aqua, linewidth=1.6)\nplot(d, title="%D", color=color.orange, linewidth=1.5)`
    },
    {
      id: 'vpvr', name: 'Volume Profile Visible Range (Auto VPVR)', cat: 'orderflow', overlay: true,
      desc: 'Otomatis menghitung Volume Profile & garis POC di layar yang terlihat. Untuk tarik area manual (FRVP / Anchored POC), gunakan Tools di Rail Kiri.',
      native: 'vpvr',
      inputsMeta: [
        { key: 'rows', label: 'Jumlah Baris Harga (Bins)', type: 'int', defaultVal: 48 },
        { key: 'vaPct', label: 'Value Area (%)', type: 'int', defaultVal: 70 },
        { key: 'widthPct', label: 'Lebar Histogram (%)', type: 'int', defaultVal: 26 },
        { key: 'showPOC', label: 'Tampilkan Garis POC', type: 'bool', defaultVal: true },
        { key: 'showVA', label: 'Tampilkan VAH / VAL', type: 'bool', defaultVal: true }
      ]
    },
    {
      id: 'svp', name: 'Session Volume Profile (Auto Daily & nPOC)', cat: 'orderflow', overlay: true,
      desc: 'Volume Profile otomatis per sesi harian + Naked POC (nPOC). Untuk POC manual per swing, pakai Tool FRVP / AVP di Rail Kiri.',
      native: 'svp',
      inputsMeta: [
        { key: 'rows', label: 'Jumlah Baris per Sesi', type: 'int', defaultVal: 28 },
        { key: 'vaPct', label: 'Value Area (%)', type: 'int', defaultVal: 70 },
        { key: 'extendNaked', label: 'Perpanjang Naked POC', type: 'bool', defaultVal: true }
      ]
    },
    {
      id: 'cvd', name: 'CVD · Cumulative Volume Delta', cat: 'orderflow', overlay: false,
      desc: 'Pane bawah Cumulative Volume Delta & Histogram Delta per candle untuk deteksi divergensi buyer/seller. (Chart Order Flow Footprint ada di menu Tipe Chart di atas!)',
      native: 'cvd',
      inputsMeta: [
        { key: 'resetDaily', label: 'Reset CVD Tiap Hari (UTC)', type: 'bool', defaultVal: false }
      ]
    },
    {
      id: 'smc_struct', name: 'Market Structure — BOS / CHoCH (Vela Lux Style)', cat: 'smc', overlay: true,
      desc: 'Deteksi otomatis Break of Structure & Change of Character + titik swing. Garis struktur + label BOS/CHoCH di chart.',
      native: 'smc_struct',
      inputsMeta: [
        { key: 'swingLen', label: 'Swing Pivot Length', type: 'int', defaultVal: 5 },
        { key: 'showSwings', label: 'Tampilkan Titik Swing', type: 'bool', defaultVal: true },
        { key: 'maxLabels', label: 'Maks Label Struktur', type: 'int', defaultVal: 24 }
      ]
    },
    {
      id: 'smc_ob', name: 'Order Blocks (Bullish / Bearish)', cat: 'smc', overlay: true,
      desc: 'Zona Order Block institusional (candle terakhir sebelum impuls) + perpanjangan sampai termitigasi.',
      native: 'smc_ob',
      inputsMeta: [
        { key: 'swingLen', label: 'Swing Pivot Length', type: 'int', defaultVal: 5 },
        { key: 'maxZones', label: 'Maks Zona per Arah', type: 'int', defaultVal: 6 },
        { key: 'extendBars', label: 'Ekstensi Zona (Bar)', type: 'int', defaultVal: 10 }
      ]
    },
    {
      id: 'smc_liq', name: 'Liquidity — EQH / EQL + Liquidity Sweeps', cat: 'smc', overlay: true,
      desc: 'Equal Highs / Equal Lows (kolam likuiditas) dan penanda sapuan likuiditas (Liq. Sweep) ala LuxAlgo.',
      native: 'smc_liq',
      inputsMeta: [
        { key: 'swingLen', label: 'Swing Pivot Length', type: 'int', defaultVal: 4 },
        { key: 'sensitivity', label: 'Sensitivitas EQH/EQL (5-60)', type: 'int', defaultVal: 16 },
        { key: 'maxPairs', label: 'Maks Pasangan EQH/EQL', type: 'int', defaultVal: 6 }
      ]
    },
    {
      id: 'smc_sess', name: 'Sessions & Killzones (Asia / London / New York)', cat: 'smc', overlay: true,
      desc: 'Pewarnaan sesi pasar: Asia, London, New York + overlap LDN×NY — untuk membaca jam ramai volume.',
      native: 'smc_sess',
      inputsMeta: [
        { key: 'showAsia', label: 'Tampilkan Asia (00-07 UTC)', type: 'bool', defaultVal: true },
        { key: 'showLondon', label: 'Tampilkan London (07-13 UTC)', type: 'bool', defaultVal: true },
        { key: 'showNY', label: 'Tampilkan New York (13-21 UTC)', type: 'bool', defaultVal: true },
        { key: 'showOverlap', label: 'Tampilkan Overlap LDN×NY', type: 'bool', defaultVal: true }
      ]
    },
    {
      id: 'smc_suite', name: 'Vela Lux SMC Suite (Struktur + OB + FVG + Likuiditas + Sesi)', cat: 'smc', overlay: true,
      desc: 'Paket lengkap 1 klik: BOS/CHoCH, Order Blocks, FVG, EQH/EQL + sweep, dan shading sesi sekaligus.',
      native: 'smc_suite',
      inputsMeta: [
        { key: 'swingLen', label: 'Swing Pivot Length', type: 'int', defaultVal: 5 },
        { key: 'maxOb', label: 'Maks Order Block', type: 'int', defaultVal: 5 },
        { key: 'maxFvg', label: 'Maks FVG', type: 'int', defaultVal: 8 },
        { key: 'maxLiq', label: 'Maks EQH/EQL', type: 'int', defaultVal: 4 },
        { key: 'showSwings', label: 'Titik Swing', type: 'bool', defaultVal: true },
        { key: 'showSessions', label: 'Shading Sesi', type: 'bool', defaultVal: true }
      ]
    },
    {
      id: 'atr', name: 'ATR (Average True Range 14)', cat: 'builtin', overlay: false,
      desc: 'Pengukur volatilitas pasar untuk penentuan Stop Loss & posisi lot.',
      pine: `//@version=5\nindicator("ATR", overlay=false)\nlength = input.int(14, title="Periode ATR")\na = ta.atr(length)\nplot(a, title="ATR", color=color.red, linewidth=1.7)`
    }
  ];

  // Native Orderflow: VPVR (Visible Range Volume Profile POC/VAH/VAL)
  function evalNativeVpvr(candles, inputs) {
    return {
      title: `VPVR · POC (${inputs.rows || 48} rows · VA ${inputs.vaPct || 70}%)`,
      overlay: true,
      plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [],
      vpvr: {
        rows: inputs.rows || 48,
        vaPct: inputs.vaPct || 70,
        widthPct: inputs.widthPct || 26,
        showPOC: inputs.showPOC !== false,
        showVA: inputs.showVA !== false,
        side: 'right'
      }
    };
  }

  // Native Orderflow: Session Volume Profile + Naked POC
  function evalNativeSvp(candles, inputs) {
    const N = candles.length;
    const rows = Math.max(10, Math.min(60, Math.round(inputs.rows || 28)));
    const vaPct = Math.max(10, Math.min(95, Number(inputs.vaPct || 70)));
    const extendNaked = inputs.extendNaked !== false;
    const sessions = [];
    if (!N) return { title: 'Session Volume Profile', overlay: true, plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [], svp: { sessions: [] } };

    // Group into daily UTC sessions (or 30-bar blocks if on D1)
    const isDaily = ['D1', 'D3', 'W1', 'MN', 'MN3', 'MN6', 'MN12'].includes(TN.state.tf);
    let startIdx = 0;
    let curKey = isDaily ? Math.floor(0 / 22) : Math.floor(candles[0][0] / 86400);

    function finalizeSession(sIdx, eIdx) {
      if (eIdx - sIdx < 2) return;
      let lo = Infinity, hi = -Infinity;
      for (let i = sIdx; i <= eIdx; i++) {
        if (candles[i][3] < lo) lo = candles[i][3];
        if (candles[i][2] > hi) hi = candles[i][2];
      }
      const span = hi - lo;
      if (!isFinite(span) || span <= 0) return;
      const step = span / rows;
      const tot = new Float64Array(rows);
      for (let i = sIdx; i <= eIdx; i++) {
        const b = candles[i];
        const vol = b[5] > 0 ? b[5] : Math.max(1, (b[2] - b[3]) * 100);
        const b0 = Math.max(0, Math.min(rows - 1, Math.floor((b[3] - lo) / step)));
        const b1 = Math.max(0, Math.min(rows - 1, Math.floor((b[2] - lo) / step)));
        const cnt = Math.max(1, b1 - b0 + 1);
        for (let k = b0; k <= b1; k++) tot[k] += vol / cnt;
      }
      let maxV = 0, pocIdx = 0, totalV = 0;
      for (let k = 0; k < rows; k++) { totalV += tot[k]; if (tot[k] > maxV) { maxV = tot[k]; pocIdx = k; } }
      if (maxV <= 0) return;
      const targetV = totalV * (vaPct / 100);
      let acc = tot[pocIdx], loIdx = pocIdx, hiIdx = pocIdx;
      while (acc < targetV && (loIdx > 0 || hiIdx < rows - 1)) {
        const upV = hiIdx < rows - 1 ? tot[hiIdx + 1] : -1;
        const dnV = loIdx > 0 ? tot[loIdx - 1] : -1;
        if (upV >= dnV) { hiIdx++; acc += tot[hiIdx]; } else { loIdx--; acc += tot[loIdx]; }
      }
      const pocPrice = lo + (pocIdx + 0.5) * step;

      // Check if future price mitigated this POC (Naked POC detection!)
      let nakedEndIdx = null;
      let isNaked = false;
      if (extendNaked && eIdx < N - 1) {
        isNaked = true;
        for (let j = eIdx + 1; j < N; j++) {
          if (candles[j][3] <= pocPrice && candles[j][2] >= pocPrice) {
            nakedEndIdx = j;
            isNaked = false;
            break;
          }
        }
      } else {
        nakedEndIdx = eIdx;
      }
      sessions.push({
        startIdx: sIdx, endIdx: eIdx, pocPrice, isNaked, nakedEndIdx, extendNaked,
        prof: { lo, hi, step, rows, tot, maxV, pocIdx, loIdx, hiIdx }
      });
    }

    for (let i = 1; i < N; i++) {
      const k = isDaily ? Math.floor(i / 22) : Math.floor(candles[i][0] / 86400);
      if (k !== curKey) {
        finalizeSession(startIdx, i - 1);
        startIdx = i;
        curKey = k;
      }
    }
    finalizeSession(startIdx, N - 1);

    return {
      title: `Session VP · POC & nPOC`,
      overlay: true,
      plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [],
      svp: { sessions: sessions.slice(-45) }
    };
  }

  // Native Orderflow: Volume Footprint Clusters + Intra-Bar POC + Delta Footer
  function evalNativeFootprint(candles, inputs) {
    return {
      title: `Footprint Bid×Ask (${inputs.rows || 8} lvl · Imb ${inputs.imbalanceRatio || 2.5}x)`,
      overlay: true,
      plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [],
      footprint: {
        rows: inputs.rows || 8,
        imbalanceRatio: inputs.imbalanceRatio || 2.5,
        showDeltaRow: inputs.showDeltaRow !== false
      }
    };
  }

  // Native Orderflow: Cumulative Volume Delta (Bottom Sub-Pane)
  function evalNativeCvd(candles, inputs) {
    const N = candles.length;
    const resetDaily = Boolean(inputs.resetDaily);
    const deltas = new Array(N).fill(0);
    const deltaCols = new Array(N);
    const cvd = new Array(N).fill(0);
    let acc = 0, prevDay = -1;
    for (let i = 0; i < N; i++) {
      const b = candles[i];
      const day = Math.floor(b[0] / 86400);
      if (resetDaily && day !== prevDay) { acc = 0; prevDay = day; }
      const vol = b[5] > 0 ? b[5] : Math.max(1, (b[2] - b[3]) * 100);
      const rng = b[2] - b[3];
      const clv = rng > 0 ? ((b[4] - b[3]) / rng) * 2 - 1 : (b[4] >= b[1] ? 0.4 : -0.4);
      const d = vol * clv;
      deltas[i] = d;
      deltaCols[i] = d >= 0 ? 'rgba(8, 153, 129, 0.72)' : 'rgba(242, 54, 69, 0.72)';
      acc += d;
      cvd[i] = acc;
    }
    return {
      title: `CVD · Cumulative Delta`,
      overlay: false,
      hlines: [{ price: 0, title: 'Zero', color: 'rgba(148,163,184,0.35)', dash: [4, 4] }],
      plots: [
        { id: 0, title: 'Delta', values: deltas, colors: deltaCols, color: '#089981', style: 'histogram', lineWidth: 1 },
        { id: 1, title: 'CVD', values: cvd, color: '#31c7e8', style: 'line', lineWidth: 1.8 }
      ],
      fills: [], shapes: [], boxes: [], bgcolors: [], barcolors: []
    };
  }

  // Native Smart Money (FVG + Swing High/Low) evaluator
  function evalNativeSmcFvg(candles, inputs) {
    const TA = makeTA(candles);
    const N = TA.N;
    const swLen = Math.max(2, Math.round(inputs.swingLen || 5));
    const maxFvg = Math.max(3, Math.round(inputs.maxFvg || 14));
    const extBars = Math.max(5, Math.round(inputs.extendBars || 28));

    const boxes = [];
    const shapes = [];
    // Detect unmitigated/recent Bullish & Bearish 3-candle Fair Value Gaps
    for (let i = 2; i < N; i++) {
      const h0 = candles[i - 2][2], l0 = candles[i - 2][3];
      const h2 = candles[i][2], l2 = candles[i][3];
      // Bullish FVG: Low[i] > High[i-2]
      if (l2 > h0 && (l2 - h0) > Math.abs(candles[i][4]) * 0.0003) {
        let endIdx = Math.min(N - 1, i + extBars);
        for (let k = i + 1; k <= endIdx; k++) {
          if (candles[k][3] <= h0) { endIdx = k; break; } // mitigated
        }
        boxes.push({ x1: i - 1, x2: endIdx, top: l2, bot: h0, bg: 'rgba(8,153,129,0.16)', border: 'rgba(8,153,129,0.55)', label: 'Bull FVG' });
      }
      // Bearish FVG: High[i] < Low[i-2]
      if (h2 < l0 && (l0 - h2) > Math.abs(candles[i][4]) * 0.0003) {
        let endIdx = Math.min(N - 1, i + extBars);
        for (let k = i + 1; k <= endIdx; k++) {
          if (candles[k][2] >= l0) { endIdx = k; break; }
        }
        boxes.push({ x1: i - 1, x2: endIdx, top: l0, bot: h2, bg: 'rgba(242,54,69,0.16)', border: 'rgba(242,54,69,0.55)', label: 'Bear FVG' });
      }
    }
    const recentBoxes = boxes.slice(-maxFvg);

    // Swing Highs / Swing Lows
    const ph = TA.pivothigh(TA.high, swLen, swLen);
    const pl = TA.pivotlow(TA.low, swLen, swLen);
    for (let i = 0; i < N; i++) {
      if (ph[i] != null) shapes.push({ idx: i - swLen, loc: 'abovebar', shape: 'triangledown', color: '#f23645', text: 'SH', textColor: '#f23645' });
      if (pl[i] != null) shapes.push({ idx: i - swLen, loc: 'belowbar', shape: 'triangleup', color: '#089981', text: 'SL', textColor: '#089981' });
    }
    return {
      title: `Smart Money FVG (${swLen})`,
      overlay: true,
      plots: [], fills: [], hlines: [],
      shapes: shapes.slice(-40),
      boxes: recentBoxes,
      bgcolors: [], barcolors: []
    };
  }

  // ==================== NATIVE VELA LUX ALGO STYLE SMC SUITE ====================
  function smcHexA(hex, a) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return 'rgba(49,199,232,' + a + ')';
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function smcEps(candle, atrVal) {
    const rng = candle[2] - candle[3];
    return Math.max((atrVal || rng || Math.abs(candle[4])) * 0.06, Math.abs(candle[4]) * 0.00005, 0.01);
  }

  // 1. Market Structure: BOS / CHoCH + swing points
  function evalNativeSmcStruct(candles, inputs) {
    const TA = makeTA(candles); const N = TA.N;
    const swLen = Math.max(2, Math.round((inputs && inputs.swingLen) || 5));
    const showSwings = inputs ? inputs.showSwings !== false : true;
    const maxLabels = Math.max(6, Math.round((inputs && inputs.maxLabels) || 24));
    const atrArr = TA.atr(14);
    const ph = TA.pivothigh(TA.high, swLen, swLen);
    const pl = TA.pivotlow(TA.low, swLen, swLen);
    const boxes = [], shapes = [], events = [];
    let phVal = null, phIdx = -1, plVal = null, plIdx = -1;
    let trend = 0, brokenHigh = false, brokenLow = false;
    for (let i = 0; i < N; i++) {
      if (showSwings) {
        if (ph[i] != null) shapes.push({ idx: i - swLen, loc: 'abovebar', shape: 'circle', color: 'rgba(148,163,184,0.7)', text: '' });
        if (pl[i] != null) shapes.push({ idx: i - swLen, loc: 'belowbar', shape: 'circle', color: 'rgba(148,163,184,0.7)', text: '' });
      }
      if (ph[i] != null) { phVal = ph[i]; phIdx = i - swLen; brokenHigh = false; }
      if (pl[i] != null) { plVal = pl[i]; plIdx = i - swLen; brokenLow = false; }
      const c = TA.close[i];
      const eps = smcEps(candles[i], atrArr[i]);
      if (phVal != null && !brokenHigh && c > phVal + eps && i > phIdx + swLen) {
        const kind = trend >= 0 ? 'BOS' : 'CHoCH';
        const col = kind === 'BOS' ? '#089981' : '#f59e0b';
        boxes.push({ x1: phIdx, x2: i, top: phVal + eps, bot: phVal - eps, bg: smcHexA(col, 0.55), border: col, label: '' });
        events.push({ idx: i, loc: 'abovebar', shape: 'triangledown', color: col, text: (kind === 'CHoCH' ? 'CHoCH' : 'BOS'), textColor: col });
        trend = 1; brokenHigh = true;
      }
      if (plVal != null && !brokenLow && c < plVal - eps && i > plIdx + swLen) {
        const kind = trend <= 0 ? 'BOS' : 'CHoCH';
        const col = kind === 'BOS' ? '#f23645' : '#f59e0b';
        boxes.push({ x1: plIdx, x2: i, top: plVal + eps, bot: plVal - eps, bg: smcHexA(col, 0.55), border: col, label: '' });
        events.push({ idx: i, loc: 'belowbar', shape: 'triangleup', color: col, text: (kind === 'CHoCH' ? 'CHoCH' : 'BOS'), textColor: col });
        trend = -1; brokenLow = true;
      }
    }
    return {
      title: 'Market Structure BOS/CHoCH (' + swLen + ')',
      overlay: true, plots: [], fills: [], hlines: [],
      shapes: shapes.slice(-80).concat(events.slice(-maxLabels)).slice(-80),
      boxes: boxes.slice(-maxLabels), bgcolors: [], barcolors: []
    };
  }

  // 2. Order Blocks (Bullish / Bearish) — zona terakhir + lebar sampai termitigasi
  function evalNativeSmcOb(candles, inputs) {
    const TA = makeTA(candles); const N = TA.N;
    const swLen = Math.max(2, Math.round((inputs && inputs.swingLen) || 5));
    const maxZones = Math.max(2, Math.round((inputs && inputs.maxZones) || 6));
    const extendBars = Math.max(0, Math.round((inputs && inputs.extendBars) || 10));
    const ph = TA.pivothigh(TA.high, swLen, swLen);
    const pl = TA.pivotlow(TA.low, swLen, swLen);
    const boxes = [];
    function buildZones(pivotArr, isBull) {
      const zones = [];
      for (let i = 0; i < N; i++) {
        if (pivotArr[i] == null) continue;
        const p = i - swLen;
        if (p < 2) continue;
        let ob = p;
        for (let k = p; k >= Math.max(0, p - 2); k--) {
          const isBear = candles[k][4] < candles[k][1];
          if (isBull ? isBear : !isBear) { ob = k; break; }
        }
        const bot = candles[ob][3], top = candles[ob][2];
        if (!(top > bot)) continue;
        let end = Math.min(N - 1 + extendBars, N - 1 + extendBars);
        let mitigatedAt = -1;
        for (let k = p + 1; k < N; k++) {
          if (isBull ? candles[k][4] < bot : candles[k][4] > top) { mitigatedAt = k; break; }
        }
        if (mitigatedAt >= 0) end = mitigatedAt;
        // buang zona yang termitigasi dalam < 3 bar (lemah)
        if (mitigatedAt >= 0 && mitigatedAt - p < 3) continue;
        zones.push({ x1: ob, x2: end, top: top, bot: bot, label: isBull ? 'Bull OB' : 'Bear OB' });
      }
      return zones;
    }
    const bull = buildZones(pl, true);
    const bear = buildZones(ph, false);
    bull.slice(-maxZones).forEach(function (z) {
      boxes.push({ x1: z.x1, x2: z.x2, top: z.top, bot: z.bot, bg: 'rgba(8,153,129,0.14)', border: 'rgba(8,153,129,0.6)', label: z.label });
    });
    bear.slice(-maxZones).forEach(function (z) {
      boxes.push({ x1: z.x1, x2: z.x2, top: z.top, bot: z.bot, bg: 'rgba(242,54,69,0.14)', border: 'rgba(242,54,69,0.6)', label: z.label });
    });
    return {
      title: 'Order Blocks (' + swLen + ')',
      overlay: true, plots: [], fills: [], hlines: [], shapes: [], boxes: boxes,
      bgcolors: [], barcolors: []
    };
  }

  // 3. Liquidity: EQH / EQL + Liquidity Sweeps
  function evalNativeSmcLiq(candles, inputs) {
    const TA = makeTA(candles); const N = TA.N;
    const swLen = Math.max(2, Math.round((inputs && inputs.swingLen) || 4));
    const sens = Math.max(5, Math.min(60, Math.round((inputs && inputs.sensitivity) || 16))) / 100;
    const maxPairs = Math.max(2, Math.round((inputs && inputs.maxPairs) || 6));
    const atrArr = TA.atr(14);
    const ph = TA.pivothigh(TA.high, swLen, swLen);
    const pl = TA.pivotlow(TA.low, swLen, swLen);
    const pivH = [], pivL = [];
    for (let i = 0; i < N; i++) {
      if (ph[i] != null) pivH.push({ idx: i - swLen, price: ph[i] });
      if (pl[i] != null) pivL.push({ idx: i - swLen, price: pl[i] });
    }
    const boxes = [], shapes = [];
    function process(piv, isHigh) {
      let pairs = 0;
      let prev = null;
      for (let a = 0; a < piv.length; a++) {
        const cur = piv[a];
        if (prev) {
          const gap = cur.idx - prev.idx;
          const tol = Math.max((atrArr[cur.idx] || (candles[cur.idx][2] - candles[cur.idx][3])) * sens * 0.9, Math.abs(cur.price) * 0.0002);
          if (gap >= 2 && gap <= 90 && Math.abs(cur.price - prev.price) <= tol) {
            const lvl = (cur.price + prev.price) / 2;
            const col = '#f59e0b';
            boxes.push({ x1: prev.idx, x2: cur.idx, top: lvl + tol * 0.06, bot: lvl - tol * 0.06, bg: smcHexA(col, 0.55), border: col, label: isHigh ? 'EQH' : 'EQL' });
            // cari sweep setelah pivot kedua
            const lim = Math.min(N - 1, cur.idx + 40);
            for (let k = cur.idx + 1; k <= lim; k++) {
              if (isHigh) {
                if (candles[k][2] > lvl + tol * 0.05) {
                  if (candles[k][4] < lvl) shapes.push({ idx: k, loc: 'abovebar', shape: 'triangledown', color: '#f59e0b', text: 'Liq. Sweep', textColor: '#fbbf24' });
                  break;
                }
              } else {
                if (candles[k][3] < lvl - tol * 0.05) {
                  if (candles[k][4] > lvl) shapes.push({ idx: k, loc: 'belowbar', shape: 'triangleup', color: '#f59e0b', text: 'Liq. Sweep', textColor: '#fbbf24' });
                  break;
                }
              }
            }
            pairs++;
            if (pairs >= maxPairs) { prev = null; break; }
          }
        }
        prev = cur;
      }
    }
    process(pivH, true);
    process(pivL, false);
    return {
      title: 'Liquidity EQH/EQL + Sweeps',
      overlay: true, plots: [], fills: [], hlines: [],
      shapes: shapes.slice(-14), boxes: boxes.slice(-maxPairs * 2), bgcolors: [], barcolors: []
    };
  }

  // 4. Sessions & Killzones (Asia / London / New York + overlap)
  function evalNativeSmcSess(candles, inputs) {
    const N = candles.length;
    const showAsia = inputs ? inputs.showAsia !== false : true;
    const showLondon = inputs ? inputs.showLondon !== false : true;
    const showNY = inputs ? inputs.showNY !== false : true;
    const showOverlap = inputs ? inputs.showOverlap !== false : true;
    const bg = new Array(N).fill(null);
    const shapes = [];
    let prevSess = '';
    for (let i = 0; i < N; i++) {
      const t = candles[i][0];
      const sec = ((t % 86400) + 86400) % 86400;
      const h = sec / 3600;
      let sess = '', col = null;
      if (h < 7) { if (showAsia) { sess = 'Asia'; col = 'rgba(56,189,248,0.055)'; } }
      else if (h < 13) { if (showLondon) { sess = 'London'; col = 'rgba(245,158,11,0.06)'; } }
      else if (h < 21) { if (showNY) { sess = 'New York'; col = 'rgba(168,85,247,0.06)'; } }
      if (sess && showOverlap && h >= 13 && h < 16 && showLondon && showNY) { sess = 'LDN x NY'; col = 'rgba(236,72,153,0.07)'; }
      if (sess) {
        bg[i] = col;
        if (sess !== prevSess) shapes.push({ idx: i, loc: 'top', shape: 'circle', color: 'rgba(0,0,0,0)', text: sess, textColor: 'rgba(148,163,184,0.85)' });
      }
      prevSess = sess;
    }
    return {
      title: 'Sessions & Killzones (Asia/London/NY)',
      overlay: true, plots: [], fills: [], hlines: [], shapes: shapes.slice(-60), boxes: [],
      bgcolors: bg, barcolors: []
    };
  }

  // 5. Vela Lux SMC Suite (semua di atas dalam 1 klik)
  function evalNativeSmcSuite(candles, inputs) {
    const swLen = Math.max(2, Math.round((inputs && inputs.swingLen) || 5));
    const a = evalNativeSmcStruct(candles, { swingLen: swLen, showSwings: !(inputs && inputs.showSwings === false), maxLabels: 16 });
    const b = evalNativeSmcOb(candles, { swingLen: swLen, maxZones: Math.max(2, Math.round((inputs && inputs.maxOb) || 5)), extendBars: 14 });
    const c = evalNativeSmcFvg(candles, { swingLen: swLen, maxFvg: Math.max(3, Math.round((inputs && inputs.maxFvg) || 8)), extendBars: 22 });
    const d = evalNativeSmcLiq(candles, { swingLen: Math.max(2, swLen - 1), sensitivity: (inputs && inputs.sensitivity) || 16, maxPairs: Math.max(2, Math.round((inputs && inputs.maxLiq) || 4)) });
    const e = (inputs && inputs.showSessions === false) ? null : evalNativeSmcSess(candles, {});
    return {
      title: 'Vela Lux SMC Suite',
      overlay: true, plots: [], fills: [], hlines: [],
      shapes: [].concat(a.shapes || [], d.shapes || [], e ? (e.shapes || []) : []).slice(-90),
      boxes: [].concat(a.boxes || [], b.boxes || [], c.boxes || [], d.boxes || []).slice(-90),
      bgcolors: e ? e.bgcolors : [], barcolors: []
    };
  }

  // ==================== PERSISTENT STATE ====================
  let myScripts = [];
  try {
    const s = JSON.parse(localStorage.getItem(SCRIPTS_KEY) || '[]');
    if (Array.isArray(s)) myScripts = s;
  } catch (e) {}

  let activeIndicators = [];
  try {
    const a = JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null');
    if (Array.isArray(a)) {
      // buang duplikat lama (mis. RSI/MACD/Stochastic ditambah berkali-kali → pane menumpuk)
      const seen = new Set();
      activeIndicators = a.filter(function (x) {
        const key = (x.native ? 'n:' + x.native : 'p:' + String(x.name || '').trim().toLowerCase());
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
    }
  } catch (e) {}
  // buang _res lama yang mungkin tersimpan di localStorage (bloat)
  try {
    let __had = false;
    activeIndicators.forEach(function (x) { if (x._res) { delete x._res; __had = true; } });
    if (__had) { try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(activeIndicators)); } catch (e) {} }
  } catch (e) {}
  // migrasi: lengkapi inputsMeta/inputs utk indikator Pine lama yang tersimpan tanpa metadata input
  try {
    activeIndicators.forEach(function (x) {
      if (x.native || !x.code) return;
      try {
        const pr = parsePineHeaderAndInputs(x.code);
        if (pr.inputs && pr.inputs.length) x.inputsMeta = pr.inputs; // label/options/group selalu segar dari source
        const d = {};
        (x.inputsMeta || []).forEach(function (m) { d[m.key] = m.defaultVal; });
        const oldIn = x.inputs || {};
        // nilai color lama yang masih berupa teks 'color.new(...)' → pakai default baru (hex8)
        Object.keys(oldIn).forEach(function (k) { if (typeof oldIn[k] === 'string' && /^color(\.new)?\s*\(/.test(oldIn[k])) delete oldIn[k]; });
        x.inputs = Object.assign(d, oldIn);
      } catch (e) {}
    });
  } catch (e) {}

  function saveState() {
    try {
      // JANGAN pernah simpan hasil komputasi (_res: plot 1500 nilai + boxes/labels/tables) ke localStorage —
      // bikin kuota localStorage jebol & halaman lemot/mati. Simpan konfigurasi saja.
      const slim = activeIndicators.map(function (x) {
        const c = Object.assign({}, x);
        delete c._res;
        return c;
      });
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(slim));
      localStorage.setItem(SCRIPTS_KEY, JSON.stringify(myScripts));
    } catch (e) {}
  }

  // ==================== BUILD UI: LEGEND STACK + INDICATORS MODAL + PINE EDITOR DOCK + INPUTS MODAL ====================
  const hudCard = document.querySelector('.hud-card');
  const legendStack = document.createElement('div');
  legendStack.id = 'indLegendStack';
  legendStack.className = 'ind-legend-stack';
  if (hudCard) hudCard.appendChild(legendStack);

  // 1. Indicators Library Modal
  const libBg = document.createElement('div');
  libBg.id = 'indLibBackdrop';
  libBg.className = 'ind-modal-bg';
  libBg.innerHTML = `
    <div class="ind-modal" role="dialog" aria-label="Indikator & Pine Script">
      <div class="ind-modal-head">
        <div class="ind-modal-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#31c7e8" stroke-width="2.2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
          <span>Indikator, Strategi &amp; Pine Script™</span>
        </div>
        <div style="display:inline-flex;align-items:center;gap:8px">
          <button id="indOpenPineBtn" class="btn-tradenata" style="padding:5px 12px;font-size:13px">+ Tulis Pine Script</button>
          <button id="indLibCloseBtn" class="rp-close" title="Tutup">✕</button>
        </div>
      </div>

      <div class="ind-search-bar">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input id="indSearchInput" type="text" autocomplete="off" placeholder="Cari indikator: POC, Footprint, Volume Profile, CVD, RSI, MACD, Supertrend, FVG..." />
      </div>

      <div class="ind-modal-body">
        <div class="ind-sidebar" id="indLibTabs">
          <button class="ind-side-tab active" data-cat="all"><span>Semua Indikator</span><span id="cntAll" class="mono" style="font-size:11.5px">15</span></button>
          <button class="ind-side-tab" data-cat="orderflow"><span>Volume Auto</span><span class="mono" style="font-size:11.5px;color:#fbbf24">PRO</span></button>
          <button class="ind-side-tab" data-cat="smc"><span>Vela Lux Algo (SMC)</span><span class="mono" style="font-size:11.5px;color:#fbbf24">NEW</span></button>
          <button class="ind-side-tab" data-cat="pro"><span>Smart Money / Pro</span></button>
          <button class="ind-side-tab" data-cat="builtin"><span>Teknis Built-in</span></button>
          <button class="ind-side-tab" data-cat="my"><span>My Pine Scripts</span><span id="cntMy" class="mono" style="font-size:11.5px">0</span></button>
          <div style="height:1px;background:var(--border-subtle);margin:6px 2px"></div>
          <button id="indLegacyMaBtn" class="ind-side-tab" style="color:var(--cyan-ice)"><span>⚙ MA Cepat (3-MA)</span></button>
        </div>
        <div class="ind-lib-list" id="indLibList"></div>
      </div>
    </div>
  `;
  document.body.appendChild(libBg);

  // 2. Dockable Bottom Pine Script Editor
  const pineDock = document.createElement('section');
  pineDock.id = 'pineDock';
  pineDock.className = 'pine-dock';
  pineDock.innerHTML = `
    <div class="pine-head">
      <div class="pine-head-l">
        <button id="pineNewBtn" class="pill-btn" title="Buat script Pine baru (kosongkan editor)" style="border-color:var(--border-subtle);font-size:12.5px;padding:3px 9px">＋ Baru</button>
        <span style="display:inline-flex;align-items:center;gap:6px;font-family:'Outfit',sans-serif;font-weight:700;font-size:15px;color:var(--cyan-ice)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          <span>Pine Editor</span>
        </span>
        <input id="pineNameInput" class="pine-title-inp" type="text" value="My Custom Script" placeholder="Nama Script..." />
        <select id="pineTplSelect" class="pine-tpl-sel" title="Muat Template Pine Script">
          <option value="">Template Pine Script...</option>
          <option value="ema_ribbon">EMA Ribbon + Buy/Sell Signals</option>
          <option value="supertrend">Supertrend Pro (ATR)</option>
          <option value="bb">Bollinger Bands + Cloud</option>
          <option value="rsi">RSI (14) Oscillator</option>
          <option value="macd">MACD (12, 26, 9) Histogram</option>
          <option value="stoch">Stochastic Oscillator</option>
          <option value="donchian">Donchian Breakout Channel</option>
        </select>
      </div>
      <div class="pine-head-r">
        <button id="pineSaveBtn" class="pill-btn" style="border-color:var(--border-subtle)">Simpan ke My Scripts</button>
        <button id="pineRunBtn" class="btn-tradenata" style="padding:5px 13px;font-size:13px">▶ Add to Chart</button>
        <button id="pineCloseBtn" class="rp-close" title="Tutup Pine Editor">✕</button>
      </div>
    </div>
    <div class="pine-editor-wrap">
      <div id="pineGutter" class="pine-gutter">1</div>
      <div class="pine-code-wrap">
        <pre id="pineHighlight" class="pine-highlight" aria-hidden="true"><code id="pineHighlightInner"></code></pre>
        <textarea id="pineTextarea" class="pine-textarea" spellcheck="false" wrap="off" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea>
      </div>
    </div>
    <div id="pineConsole" class="pine-console">
      <span id="pineStatusTxt">Siap · Mendukung Pine Script v4/v5 (indicator, input.*, ta.*, plot, hline, fill, plotshape, bgcolor, barcolor).</span>
      <span style="opacity:0.7">Ctrl+Enter = Add to Chart</span>
    </div>
  `;
  const statusBar = document.querySelector('.statusbar');
  if (statusBar && statusBar.parentNode) {
    statusBar.parentNode.insertBefore(pineDock, statusBar);
  }

  // Add "Pine Editor" tab button to bottom footer left (exact TradingView spot!)
  const statusLeft = document.querySelector('.status-left');
  let pineFooterBtn = null;
  if (statusLeft) {
    pineFooterBtn = document.createElement('button');
    pineFooterBtn.id = 'pineFooterBtn';
    pineFooterBtn.className = 'pine-footer-btn';
    pineFooterBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg><span>Pine Script</span>`;
    pineFooterBtn.title = 'Buka Pine Script Editor (tulis & jalankan script seperti TradingView)';
    statusLeft.insertBefore(pineFooterBtn, statusLeft.firstChild);
  }

  // 3. Indicator Inputs Settings Modal
  const cfgBg = document.createElement('div');
  cfgBg.id = 'indCfgBackdrop';
  cfgBg.className = 'ind-cfg-bg';
  cfgBg.innerHTML = `
    <div class="ind-cfg-modal tv-ind-modal">
      <div class="ind-modal-head">
        <div class="ind-modal-title" id="indCfgTitle">Pengaturan Indikator</div>
        <div class="tv-ind-hbtns">
          <button class="ind-hbtn" title="Sematkan">&#128204;</button>
          <button id="indCfgCloseBtn" class="ind-hbtn">&#10005;</button>
        </div>
      </div>
      <div class="tv-ind-tabs" id="indCfgTabs">
        <button data-tab="inputs" class="on">Inputs</button>
        <button data-tab="props">Properties</button>
        <button data-tab="style">Style</button>
        <button data-tab="vis">Visibility</button>
      </div>
      <div class="ind-cfg-body tv-ind-body" id="indCfgBody"></div>
      <div class="tv-ind-foot">
        <button id="indCfgDefaults" class="tv-ind-def">Defaults &#9662;</button>
        <span style="flex:1"></span>
        <button id="indCfgCancelBtn" class="tv-ind-cancel">Cancel</button>
        <button id="indCfgApplyBtn" class="tv-ind-ok">Ok</button>
      </div>
    </div>
  `;
  document.body.appendChild(cfgBg);

  // ==================== AUTO ELLIOTT WAVE → GAMBAR PAKAI TOOLS ELLIOTT YANG SUDAH ADA ====================
  function ewFindSwings(c, k) {
    var n = c.length, p = [];
    for (var i = k; i < n - k; i++) {
      var isH = true, isL = true;
      for (var j = i - k; j <= i + k; j++) {
        if (j === i) continue;
        if (c[j][2] > c[i][2]) isH = false;
        if (c[j][3] < c[i][3]) isL = false;
      }
      if (isH && !isL) p.push({ i: i, t: c[i][0], price: c[i][2], type: 'H' });
      else if (isL && !isH) p.push({ i: i, t: c[i][0], price: c[i][3], type: 'L' });
    }
    var out = [];
    for (var q = 0; q < p.length; q++) {
      var s = p[q];
      if (out.length && out[out.length - 1].type === s.type) {
        var last = out[out.length - 1];
        if ((s.type === 'H' && s.price >= last.price) || (s.type === 'L' && s.price <= last.price)) out[out.length - 1] = s;
      } else out.push(s);
    }
    return out;
  }
  function ewDetect(c, inputs) {
    var res = [];
    if (!c || c.length < 60) return res;
    var inp = inputs || {};
    var k = Math.max(1, Math.min(12, parseInt(inp.swingLen, 10) || 3));
    var sw = ewFindSwings(c, k);
    if (sw.length < 4) return res;
    var n = c.length, lastI = n - 1, recency = lastI - 160;
    function push(p) { if (p && p.lastIdx >= recency) res.push(p); }
    var showImp = inp.showImpulse !== false, showCorr = inp.showCorrection !== false, showCombo = inp.showCombo !== false;
    function leg(a, b) { return Math.abs(b.price - a.price); }
    // Impulse 1-2-3-4-5
    if (showImp) for (var w5 = sw.length - 6; w5 >= Math.max(0, sw.length - 9); w5--) {
      var p0 = sw[w5], p1 = sw[w5 + 1], p2 = sw[w5 + 2], p3 = sw[w5 + 3], p4 = sw[w5 + 4], p5 = sw[w5 + 5];
      if (!p5 || p5.i < recency) continue;
      var up = p1.price > p0.price;
      if (up && !(p0.type === 'L' && p1.type === 'H' && p2.type === 'L' && p3.type === 'H' && p4.type === 'L' && p5.type === 'H')) continue;
      if (!up && !(p0.type === 'H' && p1.type === 'L' && p2.type === 'H' && p3.type === 'L' && p4.type === 'H' && p5.type === 'L')) continue;
      var w1 = leg(p0, p1), w2 = leg(p1, p2), w3 = leg(p2, p3), w4 = leg(p3, p4), w5l = leg(p4, p5);
      if (w1 <= 0 || w3 <= 0) continue;
      if (w2 > w1 * 0.95) continue;
      if (w3 < Math.max(w1, w2) * 0.9) continue;
      if (w4 > w3 * 0.75) continue;
      if (up ? (p4.price <= p1.price && w4 > w1 * 0.6) : (p4.price >= p1.price && w4 > w1 * 0.6)) continue;
      if (w5l < w3 * 0.25) continue;
      var inv = false;
      for (var je = p5.i + 1; je < n; je++) { if (up ? c[je][4] < p4.price : c[je][4] > p4.price) { inv = true; break; } }
      if (inv) continue;
      push({ kind: 'impulse', up: up, lastIdx: p5.i, pts: [p0, p1, p2, p3, p4, p5] });
    }
    // Correction A-B-C
    if (showCorr) for (var wc = sw.length - 4; wc >= Math.max(0, sw.length - 12); wc--) {
      var a0 = sw[wc], a1 = sw[wc + 1], a2 = sw[wc + 2], a3 = sw[wc + 3];
      if (!a3 || a3.i < recency) continue;
      var lA = leg(a0, a1), lB = leg(a1, a2), lC = leg(a2, a3);
      if (lA <= 0 || lB <= 0 || lC <= 0) continue;
      var rB = lB / lA, rC = lC / lA;
      if (rB < 0.2 || rB > 0.82) continue;
      if (rC < 0.72 || rC > 1.75) continue;
      push({ kind: 'abc', up: a1.price > a0.price, lastIdx: a3.i, pts: [a0, a1, a2, a3] });
    }
    // Double Combo W-X-Y
    if (showCombo) for (var ww = sw.length - 6; ww >= Math.max(0, sw.length - 9); ww--) {
      var m0 = sw[ww], m1 = sw[ww + 1], m2 = sw[ww + 2], m3 = sw[ww + 3], m4 = sw[ww + 4], m5 = sw[ww + 5];
      if (!m5 || m5.i < recency) continue;
      var lW = leg(m0, m1), lX = leg(m1, m2), lY = leg(m2, m3);
      if (lW <= 0 || lX <= 0 || lY <= 0) continue;
      if ((m1.price - m0.price) * (m3.price - m2.price) <= 0) continue;
      var rX = lX / lW, rY = lY / lW;
      if (rX < 0.23 || rX > 0.82) continue;
      if (rY < 0.55 || rY > 1.72) continue;
      if ((m1.price - m0.price) * (m5.price - m4.price) <= 0) continue;
      push({ kind: 'wxy', up: m3.price > m2.price, lastIdx: m5.i, pts: [m0, m1, m2, m3, m4, m5] });
    }
    res.sort(function (a, b) { return b.lastIdx - a.lastIdx; });
    return res;
  }
  function syncAutoElliottDrawings() {
    var D = window.TNDraw;
    if (!D || !D.drawState) return;
    // buang gambar auto elliott lama
    var before = D.drawState.drawings.length;
    D.drawState.drawings = D.drawState.drawings.filter(function (d) { return !d.autoEw; });
    var removed = before !== D.drawState.drawings.length;
    var insts = activeIndicators.filter(function (x) { return x.native === 'auto_elliott' && !x.hidden; });
    if (!insts.length) { if (removed) { D.requestDraw(); if (window.TNSettings && TNSettings.refreshObjectTree) TNSettings.refreshObjectTree(); } return; }
    var sym = D.currentSymbol ? D.currentSymbol() : (TN.state.symbol || 'XAUUSD_LOCAL');
    var tf = TN.state.tf;
    var candles = TN.getActiveCandles();
    var added = 0;
    insts.forEach(function (inst) {
      var inp = inst.inputs || {};
      var maxP = Math.max(1, Math.min(8, parseInt(inp.maxPatterns, 10) || 3));
      var found = [];
      ewDetect(candles, inp).forEach(function (f) {
        if (found.length >= maxP) return;
        // hindari pola yang saling tumpang tindih (titik akhir berdekatan)
        if (found.some(function (g) { return Math.abs(g.lastIdx - f.lastIdx) < 10; })) return;
        found.push(f);
      });
      found.forEach(function (f, idx) {
        var type = f.kind === 'impulse' ? 'elliott_5' : (f.kind === 'abc' ? 'elliott_abc' : 'elliott_wxy');
        var cfg = {};
        try { cfg = D.makeDefaultCfg ? JSON.parse(JSON.stringify(D.makeDefaultCfg(type))) : {}; } catch (e) { cfg = {}; }
        cfg.color = f.up ? '#26a69a' : '#ef5350';
        cfg.width = 2;
        cfg.fillColor = cfg.color;
        cfg.fillOpacity = 0.08;
        D.drawState.drawings.push({
          id: 'autoew_' + inst.uid + '_' + idx + '_' + f.lastIdx,
          autoEw: true,
          symbol: sym,
          visTFs: [tf],
          type: type,
          points: f.pts.map(function (q) { return { t: q.t, price: q.price }; }),
          cfg: cfg
        });
        added++;
      });
    });
    if (added || removed) {
      D.requestDraw();
      if (window.TNSettings && TNSettings.refreshObjectTree) TNSettings.refreshObjectTree();
    }
  }

  // ==================== RECOMPUTE & RENDER ALL ACTIVE INDICATORS ====================
  let lastComputedLayers = [];

  let __recomputeSeq = 0;
  async function recompute() {
    const __mySeq = ++__recomputeSeq;
    const candles = TN.getActiveCandles();
    try { const _c = candles || []; __lastPineSig = String(TN.state.symbol || '') + '|' + String(TN.state.tf || '') + '|' + (_c.length ? _c[0][0] + ':' + _c[_c.length - 1][0] : '0') + '|' + activeIndicators.length + '|' + TN.state.isLight; } catch (e) {}
    const layers = [];
    const chipSummaries = [];

    for (let i = 0; i < activeIndicators.length; i++) {
      const inst = activeIndicators[i];
      if (inst.hidden) {
        chipSummaries.push({ inst, vals: [] });
        continue;
      }
      try {
        let res;
        if (inst.native === 'smc_fvg') {
          res = evalNativeSmcFvg(candles, inst.inputs || {});
        } else if (inst.native === 'vpvr') {
          res = evalNativeVpvr(candles, inst.inputs || {});
        } else if (inst.native === 'svp') {
          res = evalNativeSvp(candles, inst.inputs || {});
        } else if (inst.native === 'footprint') {
          res = evalNativeFootprint(candles, inst.inputs || {});
        } else if (inst.native === 'cvd') {
          res = evalNativeCvd(candles, inst.inputs || {});
        } else if (inst.native === 'smc_struct') {
          res = evalNativeSmcStruct(candles, inst.inputs || {});
        } else if (inst.native === 'smc_ob') {
          res = evalNativeSmcOb(candles, inst.inputs || {});
        } else if (inst.native === 'smc_liq') {
          res = evalNativeSmcLiq(candles, inst.inputs || {});
        } else if (inst.native === 'smc_sess') {
          res = evalNativeSmcSess(candles, inst.inputs || {});
        } else if (inst.native === 'smc_suite') {
          res = evalNativeSmcSuite(candles, inst.inputs || {});
        } else if (inst.native === 'auto_elliott') {
          res = { title: 'Auto Elliott Wave', overlay: true, plots: [], boxes: [], shapes: [], hlines: [], _autoElliott: inst, _candles: candles };
        } else {
          res = await evaluatePineScript(inst.code, candles, inst.inputs || {});
          if (__mySeq !== __recomputeSeq) return;
        }
        res.id = inst.uid;
        // ==== Style / Graphic overrides dari dialog pengaturan ala TradingView ====
        try {
          inst._res = res;
          if (res.plots && res.plots.length) {
            for (let pi = 0; pi < res.plots.length; pi++) {
              const ps = inst.plotStyle && inst.plotStyle[pi];
              if (!ps) continue;
              if (ps.visible === false) { res.plots[pi].values = res.plots[pi].values.map(function () { return null; }); }
              else {
                if (ps.color) res.plots[pi].color = ps.color;
                if (ps.width) res.plots[pi].lineWidth = Number(ps.width);
                if (ps.style) res.plots[pi].style = ps.style;
              }
            }
          }
          const g = inst.gfx || {};
          if (g.boxes === false) res.boxes = [];
          if (g.tables === false) res.tables = [];
          if (g.labels === false) res._labels = [];
          if (g.lines === false) res._lines = [];
        } catch (e) {}
        layers.push(res);

        // Extract latest plot values for on-chart legend chip
        const vals = [];
        for (let pi = 0; pi < (res.plots || []).length; pi++) {
          const pl = res.plots[pi];
          for (let k = pl.values.length - 1; k >= 0; k--) {
            if (pl.values[k] != null && isFinite(pl.values[k])) {
              const vc = (pl.colors && pl.colors[k]) || pl.color || '#31c7e8';
              vals.push({ val: pl.values[k], color: vc });
              break;
            }
          }
        }
        chipSummaries.push({ inst, title: res.title, overlay: res.overlay, vals });
      } catch (err) {
        chipSummaries.push({ inst, err: err.message, vals: [] });
      }
    }

    if (__mySeq !== __recomputeSeq) return;
    applyComputed(layers, chipSummaries);
  }

  function applyComputed(layers, chipSummaries) {
    lastComputedLayers = layers;
    try {
      const __pd = { labels: [], lines: [] };
      layers.forEach(function (l) {
        if (l && l._labels && l._labels.length) __pd.labels = __pd.labels.concat(l._labels);
        if (l && l._lines && l._lines.length) __pd.lines = __pd.lines.concat(l._lines);
      });
      window.__pineDrawings = __pd;
    } catch (e) {}
    if (TN.chart && TN.chart.setIndicatorLayers) {
      TN.chart.setIndicatorLayers(layers);
    }
    // Auto Elliott Wave → sinkronkan gambar Elliott di chart (pakai tools Elliott yang sudah ada)
    try { syncAutoElliottDrawings(); } catch (e) {}
    lastChipSummaries = chipSummaries;
    renderLegendChips(chipSummaries);
    try { renderPineTables(lastComputedLayers); } catch (e) {}
    if (window.TNDraw && window.TNDraw.requestDraw) window.TNDraw.requestDraw();
  }

  // Rebuild tampilan dari hasil komputasi terakhir (instan) — dipakai untuk toggle mata tampil/sembunyi
  function rebuildFromCache() {
    const layers = [], sums = [];
    activeIndicators.forEach(function (inst) {
      if (inst.hidden || !inst._res) { sums.push({ inst, vals: [] }); return; }
      const res = inst._res; layers.push(res);
      const vals = [];
      for (let pi = 0; pi < (res.plots || []).length; pi++) {
        const pl = res.plots[pi];
        for (let k = pl.values.length - 1; k >= 0; k--) {
          if (pl.values[k] != null && isFinite(pl.values[k])) { vals.push({ val: pl.values[k], color: (pl.colors && pl.colors[k]) || pl.color || '#31c7e8' }); break; }
        }
      }
      sums.push({ inst, title: res.title, overlay: res.overlay, vals });
    });
    applyComputed(layers, sums);
  }

  // Dipanggil dari renderSeries: hanya recompute Pine kalau data/TF/simbol benar-benar berubah (bukan tiap pan/zoom)
  let __lastPineSig = '';
  function recomputeIfNeeded() {
    const cur = TN.getActiveCandles ? TN.getActiveCandles() : [];
    const sig = String(TN.state.symbol || '') + '|' + String(TN.state.tf || '') + '|' + (cur.length ? cur[0][0] + ':' + cur[cur.length - 1][0] : '0') + '|' + activeIndicators.length + '|' + TN.state.isLight;
    if (sig === __lastPineSig) return;
    __lastPineSig = sig;
    recompute();
  }

  // Render table.* Pine Script sebagai panel HTML di atas chart (statistik ala TradingView)
  function renderPineTables(layers) {
    const stage = document.getElementById('chartStage') || document.querySelector('.chart-stage');
    if (!stage) return;
    let ov = document.getElementById('pineTablesOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'pineTablesOv'; stage.appendChild(ov); }
    ov.innerHTML = '';
    function col(v) {
      if (v == null || v === '') return '';
      let c = String(v).trim();
      if (c === 'chart.fg_color' || c === 'color.black' && false) return document.body.classList.contains('light') ? '#131722' : '#d1d4dc';
      if (c === 'chart.bg_color') return 'transparent';
      if (PINE_COLORS[c.toLowerCase()]) c = PINE_COLORS[c.toLowerCase()];
      return colorToRgba(c, 0) || c;
    }
    (layers || []).forEach(function (L) {
      (L.tables || []).forEach(function (t, ti) {
        const el = document.createElement('div');
        el.className = 'pine-table pt-' + (t.position || 'top_right');
        const o0 = t.opts || {};
        if (o0.bgcolor) el.style.background = col(o0.bgcolor);
        if (o0.border_color) el.style.borderColor = col(o0.border_color);
        el.style.setProperty('--pt-cols', String(Math.max(1, t.cols || 1)));
        const merges = Array.isArray(t.merges) ? t.merges : [];
        for (let r = 0; r < t.rows; r++) {
          const tr = document.createElement('div'); tr.className = 'pt-row';
          for (let c = 0; c < t.cols; c++) {
            // cari merge horizontal yang dimulai di sel ini
            let spanC = 1;
            for (let mi = 0; mi < merges.length; mi++) {
              const mg = merges[mi];
              const mc1 = Array.isArray(mg) ? mg[0] : mg.startCol, mr1 = Array.isArray(mg) ? mg[1] : mg.startRow;
              const mc2 = Array.isArray(mg) ? mg[2] : mg.endCol, mr2 = Array.isArray(mg) ? mg[3] : mg.endRow;
              if (Number(mr1) === r && Number(mc1) === c) spanC = Math.max(1, Number(mc2) - Number(mc1) + 1);
              if (Number(mr1) === r && Number(mc1) < c && Number(mc2) >= c) spanC = 0; // sel tertutup merge
            }
            if (spanC === 0) continue;
            const cell = (t.cells[c + ',' + r]) || { text: '', o: {} };
            const td = document.createElement('div'); td.className = 'pt-cell';
            if (spanC > 1) td.style.gridColumn = 'span ' + spanC;
            const co = cell.o || {};
            if (co.text_color) td.style.color = col(co.text_color);
            if (co.bgcolor) td.style.background = col(co.bgcolor);
            if (co.text_size) { const __SZ = { tiny: '10px', small: '11px', normal: '12px', large: '14px', huge: '16px', auto: '11px' }; td.style.fontSize = (typeof co.text_size === 'number') ? co.text_size + 'px' : (__SZ[String(co.text_size).toLowerCase()] || co.text_size); }
            td.style.textAlign = co.text_halign ? String(co.text_halign).replace('text.align_', '') : 'center';
            td.textContent = cell.text;
            tr.appendChild(td);
          }
          el.appendChild(tr);
        }
        ov.appendChild(el);
      });
    });
    if (!ov.children.length) ov.style.display = 'none'; else ov.style.display = 'block';
  }

  const IND_COLLAPSE_KEY = 'tradenata_ind_list_collapsed_v1';
  let indListCollapsed = false;
  let lastChipSummaries = [];
  try { indListCollapsed = localStorage.getItem(IND_COLLAPSE_KEY) === '1'; } catch (e) {}
  const EYE_OPEN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  function indParamsText(inst) {
    try {
      const metas = inst.inputsMeta || []; const inp = inst.inputs || {};
      const arr = [];
      for (let k = 0; k < metas.length && arr.length < 8; k++) {
        const m = metas[k]; const v = inp[m.key] !== undefined ? inp[m.key] : m.defaultVal;
        if (m.type === 'bool') { if (v === true) arr.push(m.label || m.key); continue; }
        if (m.type === 'color') continue;
        if (m.type === 'enum' || m.type === 'string' || m.type === 'timeframe') { arr.push(String(v)); continue; }
        if (typeof v === 'number') arr.push(String(Math.round(v * 1e6) / 1e6));
      }
      return arr.join(' ');
    } catch (e) { return ''; }
  }
  function renderLegendChips(summaries) {
    if (!legendStack) return;
    const volOn = !!(TN.state && TN.state.showVol);
    const total = summaries.length;
    if (!total && !volOn) { legendStack.innerHTML = ''; return; }
    // tombol collapse ala TradingView: chevron + jumlah indikator (⌄ 9)
    const headHtml = `<div class="tv-ind-head"><button class="tv-ind-collapse" id="tvIndCollapseBtn" title="${indListCollapsed ? 'Tampilkan daftar indikator' : 'Sembunyikan daftar indikator'}"><span class="tv-chev${indListCollapsed ? ' collapsed' : ''}">⌄</span><span class="tv-ind-count">${total}</span></button></div>`;
    const rows = summaries.map(({ inst, title, vals, err }) => {
      const hidden = !!inst.hidden;
      const name = title || inst.name || 'Indikator';
      const params = indParamsText(inst);
      const valHtml = err ? `<span style="color:#fb7185">Err: ${err.slice(0, 30)}</span>`
        : (inst.outStatus === false ? [] : vals).slice(0, 4).map(v => `<span style="color:${v.color}">${TN.fmtPrice ? TN.fmtPrice(v.val) : v.val.toFixed(2)}</span>`).join(' ');
      const hasInputs = (inst.inputsMeta && inst.inputsMeta.length > 0);
      return `<div class="tv-ind-row${hidden ? ' is-hidden' : ''}" data-uid="${inst.uid}">
        <span class="tv-ind-name">${name}</span>
        <span class="tv-ind-vals">${valHtml}</span>
        <span class="tv-ind-params">${params}</span>
        <span class="tv-ind-acts">
          ${hasInputs ? `<button class="tv-ind-ico" data-act="cfg" title="Pengaturan">⚙</button>` : ''}
          ${!inst.native ? `<button class="tv-ind-ico" data-act="code" title="Pine Editor">{}</button>` : ''}
          <button class="tv-ind-ico tv-ind-eye" data-act="eye" title="${hidden ? 'Tampilkan di chart' : 'Sembunyikan dari chart'}">${hidden ? EYE_OFF : EYE_OPEN}</button>
          <button class="tv-ind-ico tv-ind-del" data-act="del" title="Hapus indikator">🗑</button>
        </span>
      </div>`;
    }).join('');
    const volRow = volOn ? `<div class="tv-ind-row tv-ind-volrow" data-vol="1"><span class="tv-ind-name">Volume</span><span class="tv-ind-vals"></span><span class="tv-ind-params"></span><span class="tv-ind-acts"><button class="tv-ind-ico" data-volact="eye" title="Sembunyikan Volume">${EYE_OPEN}</button></span></div>` : '';
    legendStack.innerHTML = headHtml + (indListCollapsed ? '' : `<div class="tv-ind-body">${rows}${volRow}</div>`);

    const cb = document.getElementById('tvIndCollapseBtn');
    if (cb) cb.addEventListener('click', function (e) {
      e.stopPropagation();
      indListCollapsed = !indListCollapsed;
      try { localStorage.setItem(IND_COLLAPSE_KEY, indListCollapsed ? '1' : '0'); } catch (err) {}
      renderLegendChips(lastChipSummaries || []);
    });
    legendStack.querySelectorAll('[data-volact]').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); const b = document.getElementById('btnVol'); if (b) b.click(); }));
    if (window.TNSettings && window.TNSettings.refreshObjectTree) window.TNSettings.refreshObjectTree();
    legendStack.querySelectorAll('.tv-ind-row[data-uid]').forEach(row => {
      const uid = row.dataset.uid;
      row.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.dataset.act;
        const idx = activeIndicators.findIndex(x => x.uid === uid);
        if (idx < 0) return;
        if (act === 'eye') {
          activeIndicators[idx].hidden = !activeIndicators[idx].hidden;
          saveState();
          const allCached = activeIndicators.every(function (x) { return x.hidden || x._res; });
          if (allCached) rebuildFromCache(); else recompute();
        } else if (act === 'del') {
          activeIndicators.splice(idx, 1);
          saveState(); recompute();
        } else if (act === 'cfg') {
          openInputsModal(activeIndicators[idx]);
        } else if (act === 'code') {
          loadIntoPineEditor(activeIndicators[idx].name, activeIndicators[idx].code, activeIndicators[idx].uid);
          setPineDockOpen(true);
        }
      }));
    });
  }

  // ==================== ADD INDICATOR TO CHART ====================
  function addIndicatorInstance({ name, code, native, inputsMeta, inputs }) {
    const parsed = native ? { title: name, inputs: inputsMeta || [] } : parsePineHeaderAndInputs(code);
    const defaults = {};
    (parsed.inputs || []).forEach(inp => { defaults[inp.key] = inp.defaultVal; });
    // kalau indikator dengan nama/native sama sudah ada → perbarui, jangan bikin pane dobel
    const _ttl = String(name || parsed.title || '').trim().toLowerCase();
    const _dup = activeIndicators.find(function (x) {
      if (native) return x.native === native || String(x.name || '').trim().toLowerCase() === _ttl;
      return !x.native && String(x.name || '').trim().toLowerCase() === _ttl;
    });
    if (_dup) {
      if (code) _dup.code = code;
      if (parsed.inputs && parsed.inputs.length) {
        _dup.inputsMeta = parsed.inputs;
        _dup.inputs = Object.assign({}, defaults, _dup.inputs || {}, inputs || {});
      }
      saveState(); recompute();
      return _dup;
    }
    const inst = {
      uid: 'ind_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: name || parsed.title,
      code: code || '',
      native: native || null,
      inputsMeta: parsed.inputs || [],
      inputs: Object.assign(defaults, inputs || {}),
      hidden: false
    };
    activeIndicators.push(inst);
    saveState();
    recompute();
    return inst;
  }

  // ==================== INDICATORS LIBRARY MODAL LOGIC ====================
  let libCat = 'all', libQuery = '';

  function renderLibList() {
    const listEl = document.getElementById('indLibList');
    document.getElementById('cntAll').textContent = String(BUILTIN_INDICATORS.length + myScripts.length);
    document.getElementById('cntMy').textContent = String(myScripts.length);

    let items = [];
    if (libCat === 'my') {
      items = myScripts.map(s => ({ ...s, cat: 'my', isCustom: true }));
    } else if (libCat === 'all') {
      items = [
        ...myScripts.map(s => ({ ...s, cat: 'my', isCustom: true })),
        ...BUILTIN_INDICATORS
      ];
    } else {
      items = BUILTIN_INDICATORS.filter(x => x.cat === libCat);
    }

    const q = libQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(it =>
        (it.name && it.name.toLowerCase().includes(q)) ||
        (it.desc && it.desc.toLowerCase().includes(q))
      );
    }

    if (!items.length) {
      listEl.innerHTML = `<div style="padding:36px 12px;text-align:center;color:var(--text-muted);font-size:14.5px">
        ${libCat === 'my' ? 'Belum ada Pine Script tersimpan. Klik <strong>+ Tulis Pine Script</strong> di atas!' : 'Indikator tidak ditemukan.'}
      </div>`;
      return;
    }

    listEl.innerHTML = items.map((it, idx) => `
      <div class="ind-lib-row" data-lib-idx="${idx}">
        <div style="min-width:0">
          <div class="ind-lib-name">
            <span>${it.name}</span>
            <span class="ind-lib-tag ${it.isCustom ? 'pine' : (it.cat === 'orderflow' ? 'osc' : (it.overlay === false ? 'osc' : ''))}" ${it.cat === 'orderflow' ? 'style="background:rgba(245,158,11,0.16);color:#fbbf24"' : ''}>${it.isCustom ? 'MY PINE' : (it.cat === 'orderflow' ? 'ORDERFLOW' : (it.overlay === false ? 'PANE BAWAH' : 'OVERLAY'))}</span>
          </div>
          <div class="ind-lib-desc">${it.desc || 'Custom Pine Script tersimpan di browser'}</div>
        </div>
        <div class="ind-lib-btns">
          ${!it.native ? `<button class="ind-code-btn" data-view-code="${idx}" title="Buka &amp; Edit Kode di Pine Editor">{}</button>` : ''}
          ${it.isCustom ? `<button class="ind-code-btn" data-del-script="${it.id}" style="color:#fb7185" title="Hapus Script">✕</button>` : ''}
          <button class="pill-btn active" data-add-ind="${idx}" style="padding:5px 11px">+ Pasang</button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('.ind-lib-row').forEach(row => {
      const item = items[Number(row.dataset.libIdx)];
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-view-code]') || e.target.closest('[data-del-script]')) return;
        addIndicatorInstance({ name: item.name, code: item.pine || item.code, native: item.native, inputsMeta: item.inputsMeta });
        closeLibModal();
      });
    });

    listEl.querySelectorAll('[data-view-code]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = items[Number(btn.dataset.viewCode)];
        loadIntoPineEditor(item.name, item.pine || item.code, null);
        closeLibModal();
        setPineDockOpen(true);
      });
    });

    listEl.querySelectorAll('[data-del-script]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.delScript;
        myScripts = myScripts.filter(s => s.id !== id);
        saveState();
        renderLibList();
      });
    });
  }

  function openLibModal() {
    document.querySelectorAll('.tb-popover.open').forEach(p => p.classList.remove('open'));
    libBg.classList.add('open');
    renderLibList();
    setTimeout(() => document.getElementById('indSearchInput').focus(), 20);
  }
  function closeLibModal() { libBg.classList.remove('open'); }

  document.getElementById('indLibCloseBtn').addEventListener('click', closeLibModal);
  libBg.addEventListener('click', (e) => { if (e.target === libBg) closeLibModal(); });
  document.getElementById('indSearchInput').addEventListener('input', (e) => { libQuery = e.target.value; renderLibList(); });
  document.getElementById('indLibTabs').querySelectorAll('[data-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      libCat = btn.dataset.cat;
      document.getElementById('indLibTabs').querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('active', b === btn));
      renderLibList();
    });
  });
  document.getElementById('indOpenPineBtn').addEventListener('click', () => {
    closeLibModal();
    setPineDockOpen(true);
  });
  document.getElementById('indLegacyMaBtn').addEventListener('click', () => {
    closeLibModal();
    const g = document.getElementById('btnIndSettings');
    if (g) g.click();
  });

  // Wire topbar "Indikator" button directly to the new TradingView Indicators Library Modal!
  const indPopBtn = document.getElementById('indPopBtn');
  if (indPopBtn) {
    const cloneBtn = indPopBtn.cloneNode(true);
    indPopBtn.parentNode.replaceChild(cloneBtn, indPopBtn);
    cloneBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openLibModal();
    });
  }

  // ==================== INPUTS / STYLE SETTINGS MODAL (ala TradingView) ====================
  let editingInst = null, cfgTab = 'inputs', cfgDraft = null;
  const cfgBody = () => document.getElementById('indCfgBody');
  function tvRow(label, ctrl, hint) {
    const row = document.createElement('div'); row.className = 'tv-row';
    const lbl = document.createElement('label'); lbl.className = 'tv-row-lbl'; lbl.textContent = label;
    const wrap = document.createElement('div'); wrap.className = 'tv-row-ctrl';
    if (Array.isArray(ctrl)) ctrl.forEach(c => wrap.appendChild(c)); else if (ctrl) wrap.appendChild(ctrl);
    row.append(lbl, wrap);
    if (hint) row.title = hint;
    return row;
  }
  function tvSection(text) {
    const d = document.createElement('div'); d.className = 'tv-sec'; d.textContent = text; return d;
  }
  function tvCheck(checked, onChange) {
    const box = document.createElement('span'); box.className = 'tv-check' + (checked ? ' on' : '');
    box.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    box.addEventListener('click', function () { box.classList.toggle('on'); onChange(box.classList.contains('on')); });
    return box;
  }
  function renderCfgTab() {
    const body = cfgBody(); body.innerHTML = '';
    if (!editingInst || !cfgDraft) return;
    const inst = editingInst;
    if (cfgTab === 'inputs') {
      const metas = inst.inputsMeta || [];
      if (!metas.length) { body.innerHTML = '<div class="tv-note">Indikator ini tidak memiliki parameter input.</div>'; return; }
      function makeCtrl(m) {
        const cur = cfgDraft.inputs[m.key] !== undefined ? cfgDraft.inputs[m.key] : m.defaultVal;
        if (m.type === 'bool') return tvCheck(Boolean(cur), v => { cfgDraft.inputs[m.key] = v; });
        if (m.type === 'color') {
          const c = document.createElement('input'); c.type = 'color'; c.className = 'tv-color';
          c.value = String(cur).startsWith('#') ? String(cur).slice(0, 7) : (PINE_COLORS[String(cur).toLowerCase()] || '#31c7e8');
          c.addEventListener('input', () => { const a = (String(cur).length === 9) ? String(cur).slice(7, 9) : ''; cfgDraft.inputs[m.key] = c.value + a; });
          return c;
        }
        if (m.type === 'enum' && m.options && m.options.length) {
          const sel = document.createElement('select'); sel.className = 'tv-input tv-sel';
          m.options.forEach(op => { const o = document.createElement('option'); o.value = op; o.textContent = op; if (String(cur) === String(op)) o.selected = true; sel.appendChild(o); });
          sel.addEventListener('change', () => { cfgDraft.inputs[m.key] = sel.value; });
          return sel;
        }
        if (m.type === 'source') {
          const sel = document.createElement('select'); sel.className = 'tv-input tv-sel';
          ['close','open','high','low','hl2','hlc3','ohlc4','volume'].forEach(op => { const o = document.createElement('option'); o.value = op; o.textContent = op.toUpperCase(); if (cur === op) o.selected = true; sel.appendChild(o); });
          sel.addEventListener('change', () => { cfgDraft.inputs[m.key] = sel.value; });
          return sel;
        }
        if (m.type === 'string' || m.type === 'timeframe' || m.type === 'symbol' || m.type === 'session') {
          const inp = document.createElement('input'); inp.type = 'text'; inp.className = 'tv-input tv-txt'; inp.value = cur === undefined || cur === null ? '' : String(cur);
          inp.addEventListener('input', () => { cfgDraft.inputs[m.key] = inp.value; });
          return inp;
        }
        const inp = document.createElement('input'); inp.type = 'number'; inp.className = 'tv-input tv-num';
        inp.step = m.type === 'float' ? '0.1' : '1'; inp.value = cur === undefined || cur === null ? '' : String(cur);
        inp.addEventListener('input', () => { cfgDraft.inputs[m.key] = Number(inp.value); });
        return inp;
      }
      let lastGroup = '__none__';
      for (let mi = 0; mi < metas.length; mi++) {
        const m = metas[mi];
        // header grup (mis. "Zona", "Deteksi", "Liquidity") seperti tab Inputs TradingView
        if (m.group && m.group !== lastGroup) {
          lastGroup = m.group;
          const gh = document.createElement('div'); gh.className = 'tv-group';
          gh.innerHTML = '<span class="tv-group-caret">▾</span>' + String(m.group);
          body.appendChild(gh);
        }
        // input inline: beberapa kontrol sejajar dalam satu baris (mis. Demand / Supply / Base)
        if (m.inline) {
          const wrap = document.createElement('div'); wrap.className = 'tv-row tv-inline-row';
          const lblBox = document.createElement('div'); lblBox.className = 'tv-inline-lbl';
          lblBox.textContent = (m.group || '') ; wrap.appendChild(lblBox);
          const ctrlBox = document.createElement('div'); ctrlBox.className = 'tv-inline-ctrls';
          while (mi < metas.length && metas[mi].inline === m.inline) {
            const mm = metas[mi];
            const item = document.createElement('div'); item.className = 'tv-inline-item'; item.title = mm.tooltip || mm.label || mm.key;
            const cap = document.createElement('span'); cap.className = 'tv-inline-cap'; cap.textContent = mm.label || mm.key;
            item.append(cap, makeCtrl(mm));
            ctrlBox.appendChild(item);
            mi++;
          }
          mi--;
          wrap.appendChild(ctrlBox);
          body.appendChild(wrap);
          continue;
        }
        const row = tvRow(m.label || m.key, makeCtrl(m), m.tooltip || '');
        body.appendChild(row);
      }
      return;
    }
    if (cfgTab === 'props') {
      const code = inst.code || '';
      function grab(re) { const m = code.match(re); return m ? m[1] : ''; }
      const title = grab(/indicator\s*\(\s*["']([^"']+)["']/) || grab(/strategy\s*\(\s*["']([^"']+)["']/) || inst.name;
      const shortt = grab(/shorttitle\s*=\s*["']([^"']+)["']/);
      const overlay = /overlay\s*=\s*true/.test(code);
      const rows = [
        ['Judul', title || '-'], ['Short title', shortt || '-'],
        ['Overlay di chart', overlay ? 'Ya' : 'Tidak (sub-pane)'],
        ['Precision', 'Default'], ['Skala', 'Sesuai harga chart'],
        ['Max boxes / lines / labels', (grab(/max_boxes_count\s*=\s*(\d+)/) || '-') + ' / ' + (grab(/max_lines_count\s*=\s*(\d+)/) || '-') + ' / ' + (grab(/max_labels_count\s*=\s*(\d+)/) || '-')],
        ['Status', inst.hidden ? 'Disembunyikan' : 'Aktif di chart'],
      ];
      rows.forEach(r => { const v = document.createElement('div'); v.className = 'tv-val'; v.textContent = r[1]; body.appendChild(tvRow(r[0], v)); });
      return;
    }
    if (cfgTab === 'style') {
      const plots = (inst._res && inst._res.plots) || [];
      if (plots.length) {
        body.appendChild(tvSection('PLOTS'));
        plots.forEach((pl, idx) => {
          const ps = cfgDraft.plotStyle[idx] || {};
          const vis = ps.visible !== false;
          const ctrl = [];
          const cb = tvCheck(vis, v => { cfgDraft.plotStyle[idx] = Object.assign({}, cfgDraft.plotStyle[idx], { visible: v }); });
          ctrl.push(cb);
          const col = document.createElement('input'); col.type = 'color'; col.className = 'tv-color';
          col.value = ps.color || (pl.color && String(pl.color).startsWith('#') ? pl.color : '#2962ff');
          col.addEventListener('input', () => { cfgDraft.plotStyle[idx] = Object.assign({}, cfgDraft.plotStyle[idx], { color: col.value }); });
          ctrl.push(col);
          const wd = document.createElement('select'); wd.className = 'tv-input tv-w';
          [1,2,3,4].forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n + 'px'; if (Number(ps.width || pl.lineWidth || 1) === n) o.selected = true; wd.appendChild(o); });
          wd.addEventListener('change', () => { cfgDraft.plotStyle[idx] = Object.assign({}, cfgDraft.plotStyle[idx], { width: Number(wd.value) }); });
          ctrl.push(wd);
          const stl = document.createElement('select'); stl.className = 'tv-input tv-w2';
          [['solid','Solid'],['dashed','Dashed'],['dotted','Dotted']].forEach(o2 => { const o = document.createElement('option'); o.value = o2[0]; o.textContent = o2[1]; if (String(ps.style || '').indexOf(o2[0]) >= 0) o.selected = true; stl.appendChild(o); });
          stl.addEventListener('change', () => { cfgDraft.plotStyle[idx] = Object.assign({}, cfgDraft.plotStyle[idx], { style: stl.value }); });
          ctrl.push(stl);
          body.appendChild(tvRow(pl.title || ('Plot ' + (idx + 1)), ctrl));
        });
      } else {
        body.appendChild(tvSection('PLOTS'));
        const n = document.createElement('div'); n.className = 'tv-note'; n.textContent = 'Script ini tidak punya plot garis (hanya menggambar box/label/table).'; body.appendChild(n);
      }
      body.appendChild(tvSection('GRAPHIC OBJECTS'));
      [['boxes', 'Boxes'], ['tables', 'Tables'], ['lines', 'Trades on chart'], ['labels', 'Signal labels']].forEach(g => {
        const cb = tvCheck(cfgDraft.gfx[g[0]] !== false, v => { cfgDraft.gfx[g[0]] = v; });
        body.appendChild(tvRow(g[1], cb));
      });
      body.appendChild(tvSection('OUTPUT VALUES'));
      body.appendChild(tvRow('Labels on price scale', tvCheck(true, function () {})));
      body.appendChild(tvRow('Values in status line', tvCheck(cfgDraft.outStatus !== false, v => { cfgDraft.outStatus = v; })));
      body.appendChild(tvSection('INPUT VALUES'));
      body.appendChild(tvRow('Inputs in status line', tvCheck(true, function () {})));
      return;
    }
    const n = document.createElement('div'); n.className = 'tv-note';
    n.textContent = 'Indikator ini terlihat di semua timeframe dan semua simbol pada chart ini.';
    body.appendChild(n);
  }
  function openInputsModal(inst) {
    editingInst = inst; cfgTab = 'inputs';
    cfgDraft = {
      inputs: Object.assign({}, inst.inputs || {}),
      plotStyle: JSON.parse(JSON.stringify(inst.plotStyle || {})),
      gfx: Object.assign({ boxes: true, tables: true, labels: true, lines: true }, inst.gfx || {}),
      outStatus: inst.outStatus !== false
    };
    document.getElementById('indCfgTitle').textContent = inst.name || 'Pengaturan Indikator';
    document.querySelectorAll('#indCfgTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === cfgTab));
    renderCfgTab();
    cfgBg.classList.add('open');
  }
  function closeInputsModal() { cfgBg.classList.remove('open'); editingInst = null; cfgDraft = null; }
  document.getElementById('indCfgCloseBtn').addEventListener('click', closeInputsModal);
  document.getElementById('indCfgCancelBtn').addEventListener('click', closeInputsModal);
  cfgBg.addEventListener('click', (e) => { if (e.target === cfgBg) closeInputsModal(); });
  document.querySelectorAll('#indCfgTabs button').forEach(b => b.addEventListener('click', () => {
    cfgTab = b.dataset.tab;
    document.querySelectorAll('#indCfgTabs button').forEach(x => x.classList.toggle('on', x === b));
    renderCfgTab();
  }));
  document.getElementById('indCfgDefaults').addEventListener('click', () => {
    if (!editingInst) return;
    const defs = {};
    (editingInst.inputsMeta || []).forEach(m => { defs[m.key] = m.defaultVal; });
    cfgDraft.inputs = defs; cfgDraft.plotStyle = {}; cfgDraft.gfx = { boxes: true, tables: true, labels: true, lines: true }; cfgDraft.outStatus = true;
    renderCfgTab();
  });
  document.getElementById('indCfgApplyBtn').addEventListener('click', () => {
    if (!editingInst || !cfgDraft) return;
    editingInst.inputs = cfgDraft.inputs;
    editingInst.plotStyle = cfgDraft.plotStyle;
    editingInst.gfx = cfgDraft.gfx;
    editingInst.outStatus = cfgDraft.outStatus;
    saveState();
    recompute();
    closeInputsModal();
  });

  // ==================== PINE SCRIPT EDITOR DOCK LOGIC ====================
  const pineTextarea = document.getElementById('pineTextarea');
  const pineGutter = document.getElementById('pineGutter');
  const pineNameInput = document.getElementById('pineNameInput');
  const pineConsole = document.getElementById('pineConsole');
  const pineStatusTxt = document.getElementById('pineStatusTxt');
  let editingUid = null;

  const pineHighlight = document.getElementById('pineHighlight');
  const pineHighlightInner = document.getElementById('pineHighlightInner');
  const PINE_KW = new Set(['and','or','not','if','else','for','while','switch','to','by','in','var','varip','const','simple','series','int','float','bool','color','string','line','label','box','table','array','matrix','map','type','method','import','export','indicator','strategy','library','plot','plotshape','plotchar','plotcandle','plotbar','hline','fill','bgcolor','barcolor','alertcondition','alert','bgcolor','true','false','na','input','max_bars_back']);
  function escHtml(t) { return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function highlightPineLine(line) {
    let out = '', i = 0;
    const cmt = line.indexOf('//');
    const codePart = cmt >= 0 ? line.slice(0, cmt) : line;
    const cmtPart = cmt >= 0 ? line.slice(cmt) : '';
    while (i < codePart.length) {
      const ch = codePart[i];
      if (ch === '"' || ch === "'") {
        let j = i + 1;
        while (j < codePart.length && codePart[j] !== ch) { if (codePart[j] === '\\') j++; j++; }
        j = Math.min(codePart.length, j + 1);
        out += '<span class="t-s">' + escHtml(codePart.slice(i, j)) + '</span>';
        i = j; continue;
      }
      if (/[0-9]/.test(ch) && (i === 0 || !/[\w.]/.test(codePart[i-1]))) {
        let j = i; while (j < codePart.length && /[0-9._]/.test(codePart[j])) j++;
        out += '<span class="t-n">' + escHtml(codePart.slice(i, j)) + '</span>';
        i = j; continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i; while (j < codePart.length && /[\w.]/.test(codePart[j])) j++;
        const word = codePart.slice(i, j);
        const rest = codePart.slice(j);
        let cls = '';
        if (PINE_KW.has(word)) cls = 't-k';
        else if (word.indexOf('.') > 0) cls = 't-ns';
        else if (/^\s*\(/.test(rest)) cls = 't-fn';
        else if (word === 'input' || word === 'plot') cls = 't-k';
        out += cls ? '<span class="' + cls + '">' + escHtml(word) + '</span>' : escHtml(word);
        i = j; continue;
      }
      if ('+-*/%=<>?:&|'.indexOf(ch) >= 0) {
        out += '<span class="t-o">' + escHtml(ch) + '</span>'; i++; continue;
      }
      out += escHtml(ch); i++;
    }
    if (cmtPart) out += '<span class="t-c">' + escHtml(cmtPart) + '</span>';
    return out;
  }
  function syncGutter() {
    const lines = pineTextarea.value.split('\n').length;
    let s = '';
    for (let i = 1; i <= lines; i++) s += i + '\n';
    pineGutter.textContent = s;
    if (pineHighlightInner) {
      const html = pineTextarea.value.split('\n').map(highlightPineLine).join('\n') + '\n';
      pineHighlightInner.innerHTML = html;
      syncPineScroll();
    }
  }
  function syncPineScroll() {
    if (!pineHighlightInner) return;
    // geser lapisan highlight memakai transform supaya selalu presisi dgn scroll textarea
    pineHighlightInner.style.transform = 'translate(' + (-pineTextarea.scrollLeft) + 'px,' + (-pineTextarea.scrollTop) + 'px)';
  }

  function loadIntoPineEditor(name, code, uid = null) {
    pineNameInput.value = name || 'My Custom Script';
    pineTextarea.value = code || BUILTIN_INDICATORS[2].pine;
    editingUid = uid;
    syncGutter();
  }

  function setPineConsole(msg, cls = '') {
    pineConsole.className = 'pine-console' + (cls ? ' ' + cls : '');
    pineStatusTxt.textContent = msg;
  }

  function setPineDockOpen(open) {
    pineDock.classList.toggle('open', Boolean(open));
    if (pineFooterBtn) pineFooterBtn.classList.toggle('open', Boolean(open));
    document.body.classList.toggle('pine-side-open', Boolean(open));
    const __resizeNow = function () {
      try { TN.chart.applyOptions({ width: TN.container.clientWidth, height: TN.container.clientHeight }); } catch (e) {}
      try { window.dispatchEvent(new Event('resize')); } catch (e) {}
      if (window.TNDraw && window.TNDraw.requestDraw) window.TNDraw.requestDraw();
    };
    setTimeout(__resizeNow, 40);
    setTimeout(__resizeNow, 220);
  }

  async function compileAndRunEditor() {
    const code = pineTextarea.value;
    const name = pineNameInput.value.trim() || 'Custom Pine';
    try {
      const candles = TN.getActiveCandles();
      const testRes = await evaluatePineScript(code, candles, {});
      const parsedHdr = parsePineHeaderAndInputs(code);
      const curTitle = (parsedHdr.title || name || 'Custom Pine').trim();
      if (editingUid) {
        const existing = activeIndicators.find(x => x.uid === editingUid);
        const sameScript = existing && (String(existing.name || '').trim().toLowerCase() === curTitle.toLowerCase() || String(existing.name || '').trim().toLowerCase() === name.trim().toLowerCase());
        if (existing && sameScript) {
          existing.name = curTitle || name;
          existing.code = code;
          existing.inputsMeta = parsedHdr.inputs;
          saveState();
          recompute();
          setPineConsole(`✓ Berhasil diperbarui di chart (${testRes.plots.length} plot, ${testRes.shapes.length} sinyal).`, 'ok');
          return;
        }
        editingUid = null; // nama beda → ini script BARU, jangan timpa script lama
      }
      const inst = addIndicatorInstance({ name: testRes.title || name, code });
      editingUid = inst.uid;
      setPineConsole(`✓ Berhasil dipasang ke chart: "${inst.name}" (${testRes.plots.length} plot, ${testRes.shapes.length} sinyal).`, 'ok');
    } catch (err) {
      setPineConsole(`✕ Error Compile Pine Script: ${err.message}`, 'err');
    }
  }

  pineTextarea.addEventListener('input', syncGutter);
  pineTextarea.addEventListener('scroll', () => { pineGutter.scrollTop = pineTextarea.scrollTop; syncPineScroll(); });
  pineTextarea.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = pineTextarea.selectionStart, end = pineTextarea.selectionEnd;
      pineTextarea.value = pineTextarea.value.substring(0, s) + '    ' + pineTextarea.value.substring(end);
      pineTextarea.selectionStart = pineTextarea.selectionEnd = s + 4;
      syncGutter();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      compileAndRunEditor();
    }
  });

  document.getElementById('pineTplSelect').addEventListener('change', (e) => {
    const id = e.target.value;
    if (!id) return;
    const tpl = BUILTIN_INDICATORS.find(x => x.id === id);
    if (tpl) {
      loadIntoPineEditor(tpl.name, tpl.pine, null);
      setPineConsole(`Template "${tpl.name}" dimuat — klik "Add to Chart" untuk menjalankan.`, '');
    }
    e.target.value = '';
  });

  document.getElementById('pineRunBtn').addEventListener('click', compileAndRunEditor);
  document.getElementById('pineSaveBtn').addEventListener('click', () => {
    const name = pineNameInput.value.trim() || 'My Pine Script';
    const code = pineTextarea.value;
    const parsed = parsePineHeaderAndInputs(code);
    const existing = myScripts.find(s => s.name === name);
    if (existing) {
      existing.code = code;
      existing.overlay = parsed.overlay;
    } else {
      myScripts.unshift({
        id: 'scr_' + Date.now().toString(36),
        name, code, overlay: parsed.overlay,
        desc: `Custom Pine Script (${parsed.overlay ? 'Overlay' : 'Pane Bawah'})`
      });
    }
    saveState();
    setPineConsole(`✓ Tersimpan ke "My Pine Scripts": ${name}`, 'ok');
  });
  document.getElementById('pineCloseBtn').addEventListener('click', () => setPineDockOpen(false));
  if (pineFooterBtn) pineFooterBtn.addEventListener('click', () => setPineDockOpen(!pineDock.classList.contains('open')));
  (function () {
    var nb = document.getElementById('pineNewBtn');
    if (nb) nb.addEventListener('click', function () {
      loadIntoPineEditor('Script Baru', '//@version=5\nindicator("Script Baru", overlay=true)\nlength = input.int(20, title="Periode")\nplot(ta.ema(close, length), title="EMA", color=color.aqua, linewidth=1.6)', null);
      editingUid = null;
      setPineConsole('Script baru siap — tulis kode lalu klik "Add to Chart" (Ctrl+Enter).', '');
      try { pineTextarea.focus(); } catch (e) {}
    });
  })();

  // Tombol pintas di popover "Indikator" topbar
  (function () {
    var ip = document.getElementById('indPopover');
    if (!ip) return;
    if (document.getElementById('btnPineOpen')) return;
    var b = document.createElement('button');
    b.id = 'btnPineOpen'; b.className = 'pill-btn tb-pop-row';
    b.style.color = 'var(--cyan-ice)';
    b.innerHTML = '<span style="display:inline-flex;align-items:center;gap:7px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>Pine Script Editor…</span><span style="font-size:12px;opacity:.7">Tulis script</span>';
    b.addEventListener('click', function () {
      if (ip.classList.contains('open')) ip.classList.remove('open');
      setPineDockOpen(true);
    });
    ip.appendChild(b);
  })();

  // Default starter template in Pine Editor
  loadIntoPineEditor('EMA Cross + Buy/Sell', BUILTIN_INDICATORS[2].pine, null);
  // dukung ?pine=1 untuk langsung membuka editor
  try { if (new URLSearchParams(location.search).get('pine') === '1') setPineDockOpen(true); } catch (e) {}

  function recomputeLive() {
    // tick harga live TIDAK boleh menjalankan PineTS (blokir main thread 1-5 dtk → semua tools lag).
    // Indikator native ringan tetap jalan; PineTS hanya dihitung ulang saat aksi eksplisit (Add to Chart, ganti TF/simbol, ubah setting).
    const hasPine = activeIndicators.some(function (x) { return !x.hidden && !x.native; });
    if (hasPine) return;
    recompute();
  }
  window.TNPine = {
    recompute, recomputeLive, recomputeIfNeeded, rebuildFromCache, openLibModal, setPineDockOpen, addIndicatorInstance, evaluatePineScript, BUILTIN_INDICATORS,
    getActiveIndicators: () => activeIndicators.map(x => ({ uid: x.uid, name: x.name, hidden: !!x.hidden, native: x.native || null })),
    toggleIndicatorByUid: (uid) => {
      const it = activeIndicators.find(x => x.uid === uid);
      if (!it) return;
      it.hidden = !it.hidden; saveState(); recompute();
    },
    removeIndicatorByUid: (uid) => {
      const idx = activeIndicators.findIndex(x => x.uid === uid);
      if (idx < 0) return;
      activeIndicators.splice(idx, 1); saveState(); recompute();
    }
  };
  // saat tombol Volume (legacy) di-toggle, daftar legend ikut diperbarui
  const volLegacyBtn = document.getElementById('btnVol');
  if (volLegacyBtn) volLegacyBtn.addEventListener('click', () => setTimeout(recompute, 30));

  // Run initial compute if user already had saved indicators
  setTimeout(recompute, 150);
})();
