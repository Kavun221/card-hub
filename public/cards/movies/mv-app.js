/*
 * ============================================================================
 *  mv-app.js – Movie & series picks (load last)
 * ============================================================================
 *  Home      filters (Movies / Series / Both · language · country · years), ▶ Play,
 *            your lists (♥ liked · ✕ not for me · 👁 seen) as text, your taste profile, ⚙ keys
 *  Play      a full-screen deck: one poster card at a time, like a dating app –
 *              swipe → or ♥ = like · swipe ← or ✕ = not for me · 👁 = already seen · ↶ undo
 *              tap the poster = details (synopsis, release date, ratings, cast, where to watch)
 *  Learning  every verdict is saved (synced: movies/list.json):
 *              { id: 'movie-123', kind, tmdb, title, year, poster, genres, lang, country, verdict: like|dislike|seen, at }
 *            taste() turns them into weights (genres, languages, decades; like +2, seen +1, dislike −2)
 *            and score() ranks the deck with them, plus the rating and popularity. Every like also
 *            pulls TMDB's recommendations for that title into the deck (hub:mvRecs).
 *  The batch of titles refreshes by itself every month (mv-api.js MV.batch).
 *  🍿 Movie night (movieNight()): 3 titles from your ♥ list (random or chosen) → share them as text
 *            for a vote, or vote right here by passing the phone around (one tap per person), or
 *            🎲 let fate decide with a little spin. The winner opens its details.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('movies');
  const store = HUB.records('movies', 'movies/list.json');
  // the keys, only when you choose to keep them in your private data repo (see setup())
  const keyStore = HUB.records('moviekeys', 'movies/keys.json');
  keyStore.onChange(() => {
    const d = $('#dlg');
    if (d.open && d.dataset.kind === 'keys' && MV.ready()) { d.close(); HUB.toast('🔑 Your key arrived from your other device'); }   // synced in while the key window was open
    if (!d.open && !$('#deckOv')) home();
  });
  const root = $('#mv');
  const LANGS = [['', 'Any language'], ['en', 'English'], ['no', 'Norwegian'], ['sv', 'Swedish'], ['da', 'Danish'], ['ta', 'Tamil'], ['hi', 'Hindi'], ['te', 'Telugu'], ['ml', 'Malayalam'], ['ko', 'Korean'], ['ja', 'Japanese'], ['zh', 'Chinese'], ['fr', 'French'], ['de', 'German'], ['es', 'Spanish'], ['it', 'Italian'], ['tr', 'Turkish']];
  const COUNTRIES = [['', 'Any country'], ['US', 'USA'], ['GB', 'United Kingdom'], ['NO', 'Norway'], ['SE', 'Sweden'], ['DK', 'Denmark'], ['IN', 'India'], ['LK', 'Sri Lanka'], ['KR', 'South Korea'], ['JP', 'Japan'], ['FR', 'France'], ['DE', 'Germany'], ['ES', 'Spain'], ['IT', 'Italy'], ['CA', 'Canada'], ['AU', 'Australia']];
  let f = Object.assign({ type: 'both', lang: '', country: '', from: '', to: '' }, HUB.store.get('mvFilters', {}) || {});
  let tab = 'like', deck = [], history = [], genres = {};
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const V = { like: ['♥', 'Liked'], dislike: ['✕', 'Not for me'], seen: ['👁', 'Seen'] };

  /* ------------------------------ taste profile ------------------------------ */
  function taste() {
    const w = { g: {}, l: {}, d: {} }, W = { like: 2, seen: 1, dislike: -2 };
    store.all().forEach(r => { const x = W[r.verdict] || 0; (r.genres || []).forEach(g => { w.g[g] = (w.g[g] || 0) + x; }); if (r.lang) w.l[r.lang] = (w.l[r.lang] || 0) + x; if (r.year) { const d = r.year.slice(0, 3); w.d[d] = (w.d[d] || 0) + x / 2; } });
    return w;
  }
  const score = (t, w) => (t.genres || []).reduce((a, g) => a + (w.g[g] || 0), 0) / Math.max(1, (t.genres || []).length) * 2 + (w.l[t.lang] || 0) * 0.6 + (w.d[(t.year || '').slice(0, 3)] || 0) * 0.4 + t.vote * 0.5 + Math.log10(1 + t.popularity) * 0.6 + (t.rec ? 1.5 : 0);
  const matches = t => (f.type === 'both' || t.kind === f.type) && (!f.lang || t.lang === f.lang) && (!f.country || (t.country || []).includes(f.country) || t.rec) && (!f.from || t.year >= String(f.from)) && (!f.to || t.year <= String(f.to));

  /* ---------------------------------- home ---------------------------------- */
  // home() waits for the genre list, so two calls close together (sync arriving, the key dialog
  // closing, coming back to the app) could both draw – the screen then showed everything twice.
  // Each call takes a number; only the newest one draws.
  let homeRun = 0;
  async function home() {
    const run = ++homeRun;
    root.textContent = '';
    if (!MV.ready()) { setup(true); return; }
    try { genres = await MV.genres(); } catch { genres = {}; }
    if (run !== homeRun) return;
    root.textContent = '';
    const p = el('div', 'panel');
    p.append(el('h2', '', 'What do you want to watch?'));
    const types = el('div', 'chips');
    [['both', '🎬📺 Both'], ['movie', '🎬 Movies'], ['tv', '📺 Series']].forEach(([k, t]) => { const c = el('button', 'chip' + (f.type === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { f.type = k; save(); home(); }; types.append(c); });
    p.append(types);
    const row = el('div', 'frow');
    const sel = (opts, v, label, key) => { const s = el('select'); opts.forEach(([a, b]) => s.append(new Option(b, a))); s.value = v; s.setAttribute('aria-label', label); s.onchange = () => { f[key] = s.value; save(); }; const w = el('label', 'fld'); w.append(el('span', '', label), s); row.append(w); };
    sel(LANGS, f.lang, 'Language', 'lang'); sel(COUNTRIES, f.country, 'Country', 'country');
    const yr = (label, key) => { const i = el('input'); i.type = 'number'; i.min = 1920; i.max = new Date().getFullYear() + 1; i.placeholder = key === 'from' ? '1990' : String(new Date().getFullYear()); i.value = f[key]; i.onchange = () => { f[key] = i.value ? String(HUB.clamp(Number(i.value), 1900, 2100)) : ''; save(); }; const w = el('label', 'fld'); w.append(el('span', '', label), i); row.append(w); };
    yr('From year', 'from'); yr('To year', 'to');
    p.append(row);
    const pr = el('div', 'row'); pr.append(btn('▶ Play', 'primary big', play), btn('🔄 New batch', 'sm', () => play(true), 'Fetch a fresh batch now'), el('span', 'grow'), btn('⚙', 'sm', () => setup(false), 'API keys'));
    p.append(pr, el('p', 'small muted', 'The batch of titles refreshes by itself every month and learns from your swipes.'));
    root.append(p);
    // lists
    const lp = el('div', 'panel');
    const tabs = el('div', 'chips');
    Object.entries(V).forEach(([k, [ic, n]]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), `${ic} ${n} (${store.all().filter(r => r.verdict === k).length})`); c.type = 'button'; c.onclick = () => { tab = k; home(); }; tabs.append(c); });
    lp.append(tabs);
    const list = store.all().filter(r => r.verdict === tab).sort((a, b) => b.at - a.at);
    const txt = el('div', 'bucket');
    if (!list.length) txt.append(el('p', 'muted', 'Nothing here yet – press ▶ Play and swipe.'));
    list.forEach(r => {
      const it = el('div', 'bi');
      const t = el('button', 'blink', `${r.title} (${r.year || '?'}) · ${r.kind === 'tv' ? 'series' : 'movie'}`); t.type = 'button'; t.onclick = () => details(r);
      const mv = el('select'); mv.append(new Option('move…', '')); Object.entries(V).filter(([k]) => k !== r.verdict).forEach(([k, [ic, n]]) => mv.append(new Option(`${ic} ${n}`, k))); mv.append(new Option('🗑 remove', 'x')); mv.setAttribute('aria-label', 'Move');
      mv.onchange = () => { if (mv.value === 'x') store.remove(r.id); else if (mv.value) store.put(Object.assign(r, { verdict: mv.value, at: Date.now() })); home(); };
      it.append(t, mv); txt.append(it);
    });
    lp.append(txt);
    if (store.all().filter(r => r.verdict === 'like').length >= 2) lp.append(btn('🍿 Movie night', 'sm primary', movieNight));
    if (list.length) lp.append(btn('⧉ Copy list as text', 'sm', async () => { const s = `${V[tab][0]} ${V[tab][1]}:\n` + list.map(r => `- ${r.title} (${r.year || '?'}, ${r.kind === 'tv' ? 'series' : 'movie'})`).join('\n'); try { await navigator.clipboard.writeText(s); HUB.toast('Copied'); } catch { HUB.toast('Copy not allowed here'); } }));
    root.append(lp);
    // taste
    const w = taste(), top = Object.entries(w.g).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5), avoid = Object.entries(w.g).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]).slice(0, 3);
    if (top.length || avoid.length) { const tp = el('div', 'panel'); tp.append(el('h2', '', '🧠 What Cardex learned about your taste')); if (top.length) tp.append(el('p', '', '♥ You like: ' + top.map(([g]) => genres[g] || g).join(', '))); if (avoid.length) tp.append(el('p', 'muted', '✕ Less for you: ' + avoid.map(([g]) => genres[g] || g).join(', '))); root.append(tp); }
    root.append(el('p', 'small muted attr', 'Data and images: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. Ratings: OMDb (Rotten Tomatoes, IMDb, Metacritic) if you add an OMDb key.'));
  }
  const save = () => HUB.store.set('mvFilters', f);

  function setup(first) {
    const d = $('#dlg'); d.textContent = ''; d.dataset.kind = 'keys'; const k = MV.keys();
    d.append(el('h2', '', '🔑 Movie data keys'));
    d.append(el('p', 'small muted', 'Cardex gets films and series from TMDB, a big free film database. You need your own free key – it takes two minutes. It is saved on this device and, if you tick ☁ below, in your private data repo for your other devices.'));
    const ol = el('ol', 'small'); ['Make a free account on themoviedb.org.', 'Settings → API → “Create” → Developer, accept, fill in (personal use).', 'Copy the “API Key” (or the “API Read Access Token”) and paste it below.', 'Optional – Rotten Tomatoes / IMDb scores: get a free key at omdbapi.com/apikey.aspx and paste it too.'].forEach(t => ol.append(el('li', '', t))); d.append(ol);
    const f1 = el('input'); f1.type = 'password'; f1.autocomplete = 'off'; f1.placeholder = k.tmdb ? 'saved – paste a new one to replace' : 'TMDB API key or read access token'; const w1 = el('label', 'fld'); w1.append(el('span', '', 'TMDB key'), f1); d.append(w1);
    const f2 = el('input'); f2.type = 'password'; f2.autocomplete = 'off'; f2.placeholder = k.omdb ? 'saved – paste a new one to replace' : 'optional'; const w2 = el('label', 'fld'); w2.append(el('span', '', 'OMDb key (for Rotten Tomatoes scores)'), f2); d.append(w2);
    const sl = el('label', 'fld chk'); const sc = el('input'); sc.type = 'checkbox'; sc.checked = MV.keysSynced() || !k.tmdb;
    sl.append(sc, el('span', '', '☁ Keep my keys in my private GitHub data repo, so my other devices (phone, PC) get them by themselves'));
    d.append(sl, el('p', 'small muted', 'The repo is private and only your devices with GitHub Sync can read it. Untick to keep the keys on this device only. The keys are never put in a backup file.'));
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', async () => {
      const nk = { tmdb: f1.value.trim() || k.tmdb, omdb: f2.value.trim() || k.omdb };
      MV.setKeys(nk);
      if (sc.checked && nk.tmdb) keyStore.put({ id: 'keys', tmdb: nk.tmdb, omdb: nk.omdb }); else if (keyStore.get('keys')) keyStore.remove('keys');
      d.close(); try { await MV.genres(); HUB.toast('Connected to TMDB 🎬'); } catch (e) { HUB.toast(e.message); } home(); }), btn(first ? 'Later' : 'Cancel', '', () => d.close()));
    d.append(r); d.showModal();
    if (first && !$('#mvNoKey')) {                       // only once – pressing “Add key” again just reopens the window
      const box = el('div'); box.id = 'mvNoKey';
      box.append(el('div', 'empty', '🎬 Add your free TMDB key (⚙) to start swiping.'), el('p', 'small muted', 'Already added it on another device? Turn on ☁ there (⚙ → Keep my keys…) and set up GitHub Sync here – the key arrives by itself.'), btn('🔑 Add key', 'primary', () => setup(true)));
      root.append(box);
    }
  }

  /* ---------------------------------- play ---------------------------------- */
  async function play(force) {
    const ov = el('div', 'deck-ov'); ov.id = 'deckOv';
    const close = btn('✕ Close', 'sm closebtn', () => { ov.remove(); home(); });
    const stage = el('div', 'stage'); const info = el('div', 'dinfo', 'Loading titles…');
    const ctl = el('div', 'ctl');
    ctl.append(btn('↶', 'round undo', undo, 'Undo'), btn('✕', 'round no', () => verdict('dislike'), 'Not for me'), btn('👁', 'round seen', () => verdict('seen'), 'Already seen'), btn('♥', 'round yes', () => verdict('like'), 'Like'));
    ov.append(close, stage, info, ctl); document.body.append(ov);
    try {
      const batch = await MV.batch(f, force === true);
      const recs = (HUB.store.get('mvRecs', []) || []).map(t => Object.assign(t, { rec: true }));
      const have = new Set(store.all().map(r => r.id)), w = taste(), seen = new Set();
      deck = recs.concat(batch).filter(t => !have.has(t.key) && matches(t) && !seen.has(t.key) && seen.add(t.key));
      deck.forEach(t => { t._s = score(t, w) + Math.random() * 1.2; });
      deck.sort((a, b) => b._s - a._s);
    } catch (e) { info.textContent = e.message; return; }
    history = [];
    show();
    function show() {
      stage.textContent = '';
      const t = deck[0];
      if (!t) { info.textContent = 'That’s all for now 🎉 – try other filters or 🔄 New batch.'; return; }
      info.textContent = `${t.title} · ${t.year || ''} · ${t.kind === 'tv' ? 'series' : 'movie'}${t.vote ? ` · ★ ${t.vote.toFixed(1)}` : ''}${t.rec ? ' · because you liked something similar' : ''}`;
      if (deck[1]) { const nb = el('div', 'pcard behind'); const im = el('img'); im.src = MV.img(deck[1].poster); im.alt = ''; nb.append(im); stage.append(nb); }
      const c = el('div', 'pcard'); c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', `${t.title} – tap for details, swipe right to like, left for not for me`);
      const img = el('img'); img.src = MV.img(t.poster); img.alt = t.title; img.draggable = false;
      const like = el('div', 'stamp like', 'LIKE'), nope = el('div', 'stamp nope', 'NOPE');
      c.append(img, like, nope); stage.append(c);
      let x0 = null, dx = 0;
      c.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
      c.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; like.style.opacity = String(Math.max(0, dx / 120)); nope.style.opacity = String(Math.max(0, -dx / 120)); });
      c.addEventListener('pointerup', () => { if (x0 === null) return; x0 = null; c.style.transition = ''; if (dx > 100) verdict('like'); else if (dx < -100) verdict('dislike'); else { c.style.transform = ''; like.style.opacity = nope.style.opacity = '0'; if (Math.abs(dx) < 6) details(t); } });
      c.addEventListener('keydown', e => { if (e.key === 'ArrowRight') verdict('like'); else if (e.key === 'ArrowLeft') verdict('dislike'); else if (e.key === 'Enter') details(t); });
      c.focus({ preventScroll: true });
    }
    function verdict(v) {
      const t = deck.shift(); if (!t) return;
      const card = stage.querySelector('.pcard:not(.behind)');
      if (card) { card.style.transform = `translateX(${v === 'like' ? 600 : v === 'dislike' ? -600 : 0}px) translateY(${v === 'seen' ? -600 : 0}px) rotate(${v === 'like' ? 25 : v === 'dislike' ? -25 : 0}deg)`; card.style.opacity = '0'; }
      const rec = store.put({ id: t.key, kind: t.kind, tmdb: t.id, title: t.title, year: t.year, poster: t.poster, genres: t.genres, lang: t.lang, country: t.country, verdict: v, at: Date.now() });
      history.push({ t, id: rec.id });
      if (window.SND) SND.play(v === 'like' ? 'right' : 'flip');
      if (v === 'like') MV.recommend(t).then(list => { const cur = HUB.store.get('mvRecs', []) || [], have = new Set(cur.map(x => x.key)); HUB.store.set('mvRecs', list.filter(x => !have.has(x.key)).slice(0, 8).concat(cur).slice(0, 120)); }).catch(() => {});
      setTimeout(show, 220);
    }
    function undo() { const h = history.pop(); if (!h) return; store.remove(h.id); deck.unshift(h.t); show(); }
    window.MVDECK = { verdict, deck: () => deck };
  }

  /* -------------------------------- 🍿 movie night -------------------------------- */
  function movieNight() {
    const liked = store.all().filter(r => r.verdict === 'like');
    let pick = liked.slice().sort(() => Math.random() - 0.5).slice(0, 3), votes = {};
    const d = $('#dlg'); d.classList.add('mvd');
    const paint = () => {
      d.textContent = ''; d.append(el('h2', '', '🍿 Movie night'));
      d.append(el('p', 'small muted', 'Three from your ♥ list. Vote by passing the phone around, share them, or let fate decide.'));
      const g = el('div', 'mn-grid');
      pick.forEach((t, i) => {
        const c = el('div', 'mn-card'); const im = el('img'); im.src = MV.img(t.poster, 'w342'); im.alt = '';
        c.append(im, el('b', '', `${t.title} (${t.year || '?'})`), el('div', 'mn-votes', '❤️'.repeat(votes[t.id] || 0) || '–'));
        const r = el('div', 'row'); r.append(btn('👍 Vote', 'sm primary', () => { votes[t.id] = (votes[t.id] || 0) + 1; if (window.SND) SND.play('tap'); paint(); }), btn('↻', 'sm', () => { const others = liked.filter(x => !pick.includes(x)); if (others.length) { pick[i] = others[Math.floor(Math.random() * others.length)]; paint(); } }, 'Swap for another'));
        c.append(r); g.append(c);
      });
      d.append(g);
      const total = Object.values(votes).reduce((a, b) => a + b, 0);
      const r = el('div', 'row');
      if (total) r.append(btn(`🏆 Show the winner (${total} vote${total === 1 ? '' : 's'})`, 'primary', () => winner(pick.slice().sort((a, b) => (votes[b.id] || 0) - (votes[a.id] || 0))[0])));
      r.append(btn('🎲 Spin', '', spin), btn('⧉ Share for a vote', 'sm', async () => { const txt = '🍿 Movie night – vote!\n' + pick.map((t, i) => `${i + 1}. ${t.title} (${t.year || '?'})`).join('\n'); try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); HUB.toast('Copied – paste it in your group chat'); } } catch { /* share cancelled */ } }), btn('Close', '', () => d.close()));
      d.append(r);
    };
    function spin() {
      const cards = [...d.querySelectorAll('.mn-card')]; let n = 0, k = 12 + Math.floor(Math.random() * pick.length);
      const iv = setInterval(() => { cards.forEach((c, i) => c.classList.toggle('hl', i === n % cards.length)); if (window.SND) SND.play('tap'); n++; if (n > k) { clearInterval(iv); setTimeout(() => winner(pick[(n - 1) % cards.length]), 500); } }, 120);
    }
    function winner(t) { d.close(); if (window.SND) SND.play('win'); HUB.toast(`🏆 Tonight: ${t.title}`); details(t); }
    paint(); d.showModal();
  }

  /* --------------------------------- details --------------------------------- */
  async function details(t) {
    const d = $('#dlg'); d.textContent = ''; d.classList.add('mvd');
    d.append(el('p', 'muted', 'Loading…')); d.showModal();
    let x;
    try { x = await MV.details({ kind: t.kind, id: t.tmdb || t.id }); } catch (e) { d.textContent = ''; d.append(el('p', '', e.message), btn('Close', '', () => d.close())); return; }
    d.textContent = '';
    const top = el('div', 'dtop');
    const im = el('img', 'dposter'); im.src = MV.img(x.poster, 'w342'); im.alt = '';
    const info = el('div', 'grow');
    info.append(el('h2', '', x.title), el('div', 'muted', `${x.kind === 'tv' ? '📺 Series' : '🎬 Movie'} · ${x.date ? new Date(x.date + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }) : 'date unknown'}${x.runtime ? ` · ${x.runtime} min` : ''}${x.seasons ? ` · ${x.seasons} season${x.seasons === 1 ? '' : 's'}` : ''}`));
    if (x.genreNames.length) info.append(el('div', 'small', x.genreNames.join(' · ')));
    const sc = el('div', 'scores'); sc.append(el('span', 'sc', `TMDB ★ ${x.vote.toFixed(1)} (${x.votes.toLocaleString()} votes)`));
    (x.scores || []).forEach(s => sc.append(el('span', 'sc' + (/rotten/i.test(s.source) ? ' rt' : ''), `${/rotten/i.test(s.source) ? '🍅 Rotten Tomatoes' : /internet movie/i.test(s.source) ? '⭐ IMDb' : '🟩 ' + s.source} ${s.value}`)));
    info.append(sc);
    top.append(im, info); d.append(top);
    if (x.tagline) d.append(el('p', 'tagline', x.tagline));
    d.append(el('p', '', x.overview || 'No synopsis available.'));
    if (x.cast.length) d.append(el('p', 'small', '🎭 ' + x.cast.join(', ')));
    if (x.countries.length || x.lang) d.append(el('p', 'small muted', `🌍 ${x.countries.join(', ')}${x.lang ? ' · original language: ' + x.lang : ''}`));
    d.append(el('p', 'small', x.providers.length ? '📺 Stream in Norway: ' + x.providers.join(', ') : '📺 No streaming info for Norway'));
    if (!MV.keys().omdb) d.append(el('p', 'small muted', 'Add a free OMDb key (⚙) to see the Rotten Tomatoes score.'));
    const r = el('div', 'row');
    const a = el('a', 'btn sm', 'TMDB ↗'); a.href = x.tmdbUrl; a.target = '_blank'; a.rel = 'noopener noreferrer'; r.append(a);
    if (x.imdb) { const b = el('a', 'btn sm', 'IMDb ↗'); b.href = `https://www.imdb.com/title/${x.imdb}/`; b.target = '_blank'; b.rel = 'noopener noreferrer'; r.append(b); }
    // 💞 add to the shared Watch-list (when a Couple space is connected on this device)
    if (window.COUPLE && COUPLE.ready()) r.append(btn('💞 Watch together', 'sm', async () => { try { await COUPLE.act({ type: 'watch.add', title: x.title, kind: x.kind === 'tv' ? 'series' : 'movie', year: (x.date || '').slice(0, 4), note: x.providers.length ? 'Stream: ' + x.providers.slice(0, 3).join(', ') : '' }); HUB.toast('💞 Added to your Watch-list'); } catch (e) { HUB.toast(e.message); } }));
    r.append(el('span', 'grow'), btn('Close', 'primary', () => d.close()));
    d.append(r);
  }
  $('#dlg').addEventListener('close', () => { $('#dlg').classList.remove('mvd'); delete $('#dlg').dataset.kind; });

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#deckOv') && !$('#dlg').open) home(); });
  store.syncNow(); keyStore.syncNow();
  home();
})();
