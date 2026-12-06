/*
 * ============================================================================
 *  ex-app.js – Exam Planner: countdown, study plan and readiness (load last)
 * ============================================================================
 *  An exam (synced: exams/exams.json):
 *    { id, name, date 'YYYY-MM-DD', quizIds: [], cats: [Study Timer category ids], board: checklist board id,
 *      targetHours, targetScore (%), notes, plan: [{ id, text, date, done }], result: { passed, score } | null }
 *
 *  readiness(exam) – the average of the parts you linked (each 0–100 %):
 *    ⏱ Study hours   time in the linked Study Timer categories ÷ target hours
 *    🧠 Quiz score    average of your last 3 attempts per linked quiz ÷ target score
 *    ✅ Tasks          finished cards on the linked Checklists board ÷ all its cards
 *    🗓 Plan           ticked milestones ÷ all milestones
 *  The numbers come from the other cards on this device (assets/hub-data.js, read only).
 *
 *  Screens: list() all exams · detail(exam) countdown, readiness, plan, result · edit(exam) the form
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('exams');
  const store = HUB.records('exams', 'exams/exams.json');
  const root = $('#ex');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const DAY = 86400000;
  let view = { name: 'list' }, tok = 0;      // tok: only the newest draw may put its result on screen
  const daysLeft = e => Math.ceil((new Date(e.date + 'T09:00') - Date.now()) / DAY);
  const fmtDate = d => new Date(d + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const countdown = e => { const n = daysLeft(e); return n > 1 ? `in ${n} days` : n === 1 ? 'tomorrow' : n === 0 ? 'today!' : `${-n} days ago`; };

  async function readiness(e) {
    const parts = [];
    if (e.cats && e.cats.length && e.targetHours) {
      const h = HUB.data.studySecs(0, Date.now(), e.cats) / 3600;
      parts.push({ key: 'hours', icon: '⏱', name: 'Study hours', pct: Math.min(100, (h / e.targetHours) * 100), text: `${h.toFixed(1)} of ${e.targetHours} h` });
    }
    if (e.quizIds && e.quizIds.length) {
      const scores = [];
      for (const id of e.quizIds) { const a = (await HUB.data.attempts(id)).filter(x => Number.isFinite(x.pct)).slice(-3); if (a.length) scores.push(a.reduce((s, x) => s + x.pct, 0) / a.length); }
      const target = e.targetScore || 80;
      const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      parts.push({ key: 'quiz', icon: '🧠', name: 'Quiz score', pct: Math.min(100, (avg / target) * 100), text: scores.length ? `${Math.round(avg)} % (goal ${target} %)` : 'no attempts yet' });
    }
    if (e.board) {
      const cl = HUB.data.checklists(); const lists = new Set(cl.filter(r => r.type === 'list' && r.board === e.board).map(r => r.id));
      const cards = cl.filter(r => r.type === 'card' && lists.has(r.list));
      if (cards.length) { const done = cards.filter(c => c.done).length; parts.push({ key: 'tasks', icon: '✅', name: 'Tasks', pct: (done / cards.length) * 100, text: `${done} of ${cards.length} cards done` }); }
    }
    // Mock exam: the average of your last 3 mock exams that used one of this exam's quizzes, vs the goal score
    const mocks = (HUB.store.get('rec:mock', []) || []).filter(m => !m.deleted && (m.quizIds || []).some(id => (e.quizIds || []).includes(id))).sort((a, b) => b.at - a.at).slice(0, 3);
    if (mocks.length) { const avg = mocks.reduce((s, m) => s + m.pct, 0) / mocks.length, target = e.targetScore || 80; parts.push({ key: 'mock', icon: '🎯', name: 'Mock exams', pct: Math.min(100, (avg / target) * 100), text: `${Math.round(avg)} % average of last ${mocks.length}` }); }
    if (e.plan && e.plan.length) { const d = e.plan.filter(p => p.done).length; parts.push({ key: 'plan', icon: '🗓', name: 'Plan', pct: (d / e.plan.length) * 100, text: `${d} of ${e.plan.length} milestones` }); }
    const total = parts.length ? parts.reduce((a, p) => a + p.pct, 0) / parts.length : null;
    return { total, parts };
  }
  const ringEl = (pct, size = 76) => {
    const r = 30, c = 2 * Math.PI * r, v = pct === null ? 0 : pct;
    const w = el('div', 'ring'); w.style.width = w.style.height = size + 'px';
    w.innerHTML = `<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="${r}" class="rt"/><circle cx="38" cy="38" r="${r}" class="ra" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}"/></svg>`;
    w.append(el('b', '', pct === null ? '–' : Math.round(pct) + '%'));
    w.style.setProperty('--rc', v >= 80 ? 'var(--hub-good)' : v >= 50 ? '#e2b203' : 'var(--hub-bad)');
    return w;
  };

  async function list() {
    view = { name: 'list' }; const my = ++tok;
    const out = document.createDocumentFragment();
    out.append(btn('+ New exam', 'primary', () => edit(null)));
    const exams = store.all().sort((a, b) => (daysLeft(a) < 0) - (daysLeft(b) < 0) || (daysLeft(a) < 0 ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
    if (!exams.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '🎓'), el('p', '', 'Add your next certification exam – the planner counts down and shows how ready you are.')); out.append(e); }
    for (const e of exams) {
      const r = await readiness(e);
      const card = el('button', 'panel exam' + (daysLeft(e) < 0 ? ' past' : '')); card.type = 'button';
      const info = el('div', 'grow'); info.append(el('h2', '', e.name), el('div', 'muted', `${fmtDate(e.date)} · ${countdown(e)}`));
      if (e.result) info.append(el('div', 'res ' + (e.result.passed ? 'ok' : 'no'), e.result.passed ? `✓ Passed${e.result.score ? ' · ' + e.result.score + ' %' : ''}` : '✗ Not passed this time'));
      else if (daysLeft(e) >= 0) info.append(el('div', 'small muted', r.parts.map(p => `${p.icon} ${Math.round(p.pct)}%`).join('  ') || 'Link quizzes, study categories or a board to see readiness'));
      card.append(info, daysLeft(e) >= 0 && !e.result ? ringEl(r.total) : el('span'));
      card.onclick = () => detail(e.id);
      out.append(card);
    }
    if (my !== tok) return;                      // a newer draw started meanwhile
    root.textContent = ''; root.append(out);
  }

  async function detail(id) {
    const e = store.get(id); if (!e) return list();
    view = { name: 'detail', id }; const my = ++tok;
    const r = await readiness(e), n = daysLeft(e);
    if (my !== tok) return;                      // a newer draw started meanwhile
    root.textContent = '';
    const head = el('div', 'row'); head.append(btn('‹ Exams', 'sm', list), el('span', 'grow'), btn('✎ Edit', 'sm', () => edit(e)));
    root.append(head);
    const hero = el('div', 'panel hero');
    const left = el('div', 'grow'); left.append(el('h2', '', e.name), el('div', 'big-count', n >= 0 ? String(n) : '✓'), el('div', 'muted', n >= 0 ? `day${n === 1 ? '' : 's'} left · ${fmtDate(e.date)}` : `was on ${fmtDate(e.date)}`));
    hero.append(left, ringEl(r.total, 110)); root.append(hero);
    // readiness parts
    const p = el('div', 'panel'); p.append(el('h2', '', 'Readiness'));
    if (!r.parts.length) p.append(el('p', 'muted', 'Nothing linked yet – press ✎ Edit and link the quizzes, Study Timer categories and checklist board for this exam, or add milestones below.'));
    r.parts.forEach(x => { const row = el('div', 'part'); row.append(el('span', 'pn', `${x.icon} ${x.name}`), el('span', 'pt muted small', x.text)); const b = el('div', 'bar'); const f = el('div'); f.style.width = x.pct + '%'; b.append(f); row.append(b); p.append(row); });
    const hp = r.parts.find(x => x.key === 'hours');
    if (hp && n > 0 && e.targetHours) { const doneH = HUB.data.studySecs(0, Date.now(), e.cats) / 3600; const need = Math.max(0, e.targetHours - doneH); if (need > 0) p.append(el('p', 'tipline', `To reach ${e.targetHours} h: about ${Math.ceil((need / n) * 60)} min of study per day.`)); }
    root.append(p);
    // plan
    const pl = el('div', 'panel'); pl.append(el('h2', '', '🗓 Study plan'));
    (e.plan || []).slice().sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).forEach(m => {
      const row = el('label', 'mrow' + (m.done ? ' done' : ''));
      const c = el('input'); c.type = 'checkbox'; c.checked = !!m.done; c.onchange = () => { m.done = c.checked; store.put(e); detail(id); };
      const late = !m.done && m.date && m.date < HUB.data.dayKey();
      row.append(c, el('span', 'grow', m.text), el('span', 'small ' + (late ? 'late' : 'muted'), m.date ? new Date(m.date + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' }) : ''));
      const x = el('button', 'link', '✕'); x.type = 'button'; x.title = 'Remove'; x.onclick = ev => { ev.preventDefault(); e.plan = e.plan.filter(q => q.id !== m.id); store.put(e); detail(id); };
      row.append(x); pl.append(row);
    });
    const add = el('div', 'row'); const t = el('input', 'grow'); t.placeholder = 'Milestone, e.g. “All CIS-SV practice quizzes ≥ 80 %”'; const d = el('input'); d.type = 'date';
    const ok = btn('Add', 'primary', () => { if (!t.value.trim()) return; e.plan = (e.plan || []).concat({ id: HUB.newId(), text: t.value.trim().slice(0, 200), date: d.value, done: false }); store.put(e); detail(id); });
    t.onkeydown = ev => { if (ev.key === 'Enter') ok.click(); };
    add.append(t, d, ok); pl.append(add); root.append(pl);
    if (e.notes) { const nt = el('div', 'panel'); nt.append(el('h2', '', 'Notes'), el('p', 'pre', e.notes)); root.append(nt); }
    // result after the exam
    if (n <= 0) {
      const rs = el('div', 'panel'); rs.append(el('h2', '', 'Result'));
      const row = el('div', 'row');
      row.append(btn('✓ Passed', e.result && e.result.passed ? 'primary' : '', () => { const sc = prompt('Your score in % (optional)', e.result && e.result.score || ''); e.result = { passed: true, score: sc ? Number(sc) || null : null }; store.put(e); detail(id); HUB.toast('Congratulations! 🎉'); }),
        btn('✗ Not passed', e.result && !e.result.passed ? 'primary' : '', () => { e.result = { passed: false }; store.put(e); detail(id); }));
      rs.append(row); root.append(rs);
    }
  }

  async function edit(e) {
    const d = $('#dlg'); d.textContent = '';
    const x = e ? JSON.parse(JSON.stringify(e)) : { name: '', date: HUB.data.dayKey(Date.now() + 30 * DAY), quizIds: [], cats: [], board: '', targetHours: 40, targetScore: 80, notes: '', plan: [], result: null };
    d.append(el('h2', '', e ? 'Edit exam' : 'New exam'));
    const f = (label, input) => { const l = el('label', 'fld'); l.append(el('span', '', label), input); d.append(l); return input; };
    const name = f('Exam', el('input')); name.value = x.name; name.placeholder = 'e.g. CIS-SV ServiceNow'; name.maxLength = 100;
    const date = f('Date', el('input')); date.type = 'date'; date.value = x.date;
    const two = el('div', 'two'); d.append(two);
    const th = el('input'); th.type = 'number'; th.min = 0; th.max = 1000; th.value = x.targetHours;
    const ts = el('input'); ts.type = 'number'; ts.min = 1; ts.max = 100; ts.value = x.targetScore;
    [['Target study hours', th], ['Target quiz score %', ts]].forEach(([l, i]) => { const w = el('label', 'fld'); w.append(el('span', '', l), i); two.append(w); });
    // quizzes
    d.append(el('div', 'fld', 'Quizzes for this exam (Quiz Trainer)'));
    const qbox = el('div', 'picks'); const quizzes = await HUB.data.quizzes();
    if (!quizzes.length) qbox.append(el('span', 'muted small', 'No quizzes on this device yet.'));
    quizzes.forEach(q => { const l = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.value = q.id; c.checked = x.quizIds.includes(q.id); l.append(c, el('span', '', q.title)); qbox.append(l); });
    d.append(qbox);
    // study categories
    d.append(el('div', 'fld', 'Study Timer categories that count for this exam'));
    const cbox = el('div', 'picks'); const cats = (HUB.data.timer().categories || []).filter(c => !c.deleted);
    if (!cats.length) cbox.append(el('span', 'muted small', 'Open Study Timer once to see your categories here.'));
    cats.forEach(c => { const l = el('label', 'tgl'); const i = el('input'); i.type = 'checkbox'; i.value = c.id; i.checked = x.cats.includes(c.id); l.append(i, el('span', '', c.name)); cbox.append(l); });
    d.append(cbox);
    // checklist board
    const board = el('select'); board.append(new Option('— none —', ''));
    HUB.data.checklists().filter(r => r.type === 'board').forEach(b => board.append(new Option(b.title, b.id))); board.value = x.board || '';
    f('Checklists board with the tasks for this exam', board);
    const notes = f('Notes', el('textarea')); notes.rows = 3; notes.value = x.notes || ''; notes.maxLength = 3000;
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!name.value.trim() || !date.value) { HUB.toast('Name and date please'); return; }
      Object.assign(x, { name: name.value.trim(), date: date.value, targetHours: Math.max(0, Number(th.value) || 0), targetScore: HUB.clamp(Number(ts.value) || 80, 1, 100),
        quizIds: [...qbox.querySelectorAll('input:checked')].map(i => i.value), cats: [...cbox.querySelectorAll('input:checked')].map(i => i.value), board: board.value, notes: notes.value });
      const saved = store.put(x); d.close(); detail(saved.id);
    }), btn('Cancel', '', () => d.close()));
    if (e) r.append(btn('🗑 Delete', 'danger', () => { if (confirm(`Delete “${e.name}”?`)) { store.remove(e.id); d.close(); list(); } }));
    d.append(r); d.showModal();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if ($('#dlg').open) return; if (view.name === 'list') list(); else if (view.name === 'detail') detail(view.id); });
  list();
  store.syncNow();
  if (window.RM) store.onChange(() => RM.soon());   // exam dates feed the exam-countdown reminders
})();
