/*
 * ============================================================================
 *  lib-formats.js – understanding book files: what format, title, author, cover.
 * ============================================================================
 *  Supported
 *    EPUB  e-books (a ZIP with XHTML chapters + an OPF file with the details)
 *    PDF   read with pdf.js
 *    CBZ   comics/manga (a ZIP of page pictures); also plain .zip files of pictures
 *    TXT   plain text books
 *  Not supported: CBR (RAR) – convert it to CBZ first (for example with Calibre).
 *  DRM-protected books (Kindle, Adobe) can't be opened by any web page.
 *
 *  Functions (window.LIB)
 *    LIB.detect(bytes, name)       → 'epub' | 'pdf' | 'cbz' | 'txt' (looks at the first bytes, not only the name)
 *    LIB.readInfo(file, format)    → { title, author, year, lang, pages, coverBlob }
 *    LIB.importFile(file, hints)   the whole import: fingerprint, details, cover, save → book record
 *    LIB.openEpub(blob)            → { zip, opfDir, spine:[{href, id}], toc:[{title, href, frag, depth}], resolve(rel, base) }
 *    LIB.splitHref(rel, base)      → { path, frag }  ("#spot" kept, broken "%" links don't crash)
 *    LIB.comicPages(zip)           → the page pictures of a CBZ in reading order
 *    LIB.loadPdfJs()               loads pdf.js only when a PDF is opened
 *  Safety: book files are treated as untrusted. XML is parsed with DOMParser (no
 *  scripts), zips are checked for "zip bombs", and chapters are shown in a
 *  sandboxed frame where scripts can't run (see lib-reader.js).
 * ============================================================================
 */
