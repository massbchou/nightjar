// Numbers for the Long Log, grafts, gear, bottles and the naga's rounds. Intent and reasons:
// docs/wiki/47-long-log.md (section 7 has the price table in nights). The rule (owner, 2026-12-24; docs/wiki/15 and 47):
// a region's main pieces cost clearly more than the last region's, about a night's income each: 12 to 20M here, 40 to 60M in
// the next, which therefore also has to add something that raises income. Small things you use up stay cheap. Shared ids: docs/wiki/30-registry.md.
(function (root) {
  const M = 1e6, K = 1e3;
  root.REALM_TUNING = {
    // what a win leaves (n: wins before it): [least, most] = scales(n), teeth(n); venom: the chance of any; unique: the chance
    // of the next one-off, sure on the win after `dry` without; number: the chance of a numbered scale once 7 are won
    NAGA: { pct: 0.15, hp: 0.25 /* a rematch has this much more hp on top: you come back with twice the sword */, first: { teeth: 4 }, scales: (n) => [Math.min(8, 3 + Math.floor(n / 2)), Math.min(14, 5 + n)], teeth: (n) => [Math.min(4, 1 + Math.floor(n / 3)), Math.min(8, 2 + Math.floor(n / 2))],
      venom: 0.35, venoms: (n) => [1, Math.min(3, 1 + Math.floor(n / 3))], unique: 0.25, dry: 4, number: 0.4, numberFrom: 7,
      gold: (n) => Math.min(0.15, 0.05 + 0.01 * (n - 1)), goldGrades: 2 },   // the gold scale: the chance on a rematch after n wins, with nothing sure about it, and how many grades past the limit. What a win adds to income: js/core/income.js nagaWin
    // the numbers of the naga's moves that grow with the rematches (docs/wiki/49-naga-again.md section 4): [rematch, value from
    // then on]; two or three change each time, and none after 20. Never damage: that is pct. Keys are paths into TWILIGHT_TUNING.NAGA
    GROW: {
      'charge.speed': [[2, 49], [4, 53], [7, 57], [10, 60], [11, 62], [13, 64], [16, 66], [19, 69]], 'charge.again': [[2, 0.7], [7, 0.71], [10, 0.72], [16, 0.74]],   // again: a faster second run keeps the time to step out of it
      'rub.hit': [[4, 0]],   // its scales stop hurting while it goes at you: by then there is enough else on the floor, and with this too the fifth went from 13 won of 14 to 2 of 8 (docs/wiki/13-playtest-history.md, 2026-12-28)
      'bolt.bounces': [[3, 3], [8, 4], [14, 5], [20, 6]], 'bolt.range': [[3, 230], [8, 270], [11, 300], [14, 330], [20, 370]],
      'storm.n': [[5, 4], [15, 5]], 'storm.chase': [[9, 4], [19, 5]],
      'breath.half': [[1, 1.0], [3, 1.08], [6, 1.17], [10, 1.265], [14, 1.37], [17, 1.47], [20, 1.57]], 'breath.reach': [[2, 38], [7, 41], [9, 43], [12, 45], [16, 48], [18, 50]],
      'spit.n': [[5, 5], [8, 6], [13, 7], [18, 8]], 'spit.last': [[5, 9], [8, 10], [13, 11], [18, 12]], 'spit.gap': [[5, 0.46], [8, 0.5], [13, 0.55], [18, 0.6]],   // more balls, further apart: at 0.42 twelve of them can't be dodged
      'spit.rx': [[4, 8], [10, 9], [15, 10], [20, 11]], 'spit.ry': [[4, 4], [15, 5]], 'spit.burn': [[1, 4.5], [5, 5.2], [9, 6], [12, 6.7], [17, 7.4], [20, 8]],
      'breath.twice': [[5, 1]], 'breath.turn': [[5, 0.5]], 'breath.from': [[5, 11]],   // there and back; the flames start out past its chin
      'fork.n': [[3, 4], [9, 5], [15, 6], [20, 7]], 'raise.n': [[1, 1], [6, 2], [9, 3], [14, 4], [18, 5]] },
    VENOM: { blows: 15, secs: 5, tick: 0.5, share: 0.2, least: 4 },   // share: of your attack, every tick
    COURT: {   // each paid once. Columns first: a fallen one lies on hedges
      columns: { fireflies: 15 * M }, hedges: { fireflies: 9 * M, items: { twcutting: 14, gloambeetle: 10 } }, water: { fireflies: 11 * M, items: { gloambeetle: 25 } } },
    // calling it back, by wins so far (1 the first time): 5M and 15% more each win (owner, 2026-12-24), without end; what you gather stops rising
    LURE: (n) => ({ fireflies: Math.round(5 * Math.pow(1.15, n - 1) * 10) / 10 * M, items: { gloambeetle: Math.min(20, 7 + n), twcutting: Math.min(8, 4 + Math.floor((n - 1) / 2)), twsilk: Math.min(5, 2 + Math.floor((n - 1) / 3)) } }),
    PRICE: {
      graft: { bud: [100 * K, 1], flower: [3 * M, 4], fork: [8 * M, 8] }, prune: [3 * M, 6], cuttings: { bud: 3, flower: 6, fork: 9, prune: 4 },   // bud, flower and fork were 1, 2, 3 until 2026-12-29 (owner: "more expensive on the cuttings. by about 3x"; changing your mind, prune, stays at 4)
     
      bottle: 40 * K, bottleReady: [250 * K, 2], cutting: 1.5 * M, cuttingUp: 1.5 /* each one bought makes the next this much dearer; a finished trip takes one step off */, bedding: 9 * M, tiles: 400 * K, tilesAll: 20, grade: 2.5 * M, gradeBeetles: 5, gradeScales: 2,
      raise: { twsword: [1 * M, { gloambeetle: 15 }], graftwand: [2.5 * M, { twcutting: 5 }], twline: [2.5 * M, { twsilk: 3, gloambeetle: 5 }], twhedgecoat: [2.5 * M, { twcutting: 5, gloambeetle: 5 }] },   // a grade of the pieces with nothing of the naga's in them: fireflies times the grade it has, and what it's made of
      race: [150 * K, 300 * K, 500 * K] },
    // the pieces made here: [fireflies, what else]. Tansy sews the first five, Brannoch makes the rest
    MAKE: {
      twhedgecoat: [12 * M, { twcutting: 10, twsilk: 3, gloambeetle: 20 }], twline: [13 * M, { twsilk: 6, gloambeetle: 20 }], nagalegs: [15 * M, { nagascale: 5, gloambeetle: 25 }], nagashield: [16 * M, { nagascale: 4, gloambeetle: 25 }], nagafang: [14 * M, { nagatooth: 2, nagavenom: 1, twsilk: 1 }],
      umbrella: [12 * M, { twsilk: 5 }], bell: [13 * M, { nagascale: 2 }], wand: [14 * M, { twcutting: 7, crystal: 6 }], mattock: [18 * M, { nagatooth: 3, ironstone: 6 }], sword: [20 * M, { nagatooth: 3 }],
      twslippers: [14 * M, { gloambeetle: 30 }], crate: [6 * M, { gloambeetle: 8 }] },
    LOTS: { twtin: 3, twboot: 15, twapplause: 0.3, twhat: 1.5, twpicture: 0.6, twnomap: 5, twbox: 18 }, lotSwap: 5,   // Tolliver's odd lots, in millions; he swaps those up to lotSwap for a cutting and a skein
    BREW: { small: 25, kin: 20, hotfoot: 15, ground: 2.5, pike: 10 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
