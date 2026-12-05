/*
 * ============================================================================
 *  gm-sudoku.js – Sudoku with 4 levels, always exactly ONE solution
 * ============================================================================
 *  How a puzzle is made (generate):
 *    1. solve() fills an empty grid with random choices → a complete, valid grid
 *    2. remove numbers one by one (random order); after each removal count the solutions
 *       (countSolutions stops at 2). If there is more than one, put the number back.
 *    3. stop when the level's number of given cells is reached
 *       Easy 40 · Medium 33 · Hard 28 · Expert 24 (fewer givens = harder)
 *  The solver uses bit masks and always tries the cell with the fewest options first,
 *  so even Expert puzzles are made in well under a second.
 *
 *  Playing: tap a cell, then a number (or type 1–9). ✎ Notes = small pencil marks.
 *  ↶ Undo, 💡 Hint (fills the selected or a random empty cell), "Show mistakes" (red).
 *  Placing a number removes it from the notes in the same row, column and box.
 *  Keyboard: 1–9, arrows, Backspace/Delete, N = notes on/off.
 * ============================================================================
 */
(function () {
  'use strict';
  const { el } = HUB;
  const LEVELS = [{ id: 'easy', name: 'Easy', givens: 40 }, { id: 'medium', name: 'Medium', givens: 33 }, { id: 'hard', name: 'Hard', givens: 28 }, { id: 'expert', name: 'Expert', givens: 24 }];
  const ROW = i => Math.floor(i / 9), COL = i => i % 9, BOX = i => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
  // the 20 "peers" of each cell (same row, column or box)
  const PEERS = [...Array(81)].map((_, i) => [...Array(81).keys()].filter(j => j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))));

  /** Fill/solve a grid (0 = empty). Returns the number of solutions found (up to "limit"). */
  function solve(grid, rng, limit = 1, out = null) {
    const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
    for (let i = 0; i < 81; i++) if (grid[i]) { const b = 1 << grid[i]; rows[ROW(i)] |= b; cols[COL(i)] |= b; boxes[BOX(i)] |= b; }
    let count = 0;
    const g = grid.slice();
    (function step() {
      // pick the empty cell with the fewest possible numbers
      let best = -1, bestMask = 0, bestN = 10;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const mask = ~(rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & 0x3FE;
        let n = 0; for (let m = mask; m; m &= m - 1) n++;
        if (n < bestN) { best = i; bestMask = mask; bestN = n; if (n <= 1) break; }
      }
      if (best < 0) { count++; if (out && count === 1) out.push(...g); return; }
      let digits = []; for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
      if (rng) digits = GM.shuffle(digits, rng);
      for (const d of digits) {
        const b = 1 << d, r = ROW(best), c = COL(best), x = BOX(best);
        g[best] = d; rows[r] |= b; cols[c] |= b; boxes[x] |= b;
        step();
        g[best] = 0; rows[r] &= ~b; cols[c] &= ~b; boxes[x] &= ~b;
        if (count >= limit) return;
      }
    })();
    return count;
  }

  function generate(level, rng) {
    // Expert: try a few grids and keep the one with the fewest givens (hardest)
    if (level.id === 'expert') {
      let best = null;
      for (let k = 0; k < 6; k++) { const g = makeOne(level, rng); if (!best || g.puzzle.filter(Boolean).length < best.puzzle.filter(Boolean).length) best = g; if (best.puzzle.filter(Boolean).length <= level.givens) break; }
      return best;
    }
    return makeOne(level, rng);
  }
  function makeOne(level, rng) {
    const full = []; solve(new Array(81).fill(0), rng, 1, full);
    const puzzle = full.slice();
    let givens = 81;
    for (const i of GM.shuffle([...Array(81).keys()], rng)) {
      if (givens <= level.givens) break;
      const keep = puzzle[i]; puzzle[i] = 0;
      if (solve(puzzle, null, 2) !== 1) puzzle[i] = keep; else givens--;
    }
    return { puzzle, solution: full };
  }

  GM.register({
    id: 'sudoku', name: 'Sudoku', icon: '🔢', score: 'time', levels: LEVELS,
    about: 'Fill the grid so every row, column and 3×3 box has 1–9 once.',
    help: {
      goal: 'Fill every empty square with a number 1–9 so that each row, each column and each of the nine 3×3 boxes contains every number exactly once. Every puzzle has exactly one solution – you never have to guess.',
      how: ['Tap a square, then tap a number below the grid (or type 1–9 on a keyboard).', 'Bold numbers are given and can’t be changed.', '✎ Notes: turn on to write small pencil marks of numbers that could fit. Placing a number removes it from the notes in the same row, column and box.', '⌫ Erase clears a square · ↶ Undo goes back one step · 💡 Hint fills one correct number.', 'The small number under each button shows how many of that number are still missing.', '“Show mistakes” colours wrong numbers red (on by default for Easy and Medium).'],
      tip: 'Start with rows, columns or boxes that are almost full. Then look for a number that can only go in one square of a box.',
      levels: 'Easy 40 given numbers · Medium 33 · Hard 28 · Expert 24. Fewer given numbers = harder.',
      score: 'Your time. Mistakes and hints are shown on the result.'
    },
    generate, solve,                                          // exposed for tests
    start(box, { level, rng, saved }, api) {
      const lv = LEVELS.find(l => l.id === level) || LEVELS[0];
      let s = saved || (() => { const g = generate(lv, rng); return { puzzle: g.puzzle, solution: g.solution, values: g.puzzle.slice(), notes: new Array(81).fill(0), mistakes: 0, hints: 0, showWrong: lv.id === 'easy' || lv.id === 'medium' }; })();
      let sel = s.values.findIndex(v => !v), notesMode = false, history = [], over = false;

      const wrap = el('div', 'sd');
      const grid = el('div', 'sd-grid'); grid.setAttribute('role', 'grid');
      const cells = [...Array(81)].map((_, i) => {
        const c = el('button', 'sd-cell'); c.type = 'button';
        if (COL(i) % 3 === 2 && COL(i) < 8) c.classList.add('br');
        if (ROW(i) % 3 === 2 && ROW(i) < 8) c.classList.add('bb');
        c.onclick = () => { sel = i; draw(); };
        grid.append(c); return c;
      });
      const pad = el('div', 'sd-pad');
      const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => { const b = el('button', 'sd-num'); b.type = 'button'; b.onclick = () => put(d); pad.append(b); return b; });
      const tools = el('div', 'sd-tools');
      const tool = (t, fn, title) => { const b = el('button', 'gtool', t); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.onclick = fn; tools.append(b); return b; };
      const notesBtn = tool('✎ Notes', () => { notesMode = !notesMode; draw(); }, 'Notes on/off (N)');
      tool('⌫ Erase', () => put(0), 'Erase the cell');
      tool('↶ Undo', undo, 'Undo');
      tool('💡 Hint', hint, 'Fill one cell');
      const wrongTgl = el('label', 'gtgl'); const wc = el('input'); wc.type = 'checkbox'; wc.checked = s.showWrong;
      wc.onchange = () => { s.showWrong = wc.checked; save(); draw(); };
      wrongTgl.append(wc, el('span', '', 'Show mistakes'));
      tools.append(wrongTgl);
      wrap.append(grid, pad, tools);
      box.append(wrap);

      function save() { if (!over) api.save(s); }
      function put(d) {
        if (over || sel < 0 || s.puzzle[sel]) return;
        history.push({ i: sel, v: s.values[sel], n: s.notes[sel], peers: PEERS[sel].map(j => s.notes[j]) });
        if (notesMode && d) { s.notes[sel] ^= 1 << d; s.values[sel] = 0; }
        else {
          s.values[sel] = s.values[sel] === d ? 0 : d; s.notes[sel] = 0;
          if (d && s.values[sel]) {
            PEERS[sel].forEach(j => { s.notes[j] &= ~(1 << d); });   // tidy the pencil marks
            if (d !== s.solution[sel]) { s.mistakes++; }
          }
        }
        save(); draw(); checkWin();
      }
      function undo() {
        const h = history.pop(); if (!h || over) return;
        s.values[h.i] = h.v; s.notes[h.i] = h.n; PEERS[h.i].forEach((j, k) => { s.notes[j] = h.peers[k]; });
        sel = h.i; save(); draw();
      }
      function hint() {
        if (over) return;
        let i = sel >= 0 && !s.puzzle[sel] && s.values[sel] !== s.solution[sel] ? sel : -1;
        if (i < 0) { const open = [...Array(81).keys()].filter(j => s.values[j] !== s.solution[j]); if (!open.length) return; i = GM.pick(open, Math.random); }
        sel = i; s.values[i] = s.solution[i]; s.notes[i] = 0; s.hints++;
        PEERS[i].forEach(j => { s.notes[j] &= ~(1 << s.solution[i]); });
        save(); draw(); checkWin();
      }
      function checkWin() {
        if (s.values.every((v, i) => v === s.solution[i])) { over = true; draw(); api.finish({ won: true, extra: `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'} · ${s.hints} hint${s.hints === 1 ? '' : 's'}` }); }
      }
      function draw() {
        const sv = sel >= 0 ? s.values[sel] : 0;
        const counts = new Array(10).fill(0); s.values.forEach(v => { if (v) counts[v]++; });
        cells.forEach((c, i) => {
          const v = s.values[i];
          c.className = c.className.replace(/ ?(given|sel|peer|same|wrong|notes)/g, '');
          if (s.puzzle[i]) c.classList.add('given');
          if (i === sel) c.classList.add('sel');
          else if (sel >= 0 && PEERS[sel].includes(i)) c.classList.add('peer');
          if (v && sv && v === sv && i !== sel) c.classList.add('same');
          if (v && s.showWrong && v !== s.solution[i]) c.classList.add('wrong');
          c.textContent = '';
          if (v) c.textContent = String(v);
          else if (s.notes[i]) { c.classList.add('notes'); for (let d = 1; d <= 9; d++) c.append(el('span', '', s.notes[i] & (1 << d) ? String(d) : '')); }
          c.setAttribute('aria-label', `Row ${ROW(i) + 1}, column ${COL(i) + 1}: ${v || 'empty'}`);
        });
        nums.forEach((b, k) => { const d = k + 1; b.textContent = ''; b.append(el('b', '', String(d)), el('small', '', counts[d] >= 9 ? '✓' : String(9 - counts[d]))); b.disabled = counts[d] >= 9 && !notesMode; });
        notesBtn.classList.toggle('on', notesMode);
        api.setInfo(`Mistakes: ${s.mistakes}`);
      }
      const onKey = e => {
        if (over || e.target.closest('input, textarea')) return;
        if (/^[1-9]$/.test(e.key)) { put(Number(e.key)); e.preventDefault(); }
        else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { put(0); e.preventDefault(); }
        else if (e.key === 'n' || e.key === 'N') { notesMode = !notesMode; draw(); }
        else if (e.key.startsWith('Arrow')) {
          e.preventDefault(); if (sel < 0) sel = 0;
          const r = ROW(sel), c = COL(sel);
          sel = e.key === 'ArrowUp' ? ((r + 8) % 9) * 9 + c : e.key === 'ArrowDown' ? ((r + 1) % 9) * 9 + c : e.key === 'ArrowLeft' ? r * 9 + (c + 8) % 9 : r * 9 + (c + 1) % 9;
          draw();
        }
      };
      document.addEventListener('keydown', onKey);
      draw(); save();
      return { destroy: () => document.removeEventListener('keydown', onKey) };
    }
  });
})();
