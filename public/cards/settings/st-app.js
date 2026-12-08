/*
 * ============================================================================
 *  st-app.js – ⚙ Settings & site monitor
 * ============================================================================
 *  Cardex is a static site on GitHub Pages: there is no server of our own with logs. This card
 *  shows everything that CAN be measured, and says where each number comes from:
 *   📊 Overview    live check now: response time, HTTP status, the CDN node that answered
 *                  (x-served-by / x-cache headers), GitHub + Cloudflare status, the helpers' health
 *                  (Cloudflare data centre), last deploy
 *   📈 Traffic     your own use on this device (hub:perfLog) and – with an optional read-only token –
 *                  GitHub's repository traffic (views, clones, referrers). GitHub has no visitor
 *                  numbers for Pages sites; after 🌐 Go-live, Cloudflare shows real site traffic.
 *   ⏱ Uptime      every 15 minutes the Reminder helper opens the site and records status, time and
 *                  node (GET /uptime) → uptime %, downtime periods, response times, nodes seen
 *   ⚡ Performance page loads measured in this browser (common.js): TTFB, LCP, CLS, size
 *   🧾 Logs        script errors on this device, sync status per extension, the deploy log
 *   🐞 Issues      open GitHub issues, failed deploys, 🛡 Security check / 📦 Library results, errors
 *   💻 Commands    recommended terminal commands (copy) + your own (synced: settings/commands.json)
 *   ⚙ App         version, storage, 🔄 update now, links to Key vault, Privacy, Backup
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('settings');
  const R = HUB.root(), CFG = window.SITE_CONFIG || {}, REPO = CFG.repo || 'Kavun221/card-hub';
  const SITE = location.origin + location.pathname.replace(/cards\/settings\/.*$/, '');
  const cmdStore = HUB.records('settings', 'settings/commands.json');
  const root = $('#stx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const link = (href, t) => { const a = el('a', '', t); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const timed = (url, opt, ms = 10000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(url, Object.assign({ signal: c.signal, cache: 'no-store' }, opt)).finally(() => clearTimeout(t)); };
  const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 90 ? `${s} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 172800 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} days ago`; };
  const med = a => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  const p75 = a => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * 0.75))]; };
  const log = k => HUB.store.get(k, []) || [];
  const rm = () => { const h = HUB.store.get('rmHelper', {}) || {}; return h.url && h.key ? h : null; };
  const helperGet = async (path, ms) => { const h = rm(); if (!h) throw new Error('Reminder helper not set up'); const r = await timed(h.url.replace(/\/+$/, '') + path, { headers: { 'X-Helper-Key': h.key } }, ms); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j; };
  const TABS = [['overview', '📊 Overview'], ['traffic', '📈 Traffic'], ['uptime', '⏱ Uptime'], ['perf', '⚡ Performance'], ['logs', '🧾 Logs'], ['issues', '🐞 Issues'], ['cmds', '💻 Commands'], ['app', '⚙ App']];
  let tab = location.hash === '#report' ? 'issues' : HUB.store.get('stTab', 'overview'), cache = {};
  if (HUB.issues) HUB.issues.store.onChange(() => { if (tab === 'issues' && !document.activeElement.closest('.st-report')) draw(); });
  cmdStore.onChange(() => { if (tab === 'cmds') draw(); });

  /** a small bar chart (one hue, labelled, a tooltip per bar) */
  function bars(items, fmt, cls) {
    const max = Math.max(1, ...items.map(i => i.v)), box = el('div', 'st-bars ' + (cls || ''));
    items.forEach(i => { const c = el('div', 'st-bar'); c.title = `${i.l}: ${fmt ? fmt(i.v) : i.v}`; const f = el('span', 'st-fill' + (i.bad ? ' bad' : '')); f.style.height = Math.max(2, Math.round(i.v / max * 100)) + '%'; c.append(f, el('small', '', i.s || '')); box.append(c); });
    return box;
  }
  const tile = (big, label, cls) => { const d = el('div', 'st-tile ' + (cls || '')); d.append(el('b', '', big), el('span', '', label)); return d; };
  const panel = (title, note) => { const p = el('section', 'panel'); p.append(el('h3', '', title)); if (note) p.append(el('p', 'small muted', note)); root.append(p); return p; };

  function draw() {
    root.textContent = '';
    const nav = el('div', 'st-tabs'); nav.setAttribute('role', 'tablist');
    TABS.forEach(([id, t]) => { const b = el('button', 'st-tab' + (tab === id ? ' on' : ''), t); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tab === id)); b.onclick = () => { tab = id; HUB.store.set('stTab', id); draw(); }; nav.append(b); });
    root.append(nav);
    ({ overview, traffic, uptime, perf, logs, issues, cmds, app })[tab]();
  }

  /* ------------------------------ 📊 overview ------------------------------ */
  async function liveCheck() {
    const o = { at: Date.now() };
    const t0 = performance.now();
    try { const r = await timed(R + 'index.html?st=' + Date.now()); o.status = r.status; o.ms = Math.round(performance.now() - t0); o.node = r.headers.get('x-served-by') || r.headers.get('cf-ray') || ''; o.cache = r.headers.get('x-cache') || r.headers.get('cf-cache-status') || ''; o.server = r.headers.get('server') || ''; o.age = r.headers.get('age') || ''; }
    catch { o.status = 0; o.ms = Math.round(performance.now() - t0); }
    const status = async (name, url) => { try { const j = await (await timed(url, {}, 8000)).json(); const pages = (j.components || []).find(c => /pages/i.test(c.name)); return { name, ok: (j.status || {}).indicator === 'none', text: (j.status || {}).description || '?', pages: pages ? pages.status : '', incidents: (j.incidents || []).map(i => i.name) }; } catch { return { name, ok: null, text: 'could not be reached' }; } };
    o.platforms = await Promise.all([status('GitHub', 'https://www.githubstatus.com/api/v2/summary.json'), status('Cloudflare', 'https://www.cloudflarestatus.com/api/v2/summary.json')]);
    o.helpers = [];
    const h = rm();
    if (h) { const t1 = performance.now(); try { const j = await helperGet('/health', 8000); o.helpers.push({ name: '🔔 Reminder helper', ok: true, ms: Math.round(performance.now() - t1), colo: j.colo }); } catch (e) { o.helpers.push({ name: '🔔 Reminder helper', ok: false, text: e.message }); } }
    for (const [name, k] of [['💞 Couple helper', 'couple'], ['📚 Library helper', 'libHelper']]) {
      const v = HUB.store.get(k, null); if (!v || !v.url) continue;
      const t1 = performance.now(); try { await timed(v.url.replace(/\/+$/, '') + '/', { mode: 'no-cors' }, 8000); o.helpers.push({ name, ok: true, ms: Math.round(performance.now() - t1) }); } catch { o.helpers.push({ name, ok: false, text: 'no answer' }); }
    }
    try { const j = await (await timed(`https://api.github.com/repos/${REPO}/actions/runs?per_page=10`, { headers: { Accept: 'application/vnd.github+json' } })).json(); o.runs = (j.workflow_runs || []).map(r => ({ name: r.name, status: r.status, ok: r.conclusion, at: Date.parse(r.created_at), end: Date.parse(r.updated_at), url: r.html_url, sha: (r.head_sha || '').slice(0, 7), msg: ((r.head_commit || {}).message || '').split('\n')[0] })); } catch { o.runs = null; }
    cache.live = o; HUB.store.set('stLive', Object.assign({}, o, { runs: (o.runs || []).slice(0, 10) }));
    return o;
  }
  async function overview() {
    const head = panel('📊 How is Cardex doing right now?', 'Measured from this device, now. Tap ↻ to measure again.');
    const box = el('div'); head.append(btn('↻ Check now', 'primary', async () => { box.textContent = 'Checking…'; await liveCheck(); draw(); }), box);
    let o = cache.live || HUB.store.get('stLive', null);
    if (!o) { box.textContent = 'Checking…'; o = await liveCheck(); box.textContent = ''; }
    const node = String(o.node || '').split(',').pop().trim(), pop = (/-([A-Z]{3})$/.exec(node) || [])[1];
    const tiles = el('div', 'st-tiles');
    tiles.append(tile(o.status === 200 ? '✅ Up' : o.status ? '⚠ ' + o.status : '❌ Down', 'website', o.status === 200 ? 'ok' : 'bad'), tile(o.ms + ' ms', 'response time', o.ms > 1500 ? 'warn' : ''), tile(pop || '–', pop ? 'CDN node (airport code)' : 'CDN node'), tile(String(o.cache || '–').split(',').pop().trim(), 'CDN cache'));
    head.append(tiles, el('p', 'small muted', `Checked ${ago(o.at)} · ${o.server || 'server ?'}${node ? ' · node ' + node : ''}${o.age ? ' · cached copy ' + o.age + ' s old' : ''}`));
    const pl = panel('🌍 Platforms', 'Official status pages of the services Cardex runs on.');
    (o.platforms || []).forEach(p => pl.append(el('p', '', `${p.ok === null ? '⚪' : p.ok ? '🟢' : '🟠'} ${p.name}: ${p.text}${p.pages ? ' · Pages: ' + p.pages.replace(/_/g, ' ') : ''}${p.incidents && p.incidents.length ? ' · ' + p.incidents.join('; ') : ''}`)));
    const hp = panel('🧩 Helpers (Cloudflare Workers)', o.helpers.length ? 'Your own small servers. “Data centre” = the Cloudflare location that answered you.' : 'No helpers set up on this device.');
    o.helpers.forEach(x => hp.append(el('p', '', `${x.ok ? '🟢' : '🔴'} ${x.name}: ${x.ok ? x.ms + ' ms' + (x.colo ? ' · data centre ' + x.colo : '') : x.text}`)));
    const dp = panel('🚀 Last deploy');
    if (!o.runs) dp.append(el('p', 'small muted', 'GitHub could not be reached (60 requests an hour without a token).'));
    else if (o.runs[0]) { const r = o.runs[0]; const p = el('p'); p.append(`${r.status !== 'completed' ? '⏳ running' : r.ok === 'success' ? '✅' : '❌ ' + r.ok} ${ago(r.at)} · ${r.msg || r.sha} · `, link(r.url, 'open')); dp.append(p); }
  }

  /* ------------------------------ 📈 traffic ------------------------------ */
  async function traffic() {
    await visitors();
    const perf = log('perfLog'), days = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10); days.push({ l: d, s: d.slice(8), v: perf.filter(x => new Date(x.t).toISOString().slice(0, 10) === d).length }); }
    const me = panel('📱 Your use on this device (14 days)', 'Page loads recorded in this browser – nothing is sent anywhere.');
    me.append(bars(days, v => v + ' page loads'));
    const by = {}; perf.forEach(x => { by[x.p] = (by[x.p] || 0) + 1; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (top.length) { const ul = el('ol', 'small'); top.forEach(([p, n]) => { const c = HUB.card(p); ul.append(el('li', '', `${c ? c.icon + ' ' + c.name : p === 'main' ? '🏠 Main page' : p} – ${n}`)); }); me.append(el('p', 'small muted', 'Most opened'), ul); }
    const gh = panel('🐙 GitHub repository traffic (14 days)', 'Visits to the github.com page of the repository (not the website) – GitHub only shows this to people with push access, so it needs a read-only token.');
    const tok = HUB.store.get('ghTrafficToken', '');
    if (!tok) {
      const i = el('input'); i.type = 'password'; i.placeholder = 'Fine-grained token: only ' + REPO + ', Administration: Read-only'; i.className = 'st-in'; i.autocomplete = 'off';
      gh.append(el('p', 'small', 'Make a token at GitHub → Settings → Developer settings → Fine-grained tokens: Repository access = only ' + REPO + ', Permissions → Administration = Read-only, with an expiry date. It stays on this device (🔐 Key vault).'), i, btn('Save token', '', () => { if (!/^(github_pat_|ghp_)/.test(i.value.trim())) return HUB.toast('That does not look like a GitHub token'); HUB.store.set('ghTrafficToken', i.value.trim()); draw(); }));
    } else {
      const out = el('div', '', 'Loading…'); gh.append(out);
      try {
        const g = async p => { const r = await timed(`https://api.github.com/repos/${REPO}/traffic/${p}`, { headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(r.status === 403 ? 'the token has no “Administration: Read” on ' + REPO : 'HTTP ' + r.status); return r.json(); };
        const [v, c, ref, paths] = await Promise.all([g('views'), g('clones'), g('popular/referrers'), g('popular/paths')]);
        out.textContent = '';
        const t = el('div', 'st-tiles'); t.append(tile(String(v.count), 'views'), tile(String(v.uniques), 'unique visitors'), tile(String(c.count), 'clones'), tile(String(c.uniques), 'unique cloners')); out.append(t);
        out.append(bars((v.views || []).map(x => ({ l: x.timestamp.slice(0, 10), s: x.timestamp.slice(8, 10), v: x.count })), n => n + ' views'));
        if (ref.length) { const ul = el('ul', 'small'); ref.forEach(r => ul.append(el('li', '', `${r.referrer}: ${r.count} (${r.uniques} unique)`))); out.append(el('p', 'small muted', 'Where visitors came from'), ul); }
        if (paths.length) { const ul = el('ul', 'small'); paths.slice(0, 6).forEach(r => ul.append(el('li', '', `${r.path}: ${r.count}`))); out.append(el('p', 'small muted', 'Most viewed'), ul); }
      } catch (e) { out.textContent = '⚠ ' + e.message; }
      gh.append(btn('Forget the token', '', () => { try { localStorage.removeItem('hub:ghTrafficToken'); } catch { /* ignore */ } draw(); }));
    }

  }

  /** 🌍 people who opened the site – from functions/api/visits.js (Cloudflare Pages); never an IP address */
  async function visitors() {
    const p = panel('🌍 Website visitors', 'People who opened Cardex from anywhere, counted without cookies and without storing IP addresses: one anonymous count per person per day, with the place they visited from (country, region, city). Only you can read this – with the stats key.');
    if (/\.github\.io$/.test(location.hostname) || location.protocol !== 'https:') {
      p.append(el('p', '', 'Starts counting when Cardex runs on Cloudflare Pages (🌐 Go-live helper). GitHub Pages can’t run the small counter.'));
      const a = el('a', 'btn', '🌐 Go-live helper'); a.href = R + 'cards/golive/'; p.append(a); return;
    }
    const key = HUB.store.get('statsKey', '');
    if (!key) {
      const i = el('input'); i.type = 'password'; i.placeholder = 'Stats key (the STATS_KEY secret in Cloudflare Pages)'; i.className = 'st-in'; i.autocomplete = 'off';
      const mk = btn('🎲 Make a new key', '', async () => { const k = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join(''); i.type = 'text'; i.value = k; try { await navigator.clipboard.writeText(k); HUB.toast('Copied – paste it in Cloudflare Pages as the secret STATS_KEY'); } catch { /* shown */ } });
      p.append(i, el('div', 'st-row'), btn('Save key', 'primary', () => { if (i.value.trim().length < 24) return HUB.toast('The key is too short'); HUB.store.set('statsKey', i.value.trim()); draw(); }), mk);
      return;
    }
    let days = Number(HUB.store.get('stVisitDays', 30)) || 30;
    const sel = el('select'); [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']].forEach(([d, t]) => { const o = el('option', '', t); o.value = String(d); sel.append(o); }); sel.value = String(days);
    sel.onchange = () => { HUB.store.set('stVisitDays', Number(sel.value)); draw(); };
    p.append(sel);
    const out = el('div', '', 'Loading…'); p.append(out);
    let j;
    try { const r = await timed(R + 'api/visits?days=' + days, { headers: { 'X-Stats-Key': key } }); j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); }
    catch (e) { out.textContent = '⚠ ' + e.message; p.append(btn('Forget the key', '', () => { try { localStorage.removeItem('hub:statsKey'); } catch { /* ignore */ } draw(); })); return; }
    out.textContent = '';
    const today = (j.days.find(d => d.day === j.today) || { visitors: 0, views: 0 });
    const appN = (j.app.find(a => a.app === 1) || { visitors: 0 }).visitors;
    const t = el('div', 'st-tiles'); t.append(tile(String(today.visitors), 'visitors today'), tile(String(j.totals.visitors || 0), `visits in ${days} days (1 per person a day)`), tile(String(j.totals.views || 0), 'page views'), tile(j.totals.visitors ? Math.round(appN / j.totals.visitors * 100) + ' %' : '–', 'used the app'));
    out.append(t);
    const map = new Map(j.days.map(d => [d.day, d])), list = [];
    for (let i = Math.min(days, 60) - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10); list.push({ l: d, s: d.slice(8), v: (map.get(d) || {}).visitors || 0 }); }
    out.append(el('p', 'small muted', 'Visitors per day'), bars(list, v => v + ' visitors'));
    const flag = c => /^[A-Z]{2}$/.test(c || '') ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0))) : '🌐';
    let name = c => c; try { const dn = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' }); name = c => (c && dn.of(c)) || c || 'Unknown'; } catch { /* old browser */ }
    const cols = el('div', 'st-cols');
    const c1 = el('div'); c1.append(el('h4', '', '🌍 Countries')); j.countries.forEach(c => c1.append(el('p', 'small', `${flag(c.country)} ${name(c.country)} – ${c.visitors}`)));
    const c2 = el('div'); c2.append(el('h4', '', '📍 Places')); if (!j.cities.length) c2.append(el('p', 'small muted', '–')); j.cities.forEach(c => c2.append(el('p', 'small', `${flag(c.country)} ${c.city}${c.region && c.region !== c.city ? ', ' + c.region : ''} – ${c.visitors}`)));
    const c3 = el('div'); c3.append(el('h4', '', '📄 Pages')); j.pages.slice(0, 12).forEach(x => { const c = HUB.card(x.page); c3.append(el('p', 'small', `${c ? c.icon + ' ' + c.name : x.page === 'main' ? '🏠 Main page' : x.page} – ${x.views}`)); });
    cols.append(c1, c2, c3); out.append(cols);
    out.append(el('p', 'small muted', 'Places come from Cloudflare’s lookup of the connection and are approximate (often the internet provider’s city). Bots, Do Not Track and Global Privacy Control visitors are not counted. Kept 400 days.'));
  }

  /* ------------------------------ ⏱ uptime ------------------------------ */
  async function uptime() {
    const p = panel('⏱ Uptime – last 7 days', 'The Reminder helper opens the website every 15 minutes and writes down the answer (status, time, CDN node). Needs the 8.7 helper.');
    if (!rm()) { p.append(el('p', '', 'Set up 🔔 Reminders (its helper does the watching), then come back.')); return; }
    // 🔔 push when the site is down ~30 min (and when it is back) – needs the 8.8 helper and reminders on this device
    const al = el('label', 'st-alert'); const ac = el('input'); ac.type = 'checkbox'; ac.checked = HUB.store.get('siteAlerts', false) === true;
    const dev = HUB.store.get('rmDevice', null), on = !!(dev && dev.on);
    ac.onchange = async () => { HUB.store.set('siteAlerts', ac.checked); if (window.RM && on) { try { await RM.push(); HUB.toast(ac.checked ? '🔔 You will get a push if Cardex is down for 30 minutes' : 'Down alerts off on this device'); } catch (e) { HUB.toast(e.message); } } };
    al.append(ac, ' 🔔 Alert me on this device when the site is down for 30 minutes (and when it is back)');
    p.append(al); if (!on) { const a = el('a', '', 'turn on reminders on this device'); a.href = R + 'cards/reminders/'; const x = el('p', 'small muted'); x.append('Push messages need 🔔 Reminders – ', a, ' first.'); p.append(x); }
    const out = el('div', '', 'Loading…'); p.append(out);
    let j; try { j = await helperGet('/uptime?days=7'); } catch (e) { out.textContent = `⚠ ${e.message} – redeploy the Reminder helper with the 8.7 worker.js to start watching.`; return; }
    out.textContent = '';
    const all = j.days.flatMap(d => d.samples), up = all.filter(s => s.s >= 200 && s.s < 400), ms = up.map(s => s.ms);
    if (!all.length) { out.append(el('p', '', 'No samples yet – the first arrives within 15 minutes after the helper update.')); return; }
    const pct = Math.round(up.length / all.length * 10000) / 100;
    const t = el('div', 'st-tiles'); t.append(tile(pct + ' %', 'uptime', pct >= 99.5 ? 'ok' : pct >= 98 ? 'warn' : 'bad'), tile(med(ms) + ' ms', 'typical response'), tile(p75(ms) + ' ms', 'slow (75th %)'), tile(String(all.length), 'checks')); out.append(t);
    out.append(el('p', 'small muted', 'Uptime per day'), bars(j.days.map(d => { const u = d.samples.filter(s => s.s >= 200 && s.s < 400).length; const v = d.samples.length ? Math.round(u / d.samples.length * 1000) / 10 : 0; return { l: d.day, s: d.day.slice(8), v, bad: d.samples.length && v < 100 }; }), v => v + ' %'));
    out.append(el('p', 'small muted', 'Response time (each check, last 2 days)'), bars(all.slice(-192).map(s => ({ l: new Date(s.t).toLocaleString(), v: s.s >= 200 && s.s < 400 ? s.ms : 0, bad: !(s.s >= 200 && s.s < 400) })), v => v + ' ms', 'thin'));
    const down = []; let cur = null;
    all.forEach(s => { const bad = !(s.s >= 200 && s.s < 400); if (bad && !cur) cur = { from: s.t, to: s.t, codes: new Set([s.s]) }; else if (bad) { cur.to = s.t; cur.codes.add(s.s); } else if (cur) { down.push(cur); cur = null; } });
    if (cur) down.push(Object.assign(cur, { now: true }));
    const dp = el('div'); dp.append(el('h4', '', down.length ? `🔴 Downtime (${down.length})` : '🟢 No downtime in this period'));
    down.slice(-10).reverse().forEach(d => dp.append(el('p', 'small', `${new Date(d.from).toLocaleString()} → ${d.now ? 'still down' : new Date(d.to + 15 * 60000).toLocaleString()} · about ${Math.max(15, Math.round((d.to - d.from) / 60000) + 15)} min · ${[...d.codes].map(c => c || 'no answer').join(', ')}`)));
    out.append(dp);
    const nodes = {}; all.forEach(s => { if (s.n) nodes[s.n] = (nodes[s.n] || 0) + 1; });
    const nl = el('div'); nl.append(el('h4', '', '🖥 CDN nodes that answered'), el('p', 'small muted', 'GitHub Pages is served by Fastly: the node name ends with an airport code (OSL = Oslo, AMS = Amsterdam …).'));
    Object.entries(nodes).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([n, c]) => nl.append(el('p', 'small', `${n} – ${c} checks`)));
    out.append(nl);
  }

  /* ------------------------------ ⚡ performance ------------------------------ */
  function perf() {
    const L = log('perfLog').filter(x => Date.now() - x.t < 30 * 86400000);
    const p = panel('⚡ Speed in this browser (30 days)', `${L.length} page loads measured on this device. Good = Google's “Core Web Vitals” limits.`);
    if (!L.length) { p.append(el('p', 'muted', 'Open a few extensions, then come back.')); return; }
    const rate = (v, good, poor) => v <= good ? 'ok' : v <= poor ? 'warn' : 'bad';
    const lcp = L.map(x => x.lcp).filter(Boolean), ttfb = L.map(x => x.ttfb).filter(x => x >= 0), cls = L.map(x => x.cls || 0), load = L.map(x => x.load).filter(Boolean);
    const t = el('div', 'st-tiles');
    t.append(tile(p75(lcp) + ' ms', 'largest paint (LCP, 75 %) · good ≤ 2500', rate(p75(lcp), 2500, 4000)), tile(p75(ttfb) + ' ms', 'first byte (TTFB) · good ≤ 800', rate(p75(ttfb), 800, 1800)), tile(String(p75(cls)), 'layout shift (CLS) · good ≤ 0.1', rate(p75(cls), 0.1, 0.25)), tile(med(load) + ' ms', 'fully loaded (median)'));
    p.append(t);
    const by = {}; L.forEach(x => { (by[x.p] = by[x.p] || []).push(x); });
    const rows = Object.entries(by).map(([pg, a]) => ({ pg, n: a.length, lcp: p75(a.map(x => x.lcp).filter(Boolean)), kb: med(a.map(x => x.kb || 0)) })).sort((a, b) => b.lcp - a.lcp);
    const tb = el('table', 'st-table'); const h = el('tr'); ['Page', 'Loads', 'LCP (75 %)', 'Size'].forEach(x => h.append(el('th', '', x))); tb.append(h);
    rows.slice(0, 15).forEach(r => { const c = HUB.card(r.pg), tr = el('tr'); tr.append(el('td', '', c ? `${c.icon} ${c.name}` : r.pg === 'main' ? '🏠 Main page' : r.pg), el('td', '', String(r.n)), el('td', rate(r.lcp, 2500, 4000), r.lcp + ' ms'), el('td', '', r.kb + ' KB')); tb.append(tr); });
    const w = el('div', 'st-scroll'); w.append(tb); p.append(el('p', 'small muted', 'Slowest first'), w);
    p.append(el('p', 'small muted', 'Size = what was downloaded (0 KB = everything came from the offline cache).'));
    p.append(btn('Clear the measurements', '', () => { HUB.store.set('perfLog', []); draw(); }));
  }

  /* ------------------------------ 🧾 logs ------------------------------ */
  function logs() {
    const E = log('errLog').slice().reverse();
    const p = panel(`🧾 Script errors on this device (${E.length})`, 'Caught by every Cardex page. Keys are masked. A few after an update are normal (old cached files).');
    if (!E.length) p.append(el('p', '', '🟢 No errors recorded.'));
    E.slice(0, 40).forEach(e => { const c = HUB.card(e.p); const r = el('div', 'st-log'); r.append(el('span', 'small muted', `${new Date(e.t).toLocaleString()} · ${c ? c.icon + ' ' + c.name : e.p}`), el('code', '', e.m + (e.s ? '  @ ' + e.s : ''))); p.append(r); });
    if (E.length) p.append(btn('Clear the error log', '', () => { HUB.store.set('errLog', []); draw(); }));
    const S = HUB.store.get('syncStatus', {}) || {};
    const sp = panel('☁ Sync log', HUB.sync && HUB.sync.isOn() ? 'Last sync result per extension.' : 'GitHub Sync is off on this device.');
    Object.entries(S).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 30).forEach(([k, v]) => { const c = HUB.card(k); sp.append(el('p', 'small', `${v.state === 'error' ? '🔴' : v.state === 'syncing' ? '⏳' : '🟢'} ${c ? c.icon + ' ' + c.name : k} · ${v.state}${v.text ? ' – ' + v.text : ''} · ${v.at ? ago(v.at) : ''}`)); });
    const dp = panel('🚀 Deploy log', 'GitHub Actions runs of the site (public).');
    const runs = (cache.live || HUB.store.get('stLive', {}) || {}).runs;
    if (!runs) dp.append(el('p', 'small muted', 'Open 📊 Overview once to load it.'));
    else runs.forEach(r => { const x = el('p', 'small'); x.append(`${r.status !== 'completed' ? '⏳' : r.ok === 'success' ? '✅' : '❌'} ${new Date(r.at).toLocaleString()} · ${Math.max(0, Math.round((r.end - r.at) / 1000))} s · ${r.msg || r.sha} · `, link(r.url, 'log')); dp.append(x); });
    panel('📟 Helper logs', 'Cloudflare keeps the helpers’ logs: Workers & Pages → your worker → Logs (turn on “Workers Logs”), or live in a terminal: npx wrangler tail – see 💻 Commands.').append(link('https://dash.cloudflare.com/?to=/:account/workers-and-pages', '↗ Open the helpers in Cloudflare'));
  }

  /* ------------------------------ 🐞 issues ------------------------------ */
  async function issues() {
    if (HUB.issues) report();
    const p = panel('🐞 Things to look at');
    const list = el('ul'); p.append(list);
    const add = (lvl, t) => list.append(el('li', 'st-issue ' + lvl, t));
    const E = log('errLog').filter(e => Date.now() - e.t < 86400000);
    if (E.length) add('warn', `${E.length} script error(s) in the last 24 h on this device – see 🧾 Logs`);
    const sec = HUB.store.get('secLast', null);
    if (!sec) add('info', 'Run 🛡 Security check once'); else { const f = sec.findings.filter(x => x.level === 'fail'), w = sec.findings.filter(x => x.level === 'warn'); f.forEach(x => add('bad', '🛡 ' + x.title)); w.forEach(x => add('warn', '🛡 ' + x.title)); if (Date.now() - sec.at > 30 * 86400000) add('info', '🛡 Security check is more than 30 days old'); }
    const lib = HUB.store.get('libLast', null);
    if (lib) lib.libs.forEach(l => { if (l.vulns && l.vulns.length) add('bad', `📦 ${l.name} ${l.version}: ${l.vulns.length} known vulnerabilit${l.vulns.length > 1 ? 'ies' : 'y'}`); });
    const runs = (cache.live || HUB.store.get('stLive', {}) || {}).runs || [];
    runs.filter(r => r.status === 'completed' && r.ok && r.ok !== 'success').slice(0, 3).forEach(r => add('bad', `🚀 Deploy failed ${ago(r.at)}: ${r.msg || r.sha}`));
    const S = HUB.store.get('syncStatus', {}) || {}; Object.entries(S).filter(([, v]) => v.state === 'error').forEach(([k, v]) => add('warn', `☁ Sync error in ${(HUB.card(k) || {}).name || k}: ${v.text}`));
    const gi = panel('🐙 Open GitHub issues', REPO);
    try {
      const j = await (await timed(`https://api.github.com/repos/${REPO}/issues?state=open&per_page=20`, { headers: { Accept: 'application/vnd.github+json' } })).json();
      const only = (Array.isArray(j) ? j : []).filter(i => !i.pull_request);
      if (!only.length) gi.append(el('p', '', '🟢 No open issues.'));
      only.forEach(i => { const x = el('p', 'small'); x.append(`#${i.number} `, link(i.html_url, i.title), ` · ${ago(Date.parse(i.created_at))}`); gi.append(x); });
    } catch { gi.append(el('p', 'small muted', 'GitHub could not be reached.')); }
    gi.append(link(`https://github.com/${REPO}/issues/new`, '↗ New issue'));
    if (!list.children.length) add('ok', '🟢 Nothing needs attention right now');
  }

  /** 🐞 report a problem + my reports (synced; issues/README.md once a day – assets/issues.js) */
  function report() {
    const I = HUB.issues, f = panel('➕ Report an issue or a bug', HUB.sync && HUB.sync.isOn() ? 'Saved to your private data repo. A readable list is written to issues/README.md once a day (or now with 📤).' : 'Saved on this device. Turn on ☁ GitHub Sync to send it to your private data repo (issues/README.md).');
    f.classList.add('st-report');
    const sel = (opts, v) => { const x = el('select'); Object.entries(opts).forEach(([k, t]) => { const o = el('option', '', t); o.value = k; x.append(o); }); x.value = v; return x; };
    const type = sel(I.TYPES, 'bug'), sev = sel(I.SEV, 'medium');
    const ext = el('select'); [['app', 'Whole app'], ['main', '🏠 Main page']].concat((window.HUB_CARDS || []).filter(c => c.path).sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, `${c.icon} ${c.name}`])).forEach(([k, t]) => { const o = el('option', '', t); o.value = k; ext.append(o); });
    const title = el('input'); title.placeholder = 'Short title, e.g. “Quiz history doesn’t scroll on iPhone”'; title.className = 'st-in'; title.maxLength = 120;
    const text = el('textarea', 'st-in'); text.rows = 4; text.placeholder = 'What happened? What did you expect?'; text.maxLength = 3000;
    const steps = el('textarea', 'st-in'); steps.rows = 3; steps.placeholder = 'Steps to make it happen again (optional)'; steps.maxLength = 2000;
    const cx = el('input'); cx.type = 'checkbox'; cx.checked = true; const cl = el('label', 'small'); cl.append(cx, ' Add version, device type and the last errors (no keys or personal data)');
    const row = el('div', 'st-row st-rep-sel'); row.append(type, sev, ext);
    f.append(row, title, text, steps, cl, btn('Send report', 'primary', () => {
      if (!title.value.trim()) return HUB.toast('Give it a short title');
      if (/github_pat_|ghp_|AKIA|BEGIN .*PRIVATE KEY/.test(title.value + text.value + steps.value)) return HUB.toast('That looks like it contains a key – leave keys out');
      I.store.put({ id: HUB.newId(), type: type.value, sev: sev.value, ext: ext.value, title: title.value.trim(), text: text.value.trim(), steps: steps.value.trim(), ctx: cx.checked ? I.context() : '', status: 'open', created: Date.now() });
      HUB.toast('🐞 Thanks – report saved'); title.value = text.value = steps.value = ''; draw();
    }));
    if (location.hash === '#report') setTimeout(() => title.focus(), 50);
    const mine = I.store.all().slice().sort((a, b) => (b.created || 0) - (a.created || 0));
    const l = panel(`📋 My reports (${mine.filter(r => r.status === 'open' || r.status === 'doing').length} open of ${mine.length})`);
    mine.slice(0, 30).forEach(r => {
      const d = el('details', 'st-rep'); const sm = el('summary'); sm.textContent = `${I.STATUS[r.status || 'open'].split(' ')[0]} ${r.title}`; d.append(sm);
      const c = HUB.card(r.ext); d.append(el('p', 'small muted', `${I.TYPES[r.type]} · ${I.SEV[r.sev] || ''} · ${c ? c.icon + ' ' + c.name : r.ext === 'main' ? 'Main page' : 'Whole app'} · ${new Date(r.created).toLocaleString()}`));
      if (r.text) d.append(el('p', 'small', r.text)); if (r.steps) d.append(el('p', 'small', '↻ ' + r.steps));
      const st = sel(I.STATUS, r.status || 'open'); st.onchange = () => I.store.put(Object.assign({}, r, { status: st.value }));
      const rr = el('div', 'st-row'); rr.append(st, btn('Delete', 'danger', () => { if (confirm('Delete this report?')) I.store.remove(r.id); })); d.append(rr); l.append(d);
    });
    const ex = HUB.store.get('issuesExport', {}) || {};
    l.append(el('p', 'small muted', ex.at ? `issues/README.md last checked ${ago(ex.at)}` : 'issues/README.md not written yet'), btn('📤 Write README now', '', async () => { try { await I.exportNow(); HUB.toast('📤 issues/README.md written'); draw(); } catch (e) { HUB.toast(e.message); } }));
  }

  /* ------------------------------ 💻 commands ------------------------------ */
  function cmds() {
    const fill = t => t.replace(/\{SITE\}/g, SITE).replace(/\{REPO\}/g, REPO);
    const row = (title, cmd, note, del) => {
      const r = el('div', 'st-cmd'); r.append(el('b', '', title));
      const c = el('code', '', fill(cmd)); r.append(c);
      if (note) r.append(el('span', 'small muted', note));
      const rr = el('div', 'st-row'); rr.append(btn('📋 Copy', '', async () => { try { await navigator.clipboard.writeText(fill(cmd)); HUB.toast('Copied – paste it in a terminal'); } catch { HUB.toast('Select the text and copy it'); } }));
      if (del) rr.append(btn('Delete', 'danger', del)); r.append(rr); return r;
    };
    const p = panel('💻 Recommended commands', 'A web page can’t run commands – copy them into a terminal (PowerShell, Terminal, or the Cloudflare/GitHub web shells).');
    let grp = '';
    ST_COMMANDS.forEach(([g, t, c, n]) => { if (g !== grp) { grp = g; p.append(el('h4', '', g)); } p.append(row(t, c, n)); });
    const mine = cmdStore.all().filter(x => !x.deleted);
    const m = panel(`⭐ My commands (${mine.length})`, 'Synced to your private data repo – never put keys or passwords in a command.');
    mine.forEach(x => m.append(row(x.title, x.cmd, x.note, () => { if (confirm('Delete this command?')) cmdStore.remove(x.id); })));
    const t = el('input'); t.placeholder = 'Name, e.g. Check couple helper'; t.className = 'st-in';
    const c = el('input'); c.placeholder = 'Command'; c.className = 'st-in mono'; c.spellcheck = false;
    const n = el('input'); n.placeholder = 'Note (optional)'; n.className = 'st-in';
    m.append(t, c, n, btn('➕ Add command', 'primary', () => {
      if (!t.value.trim() || !c.value.trim()) return HUB.toast('Name and command please');
      if (/github_pat_|ghp_|AKIA|password=|token=|key=/i.test(c.value)) return HUB.toast('That looks like it contains a key – leave keys out of commands');
      cmdStore.put({ id: HUB.newId(), title: t.value.trim().slice(0, 80), cmd: c.value.trim().slice(0, 500), note: n.value.trim().slice(0, 200), added: Date.now() });
    }));
  }

  /**
   * 🧹 storage cleaner: what this device keeps, grouped, with safe clean-up buttons.
   *   Logs & measurements → cleared at once · offline cache → refilled on the next visit ·
   *   synced data → only “this device's copy”, and only while ☁ Sync is on (it comes back from GitHub) ·
   *   keys → managed in 🔐 Key vault (never here) · big databases (Library, Quiz Trainer) → inside the extension.
   */
  async function cleaner() {
    const p = panel('🧹 Storage on this device', 'What Cardex keeps in this browser, biggest first. Cleaning here never touches your GitHub data repo.');
    const size = k => { try { return (k.length + (localStorage.getItem(k) || '').length) * 2; } catch { return 0; } };
    const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
    let keys = []; try { keys = Object.keys(localStorage).filter(k => k.startsWith('hub:') || k.startsWith('qt:')); } catch { keys = []; }
    const LOGS = ['hub:perfLog', 'hub:errLog', 'hub:scamLog', 'hub:stLive', 'hub:secLast', 'hub:libLast', 'hub:goliveLast', 'hub:issuesExport', 'hub:rmLastPush'];
    const KEYS = new Set((HUB.vault ? HUB.vault.SEALABLE : []).concat(['hub:rmDevice', 'hub:vaultLock', 'hub:vaultSealed', 'hub:vaultSeen', 'hub:pcKey', 'hub:statsKey', 'hub:ghTrafficToken']));
    const rec = keys.filter(k => k.startsWith('hub:rec:'));
    const logs = keys.filter(k => LOGS.includes(k));
    const other = keys.filter(k => !rec.includes(k) && !logs.includes(k) && !KEYS.has(k));
    let est = null; try { est = navigator.storage && await navigator.storage.estimate(); } catch { est = null; }
    const local = keys.reduce((n, k) => n + size(k), 0);
    const t = el('div', 'st-tiles'); t.append(tile(kb(local), 'small storage (settings, data)'), tile(est ? kb(est.usage) : '–', 'everything incl. books & offline copy'), tile(est && est.quota ? Math.round(est.usage / est.quota * 100) + ' %' : '–', 'of what the browser allows'));
    p.append(t);
    const row = (label, bytes, note, action) => { const r = el('div', 'st-clean'); const tx = el('div'); tx.append(el('b', '', label), el('span', 'small muted', `${kb(bytes)}${note ? ' · ' + note : ''}`)); r.append(tx); if (action) r.append(action); p.append(r); };
    row('📈 Logs & measurements', logs.reduce((n, k) => n + size(k), 0), 'speed, errors, last check results', btn('Clear', '', () => { if (!confirm('Clear the speed log, error log, scam history and the last check results on this device?')) return; logs.forEach(k => localStorage.removeItem(k)); HUB.toast('🧹 Logs cleared'); draw(); }));
    let cacheN = 0; try { for (const c of await caches.keys()) { if (/^cardex-|^card-hub-/.test(c)) cacheN += (await (await caches.open(c)).keys()).length; } } catch { cacheN = 0; }
    row('📦 Offline copy of the app', 0, `${cacheN} files – refilled on the next visit`, btn('Clear', '', async () => { if (!confirm('Delete the offline copy? Cardex downloads it again next time you are online.')) return; try { for (const c of await caches.keys()) if (/^cardex-|^card-hub-/.test(c)) await caches.delete(c); } catch { /* ignore */ } HUB.toast('🧹 Offline copy cleared'); draw(); }));
    const syncOn = HUB.sync && HUB.sync.isOn();
    const recs = rec.map(k => [k, size(k)]).sort((a, b) => b[1] - a[1]);
    const d = el('details', 'st-clean-d'); d.append(el('summary', '', `☁ Synced data – ${recs.length} lists, ${kb(recs.reduce((n, x) => n + x[1], 0))}`));
    d.append(el('p', 'small muted', syncOn ? 'Clearing a list removes only this device’s copy – it comes back from your data repo at the next sync.' : 'GitHub Sync is off: these lists exist only on this device, so they can’t be cleared here (that would lose them).'));
    recs.slice(0, 40).forEach(([k, n]) => { const name = k.slice(8), r = el('div', 'st-clean'); r.append(el('span', 'small', `${name} – ${kb(n)}`)); if (syncOn) r.append(btn('Clear copy', '', () => { if (!confirm(`Clear this device’s copy of “${name}”? It is fetched again from GitHub.`)) return; localStorage.removeItem(k); HUB.toast('Cleared – it comes back at the next sync'); draw(); })); d.append(r); });
    p.append(d);
    row('⚙️ Settings and small data', other.reduce((n, k) => n + size(k), 0), `${other.length} entries – kept`);
    row('🔑 Access keys', [...KEYS].filter(k => keys.includes(k)).reduce((n, k) => n + size(k), 0), 'managed in 🔐 Key vault', (() => { const a = el('a', 'btn', '🔐 Key vault'); a.href = R + 'cards/vault/'; return a; })());
    let dbs = []; try { dbs = indexedDB.databases ? await indexedDB.databases() : []; } catch { dbs = []; }
    if (dbs.length) row('📚 Big databases', 0, dbs.map(x => x.name).join(', ') + ' – clean up inside Library / Quiz Trainer');
  }

  /* ------------------------------ ⚙ app ------------------------------ */
  async function app() {
    const R0 = (window.HUB_RELEASES || [])[0];
    const p = panel('⚙ App');
    let swv = '–'; try { swv = (await caches.keys()).filter(k => /^cardex-|^card-hub-/.test(k)).join(', ') || '–'; } catch { /* no caches */ }
    let est = null; try { est = navigator.storage && await navigator.storage.estimate(); } catch { est = null; }
    const t = el('div', 'st-tiles'); t.append(tile('v' + (R0 ? R0.v : '?'), 'Cardex version'), tile(String((window.HUB_CARDS || []).length), 'extensions'), tile(est ? Math.round(est.usage / 1048576) + ' MB' : '–', 'used on this device'), tile(HUB.isApp() ? 'App' : 'Browser', 'running as'));
    p.append(t, el('p', 'small muted', 'Offline cache: ' + swv));
    p.append(btn('🔄 Update now', 'primary', async () => {
      try { const reg = await navigator.serviceWorker.getRegistration(R || './'); if (reg) await reg.update(); const keys = await caches.keys(); await Promise.all(keys.filter(k => /^cardex-|^card-hub-/.test(k)).map(k => caches.delete(k))); } catch { /* ignore */ }
      HUB.toast('Getting the newest version…'); setTimeout(() => location.reload(), 600);
    }), el('p', 'small muted', 'Fetches the newest files – use it if something still looks old after an update (like a card that should be open). Your data is not touched.'));
    // 🧭 tour again
    const tp = panel('🧭 Tour'); tp.append(el('p', 'small muted', 'A 4-step walk through the main page: search, views, Store and the round buttons.'));
    const ta = el('a', 'btn', '🧭 Show the tour again'); ta.href = R + 'index.html?tour=1#cards'; ta.onclick = () => { try { localStorage.removeItem('hub:tourDone'); } catch { /* ignore */ } }; tp.append(ta);
    await cleaner();
    const l = panel('🔗 Related');
    [['vault', 'Keys on this device'], ['security', 'Security problems and go-live checklist'], ['privacy', 'What is stored and how to delete it'], ['backup', 'Download or restore your data'], ['sync', 'GitHub Sync'], ['golive', 'Own domain'], ['install', 'Install as an app'], ['releases', 'What is new']].forEach(([id, t2]) => { const c = HUB.card(id); if (!c) return; const a = el('a', 'st-link'); a.href = R + c.path; a.append(el('span', '', c.icon), el('b', '', c.name), el('small', 'muted', t2)); l.append(a); });
  }
  draw();
})();
