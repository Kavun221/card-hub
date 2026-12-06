/*
 * ============================================================================
 *  gf-app.js – Gift ideas (load last)
 * ============================================================================
 *  An idea (synced: gifts/ideas.json):
 *    { id, person, text, price, link, note, occasion: '' | id of an Important date,
 *      status: 'idea' | 'bought' | 'given', givenAt }
 *  Screens
 *    🗓 Coming up – the next Important dates (from the dates card, read with HUB.records('dates'))
 *       with the ideas linked to each one and “no idea yet!” when there are none.
 *    👤 People – every person with their ideas, grouped idea → bought → given (history,
 *       so you never give the same thing twice).
 *  💌 Message: ready-to-send greetings for the day (warm, short, funny, Norwegian, Tamil) with the
 *  person's name and – if you like – a hint about your gift; copy and send it in your own app.
 *  The Important dates card and the Reminders show “🎁 2 gift ideas” next to a date (GF_COUNT
 *  in dt-app.js reads the same records).
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('gifts');
  const store = HUB.records('gifts', 'gifts/ideas.json');
  const dates = HUB.records('dates', 'dates/list.json');
  const root = $('#gf');
  const ST = { idea: ['💡', 'Idea'], bought: ['🛍', 'Bought'], given: ['🎉', 'Given'] };
  let tab = 'soon', person = null;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const today = () => HUB.data.dayKey(Date.now());
  const daysTo = k => Math.round((new Date(k + 'T12:00') - new Date(today() + 'T12:00')) / 86400000);
  const nice = k => new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const people = () => [...new Set(store.all().map(i => i.person).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  function draw() {
    root.textContent = '';
    const tabs = el('div', 'chips');
    [['soon', '🗓 Coming up'], ['people', '👤 People']].forEach(([k, n]) => { const c = el('button', 'chip' + (tab === k ? ' on' : ''), n); c.type = 'button'; c.onclick = () => { tab = k; person = null; draw(); }; tabs.append(c); });
    tabs.append(el('span', 'grow'), btn('+ Gift idea', 'primary sm', () => form(null, {})));
    root.append(tabs);
    if (tab === 'soon') soon(); else if (person) onePerson(person); else peopleList();
  }

  function ideaRow(i) {
    const r = el('div', 'idea ' + i.status);
    const s = el('select', 'stsel'); Object.entries(ST).forEach(([k, [ic, n]]) => s.append(new Option(`${ic} ${n}`, k))); s.value = i.status || 'idea'; s.setAttribute('aria-label', 'Status');
    s.onchange = () => store.put(Object.assign({}, i, { status: s.value, givenAt: s.value === 'given' ? Date.now() : i.givenAt }));
    const m = el('button', 'grow itext'); m.type = 'button'; m.onclick = () => form(i);
    m.append(el('b', '', i.text), el('span', 'small muted', [i.person, i.price ? '~' + i.price : '', i.note].filter(Boolean).join(' · ')));
    r.append(m);
    if (i.link && /^https:\/\//.test(i.link)) { const a = el('a', 'btn sm', '↗'); a.href = i.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = 'Open link'; r.append(a); }
    r.append(s);
    return r;
  }

  function soon() {
    const list = dates.all().map(d => ({ d, occ: window.DTR ? DTR.next(d) : '' })).filter(x => x.occ && daysTo(x.occ) <= 120).sort((a, b) => a.occ.localeCompare(b.occ));
    if (!list.length) root.append(el('div', 'empty', '🗓 Add birthdays and other days in Important dates – they show up here so you can collect gift ideas in time.'));
    list.forEach(({ d, occ }) => {
      const ideas = store.all().filter(i => i.occasion === d.id && i.status !== 'given'), n = daysTo(occ);
      const p = el('div', 'panel' + (n <= 14 && !ideas.length ? ' urgent' : ''));
      const h = el('div', 'row'); h.append(el('b', 'grow', `${d.icon || '📅'} ${d.title}`), el('span', 'when', n === 0 ? 'today!' : `in ${n} day${n === 1 ? '' : 's'} · ${nice(occ)}`));
      p.append(h);
      if (!ideas.length) p.append(el('p', 'muted', n <= 14 ? '⚠ No gift idea yet!' : 'No ideas yet.'));
      ideas.forEach(i => p.append(ideaRow(i)));
      const br = el('div', 'row'); br.append(btn('+ Idea for this', 'sm', () => form(null, { occasion: d.id, person: guessPerson(d.title) })), btn('💌 Message', 'sm', () => message(d, ideas[0])));
      p.append(br);
      root.append(p);
    });
    const loose = store.all().filter(i => !i.occasion && i.status === 'idea');
    if (loose.length) { const p = el('div', 'panel'); p.append(el('h2', '', '💡 Ideas without a date')); loose.forEach(i => p.append(ideaRow(i))); root.append(p); }
  }
  /** 💌 greeting drafts – the person's name and occasion are filled in; nothing is sent by Card Hub */
  function message(d, idea) {
    const who = guessPerson(d.title) || 'you', bday = /birthday|bursdag|fødsel/i.test(d.title), mum = /mother|mor|mum|mom/i.test(d.title), dad = /father|far|dad/i.test(d.title);
    const occ = bday ? 'birthday' : mum ? 'Mother’s Day' : dad ? 'Father’s Day' : d.title;
    const T = [
      ['❤️ Warm', `Happy ${occ}, ${who}! Thank you for everything you are and everything you do. I hope today is as wonderful as you are. ❤️`],
      ['✨ Short', `Happy ${occ}, ${who}! 🎉 Have a fantastic day.`],
      ['😄 Funny', bday ? `Happy birthday, ${who}! You’re not getting older – you’re just levelling up. 🎮🎂` : `Happy ${occ}, ${who}! Officially the best – I checked the leaderboard. 🏆`],
      ['🇳🇴 Norsk', bday ? `Gratulerer så mye med dagen, ${who}! Håper du får en helt fantastisk dag. 🎉` : mum ? `Gratulerer med morsdagen, ${who}! Takk for alt du gjør. ❤️` : `Gratulerer med dagen, ${who}! 🎉`],
      ['🇱🇰 தமிழ்', bday ? `இனிய பிறந்தநாள் வாழ்த்துக்கள், ${who}! 🎂` : `${who}, உங்களுக்கு என் அன்பான வாழ்த்துக்கள்! ❤️`]
    ];
    const dl = $('#dlg'); dl.textContent = ''; dl.append(el('h2', '', `💌 ${d.title}`));
    const hint = el('label', 'tgl'); const hc = el('input'); hc.type = 'checkbox'; hint.append(hc, el('span', '', idea ? `Add a hint: “I have a little surprise for you 🎁”` : 'Add “I have a little surprise for you 🎁”')); dl.append(hint);
    T.forEach(([n, txt]) => {
      const box = el('div', 'msgbox'); const t = el('p', '', txt); box.append(el('b', '', n), t);
      box.append(btn('⧉ Copy', 'sm', async () => { const v = t.textContent + (hc.checked ? ' I have a little surprise for you 🎁' : ''); try { await navigator.clipboard.writeText(v); HUB.toast('Copied – paste it in your message app'); } catch { HUB.toast('Copy not allowed here – select the text'); } }));
      dl.append(box);
    });
    dl.append(btn('Close', '', () => dl.close())); dl.showModal();
  }
  // "Mum's birthday" → "Mum", "Morsdag" → ""
  const guessPerson = t => { const m = /^(.+?)[’']s\b/.exec(t || ''); return m ? m[1].trim() : ''; };

  function peopleList() {
    const ps = people();
    if (!ps.length) { root.append(el('div', 'empty', '🎁 Write down gift ideas the moment you hear them – “she said she wants…”.')); return; }
    ps.forEach(n => { const all = store.all().filter(i => i.person === n), c = el('button', 'pcard'); c.type = 'button'; c.onclick = () => { person = n; draw(); }; c.append(el('span', 'pav', n.slice(0, 1).toUpperCase()), el('b', 'grow', n), el('span', 'small muted', `💡 ${all.filter(i => i.status === 'idea').length} · 🛍 ${all.filter(i => i.status === 'bought').length} · 🎉 ${all.filter(i => i.status === 'given').length}`)); root.append(c); });
  }
  function onePerson(n) {
    root.append(btn('‹ People', 'sm', () => { person = null; draw(); }));
    root.append(el('h2', '', `👤 ${n}`));
    Object.entries(ST).forEach(([k, [ic, name]]) => { const list = store.all().filter(i => i.person === n && (i.status || 'idea') === k).sort((a, b) => (b.givenAt || b.updated) - (a.givenAt || a.updated)); if (!list.length) return; const p = el('div', 'panel'); p.append(el('h2', '', `${ic} ${name} (${list.length})`)); list.forEach(i => p.append(ideaRow(i))); root.append(p); });
    root.append(btn('+ Idea for ' + n, 'primary', () => form(null, { person: n })));
  }

  function form(i, preset) {
    const d = $('#dlg'); d.textContent = '';
    const x = i ? Object.assign({}, i) : Object.assign({ person: person || '', text: '', price: '', link: '', note: '', occasion: '', status: 'idea' }, preset);
    d.append(el('h2', '', i ? 'Edit gift idea' : '🎁 New gift idea'));
    const f = (label, node) => { const w = el('label', 'fld'); w.append(el('span', '', label), node); d.append(w); return node; };
    const who = f('For', el('input')); who.value = x.person; who.maxLength = 40; who.setAttribute('list', 'gfPeople'); who.placeholder = 'Mum, Anna…';
    const dl = el('datalist'); dl.id = 'gfPeople'; people().forEach(p => dl.append(new Option(p))); d.append(dl);
    const what = f('Gift idea', el('input')); what.value = x.text; what.maxLength = 100; what.placeholder = 'Wireless headphones, a cooking class…';
    const row = el('div', 'row'); d.append(row);
    const pr = el('input'); pr.value = x.price; pr.maxLength = 20; pr.placeholder = '500 kr'; const pw = el('label', 'fld'); pw.append(el('span', '', 'Price (about)'), pr); row.append(pw);
    const oc = el('select'); oc.append(new Option('— any time —', '')); dates.all().forEach(dd => oc.append(new Option(`${dd.icon || '📅'} ${dd.title}`, dd.id))); oc.value = x.occasion || ''; const ow = el('label', 'fld grow'); ow.append(el('span', '', 'For which day'), oc); row.append(ow);
    const link = f('Link (optional)', el('input')); link.type = 'url'; link.value = x.link; link.placeholder = 'https://…';
    const note = f('Note', el('input')); note.value = x.note; note.maxLength = 120; note.placeholder = 'size M, likes blue…';
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      if (!what.value.trim()) { HUB.toast('What is the idea?'); return; }
      const l = link.value.trim(); if (l && !/^https:\/\//.test(l)) { HUB.toast('Links must start with https://'); return; }
      Object.assign(x, { person: who.value.trim(), text: what.value.trim(), price: pr.value.trim(), occasion: oc.value, link: l, note: note.value.trim() });
      store.put(x); d.close();
    }), btn('Cancel', '', () => d.close()));
    if (i) r.append(btn('🗑', 'danger', () => { store.remove(i.id); d.close(); }, 'Delete'));
    d.append(r); d.showModal(); (x.person ? what : who).focus();
  }

  $('#syncSlot').append(store.badge());
  store.onChange(draw); dates.onChange(draw);
  draw(); store.syncNow(); dates.syncNow();
})();
