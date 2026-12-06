/*
 * ============================================================================
 *  dt-app.js – Important dates (load last)
 * ============================================================================
 *  The list shows every date with a countdown ("in 6 days · Sun 14 Feb"), the age/anniversary
 *  ("turns 60") and its reminders. "+ Date" or a ready-made one (Mother's Day …).
 *  Reminders: any number per date – "1 week before at 13:00", "3 days before at 13:00",
 *  "2 hours before" (for dates with a time).
 *  How you get them – on the website AND in the iPhone app:
 *    🔔 Reminders card: the next reminders are added to its list (RM.list in rm-client.js) and
 *       sent by your reminder helper even when Card Hub is closed (or shown while it is open).
 *    📅 Phone calendar: "Add to phone calendar" makes an .ics file with a yearly event and an
 *       alarm for every reminder – iPhone/Outlook/Google then remind you by themselves.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('dates');
  const store = HUB.records('dates', 'dates/list.json');
  // gift ideas linked to a date (Gift ideas card; read from this device's copy)
  const GF_COUNT = id => (HUB.store.get('rec:gifts', []) || []).filter(i => !i.deleted && i.occasion === id && i.status !== 'given').length;
  const root = $('#dt');
  const ICONS = ['🎂', '💐', '🎁', '💍', '❤️', '🎄', '🎆', '🇳🇴', '⭐', '🕯️', '🎓', '🏠'];
  const WD = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(2024, 0, 7 + i).toLocaleDateString([], { weekday: 'long' }));
  const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2024, i, 1).toLocaleDateString([], { month: 'long' }));
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const nice = k => new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const ruleText = d => d.rule === 'once' ? `once, ${nice(d.date)}` : d.rule === 'nth' ? `every year: ${['', '1st', '2nd', '3rd', '4th'][d.nth] || 'last'} ${WD[d.weekday]} of ${MONTHS[d.month - 1]}` : `every year on ${d.day} ${MONTHS[d.month - 1]}`;

  function draw() {
    root.textContent = '';
    const all = store.all().map(d => ({ d, occ: DTR.next(d) })).sort((a, b) => (a.occ || '9').localeCompare(b.occ || '9'));
    const top = el('div', 'row'); top.append(btn('+ Date', 'primary', () => edit(null)), btn('⭐ Ready-made', '', presets), el('span', 'grow'), btn('📅 Add all to phone calendar', 'sm', () => exportIcs(store.all())));
    root.append(top);
    const dev = window.RM ? RM.device() : { on: false };
    const info = el('p', 'small muted');
    info.append(document.createTextNode(dev.on ? '🔔 Reminders are on for this device – they arrive even when Card Hub is closed. ' : '🔔 For notifications when Card Hub is closed, turn on reminders in the '));
    if (!dev.on) { const a = el('a', '', 'Reminders card'); a.href = '../reminders/'; info.append(a, document.createTextNode(' – or use “Add to phone calendar” (your phone then reminds you).')); }
    root.append(info);
    if (!all.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '🎂'), el('p', '', 'Birthdays, Mother’s Day, anniversaries … add a date and choose when to be reminded – for example 1 week and 3 days before at 13:00.')); root.append(e); return; }
    all.forEach(({ d, occ }) => {
      const c = el('div', 'dcard');
      const n = occ ? DTR.daysTo(occ) : null;
      const cnt = el('div', 'cnt' + (n !== null && n <= 7 ? ' soon' : ''));
      cnt.append(el('b', '', n === null ? '–' : n === 0 ? 'Today' : String(n)), el('span', '', n === null ? 'passed' : n === 0 ? '🎉' : n === 1 ? 'day' : 'days'));
      const t = el('div', 'grow');
      const age = d.year && occ ? Number(occ.slice(0, 4)) - d.year : null;
      t.append(el('div', 'dtl', `${d.icon || '📅'} ${d.title}`), el('div', 'small muted', `${occ ? nice(occ) : ''}${d.time ? ' · ' + d.time : ''}${age > 0 ? ` · turns / years: ${age}` : ''}`), el('div', 'small muted', ruleText(d)));
      const gi = GF_COUNT(d.id); if (gi) { const a = el('a', 'small giftlink', `🎁 ${gi} gift idea${gi === 1 ? '' : 's'}`); a.href = '../gifts/'; t.append(a); }
      const chips = el('div', 'rchips'); (occ ? DTR.reminderTimes(d, occ) : []).forEach(r => chips.append(el('span', 'tag' + (r.date < HUB.data.dayKey() ? ' past' : ''), `🔔 ${r.label}`))); t.append(chips);
      c.append(cnt, t, btn('📅', 'sm', () => exportIcs([d]), 'Add to phone calendar'), btn('✎', 'sm', () => edit(d), 'Edit'));
      root.append(c);
    });
  }

  function presets() {
    const d = $('#dlg'); d.textContent = ''; d.append(el('h2', '', '⭐ Ready-made dates'));
    const have = new Set(store.all().map(x => x.title));
    DTR.PRESETS.forEach(p => { const occ = DTR.next(p); d.append(btn(`${p.icon} ${p.title}${occ ? ' – ' + nice(occ) : ''}${have.has(p.title) ? ' ✓' : ''}`, 'pick', () => { if (have.has(p.title)) return; d.close(); store.put(JSON.parse(JSON.stringify(p))); HUB.toast(`${p.icon} ${p.title} added with reminders`); })); });
    d.append(btn('Close', '', () => d.close())); d.showModal();
  }

  function edit(d0) {
    const d = $('#dlg'); d.textContent = '';
    const now = new Date();
    const x = d0 ? JSON.parse(JSON.stringify(d0)) : { title: '', icon: '🎂', rule: 'fixed', month: now.getMonth() + 1, day: now.getDate(), nth: 2, weekday: 0, date: HUB.data.dayKey(), year: '', time: '', notes: '', reminders: [{ n: 1, unit: 'weeks', at: '13:00' }, { n: 3, unit: 'days', at: '13:00' }] };
    d.append(el('h2', '', d0 ? 'Edit date' : 'New date'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const title = f('What', el('input')); title.value = x.title; title.maxLength = 80; title.placeholder = 'e.g. Mum’s birthday';
    const icons = el('div', 'icons'); ICONS.forEach(i => { const b = el('button', 'ib' + (x.icon === i ? ' on' : ''), i); b.type = 'button'; b.onclick = () => { x.icon = i; icons.querySelectorAll('.ib').forEach(z => z.classList.remove('on')); b.classList.add('on'); }; icons.append(b); }); d.append(icons);
    const rule = f('Repeats', el('select')); [['fixed', 'Every year on the same date'], ['nth', 'Every year on a weekday (e.g. 2nd Sunday of February)'], ['once', 'Only once']].forEach(([v, t]) => rule.append(new Option(t, v))); rule.value = x.rule;
    const fixed = el('div', 'row'), nth = el('div', 'row'), once = el('div', 'row'); d.append(fixed, nth, once);
    const sel = (parent, opts, v, label) => { const s = el('select'); opts.forEach(([val, t]) => s.append(new Option(t, val))); s.value = String(v); s.setAttribute('aria-label', label); parent.append(s); return s; };
    const fDay = el('input'); fDay.type = 'number'; fDay.min = 1; fDay.max = 31; fDay.value = x.day || 1; fDay.setAttribute('aria-label', 'Day'); fixed.append(fDay);
    const fMonth = sel(fixed, MONTHS.map((m, i) => [i + 1, m]), x.month, 'Month');
    const nNth = sel(nth, [[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [-1, 'last']], x.nth || 2, 'Which');
    const nWd = sel(nth, WD.map((w, i) => [i, w]), x.weekday || 0, 'Weekday'); nth.append(el('span', 'small muted', 'of'));
    const nMonth = sel(nth, MONTHS.map((m, i) => [i + 1, m]), x.month, 'Month');
    const oDate = el('input'); oDate.type = 'date'; oDate.value = x.date || HUB.data.dayKey(); oDate.setAttribute('aria-label', 'Date'); once.append(oDate);
    const vis = () => { fixed.hidden = rule.value !== 'fixed'; nth.hidden = rule.value !== 'nth'; once.hidden = rule.value !== 'once'; }; rule.onchange = vis; vis();
    const r2 = el('div', 'row'); d.append(r2);
    const g = (label, i) => { const w = el('label', 'fld grow'); w.append(el('span', '', label), i); r2.append(w); return i; };
    const year = g('Year born / started (optional)', el('input')); year.type = 'number'; year.min = 1900; year.max = 2100; year.value = x.year || '';
    const time = g('Time (optional)', el('input')); time.type = 'time'; time.value = x.time || '';
    d.append(el('div', 'small muted', 'Reminders'));
    const rbox = el('div'); d.append(rbox);
    const rrow = r => {
      const w = el('div', 'rrow');
      const n = el('input'); n.type = 'number'; n.min = 0; n.max = 400; n.value = r.n; n.setAttribute('aria-label', 'How many');
      const u = el('select'); [['days', 'days before'], ['weeks', 'weeks before'], ['hours', 'hours before']].forEach(([v, t]) => u.append(new Option(t, v))); u.value = r.unit || 'days'; u.setAttribute('aria-label', 'Unit');
      const at = el('input'); at.type = 'time'; at.value = r.at || '13:00'; at.setAttribute('aria-label', 'At');
      const atl = el('span', 'small muted', 'at'); const upd = () => { at.hidden = atl.hidden = u.value === 'hours'; }; u.onchange = upd; upd();
      w.append(n, u, atl, at, btn('✕', 'sm', () => w.remove(), 'Remove')); rbox.append(w);
    };
    (x.reminders || []).forEach(rrow);
    const quick = el('div', 'chips');
    [['+ 1 week', { n: 1, unit: 'weeks', at: '13:00' }], ['+ 3 days', { n: 3, unit: 'days', at: '13:00' }], ['+ 1 day', { n: 1, unit: 'days', at: '18:00' }], ['+ on the day', { n: 0, unit: 'days', at: '09:00' }], ['+ 2 hours', { n: 2, unit: 'hours' }]].forEach(([t, r]) => { const c = el('button', 'chip', t); c.type = 'button'; c.onclick = () => rrow(r); quick.append(c); });
    d.append(quick);
    const notes = f('Notes (gift ideas …)', el('textarea')); notes.rows = 2; notes.maxLength = 500; notes.value = x.notes || '';
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!title.value.trim()) return HUB.toast('What is the date?');
      const rem = [...rbox.querySelectorAll('.rrow')].map(w => { const i = w.querySelectorAll('input, select'); return { n: HUB.clamp(Math.round(Number(i[0].value) || 0), 0, 400), unit: i[1].value, at: i[2].value || '09:00' }; }).slice(0, 8);
      Object.assign(x, { title: title.value.trim(), rule: rule.value, month: Number(rule.value === 'nth' ? nMonth.value : fMonth.value), day: HUB.clamp(Number(fDay.value) || 1, 1, 31), nth: Number(nNth.value), weekday: Number(nWd.value), date: oDate.value, year: Number(year.value) || '', time: time.value, notes: notes.value.trim(), reminders: rem });
      d.close(); store.put(x); if (window.RM) RM.soon();
    }), btn('Cancel', '', () => d.close()));
    if (d0) r.append(btn('🗑', 'danger', () => { if (confirm('Delete this date?')) { d.close(); store.remove(d0.id); } }));
    d.append(r); d.showModal(); title.focus();
  }

  function exportIcs(list) {
    const items = list.map(d => { const occ = DTR.next(d) || d.date; return occ && { uid: 'date-' + d.id + '@card-hub', title: `${d.icon || ''} ${d.title}`.trim(), date: occ, time: d.time || '', mins: 60, note: d.notes || '', rrule: DTR.rrule(d), alarms: DTR.alarmMinutes(d) }; }).filter(Boolean);
    if (!items.length) return HUB.toast('Nothing to add');
    CAL.download(list.length === 1 ? 'important-date.ics' : 'important-dates.ics', CAL.ics(items));
    HUB.toast('Open the file to add it – the reminders come along as alarms');
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#dlg').open) draw(); if (window.RM) RM.soon(); });
  store.syncNow();
  draw();
})();
