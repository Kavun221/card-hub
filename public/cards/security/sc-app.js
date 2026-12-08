/*
 * ============================================================================
 *  sc-app.js – 🛡 Security check (security maintenance & go-live readiness)
 * ============================================================================
 *  ▶ Run the check – sc-checks.js reads every published page and script of THIS version of
 *    Cardex and this device's storage, then lists findings by area with ✅ pass · ℹ️ info ·
 *    ⚠️ warning · ❌ problem, and how to fix each one.
 *  📋 Go-live checklist – what regulations and stores expect before Cardex goes live on a domain
 *    or as an app (GDPR, cookies, Apple App Store, Google Play, security headers, WCAG). You tick
 *    the items; they are synced (security/checklist.json).
 *  📄 Download PDF – the whole report (version, date, score, findings, checklist, services that
 *    receive data) as a PDF, made in the browser with pdf-lib (the Converter's copy, checked with SRI).
 *  Last result saved on this device (hub:secLast) so you can compare versions.
 *  This is guidance, not legal advice.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('security');
  const store = HUB.records('security', 'security/checklist.json');
  const root = $('#scx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const ICON = { pass: '✅', info: 'ℹ️', warn: '⚠️', fail: '❌' };
  let res = HUB.store.get('secLast', null), running = false, quiet = false;
  store.onChange(() => { if (!quiet) draw(); });
  const ticked = () => (store.get('list') || {}).done || {};
  const score = r => { const c = { pass: 0, info: 0, warn: 0, fail: 0 }; r.findings.forEach(f => c[f.level]++); return c; };

  function draw() {
    root.textContent = '';
    const hero = el('section', 'sc-hero');
    hero.append(el('h2', '', '🛡 Security & go-live check'), el('p', 'muted', 'Checks this version of Cardex for security problems and shows what is needed before it goes live on a domain or as an app.'));
    const row = el('div', 'row');
    row.append(btn(running ? 'Checking…' : res ? '↻ Run the check again' : '▶ Run the check', 'primary', run));
    if (res) row.append(btn('📄 Download PDF report', '', pdf));
    hero.append(row); root.append(hero);
    const prog = el('p', 'muted small'); prog.id = 'scProg'; root.append(prog);
    if (res) {
      const c = score(res);
      const sum = el('div', 'sc-sum');
      [['fail', 'problems'], ['warn', 'warnings'], ['info', 'notes'], ['pass', 'passed']].forEach(([k, t]) => { const d = el('div', 'sc-tile ' + k); d.append(el('b', '', String(c[k])), el('span', '', `${ICON[k]} ${t}`)); sum.append(d); });
      root.append(sum, el('p', 'small muted', `Cardex ${res.version} · checked ${new Date(res.at).toLocaleString()} · ${res.pages} pages, ${res.files} files`));
      const areas = [...new Set(res.findings.map(f => f.area))];
      areas.forEach(a => {
        const sec = el('section', 'panel'); sec.append(el('h3', '', a));
        res.findings.filter(f => f.area === a).sort((x, y) => 'failwarninfopass'.indexOf(x.level) - 'failwarninfopass'.indexOf(y.level)).forEach(f => {
          const d = el('details', 'sc-f ' + f.level); if (f.level === 'fail' || f.level === 'warn') d.open = false;
          const s = el('summary'); s.textContent = `${ICON[f.level]} ${f.title}`; d.append(s);
          if (f.detail) d.append(el('p', 'small', f.detail));
          if (f.fix) d.append(el('p', 'small sc-fix', '🔧 ' + f.fix));
          sec.append(d);
        });
        root.append(sec);
      });
    }
    // checklist
    const cl = el('section', 'panel'); const done = ticked();
    cl.append(el('h3', '', `📋 Go-live checklist (${Object.values(done).filter(Boolean).length}/${SC.CHECKLIST.length})`), el('p', 'small muted', 'What regulations and app stores expect. Tick what you have done – synced to your other devices.'));
    SC.CHECKLIST.forEach(([area, text], i) => {
      const l = el('label', 'sc-item'); const c = el('input'); c.type = 'checkbox'; c.checked = !!done[i];
      c.onchange = () => { const d = Object.assign({}, ticked(), { [i]: c.checked }); quiet = true; store.put({ id: 'list', done: d }); quiet = false; draw(); };
      l.append(c, el('span', 'sc-area', area), el('span', '', text)); cl.append(l);
    });
    root.append(cl, el('p', 'small muted', 'This check gives guidance – it is not legal advice. Laws and store rules change; check the official pages before you publish.'));
  }

  async function run() {
    if (running) return; running = true; draw();
    try { res = await SC.run(t => { const p = $('#scProg'); if (p) p.textContent = t; }); HUB.store.set('secLast', res); if (HUB.activity) HUB.activity.add('security'); }
    catch (e) { HUB.toast('The check failed: ' + e.message); }
    running = false; draw();
  }

  /** the report as a PDF (pdf-lib, standard Helvetica – emoji are turned into words) */
  async function pdf() {
    if (!window.PDFLib) { HUB.toast('The PDF library could not load'); return; }
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const clean = s => String(s).replace(/[✅]/g, '[OK]').replace(/[❌]/g, '[X]').replace(/[⚠️]/g, '[!]').replace(/[ℹ]/g, '[i]').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
    let page = doc.addPage([595, 842]), y = 800;
    const W = 515, X = 40;
    const wrap = (t, f, size) => { const words = clean(t).split(/\s+/), lines = []; let line = ''; words.forEach(w => { const test = line ? line + ' ' + w : w; if (f.widthOfTextAtSize(test, size) > W) { if (line) lines.push(line); line = w; } else line = test; }); if (line) lines.push(line); return lines; };
    const text = (t, { size = 10, f = font, color = rgb(0.1, 0.1, 0.15), gap = 4, indent = 0 } = {}) => {
      wrap(t, f, size).forEach(l => { if (y < 50) { page = doc.addPage([595, 842]); y = 800; } page.drawText(l, { x: X + indent, y, size, font: f, color }); y -= size + gap; });
    };
    const LV = { fail: ['PROBLEM', rgb(0.75, 0.1, 0.1)], warn: ['WARNING', rgb(0.8, 0.45, 0)], info: ['NOTE', rgb(0.2, 0.35, 0.7)], pass: ['PASS', rgb(0.1, 0.5, 0.2)] };
    text('Cardex - Security & go-live report', { size: 20, f: bold, gap: 8 });
    text(`Version ${res.version} - checked ${new Date(res.at).toLocaleString()} - ${res.pages} pages, ${res.files} files - owner Kavun221`, { size: 9, color: rgb(0.4, 0.4, 0.45), gap: 10 });
    const c = score(res);
    text(`Summary: ${c.fail} problems, ${c.warn} warnings, ${c.info} notes, ${c.pass} passed.`, { size: 12, f: bold, gap: 12 });
    [...new Set(res.findings.map(f => f.area))].forEach(a => {
      y -= 4; text(a, { size: 14, f: bold, gap: 6 });
      res.findings.filter(f => f.area === a).forEach(f => {
        const [lab, col] = LV[f.level];
        text(`${lab}  ${f.title}`, { size: 10.5, f: bold, color: col, gap: 3 });
        if (f.detail) text(f.detail, { size: 9, indent: 12, gap: 3 });
        if (f.fix) text('Fix: ' + f.fix, { size: 9, indent: 12, color: rgb(0.25, 0.25, 0.3), gap: 3 });
        y -= 4;
      });
    });
    y -= 6; text('Go-live checklist', { size: 14, f: bold, gap: 6 });
    const done = ticked();
    SC.CHECKLIST.forEach(([area, t], i) => text(`[${done[i] ? 'x' : ' '}] ${area}: ${t}`, { size: 9.5, gap: 3 }));
    y -= 6; text('Services that receive data (for the privacy policy)', { size: 14, f: bold, gap: 6 });
    res.processors.forEach(([n, what, where]) => text(`${n} - ${what} (${where})`, { size: 9.5, gap: 3 }));
    y -= 8; text('This report is guidance, not legal advice. Laws (GDPR, ekomloven) and app store rules change - check the official pages before publishing.', { size: 8.5, color: rgb(0.4, 0.4, 0.45) });
    const bytes = await doc.save();
    const a = el('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); a.download = `cardex-security-${res.version}-${new Date(res.at).toISOString().slice(0, 10)}.pdf`;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    HUB.toast('📄 Report downloaded');
  }
  draw();
})();
