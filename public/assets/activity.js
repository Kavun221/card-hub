/*
 * ============================================================================
 *  activity.js – a tiny synced log of "things you did" that other data doesn't keep
 * ============================================================================
 *  Most XP is worked out from the cards' own data (study sessions, quiz attempts …).
 *  Some actions leave no trace there – a flashcard review, a boss fight, a speed round,
 *  a language lesson – so those cards call:
 *
 *      HUB.activity.add('flash')            one flashcard reviewed
 *      HUB.activity.add('speed', 1, 14)     one speed round, best value 14 (kept as max)
 *
 *  Saved as one record per DAY per DEVICE (activity/log.json), like the reading log, so two
 *  devices never overwrite each other:
 *      { id: 'a-<day>-<device>', day, counts: { flash: 12, boss: 1 … }, max: { speed: 14 } }
 *  HUB.activity.days() → { day: { counts, max } } (devices added up)
 *  HUB.activity.total(kind) · HUB.activity.on(day, kind)
 * ============================================================================
 */
(function () {
  'use strict';
  if (!window.HUB || !HUB.records) return;
  const store = HUB.records('activity', 'activity/log.json');
  const device = () => { let d = HUB.store.get('deviceId', ''); if (!d) { d = HUB.newId(); HUB.store.set('deviceId', d); } return d; };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  HUB.activity = {
    store,
    add(kind, n = 1, maxValue) {
      const day = dayKey(Date.now()), id = `a-${day}-${device()}`;
      const r = Object.assign({ id, day, counts: {}, max: {} }, store.get(id) || {});
      r.counts = Object.assign({}, r.counts, { [kind]: (r.counts[kind] || 0) + n });
      if (Number.isFinite(maxValue)) r.max = Object.assign({}, r.max, { [kind]: Math.max(r.max[kind] || 0, maxValue) });
      store.put(r);
    },
    days() {
      const out = {};
      store.all().forEach(r => {
        const d = out[r.day] || (out[r.day] = { counts: {}, max: {} });
        Object.entries(r.counts || {}).forEach(([k, v]) => { d.counts[k] = (d.counts[k] || 0) + v; });
        Object.entries(r.max || {}).forEach(([k, v]) => { d.max[k] = Math.max(d.max[k] || 0, v); });
      });
      return out;
    },
    total: kind => Object.values(HUB.activity.days()).reduce((a, d) => a + (d.counts[kind] || 0), 0),
    on: (day, kind) => ((HUB.activity.days()[day] || { counts: {} }).counts[kind] || 0)
  };
})();
