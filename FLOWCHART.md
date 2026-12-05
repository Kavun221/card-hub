# Card Hub – flowchart of all functionality

**Version 1.0 · 2026-12-05** · 7 cards + 2 free slots

This file shows every part of Card Hub and how the parts work together. GitHub draws the
diagrams automatically. **Update it with a new version every time functionality is added
or changed** (see "How to update" at the bottom).

| Version | Date | What changed |
|---|---|---|
| 1.0 | 2026-12-05 | First version: Quiz Trainer, Tech Table, About Me, Converter, Study Timer, GitHub Sync, Library; light/dark mode on all cards |

---

## 1. The whole system

How you reach Card Hub, what every page is made of, and which card does what.

```mermaid
flowchart TB
  subgraph DEV["Your devices"]
    PC["💻 PC browser"]
    PHONE["📱 iPhone app<br/>(Add to Home Screen)"]
  end

  subgraph HOST["Where the site runs"]
    LOCAL["🖥️ Local server – server/server.js<br/>http://127.0.0.1:8080 (start-windows.bat)<br/>all cards incl. private Converter"]
    PAGES["🌐 GitHub Pages<br/>kavun221.github.io/card-hub<br/>public cards only (no Converter)"]
  end

  PC --> LOCAL
  PC --> PAGES
  PHONE --> PAGES

  LOCAL --> WELCOME
  PAGES --> WELCOME
  WELCOME["👋 Welcome screen<br/>'Welcome Mr. Buell' · click / Enter"] --> SELECT
  SELECT["🎮 Card selection (carousel)<br/>◀ ▶ arrows, swipe, keys, details panel<br/>visitor counter"]

  subgraph CARDS["Cards (public/cards/…)"]
    QT["🧠 Quiz Trainer"]
    TT["📊 Tech Table"]
    AM["👤 About Me"]
    CV["🔁 Converter 🔒"]
    TM["⏱️ Study Timer"]
    SY["☁️ GitHub Sync"]
    LB["📚 Library"]
    SOON["🔒 Coming soon ×2"]
  end
  SELECT -->|"open a card"| CARDS

  subgraph SHARED["Shared by every card page (public/assets)"]
    REG["cards-registry.js<br/>list of all cards"]
    COMMON["common.js (HUB)<br/>top bar ◀ All cards, toast, storage helpers"]
    THEME["theme.js<br/>☀️ light / 🌙 dark mode"]
    SYNCJS["sync.js (HUB.sync)<br/>GitHub contents API"]
    SW["sw.js + manifest<br/>offline app mode"]
  end

  CARDS -->|"every card uses"| SHARED
  REG -->|"fills"| SELECT
  SY -->|"connects the device"| SYNCJS
  QT & TM & LB --> SYNCJS
  SYNCJS <-->|"private repo"| GHREPO["🔐 GitHub card-hub-data"]
  SW -.->|"works offline"| PHONE
  CV -->|"password login"| AUTH["server/auth.js<br/>password hash in data/auth.json<br/>(this PC only, never in git)"]
  LOCAL --- AUTH
```

---

## 2. What each card does

```mermaid
flowchart LR
  subgraph QTB["🧠 Quiz Trainer"]
    direction TB
    QT1["Import quiz JSON<br/>(from Quiz Collector)"] --> QT2["Pick question range<br/>e.g. 1–60, shuffle questions/answers"]
    QT2 --> QT3["Answer like the quiz site<br/>green = right · yellow = missed · red = wrong"]
    QT3 --> QT4["Score + history<br/>full vs part attempts, progress chart"]
    QT4 --> QT5["Backup / restore file"]
  end

  subgraph TMB["⏱️ Study Timer"]
    direction TB
    TM1["Pick category → ▶ Start / ■ Stop"] --> TM2["Session saved<br/>(keeps counting if the app is closed)"]
    TM2 --> TM3["Charts per day/week/month<br/>time per category, summary table"]
    TM3 --> TM4["Add/edit sessions by hand<br/>export CSV"]
  end

  subgraph LBB["📚 Library"]
    direction TB
    LB1["Import EPUB / PDF / CBZ / TXT<br/>or Get books from a source"] --> LB2["Shelves: Continue reading,<br/>Books, Comics, Finished, search"]
    LB2 --> LB3["Reader: pages, themes, text size<br/>PDF zoom, webtoon scroll, manga RTL"]
    LB3 --> LB4["Progress + finished saved<br/>optional copy of small books in sync"]
  end

  subgraph CVB["🔁 Converter 🔒 (PC only)"]
    direction TB
    CV1["Log in with your password"] --> CV2["Choose a tool:<br/>images, PDF, Word, text/Markdown,<br/>Excel/CSV/JSON, units, colours"]
    CV2 --> CV3["Converted in the browser<br/>nothing is uploaded"]
  end

  subgraph OTHER["Info cards"]
    direction TB
    TT1["📊 Tech Table: all cards in a spreadsheet<br/>sort, search, ⓘ info, export CSV"]
    AM1["👤 About Me: profile from about-content.js"]
    SY1["☁️ GitHub Sync: token + private repo<br/>status of every synced card"]
  end
```

