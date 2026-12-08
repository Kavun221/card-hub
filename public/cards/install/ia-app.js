/*
 * ============================================================================
 *  ia-app.js – 📲 Install check
 * ============================================================================
 *  Can Cardex be installed as an app on THIS device – and how would a store listing look?
 *   • status: already running as an app? which platform/browser? 📲 Install now when the browser
 *     offers it (the 'beforeinstallprompt' event – Chrome/Edge/Android), otherwise the steps for
 *     this platform (iPhone/iPad: Share → Add to Home Screen)
 *   • checks: HTTPS, manifest fields, every icon really loads at the size it claims, maskable icon,
 *     screenshots (narrow + wide), shortcuts, apple-touch-icon, service worker in control, the main
 *     page available offline (in the cache)
 *   • previews: the Home Screen icon (normal + maskable circle) and a store-style listing built from
 *     the manifest (name, description, categories, screenshots)
 *   • next step for the app stores: PWABuilder (Google Play via Trusted Web Activity, Microsoft Store,
 *     App Store wrapper) – what each needs.
 *  Reads only Cardex's own files. Nothing is sent anywhere.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('install');
  const root = $('#iax'), R = HUB.root();
  let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; draw(); });
  addEventListener('appinstalled', () => { prompt = null; HUB.toast('📲 Cardex is installed'); draw(); });
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const ua = navigator.userAgent;
  const platform = () => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'desktop';
  const browser = () => /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'this browser';
  let checks = null, man = null;

  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => res(null); i.src = src; });
  async function run() {
    const C = [], add = (ok, title, detail, fix) => C.push({ ok, title, detail: detail || '', fix: fix || '' });
    add(location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname), 'Served over HTTPS', location.origin, 'Apps can only be installed from https:// addresses.');
    try { man = await (await fetch(R + 'manifest.webmanifest', { cache: 'no-store' })).json(); } catch { man = null; }
    if (!man) { add(false, 'Web app manifest', 'manifest.webmanifest could not be read', 'Add a manifest and link it from every page.'); checks = C; return; }
    add(!!(man.name && man.short_name), 'Name and short name', `${man.name} / ${man.short_name}`);
    add((man.short_name || '').length <= 12, 'Short name fits under the icon (≤ 12 characters)', man.short_name);
    add(!!man.description && man.description.length >= 40, 'Description for install dialogs and stores', man.description || '', 'Write one or two sentences.');
    add(!!man.id, 'App id (keeps the same app when the start page changes)', man.id || '', 'Add "id": "./".');
    add(['standalone', 'fullscreen', 'minimal-ui'].includes(man.display), 'Opens without the browser bar', 'display: ' + man.display);
    add(!!(man.start_url && man.scope), 'Start page and scope', `${man.start_url} · ${man.scope}`);
    add(!!(man.theme_color && man.background_color), 'Colours for the splash screen', `${man.background_color} / ${man.theme_color}`);
    for (const ic of man.icons || []) {
      const got = await loadImg(new URL(ic.src, new URL(R + 'manifest.webmanifest', location.href)).href), want = String(ic.sizes || '').split('x').map(Number);
      add(!!got && got.w === want[0] && got.h === want[1], `Icon ${ic.sizes}${ic.purpose ? ' (' + ic.purpose + ')' : ''} loads at its size`, got ? `${got.w}×${got.h}` : 'does not load', 'Fix the file or the "sizes" value.');
    }
    const sizes = (man.icons || []).map(i => i.sizes);
    add(sizes.includes('192x192') && sizes.includes('512x512'), 'Icons 192 and 512 px (required)', sizes.join(', '));
    add((man.icons || []).some(i => /maskable/.test(i.purpose || '')), 'Maskable icon (Android shapes)', '', 'Add an icon with "purpose": "maskable" and a safe zone around the logo.');
    const sh = man.screenshots || [];
    add(sh.some(s => s.form_factor === 'narrow') && sh.some(s => s.form_factor === 'wide'), 'Screenshots for phones and computers (richer install dialog)', sh.map(s => `${s.form_factor} ${s.sizes}`).join(', '), 'Add narrow and wide screenshots.');
    add((man.shortcuts || []).length > 0, 'Shortcuts (long-press the app icon)', (man.shortcuts || []).map(s => s.name).join(', '));
    let html = ''; try { html = await (await fetch(R + 'index.html', { cache: 'no-store' })).text(); } catch { /* offline */ }
    add(/rel="apple-touch-icon"/.test(html), 'iPhone/iPad Home Screen icon (apple-touch-icon)', '', 'Add <link rel="apple-touch-icon" href="…180px png">.');
    const sw = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration(R || './') : null;
    add(!!(sw && sw.active), 'Service worker installed', sw && sw.active ? sw.active.scriptURL.split('/').pop() : 'not active (normal on the first visit)');
    let off = null; try { off = 'caches' in window && await caches.match(new URL(R + 'index.html', location.href).href, { ignoreSearch: true }); } catch { off = null; }
    add(!!off, 'Main page works offline (in the cache)', '', 'Open the main page once online, then check again.');
    checks = C;
  }

  function draw() {
    root.textContent = '';
    const app = HUB.isApp(), pf = platform(), br = browser();
    const hero = el('section', 'ia-hero');
    hero.append(el('h2', '', app ? '✅ Cardex is running as an app' : '📲 Install Cardex as an app'), el('p', 'muted', `${{ ios: 'iPhone / iPad', android: 'Android', desktop: 'Computer' }[pf]} · ${br}`));
    if (!app) {
      if (prompt) hero.append(btn('📲 Install now', 'primary', async () => { prompt.prompt(); const r = await prompt.userChoice; prompt = null; HUB.toast(r.outcome === 'accepted' ? 'Installing…' : 'Not installed'); draw(); }));
      const how = el('ol', 'ia-how');
      const steps = pf === 'ios' ? (br === 'Safari' || /CriOS|FxiOS|EdgiOS/.test(ua) ? ['Tap the Share button (□↑) in the toolbar.', 'Scroll and tap “Add to Home Screen”.', 'Tap “Add”. Cardex opens full screen from the Home Screen.'] : ['Open this page in Safari.', 'Tap Share → Add to Home Screen.'])
        : pf === 'android' ? ['Tap ⋮ in the browser.', 'Tap “Install app” (or “Add to Home screen”).', 'Confirm. Cardex appears with your other apps.']
          : br === 'Firefox' ? ['Firefox on computers cannot install web apps – use Chrome or Edge.'] : br === 'Safari' ? ['Safari (macOS Sonoma+): File → Add to Dock.'] : ['Click the install icon (⊕ / 🖥) at the right of the address bar, or ⋮ → “Install Cardex”.'];
      steps.forEach(s => how.append(el('li', '', s))); if (!prompt) hero.append(how);
    }
    hero.append(btn(checks ? '↻ Check again' : '🔎 Check if it can be installed', checks ? '' : 'primary', async () => { await run(); draw(); }));
    root.append(hero);
    if (checks) {
      const ok = checks.filter(c => c.ok).length, p = el('section', 'panel');
      p.append(el('h3', '', `Install readiness: ${ok}/${checks.length}`));
      checks.forEach(c => { const r = el('div', 'ia-c ' + (c.ok ? 'ok' : 'no')); r.append(el('b', '', `${c.ok ? '✅' : '❌'} ${c.title}`)); if (c.detail) r.append(el('span', 'small muted', c.detail)); if (!c.ok && c.fix) r.append(el('span', 'small', '🔧 ' + c.fix)); p.append(r); });
      root.append(p);
    }
    if (man) preview();
    const st = el('section', 'panel'); st.append(el('h3', '', '🏪 Into the app stores (next step)'));
    const ul = el('ul', 'small');
    [['Google Play', 'PWABuilder makes an Android package (Trusted Web Activity). You add /.well-known/assetlinks.json with the key fingerprint it gives you, a Play developer account (one-time fee), the privacy policy URL and the Data safety form.'],
      ['Microsoft Store', 'PWABuilder makes the package; a free Microsoft developer account is enough for individuals.'],
      ['Apple App Store', 'Needs a wrapper app built on a Mac with Xcode and an Apple Developer account (yearly fee). Apple rejects apps that are “just a website” (guideline 4.2) – offline use, notifications and the Couple features help.']]
      .forEach(([n, t]) => { const li = el('li'); li.append(el('b', '', n + ': '), t); ul.append(li); });
    const a = el('a', 'btn', '↗ Open PWABuilder'); a.href = 'https://www.pwabuilder.com/'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    st.append(ul, a, el('p', 'small muted', 'Give PWABuilder the address of your Cardex site (your own domain after 🌐 Go-live helper is best).'));
    root.append(st);
  }

  function preview() {
    const base = new URL(R + 'manifest.webmanifest', location.href), u = s => new URL(s, base).href;
    const icon = (man.icons || []).find(i => i.sizes === '512x512' && !/maskable/.test(i.purpose || '')) || (man.icons || [])[0];
    const mask = (man.icons || []).find(i => /maskable/.test(i.purpose || ''));
    const p = el('section', 'panel'); p.append(el('h3', '', '👀 Preview'));
    const home = el('div', 'ia-home');
    [[icon, 'ia-ic', 'iPhone'], [mask || icon, 'ia-ic round', 'Android']].forEach(([ic, cls, t]) => { if (!ic) return; const d = el('div', 'ia-app'); const im = el('img', cls); im.src = u(ic.src); im.alt = ''; d.append(im, el('span', '', man.short_name), el('small', 'muted', t)); home.append(d); });
    p.append(el('p', 'small muted', 'On the Home Screen'), home);
    const l = el('div', 'ia-store');
    const top = el('div', 'ia-top'); const im = el('img', 'ia-ic'); if (icon) im.src = u(icon.src); im.alt = '';
    const t = el('div'); t.append(el('b', '', man.name), el('span', 'small muted', (man.categories || []).join(' · ') || 'App'), el('span', 'small', 'by Kavun221'));
    top.append(im, t); l.append(top, el('p', 'small', man.description || ''));
    const shots = el('div', 'ia-shots'); (man.screenshots || []).forEach(s => { const i = el('img', 'ia-shot ' + (s.form_factor || '')); i.src = u(s.src); i.alt = s.label || ''; i.loading = 'lazy'; shots.append(i); }); l.append(shots);
    p.append(el('p', 'small muted', 'As a store listing'), l); root.append(p);
  }
  draw();
})();
