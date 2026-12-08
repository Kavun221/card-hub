/*
 * ============================================================================
 *  lb-app.js – 📦 Library updates
 * ============================================================================
 *  For every library in lb-data.js, three checks:
 *   1. 🔏 Untouched copy – downloads Cardex's own copy (same site) and compares its SHA-256 with the
 *      official npm file's fingerprint. A mismatch means the file was changed.
 *   2. 🐞 Known vulnerabilities – asks OSV.dev (Google's open vulnerability database, also used by
 *      GitHub/npm audit) about this exact version:  POST https://api.osv.dev/v1/querybatch
 *      and for each hit GET /v1/vulns/<id> for the summary, severity and the fixed version.
 *   3. ⬆ Newest version – GET https://registry.npmjs.org/<package>/latest
 *  Only library names and versions are sent – no personal data. The result is kept on this device
 *  (hub:libLast) and 🛡 Security check includes it in its findings and PDF.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('libraries');
  const root = $('#lbx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  let res = HUB.store.get('libLast', null), busy = false;
  const hex = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
  const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((y[i] || 0) > (x[i] || 0)) return true; if ((y[i] || 0) < (x[i] || 0)) return false; } return false; };
  const timed = (url, opt) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); return fetch(url, Object.assign({ signal: c.signal }, opt)).finally(() => clearTimeout(t)); };

  async function run() {
    if (busy) return; busy = true; draw();
    const out = [];
    let osv = null;
    try {
      const r = await timed('https://api.osv.dev/v1/querybatch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ queries: LIBS.map(l => ({ package: { name: l.npm, ecosystem: 'npm' }, version: l.version })) }) });
      if (r.ok) osv = (await r.json()).results || [];
    } catch { osv = null; }
    for (const [i, l] of LIBS.entries()) {
      const row = { name: l.name, npm: l.npm, version: l.version, used: l.used, files: [], vulns: null, latest: null };
      for (const [f, want] of l.files) {
        try { const r = await fetch(HUB.root() + f, { cache: 'no-store' }); row.files.push({ f, ok: r.ok && (await hex(await r.arrayBuffer())) === want }); }
        catch { row.files.push({ f, ok: false }); }
      }
      if (osv) {
        row.vulns = [];
        for (const v of (osv[i] && osv[i].vulns) || []) {
          let d = { id: v.id, summary: '', severity: '', fixed: '' };
          try {
            const j = await (await timed('https://api.osv.dev/v1/vulns/' + encodeURIComponent(v.id))).json();
            const ev = ((j.affected || [])[0] || {}).ranges || [];
            d = { id: v.id, summary: j.summary || (j.details || '').slice(0, 160), severity: ((j.database_specific || {}).severity || '').toLowerCase(), fixed: ev.flatMap(r => r.events || []).map(e => e.fixed).filter(Boolean).pop() || '' };
          } catch { /* keep the id */ }
          row.vulns.push(d);
        }
      }
      try { const r = await timed(`https://registry.npmjs.org/${encodeURIComponent(l.npm)}/latest`); if (r.ok) row.latest = (await r.json()).version || null; } catch { row.latest = null; }
      out.push(row);
    }
    res = { at: Date.now(), libs: out }; HUB.store.set('libLast', res);
    busy = false; draw();
  }

  function draw() {
    root.textContent = '';
    const hero = el('section', 'lb-hero');
    hero.append(el('h2', '', '📦 Library updates'), el('p', 'muted', 'Cardex uses a few open-source libraries (for zip files, PDFs and Markdown). This checks that our copies are untouched, whether the versions have known security holes, and whether there is a newer version.'));
    hero.append(btn(busy ? 'Checking…' : res ? '↻ Check again' : '▶ Check the libraries', 'primary', run));
    root.append(hero);
    if (!res) return;
    root.append(el('p', 'small muted', `Checked ${new Date(res.at).toLocaleString()}`));
    res.libs.forEach(l => {
      const bad = l.files.some(f => !f.ok), vul = l.vulns && l.vulns.length, upd = l.latest && newer(l.version, l.latest);
      const card = el('section', 'panel lb-lib ' + (bad || vul ? 'fail' : upd ? 'warn' : 'ok'));
      card.append(el('h3', '', `${bad || vul ? '❌' : upd ? '⬆' : '✅'} ${l.name} ${l.version}`), el('p', 'small muted', 'Used by ' + l.used));
      const ul = el('ul', 'small');
      ul.append(el('li', '', bad ? `🔏 ${l.files.filter(f => !f.ok).length} file(s) differ from the official package: ${l.files.filter(f => !f.ok).map(f => f.f).join(', ')} – replace them with the npm files.` : `🔏 Untouched copy of the official package (${l.files.length} file${l.files.length > 1 ? 's' : ''})`));
      if (l.vulns === null) ul.append(el('li', '', '🐞 Could not reach OSV.dev – try again later'));
      else if (!vul) ul.append(el('li', '', '🐞 No known vulnerabilities for this version'));
      else l.vulns.forEach(v => { const li = el('li', 'lb-vuln'); const a = el('a', '', v.id); a.href = 'https://osv.dev/vulnerability/' + encodeURIComponent(v.id); a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append('🐞 ', a, ` ${v.severity ? '(' + v.severity + ') ' : ''}${v.summary}${v.fixed ? ' – fixed in ' + v.fixed : ''}`); ul.append(li); });
      ul.append(el('li', '', l.latest === null ? '⬆ Could not reach npm for the newest version' : upd ? `⬆ Newer version ${l.latest} is available – read its changelog, then update the files and lb-data.js` : '⬆ This is the newest version'));
      card.append(ul); root.append(card);
    });
    root.append(el('p', 'small muted', 'Sources: OSV.dev (open vulnerability database) and the npm registry. 🛡 Security check includes this result in its report.'));
  }
  draw();
})();
