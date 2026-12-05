/*
 * gm-math.js – Mental math sprint: as many right answers as you can in 60 seconds.
 *   Easy: + and − up to 20 · Medium: + − × up to 12×12 · Hard: + − × ÷ with bigger numbers
 *   Answers are never negative and divisions always come out even. Score = right answers.
 */
(function () {
  'use strict';
  const { el } = HUB;
  const LEVELS = [{ id: 'easy', name: 'Easy' }, { id: 'medium', name: 'Medium' }, { id: 'hard', name: 'Hard' }];
  const SECONDS = 60;
  const rnd = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  function task(level, rng) {
    const ops = level === 'easy' ? ['+', '−'] : level === 'medium' ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
    const op = GM.pick(ops, rng);
    const big = level === 'hard';
    let a, b, ans;
    if (op === '+') { a = rnd(rng, big ? 12 : 1, big ? 99 : level === 'easy' ? 10 : 50); b = rnd(rng, 1, big ? 99 : level === 'easy' ? 10 : 50); ans = a + b; }
    else if (op === '−') { a = rnd(rng, big ? 20 : 2, big ? 150 : level === 'easy' ? 20 : 60); b = rnd(rng, 1, a); ans = a - b; }
    else if (op === '×') { a = rnd(rng, 2, big ? 19 : 12); b = rnd(rng, 2, big ? 12 : 12); ans = a * b; }
    else { b = rnd(rng, 2, 12); ans = rnd(rng, 2, 15); a = b * ans; }
    return { q: `${a} ${op} ${b}`, ans };
  }
  GM.register({
    id: 'math', name: 'Mental math', icon: '➗', score: 'points', levels: LEVELS,
    about: '60 seconds: answer as many sums as you can in your head.',
    help: {
      goal: 'Solve as many sums as you can in 60 seconds – in your head.',
      how: ['Type the answer with the number buttons (or your keyboard).', 'A right answer is accepted at once – no need to press OK.', 'Press OK to give a wrong answer and move on; ⌫ deletes a digit.', 'The clock at the top counts down; it turns red in the last 10 seconds.'],
      tip: 'Don’t get stuck – a quick guess and moving on gives more points than waiting.',
      levels: 'Easy: + and − up to 20 · Medium: + − × up to 12×12 · Hard: + − × ÷ with bigger numbers. Answers are never negative and divisions always come out even.',
      score: 'Points = right answers in 60 seconds. Higher is better.'
    },
    start(box, { level, rng }, api) {
      let t = task(level, rng), typed = '', right = 0, wrong = 0, over = false;
      const wrap = el('div', 'mt');
      const left = el('div', 'mt-time');
      const q = el('div', 'mt-q'); const a = el('div', 'mt-a');
      const fb = el('div', 'mt-fb');
      const pad = el('div', 'mt-pad');
      ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', 'OK'].forEach(k => { const b = el('button', 'mt-key' + (k === 'OK' ? ' ok' : ''), k); b.type = 'button'; b.onclick = () => press(k); pad.append(b); });
      wrap.append(left, q, a, fb, pad); box.append(wrap);
      function press(k) {
        if (over) return;
        if (k === '⌫') typed = typed.slice(0, -1);
        else if (k === 'OK') { if (!typed) return; submit(); return; }
        else if (typed.length < 5) typed += k;
        draw();
        if (typed && Number(typed) === t.ans) submit();             // right answer: no need to press OK
      }
      function submit() {
        const ok = Number(typed) === t.ans;
        if (ok) right++; else wrong++;
        fb.textContent = ok ? '✓' : `✗ ${t.q} = ${t.ans}`; fb.className = 'mt-fb ' + (ok ? 'good' : 'bad');
        t = task(level, rng); typed = ''; draw();
      }
      function draw() { q.textContent = t.q + ' ='; a.textContent = typed || ' '; api.setInfo(`✓ ${right}  ✗ ${wrong}`); }
      const iv = setInterval(() => {
        const rest = Math.max(0, SECONDS - api.timer.seconds());
        left.textContent = `${Math.ceil(rest)} s`; left.classList.toggle('low', rest <= 10);
        if (rest <= 0 && !over) { over = true; clearInterval(iv); api.finish({ won: true, score: right, extra: `${right} right · ${wrong} wrong` }); }
      }, 200);
      const onKey = e => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') press('OK'); };
      document.addEventListener('keydown', onKey);
      draw();
      return { destroy() { clearInterval(iv); document.removeEventListener('keydown', onKey); }, noResume: true };
    }
  });
})();
