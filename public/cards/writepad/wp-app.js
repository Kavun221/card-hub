/*
 * ============================================================================
 *  wp-app.js – Writing pad (load last)
 * ============================================================================
 *  Pick a set (Hiragana, Katakana, Kanji, Tamil) → a grid of characters with your best score.
 *  Practise one:
 *    ✏️ Trace   the character is shown faintly in the box – write over it.
 *    🧠 Recall  only the reading/meaning is shown – write it from memory, then ✓ Check.
 *  Scoring (score(), no stroke data needed): the target character is drawn into a hidden canvas
 *  with the same font. We compare it with your ink on a 64×64 grid:
 *    coverage  = how much of the character you covered (target pixels near your ink)
 *    precision = how much of your ink is on the character (your pixels near the target)
 *    score     = 100 × coverage × precision, a bit forgiving. ≥ 70 = ✓ good, ≥ 85 = ⭐.
 *  🧩 Kanji builder (build()): see a meaning and reading, then tap the right PARTS (radicals) to put
 *    the kanji together – 明 = 日 + 月, 休 = 亻 + 木 … (WP_BUILD in wp-data.js). Best streak is kept
 *    as progress id 'build:streak'.
 *  Progress (synced: writepad/progress.json): { id: '<set>:<char>', best, tries, last }
 *  The card works with mouse, finger or Apple Pencil (pointer events, pressure ignored).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('writepad');
  const store = HUB.records('writepad', 'writepad/progress.json');
  const root = $('#wp');
  const N = 64;           // scoring grid
  let set = null, idx = 0, mode = 'trace';
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const pid = (s, c) => `${s.id}:${c}`;

  function home() {
    root.textContent = ''; set = null;
    WP_SETS.forEach(s => {
      const prog = s.items.map(it => store.get(pid(s, it[0]))).filter(Boolean), good = prog.filter(p => p.best >= 70).length;
      const c = el('button', 'setcard'); c.type = 'button'; c.onclick = () => { set = s; grid(); };
      const big = el('span', 'setchar', s.items[0][0]); big.style.fontFamily = s.font;
      const m = el('span', 'grow'); m.append(el('b', '', `${s.flag} ${s.name}`), el('span', 'small muted', `${good} of ${s.items.length} written well`));
      const b = el('div', 'bar'); const f = el('div'); f.style.width = good / s.items.length * 100 + '%'; b.append(f); m.append(b);
      c.append(big, m); root.append(c);
    });
    const bp = store.get('build:streak'), bc = el('button', 'setcard'); bc.type = 'button'; bc.onclick = build;
    const bs = el('span', 'setchar', '明'); bs.style.fontFamily = WP_SETS[2].font;
    const bm = el('span', 'grow'); bm.append(el('b', '', '🧩 Kanji builder'), el('span', 'small muted', `Put kanji together from their parts · best streak ${bp ? bp.best : 0}`));
    bc.append(bs, bm); root.append(bc);
    root.append(el('p', 'small muted', 'Tip: on iPhone/iPad the system fonts for Japanese and Tamil are built in. Write big, using the whole box.'));
  }

  function grid() {
    root.textContent = '';
    const top = el('div', 'row'); top.append(btn('‹ Sets', 'sm', home), el('b', 'grow', `${set.flag} ${set.name}`), btn('🎲 Random', 'sm', () => { idx = Math.floor(Math.random() * set.items.length); pad(); }));
    root.append(top);
    const g = el('div', 'cgrid');
    set.items.forEach((it, i) => { const p = store.get(pid(set, it[0])), c = el('button', 'cg' + (p ? (p.best >= 85 ? ' star' : p.best >= 70 ? ' ok' : ' tried') : '')); c.type = 'button'; c.onclick = () => { idx = i; pad(); }; const ch = el('span', 'cgc', it[0]); ch.style.fontFamily = set.font; c.append(ch, el('span', 'cgr', it[1].split(' ')[0])); c.title = `${it[1]}${it[2] ? ' – ' + it[2] : ''}${p ? ` · best ${p.best}` : ''}`; g.append(c); });
    root.append(g);
    root.append(el('p', 'small muted', '⭐ 85+ · ✓ 70+ · tried'));
  }

  function pad() {
    root.textContent = '';
    const it = set.items[idx], ch = it[0], p = store.get(pid(set, ch));
    const top = el('div', 'row'); top.append(btn('‹ All', 'sm', grid), el('span', 'grow'), btn('‹', 'sm', () => { idx = (idx - 1 + set.items.length) % set.items.length; pad(); }, 'Previous'), btn('›', 'sm', () => { idx = (idx + 1) % set.items.length; pad(); }, 'Next'));
    root.append(top);
    const modes = el('div', 'chips center');
    [['trace', '✏️ Trace'], ['recall', '🧠 Recall']].forEach(([k, n]) => { const c = el('button', 'chip' + (mode === k ? ' on' : ''), n); c.type = 'button'; c.onclick = () => { mode = k; pad(); }; modes.append(c); });
    root.append(modes);
    const info = el('div', 'pinfo');
    info.append(el('b', 'reading', it[1]), el('span', 'muted', [it[2], it[3] ? `${it[3]} stroke${it[3] === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')));
    if (p) info.append(el('span', 'small muted', `best ${p.best} · ${p.tries} tries`));
    info.append(btn('🔊', 'sm ghost', () => say(ch), 'Read aloud'));
    root.append(info);
    const box = el('div', 'padbox'), cv = el('canvas', 'pad'), guide = el('canvas', 'guide' + (mode === 'trace' ? '' : ' hidden'));
    guide.setAttribute('aria-hidden', 'true');
    box.append(guide, cv); root.append(box);
    const res = el('div', 'result'); root.append(res);
    const r = el('div', 'row center'); r.append(btn('🧽 Clear', '', () => clear()), btn('✓ Check', 'primary', check), btn('👁 Show', 'sm', () => { guide.classList.remove('hidden'); }, 'Show the character'));
    root.append(r);
    // drawing
    const ctx = cv.getContext('2d'); let strokes = [], cur = null;
    const size = () => { const s = box.clientWidth, dpr = window.devicePixelRatio || 1; cv.width = s * dpr; cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; guide.width = guide.height = s * dpr; guide.style.width = guide.style.height = s + 'px'; const g = guide.getContext('2d'); g.fillStyle = getComputedStyle(document.body).getPropertyValue('--hub-ink') || '#fff'; drawGlyph(g, ch, set.font, s * dpr); redraw(); };
    function redraw() { const s = cv.width; ctx.clearRect(0, 0, s, s); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.055; ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--hub-ink') || '#fff'; strokes.forEach(st => { ctx.beginPath(); st.forEach(([x, y], i) => i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)); if (st.length === 1) ctx.lineTo(st[0][0] * s + 0.1, st[0][1] * s); ctx.stroke(); }); }
    const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [pos(e)]; strokes.push(cur); redraw(); });
    cv.addEventListener('pointermove', e => { if (!cur) return; cur.push(pos(e)); redraw(); });
    const end = () => { cur = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    function clear() { strokes = []; res.textContent = ''; redraw(); if (mode === 'recall') guide.classList.add('hidden'); }
    function check() {
      if (!strokes.length) { HUB.toast('Write the character first'); return; }
      const s = score(ch, set.font, strokes);
      res.textContent = '';
      const big = el('div', 'score ' + (s.score >= 85 ? 'star' : s.score >= 70 ? 'ok' : 'low'), `${s.score >= 85 ? '⭐' : s.score >= 70 ? '✓' : '↻'} ${s.score}`);
      res.append(big, el('div', 'small muted', `covered ${s.coverage} % of the character · ${s.precision} % of your ink was on it`));
      if (it[3] && strokes.length !== it[3]) res.append(el('div', 'small', `✍️ You used ${strokes.length} stroke${strokes.length === 1 ? '' : 's'} – this character has ${it[3]}.`));
      guide.classList.remove('hidden');
      const old = store.get(pid(set, ch)) || { id: pid(set, ch), best: 0, tries: 0 };
      store.put(Object.assign({}, old, { best: Math.max(old.best, s.score), tries: old.tries + 1, last: Date.now() }));
      HUB.activity.add('write', 1);
      if (window.SND) SND.play(s.score >= 70 ? 'right' : 'wrong');
    }
    size(); window.addEventListener('resize', size, { once: true });
    window.WPPAD = { strokes: v => { if (v) { strokes = v; redraw(); } return strokes; }, check };
  }

  /** the character drawn exactly like the scorer sees it (also the faint guide in the box) */
  function drawGlyph(g, ch, font, n, fat) {
    g.font = `${n * 0.78}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, n / 2, n / 2 + n * 0.02);
    if (fat) { g.lineWidth = fat; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle; g.strokeText(ch, n / 2, n / 2 + n * 0.02); }
  }
  /* ------------------------------ 🧩 kanji builder ------------------------------ */
  function build() {
    root.textContent = ''; set = WP_SETS[2];
    let streak = 0;
    const font = WP_SETS[2].font;
    const top = el('div', 'row'); top.append(btn('‹ Sets', 'sm', home), el('b', 'grow', '🧩 Kanji builder')); root.append(top);
    const area = el('div'); root.append(area);
    next();
    function next() {
      area.textContent = '';
      const [k, parts, meaning, reading] = WP_BUILD[Math.floor(Math.random() * WP_BUILD.length)];
      const extra = WP_PARTS.filter(p => !parts.includes(p)).sort(() => Math.random() - 0.5).slice(0, Math.max(3, 7 - new Set(parts).size));
      const pool = [...new Set(parts)].concat(extra).sort(() => Math.random() - 0.5);
      const need = {}; parts.forEach(p => { need[p] = (need[p] || 0) + 1; });
      const picked = [];
      area.append(el('div', 'small muted center', `Streak ${streak}`), el('div', 'bmean', meaning), el('div', 'reading center', reading));
      const slots = el('div', 'bslots'); for (let i = 0; i < parts.length; i++) { const s = el('span', 'bslot', '?'); s.style.fontFamily = font; slots.append(s); } area.append(slots);
      const res = el('div', 'result');
      const grid = el('div', 'bparts');
      pool.forEach(p => {
        const b = btn(p, 'bpart', () => {
          if (picked.length >= parts.length || b.disabled) return;
          const used = picked.filter(x => x === p).length;
          if (used >= (need[p] || 0)) { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); if (window.SND) SND.play('wrong'); streak = 0; return; }
          picked.push(p); slots.children[picked.length - 1].textContent = p; slots.children[picked.length - 1].classList.add('on');
          if (used + 1 >= need[p]) b.disabled = true;
          if (picked.length === parts.length) {
            streak++; const old = store.get('build:streak') || { id: 'build:streak', best: 0, tries: 0 };
            store.put(Object.assign({}, old, { best: Math.max(old.best, streak), tries: old.tries + 1, last: Date.now() }));
            HUB.activity.add('write', parts.length);
            const big = el('div', 'bdone', k); big.style.fontFamily = font;
            res.append(big, el('div', '', `${parts.join(' + ')} = ${k}`)); say(k);
            if (window.SND) SND.play('right');
            res.append(btn('Next ›', 'primary', next));
          }
        });
        b.style.fontFamily = font; grid.append(b);
      });
      area.append(grid, res, btn('🙈 Show the answer', 'sm', () => { streak = 0; const big = el('div', 'bdone', k); big.style.fontFamily = font; res.textContent = ''; res.append(big, el('div', '', `${parts.join(' + ')} = ${k}`), btn('Next ›', 'primary', next)); }));
    }
  }

  /** compare the written strokes with the character drawn in the same font.
   *  The ink is first moved so its middle sits on the character's middle – writing a bit too high
   *  or to the left (normal in Recall mode) is not punished; the shape is what counts. */
  function score(ch, font, strokes) {
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d', { willReadFrequently: true }); };
    const T = mk(), Tf = mk(), U = mk(), Uf = mk();
    const glyph = (g, fat) => { g.fillStyle = '#000'; drawGlyph(g, ch, font, N, fat); };
    const a = g => g.getImageData(0, 0, N, N).data;
    glyph(T, 0); glyph(Tf, N * 0.09);
    const t = a(T), tf = a(Tf);
    // middle of the character and of the ink
    let x0 = N, x1 = 0, y0 = N, y1 = 0;
    for (let i = 3; i < t.length; i += 4) if (t[i] > 100) { const q = (i - 3) / 4, x = q % N, y = (q / N) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pts = strokes.flat(), ux = (Math.min(...pts.map(q => q[0])) + Math.max(...pts.map(q => q[0]))) / 2, uy = (Math.min(...pts.map(q => q[1])) + Math.max(...pts.map(q => q[1]))) / 2;
    const dx = x1 >= x0 ? (x0 + x1 + 1) / 2 / N - ux : 0, dy = y1 >= y0 ? (y0 + y1 + 1) / 2 / N - uy : 0;
    const ink = (g, w) => { g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; strokes.forEach(st => { g.beginPath(); st.forEach(([x, y], i) => i ? g.lineTo((x + dx) * N, (y + dy) * N) : g.moveTo((x + dx) * N, (y + dy) * N)); if (st.length === 1) g.lineTo((st[0][0] + dx) * N + 0.1, (st[0][1] + dy) * N); g.stroke(); }); };
    ink(U, N * 0.055); ink(Uf, N * 0.16);
    const u = a(U), uf = a(Uf);
    let tn = 0, tCov = 0, un = 0, uIn = 0;
    for (let i = 3; i < t.length; i += 4) {
      if (t[i] > 100) { tn++; if (uf[i] > 60) tCov++; }
      if (u[i] > 100) { un++; if (tf[i] > 60) uIn++; }
    }
    if (!tn) return { score: 0, coverage: 0, precision: 0 };       // the font has no such character
    const coverage = tCov / tn, precision = un ? uIn / un : 0;
    const raw = Math.pow(coverage, 0.8) * Math.pow(precision, 1.2);
    return { score: Math.round(HUB.clamp(raw * 112, 0, 100)), coverage: Math.round(coverage * 100), precision: Math.round(precision * 100) };
  }

  function say(t) { HUB.voice.speak(t, set.lang); }   // the Voice pack (assets/voice.js)

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!set) home(); });
  home(); store.syncNow();
  window.WP = { score };
})();
