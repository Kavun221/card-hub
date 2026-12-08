/*
 * ============================================================================
 *  main.js – logic of the main page (index.html)
 * ============================================================================
 *  Flow
 *    1. Page opens → the intro ("Welcome to CARDEX", dealt cards + logo burst), unless you already
 *       entered in this browser session (then straight to the cards).
 *    2. Click / tap / Enter → enterHub(): counts the visit, shows the card select.
 *    3. Card select = a TOOLBAR plus one of four VIEWS:
 *         toolbar   – search box, group chips (★ Favourites · All · Study · Productivity · Fun …),
 *                     a "Recent" row (the last cards you opened), 🎲 Surprise me and the
 *                     Select / Worlds / Carousel / Grid switch
 *         select    – (default) 🎮 a game select screen: world tabs, a big PREVIEW of the card you
 *                     point at (abilities = how to use it, stats, ▶ Play) and a ROSTER grid or list;
 *                     ＋ tile for your own card ideas. Code: assets/main-select.js
 *         worlds    – a game world map: each group is a world, its cards are levels on a
 *                     path; explored / new / 👑 progress. Code: assets/main-worlds.js
 *         carousel  – the game-style character select (one card in the middle)
 *         grid      – every card as a small tile, under a heading per group; headings fold away
 *         store     – 🛍 Cardex Store: every extension by world; add / remove them from your Cardex
 *                     (hub:hiddenCards). Code: assets/main-store.js
 *       Carousel and grid show the same FILTERED list ("visible"): the cards of the chosen group
 *       that match the search. Favourites come first. Worlds hides the group chips (the map is
 *       the grouping) and shows search results from every world.
 *
 *  How the carousel works (like a character-select menu)
 *    visible  – the ordered, filtered list of cards
 *    current  – the index of the card in the middle (the "active" one)
 *    next() / prev() move current by +1 / −1 and WRAP AROUND at both ends.
 *    layout() places every card by its distance to the current one:
 *      0 = big in the middle, ±1 = smaller and angled at the sides, ±2 = further back,
 *      further away = hidden.
 *    openCard() is the "spawn" step: it opens the chosen card's page.
 *
 *  Saved on this device (localStorage, via HUB.store – nothing private):
 *    hub:homePrefs   { view: 'select'|'worlds'|'carousel'|'grid'|'store', group: 'all'|'fav'|<group id>, world: <group id>|null, v: 3 }
 *    hub:openedCards { id: { n, last } } – how often each card was opened (Worlds: "explored")
 *    hub:openedToday { day, ids } – cards opened today (world quests like "check your Calendar")
 *    hub:gridCollapsed [section titles] – folded grid sections
 *    hub:favCards    [card ids] – your ★ favourites
 *    hub:recentCards [card ids] – last opened, newest first (max 5)
 *
 *  Functions
 *    init()              start-up: texts, toolbar, choose which screen to show
 *    enterHub()          leave the welcome screen and count the visit
 *    showSelect()        show the card select
 *    groupOf(card)       which group a card belongs to (from its "category")
 *    filtered()          the cards to show: group + search, favourites first
 *    refresh(keepId)     rebuild both views after a filter/search/favourite change
 *    drawGroups()        the chips with counts · drawRecent() the "Recent" row
 *    buildCards()        carousel: one card element (+ one dot) per visible card
 *    offsetOf(i)         shortest distance from card i to the current card, with wrap-around
 *    layout()            moves every card to its place (transform), marks the active one
 *    goTo(i) / next() / prev()   change the current card (wrapping), then layout()
 *    showDetail()        the panel under the carousel (name, stats, ☆, description, Play)
 *    buildGrid()         grid view: tiles under group headings (tap a heading to fold it)
 *    toggleFav(card)     add/remove a favourite
 *    setView(v)          switch Select / Worlds / Carousel / Grid / Store
 *    drawStats()         navbar chips: ⭐ level ring, 🔥 streak, 🧭 explored (from hub:xpCache, hub:openedCards)
 *    footer()            fills the footer's extension count
 *    useRoster()         the extensions IN your Cardex = all minus the ones hidden in the 🛍 Store
 *    surprise()          🎲 a random card (never / long-unused cards are more likely)
 *    openCard(card)      opens the card's page – or shakes + "coming soon" / "private"
 *    onKeys(e)           ← → move, Enter plays, Home/End, "/" search, Esc clears the search
 *    enableSwipe()       swipe left/right on phones and trackpads
 *    sky(canvas)         the soft floating bubbles behind the welcome text
 *  Also on this page: the ➕ quick-capture button (cards/capture/qc-core.js) and the companion
 *  Mochi in the bottom-left corner (cards/companion, added by common.js) – XP.refresh() updates
 *  the summary it shows and announces level-ups.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  const cfg = window.SITE_CONFIG || {};
  const ALL = window.HUB_CARDS || [];          // every extension, in registry order
  // the extensions IN your Cardex (🛍 Store can hide some). The same array object is shared with the
  // Select and Worlds views, so it is refilled in place (useRoster) instead of being replaced.
  const roster = [];
  const useRoster = () => { const h = HUB.hiddenCards ? HUB.hiddenCards() : new Set(); roster.splice(0, roster.length, ...ALL.filter(c => !h.has(c.id))); };
  useRoster();
  const ENTERED = 'hub:entered';               // sessionStorage: welcome already passed this session
  const BACK = 'hub:returnState';               // sessionStorage: where you were when you opened an extension (◀ back)
  const LAST = 'hub:lastCardId';               // sessionStorage: which card was in the middle last time

  // the groups shown as chips (a card's "category" in cards-registry.js picks its group)
  const GROUPS = HUB.WORLDS;                     // the worlds / groups live in assets/worlds.js
  const groupOf = c => (GROUPS.find(g => g.cats.includes(c.category)) || GROUPS[GROUPS.length - 1]).id;

  let prefs = Object.assign({ view: 'select', group: 'all', world: null }, HUB.store.get('homePrefs', {}) || {});
  if ((prefs.v || 0) < 3) { prefs.view = 'select'; prefs.v = 3; HUB.store.set('homePrefs', prefs); }   // the new Select view is shown once to everybody
  let collapsed = new Set(HUB.store.get('gridCollapsed', []) || []);   // grid: folded group sections
  let worlds = null;                           // the 🗺 Worlds view (assets/main-worlds.js)
  let select = null;                           // the 🎮 Select view (assets/main-select.js)
  let store = null;                            // the 🛍 Cardex Store view (assets/main-store.js)
  let favs = new Set(HUB.store.get('favCards', []) || []);
  let query = '';
  let visible = [];                            // the filtered list both views show
  let current = 0;                             // carousel: index in visible
  let stopSky = () => {};
  let cardEls = [], dotEls = [];

  /* ------------------------------- start-up -------------------------------- */
  function init() {
    $('#siteName').textContent = cfg.siteName || 'Cardex';
    document.title = cfg.siteName || 'Cardex';
    if (prefs.group !== 'all' && prefs.group !== 'fav' && !GROUPS.some(g => g.id === prefs.group)) prefs.group = 'all';

    // toolbar
    const s = $('#search');
    s.addEventListener('input', () => { query = s.value.trim().toLowerCase(); refresh(); savedSearches(); });
    savedSearches();
    $('#vCarousel').addEventListener('click', () => setView('carousel'));
    $('#vGrid').addEventListener('click', () => setView('grid'));
    $('#vWorlds').addEventListener('click', () => setView('worlds'));
    $('#vSelect').addEventListener('click', () => setView('select'));
    $('#vStore').addEventListener('click', () => setView('store'));
    $('#vMore').addEventListener('click', () => { prefs.viewsOpen = !prefs.viewsOpen; savePrefs(); compactViews(); });
    $('#surpriseBtn').addEventListener('click', surprise);
    if (matchMedia('(pointer: coarse)').matches || innerWidth < 560) $('#search').placeholder = innerWidth < 430 ? 'Search…' : 'Find an extension…';   // no keyboard shortcut on phones – and it fits
    worlds = window.HUB_WORLDS({ roster, GROUPS, groupOf, prefs, savePrefs: () => savePrefs(), isFav: id => favs.has(id), openCard: (c, e) => openCard(c, e), toggleFav: c => toggleFav(c), query: () => query, matches: c => matches(c) });
    select = window.HUB_SELECT({ roster, groupOf, isFav: id => favs.has(id), openCard: (c, e) => openCard(c, e), toggleFav: c => toggleFav(c), query: () => query, matches: c => matches(c) });
    store = window.HUB_STORE({ all: ALL, groupOf, openCard: (c, e) => openCard(c, e), changed: () => { useRoster(); refresh(); drawStats(); },
      views: {                                                         // 👁 turn views on/off from the Store
        list: [['select', '🎮', 'Select'], ['worlds', '🗺', 'Worlds'], ['carousel', '🎠', 'Carousel'], ['grid', '▦', 'Grid'], ['store', '🛍', 'Store']],
        off: viewsOff,
        toggle: v => { if (v === 'store') return; const o = new Set(viewsOff()); if (o.has(v)) o.delete(v); else o.add(v); prefs.viewsOff = [...o]; savePrefs(); compactViews(); }
      } });
    themeButton();
    drawStats();

    // carousel controls – after an arrow the keyboard focus moves to the middle card, so Enter plays it
    enableSwipe($('#stage'));
    $('#prev').addEventListener('click', () => { prev(); focusActive(); });
    $('#next').addEventListener('click', () => { next(); focusActive(); });
    $('#dGo').addEventListener('click', () => visible[current] && openCard(visible[current]));
    $('#dFav').addEventListener('click', () => visible[current] && toggleFav(visible[current]));

    let lastId = null;
    try { lastId = sessionStorage.getItem(LAST); } catch { /* ignore */ }
    refresh(lastId);
    { const m = /^#world=([a-z0-9-]+)$/i.exec(location.hash);              // breadcrumb “🌍 World” → that world
      if (m && GROUPS.some(g => g.id === m[1])) { prefs.view = 'worlds'; prefs.world = m[1]; savePrefs(); history.replaceState(null, '', '#cards'); try { sessionStorage.setItem(ENTERED, '1'); sessionStorage.removeItem(BACK); } catch { /* ignore */ } } }
    setView(prefs.view, true);

    let entered = false;
    try { entered = sessionStorage.getItem(ENTERED) === '1'; } catch { /* ignore */ }
    if (entered || location.hash === '#cards') {
      showSelect(false);                                          // coming back from a card: no welcome, no new visit
    } else {
      stopSky = sky($('#sky'));
      $('#welcome').addEventListener('click', enterHub);
      $('#welcome').focus();
    }
    document.addEventListener('keydown', onKeys);
    window.addEventListener('resize', layout);
    // ➕ quick capture (cards/capture) and a fresh XP summary for Mochi + level-up messages (cards/achievements)
    if (window.QC) QC.button();
    if (window.XP) setTimeout(() => XP.refresh().then(() => { drawStats(); if (window.PETW) PETW.paint(); }).catch(() => {}), 400);
    footer();
  }

  /**
   * The quick stats in the navbar: ⭐ level (with a ring that fills towards the next level),
   * 🔥 day streak and 🧭 how many of your extensions you have explored. Read from the XP cache
   * (cards/achievements/xp-core.js writes hub:xpCache) and hub:openedCards – no extra work.
   */
  function drawStats() {
    const box = $('#cxStats'); if (!box) return;
    const xp = HUB.store.get('xpCache', null) || { level: 1, pct: 0, streak: 0 };
    const o = HUB.store.get('openedCards', {}) || {};
    const usable = roster.filter(c => !HUB.isLocked(c));
    const ex = usable.filter(c => o[c.id]).length;
    box.textContent = '';
    const chip = (cls, icon, text, title) => { const s = el('span', 'cx-chip ' + cls, ''); s.title = title; s.append(el('span', 'cx-chip-i', icon), el('b', '', text)); box.append(s); return s; };
    const lv = chip('lv', '⭐', `Lv ${xp.level || 1}`, `Level ${xp.level || 1} – ${Math.round(xp.pct || 0)}% to the next`);
    lv.style.setProperty('--pct', `${Math.max(0, Math.min(100, xp.pct || 0))}%`);
    chip('streak', '🔥', String(xp.streak || 0), `${xp.streak || 0} day streak`);
    chip('explored', '🧭', `${ex}/${usable.length}`, `${ex} of ${usable.length} extensions explored`);
    // 👤 with two or more profiles on this device: the active person's emoji – tap to switch
    if (HUB.profiles && HUB.profiles.list().length > 1) {
      const a = HUB.profiles.active(), pb = el('button', 'cx-chip cx-prof', ''); pb.type = 'button';
      pb.title = `${a.name} – switch person`; pb.setAttribute('aria-label', `Profile: ${a.name}. Switch person`);
      pb.append(el('span', 'cx-chip-i', a.emoji), el('b', '', a.name));
      pb.onclick = e => { e.stopPropagation(); profileMenu(pb); };
      box.prepend(pb);
    }
  }
  function profileMenu(anchor) {
    const old = $('#cxProfMenu'); if (old) { old.remove(); return; }
    const m = el('div', 'cx-prof-menu'); m.id = 'cxProfMenu'; m.setAttribute('role', 'menu');
    HUB.profiles.list().forEach(p => {
      const on = p.id === HUB.profiles.active().id, b = el('button', on ? 'on' : '', `${p.emoji} ${p.name}${on ? ' ✓' : ''}`); b.type = 'button'; b.setAttribute('role', 'menuitem');
      b.onclick = () => { if (!on) HUB.profiles.switchTo(p.id); m.remove(); };
      m.append(b);
    });
    const mg = el('a', '', '⚙ Manage profiles'); mg.href = 'cards/profiles/'; m.append(mg);
    const r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6 + scrollY) + 'px'; m.style.left = Math.max(8, Math.min(innerWidth - 220, r.left)) + 'px';
    document.body.append(m);
    setTimeout(() => document.addEventListener('click', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', off); } }), 0);
  }
  /** 💗 one quick look at the Couple space: hearts your partner sent while you were away */
  /**
   * 🧾 “What's new” – once after an update. A first-time visitor just gets the current version marked
   * as seen (nothing to compare with). Tapping opens 🧾 Release notes; ✕ hides it until the next version.
   */
  /** 🔒 the Key vault lock is closed – a quiet note with a way to unlock */
  function vaultBanner() {
    if (!HUB.vault || !HUB.vault.lock() || !HUB.vault.sealed().length) return;
    const a = el('a', 'cx-news cx-lockbar'); a.href = 'cards/vault/';
    a.append(el('b', '', '🔒 Your keys are locked'), el('span', '', 'Sync and helpers wait until you unlock · Unlock ›'));
    const nav = $('.cx-nav'); if (nav) nav.after(a);
  }

  function releaseBanner() {
    const R = window.HUB_RELEASES || []; if (!R[0]) return;
    const seen = HUB.store.get('seenRelease', '');
    if (!seen) { HUB.store.set('seenRelease', R[0].v); return; }
    if (seen === R[0].v) return;
    const b = el('div', 'cx-news'), a = el('a', '', ''); a.href = 'cards/releases/';
    a.append(el('b', '', `🧾 What’s new in Cardex ${R[0].v}`), el('span', '', R[0].items[0] + (R[0].items.length > 1 ? ` (+${R[0].items.length - 1} more)` : '')));
    const x = el('button', 'cx-news-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Hide'); x.onclick = () => { HUB.store.set('seenRelease', R[0].v); b.remove(); };
    b.append(a, x);
    const nav = $('.cx-nav'); if (nav) nav.after(b);
  }

  async function coupleBanner() {
    if (!window.COUPLE || !COUPLE.ready()) return;
    const r = await COUPLE.peek(); if (!r || !r.hugs.length) return;
    const h = r.hugs[0], who = COUPLE.name(h.by);
    COUPLE.burst(h.kind);
    const b = el('a', 'cx-love'); b.href = 'cards/couple/';
    b.append(el('span', 'cx-love-i', h.kind), el('span', '', `${who} is thinking of you${h.note ? ' – “' + h.note + '”' : ''}${r.hugs.length > 1 ? ` (+${r.hugs.length - 1})` : ''}`), el('b', '', 'Send one back ›'));
    const nav = $('.cx-nav'); if (nav) nav.after(b);
  }

  /** the small footer: owner, source code, privacy, what’s new, report a problem, data sources, version */
  function footer() {
    const f = $('#cxFooter'); if (!f) return;
    const v = $('#cxVersion'), R = window.HUB_RELEASES || []; if (v) v.textContent = `${R[0] ? 'v' + R[0].v + ' · ' : ''}${ALL.length} extensions`;
  }

  /** ☀/🌙 button: assets/theme.js keeps the choice; the same setting is used by every card. */
  function themeButton() {
    const b = $('#themeBtn');
    const label = () => {
      const light = window.HUB_THEME && HUB_THEME.get() === 'light';
      b.textContent = light ? '🌙' : '☀️';
      b.title = light ? 'Switch to dark mode' : 'Switch to light mode';
      b.setAttribute('aria-label', b.title);
    };
    b.addEventListener('click', () => { if (window.HUB_THEME) HUB_THEME.toggle(); });
    document.addEventListener('hub:theme', label);
    label();
  }

  function enterHub() {
    const w = $('#welcome');
    if (w.hidden || w.classList.contains('leaving')) return;
    try { sessionStorage.setItem(ENTERED, '1'); } catch { /* ignore */ }
    w.classList.add('leaving');                                   // CSS: welcome fades and zooms away
    setTimeout(() => { w.hidden = true; stopSky(); showSelect(true); }, 600);
  }

  let bannerDone = false;
  function showSelect(animate) {
    if (!bannerDone) { bannerDone = true; coupleBanner(); releaseBanner(); vaultBanner(); setTimeout(() => window.HUB.issues && HUB.issues.maybeExport(), 6000); if (HUB.tour) HUB.tour.maybe(); setTimeout(restoreReturn, 0); }   // 💗 + ◀ back – once the cards screen is visible
    $('#welcome').hidden = true;
    const s = $('#select');
    s.hidden = false;
    if (animate) s.classList.add('enter');                        // CSS: cards fly in
    $('#cxFooter').hidden = false;
    if (location.hash !== '#cards') history.replaceState(null, '', '#cards');
    layout();
  }

  /* --------------------------- filtering & toolbar -------------------------- */
  const matches = c => !query || `${c.name} ${c.tagline || ''} ${c.category || ''} ${c.description || ''}`.toLowerCase().includes(query);

  const nameHit = c => (query && `${c.name} ${c.tagline || ''}`.toLowerCase().includes(query)) ? 1 : 0;

  function filtered() {
    return roster
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => (prefs.group === 'all' || (prefs.group === 'fav' ? favs.has(c.id) : groupOf(c) === prefs.group)) && matches(c))
      .sort((a, b) => (nameHit(b.c) - nameHit(a.c)) || (favs.has(b.c.id) - favs.has(a.c.id)) || a.i - b.i)   // search: name matches first; then favourites, then registry order
      .map(x => x.c);
  }

  /** Rebuild both views. keepId: the card that should stay in the middle (if still visible). */
  /**
   * 📌 saved searches (hub:savedSearches, this device, max 8): a 📌 appears in the search box while you
   * type; saved ones are small chips under the search row (only when there are any – no empty row).
   * Tap a chip to search again, ✕ to remove it.
   */
  function savedSearches() {
    const s = $('#search'), list = (HUB.store.get('savedSearches', []) || []).filter(Boolean).slice(0, 8);
    let pin = $('#pinSearch');
    if (!pin) { pin = el('button', 'pin-search', '📌'); pin.id = 'pinSearch'; pin.type = 'button'; pin.title = 'Save this search'; pin.setAttribute('aria-label', 'Save this search'); s.parentElement.append(pin);
      pin.onclick = () => { const q = s.value.trim(); if (!q) return; const l = [q].concat((HUB.store.get('savedSearches', []) || []).filter(x => x.toLowerCase() !== q.toLowerCase())).slice(0, 8); HUB.store.set('savedSearches', l); HUB.toast('📌 Search saved'); savedSearches(); }; }
    const q = s.value.trim();
    pin.hidden = !q || list.some(x => x.toLowerCase() === q.toLowerCase());
    let row = $('#savedRow');
    if (!list.length) { if (row) row.remove(); return; }
    if (!row) { row = el('div', 'saved-row'); row.id = 'savedRow'; row.setAttribute('aria-label', 'Saved searches'); $('.search-row').after(row); }
    row.textContent = '';
    list.forEach(x => {
      const c = el('span', 'saved-chip' + (x.toLowerCase() === q.toLowerCase() ? ' on' : ''));
      const go = el('button', 'saved-go', '🔎 ' + x); go.type = 'button'; go.onclick = () => { const same = s.value.trim().toLowerCase() === x.toLowerCase(); s.value = same ? '' : x; query = s.value.trim().toLowerCase(); refresh(); savedSearches(); };
      const del = el('button', 'saved-x', '✕'); del.type = 'button'; del.setAttribute('aria-label', 'Remove saved search ' + x); del.onclick = () => { HUB.store.set('savedSearches', list.filter(y => y !== x)); savedSearches(); };
      c.append(go, del); row.append(c);
    });
  }

  function refresh(keepId) {
    const keep = keepId !== undefined ? keepId : (visible[current] && visible[current].id);
    visible = filtered();
    const i = visible.findIndex(c => c.id === keep);
    current = i >= 0 ? i : 0;
    drawGroups();
    drawRecent();
    buildCards();
    buildGrid();
    if (worlds) worlds.build();
    if (select && prefs.view === 'select') select.build();
    $('#noMatch').hidden = visible.length > 0 || prefs.view === 'worlds' || prefs.view === 'select';
    $('#noMatch').textContent = prefs.group === 'fav' && !query ? 'No favourites yet – tap ☆ on a card to add it here.' : 'No card matches your search.';
    $('#carouselView').classList.toggle('empty', !visible.length);
    layout();
  }

  function drawGroups() {
    const box = $('#groups'); box.textContent = '';
    const count = id => roster.filter(c => (id === 'all' || (id === 'fav' ? favs.has(c.id) : groupOf(c) === id)) && matches(c)).length;
    const chip = (id, text) => {
      const b = el('button', 'group-chip' + (prefs.group === id ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', prefs.group === id ? 'true' : 'false');
      b.append(document.createTextNode(text + ' '), el('span', 'n', String(count(id))));
      b.addEventListener('click', () => { prefs.group = id; savePrefs(); refresh(); });
      box.append(b);
    };
    chip('all', 'All');
    chip('fav', '★ Favourites');
    GROUPS.filter(g => roster.some(c => groupOf(c) === g.id)).forEach(g => chip(g.id, `${g.icon} ${g.name}`));
  }

  /** "Recent:" the last cards you opened, one tap to open again (hidden while searching). */
  function drawRecent() {
    const box = $('#recent'); box.textContent = '';
    const ids = (HUB.store.get('recentCards', []) || []).filter(id => roster.some(c => c.id === id && !HUB.isLocked(c))).slice(0, 5);
    box.hidden = !ids.length || !!query;
    if (box.hidden) return;
    box.append(el('span', 'recent-label', 'Recent'));
    ids.forEach(id => {
      const c = roster.find(x => x.id === id);
      const b = el('button', 'recent-chip');
      b.type = 'button';
      b.style.setProperty('--accent', c.accent || '#7c7ff7');
      b.append(el('span', '', c.icon || '★'), document.createTextNode(' ' + c.name));
      b.addEventListener('click', () => openCard(c));
      box.append(b);
    });
  }

  function toggleFav(card) {
    if (favs.has(card.id)) favs.delete(card.id); else favs.add(card.id);
    HUB.store.set('favCards', [...favs]);
    HUB.toast(favs.has(card.id) ? `★ ${card.name} added to favourites` : `${card.name} removed from favourites`);
    refresh(card.id);
  }

  /** four views: 🎮 select (default) · 🗺 worlds · 🎠 carousel · ▦ grid */
  /**
   * The view switch shows only the views you actually use (plus the one you are in); the rest fold
   * behind ⋯ (“+3”). Tap ⋯ to show all, tap again to fold. Uses are counted in hub:viewUse.
   */
  function compactViews() {
    const use = HUB.store.get('viewUse', {}) || {}, open = !!prefs.viewsOpen;
    const ids = { select: 'vSelect', worlds: 'vWorlds', carousel: 'vCarousel', grid: 'vGrid', store: 'vStore' };
    let hidden = 0;
    const off = viewsOff();                                            // views turned off in the 🛍 Store never show
    Object.entries(ids).forEach(([v, id]) => { if (off.includes(v)) { $('#' + id).hidden = true; return; } const show = open || v === prefs.view || (use[v] || 0) > 0; $('#' + id).hidden = !show; if (!show) hidden++; });
    const more = $('#vMore');
    more.hidden = !open && hidden === 0;
    more.textContent = open ? '‹' : `⋯ +${hidden}`;
    more.title = open ? 'Show only the views you use' : `${hidden} more view${hidden === 1 ? '' : 's'}`;
    more.setAttribute('aria-expanded', String(open));
  }

  /** views you turned off in the 🛍 Store (the Store itself can never be turned off) */
  function viewsOff() { return (Array.isArray(prefs.viewsOff) ? prefs.viewsOff : []).filter(v => v !== 'store'); }
  function setView(v, first) {
    prefs.view = ['grid', 'carousel', 'worlds', 'select', 'store'].includes(v) ? v : 'select';
    if (viewsOff().includes(prefs.view)) { prefs.view = ['select', 'worlds', 'carousel', 'grid'].find(x => !viewsOff().includes(x)) || 'store'; first = false; }
    if (!first) savePrefs();
    { const use = HUB.store.get('viewUse', {}) || {}; use[prefs.view] = (use[prefs.view] || 0) + 1; HUB.store.set('viewUse', use); }   // the views you use stay visible
    const V = prefs.view;
    compactViews();
    $('#carouselView').hidden = V !== 'carousel';
    $('#gridView').hidden = V !== 'grid';
    $('#worldsView').hidden = V !== 'worlds';
    $('#selectView').hidden = V !== 'select';
    $('#storeView').hidden = V !== 'store';
    $('#groups').hidden = V === 'worlds' || V === 'select' || V === 'store';      // these views group by world themselves
    $('#recent').classList.toggle('quiet', V === 'store' || V === 'select');      // Select has its own 🔥 Recent filter
    $('#vStore').setAttribute('aria-pressed', String(V === 'store'));
    $('#vCarousel').setAttribute('aria-pressed', String(V === 'carousel'));
    $('#vGrid').setAttribute('aria-pressed', String(V === 'grid'));
    $('#vWorlds').setAttribute('aria-pressed', String(V === 'worlds'));
    $('#vSelect').setAttribute('aria-pressed', String(V === 'select'));
    $('#noMatch').hidden = visible.length > 0 || V === 'worlds' || V === 'select' || V === 'store';
    if (V === 'store' && store) store.build();
    if (V === 'select' && select) select.build();
    if (V === 'carousel') layout();
    if (V === 'worlds' && worlds) { worlds.build(); }
  }
  const savePrefs = () => HUB.store.set('homePrefs', prefs);

  /* ------------------------------- carousel -------------------------------- */
  const badgeText = (card, locked) => card.status !== 'ready' ? 'SOON' : card.private ? (locked ? '🔒 PRIVATE' : '🔑 PRIVATE') : favs.has(card.id) ? '★ FAVOURITE' : 'READY';

  function buildCards() {
    const stage = $('#stage'), dots = $('#dots');
    stage.textContent = ''; dots.textContent = '';
    cardEls = []; dotEls = [];
    visible.forEach((card, i) => {
      const locked = HUB.isLocked(card);
      const c = el('button', 'game-card' + (locked ? ' locked' : '') + (card.private ? ' private' : ''));
      c.type = 'button';
      c.style.setProperty('--accent', card.accent || '#7c7ff7');
      c.setAttribute('aria-label', `${card.name}${locked ? ' (locked)' : ''}`);
      const art = el('div', 'card-art');
      art.append(el('div', 'card-shine'), el('div', 'card-icon', card.icon || '★'));
      const body = el('div', 'card-body');
      body.append(el('div', 'card-name', card.name), el('div', 'card-tag', card.tagline || ''));
      c.append(el('div', 'card-badge', badgeText(card, locked)), art, body);
      // click on the middle card = play; click on a side card = bring it to the middle
      c.addEventListener('click', () => { if (i === current) openCard(card); else goTo(i); });
      stage.append(c); cardEls.push(c);

      const d = el('button', 'dot'); d.type = 'button';
      d.setAttribute('aria-label', `Card ${i + 1}: ${card.name}`);
      d.style.setProperty('--accent', card.accent || '#7c7ff7');
      d.addEventListener('click', () => { goTo(i); focusActive(); });
      if (visible.length <= 15) { dots.append(d); dotEls.push(d); }   // with many cards the “3 / 40” counter is clearer than dots
    });
    const few = visible.length < 2;
    $('#prev').disabled = few; $('#next').disabled = few;
  }

  /** Shortest signed distance from card i to the current card, wrapping around the list. */
  function offsetOf(i) {
    const n = visible.length;
    let o = (i - current) % n;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    return o;
  }

  /** Place every card by its distance to the current one (the "camera" looks at the middle card). */
  function layout() {
    const stageW = $('#stage').clientWidth || window.innerWidth;
    const step = Math.min(240, stageW * 0.30);                   // horizontal gap between positions
    const n = visible.length;
    cardEls.forEach((c, i) => {
      let o = offsetOf(i);
      if (n === 2 && o === -1 && i > current) o = 1;            // two cards: show the other one on the right
      const a = Math.abs(o);
      const scale = a === 0 ? 1 : a === 1 ? 0.8 : 0.64;
      const rotate = o === 0 ? 0 : (o < 0 ? 28 : -28);           // side cards turn towards the middle
      const x = Math.sign(o) * (a === 0 ? 0 : a === 1 ? step : step * 1.7);
      c.style.transform = `translateX(calc(-50% + ${x}px)) translateZ(${-a * 120}px) rotateY(${rotate}deg) scale(${scale})`;
      c.style.zIndex = String(10 - a);
      c.style.opacity = a > 2 ? '0' : a === 2 ? '0.45' : '1';
      c.style.pointerEvents = a > 2 ? 'none' : 'auto';
      c.classList.toggle('active', o === 0);
      c.tabIndex = o === 0 ? 0 : -1;                             // Tab lands on the middle card only
      c.setAttribute('aria-current', o === 0 ? 'true' : 'false');
    });
    dotEls.forEach((d, i) => d.classList.toggle('on', i === current));
    showDetail();
  }

  function goTo(i) {
    const n = visible.length;
    if (!n) return;
    current = ((i % n) + n) % n;                                 // wrap: −1 → last, n → 0
    try { sessionStorage.setItem(LAST, visible[current].id); } catch { /* ignore */ }
    layout();
  }
  const focusActive = () => { const c = cardEls[current]; if (c) c.focus({ preventScroll: true }); };
  const next = () => goTo(current + 1);
  const prev = () => goTo(current - 1);

  function showDetail() {
    const card = visible[current];
    $('#detail').hidden = !card;
    if (!card) return;
    const locked = HUB.isLocked(card);
    $('#detail').style.setProperty('--accent', card.accent || '#7c7ff7');
    $('#dName').textContent = `${card.icon || ''} ${card.name}`.trim();
    $('#dTag').textContent = card.tagline || '';
    $('#dPos').textContent = `${current + 1} / ${visible.length}`;
    $('#dDesc').textContent = card.status !== 'ready' ? 'This card will come soon.'
      : locked ? 'Private card – it only runs on my own PC, behind a password.' : card.description;
    const fav = $('#dFav'), isFav = favs.has(card.id);
    fav.textContent = isFav ? '★' : '☆';
    fav.classList.toggle('on', isFav);
    fav.setAttribute('aria-pressed', String(isFav));
    fav.title = isFav ? 'Remove from favourites' : 'Add to favourites';
    fav.setAttribute('aria-label', fav.title);
    // game-style "stats" chips
    const stats = $('#dStats'); stats.textContent = '';
    const chip = (k, v) => { const s = el('span', 'stat-chip'); s.append(el('b', '', k), document.createTextNode(' ' + v)); stats.append(s); };
    const g = GROUPS.find(x => x.id === groupOf(card));
    chip('Group', g ? g.name : (card.category || '–'));
    if (card.version && card.version !== '–') chip('Level', 'v' + card.version);
    chip('Status', card.status !== 'ready' ? 'Coming soon' : card.private ? (locked ? 'Private · PC only' : 'Private') : 'Ready');
    const go = $('#dGo');
    go.disabled = locked;
    go.textContent = locked ? 'Locked 🔒' : card.private ? 'Unlock 🔑' : 'Play ▶';
  }

  /* --------------------------------- grid ---------------------------------- */
  function buildGrid() {
    const box = $('#gridView'); box.textContent = '';
    const sections = [];
    const favList = visible.filter(c => favs.has(c.id));
    if (favList.length && prefs.group !== 'fav') sections.push({ title: '★ Favourites', cards: favList });
    if (prefs.group === 'fav') sections.push({ title: '★ Favourites', cards: visible });
    else GROUPS.forEach(g => {
      const list = visible.filter(c => groupOf(c) === g.id && !favs.has(c.id));
      if (list.length) sections.push({ title: `${g.icon} ${g.name}`, cards: list });
    });
    // each section can be folded away (remembered on this device); while searching all are open
    sections.forEach(sec => {
      const s = el('section', 'grid-sec');
      const shut = collapsed.has(sec.title) && !query;
      const h = el('button', 'grid-title' + (shut ? ' shut' : ''));
      h.type = 'button'; h.setAttribute('aria-expanded', String(!shut));
      h.append(el('span', 'gt-chev', shut ? '▸' : '▾'), document.createTextNode(' ' + sec.title + ' '), el('span', 'gt-n', String(sec.cards.length)));
      h.addEventListener('click', () => { if (collapsed.has(sec.title)) collapsed.delete(sec.title); else collapsed.add(sec.title); HUB.store.set('gridCollapsed', [...collapsed]); buildGrid(); });
      s.append(h);
      if (!shut) { const wrap = el('div', 'tiles'); sec.cards.forEach(card => wrap.append(tile(card))); s.append(wrap); }
      box.append(s);
    });
  }

  function tile(card) {
    const locked = HUB.isLocked(card);
    const t = el('div', 'tile' + (locked ? ' locked' : ''));
    t.style.setProperty('--accent', card.accent || '#7c7ff7');
    const open = el('button', 'tile-open');
    open.type = 'button';
    open.setAttribute('aria-label', `Open ${card.name}${locked ? ' (locked)' : ''}`);
    const txt = el('span', 'tile-text');
    txt.append(el('span', 'tile-name', card.name), el('span', 'tile-tag', locked ? 'Private · PC only' : card.status !== 'ready' ? 'Coming soon' : card.tagline || ''));
    open.append(el('span', 'tile-icon', card.icon || '★'), txt);
    open.addEventListener('click', () => openCard(card, t));
    const star = el('button', 'tile-star' + (favs.has(card.id) ? ' on' : ''), favs.has(card.id) ? '★' : '☆');
    star.type = 'button';
    star.title = favs.has(card.id) ? 'Remove from favourites' : 'Add to favourites';
    star.setAttribute('aria-label', `${star.title}: ${card.name}`);
    star.setAttribute('aria-pressed', String(favs.has(card.id)));
    star.addEventListener('click', () => toggleFav(card));
    t.append(open, star);
    return t;
  }

  /* --------------------------------- open ---------------------------------- */
  /** The "spawn" step: open the chosen card – or explain why it can't open. */
  /** 🎲 Surprise me: a random card – cards you never opened or have not used for a while are
   *  more likely – shown in a small panel with ▶ Play and 🎲 Again */
  function surprise() {
    const o = HUB.store.get('openedCards', {}) || {}, last = (HUB.store.get('recentCards', []) || [])[0];
    const pool = roster.filter(c => !HUB.isLocked(c) && c.id !== last && !['sync', 'backup', 'converter', 'about-me', 'tech-table'].includes(c.id));
    const weight = c => !o[c.id] ? 3 : Date.now() - o[c.id].last > 14 * 864e5 ? 2 : 1;
    let r = Math.random() * pool.reduce((a, c) => a + weight(c), 0), pick = pool[0];
    for (const c of pool) { r -= weight(c); if (r <= 0) { pick = c; break; } }
    let ov = $('#surprise'); if (ov) ov.remove();
    ov = el('div', 'surprise'); ov.id = 'surprise'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Surprise card');
    const card = el('div', 'sp-card'); card.style.setProperty('--accent', pick.accent || '#7c7ff7');
    const w = GROUPS.find(g => g.id === groupOf(pick));
    card.append(el('div', 'sp-top', '🎲 How about…'), el('div', 'sp-icon', pick.icon || '★'), el('b', 'sp-name', pick.name), el('div', 'sp-tag', pick.tagline || ''),
      el('div', 'sp-world', `${w ? w.icon + ' ' + w.title : ''}${o[pick.id] ? ` · last used ${Math.max(0, Math.floor((Date.now() - o[pick.id].last) / 864e5))} d ago` : ' · 🆕 never opened'}`));
    const row = el('div', 'sp-row');
    const again = el('button', 'sp-again', '🎲 Again'); again.type = 'button'; again.addEventListener('click', surprise);
    const play = el('button', 'play-btn sp-play', 'Play ▶'); play.type = 'button'; play.addEventListener('click', () => { ov.remove(); openCard(pick); });
    const x = el('button', 'sp-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => ov.remove());
    row.append(again, play); card.append(x, row); ov.append(card);
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); });
    document.body.append(ov); play.focus();
  }

  function openCard(card, tileEl) {
    const cardEl = tileEl || cardEls[visible.indexOf(card)];
    if (HUB.isLocked(card)) {
      if (cardEl) { cardEl.classList.remove('shake'); void cardEl.offsetWidth; cardEl.classList.add('shake'); }
      HUB.toast(card.status === 'ready' ? `${card.name} is private – only on my own PC` : `${card.name}: will come soon`);
      return;
    }
    const recent = (HUB.store.get('recentCards', []) || []).filter(id => id !== card.id);
    HUB.store.set('recentCards', [card.id].concat(recent).slice(0, 5));
    const op = HUB.store.get('openedCards', {}) || {};                // 🗺 Worlds: "explored" cards
    op[card.id] = { n: ((op[card.id] || {}).n || 0) + 1, last: Date.now() };
    HUB.store.set('openedCards', op);
    const ot = HUB.store.get('openedToday', {}) || {}, day = HUB.data.dayKey();          // world quests: "open … today"
    HUB.store.set('openedToday', { day, ids: [...new Set((ot.day === day ? ot.ids || [] : []).concat(card.id))] });
    try { sessionStorage.setItem(LAST, card.id); } catch { /* ignore */ }
    saveReturn(card);
    if (cardEl) cardEl.classList.add('chosen');
    document.body.classList.add('fade-out');
    setTimeout(() => { location.href = HUB.cardUrl(card); }, 420);
  }

  /**
   * ◀ Back to exactly where you were. Right before an extension opens, saveReturn() keeps (for this
   * tab only) the view, the search text, the scroll position, the extension you tapped and the
   * Store's filter. When the main page is shown again – by ⌂, the logo, a swipe, or the browser /
   * phone back button – restoreReturn() puts all of it back once, then forgets it. View, Select
   * tab/filter/sort/mode, open world and carousel position are already kept in prefs / hub:lastCardId.
   */
  function saveReturn(card) {
    try { sessionStorage.setItem(BACK, JSON.stringify({ y: Math.round(scrollY), q: query, view: prefs.view, id: card.id, store: store && store.state ? store.state() : null, t: Date.now() })); } catch { /* storage off */ }
  }
  function restoreReturn() {
    let r = null;
    try { r = JSON.parse(sessionStorage.getItem(BACK) || 'null'); sessionStorage.removeItem(BACK); } catch { r = null; }
    if (!r || Date.now() - r.t > 6 * 3600000 || r.view !== prefs.view) return false;
    if (r.q) { $('#search').value = r.q; query = r.q; }
    if (prefs.view === 'store' && store && store.setState) store.setState(r.store);
    refresh();
    if (prefs.view === 'select' && select && select.select) select.select(r.id);
    const go = () => window.scrollTo(0, r.y);
    requestAnimationFrame(() => { go(); setTimeout(go, 150); setTimeout(go, 450); });   // again after images / late layout
    return true;
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // browser / phone back can show the page from memory (bfcache) – undo the "fade-out" of the spawn
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    document.body.classList.remove('fade-out');
    document.querySelectorAll('.chosen').forEach(x => x.classList.remove('chosen'));
    try { sessionStorage.removeItem(BACK); } catch { /* ignore */ }   // the page kept its own place
  });

  /* -------------------------------- controls ------------------------------- */
  function onKeys(e) {
    if (!$('#welcome').hidden) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enterHub(); }
      return;
    }
    const s = $('#search');
    if (e.target === s) {
      if (e.key === 'Escape') { s.value = ''; query = ''; refresh(); s.blur(); }
      else if (e.key === 'Enter' && visible.length) { e.preventDefault(); openCard(prefs.view === 'worlds' || prefs.view === 'select' ? (roster.filter(matches)[0] || visible[current]) : visible[current]); }
      else if (prefs.view === 'carousel' && (e.key === 'ArrowDown')) { e.preventDefault(); focusActive(); }
      else if (prefs.view === 'worlds' && e.key === 'ArrowDown') { const n = $('#worldsView .lv-node.sel, #worldsView .island'); if (n) { e.preventDefault(); n.focus(); } }
      return;
    }
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.key === '/') { e.preventDefault(); s.focus(); return; }
    if (prefs.view === 'worlds') { worlds.onKey(e); return; }
    if (prefs.view === 'select') { select.onKey(e); return; }
    if (prefs.view !== 'carousel') return;                     // the grid uses normal Tab / Enter
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(visible.length - 1); }
    else if (e.key === 'Enter' && visible.length && !(e.target instanceof HTMLButtonElement && !e.target.classList.contains('game-card'))) {
      e.preventDefault(); openCard(visible[current]);
    }
  }

  /** Swipe: a horizontal drag of 40px or more moves one card. */
  function enableSwipe(area) {
    let x0 = null, y0 = 0, moved = false;
    area.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; moved = false; });
    area.addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 10) moved = true; });
    area.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); }
    });
    // a swipe must not also count as a click on the card under the finger
    area.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  }

  /* ------------------------------ welcome sky ------------------------------ */
  /** Soft pastel bubbles drifting upwards. Returns a function that stops the animation. */
  function sky(canvas) {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    const COLORS = ['#a5a8ff', '#ffb3d9', '#ffd59e', '#9fe3d0', '#b9dcff'];
    let w, h, dpr, bubbles = [], raf = 0;
    const size = () => {
      dpr = window.devicePixelRatio || 1;
      w = canvas.width = canvas.offsetWidth * dpr;
      h = canvas.height = canvas.offsetHeight * dpr;
      bubbles = Array.from({ length: 34 }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: (6 + Math.random() * 26) * dpr,
        v: (0.15 + Math.random() * 0.5) * dpr, drift: Math.random() * Math.PI * 2, c: COLORS[Math.floor(Math.random() * COLORS.length)]
      }));
    };
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      const dark = document.documentElement.dataset.theme !== 'light';
      for (const b of bubbles) {
        if (!reduce) { b.y -= b.v; b.drift += 0.01; b.x += Math.sin(b.drift) * 0.3 * dpr; }
        if (b.y < -b.r * 2) { b.y = h + b.r; b.x = Math.random() * w; }
        ctx.globalAlpha = dark ? 0.22 : 0.35;
        ctx.fillStyle = b.c;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    size(); frame();
    window.addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }

  init();
})();
