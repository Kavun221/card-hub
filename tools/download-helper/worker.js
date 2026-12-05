/*
 * ============================================================================
 *  Card Hub – Library download helper (a Cloudflare Worker, free plan)
 * ============================================================================
 *  Why: book sites like Project Gutenberg and Internet Archive don't let web pages
 *  download from them (no CORS). On your PC the local server fetches the file for
 *  the Library (/api/fetch). On GitHub Pages and the iPhone app there is no PC
 *  server – this tiny helper on Cloudflare does the same job online.
 *
 *  How it works
 *    The Library calls   https://<your-helper>.workers.dev/?url=<book address>
 *    with the header     X-Helper-Key: <your key>
 *    The helper fetches the address and sends the file back with the CORS header,
 *    so the browser lets the Library read it.
 *
 *  Safety (so nobody else can use your helper)
 *    - HELPER_KEY: a long random key, saved as a SECRET in Cloudflare (never in this
 *      file, never in git). Requests without the right key get 403.
 *    - ALLOWED_ORIGINS: only pages from these sites may use it in a browser
 *      (default: your GitHub Pages site and your PC server).
 *    - Only GET, only http(s), max 5 redirects, max 300 MB, no cookies passed on.
 *    - Optional ALLOWED_HOSTS: limit which book sites it may fetch from
 *      (comma list, e.g. "gutenberg.org,archive.org,gutendex.com"). Empty = any.
 *
 *  Setup steps: private docs, card-hub-data/docs/download-helper.md
 * ============================================================================
 */
const MAX_BYTES = 300 * 1024 * 1024;
const DEFAULT_ORIGINS = 'https://kavun221.github.io,http://127.0.0.1:8080,http://localhost:8080';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const originOk = allowed.includes(origin);
    const cors = originOk ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'X-Helper-Key, X-Upstream-Authorization',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin'
    } : { Vary: 'Origin' };
    const reply = (status, text) => new Response(text, { status, headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, cors) });

    // the browser asks first whether it may send our custom headers ("preflight")
    if (request.method === 'OPTIONS') return new Response(null, { status: originOk ? 204 : 403, headers: cors });
    if (request.method !== 'GET') return reply(405, 'Only GET');
    if (!originOk) return reply(403, 'This site may not use the helper (ALLOWED_ORIGINS)');
    if (!env.HELPER_KEY || String(env.HELPER_KEY).length < 24) return reply(500, 'Helper not set up: add the secret HELPER_KEY in Cloudflare');
    if (!sameText(request.headers.get('X-Helper-Key') || '', String(env.HELPER_KEY))) return reply(403, 'Wrong key');

    const u = new URL(request.url);
    if (u.searchParams.has('ping')) return reply(200, 'ok');           // used by the Library's "Test" button

    let target;
    try { target = new URL(u.searchParams.get('url') || ''); } catch { return reply(400, 'Bad url'); }
    if (!/^https?:$/.test(target.protocol)) return reply(400, 'Only http(s)');
    if (!hostAllowed(target.hostname, env.ALLOWED_HOSTS)) return reply(403, 'This book site is not in ALLOWED_HOSTS');

    const auth = request.headers.get('X-Upstream-Authorization');     // login for an OPDS catalog (only sent to that site)
    let url = target, res;
    for (let hop = 0; hop <= 5; hop++) {
      const headers = { 'User-Agent': 'CardHub-Library/1.0 (personal reader)', Accept: '*/*' };
      if (auth && url.host === target.host && url.protocol === 'https:') headers.Authorization = auth;
      res = await fetch(url.href, { headers, redirect: 'manual' });
      const loc = res.headers.get('Location');
      if ([301, 302, 303, 307, 308].includes(res.status) && loc) {
        let next; try { next = new URL(loc, url); } catch { return reply(502, 'Bad redirect'); }
        if (!/^https?:$/.test(next.protocol) || !hostAllowed(next.hostname, env.ALLOWED_HOSTS)) return reply(502, 'Redirect not allowed');
        url = next; continue;
      }
      break;
    }
    if ([301, 302, 303, 307, 308].includes(res.status)) return reply(502, 'Too many redirects');
    const len = Number(res.headers.get('Content-Length') || 0);
    if (len > MAX_BYTES) return reply(413, 'File too large');

    // pass the file on – only the content type and length, no cookies or other headers
    const out = Object.assign({ 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Cache-Control': 'no-store' }, cors);
    if (len) out['Content-Length'] = String(len);
    return new Response(res.body, { status: res.status, headers: out });
  }
};

/** Compare two texts in constant time (the key can't be guessed by measuring answer times). */
function sameText(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

/** ALLOWED_HOSTS "gutenberg.org,archive.org" also allows www.gutenberg.org, ia800.us.archive.org … */
function hostAllowed(host, list) {
  const items = String(list || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!items.length) return true;
  host = host.toLowerCase();
  return items.some(h => host === h || host.endsWith('.' + h));
}
