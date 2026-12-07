/*
 * ============================================================================
 *  gm-app.js – Mind Games card: the screens (load last)
 * ============================================================================
 *  showMenu()          all games as tiles (with your best result)
 *  showGame(id)        one game: levels with best/played, ▶ New game, 📅 Daily puzzle,
 *                      ▶ Continue (an unfinished game), recent results
 *  play(id, level, { daily, saved })   the play screen: ‹ Back, timer, ⏸ Pause, ↻ New;
 *                      creates the "api" the game uses (see gm-core.js)
 *  showResult(...)     solved / score, "New best!", Play again
 *  helpEl(game)        "How to play" (goal, how, tip, levels, score) – from the game's "help"
 *  showHelp(game)      the same in a window (the ? button while playing)
 *  aboutEl()           "How the games work": who makes the puzzles, how the Daily puzzle works
 *  An unfinished game is saved when you leave (and when the app is closed) – Continue it later.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('games');
  const root = $('#gm');
  let current = null;                                          // the running game
  const game = id => GM.games.find(g => g.id === id);
  const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
  const fmtBest = (g, v) => (v === null || v === undefined ? '–' : g.score === 'points' ? `${v} pts` : g.score === 'tries' ? `${v} ${v === 1 ? 'try' : 'tries'}` : GM.fmtTime(v));
  const today = () => new Date().toISOString().slice(0, 10);
  const doneToday = (id, level) => GM.results().some(r => r.game === id && r.level === level && r.daily === today() && r.won);

  function stop() { if (current) { current.timer.stop(); if (current.inst && current.inst.destroy) current.inst.destroy(); current = null; } }

  /* --------------------------------- menu --------------------------------- */
  /* ------------------------------ how to play ------------------------------ */
  function helpEl(g, open) {
    const h = g.help; if (!h) return el('span');
    const d = el('details', 'gm-help'); d.open = !!open;
    d.append(el('summary', '', '❓ How to play'));
    d.append(el('p', 'gm-goal', h.goal));
    const ul = el('ul'); h.how.forEach(t => ul.append(el('li', '', t))); d.append(ul);
    const row = (label, text) => { const p = el('p'); p.append(el('b', '', label + ' '), document.createTextNode(text)); d.append(p); };
    row('💡 Tip:', h.tip); row('📶 Levels:', h.levels); row('🏆 Score:', h.score);
    return d;
  }
  function showHelp(g) {
    const d = $('#result'), body = $('#resultBody'); body.textContent = '';
    body.classList.add('left');
    body.append(el('h2', '', `${g.icon} ${g.name}`), helpEl(g, true), btn('Close', 'btn primary', () => d.close()));
    d.addEventListener('close', () => body.classList.remove('left'), { once: true });
    d.showModal();
  }
  function aboutEl() {
    const d = el('details', 'gm-help gm-about-box');
    d.append(el('summary', '', 'ℹ️ How the games work'));
    const p = t => d.append(el('p', '', t));
    p('Every puzzle is made right here on your device by the card’s own code, the moment you press ▶ New game – nobody sends puzzles to you and no internet is needed. Sudoku, crosswords and word searches are built by small generators (a Sudoku is always checked to have exactly one solution).');
    p('📅 Daily puzzle: the generator is started with today’s date as its “seed”. The same seed always gives exactly the same puzzle, so your PC and your phone make the identical Daily puzzle – without talking to each other. At midnight the date changes and there is a new Daily puzzle automatically. A ✓ shows that you solved today’s.');
    p('You don’t need to pull or update anything from GitHub for new puzzles – there is an endless supply. GitHub only matters when the app itself gets new functions (a merged pull request publishes them automatically), and for GitHub Sync, which copies your results and best times between your devices.');
    return d;
  }

  function showMenu() {
    stop(); root.textContent = '';
    root.append(el('p', 'muted', 'New puzzles every time – or the same Daily puzzle on all your devices.'), aboutEl());
    root.append(trio());
    const grid = el('div', 'gm-tiles');
    GM.games.forEach(g => {
      const st = GM.stats(g.id);
      const t = btn('', 'gm-tile', () => showGame(g.id));
      t.append(el('div', 'gm-icon', g.icon), el('div', 'gm-name', g.name), el('div', 'gm-about', g.about),
        el('div', 'gm-meta', st.played ? `Played ${st.played} · best ${fmtBest(g, st.best)}` : 'Not played yet'));
      if (GM.savedGame(g.id)) t.append(el('span', 'gm-badge', 'Continue'));
      grid.append(t);
    });
    root.append(grid);
    scrollTo(0, 0);
  }

  /**
   * 📅 Daily trio: today's mini crossword, sudoku and picture-logic puzzle (the same on every device).
   * Done = a won Daily result today, at any level. Streak = days in a row with all three done.
   */
  const dk = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const TRIO = [['crossword', 'easy', '✏️', 'Mini crossword'], ['sudoku', 'easy', '🔢', 'Number puzzle'], ['nonogram', 'easy', '🧩', 'Logic grid']];
  function trioDone(game, day) { return GM.results().some(r => r.game === game && r.daily && r.won && dk(r.at) === day); }
  function trioStreak() {
    let n = 0, t = Date.now();
    const all = d => TRIO.every(([g]) => trioDone(g, d));
    if (!all(dk(t))) t -= 86400000;
    while (n < 999 && all(dk(t))) { n++; t -= 86400000; }
    return n;
  }
  function trio() {
    const today = dk(Date.now()), done = TRIO.filter(([g]) => trioDone(g, today)).length;
    const box = el('section', 'gm-trio');
    box.append(el('h2', '', `📅 Daily trio ${done === 3 ? '✓' : `· ${done}/3`}`), el('p', 'muted small', `Three small puzzles, new every day · 🔥 ${trioStreak()} day streak`));
    const row = el('div', 'gm-trio-row');
    TRIO.forEach(([g, lv, icon, name]) => {
      const ok = trioDone(g, today), b = btn('', 'gm-trio-b' + (ok ? ' done' : ''), () => { if (!game(g)) return; if (ok) showGame(g); else startNew(g, lv, true); });
      b.append(el('span', '', ok ? '✅' : icon), el('b', '', name), el('small', '', ok ? 'Done today' : 'Play'));
      row.append(b);
    });
    box.append(row);
    return box;
  }

  /* ------------------------------- one game ------------------------------- */
  function showGame(id) {
    stop(); const g = game(id); root.textContent = '';
    root.append(btn('‹ All games', 'gm-back', showMenu));
    root.append(el('h1', 'gm-h', `${g.icon} ${g.name}`), el('p', 'muted', g.about));
    // "How to play" – open the first time you look at a game, closed after you've played it
    root.append(helpEl(g, !GM.stats(id).played));
    const sv = GM.savedGame(id);
    if (sv) {
      const lv = g.levels.find(l => l.id === sv.level);
      const c = el('div', 'gm-continue');
      c.append(el('span', '', `Unfinished: ${lv ? lv.name : ''}${sv.daily ? ' · Daily' : ''} · ${GM.fmtTime(sv.seconds || 0)}`),
        btn('▶ Continue', 'btn primary', () => play(id, sv.level, { daily: sv.daily, saved: sv })),
        btn('✕', 'gtool', () => { if (confirm('Throw away the unfinished game?')) { GM.clearSaved(id); showGame(id); } }));
      root.append(c);
    }
    const lvBox = el('div', 'gm-levels');
    g.levels.forEach(lv => {
      const st = GM.stats(id, lv.id);
      const row = el('div', 'gm-level');
      const info = el('div', 'gm-linfo');
      info.append(el('b', '', lv.name), el('span', 'muted small', st.played ? `Best ${fmtBest(g, st.best)} · played ${st.played}` + (st.avg !== null ? ` · average ${fmtBest(g, Math.round(st.avg))}` : '') : 'Not played yet'));
      const daily = btn(doneToday(id, lv.id) ? '📅 Daily ✓' : '📅 Daily', 'gtool', () => startNew(id, lv.id, true));
      daily.title = 'Today’s puzzle – the same on all your devices';
      row.append(info, daily, btn('▶ New game', 'btn primary', () => startNew(id, lv.id, false)));
      lvBox.append(row);
    });
    root.append(lvBox);
    // recent results
    const recent = GM.results().filter(r => r.game === id).slice(-8).reverse();
    if (recent.length) {
      root.append(el('h3', 'gm-sub', 'Recent'));
      const ul = el('div', 'gm-recent');
      recent.forEach(r => {
        const lv = g.levels.find(l => l.id === r.level);
        ul.append(el('div', 'gm-rrow', `${new Date(r.at).toLocaleDateString([], { day: 'numeric', month: 'short' })} · ${lv ? lv.name : r.level}${r.daily ? ' · Daily' : ''} · ${g.score === 'points' ? r.score + ' pts' : GM.fmtTime(r.seconds)}${r.extra ? ' · ' + r.extra : ''}`));
      });
      root.append(ul);
    }
    scrollTo(0, 0);
  }

  function startNew(id, level, daily) {
    const sv = GM.savedGame(id);
    if (sv && !confirm('Start a new game? Your unfinished game will be replaced.')) return;
    GM.clearSaved(id);
    play(id, level, { daily: daily ? today() : null });
  }

  /* ---------------------------------- play ---------------------------------- */
  function play(id, level, { daily = null, saved = null } = {}) {
    stop(); const g = game(id); const lv = g.levels.find(l => l.id === level);
    root.textContent = '';
    const bar = el('div', 'gm-bar');
    const time = el('span', 'gm-time', '0:00'), info = el('span', 'gm-info');
    const pauseBtn = btn('❚❚', 'gtool', () => togglePause());
    pauseBtn.title = 'Pause'; pauseBtn.setAttribute('aria-label', 'Pause');
    const helpBtn = btn('?', 'gtool', () => { if (!current.done && veil.hidden) togglePause(); showHelp(g); });
    helpBtn.title = 'How to play'; helpBtn.setAttribute('aria-label', 'How to play');
    bar.append(btn('‹', 'gm-back sm', () => showGame(id)), el('b', 'gm-bt', `${g.icon} ${g.name} · ${lv.name}${daily ? ' · Daily' : ''}`), info, time, helpBtn, pauseBtn,
      btn('↻', 'gtool', () => { if (confirm('Start a new game?')) { GM.clearSaved(id); play(id, level, { daily: null }); } }));
    const box = el('div', 'gm-box'); const veil = el('div', 'gm-veil'); veil.hidden = true;
    veil.append(el('div', 'gm-paused', 'Paused'), btn('▶ Resume', 'btn primary', () => togglePause()));
    root.append(bar, box, veil);
    const timer = GM.makeTimer(sec => { time.textContent = GM.fmtTime(sec); });
    if (saved && saved.seconds) timer.setSeconds(saved.seconds);
    const rng = GM.rng(daily ? GM.todaySeed(id, level) : GM.randomSeed());
    const api = {
      timer,
      setInfo: t => { info.textContent = t; },
      paused: () => !veil.hidden,                     // real-time games (Snake, Blocks) wait while paused
      save: state => { if (!current || current.done) return; current.state = state; GM.saveGame(id, { level, daily, state, seconds: timer.seconds(), at: Date.now() }); },
      finish: ({ won = true, score = null, extra = '' } = {}) => {
        if (!current || current.done) return;
        current.done = true; timer.pause(); timer.stop();
        const seconds = Math.round(timer.seconds());
        const before = GM.stats(id, level).best;
        GM.addResult({ game: id, level, daily, won, seconds, score: score === null ? seconds : score, extra });
        GM.clearSaved(id);
        const better = before === null || (g.score === 'points' ? score > before : g.score === 'tries' ? score < before : seconds < before);
        setTimeout(() => showResult(g, lv, { seconds, score, extra, better, daily }), 450);
      }
    };
    current = { id, timer, done: false, state: null };
    function togglePause() { const p = veil.hidden; veil.hidden = !p; box.classList.toggle('hidden', p); if (p) timer.pause(); else timer.resume(); pauseBtn.textContent = p ? '▶' : '❚❚'; }
    current.pause = () => { if (veil.hidden && !current.done) togglePause(); };
    current.inst = g.start(box, { level, rng, daily, saved: saved ? saved.state : null }, api) || {};
    scrollTo(0, 0);
  }

  function showResult(g, lv, { seconds, score, extra, better, daily }) {
    const d = $('#result'), body = $('#resultBody'); body.textContent = '';
    body.append(el('div', 'gm-big', g.score === 'points' ? '⭐' : '🎉'),
      el('h2', '', g.score === 'points' ? `${score} points` : `Solved in ${GM.fmtTime(seconds)}`),
      el('p', 'muted', `${g.name} · ${lv.name}${daily ? ' · Daily' : ''}${extra ? ' · ' + extra : ''}`));
    if (better) body.append(el('p', 'gm-best', '🏆 New best!'));
    const row = el('div', 'gm-rbtn');
    row.append(btn('▶ Play again', 'btn primary', () => { d.close(); play(g.id, lv.id, {}); }), btn('Back to games', 'btn', () => { d.close(); showGame(g.id); }));
    body.append(row);
    d.showModal();
  }

  /* --------------------------------- start --------------------------------- */
  $('#syncSlot').append(HUB.sync.badge('games', GM.syncNow));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && current) { if (current.state) GM.saveGame(current.id, Object.assign(GM.savedGame(current.id) || {}, { seconds: current.timer.seconds() })); current.pause && current.pause(); }
    if (!document.hidden) GM.syncNow();
  });
  addEventListener('pagehide', () => { if (current && current.state && !current.done) GM.saveGame(current.id, Object.assign(GM.savedGame(current.id) || {}, { seconds: current.timer.seconds() })); });
  GM.onSynced = () => { if (!current) { const h = root.querySelector('.gm-h'); if (h) { const g = GM.games.find(x => h.textContent.includes(x.name)); if (g) showGame(g.id); } else showMenu(); } };
  showMenu();
  GM.syncNow();
})();
