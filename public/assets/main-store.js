/*
 * ============================================================================
 *  main-store.js – 🛍 Cardex Store (a view of the main page)
 * ============================================================================
 *  The marketplace of Cardex: every Extension that exists, by world, with what it does.
 *  You choose which ones are IN your Cardex – the others are hidden from Select, Worlds,
 *  Carousel and Grid (nothing is deleted: their data stays, and you can add them back).
 *  At the bottom: the Extension ideas you wrote in the Select view (＋ tile), "coming next".
 *  ⭐ Ratings: give any extension 1–5 stars (synced: store/ratings.json, one record 'ratings').
 *  ✨ You might like: up to 4 extensions you have not really used yet, scored by how much you use
 *     and like other extensions of the same world and category (suggest() – explained below).
 *
 *  Saved on this device: hub:hiddenCards [extension ids]   (HUB.hiddenCards() reads it)
 *
 *  window.HUB_STORE(api) → { build() }
 *    api.all          every extension (HUB_CARDS)
 *    api.groupOf(c)   its world id
 *    api.changed()    called after add/remove → main.js rebuilds the other views
 *    api.openCard(c)  open an extension (the same "spawn" as the other views)
 *  Functions
 *    build()          draws the store: header with counts, filter chips, search, the shelves
 *    shelf(world)     one world's row of store tiles
 *    tile(c)          icon, name, tagline, status and the Add / Remove button
 *    setHidden(id,on) adds or removes one extension from your Cardex
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  const KEY = 'hiddenCards';
  HUB.hiddenCards = () => new Set(HUB.store.get(KEY, []) || []);

  window.HUB_STORE = function (api) {
    let filter = 'all', q = '';
    const rstore = HUB.records ? HUB.records('storeratings', 'store/ratings.json') : null;
    const ratings = () => (rstore && rstore.get('ratings') || {}).r || {};
    const rate = (id, n) => { if (!rstore) return; const r = Object.assign({}, ratings()); if (r[id] === n) delete r[id]; else r[id] = n; rstore.put({ id: 'ratings', r }); build(); };
    /**
     * suggest(): for every extension you have opened fewer than 2 times (and that is in your Cardex
     * and ready), add up "affinity": each extension you use in the SAME world counts log(1 + opens),
     * your star rating moves that up or down ((stars − 3) × 1.5), the same category adds 1 more.
     * The 4 highest win, with the two extensions that "pulled" them as the reason.
     */
    function suggest(hidden) {
      const opened = HUB.store.get('openedCards', {}) || {}, r = ratings();
      const used = api.all.filter(c => (opened[c.id] && opened[c.id].n >= 2) || r[c.id]);
      if (!used.length) return [];
      return api.all.filter(c => c.status === 'ready' && !hidden.has(c.id) && !(opened[c.id] && opened[c.id].n >= 2) && !HUB.isLocked(c)).map(c => {
        let score = 0; const why = [];
        used.forEach(u => {
          const same = api.groupOf(u) === api.groupOf(c), cat = u.category === c.category;
          if (!same && !cat) return;
          const w = Math.log(1 + ((opened[u.id] || {}).n || 1)) + (r[u.id] ? (r[u.id] - 3) * 1.5 : 0) + (cat ? 1 : 0);
          if (w > 0) { score += w; why.push([w, u.name]); }
        });
        return { c, score, why: why.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]) };
      }).filter(x => x.score > 0.5).sort((a, b) => b.score - a.score).slice(0, 4);
    }
    function stars(c) {
      const box = el('div', 'sto-stars'), cur = ratings()[c.id] || 0;
      box.setAttribute('aria-label', `Your rating: ${cur || 'none'} of 5`);
      for (let n = 1; n <= 5; n++) { const b = btn('sto-star' + (n <= cur ? ' on' : ''), n <= cur ? '★' : '☆', () => rate(c.id, n), `Rate ${c.name} ${n} of 5`); box.append(b); }
      return box;
    }
    // the ideas are written by the Select view (records 'cardideas'); read straight from storage so both views agree
    const ideaList = () => (HUB.store.get('rec:cardideas', []) || []).filter(x => x && !x.deleted);
    const btn = (cls, text, fn, label) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); if (label) b.setAttribute('aria-label', label); return b; };

    function setHidden(id, on) {
      const h = HUB.hiddenCards();
      if (on) h.add(id); else h.delete(id);
      HUB.store.set(KEY, [...h]);
      api.changed();
      build();
    }

    function tile(c, hidden) {
      const locked = c.status !== 'ready';
      const t = el('article', 'sto-tile' + (hidden.has(c.id) ? ' off' : ''));
      const w = HUB.WORLDS.find(x => x.id === api.groupOf(c)) || {};
      t.style.setProperty('--c1', w.c1 || '#7c7ff7'); t.style.setProperty('--c2', w.c2 || '#b197fc');
      const head = el('div', 'sto-head');
      head.append(el('span', 'sto-icon', c.icon || '🧩'));
      const names = el('div', 'sto-names');
      names.append(el('h4', '', c.name), el('p', 'sto-tagline', c.tagline || ''));
      head.append(names);
      t.append(head);
      const meta = el('p', 'sto-meta');
      meta.append(el('span', 'sto-chip', `${w.icon || ''} ${w.name || ''}`.trim()));
      if (locked) meta.append(el('span', 'sto-chip soon', 'Coming soon'));
      if (c.private) meta.append(el('span', 'sto-chip', '🔑 Private'));
      t.append(meta, stars(c));
      const row = el('div', 'sto-actions');
      if (hidden.has(c.id)) row.append(btn('sto-add', '＋ Add', () => setHidden(c.id, false), `Add ${c.name} to your Cardex`));
      else {
        row.append(el('span', 'sto-on', '✓ In your Cardex'));
        if (!locked) row.append(btn('sto-open', 'Open', e => api.openCard(c, e.currentTarget), `Open ${c.name}`));
        row.append(btn('sto-remove', 'Remove', () => setHidden(c.id, true), `Remove ${c.name} from your Cardex`));
      }
      t.append(row);
      return t;
    }

    function build() {
      const root = $('#storeView'); if (!root) return;
      root.textContent = '';
      const hidden = HUB.hiddenCards();
      const all = api.all;
      const inCount = all.filter(c => !hidden.has(c.id)).length;

      const hero = el('header', 'sto-hero');
      const h = el('div');
      h.append(el('p', 'sto-eyebrow', 'Cardex Store'), el('h3', '', 'Expand what you can do.'),
        el('p', 'muted', `${inCount} of ${all.length} extensions in your Cardex · ${HUB.WORLDS.length} worlds`));
      hero.append(h);
      root.append(hero);

      // 👁 which views show in the view switch (Store always stays – you turn the others back on here)
      if (api.views) {
        const vw = el('div', 'sto-views'); vw.append(el('span', 'sto-views-t', '👁 Views'));
        const off = api.views.off();
        api.views.list.forEach(([id, icon, name]) => {
          const on = !off.includes(id), b = btn('sto-view' + (on ? ' on' : ''), `${icon} ${name}`, () => { api.views.toggle(id); build(); });
          b.setAttribute('aria-pressed', String(on));
          if (id === 'store') { b.disabled = true; b.title = 'The Store always stays – turn other views back on here'; b.append(el('small', '', ' · always')); }
          else b.title = on ? `Hide ${name} from the view switch` : `Show ${name} again`;
          vw.append(b);
        });
        root.append(vw);
      }

      const bar = el('div', 'sto-bar');
      const s = el('input'); s.type = 'search'; s.placeholder = 'Search the store…'; s.value = q; s.setAttribute('aria-label', 'Search the store');
      s.addEventListener('input', () => { q = s.value.trim().toLowerCase(); shelves(); });
      bar.append(s);
      [['all', 'All'], ['in', 'In my Cardex'], ['out', 'Not added'], ...HUB.WORLDS.map(w => [w.id, `${w.icon} ${w.name}`])].forEach(([id, label]) => {
        const b = btn('sto-filter', label, () => { filter = id; build(); });
        b.setAttribute('aria-pressed', String(filter === id));
        bar.append(b);
      });
      root.append(bar);

      const tips = (filter === 'all' && !q) ? suggest(hidden) : [];
      if (tips.length) {
        const sec = el('section', 'sto-shelf sto-tips');
        sec.append(el('h4', 'sto-shelf-title', '✨ You might like'));
        const grid = el('div', 'sto-grid');
        tips.forEach(({ c, why }) => { const t = tile(c, hidden); t.insertBefore(el('p', 'sto-why', `Because you use ${why.join(' & ')}`), t.children[1]); grid.append(t); });
        sec.append(grid); root.append(sec);
      }
      const list = el('div', 'sto-shelves');
      root.append(list);
      function shelves() {
        list.textContent = '';
        const hit = c => (!q || `${c.name} ${c.tagline || ''} ${c.description || ''}`.toLowerCase().includes(q))
          && (filter === 'all' || (filter === 'in' && !hidden.has(c.id)) || (filter === 'out' && hidden.has(c.id)) || filter === api.groupOf(c));
        let n = 0;
        HUB.WORLDS.forEach(w => {
          const cards = all.filter(c => api.groupOf(c) === w.id && hit(c));
          if (!cards.length) return;
          n += cards.length;
          const sec = el('section', 'sto-shelf');
          sec.append(el('h4', 'sto-shelf-title', `${w.icon} ${w.title} · ${w.name} (${cards.length})`));
          const grid = el('div', 'sto-grid');
          cards.forEach(c => grid.append(tile(c, hidden)));
          sec.append(grid);
          list.append(sec);
        });
        if (!n) list.append(el('p', 'muted', 'No extension matches.'));
        const ideas = ideaList();
        if (ideas.length && filter === 'all' && !q) {
          const sec = el('section', 'sto-shelf');
          sec.append(el('h4', 'sto-shelf-title', `💡 Coming next – your ideas (${ideas.length})`));
          const grid = el('div', 'sto-grid');
          ideas.forEach(x => { const t = el('article', 'sto-tile idea'); const hd = el('div', 'sto-head'); hd.append(el('span', 'sto-icon', x.icon || '💡')); const nm = el('div', 'sto-names'); nm.append(el('h4', '', x.name || 'Idea'), el('p', 'sto-tagline', x.what || '')); hd.append(nm); t.append(hd); grid.append(t); });
          sec.append(grid);
          list.append(sec);
        }
      }
      shelves();
      if (hidden.size) root.append(btn('sto-reset link', `Add all ${hidden.size} hidden back`, () => { HUB.store.set(KEY, []); api.changed(); build(); }));
    }
    // ◀ back: main.js keeps the store's filter and search while you are in an extension
    return { build, state: () => ({ filter, q }), setState: x => { if (x) { filter = x.filter || 'all'; q = x.q || ''; } } };
  };
})();
