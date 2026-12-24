/* ============================================================
   TradeNata · POLISH SUITE — perapian UI/UX global
   - Toolbar chart terpadu di kanan-atas (1 baris, pil seragam):
     XAU LIVE · Alert · Watchlist · Cari · CSV · PNG · Shortcut · Range · Pattern
   - Jam pasar dipindah ke status bar (bawah), dock lama dibuang
   - Modal Settings: tab satu baris (scrollable), bahasa konsisten (ID),
     panel Tema tersusun vertikal, lebar modal lebih nyaman
   - Penyeragaman radius, spasi, bayangan, hover, toast
   ============================================================ */
(function () {
  'use strict';
  if (!window.TN) return;

  var IC = {
    bell: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    star: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>',
    search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    csv: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
    png: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    help: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .3c0 1.7-2.5 2.2-2.5 3.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>'
  };


  // ---------- ikon flat monokrom (pengganti emoji) ----------
  var S = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var ICO = {
    gear: S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
    tag: S('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.3" fill="currentColor" stroke="none"/>'),
    ruler: S('<path d="m3 17 14-14 4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>'),
    copy: S('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    lock: S('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    unlock: S('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>'),
    up: S('<path d="M12 19V5M5 12l7-7 7 7"/>'),
    down: S('<path d="M12 5v14M19 12l-7 7-7-7"/>'),
    save: S('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>'),
    trash: S('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>'),
    reset: S('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    rewind: S('<path d="M11 19V5l-7 7zM20 19V5l-7 7z"/>'),
    plus: S('<path d="M12 5v14M5 12h14"/>'),
    folder: S('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    eye: S('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeoff: S('<path d="M3 3l18 18M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.5 6.6A17.6 17.6 0 0 0 2 12s3.6 7 10 7c1.9 0 3.6-.6 5-1.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
    camera: S('<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.4"/>'),
    fullscreen: S('<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>')
  };
  var EMO = { '⚙': 'gear', '🏷': 'tag', '📐': 'ruler', '⧉': 'copy', '🔒': 'lock', '🔓': 'unlock', '⬆': 'up', '⬇': 'down', '💾': 'save', '🗑': 'trash', '↺': 'reset', '⏪': 'rewind', '➕': 'plus', '🗂': 'folder', '👁': 'eye', '📷': 'camera', '⛶': 'fullscreen', '📋': 'copy', '✏': 'tag' };
  window.TNIcon = function (emoji) {
    var k = String(emoji || '').replace(/[\uFE0F\u200D]/g, '').trim();
    if (ICO[k]) return ICO[k];
    var key = EMO[k] || EMO[Array.from(k)[0]];
    return key ? ICO[key] : '';
  };

  var css = `
  /* ---------- toolbar chart terpadu ---------- */
  .statusbar{height:34px !important;padding:0 10px !important;gap:8px !important;}
  .statusbar .status-left{gap:6px !important;min-width:0 !important;flex:1 1 auto !important;overflow:hidden !important;}
  .statusbar .status-right{gap:6px !important;flex:0 0 auto !important;}
  #tnTopTools{position:static !important;top:auto;bottom:auto;left:auto;right:auto;transform:none !important;z-index:5;display:inline-flex;align-items:center;gap:2px;font-family:inherit;background:transparent !important;border:none !important;box-shadow:none !important;backdrop-filter:none !important;padding:0 !important;order:-1;flex:0 0 auto;margin-right:4px;}
  #tnRangeTools{display:none !important;}
  #statusRange{font-size:11.5px !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:330px;}
  #tnStatusSessions{gap:8px !important;font-size:10px !important;flex:0 0 auto;margin-left:2px;}
  #statusRange{display:none !important;}
  .statusbar .live-dot{flex:0 0 auto;}
  .statusbar #prevChunkBtn,.statusbar #nextChunkBtn{display:none !important;}
  #tnTopTools .tn-pill,#tnTopTools #xauLiveBtn,#tnTopTools #tnAlertBtn,#tnTopTools #pfToggleBtn{
    position:static !important;top:auto !important;right:auto !important;left:auto !important;bottom:auto !important;
    display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;padding:0 10px;margin:0;
    border-radius:9px;border:1px solid var(--border-subtle);background:var(--glass-card);color:var(--text-body);
    font:700 12px inherit;letter-spacing:.01em;cursor:pointer;box-shadow:none;backdrop-filter:blur(10px);
    transition:border-color .12s,color .12s,background .12s;white-space:nowrap;}
  #tnTopTools .tn-pill:hover,#tnTopTools #xauLiveBtn:hover,#tnTopTools #tnAlertBtn:hover,#tnTopTools #pfToggleBtn:hover{background:var(--capsule-bg);border-color:var(--border-hover);color:var(--text-primary);}
  #tnTopTools #pfToggleBtn.active{background:#1a9db8;color:#fff;border-color:#70f1ff;}
  #tnTopTools #pfToggleBtn{font:700 12px inherit !important;}
  #tnTopTools #xauLiveBtn{font:700 11.5px "JetBrains Mono",monospace !important;color:var(--text-primary);}
  #tnTopTools #xauLiveBtn.off{color:var(--text-muted);}
  #tnTopTools #tnAlertBtn{padding:0 9px;position:relative;}
  #tnTopTools #tnAlertBtn.on{border-color:var(--gold);color:var(--gold);}
  #tnTopTools #tnAlertBtn .cnt{position:absolute;top:-5px;right:-5px;background:var(--gold);color:#111;border-radius:999px;min-width:15px;height:15px;line-height:15px;text-align:center;font:800 9.5px "JetBrains Mono",monospace;padding:0 3px;}
  #tnTopTools .tn-ic{width:30px;padding:0 !important;}
  #tnTopTools .tn-sep{width:1px;height:18px;background:var(--border-subtle);margin:0 2px;}
  #tnTopTools .tn-seg{display:inline-flex;align-items:center;height:30px;padding:2px;border-radius:9px;border:1px solid var(--border-subtle);background:var(--glass-card);backdrop-filter:blur(10px);}
  #tnTopTools .tn-seg-b{border:none;background:transparent;color:var(--text-muted);font:700 11px inherit;padding:0 8px;height:24px;border-radius:7px;cursor:pointer;}
  #tnTopTools .tn-seg-b:hover{background:var(--capsule-bg);color:var(--text-primary);}
  #tnTopTools{gap:4px !important;}
  #tnTopTools #xauLiveBtn{padding:0 8px !important;height:28px !important;}
  #tnTopTools #xauLiveBtn .xl-txt{display:none !important;}
  #tnTopTools .tn-pill,#tnTopTools #tnAlertBtn{width:28px !important;padding:0 !important;height:28px !important;}
  #tnTopTools #pfToggleBtn{height:28px !important;padding:0 9px !important;}
  #tnTopTools .tn-seg{height:28px !important;padding:1px !important;}
  #tnTopTools .tn-seg-b{padding:0 6px !important;height:24px !important;font-size:10.5px !important;}
  #tnTopTools .tn-pill,#tnTopTools #xauLiveBtn,#tnTopTools #tnAlertBtn,#tnTopTools #pfToggleBtn,#tnTopTools .tn-seg{background:transparent !important;backdrop-filter:none !important;border-color:transparent !important;box-shadow:none !important;height:24px !important;}
  #tnTopTools .tn-pill,#tnTopTools #tnAlertBtn{width:24px !important;}
  #tnTopTools .tn-seg{height:24px !important;padding:0 !important;}
  #tnTopTools .tn-seg-b{height:22px !important;padding:0 5px !important;font-size:10.5px !important;}
  #tnTopTools #pfToggleBtn{height:28px !important;padding:0 8px !important;}
  #tnTopTools #xauLiveBtn{padding:0 6px !important;}
  #tnTopTools .tn-pill:hover,#tnTopTools #xauLiveBtn:hover,#tnTopTools #tnAlertBtn:hover,#tnTopTools #pfToggleBtn:hover{background:var(--capsule-bg) !important;border-color:var(--border-subtle) !important;}
  #tnTopTools #tnAlertBtn.on{border-color:var(--gold) !important;}
  #tnDock{display:none !important;}
  #tnAlertPanel{top:auto !important;bottom:42px !important;right:12px !important;width:312px !important;border-radius:12px !important;}
  #tnWatchPanel{top:auto !important;bottom:42px !important;right:12px !important;width:280px !important;border-radius:12px !important;}

  /* ---------- status bar: jam pasar ---------- */
  #tnStatusSessions{display:inline-flex;align-items:center;gap:11px;margin-left:8px;padding-left:10px;border-left:1px solid var(--border-subtle);white-space:nowrap;overflow:hidden;}
  #tnStatusSessions .tn-sess{font:700 10.5px "JetBrains Mono",monospace;color:var(--text-muted);gap:5px;padding:0;}
  #tnStatusSessions .tn-sess.open{color:var(--text-primary);}

  /* ---------- modal Settings ---------- */
  .tv-set-modal{width:min(920px,94vw) !important;}
  .tv-set-modal #setNav{flex-wrap:nowrap !important;overflow-x:auto !important;scrollbar-width:none;gap:2px;padding:8px 12px !important;}
  .tv-set-modal #setNav::-webkit-scrollbar{display:none;}
  .tv-set-modal #setNav .set-tab{padding:6px 10px !important;font-size:12px !important;white-space:nowrap;flex:none;border-radius:8px;}
  .tv-set-modal #setNav .set-tab span{font-size:12px;}
  #chartSettingsBody{display:block !important;}
  #chartSettingsBody .tns-wrap,#chartSettingsBody .tnq-wrap,#chartSettingsBody .tnx-wrap{max-width:100%;}
  #tnEdBlock{max-width:640px;margin-top:10px !important;}
  .tv-set-modal .set-body{padding-top:10px !important;}

  /* ---------- context menu: ikon flat + font rapi ---------- */
  .tv-ctx-menu{min-width:296px !important;padding:6px !important;border-radius:12px !important;}
  .tv-ctx-item{font-family:inherit !important;font-size:13px !important;font-weight:600 !important;letter-spacing:.1px !important;padding:8px 10px !important;border-radius:8px !important;gap:11px !important;color:var(--text-body) !important;}
  .tv-ctx-item:hover{color:var(--text-primary) !important;}
  .tv-ctx-ic{width:18px !important;height:18px;font-size:14px !important;opacity:.85 !important;color:var(--text-muted) !important;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
  .tv-ctx-ic svg{width:15px !important;height:15px !important;display:block;}
  .tv-ctx-item:hover .tv-ctx-ic{color:var(--text-primary) !important;opacity:1 !important;}
  .tv-ctx-item.danger{color:var(--crimson) !important;}
  .tv-ctx-item.danger .tv-ctx-ic{color:currentColor !important;opacity:.95 !important;}
  .tv-ctx-hint{font-size:10.5px !important;font-family:'JetBrains Mono',monospace !important;color:var(--text-dim) !important;}
  .tv-ctx-sep{margin:5px 8px !important;background:var(--border-subtle) !important;}

  /* ---------- tipografi brand tradenata.com (Inter UI · Outfit 800 display · JetBrains Mono data) ---------- */
  body{font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif !important;letter-spacing:0;}
  .tn-wordmark{font-family:'Outfit',sans-serif !important;font-weight:800 !important;letter-spacing:-.03em !important;}
  .hud-sym{font-family:'Outfit',sans-serif !important;font-weight:800 !important;letter-spacing:-.01em !important;}
  .tns-head,.tnq-head,.tnx-head,.tns-card-name{font-family:'Outfit',sans-serif !important;font-weight:800 !important;letter-spacing:-.02em !important;color:var(--text-primary);}
  .tv-set-modal .tv-set-title,.tv-set-modal .tv-modal-title,.tv-set-modal h2,.tv-set-modal h3,#setPrevTitle{font-family:'Outfit',sans-serif !important;font-weight:800 !important;letter-spacing:-.015em !important;}
  .tns-block-title,.tnq-title,.tnx-title,.set-preview-title,.tv-set-modal .set-sec-title{font-family:'Inter',sans-serif !important;font-weight:700 !important;letter-spacing:.11em !important;font-size:10.5px !important;text-transform:uppercase;}
  .tns-chip,.tnq-chip,.tnx-chip,.tnx-btn,.tnq-btn,.tns-mode-btn,.tv-ctx-item,.set-tab,#tnTopTools .tn-pill,#tnTopTools #pfToggleBtn,#tnTopTools .tn-seg-b{font-weight:600 !important;letter-spacing:0 !important;}
  #chartSettingsBody .tns-sub,#chartSettingsBody .tnq-sub,#chartSettingsBody .tnx-sub,.tns-card-desc{font-weight:400 !important;letter-spacing:0;}
  .tv-ctx-item{font-weight:500 !important;}
  .hud-card,#statusRange,#tnStatusSessions .tn-sess,.tn-sess,.xl-px{letter-spacing:.02em;}

  /* ---------- penyeragaman kecil ---------- */
  .tn-toast{border-radius:12px !important;border-left-width:3px !important;background:var(--glass-dock) !important;color:var(--text-primary) !important;backdrop-filter:blur(12px);font:600 12.5px inherit !important;}
  .tns-block,.tnq-block,.tnx-block{border-radius:12px !important;}
  .tn-sess i{width:6px;height:6px !important;}
  @media (max-width:1150px){#tnTopTools #xauLiveBtn .xl-px{display:none;}}
  `;
  function injectCss() { if (document.getElementById('tnPolCss')) return; var s = document.createElement('style'); s.id = 'tnPolCss'; s.textContent = css; document.head.appendChild(s); }

  function mkBtn(id, icon, title, onClick) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tn-pill tn-ic'; b.id = id; b.title = title; b.innerHTML = icon;
    b.addEventListener('click', onClick); return b;
  }

  function buildToolbar() {
    var stage = document.getElementById('chartStage') || TN.chartStage; if (!stage) return;
    if (document.getElementById('tnTopTools')) return;
    var tabs = document.getElementById('chartTabs');
    var bar = document.createElement('div'); bar.id = 'tnTopTools';
    bar.addEventListener('click', function (e) { e.stopPropagation(); });

    // 1. XAU LIVE pill
    var live = document.getElementById('xauLiveBtn');
    if (live) bar.appendChild(live);

    // 2. ikon aksi
    var bell = document.getElementById('tnAlertBtn');
    if (bell) { bell.innerHTML = IC.bell + '<span class="cnt" style="display:none">0</span>'; bar.appendChild(bell); }
    bar.appendChild(mkBtn('tnTbWatch', IC.star, 'Watchlist — simbol & harga live', function () { var o = document.getElementById('tnWatchBtn'); if (o) o.click(); }));
    bar.appendChild(mkBtn('tnTbSearch', IC.search, 'Cari simbol (Ctrl+K)', function () { if (window.TNMore) TNMore.openSearch(); }));
    bar.appendChild(mkBtn('tnTbCsv', IC.csv, 'Export candle CSV', function () { if (window.TNExtras) TNExtras.exportCsv(); }));
    bar.appendChild(mkBtn('tnTbPng', IC.png, 'Snapshot chart PNG', function () { if (window.TNExtras) TNExtras.snapshotPng(); }));
    bar.appendChild(mkBtn('tnTbHelp', IC.help, 'Shortcut & gesture (tekan ?)', function () { if (window.TNExtras) TNExtras.openCheatsheet(); }));

    var sep = document.createElement('span'); sep.className = 'tn-sep'; bar.appendChild(sep);

    // 3. range preset (segmented) — ikut bar yang sama
    var seg = document.createElement('div'); seg.className = 'tn-seg';
    [['1D', 86400], ['5D', 5 * 86400], ['1M', 30 * 86400], ['3M', 90 * 86400], ['6M', 180 * 86400], ['1Y', 365 * 86400], ['ALL', 0]].forEach(function (r) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tn-seg-b'; b.textContent = r[0]; b.title = 'Zoom ' + r[0];
      b.addEventListener('click', function () { if (window.TNExtras) TNExtras.applyRange(r[1]); });
      seg.appendChild(b);
    });
    bar.appendChild(seg);

    // 4. Pattern button
    var pf = document.getElementById('pfToggleBtn');
    if (pf) { var sep2 = document.createElement('span'); sep2.className = 'tn-sep'; bar.appendChild(sep2); bar.appendChild(pf); }

    var sbLeft = document.querySelector('.statusbar .status-left');
    if (sbLeft) sbLeft.insertBefore(bar, sbLeft.firstChild); else stage.appendChild(bar);
    refreshBell();
  }

  function refreshBell() {
    var b = document.getElementById('tnAlertBtn'); if (!b) return;
    var n = (window.TNExtras && TNExtras.getAlerts) ? TNExtras.getAlerts().filter(function (x) { return !x.triggered; }).length : 0;
    var c = b.querySelector('.cnt'); if (c) { c.textContent = n; c.style.display = n ? '' : 'none'; }
    b.classList.toggle('on', n > 0);
    b.title = 'Price Alerts (' + n + ' aktif) — klik untuk buka panel';
  }

  // jam pasar di status bar
  var SESSIONS = [
    { id: 'SYD', tz: 'Australia/Sydney', open: 21, close: 6 }, { id: 'TYO', tz: 'Asia/Tokyo', open: 0, close: 9 },
    { id: 'LDN', tz: 'Europe/London', open: 7, close: 16 }, { id: 'NYC', tz: 'America/New_York', open: 12, close: 21 }
  ];
  function sessOpen(s, now) {
    var day = now.getUTCDay(); if (day === 6) return false; if (day === 0 && now.getUTCHours() < 21) return false; if (day === 5 && now.getUTCHours() >= 21) return false;
    var h = now.getUTCHours() + now.getUTCMinutes() / 60; return (s.open < s.close) ? (h >= s.open && h < s.close) : (h >= s.open || h < s.close);
  }
  function renderStatusSessions() {
    var el = document.getElementById('tnStatusSessions'); if (!el) return;
    var now = new Date();
    el.innerHTML = SESSIONS.map(function (s) {
      var o = sessOpen(s, now), t = ''; try { t = now.toLocaleTimeString('en-GB', { timeZone: s.tz, hour: '2-digit', minute: '2-digit' }); } catch (e) {}
      return '<span class="tn-sess' + (o ? ' open' : '') + '" title="' + s.id + ' ' + t + ' — sesi ' + (o ? 'OPEN' : 'CLOSED') + '"><i></i>' + s.id + '</span>';
    }).join('');
  }
  function mountStatusSessions() {
    if (document.getElementById('tnStatusSessions')) return;
    var sr = document.getElementById('statusRange'); if (!sr) return;
    var el = document.createElement('span'); el.id = 'tnStatusSessions';
    sr.parentNode.insertBefore(el, sr.nextSibling);
    renderStatusSessions(); setInterval(renderStatusSessions, 30000);
  }

  // translate label modal biar konsisten Indonesia
  var TR = { 'Symbol': 'Simbol', 'Status line': 'Baris status', 'Scales and lines': 'Skala & garis', 'Canvas': 'Kanvas', 'Events': 'Event', 'Advanced': 'Lanjutan', 'Chart settings': 'Pengaturan Chart', 'APPEARANCE PREVIEW': 'PRATINJAU TAMPILAN', 'Chart style': 'Gaya chart', 'Done': 'Selesai', 'Template': 'Templat', '• Changes apply instantly': '• Perubahan langsung diterapkan', 'Changes apply instantly': 'Perubahan langsung diterapkan', 'Simulated prices · scroll to zoom, drag to pan': 'Harga simulasi · scroll = zoom, drag = geser', 'STATUS LINE PREVIEW': 'PRATINJAU BARIS STATUS', 'SCALES & LINES PREVIEW': 'PRATINJAU SKALA & GARIS', 'CANVAS PREVIEW': 'PRATINJAU KANVAS', 'EVENTS PREVIEW': 'PRATINJAU EVENT', 'ADVANCED PREVIEW': 'PRATINJAU LANJUTAN' };
  function translateModal() {
    var root = document.querySelector('.tv-set-modal'); if (!root) return;
    var all = root.querySelectorAll('#setNav .set-tab span, span, div, button, label, small, p');
    for (var i = 0; i < all.length; i++) {
      var el = all[i]; if (el.children.length) continue;
      var t = el.textContent.trim(); if (TR[t] && el.textContent === t) el.textContent = TR[t];
      else if (/Changes apply instantly/i.test(el.textContent)) el.textContent = el.textContent.replace(/Changes apply instantly/i, 'Perubahan langsung diterapkan');
      else if (/Simulated prices/i.test(el.textContent)) el.textContent = 'Harga simulasi · scroll = zoom, drag = geser';
    }
  }

  function addChartLogo() {
    var stage = document.getElementById('chartStage') || TN.chartStage; if (!stage) return;
    if (document.getElementById('tnChartLogo')) return;
    var im = document.createElement('img');
    im.id = 'tnChartLogo'; im.alt = ''; im.draggable = false;
    im.src = '/assets/tradenata-mark-gray.png';
    im.title = 'TradeNata';
    stage.appendChild(im);
  }

  function init() {
    injectCss();
    buildToolbar();
    addChartLogo();
    mountStatusSessions();
    translateModal();
    setInterval(function () { if (!document.hidden) { refreshBell(); translateModal(); } }, 3000);
    // kalau xau-live bikin ulang pill setelah load / pindah simbol, pastikan tetap di toolbar
    var mo = new MutationObserver(function () { var l = document.getElementById('xauLiveBtn'); var bar = document.getElementById('tnTopTools'); if (l && bar && l.parentElement !== bar) { bar.insertBefore(l, bar.firstChild); } });
    var st = document.getElementById('chartStage') || TN.chartStage; if (st) mo.observe(st, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 900); }); else setTimeout(init, 900);
  window.TNPolish = { init: init, refreshBell: refreshBell };
})();
