// NUMBERS every place after the naga is anchored on (docs/wiki/71-realm-build.md "Anchors"). First guesses, meant to be tuned:
// change them here and every place moves together. No game objects in here, so models in tools/ can require it.
// Where they come from: the owner's kit with everything the naga gives is atk 45, def 40, hp 335 (measured 2026-12-24), a
// blow lands every 0.38 s, and armour takes its number off a blow (W.afterDef). KIT.branch is somebody with four of the lich's
// things besides his candlestick (sword, coat, ring, boots: 53/54/435). His whole set is 54/59/485, and somebody who bought nothing 45/43/335.
// By KIT.high it no longer matters, because the branches have replaced most of it. `node tools/realm/kit-model.js` prints who really turns up at
// each place, from buying nothing to every piece raised, and what the place does to them. Run it when you change a number here.
(function (root) {
  const M = 1e6;
  // par: the kit somebody has when they get there, wearing what the regions before it sell
  const KIT = { lich: { atk: 46, def: 40, hp: 340 }, branch: { atk: 54, def: 54, hp: 440 }, branch2: { atk: 62, def: 63, hp: 510 }, branch3: { atk: 71, def: 72, hp: 580 }, high: { atk: 81, def: 79, hp: 645 }, castle: { atk: 93, def: 89, hp: 750 } };
  // creatures in blows at par; blows a careful player lands on a boss (naga: 15 of them made a fight of 60 to 100 s)
  const BLOWS = { light: 2, medium: 4, heavy: 8, elite: 15, boss: 28 };
  // what a hit takes off a par player, as a share of their whole health, after armour
  const HURT = { chip: 0.05, light: 0.1, medium: 0.16, heavy: 0.25, worst: 0.33 };
  const round5 = (n) => Math.round(n / 5) * 5;
  const T = {
    KIT, BLOWS, HURT,
    // the kit each place is tuned on, before steps
    PLACE: { lich: 'lich', forest: 'branch', hold: 'branch', tower: 'branch', swamp: 'branch', laby: 'branch', fire: 'branch', snow: 'branch', ice: 'branch', high: 'high', castle: 'castle', dragon: 'castle', small: 'lich' },
    BRANCH: { forest: 'dark', hold: 'dark', tower: 'dark', swamp: 'wet', laby: 'wet', fire: 'wet', snow: 'cold', ice: 'cold' },
    STEP: 0.15,                       // hp and blows, each step (an inner boss of another branch dead)
    hp: (place, role) => round5(KIT[T.PLACE[place]].atk * (BLOWS[role] || role)),              // role: a name, or a number of blows
    raw: (place, how) => Math.round(KIT[T.PLACE[place]].def + KIT[T.PLACE[place]].hp * (HURT[how] || how)),   // raw damage, before armour
    // main pieces: about a night's income each. Branches by how many are finished, not by which they are
    MAIN: { lich: 50 * M, branch: [100 * M, 200 * M, 400 * M], high: 800 * M, castle: 1500 * M, small: 20 * M },
    // What you get, of a main piece as it's priced at that moment. boss: its first death, enough to start on what comes after it (owner, 2026-12-29: the
    // lich's, then "yeah" to the rest; it was 0.02). find: gold and purses lying about. creature: a chip beside the price, because income comes from the nights
    FF: { boss: 0.2, find: 0.02, creature: 0.0004 },
    WHEEL: [0.2, 0.5, 0.9, 1.4],   // the wheel in the birch room, five candles at a time, of the lich's main piece (owner: "break it up into upgrades"): 10, 25, 45, 70M
    // calling a boss back: a third of a main piece, then 15% more each win (the owner's curve for the naga, 49-naga-again.md)
    CALL: { share: 1 / 3, rise: 1.15 }, WIN: 0.10,
    // a boss that grows by a rule of its own when it's called back, instead of WIN: health x (1 + hp0 + hp n), blows x (1 + atk n), n wins so far. The lich's is the
    // naga's (49 section 2; owner, 2026-12-29: "he should grow at a reasonable pace"): at 10% a win he was easier the second time, in the gear he had left you
    GROWS: { lich: { hp0: 0.25, hp: 0.15, atk: 0.15 } },
    // health that goes whatever you eat, on ground that isn't yours yet (the rule from the well, bell.js)
    WEAR: { first: 0.06, more: 0.03 },
    MARK: 0.9, MERCY: 0.6,            // the least a heavy blow is marked; the least between two of them
  };
  // THE SETS (71, section 6, says what each piece does). The numbers of every piece the realm gives, so that the regions add up to
  // KIT whatever order the branches are done in: armour is spread over the slots, a different few for each branch, and a branch's
  // weapon is as good as the number of branches finished (T.edge), so none is left behind. rails.js "sets" reads this: RL.gear, RL.costOf.
  // mat: what it is made of. grade: what raises it, a step for each win over `by`. two: takes both hands (so it has an off hand's numbers in it, and more attack for being slow: T.edge). found: never sold.
  const P = (place, slot, stats, o) => Object.assign({ place, slot, stats }, o);
  T.PIECES = {
    lichstick: P('lich', 'offhand', { def: 7 }, { found: true, by: 'lich', grade: 'lichshield', who: 'brannoch' }), lichsword: P('lich', 'weapon', {}, { mat: 'lichwax', by: 'lich', grade: 'lichgilt', who: 'brannoch' }), lichring: P('lich', 'ring', { def: 3, hp: 40 }, { mat: 'lichwax', by: 'lich', grade: 'lichgilt', who: 'brannoch' }),
    // the second set (78 section 5). stuff: exactly what it takes, instead of SET.stuff of `mat`; share: its price, instead of its slot's. 'carried': used from the hand, not worn
    lichcoat: P('lich', 'armor', { def: 23, hp: 100 }, { mat: 'lichlinen', stuff: { lichlinen: 10, lichwax: 3 }, by: 'lich', grade: 'lichshield', who: 'tansy' }), lichcap: P('lich', 'head', { def: 8, hp: 60 }, { mat: 'lichlinen', stuff: { lichlinen: 6, lichwax: 2 }, by: 'lich', grade: 'lichshield', who: 'tansy' }),
    lichboots: P('lich', 'feet', { def: 7, hp: 45 }, { mat: 'lichwax', stuff: { lichwax: 6, lichlinen: 3 }, by: 'lich', grade: 'lichshield', who: 'tansy' }), lichglasses: P('lich', 'trinket', { atk: 5, def: 2, hp: 30 }, { mat: 'lichwax', stuff: { lichwax: 4 }, who: 'junior' }), lichsnuffer: P('lich', 'carried', {}, { mat: 'lichwax', stuff: { lichwax: 4 }, share: 0.8, who: 'brannoch' }),
    dwgloves: P('forest', 'hands', { atk: 2, def: 2, hp: 20 }, { mat: 'holdiron' }), holdhelm: P('hold', 'head', { def: 11, hp: 85 }, { found: true, by: 'knights', grade: 'holdplate', who: 'tansy' }), holdball: P('hold', 'weapon', { def: 7 }, { two: true, mat: 'holdiron', by: 'knights', grade: 'holdspear', who: 'brannoch' }),
    towercoat: P('tower', 'armor', { def: 28, hp: 130 }, { mat: 'towerwood', by: 'urghast', grade: 'towerhide', who: 'tansy' }), towertear: P('tower', 'charm', { hp: 60, regen: 2 }, { mat: 'towerwood', by: 'urghast', grade: 'towerhook', who: 'tansy' }),
    swamppot: P('swamp', 'offhand', { def: 9, hp: 25 }, { mat: 'labyhorn', by: 'minotaur', grade: 'labyhide', who: 'junior' }), labyaxe: P('laby', 'weapon', { def: 7 }, { two: true, found: true, by: 'minotaur', grade: 'labynail', who: 'brannoch' }), labyring: P('laby', 'trinket', { atk: 6, def: 4, hp: 50 }, { found: true }),
    firelegs: P('fire', 'legs', { def: 14, hp: 70 }, { mat: 'firecinder', by: 'hydra', grade: 'firescale', who: 'tansy' }), fireblade: P('fire', 'weapon', {}, { mat: 'firecinder', by: 'hydra', grade: 'firetooth', who: 'brannoch' }), firelid: P('fire', 'jar', {}, { found: true }),
    snowmitts: P('snow', 'hands', { atk: 2, def: 3, hp: 30 }, { found: true, by: 'yeti', grade: 'snowhorn', who: 'tansy' }),
    iceshoes: P('ice', 'feet', { def: 11, hp: 70 }, { found: true, by: 'queen', grade: 'iceclear', who: 'tansy' }), icesword: P('ice', 'weapon', {}, { mat: 'iceclear', by: 'queen', grade: 'icepearl', who: 'brannoch' }), icepane: P('ice', 'lantern', { light: 8 }, { mat: 'iceclear', who: 'junior' }),
    highneedle: P('high', 'weapon', {}, { mat: 'highthread', by: 'giant', grade: 'highbutton', who: 'brannoch' }), highcoat: P('high', 'armor', { def: 34, hp: 180 }, { mat: 'highthread', by: 'giant', grade: 'highthread', who: 'tansy' }), highring: P('high', 'ring', { def: 4, hp: 60 }, { found: true }),
    castlesuit: P('castle', 'armor', { def: 42, hp: 235 }, { mat: 'dragonscale', by: 'dragon', grade: 'dragonscale', who: 'tansy' }), dragonhand: P('dragon', 'weapon', {}, { mat: 'dragonscale', by: 'dragon', grade: 'dragonclaw', who: 'brannoch' }), dragonshield: P('dragon', 'offhand', { def: 13, hp: 40 }, { mat: 'dragonscale', by: 'dragon', grade: 'dragonscale', who: 'tansy' }),
  };
  // a weapon's attack: what the next region's kit has, less what hands (2), trinket (the reading glasses' 5) and your own 1 give
  T.REST = 8;
  T.TWO = 1.25;   // a two-handed one: this much slower (attackMul), and this much harder
  T.edge = (place, finished, two) => { const n = T.PLACE[place]; if (two) return Math.round((T.edge(place, finished) + T.REST) * T.TWO) - T.REST; return n === 'lich' ? KIT.branch.atk - T.REST : n === 'high' ? KIT.castle.atk - T.REST : n === 'castle' ? KIT.castle.atk + 4 : [KIT.branch2, KIT.branch3, KIT.high][Math.max(1, Math.min(3, finished)) - 1].atk - T.REST; };
  T.SET = {   // shares of the region's main piece (RL.price); how many of its stuff; beetles
    share: { weapon: 1.1, armor: 1.1, legs: 1, offhand: 0.95, hands: 0.9, feet: 0.9, head: 0.9, charm: 0.8, trinket: 0.8, ring: 0.8, lantern: 0.8, jar: 0.5 }, stuff: 5, beetles: { lich: 25, branch: 30, high: 35, castle: 40, small: 10 },
    grade: { share: 0.17, stuff: 2, beetles: 5, weapon: 0.04, other: 0.06, hp: 5 },   // times the grade it has now; what a grade adds (hp: to everything but weapons)
    graft: { bud: [0.01, 1, 2], flower: [0.2, 3, 6], fork: [0.5, 5, 12], prune: [0.2, 3, 8] },   // share, stuff (a bough's own `n` wins), beetles
    thing: 0.25, use: 0.004, coin: 0.01,   // something that changes the log or a carried thing somebody makes; a bottle or anything used up; what the coin that comes back will buy, of RL.price('small')
  };
  T.BOUGHS = {   // who builds it, what it is paid in, its four buds (a, b, c, d) as numbers
    shadow: { place: 'lich', stuff: ['lichwax'], n: { bud: 3, flower: 9, fork: 15 }, buds: [{ atk: 3 }, { hp: 20 }, { crit: 0.03 }, { atk: 3 }] }, line: { place: 'tower', stuff: ['holdiron', 'towerwood'], buds: [{ def: 2 }, { hp: 25 }, { atk: 3 }, { def: 2 }] },
    belly: { place: 'fire', stuff: ['labyhorn', 'firecinder'], buds: [{ hp: 30 }, { def: 2 }, { regen: 1 }, { hp: 30 }] }, cold: { place: 'ice', stuff: ['snowfur', 'iceclear'], buds: [{ def: 2 }, { hp: 25 }, { atk: 3 }, { def: 2 }] },
    hand: { place: 'high', stuff: ['highthread'], buds: [{ atk: 4 }, { hp: 30 }, { crit: 0.03 }, { atk: 4 }] }, hour: { place: 'dragon', stuff: ['dragonscale'], buds: [{ atk: 4 }, { hp: 40 }, { def: 3 }, { atk: 4 }] },
  };
  root.REALM_ANCHORS = T; if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
