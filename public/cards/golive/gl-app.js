/*
 * ============================================================================
 *  gl-app.js – 🌐 Go-live helper
 * ============================================================================
 *  Moving Cardex from GitHub Pages to your own domain, step by step, with the security headers
 *  GitHub Pages cannot send:
 *   🔎 Check this site – reads the HTTP headers of Cardex's own main page (same-origin fetch) and
 *      looks for HSTS, clickjacking protection, nosniff, Referrer-Policy, Permissions-Policy, and
 *      /.well-known/security.txt. Result kept in hub:goliveLast (🛡 Security check uses it).
 *   📋 Steps – Cloudflare Pages + own domain, ticked off by you (synced: golive/steps.json).
 *   📄 The two files – public/_headers and public/.well-known/security.txt are already in the
 *      repo; here you can see them and make a fresh security.txt with a new expiry date.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('golive');
  const store = HUB.records('golive', 'golive/steps.json');
  const root = $('#glx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  let res = HUB.store.get('goliveLast', null), quiet = false;
  store.onChange(() => { if (!quiet) draw(); });

  const HEADERS = [
    ['strict-transport-security', 'HSTS – browsers always use HTTPS', h => /max-age=\d{7,}/.test(h)],
    ['content-security-policy', 'frame-ancestors – other sites can’t frame Cardex', h => /frame-ancestors/.test(h)],
    ['x-frame-options', 'X-Frame-Options – older browsers, same protection', h => /deny|sameorigin/i.test(h)],
    ['x-content-type-options', 'nosniff – files are only run as their real type', h => /nosniff/i.test(h)],
    ['referrer-policy', 'Referrer-Policy – full addresses aren’t sent to other sites', h => !!h],
    ['permissions-policy', 'Permissions-Policy – camera/location off for everyone', h => !!h]
  ];
  const STEPS = [
    ['Domain', 'Buy a domain (e.g. Cloudflare Registrar, domene.no, Namecheap) – turn on auto-renew and 2-step login.'],
    ['Cloudflare Pages', 'dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git → pick Kavun221/card-hub.'],
    ['Build settings', 'Framework: None · Build command: (empty) · Build output directory: public → Save and Deploy.'],
    ['Check the copy', 'Open the *.pages.dev address and run 🌐 Check this site – all six headers should be ✅ (from public/_headers).'],
    ['Custom domain', 'Pages project → Custom domains → add your domain (Cloudflare adds DNS and the HTTPS certificate).'],
    ['Helpers', 'Add the new address to ALLOWED_ORIGINS of the Couple, Reminder and Library helpers (Worker → Settings → Variables), then redeploy them.'],
    ['Visitor statistics', 'Workers & Pages → D1 → Create database “cardex-visits”. In the Pages project: Settings → Bindings → D1 → variable VISITS; Settings → Variables → secret STATS_KEY (make it in ⚙️ Settings → Traffic). Redeploy.'],
    ['Sync & keys', 'Open Cardex on the new address once per device: browser storage is per address, so set up ☁ GitHub Sync (and keys) again – or use 💾 Backup.'],
    ['Old address', 'Keep GitHub Pages for a while, then add a note pointing to the new address (or turn Pages off in the repo settings).'],
    ['security.txt', 'Renew .well-known/security.txt before it expires (make a new one below), and run 🛡 Security check.'],
    ['HSTS preload (later)', 'After a month without problems: hstspreload.org – only if every subdomain is HTTPS.']
  ];

  async function check() {
    const out = { at: Date.now(), origin: location.origin, host: location.hostname, headers: {}, securityTxt: null };
    try {
      const r = await fetch(HUB.root() + 'index.html?golive=' + Date.now(), { cache: 'no-store' });
      HEADERS.forEach(([h]) => { out.headers[h] = r.headers.get(h) || ''; });
    } catch { out.error = 'Could not read the headers'; }
    try { const t = await fetch(HUB.root() + '.well-known/security.txt', { cache: 'no-store' }); const s = t.ok ? await t.text() : ''; const exp = (/^Expires:\s*(.+)$/m.exec(s) || [])[1]; out.securityTxt = s ? { contact: /^Contact:/m.test(s), expires: exp || '' } : null; } catch { out.securityTxt = null; }
    res = out; HUB.store.set('goliveLast', out); draw();
  }

  function securityTxt() {
    const exp = new Date(Date.now() + 365 * 86400000); exp.setUTCHours(0, 0, 0, 0);
    const site = location.origin + location.pathname.replace(/cards\/golive\/.*$/, '');
    return `# Security contact for Cardex (RFC 9116)\nContact: https://github.com/Kavun221/card-hub/security/advisories/new\nExpires: ${exp.toISOString()}\nPreferred-Languages: en, no\nPolicy: ${site}cards/privacy/\n`;
  }

  function draw() {
    root.textContent = '';
    const host = location.hostname, gh = /\.github\.io$/.test(host);
    const hero = el('section', 'gl-hero');
    hero.append(el('h2', '', '🌐 Go live on your own domain'), el('p', 'muted', gh ? 'Cardex runs on GitHub Pages now. That is safe (HTTPS) but cannot send security headers. Cloudflare Pages (free) can – with the _headers file that is already in the repo.' : `Cardex runs on ${host}. Check that the security headers arrive.`));
    hero.append(btn(res ? '↻ Check this site again' : '🔎 Check this site', 'primary', check)); root.append(hero);
    if (res) {
      const p = el('section', 'panel'); p.append(el('h3', '', `Headers on ${res.host}`), el('p', 'small muted', new Date(res.at).toLocaleString()));
      if (res.error) p.append(el('p', '', '⚠ ' + res.error));
      HEADERS.forEach(([h, what, ok]) => { const v = (res.headers || {})[h] || '', good = ok(v); const r = el('div', 'gl-h ' + (good ? 'ok' : 'no')); r.append(el('b', '', `${good ? '✅' : '❌'} ${what}`), el('code', '', v ? `${h}: ${v}` : `${h} – not sent`)); p.append(r); });
      const st = res.securityTxt, expOk = st && st.expires && new Date(st.expires) > new Date();
      const r = el('div', 'gl-h ' + (st && st.contact && expOk ? 'ok' : 'no')); r.append(el('b', '', `${st && st.contact && expOk ? '✅' : '❌'} security.txt – where to report a security problem`), el('code', '', st ? `Expires ${st.expires || '?'}${expOk ? '' : ' – expired, make a new one below'}` : 'not found at /.well-known/security.txt')); p.append(r);
      if (/\.github\.io$/.test(res.host)) p.append(el('p', 'small muted', 'On GitHub Pages the ❌ headers are expected – they arrive once Cardex runs on Cloudflare Pages.'));
      root.append(p);
    }
    const done = (store.get('steps') || {}).done || {};
    const s = el('section', 'panel'); s.append(el('h3', '', `📋 Steps (${Object.values(done).filter(Boolean).length}/${STEPS.length})`));
    STEPS.forEach(([t, d], i) => { const l = el('label', 'gl-step'); const c = el('input'); c.type = 'checkbox'; c.checked = !!done[i]; c.onchange = () => { quiet = true; store.put({ id: 'steps', done: Object.assign({}, done, { [i]: c.checked }) }); quiet = false; draw(); }; const tx = el('span'); tx.append(el('b', '', `${i + 1}. ${t}`), el('span', 'small', d)); l.append(c, tx); s.append(l); });
    root.append(s);
    const f = el('section', 'panel'); f.append(el('h3', '', '📄 The two files (already in the repo)'));
    const d1 = el('details'); d1.append(el('summary', '', 'public/_headers – what each header does'), el('p', 'small', 'HSTS: always HTTPS for a year · CSP frame-ancestors + X-Frame-Options: only Cardex may frame its own pages (the Library reader does) · nosniff · Referrer-Policy · Permissions-Policy: no camera, location, payment, USB; microphone only for Cardex (speaking practice) · COOP: other windows cannot reach into Cardex · sw.js never cached by the server.')); f.append(d1);
    const d2 = el('details'); const pre = el('pre', 'gl-pre', securityTxt());
    d2.append(el('summary', '', 'A fresh .well-known/security.txt (expires in one year)'), pre, btn('Copy', '', async () => { try { await navigator.clipboard.writeText(pre.textContent); HUB.toast('Copied – paste it into public/.well-known/security.txt'); } catch { HUB.toast('Select the text and copy it'); } }));
    f.append(d2); root.append(f);
  }
  draw();
})();
