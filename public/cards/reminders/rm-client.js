/*
 * ============================================================================
 *  rm-client.js – Reminders: talks to your reminder helper (also loaded by Flashcards)
 * ============================================================================
 *  The reminders themselves are synced records (reminders/list.json), so PC and iPhone
 *  share the same list:
 *    { id, title, body, kind: 'daily'|'weekly'|'once', time 'HH:MM', days [0-6], date, url, on }
 *  Also made here: 💧🧍 nudges from the Water & posture card (nudges/settings.json, id 'settings').
 *    { id: 'auto', flash: { on, time }, exam: { on, time } }   the automatic reminders
 *
 *  Each DEVICE decides itself whether it gets them ("Turn on on this device"):
 *    RM.enable()   asks for notification permission, makes a push subscription with the
 *                  helper's public key and sends subscription + list to the helper (/save)
 *    RM.disable()  removes the subscription and tells the helper (/delete)
 *    RM.push()     sends the current list again (after every change, debounced: RM.soon())
 *    RM.test()     the helper sends a test notification
 *    RM.list()     what is sent: your reminders that are on + the automatic ones
 *                    🗂️ flashcards: kind 'flash' – the helper only sends it when cards are due
 *                       (RM.flashDueAt() = when the next flashcard is due, sent along)
 *                    🎓 exams: one-time reminders 7, 3 and 1 day before each exam
 *                    💊 medicine times, 🏠 documents/warranties (30 + 7 days before), 🚗 car checks
 *                    (14 + 3 days before) and 🔁 subscription renewals (3 days before)
 *    RM.makeKeys() makes the VAPID key pair + a helper key for the Cloudflare setup
 *
 *  Saved on this device only (never synced, never in a backup):
 *    hub:rmHelper  { url, key }  the helper address and its key
 *    hub:rmDevice  { id, on }    this device's random id and whether reminders are on here
 * ============================================================================
 */
