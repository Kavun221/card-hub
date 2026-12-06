/*
 * ============================================================================
 *  lg-app.js – Languages card (load last)
 * ============================================================================
 *  Course data: window.LANGS (lg-no.js Norwegian, lg-ta.js Tamil). Levels follow the European
 *  scale: A1 Beginner · A2 Elementary · B1 Intermediate · B2 Upper intermediate · C1 Advanced ·
 *  C2 Fluent. A level has UNITS (lessons) – or, for now, an OUTLINE of what comes later.
 *
 *  A lesson = two steps
 *    1. Learn     each word/phrase as a card: the language, the meaning, the pronunciation
 *                 (Tamil in Latin letters) and 🔊 (the device's own voice, if it has one)
 *    2. Practice  8 questions, mixed: pick the meaning · pick the word · type it · listen
 *                 (≥ 70 % = lesson done). Typing Tamil: Latin letters are fine.
 *  Progress (synced: languages/progress.json): { id: '<lang>-<level>-<unit>', lang, level, unit, best, done, times, at }
 *  A finished lesson gives 20 XP (HUB.activity 'lang'). "🗂️ To flashcards" puts the words of a
 *  lesson in Flashcards (deck "Norwegian A1" …) for spaced repetition.
 *  hub:langPct { no: %, ta: % } = lessons done, read by the Skill map.
 *
 *  Each level also has 📖 Reading and ✍️ Writing (lg-skills.js) and 🎙️ Speaking (the Speaking card).
 *  ADD A LANGUAGE: copy lg-no.js, change id/name/tts and the words, load it in index.html.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('languages');
  const store = HUB.records('lang', 'languages/progress.json');
  const root = $('#lg');
  let view = { lang: HUB.store.get('langLast', '') || null, level: null };
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const L = () => LANGS[view.lang];
  const pid = (lang, lv, u) => `${lang}-${lv}-${u}`;
  const units = lang => LANGS[lang].levels.flatMap(lv => (lv.units || []).map(u => ({ lv, u })));
  // (reading/writing progress is in the same list, with ids like no-B1-read-<text> / no-B1-write)
  const doneOf = (lang, lv, u) => store.get(pid(lang, lv, u));
  const pct = lang => { const all = units(lang); return all.length ? Math.round(all.filter(x => (doneOf(lang, x.lv.id, x.u.id) || {}).done).length / all.length * 100) : 0; };
  const savePct = () => { const o = {}; Object.keys(LANGS).forEach(k => { o[k] = pct(k); }); HUB.store.set('langPct', o); };

  /* ------------------------------ speech ------------------------------ */
  const voiceFor = code => (window.speechSynthesis ? speechSynthesis.getVoices() : []).find(v => v.lang && v.lang.toLowerCase().startsWith(code.toLowerCase().slice(0, 2)));
  const canSpeak = () => !!(window.speechSynthesis && voiceFor(L().tts));
  function speak(text, slow) {
    if (!window.speechSynthesis) return HUB.toast('This browser cannot speak');
    const v = voiceFor(L().tts);
    if (!v) return HUB.toast(`No ${L().name} voice on this device – add one in the system language settings`);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/…/g, '').replace(/\s[–/]\s.*$/, ''));
    u.voice = v; u.lang = v.lang; u.rate = slow ? 0.6 : 0.85; speechSynthesis.speak(u);
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { if (view.lesson) return; };

  /* ------------------------------ screens ------------------------------ */
  function home() {
    view = { lang: null, level: null }; HUB.store.set('langLast', '');
    root.textContent = '';
    root.append(el('p', 'muted', 'Pick a language. Every course goes from beginner (A1) to fluent (C2) – start at the beginning or jump to your level.'));
    const grid = el('div', 'langs');
    Object.values(LANGS).forEach(l => {
      const c = el('button', 'lcard'); c.type = 'button';
      const p = pct(l.id), bar = el('div', 'bar'); const f = el('div'); f.style.width = p + '%'; bar.append(f);
      c.append(el('div', 'lflag', l.flag), el('div', 'lname', l.name), el('div', 'small muted', l.native), bar, el('div', 'small muted', `${p} % of the lessons done`));
      c.onclick = () => { view.lang = l.id; HUB.store.set('langLast', l.id); levels(); };
      grid.append(c);
    });
    root.append(grid);
    root.append(el('p', 'muted small', 'More levels and lessons are added step by step. Ideas for what to learn next are welcome!'));
  }

  function phraseOfDay(l) {
    const all = l.levels.flatMap(lv => (lv.units || []).flatMap(u => u.items)), d = new Date();
    return all[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % all.length];
  }

  function levels() {
    const l = L(); root.textContent = '';
    const top = el('div', 'row'); top.append(btn('‹ Languages', 'sm', home), el('h2', 'grow lt', `${l.flag} ${l.name}`)); root.append(top);
    const p = phraseOfDay(l);
    const pd = el('div', 'panel pod'); pd.append(el('div', 'small muted', 'Phrase of the day'), el('div', 'podw', p[0]));
    if (p[2]) pd.append(el('div', 'tr', p[2]));
    pd.append(el('div', '', p[1]), btn('🔊', 'sm', () => speak(p[0]))); root.append(pd);
    l.levels.forEach(lv => {
      const sec = el('div', 'panel');
      const us = lv.units || [];
      const done = us.filter(u => (doneOf(l.id, lv.id, u.id) || {}).done).length;
      const h = el('div', 'row'); h.append(el('span', 'lvtag', lv.id), el('h3', 'grow', lv.name), el('span', 'small muted', us.length ? `${done}/${us.length} lessons` : 'coming soon'));
      sec.append(h);
      if (us.length) {
        // skills for this level: reading, writing (lg-skills.js) and speaking (the Speaking card)
        const sk = el('div', 'skills');
        const ctx = { root, store, speak: (t, slow) => speak(t, slow), back: levels, btn, norm };
        const rd = ((l.read || {})[lv.id] || []), rdDone = rd.filter(t => (store.get(`${l.id}-${lv.id}-read-${t.id}`) || {}).done).length;
        const wr = store.get(`${l.id}-${lv.id}-write`) || {};
        sk.append(btn(`📖 Reading ${rd.length ? rdDone + '/' + rd.length : ''}`, 'sm', () => LGS.reading(l.id, lv.id, ctx)), btn(`✍️ Writing ${wr.done ? '✓' : ''}`, 'sm', () => LGS.writing(l.id, lv.id, ctx)));
        const spk = el('a', 'btn sm', '🎙️ Speaking'); spk.href = `../speak/?lang=${l.id}&level=${lv.id}`; sk.append(spk);
        sec.append(sk);
        const g = el('div', 'units');
        us.forEach(u => {
          const r = doneOf(l.id, lv.id, u.id) || {};
          const b = el('button', 'unit' + (r.done ? ' done' : '')); b.type = 'button';
          b.append(el('div', 'uicon', u.icon), el('div', 'uname', u.title), el('div', 'small muted', r.done ? `✓ best ${r.best} %` : `${u.items.length} words`));
          b.onclick = () => learn(lv, u);
          g.append(b);
        });
        sec.append(g);
      } else {
        const ul = el('ul', 'outline small'); (lv.outline || []).forEach(t => ul.append(el('li', '', t))); sec.append(ul);
        sec.append(el('p', 'small muted', 'These lessons will be built together, step by step.'));
      }
      root.append(sec);
    });
  }

  function learn(lv, u) {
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
      card.append(sp); root.append(card);
      const nav = el('div', 'row'); nav.append(btn('‹', '', () => { if (i > 0) { i--; step(); } }), el('span', 'grow'));
      if (i < u.items.length - 1) nav.append(btn('Next ›', 'primary', () => { i++; step(); if (window.SND) SND.play('flip'); }));
      else nav.append(btn('✏️ Practice', 'primary', () => practice(lv, u)));
      root.append(nav);
      const extra = el('div', 'row'); extra.append(btn('Skip to practice', 'sm', () => practice(lv, u)), btn('🗂️ To flashcards', 'sm', () => toFlash(lv, u))); root.append(extra);
      if (canSpeak()) speak(it[0]);
    };
    step();
  }

  const norm = s => String(s).toLowerCase().replace(/[.,!?¿¡'’"]/g, '').replace(/\s+/g, ' ').trim();
  function practice(lv, u) {
    const l = L(), items = u.items;
    const typable = items.filter(it => !/[–…/()]/.test(it[0]) && it[0].length <= 24);
    const kinds = ['meaning', 'word', 'meaning', 'word'].concat(typable.length ? ['type', 'type'] : []).concat(canSpeak() ? ['listen', 'listen'] : ['meaning', 'word']);
    const qs = shuffle(kinds).slice(0, 8).map(k => {
      const pool = k === 'type' ? typable : items;
      const it = pool[Math.floor(Math.random() * pool.length)];
      const wrong = shuffle(items.filter(x => x !== it)).slice(0, 3);
      return { k, it, opts: shuffle([it].concat(wrong)) };
    });
    let n = 0, right = 0;
    const step = () => {
      root.textContent = '';
      if (n >= qs.length) return finish();
      const q = qs[n];
      const top = el('div', 'row'); top.append(btn('‹ Stop', 'sm', levels), el('span', 'grow muted small', `${u.title} · question ${n + 1}/${qs.length}`), el('span', 'small', `✓ ${right}`)); root.append(top);
      const bar = el('div', 'bar'); const f = el('div'); f.style.width = (n / qs.length * 100) + '%'; bar.append(f); root.append(bar);
      const card = el('div', 'panel');
      const after = ok => {
        if (ok) right++;
        if (window.SND) SND.play(ok ? 'right' : 'wrong');
        card.append(el('div', 'fb ' + (ok ? 'ok' : 'bad'), ok ? '✓ Right!' : `✗ ${q.it[0]}${q.it[2] ? ' (' + q.it[2] + ')' : ''} = ${q.it[1]}`));
        card.append(btn('Continue ›', 'primary', () => { n++; step(); }));
      };
      const choose = (label, show) => {
        q.opts.forEach(o => {
          const b = el('button', 'opt', show(o)); b.type = 'button'; if (o === q.it) b.dataset.ok = '1';   // (marks the right one for the automatic tests)
          b.onclick = () => { if (card.dataset.done) return; card.dataset.done = '1'; const ok = o === q.it; b.classList.add(ok ? 'right' : 'wrong'); [...card.querySelectorAll('.opt')].forEach((x, k) => { if (q.opts[k] === q.it) x.classList.add('right'); }); after(ok); };
          card.append(b);
        });
      };
      if (q.k === 'meaning') { card.append(el('div', 'small muted', 'What does this mean?'), el('div', 'qw', q.it[0])); if (q.it[2]) card.append(el('div', 'tr', q.it[2])); choose('', o => o[1]); }
      if (q.k === 'word') { card.append(el('div', 'small muted', `How do you say this in ${l.name}?`), el('div', 'qw small-q', q.it[1])); choose('', o => o[0] + (o[2] ? `  (${o[2]})` : '')); }
      if (q.k === 'listen') { card.append(el('div', 'small muted', 'Listen and pick the meaning'), btn('🔊 Play again', '', () => speak(q.it[0]))); setTimeout(() => speak(q.it[0]), 200); choose('', o => o[1]); }
      if (q.k === 'type') {
        card.append(el('div', 'small muted', `Type it in ${l.name}${l.translit ? ' (Latin letters are fine)' : ''}`), el('div', 'qw small-q', q.it[1]));
        const i = el('input', 'tinput'); i.dataset.a = q.it[2] || q.it[0]; i.autocomplete = 'off'; i.setAttribute('autocapitalize', 'off'); i.setAttribute('aria-label', 'Your answer'); card.append(i);
        if (!l.translit) { const keys = el('div', 'row'); ['æ', 'ø', 'å'].forEach(ch => keys.append(btn(ch, 'sm', () => { i.value += ch; i.focus(); }))); card.append(keys); }
        const check = () => { if (card.dataset.done) return; card.dataset.done = '1'; const a = norm(i.value); const ok = [q.it[0], q.it[2]].filter(Boolean).flatMap(x => x.split('/')).some(x => norm(x) === a); i.classList.add(ok ? 'right' : 'wrong'); after(ok); };
        i.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
        card.append(btn('Check', 'primary', check)); setTimeout(() => i.focus(), 50);
      }
      root.append(card);
    };
    const finish = () => {
      const score = Math.round(right / qs.length * 100), passed = score >= 70, id = pid(l.id, lv.id, u.id);
      const r = Object.assign({ id, lang: l.id, level: lv.id, unit: u.id, best: 0, done: false, times: 0 }, store.get(id) || {});
      r.best = Math.max(r.best, score); r.done = r.done || passed; r.times++; r.at = Date.now();
      store.put(r); savePct();
      if (passed) HUB.activity.add('lang');
      if (window.SND) SND.play(passed ? 'win' : 'lose');
      root.textContent = '';
      const p = el('div', 'panel endp');
      p.append(el('div', 'big-t', passed ? '🎉' : '💪'), el('h2', '', `${score} %`), el('p', '', passed ? `Lesson done! +20 XP. ${u.title} is checked off.` : 'Almost – 70 % finishes the lesson. Look at the words once more and try again.'));
      const row = el('div', 'row center'); row.append(btn('↻ Practice again', passed ? '' : 'primary', () => practice(lv, u)), btn('Back to lessons', passed ? 'primary' : '', levels), btn('🗂️ To flashcards', '', () => toFlash(lv, u)));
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
  window.LG = { norm, pct };
})();
