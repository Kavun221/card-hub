/*
 * ============================================================================
 *  timer-data.js – the Study Timer's data: saving, syncing and statistics.
 * ============================================================================
 *  Everything is one object, saved in this browser (localStorage) and – if GitHub
 *  Sync is set up – in your private repository as  timer/timer.json :
 *    {
 *      categories: [{ id, name, slot, updated, deleted? }],      slot = colour number (fixed per category)
 *      sessions:   [{ id, cat, start, end, secs, note, updated, deleted? }],   times in ms
 *      running:    { active, id, cat, start, note, updated }     the timer that is going right now
 *    }
 *  Because the running timer is saved with its START time, it keeps counting even if
 *  you close the app – and you can start it on the phone and stop it on the PC.
 *
 *  Functions (window.TM)
 *    TM.load() / TM.save()        read / write this device's copy (save also schedules a sync)
 *    TM.start(cat, note) / TM.stop()   start and stop the timer (stop saves a session)
 *    TM.addCategory(name) / TM.renameCategory(id, name) / TM.deleteCategory(id)
 *    TM.saveSession(s) / TM.deleteSession(id)   add, edit or delete a session
 *    TM.merge(remote, local)      merge two copies (newest change of each item wins)
 *    TM.syncNow() / TM.syncSoon() sync with GitHub now / a few seconds after the last change
 *    TM.stats(range)              numbers for the summary: totals, per category, per day, streak …
 *    TM.fmt(secs)                 1h 05m  /  12m 30s
 * ============================================================================
 */
