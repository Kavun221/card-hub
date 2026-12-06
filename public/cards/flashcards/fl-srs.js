/*
 * ============================================================================
 *  fl-srs.js – Flashcards: the cards and the "when does it come back" rules
 * ============================================================================
 *  A card (synced: flashcards/cards.json):
 *    { id, deck, front, back, src: { quiz, q } | null,
 *      due (time it should be shown again), ivl (days), ease, reps, lapses }
 *
 *  Spaced repetition (a simple version of the well-known SM-2 method):
 *    Again  → you didn't know it: back in 10 minutes, counts as a lapse, gets a bit harder
 *    Hard   → interval × 1.2 (at least 1 day), slightly harder
 *    Good   → 1 day, then 3 days, then interval × ease (ease starts at 2.5)
 *    Easy   → like Good but longer (× 1.3 extra), slightly easier
 *  So cards you know come back after days, weeks, months; cards you miss come back soon.
 *
 *  Functions (window.FL)
 *    FL.store                  the synced record list (assets/records.js)
 *    FL.cards(deck?) · FL.decks() → [{ name, total, due, fresh }] · FL.due(deck?)
 *    FL.rate(card, grade)      grade 0 Again · 1 Hard · 2 Good · 3 Easy – saves the card
 *    FL.preview(card, grade)   the interval a button would give ("3 d") – shown on the buttons
 *    FL.fromQuestion(quiz, q)  a quiz question → { front, back }
 *    FL.importQuiz(quiz, ids, deck)   add cards for these question ids (skips ones you already have)
 * ============================================================================
 */
window.FL = window.FL || {};
(function (FL) {
  'use strict';
  const DAY = 86400000, MIN = 60000;
  FL.store = HUB.records('flashcards', 'flashcards/cards.json');
  FL.cards = deck => FL.store.all().filter(c => !deck || c.deck === deck);
  FL.isDue = c => (c.due || 0) <= Date.now();
  FL.due = deck => FL.cards(deck).filter(FL.isDue).sort((a, b) => (a.reps === 0) - (b.reps === 0) || (a.due || 0) - (b.due || 0));   // reviews first, then new
  FL.decks = () => {
    const m = new Map();
    FL.cards().forEach(c => {
      const d = m.get(c.deck) || { name: c.deck, total: 0, due: 0, fresh: 0, learned: 0 };
      d.total++; if (FL.isDue(c)) d.due++; if (!c.reps) d.fresh++; if ((c.ivl || 0) >= 21) d.learned++;
      m.set(c.deck, d);
    });
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  };

  function schedule(c, grade) {
    const n = { ivl: c.ivl || 0, ease: c.ease || 2.5, reps: c.reps || 0, lapses: c.lapses || 0 };
    if (grade === 0) { n.lapses++; n.reps = 0; n.ivl = 0; n.ease = Math.max(1.3, n.ease - 0.2); n.due = Date.now() + 10 * MIN; return n; }
    if (grade === 1) { n.ivl = Math.max(1, n.reps === 0 ? 1 : n.ivl * 1.2); n.ease = Math.max(1.3, n.ease - 0.15); }
    if (grade === 2) n.ivl = n.reps === 0 ? 1 : n.reps === 1 ? 3 : n.ivl * n.ease;
    if (grade === 3) { n.ivl = n.reps === 0 ? 4 : Math.max(n.ivl * n.ease * 1.3, n.ivl + 1); n.ease += 0.15; }
    n.ivl = Math.min(3650, Math.round(n.ivl * 10) / 10);
    n.reps++;
    n.due = Date.now() + n.ivl * DAY;
    return n;
  }
  FL.rate = (card, grade) => { if (HUB.activity) HUB.activity.add('flash'); if (grade === 0 && window.MK && MK.addFlash) MK.addFlash(card);   // “Again” → Mistake notebook
    return FL.store.put(Object.assign(card, schedule(card, grade), { last: Date.now() })); };   // each review = 2 XP (Achievements)
  FL.preview = (card, grade) => { const n = schedule(card, grade); if (grade === 0) return '10 min'; const d = n.ivl; return d < 30 ? Math.round(d) + ' d' : d < 365 ? Math.round(d / 30) + ' mo' : (d / 365).toFixed(1) + ' y'; };

  /** A Quiz Trainer question → front + back text */
  FL.fromQuestion = q => {
    const clean = t => String(t || '').trim();
    let front = clean(q.question), back = '';
    if (q.type === 'match') {
      front += '\n\n' + (q.pairs || []).map(p => '• ' + clean(p.text)).join('\n');
      back = (q.pairs || []).map(p => `${clean(p.text)} → ${clean(p.answer)}`).join('\n');
    } else if (q.options && q.options.length) {
      front += '\n\n' + q.options.map(o => `${o.key}. ${clean(o.text)}`).join('\n');
      back = (q.answer || []).map(k => { const o = q.options.find(x => x.key === k); return `${k}. ${o ? clean(o.text) : ''}`; }).join('\n') || '(no answer saved)';
    } else back = (q.answer || []).join(', ');
    if (q.explanation) back += '\n\n💡 ' + clean(q.explanation);
    return { front, back };
  };
  FL.importQuiz = (quiz, ids, deck) => {
    const have = new Set(FL.cards().filter(c => c.src && c.src.quiz === quiz.id).map(c => c.src.q));
    let added = 0;
    quiz.questions.filter(q => ids.includes(q.id) && !have.has(q.id)).forEach(q => {
      const { front, back } = FL.fromQuestion(q);
      FL.store.put({ deck, front, back, src: { quiz: quiz.id, q: q.id }, due: Date.now(), ivl: 0, ease: 2.5, reps: 0, lapses: 0 });
      added++;
    });
    return added;
  };
})(window.FL);
