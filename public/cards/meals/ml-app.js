/*
 * ============================================================================
 *  ml-app.js – Meals & shopping (load last)
 * ============================================================================
 *  Synced (meals/data.json):
 *    recipe { id, type: 'recipe', name, icon, ingredients: ['400 g pasta', …], steps, minutes, tags }
 *    plan   { id: 'plan-<monday>', type: 'plan', days: { 'YYYY-MM-DD': { lunch, dinner } } }  (recipe ids or free text)
 *    item   { id, type: 'item', text, cat, done, from }        the shopping list
 *  🗓 Week: pick a recipe (or write anything) for lunch and dinner each day; “🛒 Add the week”
 *     puts every ingredient on the shopping list (merged, nothing twice).
 *  📖 Recipes: your own, with a few starters (taco Friday, pasta, curry, salmon, oatmeal).
 *  🛒 Shopping: grouped by aisle (fruit & veg, dairy, meat & fish, dry goods, frozen, other),
 *     tick off in the shop, “Clear ticked”. Synced, so the phone in the shop shows the same list.
 *  XP: 'meal' (+3) for each planned meal (once a day).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('meals');
  const store = HUB.records('meals', 'meals/data.json');
  const root = $('#mex');
  const CATS = [['veg', '🥦 Fruit & veg', /(apple|banana|tomato|onion|garlic|pepper|carrot|potato|lettuce|salad|lemon|lime|avocado|cucumber|spinach|broccoli|herb|coriander|ginger|chili|berries|eple|tomat|løk|hvitløk|paprika|gulrot|potet|salat|agurk|sitron)/i], ['dairy', '🧀 Dairy & eggs', /(milk|cheese|butter|yogh?urt|cream|egg|melk|ost|smør|yoghurt|fløte|egg)/i], ['meat', '🥩 Meat & fish', /(chicken|beef|mince|pork|salmon|fish|shrimp|bacon|ham|kylling|kjøttdeig|laks|fisk|reker|skinke)/i], ['dry', '🍝 Dry goods', /(pasta|rice|flour|oats|bread|tortilla|lentil|beans|sugar|spice|salt|oil|sauce|stock|coffee|tea|ris|mel|havre|brød|krydder|olje|saus)/i], ['frozen', '🧊 Frozen', /(frozen|ice|frossen|is\b)/i], ['other', '🧺 Other', /.^/]];
  const STARTERS = [
    { name: 'Taco Friday', icon: '🌮', minutes: 30, ingredients: ['400 g minced meat', '1 taco spice mix', '8 tortillas', '1 cucumber', '2 tomatoes', '1 lettuce', '1 jar salsa', '1 sour cream', 'grated cheese'], steps: 'Fry the mince with the spice mix. Chop the vegetables. Serve everything in bowls.' },
    { name: 'Creamy pasta', icon: '🍝', minutes: 20, ingredients: ['400 g pasta', '200 g bacon or chicken', '2 dl cream', '1 onion', '1 garlic clove', 'parmesan'], steps: 'Boil the pasta. Fry onion, garlic and bacon, add cream and cheese, mix with the pasta.' },
    { name: 'Chicken curry', icon: '🍛', minutes: 35, ingredients: ['500 g chicken', '1 onion', '2 garlic cloves', '1 piece ginger', '2 tbsp curry paste', '1 can coconut milk', '3 dl rice'], steps: 'Fry onion, garlic and ginger, add curry paste and chicken, pour in coconut milk and simmer 15 min. Serve with rice.' },
    { name: 'Oven salmon', icon: '🐟', minutes: 25, ingredients: ['4 salmon fillets', '600 g potatoes', '1 broccoli', '1 lemon', 'butter'], steps: 'Bake the salmon 15 min at 200 °C with lemon. Boil potatoes and broccoli.' },
    { name: 'Overnight oats', icon: '🥣', minutes: 5, ingredients: ['1 dl oats', '1 dl milk', '1 yoghurt', 'berries'], steps: 'Mix oats, milk and yoghurt in a jar the evening before; add berries in the morning.' }
  ];
  let tab = 'week', week = monday(Date.now()), quiet = false;   // quiet: typing in the week plan saves without a redraw
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  function monday(t) { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return HUB.data.dayKey(d.getTime()); }
  const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return HUB.data.dayKey(d.getTime()); };
  const recipes = () => store.all().filter(r => r.type === 'recipe').sort((a, b) => a.name.localeCompare(b.name));
  const items = () => store.all().filter(r => r.type === 'item');
  const catOf = t => (CATS.find(([, , re]) => re.test(t)) || CATS[CATS.length - 1])[0];
  const plan = () => Object.assign({ id: 'plan-' + week, type: 'plan', days: {} }, store.get('plan-' + week) || {});

  function draw() {
    root.textContent = '';
    const open = items().filter(i => !i.done).length;
    const tb = el('div', 'chips'); [['week', '🗓 Week'], ['recipes', '📖 Recipes'], ['shop', `🛒 Shopping${open ? ' (' + open + ')' : ''}`]].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tb.append(c); }); root.append(tb);
    ({ week: drawWeek, recipes: drawRecipes, shop: drawShop })[tab]();
  }

  function drawWeek() {
    const bar = el('div', 'row mbar'); bar.append(btn('‹', 'sm', () => { week = addDays(week, -7); draw(); }, 'Previous week'), el('b', 'grow center', `Week of ${new Date(week + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long' })}`), btn('›', 'sm', () => { week = addDays(week, 7); draw(); }, 'Next week'));
    root.append(bar);
    const p = plan(), rs = recipes(), dl = el('datalist'); dl.id = 'mlRec'; rs.forEach(r => dl.append(new Option(r.name))); root.append(dl);
    const grid = el('div', 'wk');
    for (let i = 0; i < 7; i++) {
      const k = addDays(week, i), day = p.days[k] || {}, c = el('div', 'wday' + (k === HUB.data.dayKey() ? ' today' : ''));
      c.append(el('b', '', new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric' })));
      ['lunch', 'dinner'].forEach(m => {
        const inp = el('input'); inp.setAttribute('list', 'mlRec'); inp.placeholder = m === 'lunch' ? '🥪 Lunch' : '🍽️ Dinner'; inp.maxLength = 60;
        const r = rs.find(x => x.id === day[m]); inp.value = r ? r.name : (day[m] || '');
        inp.onchange = () => { const v = inp.value.trim(), rr = rs.find(x => x.name.toLowerCase() === v.toLowerCase()); const pp = plan(); pp.days = Object.assign({}, pp.days, { [k]: Object.assign({}, pp.days[k] || {}, { [m]: rr ? rr.id : v }) }); quiet = true; store.put(pp); quiet = false; if (v && !HUB.activity.on(HUB.data.dayKey(), 'meal')) HUB.activity.add('meal'); };
        inp.setAttribute('aria-label', `${m} ${k}`); c.append(inp);
      });
      grid.append(c);
    }
    root.append(grid);
    root.append(btn('🛒 Add the week’s ingredients to the shopping list', 'primary', () => {
      const pp = plan(), ids = Object.values(pp.days).flatMap(d => [d.lunch, d.dinner]).filter(Boolean);
      const ing = ids.map(id => rs.find(r => r.id === id)).filter(Boolean).flatMap(r => r.ingredients.map(x => ({ x, from: r.name })));
      const have = new Set(items().filter(i => !i.done).map(i => i.text.toLowerCase()));
      let n = 0; ing.forEach(({ x, from }) => { if (have.has(x.toLowerCase())) return; have.add(x.toLowerCase()); store.put({ type: 'item', text: x, cat: catOf(x), done: false, from }); n++; });
      HUB.toast(n ? `🛒 ${n} items added` : 'Nothing new to add – plan meals from your recipes first');
    }));
  }

  function drawRecipes() {
    const rs = recipes();
    const r = el('div', 'row'); r.append(btn('+ Recipe', 'primary', () => recipeForm(null)));
    if (!rs.length) r.append(btn('Add 5 starter recipes', 'sm', () => STARTERS.forEach(s => store.put(Object.assign({ type: 'recipe' }, s)))));
    root.append(r);
    rs.forEach(x => {
      const d = el('details', 'panel rec'); d.append(el('summary', '', `${x.icon || '🍲'} ${x.name}${x.minutes ? ' · ⏱ ' + x.minutes + ' min' : ''}`));
      const ul = el('ul'); x.ingredients.forEach(i => ul.append(el('li', '', i))); d.append(ul);
      if (x.steps) d.append(el('p', 'small', x.steps));
      const rr = el('div', 'row'); rr.append(btn('🛒 To shopping list', 'sm', () => { x.ingredients.forEach(i => store.put({ type: 'item', text: i, cat: catOf(i), done: false, from: x.name })); HUB.toast('Added'); }), btn('✎', 'sm', () => recipeForm(x), 'Edit'), btn('🗑', 'sm', () => { if (confirm(`Delete “${x.name}”?`)) store.remove(x.id); }, 'Delete'));
      d.append(rr); root.append(d);
    });
  }
  function recipeForm(x) {
    const d = $('#dlg'); d.textContent = ''; const r = x ? Object.assign({}, x) : { type: 'recipe', name: '', icon: '🍲', minutes: '', ingredients: [], steps: '' };
    d.append(el('h2', '', x ? 'Edit recipe' : '📖 New recipe'));
    const f = (l, n, v) => { n.value = v || ''; const w = el('label', 'fld'); w.append(el('span', '', l), n); d.append(w); return n; };
    const name = f('Name', el('input'), r.name); name.maxLength = 60;
    const row = el('div', 'row'); d.append(row);
    const ic = el('input'); ic.value = r.icon; ic.maxLength = 4; ic.style.width = '70px'; const mi = el('input'); mi.type = 'number'; mi.min = 0; mi.value = r.minutes;
    [['Icon', ic], ['Minutes', mi]].forEach(([l, n]) => { const w = el('label', 'fld'); w.append(el('span', '', l), n); row.append(w); });
    const ing = f('Ingredients – one per line', el('textarea'), r.ingredients.join('\n')); ing.rows = 6; ing.maxLength = 2000;
    const st = f('How to make it', el('textarea'), r.steps); st.rows = 4; st.maxLength = 2000;
    const b = el('div', 'row'); b.append(btn('Save', 'primary', () => { if (!name.value.trim()) return; Object.assign(r, { name: name.value.trim(), icon: ic.value.trim() || '🍲', minutes: +mi.value || '', ingredients: ing.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 40), steps: st.value.trim() }); store.put(r); d.close(); }), btn('Cancel', '', () => d.close()));
    d.append(b); d.showModal(); name.focus();
  }

  function drawShop() {
    const add = el('div', 'row'); const i = el('input', 'grow'); i.placeholder = 'Add an item (e.g. 1 l milk)'; i.maxLength = 80;
    const go = () => { const v = i.value.trim(); if (!v) return; store.put({ type: 'item', text: v, cat: catOf(v), done: false }); i.value = ''; };
    i.onkeydown = e => { if (e.key === 'Enter') go(); }; add.append(i, btn('+', 'primary', go, 'Add')); root.append(add);
    const all = items();
    if (!all.length) { root.append(el('div', 'empty', '🛒 The shopping list is empty.')); return; }
    CATS.forEach(([k, t]) => {
      const its = all.filter(x => x.cat === k).sort((a, b) => a.done - b.done || a.text.localeCompare(b.text)); if (!its.length) return;
      const p = el('div', 'panel'); p.append(el('h3', '', t));
      its.forEach(x => { const l = el('label', 'shop' + (x.done ? ' done' : '')); const c = el('input'); c.type = 'checkbox'; c.checked = !!x.done; c.onchange = () => store.put(Object.assign({}, x, { done: c.checked })); l.append(c, el('span', 'grow', x.text), el('span', 'small muted', x.from || '')); p.append(l); });
      root.append(p);
    });
    const done = all.filter(x => x.done);
    if (done.length) root.append(btn(`🧹 Clear ${done.length} ticked`, 'sm', () => done.forEach(x => store.remove(x.id))));
    setTimeout(() => i.focus({ preventScroll: true }), 30);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!quiet) draw(); });   // the shopping box refocuses itself after a redraw
  draw(); store.syncNow();
})();
