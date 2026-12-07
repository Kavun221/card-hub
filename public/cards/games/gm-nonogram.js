/*
 * gm-nonogram.js – Picture logic (nonogram / picross): the numbers say how many filled squares
 *   follow each other in a row or column. Fill the right squares to reveal the picture.
 *   Easy 5×5 · Medium 8×8 · Hard 10×10. Score: time.
 *   The picture comes from the seeded random generator (GM.rng), so the Daily puzzle is the same
 *   on every device. You win as soon as every row and column matches its numbers – any solution
 *   that fits all the numbers counts, even if it differs from the generated picture.
 */
(function () {
  'use strict';
  const { el } = HUB;
  const LEVELS = [{ id: 'easy', name: 'Easy', n: 5, fill: 0.6 }, { id: 'medium', name: 'Medium', n: 8, fill: 0.58 }, { id: 'hard', name: 'Hard', n: 10, fill: 0.56 }];
  const clues = line => { const out = []; let run = 0; line.forEach(v => { if (v) run++; else if (run) { out.push(run); run = 0; } }); if (run) out.push(run); return out.length ? out : [0]; };
  GM.register({
    id: 'nonogram', name: 'Picture logic', icon: '🧩', score: 'time', levels: LEVELS,
    about: 'Use the numbers to work out which squares are filled.',
    help: {
      goal: 'Fill squares so every row and column matches its numbers.',
      how: ['“3 1” means: a block of 3 filled squares, then at least one gap, then 1 filled square.', 'Tap a square to fill it. Switch to ✕ mode (or long-press) to mark squares you know are empty.', 'Start with rows or columns whose numbers add up to almost the whole line.'],
      tip: 'In a 5-wide row, a “4” must cover the middle three squares whatever happens.',
      levels: 'Easy 5×5 · Medium 8×8 · Hard 10×10.',
      score: 'Your time.'
    },
    start(box, { level, rng, saved }, api) {
      const lv = LEVELS.find(l => l.id === level) || LEVELS[0], N = lv.n;
      let pic = saved ? saved.pic : null;
      if (!pic) { do { pic = Array.from({ length: N * N }, () => rng() < lv.fill ? 1 : 0); } while (pic.every(v => v) || pic.every(v => !v)); }
      const s = saved || { pic, cells: Array(N * N).fill(0) };       // 0 empty · 1 filled · 2 marked ✕
      const row = r => s.pic.slice(r * N, r * N + N), col = c => Array.from({ length: N }, (_, r) => s.pic[r * N + c]);
      const R = Array.from({ length: N }, (_, r) => clues(row(r))), C = Array.from({ length: N }, (_, c) => clues(col(c)));
      let mode = 1, over = false;
      const wrap = el('div', 'ng-wrap'); wrap.style.setProperty('--n', N);
      const grid = el('div', 'ng-grid');
      grid.append(el('span', 'ng-corner'));
      C.forEach((c, i) => { const h = el('span', 'ng-cc'); h.dataset.c = i; c.forEach(n => h.append(el('b', '', String(n)))); grid.append(h); });
      const btns = [];
      for (let r = 0; r < N; r++) {
        const h = el('span', 'ng-rc'); h.dataset.r = r; h.textContent = R[r].join(' '); grid.append(h);
        for (let c = 0; c < N; c++) {
          const i = r * N + c, b = el('button', 'ng-cell'); b.type = 'button'; b.setAttribute('aria-label', `Row ${r + 1} column ${c + 1}`);
          let t = null;
          b.onpointerdown = () => { t = setTimeout(() => { t = null; set(i, s.cells[i] === 2 ? 0 : 2); }, 450); };
          b.onpointerup = () => { if (t) { clearTimeout(t); t = null; set(i, s.cells[i] === mode ? 0 : mode); } };
          b.oncontextmenu = e => { e.preventDefault(); set(i, s.cells[i] === 2 ? 0 : 2); };
          btns.push(b); grid.append(b);
        }
      }
      const tools = el('div', 'ng-tools');
      const mb = el('button', 'btn sm', '■ Fill mode'); mb.type = 'button'; mb.onclick = () => { mode = mode === 1 ? 2 : 1; mb.textContent = mode === 1 ? '■ Fill mode' : '✕ Mark mode'; };
      tools.append(mb);
      wrap.append(grid, tools); box.append(wrap);
      function set(i, v) { if (over) return; s.cells[i] = v; api.save(s); draw(); check(); }
      function lineOk(get) { return JSON.stringify(clues(get.map(v => v === 1 ? 1 : 0))); }
      function draw() {
        btns.forEach((b, i) => { b.className = 'ng-cell' + (s.cells[i] === 1 ? ' on' : s.cells[i] === 2 ? ' x' : ''); b.textContent = s.cells[i] === 2 ? '✕' : ''; });
        for (let r = 0; r < N; r++) grid.querySelector(`[data-r="${r}"]`).classList.toggle('ok', lineOk(s.cells.slice(r * N, r * N + N)) === JSON.stringify(R[r]));
        for (let c = 0; c < N; c++) grid.querySelector(`[data-c="${c}"]`).classList.toggle('ok', lineOk(Array.from({ length: N }, (_, r) => s.cells[r * N + c])) === JSON.stringify(C[c]));
      }
      function check() {
        const ok = grid.querySelectorAll('.ng-rc.ok, .ng-cc.ok').length === 2 * N;
        if (ok) { over = true; btns.forEach((b, i) => { if (s.cells[i] === 2) { b.textContent = ''; b.className = 'ng-cell'; } }); api.finish({ won: true }); }
      }
      draw();
      api.setInfo(`${N}×${N}`);
    }
  });
})();
