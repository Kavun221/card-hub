/*
 * ============================================================================
 *  sync.js – keeps your data the same on every device, through a PRIVATE GitHub
 *  repository (default name: card-hub-data). Used by Quiz Trainer and Study Timer;
 *  set up in the "GitHub Sync" card.
 * ============================================================================
 *  How it works
 *    Each card saves its data as JSON files in your private repository, using the
 *    GitHub REST API (api.github.com/repos/<you>/<repo>/contents/<file>).
 *    Every device keeps its own copy (so everything works offline) and merges with
 *    the GitHub copy when it can: new things from both sides are kept, deletions are
 *    remembered as "tombstones" so they spread too, and when the same item was changed
 *    on two devices the newest change wins.
 *
 *  Your "login" = a fine-grained personal access token that can ONLY read/write that
 *  one private repository. It is typed in once per device and kept only in that
 *  browser/app (localStorage). It is never in the code, never on GitHub.
 *  The repository must be private – a public one is refused.
 *
 *  Functions (HUB.sync)
 *    settings() / save(s) / forget()   repository + token for this device
 *    isOn()                            is sync set up on this device?
 *    test(s)                           checks token + repo (private? can write?)
 *    read(path)                        -> { data, sha }   (data null if the file doesn't exist)
 *    write(path, data, sha, msg)       -> new sha; throws { conflict: true } if someone changed it meanwhile
 *    update(path, merge, local)        read → merge(remote, local) → write, retried on conflict
 *    readBytes(path) / writeBytes(path, bytes, msg)   binary files (Library covers and book copies)
 *    remove(path)                      delete a file (ignored if it is already gone)
 *    mergeById(a, b)                   merge two lists of { id, updated, deleted? } items
 *    status(card, state, text)         remembers the last result per card (shown in the Sync card)
 *    onStatus(fn)                      get told when the status changes (for the ☁ badge)
 *    cooldownLeft()                    ms to wait after GitHub said “slow down” (0 = go ahead)
 *
 *  Robustness (many cards, many tabs, many devices – even several people on one data repo):
 *    • every request has a 20 s timeout and at most 3 run at the same time on a page (queue)
 *    • network errors, 5xx, 429 and GitHub's rate limits are retried with exponential backoff
 *      + jitter (0.6 s, 1.2 s, 2.4 s …); a hard rate limit sets a shared COOLDOWN
 *      (hub:syncCooldown) so every card on every tab pauses until GitHub allows requests again
 *    • writes to the same file are serialised across tabs with the Web Locks API (when the
 *      browser has it), and writes are spaced at least 0.4 s apart (GitHub's secondary limits)
 *    • update() re-reads and re-merges on a conflict up to 6 times with growing, random waits, so
 *      two people saving the same file at once both keep their changes
 *    • navigator.onLine = false → “offline” at once, without waiting for a timeout
 * ============================================================================
 */
