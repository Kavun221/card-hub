/*
 * ============================================================================
 *  fi-import.js – getting data INTO the Fitness card from Garmin / your phone
 * ============================================================================
 *  Why not a direct Garmin sync? Garmin only gives its API to approved business partners,
 *  and a web page can't log in to Garmin Connect for you. So there are two ways:
 *
 *  1. CSV import (any device)
 *     • Activities: Garmin Connect (web) → Activities → All activities → "Export CSV".
 *       Columns used: "Activity Type", "Date", "Title", "Time" (duration), "Steps" if present.
 *       The type is mapped to a category (Strength Training → Strength, Running → Cardio …).
 *       Each activity gets an id from its date + duration, so importing twice adds nothing twice.
 *     • Steps / water: any CSV with a date column and a "Steps" (or "Water"/"Hydration") column –
 *       e.g. Garmin Connect → Reports → Steps → export, or a Health app export.
 *     FI.parseCSV(text) · FI.importCSV(text) → { workouts, days, skipped }
 *
 *  2. iPhone Shortcut (automatic, once a day) – Garmin Connect writes steps to Apple Health;
 *     a Shortcut reads them and opens:
 *       …/cards/fitness/?add=steps&value=8423&date=2026-12-06
 *       …/cards/fitness/?add=water&value=500           (ml, added to today)
 *     FI.fromLink() reads these parameters once, saves them and removes them from the address.
 *     Only these two values are accepted, with sane limits – a link can't change anything else.
 * ============================================================================
 */
window.FI = window.FI || {};
(function (FI) {
  'use strict';
  const MAP = [[/strength|weight|gym|crossfit|hiit/i, 'strength'], [/run|treadmill|cardio|elliptical|stair|rowing|row/i, 'cardio'], [/cycl|bike|spin/i, 'cycling'],
    [/swim/i, 'swim'], [/walk|hik/i, 'walk'], [/yoga|pilates|stretch|mobility|breath/i, 'mobility'], [/football|soccer|tennis|padel|basket|golf|ski/i, 'sports']];
  FI.catFor = type => (MAP.find(([rx]) => rx.test(type || '')) || [null, 'other'])[1];

  /** a small CSV reader: commas or semicolons, "quoted, fields", "" inside quotes */
  FI.parseCSV = text => {
    const t = String(text || '').replace(/^﻿/, ''), first = t.split('\n')[0] || '';
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map(h => h.trim());
    return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(head.map((h, k) => [h, (r[k] || '').trim()])));
  };
  const col = (row, ...names) => { const k = Object.keys(row).find(h => names.some(n => h.toLowerCase() === n.toLowerCase())) || Object.keys(row).find(h => names.some(n => h.toLowerCase().includes(n.toLowerCase()))); return k ? row[k] : ''; };
  const num = s => Number(String(s || '').replace(/[\s ]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')) || 0;
  const dayOf = s => { const m = String(s).match(/(\d{4})-(\d{2})-(\d{2})/) || String(s).match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/); if (!m) { const d = new Date(s); return isNaN(d) ? '' : HUB.data.dayKey(d.getTime()); } return m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; };
  const mins = s => { const p = String(s || '').split(':').map(Number); if (p.some(isNaN) || !s) return 0; return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p.length === 2 ? p[0] + p[1] / 60 : p[0]; };

  FI.importCSV = text => {
    const rows = FI.parseCSV(text); let workouts = 0, days = 0, skipped = 0;
    rows.forEach(r => {
      const type = col(r, 'Activity Type', 'Type'), date = dayOf(col(r, 'Date', 'Start', 'Day'));
      if (!date) { skipped++; return; }
      if (type) {
        const m = Math.round(mins(col(r, 'Time', 'Duration', 'Moving Time')));
        if (!m) { skipped++; return; }
        const time = (col(r, 'Date', 'Start').match(/\d{2}:\d{2}/) || [''])[0];
        const id = ('g-' + date + '-' + time + '-' + m).replace(/[^a-z0-9-]/gi, '');
        if (FI.store.get(id)) { skipped++; return; }
        FI.store.put({ id, kind: 'workout', date, time, cat: FI.catFor(type), mins: m, gym: FI.catFor(type) === 'strength', notes: (col(r, 'Title') || type).slice(0, 120), src: 'garmin' });
        workouts++;
        return;
      }
      const steps = num(col(r, 'Steps', 'Actual', 'Skritt')), water = num(col(r, 'Water', 'Hydration', 'Vann'));
      if (!steps && !water) { skipped++; return; }
      FI.setImported(date, Object.assign(steps ? { steps: Math.min(200000, Math.round(steps)) } : {}, water ? { water: Math.min(20000, Math.round(water)) } : {}));
      days++;
    });
    return { workouts, days, skipped };
  };

  FI.fromLink = () => {
    const p = new URLSearchParams(location.search), what = p.get('add');
    if (!what) return null;
    history.replaceState(null, '', location.pathname);
    const v = Math.round(Number(p.get('value')));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(p.get('date') || '') ? p.get('date') : HUB.data.dayKey();
    if (what === 'steps' && v >= 0 && v <= 200000) { FI.setImported(date, { steps: v }); return `👟 ${v.toLocaleString()} steps saved for ${date}`; }
    if (what === 'water' && v > 0 && v <= 5000) { FI.addWater(date, v); return `💧 +${v} ml water`; }
    return 'This link could not be used';
  };
})(window.FI);
