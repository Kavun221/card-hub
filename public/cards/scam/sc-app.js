/*
 * ============================================================================
 *  sc-app.js – 🕵️ Scam inbox
 * ============================================================================
 *  Paste a text message, e-mail or chat → sc-rules.js looks for the usual warning signs (codes,
 *  gift cards, urgency, threats, fake parcel fees, prizes, “hi mum”, look-alike links, risky phone
 *  numbers via 📞 Phone check's rules) and gives ✅ looks ok · ⚠️ be careful · 🚨 likely scam with
 *  every reason, what to do, and where to report it (Norway / UK).
 *  Private: nothing leaves this device. History (verdict + first 80 characters) only if you tick it,
 *  kept on this device (hub:scamLog) – never synced.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('scam');
  const root = $('#scx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const link = (href, t) => { const a = el('a', '', t); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const V = { ok: ['✅', 'No clear warning signs', 'Still: if it asks for money, codes or a login, check with the sender another way.'], care: ['⚠️', 'Be careful', 'Some signs of a scam. Don’t tap links or reply – contact the company yourself.'], high: ['🚨', 'Likely a scam', 'Don’t tap links, call back, pay or share codes. Delete it and report it.'] };
  let last = null;

  function draw() {
    root.textContent = '';
    const hero = el('section', 'sx-hero');
    hero.append(el('h2', '', '🕵️ Is this message a scam?'), el('p', 'muted', 'Paste an SMS, e-mail or chat message. It is checked on this device only – nothing is sent anywhere.'));
    const ta = el('textarea', 'sx-ta'); ta.rows = 7; ta.placeholder = 'e.g. “Posten: Your parcel is waiting. Pay 29 kr customs fee within 24 hours: posten-levering.top/…”'; ta.value = last ? last.text : '';
    const keep = el('label', 'small muted'); const kc = el('input'); kc.type = 'checkbox'; kc.checked = HUB.store.get('scamKeep', false); kc.onchange = () => HUB.store.set('scamKeep', kc.checked); keep.append(kc, ' Keep a short history on this device');
    const row = el('div', 'sx-row'); row.append(btn('🔍 Check', 'primary', () => check(ta.value)), btn('Clear', '', () => { last = null; draw(); }));
    if (navigator.clipboard && navigator.clipboard.readText) row.append(btn('📋 Paste', '', async () => { try { ta.value = await navigator.clipboard.readText(); check(ta.value); } catch { HUB.toast('Paste with Ctrl+V / long-press'); } }));
    hero.append(ta, row, keep); root.append(hero);
    if (last) result(last);
    tips(); history();
  }

  function check(text) {
    if (!text.trim()) return HUB.toast('Paste a message first');
    const r = SCAM.check(text); last = Object.assign({ text }, r);
    if (HUB.store.get('scamKeep', false)) { const h = HUB.store.get('scamLog', []) || []; h.unshift({ t: Date.now(), risk: r.risk, score: r.score, s: text.replace(/\s+/g, ' ').slice(0, 80) }); HUB.store.set('scamLog', h.slice(0, 50)); }
    if (HUB.activity) HUB.activity.add('scam');
    draw();
  }

  function result(r) {
    const [ic, title, what] = V[r.risk];
    const p = el('section', 'panel sx-res ' + r.risk);
    p.append(el('h3', '', `${ic} ${title}`), el('p', '', what), el('p', 'small muted', `${r.signs.length} sign${r.signs.length === 1 ? '' : 's'} · score ${r.score}`));
    r.signs.sort((a, b) => b.w - a.w).forEach(s => { const d = el('div', 'sx-sign w' + s.w); d.append(el('b', '', s.t)); if (s.why) d.append(el('span', 'small', s.why)); if (s.hit) d.append(el('code', '', '“' + s.hit + '”')); p.append(d); });
    if (r.links.length) { p.append(el('h4', '', '🔗 Links in the message')); r.links.forEach(l => p.append(el('p', 'small', `${l.flags.length ? '⚠️' : '•'} ${l.host}${l.flags.length ? ' – ' + l.flags.map(f => f[1]).join('; ') : ''}`))); p.append(el('p', 'small muted', 'The links are not opened. To be sure, type the company’s address yourself.')); }
    if (r.numbers.length) { p.append(el('h4', '', '📞 Phone numbers')); r.numbers.forEach(n => { const x = el('p', 'small'); x.append(`${n.a.risk === 'high' ? '🚨' : n.a.risk === 'care' ? '⚠️' : '•'} ${n.raw} – ${n.a.type}, ${n.a.country} · `); const a = el('a', '', 'check in 📞 Phone check'); a.href = '../phonecheck/#' + encodeURIComponent(n.raw); x.append(a); p.append(x); }); }
    const rep = el('div', 'sx-report'); rep.append(el('h4', '', '📣 Report it'));
    const ul = el('ul', 'small');
    const li = (...parts) => { const l = el('li'); l.append(...parts); ul.append(l); };
    li('🇳🇴 SMS/e-mail pretending to be a company: forward it to the company’s own fraud address; ', link('https://www.nettvett.no/slik-rapporterer-du-svindel/', 'Nettvett – how to report'), '; lost money? Call your bank at once and report to ', link('https://www.politiet.no/tjenester/anmelde/', 'the police'));
    li('🇬🇧 Forward scam texts to 7726 (free) · e-mails to report@phishing.gov.uk · ', link('https://www.actionfraud.police.uk/', 'Action Fraud'), ' (England, Wales, NI) or call 101 in Scotland');
    rep.append(ul); p.append(rep); root.append(p);
  }

  function tips() {
    const d = el('details', 'panel'); d.append(el('summary', '', '💡 How to spot a scam (quick guide)'));
    const ul = el('ul', 'small');
    ['Your bank, Vipps, NAV, Posten, HMRC and the police never ask for BankID, codes or passwords by SMS, e-mail or phone.', 'Stop when you feel rushed or scared – that is the trick.', 'Don’t use links or numbers in the message. Open the app or type the address yourself; call the number on the card or official site.', 'A family member on a “new number” asking for money: call their old number first.', 'Gift cards, crypto and “safe accounts” are always a scam.', 'Already shared a code or paid? Call your bank immediately and change passwords.'].forEach(t => ul.append(el('li', '', t)));
    d.append(ul); root.append(d);
  }

  function history() {
    const h = HUB.store.get('scamLog', []) || [];
    if (!h.length) return;
    const p = el('section', 'panel'); p.append(el('h3', '', '🕘 History (this device)'));
    h.slice(0, 15).forEach(x => p.append(el('p', 'small', `${V[x.risk][0]} ${new Date(x.t).toLocaleString()} – ${x.s}…`)));
    p.append(btn('Delete the history', '', () => { HUB.store.set('scamLog', []); draw(); })); root.append(p);
  }
  draw();
})();
