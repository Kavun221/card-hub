/*
 * wp-data.js – characters for the Writing pad.
 *   A set: { id, name, flag, font (CSS font-family), lang (for read-aloud), items: [[char, reading, meaning?, strokes?]] }
 *   Kanji: the JLPT N5 basics with meaning, on/kun reading and stroke count.
 *   Tamil: the 12 vowels (உயிர்), ஃ (aytham) and the 18 consonants (மெய்) in their basic “a” form (uyirmei).
 */
window.WP_SETS = [
  { id: 'hira', name: 'Hiragana', flag: '🇯🇵', lang: 'ja-JP', font: '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif', items:
    'あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をwo んn'
      .split(' ').map(s => [s[0], s.slice(1)]) },
  { id: 'kata', name: 'Katakana', flag: '🇯🇵', lang: 'ja-JP', font: '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif', items:
    'アa イi ウu エe オo カka キki クku ケke コko サsa シshi スsu セse ソso タta チchi ツtsu テte トto ナna ニni ヌnu ネne ノno ハha ヒhi フfu ヘhe ホho マma ミmi ムmu メme モmo ヤya ユyu ヨyo ラra リri ルru レre ロro ワwa ヲwo ンn'
      .split(' ').map(s => [s[0], s.slice(1)]) },
  { id: 'kanji', name: 'Kanji (N5)', flag: '🇯🇵', lang: 'ja-JP', font: '"Hiragino Mincho ProN","Noto Serif JP","Yu Mincho","Hiragino Sans","Noto Sans JP",serif', items: [
    ['一', 'ichi / hito(tsu)', 'one', 1], ['二', 'ni / futa(tsu)', 'two', 2], ['三', 'san / mit(tsu)', 'three', 3], ['四', 'shi / yon', 'four', 5], ['五', 'go / itsu(tsu)', 'five', 4],
    ['六', 'roku / mut(tsu)', 'six', 4], ['七', 'shichi / nana', 'seven', 2], ['八', 'hachi / yat(tsu)', 'eight', 2], ['九', 'kyū / kokono(tsu)', 'nine', 2], ['十', 'jū / tō', 'ten', 2],
    ['百', 'hyaku', 'hundred', 6], ['千', 'sen', 'thousand', 3], ['万', 'man', 'ten thousand', 3], ['円', 'en', 'yen, circle', 4], ['日', 'nichi / hi', 'day, sun', 4],
    ['月', 'getsu / tsuki', 'month, moon', 4], ['火', 'ka / hi', 'fire', 4], ['水', 'sui / mizu', 'water', 4], ['木', 'moku / ki', 'tree', 4], ['金', 'kin / kane', 'gold, money', 8],
    ['土', 'do / tsuchi', 'earth', 3], ['人', 'jin / hito', 'person', 2], ['口', 'kō / kuchi', 'mouth', 3], ['目', 'moku / me', 'eye', 5], ['耳', 'ji / mimi', 'ear', 6],
    ['手', 'shu / te', 'hand', 4], ['足', 'soku / ashi', 'foot, leg', 7], ['山', 'san / yama', 'mountain', 3], ['川', 'sen / kawa', 'river', 3], ['田', 'den / ta', 'rice field', 5],
    ['大', 'dai / ō(kii)', 'big', 3], ['小', 'shō / chii(sai)', 'small', 3], ['中', 'chū / naka', 'middle, inside', 4], ['上', 'jō / ue', 'up, above', 3], ['下', 'ka / shita', 'down, below', 3],
    ['左', 'sa / hidari', 'left', 5], ['右', 'u / migi', 'right', 5], ['先', 'sen / saki', 'ahead, previous', 6], ['生', 'sei / i(kiru)', 'life, birth', 5], ['学', 'gaku / mana(bu)', 'study', 8],
    ['年', 'nen / toshi', 'year', 6], ['本', 'hon / moto', 'book, origin', 5], ['子', 'shi / ko', 'child', 3], ['女', 'jo / onna', 'woman', 3], ['男', 'dan / otoko', 'man', 7],
    ['見', 'ken / mi(ru)', 'to see', 7], ['行', 'kō / i(ku)', 'to go', 6], ['来', 'rai / ku(ru)', 'to come', 7], ['食', 'shoku / ta(beru)', 'to eat', 9], ['話', 'wa / hana(su)', 'to speak', 13],
    ['名', 'mei / na', 'name', 6], ['今', 'kon / ima', 'now', 4], ['時', 'ji / toki', 'time, hour', 10], ['分', 'bun / wa(karu)', 'minute, part, understand', 4], ['何', 'ka / nani', 'what', 7],
    ['天', 'ten', 'heaven, sky', 4], ['気', 'ki', 'spirit, air', 6], ['雨', 'u / ame', 'rain', 8], ['白', 'haku / shiro', 'white', 5], ['花', 'ka / hana', 'flower', 7]] },
  { id: 'tamil', name: 'Tamil letters', flag: '🇱🇰', lang: 'ta-IN', font: '"Tamil Sangam MN","Noto Sans Tamil","Latha","Nirmala UI",sans-serif', items: [
    ['அ', 'a', 'vowel'], ['ஆ', 'ā', 'vowel'], ['இ', 'i', 'vowel'], ['ஈ', 'ī', 'vowel'], ['உ', 'u', 'vowel'], ['ஊ', 'ū', 'vowel'], ['எ', 'e', 'vowel'], ['ஏ', 'ē', 'vowel'],
    ['ஐ', 'ai', 'vowel'], ['ஒ', 'o', 'vowel'], ['ஓ', 'ō', 'vowel'], ['ஔ', 'au', 'vowel'], ['ஃ', 'ak (aytham)', 'special'],
    ['க', 'ka', 'consonant'], ['ங', 'ṅa', 'consonant'], ['ச', 'ca / sa', 'consonant'], ['ஞ', 'ña', 'consonant'], ['ட', 'ṭa', 'consonant'], ['ண', 'ṇa', 'consonant'],
    ['த', 'ta', 'consonant'], ['ந', 'na', 'consonant'], ['ப', 'pa', 'consonant'], ['ம', 'ma', 'consonant'], ['ய', 'ya', 'consonant'], ['ர', 'ra', 'consonant'],
    ['ல', 'la', 'consonant'], ['வ', 'va', 'consonant'], ['ழ', 'ḻa (zha)', 'consonant'], ['ள', 'ḷa', 'consonant'], ['ற', 'ṟa', 'consonant'], ['ன', 'ṉa', 'consonant']] }
];
