/*
 * ============================================================================
 *  qc-core.js – Quick capture: add something to another card in two taps
 * ============================================================================
 *  QC.open(kind?)  opens the capture window (its own <dialog>, its own styles: capture.css)
 *     📝 Note   → Notes (notes/notes.json)       ✅ Task  → Checklists (first list of the board you pick)
 *     🔗 Link   → Link vault (links/links.json)  📘 Term  → Glossary (glossary/terms.json)
 *     📅 Event  → Calendar (calendar/events.json)
 *  QC.button()     adds the round ➕ button (used on the main page, bottom right)
 *  Everything is saved on this device at once and synced by the same rules as the cards.
 *  Needs: common.js, sync.js, records.js – and ../checklist/cl-data.js for tasks.
 * ============================================================================
 */
window.QC = window.QC || {};
(function (QC) {
  'use strict';
  const { el } = HUB;
  const KINDS = [['note', '📝', 'Note'], ['task', '✅', 'Task'], ['link', '🔗', 'Link'], ['term', '📘', 'Term'], ['event', '📅', 'Event']];
  const css = () => { if (document.getElementById('qcCss')) return; const l = document.createElement('link'); l.id = 'qcCss'; l.rel = 'stylesheet'; l.href = HUB.root() + 'cards/capture/capture.css'; document.head.append(l); };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  QC.form = (box, kind, onDone) => {
    box.textContent = '';
    const tabs = el('div', 'qc-tabs');
    KINDS.forEach(([k, i, n]) => { const b = el('button', 'qc-tab' + (k === kind ? ' on' : ''), `${i} ${n}`); b.type = 'button'; b.onclick = () => QC.form(box, k, onDone); tabs.append(b); });
    box.append(tabs);
    const f = (label, node) => { const w = el('label', 'qc-fld'); w.append(el('span', '', label), node); box.append(w); return node; };
    const inp = (ph, type) => { const i = el('input'); i.placeholder = ph || ''; if (type) i.type = type; return i; };
    let a, b, c;
    if (kind === 'note') { a = f('Title', inp('Title (optional)')); b = f('Note', el('textarea')); b.rows = 4; c = f('Tags', inp('#azure #idea')); }
    if (kind === 'task') {
      a = f('Task', inp('What needs doing?'));
      b = f('Board', el('select'));
      const boards = window.CL ? CL.boards() : [];
      boards.forEach(x => b.append(new Option(x.title, x.id)));
      if (!boards.length) box.append(el('p', 'qc-note', 'Open the Checklists card once on this device first – then tasks can be added here.'));
      c = f('Due date', inp('', 'date'));
    }
    if (kind === 'link') { a = f('Address', inp('https://…', 'url')); b = f('Title', inp('Title (optional)')); c = f('Tags', inp('#docs')); }
    if (kind === 'term') { a = f('Term', inp('e.g. Resource group')); b = f('Definition', el('textarea')); b.rows = 3; c = f('Tags', inp('#azure')); }
    if (kind === 'event') { a = f('Title', inp('e.g. Study group')); b = f('Date', inp('', 'date')); b.value = today(); c = f('Time', inp('', 'time')); }
    const tags = s => [...new Set(String(s || '').split(/[\s,]+/).map(t => t.replace(/^#/, '').toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, '')).filter(Boolean))].slice(0, 8);
    const save = el('button', 'qc-save', 'Save'); save.type = 'button';
    save.onclick = () => {
      const v = x => (x && x.value || '').trim();
      try {
        if (kind === 'note') { if (!v(b) && !v(a)) throw new Error('Write something first'); HUB.records('notes', 'notes/notes.json').put({ title: v(a) || v(b).split('\n')[0].slice(0, 80), body: v(b), tags: tags(v(c)), pinned: false }); }
        if (kind === 'task') { if (!v(a)) throw new Error('Write the task'); if (!window.CL || !v(b)) throw new Error('No board on this device yet'); const list = CL.lists(v(b))[0]; if (!list) throw new Error('This board has no list'); const card = CL.newCard(list.id, v(a).slice(0, 200)); if (v(c)) { card.due = v(c); CL.put(card); } }
        if (kind === 'link') { let u = v(a); if (u && !/^[a-z]+:\/\//i.test(u)) u = 'https://' + u; let ok = false; try { const p = new URL(u); ok = /^https?:$/.test(p.protocol) && p.hostname.includes('.'); } catch { ok = false; } if (!ok) throw new Error('Write a web address (https://…)'); HUB.records('links', 'links/links.json').put({ url: u, title: v(b), tags: tags(v(c)), note: '', pinned: false }); }
        if (kind === 'term') { if (!v(a) || !v(b)) throw new Error('Term and definition please'); HUB.records('glossary', 'glossary/terms.json').put({ term: v(a).slice(0, 120), def: v(b).slice(0, 2000), tags: tags(v(c)), source: '' }); }
        if (kind === 'event') { if (!v(a) || !v(b)) throw new Error('Title and date please'); HUB.records('calendar', 'calendar/events.json').put({ title: v(a).slice(0, 120), date: v(b), time: v(c), mins: 60, note: '', repeat: '' }); }
      } catch (e) { HUB.toast(e.message); return; }
      HUB.toast(`${KINDS.find(k => k[0] === kind)[1]} Saved`);
      if (onDone) onDone(kind);
    };
    box.append(save);
    setTimeout(() => a && a.focus(), 30);
  };

  QC.open = kind => {
    css();
    let d = document.getElementById('qcDlg');
    if (!d) { d = el('dialog', 'qc-dlg'); d.id = 'qcDlg'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
    d.textContent = '';
    const head = el('div', 'qc-head'); head.append(el('b', '', '➕ Quick capture'));
    const x = el('button', 'qc-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => d.close(); head.append(x);
    const box = el('div', 'qc-box'); d.append(head, box);
    QC.form(box, kind || HUB.store.get('qcLast', 'note'), k => { HUB.store.set('qcLast', k); d.close(); });
    d.showModal();
  };

  QC.button = () => {
    css();
    const b = el('button', 'qc-fab', '➕'); b.type = 'button'; b.title = 'Quick capture: note, task, link, term, event'; b.setAttribute('aria-label', b.title);
    b.onclick = () => QC.open();
    document.body.append(b);
  };
})(window.QC);
