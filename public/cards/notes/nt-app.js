/*
 * ============================================================================
 *  nt-app.js – Notes card (load last)
 * ============================================================================
 *  A note (synced: notes/notes.json): { id, title, body, tags: [], pinned, source? }
 *  Notes written while reading in the Library get the tag "book" and source { book, at }.
 *
 *  Screen: the list on the left (search, tag filter, 📌 pinned first, newest first) and the
 *  open note on the right (title, tags, ✏ Write / 👁 Preview). On a phone the list and the
 *  note are shown one at a time. Everything saves by itself 0.6 s after you stop typing.
 *  drawList() · open(id) · save() · newNote() · preview()
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('notes');
  const store = HUB.records('notes', 'notes/notes.json');
  let cur = null, tag = '', q = '', mode = HUB.store.get('ntMode', 'write'), timer = null;
  const wide = () => matchMedia('(min-width: 760px)').matches;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) b.title = title; return b; };
  const tagsOf = n => (n.tags || []);
  const firstLine = n => (n.body || '').split('\n').find(l => l.trim()) || '';

  function drawList() {
    const box = $('#list'); box.textContent = '';
    const all = store.all();
    const tags = [...new Set(all.flatMap(tagsOf))].sort();
    if (tags.length) {
      const chips = el('div', 'chips');
      [''].concat(tags).forEach(t => { const c = btn(t ? '#' + t : 'All', 'chip' + (tag === t ? ' on' : ''), () => { tag = t; drawList(); }); c.className = 'chip' + (tag === t ? ' on' : ''); chips.append(c); });
      box.append(chips);
    }
    const t = q.toLowerCase();
    const notes = all.filter(n => (!tag || tagsOf(n).includes(tag)) && (!t || `${n.title} ${n.body} ${tagsOf(n).join(' ')}`.toLowerCase().includes(t)))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
    if (!notes.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '📝'), el('p', '', all.length ? 'No notes match.' : 'No notes yet – press “+ New note”.')); box.append(e); }
    notes.forEach(n => {
      const it = el('button', 'nitem' + (cur && cur.id === n.id ? ' on' : '')); it.type = 'button';
      it.append(el('div', 'ntl', (n.pinned ? '📌 ' : '') + (n.title || 'Untitled')), el('div', 'np muted small', firstLine(n).replace(/[#*`>\[\]]/g, '').slice(0, 90) || ' '));
      const meta = el('div', 'nm small muted', new Date(n.updated).toLocaleDateString([], { day: 'numeric', month: 'short' }) + (tagsOf(n).length ? ' · ' + tagsOf(n).map(x => '#' + x).join(' ') : ''));
      it.append(meta); it.onclick = () => open(n.id);
      box.append(it);
    });
  }

  function open(id) {
    flush();
    cur = id ? store.get(id) : null;
    const ed = $('#editor'); ed.textContent = '';
    document.body.classList.toggle('nt-open', !!cur);
    if (!cur) { ed.append(el('div', 'empty', wide() ? 'Pick a note, or make a new one.' : '')); drawList(); return; }
    const bar = el('div', 'row');
    if (!wide()) bar.append(btn('‹ Notes', 'sm', () => open(null)));
    bar.append(el('span', 'grow'),
      btn(mode === 'write' ? '👁 Preview' : '✏ Write', 'sm', () => { mode = mode === 'write' ? 'preview' : 'write'; HUB.store.set('ntMode', mode); open(cur.id); }),
      btn(cur.pinned ? '📌 Unpin' : '📌 Pin', 'sm', () => { cur.pinned = !cur.pinned; store.put(cur); open(cur.id); }),
      btn('🗑', 'sm danger', () => { if (confirm(`Delete “${cur.title || 'Untitled'}”?`)) { store.remove(cur.id); cur = null; open(null); } }, 'Delete note'));
    const title = el('input', 'ntitle'); title.value = cur.title || ''; title.placeholder = 'Title'; title.maxLength = 140;
    const tags = el('input', 'ntags'); tags.value = tagsOf(cur).map(x => '#' + x).join(' '); tags.placeholder = '#tags (space between)';
    ed.append(bar, title, tags);
    if (cur.source && cur.source.book) ed.append(el('div', 'src small muted', `📚 From the Library: ${cur.source.book}${cur.source.at ? ' · ' + cur.source.at : ''}`));
    if (mode === 'write') {
      const body = el('textarea', 'nbody'); body.value = cur.body || ''; body.placeholder = 'Write… (# heading, - list, - [ ] todo, **bold**, [link](https://…))';
      body.oninput = () => soon({ body: body.value });
      ed.append(body);
      if (!cur.body) setTimeout(() => (cur.title ? body : title).focus(), 0);
    } else ed.append(preview());
    title.oninput = () => soon({ title: title.value });
    tags.oninput = () => soon({ tags: [...new Set(tags.value.split(/[\s,]+/).map(x => x.replace(/^#/, '').toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, '')).filter(Boolean))].slice(0, 12) });
    drawList();
  }
  function preview() {
    const v = el('div', 'npreview');
    v.innerHTML = NT.md(cur.body) || '<p class="muted">Empty note</p>';          // safe: NT.md escapes everything first
    v.addEventListener('change', e => {                              // tick a todo in the preview → change that line
      const i = Number(e.target.dataset.line); if (!Number.isFinite(i)) return;
      const lines = (cur.body || '').split('\n');
      lines[i] = lines[i].replace(/\[( |x|X)\]/, e.target.checked ? '[x]' : '[ ]');
      cur.body = lines.join('\n'); store.put(cur); drawList();
      e.target.closest('li').classList.toggle('done', e.target.checked);
    });
    return v;
  }
  let pending = null;
  function soon(ch) { pending = Object.assign(pending || {}, ch); clearTimeout(timer); timer = setTimeout(flush, 600); }
  function flush() { clearTimeout(timer); if (!pending || !cur) { pending = null; return; } Object.assign(cur, pending); pending = null; store.put(cur); drawList(); }
  function newNote() { flush(); const n = store.put({ title: '', body: '', tags: tag ? [tag] : [], pinned: false }); mode = 'write'; open(n.id); }

  $('#new').onclick = newNote;
  $('#search').oninput = e => { q = e.target.value; drawList(); };
  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!pending) drawList(); });
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  open(wide() ? (store.all().sort((a, b) => b.updated - a.updated)[0] || {}).id : null);
  store.syncNow();
})();
