# Notes for Claude (and anyone working on Card Hub)

* Every new function is a **new card** in its own folder under `public/cards/<card-id>/` with its own scripts. Keep the old cards; refer to them by name.
* Always explain the code in comments and in `HOW-IT-WORKS.md`, so the owner can change it later.
* **When functionality is added or changed, update the flowchart:** it lives in the PRIVATE repo `Kavun221/card-hub-data` at `docs/FLOWCHART.md` (never put it back in this public repo). Raise the version and date, add a row to the version table, and add the new parts to the diagrams (steps at the bottom of that file).
* Card CSS uses the `--hub-*` colour variables from `public/assets/common.css`, so light/dark mode keeps working. Every card page loads `assets/theme.js` in `<head>` and calls `HUB.cardShell('<id>')`.
* New cards: add an entry in `public/assets/cards-registry.js`, add the files to `CORE` in `public/sw.js` and raise its `VERSION`, add one row to the README table (don't rewrite the README).
* Security: no passwords, tokens or personal data in the code. CSP on every page, `textContent` for untrusted text, no `eval`.
* Changes go through a pull request (branch → PR), never straight to `main`.
