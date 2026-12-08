/*
 * ============================================================================
 *  functions/api/visits.js – 🌍 visitor statistics (Cloudflare Pages Function, same address as the site)
 * ============================================================================
 *  Runs only when Cardex is hosted on Cloudflare Pages (GitHub Pages can't run code). Privacy first,
 *  like Plausible / Fathom – and the reason it needs no cookie banner:
 *    • NO IP address and NO cookie is stored. A visitor is recognised for ONE day only by
 *        vh = HMAC-SHA-256(today's random salt, IP | browser) → first 16 hex characters
 *      The salt is 32 random bytes made each day and DELETED the day after, so nobody – not even
 *      you – can link two days or work an IP address back out.
 *    • Kept per visitor per day: country, region, city (from Cloudflare's own lookup of the
 *      connection), app or browser, pages viewed. Rows older than 400 days are deleted.
 *    • Visitors who send “Do Not Track” or “Global Privacy Control” are not counted (the page doesn't
 *      even send the beacon).
 *
 *  POST /api/visits            { p: page }          → 204   (sent by assets/common.js, same origin only)
 *  GET  /api/visits?days=30    X-Stats-Key: <key>   → { days, countries, cities, pages, app, totals }
 *
 *  Cloudflare Pages → your project → Settings:
 *    Bindings  → D1 database, variable name  VISITS   (Workers & Pages → D1 → Create, free plan)
 *    Variables → secret   STATS_KEY (long random – ⚙️ Settings makes one; typed into ⚙️ Settings to read)
 *  Free plan (D1): 100 000 writes and 5 million reads a day – 2 writes per page view.
 * ============================================================================
 */
const te = new TextEncoder();
const BOT = /bot|crawl|spider|slurp|preview|monitor|uptime|curl|wget|python|headlesschrome|lighthouse|cardex-site-watch/i;
let ready = false;

async function hmac(secret, text) {
  const k = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, te.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) { const x = te.encode(String(a)), y = te.encode(String(b)); let d = x.length ^ y.length; for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0); return d === 0; }
const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const clip = (s, n) => String(s || '').replace(/[^\p{L}\p{N} .,'()/-]/gu, '').slice(0, n);

async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS visitors (day TEXT, vh TEXT, country TEXT, region TEXT, city TEXT, app INTEGER, views INTEGER, first INTEGER, PRIMARY KEY (day, vh))'),
    db.prepare('CREATE TABLE IF NOT EXISTS pages (day TEXT, page TEXT, views INTEGER, PRIMARY KEY (day, page))'),
    db.prepare('CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT)')
  ]);
  ready = true;
}

/** today's random salt (made on the first visit of the day); older salts are deleted at once */
let memo = { day: '', salt: '' };                                  // this server instance remembers today's salt
async function saltOf(db, day) {
  if (memo.day === day) return memo.salt;
  const fresh = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  await db.batch([db.prepare('INSERT OR IGNORE INTO salts (day, salt) VALUES (?1, ?2)').bind(day, fresh), db.prepare('DELETE FROM salts WHERE day < ?1').bind(day)]);
  const row = await db.prepare('SELECT salt FROM salts WHERE day = ?1').bind(day).first();
  memo = { day, salt: row ? row.salt : fresh };
  return memo.salt;
}

export async function onRequest({ request, env }) {
  const db = env.VISITS;
  if (!db) return json(501, { error: 'Visitor statistics are not set up (D1 binding VISITS)' });
  await setup(db);
  const url = new URL(request.url);

  if (request.method === 'POST') {
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin) return json(403, { error: 'Other sites may not count visits' });
    const ua = request.headers.get('User-Agent') || '';
    if (BOT.test(ua)) return new Response(null, { status: 204 });
    let body = {}; try { const t = await request.text(); body = t.length < 2000 ? JSON.parse(t || '{}') : {}; } catch { body = {}; }
    const page = /^[a-z0-9-]{1,40}$/.test(body.p || '') ? body.p : 'main';
    const day = new Date().toISOString().slice(0, 10), cf = request.cf || {};
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const vh = (await hmac(await saltOf(db, day), `${ip}|${ua}`)).slice(0, 16);   // today's salt → can't be linked across days
    await db.batch([
      db.prepare('INSERT INTO visitors (day, vh, country, region, city, app, views, first) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7) ON CONFLICT (day, vh) DO UPDATE SET views = views + 1')
        .bind(day, vh, clip(cf.country, 2), clip(cf.region, 60), clip(cf.city, 60), body.app ? 1 : 0, Date.now()),
      db.prepare('INSERT INTO pages (day, page, views) VALUES (?1, ?2, 1) ON CONFLICT (day, page) DO UPDATE SET views = views + 1').bind(day, page)
    ]);
    if (Math.random() < 0.01) {                                      // now and then: forget data older than 400 days
      const old = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
      await db.batch([db.prepare('DELETE FROM visitors WHERE day < ?1').bind(old), db.prepare('DELETE FROM pages WHERE day < ?1').bind(old)]);
    }
    return new Response(null, { status: 204 });
  }

  if (request.method === 'GET') {
    if (!env.STATS_KEY || String(env.STATS_KEY).length < 24 || !same(request.headers.get('X-Stats-Key') || '', env.STATS_KEY)) return json(403, { error: 'Wrong or missing stats key' });
    const n = Math.min(400, Math.max(1, Number(url.searchParams.get('days')) || 30));
    const from = new Date(Date.now() - (n - 1) * 86400000).toISOString().slice(0, 10);
    const q = (sql, ...a) => db.prepare(sql).bind(...a).all().then(r => r.results || []);
    const [days, countries, cities, pages, app, totals] = await Promise.all([
      q('SELECT day, COUNT(*) AS visitors, SUM(views) AS views FROM visitors WHERE day >= ?1 GROUP BY day ORDER BY day', from),
      q('SELECT country, COUNT(*) AS visitors FROM visitors WHERE day >= ?1 GROUP BY country ORDER BY visitors DESC LIMIT 30', from),
      q("SELECT city, region, country, COUNT(*) AS visitors FROM visitors WHERE day >= ?1 AND city != '' GROUP BY city, region, country ORDER BY visitors DESC LIMIT 30", from),
      q('SELECT page, SUM(views) AS views FROM pages WHERE day >= ?1 GROUP BY page ORDER BY views DESC LIMIT 30', from),
      q('SELECT app, COUNT(*) AS visitors FROM visitors WHERE day >= ?1 GROUP BY app', from),
      q('SELECT COUNT(*) AS visitors, SUM(views) AS views FROM visitors WHERE day >= ?1', from)
    ]);
    return json(200, { from, days, countries, cities, pages, app, totals: totals[0] || { visitors: 0, views: 0 }, today: new Date().toISOString().slice(0, 10) });
  }
  return json(405, { error: 'GET or POST' });
}
