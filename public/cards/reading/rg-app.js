/*
 * ============================================================================
 *  rg-app.js – Reading goals (load last)
 * ============================================================================
 *  Shows, from the reading log (rg-log.js) and the Library's books:
 *    📚 books this year      finished books (Library "finished") vs your yearly goal, with the pace
 *                            you need ("on track" = at least as far as the share of the year gone)
 *    📄 pages today          vs your daily goal
 *    🔥 streak               days in a row you reached the daily page goal (today may still be open)
 *    ⏱ this week            pages and reading time of the last 7 days
 *    12-week calendar        each square = one day, darker = more pages
 *    finished this year      the list, newest first
 *    📚 shelf               this year's finished books as coloured spines on a shelf
 *    🏅 reading challenge   12 fun prompts for the year (a book in Norwegian, a manga, 400+ pages,
 *                            a book about the cloud …) – tick them off, synced as the record
 *                            { id: 'challenge-<year>', done: { promptIndex: 'book title' } } in reading/log.json
 *  ⚙ Goals: books per year, pages per day (synced, the same on all devices).
 *
 *  Note: the book list comes from the Library on THIS device (open the Library once on a
 *  device to sync it). The log itself syncs through GitHub Sync like the other cards.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('reading');
  const root = $('#rg');
  const DAY = 86400000;
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const fmtMin = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

  /** days in a row (up to today) with at least `goal` pages; today doesn't break the streak while it is still open */
  function streak(days, goal) {
    let n = 0;
    for (let d = 0; d < 2000; d++) {
      const k = HUB.data.dayKey(Date.now() - d * DAY), p = (days[k] || {}).pages || 0;
      if (p >= goal) n++; else if (d > 0) break;
    }
    return n;
  }

  async function draw() {
    const books = await HUB.data.books();
    const days = RG.days(), g = RG.goals();
    root.textContent = '';
    const now = new Date(), year = now.getFullYear();
    const finishedAt = b => b.finishedAt || b.lastRead || b.updated || 0;
    const done = books.filter(b => b.finished && new Date(finishedAt(b)).getFullYear() === year).sort((a, b) => finishedAt(b) - finishedAt(a));
    const yearShare = (now - new Date(year, 0, 1)) / (new Date(year + 1, 0, 1) - new Date(year, 0, 1));
    const shouldHave = g.booksYear * yearShare;
    const today = days[HUB.data.dayKey()] || { pages: 0, secs: 0 };
    let wk = { pages: 0, secs: 0 };
    for (let d = 0; d < 7; d++) { const x = days[HUB.data.dayKey(Date.now() - d * DAY)]; if (x) { wk.pages += x.pages; wk.secs += x.secs; } }

    // ---- year ring + today ----
    const top = el('div', 'rg-top');
    const ring = el('div', 'ring'); const pct = Math.min(100, done.length / Math.max(1, g.booksYear) * 100);
    ring.style.setProperty('--p', pct.toFixed(1));
    const inner = el('div', 'ring-in'); inner.append(el('b', '', `${done.length}/${g.booksYear}`), el('span', '', `books in ${year}`));
    ring.append(inner);
    const side = el('div', 'grow');
    const ahead = done.length - shouldHave;
    side.append(el('div', 'pace ' + (ahead >= 0 ? 'ok' : 'behind'), ahead >= 0 ? '✓ On track for your yearly goal' : `${Math.ceil(-ahead)} book${Math.ceil(-ahead) === 1 ? '' : 's'} behind the pace`));
    const left = Math.max(0, g.booksYear - done.length), weeksLeft = Math.max(1, (new Date(year + 1, 0, 1) - now) / (7 * DAY));
    side.append(el('p', 'muted small', left ? `${left} to go · about one every ${Math.max(1, Math.round(weeksLeft / left * 7))} days` : 'Goal reached – amazing! 🎉'));
    side.append(el('div', 'small', `📄 Today: ${Math.round(today.pages)} of ${g.pagesDay} pages`));
    const bar = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, today.pages / Math.max(1, g.pagesDay) * 100) + '%'; bar.append(f); side.append(bar);
    top.append(ring, side);
    const p1 = el('div', 'panel'); p1.append(top); root.append(p1);

    // ---- stats ----
    const st = el('div', 'stats');
    [[`🔥 ${streak(days, g.pagesDay)}`, 'day streak (daily goal)'], [Math.round(wk.pages), 'pages last 7 days'], [fmtMin(wk.secs), 'reading last 7 days'], [Math.round(Object.values(days).reduce((a, d) => a + d.pages, 0)), 'pages logged in total']]
      .forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', String(v)), el('span', '', k)); st.append(s); });
    root.append(st);

    // ---- 12-week calendar ----
    const cp = el('div', 'panel'); cp.append(el('h2', '', 'Last 12 weeks'));
    const cal = el('div', 'heat');
    const start = new Date(); start.setHours(12, 0, 0, 0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - 77);
    for (let i = 0; i < 84; i++) {
      const d = new Date(start.getTime() + i * DAY); const k = HUB.data.dayKey(d.getTime());
      const p = (days[k] || {}).pages || 0;
      const lvl = d > new Date() ? 'f' : p <= 0 ? 0 : p < g.pagesDay / 2 ? 1 : p < g.pagesDay ? 2 : p < g.pagesDay * 2 ? 3 : 4;
      const c = el('span', 'hc l' + lvl); c.title = `${d.toLocaleDateString()} · ${Math.round(p)} pages`; cal.append(c);
    }
    cp.append(cal, el('p', 'muted small', 'Darker = more pages. Full colour = daily goal reached.'));
    root.append(cp);

    // ---- 📚 shelf: finished books as spines ----
    if (done.length) {
      const sp = el('div', 'panel'); sp.append(el('h2', '', `📚 Your ${year} shelf`));
      const shelf = el('div', 'shelf'); const hue = t => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
      done.slice().reverse().forEach(b => { const sb = el('div', 'spine', b.title); sb.style.background = `hsl(${hue(b.title)} 45% 42%)`; sb.style.height = 90 + (hue(b.title) % 40) + 'px'; sb.title = b.title; shelf.append(sb); });
      sp.append(shelf); root.append(sp);
    }
    // ---- 🏅 reading challenge ----
    const PROMPTS = ['📖 A book in Norwegian', '🇱🇰 A book by a Tamil or Sri Lankan author', '🗯️ A manga or comic', '📏 A book with 400+ pages', '☁️ A book about tech or the cloud', '🧭 A book about leadership or projects', '🌍 A book set in a country you have never been to', '🎧 A book you listen to', '🏛️ A classic', '😂 A funny book', '🧠 A non-fiction book that teaches you a skill', '🎁 A book someone recommended'];
    const cid = 'challenge-' + year, ch = RG.store.get(cid) || { id: cid, kind: 'challenge', done: {} };
    const chp = el('div', 'panel'); const doneN = Object.keys(ch.done || {}).length;
    chp.append(el('h2', '', `🏅 Reading challenge ${year}: ${doneN} / ${PROMPTS.length}`));
    const cb = el('div', 'bar'); const cf = el('div'); cf.style.width = doneN / PROMPTS.length * 100 + '%'; cb.append(cf); chp.append(cb);
    PROMPTS.forEach((pr, i) => {
      const r = el('div', 'chrow' + (ch.done[i] ? ' ok' : ''));
      const t = el('div', 'grow'); t.append(el('span', '', pr)); if (ch.done[i]) t.append(el('span', 'small muted', ' – ' + ch.done[i]));
      r.append(t, btn(ch.done[i] ? '↺' : '✓', 'sm', () => { const d2 = Object.assign({}, ch.done); if (d2[i]) delete d2[i]; else { const opts = done.map(b => b.title); const v = prompt('Which book? ' + (opts.length ? '(e.g. ' + opts.slice(0, 3).join(', ') + ')' : ''), opts[0] || ''); if (!v) return; d2[i] = v.slice(0, 80); } RG.store.put(Object.assign({}, ch, { done: d2 })); draw(); }));
      chp.append(r);
    });
    root.append(chp);
    // ---- finished + reading now ----
    const fp = el('div', 'panel'); fp.append(el('h2', '', `Finished in ${year}`));
    if (!done.length) fp.append(el('p', 'muted', 'No finished books this year yet. Books count when the Library marks them finished (read to the end, or “Mark as finished”).'));
    done.forEach(b => { const r = el('div', 'brow'); r.append(el('span', 'grow', `${b.kind === 'comic' || b.type === 'series' ? '🗯️' : '📖'} ${b.title}`), el('span', 'muted small', new Date(finishedAt(b)).toLocaleDateString([], { day: 'numeric', month: 'short' }))); fp.append(r); });
    const now2 = books.filter(b => !b.finished && b.percent > 0).sort((a, b) => (b.lastRead || 0) - (a.lastRead || 0)).slice(0, 5);
    if (now2.length) {
      fp.append(el('h2', 'mt', 'Reading now'));
      now2.forEach(b => { const r = el('div', 'brow'); const br = el('div', 'bar mini'); const ff = el('div'); ff.style.width = Math.min(100, b.percent) + '%'; br.append(ff); r.append(el('span', 'grow', b.title), br, el('span', 'muted small', Math.round(b.percent) + ' %')); fp.append(r); });
    }
    const a = el('a', 'btn', '📚 Open the Library'); a.href = '../library/'; fp.append(a);
    root.append(fp);
    root.append(el('p', 'muted small', 'Pages are counted while you read in the Library. PDFs and comics use their real pages; EPUB books count as 300 pages each (an estimate).'));
  }

  function goals() {
    const d = $('#dlg'); d.textContent = ''; const g = RG.goals();
    d.append(el('h2', '', 'Reading goals'));
    const f = (label, v, max) => { const w = el('label', 'fld'); const i = el('input'); i.type = 'number'; i.min = 1; i.max = max; i.value = v; w.append(el('span', '', label), i); d.append(w); return i; };
    const by = f('Books per year', g.booksYear, 1000), pd = f('Pages per day', g.pagesDay, 2000);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { d.close(); RG.setGoals({ booksYear: HUB.clamp(Number(by.value) || 12, 1, 1000), pagesDay: HUB.clamp(Number(pd.value) || 20, 1, 2000) }); }), btn('Cancel', '', () => d.close()));
    d.append(r); d.showModal();
  }

  const slot = $('#syncSlot'); slot.append(btn('⚙ Goals', 'sm', goals), RG.store.badge());
  RG.store.onChange(() => { if (!$('#dlg').open) draw(); });
  draw();
  RG.store.syncNow();
})();
