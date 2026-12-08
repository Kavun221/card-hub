/*
 * ============================================================================
 *  tour.js – 🧭 a 4-step first-run tour of the main page
 * ============================================================================
 *  Shown once (hub:tourDone) when the cards screen first appears, and again from
 *  ⚙️ Settings → App → “Show the tour again” (index.html?tour=1). Each step dims the page,
 *  lights up one part (search, views, Store, the round buttons) and explains it in one line.
 *  ← → / Enter / Esc work; nothing is sent anywhere.
 * ============================================================================
 */
window.HUB = window.HUB || {};
(function (HUB) {
  'use strict';
  const STEPS = [
    ['.search-row .search', '🔍 Find anything', 'Type to find an extension. Tap 📌 to keep a search as a chip for next time.'],
    ['.view-switch', '👁 Your views', 'Browse as Select, Worlds, Carousel or Grid. ⋯ shows the views you have hidden.'],
    ['#vStore:not([hidden]), .view-switch', '🛍 The Store', 'Add or remove extensions – and turn whole views on or off. The Store always stays.'],
    ['.cx-actions', '🎲 ⚙️ ☀️', 'A random extension, Settings & site monitor (speed, uptime, keys, reports), and light or dark mode.']
  ];
  let i = 0, box = null, tip = null, dim = null;
  const done = () => { try { localStorage.setItem('hub:tourDone', 'true'); } catch { /* ignore */ } };
  function end() { [dim, box, tip].forEach(x => x && x.remove()); dim = box = tip = null; removeEventListener('keydown', key, true); removeEventListener('resize', place); done(); }
  function key(e) { if (e.key === 'Escape') { e.preventDefault(); end(); } else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } }
  function target() { const sels = STEPS[i][0].split(','); for (const s of sels) { const t = document.querySelector(s.trim()); if (t && t.getClientRects().length) return t; } return null; }
  function place() {
    const t = target(); if (!t || !box) return;
    const r = t.getBoundingClientRect(), pad = 6;
    Object.assign(box.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const below = r.bottom + 14 + tip.offsetHeight < innerHeight;
    const left = Math.min(Math.max(12, r.left + r.width / 2 - tip.offsetWidth / 2), innerWidth - tip.offsetWidth - 12);
    Object.assign(tip.style, { left: left + 'px', top: (below ? r.bottom + 14 : Math.max(12, r.top - tip.offsetHeight - 14)) + 'px' });
  }
  function go(n) {
    if (n >= STEPS.length) return end();
    i = Math.max(0, n);
    const t = target(); if (!t) return go(i + 1);
    t.scrollIntoView({ block: 'nearest' });
    const [, title, text] = STEPS[i];
    tip.textContent = '';
    const h = HUB.el('b', 'tour-t', title), p = HUB.el('p', 'tour-p', text), row = HUB.el('div', 'tour-row');
    const skip = HUB.el('button', 'tour-skip', 'Skip'); skip.type = 'button'; skip.onclick = end;
    const dots = HUB.el('span', 'tour-dots', STEPS.map((_, k) => (k === i ? '●' : '○')).join(' '));
    const back = HUB.el('button', 'tour-btn ghost', '‹'); back.type = 'button'; back.disabled = i === 0; back.setAttribute('aria-label', 'Back'); back.onclick = () => go(i - 1);
    const next = HUB.el('button', 'tour-btn', i === STEPS.length - 1 ? 'Done' : 'Next ›'); next.type = 'button'; next.onclick = () => go(i + 1);
    row.append(skip, dots, back, next); tip.append(h, p, row);
    requestAnimationFrame(() => { place(); next.focus({ preventScroll: true }); });
  }
  HUB.tour = {
    start() {
      if (box) return;
      dim = HUB.el('div', 'tour-dim'); dim.onclick = end;
      box = HUB.el('div', 'tour-box'); tip = HUB.el('div', 'tour-tip'); tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', 'Tour of Cardex');
      document.body.append(dim, box, tip);
      addEventListener('keydown', key, true); addEventListener('resize', place);
      go(0);
    },
    /** the main page asks: show it now? (first time, or ?tour=1) */
    maybe() { let seen = false; try { seen = localStorage.getItem('hub:tourDone') === 'true'; } catch { seen = true; } if (!seen || /[?&]tour=1/.test(location.search)) setTimeout(() => HUB.tour.start(), 700); }
  };
})(window.HUB);
