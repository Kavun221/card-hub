/*
 * ============================================================================
 *  xp-core.js – XP, levels, streaks and achievements (used by many cards)
 * ============================================================================
 *  XP is NOT stored – it is worked out from what you did in every card, so it is the same
 *  on all synced devices and can never be counted twice. XP.events() builds a list of
 *  { t (time), src, xp } from:
 *    ⏱ study      1 XP / minute (Study Timer)        🍅 focus     10 / focus session
 *    🧠 quiz       5 / run + 1 / right answer          🎯 mock      30 / mock exam, +50 if passed
 *    🗂️ flash      2 / flashcard review                🔁 habit     5 / habit ticked on a day
 *    🧩 puzzle     15 / puzzle solved                  📖 read      1 / 2 pages, +50 / book finished
 *    📝 note       3 / note                            ✅ task      5 / checklist card done
 *    🐉 boss       10 / fight, +60 / win               ⚡ speed     1 / right answer
 *    ⚔️ duel       15 / duel                           🗣️ lang      20 / lesson, 15 / text read, 5 / writing task
 *    🎙️ speak      3 / spoken sentence with ≥ 60 %         🏋️ fit       15 / workout + 1 / 2 min, +5 water / step goal
 *    🌟 daily      40 / daily challenge completed      🏅 cert      200 / certification passed
 *  (activity-only things come from assets/activity.js)
 *
 *  ADD A NEW XP SOURCE (future cards): push to XP.SOURCES and add a few lines in events().
 *
 *  Levels: level L needs 50·L·(L+1) XP in total (100, 300, 600, 1000 …).
 *  XP.refresh() works everything out, saves a small summary for the pet and the main page
 *  (localStorage hub:xpCache) and returns { events, total, level, stats, unlocked, newly, streak }.
 *  Level-ups and new achievements are announced once (toast + sound if the sound card is loaded).
 * ============================================================================
 */
