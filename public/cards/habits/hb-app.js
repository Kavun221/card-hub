/*
 * ============================================================================
 *  hb-app.js – Habits card: daily habits, streaks and a 12-week calendar (load last)
 * ============================================================================
 *  A habit (synced: habits/habits.json): { id, name, icon, auto: '' | 'study30' | 'puzzle' | 'read' | 'focus',
 *                                          days: { 'YYYY-MM-DD': true }, archived }
 *  Done on a day = you ticked it, OR its automatic rule is true (assets/hub-data.js → HUB.habitDone):
 *    study30 ≥ 30 min in Study Timer · puzzle Daily puzzle solved in Mind Games ·
 *    read a book opened in the Library · focus a finished session in Focus
 *  draw() the list · calendar(h) 12 weeks × 7 days · edit(h) the form · toggle(h, day)
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('habits');
  const store = HUB.records('habits', 'habits/habits.json');
  const root = $('#hb');
  const ICONS = ['✅', '📚', '🏃', '💧', '🧘', '🍎', '😴', '✍️', '🎸', '🧹', '💊', '🚭', '📵', '🌱', '💪', '🙏'];
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const key = d => HUB.data.dayKey(Date.now() - d * 86400000);
  let ctx = null;

  function toggle(h, day) {
    h.days = Object.assign({}, h.days);
    if (h.days[day]) delete h.days[day]; else h.days[day] = true;
    if (!h.days[day] && h.auto && HUB.habitAuto[h.auto].test(day, ctx)) HUB.toast('This one is ticked automatically today – the other card already counts it');
    store.put(h);
  }

  async function draw() {
    ctx = await HUB.habitContext();
    root.textContent = '';
    const habits = store.all().filter(h => !h.archived).sort((a, b) => (a.created || 0) - (b.created || 0));
    const today = key(0);
    const top = el('div', 'row'); top.append(el('div', 'grow muted', new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })), btn('+ New habit', 'primary', () => edit(null)));
    root.append(top);
    if (!habits.length) {
      const e = el('div', 'empty'); e.append(el('div', 'big', '🔁'), el('p', '', 'Add a habit you want to keep every day. Some tick themselves – like “Study 30 minutes” from Study Timer.'));
      const quick = el('div', 'row center');
      Object.entries(HUB.habitAuto).forEach(([k, a]) => quick.append(btn(`${a.icon} ${a.name}`, 'sm', () => { store.put({ name: a.name, icon: a.icon, auto: k, days: {} }); })));
      e.append(quick); root.append(e); return;
    }
    const doneToday = habits.filter(h => HUB.habitDone(h, today, ctx)).length;
    const sum = el('div', 'panel sum'); sum.append(el('b', '', `${doneToday} / ${habits.length}`), el('span', 'muted', ' done today'));
    const bar = el('div', 'bar'); const f = el('div'); f.style.width = (doneToday / habits.length) * 100 + '%'; bar.append(f); sum.append(bar);
    root.append(sum);
    habits.forEach(h => {
      const p = el('div', 'panel habit');
      const head = el('div', 'hhead');
      const done = HUB.habitDone(h, today, ctx);
      const tick = btn(done ? '✓' : '', 'tick' + (done ? ' on' : ''), () => toggle(h, today));
      tick.setAttribute('aria-label', (done ? 'Untick ' : 'Tick ') + h.name);
      const name = el('div', 'grow'); name.append(el('div', 'hn', `${h.icon || '✅'} ${h.name}`));
      if (h.auto) name.append(el('div', 'small muted', '⚡ ticks itself: ' + HUB.habitAuto[h.auto].name.toLowerCase()));
      const streak = HUB.habitStreak(h, ctx);
      head.append(tick, name, el('span', 'streak' + (streak ? ' hot' : ''), `🔥 ${streak}`), btn('✎', 'sm', () => edit(h)));
      p.append(head, calendar(h));
      root.append(p);
    });
    root.append(el('p', 'muted small', 'Tap a day in a calendar to tick or untick it. Automatic habits count from the other cards on this device.'));
  }

  /** 12 weeks: columns = weeks (oldest left), rows = Monday…Sunday */
  function calendar(h) {
    const g = el('div', 'cal');
    const now = new Date(); const dow = (now.getDay() + 6) % 7;      // 0 = Monday
    const total = 11 * 7 + dow + 1;                                 // up to today
    let done30 = 0;
    for (let i = total - 1; i >= 0; i--) {
      const k = key(i);
      const d = HUB.habitDone(h, k, ctx);
      if (i < 30 && d) done30++;
      const c = el('button', 'day' + (d ? ' on' : '') + (i === 0 ? ' today' : '')); c.type = 'button';
      c.title = new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + (d ? ' ✓' : '');
      c.setAttribute('aria-label', c.title);
      c.onclick = () => toggle(h, k);
      g.append(c);
    }
    const wrap = el('div', 'calwrap'); wrap.append(g, el('div', 'small muted', `${done30} of the last 30 days`));
    return wrap;
  }

  function edit(h) {
    const d = $('#dlg'); d.textContent = '';
    const x = h ? Object.assign({}, h) : { name: '', icon: '✅', auto: '', days: {} };
    d.append(el('h2', '', h ? 'Edit habit' : 'New habit'));
    const name = el('input'); name.value = x.name; name.placeholder = 'e.g. Drink water, Walk 20 minutes'; name.maxLength = 60;
    const l = el('label', 'fld'); l.append(el('span', '', 'Habit'), name); d.append(l);
    d.append(el('div', 'fld', 'Icon'));
    const icons = el('div', 'icons');
    ICONS.forEach(i => { const b = btn(i, 'ic' + (x.icon === i ? ' on' : ''), () => { x.icon = i; icons.querySelectorAll('.ic').forEach(z => z.classList.toggle('on', z.textContent === i)); }); icons.append(b); });
    d.append(icons);
    const auto = el('select'); auto.append(new Option('No – I tick it myself', ''));
    Object.entries(HUB.habitAuto).forEach(([k, a]) => auto.append(new Option(`${a.icon} ${a.name}`, k)));
    auto.value = x.auto || '';
    const la = el('label', 'fld'); la.append(el('span', '', 'Tick automatically from another card?'), auto); d.append(la);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { if (!name.value.trim() && !auto.value) { HUB.toast('Give the habit a name'); return; } x.name = name.value.trim() || HUB.habitAuto[auto.value].name; x.auto = auto.value; store.put(x); d.close(); }), btn('Cancel', '', () => d.close()));
    if (h) r.append(btn('🗑 Delete', 'danger', () => { if (confirm(`Delete “${h.name}” and its history?`)) { store.remove(h.id); d.close(); } }));
    d.append(r); d.showModal(); name.focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  // fresh Focus sessions from your other devices (for the "One focus session" habit)
  const focus = HUB.records('focus', 'focus/history.json'); focus.onChange(draw); focus.syncNow();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  draw();
  store.syncNow();
})();
