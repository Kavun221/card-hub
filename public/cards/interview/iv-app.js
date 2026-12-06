/*
 * ============================================================================
 *  iv-app.js – Interview trainer (load last)
 * ============================================================================
 *  Pick a role (General, ServiceNow, Azure, Project management, Norwegian job interview) and
 *  practise one question or a mock interview (3/5 questions in a row).
 *  A question is read out loud (device voice). You answer by VOICE (the browser's speech
 *  recognition, continuous, with live text) or by TYPING. Then IV.analyse() gives feedback:
 *    ⏱ length    60–150 s (or 80–300 words) is a good answer length
 *    🗣 pace     words per minute (voice only), 110–160 is comfortable to listen to
 *    🫧 fillers  "um, uh, like, you know, basically …" / "eh, liksom, på en måte …"
 *    🎯 key points the answer covers (from iv-data.js)
 *    ⭐ STAR      for "tell me about a time …" questions: Situation, Task, Action, Result
 *  Score = key points 45 % + structure 20 % + length 20 % + few fillers 15 %.
 *  You can see a model outline, rate yourself, and every answer is saved (interview/answers.json)
 *  so you can see your progress per question.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('interview');
  const store = HUB.records('interview', 'interview/answers.json');
  const root = $('#iv');
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const CODE = { en: 'en-US', no: 'nb-NO' };
  let role = HUB.store.get('ivRole', 'general'), queue = [], qi = 0;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const say = (text, lang) => { if (!window.speechSynthesis) return; const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang)); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = CODE[lang]; u.rate = 0.95; speechSynthesis.speak(u); };
  const FILLERS = { en: ['um', 'uh', 'erm', 'like', 'you know', 'basically', 'actually', 'kind of', 'sort of', 'i mean'], no: ['eh', 'ehm', 'øh', 'liksom', 'på en måte', 'egentlig', 'altså', 'sånn'] };
  const STAR = {
    en: { S: /\b(when|at my|in my|last year|once|previous|project|company|situation)\b/i, T: /\b(my task|my goal|responsible|i had to|i needed to|we needed|the goal|assignment)\b/i, A: /\bi (analy[sz]ed|built|created|decided|organi[sz]ed|talked|implemented|set up|led|fixed|wrote|started|changed|introduced|proposed|reached out)\b/i, R: /(\bresult|\bso that\b|improved|reduced|increased|saved|delivered|on time|\d+ ?%|percent)/i },
    no: { S: /\b(da jeg|når jeg|i min|på jobben|prosjekt|i fjor|en gang)\b/i, T: /\b(oppgave|ansvar|skulle|måtte|målet)\b/i, A: /\bjeg (analyserte|laget|lagde|tok|snakket|bestemte|innførte|ledet|fikset|startet|foreslo|organiserte)\b/i, R: /(resultat|førte til|reduserte|økte|sparte|levert|\d+ ?%|prosent)/i }
  };

  const IV_ANALYSE = (q, text, secs, lang) => {
    const low = ' ' + text.toLowerCase().replace(/[.,!?;:]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const keys = q.keys.map(([label, alts]) => ({ label, ok: alts.split('|').some(a => low.includes(a.toLowerCase())) }));
    const fill = FILLERS[lang].map(f => ({ f, n: (low.match(new RegExp(' ' + f.replace(/ /g, ' ') + ' ', 'g')) || []).length })).filter(x => x.n);
    const fillN = fill.reduce((a, x) => a + x.n, 0);
    const star = q.star ? Object.entries(STAR[lang]).map(([k, rx]) => ({ k, ok: rx.test(text) })) : null;
    const lenOk = secs ? (secs >= 45 && secs <= 180) : (words >= 60 && words <= 320);
    const lenScore = secs ? (secs < 20 ? 0.2 : secs < 45 ? 0.6 : secs <= 180 ? 1 : 0.7) : (words < 25 ? 0.2 : words < 60 ? 0.6 : words <= 320 ? 1 : 0.7);
    const keyScore = keys.filter(k => k.ok).length / keys.length;
    const structScore = star ? star.filter(s => s.ok).length / 4 : Math.min(1, words / 80);
    const fillScore = words ? Math.max(0, 1 - (fillN / words) * 12) : 0;
    const score = Math.round((keyScore * 0.45 + structScore * 0.2 + lenScore * 0.2 + fillScore * 0.15) * 100);
    return { score, words, wpm: secs ? Math.round(words / (secs / 60)) : null, keys, fill, fillN, star, lenOk };
  };
  window.IV = { analyse: IV_ANALYSE };

  function home() {
    root.textContent = '';
    const chips = el('div', 'roles');
    Object.entries(IV_ROLES).forEach(([k, r]) => { const b = el('button', 'rolec' + (k === role ? ' on' : '')); b.type = 'button'; b.append(el('div', 'ri', r.icon), el('div', 'rn', r.name), el('div', 'small muted', `${r.qs.length} questions · ${r.lang === 'no' ? 'Norsk' : 'English'}`)); b.onclick = () => { role = k; HUB.store.set('ivRole', k); home(); }; chips.append(b); });
    root.append(chips);
    const R = IV_ROLES[role];
    const p = el('div', 'panel'); const h = el('div', 'row'); h.append(el('h2', 'grow', `${R.icon} ${R.name}`));
    [3, 5].forEach(n => h.append(btn(`🎤 Mock interview (${n})`, n === 3 ? 'primary' : '', () => { queue = shuffle(R.qs).slice(0, n); qi = 0; ask(); })));
    p.append(h);
    if (!Rec) p.append(el('p', 'note', 'This browser can’t listen – you can type your answers (Chrome on PC/Android and Safari on iPhone can listen).'));
    R.qs.forEach(q => {
      const hist = store.all().filter(a => a.qid === q.id).sort((a, b) => b.at - a.at);
      const row = el('div', 'qrow'); const t = el('div', 'grow'); t.append(el('div', 'qt', q.q), el('div', 'small muted', hist.length ? `answered ${hist.length}× · last ${hist[0].score} % · best ${Math.max(...hist.map(a => a.score))} %` : (q.star ? '⭐ STAR question' : 'not answered yet')));
      row.append(t, btn('Practise', 'sm', () => { queue = [q]; qi = 0; ask(); })); p.append(row);
    });
    root.append(p);
    root.append(el('p', 'muted small', 'Tips: answer out loud like in a real interview. For “tell me about a time …” use STAR – Situation, Task, Action (what YOU did), Result (with a number if you can). Speech-to-text is done by your browser (Google in Chrome, Apple in Safari); Card Hub saves only the text of your answer.'));
  }

  function ask() {
    const R = IV_ROLES[role], q = queue[qi], lang = R.lang;
    root.textContent = '';
    const top = el('div', 'row'); top.append(btn('‹ Roles', 'sm', home), el('span', 'grow muted small', queue.length > 1 ? `Question ${qi + 1} of ${queue.length}` : ''), btn('🔊 Repeat', 'sm', () => say(q.q, lang)));
    root.append(top);
    const qb = el('div', 'panel qbox'); qb.append(el('div', 'small muted', `${R.icon} ${R.name}${q.star ? ' · ⭐ use STAR' : ''}`), el('div', 'qbig', q.q)); root.append(qb);
    setTimeout(() => say(q.q, lang), 300);
    const box = el('div', 'panel'); root.append(box);
    const live = el('div', 'live'); live.textContent = '';
    const ta = el('textarea'); ta.rows = 6; ta.placeholder = lang === 'no' ? 'Skriv svaret ditt her – eller trykk 🎙️ og snakk' : 'Type your answer here – or press 🎙️ and speak'; ta.maxLength = 5000; ta.setAttribute('aria-label', 'Your answer');
    const timer = el('div', 'tmr', '0:00');
    let t0 = 0, tick = null, rec = null, finalText = '';
    const mic = btn('🎙️ Start answering', 'primary big', () => {
      if (!Rec) return HUB.toast('Speech recognition is not available here – type your answer');
      if (rec) { rec.stop(); return; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      rec = new Rec(); rec.lang = CODE[lang]; rec.continuous = true; rec.interimResults = true;
      finalText = ta.value ? ta.value + ' ' : '';
      rec.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' '; else interim += e.results[i][0].transcript; } ta.value = (finalText + interim).trim(); };
      rec.onerror = e => { if (e.error === 'not-allowed') HUB.toast('Microphone not allowed'); };
      rec.onend = () => { rec = null; mic.textContent = '🎙️ Continue answering'; mic.classList.remove('live'); clearInterval(tick); };
      rec.start(); mic.textContent = '⏹ Stop'; mic.classList.add('live');
      if (!t0) t0 = Date.now(); clearInterval(tick); tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; timer.classList.toggle('long', s > 180); }, 500);
    });
    const row = el('div', 'row'); row.append(mic, timer, el('span', 'grow'), btn('✓ Done – feedback', '', () => { if (rec) rec.stop(); clearInterval(tick); feedback(q, ta.value, t0 ? (Date.now() - t0) / 1000 : 0, lang); }));
    box.append(row, ta, live);
    const think = el('details', 'small'); think.append(el('summary', '', '💡 Hint: what should a good answer cover?'));
    q.keys.forEach(([l]) => think.append(el('div', '', '• ' + l))); box.append(think);
  }

  function feedback(q, text, secs, lang) {
    if (!text.trim()) return HUB.toast(lang === 'no' ? 'Svar først' : 'Answer first');
    const a = IV_ANALYSE(q, text, secs, lang);
    const rec = store.put({ qid: q.id, role, at: Date.now(), secs: Math.round(secs), words: a.words, score: a.score, text: text.slice(0, 3000) });
    if (HUB.activity) HUB.activity.add('interview');
    if (window.SND) SND.play(a.score >= 75 ? 'win' : 'tap');
    root.textContent = '';
    const top = el('div', 'row'); top.append(btn('‹ Roles', 'sm', home), el('span', 'grow')); root.append(top);
    const p = el('div', 'panel fb');
    p.append(el('div', 'score ' + (a.score >= 75 ? 'ok' : a.score >= 50 ? 'mid' : 'bad'), a.score + '%'), el('div', 'qt center', q.q));
    const grid = el('div', 'stats');
    [[secs ? `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}` : `${a.words} words`, a.lenOk ? '✓ good length' : secs && secs < 45 ? 'a bit short – add an example' : 'long – keep it focused'], [a.wpm ? `${a.wpm} wpm` : '–', a.wpm ? (a.wpm < 100 ? 'slow – a bit more energy' : a.wpm > 170 ? 'fast – slow down a little' : '✓ comfortable pace') : 'pace (voice only)'], [String(a.fillN), a.fillN ? 'filler words: ' + a.fill.map(f => `${f.f} ×${f.n}`).join(', ') : '✓ no filler words']]
      .forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', v), el('span', '', k)); grid.append(s); });
    p.append(grid);
    const kp = el('div', 'kp'); kp.append(el('h3', '', '🎯 Key points'));
    a.keys.forEach(k => kp.append(el('div', k.ok ? 'good' : 'miss', `${k.ok ? '✓' : '○'} ${k.label}`))); p.append(kp);
    if (a.star) { const sp = el('div', 'kp'); sp.append(el('h3', '', '⭐ STAR structure')); const N = { S: 'Situation – the context', T: 'Task – your responsibility', A: 'Action – what YOU did', R: 'Result – the outcome (numbers!)' }; a.star.forEach(s => sp.append(el('div', s.ok ? 'good' : 'miss', `${s.ok ? '✓' : '○'} ${N[s.k]}`))); p.append(sp); }
    const md = el('details', 'model'); md.append(el('summary', '', '📘 Model answer outline'), el('p', '', q.model)); p.append(md);
    const stars = el('div', 'row center'); stars.append(el('span', 'small muted', 'How did it feel?'));
    [1, 2, 3, 4, 5].forEach(n => stars.append(btn('★', 'sm star', () => { rec.self = n; store.put(rec); stars.querySelectorAll('.star').forEach((b, i) => b.classList.toggle('on', i < n)); })));
    p.append(stars);
    const nav = el('div', 'row center');
    nav.append(btn('↻ Answer again', '', () => ask()));
    if (qi < queue.length - 1) nav.append(btn('Next question ›', 'primary', () => { qi++; ask(); }));
    else nav.append(btn('Finish', 'primary', home));
    p.append(nav); root.append(p);
  }

  $('#syncSlot').append(store.badge());
  store.syncNow();
  home();
})();
