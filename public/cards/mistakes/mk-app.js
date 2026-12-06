/*
 * mk-app.js – Mistake notebook (load last)
 *   Collects wrong answers from:
 *     • Quiz Trainer attempts (each attempt keeps the ids of the wrong questions)
 *     • Mock exam, Boss battles and Speed round (they call MK.add)
 *     • Flashcards you pressed “Again” on (MK.addFlash – front/back are kept in the record)
 *   Shows them grouped by quiz and category with the question, the right answer and the
 *   explanation. Per mistake: your own note ("why did I get it wrong?") and ✓ Understood.
 *   "Practise as flashcards" turns the open mistakes into a Flashcards deck "Mistakes".
 *   Only your note / understood / counts are stored (mistakes/list.json) – the questions
 *   themselves stay in Quiz Trainer.
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('mistakes');
  const root = $('#mk');
  let show = 'open', q = '';
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };

  async function collect() {
    const map = new Map();
    const add = (quiz, qid, n, from, last) => {
      const id = (quiz + '|' + qid).slice(0, 120);
      const m = map.get(id) || { id, quiz, qid, count: 0, from: [], last: 0 };
      m.count += n; if (from && !m.from.includes(from)) m.from.push(from); m.last = Math.max(m.last, last || 0); map.set(id, m);
    };
    const quizzes = await HUB.data.quizzes(), full = {};
    for (const meta of quizzes) {
      full[meta.id] = await HUB.data.quiz(meta.id);
      (await HUB.data.attempts(meta.id)).forEach(a => (a.wrongIds || []).forEach(qid => add(meta.id, qid, 1, 'quiz', a.at)));
    }
    MK.store.all().forEach(r => { add(r.quiz, r.qid, 0, null, r.last); const m = map.get(r.id); m.count = Math.max(m.count, 0) + (r.count || 0); r.from.forEach(f => { if (!m.from.includes(f)) m.from.push(f); }); m.note = r.note || ''; m.understood = !!r.understood && (r.last || 0) >= (m.last || 0) - 1; m.rec = r; });
    const out = [];
    map.forEach(m => { if (m.quiz === 'flashcards') { if (m.rec && m.rec.q) out.push(Object.assign(m, { quizTitle: '🗂️ Flashcards', question: { question: m.rec.q, answerText: m.rec.a, category: m.rec.deck || 'Deck' } })); return; } const quiz = full[m.quiz]; const qq = quiz && quiz.questions.find(x => x.id === m.qid); if (qq) out.push(Object.assign(m, { quizTitle: quiz.title, question: qq })); });
    return { list: out, full };
  }

  function save(m, change) {
    const r = Object.assign({ id: m.id, quiz: m.quiz, qid: m.qid, count: 0, from: [], note: '', understood: false }, m.rec || {}, change);
    m.rec = MK.store.put(r);
  }

  async function draw() {
    const { list, full } = await collect();
    root.textContent = '';
    const open = list.filter(m => !m.understood);
    const st = el('div', 'stats');
    [[open.length, 'open mistakes'], [list.length - open.length, 'understood'], [list.reduce((a, m) => a + m.count, 0), 'times wrong in total']].forEach(([v, k]) => { const s = el('div', 'stat'); s.append(el('b', '', String(v)), el('span', '', k)); st.append(s); });
    root.append(st);
    const bar = el('div', 'row tools');
    const s = el('input', 'grow'); s.type = 'search'; s.placeholder = 'Search mistakes'; s.value = q; s.oninput = () => { q = s.value.toLowerCase(); drawList(list); };
    const chips = el('div', 'chips'); [['open', 'Open'], ['done', 'Understood'], ['all', 'All']].forEach(([k, t]) => { const c = el('button', 'chip' + (show === k ? ' on' : ''), t); c.type = 'button'; c.onclick = () => { show = k; draw(); }; chips.append(c); });
    bar.append(s, chips); root.append(bar);
    root.append(btn('🗂️ Practise open mistakes as flashcards', 'primary', async () => {
      let added = 0; const byQ = {};
      open.filter(m => m.quiz !== 'flashcards').forEach(m => { (byQ[m.quiz] = byQ[m.quiz] || []).push(m.qid); });   // flashcard mistakes already are cards
      Object.entries(byQ).forEach(([qz, ids]) => { if (full[qz]) added += FL.importQuiz(full[qz], ids, 'Mistakes'); });
      HUB.toast(added ? `${added} flashcards added (deck “Mistakes”)` : 'They are already flashcards');
    }));
    const box = el('div'); box.id = 'mklist'; root.append(box);
    drawList(list);
  }

  function drawList(list) {
    const box = $('#mklist'); box.textContent = '';
    const items = list.filter(m => (show === 'all' || (show === 'open' ? !m.understood : m.understood)) && (!q || `${m.question.question} ${m.note || ''} ${m.quizTitle}`.toLowerCase().includes(q)))
      .sort((a, b) => b.count - a.count || b.last - a.last);
    if (!items.length) { box.append(el('div', 'empty', show === 'open' ? '🎉 No open mistakes. Wrong answers from quizzes, mock exams, bosses, speed rounds and flashcards (“Again”) appear here.' : 'Nothing here.')); return; }
    const groups = {};
    items.forEach(m => { const g = `${m.quizTitle} · ${m.question.category || 'General'}`; (groups[g] = groups[g] || []).push(m); });
    Object.entries(groups).forEach(([g, ms]) => {
      box.append(el('h3', 'gh', `${g} (${ms.length})`));
      ms.forEach(m => {
        const qq = m.question, c = el('div', 'mcard' + (m.understood ? ' ok' : ''));
        c.append(el('div', 'mq', qq.question));
        const right = qq.answerText != null ? [qq.answerText] : qq.type === 'match' ? (qq.pairs || []).map(p => `${p.text} → ${p.answer}`) : (qq.answer || []).map(k => { const o = (qq.options || []).find(x => x.key === k); return o ? o.text : k; });
        right.forEach(t => c.append(el('div', 'ra', '✓ ' + t)));
        if (qq.explanation) c.append(el('div', 'small muted expl', '💡 ' + qq.explanation));
        c.append(el('div', 'small muted', `Wrong ${m.count}× · from ${m.from.join(', ')}${m.last ? ' · last ' + new Date(m.last).toLocaleDateString() : ''}`));
        const note = el('textarea'); note.rows = 2; note.placeholder = 'My note: why did I get it wrong? What do I remember now?'; note.value = m.note || ''; note.maxLength = 1000;
        note.onchange = () => save(m, { note: note.value.trim() });
        const row = el('div', 'row');
        const u = el('label', 'tgl'); const uc = el('input'); uc.type = 'checkbox'; uc.checked = !!m.understood; uc.onchange = () => { save(m, { understood: uc.checked, last: m.last }); m.understood = uc.checked; c.classList.toggle('ok', uc.checked); }; u.append(uc, el('span', '', 'Understood'));
        row.append(u);
        c.append(note, row); box.append(c);
      });
    });
  }
  $('#syncSlot').append(MK.store.badge());
  MK.store.syncNow();
  draw();
})();
