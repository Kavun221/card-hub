/*
 * tv-data.js – the built-in packs for 🧠 Trivia packs. [question, [options], index of the right one].
 * Your own packs are made in the extension and synced (trivia/packs.json).
 */
window.TV_PACKS = [
  { id: 'norway', icon: '🇳🇴', name: 'Norway', qs: [
    ['What is the capital of Norway?', ['Bergen', 'Oslo', 'Trondheim', 'Tromsø'], 1],
    ['What is Norway’s longest fjord?', ['Geirangerfjord', 'Hardangerfjord', 'Sognefjord', 'Oslofjord'], 2],
    ['On which date is Norway’s Constitution Day?', ['17 May', '1 June', '6 June', '24 June'], 0],
    ['What is Norway’s highest mountain?', ['Snøhetta', 'Glittertind', 'Galdhøpiggen', 'Store Skagastølstind'], 2],
    ['What is Norway’s currency?', ['Euro', 'Norwegian krone', 'Swedish krona', 'Danish krone'], 1],
    ['Which explorer led the first expedition to reach the South Pole (1911)?', ['Fridtjof Nansen', 'Roald Amundsen', 'Thor Heyerdahl', 'Leif Erikson'], 1],
    ['Who painted “The Scream”?', ['Edvard Munch', 'Claude Monet', 'Edvard Grieg', 'Vincent van Gogh'], 0],
    ['Which town hosted the 1994 Winter Olympics?', ['Oslo', 'Lillehammer', 'Hamar', 'Trondheim'], 1],
    ['What is “brunost”?', ['A fish dish', 'Brown cheese', 'A pastry', 'A dance'], 1],
    ['Which city is called the “Gateway to the Fjords”?', ['Stavanger', 'Bergen', 'Ålesund', 'Bodø'], 1]
  ] },
  { id: 'movies', icon: '🎬', name: 'Movies & TV', qs: [
    ['Which film series features the line “May the Force be with you”?', ['Star Trek', 'Star Wars', 'Dune', 'Avatar'], 1],
    ['Who directed “Jurassic Park” (1993)?', ['James Cameron', 'Steven Spielberg', 'George Lucas', 'Ridley Scott'], 1],
    ['Which hobbit carries the One Ring to Mordor?', ['Sam', 'Bilbo', 'Frodo', 'Pippin'], 2],
    ['In “Toy Story”, what kind of toy is Woody?', ['A robot', 'A cowboy', 'A space ranger', 'A dinosaur'], 1],
    ['Which 1997 film about a sinking ship won 11 Oscars?', ['Titanic', 'The Abyss', 'Poseidon', 'Waterworld'], 0],
    ['What colour is Shrek?', ['Blue', 'Green', 'Grey', 'Brown'], 1],
    ['Which school does Harry Potter attend?', ['Beauxbatons', 'Durmstrang', 'Hogwarts', 'Ilvermorny'], 2],
    ['What is the snowman called in “Frozen”?', ['Sven', 'Olaf', 'Kristoff', 'Hans'], 1],
    ['Paddington Bear comes from which country?', ['Peru', 'Canada', 'Brazil', 'Kenya'], 0],
    ['What kind of fish is Nemo?', ['A goldfish', 'A clownfish', 'A blue tang', 'A pufferfish'], 1]
  ] },
  { id: 'cloud', icon: '☁️', name: 'Cloud, IT & projects', qs: [
    ['What does SaaS stand for?', ['Storage as a Service', 'Software as a Service', 'Security as a Service', 'Servers as a Service'], 1],
    ['Which Azure service runs small pieces of code without managing servers?', ['Azure Functions', 'Azure Virtual Machines', 'Azure Files', 'Azure DNS'], 0],
    ['In Azure, what holds related resources for one solution?', ['A subscription', 'A resource group', 'A tenant', 'A region'], 1],
    ['Which Azure service stores unstructured data like images and videos?', ['Blob Storage', 'Azure SQL', 'Table Storage', 'Cosmos DB'], 0],
    ['In ServiceNow, an unplanned interruption of a service is logged as …', ['A change', 'A problem', 'An incident', 'A request'], 2],
    ['Which ITIL practice looks for the root cause of incidents?', ['Change enablement', 'Problem management', 'Service desk', 'Release management'], 1],
    ['In project management, what does WBS stand for?', ['Work Breakdown Structure', 'Weekly Budget Summary', 'Workflow Business System', 'Work Backlog Schedule'], 0],
    ['In Scrum, what is a fixed-length iteration called?', ['A milestone', 'A phase', 'A sprint', 'A gate'], 2],
    ['Which organisation publishes the PMBOK Guide?', ['ISO', 'PMI', 'AXELOS', 'IEEE'], 1],
    ['In every cloud model, who is responsible for the physical datacenter?', ['The customer', 'The cloud provider', 'Both equally', 'Nobody'], 1]
  ] },
  { id: 'science', icon: '🔬', name: 'Science & nature', qs: [
    ['What is the chemical symbol for gold?', ['Ag', 'Au', 'Gd', 'Go'], 1],
    ['Which planet is closest to the Sun?', ['Venus', 'Mercury', 'Mars', 'Earth'], 1],
    ['At sea level, water boils at …', ['90 °C', '100 °C', '110 °C', '120 °C'], 1],
    ['What is the largest organ of the human body?', ['The liver', 'The brain', 'The skin', 'The lungs'], 2],
    ['How many bones does an adult human have?', ['186', '206', '226', '246'], 1],
    ['Light travels at about …', ['3 000 km/s', '30 000 km/s', '300 000 km/s', '3 000 000 km/s'], 2],
    ['Which part of the cell is called its “powerhouse”?', ['The nucleus', 'The ribosome', 'The mitochondria', 'The membrane'], 2],
    ['What do giant pandas mainly eat?', ['Fish', 'Bamboo', 'Berries', 'Insects'], 1],
    ['H₂O is the formula for …', ['Salt', 'Water', 'Hydrogen peroxide', 'Oxygen'], 1],
    ['Which force keeps us on the ground?', ['Magnetism', 'Friction', 'Gravity', 'Inertia'], 2]
  ] },
  { id: 'geo', icon: '🌍', name: 'Geography', qs: [
    ['What is the largest hot desert in the world?', ['Gobi', 'Kalahari', 'Sahara', 'Arabian'], 2],
    ['What is the smallest country in the world?', ['Monaco', 'Vatican City', 'San Marino', 'Liechtenstein'], 1],
    ['Mount Everest is on the border of Nepal and …', ['India', 'China', 'Bhutan', 'Pakistan'], 1],
    ['What is the capital of Australia?', ['Sydney', 'Melbourne', 'Canberra', 'Perth'], 2],
    ['What is the capital of Canada?', ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], 1],
    ['Which ocean lies between Africa and Australia?', ['Atlantic', 'Pacific', 'Indian', 'Southern'], 2],
    ['Which country is shaped like a boot?', ['Greece', 'Italy', 'Portugal', 'Croatia'], 1],
    ['What is the capital of Spain?', ['Barcelona', 'Seville', 'Madrid', 'Valencia'], 2],
    ['Which is the largest country by area?', ['Canada', 'China', 'USA', 'Russia'], 3],
    ['Which country has the most people (since 2023)?', ['China', 'India', 'USA', 'Indonesia'], 1]
  ] },
  { id: 'music', icon: '🎵', name: 'Music', qs: [
    ['How many keys does a standard piano have?', ['76', '82', '88', '92'], 2],
    ['Which composer kept composing after becoming deaf?', ['Mozart', 'Bach', 'Beethoven', 'Chopin'], 2],
    ['John, Paul, George and Ringo were …', ['The Rolling Stones', 'The Beatles', 'Queen', 'ABBA'], 1],
    ['Which Norwegian band sang “Take On Me”?', ['a-ha', 'Röyksopp', 'Kygo', 'Madcon'], 0],
    ['Which country won Eurovision 2024?', ['Croatia', 'Sweden', 'Switzerland', 'Italy'], 2],
    ['How many lines does a musical staff have?', ['4', '5', '6', '7'], 1],
    ['Which instrument has pipes and is often found in churches?', ['Harp', 'Organ', 'Cello', 'Accordion'], 1],
    ['Who is often called the “Queen of Pop”?', ['Madonna', 'Adele', 'Shakira', 'Beyoncé'], 0],
    ['Mozart was born in …', ['Germany', 'Austria', 'Italy', 'Switzerland'], 1],
    ['In music, what does “forte” mean?', ['Slow', 'Quiet', 'Loud', 'Fast'], 2]
  ] }
];
