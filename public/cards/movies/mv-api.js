/*
 * ============================================================================
 *  mv-api.js – Movie & series picks: getting the films (TMDB) and the scores (OMDb)
 * ============================================================================
 *  Sources (reliable, with official free APIs – Rotten Tomatoes itself has no public API):
 *    TMDB  themoviedb.org – titles, posters, synopsis, release dates, genres, ratings,
 *          recommendations and "where to watch" in Norway. Needs your free API key
 *          (themoviedb.org → Settings → API). Required notice: "This product uses the TMDB API
 *          but is not endorsed or certified by TMDB."
 *    OMDb  omdbapi.com – optional free key; adds the Rotten Tomatoes, IMDb and Metacritic scores.
 *  Keys are saved on this device (hub:mvKeys). If you tick “☁ Keep my keys in my private data repo”
 *  they are ALSO saved as the synced record { id: 'keys', tmdb, omdb } in movies/keys.json, so your
 *  other devices (with GitHub Sync set up) get them by themselves. Never in a backup file.
 *
 *  MV.keys() / MV.setKeys({ tmdb, omdb }) · MV.ready()
 *  MV.discover(filters, page)   → [title]   (filters: type movie|tv|both, lang, country, from, to)
 *  MV.batch(filters, force)     → [title]   this month's batch: popular + new + trending titles that
 *                                            match the filters, cached per month and filter set
 *                                            (so the list refreshes by itself every month)
 *  MV.recommend(item)           → [title]   TMDB recommendations for a title you liked
 *  MV.details(item)             → details incl. runtime, cast, providers (NO) and OMDb scores
 *  A title: { key: 'movie-123'|'tv-123', kind, id, title, year, date, poster, overview, genres: [ids],
 *             lang, country: [codes], vote, votes, popularity }
 * ============================================================================
 */
