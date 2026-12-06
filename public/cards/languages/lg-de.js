/*
 * lg-de.js – German (Deutsch) course for the Languages card: A1 + A2 lessons (alphabet & sounds,
 * words, grammar), reading and writing; B1–C2 list their topics (built step by step).
 * Format: see lg-no.js / lg-skills-no.js. Voice: de-DE.
 */
window.LANGS = window.LANGS || {};
LANGS.de = {
  id: 'de', name: 'German', native: 'Deutsch', flag: '🇩🇪', tts: 'de-DE',
  levels: [
    { id: 'A1', name: 'Beginner', units: [
      { id: 'alphabet', icon: '🔤', title: 'Alphabet & sounds', tip: 'German is written almost as it sounds. Nouns always start with a capital letter: der Tisch, die Stadt.', items: [
        ['ä', 'like “e” in “bed” (Mädchen – girl)'], ['ö', 'say “e” with rounded lips (schön – beautiful)'], ['ü', 'say “ee” with rounded lips (über – over)'], ['ß', 'a sharp “s” (Straße – street)'], ['ei', 'like “eye” (mein – my)'], ['ie', 'like “ee” (Liebe – love)'],
        ['eu / äu', 'like “oy” (heute – today, Häuser – houses)'], ['ch', 'soft hiss after e/i (ich), throaty after a/o/u (Bach)'], ['sch', 'like “sh” (Schule – school)'], ['w', 'like English “v” (Wasser – water)'], ['v', 'usually like “f” (Vater – father)'], ['z', 'like “ts” (Zeit – time)']] },
      { id: 'greet', icon: '👋', title: 'Greetings', tip: 'Use “Sie” (formal you) with strangers and at work, “du” with friends and family.', items: [
        ['Hallo', 'Hello'], ['Guten Morgen', 'Good morning'], ['Guten Tag', 'Good day / hello'], ['Guten Abend', 'Good evening'], ['Tschüss', 'Bye'], ['Auf Wiedersehen', 'Goodbye (formal)'], ['Danke', 'Thank you'], ['Bitte', 'Please / you’re welcome'], ['Ja', 'Yes'], ['Nein', 'No'], ['Entschuldigung', 'Excuse me / sorry']] },
      { id: 'intro', icon: '🙋', title: 'About me', tip: '“Ich” sounds like “ish” with a soft hiss.', items: [
        ['Wie heißt du?', 'What is your name?'], ['Ich heiße …', 'My name is …'], ['Wie geht’s?', 'How are you?'], ['Gut, danke.', 'Fine, thanks.'], ['Woher kommst du?', 'Where are you from?'], ['Ich komme aus Norwegen.', 'I come from Norway.'],
        ['Ich wohne in …', 'I live in …'], ['Ich spreche ein bisschen Deutsch.', 'I speak a little German.'], ['Ich verstehe nicht.', 'I don’t understand.']] },
      { id: 'numbers', icon: '🔢', title: 'Numbers 0–10', tip: 'From 21 the ones come first: einundzwanzig = one-and-twenty.', items: [
        ['null', 'zero'], ['eins', 'one'], ['zwei', 'two'], ['drei', 'three'], ['vier', 'four'], ['fünf', 'five'], ['sechs', 'six'], ['sieben', 'seven'], ['acht', 'eight'], ['neun', 'nine'], ['zehn', 'ten']] },
      { id: 'family', icon: '👨‍👩‍👧', title: 'Family', tip: 'Learn every noun with der / die / das.', items: [
        ['die Mutter', 'the mother'], ['der Vater', 'the father'], ['der Bruder', 'the brother'], ['die Schwester', 'the sister'], ['der Sohn', 'the son'], ['die Tochter', 'the daughter'], ['die Großmutter', 'the grandmother'], ['der Großvater', 'the grandfather'], ['die Familie', 'the family'], ['der Freund / die Freundin', 'the friend (m / f)']] },
      { id: 'food', icon: '🥨', title: 'Food & drink', tip: '“Ich hätte gern …” is a polite way to order.', items: [
        ['das Wasser', 'water'], ['der Kaffee', 'coffee'], ['der Tee', 'tea'], ['die Milch', 'milk'], ['das Brot', 'bread'], ['der Käse', 'cheese'], ['der Apfel', 'apple'], ['das Frühstück', 'breakfast'], ['das Abendessen', 'dinner'], ['lecker', 'tasty']] },
      { id: 'g-articles', kind: 'grammar', icon: '📐', title: 'Grammar: der, die, das', tip: 'German has three genders – always learn the article with the noun.', explain: [
        'der = masculine (der Mann), die = feminine (die Frau), das = neuter (das Kind). Plural is always die: die Kinder.',
        '“a / an”: ein Mann, eine Frau, ein Kind. “not a”: kein / keine.',
        'Tips: words on -ung, -heit, -keit are die; -chen is das (das Mädchen); days and months are der.'],
        items: [['der Mann', 'the man'], ['die Frau', 'the woman'], ['das Kind', 'the child'], ['die Kinder', 'the children'], ['eine Zeitung', 'a newspaper']],
        ex: [{ s: '___ Frau', o: ['die', 'der', 'das'], a: 0, en: 'the woman' }, { s: '___ Kind', o: ['das', 'der', 'die'], a: 0, en: 'the child' }, { s: '___ Mann', o: ['der', 'die', 'das'], a: 0, en: 'the man' }, { s: 'Das ist ___ Zeitung.', o: ['eine', 'ein', 'einer'], a: 0, en: 'That is a newspaper.' }] },
      { id: 'g-sein', kind: 'grammar', icon: '📐', title: 'Grammar: sein, haben & present tense', tip: 'The verb changes with the person – start with sein (to be) and haben (to have).', explain: [
        'sein: ich bin, du bist, er/sie/es ist, wir sind, ihr seid, sie/Sie sind.',
        'haben: ich habe, du hast, er hat, wir haben, ihr habt, sie haben.',
        'Regular verbs: wohnen → ich wohne, du wohnst, er wohnt, wir wohnen. The verb is the 2nd element: Heute arbeite ich.'],
        items: [['Ich bin müde.', 'I am tired.'], ['Du hast Zeit.', 'You have time.'], ['Er wohnt in Berlin.', 'He lives in Berlin.'], ['Heute arbeite ich.', 'Today I am working.']],
        ex: [{ s: 'Ich ___ aus Norwegen.', o: ['bin', 'bist', 'ist'], a: 0, en: 'I am from Norway.' }, { s: 'Er ___ zwei Kinder.', o: ['hat', 'habe', 'hast'], a: 0, en: 'He has two children.' }, { s: 'Wir ___ in Oslo.', o: ['wohnen', 'wohnt', 'wohne'], a: 0, en: 'We live in Oslo.' }, { s: 'Heute ___ ich.', o: ['arbeite', 'ich arbeite', 'arbeiten'], a: 0, en: 'Today I am working.' }] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days & time', tip: '“am” + day: am Montag (on Monday).', items: [
        ['Montag', 'Monday'], ['Dienstag', 'Tuesday'], ['Mittwoch', 'Wednesday'], ['Donnerstag', 'Thursday'], ['Freitag', 'Friday'], ['Samstag', 'Saturday'], ['Sonntag', 'Sunday'], ['Wie spät ist es?', 'What time is it?'], ['Es ist drei Uhr.', 'It is three o’clock.'], ['am Wochenende', 'at the weekend']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs', tip: 'Some verbs change their vowel: essen → du isst, lesen → du liest.', items: [
        ['gehen', 'to go / walk'], ['kommen', 'to come'], ['essen', 'to eat'], ['trinken', 'to drink'], ['sprechen', 'to speak'], ['lesen', 'to read'], ['schreiben', 'to write'], ['schlafen', 'to sleep'], ['arbeiten', 'to work'], ['lernen', 'to learn']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: 'With strangers use “Sie”: Können Sie …?', items: [
        ['Wie viel kostet das?', 'How much does that cost?'], ['Wo ist die Toilette?', 'Where is the toilet?'], ['Können Sie langsamer sprechen?', 'Can you speak more slowly?'], ['Ich hätte gern …', 'I would like …'], ['Kann ich mit Karte zahlen?', 'Can I pay by card?'], ['Ich habe Hunger.', 'I am hungry.']] },
      { id: 'g-prep', kind: 'grammar', icon: '📐', title: 'Grammar: prepositions & cases', tip: 'Some prepositions always take the dative: mit, bei, von, zu, aus, nach, seit.', explain: [
        'Dative: mit dem Bus (by bus), bei der Arbeit (at work), zu dem → zum Arzt (to the doctor), von der Schule (from school).',
        'Accusative after für, durch, gegen, ohne, um: für den Freund (for the friend).',
        'in / auf / an: location = dative (Ich bin in der Stadt), direction = accusative (Ich gehe in die Stadt).'],
        items: [['Ich fahre mit dem Bus.', 'I go by bus.'], ['Ich gehe zum Arzt.', 'I am going to the doctor.'], ['Ich bin in der Stadt.', 'I am in town.'], ['Ich gehe in die Stadt.', 'I am going into town.']],
        ex: [{ s: 'Ich fahre mit ___ Zug.', o: ['dem', 'den', 'der'], a: 0, en: 'I go by train.' }, { s: 'Das ist für ___ Freund.', o: ['den', 'dem', 'der'], a: 0, en: 'That is for the friend.' }, { s: 'Ich gehe in ___ Stadt.', o: ['die', 'der', 'dem'], a: 0, en: 'I’m going into town.' }] },
      { id: 'g-perfekt', kind: 'grammar', icon: '📐', title: 'Grammar: the past (Perfekt)', tip: 'In speech Germans use haben/sein + participle at the END.', explain: [
        'haben + ge…t: Ich habe gearbeitet (I worked). Irregular: Ich habe gegessen (eaten), gelesen (read).',
        'sein with movement/change: Ich bin gegangen (went), Ich bin gekommen (came).',
        'The participle goes to the end: Gestern habe ich lange gearbeitet.'],
        items: [['Ich habe gearbeitet.', 'I worked.'], ['Wir sind nach Berlin gefahren.', 'We went to Berlin.'], ['Hast du gegessen?', 'Have you eaten?']],
        ex: [{ s: 'Gestern ___ ich Pizza gegessen.', o: ['habe', 'bin', 'hat'], a: 0, en: 'Yesterday I ate pizza.' }, { s: 'Sie ist nach Hause ___.', o: ['gegangen', 'gehen', 'geht'], a: 0, en: 'She went home.' }] }
    ] },
    { id: 'B1', name: 'Intermediate', outline: ['Dative and accusative in depth', 'Subordinate clauses: weil, dass, wenn (verb at the end)', 'Präteritum of sein, haben, modal verbs', 'Talking about work, health and travel', 'Reading short news'] },
    { id: 'B2', name: 'Upper intermediate', outline: ['Passive (werden)', 'Konjunktiv II (würde, hätte, wäre)', 'Formal letters and emails', 'Discussions and opinions'] },
    { id: 'C1', name: 'Advanced', outline: ['Nominal style and academic German', 'Idioms and register', 'Longer texts and podcasts'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature and nuance', 'Professional German', 'Regional variants (Austria, Switzerland)'] }
  ],
  read: { A1: [{ id: 'lena', title: 'Lena', text: 'Hallo! Ich heiße Lena. Ich komme aus Hamburg und wohne jetzt in München. Ich habe einen Bruder. Er heißt Tim. Am Morgen trinke ich Kaffee und esse Brot mit Käse. Ich arbeite in einem Büro.',
    words: [['jetzt', 'now'], ['einen Bruder', 'a brother'], ['am Morgen', 'in the morning'], ['in einem Büro', 'in an office']],
    q: [{ q: 'Where does Lena live now?', o: ['Hamburg', 'München', 'Berlin'], a: 1 }, { q: 'Who is Tim?', o: ['Her brother', 'Her father', 'Her friend'], a: 0 }, { q: 'Where does she work?', o: ['In a shop', 'In an office', 'At a school'], a: 1 }] }],
    A2: [{ id: 'wochenende', title: 'Mein Wochenende', text: 'Am Samstag bin ich früh aufgestanden. Das Wetter war schön, also bin ich mit dem Fahrrad zum See gefahren. Dort habe ich meine Freundin getroffen. Am Sonntag hat es geregnet. Ich bin zu Hause geblieben und habe ein Buch gelesen.',
    words: [['aufgestanden', 'got up'], ['das Fahrrad', 'the bicycle'], ['der See', 'the lake'], ['getroffen', 'met'], ['geblieben', 'stayed']],
    q: [{ q: 'How did they get to the lake?', o: ['By car', 'By bike', 'On foot'], a: 1 }, { q: 'What was the weather on Sunday?', o: ['Sunny', 'Rainy', 'Snowy'], a: 1 }, { q: 'What did they do on Sunday?', o: ['Read a book', 'Went swimming', 'Worked'], a: 0 }] }] },
  write: {
    A1: [{ t: 'order', s: 'Ich komme aus Norwegen', en: 'I come from Norway' }, { t: 'fill', s: 'Ich ___ Lena.', o: ['heiße', 'heißt', 'heißen'], a: 0, en: 'My name is Lena.' }, { t: 'fill', s: '___ Frau', o: ['die', 'der', 'das'], a: 0, en: 'the woman' }, { t: 'translate', en: 'Thank you', a: ['danke', 'danke schön'] }, { t: 'translate', en: 'I don’t understand', a: ['ich verstehe nicht', 'ich verstehe das nicht'] },
      { t: 'free', prompt: 'Schreib 3 Sätze über dich: Name, Wohnort, was du gern trinkst. (Write 3 sentences about yourself.)', model: 'Ich heiße Buell. Ich wohne in Oslo. Ich trinke gern Kaffee.', keys: ['ich heiße|ich bin', 'wohne'], min: 8 }],
    A2: [{ t: 'order', s: 'Gestern habe ich viel gearbeitet', en: 'Yesterday I worked a lot' }, { t: 'fill', s: 'Ich fahre mit ___ Bus.', o: ['dem', 'den', 'die'], a: 0, en: 'I go by bus.' }, { t: 'translate', en: 'How much does that cost?', a: ['wie viel kostet das', 'was kostet das'] },
      { t: 'free', prompt: 'Was hast du am Wochenende gemacht? (4 Sätze, Perfekt)', model: 'Am Samstag habe ich lange geschlafen. Dann bin ich in die Stadt gegangen. Am Sonntag habe ich meine Familie besucht. Wir haben zusammen gegessen.', keys: ['habe|bin'], min: 15 }]
  }
};
