/*
 * lg-skills-no.js – Norwegian reading texts and writing tasks (A1–B2) for the Languages card.
 *   read[level]  = texts: { id, title, text, words: [[word, meaning]], q: [{ q, o: [options], a: right index }] }
 *   write[level] = tasks:
 *     order      { t:'order', s: sentence, en }            tap the words in the right order
 *     translate  { t:'translate', en, a: [accepted answers] }
 *     fill       { t:'fill', s: 'with ___', o: [options], a: index, en }
 *     free       { t:'free', prompt, model, keys: [words to use], min: words }   write freely, compare with a model
 */
window.LANGS = window.LANGS || {};
Object.assign(LANGS.no, {
  read: {
    A1: [
      { id: 'anna', title: 'Anna', text: 'Hei! Jeg heter Anna. Jeg er tjueåtte år gammel. Jeg bor i Oslo. Jeg har en katt. Katten heter Max. Hver morgen drikker jeg kaffe og spiser brød med ost. Jeg jobber på en skole.',
        words: [['år gammel', 'years old'], ['hver morgen', 'every morning'], ['jobber', 'work(s)']],
        q: [{ q: 'Where does Anna live?', o: ['Bergen', 'Oslo', 'Tromsø'], a: 1 }, { q: 'What is the cat called?', o: ['Max', 'Anna', 'Ost'], a: 0 }, { q: 'Where does Anna work?', o: ['In a shop', 'At a hospital', 'At a school'], a: 2 }] }
    ],
    A2: [
      { id: 'helg', title: 'I helgen', text: 'På lørdag sto jeg opp klokka ni. Det var sol, så jeg gikk en lang tur i skogen med en venn. Etterpå spiste vi lunsj på en kafé. På søndag var det regn. Jeg ble hjemme, leste en bok og ringte mamma. Om kvelden lagde jeg middag: fisk med poteter.',
        words: [['sto opp', 'got up'], ['skogen', 'the forest'], ['etterpå', 'afterwards'], ['ble hjemme', 'stayed at home'], ['lagde', 'made']],
        q: [{ q: 'What was the weather on Saturday?', o: ['Sunny', 'Rainy', 'Snowy'], a: 0 }, { q: 'What did they do after the walk?', o: ['Went home', 'Had lunch at a café', 'Went swimming'], a: 1 }, { q: 'What was for dinner on Sunday?', o: ['Pizza', 'Fish with potatoes', 'Soup'], a: 1 }] },
      { id: 'butikk', title: 'På butikken', text: 'Lars går i butikken etter jobb. Han trenger melk, egg og brød. Brødet er dyrt i dag, så han kjøper knekkebrød i stedet. I kassa spør han: «Kan jeg betale med kort?» Kassereren svarer: «Ja, selvfølgelig.»',
        words: [['trenger', 'needs'], ['dyrt', 'expensive'], ['i stedet', 'instead'], ['kassa', 'the checkout'], ['selvfølgelig', 'of course']],
        q: [{ q: 'When does Lars go to the shop?', o: ['Before work', 'After work', 'At lunch'], a: 1 }, { q: 'Why doesn’t he buy bread?', o: ['It is expensive', 'It is sold out', 'He forgot'], a: 0 }, { q: 'How does he pay?', o: ['Cash', 'By card', 'With Vipps'], a: 1 }] }
    ],
    B1: [
      { id: 'jobbdag', title: 'En vanlig arbeidsdag', text: 'Sara jobber som IT-konsulent i Bergen. Hun begynner vanligvis klokka åtte, men i går kom hun litt for sent fordi bussen var forsinket. Først leste hun e-poster, og så hadde hun et møte med en kunde. Kunden ville endre prosjektet, så Sara måtte lage en ny plan. Etter lunsj jobbet hun hjemmefra resten av dagen. Hun synes det er fint å kunne jobbe fleksibelt.',
        words: [['vanligvis', 'usually'], ['forsinket', 'delayed'], ['en kunde', 'a customer'], ['endre', 'change'], ['hjemmefra', 'from home'], ['fleksibelt', 'flexibly']],
        q: [{ q: 'Hvorfor kom Sara for sent?', o: ['Hun forsov seg', 'Bussen var forsinket', 'Hun var syk'], a: 1 }, { q: 'Hva ville kunden?', o: ['Endre prosjektet', 'Avslutte prosjektet', 'Ha et nytt møte'], a: 0 }, { q: 'Hva synes Sara om å jobbe fleksibelt?', o: ['Det er vanskelig', 'Det er fint', 'Hun liker det ikke'], a: 1 }] },
      { id: 'lege', title: 'Hos legen', text: 'Ahmed har hatt vondt i halsen i tre dager. Han ringte legekontoret og fikk time i dag. Legen spurte om han hadde feber. «Ja, litt i går kveld», svarte Ahmed. Legen sa at det sannsynligvis er et virus, og at han burde hvile og drikke mye vann. Hvis det ikke blir bedre om en uke, skal han komme tilbake.',
        words: [['halsen', 'the throat'], ['fikk time', 'got an appointment'], ['sannsynligvis', 'probably'], ['burde', 'should'], ['tilbake', 'back']],
        q: [{ q: 'Hvor lenge har Ahmed hatt vondt i halsen?', o: ['En dag', 'Tre dager', 'En uke'], a: 1 }, { q: 'Hva tror legen det er?', o: ['Et virus', 'Allergi', 'Ingenting'], a: 0 }, { q: 'Når skal han komme tilbake?', o: ['I morgen', 'Hvis det ikke blir bedre om en uke', 'Aldri'], a: 1 }] }
    ],
    B2: [
      { id: 'friluft', title: 'Friluftsliv', text: 'For mange nordmenn er friluftsliv en viktig del av livet. Allemannsretten gir alle lov til å gå tur, telte og plukke bær i naturen, også på privat grunn, så lenge man viser hensyn. Om vinteren drar mange på hytta for å gå på ski, mens sommeren er tid for fjellturer og bading. Forskning tyder på at tid i naturen reduserer stress og gir bedre søvn. Likevel er det en utfordring at stadig flere barn tilbringer mer tid foran skjermen enn ute.',
        words: [['allemannsretten', 'the right to roam'], ['telte', 'to camp in a tent'], ['viser hensyn', 'show consideration'], ['tyder på', 'suggests'], ['en utfordring', 'a challenge'], ['tilbringer', 'spend (time)']],
        q: [{ q: 'Hva gir allemannsretten lov til?', o: ['Å bygge hytter overalt', 'Å gå tur og telte i naturen', 'Å jakte uten lov'], a: 1 }, { q: 'Hva tyder forskning på?', o: ['Natur reduserer stress', 'Ski er farlig', 'Barn sover for mye'], a: 0 }, { q: 'Hva er utfordringen?', o: ['For få hytter', 'Barn er mer foran skjermen', 'For mye snø'], a: 1 }] },
      { id: 'dugnad', title: 'Dugnad', text: 'Dugnad er et ord mange mener beskriver noe typisk norsk: naboer, foreldre eller kolleger som jobber sammen frivillig for fellesskapet. Det kan være å rydde i borettslaget om våren, male klubbhuset til fotballaget eller selge vafler på en skoleavslutning. Kritikere hevder at dugnad kan føles som press, særlig for travle familier. Andre mener at nettopp dugnaden skaper tillit og bygger sterke lokalsamfunn.',
        words: [['frivillig', 'voluntarily'], ['fellesskapet', 'the community'], ['borettslaget', 'the housing cooperative'], ['hevder', 'claim'], ['tillit', 'trust']],
        q: [{ q: 'Hva er en dugnad?', o: ['Betalt arbeid', 'Frivillig arbeid for fellesskapet', 'En fest'], a: 1 }, { q: 'Hva sier kritikerne?', o: ['Det kan føles som press', 'Det er for dyrt', 'Det er ulovlig'], a: 0 }, { q: 'Hva mener andre at dugnad skaper?', o: ['Konflikter', 'Tillit', 'Mer fritid'], a: 1 }] }
    ]
  },
  write: {
    A1: [
      { t: 'order', s: 'Jeg bor i Norge', en: 'I live in Norway' }, { t: 'order', s: 'Hva heter du', en: 'What is your name?' },
      { t: 'fill', s: 'Jeg ___ kaffe hver morgen.', o: ['drikker', 'spiser', 'bor'], a: 0, en: 'I drink coffee every morning.' },
      { t: 'fill', s: 'Hun ___ Anna.', o: ['heter', 'har', 'er fra'], a: 0, en: 'Her name is Anna.' },
      { t: 'translate', en: 'Thank you very much', a: ['tusen takk'] }, { t: 'translate', en: 'I speak a little Norwegian', a: ['jeg snakker litt norsk'] },
      { t: 'free', prompt: 'Skriv 3 setninger om deg selv: navn, hvor du bor, og noe du liker. (Write 3 sentences about yourself.)', model: 'Jeg heter Buell. Jeg bor i Norge. Jeg liker kaffe og bøker.', keys: ['jeg', 'heter', 'bor'], min: 8 }
    ],
    A2: [
      { t: 'order', s: 'I går spiste jeg fisk', en: 'Yesterday I ate fish' }, { t: 'order', s: 'Kan jeg betale med kort', en: 'Can I pay by card?' },
      { t: 'fill', s: 'På søndag ___ jeg hjemme.', o: ['ble', 'blir', 'bli'], a: 0, en: 'On Sunday I stayed at home.' },
      { t: 'fill', s: 'Hvor mye ___ det?', o: ['koster', 'kjøper', 'trenger'], a: 0, en: 'How much does it cost?' },
      { t: 'translate', en: 'I don’t understand', a: ['jeg forstår ikke', 'jeg skjønner ikke'] }, { t: 'translate', en: 'Can you speak more slowly?', a: ['kan du snakke saktere', 'kan du snakke litt saktere'] },
      { t: 'free', prompt: 'Hva gjorde du i helgen? Skriv 4 setninger. (What did you do at the weekend?)', model: 'På lørdag gikk jeg tur. Etterpå spiste jeg lunsj med en venn. På søndag ble jeg hjemme. Jeg leste en bok.', keys: ['på lørdag', 'på søndag'], min: 15 }
    ],
    B1: [
      { t: 'order', s: 'Jeg synes at det er viktig å lære språk', en: 'I think it is important to learn languages' },
      { t: 'order', s: 'Jeg kom for sent fordi bussen var forsinket', en: 'I was late because the bus was delayed' },
      { t: 'fill', s: 'I går ___ jeg på jobb til klokka fem.', o: ['var', 'er', 'har vært'], a: 0, en: 'Yesterday I was at work until five.' },
      { t: 'fill', s: 'Jeg vet ikke om han ___ i dag.', o: ['kommer', 'kommer ikke han', 'kom han'], a: 0, en: 'I don’t know if he is coming today.' },
      { t: 'translate', en: 'I have a headache', a: ['jeg har vondt i hodet', 'jeg har hodepine'] }, { t: 'translate', en: 'I agree with you', a: ['jeg er enig med deg'] },
      { t: 'free', prompt: 'Skriv en kort e-post til en venn om din siste ferie (ca. 50 ord). Bruk fortid.', model: 'Hei Kari! Takk for sist. I sommer var jeg i Tromsø i en uke. Vi gikk på fjellet og så midnattssola. Maten var god, men det var ganske dyrt. Jeg synes Nord-Norge er fantastisk! Hvordan var ferien din? Hilsen Buell', keys: ['var', 'synes'], min: 35 }
    ],
    B2: [
      { t: 'order', s: 'Selv om det regnet bestemte vi oss for å gå på tur', en: 'Even though it rained, we decided to go for a walk' },
      { t: 'fill', s: 'Prosjektet ble ___ av ledelsen i går.', o: ['godkjent', 'godkjenne', 'godkjenner'], a: 0, en: 'The project was approved by management yesterday.' },
      { t: 'fill', s: '___ forsinkelsen, og takk for tålmodigheten.', o: ['Beklager', 'Gratulerer', 'Velkommen'], a: 0, en: 'Sorry for the delay, and thank you for your patience.' },
      { t: 'translate', en: 'I look forward to hearing from you', a: ['jeg ser fram til å høre fra deg', 'jeg ser frem til å høre fra deg'] },
      { t: 'translate', en: 'Unfortunately, I cannot attend the meeting', a: ['dessverre kan jeg ikke delta på møtet', 'dessverre kan jeg ikke komme på møtet'] },
      { t: 'free', prompt: 'Er hjemmekontor bra eller dårlig? Skriv en kort argumenterende tekst (ca. 80 ord) med «på den ene siden» og «på den andre siden».', model: 'Hjemmekontor har blitt vanlig. På den ene siden sparer man tid fordi man slipper å reise til jobben, og mange kan konsentrere seg bedre hjemme. På den andre siden kan det bli ensomt, og det er vanskeligere å samarbeide spontant med kolleger. Etter min mening er en blanding best: noen dager hjemme og noen dager på kontoret. Da får man både ro og fellesskap.', keys: ['på den ene siden', 'på den andre siden'], min: 60 }
    ]
  }
});
