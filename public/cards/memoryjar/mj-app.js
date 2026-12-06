/*
 * ============================================================================
 *  mj-app.js – 🫙 Memory jar (a Couple extension)
 * ============================================================================
 *  Both partners drop memories into one shared jar: a title, a few lines, the date it happened
 *  and an optional photo (shrunk to a small JPEG in the browser first – COUPLE.shrink).
 *    🫙 Shake the jar  – a random memory pops out (the jar wobbles, the note unfolds)
 *    📅 On this day    – memories from this date in earlier years
 *    ❤️  heart a memory · 🗑 remove your own (the owner may remove any)
 *    filter: all · mine · theirs · with photos
 *  Data: the Couple helper (memories[] in the space, photos as photo:<id>) → backed up to
 *  GitHub couple/space.json and couple/photos/<id>.jpg.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('memoryjar');
  const root = $('#mex'), dlg = $('#dlg');
  const btn = (t, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const field = (label, input) => { const l = el('label', 'cp-field'); l.append(el('span', '', label), input); return l; };
  let filter = 'all', busy = false;
  if (!COUPLE.gate(root)) return;

  const fmt = d => new Date(d + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
  const yearsAgo = d => new Date().getFullYear() - Number(d.slice(0, 4));

  function note(m, big) {
    const c = el('article', 'mj-note' + (big ? ' big' : ''));
    c.style.setProperty('--tilt', `${(m.id.charCodeAt(m.id.length - 1) % 7) - 3}deg`);
    if (m.photo) c.append(COUPLE.img(m.photo));
    if (m.title) c.append(el('h3', '', m.title));
    c.append(el('p', 'mj-text', m.text));
    const foot = el('div', 'mj-foot');
    foot.append(el('span', 'muted small', `${fmt(m.date)} · ${COUPLE.name(m.by)}`));
    const heart = btn(`${m.hearts.includes(COUPLE.me) ? '❤️' : '🤍'} ${m.hearts.length || ''}`.trim(), 'sm', () => COUPLE.act({ type: 'memory.heart', id: m.id }).catch(e => HUB.toast(e.message)));
    heart.setAttribute('aria-label', 'Heart this memory');
    foot.append(heart);
    if (m.by === COUPLE.me || COUPLE.me === 'owner') foot.append(btn('🗑', 'sm', () => { if (confirm('Remove this memory from the jar?')) COUPLE.act({ type: 'memory.remove', id: m.id }).catch(e => HUB.toast(e.message)); }));
    c.append(foot);
    return c;
  }

  function draw() {
    const s = COUPLE.state; if (!s) return;
    root.textContent = '';
    const hero = el('section', 'cp-hero mj-hero');
    const jar = el('button', 'mj-jar'); jar.type = 'button'; jar.setAttribute('aria-label', 'Shake the jar for a random memory');
    jar.append(el('span', 'mj-lid'), el('span', 'mj-glass'));
    const glass = jar.lastChild;
    s.memories.slice(-14).forEach((m, i) => { const p = el('span', 'mj-paper'); p.style.setProperty('--x', `${(i * 37) % 80 + 10}%`); p.style.setProperty('--y', `${90 - Math.floor(i / 4) * 16}%`); p.style.setProperty('--r', `${(i * 53) % 60 - 30}deg`); glass.append(p); });
    jar.onclick = () => shake(jar);
    const txt = el('div');
    txt.append(el('h2', '', '🫙 Our memory jar'), el('p', '', s.memories.length ? `${s.memories.length} ${s.memories.length === 1 ? 'memory' : 'memories'} inside. Tap the jar to pull one out.` : 'Empty for now – drop in your first memory.'));
    const on = el('span'); txt.append(on); COUPLE.status(on);
    hero.append(jar, txt);
    root.append(hero);
    const row = el('div', 'cp-row');
    row.append(btn('＋ Add a memory', 'primary', add));
    [['all', 'All'], ['mine', 'Mine'], ['theirs', COUPLE.name(COUPLE.partner())], ['photo', '📷 Photos']].forEach(([id, t]) => { const b = btn(t, 'sm' + (filter === id ? ' primary' : ''), () => { filter = id; draw(); }); row.append(b); });
    root.append(row);

    const md = new Date().toISOString().slice(5, 10);
    const otd = s.memories.filter(m => m.date.slice(5) === md && yearsAgo(m.date) > 0);
    if (otd.length) { const sec = el('section', 'panel mj-otd'); sec.append(el('h3', '', '📅 On this day')); otd.forEach(m => { sec.append(el('p', 'muted small', `${yearsAgo(m.date)} year${yearsAgo(m.date) > 1 ? 's' : ''} ago`), note(m)); }); root.append(sec); }

    const list = s.memories.filter(m => filter === 'all' || (filter === 'mine' && m.by === COUPLE.me) || (filter === 'theirs' && m.by !== COUPLE.me) || (filter === 'photo' && m.photo)).slice().sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    const wall = el('div', 'mj-wall');
    list.forEach(m => wall.append(note(m)));
    if (!list.length) wall.append(el('p', 'cp-empty', 'Nothing here yet.'));
    root.append(wall);
  }

  function shake(jar) {
    const s = COUPLE.state; if (!s.memories.length) { add(); return; }
    jar.classList.remove('shake'); void jar.offsetWidth; jar.classList.add('shake');
    if (window.SND) SND.play('pop');
    setTimeout(() => {
      const m = s.memories[Math.floor(Math.random() * s.memories.length)];
      dlg.textContent = ''; dlg.classList.add('mj-dlg');
      dlg.append(el('p', 'mj-pop', '✨ From the jar ✨'), note(m, true));
      const r = el('div', 'cp-row'); r.append(btn('Another one', 'primary', () => { dlg.close(); shake(jar); }), btn('Close', '', () => dlg.close()));
      dlg.append(r); dlg.showModal();
    }, 650);
  }

  function add() {
    dlg.textContent = ''; dlg.classList.remove('mj-dlg');
    const f = el('form'); f.method = 'dialog';
    const title = el('input'); title.maxLength = 80; title.placeholder = 'e.g. Our first video call';
    const text = el('textarea'); text.rows = 4; text.maxLength = 600; text.required = true; text.placeholder = 'What happened? What made it special?';
    const date = el('input'); date.type = 'date'; date.value = new Date().toISOString().slice(0, 10);
    const file = el('input'); file.type = 'file'; file.accept = 'image/*';
    const prev = el('div');
    let photo = null;
    file.onchange = async () => { prev.textContent = ''; photo = null; if (!file.files[0]) return; try { photo = await COUPLE.shrink(file.files[0]); const i = el('img', 'cp-photo'); i.src = photo; prev.append(i); } catch (e) { HUB.toast(e.message); } };
    f.append(el('h2', '', '🫙 Add a memory'), field('Title (optional)', title), field('The memory', text), field('When', date), field('Photo (optional)', file), prev);
    const r = el('div', 'cp-row'); const ok = el('button', 'btn primary', 'Drop it in the jar'); ok.type = 'submit';
    r.append(ok, btn('Cancel', '', () => dlg.close())); f.append(r);
    f.onsubmit = async e => {
      e.preventDefault(); if (busy || !text.value.trim()) return; busy = true; ok.disabled = true; ok.textContent = 'Saving…';
      try { await COUPLE.act({ type: 'memory.add', title: title.value, text: text.value, date: date.value, photo }); dlg.close(); HUB.toast('🫙 In the jar!'); if (HUB.activity) HUB.activity.add('memory'); }
      catch (err) { HUB.toast(err.message); } finally { busy = false; ok.disabled = false; ok.textContent = 'Drop it in the jar'; }
    };
    dlg.append(f); dlg.showModal(); text.focus();
  }

  root.append(el('p', 'cp-empty', 'Opening the jar…'));
  COUPLE.start(draw).catch(e => { root.textContent = ''; root.append(el('p', 'cp-empty', '⚠️ ' + e.message)); });
})();
