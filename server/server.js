/*
 * ============================================================================
 *  Card Hub – small web server
 * ============================================================================
 *  What it does
 *    1. Serves the website files in ../public (HTML, CSS, JS, images).
 *    2. Keeps the visitor counter in ../data/visits.json, through a tiny API:
 *         GET  /api/visits   -> { "count": 12 }      (read the number)
 *         POST /api/visits   -> { "count": 13 }      (add one visit, return new number)
 *
 *  Why there are no npm packages
 *    Only Node's built-in modules are used (http, fs, path). Nothing to install,
 *    and no third-party code that could be compromised.
 *
 *    4. Fetches book files for the Library card from sites that don't allow web pages to
 *       download from them (GET /api/fetch?url=…) – see handleFetch() below.
 *    3. Protects "private" cards with a password (see auth.js). The password is
 *       created on your PC with `node server/set-password.js` and only its hash is
 *       kept in ../data/auth.json – never in the code, never on GitHub.
 *
 *  Settings (environment variables – nothing secret is written in this file)
 *    PORT  port number, default 8080
 *    HOST  network address, default 127.0.0.1 = only THIS computer can open the site.
 *          Set HOST=0.0.0.0 only if other devices on your network should reach it.
 *
 *  Start:  node server/server.js      (or double-click start-windows.bat)
 * ============================================================================
 */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const auth = require('./auth');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = path.resolve(__dirname, '..', 'public');   // only files inside this folder are served
const DATA_DIR = path.resolve(__dirname, '..', 'data');  // runtime data, never committed to git (.gitignore)
const VISITS_FILE = path.join(DATA_DIR, 'visits.json');

// File types the server is willing to send. Anything else gets 404.
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

// Security headers sent with every response.
//   Content-Security-Policy: scripts may only come from this site (no inline scripts, no other domains)
//   X-Content-Type-Options: the browser must trust our Content-Type instead of guessing
//   X-Frame-Options / frame-ancestors: other sites may not embed this site in a frame
//   Referrer-Policy: don't leak the page address to other sites
const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://api.github.com",      // GitHub Sync talks to the GitHub API
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'"
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin'
};

// The Library card searches book sites and shows their cover pictures, so its pages may
// connect to / show images from https sites. Scripts are still only allowed from this site.
const LIBRARY_CSP = SECURITY_HEADERS['Content-Security-Policy']
  .replace("img-src 'self' data: blob:", "img-src 'self' data: blob: https:")
  .replace("connect-src 'self' https://api.github.com", "connect-src 'self' https:")
  .replace("default-src 'self'", "default-src 'self'; frame-src 'self' blob:; worker-src 'self' blob:");

/** Send a response with the security headers added. */
function send(res, status, body, type, extra = {}) {
  res.writeHead(status, Object.assign({ 'Content-Type': type || 'text/plain; charset=utf-8' }, SECURITY_HEADERS, extra));
  res.end(body);
}

/* ----------------------------- visitor counter ----------------------------- */

/** Read the current count from data/visits.json (0 if the file doesn't exist yet). */
function readVisits() {
  try {
    const n = JSON.parse(fs.readFileSync(VISITS_FILE, 'utf8')).count;
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Save the count. Written to a temp file first, then renamed, so a crash can't leave a half-written file. */
function writeVisits(n) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = VISITS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ count: n, updated: new Date().toISOString() }));
  fs.renameSync(tmp, VISITS_FILE);
}

// Simple flood protection: each IP address may add at most 20 visits per minute.
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();            // keep memory bounded
  return list.length > 20;
}

function handleVisits(req, res) {
  const json = obj => send(res, 200, JSON.stringify(obj), MIME['.json'], { 'Cache-Control': 'no-store' });
  if (req.method === 'GET') return json({ count: readVisits() });
  if (req.method === 'POST') {
    // The page sends a custom header. Browsers refuse to send custom headers from OTHER
    // websites without asking us first (CORS), and we never say yes – so only our own pages can count.
    if (req.headers['x-requested-with'] !== 'card-hub') return send(res, 403, 'Forbidden');
    if (tooMany(req.socket.remoteAddress || '?')) return send(res, 429, 'Too many requests');
    req.resume();                                  // ignore any request body
    const n = readVisits() + 1;
    writeVisits(n);
    return json({ count: n });
  }
  return send(res, 405, 'Method not allowed', undefined, { Allow: 'GET, POST' });
}

