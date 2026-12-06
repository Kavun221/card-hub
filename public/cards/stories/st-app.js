/*
 * ============================================================================
 *  st-app.js – Language stories (load last)
 * ============================================================================
 *  Library  – language chips, then the stories grouped by level (A1 → B1) with ✓ read / quiz score.
 *  Reader   – the story sentence by sentence:
 *               tap a sentence  → its English translation (and romanisation for ta / ja / zh)
 *               ▶ Read aloud    → the device voice reads the story, the current sentence is lit up
 *                                 (speed 0.6× – 1×); tap 🔊 on a sentence to hear just that one
 *               📖 Glossary     → the key words of the story
 *               ❓ Questions    → 3 multiple-choice questions about the story
 *  🌍 Culture – short culture cards per language (st-culture.js): holidays, etiquette, food and
 *               everyday life, each with a useful phrase you can hear. Seen cards are marked.
 *  Progress (synced: stories/progress.json): { id: story id, read: true, best: 0-3, at }
 *  XP: 'story' when a story is read for the first time, 'storyQuiz' for a perfect quiz.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('stories');
  const store = HUB.records('stories', 'stories/progress.json');
  const root = $('#st');
  let tab = 'stories';
  let lang = HUB.store.get('stLang', 'no'), story = null, rate = HUB.store.get('stRate', 0.85);
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  // the Voice pack (assets/voice.js) picks the smoothest voice; onend chains the next sentence
  function speak(text, tts, onend) { HUB.voice.speak(text, tts, { rate, onend: onend ? () => onend() : null }); return true; }
  const stop = () => HUB.voice.stop();

  function library() {
    stop(); story = null; root.textContent = '';
    const ch = el('div', 'chips');
    Object.entries(ST_LANGS).forEach(([k, L]) => { const n = ST_STORIES.filter(s => s.lang === k).length; const c = el('button', 'chip' + (lang === k ? ' on' : ''), `${L.flag} ${L.name} (${n})`); c.type = 'button'; c.onclick = () => { lang = k; HUB.store.set('stLang', k); library(); }; ch.append(c); });
    root.append(ch);
    const tb = el('div', 'chips st-tabs');
    [['stories', '📖 Stories'], ['culture', '🌍 Culture']].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; library(); }; tb.append(c); });
    root.append(tb);
    if (tab === 'culture') return culture();
    const list = ST_STORIES.filter(s => s.lang === lang);
    ['A1', 'A2', 'B1', 'B2'].forEach(lv => {
      const ss = list.filter(s => s.level === lv); if (!ss.length) return;
      root.append(el('h2', 'lvl', `${lv} · ${{ A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate', B2: 'Upper intermediate' }[lv]}`));
      ss.forEach(s => { const p = store.get(s.id), c = el('button', 'scard' + (p && p.read ? ' read' : '')); c.type = 'button'; c.onclick = () => open(s); const m = el('span', 'grow'); m.append(el('b', '', s.title), el('span', 'small muted', `${s.en} · ${s.s.length} sentences`)); c.append(el('span', 'sicon', s.icon), m, el('span', 'small', p ? `${p.read ? '✓' : ''}${p.best != null ? ` ❓${p.best}/${s.q.length}` : ''}` : 'new')); root.append(c); });
    });
    root.append(el('p', 'small muted', 'Stories match the levels in the Languages card – read one after each level for practice.'));
  }

  /** 🌍 culture cards – tap one to turn it over; 🔊 reads the phrase */
  function culture() {
    const L = ST_LANGS[lang], cards = (window.ST_CULTURE || {})[lang] || [];
    const seen = store.get('culture:' + lang) || { id: 'culture:' + lang, seen: [] };
    root.append(el('p', 'small muted', `${seen.seen.length} of ${cards.length} read · tap a card to read it`));
    const grid = el('div', 'cgrid');
    cards.forEach((c, i) => {
      const k = el('div', 'ccard' + (seen.seen.includes(i) ? ' seen' : ''));
      const head = el('button', 'chead'); head.type = 'button'; head.append(el('span', 'cicon', c.icon), el('b', '', c.title), el('span', 'small muted', seen.seen.includes(i) ? '✓' : ''));
      const body = el('div', 'cbody'); body.hidden = true; body.append(el('p', '', c.text));
      if (c.phrase) { const r = el('div', 'cphrase'); const t = el('div', 'grow'); const tp = el('b', '', c.phrase[0]); tp.lang = L.tts; t.append(tp, el('div', 'small muted', c.phrase[1])); r.append(btn('🔊', 'sm', () => speak(c.phrase[0], L.tts), 'Read aloud'), t); body.append(r); }
      head.onclick = () => { body.hidden = !body.hidden; if (!seen.seen.includes(i)) { seen.seen = seen.seen.concat(i); store.put(seen); k.classList.add('seen'); head.lastChild.textContent = '✓'; } };
      k.append(head, body); grid.append(k);
    });
    root.append(grid);
  }

  function open(s) {
    stop(); story = s; root.textContent = '';
    const L = ST_LANGS[s.lang];
    const top = el('div', 'row'); top.append(btn('‹ Stories', 'sm', library), el('span', 'grow'), el('span', 'tag', `${L.flag} ${s.level}`));
    root.append(top, el('h2', 'stitle', `${s.icon} ${s.title}`), el('p', 'muted center', s.en));
    const ctl = el('div', 'row center');
    const play = btn('▶ Read aloud', 'primary', () => readAll());
    const sp = el('select'); [[0.6, '🐢 0.6×'], [0.75, '0.75×'], [0.85, '0.85×'], [1, '1×']].forEach(([v, t]) => sp.append(new Option(t, v))); sp.value = String(rate); sp.setAttribute('aria-label', 'Speed'); sp.onchange = () => { rate = Number(sp.value); HUB.store.set('stRate', rate); };
    const allEn = btn('🇬🇧 Show all', 'sm', () => { box.querySelectorAll('.tr').forEach(t => { t.hidden = false; }); });
    ctl.append(play, sp, allEn); root.append(ctl);
    const box = el('div', 'story');
    s.s.forEach(([t, en, rom], i) => {
      const line = el('div', 'sent'); line.dataset.i = i;
      const txt = el('button', 'stxt', t); txt.type = 'button'; txt.lang = L.tts; txt.onclick = () => { tr.hidden = !tr.hidden; };
      const sbtn = btn('🔊', 'sm ghost', () => { stop(); speak(t, L.tts); }, 'Read this sentence');
      const tr = el('div', 'tr'); tr.hidden = true; if (rom) tr.append(el('div', 'rom', rom)); tr.append(el('div', '', en));
      const head = el('div', 'shead'); head.append(txt, sbtn);
      line.append(head, tr); box.append(line);
    });
    root.append(box);
    const gl = el('details', 'panel'); gl.append(el('summary', '', `📖 Glossary (${s.g.length})`));
    const gt = el('div', 'gloss'); s.g.forEach(([w, m]) => { const a = el('b', '', w); a.lang = L.tts; gt.append(a, el('span', '', m)); }); gl.append(gt); root.append(gl);
    root.append(btn('❓ Questions', 'primary wide', () => quiz(s)));
    const p = store.get(s.id);
    if (!p || !p.read) { store.put({ id: s.id, read: true, best: p ? p.best : null, at: Date.now() }); HUB.activity.add('story'); }
    function readAll() {
      stop(); let i = 0;
      const lines = [...box.querySelectorAll('.sent')];
      const next = () => { lines.forEach(l => l.classList.remove('now')); if (i >= s.s.length || story !== s) { play.textContent = '▶ Read aloud'; return; } lines[i].classList.add('now'); lines[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const t = s.s[i][0]; i++; speak(t, L.tts, () => setTimeout(next, 250)); };
      play.textContent = '⏹ Stop'; play.onclick = () => { stop(); i = 99; play.textContent = '▶ Read aloud'; play.onclick = () => readAll(); lines.forEach(l => l.classList.remove('now')); };
      next();
    }
  }

  function quiz(s) {
    stop(); root.textContent = '';
    root.append(btn('‹ Back to the story', 'sm', () => open(s)), el('h2', '', `❓ ${s.title}`));
    let right = 0, answered = 0;
    s.q.forEach((q, qi) => {
      const p = el('div', 'panel'); p.append(el('b', '', `${qi + 1}. ${q.q}`));
      const opts = el('div', 'opts');
      q.o.forEach((o, i) => { const b = btn(o, 'opt', () => { if (opts.dataset.done) return; opts.dataset.done = '1'; answered++; if (i === q.a) { right++; b.classList.add('right'); } else { b.classList.add('wrong'); opts.children[q.a].classList.add('right'); } if (window.SND) SND.play(i === q.a ? 'right' : 'wrong'); if (answered === s.q.length) done(); }); opts.append(b); });
      p.append(opts); root.append(p);
    });
    const res = el('div', 'qres'); root.append(res);
    function done() {
      res.append(el('div', 'big', right === s.q.length ? `🏆 ${right}/${s.q.length} – perfect!` : `${right}/${s.q.length}`));
      const old = store.get(s.id) || { id: s.id, read: true };
      if (old.best == null || right > old.best) store.put(Object.assign({}, old, { best: right, at: Date.now() }));
      if (right === s.q.length && (old.best == null || old.best < s.q.length)) HUB.activity.add('storyQuiz');
      const nextS = ST_STORIES.filter(x => x.lang === s.lang)[ST_STORIES.filter(x => x.lang === s.lang).indexOf(s) + 1];
      const r = el('div', 'row center'); r.append(btn('↺ Read again', '', () => open(s))); if (nextS) r.append(btn(`Next: ${nextS.title} ›`, 'primary', () => open(nextS))); res.append(r);
    }
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (!story && tab !== 'culture') library(); });
  library(); store.syncNow();
  window.ST = { open: id => open(ST_STORIES.find(s => s.id === id)) };
})();
