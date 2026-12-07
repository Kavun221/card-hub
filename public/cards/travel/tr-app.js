/*
 * ============================================================================
 *  tr-app.js – Travel planner (load last)
 * ============================================================================
 *  A trip (synced: travel/trips.json):
 *    { id, name, place, flag, from: 'YYYY-MM-DD', to, lang: '' | course id (no, ta, de, fr, zh, ja),
 *      pack: [{ text, done }], docs: [{ text, done }], plan: { 'YYYY-MM-DD': [{ time, text }] },
 *      budget: number, costs: [{ text, amount }], currency, notes }
 *  🎒 Packing lists: reusable lists (6 built in + your own, kind 'packlist') – add one to a trip,
 *  or save a trip's packing list as a new list.
 *  Trip list → countdown (“✈️ 23 days”), progress of packing & documents.
 *  Open a trip: tabs 🎒 Packing · 📄 Documents · 🗓 Plan (one block per day) · 💰 Budget · 🗣 Phrases.
 *  📸 Journal: a short diary per day of the trip (text + a ★ rating + a highlight), and on the
 *  trip list 🌍 the countries you have been to (from finished trips' flags + ones you add yourself,
 *  synced as the record { id: 'visited', countries: ['🇯🇵 Japan', …] }).
 *  Phrases come from the Languages card's courses (window.LANGS – loaded on the page) and are read
 *  aloud with the device's voice. New trips get ready-made packing and document lists.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('travel');
  const store = HUB.records('travel', 'travel/trips.json');
  const root = $('#tr');
  const PACK = ['Passport / ID', 'Phone + charger', 'Power bank', 'Travel adapter', 'Headphones', 'Toothbrush & toiletries', 'Medicine', 'Clothes for each day', 'Underwear & socks', 'Comfortable shoes', 'Jacket / rain gear', 'Sunglasses', 'Book or e-reader', 'Water bottle', 'Snacks for the trip'];
  const DOCS = ['Passport valid 6+ months', 'Visa (if needed)', 'Flight tickets', 'Hotel booking', 'Travel insurance', 'European health card (EHIC)', 'Bank card + some cash', 'Driving licence', 'Copies of documents (photo / cloud)', 'Emergency contacts'];
  // 🎒 reusable packing lists – built in, plus your own ({ id, kind: 'packlist', icon, name, items } in travel/trips.json)
  const LISTS = [
    { id: 'b-weekend', icon: '🧳', name: 'Weekend away', items: ['Phone + charger', 'Toothbrush & toiletries', '2 sets of clothes', 'Pyjamas', 'Underwear & socks', 'Comfortable shoes', 'Wallet & keys', 'Medicine'] },
    { id: 'b-work', icon: '💼', name: 'Work trip', items: ['Laptop + charger', 'Phone + charger', 'Badge / ID card', 'Business clothes', 'Notebook & pen', 'Headphones', 'Power bank', 'Toiletries', 'Travel adapter'] },
    { id: 'b-cabin', icon: '🏔️', name: 'Cabin (hytte)', items: ['Wool sweater', 'Hiking boots', 'Rain jacket', 'Thermos', 'Food for the first day', 'Head torch', 'Sheets & towels', 'Board games', 'Matches', 'Kvikk Lunsj'] },
    { id: 'b-beach', icon: '🏖️', name: 'Beach holiday', items: ['Swimwear', 'Sunscreen', 'Sunglasses', 'Sun hat', 'Beach towel', 'Sandals', 'After-sun', 'Water bottle', 'A good book'] },
    { id: 'b-winter', icon: '❄️', name: 'Winter trip', items: ['Warm jacket', 'Thermal underwear', 'Hat, scarf & gloves', 'Wool socks', 'Winter boots', 'Lip balm', 'Hand cream', 'Ski goggles'] },
    { id: 'b-carry', icon: '✈️', name: 'Flight carry-on', items: ['Passport / ID', 'Boarding pass', 'Liquids bag (100 ml)', 'Headphones', 'Neck pillow', 'Snacks', 'Empty water bottle', 'Phone charger', 'Medicine', 'Pen for forms'] }
  ];
  const packLists = () => LISTS.concat(store.all().filter(x => x.kind === 'packlist').map(x => Object.assign({ mine: true }, x)));
  const PHRASE_UNITS = ['greet', 'intro', 'phrases', 'food', 'numbers', 'days', 'everyday'];
  let openId = null, tab = 'pack';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey(Date.now());
  const daysTo = k => Math.round((new Date(k + 'T12:00') - new Date(today() + 'T12:00')) / 86400000);
  const nice = k => k ? new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '?';
  const pct = list => list && list.length ? Math.round(list.filter(x => x.done).length / list.length * 100) : 0;
  const money = (n, c) => { try { return new Intl.NumberFormat([], { style: 'currency', currency: c || 'NOK', maximumFractionDigits: 0 }).format(n); } catch { return Math.round(n) + ' ' + (c || ''); } };
  const status = t => { const a = daysTo(t.from), b = daysTo(t.to || t.from); return a > 0 ? `✈️ in ${a} day${a === 1 ? '' : 's'}` : b >= 0 ? '🌴 travelling now' : '📸 done'; };

  function draw() {
    root.textContent = '';
    if (openId && store.get(openId)) return trip(store.get(openId));
    openId = null;
    const top = el('div', 'row'); top.append(btn('+ New trip', 'primary', () => form(null)), btn('🎒 Packing lists', '', listsManager)); root.append(top);
    const all = store.all().filter(x => x.id !== 'visited' && x.kind !== 'packlist').sort((a, b) => (a.from || '').localeCompare(b.from || ''));
    const up = all.filter(t => daysTo(t.to || t.from) >= 0), past = all.filter(t => daysTo(t.to || t.from) < 0).reverse();
    if (!all.length) { root.append(el('div', 'empty', '✈️ Plan your next trip: countdown, packing list, documents, a day plan, budget and phrases.')); return; }
    const card = t => { const c = el('button', 'trip'); c.type = 'button'; c.onclick = () => { openId = t.id; tab = 'pack'; draw(); }; c.append(el('span', 'tflag', t.flag || '✈️'), (() => { const m = el('span', 'grow'); m.append(el('b', '', t.name), el('span', 'small muted', `${t.place ? t.place + ' · ' : ''}${nice(t.from)} – ${nice(t.to)}`), el('span', 'small', `🎒 ${pct(t.pack)} % · 📄 ${pct(t.docs)} %`)); return m; })(), el('span', 'tcount', status(t))); return c; };
    up.forEach(t => root.append(card(t)));
    visited();
    if (past.length) { const d = el('details', 'panel'); d.append(el('summary', '', `📸 Past trips (${past.length})`)); past.forEach(t => d.append(card(t))); root.append(d); }
  }

  function trip(t) {
    const top = el('div', 'row'); top.append(btn('‹ Trips', 'sm', () => { openId = null; draw(); }), el('span', 'grow'), btn('✎', 'sm', () => form(t), 'Edit trip'));
    root.append(top);
    const h = el('div', 'panel thead'); h.append(el('div', 'bigflag', t.flag || '✈️'), (() => { const m = el('div', 'grow'); m.append(el('h2', '', t.name), el('div', 'muted', `${t.place || ''} · ${nice(t.from)} – ${nice(t.to)}`), el('div', 'tcount big', status(t))); return m; })());
    root.append(h);
    const tabs = el('div', 'chips');
    [['pack', '🎒 Packing'], ['docs', '📄 Documents'], ['plan', '🗓 Plan'], ['budget', '💰 Budget'], ['phrases', '🗣 Phrases'], ['journal', '📸 Journal']].forEach(([k, n]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), n); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tabs.append(c); });
    root.append(tabs);
    const p = el('div', 'panel'); root.append(p);
    if (tab === 'pack' || tab === 'docs') checklist(t, tab, p);
    if (tab === 'plan') plan(t, p);
    if (tab === 'budget') budget(t, p);
    if (tab === 'phrases') phrases(t, p);
    if (tab === 'journal') journal(t, p);
  }
  const save = t => store.put(t);

  function checklist(t, key, p) {
    const list = t[key] || [];
    const b = el('div', 'bar'); const f = el('div'); f.style.width = pct(list) + '%'; b.append(f); p.append(b, el('p', 'small muted', `${list.filter(x => x.done).length} of ${list.length} ${key === 'pack' ? 'packed' : 'ready'}`));
    list.forEach((x, i) => { const l = el('div', 'ck' + (x.done ? ' done' : '')); const c = el('input'); c.type = 'checkbox'; c.checked = !!x.done; c.id = `${key}${i}`; c.onchange = () => { t[key] = list.map((y, j) => j === i ? Object.assign({}, y, { done: c.checked }) : y); save(t); }; const lab = el('label', 'grow', x.text); lab.htmlFor = c.id; l.append(c, lab, btn('✕', 'sm ghost', () => { t[key] = list.filter((_, j) => j !== i); save(t); }, 'Remove')); p.append(l); });
    const add = el('div', 'row'); const i = el('input'); i.className = 'grow'; i.maxLength = 80; i.placeholder = key === 'pack' ? 'Add an item…' : 'Add a document…';
    const go = () => { if (!i.value.trim()) return; t[key] = list.concat({ text: i.value.trim(), done: false }); save(t); };
    i.onkeydown = e => { if (e.key === 'Enter') go(); };
    add.append(i, btn('+', 'primary', go, 'Add')); p.append(add);
    if (list.some(x => x.done)) p.append(btn('↺ Untick all (for the trip home)', 'sm', () => { t[key] = list.map(x => Object.assign({}, x, { done: false })); save(t); }));
    if (key === 'pack') {
      const r = el('div', 'row');
      r.append(btn('🎒 Add from a list', 'sm', () => pickList(t)), btn('💾 Save as a list', 'sm', () => {
        const name = prompt('Name of the new packing list', t.name ? `Like ${t.name}` : 'My list'); if (!name) return;
        store.put({ id: 'pl-' + HUB.newId(), kind: 'packlist', icon: t.flag || '🎒', name: name.slice(0, 40), items: list.map(x => x.text) });
        HUB.toast('💾 Saved – find it under 🎒 Packing lists');
      }));
      p.append(r);
    }
  }

  /** add the items of a packing list to a trip (items already there are skipped) */
  function pickList(t) {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '🎒 Add from a packing list'), el('p', 'small muted', 'Items you already have are skipped.'));
    const g = el('div', 'pl-grid');
    packLists().forEach(l => g.append(btn(`${l.icon} ${l.name} (${l.items.length})`, '', () => {
      const have = new Set((t.pack || []).map(x => x.text.toLowerCase()));
      const add = l.items.filter(x => !have.has(x.toLowerCase())).map(text => ({ text, done: false }));
      t.pack = (t.pack || []).concat(add); save(t); d.close(); HUB.toast(`+ ${add.length} item${add.length === 1 ? '' : 's'}`);
    })));
    d.append(g, btn('Cancel', '', () => d.close())); d.showModal();
  }
  /** see, make and edit packing lists */
  function listsManager() {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '🎒 Packing lists'), el('p', 'small muted', 'Reusable lists – add one to any trip from its 🎒 Packing tab.'));
    packLists().forEach(l => {
      const det = el('details', 'pl-item'); const sum = el('summary'); sum.textContent = `${l.icon} ${l.name} · ${l.items.length} items${l.mine ? '' : ' · built in'}`; det.append(sum);
      if (l.mine) {
        const ta = el('textarea'); ta.rows = Math.min(12, l.items.length + 1); ta.value = l.items.join('\n'); ta.setAttribute('aria-label', 'One item per line');
        const r = el('div', 'row'); r.append(btn('Save', 'sm primary', () => { store.put(Object.assign({}, store.get(l.id), { items: ta.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 120) })); HUB.toast('Saved'); }), btn('Delete', 'sm danger', () => { if (confirm('Delete this list?')) { store.remove(l.id); listsManager(); } }));
        det.append(ta, r);
      } else det.append(el('p', 'small', l.items.join(' · ')));
      d.append(det);
    });
    const r = el('div', 'row'); r.append(btn('+ New list', 'primary', () => { const name = prompt('Name of the list'); if (!name) return; store.put({ id: 'pl-' + HUB.newId(), kind: 'packlist', icon: '🎒', name: name.slice(0, 40), items: [] }); listsManager(); }), btn('Close', '', () => d.close()));
    d.append(r); if (!d.open) d.showModal();
  }

  function plan(t, p) {
    if (!t.from) { p.append(el('p', 'muted', 'Add the dates of the trip first (✎).')); return; }
    const n = Math.min(60, Math.max(1, daysTo(t.to || t.from) - daysTo(t.from) + 1));
    for (let i = 0; i < n; i++) {
      const d = new Date(t.from + 'T12:00'); d.setDate(d.getDate() + i); const k = HUB.data.dayKey(d.getTime()), items = ((t.plan || {})[k] || []).slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
      const day = el('div', 'pday' + (k === today() ? ' now' : '')); day.append(el('b', '', `Day ${i + 1} · ${nice(k)}`));
      items.forEach((x, j) => { const r = el('div', 'pit'); r.append(el('span', 'ptime', x.time || '–'), el('span', 'grow', x.text), btn('✕', 'sm ghost', () => { t.plan = Object.assign({}, t.plan, { [k]: items.filter((_, z) => z !== j) }); save(t); }, 'Remove')); day.append(r); });
      const add = el('div', 'row'); const tm = el('input'); tm.type = 'time'; tm.setAttribute('aria-label', 'Time'); const tx = el('input'); tx.className = 'grow'; tx.maxLength = 100; tx.placeholder = 'Museum, dinner at…, train 14:05';
      const go = () => { if (!tx.value.trim()) return; t.plan = Object.assign({}, t.plan, { [k]: items.concat({ time: tm.value, text: tx.value.trim() }) }); save(t); };
      tx.onkeydown = e => { if (e.key === 'Enter') go(); };
      add.append(tm, tx, btn('+', 'sm', go, 'Add')); day.append(add); p.append(day);
    }
  }

  function budget(t, p) {
    const costs = t.costs || [], spent = costs.reduce((a, c) => a + c.amount, 0), c = t.currency || 'NOK';
    const st = el('div', 'stats');
    [[money(t.budget || 0, c), 'budget'], [money(spent, c), 'planned / spent'], [money((t.budget || 0) - spent, c), (t.budget || 0) - spent >= 0 ? 'left' : 'over']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    p.append(st);
    if (t.budget) { const b = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, spent / t.budget * 100) + '%'; if (spent > t.budget) f.style.background = 'var(--hub-bad)'; b.append(f); b.style.margin = '10px 0'; p.append(b); }
    costs.forEach((x, i) => { const r = el('div', 'pit'); r.append(el('span', 'grow', x.text), el('b', '', money(x.amount, c)), btn('✕', 'sm ghost', () => { t.costs = costs.filter((_, j) => j !== i); save(t); }, 'Remove')); p.append(r); });
    const add = el('div', 'row'); const tx = el('input'); tx.className = 'grow'; tx.placeholder = 'Flights, hotel, food, tickets…'; tx.maxLength = 60; const am = el('input'); am.type = 'number'; am.min = 0; am.placeholder = c; am.style.width = '110px';
    add.append(tx, am, btn('+', 'primary', () => { const n = Number(am.value); if (!tx.value.trim() || !(n > 0)) return; t.costs = costs.concat({ text: tx.value.trim(), amount: n }); save(t); }, 'Add')); p.append(add);
    p.append(el('p', 'small muted', 'Tip: save up for it with a goal in Budget & savings.'));
  }

  function phrases(t, p) {
    const L = window.LANGS || {}, ids = Object.keys(L);
    const sel = el('select'); sel.append(new Option('Choose a language…', '')); ids.forEach(id => sel.append(new Option(`${L[id].flag} ${L[id].name}`, id))); sel.value = t.lang || '';
    sel.onchange = () => { t.lang = sel.value; save(t); };
    const w = el('label', 'fld'); w.append(el('span', '', 'Language of the trip'), sel); p.append(w);
    const c = L[t.lang]; if (!c) { p.append(el('p', 'muted', 'Pick the language and you get useful phrases from your language course, with read-aloud.')); return; }
    const units = [];
    (c.levels || []).slice(0, 2).forEach(l => (l.units || []).forEach(u => { if (u.kind !== 'grammar' && u.kind !== 'script' && u.id !== 'alphabet' && PHRASE_UNITS.some(k => u.id.startsWith(k))) units.push(u); }));
    if (!units.length) (c.levels || [])[0].units.filter(u => u.kind !== 'grammar' && u.kind !== 'script').slice(1, 5).forEach(u => units.push(u));
    // read-aloud: the Voice pack (assets/voice.js)
    units.forEach(u => {
      const d = el('details', 'punit'); d.append(el('summary', '', `${u.icon || '💬'} ${u.title}`));
      (u.items || []).forEach(it => { const r = el('div', 'phr'); const s = btn('🔊', 'sm ghost', () => { HUB.voice.speak(it[0], c.tts, { rate: 0.9 })}, 'Read aloud'); const m = el('span', 'grow'); m.append(el('b', '', it[0]), el('span', 'small muted', it[1])); r.append(s, m); d.append(r); });
      p.append(d);
    });
    p.append(el('p', 'small muted', `From the ${c.name} course in the Languages card.`));
  }

  /** 📸 one entry per day of the trip: what happened, a highlight and 1–5 ★ */
  function journal(t, p) {
    if (!t.from) { p.append(el('p', 'muted', 'Add the dates of the trip first (✎).')); return; }
    const n = Math.min(60, Math.max(1, daysTo(t.to || t.from) - daysTo(t.from) + 1)), J = t.journal || {};
    p.append(el('p', 'small muted', 'A few lines each evening – in a year you will be glad you did.'));
    for (let i = 0; i < n; i++) {
      const d = new Date(t.from + 'T12:00'); d.setDate(d.getDate() + i); const k = HUB.data.dayKey(d.getTime()), e = J[k] || {};
      if (k > today() && !e.text) continue;
      const box = el('div', 'jday'); box.append(el('b', '', `Day ${i + 1} · ${nice(k)}`));
      const stars = el('div', 'jstars'); [1, 2, 3, 4, 5].forEach(sN => { const b = btn('★', 'sm jstar' + ((e.stars || 0) >= sN ? ' on' : ''), () => { t.journal = Object.assign({}, t.journal, { [k]: Object.assign({}, e, { stars: sN }) }); save(t); }, `${sN} stars`); stars.append(b); });
      const hl = el('input'); hl.placeholder = '✨ Highlight of the day'; hl.maxLength = 100; hl.value = e.hl || '';
      const tx = el('textarea'); tx.rows = 3; tx.maxLength = 2000; tx.placeholder = 'What did you do, eat, see?'; tx.value = e.text || '';
      const sv = () => { t.journal = Object.assign({}, t.journal, { [k]: Object.assign({}, e, { hl: hl.value.trim(), text: tx.value.trim() }) }); save(t); };
      hl.onchange = sv; tx.onchange = sv;
      box.append(stars, hl, tx); p.append(box);
    }
    if (n && today() < t.from) p.append(el('p', 'muted', 'The journal opens on the first day of the trip.'));
  }
  /** 🌍 countries visited */
  function visited() {
    const rec = store.get('visited') || { id: 'visited', countries: [] };
    const fromTrips = store.all().filter(x => x.name && x.kind !== 'packlist' && daysTo(x.from || '9999-01-01') <= 0).map(x => `${x.flag || '✈️'} ${x.place || x.name}`);
    const all = [...new Set(rec.countries.concat(fromTrips))];
    const p = el('details', 'panel'); p.append(el('summary', '', `🌍 Places I have been (${all.length})`));
    const g = el('div', 'chips'); all.forEach(c => { const ch = el('span', 'chip', c); g.append(ch); }); p.append(g);
    const r = el('div', 'row'); const i = el('input', 'grow'); i.placeholder = 'Add a place, e.g. 🇱🇰 Sri Lanka'; i.maxLength = 40;
    r.append(i, btn('+', 'sm', () => { if (i.value.trim()) store.put(Object.assign({}, rec, { countries: [...new Set(rec.countries.concat(i.value.trim()))] })); }, 'Add place'));
    p.append(r); root.append(p);
  }

  function form(t) {
    const d = $('#dlg'); d.textContent = '';
    const x = t ? Object.assign({}, t) : { name: '', place: '', flag: '✈️', from: '', to: '', lang: '', pack: PACK.map(text => ({ text, done: false })), docs: DOCS.map(text => ({ text, done: false })), plan: {}, budget: 0, costs: [], currency: 'NOK' };
    d.append(el('h2', '', t ? 'Edit trip' : '✈️ New trip'));
    const inp = (label, k, attrs = {}) => { const i = el('input'); Object.assign(i, attrs); i.value = x[k] || ''; const w = el('label', 'fld'); w.append(el('span', '', label), i); return [w, i]; };
    const [nw, name] = inp('Trip', 'name', { maxLength: 60, placeholder: 'Summer in Japan' }); d.append(nw);
    const row = el('div', 'row'); const [pw, place] = inp('Where', 'place', { maxLength: 60, placeholder: 'Tokyo, Kyoto' }); pw.classList.add('grow'); const [fw, flag] = inp('Flag / emoji', 'flag', { maxLength: 8 }); flag.style.width = '80px'; row.append(pw, fw); d.append(row);
    const r2 = el('div', 'row'); const [aw, from] = inp('From', 'from', { type: 'date' }); const [bw, to] = inp('To', 'to', { type: 'date' }); r2.append(aw, bw); d.append(r2);
    const r3 = el('div', 'row'); const [cw, bud] = inp('Budget', 'budget', { type: 'number', min: 0 }); const cur = el('select'); ['NOK', 'EUR', 'USD', 'GBP', 'SEK', 'DKK', 'INR', 'LKR', 'JPY'].forEach(c => cur.append(new Option(c, c))); cur.value = x.currency || 'NOK'; const cuw = el('label', 'fld'); cuw.append(el('span', '', 'Currency'), cur); r3.append(cw, cuw); d.append(r3);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { if (!name.value.trim()) { HUB.toast('Give the trip a name'); return; } Object.assign(x, { name: name.value.trim(), place: place.value.trim(), flag: flag.value.trim() || '✈️', from: from.value, to: to.value || from.value, budget: Number(bud.value) || 0, currency: cur.value }); const saved = store.put(x); openId = saved.id; d.close(); draw(); }), btn('Cancel', '', () => d.close()));
    if (t) r.append(btn('🗑', 'danger', () => { if (confirm(`Delete “${t.name}”?`)) { store.remove(t.id); openId = null; d.close(); } }, 'Delete'));
    d.append(r); d.showModal();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
})();
