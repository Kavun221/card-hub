/*
 * wk-photo.js – Weekly report "photo mode": your week as a picture, like a game's end-of-match screen.
 *   WKPHOTO.button(parent, week, start) adds "📸 Save as picture". The picture is drawn on a <canvas>
 *   (1080×1350, good for phones and social media) and downloaded – or shared with the phone's
 *   share sheet when the browser supports sharing files. Nothing is uploaded by Card Hub.
 */
window.WKPHOTO = {
  button(parent, w, start) {
    const b = HUB.el('button', 'btn', '📸 Save as picture'); b.type = 'button';
    b.onclick = () => WKPHOTO.make(w, start);
    parent.append(b);
  },
  make(w, start) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 1350);
    gr.addColorStop(0, '#141a3d'); gr.addColorStop(1, '#3b2a8a'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
    const end = new Date(start.getTime() + 6 * 86400000);
    g.fillStyle = '#ffd166'; g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('WEEK COMPLETE', 540, 110);
    g.fillStyle = '#fff'; g.font = '900 64px system-ui, sans-serif';
    g.fillText(`${start.toLocaleDateString([], { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString([], { day: 'numeric', month: 'short' })}`, 540, 190);
    // the big number
    g.font = '900 170px system-ui, sans-serif'; g.fillText((w.study / 3600).toFixed(1) + ' h', 540, 400);
    g.font = '600 38px system-ui, sans-serif'; g.fillStyle = '#c9cdf2'; g.fillText('studied this week', 540, 455);
    // bars per day
    const max = Math.max(1, ...w.days), days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    w.days.forEach((s, i) => {
      const h = s / max * 220, x = 170 + i * 110;
      g.fillStyle = '#7c7ff7'; g.beginPath(); (g.roundRect ? g.roundRect(x, 760 - h, 64, h || 2, 10) : g.rect(x, 760 - h, 64, h || 2)); g.fill();
      g.fillStyle = '#c9cdf2'; g.font = '600 30px system-ui, sans-serif'; g.fillText(days[i], x + 32, 805);
    });
    const tiles = [['🍅', w.focus, 'focus'], ['🧠', w.quizzes, 'quiz runs'], ['🗂️', w.cards, 'flashcards'], ['📖', Math.round(w.pages), 'pages'], ['🧩', w.puzzles, 'puzzles'], ['✅', w.tasks, 'tasks']];
    tiles.forEach(([ic, v, k], i) => {
      const x = 90 + (i % 3) * 310, y = 880 + Math.floor(i / 3) * 200;
      g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); (g.roundRect ? g.roundRect(x, y, 280, 170, 22) : g.rect(x, y, 280, 170)); g.fill();
      g.fillStyle = '#fff'; g.font = '800 56px system-ui, sans-serif'; g.fillText(`${ic} ${v}`, x + 140, y + 85);
      g.fillStyle = '#c9cdf2'; g.font = '600 30px system-ui, sans-serif'; g.fillText(k, x + 140, y + 135);
    });
    g.fillStyle = '#8b90c7'; g.font = '600 26px system-ui, sans-serif'; g.fillText('Card Hub', 540, 1310);
    c.toBlob(async blob => {
      const file = new File([blob], 'card-hub-week.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My week' }); return; } catch { /* cancelled – download instead */ } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'card-hub-week.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      HUB.toast('Picture saved');
    });
  }
};
