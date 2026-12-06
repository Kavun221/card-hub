/*
 * ============================================================================
 *  gm-core.js – Mind Games card: shared tools for every game
 * ============================================================================
 *  Each game is its own file (gm-sudoku.js, gm-crossword.js …) and registers itself:
 *    GM.register({ id, name, icon, about, levels: [{ id, name }], score: 'time' | 'points' | 'tries',
 *                  start(box, { level, rng, daily, saved }, api) })
 *  start() draws the game into "box". "api" gives the game:
 *    api.timer       a running clock (api.timer.seconds(), .pause(), .resume())
 *    api.save(state) remember an unfinished game (Continue button in the menu)
 *    api.finish({ score?, won })   game over → result saved + synced, result screen shown
 *    api.setInfo(text)             small text in the game's top bar (moves, mistakes …)
 *
 *  Random puzzles: GM.rng(seed) gives a repeatable random generator. "Daily puzzle" uses
 *  today's date as seed, so it is the SAME puzzle on your PC and your phone.
 *
 *  Results (saved here in localStorage "hub:gmResults", synced to card-hub-data
 *  games/results.json):  { id, game, level, daily, score, seconds, won, at }
 *  Statistics are worked out from the results: GM.stats(game, level).
 *
 *  Functions (window.GM)
 *    GM.register(game) · GM.games · GM.rng(seed) · GM.shuffle(arr, rng) · GM.todaySeed(gameId, level)
 *    GM.fmtTime(sec) · GM.results() · GM.addResult(r) · GM.stats(game, level)
 *    GM.savedGame(game) / GM.saveGame(game, data) / GM.clearSaved(game)
 *    GM.syncNow() / GM.syncSoon()
 * ============================================================================
 */
window.GM = window.GM || {};
(function (GM) {
  'use strict';
  GM.games = [];
  GM.register = g => { GM.games.push(g); };

  /* ---------------------------- random numbers ---------------------------- */
  // mulberry32: small, fast, repeatable. Same seed → same puzzle.
  GM.rng = seed => {
    let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  GM.randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  GM.todaySeed = (game, level) => `${new Date().toISOString().slice(0, 10)}|${game}|${level}`;
  GM.shuffle = (arr, rng) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  GM.pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
  GM.fmtTime = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };

  /* -------------------------------- timer -------------------------------- */
  GM.makeTimer = onTick => {
    let start = Date.now(), paused = 0, pausedAt = 0, iv = null;
    const t = {
      seconds: () => ((pausedAt || Date.now()) - start - paused) / 1000,
      pause: () => { if (!pausedAt) pausedAt = Date.now(); },
      resume: () => { if (pausedAt) { paused += Date.now() - pausedAt; pausedAt = 0; } },
      setSeconds: s => { start = Date.now() - s * 1000; paused = 0; pausedAt = 0; },
      stop: () => clearInterval(iv)
    };
    iv = setInterval(() => onTick(t.seconds()), 500);
    return t;
  };

  /* ------------------------------- results ------------------------------- */
  const KEY = 'gmResults', MAX = 1500;
  GM.results = () => HUB.store.get(KEY, []) || [];
  GM.addResult = r => {
    const list = GM.results();
    list.push(Object.assign({ id: [...crypto.getRandomValues(new Uint8Array(9))].map(b => b.toString(16).padStart(2, '0')).join(''), at: Date.now(), updated: Date.now() }, r));
    HUB.store.set(KEY, list.slice(-MAX));
    GM.syncSoon();
  };
  /** played, won, best (lowest time or highest points), average, last 10 */
  GM.stats = (game, level) => {
    const g = GM.games.find(x => x.id === game);
    const list = GM.results().filter(r => r.game === game && (!level || r.level === level));
    const won = list.filter(r => r.won);
    const vals = won.map(r => (g && g.score === 'points' ? r.score : r.seconds));
    const best = !vals.length ? null : g && g.score === 'points' ? Math.max(...vals) : Math.min(...vals);
    const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    return { played: list.length, won: won.length, best, avg, last: list.slice(-10) };
  };

  /* ----------------------------- saved games ----------------------------- */
  GM.savedGame = game => (HUB.store.get('gmSaved', {}) || {})[game] || null;
  GM.saveGame = (game, data) => { const all = HUB.store.get('gmSaved', {}) || {}; all[game] = data; HUB.store.set('gmSaved', all); };
  GM.clearSaved = game => { const all = HUB.store.get('gmSaved', {}) || {}; delete all[game]; HUB.store.set('gmSaved', all); };

  /* -------------------------------- sync -------------------------------- */
  // games/results.json in your private repo. Results are only ever added, so the merge is
  // simply "all results from both sides" (by id), newest 1500 kept.
  const FILE = 'games/results.json';
  let busy = false, again = false, timer = null;
  const merge = (remote, local) => ({
    app: 'Card Hub · Mind Games',
    results: HUB.sync.mergeById(remote && remote.results, local.results).sort((a, b) => a.at - b.at).slice(-MAX)
  });
  GM.syncSoon = () => { if (!HUB.sync.isOn()) return; clearTimeout(timer); timer = setTimeout(GM.syncNow, 3000); };
  GM.syncNow = async () => {
    if (!HUB.sync.isOn()) return;
    if (busy) { again = true; return; }
    busy = true; HUB.sync.status('games', 'syncing');
    try {
      const merged = await HUB.sync.update(FILE, merge, { results: GM.results() }, 'Card Hub: game results');
      const all = HUB.sync.mergeById(merged.results, GM.results()).sort((a, b) => a.at - b.at).slice(-MAX);
      const changed = all.length !== GM.results().length;
      HUB.store.set(KEY, all);
      HUB.sync.status('games', 'ok', `${all.length} games`);
      if (changed && GM.onSynced) GM.onSynced();
    } catch (e) { HUB.sync.status('games', e.offline ? 'offline' : 'error', e.message); }
    finally { busy = false; if (again) { again = false; GM.syncSoon(); } }
  };
})(window.GM);
