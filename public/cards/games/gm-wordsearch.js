/*
 * gm-wordsearch.js – Word search: find the hidden words (a theme from gm-words.js).
 *   Easy 8×8, 6 words, → and ↓ · Medium 10×10, 9 words, + diagonals · Hard 12×12, 12 words, all 8 directions (also backwards)
 *   place(): each word tries random spots/directions; words may share a letter where they cross.
 *   Find a word: drag across it (mouse or finger) – or tap the first letter, then the last.
 */
(function () {
  'use strict';
  const { el } = HUB;
  const LEVELS = [
    { id: 'easy', name: 'Easy', size: 8, words: 6, dirs: [[0, 1], [1, 0]] },
    { id: 'medium', name: 'Medium', size: 10, words: 9, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
    { id: 'hard', name: 'Hard', size: 12, words: 12, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] }
  ];
  const ABC = 'ABCDEFGHIJKLMNOPRSTUVWY';

  function make(lv, rng) {
    const theme = GM.pick(GM.THEMES, rng);
    const pool = GM.shuffle([...new Set(GM.WORDS.filter(x => x.t === theme && x.w.length <= lv.size).map(x => x.w))], rng);
    const g = new Array(lv.size * lv.size).fill('');
    const placed = [];
    for (const w of pool) {
      if (placed.length >= lv.words) break;
      for (let tries = 0; tries < 250; tries++) {
        const [dr, dc] = GM.pick(lv.dirs, rng);
        const r = Math.floor(rng() * lv.size), c = Math.floor(rng() * lv.size);
        const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
        if (er < 0 || ec < 0 || er >= lv.size || ec >= lv.size) continue;
        let ok = true;
        for (let k = 0; k < w.length && ok; k++) { const ch = g[(r + dr * k) * lv.size + c + dc * k]; if (ch && ch !== w[k]) ok = false; }
        if (!ok) continue;
        const cells = [];
        for (let k = 0; k < w.length; k++) { const i = (r + dr * k) * lv.size + c + dc * k; g[i] = w[k]; cells.push(i); }
        placed.push({ w, cells });
        break;
      }
    }
    for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = ABC[Math.floor(rng() * ABC.length)];
    return { size: lv.size, grid: g, words: placed, theme };
  }

  GM.register({
    id: 'wordsearch', name: 'Word search', icon: '🔍', score: 'time', levels: LEVELS,
    about: 'Find all hidden words – across, down, diagonal and (Hard) backwards.',
    help: {
      goal: 'All words in the list below the grid are hidden in the letters. Find them all.',
      how: ['Drag your finger (or mouse) from the first to the last letter of a word.', 'Or tap the first letter, then tap the last letter.', 'A found word gets a colour and is crossed out in the list.', 'The theme (e.g. Animals) is shown at the top.'],
      tip: 'Look for an unusual letter in the word (like Z, Q or X) and search for that first.',
      levels: 'Easy 8×8, 6 words, only → and ↓ · Medium 10×10, 9 words, also diagonal · Hard 12×12, 12 words, all 8 directions – also backwards.',
      score: 'Your time.'
    },
    make,
    start(box, { level, rng, saved }, api) {
      const lv = LEVELS.find(l => l.id === level) || LEVELS[0];
      const s = saved || { puz: make(lv, rng), found: [] };
      const { size, grid, words, theme } = s.puz;
      let start = null, over = false;
      const wrap = el('div', 'ws');
      wrap.append(el('div', 'cw-clue', `Theme: ${GM.THEME_NAMES[theme] || theme} – find ${words.length} words`));
      const gEl = el('div', 'ws-grid'); gEl.style.setProperty('--n', size);
      const cells = grid.map((ch, i) => { const c = el('div', 'ws-cell', ch); c.dataset.i = i; gEl.append(c); return c; });
      const list = el('div', 'ws-words');
      const wordEls = words.map(w => { const x = el('span', 'ws-word', w.w); list.append(x); return x; });
      wrap.append(gEl, list);
      box.append(wrap);

      const idxAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.classList.contains('ws-cell') && gEl.contains(t) ? Number(t.dataset.i) : null; };
      /** the straight line from a to b (or null if not straight) */
      function line(a, b) {
        const ar = Math.floor(a / size), ac = a % size, br = Math.floor(b / size), bc = b % size;
        const dr = Math.sign(br - ar), dc = Math.sign(bc - ac), n = Math.max(Math.abs(br - ar), Math.abs(bc - ac));
        if (!(ar === br || ac === bc || Math.abs(br - ar) === Math.abs(bc - ac))) return null;
        return [...Array(n + 1)].map((_, k) => (ar + dr * k) * size + ac + dc * k);
      }
      function mark(sel) { cells.forEach((c, i) => c.classList.toggle('sel', !!sel && sel.includes(i))); }
      function tryWord(sel) {
        if (!sel || sel.length < 2) return false;
        const key = sel.join(','), rev = sel.slice().reverse().join(',');
        const w = words.findIndex(x => !s.found.includes(x.w) && (x.cells.join(',') === key || x.cells.join(',') === rev));
        if (w < 0) return false;
        s.found.push(words[w].w); api.save(s); draw();
        if (s.found.length === words.length) { over = true; api.finish({ won: true, extra: `${words.length} words` }); }
        return true;
      }
      function draw() {
        cells.forEach(c => { c.classList.remove('found'); c.style.removeProperty('--h'); });
        words.forEach((w, k) => {
          const done = s.found.includes(w.w);
          wordEls[k].classList.toggle('done', done);
          if (done) w.cells.forEach(i => { cells[i].classList.add('found'); cells[i].style.setProperty('--h', (k * 47) % 360); });
        });
        api.setInfo(`${s.found.length}/${words.length} found`);
      }
      // drag, or tap-tap
      let dragging = false, moved = false;
      gEl.addEventListener('pointerdown', e => {
        if (over) return; const i = idxAt(e.clientX, e.clientY); if (i === null) return;
        e.preventDefault(); gEl.setPointerCapture(e.pointerId);
        if (start !== null && start !== i) { const sel = line(start, i); if (!tryWord(sel)) HUB.toast('Not a word from the list'); start = null; mark(null); dragging = false; return; }
        start = i; dragging = true; moved = false; mark([i]);
      });
      gEl.addEventListener('pointermove', e => { if (!dragging) return; const i = idxAt(e.clientX, e.clientY); if (i === null || i === start) return; moved = true; mark(line(start, i)); });
      gEl.addEventListener('pointerup', e => {
        if (!dragging) return; dragging = false;
        const i = idxAt(e.clientX, e.clientY);
        if (moved && i !== null && i !== start) { const ok = tryWord(line(start, i)); start = null; mark(null); if (!ok) HUB.toast('Not a word from the list'); }
        // no movement = a tap: keep the first letter selected and wait for the second tap
      });
      draw(); api.save(s);
      return { destroy() {} };
    }
  });
})();
