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
        ['சிவப்பு', 'red', 'sivappu'], ['நீலம்', 'blue', 'neelam'], ['பச்சை', 'green', 'pachai'], ['மஞ்சள்', 'yellow', 'manjal'], ['வெள்ளை', 'white', 'vellai'], ['கருப்பு', 'black', 'karuppu']] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days of the week', tip: 'கிழமை (kizhamai) means “day of the week”: திங்கள்கிழமை = Monday.', items: [
        ['ஞாயிறு', 'Sunday', 'nyaayiru'], ['திங்கள்', 'Monday', 'thingal'], ['செவ்வாய்', 'Tuesday', 'sevvaai'], ['புதன்', 'Wednesday', 'pudhan'], ['வியாழன்', 'Thursday', 'viyaazhan'], ['வெள்ளி', 'Friday', 'velli'], ['சனி', 'Saturday', 'sani']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs', tip: 'These are the command forms (to a friend). Add -ங்கள் (-ngal) to be polite: வாங்கள் – please come.', items: [
        ['வா', 'come', 'vaa'], ['போ', 'go', 'po'], ['பார்', 'see / look', 'paar'], ['கேள்', 'listen / ask', 'kel'], ['பேசு', 'speak', 'pesu'], ['படி', 'read / study', 'padi'], ['எழுது', 'write', 'ezhudhu'], ['தூங்கு', 'sleep', 'thoongu']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: 'Question words: என்ன (what), எங்கே (where), எப்போது (when), எவ்வளவு (how much).', items: [
        ['இது என்ன?', 'What is this?', 'idhu enna?'], ['எங்கே?', 'Where?', 'engae?'], ['எப்போது?', 'When?', 'eppodhu?'], ['எவ்வளவு?', 'How much?', 'evvalavu?'], ['மெதுவாக பேசுங்கள்', 'Please speak slowly', 'medhuvaaga pesungal'],
        ['கழிப்பறை எங்கே?', 'Where is the toilet?', 'kazhipparai engae?'], ['எனக்கு பசிக்கிறது', 'I am hungry', 'enakku pasikkiradhu'], ['மீண்டும் சொல்லுங்கள்', 'Please say it again', 'meendum sollungal']] }
    ] },
    { id: 'B1', name: 'Intermediate', outline: ['Consonants and the full script (உயிர்மெய் letters)', 'Present, past and future tense', 'Cases: to, from, with, in (-க்கு, -இல், -உடன் …)', 'Spoken vs written Tamil', 'Shopping, travel and directions', 'Short stories and songs'] },
    { id: 'B2', name: 'Upper intermediate', outline: ['Polite and respectful speech', 'Talking about feelings and opinions', 'Reading news headlines', 'Writing messages and short letters', 'Listening to films and podcasts'] },
    { id: 'C1', name: 'Advanced', outline: ['Formal written Tamil (செந்தமிழ்)', 'Idioms and proverbs (பழமொழி)', 'Longer articles and discussions', 'Regional accents'] },
    { id: 'C2', name: 'Fluent', outline: ['Classical Tamil literature – Thirukkural', 'Poetry and wordplay', 'Professional and academic Tamil', 'Fine points of pronunciation (ழ, ள, ல; ற, ர)'] }
  ]
};
