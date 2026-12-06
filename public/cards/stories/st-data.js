/*
 * st-data.js – graded stories for the Language stories card.
 *   A story: { id, lang, level (A1…B2), title, en (English title), icon,
 *              s: [[sentence, English, romanisation?]], g: [[word, meaning]], q: [{ q, o: [options], a: index }] }
 *   Languages use the same ids as the Languages card (no, ta, de, fr, ja, zh) and its read-aloud voices.
 *   Add a story: copy a block, give it a new id. Keep sentences short at A1, longer with linking words at B1.
 */
window.ST_LANGS = {
  no: { name: 'Norwegian', flag: '🇳🇴', tts: 'nb-NO' }, ta: { name: 'Tamil', flag: '🇱🇰', tts: 'ta-IN' }, de: { name: 'German', flag: '🇩🇪', tts: 'de-DE' },
  fr: { name: 'French', flag: '🇫🇷', tts: 'fr-FR' }, ja: { name: 'Japanese', flag: '🇯🇵', tts: 'ja-JP' }, zh: { name: 'Chinese', flag: '🇨🇳', tts: 'zh-CN' }
};
window.ST_STORIES = [
  { id: 'no-a1-ola', lang: 'no', level: 'A1', icon: '🐕', title: 'Ola og Bamse', en: 'Ola and Bamse', s: [
    ['Dette er Ola.', 'This is Ola.'], ['Han er ti år gammel.', 'He is ten years old.'], ['Ola bor i Bergen med mamma og pappa.', 'Ola lives in Bergen with mum and dad.'],
    ['De har en hund.', 'They have a dog.'], ['Hunden heter Bamse.', 'The dog is called Bamse.'], ['Hver morgen går Ola tur med Bamse.', 'Every morning Ola goes for a walk with Bamse.'],
    ['Det regner ofte i Bergen, men Bamse liker regn.', 'It often rains in Bergen, but Bamse likes rain.'], ['Etter turen spiser Ola frokost: brød med ost og et glass melk.', 'After the walk Ola eats breakfast: bread with cheese and a glass of milk.']],
    g: [['bor', 'lives'], ['hund', 'dog'], ['heter', 'is called'], ['hver morgen', 'every morning'], ['går tur', 'goes for a walk'], ['regner', 'rains'], ['ofte', 'often'], ['frokost', 'breakfast'], ['brød', 'bread'], ['ost', 'cheese']],
    q: [{ q: 'Where does Ola live?', o: ['Oslo', 'Bergen', 'Tromsø'], a: 1 }, { q: 'What is the dog called?', o: ['Bamse', 'Ola', 'Rex'], a: 0 }, { q: 'What does Bamse think about rain?', o: ['He is afraid of it', 'He likes it', 'He never sees it'], a: 1 }] },
  { id: 'no-a2-sara', lang: 'no', level: 'A2', icon: '💼', title: 'En travel dag', en: 'A busy day', s: [
    ['Sara jobber på et kontor i Oslo.', 'Sara works in an office in Oslo.'], ['I går var en travel dag.', 'Yesterday was a busy day.'], ['Hun tok trikken til jobben klokka åtte.', 'She took the tram to work at eight o’clock.'],
    ['Først hadde hun et møte med sjefen.', 'First she had a meeting with the boss.'], ['Så skrev hun mange e-poster.', 'Then she wrote a lot of e-mails.'],
    ['Til lunsj spiste hun matpakke i kantina sammen med kollegaene.', 'For lunch she ate her packed lunch in the canteen together with her colleagues.'],
    ['Etter jobb gikk hun på trening.', 'After work she went to the gym.'], ['Om kvelden så hun en film og la seg tidlig.', 'In the evening she watched a film and went to bed early.']],
    g: [['i går', 'yesterday'], ['travel', 'busy'], ['trikken', 'the tram'], ['først', 'first'], ['møte', 'meeting'], ['sjefen', 'the boss'], ['skrev', 'wrote'], ['matpakke', 'packed lunch'], ['kantina', 'the canteen'], ['la seg', 'went to bed']],
    q: [{ q: 'How did Sara get to work?', o: ['By bus', 'By tram', 'On foot'], a: 1 }, { q: 'What did she do first?', o: ['Wrote e-mails', 'Had a meeting', 'Ate lunch'], a: 1 }, { q: 'What did she do after work?', o: ['Went to the gym', 'Went shopping', 'Worked late'], a: 0 }] },
  { id: 'no-b1-amir', lang: 'no', level: 'B1', icon: '🏔', title: 'Nøkkelen', en: 'The key', s: [
    ['Da Amir flyttet til Norge for tre år siden, kunne han nesten ikke et ord norsk.', 'When Amir moved to Norway three years ago, he hardly knew a word of Norwegian.'],
    ['Han begynte på et norskkurs om kvelden, samtidig som han jobbet på et lager om dagen.', 'He started a Norwegian course in the evenings, while he worked in a warehouse during the day.'],
    ['Det var tungt i begynnelsen, særlig fordi kollegaene snakket dialekt.', 'It was hard at the beginning, especially because his colleagues spoke dialect.'],
    ['Etter hvert ble han kjent med dem, og de inviterte ham på fjelltur.', 'Gradually he got to know them, and they invited him on a mountain hike.'],
    ['Selv om han frøs mye den første vinteren, lærte han seg å gå på ski.', 'Even though he was cold a lot the first winter, he learned to ski.'],
    ['I dag jobber han som IT-konsulent.', 'Today he works as an IT consultant.'], ['Han sier at språket var nøkkelen til å føle seg hjemme.', 'He says that the language was the key to feeling at home.']],
    g: [['for tre år siden', 'three years ago'], ['nesten ikke', 'hardly'], ['samtidig som', 'at the same time as'], ['lager', 'warehouse'], ['tungt', 'hard, heavy'], ['særlig', 'especially'], ['etter hvert', 'gradually'], ['ble kjent med', 'got to know'], ['selv om', 'even though'], ['frøs', 'was cold (fryse)'], ['nøkkelen', 'the key']],
    q: [{ q: 'Where did Amir work at first?', o: ['In an office', 'In a warehouse', 'In a shop'], a: 1 }, { q: 'What made it hard in the beginning?', o: ['The weather only', 'Colleagues spoke dialect', 'He had no job'], a: 1 }, { q: 'What does Amir say was the key?', o: ['Skiing', 'His job', 'The language'], a: 2 }] },

  { id: 'ta-a1-meena', lang: 'ta', level: 'A1', icon: '🏠', title: 'மீனாவின் நாள்', en: 'Meena’s day', s: [
    ['என் பெயர் மீனா.', 'My name is Meena.', 'en peyar mīnā'], ['நான் சென்னையில் வசிக்கிறேன்.', 'I live in Chennai.', 'nān cennaiyil vacikkiṟēn'],
    ['எனக்கு ஒரு தம்பி இருக்கிறான்.', 'I have a younger brother.', 'eṉakku oru tampi irukkiṟāṉ'], ['அவன் பெயர் ராஜா.', 'His name is Raja.', 'avaṉ peyar rājā'],
    ['காலையில் நாங்கள் தேநீர் குடிக்கிறோம்.', 'In the morning we drink tea.', 'kālaiyil nāṅkaḷ tēnīr kuṭikkiṟōm'], ['அம்மா இட்லி செய்கிறார்.', 'Mother makes idli.', 'ammā iṭli ceykiṟār'],
    ['நான் பள்ளிக்குப் போகிறேன்.', 'I go to school.', 'nāṉ paḷḷikkup pōkiṟēṉ'], ['மாலையில் நாங்கள் பூங்காவில் விளையாடுகிறோம்.', 'In the evening we play in the park.', 'mālaiyil nāṅkaḷ pūṅkāvil viḷaiyāṭukiṟōm']],
    g: [['பெயர்', 'name'], ['வசிக்கிறேன்', 'I live'], ['தம்பி', 'younger brother'], ['காலை', 'morning'], ['தேநீர்', 'tea'], ['அம்மா', 'mother'], ['பள்ளி', 'school'], ['மாலை', 'evening'], ['பூங்கா', 'park'], ['விளையாடு', 'play']],
    q: [{ q: 'Where does Meena live?', o: ['Chennai', 'Jaffna', 'Madurai'], a: 0 }, { q: 'Who is Raja?', o: ['Her father', 'Her younger brother', 'Her friend'], a: 1 }, { q: 'What do they do in the evening?', o: ['Drink tea', 'Go to school', 'Play in the park'], a: 2 }] },
  { id: 'ta-a2-market', lang: 'ta', level: 'A2', icon: '🥭', title: 'சந்தையில்', en: 'At the market', s: [
    ['இன்று சனிக்கிழமை.', 'Today is Saturday.', 'iṉṟu caṉikkiḻamai'], ['ரவி அப்பாவுடன் சந்தைக்குப் போனான்.', 'Ravi went to the market with his father.', 'ravi appāvuṭaṉ cantaikkup pōṉāṉ'],
    ['சந்தையில் நிறைய மக்கள் இருந்தார்கள்.', 'There were many people at the market.', 'cantaiyil niṟaiya makkaḷ iruntārkaḷ'], ['அப்பா தக்காளி, வெங்காயம், மாம்பழம் வாங்கினார்.', 'Father bought tomatoes, onions and mangoes.', 'appā takkāḷi, veṅkāyam, māmpaḻam vāṅkiṉār'],
    ['“ஒரு கிலோ மாம்பழம் எவ்வளவு?” என்று ரவி கேட்டான்.', '“How much is one kilo of mangoes?” Ravi asked.', 'oru kilō māmpaḻam evvaḷavu? eṉṟu ravi kēṭṭāṉ'], ['“நூறு ரூபாய்” என்று கடைக்காரர் சொன்னார்.', '“A hundred rupees,” said the shopkeeper.', 'nūṟu rūpāy eṉṟu kaṭaikkārar coṉṉār'],
    ['வீட்டிற்கு வந்ததும் அம்மா மாம்பழச் சாறு செய்தார்.', 'When they came home, mother made mango juice.', 'vīṭṭiṟku vantatum ammā māmpaḻac cāṟu ceytār'], ['ரவிக்கு மிகவும் மகிழ்ச்சியாக இருந்தது.', 'Ravi was very happy.', 'ravikku mikavum makiḻcciyāka iruntatu']],
    g: [['இன்று', 'today'], ['சந்தை', 'market'], ['போனான்', 'he went'], ['நிறைய', 'many, a lot'], ['மக்கள்', 'people'], ['வாங்கினார்', 'bought'], ['மாம்பழம்', 'mango'], ['எவ்வளவு', 'how much'], ['கடைக்காரர்', 'shopkeeper'], ['சாறு', 'juice'], ['மகிழ்ச்சி', 'happiness']],
    q: [{ q: 'Which day is it?', o: ['Monday', 'Saturday', 'Sunday'], a: 1 }, { q: 'How much was a kilo of mangoes?', o: ['50 rupees', '100 rupees', '1000 rupees'], a: 1 }, { q: 'What did mother make?', o: ['Mango juice', 'Idli', 'Tea'], a: 0 }] },

  { id: 'de-a1-anna', lang: 'de', level: 'A1', icon: '🚲', title: 'Annas Tag', en: 'Anna’s day', s: [
    ['Anna wohnt in Berlin.', 'Anna lives in Berlin.'], ['Sie ist Studentin.', 'She is a student.'], ['Jeden Morgen trinkt sie Kaffee und isst ein Brötchen.', 'Every morning she drinks coffee and eats a bread roll.'],
    ['Dann fährt sie mit dem Fahrrad zur Uni.', 'Then she cycles to university.'], ['Am Nachmittag arbeitet sie in einem Café.', 'In the afternoon she works in a café.'],
    ['Am Abend kocht sie mit ihrer Freundin Lisa.', 'In the evening she cooks with her friend Lisa.'], ['Sie essen Nudeln und sprechen über den Tag.', 'They eat pasta and talk about the day.']],
    g: [['wohnt', 'lives'], ['jeden Morgen', 'every morning'], ['Brötchen', 'bread roll'], ['Fahrrad', 'bicycle'], ['Nachmittag', 'afternoon'], ['arbeitet', 'works'], ['kocht', 'cooks'], ['Nudeln', 'pasta, noodles']],
    q: [{ q: 'How does Anna get to university?', o: ['By bike', 'By bus', 'By car'], a: 0 }, { q: 'Where does she work?', o: ['In a shop', 'In a café', 'At the university'], a: 1 }, { q: 'What do Anna and Lisa eat?', o: ['Pizza', 'Pasta', 'Soup'], a: 1 }] },
  { id: 'de-a2-tom', lang: 'de', level: 'A2', icon: '🏖', title: 'Das vergessene Handy', en: 'The forgotten phone', s: [
    ['Letzten Sommer ist Tom nach Italien gefahren.', 'Last summer Tom went to Italy.'], ['Er hat zwei Wochen am Meer verbracht.', 'He spent two weeks by the sea.'],
    ['Jeden Tag ist er geschwommen und hat Pizza gegessen.', 'Every day he swam and ate pizza.'], ['Einmal hat er sein Handy am Strand vergessen.', 'Once he forgot his phone on the beach.'],
    ['Ein netter Mann hat es gefunden und ihm zurückgegeben.', 'A kind man found it and gave it back to him.'], ['Tom war sehr froh.', 'Tom was very happy.'], ['Nächstes Jahr möchte er wieder nach Italien fahren.', 'Next year he wants to go to Italy again.']],
    g: [['letzten Sommer', 'last summer'], ['verbracht', 'spent (time)'], ['Meer', 'sea'], ['geschwommen', 'swum'], ['einmal', 'once'], ['vergessen', 'forgotten'], ['Strand', 'beach'], ['zurückgegeben', 'given back'], ['froh', 'glad, happy']],
    q: [{ q: 'How long was Tom in Italy?', o: ['One week', 'Two weeks', 'A month'], a: 1 }, { q: 'What did he forget?', o: ['His wallet', 'His phone', 'His keys'], a: 1 }, { q: 'Who helped him?', o: ['A kind man', 'The police', 'His friend'], a: 0 }] },

  { id: 'fr-a1-lea', lang: 'fr', level: 'A1', icon: '🧀', title: 'Le marché', en: 'The market', s: [
    ['Je m’appelle Léa.', 'My name is Léa.'], ['J’habite à Lyon.', 'I live in Lyon.'], ['Le samedi, je vais au marché avec ma mère.', 'On Saturdays I go to the market with my mother.'],
    ['Nous achetons des pommes, du pain et du fromage.', 'We buy apples, bread and cheese.'], ['Le marchand est très gentil.', 'The stallholder is very kind.'],
    ['Il dit : « Bonjour, mesdames ! »', 'He says: “Good morning, ladies!”'], ['Après le marché, nous buvons un chocolat chaud au café.', 'After the market we drink a hot chocolate at the café.']],
    g: [['j’habite', 'I live'], ['le samedi', 'on Saturdays'], ['marché', 'market'], ['achetons', 'we buy'], ['pommes', 'apples'], ['pain', 'bread'], ['fromage', 'cheese'], ['gentil', 'kind'], ['buvons', 'we drink']],
    q: [{ q: 'Where does Léa live?', o: ['Paris', 'Lyon', 'Nice'], a: 1 }, { q: 'Who does she go with?', o: ['Her mother', 'Her father', 'A friend'], a: 0 }, { q: 'What do they drink after the market?', o: ['Coffee', 'Tea', 'Hot chocolate'], a: 2 }] },
  { id: 'fr-a2-paul', lang: 'fr', level: 'A2', icon: '🗼', title: 'Un week-end à Paris', en: 'A weekend in Paris', s: [
    ['Le week-end dernier, Paul est allé à Paris avec son ami Marc.', 'Last weekend Paul went to Paris with his friend Marc.'], ['Ils ont pris le train tôt le matin.', 'They took the train early in the morning.'],
    ['Ils ont visité le Louvre et ils ont vu la Joconde.', 'They visited the Louvre and saw the Mona Lisa.'], ['À midi, ils ont mangé dans un petit restaurant.', 'At noon they ate in a small restaurant.'],
    ['L’après-midi, il a commencé à pleuvoir, alors ils sont entrés dans une librairie.', 'In the afternoon it started to rain, so they went into a bookshop.'],
    ['Paul a acheté un livre sur l’histoire de Paris.', 'Paul bought a book about the history of Paris.'], ['Le soir, ils sont rentrés fatigués mais contents.', 'In the evening they came home tired but happy.']],
    g: [['le week-end dernier', 'last weekend'], ['est allé', 'went'], ['ont pris', 'took'], ['tôt', 'early'], ['la Joconde', 'the Mona Lisa'], ['pleuvoir', 'to rain'], ['alors', 'so'], ['librairie', 'bookshop (not library!)'], ['rentrés', 'came back home'], ['fatigués', 'tired']],
    q: [{ q: 'How did they travel?', o: ['By car', 'By train', 'By plane'], a: 1 }, { q: 'Why did they go into a bookshop?', o: ['It started to rain', 'They were hungry', 'Marc wanted a map'], a: 0 }, { q: 'What did Paul buy?', o: ['A painting', 'A book', 'A hat'], a: 1 }] },

  { id: 'ja-a1-yuki', lang: 'ja', level: 'A1', icon: '🚃', title: 'ゆきの いちにち', en: 'Yuki’s day', s: [
    ['わたしは ゆきです。', 'I am Yuki.', 'Watashi wa Yuki desu.'], ['とうきょうに すんでいます。', 'I live in Tokyo.', 'Tōkyō ni sunde imasu.'], ['まいあさ 7じに おきます。', 'Every morning I get up at 7.', 'Maiasa shichi-ji ni okimasu.'],
    ['あさごはんに パンを たべます。', 'For breakfast I eat bread.', 'Asagohan ni pan o tabemasu.'], ['でんしゃで がっこうに いきます。', 'I go to school by train.', 'Densha de gakkō ni ikimasu.'],
    ['ひるやすみに ともだちと はなします。', 'At lunch break I talk with my friends.', 'Hiruyasumi ni tomodachi to hanashimasu.'], ['よる、テレビを みます。', 'In the evening I watch TV.', 'Yoru, terebi o mimasu.'], ['11じに ねます。', 'I go to bed at 11.', 'Jūichi-ji ni nemasu.']],
    g: [['すんでいます', 'live (sunde imasu)'], ['まいあさ', 'every morning (maiasa)'], ['おきます', 'get up (okimasu)'], ['あさごはん', 'breakfast (asagohan)'], ['でんしゃ', 'train (densha)'], ['がっこう', 'school (gakkō)'], ['ともだち', 'friend (tomodachi)'], ['はなします', 'talk (hanashimasu)'], ['みます', 'watch, see (mimasu)'], ['ねます', 'sleep, go to bed (nemasu)']],
    q: [{ q: 'When does Yuki get up?', o: ['6:00', '7:00', '11:00'], a: 1 }, { q: 'How does she go to school?', o: ['By train', 'By bus', 'On foot'], a: 0 }, { q: 'What does she do in the evening?', o: ['Reads', 'Watches TV', 'Studies'], a: 1 }] },

  { id: 'zh-a1-wang', lang: 'zh', level: 'A1', icon: '🥟', title: '我的家', en: 'My family', s: [
    ['我叫王明。', 'My name is Wang Ming.', 'Wǒ jiào Wáng Míng.'], ['我是学生。', 'I am a student.', 'Wǒ shì xuéshēng.'], ['我家有四口人。', 'There are four people in my family.', 'Wǒ jiā yǒu sì kǒu rén.'],
    ['爸爸、妈妈、姐姐和我。', 'Dad, mum, my older sister and me.', 'Bàba, māma, jiějie hé wǒ.'], ['我每天早上喝茶。', 'Every morning I drink tea.', 'Wǒ měitiān zǎoshang hē chá.'],
    ['我喜欢吃饺子。', 'I like eating dumplings.', 'Wǒ xǐhuan chī jiǎozi.'], ['周末我和朋友去公园。', 'At the weekend I go to the park with friends.', 'Zhōumò wǒ hé péngyou qù gōngyuán.']],
    g: [['叫', 'to be called (jiào)'], ['学生', 'student (xuéshēng)'], ['口', 'measure word for family members (kǒu)'], ['姐姐', 'older sister (jiějie)'], ['每天', 'every day (měitiān)'], ['喝茶', 'drink tea (hē chá)'], ['喜欢', 'to like (xǐhuan)'], ['饺子', 'dumplings (jiǎozi)'], ['周末', 'weekend (zhōumò)'], ['公园', 'park (gōngyuán)']],
    q: [{ q: 'How many people are in Wang Ming’s family?', o: ['Three', 'Four', 'Five'], a: 1 }, { q: 'What does he drink in the morning?', o: ['Coffee', 'Milk', 'Tea'], a: 2 }, { q: 'What does he like to eat?', o: ['Dumplings', 'Rice', 'Noodles'], a: 0 }] }
];