/* -------------------------- Library: fetch helper --------------------------- */
// Some book sites don't let web pages download from them (no CORS). The Library card then
// asks this server, which fetches the file and passes it on. Safety:
//   - only GET, only http(s), at most 5 redirects, 300 MB, 90 seconds
//   - the page must send the header X-Requested-With: card-hub. Other websites can't send
//     that header to us (the browser would ask permission first, and we never give it),
//     so only Card Hub's own pages can use this helper
//   - only from this PC (127.0.0.1); no cookies are sent and the reply never sets cookies
const FETCH_MAX = 300 * 1024 * 1024;
function handleFetch(req, res, u) {
  if (req.method !== 'GET') return send(res, 405, 'Method not allowed');
  if (req.headers['x-requested-with'] !== 'card-hub') return send(res, 403, 'Forbidden');
  // only for the browser on THIS PC – even if the server is later opened to the network,
  // nobody else can use it as a free download relay
  const ip = String(req.socket.remoteAddress || '');
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) return send(res, 403, 'Only from this PC');
  let target;
  try { target = new URL(u.searchParams.get('url') || ''); } catch { return send(res, 400, 'Bad url'); }
  if (!/^https?:$/.test(target.protocol)) return send(res, 400, 'Only http(s)');
  const auth = req.headers['x-upstream-authorization'];
  const go = (url, left) => {
    const lib = url.protocol === 'https:' ? https : http;
    const up = lib.get(url, { headers: Object.assign({ 'User-Agent': 'CardHub-Library/1.0', Accept: '*/*' }, auth && url.host === target.host ? { Authorization: auth } : {}), timeout: 90000 }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && left > 0) {
        r.resume();
        let next; try { next = new URL(r.headers.location, url); } catch { return send(res, 502, 'Bad redirect'); }
        if (!/^https?:$/.test(next.protocol)) return send(res, 502, 'Bad redirect');
        return go(next, left - 1);
      }
      const len = Number(r.headers['content-length'] || 0);
      if (len > FETCH_MAX) { r.resume(); return send(res, 413, 'File too large'); }
      res.writeHead(r.statusCode, Object.assign({}, SECURITY_HEADERS, { 'Content-Type': r.headers['content-type'] || 'application/octet-stream', 'Cache-Control': 'no-store' }));
      let size = 0;
      r.on('data', c => { size += c.length; if (size > FETCH_MAX) { up.destroy(); res.destroy(); } });
      r.pipe(res);
    });
    up.on('timeout', () => up.destroy(new Error('timeout')));
    up.on('error', () => { if (!res.headersSent) send(res, 502, 'Could not reach the source'); else res.destroy(); });
  };
  go(target, 5);
}

/* ------------------------------ static files ------------------------------- */

function serveFile(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    return send(res, 400, 'Bad request');
  }
  // Block hidden files/folders such as .git or .env
  if (rel.split('/').some(part => part.startsWith('.'))) return send(res, 404, 'Not found');

  let file = path.resolve(ROOT, '.' + rel);
  // Path-traversal protection: the final path must still be inside ROOT ("../../" tricks are refused)
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 404, 'Not found');

  // Private cards: checked on the REAL file path, in lower case (Windows ignores letter case,
  // so /CARDS/Converter/ must not slip past the check).
  const real = ('/' + path.relative(ROOT, file).split(path.sep).join('/')).toLowerCase();
  if (auth.isProtected(real + (real.endsWith('/') ? '' : '/')) && !auth.isLoggedIn(req)) {
    return send(res, 302, '', undefined, { Location: '/auth/login?next=' + encodeURIComponent(rel), 'Cache-Control': 'no-store' });
  }

  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) { file = path.join(file, 'index.html'); }
    const type = MIME[path.extname(file).toLowerCase()];
    if (!type) return send(res, 404, 'Not found');
    fs.readFile(file, (err2, data) => {
      if (err2) return send(res, 404, 'Not found');
      const extra = { 'Cache-Control': auth.isProtected(real + '/') ? 'no-store' : 'no-cache' };
      if ((real + '/').startsWith('/cards/library/')) extra['Content-Security-Policy'] = LIBRARY_CSP;
      send(res, 200, req.method === 'HEAD' ? undefined : data, type, extra);
    });
  });
}

/* --------------------------------- server ---------------------------------- */

const server = http.createServer((req, res) => {
  // On HTTPS: tell browsers to always use HTTPS for this site from now on (HSTS)
  if (auth.isHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  let u;
  try { u = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'Bad request'); }
  if (u.pathname.startsWith('/auth/')) {
    return auth.handleAuth(req, res, send, u.pathname, u.searchParams).catch(() => send(res, 500, 'Error'));
  }
  if (req.url === '/api/visits' || req.url.startsWith('/api/visits?')) return handleVisits(req, res);
  if (u.pathname === '/api/fetch') return handleFetch(req, res, u);
  if (req.url.startsWith('/api/')) return send(res, 404, 'Not found');
  return serveFile(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`Card Hub is running:  http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
  console.log(auth.loadAuth() ? 'Private cards: password is set.' : 'Private cards: NO password yet – run  node server/set-password.js');
  console.log('Press Ctrl+C to stop.');
});
