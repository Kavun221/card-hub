/*
 * bs-monsters.js – draws the boss monsters as SVG (all original, made from simple shapes)
 *   BS.monster(seed, { dragon }) → { svg (string of safe, fixed markup), name, hue }
 *   The seed (the quiz id) picks colour, body, eyes, horns and mouth, so each quiz always
 *   has the same boss. dragon = the rare "exam boss" (wings + crown) shown before an exam.
 *   Only numbers from the seed go into the markup – no user text – so innerHTML is safe here.
 */
window.BS = window.BS || {};
(function (BS) {
  'use strict';
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const ADJ = ['Grumpy', 'Sleepy', 'Fuzzy', 'Wobbly', 'Sneaky', 'Giant', 'Tiny', 'Spiky', 'Bubbly', 'Moody', 'Cosmic', 'Glitchy'];
  const NOUN = ['Gloop', 'Mochi Ogre', 'Byte Beast', 'Quizzard', 'Puffball', 'Snorlug', 'Jellyfiend', 'Mushroom King', 'Cloud Golem', 'Pixel Yeti', 'Bug Lord', 'Noodle Hydra'];
  BS.monster = (seed, o = {}) => {
    const h = hash(seed), pick = (n, s) => (h >>> s) % n;
    const hue = o.dragon ? 0 : pick(360, 0), c1 = `hsl(${hue} 70% 62%)`, c2 = `hsl(${hue} 65% 45%)`, belly = `hsl(${hue} 80% 85%)`;
    const body = ['M60 150 Q20 150 25 105 Q30 45 100 40 Q170 45 175 105 Q180 150 140 150 Z', 'M50 150 Q30 95 60 65 Q100 25 140 65 Q170 95 150 150 Z', 'M45 150 Q25 120 40 85 Q55 40 100 45 Q150 40 160 85 Q175 120 155 150 Z'][pick(3, 3)];
    const eyes = pick(3, 6) + 1;
    const eyeXs = eyes === 1 ? [100] : eyes === 2 ? [80, 120] : [72, 100, 128];
    const horns = ['', `<path d="M70 58 L58 22 L88 50Z M130 58 L142 22 L112 50Z" fill="${c2}"/>`, `<circle cx="70" cy="40" r="12" fill="${c2}"/><circle cx="130" cy="40" r="12" fill="${c2}"/>`, `<path d="M100 42 Q96 15 108 8" stroke="${c2}" stroke-width="5" fill="none"/><circle cx="108" cy="8" r="7" fill="#ffd166"/>`][pick(4, 8)];
    const mouth = pick(2, 10) ? `<path d="M82 112 Q100 128 118 112" stroke="#3a2340" stroke-width="5" fill="none" stroke-linecap="round"/>` : `<path d="M80 110 Q100 132 120 110 Z" fill="#3a2340"/><path d="M88 111 L92 120 L96 112Z M104 112 L108 120 L112 111Z" fill="#fff"/>`;
    const wings = o.dragon ? `<path d="M40 95 L-5 55 L10 110 L-8 120 L35 125Z M160 95 L205 55 L190 110 L208 120 L165 125Z" fill="${c2}" opacity=".9"/>` : '';
    const crown = o.dragon ? `<path d="M75 40 L80 15 L92 32 L100 10 L108 32 L120 15 L125 40Z" fill="#ffd166" stroke="#c99400" stroke-width="2"/>` : '';
    const svg = `<svg viewBox="-10 0 220 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${wings}${horns}<path d="${body}" fill="${c1}" stroke="${c2}" stroke-width="4"/>`
      + `<ellipse cx="100" cy="125" rx="38" ry="20" fill="${belly}" opacity=".8"/>`
      + eyeXs.map(x => `<circle cx="${x}" cy="88" r="13" fill="#fff"/><circle cx="${x + 2}" cy="90" r="7" fill="#2b1b33"/><circle cx="${x + 5}" cy="86" r="2.5" fill="#fff"/>`).join('')
      + `<ellipse cx="62" cy="108" rx="9" ry="5" fill="#ff8fab" opacity=".6"/><ellipse cx="138" cy="108" rx="9" ry="5" fill="#ff8fab" opacity=".6"/>${mouth}${crown}</svg>`;
    return { svg, hue, name: o.dragon ? 'Exam Dragon' : `${ADJ[pick(12, 12)]} ${NOUN[pick(12, 16)]}` };
  };
})(window.BS);
