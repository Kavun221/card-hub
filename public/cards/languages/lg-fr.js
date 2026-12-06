/*
 * lg-fr.js – French (Français) course for the Languages card: A1 + A2 lessons (alphabet & sounds,
 * words, grammar), reading and writing; B1–C2 list their topics. Voice: fr-FR.
 */
window.LANGS = window.LANGS || {};
LANGS.fr = {
  id: 'fr', name: 'French', native: 'Français', flag: '🇫🇷', tts: 'fr-FR',
  levels: [
    { id: 'A1', name: 'Beginner', units: [
      { id: 'alphabet', icon: '🔤', title: 'Alphabet & sounds', tip: 'Final consonants are usually silent (petit), and “h” is never pronounced (hôtel).', items: [
        ['é', 'like “ay” without the y-glide (café)'], ['è / ê', 'like “e” in “bed” (mère, fête)'], ['ç', 'always “s” (ça – that)'], ['ou', 'like “oo” (vous – you)'], ['u', 'say “ee” with rounded lips (tu – you)'], ['oi', 'like “wa” (moi – me)'],
        ['on / an / in', 'nasal vowels – air through the nose (bon, enfant, vin)'], ['eau / au', 'like “oh” (beau – beautiful)'], ['gn', 'like “ny” (montagne)'], ['r', 'from the back of the throat (Paris)'], ['silent end', 'petit, beaucoup, ils parlent – the end is not spoken'], ['liaison', 'les amis → “lez‿ami”: the silent s links to a vowel']] },
      { id: 'greet', icon: '👋', title: 'Greetings', tip: 'Say “Bonjour” when you enter a shop – it is polite.', items: [
        ['Bonjour', 'Hello / good morning'], ['Bonsoir', 'Good evening'], ['Salut', 'Hi / bye (friends)'], ['Au revoir', 'Goodbye'], ['Merci', 'Thank you'], ['S’il vous plaît', 'Please (formal)'], ['Oui', 'Yes'], ['Non', 'No'], ['Pardon', 'Sorry'], ['Excusez-moi', 'Excuse me']] },
      { id: 'intro', icon: '🙋', title: 'About me', tip: '“Tu” = you (friends), “vous” = you (formal or plural).', items: [
        ['Comment tu t’appelles ?', 'What is your name?'], ['Je m’appelle …', 'My name is …'], ['Comment ça va ?', 'How are you?'], ['Ça va bien, merci.', 'I’m fine, thanks.'], ['Tu viens d’où ?', 'Where are you from?'], ['Je viens de Norvège.', 'I come from Norway.'],
        ['J’habite à …', 'I live in …'], ['Je parle un peu français.', 'I speak a little French.'], ['Je ne comprends pas.', 'I don’t understand.']] },
      { id: 'numbers', icon: '🔢', title: 'Numbers 0–10', tip: 'Watch out later: 70 = soixante-dix (sixty-ten), 80 = quatre-vingts (four twenties).', items: [
        ['zéro', 'zero'], ['un', 'one'], ['deux', 'two'], ['trois', 'three'], ['quatre', 'four'], ['cinq', 'five'], ['six', 'six'], ['sept', 'seven'], ['huit', 'eight'], ['neuf', 'nine'], ['dix', 'ten']] },
      { id: 'family', icon: '👨‍👩‍👧', title: 'Family', tip: 'Learn nouns with le / la: le père, la mère.', items: [
        ['la mère', 'the mother'], ['le père', 'the father'], ['le frère', 'the brother'], ['la sœur', 'the sister'], ['le fils', 'the son'], ['la fille', 'the daughter'], ['la grand-mère', 'the grandmother'], ['le grand-père', 'the grandfather'], ['la famille', 'the family'], ['un ami / une amie', 'a friend (m / f)']] },
      { id: 'food', icon: '🥐', title: 'Food & drink', tip: '“Je voudrais …” = I would like … – perfect for ordering.', items: [
        ['l’eau', 'water'], ['le café', 'coffee'], ['le thé', 'tea'], ['le lait', 'milk'], ['le pain', 'bread'], ['le fromage', 'cheese'], ['la pomme', 'apple'], ['le petit-déjeuner', 'breakfast'], ['le dîner', 'dinner'], ['délicieux', 'delicious']] },
      { id: 'g-articles', kind: 'grammar', icon: '📐', title: 'Grammar: le, la, les, un, une', tip: 'Every noun is masculine or feminine.', explain: [
        'the: le (masculine) – le livre, la (feminine) – la table, l’ before a vowel – l’ami, les (plural) – les livres.',
        'a / an: un livre, une table; plural “some”: des livres.',
        'Adjectives agree: un petit chat, une petite maison, des petits chats.'],
        items: [['le livre', 'the book'], ['la table', 'the table'], ['l’ami', 'the friend'], ['les livres', 'the books'], ['une petite maison', 'a small house']],
        ex: [{ s: '___ table', o: ['la', 'le', 'les'], a: 0, en: 'the table' }, { s: '___ ami', o: ['l’', 'le', 'la'], a: 0, en: 'the friend' }, { s: '___ livres', o: ['les', 'le', 'la'], a: 0, en: 'the books' }, { s: 'une ___ maison', o: ['petite', 'petit', 'petits'], a: 0, en: 'a small house' }] },
      { id: 'g-etre', kind: 'grammar', icon: '📐', title: 'Grammar: être, avoir & ne … pas', tip: 'The two most important verbs – and how to say “not”.', explain: [
        'être (to be): je suis, tu es, il/elle est, nous sommes, vous êtes, ils sont.',
        'avoir (to have): j’ai, tu as, il a, nous avons, vous avez, ils ont. Age uses avoir: J’ai 30 ans.',
        'Negation goes around the verb: Je ne suis pas fatigué. Before a vowel: Je n’ai pas de voiture.'],
        items: [['Je suis norvégien.', 'I am Norwegian.'], ['J’ai trente ans.', 'I am thirty (years old).'], ['Je ne parle pas allemand.', 'I don’t speak German.'], ['Nous sommes à Paris.', 'We are in Paris.']],
        ex: [{ s: 'Je ___ fatigué.', o: ['suis', 'es', 'est'], a: 0, en: 'I am tired.' }, { s: 'Elle ___ deux enfants.', o: ['a', 'as', 'ai'], a: 0, en: 'She has two children.' }, { s: 'Je ne parle ___ chinois.', o: ['pas', 'ne', 'non'], a: 0, en: 'I don’t speak Chinese.' }, { s: 'J’___ 30 ans.', o: ['ai', 'suis', 'a'], a: 0, en: 'I am 30.' }] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days & time', tip: 'Days are written in small letters: lundi, mardi …', items: [
        ['lundi', 'Monday'], ['mardi', 'Tuesday'], ['mercredi', 'Wednesday'], ['jeudi', 'Thursday'], ['vendredi', 'Friday'], ['samedi', 'Saturday'], ['dimanche', 'Sunday'], ['Quelle heure est-il ?', 'What time is it?'], ['Il est trois heures.', 'It is three o’clock.'], ['le week-end', 'the weekend']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs', tip: 'Most verbs end in -er and follow one pattern: parler → je parle, nous parlons.', items: [
        ['aller', 'to go'], ['venir', 'to come'], ['manger', 'to eat'], ['boire', 'to drink'], ['parler', 'to speak'], ['lire', 'to read'], ['écrire', 'to write'], ['dormir', 'to sleep'], ['travailler', 'to work'], ['apprendre', 'to learn']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: 'Questions: rising voice, or “Est-ce que …?”', items: [
        ['Combien ça coûte ?', 'How much does it cost?'], ['Où sont les toilettes ?', 'Where is the toilet?'], ['Vous pouvez parler plus lentement ?', 'Can you speak more slowly?'], ['Je voudrais …', 'I would like …'], ['Je peux payer par carte ?', 'Can I pay by card?'], ['J’ai faim.', 'I am hungry.']] },
      { id: 'g-prep', kind: 'grammar', icon: '📐', title: 'Grammar: à, de, en, chez', tip: 'à + le = au, de + le = du.', explain: [
        'à = to / at / in (cities): Je vais à Paris. à + le → au: au cinéma. à + les → aux.',
        'de = from / of: Je viens de Lyon. de + le → du: le livre du professeur.',
        'en = in (feminine countries, months, transport): en France, en mai, en train. chez = at someone’s place: chez moi, chez le médecin.'],
        items: [['Je vais au cinéma.', 'I’m going to the cinema.'], ['Je viens de Norvège.', 'I come from Norway.'], ['J’habite en France.', 'I live in France.'], ['Je suis chez moi.', 'I am at home.']],
        ex: [{ s: 'Je vais ___ cinéma.', o: ['au', 'à le', 'du'], a: 0, en: 'I’m going to the cinema.' }, { s: 'Elle habite ___ France.', o: ['en', 'à', 'au'], a: 0, en: 'She lives in France.' }, { s: 'Je suis ___ le médecin.', o: ['chez', 'en', 'de'], a: 0, en: 'I am at the doctor’s.' }] },
      { id: 'g-passe', kind: 'grammar', icon: '📐', title: 'Grammar: passé composé', tip: 'avoir/être + participle = the everyday past.', explain: [
        'avoir + participle: j’ai mangé (I ate), j’ai fini, j’ai vu (saw), j’ai fait (did).',
        'être with movement verbs (aller, venir, partir, arriver …): je suis allé(e) – the participle agrees: elle est allée.',
        'Negation: Je n’ai pas mangé.'],
        items: [['J’ai travaillé hier.', 'I worked yesterday.'], ['Nous sommes allés à Paris.', 'We went to Paris.'], ['Tu as vu le film ?', 'Did you see the film?']],
        ex: [{ s: 'Hier, j’___ mangé une pizza.', o: ['ai', 'suis', 'a'], a: 0, en: 'Yesterday I ate a pizza.' }, { s: 'Elle est ___ au marché.', o: ['allée', 'aller', 'va'], a: 0, en: 'She went to the market.' }] }
    ] },
    { id: 'B1', name: 'Intermediate', outline: ['Imparfait vs passé composé', 'Future and conditional', 'Pronouns (le, la, lui, y, en)', 'Talking about work, health, travel', 'Reading short articles'] },
    { id: 'B2', name: 'Upper intermediate', outline: ['Subjunctive (que je sois …)', 'Formal emails and letters', 'Debates and opinions', 'Idioms'] },
    { id: 'C1', name: 'Advanced', outline: ['Register: formal vs familiar', 'Longer texts, podcasts and films', 'Nuance and style'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature', 'Professional French', 'Francophone variants (Canada, Belgium, Africa)'] }
  ],
  read: { A1: [{ id: 'paul', title: 'Paul', text: 'Bonjour ! Je m’appelle Paul. J’ai vingt-cinq ans. Je viens de Lyon, mais j’habite à Paris. J’ai une sœur, elle s’appelle Marie. Le matin, je bois un café et je mange un croissant. Je travaille dans une banque.',
    words: [['vingt-cinq ans', '25 years old'], ['mais', 'but'], ['le matin', 'in the morning'], ['une banque', 'a bank']],
    q: [{ q: 'Where does Paul live?', o: ['Lyon', 'Paris', 'Nice'], a: 1 }, { q: 'Who is Marie?', o: ['His sister', 'His mother', 'His friend'], a: 0 }, { q: 'Where does he work?', o: ['In a bank', 'In a shop', 'At a school'], a: 0 }] }],
    A2: [{ id: 'weekend', title: 'Mon week-end', text: 'Samedi, je me suis levé tôt. Il faisait beau, alors je suis allé au parc avec des amis. Nous avons fait un pique-nique. Dimanche, il a plu. Je suis resté à la maison et j’ai regardé un film.',
    words: [['je me suis levé', 'I got up'], ['il faisait beau', 'the weather was nice'], ['il a plu', 'it rained'], ['je suis resté', 'I stayed']],
    q: [{ q: 'Where did they go on Saturday?', o: ['To the park', 'To the beach', 'To the cinema'], a: 0 }, { q: 'What was the weather on Sunday?', o: ['Sunny', 'Rainy', 'Windy'], a: 1 }, { q: 'What did they do on Sunday?', o: ['Watched a film', 'Went shopping', 'Worked'], a: 0 }] }] },
  write: {
    A1: [{ t: 'order', s: 'Je viens de Norvège', en: 'I come from Norway' }, { t: 'fill', s: 'Je ___ fatigué.', o: ['suis', 'ai', 'est'], a: 0, en: 'I am tired.' }, { t: 'fill', s: '___ table', o: ['la', 'le', 'les'], a: 0, en: 'the table' }, { t: 'translate', en: 'Thank you', a: ['merci'] }, { t: 'translate', en: 'I don’t understand', a: ['je ne comprends pas'] },
      { t: 'free', prompt: 'Écris 3 phrases sur toi : nom, ville, ce que tu aimes. (Write 3 sentences about yourself.)', model: 'Je m’appelle Buell. J’habite à Oslo. J’aime le café.', keys: ['je m’appelle|je m\'appelle|je suis', 'habite'], min: 8 }],
    A2: [{ t: 'order', s: 'Hier j’ai beaucoup travaillé', en: 'Yesterday I worked a lot' }, { t: 'fill', s: 'Je vais ___ cinéma.', o: ['au', 'à la', 'du'], a: 0, en: 'I’m going to the cinema.' }, { t: 'translate', en: 'How much does it cost?', a: ['combien ça coûte', 'ça coûte combien'] },
      { t: 'free', prompt: 'Qu’est-ce que tu as fait le week-end dernier ? (4 phrases, passé composé)', model: 'Samedi, j’ai dormi longtemps. Ensuite, je suis allé en ville. Dimanche, j’ai rendu visite à ma famille. Nous avons mangé ensemble.', keys: ['j’ai|j\'ai|je suis'], min: 15 }]
  }
};
