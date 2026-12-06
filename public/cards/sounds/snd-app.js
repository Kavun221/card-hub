/*
 * snd-app.js – Sounds card (load last)
 *   Ambient: tap a sound to play it (one at a time), volume slider, optional sleep timer.
 *   Effects: turn game sounds and phone vibration on/off, and try them.
 *   Focus can play an ambient sound automatically during focus time (Focus → ⚙ Settings).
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
  }
  t = setInterval(() => { if (stopAt && Date.now() >= stopAt) { stopAt = 0; SND.ambient.stop(); HUB.toast('Ambient sound stopped'); draw(); } }, 5000);
  draw();
})();
