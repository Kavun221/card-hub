/*
 * sk-roleplay.js – Speaking practice: role plays (small conversations in real situations)
 *   SK_ROLE[lang] = [{ id, title, icon, level, turns: [ { them, tr?, en } | { you: [suggested answers] } ] }]
 *   A suggested answer: 'text' or ['text', 'latin letters', [other ways the recognizer may write it]]
 *   The other person's lines are read out loud; on your turn you say one of the suggestions.
 */
window.SK_ROLE = {
  no: [
    { id: 'kafe', title: 'På kafé', icon: '☕', level: 'A2', turns: [
      { them: 'Hei! Hva skal det være?', en: 'Hi! What would you like?' }, { you: ['Jeg vil gjerne ha en kaffe, takk.', 'En cappuccino, takk.'] },
      { them: 'Vil du ha noe å spise også?', en: 'Would you like something to eat too?' }, { you: ['Ja, en bolle, takk.', 'Nei takk, bare kaffen.'] },
      { them: 'Det blir åtti kroner.', en: 'That will be eighty kroner.' }, { you: ['Kan jeg betale med kort?'] },
      { them: 'Ja, selvfølgelig. Ha en fin dag!', en: 'Yes, of course. Have a nice day!' }, { you: ['Takk, i like måte!'] }] },
    { id: 'lege', title: 'Hos legen', icon: '🩺', level: 'B1', turns: [
      { them: 'Hei, hva kan jeg hjelpe deg med i dag?', en: 'Hi, how can I help you today?' }, { you: ['Jeg har hatt vondt i halsen i tre dager.'] },
      { them: 'Har du hatt feber?', en: 'Have you had a fever?' }, { you: ['Ja, litt i går kveld.', 'Nei, jeg har ikke hatt feber.'] },
      { them: 'Du bør hvile og drikke mye vann. Kom tilbake hvis det ikke blir bedre.', en: 'You should rest and drink lots of water. Come back if it doesn’t get better.' }, { you: ['Takk for hjelpen.'] }] },
    { id: 'intervju', title: 'Jobbintervju', icon: '💼', level: 'B2', turns: [
      { them: 'Velkommen! Kan du fortelle litt om deg selv?', en: 'Welcome! Can you tell me a bit about yourself?' }, { you: ['Jeg heter {name} og jobber som IT-konsulent. Jeg har flere års erfaring med ServiceNow.'] },
      { them: 'Hvorfor søker du denne stillingen?', en: 'Why are you applying for this position?' }, { you: ['Jeg synes oppgavene er spennende, og jeg vil gjerne utvikle meg videre i et sterkt team.'] },
      { them: 'Når kan du begynne?', en: 'When can you start?' }, { you: ['Jeg kan begynne om tre måneder.'] }] }
  ],
  ta: [
    { id: 'kadai', title: 'கடையில் (At the shop)', icon: '🛒', level: 'A2', turns: [
      { them: 'வணக்கம்! என்ன வேண்டும்?', tr: 'vanakkam! enna vendum?', en: 'Hello! What do you need?' }, { you: [['எனக்கு ஒரு கிலோ அரிசி வேண்டும்.', 'enakku oru kilo arisi vendum.']] },
      { them: 'வேறு ஏதாவது?', tr: 'veru edhaavadhu?', en: 'Anything else?' }, { you: [['பாலும் வேண்டும்.', 'paalum vendum.'], ['வேண்டாம், நன்றி.', 'vendaam, nandri.']] },
      { them: 'மொத்தம் நூற்றைம்பது ரூபாய்.', tr: 'mottham nootraimbadhu roobaai.', en: 'That is 150 rupees in total.' }, { you: [['இதோ, நன்றி!', 'idho, nandri!']] }] },
    { id: 'vazhi', title: 'வழி கேட்பது (Asking the way)', icon: '🧭', level: 'B1', turns: [
      { you: [['மன்னிக்கவும், ரயில் நிலையம் எங்கே?', 'mannikkavum, rayil nilaiyam engae?']] },
      { them: 'நேராக போய் இடது பக்கம் திரும்புங்கள்.', tr: 'neraaga poi idadhu pakkam thirumbungal.', en: 'Go straight and turn left.' }, { you: [['எவ்வளவு தூரம்?', 'evvalavu dhooram?']] },
      { them: 'ஐந்து நிமிடம் நடந்தால் போதும்.', tr: 'aindhu nimidam nadandhaal podhum.', en: 'A five-minute walk is enough.' }, { you: [['மிகவும் நன்றி!', 'migavum nandri!']] }] }
  ],
  de: [
    { id: 'cafe', title: 'Im Café', icon: '☕', level: 'A1', turns: [
      { them: 'Hallo! Was möchten Sie?', en: 'Hello! What would you like?' }, { you: ['Einen Kaffee, bitte.'] },
      { them: 'Möchten Sie auch etwas essen?', en: 'Would you like something to eat as well?' }, { you: ['Ja, ein Croissant, bitte.', 'Nein, danke.'] },
      { them: 'Das macht vier Euro fünfzig.', en: 'That’s four euros fifty.' }, { you: ['Kann ich mit Karte zahlen?'] },
      { them: 'Ja, natürlich. Schönen Tag noch!', en: 'Yes, of course. Have a nice day!' }, { you: ['Danke, gleichfalls!'] }] }
  ],
  fr: [
    { id: 'cafe', title: 'Au café', icon: '☕', level: 'A1', turns: [
      { them: 'Bonjour ! Qu’est-ce que vous désirez ?', en: 'Hello! What would you like?' }, { you: ['Un café, s’il vous plaît.'] },
      { them: 'Vous voulez manger quelque chose ?', en: 'Would you like something to eat?' }, { you: ['Oui, un croissant, s’il vous plaît.', 'Non, merci.'] },
      { them: 'Ça fait quatre euros cinquante.', en: 'That’s four euros fifty.' }, { you: ['Je peux payer par carte ?'] },
      { them: 'Bien sûr. Bonne journée !', en: 'Of course. Have a nice day!' }, { you: ['Merci, vous aussi !'] }] }
  ],
  zh: [
    { id: 'cafe', title: '在咖啡馆 (At the café)', icon: '☕', level: 'A1', turns: [
      { them: '你好！你要喝什么？', tr: 'nǐ hǎo! nǐ yào hē shénme?', en: 'Hello! What would you like to drink?' }, { you: [['我要一杯咖啡。', 'wǒ yào yì bēi kāfēi.']] },
      { them: '还要别的吗？', tr: 'hái yào bié de ma?', en: 'Anything else?' }, { you: [['不要了，谢谢。', 'bú yào le, xièxie.']] },
      { them: '一共二十块。', tr: 'yígòng èrshí kuài.', en: 'Twenty yuan in total.' }, { you: [['可以刷卡吗？', 'kěyǐ shuā kǎ ma?']] },
      { them: '可以。谢谢！', tr: 'kěyǐ. xièxie!', en: 'Sure. Thank you!' }, { you: [['再见！', 'zàijiàn!']] }] }
  ],
  ja: [
    { id: 'cafe', title: 'カフェで (At the café)', icon: '☕', level: 'A1', turns: [
      { them: 'いらっしゃいませ！ごちゅうもんは？', tr: 'irasshaimase! gochūmon wa?', en: 'Welcome! What would you like to order?' }, { you: [['コーヒーをひとつください。', 'kōhī o hitotsu kudasai.', ['コーヒーを一つください', 'コーヒー1つください']]] },
      { them: 'ほかになにかいかがですか？', tr: 'hoka ni nanika ikaga desu ka?', en: 'Would you like anything else?' }, { you: [['だいじょうぶです。', 'daijōbu desu.', ['大丈夫です']]] },
      { them: 'よんひゃくえんです。', tr: 'yonhyaku en desu.', en: 'That is 400 yen.' }, { you: [['カードでいいですか？', 'kādo de ii desu ka?']] },
      { them: 'はい、ありがとうございます！', tr: 'hai, arigatō gozaimasu!', en: 'Yes, thank you very much!' }, { you: [['ありがとうございます。', 'arigatō gozaimasu.']] }] }
  ]
};
