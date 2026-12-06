/*
 * ty-data.js – texts for the Typing trainer.
 *   TY_LANGS[lang] = { name, flag, keys: special characters shown as buttons, texts: { easy: [...], medium: [...], hard: [...] } }
 *   easy = common short words, medium = everyday sentences, hard = study sentences (IT, cloud, projects).
 *   The Tamil texts are typed with the phonetic/Tamil keyboard of your device.
 */
window.TY_LANGS = {
  en: { name: 'English', flag: '🇬🇧', keys: [], texts: {
    easy: ['the and for you with this that have from they will one all time year day work home good make know take people over think back', 'cat sun cup road blue green tree book door hand food time play rain city song door star game water light'],
    medium: ['I usually start my day with a cup of coffee and a short walk before work.', 'Learning a little every day is better than studying for hours once a week.', 'Please send me the meeting notes when you have time this afternoon.'],
    hard: ['Azure role-based access control assigns a role to a security principal at a specific scope.', 'A business rule in ServiceNow runs on the server when a record is inserted, updated or deleted.', 'The critical path is the longest sequence of dependent activities in the project schedule.'] } },
  no: { name: 'Norwegian', flag: '🇳🇴', keys: ['æ', 'ø', 'å'], texts: {
    easy: ['og i det som en på er til av for med har ikke de å men vi være jeg hun han', 'blå grønn sør nord øst hånd år påske lørdag søndag grønnsaker bær høst sjø ørret'],
    medium: ['Jeg står opp klokka sju og drikker en kopp kaffe før jeg går på jobb.', 'På lørdag skal vi gå på tur i skogen og spise matpakke ved vannet.', 'Kan du hjelpe meg med å finne veien til togstasjonen?'],
    hard: ['Prosjektlederen må følge opp risikoer, avhengigheter og leveranser gjennom hele prosjektet.', 'Brukeren får tilgang til ressursen gjennom en rolletildeling i abonnementet.', 'Selv om været var dårlig, bestemte vi oss for å gå på ski likevel.'] } },
  de: { name: 'German', flag: '🇩🇪', keys: ['ä', 'ö', 'ü', 'ß'], texts: {
    easy: ['und der die das ist nicht ein ich sie es mit auf für schön groß Straße Mädchen Tür', 'Haus Baum Buch Tisch Wasser Brot Käse Zug Stadt Hund Katze Sonne Regen'],
    medium: ['Am Wochenende fahre ich mit dem Fahrrad zum Markt und kaufe frisches Gemüse.', 'Könnten Sie mir bitte sagen, wie spät es ist?', 'Wir treffen uns um acht Uhr vor dem Bahnhof.'],
    hard: ['Die Projektleiterin überprüft wöchentlich den Fortschritt und die Risiken des Projekts.', 'Nach der Prüfung möchte ich mich für eine größere Stelle bewerben.'] } },
  fr: { name: 'French', flag: '🇫🇷', keys: ['é', 'è', 'ê', 'à', 'ç', 'ù', 'ô'], texts: {
    easy: ['le la les un une et est pas pour avec être avoir très café été élève fête', 'maison pain fromage école mère père frère sœur forêt fenêtre hôtel'],
    medium: ['Le matin, je bois un café et je lis les nouvelles avant de partir.', 'Est-ce que vous pouvez répéter plus lentement, s’il vous plaît ?', 'Nous avons visité le musée et mangé dans un petit restaurant.'],
    hard: ['Le chef de projet présente l’état d’avancement et les risques à l’équipe chaque semaine.', 'Après l’examen, elle a décidé de continuer à étudier le cloud.'] } },
  ta: { name: 'Tamil', flag: '🇱🇰', keys: [], texts: {
    easy: ['அம்மா அப்பா வீடு பள்ளி தண்ணீர் சோறு பூ மரம் நாய் பூனை', 'ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு'],
    medium: ['என் பெயர் மீனா. நான் சென்னையில் வசிக்கிறேன்.', 'காலையில் நாங்கள் தேநீர் குடிக்கிறோம்.', 'நான் பள்ளிக்குப் போகிறேன்.'],
    hard: ['ரவி அப்பாவுடன் சந்தைக்குப் போனான்.', 'வீட்டிற்கு வந்ததும் அம்மா மாம்பழச் சாறு செய்தார்.'] } }
};
