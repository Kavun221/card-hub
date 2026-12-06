/*
 * ============================================================================
 *  dn-app.js – 💌 Date night (a Couple extension)
 * ============================================================================
 *  One date-night challenge a week for the two of you (deck in dn-data.js, all PG and made for
 *  long distance). Flow:
 *    1. Draw this week's card (either of you). Not your thing? 🔀 Shuffle – twice a week.
 *    2. Do it together. Each partner taps ✓ Done and may add a short note and a photo.
 *    3. When BOTH are done, the week counts for your streak 🔥 (weeks in a row both did it).
 *  History shows earlier weeks with your notes and photos; Browse shows the whole deck.
 *  Data: dates { 'YYYY-Www': { pick, shuffles, done: { owner|guest: { at, note, photo } } } }
 *  in the Couple helper → GitHub couple/space.json.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('datenight');
  const root = $('#dax'), dlg = $('#dlg');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const field = (label, input) => { const l = el('label', 'cp-field'); l.append(el('span', '', label), input); return l; };
  if (!COUPLE.gate(root)) return;

  // weeks in a row where both were done (this week counts once it is done; otherwise start from last week)
  function streak(s) {
    const both = wk => { const d = s.dates[wk]; return d && d.done && d.done.owner && d.done.guest; };
    const prev = wk => { const [y, w] = wk.split('-W').map(Number); if (w > 1) return `${y}-W${String(w - 1).padStart(2, '0')}`; const dec28 = new Date(Date.UTC(y - 1, 11, 28)); const t = new Date(dec28); t.setUTCDate(t.getUTCDate() + 3 - (t.getUTCDay() + 6) % 7); const j4 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); return `${y - 1}-W${String(1 + Math.round(((t - j4) / 86400000 - 3 + (j4.getUTCDay() + 6) % 7) / 7)).padStart(2, '0')}`; };
    let wk = both(s.week) ? s.week : prev(s.week), n = 0;
    while (both(wk) && n < 520) { n++; wk = prev(wk); }
    return n;
  }
  const cardEl = (i, big) => {
    const c = DN_DECK[i] || ['❔', 'Unknown card', '', ''];
    const d = el('div', 'dn-card' + (big ? ' big' : ''));
    d.append(el('span', 'dn-kind', c[3]), el('div', 'dn-icon', c[0]), el('h3', '', c[1]), el('p', '', c[2]));
    return d;
  };

  function draw() {
    const s = COUPLE.state; if (!s) return;
    root.textContent = '';
    const me = COUPLE.me, you = COUPLE.partner(), wk = s.dates[s.week];
    const hero = el('section', 'cp-hero');
    hero.append(el('h2', '', '💌 Date night'), el('p', '', `Week ${s.week.split('-W')[1]} · 🔥 ${streak(s)} week streak together`));
    const on = el('span'); hero.append(on); COUPLE.status(on);
    root.append(hero);

    const sec = el('section', 'dn-week');
    if (!wk || wk.pick === null || wk.pick === undefined) {
      const back = el('button', 'dn-back'); back.type = 'button'; back.append(el('span', '', '💌'), el('b', '', 'Draw this week’s card'));
      back.onclick = () => pickCard(back);
      sec.append(back);
    } else {
      sec.append(cardEl(wk.pick, true));
      const st = el('div', 'dn-status');
      [me, you].forEach(w => {
        const d = wk.done[w], p = el('div', 'dn-who' + (d ? ' done' : ''));
        p.append(el('b', '', `${COUPLE.name(w)}${w === me ? ' (you)' : ''}`), el('span', '', d ? '✓ Done' : '… not yet'));
        if (d && d.note) p.append(el('p', 'small', d.note));
        if (d && d.photo) p.append(COUPLE.img(d.photo));
        st.append(p);
      });
      sec.append(st);
      const r = el('div', 'cp-row');
      if (!wk.done[me]) r.append(btn('✓ We did it!', 'primary', done));
      if (!wk.done.owner && !wk.done.guest && (wk.shuffles || 0) < 2) r.append(btn(`🔀 Shuffle (${2 - (wk.shuffles || 0)} left)`, '', () => pickCard()));
      if (wk.done.owner && wk.done.guest) r.append(el('span', 'cp-badge cp-turn', '🎉 Both done – see you next week!'));
      sec.append(r);
    }
    root.append(sec);

    const past = Object.keys(s.dates).filter(k => k !== s.week && s.dates[k].pick !== null).sort().reverse();
    const h = el('section', 'panel'); h.append(el('h3', '', '📜 Our date nights'));
    if (!past.length) h.append(el('p', 'muted small', 'Your finished weeks show up here.'));
    past.forEach(k => {
      const d = s.dates[k], c = DN_DECK[d.pick] || ['❔', '?'];
      const row = el('details', 'dn-past');
      const sum = el('summary'); sum.textContent = `${c[0]} ${c[1]} · week ${k.split('-W')[1]}, ${k.slice(0, 4)} ${d.done.owner && d.done.guest ? '✓✓' : d.done.owner || d.done.guest ? '✓' : '–'}`;
      row.append(sum);
      ['owner', 'guest'].forEach(w => { const x = d.done[w]; if (!x) return; row.append(el('p', 'small', `${COUPLE.name(w)}: ${x.note || '✓'}`)); if (x.photo) row.append(COUPLE.img(x.photo)); });
      h.append(row);
    });
    root.append(h, btn('🃏 Browse the whole deck', '', browse));
  }

  async function pickCard(back) {
    const s = COUPLE.state, used = new Set(Object.values(s.dates).map(d => d.pick));
    const fresh = DN_DECK.map((c, i) => i).filter(i => !used.has(i));
    const pool = fresh.length ? fresh : DN_DECK.map((c, i) => i);
    const idx = pool[Math.floor(Math.random() * pool.length)];
    if (back) back.classList.add('flip');
    try { await new Promise(r => setTimeout(r, back ? 500 : 0)); await COUPLE.act({ type: 'date.pick', index: idx }); if (window.SND) SND.play('pop'); } catch (e) { HUB.toast(e.message); draw(); }
  }
  function done() {
    dlg.textContent = '';
    const f = el('form'); f.method = 'dialog';
    const note = el('textarea'); note.rows = 3; note.maxLength = 400; note.placeholder = 'How was it? A favourite moment?';
    const file = el('input'); file.type = 'file'; file.accept = 'image/*';
    let photo = null; const prev = el('div');
    file.onchange = async () => { prev.textContent = ''; photo = null; if (!file.files[0]) return; try { photo = await COUPLE.shrink(file.files[0]); const i = el('img', 'cp-photo'); i.src = photo; prev.append(i); } catch (e) { HUB.toast(e.message); } };
    f.append(el('h2', '', '✓ Date night done'), field('A short note (optional)', note), field('Photo (optional)', file), prev);
    const r = el('div', 'cp-row'), ok = el('button', 'btn primary', 'Save'); ok.type = 'submit';
    r.append(ok, btn('Cancel', '', () => dlg.close())); f.append(r);
    f.onsubmit = async e => { e.preventDefault(); ok.disabled = true; try { await COUPLE.act({ type: 'date.done', note: note.value, photo }); dlg.close(); HUB.toast('💌 Saved!'); if (HUB.activity) HUB.activity.add('datenight'); } catch (err) { HUB.toast(err.message); ok.disabled = false; } };
    dlg.append(f); dlg.showModal();
  }
  function browse() {
    dlg.textContent = '';
    dlg.append(el('h2', '', `🃏 The deck (${DN_DECK.length})`));
    const g = el('div', 'dn-deck'); DN_DECK.forEach((c, i) => g.append(cardEl(i))); dlg.append(g, btn('Close', '', () => dlg.close()));
    dlg.showModal();
  }

  root.append(el('p', 'cp-empty', 'Shuffling the deck…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
