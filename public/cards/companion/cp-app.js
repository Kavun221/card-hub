/*
 * cp-app.js – Companion card (load last)
 *   Big Mochi, its name, colour and where it appears (every page / main page only / hidden),
 *   how it grows (stages by level) and what makes it happy. Refreshes the XP summary first
 *   (XP.refresh), so the corner companion everywhere shows the newest level and mood.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('companion');
  const root = $('#cp');
  const MOODS = { happy: '😊 Happy – you learned something today', ok: '🙂 Content – you were here yesterday', sleepy: '😴 Sleepy – 2–3 days without learning', sad: '🥺 Missing you – 4+ days away' };
  const save = s => HUB.store.set('pet', Object.assign(PET.settings(), s));

  async function draw() {
    await XP.refresh(false);
    const s = PET.settings(), st = PET.state();
    root.textContent = '';
    const hero = el('div', 'panel cp-hero');
    const big = el('button', 'cp-big'); big.type = 'button'; big.innerHTML = PET.svg(st.stage, s.color, st.mood); big.setAttribute('aria-label', 'Pet ' + s.name);
    const hearts = el('div', 'cp-hearts');
    big.onclick = () => { big.classList.remove('hop'); void big.offsetWidth; big.classList.add('hop'); if (window.SND) SND.play('tap'); const h = el('span', 'heart', '💖'); h.style.left = (40 + Math.random() * 20) + '%'; hearts.append(h); setTimeout(() => h.remove(), 1200); };
    const pic = el('div', 'cp-pic'); pic.append(hearts, big);
    const info = el('div', 'grow');
    info.append(el('div', 'cp-name', s.name), el('div', 'muted', `${PET.STAGES[st.stage]} · level ${st.level}`), el('div', 'cp-mood', MOODS[st.mood]),
      el('div', 'small muted', `🔥 ${st.streak} day streak · +${st.today} XP today`));
    hero.append(pic, info); root.append(hero);

    const p = el('div', 'panel'); p.append(el('h2', '', 'Your companion'));
    const nm = el('input'); nm.value = s.name; nm.maxLength = 16; nm.setAttribute('aria-label', 'Name'); nm.onchange = () => { save({ name: nm.value.trim() || 'Mochi' }); draw(); };
    const w1 = el('label', 'fld'); w1.append(el('span', '', 'Name'), nm); p.append(w1);
    p.append(el('div', 'small muted', 'Colour'));
    const cols = el('div', 'cols');
    Object.keys(PET.COLORS).forEach(c => { const b = el('button', 'col' + (s.color === c ? ' on' : '')); b.type = 'button'; b.style.background = PET.COLORS[c][0]; b.style.borderColor = PET.COLORS[c][1]; b.title = c; b.setAttribute('aria-label', 'Colour ' + c); b.onclick = () => { save({ color: c }); draw(); }; cols.append(b); });
    p.append(cols);
    const wh = el('select'); [['all', 'On every page (bottom-left corner)'], ['home', 'Only on the main page'], ['off', 'Hidden']].forEach(([v, t]) => wh.append(new Option(t, v))); wh.value = s.where;
    wh.onchange = () => { save({ where: wh.value }); HUB.toast(wh.value === 'off' ? `${s.name} will rest` : `${s.name} will be there`); };
    const w2 = el('label', 'fld'); w2.append(el('span', '', 'Where it lives'), wh); p.append(w2);
    root.append(p);

    const g = el('div', 'panel'); g.append(el('h2', '', 'How it grows'));
    const path = el('div', 'path');
    [[0, 'level 1'], [1, 'level 2'], [2, 'level 5'], [3, 'level 10'], [4, 'level 20']].forEach(([k, lv]) => {
      const c = el('div', 'stage' + (st.stage >= k ? ' got' : '')); const pic2 = el('div', 'sp'); pic2.innerHTML = PET.svg(k, s.color, 'ok'); c.append(pic2, el('b', '', PET.STAGES[k]), el('span', 'small muted', lv)); path.append(c);
    });
    g.append(path, el('p', 'small muted', 'Every bit of XP feeds it: study time, focus sessions, quizzes, flashcards, reading, puzzles, language lessons … Learn something every day to keep it happy. Tap it in the corner to hear what it thinks; double-tap to come here.'));
    root.append(g);
  }
  draw();
})();
