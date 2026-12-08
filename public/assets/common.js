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
    // ◀ back to the page you came from (another extension, or the main page in the view you left);
    // opened directly (link, Home Screen) → the main page
    const prev = HUB.el('button', 'hub-prev', '‹'); prev.type = 'button'; prev.title = 'Back'; prev.setAttribute('aria-label', 'Back to the previous page');
    prev.onclick = () => HUB.goBack();
    bar.append(prev);
    const back = HUB.el('a', 'hub-back');
    back.href = HUB.root() + 'index.html#cards';
    back.title = 'Cardex Studio – the main page, in the view you used last';
    const logo = HUB.el('img', 'hub-logo'); logo.src = HUB.root() + 'assets/logo.svg'; logo.alt = ''; logo.width = 28; logo.height = 28;
    back.append(logo, HUB.el('span', 'hub-back-text', 'Cardex'));
    const crumbs = HUB.el('span', 'hub-bar-title');
    const world = HUB.WORLDS && HUB.worldOf ? HUB.WORLDS.find(w => w.id === HUB.worldOf(card)) : null;
    if (world) {
      const wl = HUB.el('a', 'hub-crumb-world', `${world.icon} ${world.title}`);
      wl.href = HUB.root() + 'index.html#world=' + encodeURIComponent(world.id); wl.title = `All extensions in ${world.title}`;
      crumbs.append(HUB.el('span', 'hub-crumb-sep', '›'), wl);
      bar.style.setProperty('--w1', world.c1); bar.style.setProperty('--w2', world.c2);
    }
    crumbs.append(HUB.el('span', 'hub-crumb-sep', '›'), HUB.el('b', 'hub-crumb-card', `${card.icon || ''} ${card.name}`.trim()));
    bar.append(back, crumbs);
    // ⚙️ settings (next to the light / dark switch; not on the settings page itself)
    if (id !== 'settings') {
      const sb = HUB.el('a', 'hub-theme hub-set', '⚙️'); sb.href = HUB.root() + 'cards/settings/'; sb.title = 'Settings & site monitor'; sb.setAttribute('aria-label', 'Settings');
      bar.append(sb);
    }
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
  /*
   * ◀ back: to the previous Cardex page in THIS tab, otherwise the main page. Pages send no referrer
   * (privacy), so every page adds itself to a short trail in sessionStorage (hub:trail, max 20).
   * history.back() is used when the previous page is the one just before in the browser history,
   * so the main page comes back exactly as it was; otherwise we open the previous address.
   */
  const here = () => location.pathname + location.search;
  try {
    const tr = JSON.parse(sessionStorage.getItem('hub:trail') || '[]');
    if (tr[tr.length - 1] !== here()) { tr.push(here()); sessionStorage.setItem('hub:trail', JSON.stringify(tr.slice(-20))); }
  } catch { /* storage off */ }
  HUB.goBack = () => {
    let tr = []; try { tr = JSON.parse(sessionStorage.getItem('hub:trail') || '[]'); } catch { tr = []; }
    while (tr.length && tr[tr.length - 1] === here()) tr.pop();
    const prev = tr.pop();
    try { sessionStorage.setItem('hub:trail', JSON.stringify(tr)); } catch { /* ignore */ }
    if (!prev) { location.href = HUB.root() + 'index.html#cards'; return; }
    if (history.length > 1) { const before = location.href; history.back(); setTimeout(() => { if (location.href === before) location.href = prev + (/index\.html$|\/$/.test(prev) ? '#cards' : ''); }, 400); }
    else location.href = prev + (/index\.html$|\/$/.test(prev) ? '#cards' : '');
  };

  HUB.backHelpers = href => {
    const fab = HUB.el('a', 'hub-home', '⌂');
    fab.href = href; fab.title = 'Cardex Studio'; fab.setAttribute('aria-label', 'Back to Cardex Studio');
    document.body.append(fab);
    let x0 = null, y0 = 0;
    document.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX <= 22 ? t.clientX : null; y0 = t.clientY; }, { passive: true });
    document.addEventListener('touchend', e => {
      if (x0 === null) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0); x0 = null;
      if (dx > 90 && dy < 60 && !document.querySelector('dialog[open]')) HUB.goBack();   // swipe = ◀ back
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
      // 🆕 a new Cardex version took over: this page still runs the old files → reload once
      // (the main page reloads by itself; an extension asks first, so nothing you typed is lost)
      const hadOld = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadOld || HUB._reloading) return;
        const main = !/\/cards\//.test(location.pathname), typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
        if (main && !typing) { HUB._reloading = true; location.reload(); return; }
        const bar = HUB.el('button', 'hub-update', '🆕 Cardex was updated – tap to reload'); bar.type = 'button';
        bar.onclick = () => { HUB._reloading = true; location.reload(); }; document.body.append(bar);
      });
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

  /*
   * 🔐 Key vault lock (the vault extension sets it up; these few lines run on EVERY page).
   *   hub:vaultLock   { v, pub, salt, iv, priv, iter, autoMin }  – public key + passphrase-encrypted private key
   *   hub:vaultSealed [ { epk, iv, ct, at, keys } ]              – locked keys (ECDH P-256 + AES-GCM)
   * Locking needs only the PUBLIC key, so Cardex can lock by itself after a quiet time (autoMin);
   * unlocking needs the passphrase (cards/vault/vt-lock.js). The plain keys are removed only after the
   * encrypted copy is saved, so nothing is lost if the page closes half-way.
   */
  const SEALABLE = ['hub:syncToken', 'hub:rmHelper', 'hub:couple', 'hub:pcKey', 'hub:mvKeys', 'hub:libHelper', 'hub:ghTrafficToken', 'hub:statsKey'];
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  HUB.vault = {
    SEALABLE,
    lock: () => HUB.store.get('vaultLock', null),
    sealed: () => HUB.store.get('vaultSealed', []) || [],
    present: () => SEALABLE.filter(k => { try { const v = localStorage.getItem(k); return v && v !== '""' && v !== 'null' && v !== '{}'; } catch { return false; } }),
    /** encrypt the keys present now with the public key, then remove the plain copies */
    async seal() {
      const L = HUB.vault.lock(), keys = HUB.vault.present();
      if (!L || !keys.length || !(window.crypto && crypto.subtle)) return 0;
      const data = {}; keys.forEach(k => { data[k] = localStorage.getItem(k); });
      const pub = await crypto.subtle.importKey('raw', unb64(L.pub), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
      const aes = await crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(data)));
      const box = { epk: b64(await crypto.subtle.exportKey('raw', eph.publicKey)), iv: b64(iv), ct: b64(ct), at: Date.now(), keys };
      HUB.store.set('vaultSealed', HUB.vault.sealed().concat(box));
      if (JSON.stringify(HUB.vault.sealed().slice(-1)[0]) !== JSON.stringify(box)) return 0;   // not saved → keep the keys
      keys.forEach(k => { if (localStorage.getItem(k) === data[k]) localStorage.removeItem(k); });
      return keys.length;
    },
    /** auto-lock: called on every page load – locks when Cardex was not used for autoMin minutes */
    async auto() {
      const L = HUB.vault.lock(); if (!L) return;
      const last = HUB.store.get('vaultActive', 0), now = Date.now();
      if (L.autoMin > 0 && last && now - last > L.autoMin * 60000 && HUB.vault.present().length) { try { await HUB.vault.seal(); } catch { /* keep going */ } }
      HUB.store.set('vaultActive', now);
    }
  };
  try { HUB.vault.auto(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && HUB.vault.lock()) HUB.store.set('vaultActive', Date.now()); }); } catch { /* storage blocked */ }

  /*
   * 📡 Site monitor collector (8.7) – runs on every page, keeps everything on THIS device only:
   *   hub:perfLog  last 300 page loads: { t, p: page, ttfb, dcl, load, lcp, cls, kb }   (ms / KB)
   *   hub:errLog   last 80 script errors: { t, p, m: message, s: file:line }
   * Read by 📡 Site monitor. Messages are cut to 200 characters and anything that looks like a key is masked.
   */
  const pageName = () => { const m = /\/cards\/([^/]+)\//.exec(location.pathname); return m ? m[1] : 'main'; };
  const scrub = t => String(t || '').replace(/(github_pat_|ghp_|sk_|xox.-)[A-Za-z0-9_-]+/g, '$1•••').replace(/[A-Za-z0-9_-]{32,}/g, '•••').slice(0, 200);
  const pushLog = (k, item, max) => { try { const a = JSON.parse(localStorage.getItem('hub:' + k) || '[]'); a.push(item); localStorage.setItem('hub:' + k, JSON.stringify(a.slice(-max))); } catch { /* storage full/blocked */ } };
  addEventListener('error', e => { if (e && e.message) pushLog('errLog', { t: Date.now(), p: pageName(), m: scrub(e.message), s: scrub(String(e.filename || '').split('/').slice(-2).join('/') + ':' + (e.lineno || 0)) }, 80); });
  addEventListener('unhandledrejection', e => { const r = e && e.reason; pushLog('errLog', { t: Date.now(), p: pageName(), m: scrub('Promise: ' + (r && r.message || r)), s: '' }, 80); });
  try {
    let lcp = 0, cls = 0, sent = false;
    if (window.PerformanceObserver) {
      try { new PerformanceObserver(l => { l.getEntries().forEach(x => { lcp = Math.round(x.startTime); }); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch { /* not supported */ }
      try { new PerformanceObserver(l => { l.getEntries().forEach(x => { if (!x.hadRecentInput) cls += x.value; }); }).observe({ type: 'layout-shift', buffered: true }); } catch { /* not supported */ }
    }
    const save = () => {
      if (sent) return; const n = performance.getEntriesByType('navigation')[0]; if (!n) return; sent = true;
      const kb = Math.round(performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), n.transferSize || 0) / 1024);
      pushLog('perfLog', { t: Date.now(), p: pageName(), ttfb: Math.round(n.responseStart), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd || performance.now()), lcp, cls: Math.round(cls * 1000) / 1000, kb }, 300);
    };
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
    addEventListener('pagehide', save);
  } catch { /* old browser */ }

  /*
   * 🌍 visitor statistics beacon (8.7) – one tiny message per page view to /api/visits on the SAME
   * address (functions/api/visits.js, only when Cardex runs on Cloudflare Pages). No cookie, no IP is
   * stored there; GitHub Pages, local files and this PC's server are skipped, and so is anyone who
   * sends Do Not Track / Global Privacy Control. Numbers are only visible in ⚙️ Settings → Traffic.
   */
  try {
    const off = location.protocol !== 'https:' || /\.github\.io$/i.test(location.hostname) || navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
    if (!off && navigator.sendBeacon) {
      const m = /\/cards\/([^/]+)\//.exec(location.pathname);
      navigator.sendBeacon(HUB.root() + 'api/visits', new Blob([JSON.stringify({ p: m ? m[1] : 'main', app: HUB.isApp() })], { type: 'application/json' }));
    }
  } catch { /* never let statistics break a page */ }
})(window.HUB);
