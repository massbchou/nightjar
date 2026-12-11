// The lantern works' numbers (docs/wiki/53-works.md). One source for the game (js/content/works.js reads
// G.WORKS) and for the timing model (tools/works-model.js requires this file), so the model always times
// the numbers the game plays. Times in seconds, rates per second at level 1; a station at level L does L x.
(function (root) {
  root.WORKS_TUNING = {
    ENTRY_FF: 1500,                 // light the front room's lamp (the first thing you do)
    // rooms in order (each room's shelves must hold the next room's candles: tools/works-model.js checks): slots you can build in, what lighting it costs, and the shelves' room for goods once lit
    ROOMS: [
      { id: 'front', candles: 0, slots: 4, store: { caps: 60, wax: 300, candles: 40 } },
      { id: 'drying', candles: 25, slots: 6, store: { caps: 120, wax: 300, candles: 100 } },
      { id: 'shed', candles: 80, slots: 8, store: { caps: 240, wax: 600, candles: 250 } },
      { id: 'hall', candles: 200, slots: 0, store: { caps: 480, wax: 1500, candles: 400 } },
    ],
    STATIONS: {
      bed: { build: 400, buildGrow: 1.3, level: 800, levelGrow: 2, caps: 1 / 30 },                   // grows glowcaps
      hive: { build: 800, buildGrow: 1.3, level: 1600, levelGrow: 2, eats: 1 / 60, wax: 1 / 20 },   // eats caps, makes wax
      bench: { build: 6000, buildGrow: 2.2, level: 3000, levelGrow: 2, every: 20, wax: 4, ff: 40 }, // wax + fireflies -> a candle
    },
    HUNGRY: 0.2,                    // a hive with nothing to eat still makes this share of its wax (they forage)
    BENCH_QUEUE: 25,
    // The chalk squares, row by row (west to east). Neighbours are the squares either side in the same row.
    // A bed grows ADJ_BED more for each hive next to it (glowcaps grow better in firefly light), so where
    // things stand matters (adversarial review 2026-12-07: placement was cosmetic).
    SLOT_ROWS: [['f1', 'f2'], ['f3', 'f4'], ['d1', 'd2', 'd3'], ['d4', 'd5', 'd6'], ['s1', 's2', 's3', 's4'], ['s5', 's6', 's7', 's8']],
    ADJ_BED: 0.5,
    REFUND: 0.5,
    // how far a station can be improved: LEVEL_BASE + LEVEL_PER_ROOM x rooms lit (the cap stays after the furnace until
    // tier 2 gives levels a use, so a stash isn't burned on levels that do nothing).
    // Without it a 3M stash bought tier 1 in 25 minutes of play (review 2026-12-07); light is this pillar's progress.
    LEVEL_BASE: 1, LEVEL_PER_ROOM: 1,                    // taking a station down gives back this share of what building it cost
    // satchel goods the shelves take (the RPG side feeding the works, never the other way): 1 lump of lamp wax = 1 wax.
    // Not glowcaps: Mags sells them for 15 fireflies without limit, which would make beds pointless (advisor, 2026-12-07).
    // The society's lamps drip about 8 lumps a minute on a late save, about 2.7 level-1 hives' worth.
    FROM_SATCHEL: { lampwax: { to: 'wax', each: 1 } },                // candles a bench takes on at once when you load it by hand (Pell keeps hers going)
    // hives (bed) that are all built flash in time: each threshold reached multiplies that kind's output
    SYNC: { hive: [4, 8, 12], bed: [4, 8], mult: 1.25 },
    HELPERS: {
      pell: { candles: 25 },        // runs every bench for you (no loading)
      ida: { candles: 40, mult: 1.5 },     // hives make x1.5 wax; she may come once the Rook is gone (flag rookDead), or after dawn, when the night's creatures are gone and the Rook can no longer be fought
    },
    FURNACE: { ironstone: 8, candles: 300, wax: 2500, ff: 40000 }, // the end of tier 1; fed a bit at a time
  };
})(typeof window !== 'undefined' ? window : globalThis);
