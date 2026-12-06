/*
 * ============================================================================
 *  ty-app.js – Typing trainer (load last)
 * ============================================================================
 *  Choose a language (English, Norwegian, German, French, Tamil) and a level (easy words,
 *  everyday sentences, study sentences). The text is shown letter by letter: green = right,
 *  red = wrong, the cursor shows where you are. The clock starts at your first key.
 *  Results: WPM (words per minute = characters ÷ 5 ÷ minutes), accuracy, time and the keys you
 *  missed most. Special letters (æ ø å, ä ö ü ß, é è ç …) are buttons below the box.
 *  Synced history (typing/results.json): { id, lang, level, wpm, acc, secs, at, missed: { key: n } }
 *  XP: 'typing' (+10) per finished test.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('typing');
  const store = HUB.records('typing', 'typing/results.json');
  const root = $('#ty');
  let lang = HUB.store.get('tyLang', 'en'), level = HUB.store.get('tyLevel', 'medium'), test = null;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const LV = { easy: '🟢 Words', medium: '🟡 Sentences', hard: '🔴 Study text' };

  function newText() {
    const T = TY_LANGS[lang].texts[level], pick = () => T[Math.floor(Math.random() * T.length)];
    let t = pick(); if (level !== 'easy') { const two = pick(); if (two !== t) t += ' ' + two; }
    if (level === 'easy') t = t.split(' ').sort(() => Math.random() - 0.5).slice(0, 18).join(' ');
    return t;
  }

  function draw() {
    root.textContent = ''; test = { text: newText(), typed: '', start: 0, errors: 0, missed: {} };
    const top = el('div', 'chips');
    Object.entries(TY_LANGS).forEach(([k, L]) => { const c = el('button', 'chip' + (lang === k ? ' on' : ''), `${L.flag} ${L.name}`); c.type = 'button'; c.onclick = () => { lang = k; HUB.store.set('tyLang', k); draw(); }; top.append(c); });
    const lv = el('div', 'chips');
    Object.entries(LV).forEach(([k, t]) => { const c = el('button', 'chip' + (level === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { level = k; HUB.store.set('tyLevel', k); draw(); }; lv.append(c); });
    root.append(top, lv);
    const live = el('div', 'tylive'); live.append(el('span', '', '⏱ 0 s'), el('span', '', '⚡ 0 WPM'), el('span', '', '🎯 100 %'));
    const box = el('div', 'tybox'); box.lang = lang === 'en' ? 'en' : lang;
    [...test.text].forEach((ch, i) => { const s = el('span', 'tc' + (i === 0 ? ' cur' : ''), ch); box.append(s); });
    const inp = el('textarea', 'tyinput'); inp.rows = 2; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('autocorrect', 'off'); inp.spellcheck = false;
    inp.setAttribute('aria-label', 'Type the text here'); inp.placeholder = 'Start typing here…';
    box.onclick = () => inp.focus();
    root.append(live, box, inp);
    if (TY_LANGS[lang].keys.length) { const k = el('div', 'row'); TY_LANGS[lang].keys.forEach(ch => k.append(btn(ch, 'sm', () => { inp.value += ch; inp.dispatchEvent(new Event('input')); inp.focus(); }))); root.append(k); }
    if (lang === 'ta') root.append(el('p', 'small muted', 'Use the Tamil keyboard of your phone or computer (e.g. “Tamil – Phonetic”).'));
    const res = el('div'); root.append(res);
    let timer = null;
    const spans = [...box.children];
    const tick = () => { const secs = (Date.now() - test.start) / 1000, wpm = Math.round(test.typed.length / 5 / Math.max(secs / 60, 1 / 60)), acc = Math.round((1 - test.errors / Math.max(1, test.typed.length + test.errors)) * 100); live.children[0].textContent = `⏱ ${Math.round(secs)} s`; live.children[1].textContent = `⚡ ${wpm} WPM`; live.children[2].textContent = `🎯 ${acc} %`; return { secs, wpm, acc }; };
    inp.addEventListener('input', () => {
      if (!test.start) { test.start = Date.now(); timer = setInterval(tick, 500); }
      const v = inp.value.replace(/\n/g, ' ');
      if (v.length > test.typed.length) {                                  // new characters: count mistakes once
        for (let i = test.typed.length; i < v.length && i < test.text.length; i++) if (v[i] !== test.text[i]) { test.errors++; const k = test.text[i] === ' ' ? '␣' : test.text[i].toLowerCase(); test.missed[k] = (test.missed[k] || 0) + 1; }
      }
      test.typed = v.slice(0, test.text.length);
      spans.forEach((s, i) => { s.className = 'tc' + (i < test.typed.length ? (test.typed[i] === test.text[i] ? ' ok' : ' bad') : '') + (i === test.typed.length ? ' cur' : ''); });
      if (test.typed.length >= test.text.length) { clearInterval(timer); finish(tick()); inp.disabled = true; }
    });
    function finish({ secs, wpm, acc }) {
      const missed = Object.entries(test.missed).sort((a, b) => b[1] - a[1]).slice(0, 6);
      store.put({ lang, level, wpm, acc, secs: Math.round(secs), at: Date.now(), missed: Object.fromEntries(missed) });
      HUB.activity.add('typing');
      const best = store.all().filter(r => r.lang === lang && r.level === level).reduce((a, r) => Math.max(a, r.wpm), 0);
      res.textContent = '';
      const p = el('div', 'panel tyres');
      p.append(el('div', 'tybig', `${wpm} WPM`), el('div', '', `🎯 ${acc} % accuracy · ⏱ ${Math.round(secs)} s${wpm >= best ? ' · 🏆 new best!' : ` · best ${best} WPM`}`));
      if (missed.length) p.append(el('div', 'small muted', 'Missed most: ' + missed.map(([k, n]) => `${k} (${n})`).join('  ')));
      p.append(btn('↻ Next text', 'primary', draw));
      res.append(p);
      if (window.SND) SND.play('win');
      history();
    }
    setTimeout(() => inp.focus({ preventScroll: true }), 50);
    history();
  }

  function history() {
    const old = $('#tyHist'); if (old) old.remove();
    const list = store.all().filter(r => r.lang === lang).sort((a, b) => b.at - a.at);
    if (!list.length) return;
    const p = el('div', 'panel'); p.id = 'tyHist';
    p.append(el('h2', '', `📈 ${TY_LANGS[lang].name} history`));
    const last = list.slice(0, 20).reverse(), max = Math.max(...last.map(r => r.wpm), 10);
    const ch = el('div', 'tychart'); last.forEach(r => { const b = el('div', 'tyb'); b.style.height = r.wpm / max * 100 + '%'; b.title = `${r.wpm} WPM · ${r.acc} % · ${new Date(r.at).toLocaleDateString()}`; ch.append(b); });
    p.append(ch);
    const keys = {}; list.slice(0, 30).forEach(r => Object.entries(r.missed || {}).forEach(([k, n]) => { keys[k] = (keys[k] || 0) + n; }));
    const top = Object.entries(keys).sort((a, b) => b[1] - a[1]).slice(0, 8);
    Object.keys(LV).forEach(k => { const rs = list.filter(r => r.level === k); if (rs.length) p.append(el('div', 'small', `${LV[k]}: best ${Math.max(...rs.map(r => r.wpm))} WPM · average ${Math.round(rs.reduce((a, r) => a + r.wpm, 0) / rs.length)} WPM · ${rs.length} tests`)); });
    if (top.length) p.append(el('div', 'small muted', '🔑 Keys to practise: ' + top.map(([k]) => k).join(' ')));
    root.append(p);
  }

  $('#syncSlot').append(store.badge());
  store.syncNow();
  draw();
})();
