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
        ['rød', 'red'], ['blå', 'blue'], ['grønn', 'green'], ['gul', 'yellow'], ['hvit', 'white'], ['svart', 'black'], ['grå', 'grey'], ['brun', 'brown']] }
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
        ['et møte', 'a meeting'], ['en kollega', 'a colleague'], ['en sjef', 'a boss'], ['å jobbe', 'to work'], ['å lære', 'to learn'], ['å studere', 'to study'], ['en eksamen', 'an exam'], ['et kurs', 'a course'], ['en oppgave', 'a task / assignment'], ['ferdig', 'finished']] }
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
        ['på den ene siden', 'on the one hand'], ['på den andre siden', 'on the other hand'], ['Hva synes du?', 'What do you think?']] }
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
        ['Det går som smurt', 'It is going smoothly (like greased)'], ['Ut på tur, aldri sur', 'Out on a trip, never grumpy'], ['Å ha is i magen', 'To stay calm (have ice in the stomach)'], ['Det er ikke min kopp te', 'It’s not my cup of tea']] }
    ] },
    { id: 'C1', name: 'Advanced', outline: ['Nuance and formal vs informal style', 'Discussions and debates', 'Longer articles and podcasts', 'Nynorsk – recognising the other written standard', 'Complex sentences and connectors'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature and humour', 'Professional and academic Norwegian', 'Fine points of pronunciation and tone', 'Living fully in Norwegian – the last 5 %'] }
  ]
};
