/*
 * ============================================================================
 *  main-worlds.js – the 🗺 Worlds view of the main page (used by main.js)
 * ============================================================================
 *  With many cards, one long carousel or grid gets crowded. Worlds works like the world map
 *  of a platform game:
 *
 *    🗺 World map   every card group is a "world" (an island): Study = Scholar Peaks, Life =
 *                   Home Harbor … Each island shows its number (W1 …), how many cards it has,
 *                   how many you have EXPLORED (opened at least once), NEW cards, ★ favourites
 *                   and a 👑 when every card is explored, plus the world's QUEST of the day (+15 XP,
 *                   assets/worlds.js). On top: ▶ Continue (your last card)
 *                   and your total progress.
 *    🏁 A world     its cards as "levels" on a winding path (the line is an SVG drawn through
 *                   the level dots). Tap a level to select it – the panel at the bottom shows
 *                   its description, first tip and ☆, and ▶ Play (or a 2nd tap) opens it.
 *                   ‹ World map / W2 › move between worlds.
 *    🔍 Searching   shows the matching cards from every world as one path.
 *
 *  Keyboard: in a world ← → ↑ ↓ choose a level, Enter plays, Esc goes back to the map.
 *  "Explored" comes from localStorage hub:openedCards { id: { n, last } }, written by main.js
 *  when a card is opened (this device only, like favourites).
 *
 *  window.HUB_WORLDS(api) → { build, onKey }   api = functions and data handed over by main.js
 * ============================================================================
 */