window.RM = window.RM || {};
(function (RM) {
  'use strict';
  RM.store = HUB.records('reminders', 'reminders/list.json');
  RM.helper = () => Object.assign({ url: '', key: '' }, HUB.store.get('rmHelper', {}) || {});
  RM.setHelper = h => HUB.store.set('rmHelper', { url: String(h.url || '').trim().replace(/\/+$/, ''), key: String(h.key || '').trim() });
  RM.device = () => { let d = HUB.store.get('rmDevice', null); if (!d || !d.id) { d = { id: HUB.newId() + HUB.newId(), on: false }; HUB.store.set('rmDevice', d); } return d; };
  RM.ready = () => { const h = RM.helper(); return /^https:\/\/[^\s/]+/.test(h.url) && h.key.length >= 24; };
  RM.supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  RM.auto = () => Object.assign({ id: 'auto', flash: { on: true, time: '19:00' }, exam: { on: true, time: '18:00' } }, RM.store.get('auto') || {});

  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };

  async function call(path, body) {
    const h = RM.helper();
    if (!RM.ready()) throw new Error('Set up the reminder helper first');
    const res = await fetch(h.url + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'X-Helper-Key': h.key }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' });
    let data = {}; try { data = await res.json(); } catch { /* not JSON */ }
    if (!res.ok) throw new Error(data.error || `helper answered ${res.status}`);
    return data;
  }

  RM.flashDueAt = () => {
    const cards = (HUB.store.get('rec:flashcards', []) || []).filter(c => !c.deleted);
    return cards.length ? Math.min(...cards.map(c => c.due || 0)) : 0;
  };

  RM.list = () => {
    const out = RM.store.all().filter(r => r.id !== 'auto' && r.on !== false).map(r => ({ id: r.id, title: r.title, body: r.body, kind: r.kind, time: r.time, days: r.days || [], date: r.date || '', url: r.url || './' }));
    const a = RM.auto();
    if (a.flash.on) out.push({ id: 'auto-flash', kind: 'flash', time: a.flash.time, title: '🗂️ Flashcards are waiting', body: 'A few minutes of review keeps them in your memory.', url: './cards/flashcards/' });
    if (a.exam.on) {
      const today = HUB.data ? HUB.data.dayKey() : new Date().toISOString().slice(0, 10);
      (HUB.store.get('rec:exams', []) || []).filter(e => !e.deleted && e.date && !e.result).forEach(e => [7, 3, 1].forEach(n => {
        const d = new Date(e.date + 'T12:00'); d.setDate(d.getDate() - n);
        const key = HUB.data ? HUB.data.dayKey(d.getTime()) : d.toISOString().slice(0, 10);
        if (key >= today) out.push({ id: `auto-ex-${e.id}-${n}`.slice(0, 40), kind: 'once', date: key, time: a.exam.time, title: `🎓 ${e.name}: ${n === 1 ? 'tomorrow!' : n + ' days left'}`, body: n === 1 ? 'Get some sleep – you are prepared.' : 'Check your plan and readiness in Exam Planner.', url: './cards/exams/' });
      }));
    }
    // 🏅 certifications: one-time reminders 60, 30 and 7 days before they expire (Certifications card)
    if (a.exam.on) (HUB.store.get('rec:certs', []) || []).filter(c => !c.deleted && c.expires).forEach(c => [60, 30, 7].forEach(n => {
      const d = new Date(c.expires + 'T12:00'); d.setDate(d.getDate() - n);
      const key = HUB.data ? HUB.data.dayKey(d.getTime()) : d.toISOString().slice(0, 10);
      if (key >= (HUB.data ? HUB.data.dayKey() : '')) out.push({ id: `auto-ce-${c.id}-${n}`.slice(0, 40), kind: 'once', date: key, time: a.exam.time, title: `🏅 ${c.name} expires in ${n} days`, body: 'Plan the renewal in Certifications.', url: './cards/certs/' });
    }));
    // 🎂 important dates (Important dates card): every reminder of the next occurrence
    // gift ideas linked to the date (Gift ideas card) go into the reminder text
    const gifts = (HUB.store.get('rec:gifts', []) || []).filter(i => !i.deleted && i.status === 'idea');
    const giftText = d => { const g = gifts.filter(i => i.occasion === d.id); return g.length ? `🎁 Your ideas: ${g.slice(0, 3).map(i => i.text).join(', ')}`.slice(0, 150) : ''; };
    if (window.DTR) (HUB.store.get('rec:dates', []) || []).filter(d => !d.deleted).forEach(d => {
      const occ = DTR.next(d); if (!occ) return;
      DTR.reminderTimes(d, occ).forEach((r, k) => {
        if (r.date < (HUB.data ? HUB.data.dayKey() : '')) return;
        const left = DTR.daysTo(occ, r.date);
        out.push({ id: `dt-${String(d.id).slice(0, 12)}-${k}`.replace(/[^a-z0-9-]/gi, ''), kind: 'once', date: r.date, time: r.time, title: `${d.icon || '📅'} ${d.title}${left > 0 ? ` in ${left} day${left === 1 ? '' : 's'}` : r.unit === 'hours' ? ` in ${r.n} hours` : ' – today!'}`, body: giftText(d) || (d.notes ? d.notes.slice(0, 150) : 'Open Important dates in Cardex'), url: giftText(d) ? './cards/gifts/' : './cards/dates/' });
      });
    });
    // 💊 medicine doses (daily at their times), 🏠 expiring documents & warranties, 🚗 car checks,
    // 🔁 subscription renewals – one-time reminders some days before (at 12:00)
    const recs = n => (HUB.store.get('rec:' + n, []) || []).filter(r => !r.deleted);
    const todayK = HUB.data ? HUB.data.dayKey() : '';
    const before = (date, days) => { const d = new Date(date + 'T12:00'); d.setDate(d.getDate() - days); return HUB.data.dayKey(d.getTime()); };
    const safeId = s => s.replace(/[^a-z0-9-]/gi, '').slice(0, 40);
    // 💧🧍 gentle nudges (Water & posture card): one daily reminder per slot between "from" and "to"
    const ns = recs('nudges').find(r => r.id === 'settings');
    if (ns) [['water', '💧 Time for a glass of water', 'A few sips keep your head clear.', './cards/nudges/'], ['posture', '🧍 Posture check', 'Shoulders down, back straight – stand up and stretch for a minute.', './cards/nudges/']].forEach(([k, title, body, url]) => {
      const c = ns[k]; if (!c || !c.on) return;
      const m = t => +t.slice(0, 2) * 60 + +t.slice(3), every = Math.max(30, Math.min(240, Number(c.every) || 90));
      for (let t = m(c.from || '09:00'), n = 0; t <= m(c.to || '21:00') && n < 16; t += every, n++) out.push({ id: safeId(`nd-${k}-${n}`), kind: 'daily', time: `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, title, body, url });
    });
    // 📊 Weekly digest: one weekly reminder on the day and time chosen in that card
    const dg = recs('digest').find(r => r.id === 'settings');
    if (dg && dg.remind && /^\d\d:\d\d$/.test(dg.time || '')) out.push({ id: 'digest-weekly', kind: 'weekly', time: dg.time, days: [Number(dg.day) || 0], title: '📊 Your week in Cardex', body: 'Your weekly digest is ready – see how the week went.', url: './cards/digest/' });
    recs('meds').filter(m => m.type === 'med' && m.remind && !m.paused).forEach(m => (m.times || []).forEach((t, i) => { if (/^\d\d:\d\d$/.test(t)) out.push({ id: safeId(`md-${m.id}-${i}`), kind: 'daily', time: t, title: `💊 ${m.name}`, body: m.dose ? `Time for ${m.dose}` : 'Time for your dose', url: './cards/meds/' }); }));
    recs('home').filter(x => x.remind !== false && (x.expires || x.warranty)).forEach(x => { const d = x.expires || x.warranty; [30, 7].forEach(n => { const k = before(d, n); if (k >= todayK) out.push({ id: safeId(`hm-${x.id}-${n}`), kind: 'once', date: k, time: '12:00', title: `${x.expires ? '📄' : '🧾'} ${x.name}: ${x.expires ? 'expires' : 'warranty ends'} in ${n} days`, body: 'Open Home & documents in Cardex.', url: './cards/home/' }); }); });
    recs('car').filter(x => x.type === 'due' && x.date).forEach(x => [14, 3].forEach(n => { const k = before(x.date, n); if (k >= todayK) out.push({ id: safeId(`car-${x.id}-${n}`), kind: 'once', date: k, time: '12:00', title: `🚗 ${x.what} in ${n} days`, body: x.vehicleName || 'Vehicle log', url: './cards/car/' }); }));
    recs('budget').filter(x => x.type === 'sub' && x.next && x.remind !== false).forEach(x => { const k = before(x.next, 3); if (k >= todayK) out.push({ id: safeId(`sub-${x.id}`), kind: 'once', date: k, time: '12:00', title: `🔁 ${x.name} renews in 3 days`, body: `${x.amount || ''} – cancel in time if you don't use it.`, url: './cards/budget/' }); });
    return out;
  };

  async function subscription(create) {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub && create) {
      const { publicKey } = await call('/key');
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(publicKey) });
    }
    return sub;
  }

  RM.push = async () => {
    const dev = RM.device();
    if (!dev.on || !RM.ready() || !RM.supported()) return false;
    const sub = await subscription(false);
    if (!sub) return false;
    const r = await call('/save', { id: dev.id, sub: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, name: /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : 'Computer', reminders: RM.list(), flashDueAt: RM.flashDueAt(), siteAlerts: HUB.store.get('siteAlerts', false) === true });
    HUB.store.set('rmLastPush', Date.now());
    return r;
  };
  let t = null;
  RM.soon = () => { clearTimeout(t); t = setTimeout(() => RM.push().catch(e => console.warn('reminders:', e.message)), 3000); };

  RM.enable = async () => {
    if (!RM.supported()) throw new Error(/iPhone|iPad/.test(navigator.userAgent) ? 'On iPhone: add Cardex to the Home Screen first (iOS 16.4+), then open it from there' : 'This browser does not support push notifications');
    const p = await Notification.requestPermission();
    if (p !== 'granted') throw new Error('Notifications are blocked – allow them in the settings');
    await subscription(true);
    const d = RM.device(); d.on = true; HUB.store.set('rmDevice', d);
    return RM.push();
  };
  RM.disable = async () => {
    const d = RM.device(); d.on = false; HUB.store.set('rmDevice', d);
    try { const sub = await subscription(false); if (sub) await sub.unsubscribe(); } catch { /* already gone */ }
    if (RM.ready()) await call('/delete', { id: d.id }).catch(() => null);
  };
  RM.test = async () => { await RM.push(); return call('/test', { id: RM.device().id }); };

  /** new keys for the Cloudflare setup: VAPID pair (public: raw P-256 point, private: "d") + a helper key */
  RM.makeKeys = async () => {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const pub = b64u(await crypto.subtle.exportKey('raw', k.publicKey));
    const jwk = await crypto.subtle.exportKey('jwk', k.privateKey);
    return { publicKey: pub, privateKey: jwk.d, helperKey: b64u(crypto.getRandomValues(new Uint8Array(32))) };
  };

  // keep the helper up to date when reminders change on another device or here
  RM.store.onChange(() => RM.soon());
})(window.RM);