window.LIB = window.LIB || {};
(function (LIB) {
  'use strict';
  const MAX_UNZIPPED = 1500 * 1048576;           // refuse zips that unpack to more than 1.5 GB
  const IMG = /\.(jpe?g|png|gif|webp|avif|bmp)$/i;
  const xml = text => new DOMParser().parseFromString(text, 'application/xml');
  const kids = (n, local) => [...(n ? n.getElementsByTagName('*') : [])].filter(e => e.localName === local);
  const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

  LIB.detect = (bytes, name = '') => {
    const ext = (String(name).match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
    if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'pdf';      // %PDF
    if (bytes[0] === 0x52 && bytes[1] === 0x61 && bytes[2] === 0x72 && bytes[3] === 0x21) return 'cbr';      // Rar!
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {                                                             // PK (zip)
      const head = new TextDecoder('latin1').decode(bytes.subarray(0, 120));
      if (head.includes('mimetypeapplication/epub+zip') || ext === 'epub') return 'epub';
      return 'cbz';
    }
    if (ext === 'txt' || ext === 'md') return 'txt';
    return ext || 'unknown';
  };

  async function loadZip(blob) {
    const zip = await JSZip.loadAsync(blob);
    let total = 0;
    zip.forEach((p, f) => { total += (f._data && f._data.uncompressedSize) || 0; });
    if (total > MAX_UNZIPPED) throw new Error('this file unpacks to more than 1.5 GB – refused for safety');
    return zip;
  }

  /** Decode "%20" etc. – but never crash on a broken link like "100%.xhtml" (keep it as it is). */
  const safeDecode = t => { try { return decodeURIComponent(t); } catch { return t; } };
  /**
   * Resolve a path inside the EPUB ("../images/a.png" relative to "OEBPS/text/ch1.xhtml").
   * The "#spot" part is dropped here – use LIB.splitHref when you need it.
   * An empty path ("#note1") means the same file.
   */
  const resolve = (rel, baseFile) => {
    const clean = safeDecode(String(rel).split('#')[0]);
    if (!clean) return baseFile;
    if (/^[a-z]+:/i.test(clean)) return clean;
    const parts = (baseFile.includes('/') ? baseFile.slice(0, baseFile.lastIndexOf('/') + 1) : '').concat(clean).split('/');
    const out = [];
    parts.forEach(p => { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); });
    return out.join('/');
  };

  /** "part2.xhtml#ch8" (relative to base) → { path: 'OEBPS/Text/part2.xhtml', frag: 'ch8' } */
  LIB.splitHref = (rel, baseFile) => {
    const str = String(rel || ''), i = str.indexOf('#');
    return { path: resolve(i < 0 ? str : str.slice(0, i), baseFile), frag: i < 0 ? '' : safeDecode(str.slice(i + 1)) };
  };
  LIB.resolvePath = resolve;

  LIB.openEpub = async blob => {
    const zip = await loadZip(blob);
    const cont = zip.file('META-INF/container.xml');
    if (!cont) throw new Error('not a valid EPUB (container.xml missing)');
    const rootfile = kids(xml(await cont.async('string')).documentElement, 'rootfile')[0];
    const opfPath = rootfile && rootfile.getAttribute('full-path');
    if (!opfPath || !zip.file(opfPath)) throw new Error('not a valid EPUB (OPF missing)');
    const opf = xml(await zip.file(opfPath).async('string')).documentElement;
    const manifest = {};
    kids(opf, 'item').forEach(it => { manifest[it.getAttribute('id')] = { href: resolve(it.getAttribute('href'), opfPath), type: it.getAttribute('media-type') || '', props: it.getAttribute('properties') || '' }; });
    const spine = kids(opf, 'itemref').map(r => manifest[r.getAttribute('idref')]).filter(it => it && /x?html|xml/.test(it.type) && zip.file(it.href)).map(it => ({ href: it.href }));
    if (!spine.length) throw new Error('this EPUB has no readable chapters');
    // table of contents: EPUB 3 nav document, or the older toc.ncx
    let toc = [];
    const nav = Object.values(manifest).find(m => /(^|\s)nav(\s|$)/.test(m.props));
    try {
      if (nav && zip.file(nav.href)) {
        const doc = new DOMParser().parseFromString(await zip.file(nav.href).async('string'), 'application/xhtml+xml');
        const navEl = [...doc.getElementsByTagName('nav')].find(n => /toc/.test(n.getAttribute('epub:type') || n.getAttribute('type') || '')) || doc.getElementsByTagName('nav')[0];
        if (navEl) toc = [...navEl.getElementsByTagName('a')].map(a => {
          let depth = 0; for (let n = a.parentNode; n && n !== navEl; n = n.parentNode) if (n.localName === 'ol' || n.localName === 'ul') depth++;
          const h = LIB.splitHref(a.getAttribute('href') || '', nav.href);
          return { title: a.textContent.replace(/\s+/g, ' ').trim(), href: h.path, frag: h.frag, depth: Math.max(0, depth - 1) };
        }).filter(t => t.title);
      }
      if (!toc.length) {
        const ncx = Object.values(manifest).find(m => /ncx/.test(m.type));
        if (ncx && zip.file(ncx.href)) {
          const d = xml(await zip.file(ncx.href).async('string')).documentElement;
          toc = kids(d, 'navPoint').map(np => {
            let depth = 0; for (let n = np.parentNode; n; n = n.parentNode) if (n.localName === 'navPoint') depth++;
            const h = LIB.splitHref((kids(np, 'content')[0] || { getAttribute: () => '' }).getAttribute('src') || '', ncx.href);
            // the title is the navPoint's OWN label (not a sub-chapter's)
            const label = [...np.children].find(c => c.localName === 'navLabel');
            const text = label ? (kids(label, 'text')[0] || {}).textContent || '' : '';
            return { title: text.replace(/\s+/g, ' ').trim(), href: h.path, frag: h.frag, depth };
          }).filter(t => t.title);
        }
      }
    } catch { toc = []; }
    // details
    const meta = n => { const e = [...opf.getElementsByTagName('*')].find(x => x.localName === n && x.namespaceURI && /purl\.org\/dc/.test(x.namespaceURI)); return e ? e.textContent.trim() : ''; };
    let cover = Object.values(manifest).find(m => /cover-image/.test(m.props));
    if (!cover) {
      const cm = kids(opf, 'meta').find(m => m.getAttribute('name') === 'cover');
      if (cm) cover = manifest[cm.getAttribute('content')];
    }
    if (!cover) cover = Object.values(manifest).find(m => /^image\//.test(m.type) && /cover/i.test(m.href));
    return {
      zip, opfPath, spine, toc, resolve,
      info: { title: meta('title'), author: meta('creator'), year: (meta('date').match(/\d{4}/) || [''])[0], lang: meta('language').slice(0, 5) },
      coverPath: cover && zip.file(cover.href) ? cover.href : null
    };
  };

  LIB.comicPages = zip => Object.keys(zip.files).filter(p => !zip.files[p].dir && IMG.test(p) && !/(^|\/)(__MACOSX|\.)/.test(p)).sort(natural);
  LIB.openComic = async blob => { const zip = await loadZip(blob); const pages = LIB.comicPages(zip); if (!pages.length) throw new Error('no pictures found in this comic'); return { zip, pages }; };

  let pdfjs = null;
  LIB.loadPdfJs = async () => {
    if (pdfjs) return pdfjs;
    if (location.protocol === 'file:') throw new Error('PDFs need the site to run on a web address (GitHub Pages or the PC server)');
    pdfjs = await import('./vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', location.href).href;
    return pdfjs;
  };
  LIB.openPdf = async blob => {
    const lib = await LIB.loadPdfJs();
    return lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false, enableScripting: false }).promise;
  };

  /** Make a small JPEG cover (max 360px high) from any image blob or canvas. */
  async function thumb(src) {
    let img = src;
    if (src instanceof Blob) {
      img = await new Promise((res, rej) => { const u = URL.createObjectURL(src); const i = new Image(); i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 500); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('cover')); }; i.src = u; });
    }
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const k = Math.min(1, 360 / h0, 260 / w0);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
  }
  LIB.thumb = thumb;

  const fromName = name => {
    let t = String(name || 'Untitled').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim();
    let a = '';
    const m = t.match(/^(.+?)\s+-\s+(.+)$/);                     // "Author - Title"
    if (m) { a = m[1]; t = m[2]; }
    return { title: t, author: a };
  };

  LIB.readInfo = async (file, format) => {
    const out = Object.assign({ year: '', lang: '', pages: 0, coverBlob: null }, fromName(file.name));
    if (format === 'epub') {
      const e = await LIB.openEpub(file);
      Object.keys(e.info).forEach(k => { if (e.info[k]) out[k] = e.info[k]; });
      out.pages = e.spine.length;
      if (e.coverPath) try { out.coverBlob = await thumb(await e.zip.file(e.coverPath).async('blob')); } catch { /* no cover */ }
    } else if (format === 'cbz') {
      const c = await LIB.openComic(file);
      out.pages = c.pages.length;
      try { out.coverBlob = await thumb(await c.zip.file(c.pages[0]).async('blob')); } catch { /* no cover */ }
    } else if (format === 'pdf') {
      try {
        const doc = await LIB.openPdf(file);
        out.pages = doc.numPages;
        const md = await doc.getMetadata().catch(() => null);
        if (md && md.info) { const t = String(md.info.Title || '').replace(/^Microsoft (Word|PowerPoint) - /, '').trim();
          if (t.length > 1 && !/^(untitled|unknown|document\d*|\(anonymous\))$/i.test(t) && !/\.(docx?|pdf|indd|tex)$/i.test(t)) out.title = t;   // ignore placeholder titles
          if (md.info.Author && !/^(anonymous|unknown|user|admin)$/i.test(String(md.info.Author).trim())) out.author = String(md.info.Author).trim();
        }
        const page = await doc.getPage(1);
        const vp = page.getViewport({ scale: 360 / page.getViewport({ scale: 1 }).height });
        const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        await page.render({ canvasContext: c.getContext('2d'), canvas: c, viewport: vp }).promise;
        out.coverBlob = await thumb(c);
        await (doc.destroy ? doc.destroy() : doc.loadingTask && doc.loadingTask.destroy());
      } catch { /* PDF details are optional */ }
    }
    return out;
  };

  /**
   * Import one file: returns the saved book record. hints = details we already know
   * (from a download source), they win over what is inside the file when filled in.
   */
  /**
   * LIB.prepareFile(file) – read one file: check the format, fingerprint it, read title/cover.
   * Used by importFile (a book) and by lib-series.js (a chapter). → { id, format, blob, info }
   */
  const MIME = { epub: 'application/epub+zip', pdf: 'application/pdf', cbz: 'application/vnd.comicbook+zip', txt: 'text/plain' };
  LIB.MIME = MIME;
  LIB.prepareFile = async file => {
    if (file.size > 2 * 1073741824) throw new Error(`${file.name} is bigger than 2 GB`);
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const format = LIB.detect(bytes, file.name);
    if (format === 'cbr') throw new Error(`${file.name} is a CBR (RAR) comic – convert it to CBZ first (e.g. with Calibre)`);
    if (!['epub', 'pdf', 'cbz', 'txt'].includes(format)) throw new Error(`${file.name}: unknown format – use EPUB, PDF, CBZ, TXT or pictures`);
    const id = await LIB.fingerprint(buf);
    const blob = new Blob([buf], { type: MIME[format] });
    const info = await LIB.readInfo(Object.assign(blob, { name: file.name }), format);
    return { id, format, blob, info };
  };

  LIB.importFile = async (file, hints = {}) => {
    const { id, format, blob, info } = await LIB.prepareFile(file);
    const existing = await LIB.getBook(id);
    const now = Date.now();
    const book = Object.assign({
      id, format, kind: format === 'cbz' ? 'comic' : 'book', added: now, percent: 0, pos: null, finished: false, lastRead: 0,
      dir: 'ltr', mode: 'page', inRepo: false, source: hints.source || 'Imported'
    }, existing || {}, {
      title: hints.title || (existing && existing.title) || info.title,
      author: hints.author || (existing && existing.author) || info.author,
      year: hints.year || (existing && existing.year) || info.year,
      lang: hints.lang || (existing && existing.lang) || info.lang,
      pages: info.pages, size: blob.size, hasFile: true, fileName: file.name, updated: now, deleted: false
    });
    if (hints.kind) book.kind = hints.kind;
    await LIB.putFile(id, blob);
    if (info.coverBlob) { await LIB.putCover(id, info.coverBlob); book.hasCover = true; }
    await LIB.putBook(book);
    return { book, coverBlob: info.coverBlob, isNew: !existing || !existing.hasFile };
  };
})(window.LIB);
