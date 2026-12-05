/*
 * ============================================================================
 *  gm-crossword.js – a new crossword every time (words + clues from gm-words.js)
 * ============================================================================
 *  How a crossword is made (build):
 *    - the first (long) word goes across the middle
 *    - every next word must CROSS a word already on the grid at a matching letter;
 *      fits() checks it doesn't touch other letters side by side (that would form fake words)
 *    - of all places that fit, the one with the most crossings and the smallest grid wins
 *    - the grid may not grow past the level's size (Easy 9×9 · Medium 11×11 · Hard 13×13)
 *    - this is tried several times; the crossword with the most words is kept
 *  Then the cells are numbered like a printed crossword (1, 2, 3 … in reading order).
 *
 *  Playing: tap a cell (tap again to switch across/down) or a clue, then type.
 *  Backspace goes back. Check marks wrong letters red; Reveal letter / Reveal word help.
 * ============================================================================
 */
(function () {
  'use strict';
  const { el } = HUB;
  const LEVELS = [{ id: 'easy', name: 'Easy', words: 7, size: 9, maxLen: 7 }, { id: 'medium', name: 'Medium', words: 11, size: 11, maxLen: 9 }, { id: 'hard', name: 'Hard', words: 15, size: 13, maxLen: 10 }];

  function build(level, rng) {
    let best = null;
    const pool = [...new Map(GM.WORDS.filter(x => x.w.length <= level.maxLen).map(x => [x.w, x])).values()];
    for (let attempt = 0; attempt < 12; attempt++) {
      const words = GM.shuffle(pool, rng);
      const first = words.find(x => x.w.length >= Math.min(7, level.maxLen)) || words[0];
      const cells = new Map();                      // "r,c" → letter
      const placed = [];
      const put = (x, r, c, dir) => { for (let k = 0; k < x.w.length; k++) cells.set(dir === 'a' ? `${r},${c + k}` : `${r + k},${c}`, x.w[k]); placed.push({ w: x.w, clue: x.c, r, c, dir }); };
      put(first, 0, 0, 'a');
      const box = () => { let r0 = 1e9, r1 = -1e9, c0 = 1e9, c1 = -1e9; for (const k of cells.keys()) { const [r, c] = k.split(',').map(Number); r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); } return { r0, r1, c0, c1 }; };
      for (const x of words) {
        if (placed.length >= level.words) break;
        if (placed.some(p => p.w === x.w)) continue;
        let choice = null;
        for (const [key, letter] of cells) {
          const [r, c] = key.split(',').map(Number);
          for (let k = 0; k < x.w.length; k++) {
            if (x.w[k] !== letter) continue;
            for (const dir of ['a', 'd']) {
              const sr = dir === 'a' ? r : r - k, sc = dir === 'a' ? c - k : c;
              const crosses = fits(cells, x.w, sr, sc, dir);
              if (!crosses) continue;
              // grid size after placing
              const b = box(); const er = dir === 'a' ? sr : sr + x.w.length - 1, ec = dir === 'a' ? sc + x.w.length - 1 : sc;
              const h = Math.max(b.r1, er) - Math.min(b.r0, sr) + 1, w = Math.max(b.c1, ec) - Math.min(b.c0, sc) + 1;
              if (h > level.size || w > level.size) continue;
              const score = crosses * 10 - (h * w) / 10 + rng();
              if (!choice || score > choice.score) choice = { r: sr, c: sc, dir, score };
            }
          }
        }
        if (choice) put(x, choice.r, choice.c, choice.dir);
      }
      if (!best || placed.length > best.placed.length) best = { placed, box: box() };
      if (placed.length >= level.words) break;
    }
    // move everything so the top-left corner is 0,0, then number the cells
    const { r0, r1, c0, c1 } = best.box;
    const words = best.placed.map(p => Object.assign({}, p, { r: p.r - r0, c: p.c - c0 }));
    const rows = r1 - r0 + 1, cols = c1 - c0 + 1;
    const starts = new Map();
    words.forEach(p => starts.set(`${p.r},${p.c}`, true));
    let n = 0; const numAt = {};
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (starts.has(`${r},${c}`)) numAt[`${r},${c}`] = ++n;
    words.forEach(p => { p.num = numAt[`${p.r},${p.c}`]; });
    words.sort((a, b) => a.num - b.num || (a.dir < b.dir ? -1 : 1));
    return { rows, cols, words };
  }

  /** Does the word fit here? Returns the number of crossings (0 = doesn't fit). */
  function fits(cells, w, r, c, dir) {
    const at = (rr, cc) => cells.get(`${rr},${cc}`);
    const dr = dir === 'd' ? 1 : 0, dc = dir === 'a' ? 1 : 0;
    if (at(r - dr, c - dc) || at(r + dr * w.length, c + dc * w.length)) return 0;   // no letter right before/after
    let crosses = 0;
    for (let k = 0; k < w.length; k++) {
      const rr = r + dr * k, cc = c + dc * k, cur = at(rr, cc);
      if (cur) { if (cur !== w[k]) return 0; crosses++; continue; }
      // an empty cell: its side neighbours must be empty too (else a fake word appears)
      if (dir === 'a' ? (at(rr - 1, cc) || at(rr + 1, cc)) : (at(rr, cc - 1) || at(rr, cc + 1))) return 0;
    }
    return crosses === w.length ? 0 : crosses;               // a word lying fully on top of another is no good
  }

  GM.register({
    id: 'crossword', name: 'Crossword', icon: '✏️', score: 'time', levels: LEVELS,
    about: 'Fill in the words from the clues. A new grid every time.',
    help: {
      goal: 'Find the word for every clue and write it into the grid. Words cross each other, so one letter can help you with two words.',
      how: ['Tap a square or a clue in the list – the clue is shown above the grid and the word is highlighted.', 'Type the letters; the cursor moves on by itself. Backspace goes back.', 'Tap the same square again to switch between Across (→) and Down (↓). Arrow keys also move.', 'The number in brackets is the word’s length, e.g. (5).', '✔ Check marks wrong letters red · Reveal letter / Reveal word show the answer if you are stuck.'],
      tip: 'Start with the clues you know for sure – their letters give you a head start on the crossing words.',
      levels: 'Easy 7 words (grid up to 9×9) · Medium 11 words (11×11) · Hard 15 words (13×13). Words and clues come from a built-in list of 150 words.',
      score: 'Your time. The number of reveals is shown on the result.'
    },
    build,
    start(box, { level, rng, saved }, api) {
      const lv = LEVELS.find(l => l.id === level) || LEVELS[0];
      const s = saved || { puz: build(lv, rng), entries: {}, reveals: 0, checks: 0 };
      const { rows, cols, words } = s.puz;
      const solution = {}; const wordsAt = {};
      words.forEach((p, wi) => { for (let k = 0; k < p.w.length; k++) { const key = p.dir === 'a' ? `${p.r},${p.c + k}` : `${p.r + k},${p.c}`; solution[key] = p.w[k]; (wordsAt[key] = wordsAt[key] || {})[p.dir] = wi; } });
      let cur = { key: Object.keys(solution).find(k => wordsAt[k].a !== undefined) || Object.keys(solution)[0], dir: 'a' }, over = false, wrongShown = new Set();
      if (wordsAt[cur.key].a === undefined) cur.dir = 'd';

      const wrap = el('div', 'cw');
      const clueBar = el('div', 'cw-clue');
      const grid = el('div', 'cw-grid'); grid.style.setProperty('--cols', cols);
      const inputs = {};
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const key = `${r},${c}`;
        if (!solution[key]) { grid.append(el('div', 'cw-block')); continue; }
        const cell = el('div', 'cw-cell');
        const num = words.find(p => p.r === r && p.c === c);
        if (num) cell.append(el('span', 'cw-num', String(num.num)));
        const inp = el('input'); inp.maxLength = 2; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'characters'); inp.spellcheck = false;
        inp.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}`);
        inp.value = s.entries[key] || '';
        inp.onfocus = () => { if (cur.key !== key) { cur.key = key; if (wordsAt[key][cur.dir] === undefined) cur.dir = cur.dir === 'a' ? 'd' : 'a'; } draw(); };
        inp.onclick = () => { if (document.activeElement === inp && cur.key === key && wordsAt[key].a !== undefined && wordsAt[key].d !== undefined && clickedBefore === key) { cur.dir = cur.dir === 'a' ? 'd' : 'a'; draw(); } clickedBefore = key; };
        inp.oninput = () => { const ch = (inp.value.match(/[a-zA-Z]/g) || []).pop(); setLetter(key, ch ? ch.toUpperCase() : ''); if (ch) step(1); };
        inp.onkeydown = e => onKey(e, key);
        inputs[key] = inp; cell.append(inp); grid.append(cell);
      }
      let clickedBefore = null;
      const lists = el('div', 'cw-lists');
      const listFor = dir => { const d = el('div', 'cw-list'); d.append(el('h3', '', dir === 'a' ? 'Across' : 'Down')); words.forEach((p, wi) => { if (p.dir !== dir) return; const b = el('button', 'cw-item'); b.type = 'button'; b.dataset.wi = wi; b.append(el('b', '', p.num + '. '), document.createTextNode(p.clue + ` (${p.w.length})`)); b.onclick = () => { cur = { key: `${p.r},${p.c}`, dir }; const firstEmpty = cellsOf(p).find(k => !s.entries[k]); if (firstEmpty) cur.key = firstEmpty; focus(); }; d.append(b); }); return d; };
      lists.append(listFor('a'), listFor('d'));
      const tools = el('div', 'sd-tools');
      const tool = (t, fn) => { const b = el('button', 'gtool', t); b.type = 'button'; b.onclick = fn; tools.append(b); };
      tool('✔ Check', () => { s.checks++; wrongShown = new Set(Object.keys(solution).filter(k => s.entries[k] && s.entries[k] !== solution[k])); draw(); HUB.toast(wrongShown.size ? `${wrongShown.size} wrong letter${wrongShown.size > 1 ? 's' : ''}` : 'All filled letters are right ✓'); });
      tool('Reveal letter', () => { s.reveals++; setLetter(cur.key, solution[cur.key]); step(1); });
      tool('Reveal word', () => { s.reveals++; cellsOf(words[wordsAt[cur.key][cur.dir]]).forEach(k => setLetter(k, solution[k], true)); draw(); checkWin(); });
      wrap.append(clueBar, grid, tools, lists);
      box.append(wrap);

      function cellsOf(p) { return [...Array(p.w.length)].map((_, k) => (p.dir === 'a' ? `${p.r},${p.c + k}` : `${p.r + k},${p.c}`)); }
      function setLetter(key, ch, quiet) { s.entries[key] = ch || ''; inputs[key].value = ch || ''; wrongShown.delete(key); api.save(s); if (!quiet) { draw(); checkWin(); } }
      function step(dirSign) {
        const p = words[wordsAt[cur.key][cur.dir]]; const list = cellsOf(p); const i = list.indexOf(cur.key);
        const next = list[i + dirSign]; if (next) { cur.key = next; focus(); }
      }
      function focus() { const inp = inputs[cur.key]; if (inp) { inp.focus({ preventScroll: false }); } draw(); }
      function onKey(e, key) {
        if (e.key === 'Backspace') { e.preventDefault(); if (s.entries[key]) setLetter(key, ''); else { step(-1); setLetter(cur.key, ''); } return; }
        const moves = { ArrowRight: [0, 1, 'a'], ArrowLeft: [0, -1, 'a'], ArrowDown: [1, 0, 'd'], ArrowUp: [-1, 0, 'd'] };
        if (moves[e.key]) {
          e.preventDefault(); const [dr, dc, d] = moves[e.key];
          if (cur.dir !== d && wordsAt[key][d] !== undefined) { cur.dir = d; draw(); return; }
          let [r, c] = key.split(',').map(Number);
          for (let k = 0; k < 15; k++) { r += dr; c += dc; if (solution[`${r},${c}`]) { cur.key = `${r},${c}`; if (wordsAt[cur.key][cur.dir] === undefined) cur.dir = d; focus(); break; } if (r < 0 || c < 0 || r >= rows || c >= cols) break; }
        }
        if (e.key === ' ') { e.preventDefault(); if (wordsAt[key].a !== undefined && wordsAt[key].d !== undefined) { cur.dir = cur.dir === 'a' ? 'd' : 'a'; draw(); } }
      }
      function draw() {
        const wi = wordsAt[cur.key][cur.dir]; const p = words[wi]; const inWord = new Set(cellsOf(p));
        Object.entries(inputs).forEach(([k, inp]) => {
          const cell = inp.parentElement;
          cell.classList.toggle('word', inWord.has(k)); cell.classList.toggle('cur', k === cur.key);
          cell.classList.toggle('wrong', wrongShown.has(k));
        });
        clueBar.textContent = ''; clueBar.append(el('b', '', `${p.num} ${p.dir === 'a' ? 'Across' : 'Down'}`), document.createTextNode('  ' + p.clue + ` (${p.w.length})`));
        lists.querySelectorAll('.cw-item').forEach(b => { const q = words[b.dataset.wi]; b.classList.toggle('on', Number(b.dataset.wi) === wi); b.classList.toggle('done', cellsOf(q).every(k => s.entries[k] === solution[k])); });
        const filled = Object.keys(solution).filter(k => s.entries[k]).length;
        api.setInfo(`${filled}/${Object.keys(solution).length} letters`);
      }
      function checkWin() {
        if (over) return;
        if (Object.keys(solution).every(k => s.entries[k] === solution[k])) {
          over = true; Object.values(inputs).forEach(i => { i.disabled = true; });
          api.finish({ won: true, extra: `${words.length} words · ${s.reveals} reveal${s.reveals === 1 ? '' : 's'}` });
        }
      }
      draw(); api.save(s);
      setTimeout(() => { if (matchMedia('(pointer: fine)').matches) inputs[cur.key].focus(); }, 50);   // don't pop up the phone keyboard right away
      return { destroy() {} };
    }
  });
})();
