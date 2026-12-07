/*
 * ============================================================================
 *  cal-app.js – Calendar: everything with a date, in one month view (load last)
 * ============================================================================
 *  What is shown (collect() gathers it; nothing is copied – it is read live):
 *    📅 your own events     synced: calendar/events.json
 *                           { id, title, date 'YYYY-MM-DD', time 'HH:MM'|'', mins, note, repeat '', 'weekly', 'monthly', 'yearly' }
 *    🎓 exams               from Exam Planner (exam date)
 *    🗓 milestones          from Exam Planner study plans (milestone date)
 *    ✅ checklist cards     from Checklists (due date, not done yet)
 *    ⏱ study time          from Study Timer: minutes studied, shown small on each day
 *
 *  Screens: month grid (‹ › and Today) → tap a day → the day's list + "+ Event"
 *  Export:  "⇩ Export to calendar" downloads one .ics with everything from today on;
 *           "⇩" on one item downloads just that item (cal-ics.js).
 *  📡 Deadlines radar (radar()): ONE timeline of everything with a date in the next 90 days from
 *     all cards – exams, certifications expiring, important dates, trips, savings goals, project
 *     milestones, documents/warranties expiring, car checks, subscription renewals, job follow-ups
 *     and your events – grouped by week, with a “days left” chip (red ≤ 7, orange ≤ 30).
 *  occurs(ev, day) – does an event (with its repeat rule) happen on that day?
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('calendar');
  const store = HUB.records('calendar', 'calendar/events.json');
  const exams = HUB.records('exams', 'exams/exams.json');
  const root = $('#cal');
  const today = () => HUB.data.dayKey();
  let month = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
  let picked = today();

  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const key = d => HUB.data.dayKey(d.getTime());
  const nice = k => new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });

  /** does event ev happen on day k? (start date + repeat rule) */
  function occurs(ev, k) {
    if (!ev.date || k < ev.date) return false;
    if (k === ev.date) return true;
    const a = new Date(ev.date + 'T12:00'), b = new Date(k + 'T12:00');
    if (ev.repeat === 'weekly') return a.getDay() === b.getDay();
    if (ev.repeat === 'monthly') return a.getDate() === b.getDate();
    if (ev.repeat === 'yearly') return a.getDate() === b.getDate() && a.getMonth() === b.getMonth();
    return false;
  }

  /** everything with a date. Returns items { kind, icon, title, date, time, sub, href, ev? } */
  function collect() {
    const out = [];
    exams.all().forEach(e => {
      if (e.date) out.push({ kind: 'exam', icon: '🎓', title: e.name, date: e.date, time: '', sub: 'Exam', href: '../exams/', uid: 'exam-' + e.id });
      (e.plan || []).forEach(m => { if (m.date && !m.done) out.push({ kind: 'plan', icon: '🗓', title: m.text, date: m.date, time: '', sub: e.name, href: '../exams/', uid: 'plan-' + m.id }); });
    });
    const cl = HUB.data.checklists();
    const lists = new Map(cl.filter(r => r.type === 'list').map(r => [r.id, r]));
    const boards = new Map(cl.filter(r => r.type === 'board').map(r => [r.id, r]));
    cl.filter(r => r.type === 'card' && r.due && !r.done).forEach(c => {
      const l = lists.get(c.list), b = l && boards.get(l.board);
      out.push({ kind: 'task', icon: '✅', title: c.title, date: c.due, time: '', sub: [b && b.title, l && l.title].filter(Boolean).join(' › '), href: '../checklist/', uid: 'task-' + c.id });
    });
    // 🎂 Important dates – this year, last year and next year, so every month view has them
    if (window.DTR) (HUB.store.get('rec:dates', []) || []).filter(d => !d.deleted).forEach(d => {
      const y = new Date().getFullYear();
      [y - 1, y, y + 1].forEach(yy => { const o = DTR.on(d, yy); if (o) out.push({ kind: 'date', icon: d.icon || '🎂', title: d.title, date: o, time: d.time || '', sub: 'Important date', href: '../dates/', uid: 'date-' + d.id + '-' + yy }); });
    });
    return out;
  }
  const itemsOn = (k, fixed) => fixed.filter(i => i.date === k)
    .concat(store.all().filter(ev => occurs(ev, k)).map(ev => ({ kind: 'event', icon: '📅', title: ev.title, date: k, time: ev.time || '', sub: ev.note || (ev.repeat ? 'repeats ' + ev.repeat : ''), ev, uid: 'ev-' + ev.id })))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  /* ---------------------------------- month ---------------------------------- */
  let radarOn = HUB.store.get('calRadar', false);
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  /** every dated thing from every card in the next `days` days → [{ date, icon, text, href }] */
  function deadlines(days = 90) {
    const t0 = today(), end = HUB.data.dayKey(Date.now() + days * 864e5), out = [], add = (date, icon, text, href) => { if (date && date >= t0 && date <= end) out.push({ date, icon, text, href }); };
    rec('exams').forEach(e => add(e.date, '🎓', `Exam: ${e.name}`, '../exams/'));
    rec('certs').forEach(c => add(c.expires, '🏅', `${c.name} expires`, '../certs/'));
    if (window.DTR) rec('dates').forEach(d => { try { add(DTR.next(d), d.icon || '📅', d.title, '../dates/'); } catch { /* bad rule */ } });
    rec('travel').filter(t => t.from && t.kind !== 'packlist').forEach(t => add(t.from, t.flag || '✈️', `Trip: ${t.name}`, '../travel/'));
    rec('budget').forEach(b => { if (b.type === 'goal') add(b.deadline, '🎯', `Savings goal: ${b.name}`, '../budget/'); if (b.type === 'sub') add(b.next, '🔁', `${b.name} renews`, '../budget/'); });
    rec('projects').forEach(p => (p.milestones || []).filter(m => !m.done).forEach(m => add(m.date, '🏁', `${p.name}: ${m.name}`, '../projects/')));
    rec('home').forEach(h => add(h.expires || h.warranty, h.expires ? '📄' : '🧾', `${h.name} ${h.expires ? 'expires' : 'warranty ends'}`, '../home/'));
    rec('car').filter(c => c.type === 'due').forEach(c => add(c.date, '🚗', `${c.what}${c.vehicleName ? ' – ' + c.vehicleName : ''}`, '../car/'));
    rec('career').filter(a => a.type === 'app').forEach(a => { if (a.interview) add(a.interview, '🗣', `Interview: ${a.company}`, '../career/'); if (a.next && a.next.date) add(a.next.date, '⏰', `${a.next.what || 'Follow up'}: ${a.company}`, '../career/'); });
    store.all().forEach(ev => { if (!ev.repeat) add(ev.date, '📅', ev.title, null); });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  function radar() {
    const list = deadlines(90), p = el('div', 'panel radar');
    p.append(el('h2', '', `📡 Next 90 days (${list.length})`));
    if (!list.length) p.append(el('p', 'muted', 'Nothing with a date in the next 90 days.'));
    let wk = '';
    list.forEach(x => {
      const n = Math.round((new Date(x.date + 'T12:00') - new Date(today() + 'T12:00')) / 864e5), w = n < 7 ? 'This week' : n < 14 ? 'Next week' : n < 31 ? 'This month' : 'Later';
      if (w !== wk) { wk = w; p.append(el('h3', 'rwk', w)); }
      const r = el(x.href ? 'a' : 'div', 'rrow'); if (x.href) r.href = x.href;
      r.append(el('span', 'rchip' + (n <= 7 ? ' red' : n <= 30 ? ' orange' : ''), n === 0 ? 'today' : `${n} d`), el('span', 'ricon', x.icon), el('span', 'grow', x.text), el('span', 'small muted', new Date(x.date + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })));
      p.append(r);
    });
    root.append(p);
  }

  function draw() {
    root.textContent = '';
    const sw = el('div', 'chips'); [[false, '📅 Month'], [true, '📡 Deadlines radar']].forEach(([v, t]) => { const c = el('button', 'chip' + (radarOn === v ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { radarOn = v; HUB.store.set('calRadar', v); draw(); }; sw.append(c); });
    root.append(sw);
    if (radarOn) return radar();
    const fixed = collect();
    const head = el('div', 'row cal-head');
    head.append(btn('‹', '', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); draw(); }, 'Previous month'),
      el('h2', 'grow', month.toLocaleDateString([], { month: 'long', year: 'numeric' })),
      btn('Today', 'sm', () => { const d = new Date(); month = new Date(d.getFullYear(), d.getMonth(), 1); picked = today(); draw(); }),
      btn('›', '', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); draw(); }, 'Next month'));
    root.append(head);

    const grid = el('div', 'cal-grid');
    const first = new Date(month); const shift = (first.getDay() + 6) % 7;          // Monday first
    const names = []; for (let i = 0; i < 7; i++) names.push(new Date(2024, 0, 1 + i).toLocaleDateString([], { weekday: 'short' }));
    names.forEach(n => grid.append(el('div', 'wd', n)));
    const start = new Date(first); start.setDate(1 - shift);
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      if (i >= 35 && d.getMonth() !== month.getMonth()) break;
      const k = key(d), items = itemsOn(k, fixed);
      const cell = el('button', 'day' + (d.getMonth() !== month.getMonth() ? ' out' : '') + (k === today() ? ' today' : '') + (k === picked ? ' sel' : ''));
      cell.type = 'button';
      cell.setAttribute('aria-label', `${nice(k)}: ${items.length} item${items.length === 1 ? '' : 's'}`);
      cell.append(el('span', 'dn', String(d.getDate())));
      const dots = el('span', 'dots');
      items.slice(0, 4).forEach(it => dots.append(el('span', 'ditem k-' + it.kind, it.icon + ' ' + it.title)));
      if (items.length > 4) dots.append(el('span', 'more', `+${items.length - 4}`));
      cell.append(dots);
      const mins = Math.round(HUB.data.studySecs(d.setHours(0, 0, 0, 0), d.getTime() + 86400000) / 60);
      if (mins > 0) cell.append(el('span', 'study', mins >= 60 ? (mins / 60).toFixed(1) + 'h' : mins + 'm'));
      cell.onclick = () => { picked = k; draw(); $('#dayPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
      grid.append(cell);
    }
    root.append(grid);
    root.append(el('p', 'muted small legend', '📅 your events · 🎓 exams · 🗓 study-plan milestones · ✅ checklist due dates · ⏱ the small number = time studied'));
    dayPanel(fixed);
    const ex = el('div', 'row');
    ex.append(btn('⇩ Export to calendar (.ics)', '', exportAll), el('span', 'muted small grow', 'Opens “Add to calendar” on iPhone, Outlook and Google Calendar.'));
    root.append(ex);
  }

  function dayPanel(fixed) {
    const p = el('div', 'panel'); p.id = 'dayPanel';
    const h = el('div', 'row'); h.append(el('h2', 'grow', nice(picked)), btn('+ Event', 'primary sm', () => edit(null, picked)));
    p.append(h);
    const items = itemsOn(picked, fixed);
    if (!items.length) p.append(el('p', 'muted', 'Nothing on this day.'));
    items.forEach(it => {
      const row = el('div', 'irow k-' + it.kind);
      const t = el('div', 'grow'); t.append(el('div', 'it', `${it.icon} ${it.time ? it.time + ' · ' : ''}${it.title}`)); if (it.sub) t.append(el('div', 'small muted', it.sub));
      row.append(t);
      row.append(btn('⇩', 'sm', () => CAL.download(slug(it.title) + '.ics', CAL.ics([toIcs(it)])), 'Add to my calendar'));
      if (it.ev) row.append(btn('✎', 'sm', () => edit(it.ev), 'Edit'));
      else if (it.href) { const a = el('a', 'btn sm', '↗'); a.href = it.href; a.title = 'Open the card'; a.setAttribute('aria-label', 'Open the card'); row.append(a); }
      p.append(row);
    });
    root.append(p);
  }

  const slug = t => (String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'event');
  const toIcs = it => ({ uid: it.uid + '@card-hub', title: (it.kind === 'event' ? '' : it.icon + ' ') + it.title, date: it.ev ? it.ev.date : it.date, time: it.time, mins: it.ev ? it.ev.mins : 60, note: it.sub, repeat: it.ev ? it.ev.repeat : '', alarm: it.kind === 'exam' ? 24 * 60 : it.time ? 15 : null });

  function exportAll() {
    const from = today(), fixed = collect().filter(i => i.date >= from);
    const evs = store.all().filter(ev => ev.repeat || ev.date >= from).map(ev => ({ kind: 'event', icon: '📅', title: ev.title, date: ev.date, time: ev.time, sub: ev.note, ev, uid: 'ev-' + ev.id }));
    const all = fixed.concat(evs);
    if (!all.length) { HUB.toast('Nothing coming up to export'); return; }
    CAL.download('card-hub.ics', CAL.ics(all.map(toIcs)));
    HUB.toast(`${all.length} item${all.length === 1 ? '' : 's'} exported`);
  }

  /* ---------------------------------- form ----------------------------------- */
  function edit(ev, date) {
    const d = $('#dlg'); d.textContent = '';
    const x = ev ? Object.assign({}, ev) : { title: '', date: date || today(), time: '', mins: 60, note: '', repeat: '' };
    d.append(el('h2', '', ev ? 'Edit event' : 'New event'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const title = f('Title', el('input')); title.value = x.title; title.maxLength = 120; title.placeholder = 'e.g. Study group, webinar';
    const r1 = el('div', 'row'); d.append(r1);
    const g = (label, i) => { const w = el('label', 'fld grow'); w.append(el('span', '', label), i); r1.append(w); return i; };
    const date2 = g('Date', el('input')); date2.type = 'date'; date2.value = x.date;
    const time = g('Time (empty = all day)', el('input')); time.type = 'time'; time.value = x.time || '';
    const mins = g('Minutes', el('input')); mins.type = 'number'; mins.min = 5; mins.max = 1440; mins.value = x.mins || 60;
    const rep = f('Repeat', el('select')); [['', 'Never'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']].forEach(([v, t]) => rep.append(new Option(t, v))); rep.value = x.repeat || '';
    const note = f('Note', el('textarea')); note.rows = 2; note.maxLength = 500; note.value = x.note || '';
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!title.value.trim() || !date2.value) { HUB.toast('Title and date please'); return; }
      Object.assign(x, { title: title.value.trim(), date: date2.value, time: time.value, mins: HUB.clamp(Number(mins.value) || 60, 5, 1440), repeat: rep.value, note: note.value.trim() });
      d.close(); picked = x.date; store.put(x);
    }), btn('Cancel', '', () => d.close()));
    if (ev) r.append(btn('🗑 Delete', 'danger', () => { if (confirm('Delete this event?')) { d.close(); store.remove(ev.id); } }));
    d.append(r); d.showModal(); title.focus();
  }

  $('#syncSlot').append(store.badge());
  [store, exams].forEach(s => { s.onChange(() => { if (!$('#dlg').open) draw(); }); s.syncNow(); });
  draw();
  window.CALAPP = { occurs, collect };
})();
