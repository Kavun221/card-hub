/*
 * ============================================================================
 *  common.js – small helpers shared by every page. Everything lives in the
 *  global object HUB, so pages call HUB.el(...), HUB.toast(...) and so on.
 * ============================================================================
 */
window.HUB = window.HUB || {};
(function (HUB) {
  'use strict';

  /** HUB.$('#id') – shortcut for document.querySelector. */
  HUB.$ = sel => document.querySelector(sel);

  /**
   * HUB.el('div', 'my-class', 'text') – create an element.
   * Text is set with textContent, so it is never interpreted as HTML (safe for any text).
   */
  HUB.el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  };

  /**
   * HUB.esc(text) – make text safe to put inside innerHTML.
   * Use it on ANY value that did not come from your own code (quiz files, user input…).
   */
  HUB.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** HUB.shuffle(list) – a shuffled COPY of a list (Fisher–Yates). */
  HUB.shuffle = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /** HUB.pct(part, whole) – whole-number percentage, 0 when whole is 0. */
  HUB.pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  /** HUB.clamp(n, min, max) – keep a number inside a range. */
  HUB.clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  /** HUB.fmtDate(timestamp) – "13 Nov 2026, 14:21" in the visitor's own format. */
  HUB.fmtDate = t => new Date(t).toLocaleString([], { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /** HUB.safeUrl(url) – only allow http(s) and mailto links (blocks "javascript:" links). */
  HUB.safeUrl = url => (/^(https?:|mailto:)/i.test(String(url || '').trim()) ? String(url).trim() : '#');

  /**
   * HUB.store – localStorage that never crashes (storage can be blocked or full).
   * HUB.store.get('key', fallback) / HUB.store.set('key', value)
   */
  HUB.store = {
    get(key, fallback) { try { const v = localStorage.getItem('hub:' + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('hub:' + key, JSON.stringify(value)); } catch { /* storage unavailable */ } }
  };

  /** HUB.toast('message') – a short message at the bottom of the screen. */
  HUB.toast = msg => {
    let t = document.getElementById('hub-toast');
    if (!t) { t = HUB.el('div', 'hub-toast'); t.id = 'hub-toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('on'), 2600);
  };

  /**
   * HUB.root – path from the current page back to /public.
   * Each page says where it is with <html data-root="../../">; the main page has data-root="".
   */
  HUB.root = () => document.documentElement.getAttribute('data-root') || '';

  /** HUB.card(id) – the registry entry of a card (from cards-registry.js). */
  HUB.card = id => (window.HUB_CARDS || []).find(c => c.id === id);

  /**
   * HUB.isStaticHost() – true on GitHub Pages / Netlify / Cloudflare Pages and when the site is
   * opened as a file: there is no server there, so no password check and no shared counter.
   */
  HUB.isStaticHost = () => location.protocol === 'file:' || /(\.github\.io|\.netlify\.app|\.pages\.dev)$/i.test(location.hostname);

  /** HUB.isLocked(card) – locked = "coming soon", or a private card on a host without the server. */
  HUB.isLocked = card => card.status !== 'ready' || !card.path || (card.private && HUB.isStaticHost() && location.protocol !== 'file:');

  /** HUB.cardUrl(card) – link to a card's page from the current page. */
  HUB.cardUrl = card => HUB.root() + card.path;

  /**
   * HUB.cardShell('card-id') – call this at the top of every extension page.
   * Adds the Cardex top bar:  [logo] Cardex › 🌍 World › 🧩 Extension name      [☀ / 🌙]
   *   – the logo + "Cardex" is the way home (index.html#cards); the world crumb opens the main
   *     page on that world (worlds come from assets/worlds.js when the page loads it)
   *   – a thin gradient line in the world's colours under the bar
   * and sets the tab title "<Extension> · Cardex Studio".
   */
  HUB.cardShell = id => {
    const card = HUB.card(id) || { name: id, icon: '' };
    const cfg = window.SITE_CONFIG || {};
    document.title = `${card.name} · ${cfg.siteName || 'Cardex Studio'}`;
    const bar = HUB.el('nav', 'hub-bar');
    bar.setAttribute('aria-label', 'Cardex');
    const back = HUB.el('a', 'hub-back');
    back.href = HUB.root() + 'index.html#cards';
    back.title = 'Back to Cardex Studio';
    const logo = HUB.el('img', 'hub-logo'); logo.src = HUB.root() + 'assets/logo.svg'; logo.alt = ''; logo.width = 28; logo.height = 28;
    back.append(logo, HUB.el('span', 'hub-back-text', 'Cardex'));
    const crumbs = HUB.el('span', 'hub-bar-title');
    const world = HUB.WORLDS && HUB.worldOf ? HUB.WORLDS.find(w => w.id === HUB.worldOf(card)) : null;
    if (world) {
      crumbs.append(HUB.el('span', 'hub-crumb-sep', '›'), HUB.el('span', 'hub-crumb-world', `${world.icon} ${world.title}`));
      bar.style.setProperty('--w1', world.c1); bar.style.setProperty('--w2', world.c2);
    }
    crumbs.append(HUB.el('span', 'hub-crumb-sep', '›'), HUB.el('b', 'hub-crumb-card', `${card.icon || ''} ${card.name}`.trim()));
    bar.append(back, crumbs);
    // light / dark switch (assets/theme.js keeps the choice; all extensions share it)
    if (window.HUB_THEME) {
      const tb = HUB.el('button', 'hub-theme'); tb.type = 'button';
      const label = () => { const light = HUB_THEME.get() === 'light'; tb.textContent = light ? '🌙' : '☀️'; tb.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'); tb.title = tb.getAttribute('aria-label'); };
      tb.onclick = HUB_THEME.toggle; label();
      document.addEventListener('hub:theme', label);
      bar.append(tb);
    }
    document.body.prepend(bar);
    HUB.backHelpers(back.href);
    return card;
  };

  /**
   * Easier way back to the card select (added by cardShell on every card page):
   *   • a round ⌂ button in the bottom-RIGHT corner – easy to reach with the thumb
   *   • on phones: swipe from the left edge to the right (like the iPhone back gesture,
   *     which the Home Screen app doesn't have)
   * Both go to index.html#cards. Hidden while a full-screen view (e.g. the Library reader) is open.
   */
  HUB.backHelpers = href => {
    const fab = HUB.el('a', 'hub-home', '⌂');
    fab.href = href; fab.title = 'Cardex Studio'; fab.setAttribute('aria-label', 'Back to Cardex Studio');
    document.body.append(fab);
    let x0 = null, y0 = 0;
    document.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX <= 22 ? t.clientX : null; y0 = t.clientY; }, { passive: true });
    document.addEventListener('touchend', e => {
      if (x0 === null) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0); x0 = null;
      if (dx > 90 && dy < 60 && !document.querySelector('dialog[open]')) location.href = href;
    }, { passive: true });
  };

  /**
   * App mode (iPhone "Add to Home Screen" / installable app): register the service worker
   * (public/sw.js) so the site opens offline. Only on https or this PC (browsers require it).
   */
  HUB.isApp = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(HUB.root() + 'sw.js').catch(() => { /* app mode unavailable – the site still works */ });
    });
  }
  if (HUB.isApp()) document.documentElement.classList.add('app-mode');

  /**
   * The companion (Mochi, cards/companion/) in the bottom-left corner of every page.
   * Added after the page has loaded; the widget itself reads its settings (hub:pet) and
   * stays away if you turned it off. A page can opt out with <html data-nopet>.
   */
  window.addEventListener('load', () => {
    if (document.documentElement.hasAttribute('data-nopet')) return;
    const s = document.createElement('script');
    s.src = HUB.root() + 'cards/companion/pet-widget.js';
    document.body.append(s);
  });
})(window.HUB);
