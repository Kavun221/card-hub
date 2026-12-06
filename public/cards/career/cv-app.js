/*
 * ============================================================================
 *  cv-app.js – Jobs & CV (load last)
 * ============================================================================
 *  Synced (career/data.json):
 *    app { id, type: 'app', company, role, link, status, applied, contact, next: { date, what },
 *          interview: date, salary, notes, log: [{ at, text }] }
 *    cv  { id: 'cv', type: 'cv', name, title, email, phone, city, summary,
 *          jobs: [{ role, company, from, to, text }], edu: [{ what, where, from, to }], skills: '', langs: '' }
 *  💼 Applications: a pipeline 💡 Saved → 📨 Applied → 🗣 Interview → 🎁 Offer / ✕ Rejected,
 *     follow-ups that are due float to the top, “🎤 Practise” opens the Interview trainer.
 *  📄 CV: edit your CV once; certifications marked passed in the Certifications card are added
 *     by themselves. 🖨 Print / PDF shows a clean CV page (use the browser's “Save as PDF”).
 *  Your phone number and e-mail stay in your private sync repo only.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('career');
  const store = HUB.records('career', 'career/data.json');
  const root = $('#cax');
  const ST = [['saved', '💡 Saved'], ['applied', '📨 Applied'], ['interview', '🗣 Interview'], ['offer', '🎁 Offer'], ['rejected', '✕ Rejected']];
  let tab = 'apps', quiet = false;   // quiet: the CV editor saves without redrawing (keeps focus and the button you are pressing)
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey();
  const nice = k => k ? new Date(k + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const apps = () => store.all().filter(r => r.type === 'app');
  const cv = () => Object.assign({ id: 'cv', type: 'cv', name: (window.SITE_CONFIG || {}).ownerName || '', title: '', email: '', phone: '', city: '', summary: '', jobs: [], edu: [], skills: '', langs: '' }, store.get('cv') || {});
  const certs = () => (HUB.store.get('rec:certs', []) || []).filter(c => !c.deleted && c.status === 'passed');

  function draw() {
    root.textContent = '';
    const tb = el('div', 'chips'); [['apps', '💼 Applications'], ['cv', '📄 CV']].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tb.append(c); }); root.append(tb);
    if (tab === 'cv') return cvEdit();
    const list = apps();
    const st = el('div', 'stats');
    ST.forEach(([k, t]) => { const x = el('div', 'stat'); x.append(el('b', '', String(list.filter(a => a.status === k).length)), el('span', '', t)); st.append(x); });
    root.append(st, btn('+ Application', 'primary', () => form(null)));
    const due = list.filter(a => a.next && a.next.date && a.next.date <= today() && !['offer', 'rejected'].includes(a.status));
    if (due.length) { const p = el('div', 'panel due'); p.append(el('h2', '', '⏰ Follow up now')); due.forEach(a => p.append(row(a))); root.append(p); }
    ST.forEach(([k, t]) => {
      const as = list.filter(a => a.status === k).sort((a, b) => (b.applied || '').localeCompare(a.applied || '')); if (!as.length) return;
      const d = el('details', 'panel stage'); d.open = k !== 'rejected'; d.append(el('summary', '', `${t} (${as.length})`)); as.forEach(a => d.append(row(a))); root.append(d);
    });
    if (!list.length) root.append(el('div', 'empty', '💼 Keep every application in one place: status, contacts, interviews and follow-ups.'));
  }
  function row(a) {
    const r = el('div', 'app');
    const m = el('button', 'grow amain'); m.type = 'button'; m.onclick = () => form(a);
    m.append(el('b', '', `${a.role} · ${a.company}`), el('span', 'small muted', [a.applied ? 'applied ' + nice(a.applied) : '', a.interview ? '🗣 ' + nice(a.interview) : '', a.next && a.next.date ? `⏰ ${a.next.what || 'follow up'} ${nice(a.next.date)}` : ''].filter(Boolean).join(' · ')));
    const s = el('select'); s.setAttribute('aria-label', 'Status'); ST.forEach(([k, t]) => s.append(new Option(t, k))); s.value = a.status;
    s.onchange = () => store.put(Object.assign({}, a, { status: s.value, log: (a.log || []).concat({ at: Date.now(), text: 'Status → ' + s.value }) }));
    r.append(m, s);
    if (a.status === 'interview') { const iv = el('a', 'btn sm', '🎤'); iv.href = '../interview/'; iv.title = 'Practise in Interview trainer'; r.append(iv); }
    return r;
  }
  function form(a) {
    const d = $('#dlg'); d.textContent = '';
    const x = a ? Object.assign({}, a) : { type: 'app', company: '', role: '', link: '', status: 'saved', applied: '', contact: '', next: { date: '', what: '' }, interview: '', salary: '', notes: '', log: [] };
    d.append(el('h2', '', a ? 'Application' : '💼 New application'));
    const f = (l, n, v) => { n.value = v || ''; const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const r1 = el('div', 'row'); d.append(r1);
    const role = el('input'); role.maxLength = 80; role.value = x.role; const company = el('input'); company.maxLength = 80; company.value = x.company;
    [['Role', role], ['Company', company]].forEach(([l, n]) => { const w = el('label', 'fld grow'); w.append(el('span', '', l), n); r1.append(w); });
    const link = f('Job ad link (https)', el('input'), x.link); link.type = 'url';
    const r2 = el('div', 'row'); d.append(r2);
    const ap = el('input'); ap.type = 'date'; ap.value = x.applied; const iv = el('input'); iv.type = 'date'; iv.value = x.interview;
    const stt = el('select'); ST.forEach(([k, t]) => stt.append(new Option(t, k))); stt.value = x.status;
    [['Status', stt], ['Applied', ap], ['Interview', iv]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); r2.append(w); });
    const r3 = el('div', 'row'); d.append(r3);
    const nd = el('input'); nd.type = 'date'; nd.value = (x.next || {}).date || ''; const nw = el('input'); nw.placeholder = 'e.g. call recruiter'; nw.maxLength = 60; nw.value = (x.next || {}).what || '';
    [['Next step', nw], ['When', nd]].forEach(([l, n]) => { const w = el('label', 'fld grow'); w.append(el('span', '', l), n); r3.append(w); });
    const contact = f('Contact person', el('input'), x.contact); contact.maxLength = 80;
    const sal = f('Salary / notes on the offer', el('input'), x.salary); sal.maxLength = 80;
    const notes = f('Notes', el('textarea'), x.notes); notes.rows = 3; notes.maxLength = 2000;
    if ((x.log || []).length) { const lg = el('details'); lg.append(el('summary', 'small', `History (${x.log.length})`)); x.log.slice().reverse().forEach(l => lg.append(el('div', 'small muted', `${new Date(l.at).toLocaleDateString()} – ${l.text}`))); d.append(lg); }
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!role.value.trim() || !company.value.trim()) return HUB.toast('Role and company please');
      const l = link.value.trim(); if (l && !/^https:\/\//.test(l)) return HUB.toast('The link must start with https://');
      const changed = x.status !== stt.value;
      Object.assign(x, { role: role.value.trim(), company: company.value.trim(), link: l, status: stt.value, applied: ap.value || (stt.value !== 'saved' && !x.applied ? today() : x.applied), interview: iv.value, next: { date: nd.value, what: nw.value.trim() }, contact: contact.value.trim(), salary: sal.value.trim(), notes: notes.value.trim() });
      if (changed || !a) x.log = (x.log || []).concat({ at: Date.now(), text: a ? 'Status → ' + x.status : 'Added' });
      store.put(x); d.close();
    }));
    if (x.link && /^https:\/\//.test(x.link)) { const o = el('a', 'btn sm', 'Open ad ↗'); o.href = x.link; o.target = '_blank'; o.rel = 'noopener noreferrer'; r.append(o); }
    if (a) r.append(btn('🗑', 'danger', () => { if (confirm('Delete this application?')) { store.remove(a.id); d.close(); } }, 'Delete'));
    r.append(btn('Cancel', '', () => d.close())); d.append(r); d.showModal();
  }

  function cvEdit() {
    const c = cv(), p = el('div', 'panel');
    const save = patch => { quiet = true; store.put(Object.assign({}, cv(), patch)); quiet = false; };
    p.append(el('h2', '', '📄 Your CV'));
    const fld = (l, k, area) => { const n = el(area ? 'textarea' : 'input'); if (area) n.rows = 3; n.value = c[k] || ''; n.maxLength = area ? 1500 : 100; n.onchange = () => save({ [k]: n.value.trim() }); const w = el('label', 'fld'); w.append(el('span', '', l), n); p.append(w); };
    fld('Name', 'name'); fld('Title (e.g. ServiceNow developer · Azure administrator)', 'title');
    const r = el('div', 'row'); ['email', 'phone', 'city'].forEach(k => { const n = el('input'); n.value = c[k] || ''; n.maxLength = 80; n.placeholder = k; n.type = k === 'email' ? 'email' : 'text'; n.onchange = () => save({ [k]: n.value.trim() }); r.append(n); }); p.append(r);
    fld('Summary – who you are in 3 sentences', 'summary', true);
    fld('Skills (comma separated)', 'skills'); fld('Languages (e.g. Norwegian – fluent, Tamil – native)', 'langs');
    const list = (title, key, fields) => {
      const box = el('div', 'cvl'); box.append(el('h3', '', title));
      (c[key] || []).forEach((it, i) => { const r2 = el('div', 'cvi'); const t = el('div', 'grow'); t.append(el('b', '', it[fields[0]] + (it[fields[1]] ? ' · ' + it[fields[1]] : '')), el('div', 'small muted', `${it.from || ''} – ${it.to || 'now'}`)); r2.append(t, btn('✎', 'sm', () => itemForm(key, fields, it, i), 'Edit'), btn('🗑', 'sm', () => save({ [key]: c[key].filter((_, j) => j !== i) }), 'Delete')); box.append(r2); });
      box.append(btn('+ Add', 'sm', () => itemForm(key, fields, null, -1)));
      p.append(box);
    };
    list('💼 Experience', 'jobs', ['role', 'company']); list('🎓 Education', 'edu', ['what', 'where']);
    const cs = certs(); p.append(el('h3', '', '🏅 Certifications'), el('p', 'small muted', cs.length ? cs.map(x => x.name).join(' · ') + ' (from the Certifications card)' : 'Passed certifications from the Certifications card appear here by themselves.'));
    p.append(btn('🖨 Print / save as PDF', 'primary', printCv));
    root.append(p);
  }
  function itemForm(key, fields, it, i) {
    const d = $('#dlg'); d.textContent = ''; const x = Object.assign({}, it || {});
    d.append(el('h2', '', key === 'jobs' ? 'Experience' : 'Education'));
    const labels = key === 'jobs' ? ['Role', 'Company'] : ['Degree / course', 'School'];
    const ins = fields.map((f, k) => { const n = el('input'); n.value = x[f] || ''; n.maxLength = 80; const w = el('label', 'fld'); w.append(el('span', '', labels[k]), n); d.append(w); return n; });
    const r = el('div', 'row'); const fr = el('input'); fr.placeholder = 'from (e.g. 2021)'; fr.value = x.from || ''; fr.maxLength = 20; const to = el('input'); to.placeholder = 'to (empty = now)'; to.value = x.to || ''; to.maxLength = 20; r.append(fr, to); d.append(r);
    let tx = null; if (key === 'jobs') { tx = el('textarea'); tx.rows = 3; tx.maxLength = 800; tx.value = x.text || ''; tx.placeholder = 'What you did and achieved (one line each)'; const w = el('label', 'fld'); w.append(el('span', '', 'Highlights'), tx); d.append(w); }
    const row = el('div', 'row');
    row.append(btn('Save', 'primary', () => { fields.forEach((f, k) => { x[f] = ins[k].value.trim(); }); x.from = fr.value.trim(); x.to = to.value.trim(); if (tx) x.text = tx.value.trim(); const arr = (cv()[key] || []).slice(); if (i >= 0) arr[i] = x; else arr.push(x); store.put(Object.assign({}, cv(), { [key]: arr })); d.close(); }), btn('Cancel', '', () => d.close()));
    d.append(row); d.showModal();
  }
  function printCv() {
    const c = cv(), pv = el('div', 'cvprint'); pv.id = 'cvPrint';
    pv.append(el('h1', '', c.name || 'Your name'), el('div', 'cvt', c.title), el('div', 'cvc', [c.email, c.phone, c.city].filter(Boolean).join(' · ')));
    if (c.summary) pv.append(el('p', '', c.summary));
    const sec = (t, items) => { if (!items.length) return; pv.append(el('h2', '', t)); items.forEach(n => pv.append(n)); };
    sec('Experience', (c.jobs || []).map(j => { const d = el('div', 'cvj'); d.append(el('b', '', `${j.role} – ${j.company}`), el('span', 'cvd', `${j.from || ''} – ${j.to || 'present'}`)); (j.text || '').split('\n').filter(Boolean).forEach(l => d.append(el('div', 'cvb', '• ' + l))); return d; }));
    sec('Education', (c.edu || []).map(e => { const d = el('div', 'cvj'); d.append(el('b', '', `${e.what} – ${e.where}`), el('span', 'cvd', `${e.from || ''} – ${e.to || ''}`)); return d; }));
    sec('Certifications', certs().map(x => el('div', 'cvb', `• ${x.name}${x.passed ? ' (' + String(x.passed).slice(0, 4) + ')' : ''}`)));
    if (c.skills) sec('Skills', [el('p', '', c.skills)]);
    if (c.langs) sec('Languages', [el('p', '', c.langs)]);
    const close = btn('✕ Close', 'sm noprint', () => pv.remove()), pr = btn('🖨 Print', 'primary noprint', () => window.print());
    const bar = el('div', 'row noprint'); bar.append(pr, close); pv.prepend(bar);
    document.body.append(pv);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (quiet) return; if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) draw(); });
  HUB.records('certs', 'certs/list.json').syncNow();
  draw(); store.syncNow();
})();
