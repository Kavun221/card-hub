/*
 * ============================================================================
 *  wk-app.js – Weekly report (load last)
 * ============================================================================
 *  A week = Monday 00:00 to the next Monday 00:00 (local time). ‹ › pick another week.
 *  collect(from, to) reads every card and returns the numbers for that week:
 *    study secs (Study Timer, per day and per category) · focus sessions (Focus)
 *    quiz attempts + average % (Quiz Trainer) · mock exams (Mock exam)
 *    flashcards reviewed (cards whose last review was in the week) · habits done %
 *    puzzles solved (Mind Games) · pages + reading time (Reading goals log)
 *    notes written (Notes) · checklist cards finished (Checklists)
 *  The report shows each number with the change from the week before (▲ / ▼),
 *  a bar chart of study time per day, study per category, the last 8 weeks of study,
 *  and a few "highlights" sentences written from the numbers.
 *  Charts are plain SVG; hover / tap a bar to see its value.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('weekly');
  const DAY = 86400000;
  const R = { focus: ['focus/history.json'], mock: ['mock-exam/results.json'], flashcards: ['flashcards/cards.json'], habits: ['habits/habits.json'], notes: ['notes/notes.json'] };
  Object.keys(R).forEach(k => { R[k] = HUB.records(k, R[k][0]); });
  const root = $('#wk');
  let offset = 0;                                   // 0 = this week, -1 = last week …
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const hrs = s => (s / 3600).toFixed(1);
  const monday = off => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7); return d; };
  const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  let quizCache = null;
  async function allAttempts() {
    if (quizCache) return quizCache;
    const out = [];
    for (const q of await HUB.data.quizzes()) (await HUB.data.attempts(q.id)).forEach(a => out.push(Object.assign({ quiz: q.title }, a)));
    return (quizCache = out);
  }

  async function collect(from, to) {
    const inW = t => t >= from && t < to;
    const days = [];
    for (let t = from; t < to; t += DAY) days.push(HUB.data.studySecs(t, t + DAY));
    const tm = HUB.data.timer();
    const cats = {};
    (tm.categories || []).filter(c => !c.deleted).forEach(c => { const s = HUB.data.studySecs(from, to, [c.id]); if (s > 0) cats[c.name] = s; });
    const att = (await allAttempts()).filter(a => inW(a.at || 0));
    const habits = R.habits.all(), ctx = await HUB.habitContext();
    let hDone = 0, hPossible = 0;
    for (let t = from; t < to && t <= Date.now(); t += DAY) { const k = HUB.data.dayKey(t); habits.forEach(h => { hPossible++; if (HUB.habitDone(h, k, ctx)) hDone++; }); }
    const rd = RG.days(); let pages = 0, rsecs = 0;
    for (let t = from; t < to; t += DAY) { const x = rd[HUB.data.dayKey(t)]; if (x) { pages += x.pages; rsecs += x.secs; } }
    const mocks = R.mock.all().filter(m => inW(m.at));
    return {
      study: days.reduce((a, b) => a + b, 0), days, cats,
      focus: R.focus.all().filter(f => inW(f.start || 0)).length,
      quizzes: att.length, quizAvg: att.length ? att.reduce((a, x) => a + (x.pct || 0), 0) / att.length : null,
      mocks: mocks.length, mockBest: mocks.length ? Math.max(...mocks.map(m => m.pct)) : null, mockPassed: mocks.filter(m => m.passed).length,
      cards: R.flashcards.all().filter(c => inW(c.last || 0)).length,
      habits: hPossible ? hDone / hPossible * 100 : null,
      puzzles: HUB.data.gameResults().filter(r => r.won && inW(r.at || 0)).length,
      pages, rsecs,
      notes: R.notes.all().filter(n => inW(n.created || 0)).length,
      tasks: HUB.data.checklists().filter(c => c.type === 'card' && c.done && inW(c.updated || 0)).length
    };
  }

  async function draw() {
    const start = monday(offset), end = new Date(start.getTime() + 7 * DAY);
    const from = start.getTime(), to = end.getTime();
    const [w, p] = await Promise.all([collect(from, to), collect(from - 7 * DAY, from)]);
    root.textContent = '';
    const head = el('div', 'row wk-head');
    const last = new Date(to - DAY);
    head.append(btn('‹', '', () => { offset--; draw(); }, 'Previous week'),
      el('h2', 'grow', `${offset === 0 ? 'This week' : offset === -1 ? 'Last week' : 'Week'} · ${start.toLocaleDateString([], { day: 'numeric', month: 'short' })} – ${last.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}`),
      btn('›', '', () => { if (offset < 0) { offset++; draw(); } }, 'Next week'));
    root.append(head);

    // ---- number tiles with the change from last week ----
    const tiles = el('div', 'wk-tiles');
    const tile = (icon, value, label, cur, prev, unit) => {
      const t = el('div', 'stat wt'); t.append(el('b', '', `${icon} ${value}`), el('span', '', label));
      if (cur !== null && prev !== null && cur !== undefined && (cur || prev)) {
        const d = cur - prev, txt = (unit === 'h' ? hrs(Math.abs(d)) + ' h' : unit === '%' ? Math.round(Math.abs(d)) + ' %' : Math.round(Math.abs(d)));
        t.append(el('span', 'delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : ''), d === 0 ? '= same as last week' : `${d > 0 ? '▲' : '▼'} ${txt} vs last week`));
      }
      tiles.append(t);
    };
    tile('⏱', hrs(w.study) + ' h', 'studied', w.study, p.study, 'h');
    tile('🍅', w.focus, 'focus sessions', w.focus, p.focus);
    tile('🧠', w.quizzes, w.quizAvg !== null ? `quiz runs · avg ${Math.round(w.quizAvg)} %` : 'quiz runs', w.quizzes, p.quizzes);
    tile('🎯', w.mocks, w.mockBest !== null ? `mock exams · best ${Math.round(w.mockBest)} %` : 'mock exams', w.mocks, p.mocks);
    tile('🗂️', w.cards, 'flashcards reviewed', w.cards, p.cards);
    tile('🔁', w.habits === null ? '–' : Math.round(w.habits) + ' %', 'of habits done', w.habits, p.habits, '%');
    tile('🧩', w.puzzles, 'puzzles solved', w.puzzles, p.puzzles);
    tile('📖', Math.round(w.pages), 'pages read', w.pages, p.pages);
    tile('📝', w.notes, 'notes written', w.notes, p.notes);
    tile('✅', w.tasks, 'tasks finished', w.tasks, p.tasks);
    root.append(tiles);
    if (window.WKPHOTO) { const pr = el('div', 'row'); WKPHOTO.button(pr, w, start); root.append(pr); }   // 📸 photo mode (wk-photo.js)

    // ---- highlights ----
    const hl = highlights(w, p, start);
    if (hl.length) { const h = el('div', 'panel'); h.append(el('h2', '', '✨ Highlights')); const ul = el('ul', 'hl'); hl.forEach(x => ul.append(el('li', '', x))); h.append(ul); root.append(h); }

    // ---- charts ----
    const c1 = el('div', 'panel'); c1.append(el('h2', '', 'Study time per day (minutes)'));
    const names = []; for (let i = 0; i < 7; i++) names.push(new Date(from + i * DAY + 12 * 3600000).toLocaleDateString([], { weekday: 'short' }));
    c1.append(bars(w.days.map(s => Math.round(s / 60)), names, v => `${v} min`, HUB.data.dayKey() >= HUB.data.dayKey(from) && HUB.data.dayKey() < HUB.data.dayKey(to) ? ((new Date().getDay() + 6) % 7) : -1));
    root.append(c1);
    const ce = Object.entries(w.cats).sort((a, b) => b[1] - a[1]);
    if (ce.length) {
      const c2 = el('div', 'panel'); c2.append(el('h2', '', 'Study per category'));
      const max = ce[0][1];
      ce.forEach(([n, s]) => { const r = el('div', 'crow'); const b = el('div', 'bar grow'); const f = el('div'); f.style.width = (s / max * 100) + '%'; b.append(f); r.append(el('span', 'cn', n), b, el('span', 'small muted', hrs(s) + ' h')); c2.append(r); });
      root.append(c2);
    }
    const trend = [];
    for (let i = 7; i >= 0; i--) { const m = monday(offset - i).getTime(); trend.push({ s: HUB.data.studySecs(m, m + 7 * DAY), label: new Date(m).toLocaleDateString([], { day: 'numeric', month: 'short' }) }); }
    const c3 = el('div', 'panel'); c3.append(el('h2', '', 'Study hours – last 8 weeks'));
    c3.append(bars(trend.map(t => Number(hrs(t.s))), trend.map(t => t.label), v => `${v} h`, 7));
    root.append(c3);
  }

  function highlights(w, p, start) {
    const out = [];
    if (w.study > 0) {
      const best = w.days.indexOf(Math.max(...w.days));
      out.push(`Your best study day was ${new Date(start.getTime() + best * DAY + 12 * 3600000).toLocaleDateString([], { weekday: 'long' })} with ${Math.round(w.days[best] / 60)} minutes.`);
      const active = w.days.filter(s => s > 0).length; out.push(`You studied on ${active} of 7 days.`);
    } else out.push('No study time logged this week – start the Study Timer or a Focus session to fill it.');
    if (p.study > 0 && w.study > p.study * 1.2) out.push(`That is ${Math.round((w.study / p.study - 1) * 100)} % more study than the week before. 💪`);
    if (w.mockPassed) out.push(`You passed ${w.mockPassed} mock exam${w.mockPassed === 1 ? '' : 's'}. 🎉`);
    if (w.quizAvg !== null && p.quizAvg !== null && w.quizAvg > p.quizAvg) out.push(`Your quiz average went up from ${Math.round(p.quizAvg)} % to ${Math.round(w.quizAvg)} %.`);
    if (w.habits !== null && w.habits >= 80) out.push('Great habit week – 80 % or more done.');
    if (w.pages >= 1) out.push(`You read about ${Math.round(w.pages)} pages.`);
    return out;
  }

  /** a simple bar chart (one series). highlight = index of the bar to mark (today / this week) */
  function bars(values, labels, fmt, highlight) {
    const W = 640, H = 200, padL = 34, padB = 26, padT = 12;
    const max = Math.max(1, ...values), nice = niceMax(max);
    const box = el('div', 'chart');
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': labels.map((l, i) => `${l}: ${fmt(values[i])}`).join(', ') });
    for (let i = 0; i <= 4; i++) {
      const y = padT + (H - padT - padB) * (1 - i / 4);
      s.append(svg('line', { x1: padL, x2: W, y1: y, y2: y, class: 'grid' }));
      const t = svg('text', { x: padL - 6, y: y + 4, class: 'axis', 'text-anchor': 'end' }); t.textContent = String(Math.round(nice * i / 4 * 100) / 100); s.append(t);
    }
    const slot = (W - padL) / values.length, bw = Math.min(46, slot * 0.6);
    const tip = el('div', 'tip'); tip.hidden = true;
    values.forEach((v, i) => {
      const h = (H - padT - padB) * (v / nice), x = padL + slot * i + (slot - bw) / 2, y = H - padB - h;
      const g = svg('g', { class: 'bg' + (i === highlight ? ' hi' : '') });
      g.append(svg('rect', { x: padL + slot * i, y: padT, width: slot, height: H - padT - padB, class: 'hit' }));   // bigger hover target
      if (v > 0) g.append(svg('path', { d: `M${x},${H - padB} V${y + Math.min(4, h)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 V${H - padB} Z`, class: 'b' }));
      const t = svg('text', { x: padL + slot * i + slot / 2, y: H - 8, class: 'axis', 'text-anchor': 'middle' }); t.textContent = labels[i]; g.append(t);
      const show = () => { tip.hidden = false; tip.textContent = `${labels[i]}: ${fmt(v)}`; tip.style.left = ((padL + slot * i + slot / 2) / W * 100) + '%'; tip.style.top = Math.max(0, (y - 30) / H * 100) + '%'; };
      g.addEventListener('pointerenter', show); g.addEventListener('click', show); g.addEventListener('pointerleave', () => { tip.hidden = true; });
      s.append(g);
    });
    s.append(svg('line', { x1: padL, x2: W, y1: H - padB, y2: H - padB, class: 'base' }));
    box.append(s, tip);
    return box;
  }
  const niceMax = m => { const p = Math.pow(10, Math.floor(Math.log10(m))); return [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= m) || m; };

  Object.values(R).concat([RG.store]).forEach(s => { s.onChange(() => draw()); s.syncNow(); });
  draw();
  window.WK = { collect, monday };
})();
