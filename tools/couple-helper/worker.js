/*
 * ============================================================================
 *  Cardex – Couple helper (a Cloudflare Worker + one Durable Object, free plan)
 * ============================================================================
 *  Why: the Couple extensions (💞 Couple space, 🫙 Memory jar, 💌 Date night, 🎲 Couple games,
 *  ⚡ Live duel) let the owner play with a partner who has NO GitHub account. The partner joins
 *  with a one-time code. Everything is kept in this helper and backed up to the OWNER's private
 *  GitHub data repo. The GitHub token lives only here, as a secret – it never reaches a browser.
 *
 *  How it works
 *    • One Durable Object "CoupleSpace" (one instance, name 'space') holds the shared space:
 *      memories, date-night challenges, turn-based games, the live duel and the scores.
 *      A Durable Object is a tiny server with its own storage that handles one request at a
 *      time, so two people acting at the same moment can never overwrite each other.
 *    • Live updates: each open page keeps a WebSocket to the object (Hibernation API, so an idle
 *      connection costs nothing). After every change each player gets THEIR OWN view
 *      (secrets such as Battleship ships or the quiz answers are removed – view()).
 *    • Backup: 20 s after a change an alarm writes couple/space.json (+ new photos as
 *      couple/photos/<id>.jpg) to the GitHub repo. An empty object restores itself from there.
 *
 *  Who is who
 *    owner  – sends the secret OWNER_KEY (typed once into 💞 Couple space on the owner's devices)
 *    guest  – the partner: POST /couple/join with a code → gets a device token (32 random bytes).
 *             Only the SHA-256 of tokens and codes is stored.
 *
 *  Routes (all only from ALLOWED_ORIGINS; all except /join need  Authorization: Bearer <key or token>)
 *    POST /couple/invite            owner → { code, expires }   one-time code, 24 h, 6 letters
 *    POST /couple/join   { code, name }  → { token, name }       max 5 tries per IP per 10 min
 *    POST /couple/revoke  {purge}   owner → removes the partner's devices and open codes (purge: also their data)
 *    POST /couple/forget            partner → 🚪 leave: deletes everything the partner added + their devices
 *    GET  /couple/state             → { me, state }              my view of the space
 *    POST /couple/act    { type, … } → { ok, state }             a change (see ACTIONS)
 *    GET  /couple/photo?id=…        → image/jpeg                 a memory / date-night photo
 *    POST /couple/ticket            → { ticket }                 one-time, 60 s – for the WebSocket
 *    GET  /couple/ws?ticket=…       WebSocket: server sends {t:'state'}; client sends actions / {t:'tick'}
 *
 *  Settings (Cloudflare › Workers › couple helper › Settings) – SECRETS, never in git:
 *    OWNER_KEY        a long random key (Couple space › Owner set-up makes one) – also typed into the page
 *    GH_TOKEN         fine-grained GitHub token: ONLY the data repo, Contents read & write
 *    GH_REPO          e.g.  Kavun221/card-hub-data
 *    ALLOWED_ORIGINS  optional, comma separated (default: the GitHub Pages site + this PC)
 *  Deploy with wrangler (wrangler.toml is next to this file). Step by step: private docs,
 *  card-hub-data/docs/couple-helper.md
 *
 *  Safety
 *    • codes: 31^6 ≈ 887 million, single use, 24 h, max 5 wrong tries per IP / 10 min and max
 *      30 wrong tries per hour in total (then joining pauses for an hour)
 *    • keys compared in constant time; max 3 partner devices; texts length-limited and kept PG
 *    • photos ≤ 400 KB (the page shrinks them first), max 300 photos
 *    • per-IP limit 240 requests a minute
 * ============================================================================
 */
const DEFAULT_ORIGINS = 'https://kavun221.github.io,http://127.0.0.1:8080,http://localhost:8080';
const te = new TextEncoder();

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (!ok) return json(403, { error: 'This site may not use the helper (ALLOWED_ORIGINS)' }, cors);
    if (!env.OWNER_KEY || String(env.OWNER_KEY).length < 24) return json(500, { error: 'Helper not set up: add the secret OWNER_KEY' }, cors);
    if (!env.SPACE) return json(500, { error: 'Helper not set up: the Durable Object binding SPACE is missing (deploy with wrangler)' }, cors);
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/couple/')) return json(404, { error: 'Unknown route' }, cors);
    const stub = env.SPACE.get(env.SPACE.idFromName('space'));
    const fwd = new Request(request);
    fwd.headers.set('X-Client-IP', request.headers.get('CF-Connecting-IP') || 'x');
    const res = await stub.fetch(fwd);
    if (res.webSocket) return res;                                  // WebSocket upgrade: pass straight through
    const out = new Response(res.body, res);
    Object.entries(cors).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  }
};

