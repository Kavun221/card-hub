/*
 * ============================================================================
 *  car-app.js – Vehicle log (load last)
 * ============================================================================
 *  Synced (car/log.json), told apart by type:
 *    vehicle { id, type: 'vehicle', name, plate (optional, shown only here), year, fuel }
 *    entry   { id, type: 'entry', vehicle, date, kind, km, cost, liters, note }
 *            kind: service · pkk (EU-kontroll) · tyres · fuel · insurance · repair · wash · other
 *    due     { id, type: 'due', vehicle, vehicleName, what, date }   what is coming (service, PKK, tyres)
 *  Screens: per vehicle – ⏰ Coming up (due list; the Reminders card sends a reminder 14 and 3 days
 *  before), 📒 Log (newest first), 💰 Costs (this year per kind, per month) and ⛽ fuel use
 *  (l/100 km from full-tank entries with km). Logging a service / PKK / tyre change offers to
 *  add the next one (service + 1 year, PKK + 2 years, tyres + 6 months).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('car');
  const store = HUB.records('car', 'car/log.json');
  const root = $('#cax');
  const KIND = { service: ['🔧', 'Service', 12], pkk: ['✅', 'EU-kontroll (PKK)', 24], tyres: ['🛞', 'Tyre change', 6], fuel: ['⛽', 'Fuel / charging', 0], insurance: ['🛡️', 'Insurance', 12], repair: ['🛠️', 'Repair', 0], wash: ['🧽', 'Wash', 0], other: ['📌', 'Other', 0] };
  let vid = HUB.store.get('carV', null), tab = 'due';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey();
  const nice = k => k ? new Date(k + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const daysTo = k => Math.round((new Date(k + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
  const of = t => store.all().filter(r => r.type === t);
  const soon = () => { if (window.RM && RM.soon) RM.soon(); };
  const addMonths = (k, m) => { const d = new Date(k + 'T12:00'); d.setMonth(d.getMonth() + m); return HUB.data.dayKey(d.getTime()); };

  function draw() {
    root.textContent = '';
    const vs = of('vehicle');
    if (!vs.find(v => v.id === vid)) vid = (vs[0] || {}).id || null;
    const top = el('div', 'row');
    if (vs.length > 1) { const s = el('select'); vs.forEach(v => s.append(new Option(v.name, v.id))); s.value = vid; s.onchange = () => { vid = s.value; HUB.store.set('carV', vid); draw(); }; s.setAttribute('aria-label', 'Vehicle'); top.append(s); }
    top.append(btn('+ Vehicle', vs.length ? 'sm' : 'primary', () => vform(null)));
    if (vid) top.append(btn('✎', 'sm', () => vform(vs.find(v => v.id === vid)), 'Edit vehicle'));
    root.append(top);
    if (!vid) { root.append(el('div', 'empty', '🚗 Add your car, motorbike or bike to log services, EU-kontroll, tyres, fuel and costs.')); return; }
    const v = vs.find(x => x.id === vid);
    root.append(el('h2', '', `🚗 ${v.name}${v.year ? ' · ' + v.year : ''}`));
    const tb = el('div', 'chips'); [['due', '⏰ Coming up'], ['log', '📒 Log'], ['cost', '💰 Costs & fuel']].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tb.append(c); }); root.append(tb);
    const r = el('div', 'row'); r.append(btn('+ Log entry', 'primary', () => eform(null)), btn('+ Coming up', '', () => dform(null))); root.append(r);
    ({ due: drawDue, log: drawLog, cost: drawCost })[tab]();
  }

  function drawDue() {
    const list = of('due').filter(x => x.vehicle === vid).sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) root.append(el('p', 'muted', 'Nothing planned. Add the next service, EU-kontroll or tyre change.'));
    list.forEach(x => { const n = daysTo(x.date), b = el('button', 'due' + (n < 0 ? ' late' : n < 30 ? ' soon' : '')); b.type = 'button'; b.onclick = () => dform(x); b.append(el('b', 'grow', x.what), el('span', 'small', n < 0 ? `${-n} days late` : `in ${n} days · ${nice(x.date)}`)); root.append(b); });
  }
  function drawLog() {
    const list = of('entry').filter(x => x.vehicle === vid).sort((a, b) => b.date.localeCompare(a.date));
    if (!list.length) root.append(el('p', 'muted', 'No entries yet.'));
    list.forEach(x => { const k = KIND[x.kind] || KIND.other, b = el('button', 'entry'); b.type = 'button'; b.onclick = () => eform(x); const t = el('span', 'grow'); t.append(el('b', '', `${k[0]} ${k[1]}`), el('span', 'small muted', [nice(x.date), x.km ? x.km.toLocaleString() + ' km' : '', x.liters ? x.liters + ' l' : '', x.note].filter(Boolean).join(' · '))); b.append(t, el('span', 'cost', x.cost ? Math.round(x.cost).toLocaleString() : '')); root.append(b); });
  }
  function drawCost() {
    const y = String(new Date().getFullYear()), list = of('entry').filter(x => x.vehicle === vid);
    const yr = list.filter(x => x.date.startsWith(y)), total = yr.reduce((a, x) => a + (+x.cost || 0), 0);
    const p = el('div', 'panel'); p.append(el('h2', '', `💰 ${y}: ${Math.round(total).toLocaleString()}`));
    Object.entries(KIND).forEach(([k, [i, n]]) => { const s = yr.filter(x => x.kind === k).reduce((a, x) => a + (+x.cost || 0), 0); if (s) { const r = el('div', 'crow'); const b = el('div', 'bar grow'); const f = el('div'); f.style.width = s / total * 100 + '%'; b.append(f); r.append(el('span', 'cl', `${i} ${n}`), b, el('span', 'small', Math.round(s).toLocaleString())); p.append(r); } });
    root.append(p);
    const fuel = list.filter(x => x.kind === 'fuel' && x.km && x.liters).sort((a, b) => a.km - b.km);
    const fp = el('div', 'panel'); fp.append(el('h2', '', '⛽ Fuel use'));
    if (fuel.length >= 2) { const km = fuel[fuel.length - 1].km - fuel[0].km, l = fuel.slice(1).reduce((a, x) => a + +x.liters, 0); fp.append(el('div', 'fbig', km > 0 ? `${(l / km * 100).toFixed(1)} l / 100 km` : '–'), el('p', 'small muted', `From ${fuel.length} fill-ups with km (fill the tank full each time for the best number).`)); }
    else fp.append(el('p', 'muted', 'Log at least two fill-ups with the km reading and litres.'));
    root.append(fp);
  }

  function vform(v) {
    const d = $('#dlg'); d.textContent = ''; const x = v ? Object.assign({}, v) : { type: 'vehicle', name: '', plate: '', year: '', fuel: 'petrol' };
    d.append(el('h2', '', v ? 'Edit vehicle' : '🚗 New vehicle'));
    const f = (l, n, val) => { n.value = val || ''; const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f('Name (e.g. Toyota Yaris)', el('input'), x.name); name.maxLength = 50; const plate = f('Plate (optional)', el('input'), x.plate); plate.maxLength = 12; const yr = f('Year', el('input'), x.year); yr.type = 'number';
    const fu = el('select'); ['petrol', 'diesel', 'electric', 'hybrid', 'bike'].forEach(k => fu.append(new Option(k, k))); f('Fuel', fu, x.fuel);
    const b = el('div', 'row'); b.append(btn('Save', 'primary', () => { if (!name.value.trim()) return; Object.assign(x, { name: name.value.trim(), plate: plate.value.trim().toUpperCase(), year: yr.value, fuel: fu.value }); const s = store.put(x); vid = s.id; HUB.store.set('carV', vid); d.close(); draw(); }));
    if (v) b.append(btn('🗑', 'danger', () => { if (confirm(`Delete ${v.name} and its log?`)) { store.all().filter(r => r.vehicle === v.id).forEach(r => store.remove(r.id)); store.remove(v.id); soon(); d.close(); } }, 'Delete'));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal(); name.focus();
  }
  function eform(e) {
    const d = $('#dlg'); d.textContent = ''; const x = e ? Object.assign({}, e) : { type: 'entry', vehicle: vid, date: today(), kind: 'fuel', km: '', cost: '', liters: '', note: '' };
    d.append(el('h2', '', e ? 'Edit entry' : '📒 Log entry'));
    const kc = el('div', 'chips'); Object.entries(KIND).forEach(([k, [i, n]]) => { const b = el('button', 'chip' + (x.kind === k ? ' on' : ''), `${i} ${n}`); b.type = 'button'; b.onclick = () => { x.kind = k; kc.querySelectorAll('.chip').forEach(z => z.classList.toggle('on', z === b)); lw.hidden = k !== 'fuel'; }; kc.append(b); }); d.append(kc);
    const r = el('div', 'row'); d.append(r);
    const dt = el('input'); dt.type = 'date'; dt.value = x.date; const km = el('input'); km.type = 'number'; km.min = 0; km.value = x.km; km.placeholder = 'km'; const co = el('input'); co.type = 'number'; co.min = 0; co.value = x.cost; co.placeholder = 'cost';
    [['Date', dt], ['Odometer', km], ['Cost', co]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); r.append(w); });
    const li = el('input'); li.type = 'number'; li.min = 0; li.step = 0.01; li.value = x.liters; const lw = el('label', 'fld'); lw.append(el('span', '', 'Litres (or kWh)'), li); lw.hidden = x.kind !== 'fuel'; d.append(lw);
    const no = el('input'); no.maxLength = 120; no.value = x.note; const nw = el('label', 'fld'); nw.append(el('span', '', 'Note'), no); d.append(nw);
    const b = el('div', 'row');
    b.append(btn('Save', 'primary', () => {
      Object.assign(x, { date: dt.value || today(), km: km.value ? +km.value : '', cost: co.value ? +co.value : '', liters: li.value ? +li.value : '', note: no.value.trim() });
      store.put(x); d.close();
      const m = (KIND[x.kind] || [])[2];
      if (!e && m) { const nextD = addMonths(x.date, m), v = of('vehicle').find(z => z.id === vid); if (confirm(`Add the next ${KIND[x.kind][1].toLowerCase()} on ${nice(nextD)} to “Coming up”?`)) { of('due').filter(z => z.vehicle === vid && z.what === KIND[x.kind][1]).forEach(z => store.remove(z.id)); store.put({ type: 'due', vehicle: vid, vehicleName: v ? v.name : '', what: KIND[x.kind][1], date: nextD }); soon(); } }
    }));
    if (e) b.append(btn('🗑', 'danger', () => { store.remove(e.id); d.close(); }, 'Delete'));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal();
  }
  function dform(x0) {
    const d = $('#dlg'); d.textContent = ''; const v = of('vehicle').find(z => z.id === vid);
    const x = x0 ? Object.assign({}, x0) : { type: 'due', vehicle: vid, vehicleName: v ? v.name : '', what: 'Service', date: addMonths(today(), 1) };
    d.append(el('h2', '', '⏰ Coming up'));
    const wh = el('input'); wh.setAttribute('list', 'carWhat'); wh.value = x.what; wh.maxLength = 50; const dl = el('datalist'); dl.id = 'carWhat'; Object.values(KIND).forEach(([, n]) => dl.append(new Option(n))); d.append(dl);
    const dt = el('input'); dt.type = 'date'; dt.value = x.date;
    [['What', wh], ['When', dt]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); });
    const b = el('div', 'row'); b.append(btn('Save', 'primary', () => { if (!wh.value.trim() || !dt.value) return; Object.assign(x, { what: wh.value.trim(), date: dt.value }); store.put(x); soon(); d.close(); }));
    if (x0) b.append(btn('✓ Done / remove', 'danger', () => { store.remove(x0.id); soon(); d.close(); }));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
})();
