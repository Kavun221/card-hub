/*
 * pc-rules.js – what a Norwegian or UK phone number IS, worked out from the official numbering
 * plans (Nkom for Norway, Ofcom for the UK). Runs on the device, no internet needed.
 *   PC.parse(text)  → { cc: '47'|'44'|other, nsn: national digits, e164, local } or { error }
 *   PC.analyse(p)   → { country, valid, type, risk: 'ok'|'care'|'high', notes: [..] }
 * It tells you what KIND of number it is (mobile, landline, freephone, premium …) and typical
 * scam signs. It can NOT tell who owns a number – numbers can also be faked (“spoofed”).
 */
window.PC = window.PC || {};
(function (PC) {
  'use strict';
  PC.parse = text => {
    let d = String(text || '').trim().replace(/[\s().\-/]/g, '');
    if (!d) return { error: 'Type a phone number' };
    if (d.startsWith('00')) d = '+' + d.slice(2);
    if (!/^\+?\d{3,16}$/.test(d)) return { error: 'Only digits, spaces and a leading + please' };
    let cc = '', nsn = '';
    if (d.startsWith('+')) {
      d = d.slice(1);
      if (d.startsWith('47')) { cc = '47'; nsn = d.slice(2); }
      else if (d.startsWith('44')) { cc = '44'; nsn = d.slice(2).replace(/^0/, ''); }
      else { const m = /^(1|7|\d{2,3})/.exec(d); cc = 'other'; nsn = d; return { cc, nsn, e164: '+' + d, local: '+' + d, prefix: m ? m[1] : '' }; }
    } else if (/^0\d{9,10}$/.test(d)) { cc = '44'; nsn = d.slice(1); }           // UK numbers are written with a leading 0
    else if (/^\d{8}$/.test(d) || /^\d{5}$/.test(d) || /^1\d{2,3}$/.test(d) || /^(58|59)\d{10}$/.test(d)) { cc = '47'; nsn = d; }
    else return { error: 'Add the country code (+47 or +44) – the number could not be placed' };
    const e164 = `+${cc}${nsn}`;
    const local = cc === '47' ? (nsn.length === 8 ? nsn.replace(/(\d{3})(\d{2})(\d{3})/, '$1 $2 $3') : nsn) : '0' + nsn.replace(/^(\d{4})(\d+)$/, '$1 $2');
    return { cc, nsn, e164, local };
  };

  const no = n => {
    const r = (type, risk, notes, valid = true) => ({ country: '🇳🇴 Norway', valid, type, risk, notes });
    if (/^1\d{2,3}$/.test(n)) return r('Short number (emergency / service, e.g. 112, 113, 1881)', 'ok', ['Short numbers belong to public services or directories.']);
    if (/^0\d{4}$/.test(n)) return r('5-digit service number (often a company switchboard)', 'ok', []);
    if (/^(58|59)\d{10}$/.test(n)) return r('Machine number (M2M – SIMs in cars, meters, alarms)', 'care', ['M2M numbers are used by devices, not people. A call from one is unusual.']);
    if (n.length !== 8) return r('Not a valid Norwegian number (needs 8 digits)', 'care', ['Check the number – Norwegian numbers have 8 digits.'], false);
    const a = n[0], two = n.slice(0, 2), three = n.slice(0, 3);
    if (a === '4' || a === '9') return r('Mobile', 'ok', ['Mobile numbers can belong to a person or a company. Scammers can fake (“spoof”) Norwegian mobile numbers – your operator often hides or warns about those calls.']);
    if ('2357'.includes(a) || a === '6') return r(`Landline (geographic${two === '22' || two === '23' || two === '21' ? ', Oslo area' : ''})`, 'ok', ['Landlines are mostly companies, offices and some homes.']);
    if (three === '800') return r('Freephone (grønt nummer – free to call)', 'ok', ['Free to call. Used by companies’ customer service.']);
    if (three === '810' || three === '815' || three === '819') return r('Service number (shared or fixed cost)', 'care', ['Calling can cost more than a normal call. Check the price before calling back.']);
    if (three === '820' || three === '829' || two === '82') return r('Premium rate (Teletorg – expensive to call)', 'high', ['Calling costs extra per minute or per call. Never call back an unknown premium number – a classic “one ring and hang up” (wangiri) trick.']);
    if (a === '8') return r('Special service number (8-series)', 'care', ['8-numbers are services, not people. Check the price before calling back.']);
    return r('Unknown number series', 'care', ['This series is not normally used – be careful.'], false);
  };

  const uk = n => {
    const r = (type, risk, notes, valid = true) => ({ country: '🇬🇧 United Kingdom', valid, type, risk, notes });
    if (/^(999|112|111|101|105|119)$/.test(n)) return r('Emergency / public service short number', 'ok', []);
    const len = n.length;
    if (/^7(624)/.test(n) && len === 10) return r('Mobile (Isle of Man)', 'ok', ['Mobile numbers can belong to a person or a company.']);
    if (/^76/.test(n)) return r('Pager / radiopaging number', 'care', ['Pagers are rarely used today – an incoming call from 076 is unusual.'], len === 10);
    if (/^70/.test(n)) return r('Personal number (070 – NOT a mobile)', 'high', ['070 numbers look like mobiles but forward anywhere (even abroad) and can be very expensive to call. Often used in scams – don’t call back an unknown 070.'], len === 10);
    if (/^7[1-57-9]/.test(n)) return r('Mobile', len === 10 ? 'ok' : 'care', ['Mobile numbers can belong to a person or a company. Caller ID can be faked (“spoofed”).'], len === 10);
    if (/^[12]/.test(n)) return r('Landline (geographic)', len >= 9 && len <= 10 ? 'ok' : 'care', ['Landlines are mostly companies, offices and homes. Banks never ask for your PIN or passwords on the phone.'], len >= 9 && len <= 10);
    if (/^3/.test(n)) return r('Non-geographic (03 – costs like a landline)', 'ok', ['Used by public bodies, charities and companies.'], len === 10);
    if (/^5[56]/.test(n)) return r('Corporate / VoIP number (055 / 056)', 'care', ['Internet-phone numbers are cheap to get – take care with unknown callers.'], len === 10);
    if (/^80/.test(n)) return r('Freephone (0800 / 0808)', 'ok', ['Free to call.'], len === 9 || len === 10);
    if (/^8[47]/.test(n)) return r('Service number (084 / 087 – charged)', 'care', ['Calling has a service charge. Check the price before calling back.'], len === 10);
    if (/^9/.test(n)) return r('Premium rate (09 – expensive)', 'high', ['Premium numbers can cost several pounds per minute. Never call back an unknown 09 number.'], len === 10);
    return r('Unknown number series', 'care', ['This series is not normally used – be careful.'], false);
  };

  // international networks often used in “one ring” scams (satellite, global numbers, some Baltic premium ranges)
  const RISKY = { 881: 'satellite phone network', 882: 'international network', 883: 'international network', 870: 'Inmarsat satellite' };
  PC.analyse = p => {
    if (p.cc === '47') return no(p.nsn);
    if (p.cc === '44') return uk(p.nsn);
    const k = Object.keys(RISKY).find(x => p.nsn.startsWith(x));
    return { country: '🌍 Outside Norway and the UK (+' + (p.prefix || '?') + ')', valid: true, type: k ? `International (${RISKY[k]})` : 'International number', risk: k ? 'high' : 'care',
      notes: [k ? 'These numbers are very expensive to call and a classic “one ring” (wangiri) trick. Don’t call back.' : 'A foreign number you don’t know: don’t call back if it only rang once – it can be an expensive premium number.', 'This card only knows the Norwegian and UK numbering plans in detail.'] };
  };
})(window.PC);