/* ------------------------------- helpers ------------------------------- */
function json(status, obj, headers = {}) { return new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, headers) }); }
function sameText(a, b) { const x = te.encode(a), y = te.encode(b); let d = x.length ^ y.length; for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0); return d === 0; }
async function sha(s) { const h = await crypto.subtle.digest('SHA-256', te.encode(s)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const rnd = n => { const b = new Uint8Array(n); crypto.getRandomValues(b); return b; };
const hex = n => [...rnd(n)].map(b => b.toString(16).padStart(2, '0')).join('');
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';                   // no 0/O, 1/I/L
const newCode = () => { let s = ''; for (const b of rnd(12)) { if (b < 248) s += ALPHA[b % 31]; if (s.length === 6) break; } return s.length === 6 ? s : newCode(); };
const rint = n => { const b = rnd(4); return ((b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) >>> 0) % n; };
const pick = a => a[rint(a.length)];
const newId = () => Date.now().toString(36) + hex(4);
const other = w => (w === 'owner' ? 'guest' : 'owner');
/** bytes → base64 in chunks (a long spread would overflow the stack) */
function toB64(bytes) { let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/* keep it PG: a short list of words that are refused (whole words, any case) */
const NOT_PG = /\b(fuck\w*|shit\w*|bitch\w*|cunt\w*|dick|dicks|pussy|asshole\w*|bastard\w*|slut\w*|whore\w*|porn\w*|sex|sexy|nude\w*|naked)\b/i;
function cleanText(v, max, field) {
  const s = str(v, max);
  if (NOT_PG.test(s)) { const e = new Error(`Let’s keep it PG 🙂 – please change the ${field}`); e.status = 400; throw e; }
  return s;
}
const bad = msg => { const e = new Error(msg); e.status = 400; return e; };

/* ------------------------------- word banks ------------------------------- */
const WORDS = 'APPLE BEACH BREAD BRAVE CANDY CHAIR CLOUD COAST DANCE DREAM EARTH FAIRY FEAST FIELD FLAME FLOWER FRESH FROST GHOST GIANT GLOVE GRAPE GRASS HEART HONEY HOUSE JELLY JUICE KITES LEMON LIGHT LUCKY MAGIC MANGO MAPLE MUSIC NIGHT OCEAN OLIVE PARTY PEACH PEARL PIANO PIZZA PLANT QUEEN QUIET RIVER ROBIN SALAD SHINE SMILE SNACK SPARK SPOON STARS STONE STORM SUGAR SUNNY SWEET TABLE TIGER TOAST TRAIN TRUST TULIP UNITY VALUE WATER WHALE WORLD YOUTH ZEBRA AMBER BLOOM CHARM CHEER COCOA CREAM DAISY HAPPY LOVER MERRY PETAL'.split(' ').filter(w => w.length === 5);
const DRAW = 'cat,dog,house,tree,sun,moon,pizza,guitar,bicycle,rocket,umbrella,snowman,rainbow,castle,boat,flower,ice cream,cake,heart,star,fish,bird,car,train,airplane,mountain,beach,book,clock,lamp,glasses,hat,shoe,key,balloon,camera,phone,cup,banana,apple,dragon,robot,penguin,turtle,butterfly,cloud,candle,crown,kite,tent'.split(',');
const TRIVIA = [
  ['How many continents are there?', ['5', '6', '7', '8'], 2], ['Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1],
  ['What is the largest ocean?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3], ['How many legs does a spider have?', ['6', '8', '10', '12'], 1],
  ['Which animal is the tallest?', ['Elephant', 'Giraffe', 'Camel', 'Horse'], 1], ['What do bees make?', ['Milk', 'Silk', 'Honey', 'Wax only'], 2],
  ['What is the capital of Norway?', ['Bergen', 'Oslo', 'Trondheim', 'Stavanger'], 1], ['What is the capital of Japan?', ['Kyoto', 'Osaka', 'Tokyo', 'Nagoya'], 2],
  ['Which colour do you get by mixing blue and yellow?', ['Green', 'Purple', 'Orange', 'Brown'], 0], ['How many days are in a leap year?', ['364', '365', '366', '367'], 2],
  ['Which instrument has 88 keys?', ['Guitar', 'Violin', 'Piano', 'Flute'], 2], ['What is frozen water called?', ['Steam', 'Ice', 'Mist', 'Dew'], 1],
  ['Which is the fastest land animal?', ['Cheetah', 'Lion', 'Horse', 'Greyhound'], 0], ['How many minutes are in an hour?', ['30', '60', '90', '100'], 1],
  ['Which fruit keeps the doctor away?', ['Banana', 'Apple', 'Orange', 'Grape'], 1], ['What is the biggest planet?', ['Saturn', 'Earth', 'Jupiter', 'Neptune'], 2],
  ['Which country is famous for the Eiffel Tower?', ['Italy', 'France', 'Spain', 'Germany'], 1], ['What gas do plants breathe in?', ['Oxygen', 'Carbon dioxide', 'Helium', 'Nitrogen'], 1],
  ['How many sides does a hexagon have?', ['5', '6', '7', '8'], 1], ['Which bird is a symbol of peace?', ['Eagle', 'Dove', 'Crow', 'Parrot'], 1],
  ['What is the main language of Brazil?', ['Spanish', 'Portuguese', 'English', 'French'], 1], ['Which month has the fewest days?', ['January', 'February', 'April', 'November'], 1],
  ['What is the hardest natural material?', ['Gold', 'Iron', 'Diamond', 'Quartz'], 2], ['Where do penguins mostly live?', ['Arctic', 'Antarctica', 'Sahara', 'Amazon'], 1],
  ['Which shape has three sides?', ['Square', 'Circle', 'Triangle', 'Oval'], 2], ['How many hearts does an octopus have?', ['1', '2', '3', '4'], 2],
  ['What is the capital of Italy?', ['Rome', 'Milan', 'Venice', 'Naples'], 0], ['Which sea creature has eight arms?', ['Squid', 'Octopus', 'Crab', 'Starfish'], 1],
  ['What do caterpillars turn into?', ['Bees', 'Butterflies', 'Beetles', 'Spiders'], 1], ['Which is the smallest prime number?', ['0', '1', '2', '3'], 2],
  ['What is the capital of India?', ['Mumbai', 'New Delhi', 'Chennai', 'Kolkata'], 1], ['How many strings does a standard guitar have?', ['4', '5', '6', '7'], 2],
  ['Which planet has the famous rings?', ['Mars', 'Saturn', 'Venus', 'Uranus'], 1], ['What is the opposite of “ancient”?', ['Old', 'Modern', 'Antique', 'Past'], 1],
  ['Which country has a maple leaf on its flag?', ['USA', 'Canada', 'UK', 'Australia'], 1], ['How many players are on a football (soccer) team on the field?', ['9', '10', '11', '12'], 2]
];

/* ---------------------------- turn-based games ---------------------------- */
const SHIPS = [4, 3, 3, 2, 2], BS = 8;
const GAMES = {
  /* Connect Four: 7 columns × 6 rows, drop a disc, four in a row wins */
  connect4: {
    create: () => ({ grid: Array.from({ length: 6 }, () => Array(7).fill('')) }),
    move(g, who, m) {
      if (g.turn !== who) throw bad('Not your turn');
      const c = Number(m.col); if (!(c >= 0 && c < 7)) throw bad('Bad column');
      let r = 5; while (r >= 0 && g.data.grid[r][c]) r--;
      if (r < 0) throw bad('That column is full');
      g.data.grid[r][c] = who; g.data.last = [r, c];
      if (four(g.data.grid, r, c, who)) return finish(g, who);
      if (g.data.grid[0].every(Boolean)) return finish(g, 'draw');
      g.turn = other(who);
    },
    view: g => g.data
  },
  /* How well do you know me: the creator answers 5 questions about themselves, the partner guesses */
  knowme: {
    create(by, o) {
      const qs = (Array.isArray(o.questions) ? o.questions : []).slice(0, 10).map(q => {
        const options = (Array.isArray(q.options) ? q.options : []).slice(0, 4).map(x => cleanText(x, 60, 'answer'));
        const answer = Number(q.answer);
        if (options.length < 2 || !(answer >= 0 && answer < options.length)) throw bad('Every question needs options and your answer');
        return { q: cleanText(q.q, 140, 'question'), options, answer };
      });
      if (qs.length < 3) throw bad('Pick at least 3 questions');
      return { questions: qs, guesses: null, correct: null };
    },
    firstTurn: by => other(by),
    move(g, who, m) {
      if (g.turn !== who) throw bad('Not your turn');
      const gs = (Array.isArray(m.guesses) ? m.guesses : []).map(Number);
      if (gs.length !== g.data.questions.length) throw bad('Answer every question');
      g.data.guesses = gs;
      g.data.correct = gs.filter((x, i) => x === g.data.questions[i].answer).length;
      finish(g, g.data.correct * 2 >= g.data.questions.length ? who : g.by);   // half or more right: the guesser wins
    },
    view: (g, who) => (g.status === 'done' || who === g.by) ? g.data : { questions: g.data.questions.map(q => ({ q: q.q, options: q.options })), guesses: null, correct: null }
  },
  /* Battleship: 8×8, ships 4·3·3·2·2 placed at random by each player, then shoot in turns */
  battleship: {
    create: () => ({ ships: { owner: null, guest: null }, shots: { owner: [], guest: [] } }),
    move(g, who, m) {
      const d = g.data;
      if (m.place) {
        if (d.ships[who]) throw bad('Your ships are already placed');
        d.ships[who] = checkShips(m.place);
        if (d.ships.owner && d.ships.guest) g.turn = g.by;
        return;
      }
      if (!d.ships.owner || !d.ships.guest) throw bad('Both players must place their ships first');
      if (g.turn !== who) throw bad('Not your turn');
      const r = Number(m.r), c = Number(m.c);
      if (!(r >= 0 && r < BS && c >= 0 && c < BS)) throw bad('Bad square');
      if (d.shots[who].some(s => s.r === r && s.c === c)) throw bad('You already shot there');
      const ship = d.ships[other(who)].find(s => s.cells.some(([y, x]) => y === r && x === c));
      d.shots[who].push({ r, c, hit: !!ship });
      if (ship && ship.cells.every(([y, x]) => d.shots[who].some(s => s.r === y && s.c === x))) ship.sunk = true;
      if (d.ships[other(who)].every(s => s.sunk)) return finish(g, who);
      g.turn = other(who);
    },
    firstTurn: () => null,                                          // nobody plays until both placed ships
    view(g, who) {
      const d = g.data, opp = other(who);
      return { mine: d.ships[who], placed: { owner: !!d.ships.owner, guest: !!d.ships.guest }, shots: d.shots,
        theirs: g.status === 'done' ? d.ships[opp] : (d.ships[opp] || []).filter(s => s.sunk) };
    }
  },
  /* Word duel: the same secret 5-letter word for both, 6 tries each – fewer tries wins */
  wordduel: {
    create: () => ({ word: pick(WORDS), rows: { owner: [], guest: [] }, done: { owner: false, guest: false } }),
    firstTurn: () => 'both',
    move(g, who, m) {
      const d = g.data;
      if (d.done[who]) throw bad('You are finished – wait for your partner');
      const w = str(m.guess, 5).toUpperCase();
      if (!/^[A-Z]{5}$/.test(w)) throw bad('Type 5 letters');
      const score = wordScore(w, d.word);
      d.rows[who].push({ w, score });
      if (w === d.word || d.rows[who].length >= 6) d.done[who] = true;
      if (d.done.owner && d.done.guest) {
        const t = x => (d.rows[x].some(r => r.w === d.word) ? d.rows[x].length : 99);
        finish(g, t('owner') === t('guest') ? 'draw' : t('owner') < t('guest') ? 'owner' : 'guest');
      }
    },
    view(g, who) {
      const d = g.data, opp = other(who);
      return { rows: { [who]: d.rows[who], [opp]: g.status === 'done' ? d.rows[opp] : d.rows[opp].map(r => ({ score: r.score })) }, done: d.done, word: g.status === 'done' ? d.word : null };
    }
  },
  /* Draw & guess: the drawer gets a secret word and sends a drawing, the partner has 3 guesses */
  draw: {
    create: () => ({ word: pick(DRAW), image: null, guesses: [] }),
    firstTurn: by => by,                                            // the creator draws first
    move(g, who, m) {
      const d = g.data;
      if (g.turn !== who) throw bad('Not your turn');
      if (who === g.by) {
        const img = String(m.image || '');
        if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 300000) throw bad('The drawing is missing or too big');
        d.image = img; g.turn = other(who); return;
      }
      const guess = cleanText(m.guess, 40, 'guess').toLowerCase();
      if (!guess) throw bad('Type a guess');
      d.guesses.push(guess);
      if (guess.replace(/[^a-z ]/g, '').trim() === d.word) return finish(g, 'both');   // you both win a point
      if (d.guesses.length >= 3) return finish(g, 'none');
    },
    view: (g, who) => ({ image: g.data.image, guesses: g.data.guesses, word: (who === g.by || g.status === 'done') ? g.data.word : null, length: g.data.word.length })
  }
};
function four(grid, r, c, who) {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    let n = 1;
    for (const s of [1, -1]) { let y = r + dr * s, x = c + dc * s; while (y >= 0 && y < 6 && x >= 0 && x < 7 && grid[y][x] === who) { n++; y += dr * s; x += dc * s; } }
    if (n >= 4) return true;
  }
  return false;
}
function checkShips(place) {
  if (!Array.isArray(place) || place.length !== SHIPS.length) throw bad('Place all ships');
  const used = new Set();
  return place.map((s, i) => {
    const cells = (Array.isArray(s) ? s : []).map(p => [Number(p[0]), Number(p[1])]);
    if (cells.length !== SHIPS[i]) throw bad('Wrong ship size');
    const rows = new Set(cells.map(p => p[0])), cols = new Set(cells.map(p => p[1]));
    const line = (rows.size === 1 && Math.max(...cells.map(p => p[1])) - Math.min(...cells.map(p => p[1])) === cells.length - 1 && cols.size === cells.length)
      || (cols.size === 1 && Math.max(...cells.map(p => p[0])) - Math.min(...cells.map(p => p[0])) === cells.length - 1 && rows.size === cells.length);
    if (!line) throw bad('Ships must be in a straight line');
    cells.forEach(([y, x]) => { if (!(y >= 0 && y < BS && x >= 0 && x < BS) || used.has(y * BS + x)) throw bad('Ships overlap or leave the board'); used.add(y * BS + x); });
    return { size: SHIPS[i], cells, sunk: false };
  });
}
function wordScore(guess, word) {
  const res = Array(5).fill('miss'), left = {};
  for (let i = 0; i < 5; i++) { if (guess[i] === word[i]) res[i] = 'hit'; else left[word[i]] = (left[word[i]] || 0) + 1; }
  for (let i = 0; i < 5; i++) if (res[i] !== 'hit' && left[guess[i]]) { res[i] = 'near'; left[guess[i]]--; }
  return res;
}
function finish(g, winner) { g.status = 'done'; g.winner = winner; g.turn = null; g.ended = Date.now(); }

/* ------------------------------ the space ------------------------------ */
const EMPTY = () => ({ v: 1, names: { owner: 'Owner', guest: '' }, memories: [], dates: {}, games: [], live: null, scores: { owner: 0, guest: 0, byType: {} }, hugs: [], daily: {}, visit: null, watch: [], updated: Date.now() });
const DAY = t => new Date(t).toISOString().slice(0, 10);
const HUGS = ['❤️', '🤗', '😘', '🌙', '☀️', '🌸', '🫶', '☕'];
const WEEK = t => { const d = new Date(t); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + 3 - (d.getUTCDay() + 6) % 7); const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return `${d.getUTCFullYear()}-W${String(1 + Math.round(((d - y) / 86400000 - 3 + (y.getUTCDay() + 6) % 7) / 7)).padStart(2, '0')}`; };

export class CoupleSpace {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.s = null; this.hits = new Map(); }

  async load() {
    if (this.s) return this.s;
    this.s = await this.ctx.storage.get('space');
    if (this.s) this.s = Object.assign(EMPTY(), this.s);           // older spaces get the new fields
    if (!this.s) { this.s = (await this.restore()) || EMPTY(); await this.ctx.storage.put('space', this.s); }
    return this.s;
  }
  async auth() { return (await this.ctx.storage.get('auth')) || { codes: [], guests: [], fails: [], tickets: [] }; }

  async who(request) {
    const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return null;
    if (sameText(token, String(this.env.OWNER_KEY))) return 'owner';
    const h = await sha(token), a = await this.auth();
    return a.guests.some(g => sameText(g.h, h)) ? 'guest' : null;
  }

  limited(ip, max = 240) {
    const now = Date.now(), h = this.hits.get(ip) || { n: 0, t: now };
    if (now - h.t > 60000) { h.n = 0; h.t = now; }
    h.n++; this.hits.set(ip, h); if (this.hits.size > 2000) this.hits.clear();
    return h.n > max;
  }

  async fetch(request) {
    const url = new URL(request.url), path = url.pathname.replace(/\/+$/, ''), ip = request.headers.get('X-Client-IP') || 'x';
    try {
      if (this.limited(ip)) return json(429, { error: 'Too many requests – try again in a minute' }, { 'Retry-After': '60' });
      if (path === '/couple/join' && request.method === 'POST') return await this.join(request, ip);
      if (path === '/couple/ws') return await this.socket(request, url);
      const who = await this.who(request);
      if (!who) return json(403, { error: 'Not signed in to this Couple space' });
      if (path === '/couple/state') return json(200, { me: who, state: view(await this.load(), who), now: Date.now() });
      if (path === '/couple/photo') return await this.photo(url);
      if (request.method !== 'POST') return json(405, { error: 'POST only' });
      const body = await readJson(request);
      if (path === '/couple/act') { await this.act(who, body); return json(200, { ok: true, me: who, state: view(this.s, who), now: Date.now() }); }
      if (path === '/couple/forget') {                                  // 🚪 the partner leaves and deletes their data
        if (who !== 'guest') return json(403, { error: 'Only the partner can leave – the owner uses “Remove partner”' });
        await this.purgeGuest(); return json(200, { ok: true });
      }
      if (path === '/couple/ticket') {
        const a = await this.auth(), t = hex(16);
        a.tickets = a.tickets.filter(x => x.exp > Date.now()).concat({ h: await sha(t), who, exp: Date.now() + 60000 }).slice(-20);
        await this.ctx.storage.put('auth', a);
        return json(200, { ticket: t });
      }
      if (who !== 'owner') return json(403, { error: 'Only the owner can do this' });
      if (path === '/couple/invite') {
        const a = await this.auth(), code = newCode(), exp = Date.now() + 86400000;
        a.codes = a.codes.filter(c => c.exp > Date.now()).concat({ h: await sha(code), exp }).slice(-3);
        await this.ctx.storage.put('auth', a);
        return json(200, { code, expires: exp });
      }
      if (path === '/couple/revoke') {
        if (body && body.purge) { await this.purgeGuest(); return json(200, { ok: true, purged: true }); }
        await this.dropGuests();
        return json(200, { ok: true });
      }
      return json(404, { error: 'Unknown route' });
    } catch (e) {
      return json(e.status || 500, { error: e.status ? e.message : 'Something went wrong in the helper' });
    }
  }

  /** remove the partner's devices, open codes and tickets, and close their live connections */
  async dropGuests() {
    const a = await this.auth(); a.guests = []; a.codes = []; a.tickets = a.tickets.filter(t => t.who === 'owner');
    await this.ctx.storage.put('auth', a);
    this.ctx.getWebSockets('guest').forEach(ws => { try { ws.close(4001, 'removed'); } catch { /* gone */ } });
  }

  /**
   * 🚪 delete everything the partner put into the space (GDPR art. 17 – right to erasure):
   * their memories (+ photos, also in the GitHub backup), daily answers, hugs, watch-list items,
   * visit plans, hearts/votes, all games and scores, their name – then their devices.
   * The owner's own memories stay. The backup file couple/space.json is rewritten without them.
   */
  async purgeGuest() {
    const s = await this.load();
    const photos = s.memories.filter(x => x.by === 'guest' && x.photo).map(x => x.photo)
      .concat(Object.values(s.dates || {}).map(d => d && d.done && d.done.guest && d.done.guest.photo).filter(Boolean));
    s.memories = s.memories.filter(x => x.by !== 'guest').map(x => Object.assign(x, { hearts: (x.hearts || []).filter(h => h !== 'guest') }));
    Object.values(s.daily || {}).forEach(d => { if (d.a) delete d.a.guest; });
    s.hugs = (s.hugs || []).filter(h => h.by !== 'guest');
    s.watch = (s.watch || []).filter(w => w.by !== 'guest').map(w => { if (w.rating) delete w.rating.guest; return Object.assign(w, { votes: (w.votes || []).filter(v => v !== 'guest') }); });
    if (s.visit && s.visit.by === 'guest') s.visit = null;
    if (s.visit) s.visit.plans = (s.visit.plans || []).filter(p => p.by !== 'guest');
    Object.values(s.dates || {}).forEach(d => { if (d && d.done) delete d.done.guest; });
    s.games = []; s.live = null; s.scores = { owner: 0, guest: 0, byType: {} }; s.names.guest = '';
    if (photos.length) {
      for (const id of photos) await this.ctx.storage.delete('photo:' + id);
      await this.ctx.storage.put('photoCount', Math.max(0, ((await this.ctx.storage.get('photoCount')) || 0) - photos.length));
      await this.ctx.storage.put('photosPending', ((await this.ctx.storage.get('photosPending')) || []).filter(id => !photos.includes(id)));
      await this.ctx.storage.put('photosDelete', ((await this.ctx.storage.get('photosDelete')) || []).concat(photos));
    }
    await this.dropGuests();
    await this.save();
  }

  async join(request, ip) {
    const body = await readJson(request), a = await this.auth(), now = Date.now();
    a.fails = a.fails.filter(f => now - f.t < 3600000);
    const mine = a.fails.filter(f => f.ip === ip && now - f.t < 600000).length;
    if (mine >= 5 || a.fails.length >= 30) return json(429, { error: 'Too many wrong codes – wait a while and ask for a new code' }, { 'Retry-After': '600' });
    const code = str(body.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''), h = await sha(code);
    const hit = a.codes.find(c => c.exp > now && sameText(c.h, h));
    if (!hit) { a.fails.push({ ip, t: now }); await this.ctx.storage.put('auth', a); return json(400, { error: 'That code is wrong or has expired' }); }
    const name = cleanText(body.name, 30, 'name') || 'Partner';
    const token = hex(32);
    a.codes = a.codes.filter(c => c !== hit);                       // single use
    a.guests = a.guests.concat({ h: await sha(token), created: now }).slice(-3);   // max 3 partner devices
    await this.ctx.storage.put('auth', a);
    const s = await this.load(); s.names.guest = name; await this.save();
    return json(200, { token, name });
  }

  async photo(url) {
    const id = str(url.searchParams.get('id'), 40);
    if (!/^[a-z0-9]+$/.test(id)) return json(400, { error: 'Bad photo id' });
    let b64 = await this.ctx.storage.get('photo:' + id);
    if (!b64) b64 = await this.ghGet(`couple/photos/${id}.jpg`, true);
    if (!b64) return json(404, { error: 'Photo not found' });
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return new Response(bin, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' } });
  }

  /* ----------------------------- WebSocket ----------------------------- */
  async socket(request, url) {
    if (request.headers.get('Upgrade') !== 'websocket') return json(426, { error: 'WebSocket only' });
    const t = str(url.searchParams.get('ticket'), 64), a = await this.auth(), h = await sha(t);
    const tk = a.tickets.find(x => x.exp > Date.now() && sameText(x.h, h));
    if (!tk) return json(403, { error: 'Ticket expired' });
    a.tickets = a.tickets.filter(x => x !== tk); await this.ctx.storage.put('auth', a);   // one-time
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [tk.who]);
    await this.load();
    pair[1].send(JSON.stringify({ t: 'state', me: tk.who, state: view(this.s, tk.who), online: this.online(), now: Date.now() }));
    this.broadcast();                                               // tell the partner I'm online
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  online() { return { owner: this.ctx.getWebSockets('owner').length > 0, guest: this.ctx.getWebSockets('guest').length > 0 }; }
  broadcast() {
    const on = this.online(), now = Date.now();
    for (const who of ['owner', 'guest']) {
      const msg = JSON.stringify({ t: 'state', me: who, state: view(this.s, who), online: on, now });
      this.ctx.getWebSockets(who).forEach(ws => { try { ws.send(msg); } catch { /* closed */ } });
    }
  }
  async webSocketMessage(ws, raw) {
    const who = (this.ctx.getTags(ws) || [])[0];
    if (!who) return;
    let m; try { m = JSON.parse(String(raw).slice(0, 400000)); } catch { return; }
    if (who === 'guest') { const a = await this.auth(); if (!a.guests.length) { ws.close(4001, 'removed'); return; } }
    try {
      if (m.t === 'tick') { await this.load(); if (liveAdvance(this.s)) await this.save(); return; }
      if (m.t === 'ping') { ws.send(JSON.stringify({ t: 'pong', now: Date.now() })); return; }
      await this.act(who, m);
    } catch (e) { try { ws.send(JSON.stringify({ t: 'error', error: e.status ? e.message : 'Something went wrong' })); } catch { /* closed */ } }
  }
  async webSocketClose(ws, code, reason) { try { ws.close(code, reason); } catch { /* already closed */ } await this.load(); this.broadcast(); }
  async webSocketError() { await this.load(); this.broadcast(); }

  /* ------------------------------ actions ------------------------------ */
  async act(who, m) {
    const s = await this.load(), fn = ACTIONS[m && m.type];
    if (!fn) throw bad('Unknown action');
    await fn.call(this, s, who, m || {});
    await this.save();
  }
  async save() {
    this.s.updated = Date.now();
    await this.ctx.storage.put('space', this.s);
    this.broadcast();
    const at = await this.ctx.storage.getAlarm();
    if (!at) await this.ctx.storage.setAlarm(Date.now() + 20000);   // back up to GitHub in 20 s (changes in between go along)
  }

  /* ---------------------------- GitHub backup ---------------------------- */
  gh(path, opts = {}) {
    const [owner, repo] = String(this.env.GH_REPO || '').split('/');
    return fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, Object.assign({}, opts, {
      headers: Object.assign({ Authorization: `Bearer ${this.env.GH_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'cardex-couple-helper', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {})
    }));
  }
  async ghGet(path, raw) {
    if (!this.env.GH_TOKEN || !this.env.GH_REPO) return null;
    const r = await this.gh(path); if (!r.ok) return null;
    const j = await r.json(); const b64 = String(j.content || '').replace(/\n/g, '');
    return raw ? b64 : { sha: j.sha, text: new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))) };
  }
  async ghPut(path, b64, message) {
    for (let i = 0; i < 3; i++) {
      const cur = await this.gh(path), shaNow = cur.ok ? (await cur.json()).sha : undefined;
      const r = await this.gh(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ message, content: b64 }, shaNow ? { sha: shaNow } : {})) });
      if (r.ok) return true;
      if (r.status !== 409 && r.status !== 422) return false;
    }
    return false;
  }
  async ghDelete(path, message) {
    const cur = await this.gh(path);
    if (cur.status === 404) return true;                           // already gone
    if (!cur.ok) return false;
    const r = await this.gh(path, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, sha: (await cur.json()).sha }) });
    return r.ok || r.status === 404;
  }
  async restore() {
    try { const f = await this.ghGet('couple/space.json'); if (f) { const s = JSON.parse(f.text); if (s && s.v) return Object.assign(EMPTY(), s); } } catch { /* start fresh */ }
    return null;
  }
  async alarm() {
    if (!this.env.GH_TOKEN || !this.env.GH_REPO) return;
    const s = await this.load();
    const pending = (await this.ctx.storage.get('photosPending')) || [];
    const left = [];
    for (const id of pending) {
      const b64 = await this.ctx.storage.get('photo:' + id);
      if (b64 && !(await this.ghPut(`couple/photos/${id}.jpg`, b64, 'Cardex couple: photo'))) left.push(id);
    }
    await this.ctx.storage.put('photosPending', left);
    const del = (await this.ctx.storage.get('photosDelete')) || [], keep = [];   // photos of a partner who left
    for (const id of del) if (!(await this.ghDelete(`couple/photos/${id}.jpg`, 'Cardex couple: partner data deleted'))) keep.push(id);
    await this.ctx.storage.put('photosDelete', keep);
    const body = Object.assign({}, s, { live: null });
    const b64 = toB64(te.encode(JSON.stringify(body)));
    const ok = await this.ghPut('couple/space.json', b64, 'Cardex couple: space');
    if (!ok || left.length || keep.length) await this.ctx.storage.setAlarm(Date.now() + 120000);   // try again in 2 minutes
  }
}
async function readJson(request) {
  const text = await request.text();
  if (text.length > 600000) throw Object.assign(new Error('Request too large'), { status: 413 });
  try { return text ? JSON.parse(text) : {}; } catch { throw bad('Bad JSON'); }
}

/* the space as one player may see it (secrets removed) */
function view(s, who) {
  const daily = {};
  Object.entries(s.daily || {}).forEach(([day, d]) => {                  // the partner's answer shows only after you answered
    const mine = d.a[who], theirs = d.a[other(who)];
    daily[day] = { q: d.q, a: { [who]: mine || null, [other(who)]: theirs ? (mine ? theirs : { hidden: true, at: theirs.at }) : null } };
  });
  return {
    names: s.names, memories: s.memories, dates: s.dates, scores: s.scores, week: WEEK(Date.now()), today: DAY(Date.now()),
    hugs: s.hugs || [], daily, visit: s.visit || null, watch: s.watch || [],
    games: s.games.map(g => Object.assign({}, g, { data: GAMES[g.type].view(g, who) })),
    live: liveView(s.live, who)
  };
}

/* photos: base64 JPEG ≤ 400 KB, stored in the object and queued for GitHub */
async function addPhoto(self, data) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(data || ''));
  if (!m) return null;
  if (m[1].length > 550000) throw bad('The photo is too big');
  const count = (await self.ctx.storage.get('photoCount')) || 0;
  if (count >= 300) throw bad('The jar is full of photos (300) – remove some first');
  const id = newId();
  await self.ctx.storage.put('photo:' + id, m[1]);
  await self.ctx.storage.put('photoCount', count + 1);
  await self.ctx.storage.put('photosPending', ((await self.ctx.storage.get('photosPending')) || []).concat(id));
  return id;
}

const ACTIONS = {
  async rename(s, who, m) { s.names[who] = cleanText(m.name, 30, 'name') || s.names[who]; },

  /* 🫙 memory jar */
  async 'memory.add'(s, who, m) {
    const text = cleanText(m.text, 600, 'memory');
    if (!text) throw bad('Write something about the memory');
    if (s.memories.length >= 2000) throw bad('The jar is full');
    const photo = m.photo ? await addPhoto(this, m.photo) : null;
    s.memories.push({ id: newId(), by: who, text, title: cleanText(m.title, 80, 'title'), date: /^\d{4}-\d{2}-\d{2}$/.test(m.date || '') ? m.date : new Date().toISOString().slice(0, 10), photo, hearts: [], created: Date.now() });
  },
  async 'memory.heart'(s, who, m) { const x = s.memories.find(y => y.id === m.id); if (!x) throw bad('Memory not found'); x.hearts = x.hearts.includes(who) ? x.hearts.filter(h => h !== who) : x.hearts.concat(who); },
  async 'memory.remove'(s, who, m) {
    const x = s.memories.find(y => y.id === m.id); if (!x) return;
    if (x.by !== who && who !== 'owner') throw bad('Only the one who added it can remove it');
    s.memories = s.memories.filter(y => y !== x);
  },

  /* 💌 date night – one challenge per week (the deck is in the page; the server keeps the pick and who did it) */
  async 'date.pick'(s, who, m) {
    const wk = WEEK(Date.now()), d = s.dates[wk] || { pick: null, done: {}, shuffles: 0 };
    const idx = Number(m.index); if (!(idx >= 0 && idx < 500)) throw bad('Bad challenge');
    if (d.pick !== null && d.shuffles >= 2) throw bad('You have used both shuffles this week');
    if (d.pick !== null) d.shuffles++;
    d.pick = idx; d.done = {}; s.dates[wk] = d;
  },
  async 'date.done'(s, who, m) {
    const wk = WEEK(Date.now()), d = s.dates[wk];
    if (!d || d.pick === null) throw bad('Pick this week’s challenge first');
    const photo = m.photo ? await addPhoto(this, m.photo) : null;
    d.done[who] = { at: Date.now(), note: cleanText(m.note, 400, 'note'), photo };
  },

  /* 💗 thinking of you – a small heart (or hug, kiss, good-night …) with an optional note */
  async hug(s, who, m) {
    const kind = HUGS.includes(m.kind) ? m.kind : '❤️';
    const recent = (s.hugs || []).filter(h => h.by === who && Date.now() - h.at < 60000).length;
    if (recent >= 5) throw bad('That is a lot of love in one minute 🙂 – try again soon');
    s.hugs = [{ id: newId(), by: who, kind, note: cleanText(m.note, 120, 'note'), at: Date.now() }].concat(s.hugs || []).slice(0, 60);
  },

  /* ❔ daily question – both answer; you see your partner's answer once you have answered */
  async 'daily.answer'(s, who, m) {
    const day = String(m.day || ''), today = DAY(Date.now());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Math.abs(Date.parse(day) - Date.parse(today)) > 36 * 3600000) throw bad('That day is not open');
    const q = Number(m.q); if (!(q >= 0 && q < 1000)) throw bad('Bad question');
    const text = cleanText(m.text, 500, 'answer'); if (!text) throw bad('Write an answer');
    s.daily = s.daily || {};
    const d = s.daily[day] || { q, a: {} };
    d.a[who] = { text, at: Date.now() }; s.daily[day] = d;
    const keys = Object.keys(s.daily).sort(); while (keys.length > 400) delete s.daily[keys.shift()];
  },

  /* ✈️ visit countdown – the next time you meet, where, and what you will do */
  async 'visit.set'(s, who, m) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date || '')) throw bad('Pick a date');
    const v = s.visit || { plans: [] };
    s.visit = { date: m.date, until: /^\d{4}-\d{2}-\d{2}$/.test(m.until || '') ? m.until : '', place: cleanText(m.place, 80, 'place'), note: cleanText(m.note, 300, 'note'), plans: v.plans || [], by: who, set: Date.now() };
  },
  async 'visit.plan'(s, who, m) {
    if (!s.visit) throw bad('Set the visit date first');
    const p = s.visit.plans;
    if (m.op === 'add') { const text = cleanText(m.text, 120, 'plan'); if (!text) throw bad('Write a plan'); if (p.length >= 50) throw bad('That is a lot of plans!'); p.push({ id: newId(), text, by: who, done: false }); }
    if (m.op === 'toggle') { const x = p.find(y => y.id === m.id); if (x) x.done = !x.done; }
    if (m.op === 'remove') s.visit.plans = p.filter(y => y.id !== m.id);
  },
  async 'visit.clear'(s) { s.visit = null; },

  /* 🍿 shared watch-list */
  async 'watch.add'(s, who, m) {
    const title = cleanText(m.title, 100, 'title'); if (!title) throw bad('Write a title');
    s.watch = s.watch || [];
    if (s.watch.some(w => w.title.toLowerCase() === title.toLowerCase() && !w.watched)) throw bad('Already on the list');
    if (s.watch.length >= 500) throw bad('The list is full');
    s.watch.unshift({ id: newId(), title, kind: m.kind === 'series' ? 'series' : 'movie', year: /^\d{4}$/.test(String(m.year || '')) ? String(m.year) : '', note: cleanText(m.note, 200, 'note'), by: who, votes: [who], watched: null, rating: {}, added: Date.now() });
  },
  async 'watch.vote'(s, who, m) { const w = (s.watch || []).find(x => x.id === m.id); if (!w) throw bad('Not found'); w.votes = w.votes.includes(who) ? w.votes.filter(v => v !== who) : w.votes.concat(who); },
  async 'watch.done'(s, who, m) {
    const w = (s.watch || []).find(x => x.id === m.id); if (!w) throw bad('Not found');
    if (m.undo) { w.watched = null; return; }
    w.watched = w.watched || DAY(Date.now());
    const r = Number(m.rating); if (r >= 1 && r <= 5) w.rating[who] = r;
  },
  async 'watch.remove'(s, who, m) { s.watch = (s.watch || []).filter(x => x.id !== m.id); },

  /* 🎲 turn-based games */
  async 'game.new'(s, who, m) {
    const G = GAMES[m.game]; if (!G) throw bad('Unknown game');
    if (s.games.filter(g => g.status === 'active').length >= 12) throw bad('Finish some games first (12 running)');
    const data = G.create(who, m);
    const turn = G.firstTurn ? G.firstTurn(who) : who;
    s.games.unshift({ id: newId(), type: m.game, by: who, status: 'active', turn, data, winner: null, created: Date.now(), updated: Date.now() });
    s.games = s.games.filter((g, i) => g.status === 'active' || i < 60);   // keep the last finished ones
  },
  async 'game.move'(s, who, m) {
    const g = s.games.find(x => x.id === m.id); if (!g) throw bad('Game not found');
    if (g.status !== 'active') throw bad('This game is over');
    GAMES[g.type].move(g, who, m);
    g.updated = Date.now();
    if (g.status === 'done') score(s, g.type, g.winner);
  },
  async 'game.resign'(s, who, m) {
    const g = s.games.find(x => x.id === m.id); if (!g || g.status !== 'active') return;
    finish(g, other(who)); g.resigned = who; score(s, g.type, g.winner);
  },

  /* ⚡ live duel */
  async 'live.open'(s, who, m) {
    if (!['trivia', 'reaction'].includes(m.game)) throw bad('Unknown live game');
    if (s.live && s.live.status === 'play' && Date.now() - s.live.updated < 120000) throw bad('A live game is running');
    let pack = null;                                               // a Trivia pack from the 🧠 Trivia packs extension
    if (m.game === 'trivia' && Array.isArray(m.questions) && m.questions.length) {
      pack = m.questions.slice(0, 10).map(q => {
        const options = (Array.isArray(q.options) ? q.options : []).slice(0, 4).map(o => cleanText(o, 60, 'answer')), answer = Number(q.answer);
        if (options.length < 2 || !(answer >= 0 && answer < options.length)) throw bad('A pack question is broken');
        return [cleanText(q.q, 160, 'question'), options, answer];
      });
      if (pack.length < 3) throw bad('A pack needs at least 3 questions');
    }
    s.live = { pack, packName: pack ? cleanText(m.packName, 40, 'pack name') : '', game: m.game, status: 'lobby', ready: { [who]: true }, round: 0, rounds: m.game === 'trivia' ? (pack ? pack.length : 7) : 5, points: { owner: 0, guest: 0 }, log: [], updated: Date.now(), by: who };
  },
  async 'live.ready'(s, who) {
    const L = s.live; if (!L || L.status !== 'lobby') throw bad('No game is waiting');
    L.ready[who] = true; L.updated = Date.now();
    if (L.ready.owner && L.ready.guest) { L.status = 'play'; nextRound(L); }
  },
  async 'live.answer'(s, who, m) {
    const L = s.live; if (!L || L.status !== 'play' || L.phase !== 'q') return;
    const now = Date.now();
    if (L.game === 'trivia') {
      if (now < L.at || L.ans[who] !== undefined) return;
      const i = Number(m.i); L.ans[who] = i;
      if (i === L.q[2] && !L.first) { L.first = who; L.points[who]++; }
      if ((L.ans.owner !== undefined && L.ans.guest !== undefined) || L.first) reveal(L);
    } else {
      if (L.tap[who] !== undefined) return;
      if (now < L.at - 150) { L.tap[who] = -1; L.points[other(who)]++; L.first = other(who); L.false = who; return reveal(L); }   // false start
      const ms = Math.round(Number(m.ms));
      L.tap[who] = ms >= 80 && ms <= 3000 ? ms : 3000;
      if (L.tap.owner !== undefined && L.tap.guest !== undefined) {
        const a = L.tap.owner, b = L.tap.guest; L.first = a === b ? 'draw' : (a < b ? 'owner' : 'guest');
        if (L.first !== 'draw') L.points[L.first]++;
        reveal(L);
      }
    }
    L.updated = now;
  },
  async 'live.leave'(s, who) { if (s.live) { if (s.live.status === 'play') { s.live.status = 'done'; s.live.left = who; } else s.live = null; } }
};
function score(s, type, winner) {
  s.scores.byType[type] = s.scores.byType[type] || { owner: 0, guest: 0, draw: 0 };
  if (winner === 'owner' || winner === 'guest') { s.scores[winner]++; s.scores.byType[type][winner]++; }
  else if (winner === 'both') { s.scores.owner++; s.scores.guest++; s.scores.byType[type].owner++; s.scores.byType[type].guest++; }
  else s.scores.byType[type].draw++;
}
/* live rounds: q (question / wait for GO) → r (reveal 3 s) → next … The clients send {t:'tick'} every second,
   so the server moves on when a deadline has passed – no timers needed in the object. */
function nextRound(L) {
  L.round++; L.phase = 'q'; L.first = null; L.false = null;
  const now = Date.now();
  if (L.game === 'trivia') { L.q = L.pack ? L.pack[L.round - 1] : pick(TRIVIA.filter(q => !L.log.includes(q[0]))); L.log.push(L.q[0]); L.ans = {}; L.at = now + 3000; L.until = L.at + 12000; }
  else { L.tap = {}; L.at = now + 1500 + rint(2500); L.until = L.at + 3000; }
}
function reveal(L) { L.phase = 'r'; L.until = Date.now() + 3000; L.updated = Date.now(); }
function liveAdvance(s) {
  const L = s.live; if (!L || L.status !== 'play') return false;
  const now = Date.now();
  if (now - L.updated > 120000) { L.status = 'done'; L.stale = true; return true; }
  if (now < L.until) return false;
  if (L.phase === 'q') { if (L.game === 'reaction') { ['owner', 'guest'].forEach(w => { if (L.tap[w] === undefined) L.tap[w] = 3000; }); } reveal(L); return true; }
  if (L.round >= L.rounds) {
    L.status = 'done';
    L.winner = L.points.owner === L.points.guest ? 'draw' : L.points.owner > L.points.guest ? 'owner' : 'guest';
    score(s, L.game, L.winner);
  } else nextRound(L);
  L.updated = now;
  return true;
}
function liveView(L, who) {
  if (!L) return null;
  const v = Object.assign({}, L);
  if (L.game === 'trivia' && L.q) v.q = { text: L.q[0], options: L.q[1], answer: L.phase === 'r' ? L.q[2] : null };
  if (L.phase === 'q' && L.game === 'trivia' && L.ans) v.ans = { [who]: L.ans[who], [other(who)]: L.ans[other(who)] !== undefined ? 'answered' : undefined };
  delete v.log; delete v.pack;
  return v;
}

// for the tests (not used by Cloudflare)
export const _test = { GAMES, wordScore, four, checkShips, view, WEEK, newCode, NOT_PG, cleanText, liveAdvance, nextRound, ACTIONS };