window.TM = window.TM || {};
(function (TM) {
  'use strict';
  const KEY = 'timerData';
  const FILE = 'timer/timer.json';
  // Colour-blind-safe categorical palette (dark-surface steps), used in FIXED order by category
  TM.COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const now = () => Date.now();

  const empty = () => ({
    version: 1,
    categories: [{ id: 'study', name: 'Study', slot: 0, updated: 1 }],
    sessions: [],
    running: { active: false, updated: 0 }
  });

  TM.data = null;
  TM.load = () => {
    const d = HUB.store.get(KEY, null);
    TM.data = d && Array.isArray(d.sessions) ? d : empty();
    return TM.data;
  };
  TM.save = (skipSync) => {
    HUB.store.set(KEY, TM.data);
    if (!skipSync) TM.syncSoon();
    TM.onChange();
  };
  TM.onChange = () => {};           // set by timer.js to redraw the screen

  /* -------------------------------- categories ------------------------------- */
  TM.categories = (withDeleted) => TM.data.categories.filter(c => withDeleted || !c.deleted);
  TM.cat = id => TM.data.categories.find(c => c.id === id) || { id, name: 'Unknown', slot: 7 };
  TM.color = id => TM.COLORS[(TM.cat(id).slot || 0) % TM.COLORS.length];
  TM.addCategory = name => {
    name = String(name || '').trim().slice(0, 60);
    if (!name) throw new Error('write a name');
    const live = TM.categories().find(c => c.name.toLowerCase() === name.toLowerCase());
    if (live) throw new Error(`“${name}” already exists`);
    const old = TM.data.categories.find(c => c.deleted && c.name.toLowerCase() === name.toLowerCase());
    if (old) { old.deleted = false; old.updated = now(); TM.save(); return old; }   // bring a deleted one back
    const slot = Math.max(-1, ...TM.data.categories.map(c => c.slot || 0)) + 1;     // next colour, never reused
    const c = { id: uid(), name, slot, updated: now() };
    TM.data.categories.push(c);
    TM.save();
    return c;
  };
  TM.renameCategory = (id, name) => {
    name = String(name || '').trim().slice(0, 60);
    const c = TM.cat(id);
    if (!name || !c.updated) return;
    c.name = name; c.updated = now(); TM.save();
  };
  TM.deleteCategory = id => {
    const c = TM.data.categories.find(x => x.id === id);
    if (!c) return;
    if (TM.categories().length <= 1) throw new Error('keep at least one category');
    c.deleted = true; c.updated = now();      // sessions keep their category; it is only hidden from the list
    TM.save();
  };

  /* --------------------------------- timer ----------------------------------- */
  TM.isRunning = () => !!(TM.data.running && TM.data.running.active);
  TM.elapsed = () => (TM.isRunning() ? Math.max(0, Math.floor((now() - TM.data.running.start) / 1000)) : 0);
  TM.start = (cat, note) => {
    if (TM.isRunning()) return;
    TM.data.running = { active: true, id: uid(), cat, note: String(note || '').slice(0, 200), start: now(), updated: now() };
    TM.save();
  };
  TM.stop = () => {
    if (!TM.isRunning()) return null;
    const r = TM.data.running, end = now();
    const s = { id: r.id, cat: r.cat, start: r.start, end, secs: Math.max(1, Math.round((end - r.start) / 1000)), note: r.note || '', updated: end };
    TM.data.sessions.push(s);
    TM.data.running = { active: false, updated: end };
    TM.save();
    return s;
  };
  TM.setRunningNote = note => { if (TM.isRunning()) { TM.data.running.note = String(note).slice(0, 200); TM.data.running.updated = now(); TM.save(); } };
  TM.setRunningCat = cat => { if (TM.isRunning()) { TM.data.running.cat = cat; TM.data.running.updated = now(); TM.save(); } };

  /* -------------------------------- sessions --------------------------------- */
  TM.sessions = () => TM.data.sessions.filter(s => !s.deleted);
  TM.saveSession = s => {
    const secs = Math.round(Number(s.secs));
    if (!(secs > 0) || secs > 24 * 3600) throw new Error('duration must be between 1 second and 24 hours');
    if (!Number.isFinite(s.start)) throw new Error('invalid date/time');
    const item = { id: s.id || uid(), cat: s.cat, start: s.start, end: s.start + secs * 1000, secs, note: String(s.note || '').slice(0, 200), updated: now() };
    const i = TM.data.sessions.findIndex(x => x.id === item.id);
    if (i >= 0) TM.data.sessions[i] = item; else TM.data.sessions.push(item);
    TM.save();
  };
  TM.deleteSession = id => {
    const s = TM.data.sessions.find(x => x.id === id);
    if (!s) return;
    TM.data.sessions[TM.data.sessions.indexOf(s)] = { id, deleted: true, updated: now() };   // tombstone: the delete syncs too
    TM.save();
  };

  /* ---------------------------------- sync ----------------------------------- */
  TM.merge = (remote, local) => {
    if (!remote) return local;
    const runs = [remote.running || { updated: 0 }, local.running || { updated: 0 }].sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const merged = {
      version: 1,
      categories: HUB.sync.mergeById(remote.categories, local.categories),
      sessions: HUB.sync.mergeById(remote.sessions, local.sessions),
      running: runs[0]
    };
    // a running timer that was already saved as a session (stopped elsewhere) is not running any more
    if (merged.running.active && merged.sessions.some(s => s.id === merged.running.id)) merged.running = { active: false, updated: merged.running.updated };
    merged.categories.sort((a, b) => (a.slot || 0) - (b.slot || 0));
    merged.sessions.sort((a, b) => (a.start || 0) - (b.start || 0));
    return merged;
  };

  let timer = null, busy = false, again = false;
  TM.syncSoon = () => { if (!HUB.sync.isOn()) return; clearTimeout(timer); timer = setTimeout(TM.syncNow, 2500); };
  TM.syncNow = async () => {
    if (!HUB.sync.isOn()) return;
    if (busy) { again = true; return; }
    busy = true;
    HUB.sync.status('timer', 'syncing');
    try {
      const merged = await HUB.sync.update(FILE, TM.merge, TM.data, 'Card Hub: study timer');
      // changes made on this device while we were syncing are merged in too
      TM.data = TM.merge(merged, TM.data);
      HUB.store.set(KEY, TM.data);
      HUB.sync.status('timer', 'ok');
      TM.onChange();
    } catch (e) {
      HUB.sync.status('timer', e.offline ? 'offline' : 'error', e.message);
    } finally {
      busy = false;
      if (again) { again = false; TM.syncSoon(); }
    }
  };

  /* ---------------------------------- stats ---------------------------------- */
  const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // calendar arithmetic (safe on daylight-saving days, unlike adding 24 h)
  const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return dayStart(d.getTime()); };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  TM.dayKey = dayKey;

  /** range: 'today' | '7' | '30' | '365' | 'all'  →  everything the summary screen shows */
  TM.stats = range => {
    const all = TM.sessions();
    const today = dayStart(now());
    let from;
    if (range === 'today') from = today;
    else if (range === 'all') from = all.length ? dayStart(Math.min(...all.map(s => s.start))) : today;
    else from = addDays(today, -(Number(range) - 1));
    const list = all.filter(s => s.start >= from);
    let days = 1; for (let t = from; t < today; t = addDays(t, 1)) days++;

    // per category
    const per = new Map();
    list.forEach(s => {
      const p = per.get(s.cat) || { cat: s.cat, secs: 0, count: 0, longest: 0, last: 0 };
      p.secs += s.secs; p.count++; p.longest = Math.max(p.longest, s.secs); p.last = Math.max(p.last, s.start);
      per.set(s.cat, p);
    });
    const total = list.reduce((a, s) => a + s.secs, 0);
    const cats = [...per.values()].map(p => Object.assign(p, { avg: Math.round(p.secs / p.count), share: total ? p.secs / total : 0 }))
      .sort((a, b) => b.secs - a.secs);

    // buckets for the chart: days (≤ 31 days), weeks (≤ 182 days) or months
    const unit = days <= 31 ? 'day' : days <= 182 ? 'week' : 'month';
    const bucketOf = t => {
      const d = new Date(t);
      if (unit === 'day') return dayKey(t);
      if (unit === 'month') return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const m = new Date(dayStart(t)); m.setDate(m.getDate() - ((m.getDay() + 6) % 7));    // Monday of that week
      return dayKey(m.getTime());
    };
    const buckets = [];
    for (let t = from; t <= today; t = addDays(t, 1)) { const k = bucketOf(t); if (!buckets.length || buckets[buckets.length - 1].key !== k) buckets.push({ key: k, start: t, byCat: {} , total: 0 }); }
    const bmap = new Map(buckets.map(b => [b.key, b]));
    list.forEach(s => { const b = bmap.get(bucketOf(s.start)); if (b) { b.byCat[s.cat] = (b.byCat[s.cat] || 0) + s.secs; b.total += s.secs; } });

    // per day totals → best day + streak (streak looks at ALL sessions, not only the range)
    const perDay = new Map();
    all.forEach(s => perDay.set(dayKey(s.start), (perDay.get(dayKey(s.start)) || 0) + s.secs));
    // streak = days in a row with study, ending today (or yesterday, if you haven't studied yet today)
    let streak = 0, t = today;
    if (!perDay.has(dayKey(t))) t = addDays(t, -1);
    while (perDay.has(dayKey(t))) { streak++; t = addDays(t, -1); }
    const rangeDay = new Map();
    list.forEach(s => rangeDay.set(dayKey(s.start), (rangeDay.get(dayKey(s.start)) || 0) + s.secs));
    let best = null;
    rangeDay.forEach((secs, key) => { if (!best || secs > best.secs) best = { key, secs }; });

    return {
      from, days, unit, list, total, cats, buckets,
      count: list.length,
      dailyAvg: Math.round(total / days),
      longest: list.reduce((m, s) => (s.secs > (m ? m.secs : 0) ? s : m), null),
      best, streak
    };
  };

  TM.fmt = secs => {
    secs = Math.max(0, Math.round(secs || 0));
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    if (h) return `${h}h ${String(m).padStart(2, '0')}m`;
    if (m) return `${m}m ${String(s).padStart(2, '0')}s`;
    return `${s}s`;
  };
  TM.clock = secs => {
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
})(window.TM);
