/*
 * ============================================================================
 *  rm-app.js – Reminders card (load last)
 * ============================================================================
 *  Panels
 *    status      is this device getting reminders? [Turn on] / [Turn off] / [Send test]
 *    your list   your own reminders (daily / weekly / once) with an on/off switch each,
 *                plus ready-made ideas (study time, Daily puzzle, weekly report)
 *    automatic   🗂️ flashcards due · 🎓 exam countdown (7, 3, 1 days before)
 *    setup       the helper address + key, and "Make keys" for the Cloudflare setup
 *
 *  Without the helper (or before it is set up) reminders still work WHILE THIS CARD IS OPEN:
 *  localCheck() looks every 30 seconds and shows the notification itself.
 *  whenText(r) – "Every day at 19:00", "Mon, Wed at 18:00", "Fri 12 Dec at 09:00"
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('reminders');
  const root = $('#rm');
  const WD = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(2024, 0, 7 + i).toLocaleDateString([], { weekday: 'short' }));   // Sun … Sat
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) b.title = title; return b; };
  const isIOS = /iPhone|iPad/.test(navigator.userAgent);
  const IDEAS = [
    { title: '📚 Time to study', body: 'Start a Focus session or the Study Timer.', kind: 'daily', time: '19:00', url: './cards/focus/' },
    { title: '🧩 Daily puzzle', body: 'A new puzzle is waiting in Mind Games.', kind: 'daily', time: '12:00', url: './cards/games/' },
    { title: '📊 Your week', body: 'See your weekly report.', kind: 'weekly', days: [0], time: '18:00', url: './cards/weekly/' },
    { title: '📖 Read a little', body: 'Even 10 pages count for your reading goal.', kind: 'daily', time: '21:30', url: './cards/library/' }
  ];

  function whenText(r) {
    if (r.kind === 'weekly') return `${(r.days || []).length === 7 ? 'Every day' : (r.days || []).map(d => WD[d]).join(', ') || 'No days'} at ${r.time}`;
    if (r.kind === 'once') return `${r.date ? new Date(r.date + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '?'} at ${r.time}`;
    return `Every day at ${r.time}`;
  }

  async function draw() {
    root.textContent = '';
    const dev = RM.device(), ready = RM.ready();
    let subOk = false;
    try { subOk = RM.supported() && !!(await (await navigator.serviceWorker.ready).pushManager.getSubscription()); } catch { /* no service worker here */ }

    // ---- status ----
    const st = el('div', 'panel rm-status ' + (dev.on && subOk ? 'on' : 'off'));
    if (dev.on && subOk) {
      st.append(el('h2', '', '✅ This device gets reminders – also when Card Hub is closed'));
      const last = HUB.store.get('rmLastPush', 0);
      st.append(el('p', 'muted small', last ? `List sent to your helper ${HUB.fmtDate(last)}.` : ''));
      const r = el('div', 'row'); r.append(btn('Send a test', 'primary', act(async () => { await RM.test(); HUB.toast('Test sent – it arrives in a few seconds'); })), btn('Turn off on this device', '', act(async () => { await RM.disable(); HUB.toast('Reminders turned off here'); })));
      st.append(r);
    } else {
      st.append(el('h2', '', ready ? '🔕 Reminders are off on this device' : '🔕 Reminders only while this card is open'));
      st.append(el('p', 'muted small', ready ? 'Turn them on to get notifications even when Card Hub is closed.' : 'For reminders when Card Hub is closed, set up your free reminder helper first (Setup, below). Until then, reminders appear while this card is open.'));
      if (isIOS && !HUB.isApp()) st.append(el('p', 'warn small', '📱 On iPhone: open Card Hub from the Home Screen icon (Share › Add to Home Screen) – Safari tabs can’t get notifications.'));
      if (ready) st.append(btn('🔔 Turn on on this device', 'primary big', act(async () => { await RM.enable(); HUB.toast('Reminders are on 🎉'); })));
      else if ('Notification' in window && Notification.permission !== 'granted') st.append(btn('Allow notifications (for this card)', '', act(async () => { await Notification.requestPermission(); })));
    }
    root.append(st);

    // ---- your reminders ----
    const p = el('div', 'panel'); const h = el('div', 'row'); h.append(el('h2', 'grow', 'Your reminders'), btn('+ Reminder', 'primary sm', () => edit(null))); p.append(h);
    const list = RM.store.all().filter(r => r.id !== 'auto').sort((a, b) => a.time.localeCompare(b.time));
    if (!list.length) p.append(el('p', 'muted', 'No reminders yet. Add one, or pick an idea below.'));
    list.forEach(r => {
      const row = el('div', 'rrow' + (r.on === false ? ' off' : ''));
      const sw = el('input'); sw.type = 'checkbox'; sw.checked = r.on !== false; sw.className = 'sw'; sw.setAttribute('aria-label', 'On / off: ' + r.title);
      sw.onchange = () => { r.on = sw.checked; RM.store.put(r); };
      const t = el('div', 'grow'); t.append(el('div', 'rt', r.title), el('div', 'small muted', whenText(r) + (r.body ? ' · ' + r.body : '')));
      row.append(sw, t, btn('✎', 'sm', () => edit(r), 'Edit')); p.append(row);
    });
    const ideas = IDEAS.filter(i => !list.some(r => r.title === i.title));
    if (ideas.length) {
      const c = el('div', 'chips ideas'); c.append(el('span', 'small muted', 'Ideas: '));
      ideas.forEach(i => { const b = el('button', 'chip', '+ ' + i.title); b.type = 'button'; b.onclick = () => RM.store.put(Object.assign({ on: true, days: [] }, i)); c.append(b); });
      p.append(c);
    }
    root.append(p);

    // ---- automatic ----
    const a = RM.auto();
    const ap = el('div', 'panel'); ap.append(el('h2', '', 'Automatic reminders'));
    const autoRow = (key, label, hint) => {
      const row = el('div', 'rrow');
      const sw = el('input'); sw.type = 'checkbox'; sw.className = 'sw'; sw.checked = a[key].on; sw.setAttribute('aria-label', label);
      const tm = el('input'); tm.type = 'time'; tm.value = a[key].time; tm.setAttribute('aria-label', 'Time');
      const save = () => { a[key] = { on: sw.checked, time: tm.value || a[key].time }; RM.store.put(a); };
      sw.onchange = save; tm.onchange = save;
      const t = el('div', 'grow'); t.append(el('div', 'rt', label), el('div', 'small muted', hint));
      row.append(sw, t, tm); ap.append(row);
    };
    autoRow('flash', '🗂️ Flashcards due', 'Once a day at this time – only when cards are waiting.');
    autoRow('exam', '🎓 Exam countdown & renewals', '7, 3 and 1 day before each exam; 60, 30 and 7 days before a certification expires.');
    root.append(ap);

    // ---- setup ----
    const hp = RM.helper();
    const sp = el('details', 'panel setup'); if (!ready) sp.open = true;
    sp.append(el('summary', '', '⚙ Setup: your reminder helper (Cloudflare, free)'));
    sp.append(el('p', 'muted small', 'Reminders when the app is closed need a tiny server that sends them at the right time. You run your own on Cloudflare’s free plan – the step-by-step guide is in your private docs (reminder-helper.md). Short version: make keys here → paste them into Cloudflare → paste the helper address and key here.'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); sp.append(w); return i; };
    const url = f('Helper address', el('input')); url.type = 'url'; url.placeholder = 'https://card-hub-reminders.<you>.workers.dev'; url.value = hp.url;
    const key = f('Helper key', el('input')); key.type = 'password'; key.autocomplete = 'off'; key.placeholder = hp.key ? 'saved on this device – paste a new one to replace it' : 'the HELPER_KEY you saved in Cloudflare';
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      const u = url.value.trim();
      if (u && !/^https:\/\/[a-z0-9.-]+\.workers\.dev\/?$/i.test(u)) { HUB.toast('The address must be your https://….workers.dev helper'); return; }
      RM.setHelper({ url: u, key: key.value.trim() || hp.key }); HUB.toast('Saved on this device'); draw();
    }), btn('🔑 Make keys', '', makeKeys));
    sp.append(r);
    sp.append(el('p', 'muted small', 'The helper key is saved only on this device (like your GitHub token) – type it once on each device. It is never synced and never put in a backup.'));
    root.append(sp);
  }

  /** run an async action with a toast for errors, then redraw */
  const act = fn => async e => { const b = e.target; b.disabled = true; try { await fn(); } catch (err) { HUB.toast(err.message || String(err)); } b.disabled = false; draw(); };

  async function makeKeys() {
    const k = await RM.makeKeys();
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '🔑 Keys for your reminder helper'));
    d.append(el('p', 'muted small', 'In Cloudflare, add these three as SECRETS of the worker (Settings › Variables and Secrets › Add › Secret). The private key is shown only now and is not saved anywhere – copy it straight into Cloudflare.'));
    [['HELPER_KEY', k.helperKey], ['VAPID_PUBLIC_KEY', k.publicKey], ['VAPID_PRIVATE_KEY', k.privateKey]].forEach(([n, v]) => {
      const w = el('div', 'keyrow'); const i = el('input'); i.readOnly = true; i.value = v; i.className = 'grow mono';
      w.append(el('b', 'kn', n), i, btn('Copy', 'sm', async () => { try { await navigator.clipboard.writeText(v); HUB.toast(n + ' copied'); } catch { i.select(); } }));
      d.append(w);
    });
    const r = el('div', 'row');
    r.append(btn('Use this helper key here too', 'primary', () => { RM.setHelper({ url: RM.helper().url, key: k.helperKey }); d.close(); HUB.toast('Helper key saved on this device'); draw(); }), btn('Close', '', () => d.close()));
    d.append(r); d.showModal();
  }

  function edit(r0) {
    const d = $('#dlg'); d.textContent = '';
    const x = r0 ? Object.assign({}, r0) : { title: '', body: '', kind: 'daily', time: '19:00', days: [1, 2, 3, 4, 5], date: HUB.data.dayKey(), url: './', on: true };
    d.append(el('h2', '', r0 ? 'Edit reminder' : 'New reminder'));
    const f = (label, i) => { const w = el('label', 'fld'); w.append(el('span', '', label), i); d.append(w); return i; };
    const title = f('Title', el('input')); title.value = x.title; title.maxLength = 80; title.placeholder = 'e.g. 📚 Time to study';
    const body = f('Message (optional)', el('input')); body.value = x.body || ''; body.maxLength = 200;
    const kind = f('Repeat', el('select')); [['daily', 'Every day'], ['weekly', 'On some weekdays'], ['once', 'Once']].forEach(([v, t]) => kind.append(new Option(t, v))); kind.value = x.kind;
    const time = f('Time', el('input')); time.type = 'time'; time.value = x.time;
    const days = el('div', 'chips wdays'); WD.forEach((n, i) => { const b = el('button', 'chip' + ((x.days || []).includes(i) ? ' on' : ''), n); b.type = 'button'; b.onclick = () => b.classList.toggle('on'); b.dataset.d = i; days.append(b); }); d.append(days);
    const date = f('Date', el('input')); date.type = 'date'; date.value = x.date || HUB.data.dayKey();
    const open = f('Open when tapped', el('select'));
    [['./', 'Card Hub'], ['./cards/focus/', 'Focus'], ['./cards/flashcards/', 'Flashcards'], ['./cards/today/', 'Today'], ['./cards/mock-exam/', 'Mock exam'], ['./cards/games/', 'Mind Games'], ['./cards/library/', 'Library'], ['./cards/checklist/', 'Checklists'], ['./cards/weekly/', 'Weekly report']].forEach(([v, t]) => open.append(new Option(t, v)));
    open.value = x.url || './';
    const vis = () => { days.hidden = kind.value !== 'weekly'; date.parentNode.hidden = kind.value !== 'once'; };
    kind.onchange = vis; vis();
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!title.value.trim() || !time.value) { HUB.toast('Title and time please'); return; }
      const ds = [...days.querySelectorAll('.chip.on')].map(b => Number(b.dataset.d));
      if (kind.value === 'weekly' && !ds.length) { HUB.toast('Pick at least one day'); return; }
      Object.assign(x, { title: title.value.trim(), body: body.value.trim(), kind: kind.value, time: time.value, days: ds, date: date.value, url: open.value });
      d.close(); RM.store.put(x);
    }), btn('Cancel', '', () => d.close()));
    if (r0) r.append(btn('🗑 Delete', 'danger', () => { if (confirm('Delete this reminder?')) { d.close(); RM.store.remove(r0.id); } }));
    d.append(r); d.showModal(); title.focus();
  }

  /* ---- while this card is open: show due reminders ourselves (for devices without the helper) ---- */
  function localCheck() {
    const dev = RM.device();
    if (dev.on || !('Notification' in window) || Notification.permission !== 'granted') return;
    const now = new Date(), day = HUB.data.dayKey(), mins = now.getHours() * 60 + now.getMinutes();
    const fired = HUB.store.get('rmLocalFired', {}) || {};
    RM.list().forEach(r => {
      const [hh, mm] = r.time.split(':').map(Number), at = hh * 60 + mm;
      if (mins < at || mins - at > 30 || fired[r.id] === day) return;
      if (r.kind === 'weekly' && !r.days.includes(now.getDay())) return;
      if (r.kind === 'once' && r.date !== day) return;
      if (r.kind === 'flash' && !(RM.flashDueAt() && RM.flashDueAt() <= Date.now())) return;
      fired[r.id] = day;
      navigator.serviceWorker.ready.then(reg => reg.showNotification(r.title, { body: r.body, tag: 'rm-' + r.id, data: { url: r.url }, icon: '../../assets/icons/icon-192.png' }))
        .catch(() => { try { new Notification(r.title, { body: r.body }); } catch { HUB.toast(r.title); } });
    });
    HUB.store.set('rmLocalFired', fired);
  }

  $('#syncSlot').append(RM.store.badge());
  RM.store.onChange(() => { if (!$('#dlg').open) draw(); });
  draw();
  RM.store.syncNow();
  setInterval(localCheck, 30000); localCheck();
  window.RMAPP = { whenText, localCheck };
})();
