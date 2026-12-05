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
  const SYNCED = ['id', 'title', 'author', 'year', 'lang', 'format', 'kind', 'pages', 'size', 'percent', 'pos', 'finished', 'lastRead', 'dir', 'mode', 'inRepo', 'hasCover', 'added', 'source', 'updated', 'deleted'];
  const strip = b => { const o = {}; SYNCED.forEach(k => { if (b[k] !== undefined) o[k] = b[k]; }); return o; };

  const newer = (a, b) => (!a ? b || null : !b ? a : (b.updated || 0) > (a.updated || 0) ? b : a);
  const merge = (remote, local) => ({
    app: 'Card Hub · Library',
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
      const merged = await HUB.sync.update(FILE, merge, { items: local.map(strip), sources: LIB.allSourcesWithDeleted(), helper: LIB.helperRecord() }, 'Card Hub: library');

      // 1) apply what other devices changed
      for (const item of merged.items) {
        const mine = byId.get(item.id);
        if (item.deleted) { if (mine && !mine.deleted) { await LIB.removeBook(item.id); changedHere = true; } continue; }
        if (!mine || (item.updated || 0) > (mine.updated || 0)) {
          await LIB.putBook(Object.assign({ hasFile: false }, mine || {}, item));
          changedHere = true;
        }
      }
      LIB.saveSources(merged.sources);
      if (merged.helper && JSON.stringify(merged.helper) !== JSON.stringify(LIB.helperRecord())) { HUB.store.set('libHelper', merged.helper); changedHere = true; }

      // 2) covers: upload ours, download missing ones (a few per sync)
      let budget = 25;
      for (const b of await LIB.allBooks()) {
        if (budget <= 0) break;
        if (b.hasCover && !b.coverSynced) {
          const c = await LIB.getCover(b.id);
          if (c) { await HUB.sync.writeBytes(coverPath(b.id), new Uint8Array(await c.arrayBuffer()), 'Card Hub: cover'); b.coverSynced = true; await LIB.putBook(b); budget--; }
          else if (b.hasCover) {
            const bytes = await HUB.sync.readBytes(coverPath(b.id));
            if (bytes) { await LIB.putCover(b.id, new Blob([bytes], { type: 'image/jpeg' })); b.coverSynced = true; await LIB.putBook(b); changedHere = true; budget--; }
          }
        }
      }

      // 3) book copies kept in the repository ("Keep a copy in my sync repository")
      for (const b of await LIB.allBooks()) {
        if (b.inRepo && b.hasFile && !b.fileSynced && b.size <= LIB.REPO_MAX) {
          const f = await LIB.getFile(b.id);
          if (f) { HUB.sync.status('library', 'syncing', 'uploading ' + b.title); await HUB.sync.writeBytes(bookPath(b), new Uint8Array(await f.arrayBuffer()), `Card Hub: book copy “${String(b.title).slice(0, 40)}”`); b.fileSynced = true; await LIB.putBook(b); }
        }
        if (!b.inRepo && b.fileSynced) { await HUB.sync.remove(bookPath(b), 'Card Hub: remove book copy'); b.fileSynced = false; await LIB.putBook(b); }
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

  LIB.fetchFromSync = async b => {
    const bytes = await HUB.sync.readBytes(bookPath(b));
    if (!bytes) throw new Error('no copy of this book in your sync repository yet – open the Library on the device that has it, so it can upload');
    const type = { epub: 'application/epub+zip', pdf: 'application/pdf', cbz: 'application/vnd.comicbook+zip', txt: 'text/plain' }[b.format];
    await LIB.putFile(b.id, new Blob([bytes], { type }));
    b.hasFile = true; b.fileSynced = true;
    await LIB.putBook(b);                                       // no "updated" change: nothing to sync
  };

  LIB.forgetEverywhere = async b => {
    await LIB.removeBook(b.id);
    await LIB.putBook({ id: b.id, deleted: true, updated: Date.now() });   // tombstone for the other devices
    if (HUB.sync.isOn()) {
      try { await HUB.sync.remove(coverPath(b.id)); if (b.inRepo || b.fileSynced) await HUB.sync.remove(bookPath(b)); } catch { /* tidy-up can wait */ }
    }
    LIB.syncSoon();
  };
})(window.LIB);
