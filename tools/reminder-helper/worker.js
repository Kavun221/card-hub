/*
 * ============================================================================
 *  Cardex – Reminder helper (a Cloudflare Worker, free plan)
 * ============================================================================
 *  Why: a web page can only show notifications while it is open. To get a reminder
 *  on your iPhone when Cardex is CLOSED, a server must send a "Web Push" message at
 *  the right time. This small worker is that server.
 *
 *  How it works
 *    1. The Reminders card asks the browser/iPhone for a push subscription (an address
 *       at Apple/Google/Mozilla that can wake up Cardex) and sends it, with your
 *       reminder list, to   POST /save   (header X-Helper-Key: <your key>).
 *    2. Cloudflare runs this worker every 5 minutes (a "Cron Trigger"). It checks every
 *       reminder in the device's own time zone and sends a push when one is due.
 *    3. Your phone shows the notification – even if Cardex is closed.
 *
 *  Routes (all need the right X-Helper-Key, and come only from ALLOWED_ORIGINS)
 *    GET  /key              → { publicKey }   the public VAPID key (for the subscription)
 *    POST /save             { id, sub, tz, name, reminders, flashDueAt }  add / update this device
 *    POST /delete           { id }            remove this device
 *    POST /test             { id }            send a test notification now
 *    POST /tts              { text, voice, rate }  → audio/mpeg   Azure neural voice for the Voice pack
 *    GET  /health                             → { ok, colo, time }   which Cloudflare data centre answered
 *    GET  /uptime?days=7                      → the site's uptime samples (📡 Site monitor, 8.7)
 *  Site watch (8.7): every 15 minutes the cron also opens the Cardex site once and keeps
 *    (8.8) after 2 failed checks in a row (≈ 30 min) every device that asked for it (⚙️ Settings → Uptime)
 *    gets one push “Cardex is down”, and one “back up” when it answers again (KV key up:alert).
 *    { time, HTTP status, milliseconds, CDN node } – one KV write per sample (96 a day), kept 40 days.
 *    SITE_URL (optional variable) = the address to watch; default: the GitHub Pages site.
 *                           (only if the secrets AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are set)
 *
 *  A reminder: { id, title, body, kind: 'daily'|'weekly'|'once'|'flash', time: 'HH:MM',
 *                days: [0-6] (weekly; 0 = Sunday), date: 'YYYY-MM-DD' (once), url }
 *    'flash' = daily, but only sent when flashcards are due (flashDueAt, sent by the card)
 *
 *  Settings in Cloudflare (Workers › your worker › Settings › Variables) – SECRETS, never in git:
 *    HELPER_KEY          a long random key (the card shows you one) – also typed into the card
 *    VAPID_PUBLIC_KEY    from the card's "Make keys" button
 *    VAPID_PRIVATE_KEY   from the card's "Make keys" button (keep it secret)
 *    VAPID_SUBJECT       optional, "mailto:you@example.com" (push services may contact you)
 *    ALLOWED_ORIGINS     optional, comma list (default: your GitHub Pages site and PC server)
 *    AZURE_SPEECH_KEY    optional, for /tts: Key 1 of your Azure Speech resource
 *    AZURE_SPEECH_REGION optional, for /tts: its region, e.g. westeurope
 *  Binding: a KV namespace named REMINDERS.   Trigger: a Cron Trigger every 5 minutes (exact line: private docs)
 *  Setup steps: private docs, card-hub-data/docs/reminder-helper.md
 *
 *  Safety
 *    - Without the key nothing works (403). The key is compared in constant time.
 *    - Stored per device: the push subscription, time zone and reminder texts. Nothing else.
 *    - Max devices: MAX_DEVICES (default 10, set the variable higher when you share the helper),
 *      150 reminders each, short texts, request bodies ≤ 128 KB. Push messages are ENCRYPTED for the
 *      device (RFC 8291) – Apple/Google can't read them.
 *    - A subscription the push service says is gone (404/410) is deleted automatically.
 *
 *  Many users at the same time (a shared helper)
 *    - every device is its own KV key 'dev:<id>' – two people saving at the same moment never
 *      overwrite each other (the old single 'devices' key is split up automatically once)
 *    - /save writes to KV only when something really changed (KV's free plan allows 1000 writes a day)
 *    - a simple per-IP limit (120 requests a minute, 30 for /tts) answers 429 with Retry-After;
 *      the app's sync backs off and tries again
 *    - the cron job reads devices page by page (KV list cursor) and only writes the ones it changed
 * ============================================================================
 */
