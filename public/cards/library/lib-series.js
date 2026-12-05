/*
 * ============================================================================
 *  lib-series.js – SERIES: all chapters of a comic, manga or book under ONE entry.
 * ============================================================================
 *  You download the chapters yourself (a PDF per chapter, CBZ, EPUB, or just the page
 *  pictures) and add them to a series. The shelf shows the series once; its page lists
 *  every chapter; the reader goes from one chapter to the next.
 *
 *  A series is a normal record in the "books" store with format 'series':
 *    { id: 'ser-…', format: 'series', kind: 'comic' | 'book', title, author,
 *      chapters: [ { id: 'ch-<fingerprint>', title, num, format, pages, size, added,
 *                    read, inRepo,  hasFile*, fileSynced* } ],
 *      pos: { ch: '<chapter id>', pos: <place inside the chapter> },
 *      percent, finished, lastRead, dir, mode, hasCover, updated, deleted }
 *    * hasFile / fileSynced describe THIS device only (they are not synced).
 *  Each chapter's file is saved in the "files" store under the chapter id. The chapter id
 *  is "ch-" + the file's fingerprint, so adding the same file on your phone attaches it
 *  to the same chapter (and its reading position) instead of making a duplicate.
 *
 *  Functions (window.LIB)
 *    LIB.chapterNum(name)            chapter number from a file name ("Ch. 12", "Chapter 3.5", "c045")
 *    LIB.imagesToCbz(files, name)    page pictures → one CBZ file (pages in natural order)
 *    LIB.groupImports(files)         splits a file selection: pictures become one comic
 *    LIB.newSeries(title, kind)      creates and saves an empty series
 *    LIB.addChapters(series, files, { inRepo, onStep })   adds chapters, sorted by number
 *    LIB.removeChapter(series, id)   removes one chapter (file + entry)
 *    LIB.moveBookToSeries(book, series)   an imported book becomes a chapter of a series
 *    LIB.seriesProgress(series, chapterId, percentInChapter)  → overall % for the shelf
 *    LIB.isSeries(record)
 * ============================================================================
 */
