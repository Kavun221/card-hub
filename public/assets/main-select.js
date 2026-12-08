/*
 * ============================================================================
 *  main-select.js – the 🎮 Select view of the main page (used by main.js)
 * ============================================================================
 *  A character / stage-select screen like in fighting and adventure games:
 *
 *   ┌──────────────── tabs: All · ★ · one per world ──────── Hub progress 44 % ┐
 *   │ PREVIEW (left, sticky)          │ ROSTER (right)                           │
 *   │  big art · name · tagline       │  ▦ grid of card tiles (stage select)     │
 *   │  world · status · opened ×      │  ☰ or a list with section bars (map)     │
 *   │  ABILITIES = how to use it      │  NEW / ★ / ✓ badges, 🔒 locked           │
 *   │  ▶ PLAY   ☆                     │  ＋ slot: add an idea for a new card     │
 *   └─────────────────────────────────┴──────────────────────────────────────────┘
 *  • Pointing at a tile (mouse hover, keyboard focus or one tap) shows it in the preview;
 *    ▶ Play, Enter, a click on the pointed tile or a second tap opens it.
 *  • Filters: All · 🆕 New · 🔥 Recent · 🕸 Not used 2 weeks; sort: world / last used / most used / A–Z.
 *  • Keyboard: ← → ↑ ↓ move through the roster, Enter plays, F = favourite, [ ] switch tabs.
 *  • Roster modes: ▦ grid · ⬡ honeycomb (like Dragon Ball Sparking! – the last row is EMPTY
 *    hexagons: open slots for future cards; tap one to write a card idea) · ☰ list.
 *  • On a phone the preview sits on top in a compact form (ⓘ shows the abilities) and the
 *    roster is a 4-column grid below it.
 *  • ＋ New card idea: write down a card you want (name, icon, what it should do). Ideas are synced
 *    (card-ideas/ideas.json, records 'cardideas') and appear as dashed “planned” tiles until
 *    the real card is built – so the roster grows with you.
 *  Data: hub:openedCards (main.js), hub:favCards, hub:selectPrefs { tab, filter, sort, mode }.
 *  window.HUB_SELECT(api) → { build, onKey, select(id) }   select(id) = mark that extension again (◀ back)
 * ============================================================================
 */
