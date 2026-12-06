/*
 * ============================================================================
 *  lib-reader.js – the full-screen reader (books, PDFs, comics and manga).
 * ============================================================================
 *  Controls (the same for every format)
 *    tap the right side / swipe left  → next page     (manga right-to-left: reversed)
 *    tap the left side  / swipe right → previous page
 *    tap the middle                   → show / hide the top and bottom bars
 *    keyboard: ← → Space, Esc closes   ·   slider at the bottom jumps anywhere
 *
 *  Engines – each format has one, all with the same small interface:
 *    open(pos) · next() · prev() · goPercent(p) · state() → { pos, percent, label } · relayout() · close()
 *
 *    TextEngine   EPUB and TXT. Each chapter is shown in a SANDBOXED frame (scripts in a
 *                 book can never run). The chapter is laid out in CSS columns exactly one
 *                 screen wide, so a "page" = one column; turning pages slides the columns.
 *                 Position = { ch: chapter number, frac: 0–1 inside the chapter }, so it
 *                 survives a different screen size, font size or device.
 *    PdfEngine    PDF via pdf.js, page fitted to the screen, zoom ×1 / ×1.5 / ×2 / ×3.
 *    ComicEngine  CBZ: one page at a time (left-to-right or manga right-to-left), or
 *                 "webtoon" = all pages under each other, scroll down. Pictures are
 *                 loaded only around the current page, to save memory on the phone.
 *
 *  LIB.reader.open(book, blob, { onProgress, onClose, onChangeBookSettings, chapters? })
 *    chapters (only for a SERIES – see lib-series.js): { list: [{ title, read }], index, onPick(i) }
 *      → the ☰ panel lists all chapters, and at the end of a chapter a "Next chapter ▶"
 *        button appears (pressing next once more also goes on). open() may be called again
 *        while the reader is open: it then swaps in the new chapter.
 *    onProgress({ pos, percent, atEnd }) is called (at most every 0.6 s) after each move –
 *    lib-app.js saves it and syncs it, which is how the phone knows where you stopped.
 *  Reading settings (theme, text size, font, line spacing, margins) are kept per device
 *  in localStorage "libReader"; manga direction and LAYOUT are saved per book.
 *
 *  LAYOUT (Aa → Layout) – for every format:
 *    ↔ Horizontal 'page'   turn pages sideways (tap the sides / swipe)
 *    ↕ Vertical  'scroll'  scroll down: books scroll through a chapter ("Next chapter ▼" at the
 *                          end), PDFs show all pages under each other, comics = webtoon
 *    layoutOf(book): the book's own choice (book.layout) – otherwise your default for books or
 *    for comics (prefs.layoutDefault, set by your last choice) – otherwise horizontal.
 * ============================================================================
 */
