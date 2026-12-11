// The lantern works' evening round: every number (design: docs/wiki/54-works-evening.md, section 3). One source for
// the game (js/content/works-eve*.js read WORKS_EVE_TUNING) and for the joint timing model (tools/works-eve-model.js),
// so the model times the numbers the game plays. Times in seconds; heat in "heat a second" (heat/s): a candle or a
// lump of wax gives a fixed amount of heat when burned, and the furnace makes at most HEAT.CAP heat a second.
// When the model and the doc disagree, the model is the authority: change a number here, rerun
// `node tools/works-eve-model.js`, and update the doc in the same change. Numbers changed by the model are marked TUNED.
(function (root) {
  root.WORKS_EVE_TUNING = {
    HATCH_CANDLES: 150,             // melting the wax seal on the hatch (from stage 1's candle shelf; REVISION-1 item 4)
    // the works' old stock in the undercroft, carried up once with "take the old stock" (REVISION-1 items 1 and 10).
    // Finite: about two customers' night orders of old lanterns, and enough jars to settle white before the furnace.
    STOCK: { broken: 120, frames: 7, panes: 21, jars: 12, iron: 12 },
    // an old lantern refitted at the lantern table: 1 frame + 3 salvage panes (old storm glass, as good as clear) + candles
    OLD: { panes: 3, candles: 10 },
    // goods: carried and yard caps (3.1). Sleepers 12 each (REVISION-1 item 6): at least the largest single use (6).
    SACK: 40, DIG: { sand: 6, silver: 3 }, SPAR_SWING: 4, SPAR_CARRY: 20,
    YARD: { sand: 600, silver: 400, broken: 120, plain: 300, clear: 300, flint: 300, spar: 40, white: 12, blue: 12, gold: 12, iron: 20, lanterns: 12 },
    CARRY_LANTERNS: 6,
    // heat (3.2). One cap: the grate burns at most CAP heat a second's worth of fuel, and only what the machines want
    // beyond the sun. The dampers change how much heat each candle or wax gives (REVISION-1 item 2), so with the grate
    // at its cap, shutting the gallery costs a quarter of the heat and opening the back flue adds a quarter.
    HEAT: {
      // TUNED (joint model): CAP 6 heat/s of fuel. Par's furnace is short of heat at the cap about 60% of its lit time
      // (REVISION-1 item 2 wants heat to bind for a real stretch), so the dampers and the warm vault cost glass, and par
      // ends about +306 min after hall-lit. At 8 the cap bound only about 20% of the time; at 7 par ended under 300.
      CAP: 6,
      GAL_SHUT: 0.75,               // the gallery damper shut: x this heat per candle and per wax
      BACK_OPEN: 1.25,              // the back flue open (after Pudding): x this heat per candle and per wax
      // TUNED (joint model): a candle 60, raw wax 2. A candle is 4 wax + 40 ff at the bench, so a candle carries 15 heat
      // per wax and raw wax 2: candles are the furnace's fuel and wax the fallback. At raw wax 6 the burn setting made
      // no difference in any row (wax alone always kept up); at 2, 'wax only' runs short of fuel part of the time, so
      // it trades glass for the fireflies the bench would take.
      CANDLE: 60, WAX: 2,
      SUN: 3,                       // by day, per glazed room, on top of the cap
      DRAW: { plain: 3, clear: 4, flint: 6 },   // heat/s a pot draws while melting, by its kind
      BROKEN_DRAW: 2,               // a plain pot draws this instead while its input is broken glass (broken is an input, never a kind)
      LEHR: 0.5, WARM: 4,           // per busy cooling-oven slot; the warm vault while it has unsettled jars
    },
    // burn settings: 'candles' = candles, then wax (the default: a candle carries 15 heat per wax of its making, raw wax 2);
    // 'wax' = wax, then candles; 'waxOnly' = never a candle
    BURN: ['candles', 'wax', 'waxOnly'],
    // pots and the cooling oven (3.3). Two pots at the start; two more can be bought.
    POTS: { start: 2, max: 4, buy: { plain: 20, ff: 40000 } },
    MELT: 20, BATCH: 5, WARMUP: 60,
    // inputs per glass, tried in order: a plain pot melts broken glass first, then dune sand. It never takes silver sand
    // (the joint model found plain pots quietly eating the silver that clear and flint were waiting for).
    INPUT: { plain: [{ broken: 1 }, { sand: 2 }], clear: [{ silver: 2 }], flint: [{ silver: 2, spar: 1 }] },
    LEHR: { slots: 2, max: 10, cool: 240, glass: 10, ff: 10000, grow: 1.5 },   // slot n+1 costs 10 plain + ff x grow^(slots-2)
    // vaults and settling (3.4). One pool of movable shelves, placed by the player; at most `perVault` in a vault.
    SETTLE: 2400,                   // a full vault (SHELVES.perVault jars) settles in this many seconds
    SETTLE_FLOOR: 0.15,             // REVISION-1 item 8: with n jars in a vault, settling takes SETTLE x (0.15 + 0.85 n / 10):
                                    // 10 jars 40 min, 5 jars 23 min, 1 jar 9.4 min (fireflies settle sooner with fewer neighbours)
    SHELVES: { start: 12, cold0: 6, max: 20, perVault: 10, buy: { plain: 20, ff: 50000 } },
    VAULTS: { cold: 'white', damp: 'blue', warm: 'gold' },
    JAR: { plain: 1, ff: 1000 },    // an old jar from the stock costs only the fireflies
    CLEAR_S: 60,                    // smoke thinning / the drain emptying after a damper is turned to the passable side
    // lanterns and orders (3.5)
    LANTERN: { glass: 3, loose: 200, make: 20 },
    SITES: { dree: 8, hester: 10, wen: 4, mayor: 6 },   // lanterns a lamp-house can hold
    ORDERS: {
      dree1: { site: 'dree', n: 3, glass: 'plain', day: 'blue' },
      hester1: { site: 'hester', n: 4, glass: 'clear', day: 'white' },
      wen1: { site: 'wen', n: 2, glass: 'clear', day: 'white' },
      dree2: { site: 'dree', n: 5, glass: 'plain', day: 'blue' },
      hester2: { site: 'hester', n: 6, glass: 'clear', day: 'white' },
      wen2: { site: 'wen', n: 2, glass: 'clear', day: 'white' },
      mayor: { site: 'mayor', n: 6, glass: 'plain', day: 'gold' },
    },
    // the dawn refit (REVISION-1 item 7, changed by the lead designer): each loose lantern that came back at dawn,
    // refitted with its customer's sleeper kind and hung again at that customer's lamp-house, earns the customer's
    // first daylight payment in works-only goods, never fireflies (the works must not feed the RPG economy): Dree rows
    // silver sand over from the cut, Hester leaves ironstone at the yard gate (yard iron, works-only), Old Wen sends
    // down the candles she no longer needs (onto stage 1's candle shelf). Each is clamped to its yard or shelf cap.
    // Refitting every lantern that came back is the mastery stamp `m_refit`.
    REFIT: { dree: { kind: 'blue', pay: { silver: 20 } }, hester: { kind: 'white', pay: { iron: 1 } }, wen: { kind: 'white', pay: { spar: 2 } } },   // Wen pays spar, not candles: Pell keeps the candle shelf full, so candles paid nothing (end-to-end run 2026-12-08)
    IDA_SLEEPER: 'white',
    GREAT: { flint: 8, spar: 4, grind: 1200 },   // the great glass: a flint blank Wen grinds (a countdown, runs while away)
    EVENING: { clear: 10, iron: 4, each: 6 },     // parts go onto the plinth as the player gets them
    GLAZE: [{ plain: 20, ff: 20000 }, { plain: 40, ff: 50000 }, { plain: 60, ff: 120000 }, { plain: 100, ff: 300000 }],
    // sand routes (REVISION-1 item 3): hand digging (dune or silver, a sack of 40), the cart (dune only, a load per trip,
    // candles per trip, while Pell drives it), the dredge (both, only while the water is up: the sluice shut)
    CART: { plain: 10, ff: 10000, load: 60, trip: 240, candles: 5 },
    // TUNED (joint model, REVISION-1 item 3): dune sand 12 a minute. At 6 the dredge was best on no single measure in the
    // live route comparison (the cart beat it to 220 plain by 3 minutes); at 12 it is the fastest route to bulk plain,
    // while the cart still saves the most walking and hand digging needs nothing built.
    DREDGE: { plain: 20, iron: 4, silver: 4 / 60, sand: 12 / 60, x2: 2 },   // dree2 doubles both
    SLUICE_IRON: 4,
    GRATE_IRON: 8,                  // stage 1's grate: by day, the old iron in the yard can pay for it (item 10)
    HESTER_IRON: 240,               // s per lump after hester2 (works-only: it stays in the yard)
    MASTERY: { glass: 500, noCandles: 3600, tenStay: 10, level: 9 },
    // the round book, copied from docs/wiki/54-works-evening/goals.js (the model throws if they differ)
    BOOK: [
      {id: "furnace",kind: "order",gate: "any",needs: [],text: "Feed the furnace until it lights."},
      {id: "hatch",kind: "discovery",gate: "any",needs: [],text: "Melt the wax seal on the hatch in the great hall floor (150 candles), and go down."},
      {id: "sand",kind: "discovery",gate: "any",needs: [],text: "Find the old sand cut, past the west beach of Stillwater."},
      {id: "silver",kind: "discovery",gate: "any",needs: ["sand"],text: "Wade into the shallows at the cut for silver sand."},
      {id: "dredgefound",kind: "discovery",gate: "any",needs: ["sand"],text: "Find what is sunk at the end of the cut."},
      {id: "daybook",kind: "discovery",gate: "any",needs: ["hatch"],text: "Read the clerk's day book."},
      {id: "nightstore",kind: "discovery",gate: "any",needs: ["hatch"],text: "Find the door marked NIGHT STORE."},
      {id: "coldvault",kind: "discovery",gate: "any",needs: ["hatch"],text: "Walk the flue gallery to the cold vault."},
      {id: "sluice",kind: "discovery",gate: "any",needs: ["coldvault"],text: "Hang a new sluice gate in the drain (4 ironstone or old iron)."},
      {id: "firstmelt",kind: "discovery",gate: "any",needs: ["furnace",["hatch","sand"]],text: "Melt the first glass."},
      {id: "clear",kind: "discovery",gate: "any",needs: ["silver","firstmelt"],text: "Melt clear glass from silver sand."},
      {id: "cart",kind: "order",gate: "any",needs: ["sand","firstmelt"],text: "Fit out Pell's sand cart (10 plain glass, 10,000 fireflies)."},
      {id: "firstsleeper",kind: "discovery",gate: "any",needs: ["coldvault"],text: "Settle a jar of fireflies in the cold vault until it holds its light."},
      {id: "firstblue",kind: "discovery",gate: "any",needs: ["sluice"],text: "Settle a jar in the damp vault."},
      {id: "firstgold",kind: "discovery",gate: "any",needs: ["pudding"],text: "Settle a jar in the warm vault."},
      {id: "spar",kind: "discovery",gate: "any",needs: [],story: "moleDead|dawn",text: "Dig spar from the white face in the Mole King's hall, at the bottom of the old mine."},
      {id: "dree1",kind: "order",gate: "any",needs: [["firstmelt","hatch"]],dayNeeds: ["firstblue"],text: "Dree, at the lake jetty: 3 float lamps of plain glass (or better)."},
      {id: "dredge",kind: "order",gate: "any",needs: ["dree1","dredgefound","sluice"],text: "Raise and mend the dredge at the sand cut (20 plain glass, 4 ironstone or old iron)."},
      {id: "hester1",kind: "order",gate: "any",needs: [["clear","hatch"]],dayNeeds: ["firstsleeper"],text: "Hester, on the path up the top: 4 storm lamps of clear glass."},
      {id: "pudding",kind: "discovery",gate: "any",needs: ["hester1","hatch"],text: "Let Pudding into the back flue."},
      {id: "wen1",kind: "order",gate: "any",needs: [["clear","hatch"]],dayNeeds: ["firstsleeper"],text: "Old Wen, at the observatory: 2 reading lamps of clear glass."},
      {id: "flint",kind: "discovery",gate: "any",needs: ["wen1","spar"],text: "Melt flint glass."},
      {id: "glaze1",kind: "order",gate: "any",needs: ["firstmelt"],text: "Glaze the front room's window (20 plain glass, 20,000 fireflies)."},
      {id: "glaze2",kind: "order",gate: "any",needs: ["glaze1"],text: "Glaze the drying room's window (40 plain glass, 50,000 fireflies)."},
      {id: "glaze3",kind: "order",gate: "any",needs: ["glaze2"],text: "Glaze the long shed's window (60 plain glass, 120,000 fireflies)."},
      {id: "glaze4",kind: "order",gate: "any",needs: ["glaze3"],text: "Glaze the great hall's window (100 plain glass, 300,000 fireflies)."},
      {id: "dawn",kind: "discovery",gate: "day",needs: [],text: "The loose fireflies went home."},
      {id: "dree2",kind: "order",gate: "day",needs: ["dree1","firstblue","dawn"],text: "Dree's float lamps for dusk: 5, each with blue sleepers."},
      {id: "hester2",kind: "order",gate: "day",needs: ["hester1","firstsleeper","dawn"],text: "Hester's pen for dusk: 6 storm lamps, each with white sleepers."},
      {id: "wen2",kind: "order",gate: "day",needs: ["wen1","firstsleeper","dawn"],text: "Old Wen's reading lamps for dusk: 2, each with white sleepers."},
      {id: "ida",kind: "order",gate: "day",needs: ["firstsleeper","dawn"],text: "Give Ida a jar of white sleepers to keep."},
      {id: "mayor",kind: "order",gate: "day",needs: ["firstgold","dawn"],text: "The mayor: 6 lamps for the town hall steps, plain glass, each with gold sleepers."},
      {id: "greatglass",kind: "order",gate: "day",needs: ["wen1","flint"],text: "Old Wen's great glass: pour a blank of flint (8 flint glass) and take it to her with 4 spar."},
      {id: "evening",kind: "order",gate: "day",needs: ["greatglass","dree2","hester2","wen2","mayor"],final: true,text: "The evening lamp, on the peak rim by the Nightjar's rock: the great glass, 10 clear glass, 4 ironstone or old iron, and 6 each of white, blue and gold sleepers. Parts can go on as you get them."},
      {id: "m_glass",kind: "mastery",gate: "any",needs: ["firstmelt"],text: "Make 500 glass."},
      {id: "m_nocandles",kind: "mastery",gate: "any",needs: ["firstmelt"],text: "Keep a pot melting for an hour without burning a single candle."},
      {id: "m_tenstay",kind: "mastery",gate: "day",needs: ["firstsleeper"],text: "Hang 10 lanterns filled with settled fireflies."},
      {id: "m_level9",kind: "mastery",gate: "any",needs: ["glaze4"],text: "Get a station in the works to level 9."},
      {id: "m_fullvaults",kind: "mastery",gate: "any",needs: ["sluice","pudding"],text: "Fill every shelf in the undercroft at once, with shelves in all three vaults."},
      {id: "m_refit",kind: "mastery",gate: "day",needs: ["dawn"],text: "Send out again every lantern that came back empty at dawn."},
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
