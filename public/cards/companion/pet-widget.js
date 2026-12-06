/*
 * ============================================================================
 *  pet-widget.js – your companion in the bottom-LEFT corner of every page
 * ============================================================================
 *  Loaded by assets/common.js on every page (it adds this script + pet-widget.css itself).
 *  Shows Mochi (pet-art.js) for your level and mood. Tap it: it hops and says something –
 *  a greeting, a hint (flashcards due, streak) or an encouraging line. It celebrates when you
 *  earned XP since it last saw you ("Yum! +25 XP"). The small ✕ hides it (bring it back on the
 *  Companion card). Settings: hub:pet { name, color, where: 'all'|'home'|'off' }.
 *  Nothing here contacts any server; it only reads the small XP summary (hub:xpCache).
 * ============================================================================
 */
(function () {
  'use strict';
  if (!window.HUB || document.getElementById('petW')) return;
  const root = HUB.root(), home = !!document.getElementById('select');
  const load = src => new Promise(r => { if (window.PET && PET.svg) return r(); const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = r; document.head.append(s); });
  load(root + 'cards/companion/pet-art.js').then(start);

  function start() {
    if (!window.PET || !PET.svg) return;
    const set = PET.settings();
    if (set.where === 'off' || (set.where === 'home' && !home) || location.pathname.includes('/cards/companion/')) return;
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = root + 'cards/companion/pet-widget.css'; document.head.append(css);
    const w = HUB.el('div', 'pet-w'); w.id = 'petW';
    const body = HUB.el('button', 'pet-body'); body.type = 'button';
    const bubble = HUB.el('div', 'pet-bubble'); bubble.hidden = true; bubble.setAttribute('role', 'status');
    const x = HUB.el('button', 'pet-x', '✕'); x.type = 'button'; x.title = 'Hide (bring back on the Companion card)'; x.setAttribute('aria-label', x.title);
    w.append(bubble, body, x);
    document.body.append(w);
    document.body.classList.add('has-pet');                 // leaves room at the bottom so the pet never hides the last line
    let st = PET.state();
    const paint = () => { st = PET.state(); body.innerHTML = PET.svg(st.stage, st.color, st.mood); body.setAttribute('aria-label', `${st.name}, your companion (${PET.STAGES[st.stage]}, ${st.mood}). Tap to talk.`); };
    paint();
    let tmr = null;
    const say = (t, ms = 4200) => { bubble.textContent = t; bubble.hidden = false; clearTimeout(tmr); tmr = setTimeout(() => { bubble.hidden = true; }, ms); };
    body.onclick = () => { body.classList.remove('hop'); void body.offsetWidth; body.classList.add('hop'); if (window.SND) SND.play('tap'); say(line()); };
    body.ondblclick = () => { location.href = root + 'cards/companion/'; };
    x.onclick = () => { const s = PET.settings(); s.where = 'off'; HUB.store.set('pet', s); w.remove(); HUB.toast(`${st.name} is resting – open the Companion card to bring it back`); };
    // fed since last time? (XP today went up)
    const seen = HUB.store.get('petSeen', { day: '', xp: 0 }) || {}, day = new Date().toDateString();
    if (seen.day === day && st.today > seen.xp) setTimeout(() => { body.classList.add('hop'); say(`Yum! +${st.today - seen.xp} XP 😋`); }, 800);
    else if (seen.day !== day) setTimeout(() => say(greet()), 1200);
    HUB.store.set('petSeen', { day, xp: st.today });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
    window.addEventListener('storage', e => { if (e.key === 'hub:xpCache' || e.key === 'hub:pet') paint(); });

    function greet() {
      const h = new Date().getHours(), n = st.name;
      if (st.mood === 'sad') return `I missed you! 🥺 Shall we study a little together?`;
      if (st.mood === 'sleepy') return `*yawn* … oh, hi! Wake me up with a focus session? 💤`;
      return h < 10 ? `Good morning! ☀️ ${n} is ready.` : h < 17 ? `Hi! Let's learn something fun today ✨` : `Good evening! 🌙 A little review before bed?`;
    }
    function line() {
      const due = (HUB.store.get('rec:flashcards', []) || []).filter(c => !c.deleted && (c.due || 0) <= Date.now()).length;
      const opts = [greet(), `Level ${st.level} – ${PET.STAGES[st.stage]}! Keep going and I'll grow 🌱`, 'You are doing great. One small step at a time 💪', 'Drink some water! 💧', 'Learning a language? Try one lesson with me 🗣️', 'Did you see today’s fortune card? 🔮', 'Tap ➕ on the main page to save an idea fast ✍️'];
      if (st.streak > 1) opts.push(`🔥 ${st.streak}-day streak! Don't break it!`);
      if (due) opts.push(`${due} flashcard${due === 1 ? ' is' : 's are'} waiting for you 🗂️`);
      if (st.today === 0) opts.push('No XP yet today – feed me with a quick focus session? 🍅');
      else opts.push(`We earned ${st.today} XP today! 🎉`);
      return opts[Math.floor(Math.random() * opts.length)];
    }
    window.PETW = { say, paint };
  }
})();
