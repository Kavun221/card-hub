/*
 * ============================================================================
 *  sk-engine.js – Speaking practice: listening, scoring and the adaptive coach
 * ============================================================================
 *  LISTEN   SK.canListen() · SK.listen(langCode) → Promise<[{ text, conf }]>
 *           Uses the browser's built-in speech recognition (Web Speech API).
 *           Chrome sends the audio to Google to turn it into text, Safari to Apple –
 *           Card Hub itself never receives or stores your voice.
 *  RECORD   SK.canRecord() · SK.record() → { stop() → Promise<Blob> }   (fallback: hear yourself)
 *  SPEAK    SK.say(text, langCode, slow)   the device's own voice (speechSynthesis)
 *
 *  SCORE    SK.compare(target, heard[], name) → { score 0–100, words: [{ w, ok: 'ok'|'close'|'miss', heard }], heard }
 *           Both sentences are normalised (case, punctuation, digits → words for Norwegian), then
 *           the words are lined up (like a "diff"): a word counts fully when it is the same, partly
 *           ("close") when it is at least 70 % alike (letter edit distance), and not at all when
 *           missing. Extra words cost a little. The best of the recognizer's alternatives is used.
 *           Chinese and Japanese are compared character by character (they don't use spaces).
 *           SK.best(variants, heard, lang, name) – the best score over several accepted spellings.
 *           SK.answered(heard, keys) – does a free answer contain one of the key words?
 *
 *  ADAPT    one synced record per language (speak/progress.json):
 *           { id: 'r-<lang>', rating 1–10, streak, weak: { word: misses }, seen: { prompt: lastScore }, n }
 *           SK.pick(lang)    the next prompt: difficulty within ±1.5 of your rating; prompts you
 *                            haven't tried or scored low on come first; never the same twice in a row
 *           SK.learn(lang, prompt, result)   after each try:
 *                            ≥ 85 % → rating +0.35 (+0.25 more after 3 good in a row) – harder tasks
 *                            60–84 % → +0.1 · below 60 % → −0.3 – easier tasks
 *                            missed words are remembered as "tricky words" and come back later
 *           SK.levelOf(rating) → 'A1' | 'A2' | 'B1' | 'B2'
 * ============================================================================
 */