const DEFAULT_ORIGINS = 'https://kavun221.github.io,http://127.0.0.1:8080,http://localhost:8080';
const MAX_REMINDERS = 150, WINDOW_MIN = 60, MAX_BODY = 128 * 1024;
const maxDevices = env => Math.min(1000, Math.max(1, Number(env.MAX_DEVICES) || 10));

/* per-IP rate limit – kept in this worker instance's memory (best effort, no KV writes) */
const hits = new Map();
function limited(ip, route) {
  const now = Date.now(), key = ip + '|' + (route === 'tts' ? 'tts' : 'all'), max = route === 'tts' ? 30 : 120;
  const h = hits.get(key) || { n: 0, t: now };
  if (now - h.t > 60000) { h.n = 0; h.t = now; }
  h.n++; hits.set(key, h);
  if (hits.size > 5000) hits.clear();                     // never grow without end
  return h.n > max ? Math.ceil((h.t + 60000 - now) / 1000) : 0;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'X-Helper-Key, Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
    const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, cors) });
    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (!ok) return json(403, { error: 'This site may not use the helper (ALLOWED_ORIGINS)' });
    if (!env.HELPER_KEY || String(env.HELPER_KEY).length < 24) return json(500, { error: 'Helper not set up: add the secret HELPER_KEY' });
    if (!sameText(request.headers.get('X-Helper-Key') || '', String(env.HELPER_KEY))) return json(403, { error: 'Wrong key' });
    const route = new URL(request.url).pathname.replace(/\/+$/, '').split('/').pop();
    const wait = limited(request.headers.get('CF-Connecting-IP') || 'x', route);
    if (wait) return new Response(JSON.stringify({ error: 'Too many requests – try again soon' }), { status: 429, headers: Object.assign({ 'Content-Type': 'application/json', 'Retry-After': String(wait) }, cors) });
    if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) return json(413, { error: 'Request too large' });
    if (route === 'tts') return tts(request, env, cors, json);
    if (request.method === 'GET' && route === 'health') return json(200, { ok: true, colo: (request.cf && request.cf.colo) || '', country: (request.cf && request.cf.country) || '', time: Date.now() });
    if (!env.REMINDERS) return json(500, { error: 'Helper not set up: bind a KV namespace called REMINDERS' });
    if (request.method === 'GET' && route === 'uptime') {
      const n = Math.min(30, Math.max(1, Number(new URL(request.url).searchParams.get('days')) || 7)), days = [];
      for (let i = n - 1; i >= 0; i--) { const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10); let samples = []; try { samples = JSON.parse(await env.REMINDERS.get('up:' + day) || '[]'); } catch { samples = []; } days.push({ day, samples }); }
      return json(200, { site: siteUrl(env), every: 15, days });
    }
    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return json(500, { error: 'Helper not set up: add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY' });

    const path = new URL(request.url).pathname.replace(/\/+$/, '');
    if (request.method === 'GET' && path.endsWith('/key')) return json(200, { publicKey: env.VAPID_PUBLIC_KEY });
    if (request.method !== 'POST') return json(405, { error: 'POST only' });
    let body;
    try { const text = await request.text(); if (text.length > MAX_BODY) return json(413, { error: 'Request too large' }); body = JSON.parse(text); } catch { return json(400, { error: 'Bad JSON' }); }
    const id = String(body.id || '');
    if (!/^[a-z0-9]{8,40}$/.test(id)) return json(400, { error: 'Bad device id' });
    await migrate(env);

    if (path.endsWith('/save')) {
      const sub = body.sub || {};
      if (!/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return json(400, { error: 'Bad subscription' });
      const old = await getDevice(env, id);
      if (!old && (await deviceIds(env)).length >= maxDevices(env)) return json(400, { error: 'Too many devices on this helper (MAX_DEVICES)' });
      const lastKeys = {}; ((old || {}).reminders || []).forEach(r => { if (r.lastKey) lastKeys[r.id] = r.lastKey; });
      const dev = {
        sub: { endpoint: String(sub.endpoint).slice(0, 1000), keys: { p256dh: String(sub.keys.p256dh).slice(0, 200), auth: String(sub.keys.auth).slice(0, 100) } },
        tz: validTz(body.tz) ? body.tz : 'UTC',
        name: String(body.name || '').slice(0, 40),
        flashDueAt: Number(body.flashDueAt) || 0,
        siteAlerts: body.siteAlerts === true,                        // 📡 push me when the site is down (8.8)
        reminders: (Array.isArray(body.reminders) ? body.reminders : []).slice(0, MAX_REMINDERS).map(r => cleanReminder(r, lastKeys)).filter(Boolean),
        saved: Date.now()
      };
      const same = old && JSON.stringify(Object.assign({}, old, { saved: 0 })) === JSON.stringify(Object.assign({}, dev, { saved: 0 }));
      if (!same) await env.REMINDERS.put('dev:' + id, JSON.stringify(dev));   // KV write only when something changed
      return json(200, { ok: true, reminders: dev.reminders.length, unchanged: !!same });
    }
    if (path.endsWith('/delete')) {
      await env.REMINDERS.delete('dev:' + id);
      return json(200, { ok: true });
    }
    if (path.endsWith('/test')) {
      const d = await getDevice(env, id);
      if (!d) return json(404, { error: 'This device is not saved yet' });
      const res = await sendPush(env, d.sub, { title: '🔔 Cardex', body: 'Reminders work! You will get them even when Cardex is closed.', url: './cards/reminders/', tag: 'test' });
      return json(res.ok ? 200 : 502, { ok: res.ok, status: res.status });
    }
    return json(404, { error: 'Unknown route' });
  },

  /** Cron Trigger: every 5 minutes – send what is due */
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDue(env, Date.now()));
    const t = event.scheduledTime || Date.now();
    if (env.REMINDERS && new Date(t).getUTCMinutes() % 15 < 5) ctx.waitUntil(watchSite(env, t));   // 📡 once per quarter hour
  }
};

