/*
 * gm-memory.js – Memory: turn two cards at a time and find all the pairs.
 *   Easy 6 pairs · Medium 8 pairs · Hard 12 pairs · Expert 18 pairs. Fewer moves = better memory.
 */
(function () {
  'use strict';
  const { el } = HUB;
  const LEVELS = [{ id: 'easy', name: 'Easy', pairs: 6, cols: 4 }, { id: 'medium', name: 'Medium', pairs: 8, cols: 4 }, { id: 'hard', name: 'Hard', pairs: 12, cols: 6 }, { id: 'expert', name: 'Expert', pairs: 18, cols: 6 }];
  const PICS = ['🍎', '🍋', '🍇', '🍉', '🥕', '🌽', '🍄', '🌵', '🌻', '🌙', '⭐', '⚡', '🔥', '💧', '❄️', '🎈', '🎲', '🎸', '🚲', '🚀', '⚓', '🔑', '💡', '📚', '🧩', '🎯', '🐢', '🦊', '🐙', '🦋', '🐝', '🐳'];
  GM.register({
    id: 'memory', name: 'Memory', icon: '🃏', score: 'time', levels: LEVELS,
    about: 'Turn two cards at a time and find every pair.',
    help: {
      goal: 'Every picture is on two cards. Find all the pairs.',
      how: ['Tap a card to turn it, then tap a second card.', 'Same picture → the pair stays open (green). Different → both turn back after a moment.', 'Remember where you saw each picture!'],
      tip: 'Turn cards in a fixed order (row by row) – that makes positions easier to remember.',
      levels: 'Easy 6 pairs · Medium 8 · Hard 12 · Expert 18.',
      score: 'Your time. Moves are shown on the result – a perfect game needs as many moves as there are pairs.'
    },
    start(box, { level, rng, saved }, api) {
      const lv = LEVELS.find(l => l.id === level) || LEVELS[0];
      const s = saved || { deck: GM.shuffle(GM.shuffle(PICS, rng).slice(0, lv.pairs).flatMap(p => [p, p]), rng), matched: [], moves: 0 };
      let open = [], lock = false, over = false;
      const g = el('div', 'mm-grid'); g.style.setProperty('--cols', lv.cols);
      const cards = s.deck.map((p, i) => {
        const b = el('button', 'mm-card'); b.type = 'button'; b.setAttribute('aria-label', 'Card ' + (i + 1));
        const face = el('span', 'mm-face', p); b.append(el('span', 'mm-back', '?'), face);
        b.onclick = () => flip(i); g.append(b); return b;
      });
      box.append(g);
      function flip(i) {
        if (lock || over || open.includes(i) || s.matched.includes(i)) return;
        open.push(i); draw();
        if (open.length < 2) return;
        s.moves++;
        const [a, b] = open;
        if (s.deck[a] === s.deck[b]) { s.matched.push(a, b); open = []; api.save(s); draw(); if (s.matched.length === s.deck.length) { over = true; api.finish({ won: true, extra: `${s.moves} moves (perfect: ${lv.pairs})` }); } }
        else { lock = true; api.save(s); setTimeout(() => { open = []; lock = false; draw(); }, 750); }
      }
      function draw() {
        cards.forEach((c, i) => { c.classList.toggle('up', open.includes(i) || s.matched.includes(i)); c.classList.toggle('done', s.matched.includes(i)); });
        api.setInfo(`Moves: ${s.moves}`);
      }
      draw(); api.save(s);
      return { destroy() {} };
    }
  });
})();
