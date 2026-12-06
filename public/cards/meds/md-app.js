/*
 * ============================================================================
 *  md-app.js – Medicine & supplements (load last)
 * ============================================================================
 *  Synced (meds/meds.json):
 *    med  { id, type: 'med', name, icon, dose, times: ['08:00', '20:00'], days: [0-6] (empty = every day),
 *           stock, perDose, remind, paused, notes }
 *    take { id: 'tk-<medId>-<date>-<i>', type: 'take', med, date, slot: i, at }     one ticked dose
 *  Today: every dose due today in time order – tap to tick (again to untick). The stock counts
 *  down per dose (stock − perDose) and warns when about a week is left. Streak = days in a row
 *  with every dose taken. 🔔 = a daily reminder at each time (through the Reminders card's
 *  helper). This card does not give medical advice – follow your doctor's or the pharmacist's plan.
 *  XP: 'meds' (+2) per dose ticked.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('meds');
  const store = HUB.records('meds', 'meds/meds.json');
  const root = $('#mex');
  const ICONS = ['💊', '💉', '🧴', '🍊', '🐟', '☀️', '🌿', '🩹', '🫙'];
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey();
  const meds = () => store.all().filter(r => r.type === 'med').sort((a, b) => a.name.localeCompare(b.name));
  const takes = () => store.all().filter(r => r.type === 'take');
  const dueOn = (m, day) => !m.paused && (!(m.days || []).length || m.days.includes(new Date(day + 'T12:00').getDay()));
  const takenId = (m, day, i) => `tk-${m.id}-${day}-${i}`.slice(0, 120);
  const soon = () => { if (window.RM && RM.soon) RM.soon(); };
  function streak() {
    const ms = meds(); if (!ms.length) return 0; let n = 0;
    for (let i = 0; i < 400; i++) {
      const d = HUB.data.dayKey(Date.now() - i * 864e5), due = ms.filter(m => dueOn(m, d)).flatMap(m => (m.times || ['']).map((_, k) => takenId(m, d, k)));
      if (!due.length) continue;
      if (due.every(id => store.get(id))) n++; else if (i > 0) break; else continue;
    }
    return n;
  }

  function draw() {
    root.textContent = '';
    const ms = meds(), d = today();
    const doses = ms.filter(m => dueOn(m, d)).flatMap(m => (m.times && m.times.length ? m.times : ['']).map((t, i) => ({ m, t, i }))).sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
    const done = doses.filter(x => store.get(takenId(x.m, d, x.i))).length;
    const st = el('div', 'stats');
    [[`${done}/${doses.length}`, 'doses today'], [`🔥 ${streak()}`, 'days complete'], [String(ms.length), 'on the list']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    root.append(st);
    const p = el('div', 'panel'); p.append(el('h2', '', '📅 Today'));
    if (!doses.length) p.append(el('p', 'muted', ms.length ? 'Nothing due today.' : 'Add what you take – medicine, vitamins, supplements.'));
    doses.forEach(({ m, t, i }) => {
      const id = takenId(m, d, i), on = !!store.get(id), late = !on && t && t < new Date().toTimeString().slice(0, 5);
      const b = el('button', 'dose' + (on ? ' on' : '') + (late ? ' late' : '')); b.type = 'button';
      b.append(el('span', 'dt', t || 'any time'), el('span', 'di', m.icon || '💊'), (() => { const x = el('span', 'grow'); x.append(el('b', '', m.name), el('span', 'small muted', m.dose || '')); return x; })(), el('span', 'dc', on ? '✓' : ''));
      b.onclick = () => {
        if (on) { store.remove(id); if (m.stock != null && m.stock !== '') store.put(Object.assign({}, m, { stock: +m.stock + (+m.perDose || 1) })); }
        else { store.put({ id, type: 'take', med: m.id, date: d, slot: i, at: Date.now() }); HUB.activity.add('meds'); if (m.stock != null && m.stock !== '') store.put(Object.assign({}, m, { stock: Math.max(0, +m.stock - (+m.perDose || 1)) })); if (window.SND) SND.play('tap'); }
      };
      p.append(b);
    });
    root.append(p);
    // low stock
    const low = ms.filter(m => m.stock !== '' && m.stock != null && (m.times || ['x']).length && +m.stock / ((+m.perDose || 1) * Math.max(1, (m.times || ['x']).length)) <= 7);
    if (low.length) { const w = el('div', 'panel warnp'); w.append(el('h2', '', '🧾 Refill soon')); low.forEach(m => w.append(el('p', '', `${m.icon || '💊'} ${m.name}: ${m.stock} left (≈ ${Math.floor(+m.stock / ((+m.perDose || 1) * Math.max(1, (m.times || ['x']).length)))} days)`))); root.append(w); }
    const lp = el('div', 'panel'); lp.append(el('h2', '', '📋 Your list'));
    ms.forEach(m => { const r = el('div', 'mrow' + (m.paused ? ' paused' : '')); const t = el('div', 'grow'); t.append(el('b', '', `${m.icon || '💊'} ${m.name}`), el('div', 'small muted', [m.dose, (m.times || []).join(' · '), (m.days || []).length ? m.days.map(x => ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][x]).join(' ') : 'every day', m.stock !== '' && m.stock != null ? `stock ${m.stock}` : '', m.remind ? '🔔' : '', m.paused ? '⏸ paused' : ''].filter(Boolean).join(' · '))); r.append(t, btn('✎', 'sm', () => form(m), 'Edit')); lp.append(r); });
    lp.append(btn('+ Add', 'primary', () => form(null)));
    root.append(lp);
    // last 14 days
    if (ms.length) {
      const hp = el('div', 'panel'); hp.append(el('h2', '', '🗓 Last 14 days'));
      const g = el('div', 'hist');
      for (let k = 13; k >= 0; k--) { const day = HUB.data.dayKey(Date.now() - k * 864e5), due = ms.filter(m => dueOn(m, day)).flatMap(m => (m.times && m.times.length ? m.times : ['']).map((_, i) => takenId(m, day, i))); const got = due.filter(id => store.get(id)).length; const c = el('div', 'hd', String(new Date(day + 'T12:00').getDate())); c.style.setProperty('--p', due.length ? (got / due.length).toFixed(2) : '0'); c.title = `${day}: ${got}/${due.length}`; if (!due.length) c.classList.add('none'); g.append(c); }
      hp.append(g); root.append(hp);
    }
    root.append(el('p', 'small muted', 'ℹ️ A tracker only – it gives no medical advice. Follow the plan from your doctor or pharmacist.'));
  }

  function form(m) {
    const d = $('#dlg'); d.textContent = '';
    const x = m ? Object.assign({}, m) : { type: 'med', name: '', icon: '💊', dose: '', times: ['08:00'], days: [], stock: '', perDose: 1, remind: false, paused: false, notes: '' };
    d.append(el('h2', '', m ? 'Edit' : '💊 Add medicine or supplement'));
    const f = (l, n) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f('Name', el('input')); name.value = x.name; name.maxLength = 60; name.placeholder = 'e.g. Vitamin D';
    const ic = el('div', 'chips'); ICONS.forEach(i => { const b = el('button', 'chip' + (x.icon === i ? ' on' : ''), i); b.type = 'button'; b.onclick = () => { x.icon = i; ic.querySelectorAll('.chip').forEach(z => z.classList.toggle('on', z === b)); }; ic.append(b); }); d.append(ic);
    const dose = f('Dose', el('input')); dose.value = x.dose; dose.maxLength = 40; dose.placeholder = 'e.g. 1 tablet, 10 ml';
    const times = f('Times (comma separated, e.g. 08:00, 20:00 – empty = once, any time)', el('input')); times.value = (x.times || []).join(', '); times.maxLength = 80;
    d.append(el('div', 'fld', 'Days (none = every day)'));
    const days = el('div', 'chips'); ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].forEach((n, i) => { const b = el('button', 'chip' + ((x.days || []).includes(i) ? ' on' : ''), n); b.type = 'button'; b.onclick = () => { x.days = (x.days || []).includes(i) ? x.days.filter(z => z !== i) : (x.days || []).concat(i); b.classList.toggle('on'); }; days.append(b); }); d.append(days);
    const r = el('div', 'row'); d.append(r);
    const stock = el('input'); stock.type = 'number'; stock.min = 0; stock.value = x.stock; stock.placeholder = 'optional'; const per = el('input'); per.type = 'number'; per.min = 0.5; per.step = 0.5; per.value = x.perDose;
    [['In stock', stock], ['Per dose', per]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); r.append(w); });
    const tg = (label, k) => { const l = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.checked = !!x[k]; c.onchange = () => { x[k] = c.checked; }; l.append(c, el('span', '', label)); d.append(l); };
    tg('🔔 Remind me at these times (Reminders card)', 'remind'); tg('⏸ Paused', 'paused');
    const b = el('div', 'row');
    b.append(btn('Save', 'primary', () => {
      if (!name.value.trim()) return HUB.toast('Name it');
      const ts = times.value.split(/[,;\s]+/).map(s => s.trim()).filter(s => /^\d{1,2}:\d\d$/.test(s)).map(s => s.padStart(5, '0'));
      Object.assign(x, { name: name.value.trim(), dose: dose.value.trim(), times: ts, stock: stock.value === '' ? '' : +stock.value, perDose: +per.value || 1 });
      store.put(x); soon(); d.close();
    }));
    if (m) b.append(btn('🗑', 'danger', () => { if (confirm(`Delete “${m.name}”?`)) { store.remove(m.id); soon(); d.close(); } }, 'Delete'));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal(); name.focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
  setInterval(() => { if (!document.hidden && !$('#dlg').open) draw(); }, 60000);
})();