/* ------------------------- 📡 site watch (uptime) ------------------------- */
const DEFAULT_SITE = 'https://kavun221.github.io/card-hub/';
function siteUrl(env) { const u = String(env.SITE_URL || DEFAULT_SITE); return /^https:\/\//.test(u) ? u : DEFAULT_SITE; }
/** open the site once: status, time and which CDN node answered; append to today's KV key */
async function watchSite(env, t) {
  const t0 = Date.now(); let s = 0, node = '', cache = '';
  try {
    const c = new AbortController(), timer = setTimeout(() => c.abort(), 10000);
    const r = await fetch(siteUrl(env) + (siteUrl(env).includes('?') ? '&' : '?') + 'watch=' + t, { signal: c.signal, headers: { 'User-Agent': 'cardex-site-watch' }, cf: { cacheTtl: 0 } });
    clearTimeout(timer); s = r.status;
    node = String(r.headers.get('x-served-by') || r.headers.get('cf-ray') || '').split(',').pop().trim().slice(0, 40);
    cache = String(r.headers.get('x-cache') || r.headers.get('cf-cache-status') || '').split(',').pop().trim().slice(0, 12);
    await r.arrayBuffer();
  } catch { s = 0; }
  const day = new Date(t).toISOString().slice(0, 10), key = 'up:' + day;
  let list = []; try { list = JSON.parse(await env.REMINDERS.get(key) || '[]'); } catch { list = []; }
  if (list.some(x => Math.abs(x.t - t) < 600000)) return;            // already sampled this quarter
  list.push({ t, s, ms: Date.now() - t0, n: node, c: cache });
  await env.REMINDERS.put(key, JSON.stringify(list.slice(-110)), { expirationTtl: 40 * 86400 });
  await siteAlert(env, list, t);
}

/** 📡 down for 2 checks in a row → one push; up again after an alert → one “back up” push */
async function siteAlert(env, today, t) {
  const ok = x => x.s >= 200 && x.s < 400;
  let recent = today.slice(-2);
  if (recent.length < 2) { try { const y = JSON.parse(await env.REMINDERS.get('up:' + new Date(t - 86400000).toISOString().slice(0, 10)) || '[]'); recent = y.slice(-1).concat(today).slice(-2); } catch { /* first day */ } }
  const alerted = await env.REMINDERS.get('up:alert');
  const down = recent.length === 2 && recent.every(x => !ok(x)), up = recent.length && ok(recent[recent.length - 1]);
  if (!(down && !alerted) && !(up && alerted)) return;
  const msg = down
    ? { title: '🔴 Cardex is down', body: `The site has not answered for about 30 minutes (${recent.map(x => x.s || 'no answer').join(', ')}). ⚙️ Settings → Uptime has the details.`, url: './cards/settings/', tag: 'site-down' }
    : { title: '🟢 Cardex is back up', body: `The site answers again after about ${Math.max(30, Math.round((t - Number(alerted)) / 60000) + 30)} minutes.`, url: './cards/settings/', tag: 'site-down' };
  if (down) await env.REMINDERS.put('up:alert', String(t)); else await env.REMINDERS.delete('up:alert');
  for (const id of await deviceIds(env)) { const d = await getDevice(env, id); if (d && d.siteAlerts && d.sub) { try { await sendPush(env, d.sub, msg); } catch { /* one device failing must not stop the others */ } } }
}

/* ------------------------- storage: one KV key per device ------------------------- */
async function getDevice(env, id) { try { return JSON.parse(await env.REMINDERS.get('dev:' + id) || 'null'); } catch { return null; } }
async function deviceIds(env) {
  const ids = []; let cursor;
  do { const page = await env.REMINDERS.list({ prefix: 'dev:', cursor }); page.keys.forEach(k => ids.push(k.name.slice(4))); cursor = page.list_complete ? null : page.cursor; } while (cursor);
  return ids;
}
/** older versions kept every device in one 'devices' key – split it into 'dev:<id>' keys once */
async function migrate(env) {
  let old; try { old = JSON.parse(await env.REMINDERS.get('devices') || 'null'); } catch { old = null; }
  if (!old) return;
  for (const [id, d] of Object.entries(old)) if (/^[a-z0-9]{8,40}$/.test(id)) await env.REMINDERS.put('dev:' + id, JSON.stringify(d));
  await env.REMINDERS.delete('devices');
}
const validTz = tz => { try { new Intl.DateTimeFormat('en', { timeZone: String(tz) }); return /^[A-Za-z_\/+-]{1,40}$/.test(tz); } catch { return false; } };

function cleanReminder(r, lastKeys) {
  if (!r || !/^[a-z0-9-]{1,40}$/i.test(String(r.id || ''))) return null;
  const kind = ['daily', 'weekly', 'once', 'flash'].includes(r.kind) ? r.kind : 'daily';
  const time = /^\d{2}:\d{2}$/.test(r.time || '') ? r.time : '18:00';
  return {
    id: String(r.id), kind, time,
    title: String(r.title || 'Cardex').slice(0, 80), body: String(r.body || '').slice(0, 200),
    days: Array.isArray(r.days) ? r.days.map(Number).filter(n => n >= 0 && n <= 6).slice(0, 7) : [],
    date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : '',
    url: /^\.\/[a-z0-9\/_-]*$/i.test(r.url || '') ? r.url : './',
    lastKey: lastKeys[r.id] || ''
  };
}

/** the local date, weekday and minutes of the day in a time zone */
function localNow(now, tz) {
  const p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
    .formatToParts(new Date(now)).forEach(x => { p[x.type] = x.value; });
  return { day: `${p.year}-${p.month}-${p.day}`, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
}

/** is reminder r due now? (its time passed less than an hour ago today, and not sent today yet) */
function isDue(r, L, flashDueAt, now) {
  const [h, m] = r.time.split(':').map(Number), at = h * 60 + m;
  if (L.min < at || L.min - at >= WINDOW_MIN || r.lastKey === L.day) return false;
  if (r.kind === 'weekly') return r.days.includes(L.wd);
  if (r.kind === 'once') return r.date === L.day;
  if (r.kind === 'flash') return flashDueAt > 0 && flashDueAt <= now;
  return true;
}

async function runDue(env, now) {
  await migrate(env);
  for (const id of await deviceIds(env)) {
    const d = await getDevice(env, id); if (!d) continue;
    const L = localNow(now, d.tz || 'UTC');
    let changed = false, gone = false;
    for (const r of d.reminders || []) {
      if (!isDue(r, L, d.flashDueAt, now)) continue;
      let res; try { res = await sendPush(env, d.sub, { title: r.title, body: r.body, url: r.url, tag: 'rm-' + r.id }); } catch { continue; }   // one bad push never stops the others
      r.lastKey = L.day; changed = true;
      if (res.status === 404 || res.status === 410) { gone = true; break; }   // the subscription is gone
    }
    if (gone) { await env.REMINDERS.delete('dev:' + id); continue; }
    // one-time reminders that have passed are removed
    const before = (d.reminders || []).length; d.reminders = (d.reminders || []).filter(r => !(r.kind === 'once' && r.date < L.day)); if (d.reminders.length !== before) changed = true;
    if (changed) await env.REMINDERS.put('dev:' + id, JSON.stringify(d));
  }
}

/* ============================== Web Push ============================== */
/*  1. VAPID (RFC 8292): a signed token (JWT, ES256) proves the push comes from the owner
 *     of the public key the subscription was made with.
 *  2. Encryption (RFC 8291, "aes128gcm"): the message is encrypted with a key that only the
 *     subscribed device can work out (ECDH with its p256dh key + its auth secret).
 */
const te = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const concat = (...arrs) => { const n = arrs.reduce((a, x) => a + x.length, 0), out = new Uint8Array(n); let o = 0; arrs.forEach(x => { out.set(x, o); o += x.length; }); return out; };
const hmac = async (key, data) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), data));

