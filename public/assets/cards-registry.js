/*
 * ============================================================================
 *  cards-registry.js – THE list of cards. One entry = one card.
 * ============================================================================
 *  The card-select screen (main page) and the Tech Table both read this list,
 *  so a new card only has to be added here once.
 *
 *  Fields of a card
 *    id          short unique name, also the folder name in /public/cards/<id>/
 *    name        title shown on the card
 *    icon        an emoji (or short text) shown as the card's picture
 *    tagline     one short line under the name
 *    description longer text shown in the Tech Table's info box
 *    howTo       list of short tips shown in the info box
 *    status      'ready' (opens) or 'soon' (locked, shows "coming soon")
 *    path        page that opens, relative to /public (only for 'ready')
 *    category    used for grouping/sorting in the Tech Table
 *    version     your own version number for the card
 *    added       date the card was added (YYYY-MM-DD)
 *    accent      the card's colour
 *    files       the card's files (shown in the info box, helps you find the code)
 *    private     true = needs your password (server/auth.js). On GitHub Pages and other
 *                static hosts a private card is shown locked ("only on my PC").
 *
 *  ADD A NEW CARD: copy a block, give it a new id, create /public/cards/<id>/
 *  with an index.html (copy cards/_template). Steps: private docs (card-hub-data/docs/README.md), "Add a new card".
 * ============================================================================
 */
