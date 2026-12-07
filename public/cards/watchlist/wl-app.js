/*
 * ============================================================================
 *  wl-app.js – 🍿 Shared watch-list (a Couple extension)
 * ============================================================================
 *  Movies and series you want to watch together (great for 💌 Date night movie nights).
 *    ＋ add a title (movie / series, year, a note) · 👍 vote – titles you BOTH want float to the top
 *    🎲 Pick for tonight – a random title, weighted towards the ones you both voted for
 *    ✓ Watched – each of you gives it 1–5 ⭐; the Watched tab shows your two ratings side by side
 *  Movie & series picks can add straight to this list (its 💞 button) when a Couple space is set up.
 *  Data: watch [{ id, title, kind, year, note, by, votes, watched, rating }] in the Couple helper.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('watchlist');
  const root = $('#wax'), dlg = $('#dlg');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const field = (label, input) => { const l = el('label', 'cp-field'); l.append(el('span', '', label), input); return l; };
  let tab = 'todo', kind = 'all';
  if (!COUPLE.gate(root)) return;
  const act = m => COUPLE.act(m).catch(e => HUB.toast(e.message));

  function draw() {
    const s = COUPLE.state; if (!s) return;
    const me = COUPLE.me, you = COUPLE.partner(), all = s.watch || [];
    root.textContent = '';
    const hero = el('section', 'cp-hero');
    hero.append(el('h2', '', '🍿 Our watch-list'), el('p', '', `${all.filter(w => !w.watched).length} to watch · ${all.filter(w => w.watched).length} watched together`));
    const on = el('span'); hero.append(on); COUPLE.status(on);
    root.append(hero);
    const row = el('div', 'cp-row wl-bar');
    row.append(btn('＋ Add a title', 'primary', add), btn('🎲 Pick for tonight', '', pickTonight));
    [['todo', 'To watch'], ['done', 'Watched']].forEach(([k, t]) => row.append(btn(t, 'sm' + (tab === k ? ' primary' : ''), () => { tab = k; draw(); })));
    [['all', 'All'], ['movie', '🎬 Movies'], ['series', '📺 Series']].forEach(([k, t]) => row.append(btn(t, 'sm' + (kind === k ? ' primary' : ''), () => { kind = k; draw(); })));
    root.append(row);
    const list = all.filter(w => (tab === 'todo' ? !w.watched : w.watched) && (kind === 'all' || w.kind === kind))
      .sort((a, b) => tab === 'todo' ? (b.votes.length - a.votes.length) || (b.added - a.added) : String(b.watched).localeCompare(String(a.watched)));
    const box = el('div', 'wl-list');
    if (!list.length) box.append(el('p', 'cp-empty', tab === 'todo' ? 'Nothing here yet – add something you both want to see.' : 'Nothing watched yet.'));
    list.forEach(w => {
      const c = el('article', 'wl-item' + (w.votes.length === 2 ? ' both' : ''));
      const main = el('div', 'grow');
      main.append(el('b', '', `${w.kind === 'series' ? '📺' : '🎬'} ${w.title}${w.year ? ' (' + w.year + ')' : ''}`), el('small', 'muted', ` · added by ${w.by === me ? 'you' : COUPLE.name(w.by)}`));
      if (w.note) main.append(el('p', 'small', w.note));
      if (w.votes.length === 2 && !w.watched) main.append(el('span', 'cp-badge cp-turn', '💞 You both want this'));
      if (w.watched) main.append(el('p', 'small', `⭐ You: ${w.rating[me] || '–'} · ${COUPLE.name(you)}: ${w.rating[you] || '–'} · ${w.watched}`));
      c.append(main);
      if (!w.watched) {
        c.append(btn(`👍 ${w.votes.length}`, 'sm' + (w.votes.includes(me) ? ' primary' : ''), () => act({ type: 'watch.vote', id: w.id }), 'I want to watch this'), btn('✓', 'sm', () => rate(w), 'Watched'));
      } else if (!w.rating[me]) c.append(btn('⭐ Rate', 'sm', () => rate(w)));
      c.append(btn('🗑', 'sm', () => { if (confirm(`Remove “${w.title}”?`)) act({ type: 'watch.remove', id: w.id }); }, 'Remove'));
      box.append(c);
    });
    root.append(box);
  }
  function add() {
    dlg.textContent = '';
    const f = el('form'); f.method = 'dialog';
    const t = el('input'); t.maxLength = 100; t.required = true; t.placeholder = 'Title';
    const k = el('select'); k.append(new Option('🎬 Movie', 'movie'), new Option('📺 Series', 'series'));
    const y = el('input'); y.inputMode = 'numeric'; y.maxLength = 4; y.placeholder = 'e.g. 2014';
    const n = el('input'); n.maxLength = 200; n.placeholder = 'Why? Where to stream it?';
    f.append(el('h2', '', '🍿 Add to our list'), field('Title', t), field('Type', k), field('Year (optional)', y), field('Note (optional)', n));
    const r = el('div', 'cp-row'), ok = el('button', 'btn primary', 'Add'); ok.type = 'submit'; r.append(ok, btn('Cancel', '', () => dlg.close())); f.append(r);
    f.onsubmit = async e => { e.preventDefault(); try { await COUPLE.act({ type: 'watch.add', title: t.value, kind: k.value, year: y.value, note: n.value }); dlg.close(); } catch (err) { HUB.toast(err.message); } };
    dlg.append(f); dlg.showModal(); t.focus();
  }
  function rate(w) {
    dlg.textContent = '';
    dlg.append(el('h2', '', `⭐ ${w.title}`), el('p', 'muted', 'How was it? (your partner rates it too)'));
    const r = el('div', 'cp-row');
    [1, 2, 3, 4, 5].forEach(n => r.append(btn('⭐'.repeat(n), 'sm', async () => { await act({ type: 'watch.done', id: w.id, rating: n }); dlg.close(); })));
    dlg.append(r, el('div', 'cp-row'));
    dlg.lastChild.append(btn('Watched – rate later', '', async () => { await act({ type: 'watch.done', id: w.id }); dlg.close(); }), btn('Cancel', '', () => dlg.close()));
    dlg.showModal();
  }
  function pickTonight() {
    const todo = (COUPLE.state.watch || []).filter(w => !w.watched && (kind === 'all' || w.kind === kind));
    if (!todo.length) return HUB.toast('Add some titles first');
    const bag = todo.flatMap(w => Array(w.votes.length === 2 ? 3 : 1).fill(w));
    const w = bag[Math.floor(Math.random() * bag.length)];
    dlg.textContent = '';
    dlg.append(el('p', 'mj-pop', '🎲 Tonight you watch…'), el('h2', 'wl-pick', `${w.kind === 'series' ? '📺' : '🎬'} ${w.title}`));
    const r = el('div', 'cp-row'); r.append(btn('Another one', '', pickTonight), btn('Perfect!', 'primary', () => { dlg.close(); COUPLE.burst('🍿'); })); dlg.append(r);
    if (!dlg.open) dlg.showModal();
  }
  root.append(el('p', 'cp-empty', 'Getting the popcorn…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
