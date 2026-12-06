/*
 * ce-app.js – Certifications (load last)
 *   One synced record per certification (certs/list.json):
 *     { id, name, provider, code, status: 'planned'|'studying'|'scheduled'|'passed'|'expired',
 *       exam (date), passed (date), expires (date), score, credential, url, notes }
 *   Any provider: ServiceNow, Microsoft (Azure), PMI, AXELOS, Scrum.org, AWS …
 *   Shows: counts, renewals coming up (90 days), the list grouped by status, a timeline.
 *   "📅 Plan in Exam Planner" creates an exam with the same name and date.
 *   Expiry reminders: the Reminders card adds one-time reminders 60, 30 and 7 days before.
 *   Passing a certification gives 200 XP (Achievements).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('certs');
  const store = HUB.records('certs', 'certs/list.json');
  const exams = HUB.records('exams', 'exams/exams.json');
  const root = $('#ce');
  const ST = { planned: ['🗒️', 'Planned'], studying: ['📚', 'Studying'], scheduled: ['📅', 'Exam booked'], passed: ['🏅', 'Passed'], expired: ['⌛', 'Expired'] };
  const PROVIDERS = ['ServiceNow', 'Microsoft (Azure)', 'PMI', 'AXELOS (PRINCE2 / ITIL)', 'Scrum.org', 'Scrum Alliance', 'AWS', 'Google Cloud', 'CompTIA', 'ISACA', '(ISC)²', 'Cisco', 'Salesforce'];
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const daysTo = d => Math.ceil((new Date(d + 'T12:00') - Date.now()) / 86400000);
  const nice = d => d ? new Date(d + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  function draw() {
    root.textContent = '';
    const all = store.all();
    // an expiry date in the past turns "passed" into "expired" (shown, not saved)
    const status = c => c.status === 'passed' && c.expires && daysTo(c.expires) < 0 ? 'expired' : c.status;
    const st = el('div', 'stats');
    [['🏅', all.filter(c => status(c) === 'passed').length, 'passed'], ['📚', all.filter(c => ['studying', 'scheduled'].includes(status(c))).length, 'in progress'], ['🗒️', all.filter(c => status(c) === 'planned').length, 'planned'], ['⌛', all.filter(c => c.expires && daysTo(c.expires) >= 0 && daysTo(c.expires) <= 90).length, 'renew within 90 days']]
      .forEach(([i, v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', `${i} ${v}`), el('span', '', k)); st.append(s); });
    root.append(st);
    root.append(btn('+ Certification', 'primary', () => edit(null)));
    const soon = all.filter(c => c.expires && daysTo(c.expires) >= 0 && daysTo(c.expires) <= 90).sort((a, b) => a.expires.localeCompare(b.expires));
    if (soon.length) { const w = el('div', 'panel warn'); w.append(el('h2', '', '⏳ Renew soon')); soon.forEach(c => w.append(el('div', '', `${c.name} – expires ${nice(c.expires)} (${daysTo(c.expires)} days)`))); root.append(w); }
    if (!all.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '🏅'), el('p', '', 'Keep track of every certification – ServiceNow, Azure, project management, anything. Add the ones you have and the ones you want.')); root.append(e); return; }
    Object.keys(ST).forEach(k => {
      const list = all.filter(c => status(c) === k).sort((a, b) => (a.exam || a.passed || '9').localeCompare(b.exam || b.passed || '9'));
      if (!list.length) return;
      root.append(el('h3', 'sh', `${ST[k][0]} ${ST[k][1]} (${list.length})`));
      list.forEach(c => {
        const row = el('div', 'crow s-' + k);
        const t = el('div', 'grow');
        t.append(el('div', 'cn', `${c.name}${c.code ? ' · ' + c.code : ''}`), el('div', 'small muted', [c.provider, c.exam && k !== 'passed' ? `exam ${nice(c.exam)}${daysTo(c.exam) >= 0 ? ` (in ${daysTo(c.exam)} d)` : ''}` : '', c.passed ? `passed ${nice(c.passed)}` : '', c.score ? `score ${c.score}` : '', c.expires ? `valid until ${nice(c.expires)}` : ''].filter(Boolean).join(' · ')));
        if (c.url) { const a = el('a', 'small', '🔗 credential'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; t.append(a); }
        row.append(t, btn('✎', 'sm', () => edit(c)));
        root.append(row);
      });
    });
    // timeline of passed certifications
    const passed = all.filter(c => c.passed).sort((a, b) => a.passed.localeCompare(b.passed));
    if (passed.length) { const tl = el('div', 'panel'); tl.append(el('h2', '', 'Timeline')); const line = el('div', 'tl'); passed.forEach(c => { const d = el('div', 'tli'); d.append(el('b', '', new Date(c.passed + 'T12:00').getFullYear() + ''), el('span', '', c.name)); line.append(d); }); tl.append(line); root.append(tl); }
  }

  function edit(c0) {
    const d = $('#dlg'); d.textContent = '';
    const x = c0 ? Object.assign({}, c0) : { name: '', provider: '', code: '', status: 'planned', exam: '', passed: '', expires: '', score: '', credential: '', url: '', notes: '' };
    d.append(el('h2', '', c0 ? 'Edit certification' : 'New certification'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const name = f('Name', el('input')); name.value = x.name; name.maxLength = 120; name.placeholder = 'e.g. Azure Fundamentals, PMP, CIS-CSM';
    const prov = f('Provider', el('input')); prov.value = x.provider; prov.maxLength = 60; prov.setAttribute('list', 'provList');
    const dl = el('datalist'); dl.id = 'provList'; PROVIDERS.forEach(p => dl.append(new Option(p))); d.append(dl);
    const code = f('Exam code (optional)', el('input')); code.value = x.code; code.maxLength = 30; code.placeholder = 'AZ-900';
    const stt = f('Status', el('select')); Object.entries(ST).forEach(([k, [i, t]]) => stt.append(new Option(`${i} ${t}`, k))); stt.value = x.status;
    const r1 = el('div', 'row'); d.append(r1);
    const g = (label, v) => { const w = el('label', 'fld grow'); const i = el('input'); i.type = 'date'; i.value = v || ''; w.append(el('span', '', label), i); r1.append(w); return i; };
    const exam = g('Exam date', x.exam), passed = g('Passed on', x.passed), expires = g('Valid until', x.expires);
    const score = f('Score (optional)', el('input')); score.value = x.score; score.maxLength = 20;
    const cred = f('Credential ID (optional)', el('input')); cred.value = x.credential; cred.maxLength = 80;
    const url = f('Credential link (optional)', el('input')); url.type = 'url'; url.value = x.url; url.placeholder = 'https://…';
    const notes = f('Notes', el('textarea')); notes.rows = 2; notes.value = x.notes; notes.maxLength = 1000;
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!name.value.trim()) return HUB.toast('Name please');
      let u = url.value.trim(); if (u && !/^https:\/\/[^\s]+$/i.test(u)) return HUB.toast('The link must start with https://');
      if (passed.value && stt.value !== 'passed' && confirm('You entered a pass date – mark it as passed?')) stt.value = 'passed';
      Object.assign(x, { name: name.value.trim(), provider: prov.value.trim(), code: code.value.trim(), status: stt.value, exam: exam.value, passed: passed.value, expires: expires.value, score: score.value.trim(), credential: cred.value.trim(), url: u, notes: notes.value.trim() });
      d.close(); store.put(x);
      if (x.status === 'passed' && window.SND) SND.play('win');
    }), btn('Cancel', '', () => d.close()));
    if (c0 && c0.exam) r.append(btn('📅 Plan in Exam Planner', '', () => {
      if (exams.all().some(e => e.name === c0.name)) return HUB.toast('Exam Planner already has this exam');
      exams.put({ name: c0.name, date: c0.exam, quizIds: [], cats: [], board: '', targetHours: 30, targetScore: 80, notes: '', plan: [], result: null });
      HUB.toast('Added to Exam Planner – link quizzes there');
    }));
    if (c0) r.append(btn('🗑', 'danger', () => { if (confirm('Delete this certification?')) { d.close(); store.remove(c0.id); } }));
    d.append(r); d.showModal(); name.focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#dlg').open) draw(); });
  store.syncNow(); exams.syncNow();
  draw();
})();
