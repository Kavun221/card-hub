/*
 * ============================================================================
 *  rf-app.js – Weekly reflection (load last)
 * ============================================================================
 *  One reflection per week (synced: reflect/weeks.json), id = the week's Monday 'YYYY-MM-DD':
 *    { id, rating: 1-5, good, improve, gratitude: ['', '', ''], goals: [{ text, done }], stats, at }
 *  stats = the week's numbers, saved with the reflection so old weeks keep them:
 *    { studyMin, habitPct, workouts, sleepH, mood }  (from Study Timer, Habits, Fitness, Sleep & mood)
 *  Last week's goals are shown at the top so you can tick them off – and the Coach card shows
 *  this week's open goals (RF.openGoals()).
 *  Screens: this week (form) · past weeks (rating line, cards) · a month of reflections.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('reflect');
  const store = HUB.records('reflect', 'reflect/weeks.json');
  const root = $('#rf');
  const STARS = ['😣', '😕', '😐', '🙂', '🤩'];
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const dk = t => HUB.data.dayKey(t);
  const monday = (t = Date.now()) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dk(d.getTime()); };
  const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return dk(d.getTime()); };
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  const nice = k => new Date(k + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' });
  // Sunday evening and Monday you reflect on the week that is ending; other days on the current week
  const currentWeek = () => { const d = new Date(); return (d.getDay() === 1 && d.getHours() < 18) ? addDays(monday(), -7) : monday(); };

  async function weekStats(mon) {
    const from = new Date(mon + 'T00:00').getTime(), to = from + 7 * 86400000, days = Array.from({ length: 7 }, (_, i) => addDays(mon, i)).filter(k => k <= dk());
    const studyMin = Math.round(HUB.data.studySecs(from, to) / 60);
    const ctx = await HUB.habitContext(), habits = rec('habits').filter(h => !h.archived);
    const poss = habits.length * days.length, done = habits.reduce((a, h) => a + days.filter(k => HUB.habitDone(h, k, ctx)).length, 0);
    const workouts = rec('fitness').filter(r => r.kind === 'workout' && r.date >= mon && r.date < addDays(mon, 7)).length;
    const sl = rec('sleep').filter(r => r.id >= mon && r.id < addDays(mon, 7)), av = k => { const v = sl.map(r => Number(r[k])).filter(Boolean); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : 0; };
    return { studyMin, habitPct: poss ? Math.round(done / poss * 100) : null, workouts, sleepH: av('hours'), mood: av('mood') };
  }

  async function draw() {
    root.textContent = '';
    const wk = currentWeek(), r = store.get(wk), prev = store.get(addDays(wk, -7));
    const head = el('div', 'panel');
    head.append(el('h2', '', `🪞 Week ${nice(wk)} – ${nice(addDays(wk, 6))}`));
    const s = await weekStats(wk), st = el('div', 'stats');
    [[`${Math.floor(s.studyMin / 60)} h ${s.studyMin % 60} m`, '📚 studied'], [s.habitPct == null ? '–' : s.habitPct + ' %', '🔁 habits done'], [String(s.workouts), '🏋️ workouts'], [s.sleepH ? s.sleepH + ' h' : '–', '😴 sleep (avg)'], [s.mood ? STARS[Math.round(s.mood) - 1] + ' ' + s.mood : '–', '🙂 mood (avg)']]
      .forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    head.append(st);
    if (r) {
      head.append(el('p', 'big-r', `${STARS[(r.rating || 3) - 1]} ${['A hard week', 'Not great', 'Okay', 'A good week', 'An amazing week'][(r.rating || 3) - 1]}`));
      if (r.good) head.append(el('p', '', '🌟 ' + r.good));
      if (r.improve) head.append(el('p', '', '🔧 ' + r.improve));
      head.append(btn('✎ Change', 'sm', () => form(wk, s)));
    } else head.append(el('p', 'muted', 'Take 3 minutes: how did this week go?'), btn('🪞 Reflect on this week', 'primary', () => form(wk, s)));
    root.append(head);
    // goals of this week (set last week) + goals for next week
    const goalsPanel = (title, w) => {
      if (!w || !(w.goals || []).length) return null;
      const p = el('div', 'panel'); p.append(el('h2', '', title));
      w.goals.forEach((g, i) => { const l = el('label', 'goal' + (g.done ? ' done' : '')); const c = el('input'); c.type = 'checkbox'; c.checked = !!g.done; c.onchange = () => { const goals = w.goals.map((x, j) => j === i ? Object.assign({}, x, { done: c.checked }) : x); store.put(Object.assign({}, w, { goals })); if (c.checked && window.SND) SND.play('right'); }; l.append(c, el('span', '', g.text)); p.append(l); });
      const n = w.goals.filter(g => g.done).length; p.append(el('p', 'small muted', `${n} of ${w.goals.length} done`));
      return p;
    };
    const a = goalsPanel('🎯 Goals you set for this week', prev); if (a) root.append(a);
    const b = goalsPanel('🎯 Your goals for next week', r); if (b) root.append(b);
    // past weeks
    const past = store.all().filter(x => x.id < wk).sort((x, y) => y.id.localeCompare(x.id));
    if (past.length) {
      const pp = el('div', 'panel'); pp.append(el('h2', '', '📜 Past weeks'));
      const line = el('div', 'rline');
      past.slice(0, 12).reverse().forEach(x => { const c = el('div', 'rc'); const d = el('div', 'rd'); d.style.bottom = ((x.rating || 3) - 1) / 4 * 100 + '%'; d.textContent = STARS[(x.rating || 3) - 1]; c.title = `${nice(x.id)}: ${x.rating}/5`; c.append(d); line.append(c); });
      pp.append(line);
      past.slice(0, 20).forEach(x => {
        const d = el('details', 'week'); d.append(el('summary', '', `${STARS[(x.rating || 3) - 1]} ${nice(x.id)} – ${nice(addDays(x.id, 6))}${x.goals && x.goals.length ? ` · 🎯 ${x.goals.filter(g => g.done).length}/${x.goals.length}` : ''}`));
        if (x.good) d.append(el('p', '', '🌟 ' + x.good)); if (x.improve) d.append(el('p', '', '🔧 ' + x.improve));
        const gr = (x.gratitude || []).filter(Boolean); if (gr.length) d.append(el('p', '', '🙏 ' + gr.join(' · ')));
        if (x.stats) d.append(el('p', 'small muted', `📚 ${x.stats.studyMin} min · 🔁 ${x.stats.habitPct == null ? '–' : x.stats.habitPct + ' %'} · 🏋️ ${x.stats.workouts} · 😴 ${x.stats.sleepH || '–'} h`));
        d.append(btn('✎', 'sm', () => form(x.id, x.stats), 'Edit'));
        pp.append(d);
      });
      root.append(pp);
    }
  }

  function form(wk, stats) {
    const d = $('#dlg'); d.textContent = '';
    const x = Object.assign({ id: wk, rating: 3, good: '', improve: '', gratitude: ['', '', ''], goals: [] }, store.get(wk) || {});
    d.append(el('h2', '', `🪞 Week ${nice(wk)}`));
    d.append(el('div', 'fld', 'How was your week?'));
    const rr = el('div', 'faces');
    STARS.forEach((f, i) => { const b = btn(f, 'face' + (x.rating === i + 1 ? ' on' : ''), () => { x.rating = i + 1; rr.querySelectorAll('.face').forEach((z, j) => z.classList.toggle('on', j === i)); }, `${i + 1} of 5`); rr.append(b); });
    d.append(rr);
    const ta = (label, val, ph) => { const t = el('textarea'); t.rows = 2; t.maxLength = 600; t.value = val; t.placeholder = ph; const w = el('label', 'fld'); w.append(el('span', '', label), t); d.append(w); return t; };
    const good = ta('🌟 What went well?', x.good, 'Finished the AZ-900 module, went to the gym 3 times…');
    const imp = ta('🔧 What could be better?', x.improve, 'Went to bed too late, skipped Norwegian…');
    d.append(el('div', 'fld', '🙏 Three things you are grateful for'));
    const gr = [0, 1, 2].map(i => { const t = el('input'); t.maxLength = 120; t.value = x.gratitude[i] || ''; t.placeholder = `${i + 1}.`; d.append(t); return t; });
    d.append(el('div', 'fld gap', '🎯 Goals for next week (up to 5)'));
    const goals = [0, 1, 2, 3, 4].map(i => { const t = el('input'); t.maxLength = 120; t.value = (x.goals[i] || {}).text || ''; t.placeholder = i === 0 ? 'e.g. 3 practice tests in Mock exam' : ''; d.append(t); return t; });
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      const isNew = !store.get(wk);
      x.good = good.value.trim(); x.improve = imp.value.trim(); x.gratitude = gr.map(t => t.value.trim());
      x.goals = goals.map((t, i) => ({ text: t.value.trim(), done: !!((x.goals[i] || {}).text === t.value.trim() && (x.goals[i] || {}).done) })).filter(g => g.text);
      x.stats = stats || x.stats; x.at = Date.now();
      store.put(x); if (isNew) HUB.activity.add('reflect'); d.close(); HUB.toast('Saved – have a great week ✨');
    }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
  window.RF = { monday, weekStats };
})();
