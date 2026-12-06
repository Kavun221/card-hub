/*
 * ============================================================================
 *  td-app.js – Today: your day at a glance (load last)
 * ============================================================================
 *  Reads the other cards (assets/hub-data.js and their synced record lists) and shows:
 *    tiles      ⏱ studied today · 🍅 focus sessions · 🗂️ flashcards due · 🧩 Daily puzzles solved
 *    🎓 next exam (countdown + next milestone) · ✅ checklist cards due soon or overdue
 *    📖 continue reading · 🔁 habits (tick them here) · 📌 pinned links and notes
 *  Each box links to its card. It fetches fresh synced data when it opens (Study Timer, Focus,
 *  Flashcards, Exams, Habits, Links, Notes) and redraws every minute.
 *  Nothing is changed here except ticking a habit (the same as in the Habits card).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('today');
  const root = $('#td');
  const S = { focus: ['focus/history.json'], flashcards: ['flashcards/cards.json'], exams: ['exams/exams.json'], habits: ['habits/habits.json'], links: ['links/links.json'], notes: ['notes/notes.json'] };
  Object.keys(S).forEach(k => { S[k] = HUB.records(k, S[k][0]); });
  const go = path => `../${path}/index.html`;
  const DAY = 86400000;
  const fmtMin = secs => { const m = Math.round(secs / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

  function box(title, path, cls) {
    const p = el('section', 'panel ' + (cls || ''));
    const h = el('div', 'bhead'); h.append(el('h2', '', title));
    if (path) { const a = el('a', 'open', 'Open ›'); a.href = go(path); h.append(a); }
    p.append(h); return p;
  }
  function tile(icon, value, label, path, hot) {
    const a = el('a', 'tile' + (hot ? ' hot' : '')); a.href = go(path);
    a.append(el('div', 'ti', icon), el('b', '', value), el('span', '', label)); return a;
  }

  let drawing = false, again = false;
  async function draw() {
    if (drawing) { again = true; return; }
    drawing = true;
    try { await render(); } finally { drawing = false; if (again) { again = false; draw(); } }
  }
  async function render() {
    const now = new Date(), today = HUB.data.dayKey(), t0 = new Date(today + 'T00:00').getTime();
    const frag = document.createDocumentFragment();
    const h = now.getHours();
    const hello = el('div', 'hello');
    hello.append(el('h1', '', h < 5 ? 'Good night 🌙' : h < 12 ? 'Good morning ☀️' : h < 18 ? 'Good afternoon 🌤️' : 'Good evening 🌆'), el('div', 'muted', now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })));
    frag.append(hello);

    // ---------------- tiles ----------------
    const studied = HUB.data.studySecs(t0, Date.now());
    const running = (HUB.data.timer().running || {}).active;
    const focusToday = S.focus.all().filter(f => HUB.data.dayKey(f.start) === today);
    const due = S.flashcards.all().filter(c => (c.due || 0) <= Date.now()).length;
    const puzzles = HUB.data.gameResults().filter(r => r.daily === today && r.won);
    const tiles = el('div', 'tiles');
    tiles.append(tile('⏱', fmtMin(studied), running ? 'studied · timer running' : 'studied today', 'timer', running),
      tile('🍅', String(focusToday.length), focusToday.length === 1 ? 'focus session' : 'focus sessions', 'focus'),
      tile('🗂️', String(due), due === 1 ? 'flashcard due' : 'flashcards due', 'flashcards', due > 0),
      tile('🧩', String(puzzles.length), puzzles.length === 1 ? 'Daily puzzle solved' : 'Daily puzzles solved', 'games'));
    frag.append(tiles);

    const grid = el('div', 'tgrid'); frag.append(grid);

    // ---------------- next exam ----------------
    const exams = S.exams.all().filter(e => e.date >= today && !e.result).sort((a, b) => a.date.localeCompare(b.date));
    if (exams.length) {
      const e = exams[0], n = Math.ceil((new Date(e.date + 'T09:00') - Date.now()) / DAY);
      const b = box('🎓 Next exam', 'exams');
      b.append(el('div', 'exn', e.name), el('div', 'big', n > 0 ? `${n} day${n === 1 ? '' : 's'}` : 'Today!'), el('div', 'muted small', new Date(e.date + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })));
      const next = (e.plan || []).filter(p => !p.done).sort((a, c) => (a.date || '9').localeCompare(c.date || '9'))[0];
      if (next) b.append(el('div', 'nextm', `Next: ${next.text}${next.date ? ' · ' + new Date(next.date + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' }) : ''}`));
      if (exams.length > 1) b.append(el('div', 'muted small', `+ ${exams.length - 1} more exam${exams.length > 2 ? 's' : ''}`));
      grid.append(b);
    }

    // ---------------- checklist cards due ----------------
    const cl = HUB.data.checklists();
    const soon = HUB.data.dayKey(Date.now() + 2 * DAY);
    const cards = cl.filter(r => r.type === 'card' && !r.done && r.due && r.due <= soon).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6);
    if (cards.length) {
      const b = box('✅ Due soon', 'checklist');
      const lists = new Map(cl.filter(r => r.type === 'list').map(r => [r.id, r]));
      cards.forEach(c => {
        const late = c.due < today, l = lists.get(c.list);
        const row = el('div', 'drow'); row.append(el('span', 'grow', c.title), el('span', 'small ' + (late ? 'late' : c.due === today ? 'tod' : 'muted'), late ? 'late' : c.due === today ? 'today' : new Date(c.due + 'T12:00').toLocaleDateString([], { weekday: 'short' })));
        if (l) row.title = l.title;
        b.append(row);
      });
      grid.append(b);
    }

    // ---------------- habits ----------------
    const habits = S.habits.all().filter(x => !x.archived);
    const ctx = await HUB.habitContext();
    const hb = box('🔁 Habits', 'habits');
    if (!habits.length) hb.append(el('p', 'muted small', 'No habits yet – add some in the Habits card.'));
    habits.forEach(x => {
      const done = HUB.habitDone(x, today, ctx);
      const row = el('div', 'hrow');
      const t = el('button', 'tick' + (done ? ' on' : ''), done ? '✓' : ''); t.type = 'button'; t.setAttribute('aria-label', (done ? 'Untick ' : 'Tick ') + x.name);
      t.onclick = () => { x.days = Object.assign({}, x.days); if (x.days[today]) delete x.days[today]; else x.days[today] = true; S.habits.put(x); };
      row.append(t, el('span', 'grow', `${x.icon || '✅'} ${x.name}`), el('span', 'small muted', `🔥 ${HUB.habitStreak(x, ctx)}`));
      hb.append(row);
    });
    grid.append(hb);

    // ---------------- continue reading ----------------
    const books = (await HUB.data.books()).filter(b => b.percent > 0 && !b.finished).sort((a, b) => (b.lastRead || 0) - (a.lastRead || 0)).slice(0, 3);
    if (books.length) {
      const b = box('📖 Continue reading', 'library');
      books.forEach(x => { const row = el('div', 'brow'); const bar = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, x.percent) + '%'; bar.append(f); row.append(el('div', 'bt', x.title || 'Untitled'), bar, el('span', 'small muted', Math.round(x.percent) + '%')); b.append(row); });
      grid.append(b);
    }

    // ---------------- pinned ----------------
    const links = S.links.all().filter(l => l.pinned), notes = S.notes.all().filter(n => n.pinned);
    if (links.length || notes.length) {
      const b = box('📌 Pinned', null);
      links.slice(0, 8).forEach(l => { const a = el('a', 'pin', '🔗 ' + (l.title || l.url)); a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; b.append(a); });
      notes.slice(0, 6).forEach(n => { const a = el('a', 'pin', '📝 ' + (n.title || 'Untitled note')); a.href = go('notes'); b.append(a); });
      grid.append(b);
    }
    root.textContent = ''; root.append(frag);
  }

  // fresh data from your other devices
  Object.values(S).forEach(s => { s.onChange(draw); s.syncNow(); });
  if (window.TM) { TM.load(); TM.onChange = draw; TM.syncNow().then(draw).catch(() => {}); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  setInterval(draw, 60000);
  draw();
  if (window.RM) RM.soon();                      // keep the reminder helper's list fresh (flashcards due, exam countdown)
})();