window.SK = window.SK || {};
(function (SK) {
  'use strict';
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  SK.store = HUB.records('speak', 'speak/progress.json');
  SK.canListen = () => !!Rec;
  SK.canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  SK.listen = (lang, ms = 9000) => new Promise((resolve, reject) => {
    if (!Rec) return reject(new Error('Speech recognition is not available in this browser'));
    const r = new Rec();
    r.lang = lang; r.interimResults = false; r.maxAlternatives = 4; r.continuous = false;
    let done = false;
    const t = setTimeout(() => { try { r.stop(); } catch { /* already stopped */ } }, ms);
    r.onresult = e => { done = true; clearTimeout(t); const res = e.results[0]; resolve([...Array(res.length).keys()].map(i => ({ text: res[i].transcript, conf: res[i].confidence || 0 }))); };
    r.onerror = e => { clearTimeout(t); if (!done) { done = true; reject(new Error(e.error === 'not-allowed' ? 'Microphone not allowed – allow it in the browser settings' : e.error === 'no-speech' ? 'I didn’t hear anything – try again a bit louder' : e.error === 'language-not-supported' ? 'This language is not supported by the speech recognition here' : 'Could not listen (' + e.error + ')')); } };
    r.onend = () => { clearTimeout(t); if (!done) { done = true; resolve([]); } };
    SK.current = r;
    r.start();
  });
  SK.stop = () => { try { SK.current && SK.current.stop(); } catch { /* fine */ } };

  SK.record = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream), chunks = [];
    mr.ondataavailable = e => chunks.push(e.data);
    mr.start();
    return { stop: () => new Promise(res => { mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })); }; mr.stop(); }) };
  };

  const voice = code => (window.speechSynthesis ? speechSynthesis.getVoices() : []).find(v => v.lang && v.lang.toLowerCase().startsWith(code.slice(0, 2).toLowerCase()));
  SK.canSay = code => !!voice(code);
  SK.say = (text, code, slow) => new Promise(res => {
    const v = voice(code);
    if (!v || !window.speechSynthesis) return res(false);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = slow ? 0.6 : 0.9;
    u.onend = () => res(true); u.onerror = () => res(false);
    speechSynthesis.speak(u);
  });

  /* -------------------------------- scoring -------------------------------- */
  const NUM_NO = ['null', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten', 'tjue'];
  SK.norm = (s, lang) => {
    let t = String(s || '').toLowerCase().replace(/[.,!?¿¡«»"“”'’:;()\-–—。、！？，「」・…]/g, ' ').replace(/\s+/g, ' ').trim();
    if (lang === 'no') t = t.replace(/\b(\d{1,2})\b/g, (m, n) => NUM_NO[Number(n)] || m).replace(/\bkl\b/g, 'klokka').replace(/\bklokken\b/g, 'klokka');
    return t;
  };
  /** words – or single characters for Chinese and Japanese (no spaces between words) */
  const CHARS = l => l === 'zh' || l === 'ja';
  SK.tokens = (s, lang) => CHARS(lang) ? [...SK.norm(s, lang).replace(/\s+/g, '')].map(c => (c === '\u0001' ? c : c)) : SK.norm(s, lang).split(' ').filter(Boolean);
  const lev = (a, b) => {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  };
  const sim = (a, b) => { const l = Math.max([...a].length, [...b].length); return l ? 1 - lev([...a], [...b]) / l : 1; };

  /** line up target words with heard words (dynamic programming), return per-word result */
  function align(tw, hw, wild) {
    const m = tw.length, n = hw.length, S = [], B = [];
    for (let i = 0; i <= m; i++) { S.push(Array(n + 1).fill(0)); B.push(Array(n + 1).fill(0)); }
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      const s = wild.has(i - 1) ? 1 : sim(tw[i - 1], hw[j - 1]), diag = S[i - 1][j - 1] + (s >= 0.7 ? s : 0);
      const best = Math.max(diag, S[i - 1][j], S[i][j - 1]);
      S[i][j] = best; B[i][j] = best === diag && s >= 0.7 ? 1 : best === S[i - 1][j] ? 2 : 3;
    }
    const out = Array(m).fill(null); let i = m, j = n;
    while (i > 0 && j > 0) { if (B[i][j] === 1) { const s = wild.has(i - 1) ? 1 : sim(tw[i - 1], hw[j - 1]); out[i - 1] = { w: tw[i - 1], ok: s >= 0.95 ? 'ok' : 'close', heard: hw[j - 1], s }; i--; j--; } else if (B[i][j] === 2) i--; else j--; }
    return out.map((x, k) => x || (wild.has(k) ? { w: tw[k], ok: 'ok', heard: '', s: 1 } : { w: tw[k], ok: 'miss', heard: '', s: 0 }));
  }

  SK.compare = (target, heard, lang, name) => {
    const nameNorm = SK.norm(name || '', lang).split(' ').filter(Boolean);
    const hasName = target.includes('{name}');
    const t = SK.tokens(target.replace('{name}', '\u0001'), lang);
    const wild = new Set(t.map((w, i) => (w === '\u0001' || nameNorm.includes(w) ? i : -1)).filter(i => i >= 0));
    let best = { score: 0, words: t.map(w => ({ w, ok: 'miss', heard: '', s: 0 })), heard: '' };
    (heard.length ? heard : [{ text: '' }]).forEach(h => {
      const hw = SK.tokens(h.text, lang);
      const words = align(t, hw, wild);
      const got = words.reduce((a, x) => a + x.s, 0), extra = hasName ? 0 : Math.max(0, hw.length - t.length);
      const score = Math.max(0, Math.round((got / Math.max(1, t.length)) * 100 - extra * (CHARS(lang) ? 2 : 4)));
      if (score > best.score || !best.heard) best = { score, words, heard: h.text };
    });
    best.words.forEach(x => { if (x.w === '\u0001') x.w = name || '…'; });
    return best;
  };
  SK.best = (variants, heard, lang, name) => variants.map(v => SK.compare(v, heard, lang, name)).sort((a, b) => b.score - a.score)[0];
  SK.answered = (heard, keys, lang) => {
    const texts = heard.map(h => ' ' + SK.norm(h.text, lang) + ' ');
    return keys.some(k => k.split('|').some(alt => texts.some(t => t.includes(' ' + SK.norm(alt, lang)) || t.includes(SK.norm(alt, lang)))));
  };

  /* ------------------------------- adaptive -------------------------------- */
  SK.state = lang => Object.assign({ id: 'r-' + lang, lang, rating: 1.5, streak: 0, weak: {}, seen: {}, n: 0, best: 0 }, SK.store.get('r-' + lang) || {});
  SK.levelOf = r => r < 3 ? 'A1' : r < 5 ? 'A2' : r < 7.5 ? 'B1' : 'B2';
  SK.START = { A1: 1.5, A2: 3.5, B1: 5.5, B2: 8 };
  SK.key = p => p.q;
  let last = null;
  SK.pick = (lang, data) => {
    const st = SK.state(lang), list = data || window.SK_DATA[lang];
    let cand = []; for (let w = 1.5; !cand.length && w < 10; w += 1) cand = list.filter(p => Math.abs(p.d - st.rating) <= w && SK.key(p) !== last);
    if (!cand.length) cand = list;
    // weights: never tried 3 · last score < 60 → 4 · 60–84 → 2 · ≥ 85 → 1
    const wt = p => { const s = st.seen[SK.key(p)]; return s === undefined ? 3 : s < 60 ? 4 : s < 85 ? 2 : 1; };
    const total = cand.reduce((a, p) => a + wt(p), 0);
    let r = Math.random() * total;
    for (const p of cand) { r -= wt(p); if (r <= 0) { last = SK.key(p); return p; } }
    last = SK.key(cand[0]); return cand[0];
  };
  SK.learn = (lang, prompt, res) => {
    const st = SK.state(lang), before = st.rating;
    if (res.score >= 85) { st.streak++; st.rating += 0.35 + (st.streak >= 3 ? 0.25 : 0); }
    else if (res.score >= 60) { st.streak = 0; st.rating += 0.1; }
    else { st.streak = 0; st.rating -= 0.3; }
    st.rating = Math.round(Math.min(10, Math.max(1, st.rating)) * 100) / 100;
    if (prompt) st.seen = Object.assign({}, st.seen, { [SK.key(prompt)]: res.score });
    const weak = Object.assign({}, st.weak);
    (res.words || []).forEach(x => { if (x.w.length < 2) return; if (x.ok === 'miss' || x.ok === 'close') weak[x.w] = (weak[x.w] || 0) + 1; else if (weak[x.w]) { weak[x.w]--; if (!weak[x.w]) delete weak[x.w]; } });
    st.weak = Object.fromEntries(Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 40));
    st.n++; st.best = Math.max(st.best || 0, res.score);
    SK.store.put(st);
    if (HUB.activity) { HUB.activity.add('speak', 1, res.score); if (res.score >= 60) HUB.activity.add('speakGood'); }
    return { before, after: st.rating, up: st.rating > before, levelChanged: SK.levelOf(before) !== SK.levelOf(st.rating) ? SK.levelOf(st.rating) : null };
  };
  SK.setLevel = (lang, level) => { const st = SK.state(lang); st.rating = SK.START[level] || st.rating; st.streak = 0; SK.store.put(st); };
})(window.SK);
