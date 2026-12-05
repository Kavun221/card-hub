/*
 * ============================================================================
 *  cl-sync.js – Checklists card: sync between your devices
 * ============================================================================
 *  Uses GitHub Sync (assets/sync.js) and your PRIVATE repository card-hub-data:
 *    checklist/boards.json   { app, records: [ every board / list / card incl. tombstones ] }
 *  Merge rule: per record the newest change ("updated") wins – HUB.sync.mergeById.
 *  Old tombstones (removed more than 60 days ago) are cleaned up so the file stays small.
 *
 *  Functions
 *    CL.syncNow()    sync right away (also when the page opens, gets focus or comes online)
 *    CL.syncSoon()   sync 2.5 s after the last change (typing doesn't send a request per key)
 * ============================================================================
 */
window.CL = window.CL || {};
(function (CL) {
  'use strict';
  const FILE = 'checklist/boards.json';
  const KEEP_TOMBSTONES = 60 * 86400000;
  let busy = false, again = false, timer = null;

  const merge = (remote, local) => {
    const now = Date.now();
    const records = HUB.sync.mergeById(remote && remote.records, local.records)
      .filter(r => !(r.deleted && now - (r.updated || 0) > KEEP_TOMBSTONES));
    return { app: 'Card Hub · Checklists', records };
  };

  CL.syncSoon = () => { if (!HUB.sync.isOn()) return; clearTimeout(timer); timer = setTimeout(CL.syncNow, 2500); };

  CL.syncNow = async () => {
    if (!HUB.sync.isOn()) return;
    if (busy) { again = true; return; }
    busy = true;
    HUB.sync.status('checklist', 'syncing');
    try {
      const before = JSON.stringify(CL.all());
      const merged = await HUB.sync.update(FILE, merge, { records: CL.all() }, 'Card Hub: checklists');
      // keep changes made while the request was on its way
      const now = HUB.sync.mergeById(merged.records, CL.all());
      if (JSON.stringify(now) !== before) { CL.replaceAll(now); if (CL.onSynced) CL.onSynced(); }
      HUB.sync.status('checklist', 'ok', `${CL.boards().length} boards`);
    } catch (e) {
      HUB.sync.status('checklist', e.offline ? 'offline' : 'error', e.message);
    } finally {
      const wasWaiting = CL.waitingForFirstSync();
      CL.firstSyncDone();                                     // new device: example board only if the repo had none
      if (wasWaiting && CL.onSynced) CL.onSynced();
      busy = false;
      if (again) { again = false; CL.syncSoon(); }
    }
  };
})(window.CL);
