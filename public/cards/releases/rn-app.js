/*
 * rn-app.js – 🧾 Release notes: every version from assets/releases.js, newest first. Opening the
 * page marks the newest version as seen (hub:seenRelease), which hides the main-page banner.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('releases');
  const R = window.HUB_RELEASES || [], root = $('#rnx'), seen = HUB.store.get('seenRelease', '');
  root.append(el('h2', '', '🧾 What’s new in Cardex'), el('p', 'muted small', `You have Cardex ${R[0] ? R[0].v : ''}.`));
  R.forEach((r, i) => {
    const s = el('section', 'panel rn-rel' + (i === 0 ? ' latest' : ''));
    const h = el('h3', '', `Version ${r.v}`); if (i === 0 && seen !== r.v) h.append(el('span', 'rn-new', 'NEW'));
    s.append(h, el('p', 'small muted', new Date(r.date + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })));
    const ul = el('ul'); r.items.forEach(t => ul.append(el('li', '', t))); s.append(ul); root.append(s);
  });
  if (R[0]) HUB.store.set('seenRelease', R[0].v);
})();
