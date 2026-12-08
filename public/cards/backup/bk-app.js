/*
 * ============================================================================
 *  bk-app.js – Backup: all Cardex data of THIS device in one file (load last)
 * ============================================================================
 *  Cardex keeps data in two places in the browser:
 *    localStorage  small things: settings, Study Timer, Checklists, Notes, Habits … (keys "hub:…")
 *    IndexedDB     bigger things: Quiz Trainer quizzes ("quiz-trainer") and the
 *                  Library ("card-hub-library": book records, covers and the book files)
 *
 *  EXPORT  → card-hub-backup-YYYY-MM-DD.json
 *    { app: 'Cardex backup', version: 1, created, device, withBooks,
 *      local: { key: value },
 *      idb: { 'quiz-trainer': { kv: [[key, value]] },
 *             'card-hub-library': { books: [[key, value]], covers: [[key, dataURL]], files: [[key, dataURL]] } } }
 *    Book FILES are optional (they can be large); covers and reading progress are always in.
 *    NEVER in a backup: the GitHub token (hub:syncToken) and the Reminders device secret
 *    (hub:rmDevice, hub:rmHelper), the Couple key (hub:couple) and the movie data keys (hub:mvKeys,
 *    hub:rec:moviekeys) – so a backup file can't be used to reach your GitHub, reminders or partner.
 *
 *  RESTORE ← a backup file
 *    1. shows what is inside and asks you to confirm
 *    2. first downloads a safety copy of the data you have NOW (without book files)
 *    3. writes every key and record from the file back (things not in the file stay as they are)
 *    4. reloads. If GitHub Sync is on, the cards then sync as usual (newest change wins).
 *
 *  exportData(withBooks) · restore(file) · readIdb(name) · writeIdb(name, stores, data)
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('backup');
  const root = $('#bk');
  const NEVER = ['hub:syncToken', 'hub:rmDevice', 'hub:rmHelper', 'hub:couple', 'hub:mvKeys', 'hub:rec:moviekeys', 'hub:pcKey', 'hub:libHelper', 'hub:vaultLock', 'hub:vaultSealed', 'hub:vaultSeen', 'hub:ghTrafficToken', 'hub:statsKey'];   // 🔐 keys never go into a backup file
  const DBS = { 'quiz-trainer': { version: 1, stores: ['kv'] }, 'card-hub-library': { version: 1, stores: ['books', 'files', 'covers'] } };
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const size = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';

  /* ------------------------------ IndexedDB ------------------------------- */
  const openDb = (name, create) => new Promise(resolve => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    const spec = DBS[name]; let made = false;
    const req = create ? indexedDB.open(name, spec.version) : indexedDB.open(name);
    req.onupgradeneeded = () => {
      if (!create) { made = true; req.transaction.abort(); return; }    // reading must not create an empty database
      spec.stores.forEach(s => { if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s); });
    };
    req.onsuccess = () => resolve(made ? null : req.result);
    req.onerror = () => resolve(null);
  });
  /** every [key, value] of a store */
  const entries = (db, store) => new Promise(resolve => {
    if (!db.objectStoreNames.contains(store)) return resolve([]);
    const out = [], req = db.transaction(store, 'readonly').objectStore(store).openCursor();
    req.onsuccess = () => { const c = req.result; if (c) { out.push([c.key, c.value]); c.continue(); } else resolve(out); };
    req.onerror = () => resolve(out);
  });
  const blobToData = b => new Promise(resolve => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => resolve(null); r.readAsDataURL(b); });
  function dataToBlob(d) {
    const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(String(d || ''));
    if (!m) return null;
    const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
    const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: m[1] || 'application/octet-stream' });
  }

  async function readIdb(withBooks) {
    const out = {};
    const qt = await openDb('quiz-trainer');
    if (qt) { out['quiz-trainer'] = { kv: await entries(qt, 'kv') }; qt.close(); }
    const lib = await openDb('card-hub-library');
    if (lib) {
      const conv = async list => (await Promise.all(list.map(async ([k, v]) => [k, v instanceof Blob ? await blobToData(v) : v]))).filter(x => x[1]);
      out['card-hub-library'] = { books: await entries(lib, 'books'), covers: await conv(await entries(lib, 'covers')) };
      if (withBooks) out['card-hub-library'].files = await conv(await entries(lib, 'files'));
      lib.close();
    }
    return out;
  }

  function readLocal() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if ((k.startsWith('hub:') || k.startsWith('qt:')) && !NEVER.includes(k)) out[k] = localStorage.getItem(k);
    }
    return out;
  }

  async function exportData(withBooks, name) {
    const data = { app: 'Cardex backup', version: 1, created: new Date().toISOString(), device: navigator.userAgent.slice(0, 120), withBooks: !!withBooks, local: readLocal(), idb: await readIdb(withBooks) };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = name || `card-hub-backup-${HUB.data.dayKey()}.json`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return blob.size;
  }

  /* -------------------------------- screen -------------------------------- */
  async function draw() {
    root.textContent = '';
    const last = HUB.store.get('lastBackup', 0);
    const days = last ? Math.floor((Date.now() - last) / 86400000) : null;
    const info = el('div', 'panel bk-state ' + (days === null || days > 30 ? 'warn' : 'ok'));
    info.append(el('h2', '', days === null ? '⚠ No backup made on this device yet' : days === 0 ? '✅ Backed up today' : `${days > 30 ? '⚠' : '✅'} Last backup ${days} day${days === 1 ? '' : 's'} ago`));
    info.append(el('p', 'muted small', 'GitHub Sync already keeps most cards safe. A backup file is an extra copy you keep yourself – also of things that never sync, like Library book files and settings.'));
    root.append(info);

    // what is on this device
    const local = readLocal(), idb = await readIdb(false);
    let books = 0, files = 0, fileBytes = 0;
    const lib = await openDb('card-hub-library');
    if (lib) {
      books = (await entries(lib, 'books')).filter(([, v]) => v && !v.deleted).length;
      const fl = await entries(lib, 'files'); files = fl.length; fileBytes = fl.reduce((a, [, b]) => a + (b && b.size || 0), 0);
      lib.close();
    }
    const quizzes = ((idb['quiz-trainer'] || {}).kv || []).filter(([k]) => String(k).startsWith('quiz:')).length;
    const st = el('div', 'stats');
    [[Object.keys(local).length, 'settings & card data'], [quizzes, 'quizzes'], [books, 'books & series'], [files ? `${files} · ${size(fileBytes)}` : '0', 'book files on this device']]
      .forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', String(v)), el('span', '', k)); st.append(s); });
    root.append(st);

    const ex = el('div', 'panel'); ex.append(el('h2', '', '⇩ Make a backup'));
    const wb = el('label', 'tgl'); const wbc = el('input'); wbc.type = 'checkbox'; wbc.checked = fileBytes < 50 * 1048576;
    wb.append(wbc, el('span', '', `Include the book files (${size(fileBytes || 0)})`)); ex.append(wb);
    ex.append(el('p', 'muted small', 'Without book files the backup is small. Book records, covers and reading progress are always included. Your GitHub token is never included.'));
    ex.append(btn('⇩ Download backup', 'primary big', async e => {
      e.target.disabled = true; e.target.textContent = 'Preparing…';
      try { const n = await exportData(wbc.checked); HUB.store.set('lastBackup', Date.now()); HUB.toast(`Backup saved (${size(n)})`); } catch (err) { HUB.toast('Backup failed: ' + err.message); }
      draw();
    }));
    root.append(ex);

    const re = el('div', 'panel'); re.append(el('h2', '', '⇧ Restore from a backup'));
    re.append(el('p', 'muted small', 'Puts the data from a backup file back on this device. A safety copy of what you have now is downloaded first.'));
    const fi = el('input'); fi.type = 'file'; fi.accept = '.json,application/json'; fi.id = 'restoreFile'; fi.setAttribute('aria-label', 'Backup file');
    fi.onchange = () => { if (fi.files[0]) restore(fi.files[0]); fi.value = ''; };
    re.append(fi);
    root.append(re);
    root.append(el('p', 'muted small', 'Tip: keep your backup in iCloud Drive, OneDrive or on a USB stick. On iPhone the file goes to “Files › Downloads”.'));
  }

  async function restore(file) {
    let data;
    try { data = JSON.parse(await file.text()); } catch { HUB.toast('This is not a Cardex backup file'); return; }
    if (!data || !['Cardex backup', 'Card Hub backup'].includes(data.app) || typeof data.local !== 'object') { HUB.toast('This is not a Cardex backup file'); return; }
    const L = data.idb && data.idb['card-hub-library'] || {}, Q = data.idb && data.idb['quiz-trainer'] || {};
    const msg = `Restore the backup from ${new Date(data.created).toLocaleString()}?\n\n` +
      `• ${Object.keys(data.local).length} settings / card data\n• ${(Q.kv || []).filter(([k]) => String(k).startsWith('quiz:')).length} quizzes\n` +
      `• ${(L.books || []).length} books/series${(L.files || []).length ? `, ${(L.files || []).length} book files` : ''}\n\n` +
      'A safety copy of your current data is downloaded first.';
    if (!confirm(msg)) return;
    try {
      await exportData(false, `card-hub-before-restore-${HUB.data.dayKey()}.json`);
      Object.entries(data.local).forEach(([k, v]) => {
        if ((k.startsWith('hub:') || k.startsWith('qt:')) && !NEVER.includes(k) && typeof v === 'string') localStorage.setItem(k, v);
      });
      if (Q.kv) await writeIdb('quiz-trainer', { kv: Q.kv });
      if (L.books || L.covers || L.files) await writeIdb('card-hub-library', {
        books: L.books || [],
        covers: (L.covers || []).map(([k, v]) => [k, dataToBlob(v)]).filter(x => x[1]),
        files: (L.files || []).map(([k, v]) => [k, dataToBlob(v)]).filter(x => x[1])
      });
      HUB.toast('Backup restored – reloading…');
      setTimeout(() => location.reload(), 1200);
    } catch (err) { HUB.toast('Restore failed: ' + err.message); }
  }

  async function writeIdb(name, stores) {
    const db = await openDb(name, true);
    if (!db) throw new Error('the browser database is not available');
    await new Promise((resolve, reject) => {
      const names = Object.keys(stores).filter(s => db.objectStoreNames.contains(s) && stores[s].length);
      if (!names.length) return resolve();
      const tx = db.transaction(names, 'readwrite');
      names.forEach(s => stores[s].forEach(([k, v]) => tx.objectStore(s).put(v, k)));
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
    });
    db.close();
  }

  draw();
  window.BK = { exportData, readLocal, readIdb };
})();
