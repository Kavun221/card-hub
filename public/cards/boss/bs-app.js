/*
 * bs-app.js – Boss battles (load last)
 *   Pick a quiz (any topic) → its boss appears (bs-monsters.js). Answer multiple-choice
 *   questions from that quiz:
 *     right  → you hit the boss for 10–14 damage; answered within 8 s = critical ×1.5
 *     wrong  → the boss hits you: you lose a ❤️ (3 hearts). The right answer is shown.
 *   Boss HP 100 (the rare Exam Dragon: 150 – it appears when Exam Planner has an exam
 *   within 7 days that uses this quiz). Win = HP 0. Lose = no hearts or no questions left.
 *   Logged for XP (HUB.activity: 'boss' per fight, 'bossWin' per win); wrong answers go to the
 *   Mistake notebook (MK.add). Wins per boss are remembered on this device (hub:bossWins).
 *   🃏 Card battles: every Flashcards deck with 4+ cards is a boss too – the front is the question,
 *   the right back and 3 other backs from the deck are the choices (deckQuiz()).
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('boss');
  const root = $('#bs');
  let fight = null;
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const usable = q => q.type !== 'match' && q.type !== 'text' && (q.options || []).length > 1 && (q.answer || []).length > 0;
  const exams = () => (HUB.store.get('rec:exams', []) || []).filter(e => !e.deleted && e.date && !e.result);
  const isDragon = quizId => exams().some(e => (e.quizIds || []).includes(quizId) && (new Date(e.date + 'T09:00') - Date.now()) / 86400000 <= 7 && new Date(e.date + 'T23:59') > Date.now());

  /** a Flashcards deck as a quiz: front = question, back = the right choice among 4 */
  const deckCards = () => (HUB.store.get('rec:flashcards', []) || []).filter(c => !c.deleted && c.front && c.back);
  function deckQuiz(deck) {
    const cards = deckCards().filter(c => (c.deck || 'Cards') === deck), backs = [...new Set(cards.map(c => c.back))];
    return { id: 'deck:' + deck, title: '🗂️ ' + deck, questions: cards.map(c => { const wrong = shuffle(backs.filter(b => b !== c.back)).slice(0, 3); const opts = shuffle([c.back].concat(wrong)).map((t, i) => ({ key: String.fromCharCode(65 + i), text: t })); return { id: c.id, question: c.front, options: opts, answer: [opts.find(o => o.text === c.back).key], category: deck }; }) };
  }
  async function lobby() {
    fight = null; root.textContent = '';
    const decks = Object.entries(deckCards().reduce((a, c) => { const d = c.deck || 'Cards'; a[d] = (a[d] || 0) + 1; return a; }, {})).filter(([, n]) => n >= 4);
    const quizzes = (await HUB.data.quizzes()).concat(decks.map(([d, n]) => ({ id: 'deck:' + d, title: `🗂️ ${d} (${n} flashcards)`, deck: d })));
    if (!quizzes.length) { const e = el('div', 'empty'); e.append(el('div', 'big', '🐉'), el('p', '', 'Bosses are made from your quizzes and flashcard decks (4+ cards). Import a quiz in Quiz Trainer or make flashcards first.')); const a = el('a', 'btn primary', 'Open Quiz Trainer'); a.href = '../quiz-trainer/'; e.append(a); root.append(e); return; }
    root.append(el('p', 'muted', 'Choose your opponent. Every quiz – any topic – has its own boss. Right answers hit, wrong answers cost a heart.'));
    const wins = HUB.store.get('bossWins', {}) || {};
    const grid = el('div', 'bgrid');
    quizzes.forEach(q => {
      const dragon = isDragon(q.id), m = BS.monster(q.id, { dragon });
      const c = el('button', 'bcard' + (dragon ? ' dragon' : '')); c.type = 'button';
      const art = el('div', 'bart'); art.innerHTML = m.svg;          // fixed markup from numbers only (see bs-monsters.js)
      c.append(art, el('div', 'bname', m.name), el('div', 'small muted', q.title), el('div', 'small', dragon ? '🔥 Rare exam boss – exam this week!' : wins[q.id] ? `🏆 Beaten ${wins[q.id]}×` : 'Not beaten yet'));
      c.onclick = () => start(q, dragon);
      grid.append(c);
    });
    root.append(grid);
  }

  async function start(meta, dragon) {
    const quiz = meta.deck ? deckQuiz(meta.deck) : await HUB.data.quiz(meta.id);
    const qs = shuffle((quiz.questions || []).filter(usable));
    if (qs.length < 3) { HUB.toast('This quiz needs at least 3 multiple-choice questions with answers'); return; }
    const m = BS.monster(meta.id, { dragon });
    fight = { quiz, m, dragon, qs, i: 0, hp: dragon ? 150 : 100, max: dragon ? 150 : 100, hearts: 3, shownAt: Date.now(), log: [], locked: false };
    HUB.activity.add('boss');
    if (window.SND) SND.unlock();
    turn();
  }

  function turn() {
    const f = fight; root.textContent = '';
    const arena = el('div', 'arena' + (f.dragon ? ' dragon' : ''));
    const hpw = el('div', 'hp'); const hpb = el('div', 'hpbar'); const hpf = el('div'); hpf.style.width = (f.hp / f.max * 100) + '%'; hpb.append(hpf);
    hpw.append(el('div', 'bname', `${f.m.name}  ${Math.max(0, Math.ceil(f.hp))}/${f.max}`), hpb);
    const art = el('div', 'bart big'); art.id = 'bossArt'; art.innerHTML = f.m.svg;
    arena.append(hpw, art, el('div', 'hearts', '❤️'.repeat(f.hearts) + '🖤'.repeat(3 - f.hearts)));
    root.append(arena);
    if (f.hp <= 0 || f.hearts <= 0 || f.i >= f.qs.length) return end();
    const q = f.qs[f.i];
    const card = el('div', 'panel');
    card.append(el('div', 'small muted', `Question ${f.i + 1} · ${q.category || f.quiz.title}`));
    String(q.question).split(/\n{2,}/).forEach(t => card.append(el('p', 'qtext', t)));
    const multi = q.answer.length > 1;
    if (multi) card.append(el('p', 'small muted', `Choose ${q.answer.length}, then Attack.`));
    const picked = new Set();
    const opts = shuffle(q.options);
    opts.forEach(o => {
      const b = el('button', 'opt', o.text); b.type = 'button'; b.dataset.k = o.key;
      b.onclick = () => { if (f.locked) return; if (!multi) { picked.clear(); picked.add(o.key); answer(q, picked, card); } else { picked.has(o.key) ? picked.delete(o.key) : picked.add(o.key); b.classList.toggle('sel'); } };
      card.append(b);
    });
    if (multi) card.append(btn('⚔️ Attack', 'primary', () => { if (!f.locked && picked.size) answer(q, picked, card); }));
    root.append(card);
    f.shownAt = Date.now();
  }

  function answer(q, picked, card) {
    const f = fight; f.locked = true;
    const want = new Set(q.answer), ok = picked.size === want.size && [...picked].every(k => want.has(k));
    card.querySelectorAll('.opt').forEach(b => { if (want.has(b.dataset.k)) b.classList.add('right'); else if (picked.has(b.dataset.k)) b.classList.add('wrong'); });
    const art = $('#bossArt');
    if (ok) {
      const crit = Date.now() - f.shownAt < 8000, dmg = Math.round((10 + Math.random() * 4) * (crit ? 1.5 : 1));
      f.hp -= dmg; art.classList.add('hit'); if (window.SND) SND.play('hit');
      card.append(el('div', 'dmg', `${crit ? '💥 CRITICAL! ' : '⚔️ '}-${dmg} HP`));
    } else {
      f.hearts--; root.querySelector('.arena').classList.add('ouch'); if (window.SND) SND.play('wrong');
      if (window.MK && !String(f.quiz.id).startsWith('deck:')) MK.add(f.quiz.id, q.id, 'boss');
      card.append(el('div', 'dmg bad', '💔 The boss hits you!'));
      if (q.explanation) card.append(el('p', 'small muted', '💡 ' + q.explanation));
    }
    f.i++;
    setTimeout(() => { f.locked = false; turn(); }, ok ? 900 : 2200);
  }

  function end() {
    const f = fight, won = f.hp <= 0;
    if (won) { HUB.activity.add('bossWin'); const w = HUB.store.get('bossWins', {}) || {}; w[f.quiz.id] = (w[f.quiz.id] || 0) + 1; HUB.store.set('bossWins', w); }
    if (window.SND) SND.play(won ? 'win' : 'lose');
    const p = el('div', 'panel endp ' + (won ? 'won' : 'lost'));
    p.append(el('div', 'big-t', won ? '🏆 Victory!' : '💀 Defeated'), el('p', '', won ? `You beat ${f.m.name}! +70 XP` : `${f.m.name} won this time. +10 XP for trying – wrong answers are in your Mistake notebook.`));
    const r = el('div', 'row center'); r.append(btn('⚔️ Fight again', 'primary', () => start({ id: f.quiz.id }, f.dragon)), btn('Choose another boss', '', lobby));
    p.append(r); root.append(p);
    root.querySelector('#bossArt').classList.add(won ? 'gone' : 'laugh');
  }

  lobby();
  window.BOSS = { state: () => fight };
  const fl = HUB.records('flashcards', 'flashcards/cards.json');   // flashcard decks can be bosses too
  fl.onChange(() => { if (!fight) lobby(); }); fl.syncNow();
})();
