/*
 * ============================================================================
 *  timer-charts.js – the two Study Timer charts, drawn as SVG (no chart library).
 * ============================================================================
 *  TM.barChart(el, stats)    study time per day / week / month, one stacked bar per
 *                            period, a segment per category (2px gap between segments,
 *                            rounded top), y-axis in hours, hover = tooltip with the breakdown
 *  TM.catChart(el, stats)    total time per category as horizontal bars, with the time and
 *                            the share written beside each bar (so colour is never the only clue)
 *  Helpers
 *    svg(tag, attrs)         create an SVG element (everything is built with DOM calls –
 *                            no innerHTML – so category names can never inject code)
 *    tooltip                 one shared floating box that follows the pointer
 *  Colours come from TM.color(categoryId): fixed per category, never re-assigned.
 * ============================================================================
 */
window.TM = window.TM || {};
(function (TM) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs = {}, text) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    return e;
  };

  // shared tooltip
  let tip = null;
  const showTip = (evt, lines) => {
    if (!tip) { tip = HUB.el('div', 'tm-tip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip); }
    tip.textContent = '';
    lines.forEach(([text, color, bold], i) => {
      const r = HUB.el('div', i === 0 ? 'tip-head' : 'tip-row');
      if (color) { const dot = HUB.el('span', 'tip-dot'); dot.style.background = color; r.append(dot); }
      r.append(HUB.el(bold ? 'b' : 'span', '', text));
      tip.append(r);
    });
    tip.style.display = 'block';
    const x = Math.min(window.innerWidth - tip.offsetWidth - 8, evt.clientX + 14);
    const y = Math.max(8, evt.clientY - tip.offsetHeight - 10);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  const hideTip = () => { if (tip) tip.style.display = 'none'; };
  TM.hideTip = hideTip;

  const label = (b, unit) => {
    const d = new Date(b.start);
    if (unit === 'month') return d.toLocaleDateString([], { month: 'short' });
    if (unit === 'week') return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
    return d.toLocaleDateString([], { day: 'numeric', month: 'numeric' });
  };
  const longLabel = (b, unit) => {
    const d = new Date(b.start);
    if (unit === 'month') return d.toLocaleDateString([], { month: 'long', year: 'numeric' });
    if (unit === 'week') return 'Week of ' + d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
    return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  };

  TM.barChart = (host, st) => {
    host.textContent = '';
    const W = 760, H = 250, L = 44, R = 10, T = 14, B = 30;
    const bs = st.buckets;
    const maxH = Math.max(1, ...bs.map(b => b.total / 3600));
    // nice axis step in hours
    const step = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 12, 24, 48, 100, 200].find(s => maxH / s <= 5) || 500;
    const top = Math.ceil(maxH / step) * step;
    const y = h => T + (H - T - B) * (1 - h / top);
    const slot = (W - L - R) / bs.length;
    const bw = Math.max(3, Math.min(34, slot * 0.62));
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Study time per ' + st.unit, class: 'tm-svg' });
    for (let h = 0; h <= top + 1e-9; h += step) {
      s.append(svg('line', { x1: L, x2: W - R, y1: y(h), y2: y(h), class: h ? 'grid' : 'base' }));
      s.append(svg('text', { x: L - 8, y: y(h) + 4, 'text-anchor': 'end', class: 'axis' }, (h % 1 ? h.toFixed(2).replace(/0$/, '') : h) + 'h'));
    }
    const every = Math.ceil(bs.length / 12);
    const cats = TM.categories(true);
    bs.forEach((b, i) => {
      const cx = L + slot * i + slot / 2;
      if (i % every === 0) s.append(svg('text', { x: cx, y: H - 10, 'text-anchor': 'middle', class: 'axis' }, label(b, st.unit)));
      // stacked segments in category order (same order every bar)
      let acc = 0;
      const segs = cats.filter(c => b.byCat[c.id]).map(c => ({ c, h: b.byCat[c.id] / 3600 }));
      segs.forEach((sg, k) => {
        const y0 = y(acc), y1 = y(acc + sg.h);
        const gap = k ? 1 : 0;                                        // 2px surface gap between segments (1px each side)
        const height = Math.max(0.5, y0 - y1 - gap - (k < segs.length - 1 ? 1 : 0));
        const last = k === segs.length - 1;
        const rx = last ? Math.min(4, bw / 2, height) : 0;
        const p = svg('path', { d: roundedTop(cx - bw / 2, y1 + (last ? 0 : 1), bw, height, rx), fill: TM.color(sg.c.id), class: 'seg' });
        s.append(p);
        acc += sg.h;
      });
      // invisible hit area bigger than the bar
      const hit = svg('rect', { x: L + slot * i, y: T, width: slot, height: H - T - B, class: 'hit' });
      hit.addEventListener('pointermove', e => {
        const lines = [[`${longLabel(b, st.unit)} · ${TM.fmt(b.total)}`, null, true]];
        segs.slice().reverse().forEach(sg => lines.push([`${TM.cat(sg.c.id).name}: ${TM.fmt(b.byCat[sg.c.id])}`, TM.color(sg.c.id)]));
        if (!segs.length) lines.push(['No study logged']);
        showTip(e, lines);
        hit.classList.add('on');
      });
      hit.addEventListener('pointerleave', () => { hideTip(); hit.classList.remove('on'); });
      s.append(hit);
    });
    host.append(s);
  };

  // a bar with only the top corners rounded (the bottom stays square on the baseline)
  function roundedTop(x, y, w, h, r) {
    if (r <= 0) return `M${x},${y}h${w}v${h}h${-w}Z`;
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  TM.catChart = (host, st) => {
    host.textContent = '';
    if (!st.cats.length) { host.append(HUB.el('p', 'muted', 'No study logged in this period yet.')); return; }
    const max = st.cats[0].secs;
    st.cats.forEach(c => {
      const row = HUB.el('div', 'cbar');
      const name = HUB.el('div', 'cbar-name');
      const dot = HUB.el('span', 'tip-dot'); dot.style.background = TM.color(c.cat);
      name.append(dot, document.createTextNode(TM.cat(c.cat).name));
      const track = HUB.el('div', 'cbar-track');
      const fill = HUB.el('div', 'cbar-fill'); fill.style.width = Math.max(1.5, (c.secs / max) * 100) + '%'; fill.style.background = TM.color(c.cat);
      track.append(fill);
      const val = HUB.el('div', 'cbar-val', `${TM.fmt(c.secs)} · ${Math.round(c.share * 100)}%`);
      row.append(name, track, val);
      row.addEventListener('pointermove', e => showTip(e, [[TM.cat(c.cat).name, TM.color(c.cat), true], [`${TM.fmt(c.secs)} in ${c.count} session${c.count === 1 ? '' : 's'}`], [`average ${TM.fmt(c.avg)} · longest ${TM.fmt(c.longest)}`]]));
      row.addEventListener('pointerleave', hideTip);
      host.append(row);
    });
  };
})(window.TM);
