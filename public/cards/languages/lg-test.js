/*
 * ============================================================================
 *  lg-test.js – Level tests for the Languages card
 * ============================================================================
 *  LGT.build(lang, level) makes a test from everything in that level:
 *    6 word questions (meaning ↔ word) · up to 4 grammar questions (from the grammar lessons) ·
 *    2 reading questions (a text of the level) · 2 listening questions (if the device has a voice)
 *    · 1 translation (writing) – about 15 questions, in random order, new every time.
 *  LGT.run(lang, level, ctx) shows it. 75 % = PASSED: the next level opens, +50 XP and your
 *  learner grows one stage (👶 → 🧒 → …). Saved as '<lang>-test-<level>' { passed, best, times }.
 *  You can take a test as often as you like – the best score counts.
 * ============================================================================
 */
window.LGT = window.LGT || {};
(function (LGT) {
  'use strict';
  const { el } = HUB;
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const PASS = 75;

  LGT.build = (lang, level, canSpeak) => {
    const L = LANGS[lang], lv = L.levels.find(x => x.id === level), us = lv.units || [];
    const words = us.filter(u => u.kind !== 'grammar').flatMap(u => u.items), gram = us.filter(u => u.kind === 'grammar');
    const qs = [];
    const mc = (it, k) => ({ k, it, opts: shuffle([it].concat(shuffle(words.filter(x => x !== it && x[1] !== it[1])).slice(0, 3))) });
    shuffle(words).slice(0, 6).forEach((it, i) => qs.push(mc(it, i % 2 ? 'word' : 'meaning')));
    shuffle(gram.flatMap(g => g.ex)).slice(0, 4).forEach(e => qs.push({ k: 'fill', e }));
    const text = shuffle((L.read || {})[level] || [])[0];
    if (text) shuffle(text.q).slice(0, 2).forEach(q => qs.push({ k: 'read', text, q }));
    if (canSpeak) shuffle(words).slice(0, 2).forEach(it => qs.push(mc(it, 'listen')));
    const tr = shuffle(((L.write || {})[level] || []).filter(t => t.t === 'translate'))[0];
    if (tr) qs.push({ k: 'translate', t: tr });
    while (qs.length < 10 && words.length > 3) qs.push(mc(words[Math.floor(Math.random() * words.length)], 'meaning'));
    return shuffle(qs);
  };

  LGT.run = (lang, level, ctx) => {
    const L = LANGS[lang], qs = LGT.build(lang, level, ctx.canSpeak());
    if (qs.length < 5) return HUB.toast('This level has too little content for a test yet');
    const before = ctx.stageOf();
    let n = 0, right = 0;
    const step = () => {
      ctx.root.textContent = '';
      if (n >= qs.length) return done();
      const q = qs[n];
      const top = el('div', 'row'); top.append(ctx.btn('‹ Stop test', 'sm', () => { if (confirm('Stop the test? It will not count.')) ctx.back(); }), el('span', 'grow small muted', `🎯 ${L.name} ${level} test · ${n + 1}/${qs.length}`), el('span', 'small', `✓ ${right}`));
      ctx.root.append(top);
      const bar = el('div', 'bar'); const f = el('div'); f.style.width = (n / qs.length * 100) + '%'; bar.append(f); ctx.root.append(bar);
      const card = el('div', 'panel test');
      const next = ok => { if (ok) right++; if (window.SND) SND.play(ok ? 'right' : 'wrong'); setTimeout(() => { n++; step(); }, ok ? 450 : 1300); };
      const choose = (opts, show, isRight) => opts.forEach(o => {
        const b = el('button', 'opt', show(o)); b.type = 'button'; if (isRight(o)) b.dataset.ok = '1';
        b.onclick = () => { if (card.dataset.done) return; card.dataset.done = '1'; const ok = isRight(o); b.classList.add(ok ? 'right' : 'wrong'); card.querySelector('.opt[data-ok="1"]').classList.add('right'); next(ok); };
        card.append(b);
      });
      if (q.k === 'meaning') { card.append(el('div', 'small muted', 'What does it mean?'), el('div', 'qw', q.it[0])); if (q.it[2]) card.append(el('div', 'tr', q.it[2])); choose(q.opts, o => o[1], o => o === q.it); }
      if (q.k === 'word') { card.append(el('div', 'small muted', `Which is it in ${L.name}?`), el('div', 'qw small-q', q.it[1])); choose(q.opts, o => o[0] + (o[2] ? `  (${o[2]})` : ''), o => o === q.it); }
      if (q.k === 'listen') { card.append(el('div', 'small muted', '🎧 Listen and pick the meaning'), ctx.btn('🔊 Play', '', () => ctx.speak(q.it[0]))); setTimeout(() => ctx.speak(q.it[0]), 200); choose(q.opts, o => o[1], o => o === q.it); }
      if (q.k === 'fill') { card.append(el('div', 'small muted', '📐 Grammar – choose the right word'), el('div', 'qw small-q', q.e.s), el('div', 'small muted', q.e.en)); choose(shuffle(q.e.o.map((o, i) => ({ o, i }))), x => x.o, x => x.i === q.e.a); }
      if (q.k === 'read') { card.append(el('div', 'small muted', '📖 Read and answer'), el('p', 'rtext small-r', q.text.text), el('div', 'rq', q.q.q)); choose(shuffle(q.q.o.map((o, i) => ({ o, i }))), x => x.o, x => x.i === q.q.a); }
      if (q.k === 'translate') {
        const t = q.t; card.append(el('div', 'small muted', `✍️ Write it in ${L.name}${L.translit ? ' (Latin letters are fine)' : ''}`), el('div', 'qw small-q', t.en));
        const i = el('input', 'tinput'); i.dataset.a = (t.tr || t.a)[0]; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Your answer'); card.append(i);
        const check = () => { if (card.dataset.done) return; card.dataset.done = '1'; const a = ctx.norm(i.value); const ok = (t.a || []).concat(t.tr || []).some(x => ctx.norm(x) === a || ctx.norm(ctx.stripTones(x)) === ctx.norm(ctx.stripTones(a))); i.classList.add(ok ? 'right' : 'wrong'); if (!ok) card.append(el('div', 'fb bad', '✗ ' + t.a[0])); next(ok); };
        i.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
        card.append(ctx.btn('Check', 'primary', check)); setTimeout(() => i.focus(), 50);
      }
      ctx.root.append(card);
    };
    const done = () => {
      const score = Math.round(right / qs.length * 100), passed = score >= PASS, id = `${lang}-test-${level}`;
      const r = Object.assign({ id, lang, level, kind: 'test', best: 0, passed: false, times: 0 }, ctx.store.get(id) || {});
      const firstPass = passed && !r.passed;
      r.best = Math.max(r.best, score); r.passed = r.passed || passed; r.times++; r.at = Date.now(); ctx.store.put(r);
      if (firstPass && HUB.activity) HUB.activity.add('langTest');
      if (window.SND) SND.play(passed ? 'level' : 'lose');
      const after = ctx.stageOf(), S = ctx.stages;
      ctx.root.textContent = '';
      const p = el('div', 'panel endp');
      p.append(el('div', 'big-t', passed ? '🏅' : '📚'), el('h2', '', `${score} % – ${passed ? 'PASSED!' : `not yet (${PASS} % needed)`}`));
      if (firstPass && after > before) { const g = el('div', 'grow-up'); g.append(el('span', 'pic', S[before][0]), el('span', '', ' → '), el('span', 'pic', S[after][0])); p.append(g, el('p', '', `Your ${L.name} learner grew from ${S[before][1]} to ${S[after][1]}! +50 XP`)); }
      const nextLv = L.levels[L.levels.findIndex(x => x.id === level) + 1];
      p.append(el('p', 'small muted', passed ? (nextLv ? `${nextLv.id} – ${nextLv.name} is now open.` : 'You finished the whole course!') : 'Repeat the lessons where you were unsure, then try again – every test is new.'));
      const row = el('div', 'row center'); row.append(ctx.btn('↻ Take it again', passed ? '' : 'primary', () => LGT.run(lang, level, ctx)), ctx.btn('Back to the levels', passed ? 'primary' : '', ctx.back));
      p.append(row); ctx.root.append(p);
    };
    step();
  };
})(window.LGT);
