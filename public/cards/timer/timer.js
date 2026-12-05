/*
 * ============================================================================
 *  timer.js – the Study Timer screen.
 * ============================================================================
 *  Parts of the screen
 *    drawTimer()       the big clock, category chips, note, Start / Stop button
 *    drawCategories()  add / rename / delete your study categories
 *    drawSummary()     key numbers (tiles), the summary dataset table, the two charts
 *    drawSessions()    every session in the period: edit, delete, add one by hand
 *    editSession(s)    the small form used for editing / adding a session
 *    exportCsv()       download the sessions + the summary as .csv (opens in Excel)
 *  The data and statistics live in timer-data.js (TM.*), the charts in timer-charts.js.
 *  Syncing: on opening, when the app comes back to the screen, when the connection
 *  comes back, and a few seconds after every change (TM.syncSoon).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('timer');
  TM.load();
  let range = HUB.store.get('timerRange', '7');
  let pickedCat = HUB.store.get('timerCat', TM.categories()[0].id);
  let tick = null;

  /* ---------------------------------- timer ---------------------------------- */
  function drawTimer() {
    const box = $('#timerBox'); box.textContent = '';
    const running = TM.isRunning();
    if (!TM.categories().some(c => c.id === pickedCat)) pickedCat = TM.categories()[0].id;
    const cat = running ? TM.data.running.cat : pickedCat;

    const clock = el('div', 'clock' + (running ? ' on' : ''), TM.clock(TM.elapsed()));
    clock.id = 'clock';
    clock.style.setProperty('--cat', TM.color(cat));
    const sub = el('div', 'clock-sub', running ? `${TM.cat(cat).name} · started ${new Date(TM.data.running.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Pick what you study, then press Start');

    const chips = el('div', 'chips');
    TM.categories().forEach(c => {
      const b = el('button', 'chip' + (c.id === cat ? ' on' : ''), c.name); b.type = 'button';
      b.style.setProperty('--cat', TM.color(c.id));
      b.setAttribute('aria-pressed', c.id === cat);
      b.onclick = () => { pickedCat = c.id; HUB.store.set('timerCat', c.id); if (running) TM.setRunningCat(c.id); else drawTimer(); };
      chips.append(b);
    });

    const note = el('input', 'note'); note.placeholder = 'Note (optional) – e.g. chapter 3, practice exam 2';
    note.maxLength = 200;
    note.value = running ? TM.data.running.note || '' : (HUB.store.get('timerNote', '') || '');
    note.onchange = () => { if (TM.isRunning()) TM.setRunningNote(note.value); else HUB.store.set('timerNote', note.value); };

    const go = el('button', 'go ' + (running ? 'stop' : 'start'), running ? '■ Stop' : '▶ Start'); go.type = 'button';
    go.onclick = () => {
      if (TM.isRunning()) {
        const s = TM.stop();
        HUB.store.set('timerNote', '');
        if (s) HUB.toast(`Saved: ${TM.cat(s.cat).name} – ${TM.fmt(s.secs)}`);
      } else {
        TM.start(pickedCat, note.value);
      }
    };
    box.append(clock, sub, chips, note, go);

    clearInterval(tick);
    if (running) tick = setInterval(() => {
      const c = $('#clock'); if (!c) return;
      c.textContent = TM.clock(TM.elapsed());
      document.title = `${TM.clock(TM.elapsed())} · Study Timer`;
    }, 1000);
    else document.title = 'Study Timer · ' + ((window.SITE_CONFIG || {}).siteName || 'Card Hub');
  }

  /* -------------------------------- categories ------------------------------- */
  function drawCategories() {
    const box = $('#catBox'); box.textContent = '';
    box.append(el('h2', '', 'Categories'));
    const list = el('div', 'catlist');
    TM.categories().forEach(c => {
      const r = el('div', 'cat');
      const dot = el('span', 'tip-dot'); dot.style.background = TM.color(c.id);
      const name = el('span', 'cat-name', c.name);
      const ren = el('button', 'mini', '✎'); ren.type = 'button'; ren.title = 'Rename'; ren.setAttribute('aria-label', 'Rename ' + c.name);
      ren.onclick = () => { const n = prompt('New name for “' + c.name + '”', c.name); if (n && n.trim()) TM.renameCategory(c.id, n); };
      const del = el('button', 'mini', '✕'); del.type = 'button'; del.title = 'Delete'; del.setAttribute('aria-label', 'Delete ' + c.name);
      del.onclick = () => {
        if (!confirm(`Delete the category “${c.name}”? Sessions already logged keep it in the history.`)) return;
        try { TM.deleteCategory(c.id); } catch (e) { HUB.toast(e.message); }
      };
      r.append(dot, name, ren, del);
      list.append(r);
    });
    const add = el('div', 'catadd');
    const inp = el('input'); inp.placeholder = 'New category, e.g. CIS-DF practice'; inp.maxLength = 60;
    const btn = el('button', 'btn', '+ Add'); btn.type = 'button';
    const doAdd = () => { try { const c = TM.addCategory(inp.value); pickedCat = c.id; HUB.store.set('timerCat', c.id); inp.value = ''; } catch (e) { HUB.toast(e.message); } };
    btn.onclick = doAdd; inp.onkeydown = e => { if (e.key === 'Enter') doAdd(); };
    add.append(inp, btn);
    box.append(list, add);
  }

  /* ---------------------------------- summary -------------------------------- */
  function drawSummary() {
    const st = TM.stats(range);
    document.querySelectorAll('.range button').forEach(b => b.classList.toggle('on', b.dataset.r === range));
    const tiles = $('#tiles'); tiles.textContent = '';
    [[TM.fmt(st.total), 'total study time'], [String(st.count), 'sessions'], [TM.fmt(st.dailyAvg), 'average per day'],
      [st.longest ? TM.fmt(st.longest.secs) : '–', 'longest session'], [st.best ? TM.fmt(st.best.secs) : '–', st.best ? 'best day · ' + new Date(st.best.key + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'best day'],
      [`${st.streak} day${st.streak === 1 ? '' : 's'}`, 'streak (days in a row)']].forEach(([v, k]) => {
      const t = el('div', 'tile'); t.append(el('div', 'v', v), el('div', 'k', k)); tiles.append(t);
    });

    TM.barChart($('#barChart'), st);
    const unitName = { day: 'day', week: 'week', month: 'month' }[st.unit];
    $('#barTitle').textContent = `Study time per ${unitName}`;
    // legend (always shown when there is more than one category)
    const lg = $('#legend'); lg.textContent = '';
    const used = TM.categories(true).filter(c => st.cats.some(x => x.cat === c.id));
    if (used.length > 1) used.forEach(c => { const s = el('span', 'lg'); const d = el('span', 'tip-dot'); d.style.background = TM.color(c.id); s.append(d, document.createTextNode(c.name)); lg.append(s); });
    TM.catChart($('#catChart'), st);

    // the summary dataset (table view of the same numbers)
    const t = $('#dataset'); t.textContent = '';
    const head = el('tr');
    ['Category', 'Sessions', 'Total time', 'Average', 'Longest', 'Share', 'Last studied'].forEach(h => head.append(el('th', '', h)));
    const thead = el('thead'); thead.append(head);
    const tb = el('tbody');
    st.cats.forEach(c => {
      const r = el('tr');
      const n = el('td'); const d = el('span', 'tip-dot'); d.style.background = TM.color(c.cat); n.append(d, document.createTextNode(TM.cat(c.cat).name + (TM.cat(c.cat).deleted ? ' (deleted)' : '')));
      r.append(n, el('td', 'num', String(c.count)), el('td', 'num', TM.fmt(c.secs)), el('td', 'num', TM.fmt(c.avg)), el('td', 'num', TM.fmt(c.longest)),
        el('td', 'num', Math.round(c.share * 100) + '%'), el('td', '', HUB.fmtDate(c.last)));
      tb.append(r);
    });
    if (st.cats.length) {
      const r = el('tr', 'total');
      r.append(el('td', '', 'All'), el('td', 'num', String(st.count)), el('td', 'num', TM.fmt(st.total)), el('td', 'num', st.count ? TM.fmt(Math.round(st.total / st.count)) : '–'),
        el('td', 'num', st.longest ? TM.fmt(st.longest.secs) : '–'), el('td', 'num', '100%'), el('td', '', ''));
      tb.append(r);
    } else {
      const r = el('tr'); const td = el('td', 'muted', 'No sessions in this period.'); td.colSpan = 7; r.append(td); tb.append(r);
    }
    t.append(thead, tb);
    drawSessions(st);
  }

  /* --------------------------------- sessions -------------------------------- */
  function drawSessions(st) {
    const box = $('#sessions'); box.textContent = '';
    const list = st.list.slice().sort((a, b) => b.start - a.start);
    if (!list.length) box.append(el('p', 'muted', 'No sessions in this period.'));
    list.slice(0, 200).forEach(s => {
      const r = el('div', 'sess');
      const d = el('span', 'tip-dot'); d.style.background = TM.color(s.cat);
      const when = new Date(s.start);
      const info = el('div', 'sess-info');
      info.append(el('div', 'sess-top', `${TM.cat(s.cat).name} · ${TM.fmt(s.secs)}`),
        el('div', 'muted small', `${when.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} ${when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–${new Date(s.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${s.note ? ' · ' + s.note : ''}`));
      const ed = el('button', 'mini', '✎'); ed.type = 'button'; ed.title = 'Edit'; ed.onclick = () => editSession(s);
      const del = el('button', 'mini', '✕'); del.type = 'button'; del.title = 'Delete';
      del.onclick = () => { if (confirm('Delete this session?')) TM.deleteSession(s.id); };
      r.append(d, info, ed, del);
      box.append(r);
    });
    if (list.length > 200) box.append(el('p', 'muted small', `Showing the newest 200 of ${list.length}. Export CSV to see all.`));
  }

  function editSession(s) {
    const dlg = $('#editDlg');
    const isNew = !s;
    s = s || { cat: pickedCat, start: Date.now() - 3600000, secs: 3600, note: '' };
    $('#eTitle').textContent = isNew ? 'Add a session' : 'Edit session';
    const sel = $('#eCat'); sel.textContent = '';
    TM.categories(true).filter(c => !c.deleted || c.id === s.cat).forEach(c => sel.append(new Option(c.name, c.id)));
    sel.value = s.cat;
    const d = new Date(s.start);
    $('#eDate').value = TM.dayKey(s.start);
    $('#eTime').value = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    $('#eH').value = Math.floor(s.secs / 3600);
    $('#eM').value = Math.round((s.secs % 3600) / 60);
    $('#eNote').value = s.note || '';
    $('#eMsg').textContent = '';
    $('#eSave').onclick = () => {
      const [y, mo, da] = $('#eDate').value.split('-').map(Number), [hh, mm] = ($('#eTime').value || '00:00').split(':').map(Number);
      const start = new Date(y, mo - 1, da, hh, mm).getTime();
      const secs = (Number($('#eH').value) || 0) * 3600 + (Number($('#eM').value) || 0) * 60;
      try {
        if (start > Date.now()) throw new Error('the start time is in the future');
        TM.saveSession({ id: isNew ? undefined : s.id, cat: sel.value, start, secs, note: $('#eNote').value });
        dlg.close();
      } catch (e) { $('#eMsg').textContent = '⚠ ' + e.message; }
    };
    dlg.showModal();
  }

  function exportCsv() {
    const st = TM.stats(range);
    const q = v => '"' + String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const iso = t => { const d = new Date(t); return `${TM.dayKey(t)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const lines = ['Sessions', ['Date', 'Start', 'End', 'Category', 'Minutes', 'Note'].map(q).join(';')];
    st.list.slice().sort((a, b) => a.start - b.start).forEach(s => lines.push([TM.dayKey(s.start), iso(s.start).slice(11), iso(s.end).slice(11), TM.cat(s.cat).name, (s.secs / 60).toFixed(1).replace('.', ','), s.note].map(q).join(';')));
    lines.push('', 'Summary', ['Category', 'Sessions', 'Total minutes', 'Average minutes', 'Longest minutes', 'Share %'].map(q).join(';'));
    st.cats.forEach(c => lines.push([TM.cat(c.cat).name, c.count, (c.secs / 60).toFixed(1).replace('.', ','), (c.avg / 60).toFixed(1).replace('.', ','), (c.longest / 60).toFixed(1).replace('.', ','), Math.round(c.share * 100)].map(q).join(';')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `study-timer-${range === 'all' ? 'all' : range === 'today' ? 'today' : 'last-' + range + '-days'}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* ----------------------------------- start --------------------------------- */
  function drawAll() {
    // don't throw away what you are typing when a sync finishes in the background
    const typing = document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && !document.activeElement.closest('dialog');
    if (!typing) { drawTimer(); drawCategories(); }
    drawSummary();
  }
  TM.onChange = drawAll;

  document.querySelectorAll('.range button').forEach(b => b.addEventListener('click', () => { range = b.dataset.r; HUB.store.set('timerRange', range); drawSummary(); }));
  $('#addSess').addEventListener('click', () => editSession(null));
  $('#csv').addEventListener('click', exportCsv);
  $('#eCancel').addEventListener('click', () => $('#editDlg').close());
  $('#syncSlot').append(HUB.sync.badge('timer', TM.syncNow));
  window.addEventListener('online', TM.syncNow);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { TM.load(); drawAll(); TM.syncNow(); } });
  window.addEventListener('storage', e => { if (e.key === 'hub:timerData') { TM.load(); drawAll(); } });   // another tab changed it
  drawAll();
  TM.syncNow();
})();
