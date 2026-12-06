/*
 * mk-data.js – Mistake notebook data (also loaded by Mock exam, Boss battles and Speed round)
 *   One synced record per question you got wrong (mistakes/list.json):
 *     { id: '<quiz>|<question>', quiz, qid, count, last, from: ['boss', 'speed', …], note, understood }
 *   MK.add(quizId, questionId, from)  counts a mistake (a new mistake re-opens an "understood" one)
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
})(window.MK);
