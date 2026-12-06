/*
 * ============================================================================
 *  vp-app.js – Voice pack card (load last; the engine itself is assets/voice.js)
 * ============================================================================
 *  Screens (one page, kept tidy with rows that expand):
 *    • Speed and pitch for all voices
 *    • One row per language: flag · name · the voice in use + its quality (✨ Natural, ⭐ Enhanced,
 *      ◆ Google, • Standard, ☁ Azure) · ▶ test. Tap the row to choose:
 *        ✨ Auto (smoothest on this device) · 🎚 a device voice (each with ▶ preview) · ☁ Azure neural
 *    • ☁ Azure neural voices: off / direct (your Speech key + region) / through your reminder helper,
 *      test, characters used this month, audio cache (clear), “use Azure for every language”
 *    • 💡 How to get smoother free voices on iPhone, Mac, Windows and Android
 *  Everything is saved on THIS device only (hub:voicePack) – a phone and a PC have different voices.
 * ============================================================================
 */
(function () {
  'use strict';
  const { $, el } = HUB;
  HUB.cardShell('voice');
  const V = HUB.voice, root = $('#vp');
  const REGIONS = ['westeurope', 'northeurope', 'swedencentral', 'norwayeast', 'uksouth', 'francecentral', 'germanywestcentral', 'eastus', 'westus2', 'centralindia', 'southeastasia', 'japaneast'];
  let open = null;
  const btn = (t, cls, fn, title) => { const b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
  const S = () => V.settings();
  const setLang = (c, patch) => { const s = S(); s.langs[c] = Object.assign({}, s.langs[c] || {}, patch); V.save(s); };
  const azureOn = () => S().azure.mode !== 'off';

  /** what will speak for language c right now */
  function current(c) {
    const s = S(), L = s.langs[c] || {};
    if (L.engine === 'azure' && azureOn() && V.AZURE[c]) { const a = V.AZURE[c].find(x => x[0] === L.azure) || V.AZURE[c][0]; return { name: a[1], tier: '☁ Azure neural', ok: true }; }
    const list = V.ranked(c), pick = L.engine === 'device' && L.device ? list.find(r => r.v.name === L.device) : null, v = (pick || list[0] || {}).v;
    return v ? { name: v.name, tier: V.label(v), ok: true } : { name: 'no voice on this device', tier: '⚠', ok: false };
  }

  function draw() {
    root.textContent = '';
    const s = S();
    // speed + pitch
    const g = el('div', 'panel');
    g.append(el('h2', '', '🎚 All voices'));
    const slider = (label, key, min, max, step) => {
      const w = el('label', 'fld'); const out = el('b', '', s[key].toFixed(2) + '×');
      const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = s[key];
      i.oninput = () => { out.textContent = Number(i.value).toFixed(2) + '×'; };
      i.onchange = () => { const x = S(); x[key] = Number(i.value); V.save(x); };
      const top = el('span', 'row'); top.append(el('span', 'grow', label), out); w.append(top, i); g.append(w);
    };
    slider('Speed', 'rate', 0.6, 1.4, 0.05); slider('Pitch', 'pitch', 0.7, 1.3, 0.05);
    root.append(g);
    // languages
    const lp = el('div', 'panel');
    lp.append(el('h2', '', '🌍 Voice per language'));
    Object.entries(V.LANGS).forEach(([c, L]) => lp.append(langRow(c, L)));
    root.append(lp);
    root.append(azurePanel(), tips());
  }

  function langRow(c, L) {
    const cur = current(c), isOpen = open === c, w = el('div', 'lrow' + (isOpen ? ' open' : '') + (cur.ok ? '' : ' none'));
    const head = el('div', 'lhead');
    const main = el('button', 'lmain'); main.type = 'button'; main.setAttribute('aria-expanded', String(isOpen));
    const t = el('span', 'grow'); t.append(el('b', '', `${L.flag} ${L.name}`), el('span', 'small muted', `${cur.tier} · ${cur.name}`));
    main.append(t, el('span', 'chev', isOpen ? '▾' : '▸'));
    main.onclick = () => { open = isOpen ? null : c; draw(); };
    head.append(main, btn('▶', 'sm play', () => V.speak(L.sample, c), `Test ${L.name}`));
    w.append(head);
    if (!isOpen) return w;
    const d = el('div', 'ldetail'), s = S(), LS = s.langs[c] || {}, engine = LS.engine || 'auto';
    const chips = el('div', 'chips');
    [['auto', '✨ Auto – smoothest here'], ['device', '🎚 Choose a device voice'], ['azure', '☁ Azure neural']].forEach(([k, n]) => {
      const ch = el('button', 'chip' + (engine === k ? ' on' : ''), n); ch.type = 'button';
      ch.onclick = () => { if (k === 'azure' && !azureOn()) { HUB.toast('Set up Azure below first'); $('#azp').scrollIntoView({ behavior: 'smooth' }); return; } setLang(c, { engine: k }); draw(); };
      chips.append(ch);
    });
    d.append(chips);
    const sample = el('input'); sample.value = L.sample; sample.maxLength = 300; sample.setAttribute('aria-label', 'Test sentence');
    const sw = el('label', 'fld'); sw.append(el('span', '', 'Test sentence'), sample); d.append(sw);
    if (engine === 'azure') {
      (V.AZURE[c] || []).forEach(([id, name]) => {
        const r = el('div', 'vopt' + ((LS.azure || V.AZURE[c][0][0]) === id ? ' on' : ''));
        const pick = el('button', 'grow vname'); pick.type = 'button'; pick.append(el('b', '', name), el('span', 'small muted', id));
        pick.onclick = () => { setLang(c, { azure: id }); draw(); };
        r.append(pick, btn('▶', 'sm', async () => { try { const b = await V.azureAudio(sample.value, id, S().rate); const a = new Audio(URL.createObjectURL(b)); a.play(); } catch (e) { HUB.toast(e.message); } }, 'Preview ' + name));
        d.append(r);
      });
    } else {
      const list = V.ranked(c);
      if (!list.length) d.append(el('p', 'warn', `This device has no ${L.name} voice. See “How to get smoother voices” below – or use ☁ Azure.`));
      list.slice(0, engine === 'device' ? 30 : 5).forEach(({ v }, i) => {
        const chosen = engine === 'device' ? LS.device === v.name || (!LS.device && i === 0) : i === 0;
        const r = el('div', 'vopt' + (chosen ? ' on' : ''));
        const pick = el('button', 'grow vname'); pick.type = 'button'; pick.append(el('b', '', v.name), el('span', 'small muted', `${V.label(v)} · ${v.lang}${v.localService === false ? ' · needs internet' : ''}`));
        pick.onclick = () => { setLang(c, { engine: 'device', device: v.name }); draw(); };
        r.append(pick, btn('▶', 'sm', () => { const x = new SpeechSynthesisUtterance(sample.value); x.voice = v; x.lang = v.lang; x.rate = S().rate; x.pitch = S().pitch; speechSynthesis.cancel(); speechSynthesis.speak(x); }, 'Preview ' + v.name));
        d.append(r);
      });
      if (engine === 'auto' && list.length > 5) d.append(el('p', 'small muted', `${list.length} voices – choose “Choose a device voice” to see all.`));
    }
    d.append(btn('▶ Play the test sentence', 'primary', () => V.speak(sample.value, c)));
    w.append(d);
    return w;
  }

  function azurePanel() {
    const s = S(), az = s.azure, p = el('div', 'panel'); p.id = 'azp';
    p.append(el('h2', '', '☁ Azure neural voices (smoothest)'));
    p.append(el('p', 'small muted', 'Microsoft’s neural voices sound almost human in all these languages – also Norwegian and Sri Lankan Tamil – and the same on every device. Azure’s free tier (F0) includes a monthly amount of neural voice characters (see Azure’s pricing page); Card Hub keeps every sentence it fetched, so repeats cost nothing.'));
    const mode = el('select'); [['off', 'Off'], ['direct', 'On – my Speech key on this device'], ['helper', 'On – through my reminder helper (key stays in Cloudflare)']].forEach(([k, n]) => mode.append(new Option(n, k))); mode.value = az.mode;
    const mw = el('label', 'fld'); mw.append(el('span', '', 'Azure voices'), mode); p.append(mw);
    const keyIn = el('input'); keyIn.type = 'password'; keyIn.autocomplete = 'off'; keyIn.placeholder = az.key ? 'saved – paste a new key to replace' : 'Key 1 from your Speech resource';
    const kw = el('label', 'fld'); kw.append(el('span', '', 'Speech key'), keyIn);
    const reg = el('select'); REGIONS.forEach(r => reg.append(new Option(r, r))); if (!REGIONS.includes(az.region)) reg.append(new Option(az.region, az.region)); reg.value = az.region;
    const rw = el('label', 'fld'); rw.append(el('span', '', 'Region (the “Location/Region” of the resource)'), reg);
    const direct = el('div'); direct.append(kw, rw);
    const helper = el('p', 'small muted', 'Uses the helper address and key from the Reminders card. Add two secrets to that Cloudflare worker: AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (steps in your private docs).');
    const vis = () => { direct.hidden = mode.value !== 'direct'; helper.hidden = mode.value !== 'helper'; };
    mode.onchange = vis; vis();
    p.append(direct, helper);
    const r = el('div', 'row');
    r.append(btn('Save', 'primary', () => {
      const x = S(); x.azure = { mode: mode.value, key: mode.value === 'direct' ? keyIn.value.trim() || az.key : '', region: reg.value };   // the key is only kept in direct mode
      if (mode.value === 'off') Object.keys(x.langs).forEach(c => { if (x.langs[c].engine === 'azure') x.langs[c].engine = 'auto'; });
      V.save(x); HUB.toast('Saved'); draw();
    }), btn('▶ Test', '', async () => {
      const x = S(); x.azure = { mode: mode.value, key: keyIn.value.trim() || az.key, region: reg.value }; V.save(x);
      try { const b = await V.azureAudio('Hei! Dette er en nevral stemme fra Azure.', 'nb-NO-PernilleNeural', 1); new Audio(URL.createObjectURL(b)).play(); HUB.toast('Azure works ☁'); } catch (e) { HUB.toast(e.message); }
    }));
    if (azureOn()) r.append(btn('☁ Use Azure for every language', 'sm', () => { const x = S(); Object.keys(V.LANGS).forEach(c => { x.langs[c] = Object.assign({}, x.langs[c] || {}, { engine: 'azure' }); }); V.save(x); draw(); }));
    p.append(r);
    const u = s.usage && s.usage.month === new Date().toISOString().slice(0, 7) ? s.usage.chars : 0;
    p.append(el('p', 'small', `This month: ${u.toLocaleString()} characters fetched from Azure on this device.`));
    const cr = el('div', 'row');
    const cb = el('input'); cb.type = 'checkbox'; cb.checked = s.cache !== false; cb.id = 'vpCache'; cb.onchange = () => { const x = S(); x.cache = cb.checked; V.save(x); };
    const cl = el('label', 'grow small', ' Keep fetched sentences on this device (saves quota, works offline)'); cl.htmlFor = 'vpCache';
    cr.append(cb, cl, btn('🗑 Clear', 'sm', async () => { try { await caches.delete('card-hub-voice'); HUB.toast('Voice cache cleared'); } catch { HUB.toast('Nothing to clear'); } }, 'Clear the voice cache'));
    p.append(cr);
    const how = el('details'); how.append(el('summary', 'small', 'How do I get a Speech key? (5 minutes)'));
    const ol = el('ol', 'small');
    ['portal.azure.com → Create a resource → search “Speech” → Create.', 'Pick your subscription, a resource group, the region (e.g. West Europe or Norway East) and the pricing tier Free F0.', 'When it is created: Keys and Endpoint → copy KEY 1 and the Location/Region.', 'Paste them here, choose “my Speech key on this device”, Save and ▶ Test.', 'Safer: put the key in your reminder helper instead (it never reaches the browser).'].forEach(x => ol.append(el('li', '', x)));
    how.append(ol); p.append(how);
    return p;
  }

  function tips() {
    const p = el('details', 'panel');
    p.append(el('summary', '', '💡 How to get smoother voices for free'));
    [['📱 iPhone / iPad', 'Settings → Accessibility → Spoken Content → Voices → pick the language → download a voice marked Enhanced or Premium (e.g. Norwegian “Nora”, German “Anna”). Restart Card Hub and it is picked automatically.'],
      ['💻 Mac', 'System Settings → Accessibility → Spoken Content → System voice → Manage Voices… → download Premium/Enhanced voices for each language.'],
      ['🪟 Windows', 'Open Card Hub in Microsoft Edge: it has free ✨ Natural online voices for all these languages, including Tamil and Norwegian. Or Settings → Time & language → Speech → Add voices.'],
      ['🤖 Android', 'Settings → System → Languages → Text-to-speech → Google → Install voice data → download the languages (choose a voice with high quality).'],
      ['🌐 Chrome on a PC', 'Chrome adds “Google …” online voices for many languages (◆). Edge’s Natural voices are smoother; Azure is the smoothest everywhere.']]
      .forEach(([h, t]) => { const x = el('div', 'tip'); x.append(el('b', '', h), el('p', 'small', t)); p.append(x); });
    return p;
  }

  document.addEventListener('hub-voices', () => draw());
  draw();
  setTimeout(draw, 600);   // Chrome lists its voices a moment after the page opens
})();
