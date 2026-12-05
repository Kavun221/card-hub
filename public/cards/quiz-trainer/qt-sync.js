/*
 * ============================================================================
 *  qt-sync.js – keeps Quiz Trainer the same on your PC and your iPhone, through
 *  your PRIVATE GitHub data repository (set up in the GitHub Sync card).
 * ============================================================================
 *  Files in the data repository
 *    quiz-trainer/index.json            the list of quizzes + which ones were deleted
 *    quiz-trainer/quiz-<id>.json        one quiz (questions, answers, images)
 *    quiz-trainer/results-<id>.json     its results, "reset history" time and start settings
 *
 *  QT.syncNow() – what happens
 *    1. Read the index on GitHub and compare it with this device's list.
 *    2. A quiz deleted on any device (and not imported again after that) is deleted here too.
 *    3. Each quiz: the newer copy wins – download it, or upload it.
 *    4. Results: if either side has new results, both lists are merged (nothing is lost;
 *       results older than a "Reset history" are dropped). Settings: the newest wins.
 *    5. Write the merged index back. If another device saved at the same moment,
 *       HUB.sync.update reads again and merges again.
 *  QT.syncSoon() – the same, 2.5 seconds after the last change (so many changes = one sync)
 *  Offline: nothing is lost – everything is saved on the device and synced later.
 * ============================================================================
 */
window.QT = window.QT || {};
(function (QT) {
  'use strict';
  const DIR = 'quiz-trainer/';
  const safe = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 90);
  const quizPath = id => `${DIR}quiz-${safe(id)}.json`;
  const resPath = id => `${DIR}results-${safe(id)}.json`;

  // ---- merge rules ----
  const mergeDeleted = (a = {}, b = {}) => {
    const out = Object.assign({}, a);
    Object.entries(b || {}).forEach(([k, t]) => { out[k] = Math.max(out[k] || 0, t || 0); });
    return out;
  };
  const isDeleted = (entry, del) => !!del[entry.id] && del[entry.id] >= (entry.updated || 0);

  function mergeIndex(remote, local) {
    const deleted = mergeDeleted(remote && remote.deleted, local.deleted);
    const map = new Map();
    [...((remote && remote.quizzes) || []), ...local.quizzes].forEach(e => {
      const cur = map.get(e.id);
      if (!cur) { map.set(e.id, Object.assign({}, e)); return; }
      const newer = (e.updated || 0) > (cur.updated || 0) ? e : cur;
      map.set(e.id, Object.assign({}, newer, { attUpdated: Math.max(cur.attUpdated || 0, e.attUpdated || 0) }));
    });
    const quizzes = [...map.values()].filter(e => !isDeleted(e, deleted)).sort((a, b) => (a.added || 0) - (b.added || 0));
    return { app: 'Card Hub · Quiz Trainer', quizzes, deleted };
  }

  function mergeResults(remote, local) {
    const resetAt = Math.max((remote && remote.resetAt) || 0, local.resetAt || 0);
    const seen = new Map();
    [...((remote && remote.attempts) || []), ...local.attempts].forEach(a => { if (a && a.at && a.at > resetAt && !seen.has(a.at)) seen.set(a.at, a); });
    const rs = (remote && remote.settings) || null, ls = local.settings || null;
    const settings = !rs ? ls : !ls ? rs : ((ls.updated || 0) >= (rs.updated || 0) ? ls : rs);
    return { attempts: [...seen.values()].sort((a, b) => a.at - b.at), resetAt, settings };
  }

  let busy = false, again = false, soon = null;
  QT.syncSoon = () => { if (!HUB.sync.isOn()) return; clearTimeout(soon); soon = setTimeout(QT.syncNow, 2500); };

  QT.syncNow = async () => {
    if (!HUB.sync.isOn()) return;
    if (busy) { again = true; return; }
    busy = true;
    HUB.sync.status('quiz-trainer', 'syncing');
    let changedHere = false;
    try {
      const localIdx = await QT.getIndex();
      const localDel = (await QT.db.get('deleted')) || {};
      const remote = await HUB.sync.read(DIR + 'index.json');
      const rIdx = (remote.data && remote.data.quizzes) || [];
      const deleted = mergeDeleted(remote.data && remote.data.deleted, localDel);
      const ids = [...new Set([...localIdx.map(e => e.id), ...rIdx.map(e => e.id)])];
      const out = [];

      for (const id of ids) {
        const l = localIdx.find(e => e.id === id), r = rIdx.find(e => e.id === id);
        const newest = Math.max((l && l.updated) || 0, (r && r.updated) || 0);
        if (deleted[id] && deleted[id] >= newest) {
          if (l) { for (const k of ['quiz:', 'att:', 'set:', 'reset:']) await QT.db.del(k + id); changedHere = true; }
          continue;
        }
        // 1) the quiz itself: newest copy wins
        let entry;
        if (!l || (r && (r.updated || 0) > (l.updated || 0))) {
          const q = await HUB.sync.read(quizPath(id));
          if (!q.data) continue;                                          // index points to a missing file: skip
          await QT.db.set('quiz:' + id, Object.assign(QT.normalizeQuiz(q.data, '', true), { id }));
          entry = Object.assign({}, r, { attUpdated: (l && l.attUpdated) || 0 });
          changedHere = true;
        } else {
          if (!r || (l.updated || 0) > (r.updated || 0)) {
            const quiz = await QT.getQuiz(id);
            if (quiz) await HUB.sync.update(quizPath(id), (rem, loc) => loc, quiz, `Card Hub: quiz “${String(l.title).slice(0, 50)}”`);
          }
          entry = Object.assign({}, l);
        }
        // 2) results + settings: merge when either side changed
        const lAtt = (l && l.attUpdated) || 0, rAtt = (r && r.attUpdated) || 0;
        if (lAtt !== rAtt || (!r && lAtt)) {
          const local = {
            attempts: (await QT.db.get('att:' + id)) || [],
            resetAt: (await QT.db.get('reset:' + id)) || 0,
            settings: (await QT.db.get('set:' + id)) || null
          };
          const merged = await HUB.sync.update(resPath(id), mergeResults, local, `Card Hub: results “${String(entry.title).slice(0, 50)}”`);
          if (merged.attempts.length !== local.attempts.length || merged.resetAt !== local.resetAt) changedHere = true;
          await QT.db.set('att:' + id, merged.attempts);
          if (merged.resetAt) await QT.db.set('reset:' + id, merged.resetAt);
          if (merged.settings) await QT.db.set('set:' + id, merged.settings);
        }
        entry.attUpdated = Math.max(lAtt, rAtt);
        out.push(entry);
      }

      const merged = await HUB.sync.update(DIR + 'index.json', mergeIndex, { quizzes: out, deleted }, 'Card Hub: quiz list');
      await QT.db.set('index', merged.quizzes.filter(e => out.some(o => o.id === e.id)));
      await QT.db.set('deleted', merged.deleted);
      HUB.sync.status('quiz-trainer', 'ok', `${merged.quizzes.length} quizzes`);
      if (changedHere && !(QT.session && !QT.session.finished)) QT.route();   // never redraw in the middle of a quiz
    } catch (e) {
      HUB.sync.status('quiz-trainer', e.offline ? 'offline' : 'error', e.message);
    } finally {
      busy = false;
      if (again) { again = false; QT.syncSoon(); }
    }
  };
})(window.QT);
