/*
 * ============================================================================
 *  lk-app.js – Link vault: save and find useful links (load last)
 * ============================================================================
 *  A link (synced: links/links.json): { id, url, title, tags: [], note, pinned, opened (count) }
 *  Only http(s) addresses are accepted. Links open in a new tab with rel="noopener noreferrer"
 *  (the other site can't control Card Hub). No website is contacted by Card Hub itself:
 *  the coloured letter is made from the site's name instead of downloading its icon.
 *  draw() list with search + tag filter · edit(link?) the form · avatar(url)
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('links');
  const store = HUB.records('links', 'links/links.json');
  const root = $('#lk');
  let q = '', tag = '';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  function avatar(u) {
    const h = host(u); let n = 0; for (const c of h) n = (n * 31 + c.charCodeAt(0)) % 360;
    const a = el('span', 'av', (h[0] || '?').toUpperCase()); a.style.background = `hsl(${n} 55% 45%)`; return a;
  }

  function draw() {
    root.textContent = '';
    const all = store.all();
    const bar = el('div', 'row');
    const s = el('input', 'grow'); s.type = 'search'; s.placeholder = 'Search links, notes, tags'; s.value = q; s.setAttribute('aria-label', 'Search links');
    s.oninput = () => { q = s.value; drawList(); };
    bar.append(s, btn('+ Add link', 'primary', () => edit(null)));
    root.append(bar);
    const tags = [...new Set(all.flatMap(l => l.tags || []))].sort();
    if (tags.length) { const c = el('div', 'chips'); [''].concat(tags).forEach(t => { const b = el('button', 'chip' + (tag === t ? ' on' : ''), t ? '#' + t : 'All'); b.type = 'button'; b.onclick = () => { tag = t; draw(); }; c.append(b); }); root.append(c); }
    const list = el('div', 'llist'); list.id = 'llist'; root.append(list);
    drawList();
    if (!all.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '🔗'), el('p', '', 'Save links you use often – documentation, community posts, course pages.')); list.append(e); }
  }
  function drawList() {
    const list = $('#llist'); if (!list) return; list.textContent = '';
    const t = q.trim().toLowerCase();
    store.all().filter(l => (!tag || (l.tags || []).includes(tag)) && (!t || `${l.title} ${l.url} ${l.note} ${(l.tags || []).join(' ')}`.toLowerCase().includes(t)))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.opened || 0) - (a.opened || 0) || b.created - a.created)
      .forEach(l => {
        const row = el('div', 'lrow');
        const a = el('a', 'lmain'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.onclick = () => { l.opened = (l.opened || 0) + 1; store.put(l); };
        const txt = el('div', 'grow'); txt.append(el('div', 'lt', (l.pinned ? '📌 ' : '') + (l.title || host(l.url))), el('div', 'lu small muted', host(l.url) + (l.note ? ' · ' + l.note : '')));
        if ((l.tags || []).length) { const tg = el('div', 'ltags'); l.tags.forEach(x => tg.append(el('span', 'tag', '#' + x))); txt.append(tg); }
        a.append(avatar(l.url), txt);
        row.append(a, btn('⧉', 'sm', async () => { try { await navigator.clipboard.writeText(l.url); HUB.toast('Link copied'); } catch { HUB.toast(l.url); } }, 'Copy link'), btn('✎', 'sm', () => edit(l), 'Edit'));
        list.append(row);
      });
  }

  function edit(l) {
    const d = $('#dlg'); d.textContent = '';
    const x = l ? Object.assign({}, l) : { url: '', title: '', tags: tag ? [tag] : [], note: '', pinned: false };
    d.append(el('h2', '', l ? 'Edit link' : 'Add link'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const url = f('Address', el('input')); url.type = 'url'; url.value = x.url; url.placeholder = 'https://…';
    const title = f('Title', el('input')); title.value = x.title; title.placeholder = 'Leave empty to use the site name'; title.maxLength = 120;
    const tags = f('Tags', el('input')); tags.value = (x.tags || []).map(t => '#' + t).join(' '); tags.placeholder = '#servicenow #docs';
    const note = f('Note', el('textarea')); note.rows = 2; note.value = x.note || ''; note.maxLength = 500;
    const pin = el('label', 'tgl'); const pc = el('input'); pc.type = 'checkbox'; pc.checked = !!x.pinned; pin.append(pc, el('span', '', '📌 Pin to the top')); d.append(pin);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      let u = url.value.trim();
      // another kind of address (javascript:, data:, mailto: …) is refused; a bare "site.com/…" gets https://
      if (/^[a-z][a-z0-9+-]*:(?!\/\/)/i.test(u) && !/^https?:/i.test(u)) { HUB.toast('Only web addresses (https://…) can be saved'); return; }
      if (u && !/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
      let ok = false; try { const p = new URL(u); ok = /^https?:$/.test(p.protocol) && !!p.hostname && /\./.test(p.hostname + '.x'); } catch { ok = false; }
      if (!ok || /\s/.test(u)) { HUB.toast('Write a web address (https://…)'); return; }
      Object.assign(x, { url: u, title: title.value.trim(), note: note.value.trim(), pinned: pc.checked, tags: [...new Set(tags.value.split(/[\s,]+/).map(t => t.replace(/^#/, '').toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, '')).filter(Boolean))].slice(0, 10) });
      d.close(); store.put(x);                     // close first, so the list redraws with the new link
    }), btn('Cancel', '', () => d.close()));
    if (l) r.append(btn('🗑 Delete', 'danger', () => { if (confirm('Delete this link?')) { d.close(); store.remove(l.id); } }));
    d.append(r); d.showModal(); (l ? title : url).focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!$('#dlg').open) draw(); });
  draw();
  store.syncNow();
})();
