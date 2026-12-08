/*
 * ============================================================================
 *  cp-app.js – 💞 Couple space (the start of the Couple extensions)
 * ============================================================================
 *  Three states:
 *    1. not connected – two doors:
 *         • "I'm the owner": type the helper address + the owner key (OWNER_KEY secret) once.
 *           A button makes a strong random key to put in Cloudflare (32 random bytes).
 *         • "I have an invite": the partner opened the invite link (#join=<helper address>),
 *           types the 6-letter code and a name → gets a device token (no GitHub needed).
 *    2. connected – hero with both names, who is online and ✈️ days until you meet,
 *       💗 Thinking of you (send a heart, a hug, a good-night … with a short note – your partner
 *       sees floating hearts), the rivalry scoreboard and tiles to all Couple extensions.
 *    3. owner tools – Invite partner (code + link to send), Remove partner, Disconnect.
 *  All data lives in the Couple helper (tools/couple-helper) → backed up to the owner's GitHub.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('couple');
  const root = $('#cox'), dlg = $('#dlg');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const field = (label, input) => { const l = el('label', 'cp-field'); l.append(el('span', '', label), input); return l; };
  const GAME = { connect4: '🔴 Connect Four', knowme: '❓ Know me', battleship: '🚢 Battleship', wordduel: '🟩 Word duel', draw: '🎨 Draw & guess', trivia: '⚡ Speed trivia', reaction: '🎯 Reaction duel' };
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  const joinUrl = () => { const m = /#join=([A-Za-z0-9_-]+)/.exec(location.hash); if (!m) return ''; try { return atob(m[1].replace(/-/g, '+').replace(/_/g, '/')); } catch { return ''; } };

  function draw() {
    root.textContent = '';
    if (!COUPLE.ready()) return doors();
    const s = COUPLE.state;
    if (!s) { root.append(el('p', 'cp-empty', 'Connecting…')); return; }
    const me = COUPLE.me, you = COUPLE.partner();
    const hero = el('section', 'cp-hero');
    hero.append(el('h2', '', s.names.guest ? `${s.names.owner} 💞 ${s.names.guest}` : 'Your Couple space'),
      el('p', '', s.names.guest ? 'Memories, date nights and friendly rivalry – across any distance.' : 'Invite your partner to start.'));
    const on = el('span'); hero.append(el('div', 'cp-row'), on); COUPLE.status(on);
    if (s.visit) { const d = Math.ceil((Date.parse(s.visit.date + 'T00:00') - Date.now()) / 86400000); hero.append(el('p', 'cp-visit-chip', d > 0 ? `✈️ ${d} day${d === 1 ? '' : 's'} until ${s.visit.place || 'you meet'}` : d === 0 ? '✈️ Today you meet! 💞' : '✈️ Set your next visit')); }
    root.append(hero);

    // 💗 thinking of you
    const hp = el('section', 'panel'); hp.append(el('h3', '', `💗 Thinking of ${COUPLE.name(you)}`));
    const note = el('input'); note.maxLength = 120; note.placeholder = 'A short note (optional)'; note.className = 'cp-note';
    const hugs = el('div', 'cp-hugs');
    [['❤️', 'Love'], ['🤗', 'Hug'], ['😘', 'Kiss'], ['🌙', 'Good night'], ['☀️', 'Good morning'], ['🌸', 'Thinking of you'], ['🫶', 'Proud of you'], ['☕', 'Coffee together?']].forEach(([k, t]) => {
      const b = el('button', 'cp-hug', k); b.type = 'button'; b.title = t; b.setAttribute('aria-label', `Send ${t}`);
      b.onclick = async () => { try { await COUPLE.hug(k, note.value.trim() || t); note.value = ''; COUPLE.burst(k); HUB.toast(`${k} sent to ${COUPLE.name(you)}`); } catch (e) { HUB.toast(e.message); } };
      hugs.append(b);
    });
    hp.append(hugs, note);
    const last = (s.hugs || []).slice(0, 4);
    if (last.length) { const ul = el('p', 'muted small'); ul.textContent = last.map(h => `${h.kind} ${h.by === me ? 'you' : COUPLE.name(h.by)}${h.note ? ': ' + h.note : ''} · ${ago(h.at)}`).join('  ·  '); hp.append(ul); }
    root.append(hp);

    // scoreboard
    const sb = el('section', 'panel');
    sb.append(el('h3', '', '🏆 Rivalry scoreboard'));
    const sc = el('div', 'cp-score');
    const side = w => { const d = el('div'); d.append(el('div', 'n', String(s.scores[w] || 0)), el('div', 'muted', COUPLE.name(w) + (w === me ? ' (you)' : ''))); return d; };
    sc.append(side(me), el('div', 'vs', 'VS'), side(you));
    sb.append(sc);
    const bt = Object.entries(s.scores.byType || {});
    if (bt.length) { const ul = el('p', 'muted small'); ul.textContent = bt.map(([k, v]) => `${GAME[k] || k}: ${v[me]}–${v[you]}${v.draw ? ` (${v.draw} draws)` : ''}`).join(' · '); sb.append(ul); }
    root.append(sb);

    // doors to the other extensions, with a small "what's waiting" line
    const turns = s.games.filter(g => g.status === 'active' && (g.turn === me || g.turn === 'both' && !(g.data.done && g.data.done[me]) || (g.type === 'battleship' && g.data.placed && !g.data.placed[me]))).length;
    const wk = s.dates[s.week], dateTxt = !wk || wk.pick === null ? 'Pick this week’s challenge' : wk.done[me] ? (wk.done[you] ? '✓ Both done this week' : `Waiting for ${COUPLE.name(you)}`) : 'This week’s challenge is waiting';
    const g = el('div', 'cp-grid');
    [['memoryjar', '🫙', 'Memory jar', `${s.memories.length} ${s.memories.length === 1 ? 'memory' : 'memories'}`], ['datenight', '💌', 'Date night', dateTxt],
     ['couplegames', '🎲', 'Couple games', turns ? `${turns} game${turns > 1 ? 's' : ''} waiting for you` : 'Start a game'], ['coupleduel', '⚡', 'Live duel', s.live && s.live.status === 'lobby' && !s.live.ready[me] ? `${COUPLE.name(you)} challenged you!` : 'Play live together']]
      .concat([['dailyq', '❔', 'Daily question', (() => { const d = s.daily && s.daily[s.today]; return d && d.a[me] ? (d.a[you] ? '✓ Both answered today' : `Waiting for ${COUPLE.name(you)}`) : 'Today’s question is waiting'; })()],
        ['visit', '✈️', 'Visit countdown', s.visit ? `${Math.max(0, Math.ceil((Date.parse(s.visit.date + 'T00:00') - Date.now()) / 86400000))} days to go` : 'When do you meet next?'],
        ['watchlist', '🍿', 'Watch-list', `${(s.watch || []).filter(w => !w.watched).length} to watch together`]])
      .forEach(([id, icon, name, sub]) => { const a = el('a', 'cp-tile'); a.href = `../${id}/`; a.append(el('span', 'big', icon), el('b', '', name), el('small', '', sub)); g.append(a); });
    root.append(g);

    // owner tools / my device
    const tools = el('section', 'panel'); tools.append(el('h3', '', me === 'owner' ? '🔑 Owner tools' : '⚙️ This device'));
    const row = el('div', 'cp-row');
    if (me === 'owner') row.append(btn('💌 Invite partner', 'primary', invite), btn('Remove partner', 'danger', revoke));
    if (me === 'guest') row.append(btn('🚪 Leave and delete my data', 'danger', forget));
    row.append(btn('✎ My name', '', rename), btn('Disconnect this device', '', () => { if (confirm('Disconnect this device from the Couple space? (Nothing is deleted.)')) { COUPLE.leave(); draw(); } }));
    tools.append(row, el('p', 'muted small', me === 'owner' ? 'Everything is backed up to your private GitHub repo (folder couple/) by the helper. Your partner never sees your GitHub token.' : 'You joined with an invite code. Your data is kept by your partner’s Couple helper.'));
    root.append(tools);
  }

  function doors() {
    const hero = el('section', 'cp-hero'); hero.append(el('h2', '', '💞 Couple space'), el('p', '', 'Play, remember and plan date nights together – even far apart. Your partner only needs this site and a code.'));
    root.append(hero);
    const url = joinUrl();
    // partner door
    const p = el('section', 'panel'); p.append(el('h3', '', '💌 I have an invite'));
    const code = el('input'); code.maxLength = 8; code.placeholder = 'ABC123'; code.autocomplete = 'one-time-code'; code.style.textTransform = 'uppercase'; code.style.letterSpacing = '.2em';
    const name = el('input'); name.maxLength = 30; name.placeholder = 'Your name';
    const link = el('input'); link.placeholder = 'Paste the invite link';
    p.append(field('Code from your partner', code), field('Your name', name));
    if (!url) p.append(field('Invite link (if you typed the address yourself)', link));
    p.append(btn('Join ▶', 'primary', async () => {
      let u = url; if (!u) { const m = /#join=([A-Za-z0-9_-]+)/.exec(link.value); try { u = m ? atob(m[1].replace(/-/g, '+').replace(/_/g, '/')) : ''; } catch { u = ''; } }
      try { await COUPLE.join(u, code.value, name.value); history.replaceState(null, '', location.pathname); HUB.toast('💞 You are in!'); start(); } catch (e) { HUB.toast(e.message); }
    }));
    root.append(p);
    // owner door
    if (!url) {
      const o = el('section', 'panel'); o.append(el('h3', '', '🔑 I’m the owner'));
      o.append(el('p', 'muted small', 'Set up the Couple helper once (step by step in the private docs: couple-helper.md), then connect your devices here.'));
      const hu = el('input'); hu.placeholder = 'https://cardex-couple.yourname.workers.dev'; hu.inputMode = 'url';
      const key = el('input'); key.type = 'password'; key.placeholder = 'OWNER_KEY'; key.autocomplete = 'off';
      const myName = el('input'); myName.maxLength = 30; myName.placeholder = 'Your name (your partner sees it)';
      o.append(field('Helper address', hu), field('Owner key', key), field('Your name', myName));
      const r = el('div', 'cp-row');
      r.append(btn('Connect', 'primary', async () => { try { await COUPLE.setup(hu.value, key.value.trim()); if (myName.value.trim()) await COUPLE.act({ type: 'rename', name: myName.value.trim() }); HUB.toast('Connected ✓'); start(); } catch (e) { HUB.toast(e.message); } }),
        btn('🎲 Make a new owner key', '', () => {
          const b = new Uint8Array(32); crypto.getRandomValues(b); const k = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
          key.value = k; key.type = 'text';
          HUB.toast('Copy it into Cloudflare as the secret OWNER_KEY, then press Connect');
        }));
      o.append(r);
      root.append(o);
    }
  }

  async function invite() {
    try {
      const { code, expires } = await COUPLE.invite(), link = COUPLE.inviteLink();
      dlg.textContent = '';
      dlg.append(el('h2', '', '💌 Invite your partner'), el('p', 'muted', 'Send them the link and the code (best in two different messages). The code works once and expires ' + new Date(expires).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + '.'), el('div', 'cp-code', code));
      const l = el('input'); l.readOnly = true; l.value = link; l.style.width = '100%';
      dlg.append(field('Invite link', l));
      const r = el('div', 'cp-row');
      r.append(btn('Copy link + code', 'primary', async () => { try { await navigator.clipboard.writeText(`Join my Cardex Couple space 💞\n${link}\nCode: ${code}`); HUB.toast('Copied'); } catch { l.select(); } }));
      if (navigator.share) r.append(btn('Share…', '', () => navigator.share({ title: 'Cardex Couple space', text: `Join my Couple space 💞 Code: ${code}`, url: link }).catch(() => {})));
      r.append(btn('Close', '', () => dlg.close()));
      dlg.append(r); dlg.showModal();
    } catch (e) { HUB.toast(e.message); }
  }
  async function revoke() {
    if (!confirm('Remove your partner’s devices and cancel open invite codes?')) return;
    const purge = confirm('Also DELETE everything your partner added (their memories and photos, answers, hugs, watch-list items, games and scores)?\n\nOK = delete their data · Cancel = keep it');
    try { await COUPLE.revoke(purge); HUB.toast(purge ? 'Partner removed and their data deleted' : 'Partner removed – send a new invite to let them back in'); } catch (e) { HUB.toast(e.message); }
  }
  /** 🚪 the partner leaves: the helper deletes everything they added (also their photos in the backup) */
  async function forget() {
    const t = prompt('This deletes everything YOU added to the Couple space – memories and photos, daily answers, hugs, watch-list items, games and scores – and disconnects all your devices. It cannot be undone.\n\nType DELETE to continue.');
    if (t === null) return;
    if (t.trim().toUpperCase() !== 'DELETE') { HUB.toast('Nothing deleted'); return; }
    try { await COUPLE.forget(); HUB.toast('🚪 You left – your data was deleted'); draw(); } catch (e) { HUB.toast(e.message); }
  }
  async function rename() {
    const n = prompt('Your name', COUPLE.name(COUPLE.me)); if (!n) return;
    try { await COUPLE.act({ type: 'rename', name: n }); } catch (e) { HUB.toast(e.message); }
  }
  function start() { draw(); COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); const r = el('div', 'cp-row'); r.append(btn('Try again', 'primary', start), btn('Disconnect', '', () => { COUPLE.leave(); draw(); })); root.append(r); }); }
  start();
})();
