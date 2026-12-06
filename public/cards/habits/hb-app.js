/*
 * ============================================================================
 *  hb-app.js – Habits card (load last)
 * ============================================================================
 *  A habit (synced: habits/habits.json): { id, name, icon, auto: '' | key of HUB.habitAuto,
 *                                          days: { 'YYYY-MM-DD': true }, archived }
 *  Done on a day = you ticked it OR its automatic rule is true (assets/hub-data.js → HUB.habitDone).
 *
 *  Layout (kept clean on purpose):
 *    • month bar  ‹ December 2026 › + “📊 Month summary”
 *    • compact rows – tick · icon + name · “12 of 6 days this month” · 🔥 streak · ▸
 *      tap a row to EXPAND it: the month as a calendar (tap a day to tick/untick), this month’s
 *      numbers, best streak, all-time total, the last 6 months and which weekdays you manage best
 *    • Month summary (its own screen): check-ins, average completion, best / weakest habit,
 *      a table per habit, each day’s completion, and the change from the month before.
 *      In the first days of a new month a banner points to last month’s summary.
 *  Functions: draw() · row(h) · detail(h) · summary(y, m) · monthStats(h, y, m) · edit(h) · toggle(h, day)
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('habits');
  const store = HUB.records('habits', 'habits/habits.json');
  const root = $('#hb');
  const ICONS = ['✅', '📚', '🏃', '💧', '🧘', '🍎', '😴', '✍️', '🎸', '🧹', '💊', '🚭', '📵', '🌱', '💪', '🙏'];
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const pad = n => String(n).padStart(2, '0');
  const dk = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const todayKey = () => HUB.data.dayKey();
  const now = new Date();
  let ym = { y: now.getFullYear(), m: now.getMonth() }, open = new Set(HUB.store.get('hbOpen', []) || []), view = 'list', ctx = null;

  function toggle(h, day) {
    h.days = Object.assign({}, h.days);
    if (h.days[day]) delete h.days[day]; else h.days[day] = true;
    if (!h.days[day] && h.auto && HUB.habitAuto[h.auto] && HUB.habitAuto[h.auto].test(day, ctx)) HUB.toast('This one is ticked automatically – the other card already counts it');
    store.put(h);
  }
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  /** days that count in a month: all days of past months, up to today in the current month, from the day the habit was made */
  function possibleDays(h, y, m) {
    const out = [], last = (y === now.getFullYear() && m === now.getMonth()) ? now.getDate() : daysIn(y, m);
    const start = h.created ? HUB.data.dayKey(h.created) : '0000';
    if (new Date(y, m, 1) > now) return out;
    for (let d = 1; d <= last; d++) { const k = dk(y, m, d); if (k >= start || h.days[k]) out.push(k); }
    return out;
  }
  function monthStats(h, y, m) {
    const days = possibleDays(h, y, m), done = days.filter(k => HUB.habitDone(h, k, ctx));
    let best = 0, run = 0; days.forEach(k => { if (HUB.habitDone(h, k, ctx)) { run++; best = Math.max(best, run); } else run = 0; });
    return { done: done.length, possible: days.length, pct: days.length ? Math.round(done.length / days.length * 100) : 0, best, doneKeys: new Set(done) };
  }
  const allTime = h => { const s = new Set(Object.keys(h.days || {})); return s.size; };
  const habits = () => store.all().filter(h => !h.archived).sort((a, b) => (a.created || 0) - (b.created || 0));
  const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });

  async function draw() {
    ctx = await HUB.habitContext();
    root.textContent = '';
    if (view === 'summary') return summary(ym.y, ym.m);
    const list = habits(), today = todayKey();
    const bar = el('div', 'mbar');
    bar.append(btn('‹', 'sm', () => { shift(-1); }, 'Previous month'), el('b', 'grow mname', monthName(ym.y, ym.m)), btn('›', 'sm', () => { shift(1); }, 'Next month'));
    root.append(bar);
    const acts = el('div', 'row'); acts.append(btn('+ New habit', 'primary', () => edit(null)), btn('📊 Month summary', '', () => { view = 'summary'; draw(); }));
    root.append(acts);
    if (now.getDate() <= 5 && list.length) {
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1), b = el('button', 'banner');
      b.type = 'button'; b.textContent = `📊 Your ${pm.toLocaleDateString([], { month: 'long' })} summary is ready – tap to see it`;
      b.onclick = () => { ym = { y: pm.getFullYear(), m: pm.getMonth() }; view = 'summary'; draw(); };
      root.append(b);
    }
    if (!list.length) {
      const e = el('div', 'empty'); e.append(el('div', 'big', '🔁'), el('p', '', 'Add a habit you want to keep every day. Some tick themselves – like “Study 30 minutes” from Study Timer or “Work out” from Fitness.'));
      const quick = el('div', 'row center');
      Object.entries(HUB.habitAuto).forEach(([k, a]) => quick.append(btn(`${a.icon} ${a.name}`, 'sm', () => { store.put({ name: a.name, icon: a.icon, auto: k, days: {} }); })));
      e.append(quick); root.append(e); return;
    }
    const doneToday = list.filter(h => HUB.habitDone(h, today, ctx)).length;
    const sum = el('div', 'today'); sum.append(el('span', '', `Today: ${doneToday} / ${list.length}`));
    const tb = el('div', 'bar grow'); const f = el('div'); f.style.width = (doneToday / list.length) * 100 + '%'; tb.append(f); sum.append(tb);
    root.append(sum);
    const box = el('div', 'hlist'); list.forEach(h => box.append(row(h))); root.append(box);
  }
  function shift(d) { const t = new Date(ym.y, ym.m + d, 1); if (t > now) return; ym = { y: t.getFullYear(), m: t.getMonth() }; draw(); }

  function row(h) {
    const today = todayKey(), done = HUB.habitDone(h, today, ctx), s = monthStats(h, ym.y, ym.m), isOpen = open.has(h.id);
    const w = el('div', 'hrow' + (isOpen ? ' open' : ''));
    const head = el('div', 'hhead');
    const tick = btn(done ? '✓' : '', 'tick' + (done ? ' on' : ''), () => toggle(h, today), (done ? 'Untick ' : 'Tick ') + h.name + ' for today');
    const main = el('button', 'hmain'); main.type = 'button'; main.setAttribute('aria-expanded', String(isOpen));
    const t = el('span', 'grow'); t.append(el('span', 'hn', `${h.icon || '✅'} ${h.name}`), el('span', 'hc', `${s.done} of ${s.possible} days in ${new Date(ym.y, ym.m, 1).toLocaleDateString([], { month: 'long' })}${h.auto ? ' · ⚡ auto' : ''}`));
    const streak = HUB.habitStreak(h, ctx);
    main.append(t, el('span', 'streak' + (streak ? ' hot' : ''), `🔥 ${streak}`), el('span', 'chev', isOpen ? '▾' : '▸'));
    main.onclick = () => { if (open.has(h.id)) open.delete(h.id); else open.add(h.id); HUB.store.set('hbOpen', [...open]); draw(); };
    head.append(tick, main);
    const mini = el('div', 'mini'); const mf = el('div'); mf.style.width = s.pct + '%'; mini.append(mf);
    w.append(head, mini);
    if (isOpen) w.append(detail(h, s));
    return w;
  }

  function detail(h, s) {
    const d = el('div', 'hdetail');
    // the month as a calendar (Monday first)
    const cal = el('div', 'mcal');
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(x => cal.append(el('span', 'wd', x)));
    const first = (new Date(ym.y, ym.m, 1).getDay() + 6) % 7;
    for (let i = 0; i < first; i++) cal.append(el('span', ''));
    for (let day = 1; day <= daysIn(ym.y, ym.m); day++) {
      const k = dk(ym.y, ym.m, day), future = new Date(k + 'T00:00') > now, on = HUB.habitDone(h, k, ctx);
      const c = el('button', 'cd' + (on ? ' on' : '') + (k === todayKey() ? ' today' : '') + (future ? ' fut' : ''), String(day));
      c.type = 'button'; c.disabled = future; c.setAttribute('aria-label', `${k}${on ? ', done' : ''}`);
      c.onclick = () => toggle(h, k);
      cal.append(c);
    }
    d.append(cal);
    const st = el('div', 'stats');
    [[`${s.done}/${s.possible}`, 'days this month'], [`${s.pct} %`, 'of the days'], [`${s.best}`, 'best streak this month'], [`${allTime(h)}`, 'ticked in total']]
      .forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    d.append(st);
    // last 6 months
    const six = el('div', 'six'); six.append(el('div', 'small muted', 'Last 6 months'));
    const bars = el('div', 'sbars');
    for (let k = 5; k >= 0; k--) {
      const t = new Date(ym.y, ym.m - k, 1), ms = monthStats(h, t.getFullYear(), t.getMonth());
      const c = el('div', 'sb'); const b = el('div', 'sbf'); b.style.height = Math.max(3, ms.pct) + '%'; b.title = `${ms.done} days · ${ms.pct} %`;
      c.append(el('span', 'small', String(ms.done)), b, el('span', 'small muted', t.toLocaleDateString([], { month: 'short' }))); bars.append(c);
    }
    six.append(bars); d.append(six);
    // weekdays (last 12 weeks)
    const wk = [0, 0, 0, 0, 0, 0, 0], wt = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 84; i++) { const t = new Date(Date.now() - i * 86400000), k = HUB.data.dayKey(t.getTime()), w = (t.getDay() + 6) % 7; wt[w]++; if (HUB.habitDone(h, k, ctx)) wk[w]++; }
    const wd = el('div', 'wdays'); wd.append(el('div', 'small muted', 'Best weekdays (last 12 weeks)'));
    const row = el('div', 'wrow');
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((n, i) => { const c = el('div', 'wc'); const p = Math.round(wk[i] / Math.max(1, wt[i]) * 100); const b = el('div', 'wcb'); b.style.opacity = String(0.15 + p / 100 * 0.85); c.append(b, el('span', 'small', n), el('span', 'small muted', p + '%')); row.append(c); });
    wd.append(row); d.append(wd);
    const r = el('div', 'row'); r.append(btn('✎ Edit', 'sm', () => edit(h))); if (h.auto) r.append(el('span', 'small muted', '⚡ ticks itself: ' + HUB.habitAuto[h.auto].name.toLowerCase()));
    d.append(r);
    return d;
  }

  /* ------------------------------ month summary ------------------------------ */
  function summary(y, m) {
    const list = habits();
    const top = el('div', 'mbar');
    top.append(btn('‹ Habits', 'sm', () => { view = 'list'; draw(); }), btn('‹', 'sm', () => shift(-1), 'Previous month'), el('b', 'grow mname', `📊 ${monthName(y, m)}`), btn('›', 'sm', () => shift(1), 'Next month'));
    root.append(top);
    if (!list.length) { root.append(el('p', 'muted', 'No habits yet.')); return; }
    const S = list.map(h => ({ h, s: monthStats(h, y, m) }));
    const pm = new Date(y, m - 1, 1), P = list.map(h => monthStats(h, pm.getFullYear(), pm.getMonth()));
    const checks = S.reduce((a, x) => a + x.s.done, 0), poss = S.reduce((a, x) => a + x.s.possible, 0), avg = poss ? Math.round(checks / poss * 100) : 0;
    const pChecks = P.reduce((a, x) => a + x.done, 0), pPoss = P.reduce((a, x) => a + x.possible, 0), pAvg = pPoss ? Math.round(pChecks / pPoss * 100) : 0;
    const best = S.slice().sort((a, b) => b.s.pct - a.s.pct)[0], weak = S.slice().sort((a, b) => a.s.pct - b.s.pct)[0];
    const st = el('div', 'stats');
    const delta = (a, b, u) => b || a ? (a > b ? ` ▲ ${a - b}${u}` : a < b ? ` ▼ ${b - a}${u}` : ' =') : '';
    [[String(checks), `check-ins${delta(checks, pChecks, '')}`], [`${avg} %`, `average completion${delta(avg, pAvg, ' %')}`], [`${best.h.icon || ''} ${best.s.pct} %`, `best: ${best.h.name}`], [`${weak.h.icon || ''} ${weak.s.pct} %`, `needs love: ${weak.h.name}`]]
      .forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    root.append(st);
    // table per habit
    const tp = el('div', 'panel'); tp.append(el('h2', '', 'Per habit'));
    const tbl = el('div', 'tbl');
    tbl.append(el('span', 'th', 'Habit'), el('span', 'th', 'Days'), el('span', 'th', '%'), el('span', 'th', 'Best run'), el('span', 'th', 'vs. last month'));
    S.forEach(({ h, s }, i) => {
      const d = s.pct - P[i].pct;
      tbl.append(el('span', 'tn', `${h.icon || '✅'} ${h.name}`), el('span', '', `${s.done}/${s.possible}`), el('span', '', `${s.pct} %`), el('span', '', `${s.best}`), el('span', d > 0 ? 'up' : d < 0 ? 'down' : 'muted', d > 0 ? `▲ ${d} %` : d < 0 ? `▼ ${-d} %` : '='));
    });
    tp.append(tbl); root.append(tp);
    // every day's completion
    const dp = el('div', 'panel'); dp.append(el('h2', '', 'Day by day'), el('p', 'small muted', 'Each square is a day – the darker, the more habits you finished.'));
    const grid = el('div', 'dgrid');
    for (let d = 1; d <= daysIn(y, m); d++) {
      const k = dk(y, m, d), counted = list.filter(h => possibleDays(h, y, m).includes(k)), done = counted.filter(h => HUB.habitDone(h, k, ctx)).length;
      const p = counted.length ? done / counted.length : 0, c = el('div', 'dsq', String(d));
      c.style.setProperty('--p', p.toFixed(2)); c.title = `${k}: ${done}/${counted.length}`; if (!counted.length) c.classList.add('none');
      grid.append(c);
    }
    dp.append(grid); root.append(dp);
    const msg = avg >= 80 ? '🏆 Fantastic month – keep the rhythm!' : avg >= 50 ? '👍 Solid month. Pick the weakest habit and make it smaller or easier next month.' : '🌱 A slow month – that’s okay. Start again with one habit you really want.';
    root.append(el('p', 'msg', msg));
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
  const focus = HUB.records('focus', 'focus/history.json'); focus.onChange(draw); focus.syncNow();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  draw();
  store.syncNow();
  window.HB = { monthStats: (h, y, m) => monthStats(h, y, m) };
})();
