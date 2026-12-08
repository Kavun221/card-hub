/*
 * ============================================================================
 *  pv-app.js – 🔐 Privacy policy
 * ============================================================================
 *  A readable privacy policy for Cardex, built from pv-data.js (the list of services) so it stays
 *  true when extensions change. It is a normal page, so its address can be given to the Apple
 *  App Store and Google Play as the “privacy policy URL”:
 *     https://kavun221.github.io/card-hub/cards/privacy/
 *  Extra: “🧮 What is on this device” counts the Cardex keys in this browser's storage (names only),
 *  and 🖨 prints it or saves it as a PDF. Nothing is sent anywhere.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('privacy');
  const P = window.PRIVACY, root = $('#pvx');
  const h = t => el('h3', '', t), p = (t, cls) => el('p', cls || '', t);
  const list = items => { const u = el('ul'); items.forEach(t => u.append(el('li', '', t))); return u; };
  const link = (href, t) => { const a = el('a', '', t); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };

  root.append(el('h2', '', 'Privacy policy'), p(`Last updated ${P.UPDATED} · Cardex by ${P.OWNER}`, 'muted small'));
  const tools = el('div', 'pv-row');
  const pr = el('button', 'btn', '🖨 Print / save as PDF'); pr.type = 'button'; pr.onclick = () => window.print();
  const dev = el('button', 'btn', '🧮 What is on this device'); dev.type = 'button'; dev.onclick = device;
  tools.append(pr, dev); root.append(tools, el('div', 'pv-dev'));

  root.append(
    h('The short version'),
    list(['Cardex has no accounts, no ads and no tracking cookies. Visits are only counted anonymously – no IP address is stored.',
      'What you put into Cardex stays in this browser unless YOU turn on a sync or a helper.',
      'Synced data goes to your own private GitHub repository – the owner of Cardex cannot read it.',
      'You can see, export and delete everything at any time.']),
    h('Who is responsible'),
    p(`Cardex is a personal, non-commercial project made by ${P.OWNER}. Questions or requests: `),
    h('What is stored, and where'),
    list(['On this device (browser storage): your extensions’ data and settings, and any keys you type in (sync token, helper keys, API keys). It never leaves the device unless you turn on a feature below.',
      '☁ GitHub Sync (optional): your data is copied to a private repository in YOUR GitHub account, using a token you create. You control and can delete that repository.',
      '💞 Couple space (optional): what you and your partner share is kept by the Couple helper (a Cloudflare Worker set up by the space owner) and backed up to the owner’s private repository.',
      '🔔 Reminders (optional): the reminder helper keeps your push subscription and reminder times so it can send notifications.',
      'Visitor statistics (only on Cloudflare Pages): one anonymous count per person per day with the approximate place – no IP address and no cookie are stored, and Do Not Track / Global Privacy Control are respected. Only the owner can see the numbers.',
      '📡 Speed measurements and script errors (for ⚙ Settings) are kept in this browser only – the last 300 page loads and 80 errors; keys in error messages are masked.',
      '🕵️ Messages you check in Scam inbox never leave the device; a short history is kept only if you tick it.',
      '📬 E-mail addresses you add for “Tell people what’s new” stay on this device; Cardex only opens your own mail app with them.']),
    h('Services that receive data'),
    p('Only when you use the feature in question:', 'small muted'));
  const t = el('table', 'pv-table'); const hr = el('tr'); ['Service', 'What it gets', 'Only when', 'Where'].forEach(x => hr.append(el('th', '', x))); t.append(hr);
  P.PROCESSORS.forEach(s => { const r = el('tr'); const n = el('td'); n.append(link(s.link, s.name)); r.append(n, el('td', '', s.what), el('td', '', s.when), el('td', '', s.where)); t.append(r); });
  const wrap = el('div', 'pv-scroll'); wrap.append(t); root.append(wrap);
  root.append(
    h('Cookies'),
    p('Cardex sets no cookies. It uses the browser’s own storage only for things you asked it to keep – this is strictly necessary for the app to work, so no consent banner is needed (GDPR and the Norwegian Electronic Communications Act § 3-15).'),
    h('Legal basis and how long'),
    p('Data on your device and in your own repository is processed because you choose to use the feature (GDPR art. 6(1)(b)/(a)). It is kept until you delete it. The Couple helper keeps the shared space until the owner or partner deletes it.'),
    h('Your rights'),
    p('You have the right to see, correct, export and delete your data, to object, and to complain to the Norwegian Data Protection Authority (Datatilsynet) or the authority in your country.'),
    h('How to delete or export your data'),
    list(['Everything on this device: 💾 Backup → download a copy, then “Delete all”; or clear this site’s data in your browser settings.',
      'Synced data: ☁ GitHub Sync → Forget on this device, then delete the repository on GitHub.',
      'Couple space partner: 💞 Couple space → 🚪 Leave and delete my data (removes everything you added, also photos in the backup).',
      'Couple space owner: Remove partner (optionally deleting their data), or delete the Couple helper in Cloudflare.',
      'Keys for services (TMDB, Veriphone …): remove them in the extension, and revoke them at the service.']),
    h('Children'),
    p('Cardex is not made for children under 13 and does not knowingly collect their data.'),
    h('Security'),
    p('Every page only runs Cardex’s own code (Content Security Policy), libraries are self-hosted and integrity-checked, the site is served over HTTPS, and no secret keys are written in the code. 🛡 Security check shows the current state.'),
    h('Changes'),
    p('When this policy changes, the date at the top changes and 🧾 Release notes mention it.'));
  // the contact link goes into the “Who is responsible” paragraph
  const who = [...root.querySelectorAll('p')].find(x => x.textContent.startsWith('Cardex is a personal')); if (who) who.append(link(P.CONTACT, 'open an issue on GitHub'), '.');

  /** names (never values) of the Cardex keys in this browser, grouped */
  function device() {
    const box = $('.pv-dev'); box.textContent = '';
    let keys = []; try { keys = Object.keys(localStorage).filter(k => k.startsWith('hub:')); } catch { /* storage off */ }
    const secret = /token|key|helper|couple|device/i;
    const size = keys.reduce((n, k) => n + (localStorage.getItem(k) || '').length, 0);
    box.append(p(`${keys.length} Cardex entries · about ${Math.round(size / 1024)} KB · ${keys.filter(k => secret.test(k)).length} of them hold keys or connections`, 'small'));
    const d = el('details'); d.append(el('summary', '', 'Show the names'), p(keys.map(k => k.slice(4)).sort().join(', ') || '–', 'small muted'));
    box.append(d);
  }
})();
