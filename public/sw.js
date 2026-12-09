/*
 * ============================================================================
 *  sw.js – the service worker: makes Cardex work as an app (offline too).
 * ============================================================================
 *  A service worker is a small script the browser keeps next to the site. It sits
 *  between the pages and the network and can answer from a local cache. That is
 *  what lets the iPhone "Add to Home Screen" app open without a connection.
 *
 *  Rules
 *    - Pages (HTML): network first, so you always get the newest version when
 *      online; the cached copy is used when offline.
 *    - Scripts, styles, icons: answered from the cache at once and refreshed in the
 *      background ("stale-while-revalidate").
 *    - NEVER cached / never touched: the private Converter card, the login (/auth/),
 *      the server API (/api/) and everything on other domains (GitHub sync goes
 *      straight to api.github.com). So nothing private is ever stored offline.
 *
 *  Updating: change VERSION below when you change many files at once – old caches
 *  are deleted automatically. (Normal edits show up anyway thanks to the rules above.)
 * ============================================================================
 */
'use strict';

const VERSION = 'cardex-v34';

// Files saved on install so the app works offline right away (paths relative to this file)
const CORE = [
  './', 'index.html', 'manifest.webmanifest',
  'assets/common.css', 'assets/main.css', 'assets/common.js', 'assets/main.js', 'assets/main-worlds.js', 'cards/games/gm-ordet.js', 'cards/games/gm-arcade.js', 'cards/projects/index.html', 'cards/projects/pj-app.js', 'cards/projects/projects.css', 'cards/career/index.html', 'cards/career/cv-app.js', 'cards/career/career.css', 'cards/meals/index.html', 'cards/meals/ml-app.js', 'cards/meals/meals.css', 'cards/meds/index.html', 'cards/meds/md-app.js', 'cards/meds/meds.css', 'cards/breathe/index.html', 'cards/breathe/br-app.js', 'cards/breathe/breathe.css', 'cards/home/index.html', 'cards/home/hm-app.js', 'cards/home/home.css', 'cards/car/index.html', 'cards/car/car-app.js', 'cards/car/car.css', 'cards/chores/index.html', 'cards/chores/ch-app.js', 'cards/chores/chores.css', 'cards/routines/index.html', 'cards/routines/rt-app.js', 'cards/routines/routines.css',  'assets/worlds.js', 'assets/main-select.js', 'assets/main-store.js', 'cards/privacy/index.html', 'cards/privacy/pv-data.js', 'cards/privacy/pv-app.js', 'cards/privacy/privacy.css', 'cards/libraries/index.html', 'cards/libraries/lb-data.js', 'cards/libraries/lb-app.js', 'cards/libraries/libraries.css', 'cards/releases/index.html', 'cards/releases/rn-app.js', 'cards/releases/releases.css', 'assets/releases.js', 'assets/issues.js', 'assets/tour.js', 'cards/settings/index.html', 'cards/settings/st-data.js', 'cards/settings/st-app.js', 'cards/settings/settings.css', 'cards/vault/index.html', 'cards/vault/vt-data.js', 'cards/vault/vt-lock.js', 'cards/vault/vt-app.js', 'cards/vault/vault.css', 'cards/golive/index.html', 'cards/golive/gl-app.js', 'cards/golive/golive.css', 'cards/install/index.html', 'cards/install/ia-app.js', 'cards/install/install.css', 'cards/scam/index.html', 'cards/scam/sc-rules.js', 'cards/scam/sc-app.js', 'cards/scam/scam.css', 'cards/digest/index.html', 'cards/digest/dg-app.js', 'cards/digest/digest.css', 'cards/security/index.html', 'cards/security/sc-checks.js', 'cards/security/sc-app.js', 'cards/security/security.css', 'cards/phonecheck/index.html', 'cards/phonecheck/pc-rules.js', 'cards/phonecheck/pc-app.js', 'cards/phonecheck/phonecheck.css', 'cards/convo/index.html', 'cards/convo/cv-data.js', 'cards/convo/cv-app.js', 'cards/convo/convo.css', 'cards/meetings/index.html', 'cards/meetings/mt-app.js', 'cards/meetings/meetings.css', 'cards/nudges/index.html', 'cards/nudges/nd-app.js', 'cards/nudges/nudges.css', 'cards/trivia/index.html', 'cards/trivia/tv-data.js', 'cards/trivia/tv-app.js', 'cards/trivia/trivia.css', 'cards/profiles/index.html', 'cards/profiles/pf-app.js', 'cards/profiles/profiles.css', 'cards/dailyq/index.html', 'cards/dailyq/dq-data.js', 'cards/dailyq/dq-app.js', 'cards/dailyq/dailyq.css', 'cards/visit/index.html', 'cards/visit/vi-app.js', 'cards/visit/visit.css', 'cards/watchlist/index.html', 'cards/watchlist/wl-app.js', 'cards/watchlist/watchlist.css', 'assets/profiles.js', 'cards/games/gm-nonogram.js', 'assets/couple.js', 'assets/couple.css', 'cards/couple/index.html', 'cards/couple/cp-app.js', 'cards/couple/couple.css', 'cards/memoryjar/index.html', 'cards/memoryjar/mj-app.js', 'cards/memoryjar/memoryjar.css', 'cards/datenight/index.html', 'cards/datenight/dn-data.js', 'cards/datenight/dn-app.js', 'cards/datenight/datenight.css', 'cards/couplegames/index.html', 'cards/couplegames/cg-data.js', 'cards/couplegames/cg-app.js', 'cards/couplegames/couplegames.css', 'cards/coupleduel/index.html', 'cards/coupleduel/du-app.js', 'cards/coupleduel/coupleduel.css', 'assets/logo.svg', 'cards/stories/st-culture.js', 'cards/typing/index.html', 'cards/typing/ty-data.js', 'cards/typing/ty-app.js', 'cards/typing/typing.css', 'cards/diary/index.html', 'cards/diary/dy-app.js', 'cards/diary/diary.css', 'cards/conceptmap/index.html', 'cards/conceptmap/cm-app.js', 'cards/conceptmap/conceptmap.css',  'assets/voice.js', 'cards/voice/index.html', 'cards/voice/vp-app.js', 'cards/voice/voice.css', 'assets/site-config.js',
  'assets/cards-registry.js', 'assets/sync.js', 'assets/theme.js', 'assets/favicon.svg',
  'assets/icons/apple-touch-icon.png?v=2', 'assets/icons/icon-192.png?v=2', 'assets/icons/icon-512.png?v=2',
  'cards/quiz-trainer/index.html', 'cards/quiz-trainer/quiz-trainer.css', 'cards/quiz-trainer/qt-storage.js',
  'cards/quiz-trainer/qt-charts.js', 'cards/quiz-trainer/qt-import.js', 'cards/quiz-trainer/qt-library.js',
  'cards/quiz-trainer/qt-play.js', 'cards/quiz-trainer/qt-sync.js', 'cards/quiz-trainer/qt-app.js',
  'cards/timer/index.html', 'cards/timer/timer.css', 'cards/timer/timer-data.js', 'cards/timer/timer-charts.js', 'cards/timer/timer.js',
  'cards/sync/index.html', 'cards/sync/sync-card.css', 'cards/sync/sync-card.js',
  'cards/tech-table/index.html', 'cards/tech-table/tech-table.css', 'cards/tech-table/tech-table.js',
  'cards/about-me/index.html', 'cards/about-me/about-me.css', 'cards/about-me/about-me.js', 'cards/about-me/about-content.js',
  'assets/records.js', 'assets/hub-data.js', 'assets/cards-ui.css', 'cards/today/index.html', 'cards/today/td-app.js', 'cards/today/today.css', 'cards/focus/index.html', 'cards/focus/fc-app.js', 'cards/focus/focus.css', 'cards/flashcards/index.html', 'cards/flashcards/fl-srs.js', 'cards/flashcards/fl-app.js', 'cards/flashcards/flashcards.css', 'cards/exams/index.html', 'cards/exams/ex-app.js', 'cards/exams/exams.css', 'cards/notes/index.html', 'cards/notes/nt-md.js', 'cards/notes/nt-app.js', 'cards/notes/notes.css', 'cards/habits/index.html', 'cards/habits/hb-app.js', 'cards/habits/habits.css', 'cards/links/index.html', 'cards/links/lk-app.js', 'cards/links/links.css',
  'cards/games/index.html', 'cards/games/games.css', 'cards/games/gm-core.js', 'cards/games/gm-words.js', 'cards/games/gm-sudoku.js', 'cards/games/gm-crossword.js',
  'cards/games/gm-wordsearch.js', 'cards/games/gm-memory.js', 'cards/games/gm-math.js', 'cards/games/gm-app.js',
  'cards/checklist/index.html', 'cards/checklist/checklist.css', 'cards/checklist/cl-data.js', 'cards/checklist/cl-sync.js', 'cards/checklist/cl-app.js',
  'cards/library/index.html', 'cards/library/library.css', 'cards/library/lib-store.js', 'cards/library/lib-formats.js',
  'cards/library/lib-reader.js', 'cards/library/lib-series.js', 'cards/library/lib-sources.js', 'cards/library/lib-sync.js', 'cards/library/lib-app.js',
  'cards/mock-exam/index.html', 'cards/mock-exam/mx-app.js', 'cards/mock-exam/mock.css', 'cards/calendar/index.html', 'cards/calendar/cal-ics.js', 'cards/calendar/cal-app.js', 'cards/calendar/calendar.css', 'cards/glossary/index.html', 'cards/glossary/gl-seed.js', 'cards/glossary/gl-app.js', 'cards/glossary/glossary.css', 'cards/weekly/index.html', 'cards/weekly/wk-app.js', 'cards/weekly/weekly.css', 'cards/reminders/index.html', 'cards/reminders/rm-client.js', 'cards/reminders/rm-app.js', 'cards/reminders/reminders.css', 'cards/backup/index.html', 'cards/backup/bk-app.js', 'cards/backup/backup.css', 'cards/reading/index.html', 'cards/reading/rg-log.js', 'cards/reading/rg-app.js', 'cards/reading/reading.css',
  'assets/activity.js', 'cards/coach/co-app.js', 'cards/coach/coach.css', 'cards/coach/index.html', 'cards/certs/ce-app.js', 'cards/certs/certs.css', 'cards/certs/index.html', 'cards/mistakes/index.html', 'cards/mistakes/mistakes.css', 'cards/mistakes/mk-app.js', 'cards/mistakes/mk-data.js', 'cards/skillmap/index.html', 'cards/skillmap/skillmap.css', 'cards/skillmap/sm-app.js', 'cards/languages/index.html', 'cards/languages/languages.css', 'cards/languages/lg-app.js', 'cards/languages/lg-no.js', 'cards/languages/lg-ta.js', 'cards/achievements/ach-app.js', 'cards/achievements/achievements.css', 'cards/achievements/index.html', 'cards/achievements/xp-core.js', 'cards/collection/col-app.js', 'cards/collection/collection.css', 'cards/collection/index.html', 'cards/season/index.html', 'cards/season/season.css', 'cards/season/ssn-app.js', 'cards/daily/daily.css', 'cards/daily/dc-app.js', 'cards/daily/index.html', 'cards/boss/boss.css', 'cards/boss/bs-app.js', 'cards/boss/bs-monsters.js', 'cards/boss/index.html', 'cards/speed/index.html', 'cards/speed/sp-app.js', 'cards/speed/speed.css', 'cards/duel/du-app.js', 'cards/duel/duel.css', 'cards/duel/index.html', 'cards/fortune/fo-app.js', 'cards/fortune/fo-data.js', 'cards/fortune/fortune.css', 'cards/fortune/index.html', 'cards/companion/companion.css', 'cards/companion/cp-app.js', 'cards/companion/index.html', 'cards/companion/pet-art.js', 'cards/companion/pet-widget.css', 'cards/companion/pet-widget.js', 'cards/year/index.html', 'cards/year/year.css', 'cards/year/yr-app.js', 'cards/capture/capture.css', 'cards/capture/index.html', 'cards/capture/qc-app.js', 'cards/capture/qc-core.js', 'cards/sounds/index.html', 'cards/sounds/snd-app.js', 'cards/sounds/snd-engine.js', 'cards/sounds/sounds.css', 'cards/weekly/wk-photo.js',
  'cards/languages/lg-skills-no.js', 'cards/languages/lg-skills-ta.js', 'cards/languages/lg-skills.js', 'cards/speak/index.html', 'cards/speak/sk-data.js', 'cards/speak/sk-engine.js', 'cards/speak/sk-app.js', 'cards/speak/speak.css',
  'cards/fitness/fi-app.js', 'cards/fitness/fi-import.js', 'cards/fitness/fitness.css', 'cards/fitness/index.html', 'cards/dates/dates.css', 'cards/dates/dt-app.js', 'cards/dates/dt-rules.js', 'cards/dates/index.html', 'cards/interview/index.html', 'cards/interview/interview.css', 'cards/interview/iv-app.js', 'cards/interview/iv-data.js', 'cards/languages/lg-de.js', 'cards/languages/lg-fr.js', 'cards/languages/lg-zh.js', 'cards/languages/lg-ja.js', 'cards/languages/lg-test.js', 'cards/speak/sk-roleplay.js',
  'cards/movies/index.html', 'cards/movies/mv-api.js', 'cards/movies/mv-app.js', 'cards/movies/movies.css', 'cards/sleep/index.html', 'cards/sleep/sl-app.js', 'cards/sleep/sleep.css', 'cards/budget/index.html', 'cards/budget/bu-app.js', 'cards/budget/budget.css', 'cards/reflect/index.html', 'cards/reflect/rf-app.js', 'cards/reflect/reflect.css', 'cards/travel/index.html', 'cards/travel/tr-app.js', 'cards/travel/travel.css', 'cards/gifts/index.html', 'cards/gifts/gf-app.js', 'cards/gifts/gifts.css', 'cards/writepad/index.html', 'cards/writepad/wp-data.js', 'cards/writepad/wp-app.js', 'cards/writepad/writepad.css', 'cards/stories/index.html', 'cards/stories/st-data.js', 'cards/stories/st-app.js', 'cards/stories/stories.css',
  'cards/library/vendor/jszip.min.js', 'cards/library/vendor/pdf.min.mjs', 'cards/library/vendor/pdf.worker.min.mjs'
];