window.XP = window.XP || {};
(function (XP) {
  'use strict';
  const DAY = 86400000;
  const rec = name => (HUB.store.get('rec:' + name, []) || []).filter(r => !r.deleted);
  const dk = t => HUB.data.dayKey(t);

  XP.SOURCES = {
    study: ['⏱', 'Study time'], focus: ['🍅', 'Focus sessions'], quiz: ['🧠', 'Quizzes'], mock: ['🎯', 'Mock exams'],
    flash: ['🗂️', 'Flashcards'], habit: ['🔁', 'Habits'], puzzle: ['🧩', 'Puzzles'], read: ['📖', 'Reading'],
    note: ['📝', 'Notes'], task: ['✅', 'Tasks'], boss: ['🐉', 'Boss battles'], speed: ['⚡', 'Speed rounds'],
    duel: ['⚔️', 'Duels'], lang: ['🗣️', 'Languages'], speak: ['🎙️', 'Speaking'], fit: ['🏋️', 'Fitness'], job: ['🎤', 'Interview practice'], daily: ['🌟', 'Daily challenges'], cert: ['🏅', 'Certifications'], life: ['🪞', 'Check-ins & reflection']
  };

  let cacheQuiz = null;
  async function quizAttempts() {
    if (cacheQuiz) return cacheQuiz;
    const out = [];
    try { for (const q of await HUB.data.quizzes()) (await HUB.data.attempts(q.id)).forEach(a => out.push(Object.assign({ quiz: q.id, title: q.title }, a))); } catch { /* no quiz data here */ }
    return (cacheQuiz = out);
  }

  XP.events = async () => {
    const ev = [], push = (t, src, xp) => { if (t && xp > 0) ev.push({ t, src, xp }); };
    (HUB.data.timer().sessions || []).forEach(s => { if (!s.deleted && s.end > s.start) push(s.start, 'study', Math.floor((s.end - s.start) / 60000)); });
    rec('focus').forEach(f => push(f.start, 'focus', 10));
    (await quizAttempts()).forEach(a => push(a.at, 'quiz', 5 + (a.right || 0)));
    rec('mock').forEach(m => push(m.at, 'mock', 30 + (m.passed ? 50 : 0)));
    rec('habits').forEach(h => Object.keys(h.days || {}).forEach(d => { if (h.days[d]) push(new Date(d + 'T12:00').getTime(), 'habit', 5); }));
    HUB.data.gameResults().forEach(r => { if (r.won) push(r.at, 'puzzle', 15); });
    const rd = {}; rec('reading').filter(r => r.kind === 'day').forEach(r => { rd[r.day] = (rd[r.day] || 0) + (r.pages || 0); });
    Object.entries(rd).forEach(([d, p]) => push(new Date(d + 'T12:00').getTime(), 'read', Math.floor(p / 2)));
    (await HUB.data.books()).forEach(b => { if (b.finished) push(b.finishedAt || b.lastRead || b.updated, 'read', 50); });
    rec('notes').forEach(n => push(n.created, 'note', 3));
    HUB.data.checklists().forEach(c => { if (c.type === 'card' && c.done) push(c.updated, 'task', 5); });
    // 🏋️ Fitness: 15 per workout + 1 per 2 minutes; +5 water goal, +5 step goal per day
    const fit = rec('fitness');
    fit.filter(r => r.kind === 'workout').forEach(w => push(new Date(w.date + 'T12:00').getTime(), 'fit', 15 + Math.floor((w.mins || 0) / 2)));
    if (HUB.data.fitDay) { const g = HUB.data.fitGoals(fit); [...new Set(fit.filter(r => r.kind === 'day').map(r => r.date))].forEach(d => { const v = HUB.data.fitDay(d, fit), t = new Date(d + 'T12:00').getTime(); if (v.water >= g.water) push(t, 'fit', 5); if (v.steps >= g.steps) push(t, 'fit', 5); }); }
    rec('certs').forEach(c => { if (c.status === 'passed' && c.passed) push(new Date(c.passed + 'T12:00').getTime(), 'cert', 200); });
    // things only the activity log knows (assets/activity.js)
    const W = { flash: 2, boss: 10, bossWin: 60, speedRight: 1, duel: 15, lang: 20, langRead: 15, langWrite: 5, langTest: 50, speakGood: 3, interview: 10, daily: 40, quest: 15, listen: 2, shadow: 2, explain: 10, typing: 10, diary: 15, conceptmap: 2, project: 5, meal: 3, meds: 2, breathe: 5, chore: 3, routine: 10, capture: 1, sleepLog: 5, reflect: 30, story: 15, storyQuiz: 10, write: 1, memory: 5, datenight: 25, coupleDuel: 10, dailyq: 5, trivia: 2, convo: 10, nudge: 1, phonecheck: 1, security: 5, privacy: 1, libraries: 3, releases: 1, scam: 2, settings: 1, vault: 1, golive: 1, install: 1, digest: 2 };
    const SRC = { flash: 'flash', boss: 'boss', bossWin: 'boss', speedRight: 'speed', duel: 'duel', lang: 'lang', langRead: 'lang', langWrite: 'lang', langTest: 'lang', speakGood: 'speak', interview: 'job', daily: 'daily', quest: 'daily', listen: 'speak', shadow: 'speak', explain: 'job', typing: 'lang', diary: 'lang', conceptmap: 'study', project: 'life', meal: 'life', meds: 'life', breathe: 'life', chore: 'life', routine: 'life', capture: 'life', sleepLog: 'life', reflect: 'life', story: 'lang', storyQuiz: 'lang', write: 'lang', memory: 'life', datenight: 'life', coupleDuel: 'life', dailyq: 'life', trivia: 'study', convo: 'lang', nudge: 'life', phonecheck: 'life', security: 'life', privacy: 'life', libraries: 'life', releases: 'life', scam: 'life', settings: 'life', vault: 'life', golive: 'life', install: 'life', digest: 'life' };
    rec('activity').forEach(r => Object.entries(r.counts || {}).forEach(([k, n]) => { if (W[k]) push(new Date(r.day + 'T12:00').getTime(), SRC[k], W[k] * n); }));
    return ev.sort((a, b) => a.t - b.t);
  };

  XP.need = L => 50 * L * (L + 1);
  XP.levelOf = total => {
    let L = 0; while (XP.need(L + 1) <= total) L++;
    const from = XP.need(L), to = XP.need(L + 1);
    return { level: L + 1, into: total - from, span: to - from, pct: (total - from) / (to - from) * 100 };
  };
  XP.title = lv => ['Rookie', 'Apprentice', 'Explorer', 'Scholar', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Legend', 'Mythic'][Math.min(9, Math.floor((lv - 1) / 5))];

  /** counts used by achievements */
  async function stats(events) {
    const act = {}, maxv = {};
    rec('activity').forEach(r => { Object.entries(r.counts || {}).forEach(([k, v]) => { act[k] = (act[k] || 0) + v; }); Object.entries(r.max || {}).forEach(([k, v]) => { maxv[k] = Math.max(maxv[k] || 0, v); }); });
    const att = await quizAttempts();
    const fit = rec('fitness');
    const days = [...new Set(events.map(e => dk(e.t)))].sort();
    let best = 0, run = 0, prev = null;
    days.forEach(d => { const t = new Date(d + 'T12:00').getTime(); run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    let cur = 0; for (let i = 0; i < 2000; i++) { const d = dk(Date.now() - i * DAY); if (days.includes(d)) cur++; else if (i > 0) break; }
    const by = s => events.filter(e => e.src === s);
    return {
      studyHours: by('study').reduce((a, e) => a + e.xp, 0) / 60, focus: by('focus').length, quizRuns: att.length,
      perfect: att.filter(a => a.pct === 100).length, mocks: rec('mock').length, mockPassed: rec('mock').filter(m => m.passed).length,
      flash: act.flash || 0, habitDays: by('habit').length, puzzles: by('puzzle').length,
      pages: Object.values(rec('reading').filter(r => r.kind === 'day')).reduce((a, r) => a + (r.pages || 0), 0),
      books: (await HUB.data.books()).filter(b => b.finished).length, notes: rec('notes').length, tasks: by('task').length,
      bossWins: act.bossWin || 0, bosses: act.boss || 0, speedBest: maxv.speedRight || 0, duels: act.duel || 0,
      workouts: fit.filter(r => r.kind === 'workout').length, gym: fit.filter(r => r.kind === 'workout' && r.gym).length,
      langTests: act.langTest || 0, interviews: act.interview || 0, reflections: act.reflect || 0, sleepLogs: act.sleepLog || 0, stories: act.story || 0, written: act.write || 0,
      lang: act.lang || 0, speak: act.speak || 0, speakGood: act.speakGood || 0, daily: act.daily || 0, certs: rec('certs').filter(c => c.status === 'passed').length,
      streak: cur, bestStreak: best, activeDays: days.length, quests: act.quest || 0, diaries: act.diary || 0, typings: act.typing || 0,
      explored: exploredWorlds()
    };
  }

  // world badges: a world counts as explored when every (unlocked) card in it was opened on this device
  const WORLD_BADGES = [['study', '🏔️', 'Scholar Peaks', ['Study', 'Learning']], ['plan', '🏘️', 'Task Town', ['Productivity']], ['read', '🏝️', 'Library Isles', ['Reading']],
    ['health', '🌋', 'Vital Valley', ['Health']], ['life', '⚓', 'Home Harbor', ['Life']], ['fun', '🎡', 'Arcade Bay', ['Fun']], ['play', '🌲', 'Puzzle Woods', ['Brain training']],
    ['tools', '🔧', 'The Workshop', ['Tools']], ['info', '🗼', 'Info Tower', ['Info']]];
  function exploredWorlds() {
    const o = HUB.store.get('openedCards', {}) || {}, out = {};
    WORLD_BADGES.forEach(([id, , , cats]) => { const cs = (window.HUB_CARDS || []).filter(c => cats.includes(c.category) && !(HUB.isLocked && HUB.isLocked(c))); out[id] = cs.length > 0 && cs.every(c => o[c.id]); });
    return out;
  }

  // [id, icon, name, how, rarity, test(stats, level)]
  XP.ACH = [
    ['first-steps', '👣', 'First steps', 'Earn your first XP', 'common', (s, l, t) => t > 0],
    ['study-1', '⏱', 'Warming up', 'Study 1 hour', 'common', s => s.studyHours >= 1],
    ['study-10', '📚', 'Bookworm', 'Study 10 hours', 'rare', s => s.studyHours >= 10],
    ['study-50', '🎓', 'Dedicated', 'Study 50 hours', 'epic', s => s.studyHours >= 50],
    ['study-200', '🏛️', 'Scholar of the realm', 'Study 200 hours', 'legendary', s => s.studyHours >= 200],
    ['focus-1', '🍅', 'Tomato timer', 'Finish a focus session', 'common', s => s.focus >= 1],
    ['focus-50', '🔥', 'Deep focus', '50 focus sessions', 'epic', s => s.focus >= 50],
    ['quiz-1', '🧠', 'Curious mind', 'Finish a quiz run', 'common', s => s.quizRuns >= 1],
    ['quiz-25', '🧩', 'Quiz regular', '25 quiz runs', 'rare', s => s.quizRuns >= 25],
    ['perfect', '💯', 'Flawless', 'A quiz run with 100 %', 'epic', s => s.perfect >= 1],
    ['mock-1', '🎯', 'Dress rehearsal', 'Take a mock exam', 'common', s => s.mocks >= 1],
    ['mock-pass', '🏆', 'Exam ready', 'Pass a mock exam', 'rare', s => s.mockPassed >= 1],
    ['mock-5', '👑', 'Unshakeable', 'Pass 5 mock exams', 'legendary', s => s.mockPassed >= 5],
    ['flash-50', '🗂️', 'Card shark', 'Review 50 flashcards', 'common', s => s.flash >= 50],
    ['flash-500', '🃏', 'Memory palace', 'Review 500 flashcards', 'epic', s => s.flash >= 500],
    ['habit-7', '🔁', 'Habit forming', 'Tick 7 habit days', 'common', s => s.habitDays >= 7],
    ['habit-100', '🌳', 'Rooted', 'Tick 100 habit days', 'epic', s => s.habitDays >= 100],
    ['puzzle-1', '🧩', 'Puzzler', 'Solve a puzzle', 'common', s => s.puzzles >= 1],
    ['puzzle-30', '🦉', 'Wise owl', 'Solve 30 puzzles', 'rare', s => s.puzzles >= 30],
    ['pages-100', '📖', 'Page turner', 'Read 100 pages', 'common', s => s.pages >= 100],
    ['book-1', '📕', 'The end', 'Finish a book', 'rare', s => s.books >= 1],
    ['book-12', '📚', 'Library card', 'Finish 12 books', 'legendary', s => s.books >= 12],
    ['notes-10', '📝', 'Note taker', 'Write 10 notes', 'common', s => s.notes >= 10],
    ['tasks-25', '✅', 'Getting things done', 'Finish 25 tasks', 'rare', s => s.tasks >= 25],
    ['boss-1', '🐉', 'Dragon slayer', 'Win a boss battle', 'rare', s => s.bossWins >= 1],
    ['boss-10', '⚔️', 'Monster hunter', 'Win 10 boss battles', 'epic', s => s.bossWins >= 10],
    ['speed-10', '⚡', 'Quick thinker', '10 right in one speed round', 'rare', s => s.speedBest >= 10],
    ['speed-20', '🌩️', 'Lightning', '20 right in one speed round', 'epic', s => s.speedBest >= 20],
    ['duel-1', '🤝', 'Challenger', 'Play a duel', 'common', s => s.duels >= 1],
    ['lang-1', '🗣️', 'Hello world', 'Finish a language lesson', 'common', s => s.lang >= 1],
    ['lang-20', '🌍', 'Polyglot path', 'Finish 20 language lessons', 'epic', s => s.lang >= 20],
    ['speak-1', '🎙️', 'First words', 'Say a sentence in Speaking practice', 'common', s => s.speak >= 1],
    ['speak-100', '🗨️', 'Chatterbox', '100 good spoken sentences', 'epic', s => s.speakGood >= 100],
    ['gym-1', '🏋️', 'First rep', 'Log a workout', 'common', s => s.workouts >= 1],
    ['gym-25', '💪', 'Gym regular', '25 gym visits', 'rare', s => s.gym >= 25],
    ['fit-100', '🏆', 'Athlete', '100 workouts', 'epic', s => s.workouts >= 100],
    ['langtest-1', '🎓', 'Level up!', 'Pass a language level test', 'rare', s => s.langTests >= 1],
    ['interview-10', '🎤', 'Interview ready', 'Answer 10 interview questions', 'rare', s => s.interviews >= 10],
    ['reflect-4', '🪞', 'Looking back', 'Write 4 weekly reflections', 'rare', s => s.reflections >= 4],
    ['sleep-30', '🌙', 'Sleep tracker', '30 sleep & mood check-ins', 'rare', s => s.sleepLogs >= 30],
    ['story-5', '📖', 'Bookworm abroad', 'Read 5 language stories', 'common', s => s.stories >= 5],
    ['write-100', '✍️', 'Calligrapher', 'Write 100 characters on the Writing pad', 'rare', s => s.written >= 100],
    ['daily-1', '🌟', 'Daily doer', 'Complete a daily challenge', 'common', s => s.daily >= 1],
    ['daily-30', '💫', 'Unstoppable', 'Complete 30 daily challenges', 'legendary', s => s.daily >= 30],
    ['cert-1', '🏅', 'Certified', 'Pass a certification', 'epic', s => s.certs >= 1],
    ['cert-3', '🎖️', 'Triple crown', 'Pass 3 certifications', 'legendary', s => s.certs >= 3],
    ['streak-3', '🔥', 'On a roll', '3-day streak', 'common', s => s.bestStreak >= 3],
    ['streak-7', '🔥', 'Week warrior', '7-day streak', 'rare', s => s.bestStreak >= 7],
    ['streak-30', '☄️', 'Unbreakable', '30-day streak', 'legendary', s => s.bestStreak >= 30],
    ['level-5', '⭐', 'Rising star', 'Reach level 5', 'common', (s, l) => l >= 5],
    ['level-10', '🌠', 'Shooting star', 'Reach level 10', 'rare', (s, l) => l >= 10],
    ['level-25', '🌌', 'Galaxy brain', 'Reach level 25', 'legendary', (s, l) => l >= 25],
    ['quest-10', '🏆', 'Quest hunter', 'Finish 10 world quests', 'rare', s => s.quests >= 10],
    ['diary-7', '📔', 'Dear diary', 'Write 7 language diary entries', 'rare', s => s.diaries >= 7],
    ['typing-10', '⌨️', 'Swift fingers', 'Finish 10 typing tests', 'common', s => s.typings >= 10],
    ...WORLD_BADGES.map(([id, icon, name]) => [`world-${id}`, icon, `${name} explorer`, `Open every card in ${name}`, 'epic', s => s.explored[id]]),
    ['world-all', '🗺️', 'World traveller', 'Explore every world', 'legendary', s => Object.values(s.explored).every(Boolean)]
  ].map(([id, icon, name, how, rarity, test]) => ({ id, icon, name, how, rarity, test }));
  XP.RARITY = { common: ['Common', '#8a94a6'], rare: ['Rare', '#3d8bfd'], epic: ['Epic', '#a259ff'], legendary: ['Legendary', '#f0a500'] };

  XP.refresh = async (announce = true) => {
    cacheQuiz = null;
    const events = await XP.events();
    const total = events.reduce((a, e) => a + e.xp, 0);
    const lv = XP.levelOf(total);
    const st = await stats(events);
    const unlocked = XP.ACH.filter(a => { try { return a.test(st, lv.level, total); } catch { return false; } }).map(a => a.id);
    const today = dk(Date.now());
    const todayXp = events.filter(e => dk(e.t) === today).reduce((a, e) => a + e.xp, 0);
    const last = events.length ? events[events.length - 1].t : 0;
    const old = HUB.store.get('xpCache', null);
    const seen = new Set(HUB.store.get('achSeen', null) || unlocked);       // first run: nothing is "new"
    const newly = unlocked.filter(id => !seen.has(id));
    HUB.store.set('achSeen', [...new Set([...seen, ...unlocked])]);
    HUB.store.set('xpCache', { total, level: lv.level, pct: lv.pct, today: todayXp, last, streak: st.streak, ach: unlocked.length, at: Date.now() });
    if (announce) {
      if (old && lv.level > old.level) { HUB.toast(`⭐ Level up! You are now level ${lv.level}`); if (window.SND) SND.play('level'); }
      else if (newly.length) { const a = XP.ACH.find(x => x.id === newly[0]); HUB.toast(`${a.icon} Achievement: ${a.name}${newly.length > 1 ? ` (+${newly.length - 1} more)` : ''}`); if (window.SND) SND.play('win'); }
    }
    return { events, total, level: lv, stats: st, unlocked, newly, streak: st.streak };
  };
})(window.XP);
