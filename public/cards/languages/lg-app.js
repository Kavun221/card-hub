/*
 * ============================================================================
 *  lg-app.js – Languages card (load last)
 * ============================================================================
 *  Courses: window.LANGS – Norwegian, Tamil, German, French, Mandarin, Japanese (lg-*.js).
 *  Levels (European scale): A1 Beginner · A2 Elementary · B1 Intermediate · B2 Upper intermediate ·
 *  C1 Advanced · C2 Fluent. A level has LESSONS of three kinds:
 *    words    vocabulary / phrases  [word, meaning, pronunciation]
 *    script   the alphabet / letters and sounds (same format) – always the first lessons
 *    grammar  { kind:'grammar', explain: [paragraphs], items: [examples], ex: [{ s:'with ___', o, a, en }] }
 *  …plus 📖 Reading, ✍️ Writing (lg-skills.js) and 🎙️ Speaking (Speaking card) per level.
 *
 *  A lesson = 📚 Learn (cards / grammar explanation, 🔊 device voice) → ✏️ Practice (8 questions;
 *  grammar lessons practise their exercises) – 70 % finishes it (+20 XP).
 *
 *  GAMIFIED PATH
 *    • 🎯 Level test (lg-test.js) at the end of every level – pass it (75 %) to unlock the next level.
 *      Already know a language? Take the tests one after another to skip ahead.
 *    • Your learner grows with every test passed: 👶 Baby → 🧒 Toddler → 👦 Kid → 🧑 Teen →
 *      🧑‍🎓 Young adult → 🧑‍💼 Adult → 🧓 Wise master (C2). Shown per language.
 *    • Language XP per language (lessons, texts, writing, tests) and ⭐ word of the day.
 *  Progress (synced: languages/progress.json): lessons '<lang>-<level>-<unit>', reading/writing,
 *  tests '<lang>-test-<level>' { passed, best }.
 *  hub:langPct { lang: % lessons done } – read by the Skill map.
 *  ADD A LANGUAGE: copy lg-de.js, change id/name/tts/content, load it in index.html.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('languages');
  const store = HUB.records('lang', 'languages/progress.json');
  const root = $('#lg');
  let view = { lang: HUB.store.get('langLast', '') || null };
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const L = () => LANGS[view.lang];
  const pid = (lang, lv, u) => `${lang}-${lv}-${u}`;
  const units = lang => LANGS[lang].levels.flatMap(lv => (lv.units || []).map(u => ({ lv, u })));
  const doneOf = (lang, lv, u) => store.get(pid(lang, lv, u));
  const pct = lang => { const all = units(lang); return all.length ? Math.round(all.filter(x => (doneOf(lang, x.lv.id, x.u.id) || {}).done).length / all.length * 100) : 0; };
  const savePct = () => { const o = {}; Object.keys(LANGS).forEach(k => { o[k] = pct(k); }); HUB.store.set('langPct', o); };
  const testOf = (lang, lv) => store.get(`${lang}-test-${lv}`) || {};
  const STAGES = [['👶', 'Baby', 'just starting'], ['🧒', 'Toddler', 'A1 passed'], ['👦', 'Kid', 'A2 passed'], ['🧑', 'Teen', 'B1 passed'], ['🧑‍🎓', 'Young adult', 'B2 passed'], ['🧑‍💼', 'Adult', 'C1 passed'], ['🧓', 'Wise master', 'C2 – fluent']];
  /** how many level tests in a row are passed (A1, A2 …) → the growth stage */
  const stageOf = lang => { let n = 0; for (const lv of LANGS[lang].levels) { if (testOf(lang, lv.id).passed) n++; else break; } return n; };
  /** a level is open when it is the first, the test before it is passed, or you already did lessons in it */
  const unlocked = (lang, idx) => {
    if (idx === 0) return true;
    const lv = LANGS[lang].levels[idx], prev = LANGS[lang].levels[idx - 1];
    return !!testOf(lang, prev.id).passed || (lv.units || []).some(u => (doneOf(lang, lv.id, u.id) || {}).done);
  };
  const langXp = lang => store.all().filter(r => r.id.startsWith(lang + '-')).reduce((a, r) => a + (r.id.includes('-test-') ? (r.passed ? 50 : 0) : r.kind === 'read' ? (r.done ? 15 : 0) : r.kind === 'write' ? (r.done ? 25 : 0) : (r.done ? 20 : 0)), 0);
  const wordOfDay = lang => {
    const all = LANGS[lang].levels.flatMap(lv => (lv.units || []).filter(u => !u.kind && !/alphabet|tones|hira|kata|vowel|consonant|hanzi/.test(u.id)).flatMap(u => u.items));
    const d = new Date(), n = (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) * 7 + lang.charCodeAt(0);
    return all.length ? all[n % all.length] : null;
  };

  /* ------------------------------ speech ------------------------------ */
  const voiceFor = code => (window.speechSynthesis ? speechSynthesis.getVoices() : []).find(v => v.lang && v.lang.toLowerCase().startsWith(code.toLowerCase().slice(0, 2)));
  const canSpeak = () => !!(window.speechSynthesis && voiceFor(L().tts));
  function speak(text, slow, langObj) {
    const lo = langObj || L();
    if (!window.speechSynthesis) return HUB.toast('This browser cannot speak');
    const v = voiceFor(lo.tts);
    if (!v) return HUB.toast(`No ${lo.name} voice on this device – add one in the system language settings`);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/…/g, '').replace(/\s[–]\s.*$/, ''));
    u.voice = v; u.lang = v.lang; u.rate = slow ? 0.6 : 0.85; speechSynthesis.speak(u);
  }
  const stripTones = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const norm = s => String(s).toLowerCase().replace(/[.,!?¿¡'’"。、！？，]/g, '').replace(/\s+/g, ' ').trim();

  /* ------------------------------ screens ------------------------------ */
  function home() {
    view = { lang: null }; HUB.store.set('langLast', '');
    root.textContent = '';
    root.append(el('p', 'muted', 'Pick a language. Every course starts at the very beginning – the alphabet and sounds – and goes step by step to fluent. Pass the level test to move up and watch your learner grow!'));
    const grid = el('div', 'langs');
    Object.values(LANGS).forEach(l => {
      const c = el('button', 'lcard'); c.type = 'button';
      const st = STAGES[stageOf(l.id)], w = wordOfDay(l.id);
      const p = pct(l.id), bar = el('div', 'bar'); const f = el('div'); f.style.width = p + '%'; bar.append(f);
      const head = el('div', 'row'); head.append(el('div', 'lflag', l.flag), el('div', 'grow'), el('div', 'stage-mini', `${st[0]} ${st[1]}`));
      c.append(head, el('div', 'lname', l.name), el('div', 'small muted', l.native), bar, el('div', 'small muted', `${p} % of the lessons · ⭐ ${langXp(l.id)} XP`));
      if (w) c.append(el('div', 'wod small', `Word of the day: ${w[0]}${w[2] ? ' (' + w[2] + ')' : ''} – ${w[1]}`));
      c.onclick = () => { view.lang = l.id; HUB.store.set('langLast', l.id); levels(); };
      grid.append(c);
    });
    root.append(grid);
  }

  function levels() {
    const l = L(); root.textContent = '';
    const top = el('div', 'row'); top.append(btn('‹ Languages', 'sm', home), el('h2', 'grow lt', `${l.flag} ${l.name}`), el('span', 'small muted', `⭐ ${langXp(l.id)} XP`)); root.append(top);
    // growth path
    const s = stageOf(l.id), path = el('div', 'path');
    STAGES.forEach(([ic, name, note], i) => { const c = el('div', 'pstage' + (i < s ? ' done' : i === s ? ' now' : '')); c.append(el('div', 'pic', ic), el('b', '', name), el('span', 'small muted', note)); path.append(c); });
    const pp = el('div', 'panel'); pp.append(el('div', 'small muted', 'Your learner grows with every level test you pass'), path); root.append(pp);
    // word of the day
    const w = wordOfDay(l.id);
    if (w) { const pd = el('div', 'panel pod'); pd.append(el('div', 'small muted', '⭐ Word of the day'), el('div', 'podw', w[0])); if (w[2]) pd.append(el('div', 'tr', w[2])); pd.append(el('div', '', w[1]), btn('🔊', 'sm', () => speak(w[0]), 'Listen')); root.append(pd); }
    if (s === 0 && !store.all().some(r => r.id.startsWith(l.id + '-'))) {
      const g = el('div', 'panel guide'); g.append(el('h3', '', '🧭 New to ' + l.name + '? Follow the path:'));
      const ol = el('ol', 'small'); ['🔤 Alphabet & sounds – the first lessons of A1', '📚 First words and phrases (listen with 🔊)', '📐 Grammar lessons – how sentences are built', '📖 Read short texts · ✍️ write · 🎙️ speak', '🎯 Pass the A1 test → A2 opens and your learner grows'].forEach(t => ol.append(el('li', '', t)));
      g.append(ol); root.append(g);
    }
    l.levels.forEach((lv, idx) => {
      const sec = el('div', 'panel' + (unlocked(l.id, idx) ? '' : ' locked'));
      const us = lv.units || [], open = unlocked(l.id, idx), t = testOf(l.id, lv.id);
      const done = us.filter(u => (doneOf(l.id, lv.id, u.id) || {}).done).length;
      const h = el('div', 'row'); h.append(el('span', 'lvtag', lv.id), el('h3', 'grow', lv.name + (t.passed ? ' ✓' : '')), el('span', 'small muted', us.length ? `${done}/${us.length} lessons` : 'coming soon'));
      sec.append(h);
      if (!open) {
        const prev = l.levels[idx - 1];
        sec.append(el('p', 'small', `🔒 Pass the ${prev.id} test to open ${lv.id}.`));
        if (us.length) sec.append(el('div', 'small muted', 'In this level: ' + us.map(u => u.title.replace(/^Grammar: /, '')).join(' · ')));
        else { const ul = el('ul', 'outline small'); (lv.outline || []).forEach(x => ul.append(el('li', '', x))); sec.append(ul); }
        root.append(sec); return;
      }
      if (us.length) {
        const sk = el('div', 'skills');
        const ctx = { root, store, speak: (x, slow) => speak(x, slow), back: levels, btn, norm, lang: l.id };
        const rd = ((l.read || {})[lv.id] || []), rdDone = rd.filter(x => (store.get(`${l.id}-${lv.id}-read-${x.id}`) || {}).done).length;
        const wr = store.get(`${l.id}-${lv.id}-write`) || {};
        if (rd.length) sk.append(btn(`📖 Reading ${rdDone}/${rd.length}`, 'sm', () => LGS.reading(l.id, lv.id, ctx)));
        if (((l.write || {})[lv.id] || []).length) sk.append(btn(`✍️ Writing ${wr.done ? '✓' : ''}`, 'sm', () => LGS.writing(l.id, lv.id, ctx)));
        const spk = el('a', 'btn sm', '🎙️ Speaking'); spk.href = `../speak/?lang=${l.id}&level=${lv.id}`; sk.append(spk);
        sk.append(btn(t.passed ? `🎯 Test ✓ ${t.best} %` : `🎯 ${lv.id} level test`, t.passed ? 'sm' : 'sm primary', () => LGT.run(l.id, lv.id, testCtx())));
        sec.append(sk);
        const g = el('div', 'units');
        us.forEach(u => {
          const r = doneOf(l.id, lv.id, u.id) || {};
          const b = el('button', 'unit' + (r.done ? ' done' : '') + (u.kind === 'grammar' ? ' gram' : '')); b.type = 'button';
          b.append(el('div', 'uicon', u.icon), el('div', 'uname', u.title.replace(/^Grammar: /, '')), el('div', 'small muted', r.done ? `✓ best ${r.best} %` : u.kind === 'grammar' ? 'grammar' : `${u.items.length} ${/alphabet|tones|hira|kata|vowel|consonant/.test(u.id) ? 'signs' : 'words'}`));
          b.onclick = () => learn(lv, u);
          g.append(b);
        });
        sec.append(g);
      } else {
        const ul = el('ul', 'outline small'); (lv.outline || []).forEach(x => ul.append(el('li', '', x))); sec.append(ul);
        sec.append(el('p', 'small muted', 'These lessons will be built together, step by step.'));
      }
      root.append(sec);
    });
  }
  const testCtx = () => ({ root, store, speak: (x, slow) => speak(x, slow), canSpeak, back: levels, btn, norm, stripTones, stages: STAGES, stageOf: () => stageOf(view.lang) });

  /* ------------------------------ learn ------------------------------ */
  function learn(lv, u) {
    if (u.kind === 'grammar') return grammar(lv, u);
    const l = L(); let i = 0;
    const step = () => {
      root.textContent = '';
      const top = el('div', 'row'); top.append(btn('‹ Back', 'sm', levels), el('h2', 'grow lt', `${u.icon} ${u.title}`), el('span', 'small muted', `${lv.id} · learn ${i + 1}/${u.items.length}`)); root.append(top);
      if (i === 0) root.append(el('div', 'tip', '💡 ' + u.tip));
      const it = u.items[i];
      const card = el('div', 'wcard');
      card.append(el('div', 'ww', it[0]));
      if (it[2]) card.append(el('div', 'tr', it[2]));
      card.append(el('div', 'wm', it[1]));
      const sp = btn('🔊 Listen', '', () => speak(it[0])); if (!canSpeak()) sp.title = `Needs a ${l.name} voice on this device`;
      card.append(sp, btn('🐢', 'sm', () => speak(it[0], true), 'Slowly')); root.append(card);
      const nav = el('div', 'row'); nav.append(btn('‹', '', () => { if (i > 0) { i--; step(); } }, 'Previous'), el('span', 'grow'));
      if (i < u.items.length - 1) nav.append(btn('Next ›', 'primary', () => { i++; step(); if (window.SND) SND.play('flip'); }));
      else nav.append(btn('✏️ Practice', 'primary', () => practice(lv, u)));
      root.append(nav);
      const extra = el('div', 'row'); extra.append(btn('Skip to practice', 'sm', () => practice(lv, u)), btn('🗂️ To flashcards', 'sm', () => toFlash(lv, u))); root.append(extra);
      if (canSpeak()) speak(it[0]);
    };
    step();
  }

  function grammar(lv, u) {
    root.textContent = '';
    const top = el('div', 'row'); top.append(btn('‹ Back', 'sm', levels), el('h2', 'grow lt', `${u.icon} ${u.title}`), el('span', 'small muted', lv.id)); root.append(top);
    root.append(el('div', 'tip', '💡 ' + u.tip));
    const p = el('div', 'panel gexp'); u.explain.forEach(t => p.append(el('p', '', t))); root.append(p);
    const ex = el('div', 'panel'); ex.append(el('h3', '', 'Examples'));
    u.items.forEach(it => { const r = el('div', 'exr'); const t = el('div', 'grow'); t.append(el('div', 'st', it[0])); if (it[2]) t.append(el('div', 'tr small', it[2])); t.append(el('div', 'small muted', it[1])); r.append(t, btn('🔊', 'sm', () => speak(it[0]), 'Listen')); ex.append(r); });
    root.append(ex);
    root.append(btn('✏️ Practise this grammar', 'primary big', () => practice(lv, u)));
  }

  /* ------------------------------ practice ------------------------------ */
  function practice(lv, u) {
    const l = L(), items = u.items;
    let qs;
    if (u.kind === 'grammar') {
      qs = shuffle(u.ex.map(e => ({ k: 'fill', e }))).concat(shuffle(items).slice(0, Math.max(0, 6 - u.ex.length)).map(it => ({ k: 'meaning', it, opts: shuffle([it].concat(shuffle(items.filter(x => x !== it)).slice(0, 2))) })));
    } else {
      const typable = items.filter(it => !/[–…/()]/.test(it[0]) && it[0].length <= 24);
      const kinds = ['meaning', 'word', 'meaning', 'word'].concat(typable.length ? ['type', 'type'] : []).concat(canSpeak() ? ['listen', 'listen'] : ['meaning', 'word']);
      qs = shuffle(kinds).slice(0, 8).map(k => {
        const pool = k === 'type' ? typable : items;
        const it = pool[Math.floor(Math.random() * pool.length)];
        return { k, it, opts: shuffle([it].concat(shuffle(items.filter(x => x !== it)).slice(0, 3))) };
      });
    }
    let n = 0, right = 0;
    const step = () => {
      root.textContent = '';
      if (n >= qs.length) return finish();
      const q = qs[n];
      const top = el('div', 'row'); top.append(btn('‹ Stop', 'sm', levels), el('span', 'grow muted small', `${u.title} · question ${n + 1}/${qs.length}`), el('span', 'small', `✓ ${right}`)); root.append(top);
      const bar = el('div', 'bar'); const f = el('div'); f.style.width = (n / qs.length * 100) + '%'; bar.append(f); root.append(bar);
      const card = el('div', 'panel');
      const after = (ok, answerText) => {
        if (ok) right++;
        if (window.SND) SND.play(ok ? 'right' : 'wrong');
        card.append(el('div', 'fb ' + (ok ? 'ok' : 'bad'), ok ? '✓ Right!' : `✗ ${answerText}`));
        card.append(btn('Continue ›', 'primary', () => { n++; step(); }));
      };
      const choose = (opts, show, isRight, answerText) => {
        opts.forEach(o => {
          const b = el('button', 'opt', show(o)); b.type = 'button'; if (isRight(o)) b.dataset.ok = '1';   // (marks the right one for the automatic tests)
          b.onclick = () => { if (card.dataset.done) return; card.dataset.done = '1'; const ok = isRight(o); b.classList.add(ok ? 'right' : 'wrong'); card.querySelector('.opt[data-ok="1"]').classList.add('right'); after(ok, answerText); };
          card.append(b);
        });
      };
      const ans = it => `${it[0]}${it[2] ? ' (' + it[2] + ')' : ''} = ${it[1]}`;
      if (q.k === 'fill') { const e = q.e; card.append(el('div', 'small muted', 'Choose the right word'), el('div', 'qw small-q', e.s), el('div', 'small muted', e.en)); choose(shuffle(e.o.map((o, i) => ({ o, i }))), x => x.o, x => x.i === e.a, e.s.replace('___', e.o[e.a])); }
      if (q.k === 'meaning') { card.append(el('div', 'small muted', 'What does this mean?'), el('div', 'qw', q.it[0])); if (q.it[2]) card.append(el('div', 'tr', q.it[2])); choose(q.opts, o => o[1], o => o === q.it, ans(q.it)); }
      if (q.k === 'word') { card.append(el('div', 'small muted', `Which is it in ${l.name}?`), el('div', 'qw small-q', q.it[1])); choose(q.opts, o => o[0] + (o[2] ? `  (${o[2]})` : ''), o => o === q.it, ans(q.it)); }
      if (q.k === 'listen') { card.append(el('div', 'small muted', 'Listen and pick the meaning'), btn('🔊 Play again', '', () => speak(q.it[0]))); setTimeout(() => speak(q.it[0]), 200); choose(q.opts, o => o[1], o => o === q.it, ans(q.it)); }
      if (q.k === 'type') {
        card.append(el('div', 'small muted', `Type it in ${l.name}${l.translit ? ' (Latin letters are fine)' : ''}`), el('div', 'qw small-q', q.it[1]));
        const i = el('input', 'tinput'); i.dataset.a = q.it[2] || q.it[0]; i.autocomplete = 'off'; i.setAttribute('autocapitalize', 'off'); i.setAttribute('aria-label', 'Your answer'); card.append(i);
        const keys = { no: ['æ', 'ø', 'å'], de: ['ä', 'ö', 'ü', 'ß'], fr: ['é', 'è', 'ê', 'à', 'ç'] }[l.id];
        if (keys) { const k = el('div', 'row'); keys.forEach(ch => k.append(btn(ch, 'sm', () => { i.value += ch; i.focus(); }))); card.append(k); }
        const check = () => { if (card.dataset.done) return; card.dataset.done = '1'; const a = norm(i.value); const ok = [q.it[0], q.it[2]].filter(Boolean).flatMap(x => x.split('/')).some(x => norm(x) === a || (l.translit && norm(stripTones(x)) === norm(stripTones(a)))); i.classList.add(ok ? 'right' : 'wrong'); after(ok, ans(q.it)); };
        i.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
        card.append(btn('Check', 'primary', check)); setTimeout(() => i.focus(), 50);
      }
      root.append(card);
    };
    const finish = () => {
      const score = Math.round(right / qs.length * 100), passed = score >= 70, id = pid(l.id, lv.id, u.id);
      const r = Object.assign({ id, lang: l.id, level: lv.id, unit: u.id, best: 0, done: false, times: 0 }, store.get(id) || {});
      const first = passed && !r.done;
      r.best = Math.max(r.best, score); r.done = r.done || passed; r.times++; r.at = Date.now();
      store.put(r); savePct();
      if (passed) HUB.activity.add('lang');
      if (window.SND) SND.play(passed ? 'win' : 'lose');
      root.textContent = '';
      const p = el('div', 'panel endp');
      p.append(el('div', 'big-t', passed ? '🎉' : '💪'), el('h2', '', `${score} %`), el('p', '', passed ? `Lesson done! +20 XP${first ? ' – ⭐ new lesson checked off' : ''}.` : 'Almost – 70 % finishes the lesson. Look at it once more and try again.'));
      const lvObj = l.levels.find(x => x.id === lv.id), allDone = (lvObj.units || []).every(x => (doneOf(l.id, lv.id, x.id) || {}).done);
      if (allDone && !testOf(l.id, lv.id).passed) p.append(el('p', 'small', `🎯 All ${lv.id} lessons done – take the level test to move up!`));
      const row = el('div', 'row center'); row.append(btn('↻ Practice again', passed ? '' : 'primary', () => practice(lv, u)), btn('Back to lessons', passed ? 'primary' : '', levels));
      if (u.kind !== 'grammar') row.append(btn('🗂️ To flashcards', '', () => toFlash(lv, u)));
      p.append(row); root.append(p);
    };
    step();
  }

  function toFlash(lv, u) {
    const l = L(), deck = `${l.name} ${lv.id}`;
    const have = new Set(FL.cards().filter(c => c.src && c.src.lang === l.id).map(c => c.src.w));
    let n = 0;
    u.items.forEach(it => { const w = `${lv.id}:${u.id}:${it[0]}`; if (have.has(w)) return; FL.store.put({ deck, front: it[0] + (it[2] ? `\n(${it[2]})` : ''), back: it[1], src: { lang: l.id, w }, due: Date.now(), ivl: 0, ease: 2.5, reps: 0, lapses: 0 }); n++; });
    HUB.toast(n ? `${n} cards added to Flashcards (deck “${deck}”)` : 'These words are already in Flashcards');
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { savePct(); });
  store.syncNow();
  savePct();
  if (view.lang && LANGS[view.lang]) levels(); else home();
  window.LG = { norm, pct, stageOf, unlocked, wordOfDay, langXp };
})();
