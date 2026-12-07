/*
 * ============================================================================
 *  sync-card.js – the GitHub Sync card (setup screen).
 * ============================================================================
 *  Functions
 *    drawStatus()   shows whether this device is connected and when each card last synced
 *    connect()      checks the token and repository (HUB.sync.test) and saves them on this device
 *    forget()       removes the token from this device (your data on GitHub stays)
 *    storage()      📦 how much is synced: files in the repo (git tree, sizes), the repo size with its
 *                   history, this device's storage, GitHub's limits – and ways to free space:
 *                     ✂ trim logs older than 12 months (activity log, focus history → tombstones that sync)
 *                     🧹 compact history: one new commit with today's files and no parents, then the
 *                        branch is moved to it (force). Old versions disappear; GitHub frees the space later.
 *    linkOut()      📲 makes a connection code (cardex-link:… = owner, repo, token) to paste on your other
 *                   device, so you don't have to type the token there. Treat it like the token itself.
 *    linkIn()       reads such a code, tests it and connects this device
 *  The actual syncing is done by each card when you open it (Quiz Trainer, Study Timer).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('sync');
  const NAMES = { 'quiz-trainer': 'Quiz Trainer', timer: 'Study Timer', library: 'Library', checklist: 'Checklists', games: 'Mind Games', focus: 'Focus', flashcards: 'Flashcards', exams: 'Exam Planner', notes: 'Notes', habits: 'Habits', links: 'Link vault', mock: 'Mock exam', calendar: 'Calendar', glossary: 'Glossary', reading: 'Reading goals', reminders: 'Reminders', activity: 'XP activity', certs: 'Certifications', mistakes: 'Mistake notebook', skills: 'Skill map', lang: 'Languages', speed: 'Speed round', duels: 'Duels', speak: 'Speaking practice', fitness: 'Fitness', dates: 'Important dates', interview: 'Interview trainer', movies: 'Movies', sleep: 'Sleep & mood', budget: 'Budget', reflect: 'Weekly reflection', travel: 'Travel', gifts: 'Gift ideas', writepad: 'Writing pad', stories: 'Language stories', typing: 'Typing trainer', diary: 'Language diary', conceptmap: 'Concept map', projects: 'Projects', career: 'Jobs & CV', meals: 'Meals', meds: 'Medicine', breathe: 'Breathe', home: 'Home & documents', car: 'Vehicle log', chores: 'Chores', routines: 'Routines', capture: 'Inbox', cardideas: 'Card ideas' };

  function drawStatus() {
    const box = $('#statusBox'); box.textContent = '';
    const s = HUB.sync.settings();
    const on = HUB.sync.isOn();
    box.append(el('h2', '', on ? '✅ This device is connected' : '⛔ This device is not connected'));
    box.append(el('p', 'muted', on ? `Data repository: ${s.owner}/${s.repo} (private)` : 'Your data is only saved on this device until you connect it below.'));
    if (on) {
      const st = HUB.store.get('syncStatus', {}) || {};
      const list = el('div', 'stlist');
      Object.keys(NAMES).forEach(k => {
        const r = el('div', 'st');
        const v = st[k];
        r.append(el('span', '', NAMES[k]), el('span', 'muted', v ? `${v.state === 'ok' ? '✓ synced' : v.state === 'offline' ? 'offline' : v.state === 'error' ? '⚠ ' + v.text : v.state} · ${HUB.fmtDate(v.at)}` : 'open the card to sync'));
        list.append(r);
      });
      box.append(list);
      box.append(el('p', 'muted small', 'Cards sync by themselves when you open them, after every change, and when the connection comes back.'));
    }
    $('#owner').value = s.owner;
    $('#repo').value = s.repo || 'card-hub-data';
    $('#token').value = '';
    $('#token').placeholder = s.token ? 'saved on this device – paste a new one to replace it' : 'github_pat_…';
  }

  async function connect() {
    const msg = $('#msg');
    const cur = HUB.sync.settings();
    const s = { owner: $('#owner').value.trim(), repo: $('#repo').value.trim() || 'card-hub-data', token: $('#token').value.trim() || cur.token };
    msg.className = 'msg info'; msg.textContent = 'Checking…';
    $('#connect').disabled = true;
    try {
      await HUB.sync.test(s);
      HUB.sync.save(s);
      msg.className = 'msg ok';
      msg.textContent = '✓ Connected. The repository is private and the token can write to it. Open Quiz Trainer or Study Timer – they sync by themselves.';
      drawStatus(); storage(); linkOut();
    } catch (e) {
      msg.className = 'msg error';
      msg.textContent = '⚠ ' + e.message;
    }
    $('#connect').disabled = false;
  }

  function forget() {
    if (!confirm('Remove the token from this device? Your data on GitHub and on this device stays.')) return;
    HUB.sync.forget();
    storage(); linkOut();
    $('#msg').className = 'msg ok'; $('#msg').textContent = 'The token is removed from this device.';
    drawStatus();
  }

  /* ------------------------------ 📦 storage ------------------------------ */
  const MB = 1048576, LIMIT = 1024 * MB, HARD = 5120 * MB, FILE = 100 * MB;
  const fmt = n => n < 1024 ? `${n} B` : n < MB ? `${(n / 1024).toFixed(1)} KB` : n < 1024 * MB ? `${(n / MB).toFixed(1)} MB` : `${(n / 1024 / MB).toFixed(2)} GB`;
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  async function gh(path, opts = {}) {
    const s = HUB.sync.settings();
    const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}${path}`, Object.assign({}, opts, { cache: 'no-store',
      headers: Object.assign({ Authorization: `Bearer ${s.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {}) }));
    if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch { /* no body */ } throw new Error(`GitHub ${r.status}${m ? ': ' + m : ''}`); }
    return r.json();
  }
  const bar = (used, max, label) => { const w = el('div', 'sbar'); const f = el('span'); f.style.width = Math.min(100, used / max * 100).toFixed(1) + '%'; if (used / max > 0.8) f.classList.add('hot'); w.append(f); const l = el('p', 'small muted', label); return [w, l]; };

  function storage() {
    const box = $('#storageBox'); box.textContent = '';
    box.append(el('h2', '', '📦 Storage'));
    // this device (works without GitHub)
    let local = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); local += (k.length + (localStorage.getItem(k) || '').length) * 2; }
    const dev = el('div', 'skv'); box.append(dev);
    dev.append(el('p', '', `📱 This device: ${fmt(local)} of settings and synced records (browser limit about 5 MB)`), ...bar(local, 5 * MB, ''));
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { dev.append(el('p', 'small muted', `All Cardex storage on this device (offline files, books, quizzes): ${fmt(e.usage || 0)} of ${fmt(e.quota || 0)} the browser allows`)); }).catch(() => {});
    if (!HUB.sync.isOn()) { box.append(el('p', 'muted', 'Connect this device to see how much is stored on GitHub.')); return; }
    box.append(btn('📊 Check GitHub storage', 'primary', () => check(box)));
  }
  async function check(box) {
    const out = el('div', 'sout'); [...box.querySelectorAll('.sout')].forEach(x => x.remove()); box.append(out);
    out.append(el('p', 'muted', 'Reading your repository…'));
    try {
      const repo = await gh('');
      const tree = await gh(`/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`);
      const files = (tree.tree || []).filter(x => x.type === 'blob');
      const now = files.reduce((a, x) => a + (x.size || 0), 0), withHist = (repo.size || 0) * 1024;
      const big = files.slice().sort((a, b) => b.size - a.size).slice(0, 8);
      out.textContent = '';
      out.append(el('p', '', `☁ Your data now: ${fmt(now)} in ${files.length} files${tree.truncated ? ' (very many files – only part counted)' : ''}`));
      out.append(el('p', '', `🗂 Repository with all its history: ${fmt(withHist)} of ${fmt(LIMIT)} recommended`), ...bar(withHist, LIMIT, `GitHub's limits: keep a repository under 1 GB (5 GB at most), and every file under 100 MB (it warns from 50 MB). Biggest file now: ${big[0] ? fmt(big[0].size) : '–'}.`));
      if (withHist > now * 3 && withHist > 5 * MB) out.append(el('p', 'small', `💡 Most of the space is old versions: every sync saves a new version of a file, and Git keeps them all. 🧹 Compact history below removes them.`));
      const ul = el('div', 'stlist'); big.forEach(x => { const r = el('div', 'st'); r.append(el('span', '', x.path), el('span', 'muted', fmt(x.size) + (x.size > 50 * MB ? ' ⚠ big' : ''))); ul.append(r); });
      out.append(el('h3', 'sh3', 'Biggest files'), ul);
      // free up space
      out.append(el('h3', 'sh3', 'Free up space'));
      const trim = el('div', 'free');
      trim.append(el('p', '', '✂ Trim old logs: activity and focus history older than 12 months (your notes, cards, quizzes and other data stay).'), btn('✂ Trim logs older than 12 months', '', trimLogs));
      const comp = el('div', 'free');
      comp.append(el('p', '', `🧹 Compact history: keep only today's version of every file and drop all old versions. Frees the history part (${fmt(Math.max(0, withHist - now))}). GitHub shows the smaller size after a while (it cleans up in the background). The change log of old versions – also of the docs – is gone afterwards.`), btn('🧹 Compact history', 'danger', () => compact(repo.default_branch)));
      out.append(trim, comp);
    } catch (e) { out.textContent = ''; out.append(el('p', 'msg error', '⚠ ' + e.message)); }
  }
  function trimLogs() {
    const cut = Date.now() - 365 * 86400000, cutDay = new Date(cut).toISOString().slice(0, 10);
    let n = 0;
    [['activity', 'activity/log.json', r => r.day && r.day < cutDay], ['focus', 'focus/history.json', r => (r.start || r.at || 0) && (r.start || r.at) < cut]].forEach(([name, file, old]) => {
      const st = HUB.records(name, file);
      st.all().filter(old).forEach(r => { st.remove(r.id); n++; });
    });
    HUB.toast(n ? `✂ ${n} old log entries removed – they disappear from GitHub with the next sync` : 'Nothing older than 12 months');
  }
  async function compact(branch) {
    if (!confirm('Compact the history of your data repository?\n\nOnly today\'s version of every file is kept. All older versions (also of the docs) are removed for good. Your current data is not touched.\n\nClose Cardex on your other devices first, so nothing syncs while this runs.')) return;
    const out = $('#storageBox .sout'); const msg = el('p', 'msg info', 'Compacting…'); out.append(msg);
    try {
      const ref = await gh(`/git/ref/heads/${encodeURIComponent(branch)}`);
      const head = await gh(`/git/commits/${ref.object.sha}`);
      const fresh = await gh('/git/commits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `Cardex: compacted history (${new Date().toISOString().slice(0, 10)})`, tree: head.tree.sha, parents: [] }) });
      // last check: nobody synced in the meantime
      const again = await gh(`/git/ref/heads/${encodeURIComponent(branch)}`);
      if (again.object.sha !== ref.object.sha) throw new Error('Something synced while compacting – nothing was changed, try again');
      await gh(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sha: fresh.sha, force: true }) });
      msg.className = 'msg ok'; msg.textContent = '✓ Done – one fresh version of every file. GitHub frees the old space within a day or so.';
    } catch (e) { msg.className = 'msg error'; msg.textContent = '⚠ ' + e.message + (/403|protected/i.test(e.message) ? ' (is the branch protected, or does the token miss Contents: write?)' : ''); }
  }

  /* -------------------------- 📲 connect another device -------------------------- */
  const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  function linkOut() {
    const box = $('#linkBox'); box.textContent = '';
    box.append(el('h2', '', '📲 Connect another device'));
    if (!HUB.sync.isOn()) { box.append(el('p', 'muted', 'Connect this device first. Then you can make a code here and paste it on your phone or PC instead of typing the token.')); return; }
    box.append(el('p', 'muted small', 'The token is never synced (it is the key to your data). Instead, make a code here and paste it on the other device under “Got a connection code?”. The code contains the token – send it only to yourself (AirDrop, your own notes) and delete it afterwards. The iPhone home-screen app has its own storage, so it needs the code too.'));
    const out = el('div');
    box.append(btn('Make a connection code', '', () => {
      const s = HUB.sync.settings(), code = 'cardex-link:' + b64u(JSON.stringify({ v: 1, o: s.owner, r: s.repo, t: s.token }));
      out.textContent = '';
      const i = el('input', 'codeout'); i.readOnly = true; i.value = code; i.setAttribute('aria-label', 'Connection code');
      out.append(i, btn('Copy', 'primary', async () => { try { await navigator.clipboard.writeText(code); HUB.toast('Copied – paste it on the other device'); } catch { i.select(); } }));
      setTimeout(() => { if (i.isConnected) { out.textContent = ''; out.append(el('p', 'small muted', 'Code hidden again – make a new one when you need it.')); } }, 120000);
    }), out);
  }
  async function linkIn() {
    const raw = $('#linkCode').value.trim(), msg = $('#msg');
    try {
      if (!raw.startsWith('cardex-link:')) throw new Error('That is not a Cardex connection code');
      const x = JSON.parse(unb64u(raw.slice(12)));
      const s = { owner: String(x.o || ''), repo: String(x.r || 'card-hub-data'), token: String(x.t || '') };
      if (!s.owner || !/^(github_pat_|ghp_)/.test(s.token)) throw new Error('The code is incomplete');
      msg.className = 'msg info'; msg.textContent = 'Checking…';
      await HUB.sync.test(s); HUB.sync.save(s);
      $('#linkCode').value = '';
      msg.className = 'msg ok'; msg.textContent = '✓ Connected with the code. Your cards sync by themselves when you open them.';
      drawStatus(); storage(); linkOut();
    } catch (e) { msg.className = 'msg error'; msg.textContent = '⚠ ' + e.message; }
  }

  $('#linkUse').addEventListener('click', linkIn);
  $('#connect').addEventListener('click', connect);
  $('#forget').addEventListener('click', forget);
  drawStatus();
  storage();
  linkOut();
})();
