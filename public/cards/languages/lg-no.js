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
    { id: 'B1', name: 'Intermediate', outline: ['Past tense (preteritum) and perfect (har + perfektum)', 'Talking about your day and your plans', 'Shopping, health and the doctor', 'Opinions: jeg synes / jeg tror / jeg mener', 'Word order with “at”, “fordi”, “når” (subordinate clauses)', 'Reading short news articles'] },
    { id: 'B2', name: 'Upper intermediate', outline: ['Passive voice (-s and bli)', 'Work life and job interviews', 'Norwegian society and culture', 'Writing emails and short texts', 'Dialects and listening practice', 'Idioms in daily use'] },
    { id: 'C1', name: 'Advanced', outline: ['Nuance and formal vs informal style', 'Discussions and debates', 'Longer articles and podcasts', 'Nynorsk – recognising the other written standard', 'Complex sentences and connectors'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature and humour', 'Professional and academic Norwegian', 'Fine points of pronunciation and tone', 'Living fully in Norwegian – the last 5 %'] }
  ]
};
