/*
 * ============================================================================
 *  sk-app.js – Speaking practice card (load last)
 * ============================================================================
 *  💬 Conversation  Card Hub asks a question in Norwegian or Tamil (read out loud), shows answers
 *                   you can say (🔊 / 🐢 slow), you tap 🎙️ and say one. You get feedback per word
 *                   (green = right, yellow = almost, red = missing), a score and what it heard.
 *                   "Answer in my own words" checks that your answer fits the question instead.
 *                   After every try the coach adapts (sk-engine.js): good → harder questions,
 *                   difficult → easier ones; your level (A1–B2) moves with you.
 *  🔁 Tricky words  the words you often miss, to practise one by one.
 *  🎭 Role play     small conversations in real situations (sk-roleplay.js): café, doctor, shop,
 *                   job interview … – their lines are read out loud, you answer by voice.
 *  📖 Read aloud    a reading text from the Languages card, sentence by sentence.
 *  🎧 Listening     you HEAR a sentence (🔊 / 🐢 slow / ↻ again) and type what you heard – or, for
 *                   Tamil, Chinese and Japanese, pick it from 4 choices. Words are marked right /
 *                   almost / missing. 5 right in a row → the sentences get longer (Lv 1–5).
 *  🗣 Shadowing     the voice says a sentence and you repeat it RIGHT AFTER (the microphone opens by
 *                   itself when the voice stops) – then the usual word-by-word feedback.
 *  No speech recognition in this browser → 🎙️ records you instead: listen to yourself next to
 *  the model and rate it (😕 / 🙂 / 😃) – the coach adapts from that.
 *  Languages: Norwegian, Tamil, German, French, Mandarin, Japanese (Chinese/Japanese scored per character).
 *  URL options: ?lang=no|ta|de|fr|zh|ja  &level=A1..B2 (start there)  &read=B1.textId (open a text)
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('speak');
  const root = $('#sk');
  const P = new URLSearchParams(location.search);
  const LANG = { no: { code: 'nb-NO', name: 'Norwegian', flag: '🇳🇴' }, ta: { code: 'ta-IN', name: 'Tamil', flag: '🇮🇳' }, de: { code: 'de-DE', name: 'German', flag: '🇩🇪' }, fr: { code: 'fr-FR', name: 'French', flag: '🇫🇷' }, zh: { code: 'zh-CN', name: 'Mandarin', flag: '🇨🇳' }, ja: { code: 'ja-JP', name: 'Japanese', flag: '🇯🇵' } };
  let lang = LANG[P.get('lang')] ? P.get('lang') : (HUB.store.get('speakLang', 'no') || 'no');
  let mode = P.get('read') ? 'read' : 'talk', prompt = null, target = 0, free = false, busy = false;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const myName = () => HUB.store.get('speakName', '') || String((window.SITE_CONFIG || {}).ownerName || '').replace(/^(mr|mrs|ms|dr)\.?\s+/i, '') || 'Alex';
  const textOf = s => (Array.isArray(s) ? s[0] : s).replace('{name}', myName());
  const trOf = s => (Array.isArray(s) ? s[1] || '' : '').replace('{name}', myName());
  /** all accepted spellings of a suggestion (Japanese: kana and kanji …) */
  const variants = s => [Array.isArray(s) ? s[0] : s].concat(Array.isArray(s) && Array.isArray(s[2]) ? s[2] : []).map(v => v.replace('{name}', '{name}'));
  let targetVariants = null;
  const C = () => LANG[lang].code;

  if (P.get('level') && SK.START[P.get('level')]) {
    const st = SK.state(lang);
    if (SK.levelOf(st.rating) !== P.get('level')) SK.setLevel(lang, P.get('level'));
  }

  function header() {
    const st = SK.state(lang), lv = SK.levelOf(st.rating);
    const top = el('div', 'sk-top');
    const langs = el('div', 'chips');
    Object.entries(LANG).forEach(([k, v]) => { const c = el('button', 'chip' + (k === lang ? ' on' : ''), `${v.flag} ${v.name}`); c.type = 'button'; c.onclick = () => { lang = k; HUB.store.set('speakLang', k); prompt = null; draw(); }; langs.append(c); });
    const lvBox = el('div', 'lvbox');
    const sel = el('select'); ['A1', 'A2', 'B1', 'B2'].forEach(l => sel.append(new Option(`Level ${l}`, l))); sel.value = lv; sel.setAttribute('aria-label', 'Level');
    sel.onchange = () => { SK.setLevel(lang, sel.value); prompt = null; HUB.toast(`Now practising at ${sel.value}`); draw(); };
    const lo = { A1: 1, A2: 3, B1: 5, B2: 7.5 }[lv], hi = { A1: 3, A2: 5, B1: 7.5, B2: 10 }[lv];
    const bar = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, (st.rating - lo) / (hi - lo) * 100) + '%'; bar.append(f);
    lvBox.append(sel, bar, el('span', 'small muted', `${st.n} ${st.n === 1 ? "try" : "tries"} · best ${st.best || 0} %`));
    top.append(langs, lvBox);
    root.append(top);
    const tabs = el('div', 'tabs');
    [['talk', '💬 Conversation'], ['role', '🎭 Role play'], ['words', `🔁 Tricky words ${Object.keys(st.weak).length ? '(' + Object.keys(st.weak).length + ')' : ''}`], ['read', '📖 Read aloud'], ['listen', '🎧 Listening'], ['shadow', '🗣 Shadowing']].forEach(([k, t]) => { const b = el('button', 'tab' + (mode === k ? ' on' : ''), t); b.type = 'button'; b.onclick = () => { mode = k; draw(); }; tabs.append(b); });
    root.append(tabs);
    if (!SK.canListen()) root.append(el('p', 'note', SK.canRecord() ? '🎙️ This browser can’t turn speech into text, so you will record yourself and compare with the model. (Chrome on PC/Android and Safari on iPhone can listen.)' : 'This browser can neither listen nor record – you can still listen to the questions and answers.'));
    if (!SK.canSay(C())) root.append(el('p', 'note', `🔈 No ${LANG[lang].name} voice on this device – add one in the system settings (Language / Speech) to hear the questions.`));
  }

  function draw() {
    root.textContent = '';
    header();
    if (mode === 'talk') talk();
    else if (mode === 'role') roleplay();
    else if (mode === 'words') words();
    else if (mode === 'listen') listening();
    else if (mode === 'shadow') shadowing();
    else read();
    root.append(el('p', 'muted small', 'Privacy: speech-to-text is done by your browser (Chrome uses Google, Safari uses Apple). Card Hub never stores your voice; recordings in record mode stay on this device and disappear when you leave.'));
  }

  /* ----------------------------- conversation ----------------------------- */
  function talk() {
    if (!prompt) { prompt = SK.pick(lang); target = 0; free = false; setTimeout(() => SK.say(prompt.q, C()), 300); }
    const p = prompt;
    const coach = el('div', 'bubble coach');
    coach.append(el('div', 'small muted', `Difficulty ${p.d} · ${SK.levelOf(p.d)}`), el('div', 'q', p.q));
    if (p.tr) coach.append(el('div', 'tr', p.tr));
    const en = el('div', 'small muted en', p.en); en.hidden = true; coach.append(en);
    const row = el('div', 'row'); row.append(btn('🔊', 'sm', () => SK.say(p.q, C()), 'Read the question'), btn('🐢', 'sm', () => SK.say(p.q, C(), true), 'Slowly'), btn('EN', 'sm', () => { en.hidden = !en.hidden; }, 'Show the English meaning'));
    coach.append(row); root.append(coach);
    const sug = el('div', 'panel'); sug.append(el('div', 'small muted', free ? 'Answer in your own words – ideas:' : 'You can say (tap one to choose):'));
    p.say.forEach((s, i) => {
      const c = el('div', 'sug' + (i === target && !free ? ' on' : ''));
      const t = el('div', 'grow'); t.append(el('div', 'st', textOf(s))); if (trOf(s)) t.append(el('div', 'tr small', trOf(s)));
      c.append(t, btn('🔊', 'sm', () => SK.say(textOf(s), C()), 'Listen'), btn('🐢', 'sm', () => SK.say(textOf(s), C(), true), 'Listen slowly'));
      t.onclick = () => { target = i; free = false; draw(); SK.say(textOf(s), C(), true); };
      sug.append(c);
    });
    const fr = el('label', 'tgl'); const fc = el('input'); fc.type = 'checkbox'; fc.checked = free; fc.onchange = () => { free = fc.checked; draw(); }; fr.append(fc, el('span', '', 'Answer in my own words'));
    sug.append(fr); root.append(sug);
    const out = el('div'); out.id = 'skOut';
    root.append(micArea(() => { targetVariants = free ? null : variants(p.say[target]); return free ? null : textOf(p.say[target]); }, res => feedback(out, res, p)), out);
    const nx = el('div', 'row center'); nx.append(btn('Skip ›', 'sm', () => { prompt = null; draw(); })); root.append(nx);
  }

  /* ------------------------------ 🎧 listening ------------------------------ */
  // sentences come from the conversation prompts' suggestions; the level picks shorter or longer ones
  let ls = null;
  const PICK_ONLY = ['ta', 'zh', 'ja'];
  function sentencePool() { const out = []; for (let i = 0; i < 25; i++) { const p = SK.pick(lang); (p.say || []).forEach(x => { const t = textOf(x); if (!out.some(o => o.t === t)) out.push({ t, tr: trOf(x) || p.en || '' }); }); } return out; }
  function listening() {
    const L = HUB.store.get('listenLv', {}) || {}, lv = L[lang] || 1;
    if (!ls || ls.lang !== lang) {
      const pool = sentencePool().sort((a, b) => a.t.length - b.t.length), n = pool.length;
      const band = pool.slice(Math.floor((lv - 1) / 5 * n * 0.8), Math.max(4, Math.floor(lv / 5 * n)));
      const cur = band[Math.floor(Math.random() * band.length)] || pool[0];
      const others = pool.filter(x => x.t !== cur.t).sort(() => Math.random() - 0.5).slice(0, 3);
      ls = { lang, cur, choices: [cur].concat(others).sort(() => Math.random() - 0.5), done: false };
      setTimeout(() => SK.say(cur.t, C()), 300);
    }
    const p = el('div', 'panel lsn');
    p.append(el('div', 'small muted', `🎧 Level ${lv} / 5 · ${L[lang + ':streak'] || 0} right in a row`));
    const r = el('div', 'row center');
    r.append(btn('🔊 Play', 'primary', () => SK.say(ls.cur.t, C())), btn('🐢 Slowly', '', () => SK.say(ls.cur.t, C(), true)));
    p.append(r);
    const out = el('div', 'lsn-out');
    const check = typed => {
      if (ls.done) return; ls.done = true;
      const res = SK.compare(ls.cur.t, [{ text: typed, conf: 1 }], lang, myName());
      const ok = res.score >= 85, L2 = HUB.store.get('listenLv', {}) || {};
      L2[lang + ':streak'] = ok ? (L2[lang + ':streak'] || 0) + 1 : 0;
      if (ok && L2[lang + ':streak'] >= 5 && (L2[lang] || 1) < 5) { L2[lang] = (L2[lang] || 1) + 1; L2[lang + ':streak'] = 0; HUB.toast(`⬆ Listening level ${L2[lang]}`); }
      HUB.store.set('listenLv', L2);
      if (ok) HUB.activity.add('listen');
      out.textContent = '';
      out.append(el('div', 'score ' + (ok ? 'ok' : res.score >= 60 ? 'mid' : 'bad'), res.score + '%'));
      const ws = el('div', 'words'); res.words.forEach(x => { const sp = el('span', 'w ' + x.ok, x.w); sp.onclick = () => SK.say(x.w, C(), true); ws.append(sp); }); out.append(ws);
      out.append(el('div', 'st', '✓ ' + ls.cur.t)); if (ls.cur.tr) out.append(el('div', 'tr small', ls.cur.tr));
      if (window.SND) SND.play(ok ? 'right' : 'wrong');
      out.append(btn('Next sentence ›', 'primary', () => { ls = null; draw(); }));
    };
    if (PICK_ONLY.includes(lang) && !HUB.store.get('listenType', false)) {
      p.append(el('div', 'small muted', 'Which sentence did you hear?'));
      ls.choices.forEach(c => { const b = btn(c.t, 'opt', () => { b.classList.add(c.t === ls.cur.t ? 'right' : 'wrong'); check(c.t); }); p.append(b); });
      p.append(btn('⌨ I want to type instead', 'sm', () => { HUB.store.set('listenType', true); draw(); }));
    } else {
      const inp = el('input', 'grow'); inp.placeholder = 'Type what you heard…'; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.lang = C(); inp.setAttribute('aria-label', 'What you heard');
      inp.onkeydown = e => { if (e.key === 'Enter') check(inp.value); };
      const rr = el('div', 'row'); rr.append(inp, btn('✓ Check', 'primary', () => check(inp.value)));
      p.append(rr);
      if (lang === 'no') { const k = el('div', 'row'); ['æ', 'ø', 'å'].forEach(ch => k.append(btn(ch, 'sm', () => { inp.value += ch; inp.focus(); }))); p.append(k); }
      if (lang === 'de') { const k = el('div', 'row'); ['ä', 'ö', 'ü', 'ß'].forEach(ch => k.append(btn(ch, 'sm', () => { inp.value += ch; inp.focus(); }))); p.append(k); }
      if (lang === 'fr') { const k = el('div', 'row'); ['é', 'è', 'ê', 'à', 'ç', 'ù'].forEach(ch => k.append(btn(ch, 'sm', () => { inp.value += ch; inp.focus(); }))); p.append(k); }
      if (PICK_ONLY.includes(lang)) p.append(btn('☰ Choices instead', 'sm', () => { HUB.store.set('listenType', false); draw(); }));
      setTimeout(() => inp.focus({ preventScroll: true }), 50);
    }
    p.append(btn('👁 Show the sentence', 'sm', () => check('')));
    root.append(p, out);
  }

  /* ------------------------------ 🗣 shadowing ------------------------------ */
  let sh = null;
  function shadowing() {
    if (!sh || sh.lang !== lang) { const pool = sentencePool(); sh = { lang, cur: pool[Math.floor(Math.random() * pool.length)], show: true }; }
    const p = el('div', 'panel shd');
    p.append(el('div', 'small muted', '🗣 Listen, then repeat straight away – try to copy the rhythm and the melody, not only the words.'));
    const txt = el('div', 'st big-st', sh.cur.t); txt.hidden = !sh.show; p.append(txt);
    if (sh.cur.tr && sh.show) p.append(el('div', 'tr small', sh.cur.tr));
    const out = el('div');
    const go = async slow => {
      HUB.voice.stop(); out.textContent = '';
      const lab = el('div', 'small muted', '🔊 Listen…'); out.append(lab);
      await SK.say(sh.cur.t, C(), slow);
      if (!SK.canListen()) { lab.textContent = 'Now repeat it out loud (this browser can’t listen – use 🎙️ below to record).'; return; }
      lab.textContent = '🎙️ Your turn – repeat now!';
      try { const heard = await SK.listen(C(), 7000); HUB.activity.add('shadow'); feedback(out, { heard, target: sh.cur.t }, { q: sh.cur.t, d: 3, say: [sh.cur.t] }, () => { sh = null; draw(); }); }
      catch (e) { lab.textContent = e.message; }
    };
    const r = el('div', 'row center'); r.append(btn('▶ Play & repeat', 'primary', () => go(false)), btn('🐢 Slow & repeat', '', () => go(true)), btn(sh.show ? '🙈 Hide text' : '👁 Show text', 'sm', () => { sh.show = !sh.show; draw(); }));
    p.append(r);
    root.append(p);
    if (!SK.canListen()) root.append(micArea(() => sh.cur.t, res => feedback(out, res, { q: sh.cur.t, d: 3, say: [sh.cur.t] }, () => { sh = null; draw(); })));
    root.append(out, (() => { const nx = el('div', 'row center'); nx.append(btn('Another sentence ›', 'sm', () => { sh = null; draw(); })); return nx; })());
  }

  /** the big microphone button: listen (or record) → callback with the result */
  function micArea(getTarget, done) {
    const box = el('div', 'micbox');
    const mic = el('button', 'mic', '🎙️'); mic.type = 'button'; mic.setAttribute('aria-label', 'Tap and speak');
    const lab = el('div', 'small muted', SK.canListen() ? 'Tap and speak' : 'Tap to record, tap again to stop');
    let rec = null;
    mic.onclick = async () => {
      if (window.SND) SND.unlock();
      if (SK.canListen()) {
        if (busy) { SK.stop(); return; }
        busy = true; mic.classList.add('live'); lab.textContent = 'Listening… speak now';
        HUB.voice.stop();
        try { const heard = await SK.listen(C()); done({ heard, target: getTarget() }); }
        catch (e) { HUB.toast(e.message); }
        busy = false; mic.classList.remove('live'); lab.textContent = 'Tap and speak';
      } else if (SK.canRecord()) {
        if (!rec) { try { rec = await SK.record(); mic.classList.add('live'); lab.textContent = 'Recording… tap to stop'; } catch { HUB.toast('Microphone not allowed'); } }
        else { const blob = await rec.stop(); rec = null; mic.classList.remove('live'); lab.textContent = 'Tap to record again'; done({ blob, target: getTarget() }); }
      } else HUB.toast('This browser can’t use the microphone');
    };
    box.append(mic, lab);
    return box;
  }

  function feedback(out, r, p, onNext) {
    out.textContent = '';
    const card = el('div', 'panel fbk');
    let res;
    if (r.blob) {                                         // record mode: listen + rate yourself
      const a = el('audio'); a.controls = true; a.src = URL.createObjectURL(r.blob);
      card.append(el('div', 'small muted', 'Your recording – compare it with the model:'), a);
      if (r.target) card.append(btn('🔊 Model', 'sm', () => SK.say(r.target, C(), true)));
      const rate = el('div', 'row center');
      [['😕 Not yet', 40], ['🙂 Almost', 72], ['😃 Good', 92]].forEach(([t, s]) => rate.append(btn(t, '', () => { finish({ score: s, words: r.target ? SK.norm(r.target, lang).split(' ').map(w => ({ w, ok: s >= 85 ? 'ok' : s >= 60 ? 'close' : 'miss' })) : [] }); })));
      card.append(el('div', 'small', 'How did it sound?'), rate);
      out.append(card); return;
    }
    if (r.target === null && p) {                         // free answer
      const ok = SK.answered(r.heard, p.keys, lang);
      res = { score: ok ? 90 : (r.heard.length ? 50 : 0), words: [], heard: r.heard[0] ? r.heard[0].text : '' };
      card.append(el('div', 'big ' + (ok ? 'ok' : 'bad'), ok ? '✓ Good answer!' : 'Hmm – try again'), el('div', 'small muted', `I heard: “${res.heard || '…'}”`));
      if (!ok) card.append(el('div', 'small', 'Tip: use one of the ideas above, for example: ' + textOf(p.say[0])));
      return finish(res, card);
    }
    res = targetVariants && targetVariants.length > 1 ? SK.best(targetVariants, r.heard, lang, myName()) : SK.compare(r.target, r.heard, lang, myName());
    targetVariants = null;
    finish(res, card);

    function finish(rs, c) {
      const ad = SK.learn(lang, p, rs);
      const cardEl = c || card;
      if (rs.words && rs.words.length && !r.blob) {
        const ring = el('div', 'score ' + (rs.score >= 85 ? 'ok' : rs.score >= 60 ? 'mid' : 'bad'), rs.score + '%');
        cardEl.prepend(ring);
        const ws = el('div', 'words'); rs.words.forEach(x => { const s = el('span', 'w ' + x.ok, x.w); if (x.ok === 'close') s.title = `I heard “${x.heard}”`; s.onclick = () => SK.say(x.w, C(), true); ws.append(s); });
        cardEl.append(ws, el('div', 'small muted', `I heard: “${rs.heard || '…'}”`));
        const miss = rs.words.filter(x => x.ok !== 'ok');
        cardEl.append(el('div', 'msg', rs.score >= 85 ? '🎉 Excellent – that sounded right!' : rs.score >= 60 ? `👍 Nearly! Practise: ${miss.map(x => x.w).join(', ')} (tap a word to hear it)` : '💪 Listen slowly (🐢) and try again – say it word by word.'));
      }
      if (ad.levelChanged) cardEl.append(el('div', 'lvup', ad.up ? `⬆ Great progress – you move up to ${ad.levelChanged}!` : `⬇ Let’s practise a bit easier (${ad.levelChanged}) for now.`));
      else cardEl.append(el('div', 'small muted', ad.up ? '⬆ The next questions get a little harder.' : '⬇ The next questions get a little easier.'));
      if (window.SND) SND.play(rs.score >= 85 ? 'right' : rs.score >= 60 ? 'tap' : 'wrong');
      const row = el('div', 'row center');
      row.append(btn('🔁 Try again', '', () => { out.textContent = ''; }), btn(onNext ? 'Next ›' : 'Next question ›', 'primary', onNext || (() => { prompt = null; draw(); })));
      cardEl.append(row);
      if (!cardEl.parentNode) out.append(cardEl); else if (cardEl.parentNode !== out) out.append(cardEl);
    }
  }

  /* -------------------------------- role play ------------------------------- */
  /** a short conversation in a real situation (sk-roleplay.js): their lines are read out loud,
      on your turn you say one of the suggestions and get feedback, then the story goes on */
  function roleplay(id) {
    const list = (window.SK_ROLE || {})[lang] || [];
    if (!id) {
      const p = el('div', 'panel'); p.append(el('h2', '', '🎭 Role play'), el('p', 'small muted', 'Real situations, turn by turn. Listen to the other person, then answer with your voice.'));
      if (!list.length) p.append(el('p', 'muted', 'Role plays for this language are coming.'));
      list.forEach(r => { const b = el('button', 'unit wide'); b.type = 'button'; b.append(el('b', '', `${r.icon} ${r.title}`), el('span', 'small muted', `  ${r.level} · ${r.turns.filter(t => t.you).length} answers`)); b.onclick = () => { root.textContent = ''; header(); roleplay(r.id); }; p.append(b); });
      root.append(p); return;
    }
    const r = list.find(x => x.id === id); let i = 0; const scores = [];
    const chat = el('div', 'chat'); root.append(el('h2', '', `${r.icon} ${r.title}`), chat);
    const stage = el('div'); root.append(stage);
    const step = () => {
      stage.textContent = '';
      if (i >= r.turns.length) { const avg = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length)); stage.append(el('div', 'panel endp', `🎉 Conversation finished – average ${avg} %`)); const b = btn('Another role play', 'primary', () => { mode = 'role'; draw(); }); stage.append(b); if (window.SND) SND.play('win'); return; }
      const t = r.turns[i];
      if (t.them) {
        const m = el('div', 'msg them'); m.append(el('div', '', t.them)); if (t.tr) m.append(el('div', 'tr small', t.tr)); const en = el('div', 'small muted', t.en); en.hidden = true; m.append(en); m.onclick = () => { en.hidden = !en.hidden; };
        chat.append(m); SK.say(t.them, C()); i++; setTimeout(step, 400); return;
      }
      let pick = 0;
      const box = el('div', 'panel'); box.append(el('div', 'small muted', 'Your turn – choose and say:'));
      const draw2 = () => {
        box.querySelectorAll('.sug').forEach(x => x.remove());
        t.you.forEach((s, k) => { const c = el('div', 'sug' + (k === pick ? ' on' : '')); const tx = el('div', 'grow'); tx.append(el('div', 'st', textOf(s))); if (trOf(s)) tx.append(el('div', 'tr small', trOf(s))); tx.onclick = () => { pick = k; draw2(); SK.say(textOf(s), C(), true); }; c.append(tx, btn('🔊', 'sm', () => SK.say(textOf(s), C()), 'Listen'), btn('🐢', 'sm', () => SK.say(textOf(s), C(), true), 'Slowly')); box.insertBefore(c, box.querySelector('.micbox')); });
      };
      const res = el('div');
      box.append(micArea(() => { targetVariants = variants(t.you[pick]); return textOf(t.you[pick]); }, rr => feedback(res, rr, { q: r.id + ':' + i, d: 0 }, () => {
        scores.push(SK.state(lang).seen[r.id + ':' + i] || 0);
        const m = el('div', 'msg you'); m.append(el('div', '', textOf(t.you[pick]))); chat.append(m); i++; step();
      })), res);
      draw2(); stage.append(box);
    };
    step();
  }

  /* ------------------------------ tricky words ----------------------------- */
  function words() {
    const st = SK.state(lang), list = Object.entries(st.weak).sort((a, b) => b[1] - a[1]);
    const p = el('div', 'panel'); p.append(el('h2', '', '🔁 Your tricky words'));
    if (!list.length) { p.append(el('p', 'muted', 'No tricky words yet – the words you miss in conversations are collected here.')); root.append(p); return; }
    p.append(el('p', 'small muted', 'Tap a word to practise it. Say it right a few times and it leaves the list.'));
    const g = el('div', 'tw');
    list.forEach(([w, n]) => { const b = el('button', 'twb', `${w} `); b.type = 'button'; b.append(el('small', 'muted', '×' + n)); b.onclick = () => drill(w); g.append(b); });
    p.append(g); root.append(p);
    const out = el('div'); out.id = 'skOut'; root.append(out);
  }
  function drill(w) {
    const out = $('#skOut'); out.textContent = '';
    const c = el('div', 'bubble coach'); c.append(el('div', 'q', w)); c.append(btn('🔊', 'sm', () => SK.say(w, C())), btn('🐢', 'sm', () => SK.say(w, C(), true)));
    out.append(c);
    const res = el('div');
    out.append(micArea(() => w, r => feedback(res, r, null, () => draw())), res);
    SK.say(w, C(), true);
  }

  /* ------------------------------- read aloud ------------------------------ */
  function read() {
    const L = window.LANGS && LANGS[lang], all = [];
    if (L && L.read) Object.entries(L.read).forEach(([lv, ts]) => ts.forEach(t => all.push(Object.assign({ lv }, t))));
    const want = P.get('read');
    let t = want ? all.find(x => `${x.lv}.${x.id}` === want) : null;
    if (!t) {
      const p = el('div', 'panel'); p.append(el('h2', '', '📖 Read a text aloud'), el('p', 'small muted', 'Pick a text – you read it sentence by sentence and get feedback on each.'));
      all.forEach(x => { const b = el('button', 'unit wide'); b.type = 'button'; b.append(el('b', '', `${x.lv} · ${x.title}`)); b.onclick = () => { history.replaceState(null, '', `?lang=${lang}&read=${x.lv}.${x.id}`); P.set('read', `${x.lv}.${x.id}`); draw(); }; p.append(b); });
      root.append(p); return;
    }
    const sents = t.text.split(/(?<=[.!?])\s+/).filter(Boolean), trs = t.tr ? t.tr.split(/(?<=[.!?])\s+/) : [];
    let i = HUB.clamp(Number(HUB.store.get('skReadPos:' + want, 0)) || 0, 0, sents.length - 1);
    const scores = [];
    const show = () => {
      const box = $('#rd'); box.textContent = '';
      box.append(el('div', 'small muted', `${t.lv} · ${t.title} · sentence ${i + 1} of ${sents.length}`));
      const c = el('div', 'bubble'); c.append(el('div', 'q rs', sents[i])); if (trs.length === sents.length) c.append(el('div', 'tr', trs[i]));
      c.append(btn('🔊', 'sm', () => SK.say(sents[i], C())), btn('🐢', 'sm', () => SK.say(sents[i], C(), true)));
      box.append(c);
      const res = el('div');
      box.append(micArea(() => sents[i], r => feedback(res, r, { q: t.id + ':' + i, d: 0 }, () => {
        scores.push(SK.state(lang).seen[t.id + ':' + i] || 0);
        if (i < sents.length - 1) { i++; HUB.store.set('skReadPos:' + want, i); show(); }
        else { HUB.store.set('skReadPos:' + want, 0); box.textContent = ''; const avg = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length)); box.append(el('div', 'panel endp', `🎉 Text read! Average ${avg} %`)); if (window.SND) SND.play('win'); }
      })), res);
      const nav = el('div', 'row'); nav.append(btn('‹ Sentence', 'sm', () => { if (i > 0) { i--; show(); } }), el('span', 'grow'), btn('Sentence ›', 'sm', () => { if (i < sents.length - 1) { i++; show(); } }), btn('Other text', 'sm', () => { P.delete('read'); history.replaceState(null, '', `?lang=${lang}`); draw(); }));
      box.append(nav);
    };
    const box = el('div'); box.id = 'rd'; root.append(box); show();
  }

  $('#syncSlot').append(SK.store.badge());
  SK.store.onChange(() => {});
  SK.store.syncNow();
  draw();
  window.SKAPP = { draw, feedback: (res, p) => { const out = $('#skOut') || root; feedback(out, res, p || prompt); }, prompt: () => prompt, target: () => (prompt ? textOf(prompt.say[target]) : '') };
})();
