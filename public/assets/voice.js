/*
 * ============================================================================
 *  voice.js – the Voice pack: ONE place that reads text aloud for every card
 * ============================================================================
 *  Before, each card used the first voice the browser listed for a language – often the
 *  robotic "compact" one. Now every card calls HUB.voice.speak() and gets the best voice:
 *
 *  Engines (chosen per language in the 🎙 Voice pack card, saved on this device):
 *    auto     the smoothest voice ON THIS DEVICE, picked by rankVoice():
 *               Natural / Neural (Edge, Windows 11) > Premium (Apple) > Enhanced (Apple) >
 *               Siri > Google (Chrome) > other network voices > standard > eSpeak;
 *               Apple's joke voices (Bells, Bubbles, Zarvox …) are never used.
 *    device   one device voice you picked yourself (by its name)
 *    azure    Microsoft Azure neural voices (the smoothest, the same for all your devices).
 *               Either "direct" (your Speech key + region, saved on this device only) or through
 *               your own Cloudflare reminder helper (/tts – the key then lives only in Cloudflare).
 *               Audio is cached in the browser (Cache Storage "card-hub-voice") so a sentence is
 *               only fetched once; if Azure fails, the device voice is used instead.
 *
 *  HUB.voice.speak(text, lang, { rate, slow, onstart, onend }) → Promise<boolean>   (true = spoke)
 *           lang = a card language code ('no', 'ta', 'de', 'fr', 'ja', 'zh', 'en', 'sv', 'es')
 *                  or a BCP-47 tag ('nb-NO', 'ta-IN' …)
 *  HUB.voice.stop() · HUB.voice.can(lang) · HUB.voice.ranked(lang) · HUB.voice.label(voice)
 *  HUB.voice.settings() / save(s) · HUB.voice.LANGS · HUB.voice.AZURE (neural voices per language)
 *  Settings (localStorage hub:voicePack, this device only – never synced, never in a backup):
 *    { rate: 1, pitch: 1, langs: { no: { engine, device, azure } }, azure: { mode, key, region }, cache: true }
 * ============================================================================
 */
