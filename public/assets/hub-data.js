/*
 * ============================================================================
 *  hub-data.js – READ-ONLY access to the data of other cards on THIS device
 *  (used by Today, Exam Planner, Habits and Flashcards). Nothing here changes data.
 * ============================================================================
 *  HUB.data.quizzes()          [{ id, title, count }]              Quiz Trainer list
 *  HUB.data.quiz(id)           the full quiz (questions, options, answers)
 *  HUB.data.attempts(id)       its attempts [{ at, right, wrong, pct, full, wrongIds, … }]
 *  HUB.data.timer()            Study Timer data { categories, sessions, running }
 *  HUB.data.studySecs(from, to, catIds?)   study seconds in a time range (optionally per category)
 *  HUB.data.checklists()       Checklists records (boards, lists, cards)
 *  HUB.data.books()            Library books/series (without files)
 *  HUB.data.gameResults()      Mind Games results
 *  HUB.data.dayKey(t)          "2026-12-06" for a time (local date)
 *  HUB.habitAuto               the automatic habits (they tick themselves from other cards)
 *  HUB.habitContext()          loads what the automatic habits need (books, focus sessions …)
 *  HUB.habitDone(h, day, ctx)  is habit h done on day "YYYY-MM-DD"? (your tick OR the automatic rule)
 *
 *  Note: a card's data is on a device once that card has been opened there (or synced).
 *  Safety: an IndexedDB database that doesn't exist yet is NOT created by reading it
 *  (that would give the real card an empty database without its tables).
 * ============================================================================
 */
(function () {
  'use strict';
  /** Open an existing IndexedDB database, or null if it doesn't exist on this device. */
  const openExisting = name => new Promise(resolve => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    let created = false;
    const req = indexedDB.open(name);
    req.onupgradeneeded = () => { created = true; req.transaction.abort(); };   // didn't exist → don't create it
    req.onsuccess = () => resolve(created ? null : req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  const getAll = (db, store, key) => new Promise(resolve => {
    try {
      if (!db.objectStoreNames.contains(store)) return resolve(key !== undefined ? null : []);
      const t = db.transaction(store, 'readonly').objectStore(store);
      const r = key !== undefined ? t.get(key) : t.getAll();
      r.onsuccess = () => resolve(r.result); r.onerror = () => resolve(key !== undefined ? null : []);
    } catch { resolve(key !== undefined ? null : []); }
  });
  const qt = async key => { const db = await openExisting('quiz-trainer'); if (!db) return null; const v = await getAll(db, 'kv', key); db.close(); return v; };

  HUB.data = {
    dayKey: (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    quizzes: async () => ((await qt('index')) || []).filter(q => !q.deleted),
    quiz: id => qt('quiz:' + id),
    attempts: async id => (await qt('att:' + id)) || [],
    timer: () => HUB.store.get('timerData', null) || { categories: [], sessions: [], running: { active: false } },
    studySecs: (from, to, cats) => {
      const t = HUB.data.timer();
      let secs = 0;
      (t.sessions || []).forEach(s => { if (s.deleted || (cats && cats.length && !cats.includes(s.cat))) return; const a = Math.max(from, s.start), b = Math.min(to, s.end); if (b > a) secs += (b - a) / 1000; });
      const r = t.running;                                       // the timer that is running right now
      if (r && r.active && (!cats || !cats.length || cats.includes(r.cat))) { const a = Math.max(from, r.start), b = Math.min(to, Date.now()); if (b > a) secs += (b - a) / 1000; }
      return secs;
    },
    checklists: () => (HUB.store.get('clData', []) || []).filter(r => !r.deleted),
    books: async () => { const db = await openExisting('card-hub-library'); if (!db) return []; const v = await getAll(db, 'books'); db.close(); return (v || []).filter(b => !b.deleted); },
    gameResults: () => HUB.store.get('gmResults', []) || []
  };

  /* --------------------------- habits (Habits + Today) --------------------------- */
  const dayStart = key => new Date(key + 'T00:00').getTime();
  HUB.habitAuto = {
    study30: { name: 'Study 30 minutes', icon: '📚', test: (day) => HUB.data.studySecs(dayStart(day), dayStart(day) + 86400000) >= 1800 },
    puzzle: { name: 'Solve the Daily puzzle', icon: '🧩', test: (day, c) => c.games.some(r => r.daily === day && r.won) },
    read: { name: 'Read', icon: '📖', test: (day, c) => c.books.some(b => b.lastRead && HUB.data.dayKey(b.lastRead) === day) },
    focus: { name: 'One focus session', icon: '🍅', test: (day, c) => c.focus.some(f => HUB.data.dayKey(f.start) === day) },
    workout: { name: 'Work out', icon: '🏋️', test: (day, c) => c.fitness.some(r => r.kind === 'workout' && r.date === day) },
    water: { name: 'Reach the water goal', icon: '💧', test: (day, c) => HUB.data.fitDay(day, c.fitness).water >= HUB.data.fitGoals(c.fitness).water },
    steps: { name: 'Reach the step goal', icon: '👟', test: (day, c) => HUB.data.fitDay(day, c.fitness).steps >= HUB.data.fitGoals(c.fitness).steps }
  };
  /* Fitness card data (cards/fitness): a day's steps = highest value, water = imported or the sum tapped on all devices */
  HUB.data.fitDay = (day, recs) => {
    const r = (recs || (HUB.store.get('rec:fitness', []) || [])).filter(x => !x.deleted && x.kind === 'day' && x.date === day);
    const imp = r.find(x => String(x.id).endsWith('-import')) || {};
    return { steps: Math.max(0, ...r.map(x => x.steps || 0)), water: Math.max(imp.water || 0, r.filter(x => !String(x.id).endsWith('-import')).reduce((a, x) => a + (x.water || 0), 0)) };
  };
  HUB.data.fitGoals = recs => Object.assign({ water: 2500, steps: 8000, perWeek: 3 }, (recs || (HUB.store.get('rec:fitness', []) || [])).find(x => x.id === 'goals' && !x.deleted) || {});
  HUB.habitContext = async () => ({
    books: await HUB.data.books(),
    games: HUB.data.gameResults(),
    focus: (HUB.store.get('rec:focus', []) || []).filter(r => !r.deleted),
    fitness: (HUB.store.get('rec:fitness', []) || []).filter(r => !r.deleted)
  });
  HUB.habitDone = (h, day, ctx) => !!((h.days || {})[day]) || !!(h.auto && HUB.habitAuto[h.auto] && ctx && HUB.habitAuto[h.auto].test(day, ctx));
  /** current streak: days in a row up to today (today may still be open) */
  HUB.habitStreak = (h, ctx) => {
    let n = 0;
    for (let d = 0; d < 1000; d++) {
      const key = HUB.data.dayKey(Date.now() - d * 86400000);
      if (HUB.habitDone(h, key, ctx)) n++; else if (d > 0) break;
    }
    return n;
  };
})();