---

## 3. Where data is saved and how it syncs

Everything is saved **on the device first** (works offline). With GitHub Sync set up, the
cards copy their data to your **private** repository `card-hub-data`, and the other device
picks it up. Per item the newest change wins; deletions are kept as "tombstones" so they sync too.

```mermaid
flowchart LR
  EXT["🧩 Quiz Collector<br/>Chrome extension"] -->|"quiz JSON file"| QT

  subgraph DEVICE["On each device (browser / iPhone app)"]
    QT["🧠 Quiz Trainer"] --- QTDB[("IndexedDB 'quiz-trainer'<br/>quizzes, attempts, settings")]
    TM["⏱️ Study Timer"] --- TMLS[("localStorage hub:timerData")]
    LB["📚 Library"] --- LBDB[("IndexedDB 'card-hub-library'<br/>books, files, covers")]
    LOCALONLY[("This device only:<br/>sync token · theme · reader look<br/>source logins")]
  end

  QT & TM & LB --> SYNCJS["sync.js<br/>HUB.sync.update / mergeById"]
  SYNCJS <-->|"HTTPS + fine-grained token<br/>(Contents read/write on card-hub-data only)"| GH

  subgraph GH["🔐 GitHub: private repo card-hub-data"]
    F1["quiz-trainer/index.json<br/>quiz-trainer/quiz-*.json<br/>quiz-trainer/results-*.json"]
    F2["timer/timer.json"]
    F3["library/progress.json<br/>library/covers/*.jpg<br/>library/books/* (≤ 25 MB, optional)"]
  end

  GH <-->|"same files"| OTHERDEV["📱 / 💻 your other device"]

  LB -->|"Get books"| SRC["Sources (extensions)<br/>Project Gutenberg · Internet Archive<br/>any OPDS catalog"]
  SRC -.->|"site blocks direct download"| PROXY["PC server /api/fetch<br/>(only from 127.0.0.1)"]

  SELECT["Card selection"] -->|"POST /api/visits"| VISITS[("data/visits.json on the PC<br/>or this browser on GitHub Pages")]
```

---

## 4. Security in one picture

```mermaid
flowchart TB
  CODE["Code in GitHub (public)"] -->|"never contains"| NOSECRET["passwords · tokens · personal data"]
  PASS["Converter password"] --> HASH["scrypt hash in data/auth.json<br/>(.gitignore – stays on the PC)"]
  TOKEN["GitHub token"] --> LS["localStorage on each device<br/>only works on card-hub-data"]
  PUBLIC["Public repo as sync target"] -->|"refused"| X["✖"]
  PAGE["Every page"] --> CSP["Content-Security-Policy<br/>scripts only from this site, no eval"]
  BOOK["Book / quiz content"] --> SAFE["shown as text or in a sandbox<br/>(book scripts never run)"]
  FETCH["/api/fetch"] --> LIMIT["GET only · this PC only · size/time limits"]
```

---

## How to update this file

When a card or a function is added or changed:

1. Raise the version at the top (new card or big feature → `2.0`, `3.0` …; smaller change → `1.1`, `1.2` …) and the date.
2. Add a row to the version table saying what changed.
3. Add the card or function to the diagrams:
   - new card → a box under **Card selection** in diagram 1 and its own group in diagram 2;
   - new saved data or synced file → diagram 3;
   - new security rule → diagram 4.
4. Check the page on GitHub – the diagrams are drawn from the ```` ```mermaid ```` blocks.
   Mermaid help: <https://mermaid.js.org/syntax/flowchart.html>
