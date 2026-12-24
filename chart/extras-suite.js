/* ============================================================
   TradeNata · EXTRAS SUITE (adaptasi fitur Trawangan Terminal)
   - Price Alerts (alertService): garis alert di chart (hline), bunyi chime
     TNChime.play(), toast, Notification API
   - Range Preset Bar (rangePresetService): 1D 5D 1M 3M 6M 1Y ALL
   - World Clock & Market Session strip (worldClockService/marketSessionService)
   - CSV Export (chartCsvExportService) + Snapshot PNG (chartSnapshotService)
   - Shortcut / Gesture Cheatsheet (ShortcutCheatsheetModal)
   - Tab "Tampilan": Typography (UI/ Mono fonts), Density, toggle widget
   ============================================================ */
(function () {
  'use strict';
  if (!window.TN) return;
  var TN = window.TN;
  var AKEY = 'tradenata_alerts_v1', UKEY = 'tradenata_ui_v1';
  var UI_FONTS = [{ id: 'Inter', label: 'Inter (default tradenata.com)' }, { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans' }, { id: 'Roboto', label: 'Roboto' }, { id: 'System', label: 'System Default (Segoe UI)' }, { id: 'Outfit', label: 'Outfit (heading lama)' }];
  var MONO_FONTS = [{ id: 'JetBrains Mono', label: 'JetBrains Mono (default)' }, { id: 'Fira Code', label: 'Fira Code' }, { id: 'Consolas', label: 'Consolas' }, { id: 'monospace', label: 'Monospace sistem' }];
  var DENSITIES = [{ id: 'compact', label: 'Compact' }, { id: 'regular', label: 'Regular' }, { id: 'comfortable', label: 'Comfortable' }];

  var ui = { uiFont: 'Inter', monoFont: 'JetBrains Mono', density: 'regular', showRange: true, showSessions: true, showAlertBtn: true };
  try { var u = JSON.parse(localStorage.getItem(UKEY) || 'null'); if (u) Object.keys(ui).forEach(function (k) { if (typeof u[k] !== 'undefined') ui[k] = u[k]; }); } catch (e) {}
  function saveUi() { try { localStorage.setItem(UKEY, JSON.stringify(ui)); } catch (e) {} }

  var alerts = [];
  try { var a = JSON.parse(localStorage.getItem(AKEY) || '[]'); if (Array.isArray(a)) alerts = a; } catch (e) {}
  function saveAlerts() { try { localStorage.setItem(AKEY, JSON.stringify(alerts)); } catch (e) {} }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function curSym() { return (window.TNDraw && TNDraw.currentSymbol) ? TNDraw.currentSymbol() : (TN.state.symbol || 'XAUUSD_LOCAL'); }
  function lastPrice() {
    if (window.TNXauLive && TNXauLive.state && TNXauLive.state.lastPx != null && curSym() === 'XAUUSD_LOCAL') return TNXauLive.state.lastPx;
    var c = TN.getActiveCandles ? TN.getActiveCandles() : [];
    return c.length ? c[c.length - 1][4] : null;
  }

  function ensureCss() {
    if (document.getElementById('tnx') ) return;
    var st = document.createElement('style'); st.id = 'tnxCss';
    st.textContent = [
      '#tnAlertBtn,#tnDock{position:absolute;z-index:27;font-family:inherit;}',
      '#tnAlertBtn{top:44px;right:236px;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;cursor:pointer;border:1px solid var(--border-subtle);background:var(--glass-card);color:var(--text-body);font:700 11.5px "JetBrains Mono",monospace;backdrop-filter:blur(6px);}',
      '#tnAlertBtn:hover{border-color:var(--cyan);color:var(--text-primary);}',
      '#tnAlertBtn.on{border-color:var(--gold);color:var(--gold);}',
      '#tnAlertBtn .cnt{background:var(--gold);color:#111;border-radius:999px;padding:0 5px;font-size:10px;}',
      '#tnAlertPanel{position:absolute;top:78px;right:236px;width:300px;max-height:60%;overflow:auto;z-index:40;background:var(--glass-dock);border:1px solid var(--border-hover);border-radius:12px;padding:10px;box-shadow:0 18px 44px rgba(0,0,0,.45);backdrop-filter:blur(12px);display:none;color:var(--text-body);}',
      '#tnAlertPanel.open{display:block;}',
      '#tnAlertPanel .ah{display:flex;justify-content:space-between;align-items:center;font:800 12.5px inherit;color:var(--text-primary);margin-bottom:8px;}',
      '#tnAlertPanel .ah button{background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:14px;}',
      '#tnAlertPanel .af{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;}',
      '#tnAlertPanel input,#tnAlertPanel select{background:var(--bg-elevated);border:1px solid var(--border-subtle);color:var(--text-primary);border-radius:8px;padding:6px 8px;font:600 12px inherit;outline:none;min-width:0;}',
      '#tnAlertPanel .add{grid-column:1/-1;padding:7px;border-radius:8px;border:1px solid var(--gold);background:transparent;color:var(--gold);font:700 12px inherit;cursor:pointer;}',
      '#tnAlertPanel .add:hover{background:rgba(245,158,11,.12);}',
      '#tnAlertPanel .al{display:flex;align-items:center;gap:8px;padding:7px 8px;border:1px solid var(--border-subtle);border-radius:9px;margin-bottom:6px;font-size:12px;}',
      '#tnAlertPanel .al.trg{opacity:.75;border-color:var(--emerald);}',
      '#tnAlertPanel .al .dot{width:8px;height:8px;border-radius:50%;background:var(--gold);flex:none;}',
      '#tnAlertPanel .al.trg .dot{background:var(--emerald);}',
      '#tnAlertPanel .al .p{font:700 12px "JetBrains Mono",monospace;color:var(--text-primary);}',
      '#tnAlertPanel .al .n{flex:1;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#tnAlertPanel .al .x{background:none;border:none;color:var(--text-muted);cursor:pointer;padding:2px 4px;}',
      '#tnAlertPanel .al .x:hover{color:var(--crimson);}',
      '#tnAlertPanel .empty{color:var(--text-muted);font-size:11.5px;padding:8px 2px;}',
      '#tnDock{left:12px;bottom:42px;display:flex;flex-direction:column;gap:6px;align-items:flex-start;pointer-events:none;}',
      '#tnDock>*{pointer-events:auto;}',
      '.tn-dockrow{display:inline-flex;align-items:center;gap:5px;padding:4px 6px;border-radius:9px;background:var(--glass-card);border:1px solid var(--border-subtle);backdrop-filter:blur(8px);}',
      '.tn-rb{padding:4px 9px;border-radius:7px;border:none;background:transparent;color:var(--text-muted);font:700 11px inherit;cursor:pointer;}',
      '.tn-rb:hover{background:var(--capsule-bg);color:var(--text-primary);}',
      '.tn-sess{display:inline-flex;align-items:center;gap:5px;font:700 10.5px "JetBrains Mono",monospace;color:var(--text-muted);padding:0 4px;}',
      '.tn-sess i{width:7px;height:7px;border-radius:50%;background:#64748b;display:inline-block;}',
      '.tn-sess.open i{background:var(--emerald);box-shadow:0 0 0 3px rgba(16,185,129,.18);}',
      '.tn-sess.open{color:var(--text-primary);}',
      '.tn-tool{padding:4px 8px;border-radius:7px;border:none;background:transparent;color:var(--text-muted);font:700 11px inherit;cursor:pointer;}',
      '.tn-tool:hover{background:var(--capsule-bg);color:var(--text-primary);}',
      '#tnToastWrap{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;}',
      '.tn-toast{background:rgba(15,23,42,.95);color:#e2e8f0;border:1px solid var(--gold);border-left:4px solid var(--gold);padding:10px 16px;border-radius:10px;font:700 12.5px inherit;box-shadow:0 12px 34px rgba(0,0,0,.5);animation:tnToastIn .22s ease-out;}',
      '.tn-toast.ok{border-color:var(--emerald);border-left-color:var(--emerald);}',
      '@keyframes tnToastIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}',
      '#tnCheatBackdrop{position:fixed;inset:0;z-index:9998;background:rgba(2,6,16,.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;}',
      '.tn-cheat{width:min(760px,92vw);max-height:84vh;overflow:auto;background:var(--bg-elevated);border:1px solid var(--border-hover);border-radius:14px;padding:18px 20px;color:var(--text-body);}',
      '.tn-cheat h3{margin:0 0 4px;font-size:17px;color:var(--text-primary);}',
      '.tn-cheat .sub{font-size:12px;color:var(--text-muted);margin-bottom:14px;}',
      '.tn-cheat .cols{display:grid;grid-template-columns:1fr 1fr;gap:14px;}',
      '.tn-cheat h4{margin:10px 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--cyan);}',
      '.tn-cheat .row{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed var(--border-subtle);font-size:12px;}',
      '.tn-cheat kbd{background:var(--capsule-bg);border:1px solid var(--border-subtle);border-radius:6px;padding:1px 7px;font:700 11px "JetBrains Mono",monospace;color:var(--text-primary);white-space:nowrap;}',
      '.tn-cheat .close{float:right;background:none;border:none;color:var(--text-muted);font-size:18px;cursor:pointer;}',
      '.tnx-wrap{padding:2px 2px 18px;display:flex;flex-direction:column;gap:12px;color:var(--text-body);}',
      '.tnx-head{font-size:15px;font-weight:800;color:var(--text-primary);}',
      '.tnx-sub{font-size:12px;color:var(--text-muted);line-height:1.5;}',
      '.tnx-block{border:1px solid var(--border-subtle);border-radius:12px;padding:12px;background:var(--capsule-bg);}',
      '.tnx-title{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px;}',
      '.tnx-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;}',
      '.tnx-lbl{font-size:12.5px;font-weight:600;}',
      '.tnx-sel{background:var(--bg-elevated);border:1px solid var(--border-subtle);color:var(--text-primary);border-radius:8px;padding:6px 9px;font:600 12px inherit;outline:none;}',
      '.tnx-chip{padding:6px 11px;border-radius:999px;border:1px solid var(--border-subtle);background:transparent;color:var(--text-muted);font:700 11.5px inherit;cursor:pointer;}',
      '.tnx-chip.active{background:var(--capsule-bg);color:var(--text-primary);border-color:var(--cyan);}',
      '.tnx-btn{padding:8px 13px;border-radius:9px;border:1px solid var(--border-subtle);background:var(--bg-elevated);color:var(--text-primary);font:700 12.5px inherit;cursor:pointer;}',
      '.tnx-btn:hover{border-color:var(--cyan);}',
      'body.tn-compact .tb-bar,body.tn-compact #topbar{padding-top:0;padding-bottom:0;}',
      'body.tn-compact .set-tab{padding-top:4px;padding-bottom:4px;}'
    ].join('');
    document.head.appendChild(st);
  }

  // ---------- toast ----------
  function toast(msg, ok) {
    var wrap = document.getElementById('tnToastWrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.id = 'tnToastWrap'; document.body.appendChild(wrap); }
    var el = document.createElement('div'); el.className = 'tn-toast' + (ok ? ' ok' : ''); el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () { try { el.remove(); } catch (e) {} }, 6000);
  }

  // ---------- ALERTS ----------
  function alertDrawingsSync() {
    var D = window.TNDraw; if (!D || !D.drawState) return;
    var sym = curSym();
    var list = D.drawState.drawings;
    // buang drawing alert lama
    for (var i = list.length - 1; i >= 0; i--) if (list[i].autoAlert) list.splice(i, 1);
    alerts.forEach(function (al) {
      if (al.symbol !== sym) return;
      var cfg = {};
      try { cfg = JSON.parse(JSON.stringify(D.makeDefaultCfg('hline'))); } catch (e) { cfg = {}; }
      cfg.color = al.triggered ? '#22c55e' : '#f59e0b';
      cfg.width = 1; cfg.dash = 'dashed';
      list.push({ id: 'alert_' + al.id, autoAlert: true, symbol: sym, type: 'hline', points: [{ t: al.createdAt || Math.floor(Date.now() / 1000), price: al.price }], cfg: cfg });
    });
    try { D.requestDraw(); } catch (e) {}
  }
  function addAlert(price, dir, note) {
    var p = Number(price); if (!(p > 0)) return;
    alerts.push({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), symbol: curSym(), price: p, dir: dir === 'below' ? 'below' : 'above', note: note || '', triggered: false, createdAt: Math.floor(Date.now() / 1000) });
    saveAlerts(); alertDrawingsSync(); renderAlertPanel();
  }
  function removeAlert(id) { alerts = alerts.filter(function (x) { return x.id !== id; }); saveAlerts(); alertDrawingsSync(); renderAlertPanel(); }
  function rearmAlert(id) { alerts.forEach(function (x) { if (x.id === id) { x.triggered = false; delete x.triggeredAt; } }); saveAlerts(); alertDrawingsSync(); renderAlertPanel(); }
  function bellBadge() {
    var b = document.getElementById('tnAlertBtn'); if (!b) return;
    var n = alerts.filter(function (x) { return x.symbol === curSym() && !x.triggered; }).length;
    b.classList.toggle('on', n > 0);
    if (window.TNPolish && window.TNPolish.refreshBell) { window.TNPolish.refreshBell(); return; }
    b.innerHTML = (n ? '<span class="cnt">' + n + '</span>' : '');
    b.title = 'Price Alerts (' + n + ' aktif) — klik buka panel';
  }
  function renderAlertPanel() {
    var p = document.getElementById('tnAlertPanel'); if (!p) return;
    var sym = curSym(); var lp = lastPrice();
    var rows = alerts.filter(function (x) { return x.symbol === sym; }).map(function (x) {
      var dirTxt = x.dir === 'above' ? '▲ tembus ke atas' : '▼ tembus ke bawah';
      return '<div class="al' + (x.triggered ? ' trg' : '') + '"><span class="dot"></span>' +
        '<span class="p">' + (TN.fmtPrice ? TN.fmtPrice(x.price) : x.price) + '</span>' +
        '<span class="n">' + dirTxt + (x.note ? ' · ' + esc(x.note) : '') + (x.triggered ? ' · ✓ terpicu' : '') + '</span>' +
        (x.triggered ? '<button class="x" data-rearm="' + x.id + '" title="Aktifkan lagi">↻</button>' : '') +
        '<button class="x" data-del="' + x.id + '" title="Hapus alert">✕</button></div>';
    }).join('');
    p.innerHTML = '<div class="ah"><span>Price Alerts · ' + esc(sym) + '</span><button id="tnAlertClose">✕</button></div>' +
      '<div class="af">' +
        '<input id="tnAlertPrice" type="number" step="any" placeholder="Harga" value="' + (lp != null ? Number(lp).toFixed(2) : '') + '">' +
        '<select id="tnAlertDir"><option value="above">▲ Harga naik ke atas</option><option value="below">▼ Harga turun ke bawah</option></select>' +
        '<input id="tnAlertNote" style="grid-column:1/-1" placeholder="Catatan (opsional)">' +
        '<button class="add" id="tnAlertAdd">＋ Tambah Alert</button>' +
      '</div>' +
      (rows || '<div class="empty">Belum ada alert untuk ' + esc(sym) + '. Alert berbunyi chime + toast saat harga tembus level (dicek tiap 0.5 dtk dari harga live/candle terakhir).</div>');
    p.querySelector('#tnAlertClose').addEventListener('click', function () { p.classList.remove('open'); });
    p.querySelector('#tnAlertAdd').addEventListener('click', function () {
      addAlert(p.querySelector('#tnAlertPrice').value, p.querySelector('#tnAlertDir').value, p.querySelector('#tnAlertNote').value.trim());
    });
    p.querySelectorAll('[data-del]').forEach(function (b) { b.addEventListener('click', function () { removeAlert(b.dataset.del); }); });
    p.querySelectorAll('[data-rearm]').forEach(function (b) { b.addEventListener('click', function () { rearmAlert(b.dataset.rearm); }); });
    bellBadge();
  }
  function checkAlerts() {
    var sym = curSym(); var px = lastPrice(); if (px == null) return;
    var changed = false;
    alerts.forEach(function (al) {
      if (al.triggered || al.symbol !== sym) return;
      var hit = al.dir === 'above' ? px >= al.price : px <= al.price;
      if (!hit) return;
      al.triggered = true; al.triggeredAt = Date.now(); changed = true;
      var ps = TN.fmtPrice ? TN.fmtPrice(al.price) : al.price;
      var msg = 'Alert ' + sym + ' @ ' + ps + (al.dir === 'above' ? ' — harga tembus KE ATAS' : ' — harga tembus KE BAWAH') + (al.note ? ' · ' + al.note : '');
      toast(msg, true);
      try { if (window.TNChime) window.TNChime.play(); } catch (e) {}
      try { if (window.Notification && Notification.permission === 'granted') new Notification('TradeNata Alert', { body: msg }); } catch (e) {}
    });
    if (changed) { saveAlerts(); alertDrawingsSync(); renderAlertPanel(); }
  }

  // ---------- RANGE PRESETS (rangePresetService) ----------
  var RANGES = [['1D', 86400], ['5D', 5 * 86400], ['1M', 30 * 86400], ['3M', 90 * 86400], ['6M', 180 * 86400], ['1Y', 365 * 86400], ['ALL', 0]];
  function applyRange(sec) {
    var rows = TN.getActiveCandles ? TN.getActiveCandles() : [];
    var n = rows.length; if (!n) return;
    var ts = TN.chart.timeScale();
    if (!sec) { ts.fitContent(); return; }
    var tf = (TN.TF_SECONDS && TN.TF_SECONDS[TN.state.tf]) || 60;
    var bars = Math.max(10, Math.round(sec / tf));
    var from = Math.max(0, n - bars);
    ts.setVisibleLogicalRange({ from: from, to: n + 2 });
  }

  // ---------- WORLD CLOCK & SESSIONS ----------
  var SESSIONS = [
    { id: 'SYD', name: 'Sydney', tz: 'Australia/Sydney', open: 21, close: 6 },
    { id: 'TYO', name: 'Tokyo', tz: 'Asia/Tokyo', open: 0, close: 9 },
    { id: 'LDN', name: 'London', tz: 'Europe/London', open: 7, close: 16 },
    { id: 'NYC', name: 'New York', tz: 'America/New_York', open: 12, close: 21 }
  ];
  function sessionOpen(s, now) {
    var day = now.getUTCDay(); if (day === 6) return false; if (day === 0 && now.getUTCHours() < 21) return false;
    if (day === 5 && now.getUTCHours() >= 21) return false;
    var h = now.getUTCHours() + now.getUTCMinutes() / 60;
    return (s.open < s.close) ? (h >= s.open && h < s.close) : (h >= s.open || h < s.close);
  }
  function renderSessions() {
    var el = document.getElementById('tnSessions'); if (!el) return;
    var now = new Date();
    el.innerHTML = SESSIONS.map(function (s) {
      var o = sessionOpen(s, now);
      var t = ''; try { t = now.toLocaleTimeString('en-GB', { timeZone: s.tz, hour: '2-digit', minute: '2-digit' }); } catch (e) {}
      return '<span class="tn-sess' + (o ? ' open' : '') + '" title="' + s.name + ' (' + s.tz + ') ' + (o ? 'OPEN' : 'CLOSED') + ' — sesi ' + String(s.open).padStart(2, '0') + ':00–' + String(s.close).padStart(2, '0') + ':00 UTC"><i></i>' + s.id + ' ' + t + '</span>';
    }).join('');
  }

  // ---------- CSV & SNAPSHOT ----------
  function exportCsv() {
    try {
      var rows = TN.getActiveCandles ? TN.getActiveCandles() : []; if (!rows.length) return;
      var sym = TN.state.symbol || 'XAUUSD_LOCAL', tf = TN.state.tf || '';
      var lines = ['time_iso,time_unix,open,high,low,close,volume'];
      rows.forEach(function (r) {
        var iso = ''; try { iso = new Date(r[0] * 1000).toISOString(); } catch (e) {}
        lines.push([iso, r[0], r[1], r[2], r[3], r[4], r[5]].join(','));
      });
      var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a'); a.download = 'tradenata_' + sym + '_' + tf + '_' + rows.length + 'bars.csv'; a.href = URL.createObjectURL(blob); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
      toast('Export CSV: ' + rows.length + ' bar ' + sym + ' ' + tf, true);
    } catch (e) { toast('Gagal export CSV: ' + e.message); }
  }
  function snapshotPng() {
    try {
      var eng = document.querySelector('#chartContainer canvas'); var draw = document.getElementById('drawingCanvas');
      if (!eng) return;
      var w = eng.width, h = eng.height;
      var out = document.createElement('canvas'); out.width = w; out.height = h;
      var g = out.getContext('2d');
      g.fillStyle = getComputedStyle(document.body).getPropertyValue('--bg-canvas').trim() || (document.body.classList.contains('light') ? '#ffffff' : '#060b14');
      g.fillRect(0, 0, w, h);
      g.drawImage(eng, 0, 0, w, h);
      if (draw && draw.width) g.drawImage(draw, 0, 0, w, h);
      var a = document.createElement('a'); a.download = 'tradenata_' + (TN.state.symbol || 'chart') + '_' + TN.state.tf + '_' + Date.now() + '.png'; a.href = out.toDataURL('image/png'); a.click();
      toast('Snapshot PNG disimpan', true);
    } catch (e) { toast('Gagal snapshot: ' + e.message); }
  }

  // ---------- CHEATSHEET MODAL ----------
  var SHORTCUTS = [
    ['Space + Drag', 'Pan chart saat tool gambar aktif (tangan)'], ['Klik-tengah + Drag', 'Pan paksa di semua kondisi'],
    ['Scroll / Pinch', 'Zoom in/out'], ['Drag chart', 'Geser waktu & harga'], ['Double-click sumbu harga', 'Auto-fit skala harga'],
    ['Esc', 'Batalkan tool / tutup popover'], ['Delete / Backspace', 'Hapus objek gambar terpilih'], ['Ctrl + Z', 'Undo gambar'],
    ['Ctrl + Y / Ctrl + Shift + Z', 'Redo gambar'], ['Klik kanan chart', 'Context menu (copy harga, alert, dll)'],
    ['Ctrl + Shift + R', 'Hard reload bila UI belum ter-update']
  ];
  var GESTURES = [
    ['Tool gambar di rail kiri', 'Klik tool lalu klik/tarik di chart; auto kembali ke kursor setelah selesai'],
    ['Long / Short Position', 'Klik tool lalu drag kotak: Entry → lebar Target/Stop diatur drag sisi kanan'],
    ['Handle putih pada gambar', 'Tarik untuk ubah titik/level; chip Target/Stop/Entry mengikuti'],
    ['Alert', 'Tombol bell di toolbar kanan atas chart → isi harga & arah → garis putus-putus oranye di chart, bunyi chime saat tembus'],
    ['Pattern Finder', 'Tab Pattern di kiri-atas chart: scan semua pair × TF, klik baris untuk zoom + level Entry/SL/TP'],
    ['Auto Elliott Wave', 'Menu Indikator → "Auto Elliott Wave" (pakai tools Elliott Wave yang ada)'],
    ['Range cepat', 'Tombol 1D 5D 1M 3M 6M 1Y ALL di kiri bawah chart'], ['World clock', 'Strip sesi Sydney/Tokyo/London/New York di kiri bawah chart'],
    ['CSV / PNG', 'Tombol di kiri bawah chart (Export CSV, Snapshot PNG)']
  ];
  function openCheatsheet() {
    if (document.getElementById('tnCheatBackdrop')) return;
    ensureCss();
    var bd = document.createElement('div'); bd.id = 'tnCheatBackdrop';
    function rows(arr) { return arr.map(function (r) { return '<div class="row"><span>' + esc(r[1]) + '</span><kbd>' + esc(r[0]) + '</kbd></div>'; }).join(''); }
    function rows2(arr) { return arr.map(function (r) { return '<div class="row"><span>' + esc(r[1]) + '</span><kbd>' + esc(r[0]) + '</kbd></div>'; }).join(''); }
    bd.innerHTML = '<div class="tn-cheat"><button class="close" id="tnCheatClose">✕</button><h3>Shortcut &amp; Gesture Cheatsheet</h3><div class="sub">TradeNata · diadaptasi dari ShortcutCheatsheetModal + gestureCheatsheet (Trawangan Terminal)</div>' +
      '<div class="cols"><div><h4>Keyboard &amp; Mouse</h4>' + rows(SHORTCUTS) + '</div><div><h4>Gesture &amp; Fitur</h4>' + rows2(GESTURES) + '</div></div></div>';
    bd.addEventListener('click', function (e) { if (e.target === bd) bd.remove(); });
    document.body.appendChild(bd);
    bd.querySelector('#tnCheatClose').addEventListener('click', function () { bd.remove(); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { var c = document.getElementById('tnCheatBackdrop'); if (c) c.remove(); }
    if (e.key === '?' && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && !e.ctrlKey && !e.metaKey) { openCheatsheet(); }
  });

  // ---------- DOCK (range bar + sessions + tools) ----------
  function buildDock() {
    if (document.getElementById('tnDock')) return;
    var host = document.getElementById('chartStage') || TN.chartStage; if (!host) return;
    var dock = document.createElement('div'); dock.id = 'tnDock';
    dock.innerHTML =
      '<div class="tn-dockrow" id="tnSessions"></div>' +
      '<div class="tn-dockrow" id="tnRangeBar" style="padding:3px">' + RANGES.map(function (r) { return '<button class="tn-rb" data-range="' + r[1] + '">' + r[0] + '</button>'; }).join('') + '</div>' +
      '<div class="tn-dockrow" id="tnToolsRow" style="padding:3px">' +
        '<button class="tn-tool" id="tnCsvBtn" title="Export candle CSV (Trawangan chartCsvExportService)">⤓ CSV</button>' +
        '<button class="tn-tool" id="tnPngBtn" title="Snapshot chart PNG (Trawangan chartSnapshotService)">PNG</button>' +
        '<button class="tn-tool" id="tnCheatBtn" title="Shortcut & gesture (tekan ?)">⌨ Shortcut</button>' +
      '</div>';
    host.appendChild(dock);
    dock.querySelectorAll('[data-range]').forEach(function (b) { b.addEventListener('click', function () { applyRange(Number(b.dataset.range)); }); });
    dock.querySelector('#tnCsvBtn').addEventListener('click', exportCsv);
    dock.querySelector('#tnPngBtn').addEventListener('click', snapshotPng);
    dock.querySelector('#tnCheatBtn').addEventListener('click', openCheatsheet);
    renderSessions(); refreshDockVisibility();
  }
  function refreshDockVisibility() {
    var d = document.getElementById('tnDock'); if (!d) return;
    var s = d.querySelector('#tnSessions'), r = d.querySelector('#tnRangeBar');
    if (s) s.style.display = ui.showSessions ? '' : 'none';
    if (r) r.style.display = ui.showRange ? '' : 'none';
    var b = document.getElementById('tnAlertBtn'); if (b) b.style.display = ui.showAlertBtn ? '' : 'none';
  }
  function buildAlertsUi() {
    if (document.getElementById('tnAlertBtn')) return;
    var host = document.getElementById('chartStage') || TN.chartStage; if (!host) return;
    var b = document.createElement('button'); b.id = 'tnAlertBtn'; b.type = 'button';
    b.addEventListener('click', function () { var p = document.getElementById('tnAlertPanel'); if (p) { p.classList.toggle('open'); renderAlertPanel(); } });
    host.appendChild(b);
    var p = document.createElement('div'); p.id = 'tnAlertPanel'; host.appendChild(p);
    bellBadge();
  }

  // ---------- TAB "Tampilan" (Typography & Density + widget toggles) ----------
  function applyTypography() {
    var id = 'tnxFontCss'; var st = document.getElementById(id);
    if (!st) { st = document.createElement('style'); st.id = id; document.head.appendChild(st); }
    var uf = ui.uiFont === 'System' ? "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" : "'" + ui.uiFont + "', sans-serif";
    var mf = ui.monoFont === 'monospace' ? 'monospace' : "'" + ui.monoFont + "', monospace";
    st.textContent = "body,body *:not(code):not(pre):not(kbd){font-family:" + uf + " !important;}" +
      ".tn-wordmark,.hud-sym,.tns-head,.tnq-head,.tnx-head,.tns-card-name,.tv-set-modal .tv-set-title,.tv-set-modal .tv-modal-title,.tv-set-modal h2,.tv-set-modal h3,#setPrevTitle{font-family:'Outfit',sans-serif !important;font-weight:800 !important;letter-spacing:-.02em !important;}" +
      ".hud-card,.hud-card *,#statusBar,#statusBar *,.hud-card,#xauLiveBtn,.tn-sess,.tn-sess *,.tn-toast,.al .p,.al .p *,kbd,.tn-cheat code{font-family:" + mf + " !important;}";
    document.body.classList.toggle('tn-compact', ui.density === 'compact');
    document.body.classList.toggle('tn-comfortable', ui.density === 'comfortable');
    refreshDockVisibility();
  }
  function renderDisplayTab() {
    var host = document.getElementById('chartSettingsBody'); if (!host) return; ensureCss();
    var fOpts = UI_FONTS.map(function (f) { return '<option value="' + f.id + '"' + (ui.uiFont === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('');
    var mOpts = MONO_FONTS.map(function (f) { return '<option value="' + f.id + '"' + (ui.monoFont === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('');
    host.innerHTML = '<div class="tnx-wrap"><div><div class="tnx-head">Tampilan Terminal</div><div class="tnx-sub">Font brand tradenata.com: <b>Inter</b> untuk UI, <b>Outfit 800</b> untuk judul/display, <b>JetBrains Mono</b> untuk angka &amp; data.</div></div>' +
      '<div class="tnx-block"><div class="tnx-title">Tipografi</div>' +
        '<div class="tnx-row"><span class="tnx-lbl">Font antarmuka (UI)</span><select class="tnx-sel" id="tnxUiFont">' + fOpts + '</select></div>' +
        '<div class="tnx-row"><span class="tnx-lbl">Font angka / data (mono)</span><select class="tnx-sel" id="tnxMonoFont">' + mOpts + '</select></div>' +
        '<div class="tnx-row"><span class="tnx-lbl">Kepadatan (density)</span><span style="display:flex;gap:6px">' + DENSITIES.map(function (d) { return '<button type="button" class="tnx-chip' + (ui.density === d.id ? ' active' : '') + '" data-density="' + d.id + '">' + d.label + '</button>'; }).join('') + '</span></div>' +
      '</div>' +
      '<div class="tnx-block"><div class="tnx-title">Widget chart</div>' +
        '<div class="tnx-row"><span class="tnx-lbl">Range cepat (1D 5D 1M 3M 6M 1Y ALL)</span><button type="button" class="tnx-chip' + (ui.showRange ? ' active' : '') + '" data-toggle="showRange">' + (ui.showRange ? '✓ ON' : 'OFF') + '</button></div>' +
        '<div class="tnx-row"><span class="tnx-lbl">Jam pasar dunia (Sydney / Tokyo / London / New York)</span><button type="button" class="tnx-chip' + (ui.showSessions ? ' active' : '') + '" data-toggle="showSessions">' + (ui.showSessions ? '✓ ON' : 'OFF') + '</button></div>' +
        '<div class="tnx-row" style="margin-bottom:0"><span class="tnx-lbl">Tombol Price Alerts di chart</span><button type="button" class="tnx-chip' + (ui.showAlertBtn ? ' active' : '') + '" data-toggle="showAlertBtn">' + (ui.showAlertBtn ? '✓ ON' : 'OFF') + '</button></div>' +
      '</div>' +
      '<div class="tnx-block"><div class="tnx-title">Alat &amp; bantuan</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="tnx-btn" id="tnxCheat">⌨ Buka Shortcut &amp; Gesture Cheatsheet</button><button type="button" class="tnx-btn" id="tnxCsv">⤓ Export CSV</button><button type="button" class="tnx-btn" id="tnxPng">📷 Snapshot PNG</button></div>' +
        '<div class="tnx-sub" style="margin-top:8px">Alert: <span id="tnxAlertInfo"></span></div>' +
      '</div></div>';
    host.querySelector('#tnxUiFont').addEventListener('change', function (e) { ui.uiFont = e.target.value; saveUi(); applyTypography(); });
    host.querySelector('#tnxMonoFont').addEventListener('change', function (e) { ui.monoFont = e.target.value; saveUi(); applyTypography(); });
    host.querySelectorAll('[data-density]').forEach(function (b) { b.addEventListener('click', function () { ui.density = b.dataset.density; saveUi(); applyTypography(); renderDisplayTab(); }); });
    host.querySelectorAll('[data-toggle]').forEach(function (b) { b.addEventListener('click', function () { ui[b.dataset.toggle] = !ui[b.dataset.toggle]; saveUi(); applyTypography(); renderDisplayTab(); }); });
    host.querySelector('#tnxCheat').addEventListener('click', openCheatsheet);
    host.querySelector('#tnxCsv').addEventListener('click', exportCsv);
    host.querySelector('#tnxPng').addEventListener('click', snapshotPng);
    var ai = host.querySelector('#tnxAlertInfo');
    if (ai) ai.textContent = alerts.length + ' alert tersimpan (' + alerts.filter(function (x) { return !x.triggered; }).length + ' aktif) · bunyi: ' + (window.TNChime && TNChime.isEnabled && TNChime.isEnabled() ? 'ON' : 'OFF');
  }

  function init() {
    ensureCss();
    // Dock lama (sessions/range/tools kiri-bawah) DIHAPUS — semua tool sudah pindah ke footer bar
    var oldDock = document.getElementById('tnDock'); if (oldDock) oldDock.remove();
    buildAlertsUi(); applyTypography();
    var nav = document.getElementById('setNav');
    if (nav && !nav.querySelector('[data-sec="display"]')) {
      var btn = document.createElement('button'); btn.className = 'set-tab'; btn.dataset.sec = 'display';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5h16v2M9 19h6M12 5v14"/></svg><span>Tampilan</span>';
      var termTab = nav.querySelector('[data-sec="terminal"]') || nav.querySelector('[data-sec="themes"]');
      if (termTab && termTab.nextSibling) nav.insertBefore(btn, termTab.nextSibling); else nav.appendChild(btn);
      btn.addEventListener('click', function () { nav.querySelectorAll('.set-tab').forEach(function (b) { b.classList.toggle('active', b === btn); }); setTimeout(renderDisplayTab, 0); }, true);
    }
    // alert drawing sync saat simbol / TF berubah atau setelah load
    var lastKey = '';
    setInterval(function () {
      var k = curSym() + '|' + (TN.state.tf || '');
      if (k !== lastKey) { lastKey = k; alertDrawingsSync(); renderAlertPanel(); }
      if (alerts.some(function (a) { return !a.triggered; })) checkAlerts();
    }, 1000);
    setInterval(renderSessions, 30000);
    renderAlertPanel();
    window.addEventListener('load', function () { alertDrawingsSync(); });
    setTimeout(alertDrawingsSync, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TNExtras = {
    addAlert: addAlert, removeAlert: removeAlert, getAlerts: function () { return alerts.slice(); },
    applyRange: applyRange, exportCsv: exportCsv, snapshotPng: snapshotPng, openCheatsheet: openCheatsheet,
    toast: toast, applyTypography: applyTypography, renderDisplayTab: renderDisplayTab,
    ui: ui, RANGES: RANGES
  };
})();
