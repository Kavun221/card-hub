/*
 * ============================================================================
 *  issues.js – 🐞 issue and bug reports for Cardex (form in ⚙️ Settings → Issues)
 * ============================================================================
 *  Reports are synced records (issues/reports.json in your private data repo, like every other card),
 *  and once every 24 hours a readable overview is written to   issues/README.md   – GitHub shows it
 *  when you open the issues/ folder of card-hub-data. “📤 Write README now” does it at once.
 *    HUB.issues.store            the records
 *    HUB.issues.markdown()       the README text (newest first, open ones on top)
 *    HUB.issues.exportNow()      write issues/README.md now
 *    HUB.issues.maybeExport()    write it if 24 h have passed AND something changed (main page + Settings)
 *  The README is only written when ☁ GitHub Sync is on; otherwise reports stay on this device.
 * ============================================================================
 */
(function () {
  'use strict';
  if (!window.HUB || !HUB.records) return;
  const store = HUB.records('issues', 'issues/reports.json');
  const DAY = 86400000, FILE = 'issues/README.md';
  const TYPES = { bug: '🐞 Bug', problem: '⚠️ Problem', idea: '💡 Idea' };
  const SEV = { low: 'Low', medium: 'Medium', high: 'High', blocking: '⛔ Blocking' };
  const STATUS = { open: '🟠 Open', doing: '🔵 In progress', fixed: '✅ Fixed', wontfix: '⚪ Won’t fix' };
  const cell = t => String(t || '').replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 80);
  const day = t => new Date(t).toISOString().slice(0, 10);
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

  function markdown() {
    const all = store.all().slice().sort((a, b) => (a.created || 0) - (b.created || 0));
    all.forEach((r, i) => { r._n = i + 1; });
    const open = all.filter(r => r.status === 'open' || r.status === 'doing' || !r.status);
    const ext = id => { const c = HUB.card(id); return c ? `${c.icon} ${c.name}` : id === 'main' ? '🏠 Main page' : id === 'app' ? 'Whole app' : id || '–'; };
    const L = ['# 🐞 Cardex – issues and bug reports', '', `_Written by Cardex ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · ${all.length} report${all.length === 1 ? '' : 's'} · ${open.length} open. Made from \`reports.json\` – edit the reports in ⚙️ Settings → Issues, not here._`, ''];
    const table = list => { L.push('| # | Status | Type | Severity | Extension | Title | Reported |', '|---|---|---|---|---|---|---|'); list.forEach(r => L.push(`| ${r._n} | ${STATUS[r.status || 'open']} | ${TYPES[r.type] || r.type} | ${SEV[r.sev] || '–'} | ${cell(ext(r.ext))} | ${cell(r.title)} | ${day(r.created)} |`)); L.push(''); };
    L.push('## Open', ''); if (open.length) table(open.slice().reverse()); else L.push('Nothing open 🎉', '');
    const closed = all.filter(r => !open.includes(r));
    if (closed.length) { L.push('## Closed', ''); table(closed.slice().reverse()); }
    L.push('## Details', '');
    all.slice().reverse().forEach(r => {
      L.push(`### #${r._n} ${r.title || '(no title)'}`, '', `${STATUS[r.status || 'open']} · ${TYPES[r.type] || r.type} · severity ${SEV[r.sev] || '–'} · ${ext(r.ext)} · reported ${day(r.created)}${r.updated && r.updated - r.created > 60000 ? ' · changed ' + day(r.updated) : ''}`, '');
      if (r.text) L.push(r.text, '');
      if (r.steps) L.push('**Steps to reproduce**', '', r.steps, '');
      if (r.ctx) L.push('<details><summary>Device and version</summary>', '', '```', r.ctx, '```', '</details>', '');
    });
    return L.join('\n');
  }
  async function exportNow() {
    if (!HUB.sync || !HUB.sync.isOn()) throw new Error('Turn on ☁ GitHub Sync to write the README');
    const md = markdown();
    await HUB.sync.writeBytes(FILE, new TextEncoder().encode(md), 'Cardex: issues README');
    HUB.store.set('issuesExport', { at: Date.now(), hash: hash(md.replace(/^_Written by.*$/m, '')) });
    return true;
  }
  async function maybeExport() {
    try {
      if (!HUB.sync || !HUB.sync.isOn() || !store.all().length) return false;
      const last = HUB.store.get('issuesExport', {}) || {};
      if (Date.now() - (last.at || 0) < DAY) return false;
      if (last.hash === hash(markdown().replace(/^_Written by.*$/m, ''))) { HUB.store.set('issuesExport', Object.assign({}, last, { at: Date.now() })); return false; }
      return await exportNow();
    } catch (e) { console.warn('issues README:', e.message); return false; }
  }
  /** a few facts that help to find a bug – no keys, no personal data */
  function context() {
    const R = (window.HUB_RELEASES || [])[0], ua = navigator.userAgent;
    const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'other';
    const br = /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'other';
    const errs = (HUB.store.get('errLog', []) || []).slice(-5).map(e => `${new Date(e.t).toISOString().slice(0, 16)} ${e.p}: ${e.m}${e.s ? ' @ ' + e.s : ''}`);
    return [`Cardex ${R ? R.v : '?'} · ${os} · ${br} · ${HUB.isApp() ? 'app' : 'browser'} · ${innerWidth}×${innerHeight}`].concat(errs.length ? ['Last errors:'].concat(errs) : []).join('\n');
  }
  HUB.issues = { store, TYPES, SEV, STATUS, markdown, exportNow, maybeExport, context, FILE };
})();
