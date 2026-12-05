# How it works – every file and function

Read this when you want to change or extend something. Each code file also starts with a
comment block that says the same in short.

## The big picture

```
browser opens public/index.html
   │  loads: site-config.js → cards-registry.js → common.js → visitor-counter.js → main.js
   ▼
welcome screen ── click/Enter ──► visit counted (once per session) ──► card-select screen
                                                                          │ click a card
                                                                          ▼
                                                         public/cards/<id>/index.html
                                                         (loads the shared files + its own scripts)
```

* **No build step, no frameworks.** Plain HTML, CSS and JavaScript. Edit a file, reload the page.
* **Classic `<script>` tags** (not modules), so the site also works when opened by double-click.
* **Shared code** lives in `public/assets/`. **Card code** lives in `public/cards/<id>/`.
* **Global objects** keep things organised:
  * `window.SITE_CONFIG` – settings (site-config.js)
  * `window.HUB_CARDS` – the card list (cards-registry.js)
  * `window.HUB` – shared helpers (common.js, visitor-counter.js)
  * `window.QT` – everything of Quiz Trainer (qt-*.js)
  * A new card can use its own object (for example `window.FLASH`) or a private `(function () { … })()` block.
* **Each page says where it is** with `<html data-root="../../">`, so shared code can build links back to `/public`.

---

## Setup: iPhone app and GitHub Sync

**Install on the iPhone**
1. Open **https://kavun221.github.io/card-hub/** in **Safari**.
2. Tap **Share** (square with arrow) → **Add to Home Screen** → **Add**.
3. Open **Card Hub** from the home screen: full screen, own icon, works offline.
The home-screen app has its **own storage** (separate from Safari), so connect GitHub Sync inside the app.

**Connect GitHub Sync (once per device)**
1. github.com → **+ → New repository** → `card-hub-data` → **Private** → tick *Add a README file* → Create.
2. Your picture → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**:
   *Only select repositories* → `card-hub-data`; *Repository permissions* → **Contents: Read and write**; expiry e.g. 1 year.
3. Open the **GitHub Sync** card → user name, `card-hub-data`, token → **Connect & test**.
   Do the same in the iPhone app (keep the token in your password manager to paste it).
Quiz Trainer and Study Timer then sync by themselves. Files in `card-hub-data`:
`quiz-trainer/index.json`, `quiz-trainer/quiz-<id>.json`, `quiz-trainer/results-<id>.json`, `timer/timer.json`.

**Extend:** add a card's files to `CORE` in `public/sw.js` to make it work offline; use
`HUB.sync.update(path, merge, local)` to make it sync (see `TM.syncNow` in `timer-data.js`).

## server/server.js
A web server built only from Node's own modules.

| Part | What it does |
|---|---|
| `PORT`, `HOST` | Read from environment variables (default `8080`, `127.0.0.1` = this PC only). |
| `MIME` | File types the server will send. Others → 404. |
| `SECURITY_HEADERS` | Sent with every answer: Content-Security-Policy, nosniff, no framing, no referrer. |
| `send()` | Writes a response with the security headers. |
| `readVisits()` / `writeVisits()` | Read/save `data/visits.json`. Writing goes to a temp file first, then rename (no half-written file). |
| `tooMany(ip)` | Flood protection: max 20 counted visits per IP per minute. |
| `handleVisits()` | `GET /api/visits` → `{count}`. `POST /api/visits` (must have header `X-Requested-With: card-hub`) → count + 1. |
| `handleFetch()` | `GET /api/fetch?url=…` for the Library: fetches a book/catalog from a site that doesn't allow web pages to download from it. Only http(s), only with the header `X-Requested-With: card-hub`, only from this PC (127.0.0.1), max 5 redirects / 300 MB / 90 s, no cookies. |
| `LIBRARY_CSP` | The Library pages get a slightly wider CSP: they may connect to and show images from https sites (book search + covers). Scripts are still only from this site. |
| `serveFile()` | Serves files from `public/` only. Refuses hidden files (`.git`, `.env`) and `../` path tricks. A folder serves its `index.html`. Private folders (see auth.js) redirect to the login unless you are logged in – checked on the real file path in lower case, so `/CARDS/Converter/` can't sneak past on Windows. |

