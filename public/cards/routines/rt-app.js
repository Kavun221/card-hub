/*
 * ============================================================================
 *  rt-app.js – Routines (load last)
 * ============================================================================
 *  Synced (routines/data.json):
 *    routine { id, type: 'routine', name, icon, steps: [{ text, mins }] }
 *    run     { id: 'run-<routine>-<date>', type: 'run', routine, date, done: [step indexes], finished }
 *    pact    { id: 'pact', type: 'pact', from: '20:00', to: '22:00', days: { 'YYYY-MM-DD': true|false } }
 *  ▶ Run a routine: one step at a time with its own countdown (mins, 0 = no timer); ✓ next,
 *    ⏭ skip. Finished = every step done → streak per routine. Starters: ☀️ Morning, 🌙 Evening,
 *    📚 Study start.
 *  📵 Phone-free pact: choose a daily block (e.g. 20:00–22:00) and answer once a day “did you keep
 *    it?” – streak and the last 14 days. It is an honesty system: nothing reads your phone.
 *  XP: 'routine' (+10) per finished routine.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('routines');
  const store = HUB.records('routines', 'routines/data.json');
  const root = $('#rox');
  const STARTERS = [
    { name: 'Morning', icon: '☀️', steps: [['Drink a glass of water', 1], ['Stretch', 5], ['Shower & get dressed', 10], ['Breakfast', 15], ['Plan the day in Today', 3]] },
    { name: 'Evening', icon: '🌙', steps: [['Tidy up for 10 minutes', 10], ['Pack the bag for tomorrow', 5], ['Phone away', 0], ['Read', 20], ['Sleep & mood: plan bedtime', 1]] },
    { name: 'Study start', icon: '📚', steps: [['Clear the desk', 2], ['Choose ONE goal for this session', 2], ['Start the Focus timer', 0], ['Review 10 flashcards', 5]] }
  ];
  let running = null;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey();
  const routines = () => store.all().filter(r => r.type === 'routine').sort((a, b) => (a.created || 0) - (b.created || 0));
  const runOf = (r, d) => store.get(`run-${r.id}-${d}`.slice(0, 120));
  function streak(r) { let n = 0; for (let i = 0; i < 400; i++) { const d = HUB.data.dayKey(Date.now() - i * 864e5), x = runOf(r, d); if (x && x.finished) n++; else if (i > 0) break; } return n; }
  const pact = () => Object.assign({ id: 'pact', type: 'pact', from: '20:00', to: '22:00', on: false, days: {} }, store.get('pact') || {});
  function pactStreak(p) { let n = 0; for (let i = 0; i < 400; i++) { const d = HUB.data.dayKey(Date.now() - i * 864e5); if (p.days[d] === true) n++; else if (i > 0 || p.days[d] === false) break; } return n; }

  function draw() {
    if (running) return run();
    root.textContent = '';
    const rs = routines();
    const r = el('div', 'row'); r.append(btn('+ Routine', 'primary', () => form(null)));
    if (!rs.length) r.append(btn('Add Morning, Evening & Study start', 'sm', () => STARTERS.forEach(s => store.put({ type: 'routine', name: s.name, icon: s.icon, steps: s.steps.map(([text, mins]) => ({ text, mins })) }))));
    root.append(r);
    rs.forEach(x => {
      const ru = runOf(x, today()), done = ru ? ru.done.length : 0, c = el('div', 'panel rcard' + (ru && ru.finished ? ' fin' : ''));
      const h = el('div', 'row'); h.append(el('span', 'ricon', x.icon || '✨'), (() => { const t = el('div', 'grow'); t.append(el('b', '', x.name), el('div', 'small muted', `${x.steps.length} steps · ≈ ${x.steps.reduce((a, s) => a + (+s.mins || 0), 0)} min · 🔥 ${streak(x)}`)); return t; })(), btn('✎', 'sm', () => form(x), 'Edit'));
      c.append(h);
      const b = el('div', 'bar'); const f = el('div'); f.style.width = (x.steps.length ? done / x.steps.length * 100 : 0) + '%'; b.append(f); c.append(b);
      c.append(btn(ru && ru.finished ? '✓ Done today – run again' : done ? `▶ Continue (${done}/${x.steps.length})` : '▶ Start', 'primary', () => { running = { id: x.id, i: ru && !ru.finished ? (x.steps.findIndex((_, k) => !ru.done.includes(k)) + x.steps.length) % x.steps.length : 0, t0: Date.now() }; if (ru && ru.finished) store.put(Object.assign({}, ru, { done: [], finished: false })); draw(); }));
      root.append(c);
    });
    pactPanel();
  }

  function run() {
    root.textContent = '';
    const x = store.get(running.id); if (!x) { running = null; return draw(); }
    const s = x.steps[running.i], id = `run-${x.id}-${today()}`.slice(0, 120);
    const ru = Object.assign({ id, type: 'run', routine: x.id, date: today(), done: [], finished: false }, store.get(id) || {});
    const p = el('div', 'panel runp');
    p.append(el('div', 'small muted', `${x.icon} ${x.name} · step ${running.i + 1} of ${x.steps.length}`), el('div', 'step', s.text));
    const clock = el('div', 'clock'); p.append(clock);
    const dots = el('div', 'dots'); x.steps.forEach((_, k) => dots.append(el('span', 'dot' + (ru.done.includes(k) ? ' on' : k === running.i ? ' cur' : '')))); p.append(dots);
    const advance = mark => {
      clearInterval(running.tick);
      const done = mark ? [...new Set(ru.done.concat(running.i))] : ru.done;
      const nxt = x.steps.findIndex((_, k) => !done.includes(k) && k > running.i), wrap = x.steps.findIndex((_, k) => !done.includes(k));
      const fin = done.length === x.steps.length;
      store.put(Object.assign({}, ru, { done, finished: fin }));
      if (fin) { HUB.activity.add('routine'); if (window.SND) SND.play('win'); HUB.toast(`🎉 ${x.name} done!`); running = null; return draw(); }
      if (nxt < 0 && wrap < 0) { running = null; return draw(); }
      running.i = nxt >= 0 ? nxt : wrap; running.t0 = Date.now(); draw();
    };
    const r = el('div', 'row center'); r.append(btn('✓ Done', 'primary big', () => advance(true)), btn('⏭ Skip', '', () => advance(false)), btn('⏸ Stop', 'sm', () => { clearInterval(running.tick); running = null; draw(); }));
    p.append(r); root.append(p);
    if (+s.mins > 0) {
      const end = running.t0 + s.mins * 60000;
      const tick = () => { const left = Math.max(0, end - Date.now()); clock.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; if (!left) { clearInterval(running.tick); clock.classList.add('up'); if (window.SND) SND.play('win'); if (navigator.vibrate) navigator.vibrate(200); } };
      tick(); running.tick = setInterval(tick, 500);
    } else clock.textContent = '';
  }

  function pactPanel() {
    const p = pact(), d = today(), box = el('div', 'panel pact');
    box.append(el('h2', '', '📵 Phone-free pact'));
    const r = el('div', 'row');
    const fr = el('input'); fr.type = 'time'; fr.value = p.from; const to = el('input'); to.type = 'time'; to.value = p.to;
    fr.onchange = to.onchange = () => store.put(Object.assign({}, pact(), { from: fr.value, to: to.value, on: true }));
    r.append(el('span', '', 'Every day from'), fr, el('span', '', 'to'), to); box.append(r);
    const now = new Date().toTimeString().slice(0, 5), inBlock = p.from <= p.to ? now >= p.from && now < p.to : now >= p.from || now < p.to;
    if (inBlock) box.append(el('p', 'inblock', '🔕 You are in your phone-free time now – put the phone away!'));
    const ans = p.days[d];
    if (ans === undefined) { const q = el('div', 'row'); q.append(el('span', 'grow', `Did you keep it today (${p.from}–${p.to})?`), btn('👍 Yes', 'primary sm', () => setDay(true)), btn('👎 Not today', 'sm', () => setDay(false))); box.append(q); }
    else box.append(el('p', '', ans ? '✅ Kept today – well done!' : '🙂 Not today – tomorrow is a new try.'), btn('Change answer', 'sm', () => setDay(undefined)));
    const g = el('div', 'pdays'); for (let k = 13; k >= 0; k--) { const day = HUB.data.dayKey(Date.now() - k * 864e5), v = p.days[day]; g.append(el('span', 'pd' + (v === true ? ' y' : v === false ? ' n' : ''), String(new Date(day + 'T12:00').getDate()))); }
    box.append(g, el('p', 'small muted', `🔥 ${pactStreak(p)} day streak · an honesty system – nothing reads your phone.`));
    root.append(box);
    function setDay(v) { const pp = pact(), days = Object.assign({}, pp.days); if (v === undefined) delete days[d]; else days[d] = v; store.put(Object.assign({}, pp, { days, on: true })); if (v) HUB.activity.add('routine'); }
  }

  function form(x0) {
    const d = $('#dlg'); d.textContent = ''; const x = x0 ? JSON.parse(JSON.stringify(x0)) : { type: 'routine', name: '', icon: '✨', steps: [{ text: '', mins: 0 }] };
    d.append(el('h2', '', x0 ? 'Edit routine' : '✨ New routine'));
    const r1 = el('div', 'row'); const ic = el('input'); ic.value = x.icon; ic.maxLength = 4; ic.style.width = '70px'; const nm = el('input', 'grow'); nm.value = x.name; nm.maxLength = 40; nm.placeholder = 'Name'; r1.append(ic, nm); d.append(r1);
    const list = el('div'); d.append(el('div', 'fld', 'Steps (minutes: 0 = no timer)'), list);
    const paint = () => { list.textContent = ''; x.steps.forEach((s, i) => { const r = el('div', 'row'); const t = el('input', 'grow'); t.value = s.text; t.maxLength = 80; t.oninput = () => { s.text = t.value; }; const m = el('input'); m.type = 'number'; m.min = 0; m.max = 120; m.value = s.mins; m.style.width = '70px'; m.oninput = () => { s.mins = +m.value || 0; }; r.append(t, m, btn('🗑', 'sm', () => { x.steps.splice(i, 1); paint(); }, 'Remove step')); list.append(r); }); };
    paint(); d.append(btn('+ Step', 'sm', () => { x.steps.push({ text: '', mins: 0 }); paint(); }));
    const b = el('div', 'row');
    b.append(btn('Save', 'primary', () => { x.steps = x.steps.filter(s => s.text.trim()).map(s => ({ text: s.text.trim(), mins: s.mins })); if (!nm.value.trim() || !x.steps.length) return HUB.toast('A name and at least one step'); x.name = nm.value.trim(); x.icon = ic.value.trim() || '✨'; store.put(x); d.close(); }));
    if (x0) b.append(btn('🗑', 'danger', () => { if (confirm(`Delete “${x0.name}”?`)) { store.remove(x0.id); d.close(); } }, 'Delete'));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal(); nm.focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!running && !$('#dlg').open) draw(); });
  draw(); store.syncNow();
})();
