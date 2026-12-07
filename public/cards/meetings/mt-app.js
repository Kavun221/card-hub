/*
 * ============================================================================
 *  mt-app.js – 📝 Meeting notes
 * ============================================================================
 *  One record per meeting (synced, meetings/notes.json):
 *    { id, title, date 'YYYY-MM-DD', time, people, type, agenda: [{ text, done }], notes,
 *      decisions: [text], actions: [{ id, text, who, due, done, sent }] }
 *  Screens
 *    list    search, upcoming / past, "open actions" count; ＋ New from a template
 *            (1:1 · Stand-up · Project status · Retrospective · Workshop · Blank)
 *    meeting agenda you tick off, free notes, decisions, action items (who + due date)
 *  Buttons
 *    📥 Actions → Inbox   sends open action items to Quick capture's inbox (capture/inbox.json)
 *    📅 To calendar       adds the meeting to the Calendar (calendar/events.json)
 *    📋 Copy summary      the meeting as plain text, ready for an e-mail or Teams
 *  The "quiet" flag stops a redraw while you type (otherwise the cursor would jump).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('meetings');
  const store = HUB.records('meetings', 'meetings/notes.json');
  const root = $('#mtx');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const today = () => HUB.data ? HUB.data.dayKey() : new Date().toISOString().slice(0, 10);
  const TPL = {
    one: ['👥 1:1', ['How are things?', 'Wins since last time', 'Blockers', 'Goals & growth', 'Next steps']],
    standup: ['☀️ Stand-up', ['Yesterday', 'Today', 'Blockers']],
    status: ['📊 Project status', ['Progress since last update', 'Risks & issues', 'Decisions needed', 'Next milestones']],
    retro: ['🔁 Retrospective', ['What went well', 'What could be better', 'What we will try next']],
    workshop: ['🧩 Workshop', ['Goal of the session', 'Ideas', 'Prioritise', 'Owners & next steps']],
    blank: ['📝 Blank', []]
  };
  let openId = null, q = '', quiet = false;
  store.onChange(() => { if (!quiet) draw(); });
  const save = m => { quiet = true; store.put(m); quiet = false; };

  function draw() {
    root.textContent = '';
    const m = openId && store.get(openId);
    if (m) return meeting(m);
    openId = null;
    const all = store.all().filter(x => x.title !== undefined), open = all.reduce((n, x) => n + (x.actions || []).filter(a => !a.done).length, 0);
    const top = el('div', 'cp-row mt-top');
    const s = el('input'); s.type = 'search'; s.placeholder = 'Search meetings, notes, people…'; s.value = q; s.className = 'grow'; s.setAttribute('aria-label', 'Search meetings');
    s.oninput = () => { q = s.value.toLowerCase(); list(); };
    top.append(s); root.append(top);
    const tpl = el('div', 'mt-tpl'); tpl.append(el('span', 'muted small', 'New:'));
    Object.entries(TPL).forEach(([k, [n]]) => tpl.append(btn(n, 'sm', () => create(k))));
    root.append(tpl);
    if (open) root.append(el('p', 'mt-open', `✅ ${open} open action item${open === 1 ? '' : 's'} across your meetings`));
    const box = el('div', 'mt-list'); root.append(box);
    function list() {
      box.textContent = '';
      const hit = x => !q || JSON.stringify([x.title, x.people, x.notes, x.decisions, x.actions]).toLowerCase().includes(q);
      const t = today(), up = all.filter(x => x.date >= t && hit(x)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), past = all.filter(x => x.date < t && hit(x)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
      [['📅 Today & upcoming', up], ['🗂 Earlier', past]].forEach(([h, arr]) => {
        if (!arr.length) return;
        box.append(el('h3', 'mt-h', h));
        arr.forEach(x => {
          const r = el('button', 'mt-row'); r.type = 'button'; r.onclick = () => { openId = x.id; draw(); };
          const n = (x.actions || []).filter(a => !a.done).length;
          r.append(el('span', 'mt-date', new Date(x.date + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' }) + (x.time ? ' ' + x.time : '')), el('b', 'grow', x.title || 'Untitled'), el('span', 'muted small', x.people || ''), n ? el('span', 'mt-badge', `${n} open`) : el('span'));
          box.append(r);
        });
      });
      if (!box.children.length) box.append(el('p', 'cp-empty', all.length ? 'Nothing matches.' : 'No meetings yet – start one from a template above.'));
    }
    list();
  }

  function create(k) {
    const [name, agenda] = TPL[k];
    const m = { id: HUB.newId(), title: k === 'blank' ? 'Meeting' : name.slice(name.indexOf(' ') + 1), type: k, date: today(), time: '', people: '', agenda: agenda.map(text => ({ text, done: false })), notes: '', decisions: [], actions: [] };
    store.put(m); openId = m.id; draw();
  }

  function meeting(m) {
    const top = el('div', 'cp-row mt-top');
    top.append(btn('◀ Meetings', 'sm', () => { openId = null; draw(); }));
    const title = el('input', 'mt-title'); title.value = m.title; title.maxLength = 120; title.setAttribute('aria-label', 'Meeting title');
    title.oninput = () => { m.title = title.value; save(m); };
    top.append(title); root.append(top);
    const meta = el('div', 'mt-meta');
    const d = el('input'); d.type = 'date'; d.value = m.date; d.onchange = () => { m.date = d.value || today(); save(m); };
    const t = el('input'); t.type = 'time'; t.value = m.time || ''; t.onchange = () => { m.time = t.value; save(m); };
    const p = el('input'); p.placeholder = '👥 People'; p.value = m.people || ''; p.maxLength = 200; p.oninput = () => { m.people = p.value; save(m); };
    [d, t, p].forEach(x => x.setAttribute('aria-label', x === d ? 'Date' : x === t ? 'Time' : 'People'));
    meta.append(d, t, p); root.append(meta);
    const cols = el('div', 'mt-cols'); root.append(cols);

    // agenda
    const ag = el('section', 'panel'); ag.append(el('h3', '', '🧭 Agenda'));
    m.agenda.forEach((a, i) => {
      const r = el('label', 'mt-item' + (a.done ? ' done' : '')); const c = el('input'); c.type = 'checkbox'; c.checked = a.done; c.onchange = () => { a.done = c.checked; save(m); r.classList.toggle('done', a.done); };
      r.append(c, el('span', 'grow', a.text), btn('✕', 'sm', () => { m.agenda.splice(i, 1); save(m); draw(); }, 'Remove')); ag.append(r);
    });
    ag.append(adder('Add an agenda point…', v => { m.agenda.push({ text: v, done: false }); save(m); draw(); }));
    // notes
    const nt = el('section', 'panel'); nt.append(el('h3', '', '🗒 Notes'));
    const ta = el('textarea', 'mt-notes'); ta.rows = 9; ta.value = m.notes || ''; ta.placeholder = 'What was said…'; ta.oninput = () => { m.notes = ta.value; save(m); };
    nt.append(ta);
    // decisions
    const de = el('section', 'panel'); de.append(el('h3', '', '✅ Decisions'));
    m.decisions.forEach((x, i) => { const r = el('div', 'mt-item'); r.append(el('span', 'grow', '• ' + x), btn('✕', 'sm', () => { m.decisions.splice(i, 1); save(m); draw(); }, 'Remove')); de.append(r); });
    de.append(adder('Add a decision…', v => { m.decisions.push(v); save(m); draw(); }));
    // actions
    const ac = el('section', 'panel'); ac.append(el('h3', '', '🎯 Action items'));
    m.actions.forEach((a, i) => {
      const r = el('div', 'mt-item' + (a.done ? ' done' : '')); const c = el('input'); c.type = 'checkbox'; c.checked = a.done; c.setAttribute('aria-label', 'Done'); c.onchange = () => { a.done = c.checked; save(m); r.classList.toggle('done', a.done); };
      r.append(c, el('span', 'grow', a.text), el('span', 'muted small', [a.who && '👤 ' + a.who, a.due && '📅 ' + a.due, a.sent && '📥'].filter(Boolean).join(' · ')), btn('✕', 'sm', () => { m.actions.splice(i, 1); save(m); draw(); }, 'Remove'));
      ac.append(r);
    });
    const f = el('form', 'mt-actform');
    const at = el('input'); at.placeholder = 'Action…'; at.maxLength = 200; at.className = 'grow';
    const aw = el('input'); aw.placeholder = 'Who'; aw.maxLength = 40; aw.className = 'mt-who';
    const ad = el('input'); ad.type = 'date'; ad.setAttribute('aria-label', 'Due date');
    const ok = el('button', 'btn primary', '＋'); ok.type = 'submit'; ok.setAttribute('aria-label', 'Add action');
    f.append(at, aw, ad, ok);
    f.onsubmit = e => { e.preventDefault(); if (!at.value.trim()) return; m.actions.push({ id: HUB.newId(), text: at.value.trim(), who: aw.value.trim(), due: ad.value, done: false }); save(m); draw(); };
    ac.append(f);
    cols.append(ag, nt, de, ac);

    const row = el('div', 'cp-row mt-tools');
    row.append(btn('📥 Actions → Inbox', '', () => toInbox(m)), btn('📅 To calendar', '', () => toCalendar(m)), btn('📋 Copy summary', '', () => copy(m)), btn('🗑 Delete', 'danger', () => { if (confirm('Delete this meeting?')) { store.remove(m.id); openId = null; draw(); } }));
    root.append(row);
  }
  function adder(ph, fn) {
    const f = el('form', 'cp-row'); const i = el('input'); i.placeholder = ph; i.maxLength = 200; i.className = 'grow';
    const ok = el('button', 'btn sm', '＋'); ok.type = 'submit'; f.append(i, ok);
    f.onsubmit = e => { e.preventDefault(); if (i.value.trim()) fn(i.value.trim()); };
    return f;
  }
  function toInbox(m) {
    const open = m.actions.filter(a => !a.done && !a.sent);
    if (!open.length) return HUB.toast('No new open actions to send');
    const inbox = HUB.records('capture', 'capture/inbox.json');
    open.forEach(a => { inbox.put({ text: `🎯 ${a.text}${a.who ? ' (' + a.who + ')' : ''}${a.due ? ' – due ' + a.due : ''} · from “${m.title}”`, at: Date.now() }); a.sent = true; });
    save(m); draw(); HUB.toast(`📥 ${open.length} action${open.length === 1 ? '' : 's'} sent to the Quick capture inbox`);
  }
  function toCalendar(m) {
    HUB.records('calendar', 'calendar/events.json').put({ title: `📝 ${m.title}`, date: m.date, time: m.time || '', mins: 60, note: m.people ? 'With ' + m.people : '', repeat: '' });
    HUB.toast('📅 Added to the Calendar');
  }
  function summary(m) {
    const L = [`${m.title} – ${m.date}${m.time ? ' ' + m.time : ''}`];
    if (m.people) L.push(`People: ${m.people}`);
    if (m.agenda.length) L.push('', 'Agenda:', ...m.agenda.map(a => `${a.done ? '[x]' : '[ ]'} ${a.text}`));
    if (m.notes) L.push('', 'Notes:', m.notes);
    if (m.decisions.length) L.push('', 'Decisions:', ...m.decisions.map(x => `- ${x}`));
    if (m.actions.length) L.push('', 'Actions:', ...m.actions.map(a => `${a.done ? '[x]' : '[ ]'} ${a.text}${a.who ? ' – ' + a.who : ''}${a.due ? ' (due ' + a.due + ')' : ''}`));
    return L.join('\n');
  }
  async function copy(m) { try { await navigator.clipboard.writeText(summary(m)); HUB.toast('📋 Copied'); } catch { HUB.toast('Could not copy – select the text instead'); } }
  window.MT = { summary };
  draw();
})();