window.HUB_CARDS = [
  {
    id: 'quiz-trainer',
    name: 'Quiz Trainer',
    icon: '🧠',
    tagline: 'Practice the quizzes you collected',
    description: 'Import quiz files exported from Quiz Collector and practise them like on the quiz site. Choose which questions (for example 1–60), shuffle questions and answers, and follow your progress over time.',
    howTo: [
      'Export a quiz from Quiz Collector with “⬇ Export quiz (JSON)”.',
      'Open Quiz Trainer and drop the file on “Add a quiz”.',
      'Pick a question range, choose shuffle options and press Start.',
      'Full-quiz attempts are drawn in the progress chart; part attempts are kept in the history.'
    ],
    status: 'ready',
    path: 'cards/quiz-trainer/index.html',
    category: 'Study',
    version: '2.0',
    added: '2026-11-13',
    accent: '#6d6ff5',
    files: ['cards/quiz-trainer/index.html', 'qt-storage.js', 'qt-charts.js', 'qt-import.js', 'qt-library.js', 'qt-play.js', 'qt-app.js', 'quiz-trainer.css']
  },
  {
    id: 'tech-table',
    name: 'Tech Table',
    icon: '📊',
    tagline: 'Every card in one table',
    description: 'A spreadsheet-style overview of all cards: open any card from its link, sort by any column, search, and press ⓘ to read what a card does.',
    howTo: [
      'Click a column header to sort, click again to reverse.',
      'Type in the search box to filter rows.',
      'Click a cell to see its full content in the formula bar.',
      '“Export CSV” downloads the table for Excel.'
    ],
    status: 'ready',
    path: 'cards/tech-table/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-11-13',
    accent: '#22a06b',
    files: ['cards/tech-table/index.html', 'tech-table.js', 'tech-table.css']
  },
  {
    id: 'about-me',
    name: 'About Me',
    icon: '👤',
    tagline: 'Who is behind the hub',
    description: 'A profile page. The text comes from cards/about-me/about-content.js – edit that file to add sections, skills and links.',
    howTo: [
      'Open public/cards/about-me/about-content.js in a text editor.',
      'Change the texts, add sections or links, save and reload the page.'
    ],
    status: 'ready',
    path: 'cards/about-me/index.html',
    category: 'Info',
    version: '1.0',
    added: '2026-11-13',
    accent: '#e0832e',
    files: ['cards/about-me/index.html', 'about-content.js', 'about-me.js', 'about-me.css']
  },
  {
    id: 'converter',
    name: 'Converter',
    icon: '🔁',
    tagline: 'Word → PDF, WEBP → JPG and more',
    description: 'Convert files in the browser – nothing is uploaded: images (WEBP/PNG/JPG/GIF/BMP/AVIF/SVG → JPG/PNG/WEBP, images → PDF), PDF (merge, split, rotate, to images, to text), Word (.docx → PDF/HTML/text), text/Markdown → PDF/HTML, Excel/CSV/JSON, plus unit and colour converters. Works on the web page and in the app – no password. Your files stay in this tab only: nothing is saved, synced or uploaded, and everything is forgotten when you reload.',
    howTo: [
      'Pick a tool on the left (or search, e.g. “webp”).',
      'Drop or choose your files and press Convert.',
      'Download the result – reload the page and every file is forgotten.'
    ],
    status: 'ready',
    path: 'cards/converter/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-11-13',
    accent: '#0e9aa7',
    files: ['cards/converter/index.html', 'cv-core.js', 'cv-layout.js', 'cv-images.js', 'cv-pdf.js', 'cv-word.js', 'cv-data.js', 'cv-units.js', 'cv-app.js', 'converter.css', 'vendor/ (libraries + licences)', 'server/auth.js', 'server/set-password.js']
  },
  {
    id: 'timer',
    name: 'Study Timer',
    icon: '⏱️',
    tagline: 'Time your study, see your progress',
    description: 'Press Start when you study and Stop when you are done – every session is saved with its category. See charts per day/week/month, time per category and a summary dataset. Your own categories, edit or add sessions by hand, export CSV. Keeps counting if you close the app, and syncs between PC and iPhone with GitHub Sync.',
    howTo: [
      'Pick a category (add your own under Categories), press ▶ Start.',
      'Press ■ Stop when you finish – the session is saved.',
      'Choose a period (Today, 7 days, 30 days, 12 months, All) to see charts and the summary table.',
      'Forgot to start? “+ Add by hand”. Set up the GitHub Sync card to see the same data on your phone.'
    ],
    status: 'ready',
    path: 'cards/timer/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-05',
    accent: '#00a888',
    files: ['cards/timer/index.html', 'timer-data.js', 'timer-charts.js', 'timer.js', 'timer.css', 'assets/sync.js']
  },
  {
    id: 'sync',
    name: 'GitHub Sync',
    icon: '☁️',
    tagline: 'Same data on PC and iPhone',
    description: 'Connects this device to your PRIVATE GitHub repository (card-hub-data) with a token that can only touch that repository. Quiz Trainer, Study Timer, Library, Checklists, Mind Games, Focus, Flashcards, Exam Planner, Notes, Habits and Link vault then keep their data in sync between your PC and your iPhone app – also on mobile data. Public repositories are refused.',
    howTo: [
      'Create a private repository card-hub-data on GitHub.',
      'Create a fine-grained token: only that repository, Contents: Read and write.',
      'Paste user name, repository and token in this card on every device (also in the iPhone app) and press Connect & test.'
    ],
    status: 'ready',
    path: 'cards/sync/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-05',
    accent: '#338ced',
    files: ['cards/sync/index.html', 'sync-card.js', 'sync-card.css', 'assets/sync.js']
  },
  // ---- locked slots: replace one with a real card when you build it ----
  {
    id: 'library',
    name: 'Library',
    icon: '📚',
    tagline: 'Your offline books, comics & manga',
    description: 'Your own book library that works offline: EPUB, PDF, TXT and comics/manga (CBZ, or page pictures). Series keep all chapters of a comic or manga under one entry, and the reader goes on to the next chapter. Books are saved on the device you use, a comfortable reader with page turning, themes and text size, webtoon scrolling and right-to-left manga. Get free books from Project Gutenberg, Internet Archive or any OPDS catalog you add as a source. Your place in every book, what you finished and your sources sync between PC and iPhone with GitHub Sync.',
    howTo: [
      'Tap “+ Import files” and choose EPUB, PDF, CBZ or TXT files – or find free books under “Get books”.',
      'Tap a cover → Read. Tap the left/right side (or swipe) to turn pages, the middle to hide the bars, “Aa” for settings.',
      'Aa → Layout: ↔ Horizontal (turn pages) or ↕ Vertical (scroll down) – for books, PDFs and comics. Comics also have Right-to-left for manga.',
      'Comic or manga in chapters? “+ New series” → “+ Add chapters” (PDF, CBZ, EPUB or the page pictures). All chapters stay under one entry.',
      'With GitHub Sync on, your progress follows you. Tick “Keep a copy in my sync repository” to get small books on your phone too.'
    ],
    status: 'ready',
    path: 'cards/library/index.html',
    category: 'Reading',
    version: '1.2',
    added: '2026-12-05',
    accent: '#c9853b',
    files: ['cards/library/index.html', 'lib-store.js', 'lib-formats.js', 'lib-reader.js', 'lib-series.js', 'lib-sources.js', 'lib-sync.js', 'lib-app.js', 'library.css', 'assets/sync.js', 'server/server.js (/api/fetch)']
  },
  {
    id: 'checklist',
    name: 'Checklists',
    icon: '✅',
    tagline: 'Boards, lists and checklists – like Trello',
    description: 'Plan anything on boards: lists (To do / Doing / Done), cards you drag between them, and checklists inside each card that you tick off. Labels, due dates and descriptions. Syncs between your PC and iPhone with GitHub Sync.',
    howTo: [
      'Pick a board at the top or press “+ New board”.',
      '“+ Add a card” at the bottom of a list. Drag cards between lists (on a phone: hold the card a moment, then drag).',
      'Tap a card to add a checklist, labels, a due date or a description. Tick items off as you go.',
      'The round tick on a card marks the whole card as done. “Hide done cards” keeps the board tidy.'
    ],
    status: 'ready',
    path: 'cards/checklist/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-05',
    accent: '#2fa36b',
    files: ['cards/checklist/index.html', 'cl-data.js', 'cl-sync.js', 'cl-app.js', 'checklist.css', 'assets/sync.js']
  },
  {
    id: 'games',
    name: 'Mind Games',
    icon: '🧩',
    tagline: 'Sudoku, crosswords and more – new every time',
    description: "Sudoku, crosswords, word search, memory, maths, Ordet, Snake, 2048, blocks and 🧩 Picture logic – new every time. 📅 Daily trio: today’s mini crossword, number puzzle and logic grid, the same on all your devices, with a streak.",
    howTo: [
      'Pick a game, then a level and “▶ New game” – or “📅 Daily” for today’s puzzle.',
      'Sudoku: tap a cell, then a number. ✎ Notes for pencil marks, 💡 Hint if you are stuck.',
      'Crossword: tap a cell or a clue and type. Tap the cell again to switch across/down.',
      'Leave any time – “Continue” brings you back where you stopped.',
      'Every game has “❓ How to play”, and the ? button while playing. Puzzles are made on your device – no updates needed for new ones.'
    ],
    status: 'ready',
    path: 'cards/games/index.html',
    category: 'Brain training',
    version: '1.2',
    added: '2026-12-06',
    accent: '#7c5cf0',
    files: ['cards/games/index.html', 'gm-core.js', 'gm-words.js', 'gm-sudoku.js', 'gm-crossword.js', 'gm-wordsearch.js', 'gm-memory.js', 'gm-math.js', 'gm-ordet.js', 'gm-arcade.js', 'gm-app.js', 'games.css']
  },
  {
    id: 'today',
    name: 'Today',
    icon: '🌅',
    tagline: 'Your day at a glance',
    description: 'A start page for your day: study time, focus sessions, flashcards due, exams coming up, checklist cards due, the book you are reading, the Daily puzzle and your habits – with a button to jump into each card.',
    howTo: [
      'Open it first thing – everything for today is on one page.',
      'Tap a box to go to that card.',
      'Tick habits right here.'
    ],
    status: 'ready',
    path: 'cards/today/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#f2a600',
    files: ['cards/today/index.html', 'td-app.js', 'today.css', 'assets/hub-data.js']
  },
  {
    id: 'focus',
    name: 'Focus',
    icon: '🍅',
    tagline: 'Pomodoro timer with notifications',
    description: 'Pomodoro focus timer: 25 minutes focus, 5 minutes break, a long break after every 4 rounds (all adjustable). A notification, sound and vibration when time is up. Finished focus time can be logged in Study Timer.',
    howTo: [
      'Write what you work on (optional) and press ▶ Start.',
      'Turn on notifications once – you get a message when a focus or break ends.',
      '⚙ Settings: lengths, automatic start, sound, and the Study Timer category to log to.'
    ],
    status: 'ready',
    path: 'cards/focus/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#e5484d',
    files: ['cards/focus/index.html', 'fc-app.js', 'focus.css', '../timer/timer-data.js']
  },
  {
    id: 'flashcards',
    name: 'Flashcards',
    icon: '🗂️',
    tagline: 'Spaced repetition – remember for good',
    description: 'Flashcards that come back right before you would forget them (spaced repetition). Make cards yourself or turn the questions you got wrong in Quiz Trainer into cards with one tap.',
    howTo: [
      '“+ From Quiz Trainer” adds the questions you got wrong (or a whole quiz) as cards.',
      'Press ▶ Review: think of the answer, tap Show answer, then rate how well you knew it.',
      'Again / Hard / Good / Easy decides when the card comes back.'
    ],
    status: 'ready',
    path: 'cards/flashcards/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#0e9aa7',
    files: ['cards/flashcards/index.html', 'fl-srs.js', 'fl-app.js', 'flashcards.css']
  },
  {
    id: 'exams',
    name: 'Exam Planner',
    icon: '🎓',
    tagline: 'Countdown, plan and readiness',
    description: 'Plan your certifications: exam date and countdown, a study plan with milestones, and a readiness score from your real numbers – study hours (Study Timer), quiz scores (Quiz Trainer) and open tasks (Checklists).',
    howTo: [
      '“+ New exam”: name, date, and link the quizzes, Study Timer categories and checklist board that belong to it.',
      'Set your targets (hours, quiz score).',
      'The readiness meter shows how close you are; add milestones to the plan.'
    ],
    status: 'ready',
    path: 'cards/exams/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#6d5cf0',
    files: ['cards/exams/index.html', 'ex-app.js', 'exams.css']
  },
  {
    id: 'notes',
    name: 'Notes',
    icon: '📝',
    tagline: 'Notes with tags and search',
    description: 'Quick notes with headings, lists, checkboxes, links and code, tags and search – synced. Notes you write while reading in the Library land here too.',
    howTo: [
      '“+ New note” – write; it saves by itself.',
      'Use # for headings, - for lists, [ ] for checkboxes, **bold**.',
      'Add #tags in the tag field and filter by them; 📌 pins a note to the top.'
    ],
    status: 'ready',
    path: 'cards/notes/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#d9822b',
    files: ['cards/notes/index.html', 'nt-md.js', 'nt-app.js', 'notes.css']
  },
  {
    id: 'habits',
    name: 'Habits',
    icon: '🔁',
    tagline: 'Daily habits and streaks',
    description: 'Track daily habits with streaks and a 12-week calendar. Some tick themselves: study 30 minutes (Study Timer), solve the Daily puzzle (Mind Games), read (Library), a focus session (Focus).',
    howTo: [
      '“+ New habit” – pick a name and icon, or an automatic one.',
      'Tap today’s circle to tick it.',
      'The calendar shows the last 12 weeks; the flame is your streak.'
    ],
    status: 'ready',
    path: 'cards/habits/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#2fa36b',
    files: ['cards/habits/index.html', 'hb-app.js', 'habits.css']
  },
  {
    id: 'links',
    name: 'Link vault',
    icon: '🔗',
    tagline: 'Save and find useful links',
    description: 'Keep useful links – documentation, community posts, course pages – with tags, a note and search, synced to your phone.',
    howTo: [
      '“+ Add link”: paste the address, add a title, tags and a note.',
      'Search or filter by tag; tap a link to open it.',
      '📌 pins your most used links to the top.'
    ],
    status: 'ready',
    path: 'cards/links/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#3d8bfd',
    files: ['cards/links/index.html', 'lk-app.js', 'links.css']
  },
  {
    id: 'mock-exam',
    name: "Mock exam",
    icon: "🎯",
    tagline: "Timed exam simulation",
    description: "Practise like the real certification: random questions from your quizzes, a countdown, a pass mark and no answers until you hand in. Then your score per category, a full review, and one tap to turn the wrong answers into flashcards.",
    howTo: [
      "Pick one or more quizzes, the number of questions, the time limit and the pass mark.",
      "⚐ flags a question for later; the question map shows what is answered.",
      "When the time is up the exam is handed in automatically."
    ],
    status: 'ready',
    path: 'cards/mock-exam/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#8b5cf6',
    files: ['cards/mock-exam/index.html', 'mx-app.js', 'mock.css']
  },
  {
    id: 'glossary',
    name: "Glossary",
    icon: "📘",
    tagline: "Terms for every topic",
    description: "A searchable A–Z list of terms and definitions. Start with a starter pack (ServiceNow, Azure, project management), find terms in your quizzes and notes, write your own, and turn them into flashcards.",
    howTo: [
      "⭐ Starter pack adds common ServiceNow terms.",
      "🔎 finds “Term :: definition” lines in Notes and “What is …?” questions in your quizzes.",
      "🗂️ Make flashcards turns the terms you see into a Flashcards deck."
    ],
    status: 'ready',
    path: 'cards/glossary/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#2f8fd8',
    files: ['cards/glossary/index.html', 'gl-seed.js', 'gl-app.js', 'glossary.css']
  },
  {
    id: 'calendar',
    name: "Calendar",
    icon: "📅",
    tagline: "Every date in one month view",
    description: "Exams, study-plan milestones, checklist due dates and your own events in one month view, with the time you studied on each day. New: 📡 Deadlines radar – one timeline of everything with a date in the next 90 days from every card (exams, trips, goals, milestones, documents, car checks, renewals, interviews). Export to your phone's calendar (.ics).",
    howTo: [
      "Tap a day to see it and add an event (it can repeat every week, month or year).",
      "⇩ on an item adds just that one to your phone calendar.",
      "“Export to calendar” makes one .ics file with everything coming up."
    ],
    status: 'ready',
    path: 'cards/calendar/index.html',
    category: 'Productivity',
    version: '1.1',
    added: '2026-12-06',
    accent: '#f0803c',
    files: ['cards/calendar/index.html', 'cal-ics.js', 'cal-app.js', 'calendar.css']
  },
  {
    id: 'weekly',
    name: "Weekly report",
    icon: "📊",
    tagline: "Your week in numbers",
    description: "One page per week: study hours, focus sessions, quizzes, mock exams, flashcards, habits, puzzles and reading – each compared with the week before – plus charts and highlights.",
    howTo: [
      "‹ › to look at earlier weeks.",
      "▲ / ▼ shows the change from the week before.",
      "Hover or tap a bar to see its value."
    ],
    status: 'ready',
    path: 'cards/weekly/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#5b7cfa',
    files: ['cards/weekly/index.html', 'wk-app.js', 'weekly.css']
  },
  {
    id: 'reminders',
    name: "Reminders",
    icon: "🔔",
    tagline: "Notifications, even when closed",
    description: "Reminders at set times – every day, on some weekdays or once – plus automatic ones for flashcards, exams, certifications, important dates, medicine times, expiring documents and warranties, car checks and subscription renewals. With your own free Cloudflare helper they reach your phone even when Cardex is closed.",
    howTo: [
      "Add reminders or pick an idea (study time, Daily puzzle, weekly report).",
      "⚙ Setup: make keys, put them in your Cloudflare helper, paste its address here.",
      "🔔 Turn on on this device – on iPhone from the Home Screen app."
    ],
    status: 'ready',
    path: 'cards/reminders/index.html',
    category: 'Productivity',
    version: '1.1',
    added: '2026-12-06',
    accent: '#e5a50a',
    files: ['cards/reminders/index.html', 'rm-client.js', 'rm-app.js', 'reminders.css', 'tools/reminder-helper/worker.js']
  },
  {
    id: 'reading',
    name: "Reading goals",
    icon: "📈",
    tagline: "Books per year, pages per day",
    description: "Set a yearly book goal and a daily page goal. The Library logs your pages and reading time while you read; see your pace, streak, a 12-week calendar and the books you finished. New: 📚 a shelf of this year’s books and a 🏅 12-prompt reading challenge.",
    howTo: [
      "⚙ Goals: books per year and pages per day.",
      "Just read in the Library – pages are counted automatically.",
      "Finished books count when the Library marks them finished."
    ],
    status: 'ready',
    path: 'cards/reading/index.html',
    category: 'Reading',
    version: '1.1',
    added: '2026-12-06',
    accent: '#c9792b',
    files: ['cards/reading/index.html', 'rg-log.js', 'rg-app.js', 'reading.css']
  },
  {
    id: 'backup',
    name: "Backup",
    icon: "💾",
    tagline: "All your data in one file",
    description: "Save everything Cardex keeps on this device – settings, quizzes, card data, book records, covers and optionally the book files – in one file, and restore it later. Your GitHub token is never included.",
    howTo: [
      "⇩ Download backup (tick “Include the book files” for a full copy).",
      "Keep the file in iCloud Drive, OneDrive or on a USB stick.",
      "⇧ Restore: a safety copy of your current data is downloaded first."
    ],
    status: 'ready',
    path: 'cards/backup/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-06',
    accent: '#22a39f',
    files: ['cards/backup/index.html', 'bk-app.js', 'backup.css']
  },
  {
    id: 'coach',
    name: "Study coach",
    icon: '🧭',
    tagline: "What to study next",
    description: "Looks at all your cards – exams, quizzes, mock exams, flashcards, mistakes, languages, reading – and tells you what to do next, with a week plan. Works for every topic: ServiceNow, Azure, project management and more.",
    howTo: [
      "Open it when you don’t know where to start – the top suggestion matters most.",
      "Set your weekly study goal (hours).",
      "Add exams in Exam Planner and the plan follows."
    ],
    status: 'ready',
    path: 'cards/coach/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#1c7ed6',
    files: ['cards/coach/index.html', 'co-app.js', 'coach.css']
  },
  {
    id: 'certs',
    name: "Certifications",
    icon: '🏅',
    tagline: "Track every certification",
    description: "All your certifications from any provider – planned, studying, booked, passed – with exam dates, validity, renewal warnings and a timeline. Plan an exam in Exam Planner in one tap.",
    howTo: [
      "+ Certification: name, provider, status and dates.",
      "“Valid until” gives renewal reminders (Reminders card).",
      "A passed certification gives 200 XP."
    ],
    status: 'ready',
    path: 'cards/certs/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#c99400',
    files: ['cards/certs/index.html', 'ce-app.js', 'certs.css']
  },
  {
    id: 'mistakes',
    name: "Mistake notebook",
    icon: '📕',
    tagline: "Learn from wrong answers",
    description: "Every question you got wrong in Quiz Trainer, Mock exam, Boss battles and Speed round – and every flashcard you pressed “Again” on – grouped by quiz, deck and topic, with the right answer, your own note and ✓ Understood. Turn open mistakes into flashcards.",
    howTo: [
      "Write one line about why you got it wrong.",
      "Tick ✓ Understood when you know it.",
      "Practise the open ones as flashcards."
    ],
    status: 'ready',
    path: 'cards/mistakes/index.html',
    category: 'Study',
    version: '1.2',
    added: '2026-12-06',
    accent: '#d6336c',
    files: ['cards/mistakes/index.html', 'mk-data.js', 'mk-app.js', 'mistakes.css']
  },
  {
    id: 'skillmap',
    name: "Skill map",
    icon: '🗺️',
    tagline: "Your topics as islands",
    description: "Each topic you study is an island – ServiceNow, Azure, project management, Norwegian, Tamil … It grows from Unexplored to Master with your quiz scores, study hours and lessons. New: 📋 exam blueprint & 🧪 labs – load the skill areas of AZ-900, AZ-104, PMP or ServiceNow CSA (or write your own), rate your confidence per objective and tick off hands-on labs; both count in the island’s score.",
    howTo: [
      "Add a topic (or a preset) and link quizzes, Study Timer categories or a language.",
      "Tap an island → 📋 load a blueprint, rate each objective ❓ 😬 🙂 💪 and tick labs.",
      "Watch the island grow from 🌫️ Unexplored to 🏔️ Master."
    ],
    status: 'ready',
    path: 'cards/skillmap/index.html',
    category: 'Study',
    version: '1.2',
    added: '2026-12-06',
    accent: '#2b8a9e',
    files: ['cards/skillmap/index.html', 'sm-app.js', 'skillmap.css']
  },
  {
    id: 'languages',
    name: "Languages",
    icon: '🗣️',
    tagline: "6 languages, alphabet → fluent",
    description: "Learn Norwegian, Tamil, German, French, Mandarin and Japanese from the very beginning – alphabet and sounds – to fluent: word lessons, grammar lessons (articles, prepositions, tenses, word order …), reading, writing and speaking. Pass the level test to unlock the next level and watch your learner grow from baby to wise master. Word of the day, words to Flashcards.",
    howTo: [
      "Pick a language, then a level and a lesson.",
      "Learn the words (🔊 uses your device’s voice), then practise – 70 % finishes it.",
      "B1–C2 show what comes next; we build them together."
    ],
    status: 'ready',
    path: 'cards/languages/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#0ca678',
    files: ['cards/languages/index.html', 'lg-no.js', 'lg-ta.js', 'lg-app.js', 'languages.css']
  },
  {
    id: 'achievements',
    name: "Achievements",
    icon: '🏆',
    tagline: "XP, levels and badges",
    description: "Every card gives XP: study time, focus, quizzes, flashcards, reading, puzzles, lessons, world quests and more. Level up, keep your streak and unlock 50+ achievements – including a badge for every world you fully explore.",
    howTo: [
      "XP is worked out from your data – the same on all devices.",
      "See where your XP comes from.",
      "Locked badges show how to get them."
    ],
    status: 'ready',
    path: 'cards/achievements/index.html',
    category: 'Fun',
    version: '1.2',
    added: '2026-12-06',
    accent: '#f0a500',
    files: ['cards/achievements/index.html', 'xp-core.js', 'ach-app.js', 'achievements.css']
  },
  {
    id: 'collection',
    name: "Card collection",
    icon: '🃏',
    tagline: "Collect rare cards",
    description: "Every achievement is a collectible card – common, rare, epic or legendary. Flip them, fill the album.",
    howTo: [
      "Tap a card to flip it.",
      "Filter by rarity.",
      "Locked cards show a hint."
    ],
    status: 'ready',
    path: 'cards/collection/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#a259ff',
    files: ['cards/collection/index.html', 'col-app.js', 'collection.css']
  },
  {
    id: 'season',
    name: "Season pass",
    icon: '🗓️',
    tagline: "A new season every month",
    description: "Each month is a themed season with 10 tiers earned with XP, three season quests and a champion badge. New: 🏆 World quests – one small quest per world every day (+15 XP), also shown on the world map.",
    howTo: [
      "150 XP this month = one tier.",
      "Quests grow a little each season.",
      "Past seasons show your tier."
    ],
    status: 'ready',
    path: 'cards/season/index.html',
    category: 'Fun',
    version: '1.1',
    added: '2026-12-06',
    accent: '#6c7fd8',
    files: ['cards/season/index.html', 'ssn-app.js', 'season.css']
  },
  {
    id: 'daily',
    name: "Daily challenge",
    icon: '🌟',
    tagline: "3 small tasks a day",
    description: "Three small tasks every day – the same on all your devices – ticked automatically from your other cards. Claim 40 XP and keep the streak.",
    howTo: [
      "Tap a task to go to its card.",
      "All three done → Claim.",
      "New tasks at midnight."
    ],
    status: 'ready',
    path: 'cards/daily/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#f2b705',
    files: ['cards/daily/index.html', 'dc-app.js', 'daily.css']
  },
  {
    id: 'boss',
    name: "Boss battles",
    icon: '🐉',
    tagline: "Defeat monsters with answers",
    description: "Every quiz – and now every Flashcards deck with 4+ cards (🃏 card battles) – has its own (cute) monster. Right answers hit it, wrong answers cost a heart. A rare Exam Dragon appears in the week of an exam.",
    howTo: [
      "Pick a boss (a quiz).",
      "Answer fast for critical hits.",
      "Wrong answers go to the Mistake notebook."
    ],
    status: 'ready',
    path: 'cards/boss/index.html',
    category: 'Fun',
    version: '1.1',
    added: '2026-12-06',
    accent: '#e5484d',
    files: ['cards/boss/index.html', 'bs-monsters.js', 'bs-app.js', 'boss.css']
  },
  {
    id: 'speed',
    name: "Speed round",
    icon: '⚡',
    tagline: "60 seconds, go!",
    description: "As many right answers as you can in 60 seconds, from any quiz. Combos and a high-score board.",
    howTo: [
      "Pick quizzes, press Start.",
      "Tap fast – wrong answers show the right one.",
      "Beat your high score."
    ],
    status: 'ready',
    path: 'cards/speed/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#f59f00',
    files: ['cards/speed/index.html', 'sp-app.js', 'speed.css']
  },
  {
    id: 'duel',
    name: "Duel a friend",
    icon: '⚔️',
    tagline: "Challenge someone with a link",
    description: "Play 10 questions, then send a link – your friend plays the same questions on their phone and you compare scores. No server, no account.",
    howTo: [
      "Play first, then Share / Copy the link.",
      "Your friend sends a reply link back.",
      "Opening it saves the result."
    ],
    status: 'ready',
    path: 'cards/duel/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#12b886',
    files: ['cards/duel/index.html', 'du-app.js', 'duel.css']
  },
  {
    id: 'fortune',
    name: "Daily fortune",
    icon: '🔮',
    tagline: "A motivating card each day",
    description: "Flip one card a day: a motivational line, plus a just-for-fun reading for your sign (Gemini by default) for the day and the month.",
    howTo: [
      "Tap the card to reveal today.",
      "Change your sign under the reading.",
      "Made by Cardex for fun – not real astrology."
    ],
    status: 'ready',
    path: 'cards/fortune/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#7950f2',
    files: ['cards/fortune/index.html', 'fo-data.js', 'fo-app.js', 'fortune.css']
  },
  {
    id: 'companion',
    name: "Companion",
    icon: '🐾',
    tagline: "Mochi, your study buddy",
    description: "A cute companion in the bottom-left corner of every page. It hatches, grows with your level and gets sleepy when you stay away. Name it and pick its colour.",
    howTo: [
      "Tap it in the corner to hear what it thinks.",
      "Learn something every day to keep it happy.",
      "Choose where it lives: every page, main page or hidden."
    ],
    status: 'ready',
    path: 'cards/companion/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#ef8ab4',
    files: ['cards/companion/index.html', 'pet-art.js', 'pet-widget.js', 'pet-widget.css', 'cp-app.js', 'companion.css']
  },
  {
    id: 'year',
    name: "Year in review",
    icon: '🎆',
    tagline: "Your year, Wrapped-style",
    description: "A story of your year: hours studied, best month, streaks, quizzes, mock exams, certifications, books, bosses and XP – and a picture to save.",
    howTo: [
      "Tap or → for the next slide.",
      "‹ › for another year.",
      "Save the summary as a picture."
    ],
    status: 'ready',
    path: 'cards/year/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-06',
    accent: '#c2255c',
    files: ['cards/year/index.html', 'yr-app.js', 'year.css']
  },
  {
    id: 'capture',
    name: "Quick capture",
    icon: '➕',
    tagline: "Note, task, link in two taps",
    description: "Add a note, a checklist task, a link, a glossary term or a calendar event in two taps – or drop anything into the 📥 Inbox and sort it later into a note, task, gift idea, flashcard or event. Also the ➕ button on the main page.",
    howTo: [
      "Pick the type, type, Save.",
      "Tasks go to the board you choose.",
      "Good as a Home Screen shortcut."
    ],
    status: 'ready',
    path: 'cards/capture/index.html',
    category: 'Productivity',
    version: '1.1',
    added: '2026-12-06',
    accent: '#3b5bdb',
    files: ['cards/capture/index.html', 'qc-core.js', 'qc-app.js', 'capture.css']
  },
  {
    id: 'sounds',
    name: "Sounds",
    icon: '🎧',
    tagline: "Ambient sounds & effects",
    description: "Rain, waves, café, wind and noise made live in the browser for studying, with a sleep timer. Turn game sounds and vibration on or off. New: 🎵 music for your mood – picks a mood from today’s Sleep & mood check-in and opens matching playlists on Spotify or YouTube Music.",
    howTo: [
      "Tap a sound to play it.",
      "Focus can play one during focus time (Focus → ⚙ Settings).",
      "Effects & vibration settings for the game cards."
    ],
    status: 'ready',
    path: 'cards/sounds/index.html',
    category: 'Tools',
    version: '1.1',
    added: '2026-12-06',
    accent: '#15aabf',
    files: ['cards/sounds/index.html', 'snd-engine.js', 'snd-app.js', 'sounds.css']
  },
  {
    id: 'speak',
    name: 'Speaking practice',
    icon: '🎙️',
    tagline: 'Talk in Norwegian or Tamil',
    description: "Cardex asks you a question out loud and suggests what you can say. You answer with your voice and get feedback on every word and an adaptive level. Also 🎭 role plays, 🔁 tricky words, 📖 read aloud, 🎧 Listening (hear a sentence, type it or pick it) and 🗣 Shadowing (repeat right after the voice). Norwegian, Tamil, German, French, Mandarin and Japanese.",
    howTo: [
      "💬 Conversation: listen, pick an answer, tap 🎙️ and say it.",
      "🎧 Listening: hear a sentence and type what you heard – 5 right in a row levels you up.",
      "🗣 Shadowing: press ▶ and repeat straight after the voice."
    ],
    status: 'ready',
    path: 'cards/speak/index.html',
    category: 'Study',
    version: '1.3',
    added: '2026-12-06',
    accent: '#0ca678',
    files: ['cards/speak/index.html', 'sk-data.js', 'sk-engine.js', 'sk-app.js', 'speak.css']
  },
  {
    id: 'fitness',
    name: "Fitness",
    icon: '🏋️',
    tagline: "Gym, workouts, water & steps",
    description: "Log gym visits and workouts, water and steps. Goals, weekly streaks, Garmin CSV import and an iPhone Shortcut link. New: 🚶 weekly step challenge with weeks in a row and badges.",
    howTo: [
      "+ Workout: pick a category, minutes, gym yes/no, optional exercises (sets × reps @ kg).",
      "Tap + for every glass of water; type or import your steps.",
      "⇩ Garmin & phone: CSV import and the iPhone Shortcut link."
    ],
    status: 'ready',
    path: 'cards/fitness/index.html',
    category: 'Health',
    version: '1.1',
    added: '2026-12-06',
    accent: '#e8590c',
    files: ['cards/fitness/index.html', 'fi-import.js', 'fi-app.js', 'fitness.css']
  },
  {
    id: 'dates',
    name: "Important dates",
    icon: '🎂',
    tagline: "Birthdays & days to remember",
    description: "Birthdays, Mother’s Day, anniversaries … each with reminders days, weeks or hours before at the time you choose (e.g. 1 week and 3 days before at 13:00). Reminders come through the Reminders card – on the website and in the app, also when Cardex is closed – or as alarms in your phone calendar.",
    howTo: [
      "+ Date or ⭐ Ready-made (Morsdag, Farsdag, 17. mai, Christmas …).",
      "Add reminders: “1 week before at 13:00”, “3 days before”, “2 hours before”.",
      "📅 Add to phone calendar: the reminders become calendar alarms."
    ],
    status: 'ready',
    path: 'cards/dates/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#d6336c',
    files: ['cards/dates/index.html', 'dt-rules.js', 'dt-app.js', 'dates.css']
  },
  {
    id: 'interview',
    name: "Interview trainer",
    icon: '🎤',
    tagline: "Practise job interviews",
    description: "Practise interview questions out loud or in writing – general/STAR, ServiceNow, Azure, project management and a job interview in Norwegian. New: 🧠 Explain it back – explain a topic (VNet peering, RBAC, ACLs, critical path, Scrum vs Kanban …) as if to a beginner and see which key points you covered. Feedback on key points, structure, length, pace and filler words.",
    howTo: [
      "Pick a role, then practise one question or a mock interview.",
      "Press 🎙️ and answer like in a real interview (or type).",
      "Read the feedback and the model outline, then answer again."
    ],
    status: 'ready',
    path: 'cards/interview/index.html',
    category: 'Study',
    version: '1.1',
    added: '2026-12-06',
    accent: '#364fc7',
    files: ['cards/interview/index.html', 'iv-data.js', 'iv-app.js', 'interview.css']
  },
  {
    id: 'movies',
    name: "Movie & series picks",
    icon: '🎬',
    tagline: "Swipe to find your next watch",
    description: "Swipe through films and series like a dating app: ♥ like, ✕ not for me, 👁 already seen. Filter by type, language, country and years; tap the poster for synopsis, release date, ratings (TMDB, Rotten Tomatoes/IMDb with OMDb) and where to stream. Learns your taste, refreshes monthly, lists as text. New: 🍿 Movie night – three of your likes to vote on, share or spin.",
    howTo: [
      "⚙ Add your free TMDB key once (themoviedb.org → Settings → API).",
      "Choose filters, press ▶ Play and swipe – or use ♥ ✕ 👁 below the poster.",
      "Tap the poster for details; your lists are under the filters (⧉ copy as text)."
    ],
    status: 'ready',
    path: 'cards/movies/index.html',
    category: 'Fun',
    version: '1.1',
    added: '2026-12-06',
    accent: '#e64980',
    files: ['cards/movies/index.html', 'mv-api.js', 'mv-app.js', 'movies.css']
  },
  {
    id: 'sleep',
    name: "Sleep & mood",
    icon: '😴',
    tagline: "Daily check-in: sleep, mood, energy",
    description: "Daily check-in in seconds: bedtime, wake time, sleep quality, mood and energy. See the week, month or 3 months as bars, 📈 trends of sleep, quality, mood and focus minutes side by side, and insights like “after 7 h+ you focus 25 minutes more”.",
    howTo: [
      "Tap “Check in now” every morning.",
      "Add tags for things that might affect your sleep.",
      "After a week, “What your data says” shows patterns."
    ],
    status: 'ready',
    path: 'cards/sleep/index.html',
    category: 'Health',
    version: '1.0',
    added: '2026-12-06',
    accent: '#7048e8',
    files: ['cards/sleep/index.html', 'sl-app.js', 'sleep.css']
  },
  {
    id: 'budget',
    name: "Budget & savings",
    icon: '💰',
    tagline: "Spending, budgets & savings goals",
    description: "Log income and expenses by category, set monthly budgets per category, see the month and the year, and save towards goals with deposits. New: 🔁 subscriptions (cost per month/year, renewal reminders), 📈 net worth (one snapshot a month) and 🧮 “Can I afford it?”. CSV export, your own currency.",
    howTo: [
      "− Expense / + Income: amount, category, date.",
      "Tap a category to give it a monthly budget.",
      "🎯 Savings goals: target, date, deposits."
    ],
    status: 'ready',
    path: 'cards/budget/index.html',
    category: 'Life',
    version: '1.1',
    added: '2026-12-06',
    accent: '#2b8a3e',
    files: ['cards/budget/index.html', 'bu-app.js', 'budget.css']
  },
  {
    id: 'reflect',
    name: "Weekly reflection",
    icon: '🪞',
    tagline: "Look back, plan the next week",
    description: "Once a week: rate the week, write what went well and what could be better, three things you are grateful for and up to five goals for next week. Cardex adds your week’s numbers (study time, habits, workouts, sleep, mood). Next week you tick the goals off – the Coach reminds you of them.",
    howTo: [
      "Sunday or Monday: tap “Reflect on this week”.",
      "Set 1–5 goals for next week.",
      "Tick goals off during the week; past weeks keep their numbers."
    ],
    status: 'ready',
    path: 'cards/reflect/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#1c7ed6',
    files: ['cards/reflect/index.html', 'rf-app.js', 'reflect.css']
  },
  {
    id: 'travel',
    name: "Travel planner",
    icon: '✈️',
    tagline: "Trips, packing, plans & phrases",
    description: "Plan every trip: countdown, packing and document lists, a day plan, budget, phrases and a journal. 🎒 Reusable packing lists (weekend, work, cabin, beach, winter, carry-on – or your own) fill a trip in one tap.",
    howTo: [
      "+ New trip: name, place, dates, budget.",
      "Tick off 🎒 packing and 📄 documents.",
      "🗓 Plan each day; 🗣 phrases for the language of the trip."
    ],
    status: 'ready',
    path: 'cards/travel/index.html',
    category: 'Life',
    version: '1.1',
    added: '2026-12-06',
    accent: '#0b7285',
    files: ['cards/travel/index.html', 'tr-app.js', 'travel.css']
  },
  {
    id: 'gifts',
    name: "Gift ideas",
    icon: '🎁',
    tagline: "Never forget a good gift idea",
    description: "Write down gift ideas per person and link them to Important dates. “Coming up” shows the next birthdays and days with their ideas. Mark ideas bought and given. New: 💌 ready-to-send greetings (warm, short, funny, Norwegian, Tamil) to copy for each day.",
    howTo: [
      "+ Gift idea: who, what, price, link, which day.",
      "🗓 Coming up: the next dates with their ideas.",
      "Set the status to 🛍 bought and 🎉 given."
    ],
    status: 'ready',
    path: 'cards/gifts/index.html',
    category: 'Life',
    version: '1.1',
    added: '2026-12-06',
    accent: '#c2255c',
    files: ['cards/gifts/index.html', 'gf-app.js', 'gifts.css']
  },
  {
    id: 'writepad',
    name: "Writing pad",
    icon: '✍️',
    tagline: "Write kana, kanji & Tamil letters",
    description: "Practise writing hiragana, katakana, the N5 kanji and Tamil letters with your finger, mouse or Apple Pencil. Trace over a faint guide or write from memory – the pad scores your writing and checks the number of strokes. New: 🧩 Kanji builder – put kanji together from their parts (明 = 日 + 月).",
    howTo: [
      "Pick a set, then a character.",
      "✏️ Trace or 🧠 Recall, then ✓ Check.",
      "Aim for ✓ 70+ and ⭐ 85+ on every character."
    ],
    status: 'ready',
    path: 'cards/writepad/index.html',
    category: 'Learning',
    version: '1.1',
    added: '2026-12-06',
    accent: '#f76707',
    files: ['cards/writepad/index.html', 'wp-data.js', 'wp-app.js', 'writepad.css']
  },
  {
    id: 'stories',
    name: "Language stories",
    icon: '📖',
    tagline: "Graded stories with read-aloud",
    description: "Short stories from A1 to B1 in Norwegian, Tamil, German, French, Japanese and Chinese – tap a sentence for the translation, read-aloud with highlighting, glossary and questions. New: 🌍 Culture cards – holidays, etiquette, food and everyday life in each language’s countries, with a phrase to hear.",
    howTo: [
      "Pick a language and a story at your level.",
      "Tap sentences to see the English; ▶ Read aloud.",
      "❓ Questions at the end."
    ],
    status: 'ready',
    path: 'cards/stories/index.html',
    category: 'Learning',
    version: '1.1',
    added: '2026-12-06',
    accent: '#9c36b5',
    files: ['cards/stories/index.html', 'st-data.js', 'st-app.js', 'stories.css']
  },
  {
    id: 'voice',
    name: "Voice pack",
    icon: '🎙',
    tagline: "Smoother read-aloud voices in every language",
    description: "Choose how Cardex reads text aloud: the smoothest voice on this device (picked automatically – Natural, Premium and Enhanced voices first), a voice you pick per language, or Microsoft Azure neural voices that sound almost human in Norwegian, Tamil, German, French, Japanese, Chinese and more. Used by Languages, Speaking practice, Stories, Travel, Writing pad and Interview trainer.",
    howTo: [
      "▶ next to a language plays a test sentence with the voice in use.",
      "Tap a language to pick ✨ Auto, a device voice or ☁ Azure neural.",
      "💡 shows how to download better free voices on iPhone, Mac, Windows and Android."
    ],
    status: 'ready',
    path: 'cards/voice/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-06',
    accent: '#845ef7',
    files: ['cards/voice/index.html', 'vp-app.js', 'voice.css', 'assets/voice.js']
  },
  {
    id: 'typing',
    name: "Typing trainer",
    icon: '⌨️',
    tagline: "WPM and accuracy in 5 languages",
    description: "Practise typing in English, Norwegian (æ ø å), German, French and Tamil – words, everyday sentences or study text. Live highlighting, words per minute, accuracy, the keys you miss most and your history per language.",
    howTo: [
      "Pick a language and a level, then start typing – the clock starts at the first key.",
      "Special letters are buttons below the box.",
      "See your WPM, accuracy and the keys to practise."
    ],
    status: 'ready',
    path: 'cards/typing/index.html',
    category: 'Learning',
    version: '1.0',
    added: '2026-12-06',
    accent: '#3b5bdb',
    files: ['cards/typing/index.html', 'ty-data.js', 'ty-app.js', 'typing.css']
  },
  {
    id: 'diary',
    name: "Language diary",
    icon: '📔',
    tagline: "A few sentences a day in a new language",
    description: "Write a few sentences a day in Norwegian, Tamil, German, French, Japanese, Chinese or English, with a daily prompt, word count and streak. Put new words in [brackets] and send them to Flashcards. 🎬 Phrases from the screen: save lines from series and films with their meaning – also as flashcards with read-aloud.",
    howTo: [
      "Pick the language, answer the prompt in 3+ sentences, 💾 Save.",
      "Mark new words like [brunost], add the meaning, ➕ To flashcards.",
      "🎬 Save lines you hear in series and films."
    ],
    status: 'ready',
    path: 'cards/diary/index.html',
    category: 'Learning',
    version: '1.0',
    added: '2026-12-06',
    accent: '#e67700',
    files: ['cards/diary/index.html', 'dy-app.js', 'diary.css']
  },
  {
    id: 'conceptmap',
    name: "Concept map",
    icon: '🕸️',
    tagline: "Draw how topics connect",
    description: "Boxes and labelled arrows to see how ideas fit together – Entra ID → RBAC → Azure Policy, Incident → Problem → Change. Drag to arrange, zoom, colours, several maps, starter maps and PNG export.",
    howTo: [
      "➕ Concept, drag boxes into place.",
      "Tap a box → 🔗 Link, then tap another box and name the arrow.",
      "🖼 PNG saves the map as a picture."
    ],
    status: 'ready',
    path: 'cards/conceptmap/index.html',
    category: 'Study',
    version: '1.0',
    added: '2026-12-06',
    accent: '#7048e8',
    files: ['cards/conceptmap/index.html', 'cm-app.js', 'conceptmap.css']
  },
  {
    id: 'projects',
    name: "Project board",
    icon: '🧭',
    tagline: "Scope, tasks, risks & RACI",
    description: "Run a project with real project-management tools: goal and scope (in/out), a task board, milestones, a risk register with a probability × impact matrix, a RACI matrix and an automatic health check (🟢🟡🔴, SPI). Templates for a ServiceNow implementation, an Azure migration and a study project.",
    howTo: [
      "+ New project – start from a template or blank.",
      "🗂 move tasks To do → Doing → Done; ⚠️ add risks with a response.",
      "👥 fill the RACI matrix – each task needs exactly one A."
    ],
    status: 'ready',
    path: 'cards/projects/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#0b7285',
    files: ['cards/projects/index.html', 'pj-app.js', 'projects.css']
  },
  {
    id: 'career',
    name: "Jobs & CV",
    icon: '💼',
    tagline: "Applications and a printable CV",
    description: "Track job applications from saved to offer, with contacts, interview dates and follow-ups that are due. Keep your CV in one place – your passed certifications are added from the Certifications card – and print it or save it as a PDF.",
    howTo: [
      "+ Application: role, company, status, next step.",
      "⏰ follow-ups that are due float to the top; 🎤 practise in Interview trainer.",
      "📄 CV: fill it once, then 🖨 Print / save as PDF."
    ],
    status: 'ready',
    path: 'cards/career/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#364fc7',
    files: ['cards/career/index.html', 'cv-app.js', 'career.css']
  },
  {
    id: 'meals',
    name: "Meals & shopping",
    icon: '🍽️',
    tagline: "Week menu and a shared shopping list",
    description: "Plan lunch and dinner for the week from your recipes, turn the week into a shopping list with one tap, and tick items off in the shop – synced to your phone. Starter recipes included.",
    howTo: [
      "🗓 pick meals for each day.",
      "🛒 “Add the week’s ingredients” fills the shopping list.",
      "Tick items off in the shop; 🧹 clear ticked."
    ],
    status: 'ready',
    path: 'cards/meals/index.html',
    category: 'Life',
    version: '1.0',
    added: '2026-12-06',
    accent: '#e8590c',
    files: ['cards/meals/index.html', 'ml-app.js', 'meals.css']
  },
  {
    id: 'meds',
    name: "Medicine & supplements",
    icon: '💊',
    tagline: "Doses, streaks and refills",
    description: "What you take, how much and when: tick off each dose, see a streak and the last 14 days, a refill warning when about a week is left, and optional reminders at each time. A tracker only – no medical advice.",
    howTo: [
      "+ Add: name, dose, times and days.",
      "Tap a dose to tick it off.",
      "🔔 turn on reminders (Reminders card helper)."
    ],
    status: 'ready',
    path: 'cards/meds/index.html',
    category: 'Health',
    version: '1.0',
    added: '2026-12-06',
    accent: '#12b886',
    files: ['cards/meds/index.html', 'md-app.js', 'meds.css']
  },
  {
    id: 'breathe',
    name: "Breathe & stress",
    icon: '🫁',
    tagline: "Guided breathing, calmer mind",
    description: "Guided breathing with an animated circle – box breathing, 4-7-8, calm 4-6 or energise – for 1, 3 or 5 minutes, with a stress check before and after so you see what helps.",
    howTo: [
      "Choose an exercise and the length.",
      "Rate your stress, press ▶ and follow the circle.",
      "Rate again afterwards – the history shows the effect."
    ],
    status: 'ready',
    path: 'cards/breathe/index.html',
    category: 'Health',
    version: '1.0',
    added: '2026-12-06',
    accent: '#15aabf',
    files: ['cards/breathe/index.html', 'br-app.js', 'breathe.css']
  },
  {
    id: 'home',
    name: "Home & documents",
    icon: '🏠',
    tagline: "Warranties and expiry dates",
    description: "Things you own with purchase date, price and warranty, and documents with an expiry date (passport, driving licence, insurance, cards). Reminders 30 and 7 days before. Only names and dates – never document numbers. CSV export for insurance.",
    howTo: [
      "+ Thing or + Document.",
      "⏳ Expiring shows the next 12 months.",
      "🔔 reminders through the Reminders card."
    ],
    status: 'ready',
    path: 'cards/home/index.html',
    category: 'Life',
    version: '1.0',
    added: '2026-12-06',
    accent: '#5c7cfa',
    files: ['cards/home/index.html', 'hm-app.js', 'home.css']
  },
  {
    id: 'car',
    name: "Vehicle log",
    icon: '🚗',
    tagline: "Service, EU-kontroll, fuel and costs",
    description: "Log services, EU-kontroll (PKK), tyre changes, fuel and repairs per vehicle. Coming up shows the next checks with reminders, costs per year and kind, and fuel use in l/100 km.",
    howTo: [
      "+ Vehicle, then + Log entry.",
      "After a service or PKK, add the next one to Coming up.",
      "💰 see costs and fuel use."
    ],
    status: 'ready',
    path: 'cards/car/index.html',
    category: 'Life',
    version: '1.0',
    added: '2026-12-06',
    accent: '#1971c2',
    files: ['cards/car/index.html', 'car-app.js', 'car.css']
  },
  {
    id: 'chores',
    name: "Chores & plants",
    icon: '🧹',
    tagline: "What needs doing at home",
    description: "Recurring home tasks and plant watering, sorted by what is due. Tick off to reschedule, snooze a day, starter chores included.",
    howTo: [
      "Add chores (or the common ones) with how often.",
      "✓ / 💧 when done – it comes back after the interval.",
      "🌱 Plants have their own tab."
    ],
    status: 'ready',
    path: 'cards/chores/index.html',
    category: 'Life',
    version: '1.0',
    added: '2026-12-06',
    accent: '#2f9e44',
    files: ['cards/chores/index.html', 'ch-app.js', 'chores.css']
  },
  {
    id: 'routines',
    name: "Routines",
    icon: '☀️',
    tagline: "Morning, evening & phone-free",
    description: "Morning, evening and study-start checklists you run step by step with a timer per step, with streaks. 📵 Phone-free pact: choose a daily block and check in honestly each day.",
    howTo: [
      "Add the starter routines or make your own.",
      "▶ Start – ✓ each step, the timer helps.",
      "📵 set your phone-free time and answer once a day."
    ],
    status: 'ready',
    path: 'cards/routines/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-06',
    accent: '#f59f00',
    files: ['cards/routines/index.html', 'rt-app.js', 'routines.css']
  },
  {
    id: 'couple',
    name: "Couple space",
    icon: '💞',
    tagline: "You two, any distance",
    description: "The start of the Couple extensions: connect with your partner – they only need this site and a one-time code, no GitHub. 💗 Send a heart, hug or good-night they feel as floating hearts, see the visit countdown, who is online and the rivalry scoreboard.",
    howTo: [
      "Owner: set up the Couple helper once (private docs: couple-helper.md), then connect with the helper address and owner key.",
      "Press 💌 Invite partner and send the link and the code.",
      "Your partner opens the link, types the code and a name – done."
    ],
    status: 'ready',
    path: 'cards/couple/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-06',
    accent: '#e64980',
    files: ['cards/couple/index.html', 'cp-app.js', 'couple.css', 'assets/couple.js', 'assets/couple.css']
  },
  {
    id: 'memoryjar',
    name: "Memory jar",
    icon: '🫙',
    tagline: "Your memories in one shared jar",
    description: "Both of you drop memories into one jar – a few lines, the date and a photo. Shake the jar for a random memory, see what happened on this day in earlier years and heart each other’s memories.",
    howTo: [
      "Tap ＋ Add a memory (a photo is optional).",
      "Tap the jar to pull out a random memory.",
      "Filter mine / theirs / photos."
    ],
    status: 'ready',
    path: 'cards/memoryjar/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-06',
    accent: '#f08c00',
    files: ['cards/memoryjar/index.html', 'mj-app.js', 'memoryjar.css']
  },
  {
    id: 'datenight',
    name: "Date night",
    icon: '💌',
    tagline: "A date challenge every week",
    description: "One long-distance date challenge a week: cook the same dinner, a movie night, the same sky, snail mail … Both tick it off with a note or photo and keep your weekly streak going. 40 PG cards, two shuffles a week.",
    howTo: [
      "Draw this week’s card.",
      "Do it together, then both tap ✓ We did it!",
      "See your streak and your earlier date nights."
    ],
    status: 'ready',
    path: 'cards/datenight/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-06',
    accent: '#d6336c',
    files: ['cards/datenight/index.html', 'dn-data.js', 'dn-app.js', 'datenight.css']
  },
  {
    id: 'couplegames',
    name: "Couple games",
    icon: '🎲',
    tagline: "Turn-based games for two",
    description: "Play at your own pace across any distance: Connect Four, How well do you know me?, Battleship, Word duel and Draw & guess. The helper checks every move and never shows secrets (ships, answers, words). Every game counts on your rivalry scoreboard.",
    howTo: [
      "Pick a game under ＋ New game.",
      "Make your move – your partner sees it at once.",
      "Your turn games are listed at the top."
    ],
    status: 'ready',
    path: 'cards/couplegames/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-06',
    accent: '#1c7ed6',
    files: ['cards/couplegames/index.html', 'cg-data.js', 'cg-app.js', 'couplegames.css']
  },
  {
    id: 'coupleduel',
    name: "Live duel",
    icon: '⚡',
    tagline: "Play live at the same time",
    description: "Live games for two: Speed trivia (first right answer scores) and Reaction duel (wait for GO, tap fastest). Both screens update at the same moment.",
    howTo: [
      "Open a game – your partner gets the invite.",
      "Both press Ready.",
      "Play the rounds; the winner gets +1 on the scoreboard."
    ],
    status: 'ready',
    path: 'cards/coupleduel/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-06',
    accent: '#f59f00',
    files: ['cards/coupleduel/index.html', 'du-app.js', 'coupleduel.css']
  },
  {
    id: 'convo',
    name: "Conversation partner",
    icon: '🗣️',
    tagline: "Role-play in 6 languages",
    description: "Short everyday conversations in Norwegian, French, German, Japanese, Chinese and Tamil – at the café, meeting someone, asking the way, talking about the weekend. Beginner: read, hear and pick the answer. Intermediate: listen first. Fluent: say or type your own answer and compare with a natural one.",
    howTo: [
      "Pick a language and a level.",
      "Choose a scene – the partner speaks.",
      "Answer; climb a level when you score 80 %+."
    ],
    status: 'ready',
    path: 'cards/convo/index.html',
    category: 'Learning',
    version: '1.0',
    added: '2026-12-07',
    accent: '#12b886',
    files: ['cards/convo/index.html', 'cv-data.js', 'cv-app.js', 'convo.css']
  },
  {
    id: 'meetings',
    name: "Meeting notes",
    icon: '📝',
    tagline: "Agenda, notes, decisions, actions",
    description: "Notes for every meeting from a template (1:1, stand-up, project status, retro, workshop): tick off the agenda, write notes, record decisions and action items with owner and due date. Send actions to your Quick capture inbox, put the meeting in the Calendar or copy a summary for e-mail.",
    howTo: [
      "＋ New from a template.",
      "Fill in agenda, notes, decisions and actions.",
      "📥 Actions → Inbox or 📋 Copy summary."
    ],
    status: 'ready',
    path: 'cards/meetings/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-07',
    accent: '#4263eb',
    files: ['cards/meetings/index.html', 'mt-app.js', 'meetings.css']
  },
  {
    id: 'nudges',
    name: "Water & posture",
    icon: '💧',
    tagline: "Gentle nudges, daily water goal",
    description: "Gentle reminders through your reminder helper: a glass of water every hour or two and a posture check while you work, between the times you choose. Track today’s glasses towards your goal (shared with Fitness) and tick off posture breaks – with a stretch idea every time.",
    howTo: [
      "Turn on 💧 Water and/or 🧍 Posture and pick how often.",
      "Tap + glass when you drink.",
      "Tap ✓ when you sat up or stretched."
    ],
    status: 'ready',
    path: 'cards/nudges/index.html',
    category: 'Health',
    version: '1.0',
    added: '2026-12-07',
    accent: '#1c7ed6',
    files: ['cards/nudges/index.html', 'nd-app.js', 'nudges.css']
  },
  {
    id: 'trivia',
    name: "Trivia packs",
    icon: '🧠',
    tagline: "Themed quizzes – solo or duel",
    description: "Quiz packs about Norway, movies, cloud & IT, science, geography and music – or make your own. Play solo against the clock for a high score, or play a pack live against your partner in ⚡ Live duel.",
    howTo: [
      "Pick a pack.",
      "▶ Solo for a high score, ⚡ Duel to play your partner live.",
      "＋ Make your own pack."
    ],
    status: 'ready',
    path: 'cards/trivia/index.html',
    category: 'Fun',
    version: '1.0',
    added: '2026-12-07',
    accent: '#7048e8',
    files: ['cards/trivia/index.html', 'tv-data.js', 'tv-app.js', 'trivia.css']
  },
  {
    id: 'profiles',
    name: "Profiles",
    icon: '👤',
    tagline: "One device, several people",
    description: "Share a phone or PC: every person gets their own Cardex – own extensions, progress, settings and their own GitHub sync. Switch from here or from the emoji in the main page navbar.",
    howTo: [
      "＋ Add a person (name + emoji).",
      "Switch ▶ – Cardex reloads with their data.",
      "Each person sets up their own sync."
    ],
    status: 'ready',
    path: 'cards/profiles/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-07',
    accent: '#868e96',
    files: ['cards/profiles/index.html', 'pf-app.js', 'profiles.css', 'assets/profiles.js']
  },
  {
    id: 'dailyq',
    name: "Daily question",
    icon: '❔',
    tagline: "One question a day for you two",
    description: "A new question every day for the two of you. Write your answer – your partner’s answer stays locked until you have answered too. Keep a streak of days you both answered and look back at earlier answers.",
    howTo: [
      "Read today’s question.",
      "Write your answer.",
      "See your partner’s answer once you have both answered."
    ],
    status: 'ready',
    path: 'cards/dailyq/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-07',
    accent: '#e64980',
    files: ['cards/dailyq/index.html', 'dq-data.js', 'dq-app.js', 'dailyq.css']
  },
  {
    id: 'visit',
    name: "Visit countdown",
    icon: '✈️',
    tagline: "Days until you meet again",
    description: "The next time you meet: date, place and a live countdown to the second – plus a shared list of what you will do together. Shown on the Couple space too.",
    howTo: [
      "📅 Set the visit (date and place).",
      "Watch the countdown together.",
      "Add plans and tick them off when you are together."
    ],
    status: 'ready',
    path: 'cards/visit/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-07',
    accent: '#f76707',
    files: ['cards/visit/index.html', 'vi-app.js', 'visit.css']
  },
  {
    id: 'watchlist',
    name: "Watch-list",
    icon: '🍿',
    tagline: "Movies & series to watch together",
    description: "A shared list of movies and series for your date nights. Vote for the ones you want – titles you both want float to the top – let 🎲 pick for tonight, and rate what you watched.",
    howTo: [
      "＋ Add a title.",
      "👍 Vote – both votes = 💞.",
      "🎲 Pick for tonight, then ✓ and rate it."
    ],
    status: 'ready',
    path: 'cards/watchlist/index.html',
    category: 'Couple',
    version: '1.0',
    added: '2026-12-07',
    accent: '#f03e3e',
    files: ['cards/watchlist/index.html', 'wl-app.js', 'watchlist.css']
  },
  {
    id: 'phonecheck',
    name: "Number check",
    icon: '📞',
    tagline: "Is this number a person or a scam?",
    description: "Check a Norwegian or UK phone number that called or texted you: mobile, landline, freephone, premium rate or a personal 070 number, whether it is valid, and typical scam signs (wangiri “one ring”, spoofing, premium lines). Optional online check with your own free Veriphone key (valid, carrier, line type), quick look-ups on 1881, Telefonterror, Who-called and Tellows – and your own synced list of numbers marked OK or scam.",
    howTo: [
      "Paste or type the number and press Check.",
      "Read what kind of number it is and the risk tips – or tap a look-up site.",
      "Mark it ✅ OK or ⚠️ Scam so you recognise it next time."
    ],
    status: 'ready',
    path: 'cards/phonecheck/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#0ca678',
    files: ['cards/phonecheck/index.html', 'pc-rules.js', 'pc-app.js', 'phonecheck.css']
  },
  {
    id: 'security',
    name: "Security check",
    icon: '🛡',
    tagline: "Is this version safe – and ready to go live?",
    description: "Security maintenance for Cardex: checks every published page and script of the current version (Content Security Policy, secrets in the code, library integrity, unsafe HTML, HTTPS, app manifest and icons, privacy policy, accessibility basics, keys on this device), a go-live checklist for a domain or an app (GDPR, cookies, Apple App Store, Google Play, security headers, WCAG) and a PDF report whenever you want it. Guidance, not legal advice.",
    howTo: [
      "Press ▶ Run the check.",
      "Open each finding to see why it matters and how to fix it.",
      "Tick the go-live checklist and press 📄 Download PDF report."
    ],
    status: 'ready',
    path: 'cards/security/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#2f9e44',
    files: ['cards/security/index.html', 'sc-checks.js', 'sc-app.js', 'security.css']
  },
  {
    id: 'privacy',
    name: "Privacy policy",
    icon: '🔐',
    tagline: "What Cardex stores, where – and how to delete it",
    description: "Cardex's privacy policy in plain words: what is kept on your device, what goes to your own GitHub repository or the helpers, which outside services get data and only when, cookies (none), your rights and how to delete or export everything. Shows what is stored on this device and prints as a PDF. Its address can be used as the privacy policy URL for app stores.",
    howTo: [
      "Read the short version at the top.",
      "Press 🧮 What is on this device to see what this browser keeps.",
      "Press 🖨 to print or save it as a PDF."
    ],
    status: 'ready',
    path: 'cards/privacy/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#1971c2',
    files: ['cards/privacy/index.html', 'pv-data.js', 'pv-app.js', 'privacy.css']
  },
  {
    id: 'libraries',
    name: "Library updates",
    icon: '📦',
    tagline: "Are our code libraries safe and up to date?",
    description: "Checks the open-source libraries Cardex ships (JSZip, pdf-lib, marked, PDF.js): that our copies are untouched (SHA-256 fingerprint), whether the version has known security holes (OSV.dev) and whether a newer version exists (npm). Only library names and versions are sent. The result goes into 🛡 Security check.",
    howTo: [
      "Press ▶ Check the libraries.",
      "Fix anything marked ❌ first, then ⬆ updates when convenient.",
      "Run it again now and then – 🛡 Security check reminds you after 30 days."
    ],
    status: 'ready',
    path: 'cards/libraries/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#e8590c',
    files: ['cards/libraries/index.html', 'lb-data.js', 'lb-app.js', 'libraries.css']
  },
  {
    id: 'releases',
    name: "Release notes",
    icon: '🧾',
    tagline: "What's new in Cardex",
    description: "Every Cardex version with what changed, newest first. After an update the main page shows a short “What's new” note once; tap it to read everything here.",
    howTo: [
      "Open it to see what changed.",
      "The newest version is marked NEW until you have seen it."
    ],
    status: 'ready',
    path: 'cards/releases/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#7048e8',
    files: ['cards/releases/index.html', '../../assets/releases.js', 'rn-app.js', 'releases.css']
  },
  {
    id: 'settings',
    name: "Settings & site monitor",
    icon: '⚙️',
    tagline: "Traffic, uptime, speed, logs and commands",
    description: "How Cardex is doing: live check (response time, CDN node, GitHub and Cloudflare status, helpers), uptime and downtime over 7 days (the Reminder helper checks the site every 15 minutes), speed in your browser (LCP, TTFB, CLS), script errors, sync and deploy logs, open issues, GitHub repository traffic (optional token), recommended terminal commands plus your own, and app settings with 🔄 Update now.",
    howTo: [
      "Start on 📊 Overview and press ↻ Check now.",
      "⏱ Uptime needs the Reminder helper (redeploy it once with the new version).",
      "💻 Commands: copy a command into a terminal, or add your own."
    ],
    status: 'ready',
    path: 'cards/settings/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#495057',
    files: ['cards/settings/index.html', 'st-data.js', 'st-app.js', 'settings.css']
  },
  {
    id: 'vault',
    name: "Key vault",
    icon: '🔐',
    tagline: "Every key on this device – masked, dated, under control",
    description: "One place for the access keys Cardex keeps on this device (GitHub Sync, helpers, Couple space, Veriphone, movie keys, Library helper, traffic token): shown masked only, with their age and a reminder when it is time to make a new one, links to change or cancel them at the service, and ✕ remove. Optional passphrase lock (ECDH + AES-GCM) with auto-lock. Keys are never synced or put in backups.",
    howTo: [
      "See which keys are on this device.",
      "Use ↗ to make a new key at the service when 🔁 says so.",
      "Optional: turn on the passphrase lock and choose an auto-lock time."
    ],
    status: 'ready',
    path: 'cards/vault/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#5f3dc4',
    files: ['cards/vault/index.html', 'vt-data.js', 'vt-lock.js', 'vt-app.js', 'vault.css']
  },
  {
    id: 'golive',
    name: "Go-live helper",
    icon: '🌐',
    tagline: "Your own domain, with proper security headers",
    description: "Step by step from GitHub Pages to your own domain on Cloudflare Pages (free), with the security headers GitHub Pages cannot send (public/_headers: HSTS, frame protection, nosniff, Referrer- and Permissions-Policy). Checks the headers and security.txt of the site you are on, and makes a fresh security.txt.",
    howTo: [
      "Press 🔎 Check this site.",
      "Follow the steps and tick them off.",
      "Check again on the new address – all headers should be ✅."
    ],
    status: 'ready',
    path: 'cards/golive/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#1098ad',
    files: ['cards/golive/index.html', 'gl-app.js', 'golive.css']
  },
  {
    id: 'install',
    name: "Install check",
    icon: '📲',
    tagline: "Can Cardex be installed here – and how would it look?",
    description: "Checks that Cardex can be installed as an app on this device (HTTPS, manifest, icons at the right size, maskable icon, screenshots, shortcuts, offline), offers 📲 Install now where the browser allows it or shows the steps (iPhone: Share → Add to Home Screen), previews the Home Screen icon and a store listing, and explains the way into Google Play, Microsoft Store and the App Store.",
    howTo: [
      "Press 🔎 Check if it can be installed.",
      "Install with the button or the steps shown.",
      "Look at the previews before going to the app stores."
    ],
    status: 'ready',
    path: 'cards/install/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#0b7285',
    files: ['cards/install/index.html', 'ia-app.js', 'install.css']
  },
  {
    id: 'scam',
    name: "Scam inbox",
    icon: '🕵️',
    tagline: "Paste a message – is it a scam?",
    description: "Paste an SMS, e-mail or chat message and see the warning signs: requests for codes or BankID, gift cards or crypto, urgency, threats, parcel fees, prizes, “hi mum, new number”, look-alike links (fake DNB, Posten, Vipps, Royal Mail, HMRC …) and risky phone numbers. Verdict with every reason, what to do and where to report it in Norway and the UK. Checked on this device only.",
    howTo: [
      "Paste the message and press 🔍 Check.",
      "Read the reasons – never tap links in a suspicious message.",
      "Report it with the links shown."
    ],
    status: 'ready',
    path: 'cards/scam/index.html',
    category: 'Tools',
    version: '1.0',
    added: '2026-12-08',
    accent: '#c92a2a',
    files: ['cards/scam/index.html', 'sc-rules.js', 'sc-app.js', 'scam.css']
  },
  {
    id: 'digest',
    name: "Weekly digest",
    icon: '📊',
    tagline: "Your week across Cardex, at a glance",
    description: "How your week went compared with the week before: XP and where it came from, study time, focus sessions, quizzes and average score, habit ticks, sleep, pages read and active days, with XP per day. Browse earlier weeks and get an optional weekly reminder through 🔔 Reminders.",
    howTo: [
      "Open it on Sunday (or any day) to see the week.",
      "Use ‹ › to compare earlier weeks.",
      "Turn on the weekly reminder at the bottom."
    ],
    status: 'ready',
    path: 'cards/digest/index.html',
    category: 'Productivity',
    version: '1.0',
    added: '2026-12-08',
    accent: '#4263eb',
    files: ['cards/digest/index.html', 'dg-app.js', 'digest.css']
  }
];
