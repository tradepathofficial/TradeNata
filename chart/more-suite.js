/* ============================================================
   TradeNata · MORE SUITE (batch 3 adaptasi Trawangan)
   - Custom Theme Editor (AppearanceTab): buat/simpan/update/hapus tema user,
     import/export palet JSON, tema user muncul di galeri 37 preset
   - Watchlist Panel (watchlistRegistryService): daftar simbol + harga live
     (XAUUSD_LOCAL + pair Bittime) via /api/bittime/symbols
   - Symbol Search Modal (SymbolSearchModal): Ctrl+K cari & buka simbol
   ============================================================ */
(function () {
  'use strict';
  if (!window.TN) return;
  var WTKEY = 'tradenata_watchlist_v1', UTKEY = 'tradenata_theme_user_v1';
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  function hex2rgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return [0, 0, 0]; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function toHex(rgb) { return '#' + rgb.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return ('0' + v.toString(16)).slice(-2); }).join(''); }
  function rgba(hex, a) { var c = hex2rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mix(a, b, t) { var x = hex2rgb(a), y = hex2rgb(b); return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function lum(hex) { var c = hex2rgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }

  // ================= A. CUSTOM THEME EDITOR =================
  var userThemes = [];
  try { var ut = JSON.parse(localStorage.getItem(UTKEY) || '[]'); if (Array.isArray(ut)) userThemes = ut; } catch (e) {}
  function saveUserThemes() { try { localStorage.setItem(UTKEY, JSON.stringify(userThemes)); } catch (e) {} }
  function registerUserThemes() {
    if (!window.TNThemes || !TNThemes.presets) return;
    userThemes.forEach(function (t) { if (t && t.id) TNThemes.presets[t.id] = t; });
  }
  function isUserTheme(id) { return /^u_/.test(String(id || '')); }
  function buildUserTheme(base, o) {
    var dark = o.mode !== 'light';
    var bg = o.bg || '#0f0f0f', text = o.text || '#e5e7eb';
    var cont = mix(bg, text, dark ? 0.05 : 0.05), panel = o.panel || mix(bg, text, dark ? 0.08 : 0.085);
    var elev = mix(bg, text, 0.12), hover = mix(bg, text, 0.16);
    var bull = o.bull || '#26a69a', bear = o.bear || '#ef5350';
    var brand = o.primary || '#2962ff', cyan = o.cyan || brand;
    var border = mix(bg, text, dark ? 0.14 : 0.14);
    var grid = rgba(text, dark ? 0.08 : 0.09);
    return {
      id: o.id, name: o.name || 'Tema Kustom', badge: 'CUSTOM', mode: o.mode || 'dark',
      description: o.description || ('Tema kustom pengguna · palet dari ' + ((base && base.name) || 'preset')),
      isCustom: true,
      tokens: { bgDarkest: bg, bgSurface: bg, bgContainer: cont, bgPanel: panel, bgElevated: elev, bgHover: hover, bgSecondary: cont, borderHairline: border, borderSubtle: mix(bg, text, 0.10), brandPrimary: brand, brandCyan: cyan, bullColor: bull, bullGlow: rgba(bull, dark ? 0.22 : 0.28), bearColor: bear, bearGlow: rgba(bear, dark ? 0.25 : 0.28), textMain: text, textMuted: mix(text, bg, 0.35), textPrimary: text },
      chart: { background: bg, gridColor: grid, textColor: text, borderColor: border, upColor: bull, downColor: bear, borderUpColor: bull, borderDownColor: bear, wickUpColor: bull, wickDownColor: bear }
    };
  }
  var ed = { baseId: '', id: '', name: '', mode: 'dark', bg: '#0f0f0f', panel: '#1b1b1b', primary: '#2962ff', cyan: '#22d3ee', bull: '#26a69a', bear: '#ef5350', text: '#e5e7eb' };
  function edFillFrom(id) {
    var p = (window.TNThemes && TNThemes.presets && TNThemes.presets[id]) || null; if (!p) return;
    ed.baseId = id; ed.name = p.name + (isUserTheme(id) ? '' : ' (Kustom)'); ed.mode = p.mode;
    ed.bg = p.tokens.bgDarkest; ed.panel = p.tokens.bgPanel; ed.primary = p.tokens.brandPrimary; ed.cyan = p.tokens.brandCyan || p.tokens.brandPrimary;
    ed.bull = p.tokens.bullColor; ed.bear = p.tokens.bearColor; ed.text = p.tokens.textMain;
    if (isUserTheme(id)) ed.id = id;
  }
  function renderEditor(host) {
    if (!host || !window.TNThemes) return;
    var old = document.getElementById('tnEdBlock'); if (old) old.remove();
    var P = TNThemes.presets;
    var baseOpts = Object.keys(P).map(function (id) { return '<option value="' + id + '"' + (ed.baseId === id ? ' selected' : '') + '>' + esc(P[id].name) + (isUserTheme(id) ? ' ★' : '') + '</option>'; }).join('');
    var userOpts = userThemes.map(function (t) { return '<option value="' + t.id + '"' + (ed.id === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('');
    var wrap = document.createElement('div'); wrap.id = 'tnEdBlock'; wrap.className = 'tns-block'; wrap.style.marginTop = '4px';
    function col(id, lbl, v) { return '<label style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;padding:4px 0"><span>' + lbl + '</span><input type="color" id="' + id + '" value="' + (v || '#000000').slice(0, 7) + '" style="width:34px;height:26px;border:1px solid var(--border-subtle);border-radius:6px;background:transparent;cursor:pointer"></label>'; }
    wrap.innerHTML =
      '<div class="tns-block-title">Editor Tema Kustom</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">' +
        '<div><div style="font-size:11px;color:var(--text-muted);margin-bottom:3px">Mulai dari preset</div><select id="tnEdBase" class="tns-slot-sel">' + baseOpts + '</select></div>' +
        '<div><div style="font-size:11px;color:var(--text-muted);margin-bottom:3px">Tema user tersimpan</div><select id="tnEdUser" class="tns-slot-sel"><option value="">— pilih —</option>' + userOpts + '</select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 96px;gap:8px;margin-bottom:6px">' +
        '<input id="tnEdName" class="tns-slot-sel" placeholder="Nama tema baru…" value="' + esc(ed.name) + '">' +
        '<select id="tnEdMode" class="tns-slot-sel"><option value="dark"' + (ed.mode === 'dark' ? ' selected' : '') + '>Dark</option><option value="light"' + (ed.mode === 'light' ? ' selected' : '') + '>Light</option></select>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 16px">' + col('tnEdBg', 'Background', ed.bg) + col('tnEdPanel', 'Panel', ed.panel) + col('tnEdPrimary', 'Primary / aksen', ed.primary) + col('tnEdCyan', 'Cyan / highlight', ed.cyan) + col('tnEdBull', 'Bull (naik)', ed.bull) + col('tnEdBear', 'Bear (turun)', ed.bear) + col('tnEdText', 'Teks utama', ed.text) + '</div>' +
      '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px">' +
        '<button type="button" class="tns-chip" id="tnEdSave" style="border-color:var(--cyan);color:var(--text-primary)">Simpan tema baru</button>' +
        '<button type="button" class="tns-chip" id="tnEdUpdate">Update tema user</button>' +
        '<button type="button" class="tns-chip" id="tnEdDel">Hapus</button>' +
        '<button type="button" class="tns-chip" id="tnEdExport">Export JSON</button>' +
        '<button type="button" class="tns-chip" id="tnEdImport">Import JSON</button>' +
      '</div>' +
      '<div class="tns-sub" id="tnEdMsg" style="margin-top:6px">Tema user ditandai ★ di galeri & dropdown. Export = copy JSON palet ke clipboard; Import = paste JSON (atau nama + 7 kode warna hex).</div>';
    var wrapEl = host.querySelector('.tns-wrap');
    if (wrapEl && wrapEl.parentElement === host) host.insertBefore(wrap, wrapEl.nextSibling); else host.appendChild(wrap);
    var $ = function (id) { return wrap.querySelector('#' + id); };
    $('tnEdBase').addEventListener('change', function (e) { edFillFrom(e.target.value); var keep = document.getElementById('tnEdBlock'); if (keep) keep.remove(); renderEditor(host); });
    $('tnEdUser').addEventListener('change', function (e) { if (e.target.value) { edFillFrom(e.target.value); var keep = document.getElementById('tnEdBlock'); if (keep) keep.remove(); renderEditor(host); } });
    $('tnEdName').addEventListener('input', function (e) { ed.name = e.target.value; });
    $('tnEdMode').addEventListener('change', function (e) { ed.mode = e.target.value; });
    [['tnEdBg', 'bg'], ['tnEdPanel', 'panel'], ['tnEdPrimary', 'primary'], ['tnEdCyan', 'cyan'], ['tnEdBull', 'bull'], ['tnEdBear', 'bear'], ['tnEdText', 'text']].forEach(function (p) { $(p[0]).addEventListener('input', function (e) { ed[p[1]] = e.target.value; }); });
    function msg(t) { var m = $('tnEdMsg'); if (m) m.textContent = t; }
    $('tnEdSave').addEventListener('click', function () {
      if (!ed.name.trim()) { msg('Isi nama tema dulu.'); return; }
      var id = 'u_' + Date.now().toString(36);
      var t = buildUserTheme(TNThemes.presets[ed.baseId], Object.assign({}, ed, { id: id, name: ed.name.trim() }));
      userThemes.push(t); saveUserThemes(); TNThemes.presets[id] = t;
      ed.id = id; TNThemes.setPreset(id, t.mode);
      setTimeout(function () { var h = document.getElementById('chartSettingsBody'); if (h && h.querySelector('.tns-wrap')) { var g = document.getElementById('tnEdBlock'); if (g) g.remove(); renderEditor(h); } }, 60);
      msg('Tema "' + t.name + '" disimpan & diterapkan (' + t.mode + ').');
    });
    $('tnEdUpdate').addEventListener('click', function () {
      if (!ed.id || !isUserTheme(ed.id)) { msg('Pilih tema user dulu di dropdown kanan atas.'); return; }
      var t = buildUserTheme(TNThemes.presets[ed.baseId] || TNThemes.presets[ed.id], Object.assign({}, ed, { id: ed.id, name: ed.name.trim() || 'Tema Kustom' }));
      for (var i = 0; i < userThemes.length; i++) if (userThemes[i].id === ed.id) userThemes[i] = t;
      saveUserThemes(); TNThemes.presets[ed.id] = t;
      var st = TNThemes.getState(); TNThemes.setPreset(ed.id, t.mode);
      msg('Tema "' + t.name + '" diperbarui.');
    });
    $('tnEdDel').addEventListener('click', function () {
      var id = ed.id || $('tnEdUser').value; if (!id || !isUserTheme(id)) { msg('Pilih tema user yang mau dihapus.'); return; }
      userThemes = userThemes.filter(function (t) { return t.id !== id; }); saveUserThemes(); delete TNThemes.presets[id];
      var st = TNThemes.getState();
      if (st.dark === id) TNThemes.setPreset(TNThemes.DEFAULT_ID, 'dark');
      if (st.light === id) TNThemes.setPreset(TNThemes.DEFAULT_ID, 'light');
      ed.id = ''; setTimeout(function () { var h = document.getElementById('chartSettingsBody'); if (h && h.querySelector('.tns-wrap')) { var g = document.getElementById('tnEdBlock'); if (g) g.remove(); renderEditor(h); } }, 60);
      msg('Tema dihapus.');
    });
    $('tnEdExport').addEventListener('click', function () {
      var id = ed.id || ed.baseId || TNThemes.getState().dark;
      var t = (ed.id && TNThemes.presets[ed.id]) ? TNThemes.presets[ed.id] : buildUserTheme(TNThemes.presets[ed.baseId], Object.assign({}, ed, { id: 'export', name: ed.name || 'Tema' }));
      var json = JSON.stringify({ name: t.name, mode: t.mode, tokens: t.tokens, chart: t.chart });
      try { navigator.clipboard.writeText(json); msg('JSON palet "' + t.name + '" tercopy ke clipboard (' + json.length + ' char).'); } catch (e) { msg(json.slice(0, 200)); }
    });
    $('tnEdImport').addEventListener('click', function () {
      var txt = prompt('Paste JSON tema (hasil Export) di sini:'); if (!txt) return;
      try {
        var j = JSON.parse(txt); if (!j.tokens || !j.tokens.bgDarkest) throw new Error('tokens tidak lengkap');
        var id = 'u_' + Date.now().toString(36);
        var t = { id: id, name: (j.name || 'Tema Import') + ' (import)', badge: 'IMPORT', mode: j.mode === 'light' ? 'light' : 'dark', description: 'Tema hasil import JSON', isCustom: true, tokens: j.tokens, chart: j.chart || buildUserTheme(null, { id: id, mode: j.mode, bg: j.tokens.bgDarkest, text: j.tokens.textMain, bull: j.tokens.bullColor, bear: j.tokens.bearColor, primary: j.tokens.brandPrimary, cyan: j.tokens.brandCyan, panel: j.tokens.bgPanel }).chart };
        userThemes.push(t); saveUserThemes(); TNThemes.presets[id] = t; TNThemes.setPreset(id, t.mode); msg('Tema import "' + t.name + '" diterapkan.');
      } catch (e) { msg('JSON tidak valid: ' + e.message); }
    });
  }
  // observer: setiap galeri Tema di-render ulang, pasang editor di bawahnya
  function hookGallery() {
    var host = document.getElementById('chartSettingsBody'); if (!host) return;
    var mo = new MutationObserver(function () {
      if (host.querySelector('.tns-wrap') && !document.getElementById('tnEdBlock')) {
        if (!ed.baseId) { var st = window.TNThemes ? TNThemes.getState() : null; edFillFrom((st && st.activePreset && st.activePreset !== '__default') ? st.activePreset : 'tradingview'); }
        renderEditor(host);
      }
    });
    mo.observe(host, { childList: true });
  }

  // ================= B. WATCHLIST + SYMBOL SEARCH =================
  var watch = ['XAUUSD_LOCAL'];
  try { var wl = JSON.parse(localStorage.getItem(WTKEY) || 'null'); if (Array.isArray(wl) && wl.length) watch = wl; } catch (e) {}
  function saveWatch() { try { localStorage.setItem(WTKEY, JSON.stringify(watch)); } catch (e) {} }
  var symCache = { ts: 0, list: [], map: {} };
  function loadSymbols(cb) {
    if (Date.now() - symCache.ts < 15000 && symCache.list.length) { if (cb) cb(); return; }
    fetch('/api/bittime/symbols', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      var data = (d && d.data) || {}; var list = [], map = {};
      ['usdt', 'Gold', 'idr', 'Meme', 'L1&L2', 'NEW'].forEach(function (g) {
        (data[g] || []).forEach(function (it) {
          if (!it || !it.k) return;
          var sym = String(it.k).toLowerCase();
          if (!map[sym]) { map[sym] = { k: sym, n: it.n || sym.toUpperCase(), c: it.c, r: it.r }; list.push(map[sym]); }
        });
      });
      symCache = { ts: Date.now(), list: list, map: map };
      if (cb) cb();
    }).catch(function () { if (cb) cb(); });
  }
  function watchPrice(sym) {
    if (sym === 'XAUUSD_LOCAL') {
      var p = (window.TNXauLive && TNXauLive.state && TNXauLive.state.lastPx != null) ? TNXauLive.state.lastPx : null;
      if (p == null) { var c = TN.getActiveCandles ? TN.getActiveCandles() : []; if (c.length) p = c[c.length - 1][4]; }
      return { p: p, r: null };
    }
    var m = symCache.map[sym]; if (!m) return { p: null, r: null };
    return { p: Number(m.c), r: Number(m.r) };
  }
  function wLabel(sym) { return sym === 'XAUUSD_LOCAL' ? 'XAUUSD' : sym.toUpperCase(); }
  function renderWatchlist() {
    var p = document.getElementById('tnWatchPanel'); if (!p) return;
    loadSymbols(function () {
      var rows = watch.map(function (sym) {
        var q = watchPrice(sym); var r = (q.r != null && isFinite(q.r)) ? q.r : null;
        var price = q.p != null ? (sym === 'XAUUSD_LOCAL' && TN.fmtPrice ? TN.fmtPrice(q.p) : (q.p >= 100 ? q.p.toFixed(2) : q.p.toPrecision(5))) : '…';
        var chg = r != null ? '<span style="color:' + (r >= 0 ? '#22c55e' : '#f87171') + '">' + (r >= 0 ? '+' : '') + (r * 100).toFixed(2) + '%</span>' : '';
        return '<div class="wl-row" data-sym="' + sym + '" style="display:flex;align-items:center;gap:8px;padding:7px 6px;border-bottom:1px solid var(--border-subtle);cursor:pointer"><b style="flex:1;font-size:12px;color:var(--text-primary)">' + esc(wLabel(sym)) + '</b><span style="font:700 11.5px JetBrains Mono,monospace">' + price + '</span>' + chg + '<button class="wl-del" data-del="' + sym + '" style="background:none;border:none;color:var(--text-muted);cursor:pointer">✕</button></div>';
      }).join('');
      var dl = '<datalist id="wlDl"><option value="XAUUSD_LOCAL">XAUUSD_LOCAL (lokal)</option>' + symCache.list.map(function (s) { return '<option value="' + s.k + '">' + esc(s.n) + '</option>'; }).join('') + '</datalist>';
      p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:12.5px;color:var(--text-primary)">Watchlist</b><button id="wlClose" style="background:none;border:none;color:var(--text-muted);cursor:pointer">✕</button></div>' +
        '<div style="display:flex;gap:6px;margin-bottom:8px"><input id="wlAdd" list="wlDl" placeholder="Tambah simbol… (mis. btcusdt)" style="flex:1;min-width:0;background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:8px;padding:6px 8px;color:var(--text-primary);font:600 12px inherit;outline:none">' + dl + '<button id="wlAddBtn" style="border:1px solid var(--cyan);background:transparent;color:var(--cyan);border-radius:8px;padding:0 10px;font-weight:800;cursor:pointer">＋</button></div>' +
        (rows || '<div style="color:var(--text-muted);font-size:11.5px;padding:6px">Watchlist kosong. Tambahkan simbol di atas atau tekan Ctrl+K.</div>') +
        '<div style="font-size:10.5px;color:var(--text-dim);margin-top:6px">Harga: live XAU + ticker Bittime (refresh 15 dtk) · klik baris untuk buka tab · Ctrl+K cari simbol</div>';
      p.querySelector('#wlClose').addEventListener('click', function () { p.classList.remove('open'); });
      p.querySelector('#wlAddBtn').addEventListener('click', function () {
        var v = p.querySelector('#wlAdd').value.trim().toLowerCase(); if (!v) return;
        if (v !== 'xauusd_local' && !symCache.map[v]) { TNExtras && TNExtras.toast && TNExtras.toast('Simbol tidak dikenal: ' + v); return; }
        var sym = v === 'xauusd_local' ? 'XAUUSD_LOCAL' : v;
        if (watch.indexOf(sym) < 0) { watch.push(sym); saveWatch(); renderWatchlist(); }
      });
      p.querySelectorAll('.wl-row').forEach(function (row) {
        row.addEventListener('click', function (e) { if (e.target.closest('.wl-del')) return; var sym = row.dataset.sym; if (window.TNTabs && TNTabs.open) TNTabs.open(sym); });
      });
      p.querySelectorAll('.wl-del').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); watch = watch.filter(function (s) { return s !== b.dataset.del; }); saveWatch(); renderWatchlist(); }); });
    });
  }
  function buildWatchUi() {
    var row = document.getElementById('tnToolsRow'); if (!row || document.getElementById('tnWatchBtn')) return;
    var b = document.createElement('button'); b.className = 'tn-tool'; b.id = 'tnWatchBtn'; b.title = 'Watchlist (simbol + harga live)';
    b.textContent = 'Watchlist';
    b.addEventListener('click', function () { var p = document.getElementById('tnWatchPanel'); if (p) { p.classList.toggle('open'); if (p.classList.contains('open')) renderWatchlist(); } });
    row.insertBefore(b, row.firstChild);
    var p = document.createElement('div'); p.id = 'tnWatchPanel';
    p.style.cssText = 'position:absolute;top:130px;right:112px;width:265px;max-height:55%;overflow:auto;z-index:40;background:var(--glass-dock);border:1px solid var(--border-hover);border-radius:12px;padding:10px;box-shadow:0 18px 44px rgba(0,0,0,.45);backdrop-filter:blur(12px);display:none;color:var(--text-body);';
    var st = document.createElement('style'); st.textContent = '#tnWatchPanel.open{display:block !important;}'; document.head.appendChild(st);
    (document.getElementById('chartStage') || TN.chartStage).appendChild(p);
    setInterval(function () { if (p.classList.contains('open')) renderWatchlist(); }, 15000);
  }

  // ---------- Symbol search modal (Ctrl+K) ----------
  function openSearch() {
    if (document.getElementById('tnSearchBackdrop')) return;
    var bd = document.createElement('div'); bd.id = 'tnSearchBackdrop';
    bd.style.cssText = 'position:fixed;inset:0;z-index:9997;background:rgba(2,6,16,.55);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;';
    bd.innerHTML = '<div style="width:min(520px,92vw);background:var(--bg-elevated);border:1px solid var(--border-hover);border-radius:14px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.6);color:var(--text-body)">' +
      '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--border-subtle)"><input id="tnSearchInput" placeholder="Cari simbol: XAUUSD, BTC, ETH, SOL… (Enter buka · Esc tutup)" style="flex:1;background:transparent;border:none;outline:none;color:var(--text-primary);font:600 14px inherit"></div>' +
      '<div id="tnSearchList" style="max-height:50vh;overflow:auto;padding:6px"></div></div>';
    document.body.appendChild(bd);
    var input = bd.querySelector('#tnSearchInput'), listEl = bd.querySelector('#tnSearchList');
    var all = [{ k: 'XAUUSD_LOCAL', n: 'XAUUSD · XAU/USD (data lokal MT5)' }];
    function draw() {
      loadSymbols(function () {
        var q = input.value.trim().toLowerCase();
        var items = all.concat(symCache.list.map(function (s) { return { k: s.k, n: s.n }; })).filter(function (s) { return !q || s.k.indexOf(q) >= 0 || s.n.toLowerCase().indexOf(q) >= 0; }).slice(0, 60);
        listEl.innerHTML = items.map(function (s) { var pr = watchPrice(s.k); return '<div class="ts-item" data-sym="' + s.k + '" style="display:flex;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:12.5px"><span><b>' + esc(s.n) + '</b> <span style="color:var(--text-muted);font-size:11px">' + s.k + '</span></span>' + (pr.p != null ? '<span style="font:700 11.5px JetBrains Mono,monospace">' + (s.k === 'XAUUSD_LOCAL' ? (TN.fmtPrice ? TN.fmtPrice(pr.p) : pr.p) : Number(pr.p).toPrecision(6)) + '</span>' : '') + '</div>'; }).join('') || '<div style="padding:12px;color:var(--text-muted);font-size:12px">Tidak ada hasil.</div>';
        listEl.querySelectorAll('.ts-item').forEach(function (it) { it.addEventListener('click', function () { pick(it.dataset.sym); }); it.addEventListener('mouseenter', function () { it.style.background = 'var(--capsule-bg)'; }); it.addEventListener('mouseleave', function () { it.style.background = ''; }); });
      });
    }
    function pick(sym) { bd.remove(); if (window.TNTabs && TNTabs.open) TNTabs.open(sym); }
    input.addEventListener('input', draw); draw(); setTimeout(function () { input.focus(); }, 30);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var first = listEl.querySelector('.ts-item'); if (first) pick(first.dataset.sym); }
      if (e.key === 'Escape') bd.remove();
    });
    bd.addEventListener('click', function (e) { if (e.target === bd) bd.remove(); });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  });

  function init() {
    registerUserThemes(); hookGallery(); buildWatchUi();
    var row = document.getElementById('tnToolsRow');
    if (row && !document.getElementById('tnSearchBtn')) {
      var b = document.createElement('button'); b.className = 'tn-tool'; b.id = 'tnSearchBtn'; b.title = 'Cari simbol (Ctrl+K)'; b.textContent = 'Cari';
      b.addEventListener('click', openSearch); row.appendChild(b);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 600); }); else setTimeout(init, 600);

  window.TNMore = {
    userThemes: function () { return userThemes.slice(); }, isUserTheme: isUserTheme, openSearch: openSearch,
    getWatchlist: function () { return watch.slice(); }, addWatch: function (s) { if (watch.indexOf(s) < 0) { watch.push(s); saveWatch(); } },
    renderEditor: function () { var h = document.getElementById('chartSettingsBody'); if (h) renderEditor(h); }
  };
})();
