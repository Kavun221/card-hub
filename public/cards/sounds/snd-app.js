/*
 * snd-app.js – Sounds card (load last)
 *   Ambient: tap a sound to play it (one at a time), volume slider, optional sleep timer.
 *   Effects: turn game sounds and phone vibration on/off, and try them.
 *   Focus can play an ambient sound automatically during focus time (Focus → ⚙ Settings).
 *   🎵 Music for your mood: picks a mood from today's Sleep & mood check-in (or the one you tap) and
 *   opens matching playlists on Spotify or YouTube Music (a search link – no account is connected
 *   and nothing is sent; the music app opens in a new tab).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('sounds');
  const root = $('#sd');
  let vol = HUB.store.get('ambientVol', 0.5), stopAt = 0, t = null;
  const btn = (t2, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t2); b.type = 'button'; b.onclick = fn; return b; };

  function draw() {
    root.textContent = '';
    const p = el('div', 'panel'); p.append(el('h2', '', '🎧 Ambient sounds'), el('p', 'muted small', 'Made live in your browser – no downloads, works offline. Keep this card open while it plays.'));
    const grid = el('div', 'amb');
    Object.entries(SND.ambient.KINDS).forEach(([k, name]) => {
      const b = el('button', 'tile' + (SND.ambient.kind() === k ? ' on' : ''), name); b.type = 'button';
      b.onclick = () => { if (SND.ambient.kind() === k) SND.ambient.stop(); else SND.ambient.start(k, vol); draw(); };
      grid.append(b);
    });
    p.append(grid);
    const v = el('input'); v.type = 'range'; v.min = 0; v.max = 1; v.step = 0.05; v.value = vol; v.setAttribute('aria-label', 'Volume');
    v.oninput = () => { vol = Number(v.value); HUB.store.set('ambientVol', vol); SND.ambient.volume(vol); };
    const vr = el('label', 'fld'); vr.append(el('span', '', 'Volume'), v); p.append(vr);
    const tr = el('div', 'row'); tr.append(el('span', 'small muted', 'Stop after:'));
    [0, 25, 45, 60].forEach(m => tr.append(btn(m ? m + ' min' : 'never', 'sm' + ((m === 0 && !stopAt) || (stopAt && Math.round((stopAt - Date.now()) / 60000) === m) ? ' primary' : ''), () => { stopAt = m ? Date.now() + m * 60000 : 0; draw(); })));
    if (stopAt) tr.append(el('span', 'small muted', `stops at ${new Date(stopAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`));
    p.append(tr); root.append(p);
    const s = SND.settings();
    const e = el('div', 'panel'); e.append(el('h2', '', '🔊 Effects & vibration'));
    const tg = (label, key) => { const l = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.checked = s[key]; c.onchange = () => SND.set({ [key]: c.checked }); l.append(c, el('span', '', label)); e.append(l); };
    tg('Sound effects in games (Boss, Speed round, Daily challenge …)', 'sfx'); tg('Vibrate on phones (where supported – not on iPhone)', 'haptics');
    const fv = el('input'); fv.type = 'range'; fv.min = 0; fv.max = 1; fv.step = 0.05; fv.value = s.volume; fv.oninput = () => SND.set({ volume: Number(fv.value) }); fv.setAttribute('aria-label', 'Effects volume');
    const fl = el('label', 'fld'); fl.append(el('span', '', 'Effects volume'), fv); e.append(fl);
    const tr2 = el('div', 'row'); ['right', 'wrong', 'win', 'level', 'flip'].forEach(n => tr2.append(btn('▶ ' + n, 'sm', () => SND.play(n)))); e.append(tr2);
    root.append(e);
    root.append(moodMusic());
  }

  const MOODS = { focus: ['🎯', 'Focus', 'lofi focus study'], calm: ['🌊', 'Calm', 'calm piano relax'], energy: ['⚡', 'Energy', 'upbeat workout motivation'], happy: ['😄', 'Happy', 'feel good happy hits'], sleep: ['🌙', 'Sleep', 'sleep ambient'], nordic: ['🇳🇴', 'Norsk', 'norske hits'], tamil: ['🇱🇰', 'Tamil', 'tamil hits'] };
  let pick = null;
  function moodMusic() {
    const today = (HUB.store.get('rec:sleep', []) || []).find(r => !r.deleted && r.id === HUB.data.dayKey());
    const auto = today ? (today.energy <= 2 ? 'energy' : today.mood <= 2 ? 'happy' : (today.tags || []).some(t => /stress/.test(t)) ? 'calm' : 'focus') : 'focus';
    const m = pick || auto, [ic, name, q] = MOODS[m];
    const p = el('div', 'panel'); p.append(el('h2', '', '🎵 Music for your mood'));
    p.append(el('p', 'small muted', today && !pick ? `From today’s check-in (mood ${today.mood}/5, energy ${today.energy}/5) – try “${name}”.` : 'Pick a mood – the playlist opens in your music app.'));
    const ch = el('div', 'chips'); Object.entries(MOODS).forEach(([k, [i, n]]) => { const c = el('button', 'chip' + (k === m ? ' on' : ''), `${i} ${n}`); c.type = 'button'; c.onclick = () => { pick = k; draw(); }; ch.append(c); }); p.append(ch);
    const r = el('div', 'row');
    [['🟢 Spotify', 'https://open.spotify.com/search/' + encodeURIComponent(q) + '/playlists'], ['🔴 YouTube Music', 'https://music.youtube.com/search?q=' + encodeURIComponent(q + ' playlist')]].forEach(([t2, u]) => { const a = el('a', 'btn', `${t2} · ${ic} ${name}`); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; r.append(a); });
    p.append(r); return p;
  }
  t = setInterval(() => { if (stopAt && Date.now() >= stopAt) { stopAt = 0; SND.ambient.stop(); HUB.toast('Ambient sound stopped'); draw(); } }, 5000);
  draw();
})();
