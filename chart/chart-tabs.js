/* TradeNata Chart Tabs — tab pair seperti Vela: buka banyak pair, tab aktif = chart utama */
(function () {
  'use strict';
  const TN = window.TN;
  const bar = document.getElementById('chartTabs');
  if (!TN || !bar) return;

  const TABS_KEY = 'tradenata_tabs_v1';
  const TF_TEXT = { M1: '1m', M2: '2m', M3: '3m', M4: '4m', M5: '5m', M6: '6m', M10: '10m', M12: '12m', M15: '15m', M20: '20m', M30: '30m', M45: '45m', H1: '1h', H2: '2h', H3: '3h', H4: '4h', H5: '5h', H6: '6h', H8: '8h', H12: '12h', D1: '1D', D3: '3D', W1: '1W', MN: '1M', MN3: '3M', MN6: '6M', MN12: '12M' };
  const BT_TF_OK = ['M1', 'M5', 'M15', 'M30', 'H1', 'H2', 'H4', 'H8', 'H12', 'D1', 'W1'];
  let tabs = [];
  let activeId = null;
  let busy = false;
  let initSettled = false;

  function uid() { return 'tab_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5); }
  function labelOf(sym) {
    if (sym === 'XAUUSD_LOCAL') return 'XAUUSD';
    const P = window.TNBittime && window.TNBittime.PAIRS ? window.TNBittime.PAIRS : {};
    return (P[sym] && P[sym].label) || sym;
  }
  function dotOf(sym) {
    if (sym === 'XAUUSD_LOCAL') return '#f59e0b';
    const P = window.TNBittime && window.TNBittime.PAIRS ? window.TNBittime.PAIRS : {};
    return (P[sym] && P[sym].dot) || '#2962ff';
  }
  function tfShort(tf) { return TF_TEXT[tf] || tf; }
  function validTf(sym, tf) {
    if (sym === 'XAUUSD_LOCAL') return !!TF_TEXT[tf];
    return BT_TF_OK.indexOf(tf) >= 0;
  }
  function defaultTf(sym) {
    if (validTf(sym, TN.state.tf)) return TN.state.tf;
    return sym === 'XAUUSD_LOCAL' ? 'D1' : 'M15';
  }
  function save() {
    try { localStorage.setItem(TABS_KEY, JSON.stringify({ tabs: tabs, activeId: activeId })); } catch (e) {}
  }
  function activeTab() { return tabs.find(function (t) { return t.id === activeId; }) || null; }

  function render() {
    bar.innerHTML = '';
    tabs.forEach(function (t) {
      const el = document.createElement('div');
      el.className = 'ctab' + (t.id === activeId ? ' active' : '');
      el.dataset.id = t.id;
      el.title = labelOf(t.sym) + ' · ' + tfShort(t.tf);
      const dot = document.createElement('span'); dot.className = 'ct-dot'; dot.style.background = dotOf(t.sym);
      const nm = document.createElement('span'); nm.className = 'ct-name'; nm.textContent = labelOf(t.sym);
      const tf = document.createElement('span'); tf.className = 'ct-tf'; tf.textContent = tfShort(t.tf);
      el.appendChild(dot); el.appendChild(nm); el.appendChild(tf);
      if (tabs.length > 1) {
        const x = document.createElement('span'); x.className = 'ct-x'; x.textContent = '✕'; x.title = 'Tutup tab';
        x.addEventListener('click', function (e) { e.stopPropagation(); closeTab(t.id); });
        el.appendChild(x);
      }
      el.addEventListener('click', function () { if (!busy && t.id !== activeId) activateTab(t); });
      bar.appendChild(el);
    });
    const add = document.createElement('button');
    add.className = 'ctab-add'; add.title = 'Tambah tab (Alt+T = chart baru)'; add.textContent = '+';
    add.addEventListener('click', function (e) { e.stopPropagation(); openAddMenu(add); });
    bar.appendChild(add);
  }

  async function activateTab(t) {
    busy = true;
    activeId = t.id;
    render(); save();
    try {
      const sym = t.sym;
      let tf = validTf(sym, t.tf) ? t.tf : defaultTf(sym);
      t.tf = tf;
      if (TN.state.symbol !== sym) {
        if (window.TNBittime && window.TNBittime.switchSymbol) await window.TNBittime.switchSymbol(sym);
      }
      if (TN.state.tf !== tf) await TN.loadCandles({ tf: tf, dir: 'desc' });
    } catch (e) {}
    busy = false;
    initSettled = true;
    render(); save();
  }

  function closeTab(id) {
    const idx = tabs.findIndex(function (t) { return t.id === id; });
    if (idx < 0 || tabs.length <= 1) return;
    const wasActive = tabs[idx].id === activeId;
    tabs.splice(idx, 1);
    if (wasActive) {
      const next = tabs[Math.min(idx, tabs.length - 1)];
      activateTab(next);
    } else { save(); render(); }
  }

  function openNewTab(sym) {
    const exists = tabs.find(function (t) { return t.sym === sym; });
    if (exists) { if (exists.id !== activeId) activateTab(exists); return; }
    const t = { id: uid(), sym: sym, tf: defaultTf(sym) };
    tabs.push(t);
    activateTab(t);
  }


  // ===== Menu '+' ala TradingView: New chart / Duplicate / Views =====
  let addMenuEl = null, toastTimer = null;
  function toast(msg) {
    let t = document.getElementById('ctToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'ctToast'; t.className = 'ct-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function closeAddMenu() { if (addMenuEl) { addMenuEl.remove(); addMenuEl = null; } }
  function duplicateCurrent() {
    const t = { id: uid(), sym: (TN.state && TN.state.symbol) || 'XAUUSD_LOCAL', tf: (TN.state && TN.state.tf) || 'D1' };
    tabs.push(t);
    activeId = t.id;
    render(); save();
  }
  function addMenuItem(menu, opt) {
    const row = document.createElement('div');
    row.className = 'ct-menu-row' + (opt.disabled ? ' disabled' : '');
    row.innerHTML = '<span class="ct-menu-ic">' + opt.icon + '</span><span class="ct-menu-lbl">' + opt.label + '</span>' + (opt.hint ? '<span class="ct-menu-hint">' + opt.hint + '</span>' : '');
    if (opt.sub) row.innerHTML += '<span class="ct-menu-hint">›</span>';
    row.addEventListener('click', function (e) {
      e.stopPropagation();
      if (opt.disabled) return;
      closeAddMenu();
      opt.run && opt.run();
    });
    menu.appendChild(row);
  }
  function addMenuSection(menu, title) {
    const h = document.createElement('div'); h.className = 'ct-menu-sec'; h.textContent = title; menu.appendChild(h);
  }
  function openAddMenu(anchor) {
    if (addMenuEl) { closeAddMenu(); return; }
    const m = document.createElement('div');
    m.className = 'ct-add-menu';
    m.id = 'ctAddMenu';
    addMenuSection(m, 'Chart');
    addMenuItem(m, { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>', label: 'New chart...', hint: 'Alt+T', run: function () { openPicker(); } });
    addMenuItem(m, { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>', label: 'Duplicate this chart', run: duplicateCurrent });
    const sep = document.createElement('div'); sep.className = 'ct-menu-sep'; m.appendChild(sep);
    addMenuSection(m, 'Views');
    [
      ['Watchlist', 'M3 5h18M3 12h18M3 19h10'],
      ['Journal', 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5'],
      ['Calendar', 'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18'],
      ['Portfolio', 'M12 3a9 9 0 1 0 9 9h-9V3z']
    ].forEach(function (v) {
      addMenuItem(m, { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="' + v[1] + '"/></svg>', label: v[0], run: function () { toast(v[0] + ' belum tersedia di proyek ini'); } });
    });
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect();
    m.style.left = Math.min(window.innerWidth - 270, Math.max(8, Math.round(r.left - 60))) + 'px';
    m.style.top = Math.round(r.bottom + 6) + 'px';
    addMenuEl = m;
    setTimeout(function () {
      const off = function (ev) { if (addMenuEl && !addMenuEl.contains(ev.target)) { closeAddMenu(); document.removeEventListener('pointerdown', off, true); } };
      document.addEventListener('pointerdown', off, true);
    }, 0);
  }
  window.addEventListener('keydown', function (e) {
    if (e.altKey && (e.key === 't' || e.key === 'T')) { e.preventDefault(); closeAddMenu(); openPicker(); }
    if (e.key === 'Escape') closeAddMenu();
  });

  // ===== Picker simbol (modal search ala TV/Vela) =====
  let pickerEl = null, pickerInput = null, pickerList = null;
  function ensurePicker() {
    if (pickerEl) return;
    pickerEl = document.createElement('div');
    pickerEl.id = 'ctPicker';
    pickerEl.className = 'ct-picker-bg';
    pickerEl.innerHTML = '<div class="ct-picker"><div class="ct-picker-head"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input id="ctPickerInput" placeholder="Cari simbol / pair untuk tab baru..." autocomplete="off"/><button id="ctPickerClose" class="rp-close">✕</button></div><div id="ctPickerList" class="ct-picker-list"></div></div>';
    document.body.appendChild(pickerEl);
    pickerInput = document.getElementById('ctPickerInput');
    pickerList = document.getElementById('ctPickerList');
    pickerInput.addEventListener('input', renderPickerList);
    document.getElementById('ctPickerClose').addEventListener('click', closePicker);
    pickerEl.addEventListener('pointerdown', function (e) { if (e.target === pickerEl) closePicker(); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pickerEl.classList.contains('open')) closePicker(); });
  }
  function allSymbols() {
    const out = [{ id: 'XAUUSD_LOCAL', label: 'XAUUSD', tag: 'MT5 20Y', dot: '#f59e0b' }];
    const P = window.TNBittime && window.TNBittime.PAIRS ? window.TNBittime.PAIRS : {};
    Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return p && p.id !== 'XAUUSD_LOCAL' && p.label; })
      .sort(function (a, b) { return String(a.label).localeCompare(String(b.label)); })
      .forEach(function (p) { out.push({ id: p.id, label: p.label, tag: 'LIVE', dot: p.dot || '#2962ff' }); });
    return out;
  }
  function renderPickerList() {
    const q = (pickerInput.value || '').trim().toLowerCase();
    let list = allSymbols();
    if (q) list = list.filter(function (s) { return s.label.toLowerCase().indexOf(q) >= 0 || s.id.toLowerCase().indexOf(q) >= 0; });
    list = list.slice(0, 150);
    pickerList.innerHTML = list.map(function (s) {
      return '<div class="ct-p-row" data-sym="' + s.id + '"><span class="ct-dot" style="background:' + s.dot + '"></span><span class="ct-p-lbl">' + s.label + '</span><span class="ct-p-tag">' + s.tag + '</span></div>';
    }).join('') || '<div class="ct-p-empty">Tidak ditemukan</div>';
    pickerList.querySelectorAll('.ct-p-row').forEach(function (row) {
      row.addEventListener('click', function () { closePicker(); openNewTab(row.dataset.sym); });
    });
  }
  function openPicker() {
    // Utamakan modal Symbol Search utama (yang lengkap: kategori, avatar, harga, bintang)
    if (window.TNBittime && window.TNBittime.openSymbolModal && window.TNBittime.btState) {
      window.TNBittime.btState.tabPickMode = true;
      window.TNBittime.openSymbolModal();
      return;
    }
    ensurePicker();
    pickerEl.classList.add('open');
    pickerInput.value = '';
    renderPickerList();
    setTimeout(function () { pickerInput.focus(); }, 30);
  }
  function closePicker() { if (pickerEl) pickerEl.classList.remove('open'); }

  // sinkron: kalau simbol/TF chart utama berubah dari tempat lain (topbar/symbol modal), update tab aktif
  setInterval(function () {
    if (busy || !initSettled) return;
    const t = activeTab();
    if (!t) { if (TN.state && TN.state.symbol) { tabs = [{ id: uid(), sym: TN.state.symbol, tf: TN.state.tf }]; activeId = tabs[0].id; render(); save(); } return; }
    if ((TN.state.symbol && TN.state.symbol !== t.sym) || (TN.state.tf && TN.state.tf !== t.tf)) {
      t.sym = TN.state.symbol; t.tf = TN.state.tf;
      render(); save();
    }
  }, 450);

  // restore
  let restored = false;
  try {
    const raw = JSON.parse(localStorage.getItem(TABS_KEY) || 'null');
    if (raw && Array.isArray(raw.tabs) && raw.tabs.length) {
      tabs = raw.tabs.map(function (t) { return { id: t.id || uid(), sym: t.sym || 'XAUUSD_LOCAL', tf: t.tf || 'D1' }; });
      activeId = raw.activeId && tabs.some(function (t) { return t.id === raw.activeId; }) ? raw.activeId : tabs[0].id;
      restored = true;
    }
  } catch (e) {}
  if (!restored) {
    tabs = [{ id: uid(), sym: (TN.state && TN.state.symbol) || 'XAUUSD_LOCAL', tf: (TN.state && TN.state.tf) || 'D1' }];
    activeId = tabs[0].id;
  }
  render();
  if (restored) {
    const t0 = activeTab();
    if (t0 && (t0.sym !== (TN.state && TN.state.symbol) || t0.tf !== (TN.state && TN.state.tf))) {
      setTimeout(function () { activateTab(t0); }, 900);
    } else initSettled = true;
  } else initSettled = true;

  window.TNTabs = { getTabs: function () { return tabs.slice(); }, open: openNewTab, activate: activateTab, close: closeTab };
})();
