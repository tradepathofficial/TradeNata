/* ==================== TRADENATA x BITTIME LIVE WEBSOCKET, SYMBOL SEARCH & NON-CUSTODIAL TRADE BRIDGE ====================
 * Real-Time Architecture:
 * - TradingView x LuxAlgo Vela Glassmorphic Symbol Search Modal covering ALL 650+ Bittime Live Pairs
 *   (Gold/Silver, Crypto IDR, Crypto USDT, US Tokenized Stocks, Meme) + Local XAUUSD MT5 2006-2026 Backtest.
 * - Official Bittime Logo badge on every Bittime pair (Modal, Topbar, HUD, & Trade Panel).
 * - Direct Browser WebSocket to wss://ws.bittime.com/market/ws (native Gzip DecompressionStream)
 *   for sub-second Live Candles (kline + ticker tick fusion) & Live Orderbook (depth_step0).
 * - Optional Non-Custodial Live Order Execution via HMAC-SHA256 /api/bittime/proxy (keys live in RAM only).
 * ======================================================================================================================== */
(function () {
  const TN = window.TN;
  if (!TN) return;

  const WS_URL = 'wss://ws.bittime.com/market/ws';
  const TF_TO_BT = {
    M1: '1min', M5: '5min', M15: '15min', M30: '30min', H1: '60min',
    H2: '2h', H4: '4h', H8: '8h', H12: '12h', D1: '1day', W1: '1week'
  };

  const BT_LOGO_HTML = '<img src="/bittime-logo.ico" class="bt-logo-img" alt="Bittime" />';
  const TN_MINI_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M4 6H20L17.5 9.5H13.5L10.5 19H6.8L9.8 9.5H4V6Z" fill="#70F1FF"/></svg>';

  const AVATAR_PALETTE = {
    XAU: 'linear-gradient(135deg,#f59e0b,#b45309)',
    XAUT: 'linear-gradient(135deg,#fbbf24,#d97706)',
    PAXG: 'linear-gradient(135deg,#f59e0b,#92400e)',
    SLVON: 'linear-gradient(135deg,#cbd5e1,#64748b)',
    BTC: 'linear-gradient(135deg,#f97316,#c2410c)',
    ETH: 'linear-gradient(135deg,#6366f1,#4338ca)',
    SOL: 'linear-gradient(135deg,#a855f7,#06b6d4)',
    USDT: 'linear-gradient(135deg,#22c55e,#15803d)',
    USDC: 'linear-gradient(135deg,#3b82f6,#1d4ed8)',
    BNB: 'linear-gradient(135deg,#eab308,#a16207)',
    XRP: 'linear-gradient(135deg,#38bdf8,#0369a1)',
    DOGE: 'linear-gradient(135deg,#facc15,#b45309)',
    ADA: 'linear-gradient(135deg,#2563eb,#1e3a8a)',
    SUI: 'linear-gradient(135deg,#38bdf8,#0284c7)',
    PEPE: 'linear-gradient(135deg,#22c55e,#166534)'
  };

  function getAvatarBg(base) {
    const b = String(base || '').toUpperCase();
    if (AVATAR_PALETTE[b]) return AVATAR_PALETTE[b];
    const hash = b.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
    const grads = [
      'linear-gradient(135deg,#0ea5e9,#1d4ed8)',
      'linear-gradient(135deg,#14b8a6,#0f766e)',
      'linear-gradient(135deg,#8b5cf6,#6d28d9)',
      'linear-gradient(135deg,#ec4899,#be185d)',
      'linear-gradient(135deg,#f97316,#b45309)',
      'linear-gradient(135deg,#06b6d4,#0e7490)'
    ];
    return grads[Math.abs(hash) % grads.length];
  }

  function getDotColor(base) {
    const b = String(base || '').toUpperCase();
    if (b === 'XAU' || b === 'XAUT' || b === 'PAXG') return '#fbbf24';
    if (b === 'BTC') return '#f97316';
    if (b === 'ETH') return '#60a5fa';
    if (b === 'SOL') return '#a855f7';
    if (b === 'USDT') return '#22c55e';
    return '#31c7e8';
  }

  // Initial seed catalog (immediately available before /api/bittime/symbols finishes loading)
  const PAIRS = {
    XAUUSD_LOCAL: {
      id: 'XAUUSD_LOCAL', label: 'XAUUSD', fullName: 'Gold Spot · Data Backtest MT5 (2006–2026)',
      base: 'XAU', quote: 'USD', source: 'local', dot: '#f59e0b',
      cats: ['local', 'gold'], typeTag: 'MT5 20Y', price: 0, changePct: null, volQuote: 1e18,
      watermark: 'IN-HOUSE BACKTEST ENGINE · XAUUSD SPOT (2006–2026)'
    },
    xautidr: {
      id: 'xautidr', label: 'XAUT/IDR', fullName: 'Tether Gold',
      base: 'XAUT', quote: 'IDR', source: 'bittime', dot: '#fbbf24',
      cats: ['gold', 'idr'], typeTag: 'GOLD SPOT', price: 0, changePct: 0, volQuote: 9e12,
      watermark: 'BITTIME LIVE WS · XAUT/IDR (TETHER GOLD)'
    },
    xautusdt: {
      id: 'xautusdt', label: 'XAUT/USDT', fullName: 'Tether Gold',
      base: 'XAUT', quote: 'USDT', source: 'bittime', dot: '#fbbf24',
      cats: ['gold', 'usdt'], typeTag: 'GOLD SPOT', price: 0, changePct: 0, volQuote: 8e12,
      watermark: 'BITTIME LIVE WS · XAUT/USDT (TETHER GOLD)'
    },
    paxgidr: {
      id: 'paxgidr', label: 'PAXG/IDR', fullName: 'PAX Gold',
      base: 'PAXG', quote: 'IDR', source: 'bittime', dot: '#f59e0b',
      cats: ['gold', 'idr'], typeTag: 'GOLD SPOT', price: 0, changePct: 0, volQuote: 7e12,
      watermark: 'BITTIME LIVE WS · PAXG/IDR (PAX GOLD)'
    },
    paxgusdt: {
      id: 'paxgusdt', label: 'PAXG/USDT', fullName: 'PAX Gold',
      base: 'PAXG', quote: 'USDT', source: 'bittime', dot: '#f59e0b',
      cats: ['gold', 'usdt'], typeTag: 'GOLD SPOT', price: 0, changePct: 0, volQuote: 6e12,
      watermark: 'BITTIME LIVE WS · PAXG/USDT (PAX GOLD)'
    },
    btcidr: {
      id: 'btcidr', label: 'BTC/IDR', fullName: 'Bitcoin',
      base: 'BTC', quote: 'IDR', source: 'bittime', dot: '#f97316',
      cats: ['idr'], typeTag: 'SPOT', price: 0, changePct: 0, volQuote: 1.5e13,
      watermark: 'BITTIME LIVE WS · BTC/IDR'
    },
    btcusdt: {
      id: 'btcusdt', label: 'BTC/USDT', fullName: 'Bitcoin',
      base: 'BTC', quote: 'USDT', source: 'bittime', dot: '#f97316',
      cats: ['usdt'], typeTag: 'SPOT', price: 0, changePct: 0, volQuote: 1.4e13,
      watermark: 'BITTIME LIVE WS · BTC/USDT'
    },
    ethidr: {
      id: 'ethidr', label: 'ETH/IDR', fullName: 'Ethereum',
      base: 'ETH', quote: 'IDR', source: 'bittime', dot: '#60a5fa',
      cats: ['idr'], typeTag: 'SPOT', price: 0, changePct: 0, volQuote: 5e12,
      watermark: 'BITTIME LIVE WS · ETH/IDR'
    },
    solidr: {
      id: 'solidr', label: 'SOL/IDR', fullName: 'Solana',
      base: 'SOL', quote: 'IDR', source: 'bittime', dot: '#a855f7',
      cats: ['idr'], typeTag: 'SPOT', price: 0, changePct: 0, volQuote: 4e12,
      watermark: 'BITTIME LIVE WS · SOL/IDR'
    },
    usdtidr: {
      id: 'usdtidr', label: 'USDT/IDR', fullName: 'Tether USDT',
      base: 'USDT', quote: 'IDR', source: 'bittime', dot: '#22c55e',
      cats: ['idr'], typeTag: 'SPOT', price: 0, changePct: 0, volQuote: 3e12,
      watermark: 'BITTIME LIVE WS · USDT/IDR'
    }
  };

  const SIM_ORDERS_KEY = 'tradenata_bittime_sim_orders_v1';
  const FAV_SYMS_KEY = 'tradenata_fav_symbols_v1';

  let favSymbols = new Set(['XAUUSD_LOCAL', 'xautidr', 'btcusdt', 'btcidr']);
  try {
    const sf = JSON.parse(localStorage.getItem(FAV_SYMS_KEY) || 'null');
    if (Array.isArray(sf)) favSymbols = new Set(sf);
  } catch (e) {}

  function saveFavSymbols() {
    try { localStorage.setItem(FAV_SYMS_KEY, JSON.stringify(Array.from(favSymbols))); } catch (e) {}
  }

  const btState = {
    panelOpen: false,
    mode: 'SIM',
    side: 'BUY',
    orderType: 'LIMIT',
    bottomTab: 'orders',
    apiKey: '',
    secretKey: '',
    connected: false,
    lastPrice: 0,
    prevPrice: 0,
    lastTicker: null,
    simOrders: [],
    liveOrders: [],
    balances: [],
    ws: null,
    wsConnected: false,
    wsReconnectTimer: null,
    wsSubs: new Set(),
    fallbackTimer: null,
    tickCount: 0,
    catalogLoaded: false,
    symModalOpen: false,
    symCat: 'all',
    symQuery: '',
    symKbIdx: 0,
    symFiltered: []
  };

  try {
    const saved = JSON.parse(localStorage.getItem(SIM_ORDERS_KEY) || '[]');
    if (Array.isArray(saved)) btState.simOrders = saved;
  } catch (e) {}

  function saveSimOrders() {
    try { localStorage.setItem(SIM_ORDERS_KEY, JSON.stringify(btState.simOrders)); } catch (e) {}
  }

  function getPairMeta(symId) {
    const id = symId || TN.state.symbol;
    if (PAIRS[id]) return PAIRS[id];
    const lower = String(id || '').toLowerCase();
    if (PAIRS[lower]) return PAIRS[lower];
    // Dynamic fallback if deep-linked before catalog finishes
    if (lower && lower !== 'xauusd_local') {
      const isIdr = lower.endsWith('idr');
      const isUsdt = lower.endsWith('usdt');
      const quote = isIdr ? 'IDR' : (isUsdt ? 'USDT' : 'USD');
      const base = (isIdr ? lower.slice(0, -3) : (isUsdt ? lower.slice(0, -4) : lower)).toUpperCase();
      return {
        id: lower, label: `${base}/${quote}`, fullName: base,
        base, quote, source: 'bittime', dot: getDotColor(base),
        cats: [isIdr ? 'idr' : 'usdt'], typeTag: 'SPOT', price: 0, changePct: 0, volQuote: 0,
        watermark: `BITTIME LIVE WS · ${base}/${quote}`
      };
    }
    return PAIRS.XAUUSD_LOCAL;
  }

  function getActiveBittimeSymbol() {
    const m = getPairMeta();
    return m.source === 'bittime' ? m.id : 'xautidr';
  }

  function fmtNum(v, quote) {
    const n = Number(v);
    if (!isFinite(n) || n === 0) return '--';
    if (quote === 'IDR' || Math.abs(n) >= 10000) return Math.round(n).toLocaleString('en-US');
    if (Math.abs(n) >= 100) return n.toFixed(2);
    if (Math.abs(n) >= 1) return n.toFixed(3);
    return n.toFixed(5);
  }

  function fmtQty(v) {
    const n = Number(v);
    if (!isFinite(n)) return '--';
    if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (n >= 1) return n.toFixed(4).replace(/\.?0+$/, '');
    return n.toFixed(6).replace(/\.?0+$/, '');
  }

  function syncChartOrderLines() {
    const curSym = TN.state.symbol;
    const list = btState.mode === 'LIVE' ? btState.liveOrders : btState.simOrders;
    const lines = list
      .filter(o => o.symbol === curSym && isFinite(Number(o.price)) && Number(o.price) > 0)
      .map(o => ({
        price: Number(o.price),
        side: o.side,
        color: o.side === 'SELL' ? '#ef4444' : '#22c55e',
        label: `${o.mode === 'LIVE' ? 'LIVE' : 'SIM'} ${o.side} ${o.qty} @ ${fmtNum(o.price, getPairMeta(curSym).quote)}`
      }));
    if (TN.chart && TN.chart.setOrderLines) TN.chart.setOrderLines(lines);
  }

  // ==================== LOAD FULL BITTIME CATALOG (650+ LIVE PAIRS) ====================
  async function loadBittimeCatalog() {
    try {
      const res = await fetch('/api/bittime/symbols');
      const json = await res.json();
      if (!json || !json.data) return;

      const catMap = {
        Gold: 'gold',
        idr: 'idr',
        usdt: 'usdt',
        STOCKS: 'stocks',
        Meme: 'meme',
        'L1&L2': 'l1l2',
        NEW: 'new'
      };

      for (const [rawCat, list] of Object.entries(json.data)) {
        if (!Array.isArray(list)) continue;
        const normCat = catMap[rawCat] || rawCat.toLowerCase();
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!item || !item.k || !item.n) continue;
          const id = String(item.k).toLowerCase();
          const base = String(item.ca || item.n.split('/')[0] || '').toUpperCase();
          const quote = String(item.qa || item.n.split('/')[1] || 'IDR').toUpperCase();
          const price = parseFloat(item.c) || 0;
          const changePct = (parseFloat(item.r) || 0) * 100;
          const volQuote = parseFloat(item.a) || 0;

          if (!PAIRS[id]) {
            PAIRS[id] = {
              id,
              label: item.n,
              fullName: item.coinFullName || base,
              base,
              quote,
              source: 'bittime',
              dot: getDotColor(base),
              cats: [normCat],
              typeTag: normCat === 'gold' ? 'GOLD' : (normCat === 'stocks' ? 'STOCK' : 'SPOT'),
              price,
              changePct,
              volQuote,
              watermark: `BITTIME LIVE WS · ${item.n}`
            };
          } else {
            if (!PAIRS[id].cats.includes(normCat)) PAIRS[id].cats.push(normCat);
            if (normCat === 'gold') PAIRS[id].typeTag = 'GOLD';
            else if (normCat === 'stocks') PAIRS[id].typeTag = 'STOCK';
            if (item.coinFullName) PAIRS[id].fullName = item.coinFullName;
            if (price > 0) PAIRS[id].price = price;
            PAIRS[id].changePct = changePct;
            if (volQuote > 0) PAIRS[id].volQuote = volQuote;
          }
        }
      }
      btState.catalogLoaded = true;
      if (btState.symModalOpen) renderSymbolList();
    } catch (e) {}
  }

  // ==================== BUILD TRADINGVIEW x VELA SYMBOL SEARCH MODAL ====================
  const symModalBg = document.createElement('div');
  symModalBg.id = 'tvSymBackdrop';
  symModalBg.className = 'tv-sym-backdrop';
  symModalBg.innerHTML = `
    <div class="tv-sym-modal" role="dialog" aria-label="Cari Simbol & Pair">
      <div class="tv-sym-head">
        <div class="tv-sym-title">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#31c7e8" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span>Cari Simbol &amp; Pasar</span>
          <span id="tvSymCountPill" class="tv-sym-count-pill">…</span>
        </div>
        <button id="tvSymCloseBtn" class="rp-close" title="Tutup (ESC)">✕</button>
      </div>

      <div class="tv-sym-search-wrap">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input id="tvSymSearchInput" type="text" autocomplete="off" placeholder="Ketik pair atau nama aset: XAUT, BTC, ETH, SOL, PAXG, NVDA, XAUUSD..." />
        <button id="tvSymClearBtn" class="rp-close" style="display:none;width:22px;height:22px;font-size:13.5px" title="Bersihkan">✕</button>
      </div>

      <div class="tv-sym-cats" id="tvSymCats">
        <button class="tv-sym-cat active" data-cat="all">Semua</button>
        <button class="tv-sym-cat" data-cat="fav">★ Favorit</button>
        <button class="tv-sym-cat" data-cat="gold">Emas &amp; Perak</button>
        <button class="tv-sym-cat" data-cat="idr">${BT_LOGO_HTML} Crypto IDR</button>
        <button class="tv-sym-cat" data-cat="usdt">${BT_LOGO_HTML} Crypto USDT</button>
        <button class="tv-sym-cat" data-cat="stocks">${BT_LOGO_HTML} Stocks (US)</button>
        <button class="tv-sym-cat" data-cat="meme">Meme</button>
        <button class="tv-sym-cat" data-cat="local">Backtest MT5</button>
      </div>

      <div class="tv-sym-thead">
        <span></span>
        <span>Simbol &amp; Aset</span>
        <span class="r">Harga Live</span>
        <span class="r">24J %</span>
        <span class="r">Sumber Data</span>
      </div>

      <div class="tv-sym-list" id="tvSymList"></div>

      <div class="tv-sym-foot">
        <div style="display:inline-flex;align-items:center;gap:10px">
          <span><kbd>↑</kbd> <kbd>↓</kbd> Navigasi</span>
          <span><kbd>Enter</kbd> Pilih Pair</span>
          <span><kbd>ESC</kbd> Tutup</span>
        </div>
        <div style="display:inline-flex;align-items:center;gap:6px">
          ${BT_LOGO_HTML}
          <span>Live feed resmi dari <strong>Bittime</strong> · Backtest 20Y dari <strong>TradeNata MT5</strong></span>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(symModalBg);

  function getFilteredSymbols() {
    const q = btState.symQuery.trim().toLowerCase();
    const cat = btState.symCat;
    const all = Object.values(PAIRS);

    const matched = all.filter(item => {
      if (cat === 'fav' && !favSymbols.has(item.id)) return false;
      else if (cat !== 'all' && cat !== 'fav' && !(item.cats && item.cats.includes(cat))) return false;

      if (!q) return true;
      return (
        item.id.includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.base.toLowerCase().includes(q) ||
        (item.fullName && item.fullName.toLowerCase().includes(q)) ||
        (q === 'bittime' && item.source === 'bittime') ||
        (q === 'gold' && item.cats && item.cats.includes('gold'))
      );
    });

    // Prioritize exact prefix match -> favorites -> XAUUSD/Gold/BTC -> highest volume
    const priorityIds = { XAUUSD_LOCAL: 100, xautidr: 95, xautusdt: 94, paxgidr: 92, btcidr: 90, btcusdt: 89, ethidr: 85, solidr: 82, usdtidr: 80 };
    matched.sort((a, b) => {
      if (q) {
        const aStarts = a.label.toLowerCase().startsWith(q) || a.base.toLowerCase().startsWith(q) ? 1 : 0;
        const bStarts = b.label.toLowerCase().startsWith(q) || b.base.toLowerCase().startsWith(q) ? 1 : 0;
        if (aStarts !== bStarts) return bStarts - aStarts;
      }
      const pa = priorityIds[a.id] || 0;
      const pb = priorityIds[b.id] || 0;
      if (!q && pa !== pb) return pb - pa;
      const fa = favSymbols.has(a.id) ? 1 : 0;
      const fb = favSymbols.has(b.id) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return (b.volQuote || 0) - (a.volQuote || 0);
    });

    return matched.slice(0, 120);
  }

  function renderSymbolList() {
    const listEl = document.getElementById('tvSymList');
    const items = getFilteredSymbols();
    btState.symFiltered = items;
    if (btState.symKbIdx >= items.length) btState.symKbIdx = Math.max(0, items.length - 1);

    const totalAll = Object.keys(PAIRS).length;
    document.getElementById('tvSymCountPill').textContent = `${totalAll} Pair Tersedia`;

    if (!items.length) {
      listEl.innerHTML = `<div style="padding:36px 16px;text-align:center;color:var(--text-muted);font-size:15px">Tidak ada simbol yang cocok dengan "<strong>${btState.symQuery}</strong>".</div>`;
      return;
    }

    listEl.innerHTML = items.map((item, idx) => {
      const isCur = item.id === TN.state.symbol;
      const isFav = favSymbols.has(item.id);
      const isKb = idx === btState.symKbIdx;
      const avatarTxt = item.base.slice(0, 4);
      const chgCls = item.changePct == null ? 'flat' : (item.changePct > 0 ? 'up' : (item.changePct < 0 ? 'down' : 'flat'));
      const chgStr = item.changePct == null
        ? '2006–2026'
        : `${item.changePct >= 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
      const priceStr = item.id === 'XAUUSD_LOCAL'
        ? (TN.state.symbol === 'XAUUSD_LOCAL' && TN.state.rawCandles.length ? fmtNum(TN.state.rawCandles[TN.state.rawCandles.length - 1][4], 'USD') : 'MT5 Data')
        : fmtNum(item.price, item.quote);

      const exPill = item.source === 'bittime'
        ? `<span class="tv-ex-pill bittime">${BT_LOGO_HTML}<span>BITTIME</span></span>`
        : `<span class="tv-ex-pill tradenata">${TN_MINI_SVG}<span>TRADENATA</span></span>`;

      return `
        <div class="tv-sym-row${isCur ? ' current' : ''}${isKb ? ' kb-focus' : ''}" data-sym-id="${item.id}" data-idx="${idx}">
          <button class="tv-sym-star${isFav ? ' on' : ''}" data-star-id="${item.id}" title="${isFav ? 'Hapus Favorit' : 'Tambah Favorit'}">${isFav ? '★' : '☆'}</button>
          <div class="tv-sym-main">
            <div class="tv-sym-avatar" style="background:${getAvatarBg(item.base)}">${avatarTxt}</div>
            <div class="tv-sym-text">
              <div class="tv-sym-pair-line">
                <span class="tv-sym-ticker">${item.label}</span>
                <span class="tv-sym-type">${item.typeTag || 'SPOT'}</span>
              </div>
              <div class="tv-sym-desc">${item.fullName || item.base}</div>
            </div>
          </div>
          <div class="tv-sym-price">${priceStr}</div>
          <div class="tv-sym-chg ${chgCls}">${chgStr}</div>
          <div class="tv-sym-exchange">${exPill}</div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.tv-sym-star').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.starId;
        if (favSymbols.has(id)) favSymbols.delete(id);
        else favSymbols.add(id);
        saveFavSymbols();
        renderSymbolList();
      });
    });

    listEl.querySelectorAll('.tv-sym-row').forEach(row => {
      row.addEventListener('click', () => {
        const id = row.dataset.symId;
        const pickMode = btState.tabPickMode;
        closeSymbolModal();
        if (pickMode) {
          if (window.TNTabs) { window.TNTabs.open(id); return; }
        }
        switchSymbol(id);
      });
    });
  }

  function openSymbolModal() {
    btState.symModalOpen = true;
    btState.symKbIdx = 0;
    symModalBg.classList.add('open');
    const inp = document.getElementById('tvSymSearchInput');
    inp.value = btState.symQuery;
    renderSymbolList();
    setTimeout(() => { inp.focus(); inp.select(); }, 20);
    if (!btState.catalogLoaded) loadBittimeCatalog();
  }

  function closeSymbolModal() {
    btState.symModalOpen = false;
    symModalBg.classList.remove('open');
    if (btState.tabPickMode) btState.tabPickMode = false;
  }

  // Modal events
  document.getElementById('tvSymCloseBtn').addEventListener('click', closeSymbolModal);
  symModalBg.addEventListener('click', (e) => { if (e.target === symModalBg) closeSymbolModal(); });

  const searchInp = document.getElementById('tvSymSearchInput');
  const clearBtn = document.getElementById('tvSymClearBtn');
  searchInp.addEventListener('input', (e) => {
    btState.symQuery = e.target.value;
    btState.symKbIdx = 0;
    clearBtn.style.display = btState.symQuery ? 'inline-flex' : 'none';
    renderSymbolList();
  });
  clearBtn.addEventListener('click', () => {
    btState.symQuery = '';
    searchInp.value = '';
    clearBtn.style.display = 'none';
    searchInp.focus();
    renderSymbolList();
  });

  document.getElementById('tvSymCats').querySelectorAll('.tv-sym-cat').forEach(btn => {
    btn.addEventListener('click', () => {
      btState.symCat = btn.dataset.cat;
      btState.symKbIdx = 0;
      document.getElementById('tvSymCats').querySelectorAll('.tv-sym-cat').forEach(b => b.classList.toggle('active', b === btn));
      renderSymbolList();
    });
  });

  // Global keyboard shortcuts: '/' or 'Ctrl+K' opens Symbol Search; Arrows/Enter/Esc inside modal
  window.addEventListener('keydown', (e) => {
    if (btState.symModalOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeSymbolModal(); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (btState.symFiltered.length) {
          btState.symKbIdx = Math.min(btState.symFiltered.length - 1, btState.symKbIdx + 1);
          renderSymbolList();
          const el = document.querySelector(`.tv-sym-row[data-idx="${btState.symKbIdx}"]`);
          if (el) el.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (btState.symFiltered.length) {
          btState.symKbIdx = Math.max(0, btState.symKbIdx - 1);
          renderSymbolList();
          const el = document.querySelector(`.tv-sym-row[data-idx="${btState.symKbIdx}"]`);
          if (el) el.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const pick = btState.symFiltered[btState.symKbIdx];
        if (pick) {
          const pickModeEnt = btState.tabPickMode;
          closeSymbolModal();
          if (pickModeEnt) {
            if (window.TNTabs) { window.TNTabs.open(pick.id); return; }
          }
          switchSymbol(pick.id);
        }
        return;
      }
      return;
    }

    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSymbolModal();
      return;
    }
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && e.key === '/') {
      e.preventDefault();
      openSymbolModal();
    }
  });

  // ==================== BUILD PANEL & CONNECT MODAL DOM ====================
  const panelEl = document.getElementById('bittimePanel');
  const toggleBtn = document.getElementById('btPanelToggleBtn');
  const symTriggerBtn = document.getElementById('symTriggerBtn');
  const symTriggerName = document.getElementById('symTriggerName');
  const symSrcBadge = document.getElementById('symSrcBadge');
  const hudSrcBadge = document.getElementById('hudSrcBadge');
  const symDot = document.getElementById('symDot');
  const liveBadge = document.getElementById('btLiveBadge');
  const hudSym = document.getElementById('hudSym');

  panelEl.innerHTML = `
    <div class="bt-head">
      <div class="bt-head-title">
        ${BT_LOGO_HTML}
        <span id="btPanelPair">XAUT/IDR</span>
        <span id="btWsBadge" class="bt-badge-relay">WS Connecting</span>
      </div>
      <button id="btClosePanelBtn" class="rp-close" title="Tutup Panel Trade">✕</button>
    </div>

    <div class="bt-scroll">
      <div id="btLocalHint" class="bt-notice" style="margin:8px 12px 0;display:none">
        Chart saat ini di <strong>XAUUSD Backtest (2006–2026)</strong>. Orderbook di bawah menampilkan live <strong>XAUT/IDR</strong> Bittime.
        <button id="btSwitchToXautBtn" class="pill-btn active" style="margin-top:5px;padding:3px 9px;font-size:12px">Pindah Chart ke XAUT/IDR Live</button>
      </div>

      <div class="bt-ticker">
        <div>
          <div class="bt-tk-price" id="btTkLast">--</div>
          <div class="bt-tk-chg up" id="btTkChg">24j --</div>
        </div>
        <div class="bt-tk-meta">
          <span>24H <strong id="btTkHigh" style="color:var(--text-body)">--</strong></span>
          <span>24L <strong id="btTkLow" style="color:var(--text-body)">--</strong></span>
          <span>VOL <strong id="btTkVol" style="color:var(--text-body)">--</strong></span>
        </div>
      </div>

      <div class="bt-sec-head">
        <span>Orderbook Live Bittime</span>
        <span style="font-size:11px;color:var(--cyan-ice)">Klik harga = isi Limit</span>
      </div>
      <div class="bt-ob-cols">
        <span>Harga (<span id="btColQuote">IDR</span>)</span>
        <span>Jumlah (<span id="btColBase">XAUT</span>)</span>
        <span>Akumulasi</span>
      </div>
      <div class="bt-ob-list" id="btAsksList"></div>
      <div class="bt-ob-mid">
        <span id="btMidPrice" style="font-size:15px;font-weight:700;color:var(--text-primary)">--</span>
        <span id="btSpreadTxt" style="font-size:11.5px;color:var(--text-muted)">Spread --</span>
      </div>
      <div class="bt-ob-list" id="btBidsList"></div>

      <div class="bt-ticket">
        <div class="bt-mode-bar">
          <div class="bt-mode-pills">
            <button id="btModeSimBtn" class="bt-mode-btn active-sim" title="Order kertas lokal di chart (aman tanpa dana asli)">SIMULASI</button>
            <button id="btModeLiveBtn" class="bt-mode-btn" title="Relay order real ke akun Bittime via OpenAPI">LIVE BITTIME</button>
          </div>
          <button id="btConnectApiBtn" class="bt-api-btn" title="Hubungkan API Key Bittime (Non-Custodial)">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
            <span id="btApiStatusLbl">API Key</span>
          </button>
        </div>

        <div class="bt-side-tabs">
          <button id="btSideBuy" class="bt-side-btn buy active">BELI (BUY)</button>
          <button id="btSideSell" class="bt-side-btn sell">JUAL (SELL)</button>
        </div>

        <div class="bt-type-row">
          <button id="btTypeLimit" class="bt-type-tab active">Limit Order</button>
          <button id="btTypeMarket" class="bt-type-tab">Market Order</button>
        </div>

        <div class="bt-field" id="btPriceWrap">
          <label>Harga</label>
          <input id="btPriceInput" type="number" step="any" placeholder="0" />
          <span class="unit" id="btPriceUnit">IDR</span>
        </div>

        <div class="bt-field">
          <label>Jumlah</label>
          <input id="btQtyInput" type="number" step="any" placeholder="0.01" value="0.01" />
          <span class="unit" id="btQtyUnit">XAUT</span>
        </div>

        <div class="bt-pct-row">
          <button class="bt-pct-btn" data-pct="0.1">0.01</button>
          <button class="bt-pct-btn" data-pct="0.25">25%</button>
          <button class="bt-pct-btn" data-pct="0.5">50%</button>
          <button class="bt-pct-btn" data-pct="1">100%</button>
        </div>

        <div class="bt-est-row">
          <span>Estimasi Total</span>
          <strong id="btTotalEst">--</strong>
        </div>

        <button id="btSubmitOrderBtn" class="bt-submit buy">Simulasi BELI XAUT</button>
        <div id="btOrderMsg" class="bt-notice">
          Mode <strong>SIMULASI</strong> aktif. TradeNata adalah perantara non-custodial — dana Anda 100% tetap di Bittime.
        </div>
      </div>

      <div class="bt-bottom">
        <div class="bt-btabs">
          <button id="btTabOrders" class="bt-type-tab active">Order Aktif (<span id="btOrdCount">0</span>)</button>
          <button id="btTabBal" class="bt-type-tab">Saldo Bittime</button>
        </div>
        <div id="btBottomContent" style="display:flex;flex-direction:column;gap:5px"></div>
      </div>
    </div>
  `;

  // Connect API Modal
  const modalBg = document.createElement('div');
  modalBg.id = 'btApiModalBg';
  modalBg.className = 'bt-modal-bg';
  modalBg.innerHTML = `
    <div class="bt-modal">
      <div class="bt-modal-head">
        <span style="display:inline-flex;align-items:center;gap:8px">${BT_LOGO_HTML}<span>Hubungkan Akun Bittime (Non-Custodial)</span></span>
        <button id="btApiModalClose" class="rp-close">✕</button>
      </div>
      <div class="bt-modal-body">
        <div class="bt-sec-warn">
          <strong>Keamanan Non-Custodial:</strong> Dana 100% tetap di dompet Bittime Anda.
          TradeNata hanya meneruskan perintah order (HMAC-SHA256) via OpenAPI Bittime.<br/>
          • <strong>JANGAN PERNAH</strong> aktifkan izin <strong>Penarikan / Withdraw</strong> pada API Key!<br/>
          • Aktifkan hanya <strong>Read-Only</strong> &amp; <strong>Spot Trade</strong>.<br/>
          • Kunci hanya disimpan di memori sesi ini (otomatis hilang saat tab ditutup).
        </div>
        <div class="bt-inp-group">
          <label for="btApiKeyInput">Bittime API Key</label>
          <input id="btApiKeyInput" type="text" autocomplete="off" placeholder="Tempel API Key dari Bittime..." />
        </div>
        <div class="bt-inp-group">
          <label for="btSecretKeyInput">Bittime Secret Key</label>
          <input id="btSecretKeyInput" type="password" autocomplete="off" placeholder="Tempel Secret Key dari Bittime..." />
        </div>
        <div id="btApiTestMsg" class="bt-notice" style="display:none"></div>
      </div>
      <div class="bt-modal-foot">
        <button id="btApiDisconnectBtn" class="pill-btn" style="display:none;color:#f87171;border-color:rgba(239,68,68,0.35)">Putuskan Koneksi</button>
        <button id="btApiCancelBtn" class="pill-btn" style="border-color:var(--border-subtle)">Tutup</button>
        <button id="btApiConnectSubmit" class="btn-tradenata">Hubungkan &amp; Verifikasi</button>
      </div>
    </div>
  `;
  document.body.appendChild(modalBg);

  // ==================== UI SYNC HELPERS ====================
  function syncTopbarAndHudBadges(meta) {
    if (symTriggerName) symTriggerName.textContent = meta.label;
    if (hudSym) hudSym.textContent = meta.label;
    if (symDot) {
      symDot.style.background = meta.dot;
      symDot.style.boxShadow = `0 0 8px ${meta.dot}`;
    }
    if (liveBadge) liveBadge.classList.toggle('on', meta.source === 'bittime');

    const badgeHtml = meta.source === 'bittime'
      ? `${BT_LOGO_HTML}<span>BITTIME</span>`
      : `${TN_MINI_SVG}<span>MT5 20Y</span>`;
    const badgeCls = 'sym-src-badge ' + (meta.source === 'bittime' ? 'bittime' : 'local');

    if (symSrcBadge) {
      symSrcBadge.className = badgeCls;
      symSrcBadge.innerHTML = badgeHtml;
    }
    if (hudSrcBadge) {
      hudSrcBadge.className = badgeCls;
      hudSrcBadge.innerHTML = badgeHtml;
    }
  }

  function setNotice(msg, kind = '') {
    const el = document.getElementById('btOrderMsg');
    el.className = 'bt-notice' + (kind ? ' ' + kind : '');
    el.innerHTML = msg;
  }

  function updateWsBadgeUI() {
    const b = document.getElementById('btWsBadge');
    if (!b) return;
    if (btState.wsConnected) {
      b.textContent = 'LIVE WS';
      b.style.color = '#4ade80';
      b.style.borderColor = 'rgba(34,197,94,0.45)';
      b.style.background = 'rgba(34,197,94,0.14)';
    } else {
      b.textContent = 'WS Reconnect';
      b.style.color = '#fbbf24';
      b.style.borderColor = 'rgba(245,158,11,0.4)';
      b.style.background = 'rgba(245,158,11,0.12)';
    }
  }

  function updateOrderTicketUI() {
    const sym = getActiveBittimeSymbol();
    const meta = getPairMeta(sym);
    document.getElementById('btPanelPair').textContent = meta.label;
    document.getElementById('btColQuote').textContent = meta.quote;
    document.getElementById('btColBase').textContent = meta.base;
    document.getElementById('btPriceUnit').textContent = meta.quote;
    document.getElementById('btQtyUnit').textContent = meta.base;

    document.getElementById('btLocalHint').style.display = (TN.state.symbol === 'XAUUSD_LOCAL') ? 'block' : 'none';

    const simBtn = document.getElementById('btModeSimBtn');
    const liveBtn = document.getElementById('btModeLiveBtn');
    simBtn.className = 'bt-mode-btn' + (btState.mode === 'SIM' ? ' active-sim' : '');
    liveBtn.className = 'bt-mode-btn' + (btState.mode === 'LIVE' ? ' active-live' : '');

    const apiBtn = document.getElementById('btConnectApiBtn');
    apiBtn.classList.toggle('connected', btState.connected);
    document.getElementById('btApiStatusLbl').textContent = btState.connected ? 'Terhubung' : 'API Key';

    document.getElementById('btSideBuy').classList.toggle('active', btState.side === 'BUY');
    document.getElementById('btSideSell').classList.toggle('active', btState.side === 'SELL');
    document.getElementById('btTypeLimit').classList.toggle('active', btState.orderType === 'LIMIT');
    document.getElementById('btTypeMarket').classList.toggle('active', btState.orderType === 'MARKET');

    const pWrap = document.getElementById('btPriceWrap');
    const pInp = document.getElementById('btPriceInput');
    if (btState.orderType === 'MARKET') {
      pWrap.style.opacity = '0.55';
      pInp.disabled = true;
      pInp.placeholder = 'Harga Pasar';
    } else {
      pWrap.style.opacity = '1';
      pInp.disabled = false;
      pInp.placeholder = btState.lastPrice ? String(btState.lastPrice) : '0';
    }

    const submitBtn = document.getElementById('btSubmitOrderBtn');
    submitBtn.className = 'bt-submit ' + (btState.side === 'BUY' ? 'buy' : 'sell');
    const prefix = btState.mode === 'LIVE' ? 'Kirim LIVE' : 'Simulasi';
    submitBtn.textContent = `${prefix} ${btState.side === 'BUY' ? 'BELI' : 'JUAL'} ${meta.base}`;

    updateEstimate();
    renderBottomList();
    syncChartOrderLines();
    updateWsBadgeUI();
  }

  function updateEstimate() {
    const meta = getPairMeta(getActiveBittimeSymbol());
    const p = btState.orderType === 'MARKET'
      ? btState.lastPrice
      : (parseFloat(document.getElementById('btPriceInput').value) || btState.lastPrice);
    const q = parseFloat(document.getElementById('btQtyInput').value) || 0;
    const tot = p * q;
    document.getElementById('btTotalEst').textContent = tot > 0 ? `${fmtNum(tot, meta.quote)} ${meta.quote}` : '--';
  }

  function renderOrderbook(asksRaw, bidsRaw, meta) {
    const asks = (asksRaw || []).slice(0, 6);
    const bids = (bidsRaw || []).slice(0, 6);
    if (!asks.length && !bids.length) return;
    const maxAskCum = asks.reduce((m, r) => Math.max(m, parseFloat(r[2]) || parseFloat(r[1]) || 0), 1e-9);
    const maxBidCum = bids.reduce((m, r) => Math.max(m, parseFloat(r[2]) || parseFloat(r[1]) || 0), 1e-9);

    const asksRev = asks.slice().reverse();
    document.getElementById('btAsksList').innerHTML = asksRev.map(r => {
      const p = parseFloat(r[0]), q = parseFloat(r[1]), c = parseFloat(r[2]) || q;
      const w = Math.min(100, Math.max(4, (c / maxAskCum) * 100));
      return `<div class="bt-ob-row ask" data-ob-price="${p}">
        <div class="bt-ob-bar" style="width:${w.toFixed(1)}%"></div>
        <span class="p">${fmtNum(p, meta.quote)}</span>
        <span class="q">${fmtQty(q)}</span>
        <span class="t">${fmtQty(c)}</span>
      </div>`;
    }).join('');

    document.getElementById('btBidsList').innerHTML = bids.map(r => {
      const p = parseFloat(r[0]), q = parseFloat(r[1]), c = parseFloat(r[2]) || q;
      const w = Math.min(100, Math.max(4, (c / maxBidCum) * 100));
      return `<div class="bt-ob-row bid" data-ob-price="${p}">
        <div class="bt-ob-bar" style="width:${w.toFixed(1)}%"></div>
        <span class="p">${fmtNum(p, meta.quote)}</span>
        <span class="q">${fmtQty(q)}</span>
        <span class="t">${fmtQty(c)}</span>
      </div>`;
    }).join('');

    if (asks.length && bids.length) {
      const bestAsk = parseFloat(asks[0][0]);
      const bestBid = parseFloat(bids[0][0]);
      const sp = bestAsk - bestBid;
      const spPct = bestBid > 0 ? (sp / bestBid) * 100 : 0;
      document.getElementById('btSpreadTxt').textContent = `Spread ${spPct.toFixed(2)}%`;
    }

    panelEl.querySelectorAll('[data-ob-price]').forEach(row => {
      row.addEventListener('click', () => {
        btState.orderType = 'LIMIT';
        document.getElementById('btPriceInput').value = row.dataset.obPrice;
        updateOrderTicketUI();
      });
    });
  }

  function renderTicker(tk, meta) {
    if (!tk) return;
    const lastP = parseFloat(tk.close != null ? tk.close : tk.c) || 0;
    if (lastP <= 0) return;

    const prev = btState.lastPrice;
    const hadPrice = prev > 0;
    btState.prevPrice = prev;
    btState.lastPrice = lastP;
    btState.lastTicker = tk;

    if (PAIRS[meta.id]) {
      PAIRS[meta.id].price = lastP;
      if (tk.rose != null || tk.r != null) PAIRS[meta.id].changePct = (parseFloat(tk.rose != null ? tk.rose : tk.r) || 0) * 100;
    }

    const pInp = document.getElementById('btPriceInput');
    const curInpVal = parseFloat(pInp.value);
    if (!hadPrice || !pInp.value || !isFinite(curInpVal) || curInpVal <= 0 || curInpVal > lastP * 3 || curInpVal < lastP / 3) {
      pInp.value = String(lastP);
    }

    const pct = (parseFloat(tk.rose != null ? tk.rose : tk.r) || 0) * 100;
    const highP = tk.high != null ? tk.high : tk.h;
    const lowP = tk.low != null ? tk.low : tk.l;
    const vol = tk.vol != null ? tk.vol : tk.v;

    const tkEl = document.getElementById('btTkLast');
    tkEl.textContent = fmtNum(lastP, meta.quote);
    if (hadPrice && lastP !== prev) {
      tkEl.style.color = lastP > prev ? '#4ade80' : '#f87171';
      setTimeout(() => { tkEl.style.color = ''; }, 420);
    }

    const chgEl = document.getElementById('btTkChg');
    chgEl.className = 'bt-tk-chg ' + (pct >= 0 ? 'up' : 'down');
    chgEl.textContent = `24j ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
    document.getElementById('btTkHigh').textContent = fmtNum(highP, meta.quote);
    document.getElementById('btTkLow').textContent = fmtNum(lowP, meta.quote);
    document.getElementById('btTkVol').textContent = fmtQty(vol);

    const midEl = document.getElementById('btMidPrice');
    midEl.textContent = fmtNum(lastP, meta.quote);
    midEl.style.color = lastP >= prev ? '#4ade80' : '#f87171';
    updateEstimate();
  }

  function renderBottomList() {
    const wrap = document.getElementById('btBottomContent');
    const curSym = getActiveBittimeSymbol();
    const orders = btState.mode === 'LIVE'
      ? btState.liveOrders
      : btState.simOrders.filter(o => o.symbol === curSym || TN.state.symbol === o.symbol);
    document.getElementById('btOrdCount').textContent = String(orders.length);

    document.getElementById('btTabOrders').classList.toggle('active', btState.bottomTab === 'orders');
    document.getElementById('btTabBal').classList.toggle('active', btState.bottomTab === 'balances');

    if (btState.bottomTab === 'orders') {
      if (!orders.length) {
        wrap.innerHTML = `<div style="font-size:12.5px;color:var(--text-dim);padding:6px 2px">Belum ada order ${btState.mode === 'LIVE' ? 'live' : 'simulasi'} aktif.</div>`;
        return;
      }
      wrap.innerHTML = orders.map(o => {
        const isBuy = o.side === 'BUY';
        const pm = getPairMeta(o.symbol);
        return `
          <div class="bt-order-item">
            <div>
              <div>
                <span style="color:${isBuy ? '#4ade80' : '#f87171'};font-weight:700">${o.side}</span>
                <span style="color:var(--text-primary);font-weight:600">${pm.label}</span>
                <span style="color:var(--text-dim)">${o.type}</span>
              </div>
              <div style="color:var(--text-muted);margin-top:2px">
                ${fmtQty(o.qty)} ${pm.base} @ ${fmtNum(o.price, pm.quote)}
              </div>
            </div>
            <button class="bt-cancel-btn" data-cancel-id="${o.id}" data-cancel-mode="${o.mode || 'SIM'}" data-cancel-sym="${o.symbol}">Batal</button>
          </div>
        `;
      }).join('');

      wrap.querySelectorAll('[data-cancel-id]').forEach(btn => {
        btn.addEventListener('click', () => cancelOrder(btn.dataset.cancelId, btn.dataset.cancelMode, btn.dataset.cancelSym));
      });
    } else {
      if (!btState.connected) {
        wrap.innerHTML = `<div style="font-size:12.5px;color:var(--text-dim);padding:6px 2px">Hubungkan <strong>API Key Bittime</strong> untuk melihat saldo spot real akun Anda.</div>`;
        return;
      }
      if (!btState.balances.length) {
        wrap.innerHTML = `<div style="font-size:12.5px;color:var(--text-dim);padding:6px 2px">Tidak ada saldo aktif ditemukan di akun Spot Bittime.</div>`;
        return;
      }
      wrap.innerHTML = btState.balances.slice(0, 12).map(b => `
        <div class="bt-order-item">
          <span style="font-weight:700;color:var(--text-primary)">${b.asset}</span>
          <span style="color:var(--text-body)">${fmtQty(b.free)} <span style="color:var(--text-dim)">(lock: ${fmtQty(b.locked)})</span></span>
        </div>
      `).join('');
    }
  }

  // ==================== REAL-TIME CANDLE FUSION ENGINE ====================
  function applyLiveBarToChart(barRow) {
    if (!barRow || TN.replay.active || TN.state.loading || !TN.state.rawCandles.length) return;
    const raw = TN.state.rawCandles;
    const last = raw[raw.length - 1];
    const shiftSec = TN.state.tzHours * 3600;
    const t = barRow[0] + shiftSec;

    if (barRow[0] < last[0]) return;

    const prevLen = raw.length;
    const isNewBar = barRow[0] > last[0];
    if (isNewBar) {
      raw.push(barRow);
      TN.state.totalInFile = raw.length;
      TN.state.maxFileTime = barRow[0];
    } else {
      raw[raw.length - 1] = barRow;
    }

    if (TN.syncLiveBarMap) TN.syncLiveBarMap(barRow, t, raw.length - 1);
    TN.candleSeries.update({ time: t, open: barRow[1], high: barRow[2], low: barRow[3], close: barRow[4] });
    if (TN.state.showVol) {
      TN.volumeSeries.update({
        time: t,
        value: barRow[5],
        color: barRow[4] >= barRow[1] ? 'rgba(34,197,94,0.28)' : 'rgba(239,68,68,0.28)'
      });
    }

    if (isNewBar) {
      const lr = TN.chart.timeScale().getVisibleLogicalRange();
      if (lr && lr.to >= prevLen - 2) {
        TN.chart.timeScale().setVisibleLogicalRange({ from: lr.from + 1, to: lr.to + 1 });
      }
    }

    if (TN.updateHUD) TN.updateHUD(barRow, t);
    if (TN.updateStatusBar) TN.updateStatusBar();
    if (window.TNPine) {
      if (window.TNPine.recomputeLive) window.TNPine.recomputeLive();
      else if (window.TNPine.recompute) window.TNPine.recompute();
    }
    if (window.TNDraw && window.TNDraw.requestDraw) window.TNDraw.requestDraw();
  }

  function applyLivePriceTick(price, tsMs) {
    if (!isFinite(price) || price <= 0 || TN.replay.active || TN.state.loading || !TN.state.rawCandles.length) return;
    const raw = TN.state.rawCandles;
    const last = raw[raw.length - 1];
    const tfSec = TN.TF_SECONDS[TN.state.tf] || 900;
    const nowSec = tsMs ? Math.floor(tsMs / 1000) : Math.floor(Date.now() / 1000);
    const bucketSec = Math.floor(nowSec / tfSec) * tfSec;

    if (bucketSec > last[0]) {
      const openP = last[4];
      applyLiveBarToChart([bucketSec, openP, Math.max(openP, price), Math.min(openP, price), price, 0]);
    } else {
      applyLiveBarToChart([last[0], last[1], Math.max(last[2], price), Math.min(last[3], price), price, last[5]]);
    }
  }

  // ==================== DIRECT BROWSER WEBSOCKET (wss://ws.bittime.com/market/ws) ====================
  async function decodeWsPayload(data) {
    if (typeof data === 'string') return data;
    if (data instanceof Blob) {
      if (typeof DecompressionStream !== 'undefined') {
        try {
          return await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).text();
        } catch (e) { return await data.text(); }
      }
      return await data.text();
    }
    if (data instanceof ArrayBuffer) {
      if (typeof DecompressionStream !== 'undefined') {
        try {
          return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
        } catch (e) {}
      }
      return new TextDecoder('utf-8').decode(data);
    }
    return '';
  }

  function wsSend(obj) {
    if (btState.ws && btState.ws.readyState === WebSocket.OPEN) {
      try { btState.ws.send(JSON.stringify(obj)); } catch (e) {}
    }
  }

  function getDesiredWsChannels() {
    const chs = new Set();
    const chartMeta = getPairMeta();
    const activeSym = getActiveBittimeSymbol();
    if (chartMeta.source !== 'bittime' && !btState.panelOpen) return chs;

    chs.add(`market_${activeSym}_ticker`);
    if (chartMeta.source === 'bittime') {
      const iv = TF_TO_BT[TN.state.tf] || '15min';
      chs.add(`market_${activeSym}_kline_${iv}`);
    }
    if (btState.panelOpen) {
      chs.add(`market_${activeSym}_depth_step0`);
    }
    return chs;
  }

  function syncWsSubscriptions() {
    const desired = getDesiredWsChannels();
    if (desired.size === 0) { closeWs(); return; }
    if (!btState.ws || btState.ws.readyState === WebSocket.CLOSED || btState.ws.readyState === WebSocket.CLOSING) {
      connectWs();
      return;
    }
    if (btState.ws.readyState !== WebSocket.OPEN) return;

    const sym = getActiveBittimeSymbol();
    for (const ch of Array.from(btState.wsSubs)) {
      if (!desired.has(ch)) {
        wsSend({ event: 'unsub', params: { channel: ch, cb_id: sym } });
        btState.wsSubs.delete(ch);
      }
    }
    for (const ch of desired) {
      if (!btState.wsSubs.has(ch)) {
        wsSend({ event: 'sub', params: { channel: ch, cb_id: sym } });
        btState.wsSubs.add(ch);
      }
    }
  }

  function closeWs() {
    if (btState.wsReconnectTimer) { clearTimeout(btState.wsReconnectTimer); btState.wsReconnectTimer = null; }
    btState.wsSubs.clear();
    btState.wsConnected = false;
    if (btState.ws) {
      try { btState.ws.onclose = null; btState.ws.close(); } catch (e) {}
      btState.ws = null;
    }
    updateWsBadgeUI();
  }

  function connectWs() {
    if (btState.wsReconnectTimer) { clearTimeout(btState.wsReconnectTimer); btState.wsReconnectTimer = null; }
    if (btState.ws && (btState.ws.readyState === WebSocket.OPEN || btState.ws.readyState === WebSocket.CONNECTING)) return;
    try {
      const ws = new WebSocket(WS_URL);
      ws.binaryType = 'blob';
      btState.ws = ws;

      ws.onopen = () => {
        btState.wsConnected = true;
        btState.wsSubs.clear();
        updateWsBadgeUI();
        syncWsSubscriptions();
      };

      ws.onmessage = async (ev) => {
        const txt = await decodeWsPayload(ev.data);
        if (!txt) return;
        let msg;
        try { msg = JSON.parse(txt); } catch (e) { return; }

        if (msg.ping != null) { wsSend({ pong: msg.ping }); return; }
        if (!msg.channel || !msg.tick) return;

        const ch = msg.channel;
        const activeSym = getActiveBittimeSymbol();
        if (!ch.startsWith(`market_${activeSym}_`)) return;
        const meta = getPairMeta(activeSym);

        if (ch.endsWith('_ticker')) {
          btState.tickCount++;
          renderTicker(msg.tick, meta);
          if (TN.state.symbol === activeSym && msg.tick.close != null) {
            applyLivePriceTick(parseFloat(msg.tick.close), msg.ts);
          }
        } else if (ch.includes('_kline_')) {
          if (TN.state.symbol !== activeSym) return;
          const tk = msg.tick;
          const t = Number(tk.id || tk.idx || 0);
          const o = parseFloat(tk.open), h = parseFloat(tk.high), l = parseFloat(tk.low), c = parseFloat(tk.close), v = parseFloat(tk.vol || 0);
          if (t > 0 && isFinite(o) && isFinite(c)) {
            applyLiveBarToChart([t, o, Math.max(h, l, o, c), Math.min(h, l, o, c), c, isFinite(v) ? v : 0]);
          }
        } else if (ch.endsWith('_depth_step0')) {
          if (!btState.panelOpen) return;
          renderOrderbook(msg.tick.asks || msg.tick.a || [], msg.tick.buys || msg.tick.bids || msg.tick.b || [], meta);
        }
      };

      ws.onerror = () => { btState.wsConnected = false; updateWsBadgeUI(); };
      ws.onclose = () => {
        btState.wsConnected = false;
        btState.ws = null;
        btState.wsSubs.clear();
        updateWsBadgeUI();
        if (getDesiredWsChannels().size > 0) {
          btState.wsReconnectTimer = setTimeout(connectWs, 2000);
        }
      };
    } catch (e) { btState.wsConnected = false; updateWsBadgeUI(); }
  }

  async function fetchDepthSnapshot() {
    if (!btState.panelOpen) return;
    const sym = getActiveBittimeSymbol();
    const meta = getPairMeta(sym);
    try {
      const res = await fetch(`/api/bittime/depth?symbol=${encodeURIComponent(sym)}`);
      const data = await res.json();
      if (data.error) return;
      if (data.ticker) renderTicker(data.ticker, meta);
      renderOrderbook(data.asks, data.bids, meta);
    } catch (e) {}
  }

  async function fallbackCandleSync() {
    const meta = getPairMeta();
    if (meta.source !== 'bittime' || TN.replay.active || TN.state.loading) return;
    try {
      const sym = meta.id;
      const tf = TN.state.tf;
      const res = await fetch(`/api/bittime/candles?symbol=${encodeURIComponent(sym)}&tf=${encodeURIComponent(tf)}&limit=5`);
      const data = await res.json();
      if (data.error || TN.state.symbol !== sym || TN.state.tf !== tf || TN.replay.active) return;
      const fresh = data.candles || [];
      for (let i = 0; i < fresh.length; i++) applyLiveBarToChart(fresh[i]);
    } catch (e) {}
  }

  function startLiveFeed() {
    if (btState.fallbackTimer) { clearInterval(btState.fallbackTimer); btState.fallbackTimer = null; }
    syncWsSubscriptions();
    if (btState.panelOpen) fetchDepthSnapshot();
    const meta = getPairMeta();
    if (meta.source === 'bittime') {
      btState.fallbackTimer = setInterval(fallbackCandleSync, 15000);
    }
  }

  // ==================== BITTIME SIGNED OPENAPI RELAY ====================
  async function callBittimeProxy(method, path, params = {}) {
    const res = await fetch('/api/bittime/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: btState.apiKey, secretKey: btState.secretKey, method, path, params })
    });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch (e) { json = { raw: text }; }
    if (!res.ok) throw new Error(json.msg || json.error || json.message || `HTTP ${res.status}`);
    return json;
  }

  async function refreshLiveAccountAndOrders() {
    if (!btState.connected) return;
    try {
      const acc = await callBittimeProxy('GET', '/api/v1/account', {});
      const rawBals = acc.balances || (acc.data && acc.data.balances) || [];
      btState.balances = rawBals
        .map(b => ({ asset: b.asset || b.coin, free: parseFloat(b.free || b.available || 0), locked: parseFloat(b.locked || b.freeze || 0) }))
        .filter(b => (b.free + b.locked) > 0)
        .sort((a, b) => (b.free + b.locked) - (a.free + a.locked));
    } catch (e) {}

    try {
      const sym = getActiveBittimeSymbol().toUpperCase();
      const ords = await callBittimeProxy('GET', '/api/v1/openOrders', { symbol: sym });
      const arr = Array.isArray(ords) ? ords : (ords.data || []);
      btState.liveOrders = arr.map(o => ({
        id: String(o.orderId || o.id),
        symbol: String(o.symbol || sym).toLowerCase(),
        side: String(o.side || 'BUY').toUpperCase(),
        type: String(o.type || 'LIMIT').toUpperCase(),
        price: parseFloat(o.price || 0),
        qty: parseFloat(o.origQty || o.quantity || 0),
        mode: 'LIVE'
      }));
    } catch (e) {}
    renderBottomList();
    syncChartOrderLines();
  }

  async function submitOrder() {
    const sym = getActiveBittimeSymbol();
    const meta = getPairMeta(sym);
    const qty = parseFloat(document.getElementById('btQtyInput').value);
    const price = btState.orderType === 'MARKET'
      ? btState.lastPrice
      : parseFloat(document.getElementById('btPriceInput').value);

    if (!isFinite(qty) || qty <= 0) { setNotice('Masukkan jumlah (qty) yang valid terlebih dahulu.', 'err'); return; }
    if (btState.orderType === 'LIMIT' && (!isFinite(price) || price <= 0)) {
      setNotice('Masukkan harga Limit yang valid (atau klik baris Orderbook).', 'err');
      return;
    }

    if (btState.mode === 'SIM') {
      const execPrice = price || btState.lastPrice || (TN.state.rawCandles.length ? TN.state.rawCandles[TN.state.rawCandles.length - 1][4] : 0);
      const ord = {
        id: 'SIM-' + Date.now(),
        symbol: TN.state.symbol === 'XAUUSD_LOCAL' ? sym : TN.state.symbol,
        side: btState.side,
        type: btState.orderType,
        price: execPrice,
        qty,
        mode: 'SIM',
        ts: Date.now()
      };
      btState.simOrders.unshift(ord);
      saveSimOrders();
      setNotice(`Order <strong>SIMULASI ${ord.side}</strong> ${fmtQty(qty)} ${meta.base} @ <strong>${fmtNum(execPrice, meta.quote)}</strong> tercatat &amp; ditampilkan di chart.`, 'ok');
      renderBottomList();
      syncChartOrderLines();
      return;
    }

    if (!btState.connected) {
      setNotice('Hubungkan <strong>API Key Bittime</strong> terlebih dahulu untuk mode LIVE.', 'err');
      openApiModal();
      return;
    }

    const ok = window.confirm(
      `KONFIRMASI ORDER REAL BITTIME\n\n` +
      `Pair: ${meta.label}\nArah: ${btState.side} (${btState.orderType})\nJumlah: ${qty} ${meta.base}\n` +
      (btState.orderType === 'LIMIT' ? `Harga: ${fmtNum(price, meta.quote)} ${meta.quote}\n` : `Harga: Market Price\n`) +
      `\nOrder akan diteruskan langsung ke akun Bittime Anda. Lanjutkan?`
    );
    if (!ok) return;

    setNotice('Meneruskan order ke Bittime OpenAPI...', '');
    try {
      const params = { symbol: sym.toUpperCase(), side: btState.side, type: btState.orderType, quantity: String(qty) };
      if (btState.orderType === 'LIMIT') { params.price = String(price); params.timeInForce = 'GTC'; }
      const res = await callBittimeProxy('POST', '/api/v1/order', params);
      setNotice(`Order <strong>LIVE ${btState.side}</strong> diterima Bittime (ID: ${res.orderId || 'OK'}).`, 'ok');
      await refreshLiveAccountAndOrders();
    } catch (err) {
      setNotice(`Gagal kirim ke Bittime: ${err.message}`, 'err');
    }
  }

  async function cancelOrder(id, mode, sym) {
    if (mode === 'LIVE') {
      try {
        await callBittimeProxy('DELETE', '/api/v1/order', { symbol: sym.toUpperCase(), orderId: id });
        setNotice(`Order Live #${id} dibatalkan di Bittime.`, 'ok');
        await refreshLiveAccountAndOrders();
      } catch (err) { setNotice(`Gagal batal order: ${err.message}`, 'err'); }
    } else {
      btState.simOrders = btState.simOrders.filter(o => o.id !== id);
      saveSimOrders();
      renderBottomList();
      syncChartOrderLines();
    }
  }

  // ==================== SYMBOL & TF SWITCHING ====================
  async function switchSymbol(symId) {
    const meta = getPairMeta(symId);
    if (TN.replay.dockOpen && TN.exitReplay) TN.exitReplay();

    TN.state.symbol = meta.id;
    syncTopbarAndHudBadges(meta);
    if (window.TNDraw && window.TNDraw.onSymbolChange) window.TNDraw.onSymbolChange();
    if (TN.chart && TN.chart.applyOptions) {
      TN.chart.applyOptions({ watermarkSub: meta.watermark });
    }

    const dateCap = document.getElementById('dateJumpCapsule');
    if (dateCap) dateCap.style.display = meta.source === 'bittime' ? 'none' : 'inline-flex';

    btState.lastPrice = 0;
    document.getElementById('btPriceInput').value = '';

    const targetTf = (meta.source === 'bittime' && !TF_TO_BT[TN.state.tf]) ? 'M15' : TN.state.tf;
    await TN.loadCandles({ tf: targetTf, dir: 'desc' });

    if (TN.state.rawCandles.length) {
      const lastC = TN.state.rawCandles[TN.state.rawCandles.length - 1][4];
      btState.lastPrice = lastC;
      document.getElementById('btPriceInput').value = String(lastC);
    }

    updateOrderTicketUI();
    startLiveFeed();
    if (btState.connected) refreshLiveAccountAndOrders();
  }

  function onTimeframeChange() { syncWsSubscriptions(); }

  function setPanelOpen(open) {
    btState.panelOpen = Boolean(open);
    panelEl.classList.toggle('open', btState.panelOpen);
    toggleBtn.classList.toggle('active', btState.panelOpen);
    updateOrderTicketUI();
    startLiveFeed();
  }

  // ==================== API MODAL HANDLERS ====================
  function openApiModal() {
    document.getElementById('btApiKeyInput').value = btState.apiKey;
    document.getElementById('btSecretKeyInput').value = btState.secretKey;
    document.getElementById('btApiDisconnectBtn').style.display = btState.connected ? 'inline-flex' : 'none';
    document.getElementById('btApiTestMsg').style.display = 'none';
    modalBg.classList.add('open');
  }
  function closeApiModal() { modalBg.classList.remove('open'); }

  document.getElementById('btApiModalClose').addEventListener('click', closeApiModal);
  document.getElementById('btApiCancelBtn').addEventListener('click', closeApiModal);
  modalBg.addEventListener('click', (e) => { if (e.target === modalBg) closeApiModal(); });

  document.getElementById('btApiDisconnectBtn').addEventListener('click', () => {
    btState.apiKey = ''; btState.secretKey = ''; btState.connected = false;
    btState.mode = 'SIM'; btState.balances = []; btState.liveOrders = [];
    closeApiModal();
    updateOrderTicketUI();
    setNotice('Koneksi API Bittime diputuskan. Kembali ke mode <strong>SIMULASI</strong>.', '');
  });

  document.getElementById('btApiConnectSubmit').addEventListener('click', async () => {
    const k = document.getElementById('btApiKeyInput').value.trim();
    const s = document.getElementById('btSecretKeyInput').value.trim();
    const msgEl = document.getElementById('btApiTestMsg');
    if (!k || !s) {
      msgEl.style.display = 'block'; msgEl.className = 'bt-notice err';
      msgEl.textContent = 'Harap isi API Key dan Secret Key Bittime Anda.';
      return;
    }
    msgEl.style.display = 'block'; msgEl.className = 'bt-notice';
    msgEl.textContent = 'Memverifikasi tanda tangan HMAC-SHA256 ke Bittime OpenAPI...';

    btState.apiKey = k; btState.secretKey = s;
    try {
      await callBittimeProxy('GET', '/api/v1/account', {});
      btState.connected = true; btState.mode = 'LIVE';
      msgEl.className = 'bt-notice ok';
      msgEl.textContent = 'Berhasil terhubung ke akun Bittime! Memuat saldo & open orders...';
      await refreshLiveAccountAndOrders();
      setTimeout(() => {
        closeApiModal();
        updateOrderTicketUI();
        setNotice('Terhubung ke <strong>Bittime OpenAPI (Non-Custodial)</strong>. Anda sekarang berada di mode <strong>LIVE BITTIME</strong>.', 'ok');
      }, 650);
    } catch (err) {
      btState.apiKey = ''; btState.secretKey = ''; btState.connected = false;
      msgEl.className = 'bt-notice err';
      msgEl.textContent = 'Verifikasi ditolak Bittime: ' + err.message;
    }
  });

  // ==================== WIRE EVENTS ====================
  symTriggerBtn.addEventListener('click', openSymbolModal);
  toggleBtn.addEventListener('click', () => setPanelOpen(!btState.panelOpen));
  document.getElementById('btClosePanelBtn').addEventListener('click', () => setPanelOpen(false));
  document.getElementById('btSwitchToXautBtn').addEventListener('click', () => switchSymbol('xautidr'));

  document.getElementById('btModeSimBtn').addEventListener('click', () => {
    btState.mode = 'SIM'; updateOrderTicketUI();
    setNotice('Mode <strong>SIMULASI</strong> aktif (aman tanpa mengirim dana real).', '');
  });
  document.getElementById('btModeLiveBtn').addEventListener('click', () => {
    if (!btState.connected) { openApiModal(); return; }
    btState.mode = 'LIVE'; updateOrderTicketUI();
    setNotice('Mode <strong>LIVE BITTIME</strong> aktif — order akan langsung dikirim ke Bittime.', 'ok');
  });
  document.getElementById('btConnectApiBtn').addEventListener('click', openApiModal);

  document.getElementById('btSideBuy').addEventListener('click', () => { btState.side = 'BUY'; updateOrderTicketUI(); });
  document.getElementById('btSideSell').addEventListener('click', () => { btState.side = 'SELL'; updateOrderTicketUI(); });
  document.getElementById('btTypeLimit').addEventListener('click', () => { btState.orderType = 'LIMIT'; updateOrderTicketUI(); });
  document.getElementById('btTypeMarket').addEventListener('click', () => { btState.orderType = 'MARKET'; updateOrderTicketUI(); });
  document.getElementById('btPriceInput').addEventListener('input', updateEstimate);
  document.getElementById('btQtyInput').addEventListener('input', updateEstimate);
  document.getElementById('btSubmitOrderBtn').addEventListener('click', submitOrder);

  document.getElementById('btTabOrders').addEventListener('click', () => { btState.bottomTab = 'orders'; renderBottomList(); });
  document.getElementById('btTabBal').addEventListener('click', () => { btState.bottomTab = 'balances'; renderBottomList(); });

  panelEl.querySelectorAll('.bt-pct-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const pct = parseFloat(btn.dataset.pct);
      const meta = getPairMeta(getActiveBittimeSymbol());
      if (btState.connected && btState.balances.length) {
        const asset = btState.side === 'BUY' ? meta.quote : meta.base;
        const bal = btState.balances.find(b => b.asset === asset);
        if (bal && bal.free > 0) {
          const p = parseFloat(document.getElementById('btPriceInput').value) || btState.lastPrice || 1;
          const q = btState.side === 'BUY' ? (bal.free * pct) / p : (bal.free * pct);
          document.getElementById('btQtyInput').value = q.toFixed(6).replace(/\.?0+$/, '');
          updateEstimate();
          return;
        }
      }
      const fallback = pct <= 0.1 ? 0.01 : pct <= 0.25 ? 0.05 : pct <= 0.5 ? 0.1 : 0.25;
      document.getElementById('btQtyInput').value = String(fallback);
      updateEstimate();
    });
  });

  window.TNBittime = {
    PAIRS, btState, getPairMeta, switchSymbol, setPanelOpen, syncChartOrderLines, onTimeframeChange, openSymbolModal
  };

  // Preload full Bittime 650+ catalog in background
  loadBittimeCatalog();
  syncTopbarAndHudBadges(getPairMeta());

  // Support URL deep-link like ?symbol=btcusdt&trade=1
  const urlP = new URLSearchParams(window.location.search);
  const initSym = urlP.get('symbol');
  if (initSym && initSym.toLowerCase() !== 'xauusd_local') {
    switchSymbol(initSym.toLowerCase());
  }
  if (urlP.get('trade') === '1') {
    setPanelOpen(true);
  }
})();