// Paths that must always go to the network and never be stored
const NEVER = [/\/auth\//, /\/api\//];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.all(CORE.map(p => cache.add(new Request(p, { cache: 'reload' })).catch(() => null))))   // one missing file must not break install
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith('card-hub-') || k.startsWith('cardex-')) && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// A push message from your reminder helper (tools/reminder-helper) – shown even when Cardex is closed
self.addEventListener('push', event => {
  let m = {};
  try { m = event.data ? event.data.json() : {}; } catch { m = { body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(String(m.title || 'Cardex').slice(0, 80), {
    body: String(m.body || '').slice(0, 200), tag: m.tag || 'card-hub', icon: 'assets/icons/icon-192.png', badge: 'assets/icons/icon-192.png',
    data: { url: typeof m.url === 'string' && m.url.startsWith('./') ? m.url : './' }
  }));
});

// Tapping a notification (Focus done, a reminder …) brings Cardex to the front, on the right card
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || './';
  const target = new URL(raw, self.registration.scope);
  if (target.origin !== self.location.origin) return;                // only our own pages
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const path = target.pathname;
    for (const c of list) if (new URL(c.url).pathname === path && 'focus' in c) return c.focus();
    for (const c of list) if (c.url.includes('/cards/focus/') && path.includes('/cards/focus/') && 'focus' in c) return c.focus();
    return self.clients.openWindow ? self.clients.openWindow(target.href) : null;
  }));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                               // only reads are cached
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                // other domains (GitHub API): untouched
  if (NEVER.some(rx => rx.test(url.pathname))) return;            // private / login / API: untouched

  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isPage) {
    // network first, cache as fallback (offline)
    event.respondWith(
      fetch(req).then(res => {
        if (res.ok && res.type === 'basic' && !res.redirected) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
    );
    return;
  }
  // stale-while-revalidate for scripts, styles, images
  event.respondWith(
    caches.open(VERSION).then(cache => cache.match(req).then(cached => {
      const fresh = fetch(req).then(res => {
        if (res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || fresh;
    }))
  );
});
