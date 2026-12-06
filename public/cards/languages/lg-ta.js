/*
 * lg-ta.js – Tamil course data for the Languages card.
 *   Items: [Tamil script, English, pronunciation in Latin letters].
 *   The first unit teaches the vowels of the Tamil script. Levels B1–C2 list their topics –
 *   their lessons are added later, together. Pronunciation uses the device's Tamil voice (ta-IN)
 *   if it has one; the Latin spelling always shows how to say it.
 *   Spoken Tamil often differs from written Tamil – the course starts with common, polite forms.
 */
window.LANGS = window.LANGS || {};
LANGS.ta = {
  id: 'ta', name: 'Tamil', native: 'தமிழ்', flag: '🇮🇳', tts: 'ta-IN', translit: true,
  levels: [
    { id: 'A1', name: 'Beginner', units: [
      { id: 'vowels', icon: '🔤', title: 'Script: vowels', tip: 'Tamil has 12 vowels (உயிர் எழுத்து, uyir eḻuttu). Short and long pairs: அ a / ஆ aa.', items: [
        ['அ', 'a (as in “about”)', 'a'], ['ஆ', 'aa (as in “father”)', 'aa'], ['இ', 'i (as in “sit”)', 'i'], ['ஈ', 'ee (as in “see”)', 'ee'], ['உ', 'u (as in “put”)', 'u'], ['ஊ', 'oo (as in “food”)', 'oo'],
        ['எ', 'e (as in “bet”)', 'e'], ['ஏ', 'ay (as in “day”)', 'ae'], ['ஐ', 'ai (as in “eye”)', 'ai'], ['ஒ', 'o (short o)', 'o'], ['ஓ', 'oh (long o)', 'oa'], ['ஔ', 'au (as in “now”)', 'au']] },
      { id: 'greet', icon: '🙏', title: 'Greetings', tip: '“Vanakkam” is used for hello and goodbye, often with palms pressed together.', items: [
        ['வணக்கம்', 'Hello (greeting)', 'vanakkam'], ['நன்றி', 'Thank you', 'nandri'], ['ஆமாம்', 'Yes', 'aamaam'], ['இல்லை', 'No', 'illai'], ['மன்னிக்கவும்', 'Sorry / excuse me', 'mannikkavum'],
        ['போய் வருகிறேன்', 'Goodbye (I’ll go and come back)', 'poi varugiren'], ['சரி', 'Okay', 'sari'], ['பரவாயில்லை', 'It’s okay / never mind', 'paravaayillai']] },
      { id: 'intro', icon: '🙋', title: 'About me', tip: '“நீங்கள்” (neengal) is the polite “you”; “நீ” (nee) is for close friends and children.', items: [
        ['உங்கள் பெயர் என்ன?', 'What is your name? (polite)', 'ungal peyar enna?'], ['என் பெயர் …', 'My name is …', 'en peyar …'], ['நீங்கள் எப்படி இருக்கிறீர்கள்?', 'How are you? (polite)', 'neengal eppadi irukkireergal?'],
        ['நான் நன்றாக இருக்கிறேன்', 'I am fine', 'naan nandraaga irukkiren'], ['நான் நார்வேயில் வசிக்கிறேன்', 'I live in Norway', 'naan naarvaeyil vasikkiren'], ['எனக்கு கொஞ்சம் தமிழ் தெரியும்', 'I know a little Tamil', 'enakku konjam tamil theriyum'],
        ['எனக்கு புரியவில்லை', 'I don’t understand', 'enakku puriyavillai']] },
      { id: 'numbers', icon: '🔢', title: 'Numbers 1–10', tip: 'Today Tamil is written with ordinary digits (1, 2, 3); the words are what you need.', items: [
        ['ஒன்று', 'one', 'ondru'], ['இரண்டு', 'two', 'irandu'], ['மூன்று', 'three', 'moondru'], ['நான்கு', 'four', 'naangu'], ['ஐந்து', 'five', 'aindhu'], ['ஆறு', 'six', 'aaru'], ['ஏழு', 'seven', 'aezhu'], ['எட்டு', 'eight', 'ettu'], ['ஒன்பது', 'nine', 'onbadhu'], ['பத்து', 'ten', 'pathu']] },
      { id: 'family', icon: '👨‍👩‍👧', title: 'Family', tip: 'Tamil has separate words for older and younger siblings: அண்ணன் (older brother), தம்பி (younger brother).', items: [
        ['அம்மா', 'mother', 'amma'], ['அப்பா', 'father', 'appa'], ['அண்ணன்', 'older brother', 'annan'], ['தம்பி', 'younger brother', 'thambi'], ['அக்கா', 'older sister', 'akka'], ['தங்கை', 'younger sister', 'thangai'],
        ['பாட்டி', 'grandmother', 'paatti'], ['தாத்தா', 'grandfather', 'thaatha'], ['குடும்பம்', 'family', 'kudumbam'], ['நண்பன்', 'friend (male)', 'nanban']] },
      { id: 'food', icon: '🍛', title: 'Food & drink', tip: '“Saappidunga!” – “Please eat!” – is a warm invitation you will hear a lot.', items: [
        ['தண்ணீர்', 'water', 'thanneer'], ['சாப்பாடு', 'food / meal', 'saappaadu'], ['சோறு', 'cooked rice', 'soru'], ['பால்', 'milk', 'paal'], ['காபி', 'coffee', 'kaapi'], ['டீ', 'tea', 'tee'],
        ['பழம்', 'fruit', 'pazham'], ['உப்பு', 'salt', 'uppu'], ['சாப்பிடுங்கள்', 'Please eat (polite)', 'saappidungal']] },
      { id: 'everyday', icon: '🏠', title: 'Everyday words', tip: 'Many Tamil nouns end in -ம் (-m): புத்தகம் puthagam (book), நேரம் neram (time).', items: [
        ['வீடு', 'house / home', 'veedu'], ['பள்ளி', 'school', 'palli'], ['வேலை', 'work / job', 'velai'], ['புத்தகம்', 'book', 'puthagam'], ['நாய்', 'dog', 'naai'], ['பூனை', 'cat', 'poonai'],
        ['நேரம்', 'time', 'neram'], ['இன்று', 'today', 'indru'], ['நாளை', 'tomorrow', 'naalai'], ['நேற்று', 'yesterday', 'netru']] },
      { id: 'colors', icon: '🎨', title: 'Colours', tip: 'Colours often take -ஆன (-aana) before a noun: சிவப்பான பூ – a red flower.', items: [
        ['சிவப்பு', 'red', 'sivappu'], ['நீலம்', 'blue', 'neelam'], ['பச்சை', 'green', 'pachai'], ['மஞ்சள்', 'yellow', 'manjal'], ['வெள்ளை', 'white', 'vellai'], ['கருப்பு', 'black', 'karuppu']] },
      { id: 'consonants', icon: '🔠', title: 'Script: consonants', tip: 'Each consonant letter carries an “a” sound. Watch the three l-sounds: ல (la), ள (ḷa, tongue curled), ழ (zha, the famous Tamil “zh”).', items: [
        ['க', 'ka / ga', 'ka'], ['ங', 'nga', 'nga'], ['ச', 'cha / sa', 'cha'], ['ஞ', 'nya', 'nya'], ['ட', 'ṭa (tongue curled back)', 'ta'], ['ண', 'ṇa (curled n)', 'na'], ['த', 'tha (soft, teeth)', 'tha'], ['ந', 'na', 'na'], ['ப', 'pa / ba', 'pa'],
        ['ம', 'ma', 'ma'], ['ய', 'ya', 'ya'], ['ர', 'ra (light r)', 'ra'], ['ல', 'la', 'la'], ['வ', 'va', 'va'], ['ழ', 'zha (curled, like an r-l mix)', 'zha'], ['ள', 'ḷa (curled l)', 'la'], ['ற', 'ṟa (strong r)', 'ra'], ['ன', 'ṉa', 'na']] },
      { id: 'vowelsigns', icon: '🧩', title: 'Script: vowels join consonants', tip: 'A consonant + a vowel sign makes a syllable. The dot (புள்ளி, pulli) removes the vowel: க் = k.', items: [
        ['க', 'ka', 'ka'], ['கா', 'kaa', 'kaa'], ['கி', 'ki', 'ki'], ['கீ', 'kee', 'kee'], ['கு', 'ku', 'ku'], ['கூ', 'koo', 'koo'], ['கெ', 'ke', 'ke'], ['கே', 'kae', 'kae'], ['கை', 'kai', 'kai'], ['கொ', 'ko', 'ko'], ['கோ', 'koa', 'koa'], ['க்', 'k (no vowel)', 'k']] },
      { id: 'g-order', kind: 'grammar', icon: '📐', title: 'Grammar: sentence order & pronouns', tip: 'Tamil puts the verb LAST: I tea drink.', explain: [
        'Word order is Subject – Object – Verb: நான் டீ குடிக்கிறேன் (naan tee kudikkiren) = I tea drink → I drink tea.',
        'Pronouns: நான் naan (I), நீ nee (you, friendly), நீங்கள் neengal (you, polite / plural), அவன் avan (he), அவள் aval (she), அவர் avar (he/she, polite), நாங்கள் naangal (we).',
        'The verb ending shows the person: -ேன் (-en) for I, -ீர்கள் (-eergal) for polite you, -ான் (-aan) he, -ாள் (-aal) she.'],
        items: [['நான் டீ குடிக்கிறேன்.', 'I drink tea.', 'naan tee kudikkiren.'], ['அவள் புத்தகம் படிக்கிறாள்.', 'She reads a book.', 'aval puthagam padikkiraal.'], ['நீங்கள் எங்கே போகிறீர்கள்?', 'Where are you going?', 'neengal engae pogireergal?']],
        ex: [{ s: 'நான் காபி ___.', o: ['குடிக்கிறேன்', 'குடிக்கிறாள்', 'குடி'], a: 0, en: 'I drink coffee.' }, { s: '___ புத்தகம் படிக்கிறாள்.', o: ['அவள்', 'நான்', 'அவன்'], a: 0, en: 'She reads a book.' }, { s: 'polite “you” = ___', o: ['நீங்கள்', 'நீ', 'நான்'], a: 0, en: 'polite you' }] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days of the week', tip: 'கிழமை (kizhamai) means “day of the week”: திங்கள்கிழமை = Monday.', items: [
        ['ஞாயிறு', 'Sunday', 'nyaayiru'], ['திங்கள்', 'Monday', 'thingal'], ['செவ்வாய்', 'Tuesday', 'sevvaai'], ['புதன்', 'Wednesday', 'pudhan'], ['வியாழன்', 'Thursday', 'viyaazhan'], ['வெள்ளி', 'Friday', 'velli'], ['சனி', 'Saturday', 'sani']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs', tip: 'These are the command forms (to a friend). Add -ங்கள் (-ngal) to be polite: வாங்கள் – please come.', items: [
        ['வா', 'come', 'vaa'], ['போ', 'go', 'po'], ['பார்', 'see / look', 'paar'], ['கேள்', 'listen / ask', 'kel'], ['பேசு', 'speak', 'pesu'], ['படி', 'read / study', 'padi'], ['எழுது', 'write', 'ezhudhu'], ['தூங்கு', 'sleep', 'thoongu']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: 'Question words: என்ன (what), எங்கே (where), எப்போது (when), எவ்வளவு (how much).', items: [
        ['இது என்ன?', 'What is this?', 'idhu enna?'], ['எங்கே?', 'Where?', 'engae?'], ['எப்போது?', 'When?', 'eppodhu?'], ['எவ்வளவு?', 'How much?', 'evvalavu?'], ['மெதுவாக பேசுங்கள்', 'Please speak slowly', 'medhuvaaga pesungal'],
        ['கழிப்பறை எங்கே?', 'Where is the toilet?', 'kazhipparai engae?'], ['எனக்கு பசிக்கிறது', 'I am hungry', 'enakku pasikkiradhu'], ['மீண்டும் சொல்லுங்கள்', 'Please say it again', 'meendum sollungal']] },
      { id: 'g-cases', kind: 'grammar', icon: '📐', title: 'Grammar: to, in, with (endings)', tip: 'Tamil uses endings instead of prepositions.', explain: [
        '-க்கு (-kku) = to / for: வீட்டுக்கு (veettukku) to the house, எனக்கு (enakku) to me.',
        '-இல் (-il) = in / at: சென்னையில் (chennaiyil) in Chennai, வீட்டில் (veettil) at home.',
        '-உடன் / -ஓடு (-udan / -odu) = with: நண்பனுடன் (nanbanudan) with a friend. -இலிருந்து (-ilirundhu) = from.'],
        items: [['நான் வீட்டுக்குப் போகிறேன்.', 'I am going home (to the house).', 'naan veettukku pogiren.'], ['அவர் சென்னையில் இருக்கிறார்.', 'He/she is in Chennai.', 'avar chennaiyil irukkiraar.'], ['நண்பனுடன்', 'with a friend', 'nanbanudan']],
        ex: [{ s: 'நான் கடை___ போனேன்.', o: ['க்கு', 'யில்', 'உடன்'], a: 0, en: 'I went to the shop.' }, { s: 'அவள் வீட்___ இருக்கிறாள்.', o: ['டில்', 'டுக்கு', 'டுடன்'], a: 0, en: 'She is at home.' }] }
    ] },
    { id: 'B1', name: 'Intermediate', units: [
      { id: 'travel', icon: '🚌', title: 'Travel & directions', tip: 'Add -க்கு (-kku) for “to”: சென்னைக்கு (chennaikku) = to Chennai.', items: [
        ['பயணம்', 'journey / travel', 'payanam'], ['பேருந்து', 'bus', 'perundhu'], ['ரயில்', 'train', 'rayil'], ['விமானம்', 'aeroplane', 'vimaanam'], ['நிலையம்', 'station', 'nilaiyam'],
        ['வலது பக்கம்', 'right side', 'valadhu pakkam'], ['இடது பக்கம்', 'left side', 'idadhu pakkam'], ['நேராக போங்கள்', 'Go straight (polite)', 'neraaga pongal'], ['ரயில் நிலையம் எங்கே?', 'Where is the railway station?', 'rayil nilaiyam engae?'], ['எவ்வளவு தூரம்?', 'How far?', 'evvalavu dhooram?']] },
      { id: 'health', icon: '🩺', title: 'Health', tip: '“எனக்கு … வலிக்கிறது” (enakku … valikkiradhu) = my … hurts.', items: [
        ['மருத்துவர்', 'doctor', 'maruthuvar'], ['மருத்துவமனை', 'hospital', 'maruthuvamanai'], ['மருந்து', 'medicine', 'marundhu'], ['காய்ச்சல்', 'fever', 'kaaichal'], ['தலை வலிக்கிறது', 'My head hurts', 'thalai valikkiradhu'],
        ['எனக்கு உடம்பு சரியில்லை', 'I am not feeling well', 'enakku udambu sariyillai'], ['ஓய்வு எடுங்கள்', 'Take rest (polite)', 'oyvu edungal'], ['வயிறு', 'stomach', 'vayiru'], ['சீக்கிரம் குணமாகுங்கள்', 'Get well soon', 'seekkiram gunamaagungal']] },
      { id: 'past', icon: '⏪', title: 'Past tense', tip: 'Past tense with நான் (I) often ends in -ேன் (-en): நான் போனேன் – I went.', items: [
        ['நான் சாப்பிட்டேன்', 'I ate', 'naan saappitten'], ['நான் போனேன்', 'I went', 'naan ponen'], ['நான் வந்தேன்', 'I came', 'naan vandhen'], ['நான் பார்த்தேன்', 'I saw', 'naan paarthen'],
        ['நான் படித்தேன்', 'I studied / read', 'naan padithen'], ['நான் வேலை செய்தேன்', 'I worked', 'naan velai seidhen'], ['நேற்று', 'yesterday', 'netru'], ['கடந்த வாரம்', 'last week', 'kadandha vaaram'], ['போன வருடம்', 'last year', 'pona varudam']] },
      { id: 'opinions', icon: '💭', title: 'Likes & opinions', tip: '“எனக்கு … பிடிக்கும்” (enakku … pidikkum) = I like … (literally: to me … is liked).', items: [
        ['எனக்கு பிடிக்கும்', 'I like (it)', 'enakku pidikkum'], ['எனக்கு பிடிக்காது', 'I don’t like (it)', 'enakku pidikkaadhu'], ['நான் நினைக்கிறேன்', 'I think', 'naan ninaikkiren'], ['ஏனென்றால்', 'because', 'yenendraal'],
        ['ஆனால்', 'but', 'aanaal'], ['அதனால்', 'so / therefore', 'adhanaal'], ['சந்தோஷம்', 'happiness', 'sandhosham'], ['கவலை', 'worry', 'kavalai'], ['உங்களுக்கு என்ன பிடிக்கும்?', 'What do you like?', 'ungalukku enna pidikkum?']] },
      { id: 'g-tense', kind: 'grammar', icon: '📐', title: 'Grammar: present, past, future', tip: 'The middle of the verb shows the time.', explain: [
        'Present: -கிற- / -க்கிற- (-gir- / -kkir-): நான் படிக்கிறேன் (padikkiren) I study.',
        'Past: often -த்த- / -ந்த- / -ட்ட-: நான் படித்தேன் (padithen) I studied, நான் வந்தேன் (vandhen) I came.',
        'Future: -வ- / -ப்ப- (-v- / -pp-): நான் படிப்பேன் (padippen) I will study, நான் வருவேன் (varuven) I will come.'],
        items: [['நான் படிக்கிறேன்.', 'I study.', 'naan padikkiren.'], ['நான் படித்தேன்.', 'I studied.', 'naan padithen.'], ['நான் படிப்பேன்.', 'I will study.', 'naan padippen.']],
        ex: [{ s: 'நேற்று நான் ___.', o: ['வந்தேன்', 'வருவேன்', 'வருகிறேன்'], a: 0, en: 'Yesterday I came.' }, { s: 'நாளை நான் ___.', o: ['படிப்பேன்', 'படித்தேன்', 'படிக்கிறேன்'], a: 0, en: 'Tomorrow I will study.' }] }
    ] },
    { id: 'B2', name: 'Upper intermediate', units: [
      { id: 'worklife', icon: '💼', title: 'Work life', tip: 'Many work words come from English in spoken Tamil (meeting, office) – here are the Tamil ones too.', items: [
        ['அலுவலகம்', 'office', 'aluvalagam'], ['கூட்டம்', 'meeting', 'koottam'], ['மேலாளர்', 'manager', 'melaalar'], ['சம்பளம்', 'salary', 'sambalam'], ['அனுபவம்', 'experience', 'anubavam'],
        ['திட்டம்', 'plan / project', 'thittam'], ['பொறுப்பு', 'responsibility', 'poruppu'], ['சக ஊழியர்', 'colleague', 'saga oozhiyar'], ['வேலை நேர்காணல்', 'job interview', 'velai nerkaanal']] },
      { id: 'society', icon: '🏛️', title: 'Society & culture', tip: 'பொங்கல் (Pongal) is the Tamil harvest festival in January.', items: [
        ['பண்டிகை', 'festival', 'pandigai'], ['கோயில்', 'temple', 'koyil'], ['பாரம்பரியம்', 'tradition', 'paarambariyam'], ['கலாச்சாரம்', 'culture', 'kalaachaaram'], ['சமூகம்', 'society', 'samoogam'],
        ['கல்வி', 'education', 'kalvi'], ['அரசு', 'government', 'arasu'], ['சுற்றுச்சூழல்', 'environment', 'sutruchoozhal'], ['மொழி', 'language', 'mozhi']] },
      { id: 'formal', icon: '✉️', title: 'Polite & formal', tip: 'தயவுசெய்து (dhayavuseidhu) = please – use it in requests to be extra polite.', items: [
        ['தயவுசெய்து', 'please', 'dhayavuseidhu'], ['உங்கள் உதவிக்கு நன்றி', 'Thank you for your help', 'ungal udhavikku nandri'], ['தாமதத்திற்கு மன்னிக்கவும்', 'Sorry for the delay', 'thaamadhathirku mannikkavum'],
        ['எனக்கு ஒரு சந்தேகம் உள்ளது', 'I have a question (a doubt)', 'enakku oru sandhegam ulladhu'], ['உங்கள் கருத்து என்ன?', 'What is your opinion?', 'ungal karuthu enna?'], ['நான் ஒப்புக்கொள்கிறேன்', 'I agree', 'naan oppukkolgiren'],
        ['விளக்குங்கள்', 'Please explain', 'vilakkungal'], ['முடிவு', 'decision', 'mudivu']] },
      { id: 'connect', icon: '🔗', title: 'Connectors', tip: 'Connectors make longer sentences: முதலில் … பிறகு … இறுதியாக … (first … then … finally …).', items: [
        ['முதலில்', 'first', 'mudhalil'], ['பிறகு', 'then / after that', 'piragu'], ['இறுதியாக', 'finally', 'irudhiyaaga'], ['மேலும்', 'moreover', 'melum'], ['இருந்தாலும்', 'even so / although', 'irundhaalum'],
        ['உதாரணமாக', 'for example', 'udhaaranamaaga'], ['ஒருவேளை', 'maybe', 'oruvelai'], ['கண்டிப்பாக', 'definitely', 'kandippaaga'], ['உண்மையில்', 'actually / in truth', 'unmaiyil']] },
      { id: 'g-spoken', kind: 'grammar', icon: '📐', title: 'Grammar: spoken vs written Tamil', tip: 'Books use written Tamil; people speak a shorter form.', explain: [
        'Written: நான் போகிறேன் (naan pogiren) – spoken: நான் போறேன் (naan poren).',
        'Written: இருக்கிறது (irukkiradhu) – spoken: இருக்கு (irukku). Written: என்ன செய்கிறீர்கள்? – spoken: என்ன பண்றீங்க? (enna panreenga?).',
        'Learn to read the written form and understand the spoken one – both are “real” Tamil.'],
        items: [['நான் போகிறேன் → நான் போறேன்', 'I am going (written → spoken)', 'naan pogiren → naan poren'], ['இருக்கிறது → இருக்கு', 'there is (written → spoken)', 'irukkiradhu → irukku']],
        ex: [{ s: 'spoken form of இருக்கிறது = ___', o: ['இருக்கு', 'இருந்தது', 'இருப்பேன்'], a: 0, en: 'there is' }] }
    ] },
    { id: 'C1', name: 'Advanced', outline: ['Consonants and the full script (உயிர்மெய் letters) in depth', 'Formal written Tamil (செந்தமிழ்)', 'Idioms and proverbs (பழமொழி)', 'Longer articles and discussions', 'Regional accents'] },
    { id: 'C2', name: 'Fluent', outline: ['Classical Tamil literature – Thirukkural', 'Poetry and wordplay', 'Professional and academic Tamil', 'Fine points of pronunciation (ழ, ள, ல; ற, ர)'] }
  ]
};
// keep the script lessons together at the start of A1: vowels → consonants → vowel signs
(function () { const a = LANGS.ta.levels[0].units; ['vowelsigns', 'consonants'].forEach(id => { const i = a.findIndex(u => u.id === id); if (i > 1) a.splice(1, 0, a.splice(i, 1)[0]); }); })();
