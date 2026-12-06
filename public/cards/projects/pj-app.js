/*
 * ============================================================================
 *  pj-app.js – Project board (load last)
 * ============================================================================
 *  One synced record per project (projects/list.json):
 *    { id, name, icon, goal, scope: { in, out }, start, end, status: 'planning'|'active'|'done'|'paused',
 *      tasks: [{ id, title, col: 'todo'|'doing'|'done', owner, due, milestone }],
 *      milestones: [{ id, name, date, done }],
 *      risks: [{ id, text, prob 1-3, impact 1-3, response, owner }],
 *      people: [{ id, name, role }], raci: { '<taskId>|<personId>': 'R'|'A'|'C'|'I' } }
 *  Tabs: 📋 Overview (goal, scope in/out, dates, health) · 🗂 Tasks (board To do / Doing / Done –
 *  tap a task to move it) · 🏁 Milestones · ⚠️ Risks (probability × impact matrix) · 👥 RACI.
 *  Health (health()): 🟢 / 🟡 / 🔴 from overdue tasks and milestones, high risks without a response,
 *  and time used vs work done (like a simple SPI). Templates: blank, ServiceNow implementation,
 *  Azure migration, study project. XP: 'project' (+5) when a task moves to Done.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('projects');
  const store = HUB.records('projects', 'projects/list.json');
  const root = $('#prx');
  const COLS = [['todo', '📝 To do'], ['doing', '⚙️ Doing'], ['done', '✅ Done']];
  const TEMPLATES = {
    'ServiceNow implementation': { tasks: ['Collect requirements with stakeholders', 'Configure the instance (forms, lists, ACLs)', 'Build catalog items and flows', 'Migrate data with import sets', 'User acceptance test', 'Go-live and hypercare'], milestones: ['Requirements signed off', 'UAT done', 'Go-live'], risks: [['Unclear requirements', 3, 3], ['Data quality in the old system', 2, 3], ['Key users not available for UAT', 2, 2]] },
    'Azure migration': { tasks: ['Inventory servers and apps', 'Design landing zone (subscriptions, networking, identity)', 'Set up governance (policies, RBAC, budgets)', 'Migrate the first wave', 'Test and optimise costs', 'Decommission old servers'], milestones: ['Landing zone ready', 'Wave 1 migrated', 'Old datacenter closed'], risks: [['Hidden dependencies between apps', 3, 3], ['Costs higher than planned', 2, 2], ['Skills gap in the team', 2, 2]] },
    'Study project': { tasks: ['Choose the certification and book a date', 'Read the exam outline', 'Study module 1', 'Study module 2', 'Do 3 mock exams', 'Revise weak topics'], milestones: ['Halfway through the material', 'Mock exams above 80 %', 'Exam day'], risks: [['Too little time on weekdays', 2, 3], ['Losing motivation', 2, 2]] }
  };
  let openId = HUB.store.get('pjOpen', null), tab = 'overview';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const today = () => HUB.data.dayKey();
  const nice = k => k ? new Date(k + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' }) : '–';
  const save = p => store.put(p);
  const upd = (p, patch) => save(Object.assign({}, p, patch));

  function health(p) {
    const t = p.tasks || [], done = t.filter(x => x.col === 'done').length, late = t.filter(x => x.col !== 'done' && x.due && x.due < today()).length;
    const lateMs = (p.milestones || []).filter(m => !m.done && m.date && m.date < today()).length;
    const hot = (p.risks || []).filter(r => r.prob * r.impact >= 6 && !r.response).length;
    let spi = null;
    if (p.start && p.end && t.length) { const span = new Date(p.end) - new Date(p.start), used = Math.min(1, Math.max(0, (Date.now() - new Date(p.start)) / span)); spi = used > 0.05 ? (done / t.length) / used : null; }
    const issues = [];
    if (late) issues.push(`${late} task${late === 1 ? '' : 's'} overdue`);
    if (lateMs) issues.push(`${lateMs} milestone${lateMs === 1 ? '' : 's'} missed`);
    if (hot) issues.push(`${hot} high risk${hot === 1 ? '' : 's'} without a response`);
    if (spi !== null && spi < 0.8) issues.push(`behind schedule (SPI ≈ ${spi.toFixed(2)})`);
    const level = issues.length === 0 ? 0 : (lateMs || hot > 1 || (spi !== null && spi < 0.6)) ? 2 : 1;
    return { level, issues, pct: t.length ? Math.round(done / t.length * 100) : 0, spi };
  }
  const H = [['🟢', 'On track'], ['🟡', 'Needs attention'], ['🔴', 'At risk']];

  function draw() {
    root.textContent = '';
    const p = store.get(openId);
    if (p) return project(p);
    openId = null;
    const r = el('div', 'row'); r.append(btn('+ New project', 'primary', () => form(null))); root.append(r);
    const list = store.all().sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.end || '9').localeCompare(b.end || '9'));
    if (!list.length) { root.append(el('div', 'empty', '🧭 Plan a project with scope, milestones, tasks, risks and a RACI matrix – for work or for your own study plan.')); return; }
    list.forEach(x => {
      const h = health(x), c = el('button', 'pcard'); c.type = 'button'; c.onclick = () => { openId = x.id; HUB.store.set('pjOpen', x.id); tab = 'overview'; draw(); };
      const m = el('span', 'grow'); m.append(el('b', '', `${x.icon || '🧭'} ${x.name}`), el('span', 'small muted', `${x.status} · ${nice(x.start)} → ${nice(x.end)} · ${h.pct} % done`));
      const b = el('div', 'bar'); const f = el('div'); f.style.width = h.pct + '%'; b.append(f); m.append(b);
      c.append(m, el('span', 'hl', `${H[h.level][0]}`)); root.append(c);
    });
  }

  function project(p) {
    const top = el('div', 'row'); top.append(btn('‹ Projects', 'sm', () => { openId = null; HUB.store.set('pjOpen', null); draw(); }), el('b', 'grow ptitle', `${p.icon || '🧭'} ${p.name}`), btn('✎', 'sm', () => form(p), 'Edit project'));
    root.append(top);
    const tabs = el('div', 'chips');
    [['overview', '📋 Overview'], ['tasks', '🗂 Tasks'], ['milestones', '🏁 Milestones'], ['risks', '⚠️ Risks'], ['raci', '👥 RACI']].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tabs.append(c); });
    root.append(tabs);
    ({ overview, tasks, milestones, risks, raci })[tab](p);
  }

  function overview(p) {
    const h = health(p), pn = el('div', 'panel');
    pn.append(el('div', 'hbig', `${H[h.level][0]} ${H[h.level][1]}`));
    if (h.issues.length) pn.append(el('p', 'small', h.issues.join(' · ')));
    const st = el('div', 'stats');
    [[h.pct + ' %', 'tasks done'], [String((p.tasks || []).filter(t => t.col !== 'done').length), 'open tasks'], [String((p.milestones || []).filter(m => m.done).length) + '/' + (p.milestones || []).length, 'milestones'], [String((p.risks || []).length), 'risks'], [h.spi === null ? '–' : h.spi.toFixed(2), 'SPI (≈)']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    pn.append(st); root.append(pn);
    const g = el('div', 'panel');
    g.append(el('h2', '', '🎯 Goal'), el('p', '', p.goal || 'No goal written yet – ✎ to add one.'));
    const sc = el('div', 'scope'); const i1 = el('div'); i1.append(el('b', '', '✅ In scope'), el('p', 'small', (p.scope || {}).in || '–')); const o1 = el('div'); o1.append(el('b', '', '🚫 Out of scope'), el('p', 'small', (p.scope || {}).out || '–')); sc.append(i1, o1);
    g.append(sc, el('p', 'small muted', `📅 ${nice(p.start)} → ${nice(p.end)} · status: ${p.status}`));
    const next = (p.milestones || []).filter(m => !m.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[0];
    if (next) g.append(el('p', '', `🏁 Next milestone: ${next.name} (${nice(next.date)})`));
    root.append(g);
  }

  function tasks(p) {
    const add = el('div', 'row'); const i = el('input', 'grow'); i.placeholder = 'New task…'; i.maxLength = 120;
    const go = () => { if (!i.value.trim()) return; upd(p, { tasks: (p.tasks || []).concat({ id: uid(), title: i.value.trim(), col: 'todo', owner: '', due: '' }) }); };
    i.onkeydown = e => { if (e.key === 'Enter') go(); }; add.append(i, btn('+', 'primary', go, 'Add task')); root.append(add);
    const board = el('div', 'board');
    COLS.forEach(([k, t]) => {
      const col = el('div', 'col'); const ts = (p.tasks || []).filter(x => x.col === k);
      col.append(el('div', 'colh', `${t} (${ts.length})`));
      ts.forEach(x => {
        const c = el('div', 'task' + (x.due && x.due < today() && k !== 'done' ? ' late' : ''));
        c.append(el('div', 'tt', x.title), el('div', 'small muted', [x.owner ? '👤 ' + x.owner : '', x.due ? '📅 ' + nice(x.due) : ''].filter(Boolean).join(' · ')));
        const r = el('div', 'row tmove');
        COLS.filter(([c2]) => c2 !== k).forEach(([c2, n]) => r.append(btn(n.split(' ')[0], 'sm', () => { upd(p, { tasks: p.tasks.map(y => y.id === x.id ? Object.assign({}, y, { col: c2 }) : y) }); if (c2 === 'done') { HUB.activity.add('project'); if (window.SND) SND.play('right'); } }, 'Move to ' + n)));
        r.append(btn('✎', 'sm', () => taskForm(p, x), 'Edit task'));
        c.append(r); col.append(c);
      });
      board.append(col);
    });
    root.append(board);
  }
  function taskForm(p, x) {
    const d = $('#dlg'); d.textContent = ''; d.append(el('h2', '', 'Task'));
    const t = el('input'); t.value = x.title; t.maxLength = 120; const o = el('input'); o.value = x.owner || ''; o.placeholder = 'who'; o.maxLength = 40; const du = el('input'); du.type = 'date'; du.value = x.due || '';
    [['Task', t], ['Owner', o], ['Due', du]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); });
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { upd(p, { tasks: p.tasks.map(y => y.id === x.id ? Object.assign({}, y, { title: t.value.trim() || y.title, owner: o.value.trim(), due: du.value }) : y) }); d.close(); }), btn('🗑', 'danger', () => { upd(p, { tasks: p.tasks.filter(y => y.id !== x.id) }); d.close(); }, 'Delete'), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  function milestones(p) {
    const pn = el('div', 'panel');
    (p.milestones || []).slice().sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).forEach(m => {
      const r = el('div', 'ms' + (m.done ? ' done' : m.date && m.date < today() ? ' late' : ''));
      const c = el('input'); c.type = 'checkbox'; c.checked = !!m.done; c.onchange = () => upd(p, { milestones: p.milestones.map(y => y.id === m.id ? Object.assign({}, y, { done: c.checked }) : y) });
      r.append(c, el('span', 'grow', m.name), el('span', 'small muted', nice(m.date)), btn('🗑', 'sm ghost', () => upd(p, { milestones: p.milestones.filter(y => y.id !== m.id) }), 'Delete'));
      pn.append(r);
    });
    const add = el('div', 'row'); const n = el('input', 'grow'); n.placeholder = 'Milestone'; n.maxLength = 80; const dd = el('input'); dd.type = 'date';
    add.append(n, dd, btn('+', 'primary', () => { if (n.value.trim()) upd(p, { milestones: (p.milestones || []).concat({ id: uid(), name: n.value.trim(), date: dd.value, done: false }) }); }, 'Add milestone'));
    pn.append(add); root.append(pn);
  }

  function risks(p) {
    const grid = el('div', 'matrix'); grid.append(el('span', 'mx-l', 'Impact →'));
    for (let pr = 3; pr >= 1; pr--) for (let im = 1; im <= 3; im++) { const n = (p.risks || []).filter(r => r.prob === pr && r.impact === im).length, c = el('div', 'mx c' + (pr * im >= 6 ? 'h' : pr * im >= 3 ? 'm' : 'l'), n ? String(n) : ''); c.title = `probability ${pr} × impact ${im}`; grid.append(c); }
    const pn = el('div', 'panel'); pn.append(el('h2', '', 'Risk matrix (probability ↑ × impact →)'), grid);
    (p.risks || []).slice().sort((a, b) => b.prob * b.impact - a.prob * a.impact).forEach(r => {
      const row = el('div', 'risk'); const sc = r.prob * r.impact;
      row.append(el('span', 'rs ' + (sc >= 6 ? 'h' : sc >= 3 ? 'm' : 'l'), String(sc)), (() => { const t = el('div', 'grow'); t.append(el('b', '', r.text), el('div', 'small muted', r.response ? '🛡 ' + r.response : '⚠ no response yet')); return t; })(), btn('✎', 'sm', () => riskForm(p, r), 'Edit risk'));
      pn.append(row);
    });
    pn.append(btn('+ Risk', 'primary', () => riskForm(p, null)));
    root.append(pn);
  }
  function riskForm(p, r) {
    const x = r ? Object.assign({}, r) : { id: uid(), text: '', prob: 2, impact: 2, response: '', owner: '' };
    const d = $('#dlg'); d.textContent = ''; d.append(el('h2', '', 'Risk'));
    const t = el('input'); t.value = x.text; t.maxLength = 140; t.placeholder = 'What could go wrong?';
    const sel = (v) => { const s = el('select'); [[1, 'Low'], [2, 'Medium'], [3, 'High']].forEach(([k, n]) => s.append(new Option(n, k))); s.value = v; return s; };
    const pr = sel(x.prob), im = sel(x.impact);
    const rs = el('select'); ['', 'Avoid', 'Mitigate', 'Transfer', 'Accept', 'Escalate'].forEach(k => rs.append(new Option(k || '— strategy —', k)));
    const rt = el('input'); rt.value = x.response.replace(/^(Avoid|Mitigate|Transfer|Accept|Escalate): /, ''); rt.placeholder = 'What will you do?'; rt.maxLength = 160; rs.value = (x.response.match(/^(Avoid|Mitigate|Transfer|Accept|Escalate)/) || [''])[0];
    [['Risk', t], ['Probability', pr], ['Impact', im], ['Strategy', rs], ['Response', rt]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); });
    const row = el('div', 'row');
    row.append(btn('Save', 'primary', () => { if (!t.value.trim()) return; x.text = t.value.trim(); x.prob = +pr.value; x.impact = +im.value; x.response = rt.value.trim() ? (rs.value ? rs.value + ': ' : '') + rt.value.trim() : rs.value; upd(p, { risks: r ? p.risks.map(y => y.id === x.id ? x : y) : (p.risks || []).concat(x) }); d.close(); }));
    if (r) row.append(btn('🗑', 'danger', () => { upd(p, { risks: p.risks.filter(y => y.id !== r.id) }); d.close(); }, 'Delete'));
    row.append(btn('Cancel', '', () => d.close())); d.append(row); d.showModal();
  }

  function raci(p) {
    const pn = el('div', 'panel');
    pn.append(el('p', 'small muted', 'R = Responsible (does it) · A = Accountable (one per task, signs off) · C = Consulted · I = Informed. Tap a cell to cycle.'));
    const people = p.people || [], ts = p.tasks || [];
    const add = el('div', 'row'); const n = el('input', 'grow'); n.placeholder = 'Person or team'; n.maxLength = 40; const ro = el('input'); ro.placeholder = 'role (optional)'; ro.maxLength = 40;
    add.append(n, ro, btn('+ Person', 'sm', () => { if (n.value.trim()) upd(p, { people: people.concat({ id: uid(), name: n.value.trim(), role: ro.value.trim() }) }); }));
    pn.append(add);
    if (!people.length || !ts.length) { pn.append(el('p', 'muted', 'Add people here and tasks in 🗂 Tasks to fill the matrix.')); root.append(pn); return; }
    const tbl = el('div', 'raci'); tbl.style.gridTemplateColumns = `minmax(140px, 2fr) repeat(${people.length}, minmax(48px, 1fr))`;
    tbl.append(el('span', 'rh', 'Task'));
    people.forEach(pp => { const h = el('span', 'rh', pp.name); h.title = pp.role || ''; tbl.append(h); });
    const R = p.raci || {}, CY = ['', 'R', 'A', 'C', 'I'];
    ts.forEach(t => {
      const as = people.filter(pp => R[t.id + '|' + pp.id] === 'A').length;
      tbl.append(el('span', 'rt' + (as !== 1 ? ' warn' : ''), t.title + (as !== 1 ? ' ⚠' : '')));
      people.forEach(pp => { const k = t.id + '|' + pp.id, v = R[k] || ''; const c = btn(v, 'rc r' + v, () => { const nx = CY[(CY.indexOf(v) + 1) % CY.length]; const raci2 = Object.assign({}, R); if (nx) raci2[k] = nx; else delete raci2[k]; upd(p, { raci: raci2 }); }, `${t.title} – ${pp.name}: ${v || 'empty'}`); tbl.append(c); });
    });
    pn.append(tbl, el('p', 'small muted', '⚠ = a task needs exactly one A.'));
    root.append(pn);
  }

  function form(p) {
    const d = $('#dlg'); d.textContent = '';
    const x = p ? Object.assign({}, p) : { name: '', icon: '🧭', goal: '', scope: { in: '', out: '' }, start: today(), end: '', status: 'planning', tasks: [], milestones: [], risks: [], people: [], raci: {} };
    d.append(el('h2', '', p ? 'Edit project' : '🧭 New project'));
    const f = (l, n) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f('Project', el('input')); name.value = x.name; name.maxLength = 60;
    const goal = f('Goal (what does success look like?)', el('textarea')); goal.rows = 2; goal.value = x.goal; goal.maxLength = 400;
    const si = f('In scope', el('textarea')); si.rows = 2; si.value = (x.scope || {}).in || ''; si.maxLength = 400;
    const so = f('Out of scope', el('textarea')); so.rows = 2; so.value = (x.scope || {}).out || ''; so.maxLength = 400;
    const r1 = el('div', 'row'); const st = el('input'); st.type = 'date'; st.value = x.start; const en = el('input'); en.type = 'date'; en.value = x.end;
    const ss = el('select'); ['planning', 'active', 'paused', 'done'].forEach(k => ss.append(new Option(k, k))); ss.value = x.status;
    [['Start', st], ['End', en], ['Status', ss]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); r1.append(w); }); d.append(r1);
    let tpl = null;
    if (!p) { const ts = el('select'); ts.append(new Option('Blank project', '')); Object.keys(TEMPLATES).forEach(k => ts.append(new Option('Template: ' + k, k))); ts.onchange = () => { tpl = ts.value; if (tpl && !name.value) name.value = tpl; }; f('Start from', ts); }
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!name.value.trim()) return HUB.toast('Name the project');
      Object.assign(x, { name: name.value.trim(), goal: goal.value.trim(), scope: { in: si.value.trim(), out: so.value.trim() }, start: st.value, end: en.value, status: ss.value });
      if (tpl) { const T = TEMPLATES[tpl]; x.tasks = T.tasks.map(t => ({ id: uid(), title: t, col: 'todo', owner: '', due: '' })); x.milestones = T.milestones.map(m => ({ id: uid(), name: m, date: '', done: false })); x.risks = T.risks.map(([t, pr, im]) => ({ id: uid(), text: t, prob: pr, impact: im, response: '', owner: '' })); }
      const sv = save(x); openId = sv.id; HUB.store.set('pjOpen', sv.id); d.close(); draw();
    }), btn('Cancel', '', () => d.close()));
    if (p) r.append(btn('🗑', 'danger', () => { if (confirm(`Delete “${p.name}”?`)) { store.remove(p.id); openId = null; d.close(); } }, 'Delete project'));
    d.append(r); d.showModal(); name.focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
  window.PJ = { health };
})();
