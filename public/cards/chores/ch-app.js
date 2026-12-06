/*
 * ============================================================================
 *  ch-app.js – Chores & plants (load last)
 * ============================================================================
 *  Synced (chores/tasks.json):
 *    { id, kind: 'chore'|'plant', name, icon, room, every (days), last (date done), history: [dates], note }
 *  next = last + every. The list is sorted by what is due: 🔴 overdue · 🟠 today · then by date.
 *  ✓ Done sets last = today (and keeps the date in history); ⏭ snooze moves it 1 day.
 *  Plants have their own tab with a watering interval (and a note like “mist the leaves”).
 *  Starter chores: vacuum (7), bathroom (7), bedding (14), fridge (30), windows (90) …
 *  XP: 'chore' (+3) per tick.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('chores');
  const store = HUB.records('chores', 'chores/tasks.json');
  const root = $('#chx');
  const STARTERS = [['🧹', 'Vacuum', 7, 'Living room'], ['🛁', 'Clean the bathroom', 7, 'Bathroom'], ['🛏️', 'Change the bedding', 14, 'Bedroom'], ['🧺', 'Laundry', 4, ''], ['🗑️', 'Take out recycling', 7, 'Kitchen'], ['🧊', 'Clean the fridge', 30, 'Kitchen'], ['🪟', 'Wash the windows', 90, ''], ['🧽', 'Descale the kettle', 60, 'Kitchen']];
  let tab = 'chore';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey();
  const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return HUB.data.dayKey(d.getTime()); };
  const next = x => x.last ? addDays(x.last, x.every || 7) : today();
  const left = x => Math.round((new Date(next(x) + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);

  function draw() {
    root.textContent = '';
    const all = store.all(), dueN = k => all.filter(x => x.kind === k && left(x) <= 0).length;
    const tb = el('div', 'chips'); [['chore', `🧹 Chores${dueN('chore') ? ' (' + dueN('chore') + ')' : ''}`], ['plant', `🌱 Plants${dueN('plant') ? ' (' + dueN('plant') + ')' : ''}`]].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tb.append(c); }); root.append(tb);
    const r = el('div', 'row'); r.append(btn(tab === 'plant' ? '+ Plant' : '+ Chore', 'primary', () => form(null)));
    const list = all.filter(x => x.kind === tab).sort((a, b) => left(a) - left(b));
    if (tab === 'chore' && !list.length) r.append(btn('Add common chores', 'sm', () => STARTERS.forEach(([i, n, e, room]) => store.put({ kind: 'chore', icon: i, name: n, every: e, room, last: '', history: [] }))));
    root.append(r);
    if (!list.length) { root.append(el('div', 'empty', tab === 'plant' ? '🌱 Add your plants with how often they need water.' : '🧹 Recurring home tasks, sorted by what is due.')); return; }
    list.forEach(x => {
      const n = left(x), c = el('div', 'chrow' + (n < 0 ? ' late' : n === 0 ? ' today' : ''));
      const t = el('button', 'grow chmain'); t.type = 'button'; t.onclick = () => form(x);
      t.append(el('b', '', `${x.icon || (tab === 'plant' ? '🪴' : '🧹')} ${x.name}`), el('span', 'small muted', [n < 0 ? `${-n} day${n === -1 ? '' : 's'} overdue` : n === 0 ? 'today' : `in ${n} day${n === 1 ? '' : 's'}`, `every ${x.every} d`, x.room, x.note].filter(Boolean).join(' · ')));
      c.append(t, btn('⏭', 'sm', () => store.put(Object.assign({}, x, { last: addDays(x.last || addDays(today(), -(x.every || 7)), 1) })), 'Snooze 1 day'), btn(tab === 'plant' ? '💧' : '✓', 'primary sm', () => { store.put(Object.assign({}, x, { last: today(), history: (x.history || []).concat(today()).slice(-60) })); HUB.activity.add('chore'); if (window.SND) SND.play('right'); }, tab === 'plant' ? 'Watered' : 'Done'));
      root.append(c);
    });
    const week = all.reduce((a, x) => a + (x.history || []).filter(d => d >= addDays(today(), -6)).length, 0);
    root.append(el('p', 'small muted', `This week: ${week} done ✓`));
  }

  function form(x0) {
    const d = $('#dlg'); d.textContent = ''; const plant = x0 ? x0.kind === 'plant' : tab === 'plant';
    const x = x0 ? Object.assign({}, x0) : { kind: plant ? 'plant' : 'chore', name: '', icon: plant ? '🪴' : '🧹', every: plant ? 7 : 7, room: '', last: '', history: [], note: '' };
    d.append(el('h2', '', x0 ? 'Edit' : plant ? '🌱 New plant' : '🧹 New chore'));
    const f = (l, n, v) => { n.value = v == null ? '' : v; const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f(plant ? 'Plant (e.g. Monstera)' : 'Chore', el('input'), x.name); name.maxLength = 60;
    const ic = f('Icon', el('input'), x.icon); ic.maxLength = 4; ic.style.width = '80px';
    const ev = f('Every … days', el('input'), x.every); ev.type = 'number'; ev.min = 1; ev.max = 365;
    const q = el('div', 'row'); [[1, 'daily'], [3, '3 d'], [7, 'weekly'], [14, '2 weeks'], [30, 'monthly']].forEach(([n, t]) => q.append(btn(t, 'sm', () => { ev.value = n; }))); d.append(q);
    const room = f('Room', el('input'), x.room); room.maxLength = 40;
    const last = f('Last done', el('input'), x.last); last.type = 'date';
    const note = f('Note', el('input'), x.note); note.maxLength = 100; note.placeholder = plant ? 'e.g. likes shade, mist the leaves' : '';
    const b = el('div', 'row');
    b.append(btn('Save', 'primary', () => { if (!name.value.trim()) return; Object.assign(x, { name: name.value.trim(), icon: ic.value.trim() || x.icon, every: HUB.clamp(+ev.value || 7, 1, 365), room: room.value.trim(), last: last.value, note: note.value.trim() }); store.put(x); d.close(); }));
    if (x0) b.append(btn('🗑', 'danger', () => { store.remove(x0.id); d.close(); }, 'Delete'));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal(); name.focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
})();
