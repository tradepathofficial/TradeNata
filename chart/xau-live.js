/* ============================================================
   TradeNata · XAUUSD LIVE FEED (spot XAU/USD — tanpa token kripto)
   - Harga tick live : Swissquote XAU/USD (forex-data-feed) via /api/gold/ticks, poll 0.8 dtk
   - OHLC M1 lengkap : Yahoo GC=F 1m (futures emas) digeser basis ke level spot Swissquote
                       + bar berjalan dibangun dari tick spot sesi ini  → /api/gold/m1
   - Tidak memakai XAUT/USDT Bittime sama sekali.
   ============================================================ */
(function () {
  'use strict';
  if (!window.TN) return;
  var TN = window.TN;
  var POLL_MS = 800;
  var KLINE_MS = 20000;
  var KEY = 'tradenata_xau_live_v1';
  var state = {
    on: true, timer: null, busy: false, lastPx: null, err: '', pill: null,
    dir: 0, flash: 0, lastKlineSync: 0, kbusy: false, cur: null, src: '',
    syncedRef: null, syncedTf: '', syncedSym: '', klineSynced: false, gapSynced: false
  };
  state.on = true; // live selalu aktif saat halaman dibuka

  function isXau() { return TN.state && TN.state.symbol === 'XAUUSD_LOCAL'; }
  function tfSec() { return (TN.TF_SECONDS && TN.TF_SECONDS[TN.state.tf]) || 60; }
  function fmtPx(v) { try { return TN.fmtPrice ? TN.fmtPrice(v) : Number(v).toFixed(2); } catch (e) { return String(v); } }

  function ensurePill() {
    if (state.pill) return state.pill;
    var el = document.createElement('button');
    el.id = 'xauLiveBtn';
    el.type = 'button';
    el.innerHTML = '<span class="xl-dot"></span><span class="xl-txt">XAU LIVE</span><span class="xl-px"></span>';
    el.title = 'Live feed XAU/USD spot (Swissquote) + OHLC emas (Yahoo GC=F)';
    el.addEventListener('click', function () {
      state.on = !state.on;
      try { localStorage.setItem(KEY, state.on ? '1' : '0'); } catch (e) {}
      paintPill();
      if (state.on) start(); else stop();
    });
    var st = TN.chartStage || document.getElementById('chartStage') || document.body;
    st.appendChild(el);
    var css = document.createElement('style');
    css.textContent = '#xauLiveBtn{position:absolute;top:10px;right:236px;z-index:26;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;cursor:pointer;border:1px solid rgba(52,211,153,.45);background:rgba(11,13,18,.82);color:#d1fae5;font:700 11.5px "JetBrains Mono",monospace;letter-spacing:.04em;backdrop-filter:blur(6px);}' +
      '#xauLiveBtn .xl-dot{width:7px;height:7px;border-radius:50%;background:#6b7280;}' +
      '#xauLiveBtn.on .xl-dot{background:#34d399;box-shadow:0 0 0 4px rgba(52,211,153,.22);animation:xlPulse 1.6s infinite;}' +
      '#xauLiveBtn .xl-px{color:#8ee6f7;font-weight:700;}' +
      '#xauLiveBtn.off{border-color:rgba(255,255,255,.18);color:#9aa4b2;}' +
      '#xauLiveBtn.tick-up{border-color:rgba(52,211,153,.9);box-shadow:0 0 0 4px rgba(52,211,153,.18);}' +
      '#xauLiveBtn.tick-dn{border-color:rgba(248,113,113,.9);box-shadow:0 0 0 4px rgba(248,113,113,.18);}' +
      '#xauLiveBtn.tick-up .xl-px{color:#34d399;}#xauLiveBtn.tick-dn .xl-px{color:#f87171;}' +
      '@keyframes xlPulse{0%{box-shadow:0 0 0 0 rgba(52,211,153,.4)}70%{box-shadow:0 0 0 7px rgba(52,211,153,0)}100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}}' +
      'body.light #xauLiveBtn{background:rgba(255,255,255,.92);color:#065f46;}';
    document.head.appendChild(css);
    state.pill = el;
    return el;
  }
  function paintPill() {
    var el = ensurePill();
    el.style.display = isXau() ? 'inline-flex' : 'none';
    el.classList.toggle('on', state.on);
    el.classList.toggle('off', !state.on);
    var px = el.querySelector('.xl-px'), tx = el.querySelector('.xl-txt');
    if (tx) tx.textContent = state.on ? 'XAU LIVE' : 'XAU OFF';
    if (px) {
      if (!state.on) px.textContent = '';
      else if (state.lastPx == null) px.textContent = '\u2026';
      else px.textContent = fmtPx(state.lastPx) + (state.dir === 1 ? ' \u25B2' : (state.dir === -1 ? ' \u25BC' : ''));
    }
    if (state.on) {
      el.classList.toggle('tick-up', state.dir === 1 && (Date.now() - (state.flash || 0)) < 3500);
      el.classList.toggle('tick-dn', state.dir === -1 && (Date.now() - (state.flash || 0)) < 3500);
    }
    el.title = state.on
      ? 'Live: ' + fmtPx(state.lastPx || 0) + ' (spot XAU/USD \u00b7 ' + (state.src || 'swissquote') + ') \u2014 OHLC emas Yahoo GC=F + tick spot \u00b7 klik untuk OFF'
      : 'Live feed mati \u2014 klik untuk nyalakan';
  }

  function seriesUpdate(barRow) {
    var shiftSec = TN.state.tzHours * 3600;
    var t = barRow[0] + shiftSec;
    try {
      TN.candleSeries.update({ time: t, open: barRow[1], high: barRow[2], low: barRow[3], close: barRow[4] });
      if (TN.state.showVol) TN.volumeSeries.update({ time: t, value: barRow[5] || 0, color: barRow[4] >= barRow[1] ? 'rgba(34,197,94,0.28)' : 'rgba(239,68,68,0.28)' });
    } catch (e) {}
  }
  function mergeIntoRaw(barRow) {
    if (!isXau()) return { isNew: false, bar: null };
    var raw = TN.state.rawCandles;
    if (!raw || !raw.length) return { isNew: false, bar: null };
    var last = raw[raw.length - 1];
    var isNew = false, out;
    if (barRow[0] > last[0]) {
      raw.push(barRow);
      TN.state.totalInFile = raw.length;
      TN.state.maxFileTime = barRow[0];
      isNew = true;
      out = barRow;
    } else if (barRow[0] === last[0]) {
      out = [last[0], last[1], Math.max(last[2], barRow[2]), Math.min(last[3], barRow[3]), barRow[4], barRow[5] || last[5]];
      raw[raw.length - 1] = out;
    } else {
      return { isNew: false, bar: null };
    }
    return { isNew: isNew, bar: out };
  }
  function afterWrite(out, isNew, prevLen) {
    var shiftSec = TN.state.tzHours * 3600;
    var t = out[0] + shiftSec;
    var raw = TN.state.rawCandles;
    if (TN.syncLiveBarMap) TN.syncLiveBarMap(out, t, raw.length - 1);
    seriesUpdate(out);
    if (isNew) {
      try {
        var lr = TN.chart.timeScale().getVisibleLogicalRange();
        if (lr && lr.to >= prevLen - 2) TN.chart.timeScale().setVisibleLogicalRange({ from: lr.from + 1, to: lr.to + 1 });
      } catch (e) {}
    }
    if (TN.updateHUD) TN.updateHUD(out, t);
    if (TN.updateStatusBar) TN.updateStatusBar();
  }

  var _recomputeTimer = null;
  function scheduleRecompute() {
    if (_recomputeTimer) return;
    _recomputeTimer = setTimeout(function () {
      _recomputeTimer = null;
      if (window.TNPine && window.TNPine.recomputeLive) window.TNPine.recomputeLive();
      if (window.TNDraw && window.TNDraw.requestDraw) window.TNDraw.requestDraw();
    }, 300);
  }

  function isMarketMin(t) { var d = new Date(t * 1000), dw = d.getUTCDay(), h = d.getUTCHours() + d.getUTCMinutes() / 60; if (dw === 6) return false; if (dw === 0 && h < 22) return false; if (dw === 5 && h >= 21) return false; return true; }
  function countMarketMins(t1, t2) { var c = 0; for (var t = t1 + 60; t < t2; t += 60) { if (isMarketMin(t)) c++; } return c; }

  function aggregateM1(m1, sec) {
    var map = {}, keys = [];
    for (var i = 0; i < m1.length; i++) {
      var bar = m1[i];
      var t = bar[0];
      var b = Math.floor(t / sec) * sec;
      if (sec >= 86400 && b < Math.floor(Date.now() / 1000 / 86400) * 86400) continue;
      if (!isMarketMin(t)) continue;
      if (!map[b]) { map[b] = [b, bar[1], bar[2], bar[3], bar[4], bar[5] || 0]; keys.push(b); }
      else {
        var m = map[b];
        if (bar[2] > m[2]) m[2] = bar[2];
        if (bar[3] < m[3]) m[3] = bar[3];
        m[4] = bar[4]; m[5] += bar[5] || 0;
      }
    }
    keys.sort(function (a, b) { return a - b; });
    return keys.map(function (k) { return map[k]; });
  }

  function syncFromMarket(cb) {
    if (state.kbusy || TN.replay.active) { if (cb) cb(); return; }
    if (!isXau()) { if (cb) cb(); return; }
    var raw0 = TN.state.rawCandles || [];
    if (!raw0.length) { if (cb) cb(); return; }
    state.kbusy = true;
    var rawNow = raw0;
    var gapInRaw = rawNow.length > 1 && countMarketMins(rawNow[rawNow.length - 2][0], rawNow[rawNow.length - 1][0]) * 60 > tfSec() * 1.5;
    var needFull = !state.klineSynced || state.syncedTf !== TN.state.tf || state.syncedSym !== TN.state.symbol || !state.gapSynced || gapInRaw;
    var sinceT = Math.max(0, rawNow[rawNow.length - 1][0] - (needFull ? 14 * 86400 : 3600));
    fetch('/api/gold/m1?since=' + sinceT + '&_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        state.kbusy = false;
        if (!isXau()) { if (cb) cb(); return; }
        var m1 = (d && d.bars) || [];
        if (!m1.length) { if (cb) cb(); return; }
        var sec = tfSec();
        var bars = aggregateM1(m1, sec);
        var raw = TN.state.rawCandles || [];
        if (!raw.length) { if (cb) cb(); return; }
        var rawLastT = raw[raw.length - 1][0];
        var prevT = raw.length > 1 ? raw[raw.length - 2][0] : 0;
        var added = 0, prevLen0 = raw.length, gapAdded = 0;
        if (countMarketMins(prevT, rawLastT) * 60 > sec * 1.5) {
          var gapBars = [];
          for (var gi = 0; gi < bars.length; gi++) { var gb = bars[gi]; if (gb[0] > prevT && gb[0] < rawLastT) gapBars.push(gb); }
          if (gapBars.length) {
            Array.prototype.splice.apply(raw, [raw.length - 1, 0].concat(gapBars));
            TN.state.totalInFile = raw.length;
            gapAdded = gapBars.length;
          }
        }
        for (var i = 0; i < bars.length; i++) {
          var b = bars[i];
          if (b[0] < rawLastT) continue;
          var res = mergeIntoRaw(b);
          if (res.bar) { seriesUpdate(res.bar); if (res.isNew) added++; }
        }
        if (gapAdded) { try { TN.renderSeries(true); } catch (e) {} }
        if (added) {
          var last = raw[raw.length - 1];
          var shiftSec = TN.state.tzHours * 3600;
          if (TN.syncLiveBarMap) TN.syncLiveBarMap(last, last[0] + shiftSec, raw.length - 1);
          if (TN.updateHUD) TN.updateHUD(last, last[0] + shiftSec);
          if (TN.updateStatusBar) TN.updateStatusBar();
          try {
            var lr = TN.chart.timeScale().getVisibleLogicalRange();
            if (lr && lr.to >= prevLen0 - 2) TN.chart.timeScale().setVisibleLogicalRange({ from: lr.from + added, to: lr.to + added });
          } catch (e) {}
        }
        state.lastKlineSync = Date.now(); state.klineSynced = true; if (needFull) state.gapSynced = true;
        state.syncedRef = TN.state.rawCandles; state.syncedTf = TN.state.tf; state.syncedSym = TN.state.symbol;
        if (bars.length) {
          var lastB = bars[bars.length - 1];
          state.cur = { bucket: lastB[0], o: lastB[1], h: lastB[2], l: lastB[3], c: lastB[4] };
        }
        scheduleRecompute();
        paintPill();
        if (cb) cb();
      })
      .catch(function () { state.kbusy = false; if (cb) cb(); });
  }

  function applyTick(px, tickT) {
    if (!isXau()) return;
    var sec = tfSec();
    var bucket = Math.floor(tickT / sec) * sec;
    var raw = TN.state.rawCandles || [];
    if (!raw.length) return;
    var exist = raw[raw.length - 1];
    var cur = state.cur;
    if (!cur || cur.bucket !== bucket) {
      var o = (exist && exist[0] === bucket) ? exist[1] : px;
      cur = { bucket: bucket, o: o, h: px, l: px, c: px };
      state.cur = cur;
    } else {
      if (px > cur.h) cur.h = px;
      if (px < cur.l) cur.l = px;
      cur.c = px;
    }
    var barRow = [bucket, cur.o, cur.h, cur.l, cur.c, (exist && exist[0] === bucket) ? exist[5] : 0];
    var prevLen = raw.length;
    var res = mergeIntoRaw(barRow);
    if (res.bar) { afterWrite(res.bar, res.isNew, prevLen); scheduleRecompute(); }
  }

  function poll() {
    if (!state.on || state.busy) return;
    if (!isXau() || document.hidden || TN.replay.active) return;
    state.busy = true;
    fetch('/api/gold/ticks?_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        state.busy = false;
        if (!isXau() || !state.on) return;
        if (!d || (!(d.spot > 0) && !(d.alt > 0))) { state.err = (d && d.error) || 'no price'; return; }
        state.err = '';
        var spot = d.spot > 0 ? d.spot : null, alt = d.alt > 0 ? d.alt : null, px = null;
        if (spot != null && d.spotSrc === 'swissquote') { px = spot; state.src = 'swissquote XAU/USD'; }
        else if (spot != null) { px = spot; state.src = 'gold-api.com XAU spot'; }
        else if (alt != null) { px = alt; state.src = 'alt ' + (d.altSrc || ''); }
        if (!(px > 0)) return;
        var prevPx = state.lastPx;
        if (prevPx != null && px !== prevPx) { state.dir = px > prevPx ? 1 : -1; state.flash = Date.now(); }
        state.lastPx = px;
        var tickT = Math.floor(Date.now() / 1000);
        var bucketNow = Math.floor(tickT / tfSec()) * tfSec();
        var rawArr = TN.state.rawCandles;
        if (state.syncedRef && state.syncedRef !== rawArr) state.gapSynced = false;
        var gapRaw = rawArr.length > 1 && countMarketMins(rawArr[rawArr.length - 2][0], rawArr[rawArr.length - 1][0]) * 60 > tfSec() * 1.5;
        var needSync = !state.lastKlineSync || (Date.now() - state.lastKlineSync) > KLINE_MS || !state.cur || !state.gapSynced || gapRaw ||
          state.syncedRef !== rawArr || state.syncedTf !== TN.state.tf || state.syncedSym !== TN.state.symbol ||
          (state.cur.bucket !== bucketNow && (Date.now() - state.lastKlineSync) > 3000);
        if (needSync) {
          syncFromMarket(function () { try { applyTick(px, tickT); paintPill(); } catch (e) {} });
        } else {
          applyTick(px, tickT);
          paintPill();
        }
      })
      .catch(function (e) { state.busy = false; state.err = String(e && e.message || e); });
  }

  function start() { if (state.timer) return; poll(); state.timer = setInterval(poll, POLL_MS); paintPill(); }
  function stop() { if (state.timer) { clearInterval(state.timer); state.timer = null; } paintPill(); }

  var _lastSym = '', _lastTf = '';
  setInterval(function () {
    var sym = TN.state && TN.state.symbol, tf = TN.state && TN.state.tf;
    if (sym !== _lastSym || tf !== _lastTf) {
      _lastSym = sym; _lastTf = tf;
      state.cur = null; state.lastKlineSync = 0;
      paintPill();
      if (state.on && isXau()) { syncFromMarket(); }
    }
  }, 500);
  paintPill();
  window.addEventListener('load', function () { paintPill(); if (state.on) start(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && state.on) { poll(); } });
  window.addEventListener('focus', function () { if (state.on) poll(); });
  if (state.on) start();
  window.TNXauLive = {
    isOn: function () { return state.on; },
    setOn: function (v) { state.on = !!v; try { localStorage.setItem(KEY, state.on ? '1' : '0'); } catch (e) {} if (state.on) start(); else stop(); paintPill(); },
    poll: poll, syncFromMarket: syncFromMarket, state: state
  };
})();
