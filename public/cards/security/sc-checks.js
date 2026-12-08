/*
 * sc-checks.js – the automatic checks of 🛡 Security check. Everything runs in this browser and
 * only reads Cardex's OWN files (same-origin fetch) and this device's storage – nothing is sent away.
 *   SC.run(progress) → { version, at, findings: [{ id, area, level: 'pass'|'info'|'warn'|'fail', title, detail, fix }], processors, files }
 * Areas: Code · Content Security Policy · Secrets · Privacy & GDPR · App & go-live · Accessibility · This device
 */
window.SC = window.SC || {};
(function (SC) {
  'use strict';
  const ROOT = HUB.root();
  const get = async p => { try { const r = await fetch(ROOT + p, { cache: 'no-store' }); return r.ok ? await r.text() : null; } catch { return null; } };
  // patterns that look like real secrets (never a placeholder like YOUR_API_KEY)
  const SECRET = [
    [/github_pat_[A-Za-z0-9_]{30,}/, 'GitHub fine-grained token'], [/gh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
    [/AKIA[0-9A-Z]{16}/, 'AWS access key'], [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'private key'],
    [/xox[baprs]-[A-Za-z0-9-]{20,}/, 'Slack token'], [/sk_live_[A-Za-z0-9]{20,}/, 'Stripe live key'], [/AIza[0-9A-Za-z_-]{35}/, 'Google API key']
  ];

  SC.run = async progress => {
    const F = [], add = (area, level, title, detail, fix) => F.push({ id: area + ':' + title, area, level, title, detail: detail || '', fix: fix || '' });
    const say = t => progress && progress(t);
    // ---------- the file list: from the service worker (every file the app keeps offline) + every page ----------
    say('Reading the file list…');
    const sw = await get('sw.js') || '';
    const version = (/VERSION = '([^']+)'/.exec(sw) || [])[1] || 'unknown';
    const core = [...new Set(((/const CORE = \[([\s\S]*?)\];/.exec(sw) || [])[1] || '').match(/'([^']+)'/g) || [])].map(s => s.slice(1, -1)).filter(x => x !== './');
    const pages = ['index.html'].concat((window.HUB_CARDS || []).filter(c => c.path).map(c => c.path));
    const files = [...new Set(core.concat(pages))].filter(f => /\.(html|js|webmanifest|json)$/.test(f));
    const src = {};
    let n = 0;
    for (const f of files) { src[f] = await get(f); if (++n % 15 === 0) say(`Reading files… ${n}/${files.length}`); }

    // ---------- 🔒 Content Security Policy on every page ----------
    say('Checking the pages…');
    const pagesNoCsp = [], unsafeEval = [], inlineScript = [], noLang = [], noViewport = [], blankNoRel = [];
    const conn = new Set();
    pages.forEach(p => {
      const h = (src[p] || '').replace(/<!--[\s\S]*?-->/g, ''); if (!h) return;   // comments don't count
      const csp = (/http-equiv="Content-Security-Policy" content="([^"]+)"/i.exec(h) || [])[1];
      if (!csp) pagesNoCsp.push(p);
      else {
        if (/unsafe-eval/.test(csp)) unsafeEval.push(p);
        if (/script-src[^;]*'unsafe-inline'/.test(csp)) inlineScript.push(p);
        ((/connect-src ([^;]+)/.exec(csp) || [])[1] || '').split(/\s+/).filter(x => /^https?:|^wss:/.test(x)).forEach(x => conn.add(x));
      }
      if (/<script>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(h) && !/<script>\s*<\/script>/.test(h)) inlineScript.push(p + ' (inline <script>)');
      if (!/<html[^>]+lang=/i.test(h)) noLang.push(p);
      if (!/name="viewport"/i.test(h)) noViewport.push(p);
      if ((h.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || []).some(tag => !/rel="[^"]*noopener/i.test(tag))) blankNoRel.push(p);
    });
    const csp = 'Content Security Policy';
    pagesNoCsp.length ? add(csp, 'fail', `${pagesNoCsp.length} page(s) without a Content Security Policy`, pagesNoCsp.join(', '), 'Add the CSP <meta> tag from cards/_template/index.html.') : add(csp, 'pass', `All ${pages.length} pages have a Content Security Policy`, 'Scripts can only come from Cardex itself.');
    unsafeEval.length ? add(csp, 'fail', "'unsafe-eval' is allowed", unsafeEval.join(', '), "Remove 'unsafe-eval' from script-src.") : add(csp, 'pass', "No page allows 'unsafe-eval'");
    inlineScript.length ? add(csp, 'warn', 'Inline scripts allowed or used', inlineScript.join(', '), 'Move inline code to a .js file and keep script-src \'self\'.') : add(csp, 'pass', 'No inline scripts – script-src stays \'self\'');
    let hd = null; try { const r = await fetch(ROOT + 'index.html?sc=' + Date.now(), { cache: 'no-store' }); hd = n => r.headers.get(n) || ''; } catch { hd = null; }
    const frame = hd && (/frame-ancestors/.test(hd('content-security-policy')) || /deny|sameorigin/i.test(hd('x-frame-options'))), hsts = hd && /max-age=\d{7,}/.test(hd('strict-transport-security'));
    frame && hsts ? add(csp, 'pass', 'Security headers are sent (HSTS, frame protection)', 'From public/_headers on this host.')
      : add(csp, 'warn', 'Clickjacking protection and HSTS need server headers', 'Not sent on this host. GitHub Pages cannot send HTTP headers, and frame-ancestors / X-Frame-Options do not work in a <meta> tag – another site could show Cardex inside a frame.', 'Go live on Cloudflare Pages with the public/_headers file – step by step in 🌐 Go-live helper.');
    const stx = await get('.well-known/security.txt'), exp = stx && (/^Expires:\s*(.+)$/m.exec(stx) || [])[1];
    stx && /^Contact:/m.test(stx) && exp && new Date(exp) > new Date() ? add('App & go-live', 'pass', 'security.txt tells people where to report security problems', 'Expires ' + exp.slice(0, 10))
      : add('App & go-live', 'warn', stx ? 'security.txt is expired or incomplete' : 'No /.well-known/security.txt', '', 'Make a new one in 🌐 Go-live helper.');

    // ---------- 🔑 secrets in the published code ----------
    say('Looking for secrets in the code…');
    const leaks = [];
    Object.entries(src).forEach(([f, t]) => { if (!t) return; SECRET.forEach(([re, what]) => { if (re.test(t)) leaks.push(`${f}: ${what}`); }); });
    leaks.length ? add('Secrets', 'fail', `${leaks.length} possible secret(s) in published files`, leaks.join('; '), 'Remove the secret from the code, revoke it at the provider and make a new one (keep keys on the device or in Cloudflare secrets).')
      : add('Secrets', 'pass', `No tokens or private keys in ${Object.keys(src).length} published files`, 'GitHub tokens, AWS/Google/Stripe/Slack keys and private keys were searched for.');
    const sri = [];
    Object.entries(src).forEach(([f, t]) => { if (!t || !/\.html$/.test(f)) return; (t.match(/<script src="[^"]*vendor\/[^"]+"[^>]*>/g) || []).forEach(tag => { if (!/integrity=/.test(tag)) sri.push(f + ': ' + tag.slice(13, 60)); }); (t.match(/<script src="https?:\/\/[^"]+"/g) || []).forEach(tag => sri.push(f + ': external ' + tag)); });
    sri.length ? add('Code', 'warn', 'Libraries without integrity check (SRI)', sri.join('; '), 'Add integrity="sha384-…" to third-party scripts, or host them yourself.') : add('Code', 'pass', 'Third-party libraries are self-hosted with integrity checks (SRI)');
    const html = [];
    Object.entries(src).forEach(([f, t]) => { if (!t || !/\.js$/.test(f)) return; const m = t.match(/\.innerHTML\s*=\s*`[^`]*\$\{/g); if (m) html.push(`${f} (${m.length})`); });
    html.length ? add('Code', 'info', `innerHTML with inserted values in ${html.length} file(s)`, html.join(', '), 'Make sure every inserted value is escaped (HUB.esc) or use textContent – Cardex mostly uses textContent.') : add('Code', 'pass', 'No innerHTML with inserted values');
    blankNoRel.length ? add('Code', 'warn', 'Links opening a new tab without rel="noopener"', blankNoRel.join(', '), 'Add rel="noopener noreferrer".') : add('Code', 'pass', 'New-tab links use rel="noopener"');
    location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? add('App & go-live', 'pass', 'Served over HTTPS', location.origin) : add('App & go-live', 'fail', 'Not served over HTTPS', location.origin, 'Always publish with HTTPS (GitHub Pages, Cloudflare and Netlify do it for free).');

    // ---------- 📱 app readiness (PWA → store) ----------
    say('Checking the app manifest…');
    let man = null; try { man = JSON.parse(src['manifest.webmanifest'] || await get('manifest.webmanifest') || 'null'); } catch { man = null; }
    if (!man) add('App & go-live', 'fail', 'No web app manifest', '', 'Add manifest.webmanifest.');
    else {
      const sizes = (man.icons || []).map(i => i.sizes), miss = ['name', 'short_name', 'start_url', 'display', 'theme_color', 'background_color'].filter(k => !man[k]);
      miss.length ? add('App & go-live', 'warn', 'Manifest is missing fields', miss.join(', ')) : add('App & go-live', 'pass', 'Manifest has name, start URL, display mode and colours');
      sizes.includes('192x192') && sizes.includes('512x512') ? add('App & go-live', 'pass', 'App icons 192 and 512 px') : add('App & go-live', 'fail', 'App icons 192/512 px missing', sizes.join(', '), 'Add both icon sizes.');
      (man.icons || []).some(i => /maskable/.test(i.purpose || '')) ? add('App & go-live', 'pass', 'Maskable icon for Android') : add('App & go-live', 'warn', 'No maskable icon', 'Android may show the icon with a white frame.', 'Add an icon with "purpose": "maskable".');
    }
    'serviceWorker' in navigator && navigator.serviceWorker.controller ? add('App & go-live', 'pass', 'Works offline (service worker active)', 'Version ' + version) : add('App & go-live', 'info', 'Service worker not active on this page load', 'Normal on the first visit or on localhost.');
    const privacy = (window.HUB_CARDS || []).some(c => /privacy/i.test(c.id)) || !!(await get('privacy.html'));
    privacy ? add('Privacy & GDPR', 'pass', 'Privacy policy page exists') : add('Privacy & GDPR', 'fail', 'No privacy policy page', 'Needed before going live for other people (GDPR art. 13) and required by the Apple App Store and Google Play.', 'Add a privacy policy (what is stored, where, which services – see the processor list – and how to delete it) and link it in the footer.');
    const coupleJs = await get('assets/couple.js') || '';
    /C\.forget\s*=/.test(coupleJs) ? add('Privacy & GDPR', 'pass', 'Couple partners can leave and delete their own data', '🚪 Leave and delete my data (GDPR art. 17, App Store 5.1.1). The helper must run the 8.6 version or newer.')
      : add('Privacy & GDPR', 'warn', 'Partners in the Couple space cannot delete their own data in the app', 'App stores require in-app account deletion when an app lets people create an account.', 'Add “Leave and delete my data” for the partner.');
    add('Privacy & GDPR', 'pass', 'No tracking cookies', 'Cardex uses browser storage only for your own data and settings (strictly necessary – no consent banner needed). Visitor statistics (Cloudflare Pages only) store no IP address and no cookie, and respect Do Not Track / Global Privacy Control.');
    const procs = ((window.PRIVACY && PRIVACY.PROCESSORS) || []).map(p => [p.name, p.what, `only when ${p.when}; ${p.where}`]);   // the same list as 🔐 Privacy policy
    add('Privacy & GDPR', 'info', `${conn.size} outside services can be contacted`, [...conn].join(' '), 'Every one must be listed in 🔐 Privacy policy (cards/privacy/pv-data.js) – see “Services that receive data” in the report.');
    // 📦 the library check (run in its own extension – it needs OSV.dev and npm)
    const lib = HUB.store.get('libLast', null);
    if (!lib) add('Code', 'info', 'Libraries not checked for known vulnerabilities yet', '', 'Open 📦 Library updates and press ▶ Check the libraries.');
    else {
      const age = Math.round((Date.now() - lib.at) / 86400000), when = age ? `${age} day(s) ago` : 'today';
      const changed = lib.libs.filter(l => l.files.some(f => !f.ok)), vul = lib.libs.filter(l => l.vulns && l.vulns.length), old = lib.libs.filter(l => l.latest && l.latest !== l.version);
      changed.length ? add('Code', 'fail', 'Library files differ from the official package', changed.map(l => l.name).join(', '), 'Replace them with the official npm files.') : add('Code', 'pass', 'Library files are untouched copies of the official packages', 'Checked ' + when);
      vul.length ? add('Code', 'fail', `Known vulnerabilities in ${vul.length} librar${vul.length > 1 ? 'ies' : 'y'}`, vul.map(l => `${l.name} ${l.version}: ${l.vulns.map(v => v.id + (v.fixed ? ' (fixed in ' + v.fixed + ')' : '')).join(', ')}`).join('; '), 'Update to a fixed version (see 📦 Library updates).')
        : add('Code', lib.libs.some(l => l.vulns === null) ? 'info' : 'pass', lib.libs.some(l => l.vulns === null) ? 'Vulnerability database could not be reached last time' : 'No known vulnerabilities in the libraries', 'Checked ' + when + ' (OSV.dev)');
      if (old.length) add('Code', 'info', `Newer versions available for ${old.length} librar${old.length > 1 ? 'ies' : 'y'}`, old.map(l => `${l.name} ${l.version} → ${l.latest}`).join(', '), 'Update when convenient – read the changelog first.');
      if (age > 30) add('Code', 'warn', 'The library check is more than 30 days old', '', 'Run 📦 Library updates again.');
    }

    // ---------- ♿ accessibility basics ----------
    noLang.length ? add('Accessibility', 'warn', 'Pages without a language', noLang.join(', '), 'Add lang="en" to <html>.') : add('Accessibility', 'pass', 'Every page declares its language');
    noViewport.length ? add('Accessibility', 'warn', 'Pages without a mobile viewport', noViewport.join(', ')) : add('Accessibility', 'pass', 'Every page is set up for phones (viewport)');
    add('Accessibility', 'info', 'Full accessibility test (WCAG 2.1 AA) is manual', 'Automatic checks find only part of the problems. The EU Accessibility Act (in force since June 2025) applies to e-commerce, banking, transport and similar services – a personal app is not covered, but WCAG is still the standard to follow when you publish.', 'Test with the keyboard only, a screen reader (VoiceOver / TalkBack) and 200 % zoom.');

    // ---------- 📱 this device ----------
    const secretsHere = (window.VAULT_KEYS || []).map(d => d.store).filter(k => { try { const v = localStorage.getItem(k); return v && v !== '""' && v !== 'null' && v !== '{}'; } catch { return false; } });   // list from 🔐 Key vault
    add('This device', secretsHere.length ? 'info' : 'pass', secretsHere.length ? `${secretsHere.length} access key(s) stored on this device` : 'No access keys stored on this device', secretsHere.map(k => k.replace('hub:', '')).join(', '), secretsHere.length ? 'They are needed for sync and helpers. Keep a screen lock; see and manage them in 🔐 Key vault.' : '');
    const VL = HUB.vault && HUB.vault.lock();
    VL ? add('This device', 'pass', 'Key vault passphrase lock is on', VL.autoMin ? `Locks by itself after ${VL.autoMin} minutes away.` : 'Locks only when you press “Lock now”.', VL.autoMin ? '' : 'Choose an auto-lock time in 🔐 Key vault.')
      : add('This device', 'info', 'Key vault passphrase lock is off', 'Optional extra protection for the keys on this device.', 'Turn it on in 🔐 Key vault if others can reach this device.');
    try { const S = HUB.store.get('vaultSeen', {}) || {}; const old = (window.VAULT_KEYS || []).filter(d => d.rotateDays && S[d.store] && secretsHere.includes(d.store) && (Date.now() - S[d.store].first) / 86400000 >= d.rotateDays); if (old.length) add('Secrets', 'warn', `${old.length} key(s) are due for a change`, old.map(d => d.name).join(', '), 'Make new keys at the service (🔐 Key vault has the links).'); } catch { /* ignore */ }
    try { const lib = JSON.parse(localStorage.getItem('hub:libHelper') || 'null'); if (lib && lib.key && HUB.store.get('libKeySync', false) === true) add('Secrets', 'warn', 'The Library download-helper key is synced to your data repo', 'It is stored in plain text in library/progress.json (private repo).', 'You chose to sync it – untick in 🔐 Key vault or Library if you do not need it.'); } catch { /* ignore */ }
    return { version, at: Date.now(), findings: F, processors: procs, files: Object.keys(src).length, pages: pages.length };
  };

  /* ---------------- the manual go-live checklist (ticked by you, synced) ---------------- */
  SC.CHECKLIST = [
    ['Domain', 'Own domain with HTTPS and automatic certificate renewal'],
    ['Domain', 'Host that can send security headers (CSP incl. frame-ancestors, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)'],
    ['Domain', '/.well-known/security.txt with a contact address for security reports'],
    ['GDPR', 'Privacy policy: what is stored, why, where, how long, which services (processors), your contact'],
    ['GDPR', 'A way for every user to see, export and delete their data (Backup / delete all / Couple partner deletion)'],
    ['GDPR', 'Data processing terms accepted for GitHub and Cloudflare (both offer a DPA)'],
    ['Cookies', 'Only strictly necessary storage – otherwise a consent banner (Norway: ekomloven § 3-15)'],
    ['Apple App Store', 'Real app value beyond a website (guideline 4.2 – a plain web wrapper is often rejected)'],
    ['Apple App Store', 'Privacy policy URL, App Privacy details, in-app account deletion (5.1.1)'],
    ['Google Play', 'Privacy policy URL and the Data safety form; Trusted Web Activity with Digital Asset Links'],
    ['Security', 'Secrets only on devices or in Cloudflare secrets; tokens with minimum rights and an expiry date'],
    ['Security', 'Third-party libraries up to date (pdf-lib, JSZip, marked) – check for known vulnerabilities'],
    ['Accessibility', 'Keyboard, screen reader and zoom tested (WCAG 2.1 AA)']
  ];
})(window.SC);
