/*
 * ============================================================================
 *  main.js – logic of the main page (index.html)
 * ============================================================================
 *  Flow
 *    1. Page opens → the welcome screen ("Welcome Mr. Buell"), unless you already
 *       entered in this browser session (then straight to the cards).
 *    2. Click / tap / Enter → enterHub(): counts the visit, shows the card select.
 *    3. Card select = a game-style CAROUSEL, built like a character-select menu:
 *         roster   – the ordered list of cards (window.HUB_CARDS from cards-registry.js)
 *         current  – the index of the card in the middle (the "active" one)
 *         next() / prev() move current by +1 / −1 and WRAP AROUND at both ends,
 *         so after the last card comes the first again (and the other way round).
 *       layout() then places every card by its distance to the current one:
 *         0 = big in the middle, ±1 = smaller and angled at the sides, ±2 = further back,
 *         further away = hidden.
 *       openCard() is the "spawn / possess" step: it opens the chosen card's page.
 *
 *  Functions
 *    init()            start-up: texts, build the carousel, choose which screen to show
 *    enterHub()        leave the welcome screen and count the visit
 *    showSelect()      show the card select and the visitor counter
 *    buildCards()      create one card element per roster entry (+ one dot each)
 *    offsetOf(i)       shortest distance from card i to the current card, with wrap-around
 *                      (with 9 cards: card 8 is at −1 when current is 0, not at +8)
 *    layout()          moves every card to its place (transform), marks the active one
 *    goTo(i) / next() / prev()   change the current card (wrapping), then layout()
 *    showDetail()      fills the panel under the carousel (name, stats, description, Play)
 *    openCard(card)    opens the card's page – or shakes + "coming soon" / "private"
 *    onKeys(e)         ← → move, Enter plays, Home/End jump to first/last
 *    enableSwipe()     swipe left/right on phones and trackpads
 *    sky(canvas)       the soft floating bubbles behind the welcome text
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  const cfg = window.SITE_CONFIG || {};
  const roster = window.HUB_CARDS || [];       // the ordered list of cards ("character roster")
  const ENTERED = 'hub:entered';               // sessionStorage: welcome already passed this session
  const LAST = 'hub:lastCard';                 // sessionStorage: which card was in the middle last time
  let current = 0;                             // index of the active card in the roster
  let stopSky = () => {};
  const cardEls = [], dotEls = [];

  /* ------------------------------- start-up -------------------------------- */
  function init() {
    $('#welcomeName').textContent = cfg.ownerName || '';
    $('#siteName').textContent = cfg.siteName || 'Card Hub';
    document.title = cfg.siteName || 'Card Hub';
    try { current = HUB.clamp(Number(sessionStorage.getItem(LAST)) || 0, 0, Math.max(0, roster.length - 1)); } catch { /* ignore */ }
    buildCards();
    enableSwipe($('#stage'));
    // after an arrow or dot, the keyboard focus moves to the middle card, so Enter plays it
    $('#prev').addEventListener('click', () => { prev(); focusActive(); });
    $('#next').addEventListener('click', () => { next(); focusActive(); });
    $('#dGo').addEventListener('click', () => openCard(roster[current]));

    let entered = false;
    try { entered = sessionStorage.getItem(ENTERED) === '1'; } catch { /* ignore */ }
    if (entered || location.hash === '#cards') {
      showSelect(false);                                          // coming back from a card: no welcome, no new visit
      HUB.counter.read().then(r => HUB.counter.render(r));
    } else {
      stopSky = sky($('#sky'));
      $('#welcome').addEventListener('click', enterHub);
      $('#welcome').focus();
    }
    document.addEventListener('keydown', onKeys);
    window.addEventListener('resize', layout);
  }

  function enterHub() {
    const w = $('#welcome');
    if (w.hidden || w.classList.contains('leaving')) return;
    try { sessionStorage.setItem(ENTERED, '1'); } catch { /* ignore */ }
    w.classList.add('leaving');                                   // CSS: welcome fades and zooms away
    setTimeout(() => { w.hidden = true; stopSky(); showSelect(true); }, 600);
    HUB.counter.registerVisit().then(r => HUB.counter.render(r));
  }

  function showSelect(animate) {
    $('#welcome').hidden = true;
    const s = $('#select');
    s.hidden = false;
    if (animate) s.classList.add('enter');                        // CSS: cards fly in
    $('#counterBar').hidden = false;
    if (location.hash !== '#cards') history.replaceState(null, '', '#cards');
    layout();
    showDetail();
  }

  /* ------------------------------- carousel -------------------------------- */
  function buildCards() {
    const stage = $('#stage'), dots = $('#dots');
    stage.textContent = ''; dots.textContent = '';
    roster.forEach((card, i) => {
      const locked = HUB.isLocked(card);
      const c = el('button', 'game-card' + (locked ? ' locked' : '') + (card.private ? ' private' : ''));
      c.type = 'button';
      c.style.setProperty('--accent', card.accent || '#7c7ff7');
      c.setAttribute('aria-label', `${card.name}${locked ? ' (locked)' : ''}`);
      const art = el('div', 'card-art');
      art.append(el('div', 'card-shine'), el('div', 'card-icon', card.icon || '★'));
      const body = el('div', 'card-body');
      body.append(el('div', 'card-name', card.name), el('div', 'card-tag', card.tagline || ''));
      const badge = el('div', 'card-badge', card.status !== 'ready' ? 'SOON' : card.private ? (locked ? '🔒 PRIVATE' : '🔑 PRIVATE') : 'READY');
      c.append(badge, art, body);
      // click on the middle card = play; click on a side card = bring it to the middle
      c.addEventListener('click', () => { if (i === current) openCard(card); else goTo(i); });
      stage.append(c); cardEls.push(c);

      const d = el('button', 'dot'); d.type = 'button';
      d.setAttribute('aria-label', `Card ${i + 1}: ${card.name}`);
      d.style.setProperty('--accent', card.accent || '#7c7ff7');
      d.addEventListener('click', () => { goTo(i); focusActive(); });
      dots.append(d); dotEls.push(d);
    });
  }

  /** Shortest signed distance from card i to the current card, wrapping around the roster. */
  function offsetOf(i) {
    const n = roster.length;
    let o = (i - current) % n;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    return o;
  }

  /** Place every card by its distance to the current one (the "camera" looks at the middle card). */
  function layout() {
    const stageW = $('#stage').clientWidth || window.innerWidth;
    const step = Math.min(240, stageW * 0.30);                   // horizontal gap between positions
    cardEls.forEach((c, i) => {
      const o = offsetOf(i), a = Math.abs(o);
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
  }

  function goTo(i) {
    const n = roster.length;
    current = ((i % n) + n) % n;                                 // wrap: −1 → last, n → 0
    try { sessionStorage.setItem(LAST, String(current)); } catch { /* ignore */ }
    layout();
    showDetail();
  }
  const focusActive = () => { const c = cardEls[current]; if (c) c.focus({ preventScroll: true }); };
  const next = () => goTo(current + 1);
  const prev = () => goTo(current - 1);

  function showDetail() {
    const card = roster[current];
    if (!card) return;
    const locked = HUB.isLocked(card);
    $('#detail').style.setProperty('--accent', card.accent || '#7c7ff7');
    $('#dName').textContent = `${card.icon || ''} ${card.name}`.trim();
    $('#dTag').textContent = card.tagline || '';
    $('#dPos').textContent = `${current + 1} / ${roster.length}`;
    $('#dDesc').textContent = card.status !== 'ready' ? 'This card will come soon.'
      : locked ? 'Private card – it only runs on my own PC, behind a password.' : card.description;
    // game-style "stats" chips
    const stats = $('#dStats'); stats.textContent = '';
    const chip = (k, v) => { const s = el('span', 'stat-chip'); s.append(el('b', '', k), document.createTextNode(' ' + v)); stats.append(s); };
    chip('Type', card.category || '–');
    if (card.version && card.version !== '–') chip('Level', 'v' + card.version);
    chip('Status', card.status !== 'ready' ? 'Coming soon' : card.private ? (locked ? 'Private · PC only' : 'Private') : 'Ready');
    const go = $('#dGo');
    go.disabled = locked;
    go.textContent = locked ? 'Locked 🔒' : card.private ? 'Unlock 🔑' : 'Play ▶';
  }

  /** The "spawn" step: open the chosen card – or explain why it can't open. */
  function openCard(card) {
    const cardEl = cardEls[roster.indexOf(card)];
    if (HUB.isLocked(card)) {
      if (cardEl) { cardEl.classList.remove('shake'); void cardEl.offsetWidth; cardEl.classList.add('shake'); }
      HUB.toast(card.status === 'ready' ? `${card.name} is private – only on my own PC` : `${card.name}: will come soon`);
      return;
    }
    if (cardEl) cardEl.classList.add('chosen');
    document.body.classList.add('fade-out');
    setTimeout(() => { location.href = HUB.cardUrl(card); }, 420);
  }

  /* -------------------------------- controls ------------------------------- */
  function onKeys(e) {
    if (!$('#welcome').hidden) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enterHub(); }
      return;
    }
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(roster.length - 1); }
    else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement && !e.target.classList.contains('game-card'))) {
      e.preventDefault(); openCard(roster[current]);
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
      for (const b of bubbles) {
        if (!reduce) { b.y -= b.v; b.drift += 0.01; b.x += Math.sin(b.drift) * 0.3 * dpr; }
        if (b.y < -b.r * 2) { b.y = h + b.r; b.x = Math.random() * w; }
        ctx.globalAlpha = 0.35;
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
