/*
 * ============================================================================
 *  fc-app.js – Focus card: Pomodoro timer with notifications
 * ============================================================================
 *  The cycle: 🍅 Focus 25 min → ☕ Short break 5 min → … after every 4th focus a
 *  🌴 Long break 15 min. All lengths can be changed under ⚙ Settings.
 *
 *  The clock works from the END TIME (state.endsAt), not by counting seconds – so it stays
 *  right if the phone sleeps, the tab is in the background or the page is reloaded.
 *  The state is saved in localStorage "hub:focusState" (this device).
 *
 *  When a phase ends → ring(): a system notification (if you allowed it), a sound, a
 *  vibration (phones that support it), a message on the page and a blinking tab title.
 *    - Notifications go through the service worker (registration.showNotification), which
 *      is the way that also works in the iPhone Home Screen app.
 *    - Browsers only let a page notify while it is open (also in the background). When the
 *      app is fully closed, no notification can appear – that would need a push server.
 *  A finished focus is logged: in the Focus history (synced: focus/history.json) and – if
 *  you choose a category – as a session in the Study Timer card (TM.saveSession).
 *
 *  Functions: start() pause() reset() skip() · finish() (phase is over) · ring(phase)
 *  draw() (ring + time) · drawStats() · settingsPanel() · askPermission()
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('focus');
  const history = HUB.records('focus', 'focus/history.json');
  const DEF = { focus: 25, short: 5, long: 15, every: 4, autoBreak: true, autoFocus: false, sound: true, vibrate: true, notify: true, cat: '', ambient: '' };
  const cfg = Object.assign({}, DEF, HUB.store.get('focusSettings', {}) || {});
  const saveCfg = () => HUB.store.set('focusSettings', cfg);
  const PH = { focus: { name: 'Focus', icon: '🍅', color: '#e5484d' }, short: { name: 'Short break', icon: '☕', color: '#2fa36b' }, long: { name: 'Long break', icon: '🌴', color: '#3d8bfd' } };
  let st = Object.assign({ phase: 'focus', running: false, endsAt: 0, left: cfg.focus * 60, round: 0, startedAt: 0, task: '' }, HUB.store.get('focusState', {}) || {});
  const saveSt = () => HUB.store.set('focusState', st);
  const len = ph => (ph === 'focus' ? cfg.focus : ph === 'short' ? cfg.short : cfg.long) * 60;
  const leftNow = () => (st.running ? Math.max(0, (st.endsAt - Date.now()) / 1000) : st.left);
  let tick = null, endTimer = null, blink = null;

  /* ------------------------------- controls ------------------------------- */
  function start() {
    unlockAudio();
    if (st.running) return;
    if (!st.startedAt) st.startedAt = Date.now();
    st.running = true; st.endsAt = Date.now() + st.left * 1000; saveSt(); schedule(); draw();
  }
  function pause() { if (!st.running) return; st.left = leftNow(); st.running = false; saveSt(); schedule(); draw(); }
  function reset() { st.running = false; st.left = len(st.phase); st.startedAt = 0; saveSt(); schedule(); draw(); }
  function skip() { next(false); }
  function setPhase(ph, autostart) {
    st.phase = ph; st.left = len(ph); st.running = false; st.startedAt = 0; saveSt();
    if (autostart) start(); else { schedule(); draw(); }
  }
  /** go to the next phase; done = the phase really finished (not skipped) */
  function next(done) {
    if (st.phase === 'focus') {
      if (done) logFocus();
      st.round = (st.round || 0) + 1;
      const longNow = st.round % cfg.every === 0;
      setPhase(longNow ? 'long' : 'short', done && cfg.autoBreak);
    } else setPhase('focus', done && cfg.autoFocus);
  }
  function finish() {
    if (!st.running) return;
    const ended = st.phase;
    st.running = false; st.left = 0; saveSt();
    ring(ended);
    next(true);
  }
  // one timer for the exact end time; the second tick only redraws
  function schedule() {
    clearTimeout(endTimer); clearInterval(tick);
    if (!st.running) return;
    endTimer = setTimeout(finish, Math.max(0, st.endsAt - Date.now()) + 50);
    tick = setInterval(() => { if (leftNow() <= 0) finish(); else draw(); }, 1000);
  }

  /* ------------------------------ logging ------------------------------ */
  function logFocus() {
    const secs = len('focus');
    const start = Date.now() - secs * 1000;
    history.put({ start, secs, task: st.task || '', cat: cfg.cat || '' });
    if (cfg.cat && window.TM) {                             // also a Study Timer session
      try { TM.load(); TM.saveSession({ cat: cfg.cat, start, secs, note: '🍅 Focus' + (st.task ? ' – ' + st.task : '') }); }
      catch (e) { console.warn('Study Timer log failed', e); }
    }
  }

  /* ---------------------------- the alarm ---------------------------- */
  let audio = null;
  function unlockAudio() {          // browsers only allow sound after a tap – the Start button unlocks it
    try { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch { audio = null; }
  }
  function beep() {
    if (!audio || !cfg.sound) return;
    const t0 = audio.currentTime;
    [0, 0.35, 0.7].forEach((d, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.3);
      o.connect(g).connect(audio.destination); o.start(t0 + d); o.stop(t0 + d + 0.32);
    });
  }
  async function notify(title, body) {
    if (!cfg.notify || !('Notification' in window) || Notification.permission !== 'granted') return false;
    const opts = { body, tag: 'card-hub-focus', renotify: true, icon: HUB.root() + 'assets/icons/icon-192.png', badge: HUB.root() + 'assets/icons/icon-192.png', vibrate: [200, 100, 200], data: { url: location.href } };
    try {
      const reg = navigator.serviceWorker && (await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 1500))]));
      if (reg && reg.showNotification) { await reg.showNotification(title, opts); return true; }
      new Notification(title, opts); return true;
    } catch { return false; }
  }
  function ring(ended) {
    const nextPh = ended === 'focus' ? ((st.round + 1) % cfg.every === 0 ? 'long' : 'short') : 'focus';
    const title = ended === 'focus' ? '🍅 Focus done – time for a break' : `${PH[ended].icon} Break over – back to focus`;
    const body = ended === 'focus' ? `Nice work${st.task ? ' on “' + st.task + '”' : ''}. ${PH[nextPh].name}: ${len(nextPh) / 60} min.` : `Next: ${cfg.focus} min focus.`;
    notify(title, body);
    beep();
    if (cfg.vibrate && navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]);
    // message on the page + blinking tab title until you come back
    const bar = $('#alarm'); bar.textContent = ''; bar.append(el('b', '', title), el('span', '', body));
    const ok = el('button', 'btn primary', 'OK'); ok.type = 'button'; ok.onclick = () => { bar.hidden = true; stopBlink(); }; bar.append(ok);
    bar.hidden = false;
    let on = false; clearInterval(blink);
    blink = setInterval(() => { document.title = (on = !on) ? '⏰ ' + title : 'Focus'; }, 1000);
    setTimeout(() => { if (!bar.hidden) { bar.hidden = true; } }, 60000);
  }
  function stopBlink() { clearInterval(blink); blink = null; draw(); }
  window.addEventListener('focus', () => { if (blink && $('#alarm').hidden) stopBlink(); });

  async function askPermission() {
    if (!('Notification' in window)) { HUB.toast('This browser has no notifications. On iPhone: add Card Hub to the Home Screen first (iOS 16.4+).'); return; }
    const r = await Notification.requestPermission();
    cfg.notify = r === 'granted'; saveCfg(); drawNotifyState();
    if (r === 'granted') notify('🔔 Notifications are on', 'You will be told when a focus or break ends.');
    else HUB.toast('Notifications were not allowed – you can change it in the browser’s site settings.');
  }
  function drawNotifyState() {
    const box = $('#notifyState'); box.textContent = '';
    const can = 'Notification' in window, perm = can ? Notification.permission : 'unsupported';
    if (perm === 'granted' && cfg.notify) box.append(el('span', 'ok', '🔔 Notifications on'), mk('Turn off', () => { cfg.notify = false; saveCfg(); drawNotifyState(); }));
    else if (perm === 'granted') box.append(el('span', '', '🔕 Notifications off'), mk('Turn on', () => { cfg.notify = true; saveCfg(); drawNotifyState(); }));
    else if (perm === 'denied') box.append(el('span', 'warn', '🔕 Blocked in the browser’s site settings'));
    else if (perm === 'unsupported') box.append(el('span', 'warn', '🔕 Not available here' + (/iPhone|iPad/.test(navigator.userAgent) ? ' – add Card Hub to the Home Screen (iOS 16.4+)' : '')));
    else box.append(mk('🔔 Turn on notifications', askPermission, 'primary'));
  }
  const mk = (t, fn, cls) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };

  /* ------------------------------- screen ------------------------------- */
  const R = 108, C = 2 * Math.PI * R;
  function draw() {
    const left = leftNow(), total = len(st.phase), ph = PH[st.phase];
    const m = Math.floor(Math.ceil(left) / 60), s = Math.ceil(left) % 60;
    const time = `${m}:${String(s).padStart(2, '0')}`;
    $('#time').textContent = time;
    $('#phase').textContent = `${ph.icon} ${ph.name}`;
    $('#arc').style.strokeDashoffset = String(C * (1 - (total ? (total - left) / total : 0)));
    $('#arc').style.stroke = ph.color;
    const done = (st.round || 0) % cfg.every;                 // focus rounds finished in this cycle
    $('#round').textContent = st.phase === 'focus' ? `Round ${done + 1} of ${cfg.every}` : `After round ${done || cfg.every} of ${cfg.every}`;
    ambient();
    $('#go').textContent = st.running ? '❚❚ Pause' : (st.left < total ? '▶ Resume' : '▶ Start');
    document.querySelectorAll('.ph-tab').forEach(b => b.classList.toggle('on', b.dataset.ph === st.phase));
    if (!blink) document.title = st.running ? `${time} · ${ph.name}` : 'Focus';
  }
  function drawStats() {
    const today = HUB.data.dayKey();
    const all = history.all().sort((a, b) => b.start - a.start);
    const todays = all.filter(h => HUB.data.dayKey(h.start) === today);
    const weekAgo = Date.now() - 7 * 86400000;
    const week = all.filter(h => h.start > weekAgo);
    let streak = 0; for (let d = 0; d < 400; d++) { const k = HUB.data.dayKey(Date.now() - d * 86400000); if (all.some(h => HUB.data.dayKey(h.start) === k)) streak++; else if (d > 0) break; }
    const box = $('#stats'); box.textContent = '';
    const tile = (v, l) => { const t = el('div', 'stat'); t.append(el('b', '', v), el('span', '', l)); return t; };
    box.append(tile(String(todays.length), '🍅 today'), tile(Math.round(todays.reduce((a, h) => a + h.secs, 0) / 60) + ' min', 'focused today'), tile(String(week.length), 'this week'), tile(streak + (streak === 1 ? ' day' : ' days'), 'streak'));
    const list = $('#today'); list.textContent = '';
    if (!todays.length) list.append(el('p', 'muted small', 'No focus sessions today yet.'));
    todays.forEach(h => list.append(el('div', 'hrow', `${new Date(h.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${Math.round(h.secs / 60)} min${h.task ? ' · ' + h.task : ''}`)));
  }
  /** plays the chosen ambient sound only while a focus phase is running (Sounds card engine) */
  function ambient() {
    if (!window.SND) return;
    const want = st.running && st.phase === 'focus' && cfg.ambient ? cfg.ambient : '';
    if (want && SND.ambient.kind() !== want) SND.ambient.start(want, HUB.store.get('ambientVol', 0.5));
    else if (!want && SND.ambient.kind()) SND.ambient.stop();
  }
  function settingsPanel() {
    const d = $('#settings'); d.textContent = '';
    d.append(el('h2', '', '⚙ Settings'));
    const num = (label, key, min, max) => { const l = el('label', 'fld'); const i = el('input'); i.type = 'number'; i.min = min; i.max = max; i.value = cfg[key]; i.onchange = () => { cfg[key] = HUB.clamp(Math.round(Number(i.value) || DEF[key]), min, max); i.value = cfg[key]; saveCfg(); if (!st.running && !st.startedAt) { st.left = len(st.phase); saveSt(); } draw(); }; l.append(el('span', '', label), i); return l; };
    const chk = (label, key) => { const l = el('label', 'tgl'); const i = el('input'); i.type = 'checkbox'; i.checked = !!cfg[key]; i.onchange = () => { cfg[key] = i.checked; saveCfg(); }; l.append(i, el('span', '', label)); return l; };
    const grid = el('div', 'fgrid'); grid.append(num('Focus (min)', 'focus', 1, 180), num('Short break (min)', 'short', 1, 60), num('Long break (min)', 'long', 1, 120), num('Long break after … focus', 'every', 2, 12)); d.append(grid);
    d.append(chk('Start breaks automatically', 'autoBreak'), chk('Start the next focus automatically', 'autoFocus'), chk('Sound', 'sound'), chk('Vibrate (phones)', 'vibrate'));
    // log to Study Timer
    const l = el('label', 'fld'); const sel = el('select'); sel.append(new Option('Don’t log', ''));
    if (window.TM) { TM.load(); TM.categories().forEach(c => sel.append(new Option(c.name, c.id))); }
    sel.value = cfg.cat; sel.onchange = () => { cfg.cat = sel.value; saveCfg(); };
    l.append(el('span', '', 'Log finished focus time in Study Timer as'), sel); d.append(l);
    // ambient sound while focusing (cards/sounds/snd-engine.js)
    if (window.SND) { const la = el('label', 'fld'); const sa = el('select'); sa.append(new Option('No sound', '')); Object.entries(SND.ambient.KINDS).forEach(([k, n]) => sa.append(new Option(n, k))); sa.value = cfg.ambient || ''; sa.onchange = () => { cfg.ambient = sa.value; saveCfg(); ambient(); }; la.append(el('span', '', '🎧 Ambient sound during focus'), sa); d.append(la); }
    d.append(mk('Close', () => d.close(), 'primary'));
    d.showModal();
  }

  /* -------------------------------- start -------------------------------- */
  $('#go').onclick = () => (st.running ? pause() : start());
  $('#reset').onclick = reset;
  $('#skip').onclick = skip;
  $('#gear').onclick = settingsPanel;
  document.querySelectorAll('.ph-tab').forEach(b => { b.onclick = () => { if (st.running && !confirm('Stop the running timer?')) return; setPhase(b.dataset.ph, false); }; });
  const task = $('#task'); task.value = st.task || ''; task.oninput = () => { st.task = task.value.slice(0, 120); saveSt(); };
  document.addEventListener('keydown', e => { if (e.target.closest('input, select, textarea, dialog')) return; if (e.code === 'Space') { e.preventDefault(); $('#go').click(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (st.running && leftNow() <= 0) finish(); else draw(); } });
  $('#syncSlot').append(history.badge());
  history.onChange(drawStats);
  $('#arc').style.strokeDasharray = String(C);
  // a phase that ended while the page was closed
  if (st.running && leftNow() <= 0) { st.running = false; saveSt(); HUB.toast(`${PH[st.phase].name} ended while Card Hub was closed`); next(true); }
  schedule(); draw(); drawStats(); drawNotifyState();
  history.syncNow();
})();
