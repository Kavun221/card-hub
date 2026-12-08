/*
 * ============================================================================
 *  dg-app.js – 📊 Weekly digest
 * ============================================================================
 *  One page with how your week went across extensions, compared with the week before:
 *   ⭐ XP earned (from 🏆 Achievements' rules – xp-core.js XP.events) and where it came from
 *   📚 study time (Study Timer) · 🍅 focus sessions · 🧠 quiz attempts and average score
 *   ✅ habit ticks · 😴 average sleep · 📖 pages read · 🔥 active days
 *  Weeks run Monday–Sunday; ‹ › moves between weeks. Only data on this device (or synced to it).
 *  🔔 Optional weekly reminder (day + time) – sent by your 🔔 Reminders helper (rm-client.js reads
 *  the setting from digest/settings.json).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('digest');
  const store = HUB.records('digest', 'digest/settings.json');
  const root = $('#dgx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const DAY = 86400000, key = HUB.data.dayKey;
  let offset = 0;                                     // 0 = this week, 1 = last week …
  const monday = off => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 7 * off); return d.getTime(); };
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  const srcName = k => { const x = (window.XP && XP.SOURCES && XP.SOURCES[k]) || []; return { icon: x[0] || '•', name: x[1] || k }; };
  const fmtH = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.round(s / 60)} min`;

  /** every number for the week that starts at `from` */
  async function week(from) {
    const to = from + 7 * DAY, inW = t => t >= from && t < to, days = [...Array(7)].map((_, i) => key(from + i * DAY)), inD = d => days.includes(d);
    const ev = window.XP ? (await XP.events()).filter(e => inW(e.t)) : [];
    const bySrc = {}; ev.forEach(e => { bySrc[e.src] = (bySrc[e.src] || 0) + e.xp; });
    const atts = [];
    try { for (const q of await HUB.data.quizzes()) (await HUB.data.attempts(q.id)).forEach(a => { if (inW(a.at)) atts.push(a); }); } catch { /* no quizzes */ }
    const sleep = rec('sleep').filter(r => inD(r.id) && r.hours > 0);
    const habits = rec('habits').reduce((n, h) => n + days.filter(d => (h.days || {})[d]).length, 0);
    const pages = rec('reading').filter(r => r.kind === 'day' && inD(r.day)).reduce((n, r) => n + (r.pages || 0), 0);
    const focus = rec('focus').filter(f => inW(f.start));
    const active = new Set(ev.map(e => key(e.t))); (HUB.store.get('perfLog', []) || []).forEach(p => { if (inW(p.t)) active.add(key(p.t)); });
    const perDay = days.map(d => ev.filter(e => key(e.t) === d).reduce((n, e) => n + e.xp, 0));
    return {
      xp: ev.reduce((n, e) => n + e.xp, 0), bySrc, perDay, days,
      study: HUB.data.studySecs(from, to), focus: focus.length, focusSecs: focus.reduce((n, f) => n + (f.secs || 0), 0),
      quiz: atts.length, quizPct: atts.length ? Math.round(atts.reduce((n, a) => n + (a.pct || 0), 0) / atts.length) : null,
      habits, sleep: sleep.length ? Math.round(sleep.reduce((n, r) => n + r.hours, 0) / sleep.length * 10) / 10 : null, pages, active: active.size
    };
  }

  async function draw() {
    root.textContent = '';
    const from = monday(offset), w = await week(from), prev = await week(monday(offset + 1));
    const head = el('section', 'dg-hero');
    const range = `${new Date(from).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${new Date(from + 6 * DAY).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
    const nav = el('div', 'dg-nav'); nav.append(btn('‹', '', () => { offset++; draw(); }), el('b', '', offset === 0 ? 'This week' : offset === 1 ? 'Last week' : `${offset} weeks ago`), btn('›', '', () => { if (offset > 0) { offset--; draw(); } }));
    head.append(el('h2', '', '📊 Your week in Cardex'), el('p', 'muted', range), nav);
    root.append(head);
    // the headline: one sentence about the week
    const best = Object.entries(w.bySrc).sort((a, b) => b[1] - a[1])[0];
    const diff = w.xp - prev.xp;
    head.append(el('p', 'dg-line', w.xp ? `You earned ${w.xp} XP on ${w.active} day${w.active === 1 ? '' : 's'}${prev.xp ? ` – ${diff >= 0 ? diff + ' more' : -diff + ' less'} than the week before` : ''}.${best ? ` Most came from ${srcName(best[0]).name.toLowerCase()}.` : ''}` : offset === 0 ? 'A fresh week – open an extension and get going! 🌱' : 'No activity recorded this week.'));
    const trend = (a, b, unit, better = 'up') => { if (a == null) return '–'; if (b == null || b === a) return ''; const up = a > b; return `${up ? '▲' : '▼'} ${Math.abs(Math.round((a - b) * 10) / 10)}${unit || ''}`; };
    const tiles = el('div', 'dg-tiles');
    [['⭐', w.xp, 'XP', trend(w.xp, prev.xp)], ['📚', fmtH(w.study), 'studied', trend(Math.round(w.study / 60), Math.round(prev.study / 60), ' min')], ['🍅', w.focus, 'focus sessions', trend(w.focus, prev.focus)],
      ['🧠', w.quiz, w.quizPct != null ? `quizzes · ${w.quizPct} % avg` : 'quizzes', trend(w.quiz, prev.quiz)], ['✅', w.habits, 'habit ticks', trend(w.habits, prev.habits)],
      ['😴', w.sleep != null ? w.sleep + ' h' : '–', 'sleep a night', trend(w.sleep, prev.sleep, ' h')], ['📖', w.pages, 'pages read', trend(w.pages, prev.pages)], ['🔥', w.active + '/7', 'active days', trend(w.active, prev.active)]]
      .forEach(([ic, v, l, t]) => { const d = el('div', 'dg-tile'); d.append(el('span', 'dg-ic', ic), el('b', '', String(v)), el('span', 'small muted', l)); if (t) d.append(el('span', 'dg-tr ' + (t[0] === '▲' ? 'up' : 'down'), t)); tiles.append(d); });
    root.append(tiles);
    // XP per day (one hue; today marked)
    const p = el('section', 'panel'); p.append(el('h3', '', 'XP per day'));
    const max = Math.max(1, ...w.perDay), bars = el('div', 'dg-bars');
    w.perDay.forEach((v, i) => { const c = el('div', 'dg-bar' + (w.days[i] === key() ? ' today' : '')); c.title = `${w.days[i]}: ${v} XP`; const f = el('span', 'dg-fill'); f.style.height = Math.max(2, v / max * 100) + '%'; c.append(el('small', 'dg-v', v ? String(v) : ''), f, el('small', '', new Date(w.days[i] + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }))); bars.append(c); });
    p.append(bars); root.append(p);
    const src = Object.entries(w.bySrc).sort((a, b) => b[1] - a[1]);
    if (src.length) { const s = el('section', 'panel'); s.append(el('h3', '', 'Where your XP came from')); src.slice(0, 8).forEach(([k, v]) => { const info = srcName(k); const r = el('div', 'dg-src'); const bar = el('span', 'dg-sbar'); bar.style.width = Math.round(v / w.xp * 100) + '%'; r.append(el('span', '', `${info.icon || '•'} ${info.name || k}`), el('span', 'dg-strack'), el('b', '', String(v))); r.children[1].append(bar); s.append(r); }); root.append(s); }
    remindPanel();
  }

  function remindPanel() {
    const S = Object.assign({ id: 'settings', remind: false, day: 0, time: '18:00' }, store.get('settings') || {});
    const p = el('section', 'panel'); p.append(el('h3', '', '🔔 Weekly reminder'));
    const on = el('input'); on.type = 'checkbox'; on.checked = !!S.remind;
    const day = el('select'); ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].forEach((d, i) => { const o = el('option', '', d); o.value = String(i); day.append(o); }); day.value = String(S.day);
    const time = el('input'); time.type = 'time'; time.value = S.time;
    const save = () => { store.put(Object.assign({}, S, { remind: on.checked, day: Number(day.value), time: time.value || '18:00' })); if (window.RM && RM.ready && RM.ready()) RM.soon(); HUB.toast(on.checked ? 'Reminder saved' : 'Reminder off'); };
    [on, day, time].forEach(x => { x.onchange = save; });
    const l = el('label', 'dg-rem'); l.append(on, ' Remind me every ', day, ' at ', time); p.append(l);
    if (!(window.RM && RM.ready && RM.ready())) { const a = el('a', '', 'Set up 🔔 Reminders'); a.href = '../reminders/'; const x = el('p', 'small muted'); x.append('The reminder is sent by your reminder helper – ', a, ' first.'); p.append(x); }
    root.append(p);
  }
  draw();
})();
