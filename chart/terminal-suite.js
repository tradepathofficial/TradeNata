/* ============================================================
   TradeNata · TERMINAL SUITE
   Diadaptasi dari Trawangan Terminal (KaleksananBarqi/trawangan, Apache-2.0):
   - Audio Chime sintetis (Web Audio API)  : A5 -> E6 chime + success pip
   - Language (i18n 2 bahasa: Indonesia / English, 115 key)
   - Tab "Terminal" di modal Settings (Bahasa, Audio, info Broker Bridge)
   ============================================================ */
(function () {
  'use strict';
  var DICTS = {"id": {"common.done": "Selesai", "common.close": "Tutup", "common.cancel": "Batal", "common.save": "Simpan", "common.delete": "Hapus", "common.copied": "Tersalin!", "common.reset": "Reset", "header.searchPlaceholder": "Cari koin, saham IDX, emas atau makro (Ctrl+K)...", "header.settings": "Pengaturan", "header.tutorial": "Tutorial", "header.indicators": "Indikator", "header.addTab": "Buka tab chart baru", "header.langTooltip": "Ganti Bahasa (Indonesia / English)", "header.watchlistAdd": "Tambahkan ke Watchlist", "header.watchlistRemove": "Hapus dari Watchlist", "header.providerSwitch": "Ganti Bursa / Data Feed", "dock.watchlist": "Watchlist & Ticker Harga", "dock.alerts": "Price Alerts", "dock.objects": "Object Tree & Indikator", "dock.datawindow": "Data Window Inspector", "dock.plan": "Trade Plan: Preview, Form, Teks & Riwayat", "dock.events": "Kalender Makroekonomi", "dock.chat": "Rembug (AI Chat)", "dock.order": "Order Manual & Broker (Opsional)", "dock.pine": "Pine Script v6 IDE & Backtester", "dock.hidePanel": "Sembunyikan Panel", "dock.openPanel": "Buka Panel", "plan.tabPreview": "Preview", "plan.tabForm": "Form", "plan.tabText": "Teks", "plan.tabHistory": "Riwayat", "plan.editBtn": "Edit", "plan.editInForm": "Edit rencana ini di Form", "plan.copyMarkdown": "Salin tabel Markdown rencana ini", "plan.newPlan": "Buat Plan Baru", "plan.deletePlan": "Hapus Plan dari Grafik", "plan.emptyPreviewTitle": "Belum Ada Trade Plan Aktif", "plan.emptyPreviewDesc": "Susun rencana trading Anda terlebih dahulu lewat tab Form atau tempel tabel Markdown (Ctrl+V) untuk menampilkan kartu tesis lengkap di sini.", "plan.createFirstPlan": "Buat Trade Plan Baru", "plan.autoAlerts": "Alert Otomatis (Entry, SL & TP)", "plan.applyChanges": "Terapkan Perubahan", "plan.applyToChart": "Terapkan ke Chart", "settings.title": "Pengaturan & Telemetri Sistem", "settings.navGeneral": "Umum, Bahasa & Audio", "settings.navAppearance": "Tema & Warna", "settings.navTypography": "Tipografi & Teks", "settings.navChart": "Kanvas & Grafik", "settings.navProfile": "Profil & Watermark", "settings.navFeed": "Data Feed", "settings.navBroker": "Broker & Eksekusi", "settings.navMcp": "Local MCP Bridge", "settings.navRembug": "Rembug (AI Chat)", "rembug.title": "Rembug", "rembug.emptyNoProfileTitle": "Belum Ada Profil LLM", "rembug.emptyNoProfileDesc": "Hubungkan Ollama, LM Studio, atau API cloud pilihanmu di pengaturan. Tanpa paywall, API key dienkripsi lokal.", "rembug.emptyReadyDesc": "Ayo diskusikan struktur chart, risiko, atau Pine Script aktif.", "rembug.openSettingsBtn": "Atur Profil LLM", "rembug.inputPlaceholder": "Tanya struktur chart, plan, atau Pine...", "rembug.setupFirstPlaceholder": "Atur profil LLM terlebih dahulu di Settings...", "settings.navSystem": "Sistem & Telemetri", "settings.navAbout": "Tentang Aplikasi", "settings.navHelp": "Bantuan & Shortcut", "settings.langLabel": "Bahasa Antarmuka (Language)", "settings.langDesc": "Pilih bahasa tampilan aplikasi: Indonesia atau English.", "settings.replayTutorialLabel": "Panduan Tutorial Start-Up", "settings.replayTutorialDesc": "Putar ulang tur pengenalan fitur utama trawangan dari awal.", "settings.replayTutorialBtn": "Buka Tutorial Start-Up", "about.tagline": "Visi Menembus Kabut Manipulasi Pasar · Zero Paywall", "about.desc": "Terminal charting multi-aset & kripto desktop ultra-ringan (~45 MB RAM) bertenaga Tauri v2 Rust, WebGL2 Vela 120 FPS, dan Pine Script v6 lokal dengan dukungan koneksi eksekusi broker manual opsional.", "about.licenseTitle": "Lisensi Apache 2.0 + Atribusi Wajib (NOTICE)", "about.licenseBody": "Didistribusikan di bawah Apache License 2.0. Setiap fork, modifikasi, atau distribusi ulang WAJIB mempertahankan atribusi pembuat asli secara jelas dan eksplisit di berkas NOTICE, dokumentasi, dan dialog Tentang Aplikasi.", "tour.badge": "TUR ORIENTASI TRAWANGAN", "tour.skip": "Lewati Tutorial", "tour.prev": "Sebelumnya", "tour.next": "Berikutnya", "tour.finish": "Mulai Analisis", "tour.step1Title": "Selamat Datang di trawangan!", "tour.step1Body": "Terminal charting desktop native ultra-ringan (~45 MB RAM) dan 100% gratis tanpa paywall. Pilih bahasa antarmuka dan skema warna favorit Anda sebelum memulai.", "tour.step2Title": "Eksplorasi Multi-Aset & Makro (Ctrl+K)", "tour.step2Body": "Ketik huruf langsung di kanvas atau tekan Ctrl+K untuk membuka aset Kripto (Binance, Indodax IDR, Bitunix), Indeks Makro (TOTAL, BTC.D), Saham IDX (BBCA.JK), hingga Emas COMEX (XAUUSD / GC=F).", "tour.step3Title": "Draw by Holding (Shift+D / ~) & Scribble Erase", "tour.step3Body": "Tahan tombol ~ atau aktifkan Shift+D lalu goreskan kursor di kanvas untuk menggambar Trendline, Box, atau Fibonacci secara instan. Coret zig-zag di atas gambar untuk menghapusnya.", "tour.step4Title": "Tab Plan & Docked Thesis Preview (Ctrl+Shift+P)", "tour.step4Body": "Kartu tesis kini terintegrasi rapi di sub-tab Preview pada panel Plan kanan agar kanvas grafik tetap bersih. Mendukung sinkronisasi Form <-> Markdown 2-arah, Dual-Entry, R-Multiple, dan Vault.", "tour.step5Title": "Pine Script v6 IDE (Alt+E) & Snapshot Ultra HD 6x", "tour.step5Body": "Pasang indikator tanpa batas kuota dengan runtime PineTS lokal di Web Worker, serta ekspor tangkapan layar Ultra HD hingga 6x lengkap dengan Thesis Side Panel (Ctrl+Shift+S).", "tour.step6Title": "Koneksi Broker Opsional (Binance, Bitunix, MT5 CFD)", "tour.step6Body": "Secara bawaan fitur eksekusi dimatikan agar fokus analisis terjaga. Jika dibutuhkan, aktifkan Opt-In Execution Bridge melalui Pengaturan -> Broker & Eksekusi untuk memakai Manual Order Ticket.", "broker.tabTitle": "Opt-In Execution Bridge (Binance, Bitunix & MT5 CFD)", "broker.tabSubtitle": "100% Opsional (Default OFF). Eksekusi dilakukan secara MANUAL di tab Order, terpisah dari Trade Plan.", "broker.step1Title": "Tahap 1: Persetujuan Risiko Mandiri (Wajib)", "broker.step1Warn": "PERHATIAN: Seluruh kredensial API disimpan secara lokal & terenkripsi di perangkat Anda tanpa server perantara. Segala risiko eksekusi order, ukuran lot, dan fluktuasi pasar sepenuhnya menjadi tanggung jawab pengguna.", "broker.step1ConfirmPlaceholder": "Ketik SETUJU atau GAS untuk membuka pengaturan...", "broker.step1UnlockBtn": "Buka Pengaturan Kredensial Broker", "broker.masterSwitchLabel": "Aktifkan Tab Manual Order Ticket di Dock Kanan", "broker.masterSwitchDesc": "Saat dimatikan, seluruh antarmuka eksekusi order disembunyikan sepenuhnya.", "broker.orderTabTitle": "MANUAL ORDER TICKET", "broker.planSeparatedNotice": "Terpisah tegas dari Trade Plan: setiap parameter order wajib diisi manual.", "mcp.tabTitle": "Local MCP Bridge (Konteks & Kanvas AI Lokal)", "mcp.tabSubtitle": "100% Opsional (Default OFF). Default Read-Only; izin mutasi workspace terpisah dan tetap nol akses order broker.", "mcp.enableLabel": "Aktifkan Server MCP Lokal (127.0.0.1)", "mcp.enableDesc": "Membuka endpoint Streamable HTTP lokal dan berkas runtime privat untuk proxy stdio `trawangan-mcp`.", "mcp.readOnlyGuard": "27 Tool (16 Baca + 11 Mutasi Opt-In), 13 Resource, 8 Prompt + Push Subscriptions. Terisolasi total dari Opt-In Execution Bridge.", "mcp.allowMutationsLabel": "Izinkan Mutasi Chart, Indikator, Coretan, Plan & Alert (Otonom)", "mcp.allowMutationsDesc": "Default OFF. Jika aktif, agen AI dapat menavigasi chart, menggambar (`source: mcp`), memasang indikator, menyusun Trade Plan, & membuat Price Alert secara langsung.", "mcp.mutationsWarning": "Mode Otonom Aktif: Agen bebas memodifikasi analisis kanvas, sedangkan eksekusi order broker/MT5 tetap DIBLOKIR mutlak (`ADR-0031`).", "mcp.portLabel": "Port Loopback Streamable HTTP", "mcp.applyPort": "Terapkan Port", "mcp.tokenLabel": "Bearer Token Lokal (256-bit)", "mcp.regenerateToken": "Buat Ulang Token", "mcp.copyClaudeConfig": "Salin Config Claude Desktop (stdio)", "mcp.copyHttpConfig": "Salin Config Streamable HTTP", "mcp.selfTest": "Self-Test (server/discover)", "mcp.recentActivity": "Aktivitas MCP Terbaru (20 Terakhir)", "mcp.subscribersLabel": "Subscriber Aktif"}, "en": {"common.done": "Done", "common.close": "Close", "common.cancel": "Cancel", "common.save": "Save", "common.delete": "Delete", "common.copied": "Copied!", "common.reset": "Reset", "header.searchPlaceholder": "Search crypto, IDX stocks, gold or macro (Ctrl+K)...", "header.settings": "Settings", "header.tutorial": "Tutorial", "header.indicators": "Indicators", "header.addTab": "Open new chart tab", "header.langTooltip": "Switch Language (Indonesian / English)", "header.watchlistAdd": "Add to Active Watchlist", "header.watchlistRemove": "Remove from Active Watchlist", "header.providerSwitch": "Switch Exchange / Data Feed", "dock.watchlist": "Watchlist & Live Tickers", "dock.alerts": "Price Alerts", "dock.objects": "Object Tree & Indicators", "dock.datawindow": "Data Window Inspector", "dock.plan": "Trade Plan: Preview, Form, Markdown & Vault", "dock.events": "Macroeconomic Calendar", "dock.chat": "Rembug (AI Chat)", "dock.order": "Manual Order & Broker (Optional)", "dock.pine": "Pine Script v6 IDE & Backtester", "dock.hidePanel": "Collapse Panel", "dock.openPanel": "Expand Panel", "plan.tabPreview": "Preview", "plan.tabForm": "Form", "plan.tabText": "Markdown", "plan.tabHistory": "Vault", "plan.editBtn": "Edit", "plan.editInForm": "Edit this plan in Form view", "plan.copyMarkdown": "Copy Markdown table", "plan.newPlan": "New Plan", "plan.deletePlan": "Delete Plan from Chart", "plan.emptyPreviewTitle": "No Active Trade Plan Yet", "plan.emptyPreviewDesc": "Build your structured setup in the Form tab or paste a Markdown table (Ctrl+V) to inspect the clean thesis preview card here.", "plan.createFirstPlan": "Create Trade Plan", "plan.autoAlerts": "Auto-Alerts (Entry, SL & TP)", "plan.applyChanges": "Apply Changes", "plan.applyToChart": "Apply to Chart", "settings.title": "System Settings & Telemetry", "settings.navGeneral": "General, Language & Audio", "settings.navAppearance": "Themes & Colors", "settings.navTypography": "Typography & Text", "settings.navChart": "Canvas & Chart", "settings.navProfile": "Profile & Watermark", "settings.navFeed": "Market Data Feed", "settings.navBroker": "Brokers & Execution", "settings.navMcp": "Local MCP Bridge", "settings.navRembug": "Rembug (AI Chat)", "rembug.title": "Rembug", "rembug.emptyNoProfileTitle": "No LLM Profile Configured", "rembug.emptyNoProfileDesc": "Connect Ollama, LM Studio, or your own cloud API in settings. Zero paywall, API keys stay encrypted locally.", "rembug.emptyReadyDesc": "Discuss chart structure, risk, or active Pine Script strategies.", "rembug.openSettingsBtn": "Configure LLM Profile", "rembug.inputPlaceholder": "Ask about chart structure, plan, or Pine...", "rembug.setupFirstPlaceholder": "Configure an LLM profile in Settings first...", "settings.navSystem": "System & Telemetry", "settings.navAbout": "About & License", "settings.navHelp": "Help & Shortcuts", "settings.langLabel": "Interface Language", "settings.langDesc": "Choose the interface language: Indonesian or English.", "settings.replayTutorialLabel": "Interactive Startup Tour", "settings.replayTutorialDesc": "Replay the interactive onboarding guide for key workflows at any time.", "settings.replayTutorialBtn": "Launch Startup Tour", "about.tagline": "Piercing Through Market Noise · Zero Paywall Forever", "about.desc": "Ultra-lightweight native desktop multi-asset & crypto charting terminal (~45 MB RAM) powered by Tauri v2 Rust, WebGL2 Vela 120 FPS, and local Pine Script v6 with optional manual broker execution.", "about.licenseTitle": "Apache License 2.0 + Mandatory Attribution (NOTICE)", "about.licenseBody": "Licensed under Apache License 2.0. Any fork, modification, or redistribution MUST prominently retain and display original creator attribution in the NOTICE file, documentation, and About UI dialog.", "tour.badge": "TRAWANGAN QUICK TOUR", "tour.skip": "Skip Tour", "tour.prev": "Back", "tour.next": "Next", "tour.finish": "Start Charting", "tour.step1Title": "Welcome to trawangan!", "tour.step1Body": "Ultra-lightweight native charting terminal (~45 MB RAM) with zero paywalls. Pick your preferred language and color mode below to get started.", "tour.step2Title": "Multi-Asset & Macro Search (Ctrl+K)", "tour.step2Body": "Start typing anywhere on the canvas or press Ctrl+K to open Crypto pairs (Binance, Indodax IDR, Bitunix), Crypto Macro Indices (TOTAL, BTC.D), IDX Stocks, and COMEX Gold (XAUUSD / GC=F).", "tour.step3Title": "Draw by Holding (Shift+D / ~) & Scribble Erase", "tour.step3Body": "Hold ~ or press Shift+D and sketch directly on the chart to create Trendlines, Boxes, or Fibs automatically. Scribble zig-zag over any shape to erase it instantly.", "tour.step4Title": "Plan Tab & Docked Thesis Preview (Ctrl+Shift+P)", "tour.step4Body": "Your thesis card lives cleanly inside the Preview sub-tab of the right-hand Plan dock so candlesticks stay unobstructed. Enjoy lossless Form <-> Markdown sync, Dual-Entry, R-Multiples, and Vault.", "tour.step5Title": "Pine Script v6 IDE (Alt+E) & 6x Ultra HD Snapshots", "tour.step5Body": "Run unlimited custom Pine v6 indicators in an isolated Web Worker, and export crisp up-to-6x snapshots with a dedicated Side-by-Side Thesis Panel (Ctrl+Shift+S).", "tour.step6Title": "Opt-In Broker Execution Bridge (Binance, Bitunix, MT5)", "tour.step6Body": "Broker connectivity is 100% OFF by default to prevent impulsive clicks. Whenever you want manual execution, unlock it in Settings -> Brokers & Execution.", "broker.tabTitle": "Opt-In Execution Bridge (Binance, Bitunix & MT5 CFD)", "broker.tabSubtitle": "100% Optional (Default OFF). Orders are placed MANUALLY in the Order tab, strictly decoupled from Trade Plans.", "broker.step1Title": "Step 1: Self-Custody & Execution Risk Acknowledgement", "broker.step1Warn": "IMPORTANT: All API credentials are encrypted locally on your machine with zero cloud relays. You bear 100% responsibility for manual order parameters, lot sizing, leverage, and market execution risks.", "broker.step1ConfirmPlaceholder": "Type AGREE or GAS to unlock broker setup...", "broker.step1UnlockBtn": "Unlock Broker Configuration", "broker.masterSwitchLabel": "Enable Manual Order Ticket Tab in Right Dock", "broker.masterSwitchDesc": "When turned OFF, all order entry controls and dock icons are completely hidden.", "broker.orderTabTitle": "MANUAL ORDER TICKET", "broker.planSeparatedNotice": "Strictly decoupled from Trade Plans: all order fields require explicit manual entry.", "mcp.tabTitle": "Local MCP Bridge (Local AI Context & Canvas)", "mcp.tabSubtitle": "100% Optional (Default OFF). Read-Only by default; workspace mutations require a separate gate with zero broker execution access.", "mcp.enableLabel": "Enable Local MCP Server (127.0.0.1)", "mcp.enableDesc": "Starts the local Streamable HTTP endpoint and writes private runtime info for the `trawangan-mcp` stdio proxy.", "mcp.readOnlyGuard": "27 Tools (16 Read-Only + 11 Opt-In Mutations), 13 Resources, 8 Prompts + Push Subscriptions. Completely isolated from Opt-In Execution Bridge.", "mcp.allowMutationsLabel": "Allow Chart, Indicator, Drawing, Plan & Alert Mutations (Autonomous)", "mcp.allowMutationsDesc": "Default OFF. When enabled, AI agents can navigate charts, annotate (`source: mcp`), manage indicators, plot Trade Plans, and set Price Alerts autonomously.", "mcp.mutationsWarning": "Autonomous Mode Active: Agents may edit canvas analysis freely, while broker/MT5 order execution remains strictly BLOCKED (`ADR-0031`).", "mcp.portLabel": "Loopback Streamable HTTP Port", "mcp.applyPort": "Apply Port", "mcp.tokenLabel": "Local Bearer Token (256-bit)", "mcp.regenerateToken": "Regenerate Token", "mcp.copyClaudeConfig": "Copy Claude Desktop Config (stdio)", "mcp.copyHttpConfig": "Copy Streamable HTTP Config", "mcp.selfTest": "Self-Test (server/discover)", "mcp.recentActivity": "Recent MCP Activity (Last 20)", "mcp.subscribersLabel": "Active Subscribers"}};
  var LANGS = [
    { code: 'id', shortLabel: 'ID', label: 'Bahasa Indonesia', badge: 'ID' },
    { code: 'en', shortLabel: 'EN', label: 'English', badge: 'EN' }
  ];
  var LKEY = 'tradenata_lang_v1', SKEY = 'tradenata_sound_v1';
  var st = { lang: 'id', sound: true, vol: 0.8 };
  try { var l = localStorage.getItem(LKEY); if (l === 'en' || l === 'id') st.lang = l; } catch (e) {}
  try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s) { if (typeof s.enabled === 'boolean') st.sound = s.enabled; if (typeof s.vol === 'number') st.vol = Math.max(0, Math.min(1, s.vol)); } } catch (e) {}

  function tr(key, fallback) { return (DICTS[st.lang] && DICTS[st.lang][key]) || (DICTS.id && DICTS.id[key]) || fallback || key; }

  // ---------- Audio chime (Web Audio API, tanpa file eksternal) ----------
  var audioCtx = null;
  function getCtx() {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === 'suspended') { audioCtx.resume().catch(function () {}); }
    return audioCtx;
  }
  function playAlertChime() {
    if (!st.sound) return;
    try {
      var ctx = getCtx(); if (!ctx) return;
      var now = ctx.currentTime, v = st.vol;
      var o1 = ctx.createOscillator(), g1 = ctx.createGain();
      o1.type = 'sine'; o1.frequency.setValueAtTime(880, now);
      g1.gain.setValueAtTime(0.001, now); g1.gain.exponentialRampToValueAtTime(0.35 * v, now + 0.02); g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      o1.connect(g1); g1.connect(ctx.destination); o1.start(now); o1.stop(now + 0.46);
      var o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'triangle'; o2.frequency.setValueAtTime(1318.51, now + 0.08);
      g2.gain.setValueAtTime(0.001, now + 0.08); g2.gain.exponentialRampToValueAtTime(0.4 * v, now + 0.1); g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
      o2.connect(g2); g2.connect(ctx.destination); o2.start(now + 0.08); o2.stop(now + 0.71);
    } catch (e) {}
  }
  function playSuccessPip() {
    if (!st.sound) return;
    try {
      var ctx = getCtx(); if (!ctx) return;
      var now = ctx.currentTime, v = st.vol;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(587.33, now); o.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      g.gain.setValueAtTime(0.001, now); g.gain.exponentialRampToValueAtTime(0.18 * v, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.21);
    } catch (e) {}
  }
  function saveSound() { try { localStorage.setItem(SKEY, JSON.stringify({ enabled: st.sound, vol: st.vol })); } catch (e) {} }
  function setLang(code) { if (code !== 'id' && code !== 'en') return; st.lang = code; try { localStorage.setItem(LKEY, code); } catch (e) {} document.documentElement.lang = code; renderTerminal(); applyLabels(); }

  // label elements di UI utama yang ikut bahasa (data-tn-key)
  function applyLabels() {
    document.querySelectorAll('[data-tn-key]').forEach(function (el) {
      var k = el.getAttribute('data-tn-key'), isTitle = el.hasAttribute('data-tn-title');
      var txt = tr(k, null);
      if (el.getAttribute('data-tn-nofallback') === '1' && !(DICTS[st.lang] && DICTS[st.lang][k])) return;
      if (isTitle) el.title = txt; else el.textContent = txt;
    });
    try { document.title = 'TradeNata · XAUUSD Chart & Pattern Finder'; } catch (e) {}
  }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function ensureCss() {
    if (document.getElementById('tnqCss')) return;
    var css = document.createElement('style'); css.id = 'tnqCss';
    css.textContent = [
      '.tnq-wrap{padding:2px 2px 18px;display:flex;flex-direction:column;gap:12px;color:var(--text-body);}',
      '.tnq-head{font-size:15px;font-weight:800;color:var(--text-primary);}',
      '.tnq-sub{font-size:12px;color:var(--text-muted);line-height:1.5;}',
      '.tnq-block{border:1px solid var(--border-subtle);border-radius:12px;padding:12px;background:var(--capsule-bg);}',
      '.tnq-title{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px;}',
      '.tnq-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.tnq-lbl{font-size:12.5px;font-weight:600;color:var(--text-body);}',
      '.tnq-chips{display:flex;gap:8px;flex-wrap:wrap;}',
      '.tnq-chip{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:transparent;color:var(--text-body);font:700 12.5px inherit;cursor:pointer;}',
      '.tnq-chip:hover{border-color:var(--border-hover);color:var(--text-primary);}',
      '.tnq-chip.active{background:var(--capsule-bg);border-color:var(--cyan);color:var(--text-primary);box-shadow:0 0 0 2px var(--border-cyan);}',
      '.tnq-badge{font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:6px;background:var(--capsule-bg);color:var(--text-muted);}',
      '.tnq-btn{padding:8px 13px;border-radius:9px;border:1px solid var(--border-subtle);background:var(--bg-elevated);color:var(--text-primary);font:700 12.5px inherit;cursor:pointer;}',
      '.tnq-btn:hover{border-color:var(--cyan);}',
      '.tnq-btn.primary{border-color:var(--cyan);}',
      '.tnq-slider{width:100%;accent-color:var(--cyan);}',
      '.tnq-note{font-size:11.5px;color:var(--text-muted);line-height:1.5;}',
      '.tnq-ok{color:var(--emerald);font-weight:700;}.tnq-warn{color:var(--gold);font-weight:700;}',
      '.tnq-credit{font-size:11px;color:var(--text-dim);}'
    ].join('');
    document.head.appendChild(css);
  }

  function renderTerminal() {
    var host = document.getElementById('chartSettingsBody'); if (!host) return;
    ensureCss();
    var langChips = LANGS.map(function (lg) { return '<button type="button" class="tnq-chip' + (st.lang === lg.code ? ' active' : '') + '" data-lang="' + lg.code + '"><span class="tnq-badge">' + lg.badge + '</span><span>' + esc(lg.label) + ' (' + lg.shortLabel + ')</span></button>'; }).join('');
    host.innerHTML =
      '<div class="tnq-wrap">' +
        '<div><div class="tnq-head">' + esc(tr('header.settings')) + ' · Terminal</div>' +
        '<div class="tnq-sub">' + esc(tr('settings.langDesc')) + '</div></div>' +
        '<div class="tnq-block"><div class="tnq-title">' + esc(tr('settings.langLabel')) + '</div>' +
          '<div class="tnq-chips">' + langChips + '</div>' +
          '<div class="tnq-note" style="margin-top:8px">' + esc(tr('header.langTooltip')) + ' — 115 key i18n (Indonesia / English). Panel Terminal &amp; Tema ikut bahasa terpilih.</div></div>' +
        '<div class="tnq-block"><div class="tnq-title">Audio Chime &amp; Notifikasi Suara</div>' +
          '<div class="tnq-row"><span class="tnq-lbl">Chime saat alert harga / sinyal pattern terpicu (A5 → E6 kristal)</span>' +
            '<button type="button" class="tnq-chip' + (st.sound ? ' active' : '') + '" id="tnqSoundBtn">' + (st.sound ? '✓ ON' : 'OFF') + '</button></div>' +
          '<div style="margin-top:10px" class="tnq-row"><span class="tnq-lbl">Volume chime</span><span class="tnq-lbl" id="tnqVolLbl">' + Math.round(st.vol * 100) + '%</span></div>' +
          '<input type="range" min="0" max="100" value="' + Math.round(st.vol * 100) + '" class="tnq-slider" id="tnqVol">' +
          '<div class="tnq-chips" style="margin-top:10px"><button type="button" class="tnq-btn primary" id="tnqTestChime">Tes Chime Alert</button><button type="button" class="tnq-btn" id="tnqTestPip">Tes Success Pip</button></div>' +
          '<div class="tnq-note" style="margin-top:8px">Nada disintesis langsung via Web Audio API (tanpa file audio) — diadaptasi dari <b>soundService.ts</b> Trawangan.</div></div>' +
        '<div class="tnq-block"><div class="tnq-title">Broker Bridge (MT5) — status</div>' +
          '<div class="tnq-note"><span class="tnq-warn">Belum di-port:</span> Broker Bridge Trawangan = Rust core IPC (<b>broker_bridge.rs</b>, port default <b>15555</b>) + Expert Advisor MT5 <b>v2.12+</b> (generator EA di <b>mt5BridgeAdvisorTemplate.ts</b>: pre-setup pending order, trailing R, partial TP/SL, proteksi posisi, history). Fitur ini butuh komponen native Tauri/Rust yang tidak ada di web TradeNata (server PowerShell lokal). Menu: Broker &amp; eksekusi order manual, verifikasi koneksi, akun (balance/equity/margin), watch symbol MT5.</div></div>' +
        '<div class="tnq-credit">Diadaptasi dari KaleksananBarqi/trawangan (Apache-2.0): 37 theme presets + dual-theme decoupling (themes.ts/themeEngine.ts), audio chime (soundService.ts), i18n 3 bahasa (i18n/index.ts), struktur Settings tabs.</div>' +
      '</div>';
    host.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });
    var sb = host.querySelector('#tnqSoundBtn'); if (sb) sb.addEventListener('click', function () { st.sound = !st.sound; saveSound(); renderTerminal(); });
    var vl = host.querySelector('#tnqVol'); if (vl) vl.addEventListener('input', function () { st.vol = Number(vl.value) / 100; var lab = host.querySelector('#tnqVolLbl'); if (lab) lab.textContent = Math.round(st.vol * 100) + '%'; saveSound(); });
    var tc = host.querySelector('#tnqTestChime'); if (tc) tc.addEventListener('click', function () { playAlertChime(); });
    var tp = host.querySelector('#tnqTestPip'); if (tp) tp.addEventListener('click', function () { playSuccessPip(); });
  }

  function init() {
    var nav = document.getElementById('setNav');
    if (nav && !nav.querySelector('[data-sec="terminal"]')) {
      var btn = document.createElement('button');
      btn.className = 'set-tab'; btn.dataset.sec = 'terminal';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="14" rx="2"/><path d="M7 21h10M9 8l2.5 2L9 12M13 12h3"/></svg><span>Terminal</span>';
      var themesTab = nav.querySelector('[data-sec="themes"]');
      if (themesTab && themesTab.nextSibling) nav.insertBefore(btn, themesTab.nextSibling); else nav.appendChild(btn);
      btn.addEventListener('click', function () { nav.querySelectorAll('.set-tab').forEach(function (b) { b.classList.toggle('active', b === btn); }); setTimeout(renderTerminal, 0); }, true);
    }
    document.documentElement.lang = st.lang;
    applyLabels();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TNChime = { play: playAlertChime, pip: playSuccessPip, isEnabled: function () { return st.sound; }, setEnabled: function (v) { st.sound = !!v; saveSound(); }, setVolume: function (v) { st.vol = Math.max(0, Math.min(1, Number(v) || 0)); saveSound(); } };
  window.TNTerminal = { tr: tr, setLang: setLang, getLang: function () { return st.lang; }, languages: LANGS, renderTerminal: renderTerminal, render: renderTerminal };
})();
