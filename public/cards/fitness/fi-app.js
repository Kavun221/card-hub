/*
 * ============================================================================
 *  fi-app.js – Fitness card (load last)
 * ============================================================================
 *  Synced records (fitness/log.json):
 *    workout  { id, kind:'workout', date, time, cat, mins, gym (went to the gym?), notes,
 *               exercises: [{ name, sets, reps, kg }], src: ''|'garmin' }
 *    day      { id: 'd-<date>-<device>', kind:'day', date, water (ml) }      what you tapped on this device
 *             { id: 'd-<date>-import', kind:'day', date, steps, water }      from Garmin CSV / Shortcut
 *    goals    { id:'goals', water (ml/day), glass (ml), steps (/day), perWeek (workouts), cats: [{ id, icon, name }] }
 *  A day's numbers: steps = the highest value found; water = the imported value or the sum of
 *  what you tapped on all devices, whichever is higher (FI.day).
 *  Screens: Today (water glasses, steps, today's workouts) · This week (goal, minutes per
 *  category, 8-week chart, streak) · History · ⚙ Goals & categories · ⇩ Import (Garmin / Shortcut)
 *  XP: 15 per workout + 1 per 2 minutes; +5 for reaching the water goal and +5 for the step goal.
 *  The Habits card can tick "Workout", "Water goal" and "Step goal" by itself.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('fitness');
  const store = FI.store = HUB.records('fitness', 'fitness/log.json');
  const root = $('#fi');
  const DAY = 86400000;
  const CATS = [{ id: 'strength', icon: '💪', name: 'Strength' }, { id: 'cardio', icon: '🏃', name: 'Cardio' }, { id: 'mobility', icon: '🧘', name: 'Mobility / yoga' }, { id: 'sports', icon: '⚽', name: 'Sports' },
    { id: 'walk', icon: '🚶', name: 'Walk / hike' }, { id: 'cycling', icon: '🚴', name: 'Cycling' }, { id: 'swim', icon: '🏊', name: 'Swimming' }, { id: 'other', icon: '➕', name: 'Other' }];
  const goals = () => Object.assign({ water: 2500, glass: 250, steps: 8000, perWeek: 3, cats: CATS }, store.get('goals') || {});
  const cat = id => goals().cats.find(c => c.id === id) || CATS.find(c => c.id === id) || { id, icon: '•', name: id };
  const today = () => HUB.data.dayKey();
  const device = () => { let d = HUB.store.get('deviceId', ''); if (!d) { d = HUB.newId(); HUB.store.set('deviceId', d); } return d; };
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  let view = 'today';

  FI.day = date => {
    const recs = store.all().filter(r => r.kind === 'day' && r.date === date);
    const imp = recs.find(r => r.id.endsWith('-import')) || {};
    const tapped = recs.filter(r => !r.id.endsWith('-import')).reduce((a, r) => a + (r.water || 0), 0);
    return { steps: Math.max(0, ...recs.map(r => r.steps || 0)), water: Math.max(imp.water || 0, tapped), tapped };
  };
  FI.addWater = (date, ml) => { const id = `d-${date}-${device()}`; const r = Object.assign({ id, kind: 'day', date, water: 0 }, store.get(id) || {}); r.water = Math.max(0, Math.min(20000, (r.water || 0) + ml)); store.put(r); };
  FI.setImported = (date, v) => { const id = `d-${date}-import`; store.put(Object.assign({ id, kind: 'day', date }, store.get(id) || {}, v)); };
  const workouts = () => store.all().filter(r => r.kind === 'workout').sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  const monday = (off = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7); return d; };
  const inWeek = (w, off = 0) => { const a = HUB.data.dayKey(monday(off).getTime()), b = HUB.data.dayKey(monday(off).getTime() + 6 * DAY); return w.date >= a && w.date <= b; };
  function weekStreak() { const g = goals(); let n = 0; for (let k = 0; k > -200; k--) { const c = workouts().filter(w => inWeek(w, k)).length; if (c >= g.perWeek) n++; else if (k < 0) break; } return n; }

  function draw() {
    root.textContent = '';
    const tabs = el('div', 'chips tabs');
    [['today', '📅 Today'], ['week', '📊 Week'], ['history', '🗂️ History'], ['import', '⇩ Garmin & phone']].forEach(([k, t]) => { const c = el('button', 'chip' + (view === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { view = k; draw(); }; tabs.append(c); });
    tabs.append(btn('⚙', 'sm', settings, 'Goals & categories'));
    root.append(tabs);
    ({ today: drawToday, week: drawWeek, history: drawHistory, import: drawImport })[view]();
  }

  function drawToday() {
    const g = goals(), d = FI.day(today());
    // water
    const wp = el('div', 'panel water');
    const glasses = Math.round(d.water / g.glass), goalG = Math.ceil(g.water / g.glass);
    const h = el('div', 'row'); h.append(el('h2', 'grow', `💧 Water · ${(d.water / 1000).toFixed(2).replace(/0$/, '')} of ${g.water / 1000} L`), btn('−', 'sm', () => FI.addWater(today(), -g.glass), 'One glass less'), btn(`+ ${g.glass} ml`, 'primary', () => { FI.addWater(today(), g.glass); if (window.SND) SND.play(d.water + g.glass >= g.water && d.water < g.water ? 'win' : 'tap'); }, 'Add a glass'));
    wp.append(h);
    const gl = el('div', 'glasses');
    for (let i = 0; i < Math.max(goalG, glasses); i++) gl.append(el('span', 'gls' + (i < glasses ? ' full' : ''), i < glasses ? '🥛' : '◻️'));
    wp.append(gl);
    if (d.water >= g.water) wp.append(el('div', 'ok', '✓ Water goal reached – well done! +5 XP'));
    root.append(wp);
    // steps
    const sp = el('div', 'panel');
    const sh = el('div', 'row'); sh.append(el('h2', 'grow', `👟 Steps · ${d.steps.toLocaleString()} / ${g.steps.toLocaleString()}`));
    const si = el('input'); si.type = 'number'; si.min = 0; si.max = 200000; si.placeholder = 'steps today'; si.setAttribute('aria-label', 'Steps today'); si.className = 'num';
    sh.append(si, btn('Save', 'sm', () => { const v = Math.round(Number(si.value)); if (!(v >= 0 && v <= 200000)) return HUB.toast('Write the number of steps'); FI.setImported(today(), { steps: v }); HUB.toast('Steps saved'); }));
    sp.append(sh);
    const bar = el('div', 'bar big'); const f = el('div'); f.style.width = Math.min(100, d.steps / g.steps * 100) + '%'; bar.append(f); sp.append(bar);
    sp.append(el('p', 'small muted', 'Tip: let an iPhone Shortcut send your Garmin/Health steps automatically – see “⇩ Garmin & phone”.'));
    root.append(sp);
    // workouts today
    const wk = el('div', 'panel');
    const wh = el('div', 'row'); wh.append(el('h2', 'grow', '🏋️ Workouts today'), btn('+ Workout', 'primary', () => edit(null))); wk.append(wh);
    const quick = el('div', 'chips'); goals().cats.slice(0, 6).forEach(c => { const b = el('button', 'chip', `${c.icon} ${c.name}`); b.type = 'button'; b.onclick = () => edit(null, c.id); quick.append(b); }); wk.append(quick);
    const list = workouts().filter(w => w.date === today());
    if (!list.length) wk.append(el('p', 'muted', 'No workout logged today yet.'));
    list.forEach(w => wk.append(row(w)));
    root.append(wk);
    const st = el('div', 'stats');
    const thisWeek = workouts().filter(w => inWeek(w));
    [[`${thisWeek.length}/${g.perWeek}`, 'workouts this week'], [thisWeek.reduce((a, w) => a + w.mins, 0) + ' min', 'trained this week'], [`🔥 ${weekStreak()}`, 'weeks in a row on goal'], [thisWeek.filter(w => w.gym).length, 'gym visits this week']]
      .forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', String(v)), el('span', '', k)); st.append(s); });
    root.append(st);
  }

  const row = w => {
    const c = cat(w.cat), r = el('div', 'wrow');
    const t = el('div', 'grow'); t.append(el('div', 'wt', `${c.icon} ${c.name} · ${w.mins} min${w.gym ? ' · 🏢 gym' : ''}${w.src === 'garmin' ? ' · ⌚ Garmin' : ''}`));
    const sub = [w.date !== today() ? new Date(w.date + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '', w.time, w.notes].filter(Boolean).join(' · ');
    if (sub) t.append(el('div', 'small muted', sub));
    if ((w.exercises || []).length) t.append(el('div', 'small', w.exercises.map(x => `${x.name}${x.sets ? ` ${x.sets}×${x.reps || '?'}` : ''}${x.kg ? ` @ ${x.kg} kg` : ''}`).join(' · ')));
    r.append(t, btn('✎', 'sm', () => edit(w), 'Edit'));
    return r;
  };

  function drawWeek() {
    const g = goals(), list = workouts().filter(w => inWeek(w)), byCat = {};
    list.forEach(w => { byCat[w.cat] = (byCat[w.cat] || 0) + w.mins; });
    const p = el('div', 'panel'); p.append(el('h2', '', `This week: ${list.length} of ${g.perWeek} workouts`));
    const bar = el('div', 'bar big'); const f = el('div'); f.style.width = Math.min(100, list.length / g.perWeek * 100) + '%'; bar.append(f); p.append(bar);
    const days = el('div', 'wdays');
    for (let i = 0; i < 7; i++) {
      const k = HUB.data.dayKey(monday().getTime() + i * DAY), dw = list.filter(w => w.date === k), d = FI.day(k);
      const c = el('div', 'wd' + (dw.length ? ' on' : '') + (k === today() ? ' today' : ''));
      c.append(el('b', '', new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short' })), el('div', 'ic', dw.map(w => cat(w.cat).icon).join('') || '·'), el('div', 'small muted', `${d.steps ? Math.round(d.steps / 1000) + 'k 👟' : ''}${d.water >= g.water ? ' 💧' : ''}`));
      days.append(c);
    }
    p.append(days); root.append(p);
    const cp = el('div', 'panel'); cp.append(el('h2', '', 'Minutes per category'));
    const max = Math.max(1, ...Object.values(byCat));
    Object.entries(byCat).sort((a, b) => b[1] - a[1]).forEach(([k, m]) => { const r = el('div', 'crow'); const b = el('div', 'bar grow'); const ff = el('div'); ff.style.width = (m / max * 100) + '%'; b.append(ff); r.append(el('span', '', `${cat(k).icon} ${cat(k).name}`), b, el('span', 'small muted', m + ' min')); cp.append(r); });
    if (!list.length) cp.append(el('p', 'muted', 'No workouts this week yet.'));
    root.append(cp);
    const tp = el('div', 'panel'); tp.append(el('h2', '', 'Last 8 weeks (minutes)'));
    const ch = el('div', 'chart8'); const vals = [];
    for (let k = -7; k <= 0; k++) vals.push([monday(k), workouts().filter(w => inWeek(w, k)).reduce((a, w) => a + w.mins, 0)]);
    const mx = Math.max(1, ...vals.map(v => v[1]));
    vals.forEach(([d, v]) => { const c = el('div', 'c8'); const b = el('div', 'b8'); b.style.height = Math.max(2, v / mx * 100) + '%'; b.title = `${v} min`; c.append(el('span', 'small', String(v)), b, el('span', 'small muted', d.toLocaleDateString([], { day: 'numeric', month: 'short' }))); ch.append(c); });
    tp.append(ch); root.append(tp);
    stepChallenge();
  }

  /** 🚶 weekly step challenge: a weekly target (synced as the goals record's stepWeek), this week's
   *  total, the last 8 weeks ✓/✗, weeks in a row and badges at 3, 5, 10 and 25 weeks */
  function stepChallenge() {
    const g = goals(), target = g.stepWeek || 50000;
    const weekSteps = k => { let n = 0; for (let i = 0; i < 7; i++) n += FI.day(HUB.data.dayKey(monday(k).getTime() + i * DAY)).steps || 0; return n; };
    const now = weekSteps(0), weeks = []; for (let k = -7; k <= 0; k++) weeks.push([monday(k), weekSteps(k)]);
    let run = 0; for (let k = -1; k > -60; k--) { if (weekSteps(k) >= target) run++; else break; } if (now >= target) run++;
    const p = el('div', 'panel stepc'); p.append(el('h2', '', `🚶 Step challenge: ${Math.round(target / 1000)}k a week`));
    const bar = el('div', 'bar big'); const f = el('div'); f.style.width = Math.min(100, now / target * 100) + '%'; bar.append(f);
    const leftDays = 7 - ((new Date().getDay() + 6) % 7);
    p.append(bar, el('p', '', now >= target ? `🏆 Done this week – ${now.toLocaleString()} steps!` : `${now.toLocaleString()} of ${target.toLocaleString()} – about ${Math.ceil((target - now) / Math.max(1, leftDays)).toLocaleString()} a day for the rest of the week.`));
    const row = el('div', 'wks'); weeks.forEach(([d, v]) => row.append(el('span', 'wk' + (v >= target ? ' ok' : ''), v >= target ? '✓' : String(Math.round(v / 1000)) + 'k'))); p.append(row);
    const BADGES = [[3, '🥉'], [5, '🥈'], [10, '🥇'], [25, '🏅']];
    p.append(el('p', 'small', `🔥 ${run} week${run === 1 ? '' : 's'} in a row · ${BADGES.map(([n, i]) => (run >= n ? i : '▫️') + ' ' + n).join('  ')}`));
    const r = el('div', 'row'); [35000, 50000, 70000, 100000].forEach(n => r.append(btn(`${n / 1000}k`, 'sm' + (n === target ? ' primary' : ''), () => { store.put(Object.assign({}, store.get('goals') || {}, { id: 'goals', kind: 'goals', stepWeek: n })); })));
    p.append(r); root.append(p);
  }

  function drawHistory() {
    const p = el('div', 'panel'); p.append(el('h2', '', 'All workouts'));
    const all = workouts();
    if (!all.length) p.append(el('p', 'muted', 'Nothing logged yet.'));
    all.slice(0, 200).forEach(w => p.append(row(w)));
    root.append(p);
  }

  function drawImport() {
    const p = el('div', 'panel'); p.append(el('h2', '', '⌚ Import from Garmin Connect'));
    p.append(el('p', 'small muted', 'Garmin only gives direct access to approved companies, so Card Hub can’t sync with Garmin by itself. Instead: export a CSV and import it here (importing the same file twice is fine).'));
    const ol = el('ol', 'small'); ['Garmin Connect on the web → Activities → All activities → Export CSV (bottom of the list).', 'For steps: Reports → Steps → export CSV (or a Health app export with a “Steps” column).', 'Choose the file below.'].forEach(t => ol.append(el('li', '', t)));
    p.append(ol);
    const fi = el('input'); fi.type = 'file'; fi.accept = '.csv,text/csv'; fi.setAttribute('aria-label', 'CSV file'); fi.id = 'fiCsv';
    fi.onchange = async () => { const f = fi.files[0]; if (!f) return; if (f.size > 20 * 1048576) return HUB.toast('File too large'); const r = FI.importCSV(await f.text()); fi.value = ''; HUB.toast(`Imported ${r.workouts} workouts, ${r.days} days (${r.skipped} skipped)`); };
    p.append(fi); root.append(p);
    const s = el('div', 'panel'); s.append(el('h2', '', '📱 Automatic steps from your iPhone'));
    s.append(el('p', 'small muted', 'Garmin Connect can write your steps to Apple Health. An iPhone Shortcut can then send them to Card Hub every evening:'));
    const base = location.origin + location.pathname;
    const ol2 = el('ol', 'small');
    ['Garmin Connect app → More → Settings → Connected Apps → Apple Health → turn on Steps.', 'Shortcuts app → Automation → New → Time of Day (e.g. 21:30) → Run immediately.', 'Add “Find Health Samples”: Steps, today → “Calculate Statistics”: Sum.', `Add “Open URLs”: ${base}?add=steps&value=[the sum]`, 'Done – Card Hub opens briefly and saves the steps. (Water works too: ?add=water&value=250)'].forEach(t => ol2.append(el('li', '', t)));
    s.append(ol2);
    const i = el('input'); i.readOnly = true; i.value = `${base}?add=steps&value=8000`; i.className = 'mono'; s.append(i);
    root.append(s);
  }

  function edit(w0, catId) {
    const d = $('#dlg'); d.textContent = '';
    const x = w0 ? JSON.parse(JSON.stringify(w0)) : { kind: 'workout', date: today(), time: new Date().toTimeString().slice(0, 5), cat: catId || 'strength', mins: 45, gym: true, notes: '', exercises: [] };
    d.append(el('h2', '', w0 ? 'Edit workout' : 'New workout'));
    const chips = el('div', 'chips'); goals().cats.forEach(c => { const b = el('button', 'chip' + (x.cat === c.id ? ' on' : ''), `${c.icon} ${c.name}`); b.type = 'button'; b.onclick = () => { x.cat = c.id; chips.querySelectorAll('.chip').forEach(z => z.classList.remove('on')); b.classList.add('on'); }; chips.append(b); });
    d.append(chips);
    const r1 = el('div', 'row'); d.append(r1);
    const g = (label, i) => { const w = el('label', 'fld grow'); w.append(el('span', '', label), i); r1.append(w); return i; };
    const date = g('Date', el('input')); date.type = 'date'; date.value = x.date;
    const time = g('Time', el('input')); time.type = 'time'; time.value = x.time || '';
    const mins = g('Minutes', el('input')); mins.type = 'number'; mins.min = 1; mins.max = 600; mins.value = x.mins;
    const quick = el('div', 'chips'); [15, 30, 45, 60, 90].forEach(m => { const b = el('button', 'chip', m + ' min'); b.type = 'button'; b.onclick = () => { mins.value = m; }; quick.append(b); }); d.append(quick);
    const gym = el('label', 'tgl'); const gc = el('input'); gc.type = 'checkbox'; gc.checked = !!x.gym; gym.append(gc, el('span', '', '🏢 At the gym')); d.append(gym);
    const notes = el('input'); notes.maxLength = 200; notes.value = x.notes || ''; notes.placeholder = 'Notes (optional) – e.g. legs day, 5 km'; const nw = el('label', 'fld'); nw.append(el('span', '', 'Notes'), notes); d.append(nw);
    d.append(el('div', 'small muted', 'Exercises (optional)'));
    const exBox = el('div'); d.append(exBox);
    const exRow = ex => { const r = el('div', 'exrow'); const n = el('input'); n.placeholder = 'Exercise'; n.value = ex.name || ''; n.maxLength = 60; const s = el('input'); s.type = 'number'; s.placeholder = 'sets'; s.value = ex.sets || ''; const rp = el('input'); rp.type = 'number'; rp.placeholder = 'reps'; rp.value = ex.reps || ''; const kg = el('input'); kg.type = 'number'; kg.step = '0.5'; kg.placeholder = 'kg'; kg.value = ex.kg || ''; r.append(n, s, rp, kg, btn('✕', 'sm', () => r.remove(), 'Remove')); exBox.append(r); };
    (x.exercises || []).forEach(exRow);
    d.append(btn('+ Exercise', 'sm', () => exRow({})));
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      const m = Math.round(Number(mins.value)); if (!(m >= 1 && m <= 600)) return HUB.toast('Minutes: 1–600');
      x.exercises = [...exBox.querySelectorAll('.exrow')].map(z => { const i = z.querySelectorAll('input'); return { name: i[0].value.trim(), sets: Number(i[1].value) || 0, reps: Number(i[2].value) || 0, kg: Number(i[3].value) || 0 }; }).filter(e => e.name).slice(0, 30);
      Object.assign(x, { date: date.value || today(), time: time.value, mins: m, gym: gc.checked, notes: notes.value.trim() });
      d.close(); store.put(x); if (!w0 && window.SND) SND.play('win'); if (!w0) HUB.toast(`💪 Workout saved – +${15 + Math.floor(m / 2)} XP`);
    }), btn('Cancel', '', () => d.close()));
    if (w0) r.append(btn('🗑', 'danger', () => { if (confirm('Delete this workout?')) { d.close(); store.remove(w0.id); } }));
    d.append(r); d.showModal();
  }

  function settings() {
    const d = $('#dlg'); d.textContent = ''; const g = goals();
    d.append(el('h2', '', '⚙ Goals & categories'));
    const f = (label, v, min, max) => { const w = el('label', 'fld'); const i = el('input'); i.type = 'number'; i.min = min; i.max = max; i.value = v; w.append(el('span', '', label), i); d.append(w); return i; };
    const water = f('Water per day (ml)', g.water, 250, 10000), glass = f('One glass (ml)', g.glass, 50, 1000), steps = f('Steps per day', g.steps, 500, 100000), pw = f('Workouts per week', g.perWeek, 1, 14);
    d.append(el('div', 'small muted', 'Categories (icon + name, one per line)'));
    const ta = el('textarea'); ta.rows = 8; ta.value = g.cats.map(c => `${c.icon} ${c.name}`).join('\n'); d.append(ta);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      const lines = ta.value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 20);
      const cats = lines.map(l => { const m = l.match(/^(\S+)\s+(.+)$/); const icon = m && !/[a-z0-9]/i.test(m[1]) ? m[1] : '•', name = m && icon !== '•' ? m[2] : l; const old = g.cats.find(c => c.name === name) || CATS.find(c => c.name === name); return { id: old ? old.id : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) || HUB.newId(), icon, name: name.slice(0, 30) }; });
      d.close(); store.put(Object.assign({ id: 'goals', kind: 'goals' }, g, { water: HUB.clamp(Number(water.value) || 2500, 250, 10000), glass: HUB.clamp(Number(glass.value) || 250, 50, 1000), steps: HUB.clamp(Number(steps.value) || 8000, 500, 100000), perWeek: HUB.clamp(Number(pw.value) || 3, 1, 14), cats: cats.length ? cats : CATS }));
    }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#dlg').open) draw(); });
  const msg = FI.fromLink(); if (msg) HUB.toast(msg);
  draw();
  store.syncNow();
})();
