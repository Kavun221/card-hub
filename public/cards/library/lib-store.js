/*
 * ============================================================================
 *  lib-store.js – where the Library keeps things ON THIS DEVICE.
 * ============================================================================
 *  The browser's built-in database (IndexedDB "card-hub-library") with 3 tables:
 *    books   one small record per book/comic: title, author, year, language, format,
 *            reading position, % read, finished … (this is what syncs)
 *    files   the book file itself (EPUB/PDF/CBZ/TXT) – stays on this device
 *    covers  a small cover picture (also uploaded to your private sync repository,
 *            so the shelf on your other devices shows the cover too)
 *
 *  Book ids: the first 24 characters of the file's SHA-256 fingerprint. The same file
 *  imported on your PC and your iPhone gets the same id – that is how reading
 *  progress is matched between devices.
 *
 *  Functions (window.LIB)
 *    LIB.allBooks() / LIB.getBook(id) / LIB.putBook(b)   the book records
 *    LIB.getFile(id) / LIB.putFile(id, blob) / LIB.delFile(id)
 *    LIB.getCover(id) / LIB.putCover(id, blob)
 *    LIB.removeBook(id)            delete record + file + cover from this device
 *    LIB.fingerprint(arrayBuffer)  → id (SHA-256)
 *    LIB.space()                   → { used, quota, persisted } for the storage meter
 *    LIB.keepStorage()             asks the browser/iPhone to never clear the library
 * ============================================================================
 */
window.LIB = window.LIB || {};
(function (LIB) {
  'use strict';
  let opening = null;
  const open = () => opening || (opening = new Promise((resolve, reject) => {
    const req = indexedDB.open('card-hub-library', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      ['books', 'files', 'covers'].forEach(n => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
  // run one request in a transaction and wait until it is safely written
  const run = async (store, mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('storage full?'));
    });
  };

  LIB.allBooks = () => run('books', 'readonly', s => s.getAll()).then(list => list || []);
  LIB.getBook = id => run('books', 'readonly', s => s.get(id));
  LIB.putBook = b => run('books', 'readwrite', s => s.put(b, b.id));
  LIB.getFile = id => run('files', 'readonly', s => s.get(id));
  LIB.putFile = (id, blob) => run('files', 'readwrite', s => s.put(blob, id));
  LIB.delFile = id => run('files', 'readwrite', s => s.delete(id));
  LIB.getCover = id => run('covers', 'readonly', s => s.get(id));
  LIB.putCover = (id, blob) => run('covers', 'readwrite', s => s.put(blob, id));
  LIB.removeBook = async id => {
    await run('books', 'readwrite', s => s.delete(id));
    await run('files', 'readwrite', s => s.delete(id));
    await run('covers', 'readwrite', s => s.delete(id));
  };

  LIB.fingerprint = async buf => {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
    return [...h].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
  };

  LIB.space = async () => {
    const out = { used: 0, quota: 0, persisted: false };
    try {
      if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); out.used = e.usage || 0; out.quota = e.quota || 0; }
      if (navigator.storage && navigator.storage.persisted) out.persisted = await navigator.storage.persisted();
    } catch { /* not supported */ }
    return out;
  };
  LIB.keepStorage = async () => {
    try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch { /* ignore */ }
    return false;
  };

  LIB.fmtSize = b => (b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB');
  /** PDF and comics know their real page count (EPUB "pages" are chapters) – used by the reading log */
  LIB.pagedFormat = f => f === 'pdf' || f === 'cbz';
})(window.LIB);
