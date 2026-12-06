/*
 * ============================================================================
 *  hm-app.js – Home & documents (load last)
 * ============================================================================
 *  Synced (home/items.json):
 *    { id, kind: 'item'|'doc', name, icon, room|holder, bought, price, warranty (date), expires (date),
 *      where (where the receipt / the document is kept), notes, remind }
 *  🏠 Things – what you own: bought, price, warranty until (+ “3 years from purchase” buttons).
 *  📄 Documents – passport, driving licence, ID card, insurance, bank cards, visa … with the
 *     expiry date. NEVER the number itself – only name, holder and date (+ where it is kept).
 *  ⏳ Expiring – everything with a date in the next 12 months, colour-coded (red < 30 days,
 *     orange < 90). Reminders 30 and 7 days before go through the Reminders card's helper.
 *  CSV export of the inventory (for insurance).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('home');
  const store = HUB.records('home', 'home/items.json');
  const root = $('#hox');
  const DOCS = [['🛂', 'Passport'], ['🪪', 'Driving licence'], ['🆔', 'National ID card'], ['💳', 'Bank card'], ['🏥', 'European health card (EHIC)'], ['🛡️', 'Home insurance'], ['✈️', 'Travel insurance'], ['🚗', 'Car insurance'], ['📃', 'Visa / residence permit']];
  let tab = 'soon';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey();
  const daysTo = k => Math.round((new Date(k + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
  const nice = k => k ? new Date(k + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
  const dateOf = x => x.kind === 'doc' ? x.expires : x.warranty;
  const soon = () => { if (window.RM && RM.soon) RM.soon(); };

  function draw() {
    root.textContent = '';
    const all = store.all();
    const tb = el('div', 'chips'); [['soon', '⏳ Expiring'], ['item', `🏠 Things (${all.filter(x => x.kind === 'item').length})`], ['doc', `📄 Documents (${all.filter(x => x.kind === 'doc').length})`]].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tb.append(c); });
    root.append(tb);
    if (tab === 'soon') {
      const list = all.filter(x => dateOf(x) && daysTo(dateOf(x)) <= 365).sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
      if (!list.length) root.append(el('div', 'empty', '✅ Nothing expires in the next 12 months. Add documents and warranties to keep track.'));
      list.forEach(x => root.append(row(x, true)));
      const r = el('div', 'row'); r.append(btn('+ Document', 'primary', () => form(null, 'doc')), btn('+ Thing', '', () => form(null, 'item'))); root.append(r);
      return;
    }
    const r = el('div', 'row'); r.append(btn(tab === 'doc' ? '+ Document' : '+ Thing', 'primary', () => form(null, tab)));
    if (tab === 'item' && all.some(x => x.kind === 'item')) r.append(btn('⇩ CSV for insurance', 'sm', csv));
    root.append(r);
    const list = all.filter(x => x.kind === tab).sort((a, b) => a.name.localeCompare(b.name));
    if (tab === 'item') { const v = list.reduce((a, x) => a + (+x.price || 0), 0); if (v) root.append(el('p', 'small muted', `Total value: ${v.toLocaleString()} (prices you entered)`)); }
    const groups = {}; list.forEach(x => { const g = (tab === 'item' ? x.room : x.holder) || (tab === 'item' ? 'Other' : 'Me'); (groups[g] = groups[g] || []).push(x); });
    Object.entries(groups).forEach(([g, xs]) => { root.append(el('h3', 'gh', g)); xs.forEach(x => root.append(row(x, false))); });
    if (!list.length) root.append(el('p', 'muted', tab === 'doc' ? 'Only the name, holder and expiry date are stored – never the document number.' : 'Add things worth remembering: electronics, furniture, bikes … with the warranty date.'));
  }

  function row(x, showKind) {
    const d = dateOf(x), n = d ? daysTo(d) : null;
    const r = el('button', 'hrow' + (n !== null ? (n < 0 ? ' gone' : n < 30 ? ' red' : n < 90 ? ' orange' : '') : '')); r.type = 'button'; r.onclick = () => form(x, x.kind);
    const t = el('span', 'grow'); t.append(el('b', '', `${x.icon || (x.kind === 'doc' ? '📄' : '📦')} ${x.name}`), el('span', 'small muted', [showKind ? (x.kind === 'doc' ? 'document' : 'warranty') : '', x.holder || x.room || '', x.where ? '📍 ' + x.where : '', x.price ? x.price : ''].filter(Boolean).join(' · ')));
    r.append(t, el('span', 'hdate', d ? (n < 0 ? `expired ${nice(d)}` : `${n} d · ${nice(d)}`) : ''));
    return r;
  }

  function form(x0, kind) {
    const d = $('#dlg'); d.textContent = '';
    const x = x0 ? Object.assign({}, x0) : { kind, name: '', icon: kind === 'doc' ? '📄' : '📦', remind: true };
    d.append(el('h2', '', x0 ? 'Edit' : kind === 'doc' ? '📄 New document' : '🏠 New thing'));
    if (kind === 'doc' && !x0) { const q = el('div', 'chips'); DOCS.forEach(([i, n]) => { const b = el('button', 'chip', `${i} ${n}`); b.type = 'button'; b.onclick = () => { name.value = n; x.icon = i; }; q.append(b); }); d.append(q); }
    const f = (l, n, v) => { n.value = v || ''; const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f('Name', el('input'), x.name); name.maxLength = 60;
    let who, bought, price, war, exp;
    if (kind === 'doc') { who = f('Whose (e.g. Me, Mum)', el('input'), x.holder); who.maxLength = 40; exp = f('Expires', el('input'), x.expires); exp.type = 'date'; d.append(el('p', 'small muted', '🔒 Don’t type document or card numbers here – only the date.')); }
    else {
      who = f('Room / place', el('input'), x.room); who.maxLength = 40;
      const r = el('div', 'row'); d.append(r);
      bought = el('input'); bought.type = 'date'; bought.value = x.bought || ''; price = el('input'); price.type = 'number'; price.min = 0; price.value = x.price || '';
      [['Bought', bought], ['Price', price]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); r.append(w); });
      war = f('Warranty until', el('input'), x.warranty); war.type = 'date';
      const q = el('div', 'row'); [1, 2, 3, 5].forEach(y => q.append(btn(`${y} yr`, 'sm', () => { const b0 = bought.value || today(); const dd = new Date(b0 + 'T12:00'); dd.setFullYear(dd.getFullYear() + y); war.value = HUB.data.dayKey(dd.getTime()); }, `Warranty ${y} years from purchase`))); d.append(q);
    }
    const where = f('Where the receipt / document is kept', el('input'), x.where); where.maxLength = 80;
    const notes = f('Notes', el('textarea'), x.notes); notes.rows = 2; notes.maxLength = 500;
    const tg = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.checked = x.remind !== false; tg.append(c, el('span', '', '🔔 Remind me 30 and 7 days before')); d.append(tg);
    const b = el('div', 'row');
    b.append(btn('Save', 'primary', () => {
      if (!name.value.trim()) return HUB.toast('Name it');
      if (/\d{6,}/.test(name.value + notes.value + where.value)) return HUB.toast('That looks like a number – please don’t store document or card numbers');
      Object.assign(x, { name: name.value.trim(), where: where.value.trim(), notes: notes.value.trim(), remind: c.checked });
      if (kind === 'doc') Object.assign(x, { holder: who.value.trim(), expires: exp.value }); else Object.assign(x, { room: who.value.trim(), bought: bought.value, price: price.value ? +price.value : '', warranty: war.value });
      store.put(x); soon(); d.close();
    }));
    if (x0) b.append(btn('🗑', 'danger', () => { if (confirm(`Delete “${x0.name}”?`)) { store.remove(x0.id); soon(); d.close(); } }, 'Delete'));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal(); name.focus();
  }

  function csv() {
    const q = s => `"${String(s || '').replace(/"/g, '""')}"`;
    const rows = store.all().filter(x => x.kind === 'item').map(x => [q(x.name), q(x.room), x.bought || '', x.price || '', x.warranty || '', q(x.where)].join(','));
    const a = el('a'); a.href = URL.createObjectURL(new Blob(['name,room,bought,price,warranty,receipt\n' + rows.join('\n')], { type: 'text/csv' })); a.download = 'home-inventory.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
})();