## server/auth.js and server/set-password.js (password for private cards)
| Part | What it does |
|---|---|
| `set-password.js` | Asks for the password twice (hidden), makes a random 16-byte **salt**, hashes with **scrypt** and saves `{salt, hash, params}` in `data/auth.json` (file readable only by you). `--remove` deletes it. |
| `PROTECTED_PREFIXES` | Which URL folders need the password (`/cards/converter/`). |
| `hashPassword(pw, salt)` | scrypt (N=32768, r=8, p=1, 64 bytes) – deliberately slow, so guessing is slow. |
| `isProtected(path)` / `isLoggedIn(req)` | Is this a private page? Does the request carry a valid session cookie? |
| `handleAuth()` | `GET /auth/login` login page · `POST /auth/login` checks the password (constant-time compare) and sets the cookie · `POST /auth/logout` · `GET /auth/status`. |
| Session | A random 256-bit token (64 hex characters) in your cookie. The server's memory keeps only its SHA-256 fingerprint (safe because the token is fully random), valid 8 h. Cookie is `HttpOnly`, `SameSite=Strict`, and `Secure` on https. Restarting the server logs everyone out. |
| Brute-force guard | 5 wrong tries per IP → locked 15 minutes. |
| HTTPS rule | `isLocal()` / `isHttps()`: the login page and form only work on the PC itself or over HTTPS; anywhere else they show “Login needs HTTPS”. |
| Other protections | Logins from other websites are refused (Sec-Fetch-Site / Origin check); the “go back to” address after login must be one of our own pages (no open redirect). |

## public/index.html + assets/main.js + assets/main.css (main page)
Light “daylight” theme (colours = the `--day-*` variables at the top of `main.css`).
The card select works like a game character select: an ordered **roster** (the cards from
`cards-registry.js`) and a **current index**; next/previous move the index and **wrap around** at both ends.

| Function | What it does |
|---|---|
| `init()` | Puts your name and the site name on the page, builds the carousel, shows the welcome screen – or skips it if you already entered in this session / came back with `#cards`. Remembers which card was in the middle (`sessionStorage hub:lastCard`). |
| `enterHub()` | Click/tap/Enter on the welcome screen: fade-out, remember “entered”, count the visit, show the cards. |
| `showSelect()` | Shows the card select and the counter. |
| `buildCards()` | One `<button class="game-card">` per roster entry (picture, name, tagline, READY/SOON/PRIVATE badge, accent colour) + one dot each. Clicking the middle card plays it; clicking a side card brings it to the middle. |
| `offsetOf(i)` | Shortest signed distance from card *i* to the current one with wrap-around (with 9 cards, card 9 is at −1 when card 1 is in the middle). |
| `layout()` | Places every card from its offset: 0 = big in the middle, ±1 = smaller and turned towards the middle, ±2 = further back and faded, further = hidden. Done with CSS `transform` (the animation comes from the CSS `transition`). Change the numbers here to change the look of the carousel. |
| `goTo(i)` / `next()` / `prev()` | Change the current card (wrapping), then `layout()` and `showDetail()`. |
| `showDetail()` | The panel under the carousel: name, tagline, “1 / 9”, stat chips (Type, Level, Status), description, Play button. |
| `openCard(card)` | The “spawn” step: opens the card’s page – or shakes it and says “will come soon” / “private”. |
| `onKeys(e)` | ← → move, Home/End first/last, Enter plays (Enter/Space on the welcome screen enters). |
| `enableSwipe(area)` | A horizontal swipe of 40 px or more moves one card (phones, trackpads); a swipe is never also a click. |
| `sky(canvas)` | Soft pastel bubbles drifting up behind the welcome text (paused when “reduce motion” is on). |

