/* ==================== TRADENATA TRADINGVIEW PRO SETTINGS, CONTEXT MENU & OBJECT TREE ==================== */
(function () {
  const TN = window.TN;
  const D  = window.TNDraw;
  if (!TN || !D) return;

  const backdrop   = document.getElementById('tvSettingsBackdrop');
  const modalTitle = document.getElementById('tvModalTitle');
  const modalTabs  = document.getElementById('tvModalTabs');
  const modalBody  = document.getElementById('tvModalBody');
  const tplSelect  = document.getElementById('tvTplSelect');
  const ctxMenu    = document.getElementById('tvCtxMenu');
  const treeDrawer = document.getElementById('tvTreeDrawer');
  const treeList   = document.getElementById('tvTreeList');

  const ALL_TFS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M10', 'M12', 'M15', 'M20', 'M30', 'M45', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H8', 'H12', 'D1', 'D3', 'W1', 'MN', 'MN3', 'MN6', 'MN12'];

  const BUILTIN_TEMPLATES = {
    fib_ict_ote: {
      label: 'Preset: ICT OTE (0.5 / 0.62 / 0.705 / 0.79)',
      forTypes: ['fib', 'fib_ext'],
      cfg: {
        showFill: true, fillOpacity: 0.16, fibMultiFill: true,
        fibLevels: [
          { on: true,  v: 0,     c: '#94a3b8', lbl: 'Swing High/Low' },
          { on: true,  v: 0.5,   c: '#eab308', lbl: 'EQ (50%)' },
          { on: true,  v: 0.618, c: '#22c55e', lbl: 'OTE Start' },
          { on: true,  v: 0.705, c: '#70f1ff', lbl: 'OTE Sweet Spot' },
          { on: true,  v: 0.79,  c: '#31c7e8', lbl: 'OTE End' },
          { on: true,  v: 1,     c: '#94a3b8', lbl: 'Origin' },
          { on: true,  v: -0.272,c: '#a855f7', lbl: 'Target 1' },
          { on: true,  v: -0.618,c: '#c084fc', lbl: 'Target 2' }
        ]
      }
    },
    fib_classic: {
      label: 'Preset: Classic Fibonacci Lengkap',
      forTypes: ['fib', 'fib_ext'],
      cfg: { fibLevels: D.defaultFibLevels(), showFill: true, fibMultiFill: true }
    },
    smc_ob: {
      label: 'Preset: SMC Order Block (Extend + EQ 50%)',
      forTypes: ['rect'],
      cfg: { color: '#31c7e8', fillColor: '#31c7e8', fillOpacity: 0.18, showFill: true, midline: true, quarters: false, extendRight: true, text: 'Order Block' }
    },
    smc_fvg: {
      label: 'Preset: Fair Value Gap (FVG + Quadrant 25/50/75%)',
      forTypes: ['rect'],
      cfg: { color: '#a855f7', fillColor: '#a855f7', fillOpacity: 0.16, showFill: true, midline: true, quarters: true, extendRight: false, text: 'FVG' }
    },
    snr_mayor: {
      label: 'Preset: Key SNR Mayor (Gold 3px)',
      forTypes: ['hline', 'hray', 'trendline', 'ray'],
      cfg: { color: '#f59e0b', width: 3, dash: 'solid', showPriceLabels: true }
    }
  };

  let customTemplates = {};
  try { customTemplates = JSON.parse(localStorage.getItem(D.TPL_KEY) || '{}') || {}; } catch (e) {}
  function saveCustomTemplates() {
    try { localStorage.setItem(D.TPL_KEY, JSON.stringify(customTemplates)); } catch (e) {}
  }

  let activeTarget = null;
  let origSnapshot = null;
  let currentTab   = 'style';
  let isIndicatorModal = false;
  let isDefaultToolMode = false;
  let origIndSnapshot = null;

  const TN_SWATCHES = [
    '#31c7e8', '#70f1ff', '#089981', '#22c55e', '#f23645',
    '#f59e0b', '#a855f7', '#ec4899', '#f8fafc', '#94a3b8'
  ];

  let activeSwatchPop = null;
  function closeSwatchPop() {
    if (activeSwatchPop) { activeSwatchPop.remove(); activeSwatchPop = null; }
  }
  window.addEventListener('pointerdown', (e) => {
    if (activeSwatchPop && !activeSwatchPop.contains(e.target) && !e.target.classList.contains('tv-color-chip')) {
      closeSwatchPop();
    }
  }, true);

  function mkSwitch(checked, onChange) {
    const lbl = document.createElement('label');
    lbl.className = 'tv-switch';
    const inp = document.createElement('input');
    inp.type = 'checkbox';
    inp.checked = Boolean(checked);
    inp.addEventListener('change', () => onChange(inp.checked));
    const trk = document.createElement('span');
    trk.className = 'tv-switch-track';
    lbl.append(inp, trk);
    return lbl;
  }

  function mkColorChip(val, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'tv-color-wrap';
    const norm = (val && String(val).startsWith('#')) ? val : '#31c7e8';
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'tv-color-chip';
    chip.style.background = norm;
    chip.title = 'Pilih Warna';

    const native = document.createElement('input');
    native.type = 'color';
    native.value = norm;
    native.style.cssText = 'position:absolute;opacity:0;width:0;height:0;pointer-events:none;';
    native.addEventListener('input', () => {
      chip.style.background = native.value;
      onChange(native.value);
    });

    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeSwatchPop) { closeSwatchPop(); return; }
      const pop = document.createElement('div');
      pop.className = 'tv-swatch-pop';
      const r = chip.getBoundingClientRect();
      pop.style.left = Math.min(window.innerWidth - 175, Math.max(8, r.left - 50)) + 'px';
      pop.style.top = Math.min(window.innerHeight - 105, r.bottom + 6) + 'px';

      TN_SWATCHES.forEach(c => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'tv-swatch-dot';
        dot.style.background = c;
        dot.addEventListener('click', () => {
          chip.style.background = c;
          native.value = c;
          onChange(c);
          closeSwatchPop();
        });
        pop.appendChild(dot);
      });

      const customBtn = document.createElement('button');
      customBtn.type = 'button';
      customBtn.className = 'tv-seg-btn';
      customBtn.style.cssText = 'grid-column:span 5;width:100%;margin-top:2px;background:rgba(49,199,232,0.12);color:#70f1ff;';
      customBtn.textContent = 'Custom RGB...';
      customBtn.addEventListener('click', () => { closeSwatchPop(); native.click(); });
      pop.appendChild(customBtn);

      document.body.appendChild(pop);
      activeSwatchPop = pop;
    });

    wrap.append(chip, native);
    return wrap;
  }

  function mkWidthSeg(widths, cur, onChange) {
    const seg = document.createElement('div');
    seg.className = 'tv-seg';
    widths.forEach(w => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tv-seg-btn' + (Number(cur || 2) === w ? ' active' : '');
      b.title = w + 'px';
      const h = Math.min(5, Math.max(1, Math.round(w / (widths[0] >= 10 ? 5 : 1))));
      b.innerHTML = `<span style="display:inline-block;width:16px;height:${h}px;background:currentColor;border-radius:2px;"></span>`;
      b.addEventListener('click', () => {
        seg.querySelectorAll('.tv-seg-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        onChange(w);
      });
      seg.appendChild(b);
    });
    return seg;
  }

  function mkDashSeg(cur, onChange) {
    const seg = document.createElement('div');
    seg.className = 'tv-seg';
    const opts = [
      ['solid', 'Solid', '<svg width="20" height="8" viewBox="0 0 20 8"><line x1="1" y1="4" x2="19" y2="4" stroke="currentColor" stroke-width="2"/></svg>'],
      ['dashed', 'Dashed', '<svg width="20" height="8" viewBox="0 0 20 8"><line x1="1" y1="4" x2="19" y2="4" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/></svg>'],
      ['dotted', 'Dotted', '<svg width="20" height="8" viewBox="0 0 20 8"><line x1="1" y1="4" x2="19" y2="4" stroke="currentColor" stroke-width="2" stroke-dasharray="1.5 3"/></svg>']
    ];
    opts.forEach(([k, tip, svg]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tv-seg-btn' + ((cur || 'solid') === k ? ' active' : '');
      b.title = tip;
      b.innerHTML = svg;
      b.addEventListener('click', () => {
        seg.querySelectorAll('.tv-seg-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        onChange(k);
      });
      seg.appendChild(b);
    });
    return seg;
  }

  function mkRange(min, max, step, val, fmt, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'tv-range-wrap';
    const inp = document.createElement('input');
    inp.type = 'range'; inp.className = 'tv-range';
    inp.min = String(min); inp.max = String(max); inp.step = String(step);
    inp.value = String(val);
    const out = document.createElement('span');
    out.className = 'tv-range-val';
    out.textContent = fmt(Number(val));
    inp.addEventListener('input', () => {
      const v = Number(inp.value);
      out.textContent = fmt(v);
      onChange(v);
    });
    wrap.append(inp, out);
    return wrap;
  }

  function mkBorderSidesGroup(cfg, defaultOn) {
    const grp = document.createElement('div'); grp.className = 'tv-ctrl-group';
    [['borderTop', 'Atas'], ['borderBottom', 'Bawah'], ['borderLeft', 'Kiri'], ['borderRight', 'Kanan']].forEach(function (it) {
      const ck = document.createElement('input'); ck.type = 'checkbox';
      ck.checked = (defaultOn === false) ? (cfg[it[0]] === true) : (cfg[it[0]] !== false);
      ck.addEventListener('change', function () { cfg[it[0]] = ck.checked; D.requestDraw(); });
      const lb = document.createElement('label');
      lb.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:12.5px;cursor:pointer';
      lb.append(ck, document.createTextNode(it[1]));
      grp.appendChild(lb);
    });
    return grp;
  }

  function mkCard(titleText) {
    const card = document.createElement('div');
    card.className = 'tv-card';
    if (titleText) {
      const sec = document.createElement('div');
      sec.className = 'tv-sec-label';
      sec.textContent = titleText;
      card.appendChild(sec);
    }
    return card;
  }

  function utcToLocalInputValue(utcSec) {
    const shiftedMs = (utcSec + TN.state.tzHours * 3600) * 1000;
    const d = new Date(shiftedMs);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }

  function localInputToUtc(valStr) {
    const ms = Date.parse(valStr + ':00Z');
    if (isNaN(ms)) return null;
    return Math.floor(ms / 1000) - TN.state.tzHours * 3600;
  }

  // ==================== OPEN TOOL SETTINGS DIALOG ====================
  function openToolSettings(drawing, initialTab = 'style') {
    if (!drawing) return;
    isIndicatorModal = false;
    isDefaultToolMode = false;
    activeTarget = drawing;
    drawing.cfg = Object.assign(D.makeDefaultCfg(drawing.type), drawing.cfg || {});
    drawing.visTFs = Array.isArray(drawing.visTFs) ? drawing.visTFs : ALL_TFS.slice();
    origSnapshot = JSON.parse(JSON.stringify(drawing));
    currentTab = initialTab;

    const meta = D.TOOL_MAP[drawing.type] || { name: drawing.type };
    modalTitle.innerHTML = `${D.svgWrap(drawing.type, 18)} <span>${meta.name}</span>`;
    document.getElementById('tvTplWrap').style.display = 'inline-flex';
    populateTemplateDropdown(drawing.type);
    renderModalTabs();
    renderModalBody();
    backdrop.style.display = 'flex';
  }

  function openDefaultToolSettings(toolType) {
    if (!toolType) return;
    isIndicatorModal = false;
    isDefaultToolMode = true;
    const dummy = {
      id: '__default__',
      type: toolType,
      points: [{ t: 0, price: 0 }, { t: 0, price: 0 }, { t: 0, price: 0 }, { t: 0, price: 0 }],
      cfg: D.makeDefaultCfg(toolType),
      visTFs: ALL_TFS.slice()
    };
    activeTarget = dummy;
    origSnapshot = JSON.parse(JSON.stringify(dummy));
    currentTab = 'style';

    const meta = D.TOOL_MAP[toolType] || { name: toolType };
    modalTitle.innerHTML = `${D.svgWrap(toolType, 18)} <span>Default · ${meta.name}</span>`;
    document.getElementById('tvTplWrap').style.display = 'inline-flex';
    populateTemplateDropdown(toolType);
    renderModalTabs();
    renderModalBody();
    backdrop.style.display = 'flex';
  }

  function populateTemplateDropdown(toolType) {
    tplSelect.innerHTML = '<option value="">Template / Preset...</option>';
    Object.entries(BUILTIN_TEMPLATES).forEach(([k, tpl]) => {
      if (tpl.forTypes.includes(toolType)) {
        const o = document.createElement('option');
        o.value = 'builtin:' + k;
        o.textContent = tpl.label;
        tplSelect.appendChild(o);
      }
    });
    Object.entries(customTemplates).forEach(([k, tpl]) => {
      if (!tpl.type || tpl.type === toolType) {
        const o = document.createElement('option');
        o.value = 'custom:' + k;
        o.textContent = '★ ' + tpl.name;
        tplSelect.appendChild(o);
      }
    });
    const oDef = document.createElement('option');
    oDef.value = 'action:save_default';
    oDef.textContent = 'Jadikan Default untuk Tool Ini';
    tplSelect.appendChild(oDef);

    const oSave = document.createElement('option');
    oSave.value = 'action:save_custom';
    oSave.textContent = '+ Simpan Preset Baru (Otomatis)...';
    tplSelect.appendChild(oSave);

    const oReset = document.createElement('option');
    oReset.value = 'action:reset';
    oReset.textContent = '↺ Reset ke Default Pabrik';
    tplSelect.appendChild(oReset);
  }

  tplSelect.addEventListener('change', () => {
    const val = tplSelect.value;
    tplSelect.value = '';
    if (!val || !activeTarget) return;

    if (val.startsWith('builtin:')) {
      const k = val.slice(8);
      const tpl = BUILTIN_TEMPLATES[k];
      if (tpl) {
        Object.assign(activeTarget.cfg, JSON.parse(JSON.stringify(tpl.cfg)));
        renderModalBody(); D.syncQuickBar(); D.requestDraw();
      }
    } else if (val.startsWith('custom:')) {
      const k = val.slice(7);
      if (customTemplates[k]) {
        Object.assign(activeTarget.cfg, JSON.parse(JSON.stringify(customTemplates[k].cfg)));
        renderModalBody(); D.syncQuickBar(); D.requestDraw();
      }
    } else if (val === 'action:save_default') {
      D.saveToolDefault(activeTarget.type, activeTarget.cfg);
    } else if (val === 'action:save_custom') {
      const id = 't_' + Date.now().toString(36);
      const label = (activeTarget.cfg.text || activeTarget.type.toUpperCase()) + ' #' + (Object.keys(customTemplates).length + 1);
      customTemplates[id] = { name: label, type: activeTarget.type, cfg: JSON.parse(JSON.stringify(activeTarget.cfg)) };
      saveCustomTemplates();
      populateTemplateDropdown(activeTarget.type);
    } else if (val === 'action:reset') {
      D.saveToolDefault(activeTarget.type, null);
      activeTarget.cfg = D.makeDefaultCfg(activeTarget.type);
      renderModalBody(); D.syncQuickBar(); D.requestDraw();
    }
  });

  function renderModalTabs() {
    if (isIndicatorModal) {
      modalTabs.innerHTML = `<button class="tv-tab-btn active">Moving Averages (MA 1 · MA 2 · MA 3)</button>`;
      return;
    }
    const tabs = [
      { id: 'style',  label: 'Style' },
      { id: 'text',   label: 'Text' },
      ...(isDefaultToolMode ? [] : [{ id: 'coords', label: 'Coordinates' }]),
      { id: 'vis',    label: 'Visibility' }
    ];
    modalTabs.innerHTML = '';
    tabs.forEach(t => {
      const b = document.createElement('button');
      b.className = 'tv-tab-btn' + (currentTab === t.id ? ' active' : '');
      b.textContent = t.label;
      b.addEventListener('click', () => {
        currentTab = t.id;
        renderModalTabs();
        renderModalBody();
      });
      modalTabs.appendChild(b);
    });
  }

  function addRow(parent, labelHtml, controlEl) {
    const row = document.createElement('div');
    row.className = 'tv-row';
    const lbl = document.createElement('label');
    lbl.innerHTML = labelHtml;
    row.appendChild(lbl);
    row.appendChild(controlEl);
    parent.appendChild(row);
    return row;
  }

  function renderModalBody() {
    modalBody.innerHTML = '';

    // ---- INDICATOR SETTINGS MODAL ----
    if (isIndicatorModal) {
      TN.state.indConfig.forEach((ind, idx) => {
        const sec = document.createElement('div');
        sec.className = 'tv-sec-label';
        sec.textContent = `Moving Average #${idx + 1}`;
        modalBody.appendChild(sec);

        const grp = document.createElement('div');
        grp.className = 'tv-ctrl-group';
        grp.style.flexWrap = 'wrap';

        const chk = document.createElement('input');
        chk.type = 'checkbox'; chk.checked = ind.enabled;
        chk.addEventListener('change', () => { ind.enabled = chk.checked; TN.applyIndConfig(); });

        const typeSel = document.createElement('select');
        typeSel.className = 'tv-select';
        ['EMA', 'SMA'].forEach(tp => {
          const o = document.createElement('option');
          o.value = tp; o.textContent = tp; o.selected = ind.type === tp;
          typeSel.appendChild(o);
        });
        typeSel.addEventListener('change', () => { ind.type = typeSel.value; TN.applyIndConfig(); });

        const perIn = document.createElement('input');
        perIn.type = 'number'; perIn.min = '2'; perIn.max = '600'; perIn.value = String(ind.period);
        perIn.className = 'tv-input'; perIn.style.width = '74px';
        perIn.addEventListener('input', () => {
          const v = Math.max(2, Math.min(600, Number(perIn.value) || 20));
          ind.period = v; TN.applyIndConfig();
        });

        const srcSel = document.createElement('select');
        srcSel.className = 'tv-select';
        [['close','Close'],['open','Open'],['high','High'],['low','Low'],['hl2','HL2'],['hlc3','HLC3'],['ohlc4','OHLC4']].forEach(([k, lbl]) => {
          const o = document.createElement('option');
          o.value = k; o.textContent = lbl; o.selected = (ind.source || 'close') === k;
          srcSel.appendChild(o);
        });
        srcSel.addEventListener('change', () => { ind.source = srcSel.value; TN.applyIndConfig(); });

        const colIn = document.createElement('input');
        colIn.type = 'color'; colIn.value = ind.color; colIn.className = 'ds-color-input';
        colIn.addEventListener('input', () => { ind.color = colIn.value; TN.applyIndConfig(); });

        const wSel = document.createElement('select');
        wSel.className = 'tv-select';
        [1, 1.5, 2, 3, 4].forEach(w => {
          const o = document.createElement('option');
          o.value = String(w); o.textContent = w + 'px'; o.selected = Number(ind.width) === w;
          wSel.appendChild(o);
        });
        wSel.addEventListener('change', () => { ind.width = Number(wSel.value); TN.applyIndConfig(); });

        grp.append(typeSel, perIn, srcSel, colIn, wSel);
        const r = document.createElement('div');
        r.className = 'tv-row';
        const l = document.createElement('label');
        l.append(chk, document.createTextNode(` Aktifkan MA ${idx + 1}`));
        r.append(l, grp);
        modalBody.appendChild(r);
      });
      return;
    }

    if (!activeTarget) return;
    const d = activeTarget;
    const cfg = d.cfg;
    const tp = d.type;

    // ==================== TAB 1: STYLE ====================
    if (currentTab === 'style') {
      // 1. Line & Stroke Controls
      if (!['long', 'short'].includes(tp)) {
        const card1 = mkCard('Garis & Warna Utama');
        const lineGrp = document.createElement('div');
        lineGrp.className = 'tv-ctrl-group';

        const cChip = mkColorChip(cfg.color || '#31c7e8', (val) => {
          cfg.color = val; D.syncQuickBar(); D.requestDraw();
        });
        const widths = tp === 'highlighter' ? [10, 16, 22, 30, 40] : [1, 2, 3, 4];
        const wSeg = mkWidthSeg(widths, cfg.width || 2, (w) => {
          cfg.width = w; D.syncQuickBar(); D.requestDraw();
        });
        const dSeg = mkDashSeg(cfg.dash || 'solid', (dVal) => {
          cfg.dash = dVal; D.syncQuickBar(); D.requestDraw();
        });

        lineGrp.append(cChip, wSeg, dSeg);
        addRow(card1, 'Warna, Tebal & Gaya Garis', lineGrp);

        const opRange = mkRange(0.1, 1, 0.05, cfg.opacity != null ? cfg.opacity : 1, v => Math.round(v * 100) + '%', (v) => {
          cfg.opacity = v; D.requestDraw();
        });
        addRow(card1, 'Transparansi Garis (Opacity)', opRange);
        modalBody.appendChild(card1);
      }

      // 2. Background Fill Controls
      if (['rect', 'circle', 'triangle', 'arc', 'channel', 'flat_channel', 'reg_trend', 'gann_box', 'xabcd', 'elliott', 'fib', 'fib_ext', 'sector', 'date_range', 'price_range', 'date_price_range', 'forecast', 'bars_pattern', 'ghost_feed', 'text', 'callout'].includes(tp)) {
        const cardFill = mkCard('Arsir Latar (Background)');
        const fillGrp = document.createElement('div');
        fillGrp.className = 'tv-ctrl-group';

        const fSw = mkSwitch(cfg.showFill !== false, (chk) => {
          cfg.showFill = chk; cfg.textBg = chk; D.requestDraw();
        });
        const fcChip = mkColorChip(cfg.fillColor || cfg.color || '#31c7e8', (val) => {
          cfg.fillColor = val; D.requestDraw();
        });
        const fOp = mkRange(0.02, 0.85, 0.02, cfg.fillOpacity != null ? cfg.fillOpacity : 0.15, v => Math.round(v * 100) + '%', (v) => {
          cfg.fillOpacity = v; D.requestDraw();
        });

        fillGrp.append(fcChip, fOp, fSw);
        addRow(cardFill, 'Aktifkan Background Fill', fillGrp);
        modalBody.appendChild(cardFill);
      }

      // 3. Extensions & Arrow Ends
      if (['trendline', 'infoline', 'rect', 'fib', 'fib_ext', 'reg_trend', 'hline', 'hray', 'channel', 'flat_channel'].includes(tp)) {
        const cardExt = mkCard('Ekstensi & Panah');
        if (['trendline', 'infoline', 'rect', 'fib', 'fib_ext', 'reg_trend', 'channel', 'flat_channel'].includes(tp)) {
          addRow(cardExt, 'Perpanjang ke Kiri (Extend Left)', mkSwitch(cfg.extendLeft, (chk) => { cfg.extendLeft = chk; D.requestDraw(); }));
          addRow(cardExt, 'Perpanjang ke Kanan (Extend Right)', mkSwitch(cfg.extendRight, (chk) => { cfg.extendRight = chk; D.syncQuickBar(); D.requestDraw(); }));
        }
        if (['trendline', 'ray', 'infoline', 'extended', 'arrow', 'path'].includes(tp)) {
          addRow(cardExt, 'Panah Kiri (Left Arrow)', mkSwitch(cfg.leftArrow, (chk) => { cfg.leftArrow = chk; D.requestDraw(); }));
          addRow(cardExt, 'Panah Kanan (Right Arrow)', mkSwitch(cfg.rightArrow, (chk) => { cfg.rightArrow = chk; D.requestDraw(); }));
          if (tp !== 'path') {
            addRow(cardExt, 'Tampilkan Statistik (Δ$, %, Bars, Sudut °)', mkSwitch(cfg.showStats, (chk) => { cfg.showStats = chk; D.requestDraw(); }));
          }
        }
        if (['hline', 'hray', 'price_label'].includes(tp)) {
          addRow(cardExt, 'Tampilkan Label Harga di Sumbu Y', mkSwitch(cfg.showPriceLabels !== false, (chk) => { cfg.showPriceLabels = chk; D.requestDraw(); }));
        }
        if (['rect', 'channel', 'flat_channel'].includes(tp)) {
          addRow(cardExt, 'Garis Border (pilih sisi)', mkBorderSidesGroup(cfg));
        }
        modalBody.appendChild(cardExt);
      }

      // 4. Rectangle / Channel Equilibrium 50% & 25/75% Quadrants
      if (['rect', 'channel', 'flat_channel'].includes(tp)) {
        const cardZ = mkCard('Pembagian Zona (SMC / ICT)');
        addRow(cardZ, 'Garis Tengah 50% (Equilibrium / CE)', mkSwitch(cfg.midline !== false, (chk) => { cfg.midline = chk; D.requestDraw(); }));
        addRow(cardZ, 'Garis Kuartal 25% & 75% (Quadrants)', mkSwitch(cfg.quarters, (chk) => { cfg.quarters = chk; D.requestDraw(); }));
        if (tp === 'rect') {
          addRow(cardZ, 'Tampilkan Harga Batas Atas & Bawah', mkSwitch(cfg.showPriceLabels !== false, (chk) => { cfg.showPriceLabels = chk; D.requestDraw(); }));
        }
        modalBody.appendChild(cardZ);
      }

      // 5. Linear Regression StdDev Multiplier
      if (tp === 'reg_trend') {
        const cardReg = mkCard('Linear Regression Channel');
        const sdIn = document.createElement('input');
        sdIn.type = 'number'; sdIn.step = '0.1'; sdIn.min = '0.2'; sdIn.max = '5';
        sdIn.className = 'tv-input'; sdIn.style.width = '84px';
        sdIn.value = String(cfg.stdDevMult || 2.0);
        sdIn.addEventListener('input', () => { cfg.stdDevMult = Number(sdIn.value) || 2.0; D.requestDraw(); });
        addRow(cardReg, 'Standar Deviasi Upper / Lower (±σ)', sdIn);
        modalBody.appendChild(cardReg);
      }

      // 5b. Forecast / Bars Pattern / Ghost Feed / AVWAP
      if (tp === 'forecast') {
        const cardFc = mkCard('Forecasting Projection');
        const barsIn = document.createElement('input');
        barsIn.type = 'number'; barsIn.min = '5'; barsIn.max = '300'; barsIn.className = 'tv-input'; barsIn.style.width = '84px';
        barsIn.value = String(cfg.forecastBars || 30);
        barsIn.addEventListener('input', () => { cfg.forecastBars = Math.max(5, Number(barsIn.value) || 30); D.requestDraw(); });
        addRow(cardFc, 'Proyeksi Bar ke Depan', barsIn);
        addRow(cardFc, 'Tampilkan Target & % Perubahan', mkSwitch(cfg.showStats !== false, (chk) => { cfg.showStats = chk; D.requestDraw(); }));
        modalBody.appendChild(cardFc);
      }

      if (tp === 'bars_pattern' || tp === 'ghost_feed') {
        const cardBp = mkCard(tp === 'bars_pattern' ? 'Bars Pattern' : 'Ghost Feed');
        addRow(cardBp, 'Balik Pola (Mirror / Invert)', mkSwitch(cfg.invertPattern, (chk) => { cfg.invertPattern = chk; D.requestDraw(); }));
        addRow(cardBp, 'Tampilkan Sumbu Wick Candle', mkSwitch(cfg.showWicks !== false, (chk) => { cfg.showWicks = chk; D.requestDraw(); }));
        modalBody.appendChild(cardBp);
      }

      if (tp === 'avwap') {
        const cardVw = mkCard('Anchored VWAP');
        const srcSel = document.createElement('select');
        srcSel.className = 'tv-select';
        [['hlc3','HLC3 (Standard)'],['ohlc4','OHLC4'],['hl2','HL2'],['close','Close']].forEach(([k, lbl]) => {
          const o = document.createElement('option'); o.value = k; o.textContent = lbl; o.selected = (cfg.vwapSource || 'hlc3') === k;
          srcSel.appendChild(o);
        });
        srcSel.addEventListener('change', () => { cfg.vwapSource = srcSel.value; D.requestDraw(); });
        addRow(cardVw, 'Sumber Harga VWAP', srcSel);
        addRow(cardVw, 'Tampilkan Band ±1σ Deviasi', mkSwitch(cfg.showVwapBands, (chk) => { cfg.showVwapBands = chk; D.requestDraw(); }));
        modalBody.appendChild(cardVw);
      }

      // 6. FULL 14-LEVEL FIBONACCI EDITOR
      if (tp === 'fib' || tp === 'fib_ext') {
        const secF = document.createElement('div');
        secF.className = 'tv-sec-label';
        secF.textContent = 'Kustomisasi Level Fibonacci (Centang, Angka, Warna & Tag)';
        modalBody.appendChild(secF);

        if (!Array.isArray(cfg.fibLevels)) cfg.fibLevels = D.defaultFibLevels();
        const grid = document.createElement('div');
        grid.className = 'fib-grid';

        cfg.fibLevels.forEach((lv) => {
          const item = document.createElement('div');
          item.className = 'fib-item';

          const ck = document.createElement('input');
          ck.type = 'checkbox'; ck.checked = Boolean(lv.on);
          ck.addEventListener('change', () => { lv.on = ck.checked; D.requestDraw(); });

          const num = document.createElement('input');
          num.type = 'number'; num.step = '0.001'; num.className = 'tv-input';
          num.value = String(lv.v);
          num.addEventListener('input', () => { lv.v = Number(num.value) || 0; D.requestDraw(); });

          const col = document.createElement('input');
          col.type = 'color'; col.className = 'ds-color-input';
          col.value = (lv.c || '#31c7e8').startsWith('#') ? lv.c : '#31c7e8';
          col.addEventListener('input', () => { lv.c = col.value; D.requestDraw(); });

          const tag = document.createElement('input');
          tag.type = 'text'; tag.placeholder = 'Tag'; tag.className = 'tv-input';
          tag.value = lv.lbl || '';
          tag.addEventListener('input', () => { lv.lbl = tag.value; D.requestDraw(); });

          item.append(ck, num, col, tag);
          grid.appendChild(item);
        });
        modalBody.appendChild(grid);

        const addLvBtn = document.createElement('button');
        addLvBtn.className = 'micro-btn';
        addLvBtn.textContent = '+ Tambah Baris Level Baru';
        addLvBtn.style.alignSelf = 'flex-start';
        addLvBtn.addEventListener('click', () => {
          cfg.fibLevels.push({ on: true, v: 0.79, c: '#38bdf8', lbl: 'Custom' });
          renderModalBody(); D.requestDraw();
        });
        modalBody.appendChild(addLvBtn);

        const optGrp = document.createElement('div');
        optGrp.className = 'tv-ctrl-group';
        const revCk = document.createElement('input'); revCk.type = 'checkbox'; revCk.checked = Boolean(cfg.fibReverse);
        revCk.addEventListener('change', () => { cfg.fibReverse = revCk.checked; D.requestDraw(); });
        const prCk = document.createElement('input'); prCk.type = 'checkbox'; prCk.checked = cfg.fibShowPrices !== false;
        prCk.addEventListener('change', () => { cfg.fibShowPrices = prCk.checked; D.requestDraw(); });
        const alSel = document.createElement('select'); alSel.className = 'tv-select';
        [['left','Kiri'],['center','Tengah'],['right','Kanan']].forEach(([k, lbl]) => {
          const o = document.createElement('option'); o.value = k; o.textContent = lbl; o.selected = (cfg.fibLabelAlign || 'left') === k;
          alSel.appendChild(o);
        });
        alSel.addEventListener('change', () => { cfg.fibLabelAlign = alSel.value; D.requestDraw(); });

        const l1 = document.createElement('label'); l1.append(revCk, document.createTextNode(' Reverse'));
        const l2 = document.createElement('label'); l2.append(prCk, document.createTextNode(' Harga ($)'));
        optGrp.append(l1, l2, alSel);
        addRow(modalBody, 'Opsi & Posisi Label Fibonacci', optGrp);
      }

      // 6b. VOLUME PROFILE (FRVP / AVP) POC SETTINGS
      if (tp === 'frvp' || tp === 'avp') {
        const cardVp = mkCard('Volume Profile · POC, VAH & VAL');

        const rowsIn = document.createElement('input');
        rowsIn.type = 'number'; rowsIn.min = '12'; rowsIn.max = '96'; rowsIn.className = 'tv-input'; rowsIn.style.width = '88px';
        rowsIn.value = String(cfg.vpRows || 36);
        rowsIn.addEventListener('input', () => { cfg.vpRows = Math.max(12, Math.min(96, Number(rowsIn.value) || 36)); D.requestDraw(); });
        addRow(cardVp, 'Jumlah Baris Harga (Rows)', rowsIn);

        const vaIn = document.createElement('input');
        vaIn.type = 'number'; vaIn.min = '10'; vaIn.max = '95'; vaIn.className = 'tv-input'; vaIn.style.width = '88px';
        vaIn.value = String(cfg.vpVaPct || 70);
        vaIn.addEventListener('input', () => { cfg.vpVaPct = Math.max(10, Math.min(95, Number(vaIn.value) || 70)); D.requestDraw(); });
        addRow(cardVp, 'Value Area Volume (%)', vaIn);

        addRow(cardVp, 'Perpanjang Garis POC / VAH / VAL ke Kanan', mkSwitch(cfg.extendRight, (chk) => { cfg.extendRight = chk; D.requestDraw(); }));
        modalBody.appendChild(cardVp);
      }

      // 7. LONG / SHORT POSITION R:R & XAUUSD LOT CALCULATOR
      if (tp === 'long' || tp === 'short') {
        const isLong = tp === 'long';
        const secP = document.createElement('div');
        secP.className = 'tv-sec-label';
        secP.textContent = 'Kalkulator Risiko, Lot MT5 XAUUSD (100 oz) & Level Harga';
        modalBody.appendChild(secP);

        const summaryBox = document.createElement('div');
        summaryBox.style.cssText = 'padding:9px 12px;border-radius:10px;background:rgba(49,199,232,0.10);border:1px solid rgba(49,199,232,0.28);font-family:"JetBrains Mono",monospace;font-size:13px;color:#70f1ff;';

        function refreshPosSummary() {
          const entry = d.points[0].price, tpP = d.points[2].price, slP = d.points[3].price;
          const rew = Math.abs(tpP - entry), rsk = Math.max(0.01, Math.abs(entry - slP));
          const rr = (rew / rsk).toFixed(2);
          const acc = Number(cfg.accountSize) || 10000;
          const rv  = Number(cfg.riskVal) || 1;
          const riskUsd = cfg.riskMode === 'usd' ? rv : (acc * rv / 100);
          const lots = riskUsd / (rsk * 100);
          const profUsd = riskUsd * (rew / rsk);
          summaryBox.textContent = `R:R 1 : ${rr} · Ukuran Lot: ${lots.toFixed(2)} Lot · Risiko: -$${riskUsd.toFixed(2)} · Target Profit: +$${profUsd.toFixed(2)}`;
        }
        refreshPosSummary();
        modalBody.appendChild(summaryBox);

        const accIn = document.createElement('input');
        accIn.type = 'number'; accIn.step = '100'; accIn.className = 'tv-input'; accIn.style.width = '120px';
        accIn.value = String(cfg.accountSize || 10000);
        accIn.addEventListener('input', () => { cfg.accountSize = Number(accIn.value) || 10000; refreshPosSummary(); D.requestDraw(); });
        addRow(modalBody, 'Saldo Akun (Account Balance $)', accIn);

        const rGrp = document.createElement('div'); rGrp.className = 'tv-ctrl-group';
        const rIn = document.createElement('input');
        rIn.type = 'number'; rIn.step = '0.25'; rIn.className = 'tv-input'; rIn.style.width = '85px';
        rIn.value = String(cfg.riskVal != null ? cfg.riskVal : 1.0);
        const rMode = document.createElement('select'); rMode.className = 'tv-select';
        [['pct','% Akun'],['usd','Nominal $']].forEach(([k, lbl]) => {
          const o = document.createElement('option'); o.value = k; o.textContent = lbl; o.selected = (cfg.riskMode || 'pct') === k;
          rMode.appendChild(o);
        });
        rIn.addEventListener('input', () => { cfg.riskVal = Number(rIn.value) || 1; refreshPosSummary(); D.requestDraw(); });
        rMode.addEventListener('change', () => { cfg.riskMode = rMode.value; refreshPosSummary(); D.requestDraw(); });
        rGrp.append(rIn, rMode);
        addRow(modalBody, 'Risiko per Trade (Risk)', rGrp);

        // Exact Entry, TP, SL inputs
        [['Entry Price ($)', 0], ['Take Profit Price ($)', 2], ['Stop Loss Price ($)', 3]].forEach(([label, idx]) => {
          const pIn = document.createElement('input');
          pIn.type = 'number'; pIn.step = '0.01'; pIn.className = 'tv-input'; pIn.style.width = '120px';
          pIn.value = d.points[idx].price.toFixed(2);
          pIn.addEventListener('input', () => {
            const val = Number(pIn.value);
            if (!val || val <= 0) return;
            d.points[idx].price = val;
            if (idx === 0) d.points[1].price = val;
            refreshPosSummary(); D.requestDraw();
          });
          addRow(modalBody, label, pIn);
        });

        const colGrp = document.createElement('div'); colGrp.className = 'tv-ctrl-group';
        const tpC = document.createElement('input'); tpC.type = 'color'; tpC.className = 'ds-color-input'; tpC.value = cfg.tpColor || '#22c55e';
        tpC.addEventListener('input', () => { cfg.tpColor = tpC.value; D.requestDraw(); });
        const slC = document.createElement('input'); slC.type = 'color'; slC.className = 'ds-color-input'; slC.value = cfg.slColor || '#ef4444';
        slC.addEventListener('input', () => { cfg.slColor = slC.value; D.requestDraw(); });
        const lcSw = mkSwitch(cfg.showLotCalc !== false, (chk) => { cfg.showLotCalc = chk; D.requestDraw(); });
        const mkLbl = function (txt) { const sp = document.createElement('span'); sp.className = 'tv-ctrl-lbl'; sp.textContent = txt; return sp; };
        colGrp.append(mkLbl('TP'), tpC, mkLbl('SL'), slC, mkLbl('Tampilkan Lot'), lcSw);
        addRow(modalBody, 'Warna Profit / Loss & Info Lot', colGrp);
        const entryGrp = document.createElement('div'); entryGrp.className = 'tv-ctrl-group';
        const entryChip = mkColorChip(cfg.entryColor || '#e2e8f0', (val) => { cfg.entryColor = val; D.requestDraw(); });
        const entrySw = mkSwitch(cfg.showEntryLine !== false, (chk) => { cfg.showEntryLine = chk; D.requestDraw(); });
        entryGrp.append(mkLbl('Warna'), entryChip, mkLbl('Tampil'), entrySw);
        addRow(modalBody, 'Garis Entry (tengah)', entryGrp);
        addRow(modalBody, 'Garis Border (pilih sisi)', mkBorderSidesGroup(cfg, false));
        // Transparansi arsir zona & garis border Long/Short
        const fillOpRange = mkRange(0, 0.85, 0.02, cfg.fillOpacity != null ? cfg.fillOpacity : 0.18, v => Math.round(v * 100) + '%', (v) => { cfg.fillOpacity = v; D.requestDraw(); });
        addRow(modalBody, 'Transparansi Arsir Zona Profit / Loss', fillOpRange);
        const brdOpRange = mkRange(0, 1, 0.05, cfg.borderOpacity != null ? cfg.borderOpacity : 0.55, v => Math.round(v * 100) + '%', (v) => { cfg.borderOpacity = v; D.requestDraw(); });
        addRow(modalBody, 'Transparansi Garis Border', brdOpRange);
        addRow(modalBody, 'Tampilkan Label (Target / Stop / PnL)', mkSwitch(cfg.showChips !== false, (chk) => { cfg.showChips = chk; D.requestDraw(); }));
        addRow(modalBody, 'Tampilkan Tag Harga di Sumbu Kanan', mkSwitch(cfg.showAxisTags !== false, (chk) => { cfg.showAxisTags = chk; D.requestDraw(); }));
      }
    }

    // ==================== TAB 2: TEXT & TYPOGRAPHY ====================
    else if (currentTab === 'text') {
      const cardTxt = mkCard('Isi Teks & Catatan');
      const ta = document.createElement('textarea');
      ta.className = 'tv-textarea';
      ta.placeholder = 'Ketik label atau catatan multi-baris di sini (misal: OB H1, Sweep BSL, Entry Konfirmasi)...';
      ta.value = cfg.text || '';
      ta.addEventListener('input', () => { cfg.text = ta.value; D.requestDraw(); });
      cardTxt.appendChild(ta);
      modalBody.appendChild(cardTxt);

      const cardTypo = mkCard('Tipografi & Posisi');
      const fontGrp = document.createElement('div');
      fontGrp.className = 'tv-ctrl-group';

      const tcChip = mkColorChip(cfg.textColor || '#f8fafc', (val) => { cfg.textColor = val; D.requestDraw(); });

      const fsSel = document.createElement('select'); fsSel.className = 'tv-select';
      [10, 11, 12, 13, 14, 16, 18, 20, 24, 28].forEach(sz => {
        const o = document.createElement('option'); o.value = String(sz); o.textContent = sz + 'px'; o.selected = Number(cfg.fontSize || 12) === sz;
        fsSel.appendChild(o);
      });
      fsSel.addEventListener('change', () => { cfg.fontSize = Number(fsSel.value); D.requestDraw(); });

      const styleSeg = document.createElement('div');
      styleSeg.className = 'tv-seg';
      const bBtn = document.createElement('button');
      bBtn.type = 'button';
      bBtn.className = 'tv-seg-btn' + (cfg.bold !== false ? ' active' : '');
      bBtn.innerHTML = '<b>B</b>';
      bBtn.title = 'Bold';
      bBtn.addEventListener('click', () => {
        cfg.bold = !(cfg.bold !== false);
        bBtn.classList.toggle('active', cfg.bold);
        D.requestDraw();
      });
      const iBtn = document.createElement('button');
      iBtn.type = 'button';
      iBtn.className = 'tv-seg-btn' + (cfg.italic ? ' active' : '');
      iBtn.innerHTML = '<i>I</i>';
      iBtn.title = 'Italic';
      iBtn.addEventListener('click', () => {
        cfg.italic = !cfg.italic;
        iBtn.classList.toggle('active', cfg.italic);
        D.requestDraw();
      });
      styleSeg.append(bBtn, iBtn);

      fontGrp.append(tcChip, fsSel, styleSeg);
      addRow(cardTypo, 'Warna, Ukuran & Gaya Huruf', fontGrp);

      const alignGrp = document.createElement('div');
      alignGrp.className = 'tv-ctrl-group';
      const vSel = document.createElement('select'); vSel.className = 'tv-select';
      [['top','Atas'],['middle','Tengah'],['bottom','Bawah']].forEach(([k, lbl]) => {
        const o = document.createElement('option'); o.value = k; o.textContent = lbl; o.selected = (cfg.textVAlign || 'top') === k;
        vSel.appendChild(o);
      });
      vSel.addEventListener('change', () => { cfg.textVAlign = vSel.value; D.requestDraw(); });

      const hSel = document.createElement('select'); hSel.className = 'tv-select';
      [['left','Kiri'],['center','Tengah'],['right','Kanan']].forEach(([k, lbl]) => {
        const o = document.createElement('option'); o.value = k; o.textContent = lbl; o.selected = (cfg.textHAlign || 'left') === k;
        hSel.appendChild(o);
      });
      hSel.addEventListener('change', () => { cfg.textHAlign = hSel.value; D.requestDraw(); });

      alignGrp.append(vSel, hSel);
      addRow(cardTypo, 'Posisi Teks di Dalam Zona', alignGrp);

      if (tp === 'text' || tp === 'callout') {
        addRow(cardTypo, 'Kotak Latar Teks', mkSwitch(cfg.textBg !== false, (chk) => { cfg.textBg = chk; D.requestDraw(); }));
        addRow(cardTypo, 'Garis Tepi Kotak', mkSwitch(cfg.textBorder !== false, (chk) => { cfg.textBorder = chk; D.requestDraw(); }));
      }
      modalBody.appendChild(cardTypo);
    }

    // ==================== TAB 3: EXACT COORDINATES ====================
    else if (currentTab === 'coords') {
      const tzLabel = TN.state.tzHours === 0 ? 'UTC' : `WIB (UTC+${TN.state.tzHours})`;
      const info = document.createElement('div');
      info.className = 'tv-sec-label';
      info.textContent = `Titik Koordinat Presisi (${tzLabel})`;
      modalBody.appendChild(info);

      const maxShow = Math.min(d.points.length, 10);
      for (let i = 0; i < maxShow; i++) {
        const pt = d.points[i];
        let ptName = `Titik #${i + 1}`;
        if ((tp === 'long' || tp === 'short') && i < 4) {
          ptName = ['Awal & Entry', 'Batas Kanan', 'Take Profit', 'Stop Loss'][i];
        }
        const grp = document.createElement('div');
        grp.className = 'tv-ctrl-group';

        const pIn = document.createElement('input');
        pIn.type = 'number'; pIn.step = '0.01'; pIn.className = 'tv-input'; pIn.style.width = '105px';
        pIn.value = pt.price.toFixed(2);
        pIn.addEventListener('input', () => {
          const val = Number(pIn.value);
          if (val > 0) {
            pt.price = val;
            if ((tp === 'long' || tp === 'short') && i === 0) d.points[1].price = val;
            D.requestDraw();
          }
        });

        const tIn = document.createElement('input');
        tIn.type = 'datetime-local'; tIn.className = 'tv-input';
        tIn.value = utcToLocalInputValue(pt.t);
        tIn.addEventListener('change', () => {
          const u = localInputToUtc(tIn.value);
          if (u != null) { pt.t = u; D.requestDraw(); }
        });

        grp.append(pIn, tIn);
        addRow(modalBody, ptName, grp);
      }
    }

    // ==================== TAB 4: PER-TIMEFRAME VISIBILITY ====================
    else if (currentTab === 'vis') {
      const secV = document.createElement('div');
      secV.className = 'tv-sec-label';
      secV.textContent = 'Tampilkan Objek Ini Pada Timeframe';
      modalBody.appendChild(secV);

      const quickRow = document.createElement('div');
      quickRow.className = 'tv-ctrl-group';
      [
        ['Semua TF', ALL_TFS],
        ['Scalping / Intraday (M1–M45)', ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M10', 'M12', 'M15', 'M20', 'M30', 'M45']],
        ['Swing / HTF (H1–D1)', ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H8', 'H12', 'D1']],
        ['Besar (3D–12M)', ['D3', 'W1', 'MN', 'MN3', 'MN6', 'MN12']],
        ['Hanya TF Saat Ini (' + TN.state.tf + ')', [TN.state.tf]]
      ].forEach(([lbl, list]) => {
        const b = document.createElement('button');
        b.className = 'micro-btn';
        b.textContent = lbl;
        b.addEventListener('click', () => {
          d.visTFs = list.slice();
          renderModalBody(); D.requestDraw();
        });
        quickRow.appendChild(b);
      });
      modalBody.appendChild(quickRow);

      const cardVis = mkCard('Tampilkan pada Timeframe');
      ALL_TFS.forEach(tf => {
        const sw = mkSwitch(d.visTFs.includes(tf), (chk) => {
          if (chk && !d.visTFs.includes(tf)) d.visTFs.push(tf);
          else if (!chk) d.visTFs = d.visTFs.filter(x => x !== tf);
          D.requestDraw();
        });
        addRow(cardVis, `Timeframe <b>${tf}</b>`, sw);
      });
      modalBody.appendChild(cardVis);
    }
  }

  function closeSettingsModal(commit) {
    if (backdrop.style.display === 'none') return;
    if (isIndicatorModal) {
      if (!commit && origIndSnapshot) {
        TN.state.indConfig = origIndSnapshot;
        TN.applyIndConfig();
      } else {
        TN.saveIndConfig();
      }
      isIndicatorModal = false;
      backdrop.style.display = 'none';
      return;
    }

    closeSwatchPop();
    if (isDefaultToolMode) {
      if (commit && activeTarget) {
        D.saveToolDefault(activeTarget.type, activeTarget.cfg);
      }
      isDefaultToolMode = false;
      activeTarget = null;
      origSnapshot = null;
      backdrop.style.display = 'none';
      D.syncQuickBar();
      D.requestDraw();
      return;
    }

    if (!commit && activeTarget && origSnapshot) {
      const idx = D.drawState.drawings.findIndex(x => x.id === activeTarget.id);
      if (idx >= 0) D.drawState.drawings[idx] = origSnapshot;
    } else if (commit && activeTarget) {
      D.saveDrawings();
    }
    activeTarget = null;
    origSnapshot = null;
    backdrop.style.display = 'none';
    D.syncQuickBar();
    D.requestDraw();
  }

  document.getElementById('tvModalCloseBtn').addEventListener('click', () => closeSettingsModal(false));
  document.getElementById('tvModalCancelBtn').addEventListener('click', () => closeSettingsModal(false));
  document.getElementById('tvModalSaveBtn').addEventListener('click', () => closeSettingsModal(true));
  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) closeSettingsModal(true);
  });

  // Open Indicator Settings Modal
  function openIndicatorSettings() {
    isIndicatorModal = true;
    origIndSnapshot = JSON.parse(JSON.stringify(TN.state.indConfig));
    modalTitle.innerHTML = '<span>Pengaturan Indikator Moving Average</span>';
    document.getElementById('tvTplWrap').style.display = 'none';
    renderModalTabs();
    renderModalBody();
    backdrop.style.display = 'flex';
  }
  const indGearBtn = document.getElementById('btnIndSettings');
  if (indGearBtn) indGearBtn.addEventListener('click', openIndicatorSettings);

  // ==================== CHART SETTINGS MODAL (Tampilan, Warna Candle, Skala) ====================
  const CHART_CFG_KEY = 'tradenata_chart_settings_v2';
  let chartCfg = {
    watermark: true, grid: true, gridH: true, gridV: true,
    up: '#089981', down: '#f23645', wickUp: '', wickDown: '',
    borderVisible: false, borderUp: '', borderDown: '',
    bodyVisible: true, wickVisible: true,
    sessionBreaks: false, sessionBreakColor: '#94a3b8',
    crosshair: true, crossColor: '', crossW: 1, crossStyle: 'dashed',
    gridColor: '', bgColor: '', precision: -1, chartType: '', lastPriceLine: true, watermarkOpacity: 12, watermarkColor: '', watermarkSize: 46,
    hudStatus: true, hudOhlc: true, hudVol: true, hudDelta: true, hudLegend: true, hudSymTf: true
  };
  try { Object.assign(chartCfg, JSON.parse(localStorage.getItem(CHART_CFG_KEY) || '{}') || {}); } catch (e) {}
  function saveChartCfg() { try { localStorage.setItem(CHART_CFG_KEY, JSON.stringify(chartCfg)); } catch (e) {} }
  function hexToRgbaCfg(hex, a) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return null;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function applyChartCfg() {
    try {
      const light = document.body.classList.contains('light');
      const defGridCol = light ? 'rgba(15, 23, 42, 0.055)' : 'rgba(255, 255, 255, 0.032)';
      const gridCol = chartCfg.gridColor ? (String(chartCfg.gridColor).indexOf('rgba') === 0 || String(chartCfg.gridColor).indexOf('rgb(') === 0 ? chartCfg.gridColor : (hexToRgbaCfg(chartCfg.gridColor, light ? 0.10 : 0.08) || defGridCol)) : defGridCol;
      if (TN.chart && TN.chart.applyOptions) {
        TN.chart.applyOptions({
          watermarkVisible: chartCfg.watermark !== false,
          watermarkOpacity: (chartCfg.watermarkOpacity == null ? 12 : Math.max(0, Math.min(100, Number(chartCfg.watermarkOpacity)))) / 100,
          watermarkColor: chartCfg.watermarkColor || '',
          watermarkSize: Number(chartCfg.watermarkSize) > 0 ? Number(chartCfg.watermarkSize) : 46,
          grid: {
            vertLines: { visible: chartCfg.gridV !== false, color: gridCol },
            horzLines: { visible: chartCfg.gridH !== false, color: gridCol }
          },
          sessionBreaks: !!chartCfg.sessionBreaks,
          sessionBreakColor: chartCfg.sessionBreakColor || '#94a3b8',
          crosshair: { visible: chartCfg.crosshair !== false, width: Number(chartCfg.crossW) || 1, style: chartCfg.crossStyle || 'dashed', vertLine: { color: chartCfg.crossColor || undefined } },
          pricePrecision: (chartCfg.precision === null || chartCfg.precision === undefined) ? -1 : Number(chartCfg.precision),
          layout: { background: { color: chartCfg.bgColor || 'transparent' }, textColor: chartCfg.textColor || (light ? '#475569' : '#94a3b8') },
          lastPriceLine: chartCfg.lastPriceLine !== false,
          bodyVisible: chartCfg.bodyVisible !== false,
          borderVisible: !!chartCfg.borderVisible,
          wickVisible: chartCfg.wickVisible !== false,
          borderUpColor: chartCfg.borderUp || '',
          borderDownColor: chartCfg.borderDown || ''
        });
      }
      if (TN.chart && TN.chart.setCandleColors) TN.chart.setCandleColors(chartCfg.up, chartCfg.down);
      if (TN.chart && TN.chart.setWickColors) TN.chart.setWickColors(chartCfg.wickUp || chartCfg.up, chartCfg.wickDown || chartCfg.down);
      const hud = document.querySelector('.hud-card');
      if (hud) {
        hud.style.display = '';
        hud.classList.toggle('hide-status', chartCfg.hudStatus === false);
        hud.classList.toggle('hide-ohlc', chartCfg.hudOhlc === false);
        hud.classList.toggle('hide-vol', chartCfg.hudVol === false);
        hud.classList.toggle('hide-chg', chartCfg.hudDelta === false);
        hud.classList.toggle('hide-symtf', chartCfg.hudSymTf === false);
      }
      const ls = document.getElementById('indLegendStack');
      if (ls) ls.style.display = chartCfg.hudLegend === false ? 'none' : '';
    } catch (e) {}
  }
  applyChartCfg();
  const themeBtnEl = document.getElementById('themeBtn');
  if (themeBtnEl) themeBtnEl.addEventListener('click', () => setTimeout(applyChartCfg, 0));

  const csBackdrop = document.createElement('div');
  csBackdrop.className = 'tv-modal-backdrop';
  csBackdrop.id = 'chartSettingsBackdrop';
  csBackdrop.innerHTML = `
    <div class="tv-modal tv-set-modal" id="chartSettingsModal" role="dialog" aria-label="Chart settings">
      <div class="tv-modal-head set-head">
        <div class="tv-modal-title set-title">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          <span>Chart settings</span>
        </div>
        <button id="chartSettingsCloseBtn" class="rp-close" title="Tutup (Esc)">✕</button>
      </div>
      <div class="set-tabs" id="setNav">
        <button class="set-tab active" data-sec="symbol">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3v4M7 17v4M17 3v4M17 17v4"/><rect x="4.5" y="7" width="5" height="10" rx="1"/><rect x="14.5" y="7" width="5" height="10" rx="1"/></svg>
          <span>Symbol</span>
        </button>
        <button class="set-tab" data-sec="status">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h10M4 17h13"/></svg>
          <span>Status line</span>
        </button>
        <button class="set-tab" data-sec="scales">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><path d="M8 16V9M12 16v-4M16 16V6"/></svg>
          <span>Scales and lines</span>
        </button>
        <button class="set-tab" data-sec="canvas">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/></svg>
          <span>Canvas</span>
        </button>
        <button class="set-tab" data-sec="events">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
          <span>Events</span>
        </button>
        <button class="set-tab" data-sec="advanced">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          <span>Advanced</span>
        </button>
      </div>
      <div class="set-body">
        <div class="set-pane" id="chartSettingsBody"></div>
        <aside class="set-preview">
          <div class="set-preview-title" id="setPrevTitle">APPEARANCE PREVIEW</div>
          <canvas id="setPreviewCanvas"></canvas>
          <div class="set-preview-foot">Simulated prices · scroll to zoom, drag to pan</div>
        </aside>
      </div>
      <div class="tv-modal-foot set-foot">
        <label class="set-tpl-wrap">
          <select id="setTplSel" class="glass-select" title="Terapkan preset tampilan chart">
            <option value="">Template</option>
            <option value="default">Default (TradeNata)</option>
            <option value="tv">TradingView Classic</option>
            <option value="clean">Minimalis Bersih</option>
          </select>
        </label>
        <span class="set-foot-note">• Changes apply instantly</span>
        <button id="chartSettingsDoneBtn" class="tv-btn-done">Done</button>
      </div>
    </div>`;
  document.body.appendChild(csBackdrop);
  const csBody = document.getElementById('chartSettingsBody');
  let setSec = 'symbol';

  const PREV_TITLES = { symbol: 'APPEARANCE PREVIEW', status: 'STATUS LINE PREVIEW', scales: 'SCALES & LINES PREVIEW', canvas: 'CANVAS PREVIEW', events: 'EVENTS PREVIEW', advanced: 'ADVANCED PREVIEW' };

  function setCard(title) {
    const c = document.createElement('div'); c.className = 'set-card';
    if (title) { const t = document.createElement('div'); t.className = 'set-card-title'; t.textContent = title; c.appendChild(t); }
    return c;
  }
  function setRow(card, label, ctl) {
    const r = document.createElement('div'); r.className = 'set-row';
    const l = document.createElement('span'); l.className = 'set-row-lbl'; l.textContent = label;
    r.appendChild(l); if (ctl) r.appendChild(ctl);
    card.appendChild(r); return r;
  }
  function setSel(options, value, onChange) {
    const sel = document.createElement('select'); sel.className = 'glass-select';
    options.forEach(function (o) { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
    sel.value = String(value);
    sel.addEventListener('change', function () { onChange(sel.value); });
    return sel;
  }
  function setBtn(text, onClick) {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'pill-btn'; b.style.border = '1px solid var(--border-subtle)'; b.style.padding = '6px 14px';
    b.textContent = text; b.addEventListener('click', onClick); return b;
  }
  function setNotice(card, html) {
    const n = document.createElement('div'); n.className = 'set-card-note'; n.innerHTML = html; card.appendChild(n); return n;
  }
  function setDisabled(card, label) {
    const w = document.createElement('span'); w.className = 'set-row-disabled'; w.appendChild(mkSwitch(false, function () {}));
    setRow(card, label, w);
  }

  function renderSetSection() {
    csBody.innerHTML = '';
    const pv = document.getElementById('setPrevTitle');
    if (pv) pv.textContent = PREV_TITLES[setSec] || 'PREVIEW';

    if (setSec === 'symbol') {
      const styleRow = document.createElement('div'); styleRow.className = 'set-style-row';
      const sl = document.createElement('span'); sl.className = 'set-row-lbl'; sl.style.fontWeight = '600'; sl.textContent = 'Chart style';
      styleRow.appendChild(sl);
      const curCtBtn = document.querySelector('.ct-opt.active');
      styleRow.appendChild(setSel([['candles', 'Candles'], ['hollow', 'Hollow Candles'], ['bars', 'Bars (OHLC)'], ['line', 'Line'], ['area', 'Area'], ['stepline', 'Step Line'], ['baseline', 'Baseline'], ['columns', 'Columns'], ['heikin_ashi', 'Heikin Ashi']], curCtBtn ? curCtBtn.dataset.ct : 'candles', function (v) {
        const btn = document.querySelector('.ct-opt[data-ct="' + v + '"]'); if (btn) btn.click();
        chartCfg.chartType = v; saveChartCfg();
      }));
      csBody.appendChild(styleRow);

      const c1 = setCard('CANDLES');
      setRow(c1, 'Body', mkSwitch(chartCfg.bodyVisible !== false, function (chk) { chartCfg.bodyVisible = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Warna Body Naik', mkColorChip(chartCfg.up, function (v) { chartCfg.up = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Warna Body Turun', mkColorChip(chartCfg.down, function (v) { chartCfg.down = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Borders', mkSwitch(!!chartCfg.borderVisible, function (chk) { chartCfg.borderVisible = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Warna Border Naik', mkColorChip(chartCfg.borderUp || chartCfg.up, function (v) { chartCfg.borderUp = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Warna Border Turun', mkColorChip(chartCfg.borderDown || chartCfg.down, function (v) { chartCfg.borderDown = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Wick', mkSwitch(chartCfg.wickVisible !== false, function (chk) { chartCfg.wickVisible = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Warna Wick Naik', mkColorChip(chartCfg.wickUp || chartCfg.up, function (v) { chartCfg.wickUp = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Warna Wick Turun', mkColorChip(chartCfg.wickDown || chartCfg.down, function (v) { chartCfg.wickDown = v; saveChartCfg(); applyChartCfg(); }));
      csBody.appendChild(c1);

      const c2 = setCard('PRESET WARNA');
      const prow = document.createElement('div'); prow.className = 'set-preset-row';
      [['TradeNata', '#22c55e', '#ef4444'], ['TradingView', '#089981', '#f23645'], ['Klasik', '#26a69a', '#ef5350'], ['Putih / Hitam', '#e2e8f0', '#0f172a']].forEach(function (p) {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'pill-btn'; b.style.border = '1px solid var(--border-subtle)';
        b.innerHTML = '<span class="ind-dot" style="background:' + p[1] + ';opacity:1;width:10px;height:10px"></span><span class="ind-dot" style="background:' + p[2] + ';opacity:1;width:10px;height:10px"></span>' + p[0];
        b.addEventListener('click', function () { chartCfg.up = p[1]; chartCfg.down = p[2]; chartCfg.wickUp = ''; chartCfg.wickDown = ''; saveChartCfg(); applyChartCfg(); renderSetSection(); });
        prow.appendChild(b);
      });
      c2.appendChild(prow);
      csBody.appendChild(c2);

      const c3 = setCard('TIME ZONE');
      (function () {
        const tzApi = window.TNTz;
        let ctl;
        if (tzApi && Array.isArray(tzApi.zones) && tzApi.zones.length) {
          const sel = document.createElement('select');
          sel.className = 'glass-select set-tz-sel';
          sel.id = 'setTzSel';
          sel.title = 'Pilih zona waktu tampilan chart';
          const cur = tzApi.current();
          let lastG = '';
          const og = () => { const g = document.createElement('optgroup'); g.label = lastG; sel.appendChild(g); return g; };
          let grp = null;
          tzApi.zones.forEach(function (z) {
            if (z.g !== lastG) { lastG = z.g; grp = og(); }
            const o = document.createElement('option');
            o.value = z.tz;
            o.textContent = z.c + ' · ' + z.code;
            if (z.tz === cur.tz) o.selected = true;
            grp.appendChild(o);
          });
          sel.value = cur.tz;
          sel.addEventListener('change', function () { tzApi.apply(sel.value); });
          ctl = sel;
        } else {
          ctl = document.createElement('span'); ctl.className = 'set-row-lbl'; ctl.textContent = (TN.state.tzLabel || 'WIB +7');
        }
        setRow(c3, 'Zona waktu', ctl);
      })();
      csBody.appendChild(c3);

      const c4 = setCard('WATERMARK');
      setRow(c4, 'Watermark (nama pair di tengah chart)', mkSwitch(chartCfg.watermark !== false, function (chk) { chartCfg.watermark = chk; saveChartCfg(); applyChartCfg(); }));
      (function () {
        const wrap = document.createElement('div');
        wrap.className = 'tv-ctrl-group tn-wmop';
        wrap.style.cssText = 'display:inline-flex;align-items:center;gap:10px;';
        const rng = document.createElement('input');
        rng.type = 'range'; rng.min = '0'; rng.max = '100'; rng.step = '1';
        rng.id = 'setWmOpacity';
        rng.style.cssText = 'width:130px;';
        const cur = (chartCfg.watermarkOpacity == null ? 12 : Number(chartCfg.watermarkOpacity));
        rng.value = String(cur);
        const val = document.createElement('span');
        val.style.cssText = 'min-width:38px;text-align:right;font:600 12px "JetBrains Mono",monospace;color:var(--text-body);';
        val.textContent = cur + '%';
        rng.addEventListener('input', function () {
          chartCfg.watermarkOpacity = Number(rng.value);
          val.textContent = rng.value + '%';
          saveChartCfg(); applyChartCfg();
        });
        wrap.appendChild(rng); wrap.appendChild(val);
        setRow(c4, 'Transparansi watermark', wrap);
      })();
      setRow(c4, 'Warna watermark', mkColorChip(chartCfg.watermarkColor || (document.body.classList.contains('light') ? '#0f172a' : '#70f1ff'), function (v) { chartCfg.watermarkColor = v; saveChartCfg(); applyChartCfg(); }));
      (function () {
        const wrap = document.createElement('div');
        wrap.className = 'tv-ctrl-group tn-wmsz';
        wrap.style.cssText = 'display:inline-flex;align-items:center;gap:10px;';
        const rng = document.createElement('input');
        rng.type = 'range'; rng.min = '16'; rng.max = '120'; rng.step = '1';
        rng.id = 'setWmSize';
        rng.style.cssText = 'width:130px;';
        const cur = Number(chartCfg.watermarkSize) > 0 ? Number(chartCfg.watermarkSize) : 46;
        rng.value = String(cur);
        const val = document.createElement('span');
        val.style.cssText = 'min-width:38px;text-align:right;font:600 12px "JetBrains Mono",monospace;color:var(--text-body);';
        val.textContent = cur + 'px';
        rng.addEventListener('input', function () {
          chartCfg.watermarkSize = Number(rng.value);
          val.textContent = rng.value + 'px';
          saveChartCfg(); applyChartCfg();
        });
        wrap.appendChild(rng); wrap.appendChild(val);
        setRow(c4, 'Ukuran watermark', wrap);
      })();
      csBody.appendChild(c4);
    } else if (setSec === 'status') {
      const c1 = setCard('STATUS LINE');
      setRow(c1, 'Status line', mkSwitch(chartCfg.hudStatus !== false, function (chk) { chartCfg.hudStatus = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Symbol name', mkSwitch(chartCfg.hudSymTf !== false, function (chk) { chartCfg.hudSymTf = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'OHLC values', mkSwitch(chartCfg.hudOhlc !== false, function (chk) { chartCfg.hudOhlc = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Bar change values', mkSwitch(chartCfg.hudDelta !== false, function (chk) { chartCfg.hudDelta = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Volume', mkSwitch(chartCfg.hudVol !== false, function (chk) { chartCfg.hudVol = chk; saveChartCfg(); applyChartCfg(); }));
      csBody.appendChild(c1);
      const c2 = setCard('INDICATORS');
      setRow(c2, 'Titles & values (legend)', mkSwitch(chartCfg.hudLegend !== false, function (chk) { chartCfg.hudLegend = chk; saveChartCfg(); applyChartCfg(); }));
      csBody.appendChild(c2);
    } else if (setSec === 'scales') {
      const c1 = setCard('PRICE SCALE');
      setRow(c1, 'Last price line', mkSwitch(chartCfg.lastPriceLine !== false, function (chk) { chartCfg.lastPriceLine = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Presisi harga (desimal)', setSel([['-1', 'Auto'], ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], chartCfg.precision === undefined || chartCfg.precision === null ? -1 : chartCfg.precision, function (v) { chartCfg.precision = Number(v); saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Auto-fit chart', setBtn('Reset Auto-Fit', function () { TN.chart.timeScale().fitContent(); }));
      setRow(c1, 'Posisi chart', setBtn('Ke candle terbaru', function () { if (TN.chart.timeScale().scrollToRealTime) TN.chart.timeScale().scrollToRealTime(); }));
      csBody.appendChild(c1);

      const c2 = setCard('CROSSHAIR');
      setRow(c2, 'Crosshair', mkSwitch(chartCfg.crosshair !== false, function (chk) { chartCfg.crosshair = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c2, 'Color', mkColorChip(chartCfg.crossColor || '#31c7e8', function (v) { chartCfg.crossColor = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c2, 'Width', setSel([['1', '1'], ['2', '2'], ['3', '3']], chartCfg.crossW || 1, function (v) { chartCfg.crossW = Number(v); saveChartCfg(); applyChartCfg(); }));
      setRow(c2, 'Style', setSel([['dashed', 'Dashed'], ['solid', 'Solid'], ['dotted', 'Dotted']], chartCfg.crossStyle || 'dashed', function (v) { chartCfg.crossStyle = v; saveChartCfg(); applyChartCfg(); }));
      csBody.appendChild(c2);
    } else if (setSec === 'canvas') {
      const c1 = setCard('BACKGROUND & TEXT');
      setRow(c1, 'Background', mkColorChip(chartCfg.bgColor || (document.body.classList.contains('light') ? '#ffffff' : '#060b14'), function (v) { chartCfg.bgColor = v; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Background ikut tema', setBtn('Reset transparan', function () { chartCfg.bgColor = ''; saveChartCfg(); applyChartCfg(); renderSetSection(); }));
      csBody.appendChild(c1);

      const c2 = setCard('GRID');
      setRow(c2, 'Vertical', mkSwitch(chartCfg.gridV !== false, function (chk) { chartCfg.gridV = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c2, 'Horizontal', mkSwitch(chartCfg.gridH !== false, function (chk) { chartCfg.gridH = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c2, 'Warna garis grid', mkColorChip(chartCfg.gridColor || (document.body.classList.contains('light') ? '#0f172a' : '#ffffff'), function (v) { chartCfg.gridColor = v; saveChartCfg(); applyChartCfg(); }));
      csBody.appendChild(c2);

      const c3 = setCard('THEME');
      setRow(c3, 'Color theme', setSel([['dark', 'Dark'], ['light', 'Light']], document.body.classList.contains('light') ? 'light' : 'dark', function (v) {
        const isLight = document.body.classList.contains('light');
        if ((v === 'light') !== isLight) document.getElementById('themeBtn').click();
        setTimeout(function () { applyChartCfg(); renderSetSection(); }, 0);
      }));
      csBody.appendChild(c3);

      const c4 = setCard('VOLUME');
      setRow(c4, 'Volume histogram', mkSwitch(!!TN.state.showVol, function (chk) { if (!!TN.state.showVol !== chk) document.getElementById('btnVol').click(); }));
      csBody.appendChild(c4);
    } else if (setSec === 'events') {
      const c1 = setCard('SESSION BREAKS');
      setRow(c1, 'Session breaks', mkSwitch(!!chartCfg.sessionBreaks, function (chk) { chartCfg.sessionBreaks = chk; saveChartCfg(); applyChartCfg(); }));
      setRow(c1, 'Color', mkColorChip(chartCfg.sessionBreakColor || '#94a3b8', function (v) { chartCfg.sessionBreakColor = v; saveChartCfg(); applyChartCfg(); }));
      csBody.appendChild(c1);

      const c2 = setCard('ECONOMIC RELEASES');
      setDisabled(c2, 'Economic releases');
      setDisabled(c2, 'High impact');
      setDisabled(c2, 'Medium impact');
      setDisabled(c2, 'Low impact');
      csBody.appendChild(c2);

      const c3 = setCard('NEWS & COMPANY EVENTS');
      setDisabled(c3, 'News');
      setDisabled(c3, 'Latest news');
      setDisabled(c3, 'Earnings');
      setDisabled(c3, 'Dividends');
      setDisabled(c3, 'Splits');
      csBody.appendChild(c3);

      const c4 = setCard('EVENT DISPLAY');
      setDisabled(c4, 'Show future event lines');
      setDisabled(c4, 'Highlight the move on hover');
      setNotice(c4, 'Kalender ekonomi, berita, earnings/dividends butuh feed data TradingView — belum tersedia di proyek ini. <b>Session breaks</b> sudah berfungsi di TF intraday.');
      csBody.appendChild(c4);
    } else if (setSec === 'advanced') {
      const c1 = setCard('TRADING');
      setNotice(c1, '<b>Belum terhubung ke broker.</b> Chart masih read-only (data MT5 historis + live Bittime). Pengaturan eksekusi order (garis order, lot default, konfirmasi order) aktif setelah koneksi broker/API key dipasang.');
      csBody.appendChild(c1);

      const c2 = setCard('ALERT');
      setNotice(c2, '<b>Sistem Alert belum tersedia.</b> Rencana: alert harga/garis, alert indikator (cross/level), daftar alert di panel kanan + notifikasi browser.');
      csBody.appendChild(c2);

      const c3 = setCard('RESET');
      setRow(c3, 'Semua pengaturan chart', setBtn('Reset ke Default', function () { applySetTemplate('default'); }));
      setRow(c3, 'Template TradingView', setBtn('Terapkan TradingView Classic', function () { applySetTemplate('tv'); }));
      csBody.appendChild(c3);
    }
  }

  function applySetTemplate(name) {
    if (name === 'default') {
      Object.assign(chartCfg, { grid: true, gridH: true, gridV: true, gridColor: '', bgColor: '', crossColor: '', crossW: 1, crossStyle: 'dashed', precision: -1, watermark: true, crosshair: true, up: '#089981', down: '#f23645', wickUp: '', wickDown: '', borderVisible: false, borderUp: '', borderDown: '', bodyVisible: true, wickVisible: true, lastPriceLine: true, sessionBreaks: false, hudStatus: true, hudOhlc: true, hudVol: true, hudDelta: true, hudLegend: true, hudSymTf: true });
    } else if (name === 'tv') {
      Object.assign(chartCfg, { grid: true, gridH: true, gridV: true, gridColor: '', bgColor: '', crossColor: '', crossW: 1, crossStyle: 'dashed', precision: -1, watermark: false, crosshair: true, up: '#089981', down: '#f23645', wickUp: '', wickDown: '', borderVisible: false, borderUp: '', borderDown: '', bodyVisible: true, wickVisible: true, lastPriceLine: true, sessionBreaks: false, hudStatus: true, hudOhlc: true, hudVol: true, hudDelta: true, hudLegend: true, hudSymTf: true });
    } else if (name === 'clean') {
      Object.assign(chartCfg, { grid: false, gridH: false, gridV: false, gridColor: '', bgColor: '', crossColor: '', crossW: 1, crossStyle: 'dashed', precision: -1, watermark: false, crosshair: true, up: '#26a69a', down: '#ef5350', wickUp: '', wickDown: '', borderVisible: false, borderUp: '', borderDown: '', bodyVisible: true, wickVisible: true, lastPriceLine: true, sessionBreaks: false, hudStatus: true, hudOhlc: false, hudVol: false, hudDelta: false, hudLegend: true, hudSymTf: true });
    }
    saveChartCfg(); applyChartCfg(); renderSetSection();
  }

  // ===== Preview mini-chart (mengikuti setting yang aktif) =====
  const PREV_CANDLES = (function () {
    const arr = []; let p = 100, seed = 7;
    const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 22; i++) {
      const o = p, dir = rnd() > 0.45 ? 1 : -1;
      const c = o * (1 + dir * (0.004 + rnd() * 0.014));
      const h = Math.max(o, c) * (1 + rnd() * 0.007);
      const l = Math.min(o, c) * (1 - rnd() * 0.007);
      arr.push({ o: o, h: h, l: l, c: c }); p = c;
    }
    return arr;
  })();

  function drawSettingsPreview() {
    const cv = document.getElementById('setPreviewCanvas');
    if (!cv || csBackdrop.style.display !== 'flex') return;
    const rect = cv.getBoundingClientRect();
    const W = Math.max(180, Math.round(rect.width || 268)), H = Math.max(200, Math.round(rect.height || 360));
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const light = document.body.classList.contains('light');
    const bg = chartCfg.bgColor || (light ? '#ffffff' : '#070b14');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const axisW = 54, axisH = 20, padT = 10;
    const pw = W - axisW, ph = H - axisH - padT;
    const gridCol = chartCfg.gridColor ? (hexToRgbaCfg(chartCfg.gridColor, light ? 0.10 : 0.08) || 'rgba(128,128,128,.1)') : (light ? 'rgba(15,23,42,.07)' : 'rgba(255,255,255,.045)');
    g.strokeStyle = gridCol; g.lineWidth = 1;
    if (chartCfg.gridH !== false) for (let i = 0; i <= 4; i++) { const y = Math.round(padT + (ph / 4) * i) + 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke(); }
    if (chartCfg.gridV !== false) for (let i = 0; i <= 5; i++) { const x = Math.round((pw / 5) * i) + 0.5; g.beginPath(); g.moveTo(x, padT); g.lineTo(x, padT + ph); g.stroke(); }

    if (chartCfg.watermark !== false) {
      g.save(); g.font = "800 italic 26px 'Outfit', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = light ? 'rgba(15,23,42,.06)' : 'rgba(148,163,184,.08)';
      g.fillText('tradenata', pw / 2, padT + ph / 2); g.restore();
    }

    let lo = Infinity, hi = -Infinity;
    PREV_CANDLES.forEach(function (b) { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); });
    const span = (hi - lo) * 1.12 || 1; const mid = (hi + lo) / 2;
    const pMin = mid - span / 2, pMax = mid + span / 2;
    const pY = function (p) { return padT + (pMax - p) / (pMax - pMin) * ph; };
    const step = pw / (PREV_CANDLES.length + 1);
    const cw = Math.max(3, Math.round(step * 0.62));
    const upC = chartCfg.up || '#22c55e', dnC = chartCfg.down || '#ef4444';
    const wUp = chartCfg.wickUp || upC, wDn = chartCfg.wickDown || dnC;
    PREV_CANDLES.forEach(function (b, i) {
      const x = Math.round(step * (i + 0.5)) + 0.5;
      const isUp = b.c >= b.o;
      const col = isUp ? upC : dnC;
      if (chartCfg.wickVisible !== false) {
        g.strokeStyle = isUp ? wUp : wDn; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, Math.round(pY(b.h))); g.lineTo(x, Math.round(pY(b.l))); g.stroke();
      }
      if (chartCfg.bodyVisible !== false) {
        const yO = pY(b.o), yC = pY(b.c);
        const yTop = Math.min(yO, yC), bh = Math.max(1.5, Math.abs(yC - yO));
        g.fillStyle = col; g.fillRect(Math.round(x - cw / 2), yTop, cw, bh);
        if (chartCfg.borderVisible) {
          g.strokeStyle = (isUp ? (chartCfg.borderUp || col) : (chartCfg.borderDown || col)); g.lineWidth = 1;
          g.strokeRect(Math.round(x - cw / 2) + 0.5, yTop + 0.5, Math.max(1, cw - 1), Math.max(1, bh - 1));
        }
      }
    });

    if (chartCfg.lastPriceLine !== false) {
      const last = PREV_CANDLES[PREV_CANDLES.length - 1];
      const ly = Math.round(pY(last.c)) + 0.5;
      g.save(); g.setLineDash([3, 3]); g.strokeStyle = last.c >= last.o ? 'rgba(34,197,94,.7)' : 'rgba(239,68,68,.7)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, ly); g.lineTo(pw, ly); g.stroke(); g.restore();
      g.fillStyle = last.c >= last.o ? '#22c55e' : '#ef4444';
      g.fillRect(pw, ly - 8, axisW, 16);
      g.fillStyle = '#fff'; g.font = "600 10px 'JetBrains Mono', monospace"; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(last.c.toFixed(2), pw + 5, ly + 0.5);
    }

    const txt = light ? '#475569' : '#7b8aa3';
    g.fillStyle = txt; g.font = "600 10px 'JetBrains Mono', monospace"; g.textBaseline = 'middle'; g.textAlign = 'left';
    for (let i = 0; i <= 4; i++) {
      const p = pMax - (span / 4) * i, y = padT + (ph / 4) * i;
      g.fillText(p.toFixed(1), pw + 5, y);
    }
    g.textAlign = 'center'; g.textBaseline = 'top';
    ['16:00', '17:00', '18:00'].forEach(function (t, i) { g.fillText(t, (pw / 4) * (i + 1), padT + ph + 6); });

    if (chartCfg.crosshair !== false) {
      g.save();
      g.strokeStyle = chartCfg.crossColor || (light ? 'rgba(49,199,232,.55)' : 'rgba(49,199,232,.55)');
      g.lineWidth = Number(chartCfg.crossW) || 1;
      g.setLineDash(chartCfg.crossStyle === 'solid' ? [] : (chartCfg.crossStyle === 'dotted' ? [1, 3] : [4, 4]));
      const cx = Math.round(pw * 0.62) + 0.5, cy = Math.round(padT + ph * 0.42) + 0.5;
      g.beginPath(); g.moveTo(cx, padT); g.lineTo(cx, padT + ph); g.moveTo(0, cy); g.lineTo(pw, cy); g.stroke();
      g.restore();
    }
  }
  let prevTimer = null, prevSnap = '';
  function previewTick() {
    const snap = JSON.stringify(chartCfg) + '|' + (document.body.classList.contains('light') ? 'L' : 'D');
    if (snap !== prevSnap) { prevSnap = snap; drawSettingsPreview(); }
  }

  function openChartSettings() {
    applyChartCfg(); renderSetSection();
    csBackdrop.style.display = 'flex';
    prevSnap = '';
    if (prevTimer) clearInterval(prevTimer);
    prevTimer = setInterval(previewTick, 200);
    setTimeout(drawSettingsPreview, 30);
  }
  function closeChartSettings() {
    csBackdrop.style.display = 'none';
    if (prevTimer) { clearInterval(prevTimer); prevTimer = null; }
  }
  document.getElementById('chartSettingsCloseBtn').addEventListener('click', closeChartSettings);
  document.getElementById('chartSettingsDoneBtn').addEventListener('click', closeChartSettings);
  const topSetBtn = document.getElementById('topSettingsBtn');
  if (topSetBtn) topSetBtn.addEventListener('click', openChartSettings);
  document.getElementById('setTplSel').addEventListener('change', function (e) {
    const v = e.target.value; e.target.value = '';
    if (v) applySetTemplate(v);
  });
  document.getElementById('setNav').querySelectorAll('.set-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setSec = btn.dataset.sec;
      document.getElementById('setNav').querySelectorAll('.set-tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderSetSection();
      setTimeout(drawSettingsPreview, 20);
    });
  });
  csBackdrop.addEventListener('pointerdown', function (e) { if (e.target === csBackdrop) closeChartSettings(); });

  function saveChartScreenshot() {
    try {
      const eng = document.querySelector('#chartContainer canvas');
      const draw = document.getElementById('drawingCanvas');
      if (!eng) return;
      const w = eng.width, h = eng.height;
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      const g = out.getContext('2d');
      g.fillStyle = document.body.classList.contains('light') ? '#ffffff' : '#060b14';
      g.fillRect(0, 0, w, h);
      g.drawImage(eng, 0, 0, w, h);
      if (draw && draw.width) g.drawImage(draw, 0, 0, w, h);
      const a = document.createElement('a');
      a.download = `tradenata_${TN.state.symbol || 'chart'}_${TN.state.tf}_${Date.now()}.png`;
      a.href = out.toDataURL('image/png');
      a.click();
    } catch (e) { console.warn('screenshot failed', e); }
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }

  // ==================== RIGHT-CLICK CONTEXT MENU ====================
  function hideCtxMenu() { ctxMenu.style.display = 'none'; }
  window.addEventListener('pointerdown', (e) => {
    if (ctxMenu.style.display !== 'none' && !e.target.closest('#tvCtxMenu')) hideCtxMenu();
  });

  let __toastEl = null;
  function showToast(msg) {
    if (!__toastEl) { __toastEl = document.createElement('div'); __toastEl.className = 'tn-toast'; document.body.appendChild(__toastEl); }
    __toastEl.textContent = msg; __toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => __toastEl.classList.remove('show'), 1600);
  }

  TN.container.addEventListener('contextmenu', (e) => {
    e.preventDefault(); e.stopPropagation();
    const { x, y } = D.getStageCoords(e);
    const { plotW, plotH } = D.getPlotBounds();
    if (x < 0 || y < 0 || x > plotW || y > plotH) return;

    let hit = null;
    for (let i = D.drawState.drawings.length - 1; i >= 0; i--) {
      if (D.hitTestShape(D.drawState.drawings[i], x, y, plotW, plotH)) { hit = D.drawState.drawings[i]; break; }
    }

    ctxMenu.innerHTML = '';
    function addItem(label, fn, opts) {
      opts = opts || {};
      const b = document.createElement('button');
      b.className = 'tv-ctx-item' + (opts.danger ? ' danger' : '');
      b.innerHTML = `<span class="tv-ctx-ic">${(window.TNIcon ? window.TNIcon(opts.icon) : (opts.icon || ''))}</span><span class="tv-ctx-lbl">${label}</span>` + (opts.hint ? `<span class="tv-ctx-hint">${opts.hint}</span>` : '');
      b.addEventListener('click', () => { hideCtxMenu(); fn(); });
      ctxMenu.appendChild(b);
    }
    function addSep() {
      const s = document.createElement('div'); s.className = 'tv-ctx-sep'; ctxMenu.appendChild(s);
    }

    if (hit) {
      D.drawState.selectedId = hit.id;
      D.syncQuickBar(); D.requestDraw();
      const meta = D.TOOL_MAP[hit.type] || { name: hit.type };
      addItem(`Pengaturan ${meta.name.split(' (')[0]}...`, () => openToolSettings(hit, 'style'), { icon: '⚙️' });
      addItem('Edit Teks / Catatan...', () => openToolSettings(hit, 'text'), { icon: '🏷️' });
      addItem('Edit Koordinat Harga/Waktu...', () => openToolSettings(hit, 'coords'), { icon: '📐' });
      addSep();
      addItem('Duplikat Objek', () => D.duplicateDrawing(hit), { icon: '⧉' });
      addItem(hit.locked ? 'Buka Kunci Objek' : 'Kunci Objek', () => { hit.locked = !hit.locked; D.saveDrawings(); D.syncQuickBar(); D.requestDraw(); }, { icon: hit.locked ? '🔓' : '🔒' });
      addItem('Bawa ke Paling Depan', () => {
        D.drawState.drawings = D.drawState.drawings.filter(d => d.id !== hit.id);
        D.drawState.drawings.push(hit);
        D.saveDrawings(); D.requestDraw();
      }, { icon: '⬆️' });
      addItem('Kirim ke Paling Belakang', () => {
        D.drawState.drawings = D.drawState.drawings.filter(d => d.id !== hit.id);
        D.drawState.drawings.unshift(hit);
        D.saveDrawings(); D.requestDraw();
      }, { icon: '⬇️' });
      addItem('Simpan sebagai Style Default', () => D.saveToolDefault(hit.type, hit.cfg), { icon: '💾' });
      addSep();
      addItem('Hapus Objek', () => D.deleteDrawingById(hit.id), { icon: '🗑️', danger: true, hint: 'Del' });
    } else {
      const clickPrice = D.yToPrice(y);
      const clickUtc   = D.xToUtc(x);
      const curSym     = D.currentSymbol ? D.currentSymbol() : (TN.state.symbol || 'XAUUSD_LOCAL');
      const fp         = TN.fmtPrice ? TN.fmtPrice(clickPrice) : clickPrice.toFixed(2);

      addItem('Reset chart view', () => TN.chart.timeScale().fitContent(), { icon: '↺', hint: 'Alt+R' });
      addItem(`Copy price ${fp}`, () => {
        try { const pr = navigator.clipboard.writeText(String(clickPrice)); if (pr && pr.catch) pr.catch(() => {}); showToast(`Harga ${fp} disalin`); } catch (err) {}
      }, { icon: '⧉' });
      addSep();
      addItem('Mulai Bar Replay dari Titik Ini', () => {
        const l = TN.chart.timeScale().coordinateToLogical(x);
        const active = TN.getActiveCandles();
        if (l != null && active.length) {
          const idx = Math.max(0, Math.min(active.length - 1, Math.round(l)));
          TN.cutReplayAtIndex(idx);
        }
      }, { icon: '⏪' });
      addSep();
      addItem(`Tambah Horizontal Line @ ${fp}`, () => {
        D.pushUndo();
        const obj = { id: 'd_' + Date.now().toString(36), symbol: curSym, type: 'hline', points: [{ t: clickUtc, price: clickPrice }], cfg: D.makeDefaultCfg('hline'), visTFs: ALL_TFS.slice() };
        D.drawState.drawings.push(obj);
        D.drawState.selectedId = obj.id;
        D.saveDrawings(); D.syncQuickBar(); D.requestDraw();
      }, { icon: '➕' });
      addItem(`Tambah Price Label @ ${fp}`, () => {
        D.pushUndo();
        const obj = { id: 'd_' + Date.now().toString(36), symbol: curSym, type: 'price_label', points: [{ t: clickUtc, price: clickPrice }], cfg: D.makeDefaultCfg('price_label'), visTFs: ALL_TFS.slice() };
        D.drawState.drawings.push(obj);
        D.drawState.selectedId = obj.id;
        D.saveDrawings(); D.syncQuickBar(); D.requestDraw();
      }, { icon: '🏷️' });
      addSep();
      addItem('Object tree', toggleObjectTree, { icon: '🗂️' });
      addItem('Pengaturan Indikator (MA 1/2/3)...', openIndicatorSettings, { icon: '📐' });
      addItem(D.drawState.hideAll ? 'Tampilkan semua gambar' : 'Sembunyikan semua gambar', () => {
        D.drawState.hideAll = !D.drawState.hideAll;
        if (D.buildLeftRail) D.buildLeftRail();
        D.requestDraw();
      }, { icon: '👁' });
      addItem(D.drawState.lockAll ? 'Buka kunci semua gambar' : 'Kunci semua gambar', () => {
        D.drawState.lockAll = !D.drawState.lockAll;
        if (D.buildLeftRail) D.buildLeftRail();
        D.requestDraw();
      }, { icon: D.drawState.lockAll ? '🔓' : '🔒' });
      const symDrawings = D.drawState.drawings.filter(d => (d.symbol || 'XAUUSD_LOCAL') === curSym);
      if (symDrawings.length > 0) {
        addItem(`Hapus semua gambar pair ini (${symDrawings.length})`, () => {
          D.pushUndo();
          D.drawState.drawings = D.drawState.drawings.filter(d => (d.symbol || 'XAUUSD_LOCAL') !== curSym);
          D.drawState.selectedId = null;
          D.saveDrawings(); D.syncQuickBar(); D.requestDraw();
        }, { icon: '🗑️', danger: true });
      }
      addSep();
      addItem('Simpan chart sebagai PNG', saveChartScreenshot, { icon: '📷' });
      addItem('Layar penuh', toggleFullscreen, { icon: '⛶' });
      addSep();
      addItem('Settings...', openChartSettings, { icon: '⚙️' });
    }

    ctxMenu.style.display = 'flex';
    const mw = 284, mh = ctxMenu.offsetHeight || 320;
    ctxMenu.style.left = Math.min(window.innerWidth - mw - 10, e.clientX) + 'px';
    ctxMenu.style.top  = Math.min(window.innerHeight - mh - 10, e.clientY) + 'px';
  });

  window.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); TN.chart.timeScale().fitContent(); }
  });

  // ==================== OBJECT TREE DRAWER ====================
  function isTreeOpen() { return treeDrawer.style.display === 'flex'; }
  function toggleObjectTree() {
    treeDrawer.style.display = isTreeOpen() ? 'none' : 'flex';
    if (isTreeOpen()) refreshObjectTree();
    D.buildLeftRail();
  }
  document.getElementById('tvTreeCloseBtn').addEventListener('click', toggleObjectTree);
  document.getElementById('tvTreeClearBtn').addEventListener('click', () => {
    const curSym = D.currentSymbol ? D.currentSymbol() : (TN.state.symbol || 'XAUUSD_LOCAL');
    const arr = D.drawState.drawings.filter(d => (d.symbol || 'XAUUSD_LOCAL') === curSym);
    if (!arr.length) return;
    D.pushUndo();
    D.drawState.drawings = D.drawState.drawings.filter(d => (d.symbol || 'XAUUSD_LOCAL') !== curSym);
    D.drawState.selectedId = null;
    D.saveDrawings(); D.syncQuickBar(); D.requestDraw(); refreshObjectTree();
  });

  function refreshIndList() {
    const box = document.getElementById('tvIndList');
    if (!box) return;
    box.innerHTML = '';
    const api = window.TNPine;
    const rows = [];
    if (TN.state && TN.state.showVol) rows.push({ name: 'Volume (histogram)', hidden: false, vol: true });
    if (api && api.getActiveIndicators) api.getActiveIndicators().forEach(x => rows.push({ name: x.name, hidden: x.hidden, uid: x.uid }));
    if (!rows.length) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    const head = document.createElement('div'); head.className = 'tv-ind-head';
    head.textContent = 'INDIKATOR AKTIF (' + rows.length + ')';
    box.appendChild(head);
    rows.forEach(r => {
      const row = document.createElement('div');
      row.className = 'tv-ind-row' + (r.hidden ? ' hidden-ind' : '');
      const nm = document.createElement('span'); nm.className = 'tv-ind-name'; nm.textContent = r.name;
      const acts = document.createElement('span'); acts.className = 'tv-ind-acts';
      const eye = document.createElement('button'); eye.className = 'tv-mini-icon';
      eye.textContent = r.hidden ? '○' : '●'; eye.title = r.hidden ? 'Tampilkan' : 'Sembunyikan';
      eye.addEventListener('click', (e) => {
        e.stopPropagation();
        if (r.vol) { const b = document.getElementById('btnVol'); if (b) b.click(); }
        else if (window.TNPine) window.TNPine.toggleIndicatorByUid(r.uid);
      });
      const del = document.createElement('button'); del.className = 'tv-mini-icon del';
      del.textContent = '✕'; del.title = 'Hapus dari chart';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        if (r.vol) { const b = document.getElementById('btnVol'); if (b) b.click(); }
        else if (window.TNPine) window.TNPine.removeIndicatorByUid(r.uid);
      });
      acts.appendChild(eye); acts.appendChild(del);
      row.appendChild(nm); row.appendChild(acts);
      box.appendChild(row);
    });
  }

  function refreshObjectTree() {
    if (!isTreeOpen()) return;
    refreshIndList();
    treeList.innerHTML = '';
    const curSym = (D.currentSymbol ? D.currentSymbol() : (TN.state.symbol || 'XAUUSD_LOCAL'));
    const arr = D.drawState.drawings.filter(d => (d.symbol || 'XAUUSD_LOCAL') === curSym);
    document.getElementById('tvTreeCount').textContent = `(${arr.length})`;
    const pairEl = document.getElementById('tvTreePair');
    if (pairEl) {
      let pairLbl = curSym;
      try {
        const meta = window.TNBittime && window.TNBittime.getPairMeta ? window.TNBittime.getPairMeta(curSym) : null;
        if (meta && meta.label) pairLbl = meta.label;
      } catch (e) {}
      pairEl.textContent = pairLbl;
    }

    if (!arr.length) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding:20px 10px;text-align:center;color:var(--text-muted);font-size:13.5px;';
      empty.textContent = 'Belum ada objek gambar di chart.';
      treeList.appendChild(empty);
      return;
    }

    for (let i = arr.length - 1; i >= 0; i--) {
      const d = arr[i];
      const meta = D.TOOL_MAP[d.type] || { name: d.type };
      const row = document.createElement('div');
      row.className = 'tv-tree-row' + (d.id === D.drawState.selectedId ? ' active' : '');
      const sub = (d.cfg && d.cfg.text) ? ` · "${d.cfg.text.slice(0, 14)}"` : (d.points[0] ? ` · $${d.points[0].price.toFixed(1)}` : '');

      const left = document.createElement('div');
      left.style.cssText = 'display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      left.innerHTML = `<span style="color:${(d.cfg && d.cfg.color) || '#31c7e8'}">${D.svgWrap(d.type, 14)}</span><span style="overflow:hidden;text-overflow:ellipsis">${meta.name.split(' (')[0]}${sub}</span>`;

      const acts = document.createElement('div');
      acts.className = 'tv-tree-actions';

      const bGear = document.createElement('button');
      bGear.className = 'tv-mini-icon'; bGear.title = 'Pengaturan'; bGear.textContent = '⚙';
      bGear.addEventListener('click', (e) => { e.stopPropagation(); openToolSettings(d); });

      const bVis = document.createElement('button');
      bVis.className = 'tv-mini-icon'; bVis.title = 'Tampilkan/Sembunyikan';
      bVis.innerHTML = (window.TNIcon ? (window.TNIcon('👁') || '') : 'Lihat'); bVis.style.opacity = d.hidden ? '.35' : '1';
      bVis.addEventListener('click', (e) => { e.stopPropagation(); d.hidden = !d.hidden; D.saveDrawings(); D.requestDraw(); });

      const bLock = document.createElement('button');
      bLock.className = 'tv-mini-icon'; bLock.title = 'Kunci/Buka';
      bLock.textContent = d.locked ? '🔒' : '🔓';
      bLock.addEventListener('click', (e) => { e.stopPropagation(); d.locked = !d.locked; D.saveDrawings(); D.syncQuickBar(); D.requestDraw(); });

      const bDel = document.createElement('button');
      bDel.className = 'tv-mini-icon'; bDel.title = 'Hapus'; bDel.textContent = '✕';
      bDel.addEventListener('click', (e) => { e.stopPropagation(); D.deleteDrawingById(d.id); });

      acts.append(bGear, bVis, bLock, bDel);
      row.append(left, acts);
      row.addEventListener('click', () => {
        D.drawState.selectedId = d.id;
        D.syncQuickBar(); D.requestDraw(); refreshObjectTree();
      });
      treeList.appendChild(row);
    }
  }

  window.TNSettings = {
    openToolSettings, openDefaultToolSettings, openIndicatorSettings,
    toggleObjectTree, refreshObjectTree, isTreeOpen,
    _getChartCfg: function () { return chartCfg; },
    _saveChartCfg: function () { try { saveChartCfg(); } catch (e) {} },
    _applyChartCfg: function () { try { applyChartCfg(); } catch (e) {} }
  };
})();
