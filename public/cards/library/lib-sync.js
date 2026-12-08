/*
 * ============================================================================
 *  lib-sync.js – keeps the Library the same on your PC and iPhone, through your
 *  PRIVATE GitHub data repository (set up in the GitHub Sync card).
 * ============================================================================
 *  What is synced (small, fast – works fine on mobile data)
 *    library/progress.json        every book's details + where you are (chapter/page),
 *                                 % read, finished, last read, manga direction, webtoon mode,
 *                                 your list of sources (without passwords) and the
 *                                 download helper's address + key
 *    library/covers/<id>.jpg      small cover pictures (~20 KB), so every device shows covers
 *  Series (lib-series.js) sync like books: their chapter list, which chapters are read and
 *  the place in the current chapter travel in progress.json. Chapter copies (if kept) are
 *  library/books/ch-<fingerprint>.<format>, one file per chapter (each max 25 MB).
 *  Optional, per book (“Keep a copy in my sync repository”, max 25 MB)
 *    library/books/<id>.<format>  the book file itself – then your phone can download it
 *                                 from your repository without the PC. Meant for small books
 *                                 (most EPUBs are 0.5–5 MB). Big comics: copy the file to the
 *                                 phone (Files / iCloud Drive / OneDrive) and import it there.
 *
 *  What is NOT synced: the book files (unless you ask), your source passwords, reader
 *  look settings (text size, theme) and which books are downloaded on which device.
 *
 *  Merge rule: per book the newest change wins (so the page you read last, on any device,
 *  is where every device continues). Removing a book "everywhere" leaves a tombstone so the
 *  other devices remove it too.
 *
 *  Functions (window.LIB)
 *    LIB.syncNow() / LIB.syncSoon()
 *    LIB.fetchFromSync(book)   download the book file from your repository (if a copy is kept)
 *    LIB.fetchChapterFromSync(series, chapter)   the same for one chapter of a series
 *    LIB.forgetEverywhere(book) remove the book from all devices and from the repository
 *    LIB.REPO_MAX              25 MB – largest book copy kept in the repository
 * ============================================================================
 */