window.HUB_SELECT = function (api) {
  'use strict';
  const { $, el } = HUB;
  const DAY = 864e5;
  const P = Object.assign({ tab: 'all', filter: 'all', sort: 'world', mode: 'grid' }, HUB.store.get('selectPrefs', {}) || {});
  const savePrefs = () => HUB.store.set('selectPrefs', P);
  const ideas = HUB.records('cardideas', 'card-ideas/ideas.json');
  let filtersOpen = false;            // ⚙ Filter panel (chips + sort) – folded by default to keep the screen calm
  const KEYS = ['Ⓐ', 'Ⓑ', 'Ⓧ', 'Ⓨ', 'Ⓛ', 'Ⓡ'];
  let selId = null, details = false, list = [];
  const opened = () => HUB.store.get('openedCards', {}) || {};
  const worldOf = c => HUB.WORLDS.find(w => w.id === api.groupOf(c)) || HUB.WORLDS[0];
  const ago = t => { if (!t) return 'never'; const d = Math.floor((Date.now() - t) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : `${Math.floor(d / 30)} months ago`; };
  const btn = (cls, text, fn, label) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); if (label) b.setAttribute('aria-label', label); return b; };

  function pool() {
    const o = opened();
    let cs = api.roster.filter(api.matches);
    if (P.tab === 'fav') cs = cs.filter(c => api.isFav(c.id));
    else if (P.tab !== 'all') cs = cs.filter(c => api.groupOf(c) === P.tab);
    if (P.filter === 'new') cs = cs.filter(c => !o[c.id] && !HUB.isLocked(c));
    if (P.filter === 'recent') cs = cs.filter(c => o[c.id] && Date.now() - o[c.id].last < 7 * DAY);
    if (P.filter === 'idle') cs = cs.filter(c => !o[c.id] || Date.now() - o[c.id].last > 14 * DAY);
    const by = { last: (a, b) => ((o[b.id] || {}).last || 0) - ((o[a.id] || {}).last || 0), most: (a, b) => ((o[b.id] || {}).n || 0) - ((o[a.id] || {}).n || 0), az: (a, b) => a.name.localeCompare(b.name) }[P.sort];
    if (by) cs = cs.slice().sort(by);
    else cs = HUB.WORLDS.flatMap(w => cs.filter(c => api.groupOf(c) === w.id));
    return cs;
  }

  function build() {
    const box = $('#selectView'); if (!box) return;
    box.textContent = '';
    list = pool();
    const o = opened(), usable = api.roster.filter(c => !HUB.isLocked(c)), pct = usable.length ? Math.round(usable.filter(c => o[c.id]).length / usable.length * 100) : 0;
    // header: title + progress bar · ⚙ Filter · roster mode;  then the world tabs;  filters fold away
    const top = el('div', 'sl-top');
    const tw = P.tab === 'all' ? { title: 'All extensions' } : P.tab === 'fav' ? { title: 'Favourites' } : HUB.WORLDS.find(w => w.id === P.tab);
    const head = el('div', 'sl-headline');
    const bar0 = el('span', 'sl-progbar'); bar0.style.setProperty('--p', pct + '%'); bar0.title = `${pct} % of your extensions explored`;
    head.append(el('b', 'sl-title', tw ? tw.title : ''), el('span', 'sl-prog', `${pct} % explored`), bar0);
    const active = P.filter !== 'all' || P.sort !== 'world';
    const ft = btn('sl-ftoggle' + (filtersOpen ? ' on' : ''), `⚙ Filter${active ? ' •' : ''}`, () => { filtersOpen = !filtersOpen; build(); }, 'Filter and sort');
    ft.setAttribute('aria-expanded', String(filtersOpen));
    const mode = el('div', 'sl-mode'); [['grid', '▦', 'Grid'], ['hex', '⬡', 'Honeycomb'], ['list', '☰', 'List']].forEach(([k, t, n]) => { const m = btn(P.mode === k ? 'on' : '', t, () => { P.mode = k; savePrefs(); build(); }, n + ' roster'); m.setAttribute('aria-pressed', String(P.mode === k)); mode.append(m); });
    top.append(head, ft, mode); box.append(top);
    // a filter that hides extensions must always be visible (even with ⚙ Filter folded) – otherwise an
    // extension you open under “🆕 New” seems to disappear. Tap ✕ to show everything again.
    if (P.filter !== 'all') {
      const names = { new: '🆕 Only new (not opened yet)', recent: '🔥 Only used this week', idle: '🕸 Only not used for 2 weeks' };
      const pill = btn('sl-active', `${names[P.filter] || P.filter} ✕`, () => { P.filter = 'all'; savePrefs(); build(); }, 'Remove the filter and show all extensions');
      box.append(pill);
    }
    const tabs = el('div', 'sl-tabs'); tabs.setAttribute('role', 'tablist');
    const tab = (id, icon, name) => { const t = btn('sl-tab' + (P.tab === id ? ' on' : ''), icon, () => { P.tab = id; savePrefs(); build(); }, name); t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(P.tab === id)); t.title = name; return t; };
    // only the worlds you use are shown (you opened one of their extensions, or you are in it);
    // the rest fold behind “＋N” – tap it to see every world, tap ‹ to fold again
    const opn = opened(), favs = api.roster.some(c => api.isFav(c.id));
    const worlds = HUB.WORLDS.filter(w => api.roster.some(c => api.groupOf(c) === w.id));
    const used = w => P.tab === w.id || api.roster.some(c => api.groupOf(c) === w.id && opn[c.id]);
    tabs.append(tab('all', '🎮', 'All extensions'));
    if (favs || P.tab === 'fav' || P.tabsOpen) tabs.append(tab('fav', '★', 'Favourites'));
    let folded = 0;
    worlds.forEach(w => { if (P.tabsOpen || used(w)) tabs.append(tab(w.id, w.icon, w.title + ' – ' + w.name)); else folded++; });
    if (folded || P.tabsOpen) {
      const more = btn('sl-tab sl-more', P.tabsOpen ? '‹' : `＋${folded}`, () => { P.tabsOpen = !P.tabsOpen; savePrefs(); build(); }, P.tabsOpen ? 'Show only the worlds you use' : `Show ${folded} more world${folded === 1 ? '' : 's'}`);
      more.setAttribute('aria-expanded', String(!!P.tabsOpen)); tabs.append(more);
    }
    box.append(tabs);
    if (filtersOpen) {
      const bar = el('div', 'sl-bar');
      [['all', 'All'], ['new', '🆕 New'], ['recent', '🔥 Recent'], ['idle', '🕸 Not used 2 weeks']].forEach(([k, t]) => { const c = btn('chip' + (P.filter === k ? ' on' : ''), t, () => { P.filter = k; savePrefs(); build(); }); c.setAttribute('aria-pressed', String(P.filter === k)); bar.append(c); });
      const so = el('select', 'sl-sort'); so.setAttribute('aria-label', 'Sort'); [['world', '🗺 By world'], ['last', '🕒 Last used'], ['most', '📈 Most used'], ['az', '🔤 A–Z']].forEach(([k, t]) => so.append(new Option(t, k))); so.value = P.sort;
      so.addEventListener('change', () => { P.sort = so.value; savePrefs(); build(); });
      bar.append(el('span', 'grow'), so); box.append(bar);
    }

    const stage = el('div', 'sl-stage');
    const prev = el('section', 'sl-preview'); prev.id = 'slPreview'; prev.setAttribute('aria-live', 'polite');
    const roster = el('div', 'sl-roster ' + P.mode); roster.id = 'slRoster'; roster.setAttribute('role', 'listbox'); roster.setAttribute('aria-label', 'Cards');
    stage.append(prev, roster); box.append(stage);

    if (!list.find(c => c.id === selId)) selId = (list.find(c => !HUB.isLocked(c)) || list[0] || {}).id || null;
    if (P.mode === 'hex') { honeycomb(roster, o); preview(); return; }
    let lastWorld = null;
    list.forEach((c, i) => {
      if (P.sort === 'world' && P.tab === 'all') { const w = worldOf(c); if (w.id !== lastWorld) { lastWorld = w.id; const h = el('div', 'sl-sec'); h.style.setProperty('--c1', w.c1); h.append(el('span', '', `${w.icon} ${w.title.toUpperCase()}`), el('small', '', w.name)); roster.append(h); } }
      roster.append(tile(c, i, o));
    });
    const add = btn('sl-tile sl-add', '', () => ideaForm(), 'Add an idea for a new extension'); add.append(el('span', 'st-icon', '＋'), el('span', 'st-name', 'New extension idea'));
    ideas.all().forEach(x => { const t = btn('sl-tile sl-idea', '', () => { selId = 'idea:' + x.id; preview(); mark(); }, 'Extension idea: ' + x.name); t.dataset.id = 'idea:' + x.id; t.append(el('span', 'st-icon', x.icon || '💡'), el('span', 'st-name', x.name), el('span', 'st-badge', 'IDEA')); roster.append(t); });
    roster.append(add);
    if (!list.length) roster.prepend(el('p', 'no-match', 'No card fits – try another tab or filter.'));
    preview();
  }

  /** ⬡ honeycomb: rows of hexagons, every other row shifted half a cell; ideas follow the cards,
   *  then the rest of the row and one more row of empty “open slot” hexagons */
  function honeycomb(roster, o) {
    const w = roster.clientWidth || 600, size = w < 420 ? 70 : 84;
    const cols = Math.max(4, Math.floor((w - size / 2) / size));
    roster.style.setProperty('--hx', size + 'px');
    const items = list.map((c, i) => tile(c, i, o));
    ideas.all().forEach(x => { const t = btn('sl-tile sl-idea', '', () => { selId = 'idea:' + x.id; preview(); mark(); }, 'Extension idea: ' + x.name); t.dataset.id = 'idea:' + x.id; t.append(el('span', 'st-icon', x.icon || '💡'), el('span', 'st-name', x.name), el('span', 'st-badge', 'IDEA')); items.push(t); });
    const free = (cols - items.length % cols) % cols + (api.query() ? 0 : cols);
    for (let k = 0; k < free; k++) { const e = btn('sl-tile sl-slot', '', () => ideaForm(), 'Open slot – add an idea for a new card'); e.append(el('span', 'st-icon', '＋')); items.push(e); }
    for (let r = 0; r * cols < items.length; r++) { const row = el('div', 'hx-row' + (r % 2 ? ' odd' : '')); items.slice(r * cols, r * cols + cols).forEach(t => row.append(t)); roster.append(row); }
    if (!list.length) roster.prepend(el('p', 'no-match', 'No card fits – try another tab or filter.'));
  }

  function tile(c, i, o) {
    const x = o[c.id], locked = HUB.isLocked(c), fav = api.isFav(c.id), w = worldOf(c);
    const t = el('button', 'sl-tile' + (c.id === selId ? ' sel' : '') + (locked ? ' locked' : ''));
    t.type = 'button'; t.dataset.id = c.id; t.setAttribute('role', 'option'); t.setAttribute('aria-selected', String(c.id === selId)); t.setAttribute('aria-label', `${c.name}${locked ? ', locked' : x ? '' : ', new'}`);
    t.style.setProperty('--accent', c.accent || w.c1); t.style.setProperty('--c1', w.c1); t.style.setProperty('--c2', w.c2); t.style.setProperty('--i', i);
    t.append(el('span', 'st-icon', c.icon || '★'), el('span', 'st-name', c.name));
    if (P.mode === 'list') t.append(el('span', 'st-tag', c.tagline || ''), el('span', 'st-ago', locked ? '🔒' : x ? ago(x.last) : ''));
    const badge = locked ? '🔒' : fav ? '★' : !x ? 'NEW' : '';
    if (badge) t.append(el('span', 'st-badge' + (badge === 'NEW' ? ' new' : badge === '★' ? ' fav' : ''), badge));
    if (c.id === selId) t.append(el('span', 'st-cursor', '👆'));
    t.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches && selId !== c.id) { selId = c.id; preview(); mark(); } });
    t.addEventListener('focus', () => { if (selId !== c.id) { selId = c.id; preview(); mark(); } });
    // like a game cursor: pointing selects, choosing the selected one plays (touch: tap, then tap again)
    t.addEventListener('click', () => { if (selId === c.id && t.classList.contains('sel')) play(c, t); else { selId = c.id; preview(); mark(); } });
    return t;
  }
  const play = (c, t) => api.openCard(c, t);   // main.js shakes locked cards and explains why
  function mark() {
    document.querySelectorAll('#slRoster .sl-tile').forEach(t => {
      const on = t.dataset.id === selId; t.classList.toggle('sel', on); t.setAttribute('aria-selected', String(on));
      const cur = t.querySelector('.st-cursor'); if (on && !cur) t.append(el('span', 'st-cursor', '👆')); if (!on && cur) cur.remove();
    });
  }

  /** the big preview: art, name, world, abilities (how to use it), stats, ▶ Play */
  function preview() {
    const p = $('#slPreview'); if (!p) return;
    p.textContent = '';
    if (selId && selId.startsWith('idea:')) return ideaPreview(p, ideas.get(selId.slice(5)));
    const c = api.roster.find(x => x.id === selId);
    if (!c) { p.append(el('p', 'no-match', 'Pick a card')); return; }
    const o = opened()[c.id], w = worldOf(c), locked = HUB.isLocked(c), fav = api.isFav(c.id);
    p.style.setProperty('--accent', c.accent || w.c1); p.style.setProperty('--c1', w.c1); p.style.setProperty('--c2', w.c2);
    const art = el('div', 'sp-art');
    art.append(el('span', 'sp-bigicon', c.icon || '★'), el('span', 'sp-worldchip', `${w.icon} ${w.title}`));
    if (!o && !locked) art.append(el('span', 'sp-new', 'NEW'));
    const plate = el('div', 'sp-plate'); plate.append(el('span', 'sp-cat', c.category || ''), el('b', 'sp-name', c.name));
    art.append(plate);
    p.append(art);
    p.append(el('p', 'sp-tagline', c.tagline || ''));
    const stats = el('div', 'sp-stats');
    [[o ? `${o.n}×` : '–', 'opened'], [o ? ago(o.last) : 'never', 'last used'], [locked ? '🔒' : c.status === 'ready' ? '✓' : '⏳', locked ? 'private' : c.status === 'ready' ? 'ready' : 'soon'], ['v' + (c.version || '1.0'), 'version']]
      .forEach(([v, k]) => { const s = el('div', 'sp-stat'); s.append(el('b', '', v), el('span', '', k)); stats.append(s); });
    const more = el('div', 'sp-more' + (details ? ' open' : ''));
    if (c.tagline) more.append(el('p', 'sp-tagline-m', c.tagline));
    more.append(el('p', 'sp-desc', locked ? 'Private card – it only runs on my own PC, behind a password.' : c.description || ''));
    if (!locked && (c.howTo || []).length) {
      more.append(el('div', 'sp-abh', 'Abilities'));
      const ab = el('ol', 'sp-abilities'); c.howTo.forEach((h, i) => { const li = el('li'); li.append(el('span', 'sp-key', KEYS[i % KEYS.length]), el('span', '', h)); ab.append(li); }); more.append(ab);
    }
    p.append(stats, more);
    const row = el('div', 'sp-row');
    const playB = btn('play-btn sp-playbtn', locked ? 'Locked 🔒' : 'Play ▶', () => play(c, p)); playB.disabled = locked;
    const star = btn('sp-fav' + (fav ? ' on' : ''), fav ? '★' : '☆', () => { api.toggleFav(c); }, fav ? 'Remove from favourites' : 'Add to favourites'); star.setAttribute('aria-pressed', String(fav));
    const info = btn('sp-info', details ? '▴' : 'ⓘ', () => { details = !details; preview(); }, details ? 'Hide details' : 'Show details');
    row.append(playB, star, info);
    p.append(row);
  }

  function ideaPreview(p, x) {
    if (!x) { selId = null; build(); return; }
    p.style.setProperty('--accent', '#868e96');
    const art = el('div', 'sp-art idea'); art.append(el('span', 'sp-bigicon', x.icon || '💡'), el('span', 'sp-worldchip', '💡 Extension idea'));
    const plate = el('div', 'sp-plate'); plate.append(el('span', 'sp-cat', x.world ? (HUB.WORLDS.find(w => w.id === x.world) || {}).title || '' : 'Planned'), el('b', 'sp-name', x.name)); art.append(plate);
    p.append(art, el('p', 'sp-desc', x.what || 'No description yet.'), el('p', 'small muted', `Written ${new Date(x.at || Date.now()).toLocaleDateString()} – ask Claude to build it, then it becomes a real card here.`));
    const row = el('div', 'sp-row');
    row.append(btn('play-btn sp-playbtn', '✎ Edit idea', () => ideaForm(x)), btn('sp-fav', '🗑', () => { if (confirm(`Delete the idea “${x.name}”?`)) { ideas.remove(x.id); selId = null; build(); } }, 'Delete idea'));
    p.append(row);
  }

  function ideaForm(x) {
    const d = el('dialog', 'sl-dlg'); const f = el('form'); f.method = 'dialog';
    f.append(el('h2', '', x ? '✎ Extension idea' : '＋ New extension idea'));
    const name = el('input'); name.maxLength = 40; name.required = true; name.placeholder = 'e.g. Plant care'; name.value = x ? x.name : '';
    const icon = el('input'); icon.maxLength = 4; icon.placeholder = '🌱'; icon.value = x ? x.icon : ''; icon.style.width = '70px';
    const world = el('select'); world.append(new Option('Which world?', '')); HUB.WORLDS.forEach(w => world.append(new Option(`${w.icon} ${w.title}`, w.id))); world.value = x ? x.world || '' : (P.tab !== 'all' && P.tab !== 'fav' ? P.tab : '');
    const what = el('textarea'); what.rows = 4; what.maxLength = 600; what.placeholder = 'What should it do? What would you track, learn or play?'; what.value = x ? x.what || '' : '';
    const lab = (t, n) => { const l = el('label', 'fld'); l.append(el('span', '', t), n); return l; };
    const r1 = el('div', 'sl-dlg-row'); r1.append(lab('Name', name), lab('Icon', icon));
    f.append(r1, lab('World', world), lab('What it does', what));
    const r = el('div', 'sl-dlg-row');
    const ok = el('button', 'play-btn', 'Save'); ok.type = 'submit';
    const cancel = btn('sl-cancel', 'Cancel', () => d.close());
    r.append(cancel, ok); f.append(r); d.append(f); document.body.append(d);
    f.addEventListener('submit', e => { e.preventDefault(); if (!name.value.trim()) return; const rec = ideas.put(Object.assign({}, x || {}, { name: name.value.trim(), icon: icon.value.trim() || '💡', world: world.value, what: what.value.trim(), at: (x && x.at) || Date.now() })); selId = 'idea:' + rec.id; d.close(); build(); HUB.toast('💡 Idea saved'); });
    d.addEventListener('close', () => d.remove());
    d.showModal(); name.focus();
  }

  /** arrows move through the roster, Enter plays, F favourites, [ ] switch tabs */
  function onKey(e) {
    if (e.target.closest && e.target.closest('input, textarea, select, dialog')) return false;
    const tiles = [...document.querySelectorAll('#slRoster .sl-tile')];
    if (!tiles.length) return false;
    const i = Math.max(0, tiles.findIndex(t => t.dataset.id === selId));
    const r = document.querySelector('#slRoster'), cols = P.mode === 'list' ? 1 : P.mode === 'hex' ? Math.max(1, (r.querySelector('.hx-row') || r).children.length) : Math.max(1, Math.round(r.clientWidth / (tiles[0].offsetWidth + 8)));
    const go = j => { const t = tiles[Math.max(0, Math.min(tiles.length - 1, j))]; t.focus(); t.scrollIntoView({ block: 'nearest' }); };
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); return true; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); return true; }
    if (e.key === 'ArrowDown') { e.preventDefault(); go(i + cols); return true; }
    if (e.key === 'ArrowUp') { e.preventDefault(); go(i - cols); return true; }
    if (e.key === 'Enter') { const c = api.roster.find(x => x.id === selId); if (c) { e.preventDefault(); play(c, tiles[i]); return true; } }
    if (e.key === 'f' || e.key === 'F') { const c = api.roster.find(x => x.id === selId); if (c) { api.toggleFav(c); return true; } }
    if (e.key === '[' || e.key === ']') {
      const ids = ['all', 'fav'].concat(HUB.WORLDS.filter(w => api.roster.some(c => api.groupOf(c) === w.id)).map(w => w.id));
      P.tab = ids[(ids.indexOf(P.tab) + (e.key === ']' ? 1 : ids.length - 1)) % ids.length]; savePrefs(); build(); return true;
    }
    return false;
  }

  let rz = null;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (P.mode === 'hex' && !$('#selectView').hidden) build(); }, 200); });
  ideas.onChange(() => { if (!$('#selectView').hidden) build(); });
  ideas.syncNow();
  /** coming back from an extension: select the tile you opened (main.js restoreReturn) */
  function select(id) { if (!id) return; selId = id; build(); const t = document.querySelector(`#slRoster .sl-tile[data-id="${CSS.escape(id)}"]`); if (t) t.focus({ preventScroll: true }); }
  return { build, onKey, select };
};
