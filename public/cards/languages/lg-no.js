/*
 * lg-no.js – Norwegian (bokmål) course data for the Languages card.
 *   A level has units; a unit has items [Norwegian, English, (note)] and a short tip.
 *   Levels B1–C2 list their topics ("outline") – their lessons are added later, together.
 *   Pronunciation is played with the device's own Norwegian voice (nb-NO) when it has one.
 */
window.LANGS = window.LANGS || {};
LANGS.no = {
  id: 'no', name: 'Norwegian', native: 'Norsk (bokmål)', flag: '🇳🇴', tts: 'nb-NO',
  levels: [
    { id: 'A1', name: 'Beginner', units: [
      { id: 'alphabet', icon: '🔤', title: 'Alphabet & sounds', tip: 'Norwegian has 29 letters: a–z plus æ, ø, å. Most letters sound like you write them – these are the special ones.', items: [
        ['æ', 'like “a” in “bad” (lære – to learn)'], ['ø', 'like “u” in “fur”, lips rounded (søster)'], ['å', 'like “aw” in “saw” (år – year)'], ['y', 'say “ee” with rounded lips (by – city)'], ['u', 'between “oo” and “ü” (hus – house)'],
        ['kj', 'a soft “hy/sh” sound (kjøpe – to buy)'], ['skj / sj', 'like English “sh” (skje – spoon, sju – seven)'], ['hv', 'h is silent: “v” (hva – what)'], ['rs', 'often like “sh” (norsk)'], ['ei / øy / au', 'diphthongs: “ay”, “oy”, “ow-ish” (hei, øy, sau)'],
        ['long vowel', 'one consonant after → long: tak (roof)'], ['short vowel', 'double consonant after → short: takk (thanks)']] },

      { id: 'greet', icon: '👋', title: 'Greetings', tip: '“Hei” works almost everywhere. “Ha det” (bye) is short for “ha det bra” – have it good.', items: [
        ['Hei', 'Hello'], ['God morgen', 'Good morning'], ['God kveld', 'Good evening'], ['Ha det (bra)', 'Goodbye'], ['Takk', 'Thank you'], ['Tusen takk', 'Thank you very much (a thousand thanks)'],
        ['Ja', 'Yes'], ['Nei', 'No'], ['Unnskyld', 'Sorry / excuse me'], ['Velkommen', 'Welcome']] },
      { id: 'intro', icon: '🙋', title: 'About me', tip: 'Norwegian word order is usually like English: subject – verb – rest. “Jeg” is pronounced “yai”.', items: [
        ['Hva heter du?', 'What is your name?'], ['Jeg heter …', 'My name is …'], ['Hvordan har du det?', 'How are you?'], ['Bra, takk', 'Fine, thanks'], ['Hvor kommer du fra?', 'Where are you from?'],
        ['Jeg kommer fra …', 'I come from …'], ['Jeg bor i Norge', 'I live in Norway'], ['Hyggelig å møte deg', 'Nice to meet you'], ['Jeg snakker litt norsk', 'I speak a little Norwegian'], ['Jeg forstår ikke', 'I don’t understand']] },
      { id: 'numbers', icon: '🔢', title: 'Numbers 0–10', tip: '“en” and “ett” both mean one – “ett” is used with neuter words (ett hus).', items: [
        ['null', 'zero'], ['en / ett', 'one'], ['to', 'two'], ['tre', 'three'], ['fire', 'four'], ['fem', 'five'], ['seks', 'six'], ['sju', 'seven'], ['åtte', 'eight'], ['ni', 'nine'], ['ti', 'ten']] },
      { id: 'family', icon: '👨‍👩‍👧', title: 'Family', tip: 'Many family words are combinations: mormor = mother’s mother, farfar = father’s father.', items: [
        ['mor / mamma', 'mother / mum'], ['far / pappa', 'father / dad'], ['bror', 'brother'], ['søster', 'sister'], ['sønn', 'son'], ['datter', 'daughter'], ['mormor', 'grandmother (mother’s side)'],
        ['farfar', 'grandfather (father’s side)'], ['familie', 'family'], ['venn', 'friend']] },
      { id: 'food', icon: '🍞', title: 'Food & drink', tip: 'Norwegian lunch is often “matpakke” – sandwiches you bring from home.', items: [
        ['vann', 'water'], ['kaffe', 'coffee'], ['te', 'tea'], ['melk', 'milk'], ['brød', 'bread'], ['ost', 'cheese'], ['fisk', 'fish'], ['eple', 'apple'], ['frokost', 'breakfast'], ['middag', 'dinner']] },
      { id: 'everyday', icon: '🏠', title: 'Everyday words', tip: 'Nouns have gender: en bil (a car), ei/en bok (a book), et hus (a house).', items: [
        ['et hus', 'a house'], ['en jobb', 'a job'], ['en skole', 'a school'], ['en bok', 'a book'], ['en bil', 'a car'], ['en hund', 'a dog'], ['en katt', 'a cat'], ['i dag', 'today'], ['i morgen', 'tomorrow'], ['nå', 'now']] },
      { id: 'colors', icon: '🎨', title: 'Colours', tip: 'Adjectives change with the noun: en rød bil, et rødt hus, røde biler.', items: [
        ['rød', 'red'], ['blå', 'blue'], ['grønn', 'green'], ['gul', 'yellow'], ['hvit', 'white'], ['svart', 'black'], ['grå', 'grey'], ['brun', 'brown']] },
      { id: 'g-gender', kind: 'grammar', icon: '📐', title: 'Grammar: en, ei, et', tip: 'Every noun has a gender. Learn the word together with en/ei/et.', explain: [
        'Norwegian nouns are masculine (en), feminine (ei) or neuter (et). Many people use “en” also for feminine words: en bok / ei bok.',
        '“The” is put at the END of the word: en bil → bilen (the car), ei jente → jenta (the girl), et hus → huset (the house).',
        'Plural: biler (cars), bilene (the cars). Many short neuter words have no ending in the plural: et hus → hus.'],
        items: [['en bil – bilen', 'a car – the car'], ['ei jente – jenta', 'a girl – the girl'], ['et hus – huset', 'a house – the house'], ['to biler – bilene', 'two cars – the cars']],
        ex: [{ s: '___ hus', o: ['et', 'en', 'ei'], a: 0, en: 'a house' }, { s: 'Jeg har ___ bil.', o: ['en', 'et', 'ei'], a: 0, en: 'I have a car.' }, { s: 'Bil___ er rød.', o: ['en', 'et', 'a'], a: 0, en: 'The car is red.' }, { s: 'Hus___ er stort.', o: ['et', 'en', 'a'], a: 0, en: 'The house is big.' }] },
      { id: 'g-present', kind: 'grammar', icon: '📐', title: 'Grammar: present tense & word order', tip: 'One verb form for everybody, and the verb is always the 2nd thing in the sentence.', explain: [
        'Present tense: infinitive + r for EVERY person: jeg snakker, du snakker, vi snakker. Irregular: være → er, ha → har, gjøre → gjør, vite → vet.',
        'V2 rule: the verb comes in position 2. If you start with something else than the subject, the subject moves after the verb: I dag jobber jeg (Today work I).',
        'Not = ikke, after the verb: Jeg snakker ikke tysk. Questions start with the verb: Snakker du norsk?'],
        items: [['Jeg snakker norsk.', 'I speak Norwegian.'], ['I dag jobber jeg.', 'Today I am working.'], ['Jeg snakker ikke tysk.', 'I don’t speak German.'], ['Snakker du norsk?', 'Do you speak Norwegian?']],
        ex: [{ s: 'Hun ___ norsk.', o: ['snakker', 'snakke', 'snakket'], a: 0, en: 'She speaks Norwegian.' }, { s: 'I morgen ___ jeg til Bergen.', o: ['reiser', 'jeg reiser', 'reise'], a: 0, en: 'Tomorrow I travel to Bergen.' }, { s: 'Jeg ___ ikke kaffe.', o: ['drikker', 'ikke drikker', 'drikke'], a: 0, en: 'I don’t drink coffee.' }, { s: '___ du i Oslo?', o: ['Bor', 'Du bor', 'Bo'], a: 0, en: 'Do you live in Oslo?' }] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days & time', tip: 'Days are written with small letters: mandag, tirsdag …', items: [
        ['mandag', 'Monday'], ['tirsdag', 'Tuesday'], ['onsdag', 'Wednesday'], ['torsdag', 'Thursday'], ['fredag', 'Friday'], ['lørdag', 'Saturday'], ['søndag', 'Sunday'],
        ['Hva er klokka?', 'What time is it?'], ['Klokka er tre', 'It is three o’clock'], ['i helgen', 'at the weekend']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs', tip: 'Present tense is easy: add -r to the infinitive for everyone: jeg/du/vi spiser.', items: [
        ['å være – er', 'to be – am/is/are'], ['å ha – har', 'to have – have/has'], ['å gå – går', 'to walk, go – go(es)'], ['å komme – kommer', 'to come – come(s)'], ['å spise – spiser', 'to eat – eat(s)'],
        ['å drikke – drikker', 'to drink – drink(s)'], ['å snakke – snakker', 'to speak – speak(s)'], ['å lese – leser', 'to read – read(s)'], ['å skrive – skriver', 'to write – write(s)'], ['å sove – sover', 'to sleep – sleep(s)']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: 'Questions start with the verb or a question word: “Kan du …?”, “Hvor er …?”', items: [
        ['Kan du snakke saktere?', 'Can you speak more slowly?'], ['Hva betyr det?', 'What does that mean?'], ['Hvor er toalettet?', 'Where is the toilet?'], ['Hvor mye koster det?', 'How much does it cost?'],
        ['Jeg vil gjerne ha …', 'I would like …'], ['Kan jeg betale med kort?', 'Can I pay by card?'], ['Jeg er sulten', 'I am hungry'], ['Jeg er trøtt', 'I am tired'], ['Det går bra', 'It’s fine / it’s going well'], ['Vi ses!', 'See you!']] },
      { id: 'work', icon: '💼', title: 'Work & study', tip: '“Å studere” = to study at school/university; “å lære” = to learn.', items: [
        ['et møte', 'a meeting'], ['en kollega', 'a colleague'], ['en sjef', 'a boss'], ['å jobbe', 'to work'], ['å lære', 'to learn'], ['å studere', 'to study'], ['en eksamen', 'an exam'], ['et kurs', 'a course'], ['en oppgave', 'a task / assignment'], ['ferdig', 'finished']] },
      { id: 'g-prep', kind: 'grammar', icon: '📐', title: 'Grammar: prepositions', tip: 'Prepositions are learned best in fixed expressions.', explain: [
        'i = in (inside a place, cities, countries): i Oslo, i Norge, i huset. på = on / at (surfaces, islands, many places): på bordet, på jobb, på skolen, på kino.',
        'til = to: til Bergen, til butikken. fra = from: fra Norge. med = with / by: med bussen, med en venn. hos = at someone’s place: hos legen, hos mormor.',
        'Time: i dag (today), om morgenen (in the morning), på mandag (on Monday), i helgen (at the weekend), om en uke (in a week).'],
        items: [['Jeg bor i Oslo.', 'I live in Oslo.'], ['Jeg er på jobb.', 'I am at work.'], ['Jeg reiser til Bergen med toget.', 'I travel to Bergen by train.'], ['Jeg er hos legen.', 'I am at the doctor’s.'], ['på mandag', 'on Monday']],
        ex: [{ s: 'Jeg er ___ jobb.', o: ['på', 'i', 'til'], a: 0, en: 'I am at work.' }, { s: 'Vi bor ___ Norge.', o: ['i', 'på', 'med'], a: 0, en: 'We live in Norway.' }, { s: 'Jeg kommer ___ Sri Lanka.', o: ['fra', 'til', 'hos'], a: 0, en: 'I come from Sri Lanka.' }, { s: 'Hun tar bussen ___ jobben.', o: ['til', 'fra', 'på'], a: 0, en: 'She takes the bus to work.' }] },
      { id: 'g-adj', kind: 'grammar', icon: '📐', title: 'Grammar: adjectives', tip: 'Adjectives follow the noun: +t for et-words, +e for plural and after “the”.', explain: [
        'en stor bil (a big car) – et stort hus (a big house, +t) – store biler (big cars, +e).',
        'With “the”: den store bilen, det store huset, de store bilene (always -e).',
        'Irregular: liten / lite / små (small), god / godt / gode (good).'],
        items: [['en stor bil', 'a big car'], ['et stort hus', 'a big house'], ['store biler', 'big cars'], ['den store bilen', 'the big car']],
        ex: [{ s: 'et ___ hus', o: ['stort', 'stor', 'store'], a: 0, en: 'a big house' }, { s: 'to ___ hunder', o: ['små', 'liten', 'lite'], a: 0, en: 'two small dogs' }, { s: 'den ___ bilen', o: ['røde', 'rødt', 'rød'], a: 0, en: 'the red car' }] }
    ] },
    { id: 'B1', name: 'Intermediate', units: [
      { id: 'travel', icon: '🚆', title: 'Travel & directions', tip: 'Directions: “til høyre” (right), “til venstre” (left), “rett fram” (straight on).', items: [
        ['en billett', 'a ticket'], ['et tog', 'a train'], ['en buss', 'a bus'], ['en flyplass', 'an airport'], ['en stasjon', 'a station'], ['til høyre', 'to the right'], ['til venstre', 'to the left'], ['rett fram', 'straight ahead'],
        ['Hvor går bussen til sentrum?', 'Where does the bus to the centre leave from?'], ['Jeg har gått meg vill', 'I am lost']] },
      { id: 'health', icon: '🩺', title: 'Health', tip: '“Jeg har vondt i …” = I have a pain in …: Jeg har vondt i hodet (I have a headache).', items: [
        ['en lege', 'a doctor'], ['et sykehus', 'a hospital'], ['et apotek', 'a pharmacy'], ['feber', 'fever'], ['Jeg har vondt i hodet', 'I have a headache'], ['Jeg er syk', 'I am ill'],
        ['Jeg trenger en time hos legen', 'I need a doctor’s appointment'], ['medisin', 'medicine'], ['hvile', 'to rest'], ['God bedring!', 'Get well soon!']] },
      { id: 'past', icon: '⏪', title: 'Past tense', tip: 'Preteritum (I did): many verbs add -et or -te: jobbet, spiste. Perfect (I have done): har + jobbet.', items: [
        ['jeg jobbet', 'I worked'], ['jeg spiste', 'I ate'], ['jeg var', 'I was'], ['jeg hadde', 'I had'], ['jeg gikk', 'I walked / went'], ['jeg kom', 'I came'], ['jeg har vært', 'I have been'],
        ['i går', 'yesterday'], ['forrige uke', 'last week'], ['for to år siden', 'two years ago']] },
      { id: 'opinions', icon: '💭', title: 'Opinions', tip: '“Jeg synes” = my opinion from experience, “jeg tror” = I believe/guess, “jeg mener” = I hold the view.', items: [
        ['Jeg synes at …', 'I think that … (opinion)'], ['Jeg tror at …', 'I believe that …'], ['Jeg er enig', 'I agree'], ['Jeg er uenig', 'I disagree'], ['fordi', 'because'], ['men', 'but'], ['derfor', 'therefore'],
        ['på den ene siden', 'on the one hand'], ['på den andre siden', 'on the other hand'], ['Hva synes du?', 'What do you think?']] },
      { id: 'g-past', kind: 'grammar', icon: '📐', title: 'Grammar: past tense & perfect', tip: 'Preteritum for finished time (i går), perfect (har + verb) for experience or results now.', explain: [
        'Preteritum: -et (jobbet), -te (spiste), -dde (bodde), or irregular (var, hadde, gikk, kom, så, gjorde).',
        'Perfect: har + perfektum: har jobbet, har spist, har vært. Use it for experience (Jeg har vært i Paris) or when the time is not said.',
        'With a finished time (i går, i fjor, for to år siden) use preteritum: I går jobbet jeg.'],
        items: [['I går jobbet jeg hjemme.', 'Yesterday I worked from home.'], ['Jeg har vært i Paris.', 'I have been to Paris.'], ['Vi spiste fisk.', 'We ate fish.'], ['Har du sett filmen?', 'Have you seen the film?']],
        ex: [{ s: 'I fjor ___ jeg i Tromsø.', o: ['bodde', 'har bodd', 'bor'], a: 0, en: 'Last year I lived in Tromsø.' }, { s: 'Jeg har aldri ___ i Japan.', o: ['vært', 'var', 'er'], a: 0, en: 'I have never been to Japan.' }, { s: 'Hun ___ hjem klokka fem.', o: ['gikk', 'går', 'gått'], a: 0, en: 'She went home at five.' }] },
      { id: 'g-sub', kind: 'grammar', icon: '📐', title: 'Grammar: “at, fordi, når” sentences', tip: 'In a sub-clause “ikke” comes BEFORE the verb.', explain: [
        'Sub-clauses start with at (that), fordi (because), når (when), hvis (if), som (who/which), om (whether).',
        'Word order: subject + (ikke) + verb: … fordi jeg ikke har tid (because I don’t have time).',
        'If the sentence STARTS with the sub-clause, the main clause starts with the verb: Når jeg kommer hjem, lager jeg middag.'],
        items: [['Jeg tror at det blir regn.', 'I think it will rain.'], ['… fordi jeg ikke har tid.', '… because I don’t have time.'], ['Når jeg kommer hjem, lager jeg middag.', 'When I get home, I make dinner.']],
        ex: [{ s: 'Jeg kommer ikke fordi jeg ___ syk.', o: ['er', 'ikke er', 'være'], a: 0, en: 'I’m not coming because I am ill.' }, { s: 'Hun sier at hun ___ har tid.', o: ['ikke', 'ikke ikke', 'har ikke'], a: 0, en: 'She says that she doesn’t have time.' }, { s: 'Når jeg er ferdig, ___ jeg deg.', o: ['ringer', 'jeg ringer', 'ringe'], a: 0, en: 'When I’m done, I’ll call you.' }] }
    ] },
    { id: 'B2', name: 'Upper intermediate', units: [
      { id: 'worklife', icon: '💼', title: 'Work life', tip: 'In Norway first names are used at work – even with the boss. “Du” is normal; “De” is very formal.', items: [
        ['et jobbintervju', 'a job interview'], ['en søknad', 'an application'], ['erfaring', 'experience'], ['et ansvar', 'a responsibility'], ['en frist', 'a deadline'], ['et prosjekt', 'a project'],
        ['lønn', 'salary'], ['en arbeidsplass', 'a workplace'], ['å samarbeide', 'to cooperate'], ['å ta initiativ', 'to take initiative']] },
      { id: 'society', icon: '🏛️', title: 'Society & culture', tip: '“Dugnad” – unpaid community work together – is a very Norwegian idea.', items: [
        ['samfunnet', 'society'], ['regjeringen', 'the government'], ['et valg', 'an election'], ['miljøet', 'the environment'], ['likestilling', 'equality (gender)'], ['friluftsliv', 'outdoor life'],
        ['en dugnad', 'voluntary community work'], ['en tradisjon', 'a tradition'], ['utdanning', 'education'], ['velferdsstaten', 'the welfare state']] },
      { id: 'formal', icon: '✉️', title: 'Formal writing', tip: 'Emails often start with “Hei,” and end with “Med vennlig hilsen” (Best regards).', items: [
        ['Med vennlig hilsen', 'Best regards'], ['Takk for svar', 'Thanks for your reply'], ['Jeg viser til …', 'With reference to …'], ['Vedlagt finner du …', 'Attached you will find …'],
        ['Jeg ser fram til å høre fra deg', 'I look forward to hearing from you'], ['Beklager forsinkelsen', 'Sorry for the delay'], ['Kan du bekrefte …?', 'Can you confirm …?'], ['Ta gjerne kontakt', 'Feel free to get in touch'],
        ['i henhold til', 'in accordance with'], ['dessverre', 'unfortunately']] },
      { id: 'connect', icon: '🔗', title: 'Connectors & idioms', tip: 'Idioms make you sound natural: “Det er ikke min kopp te” – it’s not my cup of tea.', items: [
        ['likevel', 'still / nevertheless'], ['dessuten', 'moreover'], ['for eksempel', 'for example'], ['først og fremst', 'first and foremost'], ['til slutt', 'finally'], ['uansett', 'anyway'],
        ['Det går som smurt', 'It is going smoothly (like greased)'], ['Ut på tur, aldri sur', 'Out on a trip, never grumpy'], ['Å ha is i magen', 'To stay calm (have ice in the stomach)'], ['Det er ikke min kopp te', 'It’s not my cup of tea']] },
      { id: 'g-passive', kind: 'grammar', icon: '📐', title: 'Grammar: passive & formal style', tip: 'Passive is common in news and work language.', explain: [
        's-passive (often rules/general): Dørene åpnes klokka ni (The doors are opened at nine).',
        'bli-passive (one event / with past): Prosjektet ble godkjent i går (The project was approved yesterday).',
        'Formal style: avoid “man” overuse, use nouns (gjennomføring, vurdering) and set phrases (i henhold til, med hensyn til).'],
        items: [['Butikken åpnes klokka ni.', 'The shop opens (is opened) at nine.'], ['Prosjektet ble godkjent.', 'The project was approved.'], ['Saken vil bli vurdert.', 'The matter will be considered.']],
        ex: [{ s: 'Møtet ___ avlyst i går.', o: ['ble', 'blir', 'er blitt av'], a: 0, en: 'The meeting was cancelled yesterday.' }, { s: 'Søknader ___ fortløpende.', o: ['behandles', 'behandler', 'behandlet'], a: 0, en: 'Applications are processed continuously.' }] }
    ] },
    { id: 'C1', name: 'Advanced', outline: ['Nuance and formal vs informal style', 'Discussions and debates', 'Longer articles and podcasts', 'Nynorsk – recognising the other written standard', 'Complex sentences and connectors'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature and humour', 'Professional and academic Norwegian', 'Fine points of pronunciation and tone', 'Living fully in Norwegian – the last 5 %'] }
  ]
};
