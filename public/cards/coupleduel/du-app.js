/*
 * ============================================================================
 *  du-app.js – ⚡ Live duel (a Couple extension) – play at the SAME time, far apart
 * ============================================================================
 *  Two live games, run by the Couple helper over a WebSocket (both screens update at once):
 *    ⚡ Speed trivia  7 PG questions; 3-2-1, then 12 s – the FIRST right answer gets the point,
 *                    a wrong answer locks you out of that question
 *    🎯 Reaction duel 5 rounds: wait for GO (a random 1.5–4 s), tap as fast as you can; tapping
 *                    too early gives your partner the point. Both phones show GO at the same
 *                    moment because the page uses the helper's clock (COUPLE.now()).
 *  A 🧠 Trivia pack can be played here too (Trivia packs › ⚡ Duel sends its questions).
 *  Flow: lobby (one opens a game, both press Ready) → rounds → result (+1 on the scoreboard).
 *  The page sends a 'tick' every second (couple.js) so the helper can move on when time is up.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('coupleduel');
  const root = $('#cox2'), dlg = $('#dlg');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  let frame = null, goShownAt = 0, lastKey = '';
  if (!COUPLE.gate(root)) return;
  const me = () => COUPLE.me, you = () => COUPLE.partner();
  const send = m => COUPLE.send(m).catch(e => HUB.toast(e.message));

  function draw() {
    const s = COUPLE.state; if (!s) return;
    const L = s.live;
    // only rebuild when something visible changed (the reaction screen must not flicker)
    const key = JSON.stringify([L && [L.status, L.phase, L.round, L.ready, L.points, L.first, L.ans, L.tap, L.at], COUPLE.online]);
    if (key === lastKey) return; lastKey = key;
    cancelAnimationFrame(frame);
    root.textContent = '';
    const hero = el('section', 'cp-hero du-hero');
    hero.append(el('h2', '', '⚡ Live duel'));
    const on = el('span'); hero.append(on); COUPLE.status(on);
    root.append(hero);
    if (!L || L.status === 'done' && !L.round) return lobby(s);
    if (L.status === 'lobby') return waiting(L);
    if (L.status === 'done') return finished(L);
    play(L);
  }

  function lobby(s) {
    const g = el('div', 'cp-grid');
    [['trivia', '⚡', 'Speed trivia', '7 questions · first right answer scores'], ['reaction', '🎯', 'Reaction duel', '5 rounds · wait for GO, then tap']].forEach(([id, icon, name, sub]) => {
      const t = el('button', 'cp-tile du-tile'); t.type = 'button'; t.append(el('span', 'big', icon), el('b', '', name), el('small', '', sub));
      t.onclick = () => send({ type: 'live.open', game: id }); g.append(t);
    });
    root.append(el('p', 'muted', `Pick a game – ${COUPLE.name(you())} gets an invite on their Couple pages.`), g);
    if (!COUPLE.online[you()]) root.append(el('p', 'small muted', `💡 ${COUPLE.name(you())} is away right now – send them a message to open ⚡ Live duel.`));
  }
  function waiting(L) {
    const box = el('section', 'du-stage');
    box.append(el('div', 'du-big', L.game === 'trivia' ? '⚡' : '🎯'), el('h3', '', L.game === 'trivia' ? (L.packName ? `🧠 ${L.packName} – trivia pack` : 'Speed trivia') : 'Reaction duel'));
    const r = el('div', 'du-ready');
    [me(), you()].forEach(w => r.append(el('span', 'cp-badge' + (L.ready[w] ? ' cp-turn' : ''), `${COUPLE.name(w)}: ${L.ready[w] ? 'ready ✓' : 'not ready'}`)));
    box.append(r);
    if (!L.ready[me()]) box.append(btn('I’m ready!', 'primary big', () => send({ type: 'live.ready' })));
    else box.append(el('p', 'muted', `Waiting for ${COUPLE.name(you())}…`));
    box.append(btn('Cancel', 'sm', () => send({ type: 'live.leave' })));
    root.append(box);
  }
  function scoreline(L) { const p = el('div', 'cp-score du-score'); const side = w => { const d = el('div'); d.append(el('div', 'n', String(L.points[w])), el('div', 'muted small', COUPLE.name(w))); return d; }; p.append(side(me()), el('div', 'vs', `${L.round}/${L.rounds}`), side(you())); return p; }

  function play(L) {
    root.append(scoreline(L));
    const box = el('section', 'du-stage'); root.append(box);
    if (L.game === 'trivia') {
      const q = L.q || {}, wait = L.at - COUPLE.now();
      if (L.phase === 'q' && wait > 0) { const n = el('div', 'du-count'); box.append(n); const tick = () => { const left = Math.ceil((L.at - COUPLE.now()) / 1000); if (left <= 0) { lastKey = ''; draw(); return; } n.textContent = left; frame = requestAnimationFrame(tick); }; tick(); return; }
      box.append(el('h3', 'du-q', q.text));
      const bar = el('div', 'du-bar'), fill = el('span'); bar.append(fill); box.append(bar);
      const grid = el('div', 'du-opts');
      q.options.forEach((o, i) => {
        const b = btn(o, 'du-opt', () => send({ type: 'live.answer', i }));
        const mine = L.ans && L.ans[me()];
        b.disabled = L.phase !== 'q' || mine !== undefined;
        if (mine === i) b.classList.add('picked');
        if (q.answer === i) b.classList.add('right'); else if (q.answer !== null && mine === i) b.classList.add('wrong');
        grid.append(b);
      });
      box.append(grid);
      if (L.phase === 'q') { const t = () => { fill.style.width = Math.max(0, (L.until - COUPLE.now()) / 120) + '%'; frame = requestAnimationFrame(t); }; t(); if (L.ans && L.ans[you()] === 'answered') box.append(el('p', 'muted small', `${COUPLE.name(you())} has answered!`)); }
      else box.append(el('p', 'du-who', L.first ? (L.first === me() ? '⚡ Your point!' : `⚡ ${COUPLE.name(L.first)} was faster`) : 'Nobody got it'));
      return;
    }
    // 🎯 reaction
    const pad = el('button', 'du-pad'); pad.type = 'button'; box.append(pad);
    if (L.phase === 'q' && L.tap[me()] === undefined) {
      pad.textContent = 'Wait for it…'; pad.classList.add('wait');
      const tick = () => { if (COUPLE.now() >= L.at) { pad.textContent = 'GO! TAP!'; pad.className = 'du-pad go'; goShownAt = performance.now(); if (window.SND) SND.play('pop'); return; } frame = requestAnimationFrame(tick); };
      tick();
      pad.onpointerdown = () => { const ms = goShownAt && COUPLE.now() >= L.at ? Math.round(performance.now() - goShownAt) : 0; send({ type: 'live.answer', ms }); pad.disabled = true; pad.textContent = ms ? `${ms} ms` : 'Too early! 😬'; goShownAt = 0; };
    } else {
      pad.disabled = true;
      const t = w => (L.tap[w] === undefined ? '…' : L.tap[w] === -1 ? 'too early' : L.tap[w] >= 3000 ? 'no tap' : L.tap[w] + ' ms');
      pad.textContent = L.phase === 'r' ? (L.first === 'draw' ? '🤝 Same time!' : L.first === me() ? '🎯 You were faster!' : `${COUPLE.name(L.first)} was faster`) : 'Waiting…';
      box.append(el('p', 'du-who', `You: ${t(me())} · ${COUPLE.name(you())}: ${t(you())}`));
    }
  }
  function finished(L) {
    const box = el('section', 'du-stage');
    const w = L.winner;
    box.append(el('div', 'du-big', w === me() ? '🏆' : w === 'draw' ? '🤝' : '💪'), el('h3', '', L.stale || L.left ? 'The game was stopped' : w === me() ? 'You win!' : w === 'draw' ? 'A draw!' : `${COUPLE.name(w)} wins!`));
    box.append(scoreline(L));
    const r = el('div', 'cp-row'); r.append(btn('Play again', 'primary', () => send({ type: 'live.open', game: L.game })), btn('Other game', '', () => send({ type: 'live.leave' })));
    box.append(r); root.append(box);
    if (w === me() && window.SND) SND.play('win');
    if (HUB.activity) HUB.activity.add('coupleDuel');
  }

  root.append(el('p', 'cp-empty', 'Connecting…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
