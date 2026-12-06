/*
 * ssn-app.js – Season pass: every month is a "season" with its own theme (load last)
 *   10 tiers: every 150 XP earned THIS month unlocks one tier; tier 10 = the season badge.
 *   3 monthly quests (study hours, focus sessions, daily challenges) – targets grow a little
 *   each month you play. Past seasons show the tier you reached. All worked out from XP events.
 *   🏆 World quests: one small quest per world every day (assets/worlds.js), +15 XP each –
 *   the same quests are shown on the main page's world map.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('season');
  const root = $('#ss');
  const PER = 150, TIERS = 10;
  const THEMES = [['❄️', 'Frost Sprint', '#5aa9e6'], ['💘', 'Heart of Learning', '#e05780'], ['🌱', 'Spring Sprout', '#3fb37f'], ['🌸', 'Blossom Run', '#f28fb0'],
    ['🌼', 'Golden Meadow', '#e2b203'], ['☀️', 'Midsummer Quest', '#f08a24'], ['🏖️', 'Summer Voyage', '#2bb3c0'], ['🌻', 'Sunflower Trail', '#d9a400'],
    ['🍂', 'Harvest of Knowledge', '#c8642d'], ['🎃', 'Spooky Scholar', '#ef7d22'], ['🌧️', 'Rainy Focus', '#6c7fd8'], ['🎄', 'Winter Legends', '#2f9e66']];
  const REWARDS = ['🎖️', '📜', '🪙', '🎁', '🔮', '💎', '🧭', '🗝️', '🌟', '👑'];

  async function draw() {
    const r = await XP.refresh(false);
    root.textContent = '';
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    const inMonth = (e, yy, mm) => { const d = new Date(e.t); return d.getFullYear() === yy && d.getMonth() === mm; };
    const monthXp = (yy, mm) => r.events.filter(e => inMonth(e, yy, mm)).reduce((a, e) => a + e.xp, 0);
    const xp = monthXp(y, m), tier = Math.min(TIERS, Math.floor(xp / PER));
    const [icon, name, color] = THEMES[m];
    document.body.style.setProperty('--accent', color);
    const end = new Date(y, m + 1, 1), daysLeft = Math.ceil((end - now) / 86400000);
    const hero = el('div', 'panel s-hero');
    hero.append(el('div', 's-icon', icon));
    const t = el('div', 'grow'); t.append(el('div', 'muted small', `SEASON · ${now.toLocaleDateString([], { month: 'long', year: 'numeric' })} · ${daysLeft} days left`), el('h2', 's-name', name),
      el('div', '', `Tier ${tier} of ${TIERS} · ${xp} XP this month`));
    const bar = el('div', 'bar'); const f = el('div'); f.style.width = Math.min(100, xp / (PER * TIERS) * 100) + '%'; bar.append(f); t.append(bar);
    hero.append(t); root.append(hero);
    const track = el('div', 'track');
    for (let i = 1; i <= TIERS; i++) {
      const got = tier >= i, c = el('div', 'tier' + (got ? ' got' : '') + (i === TIERS ? ' final' : ''));
      c.append(el('div', 'tn', String(i)), el('div', 'tr', i === TIERS ? icon : REWARDS[i - 1]), el('div', 'tx', `${i * PER} XP`));
      track.append(c);
    }
    root.append(track);
    // quests – targets grow with the number of seasons you have played
    const played = new Set(r.events.map(e => { const d = new Date(e.t); return d.getFullYear() * 12 + d.getMonth(); })).size;
    const grow = Math.min(2, 1 + played * 0.1);
    const mEv = r.events.filter(e => inMonth(e, y, m));
    const qs = [
      ['⏱', `Study ${Math.round(10 * grow)} hours`, mEv.filter(e => e.src === 'study').reduce((a, e) => a + e.xp, 0) / 60, Math.round(10 * grow)],
      ['🍅', `Finish ${Math.round(15 * grow)} focus sessions`, mEv.filter(e => e.src === 'focus').length, Math.round(15 * grow)],
      ['🌟', `Complete ${Math.round(8 * grow)} daily challenges`, mEv.filter(e => e.src === 'daily').reduce((a, e) => a + e.xp, 0) / 40, Math.round(8 * grow)]
    ];
    const qp = el('div', 'panel'); qp.append(el('h2', '', 'Season quests'));
    qs.forEach(([ic, txt, have, need]) => {
      const row = el('div', 'qrow'); const b = el('div', 'bar grow'); const ff = el('div'); ff.style.width = Math.min(100, have / need * 100) + '%'; b.append(ff);
      row.append(el('span', '', `${have >= need ? '✅' : ic} ${txt}`), b, el('span', 'small muted', `${Math.floor(have * 10) / 10} / ${need}`)); qp.append(row);
    });
    root.append(qp);
    // world quests of the day (assets/worlds.js)
    if (HUB.quests) {
      const paid = HUB.quests.claim(); if (paid) HUB.toast(`🏆 +${paid * 15} XP for world quests`);
      const wq = el('div', 'panel'); wq.append(el('h2', '', '🏆 World quests today'), el('p', 'small muted', 'One per world, +15 XP each. New quests at midnight.'));
      HUB.quests.today().forEach(q => {
        const w = HUB.WORLDS.find(x => x.id === q.world), row = el('a', 'qrow wq' + (q.done ? ' done' : '')); row.href = '../../' + q.href;
        const b = el('div', 'bar grow'); const ff = el('div'); ff.style.width = Math.min(100, q.have / q.need * 100) + '%'; b.append(ff);
        const t = el('span', 'wqt'); t.append(el('b', '', `${q.done ? '✅' : q.icon} ${q.text}`), el('small', 'muted', `${w.icon} ${w.title}`));
        row.append(t, b, el('span', 'small muted', `${q.have} / ${q.need}`)); wq.append(row);
      });
      root.append(wq);
    }
    // past seasons
    const pp = el('div', 'panel'); pp.append(el('h2', '', 'Past seasons'));
    let any = false;
    for (let k = 1; k <= 12; k++) {
      const d = new Date(y, m - k, 1), px = monthXp(d.getFullYear(), d.getMonth()); if (!px) continue;
      any = true; const pt = Math.min(TIERS, Math.floor(px / PER)), th = THEMES[d.getMonth()];
      const row = el('div', 'qrow'); row.append(el('span', '', `${th[0]} ${th[1]} · ${d.toLocaleDateString([], { month: 'short', year: 'numeric' })}`), el('span', 'grow'), el('span', pt >= TIERS ? 'champ' : 'small muted', pt >= TIERS ? `👑 Champion · ${px} XP` : `Tier ${pt} · ${px} XP`)); pp.append(row);
    }
    if (!any) pp.append(el('p', 'muted', 'Your finished seasons appear here.'));
    root.append(pp);
  }
  draw();
})();