window.LIB = window.LIB || {};
(function (LIB) {
  'use strict';
  const { $, el } = HUB;
  const THEMES = { light: { bg: '#fdfcf9', fg: '#1d1d22' }, sepia: { bg: '#f4ecd8', fg: '#433422' }, dark: { bg: '#15161c', fg: '#d9d8de' } };
  const prefs = Object.assign({ theme: 'light', size: 18, font: 'serif', line: 1.6, margin: 22, layoutDefault: {} }, HUB.store.get('libReader', {}) || {});
  const kindKey = b => (b.format === 'cbz' || b.kind === 'comic' ? 'comic' : 'book');
  /** Horizontal ('page') or vertical ('scroll') for this book. */
  const layoutOf = b => b.layout || (b.format === 'cbz' && b.mode === 'scroll' ? 'scroll' : null) || (prefs.layoutDefault || {})[kindKey(b)] || 'page';
  LIB.layoutOf = layoutOf;
  const savePrefs = () => HUB.store.set('libReader', prefs);
  let engine = null, opts = null, book = null, progressTimer = null, chromeHidden = false;

  /* ============================== text (EPUB/TXT) ============================== */
  function TextEngine(chapters, getChapter, tocList, resolveHref, layout) {
    let vertical = layout === 'scroll';                         // ↕ scroll through a chapter instead of pages
    const view = $('#rView');
    const frame = el('iframe', 'r-frame');
    frame.setAttribute('sandbox', 'allow-same-origin');      // no allow-scripts: book scripts never run
    frame.setAttribute('title', 'Book page');
    view.append(frame);
    let ch = 0, page = 0, pages = 1, urls = [], W = 0, H = 0, loadToken = 0;

    const baseCss = () => {
      const t = THEMES[prefs.theme] || THEMES.light;
      const padX = prefs.margin, padY = 26;
      const layoutCss = vertical
        ? `html{height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;}
body{box-sizing:border-box;max-width:${Math.min(W, 760)}px;margin:0 auto !important;padding:${padY}px ${padX}px 30px;`
        : `html{height:100%;overflow:hidden;}
body{box-sizing:border-box;width:${W}px;height:${H}px;padding:${padY}px ${padX}px;column-width:${W - 2 * padX}px;column-gap:${2 * padX}px;column-fill:auto;`;
      return `html,body{margin:0;background:${t.bg};color:${t.fg};}
${layoutCss}
 font-family:${prefs.font === 'serif' ? 'Georgia,"Iowan Old Style","Times New Roman",serif' : '-apple-system,"Segoe UI",system-ui,sans-serif'} !important;
 font-size:${prefs.size}px !important;line-height:${prefs.line} !important;transition:transform .28s ease;overflow-wrap:break-word;-webkit-text-size-adjust:100%;}
body *{font-family:inherit;line-height:inherit;max-width:100%;color:inherit !important;background-color:transparent !important;}
p{margin:0 0 .8em;text-align:justify;hyphens:auto;-webkit-hyphens:auto;}
h1,h2,h3{line-height:1.25 !important;break-after:avoid;}
img,svg,image{max-width:100%;max-height:${H - 2 * padY - 10}px;height:auto;object-fit:contain;break-inside:avoid;display:block;margin:.6em auto;}
a{color:inherit !important;text-decoration:underline;}
.r-chend{margin:2.4em 0 1em;text-align:center;font-family:-apple-system,"Segoe UI",system-ui,sans-serif;}
.r-chend button{font:inherit;font-size:16px;font-weight:700;padding:12px 22px;border-radius:24px;border:0;background:#c9853b;color:#fff;cursor:pointer;}
.r-chend span{opacity:.6;}
pre{white-space:pre-wrap;}
table{max-width:100%;font-size:.9em;}`;
    };

    async function build(i) {
      const raw = await getChapter(i);                       // { html, css, base, images: { path: blob } }
      urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
      const doc = new DOMParser().parseFromString(raw.html, raw.xhtml ? 'application/xhtml+xml' : 'text/html');
      const body = doc.body || doc.getElementsByTagName('body')[0] || doc.documentElement;
      // safety: remove anything active, keep only text, pictures and links
      body.querySelectorAll('script,iframe,object,embed,form,input,button,audio,video,link,meta,base').forEach(n => n.remove());
      body.querySelectorAll('*').forEach(n => { [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || (a.name === 'style' && /url\s*\(/i.test(a.value))) n.removeAttribute(a.name); }); });
      for (const img of body.querySelectorAll('img, image')) {
        const attr = img.tagName.toLowerCase() === 'img' ? 'src' : (img.hasAttribute('href') ? 'href' : 'xlink:href');
        const src = img.getAttribute(attr) || img.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
        const blob = src && raw.image ? await raw.image(src) : null;
        if (blob) { const u = URL.createObjectURL(blob); urls.push(u); img.setAttribute(attr, u); if (img.tagName.toLowerCase() !== 'img') img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', u); }
        else img.remove();
      }
      body.querySelectorAll('a[href]').forEach(a => {
        const h = a.getAttribute('href');
        if (/^[a-z]+:/i.test(h)) { a.removeAttribute('href'); a.setAttribute('data-ext', h); }     // outside links are not followed
        else { a.setAttribute('data-href', resolveHref ? resolveHref(h, raw.base) : h); a.setAttribute('href', '#'); }
      });
      const css = (raw.css || '').replace(/url\s*\([^)]*\)/gi, 'none').replace(/@import[^;]+;/gi, '');
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style><style>${baseCss()}</style></head><body>${body.innerHTML}</body></html>`;
    }

    // vertical: how far down the chapter you are (0–1), and "pages" = screens, for the label
    const win = () => frame.contentWindow;
    const scrollMax = () => { const d = frame.contentDocument; return d ? Math.max(0, d.documentElement.scrollHeight - H) : 0; };
    let vfrac = 0;
    function measure() {
      const d = frame.contentDocument; if (!d || !d.body) return;
      if (vertical) {
        pages = Math.max(1, Math.ceil(d.documentElement.scrollHeight / H));
        const y = win().scrollY; vfrac = scrollMax() ? HUB.clamp(y / scrollMax(), 0, 1) : 1;
        page = Math.min(pages - 1, Math.floor((y + H * 0.5) / H));
        return;
      }
      pages = Math.max(1, Math.round(d.body.scrollWidth / W));
      page = HUB.clamp(page, 0, pages - 1);
      d.body.style.transform = `translateX(${-page * W}px)`;
    }

    async function load(i, where) {
      const token = ++loadToken;
      ch = HUB.clamp(i, 0, chapters - 1);
      const r = view.getBoundingClientRect(); W = Math.floor(r.width); H = Math.floor(r.height);
      const html = await build(ch);
      if (token !== loadToken) return;
      await new Promise(res => { frame.onload = res; frame.srcdoc = html; });
      const d = frame.contentDocument;
      await Promise.all([...d.images].map(im => (im.complete ? 0 : new Promise(r2 => { im.onload = im.onerror = r2; setTimeout(r2, 3000); }))));
      if (vertical) {
        // end of the chapter: a "Next chapter ▼" button (or "The end")
        const end = d.createElement('div'); end.className = 'r-chend';
        if (ch < chapters - 1) { const b = d.createElement('button'); b.type = 'button'; b.dataset.next = '1'; b.textContent = 'Next chapter ▼'; end.append(b); }
        else { const sp = d.createElement('span'); sp.textContent = '— The end —'; end.append(sp); }
        d.body.append(end);
        const y = where === 'end' ? 1 : typeof where === 'number' ? where : 0;
        win().scrollTo(0, y * scrollMax());
        if (where && where.frag) jumpTo(where.frag);
        let atBottom = false;
        win().addEventListener('scroll', () => {
          measure(); changed();
          const bottom = win().scrollY >= scrollMax() - 4;
          if (bottom && !atBottom && ch === chapters - 1) changed(true);       // reached the very end of the book
          atBottom = bottom;
        }, { passive: true });
        measure();
      } else {
        d.body.style.transition = 'none';
        page = 0; measure();
        page = where === 'end' ? pages - 1 : typeof where === 'number' ? Math.round(where * (pages - 1)) : 0;
        measure();
        if (where && where.frag) jumpTo(where.frag);
        requestAnimationFrame(() => { if (d.body) d.body.style.transition = ''; });
      }
      d.addEventListener('click', e => {
        if (e.target.closest && e.target.closest('[data-next]')) { e.preventDefault(); load(ch + 1, 0); return; }
        const a = e.target.closest && e.target.closest('a[data-href]');
        if (!a) { if (vertical) toggleChrome(); return; }      // vertical: a tap on the text shows/hides the bars
        e.preventDefault(); e.stopPropagation();
        followLink(a);
      });
      changed();
    }
    /** spine index of a file path (exact, else ignoring upper/lower case) – -1 if not a chapter */
    const tocTarget = href => { const sp = LIB._spineHrefs || []; const i = sp.indexOf(href); return i >= 0 ? i : sp.findIndex(h => h.toLowerCase() === String(href).toLowerCase()); };
    /** Follow a link inside the book: "path#spot" (data-href, made in build()). */
    function followLink(a) {
      const target = a.getAttribute('data-href') || '';
      const i = target.indexOf('#'); const path = i < 0 ? target : target.slice(0, i); const frag = i < 0 ? '' : target.slice(i + 1);
      const idx = tocTarget(path);
      if (idx === ch && frag) { jumpTo(frag); changed(); return; }      // a spot in this same chapter (e.g. a footnote)
      if (idx >= 0) { load(idx, frag ? { frag } : 0); return; }
      HUB.toast('This link points to a part of the book that can’t be shown');
    }
    /** Show the element with id/name "frag" (a chapter heading, a footnote …) on screen. */
    function jumpTo(frag) {
      const d = frame.contentDocument; if (!d || !frag) return false;
      const esc = window.CSS && CSS.escape ? CSS.escape(frag) : frag.replace(/["\\]/g, '\\$&');
      const target = d.getElementById(frag) || d.querySelector(`[name="${esc}"]`);
      if (!target) return false;
      if (vertical) { win().scrollTo(0, Math.max(0, target.getBoundingClientRect().top + win().scrollY - 12)); measure(); return true; }
      // horizontal: find the column (page) the element is in – measured with the book at page 0
      const keep = d.body.style.transition; d.body.style.transition = 'none';
      page = 0; measure();
      const left = target.getBoundingClientRect().left;
      page = HUB.clamp(Math.floor((left + 2) / W), 0, pages - 1); measure();
      requestAnimationFrame(() => { if (d.body) d.body.style.transition = keep; });
      return true;
    }
    /** Horizontal mode: the tap layer covers the book – is there a link under this point? Then follow it. */
    function linkAt(x, y) {
      const d = frame.contentDocument; if (!d) return false;
      const r = frame.getBoundingClientRect();
      const hit = d.elementFromPoint(x - r.left, y - r.top);
      const a = hit && hit.closest && hit.closest('a[data-href]');
      if (!a) return false;
      followLink(a); return true;
    }

    const frac = () => (vertical ? vfrac : pages > 1 ? page / (pages - 1) : 0);
    const atBottom = () => win() && win().scrollY >= scrollMax() - 4;
    const api = {
      open: pos => load(pos && Number.isFinite(pos.ch) ? pos.ch : 0, pos && Number.isFinite(pos.frac) ? pos.frac : 0),
      next: () => {
        if (vertical) { if (!atBottom()) win().scrollBy({ top: H * 0.85, behavior: 'smooth' }); else if (ch < chapters - 1) load(ch + 1, 0); else changed(true); return; }
        if (page < pages - 1) { page++; measure(); changed(); } else if (ch < chapters - 1) load(ch + 1, 0); else changed(true);
      },
      prev: () => {
        if (vertical) { if (win().scrollY > 4) win().scrollBy({ top: -H * 0.85, behavior: 'smooth' }); else if (ch > 0) load(ch - 1, 'end'); return; }
        if (page > 0) { page--; measure(); changed(); } else if (ch > 0) load(ch - 1, 'end');
      },
      goPercent: p => {
        const x = HUB.clamp(p, 0, 0.99999) * chapters; const c = Math.floor(x);
        if (c !== ch) return load(c, x - c);
        if (vertical) { win().scrollTo(0, (x - c) * scrollMax()); measure(); changed(); return; }
        page = Math.round((x - c) * (pages - 1)); measure(); changed();
      },
      state: () => ({ pos: { ch, frac: frac() }, percent: chapters ? Math.min(100, ((ch + (vertical ? vfrac : pages > 1 ? page / (pages - 1) : 1)) / chapters) * 100) : 0,
        label: `Chapter ${ch + 1}/${chapters} · ${vertical ? Math.round(vfrac * 100) + '%' : `page ${page + 1}/${pages}`}`,
        atEnd: ch === chapters - 1 && (vertical ? vfrac >= 0.999 : page === pages - 1) }),
      relayout: () => load(ch, frac()),
      setMode: m => { const f = frac(); vertical = m === 'scroll'; return load(ch, f); },
      mode: () => (vertical ? 'scroll' : 'page'),
      toc: () => tocList,
      goChapter: (i, frag) => (i === ch && frag && jumpTo(frag) ? changed() : load(i, frag ? { frag } : 0)),
      chapter: () => ch,
      linkAt,
      /** has the reader reached the spot "frag" in this chapter (it is on screen or above/before it)? */
      passed: frag => {
        const d = frame.contentDocument; if (!d || !frag) return true;
        const t = d.getElementById(frag); if (!t) return true;
        const r = t.getBoundingClientRect();
        return vertical ? r.top <= 60 : r.left < W;
      },
      close: () => { urls.forEach(u => URL.revokeObjectURL(u)); frame.remove(); },
      kind: 'text'
    };
    return api;
  }

  /* ==================================== PDF ==================================== */
  function PdfEngine(doc, layout) {
    const view = $('#rView');
    let vertical = layout === 'scroll', page = 1, zoom = 1, rendering = null, wrap = null, canvas = null, observer = null, slots = [];
    const n = doc.numPages;

    // ↔ horizontal: one page at a time, fitted to the screen
    async function render() {
      const token = {}; rendering = token;
      const p = await doc.getPage(page);
      if (rendering !== token) return;
      const r = view.getBoundingClientRect();
      const base = p.getViewport({ scale: 1 });
      const fit = Math.min(r.width / base.width, r.height / base.height) * zoom;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const vp = p.getViewport({ scale: fit * dpr });
      canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
      canvas.style.width = Math.ceil(vp.width / dpr) + 'px'; canvas.style.height = Math.ceil(vp.height / dpr) + 'px';
      wrap.classList.toggle('zoomed', zoom > 1);
      $('#reader').classList.toggle('pdf-zoomed', zoom > 1);      // zoomed: drag to move around, use the ‹ › buttons to turn
      await p.render({ canvasContext: canvas.getContext('2d'), canvas, viewport: vp }).promise.catch(() => {});
      changed();
    }

    // ↕ vertical: all pages under each other, fitted to the width. A page is drawn when it comes
    // near the screen and cleared again when far away (keeps phones fast with long PDFs).
    async function drawSlot(i) {
      const s = slots[i]; if (s.drawn || s.busy) return;
      s.busy = true;
      const p = await doc.getPage(i + 1);
      const width = s.el.clientWidth;
      const base = p.getViewport({ scale: 1 });
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      const vp = p.getViewport({ scale: (width / base.width) * dpr });
      const c = s.el.querySelector('canvas');
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      s.el.style.aspectRatio = `${base.width} / ${base.height}`;
      await p.render({ canvasContext: c.getContext('2d'), canvas: c, viewport: vp }).promise.catch(() => {});
      s.drawn = true; s.busy = false;
    }
    function clearFar() { slots.forEach((s, i) => { if (s.drawn && Math.abs(i + 1 - page) > 8) { const c = s.el.querySelector('canvas'); c.width = c.height = 0; s.drawn = false; } }); }
    async function buildVertical() {
      const first = (await doc.getPage(1)).getViewport({ scale: 1 });
      wrap.classList.add('vertical'); wrap.style.setProperty('--pdfw', Math.round(100 * zoom) + '%'); wrap.style.setProperty('--pz', zoom);
      slots = [...Array(n)].map((_, i) => {
        const d = el('div', 'r-pdfpage'); d.dataset.p = i + 1; d.style.aspectRatio = `${first.width} / ${first.height}`;
        d.append(el('canvas')); wrap.append(d); return { el: d, drawn: false };
      });
      observer = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) drawSlot(Number(e.target.dataset.p) - 1); }), { root: wrap, rootMargin: '900px 0px' });
      slots.forEach(s => observer.observe(s.el));
      let atEnd = false;
      wrap.addEventListener('scroll', () => {
        const top = wrap.scrollTop + 40;
        let i = slots.findIndex(s => s.el.offsetTop + s.el.offsetHeight > top); if (i < 0) i = n - 1;
        if (i + 1 !== page) { page = i + 1; clearFar(); }
        changed();
        const bottom = wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 4;
        if (bottom && !atEnd) changed(true);
        atEnd = bottom;
      }, { passive: true });
      requestAnimationFrame(() => { slots[page - 1].el.scrollIntoView(); changed(); });
    }
    function build() {
      if (observer) observer.disconnect();
      if (wrap) wrap.remove();
      wrap = el('div', 'r-pdf'); view.append(wrap);
      $('#reader').classList.toggle('scroll-mode', vertical);
      $('#reader').classList.remove('pdf-zoomed');
      if (vertical) return buildVertical();
      canvas = el('canvas'); wrap.append(canvas);
      return render();
    }
    const scrollToPage = () => { if (slots[page - 1]) slots[page - 1].el.scrollIntoView(); changed(); };
    return {
      open: pos => { page = HUB.clamp((pos && pos.page) || 1, 1, n); return build(); },
      next: () => { if (vertical) { wrap.scrollBy({ top: wrap.clientHeight * 0.85, behavior: 'smooth' }); return; } if (page < n) { page++; wrap.scrollTo(0, 0); render(); } else changed(true); },
      prev: () => { if (vertical) { wrap.scrollBy({ top: -wrap.clientHeight * 0.85, behavior: 'smooth' }); return; } if (page > 1) { page--; wrap.scrollTo(0, 0); render(); } },
      goPercent: p => { page = HUB.clamp(Math.round(p * (n - 1)) + 1, 1, n); if (vertical) scrollToPage(); else render(); },
      state: () => ({ pos: { page }, percent: (page / n) * 100, label: `Page ${page} / ${n}`, atEnd: page === n }),
      relayout: build,
      setZoom: z => { zoom = z; build(); },
      zoom: () => zoom,
      setMode: m => { vertical = m === 'scroll'; zoom = 1; return build(); },
      mode: () => (vertical ? 'scroll' : 'page'),
      close: () => { if (observer) observer.disconnect(); $('#reader').classList.remove('pdf-zoomed', 'scroll-mode'); if (wrap) wrap.remove(); try { doc.destroy ? doc.destroy() : doc.loadingTask && doc.loadingTask.destroy(); } catch { /* closed */ } },
      kind: 'pdf'
    };
  }

  /* =================================== comics =================================== */
  function ComicEngine(comic, b) {
    const view = $('#rView');
    const cache = new Map();                                  // page index → blob URL (only a few kept)
    let page = 0, mode = layoutOf(b), box = null, observer = null;
    const n = comic.pages.length;
    const url = async i => {
      if (cache.has(i)) return cache.get(i);
      const u = URL.createObjectURL(await comic.zip.file(comic.pages[i]).async('blob'));
      cache.set(i, u);
      // keep memory low on phones: forget pictures far away from the current page
      if (cache.size > 14) for (const [k, v] of cache) {
        if (Math.abs(k - page) > 6) {
          URL.revokeObjectURL(v); cache.delete(k);
          const im = box && box.querySelector(`img[data-i="${k}"]`); if (im) im.removeAttribute('src');   // webtoon: reloads when it comes near again
        }
      }
      return u;
    };
    async function showPage() {
      const img = box.querySelector('img');
      img.src = await url(page);
      img.alt = `Page ${page + 1}`;
      [1, 2, -1].forEach(d => { if (page + d >= 0 && page + d < n) url(page + d); });   // preload neighbours
      changed();
    }
    function build() {
      if (observer) observer.disconnect();
      if (box) box.remove();
      box = el('div', 'r-comic ' + mode);
      view.append(box);
      $('#reader').classList.toggle('scroll-mode', mode === 'scroll');
      if (mode === 'page') { box.append(el('img')); return showPage(); }
      // webtoon: all pages under each other, pictures load when they come near the screen
      const imgs = comic.pages.map((p, i) => { const im = el('img', 'lazy'); im.dataset.i = i; im.alt = `Page ${i + 1}`; box.append(im); return im; });
      observer = new IntersectionObserver(entries => entries.forEach(async e => {
        if (e.isIntersecting && !e.target.getAttribute('src')) e.target.src = await url(Number(e.target.dataset.i));
      }), { root: box, rootMargin: '1200px 0px' });
      imgs.forEach(im => observer.observe(im));
      box.addEventListener('scroll', () => {
        const top = box.scrollTop + 40;
        let i = imgs.findIndex(im => im.offsetTop + im.offsetHeight > top);
        if (i < 0) i = n - 1;
        if (i !== page) { page = i; changed(); }
        if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4) changed(true);
      }, { passive: true });
      requestAnimationFrame(async () => { imgs[page].src = await url(page); setTimeout(() => imgs[page].scrollIntoView(), 60); changed(); });
    }
    return {
      open: pos => { page = HUB.clamp((pos && pos.page) || 0, 0, n - 1); return build(); },
      next: () => { if (mode === 'scroll') { box.scrollBy({ top: box.clientHeight * 0.85, behavior: 'smooth' }); return; } if (page < n - 1) { page++; showPage(); } else changed(true); },
      prev: () => { if (mode === 'scroll') { box.scrollBy({ top: -box.clientHeight * 0.85, behavior: 'smooth' }); return; } if (page > 0) { page--; showPage(); } },
      goPercent: p => { page = HUB.clamp(Math.round(p * (n - 1)), 0, n - 1); if (mode === 'page') showPage(); else build(); },
      state: () => ({ pos: { page }, percent: ((page + 1) / n) * 100, label: `Page ${page + 1} / ${n}`, atEnd: page === n - 1 }),
      relayout: () => {},
      setMode: m => { mode = m; build(); },
      mode: () => mode,
      close: () => { if (observer) observer.disconnect(); cache.forEach(u => URL.revokeObjectURL(u)); if (box) box.remove(); $('#reader').classList.remove('scroll-mode'); },
      kind: 'comic'
    };
  }

  /* ================================ shared frame ================================ */
  function changed(hitEnd) {
    if (!engine) return;
    const s = engine.state();
    $('#rPage').textContent = s.label;
    $('#rPct').textContent = Math.round(s.percent) + '%';
    $('#rSlider').value = String(Math.round(s.percent * 10));
    clearTimeout(progressTimer);
    pending = Object.assign({}, s, { atEnd: s.atEnd || !!hitEnd });
    progressTimer = setTimeout(() => { const p = pending; pending = null; if (p) opts.onProgress(p); }, 600);
    if (hitEnd) {
      const c = opts.chapters;
      if (c && c.index < c.list.length - 1) showNextChapter();       // series: offer the next chapter
      else HUB.toast(c ? 'Last chapter done 🎉 – marked as finished' : 'The end 🎉 – marked as finished');
    }
  }
  /* "Next chapter ▶" button at the end of a chapter (series). A second "next" press also goes on. */
  function showNextChapter() {
    const c = opts.chapters;
    let b = $('#rNextCh');
    if (b && !b.hidden) { if (Date.now() - lastNextPress < 400) { b.hidden = true; c.onPick(c.index + 1); } return; }   // only a real "next" press goes on (not scrolling)
    if (!b) { b = el('button', 'r-nextch'); b.id = 'rNextCh'; b.type = 'button'; $('.r-stage').append(b); }
    b.textContent = 'Next chapter ▶  ' + (c.list[c.index + 1].title || '');
    b.hidden = false;
    b.onclick = () => { b.hidden = true; c.onPick(c.index + 1); };
  }
  const hideNextChapter = () => { const b = $('#rNextCh'); if (b) b.hidden = true; };
  const isRtl = () => engine && engine.kind === 'comic' && book.dir === 'rtl';
  let lastNextPress = 0, pending = null;
  /** Save the last position right now (used before switching chapter, so "read" is never lost). */
  async function flush() { clearTimeout(progressTimer); const p = pending; pending = null; if (p && opts) await opts.onProgress(p); }
  const goForward = () => { lastNextPress = Date.now(); return engine && engine.next(); };
  const goBack = () => engine && engine.prev();
  const tapLeft = () => (isRtl() ? goForward() : goBack());
  const tapRight = () => (isRtl() ? goBack() : goForward());

  function applyTheme() {
    const t = THEMES[prefs.theme] || THEMES.light;
    const r = $('#reader');
    r.style.setProperty('--r-bg', t.bg); r.style.setProperty('--r-fg', t.fg);
    r.dataset.theme = prefs.theme;
  }
  function toggleChrome(force) {
    chromeHidden = force !== undefined ? force : !chromeHidden;
    $('#reader').classList.toggle('chrome-hidden', chromeHidden);
  }

  /** The Aa panel: settings that fit the open format. */
  function showSettings() {
    const p = $('#rPanel'); p.textContent = ''; p.hidden = false;
    const head = el('div', 'rp-head'); head.append(el('b', '', 'Reading settings')); const x = el('button', 'rp-x', '✕'); x.onclick = () => { p.hidden = true; }; head.append(x); p.append(head);
    const row = (label, ...ctrls) => { const r = el('div', 'rp-row'); r.append(el('span', 'rp-label', label)); const c = el('div', 'rp-ctrls'); c.append(...ctrls); r.append(c); p.append(r); };
    const btn = (text, on, fn) => { const b = el('button', 'rp-btn' + (on ? ' on' : ''), text); b.type = 'button'; b.onclick = () => { fn(); showSettings(); }; return b; };
    row('Theme', ...Object.keys(THEMES).map(k => btn({ light: 'Light', sepia: 'Sepia', dark: 'Dark' }[k], prefs.theme === k, () => { prefs.theme = k; savePrefs(); applyTheme(); if (engine.kind === 'text') engine.relayout(); })));
    if (engine.kind === 'text') {
      row('Text size', btn('A−', false, () => { prefs.size = Math.max(12, prefs.size - 1); savePrefs(); engine.relayout(); }), el('span', 'rp-val', prefs.size + 'px'), btn('A+', false, () => { prefs.size = Math.min(34, prefs.size + 1); savePrefs(); engine.relayout(); }));
      row('Font', btn('Serif', prefs.font === 'serif', () => { prefs.font = 'serif'; savePrefs(); engine.relayout(); }), btn('Sans', prefs.font === 'sans', () => { prefs.font = 'sans'; savePrefs(); engine.relayout(); }));
      row('Line spacing', ...[1.35, 1.6, 1.9].map(v => btn({ 1.35: 'Tight', 1.6: 'Normal', 1.9: 'Wide' }[v], prefs.line === v, () => { prefs.line = v; savePrefs(); engine.relayout(); })));
      row('Margins', ...[12, 22, 40].map(v => btn({ 12: 'Small', 22: 'Normal', 40: 'Wide' }[v], prefs.margin === v, () => { prefs.margin = v; savePrefs(); engine.relayout(); })));
    }
    // Layout: ↔ pages sideways or ↕ scroll down – saved for this book, and your default for new ones
    row('Layout', btn('↔ Horizontal', engine.mode() === 'page', () => setLayout('page')), btn(engine.kind === 'comic' ? '↕ Vertical (webtoon)' : '↕ Vertical (scroll)', engine.mode() === 'scroll', () => setLayout('scroll')));
    if (engine.kind === 'comic') {
      row('Direction', btn('Left → right', book.dir !== 'rtl', () => { book.dir = 'ltr'; opts.onChangeBookSettings({ dir: 'ltr' }); }), btn('Manga ← (right to left)', book.dir === 'rtl', () => { book.dir = 'rtl'; opts.onChangeBookSettings({ dir: 'rtl' }); }));
    }
    if (engine.kind === 'pdf') row('Zoom', ...[1, 1.5, 2, 3].map(z => btn('×' + z, engine.zoom() === z, () => engine.setZoom(z))));
  }

  /** Switch ↔/↕ for the open book: saved on the book (synced) and as default for this kind of book. */
  async function setLayout(m) {
    if (!engine || !engine.setMode || engine.mode() === m) return;
    book.layout = m;
    const ch = { layout: m };
    if (engine.kind === 'comic') { book.mode = m; ch.mode = m; }   // older versions read "mode" for comics
    prefs.layoutDefault = Object.assign({}, prefs.layoutDefault, { [kindKey(book)]: m }); savePrefs();
    await engine.setMode(m);
    $('#reader').classList.toggle('scroll-mode', m === 'scroll');
    opts.onChangeBookSettings(ch);
  }

  /** The ☰ panel: chapters (EPUB) or a page jump. */
  function showToc() {
    const p = $('#rPanel'); p.textContent = ''; p.hidden = false;
    const head = el('div', 'rp-head'); head.append(el('b', '', opts.chapters ? 'Chapters' : engine.kind === 'text' ? 'Contents' : 'Go to page')); const x = el('button', 'rp-x', '✕'); x.onclick = () => { p.hidden = true; }; head.append(x); p.append(head);
    if (opts.chapters) {                                       // series: every chapter, current one marked
      const c = opts.chapters, list = el('div', 'rp-toc');
      c.list.forEach((ch, i) => {
        const b = el('button', 'rp-tocitem' + (i === c.index ? ' cur' : ''), (i === c.index ? '▶ ' : ch.read ? '✓ ' : '') + (ch.title || 'Chapter ' + (i + 1)));
        b.type = 'button'; b.onclick = () => { p.hidden = true; if (i !== c.index) c.onPick(i); };
        list.append(b);
      });
      p.append(list);
      p.append(el('div', 'rp-label', engine.kind === 'text' ? 'In this chapter' : 'Go to page'));
    }
    const toc = engine.toc ? engine.toc() : [];
    if (toc.length) {
      const list = el('div', 'rp-toc');
      // the entry you are in: the last one that starts in the current file (or before it)
      const curCh = engine.chapter ? engine.chapter() : -1;
      let cur = -1; toc.forEach((t, i) => { if (t.ch < curCh || (t.ch === curCh && (!t.frag || !engine.passed || engine.passed(t.frag)))) cur = i; });
      toc.forEach((t, i) => {
        const b = el('button', 'rp-tocitem' + (i === cur ? ' cur' : ''), t.title); b.type = 'button';
        b.style.paddingLeft = (4 + Math.min(4, t.depth || 0) * 16) + 'px';
        b.onclick = () => { p.hidden = true; if (t.ch >= 0) engine.goChapter(t.ch, t.frag); };
        list.append(b);
      });
      requestAnimationFrame(() => { const c = list.querySelector('.cur'); if (c) c.scrollIntoView({ block: 'center' }); });
      p.append(list);
    } else {
      const s = engine.state();
      const inp = el('input'); inp.type = 'number'; inp.min = 1; inp.value = (s.pos.page || 0) + (engine.kind === 'comic' ? 1 : 0);
      const go = el('button', 'rp-btn on', 'Go'); go.type = 'button';
      go.onclick = () => { p.hidden = true; const total = Number((s.label.match(/\/\s*(\d+)/) || [, 1])[1]); engine.goPercent((Number(inp.value) - 1) / Math.max(1, total - 1)); };
      const r = el('div', 'rp-row'); r.append(inp, go); p.append(r);
    }
  }

  function onKey(e) {
    if ($('#reader').hidden || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); tapRight(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); tapLeft(); }
    else if (e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); goForward(); }
    else if (e.key === 'PageUp') { e.preventDefault(); goBack(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (!$('#rPanel').hidden) $('#rPanel').hidden = true; else close(); }
  }

  /* tap zones + swipe on top of the page (not in webtoon mode, where you scroll) */
  function wireTouch() {
    const layer = $('#rTap');
    let x0 = null, y0 = 0, t0 = 0;
    layer.onpointerdown = e => { x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); };
    layer.onpointerup = e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (!$('#rPanel').hidden) { $('#rPanel').hidden = true; return; }
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { (dx < 0 ? tapRight : tapLeft)(); return; }      // swipe
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10 || Date.now() - t0 > 600) return;
      if (engine && engine.linkAt && engine.linkAt(e.clientX, e.clientY)) return;     // tapped a link in the book
      const w = layer.clientWidth, x = e.clientX - layer.getBoundingClientRect().left;
      if (x < w * 0.3) tapLeft(); else if (x > w * 0.7) tapRight(); else toggleChrome();
    };
    // vertical comics and PDFs: a tap on the page shows/hides the bars (books do this inside their frame)
    $('#rView').onclick = e => { if (engine && engine.kind !== 'text' && engine.mode && engine.mode() === 'scroll' && !e.target.closest('button')) toggleChrome(); };
  }

  let resizeTimer = null;
  const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => engine && engine.relayout(), 250); };

  async function open(b, blob, options) {
    if (engine) { await flush(); engine.close(); engine = null; }   // switching chapter in a series
    hideNextChapter();
    opts = options; book = b;
    const r = $('#reader');
    r.hidden = false; r.classList.remove('chrome-hidden'); chromeHidden = false;
    document.body.classList.add('reading');
    $('#rTitle').textContent = b.title || 'Untitled';
    $('#rPanel').hidden = true;
    $('#rView').textContent = '';
    applyTheme();
    $('#rToc').hidden = b.format === 'cbz' && !options.chapters;
    try {
      if (b.format === 'epub') {
        const e = await LIB.openEpub(blob);
        LIB._spineHrefs = e.spine.map(s => s.href);
        const spineIdx = href => { const i = e.spine.findIndex(sp => sp.href === href); return i >= 0 ? i : e.spine.findIndex(sp => sp.href.toLowerCase() === String(href).toLowerCase()); };
        const toc = e.toc.map(t => ({ title: t.title, ch: spineIdx(t.href), frag: t.frag || '', depth: t.depth || 0 })).filter(t => t.ch >= 0);
        engine = TextEngine(e.spine.length, async i => {
          const path = e.spine[i].href;
          const html = await e.zip.file(path).async('string');
          // inline the chapter's own stylesheets (only from inside the book)
          let css = '';
          const links = [...html.matchAll(/<link[^>]+href=["']([^"']+\.css)["'][^>]*>/gi)].map(m => e.resolve(m[1], path));
          for (const c of links) { const f = e.zip.file(c); if (f) css += await f.async('string'); }
          return { html, css, base: path, xhtml: /\.x?html?$/i.test(path) && /xmlns/.test(html.slice(0, 600)), image: async src => { const f = e.zip.file(e.resolve(src, path)); return f ? f.async('blob') : null; } };
        }, toc, (h, base) => { const x = LIB.splitHref(h, base); return x.path + (x.frag ? '#' + x.frag : ''); }, layoutOf(b));
      } else if (b.format === 'txt') {
        const text = await blob.text();
        const parts = []; const CH = 30000;
        for (let i = 0; i < text.length; i += CH) { let end = Math.min(text.length, i + CH); const nl = text.indexOf('\n\n', end); if (nl > 0 && nl - end < 4000) end = nl; parts.push(text.slice(i, end)); i = end - CH; }
        LIB._spineHrefs = [];
        engine = TextEngine(parts.length, async i => ({ html: '<body>' + parts[i].split(/\n\s*\n/).map(pp => '<p>' + HUB.esc(pp).replace(/\n/g, '<br>') + '</p>').join('') + '</body>' }), [], null, layoutOf(b));
      } else if (b.format === 'pdf') {
        engine = PdfEngine(await LIB.openPdf(blob), layoutOf(b));
      } else if (b.format === 'cbz') {
        engine = ComicEngine(await LIB.openComic(blob), b);
      } else throw new Error('unknown format');
      // ↕ vertical: the page scrolls itself, so the tap layer steps aside
      $('#reader').classList.toggle('scroll-mode', engine.mode && engine.mode() === 'scroll');
      await engine.open(b.pos);
    } catch (err) {
      $('#rView').append(el('div', 'r-error', 'This file could not be opened: ' + err.message));
    }
  }

  function close() {
    clearTimeout(progressTimer);
    if (engine) {
      const s = Object.assign(engine.state(), pending && pending.atEnd ? { atEnd: true } : {});
      pending = null;
      opts.onProgress(s);                                     // save the exact place right away
      engine.close();
    }
    engine = null;
    hideNextChapter();
    $('#reader').hidden = true;
    document.body.classList.remove('reading');
    if (opts && opts.onClose) opts.onClose();
  }

  // wire the frame once
  document.addEventListener('DOMContentLoaded', () => {
    $('#rBack').onclick = close;
    // 📝 a note about what you are reading → saved in the Notes card (tag "book", synced)
    $('#rNote').onclick = () => {
      if (!engine || !HUB.records) return;
      const at = engine.state().label;
      const text = prompt(`Note – ${book.title}\n(${at})`);
      if (!text || !text.trim()) return;
      HUB.records('notes', 'notes/notes.json').put({ title: `${book.title} – ${at}`.slice(0, 140), body: text.trim(), tags: ['book'], pinned: false, source: { book: book.title, at } });
      HUB.toast('Saved in Notes 📝');
    };
    $('#rSet').onclick = () => ($('#rPanel').hidden || !$('#rPanel').querySelector('.rp-label') ? showSettings() : ($('#rPanel').hidden = true));
    $('#rToc').onclick = () => ($('#rPanel').hidden ? showToc() : ($('#rPanel').hidden = true));
    $('#rSlider').oninput = () => engine && engine.goPercent(Number($('#rSlider').value) / 1000);
    $('#rPrev').onclick = tapLeft;
    $('#rNext').onclick = tapRight;
    wireTouch();
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', () => { if (document.hidden && engine) opts.onProgress(engine.state()); });
  });

  LIB.reader = { open, close, flush, isOpen: () => !!engine };
})(window.LIB);
