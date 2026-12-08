/*
 * ============================================================================
 *  couple.js – the connection to the Couple helper, shared by the Couple extensions
 * ============================================================================
 *  💞 Couple space, 🫙 Memory jar, 💌 Date night, 🎲 Couple games and ⚡ Live duel all talk to
 *  ONE Cloudflare worker (tools/couple-helper). The worker keeps the shared space and backs it up
 *  to the owner's private GitHub repo – the GitHub token never comes to the browser.
 *
 *  Saved on this device (localStorage hub:couple – never synced, never in a backup):
 *    { url, role: 'owner'|'guest', key }   key = the owner key (owner) or the device token (partner)
 *
 *  COUPLE.ready()            true when this device is connected to a space
 *  COUPLE.setup(url,key)     owner: save the helper address + owner key and test them
 *  COUPLE.join(url,code,name) partner: turn a one-time code into a device token
 *  COUPLE.invite()           owner: a new one-time code { code, expires }
 *  COUPLE.revoke(purge)      owner: remove the partner's devices (purge = also delete what they added)
 *  COUPLE.forget()           partner: 🚪 leave and delete everything I added (then forget the connection)
 *  COUPLE.leave()            forget the connection on this device
 *  COUPLE.start(onState)     load the space, then keep it live (WebSocket; if that fails, ask every 5 s)
 *  COUPLE.act(action)        a change, e.g. { type: 'memory.add', text } → resolves with the new state
 *  COUPLE.send(msg)          the same but over the WebSocket when it is open (live games: faster)
 *  COUPLE.photo(id)          a photo as an object URL (fetched with the key, cached)
 *  COUPLE.shrink(file)       a picture → a small JPEG data URL (max 1024 px, ≤ ~350 KB)
 *  COUPLE.now()              the helper's clock (live games use it so both see GO at the same time)
 *  COUPLE.me / partner / name(who) / online / state
 *  COUPLE.gate(root)         draws "connect first" with a link to 💞 Couple space; returns false then
 *  COUPLE.hug(kind, note)    💗 "thinking of you" – your partner sees floating hearts on any Couple page
 *                            (and a banner on the main page) the next time they open Cardex
 *  COUPLE.peek()             main page: one quick look for new hearts (no WebSocket)
 * ============================================================================
 */
