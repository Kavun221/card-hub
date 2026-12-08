/*
 * st-data.js – the recommended commands of ⚙ Settings & site monitor (copy them into a terminal –
 * a web page can never run commands). Your own commands are added in the card and synced
 * (settings/commands.json). {SITE} and {REPO} are filled in with this site's address and repository.
 */
window.ST_COMMANDS = [
  ['Logs', 'Live logs of a Cloudflare helper (Ctrl+C to stop)', 'npx wrangler tail <worker-name>', 'Run in the helper folder (tools/couple-helper …). Shows every request and error as it happens.'],
  ['Logs', 'Last deploys of a helper', 'npx wrangler deployments list', 'Who deployed what, and when – roll back with  npx wrangler rollback'],
  ['Deploys', 'The latest site deploys (GitHub Actions)', 'gh run list --repo {REPO} --limit 10', 'Needs the GitHub CLI (gh auth login once).'],
  ['Deploys', 'Why did a deploy fail?', 'gh run view --repo {REPO} --log-failed', 'Shows only the failing step’s log.'],
  ['Traffic', 'Repository traffic (14 days)', 'gh api repos/{REPO}/traffic/views', 'Visits to the GitHub repository page – GitHub gives no numbers for the website itself.'],
  ['Health', 'Headers and which CDN node answers', 'curl -sI {SITE} | grep -iE "^(HTTP|x-served-by|x-cache|age|strict|content-security)"', 'Windows PowerShell:  (Invoke-WebRequest {SITE} -Method Head).Headers'],
  ['Health', 'Response time from your computer', 'curl -o /dev/null -s -w "%{http_code} %{time_total}s\\n" {SITE}', 'Run it a few times – the first is often slower (cold cache).'],
  ['Performance', 'Full Lighthouse report (speed, accessibility, PWA)', 'npx lighthouse {SITE} --view', 'Or Chrome → F12 → Lighthouse → Analyze page load.'],
  ['Security', 'Known vulnerabilities in the helpers’ packages', 'npm audit --prefix tools/couple-helper', 'The site itself has no npm packages – use 📦 Library updates for its libraries.'],
  ['Security', 'Secrets accidentally committed?', 'git log -p | grep -nE "github_pat_|ghp_|AKIA|BEGIN .*PRIVATE KEY"', 'Nothing should be found. If something is: revoke the key at once, then clean the history.']
];
