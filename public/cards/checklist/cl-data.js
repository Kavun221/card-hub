/*
 * ============================================================================
 *  cl-data.js – Checklists card: the data (boards → lists → cards → checklist items)
 * ============================================================================
 *  Works like a Trello board:
 *    BOARD  e.g. "Certifications 2026"           { id, type:'board', title, color, pos }
 *    LIST   a column on a board, e.g. "To do"    { id, type:'list',  board, title, pos }
 *    CARD   a task in a list                     { id, type:'card',  list, title, desc, due,
 *                                                  labels:[colour…], items:[{ id, text, done }], pos }
 *  Every record also has  updated  (time of the last change) and  deleted  (true = removed).
 *
 *  Why one flat list of records? Sync merges record by record: the newest change of each
 *  board/list/card wins. So ticking items on your phone and renaming a list on the PC at the
 *  same time both survive. A removed record stays as a small "tombstone" (deleted: true) so
 *  the other device removes it too.
 *
 *  Order: "pos" is a number. Moving a card between two others gives it the number halfway
 *  between them (CL.posBetween), so only the moved card changes – no conflicts.
 *
 *  Saved on this device in localStorage "hub:clData" (small; works offline).
 *
 *  Functions (window.CL)
 *    CL.all()                      every record incl. tombstones (for sync)
 *    CL.get(id) / CL.put(rec) / CL.remove(id)     read / save (sets updated) / delete
 *    CL.boards() · CL.lists(boardId) · CL.cards(listId)   live records, sorted by pos
 *    CL.newBoard(title) · CL.newList(boardId, title) · CL.newCard(listId, title)
 *    CL.moveCard(id, listId, beforeId?)   drag & drop
 *    CL.moveList(id, beforeId?)
 *    CL.progress(card)            { done, total } of its checklist
 *    CL.replaceAll(records)       after a sync
 *    CL.LABELS                    the label colours
 * ============================================================================
 */
window.CL = window.CL || {};
(function (CL) {
  'use strict';
  const KEY = 'clData';
  CL.LABELS = [
    { id: 'green', name: 'Green', color: '#2fa36b' }, { id: 'yellow', name: 'Yellow', color: '#e2b203' },
    { id: 'orange', name: 'Orange', color: '#e8833a' }, { id: 'red', name: 'Red', color: '#e5484d' },
    { id: 'purple', name: 'Purple', color: '#8f6cf0' }, { id: 'blue', name: 'Blue', color: '#3d8bfd' }
  ];
  CL.BOARD_COLORS = ['#6d5cf0', '#2f8ab8', '#2fa36b', '#d9822b', '#c74b8c', '#58607a'];

  let data = HUB.store.get(KEY, null);
  const save = () => { HUB.store.set(KEY, data); if (CL.onChange) CL.onChange(); };
  // random id: 12 random bytes as letters/numbers (unique across devices)
  CL.newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join('');

  CL.all = () => data;
  CL.get = id => data.find(r => r.id === id && !r.deleted) || null;
  CL.put = rec => {
    rec.updated = Date.now();
    const i = data.findIndex(r => r.id === rec.id);
    if (i >= 0) data[i] = rec; else data.push(rec);
    save();
    return rec;
  };
  /** Delete a record (and everything inside it): leaves tombstones for the sync. */
  CL.remove = id => {
    const now = Date.now();
    const kill = rid => {
      const r = data.find(x => x.id === rid);
      if (!r || r.deleted) return;
      Object.keys(r).forEach(k => { if (!['id', 'type'].includes(k)) delete r[k]; });
      r.deleted = true; r.updated = now;
    };
    const rec = data.find(r => r.id === id);
    if (rec && rec.type === 'board') CL.lists(id).forEach(l => { CL.cards(l.id).forEach(c => kill(c.id)); kill(l.id); });
    if (rec && rec.type === 'list') CL.cards(id).forEach(c => kill(c.id));
    kill(id);
    save();
  };
  CL.replaceAll = records => { data = records; HUB.store.set(KEY, data); };

  const live = (type, key, val) => data.filter(r => !r.deleted && r.type === type && (key ? r[key] === val : true)).sort((a, b) => a.pos - b.pos);
  CL.boards = () => live('board');
  CL.lists = boardId => live('list', 'board', boardId);
  CL.cards = listId => live('card', 'list', listId);

  /** A number between two positions (a = before, b = after; either may be missing). */
  CL.posBetween = (a, b) => (a == null && b == null ? 1024 : a == null ? b - 1024 : b == null ? a + 1024 : (a + b) / 2);
  const lastPos = arr => (arr.length ? arr[arr.length - 1].pos : null);

  CL.newBoard = title => CL.put({ id: CL.newId(), type: 'board', title: title || 'New board', color: CL.BOARD_COLORS[CL.boards().length % CL.BOARD_COLORS.length], pos: CL.posBetween(lastPos(CL.boards()), null) });
  CL.newList = (boardId, title) => CL.put({ id: CL.newId(), type: 'list', board: boardId, title: title || 'New list', pos: CL.posBetween(lastPos(CL.lists(boardId)), null) });
  CL.newCard = (listId, title) => CL.put({ id: CL.newId(), type: 'card', list: listId, title: title || 'New card', desc: '', due: '', labels: [], items: [], pos: CL.posBetween(lastPos(CL.cards(listId)), null) });

  /** Put a card in a list, before the card "beforeId" (or at the end). */
  CL.moveCard = (id, listId, beforeId) => {
    const card = CL.get(id); if (!card) return;
    const others = CL.cards(listId).filter(c => c.id !== id);
    const i = beforeId ? others.findIndex(c => c.id === beforeId) : -1;
    card.list = listId;
    card.pos = i < 0 ? CL.posBetween(lastPos(others), null) : CL.posBetween(i > 0 ? others[i - 1].pos : null, others[i].pos);
    CL.put(card);
  };
  CL.moveList = (id, beforeId) => {
    const list = CL.get(id); if (!list) return;
    const others = CL.lists(list.board).filter(l => l.id !== id);
    const i = beforeId ? others.findIndex(l => l.id === beforeId) : -1;
    list.pos = i < 0 ? CL.posBetween(lastPos(others), null) : CL.posBetween(i > 0 ? others[i - 1].pos : null, others[i].pos);
    CL.put(list);
  };

  CL.progress = card => ({ done: (card.items || []).filter(i => i.done).length, total: (card.items || []).length });

  // first visit: a small example board, so the idea is clear at once.
  // With GitHub Sync on, a NEW device waits for the first sync instead (your boards may already
  // be in the repo) – cl-sync.js then calls CL.createExample() only if there are none.
  let waiting = false;
  CL.waitingForFirstSync = () => waiting;
  CL.firstSyncDone = () => { if (!waiting) return; waiting = false; if (!CL.boards().length) CL.createExample(); };
  CL.createExample = () => {
    const b = CL.newBoard('My first board');
    const todo = CL.newList(b.id, 'To do'); CL.newList(b.id, 'Doing'); CL.newList(b.id, 'Done');
    const c = CL.newCard(todo.id, 'Try the checklist');
    c.labels = ['green'];
    c.items = ['Open this card', 'Tick an item', 'Drag the card to “Doing”'].map(text => ({ id: CL.newId(), text, done: false }));
    c.items[0].done = true;
    CL.put(c);
  };
  if (!data) {
    data = [];
    if (HUB.sync.isOn()) waiting = true; else CL.createExample();
  }
})(window.CL);
