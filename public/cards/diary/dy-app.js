/*
 * ============================================================================
 *  dy-app.js – Language diary (load last)
 * ============================================================================
 *  📔 Diary    write a few sentences a day in the language you are learning. A daily prompt helps
 *              (“What did you eat today?”), the goal is 3+ sentences. You see words, sentences and
 *              your streak; 🔊 reads your text with the Voice pack. Mark new words with [brackets]
 *              – “Jeg spiste [brunost] i dag” – and “➕ To flashcards” adds them (deck “Diary – …”).
 *  🎬 Phrases  save lines you hear in films and series: the line, what it means, where it is from.
 *              Each one can go to Flashcards (deck “Phrases – …”) and be read aloud.
 *  Synced (diary/entries.json):
 *    entry  { id: 'e-<lang>-<date>', type: 'entry', lang, date, text, words: [ { w, meaning } ], at }
 *    phrase { id, type: 'phrase', lang, text, meaning, source, at, inFlash }
 *  XP: 'diary' (+15) the first time you save an entry on a day.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('diary');
  const store = HUB.records('diary', 'diary/entries.json');
  const root = $('#dy');
  const LANGS = { no: ['🇳🇴', 'Norwegian'], ta: ['🇱🇰', 'Tamil'], de: ['🇩🇪', 'German'], fr: ['🇫🇷', 'French'], ja: ['🇯🇵', 'Japanese'], zh: ['🇨🇳', 'Chinese'], en: ['🇬🇧', 'English'] };
  const PROMPTS = {
    no: ['Hva gjorde du i dag?', 'Hva spiste du til middag?', 'Hvordan var været?', 'Hva skal du gjøre i helgen?', 'Hvem snakket du med i dag?', 'Hva lærte du i dag?', 'Beskriv rommet ditt.', 'Hva er du takknemlig for?'],
    ta: ['இன்று என்ன செய்தீர்கள்?', 'இன்று என்ன சாப்பிட்டீர்கள்?', 'வானிலை எப்படி இருந்தது?', 'உங்கள் குடும்பத்தைப் பற்றி எழுதுங்கள்.', 'நாளை என்ன செய்வீர்கள்?'],
    de: ['Was hast du heute gemacht?', 'Was hast du gegessen?', 'Wie war das Wetter?', 'Was machst du am Wochenende?', 'Was hast du heute gelernt?'],
    fr: ['Qu’est-ce que tu as fait aujourd’hui ?', 'Qu’est-ce que tu as mangé ?', 'Quel temps a-t-il fait ?', 'Que vas-tu faire ce week-end ?'],
    ja: ['きょう なにを しましたか。', 'なにを たべましたか。', 'てんきは どうでしたか。', 'しゅうまつ なにを しますか。'],
    zh: ['你今天做了什么？', '你今天吃了什么？', '今天天气怎么样？', '周末你要做什么？'],
    en: ['What did you do today?', 'What are you grateful for?', 'What did you learn today?']
  };
  const TTS = { no: 'nb-NO', ta: 'ta-LK', de: 'de-DE', fr: 'fr-FR', ja: 'ja-JP', zh: 'zh-CN', en: 'en-GB' };
  let lang = HUB.store.get('dyLang', 'no'), tab = 'diary', day = HUB.data.dayKey(), quiet = false;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const entries = () => store.all().filter(r => r.type === 'entry' && r.lang === lang).sort((a, b) => b.date.localeCompare(a.date));
  const count = t => { const cjk = /[぀-ヿ一-鿿]/.test(t); return { words: cjk ? t.replace(/\s/g, '').length : (t.match(/\S+/g) || []).length, sentences: (t.match(/[.!?。！？]+/g) || []).length || (t.trim() ? 1 : 0), unit: cjk ? 'characters' : 'words' }; };
  const brackets = t => [...String(t).matchAll(/\[([^\]]{1,40})\]/g)].map(m => m[1].trim()).filter(Boolean);
  function streak() { const days = new Set(store.all().filter(r => r.type === 'entry').map(r => r.date)); let n = 0; for (let i = 0; i < 2000; i++) { const d = HUB.data.dayKey(Date.now() - i * 864e5); if (days.has(d)) n++; else if (i > 0) break; } return n; }
  const prompt = () => { const P = PROMPTS[lang] || PROMPTS.en; const n = Math.floor(new Date(day + 'T12:00') / 864e5); return P[n % P.length]; };

  function draw() {
    root.textContent = '';
    const ch = el('div', 'chips'); Object.entries(LANGS).forEach(([k, [f, n]]) => { const c = el('button', 'chip' + (lang === k ? ' on' : ''), `${f} ${n}`); c.type = 'button'; c.onclick = () => { lang = k; HUB.store.set('dyLang', k); draw(); }; ch.append(c); }); root.append(ch);
    const tb = el('div', 'chips'); [['diary', '📔 Diary'], ['phrases', '🎬 Phrases from the screen']].forEach(([k, t]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { tab = k; draw(); }; tb.append(c); }); root.append(tb);
    if (tab === 'phrases') return phrases();
    const all = entries(), st = el('div', 'stats');
    [[`🔥 ${streak()}`, 'day streak'], [String(all.length), 'entries'], [String(all.reduce((a, e) => a + count(e.text).words, 0)), 'words written'], [String(all.reduce((a, e) => a + (e.words || []).length, 0)), 'new words']].forEach(([v, k]) => { const x = el('div', 'stat'); x.append(el('b', '', v), el('span', '', k)); st.append(x); });
    root.append(st);
    // editor
    const id = `e-${lang}-${day}`, cur = store.get(id);
    const p = el('div', 'panel');
    const dr = el('div', 'row'); const di = el('input'); di.type = 'date'; di.value = day; di.max = HUB.data.dayKey(); di.onchange = () => { day = di.value || HUB.data.dayKey(); draw(); };
    dr.append(el('b', 'grow', day === HUB.data.dayKey() ? '✍️ Today' : '✍️ ' + new Date(day + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })), di); p.append(dr);
    const pr = el('p', 'dprompt'); pr.lang = TTS[lang]; pr.textContent = '💭 ' + prompt(); p.append(pr);
    const ta = el('textarea', 'dtext'); ta.rows = 6; ta.maxLength = 5000; ta.lang = TTS[lang]; ta.value = cur ? cur.text : ''; ta.placeholder = 'Write 3 or more sentences. Put new words in [brackets] to learn them.';
    const info = el('div', 'small muted');
    const upd = () => { const c = count(ta.value), nw = brackets(ta.value); info.textContent = `${c.words} ${c.unit} · ${c.sentences} sentence${c.sentences === 1 ? '' : 's'}${c.sentences >= 3 ? ' ✓ goal' : ' · goal 3'}${nw.length ? ` · new words: ${nw.join(', ')}` : ''}`; };
    ta.oninput = upd; upd(); p.append(ta, info);
    const r = el('div', 'row');
    r.append(btn('💾 Save', 'primary', () => {
      if (!ta.value.trim()) return HUB.toast('Write something first');
      const old = store.get(id), words = brackets(ta.value).map(w => (((old || {}).words || []).find(x => x.w === w) || { w, meaning: '' }));
      store.put({ id, type: 'entry', lang, date: day, text: ta.value.trim(), words, at: Date.now() });
      if (!old && !store.all().some(e => e.type === 'entry' && e.id !== id && e.date === day)) HUB.activity.add('diary');
      HUB.toast(old ? 'Saved' : 'Saved – +15 XP 📔'); draw();
    }), btn('🔊', 'sm', () => HUB.voice.speak(ta.value.replace(/[[\]]/g, ''), TTS[lang]), 'Read my text aloud'));
    p.append(r);
    if (cur && (cur.words || []).length) {
      const wp = el('div', 'dwords'); wp.append(el('div', 'small muted', 'New words – add the meaning, then send them to Flashcards:'));
      cur.words.forEach((w, i) => { const row = el('div', 'row'); const m = el('input', 'grow'); m.placeholder = 'meaning'; m.value = w.meaning || ''; m.maxLength = 80; m.onchange = () => { const now = store.get(id) || cur, words = now.words.map((x, j) => j === i ? Object.assign({}, x, { meaning: m.value.trim() }) : x); quiet = true; store.put(Object.assign({}, now, { words })); quiet = false; /* no redraw – the button under your finger must stay */ }; const b = el('b', '', w.w); b.lang = TTS[lang]; row.append(btn('🔊', 'sm', () => HUB.voice.speak(w.w, TTS[lang]), 'Listen'), b, m); wp.append(row); });
      wp.append(btn('➕ To flashcards', 'sm', () => toFlash(((store.get(id) || cur).words || []).filter(w => w.meaning).map(w => [w.w, w.meaning]), `Diary – ${LANGS[lang][1]}`)));   // read the newest meanings
      p.append(wp);
    }
    root.append(p);
    // past entries
    if (all.length) {
      const hp = el('div', 'panel'); hp.append(el('h2', '', '📚 Past entries'));
      all.slice(0, 30).forEach(e => { const d = el('details', 'dentry'); d.append(el('summary', '', `${new Date(e.date + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })} · ${count(e.text).words} ${count(e.text).unit}`)); const t = el('p', 'dpast'); t.lang = TTS[lang]; t.textContent = e.text; d.append(t, btn('✎ Edit', 'sm', () => { day = e.date; draw(); scrollTo({ top: 0, behavior: 'smooth' }); })); hp.append(d); });
      root.append(hp);
    }
  }

  function toFlash(pairs, deck) {
    if (!pairs.length) return HUB.toast('Add the meaning of the words first');
    const have = new Set(FL.cards().map(c => c.front + '|' + c.deck));
    let n = 0;
    pairs.forEach(([front, back]) => { if (have.has(front + '|' + deck)) return; FL.store.put({ deck, front, back, src: null, due: Date.now(), ivl: 0, ease: 2.5, reps: 0, lapses: 0 }); n++; });
    HUB.toast(n ? `${n} flashcard${n === 1 ? '' : 's'} added to “${deck}”` : 'Already in Flashcards');
    return n;
  }

  function phrases() {
    const list = store.all().filter(r => r.type === 'phrase' && r.lang === lang).sort((a, b) => b.at - a.at);
    const p = el('div', 'panel');
    p.append(el('h2', '', '🎬 Save a line you heard'), el('p', 'small muted', 'From a series, film, song or podcast – the exact line, what it means and where it was from.'));
    const t = el('input'); t.placeholder = 'The line, e.g. “Det ordner seg.”'; t.maxLength = 200; t.lang = TTS[lang];
    const m = el('input'); m.placeholder = 'What it means, e.g. “It will work out.”'; m.maxLength = 200;
    const s = el('input'); s.placeholder = 'Where from (optional), e.g. SKAM S2E3'; s.maxLength = 80;
    [['Line', t], ['Meaning', m], ['Source', s]].forEach(([l, i]) => { const w = el('label', 'fld'); w.append(el('span', '', l), i); p.append(w); });
    const r = el('div', 'row');
    r.append(btn('💾 Save', 'primary', () => { if (!t.value.trim()) return HUB.toast('Type the line'); store.put({ type: 'phrase', lang, text: t.value.trim(), meaning: m.value.trim(), source: s.value.trim(), at: Date.now() }); HUB.activity.add('capture'); draw(); }), btn('🔊', 'sm', () => HUB.voice.speak(t.value, TTS[lang]), 'Listen'));
    p.append(r); root.append(p);
    if (!list.length) { root.append(el('div', 'empty', '🎬 Nothing saved yet – catch your first line tonight!')); return; }
    const lp = el('div', 'panel'); lp.append(el('h2', '', `💬 ${list.length} phrase${list.length === 1 ? '' : 's'}`));
    list.forEach(x => { const row = el('div', 'phr'); const tx = el('div', 'grow'); const b = el('b', '', x.text); b.lang = TTS[lang]; tx.append(b, el('div', 'small muted', [x.meaning, x.source ? '🎬 ' + x.source : ''].filter(Boolean).join(' · '))); row.append(btn('🔊', 'sm', () => HUB.voice.speak(x.text, TTS[lang]), 'Listen'), tx, btn('🗑', 'sm', () => store.remove(x.id), 'Delete')); lp.append(row); });
    lp.append(btn('➕ All to flashcards', 'sm', () => { if (toFlash(list.filter(x => x.meaning).map(x => [x.text, x.meaning]), `Phrases – ${LANGS[lang][1]}`)) list.forEach(x => store.put(Object.assign({}, x, { inFlash: true }))); }));
    root.append(lp);
  }

  $('#syncSlot').append(store.badge());
  store.onChange(() => { if (quiet) return; if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) draw(); });
  FL.store.syncNow();
  draw(); store.syncNow();
})();
