/*
 * fl-app.js – Flashcards: the screens (load last)
 *   home()            due today, decks (Review / Browse), + New card, + From Quiz Trainer
 *   review(deck?)     show front → Show answer → Again / Hard / Good / Easy (keys: Space, 1–4)
 *   browse(deck)      search, edit and delete cards of a deck
 *   editCard(card?)   the card editor (front, back, deck)
 *   fromQuiz()        pick a quiz: add the questions you got wrong, or all of them
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('flashcards');
  const root = $('#fl');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  let onKey = null, view = 'home';
  const setKeys = fn => { if (onKey) document.removeEventListener('keydown', onKey); onKey = fn; if (fn) document.addEventListener('keydown', fn); };

  function home() {
    view = 'home'; setKeys(null); root.textContent = '';
    const decks = FL.decks(), due = FL.due().length, total = FL.cards().length;
    const top = el('div', 'panel fl-hero');
    top.append(el('div', 'fl-due', String(due)), el('div', 'muted', due === 1 ? 'card to review now' : 'cards to review now'));
    const r = el('div', 'row center');
    if (due) r.append(btn('▶ Review all', 'primary big', () => review(null)));
    r.append(btn('+ New card', '', () => editCard(null)), btn('+ From Quiz Trainer', '', fromQuiz));
    top.append(r); root.append(top);
    if (!total) {
      const e = el('div', 'empty'); e.append(el('div', 'big', '🗂️'), el('p', '', 'No cards yet. Make one, or turn the questions you got wrong in Quiz Trainer into cards.'));
      root.append(e); return;
    }
    const p = el('div', 'panel'); p.append(el('h2', '', 'Decks'));
    decks.forEach(d => {
      const row = el('div', 'deck');
      const info = el('div', 'grow'); info.append(el('b', '', d.name), el('div', 'muted small', `${d.total} cards · ${d.fresh} new · ${d.learned} learned`));
      const bar = el('div', 'bar'); const f = el('div'); f.style.width = (d.total ? (d.learned / d.total) * 100 : 0) + '%'; bar.append(f); info.append(bar);
      row.append(info, el('span', 'tag' + (d.due ? ' hot' : ''), d.due + ' due'), btn('Browse', 'sm', () => browse(d.name)));
      if (d.due) row.append(btn('▶ Review', 'primary sm', () => review(d.name)));
      p.append(row);
    });
    root.append(p);
    root.append(el('p', 'muted small', 'Learned = remembered for 3 weeks or more. Cards you know come back after days, weeks and months; cards you miss come back after 10 minutes.'));
  }

  function review(deck) {
    view = 'review';
    const queue = FL.due(deck).slice(0, 100);
    let i = 0, shown = false, stats = [0, 0, 0, 0];
    const draw = () => {
      root.textContent = '';
      if (i >= queue.length) {
        setKeys(null);
        const e = el('div', 'panel empty'); e.append(el('div', 'big', '🎉'), el('h2', '', 'Done for now!'), el('p', '', `${queue.length} cards · Again ${stats[0]} · Hard ${stats[1]} · Good ${stats[2]} · Easy ${stats[3]}`), btn('Back to decks', 'primary', home));
        root.append(e); return;
      }
      const c = queue[i];
      const head = el('div', 'row'); head.append(btn('‹ Decks', 'sm', home), el('span', 'grow muted small', `${deck || 'All decks'} · ${i + 1} / ${queue.length}`), el('span', 'tag', c.reps ? 'review' : 'new'));
      root.append(head);
      const card = el('div', 'panel fl-card');
      card.append(el('div', 'fl-text', c.front));
      if (shown) { card.append(el('hr'), el('div', 'fl-text back', c.back)); }
      root.append(card);
      const acts = el('div', 'fl-acts');
      if (!shown) acts.append(btn('Show answer', 'primary big', () => { shown = true; draw(); }));
      else ['Again', 'Hard', 'Good', 'Easy'].forEach((n, g) => { const b = btn('', 'grade g' + g, () => rate(g)); b.append(el('b', '', n), el('small', '', FL.preview(Object.assign({}, c), g))); acts.append(b); });
      root.append(acts);
      root.append(el('p', 'muted small center', shown ? 'Keys: 1 Again · 2 Hard · 3 Good · 4 Easy' : 'Think of the answer first. Key: Space'));
    };
    const rate = g => { const c = queue[i]; FL.rate(c, g); stats[g]++; if (g === 0) queue.push(c); i++; shown = false; draw(); };   // "Again" comes back later in this session
    setKeys(e => { if (e.target.closest('input, textarea')) return; if (!shown && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); shown = true; draw(); } else if (shown && /^[1-4]$/.test(e.key)) rate(Number(e.key) - 1); });
    draw();
  }

  function browse(deck) {
    view = 'browse'; setKeys(null); root.textContent = '';
    const head = el('div', 'row'); head.append(btn('‹ Decks', 'sm', home), el('h2', 'grow', deck));
    const ren = btn('✎ Rename deck', 'sm', () => { const n = prompt('New name for the deck', deck); if (!n || !n.trim()) return; FL.cards(deck).forEach(c => FL.store.put(Object.assign(c, { deck: n.trim() }))); browse(n.trim()); });
    head.append(ren); root.append(head);
    const q = el('input'); q.type = 'search'; q.placeholder = 'Search cards'; q.className = 'search';
    const list = el('div', 'clist');
    const draw = () => {
      list.textContent = '';
      const t = q.value.trim().toLowerCase();
      FL.cards(deck).filter(c => !t || (c.front + c.back).toLowerCase().includes(t)).forEach(c => {
        const row = el('div', 'crow');
        const txt = el('div', 'grow'); txt.append(el('div', 'cf', c.front.split('\n')[0].slice(0, 140)), el('div', 'muted small', c.reps ? `next: ${new Date(c.due).toLocaleDateString([], { day: 'numeric', month: 'short' })} · every ${FL.preview(Object.assign({}, c), 2)}` : 'new'));
        row.append(txt, btn('✎', 'sm', () => editCard(c)), btn('🗑', 'sm danger', () => { if (confirm('Delete this card?')) { FL.store.remove(c.id); draw(); } }));
        list.append(row);
      });
      if (!list.childNodes.length) list.append(el('p', 'muted', 'No cards.'));
    };
    q.oninput = draw; root.append(q, list); draw();
  }

  function editCard(c) {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', c ? 'Edit card' : 'New card'));
    const decks = FL.decks().map(x => x.name);
    const deck = el('input'); deck.value = c ? c.deck : decks[0] || 'My cards'; deck.setAttribute('list', 'deckNames');
    const dl = el('datalist'); dl.id = 'deckNames'; decks.forEach(n => dl.append(new Option(n)));
    const front = el('textarea'); front.rows = 4; front.value = c ? c.front : ''; front.placeholder = 'Question (front)';
    const back = el('textarea'); back.rows = 4; back.value = c ? c.back : ''; back.placeholder = 'Answer (back)';
    const f = (label, x) => { const l = el('label', 'fld'); l.append(el('span', '', label), x); return l; };
    d.append(f('Deck (type a new name to make a new deck)', deck), dl, f('Front', front), f('Back', back));
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!front.value.trim() || !back.value.trim()) { HUB.toast('Write both sides'); return; }
      FL.store.put(Object.assign(c || { due: Date.now(), ivl: 0, ease: 2.5, reps: 0, lapses: 0, src: null }, { deck: deck.value.trim().slice(0, 80) || 'My cards', front: front.value.slice(0, 4000), back: back.value.slice(0, 4000) }));
      d.close(); c ? browse(deck.value.trim() || 'My cards') : home();
      if (!c) HUB.toast('Card added');
    }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal(); front.focus();
  }

  async function fromQuiz() {
    const d = $('#dlg'); d.textContent = '';
    d.append(el('h2', '', '+ From Quiz Trainer'), el('p', 'muted small', 'Questions you answered wrong in any attempt become cards (each question only once). The deck gets the quiz’s name.'));
    const quizzes = await HUB.data.quizzes();
    if (!quizzes.length) d.append(el('p', '', 'No quizzes on this device yet – open Quiz Trainer first (with GitHub Sync your quizzes come from your other devices).'));
    for (const qz of quizzes) {
      const atts = await HUB.data.attempts(qz.id);
      const wrong = [...new Set(atts.flatMap(a => a.wrongIds || []))];
      const row = el('div', 'deck');
      const info = el('div', 'grow'); info.append(el('b', '', qz.title), el('div', 'muted small', `${qz.count} questions · ${wrong.length} answered wrong at least once`));
      const add = async ids => { const quiz = await HUB.data.quiz(qz.id); if (!quiz) { HUB.toast('Quiz not found on this device'); return; } const n = FL.importQuiz(quiz, ids, qz.title.slice(0, 80)); HUB.toast(n ? `${n} cards added to “${qz.title.slice(0, 40)}”` : 'These cards are already in your deck'); d.close(); home(); };
      row.append(info);
      if (wrong.length) row.append(btn(`Add ${wrong.length} wrong`, 'primary sm', () => add(wrong)));
      row.append(btn(`Add all ${qz.count}`, 'sm', async () => { const quiz = await HUB.data.quiz(qz.id); if (quiz) add(quiz.questions.map(q => q.id)); }));
      d.append(row);
    }
    d.append(btn('Close', '', () => d.close()));
    d.showModal();
  }

  $('#syncSlot').append(FL.store.badge());
  FL.store.onChange(() => { if (view === 'home' && !$('#dlg').open) home(); });   // a sync arrived: refresh the deck list
  home();
  FL.store.syncNow();
  // Reminders: after reviews, tell your reminder helper when the next card is due (only if reminders are on here)
  if (window.RM) FL.store.onChange(() => RM.soon());
})();
