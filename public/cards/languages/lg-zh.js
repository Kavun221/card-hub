/*
 * lg-zh.js – Mandarin Chinese (中文) course for the Languages card: A1 + A2 lessons (pinyin &
 * tones, first characters, words, grammar), reading and writing; B1–C2 list their topics.
 * Items: [characters, meaning, pinyin]. Voice: zh-CN. Typing answers: pinyin, tone marks optional.
 */
window.LANGS = window.LANGS || {};
LANGS.zh = {
  id: 'zh', name: 'Mandarin', native: '中文 (普通话)', flag: '🇨🇳', tts: 'zh-CN', translit: true,
  levels: [
    { id: 'A1', name: 'Beginner', units: [
      { id: 'tones', icon: '🎵', title: 'Pinyin & the 4 tones', tip: 'Pinyin writes Chinese sounds in Latin letters. The tone (the melody) changes the meaning: mā mother, mǎ horse!', items: [
        ['妈', '1st tone ¯ – high and flat (mā = mother)', 'mā'], ['麻', '2nd tone ´ – rising, like a question (má = hemp)', 'má'], ['马', '3rd tone ˇ – dips down, then up (mǎ = horse)', 'mǎ'], ['骂', '4th tone ` – falls sharply (mà = to scold)', 'mà'],
        ['吗', 'neutral tone – light and short (ma = question word)', 'ma'], ['zh / ch / sh', 'like “j”, “ch”, “sh” with the tongue curled back', 'zh ch sh'], ['x', 'a soft “sh” with a smile', 'x'], ['q', 'a soft “ch” as in “cheese”', 'q'], ['c', 'like “ts” in “cats”', 'c'], ['ü', 'say “ee” with rounded lips (lǜ = green)', 'ü']] },
      { id: 'hanzi', icon: '🀄', title: 'First characters', tip: 'Many characters started as pictures: 山 looks like mountains, 人 like a walking person. Write strokes top→bottom, left→right.', items: [
        ['人', 'person', 'rén'], ['大', 'big', 'dà'], ['小', 'small', 'xiǎo'], ['口', 'mouth', 'kǒu'], ['日', 'sun / day', 'rì'], ['月', 'moon / month', 'yuè'], ['水', 'water', 'shuǐ'], ['火', 'fire', 'huǒ'], ['山', 'mountain', 'shān'], ['中', 'middle / China', 'zhōng']] },
      { id: 'greet', icon: '👋', title: 'Greetings', tip: '你好 nǐ hǎo – two 3rd tones together: the first one becomes rising (ní hǎo).', items: [
        ['你好', 'Hello', 'nǐ hǎo'], ['您好', 'Hello (polite)', 'nín hǎo'], ['早上好', 'Good morning', 'zǎoshang hǎo'], ['再见', 'Goodbye', 'zàijiàn'], ['谢谢', 'Thank you', 'xièxie'], ['不客气', 'You’re welcome', 'bú kèqi'], ['对不起', 'Sorry', 'duìbuqǐ'], ['没关系', 'It doesn’t matter', 'méi guānxi']] },
      { id: 'intro', icon: '🙋', title: 'About me', tip: 'Add 吗 (ma) to the end of a sentence to make a yes/no question.', items: [
        ['你叫什么名字？', 'What is your name?', 'nǐ jiào shénme míngzi?'], ['我叫…', 'My name is …', 'wǒ jiào …'], ['你好吗？', 'How are you?', 'nǐ hǎo ma?'], ['我很好', 'I am fine', 'wǒ hěn hǎo'], ['你是哪国人？', 'Which country are you from?', 'nǐ shì nǎ guó rén?'],
        ['我是挪威人', 'I am Norwegian', 'wǒ shì Nuówēi rén'], ['我会说一点儿中文', 'I can speak a little Chinese', 'wǒ huì shuō yìdiǎnr Zhōngwén'], ['我听不懂', 'I don’t understand (listening)', 'wǒ tīng bu dǒng']] },
      { id: 'numbers', icon: '🔢', title: 'Numbers 0–10', tip: 'Bigger numbers are easy: 11 = 十一 (ten-one), 20 = 二十 (two-ten).', items: [
        ['零', 'zero', 'líng'], ['一', 'one', 'yī'], ['二', 'two', 'èr'], ['三', 'three', 'sān'], ['四', 'four', 'sì'], ['五', 'five', 'wǔ'], ['六', 'six', 'liù'], ['七', 'seven', 'qī'], ['八', 'eight', 'bā'], ['九', 'nine', 'jiǔ'], ['十', 'ten', 'shí']] },
      { id: 'family', icon: '👨‍👩‍👧', title: 'Family', tip: 'Older and younger siblings have different words: 哥哥 older brother, 弟弟 younger brother.', items: [
        ['妈妈', 'mum', 'māma'], ['爸爸', 'dad', 'bàba'], ['哥哥', 'older brother', 'gēge'], ['弟弟', 'younger brother', 'dìdi'], ['姐姐', 'older sister', 'jiějie'], ['妹妹', 'younger sister', 'mèimei'], ['家', 'home / family', 'jiā'], ['朋友', 'friend', 'péngyou']] },
      { id: 'food', icon: '🍜', title: 'Food & drink', tip: '我要… (wǒ yào …) = I want … – simple for ordering.', items: [
        ['水', 'water', 'shuǐ'], ['茶', 'tea', 'chá'], ['咖啡', 'coffee', 'kāfēi'], ['牛奶', 'milk', 'niúnǎi'], ['米饭', 'rice (cooked)', 'mǐfàn'], ['面条', 'noodles', 'miàntiáo'], ['苹果', 'apple', 'píngguǒ'], ['好吃', 'delicious', 'hǎochī']] },
      { id: 'g-order', kind: 'grammar', icon: '📐', title: 'Grammar: word order, 是 and 吗', tip: 'No verb endings, no plural, no genders – order is what matters.', explain: [
        'Order: Subject – Verb – Object, like English: 我喝茶 (wǒ hē chá) = I drink tea. Time comes early: 我今天喝茶 = I today drink tea.',
        '是 (shì) = to be, between two nouns: 我是学生 (wǒ shì xuésheng) = I am a student. With adjectives use 很 (hěn): 我很好.',
        'Yes/no question: add 吗 at the end: 你是学生吗？ Not: 不 (bù) before the verb: 我不喝咖啡.'],
        items: [['我喝茶。', 'I drink tea.', 'wǒ hē chá.'], ['我是学生。', 'I am a student.', 'wǒ shì xuésheng.'], ['你是老师吗？', 'Are you a teacher?', 'nǐ shì lǎoshī ma?'], ['我不喝咖啡。', 'I don’t drink coffee.', 'wǒ bù hē kāfēi.']],
        ex: [{ s: '你是学生___？', o: ['吗', '不', '很'], a: 0, en: 'Are you a student?' }, { s: '我___喝咖啡。', o: ['不', '吗', '是'], a: 0, en: 'I don’t drink coffee.' }, { s: '我___学生。', o: ['是', '很', '吗'], a: 0, en: 'I am a student.' }, { s: '我___好。', o: ['很', '是', '吗'], a: 0, en: 'I am (very) well.' }] },
      { id: 'g-measure', kind: 'grammar', icon: '📐', title: 'Grammar: measure words', tip: 'Between a number and a noun you need a measure word – 个 (gè) works for most.', explain: [
        'number + measure word + noun: 一个人 (yí ge rén) one person, 三个苹果 (sān ge píngguǒ) three apples.',
        'Special ones: 杯 (bēi) cup – 一杯茶; 本 (běn) books – 两本书; 张 (zhāng) flat things – 一张纸.',
        '“two” before a measure word is 两 (liǎng), not 二: 两个人.'],
        items: [['一个人', 'one person', 'yí ge rén'], ['两杯咖啡', 'two cups of coffee', 'liǎng bēi kāfēi'], ['三本书', 'three books', 'sān běn shū']],
        ex: [{ s: '三___苹果', o: ['个', '杯', '本'], a: 0, en: 'three apples' }, { s: '一___茶', o: ['杯', '本', '张'], a: 0, en: 'a cup of tea' }, { s: '___个人', o: ['两', '二', '二个'], a: 0, en: 'two people' }] }
    ] },
    { id: 'A2', name: 'Elementary', units: [
      { id: 'days', icon: '📅', title: 'Days of the week', tip: '星期 (xīngqī) = week; Monday is “week-one”.', items: [
        ['星期一', 'Monday', 'xīngqī yī'], ['星期二', 'Tuesday', 'xīngqī èr'], ['星期三', 'Wednesday', 'xīngqī sān'], ['星期四', 'Thursday', 'xīngqī sì'], ['星期五', 'Friday', 'xīngqī wǔ'], ['星期六', 'Saturday', 'xīngqī liù'], ['星期天', 'Sunday', 'xīngqī tiān'], ['今天', 'today', 'jīntiān'], ['明天', 'tomorrow', 'míngtiān'], ['昨天', 'yesterday', 'zuótiān']] },
      { id: 'verbs', icon: '🏃', title: 'Common verbs', tip: 'Verbs never change – the same form for everyone and every time.', items: [
        ['去', 'to go', 'qù'], ['来', 'to come', 'lái'], ['吃', 'to eat', 'chī'], ['喝', 'to drink', 'hē'], ['说', 'to speak', 'shuō'], ['看', 'to look / read / watch', 'kàn'], ['写', 'to write', 'xiě'], ['睡觉', 'to sleep', 'shuìjiào'], ['工作', 'to work', 'gōngzuò'], ['学习', 'to study', 'xuéxí']] },
      { id: 'phrases', icon: '💬', title: 'Useful phrases', tip: '请 (qǐng) = please, at the start of a request.', items: [
        ['多少钱？', 'How much is it?', 'duōshao qián?'], ['厕所在哪儿？', 'Where is the toilet?', 'cèsuǒ zài nǎr?'], ['请说慢一点儿', 'Please speak a bit slower', 'qǐng shuō màn yìdiǎnr'], ['我要这个', 'I want this one', 'wǒ yào zhège'], ['可以刷卡吗？', 'Can I pay by card?', 'kěyǐ shuā kǎ ma?'], ['我饿了', 'I am hungry', 'wǒ è le']] },
      { id: 'g-le', kind: 'grammar', icon: '📐', title: 'Grammar: 了 and 在', tip: '了 shows something happened; 在 shows where.', explain: [
        '了 (le) after a verb = completed action: 我吃了 (wǒ chī le) I ate / have eaten. 我买了一本书 = I bought a book.',
        'Not done: 没 (méi) + verb, without 了: 我没吃 = I didn’t eat.',
        '在 (zài) = at / in: 我在家 (wǒ zài jiā) I am at home. 我在北京工作 = I work in Beijing (place before the verb).'],
        items: [['我吃了。', 'I have eaten.', 'wǒ chī le.'], ['我没去。', 'I didn’t go.', 'wǒ méi qù.'], ['我在家。', 'I am at home.', 'wǒ zài jiā.'], ['我在北京工作。', 'I work in Beijing.', 'wǒ zài Běijīng gōngzuò.']],
        ex: [{ s: '我买___一本书。', o: ['了', '在', '吗'], a: 0, en: 'I bought a book.' }, { s: '我___家。', o: ['在', '了', '是'], a: 0, en: 'I am at home.' }, { s: '我___吃早饭。', o: ['没', '不了', '了'], a: 0, en: 'I didn’t eat breakfast.' }] }
    ] },
    { id: 'B1', name: 'Intermediate', outline: ['Complements of result and direction', 'Comparisons with 比', 'The 把 sentence', 'Reading simple texts (≈ 600 characters)', 'Travel, work and health'] },
    { id: 'B2', name: 'Upper intermediate', outline: ['Passive with 被', 'Complex sentences and connectors', 'Formal written Chinese', '≈ 1 200 characters'] },
    { id: 'C1', name: 'Advanced', outline: ['Idioms (成语)', 'News and articles', 'Professional Chinese'] },
    { id: 'C2', name: 'Fluent', outline: ['Literature and classical phrases', 'Regional accents', 'Fine tone control'] }
  ],
  read: { A1: [{ id: 'wang', title: '王明 (Wang Ming)', text: '你好！我叫王明。我是中国人。我住在北京。我有一个妹妹。她叫小美。我每天早上喝茶。',
    tr: 'nǐ hǎo! wǒ jiào Wáng Míng. wǒ shì Zhōngguó rén. wǒ zhù zài Běijīng. wǒ yǒu yí ge mèimei. tā jiào Xiǎoměi. wǒ měitiān zǎoshang hē chá.',
    words: [['住在 (zhù zài)', 'live in'], ['有 (yǒu)', 'have'], ['她 (tā)', 'she'], ['每天 (měitiān)', 'every day'], ['早上 (zǎoshang)', 'morning']],
    q: [{ q: 'Where does Wang Ming live?', o: ['Shanghai', 'Beijing', 'Oslo'], a: 1 }, { q: 'Who is Xiaomei?', o: ['His younger sister', 'His mother', 'His teacher'], a: 0 }, { q: 'What does he drink every morning?', o: ['Coffee', 'Tea', 'Milk'], a: 1 }] }] },
  write: {
    A1: [{ t: 'order', s: '我 是 挪威 人', en: 'I am Norwegian' }, { t: 'fill', s: '你好___？', o: ['吗', '不', '是'], a: 0, en: 'How are you?' }, { t: 'translate', en: 'Thank you', a: ['谢谢'], tr: ['xiexie', 'xièxie'] }, { t: 'translate', en: 'Hello', a: ['你好'], tr: ['ni hao', 'nǐ hǎo'] },
      { t: 'free', prompt: 'Write 2 sentences about yourself (characters or pinyin): your name and nationality.', model: '我叫Buell。我是挪威人。(wǒ jiào Buell. wǒ shì Nuówēi rén.)', keys: ['叫|jiao|jiào', '人|ren|rén'], min: 4 }]
  }
};
