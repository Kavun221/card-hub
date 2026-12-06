/*
 * ============================================================================
 *  cm-app.js – Concept map (load last)
 * ============================================================================
 *  A map (synced: conceptmap/maps.json):
 *    { id, name, nodes: [{ id, text, x, y, color }], links: [{ id, a, b, label }] }
 *  The map is an SVG board:
 *    • ➕ Concept adds a box in the middle; drag boxes to arrange them (pointer events – mouse,
 *      finger, pen); drag the empty board to pan; − / + zoom.
 *    • Tap a box to select it → ✎ rename · 🎨 colour · 🔗 link (then tap the box to link to and
 *      type the arrow's label, e.g. “assigns”) · 🗑 delete. Tap an arrow's label to edit it.
 *    • 🖼 PNG draws the map into a picture you can save.
 *  Starter maps: Azure identity & access, ITIL practices, Project management basics.
 *  Text is added with textContent – nothing typed is ever treated as markup.
 *  XP: 'conceptmap' (+2) per box or arrow you add.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('conceptmap');
  const store = HUB.records('conceptmap', 'conceptmap/maps.json');
  const root = $('#cm');
  const NS = 'http://www.w3.org/2000/svg';
  const S = (t, a = {}) => { const n = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const COLORS = ['#7048e8', '#1c7ed6', '#0ca678', '#f08c00', '#e64980', '#495057'];
  const STARTERS = {
    'Azure identity & access': [['Microsoft Entra ID', 'Users & groups', 'contains'], ['Microsoft Entra ID', 'Conditional Access', 'enforces'], ['Users & groups', 'RBAC role assignment', 'get'], ['RBAC role assignment', 'Scope', 'applies at'], ['Scope', 'Management group → Subscription → Resource group → Resource', 'is'], ['Azure Policy', 'Scope', 'also applies at'], ['Conditional Access', 'MFA', 'can require']],
    'ITIL practices': [['Incident', 'Problem', 'many lead to'], ['Problem', 'Known error', 'becomes'], ['Problem', 'Change', 'is fixed by'], ['Change', 'CMDB', 'updates'], ['Incident', 'CMDB', 'affects a CI in'], ['Service request', 'Service catalog', 'comes from']],
    'Project management basics': [['Scope', 'WBS', 'broken into'], ['WBS', 'Schedule', 'drives'], ['Schedule', 'Critical path', 'has a'], ['Schedule', 'Budget', 'with'], ['Risks', 'Risk register', 'tracked in'], ['Stakeholders', 'Communication plan', 'need a']]
  };
  let mapId = HUB.store.get('cmMap', null), sel = null, linking = null, view = { x: 0, y: 0, k: 1 };
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const maps = () => store.all().sort((a, b) => (a.created || 0) - (b.created || 0));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const cur = () => store.get(mapId);
  const save = m => store.put(m);

  function fromStarter(name) {
    const nodes = [], links = [], idOf = t => { let n = nodes.find(x => x.text === t); if (!n) { const i = nodes.length; n = { id: uid(), text: t, x: 160 + (i % 3) * 260, y: 90 + Math.floor(i / 3) * 140, color: COLORS[i % COLORS.length] }; nodes.push(n); } return n.id; };
    STARTERS[name].forEach(([a, b, l]) => links.push({ id: uid(), a: idOf(a), b: idOf(b), label: l }));
    return save({ name, nodes, links });
  }

  function draw() {
    root.textContent = '';
    const list = maps();
    if (!cur() && list.length) mapId = list[0].id;
    const bar = el('div', 'row cm-bar');
    const sel1 = el('select'); sel1.setAttribute('aria-label', 'Map'); list.forEach(m => sel1.append(new Option(m.name, m.id))); sel1.value = mapId || ''; sel1.onchange = () => { mapId = sel1.value; HUB.store.set('cmMap', mapId); sel = null; draw(); };
    if (list.length) bar.append(sel1);
    bar.append(btn('+ New map', 'sm', () => { const n = prompt('Name of the map', 'My map'); if (!n) return; const m = save({ name: n.slice(0, 60), nodes: [], links: [] }); mapId = m.id; HUB.store.set('cmMap', mapId); draw(); }));
    if (cur()) bar.append(btn('✎', 'sm', () => { const n = prompt('Rename the map', cur().name); if (n) save(Object.assign({}, cur(), { name: n.slice(0, 60) })); }, 'Rename map'), btn('🗑', 'sm', () => { if (confirm(`Delete “${cur().name}”?`)) { store.remove(mapId); mapId = null; draw(); } }, 'Delete map'));
    root.append(bar);
    if (!cur()) {
      const e = el('div', 'empty'); e.append(el('div', 'big', '🕸️'), el('p', '', 'Draw how ideas connect. Start empty or with a starter map:'));
      const r = el('div', 'row center'); Object.keys(STARTERS).forEach(k => r.append(btn(k, 'sm', () => { const m = fromStarter(k); mapId = m.id; HUB.store.set('cmMap', mapId); draw(); })));
      e.append(r); root.append(e); return;
    }
    const m = cur();
    const tools = el('div', 'row cm-tools');
    tools.append(btn('➕ Concept', 'primary', () => addNode()), btn('−', 'sm', () => zoom(0.8), 'Zoom out'), btn('+', 'sm', () => zoom(1.25), 'Zoom in'), btn('⤢', 'sm', () => { view = { x: 0, y: 0, k: 1 }; paint(); }, 'Reset view'), btn('🖼 PNG', 'sm', png, 'Save as picture'));
    if (Object.keys(STARTERS).some(k => k !== m.name)) { const st = el('select'); st.append(new Option('+ starter…', '')); Object.keys(STARTERS).forEach(k => st.append(new Option(k, k))); st.onchange = () => { if (st.value) { const s2 = fromStarter(st.value); mapId = s2.id; HUB.store.set('cmMap', mapId); draw(); } }; st.setAttribute('aria-label', 'Add a starter map'); tools.append(st); }
    root.append(tools);
    const selBar = el('div', 'row cm-sel'); selBar.id = 'cmSel'; root.append(selBar);
    const svg = S('svg', { class: 'cm-board', role: 'img', 'aria-label': 'Concept map ' + m.name }); svg.id = 'cmSvg';
    root.append(svg, el('p', 'small muted', 'Drag boxes to move them · drag the board to pan · tap a box for options · 🔗 then tap another box to connect.'));
    paint();
    // panning
    let pan = null;
    svg.addEventListener('pointerdown', e => { if (e.target === svg || e.target.classList.contains('cm-bg')) { pan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; svg.setPointerCapture(e.pointerId); if (sel && !linking) { sel = null; paint(); } } });
    svg.addEventListener('pointermove', e => { if (!pan) return; view.x = pan.vx + (e.clientX - pan.x) / view.k; view.y = pan.vy + (e.clientY - pan.y) / view.k; paint(); });
    svg.addEventListener('pointerup', () => { pan = null; });
    svg.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });
  }
  function zoom(f) { view.k = HUB.clamp(view.k * f, 0.3, 2.5); paint(); }

  function paint() {
    const svg = $('#cmSvg'), m = cur(); if (!svg || !m) return;
    svg.textContent = '';
    const W = svg.clientWidth || 800, H = svg.clientHeight || 500;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.append(S('rect', { x: 0, y: 0, width: W, height: H, class: 'cm-bg' }));
    const defs = S('defs'); const mk = S('marker', { id: 'cmArrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }); mk.append(S('path', { d: 'M0 0 L10 5 L0 10 z', class: 'cm-head' })); defs.append(mk); svg.append(defs);
    const g = S('g', { transform: `scale(${view.k}) translate(${view.x} ${view.y})` }); svg.append(g);
    const size = n => { const w = Math.min(220, Math.max(90, n.text.length * 7.5 + 28)); return { w, h: n.text.length > 26 ? 56 : 40 }; };
    const pos = id => m.nodes.find(n => n.id === id);
    // links first (under the boxes)
    m.links.forEach(l => {
      const a = pos(l.a), b = pos(l.b); if (!a || !b) return;
      const sb = size(b), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const t = Math.min(0.49, (Math.abs(dx) / len > Math.abs(dy) / len ? sb.w / 2 / Math.abs(dx || 1) : sb.h / 2 / Math.abs(dy || 1)) * len / len);
      const ex = b.x - dx * t - dx / len * 4, ey = b.y - dy * t - dy / len * 4;
      g.append(S('line', { x1: a.x, y1: a.y, x2: ex, y2: ey, class: 'cm-link', 'marker-end': 'url(#cmArrow)' }));
      if (l.label) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, tx = S('text', { x: mx, y: my - 4, 'text-anchor': 'middle', class: 'cm-ltext' }); tx.textContent = l.label;
        const bgw = l.label.length * 6.4 + 12; const bg = S('rect', { x: mx - bgw / 2, y: my - 17, width: bgw, height: 18, rx: 6, class: 'cm-lbg' });
        const lg = S('g', { class: 'cm-lab' }); lg.append(bg, tx);
        lg.addEventListener('click', () => { const v = prompt('Arrow label (empty = remove the arrow)', l.label); if (v === null) return; const mm = cur(); save(Object.assign({}, mm, { links: v.trim() ? mm.links.map(x => x.id === l.id ? Object.assign({}, x, { label: v.trim().slice(0, 40) }) : x) : mm.links.filter(x => x.id !== l.id) })); });
        g.append(lg);
      }
    });
    m.nodes.forEach(n => {
      const { w, h } = size(n), ng = S('g', { class: 'cm-node' + (sel === n.id ? ' sel' : '') + (linking === n.id ? ' linking' : ''), tabindex: 0, role: 'button', 'aria-label': n.text });
      ng.append(S('rect', { x: n.x - w / 2, y: n.y - h / 2, width: w, height: h, rx: 12, fill: n.color || COLORS[0] }));
      const fo = S('foreignObject', { x: n.x - w / 2 + 6, y: n.y - h / 2 + 2, width: w - 12, height: h - 4 });
      const div = document.createElement('div'); div.className = 'cm-txt'; div.textContent = n.text; fo.append(div); ng.append(fo);
      let drag = null;
      ng.addEventListener('pointerdown', e => { e.stopPropagation(); drag = { x: e.clientX, y: e.clientY, nx: n.x, ny: n.y, moved: false }; ng.setPointerCapture(e.pointerId); });
      ng.addEventListener('pointermove', e => { if (!drag) return; const dx = (e.clientX - drag.x) / view.k, dy = (e.clientY - drag.y) / view.k; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; n.x = drag.nx + dx; n.y = drag.ny + dy; ng.setAttribute('transform', `translate(${dx} ${dy})`); });   // move only this box while dragging; arrows follow on release
      ng.addEventListener('pointerup', () => { if (!drag) return; const moved = drag.moved; drag = null; if (moved) { const mm = cur(); save(Object.assign({}, mm, { nodes: mm.nodes.map(x => x.id === n.id ? Object.assign({}, x, { x: Math.round(n.x), y: Math.round(n.y) }) : x) })); } else tap(n); });
      ng.addEventListener('keydown', e => { if (e.key === 'Enter') tap(n); });
      g.append(ng);
    });
    selTools();
  }

  function tap(n) {
    if (linking && linking !== n.id) {
      const label = prompt('What is the connection? (e.g. “contains”, “leads to”)', '') ;
      if (label !== null) { const m = cur(); save(Object.assign({}, m, { links: m.links.concat({ id: uid(), a: linking, b: n.id, label: label.trim().slice(0, 40) }) })); HUB.activity.add('conceptmap'); }
      linking = null; sel = n.id; paint(); return;
    }
    linking = null; sel = sel === n.id ? null : n.id; paint();
  }
  function selTools() {
    const bar = $('#cmSel'); if (!bar) return; bar.textContent = '';
    const m = cur(), n = sel && m.nodes.find(x => x.id === sel); if (!n) return;
    if (linking) { bar.append(el('span', 'cm-hint', `🔗 Tap the concept to connect “${n.text}” to…`), btn('Cancel', 'sm', () => { linking = null; paint(); })); return; }
    bar.append(el('b', 'grow cm-name', n.text));
    bar.append(btn('✎', 'sm', () => { const v = prompt('Concept', n.text); if (v && v.trim()) save(Object.assign({}, m, { nodes: m.nodes.map(x => x.id === n.id ? Object.assign({}, x, { text: v.trim().slice(0, 80) }) : x) })); }, 'Rename'),
      btn('🎨', 'sm', () => { const i = (COLORS.indexOf(n.color) + 1) % COLORS.length; save(Object.assign({}, m, { nodes: m.nodes.map(x => x.id === n.id ? Object.assign({}, x, { color: COLORS[i] }) : x) })); }, 'Colour'),
      btn('🔗 Link', 'sm', () => { linking = n.id; paint(); }, 'Connect to another concept'),
      btn('➕ Child', 'sm', () => addNode(n), 'Add a connected concept'),
      btn('🗑', 'sm', () => { save(Object.assign({}, m, { nodes: m.nodes.filter(x => x.id !== n.id), links: m.links.filter(l => l.a !== n.id && l.b !== n.id) })); sel = null; }, 'Delete'));
  }
  function addNode(parent) {
    const t = prompt(parent ? `New concept connected to “${parent.text}”` : 'New concept', ''); if (!t || !t.trim()) return;
    const m = cur(), svg = $('#cmSvg'), W = (svg.clientWidth || 800) / view.k, H = (svg.clientHeight || 500) / view.k;
    const n = { id: uid(), text: t.trim().slice(0, 80), x: parent ? parent.x + 40 + Math.random() * 60 : W / 2 - view.x + (Math.random() - 0.5) * 80, y: parent ? parent.y + 120 : H / 2 - view.y + (Math.random() - 0.5) * 60, color: parent ? parent.color : COLORS[m.nodes.length % COLORS.length] };
    const links = parent ? m.links.concat({ id: uid(), a: parent.id, b: n.id, label: '' }) : m.links;
    save(Object.assign({}, m, { nodes: m.nodes.concat(n), links })); sel = n.id; HUB.activity.add('conceptmap');
  }

  function png() {
    const m = cur(); if (!m.nodes.length) return HUB.toast('The map is empty');
    const xs = m.nodes.map(n => n.x), ys = m.nodes.map(n => n.y), pad = 140, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, W = Math.max(...xs) - x0 + pad, H = Math.max(...ys) - y0 + pad;
    const c = document.createElement('canvas'), k = 2; c.width = W * k; c.height = H * k; const g = c.getContext('2d'); g.scale(k, k);
    g.fillStyle = getComputedStyle(document.body).getPropertyValue('--hub-bg') || '#fff'; g.fillRect(0, 0, W, H);
    const ink = getComputedStyle(document.body).getPropertyValue('--hub-ink') || '#222';
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2; g.font = '13px sans-serif'; g.textAlign = 'center';
    m.links.forEach(l => { const a = m.nodes.find(n => n.id === l.a), b = m.nodes.find(n => n.id === l.b); if (!a || !b) return; g.beginPath(); g.moveTo(a.x - x0, a.y - y0); g.lineTo(b.x - x0, b.y - y0); g.stroke(); const ang = Math.atan2(b.y - a.y, b.x - a.x), ex = (a.x + b.x) / 2 - x0, ey = (a.y + b.y) / 2 - y0; g.save(); g.translate(ex, ey); g.rotate(ang); g.beginPath(); g.moveTo(8, 0); g.lineTo(-4, -6); g.lineTo(-4, 6); g.fill(); g.restore(); if (l.label) g.fillText(l.label, ex, ey - 10); });
    m.nodes.forEach(n => { const w = Math.min(220, Math.max(90, n.text.length * 7.5 + 28)), h = 40; g.fillStyle = n.color || COLORS[0]; g.beginPath(); g.roundRect ? g.roundRect(n.x - x0 - w / 2, n.y - y0 - h / 2, w, h, 12) : g.rect(n.x - x0 - w / 2, n.y - y0 - h / 2, w, h); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.fillText(n.text.length > 30 ? n.text.slice(0, 29) + '…' : n.text, n.x - x0, n.y - y0 + 5); g.font = '13px sans-serif'; g.fillStyle = ink; });
    c.toBlob(b => { const a = el('a'); a.href = URL.createObjectURL(b); a.download = (m.name || 'concept-map').replace(/[^\w-]+/g, '-') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!document.querySelector('.cm-node:active')) draw(); });
  addEventListener('resize', paint);
  draw(); store.syncNow();
  window.CM = { cur, addNode, tap };
})();
