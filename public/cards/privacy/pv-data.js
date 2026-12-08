/*
 * pv-data.js – the facts the privacy policy is built from. ONE list, used by 🔐 Privacy policy
 * and 🛡 Security check (its “Services that receive data” part), so they never disagree.
 * Update it when an extension starts talking to a new service (and bump UPDATED).
 *   name    – the service        what – what it gets and why        when – only if you use…
 *   where   – country / transfer basis        link – the service's own privacy page
 */
window.PRIVACY = {
  UPDATED: '2026-12-08',
  OWNER: 'Kavun221',
  CONTACT: 'https://github.com/Kavun221/card-hub/issues',
  PROCESSORS: [
    { name: 'GitHub (Microsoft)', what: 'Your synced data – stored in YOUR OWN private repository with your own token', when: '☁ GitHub Sync is turned on', where: 'USA – EU-US Data Privacy Framework', link: 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement' },
    { name: 'Cloudflare Workers', what: 'Reminder helper (push subscription, reminder times) and Couple helper (the shared Couple space, photos, game moves)', when: 'you set up reminders or join a Couple space', where: 'Global network – EU-US Data Privacy Framework', link: 'https://www.cloudflare.com/privacypolicy/' },
    { name: 'Cloudflare Pages – visitor statistics', what: 'One anonymous count per person per day: approximate place (country, region, city), app or browser, pages viewed. No IP address, no cookie – the daily random key is deleted the next day. Kept 400 days.', when: 'Cardex is hosted on Cloudflare Pages and your browser does not send Do Not Track / Global Privacy Control', where: 'Cloudflare (EU-US Data Privacy Framework)', link: 'https://www.cloudflare.com/privacypolicy/' },
    { name: 'TMDB / OMDb', what: 'Search words and your own API key, to look up films and series', when: 'you use 🎬 Movie & series picks', where: 'USA', link: 'https://www.themoviedb.org/privacy-policy' },
    { name: 'Veriphone', what: 'A phone number you choose to check online, with your own key', when: 'you press “Check online” in 📞 Phone check', where: 'EU / USA', link: 'https://veriphone.io/privacy' },
    { name: 'OSV.dev (Google) and npm', what: 'Names and versions of the code libraries Cardex uses – no personal data', when: 'you run 📦 Library updates', where: 'USA', link: 'https://policies.google.com/privacy' },
    { name: 'GitHub & Cloudflare status pages', what: 'Nothing about you – the page only asks whether the services are working', when: 'you open ⚙ Settings → Overview', where: 'USA', link: 'https://www.githubstatus.com/' },
    { name: 'Reminder helper – site watch', what: 'No personal data: every 15 minutes it opens the Cardex site and keeps the status, response time and CDN node for 40 days', when: 'your Reminder helper runs version 8.7 or newer', where: 'Cloudflare (your own Worker)', link: 'https://www.cloudflare.com/privacypolicy/' },
    { name: 'Microsoft Azure Speech', what: 'Text to be read aloud', when: 'you set up natural voices', where: 'EU region you choose', link: 'https://privacy.microsoft.com/privacystatement' }
  ]
};
