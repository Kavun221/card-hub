/*
 * co-app.js – Study coach (load last)
 *   Reads every card (read-only) and gives you a short, ordered list of what to do next –
 *   for ANY topic (ServiceNow, Azure, project management, languages …). Each suggestion has
 *   a reason and a button that opens the right card.
 *   Rules (suggest()): exams coming up and their readiness · certification renewals ·
 *   weakest categories (mock exams + mistakes) · flashcards due · open mistakes ·
 *   weekly study goal · daily challenge · language streak · reading goal · habits not done today.
 *   Priority = how urgent (exam in days, how far behind) – the most important comes first.
 *   Week plan (plan()): spreads your topics over the next 7 days – exams first (closest exam
 *   gets the most days), then languages and reading – as a starting point you can follow.
 *   Settings (synced as part of nothing – this device): hub:coachGoal = weekly study hours.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('coach');
  const root = $('#co');
  const DAY = 86400000;
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  const today = () => HUB.data.dayKey();
  const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const daysTo = date => Math.ceil((new Date(date + 'T09:00') - Date.now()) / DAY);

  async function suggest() {
    const out = [], add = (prio, icon, title, why, href, label) => out.push({ prio, icon, title, why, href, label });
    // exams
    for (const e of rec('exams').filter(x => x.date && !x.result && daysTo(x.date) >= 0)) {
      const n = daysTo(e.date);
      let score = null;
      for (const id of e.quizIds || []) { const a = (await HUB.data.attempts(id)).slice(-3); if (a.length) score = (score === null ? 0 : score) + a.reduce((s, x) => s + (x.pct || 0), 0) / a.length / (e.quizIds.length); }
      const mocks = rec('mock').filter(m => (m.quizIds || []).some(id => (e.quizIds || []).includes(id))).sort((a, b) => b.at - a.at);
      if (n <= 21) {
        if (!mocks.length) add(100 - n, '🎯', `Take a mock exam for ${e.name}`, `${n} day${n === 1 ? '' : 's'} left and no mock exam yet.`, '../mock-exam/', 'Start mock exam');
        else if (mocks[0].pct < (e.targetScore || 80)) add(95 - n, '🎯', `Push ${e.name} above ${e.targetScore || 80} %`, `Last mock exam: ${Math.round(mocks[0].pct)} %. ${n} days left.`, '../mock-exam/', 'Another mock exam');
      }
      if (score !== null && score < (e.targetScore || 80)) add(80 - n / 2, '🧠', `Practise ${e.name} quizzes`, `Average of your last attempts: ${Math.round(score)} % (goal ${e.targetScore || 80} %).`, '../quiz-trainer/', 'Open Quiz Trainer');
      if (n <= 7) add(70, '🐉', `Beat the Exam Dragon for ${e.name}`, 'A rare boss appears in the exam week – a fun way to repeat.', '../boss/', 'Fight');
    }
    // certifications to renew
    rec('certs').filter(c => c.expires).forEach(c => { const n = daysTo(c.expires); if (n >= 0 && n <= 90) add(75 - n / 3, '🏅', `Renew ${c.name}`, `It expires in ${n} days (${c.expires}).`, '../certs/', 'Open'); });
    // weakest category from mock exams + open mistakes
    const cats = {};
    rec('mock').slice(-10).forEach(m => Object.entries(m.cats || {}).forEach(([k, [r, t]]) => { const c = cats[k] || (cats[k] = [0, 0]); c[0] += r; c[1] += t; }));
    const weak = Object.entries(cats).filter(([, [, t]]) => t >= 3).map(([k, [r, t]]) => [k, r / t * 100]).sort((a, b) => a[1] - b[1])[0];
    if (weak && weak[1] < 70) add(65, '📉', `Weakest topic: ${weak[0]}`, `${Math.round(weak[1])} % right in your recent mock exams – read up and do its questions.`, '../mistakes/', 'See mistakes');
    const openM = rec('mistakes').filter(m => !m.understood).length;
    if (openM >= 5) add(45, '📕', `Go through ${openM} open mistakes`, 'Write one line about why – it sticks much better.', '../mistakes/', 'Open notebook');
    // flashcards due
    const due = rec('flashcards').filter(c => (c.due || 0) <= Date.now()).length;
    if (due) add(55 + Math.min(20, due / 5), '🗂️', `Review ${due} flashcard${due === 1 ? '' : 's'}`, 'They are due now – reviewing on time is what makes them stick.', '../flashcards/', 'Review');
    // weekly goal
    const goal = HUB.store.get('coachGoal', 5), done = HUB.data.studySecs(monday(), Date.now()) / 3600;
    const dayOfWeek = (new Date().getDay() + 6) % 7 + 1, shouldBe = goal * dayOfWeek / 7;
    if (done < shouldBe) add(50 + (shouldBe - done) * 5, '⏱', `Study ${Math.max(15, Math.round((shouldBe - done) * 60))} minutes today`, `${done.toFixed(1)} of ${goal} h this week – a little behind your goal.`, '../focus/', 'Start a focus session');
    // daily challenge, languages, reading, habits
    // goals from your latest Weekly reflection (set for the week after it)
    const refl = rec('reflect').filter(r => Date.now() - new Date(r.id + 'T12:00').getTime() < 14 * DAY).sort((a, b) => b.id.localeCompare(a.id))[0];
    const openG = refl ? (refl.goals || []).filter(g => !g.done) : [];
    if (openG.length) add(60, '🪞', `Your week goal: ${openG[0].text}`, openG.length > 1 ? `${openG.length} goals from your weekly reflection are still open.` : 'From your weekly reflection.', '../reflect/', 'Open');
    else if (new Date().getDay() === 0 && !rec('reflect').some(r => Date.now() - r.at < 3 * DAY)) add(35, '🪞', 'Reflect on your week', 'Sunday is a good day for 3 minutes of looking back and setting goals.', '../reflect/', 'Reflect');
    if (!HUB.activity.on(today(), 'daily')) add(30, '🌟', 'Finish today’s daily challenge', 'Three small tasks, +40 XP.', '../daily/', 'Open');
    const langs = rec('lang');
    if (langs.length) { const last = Math.max(...langs.map(l => l.at || 0)); if (Date.now() - last > 2 * DAY) add(40, '🗣️', 'Keep your language going', `Last lesson ${Math.floor((Date.now() - last) / DAY)} days ago – 10 minutes is enough.`, '../languages/', 'Do a lesson'); }
    else add(10, '🗣️', 'Start Norwegian or Tamil', 'The Languages card begins at beginner level.', '../languages/', 'Open');
    const g = Object.assign({ pagesDay: 20 }, (rec('reading').find(r => r.id === 'goals')) || {});
    const pagesToday = (RG.days()[today()] || { pages: 0 }).pages;
    if (rec('reading').length && pagesToday < g.pagesDay && new Date().getHours() >= 17) add(25, '📖', `Read ${Math.ceil(g.pagesDay - pagesToday)} more pages`, 'For your daily reading goal.', '../library/', 'Open Library');
    const habits = rec('habits'); const ctx = await HUB.habitContext();
    const open = habits.filter(h => !HUB.habitDone(h, today(), ctx));
    if (open.length && new Date().getHours() >= 18) add(35, '🔁', `${open.length} habit${open.length === 1 ? '' : 's'} not done today`, open.map(h => h.name).join(', '), '../habits/', 'Open Habits');
    return out.sort((a, b) => b.prio - a.prio);
  }

  function plan() {
    const exams = rec('exams').filter(e => e.date && !e.result && daysTo(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
    const days = [];
    for (let i = 0; i < 7; i++) days.push({ t: Date.now() + i * DAY, items: [] });
    // closest exam: 4 of 7 days, the next one 2, others 1 (if within 60 days)
    const share = [4, 2, 1];
    let slot = 0;
    exams.filter(e => daysTo(e.date) <= 60).slice(0, 3).forEach((e, k) => { for (let n = 0; n < share[k]; n++) { days[slot % 7].items.push(`🎓 ${e.name}: quiz or mock exam (45 min)`); slot += k === 0 ? 2 : 3; } });
    [1, 3, 5].forEach(i => days[i].items.push('🗣️ Language lesson (15 min)'));
    days.forEach(d => { if (!d.items.length) d.items.push('🍅 Two focus sessions on any topic'); d.items.push('🗂️ Flashcards (10 min)'); });
    if (rec('reading').length) [0, 2, 4, 6].forEach(i => days[i].items.push('📖 Read 20 pages'));
    return days;
  }

  async function draw() {
    root.textContent = '';
    const list = await suggest();
    const hero = el('div', 'panel co-hero');
    const h = new Date().getHours();
    hero.append(el('div', 'co-hi', `${h < 10 ? 'Good morning' : h < 17 ? 'Hi' : 'Good evening'}! Here is your plan.`), el('div', 'muted small', list.length ? `${list.length} suggestion${list.length === 1 ? '' : 's'}, most important first.` : 'Nothing urgent – a great moment to explore something new.'));
    root.append(hero);
    list.slice(0, 8).forEach((s, i) => {
      const row = el('div', 'sug' + (i === 0 ? ' top' : ''));
      const t = el('div', 'grow'); t.append(el('div', 'st', `${s.icon} ${s.title}`), el('div', 'small muted', s.why));
      const a = el('a', 'btn ' + (i === 0 ? 'primary' : 'sm'), s.label); a.href = s.href;
      row.append(t, a); root.append(row);
    });
    const wp = el('div', 'panel'); const hh = el('div', 'row'); hh.append(el('h2', 'grow', 'This week'));
    const g = el('input'); g.type = 'number'; g.min = 1; g.max = 80; g.value = HUB.store.get('coachGoal', 5); g.title = 'Weekly study goal (hours)'; g.setAttribute('aria-label', 'Weekly study goal in hours');
    g.onchange = () => { HUB.store.set('coachGoal', HUB.clamp(Number(g.value) || 5, 1, 80)); draw(); };
    hh.append(el('span', 'small muted', 'Goal h/week'), g); wp.append(hh);
    const grid = el('div', 'week');
    plan().forEach(d => { const c = el('div', 'wday'); c.append(el('b', '', new Date(d.t).toLocaleDateString([], { weekday: 'short', day: 'numeric' }))); d.items.forEach(x => c.append(el('div', 'small', x))); grid.append(c); });
    wp.append(grid, el('p', 'muted small', 'A starting point: the closest exam gets the most days. Add exams in Exam Planner and the plan follows.'));
    root.append(wp);
  }
  draw();
})();
