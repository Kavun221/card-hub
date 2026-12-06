/*
 * ============================================================================
 *  pet-art.js – draws your companion "Mochi" as SVG (an original Card Hub character)
 * ============================================================================
 *  PET.svg(stage, color, mood) → SVG markup made only from fixed shapes and numbers/colours
 *  from the lists below (no user text), so it is safe to put into the page.
 *    stage  0 egg · 1 baby · 2 kid · 3 teen · 4 grown-up (it gets ears, feet, a fluffy tail,
 *           and its head-sprout grows into a flower)
 *    mood   'happy' · 'ok' · 'sleepy' · 'sad'
 *    color  one of PET.COLORS (mint, peach, lavender, sky, sakura, cloud)
 *  PET.state() → { stage, mood, level, streak, today, name, color } from the XP summary
 *  (hub:xpCache, written by xp-core.js) – so the widget needs no other data.
 *  PET.stageOf(level): egg < level 2 · baby 2–4 · kid 5–9 · teen 10–19 · grown-up 20+
 * ============================================================================
 */
window.PET = window.PET || {};
(function (PET) {
  'use strict';
  PET.COLORS = { mint: ['#a8ecd0', '#5cc99b'], peach: ['#ffd2b8', '#f29b74'], lavender: ['#d9c9ff', '#a58ae8'], sky: ['#bfe3ff', '#6fb1e8'], sakura: ['#ffd0e3', '#ef8ab4'], cloud: ['#f4f4fb', '#b8bad6'] };
  PET.STAGES = ['Egg', 'Baby', 'Kid', 'Teen', 'Grown-up'];
  PET.stageOf = lv => lv < 2 ? 0 : lv < 5 ? 1 : lv < 10 ? 2 : lv < 20 ? 3 : 4;
  PET.settings = () => Object.assign({ name: 'Mochi', color: 'mint', where: 'all' }, HUB.store.get('pet', {}) || {});
  PET.state = () => {
    const c = HUB.store.get('xpCache', null) || { level: 1, last: 0, streak: 0, today: 0 };
    const days = c.last ? Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(c.last).setHours(0, 0, 0, 0)) / 86400000) : 99;
    const mood = c.today > 0 || days === 0 ? 'happy' : days === 1 ? 'ok' : days <= 3 ? 'sleepy' : 'sad';
    const s = PET.settings();
    return { stage: PET.stageOf(c.level || 1), mood, level: c.level || 1, streak: c.streak || 0, today: c.today || 0, days, name: s.name, color: s.color };
  };

  PET.svg = (stage, color, mood) => {
    const [base, dark] = PET.COLORS[color] || PET.COLORS.mint;
    if (stage === 0) {
      return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="60" cy="112" rx="30" ry="5" fill="#000" opacity=".12"/>`
        + `<path d="M60 14 C86 14 98 52 98 74 C98 98 81 110 60 110 C39 110 22 98 22 74 C22 52 34 14 60 14Z" fill="#fffaf0" stroke="${dark}" stroke-width="3"/>`
        + `<circle cx="44" cy="52" r="7" fill="${base}"/><circle cx="76" cy="40" r="5" fill="${base}"/><circle cx="74" cy="86" r="8" fill="${base}"/>`
        + `<path d="M30 70 L42 62 L50 72 L60 63 L70 72 L80 62 L90 70" stroke="${dark}" stroke-width="3" fill="none" stroke-linejoin="round"/>`
        + `<g class="eyes"><circle cx="52" cy="80" r="3.5" fill="#3b2a3a"/><circle cx="68" cy="80" r="3.5" fill="#3b2a3a"/></g></svg>`;
    }
    const big = stage >= 3;
    const ears = stage >= 3
      ? `<path d="M30 44 L22 12 L50 30Z M90 44 L98 12 L70 30Z" fill="${base}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/><path d="M31 36 L27 20 L42 30Z M89 36 L93 20 L78 30Z" fill="#ffb3c7"/>`
      : `<circle cx="34" cy="34" r="12" fill="${base}" stroke="${dark}" stroke-width="3"/><circle cx="86" cy="34" r="12" fill="${base}" stroke="${dark}" stroke-width="3"/><circle cx="34" cy="34" r="5" fill="#ffb3c7"/><circle cx="86" cy="34" r="5" fill="#ffb3c7"/>`;
    const tail = stage >= 2 ? `<path d="M96 88 C118 84 116 60 104 62 C112 70 104 80 94 80" fill="${base}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>` : '';
    const feet = stage >= 2 ? `<ellipse cx="44" cy="106" rx="11" ry="6" fill="${base}" stroke="${dark}" stroke-width="3"/><ellipse cx="76" cy="106" rx="11" ry="6" fill="${base}" stroke="${dark}" stroke-width="3"/>` : '';
    const sprout = stage >= 4
      ? `<path d="M60 22 Q60 10 60 6" stroke="#4caf50" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${60 + 6 * Math.cos(a * Math.PI / 180)}" cy="${4 + 6 * Math.sin(a * Math.PI / 180)}" rx="5" ry="5" fill="#ff8fab"/>`).join('')}<circle cx="60" cy="4" r="3.5" fill="#ffd166"/>`
      : stage >= 3 ? `<path d="M60 24 Q60 12 60 8" stroke="#4caf50" stroke-width="3"/><path d="M60 12 Q48 2 44 12 Q52 16 60 12Z M60 10 Q72 0 76 10 Q68 14 60 10Z" fill="#6cc96c"/>`
        : `<path d="M60 24 Q60 14 60 10" stroke="#4caf50" stroke-width="3"/><path d="M60 12 Q70 2 76 10 Q68 16 60 12Z" fill="#6cc96c"/>`;
    const eyes = {
      happy: `<path d="M40 64 Q46 56 52 64 M68 64 Q74 56 80 64" stroke="#3b2a3a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      ok: `<g class="eyes"><ellipse cx="46" cy="64" rx="7" ry="8.5" fill="#3b2a3a"/><ellipse cx="74" cy="64" rx="7" ry="8.5" fill="#3b2a3a"/><circle cx="49" cy="60" r="3" fill="#fff"/><circle cx="77" cy="60" r="3" fill="#fff"/><circle cx="44" cy="68" r="1.5" fill="#fff"/><circle cx="72" cy="68" r="1.5" fill="#fff"/></g>`,
      sleepy: `<path d="M39 66 Q46 70 53 66 M67 66 Q74 70 81 66" stroke="#3b2a3a" stroke-width="4" fill="none" stroke-linecap="round"/><text x="92" y="40" font-size="16" font-weight="700" fill="${dark}">z</text><text x="102" y="28" font-size="12" font-weight="700" fill="${dark}">z</text>`,
      sad: `<g class="eyes"><ellipse cx="46" cy="66" rx="6" ry="7" fill="#3b2a3a"/><ellipse cx="74" cy="66" rx="6" ry="7" fill="#3b2a3a"/><circle cx="48" cy="63" r="2.2" fill="#fff"/><circle cx="76" cy="63" r="2.2" fill="#fff"/></g><path d="M38 56 L52 59 M82 56 L68 59" stroke="#3b2a3a" stroke-width="3" stroke-linecap="round"/><path d="M40 76 Q38 84 42 86 Q46 84 44 76Z" fill="#7cc7ff"/>`
    }[mood] || '';
    const mouth = mood === 'sad' ? `<path d="M54 84 Q60 79 66 84" stroke="#3b2a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : mood === 'happy' ? `<path d="M52 78 Q60 90 68 78 Z" fill="#c2475f"/><path d="M55 81 Q60 86 65 81" fill="#ff8fab"/>`
        : `<path d="M54 80 Q57 84 60 80 Q63 84 66 80" stroke="#3b2a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="60" cy="113" rx="34" ry="5" fill="#000" opacity=".12"/>${tail}${ears}${sprout}`
      + `<path d="M60 24 C${big ? '96 24 104 54 104 74 C104 98 86 110 60 110 C34 110 16 98 16 74 C16 54 24 24' : '92 24 100 56 100 76 C100 100 84 110 60 110 C36 110 20 100 20 76 C20 56 28 24'} 60 24Z" fill="${base}" stroke="${dark}" stroke-width="3"/>`
      + `<ellipse cx="60" cy="92" rx="22" ry="14" fill="#fff" opacity=".55"/>${feet}`
      + `<ellipse cx="34" cy="78" rx="8" ry="5" fill="#ff8fab" opacity=".7"/><ellipse cx="86" cy="78" rx="8" ry="5" fill="#ff8fab" opacity=".7"/>${eyes}${mouth}</svg>`;
  };
})(window.PET);
