/*
 * ============================================================================
 *  cv-app.js – 🗣️ Conversation partner
 * ============================================================================
 *  Short role-plays in 6 languages (cv-data.js: Norwegian, French, German, Japanese, Chinese,
 *  Tamil) – the partner speaks with the Voice pack (HUB.voice.speak) and you answer.
 *  Three levels on the SAME scenes, so you can climb from beginner to fluent:
 *    🌱 Beginner      you see and hear the line + English (+ rōmaji/pīnyīn), pick the right answer of 3
 *    🌿 Intermediate  you hear the line first (text on tap, no English), pick the answer of 3
 *    🌳 Fluent        listen only, then SAY (microphone, where the browser can) or TYPE your answer;
 *                     you get the model answer and how close you were (word overlap)
 *  Your answer is read aloud too, so you hear the right pronunciation.
 *  Progress (synced, convo/progress.json): { id: '<lang>-<scene>-<level>', best (0–100), plays, last }
 *  XP: activity 'convo' – one per finished scene.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('convo');
  const store = HUB.records('convo', 'convo/progress.json');
  const root = $('#cvx');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const P = Object.assign({ lang: 'no', level: 'beginner' }, HUB.store.get('convoPrefs', {}) || {});
  const LEVELS = [['beginner', '🌱 Beginner'], ['intermediate', '🌿 Intermediate'], ['fluent', '🌳 Fluent']];
  const say = (text, slow) => HUB.voice ? HUB.voice.speak(text, P.lang, { slow }).catch(() => {}) : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let run = null, quiet = false;
  store.onChange(() => { if (!run && !quiet) draw(); });
  const save = () => HUB.store.set('convoPrefs', P);

  function draw() {
    run = null; root.textContent = '';
    const L = CV_DATA[P.lang];
    const langs = el('div', 'cv-langs');
    Object.entries(CV_DATA).forEach(([k, d]) => { const b = btn(`${d.flag} ${d.name}`, 'sm' + (P.lang === k ? ' primary' : ''), () => { P.lang = k; save(); draw(); }); b.setAttribute('aria-pressed', String(P.lang === k)); langs.append(b); });
    const lv = el('div', 'cv-levels');
    LEVELS.forEach(([k, t]) => { const b = btn(t, 'sm' + (P.level === k ? ' primary' : ''), () => { P.level = k; save(); draw(); }); b.setAttribute('aria-pressed', String(P.level === k)); lv.append(b); });
    root.append(langs, lv);
    const g = el('div', 'cv-grid');
    CV_SCENES.forEach(sc => {
      const pr = store.get(`${P.lang}-${sc.id}-${P.level}`);
      const t = el('button', 'cv-scene'); t.type = 'button';
      t.append(el('span', 'cv-icon', sc.icon), el('b', '', sc.title), el('small', 'muted', pr ? `Best ${pr.best} % · ${pr.plays}× played` : `${L.scenes[sc.id].length} turns · new`));
      if (pr && pr.best >= 80) t.append(el('span', 'cv-star', '⭐'));
      t.onclick = () => start(sc); g.append(t);
    });
    root.append(g);
    if (P.level === 'fluent' && !SR) root.append(el('p', 'muted small', 'Tip: this browser cannot listen to your voice – type your answers instead.'));
  }

  function start(sc) {
    const L = CV_DATA[P.lang], turns = L.scenes[sc.id];
    const pool = [].concat(...Object.values(L.scenes)).map(t => t);
    run = { sc, turns, pool, i: 0, score: 0, log: [] };
    turn();
  }

  function turn() {
    const r = run, t = r.turns[r.i], L = CV_DATA[P.lang];
    root.textContent = '';
    const head = el('div', 'cp-row cv-head');
    head.append(btn('◀', 'sm', draw, 'Back to the scenes'), el('b', 'grow', `${r.sc.icon} ${r.sc.title} · ${L.flag} ${L.name}`), el('span', 'muted', `${r.i + 1}/${r.turns.length}`));
    root.append(head);
    const chat = el('div', 'cv-chat'); root.append(chat);
    r.log.forEach(([who, text]) => chat.append(el('p', 'cv-bubble ' + who, text)));
    // the partner's line
    const b = el('div', 'cv-bubble them');
    const showText = P.level === 'beginner';
    const line = el('p', 'cv-line' + (showText ? '' : ' hidden'), t[0]);
    b.append(line);
    if (t[4] && P.level !== 'fluent') { const rom = el('p', 'cv-rom' + (showText ? '' : ' hidden'), t[4]); b.append(rom); }
    if (P.level === 'beginner') b.append(el('p', 'cv-en', t[1]));
    const tools = el('div', 'cp-row');
    tools.append(btn('🔊', 'sm', () => say(t[0]), 'Play again'), btn('🐢', 'sm', () => say(t[0], true), 'Play slowly'));
    if (!showText) tools.append(btn('👁 Show text', 'sm', () => { b.querySelectorAll('.hidden').forEach(x => x.classList.remove('hidden')); }));
    b.append(tools); chat.append(b);
    say(t[0]);
    // your answer
    const ans = el('div', 'cv-answer'); root.append(ans);
    if (P.level === 'fluent') return freeAnswer(ans, t);
    const others = r.pool.filter(x => x[2] !== t[2]).sort(() => Math.random() - 0.5).slice(0, 2);
    const opts = [t].concat(others).sort(() => Math.random() - 0.5);
    let tries = 0;
    opts.forEach(o => {
      const c = el('button', 'cv-opt'); c.type = 'button';
      c.append(el('span', '', o[2]));
      if (o[5] && P.level === 'beginner') c.append(el('small', 'cv-rom', o[5]));
      if (P.level === 'beginner') c.append(el('small', 'muted', o[3]));
      c.onclick = () => {
        tries++;
        if (o === t) { c.classList.add('right'); say(t[2]); r.score += tries === 1 ? 100 : 50; next(t[0], t[2], 1300); }
        else { c.classList.add('wrong'); c.disabled = true; HUB.toast(`That means “${o[3]}”`); }
      };
      ans.append(c);
    });
  }

  function freeAnswer(box, t) {
    box.append(el('p', 'muted small', `Answer in ${CV_DATA[P.lang].name} – say it or type it.`));
    const input = el('textarea'); input.rows = 2; input.placeholder = 'Your answer…'; input.setAttribute('lang', P.lang);
    const row = el('div', 'cp-row');
    if (SR) row.append(btn('🎙 Speak', '', () => {
      const rec = new SR(); rec.lang = CV_DATA[P.lang].rec; rec.interimResults = false;
      rec.onresult = e => { input.value = e.results[0][0].transcript; }; rec.onerror = () => HUB.toast('Could not hear you – try again or type'); rec.start(); HUB.toast('Listening…');
    }));
    row.append(btn('Check ✓', 'primary', () => {
      const pct = similarity(input.value, t[2]);
      box.textContent = '';
      const res = el('div', 'cv-result');
      res.append(el('p', 'cv-score', `${pct} % match`), el('p', '', 'A natural answer:'), el('p', 'cv-model', t[2]));
      if (t[5]) res.append(el('p', 'cv-rom', t[5]));
      res.append(el('p', 'muted small', t[3]));
      const again = el('div', 'cp-row'); again.append(btn('🔊 Hear it', 'sm', () => say(t[2])), btn('Next ▶', 'primary', () => next(t[0], input.value || '…', 0)));
      res.append(again); box.append(res); say(t[2]);
      run.score += pct;
    }), btn('🤷 Show answer', '', () => { input.value = ''; row.lastChild.previousSibling.click(); }));
    box.append(input, row); input.focus();
  }

  /** word overlap between two sentences, 0–100 (for languages without spaces: characters) */
  function similarity(a, b) {
    const norm = s => String(s).toLowerCase().replace(/[.,!?¡¿。、！？，“”"'’:;()-]/g, ' ').trim();
    const spaced = /\s/.test(norm(b));
    const A = spaced ? norm(a).split(/\s+/).filter(Boolean) : [...norm(a).replace(/\s/g, '')];
    const B = spaced ? norm(b).split(/\s+/).filter(Boolean) : [...norm(b).replace(/\s/g, '')];
    if (!A.length || !B.length) return 0;
    const left = B.slice(); let hit = 0;
    A.forEach(w => { const k = left.indexOf(w); if (k >= 0) { hit++; left.splice(k, 1); } });
    return Math.round(hit / Math.max(A.length, B.length) * 100);
  }

  function next(them, me, wait) {
    run.log.push(['them', them], ['me', me]);
    setTimeout(() => { run.i++; if (run.i < run.turns.length) turn(); else finish(); }, wait);
  }

  function finish() {
    const r = run, pct = Math.round(r.score / r.turns.length), id = `${P.lang}-${r.sc.id}-${P.level}`, old = store.get(id) || { id, best: 0, plays: 0 };
    quiet = true; store.put(Object.assign({}, old, { best: Math.max(old.best, pct), plays: old.plays + 1, last: Date.now() })); quiet = false;
    if (HUB.activity) HUB.activity.add('convo');
    root.textContent = '';
    const box = el('section', 'cv-done');
    box.append(el('div', 'cv-big', pct >= 80 ? '🌟' : pct >= 50 ? '👏' : '💪'), el('h2', '', `${pct} %`), el('p', '', pct >= 80 ? 'Great conversation!' : 'Good practice – try again to beat it.'));
    const chat = el('div', 'cv-chat'); r.log.forEach(([who, text]) => chat.append(el('p', 'cv-bubble ' + who, text))); box.append(chat);
    const row = el('div', 'cp-row');
    row.append(btn('Again', 'primary', () => start(r.sc)));
    const nx = LEVELS.findIndex(x => x[0] === P.level);
    if (pct >= 80 && nx < 2) row.append(btn(`Try ${LEVELS[nx + 1][1]}`, '', () => { P.level = LEVELS[nx + 1][0]; save(); start(r.sc); }));
    row.append(btn('Other scenes', '', draw));
    box.append(row); root.append(box); run = null;
  }
  draw();
})();