window.LIB = window.LIB || {};
(function (LIB) {
  'use strict';
  const FILE = 'library/progress.json';
  const coverPath = id => `library/covers/${id}.jpg`;
  const bookPath = b => `library/books/${b.id}.${b.format}`;
  LIB.REPO_MAX = 25 * 1048576;
  // fields that travel between devices (everything else stays on the device)
  const SYNCED = ['id', 'title', 'author', 'year', 'lang', 'format', 'kind', 'pages', 'size', 'percent', 'pos', 'finished', 'lastRead', 'dir', 'mode', 'inRepo', 'hasCover', 'added', 'source', 'updated', 'deleted', 'chapters', 'layout'];
  // per chapter: everything except what only describes THIS device
  const stripChapter = c => { const o = Object.assign({}, c); delete o.hasFile; delete o.fileSynced; return o; };
  const strip = b => { const o = {}; SYNCED.forEach(k => { if (b[k] !== undefined) o[k] = b[k]; }); if (o.chapters) o.chapters = o.chapters.map(stripChapter); return o; };
  const chapterPath = c => `library/books/${c.id}.${c.format}`;
  const MIME = { epub: 'application/epub+zip', pdf: 'application/pdf', cbz: 'application/vnd.comicbook+zip', txt: 'text/plain' };

  const newer = (a, b) => (!a ? b || null : !b ? a : (b.updated || 0) > (a.updated || 0) ? b : a);
  const merge = (remote, local) => ({
    app: 'Cardex · Library',
    items: HUB.sync.mergeById(remote && remote.items, local.items),
    sources: HUB.sync.mergeById(remote && remote.sources, local.sources),
    // download helper address + key: the newest change wins (so you type it on one device only)
    helper: newer(remote && remote.helper, local.helper)
  });

  let busy = false, again = false, soon = null;
  LIB.syncSoon = () => { if (!HUB.sync.isOn()) return; clearTimeout(soon); soon = setTimeout(LIB.syncNow, 3500); };

  LIB.syncNow = async () => {
    if (!HUB.sync.isOn()) return;
    if (busy) { again = true; return; }
    busy = true;
    HUB.sync.status('library', 'syncing');
    let changedHere = false;
    try {
      const local = await LIB.allBooks();
      const byId = new Map(local.map(b => [b.id, b]));
      const merged = await HUB.sync.update(FILE, merge, { items: local.map(strip), sources: LIB.allSourcesWithDeleted(), helper: LIB.helperOut() }, 'Cardex: library');

      // 1) apply what other devices changed
      for (const item of merged.items) {
        const mine = byId.get(item.id);
        if (item.deleted) { if (mine && !mine.deleted) { await LIB.removeBook(item.id); changedHere = true; } continue; }
        if (!mine || (item.updated || 0) > (mine.updated || 0)) {
          const next = Object.assign({ hasFile: false }, mine || {}, item);
          if (item.chapters) {
            // keep this device's "file is here" per chapter; delete files of chapters removed elsewhere
            const old = new Map(((mine && mine.chapters) || []).map(c => [c.id, c]));
            next.chapters = item.chapters.map(c => Object.assign({}, c, { hasFile: !!(old.get(c.id) || {}).hasFile, fileSynced: !!(old.get(c.id) || {}).fileSynced }));
            for (const [id, c] of old) if (!item.chapters.some(x => x.id === id) && c.hasFile) await LIB.delFile(id);
            next.hasFile = true;
          }
          await LIB.putBook(next);
          changedHere = true;
        }
      }
      LIB.saveSources(merged.sources);
      const inHelper = LIB.helperIn(merged.helper);                     // keeps this device's key if only the address synced
      if (inHelper && JSON.stringify(inHelper) !== JSON.stringify(LIB.helperRecord())) { HUB.store.set('libHelper', inHelper); changedHere = true; }

      // 2) covers: upload ours, download missing ones (a few per sync)
      let budget = 25;
      for (const b of await LIB.allBooks()) {
        if (budget <= 0) break;
        if (b.hasCover && !b.coverSynced) {
          const c = await LIB.getCover(b.id);
          if (c) { await HUB.sync.writeBytes(coverPath(b.id), new Uint8Array(await c.arrayBuffer()), 'Cardex: cover'); b.coverSynced = true; await LIB.putBook(b); budget--; }
          else if (b.hasCover) {
            const bytes = await HUB.sync.readBytes(coverPath(b.id));
            if (bytes) { await LIB.putCover(b.id, new Blob([bytes], { type: 'image/jpeg' })); b.coverSynced = true; await LIB.putBook(b); changedHere = true; budget--; }
          }
        }
      }

      // 3) book copies kept in the repository ("Keep a copy in my sync repository")
      for (const b of await LIB.allBooks()) {
        if (LIB.isSeries && LIB.isSeries(b)) { await syncChapterCopies(b); continue; }
        if (b.inRepo && b.hasFile && !b.fileSynced && b.size <= LIB.REPO_MAX) {
          const f = await LIB.getFile(b.id);
          if (f) { HUB.sync.status('library', 'syncing', 'uploading ' + b.title); await HUB.sync.writeBytes(bookPath(b), new Uint8Array(await f.arrayBuffer()), `Cardex: book copy “${String(b.title).slice(0, 40)}”`); b.fileSynced = true; await LIB.putBook(b); }
        }
        if (!b.inRepo && b.fileSynced) { await HUB.sync.remove(bookPath(b), 'Cardex: remove book copy'); b.fileSynced = false; await LIB.putBook(b); }
      }
      HUB.sync.status('library', 'ok', `${merged.items.filter(i => !i.deleted).length} books`);
      if (changedHere && LIB.onSynced) LIB.onSynced();
    } catch (e) {
      HUB.sync.status('library', e.offline ? 'offline' : 'error', e.message);
    } finally {
      busy = false;
      if (again) { again = false; LIB.syncSoon(); }
    }
  };

  /** Upload kept chapter copies, remove copies that are no longer wanted. */
  async function syncChapterCopies(sr) {
    let dirty = false;
    for (const c of sr.chapters || []) {
      if (c.inRepo && c.hasFile && !c.fileSynced && (c.size || 0) <= LIB.REPO_MAX) {
        const f = await LIB.getFile(c.id);
        if (f) { HUB.sync.status('library', 'syncing', `uploading ${sr.title} · ${c.title}`); await HUB.sync.writeBytes(chapterPath(c), new Uint8Array(await f.arrayBuffer()), `Cardex: chapter copy “${String(sr.title).slice(0, 30)} · ${c.title}”`); c.fileSynced = true; dirty = true; }
      }
      if (!c.inRepo && c.fileSynced) { await HUB.sync.remove(chapterPath(c), 'Cardex: remove chapter copy'); c.fileSynced = false; dirty = true; }
    }
    for (const id of sr.removedChapters || []) {             // chapters removed on this device
      for (const ext of ['pdf', 'cbz', 'epub', 'txt']) { try { await HUB.sync.remove(`library/books/${id}.${ext}`); } catch { /* not there */ } }
    }
    if ((sr.removedChapters || []).length) { sr.removedChapters = []; dirty = true; }
    if (dirty) await LIB.putBook(sr);                         // device-only flags: no "updated" change
  }

  LIB.fetchChapterFromSync = async (sr, c) => {
    const bytes = await HUB.sync.readBytes(chapterPath(c));
    if (!bytes) throw new Error('no copy of this chapter in your sync repository yet – open the Library on the device that has it, so it can upload');
    await LIB.putFile(c.id, new Blob([bytes], { type: MIME[c.format] }));
    const cur = (await LIB.getBook(sr.id)) || sr;
    const ch = cur.chapters.find(x => x.id === c.id);
    if (ch) { ch.hasFile = true; ch.fileSynced = true; }
    await LIB.putBook(cur); Object.assign(sr, cur);
  };

  LIB.fetchFromSync = async b => {
    const bytes = await HUB.sync.readBytes(bookPath(b));
    if (!bytes) throw new Error('no copy of this book in your sync repository yet – open the Library on the device that has it, so it can upload');
    const type = { epub: 'application/epub+zip', pdf: 'application/pdf', cbz: 'application/vnd.comicbook+zip', txt: 'text/plain' }[b.format];
    await LIB.putFile(b.id, new Blob([bytes], { type }));
    b.hasFile = true; b.fileSynced = true;
    await LIB.putBook(b);                                       // no "updated" change: nothing to sync
  };

  LIB.forgetEverywhere = async b => {
    for (const c of b.chapters || []) await LIB.delFile(c.id);          // a series: all its chapter files
    await LIB.removeBook(b.id);
    await LIB.putBook({ id: b.id, deleted: true, updated: Date.now() });   // tombstone for the other devices
    if (HUB.sync.isOn()) {
      try {
        await HUB.sync.remove(coverPath(b.id));
        if (b.inRepo || b.fileSynced) await HUB.sync.remove(bookPath(b));
        for (const c of b.chapters || []) if (c.inRepo || c.fileSynced) await HUB.sync.remove(chapterPath(c));
      } catch { /* tidy-up can wait */ }
    }
    LIB.syncSoon();
  };
})(window.LIB);
