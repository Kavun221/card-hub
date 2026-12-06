/*
 * sp-app.js – Speed round: 60 seconds, as many right answers as you can (load last)
 *   Pick quizzes (any topic) → single-answer multiple-choice questions only (fast to tap).
 *   Right = +1 and the combo grows (🔥 after 3 in a row); wrong = the right answer flashes,
 *   the question is noted in the Mistake notebook. When the 60 s are over: score + high scores.
 *   Results sync (speed/scores.json): { id, at, titles, quizIds, right, wrong }
 *   XP: 1 per right answer (HUB.activity 'speedRight'; 'speed' counts rounds, max = best score).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('speed');
  const store = HUB.records('speed', 'speed/scores.json');
  const root = $('#sp');
  const SECS = 60;
  let run = null, timer = null;
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const ok1 = q => q.type !== 'match' && q.type !== 'text' && (q.options || []).length > 1 && (q.answer || []).length === 1;

  async function lobby() {
    clearInterval(timer); run = null; root.textContent = '';
    const quizzes = await HUB.data.quizzes();
    if (!quizzes.length) { root.append(el('div', 'empty', 'Import a quiz in Quiz Trainer first – the questions come from there.')); return; }
    const p = el('div', 'panel'); p.append(el('h2', '', '⚡ 60 seconds. Go!'));
    const sel = new Set(HUB.store.get('speedQuizzes', []) || []);
    if (![...sel].some(id => quizzes.some(q => q.id === id))) sel.add(quizzes[0].id);
    quizzes.forEach(q => { const l = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.checked = sel.has(q.id); c.onchange = () => { c.checked ? sel.add(q.id) : sel.delete(q.id); }; l.append(c, el('span', '', q.title)); p.append(l); });
    p.append(btn('▶ Start', 'primary big', () => { if (!sel.size) return HUB.toast('Pick a quiz'); HUB.store.set('speedQuizzes', [...sel]); start([...sel]); }));
    root.append(p);
    const list = store.all().sort((a, b) => b.right - a.right || a.at - b.at).slice(0, 10);
    if (list.length) {
      const hs = el('div', 'panel'); hs.append(el('h2', '', '🏆 High scores'));
      list.forEach((r, i) => { const row = el('div', 'hrow'); row.append(el('span', 'rank', ['🥇', '🥈', '🥉'][i] || `${i + 1}.`), el('b', '', String(r.right)), el('span', 'grow small muted', (r.titles || []).join(' + ')), el('span', 'small muted', new Date(r.at).toLocaleDateString())); hs.append(row); });
      root.append(hs);
    }
  }

  async function start(ids) {
    const quizzes = (await Promise.all(ids.map(id => HUB.data.quiz(id)))).filter(Boolean);
    const pool = shuffle(quizzes.flatMap(q => q.questions.filter(ok1).map(x => Object.assign({ quiz: q.id }, x))));
    if (pool.length < 5) { HUB.toast('Not enough single-answer questions in these quizzes'); return; }
    run = { pool, i: 0, right: 0, wrong: 0, combo: 0, best: 0, ends: Date.now() + SECS * 1000, ids, titles: quizzes.map(q => q.title), locked: false };
    if (window.SND) SND.unlock();
    timer = setInterval(tick, 100);
    show();
  }
  function tick() {
    const left = Math.max(0, (run.ends - Date.now()) / 1000);
    const t = $('#spt'); if (t) { t.textContent = Math.ceil(left); t.classList.toggle('low', left < 10); }
    const b = $('#spbar'); if (b) b.style.width = (left / SECS * 100) + '%';
    if (left <= 0) finish();
  }
  function show() {
    root.textContent = '';
    const q = run.pool[run.i % run.pool.length];
    const top = el('div', 'sp-top'); const t = el('div', 'sp-time'); t.id = 'spt';
    top.append(t, el('div', 'sp-score', `✓ ${run.right}`), el('div', 'combo', run.combo >= 3 ? `🔥 ×${run.combo}` : ''));
    const bar = el('div', 'bar'); const f = el('div'); f.id = 'spbar'; bar.append(f);
    root.append(top, bar);
    const card = el('div', 'panel'); card.append(el('p', 'qtext', q.question));
    shuffle(q.options).forEach(o => { const b = el('button', 'opt', o.text); b.type = 'button'; b.onclick = () => pick(q, o.key, b, card); card.append(b); });
    root.append(card); tick();
  }
  function pick(q, key, b, card) {
    if (run.locked) return; run.locked = true;
    const ok = key === q.answer[0];
    if (ok) { run.right++; run.combo++; run.best = Math.max(run.best, run.combo); b.classList.add('right'); if (window.SND) SND.play('right'); }
    else {
      run.wrong++; run.combo = 0; b.classList.add('wrong'); if (window.SND) SND.play('wrong'); if (window.MK) MK.add(q.quiz, q.id, 'speed');
      card.querySelectorAll('.opt').forEach(x => { const o = q.options.find(y => y.text === x.textContent); if (o && o.key === q.answer[0]) x.classList.add('right'); });
    }
    run.i++;
    setTimeout(() => { run.locked = false; if (Date.now() < run.ends) show(); }, ok ? 250 : 900);
  }
  function finish() {
    clearInterval(timer);
    const r = run; if (!r) return; run = null;
    const best = store.all().reduce((a, x) => Math.max(a, x.right), 0);
    store.put({ at: Date.now(), titles: r.titles, quizIds: r.ids, right: r.right, wrong: r.wrong });
    HUB.activity.add('speed', 1, r.right); if (r.right) HUB.activity.add('speedRight', r.right);
    if (window.SND) SND.play(r.right > best ? 'win' : 'tap');
    root.textContent = '';
    const p = el('div', 'panel endp');
    p.append(el('div', 'big-t', `${r.right}`), el('div', '', `right answers · ${r.wrong} wrong · best combo ${r.best}`),
      el('div', 'nb', r.right > best ? '🎉 New high score!' : `High score: ${Math.max(best, r.right)}`));
    const row = el('div', 'row center'); row.append(btn('⚡ Again', 'primary', () => start(r.ids)), btn('Back', '', lobby));
    p.append(row); root.append(p);
  }
  $('#syncSlot').append(store.badge());
  store.syncNow();
  lobby();
  window.SPEED = { state: () => run, finish };
})();
