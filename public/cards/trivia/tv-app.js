/*
 * ============================================================================
 *  tv-app.js – 🧠 Trivia packs
 * ============================================================================
 *  Themed quiz packs (tv-data.js: Norway, Movies & TV, Cloud/IT/projects, Science, Geography,
 *  Music) plus packs you write yourself.
 *    ▶ Solo  – 10 questions, 15 s each; points for right answers + a speed bonus; best score per pack
 *    ⚡ Duel – plays the pack in ⚡ Live duel against your partner (when a Couple space is set up):
 *              the helper gets the questions, both of you answer at the same time
 *    ✎ My packs – make your own pack (3–10 questions, 2–4 answers each)
 *  Data (synced, trivia/packs.json): { id: 'best-<pack>', best, plays } and
 *  { id: 'pack-…', kind: 'pack', icon, name, qs } for your own packs.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('trivia');
  const store = HUB.records('trivia', 'trivia/packs.json');
  const root = $('#trx'), dlg = $('#dlg');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const packs = () => TV_PACKS.concat(store.all().filter(r => r.kind === 'pack' && !r.deleted).map(r => ({ id: r.id, icon: r.icon || '✨', name: r.name, qs: r.qs, mine: true })));
  let game = null, timer = null, quiet = false;
  store.onChange(() => { if (!game && !quiet) draw(); });

  function draw() {
    clearInterval(timer); game = null; root.textContent = '';
    root.append(el('p', 'muted', 'Pick a pack. Play alone for a high score – or ⚡ duel your partner live.'));
    const g = el('div', 'tv-grid');
    packs().forEach(p => {
      const best = store.get('best-' + p.id), t = el('article', 'tv-pack');
      t.append(el('span', 'tv-icon', p.icon), el('b', '', p.name), el('small', 'muted', `${p.qs.length} questions${best ? ` · best ${best.best}` : ''}`));
      const r = el('div', 'cp-row');
      r.append(btn('▶ Solo', 'primary sm', () => start(p)));
      if (window.COUPLE && COUPLE.ready()) r.append(btn('⚡ Duel', 'sm', () => duel(p), `Play ${p.name} live against your partner`));
      if (p.mine) r.append(btn('✎', 'sm', () => editor(p), 'Edit pack'));
      t.append(r); g.append(t);
    });
    const add = el('button', 'tv-pack tv-add'); add.type = 'button'; add.append(el('span', 'tv-icon', '＋'), el('b', '', 'Make your own pack')); add.onclick = () => editor(null);
    g.append(add); root.append(g);
  }

  /* -------------------------------- solo -------------------------------- */
  function start(p) {
    game = { p, qs: shuffle(p.qs).slice(0, 10).map(q => { const order = shuffle(q[1].map((o, i) => i)); return { q: q[0], options: order.map(i => q[1][i]), answer: order.indexOf(q[2]) }; }), i: 0, score: 0, right: 0 };
    ask();
  }
  function ask() {
    clearInterval(timer);
    const g = game, q = g.qs[g.i]; root.textContent = '';
    const head = el('div', 'cp-row'); head.append(el('b', 'grow', `${g.p.icon} ${g.p.name} · ${g.i + 1}/${g.qs.length}`), el('span', 'tv-score', `${g.score} pts`)); root.append(head);
    const bar = el('div', 'tv-bar'), fill = el('span'); bar.append(fill); root.append(bar, el('h2', 'tv-q', q.q));
    const opts = el('div', 'tv-opts'); root.append(opts);
    const t0 = Date.now(), LIMIT = 15000;
    const answer = i => {
      clearInterval(timer);
      const ms = Date.now() - t0, ok = i === q.answer;
      if (ok) { g.right++; g.score += 100 + Math.max(0, Math.round(50 * (1 - ms / LIMIT))); }
      [...opts.children].forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
      if (window.SND) SND.play(ok ? 'win' : 'tap');
      setTimeout(() => { g.i++; if (g.i < g.qs.length) ask(); else done(); }, 1100);
    };
    q.options.forEach((o, i) => opts.append(btn(o, 'tv-opt', () => answer(i))));
    timer = setInterval(() => { const left = LIMIT - (Date.now() - t0); fill.style.width = Math.max(0, left / LIMIT * 100) + '%'; if (left <= 0) answer(-1); }, 100);
  }
  function done() {
    const g = game, key = 'best-' + g.p.id, old = store.get(key) || { id: key, best: 0, plays: 0 };
    const record = g.score > old.best;
    quiet = true; store.put(Object.assign({}, old, { best: Math.max(old.best, g.score), plays: old.plays + 1 })); quiet = false;
    if (HUB.activity) HUB.activity.add('trivia', g.right);
    root.textContent = '';
    const box = el('section', 'tv-done');
    box.append(el('div', 'tv-big', record ? '🏆' : g.right >= 7 ? '🎉' : '💪'), el('h2', '', `${g.score} points`), el('p', '', `${g.right} of ${g.qs.length} right${record ? ' – new best!' : ` · best ${old.best}`}`));
    const r = el('div', 'cp-row'); r.append(btn('Play again', 'primary', () => start(g.p)), btn('Other packs', '', draw));
    box.append(r); root.append(box); game = null;
  }

  /* ---------------------------- live duel ---------------------------- */
  async function duel(p) {
    const qs = shuffle(p.qs).slice(0, 7).map(q => ({ q: q[0], options: q[1], answer: q[2] }));
    try { await COUPLE.act({ type: 'live.open', game: 'trivia', questions: qs, packName: p.name }); location.href = '../coupleduel/'; }
    catch (e) { HUB.toast(e.message); }
  }

  /* ------------------------------ editor ------------------------------ */
  function editor(p) {
    const qs = p ? p.qs.map(q => [q[0], q[1].slice(), q[2]]) : [['', ['', '', '', ''], 0]];
    dlg.textContent = '';
    const name = el('input'); name.maxLength = 40; name.placeholder = 'Pack name'; name.value = p ? p.name : '';
    const icon = el('input'); icon.maxLength = 4; icon.placeholder = '✨'; icon.value = p ? p.icon : '✨'; icon.className = 'tv-iconin';
    const list = el('div');
    const paint = () => {
      list.textContent = '';
      qs.forEach((q, n) => {
        const f = el('fieldset', 'tv-ed'); f.append(el('legend', '', `Question ${n + 1}`));
        const qi = el('input'); qi.maxLength = 160; qi.value = q[0]; qi.placeholder = 'The question'; qi.oninput = () => { q[0] = qi.value; }; f.append(qi);
        q[1].forEach((o, k) => {
          const r = el('label', 'tv-edopt'); const rb = el('input'); rb.type = 'radio'; rb.name = 'r' + n; rb.checked = q[2] === k; rb.onchange = () => { q[2] = k; }; rb.setAttribute('aria-label', 'Right answer');
          const oi = el('input'); oi.maxLength = 60; oi.value = o; oi.placeholder = k < 2 ? `Answer ${k + 1}` : `Answer ${k + 1} (optional)`; oi.oninput = () => { q[1][k] = oi.value; };
          r.append(rb, oi); f.append(r);
        });
        f.append(btn('Remove', 'sm', () => { qs.splice(n, 1); paint(); }));
        list.append(f);
      });
    };
    paint();
    dlg.append(el('h2', '', p ? '✎ Edit pack' : '＋ New pack'), el('p', 'muted small', 'Tick the right answer with the round button. 3–10 questions.'));
    const top = el('div', 'cp-row'); top.append(icon, name); dlg.append(top, list);
    const r = el('div', 'cp-row');
    r.append(btn('＋ Question', '', () => { if (qs.length < 10) { qs.push(['', ['', '', '', ''], 0]); paint(); } }), btn('Save', 'primary', () => {
      const clean = qs.map(q => { const opts = q[1].map(o => o.trim()), keep = opts.map((o, i) => [o, i]).filter(x => x[0]); const ans = keep.findIndex(x => x[1] === q[2]); return [q[0].trim(), keep.map(x => x[0]), ans]; }).filter(q => q[0] && q[1].length >= 2 && q[2] >= 0);
      if (!name.value.trim()) return HUB.toast('Give the pack a name');
      if (clean.length < 3) return HUB.toast('At least 3 complete questions (with the right answer ticked)');
      store.put({ id: p ? p.id : 'pack-' + HUB.newId(), kind: 'pack', icon: icon.value.trim() || '✨', name: name.value.trim(), qs: clean });
      dlg.close(); HUB.toast('Pack saved');
    }));
    if (p) r.append(btn('Delete pack', 'danger', () => { if (confirm('Delete this pack?')) { store.remove(p.id); dlg.close(); } }));
    r.append(btn('Cancel', '', () => dlg.close()));
    dlg.append(r); dlg.showModal();
  }
  draw();
})();
