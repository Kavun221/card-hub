/* qc-app.js – Quick capture page: the same form as the ➕ button, full size (load last).
   Handy as a Home Screen shortcut: open this card and type straight away. */
(function () {
  'use strict';
  HUB.cardShell('capture');
  const box = HUB.$('#qc');
  const show = k => { HUB.store.set('qcLast', k); QC.form(box, k, show); };
  const s = document.createElement('link'); s.rel = 'stylesheet'; s.href = 'capture.css'; document.head.append(s);
  QC.form(box, HUB.store.get('qcLast', 'note'), show);
  box.classList.add('qc-page');
})();