window.LIB = window.LIB || {};
(function (LIB) {
  'use strict';
  const IMG = /\.(jpe?g|png|gif|webp|avif|bmp)$/i;
  const IMG_TYPE = /^image\/(jpeg|png|gif|webp|avif|bmp)$/i;
  const isImage = f => IMG_TYPE.test(f.type || '') || IMG.test(f.name || '');
  const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });

  LIB.isSeries = r => !!r && r.format === 'series';

  /** "One Piece - Chapter 1050.pdf" → 1050 · "c045.cbz" → 45 · "Ch.12.5" → 12.5 · no number → null */
  LIB.chapterNum = name => {
    const base = String(name || '').replace(/\.[a-z0-9]{2,5}$/i, '');
    const m = base.match(/(?:chapter|chap|ch|kapittel|kap|episode|ep|#|c)[\s._-]*(\d+(?:[.,]\d+)?)/i)
      || base.match(/(\d+(?:[.,]\d+)?)(?!.*\d)/);                // otherwise the last number in the name
    return m ? Number(m[1].replace(',', '.')) : null;
  };
  const chapterTitle = (num, fallback) => (num !== null && num !== undefined ? 'Chapter ' + num : fallback);

  /** Page pictures → one CBZ (a zip of pictures). Pages keep their natural order: 2 before 10. */
  LIB.imagesToCbz = async (files, name) => {
    const list = [...files].sort((a, b) => natural(a.name, b.name));
    const zip = new JSZip();
    const pad = String(list.length).length;
    list.forEach((f, i) => {
      const ext = (f.name.match(IMG) || ['.jpg'])[0].toLowerCase();
      zip.file(String(i + 1).padStart(Math.max(3, pad), '0') + ext, f);   // 001.jpg, 002.png …
    });
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE', mimeType: LIB.MIME.cbz });   // pictures are already compressed
    return new File([blob], (name || 'Pages').replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.cbz', { type: LIB.MIME.cbz });
  };

  /** A selection of files → the files to import. All pictures in it together become ONE comic. */
  LIB.groupImports = async (files, name) => {
    const all = [...files], pics = all.filter(isImage), rest = all.filter(f => !isImage(f));
    if (pics.length) rest.push(await LIB.imagesToCbz(pics, name || commonName(pics)));
    return rest;
  };
  // "page_01.jpg, page_02.jpg" → "page"; otherwise "Pages (date)"
  function commonName(files) {
    const names = files.map(f => f.name.replace(IMG, ''));
    let p = names[0] || '';
    names.forEach(n => { while (p && !n.startsWith(p)) p = p.slice(0, -1); });
    p = p.replace(/[\s._-]*\d*$/, '').trim();
    return p.length >= 3 ? p : 'Pages ' + new Date().toISOString().slice(0, 10);
  }

  LIB.newSeries = async (title, kind = 'comic') => {
    const now = Date.now();
    const s = {
      id: 'ser-' + crypto.getRandomValues(new Uint32Array(2)).join('').slice(0, 14), format: 'series', kind,
      title: String(title || 'New series').slice(0, 200), author: '', year: '', lang: '', chapters: [],
      pos: null, percent: 0, finished: false, lastRead: 0, dir: 'ltr', mode: kind === 'comic' ? 'page' : 'page',
      hasFile: true, hasCover: false, inRepo: false, added: now, updated: now, deleted: false, source: 'Series'
    };
    await LIB.putBook(s);
    return s;
  };

  const sortChapters = s => s.chapters.sort((a, b) =>
    (a.num ?? Infinity) - (b.num ?? Infinity) || natural(a.title, b.title) || (a.added || 0) - (b.added || 0));

  /**
   * Add files as chapters. Pictures in the selection become ONE chapter (a CBZ).
   * The same file again → only attaches the file on this device (no duplicate chapter).
   */
  LIB.addChapters = async (series, files, { inRepo = false, onStep } = {}) => {
    series = (await LIB.getBook(series.id)) || series;
    const list = await LIB.groupImports(files);
    let added = 0, attached = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (onStep) onStep(i + 1, list.length, f.name);
      const { id: fp, format, blob, info } = await LIB.prepareFile(f);
      const id = 'ch-' + fp;
      await LIB.putFile(id, blob);
      const old = series.chapters.find(c => c.id === id);
      if (old) { old.hasFile = true; attached++; }
      else {
        // no number in the name (e.g. page pictures) → the next number after the last chapter
        let num = LIB.chapterNum(f.name);
        if (num === null) num = Math.floor(Math.max(0, ...series.chapters.map(c => c.num || 0))) + 1;
        series.chapters.push({
          id, num, title: chapterTitle(num, f.name.replace(/\.[a-z0-9]{2,5}$/i, '')), format, pages: info.pages, size: blob.size,
          added: Date.now(), read: false, inRepo: !!(inRepo && blob.size <= LIB.REPO_MAX), hasFile: true, fileSynced: false
        });
        added++;
      }
      // the first chapter with a picture gives the series its cover
      if (!series.hasCover && info.coverBlob) { await LIB.putCover(series.id, info.coverBlob); series.hasCover = true; series.coverSynced = false; }
      if (!series.author && info.author) series.author = info.author;
    }
    sortChapters(series);
    series.percent = LIB.seriesProgress(series);
    if (added) series.finished = false;                       // new chapters → not finished any more
    series.updated = Date.now();
    await LIB.putBook(series);
    return { series, added, attached };
  };

  LIB.removeChapter = async (series, chId) => {
    series = (await LIB.getBook(series.id)) || series;
    await LIB.delFile(chId);
    series.chapters = series.chapters.filter(c => c.id !== chId);
    series.removedChapters = (series.removedChapters || []).concat(chId);   // so the sync can delete its copy
    if (series.pos && series.pos.ch === chId) series.pos = null;
    series.percent = LIB.seriesProgress(series);
    series.updated = Date.now();
    await LIB.putBook(series);
    return series;
  };

  /** An imported book (e.g. a chapter you imported before) becomes a chapter of the series. */
  LIB.moveBookToSeries = async (book, series) => {
    const file = await LIB.getFile(book.id);
    if (!file) throw new Error('the file of this book is not on this device');
    const name = (book.fileName || book.title || 'chapter') + (book.fileName ? '' : '.' + book.format);
    const res = await LIB.addChapters(series, [new File([file], name, { type: file.type })], { inRepo: book.inRepo });
    const ch = res.series.chapters.find(c => c.id === 'ch-' + book.id) || res.series.chapters[res.series.chapters.length - 1];
    if (ch && book.percent > 0) { ch.read = !!book.finished; if (!res.series.pos && !book.finished) res.series.pos = { ch: ch.id, pos: book.pos }; }
    res.series.percent = LIB.seriesProgress(res.series);
    await LIB.putBook(res.series);
    await LIB.forgetEverywhere(book);                          // the separate book disappears (on all devices)
    return res.series;
  };

  /** Overall %: finished chapters + the part of the current chapter, divided by the number of chapters. */
  LIB.seriesProgress = (s, chId, inChapter) => {
    const n = s.chapters.length;
    if (!n) return 0;
    const curId = chId || (s.pos && s.pos.ch);
    let done = 0;
    s.chapters.forEach(c => { if (c.read && c.id !== curId) done += 1; });
    const cur = s.chapters.find(c => c.id === curId);
    if (cur) done += cur.read && inChapter === undefined ? 1 : (inChapter || 0) / 100;
    return Math.min(100, Math.round((done / n) * 1000) / 10);
  };
})(window.LIB);
