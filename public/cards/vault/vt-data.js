/*
 * vt-data.js – every access key Cardex can keep on a device, and how to handle it.
 *   store   – the localStorage name          raw – plain string (not JSON)
 *   secrets – takes the stored value, returns [label, secret] pairs to show MASKED
 *   remove  – what “Remove from this device” does (default: delete the whole entry)
 *   revoke  – the page where the key is cancelled / replaced at the service
 * Used by 🔐 Key vault and 🛡 Security check. Add a line when an extension starts storing a key.
 */
window.VAULT_KEYS = [
  { store: 'hub:syncToken', raw: true, name: 'GitHub Sync token', icon: '☁', ext: 'sync', rotateDays: 90,
    secrets: v => [['token', v]], revoke: 'https://github.com/settings/personal-access-tokens',
    tip: 'Fine-grained token with access to ONLY the data repo (Contents: read & write). Give it an expiry date; make a new one before it runs out.' },
  { store: 'hub:rmHelper', name: 'Reminder helper key', icon: '🔔', ext: 'reminders', rotateDays: 180,
    secrets: v => [['key', v && v.key]], revoke: 'https://dash.cloudflare.com/?to=/:account/workers-and-pages',
    tip: 'Change it in Cloudflare (Worker → Settings → Variables and Secrets), then paste the new one in Reminders.' },
  { store: 'hub:rmDevice', name: 'Reminders device id', icon: '📱', ext: 'reminders', auto: true,
    secrets: v => [['id', v && v.id]], tip: 'Made automatically on this device. Removing it turns reminders off here (a new id is made next time).' },
  { store: 'hub:couple', name: 'Couple space key', icon: '💞', ext: 'couple', rotateDays: 365,
    secrets: v => [[v && v.role === 'guest' ? 'partner token' : 'owner key', v && v.key]], revoke: 'https://dash.cloudflare.com/?to=/:account/workers-and-pages',
    tip: 'Owner: change OWNER_KEY in Cloudflare and type it again here. Partner: the owner can remove your devices, or use 🚪 Leave.' },
  { store: 'hub:ghTrafficToken', name: 'GitHub traffic token (read-only)', icon: '📈', ext: 'settings', rotateDays: 90,
    secrets: v => [['token', v]], revoke: 'https://github.com/settings/personal-access-tokens',
    tip: 'Only for ⚙ Settings → Traffic: access to the public app repo with Administration = Read-only. Give it an expiry date.' },
  { store: 'hub:statsKey', name: 'Visitor statistics key', icon: '🌍', ext: 'settings', rotateDays: 365,
    secrets: v => [['key', v]], revoke: 'https://dash.cloudflare.com/?to=/:account/pages',
    tip: 'Reads the visitor numbers in ⚙️ Settings. Change it in Cloudflare Pages → Settings → Variables (STATS_KEY).' },
  { store: 'hub:pcKey', name: 'Veriphone key', icon: '📞', ext: 'phonecheck', rotateDays: 365,
    secrets: v => [['key', v]], revoke: 'https://veriphone.io/', tip: 'Free key from veriphone.io – only used when you press “Check online”.' },
  { store: 'hub:mvKeys', name: 'Movie keys (TMDB / OMDb)', icon: '🎬', ext: 'movies', rotateDays: 365,
    secrets: v => [['TMDB', v && v.tmdb], ['OMDb', v && v.omdb]], revoke: 'https://www.themoviedb.org/settings/api',
    tip: 'If “☁ Keep my keys in my data repo” is ticked in Movies, they are also in your private repo.' },
  { store: 'hub:libHelper', name: 'Library download-helper key', icon: '📚', ext: 'library', rotateDays: 180,
    secrets: v => [['key', v && v.key]], revoke: 'https://dash.cloudflare.com/?to=/:account/workers-and-pages',
    remove: v => Object.assign({}, v, { key: '', updated: Date.now() }),
    tip: 'Library → Sources → Download helper: “Create a new key”, paste it in Cloudflare as HELPER_KEY. Sync of the key is optional (off by default).' }
];
