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

  /*
   * 📬 tell people what's new – writes an e-mail in YOUR mail app (mailto:): the newest version's notes and
   * a link to Cardex, with your list in BCC so nobody sees the others' addresses. The list stays on this
   * device (hub:newsList) and is never sent anywhere by Cardex. (Sending by itself needs the future login.)
   */
  if (R[0]) {
    const sec = el('section', 'panel rn-mail');
    sec.append(el('h3', '', '📬 Tell people what’s new'), el('p', 'small muted', 'Opens your own e-mail app with the newest notes written for you. Addresses go in BCC and stay on this device.'));
    const ta = el('textarea', 'rn-to'); ta.rows = 3; ta.placeholder = 'E-mail addresses, one per line or separated by commas'; ta.value = (HUB.store.get('newsList', []) || []).join('\n');
    const msg = el('p', 'small muted');
    const parse = () => [...new Set(ta.value.split(/[\s,;]+/).map(x => x.trim()).filter(x => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(x)))];
    ta.addEventListener('input', () => { const l = parse(); HUB.store.set('newsList', l); msg.textContent = l.length ? `${l.length} address${l.length === 1 ? '' : 'es'}` : ''; });
    const site = location.origin + location.pathname.replace(/cards\/releases\/.*$/, '');
    const b = el('button', 'btn primary', '✉️ Write the e-mail'); b.type = 'button';
    b.onclick = () => {
      const list = parse(); if (!list.length) { HUB.toast('Add at least one e-mail address'); return; }
      const body = [`What's new in Cardex ${R[0].v}:`, ''].concat(R[0].items.map(x => '• ' + x), ['', `Open Cardex: ${site}`, '', '(You get this because you use Cardex. Reply if you want to be left out next time.)']).join('\n');
      const href = `mailto:?bcc=${encodeURIComponent(list.join(','))}&subject=${encodeURIComponent(`What's new in Cardex ${R[0].v}`)}&body=${encodeURIComponent(body)}`;
      HUB.store.set('newsLast', { v: R[0].v, at: Date.now(), n: list.length });
      let a = document.getElementById('rnMailto'); if (!a) { a = el('a'); a.id = 'rnMailto'; a.hidden = true; document.body.append(a); }
      a.href = href; a.click();
    };
    const last = HUB.store.get('newsLast', null);
    sec.append(ta, msg, b); if (last) sec.append(el('p', 'small muted', `Last written for version ${last.v} to ${last.n} people, ${new Date(last.at).toLocaleDateString()}.`));
    root.append(sec);
  }
})();
