/*
 * ============================================================================
 *  cg-app.js – 🎲 Couple games (a Couple extension) – turn-based games at a distance
 * ============================================================================
 *  The games run in the Couple helper (tools/couple-helper, GAMES): it checks every move and
 *  only sends each player what they may see (no peeking at ships, answers or secret words).
 *    🔴 Connect Four   drop discs, four in a row wins
 *    ❓ Know me        answer questions about yourself (cg-data.js); your partner guesses –
 *                      half or more right and the guesser wins
 *    🚢 Battleship     8×8, five ships placed at random (🔀 until you like it), shoot in turns
 *    🟩 Word duel      the same secret word for both, 6 tries each – fewer tries wins
 *    🎨 Draw & guess   draw the secret word, your partner has 3 guesses – right = a point each
 *  Screens: the list (your turn / their turn / finished) and one screen per game.
 *  Every finished game counts on the rivalry scoreboard (💞 Couple space).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('couplegames');
  const root = $('#cgx'), dlg = $('#dlg');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const NAMES = { connect4: ['🔴', 'Connect Four', 'Four in a row wins'], knowme: ['❓', 'How well do you know me?', 'Answer about yourself – they guess'], battleship: ['🚢', 'Battleship', 'Sink the fleet'], wordduel: ['🟩', 'Word duel', 'Same word, fewer tries wins'], draw: ['🎨', 'Draw & guess', 'Draw it, they guess it'] };
  let open = null;                   // id of the game on screen
  let drawState = null;              // the drawing canvas (kept while redraws happen)
  let fleet = null;                  // battleship placement preview
  if (!COUPLE.gate(root)) return;

  const me = () => COUPLE.me, you = () => COUPLE.partner();
  const mine = g => g.turn === me() || (g.turn === 'both' && !g.data.done[me()]) || (g.type === 'battleship' && g.data.placed && !g.data.placed[me()]);
  const move = (g, m) => COUPLE.act(Object.assign({ type: 'game.move', id: g.id }, m)).catch(e => HUB.toast(e.message));
  const result = g => g.winner === 'draw' ? '🤝 Draw' : g.winner === 'both' ? '💞 You both win a point' : g.winner === 'none' ? '😅 Nobody got it' : g.winner === me() ? '🏆 You won!' : `${COUPLE.name(g.winner)} won`;

  function draw() {
    const s = COUPLE.state; if (!s) return;
    const g = open && s.games.find(x => x.id === open);
    if (g) return game(g);
    open = null; drawState = null; fleet = null;
    root.textContent = '';
    const hero = el('section', 'cp-hero');
    hero.append(el('h2', '', '🎲 Couple games'), el('p', '', `You ${s.scores[me()] || 0} – ${s.scores[you()] || 0} ${COUPLE.name(you())}`));
    const on = el('span'); hero.append(on); COUPLE.status(on);
    root.append(hero);
    const ng = el('section', 'panel'); ng.append(el('h3', '', '＋ New game'));
    const grid = el('div', 'cp-grid');
    Object.entries(NAMES).forEach(([id, [icon, name, sub]]) => { const t = el('button', 'cp-tile'); t.type = 'button'; t.append(el('span', 'big', icon), el('b', '', name), el('small', '', sub)); t.onclick = () => start(id); grid.append(t); });
    ng.append(grid); root.append(ng);
    const act = s.games.filter(x => x.status === 'active'), done = s.games.filter(x => x.status === 'done').slice(0, 12);
    const list = (title, arr, empty) => {
      const sec = el('section', 'panel'); sec.append(el('h3', '', title));
      if (!arr.length) sec.append(el('p', 'muted small', empty));
      arr.forEach(x => {
        const r = el('button', 'cg-row'); r.type = 'button'; r.onclick = () => { open = x.id; draw(); };
        const [icon, name] = NAMES[x.type];
        r.append(el('span', 'cg-ic', icon), el('span', 'cg-nm', name), el('span', 'cp-badge' + (x.status === 'active' && mine(x) ? ' cp-turn' : ''), x.status === 'done' ? result(x) : mine(x) ? 'Your turn' : `${COUPLE.name(you())}’s turn`));
        sec.append(r);
      });
      root.append(sec);
    };
    list('🎯 Your turn', act.filter(mine), 'Nothing waiting for you.');
    list(`⏳ ${COUPLE.name(you())}’s turn`, act.filter(x => !mine(x)), 'Nothing waiting for them.');
    list('✔ Finished', done, 'No finished games yet.');
  }

  async function start(type) {
    if (type === 'knowme') return knowmeCreate();
    try { const s = await COUPLE.act({ type: 'game.new', game: type }); open = s.games[0].id; draw(); } catch (e) { HUB.toast(e.message); }
  }

  function game(g) {
    root.textContent = '';
    const [icon, name] = NAMES[g.type];
    const top = el('div', 'cp-row cg-top');
    top.append(btn('◀ Games', 'sm', () => { open = null; draw(); }), el('h2', '', `${icon} ${name}`));
    const on = el('span'); top.append(on); COUPLE.status(on);
    root.append(top);
    const status = el('p', 'cg-status');
    status.textContent = g.status === 'done' ? result(g) + (g.resigned ? ` (${COUPLE.name(g.resigned)} gave up)` : '') : mine(g) ? '🎯 Your turn' : `⏳ Waiting for ${COUPLE.name(you())}…`;
    root.append(status);
    const box = el('div', 'cg-board');
    root.append(box);
    ({ connect4, knowme, battleship, wordduel, draw: drawGame })[g.type](g, box);
    if (g.status === 'active') root.append(btn('🏳 Give up', 'sm', () => { if (confirm('Give up this game?')) COUPLE.act({ type: 'game.resign', id: g.id }).catch(e => HUB.toast(e.message)); }));
  }

  /* 🔴 Connect Four */
  function connect4(g, box) {
    const grid = el('div', 'c4');
    for (let c = 0; c < 7; c++) {
      const col = el('button', 'c4-col'); col.type = 'button'; col.setAttribute('aria-label', `Column ${c + 1}`);
      col.disabled = !(g.status === 'active' && g.turn === me());
      for (let r = 0; r < 6; r++) { const v = g.data.grid[r][c], d = el('span', 'c4-cell' + (v ? ' ' + (v === me() ? 'me' : 'you') : '')); if (g.data.last && g.data.last[0] === r && g.data.last[1] === c) d.classList.add('last'); col.append(d); }
      col.onclick = () => move(g, { col: c });
      grid.append(col);
    }
    box.append(grid, el('p', 'muted small', '🔴 you · 🟡 ' + COUPLE.name(you())));
  }

  /* ❓ Know me */
  function knowmeCreate() {
    const pickQs = () => CG_KNOWME.map((q, i) => i).sort(() => Math.random() - 0.5).slice(0, 5);
    let qs = pickQs(); const ans = {};
    const paint = () => {
      dlg.textContent = '';
      dlg.append(el('h2', '', '❓ About you'), el('p', 'muted small', `Pick YOUR answer. ${COUPLE.name(you())} will try to guess them.`));
      qs.forEach(i => {
        const [q, opts] = CG_KNOWME[i], f = el('fieldset', 'cg-q'); f.append(el('legend', '', q));
        opts.forEach((o, k) => { const b = btn(o, 'sm' + (ans[i] === k ? ' primary' : ''), () => { ans[i] = k; paint(); }); f.append(b); });
        dlg.append(f);
      });
      const r = el('div', 'cp-row');
      r.append(btn('Send to ' + COUPLE.name(you()), 'primary', async () => {
        if (qs.some(i => ans[i] === undefined)) { HUB.toast('Answer all 5'); return; }
        try { const s = await COUPLE.act({ type: 'game.new', game: 'knowme', questions: qs.map(i => ({ q: CG_KNOWME[i][0], options: CG_KNOWME[i][1], answer: ans[i] })) }); dlg.close(); open = s.games[0].id; draw(); } catch (e) { HUB.toast(e.message); }
      }), btn('🔀 Other questions', '', () => { qs = pickQs(); Object.keys(ans).forEach(k => delete ans[k]); paint(); }), btn('Cancel', '', () => dlg.close()));
      dlg.append(r);
    };
    paint(); dlg.showModal();
  }
  function knowme(g, box) {
    const d = g.data, guessing = g.status === 'active' && g.turn === me();
    const sel = {};
    d.questions.forEach((q, i) => {
      const f = el('fieldset', 'cg-q'); f.append(el('legend', '', q.q.replace(/^My /, `${COUPLE.name(g.by)}’s `)));
      q.options.forEach((o, k) => {
        const b = btn(o, 'sm', () => { sel[i] = k; [...f.querySelectorAll('button')].forEach((x, j) => x.classList.toggle('primary', j === k)); });
        b.disabled = !guessing;
        if (d.answer !== undefined || q.answer !== undefined) { if (q.answer === k) b.classList.add('cg-right'); if (d.guesses && d.guesses[i] === k && k !== q.answer) b.classList.add('cg-wrong'); }
        f.append(b);
      });
      box.append(f);
    });
    if (guessing) box.append(btn('Send my guesses', 'primary', () => { if (Object.keys(sel).length < d.questions.length) { HUB.toast('Guess all of them'); return; } move(g, { guesses: d.questions.map((q, i) => sel[i]) }); }));
    if (d.correct !== null && d.correct !== undefined) box.append(el('p', 'cg-big', `${d.correct} of ${d.questions.length} right`));
  }

  /* 🚢 Battleship */
  const SHIPS = [4, 3, 3, 2, 2], N = 8;
  function randomFleet() {
    const used = new Set(), out = [];
    for (const size of SHIPS) {
      for (let t = 0; t < 500; t++) {
        const h = Math.random() < 0.5, r = Math.floor(Math.random() * (h ? N : N - size + 1)), c = Math.floor(Math.random() * (h ? N - size + 1 : N));
        const cells = Array.from({ length: size }, (x, i) => (h ? [r, c + i] : [r + i, c]));
        if (cells.every(([y, x]) => !used.has(y * N + x))) { cells.forEach(([y, x]) => used.add(y * N + x)); out.push(cells); break; }
      }
    }
    return out;
  }
  function board(ships, shots, opts) {
    const b = el('div', 'bs-grid');
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const cell = el(opts.shoot ? 'button' : 'span', 'bs-cell');
      const ship = ships && ships.find(s => (s.cells || s).some(([y, x]) => y === r && x === c));
      const shot = shots && shots.find(s => s.r === r && s.c === c);
      if (ship) cell.classList.add('ship'); if (ship && ship.sunk) cell.classList.add('sunk');
      if (shot) { cell.classList.add(shot.hit ? 'hit' : 'miss'); cell.textContent = shot.hit ? '✸' : '•'; }
      if (opts.shoot) { cell.type = 'button'; cell.disabled = !!shot || !opts.can; cell.setAttribute('aria-label', `Row ${r + 1} column ${c + 1}`); cell.onclick = () => opts.shoot(r, c); }
      b.append(cell);
    }
    return b;
  }
  function battleship(g, box) {
    const d = g.data;
    if (!d.mine) {
      fleet = fleet || randomFleet();
      box.append(el('p', '', 'Place your fleet: 🔀 until you like it, then lock it in.'), board(fleet, null, {}));
      const r = el('div', 'cp-row'); r.append(btn('🔀 Shuffle ships', '', () => { fleet = randomFleet(); draw(); }), btn('⚓ Lock in', 'primary', () => move(g, { place: fleet }))); box.append(r);
      return;
    }
    if (!d.placed[you()]) box.append(el('p', 'muted', `Waiting for ${COUPLE.name(you())} to place their ships…`));
    const wrap = el('div', 'bs-wrap');
    const a = el('div'); a.append(el('h4', '', `🎯 ${COUPLE.name(you())}’s waters`), board(d.theirs, d.shots[me()], { shoot: (r, c) => move(g, { r, c }), can: g.status === 'active' && g.turn === me() }));
    const b = el('div'); b.append(el('h4', '', '🛳 Your fleet'), board(d.mine, d.shots[you()], {}));
    wrap.append(a, b); box.append(wrap);
    const hits = d.shots[me()].filter(s => s.hit).length;
    box.append(el('p', 'muted small', `Your hits: ${hits} / 14 · ships sunk: ${(d.theirs || []).filter(s => s.sunk).length} / 5`));
  }

  /* 🟩 Word duel */
  function rows(list, mineToo) {
    const w = el('div', 'wd-rows');
    for (let i = 0; i < 6; i++) {
      const r = el('div', 'wd-row'), row = list[i];
      for (let k = 0; k < 5; k++) { const c = el('span', 'wd-c' + (row ? ' ' + row.score[k] : '')); c.textContent = row && row.w && mineToo ? row.w[k] : ''; r.append(c); }
      w.append(r);
    }
    return w;
  }
  function wordduel(g, box) {
    const d = g.data, wrap = el('div', 'bs-wrap');
    const a = el('div'); a.append(el('h4', '', 'You'), rows(d.rows[me()], true));
    const b = el('div'); b.append(el('h4', '', COUPLE.name(you()) + (d.done[you()] ? ' ✓' : '')), rows(d.rows[you()], g.status === 'done'));
    wrap.append(a, b); box.append(wrap);
    if (g.status === 'active' && !d.done[me()]) {
      const f = el('form', 'cp-row'), inp = el('input', 'wd-in'); inp.maxLength = 5; inp.placeholder = 'GUESS'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Your 5-letter guess');
      const ok = el('button', 'btn primary', 'Guess'); ok.type = 'submit'; f.append(inp, ok);
      f.onsubmit = e => { e.preventDefault(); if (!/^[a-zA-Z]{5}$/.test(inp.value)) { HUB.toast('5 letters, please'); return; } move(g, { guess: inp.value.toUpperCase() }); };
      box.append(f); setTimeout(() => inp.focus(), 50);
    } else if (g.status === 'active') box.append(el('p', 'muted', `You’re done – waiting for ${COUPLE.name(you())}.`));
    if (d.word) box.append(el('p', 'cg-big', `The word was ${d.word}`));
  }

  /* 🎨 Draw & guess */
  function drawGame(g, box) {
    const d = g.data, drawer = g.by === me();
    if (drawer && !d.image && g.status === 'active') {
      box.append(el('p', 'cg-big', `Draw: “${d.word}”`), el('p', 'muted small', 'No letters or numbers – just the picture!'));
      const cv = el('canvas', 'dg-canvas'); cv.width = 480; cv.height = 360;
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 480, 360); ctx.lineCap = ctx.lineJoin = 'round';
      if (drawState) ctx.drawImage(drawState, 0, 0);
      let color = '#222', size = 5, down = false, last = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 480 / r.width, (e.clientY - r.top) * 360 / r.height]; };
      cv.onpointerdown = e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = e => { if (!down) return; const p = pos(e); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; };
      cv.onpointerup = () => { down = false; drawState = cv; };
      const tools = el('div', 'cp-row');
      ['#222', '#e03131', '#1971c2', '#2f9e44', '#f08c00', '#ae3ec9', '#ffffff'].forEach(c => { const b = el('button', 'dg-color'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c === '#ffffff' ? 'Eraser' : 'Colour'); b.onclick = () => { color = c; size = c === '#ffffff' ? 18 : 5; }; tools.append(b); });
      tools.append(btn('🧽 Clear', 'sm', () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 480, 360); drawState = null; }), btn('Send drawing ▶', 'primary', () => move(g, { image: cv.toDataURL('image/jpeg', 0.7) })));
      box.append(cv, tools);
      return;
    }
    if (d.image) { const i = el('img', 'dg-canvas'); i.src = d.image; i.alt = 'The drawing'; box.append(i); }
    else box.append(el('p', 'muted', `${COUPLE.name(g.by)} is drawing…`));
    if (d.word) box.append(el('p', 'cg-big', `The word: ${d.word}`));
    else box.append(el('p', 'muted', `${d.length} letters`));
    if (d.guesses.length) box.append(el('p', 'small', 'Guesses: ' + d.guesses.join(' · ')));
    if (!drawer && g.status === 'active' && d.image) {
      const f = el('form', 'cp-row'), inp = el('input', 'wd-in'); inp.maxLength = 40; inp.placeholder = 'Your guess'; inp.setAttribute('aria-label', 'Your guess');
      const ok = el('button', 'btn primary', `Guess (${3 - d.guesses.length} left)`); ok.type = 'submit'; f.append(inp, ok);
      f.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) move(g, { guess: inp.value }); };
      box.append(f);
    }
    if (g.status === 'done') box.append(btn('🎨 Your turn to draw – new round', 'primary', () => start('draw')));
  }

  root.append(el('p', 'cp-empty', 'Setting up the table…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
