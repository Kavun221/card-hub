/*
 * sm-app.js – Skill map (load last)
 *   Your topics are islands on a map. A topic (synced: skills/topics.json):
 *     { id, name, icon, quizIds: [], cats: [Study Timer category ids], lang: ''|'no'|'ta', targetHours }
 *   Its score (0–100) = the average of what it is linked to:
 *     quizzes  – average % of the last 3 attempts of each linked quiz
 *     study    – hours in the linked Study Timer categories ÷ target hours
 *     language – share of lessons done in the Languages card (saved there as hub:langPct)
 *   Level: 0 % = Unexplored, then one level per 20 % → 🌫️ Unexplored · 🌱 Novice · 🌿 Apprentice · 🌳 Skilled · ⛰️ Expert · 🏔️ Master.
 *   The island's colour and the little flag show the level. Tap an island for details.
 *   The map is drawn as SVG; only numbers go into the shapes, names are added with textContent.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('skillmap');
  const store = HUB.records('skills', 'skills/topics.json');
  const root = $('#sm');
  const LV = [['🌫️', 'Unexplored', '#7c8597'], ['🌱', 'Novice', '#8fcf8a'], ['🌿', 'Apprentice', '#4cb36d'], ['🌳', 'Skilled', '#2f9e66'], ['⛰️', 'Expert', '#d9a400'], ['🏔️', 'Master', '#f08c00']];
  const PRESETS = [['ServiceNow', '🟢'], ['Azure', '☁️'], ['Project management', '📋'], ['Norwegian', '🇳🇴', 'no'], ['Tamil', '🇮🇳', 'ta'], ['Scrum / Agile', '🔄'], ['Security', '🛡️'], ['Data & AI', '🤖']];
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (t, a) => { const n = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  let picked = null;

  async function score(t) {
    const parts = [];
    if ((t.quizIds || []).length) {
      const s = []; for (const id of t.quizIds) { const a = (await HUB.data.attempts(id)).slice(-3); if (a.length) s.push(a.reduce((x, y) => x + (y.pct || 0), 0) / a.length); }
      parts.push(['🧠 Quizzes', s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0]);
    }
    if ((t.cats || []).length) { const h = HUB.data.studySecs(0, Date.now(), t.cats) / 3600; parts.push(['⏱ Study hours', Math.min(100, h / Math.max(1, t.targetHours || 20) * 100), `${h.toFixed(1)} / ${t.targetHours || 20} h`]); }
    if (t.lang) parts.push(['🗣️ Lessons', ((HUB.store.get('langPct', {}) || {})[t.lang] || 0)]);
    const total = parts.length ? parts.reduce((a, p) => a + p[1], 0) / parts.length : 0;
    return { total, parts, level: total <= 0 ? 0 : Math.min(5, 1 + Math.floor(total / 20)) };
  }
  const blob = (cx, cy, r, seed) => {
    let d = ''; const n = 9;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 0.75 + (((seed * (i + 3) * 9301 + 49297) % 233280) / 233280) * 0.4, x = cx + Math.cos(a) * r * k * 1.25, y = cy + Math.sin(a) * r * k * 0.8; d += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
    return d + ' Z';
  };

  async function draw() {
    root.textContent = '';
    const topics = store.all().sort((a, b) => (a.created || 0) - (b.created || 0));
    const scores = await Promise.all(topics.map(score));
    const W = 640, H = 400, cols = 4;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'map', role: 'img', 'aria-label': 'Skill map' });
    svg.append(svgEl('rect', { x: 0, y: 0, width: W, height: H, rx: 18, class: 'sea' }));
    for (let i = 0; i < 14; i++) svg.append(svgEl('path', { d: `M${(i * 97) % W} ${(i * 61) % H} q 10 -6 20 0 t 20 0`, class: 'wave' }));
    topics.forEach((t, i) => {
      const r = Math.floor(i / cols), c = i % cols, s = scores[i];
      const cx = 90 + c * 155 + (r % 2 ? 40 : 0), cy = 80 + r * 120, rad = 34 + s.level * 4;
      const g = svgEl('g', { class: 'isl' + (picked === t.id ? ' on' : ''), tabindex: '0', role: 'button' });
      g.append(svgEl('path', { d: blob(cx, cy + 6, rad + 6, i + 7), class: 'shore' }), svgEl('path', { d: blob(cx, cy, rad, i + 7), fill: LV[s.level][2], class: 'land' }));
      if (s.level >= 4) g.append(svgEl('path', { d: `M${cx - 14} ${cy + 6} L${cx} ${cy - 18} L${cx + 14} ${cy + 6} Z`, class: 'mount' }));
      g.append(svgEl('line', { x1: cx + 10, y1: cy - 4, x2: cx + 10, y2: cy - 30, class: 'pole' }), svgEl('path', { d: `M${cx + 10} ${cy - 30} l16 5 l-16 5 Z`, fill: s.level ? '#ffd166' : '#aab', class: 'flag' }));
      const label = svgEl('text', { x: cx, y: cy + rad + 20, 'text-anchor': 'middle', class: 'lbl' }); label.textContent = `${t.icon || ''} ${t.name}`; g.append(label);
      const lv = svgEl('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', class: 'lv' }); lv.textContent = Math.round(s.total) + '%'; g.append(lv);
      g.addEventListener('click', () => { picked = t.id; draw(); });
      g.addEventListener('keydown', e => { if (e.key === 'Enter') { picked = t.id; draw(); } });
      svg.append(g);
    });
    if (topics.length > 8) svg.setAttribute('viewBox', `0 0 ${W} ${80 + Math.ceil(topics.length / cols) * 120 + 20}`);
    root.append(svg);
    root.append(el('p', 'muted small legend', LV.map(l => `${l[0]} ${l[1]}`).join(' · ')));
    const row = el('div', 'row'); row.append(btn('+ Topic', 'primary', () => edit(null)));
    const have = new Set(topics.map(t => t.name.toLowerCase()));
    PRESETS.filter(p => !have.has(p[0].toLowerCase())).slice(0, 5).forEach(p => row.append(btn(`+ ${p[1]} ${p[0]}`, 'sm', () => store.put({ name: p[0], icon: p[1], quizIds: [], cats: [], lang: p[2] || '', targetHours: 20 }))));
    root.append(row);
    const t = topics.find(x => x.id === picked);
    if (t) {
      const s = scores[topics.indexOf(t)];
      const p = el('div', 'panel'); const h = el('div', 'row'); h.append(el('h2', 'grow', `${t.icon || ''} ${t.name} – ${LV[s.level][0]} ${LV[s.level][1]}`), btn('✎ Edit', 'sm', () => edit(t))); p.append(h);
      if (!s.parts.length) p.append(el('p', 'muted', 'Link quizzes, Study Timer categories or a language to this topic (✎ Edit) – then the island grows with you.'));
      s.parts.forEach(([n, v, extra]) => { const r = el('div', 'prow'); const b = el('div', 'bar grow'); const f = el('div'); f.style.width = v + '%'; b.append(f); r.append(el('span', '', n), b, el('span', 'small muted', extra || Math.round(v) + ' %')); p.append(r); });
      if (s.level < 5) p.append(el('p', 'small muted', `Next level at ${Math.max(1, s.level * 20)} %.`));
      root.append(p);
    } else if (!topics.length) root.append(el('div', 'empty', 'Add your topics – for example ServiceNow, Azure, Project management, Norwegian, Tamil – and link them to quizzes and study categories.'));
  }

  async function edit(t0) {
    const d = $('#dlg'); d.textContent = '';
    const x = t0 ? JSON.parse(JSON.stringify(t0)) : { name: '', icon: '📘', quizIds: [], cats: [], lang: '', targetHours: 20 };
    d.append(el('h2', '', t0 ? 'Edit topic' : 'New topic'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const name = f('Name', el('input')); name.value = x.name; name.maxLength = 40;
    const icon = f('Icon (emoji)', el('input')); icon.value = x.icon; icon.maxLength = 4;
    d.append(el('div', 'small muted', 'Quizzes'));
    const qbox = el('div', 'picks'); (await HUB.data.quizzes()).forEach(q => { const l = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.value = q.id; c.checked = x.quizIds.includes(q.id); l.append(c, el('span', '', q.title)); qbox.append(l); }); d.append(qbox);
    d.append(el('div', 'small muted', 'Study Timer categories'));
    const cbox = el('div', 'picks'); (HUB.data.timer().categories || []).filter(c => !c.deleted).forEach(c => { const l = el('label', 'tgl'); const i = el('input'); i.type = 'checkbox'; i.value = c.id; i.checked = x.cats.includes(c.id); l.append(i, el('span', '', c.name)); cbox.append(l); }); d.append(cbox);
    const th = f('Target hours', el('input')); th.type = 'number'; th.min = 1; th.max = 2000; th.value = x.targetHours || 20;
    const lang = f('Language (Languages card)', el('select')); [['', '—'], ['no', 'Norwegian'], ['ta', 'Tamil']].forEach(([v, t]) => lang.append(new Option(t, v))); lang.value = x.lang || '';
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!name.value.trim()) return HUB.toast('Name please');
      Object.assign(x, { name: name.value.trim(), icon: icon.value.trim(), quizIds: [...qbox.querySelectorAll('input:checked')].map(i => i.value), cats: [...cbox.querySelectorAll('input:checked')].map(i => i.value), targetHours: HUB.clamp(Number(th.value) || 20, 1, 2000), lang: lang.value });
      d.close(); picked = store.put(x).id;
    }), btn('Cancel', '', () => d.close()));
    if (t0) r.append(btn('🗑', 'danger', () => { if (confirm('Delete this topic?')) { d.close(); store.remove(t0.id); picked = null; } }));
    d.append(r); d.showModal();
  }
  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#dlg').open) draw(); });
  store.syncNow();
  draw();
})();
