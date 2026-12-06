/*
 * dt-rules.js – Important dates: when is the next one? (also used by Reminders and Calendar)
 *   A date (synced: dates/list.json):
 *     { id, title, icon, rule: 'fixed'|'nth'|'once', month (1–12), day, nth (1–4, -1 = last), weekday (0 = Sunday),
 *       date (once, YYYY-MM-DD), year (birth/start year, optional), time ('HH:MM' or '' = all day), notes,
 *       reminders: [{ n, unit: 'days'|'weeks'|'hours', at: 'HH:MM' }] }
 *   DTR.on(d, year)        the date in that year ('YYYY-MM-DD') or null
 *   DTR.next(d, fromKey)   the next date on or after fromKey (default today)
 *   DTR.reminderTimes(d, occ) → [{ date, time, label }] – "7 days before at 13:00", "3 hours before"
 *   DTR.PRESETS            ready-made dates (Norwegian Mother's/Father's Day, 17 May, Christmas …)
 *   DTR.rrule(d)           the yearly rule for the phone calendar (.ics)
 */
window.DTR = window.DTR || {};
(function (DTR) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const key = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const today = () => { const t = new Date(); return key(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  DTR.on = (d, y) => {
    if (d.rule === 'once') return d.date && d.date.startsWith(String(y)) ? d.date : null;
    if (d.rule === 'nth') {
      const m = d.month - 1;
      if (d.nth === -1) { const last = new Date(y, m + 1, 0); const back = (last.getDay() - d.weekday + 7) % 7; return key(y, d.month, last.getDate() - back); }
      const first = new Date(y, m, 1), shift = (d.weekday - first.getDay() + 7) % 7, day = 1 + shift + (d.nth - 1) * 7;
      return day <= new Date(y, m + 1, 0).getDate() ? key(y, d.month, day) : null;
    }
    if (d.month === 2 && d.day === 29 && new Date(y, 1, 29).getMonth() !== 1) return key(y, 2, 28);   // leap-day birthdays on 28 Feb
    return key(y, d.month, d.day);
  };
  DTR.next = (d, from = today()) => {
    if (d.rule === 'once') return d.date >= from ? d.date : null;
    const y = Number(from.slice(0, 4));
    for (let k = 0; k < 3; k++) { const o = DTR.on(d, y + k); if (o && o >= from) return o; }
    return null;
  };
  DTR.daysTo = (occ, from = today()) => Math.round((new Date(occ + 'T12:00') - new Date(from + 'T12:00')) / 86400000);
  DTR.reminderTimes = (d, occ) => (d.reminders || []).map(r => {
    const n = Math.max(0, Math.min(400, Math.round(Number(r.n) || 0)));
    if (r.unit === 'hours') {
      const t = new Date(`${occ}T${d.time || '09:00'}`); t.setHours(t.getHours() - n);
      return { date: key(t.getFullYear(), t.getMonth() + 1, t.getDate()), time: `${pad(t.getHours())}:${pad(t.getMinutes())}`, label: n ? `${n} hour${n === 1 ? '' : 's'} before` : 'at the time', n, unit: 'hours' };
    }
    const days = n * (r.unit === 'weeks' ? 7 : 1), t = new Date(occ + 'T12:00'); t.setDate(t.getDate() - days);
    return { date: key(t.getFullYear(), t.getMonth() + 1, t.getDate()), time: /^\d{2}:\d{2}$/.test(r.at || '') ? r.at : '09:00', label: `${days ? (r.unit === 'weeks' ? `${n} week${n === 1 ? '' : 's'}` : `${n} day${n === 1 ? '' : 's'}`) + ' before' : 'on the day'} at ${r.at || '09:00'}`, n, unit: r.unit || 'days' };
  });
  /** minutes before the start of the event for the phone calendar's alarms */
  DTR.alarmMinutes = d => (d.reminders || []).map(r => {
    const n = Math.max(0, Number(r.n) || 0);
    if (r.unit === 'hours') return n * 60;
    const [h, m] = (r.at || '09:00').split(':').map(Number), startMin = d.time ? Number(d.time.slice(0, 2)) * 60 + Number(d.time.slice(3, 5)) : 0;
    return n * (r.unit === 'weeks' ? 7 : 1) * 1440 - (h * 60 + m) + startMin;
  });
  const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  DTR.rrule = d => d.rule === 'fixed' ? 'FREQ=YEARLY' : d.rule === 'nth' ? `FREQ=YEARLY;BYMONTH=${d.month};BYDAY=${d.nth}${DAYS[d.weekday]}` : '';
  const R = (n, unit, at) => ({ n, unit, at });
  DTR.PRESETS = [
    { title: 'Morsdag (Mother’s Day, Norway)', icon: '💐', rule: 'nth', month: 2, nth: 2, weekday: 0, reminders: [R(1, 'weeks', '13:00'), R(3, 'days', '13:00')] },
    { title: 'Farsdag (Father’s Day, Norway)', icon: '👔', rule: 'nth', month: 11, nth: 2, weekday: 0, reminders: [R(1, 'weeks', '13:00'), R(3, 'days', '13:00')] },
    { title: 'Mother’s Day (USA, India …)', icon: '💐', rule: 'nth', month: 5, nth: 2, weekday: 0, reminders: [R(1, 'weeks', '13:00')] },
    { title: 'Valentine’s Day', icon: '💝', rule: 'fixed', month: 2, day: 14, reminders: [R(5, 'days', '13:00')] },
    { title: '17. mai (Norway’s National Day)', icon: '🇳🇴', rule: 'fixed', month: 5, day: 17, reminders: [R(1, 'weeks', '18:00')] },
    { title: 'Christmas Eve', icon: '🎄', rule: 'fixed', month: 12, day: 24, reminders: [R(3, 'weeks', '13:00'), R(1, 'weeks', '13:00')] },
    { title: 'New Year’s Eve', icon: '🎆', rule: 'fixed', month: 12, day: 31, reminders: [R(1, 'weeks', '13:00')] },
    { title: 'Pongal (Thai Pongal)', icon: '🍚', rule: 'fixed', month: 1, day: 14, reminders: [R(1, 'weeks', '13:00')] }
  ];
})(window.DTR);
