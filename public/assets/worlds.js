/*
 * ============================================================================
 *  worlds.js – the card WORLDS and their daily WORLD QUESTS (shared)
 * ============================================================================
 *  HUB.WORLDS     the groups of cards. The main page uses them for its group chips, the 🗺 Worlds
 *                 map and the 📜 Quest log; Achievements uses them for world badges; Season pass
 *                 shows the world quests. { id, name, icon, title, c1, c2, cats: [card categories] }
 *  HUB.worldOf(card) → world id
 *  HUB.quests.today()  → [{ world, id, icon, text, href, have, need, done }]   one quest per world
 *                 Picked with a generator seeded with today's date (the same on every device, new
 *                 ones at midnight). They tick themselves from other cards' data for TODAY.
 *  HUB.quests.claim()  gives +15 XP (activity 'quest') once for every finished quest – called by
 *                 the world map and the Season pass. Which were paid is kept in hub:questsPaid.
 *  HUB.openedToday(id) → true if the card was opened today from the main page (hub:openedToday)
 * ============================================================================
 */
(function () {
  'use strict';
  HUB.WORLDS = [
    { id: 'study', name: 'Study', icon: '📚', title: 'Scholar Peaks', c1: '#6c5ce7', c2: '#4dabf7', cats: ['Study', 'Learning'] },
    { id: 'plan', name: 'Productivity', icon: '✅', title: 'Task Town', c1: '#0ca678', c2: '#66d9e8', cats: ['Productivity'] },
    { id: 'read', name: 'Reading', icon: '📖', title: 'Library Isles', c1: '#a9746e', c2: '#f4a261', cats: ['Reading'] },
    { id: 'health', name: 'Health', icon: '❤️', title: 'Vital Valley', c1: '#e8590c', c2: '#ffa94d', cats: ['Health'] },
    { id: 'life', name: 'Life', icon: '🏡', title: 'Home Harbor', c1: '#1c7ed6', c2: '#63e6be', cats: ['Life'] },
    { id: 'fun', name: 'Fun & rewards', icon: '🎮', title: 'Arcade Bay', c1: '#d6336c', c2: '#ffd43b', cats: ['Fun'] },
    { id: 'play', name: 'Brain training', icon: '🧠', title: 'Puzzle Woods', c1: '#2b8a3e', c2: '#a9e34b', cats: ['Brain training'] },
    { id: 'couple', name: 'Couple', icon: '💞', title: 'Love Lagoon', c1: '#e64980', c2: '#ffa8a8', cats: ['Couple'] },
    { id: 'tools', name: 'Tools', icon: '🛠️', title: 'The Workshop', c1: '#495057', c2: '#adb5bd', cats: ['Tools'] },
    { id: 'info', name: 'Info', icon: '👤', title: 'Info Tower', c1: '#5f3dc4', c2: '#b197fc', cats: ['Info'] }
  ];
  HUB.worldOf = c => (HUB.WORLDS.find(w => w.cats.includes(c.category)) || HUB.WORLDS[HUB.WORLDS.length - 1]).id;

  const DAY = 86400000;
  const today = () => HUB.data.dayKey();
  const start = () => new Date(today() + 'T00:00').getTime();
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  const act = k => (HUB.activity ? HUB.activity.on(today(), k) : 0);
  const opened = id => { const o = HUB.store.get('openedToday', {}) || {}; return o.day === today() && (o.ids || []).includes(id) ? 1 : 0; };
  HUB.openedToday = id => !!opened(id);
  const safe = f => () => { try { return f(); } catch { return [0, 1]; } };
  const studyMin = () => Math.round((HUB.data.studySecs ? HUB.data.studySecs(start(), start() + DAY) : 0) / 60);
  const isToday = t => t && HUB.data.dayKey(t) === today();

  // [id, icon, text, card folder, () => [have, need]]
  const POOL = {
    study: [['flash10', '🗂️', 'Review 10 flashcards', 'flashcards', () => [act('flash'), 10]], ['lang1', '🗣️', 'Do a language lesson', 'languages', () => [act('lang'), 1]],
      ['study20', '⏱', 'Study for 20 minutes', 'timer', () => [studyMin(), 20]], ['speak5', '🎙️', 'Say 5 good sentences out loud', 'speak', () => [act('speakGood'), 5]],
      ['story1', '📖', 'Read a language story', 'stories', () => [act('story'), 1]], ['write10', '✍️', 'Write 10 characters on the Writing pad', 'writepad', () => [act('write'), 10]],
      ['typing1', '⌨️', 'Finish a typing test', 'typing', () => [act('typing'), 1]], ['diary1', '📔', 'Write in your language diary', 'diary', () => [act('diary'), 1]],
      ['listen5', '🎧', 'Get 5 listening sentences right', 'speak', () => [act('listen'), 5]], ['explain1', '🧠', 'Explain a topic in Interview trainer', 'interview', () => [act('explain'), 1]]],
    plan: [['note1', '📝', 'Write a note', 'notes', () => [rec('notes').filter(n => isToday(n.created)).length, 1]], ['today', '☀️', 'Plan your day on Today', 'today', () => [opened('today'), 1]],
      ['capture1', '➕', 'Capture or sort 1 thing in Quick capture', 'capture', () => [act('capture'), 1]], ['cal', '📅', 'Check your Calendar', 'calendar', () => [opened('calendar'), 1]],
      ['proj1', '🧭', 'Move a project task forward', 'projects', () => [act('project'), 1]], ['map1', '🕸️', 'Add to a concept map', 'conceptmap', () => [act('conceptmap'), 1]]],
    read: [['lib', '📚', 'Open a book in the Library', 'library', () => [opened('library'), 1]], ['goal', '🎯', 'Check your Reading goals', 'reading', () => [opened('reading'), 1]]],
    health: [['sleep1', '😴', 'Do your sleep & mood check-in', 'sleep', () => [rec('sleep').some(r => r.id === today()) ? 1 : 0, 1]],
      ['gym1', '🏋️', 'Log a workout', 'fitness', () => [rec('fitness').filter(r => r.kind === 'workout' && r.date === today()).length, 1]],
      ['breathe1', '🫁', 'Do a breathing exercise', 'breathe', () => [act('breathe'), 1]], ['meds1', '💊', 'Tick off your medicine', 'meds', () => [act('meds'), 1]],
      ['routine1', '☀️', 'Finish a routine', 'routines', () => [act('routine'), 1]]],
    life: [['budget1', '💰', 'Log an expense or income', 'budget', () => [rec('budget').filter(r => r.type === 'tx' && r.date === today()).length, 1]],
      ['gift', '🎁', 'Look at Coming up in Gift ideas', 'gifts', () => [opened('gifts'), 1]], ['chore1', '🧹', 'Finish a chore or water a plant', 'chores', () => [act('chore'), 1]],
      ['meal1', '🍽️', 'Plan a meal', 'meals', () => [act('meal'), 1]]],
    fun: [['daily', '🌟', 'Claim the Daily challenge', 'daily', () => [act('daily'), 1]], ['boss1', '🐉', 'Fight a boss', 'boss', () => [act('boss'), 1]],
      ['speed1', '⚡', 'Play a speed round', 'speed', () => [act('speed'), 1]], ['movie5', '🎬', 'Swipe 5 movies or series', 'movies', () => [rec('movies').filter(r => isToday(r.at)).length, 5]]],
    play: [['puzzle1', '🧩', 'Solve a puzzle in Mind Games', 'games', () => [(HUB.data.gameResults ? HUB.data.gameResults() : []).filter(r => r.won && isToday(r.at)).length, 1]]],
    couple: [['memory1', '🫙', 'Add a memory to the Memory jar', 'memoryjar', () => [act('memory'), 1]], ['duel1', '⚡', 'Play a Live duel', 'coupleduel', () => [act('coupleDuel'), 1]],
      ['games1', '🎲', 'Check your Couple games', 'couplegames', () => [opened('couplegames'), 1]], ['date1', '💌', 'Look at this week’s Date night', 'datenight', () => [opened('datenight'), 1]], ['dq1', '❔', 'Answer the Daily question', 'dailyq', () => [act('dailyq'), 1]]],
    tools: [['sounds', '🎧', 'Study with a sound from Sounds', 'sounds', () => [opened('sounds'), 1]], ['voice', '🎙', 'Try a voice in the Voice pack', 'voice', () => [opened('voice'), 1]]],
    info: [['about', '👤', 'Visit About me', 'about-me', () => [opened('about-me'), 1]]]
  };
  function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  const cards = () => (window.HUB_CARDS || []).filter(c => c.status === 'ready');

  function todayQuests() {
    const day = today(), have = new Set(cards().map(c => c.id));
    return HUB.WORLDS.map(w => {
      const pool = (POOL[w.id] || []).filter(q => have.has(q[3]));
      if (!pool.length) return null;
      const q = pool[Math.floor(seeded(day + ':' + w.id)() * pool.length)];
      const [h, n] = safe(q[4])();
      return { world: w.id, id: q[0], icon: q[1], text: q[2], href: `cards/${q[3]}/`, have: Math.min(h, n), need: n, done: h >= n };
    }).filter(Boolean);
  }
  function claim() {
    const day = today(), paid = HUB.store.get('questsPaid', {}) || {}, list = paid.day === day ? paid.worlds || [] : [];
    let n = 0;
    todayQuests().forEach(q => { if (q.done && !list.includes(q.world)) { list.push(q.world); n++; if (HUB.activity) HUB.activity.add('quest'); } });
    HUB.store.set('questsPaid', { day, worlds: list });
    return n;
  }
  HUB.quests = { today: todayQuests, claim, POOL };
})();
