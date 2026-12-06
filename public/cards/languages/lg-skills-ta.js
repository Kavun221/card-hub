/*
 * lg-skills-ta.js – Tamil reading texts and writing tasks (A1–B2) for the Languages card.
 *   Same format as lg-skills-no.js. Tamil extras: texts have "tr" (the text in Latin letters,
 *   shown on request) and translate tasks accept Latin spelling too ("tr": [accepted spellings]).
 *   Written texts use standard (written) Tamil; spoken Tamil is often shorter.
 *   Tip: ask a Tamil speaker to check new texts – corrections are very welcome.
 */
window.LANGS = window.LANGS || {};
Object.assign(LANGS.ta, {
  read: {
    A1: [
      { id: 'ravi', title: 'ரவி (Ravi)', text: 'என் பெயர் ரவி. நான் சென்னையில் வசிக்கிறேன். எனக்கு ஒரு தங்கை இருக்கிறாள். அவள் பெயர் மீனா. நாங்கள் தினமும் காலையில் டீ குடிக்கிறோம்.',
        tr: 'en peyar ravi. naan chennaiyil vasikkiren. enakku oru thangai irukkiraal. aval peyar meena. naangal dhinamum kaalaiyil tee kudikkirom.',
        words: [['வசிக்கிறேன் (vasikkiren)', 'I live'], ['தங்கை (thangai)', 'younger sister'], ['தினமும் (dhinamum)', 'every day'], ['காலையில் (kaalaiyil)', 'in the morning'], ['குடிக்கிறோம் (kudikkirom)', 'we drink']],
        q: [{ q: 'Where does Ravi live?', o: ['Madurai', 'Chennai', 'Oslo'], a: 1 }, { q: 'Who is Meena?', o: ['His younger sister', 'His mother', 'His friend'], a: 0 }, { q: 'What do they drink every morning?', o: ['Coffee', 'Milk', 'Tea'], a: 2 }] }
    ],
    A2: [
      { id: 'kadai', title: 'கடையில் (At the shop)', text: 'நேற்று நான் கடைக்குப் போனேன். நான் பழங்களும் பாலும் வாங்கினேன். கடை பெரியதாக இருந்தது. பிறகு நான் வீட்டுக்கு வந்து சமைத்தேன்.',
        tr: 'netru naan kadaikku ponen. naan pazhangalum paalum vaanginen. kadai periyadhaaga irundhadhu. piragu naan veettukku vandhu samaithen.',
        words: [['கடைக்கு (kadaikku)', 'to the shop'], ['வாங்கினேன் (vaanginen)', 'I bought'], ['பெரியதாக (periyadhaaga)', 'big'], ['பிறகு (piragu)', 'afterwards'], ['சமைத்தேன் (samaithen)', 'I cooked']],
        q: [{ q: 'When did the writer go to the shop?', o: ['Today', 'Yesterday', 'Tomorrow'], a: 1 }, { q: 'What did they buy?', o: ['Fruit and milk', 'Rice and salt', 'Bread'], a: 0 }, { q: 'What did they do at home?', o: ['Slept', 'Cooked', 'Read a book'], a: 1 }] }
    ],
    B1: [
      { id: 'velai', title: 'என் வேலை நாள் (My work day)', text: 'நான் ஒரு அலுவலகத்தில் வேலை செய்கிறேன். தினமும் காலை எட்டு மணிக்கு பேருந்தில் வேலைக்குச் செல்கிறேன். காலையில் மின்னஞ்சல்களைப் படிக்கிறேன். மதியம் சக ஊழியர்களுடன் சாப்பிடுகிறேன். மாலையில் சில நேரம் கூட்டங்கள் இருக்கும். வேலை கடினமாக இருந்தாலும் எனக்கு மிகவும் பிடிக்கும்.',
        tr: 'naan oru aluvalagathil velai seigiren. dhinamum kaalai ettu manikku perundhil velaikku chelgiren. kaalaiyil minnanjalgalai padikkiren. madhiyam saga oozhiyargaludan saappidugiren. maalaiyil sila neram koottangal irukkum. velai kadinamaaga irundhaalum enakku migavum pidikkum.',
        words: [['அலுவலகம் (aluvalagam)', 'office'], ['மின்னஞ்சல் (minnanjal)', 'email'], ['மதியம் (madhiyam)', 'midday'], ['சக ஊழியர்கள் (saga oozhiyargal)', 'colleagues'], ['கடினமாக (kadinamaaga)', 'hard, difficult'], ['மிகவும் (migavum)', 'very much']],
        q: [{ q: 'How does the writer go to work?', o: ['By train', 'By bus', 'On foot'], a: 1 }, { q: 'What do they do in the morning?', o: ['Read emails', 'Have meetings', 'Eat lunch'], a: 0 }, { q: 'How do they feel about the job?', o: ['They dislike it', 'They like it very much, even if it is hard', 'It is boring'], a: 1 }] }
    ],
    B2: [
      { id: 'pongal', title: 'பொங்கல் பண்டிகை (Pongal)', text: 'பொங்கல் தமிழர்களின் முக்கியமான அறுவடைத் திருவிழா. இது தை மாதத்தில், பொதுவாக ஜனவரி நடுவில் கொண்டாடப்படுகிறது. மக்கள் புதிய அரிசியைப் பாலில் சமைக்கிறார்கள். பானை பொங்கி வழியும்போது "பொங்கலோ பொங்கல்!" என்று சொல்கிறார்கள். இந்த விழா சூரியனுக்கும் விவசாயிகளுக்கும் நன்றி சொல்லும் ஒரு வழியாகும். குடும்பங்கள் ஒன்றாகக் கூடி, வீடுகளை கோலங்களால் அலங்கரிக்கின்றன.',
        tr: 'pongal thamizhargalin mukkiyamaana aruvadai thiruvizhaa. idhu thai maadhathil, podhuvaaga janavari naduvil kondaadappadugiradhu. makkal pudhiya arisiyai paalil samaikkiraargal. paanai pongi vazhiyumbodhu "pongalo pongal!" endru solgiraargal. indha vizhaa sooriyanukkum vivasaayigalukkum nandri sollum oru vazhiyaagum. kudumbangal ondraaga koodi, veedugalai kolangalaal alangarikkindrana.',
        words: [['அறுவடை (aruvadai)', 'harvest'], ['திருவிழா (thiruvizhaa)', 'festival'], ['கொண்டாடப்படுகிறது (kondaadappadugiradhu)', 'is celebrated'], ['பானை (paanai)', 'clay pot'], ['விவசாயிகள் (vivasaayigal)', 'farmers'], ['கோலம் (kolam)', 'rice-flour drawing at the door']],
        q: [{ q: 'What kind of festival is Pongal?', o: ['A harvest festival', 'A new year for schools', 'A sports day'], a: 0 }, { q: 'When is it usually celebrated?', o: ['In the middle of January', 'In July', 'In December'], a: 0 }, { q: 'Who is thanked during Pongal?', o: ['Teachers', 'The sun and the farmers', 'Shopkeepers'], a: 1 }] }
    ]
  },
  write: {
    A1: [
      { t: 'order', s: 'என் பெயர் ரவி', en: 'My name is Ravi' }, { t: 'order', s: 'நான் நன்றாக இருக்கிறேன்', en: 'I am fine' },
      { t: 'fill', s: 'எனக்கு ___ வேண்டும்.', o: ['தண்ணீர்', 'நேற்று', 'நீலம்'], a: 0, en: 'I want water.' },
      { t: 'translate', en: 'Thank you', a: ['நன்றி'], tr: ['nandri', 'nanri'] }, { t: 'translate', en: 'Hello', a: ['வணக்கம்'], tr: ['vanakkam'] },
      { t: 'free', prompt: 'Write 2–3 sentences about yourself in Tamil (script or Latin letters): your name and where you live.', model: 'என் பெயர் புவெல். நான் நார்வேயில் வசிக்கிறேன். (en peyar Buell. naan naarvaeyil vasikkiren.)', keys: ['பெயர்|peyar', 'வசிக்கிறேன்|vasikkiren'], min: 4 }
    ],
    A2: [
      { t: 'order', s: 'நேற்று நான் கடைக்குப் போனேன்', en: 'Yesterday I went to the shop' }, { t: 'order', s: 'இது என்ன', en: 'What is this?' },
      { t: 'fill', s: 'கழிப்பறை ___?', o: ['எங்கே', 'எப்போது', 'யார்'], a: 0, en: 'Where is the toilet?' },
      { t: 'translate', en: 'I don’t understand', a: ['எனக்கு புரியவில்லை'], tr: ['enakku puriyavillai'] }, { t: 'translate', en: 'Please speak slowly', a: ['மெதுவாக பேசுங்கள்'], tr: ['medhuvaaga pesungal', 'methuvaaga pesungal'] },
      { t: 'free', prompt: 'Write what you did yesterday – 2–3 short sentences (script or Latin letters).', model: 'நேற்று நான் வேலைக்குப் போனேன். மாலையில் நான் சமைத்தேன். (netru naan velaikku ponen. maalaiyil naan samaithen.)', keys: ['நேற்று|netru'], min: 5 }
    ],
    B1: [
      { t: 'order', s: 'எனக்கு உடம்பு சரியில்லை', en: 'I am not feeling well' }, { t: 'order', s: 'நான் நேற்று புத்தகம் படித்தேன்', en: 'I read a book yesterday' },
      { t: 'fill', s: 'நான் தமிழ் படிக்கிறேன் ___ என் குடும்பம் தமிழ் பேசுகிறது.', o: ['ஏனென்றால்', 'ஆனால்', 'அதனால்'], a: 0, en: 'I study Tamil because my family speaks Tamil.' },
      { t: 'translate', en: 'Where is the railway station?', a: ['ரயில் நிலையம் எங்கே'], tr: ['rayil nilaiyam engae', 'rayil nilaiyam enge'] },
      { t: 'translate', en: 'I like it', a: ['எனக்கு பிடிக்கும்'], tr: ['enakku pidikkum'] },
      { t: 'free', prompt: 'Write about a trip you made – where you went and what you liked (4–5 sentences, past tense).', model: 'கடந்த வருடம் நான் மதுரைக்குப் போனேன். நான் மீனாட்சி கோயிலைப் பார்த்தேன். உணவு மிகவும் நன்றாக இருந்தது. எனக்கு அந்த பயணம் மிகவும் பிடித்தது.', keys: ['போனேன்|ponen', 'பிடித்தது|pidithadhu'], min: 12 }
    ],
    B2: [
      { t: 'order', s: 'தாமதத்திற்கு மன்னிக்கவும்', en: 'Sorry for the delay' }, { t: 'order', s: 'உங்கள் உதவிக்கு மிகவும் நன்றி', en: 'Thank you very much for your help' },
      { t: 'fill', s: 'வேலை கடினமாக ___ எனக்கு பிடிக்கும்.', o: ['இருந்தாலும்', 'ஏனென்றால்', 'முதலில்'], a: 0, en: 'Even though the work is hard, I like it.' },
      { t: 'translate', en: 'What is your opinion?', a: ['உங்கள் கருத்து என்ன'], tr: ['ungal karuthu enna'] },
      { t: 'free', prompt: 'Describe a festival or tradition you know (5–6 sentences). Use முதலில் / பிறகு / இறுதியாக.', model: 'தீபாவளி ஒளியின் பண்டிகை. முதலில் மக்கள் அதிகாலையில் எழுந்து குளிக்கிறார்கள். பிறகு புதிய ஆடைகளை அணிந்து இனிப்புகள் சாப்பிடுகிறார்கள். மாலையில் விளக்குகள் ஏற்றுகிறார்கள். இறுதியாக பட்டாசு வெடித்து கொண்டாடுகிறார்கள்.', keys: ['முதலில்|mudhalil', 'பிறகு|piragu'], min: 18 }
    ]
  }
});
