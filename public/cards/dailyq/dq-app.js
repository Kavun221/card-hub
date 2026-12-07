/*
 * ============================================================================
 *  dq-app.js – ❔ Daily question (a Couple extension)
 * ============================================================================
 *  One question a day for the two of you (dq-data.js). Write your answer; your partner's answer
 *  stays hidden (🔒) until you have answered too – the Couple helper only sends it then.
 *  Below: earlier days with both answers, and how many days in a row you both answered (🔥).
 *  Data: daily { 'YYYY-MM-DD': { q, a: { owner|guest: { text, at } } } } in the Couple helper.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('dailyq');
  const root = $('#dqx');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  if (!COUPLE.gate(root)) return;
  const qOf = day => Math.floor((Date.parse(day + 'T00:00Z') - Date.parse('2026-01-01T00:00Z')) / 86400000);
  const question = day => DQ_LIST[((qOf(day) % DQ_LIST.length) + DQ_LIST.length) % DQ_LIST.length];
  let draft = '';

  function streak(s) {
    let n = 0, t = Date.parse(s.today + 'T00:00Z');
    const both = d => { const x = s.daily[d]; return x && x.a.owner && x.a.guest; };
    if (!both(s.today)) t -= 86400000;
    while (n < 999 && both(new Date(t).toISOString().slice(0, 10))) { n++; t -= 86400000; }
    return n;
  }
  function draw() {
    const s = COUPLE.state; if (!s) return;
    const me = COUPLE.me, you = COUPLE.partner(), d = s.daily[s.today] || { a: {} };
    root.textContent = '';
    const hero = el('section', 'cp-hero dq-hero');
    hero.append(el('p', 'dq-day', new Date(s.today + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + ` · 🔥 ${streak(s)} days in a row`), el('h2', 'dq-q', question(s.today)));
    const on = el('span'); hero.append(on); COUPLE.status(on);
    root.append(hero);
    const grid = el('div', 'dq-pair');
    // my answer
    const mine = el('section', 'panel'); mine.append(el('h3', '', 'You'));
    if (d.a[me]) { mine.append(el('p', 'dq-ans', d.a[me].text)); mine.append(btn('✎ Change', 'sm', () => { draft = d.a[me].text; d.a[me] = null; draw(); })); }
    else {
      const t = el('textarea'); t.rows = 4; t.maxLength = 500; t.placeholder = 'Your answer…'; t.value = draft; t.oninput = () => { draft = t.value; };
      mine.append(t, btn('Answer 💬', 'primary', async () => { if (!t.value.trim()) return HUB.toast('Write an answer first'); try { await COUPLE.act({ type: 'daily.answer', day: s.today, q: qOf(s.today), text: t.value }); draft = ''; if (HUB.activity) HUB.activity.add('dailyq'); } catch (e) { HUB.toast(e.message); } }));
    }
    // their answer
    const th = el('section', 'panel'); th.append(el('h3', '', COUPLE.name(you)));
    const a = d.a[you];
    th.append(!a ? el('p', 'muted', '… not answered yet') : a.hidden ? el('p', 'dq-lock', '🔒 Answered! Answer yourself to see it.') : el('p', 'dq-ans', a.text));
    grid.append(mine, th); root.append(grid);
    // earlier days
    const past = Object.keys(s.daily).filter(k => k < s.today).sort().reverse().slice(0, 30);
    const h = el('section', 'panel'); h.append(el('h3', '', '📜 Earlier questions'));
    if (!past.length) h.append(el('p', 'muted small', 'Your earlier questions and answers collect here.'));
    past.forEach(k => {
      const x = s.daily[k], row = el('details', 'dq-past'), sum = el('summary');
      sum.textContent = `${new Date(k + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short' })} · ${question(k)}`;
      row.append(sum);
      [me, you].forEach(w => { const v = x.a[w]; row.append(el('p', 'small', `${w === me ? 'You' : COUPLE.name(w)}: ${!v ? '–' : v.hidden ? '🔒 (answer that day to see)' : v.text}`)); });
      h.append(row);
    });
    root.append(h);
  }
  root.append(el('p', 'cp-empty', 'Finding today’s question…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
