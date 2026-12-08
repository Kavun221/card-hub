/*
 * ============================================================================
 *  pc-app.js – 📞 Number check (Norwegian and UK phone numbers)
 * ============================================================================
 *  Type or paste a number that called or texted you:
 *    1. 🧭 What it is – on this device, from the official numbering plans (pc-rules.js):
 *       country, mobile / landline / freephone / premium / personal 070 …, valid length,
 *       and a risk level with tips (premium rates, wangiri “one ring” tricks, spoofing).
 *    2. 🔎 Online check (optional) – with your own free Veriphone key (veriphone.io, 1 000 checks a
 *       month): is the number valid and in use, its carrier and line type. The key is kept only
 *       on this device. The number is sent to Veriphone only when you press “Check online”.
 *    3. 🌐 Look it up – buttons that open trusted look-up and scam-report sites in a new tab
 *       (1881 and Telefonterror for Norway, Who-called and Tellows for the UK, a web search).
 *    4. 🗒 My numbers – mark a number ✅ OK / ⚠️ Scam / 📝 with a note; synced (phonecheck/numbers.json),
 *       so it is recognised next time on all your devices.
 *  No service can promise who is behind a number – caller ID can be faked. Never give codes,
 *  PINs or BankID details on the phone, and don’t call back unknown premium or foreign numbers.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('phonecheck');
  const store = HUB.records('phonecheck', 'phonecheck/numbers.json');
  const root = $('#phx'), dlg = $('#dlg');
  const btn = (t, cls, fn, label) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const key = () => String(HUB.store.get('pcKey', '') || '');
  let cur = null, quiet = false;
  store.onChange(() => { if (!quiet) draw(); });

  function draw() {
    root.textContent = '';
    const f = el('form', 'pc-form');
    const i = el('input', 'pc-in'); i.type = 'tel'; i.inputMode = 'tel'; i.placeholder = '+47 912 34 567 or 07700 900123'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Phone number');
    if (cur) i.value = cur.p.local === cur.p.e164 ? cur.p.e164 : cur.p.e164;
    const go = el('button', 'btn primary', 'Check'); go.type = 'submit';
    f.append(i, go);
    f.onsubmit = e => { e.preventDefault(); check(i.value); };
    root.append(f);
    if (cur) root.append(result(cur));
    else root.append(el('p', 'muted', 'Paste a number that called or texted you. Norwegian 8-digit numbers and UK numbers starting with 0 work without the country code.'));
    root.append(mine());
    const tips = el('details', 'panel pc-tips'); const s = el('summary'); s.textContent = '🛡 How to spot phone scams'; tips.append(s);
    ['Banks, the police, Nav and Skatteetaten never ask for BankID, codes or passwords on the phone.', 'One ring and hang up from an unknown or foreign number? Don’t call back – it can be an expensive premium line (wangiri).', 'Caller ID can be faked (“spoofed”): even a normal-looking Norwegian or UK number can be a scammer. Hang up and call the company on the number from their own website.', 'Urgency, threats or prizes (“your account is blocked”, “you won”) are classic scam signs.', 'Report scams: Norway – politiet.no / your operator; UK – forward scam texts to 7726 and report to Action Fraud.']
      .forEach(t => tips.append(el('p', 'small', '• ' + t)));
    root.append(tips);
  }

  function check(text) {
    const p = PC.parse(text);
    if (p.error) { HUB.toast(p.error); return; }
    cur = { p, a: PC.analyse(p), online: null };
    if (HUB.activity) HUB.activity.add('phonecheck');
    draw();
  }

  function result(c) {
    const { p, a } = c, box = el('section', 'panel pc-res ' + a.risk);
    const my = store.get('n' + p.e164.slice(1));
    const head = el('div', 'pc-head');
    head.append(el('span', 'pc-risk', a.risk === 'high' ? '🚨' : a.risk === 'care' ? '⚠️' : '✅'), (() => { const d = el('div'); d.append(el('h2', '', p.e164.replace(/^(\+\d{2})(\d+)/, '$1 $2')), el('p', 'muted', `${a.country} · ${a.type}`)); return d; })());
    box.append(head);
    if (my) box.append(el('p', 'pc-my ' + my.mark, `${my.mark === 'scam' ? '⚠️ You marked this as scam' : my.mark === 'ok' ? '✅ You marked this as OK' : '📝 Your note'}${my.note ? ': ' + my.note : ''}`));
    if (!a.valid) box.append(el('p', 'pc-warn', '❗ This does not look like a valid number in this country.'));
    a.notes.forEach(n => box.append(el('p', 'small', '• ' + n)));
    // online check
    const on = el('div', 'pc-online');
    if (c.online) {
      const o = c.online;
      on.append(el('p', '', `🔎 Veriphone: ${o.phone_valid ? 'valid number' : 'NOT a valid number'}${o.phone_type ? ' · ' + o.phone_type.replace(/_/g, ' ') : ''}${o.carrier ? ' · carrier ' + o.carrier : ''}${o.phone_region ? ' · ' + o.phone_region : ''}`));
    } else if (key()) on.append(btn('🔎 Check online (Veriphone)', '', () => online(c)));
    else on.append(btn('🔑 Add a free Veriphone key for online checks', 'sm', keyDialog));
    box.append(on);
    // look-ups
    const lk = el('div', 'pc-links');
    const digits = p.e164.slice(1), nat = p.cc === '47' ? p.nsn : p.cc === '44' ? '0' + p.nsn : p.e164;
    const links = p.cc === '47' ? [['1881', `https://www.1881.no/?query=${encodeURIComponent(p.nsn)}`], ['Telefonterror', 'https://www.telefonterror.no/'], ['Web search', `https://www.google.com/search?q=${encodeURIComponent('"' + p.nsn + '"')}`]]
      : p.cc === '44' ? [['Who-called', `https://www.who-called.co.uk/Number/${encodeURIComponent(nat)}`], ['Tellows', `https://www.tellows.co.uk/num/${encodeURIComponent(nat)}`], ['Web search', `https://www.google.com/search?q=${encodeURIComponent('"' + nat + '"')}`]]
        : [['Web search', `https://www.google.com/search?q=${encodeURIComponent('"+' + digits + '"')}`]];
    lk.append(el('span', 'small muted', '🌐 Look it up:'));
    links.forEach(([n, u]) => { const x = el('a', 'btn sm', n + ' ↗'); x.href = u; x.target = '_blank'; x.rel = 'noopener noreferrer'; lk.append(x); });
    box.append(lk);
    // mark
    const mk = el('div', 'pc-mark');
    [['ok', '✅ It’s OK'], ['scam', '⚠️ Scam / spam'], ['note', '📝 Note']].forEach(([m, t]) => mk.append(btn(t, 'sm' + (my && my.mark === m ? ' primary' : ''), () => mark(p, a, m))));
    box.append(mk);
    return box;
  }

  async function online(c) {
    try {
      const r = await fetch(`https://api.veriphone.io/v2/verify?phone=${encodeURIComponent(c.p.e164)}&key=${encodeURIComponent(key())}`, { cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.status !== 'success') throw new Error(r.status === 401 ? 'The Veriphone key is wrong' : r.status === 402 ? 'No Veriphone checks left this month' : (j.message || 'Veriphone answered ' + r.status));
      c.online = { phone_valid: !!j.phone_valid, phone_type: String(j.phone_type || ''), carrier: String(j.carrier || ''), phone_region: String(j.phone_region || '') };
      draw();
    } catch (e) { HUB.toast(e.message === 'Failed to fetch' ? 'No connection to Veriphone' : e.message); }
  }

  function mark(p, a, m) {
    const id = 'n' + p.e164.slice(1), old = store.get(id) || {};
    let note = old.note || '';
    if (m === 'note' || m === 'scam') { const n = prompt(m === 'scam' ? 'What happened? (optional)' : 'Your note', note); if (n === null) return; note = n.slice(0, 200); }
    quiet = true; store.put({ id, number: p.e164, mark: m, note, type: a.type, at: Date.now() }); quiet = false;
    HUB.toast(m === 'scam' ? '⚠️ Saved as scam' : m === 'ok' ? '✅ Saved as OK' : '📝 Saved');
    draw();
  }

  function mine() {
    const list = store.all().filter(r => r.number).sort((x, y) => y.at - x.at);
    const sec = el('section', 'panel'); sec.append(el('h3', '', `🗒 My numbers (${list.length})`));
    if (!list.length) { sec.append(el('p', 'small muted', 'Numbers you mark as OK or scam show up here – on all your devices.')); return sec; }
    list.slice(0, 50).forEach(r => {
      const row = el('div', 'pc-row');
      const b = el('button', 'pc-num', `${r.mark === 'scam' ? '⚠️' : r.mark === 'ok' ? '✅' : '📝'} ${r.number}`); b.type = 'button'; b.onclick = () => check(r.number);
      row.append(b, el('span', 'small muted grow', r.note || r.type || ''), btn('🗑', 'sm', () => { store.remove(r.id); }, 'Remove'));
      sec.append(row);
    });
    return sec;
  }

  function keyDialog() {
    dlg.textContent = '';
    const k = el('input'); k.type = 'password'; k.autocomplete = 'off'; k.placeholder = key() ? 'saved – paste a new one to replace' : 'Veriphone API key';
    dlg.append(el('h2', '', '🔑 Veriphone key (optional)'), el('p', 'small muted', 'Free account at veriphone.io → copy your API key. It is kept only on this device and used only when you press “Check online”. Never synced, never in a backup.'), k);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => { HUB.store.set('pcKey', k.value.trim() || key()); dlg.close(); draw(); }), btn('Remove key', '', () => { HUB.store.set('pcKey', ''); dlg.close(); draw(); }), btn('Cancel', '', () => dlg.close()));
    dlg.append(r); dlg.showModal(); k.focus();
  }
  $('#syncSlot') && $('#syncSlot').append(store.badge());
  draw();
  // opened from 🕵️ Scam inbox with a number: …/phonecheck/#<number> → check it at once
  { const h = decodeURIComponent(location.hash.slice(1)); if (/^[+\d][\d \-]{5,20}$/.test(h)) check(h); }
})();
