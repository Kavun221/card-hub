/*
 * ============================================================================
 *  rg-log.js – Reading goals: the reading log (also loaded by the Library)
 * ============================================================================
 *  The Library calls RG.track(book, percent, pages) every time your position moves
 *  (at most every 0.6 s). RG works out how much NEW reading that was and adds it to today:
 *    pages  – the part of the book you moved forward × the book's pages
 *             (PDF and comics know their pages; EPUB/TXT count 300 pages per book – an estimate)
 *             Going back does not count, jumping more than 25 % at once does not count either.
 *    time   – the time between two moves, if it is less than 3 minutes (so a book left open
 *             overnight does not count as reading).
 *
 *  Synced records (reading/log.json):
 *    { id: 'd-<day>-<device>', kind: 'day', day: 'YYYY-MM-DD', pages, secs, books: { bookId: title } }
 *       one per day PER DEVICE, so reading on PC and iPhone the same day both count
 *       (two devices never overwrite each other's day)
 *    { id: 'goals', kind: 'goals', booksYear, pagesDay }   your goals
 *
 *  RG.store · RG.track(book, percent, pages) · RG.days() → { day: { pages, secs } } (all devices added)
 *  RG.goals() · RG.setGoals(g) · RG.device() the random id of this device
 * ============================================================================
 */
window.RG = window.RG || {};
(function (RG) {
  'use strict';
  const EST_PAGES = 300, GAP = 180000;
  RG.store = HUB.records('reading', 'reading/log.json');
  RG.device = () => { let d = HUB.store.get('deviceId', ''); if (!d) { d = HUB.newId(); HUB.store.set('deviceId', d); } return d; };
  const last = {};                                    // per book: { pct, at } of the previous move (this visit)

  RG.track = (book, percent, pages) => {
    if (!book || !book.id || !Number.isFinite(percent)) return;
    const now = Date.now(), prev = last[book.id];
    last[book.id] = { pct: percent, at: now };
    if (!prev) return;                                // the first move after opening only sets the start
    const dp = percent - prev.pct, dt = now - prev.at;
    let addPages = 0, addSecs = 0;
    if (dp > 0 && dp <= 25) addPages = dp / 100 * (pages > 0 ? pages : EST_PAGES);
    if (dt > 0 && dt < GAP) addSecs = dt / 1000;
    if (!addPages && !addSecs) return;
    const day = HUB.data ? HUB.data.dayKey(now) : new Date(now).toISOString().slice(0, 10);
    const id = `d-${day}-${RG.device()}`;
    const rec = Object.assign({ id, kind: 'day', day, pages: 0, secs: 0, books: {} }, RG.store.get(id) || {});
    rec.pages = Math.round((rec.pages + addPages) * 10) / 10;
    rec.secs = Math.round(rec.secs + addSecs);
    rec.books = Object.assign({}, rec.books, { [book.id]: String(book.title || '').slice(0, 120) });
    RG.store.put(rec);
  };

  RG.days = () => {
    const out = {};
    RG.store.all().filter(r => r.kind === 'day').forEach(r => {
      const d = out[r.day] || (out[r.day] = { pages: 0, secs: 0, books: {} });
      d.pages += r.pages || 0; d.secs += r.secs || 0; Object.assign(d.books, r.books || {});
    });
    return out;
  };
  RG.goals = () => Object.assign({ booksYear: 12, pagesDay: 20 }, RG.store.get('goals') || {});
  RG.setGoals = g => RG.store.put(Object.assign({ id: 'goals', kind: 'goals' }, RG.goals(), g));
})(window.RG);
