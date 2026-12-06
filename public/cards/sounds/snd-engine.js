/*
 * ============================================================================
 *  snd-engine.js – sounds, ambient noise and phone vibration (no sound files)
 * ============================================================================
 *  Everything is generated live with the browser's Web Audio API, so nothing is downloaded.
 *
 *  Effects     SND.play('tap'|'flip'|'right'|'wrong'|'win'|'lose'|'level'|'hit')
 *              short tones; also vibrates the phone (SND.haptic) if that is on.
 *  Ambient     SND.ambient.start(kind, volume) · SND.ambient.stop() · SND.ambient.kind()
 *              kinds: rain · waves · cafe · white · pink · brown · wind
 *              built from noise + filters (rain = filtered noise + random drops,
 *              waves = noise whose volume rises and falls slowly, café = warm murmur + clinks)
 *  Settings    hub:sndSettings { sfx: true, haptics: true, volume: 0.6 }  (this device only)
 *              SND.settings() / SND.set({ … })
 *
 *  Browsers only allow sound after you tapped something – the first SND call after a tap
 *  unlocks it (SND.unlock()).
 * ============================================================================
 */
window.SND = window.SND || {};
(function (SND) {
  'use strict';
  let ctx = null;
  SND.settings = () => Object.assign({ sfx: true, haptics: true, volume: 0.6 }, HUB.store.get('sndSettings', {}) || {});
  SND.set = s => HUB.store.set('sndSettings', Object.assign(SND.settings(), s));
  SND.unlock = () => {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  SND.haptic = pattern => { if (SND.settings().haptics && navigator.vibrate) try { navigator.vibrate(pattern); } catch { /* not allowed */ } };

  function tone(freq, start, dur, type = 'sine', gain = 0.25) {
    const c = ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + start);
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(gain * SND.settings().volume, c.currentTime + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g).connect(c.destination); o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
  }
  const FX = {
    tap: () => tone(660, 0, 0.06, 'triangle', 0.15),
    flip: () => { tone(420, 0, 0.05, 'triangle', 0.12); tone(620, 0.04, 0.06, 'triangle', 0.12); },
    right: () => { tone(660, 0, 0.1); tone(990, 0.08, 0.16); },
    wrong: () => { tone(220, 0, 0.18, 'square', 0.08); tone(180, 0.12, 0.22, 'square', 0.08); },
    hit: () => { tone(140, 0, 0.12, 'sawtooth', 0.15); tone(90, 0.05, 0.15, 'square', 0.1); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.25, 'triangle', 0.2)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'sine', 0.2)),
    level: () => [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.22, 'square', 0.07))
  };
  const VIB = { right: 20, wrong: [40, 40, 40], hit: 30, win: [30, 50, 30, 50, 80], lose: 200, level: [50, 40, 50, 40, 120] };
  SND.play = name => {
    if (VIB[name]) SND.haptic(VIB[name]);
    if (!SND.settings().sfx || !FX[name] || !SND.unlock()) return;
    try { FX[name](); } catch { /* audio not available */ }
  };

  /* -------------------------------- ambient -------------------------------- */
  let amb = null;
  function noiseBuffer(color) {
    const c = ctx, len = c.sampleRate * 4, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (color === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
        else if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else d[i] = w * 0.5;
      }
    }
    return buf;
  }
  SND.ambient = {
    KINDS: { rain: '🌧️ Rain', waves: '🌊 Waves', cafe: '☕ Café', wind: '🍃 Wind', white: '⚪ White noise', pink: '🌸 Pink noise', brown: '🟤 Brown noise' },
    kind: () => amb && amb.kind,
    start(kind, volume = 0.5) {
      SND.ambient.stop();
      if (!SND.unlock()) return;
      const c = ctx, master = c.createGain(); master.gain.value = volume; master.connect(c.destination);
      const nodes = [], timers = [];
      const src = color => { const s = c.createBufferSource(); s.buffer = noiseBuffer(color); s.loop = true; s.start(); nodes.push(s); return s; };
      const filt = (type, f, q = 0.7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
      const lfo = (target, rate, depth, base) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = rate; g.gain.value = depth; target.value = base; o.connect(g).connect(target); o.start(); nodes.push(o); };
      if (kind === 'white' || kind === 'pink' || kind === 'brown') src(kind).connect(master);
      else if (kind === 'rain') {
        src('pink').connect(filt('highpass', 400)).connect(filt('lowpass', 7000)).connect(master);
        // single drops: tiny clicks at random times
        const drop = () => { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1800 + Math.random() * 2500; g.gain.setValueAtTime(0.05 * Math.random(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); o.connect(g).connect(master); o.start(t); o.stop(t + 0.04); };
        timers.push(setInterval(() => { for (let i = 0; i < 3; i++) if (Math.random() < 0.6) drop(); }, 70));
      } else if (kind === 'waves') {
        const g = c.createGain(); src('brown').connect(filt('lowpass', 900)).connect(g).connect(master); lfo(g.gain, 0.08, 0.45, 0.55);
      } else if (kind === 'wind') {
        const f = filt('bandpass', 500, 1.5); src('pink').connect(f).connect(master); lfo(f.frequency, 0.05, 300, 600);
      } else if (kind === 'cafe') {
        src('brown').connect(filt('bandpass', 350, 0.8)).connect(master);
        const g2 = c.createGain(); g2.gain.value = 0.25; src('pink').connect(filt('bandpass', 1200, 2)).connect(g2).connect(master);
        const clink = () => { const t = c.currentTime; [2600, 3900].forEach(fq => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = fq + Math.random() * 300; g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g).connect(master); o.start(t); o.stop(t + 0.45); }); };
        timers.push(setInterval(() => { if (Math.random() < 0.25) clink(); }, 1500));
      }
      amb = { kind, master, nodes, timers };
    },
    volume(v) { if (amb) amb.master.gain.value = v; },
    stop() { if (!amb) return; amb.timers.forEach(clearInterval); amb.nodes.forEach(n => { try { n.stop(); } catch { /* stopped */ } }); amb.master.disconnect(); amb = null; }
  };
})(window.SND);
