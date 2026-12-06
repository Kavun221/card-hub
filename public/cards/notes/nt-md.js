/*
 * nt-md.js – turns note text into formatted HTML, SAFELY.
 *   Everything you type is first made harmless (HUB.esc turns < > & " into text), then a
 *   few simple markers are turned into formatting. So a note can never run code.
 *   Supported:  # Heading  ## Sub  ### Small · **bold** · *italic* · `code` · ```code block```
 *               - list · 1. list · - [ ] todo / - [x] done (tick it in the preview) · > quote · ---
 *               [text](https://…) and plain https://… links (only http/https, open in a new tab)
 *   NT.md(text) → HTML string.  Checkboxes get data-line = the line number in the text, so
 *   ticking one in the preview can change that line (nt-app.js).
 */
window.NT = window.NT || {};
(function (NT) {
  'use strict';
  const inline = s => s
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  NT.md = text => {
    const lines = HUB.esc(String(text || '')).split('\n');
    const out = []; let list = null, code = false, buf = [];
    const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
    lines.forEach((ln, i) => {
      if (/^```/.test(ln)) { if (code) { out.push('<pre><code>' + buf.join('\n') + '</code></pre>'); buf = []; code = false; } else { close(); code = true; } return; }
      if (code) { buf.push(ln); return; }
      let m;
      if ((m = ln.match(/^(#{1,3})\s+(.*)/))) { close(); out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`); return; }
      if (/^(-{3,}|\*{3,})\s*$/.test(ln)) { close(); out.push('<hr>'); return; }
      if ((m = ln.match(/^&gt;\s?(.*)/))) { close(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); return; }
      if ((m = ln.match(/^\s*[-*]\s+\[( |x|X)\]\s*(.*)/))) {
        if (list !== 'ul') { close(); out.push('<ul class="todo">'); list = 'ul'; }
        out.push(`<li class="${m[1] === ' ' ? '' : 'done'}"><input type="checkbox" data-line="${i}"${m[1] === ' ' ? '' : ' checked'}> <span>${inline(m[2])}</span></li>`); return;
      }
      if ((m = ln.match(/^\s*[-*]\s+(.*)/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); return; }
      if ((m = ln.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); return; }
      close();
      out.push(ln.trim() ? `<p>${inline(ln)}</p>` : '');
    });
    if (code) out.push('<pre><code>' + buf.join('\n') + '</code></pre>');
    close();
    return out.join('\n');
  };
})(window.NT);
