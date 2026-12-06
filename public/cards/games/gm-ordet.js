/*
 * gm-ordet.js – Ordet: guess the 5-letter word in 6 tries (Norwegian or English).
 *   Colours after each guess: 🟩 right letter in the right place · 🟨 in the word, other place ·
 *   ⬛ not in the word. The on-screen keyboard shows what you know (æ ø å for Norwegian).
 *   📅 Daily puzzle = the same word for everyone today (seed = date). Any 5 letters are accepted
 *   as a guess. Score = the number of tries (score type 'tries': lower is better).
 */
(function () {
  'use strict';
  const { el } = HUB;
  const RAW = {
    no: `SKOLE BOKEN ELVEN FJELL BYGDA HYTTE HØSTE VÅREN VÆRET SNØEN REGNE SOLEN MÅNEN HAVET EPLER PÆRER BANAN OSTEN SMØRE KAFFE HUSET BILEN TOGET BÅTEN FLYET VEIEN GATEN BYENE NORGE HJELP TANTE ONKEL BESTE GLEDE LYKKE TRIST GLADE STORE SMALE TYNNE VARME KALDE LUKKE ÅPNET SPISE SOVER LESER SKRIV TENKE HØRER SYNGE DANSE LØPER HOPPE KJØPE SELGE BETAL KRONE TIMEN MÅNED DAGEN KVELD LUNSJ LAMPE VINDU DØREN TAKET BADET SENGA PUTEN TEPPE BUKSE JAKKE SKOEN GRESS SAUEN FISKE STEIN SPILL KORTE BREVE VENTE KOMME REISE FERIE HAGEN BLOMS TOMAT POTET LØKEN SUPPE GRØNN SVART LILLA BRUNT HVITT`,
    en: `APPLE BEACH BRAIN BREAD BRUSH CHAIR CHESS CLOUD CRANE DANCE DREAM EARTH FIELD FLAME FRUIT GHOST GRAPE GREEN HEART HONEY HOUSE JUICE KNIFE LEMON LIGHT MAGIC MONEY MUSIC NIGHT OCEAN PAINT PEACE PIANO PLANT QUEEN RADIO RIVER ROBOT SALAD SHEEP SHIRT SMILE SNAKE SPACE SPOON STONE STORM SUGAR TABLE TIGER TOAST TRAIN WATER WHALE WORLD ZEBRA CLOCK CROWN DRIVE EAGLE FENCE FLOOR GLASS HORSE LEARN LUNCH MANGO MOUSE NURSE OLIVE PARTY PHONE PILOT PIZZA QUIET SCALE SHARE SHELF SKILL SLEEP SPARK STUDY SWEET THINK TOWER TRUST UNCLE VOICE WATCH WHEAT WRITE AZURE CABLE CODES DEBUG LOGIN ADMIN STACK QUERY CACHE PROXY`
  };
  const WORDS = { no: RAW.no.split(/\s+/).filter(w => [...w].length === 5), en: RAW.en.split(/\s+/).filter(w => w.length === 5) };
  const KEYS = { no: ['QWERTYUIOPÅ', 'ASDFGHJKLØÆ', '↵ZXCVBNM⌫'], en: ['QWERTYUIOP', 'ASDFGHJKL', '↵ZXCVBNM⌫'] };
  /** colours for one guess, counting double letters correctly */
  function score(guess, word) {
    const g = [...guess], w = [...word], out = Array(5).fill('miss'), left = {};
    w.forEach((c, i) => { if (g[i] === c) out[i] = 'hit'; else left[c] = (left[c] || 0) + 1; });
    g.forEach((c, i) => { if (out[i] !== 'hit' && left[c]) { out[i] = 'near'; left[c]--; } });
    return out;
  }
  GM.ordetScore = score;
  GM.register({
    id: 'ordet', name: 'Ordet', icon: '🟩', score: 'tries', levels: [{ id: 'no', name: '🇳🇴 Norsk' }, { id: 'en', name: '🇬🇧 English' }],
    about: 'Guess the 5-letter word in six tries – in Norwegian or English.',
    help: { goal: 'Find the hidden 5-letter word in 6 guesses.', how: ['Type a 5-letter word and press ↵.', '🟩 = right letter, right place · 🟨 = in the word but somewhere else · ⬛ = not in the word.', 'The keyboard keeps the colours so you know which letters are left.'], tip: 'Start with a word with many different common letters (e.g. “SOLEN” or “CRANE”).', levels: 'Norsk uses æ, ø and å; English uses A–Z.', score: 'The number of tries you needed – fewer is better.' },
    start(box, { level, rng }, api) {
      const list = WORDS[level] || WORDS.en, word = list[Math.floor(rng() * list.length)];
      const rows = [], known = {}; let cur = '', over = false;
      const wrap = el('div', 'od'); const grid = el('div', 'od-grid'); const msg = el('div', 'od-msg'); const kb = el('div', 'od-kb');
      for (let r = 0; r < 6; r++) { const row = el('div', 'od-row'); for (let c = 0; c < 5; c++) row.append(el('span', 'od-c', '')); grid.append(row); }
      KEYS[level === 'no' ? 'no' : 'en'].forEach(line => { const kr = el('div', 'od-kr'); [...line].forEach(k => { const b = el('button', 'od-k' + (k === '↵' || k === '⌫' ? ' wide' : ''), k); b.type = 'button'; b.dataset.k = k; b.onclick = () => press(k); kr.append(b); }); kb.append(kr); });
      wrap.append(grid, msg, kb); box.append(wrap);
      function paint() {
        [...grid.children].forEach((row, r) => { const g = r < rows.length ? rows[r].g : r === rows.length ? cur : ''; [...row.children].forEach((c, i) => { c.textContent = [...g][i] || ''; c.className = 'od-c' + (r < rows.length ? ' ' + rows[r].s[i] : [...g][i] ? ' typed' : ''); }); });
        kb.querySelectorAll('.od-k').forEach(b => { const s = known[b.dataset.k]; b.className = 'od-k' + (b.classList.contains('wide') ? ' wide' : '') + (s ? ' ' + s : ''); });
        api.setInfo(`${rows.length} / 6`);
      }
      function press(k) {
        if (over) return;
        if (k === '⌫') cur = [...cur].slice(0, -1).join('');
        else if (k === '↵') {
          if ([...cur].length !== 5) { msg.textContent = 'Five letters, please'; return; }
          const s = score(cur, word); rows.push({ g: cur, s });
          [...cur].forEach((c, i) => { const rank = { hit: 3, near: 2, miss: 1 }; if (!known[c] || rank[s[i]] > rank[known[c]]) known[c] = s[i]; });
          cur = ''; msg.textContent = '';
          if (s.every(x => x === 'hit')) { over = true; paint(); msg.textContent = ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'][rows.length - 1]; return setTimeout(() => api.finish({ won: true, score: rows.length, extra: `${rows.length}/6 – ${word}` }), 900); }
          if (rows.length >= 6) { over = true; paint(); msg.textContent = `The word was ${word}`; return setTimeout(() => api.finish({ won: false, score: 7, extra: `The word was ${word}` }), 1400); }
        } else if ([...cur].length < 5) cur += k;
        paint();
      }
      const onKey = e => { if (e.ctrlKey || e.metaKey) return; const k = e.key.toUpperCase(); if (k === 'ENTER') press('↵'); else if (k === 'BACKSPACE') press('⌫'); else if (/^[A-ZÆØÅ]$/.test(k) && (level === 'no' || /^[A-Z]$/.test(k))) press(k); };
      document.addEventListener('keydown', onKey);
      paint();
      return { destroy() { document.removeEventListener('keydown', onKey); }, noResume: true };
    }
  });
})();
