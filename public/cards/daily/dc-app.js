/*
 * dc-app.js – Daily challenge: 3 small tasks a day, ticked automatically (load last)
 *   Which 3 tasks: picked from TASKS with a random generator seeded with today's date, so
 *   every device shows the same challenge and tomorrow brings new ones. Nothing is downloaded.
 *   Each task checks other cards' data for TODAY (study time, flashcard reviews, pages …).
 *   All 3 done → "Claim" gives 40 XP (HUB.activity 'daily', once a day) and keeps the streak.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('daily');
  const root = $('#dc');
  const DAY = 86400000;
  const today = () => HUB.data.dayKey();
  const start = () => new Date(today() + 'T00:00').getTime();
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  const act = k => HUB.activity.on(today(), k);
  const TASKS = [
    ['study15', '⏱', 'Study for 15 minutes', '../timer/', async () => [Math.round(HUB.data.studySecs(start(), start() + DAY) / 60), 15]],
    ['study30', '📚', 'Study for 30 minutes', '../focus/', async () => [Math.round(HUB.data.studySecs(start(), start() + DAY) / 60), 30]],
    ['focus1', '🍅', 'Finish one focus session', '../focus/', async () => [rec('focus').filter(f => HUB.data.dayKey(f.start) === today()).length, 1]],
    ['flash10', '🗂️', 'Review 10 flashcards', '../flashcards/', async () => [act('flash'), 10]],
    ['quiz1', '🧠', 'Finish a quiz run', '../quiz-trainer/', async () => { let n = 0; for (const q of await HUB.data.quizzes()) n += (await HUB.data.attempts(q.id)).filter(a => HUB.data.dayKey(a.at) === today()).length; return [n, 1]; }],
    ['puzzle1', '🧩', 'Solve a puzzle in Mind Games', '../games/', async () => [HUB.data.gameResults().filter(r => r.won && HUB.data.dayKey(r.at) === today()).length, 1]],
    ['read10', '📖', 'Read 10 pages', '../library/', async () => [Math.round((RG.days()[today()] || { pages: 0 }).pages), 10]],
    ['lang1', '🗣️', 'Do one language lesson', '../languages/', async () => [act('lang'), 1]],
    ['speak5', '🎙️', 'Say 5 sentences in Speaking practice', '../speak/', async () => [act('speak'), 5]],
    ['speed1', '⚡', 'Play a speed round', '../speed/', async () => [act('speed'), 1]],
    ['boss1', '🐉', 'Fight a boss', '../boss/', async () => [act('boss'), 1]],
    ['note1', '📝', 'Write a note', '../notes/', async () => [rec('notes').filter(n => HUB.data.dayKey(n.created) === today()).length, 1]]
  ];
  function seeded(str) { let h = 1779033703 ^ str.length; for (const c of str) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function pick(day) {
    const rnd = seeded('daily-' + day), pool = TASKS.slice(), out = [];
    while (out.length < 3 && pool.length) { const t = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; if (out.some(o => o[0].slice(0, 4) === t[0].slice(0, 4))) continue; out.push(t); }
    return out;
  }
  const claimed = day => HUB.activity.on(day, 'daily') > 0;
  function streak() { let n = 0; for (let i = 0; i < 1000; i++) { const d = HUB.data.dayKey(Date.now() - i * DAY); if (claimed(d)) n++; else if (i > 0) break; } return n; }

  async function draw() {
    root.textContent = '';
    const tasks = pick(today());
    const res = await Promise.all(tasks.map(t => t[4]().catch(() => [0, 1])));
    const done = res.filter(([h, n]) => h >= n).length;
    const hero = el('div', 'panel dc-hero');
    hero.append(el('div', 'dc-date', new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })), el('div', 'dc-big', `${done} / 3`), el('div', 'muted', `🔥 ${streak()} day streak`));
    root.append(hero);
    tasks.forEach((t, i) => {
      const [have, need] = res[i], ok = have >= need;
      const row = el('a', 'dc-task' + (ok ? ' ok' : '')); row.href = t[3];
      const tx = el('div', 'grow'); tx.append(el('div', 'dt', `${t[1]} ${t[2]}`));
      const bar = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, have / need * 100) + '%'; bar.append(f); tx.append(bar);
      row.append(el('span', 'chk', ok ? '✓' : ''), tx, el('span', 'small muted', `${Math.min(have, need)} / ${need}`));
      root.append(row);
    });
    const c = el('div', 'row center');
    if (claimed(today())) c.append(el('div', 'claimed', '🌟 Challenge complete – +40 XP. New tasks tomorrow!'));
    else { const b = el('button', 'btn primary big', done === 3 ? '🌟 Claim 40 XP' : `Finish all 3 to claim`); b.type = 'button'; b.disabled = done < 3; b.onclick = () => { HUB.activity.add('daily'); if (window.SND) SND.play('win'); HUB.toast('🌟 +40 XP – see you tomorrow!'); draw(); }; c.append(b); }
    root.append(c);
    root.append(el('p', 'muted small', 'Tasks tick themselves from your other cards. Everyone gets the same three today; they change at midnight.'));
  }
  HUB.activity.store.syncNow();
  draw();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  window.DC = { pick };
})();
