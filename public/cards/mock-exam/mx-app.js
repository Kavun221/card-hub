/*
 * ============================================================================
 *  mx-app.js – Mock exam: a timed exam simulation, like the real certification
 * ============================================================================
 *  1. SETUP    pick one or more Quiz Trainer quizzes, the number of questions, the time
 *              limit and the pass mark. Only questions with a saved answer are used.
 *  2. EXAM     random questions, one per page, a countdown, ⚑ flag for later and a
 *              question map. NO answers are shown until you finish – like the real exam.
 *              When the time is up the exam is handed in automatically.
 *  3. RESULT   score, passed / failed, time used, score per category and a review of every
 *              question (your answer, the right answer, the explanation). One tap turns the
 *              wrong ones into Flashcards.
 *
 *  The running exam is saved on this device (localStorage hub:mockRun) with its END TIME,
 *  so closing the app or reloading continues where you were – the clock keeps running.
 *  Results are synced (mock-exam/results.json):
 *    { id, at, titles, quizIds, total, right, pct, passMark, passed, secs, limit, cats: { name: [right, total] } }
 *  (the questions themselves stay in Quiz Trainer – a result only keeps the numbers)
 *
 *  Screens: setup() · exam() · result(run) · review(run)
 *  Helpers: pickQuestions() · isRight(q, a) · tick() the clock
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('mock-exam');
  const store = HUB.records('mock', 'mock-exam/results.json');
  const root = $('#mx');
  const RUN = 'mockRun';
  const opts = Object.assign({ quizIds: [], count: 60, minutes: 90, passMark: 70, shuffle: true }, HUB.store.get('mockOpts', {}) || {});
  let run = HUB.store.get(RUN, null);
  let clock = null;

  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const scored = q => q.type === 'match' ? (q.pairs || []).length > 0 && q.pairs.every(p => p.answer) : q.type !== 'text' && (q.answer || []).length > 0 && (q.options || []).length > 1;
  const fmt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const save = () => HUB.store.set(RUN, run);

  /** right or wrong? multiple choice: exactly the right letters; matching: every pair right */
  function isRight(q, a) {
    if (!a) return false;
    if (q.type === 'match') return q.pairs.every((p, i) => (a[i] || '') === p.answer);
    const want = new Set(q.answer);
    return Array.isArray(a) && a.length === want.size && a.every(k => want.has(k));
  }

  /* ---------------------------------- setup ---------------------------------- */
  async function setup() {
    stopClock();
    root.textContent = '';
    const quizzes = await HUB.data.quizzes();
    if (!quizzes.length) {
      const e = el('div', 'empty'); e.append(el('div', 'big', '🎯'), el('p', '', 'Import a quiz in Quiz Trainer first – the mock exam takes its questions from there.'));
      const a = el('a', 'btn primary', 'Open Quiz Trainer'); a.href = '../quiz-trainer/'; e.append(a); root.append(e); return;
    }
    const p = el('div', 'panel');
    p.append(el('h2', '', 'New mock exam'), el('p', 'muted small', 'Questions are picked at random. You see no answers until you hand in – just like the real exam.'));
    const picks = el('div', 'picks');
    if (!opts.quizIds.some(id => quizzes.some(q => q.id === id))) opts.quizIds = [quizzes[0].id];
    quizzes.forEach(q => {
      const l = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.value = q.id; c.checked = opts.quizIds.includes(q.id);
      l.append(c, el('span', '', `${q.title} `), el('span', 'muted small', `(${q.count || '?'} questions)`)); picks.append(l);
    });
    p.append(picks);
    const grid = el('div', 'mx-set');
    const num = (label, v, min, max, hint) => { const w = el('label', 'fld'); const i = el('input'); i.type = 'number'; i.min = min; i.max = max; i.value = v; w.append(el('span', '', label), i); if (hint) w.append(el('span', 'small', hint)); grid.append(w); return i; };
    const count = num('Questions', opts.count, 1, 500, 'ServiceNow exams: usually 60');
    const minutes = num('Time limit (minutes)', opts.minutes, 1, 600, 'usually 90');
    const pass = num('Pass mark (%)', opts.passMark, 1, 100, 'often about 70 %');
    p.append(grid);
    const sh = el('label', 'tgl'); const shc = el('input'); shc.type = 'checkbox'; shc.checked = opts.shuffle; sh.append(shc, el('span', '', 'Shuffle the answers too')); p.append(sh);
    p.append(btn('▶ Start mock exam', 'primary big', async () => {
      const ids = [...picks.querySelectorAll('input:checked')].map(i => i.value);
      if (!ids.length) { HUB.toast('Pick at least one quiz'); return; }
      Object.assign(opts, { quizIds: ids, count: HUB.clamp(Number(count.value) || 60, 1, 500), minutes: HUB.clamp(Number(minutes.value) || 90, 1, 600), passMark: HUB.clamp(Number(pass.value) || 70, 1, 100), shuffle: shc.checked });
      HUB.store.set('mockOpts', opts);
      await start(ids);
    }));
    root.append(p);
    pastResults();
  }

  async function start(ids) {
    const full = (await Promise.all(ids.map(id => HUB.data.quiz(id)))).filter(Boolean);
    let pool = [];
    full.forEach(quiz => quiz.questions.filter(scored).forEach(q => pool.push(Object.assign({}, q, { quiz: quiz.id, qid: q.id }))));
    // the same question in two quizzes (copies) only once
    const seen = new Set(); pool = pool.filter(q => { const k = q.question.trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    if (!pool.length) { HUB.toast('These quizzes have no questions with saved answers'); return; }
    const qs = shuffle(pool).slice(0, opts.count).map(q => {
      const c = { quiz: q.quiz, qid: q.qid, type: q.type, category: q.category || '', question: q.question, explanation: q.explanation || '', images: q.images || [] };
      if (q.type === 'match') { c.pairs = q.pairs; c.terms = shuffle(q.terms && q.terms.length ? q.terms : [...new Set(q.pairs.map(p => p.answer))]); }
      else { c.options = opts.shuffle ? shuffle(q.options) : q.options; c.answer = q.answer; }
      return c;
    });
    run = { started: Date.now(), endsAt: Date.now() + opts.minutes * 60000, limit: opts.minutes * 60, passMark: opts.passMark, quizIds: ids, titles: full.map(q => q.title), qs, answers: {}, flags: {}, at: 0 };
    if (pool.length < opts.count) HUB.toast(`Only ${pool.length} questions available – using all of them`);
    save(); exam();
  }

  function pastResults() {
    const list = store.all().sort((a, b) => b.at - a.at);
    if (!list.length) return;
    const p = el('div', 'panel'); p.append(el('h2', '', 'Your mock exams'));
    const best = Math.max(...list.map(r => r.pct)), passed = list.filter(r => r.passed).length;
    const st = el('div', 'stats');
    [[list.length, 'taken'], [passed, 'passed'], [Math.round(best) + ' %', 'best score'], [Math.round(list[0].pct) + ' %', 'last score']].forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', String(v)), el('span', '', k)); st.append(s); });
    p.append(st);
    // small trend: the last 12 scores as bars, with the pass mark as a line
    const last = list.slice(0, 12).reverse();
    const tr = el('div', 'mx-trend'); tr.setAttribute('aria-label', 'Last scores');
    last.forEach(r => { const b = el('div', 'tb' + (r.passed ? ' ok' : '')); b.style.height = Math.max(4, r.pct) + '%'; b.title = `${new Date(r.at).toLocaleDateString()} · ${Math.round(r.pct)} %`; tr.append(b); });
    const line = el('div', 'tline'); line.style.bottom = (last[last.length - 1].passMark || 70) + '%'; tr.append(line);
    p.append(tr);
    list.slice(0, 10).forEach(r => {
      const row = el('div', 'mx-hrow');
      row.append(el('span', 'badge ' + (r.passed ? 'ok' : 'bad'), r.passed ? 'PASS' : 'FAIL'), el('span', 'grow', `${(r.titles || []).join(' + ')}`), el('span', 'muted small', `${r.right}/${r.total} · ${Math.round(r.pct)} % · ${fmt(r.secs)} · ${new Date(r.at).toLocaleDateString()}`));
      const x = el('button', 'link', '✕'); x.type = 'button'; x.title = 'Delete'; x.onclick = () => { if (confirm('Delete this result?')) { store.remove(r.id); setup(); } };
      row.append(x); p.append(row);
    });
    root.append(p);
  }

  /* ---------------------------------- exam ----------------------------------- */
  function stopClock() { clearInterval(clock); clock = null; }
  function tick() {
    if (!run) return stopClock();
    const left = (run.endsAt - Date.now()) / 1000;
    const t = $('#mxClock'); if (t) { t.textContent = fmt(left); t.classList.toggle('low', left < 300); }
    if (left <= 0) { stopClock(); HUB.toast('⏰ Time is up – your exam was handed in'); finish(); }
  }

  function exam() {
    root.textContent = '';
    const q = run.qs[run.at];
    const top = el('div', 'mx-top');
    const ans = Object.keys(run.answers).filter(k => answered(run.qs[k], run.answers[k])).length;
    top.append(el('span', 'mx-clock', ''), el('span', 'muted', `Question ${run.at + 1} of ${run.qs.length} · ${ans} answered`));
    top.firstChild.id = 'mxClock';
    root.append(top);
    const bar = el('div', 'bar'); const f = el('div'); f.style.width = ((run.at + 1) / run.qs.length * 100) + '%'; bar.append(f); root.append(bar);

    const card = el('div', 'panel mx-q');
    const head = el('div', 'row'); head.append(el('span', 'tag', q.category || 'Question'));
    const flag = btn(run.flags[run.at] ? '⚑ Flagged' : '⚐ Flag for review', 'sm' + (run.flags[run.at] ? ' flagged' : ''), () => { run.flags[run.at] = !run.flags[run.at]; save(); exam(); });
    head.append(el('span', 'grow'), flag); card.append(head);
    String(q.question).split(/\n{2,}/).forEach(t => card.append(el('p', 'qtext', t)));
    (q.images || []).filter(im => im.where !== 'explanation' && im.where !== 'e').forEach(im => { const i = el('img', 'qimg'); i.src = im.src; i.alt = ''; card.append(i); });
    const a = run.answers[run.at];
    if (q.type === 'match') {
      card.append(el('p', 'muted small', 'Match each item to the right answer.'));
      q.pairs.forEach((p, i) => {
        const row = el('label', 'mrow'); const s = el('select'); s.append(new Option('— choose —', ''));
        q.terms.forEach(t => s.append(new Option(t, t)));
        s.value = (a && a[i]) || '';
        s.onchange = () => { run.answers[run.at] = Object.assign({}, run.answers[run.at], { [i]: s.value }); save(); };
        row.append(el('span', 'grow', p.text), s); card.append(row);
      });
    } else {
      const need = q.answer.length;
      if (need > 1) card.append(el('p', 'muted small', `Choose ${need}.`));
      q.options.forEach(o => {
        const l = el('label', 'opt'); const i = el('input'); i.type = need > 1 ? 'checkbox' : 'radio'; i.name = 'o'; i.value = o.key;
        i.checked = !!(a && a.includes(o.key));
        i.onchange = () => {
          const picked = [...card.querySelectorAll('.opt input:checked')].map(x => x.value);
          run.answers[run.at] = picked; save();
        };
        l.append(i, el('span', '', o.text)); card.append(l);
      });
    }
    root.append(card);

    const nav = el('div', 'row mx-nav');
    nav.append(btn('‹ Back', '', () => go(run.at - 1)), el('span', 'grow'));
    if (run.at < run.qs.length - 1) nav.append(btn('Next ›', 'primary', () => go(run.at + 1)));
    else nav.append(btn('Hand in ✓', 'primary', confirmFinish));
    root.append(nav);

    // question map: tap a number to jump; answered = filled, flagged = ⚑
    const map = el('div', 'panel'); const mh = el('div', 'row'); mh.append(el('h2', 'grow', 'Questions'), btn('Hand in ✓', 'sm', confirmFinish)); map.append(mh);
    const grid = el('div', 'mx-map');
    run.qs.forEach((x, i) => {
      const b = el('button', 'mq' + (answered(x, run.answers[i]) ? ' done' : '') + (run.flags[i] ? ' fl' : '') + (i === run.at ? ' cur' : ''), String(i + 1));
      b.type = 'button'; b.onclick = () => go(i); b.setAttribute('aria-label', `Question ${i + 1}${answered(x, run.answers[i]) ? ', answered' : ''}${run.flags[i] ? ', flagged' : ''}`);
      grid.append(b);
    });
    map.append(grid); root.append(map);
    if (!clock) clock = setInterval(tick, 500);
    tick();
  }
  const answered = (q, a) => q && (q.type === 'match' ? !!a && Object.values(a).some(Boolean) : !!a && a.length > 0);
  function go(i) { run.at = HUB.clamp(i, 0, run.qs.length - 1); save(); exam(); window.scrollTo(0, 0); }
  function confirmFinish() {
    const open = run.qs.filter((q, i) => !answered(q, run.answers[i])).length, fl = Object.values(run.flags).filter(Boolean).length;
    if (confirm(`Hand in the exam?${open ? `\n${open} question${open === 1 ? ' is' : 's are'} not answered.` : ''}${fl ? `\n${fl} flagged for review.` : ''}`)) finish();
  }

  function finish() {
    stopClock();
    const cats = {};
    let right = 0;
    run.qs.forEach((q, i) => {
      const ok = isRight(q, run.answers[i]); if (ok) right++; else if (window.MK) MK.add(q.quiz, q.qid, 'mock');   // → Mistake notebook
      const c = q.category || 'Other'; cats[c] = cats[c] || [0, 0]; cats[c][1]++; if (ok) cats[c][0]++;
    });
    const total = run.qs.length, pct = total ? right / total * 100 : 0;
    const secs = Math.min(run.limit, (Date.now() - run.started) / 1000);
    const rec = store.put({ at: Date.now(), titles: run.titles, quizIds: run.quizIds, total, right, pct: Math.round(pct * 10) / 10, passMark: run.passMark, passed: pct >= run.passMark, secs: Math.round(secs), limit: run.limit, cats });
    const done = Object.assign({}, run, { result: rec });
    run = null; HUB.store.set(RUN, null);
    HUB.store.set('mockLast', done);                       // kept on this device for the review
    result(done);
  }

  /* --------------------------------- result ---------------------------------- */
  function result(d) {
    root.textContent = '';
    const r = d.result;
    const hero = el('div', 'panel mx-hero ' + (r.passed ? 'ok' : 'bad'));
    hero.append(el('div', 'mx-big', Math.round(r.pct) + ' %'), el('div', 'mx-verdict', r.passed ? '🎉 Passed' : 'Not passed yet'),
      el('div', 'muted', `${r.right} of ${r.total} right · pass mark ${r.passMark} % · time ${fmt(r.secs)} of ${fmt(r.limit)}`));
    root.append(hero);
    const cp = el('div', 'panel'); cp.append(el('h2', '', 'Score per category'));
    Object.entries(r.cats).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).forEach(([name, [ok, n]]) => {
      const row = el('div', 'catrow'); const pc = ok / n * 100;
      const b = el('div', 'bar grow'); const f = el('div'); f.style.width = pc + '%'; if (pc < r.passMark) f.classList.add('weak'); b.append(f);
      row.append(el('span', 'cname', name), b, el('span', 'small muted', `${ok}/${n} · ${Math.round(pc)} %`)); cp.append(row);
    });
    cp.append(el('p', 'muted small', 'Categories at the top are your weakest – study those first.'));
    root.append(cp);
    const wrong = d.qs.map((q, i) => ({ q, i })).filter(x => !isRight(x.q, d.answers[x.i]));
    const act = el('div', 'row');
    if (wrong.length && window.FL) act.append(btn(`🗂️ Add ${wrong.length} wrong to Flashcards`, 'primary', async () => {
      const byQuiz = {}; wrong.forEach(({ q }) => { (byQuiz[q.quiz] = byQuiz[q.quiz] || []).push(q.qid); });
      let added = 0;
      for (const [qz, ids] of Object.entries(byQuiz)) { const quiz = await HUB.data.quiz(qz); if (quiz) added += FL.importQuiz(quiz, ids, 'Mock exam mistakes'); }
      HUB.toast(added ? `${added} flashcard${added === 1 ? '' : 's'} added (deck “Mock exam mistakes”)` : 'They are already in Flashcards');
    }));
    act.append(btn('New mock exam', '', setup));
    root.append(act);
    review(d);
  }

  function review(d) {
    const p = el('div', 'panel'); p.append(el('h2', '', 'Review'));
    const only = el('label', 'tgl'); const oc = el('input'); oc.type = 'checkbox'; oc.checked = true; only.append(oc, el('span', '', 'Only wrong answers')); p.append(only);
    const list = el('div'); p.append(list);
    const draw = () => {
      list.textContent = '';
      d.qs.forEach((q, i) => {
        const ok = isRight(q, d.answers[i]); if (ok && oc.checked) return;
        const box = el('div', 'rv ' + (ok ? 'ok' : 'bad'));
        box.append(el('div', 'rv-h', `${ok ? '✓' : '✗'} ${i + 1}. ${q.question.split('\n')[0]}`));
        const a = d.answers[i];
        if (q.type === 'match') q.pairs.forEach((pr, k) => box.append(el('div', 'small', `${pr.text} → ${pr.answer}${a && a[k] !== pr.answer ? `   (you: ${a[k] || '—'})` : ''}`)));
        else q.options.forEach(o => {
          const right = q.answer.includes(o.key), mine = a && a.includes(o.key);
          if (right || mine) box.append(el('div', 'small ' + (right ? 'good' : 'wrong'), `${right ? '✓' : '✗'} ${o.text}${mine ? '  ← your answer' : ''}`));
        });
        if (!a || (Array.isArray(a) && !a.length)) box.append(el('div', 'small muted', 'Not answered'));
        if (q.explanation) box.append(el('div', 'small muted expl', '💡 ' + q.explanation));
        list.append(box);
      });
      if (!list.childNodes.length) list.append(el('p', 'muted', 'All answers right – well done! 🎉'));
    };
    oc.onchange = draw; draw();
    root.append(p);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!run && !$('#mxClock') && !document.querySelector('.mx-hero')) setup(); });
  if (run && run.qs && run.qs.length) { if (Date.now() >= run.endsAt) finish(); else exam(); } else setup();
  store.syncNow();
  // expose a little for tests
  window.MX = { isRight, finish: () => run && finish(), state: () => run };
})();