window.HUB = window.HUB || {};
(function (HUB) {
  'use strict';
  const API = 'https://api.github.com';
  const KEY = 'sync';               // HUB.store key: { owner, repo }
  const TOKEN = 'hub:syncToken';    // localStorage key for the token (this device only)
  const listeners = [];

  const sync = HUB.sync = {};

  sync.settings = () => {
    const s = HUB.store.get(KEY, {}) || {};
    let token = '';
    try { token = localStorage.getItem(TOKEN) || ''; } catch { /* storage blocked */ }
    return { owner: s.owner || '', repo: s.repo || 'card-hub-data', token };
  };
  sync.save = ({ owner, repo, token }) => {
    HUB.store.set(KEY, { owner: owner.trim(), repo: repo.trim() });
    try { localStorage.setItem(TOKEN, token.trim()); } catch { /* storage blocked */ }
  };
  sync.forget = () => {
    try { localStorage.removeItem(TOKEN); } catch { /* ignore */ }
    HUB.store.set(KEY, {});
    HUB.store.set('syncStatus', {});
  };
  sync.isOn = () => { const s = sync.settings(); return !!(s.owner && s.repo && s.token); };

  const validName = s => /^[A-Za-z0-9_.-]{1,100}$/.test(s);
  const pathUrl = (s, path) => `${API}/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;

  /* --------------------------- request pipeline --------------------------- */
  const MAX_PARALLEL = 3, TIMEOUT = 20000, TRIES = 4;
  let running = 0, lastWrite = 0;
  const waiting = [];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const slot = () => new Promise(r => { if (running < MAX_PARALLEL) { running++; r(); } else waiting.push(r); });
  const release = () => { const next = waiting.shift(); if (next) next(); else running--; };
  sync.cooldownLeft = () => Math.max(0, (Number(HUB.store.get('syncCooldown', 0)) || 0) - Date.now());
  const offline = msg => { const e = new Error(msg || 'offline – no connection to GitHub'); e.offline = true; return e; };

  /** one GitHub request with timeout, a parallel limit, retries with backoff and the shared cooldown */
  async function call(url, s, opts = {}) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw offline();
    const wait = sync.cooldownLeft();
    if (wait > 0) { const e = offline(`GitHub asked to slow down – sync resumes at ${new Date(Date.now() + wait).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`); e.cooldown = true; throw e; }
    const isWrite = opts.method && opts.method !== 'GET';
    for (let attempt = 0; ; attempt++) {
      await slot();
      let res;
      try {
        if (isWrite) { const gap = 400 - (Date.now() - lastWrite); if (gap > 0) await sleep(gap); lastWrite = Date.now(); }
        const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), TIMEOUT);
        try {
          res = await fetch(url, Object.assign({}, opts, {
            cache: 'no-store', signal: ctl ? ctl.signal : undefined,
            headers: Object.assign({ Authorization: `Bearer ${s.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {})
          }));
        } finally { if (t) clearTimeout(t); }
      } catch {
        res = null;
      } finally { release(); }
      // decide: done, retry, or stop
      const limited = res && (res.status === 429 || (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0'));
      const retryable = !res || res.status >= 500 || limited;
      if (!retryable) return res;
      if (limited) {
        const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000, after = Number(res.headers.get('retry-after')) * 1000;
        const until = after > 0 ? Date.now() + after : reset > Date.now() ? reset : Date.now() + 2000 * 2 ** attempt;   // no hint: 2 s, 4 s, 8 s …
        if (until - Date.now() > 30000 || attempt >= TRIES - 1) { HUB.store.set('syncCooldown', until); const e = offline(`GitHub's limit is reached – sync resumes at ${new Date(until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`); e.cooldown = true; throw e; }
        await sleep(until - Date.now() + 250); continue;
      }
      if (attempt >= TRIES - 1) { if (!res) throw offline(); return res; }
      await sleep(600 * 2 ** attempt + Math.random() * 400);
    }
  }
  /** serialise writes to one file across tabs of this browser (Web Locks), else just run */
  const withLock = (path, fn) => (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request) ? navigator.locks.request('cardex-sync:' + path, fn) : fn();
  const httpError = async (res, what) => {
    const e = new Error(
      res.status === 401 ? 'the token is wrong or has expired – make a new one in the GitHub Sync card'
        : res.status === 403 ? 'the token is not allowed to do this (it needs “Contents: Read and write” on the data repository)'
          : res.status === 404 ? 'repository not found – check the name, and that the token includes this repository'
            : `${what} failed (GitHub answered ${res.status})`);
    e.status = res.status;
    return e;
  };

  // UTF-8 safe base64 (GitHub stores file contents as base64)
  const toB64 = text => {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const fromB64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

  sync.test = async s => {
    if (!validName(s.owner) || !validName(s.repo)) throw new Error('write your GitHub user name and the repository name');
    if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(s.token)) throw new Error('that does not look like a GitHub token (it starts with github_pat_)');
    const res = await call(`${API}/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}`, s);
    if (!res.ok) throw await httpError(res, 'Checking the repository');
    const repo = await res.json();
    if (!repo.private) throw new Error(`“${s.repo}” is PUBLIC – anyone could read your data. Make it private (repository Settings → Danger Zone → Change visibility) or use another repository.`);
    // prove we can write: create/update a small marker file
    const old = await sync.read('card-hub-sync.json', s);
    await sync.write('card-hub-sync.json', { app: 'Cardex', note: 'Data for Cardex sync. Do not make this repository public.', checked: new Date().toISOString() }, old.sha, 'Cardex: sync check', s);
    return repo;
  };

  sync.read = async (path, s = sync.settings()) => {
    const res = await call(pathUrl(s, path), s);
    if (res.status === 404) return { data: null, sha: null };
    if (!res.ok) throw await httpError(res, 'Reading ' + path);
    const meta = await res.json();
    let text;
    if (meta.encoding === 'base64' && meta.content !== undefined && meta.content !== '') text = fromB64(meta.content);
    else {   // files over 1 MB: ask for the raw file
      const raw = await call(pathUrl(s, path), s, { headers: { Accept: 'application/vnd.github.raw+json' } });
      if (!raw.ok) throw await httpError(raw, 'Reading ' + path);
      text = await raw.text();
    }
    let data = null;
    try { data = JSON.parse(text); } catch { throw new Error(path + ' on GitHub is not valid JSON'); }
    return { data, sha: meta.sha };
  };

  sync.write = async (path, data, sha, message, s = sync.settings()) => {
    const body = { message: message || 'Cardex sync', content: toB64(JSON.stringify(data)) };
    if (sha) body.sha = sha;
    const res = await call(pathUrl(s, path), s, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.status === 409 || (res.status === 422 && !sha)) { const e = new Error('changed on another device'); e.conflict = true; throw e; }
    if (!res.ok) throw await httpError(res, 'Saving ' + path);
    return (await res.json()).content.sha;
  };

  /**
   * Read the GitHub copy, merge it with the local data, write back if anything changed.
   * merge(remote|null, local) must return the merged data. Returns the merged data.
   */
  sync.update = (path, merge, local, message) => withLock(path, async () => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const remote = await sync.read(path);
      const merged = merge(remote.data, local);
      if (remote.data && JSON.stringify(merged) === JSON.stringify(remote.data)) return merged;
      try { await sync.write(path, merged, remote.sha, message); return merged; }
      catch (e) { if (!e.conflict) throw e; await sleep(300 * 2 ** attempt + Math.random() * 700); }   // someone else saved: re-read and merge again
    }
    throw new Error('GitHub copy kept changing – try again');
  });

  /* ------------------------------ binary files ----------------------------- */
  const bytesToB64 = bytes => {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  /** Read a binary file → Uint8Array, or null if it doesn't exist. */
  sync.readBytes = async (path, s = sync.settings()) => {
    const res = await call(pathUrl(s, path), s, { headers: { Accept: 'application/vnd.github.raw+json' } });
    if (res.status === 404) return null;
    if (!res.ok) throw await httpError(res, 'Reading ' + path);
    return new Uint8Array(await res.arrayBuffer());
  };
  /** Write a binary file (creates or replaces it). */
  sync.writeBytes = async (path, bytes, message, s = sync.settings()) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const meta = await call(pathUrl(s, path), s);
      const sha = meta.ok ? (await meta.json()).sha : null;
      const res = await call(pathUrl(s, path), s, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ message: message || 'Cardex sync', content: bytesToB64(bytes) }, sha ? { sha } : {})) });
      if (res.ok) return;
      if (res.status !== 409) throw await httpError(res, 'Saving ' + path);
    }
    throw new Error('GitHub copy kept changing – try again');
  };
  /** Delete a file from the repository. */
  sync.remove = async (path, message, s = sync.settings()) => {
    const meta = await call(pathUrl(s, path), s);
    if (meta.status === 404) return;
    if (!meta.ok) throw await httpError(meta, 'Reading ' + path);
    const { sha } = await meta.json();
    const res = await call(pathUrl(s, path), s, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: message || 'Cardex sync', sha }) });
    if (!res.ok && res.status !== 404) throw await httpError(res, 'Deleting ' + path);
  };

  /** Merge lists of { id, updated, deleted? }: union by id, newest `updated` wins (deleted items stay as tombstones). */
  sync.mergeById = (a = [], b = []) => {
    const map = new Map();
    [...(a || []), ...(b || [])].forEach(item => {
      if (!item || !item.id) return;
      const cur = map.get(item.id);
      if (!cur || (item.updated || 0) > (cur.updated || 0)) map.set(item.id, item);
    });
    return [...map.values()];
  };

  sync.status = (card, state, text) => {
    const all = HUB.store.get('syncStatus', {}) || {};
    all[card] = { state, text: text || '', at: Date.now() };
    HUB.store.set('syncStatus', all);
    listeners.forEach(fn => { try { fn(card, all[card]); } catch { /* ignore */ } });
  };
  sync.onStatus = fn => listeners.push(fn);

  /**
   * sync.badge(card, onClickSync) – a small "☁ Synced 19:03" pill for a card's header.
   * Clicking it syncs now; when sync isn't set up it links to the GitHub Sync card.
   */
  sync.badge = (card, run) => {
    const b = HUB.el('button', 'sync-badge'); b.type = 'button';
    const draw = () => {
      if (!sync.isOn()) { b.textContent = '☁ Sync off'; b.title = 'Set up GitHub Sync to use your data on all devices'; b.dataset.state = 'off'; return; }
      const st = (HUB.store.get('syncStatus', {}) || {})[card];
      const t = st ? new Date(st.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const label = !st ? '☁ Not synced yet' : st.state === 'syncing' ? '☁ Syncing…' : st.state === 'ok' ? `☁ Synced ${t}` : st.state === 'offline' ? '☁ Offline – saved here' : '⚠ Sync problem';
      b.textContent = label; b.dataset.state = st ? st.state : 'none';
      b.title = st && st.text ? st.text : 'Click to sync now';
    };
    b.onclick = () => { if (!sync.isOn()) location.href = HUB.root() + 'cards/sync/index.html'; else run(); };
    sync.onStatus(c => { if (c === card) draw(); });
    draw();
    return b;
  };
})(window.HUB);
