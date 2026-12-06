/*
 * ============================================================================
 *  sw.js – the service worker: makes Card Hub work as an app (offline too).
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

const VERSION = 'card-hub-v14';

// Files saved on install so the app works offline right away (paths relative to this file)
const CORE = [
  './', 'index.html', 'manifest.webmanifest',
  'assets/common.css', 'assets/main.css', 'assets/common.js', 'assets/main.js', 'assets/site-config.js',
  'assets/cards-registry.js', 'assets/visitor-counter.js', 'assets/sync.js', 'assets/theme.js', 'assets/favicon.svg',
  'assets/icons/apple-touch-icon.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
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
  'cards/library/vendor/jszip.min.js', 'cards/library/vendor/pdf.min.mjs', 'cards/library/vendor/pdf.worker.min.mjs'
];

// Paths that must always go to the network and never be stored
const NEVER = [/\/cards\/converter\//i, /\/auth\//, /\/api\//];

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
      .then(keys => Promise.all(keys.filter(k => k.startsWith('card-hub-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Tapping a notification (e.g. "Focus done" from the Focus card) brings Card Hub to the front
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.includes('/cards/focus/') && 'focus' in c) return c.focus();
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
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
