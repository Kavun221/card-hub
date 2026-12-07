/*
 * ============================================================================
 *  nd-app.js – 💧🧍 Water & posture nudges
 * ============================================================================
 *  Gentle reminders during the day, sent as phone notifications by the reminder helper you
 *  already have (🔔 Reminders – RM.list() turns these settings into daily reminders):
 *    💧 Water    every 60–180 min between two times, plus a daily goal in glasses
 *    🧍 Posture  every 30–120 min: shoulders down, stand up, look away from the screen
 *  Today: tap + glass (saved in 🏋️ Fitness's water log, so both cards show the same number),
 *  tap ✓ when you fixed your posture; a stretch idea for every nudge.
 *  Data: nudges/settings.json → { id:'settings', water:{on,every,from,to}, posture:{…} } and
 *  { id:'day-<date>', posture: n } · water → fitness/log.json { id:'d-<date>-<device>', water }.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('nudges');
  const store = HUB.records('nudges', 'nudges/settings.json');
  const fit = HUB.records('fitness', 'fitness/log.json');
  const root = $('#ndx');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const day = () => HUB.data ? HUB.data.dayKey() : new Date().toISOString().slice(0, 10);
  const device = () => { let d = HUB.store.get('deviceId', ''); if (!d) { d = HUB.newId(); HUB.store.set('deviceId', d); } return d; };
  const DEF = { id: 'settings', water: { on: false, every: 90, from: '09:00', to: '21:00' }, posture: { on: false, every: 60, from: '09:00', to: '17:00' } };
  const STRETCH = ['Roll your shoulders back 10 times.', 'Look at something 6 metres away for 20 seconds.', 'Stand up and reach for the ceiling.', 'Tuck your chin and lengthen your neck – hold 5 s.', 'Open your chest: hands behind your back, squeeze gently.', 'Walk to the window and back.', 'Wiggle your fingers and stretch your wrists.', 'Three slow, deep breaths – exhale longer than you inhale.'];
  let quiet = false;
  store.onChange(() => { if (!quiet) draw(); }); fit.onChange(() => { if (!quiet) draw(); });
  const settings = () => { const s = store.get('settings') || {}; return { id: 'settings', water: Object.assign({}, DEF.water, s.water), posture: Object.assign({}, DEF.posture, s.posture) }; };
  const goals = () => Object.assign({ water: 2500, glass: 250 }, fit.get('goals') || {});
  const water = () => fit.all().filter(r => r.kind === 'day' && r.date === day()).reduce((a, r) => a + (r.id.endsWith('-import') ? 0 : (r.water || 0)), 0);
  const slots = c => { const m = t => +t.slice(0, 2) * 60 + +t.slice(3), out = []; for (let t = m(c.from), n = 0; t <= m(c.to) && n < 16; t += Number(c.every), n++) out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`); return out; };
  const push = () => { if (window.RM && RM.ready && RM.ready()) RM.soon(); };

  function draw() {
    root.textContent = '';
    const s = settings(), g = goals(), ml = water(), glasses = Math.round(ml / g.glass), goal = Math.ceil(g.water / g.glass);
    const pd = store.get('day-' + day()) || { id: 'day-' + day(), posture: 0 };
    const today = el('div', 'nd-today');
    // 💧 water ring
    const w = el('section', 'nd-card water');
    const ring = el('div', 'nd-ring'); ring.style.setProperty('--p', Math.min(100, glasses / goal * 100) + '%');
    ring.append(el('b', '', `${glasses}/${goal}`), el('span', '', 'glasses'));
    w.append(el('h3', '', '💧 Water'), ring);
    const wr = el('div', 'cp-row'); wr.append(btn('−', 'sm', () => addWater(-g.glass), 'One glass less'), btn(`+ glass (${g.glass} ml)`, 'primary', () => addWater(g.glass)));
    w.append(wr, el('p', 'muted small', glasses >= goal ? '🎉 Goal reached – well done!' : `${goal - glasses} more to reach ${(g.water / 1000).toFixed(1)} L`));
    // 🧍 posture
    const p = el('section', 'nd-card posture');
    p.append(el('h3', '', '🧍 Posture'), el('div', 'nd-big', String(pd.posture)), el('p', 'muted small', 'posture checks today'), el('p', 'nd-tip', '💡 ' + STRETCH[(pd.posture + new Date().getHours()) % STRETCH.length]));
    p.append(btn('✓ I sat up / stretched', 'primary', () => { quiet = true; store.put(Object.assign({}, pd, { posture: pd.posture + 1 })); quiet = false; if (HUB.activity) HUB.activity.add('nudge'); draw(); }));
    today.append(w, p); root.append(today);

    // settings
    const set = el('section', 'panel'); set.append(el('h3', '', '🔔 Nudges'));
    if (!(window.RM && RM.ready && RM.ready())) { const a = el('a', '', 'Set up 🔔 Reminders first'); a.href = '../reminders/'; const pp = el('p', 'muted small'); pp.append('Nudges are sent by your reminder helper. ', a, ' – then they arrive even when Cardex is closed.'); set.append(pp); }
    [['water', '💧 Water', [60, 90, 120, 180]], ['posture', '🧍 Posture', [30, 45, 60, 90, 120]]].forEach(([k, name, steps]) => {
      const c = s[k], row = el('div', 'nd-set');
      const on = el('input'); on.type = 'checkbox'; on.checked = c.on; on.id = 'nd-' + k;
      const lab = el('label', 'nd-on'); lab.htmlFor = on.id; lab.append(on, el('b', '', name));
      const ev = el('select'); steps.forEach(n => ev.append(new Option(n < 60 ? `every ${n} min` : `every ${n / 60 % 1 ? (n / 60).toFixed(1) : n / 60} h`, n))); ev.value = String(c.every); ev.setAttribute('aria-label', name + ' how often');
      const fr = el('input'); fr.type = 'time'; fr.value = c.from; fr.setAttribute('aria-label', name + ' from');
      const to = el('input'); to.type = 'time'; to.value = c.to; to.setAttribute('aria-label', name + ' until');
      const upd = () => { const x = settings(); x[k] = { on: on.checked, every: Number(ev.value), from: fr.value || c.from, to: to.value || c.to }; if (x[k].to <= x[k].from) { HUB.toast('“Until” must be after “from”'); return; } quiet = true; store.put(x); quiet = false; push(); draw(); };
      [on, ev, fr, to].forEach(x => x.onchange = upd);
      row.append(lab, ev, el('span', 'muted small', 'from'), fr, el('span', 'muted small', 'to'), to);
      set.append(row);
      if (c.on) set.append(el('p', 'nd-slots', slots(c).join(' · ')));
    });
    set.append(el('p', 'muted small', 'Change the glass size and the daily water goal in 🏋️ Fitness › Goals.'));
    root.append(set);
  }
  function addWater(ml) {
    const id = `d-${day()}-${device()}`, r = Object.assign({ id, kind: 'day', date: day(), water: 0 }, fit.get(id) || {});
    const before = water(), g = goals();
    r.water = Math.max(0, Math.min(20000, (r.water || 0) + ml));
    quiet = true; fit.put(r); quiet = false;
    if (ml > 0 && before < g.water && before + ml >= g.water) { HUB.toast('💧 Daily water goal reached!'); if (window.SND) SND.play('win'); }
    draw();
  }
  draw();
})();
