/*
 * ============================================================================
 *  records.js – a synced list of records, shared by the newer cards
 *  (Flashcards, Exam Planner, Notes, Habits, Links, Focus).
 * ============================================================================
 *  const store = HUB.records('notes', 'notes/notes.json')
 *    store.all()            live records (not deleted)
 *    store.get(id)          one record
 *    store.put(rec)         add/change (sets id if missing, and "updated" = now) → the record
 *    store.remove(id)       delete (keeps a small tombstone so other devices delete it too)
 *    store.onChange(fn)     called after every change here or from a sync
 *    store.syncNow() / store.syncSoon()
 *    store.badge()          the "☁ Synced 12:05" button for the card's header
 *
 *  Saved on this device in localStorage "hub:rec:<name>"; synced (if GitHub Sync is set up)
 *  to the file you give, in your PRIVATE repository card-hub-data. Merge rule: per record
 *  the newest change wins (HUB.sync.mergeById). Tombstones older than 90 days are removed.
 *
 *  Never lose a change when you leave a card quickly: a change marks the store as waiting
 *  (localStorage hub:dirty:<name> = its file). Leaving or hiding the page syncs at once, and the
 *  next page you open (any card or the main page) finishes waiting syncs (HUB.flushDirty()).
 *  Two tabs open on the same store share changes at once (the browser's 'storage' event), and
 *  when GitHub asks to slow down the store tries again after the shared cooldown (sync.js).
 * ============================================================================
 */
(function () {
  'use strict';
  const stores = {};
  HUB.newId = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join('');

  HUB.records = (name, file) => {
    if (stores[name]) return stores[name];
    const KEY = 'rec:' + name, KEEP = 90 * 86400000;
    let data = HUB.store.get(KEY, []) || [];
    const listeners = [];
    const fire = () => listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    const save = () => { HUB.store.set(KEY, data); fire(); s.syncSoon(); };
    let busy = false, again = false, timer = null;

    const s = {
      name,
      all: () => data.filter(r => !r.deleted),
      raw: () => data,
      get: id => data.find(r => r.id === id && !r.deleted) || null,
      put: rec => {
        rec.id = rec.id || HUB.newId();
        rec.updated = Date.now();
        if (!rec.created) rec.created = rec.updated;
        const i = data.findIndex(r => r.id === rec.id);
        if (i >= 0) data[i] = rec; else data.push(rec);
        save(); return rec;
      },
      remove: id => { const i = data.findIndex(r => r.id === id); if (i < 0) return; data[i] = { id, deleted: true, updated: Date.now() }; save(); },
      onChange: fn => listeners.push(fn),
      reload: () => { data = HUB.store.get(KEY, []) || []; },
      syncSoon: () => { if (!HUB.sync.isOn()) return; HUB.store.set('dirty:' + name, file); clearTimeout(timer); timer = setTimeout(s.syncNow, 2500); },
      syncNow: async () => {
        if (!HUB.sync.isOn()) return;
        if (busy) { again = true; return; }
        busy = true; clearTimeout(timer); timer = null; HUB.sync.status(name, 'syncing');
        try {
          const merge = (remote, local) => ({ app: 'Card Hub · ' + name, records: HUB.sync.mergeById(remote && remote.records, local.records).filter(r => !(r.deleted && Date.now() - (r.updated || 0) > KEEP)) });
          const merged = await HUB.sync.update(file, merge, { records: data }, 'Card Hub: ' + name);
          const next = HUB.sync.mergeById(merged.records, data);      // keep changes made while syncing
          const changed = JSON.stringify(next) !== JSON.stringify(data);
          data = next; HUB.store.set(KEY, data);
          HUB.sync.status(name, 'ok', `${s.all().length} items`);
          if (!timer && !again) { try { localStorage.removeItem('hub:dirty:' + name); } catch { /* storage unavailable */ } }
          if (changed) fire();
        } catch (e) {
          HUB.sync.status(name, e.offline ? 'offline' : 'error', e.message);
          if (e.cooldown) setTimeout(() => s.syncSoon(), HUB.sync.cooldownLeft() + 1500);   // GitHub said "slow down": try again after the pause
        }
        finally { busy = false; if (again) { again = false; s.syncSoon(); } }
      },
      badge: () => HUB.sync.badge(name, s.syncNow)
    };
    // sync when the page opens, comes back into view or gets internet again
    addEventListener('online', () => s.syncNow());
    // another tab of this browser changed the same store → take its copy (no lost updates between tabs)
    addEventListener('storage', e => { if (e.key === 'hub:' + KEY && e.newValue) { try { data = HUB.sync.mergeById(JSON.parse(e.newValue), data); fire(); } catch { /* bad JSON from another tab */ } } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden || timer) s.syncNow(); });
    addEventListener('pagehide', () => { if (timer) s.syncNow(); });
    stores[name] = s;
    return s;
  };

  /** sync stores that still have changes from an earlier page (left before the 2.5 s timer) */
  HUB.flushDirty = () => {
    if (!HUB.sync || !HUB.sync.isOn()) return;
    try {
      Object.keys(localStorage).filter(k => k.startsWith('hub:dirty:')).forEach(k => {
        const name = k.slice(10), file = HUB.store.get(k.slice(4), '');
        if (!/^[a-z0-9-]+$/i.test(name) || !/^[a-z0-9-]+\/[a-z0-9.-]+\.json$/i.test(file)) { localStorage.removeItem(k); return; }
        if (stores[name]) return;                              // the card itself syncs it
        HUB.records(name, file).syncNow();
      });
    } catch { /* storage unavailable */ }
  };
  setTimeout(HUB.flushDirty, 1500);
})();
