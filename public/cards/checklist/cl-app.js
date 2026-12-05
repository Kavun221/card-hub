/*
 * ============================================================================
 *  cl-app.js – Checklists card: the screen (load last)
 * ============================================================================
 *  Parts
 *    drawBoards()      board chips at the top: pick a board, + New board, rename, colour, delete
 *    drawBoard()       the columns (lists) of the open board, with their cards
 *    listEl(list)      one column: title (click to rename), ⋯ menu, cards, "+ Add a card"
 *    cardEl(card)      one card on the board: labels, title, ☑ 2/5, 📅 date, ○ done-tick
 *    openCard(id)      the card window: title, list, labels, due date, description, CHECKLIST
 *    drag & drop       press and drag a card (on a phone: hold it a moment first, so the
 *                      board can still be scrolled sideways)
 *  Every change goes through CL.put / CL.remove (cl-data.js) and then CL.syncSoon().
 *  All text you type is shown with textContent (never as HTML).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('checklist');
  let boardId = HUB.store.get('clBoard', null);
  const label = id => CL.LABELS.find(l => l.id === id);
  const button = (text, cls, fn, title) => { const b = el('button', cls, text); b.type = 'button'; if (fn) b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const changed = () => { CL.syncSoon(); };

  /* -------------------------------- boards -------------------------------- */
  function currentBoard() {
    const all = CL.boards();
    let b = all.find(x => x.id === boardId) || all[0] || null;
    if (!b && !CL.waitingForFirstSync()) b = CL.newBoard('My board');
    if (!b) return null;
    boardId = b.id; HUB.store.set('clBoard', boardId);
    return b;
  }
  function drawBoards() {
    const bar = $('#boards'); bar.textContent = '';
    const cur = currentBoard();
    if (!cur) { $('#boardTools').textContent = ''; return; }
    CL.boards().forEach(b => {
      const chip = button(b.title, 'bchip' + (b.id === cur.id ? ' on' : ''), () => { boardId = b.id; HUB.store.set('clBoard', b.id); draw(); });
      chip.style.setProperty('--bc', b.color);
      bar.append(chip);
    });
    bar.append(button('+ New board', 'bchip add', () => {
      const t = prompt('Name of the new board'); if (!t || !t.trim()) return;
      const b = CL.newBoard(t.trim().slice(0, 80));
      ['To do', 'Doing', 'Done'].forEach(n => CL.newList(b.id, n));
      boardId = b.id; HUB.store.set('clBoard', b.id); changed(); draw();
    }));
    // tools for the open board
    const tools = $('#boardTools'); tools.textContent = '';
    const title = el('h2', 'btitle', cur.title); title.style.setProperty('--bc', cur.color);
    tools.append(title,
      button('✎ Rename', 'tbtn', () => { const t = prompt('Board name', cur.title); if (t && t.trim()) { cur.title = t.trim().slice(0, 80); CL.put(cur); changed(); draw(); } }),
      button('🎨 Colour', 'tbtn', () => { const i = CL.BOARD_COLORS.indexOf(cur.color); cur.color = CL.BOARD_COLORS[(i + 1) % CL.BOARD_COLORS.length]; CL.put(cur); changed(); draw(); }),
      button('🗑 Delete board', 'tbtn danger', () => { if (!confirm(`Delete the board “${cur.title}” with all its lists and cards – on all your devices?`)) return; CL.remove(cur.id); boardId = null; changed(); draw(); }));
    const hide = el('label', 'tgl'); const hc = el('input'); hc.type = 'checkbox'; hc.checked = HUB.store.get('clHideDone', false);
    hc.onchange = () => { HUB.store.set('clHideDone', hc.checked); drawBoard(); };
    hide.append(hc, el('span', '', 'Hide done cards'));
    tools.append(hide);
  }

  /* --------------------------------- board --------------------------------- */
  function drawBoard() {
    const area = $('#board'); const keepScroll = area.scrollLeft; area.textContent = '';
    const b = currentBoard();
    if (!b) { area.append(el('p', 'muted', 'Getting your boards from GitHub Sync…')); return; }
    CL.lists(b.id).forEach(l => area.append(listEl(l)));
    // + Add another list
    const add = el('div', 'clist addlist');
    const ab = button('+ Add another list', 'addbtn', () => {
      add.textContent = '';
      const inp = el('input'); inp.placeholder = 'List name'; inp.maxLength = 80;
      const ok = button('Add list', 'btn primary', () => { if (inp.value.trim()) { CL.newList(b.id, inp.value.trim()); changed(); drawBoard(); $('#board').scrollLeft = 1e6; } });
      inp.onkeydown = e => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') drawBoard(); };
      add.append(inp, el('div', 'row', ''));
      add.lastChild.append(ok, button('✕', 'tbtn', drawBoard, 'Cancel'));
      inp.focus();
    });
    add.append(ab); area.append(add);
    area.scrollLeft = keepScroll;
  }

  function listEl(l) {
    const col = el('section', 'clist'); col.dataset.list = l.id;
    const head = el('div', 'lhead');
    const t = button(l.title, 'ltitle', () => { const v = prompt('List name', l.title); if (v && v.trim()) { l.title = v.trim().slice(0, 80); CL.put(l); changed(); drawBoard(); } }, 'Rename list');
    t.textContent = l.title;
    const cards = CL.cards(l.id);
    const count = el('span', 'lcount', String(cards.length));
    const menu = button('⋯', 'lmenu', () => listMenu(l, menu), 'List actions');
    head.append(t, count, menu); col.append(head);
    const box = el('div', 'lcards'); box.dataset.list = l.id;
    const hideDone = HUB.store.get('clHideDone', false);
    cards.filter(c => !(hideDone && c.done)).forEach(c => box.append(cardEl(c)));
    col.append(box);
    // + Add a card (stays open, so you can type several in a row)
    const foot = el('div', 'lfoot');
    const openAdd = () => {
      foot.textContent = '';
      const ta = el('textarea'); ta.rows = 2; ta.placeholder = 'Card title – Enter to add'; ta.maxLength = 300;
      const ok = button('Add card', 'btn primary', () => {
        const v = ta.value.trim(); if (!v) return;
        CL.newCard(l.id, v); changed();
        box.append(cardEl(CL.cards(l.id).slice(-1)[0])); count.textContent = String(CL.cards(l.id).length);
        ta.value = ''; ta.focus(); box.scrollTop = box.scrollHeight;
      });
      ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ok.click(); } if (e.key === 'Escape') drawBoard(); };
      const row = el('div', 'row'); row.append(ok, button('✕', 'tbtn', drawBoard, 'Close'));
      foot.append(ta, row); ta.focus();
    };
    foot.append(button('+ Add a card', 'addbtn', openAdd));
    col.append(foot);
    return col;
  }

  function listMenu(l, anchor) {
    closeMenus();
    const m = el('div', 'menu'); m.id = 'menu';
    const lists = CL.lists(l.board), i = lists.findIndex(x => x.id === l.id);
    const item = (text, fn, danger) => m.append(button(text, 'mitem' + (danger ? ' danger' : ''), () => { closeMenus(); fn(); }));
    item('✎ Rename list', () => { const v = prompt('List name', l.title); if (v && v.trim()) { l.title = v.trim().slice(0, 80); CL.put(l); changed(); drawBoard(); } });
    if (i > 0) item('◀ Move list left', () => { CL.moveList(l.id, lists[i - 1].id); changed(); drawBoard(); });
    if (i < lists.length - 1) item('Move list right ▶', () => { CL.moveList(l.id, i + 2 < lists.length ? lists[i + 2].id : null); changed(); drawBoard(); });
    item('✓ Tick all cards as done', () => { CL.cards(l.id).forEach(c => { c.done = true; CL.put(c); }); changed(); drawBoard(); });
    item('🗑 Delete list', () => { if (confirm(`Delete the list “${l.title}” and its ${CL.cards(l.id).length} cards?`)) { CL.remove(l.id); changed(); drawBoard(); } }, true);
    const r = anchor.getBoundingClientRect();
    m.style.left = Math.min(r.left, innerWidth - 230) + 'px'; m.style.top = (r.bottom + 4 + scrollY) + 'px';
    document.body.append(m);
    setTimeout(() => document.addEventListener('click', closeMenus, { once: true }), 0);
  }
  function closeMenus() { const m = $('#menu'); if (m) m.remove(); }

  /* ---------------------------------- card ---------------------------------- */
  function dueState(due) {
    if (!due) return '';
    const days = Math.round((new Date(due + 'T00:00') - new Date(new Date().toDateString())) / 86400000);
    return days < 0 ? 'late' : days <= 2 ? 'soon' : '';
  }
  const fmtDate = d => new Date(d + 'T00:00').toLocaleDateString([], { day: 'numeric', month: 'short' });

  function cardEl(c) {
    const t = el('div', 'ccard' + (c.done ? ' done' : '')); t.dataset.card = c.id; t.tabIndex = 0;
    t.setAttribute('role', 'button'); t.setAttribute('aria-label', 'Open card ' + c.title);
    if ((c.labels || []).length) { const lb = el('div', 'clabels'); c.labels.forEach(id => { const L = label(id); if (L) { const s = el('span', 'clabel'); s.style.background = L.color; s.title = L.name; lb.append(s); } }); t.append(lb); }
    const row = el('div', 'crow');
    const tick = button(c.done ? '✓' : '', 'ctick' + (c.done ? ' on' : ''), e => { e.stopPropagation(); c.done = !c.done; CL.put(c); changed(); drawBoard(); }, c.done ? 'Mark as not done' : 'Mark card as done');
    row.append(tick, el('span', 'ctitle', c.title));
    t.append(row);
    const badges = el('div', 'cbadges');
    const p = CL.progress(c);
    if (p.total) { const b = el('span', 'badge' + (p.done === p.total ? ' complete' : ''), `☑ ${p.done}/${p.total}`); b.title = 'Checklist'; badges.append(b); }
    if (c.due) { const b = el('span', 'badge due ' + (c.done ? '' : dueState(c.due)), '📅 ' + fmtDate(c.due)); b.title = 'Due date'; badges.append(b); }
    if (c.desc) badges.append(el('span', 'badge', '≡'));
    if (badges.childNodes.length) t.append(badges);
    t.onclick = () => { if (!dragJustEnded) openCard(c.id); };
    t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(c.id); } };
    t.addEventListener('pointerdown', e => startDrag(e, t, c));
    return t;
  }

  /* ------------------------------- card window ------------------------------ */
  let editTimer = null;
  function openCard(id) {
    const c = CL.get(id); if (!c) return;
    const d = $('#cardDlg'), body = $('#cardBody'); body.textContent = '';
    const saveSoon = () => { clearTimeout(editTimer); editTimer = setTimeout(() => { CL.put(c); changed(); drawBoard(); }, 400); };
    const saveNow = () => { clearTimeout(editTimer); CL.put(c); changed(); drawBoard(); };

    const title = el('textarea', 'dtitle'); title.rows = 1; title.value = c.title; title.maxLength = 300; title.setAttribute('aria-label', 'Card title');
    title.oninput = () => { c.title = title.value.replace(/\n/g, ' ').trim() || 'Untitled'; saveSoon(); };
    title.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); title.blur(); } };
    body.append(title);

    // in list … (move)
    const meta = el('div', 'dmeta');
    const sel = el('select'); sel.setAttribute('aria-label', 'List');
    CL.boards().forEach(b => { const g = document.createElement('optgroup'); g.label = b.title; CL.lists(b.id).forEach(l => g.append(new Option(l.title, l.id))); sel.append(g); });
    sel.value = c.list;
    sel.onchange = () => { CL.moveCard(c.id, sel.value); Object.assign(c, CL.get(c.id)); changed(); drawBoard(); };
    const done = el('label', 'tgl'); const dc = el('input'); dc.type = 'checkbox'; dc.checked = !!c.done; dc.onchange = () => { c.done = dc.checked; saveNow(); };
    done.append(dc, el('span', '', 'Card done'));
    const due = el('input'); due.type = 'date'; due.value = c.due || ''; due.setAttribute('aria-label', 'Due date');
    due.onchange = () => { c.due = due.value; saveNow(); };
    const dueWrap = el('label', 'fld'); dueWrap.append(el('span', '', 'Due date'), due);
    const listWrap = el('label', 'fld'); listWrap.append(el('span', '', 'List'), sel);
    meta.append(listWrap, dueWrap, done);
    body.append(meta);

    // labels
    const lbl = el('div', 'dlabels');
    CL.LABELS.forEach(L => {
      const on = (c.labels || []).includes(L.id);
      const b = button(on ? '✓' : '', 'dlabel' + (on ? ' on' : ''), () => { c.labels = on ? c.labels.filter(x => x !== L.id) : (c.labels || []).concat(L.id); saveNow(); openCard(c.id); }, (on ? 'Remove label ' : 'Add label ') + L.name);
      b.style.background = L.color; lbl.append(b);
    });
    body.append(el('h3', '', 'Labels'), lbl);

    // description
    const desc = el('textarea', 'ddesc'); desc.rows = 3; desc.placeholder = 'Add a more detailed description…'; desc.value = c.desc || ''; desc.maxLength = 5000;
    desc.oninput = () => { c.desc = desc.value; saveSoon(); };
    body.append(el('h3', '', 'Description'), desc);

    // checklist
    const p = CL.progress(c);
    const ch = el('div', 'dcheck');
    const head = el('div', 'dchead'); head.append(el('h3', '', '☑ Checklist'));
    const hideChecked = HUB.store.get('clHideChecked', false);
    head.append(button(hideChecked ? 'Show checked items' : 'Hide checked items', 'tbtn', () => { HUB.store.set('clHideChecked', !hideChecked); openCard(c.id); }));
    ch.append(head);
    const pr = el('div', 'dprog'); const bar = el('div', 'pbar'); const fill = el('div'); fill.style.width = (p.total ? (p.done / p.total) * 100 : 0) + '%'; bar.append(fill);
    pr.append(el('span', 'pnum', p.total ? Math.round((p.done / p.total) * 100) + '%' : '0%'), bar); ch.append(pr);
    const items = el('div', 'ditems');
    (c.items || []).forEach((it, idx) => {
      if (hideChecked && it.done) return;
      const r = el('div', 'ditem' + (it.done ? ' done' : ''));
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!it.done; cb.setAttribute('aria-label', it.text);
      cb.onchange = () => { it.done = cb.checked; saveNow(); openCard(c.id); };
      const tx = el('input', 'itext'); tx.value = it.text; tx.maxLength = 300;
      tx.oninput = () => { it.text = tx.value; saveSoon(); };
      tx.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); tx.blur(); } };
      const up = button('↑', 'tbtn small', () => { if (idx > 0) { [c.items[idx - 1], c.items[idx]] = [c.items[idx], c.items[idx - 1]]; saveNow(); openCard(c.id); } }, 'Move item up');
      const del = button('✕', 'tbtn small', () => { c.items.splice(idx, 1); saveNow(); openCard(c.id); }, 'Delete item');
      r.append(cb, tx, up, del); items.append(r);
    });
    ch.append(items);
    const add = el('div', 'dadd');
    const ai = el('input'); ai.placeholder = 'Add an item – Enter to add'; ai.maxLength = 300;
    const ab = button('Add', 'btn primary', () => { const v = ai.value.trim(); if (!v) return; c.items = (c.items || []).concat({ id: CL.newId(), text: v, done: false }); saveNow(); openCard(c.id); setTimeout(() => $('#cardBody .dadd input').focus(), 0); });
    ai.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ab.click(); } };
    add.append(ai, ab); ch.append(add);
    body.append(ch);

    const foot = el('div', 'dfoot');
    foot.append(button('🗑 Delete card', 'tbtn danger', () => { if (!confirm(`Delete the card “${c.title}”?`)) return; CL.remove(c.id); changed(); d.close(); drawBoard(); }));
    foot.append(el('span', 'muted small', 'Changes are saved automatically'));
    body.append(foot);
    if (!d.open) d.showModal();
  }

  /* ------------------------------- drag & drop ------------------------------ */
  // Mouse: start dragging after moving 6 px. Touch: hold the card ~250 ms first (otherwise
  // the finger scrolls the board). A copy of the card follows the pointer; a gap shows where
  // it will land; on release CL.moveCard saves the new place.
  let drag = null, dragJustEnded = false;
  function startDrag(e, tile, card) {
    if (e.button > 0 || e.target.closest('.ctick')) return;
    const touch = e.pointerType !== 'mouse';
    const start = { x: e.clientX, y: e.clientY, t: Date.now() };
    let holdTimer = touch ? setTimeout(() => begin(), 260) : null;
    const move = ev => {
      if (!drag) {
        const dist = Math.hypot(ev.clientX - start.x, ev.clientY - start.y);
        if (touch) { if (dist > 10) cancel(); return; }       // finger moved before the hold → it's a scroll
        if (dist > 6) begin(); else return;
      }
      ev.preventDefault();
      follow(ev.clientX, ev.clientY);
    };
    const detach = () => { clearTimeout(holdTimer); holdTimer = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    const up = () => { detach(); if (drag) drop(); };          // always detach, so an old drag can never wake up again
    const cancel = () => { if (!drag) detach(); };
    function begin() {
      const r = tile.getBoundingClientRect();
      const ghost = tile.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = r.width + 'px';
      document.body.append(ghost);
      const gap = el('div', 'cgap'); gap.style.height = r.height + 'px';
      tile.after(gap); tile.classList.add('dragging');
      drag = { card, tile, ghost, gap, dx: start.x - r.left, dy: start.y - r.top, x: start.x, y: start.y };
      // keep scrolling the board while the card is held near its left/right edge
      drag.edge = setInterval(() => { if (drag) edgeScroll(drag.x, drag.y); }, 30);
      document.body.classList.add('cl-dragging');
      if (navigator.vibrate) navigator.vibrate(15);
      follow(start.x, start.y);
    }
    addEventListener('pointermove', move, { passive: false });
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function follow(x, y) {
    const { ghost, gap, dx, dy } = drag;
    ghost.style.transform = `translate(${x - dx}px, ${y - dy}px) rotate(2deg)`;
    // which list / which card is under the pointer?
    ghost.style.display = 'none';
    const under = document.elementFromPoint(x, y);
    ghost.style.display = '';
    const listBox = under && (under.closest('.lcards') || (under.closest('.clist') && under.closest('.clist').querySelector('.lcards')));
    if (listBox) {
      const cards = [...listBox.querySelectorAll('.ccard:not(.dragging)')];
      const before = cards.find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
      if (before) listBox.insertBefore(gap, before); else listBox.append(gap);
    }
    drag.x = x; drag.y = y;
  }
  function edgeScroll(x, y) {
    const board = $('#board'), br = board.getBoundingClientRect();
    const before = board.scrollLeft;
    if (x > br.right - 50) board.scrollLeft += 12; else if (x < br.left + 50) board.scrollLeft -= 12;
    if (board.scrollLeft !== before) follow(x, y);           // the lists moved under the card: update the gap
  }
  function drop() {
    const { card, tile, ghost, gap } = drag;
    clearInterval(drag.edge);
    const listBox = gap.parentElement;
    const next = gap.nextElementSibling && gap.nextElementSibling.classList.contains('ccard') ? gap.nextElementSibling : null;
    const target = listBox ? listBox.dataset.list : card.list;
    ghost.remove(); gap.remove(); tile.classList.remove('dragging');
    document.body.classList.remove('cl-dragging');
    drag = null; dragJustEnded = true; setTimeout(() => { dragJustEnded = false; }, 50);
    const beforeId = next ? next.dataset.card : null;
    if (target !== card.list || beforeId !== card.id) { CL.moveCard(card.id, target, beforeId === card.id ? null : beforeId); changed(); }
    drawBoard();
  }

  /* --------------------------------- start --------------------------------- */
  function draw() { drawBoards(); drawBoard(); }
  CL.onSynced = () => { draw(); const d = $('#cardDlg'); if (d.open && !d.contains(document.activeElement)) { /* keep the window as it is while typing */ } };
  $('#cardClose').addEventListener('click', () => { clearTimeout(editTimer); $('#cardDlg').close(); });
  $('#cardDlg').addEventListener('close', () => { clearTimeout(editTimer); draw(); });
  $('#cardDlg').addEventListener('click', e => { if (e.target === $('#cardDlg')) $('#cardDlg').close(); });
  $('#syncSlot').append(HUB.sync.badge('checklist', CL.syncNow));
  // while a card is being dragged on a touch screen, the finger must not scroll the page
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  addEventListener('online', () => CL.syncNow());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) CL.syncNow(); });
  draw();
  CL.syncNow();
})();
