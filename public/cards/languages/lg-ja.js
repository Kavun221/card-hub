/*
 * lg-ja.js – Japanese (日本語) course for the Languages card: A1 + A2 lessons (hiragana,
 * katakana, words, grammar), reading and writing; B1–C2 list their topics.
 * Items: [kana / kanji, meaning, romaji]. Voice: ja-JP. Typing answers: romaji is fine.
 */
window.LANGS = window.LANGS || {};
LANGS.ja = {
  id: 'ja', name: 'Japanese', native: '日本語', flag: '🇯🇵', tts: 'ja-JP', translit: true,
  levels: [
    { id: 'A1', name: 'Beginner', units: [
      { id: 'hira1', icon: 'あ', title: 'Hiragana: a, k, s rows', tip: 'Hiragana is the basic Japanese alphabet (46 signs). Each sign is a syllable. Start with the vowels あいうえお.', items: [
        ['あ', 'a', 'a'], ['い', 'i', 'i'], ['う', 'u', 'u'], ['え', 'e', 'e'], ['お', 'o', 'o'], ['か', 'ka', 'ka'], ['き', 'ki', 'ki'], ['く', 'ku', 'ku'], ['け', 'ke', 'ke'], ['こ', 'ko', 'ko'],
        ['さ', 'sa', 'sa'], ['し', 'shi', 'shi'], ['す', 'su', 'su'], ['せ', 'se', 'se'], ['そ', 'so', 'so']] },
      { id: 'hira2', icon: 'た', title: 'Hiragana: t, n, h, m rows', tip: 'Watch the exceptions: ち = chi, つ = tsu, ふ = fu.', items: [
        ['た', 'ta', 'ta'], ['ち', 'chi', 'chi'], ['つ', 'tsu', 'tsu'], ['て', 'te', 'te'], ['と', 'to', 'to'], ['な', 'na', 'na'], ['に', 'ni', 'ni'], ['ぬ', 'nu', 'nu'], ['ね', 'ne', 'ne'], ['の', 'no', 'no'],
        ['は', 'ha (wa as a particle)', 'ha'], ['ひ', 'hi', 'hi'], ['ふ', 'fu', 'fu'], ['へ', 'he', 'he'], ['ほ', 'ho', 'ho'], ['ま', 'ma', 'ma'], ['み', 'mi', 'mi'], ['む', 'mu', 'mu'], ['め', 'me', 'me'], ['も', 'mo', 'mo']] },
      { id: 'hira3', icon: 'や', title: 'Hiragana: y, r, w, n', tip: 'を (wo) is only used as a particle and sounds like “o”. ん is the only sign without a vowel.', items: [
        ['や', 'ya', 'ya'], ['ゆ', 'yu', 'yu'], ['よ', 'yo', 'yo'], ['ら', 'ra', 'ra'], ['り', 'ri', 'ri'], ['る', 'ru', 'ru'], ['れ', 're', 're'], ['ろ', 'ro', 'ro'], ['わ', 'wa', 'wa'], ['を', 'o (particle)', 'wo'], ['ん', 'n', 'n']] },
      { id: 'kata', icon: 'ア', title: 'Katakana basics', tip: 'Katakana has the same sounds but is used for foreign words: コーヒー (kōhī) = coffee. ー makes a vowel long.', items: [
        ['ア', 'a', 'a'], ['イ', 'i', 'i'], ['ウ', 'u', 'u'], ['エ', 'e', 'e'], ['オ', 'o', 'o'], ['カ', 'ka', 'ka'], ['コ', 'ko', 'ko'], ['ス', 'su', 'su'], ['テ', 'te', 'te'], ['ト', 'to', 'to'], ['コーヒー', 'coffee', 'kōhī'], ['テレビ', 'television', 'terebi']] },
      { id: 'greet', icon: '🙇', title: 'Greetings', tip: 'Japanese has polite and casual forms – start with the polite ones (…ます / …です).', items: [
        ['こんにちは', 'Hello', 'konnichiwa'], ['おはようございます', 'Good morning (polite)', 'ohayō gozaimasu'], ['こんばんは', 'Good evening', 'konbanwa'], ['さようなら', 'Goodbye', 'sayōnara'], ['ありがとうございます', 'Thank you (polite)', 'arigatō gozaimasu'],
        ['すみません', 'Excuse me / sorry', 'sumimasen'], ['はい', 'Yes', 'hai'], ['いいえ', 'No', 'iie'], ['よろしくおねがいします', 'Nice to meet you (please treat me well)', 'yoroshiku onegaishimasu']] },
      { id: 'intro', icon: '🙋', title: 'About me', tip: 'Leave out “I” when it is clear – Japanese does that a lot.', items: [
        ['おなまえは？', 'Your name?', 'onamae wa?'], ['わたしは…です', 'I am …', 'watashi wa … desu'], ['おげんきですか？', 'How are you?', 'ogenki desu ka?'], ['げんきです', 'I’m fine', 'genki desu'], ['ノルウェーからきました', 'I come from Norway', 'Noruwē kara kimashita'],
        ['にほんごをすこしはなします', 'I speak a little Japanese', 'nihongo o sukoshi hanashimasu'], ['わかりません', 'I don’t understand', 'wakarimasen']] },
      { id: 'numbers', icon: '🔢', title: 'Numbers 1–10', tip: '4 and 7 have two readings: し/よん and しち/なな – よん and なな are safest.', items: [
        ['いち', 'one', 'ichi'], ['に', 'two', 'ni'], ['さん', 'three', 'san'], ['よん', 'four', 'yon'], ['ご', 'five', 'go'], ['ろく', 'six', 'roku'], ['なな', 'seven', 'nana'], ['はち', 'eight', 'hachi'], ['きゅう', 'nine', 'kyū'], ['じゅう', 'ten', 'jū']] },
      { id: 'food', icon: '🍣', title: 'Food & drink', tip: '…をください (… o kudasai) = … please (when ordering).', items: [
        ['みず', 'water', 'mizu'], ['おちゃ', 'tea', 'ocha'], ['コーヒー', 'coffee', 'kōhī'], ['ごはん', 'rice / meal', 'gohan'], ['パン', 'bread', 'pan'], ['りんご', 'apple', 'ringo'], ['あさごはん', 'breakfast', 'asagohan'], ['おいしい', 'delicious', 'oishii']] },
      { id: 'g-desu', kind: 'grammar', icon: '📐', title: 'Grammar: は, です and か', tip: 'Japanese puts the verb at the END.', explain: [
        'A は B です = A is B: わたしはがくせいです (watashi wa gakusei desu) = I am a student. は is read “wa” here.',
        'Question: add か at the end: がくせいですか？ = Are you a student? (Japanese uses no question mark in formal writing.)',
        'Not: じゃありません: がくせいじゃありません = I am not a student.'],
        items: [['わたしはがくせいです。', 'I am a student.', 'watashi wa gakusei desu.'], ['がくせいですか？', 'Are you a student?', 'gakusei desu ka?'], ['せんせいじゃありません。', 'I am not a teacher.', 'sensei ja arimasen.']],
        ex: [{ s: 'わたし___がくせいです。', o: ['は', 'を', 'か'], a: 0, en: 'I am a student.' }, { s: 'がくせいです___？', o: ['か', 'は', 'を'], a: 0, en: 'Are you a student?' }, { s: 'わたしはせんせい___。', o: ['です', 'か', 'を'], a: 0, en: 'I am a teacher.' }] },
      { id: 'g-particles', kind: 'grammar', icon: '📐', title: 'Grammar: particles を, に, で', tip: 'Small words AFTER a noun show its role in the sentence.', explain: [
        'を (o) marks the object: コーヒーをのみます (kōhī o nomimasu) = I drink coffee.',
        'に (ni) = to / at a time: とうきょうにいきます = I go to Tokyo. 7じにおきます = I get up at 7.',
        'で (de) = where an action happens / by: いえでたべます = I eat at home. でんしゃでいきます = I go by train.'],
        items: [['コーヒーをのみます。', 'I drink coffee.', 'kōhī o nomimasu.'], ['とうきょうにいきます。', 'I go to Tokyo.', 'Tōkyō ni ikimasu.'], ['いえでたべます。', 'I eat at home.', 'ie de tabemasu.']],
        ex: [{ s: 'おちゃ___のみます。', o: ['を', 'に', 'で'], a: 0, en: 'I drink tea.' }, { s: 'がっこう___いきます。', o: ['に', 'を', 'は'], a: 0, en: 'I go to school.' }, { s: 'いえ___べんきょうします。', o: ['で', 'を', 'か'], a: 0, en: 'I study at home.' }] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days of the week', tip: 'Each day is named after an element: げつ (moon), か (fire), すい (water) …', items: [
        ['げつようび', 'Monday', 'getsuyōbi'], ['かようび', 'Tuesday', 'kayōbi'], ['すいようび', 'Wednesday', 'suiyōbi'], ['もくようび', 'Thursday', 'mokuyōbi'], ['きんようび', 'Friday', 'kin’yōbi'], ['どようび', 'Saturday', 'doyōbi'], ['にちようび', 'Sunday', 'nichiyōbi'], ['きょう', 'today', 'kyō'], ['あした', 'tomorrow', 'ashita'], ['きのう', 'yesterday', 'kinō']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs (polite)', tip: 'The …ます form is polite and safe everywhere.', items: [
        ['いきます', 'go', 'ikimasu'], ['きます', 'come', 'kimasu'], ['たべます', 'eat', 'tabemasu'], ['のみます', 'drink', 'nomimasu'], ['はなします', 'speak', 'hanashimasu'], ['よみます', 'read', 'yomimasu'], ['かきます', 'write', 'kakimasu'], ['ねます', 'sleep', 'nemasu'], ['はたらきます', 'work', 'hatarakimasu'], ['べんきょうします', 'study', 'benkyō shimasu']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: '…はどこですか？ = Where is …?', items: [
        ['いくらですか？', 'How much is it?', 'ikura desu ka?'], ['トイレはどこですか？', 'Where is the toilet?', 'toire wa doko desu ka?'], ['ゆっくりはなしてください', 'Please speak slowly', 'yukkuri hanashite kudasai'], ['これをください', 'This one, please', 'kore o kudasai'], ['カードでいいですか？', 'Is a card OK?', 'kādo de ii desu ka?'], ['おなかがすきました', 'I’m hungry', 'onaka ga sukimashita']] },
      { id: 'g-past', kind: 'grammar', icon: '📐', title: 'Grammar: past & negative (…ました / …ません)', tip: 'Just change the ending of the polite verb.', explain: [
        'Present: のみます (I drink). Negative: のみません (I don’t drink).',
        'Past: のみました (I drank). Past negative: のみませんでした (I didn’t drink).',
        'Same for every …ます verb: いきます → いきました → いきませんでした.'],
        items: [['きのうコーヒーをのみました。', 'Yesterday I drank coffee.', 'kinō kōhī o nomimashita.'], ['にくをたべません。', 'I don’t eat meat.', 'niku o tabemasen.'], ['いきませんでした。', 'I didn’t go.', 'ikimasen deshita.']],
        ex: [{ s: 'きのう、えいがをみ___。', o: ['ました', 'ます', 'ません'], a: 0, en: 'Yesterday I watched a film.' }, { s: 'わたしはさけをのみ___。', o: ['ません', 'ました', 'です'], a: 0, en: 'I don’t drink alcohol.' }] }
    ] },
    { id: 'B1', name: 'Intermediate', outline: ['The て-form and asking permission', 'Plain (casual) forms', 'Kanji: the first 300', 'Giving and receiving (あげる、もらう、くれる)', 'Travel, shopping, work'] },
    { id: 'B2', name: 'Upper intermediate', outline: ['Keigo – honorific and humble speech', 'Conditionals (ば、たら、なら)', 'Reading news with furigana', 'Kanji: up to 1 000'] },
    { id: 'C1', name: 'Advanced', outline: ['Business Japanese', 'Articles and novels', 'Nuance and politeness levels'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature', 'Dialects (Kansai …)', 'All 2 136 jōyō kanji'] }
  ],
  read: { A1: [{ id: 'yuki', title: 'ゆき (Yuki)', text: 'こんにちは。わたしはゆきです。とうきょうにすんでいます。かぞくはよにんです。まいあさ、おちゃをのみます。',
    tr: 'konnichiwa. watashi wa Yuki desu. Tōkyō ni sunde imasu. kazoku wa yonin desu. maiasa, ocha o nomimasu.',
    words: [['すんでいます (sunde imasu)', 'live (am living)'], ['かぞく (kazoku)', 'family'], ['よにん (yonin)', 'four people'], ['まいあさ (maiasa)', 'every morning']],
    q: [{ q: 'Where does Yuki live?', o: ['Osaka', 'Tokyo', 'Kyoto'], a: 1 }, { q: 'How many people are in the family?', o: ['Three', 'Four', 'Five'], a: 1 }, { q: 'What does Yuki drink every morning?', o: ['Coffee', 'Tea', 'Water'], a: 1 }] }] },
  write: {
    A1: [{ t: 'order', s: 'わたし は がくせい です', en: 'I am a student' }, { t: 'fill', s: 'コーヒー___のみます。', o: ['を', 'に', 'は'], a: 0, en: 'I drink coffee.' }, { t: 'translate', en: 'Thank you (polite)', a: ['ありがとうございます'], tr: ['arigatou gozaimasu', 'arigatō gozaimasu', 'arigato gozaimasu'] }, { t: 'translate', en: 'Hello', a: ['こんにちは'], tr: ['konnichiwa'] },
      { t: 'free', prompt: 'Write 2 sentences about yourself (kana or romaji): your name and where you come from.', model: 'わたしはBuellです。ノルウェーからきました。(watashi wa Buell desu. Noruwē kara kimashita.)', keys: ['です|desu', 'から|kara'], min: 4 }]
  }
};
