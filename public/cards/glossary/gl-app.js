/*
 * ============================================================================
 *  gl-app.js – Glossary: terms and definitions, searchable (load last)
 * ============================================================================
 *  A term (synced: glossary/terms.json): { id, term, def, tags: [], source: 'starter'|'quiz'|'note'|'' }
 *
 *  Ways to fill it
 *    + Term                 write your own
 *    Starter packs          ServiceNow, Microsoft Azure, Project management (gl-seed.js), only new terms
 *    Find in quizzes/notes  suggestions you tick before they are added:
 *       • notes: lines like  "Term :: definition"  or  "**Term** – definition"  or  "Term: definition"
 *         in notes tagged #glossary (the first two forms in any note)
 *       • quizzes: questions like "What is a/an/the X?" with ONE right answer → X = that answer
 *  Make flashcards          the terms you see (search/tag) → deck "Glossary" in Flashcards
 *
 *  draw() search + tags + A–Z letters + list · edit(term?) · findSuggestions() · toFlashcards()
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('glossary');
  const store = HUB.records('glossary', 'glossary/terms.json');
  const notes = HUB.records('notes', 'notes/notes.json');
  const root = $('#gl');
  let q = '', tag = '';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) b.title = title; return b; };
  const norm = t => String(t || '').trim().toLowerCase();
  const tagsOf = s => [...new Set(String(s || '').split(/[\s,]+/).map(t => t.replace(/^#/, '').toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, '')).filter(Boolean))].slice(0, 8);
  const letterOf = t => { const c = (t.term || '').trim().charAt(0).toUpperCase(); return /[A-ZÆØÅ]/.test(c) ? c : '#'; };

  function shown() {
    const t = norm(q);
    return store.all().filter(x => (!tag || (x.tags || []).includes(tag)) && (!t || `${x.term} ${x.def} ${(x.tags || []).join(' ')}`.toLowerCase().includes(t)))
      .sort((a, b) => a.term.localeCompare(b.term, undefined, { sensitivity: 'base' }));
  }

  function draw() {
    root.textContent = '';
    const all = store.all();
    const bar = el('div', 'row');
    const s = el('input', 'grow'); s.type = 'search'; s.placeholder = `Search ${all.length} terms`; s.value = q; s.setAttribute('aria-label', 'Search terms');
    s.oninput = () => { q = s.value; drawList(); };
    bar.append(s, btn('+ Term', 'primary', () => edit(null)));
    root.append(bar);
    const tools = el('div', 'row tools');
    tools.append(btn('⭐ Starter packs', 'sm', addSeed, 'ServiceNow, Azure, project management'), btn('🔎 Find in my quizzes & notes', 'sm', findSuggestions), btn('🗂️ Make flashcards', 'sm', toFlashcards));
    root.append(tools);
    const tags = [...new Set(all.flatMap(x => x.tags || []))].sort();
    if (tags.length) { const c = el('div', 'chips'); [''].concat(tags).forEach(t => { const b = el('button', 'chip' + (tag === t ? ' on' : ''), t ? '#' + t : 'All'); b.type = 'button'; b.onclick = () => { tag = t; draw(); }; c.append(b); }); root.append(c); }
    const az = el('div', 'az'); az.id = 'az'; root.append(az);
    const list = el('div', 'glist'); list.id = 'glist'; root.append(list);
    drawList();
    if (!all.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '📘'), el('p', '', 'No terms yet. Add a starter pack (ServiceNow, Azure, project management), find terms in your quizzes and notes, or write your own.')); list.append(e); }
  }

  function drawList() {
    const list = $('#glist'), az = $('#az'); if (!list) return;
    list.textContent = ''; az.textContent = '';
    const items = shown();
    const letters = [...new Set(items.map(letterOf))];
    letters.forEach(L => { const b = el('button', 'azb', L); b.type = 'button'; b.onclick = () => { const h = document.getElementById('L-' + L); if (h) h.scrollIntoView({ behavior: 'smooth' }); }; az.append(b); });
    let cur = '';
    items.forEach(x => {
      const L = letterOf(x);
      if (L !== cur) { cur = L; const h = el('h3', 'lh', L); h.id = 'L-' + L; list.append(h); }
      const row = el('div', 'grow-row');
      const t = el('div', 'gterm'); t.append(el('div', 'gt', x.term), el('div', 'gd', x.def));
      if ((x.tags || []).length) { const tg = el('div', 'gtags'); x.tags.forEach(k => tg.append(el('span', 'tag', '#' + k))); t.append(tg); }
      row.append(t, btn('✎', 'sm', () => edit(x), 'Edit'));
      list.append(row);
    });
    if (store.all().length && !items.length) list.append(el('p', 'muted', 'No term matches.'));
  }

  function edit(x0) {
    const d = $('#dlg'); d.textContent = '';
    const x = x0 ? Object.assign({}, x0) : { term: '', def: '', tags: tag ? [tag] : [], source: '' };
    d.append(el('h2', '', x0 ? 'Edit term' : 'New term'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const term = f('Term', el('input')); term.value = x.term; term.maxLength = 120;
    const def = f('Definition', el('textarea')); def.rows = 4; def.maxLength = 2000; def.value = x.def;
    const tags = f('Tags', el('input')); tags.value = (x.tags || []).map(t => '#' + t).join(' '); tags.placeholder = '#itsm #scripting';
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!term.value.trim() || !def.value.trim()) { HUB.toast('Term and definition please'); return; }
      const dup = store.all().find(o => o.id !== x.id && norm(o.term) === norm(term.value));
      if (dup && !confirm(`“${dup.term}” is already in the glossary. Save anyway?`)) return;
      Object.assign(x, { term: term.value.trim(), def: def.value.trim(), tags: tagsOf(tags.value) });
      d.close(); store.put(x);
    }), btn('Cancel', '', () => d.close()));
    if (x0) r.append(btn('🗑 Delete', 'danger', () => { if (confirm('Delete this term?')) { d.close(); store.remove(x0.id); } }));
    d.append(r); d.showModal(); term.focus();
  }

  /** starter packs (gl-seed.js): ServiceNow, Microsoft Azure, Project management – pick one */
  function addSeed() {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '⭐ Starter packs'), el('p', 'muted small', 'Common terms with short definitions. Terms you already have are skipped.'));
    const have = new Set(store.all().map(x => norm(x.term)));
    Object.entries(window.GL_PACKS || { servicenow: ['ServiceNow', '🟢', window.GL_SEED || []] }).forEach(([id, [name, icon, list]]) => {
      const add = list.filter(([t]) => !have.has(norm(t)));
      d.append(btn(`${icon} ${name} – ${add.length ? add.length + ' new terms' : 'all added'}`, 'pack', () => {
        if (!add.length) return;
        d.close();
        add.forEach(([term, def, tags]) => store.put({ term, def, tags: [id].concat(tagsOf(tags)).filter((t, i, a) => a.indexOf(t) === i), source: 'starter' }));
        HUB.toast(`${add.length} ${name} terms added`);
      }));
    });
    d.append(btn('Close', '', () => d.close()));
    d.showModal();
  }

  /* ----------------------------- suggestions ------------------------------ */
  /** read notes and quizzes and return candidate terms you don't have yet */
  async function scan() {
    const have = new Set(store.all().map(x => norm(x.term)));
    const out = [], seen = new Set();
    const push = (term, def, src) => {
      term = term.replace(/[*_`]/g, '').trim().replace(/[?.:]$/, ''); def = def.replace(/\s+/g, ' ').trim();
      if (term.length < 2 || term.length > 80 || def.length < 3 || have.has(norm(term)) || seen.has(norm(term))) return;
      seen.add(norm(term)); out.push({ term, def: def.slice(0, 2000), src });
    };
    notes.all().forEach(n => {
      const gl = (n.tags || []).includes('glossary');
      String(n.body || '').split('\n').forEach(line => {
        const l = line.replace(/^\s*[-*•]\s+/, '');
        let m = l.match(/^(.{2,80}?)\s*::\s*(.+)$/) || l.match(/^\*\*(.{2,80}?)\*\*\s*[-–—:]\s*(.+)$/);
        if (!m && gl) m = l.match(/^([^:]{2,60}):\s+(.{3,})$/);
        if (m) push(m[1], m[2], 'note: ' + (n.title || 'untitled'));
      });
    });
    const quizzes = await HUB.data.quizzes();
    for (const meta of quizzes) {
      const quiz = await HUB.data.quiz(meta.id); if (!quiz) continue;
      quiz.questions.forEach(qq => {
        if (qq.type !== 'mc' || (qq.answer || []).length !== 1) return;
        const m = String(qq.question).split('\n')[0].match(/^what\s+(?:is|are)\s+(?:a|an|the)?\s*(.{2,70}?)\s*\??$/i);
        if (!m) return;
        const o = (qq.options || []).find(x => x.key === qq.answer[0]);
        if (o) push(m[1], o.text + (qq.explanation ? ' — ' + qq.explanation : ''), 'quiz: ' + quiz.title);
      });
    }
    return out;
  }

  async function findSuggestions() {
    const list = await scan();
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', 'Terms found in your quizzes and notes'));
    if (!list.length) {
      d.append(el('p', 'muted', 'Nothing new found. In Notes, write lines like “CMDB :: the database of configuration items” – or tag a note #glossary and write “Term: definition”. In quizzes, questions like “What is a business rule?” are found.'));
      d.append(btn('Close', '', () => d.close())); d.showModal(); return;
    }
    const box = el('div', 'sugg');
    list.forEach((s, i) => {
      const l = el('label', 'tgl sg'); const c = el('input'); c.type = 'checkbox'; c.checked = true; c.dataset.i = i;
      const t = el('span'); t.append(el('b', '', s.term), document.createTextNode(' – ' + s.def.slice(0, 160)), el('div', 'small muted', s.src));
      l.append(c, t); box.append(l);
    });
    d.append(box);
    const r = el('div', 'row');
    r.append(btn('Add ticked', 'primary', () => {
      const picks = [...box.querySelectorAll('input:checked')].map(c => list[Number(c.dataset.i)]);
      d.close();
      picks.forEach(s => store.put({ term: s.term, def: s.def, tags: [s.src.startsWith('quiz') ? 'quiz' : 'notes'], source: s.src.startsWith('quiz') ? 'quiz' : 'note' }));
      HUB.toast(`${picks.length} terms added`);
    }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  function toFlashcards() {
    if (!window.FL) return;
    const items = shown();
    if (!items.length) { HUB.toast('No terms to turn into flashcards'); return; }
    const have = new Set(FL.cards().filter(c => c.src && c.src.glossary).map(c => c.src.glossary));
    const add = items.filter(x => !have.has(x.id));
    if (!add.length) { HUB.toast('These terms are already flashcards'); return; }
    if (!confirm(`Make ${add.length} flashcard${add.length === 1 ? '' : 's'} (deck “Glossary”)?`)) return;
    add.forEach(x => FL.store.put({ deck: 'Glossary', front: x.term, back: x.def, src: { glossary: x.id }, due: Date.now(), ivl: 0, ease: 2.5, reps: 0, lapses: 0 }));
    HUB.toast(`${add.length} flashcards added – open Flashcards to learn them`);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#dlg').open) draw(); });
  draw();
  store.syncNow(); notes.syncNow();
  window.GLAPP = { scan };
})();
