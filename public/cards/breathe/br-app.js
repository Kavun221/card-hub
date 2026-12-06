/*
 * ============================================================================
 *  br-app.js – Breathe & stress (load last)
 * ============================================================================
 *  Exercises (PATTERNS): ⬛ Box 4-4-4-4 · 🌙 4-7-8 · 🌊 Calm 4-6 · ⚡ Energy 6-2 – each a list of
 *  phases [name, seconds]. A circle grows on “breathe in”, stays on “hold” and shrinks on
 *  “breathe out” (CSS transition with the phase length); the text and a soft sound (optional)
 *  follow. Choose 1, 3 or 5 minutes.
 *  Stress check: rate 1–10 before and after – the card shows how much it helped.
 *  Synced log (breathe/log.json): { id, at, pattern, secs, before, after }
 *  Sleep & mood and the Weekly reflection can read it. XP: 'breathe' (+5) per finished session.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('breathe');
  const store = HUB.records('breathe', 'breathe/log.json');
  const root = $('#brx');
  const PATTERNS = {
    box: { name: '⬛ Box breathing', why: 'Calm and focus – used by athletes and the military.', phases: [['in', 4], ['hold', 4], ['out', 4], ['hold', 4]] },
    478: { name: '🌙 4-7-8', why: 'Helps you relax and fall asleep.', phases: [['in', 4], ['hold', 7], ['out', 8]] },
    calm: { name: '🌊 Calm 4-6', why: 'A longer breath out slows the heart down – good before an exam.', phases: [['in', 4], ['out', 6]] },
    energy: { name: '⚡ Energise 6-2', why: 'A longer breath in wakes you up after a long sitting session.', phases: [['in', 6], ['out', 2]] }
  };
  const WORD = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out' };
  let pat = HUB.store.get('brPat', 'box'), mins = HUB.store.get('brMins', 3), run = null, before = 5;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };

  function draw() {
    root.textContent = '';
    const ch = el('div', 'chips'); Object.entries(PATTERNS).forEach(([k, p]) => { const c = el('button', 'chip' + (pat === k ? ' on' : ''), p.name); c.type = 'button'; c.onclick = () => { pat = k; HUB.store.set('brPat', k); draw(); }; ch.append(c); }); root.append(ch);
    root.append(el('p', 'small muted', PATTERNS[pat].why + ' · ' + PATTERNS[pat].phases.map(p => `${WORD[p[0]].toLowerCase()} ${p[1]} s`).join(' → ')));
    const mc = el('div', 'chips'); [1, 3, 5].forEach(m => { const c = el('button', 'chip' + (mins === m ? ' on' : ''), `${m} min`); c.type = 'button'; c.onclick = () => { mins = m; HUB.store.set('brMins', m); draw(); }; mc.append(c); }); root.append(mc);
    const sp = el('div', 'panel'); sp.append(el('b', '', 'How stressed are you right now?'));
    const sl = el('input'); sl.type = 'range'; sl.min = 1; sl.max = 10; sl.value = before; const sv = el('b', 'sv', String(before)); sl.oninput = () => { before = +sl.value; sv.textContent = sl.value; };
    const r = el('div', 'row'); r.append(el('span', '', '😌 1'), sl, el('span', '', '10 😫'), sv); sp.append(r); root.append(sp);
    const stage = el('div', 'stage'); const circle = el('div', 'circle'); const word = el('div', 'word', 'Ready?'); const left = el('div', 'left small muted', ''); circle.append(word); stage.append(circle, left); root.append(stage);
    const go = btn('▶ Start', 'primary big', () => start(circle, word, left, go));
    root.append(el('div', 'row center'), go);
    history();
  }

  function start(circle, word, left, go) {
    if (run) { stop(); return; }
    const P = PATTERNS[pat].phases, total = mins * 60, t0 = Date.now();
    let i = 0; run = { t0 };
    go.textContent = '⏹ Stop';
    const step = () => {
      if (!run) return;
      const el2 = (Date.now() - t0) / 1000;
      if (el2 >= total) return finish(total);
      const [ph, s] = P[i % P.length];
      word.textContent = WORD[ph];
      if (ph !== 'hold') { circle.style.transitionDuration = s + 's'; circle.className = 'circle ' + ph; }   // hold = stay big or small
      if (window.SND && HUB.store.get('brSound', false)) SND.play('tap');
      left.textContent = `${Math.ceil((total - el2) / 60)} min left`;
      i++; run.t = setTimeout(step, s * 1000);
    };
    step();
  }
  function stop() { if (run) clearTimeout(run.t); run = null; draw(); }
  function finish(secs) {
    clearTimeout(run.t); run = null;
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '🌿 Well done'), el('p', '', 'How stressed are you now?'));
    const sl = el('input'); sl.type = 'range'; sl.min = 1; sl.max = 10; sl.value = Math.max(1, before - 2); const sv = el('b', '', sl.value); sl.oninput = () => { sv.textContent = sl.value; };
    const r = el('div', 'row'); r.append(sl, sv); d.append(r);
    d.append(btn('Save', 'primary', () => { const after = +sl.value; store.put({ at: Date.now(), pattern: pat, secs, before, after }); HUB.activity.add('breathe'); d.close(); HUB.toast(after < before ? `Stress went down by ${before - after} 💚` : 'Saved'); draw(); }));
    d.showModal();
  }

  function history() {
    const list = store.all().sort((a, b) => b.at - a.at);
    if (!list.length) return;
    const p = el('div', 'panel'); p.append(el('h2', '', '📈 Your sessions'));
    const withBoth = list.filter(x => x.before && x.after), avg = withBoth.length ? (withBoth.reduce((a, x) => a + (x.before - x.after), 0) / withBoth.length).toFixed(1) : '–';
    const week = list.filter(x => Date.now() - x.at < 7 * 864e5).length;
    const st = el('div', 'stats'); [[String(list.length), 'sessions'], [String(week), 'this week'], [avg, 'stress drop (avg)'], [Math.round(list.reduce((a, x) => a + x.secs, 0) / 60) + ' min', 'breathing']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); }); p.append(st);
    list.slice(0, 8).forEach(x => p.append(el('div', 'small', `${new Date(x.at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} · ${PATTERNS[x.pattern] ? PATTERNS[x.pattern].name : x.pattern} · ${Math.round(x.secs / 60)} min · stress ${x.before} → ${x.after}`)));
    const tg = el('label', 'tgl'); const c = el('input'); c.type = 'checkbox'; c.checked = HUB.store.get('brSound', false); c.onchange = () => HUB.store.set('brSound', c.checked); tg.append(c, el('span', '', 'Soft tick at every phase')); p.append(tg);
    root.append(p);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!run) draw(); });
  draw(); store.syncNow();
})();
