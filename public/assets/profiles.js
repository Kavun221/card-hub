/*
 * ============================================================================
 *  profiles.js – 👤 Cardex profiles: several people on one device, each with their own data
 * ============================================================================
 *  Everything Cardex saves in this browser lives in localStorage under keys that start with
 *  "hub:" (records, settings, the GitHub sync token, XP …). A profile switch MOVES those keys:
 *    1. every "hub:*" key of the current person → "cxp:<their id>:*"   (one key at a time, so
 *       the storage never needs room for two copies)
 *    2. every "cxp:<new id>:*" key → back to "hub:*"
 *    3. the page reloads – all extensions now see only the new person's data
 *  So every extension works with profiles without knowing about them, and each person has their
 *  own sync settings (their own data repo and token) – nothing is mixed.
 *  Kept outside the swap (shared by everyone on the device): the profile list and the active id.
 *  Not swapped: big offline files in IndexedDB (Library books, Quiz Trainer files, voice cache).
 *
 *  HUB.profiles.list() / active() / add(name, emoji) / rename(id, name, emoji) / remove(id) / switchTo(id)
 *  Saved: cx:profiles [{ id, name, emoji }], cx:profile (active id)
 * ============================================================================
 */
(function () {
  'use strict';
  const LIST = 'cx:profiles', ACTIVE = 'cx:profile';
  const ls = (() => { try { return window.localStorage; } catch { return null; } })();
  const read = (k, d) => { try { const v = ls.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const write = (k, v) => ls.setItem(k, JSON.stringify(v));
  const P = {};
  P.list = () => { const l = read(LIST, null); return Array.isArray(l) && l.length ? l : [{ id: 'main', name: 'Me', emoji: '🙂' }]; };
  P.active = () => { const id = read(ACTIVE, 'main'); return P.list().find(p => p.id === id) || P.list()[0]; };
  const save = l => write(LIST, l);
  const keys = prefix => { const out = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(prefix)) out.push(k); } return out; };
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

  P.add = (name, emoji) => {
    const l = P.list(); if (l.length >= 8) throw new Error('Max 8 profiles on one device');
    const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: clean(name, 24) || 'New person', emoji: clean(emoji, 4) || '🙂' };
    if (!read(LIST, null)) l.length = 0, l.push({ id: 'main', name: 'Me', emoji: '🙂' });
    l.push(p); save(l); return p;
  };
  P.rename = (id, name, emoji) => { const l = P.list(); const p = l.find(x => x.id === id); if (!p) return; if (name != null) p.name = clean(name, 24) || p.name; if (emoji != null) p.emoji = clean(emoji, 4) || p.emoji; save(l); };
  P.remove = id => {
    if (id === P.active().id) throw new Error('Switch to another profile before deleting this one');
    keys(`cxp:${id}:`).forEach(k => ls.removeItem(k));
    save(P.list().filter(p => p.id !== id));
  };
  /** move this person's data away, bring the other person's data in, reload */
  P.switchTo = id => {
    const from = P.active().id; if (id === from) return;
    if (!P.list().some(p => p.id === id)) throw new Error('Unknown profile');
    if (!read(LIST, null)) save(P.list());
    keys('hub:').forEach(k => { const v = ls.getItem(k); ls.setItem(`cxp:${from}:${k.slice(4)}`, v); ls.removeItem(k); });
    keys(`cxp:${id}:`).forEach(k => { const v = ls.getItem(k); ls.setItem('hub:' + k.slice(`cxp:${id}:`.length), v); ls.removeItem(k); });
    write(ACTIVE, id);
    try { sessionStorage.clear(); sessionStorage.setItem('hub:entered', '1'); } catch { /* private mode */ }
    location.reload();
  };
  /** how much a profile stores (for the Profiles card) */
  P.size = id => { const pre = id === P.active().id ? 'hub:' : `cxp:${id}:`; return keys(pre).reduce((n, k) => n + (ls.getItem(k) || '').length, 0); };
  if (window.HUB) window.HUB.profiles = P; else window.CX_PROFILES = P;
})();
