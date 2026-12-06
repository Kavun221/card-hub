/* qc-app.js – Quick capture page: the same form as the ➕ button, full size (load last).
   Handy as a Home Screen shortcut: open this card and type straight away.
   Below the form: the 📥 Inbox – sort captured thoughts into notes, tasks, gift ideas, flashcards or events. */
(function () {
  'use strict';
  HUB.cardShell('capture');
  const box = HUB.$('#qc');
  const show = k => { HUB.store.set('qcLast', k); QC.form(box, k, show); };
  const s = document.createElement('link'); s.rel = 'stylesheet'; s.href = 'capture.css'; document.head.append(s);
  QC.form(box, HUB.store.get('qcLast', 'note'), show);
  box.classList.add('qc-page');
  const ib = document.createElement('div'); ib.className = 'qc-page qc-inbox'; box.after(ib);   // 📥 sort what you captured
  QC.inbox(ib);
})();
