/*
 * ============================================================================
 *  lg-skills.js – Reading and Writing practice for the Languages card
 * ============================================================================
 *  Data: LANGS.<lang>.read[level] and .write[level] (lg-skills-no.js, lg-skills-ta.js).
 *
 *  LGS.reading(lang, level, ctx)  list of texts → one text: 🔊 read aloud (normal / 🐢 slow),
 *      Latin letters on/off (Tamil), the hard words, 3 questions. 2 of 3 right = done (+15 XP).
 *      "🎙️ Read it aloud yourself" opens the Speaking card with this text, sentence by sentence.
 *  LGS.writing(lang, level, ctx)  all writing tasks of the level, one after another:
 *      order (tap the words), fill (pick the word), translate (type it – Tamil in script or Latin
 *      letters), free writing (word count + required words + the model answer to compare).
 *      Each right task = +5 XP.
 *  ctx = { root, store, speak(text, slow), back(), btn(), norm() } – given by lg-app.js.
 *  Progress (in the same synced list as the lessons, languages/progress.json):
 *      '<lang>-<level>-read-<text>' { best, done } · '<lang>-<level>-write' { best, done }
 * ============================================================================
 */
window.LGS = window.LGS || {};
(function (LGS) {
  'use strict';
  const { el } = HUB;
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const save = (ctx, id, lang, level, score, passed, extra) => {
    const r = Object.assign({ id, lang, level, kind: extra, best: 0, done: false, times: 0 }, ctx.store.get(id) || {});
    r.best = Math.max(r.best, score); r.done = r.done || passed; r.times++; r.at = Date.now(); ctx.store.put(r);
  };
  const head = (ctx, title, sub) => { const top = el('div', 'row'); top.append(ctx.btn('‹ Back', 'sm', ctx.back), el('h2', 'grow lt', title), el('span', 'small muted', sub || '')); ctx.root.append(top); };

  /* -------------------------------- reading -------------------------------- */
  LGS.reading = (lang, level, ctx, textId) => {
    const L = LANGS[lang], texts = ((L.read || {})[level] || []);
    ctx.root.textContent = '';
    if (!textId) {
      head(ctx, `📖 Reading · ${level}`, `${texts.length} text${texts.length === 1 ? '' : 's'}`);
      if (!texts.length) { ctx.root.append(el('p', 'muted', 'Texts for this level are coming.')); return; }
      texts.forEach(t => {
        const r = ctx.store.get(`${lang}-${level}-read-${t.id}`) || {};
        const b = el('button', 'unit wide' + (r.done ? ' done' : '')); b.type = 'button';
        b.append(el('div', 'uname', t.title), el('div', 'small muted', r.done ? `✓ ${r.best} %` : `${t.text.split(/\s+/).length} words · ${t.q.length} questions`));
        b.onclick = () => LGS.reading(lang, level, ctx, t.id); ctx.root.append(b);
      });
      return;
    }
    const t = texts.find(x => x.id === textId);
    head(ctx, `📖 ${t.title}`, level);
    const p = el('div', 'panel');
    const txt = el('p', 'rtext', t.text); p.append(txt);
    const trp = t.tr ? el('p', 'rtext tr', t.tr) : null; if (trp) { trp.hidden = true; p.append(trp); }
    const tools = el('div', 'row');
    tools.append(ctx.btn('🔊 Read aloud', 'sm', () => ctx.speak(t.text)), ctx.btn('🐢 Slowly', 'sm', () => ctx.speak(t.text, true)));
    if (trp) tools.append(ctx.btn('Aa Latin letters', 'sm', () => { trp.hidden = !trp.hidden; }));
    const a = el('a', 'btn sm', '🎙️ Read it aloud yourself'); a.href = `../speak/?lang=${lang}&read=${level}.${t.id}`; tools.append(a);
    p.append(tools);
    const w = el('details', 'words'); w.append(el('summary', '', `📚 Words (${t.words.length})`));
    t.words.forEach(([x, m]) => { const r = el('div', 'wrow'); r.append(el('b', '', x), el('span', 'muted', ' – ' + m)); w.append(r); });
    p.append(w); ctx.root.append(p);
    const qp = el('div', 'panel'); qp.append(el('h3', '', 'Questions'));
    const picks = {};
    t.q.forEach((q, i) => {
      qp.append(el('div', 'rq', `${i + 1}. ${q.q}`));
      const row = el('div', 'chips');
      q.o.forEach((o, k) => { const c = el('button', 'chip', o); c.type = 'button'; c.onclick = () => { if (qp.dataset.done) return; picks[i] = k; row.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); }; c.dataset.k = k; row.append(c); });
      qp.append(row);
    });
    qp.append(ctx.btn('Check answers', 'primary', () => {
      if (qp.dataset.done) return;
      if (Object.keys(picks).length < t.q.length) return HUB.toast('Answer all questions first');
      qp.dataset.done = '1';
      let right = 0;
      t.q.forEach((q, i) => { const row = qp.querySelectorAll('.chips')[i]; row.querySelectorAll('.chip').forEach(c => { const k = Number(c.dataset.k); if (k === q.a) c.classList.add('right'); else if (k === picks[i]) c.classList.add('wrong'); }); if (picks[i] === q.a) right++; });
      const score = Math.round(right / t.q.length * 100), passed = right >= Math.ceil(t.q.length * 2 / 3);
      save(ctx, `${lang}-${level}-read-${t.id}`, lang, level, score, passed, 'read');
      if (passed && HUB.activity) HUB.activity.add('langRead');
      if (window.SND) SND.play(passed ? 'win' : 'wrong');
      qp.append(el('div', 'fb ' + (passed ? 'ok' : 'bad'), passed ? `✓ ${right}/${t.q.length} – text done! +15 XP` : `${right}/${t.q.length} – read it once more and try again.`));
    }));
    ctx.root.append(qp);
  };

  /* -------------------------------- writing -------------------------------- */
  LGS.writing = (lang, level, ctx) => {
    const L = LANGS[lang], tasks = ((L.write || {})[level] || []);
    let i = 0, right = 0;
    const step = () => {
      ctx.root.textContent = '';
      head(ctx, `✍️ Writing · ${level}`, tasks.length ? `task ${Math.min(i + 1, tasks.length)}/${tasks.length}` : '');
      if (!tasks.length) { ctx.root.append(el('p', 'muted', 'Writing tasks for this level are coming.')); return; }
      if (i >= tasks.length) return done();
      const t = tasks[i], p = el('div', 'panel');
      const next = ok => { if (ok) { right++; if (HUB.activity) HUB.activity.add('langWrite'); } if (window.SND) SND.play(ok ? 'right' : 'wrong'); p.append(ctx.btn('Continue ›', 'primary', () => { i++; step(); })); };
      const fb = (ok, msg) => p.append(el('div', 'fb ' + (ok ? 'ok' : 'bad'), msg));
      if (t.t === 'order') {
        p.append(el('div', 'small muted', 'Put the words in the right order'), el('div', 'qw small-q', t.en));
        const words = t.s.split(/\s+/), out = el('div', 'built'), bank = el('div', 'bank');
        const picked = [];
        const draw = () => { out.textContent = picked.length ? '' : '…'; picked.forEach((w, k) => { const c = el('button', 'wchip on', w); c.type = 'button'; c.onclick = () => { if (p.dataset.done) return; picked.splice(k, 1); draw(); }; out.append(c); }); };
        shuffle(words.map((w, k) => ({ w, k }))).forEach(({ w }) => { const c = el('button', 'wchip', w); c.type = 'button'; c.onclick = () => { if (p.dataset.done || c.disabled) return; picked.push(w); c.disabled = true; c.dataset.used = '1'; draw(); }; bank.append(c); });
        p.append(out, bank, ctx.btn('Check', 'primary', () => {
          if (p.dataset.done || picked.length < words.length) return; p.dataset.done = '1';
          const ok = picked.join(' ') === words.join(' '); fb(ok, ok ? '✓ Right!' : `✗ ${t.s}`); ctx.speak(t.s); next(ok);
        }), ctx.btn('↺ Reset', 'sm', () => { if (p.dataset.done) return; picked.length = 0; bank.querySelectorAll('.wchip').forEach(c => { c.disabled = false; }); draw(); }));
        draw();
      }
      if (t.t === 'fill') {
        p.append(el('div', 'small muted', 'Pick the missing word'), el('div', 'qw small-q', t.s), el('div', 'small muted', t.en));
        shuffle(t.o.map((o, k) => ({ o, k }))).forEach(({ o, k }) => { const b = el('button', 'opt', o); b.type = 'button'; if (k === t.a) b.dataset.ok = '1'; b.onclick = () => { if (p.dataset.done) return; p.dataset.done = '1'; const ok = k === t.a; b.classList.add(ok ? 'right' : 'wrong'); p.querySelector('.opt[data-ok="1"]').classList.add('right'); const full = t.s.replace('___', t.o[t.a]); fb(ok, ok ? '✓ ' + full : '✗ ' + full); ctx.speak(full); next(ok); }; p.append(b); });
      }
      if (t.t === 'translate') {
        p.append(el('div', 'small muted', `Write it in ${L.name}${L.translit ? ' (Tamil script or Latin letters)' : ''}`), el('div', 'qw small-q', t.en));
        const inp = el('input', 'tinput'); inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.dataset.a = (t.tr || t.a)[0]; inp.setAttribute('aria-label', 'Your answer'); p.append(inp);
        if (!L.translit) { const k = el('div', 'row'); ['æ', 'ø', 'å'].forEach(ch => k.append(ctx.btn(ch, 'sm', () => { inp.value += ch; inp.focus(); }))); p.append(k); }
        const check = () => { if (p.dataset.done) return; p.dataset.done = '1'; const a = ctx.norm(inp.value); const ok = (t.a || []).concat(t.tr || []).some(x => ctx.norm(x) === a); inp.classList.add(ok ? 'right' : 'wrong'); fb(ok, (ok ? '✓ ' : '✗ ') + t.a[0] + (t.tr ? ` (${t.tr[0]})` : '')); ctx.speak(t.a[0]); next(ok); };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
        p.append(ctx.btn('Check', 'primary', check)); setTimeout(() => inp.focus(), 50);
      }
      if (t.t === 'free') {
        p.append(el('div', 'small muted', 'Free writing'), el('p', 'rq', t.prompt));
        const ta = el('textarea'); ta.rows = 6; ta.maxLength = 3000; ta.setAttribute('aria-label', 'Your text'); ta.value = HUB.store.get(`lgDraft:${lang}:${level}`, '') || '';
        ta.oninput = () => HUB.store.set(`lgDraft:${lang}:${level}`, ta.value);
        const cjk = lang === 'zh' || lang === 'ja', count = v => cjk ? [...v.replace(/[\s.,!?。、！？，a-z()]/gi, '')].length / 2 : (v.trim() ? v.trim().split(/\s+/).length : 0);   // Chinese/Japanese: 2 characters ≈ 1 word
        const cnt = el('div', 'small muted'); const upd = () => { cnt.textContent = `${Math.floor(count(ta.value))} ${cjk ? 'words (≈ 2 characters each)' : 'words'} (aim: ${t.min}+)`; }; ta.addEventListener('input', upd); upd();
        p.append(ta, cnt, ctx.btn('Check my text', 'primary', () => {
          if (p.dataset.done) return; p.dataset.done = '1';
          const words = Math.floor(count(ta.value)), low = ctx.norm(ta.value);
          const keys = t.keys.map(k => ({ k: k.split('|')[0], ok: k.split('|').some(x => low.includes(ctx.norm(x))) }));
          const ok = words >= t.min && keys.every(k => k.ok);
          const list = el('ul', 'small');
          list.append(el('li', words >= t.min ? 'good' : 'wrong', `${words >= t.min ? '✓' : '✗'} ${words} words (aim ${t.min}+)`));
          keys.forEach(k => list.append(el('li', k.ok ? 'good' : 'wrong', `${k.ok ? '✓' : '✗'} uses “${k.k}”`)));
          p.append(list, el('div', 'small muted', 'Model answer – compare with yours:'), el('p', 'model', t.model), ctx.btn('🔊 Listen to the model', 'sm', () => ctx.speak(t.model)));
          fb(ok, ok ? '✓ Well done!' : 'Good try – look at the model and the points above.'); next(ok);
        }));
      }
      ctx.root.append(p);
    };
    const done = () => {
      const score = Math.round(right / tasks.length * 100), passed = score >= 70;
      save(ctx, `${lang}-${level}-write`, lang, level, score, passed, 'write');
      if (window.SND) SND.play(passed ? 'win' : 'lose');
      const p = el('div', 'panel endp'); p.append(el('div', 'big-t', passed ? '✍️🎉' : '💪'), el('h2', '', `${right}/${tasks.length} right · ${score} %`), el('p', '', passed ? 'Writing for this level done!' : 'Practise again – 70 % finishes it.'));
      const r = el('div', 'row center'); r.append(ctx.btn('↻ Again', '', () => LGS.writing(lang, level, ctx)), ctx.btn('Back', 'primary', ctx.back)); p.append(r); ctx.root.append(p);
    };
    step();
  };
})(window.LGS);
