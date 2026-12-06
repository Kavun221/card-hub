/*
 * du-app.js – Duel a friend (load last)
 *   No server: the 10 questions TRAVEL IN THE LINK (after the #, which browsers never send
 *   to any server). Flow:
 *     1. You: pick a quiz → play the 10 questions → a link "…/cards/duel/#d=…" is made
 *        (with your score) → send it (Share / Copy).
 *     2. Friend opens the link (any phone, no account) → plays the same 10 questions →
 *        sees both scores → gets a reply link "#r=…" to send back.
 *     3. You open the reply → the result is saved in your duel history (synced: duel/duels.json).
 *   Link data: JSON { v, id, from, score, title, q: [{ q, o: [texts], a: index }] }, compressed
 *   (deflate) when the browser can, then base64url. Everything read from a link is treated as
 *   untrusted: size-limited, checked field by field and shown only with textContent.
 *   Note: the answers are inside the link, so a friend who digs into it could cheat – it's for fun.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('duel');
  const store = HUB.records('duels', 'duel/duels.json');
  const root = $('#du');
  const MAXLEN = 30000;
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const b64u = u8 => { let s = ''; u8.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  const streamTo = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(T)).arrayBuffer());
  async function pack(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) return 'z' + b64u(await streamTo(raw, new CompressionStream('deflate-raw')));
    return 'p' + b64u(raw);
  }
  async function unpack(s) {
    if (!s || s.length > MAXLEN) throw new Error('link too long');
    const bytes = unb64u(s.slice(1));
    const raw = s[0] === 'z' ? await streamTo(bytes, new DecompressionStream('deflate-raw')) : bytes;
    if (raw.length > 200000) throw new Error('too big');
    return JSON.parse(new TextDecoder().decode(raw));
  }
  const str = (v, n) => String(v == null ? '' : v).slice(0, n);
  /** check a duel from a link – only known fields, sane sizes */
  function clean(d) {
    if (!d || d.v !== 1 || !Array.isArray(d.q) || !d.q.length) throw new Error('not a duel');
    return { v: 1, id: str(d.id, 24).replace(/[^a-z0-9]/gi, ''), from: str(d.from, 30), score: Number.isFinite(d.score) ? Math.max(0, Math.min(10, d.score)) : null, title: str(d.title, 80),
      q: d.q.slice(0, 10).map(x => ({ q: str(x.q, 600), o: (Array.isArray(x.o) ? x.o : []).slice(0, 8).map(o => str(o, 240)), a: Math.floor(Number(x.a)) })).filter(x => x.q && x.o.length > 1 && x.a >= 0 && x.a < x.o.length) };
  }
  const me = () => HUB.store.get('duelName', '') || '';

  /* ------------------------------- home ------------------------------- */
  async function home() {
    root.textContent = '';
    const p = el('div', 'panel'); p.append(el('h2', '', 'Challenge a friend'));
    p.append(el('p', 'muted small', 'You play 10 questions first, then send the link. Your friend plays the same questions on their own phone – no account needed.'));
    const nm = el('input'); nm.placeholder = 'Your name (shown to your friend)'; nm.maxLength = 30; nm.value = me();
    const w = el('label', 'fld'); w.append(el('span', '', 'Your name'), nm); p.append(w);
    const quizzes = await HUB.data.quizzes();
    const sel = el('select'); quizzes.forEach(q => sel.append(new Option(q.title, q.id)));
    const w2 = el('label', 'fld'); w2.append(el('span', '', 'Quiz'), sel); p.append(w2);
    p.append(btn('⚔️ Play & create the duel', 'primary big', async () => {
      if (!quizzes.length) return HUB.toast('Import a quiz in Quiz Trainer first');
      HUB.store.set('duelName', nm.value.trim().slice(0, 30));
      const quiz = await HUB.data.quiz(sel.value);
      const qs = shuffle(quiz.questions.filter(q => q.type !== 'match' && q.type !== 'text' && (q.options || []).length > 1 && (q.answer || []).length === 1)).slice(0, 10);
      if (qs.length < 3) return HUB.toast('This quiz needs single-answer questions');
      const duel = { v: 1, id: HUB.newId(), from: nm.value.trim() || 'A friend', score: null, title: quiz.title, q: qs.map(q => { const o = shuffle(q.options); return { q: q.question, o: o.map(x => x.text), a: o.findIndex(x => x.key === q.answer[0]) }; }) };
      play(duel, async score => {
        duel.score = score;
        store.put({ id: duel.id, title: duel.title, at: Date.now(), mine: score, of: duel.q.length, friends: [] });
        HUB.activity.add('duel');
        share(location.origin + location.pathname + '#d=' + await pack(duel), `${duel.from} challenges you to a Card Hub duel: ${duel.title}`);
      });
    }));
    root.append(p);
    const list = store.all().sort((a, b) => b.at - a.at);
    if (list.length) {
      const h = el('div', 'panel'); h.append(el('h2', '', 'Your duels'));
      list.forEach(d => {
        const row = el('div', 'drow'); const t = el('div', 'grow'); t.append(el('b', '', d.title), el('div', 'small muted', `You: ${d.mine}/${d.of} · ${new Date(d.at).toLocaleDateString()}`));
        const fr = el('div', 'small'); (d.friends || []).forEach(f => fr.append(el('span', 'tag ' + (f.score > d.mine ? 'lost' : f.score < d.mine ? 'won' : ''), `${f.name}: ${f.score}/${d.of}`)));
        if (!(d.friends || []).length) fr.append(el('span', 'muted', 'waiting for answers…'));
        t.append(fr); row.append(t); h.append(row);
      });
      root.append(h);
    }
  }

  function share(url, text) {
    const p = el('div', 'panel'); p.append(el('h2', '', '📨 Send this link'));
    const i = el('input'); i.readOnly = true; i.value = url; i.className = 'linkbox'; p.append(i);
    const r = el('div', 'row');
    if (navigator.share) r.append(btn('Share…', 'primary', () => navigator.share({ title: 'Card Hub duel', text, url }).catch(() => {})));
    r.append(btn('Copy link', navigator.share ? '' : 'primary', async () => { try { await navigator.clipboard.writeText(url); HUB.toast('Link copied'); } catch { i.select(); } }), btn('Done', '', home));
    p.append(r); root.append(p);
  }

  /* ------------------------------- play ------------------------------- */
  function play(duel, done) {
    let i = 0, right = 0;
    const step = () => {
      root.textContent = '';
      if (i >= duel.q.length) return done(right);
      const q = duel.q[i];
      root.append(el('div', 'muted small', `${duel.title} · question ${i + 1} of ${duel.q.length} · ✓ ${right}`));
      const card = el('div', 'panel'); card.append(el('p', 'qtext', q.q));
      q.o.forEach((o, k) => {
        const b = el('button', 'opt', o); b.type = 'button';
        b.onclick = () => {
          if (card.dataset.done) return; card.dataset.done = '1';
          const ok = k === q.a; if (ok) right++;
          b.classList.add(ok ? 'right' : 'wrong'); card.querySelectorAll('.opt')[q.a].classList.add('right');
          if (window.SND) SND.play(ok ? 'right' : 'wrong');
          setTimeout(() => { i++; step(); }, ok ? 600 : 1300);
        };
        card.append(b);
      });
      root.append(card);
    };
    step();
  }

  /* ----------------------- opening a link (#d= / #r=) ----------------------- */
  async function fromLink() {
    const m = /^#([dr])=([A-Za-z0-9_-]+)$/.exec(location.hash);
    if (!m) return false;
    history.replaceState(null, '', location.pathname);
    let data;
    try { data = await unpack(m[2]); } catch { HUB.toast('This duel link is broken'); return false; }
    if (m[1] === 'd') {
      let duel; try { duel = clean(data); } catch { HUB.toast('This is not a duel link'); return false; }
      root.textContent = '';
      const p = el('div', 'panel center-t'); p.append(el('div', 'big-t', '⚔️'), el('h2', '', `${duel.from || 'A friend'} challenges you!`), el('p', '', `${duel.q.length} questions from “${duel.title}”. Their score stays hidden until you finish.`));
      const nm = el('input'); nm.placeholder = 'Your name'; nm.maxLength = 30; nm.value = me(); p.append(nm);
      p.append(btn('▶ Accept the duel', 'primary big', () => {
        HUB.store.set('duelName', nm.value.trim().slice(0, 30));
        play(duel, async score => {
          HUB.activity.add('duel');
          root.textContent = '';
          const r = el('div', 'panel center-t');
          const theirs = duel.score;
          r.append(el('div', 'big-t', theirs === null ? '🎉' : score > theirs ? '🏆' : score < theirs ? '😅' : '🤝'), el('h2', '', `You: ${score}/${duel.q.length}${theirs !== null ? ` · ${duel.from}: ${theirs}/${duel.q.length}` : ''}`),
            el('p', '', theirs === null ? '' : score > theirs ? 'You won the duel!' : score < theirs ? `${duel.from} wins this one.` : "It's a draw!"));
          root.append(r);
          share(location.origin + location.pathname + '#r=' + await pack({ v: 1, id: duel.id, name: (nm.value.trim() || 'Friend').slice(0, 30), score, of: duel.q.length }), `My duel result: ${score}/${duel.q.length}`);
        });
      }));
      root.append(p); return true;
    }
    // a reply to one of your duels
    const id = str(data && data.id, 24), d = store.get(id);
    const name = str(data && data.name, 30) || 'Friend', score = Math.max(0, Math.min(10, Math.floor(Number(data && data.score) || 0)));
    if (!d) { HUB.toast('This reply belongs to a duel made on another device or deleted'); return false; }
    d.friends = (d.friends || []).filter(f => f.name !== name).concat({ name, score });
    store.put(d);
    HUB.toast(`${name} scored ${score}/${d.of} (you: ${d.mine})`);
    if (window.SND) SND.play(score > d.mine ? 'lose' : 'win');
    return false;
  }

  $('#syncSlot').append(store.badge());
  store.syncNow();
  fromLink().then(shown => { if (!shown) home(); });
  window.addEventListener('hashchange', () => fromLink().then(shown => { if (!shown) home(); }));
  window.DUEL = { pack, unpack, clean };
})();
