/*
 * gm-arcade.js – three retro games for short breaks: 🐍 Snake · 🔢 2048 · 🧱 Blocks
 *   All: arrow keys / WASD on a keyboard, swipes or the on-screen pad on a phone, score = points.
 *   Snake  – eat 🍎, grow, don't hit the wall or yourself. Levels = speed.
 *   2048   – slide the tiles; equal numbers merge. Reach 2048 (keep going for more points).
 *   Blocks – falling block puzzle: complete rows to clear them (100/300/500/800 points for
 *            1–4 rows), speed rises every 10 rows. Levels = start speed.
 *   Everything is drawn on one <canvas> per game; no images are loaded.
 */
(function () {
  'use strict';
  const { el } = HUB;
  const css = v => getComputedStyle(document.body).getPropertyValue(v).trim();
  /** shared controls: keys, swipe and a 4-way pad → fn('up'|'down'|'left'|'right'|'action') */
  function controls(box, target, fn, action) {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'action' };
    const onKey = e => { const k = map[e.key] || map[e.key.toLowerCase && e.key.toLowerCase()]; if (k) { e.preventDefault(); fn(k); } };
    document.addEventListener('keydown', onKey);
    let sx = 0, sy = 0;
    target.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    target.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (action) fn('action'); return; } fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }, { passive: true });
    const pad = el('div', 'ar-pad');
    [['', ''], ['▲', 'up'], ['', ''], ['◀', 'left'], [action ? action : '', action ? 'action' : ''], ['▶', 'right'], ['', ''], ['▼', 'down'], ['', '']].forEach(([t, k]) => { const b = el('button', 'ar-key' + (k ? '' : ' empty'), t); b.type = 'button'; if (k) b.onclick = () => fn(k); else b.disabled = true; pad.append(b); });
    box.append(pad);
    return () => document.removeEventListener('keydown', onKey);
  }
  const canvasBox = (box, w, h) => { const c = el('canvas', 'ar-cv'); c.width = w; c.height = h; box.append(c); return c; };

  /* ---------------------------------- 🐍 Snake ---------------------------------- */
  GM.register({
    id: 'snake', name: 'Snake', icon: '🐍', score: 'points', levels: [{ id: 'slow', name: 'Relaxed' }, { id: 'normal', name: 'Normal' }, { id: 'fast', name: 'Fast' }],
    about: 'Eat apples, grow longer, avoid the walls and your own tail.',
    help: { goal: 'Eat as many 🍎 as you can.', how: ['Arrow keys / WASD, swipe, or the pad below.', 'Each apple = 10 points and one more segment.', 'Hitting a wall or yourself ends the game.'], tip: 'Use the edges and turn early.', levels: 'Relaxed · Normal · Fast = how quickly the snake moves.', score: 'Points – higher is better.' },
    start(box, { level, rng }, api) {
      const N = 18, S = 18, cv = canvasBox(box, N * S, N * S), g = cv.getContext('2d');
      let snake = [[8, 9], [7, 9], [6, 9]], dir = [1, 0], next = [1, 0], food = place(), pts = 0, over = false;
      const speed = { slow: 170, normal: 120, fast: 80 }[level] || 120;
      function place() { let f; do { f = [Math.floor(rng() * N), Math.floor(rng() * N)]; } while (snake.some(s => s[0] === f[0] && s[1] === f[1])); return f; }
      const off = controls(box, cv, k => { const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k]; if (d && (d[0] !== -dir[0] || d[1] !== -dir[1])) next = d; });
      function draw() {
        g.fillStyle = css('--hub-field') || '#111'; g.fillRect(0, 0, N * S, N * S);
        g.font = `${S - 2}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🍎', food[0] * S + S / 2, food[1] * S + S / 2 + 1);
        snake.forEach((s, i) => { g.fillStyle = i ? '#40c057' : '#2b8a3e'; g.beginPath(); g.roundRect ? g.roundRect(s[0] * S + 1, s[1] * S + 1, S - 2, S - 2, 5) : g.rect(s[0] * S + 1, s[1] * S + 1, S - 2, S - 2); g.fill(); });
        api.setInfo(`🍎 ${pts / 10} · ${pts} pts`);
      }
      const iv = setInterval(() => {
        if (over || api.paused && api.paused()) return;
        dir = next; const h = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
        if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || snake.some(s => s[0] === h[0] && s[1] === h[1])) { over = true; clearInterval(iv); return api.finish({ won: true, score: pts, extra: `${pts / 10} apples` }); }
        snake.unshift(h);
        if (h[0] === food[0] && h[1] === food[1]) { pts += 10; food = place(); if (window.SND) SND.play('tap'); } else snake.pop();
        draw();
      }, speed);
      draw();
      return { destroy() { clearInterval(iv); off(); }, noResume: true };
    }
  });

  /* ----------------------------------- 🔢 2048 ----------------------------------- */
  GM.register({
    id: '2048', name: '2048', icon: '🔢', score: 'points', levels: [{ id: '4', name: '4 × 4' }, { id: '5', name: '5 × 5 (easier)' }],
    about: 'Slide the tiles – equal numbers merge. Can you reach 2048?',
    help: { goal: 'Merge tiles until you make 2048.', how: ['Arrow keys / WASD, swipe or the pad.', 'All tiles slide; two equal tiles that touch become one (2+2 = 4).', 'A new 2 (or 4) appears after every move.'], tip: 'Keep your biggest tile in one corner.', levels: '4 × 4 is the classic; 5 × 5 gives more room.', score: 'Points = the sum of every merge.' },
    start(box, { level, rng }, api) {
      const N = +level || 4, S = Math.floor(320 / N), cv = canvasBox(box, N * S, N * S), g = cv.getContext('2d');
      let b = Array.from({ length: N }, () => Array(N).fill(0)), pts = 0, won = false, over = false;
      const add = () => { const e = []; b.forEach((r, y) => r.forEach((v, x) => { if (!v) e.push([x, y]); })); if (!e.length) return; const [x, y] = e[Math.floor(rng() * e.length)]; b[y][x] = rng() < 0.9 ? 2 : 4; };
      add(); add();
      const COL = { 2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e' };
      function draw() {
        g.fillStyle = '#bbada0'; g.fillRect(0, 0, N * S, N * S);
        b.forEach((r, y) => r.forEach((v, x) => { g.fillStyle = v ? COL[v] || '#3c3a32' : '#cdc1b4'; g.beginPath(); g.roundRect ? g.roundRect(x * S + 4, y * S + 4, S - 8, S - 8, 8) : g.rect(x * S + 4, y * S + 4, S - 8, S - 8); g.fill(); if (v) { g.fillStyle = v <= 4 ? '#776e65' : '#fff'; g.font = `bold ${v < 100 ? S * 0.42 : v < 1000 ? S * 0.34 : S * 0.27}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, x * S + S / 2, y * S + S / 2 + 2); } }));
        api.setInfo(`${pts} pts`);
      }
      const line = row => { const a = row.filter(Boolean); for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; pts += a[i]; if (a[i] === 2048) won = true; a.splice(i + 1, 1); } while (a.length < N) a.push(0); return a; };
      function move(k) {
        if (over) return;
        const before = JSON.stringify(b);
        const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
        let turns = { left: 0, down: 1, right: 2, up: 3 }[k]; if (turns === undefined) return;
        for (let i = 0; i < turns; i++) b = rot(b);
        b = b.map(line);
        for (let i = 0; i < (4 - turns) % 4; i++) b = rot(b);
        if (JSON.stringify(b) !== before) { add(); if (window.SND) SND.play('tap'); }
        draw();
        const canMove = b.some((r, y) => r.some((v, x) => !v || (x < N - 1 && v === r[x + 1]) || (y < N - 1 && v === b[y + 1][x])));
        if (!canMove) { over = true; setTimeout(() => api.finish({ won: true, score: pts, extra: `best tile ${Math.max(...b.flat())}${won ? ' 🏆' : ''}` }), 500); }
      }
      const off = controls(box, cv, move);
      draw();
      return { destroy() { off(); }, noResume: true };
    }
  });

  /* ---------------------------------- 🧱 Blocks ---------------------------------- */
  const PIECES = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]];
  const PCOL = ['#22b8cf', '#fcc419', '#be4bdb', '#4c6ef5', '#fd7e14', '#40c057', '#fa5252'];
  GM.register({
    id: 'blocks', name: 'Blocks', icon: '🧱', score: 'points', levels: [{ id: '1', name: 'Start slow' }, { id: '5', name: 'Start medium' }, { id: '10', name: 'Start fast' }],
    about: 'Falling blocks: fill whole rows to clear them.',
    help: { goal: 'Clear as many rows as you can before the blocks reach the top.', how: ['◀ ▶ move · ▲ (or tap the board) turns · ▼ drops faster · ⏬ drops at once.', 'A full row disappears; more rows at once give more points.'], tip: 'Keep the surface flat and leave one column free for the long piece.', levels: 'The start speed; it rises every 10 rows.', score: '100 / 300 / 500 / 800 points for 1–4 rows × the speed level.' },
    start(box, { level, rng }, api) {
      const W = 10, H = 20, S = 16, cv = canvasBox(box, W * S, H * S), g = cv.getContext('2d');
      const grid = Array.from({ length: H }, () => Array(W).fill(-1));
      let lvl = +level || 1, rowsDone = 0, pts = 0, over = false, piece = spawn(), drop = null;
      function spawn() { const i = Math.floor(rng() * PIECES.length); return { m: PIECES[i].map(r => r.slice()), c: i, x: 3, y: 0 }; }
      const fits = (m, x, y) => m.every((r, dy) => r.every((v, dx) => !v || (x + dx >= 0 && x + dx < W && y + dy < H && (y + dy < 0 || grid[y + dy][x + dx] < 0))));
      const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
      function lock() {
        piece.m.forEach((r, dy) => r.forEach((v, dx) => { if (v && piece.y + dy >= 0) grid[piece.y + dy][piece.x + dx] = piece.c; }));
        let n = 0; for (let y = H - 1; y >= 0; y--) if (grid[y].every(v => v >= 0)) { grid.splice(y, 1); grid.unshift(Array(W).fill(-1)); n++; y++; }
        if (n) { pts += [0, 100, 300, 500, 800][n] * lvl; rowsDone += n; lvl = Math.max(+level || 1, (+level || 1) + Math.floor(rowsDone / 10)); if (window.SND) SND.play('right'); restart(); }
        piece = spawn();
        if (!fits(piece.m, piece.x, piece.y)) { over = true; clearInterval(drop); api.finish({ won: true, score: pts, extra: `${rowsDone} rows · speed ${lvl}` }); }
      }
      function step() { if (over || (api.paused && api.paused())) return; if (fits(piece.m, piece.x, piece.y + 1)) piece.y++; else lock(); draw(); }
      function restart() { clearInterval(drop); drop = setInterval(step, Math.max(70, 650 - lvl * 50)); }
      function draw() {
        g.fillStyle = css('--hub-field') || '#111'; g.fillRect(0, 0, W * S, H * S);
        const cell = (x, y, c) => { g.fillStyle = PCOL[c]; g.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); };
        grid.forEach((r, y) => r.forEach((c, x) => { if (c >= 0) cell(x, y, c); }));
        let gy = piece.y; while (fits(piece.m, piece.x, gy + 1)) gy++;
        g.globalAlpha = 0.25; piece.m.forEach((r, dy) => r.forEach((v, dx) => { if (v) cell(piece.x + dx, gy + dy, piece.c); })); g.globalAlpha = 1;
        piece.m.forEach((r, dy) => r.forEach((v, dx) => { if (v) cell(piece.x + dx, piece.y + dy, piece.c); }));
        api.setInfo(`${pts} pts · ${rowsDone} rows · speed ${lvl}`);
      }
      const off = controls(box, cv, k => {
        if (over) return;
        if (k === 'left' && fits(piece.m, piece.x - 1, piece.y)) piece.x--;
        if (k === 'right' && fits(piece.m, piece.x + 1, piece.y)) piece.x++;
        if (k === 'down') step();
        if (k === 'up' || k === 'action') { const r = rot(piece.m); for (const dx of [0, -1, 1, -2, 2]) if (fits(r, piece.x + dx, piece.y)) { piece.m = r; piece.x += dx; break; } }
        if (k === 'drop') { while (fits(piece.m, piece.x, piece.y + 1)) piece.y++; lock(); }
        draw();
      }, '⟳');
      const dropBtn = el('button', 'btn sm ar-drop', '⏬ Drop'); dropBtn.type = 'button'; dropBtn.onclick = () => { if (!over) { while (fits(piece.m, piece.x, piece.y + 1)) piece.y++; lock(); draw(); } }; box.append(dropBtn);
      restart(); draw();
      return { destroy() { clearInterval(drop); off(); }, noResume: true };
    }
  });
})();
