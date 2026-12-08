/*
 * ============================================================================
 *  vt-app.js – 🔐 Key vault
 * ============================================================================
 *  One place for every access key Cardex keeps on THIS device (list in vt-data.js):
 *   • masked only (first 4 + last 4 characters) – never shown or copied in full
 *   • how old it is: a short SHA-256 fingerprint per key (hub:vaultSeen) notices when a key changes,
 *     and 🔁 says when it is time to make a new one (rotateDays)
 *   • which extension uses it, a link to cancel/replace it at the service, ✕ remove from this device
 *   • ☁ marks keys that are ALSO in your private data repo (Movies / Library, only if you ticked it)
 *  🔒 Optional passphrase lock (vt-lock.js + assets/common.js): lock now, auto-lock after a quiet
 *  time, unlock with the passphrase. Keys never sync and never go into 💾 Backup files.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('vault');
  const root = $('#vtx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const raw = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const val = d => { const r = raw(d.store); if (!r) return null; if (d.raw) return r; try { return JSON.parse(r); } catch { return null; } };
  const mask = s => { s = String(s || ''); return !s ? '' : s.length <= 12 ? '•'.repeat(8) : `${s.slice(0, 4)}••••••${s.slice(-4)}`; };
  const fp = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
  const days = t => Math.floor((Date.now() - t) / 86400000);
  const inRepo = d => (d.store === 'hub:mvKeys' && ((HUB.store.get('rec:moviekeys', []) || []).some(r => r.id === 'keys' && !r.deleted && r.tmdb)))
    || (d.store === 'hub:libHelper' && HUB.store.get('libKeySync', false) === true);

  /** remember when each key was first seen (a changed key = new fingerprint = new date) */
  async function seen() {
    const S = HUB.store.get('vaultSeen', {}) || {};
    for (const d of VAULT_KEYS) {
      const v = val(d), sec = v ? d.secrets(v).map(x => x[1]).filter(Boolean).join('|') : '';
      if (!sec) continue;
      const f = await fp(sec);
      if (!S[d.store] || S[d.store].fp !== f) S[d.store] = { fp: f, first: Date.now() };
    }
    HUB.store.set('vaultSeen', S); return S;
  }

  async function draw() {
    root.textContent = '';
    const S = await seen(), L = HUB.vault.lock(), boxes = HUB.vault.sealed();
    const lockedNames = new Set(boxes.flatMap(b => b.keys || []));
    const hero = el('section', 'vt-hero');
    hero.append(el('h2', '', '🔐 Key vault'), el('p', 'muted', 'Every access key Cardex keeps on this device – masked, with its age and how to change it. Keys stay on this device: they are not synced and never go into backups.'));
    root.append(hero);
    lockPanel(L, boxes);

    const here = VAULT_KEYS.filter(d => { const v = val(d); return v && d.secrets(v).some(x => x[1]); });
    const sec = el('section', 'panel'); sec.append(el('h3', '', `🔑 On this device (${here.length})`));
    if (!here.length) sec.append(el('p', 'muted small', lockedNames.size ? 'Your keys are locked – unlock them above.' : 'No keys stored on this device.'));
    here.forEach(d => {
      const v = val(d), card = HUB.card(d.ext), s = S[d.store], age = s ? days(s.first) : 0, old = d.rotateDays && age >= d.rotateDays;
      const row = el('div', 'vt-key' + (old ? ' old' : ''));
      const head = el('div', 'vt-head'); head.append(el('span', 'vt-ic', d.icon), el('b', '', d.name));
      if (inRepo(d)) head.append(el('span', 'vt-tag', '☁ also in your data repo'));
      if (old) head.append(el('span', 'vt-tag warn', `🔁 ${age} days old – time to make a new one`));
      row.append(head);
      const m = el('div', 'vt-mask'); d.secrets(v).filter(x => x[1]).forEach(([l, k]) => m.append(el('code', '', `${l}: ${mask(k)}`))); row.append(m);
      const meta = el('p', 'small muted'); meta.append(s ? (age ? `Added or changed ${age} day${age > 1 ? 's' : ''} ago` : 'Added or changed today') : '', ' · used by ');
      if (card) { const a = el('a', '', `${card.icon} ${card.name}`); a.href = HUB.root() + card.path; meta.append(a); } else meta.append(d.ext);
      row.append(meta, el('p', 'small', d.tip));
      const r = el('div', 'vt-row');
      if (d.revoke) { const a = el('a', 'btn', '↗ Change or cancel at the service'); a.href = d.revoke; a.target = '_blank'; a.rel = 'noopener noreferrer'; r.append(a); }
      r.append(btn('✕ Remove from this device', 'danger', () => {
        if (!confirm(`Remove the ${d.name} from this device?${d.auto ? '' : ' The extension stops working here until you type the key again.'} (It is NOT cancelled at the service.)`)) return;
        if (d.remove) HUB.store.set(d.store.slice(4), d.remove(v)); else try { localStorage.removeItem(d.store); } catch { /* ignore */ }
        const s2 = HUB.store.get('vaultSeen', {}) || {}; delete s2[d.store]; HUB.store.set('vaultSeen', s2);
        HUB.toast('Removed from this device'); draw();
      }));
      if (d.store === 'hub:libHelper') {
        const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.checked = HUB.store.get('libKeySync', false) === true;
        c.onchange = () => { HUB.store.set('libKeySync', c.checked); const h = HUB.store.get('libHelper', null); if (h) HUB.store.set('libHelper', Object.assign({}, h, { updated: Date.now() })); HUB.toast(c.checked ? 'The key will sync with the Library' : 'Only the address syncs now – the key stays here'); draw(); };
        l.append(c, ' ☁ Sync this key to my private data repo'); r.append(l);
      }
      row.append(r); sec.append(row);
    });
    root.append(sec);
    const none = VAULT_KEYS.filter(d => !here.includes(d) && !lockedNames.has(d.store));
    if (none.length) { const n = el('p', 'small muted'); n.textContent = 'Not used on this device: ' + none.map(d => d.icon + ' ' + d.name).join(' · '); root.append(n); }
    root.append(el('p', 'small muted', 'Anyone who can unlock this phone or computer can use Cardex as you – keep a screen lock. The passphrase lock adds protection if the device or its files are reached while Cardex is locked.'));
  }

  function lockPanel(L, boxes) {
    const p = el('section', 'panel vt-lock');
    const locked = boxes.length > 0;
    if (!L) {
      p.append(el('h3', '', '🔒 Passphrase lock (optional)'), el('p', 'small muted', 'Locks your keys with a passphrase. While locked, extensions that need a key (sync, helpers, movie look-ups …) wait until you unlock here. If you forget the passphrase you must type the keys again – nothing else is lost.'));
      const a = pw('New passphrase (10+ characters)'), b = pw('Repeat it'), auto = autoSel(60);
      p.append(a, b, labelled('Lock by itself after', auto), btn('🔒 Turn on the lock', 'primary', async () => {
        if (a.value !== b.value) return HUB.toast('The two passphrases are different');
        try { await VT.setup(a.value, auto.value); a.value = b.value = ''; HUB.toast('🔒 Lock is on – press “Lock now” when you leave'); draw(); } catch (e) { HUB.toast(e.message); }
      }));
    } else if (locked) {
      const n = new Set(boxes.flatMap(x => x.keys || [])).size;
      p.append(el('h3', '', `🔒 ${n} key${n > 1 ? 's are' : ' is'} locked`), el('p', 'small muted', 'Locked ' + new Date(boxes[boxes.length - 1].at).toLocaleString()));
      const a = pw('Passphrase'); a.onkeydown = e => { if (e.key === 'Enter') go(); };
      const go = async () => { try { const k = await VT.unlock(a.value); HUB.toast(`🔓 Unlocked – ${k} key${k === 1 ? '' : 's'} back`); draw(); } catch (e) { HUB.toast(e.message); a.select(); } };
      p.append(a, btn('🔓 Unlock', 'primary', go), btn('Forgot the passphrase', '', () => { if (confirm('Delete the lock AND the locked keys? You will have to type the keys again in each extension.')) { VT.reset(); draw(); } }));
      setTimeout(() => a.focus(), 50);
    } else {
      p.append(el('h3', '', '🔓 Lock is on – keys are open'));
      const auto = autoSel(L.autoMin); auto.onchange = () => { VT.setAuto(auto.value); HUB.toast('Saved'); };
      p.append(btn('🔒 Lock now', 'primary', async () => { const n = await HUB.vault.seal(); HUB.toast(n ? `🔒 ${n} key${n > 1 ? 's' : ''} locked` : 'No keys to lock'); draw(); }), labelled('Lock by itself after', auto));
      const d = el('details'); d.append(el('summary', 'small', 'Change passphrase or turn the lock off'));
      const o = pw('Current passphrase'), n2 = pw('New passphrase');
      d.append(o, n2, btn('Change passphrase', '', async () => { try { await VT.change(o.value, n2.value); o.value = n2.value = ''; HUB.toast('Passphrase changed'); } catch (e) { HUB.toast(e.message); } }),
        btn('Turn the lock off', 'danger', () => { if (confirm('Turn the passphrase lock off? Your keys stay on this device, unlocked.')) { VT.reset(); draw(); } }));
      p.append(d);
    }
    root.append(p);
  }
  function pw(ph) { const i = el('input'); i.type = 'password'; i.placeholder = ph; i.autocomplete = 'new-password'; i.className = 'vt-in'; return i; }
  function autoSel(v) { const s = el('select'); [[0, 'never (only “Lock now”)'], [15, '15 minutes away'], [60, '1 hour away'], [240, '4 hours away'], [1440, '1 day away']].forEach(([m, t]) => { const o = el('option', '', t); o.value = String(m); s.append(o); }); s.value = String(v || 0); return s; }
  function labelled(t, c) { const l = el('label', 'vt-lab small'); l.append(t + ' ', c); return l; }
  draw();
})();