## assets/visitor-counter.js
| Function | What it does |
|---|---|
| `HUB.counter.read()` | Gets the number without counting (server first, else this browser's number). |
| `HUB.counter.registerVisit()` | Counts one visit unless this browser session was already counted (sessionStorage flag) – so **reloading never adds visits**. |
| `HUB.counter.render({count, mode})` | Draws the digits; in local mode adds "(this browser only…)". |

## assets/common.js (`HUB`)
| Helper | Use |
|---|---|
| `HUB.$(sel)` | `document.querySelector` |
| `HUB.el(tag, class, text)` | Create an element; text goes in with `textContent` (safe). |
| `HUB.esc(text)` | Escape text before putting it in `innerHTML`. |
| `HUB.shuffle(list)` | Shuffled copy. |
| `HUB.pct(a, b)`, `HUB.clamp(n, lo, hi)`, `HUB.fmtDate(t)` | Small maths/format helpers. |
| `HUB.safeUrl(url)` | Only lets `http(s):`/`mailto:` links through. |
| `HUB.store.get/set` | localStorage that never throws. |
| `HUB.toast(msg)` | Message at the bottom of the screen. |
| `HUB.root()`, `HUB.card(id)`, `HUB.cardUrl(card)` | Paths and registry look-ups. |
| `HUB.cardShell(id)` | Top bar "◀ All cards" + tab title. Call it first on every card page. |

---

## Card: Quiz Trainer (`public/cards/quiz-trainer/`)

Scripts load in this order (see its `index.html`); `qt-app.js` is last and starts everything.

| File | Functions |
|---|---|
| `qt-storage.js` | `QT.db.get/set/del` (IndexedDB, falls back to localStorage) · `QT.getIndex()` list of quizzes · `QT.getQuiz(id)` · `QT.getAttempts(id)` (+ `QT.upgradeAttempt` adds `full`/`count` to old results) · `QT.addAttempt(id, a)` · `QT.getSettings(id, total)` / `QT.saveSettings(id, s)` – range and options remembered **per quiz**. |
| `qt-charts.js` | `QT.lineChart(series, opts)` SVG line chart · `QT.trendOf(attempts)` "Improving / Getting worse / Steady" from **full** attempts. |
| `qt-import.js` | `QT.normalizeQuiz()` checks and cleans a quiz file · `QT.importFiles()` · `QT.backupAll()` · `QT.restoreBackup()` (merges, no duplicates) · `QT.setupDrop()` drag-and-drop. |
| `qt-library.js` | `QT.renderHome()` quizzes + overall progress · `QT.renderQuiz(id)` start panel (range, shuffle, pass mark) and results (tiles, chart with **Full quiz / All attempts** switch, history table) · `buildRangePicker()` From/To boxes + presets · `QT.rangeText()` / `QT.rangeTag()`. |
| `qt-play.js` | `QT.startSession(quiz, set, onlyIds)` · `QT.renderQuestion()` · `needCount()` · `isRight()` · `pick()` · `go()` · keyboard handler · `finish()` saves the attempt · `QT.renderResults()`. |
| `qt-sync.js` | `QT.syncNow()` / `QT.syncSoon()`: quiz list (`quiz-trainer/index.json` with deleted quizzes), each quiz (`quiz-<id>.json`, newest copy wins) and its results + reset time + settings (`results-<id>.json`, merged so no result is lost). Never redraws in the middle of a quiz. Storage helpers it relies on: `QT.touchResults`, `QT.resetAttempts`, `QT.deleteQuiz` (qt-storage.js). |
| `qt-app.js` | `QT.route()` picks the screen from the URL (`#quiz/<id>`) · `QT.ordered(quiz)` · `QT.scored(q)` · `QT.paras()` · `QT.fmtDur()` · `QT.setTop()` · `boot()`. |

**The question range**
* Questions are first sorted by their number (`QT.ordered`). "From 1 to 60" means the 1st to the 60th question in that order.
* Rules: at least 1 question, at most the quiz's total, and *from* ≤ *to* (the boxes correct themselves).
* *Random question order* off → always asked in order, lowest number first. On → the chosen range is shuffled.
* *Random answer order* shuffles A/B/C… (scoring still uses the real answer).
* **Full attempt** = range is 1 → total. Only full attempts are drawn in the progress charts and used for "last/best full score" and the trend.
* **Part attempt** = any smaller range. Saved in the history table ("Q1–60 (60)"), counted in "questions done" and right/wrong totals, and visible with **All attempts** on the chart.
* **Wrong-only practice** (button after an attempt) is saved as "practice".

Saved attempt fields: `at, right, wrong, skipped, unscored, pct, secs, from, to, count, total, full, subset, shuffleQ, shuffleA, instant, wrongIds`.

## Card: Tech Table (`public/cards/tech-table/`)
| Part | What it does |
|---|---|
| `COLUMNS` | The columns. Add a line to add a column (`key`, `label`, optional `value()` / `cell()`). |
| `rows()` | Records after search and sort. |
| `render()` | Draws column letters (A, B, C…), row numbers, header row and records. |
| `sortBy(key)` | Click a header: sort; click again: reverse. |
| `selectCell(td)` | Shows the cell address and value in the formula bar. |
| `showInfo(card)` | The ⓘ dialog: description, how to use, files, "Open card". |
| `exportCsv()` | Downloads `tech-table.csv` (cells are quoted; text starting with `= + - @` is neutralised so Excel can't run it as a formula). |

## App mode: `public/manifest.webmanifest` + `public/sw.js`
* The **manifest** gives the name, icons (`assets/icons/`), colours and “open full screen”. Every page links it
  and has the iPhone tags (`apple-touch-icon`, `apple-mobile-web-app-capable`, …).
* **`sw.js`** (service worker) is registered by `common.js` on https and on this PC.
  Pages: network first, cache when offline. Scripts/styles/icons: from cache, refreshed in the background.
  **Never cached:** `/cards/converter/`, `/auth/`, `/api/`, and other domains (the GitHub API).
  `CORE` = files stored at install. Bump `VERSION` to throw away old caches.
* `HUB.isApp()` tells whether the page runs as the installed app (adds the `app-mode` class).

## `assets/sync.js` – GitHub Sync (HUB.sync)
| Function | What it does |
|---|---|
| `settings()` / `save()` / `forget()` | User name + repository (localStorage `hub:sync`) and the token (localStorage `hub:syncToken`) **for this device only**. |
| `test(s)` | Checks the token format, reads the repository, **refuses public repositories**, then writes `card-hub-sync.json` to prove write access. |
| `read(path)` | GitHub contents API → `{ data, sha }`; files over 1 MB are fetched raw. 404 → `{ data: null }`. |
| `write(path, data, sha)` | Saves JSON (UTF-8 → base64). If the file changed meanwhile GitHub answers 409 → `{ conflict: true }`. |
| `update(path, merge, local)` | read → `merge(remote, local)` → write; on a conflict it reads and merges again (up to 4 times). Skips the write when nothing changed. |
| `mergeById(a, b)` | Union of `{ id, updated, deleted? }` lists; newest `updated` wins; deleted items stay as tombstones so deletes sync. |
| `status()` / `onStatus()` / `badge()` | Last result per card and the ☁ pill in the card headers (click = sync now). |

## Card: GitHub Sync (`public/cards/sync/`)
`sync-card.js`: `drawStatus()` (connected? last sync per card), `connect()` (runs `HUB.sync.test`, then saves), `forget()`.

## Card: Study Timer (`public/cards/timer/`)
| File | What it holds |
|---|---|
| `timer-data.js` | The data object `{ categories, sessions, running }` (localStorage `hub:timerData`, GitHub `timer/timer.json`). `TM.start/stop` (the running timer stores its **start time**, so it keeps counting when the app is closed and can be stopped on another device) · `TM.addCategory/renameCategory/deleteCategory` (each category keeps a fixed colour slot) · `TM.saveSession/deleteSession` (tombstones) · `TM.merge` (newest wins per item; a running timer already saved as a session elsewhere is stopped) · `TM.syncNow/syncSoon` · `TM.stats(range)` (totals, per category, buckets per day/week/month, daily average, longest, best day, streak – calendar-safe on daylight-saving days) · `TM.fmt/clock`. |
| `timer-charts.js` | `TM.barChart` (stacked bars per period, 2px gaps, rounded tops, hover tooltip) and `TM.catChart` (time per category with value + share written out). Colour-blind-safe palette in fixed order; built with DOM calls, no innerHTML. |
| `timer.js` | The screen: `drawTimer`, `drawCategories`, `drawSummary` (tiles + charts + the summary dataset table), `drawSessions`, `editSession` (add/edit by hand), `exportCsv` (sessions + summary, `;`-separated for Norwegian Excel). Syncs on open, when the app comes back to the screen, when online again and after changes; never redraws an input you are typing in. |

## Card: Library (`public/cards/library/`)
Your own book, comic and manga library. Each file has one job:

| File | What it holds |
|---|---|
| `lib-store.js` | Where things are saved **on this device**: IndexedDB database `card-hub-library` with three stores – `books` (details + progress), `files` (the book files), `covers` (small JPEGs). `LIB.allBooks/getBook/putBook`, `getFile/putFile/delFile`, `getCover/putCover`, `removeBook`. `LIB.fingerprint(bytes)` = the first 24 hex characters of the file's SHA-256 → the book's **id**, so the same file gets the same id on every device (that is how progress finds its book). `LIB.space()` (used/available), `LIB.keepStorage()` (asks the browser to never clear it), `LIB.fmtSize`. |
| `lib-formats.js` | Opens the formats. `LIB.detect` (EPUB/PDF/CBZ/TXT from the first bytes; CBR/RAR is refused with a tip to convert to CBZ) · `LIB.openEpub` (container.xml → OPF → spine, table of contents, title/author/year/language, cover) · `LIB.openComic` (images in the zip, natural sort: 2 before 10) · `LIB.openPdf` (pdf.js, scripts off) · `LIB.readInfo` (details + cover thumbnail) · `LIB.importFile(file, hints)` → saves file, cover and book record. Zips that unpack to more than 1.5 GB are refused. |
| `lib-reader.js` | `LIB.reader.open(book, file, { onProgress, onClose, onChangeBookSettings })`. Three engines: **TextEngine** (EPUB/TXT – a chapter in a sandboxed frame, laid out in CSS columns so one column = one page; position saved as chapter + fraction, so it lands on the same spot on a phone and a PC even though page numbers differ), **PdfEngine** (one page on a canvas, zoom ×1–×3), **ComicEngine** (Pages or Webtoon scroll, right-to-left for manga, pictures loaded only when near, old ones freed to save phone memory). Tap left/right or swipe to turn, tap the middle to hide the bars, arrow keys/space on a PC, slider to jump. **Aa** = theme (light/sepia/dark), text size, font, line spacing, margins (saved per device in `hub:libReader`). |
| `lib-sources.js` | **Get books** and **source extensions**. A source = `{ id, name, type, url, enabled }`; types: `gutendex` (Project Gutenberg search), `archive` (Internet Archive), `opds` (any OPDS catalog: Standard Ebooks, Calibre-Web, Kavita, Komga, COPS…). `LIB.search(source, text, page)`, `LIB.download(result)`, `LIB.fetchFrom(url)` (direct, or through the PC server's `/api/fetch` when the site doesn't allow it). Logins for a source: `LIB.setSourceLogin` – kept only on this device (`hub:libSourceLogins`), sent only over https. |
| `lib-sync.js` | `LIB.syncNow/syncSoon` – see "Where your books are saved" below. `LIB.fetchFromSync(book)` downloads a kept copy from your repository; `LIB.forgetEverywhere(book)` removes a book from all devices. |
| `lib-app.js` | The screen: tabs (My library / Get books / Sources), `drawShelf` (Continue reading row, filters, search, sort, cover grid), `coverEl` (real cover or a generated one with the title), `showBook` (details sheet), `editBook`, `readBook` (opens the reader and saves progress → sync), `importFiles`, `drawGet`, `drawSources`, `testSource`, `drawSpace`. |
| `vendor/` | JSZip and pdf.js (same pinned copies as the Converter, licences in `vendor/licenses/`). |

**Add a new source type** (a new "extension"): write a function `mytype(src, query, page)` in `lib-sources.js` that returns `{ items: [{ title, author, cover, download: [{ url, type: 'epub' }] }], next }`, add it to `LIB.search`, and add a default entry to `LIB.DEFAULT_SOURCES`. Most sites already offer OPDS – then you only paste the address under Sources, no code.

### Where your books are saved
| What | Where | Synced? |
|---|---|---|
| Book files (EPUB, PDF, CBZ, TXT) | **On each device**, inside the browser/app (IndexedDB). Works fully offline. On iPhone add Card Hub to the Home Screen and tap "Keep it permanently", so iOS doesn't clear it. | Only if you tick **Keep a copy in my sync repository** (books up to 25 MB) → `library/books/<id>.<format>` in your private `card-hub-data` repo. The other device then shows "☁ Download from my sync". |
| Progress: chapter/page, % read, finished, last read, manga direction, webtoon mode, title/author edits | On each device + `library/progress.json` in `card-hub-data` | ✅ Yes – newest change wins, so you continue on the phone where you stopped on the PC. |
| Covers | On each device + `library/covers/<id>.jpg` (~20 KB each) | ✅ Yes |
| Your source list | On each device + inside `library/progress.json` | ✅ Yes (without passwords) |
| Download helper address + key | On each device + inside `library/progress.json` (private repo) | ✅ Yes – type it once |
| Source logins, reader look (text size, theme), which books are downloaded where | This device only | ❌ No |

Big comics (over 25 MB): copy the file to the phone (Files app, iCloud Drive, OneDrive) and import it there – it gets the same id from its fingerprint, so your progress is picked up automatically. GitHub warns above 50 MB and refuses files over 100 MB, and a private repository should stay under ~1 GB – that is why the limit is 25 MB.

**On GitHub Pages / the iPhone app** there is no PC server, and sources such as Project Gutenberg and Internet Archive don't let web pages download from them. The fix is the **download helper** (`tools/download-helper/`): a small free Cloudflare Worker you set up once ([setup guide](tools/download-helper/README.md)). `LIB.fetchFrom` tries 1) the site directly, 2) the PC server when the page runs on 127.0.0.1, 3) the helper. The helper needs your secret key (header `X-Helper-Key`), only accepts pages from your Card Hub site, follows max 5 redirects and passes on only the file and its type – never cookies. The Library's Sources tab has the **Download helper** box: address, key, **Create a new key** (32 random bytes from `crypto.getRandomValues`), **Test**, **Save**.

### tools/download-helper/worker.js
| Part | What it does |
|---|---|
| `fetch(request, env)` | Answers the browser's preflight (OPTIONS), checks the website (`ALLOWED_ORIGINS`) and the key (`HELPER_KEY` secret), `?ping=1` for the Test button, then fetches `?url=` and returns the file with the CORS header. |
| `sameText(a, b)` | Compares the key in constant time, so it can't be guessed by timing the answers. |
| `hostAllowed(host, list)` | Optional `ALLOWED_HOSTS` list of book sites (sub-domains included). Empty = any site. |
| Settings in Cloudflare | `HELPER_KEY` (secret, required), `ALLOWED_ORIGINS` (default your GitHub Pages site + PC server), `ALLOWED_HOSTS` (optional). |

## Card: Converter (`public/cards/converter/`) – private
Everything runs in the browser. Files are read with the File API and never uploaded; the page's
security policy (`connect-src 'self'`) also blocks sending anything to another server.

| File | What it holds |
|---|---|
| `cv-core.js` | The frame. `CV.addTool({...})` registers a tool. Helpers: `CV.dropZone()` file picker with drag & drop and ▲▼ ordering · `CV.checkFiles()` type/size limits (200 MB per file, 600 MB total) · `CV.readZip()` opens .docx/.xlsx and refuses “zip bombs” (> 400 MB unpacked) · `CV.xml()` safe XML parsing · `CV.download()` · `CV.zip()` many files → one .zip · `CV.results()` result list with “Download all” · `CV.loadImage()` / `CV.imageTo()` picture → canvas → new format · `CV.loadPdfJs()` loads pdf.js only when needed · `CV.openPdf()` with scripts in PDFs switched off · `CV.closePdf()`. Screen: `buildNav()` tool list + search, `openTool(id)` (the URL `#tool-id` keeps your place). |
| `cv-layout.js` | `CV.blocksToPdf(blocks)` writes PDF pages with pdf-lib: headings, paragraphs with bold/italic/underline/colour/size, bullet & number lists, tables (header row, wrapping), pictures, code, page breaks, page numbers. `pdfText()` swaps characters the standard PDF fonts can't show (æøå work; → becomes ->, emoji become ?). |
| `cv-images.js` | **Image converter** (WEBP/PNG/JPG/GIF/BMP/AVIF/SVG/ICO → JPG/PNG/WEBP, quality, max size, background colour) · **Images → PDF** (page = picture, A4 or Letter, orientation, margin). |
| `cv-pdf.js` | **Merge** · **Split / extract** (`CV.parseRanges("1-3, 5, 8-")`) · **Rotate** · **PDF → images** (96/150/300 dpi) · **PDF → text** · **Text/Markdown → PDF** · **Markdown → HTML**. `mdBlocks()` turns Markdown into layout blocks; raw HTML in Markdown is shown as text, never run. |
| `cv-word.js` | `CV.readDocx(file)` reads `word/document.xml`, styles, numbering, links and pictures into blocks (`paragraph()`, `runsOf()`, `table()`); `CV.blocksToHtml()` self-contained HTML (text escaped, pictures embedded, strict CSP inside the file); `CV.blocksToText()`. Tool: **Word → PDF / HTML / Text**. |
| `cv-data.js` | `CV.parseCsv()` (quotes, line breaks in cells, auto separator) · `CV.toCsv()` (optional protection against Excel formula injection) · `CV.readXlsx()` (shared strings, booleans, dates) · `CV.writeXlsx()` (valid .xlsx built with JSZip). Tools: **Excel → CSV**, **CSV → Excel**, **CSV ⇄ JSON**. |
| `cv-units.js` | **Unit converter** (`UNITS` table: add `[name, factor]` to add a unit) and **Colour converter** (HEX/RGB/HSL). |
| `cv-app.js` | Checks the libraries loaded, then `CV.start()`. |
| `vendor/` | jszip 3.10.1, pdf-lib 1.17.1, marked 18.0.10, pdf.js 6.2.108 – copied from npm, with licences and SHA-256 checksums in `vendor/VERSIONS.md`. The classic scripts have `integrity="sha384-…"` in `index.html`: a changed file is refused by the browser. |

**Add a converter tool:** pick the right `cv-*.js` (or make a new one and add it to `index.html`
before `cv-app.js`) and call `CV.addTool({ id, group, icon, name, desc, render(panel) { … } })`.
In `render`, use `CV.dropZone`, `CV.options`, `CV.button`, `CV.status` and `CV.results` – copy
the pattern of an existing tool.

**Limits** – Word → PDF uses standard fonts (a clean copy of the content, not pixel-perfect);
old `.doc`, `.pptx`, HEIC photos and scanned-PDF text recognition (OCR) are not supported.

## Card: About Me (`public/cards/about-me/`)
* `about-content.js` – **your texts** (`name, title, intro, sections, timeline, links`). Edit this.
* `about-me.js` – `initials()` for the avatar, `render()` builds the page. Links are filtered through `HUB.safeUrl` and open with `rel="noopener noreferrer"`.

## Light / dark mode (`assets/theme.js` + `assets/common.css`)
* `theme.js` is loaded in the `<head>` of every card page, so the right colours are there before the page is drawn. It reads `hub:theme` from localStorage (`dark` is the default), sets `<html data-theme="dark|light">` and updates the phone's status-bar colour. `HUB_THEME.get()`, `.set('light')`, `.toggle()`; other open tabs switch too.
* `HUB.cardShell()` puts the **☀️ Light / 🌙 Dark** button in the top bar of every card. The choice is per device and shared by all cards.
* `common.css` has **two sets of the same colour variables**: dark (`:root`, the card look) and light (`:root[data-theme="light"]`, the colours of the welcome page and card selection – main.css `--day-*`). Variables: `--hub-page` (page background), `--hub-panel` (boxes), `--hub-field` / `--hub-field2` (inputs, inner boxes), `--hub-raise` (hover), `--hub-line`, `--hub-ink`, `--hub-muted`, `--hub-accent`, `--hub-gold`, `--hub-link`, `--hub-good`, `--hub-bad`, `--hub-bar`, `--hub-shadow`, `--hub-backdrop`.
* **Rule for card CSS:** use these variables, not fixed colours. Fixed colours are only fine for a card's accent and for white text on a coloured button. Quiz Trainer and Tech Table map their own colour names (`--ink`, `--card`, `--tt-green` …) to the variables and add darker right/wrong colours for dark mode.
* The main page (welcome + card selection) always uses its light daylight look. The Library reader has its own reading themes (light/sepia/dark) under **Aa**.

## Flowchart (private)
The diagrams of how everything fits together are kept in your **private** repository: `card-hub-data/docs/FLOWCHART.md` (only you can see it). It has a version number and a change table – update it whenever functionality is added (steps at the bottom of that file).

## Template (`public/cards/_template/`)
A minimal working card (`index.html`, `card.js`, `card.css`) with the security rules in its comments. It already loads `theme.js` – use the `--hub-*` colour variables in `card.css` so light/dark mode works. Copy it for every new card – see README "Add a new card".
