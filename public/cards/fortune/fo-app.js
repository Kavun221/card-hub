/*
 * fo-app.js – Daily fortune (load last)
 *   Flip today's card: a motivational line + a just-for-fun reading for your sign (default ♊ Gemini)
 *   for TODAY and for THIS MONTH. Card Hub makes the reading itself from fo-data.js with a random
 *   generator seeded by the date and the sign – the same on all devices, new every day/month.
 *   It is entertainment, not real astrology, and nothing is fetched from the internet.
 *   Settings: hub:fortuneSign (this device).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('fortune');
  const root = $('#fo');
  const seeded = str => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  function reading(sign, day) {
    const r = seeded(`${sign}|${day}`), m = seeded(`${sign}|${day.slice(0, 7)}`), q = seeded(`line|${day}`);
    return {
      line: pick(q, FO.LINES),
      day: [pick(r, FO.DAY.open), pick(r, FO.DAY.focus), 'Tip: ' + pick(r, FO.DAY.advice)],
      lucky: { color: pick(r, FO.DAY.colors), number: 1 + Math.floor(r() * 99), word: pick(r, FO.DAY.words) },
      energy: { mind: 3 + Math.floor(r() * 3), energy: 2 + Math.floor(r() * 4), luck: 2 + Math.floor(r() * 4) },
      month: [`${new Date(day + 'T12:00').toLocaleDateString([], { month: 'long' })} is ${pick(m, FO.MONTH.theme)}.`, pick(m, FO.MONTH.chance), 'Take care: ' + pick(m, FO.MONTH.care)]
    };
  }

  function draw() {
    root.textContent = '';
    const sign = HUB.store.get('fortuneSign', 'gemini'), S = FO.SIGNS.find(s => s[0] === sign) || FO.SIGNS[2];
    const day = HUB.data.dayKey(), R = reading(S[0], day);
    const flipped = HUB.store.get('fortuneFlipped', '') === day;
    const card = el('button', 'fcard' + (flipped ? ' flipped' : '')); card.type = 'button'; card.setAttribute('aria-label', 'Flip today’s card');
    const front = el('div', 'face front'); front.append(el('div', 'stars', '✦ ✧ ✦'), el('div', 'fi', '🔮'), el('div', 'ft', 'Tap to reveal today'), el('div', 'small', new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })));
    const back = el('div', 'face back'); back.append(el('div', 'small up', 'Today’s line'), el('div', 'quote', `“${R.line}”`));
    card.append(front, back);
    card.onclick = () => { if (card.classList.contains('flipped')) return; card.classList.add('flipped'); HUB.store.set('fortuneFlipped', day); if (window.SND) SND.play('flip'); setTimeout(draw, 650); };
    root.append(card);
    if (!flipped) { root.append(el('p', 'muted small center', 'One card a day – a new one tomorrow.')); return; }
    const p = el('div', 'panel'); const h = el('div', 'row'); h.append(el('h2', 'grow', `${S[1]} ${S[2]} – today`));
    const sel = el('select'); FO.SIGNS.forEach(([id, ic, n]) => sel.append(new Option(`${ic} ${n}`, id))); sel.value = S[0]; sel.setAttribute('aria-label', 'Your sign');
    sel.onchange = () => { HUB.store.set('fortuneSign', sel.value); draw(); };
    h.append(sel); p.append(h);
    R.day.forEach(t => p.append(el('p', '', t)));
    const meters = el('div', 'meters');
    [['🧠 Mind', R.energy.mind], ['⚡ Energy', R.energy.energy], ['🍀 Luck', R.energy.luck]].forEach(([n, v]) => meters.append(el('div', 'meter', `${n} ${'★'.repeat(v)}${'☆'.repeat(5 - v)}`)));
    p.append(meters, el('div', 'lucky', `Lucky colour: ${R.lucky.color} · number: ${R.lucky.number} · word: ${R.lucky.word}`));
    root.append(p);
    const mp = el('div', 'panel'); mp.append(el('h2', '', `${S[1]} ${S[2]} – this month`)); R.month.forEach(t => mp.append(el('p', '', t))); root.append(mp);
    root.append(el('p', 'muted small center', 'Just for fun: Card Hub writes these readings itself – it is not real astrology. The motivational line is the same for everyone today.'));
  }
  draw();
  window.FORTUNE = { reading };
})();
