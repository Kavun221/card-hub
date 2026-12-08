/*
 * ============================================================================
 *  lib-sources.js – "Get Books": searching online libraries, and SOURCE EXTENSIONS.
 * ============================================================================
 *  A source is a small record: { id, name, type, url, enabled, builtIn?, user? }
 *    type 'gutendex'  Project Gutenberg through the Gutendex search service (JSON)
 *    type 'archive'   Internet Archive (public-domain texts with an EPUB/PDF file)
 *    type 'opds'      any OPDS catalog – the standard used by e-book sites and by home
 *                     book servers (Calibre-Web, Kavita, Komga, COPS). Adding your own
 *                     source = pasting its OPDS address in the Sources tab.
 *  Your list of sources syncs between devices (lib-sync.js). Usernames/passwords for a
 *  source are kept ONLY on the device where you type them (localStorage), never synced.
 *
 *  Getting files from other websites
 *    A web page may only read another site's files if that site allows it (CORS).
 *    LIB.fetchFrom(url) tries, in this order:
 *      1. the site directly (works when the site allows it, e.g. OPDS servers with CORS)
 *      2. your PC server (only when the page runs on http://127.0.0.1:8080) → /api/fetch
 *      3. your online DOWNLOAD HELPER (a free Cloudflare Worker you set up once, see
 *         card-hub-data/docs/download-helper.md) → works on GitHub Pages and the iPhone app
 *    The helper's address + key are set under Sources → Download helper. They sync to your
 *    other devices through your private repository (so you type them only once).
 *
 *  Functions (window.LIB)
 *    LIB.DEFAULT_SOURCES           the built-in sources
 *    LIB.sources() / LIB.saveSources(list)
 *    LIB.search(src, query, page)  → { items: [result], next }   result = { title, author, year, lang,
 *                                    cover, download: [{ url, type }], folder?: url }
 *    LIB.download(result)          → File (bytes + a file name), ready for LIB.importFile
 *    LIB.helper() / LIB.setHelper({ url, key }) / LIB.testHelper()   the download helper
 *    LIB.newHelperKey()            a new random key (32 random bytes, for HELPER_KEY)
 * ============================================================================
 */
