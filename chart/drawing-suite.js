/* ==================== TRADENATA TRADINGVIEW PRO 46-TOOL VECTOR ENGINE ==================== */
(function () {
  const TN = window.TN;
  if (!TN) return;

  const STORAGE_KEY = 'tradenata_xauusd_drawings_v2';
  const FAV_KEY     = 'tradenata_xauusd_fav_tools_v1';
  const TPL_KEY     = 'tradenata_xauusd_tool_templates_v1';
  const DEF_CFG_KEY = 'tradenata_xauusd_tool_defaults_v1';

  const ICONS = {
    cursor: '<path d="M4 4l7.07 17 2.51-7.39L21 11.07z"/>',
    arrow_cursor: '<path d="M5 3l14 9-6 1.5L9.5 19z"/>',
    dot_cursor: '<circle cx="12" cy="12" r="3.5" fill="currentColor"/><line x1="12" y1="3" x2="12" y2="7"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="3" y1="12" x2="7" y2="12"/><line x1="17" y1="12" x2="21" y2="12"/>',
    eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    trendline: '<line x1="5" y1="19" x2="19" y2="5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>',
    ray: '<line x1="4" y1="20" x2="21" y2="3"/><circle cx="5" cy="19" r="2.2"/><polyline points="15 3 21 3 21 9"/>',
    infoline: '<line x1="4" y1="19" x2="19" y2="6"/><rect x="11" y="13" width="10" height="7" rx="1.5"/><line x1="14" y1="16.5" x2="18" y2="16.5"/>',
    extended: '<line x1="2" y1="22" x2="22" y2="2"/><circle cx="8" cy="16" r="1.8"/><circle cx="16" cy="8" r="1.8"/>',
    trendangle: '<line x1="4" y1="19" x2="19" y2="6"/><line x1="4" y1="19" x2="20" y2="19" stroke-dasharray="2 2"/><path d="M12 19a8 8 0 0 0-2.5-5.8"/>',
    hline: '<line x1="2" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="2.2"/>',
    hray: '<line x1="5" y1="12" x2="22" y2="12"/><circle cx="5" cy="12" r="2.3"/>',
    vline: '<line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="2.2"/>',
    crossline: '<line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="2.2"/>',
    channel: '<line x1="3" y1="17" x2="17" y2="3"/><line x1="7" y1="21" x2="21" y2="7"/><line x1="5" y1="19" x2="19" y2="5" stroke-dasharray="2 2"/>',
    flat_channel: '<line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="19" x2="21" y2="11"/><line x1="3" y1="13" x2="21" y2="9" stroke-dasharray="2 2"/>',
    reg_trend: '<line x1="3" y1="15" x2="19" y2="5"/><line x1="5" y1="20" x2="21" y2="10"/><line x1="4" y1="17.5" x2="20" y2="7.5" stroke-dasharray="2 2"/>',
    fib: '<line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="10" x2="21" y2="10" stroke-dasharray="3 2"/><line x1="3" y1="15" x2="21" y2="15" stroke-dasharray="3 2"/><line x1="3" y1="20" x2="21" y2="20"/>',
    fib_ext: '<polyline points="3 18 9 7 14 14"/><line x1="14" y1="10" x2="21" y2="10" stroke-dasharray="2 2"/><line x1="14" y1="6" x2="21" y2="6"/><line x1="14" y1="14" x2="21" y2="14"/>',
    fib_channel: '<line x1="3" y1="16" x2="16" y2="3"/><line x1="5.5" y1="18.5" x2="18.5" y2="5.5" stroke-dasharray="2 2"/><line x1="8" y1="21" x2="21" y2="8"/>',
    fib_timezone: '<line x1="4" y1="3" x2="4" y2="21"/><line x1="7" y1="3" x2="7" y2="21"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="20" y1="3" x2="20" y2="21"/>',
    fib_fan: '<line x1="3" y1="20" x2="21" y2="4"/><line x1="3" y1="20" x2="21" y2="10"/><line x1="3" y1="20" x2="21" y2="16"/>',
    pitchfork: '<line x1="3" y1="21" x2="20" y2="4"/><line x1="7" y1="11" x2="17" y2="1"/><line x1="13" y1="17" x2="23" y2="7"/><line x1="7" y1="11" x2="13" y2="17"/>',
    gann_box: '<rect x="3" y="4" width="18" height="16"/><line x1="3" y1="20" x2="21" y2="4"/><line x1="3" y1="12" x2="21" y2="12" stroke-dasharray="2 2"/><line x1="12" y1="4" x2="12" y2="20" stroke-dasharray="2 2"/>',
    xabcd: '<polygon points="2,19 7,6 12,14 17,8 22,18" fill="rgba(49,199,232,0.18)"/><polyline points="2,19 7,6 12,14 17,8 22,18"/>',
    abcd: '<polyline points="3,18 9,7 15,15 21,5"/><line x1="3" y1="18" x2="15" y2="15" stroke-dasharray="2 2"/><line x1="9" y1="7" x2="21" y2="5" stroke-dasharray="2 2"/>',
    head_shoulders: '<polyline points="2,19 5,11 8,17 12,4 16,17 19,11 22,19"/><line x1="2" y1="17" x2="22" y2="17" stroke-dasharray="3 2"/>',
    elliott_5: '<polyline points="2,19 6,10 10,15 14,5 18,12 22,3"/><circle cx="14" cy="5" r="1.6"/>',
    elliott_abc: '<polyline points="4,6 10,17 15,10 21,19"/><circle cx="10" cy="17" r="1.6"/>',
    long: '<rect x="4" y="4" width="16" height="9" rx="1" fill="rgba(34,197,94,0.35)" stroke="#22c55e"/><rect x="4" y="13" width="16" height="7" rx="1" fill="rgba(239,68,68,0.35)" stroke="#ef4444"/>',
    short: '<rect x="4" y="4" width="16" height="7" rx="1" fill="rgba(239,68,68,0.35)" stroke="#ef4444"/><rect x="4" y="11" width="16" height="9" rx="1" fill="rgba(34,197,94,0.35)" stroke="#22c55e"/>',
    price_range: '<line x1="4" y1="5" x2="20" y2="5"/><line x1="4" y1="19" x2="20" y2="19"/><line x1="12" y1="5" x2="12" y2="19"/><polyline points="9 8 12 5 15 8"/><polyline points="9 16 12 19 15 16"/>',
    date_range: '<line x1="4" y1="5" x2="4" y2="19"/><line x1="20" y1="5" x2="20" y2="19"/><line x1="4" y1="12" x2="20" y2="12"/><polyline points="7 9 4 12 7 15"/><polyline points="17 9 20 12 17 15"/>',
    measure: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/>',
    frvp: '<line x1="3" y1="3" x2="3" y2="21"/><line x1="21" y1="3" x2="21" y2="21" stroke-dasharray="2 2"/><rect x="3" y="5" width="7" height="2.4" fill="currentColor" stroke="none"/><rect x="3" y="9" width="14" height="2.6" fill="#f59e0b" stroke="none"/><rect x="3" y="13.2" width="10" height="2.4" fill="currentColor" stroke="none"/><rect x="3" y="17.2" width="5" height="2.4" fill="currentColor" stroke="none"/><line x1="3" y1="10.3" x2="21" y2="10.3" stroke="#f59e0b" stroke-width="1.4"/>',
    avp: '<circle cx="4" cy="12" r="2.2" fill="#f59e0b" stroke="none"/><line x1="4" y1="3" x2="4" y2="21" stroke="#f59e0b"/><rect x="4" y="6" width="9" height="2.4" fill="currentColor" stroke="none"/><rect x="4" y="10" width="16" height="2.6" fill="#f59e0b" stroke="none"/><rect x="4" y="14.2" width="11" height="2.4" fill="currentColor" stroke="none"/>',
    forecast: '<line x1="4" y1="20" x2="4" y2="5"/><line x1="10" y1="18" x2="10" y2="8"/><line x1="16" y1="15" x2="16" y2="4"/><line x1="20" y1="7" x2="20" y2="15" stroke-dasharray="2 2"/><polyline points="18 13 20 15 22 13"/>',
    bars_pattern: '<line x1="5" y1="18" x2="5" y2="8"/><rect x="3.5" y="11" width="3" height="4" fill="currentColor" stroke="none"/><line x1="10" y1="15" x2="10" y2="5"/><rect x="8.5" y="7" width="3" height="5" fill="currentColor" stroke="none"/><line x1="15" y1="17" x2="15" y2="7"/><rect x="13.5" y="10" width="3" height="4" fill="currentColor" stroke="none"/><line x1="20" y1="13" x2="20" y2="4"/><rect x="18.5" y="6" width="3" height="5" fill="currentColor" stroke="none"/>',
    ghost_feed: '<path d="M3 17l4-5 4 3 4-7 4 4 2-3" stroke-dasharray="2 2"/><circle cx="3" cy="17" r="1.6"/><circle cx="21" cy="9" r="1.6"/><line x1="7" y1="9" x2="7" y2="15"/><line x1="15" y1="5" x2="15" y2="11"/>',
    sector: '<path d="M5 19 L5 5 A14 14 0 0 1 19 19 Z" fill="rgba(49,199,232,0.16)"/><circle cx="5" cy="19" r="1.6"/><circle cx="5" cy="5" r="1.6"/><circle cx="19" cy="19" r="1.6"/>',
    avwap: '<line x1="5" y1="19" x2="5" y2="5"/><rect x="3.5" y="10" width="3" height="6" fill="none"/><line x1="12" y1="17" x2="12" y2="4"/><rect x="10.5" y="7" width="3" height="7" fill="none"/><path d="M3 17 C8 15, 13 11, 21 6" stroke="#31c7e8" stroke-width="1.8"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
    circle: '<ellipse cx="12" cy="12" rx="9" ry="6"/>',
    triangle: '<polygon points="12,4 21,19 3,19"/>',
    arc: '<path d="M3 8 Q 12 23 21 8"/><circle cx="3" cy="8" r="1.6"/><circle cx="21" cy="8" r="1.6"/>',
    path: '<polyline points="3 17 9 9 14 14 21 5"/><circle cx="3" cy="17" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="14" cy="14" r="1.6"/><circle cx="21" cy="5" r="1.6"/>',
    brush: '<path d="M18 3a3 3 0 0 1 3 3L8.5 18.5 3 20l1.5-5.5L18 3z"/>',
    highlighter: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    text: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
    callout: '<path d="M4 4h16v11H9l-5 5V4z"/>',
    price_label: '<path d="M4 12l4-5h12v10H8l-4-5z"/><circle cx="8.5" cy="12" r="1"/>',
    arrow: '<line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/>',
    arrow_up: '<path d="M12 4l-7 8h4v8h6v-8h4z" fill="rgba(34,197,94,0.4)" stroke="#22c55e"/>',
    arrow_down: '<path d="M12 20l7-8h-4V4H9v8H5z" fill="rgba(239,68,68,0.4)" stroke="#ef4444"/>'
  };

  // Ikon alias utk alat tambahan (pakai ikon yg sudah ada)
  [['arrow_marker','arrow'],['rotated_rect','rect'],['polyline','path'],['curve','arc'],['double_curve','arc'],
   ['disjoint_channel','channel'],['schiff_pitchfork','pitchfork'],['mod_schiff_pitchfork','pitchfork'],['inside_pitchfork','pitchfork'],
   ['fib_time2','fib_timezone'],['fib_circles','fib_fan'],['fib_arcs','fib_fan'],['fib_spiral','fib_fan'],['fib_wedge','fib_channel'],['pitchfan','fib_fan'],
   ['gann_square','gann_box'],['gann_square_fixed','gann_box'],['gann_fan','gann_box'],
   ['cypher','xabcd'],['triangle_pattern','xabcd'],['three_drives','xabcd'],
   ['elliott_tri','elliott_5'],['elliott_wxy','elliott_5'],['elliott_wxyz','elliott_5'],
   ['cyclic_lines','vline'],['time_cycles','vline'],['sine_line','arc'],
   ['note','text'],['price_note','price_label'],['pin','price_label'],['table','text'],['comment','callout'],['signpost','arrow_up'],['flag','arrow_up'],['ellipse','circle'],['image','rect']
  ].forEach(([a, b]) => { if (!ICONS[a] && ICONS[b]) ICONS[a] = ICONS[b]; });

  function svgWrap(id, size = 19) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[id] || ICONS.trendline}</svg>`;
  }

  const TOOL_GROUPS = [
    {
      id: 'cursors', title: 'Kursor & Penghapus',
      tools: [
        { id: 'cursor',       name: 'Crosshair (Pilih & Geser)', pts: 0 },
        { id: 'arrow_cursor', name: 'Arrow Pointer',             pts: 0 },
        { id: 'dot_cursor',   name: 'Dot Cursor',                pts: 0 },
        { id: 'eraser',       name: 'Eraser (Klik untuk Hapus)', pts: 0 }
      ]
    },
    {
      id: 'lines', title: 'Lines, Channels & Cycles',
      tools: [
        { id: 'trendline',    section: 'LINES',    name: 'Trendline',               pts: 2 },
        { id: 'ray',          section: 'LINES',    name: 'Ray',                     pts: 2 },
        { id: 'infoline',     section: 'LINES',    name: 'Info line',               pts: 2 },
        { id: 'extended',     section: 'LINES',    name: 'Extended line',           pts: 2 },
        { id: 'trendangle',   section: 'LINES',    name: 'Trend angle',             pts: 2 },
        { id: 'hline',        section: 'LINES',    name: 'Horizontal line',         pts: 1 },
        { id: 'hray',         section: 'LINES',    name: 'Horizontal ray',          pts: 1 },
        { id: 'vline',        section: 'LINES',    name: 'Vertical line',           pts: 1 },
        { id: 'crossline',    section: 'LINES',    name: 'Crossline',               pts: 1 },
        { id: 'channel',      section: 'CHANNELS', name: 'Parallel channel',        pts: 3 },
        { id: 'reg_trend',    section: 'CHANNELS', name: 'Regression trend',        pts: 2 },
        { id: 'flat_channel', section: 'CHANNELS', name: 'Flat top/bottom',         pts: 3 },
        { id: 'disjoint_channel', section: 'CHANNELS', name: 'Disjoint channel',    pts: 4 },
        { id: 'cyclic_lines', section: 'CYCLES',   name: 'Cyclic lines',            pts: 2 },
        { id: 'time_cycles',  section: 'CYCLES',   name: 'Time cycles',             pts: 2 },
        { id: 'sine_line',    section: 'CYCLES',   name: 'Sine line',               pts: 2 }
      ]
    },
    {
      id: 'fibs', title: 'Fibonacci, Pitchfork & Gann',
      tools: [
        { id: 'fib',          section: 'FIBONACCI',  name: 'Fib retracement',             pts: 2 },
        { id: 'fib_ext',      section: 'FIBONACCI',  name: 'Trend-based fib extension',   pts: 3 },
        { id: 'fib_channel',  section: 'FIBONACCI',  name: 'Fib channel',                 pts: 3 },
        { id: 'fib_timezone', section: 'FIBONACCI',  name: 'Fib time zone',               pts: 2 },
        { id: 'fib_fan',      section: 'FIBONACCI',  name: 'Fib speed resistance fan',    pts: 2 },
        { id: 'fib_time2',    section: 'FIBONACCI',  name: 'Trend-based fib time',        pts: 2 },
        { id: 'fib_circles',  section: 'FIBONACCI',  name: 'Fib circles',                 pts: 2 },
        { id: 'fib_spiral',   section: 'FIBONACCI',  name: 'Fib spiral',                  pts: 2 },
        { id: 'fib_arcs',     section: 'FIBONACCI',  name: 'Fib speed resistance arcs',   pts: 2 },
        { id: 'fib_wedge',    section: 'FIBONACCI',  name: 'Fib wedge',                   pts: 3 },
        { id: 'pitchfan',     section: 'FIBONACCI',  name: 'Pitchfan',                    pts: 2 },
        { id: 'pitchfork',    section: 'PITCHFORKS', name: 'Pitchfork',                   pts: 3 },
        { id: 'schiff_pitchfork', section: 'PITCHFORKS', name: 'Schiff pitchfork',        pts: 3 },
        { id: 'mod_schiff_pitchfork', section: 'PITCHFORKS', name: 'Modified Schiff pitchfork', pts: 3 },
        { id: 'inside_pitchfork', section: 'PITCHFORKS', name: 'Inside pitchfork',        pts: 3 },
        { id: 'gann_box',     section: 'GANN',       name: 'Gann box',                    pts: 2 },
        { id: 'gann_square_fixed', section: 'GANN',  name: 'Gann square fixed',           pts: 2 },
        { id: 'gann_square',  section: 'GANN',       name: 'Gann square',                 pts: 2 },
        { id: 'gann_fan',     section: 'GANN',       name: 'Gann fan',                    pts: 2 }
      ]
    },
    {
      id: 'patterns', title: 'Chart Patterns & Elliott Wave',
      tools: [
        { id: 'xabcd',          section: 'CHART PATTERNS', name: 'XABCD pattern',                 pts: 5 },
        { id: 'cypher',         section: 'CHART PATTERNS', name: 'Cypher pattern',                pts: 5 },
        { id: 'head_shoulders', section: 'CHART PATTERNS', name: 'Head and shoulders',            pts: 7 },
        { id: 'abcd',           section: 'CHART PATTERNS', name: 'ABCD pattern',                 pts: 4 },
        { id: 'triangle_pattern', section: 'CHART PATTERNS', name: 'Triangle pattern',           pts: 5 },
        { id: 'three_drives',   section: 'CHART PATTERNS', name: 'Three drives pattern',         pts: 6 },
        { id: 'elliott_5',      section: 'ELLIOTT WAVES',  name: 'Elliott impulse wave (1-2-3-4-5)', pts: 6 },
        { id: 'elliott_abc',    section: 'ELLIOTT WAVES',  name: 'Elliott correction wave (A-B-C)',  pts: 4 },
        { id: 'elliott_tri',    section: 'ELLIOTT WAVES',  name: 'Elliott triangle wave (A-B-C-D-E)', pts: 6 },
        { id: 'elliott_wxy',    section: 'ELLIOTT WAVES',  name: 'Elliott double combo wave (W-X-Y)', pts: 6 },
        { id: 'elliott_wxyz',   section: 'ELLIOTT WAVES',  name: 'Elliott triple combo wave (W-X-Y-X-Z)', pts: 8 }
      ]
    },
    {
      id: 'prediction', title: 'Forecasting, Volume, Measurers & Content',
      tools: [
        { id: 'long',         section: 'FORECASTING',  name: 'Long position',              pts: 1 },
        { id: 'short',        section: 'FORECASTING',  name: 'Short position',             pts: 1 },
        { id: 'forecast',     section: 'FORECASTING',  name: 'Position forecast',          pts: 2 },
        { id: 'bars_pattern', section: 'FORECASTING',  name: 'Bars pattern',               pts: 2 },
        { id: 'ghost_feed',   section: 'FORECASTING',  name: 'Ghost feed',                 pts: 2 },
        { id: 'sector',       section: 'FORECASTING',  name: 'Sector',                     pts: 3 },
        { id: 'avwap',        section: 'VOLUME-BASED', name: 'Anchored VWAP',              pts: 1 },
        { id: 'frvp',         section: 'VOLUME-BASED', name: 'Fixed range volume profile', pts: 2 },
        { id: 'avp',          section: 'VOLUME-BASED', name: 'Anchored volume profile',    pts: 1 },
        { id: 'price_range',  section: 'MEASURERS',    name: 'Price range',                pts: 2 },
        { id: 'date_range',   section: 'MEASURERS',    name: 'Date range',                 pts: 2 },
        { id: 'measure',      section: 'MEASURERS',    name: 'Date and price range',       pts: 2 },
        { id: 'image',        section: 'CONTENT',      name: 'Image',                      pts: 2 }
      ]
    },
    {
      id: 'shapes', title: 'Shapes & Brushes',
      tools: [
        { id: 'rect',         section: 'SHAPES',   name: 'Rectangle',                pts: 2 },
        { id: 'rotated_rect', section: 'SHAPES',   name: 'Rotated rectangle',        pts: 3 },
        { id: 'path',         section: 'SHAPES',   name: 'Path',                     pts: 99 },
        { id: 'polyline',     section: 'SHAPES',   name: 'Polyline',                 pts: 99 },
        { id: 'circle',       section: 'SHAPES',   name: 'Circle',                   pts: 2 },
        { id: 'ellipse',      section: 'SHAPES',   name: 'Ellipse',                  pts: 2 },
        { id: 'triangle',     section: 'SHAPES',   name: 'Triangle',                 pts: 3 },
        { id: 'arc',          section: 'SHAPES',   name: 'Arc',                      pts: 3 },
        { id: 'curve',        section: 'SHAPES',   name: 'Curve',                    pts: 3 },
        { id: 'double_curve', section: 'SHAPES',   name: 'Double curve',             pts: 4 },
        { id: 'brush',        section: 'BRUSHES',  name: 'Brush',                    pts: -1 },
        { id: 'highlighter',  section: 'BRUSHES',  name: 'Highlighter',              pts: -1 }
      ]
    },
    {
      id: 'annotations', title: 'Arrows, Text & Notes',
      tools: [
        { id: 'arrow_marker', section: 'ARROWS', name: 'Arrow marker',   pts: 2 },
        { id: 'arrow',        section: 'ARROWS', name: 'Arrow',          pts: 2 },
        { id: 'arrow_up',     section: 'ARROWS', name: 'Arrow mark up',  pts: 1 },
        { id: 'arrow_down',   section: 'ARROWS', name: 'Arrow mark down',pts: 1 },
        { id: 'text',         section: 'TEXT AND NOTES', name: 'Text',        pts: 1 },
        { id: 'note',         section: 'TEXT AND NOTES', name: 'Note',        pts: 1 },
        { id: 'price_note',   section: 'TEXT AND NOTES', name: 'Price note',  pts: 1 },
        { id: 'pin',          section: 'TEXT AND NOTES', name: 'Pin',         pts: 1 },
        { id: 'table',        section: 'TEXT AND NOTES', name: 'Table',       pts: 2 },
        { id: 'callout',      section: 'TEXT AND NOTES', name: 'Callout',     pts: 2 },
        { id: 'comment',      section: 'TEXT AND NOTES', name: 'Comment',     pts: 2 },
        { id: 'price_label',  section: 'TEXT AND NOTES', name: 'Price label', pts: 1 },
        { id: 'signpost',     section: 'TEXT AND NOTES', name: 'Signpost',    pts: 1 },
        { id: 'flag',         section: 'TEXT AND NOTES', name: 'Flag mark',   pts: 1 }
      ]
    }
  ];

  const TOOL_MAP = {};
  TOOL_GROUPS.forEach(g => g.tools.forEach(t => { TOOL_MAP[t.id] = { ...t, groupId: g.id }; }));

  function defaultFibLevels() {
    return [
      { on: true,  v: 0,      c: '#94a3b8', lbl: '' },
      { on: true,  v: 0.236,  c: '#ef4444', lbl: '' },
      { on: true,  v: 0.382,  c: '#f59e0b', lbl: '' },
      { on: true,  v: 0.5,    c: '#22c55e', lbl: 'EQ' },
      { on: true,  v: 0.618,  c: '#31c7e8', lbl: 'Golden' },
      { on: true,  v: 0.705,  c: '#70f1ff', lbl: 'OTE' },
      { on: true,  v: 0.786,  c: '#3b82f6', lbl: '' },
      { on: false, v: 0.886,  c: '#818cf8', lbl: '' },
      { on: true,  v: 1,      c: '#94a3b8', lbl: '' },
      { on: false, v: -0.272, c: '#34d399', lbl: 'TP1' },
      { on: false, v: -0.618, c: '#10b981', lbl: 'TP2' },
      { on: true,  v: 1.272,  c: '#c084fc', lbl: '' },
      { on: true,  v: 1.618,  c: '#a855f7', lbl: 'Ext' },
      { on: false, v: 2.618,  c: '#f472b6', lbl: '' }
    ];
  }

  let savedToolDefaults = {};
  try { savedToolDefaults = JSON.parse(localStorage.getItem(DEF_CFG_KEY) || '{}') || {}; } catch (e) {}

  function makeDefaultCfg(toolId) {
    const base = {
      color: toolId === 'highlighter' ? '#f59e0b' : (toolId === 'arrow_down' ? '#ef4444' : (toolId === 'arrow_up' ? '#22c55e' : drawState.defaultColor)),
      width: toolId === 'highlighter' ? 18 : drawState.defaultWidth,
      dash: drawState.defaultDash,
      opacity: toolId === 'highlighter' ? 0.32 : 1,
      fillColor: drawState.defaultColor,
      fillOpacity: 0.15,
      showFill: true,
      extendLeft: false,
      extendRight: drawState.defaultExtend,
      leftArrow: false,
      rightArrow: toolId === 'arrow' || toolId === 'arrow_marker' || toolId === 'path' || toolId === 'polyline',
      showStats: toolId === 'infoline',
      showPriceLabels: true,
      midline: true,
      quarters: false,
      stdDevMult: 2.0,
      text: toolId === 'text' ? 'Catatan' : (toolId === 'callout' ? 'Area Penting' : (toolId === 'note' ? 'Catatan' : (toolId === 'comment' ? 'Komentar' : (toolId === 'table' ? 'Kolom 1\nKolom 2\nKolom 3' : (toolId === 'price_note' ? 'Harga' : ''))))),
      textColor: '#f8fafc',
      fontSize: 12,
      bold: true,
      italic: false,
      textVAlign: 'top',
      textHAlign: 'left',
      textBg: true,
      textBorder: true,
      fibLevels: defaultFibLevels(),
      fibReverse: false,
      fibShowPrices: true,
      fibShowCoeffs: true,
      fibLabelAlign: 'left',
      fibMultiFill: true,
      accountSize: 10000,
      riskMode: 'pct',
      riskVal: 1.0,
      tpColor: '#089981',
      slColor: '#f23645',
      showLotCalc: true
    };
    if (savedToolDefaults[toolId]) {
      return Object.assign(base, JSON.parse(JSON.stringify(savedToolDefaults[toolId])));
    }
    return base;
  }

  const drawState = {
    tool: 'cursor',
    groupActiveTool: {
      cursors: 'cursor', lines: 'trendline', fibs: 'fib',
      patterns: 'xabcd', prediction: 'frvp', shapes: 'rect', annotations: 'callout'
    },
    magnet: false,
    keepDrawing: false,
    lockAll: false,
    hideAll: false,
    showFavBar: true,
    favorites: ['trendline', 'hray', 'fib', 'frvp', 'rect', 'long', 'short', 'callout'],
    defaultColor: '#31c7e8',
    defaultWidth: 2,
    defaultDash: 'solid',
    defaultExtend: false,
    drawings: [],
    undoStack: [],
    redoStack: [],
    selectedId: null,
    hoveredId: null,
    hoveredHandle: -1,
    draft: null,
    dragOp: null,
    snapPreview: null
  };

  try {
    const f = JSON.parse(localStorage.getItem(FAV_KEY) || 'null');
    if (Array.isArray(f)) drawState.favorites = f;
  } catch (e) {}

  function currentSymbol() {
    return (TN.state && TN.state.symbol) ? TN.state.symbol : 'XAUUSD_LOCAL';
  }

  function roundPriceSmart(p) {
    if (!isFinite(p)) return 0;
    const a = Math.abs(p);
    if (a >= 10000) return Math.round(p);
    if (a >= 100)   return Number(p.toFixed(2));
    if (a >= 1)     return Number(p.toFixed(4));
    if (a >= 0.01)  return Number(p.toFixed(6));
    return Number(p.toFixed(8));
  }

  function fmtDrawPrice(p) {
    if (TN.fmtPrice) return TN.fmtPrice(p);
    return Number(p).toFixed(2);
  }
  function getCurPrefix() {
    const sym = currentSymbol().toLowerCase();
    if (sym.endsWith('idr')) return 'Rp';
    return '$';
  }
  function isXauLocal() { return currentSymbol() === 'XAUUSD_LOCAL'; }
  function fmtDeltaPrice(diff) {
    const sign = diff >= 0 ? '+' : '-';
    return `${sign}${getCurPrefix()}${fmtDrawPrice(Math.abs(diff))}`;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Migrate legacy drawings without symbol strictly to XAUUSD_LOCAL so they never bleed into Bittime pairs!
        drawState.drawings = parsed.map(d => {
          if (d && !d.symbol) d.symbol = 'XAUUSD_LOCAL';
          return d;
        });
      }
    }
  } catch (e) {}

  let saveTimer = null;
  function flushSaveDrawings() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(drawState.drawings.filter(function (x) { return !x.autoEw && !x.autoAlert; }))); } catch (e) {}
    if (window.TNSettings && window.TNSettings.refreshObjectTree) window.TNSettings.refreshObjectTree();
  }
  function saveDrawings() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSaveDrawings, 0);
  }
  window.addEventListener('beforeunload', () => { if (saveTimer) flushSaveDrawings(); });
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(drawState.favorites)); } catch (e) {}
  }
  function saveToolDefault(toolId, cfg) {
    savedToolDefaults[toolId] = JSON.parse(JSON.stringify(cfg));
    try { localStorage.setItem(DEF_CFG_KEY, JSON.stringify(savedToolDefaults)); } catch (e) {}
  }

  function cloneObj(o) { return JSON.parse(JSON.stringify(o)); }
  function genId() { return 'd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }

  function pushUndo() {
    drawState.undoStack.push(cloneObj(drawState.drawings));
    if (drawState.undoStack.length > 60) drawState.undoStack.shift();
    drawState.redoStack = [];
  }
  function undoDrawing() {
    if (drawState.draft) { drawState.draft = null; requestDraw(); return; }
    if (!drawState.undoStack.length) return;
    drawState.redoStack.push(cloneObj(drawState.drawings));
    drawState.drawings = drawState.undoStack.pop();
    if (drawState.selectedId && !drawState.drawings.some(d => d.id === drawState.selectedId)) drawState.selectedId = null;
    saveDrawings();
    syncQuickBar();
    requestDraw();
  }
  function redoDrawing() {
    if (!drawState.redoStack.length) return;
    drawState.undoStack.push(cloneObj(drawState.drawings));
    drawState.drawings = drawState.redoStack.pop();
    saveDrawings();
    syncQuickBar();
    requestDraw();
  }

  // ==================== COORDINATE SYSTEM ====================
  const chartStage = TN.chartStage;
  const container  = TN.container;
  const drawCanvas = document.getElementById('drawingCanvas');
  const dctx       = drawCanvas.getContext('2d');

  function getPlotBounds() {
    const w = chartStage.clientWidth;
    const h = chartStage.clientHeight;
    let rw = 68, th = 28;
    try {
      const ps = TN.chart.priceScale('right');
      if (ps && typeof ps.width === 'function' && ps.width() > 0) rw = ps.width();
      const ts = TN.chart.timeScale();
      if (ts && typeof ts.height === 'function' && ts.height() > 0) th = ts.height();
    } catch (e) {}
    return { w, h, plotW: Math.max(20, w - rw), plotH: Math.max(20, h - th) };
  }

  function resizeDrawCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const w = chartStage.clientWidth;
    const h = chartStage.clientHeight;
    drawCanvas.width = Math.max(1, Math.floor(w * dpr));
    drawCanvas.height = Math.max(1, Math.floor(h * dpr));
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    requestDraw();
  }

  function bsearchLE(arr, t) {
    let lo = 0, hi = arr.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid][0] <= t) { ans = mid; lo = mid + 1; }
      else { hi = mid - 1; }
    }
    return ans;
  }

  function utcToLogical(utc) {
    const active = TN.getActiveCandles();
    const n = active.length;
    if (!n) return null;
    const tfSec = TN.TF_SECONDS[TN.state.tf] || 86400;
    const firstT = active[0][0], lastT = active[n - 1][0];

    if (utc < firstT) return (utc - firstT) / tfSec;
    if (utc > lastT) {
      if (TN.replay.active && TN.state.rawCandles.length > n) {
        const rawLastIdx = TN.state.rawCandles.length - 1;
        if (utc <= TN.state.rawCandles[rawLastIdx][0]) {
          const rIdx = bsearchLE(TN.state.rawCandles, utc);
          if (rIdx >= n - 1) {
            const nextR = Math.min(rawLastIdx, rIdx + 1);
            const spanT = TN.state.rawCandles[nextR][0] - TN.state.rawCandles[rIdx][0];
            const frac = spanT > 0 ? Math.min(1, Math.max(0, (utc - TN.state.rawCandles[rIdx][0]) / spanT)) : 0;
            return rIdx + frac;
          }
        } else {
          return rawLastIdx + (utc - TN.state.rawCandles[rawLastIdx][0]) / tfSec;
        }
      }
      return (n - 1) + (utc - lastT) / tfSec;
    }

    const i = bsearchLE(active, utc);
    if (i < 0) return 0;
    if (active[i][0] === utc || i >= n - 1) return i;
    const spanT = active[i + 1][0] - active[i][0];
    return i + (spanT > 0 ? (utc - active[i][0]) / spanT : 0);
  }

  function logicalToXSafe(logical) {
    const ts = TN.chart.timeScale();
    const direct = ts.logicalToCoordinate(logical);
    if (direct != null && !isNaN(direct)) return direct;
    const x0 = ts.logicalToCoordinate(0), x1 = ts.logicalToCoordinate(1);
    if (x0 != null && x1 != null) return x0 + logical * (x1 - x0);
    return null;
  }

  function utcToX(utc) {
    const l = utcToLogical(utc);
    return l == null ? null : logicalToXSafe(l);
  }

  function priceToY(price) {
    const y = TN.candleSeries.priceToCoordinate(price);
    return (y != null && !isNaN(y)) ? y : null;
  }

  function xToUtc(x, snapToBar = false) {
    const active = TN.getActiveCandles();
    const n = active.length;
    if (!n) return 0;
    const l = TN.chart.timeScale().coordinateToLogical(x);
    if (l == null || !isFinite(l)) return active[n - 1][0];
    const tfSec = TN.TF_SECONDS[TN.state.tf] || 86400;

    if (snapToBar) {
      const idx = Math.round(l);
      if (idx >= 0 && idx < n) return active[idx][0];
      if (idx >= n) {
        if (TN.replay.active && TN.state.rawCandles.length > n) {
          if (idx < TN.state.rawCandles.length) return TN.state.rawCandles[idx][0];
          const rawLast = TN.state.rawCandles.length - 1;
          return TN.state.rawCandles[rawLast][0] + (idx - rawLast) * tfSec;
        }
        return active[n - 1][0] + (idx - (n - 1)) * tfSec;
      }
      return active[0][0] + idx * tfSec;
    }

    // Smooth continuous time interpolation (zero jerky snapping when Magnet is OFF!)
    if (l <= 0) return Math.round(active[0][0] + l * tfSec);
    if (l >= n - 1) return Math.round(active[n - 1][0] + (l - (n - 1)) * tfSec);
    const i0 = Math.floor(l);
    const frac = l - i0;
    const t0 = active[i0][0];
    const t1 = active[Math.min(n - 1, i0 + 1)][0];
    return Math.round(t0 + frac * (t1 - t0));
  }

  function yToPrice(y) {
    const p = TN.candleSeries.coordinateToPrice(y);
    return (p != null && isFinite(p)) ? roundPriceSmart(p) : 0;
  }

  function screenToAnchor(x, y, applyMagnet = true) {
    drawState.snapPreview = null;
    const active = TN.getActiveCandles();
    if (applyMagnet && drawState.magnet && active.length) {
      const l = TN.chart.timeScale().coordinateToLogical(x);
      if (l != null) {
        const idx = Math.round(l);
        if (idx >= 0 && idx < active.length) {
          const row = active[idx];
          const cands = [row[2], row[3], row[1], row[4]];
          let bestP = null, bestDist = 34, bestY = 0;
          for (const cp of cands) {
            const cy = priceToY(cp);
            if (cy != null && Math.abs(cy - y) < bestDist) {
              bestDist = Math.abs(cy - y); bestP = cp; bestY = cy;
            }
          }
          if (bestP != null) {
            const sx = logicalToXSafe(idx);
            if (sx != null) drawState.snapPreview = { x: sx, y: bestY };
            return { t: row[0], price: roundPriceSmart(bestP) };
          }
        }
      }
    }
    return { t: xToUtc(x, false), price: yToPrice(y) };
  }

  function hexToRgba(hex, alpha) {
    let c = (hex || '#31c7e8').replace('#', '');
    if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
    const num = parseInt(c, 16);
    if (isNaN(num)) return `rgba(49,199,232,${alpha})`;
    return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
  }

  function applyDash(ctx, style) {
    if (style === 'dashed') ctx.setLineDash([7, 5]);
    else if (style === 'dotted') ctx.setLineDash([2, 4]);
    else ctx.setLineDash([]);
  }

  function drawArrowHead(ctx, fromX, fromY, toX, toY, color, lw) {
    const ang = Math.atan2(toY - fromY, toX - fromX);
    const len = 10 + lw * 1.2;
    ctx.save();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - len * Math.cos(ang - Math.PI / 6), toY - len * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(toX - len * Math.cos(ang + Math.PI / 6), toY - len * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPill(ctx, text, x, y, bg, fg = '#ffffff', align = 'center', fontSize = 11) {
    if (!text) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = `600 ${fontSize}px 'JetBrains Mono', monospace`;
    const padX = 7, h = fontSize + 8;
    const w = ctx.measureText(text).width + padX * 2;
    let rx = x;
    if (align === 'center') rx = x - w / 2;
    else if (align === 'right') rx = x - w;
    const ry = y - h / 2;
    ctx.fillStyle = bg;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(rx, ry, w, h, 5);
    else ctx.rect(rx, ry, w, h);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + padX, y + 0.5);
    ctx.restore();
  }

  function extendLineCoords(x1, y1, x2, y2, extLeft, extRight, plotW = 4000, plotH = 4000) {
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.001) return { ax: x1, ay: y1, bx: x2, by: y2 };
    const maxReach = Math.hypot(plotW, plotH) * 1.5;
    const k = maxReach / dist;
    return {
      ax: extLeft  ? x1 - dx * k : x1,
      ay: extLeft  ? y1 - dy * k : y1,
      bx: extRight ? x2 + dx * k : x2,
      by: extRight ? y2 + dy * k : y2
    };
  }

  function isVisibleOnCurrentTF(d) {
    if (!d || d.hidden) return false;
    // Strict per-symbol isolation: never bleed XAUUSD drawings onto BTC or other pairs!
    if ((d.symbol || 'XAUUSD_LOCAL') !== currentSymbol()) return false;
    if (Array.isArray(d.visTFs) && !d.visTFs.includes(TN.state.tf)) return false;
    return true;
  }

  // ==================== HANDLES & HIT TESTING ====================
  function getShapeHandles(d, plotW, plotH) {
    const pts = d.points || [];
    if (!pts.length) return [];
    if (d.type === 'brush' || d.type === 'highlighter') return [];
    if (d.type === 'hline') {
      const y = priceToY(pts[0].price), x = utcToX(pts[0].t);
      return y != null ? [{ x: Math.min(plotW - 40, Math.max(40, x != null ? x : plotW * 0.5)), y }] : [];
    }
    if (d.type === 'vline') {
      const x = utcToX(pts[0].t), y = priceToY(pts[0].price);
      return x != null ? [{ x, y: Math.min(plotH - 40, Math.max(40, y != null ? y : plotH * 0.5)) }] : [];
    }
    return pts.map(p => ({ x: utcToX(p.t), y: priceToY(p.price) })).filter(h => h.x != null && h.y != null);
  }

  function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function hitTestShape(d, mx, my, plotW, plotH) {
    if (!isVisibleOnCurrentTF(d)) return false;
    const pts = d.points || [];
    if (!pts.length) return false;
    const cfg = d.cfg || {};
    const tol = d.type === 'highlighter' ? 14 : 7.5;
    const sc = pts.map(p => ({ x: utcToX(p.t), y: priceToY(p.price) }));
    if (sc.some(s => s.x == null || s.y == null)) return false;

    if (d.type === 'hline') return Math.abs(my - sc[0].y) <= tol;
    if (d.type === 'vline') return Math.abs(mx - sc[0].x) <= tol;
    if (d.type === 'crossline') return Math.abs(my - sc[0].y) <= tol || Math.abs(mx - sc[0].x) <= tol;
    if (d.type === 'hray') return mx >= sc[0].x - tol && Math.abs(my - sc[0].y) <= tol;
    if (['text', 'price_label', 'price_note', 'arrow_up', 'arrow_down', 'note', 'pin', 'flag', 'signpost'].includes(d.type)) {
      return Math.hypot(mx - sc[0].x, my - sc[0].y) <= 36;
    }
    if (d.type === 'long' || d.type === 'short') {
      if (sc.length < 4) return false;
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[2].y, sc[3].y), bot = Math.max(sc[2].y, sc[3].y);
      return mx >= left - tol && mx <= right + tol && my >= top - tol && my <= bot + tol;
    }
    if (['trendline', 'ray', 'infoline', 'extended', 'trendangle', 'arrow', 'arrow_marker'].includes(d.type) && sc.length >= 2) {
      const extL = d.type === 'extended' || Boolean(cfg.extendLeft);
      const extR = d.type === 'ray' || d.type === 'extended' || Boolean(cfg.extendRight);
      const e = extendLineCoords(sc[0].x, sc[0].y, sc[1].x, sc[1].y, extL, extR, plotW, plotH);
      return distToSeg(mx, my, e.ax, e.ay, e.bx, e.by) <= tol;
    }
    if (d.type === 'avp' || d.type === 'avwap') {
      return Math.abs(mx - sc[0].x) <= 26 || (mx >= sc[0].x && Math.abs(my - sc[0].y) <= 18);
    }
    if (d.type === 'frvp' && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      return mx >= left - tol && mx <= right + tol && my >= 0 && my <= plotH;
    }
    if (['forecast', 'bars_pattern', 'ghost_feed'].includes(d.type) && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[0].y, sc[1].y) - 32, bot = Math.max(sc[0].y, sc[1].y) + 32;
      return mx >= left - tol && mx <= right + tol && my >= top && my <= bot;
    }
    if (d.type === 'sector' && sc.length >= 3) {
      const r = Math.max(12, Math.hypot(sc[1].x - sc[0].x, sc[1].y - sc[0].y));
      return Math.hypot(mx - sc[0].x, my - sc[0].y) <= r + tol;
    }
    if (['rect', 'rotated_rect', 'gann_box', 'gann_square', 'gann_square_fixed', 'fib_circles', 'fib_arcs', 'fib_spiral', 'fib_wedge', 'pitchfan', 'measure', 'price_range', 'date_range', 'fib', 'fib_timezone', 'fib_fan', 'reg_trend', 'table', 'comment', 'disjoint_channel', 'triangle_pattern', 'image'].includes(d.type) && sc.length >= 2) {
      const left = cfg.extendLeft ? 0 : Math.min(sc[0].x, sc[1].x);
      const right = cfg.extendRight ? plotW : Math.max(sc[0].x, sc[1].x, left + 20);
      const top = d.type === 'date_range' || d.type === 'fib_timezone' ? 0 : Math.min(sc[0].y, sc[1].y) - 30;
      const bot = d.type === 'date_range' || d.type === 'fib_timezone' ? plotH : Math.max(sc[0].y, sc[1].y) + Math.abs(sc[1].y - sc[0].y) * 0.65 + 30;
      return mx >= left - tol && mx <= right + tol && my >= top - tol && my <= bot + tol;
    }
    if ((d.type === 'circle' || d.type === 'ellipse') && sc.length >= 2) {
      const cx = (sc[0].x + sc[1].x) / 2, cy = (sc[0].y + sc[1].y) / 2;
      const rx = Math.max(8, Math.abs(sc[1].x - sc[0].x) / 2), ry = Math.max(8, Math.abs(sc[1].y - sc[0].y) / 2);
      return (((mx - cx) ** 2) / ((rx + tol) ** 2) + ((my - cy) ** 2) / ((ry + tol) ** 2)) <= 1.06;
    }
    if (d.type === 'callout' && sc.length >= 2) {
      if (distToSeg(mx, my, sc[0].x, sc[0].y, sc[1].x, sc[1].y) <= tol) return true;
      return Math.abs(mx - sc[1].x) <= 85 && Math.abs(my - sc[1].y) <= 32;
    }
    // Multi-point polygons / channels / waves / brushes
    if (sc.length >= 2) {
      for (let i = 0; i < sc.length - 1; i++) {
        if (distToSeg(mx, my, sc[i].x, sc[i].y, sc[i+1].x, sc[i+1].y) <= tol + 4) return true;
      }
      if (sc.length >= 3 && ['channel', 'flat_channel', 'fib_channel', 'fib_ext', 'pitchfork', 'schiff_pitchfork', 'mod_schiff_pitchfork', 'inside_pitchfork', 'triangle', 'arc', 'gann_fan', 'cyclic_lines', 'time_cycles', 'sine_line', 'curve', 'double_curve', 'polyline', 'fib_time2'].includes(d.type)) {
        const minX = Math.min(...sc.map(s => s.x)), maxX = Math.max(...sc.map(s => s.x));
        const minY = Math.min(...sc.map(s => s.y)), maxY = Math.max(...sc.map(s => s.y));
        if (mx >= minX - tol && mx <= maxX + tol && my >= minY - tol && my <= maxY + tol) return true;
      }
    }
    return false;
  }

  // ==================== VECTOR RENDERER FOR ALL 46 TOOLS ====================
  function renderTextInsideBox(ctx, cfg, left, top, w, h) {
    if (!cfg.text) return;
    ctx.save();
    ctx.setLineDash([]);
    const styleStr = `${cfg.italic ? 'italic ' : ''}${cfg.bold !== false ? '700 ' : '500 '}${cfg.fontSize || 12}px 'Inter', sans-serif`;
    ctx.font = styleStr;
    ctx.fillStyle = cfg.textColor || '#f8fafc';

    let tx = left + 10;
    ctx.textAlign = 'left';
    if (cfg.textHAlign === 'center') { tx = left + w / 2; ctx.textAlign = 'center'; }
    else if (cfg.textHAlign === 'right') { tx = left + w - 10; ctx.textAlign = 'right'; }

    let ty = top + 14;
    ctx.textBaseline = 'middle';
    if (cfg.textVAlign === 'middle') ty = top + h / 2;
    else if (cfg.textVAlign === 'bottom') ty = top + h - 14;

    const lines = String(cfg.text).split('\n');
    const lh = (cfg.fontSize || 12) + 4;
    lines.forEach((ln, idx) => ctx.fillText(ln, tx, ty + idx * lh));
    ctx.restore();
  }

  function renderShape(ctx, d, plotW, plotH, isSel, isHov) {
    if (!isVisibleOnCurrentTF(d)) return;
    const pts = d.points || [];
    if (!pts.length) return;
    const cfg = d.cfg || {};
    const sc = pts.map(p => ({ x: utcToX(p.t), y: priceToY(p.price), t: p.t, price: p.price }));
    if (sc.some(s => s.x == null || s.y == null)) return;

    const col = cfg.color || '#31c7e8';
    const lw  = (cfg.width || 2) + (isHov && !isSel ? 0.6 : 0);
    const fillCol = cfg.fillColor || col;
    const fillAlpha = cfg.fillOpacity != null ? cfg.fillOpacity : 0.15;

    ctx.save();
    ctx.globalAlpha = cfg.opacity != null ? cfg.opacity : 1;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    applyDash(ctx, cfg.dash || 'solid');

    // --- 1-POINT LINES & MARKERS ---
    if (d.type === 'hline' || d.type === 'crossline') {
      ctx.beginPath(); ctx.moveTo(0, sc[0].y); ctx.lineTo(plotW, sc[0].y); ctx.stroke();
      if (d.type === 'crossline') {
        ctx.beginPath(); ctx.moveTo(sc[0].x, 0); ctx.lineTo(sc[0].x, plotH); ctx.stroke();
      }
      if (cfg.showPriceLabels !== false) {
        const lbl = (cfg.text ? `${cfg.text} · ` : '') + fmtDrawPrice(sc[0].price);
        drawPill(ctx, lbl, plotW - 6, sc[0].y - 12, hexToRgba(col, 0.9), '#fff', 'right');
      }
    } else if (d.type === 'hray') {
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(plotW, sc[0].y); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sc[0].x, sc[0].y, 3.3, 0, Math.PI * 2); ctx.fill();
      if (cfg.text || cfg.showPriceLabels !== false) {
        const lbl = cfg.text ? `${cfg.text} (${fmtDrawPrice(sc[0].price)})` : fmtDrawPrice(sc[0].price);
        drawPill(ctx, lbl, Math.min(plotW - 10, Math.max(8, sc[0].x + 8)), sc[0].y - 12, hexToRgba(col, 0.88), '#fff', 'left');
      }
    } else if (d.type === 'vline') {
      ctx.beginPath(); ctx.moveTo(sc[0].x, 0); ctx.lineTo(sc[0].x, plotH); ctx.stroke();
      const tzLabel = TN.state.tzHours === 0 ? 'UTC' : `UTC+${TN.state.tzHours}`;
      const lbl = (cfg.text ? `${cfg.text} · ` : '') + TN.fmtUnix(sc[0].t + TN.state.tzHours * 3600) + ' ' + tzLabel;
      drawPill(ctx, lbl, sc[0].x, plotH - 14, hexToRgba(col, 0.9), '#fff', 'center');
    } else if (d.type === 'price_label' || d.type === 'price_note') {
      drawPill(ctx, `${fmtDrawPrice(sc[0].price)}${cfg.text ? ' · ' + cfg.text : ''}`, sc[0].x + 10, sc[0].y, hexToRgba(col, 0.94), '#fff', 'left', cfg.fontSize || 11.5);
      ctx.setLineDash([]); ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sc[0].x, sc[0].y, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (d.type === 'arrow_up' || d.type === 'arrow_down') {
      const up = d.type === 'arrow_up';
      const c = cfg.color || (up ? '#22c55e' : '#ef4444');
      ctx.setLineDash([]); ctx.fillStyle = hexToRgba(c, 0.88); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      const x = sc[0].x, y = sc[0].y;
      ctx.beginPath();
      if (up) {
        ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 10); ctx.lineTo(x - 3, y + 10); ctx.lineTo(x - 3, y + 20);
        ctx.lineTo(x + 3, y + 20); ctx.lineTo(x + 3, y + 10); ctx.lineTo(x + 8, y + 10);
      } else {
        ctx.moveTo(x, y); ctx.lineTo(x - 8, y - 10); ctx.lineTo(x - 3, y - 10); ctx.lineTo(x - 3, y - 20);
        ctx.lineTo(x + 3, y - 20); ctx.lineTo(x + 3, y - 10); ctx.lineTo(x + 8, y - 10);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (cfg.text) drawPill(ctx, cfg.text, x, up ? y + 31 : y - 31, hexToRgba(c, 0.9), '#fff', 'center');
    } else if (d.type === 'text') {
      ctx.setLineDash([]);
      const txt = cfg.text || 'Catatan';
      const fs = cfg.fontSize || 13;
      ctx.font = `${cfg.italic ? 'italic ' : ''}${cfg.bold !== false ? '700 ' : '500 '}${fs}px 'Inter', sans-serif`;
      const lines = String(txt).split('\n');
      const maxW = Math.max(...lines.map(l => ctx.measureText(l).width), 30);
      const padX = 11, padY = 7, lh = fs + 4;
      const boxW = maxW + padX * 2, boxH = lines.length * lh + padY * 2;
      const bx = sc[0].x, by = sc[0].y - boxH;
      if (cfg.textBg !== false) {
        ctx.fillStyle = hexToRgba(cfg.fillColor || '#0f172a', Math.max(0.75, fillAlpha));
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 8); else ctx.rect(bx, by, boxW, boxH);
        ctx.fill();
      }
      if (cfg.textBorder !== false) {
        ctx.strokeStyle = col; ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 8); else ctx.rect(bx, by, boxW, boxH);
        ctx.stroke();
      }
      ctx.fillStyle = cfg.textColor || '#f8fafc';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => ctx.fillText(ln, bx + padX, by + padY + idx * lh));
    }

    // --- 2-POINT TRENDLINES, RAYS, ANGLES & CALLOUT ---
    else if (['trendline', 'ray', 'infoline', 'extended', 'trendangle', 'arrow', 'arrow_marker'].includes(d.type) && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      const extL = d.type === 'extended' || Boolean(cfg.extendLeft);
      const extR = d.type === 'ray' || d.type === 'extended' || Boolean(cfg.extendRight);
      const e = extendLineCoords(p1.x, p1.y, p2.x, p2.y, extL, extR, plotW, plotH);

      ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.lineTo(e.bx, e.by); ctx.stroke();

      if (cfg.leftArrow) drawArrowHead(ctx, p2.x, p2.y, p1.x, p1.y, col, lw);
      if (d.type === 'arrow' || d.type === 'arrow_marker' || cfg.rightArrow) drawArrowHead(ctx, p1.x, p1.y, p2.x, p2.y, col, lw);

      const deg = -(Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI);
      if (d.type === 'trendangle') {
        ctx.save();
        ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x + 65, p1.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 32, 0, Math.atan2(p2.y - p1.y, p2.x - p1.x), p2.y < p1.y);
        ctx.stroke();
        ctx.restore();
        drawPill(ctx, `${deg.toFixed(1)}°`, p1.x + 48, p1.y - 12, 'rgba(15,23,42,0.9)', col, 'left');
      }

      if (d.type === 'infoline' || cfg.showStats) {
        const diff = p2.price - p1.price;
        const pct = p1.price ? (diff / p1.price) * 100 : 0;
        const l1 = utcToLogical(p1.t), l2 = utcToLogical(p2.t);
        const bars = (l1 != null && l2 != null) ? Math.abs(Math.round(l2 - l1)) : 0;
        const ptsCount = Math.round(Math.abs(diff) * 100).toLocaleString('en-US');
        const info = `${diff >= 0 ? '+' : ''}$${diff.toFixed(2)} (${pct.toFixed(2)}%) · ${ptsCount} pts · ${bars} bar · ${deg.toFixed(1)}°`;
        drawPill(ctx, info, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 16, 'rgba(15, 23, 42, 0.92)', '#70f1ff', 'center');
      } else if (cfg.text) {
        drawPill(ctx, cfg.text, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 13, hexToRgba(col, 0.9), cfg.textColor || '#fff', 'center');
      }
    } else if (d.type === 'callout' && sc.length >= 2) {
      ctx.setLineDash([]);
      const p1 = sc[0], p2 = sc[1];
      const txt = cfg.text || 'Area Penting';
      const fs = cfg.fontSize || 12;
      ctx.font = `600 ${fs}px 'Inter', sans-serif`;
      const lines = String(txt).split('\n');
      const bw = Math.max(...lines.map(l => ctx.measureText(l).width), 50) + 22;
      const bh = lines.length * (fs + 4) + 14;
      const bx = p2.x - bw / 2, by = p2.y - bh / 2;

      // Pointer leader line & dot
      ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, 3.6, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 9); else ctx.rect(bx, by, bw, bh);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = cfg.textColor || '#f8fafc';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => ctx.fillText(ln, p2.x, by + 7 + idx * (fs + 4)));
    }

    // --- LINEAR REGRESSION TREND CHANNEL ---
    else if (d.type === 'reg_trend' && sc.length >= 2) {
      const active = TN.getActiveCandles();
      const tMin = Math.min(sc[0].t, sc[1].t), tMax = Math.max(sc[0].t, sc[1].t);
      const iStart = Math.max(0, bsearchLE(active, tMin));
      const iEnd = Math.max(iStart + 1, bsearchLE(active, tMax));
      const n = iEnd - iStart + 1;
      if (n >= 2 && active[iEnd]) {
        let sx = 0, sy = 0, sxy = 0, sxx = 0;
        for (let i = 0; i < n; i++) {
          const yv = active[iStart + i][4];
          sx += i; sy += yv; sxy += i * yv; sxx += i * i;
        }
        const denom = n * sxx - sx * sx;
        const slope = denom !== 0 ? (n * sxy - sx * sy) / denom : 0;
        const inter = (sy - slope * sx) / n;
        let sqErr = 0;
        for (let i = 0; i < n; i++) {
          const diff = active[iStart + i][4] - (inter + slope * i);
          sqErr += diff * diff;
        }
        const sd = Math.sqrt(sqErr / n) * (cfg.stdDevMult || 2.0);
        const pStartMid = inter, pEndMid = inter + slope * (n - 1);
        const xA = logicalToXSafe(iStart), xB = cfg.extendRight ? plotW : logicalToXSafe(iEnd);
        const multSpan = (cfg.extendRight && xA != null && logicalToXSafe(iEnd) != null && logicalToXSafe(iEnd) > xA)
          ? (plotW - xA) / (logicalToXSafe(iEnd) - xA) : 1;
        const pEndExt = pStartMid + (pEndMid - pStartMid) * multSpan;

        const yA_mid = priceToY(pStartMid), yB_mid = priceToY(pEndExt);
        const yA_up  = priceToY(pStartMid + sd), yB_up  = priceToY(pEndExt + sd);
        const yA_dn  = priceToY(pStartMid - sd), yB_dn  = priceToY(pEndExt - sd);

        if (xA != null && xB != null && yA_up != null && yB_dn != null) {
          if (cfg.showFill !== false) {
            ctx.save(); ctx.setLineDash([]);
            ctx.fillStyle = hexToRgba(fillCol, fillAlpha);
            ctx.beginPath();
            ctx.moveTo(xA, yA_up); ctx.lineTo(xB, yB_up); ctx.lineTo(xB, yB_dn); ctx.lineTo(xA, yA_dn);
            ctx.closePath(); ctx.fill();
            ctx.restore();
          }
          ctx.beginPath(); ctx.moveTo(xA, yA_up); ctx.lineTo(xB, yB_up); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(xA, yA_dn); ctx.lineTo(xB, yB_dn); ctx.stroke();
          ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#f59e0b';
          ctx.beginPath(); ctx.moveTo(xA, yA_mid); ctx.lineTo(xB, yB_mid); ctx.stroke();
          ctx.restore();
          drawPill(ctx, `LinReg ±${(cfg.stdDevMult || 2).toFixed(1)}σ`, xA + 8, yA_up - 12, 'rgba(15,23,42,0.88)', '#70f1ff', 'left');
        }
      }
    }

    // --- CHANNELS (PARALLEL & FLAT) ---
    else if ((d.type === 'channel' || d.type === 'flat_channel') && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      let y1b = p1.y, y2b = p2.y;
      if (sc.length >= 3) {
        if (d.type === 'flat_channel') {
          y1b = sc[2].y; y2b = sc[2].y;
        } else {
          const frac = Math.abs(p2.x - p1.x) > 1 ? (sc[2].x - p1.x) / (p2.x - p1.x) : 0.5;
          const baseP = p1.price + frac * (p2.price - p1.price);
          const dP = sc[2].price - baseP;
          y1b = priceToY(p1.price + dP) ?? p1.y;
          y2b = priceToY(p2.price + dP) ?? p2.y;
        }
      }
      if (cfg.showFill !== false && Math.abs(y1b - p1.y) > 0.5) {
        ctx.save(); ctx.setLineDash([]);
        ctx.fillStyle = hexToRgba(fillCol, fillAlpha);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p2.x, y2b); ctx.lineTo(p1.x, y1b); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p1.x, y1b); ctx.lineTo(p2.x, y2b); ctx.stroke();
      if (cfg.midline !== false) {
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(p1.x, (p1.y + y1b) / 2); ctx.lineTo(p2.x, (p2.y + y2b) / 2); ctx.stroke();
        ctx.restore();
      }
      if (cfg.quarters) {
        ctx.save(); ctx.setLineDash([2, 4]); ctx.lineWidth = 1;
        [0.25, 0.75].forEach(q => {
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y + (y1b - p1.y) * q); ctx.lineTo(p2.x, p2.y + (y2b - p2.y) * q); ctx.stroke();
        });
        ctx.restore();
      }
    }

    // --- FIBONACCI SUITE + PITCHFORK + GANN ---
    else if (d.type === 'fib' && sc.length >= 2) {
      const p1 = cfg.fibReverse ? sc[1] : sc[0];
      const p2 = cfg.fibReverse ? sc[0] : sc[1];
      const left = cfg.extendLeft ? 0 : Math.min(sc[0].x, sc[1].x);
      const right = cfg.extendRight ? plotW : Math.max(sc[0].x, sc[1].x);

      ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.1; ctx.strokeStyle = hexToRgba(col, 0.6);
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y); ctx.stroke();
      ctx.restore();

      const levels = (Array.isArray(cfg.fibLevels) ? cfg.fibLevels : defaultFibLevels())
        .filter(l => l.on).slice().sort((a, b) => a.v - b.v);

      ctx.font = "600 12px 'JetBrains Mono', monospace";
      ctx.textBaseline = 'bottom';

      let prevY = null;
      let lastLabelY = -9999;
      levels.forEach((lv) => {
        const lp = p2.price + (p1.price - p2.price) * lv.v;
        const ly = priceToY(lp);
        if (ly == null) return;
        const lCol = cfg.fibMultiFill !== false ? (lv.c || col) : col;

        if (cfg.showFill !== false && prevY != null) {
          ctx.save(); ctx.setLineDash([]);
          ctx.fillStyle = hexToRgba(lCol, fillAlpha * 0.75);
          ctx.fillRect(left, Math.min(prevY, ly), right - left, Math.abs(ly - prevY));
          ctx.restore();
        }
        prevY = ly;

        ctx.save();
        ctx.strokeStyle = lCol;
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(left, ly); ctx.lineTo(right, ly); ctx.stroke();

        const parts = [];
        if (cfg.fibShowCoeffs !== false) parts.push(lv.v);
        if (lv.lbl) parts.push(lv.lbl);
        if (cfg.fibShowPrices !== false) parts.push(`(${fmtDrawPrice(lp)})`);
        if (parts.length && Math.abs(ly - lastLabelY) >= 13) {
          lastLabelY = ly;
          ctx.setLineDash([]); ctx.fillStyle = lCol;
          let lx = left + 6; ctx.textAlign = 'left';
          if (cfg.fibLabelAlign === 'center') { lx = (left + right) / 2; ctx.textAlign = 'center'; }
          else if (cfg.fibLabelAlign === 'right') { lx = right - 6; ctx.textAlign = 'right'; }
          ctx.fillText(parts.join(' '), lx, ly - 2);
        }
        ctx.restore();
      });
    } else if (d.type === 'fib_ext' && sc.length >= 2) {
      const pA = sc[0], pB = sc[1], pC = sc[2] || sc[1];
      ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y);
      if (sc[2]) ctx.lineTo(pC.x, pC.y);
      ctx.stroke(); ctx.restore();

      const swing = pB.price - pA.price;
      const left = pC.x;
      const right = cfg.extendRight ? plotW : Math.max(pC.x + 150, pB.x + 80);
      const levels = (Array.isArray(cfg.fibLevels) ? cfg.fibLevels : defaultFibLevels()).filter(l => l.on);
      ctx.font = "600 12px 'JetBrains Mono', monospace";
      levels.forEach(lv => {
        const lp = pC.price + swing * lv.v;
        const ly = priceToY(lp);
        if (ly == null) return;
        const lc = lv.c || col;
        ctx.save(); ctx.strokeStyle = lc; ctx.fillStyle = lc;
        ctx.beginPath(); ctx.moveTo(left, ly); ctx.lineTo(right, ly); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillText(`Ext ${lv.v} (${lp.toFixed(2)})`, left + 6, ly - 3);
        ctx.restore();
      });
    } else if (d.type === 'fib_channel' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1], p3 = sc[2];
      let dP = 0;
      if (p3) {
        const frac = Math.abs(p2.x - p1.x) > 1 ? (p3.x - p1.x) / (p2.x - p1.x) : 0.5;
        dP = p3.price - (p1.price + frac * (p2.price - p1.price));
      }
      [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach(r => {
        const yA = priceToY(p1.price + dP * r), yB = priceToY(p2.price + dP * r);
        if (yA == null || yB == null) return;
        ctx.beginPath(); ctx.moveTo(p1.x, yA); ctx.lineTo(p2.x, yB); ctx.stroke();
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = col; ctx.font = "600 12.5px 'JetBrains Mono', monospace";
        ctx.fillText(String(r), p1.x + 4, yA - 3); ctx.restore();
      });
    } else if (d.type === 'fib_timezone' && sc.length >= 2) {
      const baseDx = Math.max(6, Math.abs(sc[1].x - sc[0].x));
      const x0 = Math.min(sc[0].x, sc[1].x);
      [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89].forEach(f => {
        const x = x0 + f * baseDx;
        if (x > plotW + 20) return;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke();
        drawPill(ctx, `Fib ${f}`, x, 18, 'rgba(15,23,42,0.88)', col, 'center', 10);
      });
    } else if (d.type === 'fib_fan' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.restore();
      [0.382, 0.5, 0.618, 0.786].forEach(r => {
        const ty = priceToY(p1.price + (p2.price - p1.price) * r);
        if (ty == null) return;
        const ext = extendLineCoords(p1.x, p1.y, p2.x, ty, false, true);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(ext.bx, ext.by); ctx.stroke();
        drawPill(ctx, String(r), p2.x, ty, 'rgba(15,23,42,0.82)', col, 'center', 10);
      });
    } else if (d.type === 'pitchfork' && sc.length >= 2) {
      const p0 = sc[0], p1 = sc[1], p2 = sc[2] || sc[1];
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const med = extendLineCoords(p0.x, p0.y, mx, my, false, true);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(med.bx, med.by); ctx.stroke();
      if (sc[2]) {
        const dx = med.bx - p0.x, dy = med.by - p0.y;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x + dx, p1.y + dy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x + dx, p2.y + dy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        // 0.5 internal warning lines
        ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
        [0.5, -0.5].forEach(f => {
          const sx = mx + (p1.x - mx) * f * 2 * 0.5, sy = my + (p1.y - my) * f * 2 * 0.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
        });
        ctx.restore();
      }
    } else if (['schiff_pitchfork', 'mod_schiff_pitchfork', 'inside_pitchfork'].includes(d.type) && sc.length >= 2) {
      let p0 = sc[0], p1 = sc[1], p2 = sc[2] || sc[1];
      let bp0 = sc[0], bp1 = sc[1], bp2 = sc[2] || sc[1];
      if (d.type === 'schiff_pitchfork') bp0 = { x: (sc[0].x + sc[1].x) / 2, y: (sc[0].y + sc[1].y) / 2 };
      else if (d.type === 'mod_schiff_pitchfork') bp0 = { x: (sc[0].x + sc[1].x) / 2, y: (sc[0].y + sc[1].y) / 2 + (sc[1].y - sc[0].y) * 0.5 };
      else if (d.type === 'inside_pitchfork') bp1 = { x: (sc[1].x + p2.x) / 2, y: (sc[1].y + p2.y) / 2 };
      const mxp = (bp1.x + bp2.x) / 2, myp = (bp1.y + bp2.y) / 2;
      const med = extendLineCoords(bp0.x, bp0.y, mxp, myp, false, true);
      ctx.beginPath(); ctx.moveTo(bp0.x, bp0.y); ctx.lineTo(med.bx, med.by); ctx.stroke();
      if (sc[2]) {
        const ddx = med.bx - bp0.x, ddy = med.by - bp0.y;
        ctx.beginPath(); ctx.moveTo(bp1.x, bp1.y); ctx.lineTo(bp1.x + ddx, bp1.y + ddy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bp2.x, bp2.y); ctx.lineTo(bp2.x + ddx, bp2.y + ddy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bp1.x, bp1.y); ctx.lineTo(bp2.x, bp2.y); ctx.stroke();
        ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
        [0.5, -0.5].forEach(function (f) {
          const sx = mxp + (bp1.x - mxp) * f, sy = myp + (bp1.y - myp) * f;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + ddx, sy + ddy); ctx.stroke();
        });
        ctx.restore();
      }
    } else if (d.type === 'gann_box' && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[0].y, sc[1].y), bot = Math.max(sc[0].y, sc[1].y);
      const w = right - left, h = bot - top;
      if (cfg.showFill !== false) {
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha * 0.8);
        ctx.fillRect(left, top, w, h); ctx.restore();
      }
      {
        const rx2 = Math.round(right) + 0.5, lx2 = Math.round(left) + 0.5;
        const ty2 = Math.round(top) + 0.5, by2 = Math.round(top + h) + 0.5;
        ctx.save();
        ctx.setLineDash(cfg.dash && cfg.dash !== 'solid' ? (cfg.dash === 'dotted' ? [1, 3] : [6, 4]) : []);
        if (cfg.borderTop !== false) { ctx.beginPath(); ctx.moveTo(lx2, ty2); ctx.lineTo(rx2, ty2); ctx.stroke(); }
        if (cfg.borderBottom !== false) { ctx.beginPath(); ctx.moveTo(lx2, by2); ctx.lineTo(rx2, by2); ctx.stroke(); }
        if (cfg.borderLeft !== false) { ctx.beginPath(); ctx.moveTo(lx2, ty2); ctx.lineTo(lx2, by2); ctx.stroke(); }
        if (cfg.borderRight !== false) { ctx.beginPath(); ctx.moveTo(rx2, ty2); ctx.lineTo(rx2, by2); ctx.stroke(); }
        ctx.restore();
      }
      ctx.save(); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      [0.25, 0.382, 0.5, 0.618, 0.75].forEach(r => {
        ctx.beginPath(); ctx.moveTo(left, top + h * r); ctx.lineTo(right, top + h * r); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(left + w * r, top); ctx.lineTo(left + w * r, bot); ctx.stroke();
      });
      // Gann 1x1, 2x1, 1x2 fans
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y);
      ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[0].y + (sc[1].y - sc[0].y) * 0.5);
      ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[0].x + (sc[1].x - sc[0].x) * 0.5, sc[1].y);
      ctx.stroke();
      ctx.restore();
    }

    // --- ALAT TAMBAHAN: FIB EXTRA / GANN / CYCLES ---
    else if (d.type === 'fib_time2' && sc.length >= 2) {
      const base = sc[1].x - sc[0].x;
      const ratios = [0, 0.382, 0.618, 1, 1.618, 2.618, 4.236];
      ctx.save(); ctx.font = "600 12.5px 'JetBrains Mono', monospace"; ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ratios.forEach(function (r) {
        const x = sc[0].x + base * r;
        if (x < -60 || x > plotW + 60) return;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke();
        ctx.fillText(Math.round(r * 100) + '%', x, 16);
      });
      ctx.restore();
    } else if (d.type === 'fib_circles' && sc.length >= 2) {
      const R = Math.hypot(sc[1].x - sc[0].x, sc[1].y - sc[0].y);
      [0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618].forEach(function (r) {
        ctx.beginPath(); ctx.arc(sc[0].x, sc[0].y, Math.max(2, R * r), 0, Math.PI * 2); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(sc[0].x - R, sc[0].y); ctx.lineTo(sc[0].x + R, sc[0].y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y - R); ctx.lineTo(sc[0].x, sc[0].y + R); ctx.stroke();
    } else if (d.type === 'fib_arcs' && sc.length >= 2) {
      const R = Math.hypot(sc[1].x - sc[0].x, sc[1].y - sc[0].y);
      const dir = Math.atan2(sc[1].y - sc[0].y, sc[1].x - sc[0].x);
      [0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach(function (r) {
        ctx.beginPath(); ctx.arc(sc[0].x, sc[0].y, Math.max(2, R * r), dir - Math.PI / 2, dir + Math.PI / 2); ctx.stroke();
      });
    } else if (d.type === 'fib_spiral' && sc.length >= 2) {
      const R0 = Math.max(3, Math.hypot(sc[1].x - sc[0].x, sc[1].y - sc[0].y) * 0.05);
      const ang0 = Math.atan2(sc[1].y - sc[0].y, sc[1].x - sc[0].x);
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 6; a += 0.08) {
        const rr = R0 * Math.pow(1.618, a / Math.PI);
        const px = sc[0].x + Math.cos(ang0 + a) * rr, py = sc[0].y + Math.sin(ang0 + a) * rr;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (d.type === 'fib_wedge' && sc.length >= 2) {
      const a = sc[1], b = sc[2] || { x: sc[1].x, y: sc[1].y - 80 };
      const e1 = extendLineCoords(sc[0].x, sc[0].y, a.x, a.y, false, true, plotW, plotH);
      const e2 = extendLineCoords(sc[0].x, sc[0].y, b.x, b.y, false, true, plotW, plotH);
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(e1.bx, e1.by); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(e2.bx, e2.by); ctx.stroke();
      [0.25, 0.382, 0.5, 0.618, 0.75].forEach(function (r) {
        const tx = a.x + (b.x - a.x) * r, ty = a.y + (b.y - a.y) * r;
        const ee = extendLineCoords(sc[0].x, sc[0].y, tx, ty, false, true, plotW, plotH);
        ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(ee.bx, ee.by); ctx.stroke();
      });
    } else if (d.type === 'pitchfan' && sc.length >= 2) {
      const w = sc[1].x - sc[0].x;
      const hgt = sc[1].y - sc[0].y;
      [-0.5, 0, 0.25, 0.5, 0.75, 1, 1.5].forEach(function (r) {
        const ty = sc[0].y + (hgt || 80) * (r === 0 ? 1 : r) * (r === 0 ? 1 : 1) * (r === 0 ? 1 : 1);
        const ee = extendLineCoords(sc[0].x, sc[0].y, sc[0].x + (w || 60), r === 0 ? sc[0].y + (hgt || 80) : sc[0].y + (hgt || 80) * r, false, true, plotW, plotH);
        ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(ee.bx, ee.by); ctx.stroke();
      });
    } else if ((d.type === 'gann_square' || d.type === 'gann_square_fixed') && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), top = Math.min(sc[0].y, sc[1].y);
      const w = Math.abs(sc[1].x - sc[0].x), h = Math.abs(sc[1].y - sc[0].y);
      const N = d.type === 'gann_square_fixed' ? 8 : 4;
      ctx.save(); ctx.lineWidth = 1;
      if (cfg.showFill !== false) { ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha * 0.6); ctx.fillRect(left, top, w, h); }
      ctx.strokeRect(left, top, w, h);
      for (let i = 1; i < N; i++) {
        ctx.beginPath(); ctx.moveTo(left + w * i / N, top); ctx.lineTo(left + w * i / N, top + h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(left, top + h * i / N); ctx.lineTo(left + w, top + h * i / N); ctx.stroke();
      }
      ctx.setLineDash([4, 3]);
      for (let i = 1; i < N; i++) {
        ctx.beginPath(); ctx.moveTo(left, top + h); ctx.lineTo(left + w * i / N, top); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left + w * i / N, top + h); ctx.stroke();
      }
      ctx.restore();
    } else if (d.type === 'gann_fan' && sc.length >= 2) {
      const angs = [88, 71.5, 63.4, 56.3, 45, 33.7, 26.5, 18.4, 7.1];
      ctx.save();
      angs.forEach(function (a) {
        const rad = a * Math.PI / 180;
        const ex = sc[0].x + Math.cos(rad) * plotW * 1.5;
        const ey = sc[0].y - Math.sin(rad) * plotW * 1.5;
        const ee = extendLineCoords(sc[0].x, sc[0].y, ex, ey, false, true, plotW, plotH);
        ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(ee.bx, ee.by); ctx.stroke();
      });
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y); ctx.stroke();
    } else if (d.type === 'cyclic_lines' && sc.length >= 2) {
      const step = Math.max(6, Math.abs(sc[1].x - sc[0].x));
      ctx.save(); ctx.lineWidth = Math.max(1, lw - 0.8);
      for (let x = sc[0].x; x <= plotW; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke(); }
      for (let x = sc[0].x - step; x >= 0; x -= step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke(); }
      ctx.restore();
    } else if (d.type === 'time_cycles' && sc.length >= 2) {
      const dt = Math.max(1, Math.abs(sc[1].t - sc[0].t));
      const t0 = Math.min(sc[0].t, sc[1].t);
      ctx.save(); ctx.lineWidth = Math.max(1, lw - 0.8);
      for (let k = -30; k <= 60; k++) {
        const x = utcToX(t0 + dt * k);
        if (x == null || x < -5 || x > plotW + 5) continue;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke();
      }
      ctx.restore();
    } else if (d.type === 'sine_line' && sc.length >= 2) {
      const amp = Math.abs(sc[1].y - sc[0].y) || 40;
      const len = Math.max(20, Math.abs(sc[1].x - sc[0].x)) * 2;
      ctx.beginPath();
      for (let x = 0; x <= plotW; x += 3) {
        const y = sc[0].y - amp * Math.sin(((x - sc[0].x) / len) * Math.PI * 2);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // --- HARMONIC PATTERNS & ELLIOTT WAVES ---
    else if ((d.type === 'xabcd' || d.type === 'abcd' || d.type === 'head_shoulders' || d.type === 'elliott_5' || d.type === 'elliott_abc'
              || d.type === 'cypher' || d.type === 'three_drives' || d.type === 'elliott_tri' || d.type === 'elliott_wxy' || d.type === 'elliott_wxyz') && sc.length >= 2) {
      const labelsMap = {
        xabcd: ['X', 'A', 'B', 'C', 'D'],
        abcd: ['A', 'B', 'C', 'D'],
        cypher: ['X', 'A', 'B', 'C', 'D'],
        head_shoulders: ['L0', 'LS', 'N1', 'HEAD', 'N2', 'RS', 'R0'],
        elliott_5: ['(0)', '(1)', '(2)', '(3)', '(4)', '(5)'],
        elliott_abc: ['(0)', '(A)', '(B)', '(C)'],
        elliott_tri: ['(0)', '(A)', '(B)', '(C)', '(D)', '(E)'],
        elliott_wxy: ['(0)', '(W)', '(X)', '(Y)', '(X)', '(Y)'],
        elliott_wxyz: ['(0)', '(W)', '(X)', '(Y)', '(X)', '(Y)', '(Z)', '(Z)'],
        three_drives: ['(0)', '(1)', '(2)', '(3)', '(4)', '(5)']
      }[d.type];

      if ((d.type === 'xabcd' || d.type === 'cypher') && sc.length >= 3 && cfg.showFill !== false) {
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha + 0.05);
        ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y); ctx.lineTo(sc[2].x, sc[2].y); ctx.closePath(); ctx.fill();
        if (sc.length >= 5) {
          ctx.beginPath(); ctx.moveTo(sc[2].x, sc[2].y); ctx.lineTo(sc[3].x, sc[3].y); ctx.lineTo(sc[4].x, sc[4].y); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      if (d.type === 'head_shoulders' && sc.length >= 5) {
        // Extended Neckline through N1 (sc[2]) & N2 (sc[4])
        const nl = extendLineCoords(sc[2].x, sc[2].y, sc[4].x, sc[4].y, true, true);
        ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = '#f59e0b';
        ctx.beginPath(); ctx.moveTo(nl.ax, nl.ay); ctx.lineTo(nl.bx, nl.by); ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      sc.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.stroke();

      // Dashed ratio connectors for XABCD / ABCD
      if ((d.type === 'xabcd' || d.type === 'abcd') && sc.length >= 3) {
        ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.1;
        for (let i = 0; i + 2 < sc.length; i++) {
          const r = Math.abs(sc[i+2].price - sc[i+1].price) / Math.max(0.01, Math.abs(sc[i+1].price - sc[i].price));
          ctx.beginPath(); ctx.moveTo(sc[i].x, sc[i].y); ctx.lineTo(sc[i+2].x, sc[i+2].y); ctx.stroke();
          drawPill(ctx, r.toFixed(3), (sc[i].x + sc[i+2].x) / 2, (sc[i].y + sc[i+2].y) / 2, 'rgba(15,23,42,0.88)', '#70f1ff', 'center', 10);
        }
        ctx.restore();
      }

      sc.forEach((p, i) => {
        const prevY = i > 0 ? sc[i-1].y : p.y + 10;
        const offsetY = p.y <= prevY ? -15 : 15;
        drawPill(ctx, labelsMap[i] || String(i), p.x, p.y + offsetY, hexToRgba(col, 0.92), '#fff', 'center', 10.5);
      });
    }

    // --- LONG & SHORT POSITION (PERSIS TRADINGVIEW) ---
    else if ((d.type === 'long' || d.type === 'short') && sc.length >= 4) {
      const isLong = d.type === 'long';
      const left = Math.min(sc[0].x, sc[1].x), w = Math.max(30, Math.abs(sc[1].x - sc[0].x));
      const right = left + w;
      const entryP = sc[0].price, tpP = sc[2].price, slP = sc[3].price;
      const yEntry = sc[0].y, yTp = sc[2].y, ySl = sc[3].y;
      const tpCol = cfg.tpColor || '#089981', slCol = cfg.slColor || '#f23645';
      const tpTopY = Math.min(yEntry, yTp), tpHz = Math.abs(yTp - yEntry);
      const slTopY = Math.min(yEntry, ySl), slHz = Math.abs(ySl - yEntry);
      const slBotY = Math.max(yEntry, ySl);
      const fillA = (cfg.fillOpacity != null) ? cfg.fillOpacity : 0.18;
      const brdA = (cfg.borderOpacity != null) ? cfg.borderOpacity : 0.55;

      ctx.save();
      ctx.setLineDash([]);

      // fill zona (transparansi ikut pengaturan cfg.fillOpacity)
      ctx.fillStyle = hexToRgba(tpCol, fillA);
      ctx.fillRect(left, tpTopY, w, tpHz);
      ctx.fillStyle = hexToRgba(slCol, fillA);
      ctx.fillRect(left, slTopY, w, slHz);
      // border per sisi (bisa diatur: Top/Bottom/Left/Right)
      ctx.lineWidth = 1;
      const boxTopY = Math.min(tpTopY, slTopY), boxBotY = Math.max(tpTopY + tpHz, slTopY + slHz);
      const topCol = (tpTopY <= slTopY) ? tpCol : slCol;
      const botCol = ((slTopY + slHz) >= (tpTopY + tpHz)) ? slCol : tpCol;
      const sideLine = function (x1, y1, x2, y2, col) {
        ctx.strokeStyle = hexToRgba(col, brdA);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      };
      const lx = Math.round(left) + 0.5, rx = Math.round(right) - 0.5;
      if (cfg.borderTop === true) sideLine(lx - 0.5, Math.round(boxTopY) + 0.5, rx + 0.5, Math.round(boxTopY) + 0.5, topCol);
      if (cfg.borderBottom === true) sideLine(lx - 0.5, Math.round(boxBotY) + 0.5, rx + 0.5, Math.round(boxBotY) + 0.5, botCol);
      if (cfg.borderLeft === true) {
        sideLine(lx, tpTopY + 0.5, lx, tpTopY + tpHz + 0.5, tpCol);
        sideLine(lx, slTopY + 0.5, lx, slTopY + slHz + 0.5, slCol);
      }
      if (cfg.borderRight === true) {
        sideLine(rx, tpTopY + 0.5, rx, tpTopY + tpHz + 0.5, tpCol);
        sideLine(rx, slTopY + 0.5, rx, slTopY + slHz + 0.5, slCol);
      }
      // garis entry (warna & tampil bisa diatur di Settings)
      if (cfg.showEntryLine !== false) {
        ctx.strokeStyle = cfg.entryColor || 'rgba(226,232,240,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, Math.round(yEntry) + 0.5);
        ctx.lineTo(right, Math.round(yEntry) + 0.5);
        ctx.stroke();
      }

      // ===== efek "running" khas TradingView: segitiga area P&L antara garis entry ↔ garis trade (entry → harga sekarang/exit) =====
      // Closed (TP/SL kena): garis trade = entry → titik TP/SL, segitiga di-shade di zona yg kena, label "Closed P&L".
      // Running: garis trade = entry → harga candle terakhir, segitiga ikut memanjang & berubah warna (hijau untung / merah rugi).
      let tradeEndX = null, tradeHit = null, tradeExitP = null, tradeExitT = null;
      try {
        const active = TN.getActiveCandles() || [];
        const tEntry = d.points[0].t, tRight = d.points[1].t;
        if (active.length) {
          let i0 = bsearchLE(active, tEntry); if (i0 < 0) i0 = 0;
          for (let i = i0; i < active.length; i++) {
            const b = active[i];
            if (tRight && b[0] > tRight) break;
            if (isLong) {
              if (b[2] >= tpP) { tradeHit = 'tp'; tradeExitP = tpP; tradeExitT = b[0]; break; }
              if (b[3] <= slP) { tradeHit = 'sl'; tradeExitP = slP; tradeExitT = b[0]; break; }
            } else {
              if (b[3] <= tpP) { tradeHit = 'tp'; tradeExitP = tpP; tradeExitT = b[0]; break; }
              if (b[2] >= slP) { tradeHit = 'sl'; tradeExitP = slP; tradeExitT = b[0]; break; }
            }
          }
          if (tradeHit) tradeEndX = utcToX(tradeExitT);
          else {
            const lb = active[active.length - 1];
            if (lb[0] >= tEntry) { tradeExitT = lb[0]; tradeExitP = lb[4]; tradeEndX = utcToX(lb[0]); }
          }
        }
      } catch (e) {}
      if (tradeEndX != null && tradeExitP != null) {
        const sx = Math.max(left + 1, Math.min(right, tradeEndX));
        let yEx = priceToY(tradeExitP);
        if (yEx != null && sx - left > 1) {
          yEx = Math.max(boxTopY, Math.min(boxBotY, yEx));
          const inProfit = (tradeExitP - entryP) * (isLong ? 1 : -1) >= 0;
          const zoneCol = inProfit ? tpCol : slCol;
          // shading = area P&L yang SUDAH tercapai: dari garis entry sampai level harga exit/sekarang,
          // sepanjang waktu entry → sekarang (running) / entry → exit (closed). Persis TradingView:
          // harga baru sampai setengah target → shading juga baru setengah jalan, bukan penuh sampai bawah.
          const sw = sx - left;
          const yLo = Math.min(yEntry, yEx), yHi = Math.max(yEntry, yEx);
          ctx.save();
          if (yHi - yLo > 0.5 && sw > 1) {
            ctx.fillStyle = hexToRgba(zoneCol, fillA);
            ctx.fillRect(left, yLo, sw, yHi - yLo);
          }
          // garis trade putus-putus dari entry ke titik exit/now
          ctx.setLineDash([2.5, 3]);
          ctx.strokeStyle = tradeHit ? 'rgba(148,163,184,0.95)' : hexToRgba(zoneCol, 0.95);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(left, yEntry);
          ctx.lineTo(sx, yEx);
          ctx.stroke();
          ctx.setLineDash([]);
          if (tradeHit) {
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.arc(sx, yEx, 2.4, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }

      // kalkulasi
      const reward = Math.abs(tpP - entryP);
      const risk   = Math.max(1e-8, Math.abs(entryP - slP));
      const rr     = (reward / risk).toFixed(2);
      const acc    = Number(cfg.accountSize) || 10000;
      const rVal   = Number(cfg.riskVal) || 1;
      const riskUsd = cfg.riskMode === 'usd' ? rVal : (acc * rVal / 100);
      const lots   = (riskUsd / (risk * 100));
      const profUsd = riskUsd * (reward / risk);
      const isX = isXauLocal();
      const fmtP = fmtDrawPrice;
      const pct = function (mv) { return entryP ? ((mv / Math.abs(entryP)) * 100).toFixed(2) : '0.00'; };
      const pts = function (mv) { return Math.round(mv * 100).toLocaleString('en-US'); };
      const fmtNum = function (v) {
        const a = Math.abs(v);
        if (a >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
        if (a >= 100) return v.toFixed(2).replace(/\.00$/, '');
        if (a >= 1) return v.toFixed(2).replace(/0$/, '');
        return v.toFixed(3);
      };
      let lastClose = null;
      try {
        const rc = window.TN && TN.state && TN.state.rawCandles;
        if (rc && rc.length) lastClose = rc[rc.length - 1][4];
      } catch (e) {}
      const qty = (isX && cfg.showLotCalc !== false) ? lots : 1;
      let pnl = lastClose != null ? ((lastClose - entryP) * (isLong ? 1 : -1) * qty * (isX ? 100 : 1)) : 0;
      if (tradeHit && tradeExitP != null) pnl = (tradeExitP - entryP) * (isLong ? 1 : -1) * qty * (isX ? 100 : 1);

      // ===== chip responsif: teks menyesuaikan lebar kotak / ukuran pane =====
      const availW = Math.max(72, Math.min(Math.max(w, 88), plotW - left - 6));
      const FONT_BIG = "600 12.5px 'Inter', 'Segoe UI', sans-serif";
      const FONT_SM = "600 11.5px 'Inter', 'Segoe UI', sans-serif";
      function measureLines(lines, font) {
        ctx.font = font;
        let tw = 0;
        lines.forEach(function (ln) { tw = Math.max(tw, ctx.measureText(ln).width); });
        return tw;
      }
      function pickVariant(variants) {
        for (let i = 0; i < variants.length; i++) {
          const v = variants[i];
          if (measureLines(v.lines, v.font || FONT_BIG) <= availW - 12) return v;
        }
        return variants[variants.length - 1];
      }
      function tvChip(x, y, variant, bg, alignTop, center) {
        const lines = variant.lines;
        const fs = variant.font || FONT_BIG;
        ctx.font = fs;
        let tw = 0;
        lines.forEach(function (ln) { tw = Math.max(tw, ctx.measureText(ln).width); });
        const padX = 8, padY = 4, lh = 16;
        let cw = Math.ceil(tw + padX * 2);
        const maxW = Math.max(40, plotW - 6);
        if (cw > maxW) cw = maxW;
        const ch = lines.length * lh + padY * 2 - 1;
        let cy = alignTop ? y : (y - ch);
        // TradingView: label Target/Stop & info selalu di tengah horizontal kotak
        let cx = center ? Math.round(left + (w - cw) / 2) : x;
        // Kalau kotaknya di luar area tampak, JANGAN paksa chip masuk ke layar (bikin label nyangkut di tepi);
        // cukup gambar yang memang kelihatan di area plot.
        if (cx + cw < 2 || cx > plotW - 2 || cy + ch < 2 || cy > plotH - 2) return 0;
        cy = Math.max(2, Math.min(cy, plotH - ch - 2));
        ctx.save();
        ctx.fillStyle = bg;
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 4); ctx.fill(); }
        else ctx.fillRect(cx, cy, cw, ch);
        ctx.beginPath(); ctx.rect(cx, cy, cw, ch); ctx.clip();
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        lines.forEach(function (ln, i) {
          let t = ln;
          if (ctx.measureText(t).width > cw - padX * 2) {
            while (t.length > 1 && ctx.measureText(t + '…').width > cw - padX * 2) t = t.slice(0, -1);
            t += '…';
          }
          ctx.fillText(t, cx + padX, cy + padY + lh * i + lh / 2);
        });
        ctx.restore();
        return ch;
      }

      const tAmt = fmtNum(isX && cfg.showLotCalc !== false ? profUsd : reward);
      const sAmt = fmtNum(isX && cfg.showLotCalc !== false ? riskUsd : risk);
      const tpVariants = [
        { lines: ['Target: ' + fmtNum(reward) + ' (' + pct(reward) + '%) ' + pts(reward) + ', Amount: ' + tAmt] },
        { lines: ['Target: ' + fmtNum(reward) + ' (' + pct(reward) + '%)', pts(reward) + ' pts · ' + tAmt] },
        { lines: ['Target: ' + fmtNum(reward) + ' (' + pct(reward) + '%)'] },
        { lines: ['Target: ' + fmtNum(reward) + ' (' + pct(reward) + '%)'], font: FONT_SM },
        { lines: ['Target ' + fmtNum(reward)], font: FONT_SM },
        { lines: ['TP ' + fmtNum(reward)], font: FONT_SM }
      ];
      const slVariants = [
        { lines: ['Stop: ' + fmtNum(risk) + ' (' + pct(risk) + '%) ' + pts(risk) + ', Amount: ' + sAmt] },
        { lines: ['Stop: ' + fmtNum(risk) + ' (' + pct(risk) + '%)', pts(risk) + ' pts · ' + sAmt] },
        { lines: ['Stop: ' + fmtNum(risk) + ' (' + pct(risk) + '%)'] },
        { lines: ['Stop: ' + fmtNum(risk) + ' (' + pct(risk) + '%)'], font: FONT_SM },
        { lines: ['Stop ' + fmtNum(risk)], font: FONT_SM },
        { lines: ['SL ' + fmtNum(risk)], font: FONT_SM }
      ];
      const qtyTxt = (isX && cfg.showLotCalc !== false ? lots.toFixed(3) : '1');
      const pnlT = fmtNum(pnl);
      const pnlLab = tradeHit ? 'Closed P&L: ' : 'Open PnL: ';
      const infoVariants = [
        { lines: [pnlLab + pnlT + ', Qty: ' + qtyTxt, 'Risk/Reward ratio: ' + rr] },
        { lines: [pnlLab + pnlT, 'Qty: ' + qtyTxt + ' · R:R ' + rr] },
        { lines: [(tradeHit ? 'Closed ' : 'PnL ') + pnlT + ' · Qty ' + qtyTxt, 'R:R ' + rr], font: FONT_SM },
        { lines: [(tradeHit ? 'Closed ' : 'PnL ') + pnlT, 'R:R ' + rr], font: FONT_SM }
      ];

      const boxVisible = (right > 0 && left < plotW && (tpTopY + tpHz) > 0 && slTopY < plotH);
      const showChips = cfg.showChips !== false && boxVisible;
      if (showChips) {
        const tpAbove = tpTopY < slTopY;
        const tvv = pickVariant(tpVariants);
        const tvH = tvv.lines.length * 16 + 7;
        if (tpAbove) tvChip(0, tpTopY - tvH - 3, tvv, tpCol, false, true);
        else tvChip(0, tpTopY + tpHz + 3, tvv, tpCol, true, true);

        const slAbove = slTopY < tpTopY;
        const svv = pickVariant(slVariants);
        const svH = svv.lines.length * 16 + 7;
        if (slAbove) tvChip(0, slTopY - svH - 3, svv, slCol, false, true);
        else tvChip(0, slTopY + slHz + 3, svv, slCol, true, true);
      }

      const boxTop2 = Math.min(tpTopY, slTopY), boxBot2 = Math.max(tpTopY + tpHz, slTopY + slHz);
      const boxH2 = boxBot2 - boxTop2;
      const infoBg = isLong ? 'rgba(15, 66, 56, 0.92)' : 'rgba(74, 22, 30, 0.92)';
      if (showChips) {
        const iv = pickVariant(infoVariants);
        const ivH = iv.lines.length * 16 + 7;
        if (boxH2 >= ivH + 10) {
          let top = yEntry - ivH - 2;  // nempel di atas garis entry, seperti TradingView
          top = Math.max(boxTop2 + 2, Math.min(top, boxBot2 - ivH - 2));
          tvChip(0, top, iv, infoBg, true, true);
        } else if (boxH2 >= 20) {
          tvChip(0, boxTop2 + 2, { lines: ['PnL ' + pnlT + ' · R:R ' + rr], font: FONT_SM }, infoBg, true, true);
        }
      }

      ctx.restore();
    }

    // --- RULERS (PRICE RANGE, DATE RANGE, 2-WAY MEASURE) ---
    else if (['measure', 'price_range', 'date_range'].includes(d.type) && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      const left = Math.min(p1.x, p2.x), w = Math.max(4, Math.abs(p2.x - p1.x));
      const top = Math.min(p1.y, p2.y), h = Math.max(4, Math.abs(p2.y - p1.y));
      const diff = p2.price - p1.price;
      const pct = p1.price ? (diff / p1.price) * 100 : 0;
      const ptsCount = Math.round(Math.abs(diff) * 100).toLocaleString('en-US');
      const l1 = utcToLogical(p1.t), l2 = utcToLogical(p2.t);
      const bars = (l1 != null && l2 != null) ? Math.abs(Math.round(l2 - l1)) : 0;
      const durMin = Math.round(Math.abs(p2.t - p1.t) / 60);
      const durStr = durMin >= 1440 ? `${(durMin / 1440).toFixed(1)}h` : (durMin >= 60 ? `${(durMin / 60).toFixed(1)}j` : `${durMin}m`);
      const mCol = diff >= 0 ? '#31c7e8' : '#ef4444';

      ctx.setLineDash([]);
      ctx.fillStyle = hexToRgba(mCol, 0.16);
      ctx.strokeStyle = mCol; ctx.lineWidth = 1.5;
      ctx.fillRect(left, top, w, h); ctx.strokeRect(left, top, w, h);

      const mx = left + w / 2, my = top + h / 2;
      ctx.beginPath();
      if (d.type !== 'date_range') { ctx.moveTo(mx, p1.y); ctx.lineTo(mx, p2.y); }
      if (d.type !== 'price_range') { ctx.moveTo(p1.x, my); ctx.lineTo(p2.x, my); }
      ctx.stroke();

      const dpStr = fmtDeltaPrice(diff);
      const ptsStr = isXauLocal() ? ` · ${ptsCount} pts` : '';
      let txt = `${dpStr} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)${ptsStr} · ${bars} bar (${durStr})`;
      if (d.type === 'price_range') txt = `${dpStr} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)${ptsStr}`;
      if (d.type === 'date_range')  txt = `${bars} bar · Durasi ${durStr}`;
      drawPill(ctx, txt, mx, p2.y < p1.y ? top - 14 : top + h + 14, 'rgba(15,23,42,0.95)', '#70f1ff', 'center');
    }

    // --- FORECASTING TOOLS: POSITION FORECAST, BARS PATTERN, GHOST FEED, SECTOR ---
    else if (d.type === 'forecast' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      const diff = p2.price - p1.price;
      const pct = p1.price ? (diff / p1.price) * 100 : 0;
      const isUp = diff >= 0;
      const fCol = isUp ? '#089981' : '#f23645';
      const l1 = utcToLogical(p1.t), l2 = utcToLogical(p2.t);
      const bars = (l1 != null && l2 != null) ? Math.abs(Math.round(l2 - l1)) : 0;

      ctx.save();
      ctx.fillStyle = hexToRgba(fCol, 0.14);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y - 18);
      ctx.lineTo(p2.x, p2.y + 18);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = fCol;
      ctx.lineWidth = lw;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(ctx, p1.x, p1.y, p2.x, p2.y, fCol, lw);
      ctx.restore();

      const lbl = `Forecast ${fmtDeltaPrice(diff)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%) · ${bars} bar`;
      drawPill(ctx, lbl, p2.x, isUp ? p2.y - 18 : p2.y + 18, 'rgba(12,17,29,0.94)', isUp ? '#2dd4bf' : '#fb7185', 'center', 10.5);
    }

    else if (d.type === 'bars_pattern' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      const active = TN.getActiveCandles();
      const l1 = utcToLogical(p1.t), l2 = utcToLogical(p2.t);
      if (active.length >= 2 && l1 != null && l2 != null) {
        const iA = Math.max(0, Math.min(active.length - 1, Math.round(Math.min(l1, l2))));
        const iB = Math.max(0, Math.min(active.length - 1, Math.round(Math.max(l1, l2))));
        const cnt = Math.max(1, iB - iA + 1);
        const baseO = active[iA][1];
        const dPrice = p2.price - p1.price;
        const dxStep = (p2.x - p1.x) / Math.max(1, cnt - 1 || 1);
        const bw = Math.max(2, Math.min(18, Math.abs(dxStep) * 0.68));
        ctx.save();
        ctx.globalAlpha = 0.72;
        for (let k = 0; k < cnt && k < 120; k++) {
          const row = active[iA + k];
          const px = p1.x + k * dxStep;
          const yO = priceToY(row[1] - baseO + p1.price + dPrice * 0);
          const yH = priceToY(row[2] - baseO + p1.price);
          const yL = priceToY(row[3] - baseO + p1.price);
          const yC = priceToY(row[4] - baseO + p1.price);
          if (yO == null || yH == null || yL == null || yC == null) continue;
          const isUp = row[4] >= row[1];
          const cBar = isUp ? '#31c7e8' : '#a855f7';
          ctx.strokeStyle = cBar; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(px, yH); ctx.lineTo(px, yL); ctx.stroke();
          ctx.fillStyle = cBar;
          ctx.fillRect(px - bw / 2, Math.min(yO, yC), bw, Math.max(1.5, Math.abs(yC - yO)));
        }
        ctx.restore();
        drawPill(ctx, `Bars Pattern (${cnt} bar)`, (p1.x + p2.x) / 2, Math.min(p1.y, p2.y) - 14, 'rgba(12,17,29,0.9)', '#70f1ff', 'center', 10);
      }
    }

    else if (d.type === 'ghost_feed' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      const count = 14;
      const dx = (p2.x - p1.x) / count;
      const dy = (p2.y - p1.y) / count;
      const amp = Math.max(8, Math.abs(p2.y - p1.y) * 0.22);
      const bw = Math.max(3, Math.min(12, Math.abs(dx) * 0.62));
      ctx.save();
      ctx.globalAlpha = 0.68;
      let prevCy = p1.y;
      for (let k = 0; k < count; k++) {
        const wave = Math.sin(k * 1.45) * 0.55 + Math.cos(k * 2.3) * 0.45;
        const nextCy = p1.y + (k + 1) * dy + wave * amp * 0.35;
        const px = p1.x + (k + 0.5) * dx;
        const isUp = nextCy <= prevCy;
        const cBar = isUp ? '#2dd4bf' : '#fb7185';
        const wickPad = Math.max(4, amp * 0.22);
        ctx.strokeStyle = cBar; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(px, Math.min(prevCy, nextCy) - wickPad); ctx.lineTo(px, Math.max(prevCy, nextCy) + wickPad); ctx.stroke();
        ctx.fillStyle = cBar;
        ctx.fillRect(px - bw / 2, Math.min(prevCy, nextCy), bw, Math.max(2, Math.abs(nextCy - prevCy)));
        prevCy = nextCy;
      }
      ctx.restore();
      drawPill(ctx, `Ghost Feed`, (p1.x + p2.x) / 2, Math.min(p1.y, p2.y) - 16, 'rgba(12,17,29,0.9)', '#70f1ff', 'center', 10);
    }

    else if (d.type === 'sector' && sc.length >= 2) {
      const c = sc[0], p1 = sc[1], p2 = sc[2] || { x: p1.x + 40, y: p1.y - 40 };
      const r = Math.max(12, Math.hypot(p1.x - c.x, p1.y - c.y));
      const a1 = Math.atan2(p1.y - c.y, p1.x - c.x);
      const a2 = Math.atan2(p2.y - c.y, p2.x - c.x);
      let deg = ((a1 - a2) * 180 / Math.PI);
      while (deg < 0) deg += 360;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.arc(c.x, c.y, r, a1, a2, true);
      ctx.closePath();
      if (cfg.showFill !== false) {
        ctx.fillStyle = hexToRgba(fillCol, fillAlpha + 0.04);
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, `${deg.toFixed(1)}°`, c.x + Math.cos((a1 + a2) / 2) * (r * 0.55), c.y + Math.sin((a1 + a2) / 2) * (r * 0.55), 'rgba(12,17,29,0.9)', '#70f1ff', 'center', 10);
    }

    // --- ANCHORED VWAP (AVWAP) ---
    else if (d.type === 'avwap' && sc.length >= 1) {
      const active = TN.getActiveCandles();
      const lA = utcToLogical(sc[0].t);
      if (active.length >= 2 && lA != null) {
        const i0 = Math.max(0, Math.min(active.length - 1, Math.round(lA)));
        let cumPV = 0, cumV = 0, lastVwap = null;
        ctx.save();
        ctx.strokeStyle = col || '#31c7e8';
        ctx.lineWidth = Math.max(1.8, lw);
        ctx.beginPath();
        let started = false;
        for (let i = i0; i < active.length; i++) {
          const r = active[i];
          const hlc3 = (r[2] + r[3] + r[4]) / 3;
          const vol = r[5] > 0 ? r[5] : 1;
          cumPV += hlc3 * vol;
          cumV += vol;
          const vw = cumPV / cumV;
          lastVwap = vw;
          const px = logicalToXSafe(i), py = priceToY(vw);
          if (px == null || py == null) continue;
          if (!started) { ctx.moveTo(px, py); started = true; }
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        // Anchor vertical marker dot
        const ax = logicalToXSafe(i0), ay = priceToY((active[i0][2] + active[i0][3] + active[i0][4]) / 3);
        if (ax != null && ay != null) {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath(); ctx.arc(ax, ay, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        if (lastVwap != null) {
          const ly = priceToY(lastVwap);
          if (ly != null) drawPill(ctx, `AVWAP ${fmtDrawPrice(lastVwap)}`, plotW - 6, ly - 11, 'rgba(12,17,29,0.92)', col || '#70f1ff', 'right', 10);
        }
      }
    }

    // --- VOLUME PROFILE TOOLS: FIXED RANGE (FRVP) & ANCHORED (AVP) WITH POC / VAH / VAL ---
    else if ((d.type === 'frvp' && sc.length >= 2) || (d.type === 'avp' && sc.length >= 1)) {
      const active = TN.getActiveCandles();
      if (active.length >= 2) {
        const lA = utcToLogical(sc[0].t);
        const lB = d.type === 'avp' ? (active.length - 1) : utcToLogical(sc[1].t);
        if (lA != null && lB != null) {
          const i0 = Math.max(0, Math.min(active.length - 1, Math.round(Math.min(lA, lB))));
          const i1 = Math.max(0, Math.min(active.length - 1, Math.round(Math.max(lA, lB))));
          if (i1 >= i0) {
            let lo = Infinity, hi = -Infinity;
            for (let i = i0; i <= i1; i++) {
              if (active[i][3] < lo) lo = active[i][3];
              if (active[i][2] > hi) hi = active[i][2];
            }
            const span = hi - lo;
            if (isFinite(span) && span > 0) {
              const rows = Math.max(12, Math.min(96, Math.round(cfg.vpRows || 36)));
              const vaPct = Math.max(10, Math.min(95, Number(cfg.vpVaPct || 70)));
              const step = span / rows;
              const buyVol = new Float64Array(rows);
              const sellVol = new Float64Array(rows);
              for (let i = i0; i <= i1; i++) {
                const row = active[i];
                const vol = row[5] > 0 ? row[5] : Math.max(1, (row[2] - row[3]) * 100);
                const rng = Math.max(1e-9, row[2] - row[3]);
                const clv = Math.max(0.12, Math.min(0.88, (row[4] - row[3]) / rng));
                const b0 = Math.max(0, Math.min(rows - 1, Math.floor((row[3] - lo) / step)));
                const b1 = Math.max(0, Math.min(rows - 1, Math.floor((row[2] - lo) / step)));
                const cnt = Math.max(1, b1 - b0 + 1);
                for (let k = b0; k <= b1; k++) {
                  buyVol[k] += (vol / cnt) * clv;
                  sellVol[k] += (vol / cnt) * (1 - clv);
                }
              }
              const tot = new Float64Array(rows);
              let maxV = 0, pocIdx = 0, totalV = 0;
              for (let k = 0; k < rows; k++) {
                tot[k] = buyVol[k] + sellVol[k];
                totalV += tot[k];
                if (tot[k] > maxV) { maxV = tot[k]; pocIdx = k; }
              }
              if (maxV > 0) {
                const targetV = totalV * (vaPct / 100);
                let acc = tot[pocIdx], loIdx = pocIdx, hiIdx = pocIdx;
                while (acc < targetV && (loIdx > 0 || hiIdx < rows - 1)) {
                  const upV = hiIdx < rows - 1 ? tot[hiIdx + 1] : -1;
                  const dnV = loIdx > 0 ? tot[loIdx - 1] : -1;
                  if (upV >= dnV) { hiIdx++; acc += tot[hiIdx]; }
                  else { loIdx--; acc += tot[loIdx]; }
                }
                const pocP = lo + (pocIdx + 0.5) * step;
                const vahP = lo + (hiIdx + 1) * step;
                const valP = lo + loIdx * step;
                const xLeft = logicalToXSafe(i0);
                const xRight = d.type === 'avp' ? Math.max(xLeft + 120, logicalToXSafe(i1)) : logicalToXSafe(i1);
                const yTop = priceToY(hi), yBot = priceToY(lo);
                const yPoc = priceToY(pocP), yVah = priceToY(vahP), yVal = priceToY(valP);

                if (xLeft != null && xRight != null && yTop != null && yBot != null) {
                  const boxW = Math.max(18, xRight - xLeft);
                  const maxHistW = Math.min(boxW * 0.85, 220);

                  // Range vertical boundary guides
                  ctx.save();
                  ctx.setLineDash([4, 4]);
                  ctx.lineWidth = 1;
                  ctx.strokeStyle = d.type === 'avp' ? 'rgba(245,158,11,0.55)' : 'rgba(49,199,232,0.45)';
                  ctx.beginPath(); ctx.moveTo(xLeft, yTop); ctx.lineTo(xLeft, yBot); ctx.stroke();
                  if (d.type === 'frvp') {
                    ctx.beginPath(); ctx.moveTo(xRight, yTop); ctx.lineTo(xRight, yBot); ctx.stroke();
                  }
                  // Value Area background band
                  if (yVah != null && yVal != null) {
                    ctx.setLineDash([]);
                    ctx.fillStyle = 'rgba(49,199,232,0.06)';
                    ctx.fillRect(xLeft, Math.min(yVah, yVal), boxW, Math.abs(yVal - yVah));
                  }
                  ctx.restore();

                  // Horizontal Buy/Sell Profile Bars
                  for (let k = 0; k < rows; k++) {
                    if (tot[k] <= 0) continue;
                    const yT = priceToY(lo + (k + 1) * step), yB = priceToY(lo + k * step);
                    if (yT == null || yB == null) continue;
                    const bh = Math.max(1.5, Math.abs(yB - yT) - 0.8);
                    const fullW = (tot[k] / maxV) * maxHistW;
                    const buyW = fullW * (buyVol[k] / tot[k]);
                    const sellW = fullW - buyW;
                    const inVA = k >= loIdx && k <= hiIdx;
                    const isPoc = k === pocIdx;
                    ctx.fillStyle = isPoc ? 'rgba(245,158,11,0.88)' : (inVA ? 'rgba(8,153,129,0.58)' : 'rgba(8,153,129,0.22)');
                    ctx.fillRect(xLeft, Math.min(yT, yB), buyW, bh);
                    ctx.fillStyle = isPoc ? 'rgba(251,191,36,0.72)' : (inVA ? 'rgba(242,54,69,0.52)' : 'rgba(242,54,69,0.20)');
                    ctx.fillRect(xLeft + buyW, Math.min(yT, yB), sellW, bh);
                  }

                  const extEnd = cfg.extendRight ? plotW : Math.min(plotW, xRight);
                  // VAH & VAL
                  ctx.save();
                  ctx.setLineDash([3, 3]);
                  ctx.lineWidth = 1.1;
                  ctx.strokeStyle = 'rgba(49,199,232,0.72)';
                  if (yVah != null) {
                    ctx.beginPath(); ctx.moveTo(xLeft, yVah); ctx.lineTo(extEnd, yVah); ctx.stroke();
                    drawPill(ctx, `VAH ${fmtDrawPrice(vahP)}`, xLeft + 6, yVah - 9, 'rgba(12,17,29,0.88)', '#70f1ff', 'left', 9.5);
                  }
                  if (yVal != null) {
                    ctx.beginPath(); ctx.moveTo(xLeft, yVal); ctx.lineTo(extEnd, yVal); ctx.stroke();
                    drawPill(ctx, `VAL ${fmtDrawPrice(valP)}`, xLeft + 6, yVal + 9, 'rgba(12,17,29,0.88)', '#70f1ff', 'left', 9.5);
                  }
                  ctx.restore();

                  // Golden POC Line + Badge
                  if (yPoc != null) {
                    ctx.save();
                    ctx.setLineDash([6, 3]);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(xLeft, yPoc); ctx.lineTo(extEnd, yPoc); ctx.stroke();
                    ctx.restore();
                    drawPill(ctx, `${d.type === 'avp' ? 'AVP ' : ''}POC ${fmtDrawPrice(pocP)}`, Math.min(plotW - 6, extEnd - 4), yPoc, '#f59e0b', '#070a12', 'right', 10);
                  }
                }
              }
            }
          }
        }
      }
    }

    // --- IMAGE (CONTENT) ---
    else if (d.type === 'image' && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[0].y, sc[1].y), bot = Math.max(sc[0].y, sc[1].y);
      const iw = right - left, ih = bot - top;
      const url = (cfg.text || '').trim();
      window.__tnImgCache = window.__tnImgCache || {};
      ctx.save(); ctx.setLineDash([]);
      if (url && /^https?:\/\//i.test(url)) {
        let im = window.__tnImgCache[url];
        if (!im) { im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { requestDraw(); }; im.onerror = function () { window.__tnImgCache[url] = 'ERR'; requestDraw(); }; im.src = url; window.__tnImgCache[url] = im; }
        if (im && im !== 'ERR' && im.complete && im.naturalWidth > 0) {
          ctx.drawImage(im, left, top, iw, ih);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(left, top, iw, ih);
          ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.strokeRect(left, top, iw, ih);
          drawPill(ctx, im === 'ERR' ? 'Gambar gagal dimuat' : 'Memuat gambar...', left + iw / 2, top + ih / 2, 'rgba(15,23,42,0.9)', '#94a3b8', 'center');
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(left, top, iw, ih);
        ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]); ctx.strokeRect(left, top, iw, ih);
        ctx.setLineDash([]);
        drawPill(ctx, 'Image — klik kanan → Edit Teks → tempel URL gambar (https://...)', left + iw / 2, top + ih / 2, 'rgba(15,23,42,0.9)', '#cbd5e1', 'center');
      }
      ctx.restore();
    }

    // --- ALAT TAMBAHAN: SHAPES & NOTES (Rotated rect, curve, disjoint channel, notes, pins, dll) ---
    else if (d.type === 'rotated_rect' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1];
      let dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.max(1, Math.hypot(dx, dy)); dx /= len; dy /= len;
      let hgt = Math.abs(sc[2] ? ((sc[2].x - p1.x) * (-dy) + (sc[2].y - p1.y) * dx) : len * 0.5);
      if (hgt < 1) hgt = len * 0.5;
      const nx = -dy * hgt, ny = dx * hgt;
      const a = p1, b = p2, c = { x: p2.x + nx, y: p2.y + ny }, d4 = { x: p1.x + nx, y: p1.y + ny };
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d4.x, d4.y); ctx.closePath();
      if (cfg.showFill !== false) { ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha); ctx.fill(); ctx.restore(); }
      ctx.stroke();
      if (cfg.text) renderTextInsideBox(ctx, cfg, Math.min(a.x, c.x), Math.min(a.y, c.y), Math.abs(c.x - a.x), Math.abs(c.y - a.y));
    } else if (d.type === 'curve' && sc.length >= 2) {
      const p1 = sc[0], cp = sc[1], p2 = sc[2] || sc[1];
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(cp.x, cp.y, p2.x, p2.y); ctx.stroke();
    } else if (d.type === 'double_curve' && sc.length >= 3) {
      const p1 = sc[0], c1 = sc[1], c2 = sc[2], p2 = sc[3] || sc[2];
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p2.x, p2.y); ctx.stroke();
    } else if (d.type === 'disjoint_channel' && sc.length >= 4) {
      ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha);
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y); ctx.lineTo(sc[3].x, sc[3].y); ctx.lineTo(sc[2].x, sc[2].y); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sc[2].x, sc[2].y); ctx.lineTo(sc[3].x, sc[3].y); ctx.stroke();
    } else if (d.type === 'triangle_pattern' && sc.length >= 3) {
      const up1 = sc[0], lo1 = sc[1], up2 = sc[2], lo2 = sc[3] || sc[2];
      ctx.beginPath(); ctx.moveTo(up1.x, up1.y); ctx.lineTo(up2.x, up2.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lo1.x, lo1.y); ctx.lineTo(lo2.x, lo2.y); ctx.stroke();
      if (sc[4]) { ctx.save(); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(up2.x, up2.y); ctx.lineTo(sc[4].x, sc[4].y); ctx.lineTo(lo2.x, lo2.y); ctx.stroke(); ctx.restore(); }
      [['1', up1], ['2', lo1], ['3', up2], ['4', lo2]].forEach(function (lb) { drawPill(ctx, lb[0], lb[1].x, lb[1].y - 14, hexToRgba(col, 0.9), '#fff', 'center'); });
    } else if (d.type === 'note' && sc.length >= 1) {
      const txt = cfg.text || 'Catatan';
      const fs = cfg.fontSize || 13;
      ctx.setLineDash([]);
      ctx.font = "600 " + fs + "px 'Inter', sans-serif";
      const lines = String(txt).split('\n');
      const maxW = Math.max(120, Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width + 24; })));
      const boxW = maxW, boxH = lines.length * (fs + 5) + 20;
      const bx = sc[0].x, by = sc[0].y - boxH;
      ctx.fillStyle = hexToRgba(cfg.fillColor || '#fbbf24', 0.92);
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 4); else ctx.rect(bx, by, boxW, boxH); ctx.fill();
      ctx.fillStyle = cfg.textColor || '#1f2937'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach(function (ln, i) { ctx.fillText(ln, bx + 10, by + 9 + i * (fs + 5)); });
      ctx.beginPath(); ctx.moveTo(bx + boxW - 12, by); ctx.lineTo(bx + boxW, by + 12); ctx.lineTo(bx + boxW - 12, by + 12); ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill();
    } else if (d.type === 'pin' && sc.length >= 1) {
      ctx.setLineDash([]); ctx.fillStyle = hexToRgba(col, 0.95); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
      const x = sc[0].x, y = sc[0].y;
      ctx.beginPath(); ctx.arc(x, y - 20, 10, Math.PI * 0.85, Math.PI * 0.15); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 20, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
      if (cfg.text) drawPill(ctx, cfg.text, x + 14, y - 26, hexToRgba(col, 0.92), '#fff', 'left');
    } else if (d.type === 'flag' && sc.length >= 1) {
      ctx.setLineDash([]); const x = sc[0].x, y = sc[0].y;
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, lw); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.stroke();
      ctx.fillStyle = hexToRgba(col, 0.9); ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 22, y - 27); ctx.lineTo(x, y - 20); ctx.closePath(); ctx.fill();
      if (cfg.text) drawPill(ctx, cfg.text, x + 10, y - 40, hexToRgba(col, 0.92), '#fff', 'left');
    } else if (d.type === 'signpost' && sc.length >= 1) {
      ctx.setLineDash([]); const x = sc[0].x, y = sc[0].y;
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, lw); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40); ctx.stroke();
      ctx.fillStyle = hexToRgba(col, 0.88);
      ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 26, y - 40); ctx.lineTo(x + 32, y - 34); ctx.lineTo(x + 26, y - 28); ctx.lineTo(x, y - 28); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x - 22, y - 24); ctx.lineTo(x - 28, y - 18); ctx.lineTo(x - 22, y - 12); ctx.lineTo(x, y - 12); ctx.closePath(); ctx.fill();
      if (cfg.text) drawPill(ctx, cfg.text, x + 12, y - 46, hexToRgba(col, 0.92), '#fff', 'left');
    } else if (d.type === 'table' && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[0].y, sc[1].y), bot = Math.max(sc[0].y, sc[1].y);
      const txtLines = cfg.text ? String(cfg.text).split('\n') : [];
      const rows = Math.max(2, txtLines.length), cols = 3;
      ctx.save(); ctx.setLineDash([]);
      ctx.fillStyle = hexToRgba(fillCol, 0.08); ctx.fillRect(left, top, right - left, bot - top);
      ctx.strokeStyle = col; ctx.lineWidth = 1;
      ctx.strokeRect(left, top, right - left, bot - top);
      for (let r = 1; r < rows; r++) { const yy = top + (bot - top) * r / rows; ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(right, yy); ctx.stroke(); }
      for (let c = 1; c < cols; c++) { const xx = left + (right - left) * c / cols; ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, bot); ctx.stroke(); }
      if (txtLines.length) {
        ctx.fillStyle = cfg.textColor || '#f8fafc'; ctx.font = "600 12.5px 'Inter', sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        txtLines.forEach(function (ln, i) { ctx.fillText(ln, left + 8, top + (bot - top) * (i + 0.5) / rows); });
      }
      ctx.restore();
    } else if (d.type === 'comment' && sc.length >= 2) {
      const left = Math.min(sc[0].x, sc[1].x), right = Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[0].y, sc[1].y), bot = Math.max(sc[0].y, sc[1].y);
      const bw = Math.max(90, right - left), bh = Math.max(46, bot - top);
      ctx.save(); ctx.setLineDash([]);
      ctx.fillStyle = hexToRgba(fillCol, Math.max(0.2, fillAlpha + 0.25));
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(left, top, bw, bh - 10, 8); ctx.fill(); } else ctx.fillRect(left, top, bw, bh - 10);
      ctx.beginPath(); ctx.moveTo(left + 16, top + bh - 10); ctx.lineTo(left + 10, top + bh + 4); ctx.lineTo(left + 30, top + bh - 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.4;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(left, top, bw, bh - 10, 8); ctx.stroke(); } else ctx.strokeRect(left, top, bw, bh - 10);
      ctx.fillStyle = cfg.textColor || '#f8fafc'; ctx.font = "600 13px 'Inter', sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      String(cfg.text || 'Komentar').split('\n').forEach(function (ln, i) { ctx.fillText(ln, left + 10, top + 18 + i * 17); });
      ctx.restore();
    }

    // --- GEOMETRIC SHAPES (RECTANGLE ZONE, CIRCLE, TRIANGLE, ARC, PATH, BRUSH, HIGHLIGHTER) ---
    else if (d.type === 'rect' && sc.length >= 2) {
      const left = cfg.extendLeft ? 0 : Math.min(sc[0].x, sc[1].x);
      const right = cfg.extendRight ? plotW : Math.max(sc[0].x, sc[1].x);
      const top = Math.min(sc[0].y, sc[1].y), h = Math.abs(sc[1].y - sc[0].y), w = Math.max(1, right - left);

      if (cfg.showFill !== false) {
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha);
        ctx.fillRect(left, top, w, h); ctx.restore();
      }
      ctx.strokeRect(left, top, w, h);

      if (cfg.midline !== false && h > 8) {
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(left, top + h / 2); ctx.lineTo(right, top + h / 2); ctx.stroke();
        ctx.restore();
      }
      if (cfg.quarters && h > 16) {
        ctx.save(); ctx.setLineDash([2, 4]); ctx.lineWidth = 1;
        [0.25, 0.75].forEach(q => {
          ctx.beginPath(); ctx.moveTo(left, top + h * q); ctx.lineTo(right, top + h * q); ctx.stroke();
        });
        ctx.restore();
      }
      if (cfg.showPriceLabels) {
        const hiP = Math.max(sc[0].price, sc[1].price), loP = Math.min(sc[0].price, sc[1].price);
        ctx.save(); ctx.setLineDash([]); ctx.font = "600 12.5px 'JetBrains Mono', monospace"; ctx.fillStyle = col;
        ctx.textAlign = 'right';
        ctx.fillText(hiP.toFixed(2), right - 4, top - 3);
        ctx.fillText(loP.toFixed(2), right - 4, top + h + 11);
        ctx.restore();
      }
      renderTextInsideBox(ctx, cfg, left, top, w, h);
    } else if ((d.type === 'circle' || d.type === 'ellipse') && sc.length >= 2) {
      const cx = (sc[0].x + sc[1].x) / 2, cy = (sc[0].y + sc[1].y) / 2;
      const rx = Math.max(2, Math.abs(sc[1].x - sc[0].x) / 2), ry = Math.max(2, Math.abs(sc[1].y - sc[0].y) / 2);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (cfg.showFill !== false) {
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha); ctx.fill(); ctx.restore();
      }
      ctx.stroke();
      if (cfg.text) renderTextInsideBox(ctx, { ...cfg, textHAlign: 'center', textVAlign: 'middle' }, cx - rx, cy - ry, rx * 2, ry * 2);
    } else if (d.type === 'triangle' && sc.length >= 2) {
      ctx.beginPath();
      sc.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      if (sc.length >= 3) ctx.closePath();
      if (cfg.showFill !== false && sc.length >= 3) {
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha); ctx.fill(); ctx.restore();
      }
      ctx.stroke();
    } else if (d.type === 'arc' && sc.length >= 2) {
      const p1 = sc[0], p2 = sc[1], p3 = sc[2] || { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 + 40 };
      const cpx = 2 * p3.x - 0.5 * (p1.x + p2.x);
      const cpy = 2 * p3.y - 0.5 * (p1.y + p2.y);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(cpx, cpy, p2.x, p2.y);
      if (cfg.showFill !== false && sc.length >= 3) {
        ctx.save(); ctx.setLineDash([]); ctx.fillStyle = hexToRgba(fillCol, fillAlpha * 0.7);
        ctx.lineTo(p1.x, p1.y); ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(cpx, cpy, p2.x, p2.y);
      }
      ctx.stroke();
    } else if ((d.type === 'path' || d.type === 'polyline' || d.type === 'brush' || d.type === 'highlighter') && sc.length >= 2) {
      ctx.beginPath();
      sc.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.stroke();
      if ((d.type === 'path' || d.type === 'polyline') && cfg.rightArrow && sc.length >= 2) {
        drawArrowHead(ctx, sc[sc.length - 2].x, sc[sc.length - 2].y, sc[sc.length - 1].x, sc[sc.length - 1].y, col, lw);
      }
    }

    // --- SELECTION ANCHOR HANDLES ---
    if (isSel && !d.locked && !drawState.lockAll) {
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      const handles = getShapeHandles(d, plotW, plotH);
      const isPosShape = (d.type === 'long' || d.type === 'short');
      handles.forEach((h, idx) => {
        const hot = idx === drawState.hoveredHandle;
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = hot ? 8 : 3;
        if (isPosShape) {
          // handle kotak kecil putih ala TradingView position tool
          const hs = hot ? 5 : 4;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = hot ? '#2962ff' : 'rgba(15,23,42,0.9)';
          ctx.lineWidth = 1.3;
          if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(h.x - hs, h.y - hs, hs * 2, hs * 2, 2); ctx.fill(); ctx.stroke(); }
          else { ctx.fillRect(h.x - hs, h.y - hs, hs * 2, hs * 2); ctx.strokeRect(h.x - hs, h.y - hs, hs * 2, hs * 2); }
        } else {
          ctx.fillStyle = hot ? '#31c7e8' : '#ffffff';
          ctx.strokeStyle = hot ? '#ffffff' : 'rgba(15,23,42,0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(h.x, h.y, hot ? 5.6 : 4.6, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      });
    }

    ctx.restore();
  }

  let rafPending = false;
  function renderPositionAxisTags(ctx, d, placed) {
    if (d.type !== 'long' && d.type !== 'short') return;
    if (!isVisibleOnCurrentTF(d)) return;
    const pts = d.points || [];
    if (pts.length < 4) return;
    const sc = pts.map(p => ({ y: priceToY(p.price), price: p.price }));
    if (sc.some(s => s.y == null)) return;
    const cfg = d.cfg || {};
    const tpCol = cfg.tpColor || '#089981', slCol = cfg.slColor || '#f23645';
    const pb = getPlotBounds();
    if (!(pb && pb.plotH && pb.w > pb.plotW + 24)) return;
    const axW = pb.w - pb.plotW;
    const tags = [
      { price: sc[0].price, y: sc[0].y, bg: '#2962ff', fg: '#ffffff' },
      { price: sc[2].price, y: sc[2].y, bg: hexToRgba(tpCol, 0.95), fg: '#ffffff' },
      { price: sc[3].price, y: sc[3].y, bg: hexToRgba(slCol, 0.95), fg: '#ffffff' }
    ];
    ctx.save();
    placed = placed || [];
    tags.forEach(function (tg) {
      if (tg.y < 4 || tg.y > pb.plotH - 4) return;
      let ty = Math.round(tg.y);
      // hindari label saling tumpuk: geser atas/bawah sampai tidak bentrok
      let guard = 0;
      while (guard < 14 && placed.some(function (py) { return Math.abs(py - ty) < 19; })) {
        ty += 19; guard++;
        if (ty > pb.plotH - 10) { ty = Math.round(tg.y) - 19 * Math.ceil(guard / 2); }
      }
      placed.push(ty);
      const t = fmtDrawPrice(tg.price);
      ctx.font = "700 12.5px 'JetBrains Mono', monospace";
      // pill penuh selebar sumbu harga, tinggi 18 — sama seperti label sumbu TradingView
      const bx = pb.plotW + 1, bw = Math.max(30, axW - 2);
      const by = ty - 9;
      ctx.fillStyle = tg.bg;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx, by, bw, 20, 2); ctx.fill(); }
      else ctx.fillRect(bx, by, bw, 20);
      ctx.fillStyle = tg.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t, bx + bw / 2, ty + 0.5);
    });
    ctx.restore();
  }

  // Semua tag harga Long/Short dikumpulkan → diurutkan menurut harga (atas = harga tinggi) → anti-tumpuk → digambar pil penuh selebar sumbu
  function renderAllPositionAxisTags(ctx) {
    const pb = getPlotBounds();
    if (!(pb && pb.plotH && pb.w > pb.plotW + 24)) return [];
    const tags = [];
    const all = drawState.drawings.concat(drawState.draft ? [drawState.draft] : []);
    for (let i = 0; i < all.length; i++) {
      const dd = all[i];
      if (dd.type !== 'long' && dd.type !== 'short') continue;
      if (dd !== drawState.draft && !isVisibleOnCurrentTF(dd)) continue;
      if (dd.cfg && dd.cfg.showAxisTags === false) continue;
      const pts = dd.points || [];
      if (pts.length < 4) continue;
      const cfg = dd.cfg || {};
      const tpCol = cfg.tpColor || '#089981', slCol = cfg.slColor || '#f23645';
      [{ p: pts[0].price, bg: '#2962ff' }, { p: pts[2].price, bg: hexToRgba(tpCol, 0.95) }, { p: pts[3].price, bg: hexToRgba(slCol, 0.95) }].forEach(function (t) {
        const y = priceToY(t.p);
        if (y != null && y >= 4 && y <= pb.plotH - 4) tags.push({ y: y, price: t.p, bg: t.bg });
      });
    }
    if (!tags.length) return [];
    tags.sort(function (a, b) { return a.y - b.y; });
    let prev = -1e9;
    for (let i = 0; i < tags.length; i++) {
      let ty = Math.round(tags[i].y);
      if (ty - prev < 20) ty = prev + 20;
      tags[i].ty = ty; prev = ty;
    }
    const overflow = prev - (pb.plotH - 10);
    if (overflow > 0) {
      let nxt = 1e9;
      for (let i = tags.length - 1; i >= 0; i--) {
        let ty = Math.min(tags[i].ty - overflow, nxt - 20);
        ty = Math.max(10, ty);
        tags[i].ty = ty; nxt = ty;
      }
    }
    const axW = pb.w - pb.plotW;
    const placed = [];
    ctx.save();
    tags.forEach(function (tg) {
      const t = fmtDrawPrice(tg.price);
      ctx.font = "600 12.5px 'JetBrains Mono', monospace";
      // pil datar penuh selebar sumbu, teks rata kiri — persis label harga TradingView
      const bx = pb.plotW, bw = axW;
      const by = tg.ty - 10;
      ctx.fillStyle = tg.bg;
      ctx.fillRect(bx, by, bw, 21);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(t, bx + 6, tg.ty + 0.5);
      placed.push(tg.ty);
    });
    ctx.restore();
    return placed;
  }

  function drawNow() {
    rafPending = false;
    const { w, h, plotW, plotH } = getPlotBounds();
    dctx.clearRect(0, 0, w, h);
    if (drawState.hideAll) return;

    dctx.save();
    dctx.beginPath(); dctx.rect(0, 0, plotW, plotH); dctx.clip();

    for (let i = 0; i < drawState.drawings.length; i++) {
      const d = drawState.drawings[i];
      renderShape(dctx, d, plotW, plotH, d.id === drawState.selectedId, d.id === drawState.hoveredId);
    }
    if (drawState.draft) {
      renderShape(dctx, drawState.draft, plotW, plotH, true, false);
    }
    if (drawState.snapPreview) {
      dctx.save();
      dctx.strokeStyle = '#70f1ff'; dctx.fillStyle = 'rgba(112,241,255,0.22)'; dctx.lineWidth = 1.8;
      dctx.beginPath(); dctx.arc(drawState.snapPreview.x, drawState.snapPreview.y, 6, 0, Math.PI * 2);
      dctx.fill(); dctx.stroke();
      dctx.restore();
    }
    dctx.restore();
    // Tag harga Long/Short di sumbu kanan (di luar clip area plot, seperti TradingView)
    const placedTags = renderAllPositionAxisTags(dctx);
    try {
      if (window.TN && TN.chart && typeof TN.chart.setAxisLabelSkips === 'function') {
        const curSk = placedTags.join(',');
        if (curSk !== window.__tnAxisSkipSig) {
          window.__tnAxisSkipSig = curSk;
          TN.chart.setAxisLabelSkips(placedTags);
        }
      }
    } catch (e) {}
    try { drawPineOverlay(dctx); } catch (e) {}
    __overlaySig = computeOverlaySig();
  }
  function drawPineOverlay(dctx) {
    const pd = window.__pineDrawings;
    if (!pd || ((!pd.labels || !pd.labels.length) && (!pd.lines || !pd.lines.length))) return;
    const active = TN.getActiveCandles();
    const n = active.length;
    if (!n) return;
    const pb = getPlotBounds();
    const plotW = pb.plotW, plotH = pb.plotH, cw = pb.w;
    const tfSec = TN.TF_SECONDS[TN.state.tf] || 60;
    function idxToX(idx) {
      if (idx == null || !isFinite(idx)) return null;
      if (idx >= 0 && idx < n) return utcToX(active[idx][0]);
      // di luar rentang data (mis. label di bar_index+3): extrapolasi linear dari spasi bar terakhir
      const xLast = utcToX(active[n - 1][0]);
      if (xLast == null) return null;
      const xPrev = n > 1 ? utcToX(active[n - 2][0]) : null;
      const spacing = (xPrev != null && xLast - xPrev > 0.5) ? (xLast - xPrev) : (plotW / Math.max(20, n));
      return xLast + (idx - (n - 1)) * spacing;
    }
    // ---- Lines ----
    if (pd.lines && pd.lines.length) {
      dctx.save();
      dctx.beginPath(); dctx.rect(0, 0, plotW, plotH); dctx.clip();
      for (let i = 0; i < pd.lines.length; i++) {
        const l = pd.lines[i];
        const x1 = idxToX(l.x1), y1 = priceToY(l.y1);
        let x2 = l.extendRight ? plotW : idxToX(l.x2);
        let y2 = priceToY(l.y2);
        if (x1 == null || y1 == null) continue;
        if (x2 == null) x2 = plotW;
        if (y2 == null) y2 = y1;
        const st = String(l.style || '');
        dctx.strokeStyle = l.color || '#94a3b8';
        dctx.lineWidth = l.width || 1;
        dctx.setLineDash(st.indexOf('dashed') >= 0 ? [6, 4] : st.indexOf('dotted') >= 0 ? [2, 3] : []);
        dctx.beginPath(); dctx.moveTo(x1, y1); dctx.lineTo(x2, y2); dctx.stroke();
      }
      dctx.restore();
    }
    // ---- Labels ----
    if (pd.labels && pd.labels.length) {
      const SZ = { tiny: 9, small: 10, normal: 11, large: 12, huge: 14 }; // ukuran teks label ala TV (tidak gemuk)
      dctx.save();
      dctx.beginPath(); dctx.rect(0, 0, cw, plotH); dctx.clip();
      dctx.textBaseline = 'middle';
      const placed = [];
      function rectHit(bx, by, bw, bh) {
        for (let q = 0; q < placed.length; q++) {
          const p = placed[q];
          if (bx < p.x + p.w + 4 && bx + bw + 4 > p.x && by < p.y + p.h + 3 && by + bh + 3 > p.y) return true;
        }
        return false;
      }
      for (let i = 0; i < pd.labels.length; i++) {
        const lb = pd.labels[i];
        const x = idxToX(lb.x), y = priceToY(lb.y);
        if (x == null || y == null) continue;
        if (y < -2 || y > plotH + 2) continue; // di luar rentang harga terlihat → TV juga tidak menggambar (jangan dipaksa menumpuk di tepi)
        const size = SZ[lb.size] || 12;
        dctx.font = "500 " + size + "px 'Inter', sans-serif";
        const rows = String(lb.text).split('\n');
        const lh = size + 3, padX = 4, padY = 1.5;
        let maxW = 0;
        rows.forEach(function (t) { maxW = Math.max(maxW, dctx.measureText(t).width); });
        const bw = maxW + padX * 2, bh = rows.length * lh + padY * 2;
        const st = String(lb.style || '');
        // posisi PERSIS seperti TradingView: titik anchor label_right = tengah-kanan label, dst (tanpa digeser/disembunyikan)
        let bx = x - bw / 2, by = y - bh / 2;
        if (st.indexOf('label_right') >= 0 || st.indexOf('_right') >= 0) { bx = x - bw - 3; by = y - bh / 2; }
        else if (st.indexOf('label_left') >= 0 || st.indexOf('_left') >= 0) { bx = x + 3; by = y - bh / 2; }
        else if (st.indexOf('label_down') >= 0 || st.indexOf('_down') >= 0) { bx = x - bw / 2; by = y + 4; }
        else if (st.indexOf('label_up') >= 0 || st.indexOf('_up') >= 0) { bx = x - bw / 2; by = y - bh - 4; }
        if (bx + bw > plotW - 2) bx = Math.max(2, plotW - 2 - bw);
        if (bx < 2) bx = 2;
        if (by + bh > plotH + 12) by = plotH + 12 - bh; // boleh sedikit terpotong di tepi seperti TV (clip)
        let clash = false;
        for (let q = 0; q < placed.length; q++) { const p = placed[q]; const ox = Math.min(bx + bw, p.x + p.w) - Math.max(bx, p.x); const oy = Math.min(by + bh, p.y + p.h) - Math.max(by, p.y); if (ox > 0.6 * Math.min(bw, p.w) && oy > 0.6 * Math.min(bh, p.h)) { clash = true; break; } }
        if (clash) continue;
        placed.push({ x: bx, y: by, w: bw, h: bh });
        const bgc = String(lb.color || '');
        const transparentBg = !bgc || /00$/.test(bgc) || /rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(bgc);
        if (!transparentBg) { dctx.fillStyle = bgc; dctx.fillRect(bx, by, bw, bh); }
        let tc = lb.textcolor || '#e2e8f0';
        if (transparentBg && !document.body.classList.contains('light')) {
          // TV: label transparan di dalam zona pakai warna teks asli script; hanya di tema GELAP teks gelap dibuat terang agar terbaca
          const m = tc.match(/^#([0-9a-fA-F]{6})/);
          if (m) { const rr = parseInt(m[1].slice(0, 2), 16), gg = parseInt(m[1].slice(2, 4), 16), bb2 = parseInt(m[1].slice(4, 6), 16); if ((rr * 0.3 + gg * 0.6 + bb2 * 0.1) < 110) tc = '#e6edf6'; }
        }
        dctx.fillStyle = tc;
        dctx.textAlign = 'center';
        for (let r = 0; r < rows.length; r++) dctx.fillText(rows[r], bx + bw / 2, by + padY + r * lh + lh / 2);
      }
      dctx.restore();
    }
  }

  function requestDraw() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(drawNow);
  }

  // ===== Overlay glue: redraw when price scale / axis is dragged or auto-scaled =====
  // Lightweight-charts tidak mengirim event saat skala harga berubah (drag sumbu harga / autoscale),
  // jadi pantau signature koordinat setiap frame supaya gambar selalu menempel ke candle.
  let __overlaySig = '';
  function computeOverlaySig() {
    try {
      const cs = TN.candleSeries;
      const ts = TN.chart.timeScale();
      const y1 = cs.priceToCoordinate(1000);
      const y2 = cs.priceToCoordinate(2000);
      const y3 = cs.priceToCoordinate(0.01);
      const x0 = ts.logicalToCoordinate(0);
      const x1 = ts.logicalToCoordinate(1);
      const w = dctx.canvas ? dctx.canvas.width : 0;
      const h = dctx.canvas ? dctx.canvas.height : 0;
      return `${y1}|${y2}|${y3}|${x0}|${x1}|${w}x${h}`;
    } catch (e) { return ''; }
  }
  (function watchOverlayGlue() {
    const sig = computeOverlaySig();
    if (sig !== __overlaySig) {
      __overlaySig = sig;
      requestDraw();
    }
    requestAnimationFrame(watchOverlayGlue);
  })();

  // ==================== BUILD LEFT GROUPED FLYOUT RAIL & FAVORITES BAR ====================
  const drawRail = document.getElementById('drawRail');
  const railTooltip = document.getElementById('railTooltip');
  const flyoutEl = document.getElementById('tvFlyout');
  const favBar = document.getElementById('tvFavBar');
  const favList = document.getElementById('tvFavList');

  function showTip(el, text) {
    if (!text) return;
    const r = el.getBoundingClientRect();
    railTooltip.textContent = text;
    railTooltip.style.display = 'block';
    railTooltip.style.left = (r.right + 10) + 'px';
    railTooltip.style.top = Math.max(8, r.top + r.height / 2 - 14) + 'px';
  }
  function hideTip() { railTooltip.style.display = 'none'; }

  function buildLeftRail() {
    drawRail.innerHTML = '';

    TOOL_GROUPS.forEach((grp, gi) => {
      const wrap = document.createElement('div');
      wrap.className = 'tv-grp-wrap';

      const activeId = drawState.groupActiveTool[grp.id] || grp.tools[0].id;
      const meta = TOOL_MAP[activeId];

      const btn = document.createElement('button');
      btn.className = 'tv-tool-btn' + (drawState.tool === activeId ? ' active' : '');
      btn.dataset.group = grp.id;
      btn.dataset.activeTool = activeId;
      btn.innerHTML = svgWrap(activeId, 20);
      btn.addEventListener('mouseenter', () => showTip(btn, `${meta.name} (Klik lagi panah untuk ${grp.tools.length} tool)`));
      btn.addEventListener('mouseleave', hideTip);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.blur();
        const curId = drawState.groupActiveTool[grp.id];
        if (drawState.tool === curId) {
          openFlyout(grp, wrap);
        } else {
          closeFlyout();
          setDrawingTool(curId);
        }
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        openFlyout(grp, wrap);
      });

      const caret = document.createElement('button');
      caret.className = 'tv-fly-caret';
      caret.title = grp.title;
      caret.innerHTML = '<svg width="7" height="7" viewBox="0 0 10 10" fill="currentColor"><polygon points="2,3 8,3 5,7"/></svg>';
      caret.addEventListener('click', (e) => {
        e.stopPropagation();
        caret.blur();
        openFlyout(grp, wrap);
      });

      wrap.appendChild(btn);
      wrap.appendChild(caret);
      drawRail.appendChild(wrap);

      if (gi === 0 || gi === 2 || gi === 4 || gi === 6) {
        const sep = document.createElement('div');
        sep.className = 'rail-sep';
        drawRail.appendChild(sep);
      }
    });

    // Utility buttons at bottom of Left Rail
    const utils = [
      { id: 'uMagnet', tip: 'Magnet Mode: Snap ke Wick OHLC', on: () => drawState.magnet, svg: '<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/><path d="m5 8 4 4"/><path d="m12 15 4 4"/>', fn: () => { drawState.magnet = !drawState.magnet; buildLeftRail(); } },
      { id: 'uKeep',   tip: 'Stay in Drawing Mode (Gambar Beruntun)', on: () => drawState.keepDrawing, svg: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>', fn: () => { drawState.keepDrawing = !drawState.keepDrawing; buildLeftRail(); } },
      { id: 'uLock',   tip: 'Kunci Semua Gambar', on: () => drawState.lockAll, svg: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', fn: () => { drawState.lockAll = !drawState.lockAll; buildLeftRail(); requestDraw(); } },
      { id: 'uHide',   tip: 'Sembunyikan / Tampilkan Semua Gambar', on: () => drawState.hideAll, svg: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>', fn: () => { drawState.hideAll = !drawState.hideAll; buildLeftRail(); requestDraw(); } },
      { id: 'uFav',    tip: 'Tampilkan / Sembunyikan Floating Favorites Bar (★)', on: () => drawState.showFavBar, svg: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>', fn: () => { drawState.showFavBar = !drawState.showFavBar; buildLeftRail(); renderFavBar(); } },
      { id: 'uTree',   tip: 'Object Tree (Daftar Layer Gambar & Pengaturan)', on: () => window.TNSettings && window.TNSettings.isTreeOpen(), svg: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>', fn: () => { if (window.TNSettings) window.TNSettings.toggleObjectTree(); buildLeftRail(); } },
      { id: 'uUndo',   tip: 'Undo Gambar (Ctrl+Z)', on: () => false, svg: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>', fn: undoDrawing },
      { id: 'uClear',  tip: 'Hapus Semua Gambar di Pair Ini (Bisa Ctrl+Z)', danger: true, on: () => false, svg: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>', fn: () => { const sym = currentSymbol(); const hasAny = drawState.drawings.some(d => (d.symbol || 'XAUUSD_LOCAL') === sym); if (!hasAny) return; pushUndo(); drawState.drawings = drawState.drawings.filter(d => (d.symbol || 'XAUUSD_LOCAL') !== sym); drawState.selectedId = null; saveDrawings(); syncQuickBar(); requestDraw(); } }
    ];

    utils.forEach(u => {
      const b = document.createElement('button');
      b.className = 'tv-tool-btn' + (u.on() ? ' util-on' : '') + (u.danger ? ' danger-hover' : '');
      b.id = u.id;
      b.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${u.svg}</svg>`;
      b.addEventListener('mouseenter', () => showTip(b, u.tip));
      b.addEventListener('mouseleave', hideTip);
      b.addEventListener('click', () => { b.blur(); u.fn(); });
      drawRail.appendChild(b);
    });
  }

  let openGroupId = null;
  function closeFlyout() {
    openGroupId = null;
    flyoutEl.style.display = 'none';
  }

  function openFlyout(grp, anchorEl) {
    if (openGroupId === grp.id && flyoutEl.style.display === 'flex') {
      closeFlyout();
      return;
    }
    openGroupId = grp.id;
    hideTip();
    flyoutEl.innerHTML = `<div class="tv-fly-head">${grp.title}</div>`;

    let lastSection = null;
    grp.tools.forEach((t, tIdx) => {
      if (t.section && t.section !== lastSection) {
        lastSection = t.section;
        if (tIdx > 0) {
          const sep = document.createElement('div');
          sep.style.cssText = 'height:1px;background:var(--border-subtle);margin:5px 6px 3px;';
          flyoutEl.appendChild(sep);
        }
        const secEl = document.createElement('div');
        secEl.style.cssText = 'font-family:"JetBrains Mono",monospace;font-size:11px;font-weight:700;letter-spacing:0.08em;color:var(--text-dim);padding:4px 9px 2px;text-transform:uppercase;';
        secEl.textContent = t.section;
        flyoutEl.appendChild(secEl);
      }
      const row = document.createElement('div');
      row.className = 'tv-fly-item' + (drawState.tool === t.id ? ' active' : '');

      const ptsBadge = t.pts > 0 && t.pts < 20 ? `${t.pts} klik` : (t.pts === 99 ? 'multi' : (t.pts === -1 ? 'drag' : ''));
      const isFav = drawState.favorites.includes(t.id);

      row.innerHTML = `
        <div class="tv-fly-left">
          ${svgWrap(t.id, 18)}
          <span>${t.name}</span>
        </div>
        <div class="tv-fly-right">
          ${ptsBadge ? `<span class="tv-fly-pts">${ptsBadge}</span>` : ''}
          ${t.pts !== 0 ? `<button class="tv-star-btn ${isFav ? 'starred' : ''}" title="Tambah/Hapus Favorit">★</button>` : ''}
        </div>
      `;

      row.addEventListener('click', (e) => {
        if (e.target.closest('.tv-star-btn')) return;
        drawState.groupActiveTool[grp.id] = t.id;
        closeFlyout();
        setDrawingTool(t.id);
      });

      const starBtn = row.querySelector('.tv-star-btn');
      if (starBtn) {
        starBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (drawState.favorites.includes(t.id)) {
            drawState.favorites = drawState.favorites.filter(x => x !== t.id);
            starBtn.classList.remove('starred');
          } else {
            drawState.favorites.push(t.id);
            starBtn.classList.add('starred');
          }
          saveFavorites();
          renderFavBar();
        });
      }
      flyoutEl.appendChild(row);
    });

    const r = anchorEl.getBoundingClientRect();
    flyoutEl.style.display = 'flex';
    flyoutEl.style.left = (r.right + 8) + 'px';
    const maxTop = Math.max(8, window.innerHeight - flyoutEl.offsetHeight - 12);
    flyoutEl.style.top = Math.min(maxTop, Math.max(8, r.top - 4)) + 'px';
  }

  function renderFavBar() {
    if (!drawState.showFavBar || !drawState.favorites.length) {
      favBar.style.display = 'none';
      return;
    }
    favBar.style.display = 'inline-flex';
    favList.innerHTML = '';
    drawState.favorites.forEach(tid => {
      const meta = TOOL_MAP[tid];
      if (!meta) return;
      const b = document.createElement('button');
      b.className = 'tv-fav-btn' + (drawState.tool === tid ? ' active' : '');
      b.dataset.tool = tid;
      b.title = meta.name;
      b.innerHTML = svgWrap(tid, 18);
      b.addEventListener('click', () => { b.blur(); setDrawingTool(tid); });
      favList.appendChild(b);
    });
  }

  // Draggable Favorites Bar
  (function initFavDrag() {
    const grip = document.getElementById('tvFavGrip');
    if (!grip) return;
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    grip.addEventListener('pointerdown', (e) => {
      dragging = true;
      const rect = favBar.getBoundingClientRect();
      const stageRect = chartStage.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY;
      ox = rect.left - stageRect.left;
      oy = rect.top - stageRect.top;
      favBar.style.bottom = 'auto';
      favBar.style.right = 'auto';
      favBar.style.left = ox + 'px';
      favBar.style.top  = oy + 'px';
      grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      favBar.style.left = Math.max(6, ox + (e.clientX - sx)) + 'px';
      favBar.style.top  = Math.max(6, oy + (e.clientY - sy)) + 'px';
    });
    grip.addEventListener('pointerup', () => { dragging = false; });
  })();

  window.addEventListener('pointerdown', (e) => {
    if (flyoutEl.style.display !== 'none' && !e.target.closest('#tvFlyout') && !e.target.closest('.tv-grp-wrap')) {
      closeFlyout();
    }
  });

  // ==================== TOOL SWITCHING & QUICK BAR ====================
  const drawStyleBar = document.getElementById('drawStyleBar');

  function syncRailActive() {
    const btns = drawRail.querySelectorAll('.tv-tool-btn[data-group]');
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      const grpId = b.dataset.group;
      const grp = TOOL_GROUPS.find(g => g.id === grpId);
      const activeId = drawState.groupActiveTool[grpId] || (grp && grp.tools[0] && grp.tools[0].id);
      if (activeId && b.dataset.activeTool !== activeId) {
        b.dataset.activeTool = activeId;
        b.innerHTML = svgWrap(activeId, 19);
      }
      b.classList.toggle('active', drawState.tool === activeId);
    }
    if (favList) {
      const fBtns = favList.querySelectorAll('.tv-fav-btn[data-tool]');
      for (let i = 0; i < fBtns.length; i++) {
        fBtns[i].classList.toggle('active', fBtns[i].dataset.tool === drawState.tool);
      }
    }
  }

  function setDrawingTool(toolId) {
    const meta = TOOL_MAP[toolId] || TOOL_MAP.cursor;
    drawState.tool = meta.id;
    drawState.draft = null;
    drawState.snapPreview = null;
    drawState.pendingSelect = null;
    if (meta.groupId) drawState.groupActiveTool[meta.groupId] = meta.id;
    if (meta.pts !== 0) {
      drawState.selectedId = null;
      if (TN.replay.selectMode) TN.setSelectMode(false);
    }
    if (meta.id === 'dot_cursor') container.style.cursor = 'cell';
    else if (meta.id === 'arrow_cursor') container.style.cursor = 'default';
    else if (meta.id === 'eraser') container.style.cursor = 'not-allowed';
    else if (meta.id === 'cursor') container.style.cursor = '';
    else container.style.cursor = 'crosshair';

    const hintEl = document.getElementById('drawToolHint');
    if (hintEl) {
      if (meta.id === 'cursor') { hintEl.style.display = 'none'; }
      else {
        hintEl.textContent = (meta.name || meta.id) + ' — klik di chart untuk menggambar · Esc = batal · Spasi + seret = geser chart';
        hintEl.style.display = 'block';
      }
    }
    syncRailActive();
    syncQuickBar();
    drawNow();
  }

  function getSelectedDrawing() {
    if (!drawState.selectedId) return null;
    return drawState.drawings.find(d => d.id === drawState.selectedId) || null;
  }

  function syncQuickBar() {
    const sel = getSelectedDrawing();
    const isDrawingTool = drawState.tool && TOOL_MAP[drawState.tool] && TOOL_MAP[drawState.tool].pts !== 0;
    const show = Boolean(sel) || isDrawingTool;
    drawStyleBar.style.display = show ? 'inline-flex' : 'none';
    if (!show) return;

    const toolId = sel ? sel.type : drawState.tool;
    const meta = TOOL_MAP[toolId] || { name: toolId };
    const cfg = sel ? (sel.cfg || {}) : makeDefaultCfg(toolId);

    document.getElementById('dsToolTag').textContent = meta.name.split(' (')[0];
    const col = cfg.color || '#31c7e8';
    const cBar = document.getElementById('dsColorBar');
    if (cBar) cBar.style.background = col;
    document.querySelectorAll('#dsSwatches .color-dot').forEach(dot => {
      dot.classList.toggle('active', dot.dataset.color.toLowerCase() === col.toLowerCase());
    });
    document.getElementById('dsCustomColor').value = col.startsWith('#') ? col : '#31c7e8';
    document.getElementById('dsWidth').value = String(cfg.width || 2);
    document.getElementById('dsDash').value  = cfg.dash || 'solid';
    document.getElementById('dsExtendBtn').classList.toggle('on', Boolean(cfg.extendRight));
    document.getElementById('dsCloneBtn').style.display  = sel ? 'inline-flex' : 'none';
    document.getElementById('dsLockBtn').style.display   = sel ? 'inline-flex' : 'none';
    if (sel) document.getElementById('dsLockBtn').classList.toggle('on', Boolean(sel.locked));
    document.getElementById('dsDeleteBtn').style.display = sel ? 'inline-flex' : 'none';
    document.getElementById('dsSettingsBtn').style.display = 'inline-flex';
  }

  // Quick Bar Bindings
  function applyQuickColor(c) {
    drawState.defaultColor = c;
    const sel = getSelectedDrawing();
    if (sel) {
      pushUndo();
      sel.cfg = sel.cfg || {};
      sel.cfg.color = c;
      if (!['text', 'callout'].includes(sel.type)) sel.cfg.fillColor = c;
      saveDrawings();
    }
    syncQuickBar();
    requestDraw();
  }
  const dsColorBtn = document.getElementById('dsColorBtn');
  const dsSwatchPop = document.getElementById('dsSwatchPop');
  if (dsColorBtn && dsSwatchPop) {
    dsColorBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dsSwatchPop.style.display = dsSwatchPop.style.display === 'none' ? 'flex' : 'none';
    });
    window.addEventListener('pointerdown', (e) => {
      if (dsSwatchPop.style.display !== 'none' && !dsSwatchPop.contains(e.target) && !dsColorBtn.contains(e.target)) {
        dsSwatchPop.style.display = 'none';
      }
    });
  }
  document.querySelectorAll('#dsSwatches .color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      applyQuickColor(dot.dataset.color);
      if (dsSwatchPop) dsSwatchPop.style.display = 'none';
    });
  });
  document.getElementById('dsCustomColor').addEventListener('input', e => applyQuickColor(e.target.value));
  document.getElementById('dsWidth').addEventListener('change', e => {
    const w = Number(e.target.value) || 2;
    drawState.defaultWidth = w;
    const sel = getSelectedDrawing();
    if (sel) { pushUndo(); sel.cfg.width = w; saveDrawings(); }
    requestDraw();
  });
  document.getElementById('dsDash').addEventListener('change', e => {
    drawState.defaultDash = e.target.value;
    const sel = getSelectedDrawing();
    if (sel) { pushUndo(); sel.cfg.dash = e.target.value; saveDrawings(); }
    requestDraw();
  });
  document.getElementById('dsExtendBtn').addEventListener('click', () => {
    const sel = getSelectedDrawing();
    if (sel) { pushUndo(); sel.cfg.extendRight = !sel.cfg.extendRight; saveDrawings(); }
    else drawState.defaultExtend = !drawState.defaultExtend;
    syncQuickBar(); requestDraw();
  });
  document.getElementById('dsLockBtn').addEventListener('click', () => {
    const sel = getSelectedDrawing();
    if (!sel) return;
    sel.locked = !sel.locked; saveDrawings(); syncQuickBar(); requestDraw();
  });
  document.getElementById('dsCloneBtn').addEventListener('click', () => duplicateDrawing(getSelectedDrawing()));
  document.getElementById('dsDeleteBtn').addEventListener('click', () => deleteDrawingById(drawState.selectedId));
  document.getElementById('dsSettingsBtn').addEventListener('click', () => {
    const sel = getSelectedDrawing();
    if (!window.TNSettings) return;
    if (sel) window.TNSettings.openToolSettings(sel);
    else if (drawState.tool && TOOL_MAP[drawState.tool] && TOOL_MAP[drawState.tool].pts !== 0 && window.TNSettings.openDefaultToolSettings) {
      window.TNSettings.openDefaultToolSettings(drawState.tool);
    }
  });

  function duplicateDrawing(sel) {
    if (!sel) return;
    pushUndo();
    const copy = cloneObj(sel);
    copy.id = genId();
    const dt = (TN.TF_SECONDS[TN.state.tf] || 3600) * 4;
    copy.points.forEach(p => { p.t += dt; });
    drawState.drawings.push(copy);
    drawState.selectedId = copy.id;
    saveDrawings(); syncQuickBar(); requestDraw();
  }

  function deleteDrawingById(id) {
    if (!id) return;
    pushUndo();
    drawState.drawings = drawState.drawings.filter(d => d.id !== id);
    if (drawState.selectedId === id) drawState.selectedId = null;
    saveDrawings(); syncQuickBar(); requestDraw();
  }

  // ==================== POINTER CAPTURE CREATION & DRAG STATE MACHINE ====================
  function commitNewDrawing(shape, autoOpenSettingsTab = null) {
    pushUndo();
    shape.id = genId();
    shape.symbol = currentSymbol();
    shape.visTFs = shape.visTFs || ['M1', 'M3', 'M5', 'M10', 'M15', 'M20', 'M30', 'M45', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H8', 'H12', 'D1', 'D3', 'W1', 'MN', 'MN3', 'MN6', 'MN12'];
    drawState.drawings.push(shape);
    drawState.draft = null;
    drawState.snapPreview = null;
    drawState.selectedId = null;
    saveDrawings();
    if (!drawState.keepDrawing) {
      drawState.tool = 'cursor';
      container.style.cursor = '';
      const hintEl2 = document.getElementById('drawToolHint');
      if (hintEl2) hintEl2.style.display = 'none';
      syncRailActive();
    }
    syncQuickBar();
    drawNow();
    if (autoOpenSettingsTab && window.TNSettings) {
      window.TNSettings.openToolSettings(shape, autoOpenSettingsTab);
    }
  }

  function getStageCoords(e) {
    const r = chartStage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  // Jangan pernah memicu hit-test/drag gambar untuk event yang berasal dari UI overlay (toolbar, dock, popover).
  const UI_OVERLAY_SEL = '.draw-style-bar, .tv-fav-bar, .replay-dock, .ds-swatch-pop, .tb-popover, .tv-tree-drawer, .tv-modal-backdrop, .tv-sym-backdrop, .bt-modal-bg, .bt-panel, .pine-dock, .replay-banner, .loading-pill, .hud-card, #replayOverlay, #tvFlyout, button, input, select, textarea, a';
  function isUiOverlayEvent(e) {
    return !!(e.target && e.target.closest && e.target.closest(UI_OVERLAY_SEL));
  }

  container.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || TN.replay.selectMode || drawState.hideAll) return;
    // Spasi + seret = geser chart (pan) walau ada tool gambar yang aktif
    if (document.getElementById('chartStage') && document.getElementById('chartStage').classList.contains('space-pan')) return;
    if (isUiOverlayEvent(e)) return;
    const { x, y } = getStageCoords(e);
    const { plotW, plotH } = getPlotBounds();
    if (x > plotW || y > plotH || x < 0 || y < 0) return;

    const toolId = drawState.tool;
    const meta = TOOL_MAP[toolId] || TOOL_MAP.cursor;

    // ERASER MODE
    if (toolId === 'eraser') {
      e.stopPropagation(); e.preventDefault();
      for (let i = drawState.drawings.length - 1; i >= 0; i--) {
        if (hitTestShape(drawState.drawings[i], x, y, plotW, plotH)) {
          deleteDrawingById(drawState.drawings[i].id);
          break;
        }
      }
      return;
    }

    // CURSOR MODES
    if (meta.pts === 0) {
      const sel = getSelectedDrawing();
      if (sel && !sel.locked && !drawState.lockAll) {
        const handles = getShapeHandles(sel, plotW, plotH);
        for (let i = 0; i < handles.length; i++) {
          if (Math.hypot(x - handles[i].x, y - handles[i].y) <= 9.5) {
            e.stopPropagation(); e.preventDefault();
            pushUndo();
            drawState.dragOp = { mode: 'handle', id: sel.id, handleIdx: i, orig: cloneObj(sel) };
            return;
          }
        }
      }

      let hit = null;
      for (let i = drawState.drawings.length - 1; i >= 0; i--) {
        if (hitTestShape(drawState.drawings[i], x, y, plotW, plotH)) { hit = drawState.drawings[i]; break; }
      }
      if (hit) {
        // Klik pertama pada objek = pilih saja (chart tetap bisa di-pan kalau user drag).
        // Drag untuk memindah objek hanya aktif setelah objeknya terpilih.
        if (drawState.selectedId !== hit.id) {
          // Jangan langsung pilih: tunggu sampai pointerup. Kalau ternyata user drag → chart pan, objek tetap tidak terpilih.
          drawState.pendingSelect = { id: hit.id, x: x, y: y };
          return;
        }
        if (!hit.locked && !drawState.lockAll) {
          e.stopPropagation(); e.preventDefault();
          pushUndo();
          drawState.dragOp = {
            mode: 'move', id: hit.id,
            startLogical: TN.chart.timeScale().coordinateToLogical(x) || 0,
            startPrice: yToPrice(y),
            orig: cloneObj(hit)
          };
        }
        return;
      } else if (drawState.selectedId) {
        drawState.selectedId = null;
        syncQuickBar(); requestDraw();
        if (window.TNSettings && window.TNSettings.refreshObjectTree) window.TNSettings.refreshObjectTree();
      }
      return;
    }

    // ACTIVE DRAWING CREATION
    e.stopPropagation(); e.preventDefault();
    const pt = screenToAnchor(x, y, meta.pts !== -1);

    // Long / Short Position (1-click smart R:R box with 4 handles)
    if (toolId === 'long' || toolId === 'short') {
      const isLong = toolId === 'long';
      const visSpan = Math.max(Math.abs(pt.price) * 0.005, Math.abs(yToPrice(20) - yToPrice(plotH - 20)));
      const riskD = roundPriceSmart(visSpan * 0.08);
      const rewD  = roundPriceSmart(riskD * 2.0);
      const tfSec = TN.TF_SECONDS[TN.state.tf] || 3600;
      const t2 = Math.max(pt.t + tfSec * 4, xToUtc(Math.min(plotW - 10, x + 160), false));
      const tMid = Math.round((pt.t + t2) / 2);
      commitNewDrawing({
        type: toolId,
        points: [
          { t: pt.t, price: pt.price },
          { t: t2,   price: pt.price },
          { t: tMid, price: roundPriceSmart(isLong ? pt.price + rewD : pt.price - rewD) },
          { t: tMid, price: roundPriceSmart(isLong ? pt.price - riskD : pt.price + riskD) }
        ],
        cfg: makeDefaultCfg(toolId)
      });
      return;
    }

    // 1-Click tools
    if (meta.pts === 1) {
      commitNewDrawing(
        { type: toolId, points: [pt], cfg: makeDefaultCfg(toolId) },
        toolId === 'text' ? 'text' : null
      );
      return;
    }

    // Freehand drag tools (brush, highlighter)
    if (meta.pts === -1) {
      drawState.draft = { type: toolId, points: [pt], lastX: x, lastY: y, cfg: makeDefaultCfg(toolId) };
      drawNow();
      return;
    }

    // Multi-point tools (2, 3, 4, 5, 6, 7, or 99=Path)
    if (!drawState.draft) {
      drawState.draft = {
        type: toolId,
        maxPts: meta.pts,
        points: [pt, { ...pt }],
        downX: x, downY: y,
        cfg: makeDefaultCfg(toolId)
      };
      drawNow();
    } else {
      const pts = drawState.draft.points;
      pts[pts.length - 1] = pt;
      if (pts.length >= drawState.draft.maxPts) {
        commitNewDrawing(drawState.draft, drawState.draft.type === 'callout' ? 'text' : null);
      } else {
        pts.push({ ...pt });
        drawNow();
      }
    }
  }, { capture: true });

  window.addEventListener('pointermove', (e) => {
    const { x, y } = getStageCoords(e);
    const { plotW, plotH } = getPlotBounds();

    if (drawState.dragOp) {
      e.stopPropagation();
      const op = drawState.dragOp;
      const target = drawState.drawings.find(d => d.id === op.id);
      if (!target) { drawState.dragOp = null; return; }

      if (op.mode === 'handle') {
        const pt = screenToAnchor(x, y, true);
        const i = op.handleIdx;
        if (target.type === 'hline') target.points[0].price = pt.price;
        else if (target.type === 'vline') target.points[0].t = pt.t;
        else if (target.type === 'long' || target.type === 'short') {
          const isLong = target.type === 'long';
          const minStep = Math.max(1e-7, Math.abs(target.points[0].price) * 0.0002);
          if (i === 0) {
            const dp = pt.price - op.orig.points[0].price;
            target.points[0] = { t: pt.t, price: pt.price };
            target.points[1].price = pt.price;
            target.points[2].price = roundPriceSmart(op.orig.points[2].price + dp);
            target.points[3].price = roundPriceSmart(op.orig.points[3].price + dp);
          } else if (i === 1) {
            target.points[1].t = pt.t;
          } else if (i === 2) {
            target.points[2].price = roundPriceSmart(isLong ? Math.max(target.points[0].price + minStep, pt.price) : Math.min(target.points[0].price - minStep, pt.price));
          } else if (i === 3) {
            target.points[3].price = roundPriceSmart(isLong ? Math.min(target.points[0].price - minStep, pt.price) : Math.max(target.points[0].price + minStep, pt.price));
          }
          const tMid = Math.round((target.points[0].t + target.points[1].t) / 2);
          target.points[2].t = tMid; target.points[3].t = tMid;
        } else if (target.points[i]) {
          target.points[i] = pt;
        }
      } else if (op.mode === 'move') {
        const curL = TN.chart.timeScale().coordinateToLogical(x) || 0;
        const dBars = curL - op.startLogical;
        const dPrice = yToPrice(y) - op.startPrice;
        target.points = op.orig.points.map(p => {
          const l = utcToLogical(p.t);
          const nx = l != null ? logicalToXSafe(l + dBars) : null;
          return {
            t: nx != null ? xToUtc(nx, false) : p.t,
            price: roundPriceSmart(p.price + dPrice)
          };
        });
      }
      requestDraw();
      return;
    }

    if (drawState.draft) {
      const cx = Math.max(0, Math.min(plotW, x)), cy = Math.max(0, Math.min(plotH, y));
      const isFree = drawState.draft.type === 'brush' || drawState.draft.type === 'highlighter';
      const pt = screenToAnchor(cx, cy, !isFree);
      if (isFree) {
        if (Math.hypot(cx - drawState.draft.lastX, cy - drawState.draft.lastY) >= 4) {
          drawState.draft.points.push(pt);
          drawState.draft.lastX = cx; drawState.draft.lastY = cy;
        }
      } else {
        drawState.draft.points[drawState.draft.points.length - 1] = pt;
      }
      requestDraw();
      return;
    }

    if (x < 0 || y < 0 || x > plotW || y > plotH || TN.replay.selectMode || drawState.hideAll) {
      if (drawState.hoveredId || drawState.hoveredHandle !== -1 || drawState.snapPreview) {
        drawState.hoveredId = null; drawState.hoveredHandle = -1; drawState.snapPreview = null;
        requestDraw();
      }
      return;
    }

    const meta = TOOL_MAP[drawState.tool] || TOOL_MAP.cursor;
    if (meta.pts > 0) {
      if (drawState.magnet) {
        screenToAnchor(x, y, true);
        requestDraw();
      } else if (drawState.snapPreview) {
        drawState.snapPreview = null;
        requestDraw();
      }
      return;
    }

    if (drawState.tool === 'eraser') {
      let hov = null;
      for (let i = drawState.drawings.length - 1; i >= 0; i--) {
        if (hitTestShape(drawState.drawings[i], x, y, plotW, plotH)) { hov = drawState.drawings[i].id; break; }
      }
      if (hov !== drawState.hoveredId) { drawState.hoveredId = hov; requestDraw(); }
      return;
    }

    let hIdx = -1;
    const sel = getSelectedDrawing();
    if (sel && !sel.locked && !drawState.lockAll) {
      const handles = getShapeHandles(sel, plotW, plotH);
      for (let i = 0; i < handles.length; i++) {
        if (Math.hypot(x - handles[i].x, y - handles[i].y) <= 9.5) { hIdx = i; break; }
      }
    }
    let hovId = null;
    if (hIdx === -1) {
      for (let i = drawState.drawings.length - 1; i >= 0; i--) {
        if (hitTestShape(drawState.drawings[i], x, y, plotW, plotH)) { hovId = drawState.drawings[i].id; break; }
      }
    }
    if (hIdx !== drawState.hoveredHandle || hovId !== drawState.hoveredId) {
      drawState.hoveredHandle = hIdx; drawState.hoveredId = hovId;
      if (hIdx !== -1) container.style.cursor = 'grab';
      else if (hovId) container.style.cursor = 'move';
      else container.style.cursor = drawState.tool === 'dot_cursor' ? 'cell' : '';
      requestDraw();
    }
  }, { capture: true });

  window.addEventListener('pointerup', (e) => {
    if (drawState.pendingSelect) {
      const ps = drawState.pendingSelect;
      drawState.pendingSelect = null;
      const { x: ux, y: uy } = getStageCoords(e);
      if (Math.hypot(ux - ps.x, uy - ps.y) <= 5) {
        drawState.selectedId = ps.id;
        syncQuickBar(); requestDraw();
        if (window.TNSettings && window.TNSettings.refreshObjectTree) window.TNSettings.refreshObjectTree();
      }
      return;
    }
    if (drawState.dragOp) {
      drawState.dragOp = null;
      saveDrawings(); requestDraw();
      return;
    }
    if (!drawState.draft) return;
    const { x, y } = getStageCoords(e);
    const { plotW, plotH } = getPlotBounds();
    const cx = Math.max(0, Math.min(plotW, x)), cy = Math.max(0, Math.min(plotH, y));

    if (drawState.draft.type === 'brush' || drawState.draft.type === 'highlighter') {
      if (drawState.draft.points.length >= 2) commitNewDrawing(drawState.draft);
      else drawState.draft = null;
      requestDraw();
      return;
    }

    // Drag-and-release support for 2-point tools (and step-1 of 3+ point tools)
    if (drawState.draft.points.length === 2 && drawState.draft.downX != null && Math.hypot(cx - drawState.draft.downX, cy - drawState.draft.downY) > 18) {
      const pt = screenToAnchor(cx, cy, true);
      drawState.draft.points[1] = pt;
      if (drawState.draft.maxPts === 2) {
        commitNewDrawing(drawState.draft, drawState.draft.type === 'callout' ? 'text' : null);
      } else {
        drawState.draft.points.push({ ...pt });
        drawState.draft.downX = null;
        requestDraw();
      }
    }
  }, { capture: true });

  // Double-click finishes Path OR opens full TradingView 4-Tab Settings Dialog on ANY drawing!
  container.addEventListener('dblclick', (e) => {
    if (isUiOverlayEvent(e)) return;
    const { x, y } = getStageCoords(e);
    const { plotW, plotH } = getPlotBounds();
    if (x > plotW || y > plotH) return;

    if (drawState.draft && drawState.draft.maxPts >= 20) {
      e.stopPropagation(); e.preventDefault();
      if (drawState.draft.points.length > 2) drawState.draft.points.pop();
      if (drawState.draft.points.length >= 2) commitNewDrawing(drawState.draft);
      else { drawState.draft = null; requestDraw(); }
      return;
    }

    const sel = getSelectedDrawing();
    if (sel && window.TNSettings) {
      e.stopPropagation(); e.preventDefault();
      window.TNSettings.openToolSettings(sel);
    }
  }, { capture: true });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redoDrawing(); else undoDrawing();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault(); redoDrawing(); return;
    }
    if (e.key === 'Enter' && drawState.draft && drawState.draft.maxPts >= 20) {
      e.preventDefault();
      if (drawState.draft.points.length > 2) drawState.draft.points.pop();
      if (drawState.draft.points.length >= 2) commitNewDrawing(drawState.draft);
      return;
    }
    if (e.key === 'Escape') {
      if (flyoutEl.style.display !== 'none') { closeFlyout(); return; }
      if (drawState.draft) {
        e.preventDefault();
        if (drawState.draft.maxPts >= 20 && drawState.draft.points.length >= 3) {
          drawState.draft.points.pop(); commitNewDrawing(drawState.draft);
        } else { drawState.draft = null; drawState.snapPreview = null; requestDraw(); }
        return;
      }
      if (drawState.tool !== 'cursor') { e.preventDefault(); setDrawingTool('cursor'); return; }
      if (drawState.selectedId) { drawState.selectedId = null; syncQuickBar(); requestDraw(); return; }
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && drawState.selectedId) {
      e.preventDefault();
      deleteDrawingById(drawState.selectedId);
    }
  });

  TN.chart.timeScale().subscribeVisibleLogicalRangeChange(requestDraw);
  chartStage.addEventListener('wheel', requestDraw, { passive: true });
  new ResizeObserver(() => {
    TN.chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    resizeDrawCanvas();
  }).observe(chartStage);

  buildLeftRail();
  renderFavBar();
  resizeDrawCanvas();

  function onSymbolChange() {
    drawState.selectedId = null;
    drawState.hoveredId = null;
    drawState.hoveredHandle = -1;
    drawState.draft = null;
    drawState.dragOp = null;
    drawState.snapPreview = null;
    syncQuickBar();
    if (window.TNSettings && window.TNSettings.refreshObjectTree) window.TNSettings.refreshObjectTree();
    requestDraw();
  }

  window.TNDraw = {
    drawState, TOOL_GROUPS, TOOL_MAP, TPL_KEY, svgWrap, currentSymbol, onSymbolChange,
    requestDraw, drawNow, setDrawingTool, getSelectedDrawing, syncQuickBar,
    pushUndo, undoDrawing, redoDrawing, saveDrawings, saveToolDefault,
    duplicateDrawing, deleteDrawingById, defaultFibLevels, makeDefaultCfg,
    hitTestShape, getPlotBounds, getStageCoords, xToUtc, yToPrice, buildLeftRail
  };
})();
