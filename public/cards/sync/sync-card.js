/*
 * ============================================================================
 *  sync-card.js – the GitHub Sync card (setup screen).
 * ============================================================================
 *  Functions
 *    drawStatus()   shows whether this device is connected and when each card last synced
 *    connect()      checks the token and repository (HUB.sync.test) and saves them on this device
 *    forget()       removes the token from this device (your data on GitHub stays)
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
      drawStatus();
    } catch (e) {
      msg.className = 'msg error';
      msg.textContent = '⚠ ' + e.message;
    }
    $('#connect').disabled = false;
  }

  function forget() {
    if (!confirm('Remove the token from this device? Your data on GitHub and on this device stays.')) return;
    HUB.sync.forget();
    $('#msg').className = 'msg ok'; $('#msg').textContent = 'The token is removed from this device.';
    drawStatus();
  }

  $('#connect').addEventListener('click', connect);
  $('#forget').addEventListener('click', forget);
  drawStatus();
})();
