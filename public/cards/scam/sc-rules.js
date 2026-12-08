/*
 * sc-rules.js – 🕵️ Scam inbox: the warning signs, in English and Norwegian.
 *   SCAM.check(text) → { score, risk: 'ok'|'care'|'high', signs: [{ w: weight, t: title, why, hit }], links: [...], numbers: [...] }
 * Everything runs in this browser – the message is never sent anywhere.
 * Weights: 3 = strong sign of fraud, 2 = common in scams, 1 = worth noticing. 0–2 ok · 3–5 be careful · 6+ likely scam.
 */
window.SCAM = window.SCAM || {};
(function (S) {
  'use strict';
  // [weight, title, why, regex]
  const RULES = [
    [3, 'Asks for a code, password or BankID', 'No bank, Vipps, NAV, Posten or police ever asks for codes or passwords by message or phone.', /\b(bankid|engangskode|one[- ]time (pass)?code|verification code|passord|password|pin[- ]?(code|kode)?|kodebrikke|security code|log ?in (details|credentials)|personnummer|fødselsnummer)\b/i],
    [3, 'Payment by gift card, crypto or transfer to a stranger', 'Gift cards and crypto can’t be stopped or refunded – scammers love them.', /\b(gift ?cards?|gavekort|itunes card|steam card|google play card|bitcoin|crypto|krypto|usdt|western union|moneygram|wire transfer)\b/i],
    [2, 'Pressure and urgency', 'Scammers rush you so you don’t stop and think.', /\b(urgent|immediately|within (24|48) hours|today only|act now|last (chance|warning)|haster|umiddelbart|innen 24 timer|siste (varsel|sjanse)|snarest)\b/i],
    [2, 'Threat: blocked account, fine or police', 'Fear is a classic trick. Real authorities send letters, not threatening texts.', /\b(suspended|blocked|locked|closed|deactivated|sperret|stengt|blokkert|politi|police|arrest|lawsuit|inkasso|debt collect|fine of|bot på|tax (refund|debt)|skatteetaten|hmrc)\b/i],
    [2, 'A parcel waiting / customs fee', 'Fake parcel messages ask for a small fee to steal card details.', /\b(parcel|package|pakke|sending|delivery (failed|attempt)|leveringsforsøk|toll|customs|fortolling|redelivery|ny levering)\b.*\b(fee|pay|betal|gebyr|kr|nok|£|\$)/i],
    [2, 'Too good to be true: prize, refund or inheritance', 'You can’t win a lottery you never entered.', /\b(you (have )?won|winner|congratulations|gratulerer|du har vunnet|prize|premie|lottery|inheritance|arv|refund of|tilbakebetaling|free iphone|gratis)\b/i],
    [2, '“Hi mum/dad, new number”', 'A common WhatsApp/SMS trick: a “child” on a new number who suddenly needs money.', /\b(hi (mum|mom|dad)|hei (mamma|pappa)|new number|nytt nummer|lost my phone|mistet telefonen)\b/i],
    [2, 'Asks you to pay or log in through a link', 'Go to the service yourself (app or typed address) instead of tapping the link.', /\b(click|tap|klikk|trykk|follow|log ?in|logg ?inn|verify|bekreft|update your|oppdater)\b.{0,60}(link|lenke|here|her|https?:\/\/)/i],
    [1, 'Generic greeting', 'Real companies usually use your name.', /^\s*(dear (customer|client|user|sir|madam)|kjære kunde|hello customer|hei kunde)/im],
    [1, 'Investment or job offer out of the blue', 'High returns or easy money from a stranger = a scam.', /\b(invest|investment|guaranteed (return|profit)|trading|forex|earn \d|tjen \d|work from home|hjemmekontor|easy money|passiv inntekt)\b/i],
    [1, 'Asks you to move to WhatsApp/Telegram or keep it secret', 'Moving the chat or asking for secrecy hides the scam from others.', /\b(whatsapp|telegram|signal me|don'?t tell|ikke fortell|keep (this )?secret|hold det hemmelig)\b/i],
    [1, 'Remote access app', 'Never install AnyDesk/TeamViewer for someone who contacted you.', /\b(anydesk|teamviewer|quick ?support|remote access|fjernstyring)\b/i]
  ];
  // brands that are often faked – a link with the name but not the real domain is a big red flag
  const BRANDS = { dnb: ['dnb.no'], vipps: ['vipps.no'], nav: ['nav.no'], posten: ['posten.no', 'bring.no'], bring: ['bring.com', 'bring.no'], postnord: ['postnord.no', 'postnord.com'], skatteetaten: ['skatteetaten.no'], altinn: ['altinn.no'], helsenorge: ['helsenorge.no'], bankid: ['bankid.no'], sparebank: ['sparebank1.no'], nordea: ['nordea.no', 'nordea.com'], telenor: ['telenor.no'], telia: ['telia.no'], 'royal mail': ['royalmail.com'], royalmail: ['royalmail.com'], hmrc: ['gov.uk'], dvla: ['gov.uk'], evri: ['evri.com'], dpd: ['dpd.co.uk', 'dpd.no'], dhl: ['dhl.com', 'dhl.no'], paypal: ['paypal.com'], amazon: ['amazon.com', 'amazon.co.uk'], netflix: ['netflix.com'], apple: ['apple.com', 'icloud.com'], microsoft: ['microsoft.com'], facebook: ['facebook.com'], instagram: ['instagram.com'], finn: ['finn.no'] };
  const SHORT = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|cutt\.ly|rb\.gy|shorturl\.at|tiny\.cc|s\.id|t\.ly)$/i;
  const ODD_TLD = /\.(top|xyz|click|link|info|live|shop|online|site|icu|buzz|cfd|sbs|rest|support|help|vip|cc|ru|cn)$/i;
  const host = u => { try { return new URL(/^https?:/i.test(u) ? u : 'http://' + u).hostname.toLowerCase(); } catch { return ''; } };
  const realDomain = (h, list) => list.some(d => h === d || h.endsWith('.' + d));

  S.links = text => [...new Set((String(text).match(/\b((https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s<>"')]*)?)/gi) || []).filter(x => /[a-z]\.[a-z]{2,}/i.test(x) && !/@/.test(x)))].slice(0, 15);

  S.checkLink = u => {
    const h = host(u), out = [];
    if (!h) return out;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) out.push([3, 'The address is just numbers (an IP)']);
    if (/xn--/.test(h)) out.push([3, 'Look-alike letters (punycode) in the address']);
    if (SHORT.test(h)) out.push([2, 'Shortened link – hides where it goes']);
    if (ODD_TLD.test(h)) out.push([1, `Unusual ending (.${h.split('.').pop()})`]);
    if (/^http:\/\//i.test(u)) out.push([1, 'Not https']);
    if (h.split('.').length > 4) out.push([1, 'Many dots – the real site is the part just before the ending']);
    Object.entries(BRANDS).forEach(([b, list]) => { if (h.replace(/-/g, '').includes(b.replace(/ /g, '')) && !realDomain(h, list)) out.push([3, `Uses “${b}” but is not ${list[0]}`]); });
    if (/(-|\.)(login|verify|secure|update|konto|account|support|pay|betaling)(-|\.)/i.test(h)) out.push([1, 'Words like login/verify/secure in the address']);
    return out;
  };

  S.check = text => {
    text = String(text || '').slice(0, 20000);
    const signs = [];
    RULES.forEach(([w, t, why, re]) => { const m = re.exec(text); if (m) signs.push({ w, t, why, hit: m[0].slice(0, 60) }); });
    const links = S.links(text).map(u => ({ u, host: host(u), flags: S.checkLink(u) }));
    links.forEach(l => l.flags.forEach(([w, t]) => signs.push({ w, t: '🔗 ' + t, why: l.host, hit: l.u.slice(0, 60) })));
    // phone numbers – rated with 📞 Phone check's rules when they are loaded
    const numbers = [];
    (text.match(/(\+|00)?\d[\d \-]{6,16}\d/g) || []).slice(0, 6).forEach(raw => {
      if (!window.PC) return; const p = PC.parse(raw.replace(/^00/, '+')); if (p.error) return;
      const a = PC.analyse(p); numbers.push({ raw: raw.trim(), a });
      if (a.risk === 'high') signs.push({ w: 2, t: '📞 Risky phone number', why: `${a.type} – ${a.country}`, hit: raw.trim() });
    });
    const amounts = /(\d[\d .,]*\s?(kr|nok|£|gbp|€|eur|\$|usd))|((kr|£|€|\$)\s?\d)/i.test(text);
    if (amounts && signs.some(s => s.w >= 2)) signs.push({ w: 1, t: 'Mentions money together with other warning signs', why: '', hit: '' });
    const score = signs.reduce((a, s) => a + s.w, 0);
    return { score, risk: score >= 6 ? 'high' : score >= 3 ? 'care' : 'ok', signs, links, numbers };
  };
})(window.SCAM);
