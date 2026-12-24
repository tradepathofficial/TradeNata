/* TradeNata Pine Script mini-engine (extracted dari pine-studio.js; tanpa DOM/TN) */
(function(){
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
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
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
    let overlay = false; // default Pine Script: overlay=false (oscillator → sub-pane di bawah chart)
    const indMatch = code.match(/(?:indicator|study)\s*\(([\s\S]*?)\)/);
    if (indMatch) {
      const inside = indMatch[1];
      const tM = inside.match(/["']([^"']+)["']/);
      if (tM) title = tM[1];
      const ovM = inside.match(/overlay\s*=\s*(true|false)/i);
      if (ovM) overlay = ovM[1].toLowerCase() === 'true';
    }

    const inputs = [];
    const lines = code.split(/\r?\n/);
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li].replace(/\/\/.*$/, '').trim();
      const m = ln.match(/^([a-zA-Z_]\w*)\s*=\s*input(?:\.(int|float|bool|color|source|string))?\s*\((.*)\)\s*$/);
      if (!m) continue;
      const varName = m[1];
      const kind = m[2] || 'auto';
      const argsStr = m[3];
      const titleM = argsStr.match(/title\s*=\s*["']([^"']+)["']/);
      const defM = argsStr.match(/defval\s*=\s*([^,)]+)/);
      const firstPos = argsStr.split(',')[0].trim();
      const rawDef = defM ? defM[1].trim() : firstPos;
      let val = rawDef;
      let type = kind;
      if (rawDef === 'true' || rawDef === 'false') { val = rawDef === 'true'; type = 'bool'; }
      else if (/^color\./i.test(rawDef) || /^["']#[0-9a-fA-F]{3,8}["']$/.test(rawDef)) {
        const cn = rawDef.replace(/^color\./i, '').replace(/["']/g, '');
        val = PINE_COLORS[cn.toLowerCase()] || cn;
        type = 'color';
      } else if (/^(close|open|high|low|hl2|hlc3|ohlc4|volume)$/.test(rawDef)) {
        val = rawDef; type = 'source';
      } else if (!isNaN(Number(rawDef))) {
        val = Number(rawDef);
        if (type === 'auto') type = Number.isInteger(val) ? 'int' : 'float';
      } else {
        val = rawDef.replace(/^["']|["']$/g, '');
        if (type === 'auto') type = 'string';
      }
      inputs.push({ key: varName, label: titleM ? titleM[1] : varName, type, defaultVal: val });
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

  function evaluatePineScript(code, candles, userInputs = {}) {
    const meta = parsePineHeaderAndInputs(code);
    const TA = makeTA(candles);
    const N = TA.N;
    if (!N) return { title: meta.title, overlay: meta.overlay, plots: [], fills: [], hlines: [], shapes: [], boxes: [], bgcolors: [], barcolors: [] };

    // Pre-process Pine lines into clean vectorized JS!
    const rawLines = code.split(/\r?\n/);
    const jsLines = [];
    const declared = new Set(['open', 'high', 'low', 'close', 'volume', 'hl2', 'hlc3', 'ohlc4', 'bar_index', 'time', 'na']);

    for (let li = 0; li < rawLines.length; li++) {
      let ln = rawLines[li].replace(/\/\/.*$/, '').trim();
      if (!ln) continue;
      if (/^(?:indicator|study|strategy)\s*\(/.test(ln)) continue;

      // Replace Pine keywords with JS equivalents
      ln = ln.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!');
      ln = ln.replace(/:=/g, '=');
      // Strip Pine type annotations like `float x =` or `int n =` or `var float x =`
      ln = ln.replace(/^(?:varip|var)\s+(?:(?:int|float|bool|color|string|series)\s+)?/, 'var ');
      ln = ln.replace(/^(?:int|float|bool|color|string)\s+([a-zA-Z_]\w*\s*=)/, '$1');

      // Rewrite special Pine calls (plot, hline, fill, plotshape, bgcolor, barcolor, input.*)
      ln = rewriteSpecialCalls(ln);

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
        jsLines.push(`var [${names.join(', ')}] = ${tupM[2]};`);
        continue;
      }

      // Standard assignment: foo = expr
      const assignM = ln.match(/^(?:var\s+)?([a-zA-Z_]\w*)\s*=\s*([\s\S]+)$/);
      if (assignM && !ln.includes('==')) {
        const vName = assignM[1];
        const prefix = declared.has(vName) ? '' : 'var ';
        declared.add(vName);
        jsLines.push(`${prefix}${vName} = ${assignM[2]};`);
        continue;
      }

      jsLines.push(ln + ';');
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

    const scopeNames = [
      'open', 'high', 'low', 'close', 'volume', 'hl2', 'hlc3', 'ohlc4', 'time', 'na',
      'ta', 'math', 'color', 'plot', 'shape', 'location', 'hline',
      'sma', 'ema', 'rma', 'wma', 'stdev', 'atr', 'rsi', 'macd', 'bb', 'supertrend',
      'highest', 'lowest', 'vwap', 'stoch', 'cci', 'crossover', 'crossunder', 'change', 'pivothigh', 'pivotlow',
      'iff', 'nz', 'shift', 'seriesOp',
      '__resolveInput', '__plot', '__hline', '__fill', '__plotshape', '__bgcolor', '__barcolor'
    ];
    const scopeVals = [
      TA.open, TA.high, TA.low, TA.close, TA.volume, TA.hl2, TA.hlc3, TA.ohlc4, TA.time, null,
      taApi, mathObj, colorObj, plotObj, shapeObj, locationObj, hlineObj,
      TA.sma, TA.ema, TA.rma, TA.wma, TA.stdev, TA.atr, TA.rsi, TA.macd, TA.bb, TA.supertrend,
      TA.highest, TA.lowest, TA.vwap, TA.stoch, TA.cci, TA.crossover, TA.crossunder, TA.change, TA.pivothigh, TA.pivotlow,
      iff, nz, shift, seriesOp,
      __resolveInput, __plot, __hline, __fill, __plotshape, __bgcolor, __barcolor
    ];

    const fnBody = `"use strict";\n${jsLines.join('\n')}`;
    const runner = new Function(...scopeNames, fnBody);
    runner(...scopeVals);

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
      barcolors
    };
  }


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
      id: 'smc_fvg', name: 'Smart Money: FVG & Swing Structure (ICT)', cat: 'pro', overlay: true,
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
      pine: `//@version=5\nindicator("MACD", overlay=false)\nfast = input.int(12, title="Fast Length")\nslow = input.int(26, title="Slow Length")\nsig = input.int(9, title="Signal Smoothing")\n[macdLine, sigLine, histLine] = ta.macd(close, fast, slow, sig)\nhCol = seriesOp((v) => v == null ? null : (v >= 0 ? color.new(color.green, 25) : color.new(color.red, 25)), histLine)\nhline(0, title="Zero", color=color.gray)\nplot(histLine, title="Hist", color=hCol, style=plot.style_histogram)\nplot(macdLine, title="MACD", color=color.aqua, linewidth=1.6)\nplot(sigLine, title="Signal", color=color.orange, linewidth=1.5)`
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
      id: 'atr', name: 'ATR (Average True Range 14)', cat: 'builtin', overlay: false,
      desc: 'Pengukur volatilitas pasar untuk penentuan Stop Loss & posisi lot.',
      pine: `//@version=5\nindicator("ATR", overlay=false)\nlength = input.int(14, title="Periode ATR")\na = ta.atr(length)\nplot(a, title="ATR", color=color.red, linewidth=1.7)`
    }
  ];

  // Native Orderflow: VPVR (Visible Range Volume Profile POC/VAH/VAL)

  window.TNPineEngine = { evaluatePineScript, parsePineHeaderAndInputs, BUILTIN_INDICATORS };
})();
