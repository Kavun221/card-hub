/*
 * releases.js – 🧾 what's new in each Cardex version (newest first). Shown once on the main page
 * after an update (banner) and in full in the 🧾 Release notes extension.
 * Add a new entry at the TOP with every update; keep each line short and about what users see.
 */
window.HUB_RELEASES = [
  { v: '8.9', date: '2026-12-09', items: [
    '🧪 Cardex is now the prototype: it stays online as it is, but new features are built in Cardex Beta (link on the main page)'] },
  { v: '8.8', date: '2026-12-08', items: [
    '🧭 A short tour of the main page the first time you open it (again from ⚙️ Settings → App)',
    '📌 Saved searches: pin a search and it stays as a chip under the search box',
    '🔔 Down alerts: a push when the site has been down for 30 minutes – and when it is back',
    '🧹 Storage cleaner in ⚙️ Settings → App: see what this device keeps and clean up safely',
    '📬 Tell people what’s new: write the release notes as an e-mail in your own mail app'] },
  { v: '8.7', date: '2026-12-08', items: [
    '⚙️ New: Settings & site monitor – uptime and downtime, CDN nodes, speed, logs, issues, traffic and handy commands',
    '🔐 New: Key vault – every key on this device, masked and dated, with an optional passphrase lock',
    '🕵️ New: Scam inbox – paste a message and see the warning signs',
    '📊 New: Weekly digest – your week across Cardex, with a weekly reminder',
    '🌐 New: Go-live helper and 📲 Install check – own domain with security headers, and installing as an app',
    '‹ Back button and a clickable world in the top bar of every extension; swipe back goes to the page you came from',
    '🧠 Quiz Trainer: history in pages of 5–20 rows, newest or oldest first',
    '🌍 Visitor statistics in ⚙️ Settings (on Cloudflare Pages): how many people visit and from where – no IP addresses, no cookies; the footer counter is gone',
    '🐞 Report a problem: reports sync to your private repo, with a readable issues/README.md every day',
    '🛍 Store: turn views on or off (the Store always stays)',
    '🎲 Surprise me moved to the top bar; the search row now fits every screen',
    '🆕 Cardex reloads itself (or offers to) when a new version arrives – no more old cached pages',
    '📚 Library: syncing the helper key is now optional (off by default)'] },
  { v: '8.6', date: '2026-12-08', items: [
    '🔐 New: Privacy policy – what is stored, where, which services, and how to delete it',
    '📦 New: Library updates – checks our code libraries for changes, known security holes and newer versions',
    '🧾 New: Release notes – this list, and a “what’s new” note after each update',
    '💞 Couple space: partners can 🚪 leave and delete their data; the owner can remove a partner with their data',
    '🛡 Security check now includes the library check and the privacy policy'] },
  { v: '8.5', date: '2026-12-08', items: [
    '◀ Back takes you to exactly where you were on the main page',
    '🔄 Converter is open to everyone – files are forgotten when you reload',
    '🧠 Quiz Trainer: redo the questions you got wrong round after round, redo wrong/right from the history, auto-next from 0 s',
    '📞 New: Phone check for Norwegian and UK numbers',
    '🛡 New: Security check with a go-live checklist and a PDF report',
    'Select view: an active filter is shown, so opened extensions no longer seem to vanish'] },
  { v: '8.4', date: '2026-12-07', items: ['🧠 Quiz Trainer: running score and automatic next question', '☁ GitHub Sync: storage overview, trim and compact, connection code for another device', '🎬 Movies: optional key sync'] },
  { v: '8.3', date: '2026-12-07', items: ['🧠 Quiz Trainer: show the answer as soon as you have picked enough'] },
  { v: '8.2', date: '2026-12-07', items: ['New: Conversation partner, Meeting notes, Water & posture nudges, Trivia packs, Profiles, Daily question, Visit countdown, Watch-list', 'Sleep trends, packing lists, Daily puzzle trio, Store ratings'] },
  { v: '8.1', date: '2026-12-06', items: ['💞 New world Love Lagoon: Couple space, Memory jar, Date night, Couple games, Live duel'] },
  { v: '8.0', date: '2026-12-06', items: ['✨ Card Hub is now Cardex – new Store, navbar, intro and faster, sturdier sync'] }
];
