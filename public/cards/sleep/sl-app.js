/*
 * ============================================================================
 *  sl-app.js – Sleep & mood (load last)
 * ============================================================================
 *  One check-in per day (synced: sleep/log.json), id = the date the night ENDED ('YYYY-MM-DD'):
 *    { id, bed: '23:15', wake: '07:00', hours: 7.75, quality: 1-5, mood: 1-5, energy: 1-5, tags: [], note }
 *  hours is worked out from bed → wake (crossing midnight), or typed in by hand.
 *
 *  Screens: today's check-in (big emoji buttons, quick) · the last 7 / 30 days as bars
 *  (sleep hours, mood line) · averages · simple insights: “on nights with 7 h+ your mood is 0.8 higher”.
 *  📈 Trends: sleep hours, sleep quality, mood and focus minutes (Study Timer / Focus via
 *  HUB.data.studySecs) as lines on one time axis, with “after good nights you focus N min more”.
 *  SL.hours(bed, wake) · SL.avg(list, key) · SL.insights(list) are exported for tests and other cards
 *  (Weekly reflection and the Coach read the log via HUB.records('sleep')).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('sleep');
  const store = HUB.records('sleep', 'sleep/log.json');
  const root = $('#sl');
  const FACES = { mood: ['😞', '🙁', '😐', '🙂', '😄'], quality: ['😫', '😪', '😐', '😌', '🌟'], energy: ['🪫', '😮‍💨', '🙂', '⚡', '🚀'] };
  const NAMES = { quality: 'Sleep quality', mood: 'Mood', energy: 'Energy' };
  const TAGS = ['☕ late coffee', '📱 screen in bed', '🏋️ workout', '🍷 alcohol', '😰 stress', '🤒 sick', '🌙 nap', '📚 exam day'];
  let range = 7;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const hours = (bed, wake) => { if (!/^\d\d:\d\d$/.test(bed || '') || !/^\d\d:\d\d$/.test(wake || '')) return 0; const m = s => +s.slice(0, 2) * 60 + +s.slice(3); let d = m(wake) - m(bed); if (d <= 0) d += 1440; return Math.round(d / 15) / 4; };
  const avg = (list, k) => { const v = list.map(r => Number(r[k])).filter(n => n > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const dayKey = t => HUB.data.dayKey(t);
  const lastDays = n => { const out = []; for (let i = n - 1; i >= 0; i--) out.push(dayKey(Date.now() - i * 86400000)); return out; };
  function insights(list) {
    const out = [], full = list.filter(r => r.hours && r.mood);
    if (full.length >= 5) {
      const good = full.filter(r => r.hours >= 7), bad = full.filter(r => r.hours < 7);
      if (good.length >= 2 && bad.length >= 2) { const d = avg(good, 'mood') - avg(bad, 'mood'); if (Math.abs(d) >= 0.3) out.push(d > 0 ? `🙂 After 7 h+ of sleep your mood is ${d.toFixed(1)} points higher.` : `🤔 Interesting: your mood is ${(-d).toFixed(1)} higher on shorter nights.`); }
    }
    TAGS.forEach(t => { const w = list.filter(r => (r.tags || []).includes(t) && r.quality), wo = list.filter(r => !(r.tags || []).includes(t) && r.quality); if (w.length >= 3 && wo.length >= 3) { const d = avg(w, 'quality') - avg(wo, 'quality'); if (d <= -0.5) out.push(`${t.split(' ')[0]} Nights with “${t.slice(t.indexOf(' ') + 1)}” sleep ${(-d).toFixed(1)} worse.`); if (d >= 0.5) out.push(`${t.split(' ')[0]} Nights after “${t.slice(t.indexOf(' ') + 1)}” sleep ${d.toFixed(1)} better.`); } });
    const beds = list.map(r => r.bed).filter(Boolean).map(s => { let m = +s.slice(0, 2) * 60 + +s.slice(3); if (m < 720) m += 1440; return m; });
    if (beds.length >= 5) { const mean = beds.reduce((a, b) => a + b, 0) / beds.length, sd = Math.sqrt(beds.reduce((a, b) => a + (b - mean) ** 2, 0) / beds.length); out.push(sd > 60 ? `🕰 Your bedtime moves around by about ${Math.round(sd)} minutes – a steadier bedtime usually helps sleep quality.` : '🕰 Your bedtime is nice and steady.'); }
    return out;
  }

  function draw() {
    root.textContent = '';
    const today = dayKey(Date.now()), r = store.get(today);
    // today
    const p = el('div', 'panel');
    p.append(el('h2', '', r ? '✓ Today’s check-in' : 'How did you sleep last night?'));
    if (r) {
      const s = el('div', 'stats');
      [[`${r.hours || '–'} h`, `${r.bed || '?'} → ${r.wake || '?'}`], [FACES.quality[(r.quality || 3) - 1], NAMES.quality], [FACES.mood[(r.mood || 3) - 1], NAMES.mood], [FACES.energy[(r.energy || 3) - 1], NAMES.energy]].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); s.append(x); });
      p.append(s, btn('✎ Change', 'sm', () => form(today)));
    } else p.append(btn('😴 Check in now', 'primary', () => form(today)));
    root.append(p);
    // charts
    const list = store.all();
    const cp = el('div', 'panel');
    const ch = el('div', 'chips');
    [[7, 'Week'], [30, 'Month'], [90, '3 months']].forEach(([n, t]) => { const c = el('button', 'chip' + (range === n ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { range = n; draw(); }; ch.append(c); });
    cp.append(ch);
    const days = lastDays(range), rows = days.map(k => store.get(k)).filter(Boolean);
    const chart = el('div', 'chart' + (range > 30 ? ' dense' : ''));
    days.forEach(k => {
      const x = store.get(k), col = el('div', 'col');
      const b = el('div', 'hb'); b.style.height = x && x.hours ? Math.min(100, x.hours / 11 * 100) + '%' : '0'; if (x && x.hours && x.hours < 6) b.classList.add('low');
      const m = el('div', 'mdot'); if (x && x.mood) { m.style.bottom = (x.mood - 1) / 4 * 100 + '%'; m.textContent = FACES.mood[x.mood - 1]; } else m.hidden = true;
      col.title = x ? `${k}: ${x.hours || '?'} h · mood ${x.mood || '?'}/5` : `${k}: no check-in`;
      col.append(b, m);
      if (range <= 30 && (range === 7 || new Date(k).getDate() % 5 === 1)) col.append(el('span', 'lbl', range === 7 ? new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short' }) : String(new Date(k).getDate())));
      chart.append(col);
    });
    cp.append(chart, el('p', 'small muted', 'Bars = hours of sleep (the line is 8 h) · faces = mood.'));
    const st = el('div', 'stats');
    [[avg(rows, 'hours').toFixed(1) + ' h', 'average sleep'], [avg(rows, 'quality').toFixed(1) + ' / 5', 'quality'], [avg(rows, 'mood').toFixed(1) + ' / 5', 'mood'], [avg(rows, 'energy').toFixed(1) + ' / 5', 'energy'], [`${rows.length}/${range}`, 'days checked in']]
      .forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    cp.append(st);
    root.append(cp);
    root.append(trends(days));
    const ins = insights(list.filter(x => x.id >= days[0] || range < 30 && x.id >= lastDays(60)[0]));
    const ip = el('div', 'panel'); ip.append(el('h2', '', '💡 What your data says'));
    if (ins.length) ins.forEach(t => ip.append(el('p', '', t))); else ip.append(el('p', 'muted', 'Check in for about a week and Cardex will spot patterns between sleep, mood and your days.'));
    root.append(ip);
    // history
    const hp = el('details', 'panel'); hp.append(el('summary', '', `📜 All check-ins (${list.length})`));
    list.sort((a, b) => b.id.localeCompare(a.id)).slice(0, 60).forEach(x => { const row = el('button', 'hist'); row.type = 'button'; row.textContent = `${new Date(x.id + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} · ${x.hours || '?'} h · ${FACES.quality[(x.quality || 3) - 1]} ${FACES.mood[(x.mood || 3) - 1]} ${FACES.energy[(x.energy || 3) - 1]}${x.note ? ' · ' + x.note.slice(0, 40) : ''}`; row.onclick = () => form(x.id); hp.append(row); });
    root.append(hp);
  }

  /** 📈 four small lines on one time axis: sleep hours, quality, mood, focus minutes */
  function trends(days) {
    const focusMin = k => { try { const t0 = new Date(k + 'T00:00').getTime(); return Math.round((HUB.data.studySecs(t0, t0 + 86400000) || 0) / 60); } catch { return 0; } };
    const rows = days.map(k => { const x = store.get(k) || {}; return { k, hours: x.hours || null, quality: x.quality || null, mood: x.mood || null, focus: focusMin(k) }; });
    const p = el('div', 'panel'); p.append(el('h2', '', '📈 Trends – sleep, mood & focus'));
    const W = 600, H = 56, n = rows.length;
    const line = (key, max, color, label, fmt) => {
      const wrap = el('div', 'tr-row'); wrap.append(el('span', 'tr-lbl', label));
      const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.classList.add('tr-svg');
      let d = '', pen = false;
      rows.forEach((r, i) => { const v = r[key]; const x = n > 1 ? i / (n - 1) * W : W / 2; if (v == null || (key === 'focus' && v === 0 && !r.hours)) { pen = false; return; } const y = H - 4 - Math.min(1, v / max) * (H - 8); d += `${pen ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)} `; pen = true; });
      const path = document.createElementNS(ns, 'path'); path.setAttribute('d', d.trim()); path.setAttribute('fill', 'none'); path.setAttribute('stroke', color); path.setAttribute('stroke-width', '2.5'); path.setAttribute('stroke-linejoin', 'round'); path.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(path);
      const vals = rows.map(r => r[key]).filter(v => v != null && (key !== 'focus' || v > 0));
      const av = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      wrap.append(svg, el('span', 'tr-val', vals.length ? fmt(av) : '–'));
      return wrap;
    };
    p.append(line('hours', 11, '#4dabf7', '😴 Sleep', v => v.toFixed(1) + ' h'), line('quality', 5, '#9775fa', '🌟 Quality', v => v.toFixed(1) + '/5'), line('mood', 5, '#ffa94d', '🙂 Mood', v => v.toFixed(1) + '/5'), line('focus', Math.max(60, ...rows.map(r => r.focus)), '#51cf66', '🎯 Focus', v => Math.round(v) + ' min'));
    p.append(el('p', 'small muted', 'Averages on the right · focus = minutes in Study Timer and Focus that day.'));
    const good = rows.filter(r => r.hours >= 7), bad = rows.filter(r => r.hours && r.hours < 7);
    if (good.length >= 2 && bad.length >= 2) {
      const f = arr => arr.reduce((a, r) => a + r.focus, 0) / arr.length, diff = Math.round(f(good) - f(bad));
      if (Math.abs(diff) >= 5) p.append(el('p', 'tr-ins', diff > 0 ? `🎯 After nights with 7 h+ you focus about ${diff} minutes more.` : `🤔 You focus ${-diff} minutes more after shorter nights – interesting!`));
    }
    return p;
  }

  function form(day) {
    const d = $('#dlg'); d.textContent = '';
    const old = store.get(day), last = store.all().sort((a, b) => b.id.localeCompare(a.id))[0] || {};
    const x = Object.assign({ id: day, bed: last.bed || '23:00', wake: last.wake || '07:00', quality: 3, mood: 3, energy: 3, tags: [], note: '' }, old || {});
    d.append(el('h2', '', `😴 ${new Date(day + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}`));
    const tr = el('div', 'row');
    const mk = (label, k) => { const i = el('input'); i.type = 'time'; i.value = x[k]; i.oninput = () => { x[k] = i.value; hv.value = hours(x.bed, x.wake) || ''; }; const w = el('label', 'fld'); w.append(el('span', '', label), i); tr.append(w); };
    mk('🛏 Went to bed', 'bed'); mk('⏰ Woke up', 'wake');
    const hv = el('input'); hv.type = 'number'; hv.step = '0.25'; hv.min = 0; hv.max = 24; hv.value = x.hours || hours(x.bed, x.wake); const hw = el('label', 'fld'); hw.append(el('span', '', 'Hours slept'), hv); tr.append(hw);
    d.append(tr);
    ['quality', 'mood', 'energy'].forEach(k => {
      d.append(el('div', 'fld', NAMES[k]));
      const row = el('div', 'faces');
      FACES[k].forEach((f, i) => { const b = btn(f, 'face' + (x[k] === i + 1 ? ' on' : ''), () => { x[k] = i + 1; row.querySelectorAll('.face').forEach((z, j) => z.classList.toggle('on', j === i)); }, `${NAMES[k]} ${i + 1} of 5`); row.append(b); });
      d.append(row);
    });
    d.append(el('div', 'fld', 'Anything special? (optional)'));
    const tg = el('div', 'chips');
    TAGS.forEach(t => { const c = el('button', 'chip' + (x.tags.includes(t) ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { x.tags = x.tags.includes(t) ? x.tags.filter(z => z !== t) : x.tags.concat(t); c.classList.toggle('on'); }; tg.append(c); });
    d.append(tg);
    const note = el('textarea'); note.rows = 2; note.maxLength = 300; note.value = x.note; note.placeholder = 'A dream, a thought, why you slept badly…';
    const nw = el('label', 'fld'); nw.style.marginTop = '10px'; nw.append(el('span', '', 'Note'), note); d.append(nw);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { x.hours = HUB.clamp(Number(hv.value) || hours(x.bed, x.wake), 0, 24); x.note = note.value.trim(); store.put(x); if (!old && window.HUB.activity) HUB.activity.add('sleepLog'); d.close(); HUB.toast('Saved 🌙'); }), btn('Cancel', '', () => d.close()));
    if (old) r.append(btn('🗑', 'danger', () => { if (confirm('Delete this check-in?')) { store.remove(day); d.close(); } }, 'Delete'));
    d.append(r); d.showModal();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
  window.SL = { hours, avg, insights };
})();