window.MV = window.MV || {};
(function (MV) {
  'use strict';
  const API = 'https://api.themoviedb.org/3', IMG = 'https://image.tmdb.org/t/p/';
  const synced = () => ((HUB.store.get('rec:moviekeys', []) || []).find(r => r.id === 'keys' && !r.deleted)) || {};
  /** this device's keys; a key missing here is taken from the synced copy (other device) */
  MV.keys = () => { const l = HUB.store.get('mvKeys', {}) || {}, s = synced(); return { tmdb: String(l.tmdb || s.tmdb || ''), omdb: String(l.omdb || s.omdb || '') }; };
  MV.keysSynced = () => !!synced().tmdb;
  MV.setKeys = k => HUB.store.set('mvKeys', { tmdb: String(k.tmdb || '').trim(), omdb: String(k.omdb || '').trim() });
  MV.ready = () => MV.keys().tmdb.length >= 20;
  MV.img = (path, size = 'w500') => (path && /^\/[A-Za-z0-9._-]+$/.test(path) ? IMG + size + path : '');

  async function tmdb(path, params = {}) {
    const k = MV.keys().tmdb;
    if (!k) throw new Error('Add your TMDB API key first (⚙)');
    const bearer = k.startsWith('eyJ');                  // a v4 "read access token" instead of a v3 key
    const q = new URLSearchParams(Object.assign({ language: 'en-US' }, params, bearer ? {} : { api_key: k }));
    const res = await fetch(`${API}${path}?${q}`, { headers: bearer ? { Authorization: 'Bearer ' + k, accept: 'application/json' } : { accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (res.status === 401) throw new Error('TMDB says the API key is wrong');
    if (!res.ok) throw new Error('TMDB answered ' + res.status);
    return res.json();
  }
  const clean = (r, kind) => ({
    key: `${kind}-${Number(r.id)}`, kind, id: Number(r.id), title: String(r.title || r.name || '').slice(0, 200),
    date: String(r.release_date || r.first_air_date || ''), year: String(r.release_date || r.first_air_date || '').slice(0, 4),
    poster: /^\/[A-Za-z0-9._-]+$/.test(r.poster_path || '') ? r.poster_path : '', overview: String(r.overview || '').slice(0, 2000),
    genres: (r.genre_ids || (r.genres || []).map(g => g.id) || []).map(Number).slice(0, 10), lang: String(r.original_language || '').slice(0, 5),
    country: (r.origin_country || []).map(String).slice(0, 5), vote: Number(r.vote_average) || 0, votes: Number(r.vote_count) || 0, popularity: Number(r.popularity) || 0
  });

  MV.discover = async (f, page = 1) => {
    const kinds = f.type === 'both' || !f.type ? ['movie', 'tv'] : [f.type];
    const out = [];
    for (const kind of kinds) {
      const p = { sort_by: f.sort || 'popularity.desc', page, include_adult: 'false', 'vote_count.gte': f.minVotes != null ? f.minVotes : 50 };
      if (f.lang) p.with_original_language = f.lang;
      if (f.country) p.with_origin_country = f.country;
      const from = f.from ? `${f.from}-01-01` : '', to = f.to ? `${f.to}-12-31` : '';
      if (kind === 'movie') { if (from) p['primary_release_date.gte'] = from; if (to) p['primary_release_date.lte'] = to; }
      else { if (from) p['first_air_date.gte'] = from; if (to) p['first_air_date.lte'] = to; }
      if (f.since) p[kind === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte'] = f.since;
      const j = await tmdb(`/discover/${kind}`, p);
      (j.results || []).forEach(r => out.push(clean(r, kind)));
    }
    return out;
  };

  MV.genres = async () => {
    const c = HUB.store.get('mvGenres', null);
    if (c && c.at > Date.now() - 30 * 86400000) return c.map;
    const map = {};
    for (const kind of ['movie', 'tv']) (await tmdb(`/genre/${kind}/list`)).genres.forEach(g => { map[g.id] = g.name; });
    HUB.store.set('mvGenres', { at: Date.now(), map });
    return map;
  };

  const fkey = f => JSON.stringify([f.type || 'both', f.lang || '', f.country || '', f.from || '', f.to || '']);
  MV.batch = async (f, force) => {
    const month = new Date().toISOString().slice(0, 7), cache = HUB.store.get('mvBatch', null);
    if (!force && cache && cache.month === month && cache.f === fkey(f) && cache.items.length) return cache.items;
    const since = new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 10);
    const lists = await Promise.all([MV.discover(f, 1), MV.discover(f, 2), MV.discover(f, 3), MV.discover(Object.assign({}, f, { sort: 'vote_average.desc', minVotes: 500 }), 1), MV.discover(Object.assign({}, f, { since, minVotes: 20 }), 1).catch(() => [])]);
    const seen = new Set(), items = [];
    lists.flat().forEach(t => { if (!seen.has(t.key) && t.poster) { seen.add(t.key); items.push(t); } });
    HUB.store.set('mvBatch', { month, f: fkey(f), items: items.slice(0, 300), at: Date.now() });
    return items;
  };

  MV.recommend = async item => {
    const j = await tmdb(`/${item.kind}/${item.id}/recommendations`);
    return (j.results || []).map(r => clean(r, item.kind)).filter(t => t.poster);
  };

  MV.details = async item => {
    const d = await tmdb(`/${item.kind}/${item.id}`, { append_to_response: 'credits,external_ids,watch/providers' });
    const nb = ((d['watch/providers'] || {}).results || {}).NO || {};
    const out = Object.assign(clean(d, item.kind), {
      runtime: Number(d.runtime) || 0, seasons: Number(d.number_of_seasons) || 0, episodes: Number(d.number_of_episodes) || 0,
      genreNames: (d.genres || []).map(g => String(g.name)), tagline: String(d.tagline || '').slice(0, 200), status: String(d.status || ''),
      cast: ((d.credits || {}).cast || []).slice(0, 6).map(c => String(c.name)), countries: (d.production_countries || []).map(c => String(c.name)).slice(0, 4),
      imdb: String(d.imdb_id || (d.external_ids || {}).imdb_id || ''), providers: (nb.flatrate || []).map(p => String(p.provider_name)).slice(0, 6), tmdbUrl: `https://www.themoviedb.org/${item.kind}/${Number(item.id)}`
    });
    const ok = MV.keys().omdb;
    if (ok && /^tt\d{5,10}$/.test(out.imdb)) {
      try {
        const r = await fetch(`https://www.omdbapi.com/?i=${out.imdb}&apikey=${encodeURIComponent(ok)}`, { credentials: 'omit', referrerPolicy: 'no-referrer' });
        const j = await r.json();
        out.scores = (j.Ratings || []).map(x => ({ source: String(x.Source), value: String(x.Value) })).slice(0, 4);
        out.rated = String(j.Rated || ''); out.awards = String(j.Awards || '').slice(0, 200);
      } catch { out.scores = []; }
    }
    return out;
  };
})(window.MV);
