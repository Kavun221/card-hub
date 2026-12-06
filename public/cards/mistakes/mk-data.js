/*
 * mk-data.js – Mistake notebook data (also loaded by Mock exam, Boss battles and Speed round)
 *   One synced record per question you got wrong (mistakes/list.json):
 *     { id: '<quiz>|<question>', quiz, qid, count, last, from: ['boss', 'speed', …], note, understood }
 *   MK.add(quizId, questionId, from)  counts a mistake (a new mistake re-opens an "understood" one)
 *   MK.addFlash(card)                 a flashcard you pressed "Again" on (quiz 'flashcards'; the front,
 *                                     back and deck are stored in the record, because they are not quiz questions)
 *   MK.store                          the record list (assets/records.js)
 */
window.MK = window.MK || {};
(function (MK) {
  'use strict';
  MK.store = HUB.records('mistakes', 'mistakes/list.json');
  MK.add = (quiz, qid, from) => {
    if (!quiz || !qid) return;
    const id = (quiz + '|' + qid).slice(0, 120);
    const r = Object.assign({ id, quiz, qid, count: 0, from: [], note: '', understood: false }, MK.store.get(id) || {});
    r.count++; r.last = Date.now(); r.understood = false;
    if (from && !r.from.includes(from)) r.from = r.from.concat(from);
    MK.store.put(r);
  };
  MK.addFlash = card => {
    if (!card || !card.id || card.src) return;              // cards made from quizzes are counted as quiz mistakes already
    const id = ('flashcards|' + card.id).slice(0, 120);
    const r = Object.assign({ id, quiz: 'flashcards', qid: card.id, count: 0, from: ['flashcards'], note: '', understood: false }, MK.store.get(id) || {});
    r.count++; r.last = Date.now(); r.understood = false;
    r.q = String(card.front || '').slice(0, 500); r.a = String(card.back || '').slice(0, 500); r.deck = String(card.deck || '').slice(0, 60);
    MK.store.put(r);
  };
})(window.MK);
