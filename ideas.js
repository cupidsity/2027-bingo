// short goals for "fill empty squares", grouped into packs; each one fits a small square
const IDEA_PACKS = {
  everyday: [
    "read 12 books", "drink more water", "sleep 8 hours", "try a new hobby", "make a new friend",
    "call home more", "try a new food", "learn a new recipe", "say yes to a plan", "clean out my closet",
    "write a letter", "fix something broken", "keep a plant alive", "learn a song", "take more photos",
    "go a week without takeout", "learn a card game", "watch the sunrise", "finish a puzzle", "do a digital detox day",
    "get a new haircut", "learn a new language", "volunteer", "try a new coffee shop", "post something i made",
  ],
  engineering: [
    "solder my own board", "ship a side project", "build a robot", "make a custom keyboard", "3d print something useful",
    "learn python", "contribute to open source", "design a pcb", "build an app", "make a game",
    "set up a home server", "learn rust", "build a pi project", "code a website", "wire up a sensor",
    "write a tech blog post", "go to a hackathon", "build something with ai", "fix my own electronics", "learn cad",
    "make a cyberdeck", "get 100 github stars", "build a smart home gadget", "learn embedded c", "make an led project",
  ],
  art: [
    "finish a sketchbook", "try pottery", "paint a mural", "draw every day for a month", "make a zine",
    "learn watercolor", "sell my art", "try digital art", "make pixel art", "take a life drawing class",
    "make my own stickers", "learn to crochet", "make a short film", "design a poster", "try printmaking",
    "go to an art show", "make a comic", "learn calligraphy", "sew something i wear", "make a scrapbook",
    "do my own nail art", "draw a self portrait", "learn to animate", "make a collage", "start an art account",
  ],
  travel: [
    "visit a new country", "take a solo trip", "take a road trip", "go camping", "see the northern lights",
    "visit a friend far away", "go to the beach", "try street food abroad", "take a train trip", "go to a festival",
    "visit a national park", "stay somewhere unusual", "travel with no plan", "see a famous landmark", "go hiking",
    "learn hi in 5 languages", "visit a new city", "go stargazing", "take a weekend trip", "fly somewhere alone",
    "see a waterfall", "go island hopping", "keep a travel journal", "visit family abroad", "go on a food tour",
  ],
  health: [
    "run a 5k", "walk 10k steps", "stretch every morning", "try yoga", "learn to swim",
    "gym 3x a week", "try rock climbing", "do a pull up", "take a dance class", "learn to skate",
    "cook at home more", "eat more veggies", "go to bed earlier", "drink less soda", "try pilates",
    "bike somewhere new", "hold a 2 min plank", "join a sports team", "hike a mountain", "walk without my phone",
    "try a new workout", "see the dentist", "meal prep", "quit energy drinks", "try boxing",
  ],
  money: [
    "save money every month", "build an emergency fund", "pay off a card", "start investing", "make a budget",
    "start a side hustle", "sell things i don't use", "ask for a raise", "no spend weekend", "learn about taxes",
    "save for a trip", "cancel unused subs", "make my first sale", "track every expense", "open a savings account",
    "cook instead of eating out", "buy something secondhand", "start my own business", "hit a savings goal", "read a money book",
    "do a no buy month", "earn money from a hobby", "negotiate a bill", "give to a cause", "pay myself first",
  ],
  friends: [
    "host a dinner", "throw a party", "plan a friend trip", "go to a concert", "make a new friend",
    "go to a comedy show", "have a game night", "send birthday cards", "go on a picnic", "join a club",
    "go to a farmers market", "see a play", "karaoke night", "visit an old friend", "go to a museum",
    "have a movie marathon", "try a group class", "go to a meetup", "cook with friends", "go bowling",
    "write a friend a letter", "plan a surprise", "go to a sports game", "start a group tradition", "go thrifting together",
  ],
  cozy: [
    "bake bread", "make a playlist a month", "read by a window", "start a journal", "make coffee at home",
    "have a slow sunday", "make candles", "redecorate my room", "watch every ghibli movie", "plant a garden",
    "knit a scarf", "make a vision board", "take a bubble bath", "make soup from scratch", "rewatch a childhood show",
    "go to a bookstore alone", "make a reading nook", "play a cozy game", "make tea a ritual", "frame my photos",
    "have a picnic at home", "finish a puzzle in a day", "make hot chocolate", "sleep in once a week", "light a candle and read",
  ],
};
