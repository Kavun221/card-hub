/*
 * col-app.js – Card collection: every achievement is also a collectible card (load last)
 * Unlocked cards show their art (icon, rarity frame, shine); locked ones a "?" with the hint.
 * Tap a card to flip it and read how you got it. Same data as Achievements (xp-core.js).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('collection');
  const root = $('#co');
  let rar = '';

  async function draw() {
    const r = await XP.refresh();
    root.textContent = '';
    const counts = {}; XP.ACH.forEach(a => { const c = counts[a.rarity] || (counts[a.rarity] = [0, 0]); c[1]++; if (r.unlocked.includes(a.id)) c[0]++; });
    const top = el('div', 'panel'); top.append(el('h2', '', `${r.unlocked.length} of ${XP.ACH.length} cards collected`));
    const bar = el('div', 'bar'); const f = el('div'); f.style.width = (r.unlocked.length / XP.ACH.length * 100) + '%'; bar.append(f); top.append(bar);
    const chips = el('div', 'chips rar');
    [['', 'All']].concat(Object.keys(XP.RARITY).map(k => [k, `${XP.RARITY[k][0]} ${counts[k] ? counts[k][0] + '/' + counts[k][1] : ''}`])).forEach(([k, t]) => {
      const c = el('button', 'chip' + (rar === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { rar = k; draw(); }; chips.append(c);
    });
    top.append(chips); root.append(top);
    const album = el('div', 'album');
    XP.ACH.filter(a => !rar || a.rarity === rar).forEach((a, i) => {
      const got = r.unlocked.includes(a.id), [rn, rc] = XP.RARITY[a.rarity];
      const c = el('button', 'cc ' + a.rarity + (got ? ' got' : ' locked'));
      c.type = 'button'; c.style.setProperty('--rc', rc); c.style.setProperty('--h', String((i * 47) % 360));
      c.setAttribute('aria-label', got ? `${a.name}, ${rn} card` : `Locked card: ${a.how}`);
      const front = el('div', 'face front');
      front.append(el('div', 'cc-no', '#' + String(XP.ACH.indexOf(a) + 1).padStart(2, '0')), el('div', 'cc-art', got ? a.icon : '?'), el('div', 'cc-name', got ? a.name : '???'), el('div', 'cc-rar', rn));
      const back = el('div', 'face back');
      back.append(el('div', 'cc-name', a.name), el('p', '', a.how), el('div', 'cc-rar', got ? '✓ Collected' : 'Not yet'));
      c.append(front, back);
      c.onclick = () => { c.classList.toggle('flipped'); if (window.SND) SND.play('flip'); };
      album.append(c);
    });
    root.append(album);
  }
  draw();
})();
