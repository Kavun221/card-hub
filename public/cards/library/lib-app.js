/*
 * ============================================================================
 *  lib-app.js – the Library screen. Loaded last.
 * ============================================================================
 *  Tabs
 *    My library  "Continue reading" row, filters (All / Books / Comics / Finished /
 *                Not on this device), search, sort, the cover grid. Tap a book → details.
 *    Get books   search a source and "+ Add" a book (downloaded to THIS device).
 *    Sources     your source extensions: turn on/off, add an OPDS catalog, logins.
 *  Functions
 *    drawShelf()        the cover grid + Continue reading
 *    coverEl(book)      a cover picture, or a generated cover with the title if there is none
 *    showBook(book)     the details sheet: Read / Continue, finished, keep a copy in sync,
 *                       edit details, add to a series, remove from this device / everywhere
 *    showSeries(series) a SERIES page: all chapters in one list, continue, + Add chapters,
 *                       read/unread, rename, remove, keep copies in sync (lib-series.js)
 *    readChapter(series, i)  opens a chapter; the reader goes on to the next one
 *    readBook(book)     opens the reader and saves progress as you read (→ sync)
 *    importFiles(list)  import EPUB/PDF/CBZ/TXT files
 *    drawGet()          Get books tab;  addResult(r)  download + import one search result
 *    drawSources()      Sources tab; testSource(url)  checks that an address is an OPDS catalog
 *    drawSpace()        storage meter (used / available, "keep my library on this device")
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('library');
  let tab = 'shelf', filter = HUB.store.get('libFilter', 'all'), sort = HUB.store.get('libSort', 'recent'), query = '';
  const coverUrls = new Map();

  /* --------------------------------- shelves --------------------------------- */
  async function books() { return (await LIB.allBooks()).filter(b => !b.deleted); }
  // "not on this device": a book without its file, or a series with a chapter missing here
  const notHere = b => (LIB.isSeries(b) ? b.chapters.some(c => !c.hasFile) : !b.hasFile);
  const matches = (b, k) => k === 'all' || (k === 'finished' ? b.finished : k === 'missing' ? notHere(b) : b.kind === k);

  async function coverEl(b) {
    const box = el('div', 'cover');
    let blob = b.hasCover ? await LIB.getCover(b.id) : null;
    if (blob) {
      if (!coverUrls.has(b.id)) coverUrls.set(b.id, URL.createObjectURL(blob));
      const img = el('img'); img.src = coverUrls.get(b.id); img.alt = ''; img.loading = 'lazy'; box.append(img);
    } else {
      // generated cover: colour from the title, title + author written on it
      let h = 0; for (const c of String(b.title)) h = (h * 31 + c.charCodeAt(0)) % 360;
      box.classList.add('gen'); box.style.setProperty('--h', h);
      box.append(el('div', 'gen-t', b.title || 'Untitled'), el('div', 'gen-a', b.author || ''));
    }
    if (b.kind === 'comic') box.append(el('span', 'tag comic', 'COMIC'));
    if (b.finished) box.append(el('span', 'tag done', '✓'));
    if (LIB.isSeries(b)) box.append(el('span', 'tag series', `${b.chapters.length} ch.`));
    else if (!b.hasFile) box.append(el('span', 'tag cloud', b.inRepo ? '☁ in sync' : '☁ not here'));
    if (b.percent > 0 && !b.finished) { const bar = el('div', 'pbar'); const f = el('div'); f.style.width = Math.min(100, b.percent) + '%'; bar.append(f); box.append(bar); }
    return box;
  }

  async function tile(b) {
    const t = el('button', 'tile'); t.type = 'button';
    t.append(await coverEl(b), el('div', 'tile-t', b.title || 'Untitled'), el('div', 'tile-a', b.author || (b.kind === 'comic' ? 'Comic' : '')));
    t.onclick = () => showBook(b);
    return t;
  }

  async function drawShelf() {
    const all = await books();
    const v = $('#tabShelf'); v.textContent = '';
    // continue reading
    const cont = all.filter(b => b.percent > 0 && !b.finished).sort((a, c) => (c.lastRead || 0) - (a.lastRead || 0)).slice(0, 12);
    if (cont.length) {
      v.append(el('h2', 'sec', 'Continue reading'));
      const row = el('div', 'row-scroll');
      for (const b of cont) row.append(await tile(b));
      v.append(row);
    }
    // toolbar
    const bar = el('div', 'toolbar');
    const chips = el('div', 'chips');
    [['all', 'All'], ['book', 'Books'], ['comic', 'Comics'], ['finished', 'Finished'], ['missing', 'Not on this device']].forEach(([k, label]) => {
      const n = all.filter(b => matches(b, k)).length;
      const c = el('button', 'chip' + (filter === k ? ' on' : ''), `${label} ${n}`); c.type = 'button';
      c.onclick = () => { filter = k; HUB.store.set('libFilter', k); drawShelf(); };
      chips.append(c);
    });
    const search = el('input', 'search'); search.type = 'search'; search.placeholder = 'Search title or author'; search.value = query;
    search.oninput = () => { query = search.value; drawGrid(all); };
    const so = el('select', 'sort');
    [['recent', 'Recently read'], ['added', 'Recently added'], ['title', 'Title'], ['author', 'Author']].forEach(([k, t]) => so.append(new Option(t, k)));
    so.value = sort; so.onchange = () => { sort = so.value; HUB.store.set('libSort', sort); drawGrid(all); };
    const imp = el('button', 'btn primary', '+ Import files'); imp.type = 'button'; imp.onclick = () => $('#fileIn').click();
    const ser = el('button', 'btn', '+ New series'); ser.type = 'button'; ser.onclick = newSeries;
    bar.append(chips, el('div', 'tb-right'));
    bar.lastChild.append(search, so, ser, imp);
    v.append(bar);
    if (HUB.sync.isOn()) {      // the same choice as on Get books: send new books to the sync repo so the phone gets them
      const keep = el('label', 'switch-row inline'); const kc = el('input'); kc.type = 'checkbox'; kc.checked = HUB.store.get('libKeepRepo', true);
      kc.onchange = () => HUB.store.set('libKeepRepo', kc.checked);
      keep.append(kc, el('span', '', `Imported books (≤ ${LIB.fmtSize(LIB.REPO_MAX)}) also go to my sync repository, so my other devices can download them`));
      v.append(keep);
    }
    const grid = el('div', 'grid'); grid.id = 'grid';
    v.append(grid);
    drawGrid(all);
  }

  async function drawGrid(all) {
    const grid = $('#grid'); if (!grid) return;
    const q = query.trim().toLowerCase();
    let list = all.filter(b => matches(b, filter))
      .filter(b => !q || `${b.title} ${b.author}`.toLowerCase().includes(q));
    const by = { recent: (a, c) => (c.lastRead || c.added || 0) - (a.lastRead || a.added || 0), added: (a, c) => (c.added || 0) - (a.added || 0),
      title: (a, c) => String(a.title).localeCompare(String(c.title)), author: (a, c) => String(a.author).localeCompare(String(c.author)) }[sort];
    list = list.sort(by);
    grid.textContent = '';
    if (!all.length) {
      const e = el('div', 'empty');
      e.append(el('div', 'empty-i', '📚'), el('h2', '', 'Your shelves are empty'), el('p', '', 'Import EPUB, PDF, CBZ or TXT files, or find free books under “Get books”.'));
      const b = el('button', 'btn primary', '+ Import files'); b.type = 'button'; b.onclick = () => $('#fileIn').click(); e.append(b);
      grid.append(e); return;
    }
    if (!list.length) { grid.append(el('p', 'muted', 'Nothing here.')); return; }
    for (const b of list) grid.append(await tile(b));
  }

  /* ------------------------------ book details ------------------------------- */
  async function showBook(b) {
    b = (await LIB.getBook(b.id)) || b;
    if (LIB.isSeries(b)) return showSeries(b);
    const d = $('#sheet'); const body = $('#sheetBody'); body.textContent = '';
    const top = el('div', 'sh-top');
    top.append(await coverEl(b));
    const info = el('div', 'sh-info');
    info.append(el('h2', '', b.title || 'Untitled'), el('div', 'muted', [b.author, b.year, b.lang && b.lang.toUpperCase()].filter(Boolean).join(' · ')),
      el('div', 'muted small', `${b.format.toUpperCase()}${b.pages ? ' · ' + b.pages + (b.format === 'epub' ? ' chapters' : ' pages') : ''}${b.size ? ' · ' + LIB.fmtSize(b.size) : ''} · ${b.source || ''}`));
    if (b.percent > 0) { const p = el('div', 'sh-prog'); const bar = el('div', 'pbar big'); const f = el('div'); f.style.width = Math.min(100, b.percent) + '%'; bar.append(f); p.append(bar, el('span', '', b.finished ? 'Finished ✓' : Math.round(b.percent) + '% read')); info.append(p); }
    top.append(info); body.append(top);

    const acts = el('div', 'sh-acts');
    const btn = (text, cls, fn) => { const x = el('button', 'btn ' + (cls || ''), text); x.type = 'button'; x.onclick = fn; acts.append(x); return x; };
    if (b.hasFile) btn(b.percent > 0 && !b.finished ? 'Continue reading ▶' : 'Read ▶', 'primary big', () => { d.close(); readBook(b); });
    else if (b.inRepo && HUB.sync.isOn()) btn('☁ Download from my sync', 'primary big', async e => { e.target.disabled = true; e.target.textContent = 'Downloading…'; try { await LIB.fetchFromSync(b); HUB.toast('Downloaded to this device'); showBook(b); refresh(); } catch (err) { HUB.toast(err.message); e.target.disabled = false; e.target.textContent = '☁ Download from my sync'; } });
    else { btn('Import the file on this device', 'primary big', () => { d.close(); $('#fileIn').click(); }); body.append(el('p', 'note', 'This book is in your library on another device. Import the same file here (for example from iCloud Drive or OneDrive) – your reading position is picked up automatically.')); }
    btn(b.finished ? 'Mark as not finished' : 'Mark as finished ✓', '', async () => { b.finished = !b.finished; if (b.finished) { b.percent = 100; b.finishedAt = Date.now(); } else b.finishedAt = null; b.updated = Date.now(); await LIB.putBook(b); LIB.syncSoon(); showBook(b); refresh(); });
    body.append(acts);

    // keep a copy in the repository (small books only)
    if (HUB.sync.isOn() && (b.hasFile || b.inRepo)) {
      const l = el('label', 'switch-row'); const c = el('input'); c.type = 'checkbox'; c.checked = !!b.inRepo;
      const tooBig = (b.size || 0) > LIB.REPO_MAX;
      c.disabled = tooBig && !b.inRepo;
      l.append(c, el('span', '', tooBig ? `Keep a copy in my sync repository – too big (max ${LIB.fmtSize(LIB.REPO_MAX)}); copy it to your phone via Files instead` : 'Keep a copy in my sync repository, so my other devices can download it'));
      c.onchange = async () => { b.inRepo = c.checked; b.updated = Date.now(); await LIB.putBook(b); LIB.syncSoon(); HUB.toast(c.checked ? 'The copy uploads in a moment' : 'The copy will be removed from the repository'); };
      body.append(l);
    }

    const more = el('div', 'sh-more');
    const small = (text, fn, danger) => { const x = el('button', 'link' + (danger ? ' danger' : ''), text); x.type = 'button'; x.onclick = fn; more.append(x); };
    small('Edit details', () => editBook(b));
    if (b.hasFile) small('Add to a series (as a chapter)…', () => pickSeries(b));
    if (b.hasFile) small('Save a copy of the file', async () => { const f = await LIB.getFile(b.id); const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = `${(b.title || 'book').replace(/[\\/:*?"<>|]+/g, ' ')}.${b.format}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
    if (b.hasFile) small('Remove from this device (keep progress)', async () => { if (!confirm('Remove the file from this device? Your progress stays, and you can download or import it again.')) return; await LIB.delFile(b.id); b.hasFile = false; await LIB.putBook(b); d.close(); refresh(); });
    small('Remove from my library everywhere', async () => { if (!confirm(`Remove “${b.title}” from your library on ALL your devices? Progress is deleted too.`)) return; await LIB.forgetEverywhere(b); d.close(); refresh(); }, true);
    body.append(more);
    if (!d.open) d.showModal();
  }

  /* ---------------------------------- series --------------------------------- */
  const keepRepoDefault = () => HUB.sync.isOn() && HUB.store.get('libKeepRepo', true);
  // a hidden file picker for chapters (PDF, CBZ, EPUB, TXT or page pictures)
  function pickChapterFiles(onFiles) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true;
    inp.accept = '.pdf,.cbz,.zip,.epub,.txt,image/*,application/pdf,application/epub+zip';
    inp.onchange = () => { if (inp.files.length) onFiles([...inp.files]); };
    inp.click();
  }
  async function newSeries() {
    const name = prompt('Name of the series (e.g. the comic or manga title)');
    if (!name || !name.trim()) return;
    const s = await LIB.newSeries(name.trim(), 'comic');
    LIB.syncSoon(); refresh(); showSeries(s);
    HUB.toast('Series created – press “+ Add chapters”');
  }
  async function addChaptersTo(series, files) {
    await LIB.keepStorage();
    try {
      const r = await LIB.addChapters(series, files, { inRepo: keepRepoDefault(), onStep: (i, n, name) => HUB.toast(`Adding ${i}/${n}: ${name}`) });
      HUB.toast(r.added ? `${r.added} chapter${r.added > 1 ? 's' : ''} added` + (r.attached ? `, ${r.attached} already there` : '') : `${r.attached} chapter file${r.attached > 1 ? 's' : ''} now on this device`);
      LIB.syncSoon(); refresh(); showSeries(r.series);
    } catch (e) { HUB.toast('⚠ ' + e.message); }
  }
  async function pickSeries(book) {
    const all = (await books()).filter(LIB.isSeries);
    const body = $('#sheetBody'); body.textContent = '';
    body.append(el('h2', '', 'Add to a series'), el('p', 'muted small', `“${book.title}” becomes a chapter of the series, with its reading progress. It no longer shows as a separate book.`));
    const sel = el('select'); all.forEach(x => sel.append(new Option(x.title, x.id))); sel.append(new Option('+ New series…', '__new'));
    const l = el('label', 'fld'); l.append(el('span', '', 'Series'), sel); body.append(l);
    const ok = el('button', 'btn primary', 'Add'); ok.type = 'button';
    ok.onclick = async () => {
      let target = all.find(x => x.id === sel.value);
      if (!target) { const n = prompt('Name of the new series', book.title.replace(/[\s._-]*(chapter|ch|kap)?[\s._-]*\d+(\.\d+)?$/i, '').trim() || book.title); if (!n) return; target = await LIB.newSeries(n.trim(), book.kind); }
      ok.disabled = true;
      try { const s2 = await LIB.moveBookToSeries(book, target); LIB.syncSoon(); refresh(); showSeries(s2); }
      catch (e) { HUB.toast('⚠ ' + e.message); ok.disabled = false; }
    };
    const cancel = el('button', 'btn', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => showBook(book);
    const r = el('div', 'sh-acts'); r.append(ok, cancel); body.append(r);
  }

  /** The series page: every chapter in one list. */
  async function showSeries(sr) {
    sr = (await LIB.getBook(sr.id)) || sr;
    const d = $('#sheet'); const body = $('#sheetBody'); body.textContent = '';
    const chs = sr.chapters, read = chs.filter(c => c.read).length;
    const curIdx = sr.pos ? chs.findIndex(c => c.id === sr.pos.ch) : -1;
    const top = el('div', 'sh-top'); top.append(await coverEl(sr));
    const info = el('div', 'sh-info');
    info.append(el('h2', '', sr.title || 'Untitled'), el('div', 'muted', [sr.author, sr.kind === 'comic' ? 'Comic / manga series' : 'Book series'].filter(Boolean).join(' · ')),
      el('div', 'muted small', `${chs.length} chapter${chs.length === 1 ? '' : 's'} · ${read} read`));
    if (sr.percent > 0) { const p = el('div', 'sh-prog'); const bar = el('div', 'pbar big'); const f = el('div'); f.style.width = Math.min(100, sr.percent) + '%'; bar.append(f); p.append(bar, el('span', '', sr.finished ? 'Finished ✓' : Math.round(sr.percent) + '%')); info.append(p); }
    top.append(info); body.append(top);

    const acts = el('div', 'sh-acts');
    const btn = (text, cls, fn) => { const x = el('button', 'btn ' + (cls || ''), text); x.type = 'button'; x.onclick = fn; acts.append(x); return x; };
    // continue = the chapter you were in, otherwise the first unread one
    const nextUnread = chs.findIndex((c, k) => k > curIdx && !c.read);
    const startIdx = curIdx >= 0 && !chs[curIdx].read ? curIdx : nextUnread >= 0 ? nextUnread : Math.max(0, chs.findIndex(c => !c.read));
    if (chs.length) btn((curIdx >= 0 ? 'Continue: ' : 'Start: ') + (chs[startIdx] ? chs[startIdx].title : ''), 'primary big', () => { d.close(); readChapter(sr, startIdx); });
    btn('+ Add chapters', chs.length ? '' : 'primary big', () => pickChapterFiles(files => addChaptersTo(sr, files)));
    if (chs.length) btn(read === chs.length ? 'Mark all unread' : 'Mark all read ✓', '', async () => {
      const all = read !== chs.length; chs.forEach(c => { c.read = all; }); sr.finished = all; if (!all) sr.pos = null;
      sr.percent = all ? 100 : 0; sr.updated = Date.now(); await LIB.putBook(sr); LIB.syncSoon(); showSeries(sr); refresh();
    });
    body.append(acts);
    body.append(el('p', 'muted small', 'Add chapter files you downloaded: PDF, CBZ, EPUB – or select all page pictures of one chapter (JPG/PNG/WEBP) and they become one chapter. Chapters are sorted by the number in the file name.'));

    // the chapter list
    const list = el('div', 'chlist');
    chs.forEach((c, i) => {
      const row = el('div', 'chrow' + (i === curIdx ? ' cur' : '') + (c.read ? ' read' : ''));
      const open = el('button', 'ch-open'); open.type = 'button';
      open.append(el('span', 'ch-mark', i === curIdx ? '▶' : c.read ? '✓' : ''), el('span', 'ch-t', c.title), el('span', 'ch-m', c.hasFile ? `${c.format.toUpperCase()} · ${c.pages || '?'} p.` : c.inRepo && HUB.sync.isOn() ? '☁ in sync' : '☁ not here'));
      open.onclick = async () => {
        if (c.hasFile) { d.close(); readChapter(sr, i); return; }
        if (c.inRepo && HUB.sync.isOn()) { HUB.toast('Downloading…'); try { await LIB.fetchChapterFromSync(sr, c); d.close(); readChapter(sr, i); } catch (e) { HUB.toast(e.message); } return; }
        HUB.toast('This chapter is on another device – add the same file here with “+ Add chapters”');
      };
      const mk = (t, title, fn) => { const b = el('button', 'ch-x', t); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.onclick = fn; return b; };
      const save = async () => { sr.percent = LIB.seriesProgress(sr); sr.finished = chs.length > 0 && chs.every(x => x.read); sr.updated = Date.now(); await LIB.putBook(sr); LIB.syncSoon(); showSeries(sr); refresh(); };
      row.append(open,
        mk(c.read ? '↺' : '✓', c.read ? 'Mark as unread' : 'Mark as read', () => { c.read = !c.read; save(); }),
        mk('✎', 'Rename', () => { const t = prompt('Chapter name', c.title); if (t && t.trim()) { c.title = t.trim().slice(0, 120); const n = LIB.chapterNum(t); if (n !== null) c.num = n; save(); } }),
        mk('✕', 'Remove chapter', async () => { if (!confirm(`Remove “${c.title}” from this series on all your devices?`)) return; await LIB.removeChapter(sr, c.id); LIB.syncSoon(); showSeries(sr); refresh(); }));
      list.append(row);
    });
    if (!chs.length) list.append(el('p', 'muted', 'No chapters yet.'));
    body.append(list);

    if (HUB.sync.isOn() && chs.length) {
      const l = el('label', 'switch-row'); const c = el('input'); c.type = 'checkbox';
      const small = chs.filter(x => (x.size || 0) <= LIB.REPO_MAX);
      c.checked = small.length > 0 && small.every(x => x.inRepo);
      l.append(c, el('span', '', `Keep copies of the chapters in my sync repository (each ≤ ${LIB.fmtSize(LIB.REPO_MAX)}), so my other devices can download them`));
      c.onchange = async () => { small.forEach(x => { x.inRepo = c.checked; }); sr.updated = Date.now(); await LIB.putBook(sr); LIB.syncSoon(); HUB.toast(c.checked ? 'Copies upload in a moment' : 'Copies will be removed from the repository'); };
      body.append(l);
    }
    const more = el('div', 'sh-more');
    const link = (text, fn, danger) => { const x = el('button', 'link' + (danger ? ' danger' : ''), text); x.type = 'button'; x.onclick = fn; more.append(x); };
    link('Edit details', () => editBook(sr));
    if (chs.some(c => c.hasFile)) link('Remove chapter files from this device (keep progress)', async () => {
      if (!confirm('Remove all chapter files from this device? Progress stays; download or add them again later.')) return;
      for (const c of chs) { if (c.hasFile) { await LIB.delFile(c.id); c.hasFile = false; c.fileSynced = false; } }
      await LIB.putBook(sr); showSeries(sr); refresh();
    });
    link('Remove this series everywhere', async () => { if (!confirm(`Remove the series “${sr.title}” and all its chapters from ALL your devices?`)) return; await LIB.forgetEverywhere(sr); d.close(); refresh(); }, true);
    body.append(more);
    if (!d.open) d.showModal();
  }

  function editBook(b) {
    const body = $('#sheetBody'); body.textContent = '';
    body.append(el('h2', '', 'Edit details'));
    const f = (label, key) => { const l = el('label', 'fld'); const i = el('input'); i.value = b[key] || ''; i.dataset.k = key; l.append(el('span', '', label), i); body.append(l); return i; };
    const inputs = [f('Title', 'title'), f('Author', 'author'), f('Year', 'year'), f('Language', 'lang')];
    const kind = el('select'); kind.append(new Option('Book', 'book'), new Option('Comic / manga', 'comic')); kind.value = b.kind;
    const lk = el('label', 'fld'); lk.append(el('span', '', 'Shelf'), kind); body.append(lk);
    const save = el('button', 'btn primary', 'Save'); save.type = 'button';
    save.onclick = async () => { inputs.forEach(i => { b[i.dataset.k] = i.value.trim().slice(0, 200); }); b.kind = kind.value; b.updated = Date.now(); await LIB.putBook(b); LIB.syncSoon(); refresh(); showBook(b); };
    const cancel = el('button', 'btn', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => showBook(b);
    const r = el('div', 'sh-acts'); r.append(save, cancel); body.append(r);
  }

  /* --------------------------- reading a series chapter ----------------------- */
  async function readChapter(sr, i) {
    await LIB.reader.flush();                                  // save the chapter we leave (marks it read)
    sr = (await LIB.getBook(sr.id)) || sr;
    const c = sr.chapters[i];
    if (!c) return;
    const blob = c.hasFile ? await LIB.getFile(c.id) : null;
    if (!blob) { HUB.toast(`${c.title} is not on this device`); if (!LIB.reader.isOpen()) showSeries(sr); return; }
    const pos = sr.pos && sr.pos.ch === c.id ? sr.pos.pos : null;
    // the reader gets the chapter like a book; dir/mode belong to the whole series
    const asBook = { id: c.id, title: `${sr.title} · ${c.title}`, format: c.format, kind: sr.kind, pos, dir: sr.dir, mode: sr.mode, layout: sr.layout };
    LIB.reader.open(asBook, blob, {
      chapters: { list: sr.chapters.map(x => ({ title: x.title, read: x.read })), index: i, onPick: j => readChapter(sr, j) },
      onProgress: async st => {
        const cur = (await LIB.getBook(sr.id)) || sr;
        const ch = cur.chapters.find(x => x.id === c.id); if (!ch) return;
        if (st.atEnd) ch.read = true;
        if (window.RG) RG.track({ id: c.id, title: `${sr.title} · ${c.title}` }, st.percent, LIB.pagedFormat(c.format) ? c.pages : 0);   // reading log (Reading goals card)
        cur.pos = { ch: c.id, pos: st.pos };
        cur.percent = LIB.seriesProgress(cur, c.id, st.atEnd ? 100 : st.percent);
        cur.finished = cur.chapters.every(x => x.read);
        if (cur.finished && !cur.finishedAt) cur.finishedAt = Date.now();
        cur.lastRead = Date.now(); cur.updated = Date.now();
        await LIB.putBook(cur); Object.assign(sr, cur);
        LIB.syncSoon();
      },
      onChangeBookSettings: async chg => { const cur = (await LIB.getBook(sr.id)) || sr; Object.assign(cur, chg, { updated: Date.now() }); await LIB.putBook(cur); Object.assign(sr, cur); LIB.syncSoon(); },
      onClose: () => { refresh(); LIB.syncNow(); }
    });
  }

  /* ---------------------------------- reading -------------------------------- */
  async function readBook(b) {
    const blob = await LIB.getFile(b.id);
    if (!blob) { HUB.toast('The file is not on this device'); return; }
    LIB.reader.open(b, blob, {
      onProgress: async s => {
        const cur = (await LIB.getBook(b.id)) || b;
        if (window.RG) RG.track(cur, s.percent, LIB.pagedFormat(cur.format) ? cur.pages : 0);   // reading log (Reading goals card)
        cur.pos = s.pos; cur.percent = Math.round(s.percent * 10) / 10; cur.lastRead = Date.now(); cur.updated = Date.now();
        if (s.atEnd && !cur.finished) { cur.finished = true; cur.percent = 100; cur.finishedAt = Date.now(); }
        await LIB.putBook(cur); Object.assign(b, cur);
        LIB.syncSoon();
      },
      onChangeBookSettings: async ch => { const cur = (await LIB.getBook(b.id)) || b; Object.assign(cur, ch, { updated: Date.now() }); await LIB.putBook(cur); Object.assign(b, cur); LIB.syncSoon(); },
      onClose: () => { refresh(); LIB.syncNow(); }
    });
  }

  /* ---------------------------------- import --------------------------------- */
  async function importFiles(list, hints) {
    const files = await LIB.groupImports(list);          // selected page pictures become ONE comic (CBZ)
    if (!files.length) return 0;
    await LIB.keepStorage();
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      HUB.toast(`Importing ${i + 1}/${files.length}: ${files[i].name}`);
      try {
        const { book } = await LIB.importFile(files[i], hints || {});
        if (hints && hints.inRepo && book.size <= LIB.REPO_MAX) { book.inRepo = true; book.updated = Date.now(); await LIB.putBook(book); }
        ok++;
      } catch (e) { HUB.toast(e.message); await new Promise(r => setTimeout(r, 1800)); }
    }
    if (ok) { HUB.toast(`${ok} added to your library`); LIB.syncSoon(); refresh(); }
    return ok;
  }

  /* --------------------------------- get books ------------------------------- */
  let getState = { src: null, q: '', items: [], next: null, stack: [] };
  function drawGet() {
    const v = $('#tabGet'); v.textContent = '';
    const srcs = LIB.sources().filter(s => s.enabled);
    if (!srcs.length) { v.append(el('p', 'muted', 'No sources are switched on – go to Sources.')); return; }
    if (!getState.src || !srcs.some(s => s.id === getState.src)) getState.src = srcs[0].id;
    const bar = el('div', 'toolbar');
    const sel = el('select'); srcs.forEach(s => sel.append(new Option(s.name, s.id))); sel.value = getState.src;
    const inp = el('input', 'search'); inp.type = 'search'; inp.placeholder = 'Search title or author (empty = browse / popular)'; inp.value = getState.q;
    const go = el('button', 'btn primary', 'Search'); go.type = 'button';
    const keep = el('label', 'switch-row inline'); const kc = el('input'); kc.type = 'checkbox'; kc.checked = HUB.store.get('libKeepRepo', true) && HUB.sync.isOn(); kc.disabled = !HUB.sync.isOn();
    kc.onchange = () => HUB.store.set('libKeepRepo', kc.checked);
    keep.append(kc, el('span', '', HUB.sync.isOn() ? 'Keep a copy in my sync repository (books ≤ 25 MB) – so my phone gets it too' : 'Set up GitHub Sync to send books to your phone'));
    bar.append(sel, inp, go);
    v.append(bar, keep);
    const res = el('div', 'results'); res.id = 'results'; v.append(res);
    const run = async (page, push) => {
      getState.src = sel.value; getState.q = inp.value.trim();
      const src = LIB.sources().find(s => s.id === getState.src);
      res.textContent = ''; res.append(el('p', 'muted', 'Searching ' + src.name + '…'));
      try {
        const r = await LIB.search(src, getState.q, page);
        if (push) getState.stack.push(push);
        getState.items = r.items; getState.next = r.next;
        drawResults(src, kc);
      } catch (e) { res.textContent = ''; res.append(el('p', 'error', '⚠ ' + e.message)); }
    };
    go.onclick = () => { getState.stack = []; run(null); };
    inp.onkeydown = e => { if (e.key === 'Enter') go.click(); };
    getState.run = run;
    if (getState.items.length) drawResults(LIB.sources().find(s => s.id === getState.src), kc);
  }
  function drawResults(src, keep) {
    const res = $('#results'); res.textContent = '';
    if (getState.stack.length) { const back = el('button', 'btn', '‹ Back'); back.type = 'button'; back.onclick = () => { const prev = getState.stack.pop(); getState.run(prev === 'root' ? null : prev); getState.stack.pop(); }; res.append(back); }
    if (!getState.items.length) { res.append(el('p', 'muted', 'No results.')); return; }
    const grid = el('div', 'rgrid');
    getState.items.forEach(r => {
      const c = el('div', 'result');
      const cv = el('div', 'rcover');
      if (r.cover) { const im = el('img'); im.src = r.cover; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.onerror = () => im.remove(); cv.append(im); }
      const t = el('div', 'rinfo'); t.append(el('div', 'tile-t', r.title || 'Untitled'), el('div', 'tile-a', [r.author, r.year, r.lang].filter(Boolean).join(' · ')));
      if (r.info) t.append(el('div', 'muted small', r.info));
      const b = el('button', 'btn ' + (r.folder && !r.download.length ? '' : 'primary'), r.folder && !r.download.length ? 'Open ›' : '+ Add'); b.type = 'button';
      b.onclick = async () => {
        if (r.folder && !r.download.length) { getState.run(r.folder, getState.stack.length ? r.folder : 'root'); return; }
        b.disabled = true; b.textContent = 'Downloading…';
        try {
          const file = await LIB.download(r, src);
          const n = await importFiles([file], { title: r.title, author: r.author, year: r.year, lang: r.lang, source: src.name, inRepo: keep.checked });
          b.textContent = n ? '✓ Added' : 'Failed';
        } catch (e) { b.textContent = '+ Add'; b.disabled = false; HUB.toast('⚠ ' + e.message); }
      };
      c.append(cv, t, b); grid.append(c);
    });
    res.append(grid);
    if (getState.next) { const m = el('button', 'btn', 'More results ›'); m.type = 'button'; m.onclick = () => getState.run(getState.next); res.append(m); }
  }

  /* ---------------------------------- sources -------------------------------- */
  function drawSources() {
    const v = $('#tabSources'); v.textContent = '';
    drawHelper(v);
    v.append(el('p', 'muted', 'Sources are extensions: each one is a place to get books from. Add any OPDS catalog – e-book sites, Calibre-Web, Kavita, Komga or COPS on your own PC. Your list syncs to your other devices; logins stay on this device.'));
    const list = el('div', 'srcs');
    LIB.sources().forEach(s => {
      const r = el('div', 'src');
      const sw = el('input'); sw.type = 'checkbox'; sw.checked = s.enabled; sw.setAttribute('aria-label', 'Use ' + s.name);
      sw.onchange = () => { updateSource(s.id, { enabled: sw.checked }); };
      const info = el('div', 'src-info');
      info.append(el('div', 'src-name', s.name), el('div', 'muted small', `${s.type === 'opds' ? 'OPDS catalog' : s.type === 'gutendex' ? 'Gutenberg search' : 'Internet Archive'} · ${s.url}`));
      if (s.note) info.append(el('div', 'muted small', s.note));
      const login = LIB.sourceLogin(s.id);
      const lg = el('button', 'link', login ? '🔑 Login saved' : 'Add login'); lg.type = 'button';
      lg.onclick = () => {
        const u = prompt(`Username for ${s.name} (leave empty to remove the login)`, login ? login.user : '');
        if (u === null) return;
        if (!u) { LIB.setSourceLogin(s.id, null); drawSources(); return; }
        const p = prompt('Password (kept only on this device)'); if (p === null) return;
        LIB.setSourceLogin(s.id, u, p); drawSources();
      };
      info.append(lg);
      r.append(sw, info);
      if (!s.builtIn) { const del = el('button', 'link danger', 'Delete'); del.type = 'button'; del.onclick = () => { if (confirm(`Delete the source “${s.name}”?`)) updateSource(s.id, { deleted: true }); }; r.append(del); }
      list.append(r);
    });
    v.append(list);
    const add = el('div', 'add-src');
    add.append(el('h3', '', 'Add a source (OPDS catalog)'));
    const name = el('input'); name.placeholder = 'Name, e.g. My Calibre';
    const url = el('input'); url.placeholder = 'OPDS address, e.g. https://example.org/opds'; url.type = 'url';
    const msg = el('div', 'muted small');
    const test = el('button', 'btn', 'Test'); test.type = 'button';
    const save = el('button', 'btn primary', 'Add source'); save.type = 'button';
    test.onclick = async () => { msg.textContent = 'Testing…'; try { msg.textContent = '✓ ' + (await testSource(url.value.trim())); } catch (e) { msg.textContent = '⚠ ' + e.message; } };
    save.onclick = () => {
      const u = url.value.trim();
      if (!/^https?:\/\/[^\s]+$/i.test(u)) { msg.textContent = '⚠ Write a full address starting with https://'; return; }
      const all = LIB.allSourcesWithDeleted();
      all.push({ id: 'src-' + Date.now().toString(36), name: name.value.trim().slice(0, 60) || new URL(u).hostname, type: 'opds', url: u, enabled: true, updated: Date.now() });
      LIB.saveSources(all); LIB.syncSoon(); drawSources();
    };
    const row = el('div', 'add-row'); row.append(name, url, test, save);
    add.append(row, msg);
    v.append(add);
  }
  /* Download helper box (top of the Sources tab) – see lib-sources.js and tools/download-helper/ */
  function drawHelper(v) {
    const box = el('div', 'helper-box');
    const h = LIB.helperRecord() || {};
    const on = !!LIB.helper();
    box.append(el('h3', '', (on ? '✅ ' : '') + 'Download helper (for the website and iPhone app)'));
    box.append(el('p', 'muted small', 'Project Gutenberg and Internet Archive don’t let web pages download books. On your PC the local server handles it; on the website and iPhone app a free helper on Cloudflare does. Set it up once (about 5 minutes) – the address then syncs to your other devices (the key too, if you tick it below).'));
    const guide = el('a', 'link', '📖 Step-by-step guide'); guide.href = 'https://github.com/Kavun221/card-hub-data/blob/main/docs/download-helper.md'; guide.target = '_blank'; guide.rel = 'noopener noreferrer';
    box.append(guide);
    const url = el('input'); url.type = 'url'; url.placeholder = 'Helper address, e.g. https://card-hub-helper.yourname.workers.dev'; url.value = h.url || '';
    const key = el('input'); key.type = 'password'; key.placeholder = 'Helper key'; key.value = h.key || ''; key.autocomplete = 'off'; key.spellcheck = false;
    const msg = el('div', 'muted small');
    const mk = (t, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), t); b.type = 'button'; b.onclick = fn; return b; };
    const show = mk('Show', '', () => { key.type = key.type === 'password' ? 'text' : 'password'; show.textContent = key.type === 'password' ? 'Show' : 'Hide'; });
    const gen = mk('Create a new key', '', async () => {
      if (key.value && !confirm('Replace the current key? You must then paste the new key into Cloudflare (HELPER_KEY) too.')) return;
      key.value = LIB.newHelperKey(); key.type = 'text'; show.textContent = 'Hide';
      try { await navigator.clipboard.writeText(key.value); msg.textContent = '🔑 New key created and copied. Paste it in Cloudflare as the secret HELPER_KEY, then press Save here.'; }
      catch { msg.textContent = '🔑 New key created – copy it into Cloudflare as the secret HELPER_KEY, then press Save here.'; }
    });
    const read = () => ({ url: url.value.trim(), key: key.value.trim() });
    const test = mk('Test', '', async () => {
      const x = read();
      if (!/^https:\/\/[^\s/]+/i.test(x.url)) { msg.textContent = '⚠ The address must start with https://'; return; }
      msg.textContent = 'Testing…';
      try { msg.textContent = '✓ ' + await LIB.testHelper(x); } catch (e) { msg.textContent = '⚠ ' + e.message; }
    });
    const save = mk('Save', 'primary', () => {
      const x = read();
      if (!/^https:\/\/[^\s/]+/i.test(x.url)) { msg.textContent = '⚠ The address must start with https://'; return; }
      if (x.key.length < 24) { msg.textContent = '⚠ The key is too short – use “Create a new key”.'; return; }
      LIB.setHelper(Object.assign(x, { updated: Date.now() })); LIB.syncSoon(); HUB.toast('Download helper saved'); drawSources();
    });
    const rm = mk('Remove', '', () => { if (!confirm('Remove the download helper from all your devices?')) return; LIB.setHelper({ url: '', key: '', updated: Date.now() }); LIB.syncSoon(); drawSources(); });
    const r1 = el('div', 'add-row'); r1.append(url);
    const r2 = el('div', 'add-row'); r2.append(key, show, gen);
    const r3 = el('div', 'add-row'); r3.append(test, save); if (on) r3.append(rm);
    const ks = el('label', 'small muted'); const kc = el('input'); kc.type = 'checkbox'; kc.checked = LIB.keySync();
    kc.onchange = () => { LIB.setKeySync(kc.checked); LIB.syncSoon(); HUB.toast(kc.checked ? 'The key will sync to your private data repo' : 'The key stays on this device – type it on your other devices'); };
    ks.append(kc, ' ☁ Also sync the key to my private data repo (otherwise only the address syncs – type the key on each device)');
    box.append(r1, r2, r3, ks, msg);
    v.append(box);
  }

  function updateSource(id, changes) {
    const all = LIB.allSourcesWithDeleted();
    const s = all.find(x => x.id === id);
    if (s) Object.assign(s, changes, { updated: Date.now() });
    LIB.saveSources(all); LIB.syncSoon(); drawSources();
  }
  async function testSource(u) {
    const text = await LIB.fetchFrom(u);
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length || doc.documentElement.localName !== 'feed') throw new Error('this address answers, but it is not an OPDS catalog');
    const entries = doc.getElementsByTagName('entry').length;
    return `OPDS catalog found (${entries} entr${entries === 1 ? 'y' : 'ies'} on the first page)`;
  }

  /* ---------------------------------- storage -------------------------------- */
  async function drawSpace() {
    const s = await LIB.space();
    const box = $('#space'); box.textContent = '';
    const pct = s.quota ? Math.min(100, (s.used / s.quota) * 100) : 0;
    const bar = el('div', 'pbar space-bar'); const f = el('div'); f.style.width = Math.max(1, pct) + '%'; bar.append(f);
    box.append(el('span', '', `On this device: ${LIB.fmtSize(s.used)}${s.quota ? ' of ~' + LIB.fmtSize(s.quota) + ' available' : ''}`), bar,
      el('span', 'muted small', s.persisted ? '🔒 Kept permanently' : 'May be cleared by the browser if space runs low'));
    if (!s.persisted) { const b = el('button', 'link', 'Keep it permanently'); b.type = 'button'; b.onclick = async () => { const ok = await LIB.keepStorage(); HUB.toast(ok ? 'Your library will be kept' : 'The browser said no – add Cardex to your Home Screen to get permanent storage'); drawSpace(); }; box.append(b); }
  }

  /* ----------------------------------- start --------------------------------- */
  function showTab(t) {
    tab = t;
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    ['Shelf', 'Get', 'Sources'].forEach(n => { $('#tab' + n).hidden = t !== n.toLowerCase(); });
    if (t === 'shelf') drawShelf(); else if (t === 'get') drawGet(); else drawSources();
  }
  function refresh() { if (tab === 'shelf') drawShelf(); drawSpace(); }
  LIB.onSynced = () => { if (!LIB.reader.isOpen()) refresh(); };

  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('#fileIn').addEventListener('change', async e => { const files = [...e.target.files]; e.target.value = ''; await importFiles(files, { inRepo: HUB.sync.isOn() && HUB.store.get('libKeepRepo', true) }); });
  $('#sheetClose').addEventListener('click', () => $('#sheet').close());
  $('#sheet').addEventListener('click', e => { if (e.target === $('#sheet')) $('#sheet').close(); });
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files, { inRepo: HUB.sync.isOn() && HUB.store.get('libKeepRepo', true) }); });
  $('#syncSlot').append(HUB.sync.badge('library', LIB.syncNow));
  window.addEventListener('online', () => LIB.syncNow());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !LIB.reader.isOpen()) LIB.syncNow(); });
  showTab('shelf');
  drawSpace();
  LIB.syncNow();
})();
