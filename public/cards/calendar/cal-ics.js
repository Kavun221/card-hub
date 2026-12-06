/*
 * ============================================================================
 *  cal-ics.js – make .ics files (the standard calendar file, RFC 5545)
 * ============================================================================
 *  An .ics file is plain text that every calendar app understands: iPhone Calendar,
 *  Outlook, Google Calendar. Opening one shows "Add to calendar".
 *
 *  CAL.ics(items) → the file text. One item:
 *    { uid, title, date: 'YYYY-MM-DD', time: 'HH:MM' | '', mins (length, default 60),
 *      note, repeat: '' | 'weekly' | 'monthly' | 'yearly', alarm: minutes before | null,
 *      alarms: [minutes before the start, …] (several reminders), rrule: 'FREQ=YEARLY;BYMONTH=2;BYDAY=2SU' (Important dates) }
 *  All-day items use DATE values; timed items use "floating" local time (no time zone),
 *  so 18:00 stays 18:00 on your phone.
 *  CAL.download(name, text)  saves the file (iPhone Safari offers "Add to Calendar").
 *
 *  Rules followed: lines end with CRLF, text is escaped (\ ; , and new lines),
 *  long lines are folded at 75 bytes, each event has a stable UID (so importing the
 *  same file twice updates instead of duplicating, in apps that support it).
 * ============================================================================
 */
window.CAL = window.CAL || {};
(function (CAL) {
  'use strict';
  const esc = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const pad = n => String(n).padStart(2, '0');
  const stamp = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
  const local = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const dateOnly = s => s.replace(/-/g, '');

  /** fold a line to max 75 bytes (UTF-8), continuation lines start with a space */
  function fold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = []; let cur = '', size = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; }
      cur += ch; size += n;
    }
    out.push(cur);
    return out.join('\r\n ');
  }

  CAL.ics = items => {
    const now = stamp(new Date());
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Card Hub//Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Card Hub'];
    items.forEach(it => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(it.date || '')) return;
      L.push('BEGIN:VEVENT', 'UID:' + esc(it.uid || (Math.random().toString(36).slice(2) + '@card-hub')), 'DTSTAMP:' + now, 'SUMMARY:' + esc(it.title));
      if (it.time && /^\d{2}:\d{2}$/.test(it.time)) {
        const start = new Date(`${it.date}T${it.time}`), end = new Date(start.getTime() + (it.mins || 60) * 60000);
        L.push('DTSTART:' + local(start), 'DTEND:' + local(end));
      } else {
        const next = new Date(it.date + 'T12:00'); next.setDate(next.getDate() + 1);
        L.push('DTSTART;VALUE=DATE:' + dateOnly(it.date), 'DTEND;VALUE=DATE:' + `${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`);
      }
      if (it.note) L.push('DESCRIPTION:' + esc(it.note));
      if (it.rrule && /^FREQ=YEARLY(;BYMONTH=\d{1,2})?(;BYDAY=-?\d[A-Z]{2})?$/.test(it.rrule)) L.push('RRULE:' + it.rrule);
      else if (it.repeat && /^(weekly|monthly|yearly)$/.test(it.repeat)) L.push('RRULE:FREQ=' + it.repeat.toUpperCase());
      (Array.isArray(it.alarms) ? it.alarms : []).filter(m => Number.isFinite(m)).slice(0, 8).forEach(m => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(it.title), `TRIGGER:${m >= 0 ? '-' : ''}PT${Math.abs(Math.round(m))}M`, 'END:VALARM'));
      if (Number.isFinite(it.alarm) && it.alarm !== null) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(it.title), `TRIGGER:-PT${Math.max(0, Math.round(it.alarm))}M`, 'END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  };

  CAL.download = (name, text) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
})(window.CAL);
