/*
 * ============================================================================
 *  bu-app.js – Budget & savings (load last)
 * ============================================================================
 *  Synced records (budget/data.json), one store, told apart by `type`:
 *    tx       { id, type: 'tx', date: 'YYYY-MM-DD', amount (always positive), dir: 'out'|'in', cat, note }
 *    budget   { id: 'b-<cat>', type: 'budget', cat, limit }           monthly limit per category
 *    goal     { id, type: 'goal', name, icon, target, deadline, deposits: [{ at, amount, note }] }
 *    settings { id: 'settings', type: 'settings', currency: 'NOK' }
 *    sub      { id, type: 'sub', name, icon, amount, every: 'month'|'year'|'week', next (date), remind }
 *    worth    { id: 'w-<YYYY-MM>', type: 'worth', month, savings, invest, other, debt }
 *  Tabs: 📅 Month (in / out / left, spending per category with budget bars, the list) ·
 *        🔁 Subscriptions (cost per month and per year, renewal dates; the Reminders card warns
 *        3 days before a renewal; “✓ Paid” moves the date on and logs an expense) ·
 *        📈 Net worth (one snapshot a month: savings, investments, other, debt → a line; just
 *        numbers – no advice) ·
 *        🎯 Goals (progress, “save X per month to make it”, deposits, 🧮 “Can I afford it?”: how many
 *        months a purchase takes with what you save on average) · 📊 Year (12 months)
 *  BU.monthTotals(txs, 'YYYY-MM') and BU.perMonth(goal) are exported for tests.
 *  Money is never sent anywhere except your own private sync repo.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('budget');
  const store = HUB.records('budget', 'budget/data.json');
  const root = $('#bu');
  const CATS = { out: ['🏠 Rent & home', '🛒 Groceries', '🍔 Eating out', '🚌 Transport', '📱 Bills & subscriptions', '🎓 Courses & certs', '👕 Clothes', '🎮 Fun', '🏋️ Health & gym', '🎁 Gifts', '✈️ Travel', '📦 Other'], in: ['💼 Salary', '💸 Side income', '🎁 Gift', '↩️ Refund', '📦 Other'] };
  let tab = 'month', month = new Date().toISOString().slice(0, 7);
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const cur = () => (store.get('settings') || {}).currency || 'NOK';
  const money = n => { try { return new Intl.NumberFormat([], { style: 'currency', currency: cur(), maximumFractionDigits: 0 }).format(n); } catch { return Math.round(n) + ' ' + cur(); } };
  const of = t => store.all().filter(r => r.type === t);
  const monthTotals = (txs, m) => { const list = txs.filter(t => (t.date || '').startsWith(m)); const inc = list.filter(t => t.dir === 'in').reduce((a, t) => a + t.amount, 0), out = list.filter(t => t.dir !== 'in').reduce((a, t) => a + t.amount, 0); const cats = {}; list.filter(t => t.dir !== 'in').forEach(t => { cats[t.cat] = (cats[t.cat] || 0) + t.amount; }); return { inc, out, left: inc - out, cats, list }; };
  const saved = g => (g.deposits || []).reduce((a, d) => a + d.amount, 0);
  const perMonth = (g, now = new Date()) => { if (!g.deadline) return 0; const end = new Date(g.deadline + 'T12:00'), months = Math.max(1, (end.getFullYear() - now.getFullYear()) * 12 + end.getMonth() - now.getMonth()); return Math.max(0, Math.ceil((g.target - saved(g)) / months)); };
  const mName = m => new Date(m + '-15').toLocaleDateString([], { month: 'long', year: 'numeric' });
  const shift = d => { const t = new Date(month + '-15'); t.setMonth(t.getMonth() + d); month = t.toISOString().slice(0, 7); draw(); };

  function draw() {
    root.textContent = '';
    const tabs = el('div', 'chips tabs');
    [['month', '📅 Month'], ['subs', '🔁 Subscriptions'], ['goals', '🎯 Savings goals'], ['worth', '📈 Net worth'], ['year', '📊 Year']].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tabs.append(c); });
    tabs.append(el('span', 'grow'), btn('⚙', 'sm', settings, 'Settings'));
    root.append(tabs);
    ({ month: drawMonth, subs: drawSubs, goals: drawGoals, worth: drawWorth, year: drawYear })[tab]();
  }

  function drawMonth() {
    const bar = el('div', 'mbar'); bar.append(btn('‹', 'sm', () => shift(-1), 'Previous month'), el('b', 'grow mname', mName(month)), btn('›', 'sm', () => shift(1), 'Next month'));
    root.append(bar);
    const t = monthTotals(of('tx'), month);
    const st = el('div', 'stats');
    [[money(t.inc), '⬇ in'], [money(t.out), '⬆ out'], [money(t.left), t.left >= 0 ? '✓ left' : '⚠ over']].forEach(([v, k], i) => { const x = el('div', 'stat' + (i === 2 ? (t.left >= 0 ? ' good' : ' bad') : '')); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    root.append(st);
    const r = el('div', 'row'); r.append(btn('− Expense', 'primary', () => txForm(null, 'out')), btn('+ Income', '', () => txForm(null, 'in')), btn('⇩ CSV', 'sm', csv, 'Download this month as CSV'));
    root.append(r);
    // categories + budgets
    const budgets = Object.fromEntries(of('budget').map(b => [b.cat, b.limit]));
    const cp = el('div', 'panel'); cp.append(el('h2', '', 'Spending per category'));
    const cats = [...new Set(Object.keys(t.cats).concat(Object.keys(budgets)))].sort((a, b) => (t.cats[b] || 0) - (t.cats[a] || 0));
    if (!cats.length) cp.append(el('p', 'muted', 'No spending this month yet.'));
    cats.forEach(c => {
      const spent = t.cats[c] || 0, lim = budgets[c], row = el('button', 'crow'); row.type = 'button'; row.onclick = () => budgetForm(c);
      const top = el('div', 'ctop'); top.append(el('span', 'grow', c), el('b', '', money(spent)), el('span', 'muted small', lim ? ` / ${money(lim)}` : ' · set budget'));
      row.append(top);
      if (lim) { const b = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, spent / lim * 100) + '%'; if (spent > lim) f.classList.add('over'); else if (spent > lim * 0.85) f.classList.add('near'); b.append(f); row.append(b); }
      cp.append(row);
    });
    cp.append(btn('+ Budget for a category', 'sm', () => budgetForm('')));
    root.append(cp);
    // list
    const lp = el('div', 'panel'); lp.append(el('h2', '', `Transactions (${t.list.length})`));
    t.list.sort((a, b) => b.date.localeCompare(a.date) || b.updated - a.updated).forEach(x => { const row = el('button', 'tx'); row.type = 'button'; row.onclick = () => txForm(x); row.append(el('span', 'muted small', x.date.slice(8)), el('span', 'grow', `${x.cat}${x.note ? ' · ' + x.note : ''}`), el('b', x.dir === 'in' ? 'inc' : '', (x.dir === 'in' ? '+' : '−') + money(x.amount))); lp.append(row); });
    root.append(lp);
  }

  function txForm(x, dir) {
    const d = $('#dlg'); d.textContent = '';
    const t = x ? Object.assign({}, x) : { type: 'tx', dir, date: month === new Date().toISOString().slice(0, 7) ? HUB.data.dayKey(Date.now()) : month + '-01', amount: 0, cat: CATS[dir][0], note: '' };
    d.append(el('h2', '', t.dir === 'in' ? '+ Income' : '− Expense'));
    const amt = el('input'); amt.type = 'number'; amt.inputMode = 'decimal'; amt.min = 0; amt.step = '0.01'; amt.value = t.amount || ''; amt.placeholder = '0';
    const a = el('label', 'fld'); a.append(el('span', '', `Amount (${cur()})`), amt); d.append(a);
    const cs = el('div', 'chips catpick');
    CATS[t.dir].forEach(c => { const b = el('button', 'chip' + (t.cat === c ? ' on' : ''), c); b.type = 'button'; b.onclick = () => { t.cat = c; cs.querySelectorAll('.chip').forEach(z => z.classList.toggle('on', z === b)); }; cs.append(b); });
    d.append(cs);
    const row = el('div', 'row');
    const date = el('input'); date.type = 'date'; date.value = t.date; const dw = el('label', 'fld'); dw.append(el('span', '', 'Date'), date); row.append(dw);
    const note = el('input'); note.maxLength = 80; note.value = t.note; note.placeholder = 'optional'; const nw = el('label', 'fld grow'); nw.append(el('span', '', 'Note'), note); row.append(nw);
    d.append(row);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { const n = Number(amt.value); if (!(n > 0)) { HUB.toast('Type an amount'); return; } t.amount = Math.round(n * 100) / 100; t.date = date.value || t.date; t.note = note.value.trim(); store.put(t); d.close(); }), btn('Cancel', '', () => d.close()));
    if (x) r.append(btn('🗑', 'danger', () => { store.remove(x.id); d.close(); }, 'Delete'));
    d.append(r); d.showModal(); amt.focus();
  }

  function budgetForm(cat) {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '📊 Monthly budget'));
    const sel = el('select'); CATS.out.forEach(c => sel.append(new Option(c, c))); if (cat) sel.value = cat;
    const sw = el('label', 'fld'); sw.append(el('span', '', 'Category'), sel); d.append(sw);
    const lim = el('input'); lim.type = 'number'; lim.min = 0; const old = () => store.get('b-' + sel.value); lim.value = old() ? old().limit : '';
    sel.onchange = () => { lim.value = old() ? old().limit : ''; };
    const lw = el('label', 'fld'); lw.append(el('span', '', `Limit per month (${cur()}) – empty = no budget`), lim); d.append(lw);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { const n = Number(lim.value); if (n > 0) store.put({ id: 'b-' + sel.value, type: 'budget', cat: sel.value, limit: n }); else if (old()) store.remove('b-' + sel.value); d.close(); }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  /* ------------------------------ 🔁 subscriptions ------------------------------ */
  const perMonthOf = x => x.every === 'year' ? x.amount / 12 : x.every === 'week' ? x.amount * 52 / 12 : x.amount;
  const nextDate = (k, every) => { const d = new Date(k + 'T12:00'); if (every === 'year') d.setFullYear(d.getFullYear() + 1); else if (every === 'week') d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1); return HUB.data.dayKey(d.getTime()); };
  const soonRM = () => { if (window.RM && RM.soon) RM.soon(); };
  function drawSubs() {
    const subs = of('sub').sort((a, b) => (a.next || '9').localeCompare(b.next || '9')), m = subs.reduce((a, x) => a + perMonthOf(x), 0);
    const st = el('div', 'stats'); [[money(m), 'per month'], [money(m * 12), 'per year'], [String(subs.length), 'subscriptions']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    root.append(st, btn('+ Subscription', 'primary', () => subForm(null)));
    subs.forEach(x => {
      const n = x.next ? Math.round((new Date(x.next + 'T12:00') - new Date(HUB.data.dayKey() + 'T12:00')) / 864e5) : null;
      const r = el('div', 'subrow' + (n !== null && n <= 3 ? ' soon' : ''));
      const t = el('button', 'grow submain'); t.type = 'button'; t.onclick = () => subForm(x);
      t.append(el('b', '', `${x.icon || '🔁'} ${x.name}`), el('span', 'small muted', `${money(x.amount)} / ${x.every}${x.next ? ` · renews ${n === 0 ? 'today' : n < 0 ? `${-n} d ago` : `in ${n} d`}` : ''}`));
      r.append(t, btn('✓ Paid', 'sm', () => { store.put({ type: 'tx', dir: 'out', date: HUB.data.dayKey(), amount: x.amount, cat: '📱 Bills & subscriptions', note: x.name }); store.put(Object.assign({}, x, { next: nextDate(x.next || HUB.data.dayKey(), x.every) })); soonRM(); HUB.toast('Logged as an expense'); }, 'Mark as paid – logs an expense'));
      root.append(r);
    });
    if (subs.length) root.append(el('p', 'small muted', `💡 That is ${money(m * 12)} a year. Cancel what you have not used for a month.`));
  }
  function subForm(x0) {
    const d = $('#dlg'); d.textContent = ''; const x = x0 ? Object.assign({}, x0) : { type: 'sub', name: '', icon: '🔁', amount: 0, every: 'month', next: HUB.data.dayKey(), remind: true };
    d.append(el('h2', '', x0 ? 'Edit subscription' : '🔁 New subscription'));
    const q = el('div', 'chips'); [['🎬', 'Netflix'], ['🎵', 'Spotify'], ['📺', 'Disney+'], ['☁️', 'iCloud'], ['🏋️', 'Gym'], ['📱', 'Phone'], ['🎓', 'Course platform']].forEach(([i, n]) => { const b = el('button', 'chip', `${i} ${n}`); b.type = 'button'; b.onclick = () => { name.value = n; x.icon = i; }; q.append(b); }); d.append(q);
    const f = (l, n, v) => { n.value = v == null ? '' : v; const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f('Name', el('input'), x.name); name.maxLength = 40;
    const r = el('div', 'row'); d.append(r);
    const am = el('input'); am.type = 'number'; am.min = 0; am.step = '0.01'; am.value = x.amount || ''; const ev = el('select'); [['month', 'every month'], ['year', 'every year'], ['week', 'every week']].forEach(([k, t]) => ev.append(new Option(t, k))); ev.value = x.every;
    const nx = el('input'); nx.type = 'date'; nx.value = x.next || '';
    [[`Amount (${cur()})`, am], ['How often', ev], ['Next payment', nx]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); r.append(w); });
    const tg = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.checked = x.remind !== false; tg.append(c, el('span', '', '🔔 Remind me 3 days before it renews')); d.append(tg);
    const b = el('div', 'row'); b.append(btn('Save', 'primary', () => { if (!name.value.trim() || !(+am.value > 0)) return HUB.toast('Name and amount please'); Object.assign(x, { name: name.value.trim(), amount: +am.value, every: ev.value, next: nx.value, remind: c.checked }); store.put(x); soonRM(); d.close(); }));
    if (x0) b.append(btn('🗑 Cancelled it', 'danger', () => { store.remove(x0.id); soonRM(); d.close(); HUB.toast(`🎉 ${money(perMonthOf(x0) * 12)} a year saved`); }));
    b.append(btn('Cancel', '', () => d.close())); d.append(b); d.showModal(); name.focus();
  }

  /* -------------------------------- 📈 net worth -------------------------------- */
  function drawWorth() {
    const snaps = of('worth').sort((a, b) => a.month.localeCompare(b.month)), m = new Date().toISOString().slice(0, 7), curS = store.get('w-' + m) || { id: 'w-' + m, type: 'worth', month: m, savings: '', invest: '', other: '', debt: '' };
    const val = x => (+x.savings || 0) + (+x.invest || 0) + (+x.other || 0) - (+x.debt || 0);
    const p = el('div', 'panel'); p.append(el('h2', '', `📈 ${mName(m)}`), el('p', 'small muted', 'Once a month: what you have and what you owe. Only numbers for you – no advice.'));
    const g = el('div', 'row wrapr');
    [['💰 Savings', 'savings'], ['📈 Investments', 'invest'], ['🏠 Other (car, home value…)', 'other'], ['💳 Debt (loans, credit)', 'debt']].forEach(([l, k]) => { const i = el('input'); i.type = 'number'; i.min = 0; i.value = curS[k]; i.onchange = () => store.put(Object.assign({}, store.get('w-' + m) || curS, { [k]: i.value === '' ? '' : +i.value })); const w = el('label', 'fld'); w.append(el('span', '', l), i); g.append(w); });
    p.append(g, el('div', 'wbig', money(val(curS))));
    root.append(p);
    if (snaps.length >= 2) {
      const cp = el('div', 'panel'); cp.append(el('h2', '', 'Over time'));
      const vals = snaps.map(val), mx = Math.max(...vals.map(Math.abs), 1), W = 600, H = 160;
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'wchart');
      const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * (W - 20) + 10},${H / 2 - v / mx * (H / 2 - 12)}`).join(' ');
      const base = document.createElementNS(NS, 'line'); base.setAttribute('x1', 0); base.setAttribute('x2', W); base.setAttribute('y1', H / 2); base.setAttribute('y2', H / 2); base.setAttribute('class', 'wbase');
      const pl = document.createElementNS(NS, 'polyline'); pl.setAttribute('points', pts); pl.setAttribute('class', 'wline'); svg.append(base, pl); cp.append(svg);
      const ch = vals[vals.length - 1] - vals[vals.length - 2]; cp.append(el('p', 'small', `Since last month: ${ch >= 0 ? '▲' : '▼'} ${money(Math.abs(ch))} · ${snaps.length} months tracked`));
      root.append(cp);
    }
  }

  function drawGoals() {
    root.append(btn('+ New savings goal', 'primary', () => goalForm(null)), btn('🧮 Can I afford it?', '', afford));
    const goals = of('goal');
    if (!goals.length) { root.append(el('div', 'empty', '🎯 Saving for a trip, a laptop, an exam voucher or a buffer? Add a goal and log what you put aside.')); return; }
    goals.sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9')).forEach(g => {
      const s = saved(g), p = el('div', 'panel goal');
      const top = el('div', 'row'); top.append(el('span', 'gicon', g.icon || '🎯'), el('b', 'grow', g.name), btn('✎', 'sm', () => goalForm(g), 'Edit'));
      p.append(top);
      const b = el('div', 'bar big'); const f = el('div'); f.style.width = Math.min(100, s / g.target * 100) + '%'; b.append(f); p.append(b);
      p.append(el('p', '', `${money(s)} of ${money(g.target)} · ${Math.round(s / g.target * 100)} %${s >= g.target ? ' 🎉 reached!' : ''}`));
      if (g.deadline && s < g.target) p.append(el('p', 'small muted', `By ${new Date(g.deadline + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}: put aside about ${money(perMonth(g))} a month.`));
      const r = el('div', 'row');
      r.append(btn('+ Deposit', 'sm primary', () => deposit(g, 1)), btn('− Take out', 'sm', () => deposit(g, -1)));
      p.append(r);
      if ((g.deposits || []).length) { const h = el('details'); h.append(el('summary', 'small', `History (${g.deposits.length})`)); g.deposits.slice().reverse().slice(0, 20).forEach(x => h.append(el('div', 'small', `${HUB.data.dayKey(x.at)} · ${x.amount > 0 ? '+' : ''}${money(x.amount)}${x.note ? ' · ' + x.note : ''}`))); p.append(h); }
      root.append(p);
    });
  }
  function deposit(g, sign) {
    const v = prompt(sign > 0 ? `How much did you put into “${g.name}”? (${cur()})` : `How much did you take out of “${g.name}”? (${cur()})`);
    const n = Number(String(v || '').replace(',', '.'));
    if (!(n > 0)) return;
    store.put(Object.assign({}, g, { deposits: (g.deposits || []).concat({ at: Date.now(), amount: sign * Math.round(n * 100) / 100 }) }));
    if (sign > 0 && saved(g) < g.target && saved(g) + n >= g.target) HUB.toast(`🎉 Goal “${g.name}” reached!`);
  }
  function goalForm(g, presetTarget) {
    const d = $('#dlg'); d.textContent = '';
    const x = g ? Object.assign({}, g) : { type: 'goal', name: '', icon: '🎯', target: presetTarget || 0, deadline: '', deposits: [] };
    d.append(el('h2', '', g ? 'Edit goal' : 'New savings goal'));
    const name = el('input'); name.maxLength = 50; name.value = x.name; name.placeholder = 'e.g. Japan trip, AZ-104 voucher, buffer';
    const nw = el('label', 'fld'); nw.append(el('span', '', 'Goal'), name); d.append(nw);
    const ic = el('div', 'chips'); ['🎯', '✈️', '💻', '🎓', '🏠', '🚗', '🛟', '💍', '🎮', '📱'].forEach(i => { const b = el('button', 'chip' + (x.icon === i ? ' on' : ''), i); b.type = 'button'; b.onclick = () => { x.icon = i; ic.querySelectorAll('.chip').forEach(z => z.classList.toggle('on', z === b)); }; ic.append(b); }); d.append(ic);
    const row = el('div', 'row');
    const tg = el('input'); tg.type = 'number'; tg.min = 1; tg.value = x.target || ''; const tw = el('label', 'fld'); tw.append(el('span', '', `Target (${cur()})`), tg); row.append(tw);
    const dl = el('input'); dl.type = 'date'; dl.value = x.deadline; const dw = el('label', 'fld'); dw.append(el('span', '', 'By (optional)'), dl); row.append(dw);
    d.append(row);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { if (!name.value.trim() || !(Number(tg.value) > 0)) { HUB.toast('Name and target please'); return; } x.name = name.value.trim(); x.target = Number(tg.value); x.deadline = dl.value; store.put(x); d.close(); }), btn('Cancel', '', () => d.close()));
    if (g) r.append(btn('🗑', 'danger', () => { if (confirm(`Delete “${g.name}”?`)) { store.remove(g.id); d.close(); } }, 'Delete'));
    d.append(r); d.showModal();
  }

  function drawYear() {
    const y = new Date().getFullYear(), txs = of('tx'), p = el('div', 'panel');
    p.append(el('h2', '', `📈 ${y}`));
    const ms = Array.from({ length: 12 }, (_, i) => monthTotals(txs, `${y}-${String(i + 1).padStart(2, '0')}`)), max = Math.max(1, ...ms.map(m => Math.max(m.inc, m.out)));
    const ch = el('div', 'ychart');
    ms.forEach((m, i) => { const c = el('div', 'ycol'); c.title = `${new Date(y, i, 15).toLocaleDateString([], { month: 'long' })}: in ${money(m.inc)}, out ${money(m.out)}`; const bi = el('div', 'yb in'); bi.style.height = m.inc / max * 100 + '%'; const bo = el('div', 'yb out'); bo.style.height = m.out / max * 100 + '%'; const w = el('div', 'ybars'); w.append(bi, bo); c.append(w, el('span', 'small muted', new Date(y, i, 15).toLocaleDateString([], { month: 'narrow' }))); ch.append(c); });
    p.append(ch, el('p', 'small muted', 'Green = in · orange = out.'));
    const inc = ms.reduce((a, m) => a + m.inc, 0), out = ms.reduce((a, m) => a + m.out, 0), st = el('div', 'stats');
    [[money(inc), 'in this year'], [money(out), 'out this year'], [money(inc - out), 'saved / left'], [inc ? Math.round((inc - out) / inc * 100) + ' %' : '–', 'savings rate']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    p.append(st);
    const cats = {}; ms.forEach(m => Object.entries(m.cats).forEach(([c, v]) => { cats[c] = (cats[c] || 0) + v; }));
    Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 6).forEach(([c, v]) => p.append(el('div', 'small', `${c}: ${money(v)} (${Math.round(v / out * 100)} %)`)));
    root.append(p);
  }

  /** 🧮 how many months a purchase takes, from the average of what you had left the last 6 months */
  function afford() {
    const d = $('#dlg'); d.textContent = ''; d.append(el('h2', '', '🧮 Can I afford it?'));
    const txs = of('tx'), months = Array.from({ length: 6 }, (_, i) => { const t = new Date(); t.setMonth(t.getMonth() - i - 1); return t.toISOString().slice(0, 7); }), lefts = months.map(m => monthTotals(txs, m)).filter(t => t.inc || t.out).map(t => t.left);
    const avg = lefts.length ? lefts.reduce((a, b) => a + b, 0) / lefts.length : 0;
    d.append(el('p', 'small muted', lefts.length ? `On average you had ${money(avg)} left per month (last ${lefts.length} months).` : 'Log a few months of income and spending first – then this gets accurate.'));
    const price = el('input'); price.type = 'number'; price.min = 0; price.placeholder = 'price'; const have = el('input'); have.type = 'number'; have.min = 0; have.placeholder = 'already saved (optional)';
    const r = el('div', 'row'); r.append(price, have); d.append(r);
    const out = el('div', 'afford'); d.append(out);
    const calc = () => { const pr = +price.value || 0, hv = +have.value || 0, need = Math.max(0, pr - hv); out.textContent = ''; if (!pr) return; if (!need) { out.append(el('b', '', '✅ You already have enough.')); return; } if (avg <= 0) { out.append(el('b', '', '⚠ You have not had money left over on average – look at the budgets first.')); return; } const mo = Math.ceil(need / avg); out.append(el('b', '', `⏳ About ${mo} month${mo === 1 ? '' : 's'}`), el('div', 'small muted', `if you put aside ${money(avg)} a month (all of what is left). Half of it: ${Math.ceil(need / (avg / 2))} months.`)); };
    price.oninput = have.oninput = calc;
    const b = el('div', 'row'); b.append(btn('🎯 Make it a goal', 'primary', () => { if (!(+price.value > 0)) return; d.close(); goalForm(null, +price.value); }), btn('Close', '', () => d.close())); d.append(b); d.showModal(); price.focus();
  }

  function settings() {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '⚙ Budget settings'));
    const c = el('select'); ['NOK', 'EUR', 'USD', 'GBP', 'SEK', 'DKK', 'INR', 'LKR', 'JPY'].forEach(x => c.append(new Option(x, x))); c.value = cur();
    const w = el('label', 'fld'); w.append(el('span', '', 'Currency'), c); d.append(w);
    const r = el('div', 'row'); r.append(btn('Save', 'primary', () => { store.put({ id: 'settings', type: 'settings', currency: c.value }); d.close(); }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  function csv() {
    const t = monthTotals(of('tx'), month), q = s => `"${String(s).replace(/"/g, '""')}"`;
    const s = 'date,direction,category,amount,note\n' + t.list.map(x => [x.date, x.dir, q(x.cat.replace(/^\S+\s/, '')), x.amount, q(x.note || '')].join(',')).join('\n');
    const a = el('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = `budget-${month}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw);
  draw(); store.syncNow();
  window.BU = { monthTotals, perMonth };
})();