window.HUB_WORLDS = function (api) {
  'use strict';
  const { $, el } = HUB;
  // the look of each world (the group ids come from GROUPS in main.js)
  // the look of each world comes from assets/worlds.js (HUB.WORLDS); fav = Star Island
  const WORLD = {
    study: { title: 'Scholar Peaks', c1: '#6c5ce7', c2: '#4dabf7' },
    plan: { title: 'Task Town', c1: '#0ca678', c2: '#66d9e8' },
    read: { title: 'Library Isles', c1: '#a9746e', c2: '#f4a261' },
    health: { title: 'Vital Valley', c1: '#e8590c', c2: '#ffa94d' },
    life: { title: 'Home Harbor', c1: '#1c7ed6', c2: '#63e6be' },
    fun: { title: 'Arcade Bay', c1: '#d6336c', c2: '#ffd43b' },
    play: { title: 'Puzzle Woods', c1: '#2b8a3e', c2: '#a9e34b' },
    tools: { title: 'The Workshop', c1: '#495057', c2: '#adb5bd' },
    info: { title: 'Info Tower', c1: '#5f3dc4', c2: '#b197fc' },
    fav: { title: 'Star Island', c1: '#f59f00', c2: '#ffe066' }
  };
  const X = [50, 80, 50, 20];               // the path's left–right rhythm (% of the width)
  let sel = {};                             // world id → selected card id
  let redraw = null;

  const opened = () => HUB.store.get('openedCards', {}) || {};
  const worlds = () => {
    const list = api.GROUPS.map((g, i) => ({ id: g.id, n: i + 1, icon: g.icon, name: g.name, cards: api.roster.filter(c => api.groupOf(c) === g.id) })).filter(w => w.cards.length);
    const fav = api.roster.filter(c => api.isFav(c.id));
    if (fav.length) list.unshift({ id: 'fav', n: '★', icon: '⭐', name: 'Favourites', cards: fav });
    return list;
  };
  const stats = cards => { const o = opened(); const usable = cards.filter(c => !HUB.isLocked(c)); const ex = usable.filter(c => o[c.id]).length; return { ex, total: usable.length, fresh: usable.length - ex, pct: usable.length ? Math.round(ex / usable.length * 100) : 0 }; };
  const btn = (cls, text, fn, label) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); if (label) b.setAttribute('aria-label', label); return b; };

  HUB.WORLDS.forEach(w => { WORLD[w.id] = { title: w.title, c1: w.c1, c2: w.c2 }; });

  function build() {
    const box = $('#worldsView'); box.textContent = ''; redraw = null;
    if (api.query()) return path(box, { id: 'search', icon: '🔍', name: 'Search results', cards: api.roster.filter(api.matches) }, true);
    const w = worlds().find(x => x.id === api.prefs.world);
    if (w) return path(box, w, false);
    if (api.prefs.world) { api.prefs.world = null; api.savePrefs(); }
    map(box);
  }

  /* ------------------------------- world map ------------------------------- */
  function map(box) {
    const all = stats(api.roster);
    const top = el('div', 'wm-top');
    const lastId = (HUB.store.get('recentCards', []) || []).find(id => api.roster.some(c => c.id === id && !HUB.isLocked(c)));
    const last = lastId && api.roster.find(c => c.id === lastId);
    if (last) {
      const cont = el('button', 'wm-continue'); cont.type = 'button'; cont.style.setProperty('--accent', last.accent || '#7c7ff7');
      cont.append(el('span', 'wm-cicon', last.icon || '★'), (() => { const t = el('span', 'wm-ctext'); t.append(el('small', '', 'Continue'), el('b', '', last.name)); return t; })(), el('span', 'wm-cplay', '▶'));
      cont.addEventListener('click', () => api.openCard(last, cont));
      top.append(cont);
    }
    const prog = el('div', 'wm-progress');
    prog.append(el('span', 'wm-plabel', `🗺 Explored ${all.ex} / ${all.total} cards`), (() => { const b = el('div', 'wm-bar'); const f = el('div'); f.style.width = all.pct + '%'; b.append(f); return b; })(), el('span', 'wm-pct', all.pct + ' %'));
    top.append(prog);
    box.append(top);

    const paid = HUB.quests ? HUB.quests.claim() : 0;            // finished world quests → +15 XP each
    if (paid) HUB.toast(`🏆 ${paid} world quest${paid === 1 ? '' : 's'} done – +${paid * 15} XP`);
    const quests = HUB.quests ? HUB.quests.today() : [];
    const grid = el('div', 'wm-grid');
    worlds().forEach((w, i) => {
      const s = stats(w.cards), look = WORLD[w.id] || WORLD.info;
      const isl = el('button', 'island' + (s.pct === 100 ? ' done' : ''));
      isl.type = 'button'; isl.dataset.world = w.id;
      isl.style.setProperty('--c1', look.c1); isl.style.setProperty('--c2', look.c2); isl.style.setProperty('--d', (i % 4) * 0.4 + 's');
      isl.setAttribute('aria-label', `World ${w.n}: ${w.name}, ${w.cards.length} cards, ${s.ex} explored`);
      const head = el('span', 'isl-head'); head.append(el('span', 'isl-num', typeof w.n === 'number' ? 'W' + w.n : w.n), el('span', 'isl-crown', s.pct === 100 ? '👑' : ''));
      const art = el('span', 'isl-art'); art.append(el('span', 'isl-emoji', w.icon));
      const peek = el('span', 'isl-peek'); w.cards.slice(0, 5).forEach(c => peek.append(el('span', '', c.icon || '★')));
      art.append(peek);
      const txt = el('span', 'isl-text'); txt.append(el('b', 'isl-title', look.title), el('span', 'isl-sub', `${w.name} · ${w.cards.length} card${w.cards.length === 1 ? '' : 's'}`));
      const bar = el('span', 'isl-bar'); const f = el('span'); f.style.width = s.pct + '%'; bar.append(f);
      const meta = el('span', 'isl-meta'); meta.append(el('span', '', `${s.ex}/${s.total} explored`));
      if (s.fresh) meta.append(el('span', 'isl-new', `${s.fresh} new`));
      const q = quests.find(x => x.world === w.id);
      if (q) { const qe = el('span', 'isl-quest' + (q.done ? ' done' : ''), `${q.done ? '✓' : q.icon} ${q.text}${q.need > 1 && !q.done ? ` ${q.have}/${q.need}` : ''}`); qe.title = 'World quest of the day (+15 XP)'; isl.append(qe); }
      const favN = w.id === 'fav' ? 0 : w.cards.filter(c => api.isFav(c.id)).length; if (favN) meta.append(el('span', 'isl-fav', `★ ${favN}`));
      isl.append(head, art, txt, bar, meta);
      isl.addEventListener('click', () => enter(w.id));
      grid.append(isl);
    });
    box.append(grid);
    box.append(el('p', 'wm-hint', 'Tap a world to see its cards as levels · explored = opened at least once on this device'));
  }
  function enter(id) { api.prefs.world = id; api.savePrefs(); build(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  /* ------------------------------ level path ------------------------------- */
  function path(box, w, search) {
    const look = WORLD[w.id] || { title: w.name, c1: '#7c7ff7', c2: '#b197fc' }, all = worlds(), idx = all.findIndex(x => x.id === w.id);
    box.style.setProperty('--c1', look.c1); box.style.setProperty('--c2', look.c2);
    const head = el('div', 'lv-head');
    if (!search) head.append(btn('lv-back', '‹ World map', () => { api.prefs.world = null; api.savePrefs(); build(); }));
    const s = stats(w.cards);
    const t = el('div', 'lv-title'); t.append(el('span', 'lv-emoji', w.icon), (() => { const x = el('div'); x.append(el('b', '', search ? `${w.cards.length} card${w.cards.length === 1 ? '' : 's'} found` : look.title), el('small', '', search ? 'from every world' : `${typeof w.n === 'number' ? 'World ' + w.n + ' · ' : ''}${w.name} · ${s.ex}/${s.total} explored`)); return x; })());
    head.append(t);
    if (!search) {
      const nav = el('div', 'lv-nav');
      if (idx > 0) nav.append(btn('lv-w', '‹', () => enter(all[idx - 1].id), 'Previous world: ' + all[idx - 1].name));
      if (idx < all.length - 1) nav.append(btn('lv-w', '›', () => enter(all[idx + 1].id), 'Next world: ' + all[idx + 1].name));
      head.append(nav);
    }
    box.append(head);
    if (!w.cards.length) { box.append(el('p', 'no-match', 'No card matches your search.')); return; }

    const o = opened(), wrap = el('div', 'lv-path');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'lv-line'); svg.setAttribute('aria-hidden', 'true');
    wrap.append(svg);
    if (!sel[w.id] || !w.cards.some(c => c.id === sel[w.id])) sel[w.id] = (w.cards.find(c => !o[c.id] && !HUB.isLocked(c)) || w.cards[0]).id;
    const nodes = [];
    w.cards.forEach((c, i) => {
      const locked = HUB.isLocked(c), done = !!o[c.id];
      const n = el('button', 'lv-node' + (done ? ' done' : '') + (locked ? ' locked' : '') + (c.id === sel[w.id] ? ' sel' : ''));
      n.type = 'button'; n.dataset.id = c.id; n.style.setProperty('--x', X[i % X.length] + '%'); n.style.setProperty('--accent', c.accent || '#7c7ff7'); n.style.setProperty('--i', i);
      n.setAttribute('aria-label', `Level ${i + 1}: ${c.name}${locked ? ', locked' : done ? ', explored' : ', new'}`);
      const dot = el('span', 'lv-dot'); dot.append(el('span', 'lv-icon', c.icon || '★'), el('span', 'lv-num', String(i + 1)));
      const badge = locked ? '🔒' : api.isFav(c.id) ? '★' : done ? '✓' : 'NEW';
      dot.append(el('span', 'lv-badge' + (badge === 'NEW' ? ' new' : ''), badge));
      const lab = el('span', 'lv-label'); lab.append(el('b', '', c.name));
      if (search) { const g = api.GROUPS.find(x => x.id === api.groupOf(c)); lab.append(el('small', '', g ? `${g.icon} ${g.name}` : '')); }
      n.append(dot, lab);
      // first tap selects the level, a tap on the selected level plays it
      n.addEventListener('click', () => { if (n.classList.contains('sel')) api.openCard(c, n); else select(c.id); });
      nodes.push(n); wrap.append(n);
    });
    box.append(wrap);
    const panel = el('section', 'lv-panel'); panel.setAttribute('aria-live', 'polite'); box.append(panel);

    function select(id) {
      sel[w.id] = id;
      nodes.forEach(n => n.classList.toggle('sel', n.dataset.id === id));
      const c = w.cards.find(x => x.id === id), locked = HUB.isLocked(c), fav = api.isFav(c.id);
      panel.textContent = ''; panel.style.setProperty('--accent', c.accent || '#7c7ff7');
      const top = el('div', 'lp-top');
      top.append(el('span', 'lp-icon', c.icon || '★'), (() => { const x = el('div', 'lp-name'); x.append(el('b', '', c.name), el('small', '', c.tagline || '')); return x; })());
      const star = btn('lp-star' + (fav ? ' on' : ''), fav ? '★' : '☆', () => api.toggleFav(c), fav ? 'Remove from favourites' : 'Add to favourites'); star.setAttribute('aria-pressed', String(fav));
      top.append(star);
      panel.append(top);
      panel.append(el('p', 'lp-desc', c.status !== 'ready' ? 'This card will come soon.' : locked ? 'Private card – it only runs on my own PC, behind a password.' : c.description || ''));
      if (!locked && c.howTo && c.howTo.length) panel.append(el('p', 'lp-tip', '💡 ' + c.howTo[0]));
      const pos = w.cards.indexOf(c);
      top.querySelector('.lp-name').append(el('span', 'lp-pos', `Level ${pos + 1} / ${w.cards.length}${o[c.id] ? ` · opened ${o[c.id].n}×` : ' · not explored yet'}`));
      const row = el('div', 'lp-row');
      const play = btn('play-btn lp-play', locked ? 'Locked 🔒' : 'Play ▶', () => api.openCard(c, nodes[pos])); play.disabled = locked;
      row.append(btn('lp-step', '‹', () => select(w.cards[Math.max(0, pos - 1)].id), 'Previous level'), play, btn('lp-step', '›', () => select(w.cards[Math.min(w.cards.length - 1, pos + 1)].id), 'Next level'));
      panel.append(row);
    }
    select(sel[w.id]);

    // the winding line through the level dots (drawn after layout, again on resize)
    redraw = () => {
      const r = wrap.getBoundingClientRect(); if (!r.width) return;
      const pts = nodes.map(n => { const d = n.querySelector('.lv-dot').getBoundingClientRect(); return [d.left - r.left + d.width / 2, d.top - r.top + d.height / 2]; });
      svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); svg.setAttribute('width', r.width); svg.setAttribute('height', r.height);
      let dPath = '', dDone = '';
      pts.forEach(([x, y], i) => {
        if (!i) { dPath = `M${x},${y}`; return; }
        const [px, py] = pts[i - 1], my = (py + y) / 2, seg = ` C${px},${my} ${x},${my} ${x},${y}`;
        dPath += seg;
        if (o[w.cards[i - 1].id] && o[w.cards[i].id]) dDone += `M${px},${py}` + seg;
      });
      svg.textContent = '';
      const mk = (d, cls) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.append(p); };
      mk(dPath, 'lv-road'); if (dDone) mk(dDone, 'lv-road done');
    };
    requestAnimationFrame(() => redraw && redraw());
  }

  /* -------------------------------- keyboard -------------------------------- */
  function onKey(e) {
    const box = $('#worldsView');
    const nodes = [...box.querySelectorAll('.lv-node')];
    if (nodes.length) {
      const i = nodes.findIndex(n => n.classList.contains('sel'));
      const go = j => { const n = nodes[Math.max(0, Math.min(nodes.length - 1, j))]; if (!n.classList.contains('sel')) n.click(); n.focus(); };
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(i + 1); return true; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(i - 1); return true; }
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement && !e.target.classList.contains('lv-node'))) { e.preventDefault(); const p = box.querySelector('.lp-play'); if (p && !p.disabled) p.click(); return true; }
      if ((e.key === 'Escape' || e.key === 'Backspace') && api.prefs.world) { e.preventDefault(); api.prefs.world = null; api.savePrefs(); build(); const f = box.querySelector('.island'); if (f) f.focus(); return true; }
      return false;
    }
    const isl = [...box.querySelectorAll('.island')];
    if (isl.length && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const i = isl.indexOf(document.activeElement), cols = Math.max(1, Math.round(box.querySelector('.wm-grid').clientWidth / isl[0].offsetWidth));
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      isl[Math.max(0, Math.min(isl.length - 1, i < 0 ? 0 : i + step))].focus();
      return true;
    }
    return false;
  }

  window.addEventListener('resize', () => redraw && redraw());
  return { build, onKey, redraw: () => redraw && redraw() };
};