window.LIB = window.LIB || {};
(function (LIB) {
  'use strict';
  LIB.DEFAULT_SOURCES = [
    { id: 'gutenberg', name: 'Project Gutenberg', type: 'gutendex', url: 'https://gutendex.com', enabled: true, builtIn: true, note: '70 000+ free public-domain books' },
    { id: 'archive', name: 'Internet Archive', type: 'archive', url: 'https://archive.org', enabled: true, builtIn: true, note: 'Public-domain texts with an EPUB or PDF file' },
    { id: 'gutenberg-opds', name: 'Project Gutenberg (OPDS)', type: 'opds', url: 'https://www.gutenberg.org/ebooks/search.opds/', enabled: false, builtIn: true, note: 'The official Gutenberg catalog' },
    { id: 'standardebooks', name: 'Standard Ebooks', type: 'opds', url: 'https://standardebooks.org/feeds/opds', enabled: false, builtIn: true, note: 'Beautifully formatted classics (their OPDS feed may need a free account)' }
  ];
  const ACQ_TYPES = { 'application/epub+zip': 'epub', 'application/pdf': 'pdf', 'application/x-cbz': 'cbz', 'application/vnd.comicbook+zip': 'cbz', 'application/zip': 'cbz', 'text/plain': 'txt' };
  const RANK = { epub: 0, cbz: 1, pdf: 2, txt: 3 };

  LIB.sources = () => {
    const saved = HUB.store.get('libSources', null);
    if (!saved) return LIB.DEFAULT_SOURCES.map(s => Object.assign({ updated: 1 }, s));
    // built-in sources added in a later version appear automatically
    LIB.DEFAULT_SOURCES.forEach(d => { if (!saved.some(s => s.id === d.id)) saved.push(Object.assign({ updated: 1 }, d)); });
    return saved.filter(s => !s.deleted);
  };
  LIB.allSourcesWithDeleted = () => HUB.store.get('libSources', null) || LIB.sources();
  LIB.saveSources = list => HUB.store.set('libSources', list);
  // logins for sources: this device only
  LIB.sourceLogin = id => (HUB.store.get('libSourceLogins', {}) || {})[id] || null;
  LIB.setSourceLogin = (id, user, pass) => { const all = HUB.store.get('libSourceLogins', {}) || {}; if (user) all[id] = { user, pass }; else delete all[id]; HUB.store.set('libSourceLogins', all); };

  /* ----------------------------- download helper ----------------------------- */
  LIB.helper = () => { const h = HUB.store.get('libHelper', null); return h && h.url && h.key ? h : null; };
  LIB.helperRecord = () => HUB.store.get('libHelper', null);                 // incl. "removed" record, for sync
  // ☁ the key only travels to the data repo if you tick it (hub:libKeySync, off by default – 8.7)
  LIB.keySync = () => HUB.store.get('libKeySync', false) === true;
  LIB.setKeySync = on => { HUB.store.set('libKeySync', !!on); const h = HUB.store.get('libHelper', null); if (h) HUB.store.set('libHelper', Object.assign({}, h, { updated: Date.now() })); };
  /** the helper record as it is sent to the data repo: without the key unless key sync is on */
  LIB.helperOut = () => { const h = LIB.helperRecord(); if (!h || LIB.keySync() || !h.url) return h; return Object.assign({}, h, { key: '', keyLocal: true }); };
  /** an incoming record without the key (keyLocal) keeps this device's key when the address is the same */
  LIB.helperIn = inc => { const mine = LIB.helperRecord(); if (inc && inc.keyLocal && mine && mine.key && mine.url === inc.url) { const o = Object.assign({}, inc, { key: mine.key }); delete o.keyLocal; return o; } return inc; };
  LIB.setHelper = h => HUB.store.set('libHelper', Object.assign({ url: '', key: '' }, h, { updated: h && h.updated || Date.now() }));
  LIB.newHelperKey = () => {
    const b = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');   // 43 characters, URL-safe
  };
  const helperUrl = (h, extra) => h.url.replace(/\/+$/, '') + '/?' + extra;
  LIB.testHelper = async (h = LIB.helper()) => {
    if (!h) throw new Error('add the helper address and key first');
    let res;
    try { res = await fetch(helperUrl(h, 'ping=1'), { headers: { 'X-Helper-Key': h.key }, credentials: 'omit' }); }
    catch { throw new Error('the helper could not be reached – check the address (https://….workers.dev)'); }
    const text = await res.text();
    if (!res.ok) throw new Error(text || ('the helper answered ' + res.status));
    return 'the helper works';
  };

  const viaServer = () => /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  /** Get a URL from another site: directly if it allows it, otherwise through the PC server. */
  LIB.fetchFrom = async (url, { binary = false, login = null } = {}) => {
    if (!/^https?:\/\//i.test(url)) throw new Error('only http(s) addresses are allowed');
    const headers = {};
    if (login && login.user) {
      if (!/^https:/i.test(url) && !viaServer()) throw new Error('a password is only sent over https');
      headers.Authorization = 'Basic ' + btoa(unescape(encodeURIComponent(login.user + ':' + login.pass)));
    }
    let res = null, direct = null;
    try { res = await fetch(url, { headers, credentials: 'omit', referrerPolicy: 'no-referrer' }); }
    catch (e) { direct = e; }
    let viaPc = false;
    if (!res && viaServer()) {
      viaPc = true;
      const h = { 'X-Requested-With': 'card-hub' };
      if (headers.Authorization) h['X-Upstream-Authorization'] = headers.Authorization;
      res = await fetch('/api/fetch?url=' + encodeURIComponent(url), { headers: h });
    }
    const helper = LIB.helper();
    let viaHelper = false;
    if (!res && helper) {
      viaHelper = true;
      const h = { 'X-Helper-Key': helper.key };
      if (headers.Authorization) h['X-Upstream-Authorization'] = headers.Authorization;
      try { res = await fetch(helperUrl(helper, 'url=' + encodeURIComponent(url)), { headers: h, credentials: 'omit', referrerPolicy: 'no-referrer' }); }
      catch { throw new Error('your download helper could not be reached – check the address under Sources → Download helper'); }
      if (res.status === 403 || res.status === 500) { const t = await res.text(); throw new Error('download helper: ' + t); }
    }
    if (!res) {
      const err = new Error('this source doesn’t let web pages download from it directly. Set up the free download helper once (Sources → Download helper) and it works here too – or get the book on your PC (start-windows.bat).');
      err.cors = true; throw err;
    }
    if ((viaPc || viaHelper) && res.status === 502) throw new Error('could not reach the source – check your internet connection');
    if (res.status === 401 || res.status === 403) throw new Error('the source asked for a login – add your username and password under Sources');
    if (!res.ok) throw new Error(`the source answered ${res.status}`);
    return binary ? res.blob() : res.text();
  };

  /* ------------------------------- Gutendex -------------------------------- */
  async function gutendex(src, q, page) {
    const url = page && /^https?:/.test(page) ? page : `${src.url.replace(/\/$/, '')}/books/?${q ? 'search=' + encodeURIComponent(q) : 'sort=popular'}`;
    const data = JSON.parse(await LIB.fetchFrom(url));
    const items = (data.results || []).map(b => {
      const f = b.formats || {};
      const dl = [];
      // Gutenberg lists many formats; take EPUB, PDF and plain text (never their .zip bundles)
      Object.keys(f).forEach(t => {
        const type = t.startsWith('application/epub+zip') ? 'epub' : t.startsWith('application/pdf') ? 'pdf' : t.startsWith('text/plain') && !/\.zip$/i.test(f[t]) ? 'txt' : null;
        if (type) dl.push({ url: f[t], type });
      });
      const name = (b.authors && b.authors[0] && b.authors[0].name) || '';
      return {
        title: b.title, author: name.replace(/^([^,]+),\s*(.+)$/, '$2 $1'), year: '', lang: (b.languages || [])[0] || '',
        cover: f['image/jpeg'] || '', download: dl.filter(d => d.type).sort((a, c) => RANK[a.type] - RANK[c.type]),
        info: b.download_count ? `${b.download_count.toLocaleString()} downloads` : ''
      };
    }).filter(r => r.download.length);
    return { items, next: data.next || null };
  }

  /* ---------------------------- Internet Archive ---------------------------- */
  async function archive(src, q, page) {
    const p = Number(page) || 1;
    const query = `(${q ? `title:(${q}) OR creator:(${q})` : 'collection:gutenberg'}) AND mediatype:texts AND format:(EPUB OR PDF) AND NOT access-restricted-item:true`;
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=language&rows=30&page=${p}&output=json`;
    const data = JSON.parse(await LIB.fetchFrom(url));
    const docs = (data.response && data.response.docs) || [];
    const items = docs.map(d => ({
      title: d.title, author: Array.isArray(d.creator) ? d.creator[0] : d.creator || '', year: String(d.year || ''), lang: Array.isArray(d.language) ? d.language[0] : d.language || '',
      cover: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`, archiveId: d.identifier, download: [{ archive: d.identifier }]
    }));
    return { items, next: docs.length === 30 ? String(p + 1) : null };
  }
  async function archiveFile(identifier) {
    const meta = JSON.parse(await LIB.fetchFrom(`https://archive.org/metadata/${encodeURIComponent(identifier)}`));
    const files = meta.files || [];
    const pick = files.find(f => /\.epub$/i.test(f.name)) || files.find(f => /\.pdf$/i.test(f.name) && !/_text\.pdf$/i.test(f.name)) || files.find(f => /\.pdf$/i.test(f.name));
    if (!pick) throw new Error('no downloadable EPUB/PDF in this item');
    return { url: `https://archive.org/download/${encodeURIComponent(identifier)}/${pick.name.split('/').map(encodeURIComponent).join('/')}`, type: /\.epub$/i.test(pick.name) ? 'epub' : 'pdf' };
  }

  /* ---------------------------------- OPDS ---------------------------------- */
  const resolveUrl = (base, href) => { try { return new URL(href, base).href; } catch { return href; } };
  function parseFeed(text, base) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('this address is not an OPDS catalog');
    const local = (n, name) => [...n.children].filter(c => c.localName === name);
    const feed = doc.documentElement;
    const items = local(feed, 'entry').map(e => {
      const txt = name => { const x = local(e, name)[0]; return x ? x.textContent.trim() : ''; };
      const author = local(e, 'author').map(a => (local(a, 'name')[0] || {}).textContent || '').filter(Boolean).join(', ');
      const r = { title: txt('title'), author, year: (txt('issued') || txt('published') || txt('date') || '').slice(0, 4), lang: txt('language'), cover: '', download: [] };
      local(e, 'link').forEach(l => {
        const rel = l.getAttribute('rel') || '', type = (l.getAttribute('type') || '').split(';')[0].trim(), href = resolveUrl(base, l.getAttribute('href') || '');
        if (rel.startsWith('http://opds-spec.org/acquisition')) { const k = ACQ_TYPES[type] || (/\.epub$/i.test(href) ? 'epub' : /\.pdf$/i.test(href) ? 'pdf' : /\.cbz$/i.test(href) ? 'cbz' : null); if (k) r.download.push({ url: href, type: k }); }
        else if (/thumbnail/.test(rel) && !r.cover) r.cover = href;
        else if (/opds-spec.org\/(image|cover)/.test(rel)) r.cover = r.cover || href;
        else if (/atom\+xml|opds/.test(type) && (rel === 'subsection' || rel === '' || rel.includes('navigation') || rel === 'alternate')) r.folder = r.folder || href;
      });
      r.download.sort((a, c) => RANK[a.type] - RANK[c.type]);
      return r;
    }).filter(r => r.download.length || r.folder);
    const nextLink = local(feed, 'link').find(l => l.getAttribute('rel') === 'next');
    const search = local(feed, 'link').find(l => l.getAttribute('rel') === 'search');
    return { items, next: nextLink ? resolveUrl(base, nextLink.getAttribute('href')) : null, search: search ? { href: resolveUrl(base, search.getAttribute('href')), type: search.getAttribute('type') || '' } : null };
  }
  async function opdsSearchUrl(src, q) {
    if (/\{searchTerms\}/.test(src.url)) return src.url.replace('{searchTerms}', encodeURIComponent(q));
    const login = LIB.sourceLogin(src.id);
    const root = parseFeed(await LIB.fetchFrom(src.url, { login }), src.url);
    if (!root.search) throw new Error('this catalog has no search – browse it instead (empty search box)');
    let tpl = root.search.href;
    if (/opensearchdescription/.test(root.search.type)) {
      const os = new DOMParser().parseFromString(await LIB.fetchFrom(tpl, { login }), 'application/xml');
      const u = [...os.getElementsByTagName('*')].filter(n => n.localName === 'Url').find(n => /atom|opds/.test(n.getAttribute('type') || '')) || [...os.getElementsByTagName('*')].find(n => n.localName === 'Url');
      if (!u) throw new Error('this catalog’s search description is broken');
      tpl = resolveUrl(tpl, u.getAttribute('template'));
    }
    return tpl.replace(/\{searchTerms\??\}/, encodeURIComponent(q)).replace(/\{[^}]+\?\}/g, '').replace(/\{startPage\}/, '1').replace(/\{count\}/, '30');
  }
  async function opds(src, q, page) {
    const login = LIB.sourceLogin(src.id);
    const url = page && /^https?:/.test(page) ? page : q ? await opdsSearchUrl(src, q) : src.url;
    return parseFeed(await LIB.fetchFrom(url, { login }), url);
  }

  LIB.search = (src, q, page) => {
    if (src.type === 'gutendex') return gutendex(src, q, page);
    if (src.type === 'archive') return archive(src, q, page);
    if (src.type === 'opds') return opds(src, q, page);
    throw new Error('unknown source type');
  };

  /** Download the best file of a search result → a File for LIB.importFile. */
  LIB.download = async (result, src) => {
    let d = result.download[0];
    if (d && d.archive) d = await archiveFile(d.archive);
    if (!d) throw new Error('no downloadable file');
    const blob = await LIB.fetchFrom(d.url, { binary: true, login: src ? LIB.sourceLogin(src.id) : null });
    const safe = String(result.title || 'book').replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80).trim();
    return new File([blob], `${safe}.${d.type}`, { type: blob.type });
  };
})(window.LIB);