(function () {
  'use strict';
  const LANGS = {
    en: { name: 'English', flag: '🇬🇧', tags: ['en-GB', 'en-US', 'en'], sample: 'Hello! This is how I will read your cards to you.' },
    no: { name: 'Norwegian', flag: '🇳🇴', tags: ['nb-NO', 'no-NO', 'nn-NO', 'nb', 'no'], sample: 'Hei! Slik leser jeg kortene dine høyt for deg.' },
    ta: { name: 'Tamil', flag: '🇱🇰', tags: ['ta-LK', 'ta-IN', 'ta'], sample: 'வணக்கம்! நான் உங்கள் அட்டைகளை இப்படித்தான் வாசிப்பேன்.' },
    de: { name: 'German', flag: '🇩🇪', tags: ['de-DE', 'de-AT', 'de-CH', 'de'], sample: 'Hallo! So lese ich dir deine Karten vor.' },
    fr: { name: 'French', flag: '🇫🇷', tags: ['fr-FR', 'fr-CA', 'fr'], sample: 'Bonjour ! Voilà comment je vais te lire tes cartes.' },
    ja: { name: 'Japanese', flag: '🇯🇵', tags: ['ja-JP', 'ja'], sample: 'こんにちは。このように カードを 読み上げます。' },
    zh: { name: 'Chinese', flag: '🇨🇳', tags: ['zh-CN', 'zh-TW', 'zh-HK', 'zh'], sample: '你好！我会这样为你朗读卡片。' },
    sv: { name: 'Swedish', flag: '🇸🇪', tags: ['sv-SE', 'sv'], sample: 'Hej! Så här läser jag upp dina kort.' },
    es: { name: 'Spanish', flag: '🇪🇸', tags: ['es-ES', 'es-MX', 'es'], sample: '¡Hola! Así te leeré tus tarjetas.' }
  };
  // Azure neural voices (Microsoft's names) – the first one is the default
  const AZURE = {
    en: [['en-GB-SoniaNeural', 'Sonia (UK)'], ['en-US-AvaMultilingualNeural', 'Ava (US)'], ['en-US-AndrewMultilingualNeural', 'Andrew (US)'], ['en-GB-RyanNeural', 'Ryan (UK)']],
    no: [['nb-NO-PernilleNeural', 'Pernille'], ['nb-NO-IselinNeural', 'Iselin'], ['nb-NO-FinnNeural', 'Finn']],
    ta: [['ta-LK-SaranyaNeural', 'Saranya (Sri Lanka)'], ['ta-LK-KumarNeural', 'Kumar (Sri Lanka)'], ['ta-IN-PallaviNeural', 'Pallavi (India)'], ['ta-IN-ValluvarNeural', 'Valluvar (India)']],
    de: [['de-DE-KatjaNeural', 'Katja'], ['de-DE-SeraphinaMultilingualNeural', 'Seraphina'], ['de-DE-ConradNeural', 'Conrad']],
    fr: [['fr-FR-DeniseNeural', 'Denise'], ['fr-FR-VivienneMultilingualNeural', 'Vivienne'], ['fr-FR-HenriNeural', 'Henri']],
    ja: [['ja-JP-NanamiNeural', 'Nanami'], ['ja-JP-KeitaNeural', 'Keita'], ['ja-JP-AoiNeural', 'Aoi']],
    zh: [['zh-CN-XiaoxiaoNeural', 'Xiaoxiao'], ['zh-CN-YunxiNeural', 'Yunxi'], ['zh-CN-XiaoyiNeural', 'Xiaoyi']],
    sv: [['sv-SE-SofieNeural', 'Sofie'], ['sv-SE-MattiasNeural', 'Mattias']],
    es: [['es-ES-ElviraNeural', 'Elvira'], ['es-ES-AlvaroNeural', 'Álvaro']]
  };
  const JOKE = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|princess|pipe organ|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i;
  const DEF = { rate: 1, pitch: 1, langs: {}, azure: { mode: 'off', key: '', region: 'westeurope' }, cache: true };
  const settings = () => { const s = Object.assign({}, DEF, HUB.store.get('voicePack', {}) || {}); s.azure = Object.assign({}, DEF.azure, s.azure || {}); s.langs = s.langs || {}; return s; };
  const save = s => HUB.store.set('voicePack', s);

  /** 'nb-NO' → 'no', 'ta' → 'ta', 'en-US' → 'en' */
  function code(lang) {
    const l = String(lang || 'en').toLowerCase();
    if (LANGS[l]) return l;
    const base = l.split(/[-_]/)[0];
    if (base === 'nb' || base === 'nn') return 'no';
    return LANGS[base] ? base : base;
  }
  const tagOf = c => (LANGS[c] ? LANGS[c].tags[0] : c);

  /* ------------------------------ device voices ------------------------------ */
  const all = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []) || [];
  function rankVoice(v, c) {
    const n = v.name || '', lang = (v.lang || '').replace('_', '-').toLowerCase(), tags = (LANGS[c] ? LANGS[c].tags : [c]).map(t => t.toLowerCase());
    if (!tags.some(t => lang === t || lang.startsWith(t.split('-')[0] + '-') || lang === t.split('-')[0])) return -1;
    if (JOKE.test(n)) return -1;
    let s = 10;
    if (/natural|neural/i.test(n)) s += 60;
    else if (/premium/i.test(n)) s += 50;
    else if (/enhanced|improved/i.test(n)) s += 40;
    else if (/siri/i.test(n)) s += 35;
    else if (/^google/i.test(n)) s += 25;
    else if (v.localService === false) s += 15;
    if (/espeak|compact/i.test(n)) s -= 25;
    const i = tags.findIndex(t => lang === t);                     // preferred region first (ta-LK before ta-IN …)
    if (i >= 0) s += 6 - Math.min(5, i);
    if (v.default) s += 1;
    return Math.max(1, s);                                      // a poor voice is still better than none
  }
  const ranked = lang => { const c = code(lang); return all().map(v => ({ v, s: rankVoice(v, c) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s); };
  const label = v => /natural|neural/i.test(v.name) ? '✨ Natural' : /premium/i.test(v.name) ? '✨ Premium' : /enhanced|improved/i.test(v.name) ? '⭐ Enhanced' : /siri/i.test(v.name) ? '⭐ Siri' : /^google/i.test(v.name) ? '◆ Google' : v.localService === false ? '◆ Online' : '• Standard';
  function deviceVoice(c, s) {
    const pick = (s.langs[c] || {}).device, list = ranked(c);
    if ((s.langs[c] || {}).engine === 'device' && pick) { const x = list.find(r => r.v.name === pick); if (x) return x.v; }
    return list.length ? list[0].v : null;
  }

  /* -------------------------------- speaking -------------------------------- */
  let audio = null, token = 0;
  function stop() {
    token++;
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch { /* not supported */ }
    if (audio) { try { audio.pause(); } catch { /* ignore */ } audio = null; }
  }
  const clean = t => String(t || '').replace(/…/g, '').replace(/\s+/g, ' ').trim().slice(0, 1000);

  function speakDevice(text, c, s, o, my) {
    return new Promise(res => {
      if (!window.speechSynthesis) return res(false);
      const v = deviceVoice(c, s);
      const u = new SpeechSynthesisUtterance(text);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = tagOf(c);
      u.rate = HUB.clamp((o.rate || 1) * s.rate * (o.slow ? 0.7 : 1), 0.4, 2); u.pitch = HUB.clamp(s.pitch, 0.5, 1.6);
      let done = false; const fin = ok => { if (done) return; done = true; if (my === token && o.onend) o.onend(ok); res(ok); };
      u.onstart = () => { if (o.onstart) o.onstart(); };
      u.onend = () => fin(true); u.onerror = () => fin(false);
      try { speechSynthesis.speak(u); } catch { fin(false); }
      // Safari sometimes never fires onend for very short texts
      setTimeout(() => { if (!speechSynthesis.speaking && !speechSynthesis.pending) fin(true); }, Math.max(4000, text.length * 180));
    });
  }

  const esc = t => t.replace(/[<>&'"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[ch]));
  const VOICE_RE = /^[a-z]{2,3}-[A-Z]{2}-[A-Za-z]+Neural$/;
  async function azureAudio(text, voiceName, rate, s) {
    const az = s.azure, key = `https://card-hub.voice/${encodeURIComponent(voiceName)}/${rate.toFixed(2)}/${await hash(text)}`;
    let cache = null;
    if (s.cache && window.caches) { try { cache = await caches.open('card-hub-voice'); const hit = await cache.match(key); if (hit) return hit.blob(); } catch { cache = null; } }
    let res;
    if (az.mode === 'helper') {
      const h = Object.assign({ url: '', key: '' }, HUB.store.get('rmHelper', {}) || {});
      if (!/^https:\/\//.test(h.url) || !h.key) throw new Error('Set up the reminder helper first (Reminders card)');
      res = await fetch(h.url.replace(/\/+$/, '') + '/tts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Helper-Key': h.key }, body: JSON.stringify({ text, voice: voiceName, rate }), credentials: 'omit', referrerPolicy: 'no-referrer' });
    } else {
      if (!/^[a-z0-9]{2,30}$/.test(az.region) || !az.key) throw new Error('Add your Azure Speech key and region');
      const loc = voiceName.split('-').slice(0, 2).join('-'), pct = Math.round((rate - 1) * 100);
      const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${loc}"><voice name="${voiceName}"><prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${esc(text)}</prosody></voice></speak>`;
      res = await fetch(`https://${az.region}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': az.key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3' }, body: ssml, credentials: 'omit', referrerPolicy: 'no-referrer' });
    }
    if (res.status === 401 || res.status === 403) throw new Error('Azure says the key is wrong (or the region)');
    if (res.status === 429) throw new Error('Azure: too many requests or the free amount is used up');
    if (!res.ok) throw new Error('Azure answered ' + res.status);
    const blob = await res.blob();
    if (!/audio/.test(blob.type) && blob.size < 500) throw new Error('Azure sent no audio');
    const s2 = settings(); s2.usage = s2.usage && s2.usage.month === new Date().toISOString().slice(0, 7) ? s2.usage : { month: new Date().toISOString().slice(0, 7), chars: 0 };
    s2.usage.chars += text.length; save(s2);
    if (cache) { try { await cache.put(key, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })); trimCache(cache); } catch { /* storage full */ } }
    return blob;
  }
  async function trimCache(cache) { const keys = await cache.keys(); for (let i = 0; i < keys.length - 800; i++) await cache.delete(keys[i]); }
  async function hash(t) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join(''); }

  async function speak(text, lang, o = {}) {
    text = clean(text); stop();
    const my = token;
    if (!text) return false;
    const c = code(lang), s = settings(), L = s.langs[c] || {};
    if (L.engine === 'azure' && s.azure.mode !== 'off' && AZURE[c]) {
      try {
        const voiceName = VOICE_RE.test(L.azure || '') ? L.azure : AZURE[c][0][0];
        const blob = await azureAudio(text, voiceName, HUB.clamp((o.rate || 1) * s.rate * (o.slow ? 0.75 : 1), 0.5, 1.6), s);
        if (my !== token) return false;
        const url = URL.createObjectURL(blob);
        const r = await new Promise(res => {
          const a = new Audio(url); audio = a;
          let done = false; const fin = v => { if (done) return; done = true; URL.revokeObjectURL(url); if (audio === a) audio = null; res(v); };
          a.onplay = () => { if (o.onstart) o.onstart(); }; a.onended = () => fin('ok'); a.onerror = () => fin('error'); a.onpause = () => { if (!a.ended) fin('stopped'); };
          a.play().catch(() => fin('error'));
        });
        if (r === 'ok') { if (my === token && o.onend) o.onend(true); return true; }
        if (r === 'stopped' || my !== token) return false;
        throw new Error('the audio could not play');
      } catch (e) {
        if (my !== token) return false;
        if (!speak.warned) { speak.warned = true; HUB.toast('Azure voice: ' + e.message + ' – using the device voice'); }
      }
    }
    return speakDevice(text, c, s, o, my);
  }
  const can = lang => { const c = code(lang), s = settings(); return !!((s.langs[c] || {}).engine === 'azure' && s.azure.mode !== 'off' && AZURE[c]) || ranked(c).length > 0; };

  // the voice list arrives late in Chrome – cards that draw "🔊" buttons can listen for this
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => document.dispatchEvent(new Event('hub-voices')));

  HUB.voice = { speak, stop, can, ranked, label, rankVoice, code, settings, save, LANGS, AZURE, VOICE_RE, azureAudio: (t, v, r) => azureAudio(clean(t), v, r, settings()) };
})();
