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
    // section 5. Each kind of machine the evening round calls on makes everything worth this much more
    ROUND: { per: 0.3, first: 0.2, hook: 0.05, lamp: 0.02, far: 10 },   // first: a second machine of a kind, once one hook is filled in the far workshop; hook: more for every hook after that. lamp: for each lamp lit along the round's road, past the ring, and each beetle that walks it to the end; far: the most lamps on the crossing that count
    SAND_LEFT: 100,                          // moulds never touch the last of the sand, so an order that wants some can always be filled
    CHEST: { ff: 200, grow: 1.5, room: 400 },
    SHELF: 400,                              // room for each material before chests (candles have no limit: Ida sells what's over)
    // what a machine likes. One rule each; a pipe doubles anything beside it
    LIKE: { run: 0.4, bedHive: 0.4, hiveHive: 0.2, benchPillar: 0.5, carpet: 0.6, gourd: 0.5, queen: 1.5, pipe: 1, pair: 0.5, colour: 0.6, warm: 1, potPot: 0.5, cool: 1 },
    // levels: output = level x 2^(marks passed). The first mark is also where a bed or bench becomes something else
    MARKS: [5, 10, 15, 20, 30, 45, 60],
    // WAX: beds, hives and benches get dearer faster, up to level `to`. A save on 2026-12-27 had 225,000 fireflies beside levels at 500, and no
    // reason to build a seventh machine: past level 5 or so the next machine is now the cheaper way up (docs/wiki/56-works-wax.md, "The pace")
    // rich: from level 8 the fireflies double again each level, five times over. It's what a jar left on overnight is for; a player who is there the whole time runs short of candles first
    LEVEL: { WAX: { grow: 1.65, lightGrow: 2.25, to: 12, rich: 8, times: 5 }, ff: 1, grow: 1.4, lightFrom: 3, light: 12, lightGrow: 1.85, brassFrom: 5, brass: 6, brassGrow: 1.75 },
    REBUILD: 0.5,                            // changing what a machine became costs this share of its last level
    REFUND: 0.5,
    PRICE: 1, EASY: 500, EASE: 0.25, EASY2: 4000, EASE2: 0.7, EASY3: 80000, EASE3: 0.7, EASY4: 1200000, EASE4: 0.77, EASY5: 15000000, EASE5: 0.67,   // 0.7: ten times the light earns twice the fireflies. EASE4 is steeper because section 4 can be finished before anybody goes into the twilight (owner, 2026-12-28: "tone it down a tad but not a lot"), and EASE5 gives most of it back afterwards. A night of it stays under a night of the jar at the same point (works-round-tests.js)
    ALWAYS_SHORT: 0.5,   // and this share while the open order wants a steadier light than the works has ever kept up
    ALWAYS: 0.25,   // from section 2 on Ida always sells at least this share of what's made and not burned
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
    // orders: fixed when written, one at a time, free to send away. need: what they want; gives: what they pay with.
    // rate: how much light a minute the works has to have kept up at its best (h.best). Candles alone can always be waited for; a rate has to be
    // built. Every number is the same for everybody and none goes by h.best. Somebody who never moves a machine can get stuck at one of the big
    // jobs, and that's meant (owner, 2026-12-28; docs/wiki/75-works-goals.md)
    ORDERS: [
      { id: 'pell', need: { light: 80 }, gives: 'pell' },
      { id: 'gourdon', need: { rate: 40, light: 120 }, gives: 'gourd' },
      { id: 'mayor', need: { rate: 80, light: 250 }, gives: 'bay' },
      // the square, in three parts
      { id: 'square1', need: { rate: 160, light: 400 }, gives: 'square', after: 'mayor' },
      { id: 'ida', need: { rate: 300, light: 300, sand: 100 }, gives: 'queen', after: 'square1' },
      { id: 'square2', need: { rate: 600, light: 2000, sand: 100 }, gives: 'square', after: 'ida' },
      { id: 'square3', need: { rate: 1000, light: 4000, brass: 100 }, gives: 'market', after: 'square2' },
      { id: 'ida2', need: { rate: 1600, light: 8000, brass: 300 }, gives: 'queen', after: 'square3' },   // a second queen: the third rebuild. Two that can see each other both sulk (H.queenSees)
      // section 2, once the Stag is down or it's morning (`h.two`, set by the game)
      { id: 'pot', two: true, need: { rate: 2000, light: 4000, coal: 30, brass: 100 }, gives: 'pot', after: 'square3', post: 'c1' },
      { id: 'glazier', two: true, need: { light: 3000, glass: 40 }, gives: 'glazier', after: 'pot' },
      { id: 'bottle', two: true, need: { glass: 150 }, gives: 'bottle', after: 'glazier' },
      { id: 'beacon1', two: true, need: { rate: 8000, light: 20000, sand: 300 }, gives: 'beacon', after: 'bottle' },
      { id: 'beacon2', two: true, need: { rate: 20000, light: 60000, glass: 350 }, gives: 'beacon', after: 'beacon1' },
      { id: 'beacon3', two: true, need: { rate: 40000, light: 150000, coal: 300, sea: 1 }, gives: 'beacon', after: 'beacon2' },   // sea: one of the big pieces of coloured glass off the islet (h.sea), which you keep
      // section 3 (`h.three`). heart: what the Bloom leaves; you keep nothing of it. evening waits for the spyglass (h.saw)
      { id: 'pipes', three: true, need: { light: 60000, brass: 200 }, gives: 'pipes', after: 'beacon3', gas: 1 },
      { id: 'forge', three: true, need: { ore: 60, coal: 200 }, gives: 'forge', after: 'pipes', post: 'e1' },
      { id: 'fitter', three: true, need: { light: 100000, iron: 20 }, gives: 'fitter', after: 'forge' },
      { id: 'winch', three: true, need: { rate: 300000, light: 600000, iron: 80 }, gives: 'winch', after: 'fitter', flag: 'mineOpen' },
      { id: 'spring', three: true, need: { rate: 800000, light: 2000000, heart: 1 }, gives: 'winch', after: 'winch' },
      { id: 'evening', three: true, need: { rate: 1500000, light: 4500000, glass: 200, iron: 200 }, gives: 'evening', after: 'spring', flag: 'sawPeak' },
      // section 4 (`h.four`). jar: the empty jar from the night store's counter (h.flags.jar). keeper: the night Wen took out, stamped as brought back (h.keeper)
      { id: 'wen', four: true, need: { light: 4000000 }, gives: 'nightkey', after: 'evening' },
      { id: 'cupboard', four: true, need: { light: 5000000, iron: 300, glass: 200 }, gives: 'cup', after: 'wen', flag: 'jar' },   // cupboards and silverers both, so the first thing anybody sees is the number going up
      { id: 'shutters', four: true, need: { rate: 3500000, light: 10000000, iron: 300 }, gives: 'dark', after: 'cupboard' },
      { id: 'hood', four: true, need: { rate: 8000000, light: 20000000, glass: 300, night: 80 }, gives: 'dark', after: 'shutters' },
      { id: 'round', four: true, need: { rate: 20000000, light: 60000000, night: 150, keeper: 1 }, gives: 'dark', after: 'hood' },
      // section 5's wood half: h.flags.farshop, once the far workshop is lit (works-farshop.js)
      { id: 'thole', flag: 'farshop', need: { rate: 70000000, light: 200000000, night: 200 }, gives: 'string' },
      { id: 'corks', flag: 'farshop', need: { rate: 150000000, light: 400000000, glass: 350 }, gives: 'hook', after: 'thole' },
    ],
    // the end, once the last order is done: what Ida would sell goes into rows of lamps on the works roof instead, and every row brings `ff` more
    // fireflies a second for good. A placeholder until the next area has orders of its own (owner, 2026-12-28). At 150 million light a minute the first row takes half an hour, the tenth nineteen hours.
    // `ff` is set against what the twilight places pay (75-works-goals.md): ten rows, two or three days of everything the works makes, stay under the lich's candle wheel
    ROOF: { light: 4.5e9, grow: 1.5, ff: 50 },
    // callers, once two parts of the square are lit: one at a time.
    // How much goes by the last big job done: `mins` of the steady light it wanted, at least `least`, and never by what the works makes. They pay in turn: a level, a sight (something to see in the valley, SIGHTS of them), brass (brassMins of what the brass
    // posts send), a basket for the cauldron, ironstone
    CALL: { first: 60, every: 300, least: 300, mins: 1, pays: ['sight', 'level', 'sight', 'brass', 'sight', 'basket', 'sight', 'iron'], brass: 30, brassMins: 6, iron: 2, iron2: 3 },
    SIGHTS: 8,
    // the night market, in candles
    MARKET: { charm: { light: 3000 }, bun: { light: 100 }, guess: { light: 200 } },
    PIPES: 5, OUTLETS: ['0,1', '9,4'],       // a gas pipe comes out of the wall beside each of these squares: the first bay's, and the last bay's own
    LOW: 30,                                 // seconds a post burns low, with the shelf empty, before it goes dark
    BLOW: { coal: 100, x: 2, secs: 600, every: 3600 },
    BAG: { max: 5, burn: 25, out: 3 },       // set-down candles: carried, seconds each burns, how many out at once
    EMA: 20,                                 // seconds over which "light a minute" is averaged
  };
})(typeof window !== 'undefined' ? window : globalThis);
