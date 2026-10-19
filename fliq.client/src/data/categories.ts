/*
 * Kategorie tematyczne talii: angielskie hasła ze słownika (words.csv) pogrupowane ręcznie.
 * Do kategorii trafiły tylko słowa, których główne tłumaczenie pasuje do tematu (np. bez „coach” = trener w podróżach).
 * Słowo może należeć do kilku kategorii. Hasła, których nie ma w słowniku, są przy budowaniu talii pomijane.
 * Format: słowa rozdzielone spacjami i nowymi liniami.
 */

export const categoryWords = {
  codziennosc: `
    house home apartment room bedroom bathroom kitchen garden basement attic balcony porch
    hallway staircase stair roof wall floor ceiling door window windowsill doorbell doorknob
    keyhole key lock padlock furniture table chair sofa couch bed mattress pillow
    cushion duvet wardrobe closet drawer shelf bookshelf cupboard cabinet desk lamp chandelier
    curtain carpet rug doormat mirror clock vase picture frame candle shower bath
    bathtub sink tap toilet towel soap shampoo toothbrush toothpaste comb hairbrush razor
    deodorant perfume ironing laundry detergent broom sponge dust trash bin bag basket
    box jar bottle screwdriver pliers drill saw nail screw stepladder toolbox wheelbarrow
    hose fence gate yard lawn chore tidy untidy messy spotless cosy comfortable
    clothes shirt blouse sweater cardigan hoodie jacket coat raincoat waistcoat suit dress
    trousers pants jeans overalls pyjamas tracksuit bathrobe nightgown sock shoe boot sandal
    slipper sneaker hat cap beanie scarf glove belt tie pocket button umbrella
    wallet backpack ring necklace bracelet earring jewelry family mother father mom dad
    parent brother sister son daughter husband wife child baby grandmother grandfather grandma
    grandpa granny aunt uncle cousin nephew niece stepmother stepfather godmother twin neighbor
    neighbour guest wake sleep nap snooze oversleep cook clean wash sweep babysit
    morning evening weekend daily
  `,
  jedzenie: `
    food meal breakfast lunch dinner supper snack dessert dish recipe restaurant cafe
    kitchen cook chef bake boil fry roast grill stir chop knead taste
    flavour flavor delicious tasty spicy salty sweet sour bitter crispy crunchy juicy
    soggy mouldy fresh rotten hungry thirsty eat drink sip swallow chew bite
    bread loaf crust crumb toast butter cheese milk cream yogurt egg yolk
    meat beef pork chicken ham bacon sausage salami fish salmon tuna shrimp
    lobster oyster crab rice pasta noodle pizza sandwich burger soup broth stew
    salad sauce gravy dressing mayonnaise ketchup mustard vinegar oil salt pepper sugar
    honey jam marmalade syrup flour dough cake cookie biscuit muffin croissant pancake
    waffle doughnut porridge cereal omelette chocolate candy lollipop toffee fudge marshmallow pretzel
    popcorn custard pudding ice fruit apple banana orange lemon grape grapefruit tangerine
    pear peach apricot cherry strawberry raspberry blueberry cranberry melon watermelon pineapple coconut
    mango kiwi fig nut walnut hazelnut almond peanut chestnut vegetable potato tomato
    carrot onion garlic cabbage lettuce cucumber bean pea corn mushroom pumpkin spinach
    broccoli cauliflower celery leek radish turnip beetroot asparagus artichoke zucchini eggplant aubergine
    parsley dill herb spice cinnamon vanilla coffee tea juice water beer wine
    vodka whisky champagne cocktail plate bowl cup mug fork knife spoon cutlery
    chopsticks napkin tablecloth tray jug kettle toaster saucepan pan pot oven fridge
    freezer microwave dishwasher ladle spatula whisk colander grater sieve teapot saucer corkscrew
    blender
  `,
  podroze: `
    travel trip journey voyage tour tourist tourism holiday vacation abroad passport visa
    ticket luggage baggage suitcase backpack backpacker map guide itinerary sightseeing souvenir postcard
    hotel airport flight plane airplane aircraft pilot passenger departure arrival gate terminal
    delay train station platform railway subway metro tram bus taxi car lorry
    truck van motorcycle bicycle bike scooter ship boat ferry yacht cruise canoe
    kayak port harbour harbor road street avenue highway motorway roundabout crossroads junction
    bridge tunnel traffic pavement sidewalk crossing corner city town village capital downtown
    suburb district neighborhood building skyscraper tower church cathedral castle palace museum gallery
    theatre theater cinema park zoo market shop store mall supermarket bakery pharmacy
    bank post office library hospital police embassy fountain monument statue beach seaside
    coast shore island mountain lake river camp tent drive ride fly walk
    hike hitchhike explore visit arrive leave pack cancel cross turn north south
    east west left right direction distance kilometre mile border foreign local exotic
  `,
  emocje: `
    emotion feeling mood happy happiness sad sadness glad joy cheerful excited excitement
    pleased proud pride grateful thankful calm peaceful relaxed nervous anxious anxiety worried
    worry afraid fear panic shy ashamed guilty guilt jealous jealousy envy angry
    anger furious upset disappointed disappointment lonely loneliness boredom tired confused surprise hope
    love hate hatred like dislike adore admire respect trust doubt regret miss
    cry laugh smile grin frown sigh scream yell shout giggle blush tear
    kindness friendly honest dishonest brave courage coward cowardly clever smart wise stupid
    silly foolish lazy impatient generous selfish greedy modest arrogant confident confidence quiet
    loud funny serious strict gentle cruel nice bossy nosy grumpy clumsy cheeky
    naughty stubborn curious careful careless crazy mad optimistic sensitive emotional passionate loyal
    reliable ambitious creative empathy compassion character personality temper attitude behaviour behavior
  `,
  technologia: `
    technology computer laptop phone smartphone mobile screen touchscreen keyboard mouse printout scanner
    camera video photo photograph picture image file document program software app application
    website internet online offline email message chat text blog podcast download upload
    install update delete print click password login account user username profile network
    digital data database server cloud code programmer developer hacker virus battery charger
    plug socket headphones earphones microphone television tv radio game player level score
    win lose team match tournament champion console controller jigsaw crossword chess dice
    toy doll ball kite hobby fun entertainment music song singer band concert
    album guitar piano drum violin dance dancer film movie series episode actor
    actress cartoon comedy drama horror show channel news magazine newspaper novel comic
    book reader fan celebrity star festival party
  `,
  szkola: `
    school class classroom lesson subject homework exercise exam test study learn teach
    teacher student pupil classmate headmaster principal professor lecturer lecture university college course
    degree diploma graduate science history geography math mathematics physics chemistry biology literature
    language grammar spelling vocabulary dictionary word sentence paragraph essay notebook notepad textbook
    pen pencil crayon eraser stapler paperclip highlighter blackboard chalk desk bag backpack
    timetable semester library knowledge skill research experiment question answer mistake correct example
    explain understand remember forget practice practise read write spell count calculate work
    job career office company business firm boss manager employee employer colleague staff
    team meeting interview salary wage pay money income tax contract project deadline
    task report customer client sale market price cost profit loss budget invoice
    factory industry trade shop worker engineer doctor nurse lawyer police officer firefighter
    farmer driver pilot soldier artist writer journalist designer architect accountant secretary assistant
    cashier waiter waitress chef baker butcher plumber electrician carpenter locksmith mechanic hairdresser
    barber tailor gardener lifeguard librarian pharmacist dentist veterinarian surgeon scientist retire hire
    resign apply promote earn
  `,
  przyroda: `
    nature environment planet earth world sky sun moon star cloud rain snow
    wind storm thunder lightning thunderstorm hailstorm hailstone hail drizzle downpour heatwave sleet
    fog mist frost ice icicle snowflake rainbow weather climate season spring summer
    autumn winter temperature hot cold warm wet dry sunny rainy windy forest
    wood jungle desert mountain hill valley cliff cave canyon volcano glacier river
    lake sea ocean wave beach coast island shore seashore shoreline riverbank stream
    waterfall pond marsh field meadow grass flower rose tulip daisy dandelion tree
    leaf branch root seed acorn pinecone plant bush moss rock stone sand
    soil mud earthquake flood drought tornado hurricane animal pet dog puppy cat
    kitten horse foal cow calf pig piglet sheep lamb goat donkey rabbit
    mouse rat hamster squirrel hedgehog fox wolf bear deer lion tiger elephant
    giraffe monkey zebra camel kangaroo snake lizard frog toad turtle tortoise bird
    eagle owl pigeon crow duck duckling chicken chick hen goose swan penguin
    ostrich flamingo seagull woodpecker fish shark whale dolphin walrus octopus jellyfish insect
    bee wasp ant mosquito spider beetle ladybird grasshopper worm snail tadpole nest
    beehive anthill cobweb antler feather wing tail
  `,
  zdrowie: `
    body head face hair eye eyebrow eyelash eyelid ear earlobe nose nostril
    mouth lip tooth tongue chin jaw forehead neck throat shoulder arm elbow
    wrist hand finger thumb fingernail chest breast stomach belly hip leg knee
    ankle foot toe toenail heel skin bone blood heart brain lung liver
    kidney freckle dimple wrinkle health healthy unhealthy ill illness sick sickness disease
    pain toothache earache backache stomachache fever flu cough sneeze hiccup sore wound
    injury bruise blister sprain burn sunburn infection allergy heartburn cancer virus doctor
    nurse dentist surgeon patient hospital clinic pharmacy medicine medication pill drug vaccine
    injection plaster bandage crutch wheelchair operation surgery treatment therapy cure recover recovery
    heal hurt bleed breathe breath diet exercise fitness gym sport run jog
    sleep rest tired weak strong fat thin overweight weight height pregnant birth
    born die death alive dead mental stress
  `,
} as const satisfies Record<string, string>;

export type CategoryId = keyof typeof categoryWords;