(function () {
  'use strict';
  const KEY = 'couple';
  const C = window.COUPLE = { me: null, state: null, online: { owner: false, guest: false }, offset: 0 };
  const listeners = [];
  let ws = null, poll = null, retry = 0, ticker = null, started = false;
  const photos = new Map();

  const cfg = () => HUB.store.get(KEY, null) || {};
  const base = () => String(cfg().url || '').replace(/\/+$/, '');
  C.ready = () => !!(cfg().url && cfg().key);
  C.role = () => cfg().role || null;
  C.partner = () => (C.me === 'owner' ? 'guest' : 'owner');
  C.name = who => (C.state && C.state.names && C.state.names[who]) || (who === 'owner' ? 'Owner' : 'Partner');
  C.now = () => Date.now() + C.offset;
  const validUrl = u => /^https:\/\/[a-z0-9.-]+\.workers\.dev\/?$/i.test(u) || /^http:\/\/(127\.0\.0\.1|localhost):\d+\/?$/.test(u);

  async function api(path, body, method, url, key) {
    const u = (url || base()) + '/couple/' + path, k = key || cfg().key;
    let res;
    try {
      res = await fetch(u, { method: method || (body ? 'POST' : 'GET'), cache: 'no-store', headers: Object.assign({ 'Content-Type': 'application/json' }, k ? { Authorization: 'Bearer ' + k } : {}), body: body ? JSON.stringify(body) : undefined });
    } catch { throw new Error('No connection to the Couple helper'); }
    let j = {}; try { j = await res.json(); } catch { /* not JSON */ }
    if (!res.ok) throw new Error(j.error || `The helper answered ${res.status}`);
    if (j.now) C.offset = j.now - Date.now();
    return j;
  }
  function take(j) {
    if (!j || !j.state) return;
    C.me = j.me || C.me; C.state = j.state; if (j.online) C.online = j.online;
    listeners.forEach(fn => { try { fn(C.state); } catch (e) { console.error(e); } });
    arrivals();
    tickIfLive();
  }

  C.setup = async (url, key) => {
    url = String(url || '').trim().replace(/\/+$/, '');
    if (!validUrl(url)) throw new Error('The helper address must look like https://name.yourname.workers.dev');
    const j = await api('state', null, 'GET', url, key);
    if (j.me !== 'owner') throw new Error('That is not the owner key');
    HUB.store.set(KEY, { url, role: 'owner', key });
    return j;
  };
  C.join = async (url, code, name) => {
    url = String(url || '').trim().replace(/\/+$/, '');
    if (!validUrl(url)) throw new Error('This invite link is broken – ask for a new one');
    const j = await api('join', { code, name }, 'POST', url, '');
    HUB.store.set(KEY, { url, role: 'guest', key: j.token });
    return j;
  };
  C.invite = () => api('invite', {});
  C.revoke = purge => api('revoke', purge ? { purge: true } : {});
  C.forget = async () => { await api('forget', {}); C.leave(); };
  C.leave = () => { try { localStorage.removeItem('hub:' + KEY); } catch { /* storage off */ } stop(); C.me = null; C.state = null; };
  C.inviteLink = () => {
    const root = location.href.replace(/cards\/[^/]+\/.*$/, '');
    const enc = btoa(base()).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return root + 'cards/couple/#join=' + enc;      // the helper address only – the code is shared separately
  };
  C.on = fn => listeners.push(fn);
  C.act = async action => { const j = await api('act', action); take(j); return j.state; };
  C.send = msg => {
    if (ws && ws.readyState === 1) { ws.send(JSON.stringify(msg)); return Promise.resolve(); }
    return C.act(msg);
  };

  /* ---------------------------- live connection ---------------------------- */
  C.start = async onState => {
    if (onState) C.on(onState);
    if (!C.ready()) return null;
    const j = await api('state'); take(j);
    if (!started) { started = true; connect(); document.addEventListener('visibilitychange', () => { if (!document.hidden && (!ws || ws.readyState > 1)) connect(); }); }
    return C.state;
  };
  async function connect() {
    if (!C.ready() || (ws && ws.readyState <= 1)) return;
    try {
      const { ticket } = await api('ticket', {});
      const u = base().replace(/^http/, 'ws') + '/couple/ws?ticket=' + encodeURIComponent(ticket);
      ws = new WebSocket(u);
      ws.onopen = () => { retry = 0; clearInterval(poll); poll = null; };
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.now) C.offset = m.now - Date.now(); if (m.t === 'state') take(m); if (m.t === 'error') HUB.toast(m.error); };
      ws.onclose = e => { ws = null; if (e.code === 4001) { HUB.toast('You were removed from this Couple space'); C.leave(); return; } fallback(); setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++)); };
    } catch { fallback(); setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++)); }
  }
  function fallback() { if (!poll) poll = setInterval(() => { if (!document.hidden) api('state').then(take).catch(() => {}); }, 5000); }
  function stop() { clearInterval(poll); poll = null; clearInterval(ticker); ticker = null; if (ws) { try { ws.close(); } catch { /* closed */ } ws = null; } }
  // during a live game both pages say "tick" every second, so the helper can move to the next round
  function tickIfLive() {
    const live = C.state && C.state.live && C.state.live.status === 'play';
    if (live && !ticker) ticker = setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"t":"tick"}'); else api('state').then(take).catch(() => {}); }, 1000);
    if (!live && ticker) { clearInterval(ticker); ticker = null; }
  }

  /* --------------------------- 💗 thinking of you --------------------------- */
  C.hug = (kind, note) => C.act({ type: 'hug', kind, note });
  const SEEN = 'coupleHugSeen';
  function fresh() {
    const s = C.state; if (!s || !s.hugs || !C.me) return [];
    const seen = Number(HUB.store.get(SEEN, 0)) || 0;
    return s.hugs.filter(h => h.by === C.partner() && h.at > seen);
  }
  function arrivals() {
    const list = fresh(); if (!list.length) return;
    HUB.store.set(SEEN, list[0].at);
    const h = list[0];
    C.burst(h.kind);
    HUB.toast(`${h.kind} ${C.name(h.by)} is thinking of you${h.note ? ' – “' + h.note + '”' : ''}${list.length > 1 ? ` (+${list.length - 1})` : ''}`);
  }
  /** floating hearts across the screen */
  C.burst = (kind = '❤️') => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = HUB.el('div', 'cp-burst'); box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 18; i++) { const sp = HUB.el('span', '', kind); sp.style.left = (5 + Math.random() * 90) + '%'; sp.style.animationDelay = (Math.random() * 0.9) + 's'; sp.style.fontSize = (18 + Math.random() * 26) + 'px'; box.append(sp); }
    document.body.append(box); setTimeout(() => box.remove(), 3600);
  };
  C.peek = async () => {
    if (!C.ready()) return null;
    try { const j = await api('state'); C.me = j.me; C.state = j.state; const list = fresh(); if (list.length) HUB.store.set(SEEN, list[0].at); return { hugs: list, state: j.state }; } catch { return null; }
  };

  /* -------------------------------- photos -------------------------------- */
  C.photo = async id => {
    if (photos.has(id)) return photos.get(id);
    const p = fetch(base() + '/couple/photo?id=' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + cfg().key } })
      .then(r => { if (!r.ok) throw new Error('photo'); return r.blob(); }).then(b => URL.createObjectURL(b));
    photos.set(id, p);
    p.catch(() => photos.delete(id));
    return p;
  };
  C.shrink = (file, max = 1024) => new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) { reject(new Error('Choose a picture')); return; }
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      let q = 0.8, out = cv.toDataURL('image/jpeg', q);
      while (out.length > 480000 && q > 0.35) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that picture')); };
    img.src = url;
  });
  /** an <img> for a stored photo */
  C.img = (id, cls) => { const i = HUB.el('img', cls || 'cp-photo'); i.alt = ''; i.loading = 'lazy'; C.photo(id).then(u => { i.src = u; }).catch(() => { i.remove(); }); return i; };

  C.gate = root => {
    if (C.ready()) return true;
    const box = HUB.el('div', 'cp-gate');
    box.append(HUB.el('div', 'cp-gate-icon', '💞'), HUB.el('h2', '', 'Connect your Couple space first'),
      HUB.el('p', 'muted', 'The owner sets up the helper once and sends the partner an invite code. Then everything here is shared – live.'));
    const a = HUB.el('a', 'btn primary', 'Open 💞 Couple space'); a.href = HUB.root() + 'cards/couple/';
    box.append(a); root.append(box);
    return false;
  };
  C.status = el => {   // "● Sam is online" pill
    const draw = () => { el.textContent = ''; const on = C.online[C.partner()]; el.className = 'cp-online' + (on ? ' on' : ''); el.textContent = `${on ? '●' : '○'} ${C.name(C.partner())} ${on ? 'is here' : 'is away'}`; };
    C.on(draw); draw();
  };
})();
