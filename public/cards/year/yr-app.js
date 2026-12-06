/*
 * yr-app.js – Year in review, "Wrapped" style (load last)
 *   collect(year) adds up the year from every card (XP events from xp-core.js + the cards' own data).
 *   slides(s) turns the numbers into a story – tap / → for the next slide, ← back.
 *   The last slide is a summary you can save as a picture (drawn on a <canvas>, nothing uploaded).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('year');
  const root = $('#yr');
  const rec = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
  let year = new Date().getFullYear(), idx = 0, S = null, SL = [];
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };

  async function collect(y) {
    const r = await XP.refresh(false);
    const inY = t => new Date(t).getFullYear() === y;
    const ev = r.events.filter(e => inY(e.t));
    const sum = src => ev.filter(e => e.src === src).reduce((a, e) => a + e.xp, 0);
    const cnt = src => ev.filter(e => e.src === src).length;
    const tm = HUB.data.timer(), catSecs = {};
    (tm.sessions || []).filter(s => !s.deleted && inY(s.start)).forEach(s => { catSecs[s.cat] = (catSecs[s.cat] || 0) + (s.end - s.start) / 1000; });
    const topCat = Object.entries(catSecs).sort((a, b) => b[1] - a[1])[0];
    const months = Array(12).fill(0); ev.filter(e => e.src === 'study').forEach(e => { months[new Date(e.t).getMonth()] += e.xp; });
    const bestM = months.indexOf(Math.max(...months));
    const days = [...new Set(ev.map(e => HUB.data.dayKey(e.t)))].sort();
    let best = 0, run = 0, prev = 0; days.forEach(d => { const t = new Date(d + 'T12:00').getTime(); run = prev && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    const att = []; for (const q of await HUB.data.quizzes()) (await HUB.data.attempts(q.id)).filter(a => inY(a.at)).forEach(a => att.push(a));
    const books = (await HUB.data.books()).filter(b => b.finished && inY(b.finishedAt || b.lastRead || 0));
    const pages = rec('reading').filter(x => x.kind === 'day' && x.day.startsWith(String(y))).reduce((a, x) => a + (x.pages || 0), 0);
    const act = {}; rec('activity').filter(a => a.day.startsWith(String(y))).forEach(a => Object.entries(a.counts || {}).forEach(([k, v]) => { act[k] = (act[k] || 0) + v; }));
    return {
      y, xp: ev.reduce((a, e) => a + e.xp, 0), hours: sum('study') / 60, topCat: topCat ? [(tm.categories.find(c => c.id === topCat[0]) || { name: topCat[0] }).name, topCat[1] / 3600] : null,
      bestMonth: months[bestM] ? [new Date(y, bestM, 1).toLocaleDateString([], { month: 'long' }), months[bestM] / 60] : null,
      focus: cnt('focus'), activeDays: days.length, bestStreak: best, quizRuns: att.length, bestQuiz: att.length ? Math.max(...att.map(a => a.pct || 0)) : 0,
      mocks: rec('mock').filter(m => inY(m.at)), books, pages, puzzles: cnt('puzzle'), bossWins: act.bossWin || 0, flash: act.flash || 0, lang: act.lang || 0,
      habits: cnt('habit'), tasks: cnt('task'), notes: cnt('note'), certs: rec('certs').filter(c => c.passed && c.passed.startsWith(String(y))), level: r.level.level
    };
  }

  function slides(s) {
    const L = [];
    L.push(['🎆', `Your ${s.y}`, 'in Card Hub', `${s.activeDays} active days · ${s.xp.toLocaleString()} XP`]);
    if (s.hours) L.push(['⏱', `${s.hours.toFixed(1)} hours`, 'of studying', [s.bestMonth && `Best month: ${s.bestMonth[0]} (${s.bestMonth[1].toFixed(1)} h)`, s.topCat && `Most time on ${s.topCat[0]} – ${s.topCat[1].toFixed(1)} h`].filter(Boolean).join(' · ')]);
    if (s.focus || s.bestStreak) L.push(['🔥', `${s.bestStreak}-day streak`, 'your longest run', `${s.focus} focus sessions finished`]);
    if (s.quizRuns || s.mocks.length) L.push(['🧠', `${s.quizRuns} quiz runs`, `best score ${Math.round(s.bestQuiz)} %`, s.mocks.length ? `${s.mocks.length} mock exams · ${s.mocks.filter(m => m.passed).length} passed` : '']);
    if (s.certs.length) L.push(['🏅', `${s.certs.length} certification${s.certs.length === 1 ? '' : 's'}`, 'passed', s.certs.map(c => c.name).join(' · ')]);
    if (s.pages || s.books.length) L.push(['📚', `${s.books.length} book${s.books.length === 1 ? '' : 's'} finished`, `${Math.round(s.pages)} pages read`, s.books.slice(0, 3).map(b => b.title).join(' · ')]);
    if (s.flash || s.lang) L.push(['🗂️', `${s.flash} flashcards`, 'reviewed', s.lang ? `${s.lang} language lessons` : '']);
    if (s.puzzles || s.bossWins) L.push(['🐉', `${s.bossWins} bosses defeated`, `${s.puzzles} puzzles solved`, '']);
    if (s.habits || s.tasks || s.notes) L.push(['✅', `${s.tasks} tasks done`, `${s.habits} habit days · ${s.notes} notes`, '']);
    L.push(['⭐', `Level ${s.level}`, XP.title(s.level), 'Thank you for a great year – keep going! 🎉', true]);
    return L;
  }

  async function draw() {
    root.textContent = '';
    S = await collect(year); SL = slides(S); idx = Math.min(idx, SL.length - 1);
    const top = el('div', 'row'); top.append(btn('‹', 'sm', () => { year--; idx = 0; draw(); }), el('b', 'grow center', String(year)), btn('›', 'sm', () => { if (year < new Date().getFullYear()) { year++; idx = 0; draw(); } }));
    root.append(top);
    const dots = el('div', 'dots'); SL.forEach((_, i) => dots.append(el('span', i <= idx ? 'on' : ''))); root.append(dots);
    const [icon, big, sub, extra, last] = SL[idx];
    const card = el('div', 'slide s' + (idx % 5));
    card.append(el('div', 'si', icon), el('div', 'sb', big), el('div', 'ss', sub), el('div', 'sx', extra || ''));
    card.onclick = () => go(1);
    root.append(card);
    const nav = el('div', 'row'); nav.append(btn('← Back', '', () => go(-1)), el('span', 'grow'));
    if (last) nav.append(btn('📸 Save as picture', 'primary', picture)); else nav.append(btn('Next →', 'primary', () => go(1)));
    root.append(nav);
  }
  function go(d) { idx = HUB.clamp(idx + d, 0, SL.length - 1); if (window.SND) SND.play('flip'); draw(); }

  function picture() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 1080, 1350);
    gr.addColorStop(0, '#3b1f7a'); gr.addColorStop(.5, '#c2255c'); gr.addColorStop(1, '#f08c00'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = '900 96px system-ui, sans-serif'; g.fillText(`My ${S.y}`, 540, 190);
    g.font = '600 40px system-ui, sans-serif'; g.fillText('in Card Hub', 540, 250);
    const rows = [['⏱', `${S.hours.toFixed(1)} hours studied`], ['🔥', `${S.bestStreak}-day best streak`], ['🧠', `${S.quizRuns} quiz runs`], ['🎯', `${S.mocks.filter(m => m.passed).length} mock exams passed`], ['🏅', `${S.certs.length} certifications`], ['📚', `${S.books.length} books · ${Math.round(S.pages)} pages`], ['🐉', `${S.bossWins} bosses defeated`], ['⭐', `Level ${S.level} · ${S.xp.toLocaleString()} XP`]];
    g.textAlign = 'left'; g.font = '700 50px system-ui, sans-serif';
    rows.forEach(([i, t], k) => { g.fillText(`${i}  ${t}`, 150, 400 + k * 110); });
    c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `card-hub-${S.y}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); HUB.toast('Picture saved'); });
  }
  document.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
  draw();
})();
