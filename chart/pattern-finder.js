
/* ============================================================
   TradeNata · Pattern Finder (Auto Chart Pattern Scanner)
   - Scan chart aktif (XAUUSD lokal & pair live) + opsional semua TF
   - Deteksi: Double Top/Bottom, Head & Shoulders, Triangles/Wedges,
     Harmonic (Gartley/Bat/Butterfly/Crab/Cypher)
   - Overlay digambar di chart (pola yang ditemukan di TF aktif)
   - Klik baris = lompat ke pola; tombol ＋ = jadikan gambar manual
   ============================================================ */
(function () {
  'use strict';
  if (!window.TN) return;
  var TN = window.TN;
  var TF_ALL = ['M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'];
  var BT_TFS = ['M1', 'M5', 'M15', 'M30', 'H1', 'H2', 'H4', 'H6', 'H8', 'H12', 'D1', 'D3', 'W1'];
  var state = { results: [], panelOpen: false, scanAll: true, allPairs: true, onlyConf: true, elliott: true, showAll: false, boardOpen: false, boardTf: '', boardPattern: '', auto: true, freshOnly: true, scope: 'fast', autoCursor: 0, autoPairs: [], lastAuto: '', focusP: null, search: '', busy: false, cancel: false, selected: -1, lastScanKey: '', summary: '' };
  var CANDLE_CACHE = {}; // key sym|tf -> {t, c}
  var LOCAL_TFS = ['M1','M2','M3','M4','M5','M6','M10','M12','M15','M20','M30','M45','H1','H2','H3','H4','H5','H6','H8','H12','D1','D3','W1','MN','MN3','MN6','MN12'];
  var BT_FAST_TFS = ['M15', 'H1', 'H4', 'D1'];
  var PF_STORE = 'tradenata_pf_results_v1';
  var usdtPairsCache = null;
  var elPanel, elList, elStatus, elBtn, elAll, elTfNote;
  var ov, octx;

  function curSym() { return (TN.state && TN.state.symbol) || 'XAUUSD_LOCAL'; }
  function isLocal() { return curSym() === 'XAUUSD_LOCAL'; }
  function curTf() { return (TN.state && TN.state.tf) || 'D1'; }
  function fmtP(v) { try { return (TN.fmtPrice ? TN.fmtPrice(v) : Number(v).toFixed(2)); } catch (e) { return String(v); } }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; }); }

  // ---------- DATA ----------
  function symLabel(sym) { return String(sym || '').replace('_LOCAL', '').toUpperCase(); }
  function fetchTF(tf, limit, cb, sym) {
    sym = sym || curSym();
    var local = sym === 'XAUUSD_LOCAL';
    if (!local && BT_TFS.indexOf(tf) < 0) { cb(new Error('tf')); return; }
    var ck = sym + '|' + tf;
    var hit = CANDLE_CACHE[ck];
    if (hit && (Date.now() - hit.t) < 240000) { cb(null, hit.c); return; }
    var url;
    if (local) url = '/api/candles?' + new URLSearchParams({ tf: tf, limit: String(Math.min(limit, 1200)), dir: 'desc' }).toString();
    else url = '/api/bittime/candles?' + new URLSearchParams({ symbol: sym, tf: tf, limit: String(Math.min(limit, 720)) }).toString();
    var attempt = 0;
    function go() {
      attempt++;
      fetch(url).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || d.error) throw new Error(d && d.error || 'err');
        var c = (d.candles || []).slice().sort(function (a, b) { return a[0] - b[0]; });
        if (c.length >= 20) CANDLE_CACHE[ck] = { t: Date.now(), c: c };
        cb(null, c);
      }).catch(function (e) {
        if (attempt < (local ? 2 : 3)) { setTimeout(go, 350 * attempt); return; }
        cb(e);
      });
    }
    go();
  }
  function loadUsdtPairs(cb) {
    if (usdtPairsCache) { cb(usdtPairsCache); return; }
    fetch('/api/bittime/symbols').then(function (r) { return r.json(); }).then(function (d) {
      var data = (d && d.data) || {};
      var seen = {}, list = [];
      Object.keys(data).forEach(function (g) {
        (data[g] || []).forEach(function (it) {
          var k = it && it.k;
          if (!k || !/usdt$/i.test(k) || seen[k]) return;
          seen[k] = 1;
          list.push({ sym: k, label: String(it.n || k).replace('/', '') , vol: parseFloat(it.a || '0') || 0 });
        });
      });
      list.sort(function (a, b) { return b.vol - a.vol; });
      usdtPairsCache = list;
      cb(list);
    }).catch(function () { cb([]); });
  }

  // ---------- DETEKSI: SWING / PIVOT ----------
  function findSwings(c, k) {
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
  function atrAt(c, i, n) {
    n = n || 14;
    var s = 0, k = 0;
    for (var j = Math.max(1, i - n + 1); j <= i; j++) { s += Math.max(c[j][2] - c[j][3], Math.abs(c[j][2] - c[j - 1][4]), Math.abs(c[j][3] - c[j - 1][4])); k++; }
    return k ? s / k : (Math.abs(c[i][2] - c[i][3]) || c[i][4] * 0.001);
  }
  function P(s, lbl) { return { i: s.i, t: s.t, price: s.price, lbl: lbl || '' }; }

  // ---------- DETEKSI POLA ----------
  function detectAll(c) {
    var n = c.length, out = [];
    if (n < 60) return out;
    var sw = findSwings(c, 3);
    if (sw.length < 4) return out;
    var lastI = n - 1;
    var atr = atrAt(c, lastI, 50);
    var recency = lastI - 160; // pola harus 'segar'

    function push(p) { if (p) out.push(p); }

    // ===== 1) DOUBLE TOP / DOUBLE BOTTOM =====
    for (var a = sw.length - 3; a >= Math.max(0, sw.length - 14); a--) {
      var s0 = sw[a], s1 = sw[a + 1], s2 = sw[a + 2];
      if (!s1 || !s2) continue;
      var px = s0.price, tol = Math.max(px * 0.004, atr * 0.55);
      if (s2.i < recency) continue;
      if (s0.type === 'H' && s1.type === 'L' && s2.type === 'H') {
        if (Math.abs(s0.price - s2.price) > tol) continue;
        if (s0.price - s1.price < tol * 1.2) continue;
        var top = Math.max(s0.price, s2.price), neck = s1.price;
        var broke = -1, invalid = false;
        for (var j = s2.i + 1; j < n; j++) {
          if (c[j][4] > top + tol * 0.2) { invalid = true; break; }
          if (c[j][4] < neck - Math.max(atr * 0.08, px * 0.0004)) { broke = j; break; }
        }
        if (invalid) continue;
        var hgt = top - neck;
        push({
          kind: 'double', name: 'Double Top', dir: 'bearish', status: broke >= 0 ? 'confirmed' : 'forming',
          tf: '', points: [P(s0, '1'), P(s1, 'N'), P(s2, '2')], labels: ['1', 'N', '2'],
          entry: neck, sl: top + hgt * 0.15, tp1: neck - hgt, tp2: neck - hgt * 1.6,
          conf: Math.round(80 - (Math.abs(s0.price - s2.price) / tol) * 30), lastIdx: broke >= 0 ? broke : s2.i,
          note: 'Neckline ' + fmtP(neck) + (broke >= 0 ? ' sudah jebol' : ' belum jebol (tunggu konfirmasi close)')
        });
      } else if (s0.type === 'L' && s1.type === 'H' && s2.type === 'L') {
        if (Math.abs(s0.price - s2.price) > tol) continue;
        if (s1.price - s0.price < tol * 1.2) continue;
        var bot = Math.min(s0.price, s2.price), neck2 = s1.price;
        var broke2 = -1, invalid2 = false;
        for (var j2 = s2.i + 1; j2 < n; j2++) {
          if (c[j2][4] < bot - tol * 0.2) { invalid2 = true; break; }
          if (c[j2][4] > neck2 + Math.max(atr * 0.08, px * 0.0004)) { broke2 = j2; break; }
        }
        if (invalid2) continue;
        var hgt2 = neck2 - bot;
        push({
          kind: 'double', name: 'Double Bottom', dir: 'bullish', status: broke2 >= 0 ? 'confirmed' : 'forming',
          tf: '', points: [P(s0, '1'), P(s1, 'N'), P(s2, '2')], labels: ['1', 'N', '2'],
          entry: neck2, sl: bot - hgt2 * 0.15, tp1: neck2 + hgt2, tp2: neck2 + hgt2 * 1.6,
          conf: Math.round(80 - (Math.abs(s0.price - s2.price) / tol) * 30), lastIdx: broke2 >= 0 ? broke2 : s2.i,
          note: 'Neckline ' + fmtP(neck2) + (broke2 >= 0 ? ' sudah tembus' : ' belum tembus (tunggu konfirmasi close)')
        });
      }
    }

    // ===== 2) HEAD & SHOULDERS (+ inverse) =====
    for (var h = sw.length - 5; h >= Math.max(0, sw.length - 10); h--) {
      var q0 = sw[h], q1 = sw[h + 1], q2 = sw[h + 2], q3 = sw[h + 3], q4 = sw[h + 4];
      if (!q4 || q4.i < recency) continue;
      if (q0.type === 'H' && q1.type === 'L' && q2.type === 'H' && q3.type === 'L' && q4.type === 'H') {
        var tolS = Math.max(q2.price * 0.005, atr * 0.5);
        if (!(q2.price > q0.price + tolS * 0.6 && q2.price > q4.price + tolS * 0.6)) continue;
        if (Math.abs(q0.price - q4.price) > tolS * 2.2) continue;
        var neck3 = function (j) { return q1.price + (q3.price - q1.price) * (j - q1.i) / Math.max(1, q3.i - q1.i); };
        var broke3 = -1, inv3 = false;
        for (var j3 = q4.i + 1; j3 < n; j3++) {
          if (c[j3][4] > q2.price) { inv3 = true; break; }
          if (c[j3][4] < neck3(j3) - atr * 0.05) { broke3 = j3; break; }
        }
        if (inv3) continue;
        var hh = q2.price - neck3(q2.i);
        push({
          kind: 'hs', name: 'Head & Shoulders', dir: 'bearish', status: broke3 >= 0 ? 'confirmed' : 'forming',
          tf: '', points: [P(q0, 'LS'), P(q1, 'N1'), P(q2, 'HEAD'), P(q3, 'N2'), P(q4, 'RS')], labels: ['LS', 'N1', 'HEAD', 'N2', 'RS'],
          entry: neck3(broke3 >= 0 ? broke3 : q4.i), sl: q2.price, tp1: neck3(q4.i) - hh, tp2: neck3(q4.i) - hh * 1.6,
          conf: 82, lastIdx: broke3 >= 0 ? broke3 : q4.i,
          note: 'Neckline miring ' + fmtP(q1.price) + ' → ' + fmtP(q3.price) + (broke3 >= 0 ? ' — sudah jebol' : ' — belum jebol')
        });
      } else if (q0.type === 'L' && q1.type === 'H' && q2.type === 'L' && q3.type === 'H' && q4.type === 'L') {
        var tolS2 = Math.max(q2.price * 0.005, atr * 0.5);
        if (!(q2.price < q0.price - tolS2 * 0.6 && q2.price < q4.price - tolS2 * 0.6)) continue;
        if (Math.abs(q0.price - q4.price) > tolS2 * 2.2) continue;
        var neck4 = function (j) { return q1.price + (q3.price - q1.price) * (j - q1.i) / Math.max(1, q3.i - q1.i); };
        var broke4 = -1, inv4 = false;
        for (var j4 = q4.i + 1; j4 < n; j4++) {
          if (c[j4][4] < q2.price) { inv4 = true; break; }
          if (c[j4][4] > neck4(j4) + atr * 0.05) { broke4 = j4; break; }
        }
        if (inv4) continue;
        var hh2 = neck4(q2.i) - q2.price;
        push({
          kind: 'hs', name: 'Inverse Head & Shoulders', dir: 'bullish', status: broke4 >= 0 ? 'confirmed' : 'forming',
          tf: '', points: [P(q0, 'LS'), P(q1, 'N1'), P(q2, 'HEAD'), P(q3, 'N2'), P(q4, 'RS')], labels: ['LS', 'N1', 'HEAD', 'N2', 'RS'],
          entry: neck4(broke4 >= 0 ? broke4 : q4.i), sl: q2.price, tp1: neck4(q4.i) + hh2, tp2: neck4(q4.i) + hh2 * 1.6,
          conf: 82, lastIdx: broke4 >= 0 ? broke4 : q4.i,
          note: 'Neckline ' + fmtP(q1.price) + ' → ' + fmtP(q3.price) + (broke4 >= 0 ? ' — sudah tembus' : ' — belum tembus')
        });
      }
    }

    // ===== 3) TRIANGLE / WEDGE (2 garis konvergen dari swing terakhir) =====
    (function () {
      var take = Math.min(sw.length, 6);
      var seg = sw.slice(sw.length - take);
      if (seg.length < 4 || seg[seg.length - 1].i < recency) return;
      var hs = [], ls = [];
      seg.forEach(function (s) { (s.type === 'H' ? hs : ls).push(s); });
      if (hs.length < 2 || ls.length < 2) return;
      function fit(arr) {
        var mx = 0, my = 0, k = arr.length;
        arr.forEach(function (p) { mx += p.i; my += p.price; });
        mx /= k; my /= k;
        var num = 0, den = 0;
        arr.forEach(function (p) { num += (p.i - mx) * (p.price - my); den += (p.i - mx) * (p.i - mx); });
        var slope = den ? num / den : 0;
        return { slope: slope, at: function (x) { return my + slope * (x - mx); } };
      }
      var fu = fit(hs), fl = fit(ls);
      var x0 = seg[0].i, xN = lastI;
      var uNow = fu.at(xN), lNow = fl.at(xN);
      if (!(uNow > lNow)) return;
      var width0 = fu.at(x0) - fl.at(x0);
      if (width0 <= 0) return;
      var ratio = (uNow - lNow) / width0;
      if (ratio > 0.92) return; // belum cukup menyempit
      var t = atr * 0.035;
      var aU = fu.slope, aL = fl.slope;
      var name = '', dir = '', kind = 'triangle';
      var flatU = Math.abs(aU) <= t, flatL = Math.abs(aL) <= t;
      if (flatU && aL > t) { name = 'Ascending Triangle'; dir = 'bullish'; }
      else if (flatL && aU < -t) { name = 'Descending Triangle'; dir = 'bearish'; }
      else if (aU < -t && aL > t) { name = 'Symmetrical Triangle'; dir = ''; }
      else if (aU < -t && aL < -t && Math.abs(aU) > Math.abs(aL) * 1.15) { name = 'Falling Wedge'; dir = 'bullish'; }
      else if (aU > t && aL > t && Math.abs(aL) > Math.abs(aU) * 1.15) { name = 'Rising Wedge'; dir = 'bearish'; }
      else return;
      // cek breakout setelah swing terakhir
      var lastSw = seg[seg.length - 1].i;
      var brokeUp = -1, brokeDn = -1;
      for (var j = lastSw + 1; j < n; j++) {
        if (c[j][4] > fu.at(j) + atr * 0.06) { brokeUp = j; break; }
        if (c[j][4] < fl.at(j) - atr * 0.06) { brokeDn = j; break; }
      }
      var status = (brokeUp >= 0 || brokeDn >= 0) ? 'confirmed' : 'forming';
      if (!dir) dir = brokeUp >= 0 ? 'bullish' : (brokeDn >= 0 ? 'bearish' : '');
      var start = seg[0], endP = brokeUp >= 0 ? brokeUp : (brokeDn >= 0 ? brokeDn : lastSw);
      var hgtP = width0;
      var pts = seg.map(function (s, idx) { return P(s, s.type === 'H' ? 'H' + (idx + 1) : 'L' + (idx + 1)); });
      var entryLvl = brokeUp >= 0 ? fu.at(brokeUp) : (brokeDn >= 0 ? fl.at(brokeDn) : (dir === 'bullish' ? fu.at(xN) : fl.at(xN)));
      push({
        kind: kind, name: name, dir: dir || 'neutral', status: status, tf: '',
        points: pts, labels: pts.map(function (p) { return p.lbl; }),
        entry: entryLvl, sl: (dir === 'bearish' ? fu.at(endP) : fl.at(endP)),
        tp1: (dir === 'bearish' ? entryLvl - hgtP : entryLvl + hgtP),
        tp2: (dir === 'bearish' ? entryLvl - hgtP * 1.6 : entryLvl + hgtP * 1.6),
        conf: Math.round(Math.min(85, 55 + (1 - ratio) * 40)), lastIdx: endP,
        note: 'Menyempit ' + Math.round((1 - ratio) * 100) + '% — ' + (status === 'confirmed' ? 'breakout terkonfirmasi close' : 'tunggu breakout')
      });
    })();

    // ===== 4) HARMONIC (Gartley / Bat / Butterfly / Crab / Cypher) =====
    for (var w = sw.length - 5; w >= Math.max(0, sw.length - 12); w--) {
      var X = sw[w], A = sw[w + 1], B = sw[w + 2], C = sw[w + 3], D = sw[w + 4];
      if (!D || D.i < recency) continue;
      var xa = A.price - X.price, ab = B.price - A.price, bc = C.price - B.price, cd = D.price - C.price;
      if (Math.abs(xa) < 1e-9 || Math.abs(ab) < 1e-9 || Math.abs(bc) < 1e-9) continue;
      var rB = -ab / xa, rC = -bc / ab;
      var rXD = (D.price - X.price) / xa;
      var rXC = (C.price - X.price) / xa;
      var nameH = '', confH = 0;
      // Cypher: C melewati A (1.13–1.414 XA), D = 0.786 dari XC
      if (rXC >= 1.1 && rXC <= 1.46 && rB >= 0.3 && rB <= 0.7) {
        var rCX = (D.price - C.price) / (X.price - C.price); // 0.786
        if (rCX >= 0.72 && rCX <= 0.86) { nameH = 'Cypher'; confH = 88 - Math.abs(rCX - 0.786) * 90; }
      }
      if (!nameH) {
        if (rB >= 0.34 && rB <= 0.7 && rC >= 0.34 && rC <= 0.93) {
          if (rXD >= 0.72 && rXD <= 0.86) { nameH = 'Gartley'; confH = 90 - Math.abs(rXD - 0.786) * 115; }
          else if (rXD >= 0.83 && rXD <= 0.93 && rB <= 0.56) { nameH = 'Bat'; confH = 90 - Math.abs(rXD - 0.886) * 115; }
          else if (rXD >= 1.18 && rXD <= 1.36) { nameH = 'Butterfly'; confH = 88 - Math.abs(rXD - 1.27) * 90; }
          else if (rXD >= 1.52 && rXD <= 1.72) { nameH = (rB >= 0.36 && rB <= 0.66) ? 'Crab' : 'Butterfly (1.618)'; confH = 86 - Math.abs(rXD - 1.618) * 80; }
        }
      }
      if (!nameH) continue;
      // validasi: setelah D tidak boleh ditembus (melanjutkan tren)
      var beyond = false;
      for (var jj = D.i + 1; jj < n; jj++) {
        if (xa > 0 ? (c[jj][4] < D.price - atr * 0.25) : (c[jj][4] > D.price + atr * 0.25)) { beyond = true; break; }
      }
      if (beyond) continue;
      var dirH = xa > 0 ? 'bullish' : 'bearish';
      // reaksi setelah D: sudah berbalik?
      var react = 0;
      for (var jr = D.i + 1; jr < n; jr++) {
        var mv = xa > 0 ? (c[jr][4] - D.price) : (D.price - c[jr][4]);
        if (mv > react) react = mv;
      }
      var reacted = react >= Math.abs(cd) * 0.18;
      var sgn = dirH === 'bullish' ? 1 : -1;
      push({
        kind: 'harmonic', name: nameH, dir: dirH, status: reacted ? 'confirmed' : 'complete', tf: '',
        points: [P(X, 'X'), P(A, 'A'), P(B, 'B'), P(C, 'C'), P(D, 'D')], labels: ['X', 'A', 'B', 'C', 'D'],
        entry: D.price, sl: D.price - sgn * Math.abs(cd) * 0.12,
        tp1: D.price + sgn * Math.abs(cd) * 0.382, tp2: D.price + sgn * Math.abs(cd) * 0.618, tp3: C.price,
        conf: Math.round(Math.max(60, Math.min(96, confH))), lastIdx: D.i,
        harmonic: true,
        note: 'PRZ tercapai di ' + fmtP(D.price) + (reacted ? ' — sudah ada reaksi pembalikan' : ' — D baru terbentuk, tunggu konfirmasi candle')
      });
    }

    // ===== 5) AUTO ELLIOTT WAVE (Impulse 1-2-3-4-5, Correction A-B-C, Double Combo W-X-Y) =====
    (function () {
      function legLen(a, b) { return Math.abs(b.price - a.price); }
      // --- Impulse 5 gelombang (6 pivot) ---
      for (var w5 = sw.length - 6; w5 >= Math.max(0, sw.length - 9); w5--) {
        var p0 = sw[w5], p1 = sw[w5 + 1], p2 = sw[w5 + 2], p3 = sw[w5 + 3], p4 = sw[w5 + 4], p5 = sw[w5 + 5];
        if (!p5 || p5.i < recency) continue;
        var up = p1.price > p0.price;
        // arah harus zigzag sesuai impulse: up: p0 L, p1 H, p2 L, p3 H, p4 L, p5 H
        if (up && !(p0.type === 'L' && p1.type === 'H' && p2.type === 'L' && p3.type === 'H' && p4.type === 'L' && p5.type === 'H')) continue;
        if (!up && !(p0.type === 'H' && p1.type === 'L' && p2.type === 'H' && p3.type === 'L' && p4.type === 'H' && p5.type === 'L')) continue;
        var w1 = legLen(p0, p1), w2 = legLen(p1, p2), w3 = legLen(p2, p3), w4 = legLen(p3, p4), w5l = legLen(p4, p5);
        if (w1 <= 0 || w3 <= 0) continue;
        // aturan Elliott
        if (w2 > w1 * 0.95) continue;                       // wave 2 tidak boleh > ~100% wave 1
        if (w3 < Math.max(w1, w2) * 0.9) continue;          // wave 3 harus dominan (bukan terpendek)
        if (w4 > w3 * 0.75) continue;                       // wave 4 tidak boleh terlalu dalam
        if (up ? (p4.price <= p1.price && w4 > w1 * 0.6) : (p4.price >= p1.price && w4 > w1 * 0.6)) continue; // overlap w1 (longgar)
        if (w5l < w3 * 0.25) continue;
        // tidak boleh ditembus setelah p5 (invalidasi: balik melewati p5)
        var invalidE = false;
        for (var je = p5.i + 1; je < n; je++) {
          if (up ? c[je][4] < p4.price : c[je][4] > p4.price) { invalidE = true; break; }
        }
        if (invalidE) continue;
        // reaksi setelah wave 5 (koreksi ABC diharapkan)
        var reactE = 0;
        for (var jr2 = p5.i + 1; jr2 < n; jr2++) {
          var mv2 = up ? (p5.price - c[jr2][4]) : (c[jr2][4] - p5.price);
          if (mv2 > reactE) reactE = mv2;
        }
        var reactedE = reactE >= w5l * 0.236;
        var score = 70;
        score += Math.min(12, Math.max(0, 12 - Math.abs(w3 / w1 - 1.618) * 10));
        score += Math.min(10, Math.max(0, 10 - Math.abs(w2 / w1 - 0.5) * 16));
        score = Math.round(Math.min(94, score));
        var dirE = up ? 'bearish' : 'bullish'; // setelah impulse selesai → ekspektasi koreksi berlawanan arah impulse
        push({
          kind: 'elliott', elliott: true,
          name: up ? 'Elliott Impulse ↑ (1-2-3-4-5) — koreksi' : 'Elliott Impulse ↓ (1-2-3-4-5) — koreksi',
          dir: dirE, status: reactedE ? 'confirmed' : 'complete', tf: '',
          points: [P(p0, '(0)'), P(p1, '(1)'), P(p2, '(2)'), P(p3, '(3)'), P(p4, '(4)'), P(p5, '(5)')],
          labels: ['(0)', '(1)', '(2)', '(3)', '(4)', '(5)'],
          entry: p5.price,
          sl: up ? p5.price + w5l * 0.25 : p5.price - w5l * 0.25,
          tp1: up ? p5.price - w5l * 0.382 : p5.price + w5l * 0.382,
          tp2: p4.price,
          tp3: up ? p5.price - w5l * 0.618 : p5.price + w5l * 0.618,
          conf: score, lastIdx: p5.i,
          note: 'Impulse ' + (up ? 'naik' : 'turun') + ' lengkap 5 gelombang' + (reactedE ? ' — sudah mulai koreksi' : ' — wave 5 baru selesai, tunggu tanda pembalikan/koreksi') + ' (w3/w1=' + (w3 / w1).toFixed(2) + ', w2/w1=' + (w2 / w1).toFixed(2) + ')'
        });
      }
      // --- Koreksi A-B-C (4 pivot) ---
      for (var wc = sw.length - 4; wc >= Math.max(0, sw.length - 12); wc--) {
        var a0 = sw[wc], a1 = sw[wc + 1], a2 = sw[wc + 2], a3 = sw[wc + 3];
        if (!a3 || a3.i < recency) continue;
        var legA = legLen(a0, a1), legB = legLen(a1, a2), legC = legLen(a2, a3);
        if (legA <= 0 || legB <= 0 || legC <= 0) continue;
        var rB = legB / legA, rC = legC / legA;
        if (rB < 0.2 || rB > 0.82) continue;     // B retrace 20%–82% dari A
        if (rC < 0.72 || rC > 1.75) continue;    // C extends ~0.72–1.75x A
        // arah: trend impuls sebelumnya = arah gelombang A; C = arah A (koreksi zigzag selesai → lanjut searah A)
        var dirABC = a1.price > a0.price ? 'bullish' : 'bearish';
        var invalidC = false;
        for (var jc = a3.i + 1; jc < n; jc++) {
          if (dirABC === 'bullish' ? c[jc][4] > a3.price + atr * 0.35 : c[jc][4] < a3.price - atr * 0.35) { invalidC = true; break; }
        }
        if (invalidC) continue;
        push({
          kind: 'elliott', elliott: true,
          name: 'Elliott Correction (A-B-C) ' + (dirABC === 'bullish' ? '↑' : '↓'),
          dir: dirABC, status: 'complete', tf: '',
          points: [P(a0, '(0)'), P(a1, '(A)'), P(a2, '(B)'), P(a3, '(C)')],
          labels: ['(0)', '(A)', '(B)', '(C)'],
          entry: a3.price, sl: dirABC === 'bullish' ? a3.price - legC * 0.2 : a3.price + legC * 0.2,
          tp1: dirABC === 'bullish' ? a3.price + legA * 0.786 : a3.price - legA * 0.786,
          tp2: dirABC === 'bullish' ? a1.price : a1.price,
          conf: Math.round(Math.min(90, 68 + (1 - Math.abs(rB - 0.5) * 2) * 14 + (Math.abs(rC - 1) < 0.25 ? 8 : 0))),
          lastIdx: a3.i,
          note: 'Zigzag A-B-C selesai (B ' + Math.round(rB * 100) + '% dari A, C ' + Math.round(rC * 100) + '% dari A) — siap lanjut searah tren'
        });
      }
      // --- Double Combo W-X-Y (6 pivot) ---
      for (var ww = sw.length - 6; ww >= Math.max(0, sw.length - 9); ww--) {
        var m0 = sw[ww], m1 = sw[ww + 1], m2 = sw[ww + 2], m3 = sw[ww + 3], m4 = sw[ww + 4], m5 = sw[ww + 5];
        if (!m5 || m5.i < recency) continue;
        var lW = legLen(m0, m1), lX = legLen(m1, m2), lY = legLen(m2, m3);
        if (lW <= 0 || lX <= 0 || lY <= 0) continue;
        var sameDir = (m1.price - m0.price) * (m3.price - m2.price) > 0; // W dan Y searah
        if (!sameDir) continue;
        var rX = lX / lW, rY = lY / lW;
        if (rX < 0.23 || rX > 0.82) continue;      // X retrace 23–82% W
        if (rY < 0.55 || rY > 1.72) continue;      // Y ~0.618–1.618 W
        if ((m1.price - m0.price) * (m5.price - m4.price) <= 0) continue;
        push({
          kind: 'elliott', elliott: true,
          name: 'Elliott Double Combo (W-X-Y) ' + ((m3.price > m2.price) ? '↑' : '↓'),
          dir: (m3.price > m2.price) ? 'bullish' : 'bearish', status: 'complete', tf: '',
          points: [P(m0, '(0)'), P(m1, '(W)'), P(m2, '(X)'), P(m3, '(Y)'), P(m4, '(X)'), P(m5, '(Y)')],
          labels: ['(0)', '(W)', '(X)', '(Y)', '(X)', '(Y)'],
          entry: m5.price,
          sl: (m5.price > m4.price) ? m5.price - lY * 0.2 : m5.price + lY * 0.2,
          tp1: (m5.price > m4.price) ? m5.price + lY * 0.618 : m5.price - lY * 0.618,
          tp2: (m5.price > m4.price) ? m5.price + lY * 1.0 : m5.price - lY * 1.0,
          conf: Math.round(Math.min(88, 64 + (1 - Math.abs(rX - 0.5) * 2) * 12 + (Math.abs(rY - 1) < 0.35 ? 10 : 0))),
          lastIdx: m5.i,
          note: 'Kombinasi koreksi W-X-Y (X ' + Math.round(rX * 100) + '% dari W, Y ' + Math.round(rY * 100) + '% dari W)'
        });
      }
    })();

    // ===== FRESHNESS: hanya pola yang SEDANG TERJADI / masih bisa di-trade =====
    // (1) pattern harus segar (beberapa bar terakhir), (2) level TP/SL belum tersentuh setelah pola terbentuk
    function firstHitAfter(candles, from, tp, sl, bull) {
      var ln = candles.length;
      for (var jh = from + 1; jh < ln; jh++) {
        var hi = candles[jh][2], lo = candles[jh][3];
        if (bull) {
          if (lo <= sl) return 'sl';
          if (hi >= tp) return 'tp';
        } else {
          if (hi >= sl) return 'sl';
          if (lo <= tp) return 'tp';
        }
      }
      return null;
    }
    out.forEach(function (pp) {
      var bs = lastI - pp.lastIdx;
      var freshLimit = pp.kind === 'harmonic' ? 12 : (pp.kind === 'elliott' ? 16 : 24);
      if (pp.status === 'forming') freshLimit = 20;
      var okFresh = bs <= freshLimit;
      var alive = true, why = '';
      if (pp.entry != null && pp.sl != null && pp.tp1 != null && pp.dir !== 'neutral' && pp.dir !== '') {
        var hit = firstHitAfter(c, pp.lastIdx, pp.tp1, pp.sl, pp.dir === 'bullish');
        if (hit === 'tp') { alive = false; why = 'TP sudah tercapai'; }
        else if (hit === 'sl') { alive = false; why = 'SL sudah tersentuh'; }
      }
      // kalau pola masih forming tapi harga sudah keluar menjauh dari area pola → anggap basi
      if (pp.status === 'forming') {
        var lastC = c[lastI][4];
        var ps2 = pp.points.map(function (q) { return q.price; });
        var hiP = Math.max.apply(null, ps2), loP = Math.min.apply(null, ps2);
        var pad = (hiP - loP) * 0.6 || Math.abs(lastC) * 0.01;
        if (lastC > hiP + pad || lastC < loP - pad) { alive = false; why = 'harga sudah keluar dari pola'; }
      }
      pp.barsSince = bs;
      pp.fresh = okFresh && alive;
      pp.staleReason = !okFresh ? ('terjadi ' + bs + ' bar lalu') : why;
    });

    // Auto Elliott Wave dipindah ke menu INDIKATOR (bukan bagian Pattern Screener)
    out = out.filter(function (p) { return !p.elliott; });

    out.sort(function (p1, p2) { return p2.lastIdx - p1.lastIdx; });
    // dedupe by name+arah berdekatan
    var seen = {};
    return out.filter(function (p) {
      var key = p.name + '|' + p.dir + '|' + Math.round(p.lastIdx / 6);
      if (seen[key]) return false; seen[key] = 1; return true;
    }).slice(0, 10);
  }

  // ---------- SCAN (semua pair × semua TF, pool paralel + progress + cancel) ----------
  function buildTasks(cb) {
    var tfs = state.scanAll ? LOCAL_TFS.slice() : [curTf()];
    var cur = curSym();
    var tasks = [];
    // 1) XAUUSD local (semua TF lokal)
    if (cur === 'XAUUSD_LOCAL' || state.allPairs) {
      tfs.forEach(function (tf) { tasks.push({ sym: 'XAUUSD_LOCAL', tf: tf, limit: 1000 }); });
    }
    // 2) Bittime pairs (semua USDT pair kalau dicentang, atau pair aktif saja)
    var btTfs;
    if (!state.scanAll) btTfs = BT_TFS.filter(function (t) { return t === curTf(); });
    else btTfs = (state.scope === 'full' ? BT_TFS.slice() : BT_FAST_TFS.slice());
    if (!btTfs.length) btTfs = BT_FAST_TFS.slice();
    function addBtPair(sym) {
      btTfs.forEach(function (tf) { tasks.push({ sym: sym, tf: tf, limit: 720 }); });
    }
    if (state.allPairs) {
      loadUsdtPairs(function (pairs) {
        pairs.forEach(function (p) { addBtPair(p.sym); });
        if (cur !== 'XAUUSD_LOCAL' && !pairs.some(function (p) { return p.sym === cur; })) addBtPair(cur);
        cb(tasks);
      });
    } else {
      if (cur !== 'XAUUSD_LOCAL') addBtPair(cur);
      cb(tasks);
    }
  }
  function runScan() {
    if (state.busy) { state.cancel = true; setTimeout(runScan, 120); return; }
    state.scanId = (state.scanId || 0) + 1;
    var SID = state.scanId;
    state.busy = true; state.cancel = false; state.selected = -1;
    state.results = [];
    elList.innerHTML = '<div class="pf-loading">Menyusun daftar pair & timeframe…</div>';
    var cancelBtn = document.getElementById('pfCancel');
    if (cancelBtn) cancelBtn.style.display = 'inline-block';
    setStatus('Menyiapkan scan…');
    buildTasks(function (tasks) {
      var total = tasks.length, done = 0, idx = 0, all = [], failed = 0;
      var CONC = 6, lastBtLaunch = 0;
      function finish() {
        if (SID !== state.scanId) return;
        state.results = all.slice();
        state.busy = false;
        if (cancelBtn) cancelBtn.style.display = 'none';
        var nConf = all.filter(function (p) { return p.status === 'confirmed'; }).length;
        var nEw = all.filter(function (p) { return p.elliott; }).length;
        state.summary = (state.cancel ? 'Dibatalkan · ' : '') + all.length + ' pola ditemukan (' + nConf + ' confirmed' + ') dari ' + done + '/' + total + ' scan' + (failed ? ' · ' + failed + ' gagal' : '');
        saveResults();
        renderList();
        renderBoard();
        drawOverlay();
      }
      function schedule() {
        if (state.cancel) { if (done + idx >= total || true) { /* tunggu yang berjalan */ } }
        while (!state.cancel && idx < total && (idx - done) < CONC) {
          var tNext = tasks[idx];
          // bittime: maksimal 3 paralel & jeda ≥130ms antar request supaya tidak kena blokir (HTTP 405)
          if (tNext.sym !== 'XAUUSD_LOCAL') {
            var btInFlight = 0; for (var q = 0; q < idx; q++) { /* approximate */ }
            var nowT = Date.now();
            if (nowT - lastBtLaunch < 130) { setTimeout(schedule, 130 - (nowT - lastBtLaunch)); return; }
            lastBtLaunch = nowT;
          }
          var t = tasks[idx++];
          (function (task) {
            fetchTF(task.tf, task.limit, function (err, c) {
              if (SID !== state.scanId) return;
              if (err) failed++;
              else if (c && c.length >= 60) {
                try {
                  detectAll(c).forEach(function (p) {
                    p.tf = task.tf; p.symbol = task.sym; p.label = symLabel(task.sym);
                    all.push(p);
                  });
                } catch (e) {}
              }
              done++;
              var nowMs = Date.now();
              if (done === total || (nowMs - (runScan._lastStat || 0) > 350)) {
                runScan._lastStat = nowMs;
                setStatus('Scan ' + done + '/' + total + '… (' + task.tf + ' · ' + symLabel(task.sym) + ') · ' + all.length + ' pola');
              }
              if (state.cancel && done + (idx - done) >= total) { /* noop */ }
              if (done >= total) { finish(); return; }
              if (state.cancel) {
                // hentikan antrean; sisa task dianggap selesai
                idx = total; done = total;
                finish();
                return;
              }
              schedule();
            }, task.sym);
          })(t);
        }
      }
      schedule();
    });
  }

  // ---------- OVERLAY CANVAS ----------
  function ensureOverlay() {
    if (ov) return;
    var stage = document.getElementById('chartStage') || document.body;
    ov = document.createElement('canvas');
    ov.id = 'pfOverlay';
    ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:12;';
    stage.appendChild(ov);
    octx = ov.getContext('2d');
  }
  function bsearchLE(arr, t) {
    var lo = 0, hi = arr.length - 1, ans = -1;
    while (lo <= hi) { var m = (lo + hi) >> 1; if (arr[m][0] <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
    return ans;
  }
  function timeToX(t) {
    var active = TN.getActiveCandles();
    if (!active.length) return null;
    var ts = TN.chart.timeScale();
    var tfSec = TN.TF_SECONDS[curTf()] || 86400;
    var i = bsearchLE(active, t);
    var logical;
    if (i < 0) logical = (t - active[0][0]) / tfSec;
    else if (i >= active.length - 1) logical = (active.length - 1) + (t - active[active.length - 1][0]) / tfSec;
    else { var span = active[i + 1][0] - active[i][0]; logical = i + (span > 0 ? (t - active[i][0]) / span : 0); }
    var x = ts.logicalToCoordinate(logical);
    if (x == null || isNaN(x)) {
      var x0 = ts.logicalToCoordinate(0), x1 = ts.logicalToCoordinate(1);
      if (x0 != null && x1 != null) x = x0 + logical * (x1 - x0);
    }
    return x;
  }
  function priceToY(p) { var y = TN.candleSeries.priceToCoordinate(p); return (y == null || isNaN(y)) ? null : y; }
  function hexA(hex, a) {
    hex = String(hex || '#22c55e').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function drawPill(ctx, txt, x, y, bg, fg) {
    ctx.font = "700 11.5px 'JetBrains Mono', monospace";
    var w = ctx.measureText(txt).width + 12, h = 18;
    ctx.fillStyle = bg;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 4); ctx.fill(); } else ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = fg || '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, y + 0.5);
  }
  function drawOverlay() {
    if (!ov) return;
    var stage = document.getElementById('chartStage');
    if (!stage) return;
    var w = stage.clientWidth, h = stage.clientHeight;
    if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
    octx.clearRect(0, 0, w, h);
    if (!state.panelOpen && !state.focusP) return;
    var allCur = state.results.filter(function (p) { return p.tf === curTf() && (p.symbol || curSym()) === curSym() && (!p.elliott || state.elliott); });
    if (state.focusP && allCur.indexOf(state.focusP) < 0 && state.focusP.tf === curTf() && (state.focusP.symbol || curSym()) === curSym()) allCur.push(state.focusP);
    if (!allCur.length) return;
    // Mode fokus: default hanya gambar pola yang dipilih (chart bersih); 'Tampilkan semua' = gambar semua (yang confirmed & terbaru, max 6)
    var selP = state.panelOpen ? (state.selected >= 0 ? state.results[state.selected] : null) : (state.focusP || null);
    var list;
    if (selP && allCur.indexOf(selP) >= 0 && !state.showAll) list = [selP];
    else if (state.showAll) {
      list = allCur.slice().sort(function (a, b) {
        var z = (a.status === 'forming' ? 1 : 0) - (b.status === 'forming' ? 1 : 0);
        return z ? z : (b.lastIdx - a.lastIdx);
      }).slice(0, 6);
      if (selP && allCur.indexOf(selP) >= 0 && list.indexOf(selP) < 0) list = [selP].concat(list);
    } else list = [];
    if (!list.length) return;
    var axisW = 96, plotW = w - axisW, plotH = h;
    // area HUD (kiri-atas) — jangan taruh label/pill di atasnya
    var hudBox = null;
    try {
      var hc = document.querySelector('.hud-card');
      if (hc && hc.offsetParent !== null) {
        var hr = hc.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        hudBox = { x1: hr.left - sr.left - 6, y1: hr.top - sr.top - 6, x2: hr.right - sr.left + 6, y2: hr.bottom - sr.top + 6 };
      }
    } catch (e) {}
    function hitsHud(x1, y1, x2, y2) { return !!(hudBox && x2 > hudBox.x1 && x1 < hudBox.x2 && y2 > hudBox.y1 && y1 < hudBox.y2); }
    octx.save();
    octx.beginPath(); octx.rect(0, 0, plotW, h); octx.clip();
    list.forEach(function (p) {
      var pts = p.points.map(function (q) { return { x: timeToX(q.t), y: priceToY(q.price), lbl: q.lbl }; });
      if (pts.some(function (q) { return q.x == null || q.y == null; })) return;
      var col = p.dir === 'bullish' ? '#26a69a' : (p.dir === 'bearish' ? '#ef5350' : '#f59e0b');
      var isSel = (state.panelOpen ? state.selected === state.results.indexOf(p) : false) || (state.focusP === p);
      var conf = p.status === 'confirmed' || p.status === 'complete';
      octx.save();
      octx.lineJoin = 'round'; octx.lineCap = 'round';
      // --- area isi (polygon) ---
      if (pts.length >= 3) {
        octx.beginPath();
        octx.moveTo(pts[0].x, pts[0].y);
        for (var i = 1; i < pts.length; i++) octx.lineTo(pts[i].x, pts[i].y);
        octx.closePath();
        octx.fillStyle = hexA(col, isSel ? 0.13 : 0.06);
        octx.fill();
      }
      // --- garis pola SOLID & rapi (tidak putus-putus) ---
      octx.setLineDash([]);
      octx.strokeStyle = hexA(col, isSel ? 1 : (conf ? 0.85 : 0.55));
      octx.lineWidth = isSel ? 2.6 : 2.0;
      octx.shadowColor = hexA(col, isSel ? 0.55 : 0.25);
      octx.shadowBlur = isSel ? 10 : 4;
      octx.beginPath();
      pts.forEach(function (q, i2) { if (i2 === 0) octx.moveTo(q.x, q.y); else octx.lineTo(q.x, q.y); });
      octx.stroke();
      octx.shadowBlur = 0;
      // --- titik pivot: bulat, isi gelap, cincin warna ---
      pts.forEach(function (q, i2) {
        octx.beginPath(); octx.arc(q.x, q.y, isSel ? 5 : 4, 0, Math.PI * 2);
        octx.fillStyle = '#0b0e14'; octx.fill();
        octx.lineWidth = 2.2; octx.strokeStyle = col; octx.stroke();
        // nomor kecil di dalam titik
        if (isSel) {
          octx.fillStyle = col; octx.font = "700 8px 'JetBrains Mono', monospace";
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          octx.fillText(String(i2 + 1), q.x, q.y + 0.5);
        }
      });
      // --- label pivot (hanya pola terpilih): pill bersih di atas high / bawah low, anti-tumpuk ---
      if (isSel) {
        var placedLbl = [];
        pts.forEach(function (q, i2) {
          var lbl = p.labels && p.labels[i2] ? p.labels[i2] : (q.lbl || '');
          if (!lbl) return;
          var prev = i2 > 0 ? pts[i2 - 1] : { y: q.y + 1 };
          var below = q.y > prev.y;
          var ly = q.y + (below ? 20 : -20);
          var guard = 0;
          while (guard < 6 && placedLbl.some(function (pl) { return Math.abs(pl.x - q.x) < 34 && Math.abs(pl.y - ly) < 20; })) { ly += below ? 22 : -22; guard++; }
          ly = Math.max(12, Math.min(h - 12, ly));
          if (hitsHud(q.x - 28, ly - 10, q.x + 28, ly + 10)) {
            var altY = hudBox.y2 + 18;
            if (altY < h - 16) ly = altY;
            if (hitsHud(q.x - 28, ly - 10, q.x + 28, ly + 10)) q = { x: hudBox.x2 + 40, y: q.y };
          }
          placedLbl.push({ x: q.x, y: ly });
          drawPill(octx, lbl, q.x, ly, hexA('#0b0e14', 0.92), col);
        });
        // --- garis penghubung kecil dari titik ke label (biar jelas label milik titik mana) ---
        placedLbl.forEach(function () {});
      }
      // --- nama pola ---
      var last = pts[pts.length - 1];
      var stTxt = p.status === 'confirmed' ? '✓ Confirmed' : (p.status === 'complete' ? 'PRZ / Selesai' : '… Forming');
      if (isSel || list.length === 1) {
        var dirTxt = p.dir === 'bullish' ? '▲ Bullish' : (p.dir === 'bearish' ? '▼ Bearish' : '◆ Netral');
        var pill = p.name + ' · ' + dirTxt + ' · ' + stTxt;
        octx.font = "700 12.5px 'JetBrains Mono', monospace";
        var pw = octx.measureText(pill).width + 18;
        var px = Math.max(pw / 2 + 6, Math.min(plotW - pw / 2 - 6, (pts[0].x + last.x) / 2));
        var py = Math.max(18, Math.min(h - 18, Math.min.apply(null, pts.map(function (q) { return q.y; })) - 34));
        var g3 = 0;
        while (g3 < 8 && hitsHud(px - pw / 2, py - 12, px + pw / 2, py + 12)) {
          if (g3 < 4) px = Math.min(plotW - pw / 2 - 8, hudBox.x2 + pw / 2 + 18);
          else py = Math.min(h - 18, hudBox.y2 + 24 + (g3 - 4) * 26);
          g3++;
        }
        drawPill(octx, pill, px, py, hexA(col, 0.96), '#ffffff');
      }
      // --- level trade (pola terpilih) ---
      if (isSel) {
        var x1 = Math.min(plotW - 90, Math.max(last.x, pts[0].x));
        var x2 = Math.min(plotW - 8, last.x + 170);
        var levels = [
          { v: p.entry, lbl: 'Entry', c: '#e2e8f0' },
          { v: p.sl, lbl: 'SL', c: '#ef5350' },
          { v: p.tp1, lbl: 'TP1', c: '#26a69a' },
          { v: p.tp2, lbl: 'TP2', c: '#26a69a' }
        ];
        if (p.tp3 != null) levels.push({ v: p.tp3, lbl: 'TP3', c: '#26a69a' });
        var usedY = [];
        levels.forEach(function (lv) {
          if (lv.v == null) return;
          var y = priceToY(lv.v); if (y == null || y < 6 || y > h - 6) return;
          var dy = y, guard2 = 0;
          while (guard2 < 5 && usedY.some(function (u) { return Math.abs(u - dy) < 22; })) { dy += 22; guard2++; }
          usedY.push(dy);
          octx.setLineDash([5, 4]);
          octx.strokeStyle = hexA(lv.c, 0.9); octx.lineWidth = 1.4;
          octx.beginPath(); octx.moveTo(x1, y); octx.lineTo(x2, dy); octx.stroke();
          octx.setLineDash([]);
          drawPill(octx, lv.lbl + ' ' + fmtP(lv.v), x2, dy, hexA(lv.c, 0.94), '#0b0e14');
        });
      }
      octx.restore();
    });
    octx.restore();
  }
  var lastSig = '';
  function tickOverlay() {
    if ((state.panelOpen || state.focusP) && ov) {
      try {
        var act = TN.getActiveCandles();
        var ts = TN.chart.timeScale();
        var sig = curTf() + '|' + curSym() + '|' + ov.width + 'x' + ov.height + '|' + (act.length ? act[act.length - 1][0] : 0) + '|' + Math.round(ts.logicalToCoordinate(0) || 0) + '|' + Math.round(TN.candleSeries.priceToCoordinate(1000) || 0) + '|' + state.selected + '|' + (state.showAll ? 1 : 0) + '|' + state.results.length + '|' + (state.focusP ? state.focusP.name + state.focusP.lastIdx : '');
        if (sig !== lastSig) { lastSig = sig; drawOverlay(); }
      } catch (e) {}
    }
    requestAnimationFrame(tickOverlay);
  }

  // ---------- UI ----------
  function buildUI() {
    // tombol toggle
    elBtn = document.createElement('button');
    elBtn.id = 'pfToggleBtn';
    elBtn.type = 'button';
    elBtn.title = 'Pattern Finder — cari pola chart otomatis (Double Top/Bottom, H&S, Triangle, Harmonic)';
    elBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M8 12l2-2 2 2 2-3"/></svg><span>Pattern</span>';
    document.body.appendChild(elBtn);

    // panel
    elPanel = document.createElement('div');
    elPanel.id = 'pfPanel';
    elPanel.innerHTML =
      '<div class="pf-head" id="pfHead">' +
        '<div class="pf-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg> Pattern Finder</div>' +
        '<div class="pf-head-btns">' +
          '<button id="pfRescan" class="pf-icon-btn" title="Scan ulang">⟳</button>' +
          '<button id="pfCancel" class="pf-icon-btn pf-cancel" title="Batalkan scan" style="display:none">■</button>' +
          '<button id="pfClose" class="pf-icon-btn" title="Tutup">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="pf-ctrl pf-ctrl-wrap">' +
        '<label class="pf-chk"><input type="checkbox" id="pfAllTf" checked><span>Semua TF</span></label>' +
        '<label class="pf-chk"><input type="checkbox" id="pfAllPairs" checked><span>Semua pair (Bittime USDT)</span></label>' +
        '<label class="pf-chk"><input type="checkbox" id="pfOnlyConf" checked><span>Confirmed saja</span></label>' +
        '<label class="pf-chk pf-chk-fresh"><input type="checkbox" id="pfFresh" checked><span>Sedang terjadi</span></label>' +
        '<label class="pf-chk pf-chk-ew" style="display:none"><input type="checkbox" id="pfElliott" checked><span>Auto Elliott Wave</span></label>' +
        '<label class="pf-chk"><input type="checkbox" id="pfShowAll"><span>Tampilkan semua pola di chart</span></label>' +
      '</div>' +
      '<div class="pf-ctrl">' +
        '<input id="pfSearch" class="pf-search" type="text" placeholder="Cari pair / pola (mis. BTC, Double)" autocomplete="off" />' +
        '<span id="pfTfNote" class="pf-note"></span>' +
      '</div>' +
      '<div id="pfStatus" class="pf-status">Siap scan…</div>' +
      '<div id="pfList" class="pf-list"></div>';
    document.body.appendChild(elPanel);

    elList = elPanel.querySelector('#pfList');
    elStatus = elPanel.querySelector('#pfStatus');
    elAll = elPanel.querySelector('#pfAllTf');
    elTfNote = elPanel.querySelector('#pfTfNote');

    elBtn.addEventListener('click', function () { state.panelOpen ? closePanel() : openPanel(); });
    elPanel.querySelector('#pfClose').addEventListener('click', closePanel);
    elPanel.querySelector('#pfRescan').addEventListener('click', function () { runScan(); });
    elPanel.querySelector('#pfCancel').addEventListener('click', function () { state.cancel = true; setStatus('Membatalkan…'); });
    elAll.addEventListener('change', function () { state.scanAll = elAll.checked; runScan(); });
    var elPairs = elPanel.querySelector('#pfAllPairs');
    if (elPairs) elPairs.addEventListener('change', function () { state.allPairs = elPairs.checked; runScan(); });
    var elOnly = elPanel.querySelector('#pfOnlyConf');
    if (elOnly) elOnly.addEventListener('change', function () { state.onlyConf = elOnly.checked; renderList(); });
    var elSearch = elPanel.querySelector('#pfSearch');
    if (elSearch) elSearch.addEventListener('input', function () { state.search = elSearch.value; renderList(); });
    var elEw = elPanel.querySelector('#pfElliott');
    if (elEw) elEw.addEventListener('change', function () { state.elliott = elEw.checked; renderList(); drawOverlay(); });
    var elFresh = elPanel.querySelector('#pfFresh');
    if (elFresh) { elFresh.checked = state.freshOnly; elFresh.addEventListener('change', function () { state.freshOnly = elFresh.checked; renderList(); drawOverlay(); }); }
    var elShowAll = elPanel.querySelector('#pfShowAll');
    if (elShowAll) elShowAll.addEventListener('change', function () { state.showAll = elShowAll.checked; drawOverlay(); });

    // drag panel via header
    var drag = null;
    elPanel.querySelector('#pfHead').addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var r = elPanel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      elPanel.setPointerCapture && elPanel.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    elPanel.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = Math.min(window.innerWidth - 120, Math.max(0, e.clientX - drag.dx));
      var y = Math.min(window.innerHeight - 60, Math.max(0, e.clientY - drag.dy));
      elPanel.style.left = x + 'px'; elPanel.style.top = y + 'px'; elPanel.style.right = 'auto'; elPanel.style.bottom = 'auto';
    });
    elPanel.addEventListener('pointerup', function () { drag = null; });
  }
  function openPanel() {
    state.panelOpen = true;
    elPanel.classList.add('open');
    elBtn.classList.add('active');
    elTfNote.textContent = curSym() + ' · ' + curTf();
    runScan();
  }
  function closePanel() {
    state.panelOpen = false;
    elPanel.classList.remove('open');
    elBtn.classList.remove('active');
    if (octx && ov) octx.clearRect(0, 0, ov.width, ov.height);
  }
  function setStatus(t) { if (elStatus) elStatus.textContent = t; if (elBoardStatus && state.boardOpen) elBoardStatus.textContent = t; }
  function dirIcon(d) { return d === 'bullish' ? '<span class="pf-dir up">▲ Bullish</span>' : (d === 'bearish' ? '<span class="pf-dir dn">▼ Bearish</span>' : '<span class="pf-dir neu">◆ Netral</span>'); }
  function statusBadge(s) { return s === 'confirmed' ? '<span class="pf-badge ok">✓ Confirmed</span>' : (s === 'complete' ? '<span class="pf-badge prz">PRZ</span>' : '<span class="pf-badge form">… Forming</span>'); }

  function renderList() {
    elList.innerHTML = '';
    var cur = state.results;
    var q = (state.search || '').trim().toLowerCase();
    var vis = cur.filter(function (p) {
      if (p.elliott && !state.elliott) return false;
      if (state.freshOnly && p.fresh === false) return false;
      if (state.boardPattern && String(p.name).toLowerCase().indexOf(state.boardPattern.toLowerCase()) < 0) return false;
      if (state.onlyConf && p.status !== 'confirmed') return false;
      if (q && (String(p.label || '').toLowerCase().indexOf(q) < 0 && String(p.tf).toLowerCase().indexOf(q) < 0 && String(p.name).toLowerCase().indexOf(q) < 0)) return false;
      return true;
    });
    if (elStatus && !state.busy) {
      elStatus.textContent = (state.summary ? state.summary + ' · ' : '') + 'menampilkan ' + vis.length + (state.elliott ? '' : ' · Elliott Wave OFF');
    }
    if (!vis.length) {
      elList.innerHTML = '<div class="pf-empty">' + (cur.length ? 'Tidak ada yang cocok dengan filter (coba matikan "Confirmed saja" / ubah pencarian).' : 'Tidak ada pola valid yang terdeteksi.<br>Coba rescan / ganti cakupan.') + '</div>';
      return;
    }
    // urut: confirmed dulu, terbaru
    var sorted = vis.slice().sort(function (a, b) {
      var z = (a.status === 'forming' ? 1 : 0) - (b.status === 'forming' ? 1 : 0);
      if (z) return z;
      return b.lastIdx - a.lastIdx;
    });
    var MAXROWS = 300;
    sorted.slice(0, MAXROWS).forEach(function (p) {
      var ri = state.results.indexOf(p);
      var row = document.createElement('div');
      row.className = 'pf-row' + (p.dir === 'bullish' ? ' bull' : (p.dir === 'bearish' ? ' bear' : '')) + (p.kind === 'elliott' ? ' ew' : '') + (state.selected === ri ? ' sel' : '');
      row.innerHTML =
        '<div class="pf-row-top"><span class="pf-pair">' + esc(p.label || symLabel(p.symbol)) + '</span><span class="pf-tf">' + esc(p.tf) + '</span><span class="pf-name">' + esc(p.name) + '</span>' + statusBadge(p.status) + '</div>' +
        '<div class="pf-row-mid">' + dirIcon(p.dir) + '<span class="pf-conf">akurasi ~' + p.conf + '%</span>' +
          '<button class="pf-use" title="Jadikan gambar manual di chart (bisa diedit)">＋ Gambar</button></div>' +
        '<div class="pf-row-note">' + esc(p.note || '') + '</div>';
      row.addEventListener('click', function (e) {
        if (e.target.closest('.pf-use')) { e.stopPropagation(); convertToDrawing(p, row); return; }
        selectPattern(ri);
      });
      elList.appendChild(row);
    });
    if (sorted.length > MAXROWS) {
      var more2 = document.createElement('div'); more2.className = 'pf-empty';
      more2.textContent = '… ' + (sorted.length - MAXROWS) + ' pola lagi — ketik di kolom cari (mis. BTC) untuk mempersempit';
      elList.appendChild(more2);
    }
  }
  function switchTf(tf) {
    var btn = document.querySelector('#tfGroup button[data-tf="' + tf + '"]');
    if (btn && btn.offsetParent !== null) { btn.click(); return true; }
    try { TN.loadCandles({ tf: tf }); return true; } catch (e) {}
    return false;
  }
  function patternLoaded(p) {
    if (curSym() !== p.symbol || curTf() !== p.tf) return false;
    var act = TN.getActiveCandles();
    if (!act || act.length < 3) return false;
    // pastikan data yang termuat memang TF baru (jarak antar candle sesuai TF) — bukan array TF lama
    var tfSec = TN.TF_SECONDS[p.tf] || 0;
    var lastT = act[act.length - 1][0], prevT = act[act.length - 2][0];
    if (tfSec && (lastT - prevT) > tfSec * 4.5) return false;
    var tLast = p.points[p.points.length - 1].t;
    var t0 = p.points[0].t;
    return lastT >= tLast - 1 && act[0][0] <= t0 + 1;
  }
  function selectPattern(ri) {
    state.selected = ri;
    var p = state.results[ri];
    if (!p) return;
    renderList();
    setStatus('Membuka ' + (p.label || symLabel(p.symbol)) + ' · ' + p.tf + '…');
    // 1) pindah pair bila perlu
    if (p.symbol && p.symbol !== curSym()) {
      try { window.TNTabs ? TNTabs.open(p.symbol) : TN.loadCandles({ symbol: p.symbol }); } catch (e) {}
    }
    // 2) tunggu pair aktif, lalu pindah TF bila perlu
    var tries = 0, tfClicked = false;
    var wait = setInterval(function () {
      tries++;
      if (curSym() !== p.symbol) { if (tries > 60) clearInterval(wait); return; }
      if (!tfClicked && curTf() !== p.tf) { switchTf(p.tf); tfClicked = true; }
      if (patternLoaded(p)) {
        clearInterval(wait);
        setTimeout(function () { jumpToPattern(p); }, 120);
        return;
      }
      if (tries > 70) {
        clearInterval(wait);
        jumpToPattern(p);
      }
    }, 140);
  }
  function jumpToPattern(p) {
    try {
      var active = TN.getActiveCandles();
      if (!active.length) return;
      var i1 = bsearchLE(active, p.points[0].t), i2 = bsearchLE(active, p.points[p.points.length - 1].t);
      if (i1 < 0) i1 = 0;
      if (i2 < 0) i2 = active.length - 1;
      if (i2 < i1) i2 = i1;
      var span = Math.max(50, (i2 - i1) * 2.0);
      var from = Math.max(0, i1 - span * 0.22);
      var to = Math.min(active.length + 6, i2 + span * 0.28);
      window.__pfJump = { from: from, to: to, until: Date.now() + 2200 };
      TN.chart.timeScale().setVisibleLogicalRange({ from: from, to: to });
      // beberapa kali assert ulang (kadang load/prefetch TF menimpa view sesaat setelah klik)
      [120, 350, 700, 1100, 1600].forEach(function (ms, i) {
        setTimeout(function () {
          try {
            if (i === 1) TN.renderSeries(true);
            TN.chart.timeScale().setVisibleLogicalRange({ from: from, to: to });
          } catch (e) {}
        }, ms);
      });
      setStatus(p.tf + ' · ' + p.name + ' — ' + (p.dir === 'bullish' ? 'Bullish' : p.dir === 'bearish' ? 'Bearish' : 'Netral') + ' — ' + (p.status === 'confirmed' ? 'terkonfirmasi' : p.status === 'complete' ? 'di PRZ' : 'masih terbentuk'));
    } catch (e) {}
  }
  function convertToDrawing(p, row) {
    try {
      var D = window.TNDraw;
      if (!D) return;
      var mapType = p.harmonic ? (p.name === 'Cypher' ? 'cypher' : 'xabcd')
        : (p.kind === 'hs' ? 'head_shoulders'
        : (p.elliott ? (p.name.indexOf('Impulse') >= 0 ? 'elliott_5' : (p.name.indexOf('Correction') >= 0 ? 'elliott_abc' : 'elliott_wxy')) : null));
      D.pushUndo();
      var pts = p.points.map(function (q) { return { t: q.t, price: q.price }; });
      var base = { symbol: curSym(), visTFs: [p.tf], cfg: {} };
      if (mapType) {
        base.type = mapType; base.points = pts; base.cfg = D.makeDefaultCfg(mapType);
      } else {
        // pola garis (double/triangle) → gambar Path + label teks nama pola
        base.type = 'path'; base.points = pts; base.cfg = D.makeDefaultCfg('path'); base.cfg.rightArrow = false;
        base.cfg.color = p.dir === 'bullish' ? '#26a69a' : (p.dir === 'bearish' ? '#ef5350' : '#f59e0b');
        base.cfg.width = 2;
        D.drawState.drawings.push(base);
        D.drawState.drawings.push({ symbol: curSym(), visTFs: [p.tf], type: 'text', points: [{ t: p.points[p.points.length - 1].t, price: p.points[p.points.length - 1].price }], cfg: Object.assign(D.makeDefaultCfg('text'), { text: p.name + ' (' + p.tf + ') · ' + p.dir, color: base.cfg.color, fontSize: 12 }) });
        D.saveDrawings(); D.requestDraw();
        if (window.TNSettings && TNSettings.refreshObjectTree) TNSettings.refreshObjectTree && TNSettings.refreshObjectTree();
        row && row.classList.add('used');
        setStatus('Ditambahkan ke chart sebagai gambar manual (' + p.name + ' · ' + p.tf + '). Cek di Object Tree.');
        return;
      }
      D.drawState.drawings.push(base);
      D.saveDrawings(); D.requestDraw();
      if (window.TNSettings && TNSettings.refreshObjectTree) TNSettings.refreshObjectTree();
      row && row.classList.add('used');
      setStatus('Ditambahkan ke chart sebagai gambar manual (' + p.name + ' · ' + p.tf + ').');
    } catch (e) { setStatus('Gagal menambah gambar: ' + e.message); }
  }

  // ==================== BOARD: TAB KHUSUS PATTERN SCREENER ====================
  var elBoard, elBoardBody, elBoardStatus, pfTabBtn;
  function buildBoard() {
    elBoard = document.createElement('div');
    elBoard.id = 'pfBoard';
    elBoard.innerHTML =
      '<div class="pfb-top">' +
        '<div class="pfb-brand">' +
          '<span class="pfb-logo"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M8 12l2-2 2 2 2-3"/></svg></span>' +
          '<div><div class="pfb-title">Pattern Screener</div><div class="pfb-sub">Pola yang sedang terjadi di semua pair &amp; timeframe — klik baris untuk buka di chart</div></div>' +
        '</div>' +
        '<div class="pfb-stats" id="pfbStats"></div>' +
      '</div>' +
      '<div class="pfb-bar">' +
        '<div class="pfb-searchwrap">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>' +
          '<input id="pfbSearch" class="pfb-search" type="text" placeholder="Cari pair / pola (mis. BTC, Double, Gartley)" autocomplete="off" />' +
        '</div>' +
        '<div class="pfb-selwrap"><span class="pfb-sel-lbl">TF</span><select id="pfbTf" class="pfb-sel"><option value="">Semua</option></select></div>' +
        '<div class="pfb-selwrap"><span class="pfb-sel-lbl">Pola</span><select id="pfbPattern" class="pfb-sel"><option value="">Semua</option></select></div>' +
        '<div class="pfb-selwrap"><span class="pfb-sel-lbl">Cakupan</span><select id="pfbScope" class="pfb-sel" title="Cepat = XAUUSD semua TF + kripto TF utama (M15,H1,H4,D1); Lengkap = semua TF"><option value="fast">Cepat</option><option value="full">Lengkap</option></select></div>' +
        '<button id="pfbDraw" class="pfb-btn pfb-btn-draw" title="Gambar sketsa pola → sistem kenali &amp; carikan">Gambar pola</button>' +
        '<div class="pfb-spacer"></div>' +
        '<button id="pfbScan" class="pfb-btn pfb-btn-scan">⟳ Scan</button>' +
        '<button id="pfbStop" class="pfb-btn pfb-btn-stop" style="display:none">■ Stop</button>' +
      '</div>' +
      '<div class="pfb-chips">' +
        '<label class="pfb-chip fresh"><input type="checkbox" id="pfbFresh" checked><span>Sedang terjadi saja</span></label>' +
        '<label class="pfb-chip"><input type="checkbox" id="pfbOnlyConf" checked><span>✓ Sempurna (Confirmed)</span></label>' +
        '<label class="pfb-chip ew" style="display:none"><input type="checkbox" id="pfbEw" checked><span>∿ Auto Elliott Wave</span></label>' +
        '<label class="pfb-chip"><input type="checkbox" id="pfbAllPairs" checked><span>Semua pair (Bittime USDT)</span></label>' +
        '<label class="pfb-chip"><input type="checkbox" id="pfbAllTf" checked><span>Semua TF</span></label>' +
        '<label class="pfb-chip"><input type="checkbox" id="pfbAuto" checked><span>Auto-update</span></label>' +
      '</div>' +
      '<div class="pfb-statusrow"><span class="pfb-dot"></span><span id="pfbStatus">Siap — memuat pola…</span></div>' +
      '<div class="pfb-card"><div class="pfb-tablewrap">' +
        '<table class="pfb-table"><thead><tr>' +
          '<th>Pair</th><th>TF</th><th>Pola</th><th>Arah</th><th>Status</th><th>Akurasi</th><th>Harga</th><th>Entry</th><th>SL</th><th>TP1</th><th>TP2</th><th>Catatan</th>' +
        '</tr></thead><tbody id="pfbBody"></tbody></table>' +
      '</div></div>';
    document.body.appendChild(elBoard);
    elBoardBody = elBoard.querySelector('#pfbBody');
    elBoardStatus = elBoard.querySelector('#pfbStatus');
    // isi select TF
    var sel = elBoard.querySelector('#pfbTf');
    ['M1','M2','M3','M4','M5','M6','M10','M12','M15','M20','M30','M45','H1','H2','H3','H4','H5','H6','H8','H12','D1','D3','W1'].forEach(function (tf) {
      var o = document.createElement('option'); o.value = tf; o.textContent = tf; sel.appendChild(o);
    });
    sel.addEventListener('change', function () { state.boardTf = sel.value; renderBoard(); });
    var scSel = elBoard.querySelector('#pfbScope');
    if (scSel) scSel.addEventListener('change', function () { state.scope = scSel.value; setStatus('Cakupan: ' + (state.scope === 'full' ? 'Lengkap (semua TF)' : 'Cepat (kripto: M15,H1,H4,D1)')); runScan(); });
    var bs = elBoard.querySelector('#pfbSearch');
    bs.addEventListener('input', function () { state.search = bs.value; renderBoard(); });
    elBoard.querySelector('#pfbOnlyConf').addEventListener('change', function (e) { state.onlyConf = e.target.checked; renderBoard(); renderList(); });
    elBoard.querySelector('#pfbFresh').addEventListener('change', function (e) { state.freshOnly = e.target.checked; renderBoard(); renderList(); drawOverlay(); });
    elBoard.querySelector('#pfbEw').addEventListener('change', function (e) { state.elliott = e.target.checked; renderBoard(); renderList(); drawOverlay(); });
    elBoard.querySelector('#pfbAllPairs').addEventListener('change', function (e) { state.allPairs = e.target.checked; runScan(); });
    elBoard.querySelector('#pfbAllTf').addEventListener('change', function (e) { state.scanAll = e.target.checked; runScan(); });
    elBoard.querySelector('#pfbScan').addEventListener('click', function () { runScan(); });
    elBoard.querySelector('#pfbStop').addEventListener('click', function () { state.cancel = true; });
    // dropdown pola dicari
    var psel = elBoard.querySelector('#pfbPattern');
    ['Double Top', 'Double Bottom', 'Head & Shoulders', 'Inverse Head & Shoulders',
     'Ascending Triangle', 'Descending Triangle', 'Symmetrical Triangle', 'Rising Wedge', 'Falling Wedge',
     'Gartley', 'Bat', 'Butterfly', 'Crab', 'Cypher'].forEach(function (n) {
      var o = document.createElement('option'); o.value = n; o.textContent = n; psel.appendChild(o);
    });
    psel.addEventListener('change', function () { state.boardPattern = psel.value; renderBoard(); });
    elBoard.querySelector('#pfbDraw').addEventListener('click', function () { openSketch(); });
    elBoard.querySelector('#pfbAuto').addEventListener('change', function (e) {
      state.auto = e.target.checked; setStatus(state.auto ? 'Auto-update aktif — pola di-refresh bertahap di belakang.' : 'Auto-update dimatikan.');
    });
    // tombol tab di bar tab chart (di-inject sebelum tombol '+')
    injectTabBtn();
  }
  function injectTabBtn() {
    var bar = document.getElementById('chartTabs');
    if (!bar) return;
    if (!pfTabBtn) {
      pfTabBtn = document.createElement('div');
      pfTabBtn.id = 'pfTabBtn';
      pfTabBtn.className = 'ctab pftab';
      pfTabBtn.title = 'Pattern Screener — pola terbentuk di semua pair';
      pfTabBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M8 12l2-2 2 2 2-3"/></svg><span class="ct-name">Pattern</span>';
      pfTabBtn.addEventListener('click', function (e) { e.stopPropagation(); state.boardOpen ? closeBoard() : openBoard(); });
    }
    if (!pfTabBtn.parentNode || pfTabBtn.parentNode !== bar) {
      var add = bar.querySelector('.ctab-add');
      if (add) bar.insertBefore(pfTabBtn, add); else bar.appendChild(pfTabBtn);
    }
  }
  function openBoard() {
    state.boardOpen = true;
    var bar = document.getElementById('chartTabs');
    var top = bar ? bar.getBoundingClientRect().bottom : 80;
    elBoard.style.top = Math.max(0, Math.round(top)) + 'px';
    elBoard.classList.add('open');
    document.body.classList.add('pf-board-open');
    if (pfTabBtn) pfTabBtn.classList.add('active');
    if (bar) bar.classList.add('pf-open');
    closePanel();
    renderBoard();
    if (!state.results.length && !state.busy) runScan();
    else if (state.results.length && !(state.summary || '').indexOf('auto-update') && Date.now() - (state._lastAutoMs || 0) > 29000) { setTimeout(autoKick, 800); }
  }
  function closeBoard() {
    state.boardOpen = false;
    elBoard.classList.remove('open');
    document.body.classList.remove('pf-board-open');
    if (pfTabBtn) pfTabBtn.classList.remove('active');
    var bar = document.getElementById('chartTabs');
    if (bar) bar.classList.remove('pf-open');
  }
  function renderBoard() {
    if (!elBoardBody) return;
    // sync tampilan kontrol
    var bs = elBoard.querySelector('#pfbSearch'); if (bs && document.activeElement !== bs) bs.value = state.search;
    var oC = elBoard.querySelector('#pfbOnlyConf'); if (oC) oC.checked = state.onlyConf;
    var oF = elBoard.querySelector('#pfbFresh'); if (oF) oF.checked = state.freshOnly;
    var oE = elBoard.querySelector('#pfbEw'); if (oE) oE.checked = state.elliott;
    var oP = elBoard.querySelector('#pfbAllPairs'); if (oP) oP.checked = state.allPairs;
    var oT = elBoard.querySelector('#pfbAllTf'); if (oT) oT.checked = state.scanAll;
    var oA = elBoard.querySelector('#pfbAuto'); if (oA) oA.checked = state.auto;
    var oPat = elBoard.querySelector('#pfbPattern'); if (oPat) oPat.value = state.boardPattern;
    var stopB = elBoard.querySelector('#pfbStop'); if (stopB) stopB.style.display = state.busy ? 'inline-block' : 'none';
    var q = (state.search || '').trim().toLowerCase();
    var all = state.results;
    var vis = all.filter(function (p) {
      if (p.elliott && !state.elliott) return false;
      if (state.freshOnly && p.fresh === false) return false;
      if (state.onlyConf && p.status !== 'confirmed') return false;
      if (state.boardTf && p.tf !== state.boardTf) return false;
      if (state.boardPattern && String(p.name).toLowerCase().indexOf(state.boardPattern.toLowerCase()) < 0) return false;
      if (q && (String(p.label || '').toLowerCase().indexOf(q) < 0 && String(p.tf).toLowerCase().indexOf(q) < 0 && String(p.name).toLowerCase().indexOf(q) < 0)) return false;
      return true;
    });
    vis.sort(function (a, b) {
      var z = (a.status === 'forming' ? 1 : 0) - (b.status === 'forming' ? 1 : 0);
      if (z) return z;
      var e = (a.kind === 'elliott' ? 1 : 0) - (b.kind === 'elliott' ? 1 : 0);
      if (e) return e;
      if (b.conf !== a.conf) return b.conf - a.conf;
      return b.lastIdx - a.lastIdx;
    });
    var stEl = elBoard.querySelector('#pfbStats');
    if (stEl) {
      var nTot = all.length;
      var nConf2 = all.filter(function (p) { return p.status === 'confirmed'; }).length;
      var nFresh = all.filter(function (p) { return p.fresh; }).length;
      var nBull = vis.filter(function (p) { return p.dir === 'bullish'; }).length;
      var nBear = vis.filter(function (p) { return p.dir === 'bearish'; }).length;
      stEl.innerHTML = '<div class="pfb-stat"><b>' + vis.length + '</b><span>ditampilkan</span></div>' +
        '<div class="pfb-stat ok"><b>' + nConf2 + '</b><span>sempurna</span></div>' +
        '<div class="pfb-stat fire"><b>' + nFresh + '</b><span>sedang terjadi</span></div>' +
        '<div class="pfb-stat up"><b>' + nBull + '</b><span>bullish</span></div>' +
        '<div class="pfb-stat dn"><b>' + nBear + '</b><span>bearish</span></div>';
    }
    var scSel2 = elBoard.querySelector('#pfbScope'); if (scSel2) scSel2.value = state.scope;
    if (elBoardStatus) {
      if (state.busy) {
        elBoardStatus.textContent = (document.getElementById('pfStatus') ? document.getElementById('pfStatus').textContent : 'Scanning…');
      } else {
        elBoardStatus.textContent = (state.summary || (all.length ? all.length + ' pola' : 'Belum ada hasil scan')) + ' · menampilkan ' + vis.length + ' baris' + (state.onlyConf ? ' · sempurna' : '') + (state.freshOnly ? ' · sedang terjadi' : '');
      }
    }
    elBoardBody.innerHTML = '';
    if (!vis.length) {
      var tr0 = document.createElement('tr');
      tr0.innerHTML = '<td colspan="12" class="pfb-empty">' + (all.length ? 'Tidak ada pola yang cocok dengan filter.' : 'Memindai pola… hasil akan muncul di sini.') + '</td>';
      elBoardBody.appendChild(tr0);
      return;
    }
    var MAXR = 600;
    var frag = document.createDocumentFragment();
    vis.slice(0, MAXR).forEach(function (p) {
      var tr = document.createElement('tr');
      tr.className = 'pfb-row' + (p.dir === 'bullish' ? ' bull' : (p.dir === 'bearish' ? ' bear' : '')) + (p.kind === 'elliott' ? ' ew' : '');
      var dirTxt = p.dir === 'bullish' ? '▲ Bullish' : (p.dir === 'bearish' ? '▼ Bearish' : '◆ Netral');
      var stTxt = p.status === 'confirmed' ? '✓ Sempurna' : (p.status === 'complete' ? 'PRZ' : '… Forming');
      tr.innerHTML =
        '<td class="pfb-pair">' + esc(p.label || symLabel(p.symbol)) + '</td>' +
        '<td class="pfb-tf">' + esc(p.tf) + '</td>' +
        '<td class="pfb-name">' + esc(p.name) + '</td>' +
        '<td class="pfb-dir ' + (p.dir === 'bullish' ? 'up' : (p.dir === 'bearish' ? 'dn' : 'neu')) + '">' + dirTxt + '</td>' +
        '<td class="pfb-st ' + (p.status === 'confirmed' ? 'ok' : (p.status === 'complete' ? 'prz' : 'form')) + '">' + stTxt + '</td>' +
        '<td class="pfb-conf">' + p.conf + '%</td>' +
        '<td class="pfb-num">' + fmtP(p.points[p.points.length - 1].price) + '</td>' +
        '<td class="pfb-num">' + (p.entry != null ? fmtP(p.entry) : '—') + '</td>' +
        '<td class="pfb-num sl">' + (p.sl != null ? fmtP(p.sl) : '—') + '</td>' +
        '<td class="pfb-num tp">' + (p.tp1 != null ? fmtP(p.tp1) : '—') + '</td>' +
        '<td class="pfb-num tp">' + (p.tp2 != null ? fmtP(p.tp2) : '—') + '</td>' +
        '<td class="pfb-note" title="' + esc(p.note || '') + '">' + (p.barsSince != null ? '<b class="pfb-age">' + (p.barsSince <= 0 ? 'bar terakhir' : p.barsSince + ' bar lalu') + '</b> · ' : '') + esc(p.note || '') + '</td>';
      tr.addEventListener('click', function () { openPatternOnChart(p); });
      frag.appendChild(tr);
    });
    elBoardBody.appendChild(frag);
    if (vis.length > MAXR) {
      var trm = document.createElement('tr');
      trm.innerHTML = '<td colspan="12" class="pfb-empty">… ' + (vis.length - MAXR) + ' baris lagi — pakai pencarian / filter TF untuk mempersempit</td>';
      elBoardBody.appendChild(trm);
    }
  }
  function openPatternOnChart(p) {
    state.focusP = p;
    closeBoard();
    setStatus('Membuka ' + (p.label || symLabel(p.symbol)) + ' · ' + p.tf + '…');
    if (p.symbol && p.symbol !== curSym()) {
      try { window.TNTabs ? TNTabs.open(p.symbol) : TN.loadCandles({ symbol: p.symbol }); } catch (e) {}
    }
    var tries = 0, tfClicked = false;
    var wait = setInterval(function () {
      tries++;
      if (curSym() !== p.symbol) { if (tries > 70) clearInterval(wait); return; }
      if (!tfClicked && curTf() !== p.tf) { switchTf(p.tf); tfClicked = true; }
      if (patternLoaded(p)) {
        clearInterval(wait);
        setTimeout(function () { jumpToPattern(p); drawOverlay(); }, 120);
        return;
      }
      if (tries > 80) { clearInterval(wait); jumpToPattern(p); }
    }, 140);
  }

  // ==================== PERSISTENSI HASIL (biar buka ulang tidak scan dari nol) ====================
  var saveTimer = null;
  function saveResults() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        var slim = state.results.slice(0, 1500).map(function (p) {
          return { kind: p.kind, elliott: p.elliott || false, harmonic: p.harmonic || false, name: p.name, dir: p.dir, status: p.status, tf: p.tf, symbol: p.symbol, label: p.label, points: p.points, labels: p.labels, entry: p.entry, sl: p.sl, tp1: p.tp1, tp2: p.tp2, tp3: p.tp3, conf: p.conf, lastIdx: p.lastIdx, note: p.note, barsSince: p.barsSince, fresh: p.fresh, staleReason: p.staleReason };
        });
        localStorage.setItem(PF_STORE, JSON.stringify({ t: Date.now(), r: slim }));
      } catch (e) {}
    }, 600);
  }
  function loadStoredResults() {
    try {
      var d = JSON.parse(localStorage.getItem(PF_STORE) || 'null');
      if (!d || !d.r || !d.r.length) return false;
      state.results = d.r;
      var tm = new Date(d.t); var p2 = function (n) { return String(n).padStart(2, '0'); };
      state.summary = state.results.length + ' pola (tersimpan ' + p2(tm.getHours()) + ':' + p2(tm.getMinutes()) + ')';
      return true;
    } catch (e) { return false; }
  }

  // ==================== AUTO-UPDATE BERTAHAP (tanpa scan ulang dari awal) ====================
  var autoTimer = null;
  function nowStr() { var d = new Date(); var p2 = function (n) { return String(n).padStart(2, '0'); }; return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  function replaceSymbolResults(syms, newRes) {
    var set = {}; syms.forEach(function (x) { set[x] = 1; });
    state.results = state.results.filter(function (p) { return !set[p.symbol || curSym()]; }).concat(newRes);
  }
  function refreshSymbols(syms, cb) {
    var tasks = [];
    syms.forEach(function (sym) {
      var tfs = sym === 'XAUUSD_LOCAL' ? (state.scanAll ? LOCAL_TFS : [curTf()]) : (state.scanAll ? (state.scope === 'full' ? BT_TFS : BT_FAST_TFS) : [curTf()]);
      tfs.forEach(function (tf) { tasks.push({ sym: sym, tf: tf, limit: sym === 'XAUUSD_LOCAL' ? 1000 : 720 }); });
    });
    var total = tasks.length, done = 0, idx = 0, out = [], CONC = 4, lastBt = 0;
    function finish() {
      replaceSymbolResults(syms, out);
      state.lastAuto = nowStr();
      state.autoCursor += syms.filter(function (x) { return x !== 'XAUUSD_LOCAL'; }).length;
      state.summary = state.results.length + ' pola · auto-update ' + state.lastAuto + ' (' + syms.map(function (x) { return symLabel(x); }).join(', ') + ')';
      saveResults();
      renderBoard(); renderList(); drawOverlay();
      cb && cb();
    }
    function tick2() {
      while (idx < total && (idx - done) < CONC) {
        var t = tasks[idx];
        if (t.sym !== 'XAUUSD_LOCAL') { var nw = Date.now(); if (nw - lastBt < 140) { setTimeout(tick2, 140 - (nw - lastBt)); return; } lastBt = nw; }
        idx++;
        (function (task) {
          fetchTF(task.tf, task.limit, function (err, c) {
            if (!err && c && c.length >= 60) {
              try { detectAll(c).forEach(function (pp) { pp.tf = task.tf; pp.symbol = task.sym; pp.label = symLabel(task.sym); out.push(pp); }); } catch (e) {}
            }
            done++;
            if (done >= total) { finish(); return; }
            tick2();
          }, task.sym);
        })(t);
      }
    }
    tick2();
  }
  function autoKick() {
    if (!state.auto || state.busy || state.cancel || !state.results.length || document.hidden) return;
    var _bd = document.getElementById('pfBoard'); if (!_bd || !_bd.classList.contains('open')) return; // hemat: auto-update hanya saat board terbuka
    var since = Date.now() - (state._lastAutoMs || 0);
    if (since < 30000) return;
    state._lastAutoMs = Date.now();
    loadUsdtPairs(function (pairs) {
      var chunk = [];
      // pair yang sedang dibuka di tab + 3 pair berikutnya (round-robin ringan)
      try { (window.TNTabs ? TNTabs.getTabs() : []).forEach(function (tb) { if (tb.sym !== 'XAUUSD_LOCAL' && chunk.indexOf(tb.sym) < 0) chunk.push(tb.sym); }); } catch (e) {}
      var n = state.allPairs ? Math.min(3, Math.max(0, pairs.length)) : 0;
      for (var i = 0; i < n; i++) {
        var p2 = pairs[(state.autoCursor + i) % pairs.length];
        if (p2 && chunk.indexOf(p2.sym) < 0) chunk.push(p2.sym);
      }
      state.autoCursor += n;
      chunk = ['XAUUSD_LOCAL'].concat(chunk);
      setStatus('Auto-update ' + nowStr() + ' · refresh ' + chunk.map(function (x) { return symLabel(x); }).join(', ') + '…');
      refreshSymbols(chunk, function () {
        if (state.boardOpen) renderBoard();
      });
    });
  }
  function startAuto() {
    if (autoTimer) return;
    autoTimer = setInterval(autoKick, 15000);
  }

  // ==================== SKETCH RECOGNIZER: gambar sendiri → kenali bentuknya ====================
  var elSketch = null, skCanvas = null, skCtx = null, skPts = [], skDrawing = false;
  function buildSketch() {
    elSketch = document.createElement('div');
    elSketch.id = 'pfSketch';
    elSketch.innerHTML =
      '<div class="pfs-box">' +
        '<div class="pfs-head"><span>Gambar pola yang mau dicari</span><button id="pfsClose" class="pf-icon-btn" title="Tutup">✕</button></div>' +
        '<div class="pfs-hint">Gambar bebas (oret-oretan) bentuk pola di kotak ini — misal huruf M untuk double top, atau zigzag naik-turun. System akan mengenali bentuknya lalu mencarikan pola serupa di semua pair.</div>' +
        '<canvas id="pfsCanvas" width="560" height="300"></canvas>' +
        '<div class="pfs-row">' +
          '<button id="pfsClear" class="pf-btn-ghost">↺ Ulangi</button>' +
          '<button id="pfsAnalyze" class="pf-use pfs-go">Kenali &amp; Carikan</button>' +
        '</div>' +
        '<div id="pfsResult" class="pfs-result"></div>' +
      '</div>';
    document.body.appendChild(elSketch);
    skCanvas = elSketch.querySelector('#pfsCanvas');
    skCtx = skCanvas.getContext('2d');
    function clearSk() { skPts = []; paintSk(); elSketch.querySelector('#pfsResult').innerHTML = ''; }
    function paintSk() {
      skCtx.clearRect(0, 0, skCanvas.width, skCanvas.height);
      skCtx.fillStyle = 'rgba(255,255,255,0.025)'; skCtx.fillRect(0, 0, skCanvas.width, skCanvas.height);
      skCtx.strokeStyle = 'rgba(255,255,255,0.07)'; skCtx.lineWidth = 1;
      for (var gx = 40; gx < skCanvas.width; gx += 40) { skCtx.beginPath(); skCtx.moveTo(gx, 0); skCtx.lineTo(gx, skCanvas.height); skCtx.stroke(); }
      for (var gy = 40; gy < skCanvas.height; gy += 40) { skCtx.beginPath(); skCtx.moveTo(0, gy); skCtx.lineTo(skCanvas.width, gy); skCtx.stroke(); }
      if (skPts.length < 2) return;
      skCtx.strokeStyle = '#31c7e8'; skCtx.lineWidth = 2.4; skCtx.lineJoin = 'round'; skCtx.lineCap = 'round';
      skCtx.beginPath();
      skPts.forEach(function (q, i) { if (i === 0) skCtx.moveTo(q.x, q.y); else skCtx.lineTo(q.x, q.y); });
      skCtx.stroke();
    }
    function pos(e) { var r = skCanvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * skCanvas.width / r.width, y: (e.clientY - r.top) * skCanvas.height / r.height }; }
    skCanvas.addEventListener('pointerdown', function (e) { skDrawing = true; skCanvas.setPointerCapture && skCanvas.setPointerCapture(e.pointerId); skPts = [pos(e)]; paintSk(); e.preventDefault(); });
    skCanvas.addEventListener('pointermove', function (e) { if (!skDrawing) return; var q = pos(e); var l = skPts[skPts.length - 1]; if (!l || Math.hypot(q.x - l.x, q.y - l.y) > 2.5) { skPts.push(q); paintSk(); } });
    skCanvas.addEventListener('pointerup', function () { skDrawing = false; });
    skCanvas.addEventListener('pointercancel', function () { skDrawing = false; });
    elSketch.querySelector('#pfsClear').addEventListener('click', clearSk);
    elSketch.querySelector('#pfsClose').addEventListener('click', function () { elSketch.classList.remove('open'); });
    elSketch.querySelector('#pfsAnalyze').addEventListener('click', function () {
      var res = analyzeSketchPoints(skPts).filter(function (r) { return !/elliott/i.test(r.name); });
      var box = elSketch.querySelector('#pfsResult');
      if (!res.length) { box.innerHTML = '<div class="pfs-none">Bentuk belum dikenali — coba gambar lebih jelas (zigzag/naik-turun), lalu tekan Ulangi.</div>'; return; }
      box.innerHTML = '<div class="pfs-res-title">Bentuk dikenali sebagai:</div>' + res.slice(0, 4).map(function (r, i) {
        return '<button class="pfs-chip' + (i === 0 ? ' best' : '') + '" data-name="' + esc(r.name) + '">' + esc(r.name) + ' <small>' + Math.round(r.conf) + '%</small></button>';
      }).join('') + '<div class="pfs-note">Klik salah satu untuk mencari pola itu di semua pair.</div>';
      box.querySelectorAll('.pfs-chip').forEach(function (b) {
        b.addEventListener('click', function () {
          applyPatternChoice(b.getAttribute('data-name'));
          elSketch.classList.remove('open');
        });
      });
    });
  }
  function applyPatternChoice(name) {
    // cocokkan ke opsi select (substring)
    var sel = elBoard ? elBoard.querySelector('#pfbPattern') : null;
    var optVal = '';
    if (sel) {
      var opts = [].slice.call(sel.options);
      var hit = opts.find(function (o) { return o.value && name.toLowerCase().indexOf(o.value.toLowerCase()) >= 0; });
      if (!hit) hit = opts.find(function (o) { return o.value && o.value.toLowerCase().indexOf(name.toLowerCase()) >= 0; });
      if (hit) { optVal = hit.value; sel.value = optVal; }
    }
    state.boardPattern = optVal || name;
    if (state.boardOpen) renderBoard();
    var cnt = state.results.filter(function (p) {
      if (state.onlyConf && p.status !== 'confirmed') return false;
      return String(p.name).toLowerCase().indexOf(state.boardPattern.toLowerCase()) >= 0;
    }).length;
    setStatus('Pola dicari: ' + state.boardPattern + ' → ' + cnt + ' hasil' + (cnt ? '' : ' (coba matikan filter "Sempurna" atau tekan ⟳ Scan)'));
  }
  function analyzeSketchPoints(pts) {
    if (!pts || pts.length < 6) return [];
    var arr = pts.slice().sort(function (a, b) { return a.x - b.x; });
    var minX = arr[0].x, maxX = arr[arr.length - 1].x;
    if (maxX - minX < 30) return [];
    // pivot dari goresan tangan (max screen-y kecil = puncak harga / H)
    var piv = [], K = 3;
    for (var i = K; i < arr.length - K; i++) {
      var yi = arr[i].y, isH = true, isL = true;
      for (var j = i - K; j <= i + K; j++) {
        if (j === i) continue;
        if (arr[j].y < yi) isH = false;
        if (arr[j].y > yi) isL = false;
      }
      if (isH && !isL) piv.push({ type: 'H', x: arr[i].x, price: -yi, i: i });
      else if (isL && !isH) piv.push({ type: 'L', x: arr[i].x, price: -yi, i: i });
    }
    // titik awal/akhir goresan bisa jadi puncak/lembah (tidak terdeteksi sbg pivot internal)
    if (piv.length) {
      var firstY = arr[0].y, isStartH = true, isStartL = true;
      for (var b = 1; b <= Math.min(K, arr.length - 1); b++) { if (arr[b].y < firstY) isStartH = false; if (arr[b].y > firstY) isStartL = false; }
      if (isStartH && !isStartL) piv.unshift({ type: 'H', x: arr[0].x, price: -firstY, i: 0 });
      else if (isStartL && !isStartH) piv.unshift({ type: 'L', x: arr[0].x, price: -firstY, i: 0 });
      var lastIdx2 = arr.length - 1, lastY = arr[lastIdx2].y, isEndH = true, isEndL = true;
      for (var b2 = 1; b2 <= Math.min(K, arr.length - 1); b2++) { if (arr[lastIdx2 - b2].y < lastY) isEndH = false; if (arr[lastIdx2 - b2].y > lastY) isEndL = false; }
      if (isEndH && !isEndL) piv.push({ type: 'H', x: arr[lastIdx2].x, price: -lastY, i: lastIdx2 });
      else if (isEndL && !isEndH) piv.push({ type: 'L', x: arr[lastIdx2].x, price: -lastY, i: lastIdx2 });
      piv.sort(function (a, b) { return a.i - b.i; });
    }
    // gabung pivot berdekatan (jarak x terlalu dekat) & kompres tipe sama
    var comp = [];
    piv.forEach(function (z) {
      var last = comp[comp.length - 1];
      if (last && (arr[Math.min(arr.length - 1, z.i)].x - arr[Math.min(arr.length - 1, last.i)].x) < 10) {
        if ((z.type === 'H' && z.price > last.price) || (z.type === 'L' && z.price < last.price)) comp[comp.length - 1] = z;
        return;
      }
      if (last && last.type === z.type) {
        if ((z.type === 'H' && z.price > last.price) || (z.type === 'L' && z.price < last.price)) comp[comp.length - 1] = z;
      } else comp.push(z);
    });
    if (comp.length < 3) return [];
    var prices = comp.map(function (z) { return z.price; });
    var pMax = Math.max.apply(null, prices), pMin = Math.min.apply(null, prices);
    var rng = Math.max(0.0001, pMax - pMin);
    var res = [], seen = {};
    function add(nm, sc) { if (!seen[nm]) { seen[nm] = 1; res.push({ name: nm, conf: Math.round(Math.max(50, Math.min(93, sc))), sketch: true }); } }
    function norm(x) { return Math.abs(x) / rng; }

    // --- 5 pivot terakhir: H&S / inverse ---
    if (comp.length >= 5) {
      var q = comp.slice(comp.length - 5);
      var sig5 = q.map(function (z) { return z.type; }).join('');
      if (sig5 === 'HLHLH') {
        var sh = norm(q[0].price - q[4].price);
        var hd = Math.min(q[2].price - q[0].price, q[2].price - q[4].price) / rng;
        if (hd > 0.08 && sh < 0.25 && q[2].price > q[0].price && q[2].price > q[4].price) add('Head & Shoulders', 84 - sh * 40);
      } else if (sig5 === 'LHLHL') {
        var sh2 = norm(q[0].price - q[4].price);
        var hd2 = Math.min(q[0].price - q[2].price, q[4].price - q[2].price) / rng;
        if (hd2 > 0.08 && sh2 < 0.25 && q[2].price < q[0].price && q[2].price < q[4].price) add('Inverse Head & Shoulders', 84 - sh2 * 40);
      }
    }
    // --- 3 pivot terakhir: double top/bottom ---
    if (comp.length >= 3) {
      var t3 = comp.slice(comp.length - 3);
      if (t3[0].type === 'H' && t3[1].type === 'L' && t3[2].type === 'H') {
        var eq = norm(t3[0].price - t3[2].price);
        if (eq < 0.18 && (t3[0].price - t3[1].price) / rng > 0.15) add('Double Top', 86 - eq * 110);
      } else if (t3[0].type === 'L' && t3[1].type === 'H' && t3[2].type === 'L') {
        var eq2 = norm(t3[0].price - t3[2].price);
        if (eq2 < 0.18 && (t3[1].price - t3[0].price) / rng > 0.15) add('Double Bottom', 86 - eq2 * 110);
      }
    }
    // --- triangle / wedge dari pivot (maks 8 terakhir) ---
    var seg = comp.slice(Math.max(0, comp.length - 8));
    if (seg.length >= 4) {
      var hs = seg.filter(function (z) { return z.type === 'H'; }), ls = seg.filter(function (z) { return z.type === 'L'; });
      if (hs.length >= 2 && ls.length >= 2) {
        var hx = hs[hs.length - 1].x - hs[0].x, lx = ls[ls.length - 1].x - ls[0].x;
        var sU = hx ? ((hs[hs.length - 1].price - hs[0].price) / rng) / (hx / (maxX - minX)) : 0;
        var sL = lx ? ((ls[ls.length - 1].price - ls[0].price) / rng) / (lx / (maxX - minX)) : 0;
        var th = 0.09;
        if (Math.abs(sU) <= th && sL > th) add('Ascending Triangle', 82);
        else if (Math.abs(sL) <= th && sU < -th) add('Descending Triangle', 82);
        else if (sU < -th && sL > th) add('Symmetrical Triangle', 82);
        else if (sU > th && sL > th) add(sL > sU * 1.1 ? 'Rising Wedge' : 'Ascending Channel-ish', 70);
        else if (sU < -th && sL < -th) add(Math.abs(sU) > Math.abs(sL) * 1.1 ? 'Falling Wedge' : 'Descending Channel-ish', 70);
      }
    }
    // --- harmonic 5 pivot: XABCD / Cypher ---
    if (comp.length >= 5) {
      var X = comp[comp.length - 5], A = comp[comp.length - 4], B = comp[comp.length - 3], C = comp[comp.length - 2], D = comp[comp.length - 1];
      var xa = A.price - X.price, ab = B.price - A.price, bc = C.price - B.price;
      if (Math.abs(xa) > rng * 0.12 && Math.abs(ab) > 0.001 && Math.abs(bc) > 0.001) {
        var rB = -ab / xa, rC = -bc / ab, rXD = (D.price - X.price) / xa, rXC = (C.price - X.price) / xa;
        if (rXC > 1.02 && rXC < 1.55 && rB > 0.25 && rB < 0.75) add('Cypher', 80);
        else if (rB > 0.28 && rB < 0.82 && rC > 0.28 && rC < 1.1) {
          if (Math.abs(rXD - 0.786) < 0.17) add('Gartley', 84 - Math.abs(rXD - 0.786) * 55);
          else if (Math.abs(rXD - 0.886) < 0.13) add('Bat', 82);
          else if (Math.abs(rXD - 1.27) < 0.22) add('Butterfly', 80);
          else if (Math.abs(rXD - 1.618) < 0.22) add('Crab', 80);
        }
      }
      // elliott ABC (4 pivot terakhir)
      var Q4 = comp.slice(comp.length - 4);
      var la = Math.abs(Q4[1].price - Q4[0].price), lb = Math.abs(Q4[2].price - Q4[1].price), lc = Math.abs(Q4[3].price - Q4[2].price);
      if (la > rng * 0.1 && lb / la > 0.15 && lb / la < 0.9 && lc / la > 0.65 && lc / la < 1.9 && Q4[1].type !== Q4[0].type) add('Elliott Correction', 72);
    }
    // --- elliott impulse 6 pivot ---
    if (comp.length >= 6) {
      var P6 = comp.slice(comp.length - 6);
      var up = P6[1].price > P6[0].price;
      var w1 = Math.abs(P6[1].price - P6[0].price), w2 = Math.abs(P6[2].price - P6[1].price), w3 = Math.abs(P6[3].price - P6[2].price), w4 = Math.abs(P6[4].price - P6[3].price), w5 = Math.abs(P6[5].price - P6[4].price);
      var zig = up ? (P6[0].type === 'L' && P6[1].type === 'H' && P6[2].type === 'L' && P6[3].type === 'H' && P6[4].type === 'L' && P6[5].type === 'H')
                   : (P6[0].type === 'H' && P6[1].type === 'L' && P6[2].type === 'H' && P6[3].type === 'L' && P6[4].type === 'H' && P6[5].type === 'L');
      if (zig && w2 < w1 * 1.1 && w3 > Math.max(w1, w2) * 0.65 && w5 > rng * 0.08) add('Elliott Impulse', 76);
    }
    res.sort(function (a, b) { return b.conf - a.conf; });
    return res;
  }
  function openSketch() {
    if (!elSketch) buildSketch();
    elSketch.classList.add('open');
    elSketch.querySelector('#pfsResult').innerHTML = '';
    skPts = []; if (skCtx) skCtx.clearRect(0, 0, skCanvas.width, skCanvas.height);
    if (skCtx) { skCtx.fillStyle = 'rgba(255,255,255,0.025)'; skCtx.fillRect(0, 0, skCanvas.width, skCanvas.height); }
  }

  function init() {
    loadStoredResults();
    buildUI();
    buildBoard();
    injectTabBtn();
    try {
      var tb = document.getElementById('chartTabs');
      if (tb) {
        new MutationObserver(function () { injectTabBtn(); }).observe(tb, { childList: true });
        tb.addEventListener('click', function (e) {
          if (state.boardOpen && e.target.closest && e.target.closest('.ctab') && !e.target.closest('#pfTabBtn')) closeBoard();
        }, true);
      }
    } catch (e) {}
    ensureOverlay();
    requestAnimationFrame(tickOverlay);
    startAuto();
    window.TNPatterns = {
      open: openPanel, close: closePanel, rescan: runScan,
      getResults: function () { return state.results.slice(); },
      detectAll: detectAll, findSwings: findSwings,
      analyzeSketchPoints: analyzeSketchPoints, refreshSymbols: refreshSymbols, autoKick: autoKick, saveResults: saveResults
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
