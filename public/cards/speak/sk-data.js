/*
 * sk-data.js – Speaking practice: the conversation prompts (Norwegian + Tamil)
 *   SK_DATA.<lang> = [{ d, q, tr?, en, say: [suggested answers], keys: [words a free answer should contain] }]
 *     d    difficulty 1 (first words) … 10 (B2 discussion) – the adaptive coach picks around your level
 *     q    the question Card Hub asks (read out loud)       tr  Latin letters (Tamil)
 *     say  answers you can repeat: 'text' or ['text', 'latin letters', [other spellings the recognizer may give]]; {name} = your name
 *     keys a free answer counts as an answer when it contains one of these (a|b = either)
 *   Difficulty ↔ level: 1–2 A1 · 3–4 A2 · 5–7 B1 · 8–10 B2
 */
window.SK_DATA = {
  no: [
    { d: 1, q: 'Hei!', en: 'Hi!', say: ['Hei!', 'Hei, hvordan går det?'], keys: ['hei|hallo'] },
    { d: 1, q: 'Hva heter du?', en: 'What is your name?', say: ['Jeg heter {name}.'], keys: ['heter'] },
    { d: 1, q: 'Hvordan har du det?', en: 'How are you?', say: ['Bra, takk!', 'Jeg har det bra, takk.'], keys: ['bra|fint|greit|godt'] },
    { d: 2, q: 'Hvor kommer du fra?', en: 'Where are you from?', say: ['Jeg kommer fra Norge.', 'Jeg kommer fra Sri Lanka.'], keys: ['kommer fra|fra'] },
    { d: 2, q: 'Hvor bor du?', en: 'Where do you live?', say: ['Jeg bor i Oslo.', 'Jeg bor i Norge.'], keys: ['bor'] },
    { d: 2, q: 'Snakker du norsk?', en: 'Do you speak Norwegian?', say: ['Ja, litt.', 'Jeg snakker litt norsk.'], keys: ['litt|ja|snakker'] },
    { d: 3, q: 'Hva liker du å drikke?', en: 'What do you like to drink?', say: ['Jeg liker kaffe.', 'Jeg liker å drikke te.'], keys: ['liker'] },
    { d: 3, q: 'Har du søsken?', en: 'Do you have siblings?', say: ['Ja, jeg har en bror.', 'Nei, jeg har ingen søsken.'], keys: ['bror|søster|søsken'] },
    { d: 3, q: 'Hva er klokka?', en: 'What time is it?', say: ['Klokka er tre.', 'Den er halv fire.'], keys: ['klokka|halv|kvart'] },
    { d: 4, q: 'Hva skal du gjøre i helgen?', en: 'What are you doing this weekend?', say: ['I helgen skal jeg gå på tur.', 'Jeg skal besøke venner.'], keys: ['skal'] },
    { d: 4, q: 'Hva jobber du med?', en: 'What do you work with?', say: ['Jeg jobber med IT.', 'Jeg jobber som konsulent.'], keys: ['jobber|jobb'] },
    { d: 4, q: 'Hvor mye koster kaffen?', en: 'How much is the coffee?', say: ['Den koster femti kroner.'], keys: ['koster|kroner'] },
    { d: 5, q: 'Hva gjorde du i går?', en: 'What did you do yesterday?', say: ['I går jobbet jeg og så en film.', 'Jeg var hjemme i går.'], keys: ['i går|var|jobbet|gikk|så'] },
    { d: 5, q: 'Hvorfor lærer du norsk?', en: 'Why are you learning Norwegian?', say: ['Jeg lærer norsk fordi jeg bor i Norge.'], keys: ['fordi'] },
    { d: 5, q: 'Hva liker du å gjøre på fritiden?', en: 'What do you like doing in your free time?', say: ['På fritiden liker jeg å lese og trene.'], keys: ['liker'] },
    { d: 6, q: 'Hvordan kommer du deg til jobben?', en: 'How do you get to work?', say: ['Jeg tar bussen til jobben.', 'Jeg sykler til jobben.'], keys: ['buss|sykler|kjører|går|tar|tog'] },
    { d: 6, q: 'Hva synes du om norsk mat?', en: 'What do you think of Norwegian food?', say: ['Jeg synes norsk mat er god, spesielt fisk.'], keys: ['synes|liker'] },
    { d: 6, q: 'Har du vært i Bergen?', en: 'Have you been to Bergen?', say: ['Ja, jeg har vært i Bergen to ganger.', 'Nei, jeg har aldri vært der.'], keys: ['har vært|aldri'] },
    { d: 7, q: 'Hva var den beste ferien du har hatt?', en: 'What was the best holiday you have had?', say: ['Den beste ferien var i Tromsø, fordi vi så nordlyset.'], keys: ['ferie|var'] },
    { d: 7, q: 'Hva gjør du hvis du blir syk?', en: 'What do you do if you get ill?', say: ['Hvis jeg blir syk, ringer jeg legen og hviler.'], keys: ['hvis|lege|hviler'] },
    { d: 7, q: 'Fortell om en vanlig dag.', en: 'Tell me about a normal day.', say: ['Jeg står opp klokka sju, jobber til fire og trener om kvelden.'], keys: ['står opp|jobber|kvelden'] },
    { d: 8, q: 'Er det bedre å bo i byen eller på landet?', en: 'Is it better to live in the city or the countryside?', say: ['På den ene siden er byen praktisk, men på den andre siden er landet roligere.'], keys: ['på den ene siden|fordi|synes|mener'] },
    { d: 8, q: 'Hva er fordelene med å jobbe hjemmefra?', en: 'What are the advantages of working from home?', say: ['En fordel er at man sparer tid, men det kan bli ensomt.'], keys: ['fordel|sparer|tid'] },
    { d: 9, q: 'Hvordan kan vi ta bedre vare på miljøet?', en: 'How can we take better care of the environment?', say: ['Vi kan bruke mindre plast og reise mer kollektivt.'], keys: ['kan|mindre|miljø'] },
    { d: 9, q: 'Hva betyr friluftsliv for deg?', en: 'What does outdoor life mean to you?', say: ['For meg betyr friluftsliv frihet og ro i naturen.'], keys: ['natur|betyr'] },
    { d: 10, q: 'Beskriv en utfordring du har løst på jobben.', en: 'Describe a challenge you solved at work.', say: ['Vi hadde en kort frist, så jeg laget en plan og fordelte oppgavene i teamet.'], keys: ['frist|plan|løste|laget'] },
    { d: 10, q: 'Hva mener du om dugnad?', en: 'What do you think about “dugnad”?', say: ['Jeg mener at dugnad skaper fellesskap, selv om det kan føles som press.'], keys: ['mener|fellesskap|selv om'] }
  ],
  ta: [
    { d: 1, q: 'வணக்கம்!', tr: 'vanakkam!', en: 'Hello!', say: [['வணக்கம்!', 'vanakkam!']], keys: ['வணக்கம்'] },
    { d: 1, q: 'உங்கள் பெயர் என்ன?', tr: 'ungal peyar enna?', en: 'What is your name?', say: [['என் பெயர் {name}.', 'en peyar {name}.']], keys: ['பெயர்'] },
    { d: 1, q: 'நீங்கள் எப்படி இருக்கிறீர்கள்?', tr: 'neengal eppadi irukkireergal?', en: 'How are you?', say: [['நான் நன்றாக இருக்கிறேன்.', 'naan nandraaga irukkiren.']], keys: ['நன்றாக|நல்லா'] },
    { d: 2, q: 'நீங்கள் எங்கே வசிக்கிறீர்கள்?', tr: 'neengal engae vasikkireergal?', en: 'Where do you live?', say: [['நான் நார்வேயில் வசிக்கிறேன்.', 'naan naarvaeyil vasikkiren.']], keys: ['வசிக்கிறேன்|இருக்கிறேன்'] },
    { d: 2, q: 'உங்களுக்கு தமிழ் தெரியுமா?', tr: 'ungalukku thamizh theriyumaa?', en: 'Do you know Tamil?', say: [['கொஞ்சம் தெரியும்.', 'konjam theriyum.'], ['எனக்கு கொஞ்சம் தமிழ் தெரியும்.', 'enakku konjam thamizh theriyum.']], keys: ['தெரியும்'] },
    { d: 3, q: 'உங்களுக்கு என்ன குடிக்க பிடிக்கும்?', tr: 'ungalukku enna kudikka pidikkum?', en: 'What do you like to drink?', say: [['எனக்கு டீ பிடிக்கும்.', 'enakku tee pidikkum.'], ['எனக்கு காபி பிடிக்கும்.', 'enakku kaapi pidikkum.']], keys: ['பிடிக்கும்'] },
    { d: 3, q: 'உங்கள் குடும்பத்தில் எத்தனை பேர்?', tr: 'ungal kudumbathil ethanai per?', en: 'How many people are in your family?', say: [['என் குடும்பத்தில் நான்கு பேர்.', 'en kudumbathil naangu per.']], keys: ['பேர்'] },
    { d: 4, q: 'நீங்கள் என்ன வேலை செய்கிறீர்கள்?', tr: 'neengal enna velai seigireergal?', en: 'What work do you do?', say: [['நான் ஐடி துறையில் வேலை செய்கிறேன்.', 'naan IT thuraiyil velai seigiren.']], keys: ['வேலை'] },
    { d: 4, q: 'இது எவ்வளவு?', tr: 'idhu evvalavu?', en: 'How much is this?', say: [['இது நூறு ரூபாய்.', 'idhu nooru roobaai.']], keys: ['ரூபாய்'] },
    { d: 5, q: 'நேற்று என்ன செய்தீர்கள்?', tr: 'netru enna seidheergal?', en: 'What did you do yesterday?', say: [['நேற்று நான் வேலைக்குப் போனேன்.', 'netru naan velaikku ponen.']], keys: ['நேற்று|போனேன்|செய்தேன்'] },
    { d: 5, q: 'நீங்கள் ஏன் தமிழ் படிக்கிறீர்கள்?', tr: 'neengal yen thamizh padikkireergal?', en: 'Why are you learning Tamil?', say: [['என் குடும்பம் தமிழ் பேசுவதால் நான் தமிழ் படிக்கிறேன்.', 'en kudumbam thamizh pesuvadhaal naan thamizh padikkiren.']], keys: ['படிக்கிறேன்|ஏனென்றால்|பேசுவதால்'] },
    { d: 6, q: 'உங்களுக்கு உடம்பு எப்படி இருக்கிறது?', tr: 'ungalukku udambu eppadi irukkiradhu?', en: 'How is your health?', say: [['எனக்கு தலை வலிக்கிறது.', 'enakku thalai valikkiradhu.'], ['நான் நன்றாக இருக்கிறேன்.', 'naan nandraaga irukkiren.']], keys: ['வலிக்கிறது|நன்றாக'] },
    { d: 6, q: 'எங்கே போகிறீர்கள்?', tr: 'engae pogireergal?', en: 'Where are you going?', say: [['நான் ரயில் நிலையத்துக்குப் போகிறேன்.', 'naan rayil nilaiyathukku pogiren.']], keys: ['போகிறேன்'] },
    { d: 7, q: 'உங்களுக்கு பிடித்த பண்டிகை எது?', tr: 'ungalukku piditha pandigai edhu?', en: 'Which is your favourite festival?', say: [['எனக்கு பொங்கல் மிகவும் பிடிக்கும்.', 'enakku pongal migavum pidikkum.']], keys: ['பிடிக்கும்|பொங்கல்|தீபாவளி'] },
    { d: 7, q: 'கடந்த வாரம் என்ன செய்தீர்கள்?', tr: 'kadandha vaaram enna seidheergal?', en: 'What did you do last week?', say: [['கடந்த வாரம் நான் நண்பர்களைப் பார்த்தேன்.', 'kadandha vaaram naan nanbargalai paarthen.']], keys: ['பார்த்தேன்|போனேன்|செய்தேன்'] },
    { d: 8, q: 'உங்கள் வேலையைப் பற்றி சொல்லுங்கள்.', tr: 'ungal velaiyai patri sollungal.', en: 'Tell me about your work.', say: [['நான் ஒரு அலுவலகத்தில் வேலை செய்கிறேன். வேலை கடினமாக இருந்தாலும் எனக்கு பிடிக்கும்.', 'naan oru aluvalagathil velai seigiren. velai kadinamaaga irundhaalum enakku pidikkum.']], keys: ['வேலை'] },
    { d: 9, q: 'சுற்றுச்சூழலைப் பாதுகாக்க நாம் என்ன செய்யலாம்?', tr: 'sutruchoozhalai paadhukaakka naam enna seiyalaam?', en: 'What can we do to protect the environment?', say: [['நாம் குறைவாக பிளாஸ்டிக் பயன்படுத்தலாம்.', 'naam kuraivaaga plastic payanpaduthalaam.']], keys: ['பயன்படுத்தலாம்|செய்யலாம்|குறைவாக'] },
    { d: 10, q: 'பொங்கல் பண்டிகையை எப்படி கொண்டாடுவீர்கள்?', tr: 'pongal pandigaiyai eppadi kondaaduveergal?', en: 'How do you celebrate Pongal?', say: [['முதலில் வீட்டை கோலத்தால் அலங்கரிப்போம். பிறகு பொங்கல் சமைப்போம்.', 'mudhalil veettai kolathaal alangarippom. piragu pongal samaippom.']], keys: ['முதலில்|பிறகு'] }
  ],
  de: [
    { d: 1, q: 'Hallo!', en: 'Hello!', say: ['Hallo!', 'Hallo, wie geht’s?'], keys: ['hallo'] },
    { d: 1, q: 'Wie heißt du?', en: 'What is your name?', say: ['Ich heiße {name}.'], keys: ['heiße|bin'] },
    { d: 1, q: 'Wie geht es dir?', en: 'How are you?', say: ['Gut, danke!', 'Mir geht es gut, danke.'], keys: ['gut'] },
    { d: 2, q: 'Woher kommst du?', en: 'Where are you from?', say: ['Ich komme aus Norwegen.'], keys: ['komme aus'] },
    { d: 2, q: 'Wo wohnst du?', en: 'Where do you live?', say: ['Ich wohne in Oslo.'], keys: ['wohne'] },
    { d: 3, q: 'Was trinkst du gern?', en: 'What do you like to drink?', say: ['Ich trinke gern Kaffee.'], keys: ['trinke|gern'] },
    { d: 4, q: 'Was machst du am Wochenende?', en: 'What are you doing at the weekend?', say: ['Am Wochenende gehe ich wandern.'], keys: ['wochenende|gehe|mache'] },
    { d: 5, q: 'Was hast du gestern gemacht?', en: 'What did you do yesterday?', say: ['Gestern habe ich gearbeitet.'], keys: ['habe|gestern|bin'] }
  ],
  fr: [
    { d: 1, q: 'Bonjour !', en: 'Hello!', say: ['Bonjour !', 'Bonjour, ça va ?'], keys: ['bonjour|salut'] },
    { d: 1, q: 'Comment tu t’appelles ?', en: 'What is your name?', say: ['Je m’appelle {name}.'], keys: ['appelle|suis'] },
    { d: 1, q: 'Comment ça va ?', en: 'How are you?', say: ['Ça va bien, merci.'], keys: ['bien|ça va'] },
    { d: 2, q: 'Tu viens d’où ?', en: 'Where are you from?', say: ['Je viens de Norvège.'], keys: ['viens'] },
    { d: 2, q: 'Où est-ce que tu habites ?', en: 'Where do you live?', say: ['J’habite à Oslo.'], keys: ['habite'] },
    { d: 3, q: 'Qu’est-ce que tu aimes boire ?', en: 'What do you like to drink?', say: ['J’aime le café.'], keys: ['aime'] },
    { d: 4, q: 'Qu’est-ce que tu fais ce week-end ?', en: 'What are you doing this weekend?', say: ['Ce week-end, je vais faire une randonnée.'], keys: ['vais|week-end|weekend'] },
    { d: 5, q: 'Qu’est-ce que tu as fait hier ?', en: 'What did you do yesterday?', say: ['Hier, j’ai travaillé.'], keys: ['hier|ai'] }
  ],
  zh: [
    { d: 1, q: '你好！', tr: 'nǐ hǎo!', en: 'Hello!', say: [['你好！', 'nǐ hǎo!']], keys: ['你好'] },
    { d: 1, q: '你叫什么名字？', tr: 'nǐ jiào shénme míngzi?', en: 'What is your name?', say: [['我叫{name}。', 'wǒ jiào {name}.']], keys: ['叫'] },
    { d: 1, q: '你好吗？', tr: 'nǐ hǎo ma?', en: 'How are you?', say: [['我很好，谢谢。', 'wǒ hěn hǎo, xièxie.']], keys: ['好'] },
    { d: 2, q: '你是哪国人？', tr: 'nǐ shì nǎ guó rén?', en: 'Which country are you from?', say: [['我是挪威人。', 'wǒ shì Nuówēi rén.']], keys: ['人'] },
    { d: 2, q: '你住在哪儿？', tr: 'nǐ zhù zài nǎr?', en: 'Where do you live?', say: [['我住在奥斯陆。', 'wǒ zhù zài Àosīlù.']], keys: ['住'] },
    { d: 3, q: '你喜欢喝什么？', tr: 'nǐ xǐhuan hē shénme?', en: 'What do you like to drink?', say: [['我喜欢喝茶。', 'wǒ xǐhuan hē chá.']], keys: ['喜欢'] }
  ],
  ja: [
    { d: 1, q: 'こんにちは！', tr: 'konnichiwa!', en: 'Hello!', say: [['こんにちは！', 'konnichiwa!', ['今日は']]], keys: ['こんにちは|今日は'] },
    { d: 1, q: 'おなまえは？', tr: 'onamae wa?', en: 'What is your name?', say: [['わたしは{name}です。', 'watashi wa {name} desu.', ['私は{name}です']]], keys: ['です'] },
    { d: 1, q: 'おげんきですか？', tr: 'ogenki desu ka?', en: 'How are you?', say: [['はい、げんきです。', 'hai, genki desu.', ['はい元気です', 'はい、元気です']]], keys: ['げんき|元気'] },
    { d: 2, q: 'どこからきましたか？', tr: 'doko kara kimashita ka?', en: 'Where are you from?', say: [['ノルウェーからきました。', 'Noruwē kara kimashita.', ['ノルウェーから来ました']]], keys: ['きました|来ました'] },
    { d: 3, q: 'なにをのみますか？', tr: 'nani o nomimasu ka?', en: 'What will you drink?', say: [['おちゃをのみます。', 'ocha o nomimasu.', ['お茶を飲みます']], ['コーヒーをのみます。', 'kōhī o nomimasu.', ['コーヒーを飲みます']]], keys: ['のみます|飲みます'] },
    { d: 4, q: 'しゅうまつはなにをしますか？', tr: 'shūmatsu wa nani o shimasu ka?', en: 'What do you do at the weekend?', say: [['ともだちとあいます。', 'tomodachi to aimasu.', ['友達と会います']]], keys: ['あいます|会います|します|いきます|行きます'] }
  ]
};
