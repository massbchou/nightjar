// The twilight wood's numbers (docs/wiki/43-twilight-wood.md). One source for the game (js/content/twilight-*.js read
// TWILIGHT_TUNING) and for the model (tools/twilight-model.js requires this file). Damage is raw (before the player's
// def; W.afterDef applies it). Times in seconds. Speeds, ranges and distances are in scale-1 units, as everywhere in
// the engine: every twilight zone is scale 2, and the engine (spawned creatures, projectiles) or the content (W.S(n) for
// tells, reaches and knocks it computes) doubles them to fine cells.
(function (root) {
  root.TWILIGHT_TUNING = {
    // the realm's band (Tw): par kit atk 32 / def 16 / hp 240; weak 27 / 7 / 200 (the postgame savestate); ceiling 36 / 25 / 275
    // Fireflies here (owner 2026-12-19): by the time a player gets here they have been away overnight and farmed the
    // other streams (the owner: 4.2M in the jar, 317/s, ~13.7M a night, some of it eaten by the lantern works), so the
    // realm's firefly drops are about 6.5x what they were (the owner asked for half of a 15x pitch "or more" off) and
    // its prices are in the millions. Fireflies stay the realm's main money.
    // Gloaming beetles (docs/wiki/43-twilight-wood.md "Gloaming beetles"; js/content/twilight-beetles.js): the realm's
    // second currency, beside fireflies, never instead of them. Only playing the realm earns them (no idle or farm
    // route, owner 2026-12-19); most worthwhile things here cost both. spots: beetles out in each zone's grass;
    // refill: seconds of play before a caught spot has a beetle again (near a lit round lantern: refillLit);
    // fight: chance a bone creature has one in its ribs (the captain always has capt, the raven raven);
    // scurry: cells it notices you from (x scale); scurryEvery/scurryMoves: how fast and how many times it runs (a
    // little slower than you walk, so a catch is a short chase, not a step: review 2026-12-19); home: how far it strays (x scale)
    BEETLES: { spots: { twilight: 6, tw_path: 9, tw_back: 6, tw_grove: 4, tw_wood_a: 2, tw_wood_b: 2, tw_wood_c: 2, tw_wood_d: 2 }, homeWood: 2, refill: 600, refillLit: 150, fight: 0.2, capt: 2, raven: 6,
      scurry: 1.5, scurryEvery: 0.07, scurryMoves: 16, home: 4,
      // watchEvery: how often a zone checks for beetles due back while you're in it; walkEvery: a beetle coming in from a lantern
      watchEvery: 5, walkEvery: 0.35 },
    // what things cost in the realm: [fireflies, beetles]
    // owner 2026-12-19 (wood3): lantern 75 beetles, sword 125; consumables "a bunch more" in beetles, fireflies "a decent
    // amount"; a better consumable of his own (broth). Per beetle: potion 40 hp, honeycake 33, broth 44 (the biggest mouthful)
    PRICES: { roundLamp: [250000, 3], lantern: [3000000, 75], sword: [5000000, 125], broth: [150000, 5], bark: [300000, 6], tea: [250000, 5], loan: [500000, 10], stay: [1500000, 20] },
    // Oswin's bottles (js/content/realm-brews.js). bark: what a creature's blow is multiplied by, seconds. tea: the time a swing takes, seconds.
    // loan: the bone warrior's blow as a share of your attack, seconds between blows, seconds it stays. stay: health left, as a share
    SHELF: { bark: [0.75, 180], tea: [0.75, 90], loan: [0.6, 1, 60], stay: 0.5 },
    // every creature's blow in the realm is this much harder, because people are expected to use what's on that shelf (owner, 2026-12-28:
    // "with the expectation that they may be used, so some numbers may need tweaking ... just eyeball it with a percentage increase")
    BLOWS: 1.15,
    // what a boss's blow is multiplied by on top of that, first fight (RL.threat, js/content/realm/rails.js; the owner, 2026-12-28: "if you're straight
    // eating every or most moves and you still win its kinda badly designed", and "you shouldn't get knocked into next week"). It is the ordinary blows
    // that were too light, so nothing is RAISED past `cap` of a whole health (what is over it already stays as it is). nagaHp: a whole health in the first
    // naga fight. grow: added for each win in a rematch, until the rematch's own percentage is more than all of this: from there on that alone counts.
    // nagaRound: the naga's is this much LESS for each rematch: they were tuned one by one, and by the fifth nothing is left of it.
    // apart: a blow of this boss within so many seconds of a raised one isn't raised. Only the hydra needs it: several heads strike at once, and
    // one mistake took more than a whole health in three seconds.
    // Not named here (dragon, urghast): already hard enough. How each was measured: docs/wiki/13-playtest-history.md, 2026-12-28.
    BOSSES: { cap: 0.35, apart: { hydra: 0.8 }, grow: 0.03, nagaRound: 0.15, nagaHp: 215, naga: 1.9, lich: 1.5, knights: 2, minotaur: 2, hydra: 1.8, yeti: 2.2, queen: 1.7, giant: 2 },
    // Oswin's count lines (beetles traded, tw_house.counted)
    COUNT_LINES: [20, 60, 150],
    // the counting stone (docs/wiki/43 "The raven's stone"): guesses before the wood drops you at the roost; the nest
    COUNT: { guesses: 10, nest: { fireflies: 500000, beetles: 30, broth: 2 } },
    KITS: { weak: { atk: 27, def: 7, hp: 200 }, par: { atk: 32, def: 16, hp: 240 }, ceiling: { atk: 36, def: 25, hp: 275 } },
    BAND: { chip: 30, bite: 45, heavy: 75, punish: 110 },
    // the wood
    CODE_LEN: 4,
    PLACES: ['roost', 'grove', 'maze', 'log', 'lich', 'forest', 'swamp', 'snow', 'far'], HIDDEN: ['log', 'lich', 'forest', 'swamp', 'snow', 'far'],   // HIDDEN: on no map until you have been there, or been told (TWL.HEARD)
    // far: the crossing of the lantern works' last section (works-far.js); its way is shut until TWL.SHUT.far says otherwise. The four before it are after the naga (realm/rails.js): each keeps its turnings here whether its place is built or not
    // PLACES: in order; later sections APPEND (the k-th place gets the k-th shuffled code)
    // the punt (docs/wiki/44 "Reaching the places", owner 2026-12-22): a failed code has this chance to put you at one of
    // the reachable places. The raven's roost is never one of them.
    // realm/rails.js adds the later places (RL.place) to REACHABLE. PUNT_LATE: the chance once the naga is dead, while any of
    // them is still unfound; FIRST: these two come before the later ones until then, so their odds stay as they were.
    REACHABLE: ['grove', 'maze'], FIRST: ['grove', 'maze'], PUNT: 0.1, PUNT_LATE: 0.25,
    WOODS: ['tw_wood_a', 'tw_wood_b', 'tw_wood_c', 'tw_wood_d'],
    // bone warriors (the garden and the hall)
    // A pile scatters only when you step on it (nothing else touches it). (The marked cut is gone: the plain blow replaced it.)
    // hit/hitEvery: the plain blow when you stand next to it (owner 2026-12-19: "none of the melee guys actually wack you
    // normally when next to them"), the engine's own melee: unmarked, every hitEvery s, gated by the knockdown grace
    BONES: { hit: 40, hitEvery: 1.3, hp: 180, def: 6, speed: 1.4, sight: 5, chop: 75, chopEvery: [6, 8], chopTell: 0.7,
      chopDown: 0.8, rise: 6, riseHp: 0.5, ff: [4000, 5200], leash: 6,
      // a chop that misses sticks in the ground: stuck s, and every blow on it meanwhile does stuckMul x (the answer to
      // "frustrating to hit", owner 2026-12-18: dodge the chop, then punish it)
      stuck: 1.4, stuckMul: 2 },
    // shield bearer, scale 3 rework (docs/wiki/43 "Scale 3: the rest of the realm", design review): turns a quarter every
    // `turn` s; bash (you at its shield) and pivot (you beside or behind it) hit exactly their marked 3 cells; the rush runs
    // the clear line to you (rushMin..rushMax units off) and on to rushPast units beyond you: into something solid there it
    // staggers (stagger s, blows from any side x staggerMul). Distances in world units.
    SHIELD: { hit: 35, hitEvery: 1.5, hp: 225, def: 8, speed: 1.8, turn: 0.6, bash: 45, bashTell: 0.5, bashKnock: 3, bashEvery: 3,
      pivot: 25, pivotTell: 0.5, pivotKnock: 2, pivotEvery: 1.4,
      rush: 75, rushTell: 0.7, rushSpeed: 12, rushKnock: 4, rushDown: 0.6, rushEvery: 4, rushMin: 1, rushMax: 9, rushPast: 3,
      stagger: 1.2, staggerMul: 1.25, ff: [4500, 6000] },
    // arrow speed 6 (12 fine cells/s): a turn-back has about the Nightjar embers' 0.25 s; a hit knocks you down (arrowDown)
    // archer, scale 3: on the west gallery, shoots east along your row band (a unit tall); arrows speed/range in world units;
    // if your band has been shadowed from it (a table or pillar between) for lobAfter s it lobs over (a 3x3 shadow)
    ARCHER: { hp: 140, def: 0, every: 3.2, tell: 0.6, arrow: 65, arrowDown: 0.6, speed: 22, range: 45, back: 120,
      lobAfter: 3, lob: 45, lobTell: 1.0, ff: [6000, 7000],
      // no archer looses within volleyGap s of another volley (two galleries and the floor: no knockdown chains)
      volleyGap: 1.2,
      // the floor archer: backs off inside floorNear units, shoots down your row or column from up to floorRange units,
      // a volley every floorEvery s after a floorTell draw, floorArrow each and no knockdown
      floorHp: 100, floorDef: 4, floorNear: 4, floorSpeed: 3, floorRange: 14, floorEvery: 3, floorTell: 0.7, floorArrow: 50 },
    // reach: the sweep's radius and the distance it counts as 'near' (one number, so no band is out of both sweep and lunge)
    // lunge: out of its reach for lungeWait s, it charges lungeLen along a lane at you (its answer to standing off)
    // The captain's patterns (owner 2026-12-19: "change up his cadence, give him some attack patterns and combos"). Near
    // you (reach): a move every gap[0..1] s, picked from reap (front half, then the back half: stepping round behind
    // it after the first swing is caught by the second) and spin (the whole ring round it); below half hp also
    // spin-then-stamp (the ring, then the band beyond it: out after the spin, in again for the stamp). Out of reach
    // for lungeWait s: the lunge, and where it lands a cleave (the half toward you); below half hp a second lunge
    // first if you are still far. Every stage has its own mark; a stage after one that knocked you down is skipped.
    // open/openMul: after each whole pattern it leans on its blade for `open` s: no blow, and yours do openMul x (fight
    // bot 2026-12-19: with its moves back to back there was no time to hit it, 84 of 900 hp in 53 s)
    CAPTAIN: { hit: 55, hitEvery: 1.4, hp: 800, def: 6, speed: 1, reach: 2, turn: 1.2, gap: [1.1, 1.7], open: 1.4, openMul: 2,
      sweep: 110, sweepTell: 0.7, sweepKnock: 3, back: 90, backTell: 0.55, spin: 85, spinTell: 1.0, spinKnock: 3,
      stamp: 75, stampTell: 0.8, stampDown: 1, cleave: 90, cleaveTell: 0.5,
      lungeWait: 1.0, lungeTell: 0.8, lunge2Tell: 0.5, lunge: 75, lungeDown: 0.8, lungeLen: 6, lungeSpeed: 12, lungeEvery: 3,
      ff: [20000, 23000] },
    // the hall's three waves; wave 3: the captain, both galleries' archers and a floor archer, and a second floor archer
    // when the captain is down to half (owner 2026-12-19)
    WAVES: [{ bones: 3 }, { bones: 1, shield: 2 }, { archer: 1, archerN: 1, floor: 1, captain: 1, reinforce: 1 }],
    WAVE_TELL: 1,                // the floor heaves this long before a wave stands up
    // the raven
    // dives aim through you and on past (past cells beyond you); a hit steals steal x the jar (min..max). It lands at the
    // lane's end: shakes itself (shake s), or crashes (crash s) when a lit tree is within crashNear of where it lands.
    // Phase 2 (half hp): rising, it flies through the lit tree with least light left (eats it, heals eatHeal), and every
    // second turn on a perch it shakes down feathers (lobbed at and round you) instead of diving.
    RAVEN: { hp: 1500, def: 8, perch: 2.5, perch2: 2, tell: 0.8, fly: 14, past: 4, dive: 75, diveKnock: 2,
      steal: 0.03, stealMin: 100, stealMax: 600, shake: 1.6, crash: 5, crashNear: 3,
      // on the ground: spells and thrown things from further than `near` skitter off its wings; leaving the ground it
      // beats its wings first (flapTell, a shadow tell round it), then heavy flap + knock to anyone within `near` too, so
      // sparking it from close is as risky as hitting it (the fight bot: from just outside the beat it took nothing)
      near: 1, flap: 75, flapTell: 0.8, flapKnock: 3,
      peck: 45, peckTell: 0.4, peckEvery: 1.8, peckSteal: 0.01, turn: 1.4, eatHeal: 60,
      feathers: 5, featherSpread: 2, featherT: 1.0, feather: 45, featherDark: { n: 2, s: 4 }, ff: 100000 },
    TREE: { ff: 6500, lit: 30, radius: 2.5 },
    // the tortoise's plates (docs/wiki/44): the gifts' numbers, then each challenge's
    PLATES: {
      // The plates that can be found now (owner, 2026-12-23: "too many ... available now", the areas still to come are
      // "more than enough" to hold the rest). Gold, green, white and red are built, with their gifts, and held back: their
      // challenges are left out of the world until their id is added here. One already picked up still works.
      now: ['grey', 'blue', 'black', 'purple'], shellAt: 8,
      gifts: { laces: 0.18, thorns: 15, apple: 150, regrow: 300, still: 1.2, fetch: 6, beetles: 10 },
      coat: { ff: 14000000, beetles: 40, scales: 8 },
      grey: { settle: 1, wait: 15, every: 1.5, fall: 1.1, hit: 12 },
      hare: { sight: 15, speed: 1.3, rest: 0.3, logStay: 14 },
      fledge: { rounds: [[4, 0.75], [6, 0.55], [8, 0.42]], cost: 10000 },
      // the knot garden (docs/wiki/45): shares of your own speed on each axis; pick = seconds a light costs you; waves = seconds of
      // [own corner, hunting, own corner, ...], the last one for good; stray = how often a hunter (not the first) turns off at random
      knot: { chase: 0.96, last: 1.0, lastAt: 0.35, scared: 0.5, tunnel: 0.5, scareT: 5, pick: 0.025, hit: 62, back: 12, tries: 3, out: [0, 2, 5, 9], waves: [4, 18, 4, 18, 3], stray: 0.12, rest: 3, pays: 4, bugAt: 0.4, bugT: 14 },
    },
    // the hedge maze (docs/wiki/45). forget: cells walked before ground you've left goes dark; keep: a lit lantern's
    // ground stays (world units); closets: [fireflies, items] behind young growth
    MAZE: { forget: 60, keep: 5, boxBeetles: [3, 4, 5, 6, 8],
      closets: [[400000, [{ id: 'gloambeetle', q: 10 }]], [0, [{ id: 'twbroth', q: 3 }]], [250000, [{ id: 'twbark', q: 2 }, { id: 'gloambeetle', q: 6 }]]] },
    // hedge spiders in the maze; box: what a garden box holds [fireflies, beetles]
    SPIDER: { box: [180000, 8] },
    // what lives in the maze (docs/wiki/45). Distances in fine cells on screen; pace, run: shares of your own speed.
    // spell: what spells keep on nests, hounds and the brood mother; lampSafe: world units round a lit lantern with no leaps
    // Common creatures toned down 2026-12-24 (owner: "by about 25-30% given the volume of mooks"): hp x 0.72, and bites and
    // leaps so that what gets past the owner's def 17 is x 0.72 (leap 53 -> 38); then that damage x 1.15 the same day (owner: "maybe 15% more damage from current"; 38 -> 44). The brood mother and hers (brood.ling) are not.
    // Health back up by about 40% (2026-12-30; owner: "you can pretty easily get bone sword prior to naga fight ... totally hose enemies", then "buffs to base"):
    // spiders, hounds and nests here, bone warriors and shield bearers above, and the naga by 20%. Whatever is worked out from these goes up too: the far hedges, the naga's rematches.
    // lose: it gives up when it would have to walk this many steps to you, out of your sight for this many seconds
    HEDGE: { spell: 0.4, lampSafe: 5, lose: { steps: 80, after: 1.5 },
      spider: { hp: 200, def: 5, bite: 34, biteEvery: 1.5, jump: 61, slow: 2, crouch: 0.55, over: 1.6, open: 1.5, every: 2.4, leap: 24, notice: 16, pace: 0.8, run: 0.7, back: 10, ff: [12000, 15000] },
      nest: { hp: 160, every: 5, max: 5, wake: 36, ff: [30000, 36000] }, ling: { hp: 42, bite: 30, every: 1.3, apart: 0.8, run: 0.75 },
      hound: { hp: 160, def: 8, bite: 37, biteEvery: 1.4, lunge: 65, down: 0.8, tell: 0.6, dash: 75, len: 34, reach: 26, skid: 1.5, open: 1.5, every: 2.6, run: 0.9, notice: 40, ff: [16000, 20000] },
      herd: { need: 4, back: 20 }, green: { touch: 80 },
      brood: { hp: 1300, def: 6, bite: 38, biteEvery: 2.6, eggs: [0.7, 0.35], pounce: 100, tell: 0.8, stuck: 1.9, open: 1.5, pace: 0.45, sac: 90, hatch: 6, ling: { hp: 60, bite: 32 }, hold: 1.4, webLife: 8, drop: 90, shadow: 0.75, dizzy: 2.2, upEvery: 11, ff: 120000, beetles: 10 },
      beetle: { run: 0.05, walk: 0.16, far: 45, bowl: 7, halt: 45 } },
    // spell: what a spell keeps on top of the part's share (sparks skip def; at full worth the spark bot won 6 of 6).
    // the naga (docs/wiki/46-naga.md). Distances in COLUMNS (cells; a row counts W.CELL_ASPECT columns), speeds in columns
    // a second, damage raw. ring/head: hit points of one ring and of the head. armour: share of a blow a hard part takes.
    // tailShare: share of a blow the last ring takes. mercy: seconds between two big blows. sore: a split head hurt this much
    // in one go slips away. tear: rings behind a broken cracked one that go with it. quicker: times this for every ring gone, so it passes your own
    // walk (25 to 29) at about two rings left. wardBite: seconds without a bite after a ward has stopped a charge. biteHit, slam.fly: the end of the wind-up, when the head is on its way. mend: seconds until cracked scales close again.
    // loop: the ring's middle goes for where you will be in `lead` seconds, at `drift`; most: columns between its middle and you at which it gives up.
    // miss, flare, wide: a ring it can't close goes up along its line: the blow, seconds of warning, how far to each side of the line.
    // spit, breath: from `at` rings down. spit: n balls at `at` rings, one more every couple of rings gone, `last` with its head split. storm: n strikes round you and `chase` after you, `gap` apart.
    NAGA: { rings: 12, ring: 53, headHp: 202, def: 3, spacing: 7, first: 8, armour: 0.2, tailShare: 0.42, spell: 0.2, mercy: 0.6, sore: 75, near: 3, softAt: 2, tear: 2, mend: 9,
      speed: 18, quicker: 1.07, turnR: 9, oval: [28, 9.5], circle: [1.6, 2.8], rest: 0.8,
      bite: 47, biteTell: 0.7, biteHit: 0.12, biteBack: 0.3, biteEvery: 2, wardBite: 1.5, down: 0.6, knock: 4, rub: { hit: 42, lead: 0.53, shove: 2 },   // rub: its scales while it goes at you, on ground marked for `lead` seconds; shove: how far they and the lightning in its body throw you
      charge: { tell: 0.75, again: 0.68, speed: 46, past: 38, hit: 100, twoAt: 8, threeAt: 4, redAt: 5 },
      slam: { tell: 0.9, fly: 0.28, hit: 101, rx: 11, ry: 4, lie: 0.8, reach: 42 },
      current: { wind: 0.7, wet: 1, step: 0.12, hit: 115, down: 0.5, water: 74, near: 10 /* how much it likes it when you're against its body, first fight (its others are 2 to 4) */, bx: 4, by: 2 },
      bolt: { tell: 0.85, hit: 84, bounces: 2, range: 190 },
      loop: { R: 22, lead: 0.45, drift: 17, speed: 1.55 /* times how fast it goes round you. Any more and making off at once doesn't get you out */, most: 34, shut: 1.25, hit: 117, line: 31, miss: 100, flare: 1, wide: [10, 5], from: 4, every: 20, give: 10 },
      spit: { at: 10, tell: 0.6, n: 4, last: 8, gap: 0.42, fly: 0.9, hit: 70, rx: 7, ry: 3, burn: 4 },
      breath: { at: 6, tell: 0.95, sweep: 1.15, half: 0.95, width: 0.17, reach: 36, hit: 96 },
      tail: { near: 13, warn: 2.2, tell: 0.85, r: 12, hit: 68, dash: 1.35, dashT: 1.5, every: 7 },
      feed: { speed: 1.35, every: 9, give: 5, lump: 0.32, most: 3 },
      door: { at: 7, tell: 1, off: 27, stay: 3.5 },
      column: { fall: 0.7, hit: 79, dent: 48, onHead: 72, pin: 1.4, long: 18, high: 9 },
      storm: { every: 2.4, tell: 0.95, hit: 63, rx: 6, ry: 2, n: 3, chase: 3, gap: 0.45 },
      water: { every: 5, sizes: [[13, 5], [17, 6], [20, 7]] },
      ff: 3000000 /* a fifth of a main piece here, as the lich's is there (owner, 2026-12-29); it was 150,000 */, beetles: 12, scales: 8 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
