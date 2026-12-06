/*
 * ach-app.js – Achievements card: level, XP bar, streak, XP per source, all badges (load last)
 * Everything comes from XP.refresh() (xp-core.js) – nothing here is saved except which
 * achievements you have already seen (so new ones are announced once).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('achievements');
  const root = $('#ac');
  let filter = 'all';

  async function draw() {
    const r = await XP.refresh();
    root.textContent = '';
    const lv = r.level;
    const hero = el('div', 'panel ac-hero');
    const badge = el('div', 'lvl'); badge.append(el('small', '', 'LEVEL'), el('b', '', String(lv.level)));
    const info = el('div', 'grow');
    info.append(el('div', 'ac-title', `${XP.title(lv.level)} · ${r.total.toLocaleString()} XP`));
    const bar = el('div', 'bar big'); const f = el('div'); f.style.width = lv.pct + '%'; bar.append(f);
    info.append(bar, el('div', 'muted small', `${lv.into} / ${lv.span} XP to level ${lv.level + 1}`));
    hero.append(badge, info);
    root.append(hero);
    const st = el('div', 'stats');
    const today = HUB.store.get('xpCache', {}).today || 0;
    [[`🔥 ${r.streak}`, 'day streak'], [`🏅 ${r.stats.bestStreak}`, 'best streak'], [`+${today}`, 'XP today'], [`${r.unlocked.length}/${XP.ACH.length}`, 'achievements']]
      .forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', v), el('span', '', k)); st.append(s); });
    root.append(st);

    // XP per source
    const by = {}; r.events.forEach(e => { by[e.src] = (by[e.src] || 0) + e.xp; });
    const src = el('div', 'panel'); src.append(el('h2', '', 'Where your XP comes from'));
    const max = Math.max(1, ...Object.values(by));
    Object.entries(by).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => {
      const [icon, name] = XP.SOURCES[k] || ['•', k];
      const row = el('div', 'srow'); const b = el('div', 'bar grow'); const ff = el('div'); ff.style.width = (v / max * 100) + '%'; b.append(ff);
      row.append(el('span', 'sn', `${icon} ${name}`), b, el('span', 'small muted', v.toLocaleString() + ' XP')); src.append(row);
    });
    if (!r.events.length) src.append(el('p', 'muted', 'Study, read, play a puzzle or review flashcards – every card gives XP.'));
    root.append(src);

    // badges
    const bp = el('div', 'panel'); const h = el('div', 'row'); h.append(el('h2', 'grow', 'Achievements'));
    const chips = el('div', 'chips');
    [['all', 'All'], ['got', 'Unlocked'], ['todo', 'Locked']].forEach(([k, t]) => { const c = el('button', 'chip' + (filter === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { filter = k; draw(); }; chips.append(c); });
    h.append(chips); bp.append(h);
    const grid = el('div', 'ach-grid');
    XP.ACH.forEach(a => {
      const got = r.unlocked.includes(a.id);
      if ((filter === 'got' && !got) || (filter === 'todo' && got)) return;
      const c = el('div', 'ach ' + (got ? 'got ' : 'locked ') + a.rarity);
      c.style.setProperty('--rc', XP.RARITY[a.rarity][1]);
      c.append(el('div', 'ai', got ? a.icon : '🔒'), el('div', 'an', a.name), el('div', 'ah', a.how), el('div', 'ar', XP.RARITY[a.rarity][0]));
      grid.append(c);
    });
    bp.append(grid); root.append(bp);
    const how = el('details', 'panel'); how.append(el('summary', '', 'How to earn XP'));
    const ul = el('ul', 'small');
    ['⏱ Study: 1 XP per minute', '🍅 Focus session: 10', '🧠 Quiz run: 5 + 1 per right answer', '🎯 Mock exam: 30, passed +50', '🗂️ Flashcard review: 2', '🔁 Habit ticked: 5',
      '🧩 Puzzle solved: 15', '📖 Reading: 1 per 2 pages, book finished +50', '📝 Note: 3 · ✅ Task done: 5', '🐉 Boss fight: 10, win +60 · ⚡ Speed round: 1 per right answer',
      '⚔️ Duel: 15 · 🗣️ Language lesson: 20, text read: 15, writing task: 5 · 🎙️ Spoken sentence (≥ 60 %): 3', '🎓 Language level test passed: 50 · 🎤 Interview answer: 10', '🏋️ Workout: 15 + 1 per 2 min, water/step goal: 5 each · 🌟 Daily challenge: 40 · 🏅 Certification passed: 200'].forEach(t => ul.append(el('li', '', t)));
    how.append(ul); root.append(how);
  }
  draw();
})();
