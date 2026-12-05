/*
 * theme.js – light / dark mode for the card pages.
 * ----------------------------------------------------------------------------
 *  Loaded in the <head> of every card page (before the page is drawn, so there is
 *  no dark "flash" when you use light mode).
 *    - reads your choice from localStorage "hub:theme" ("dark" or "light"; dark is default)
 *    - sets <html data-theme="…">. common.css has one colour set per theme
 *      (the --hub-* variables); every card's CSS uses those variables.
 *    - HUB.cardShell (common.js) adds the ☀/🌙 button that calls HUB_THEME.set().
 *  The choice is per device and is shared by all cards. Another open tab switches too.
 *  Light mode uses the colours of the welcome page / card selection (main.css --day-*).
 * ----------------------------------------------------------------------------
 */
(function () {
  'use strict';
  const KEY = 'hub:theme';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };
  const apply = t => {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f4f0ff' : '#080a18');   // phone status bar colour
    document.dispatchEvent(new CustomEvent('hub:theme', { detail: t }));
  };
  window.HUB_THEME = {
    get: read,
    set: t => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* storage blocked */ } apply(t); },
    toggle: () => window.HUB_THEME.set(read() === 'light' ? 'dark' : 'light')
  };
  apply(read());
  window.addEventListener('storage', e => { if (e.key === KEY) apply(read()); });
})();