async function vapidJwt(env, audience) {
  const pub = unb64u(env.VAPID_PUBLIC_KEY);                          // 65 bytes: 0x04 | x | y
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: String(env.VAPID_PRIVATE_KEY), ext: true };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(te.encode(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:card-hub@example.invalid' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head + '.' + claims));   // raw r|s, as JWS wants
  return head + '.' + claims + '.' + b64u(sig);
}

async function encrypt(sub, payload) {
  const uaPublic = unb64u(sub.keys.p256dh), authSecret = unb64u(sub.keys.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const prkKey = await hmac(authSecret, shared);
  const ikm = await hmac(prkKey, concat(te.encode('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const plain = concat(te.encode(payload), new Uint8Array([2]));    // 0x02 = last (and only) record
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plain));
  const rs = new Uint8Array([0, 0, 16, 0]);                          // record size 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

async function sendPush(env, sub, message) {
  try {
    const endpoint = new URL(sub.endpoint);
    const jwt = await vapidJwt(env, endpoint.origin);
    const body = await encrypt(sub, JSON.stringify(message));
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' },
      body
    });
    return { ok: res.ok, status: res.status };
  } catch (e) { return { ok: false, status: 0, error: String(e) }; }
}

/** Voice pack: turn text into speech with an Azure neural voice. The Azure key never leaves Cloudflare. */
async function tts(request, env, cors, json) {
  if (request.method !== 'POST') return json(405, { error: 'POST only' });
  if (!env.AZURE_SPEECH_KEY || !/^[a-z0-9]{2,30}$/.test(String(env.AZURE_SPEECH_REGION || ''))) return json(500, { error: 'Add the secrets AZURE_SPEECH_KEY and AZURE_SPEECH_REGION' });
  let b; try { b = await request.json(); } catch { return json(400, { error: 'Bad JSON' }); }
  const text = String(b.text || '').slice(0, 1000), voice = String(b.voice || ''), rate = Math.min(1.6, Math.max(0.5, Number(b.rate) || 1));
  if (!text.trim()) return json(400, { error: 'No text' });
  if (!/^[a-z]{2,3}-[A-Z]{2}-[A-Za-z]+Neural$/.test(voice)) return json(400, { error: 'Bad voice' });
  const esc = t => t.replace(/[<>&'"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[ch]));
  const pct = Math.round((rate - 1) * 100), loc = voice.split('-').slice(0, 2).join('-');
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${loc}"><voice name="${voice}"><prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${esc(text)}</prosody></voice></speak>`;
  const r = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': String(env.AZURE_SPEECH_KEY), 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'card-hub-helper' }, body: ssml });
  if (!r.ok) return json(r.status === 401 || r.status === 403 ? 502 : r.status, { error: 'Azure answered ' + r.status });
  return new Response(r.body, { status: 200, headers: Object.assign({ 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }, cors) });
}

function sameText(a, b) {
  const x = te.encode(a), y = te.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

// for the tests (not used by Cloudflare)
export const _test = { encrypt, vapidJwt, isDue, localNow, cleanReminder, runDue, sendPush };
