// The new lantern works: every number (docs/wiki/55-works-revamp.md). Shared by the game and tools/works-hall-model.js.
// Rates are per minute. One light is one plain candle's worth, so a better candle is worth more light.
(function (root) {
  root.HALL_TUNING = {
    COLS: 10, ROWS: 6,                       // tiles; four bays of 5 x 3 (HALL_CORE.bayOf)
    PILLARS: 2,                              // in each bay, on tiles picked from the save's own seed
    START: { light: 60, pipes: 0, lamps: 3 },// the crate of old candles
    // machines: what one makes a minute at level 1
    BED: { ff: 80, grow: 1.35, caps: 12, giantDiv: 4 },             // a giant-cap bed makes caps / giantDiv giant caps
    HIVE: { ff: 110, grow: 1.35, eats: 12, wax: 6 },                 // a giant cap fills a hive like giantDiv caps and gives one fine wax
    BENCH: { ff: 140, grow: 1.35, candles: 6, fineLight: 2.5, quick: 2, mould: 2.5, load: 40 },
    // section 2. A pot turns sand and charcoal into glass; a glazier puts new candles behind glass, and the lamp is worth more
    // light than the candles in it were. One lamp of each kind: glass and candles in, light out
    POT: { ff: 4000, grow: 1.35, glass: 8, sand: 0.5, coal: 1, big: { out: 2, coal: 1 }, slow: { out: 1, coal: 0.3 }, light: 20 },   // big and slow fires: how much glass next to a plain pot, and charcoal for one glass
    GLAZIER: { ff: 3000, grow: 1.35, lamps: 8, plain: { glass: 1, candles: 8, light: 100 }, storm: { glass: 2, candles: 8, light: 180 }, fairy: { glass: 1, candles: 16, light: 180 }, colour: { glass: 1, candles: 8, light: 150 }, light: 20 },   // light: what a level costs, in candles, next to a bed's
    // section 3. Gas is a flow: a gas post sends enough for so many machines beside a joined pipe, and past that they share it.
    // A forge stands at the open end of a pipe. A fitter puts `takes` light of finished lamps and some iron into a gas lamp
    GAS: { room: 2, gulp: 2, cast: 4 },      // machines' worth: each room of the pillars lit, Old Gulp, the casting floor's post
    PIPE: { n: 5, iron: 10, grow: 1.7, brass: 100 },   // five more lengths: iron, dearer each time, and brass for the joints
    LUMP: { secs: 900, max: 36 },            // the box by the hatch: a lump of ironstone for the satchel, while the ore post burns
    FORGE: { ff: 12000, grow: 1.35, iron: 4, ore: 1, coal: 2, hammer: { out: 2, coal: 2 }, hearth: { out: 1, coal: 0 }, light: 400 },
    FITTER: { ff: 16000, grow: 1.35, lamps: 10, takes: 400, plain: { iron: 1, x: 10 }, street: { iron: 2, x: 15 }, covered: { iron: 1, x: 10, out: 0.6 }, light: 400 },
    // section 4. A square is dark when nothing that glows stands on it or beside it; dark squares that touch are one dark. A night
    // cupboard stands in the dark and makes night. A silverer stands on the edge of a dark with a cupboard in it, and puts one
    // night behind `takes` light of gas lamps: each is worth 1 + `per` for every square of that dark (H.darks)
    CUP: { ff: 60000, grow: 1.35, night: 1, deep: { out: 2 }, light: 6000 },   // curtain: its own square and the four beside it are dark whatever stands next to them
    SIL: { ff: 80000, grow: 1.35, lamps: 6, takes: 20000, plain: { night: 1, x: 1 }, mirror: { night: 0.5, x: 1 }, black: { night: 2, x: 1.5 }, light: 6000 },
    DARK: { per: 0.5, moon: 4 },             // moon: how many squares the small moon counts for in the dark it hangs in
    SAND_LEFT: 100,                          // moulds never touch the last of the sand, so an order that wants some can always be filled
    CHEST: { ff: 200, grow: 1.5, room: 400 },
    SHELF: 400,                              // room for each material before chests (candles have no limit: Ida sells what's over)
    // what a machine likes. One rule each; a pipe doubles anything beside it
    LIKE: { run: 0.4, bedHive: 0.4, hiveHive: 0.2, benchPillar: 0.5, carpet: 0.6, gourd: 0.5, queen: 1.5, pipe: 1, colour: 0.6, warm: 1, potPot: 0.5, cool: 1 },
    // levels: output = level x 2^(marks passed). The first mark is also where a bed or bench becomes something else
    MARKS: [5, 10, 15, 20, 30, 45, 60],
    LEVEL: { ff: 1, grow: 1.4, lightFrom: 3, light: 10, lightGrow: 1.85, brassFrom: 5, brass: 6, brassGrow: 1.75 },
    REBUILD: 0.5,                            // changing what a machine became costs this share of its last level
    REFUND: 0.5,
    PRICE: 1, EASY: 500, EASE: 0.25, EASY2: 4000, EASE2: 0.85, EASY3: 80000, EASE3: 0.8, EASY4: 1200000, EASE4: 0.7, ALWAYS: 0.25,   // from section 2 on Ida always sells at least this share of what's made and not burned
            // fireflies for one light, until the works has made EASY light a minute; after that it falls by this power of its best (H.price)
    KEEPS: ['next', null],                   // candles kept back from Ida: 'next' = enough for what you're after (H.keepOf); null = she sells none
    KEEP_LEAST: 50,
    BAYS: { b: { light: 80 }, c: { order: 'mayor' }, d: { light: 1500, brass: 150 } },
    // lamp posts underground: light burned and goods sent, a minute; WARM seconds before a post lit again sends anything
    POSTS: {
      s1: { branch: 'sand', n: 1, light: 5, good: 'sand', sends: 10, name: 'the first sand post' },
      s2: { branch: 'sand', n: 2, light: 40, good: 'sand', sends: 80, name: 'the far sand post' },
      b1: { branch: 'brass', n: 1, light: 8, good: 'brass', sends: 2, name: 'the first brass post' },
      b2: { branch: 'brass', n: 2, light: 60, good: 'brass', sends: 14, name: 'the far brass post' },
      s3: { branch: 'sand', n: 3, light: 150, pump: true, fixed: true, name: 'the pump post' },   // sends nothing itself: every other post sends twice as much. fixed: can't be turned up
      c1: { branch: 'coal', n: 1, light: 150, good: 'coal', sends: 20, name: 'the first charcoal post' },
      c2: { branch: 'coal', n: 2, light: 1000, good: 'coal', sends: 120, name: 'the far charcoal post' },
      c3: { branch: 'coal', n: 3, light: 2500, bellows: true, fixed: true, name: 'the bellows post' },   // Bellows' own: the charcoal posts send twice as much
      e1: { branch: 'iron', n: 1, light: 2000, good: 'ore', sends: 30, fixed: true, name: 'the ore post' },
      e2: { branch: 'iron', n: 2, light: 6000, cast: true, fixed: true, name: 'the casting floor\'s post' },   // gas for more machines, and the ore post sends twice as much
      n1: { branch: 'night', n: 1, light: 0, good: 'night', sends: 10, fixed: true, out: true, name: 'the night store\'s lamp', go: 'the night store' },   // out: it's put out, not lit
    },
    // the store's own post is one you put out: dark, it burns nothing and sends night
    FIRST_NIGHT: 40,                         // what's in the jar from the counter, on the shelf with the first cupboard
    WARM: 30, TURNS: 3,                      // a post can be turned up TURNS times: each doubles what it burns and sends, and has to be won there first
    // orders: fixed when written, one at a time, free to send away. need: what they want; gives: what they pay with
    ORDERS: [
      { id: 'pell', need: { light: 80 }, gives: 'pell' },
      { id: 'gourdon', need: { light: 120 }, gives: 'gourd' },
      { id: 'mayor', need: { light: 250 }, gives: 'bay' },
      // the square, in three parts: `mins` minutes of the best the works has made, settled when it's first asked for (H.need)
      { id: 'square1', need: { light: 400, mins: 2 }, gives: 'square', after: 'mayor' },
      { id: 'ida', need: { light: 200, sand: 100, mins: 1 }, gives: 'queen', after: 'square1' },
      { id: 'square2', need: { light: 1000, sand: 100, mins: 4 }, gives: 'square', after: 'ida' },
      { id: 'square3', need: { light: 2500, brass: 100, mins: 5 }, gives: 'market', after: 'square2' },
      { id: 'ida2', need: { light: 4000, brass: 300, mins: 6 }, gives: 'queen', after: 'square3' },   // a second queen: the third rebuild. Two that can see each other both sulk (H.queenSees)
      // section 2, once the Stag is down or it's morning (`h.two`, set by the game)
      { id: 'pot', two: true, need: { light: 1500, coal: 30, brass: 100, mins: 1.5 }, gives: 'pot', after: 'square3', post: 'c1' },
      { id: 'glazier', two: true, need: { light: 800, glass: 40, mins: 0.5 }, gives: 'glazier', after: 'pot' },
      { id: 'bottle', two: true, need: { glass: 150 }, gives: 'bottle', after: 'glazier' },
      { id: 'beacon1', two: true, need: { light: 8000, sand: 300, mins: 2.5 }, gives: 'beacon', after: 'bottle' },
      { id: 'beacon2', two: true, need: { light: 25000, glass: 350, mins: 4 }, gives: 'beacon', after: 'beacon1' },
      { id: 'beacon3', two: true, need: { light: 60000, coal: 300, mins: 5, sea: 1 }, gives: 'beacon', after: 'beacon2' },   // sea: one of the big pieces of coloured glass off the islet (h.sea), which you keep
      // section 3 (`h.three`). heart: what the Bloom leaves; you keep nothing of it. evening waits for the spyglass (h.saw)
      { id: 'pipes', three: true, need: { light: 60000, brass: 200, mins: 1.5 }, gives: 'pipes', after: 'beacon3', gas: 1 },
      { id: 'forge', three: true, need: { ore: 60, coal: 200 }, gives: 'forge', after: 'pipes', post: 'e1' },
      { id: 'fitter', three: true, need: { light: 80000, iron: 20, mins: 1.5 }, gives: 'fitter', after: 'forge' },
      { id: 'winch', three: true, need: { light: 150000, iron: 80, mins: 3 }, gives: 'winch', after: 'fitter', flag: 'mineOpen' },
      { id: 'spring', three: true, need: { light: 200000, mins: 3, heart: 1 }, gives: 'winch', after: 'winch' },
      { id: 'evening', three: true, need: { light: 400000, glass: 200, iron: 200, mins: 5 }, gives: 'evening', after: 'spring', flag: 'sawPeak' },
      // section 4 (`h.four`). jar: the empty jar from the night store's counter (h.flags.jar). keeper: the night Wen took out, stamped as brought back (h.keeper)
      { id: 'wen', four: true, need: { light: 1000000, mins: 1 }, gives: 'nightkey', after: 'evening' },
      { id: 'cupboard', four: true, need: { light: 1000000, iron: 300, glass: 200, mins: 1 }, gives: 'cup', after: 'wen', flag: 'jar' },   // cupboards and silverers both, so the first thing anybody sees is the number going up
      { id: 'shutters', four: true, need: { light: 3000000, iron: 300, mins: 2 }, gives: 'dark', after: 'cupboard' },
      { id: 'hood', four: true, need: { light: 4000000, glass: 300, night: 80, mins: 2 }, gives: 'dark', after: 'shutters' },
      { id: 'round', four: true, need: { light: 8000000, night: 150, mins: 3, keeper: 1 }, gives: 'dark', after: 'hood' },
    ],
    // callers, once two parts of the square are lit: one at a time, wanting `mins` minutes of the best the works has made.
    // They pay in turn: a level, a sight (something to see in the valley, SIGHTS of them), brass (brassMins of what the brass
    // posts send), a basket for the cauldron, ironstone
    CALL: { first: 60, every: 300, mins: 1.5, least: 300, pays: ['sight', 'level', 'sight', 'brass', 'sight', 'basket', 'sight', 'iron'], brass: 30, brassMins: 6, iron: 2, iron2: 3 },
    SIGHTS: 8,
    // the night market: `mins` minutes of the best the works had made when the market opened, and never less than `light`
    MARKET: { charm: { light: 1500, mins: 2.5 }, bun: { light: 60, mins: 0.1 }, guess: { light: 100, mins: 0.2 } },
    PIPES: 5, OUTLETS: ['0,1', '9,4'],       // a gas pipe comes out of the wall beside each of these squares: the first bay's, and the last bay's own
    LOW: 30,                                 // seconds a post burns low, with the shelf empty, before it goes dark
    BLOW: { coal: 100, x: 2, secs: 600, every: 3600 },
    BAG: { max: 5, burn: 25, out: 3 },       // set-down candles: carried, seconds each burns, how many out at once
    EMA: 20,                                 // seconds over which "light a minute" is averaged
  };
})(typeof window !== 'undefined' ? window : globalThis);
