/*
 * gm-words.js – the word list for Crossword and Word search (clues written for Card Hub).
 * Add your own words: one line "WORD|clue". Only letters A–Z, 3–10 letters. Themes are used by
 * Word search to pick words that belong together.
 *   GM.WORDS = [{ w: 'PLANET', c: 'Earth or Mars', t: 'space' }, …]
 */
window.GM = window.GM || {};
(function (GM) {
  'use strict';
  const RAW = {
    nature: `TREE|Tall plant with a trunk
RIVER|Flowing body of fresh water
OCEAN|The Atlantic or the Pacific
FOREST|Large area full of trees
DESERT|Dry, sandy region
ISLAND|Land with water all around
VALLEY|Low land between hills
MOUNTAIN|Very high hill
FLOWER|Blossom on a plant
LEAF|Green part of a branch
ROOT|Plant part under the soil
SEED|A plant starts from this
STORM|Bad weather with wind and rain
CLOUD|White shape in the sky
THUNDER|Loud sound after lightning
RAINBOW|Arc of colours after rain
SUNSET|When the sun goes down
FROST|Ice crystals on a cold morning
BREEZE|Light, gentle wind
MEADOW|Grassy field
LAKE|Body of water surrounded by land
STONE|Small piece of rock
SAND|Beach material
MOSS|Soft green plant on rocks
CAVE|Hollow in a hillside`,
    animals: `TIGER|Big striped cat
EAGLE|Large bird of prey
DOLPHIN|Clever sea mammal
RABBIT|Animal with long ears that hops
TURTLE|Reptile with a shell
OWL|Night bird that hoots
WOLF|Wild relative of the dog
HORSE|Animal you can ride
ZEBRA|Striped animal of the savanna
PENGUIN|Bird that swims but cannot fly
SPIDER|It spins a web
BEAR|Large furry animal that hibernates
MOOSE|Large deer of the north
SALMON|Fish that swims upstream
FOX|Sly red animal
PARROT|Colourful bird that can copy words
CAMEL|Desert animal with humps
OTTER|Playful river mammal
BEE|Insect that makes honey
WHALE|Largest animal in the sea
LION|King of the jungle
GOAT|Farm animal with horns and a beard
DUCK|Bird that quacks
ANT|Tiny insect living in colonies
SHARK|Sea predator with fins`,
    tech: `SERVER|Computer that serves others on a network
CLOUD|Online storage and computing
ROUTER|Device that directs network traffic
PYTHON|Programming language named after a comedy group
BROWSER|Program for visiting websites
PIXEL|Smallest dot on a screen
LAPTOP|Portable computer
KEYBOARD|You type on it
MOUSE|Pointer you move by hand
CODE|Instructions for a computer
BUG|Error in a program
FIREWALL|Network security barrier
PASSWORD|Secret word to log in
EMAIL|Electronic letter
WEBSITE|Pages on the internet
SCRIPT|Small program
DATA|Facts and figures
BACKUP|Safety copy of files
TOKEN|Digital key for access
NETWORK|Connected computers
CACHE|Fast temporary storage
SYNC|Keep two devices the same
ROBOT|Machine that does tasks
SCREEN|Display of a phone or computer
CABLE|Wire that connects devices`,
    food: `APPLE|Red or green fruit
BANANA|Long yellow fruit
BREAD|Baked loaf
CHEESE|Made from milk, often yellow
PASTA|Spaghetti or penne
PIZZA|Italian dish with toppings
SALAD|Mix of fresh vegetables
SOUP|Hot liquid meal
HONEY|Sweet food made by bees
LEMON|Sour yellow fruit
CARROT|Orange root vegetable
POTATO|Vegetable for fries
RICE|Small grains, a staple food
SUGAR|Sweetener
BUTTER|Spread made from cream
COFFEE|Morning drink with caffeine
WAFFLE|Breakfast with a grid pattern
OLIVE|Small fruit pressed for oil
GRAPE|Fruit used for wine
TOMATO|Red fruit used as a vegetable
ONION|Vegetable that can make you cry
PEPPER|Spicy seasoning
CAKE|Birthday dessert
COOKIE|Small sweet biscuit
MANGO|Sweet tropical fruit`,
    world: `NORWAY|Land of fjords
OSLO|Capital of Norway
PARIS|City of the Eiffel Tower
ROME|Ancient city with the Colosseum
TOKYO|Capital of Japan
EGYPT|Country of the pyramids
CANADA|Country with the maple leaf flag
BRAZIL|Largest country in South America
INDIA|Country with the Taj Mahal
SPAIN|Country of flamenco
LONDON|Capital on the Thames
BERLIN|Capital of Germany
AFRICA|Second largest continent
EUROPE|Continent of many countries
ASIA|Largest continent
ARCTIC|Region around the North Pole
FJORD|Narrow sea inlet between cliffs
BRIDGE|It crosses a river
CASTLE|Fortress of a king
HARBOR|Where ships dock
VOLCANO|Mountain that can erupt
GLACIER|Slow river of ice
MAP|Drawing of an area
CITY|Large town
VILLAGE|Small settlement`,
    mind: `PUZZLE|Problem to solve for fun
RIDDLE|Question with a clever answer
MEMORY|Ability to remember
LOGIC|Reasoning step by step
BRAIN|Organ you think with
FOCUS|Full attention
IDEA|Thought or plan
CLUE|Hint that helps solve
ANSWER|Reply to a question
LEARN|Gain knowledge
STUDY|Read to learn
EXAM|Test at school
GOAL|What you aim for
CHESS|Board game with kings and pawns
QUIZ|Set of questions
SCORE|Points in a game
LEVEL|Stage of difficulty
TIMER|Counts the seconds
CHALLENGE|Hard task to test you
GENIUS|Very clever person
WISDOM|Knowledge and good judgement
CALM|Peaceful and relaxed
DREAM|Story in your sleep
SKILL|Something you are good at
HABIT|Something you do regularly`
  };
  GM.WORDS = [];
  Object.entries(RAW).forEach(([t, txt]) => txt.split('\n').forEach(line => {
    const [w, c] = line.split('|'); if (w && c && /^[A-Z]{3,10}$/.test(w.trim())) GM.WORDS.push({ w: w.trim(), c: c.trim(), t });
  }));
  GM.THEMES = Object.keys(RAW);
  GM.THEME_NAMES = { nature: 'Nature', animals: 'Animals', tech: 'Tech', food: 'Food', world: 'World', mind: 'Mind' };
})(window.GM);
