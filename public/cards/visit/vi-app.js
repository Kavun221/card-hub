/*
 * ============================================================================
 *  vi-app.js – ✈️ Visit countdown (a Couple extension)
 * ============================================================================
 *  The next time you meet: the date (and optional last day), the place and a note, a big
 *  countdown (days · hours · minutes, ticking every second) and a shared list of plans for the
 *  visit that both of you can add to and tick off. Either partner can set or change the visit.
 *  Data: visit { date, until, place, note, plans: [{ id, text, by, done }] } in the Couple helper.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('visit');
  const root = $('#vix'), dlg = $('#dlg');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const field = (label, input) => { const l = el('label', 'cp-field'); l.append(el('span', '', label), input); return l; };
  let timer = null;
  if (!COUPLE.gate(root)) return;

  function draw() {
    const s = COUPLE.state; if (!s) return;
    clearInterval(timer); root.textContent = '';
    const v = s.visit;
    const hero = el('section', 'cp-hero vi-hero');
    if (!v) {
      hero.append(el('h2', '', '✈️ When do you meet next?'), el('p', '', 'Set the date and start the countdown together.'));
      root.append(hero, btn('📅 Set the visit', 'primary', edit));
      return;
    }
    const start = Date.parse(v.date + 'T00:00'), end = v.until ? Date.parse(v.until + 'T23:59') : start + 86399000;
    hero.append(el('p', 'vi-where', `${v.place ? '📍 ' + v.place + ' · ' : ''}${new Date(v.date + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}${v.until ? ' – ' + new Date(v.until + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long' }) : ''}`));
    const count = el('div', 'vi-count'); hero.append(count);
    if (v.note) hero.append(el('p', '', v.note));
    root.append(hero);
    const tick = () => {
      const now = Date.now(); count.textContent = '';
      if (now >= start && now <= end) { count.append(el('span', 'cp-count', '💞 Together now!')); return; }
      if (now > end) { count.append(el('span', 'vi-past', 'That visit is over – set the next one ✈️')); return; }
      let t = Math.floor((start - now) / 1000); const d = Math.floor(t / 86400); t %= 86400; const h = Math.floor(t / 3600); t %= 3600; const m = Math.floor(t / 60), sec = t % 60;
      [[d, 'days'], [h, 'hours'], [m, 'min'], [sec, 'sec']].forEach(([n, l]) => { const c = el('div', 'vi-unit'); c.append(el('b', 'cp-count', String(n)), el('span', '', l)); count.append(c); });
    };
    tick(); timer = setInterval(tick, 1000);
    // progress since the countdown was set
    if (v.set && Date.now() < start) { const p = Math.min(100, Math.max(0, (Date.now() - v.set) / (start - v.set) * 100)); const bar = el('div', 'vi-bar'); const f = el('span'); f.style.width = p.toFixed(1) + '%'; bar.append(f); root.append(bar, el('p', 'muted small', `${Math.round(p)} % of the wait is behind you`)); }
    // plans
    const pl = el('section', 'panel'); pl.append(el('h3', '', '📝 What we will do'));
    v.plans.forEach(x => {
      const r = el('div', 'vi-plan' + (x.done ? ' done' : ''));
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = x.done; cb.setAttribute('aria-label', x.text); cb.onchange = () => COUPLE.act({ type: 'visit.plan', op: 'toggle', id: x.id }).catch(e => HUB.toast(e.message));
      r.append(cb, el('span', 'grow', x.text), el('small', 'muted', x.by === COUPLE.me ? 'you' : COUPLE.name(x.by)), btn('✕', 'sm', () => COUPLE.act({ type: 'visit.plan', op: 'remove', id: x.id }).catch(e => HUB.toast(e.message))));
      pl.append(r);
    });
    const f = el('form', 'cp-row'), i = el('input'); i.maxLength = 120; i.placeholder = 'Add a plan… (ice skating, that café, a movie night)'; i.className = 'grow cp-note';
    const ok = el('button', 'btn primary', 'Add'); ok.type = 'submit'; f.append(i, ok);
    f.onsubmit = async e => { e.preventDefault(); if (!i.value.trim()) return; try { await COUPLE.act({ type: 'visit.plan', op: 'add', text: i.value }); } catch (err) { HUB.toast(err.message); } };
    pl.append(f); root.append(pl);
    const row = el('div', 'cp-row'); row.append(btn('✎ Change the visit', '', edit), btn('Clear', '', () => { if (confirm('Clear this visit and its plans?')) COUPLE.act({ type: 'visit.clear' }).catch(e => HUB.toast(e.message)); }));
    root.append(row);
  }
  function edit() {
    const v = COUPLE.state.visit || {};
    dlg.textContent = '';
    const f = el('form'); f.method = 'dialog';
    const d = el('input'); d.type = 'date'; d.required = true; d.value = v.date || ''; d.min = new Date().toISOString().slice(0, 10);
    const u = el('input'); u.type = 'date'; u.value = v.until || '';
    const p = el('input'); p.maxLength = 80; p.placeholder = 'Oslo, your place, the airport…'; p.value = v.place || '';
    const n = el('textarea'); n.rows = 2; n.maxLength = 300; n.value = v.note || '';
    f.append(el('h2', '', '✈️ Our next visit'), field('First day', d), field('Last day (optional)', u), field('Where', p), field('A note (optional)', n));
    const r = el('div', 'cp-row'), ok = el('button', 'btn primary', 'Save'); ok.type = 'submit'; r.append(ok, btn('Cancel', '', () => dlg.close())); f.append(r);
    f.onsubmit = async e => { e.preventDefault(); try { await COUPLE.act({ type: 'visit.set', date: d.value, until: u.value, place: p.value, note: n.value }); dlg.close(); COUPLE.burst('✈️'); } catch (err) { HUB.toast(err.message); } };
    dlg.append(f); dlg.showModal();
  }
  root.append(el('p', 'cp-empty', 'Checking the calendar…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
