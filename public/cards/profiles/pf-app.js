/*
 * ============================================================================
 *  pf-app.js – 👤 Profiles (Cardex itself)
 * ============================================================================
 *  Share one phone or PC: every person gets their own Cardex – own extensions, XP, notes,
 *  settings and their OWN GitHub sync (data repo + token). How the switch works is explained in
 *  assets/profiles.js. Here you can: see who is active, switch, add a person (name + emoji),
 *  rename and delete (only someone who is not active; their data on this device is removed).
 *  With two or more profiles the main page navbar shows the active person's emoji – tap it to switch.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('profiles');
  const P = HUB.profiles, root = $('#prx2'), dlg = $('#dlg');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const EMOJI = ['🙂', '😎', '🦊', '🐼', '🐱', '🦄', '🌸', '⚡', '🎮', '📚', '🚀', '🌙'];
  const kb = n => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;

  function draw() {
    root.textContent = '';
    const a = P.active();
    root.append(el('p', 'muted', 'Each person on this device has their own Cardex – their own extensions, progress, settings and GitHub sync.'));
    const g = el('div', 'pf-grid');
    P.list().forEach(p => {
      const on = p.id === a.id, c = el('article', 'pf-card' + (on ? ' on' : ''));
      c.append(el('span', 'pf-emoji', p.emoji), el('b', '', p.name), el('small', 'muted', on ? `Active · ${kb(P.size(p.id))}` : kb(P.size(p.id))));
      const r = el('div', 'cp-row');
      if (!on) r.append(btn('Switch ▶', 'primary sm', () => { HUB.toast(`Switching to ${p.name}…`); setTimeout(() => P.switchTo(p.id), 250); }));
      r.append(btn('✎', 'sm', () => edit(p), `Rename ${p.name}`));
      if (!on) r.append(btn('🗑', 'sm', () => { if (confirm(`Delete ${p.name}'s profile and all their Cardex data on this device? (Their GitHub copy stays.)`)) { P.remove(p.id); draw(); } }, `Delete ${p.name}`));
      c.append(r); g.append(c);
    });
    const add = el('button', 'pf-card pf-add'); add.type = 'button'; add.append(el('span', 'pf-emoji', '＋'), el('b', '', 'Add a person')); add.onclick = () => edit(null);
    g.append(add); root.append(g);
    root.append(el('p', 'muted small', 'Good to know: big offline files (Library books, Quiz Trainer files, cached voices) are shared on this device. Everything else is per person.'));
  }
  function edit(p) {
    dlg.textContent = '';
    const f = el('form'); f.method = 'dialog';
    const n = el('input'); n.maxLength = 24; n.placeholder = 'Name'; n.value = p ? p.name : ''; n.required = true;
    let em = p ? p.emoji : EMOJI[Math.floor(Math.random() * EMOJI.length)];
    const pick = el('div', 'pf-pick');
    const paint = () => { pick.textContent = ''; EMOJI.forEach(e => { const b = el('button', 'pf-e' + (e === em ? ' on' : ''), e); b.type = 'button'; b.onclick = () => { em = e; paint(); }; pick.append(b); }); };
    paint();
    f.append(el('h2', '', p ? '✎ Edit profile' : '＋ New profile'), n, pick);
    const r = el('div', 'cp-row'), ok = el('button', 'btn primary', 'Save'); ok.type = 'submit'; r.append(ok, btn('Cancel', '', () => dlg.close())); f.append(r);
    f.onsubmit = e => { e.preventDefault(); try { if (p) P.rename(p.id, n.value, em); else P.add(n.value, em); dlg.close(); draw(); } catch (err) { HUB.toast(err.message); } };
    dlg.append(f); dlg.showModal(); n.focus();
  }
  draw();
})();
