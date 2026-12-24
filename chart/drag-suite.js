/* TradeNata — Drag Suite
 * Semua popup / panel / dock bisa digeser-geser (pointer drag).
 * - Popover topbar & modal: geser dari header-nya (.tb-pop-head / .tv-modal-head / dst)
 * - Replay dock & color palette: geser dari area kosongnya (bukan tombol)
 * - Klik-dua-kali pada handle = kembalikan ke posisi default
 * - Posisi tidak di-persist (reset saat reload), tapi bertahan selama halaman terbuka
 */
(() => {
  if (window.TNDrag) return;

  const HEADER_RULES = [
    ['.tb-popover', '.tb-pop-head'],
    ['.tv-modal', '.tv-modal-head'],
    ['.tv-sym-modal', '.tv-sym-head'],
    ['.bt-modal', '.bt-modal-head'],
    ['.tv-tree-drawer', '.tv-tree-head'],
    ['.bt-panel', '.bt-head'],
    ['.pine-dock', '.pine-head']
  ];
  const FREE_RULES = ['.replay-dock', '.ds-swatch-pop', '.draw-style-bar'];
  const INTERACTIVE = 'button, input, select, textarea, a, label, option, [data-nodrag]';
  const FIXED_HEIGHT = ['.bt-panel', '.tv-tree-drawer', '.pine-dock'];
  const FIXED_WIDTH = ['.pine-dock'];
  const THRESHOLD = 3;

  const style = document.createElement('style');
  style.id = 'tn-drag-style';
  style.textContent = `
    .tb-pop-head,
    .tv-modal-head, .tv-sym-head, .bt-head, .bt-modal-head, .tv-tree-head, .pine-head {
      cursor: grab;
      touch-action: none;
    }
    .replay-dock { cursor: grab; }
    .replay-dock button, .replay-dock select { cursor: pointer; }
    .draw-style-bar { cursor: grab; }
    .draw-style-bar button, .draw-style-bar select, .draw-style-bar input { cursor: pointer; }
    .tn-drag-active { will-change: left, top; }
    .tn-drag-active.tb-popover,
    .tn-drag-active.tv-modal,
    .tn-drag-active.tv-sym-modal,
    .tn-drag-active.bt-modal {
      box-shadow: 0 26px 64px rgba(0, 0, 0, 0.62) !important;
    }
    body.tn-dragging, body.tn-dragging * { cursor: grabbing !important; user-select: none !important; }
  `;
  document.head.appendChild(style);

  let pending = null;   // { el, sx, sy }
  let drag = null;      // { el, sx, sy, ox, oy, w, h, moved }

  function resolveTarget(e) {
    const t = e.target;
    if (!t || !t.closest) return null;
    for (const [rootSel, headSel] of HEADER_RULES) {
      const root = t.closest(rootSel);
      if (!root) continue;
      const head = t.closest(headSel);
      if (!head || !root.contains(head)) continue;
      if (t.closest(INTERACTIVE)) return null;
      return root;
    }
    for (const sel of FREE_RULES) {
      const root = t.closest(sel);
      if (!root) continue;
      if (t.closest(INTERACTIVE)) return null;
      return root;
    }
    return null;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function beginDrag(el, sx, sy) {
    const r = el.getBoundingClientRect();
    el.style.position = 'fixed';
    el.style.left = r.left + 'px';
    el.style.top = r.top + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.margin = '0';
    if (el.classList.contains('replay-dock')) el.style.transform = 'none';
    if (FIXED_HEIGHT.some(s => el.matches(s))) el.style.height = r.height + 'px';
    if (FIXED_WIDTH.some(s => el.matches(s))) el.style.width = r.width + 'px';
    el.style.zIndex = '380';
    el.classList.add('tn-dragged', 'tn-drag-active');
    document.body.classList.add('tn-dragging');
    drag = { el, sx, sy, ox: r.left, oy: r.top, w: r.width, h: r.height };
  }

  function onMove(e) {
    if (!pending && !drag) return;
    if (!drag) {
      const dx = e.clientX - pending.sx, dy = e.clientY - pending.sy;
      if (Math.abs(dx) + Math.abs(dy) < THRESHOLD) return;
      beginDrag(pending.el, pending.sx, pending.sy);
      pending = null;
    }
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    const left = clamp(drag.ox + dx, -(drag.w - 72), window.innerWidth - 72);
    const top = clamp(drag.oy + dy, 0, window.innerHeight - 32);
    drag.el.style.left = left + 'px';
    drag.el.style.top = top + 'px';
    e.preventDefault();
  }

  function onUp() {
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('pointercancel', onUp, true);
    pending = null;
    if (drag) {
      const el = drag.el;
      el.classList.remove('tn-drag-active');
      el.style.zIndex = '';
      document.body.classList.remove('tn-dragging');
      drag = null;
      // Telan klik yang mungkin terpicu setelah drag (biar tidak menutup popover/modal).
      const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', swallow, true);
      setTimeout(() => window.removeEventListener('click', swallow, true), 140);
    }
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag || pending) return;
    const el = resolveTarget(e);
    if (!el) return;
    pending = { el, sx: e.clientX, sy: e.clientY };
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
  });

  function resetEl(el) {
    ['position', 'left', 'top', 'right', 'bottom', 'width', 'height', 'margin', 'transform', 'zIndex'].forEach(p => el.style.removeProperty(p));
    el.classList.remove('tn-dragged', 'tn-drag-active');
  }

  document.addEventListener('dblclick', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    for (const [rootSel, headSel] of HEADER_RULES) {
      const root = t.closest(rootSel);
      if (root && t.closest(headSel) && root.contains(t.closest(headSel)) && root.classList.contains('tn-dragged')) {
        resetEl(root);
        return;
      }
    }
    for (const sel of FREE_RULES) {
      const root = t.closest(sel);
      if (root && root.classList.contains('tn-dragged') && !t.closest(INTERACTIVE)) { resetEl(root); return; }
    }
  });

  window.TNDrag = { reset: resetEl };
})();
