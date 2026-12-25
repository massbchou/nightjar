// _test: a console-only test zone that exercises every engine feature.
// Reach it with G.debugEnter('_test'). Nothing in the game links here. All ids start with _t_.
(function () {
  const W = G.world;

  G.registerItem({ id: '_t_berry', name: 'a test berry', heal: 25, desc: 'Tastes of placeholder.' });
  G.registerItem({ id: '_t_key', name: 'a test key', desc: 'Opens one (1) test door.' });

  G.registerSpell({
    id: '_t_spark', name: 'spark', cost: 3, key: '1', cooldown: 0.6,
    cast(zone, p) {
      zone.projectile({ x: p.x, y: p.y, dx: p.dx, dy: p.dy, speed: 16, range: 9, glyph: '*', color: '#ffe08a',
        damage: 4 + G.stats().atk, pierce: true, light: { radius: 2, color: '#ffd36b', intensity: 0.8, flicker: 0.2 } });
      W.log('a spark leaps from the jar.', 'c-ff');
    },
  });

  G.registerEnemy({ id: '_t_rat', name: 'test rat', glyph: 'r', color: '#b08f6a', hp: 6, atk: 3, def: 0, speed: 2.2, ai: 'chase', sight: 6,
    drops: { fireflies: [1, 3] }, desc: 'a rat. it squeaks in a testing sort of way.' });
  G.registerEnemy({ id: '_t_crawler', name: 'gloom crawler', glyph: 'c', color: '#7f9a6a', hp: 10, atk: 4, speed: 1.6, ai: 'chase', sight: 7,
    lightAverse: true, drops: { fireflies: [2, 4] }, desc: 'it hates lamps. lamps are fine with that.' });
  G.registerEnemy({ id: '_t_shade', name: 'test shade', glyph: 's', color: '#9a82e0', hp: 14, atk: 5, speed: 1.8, ai: 'chase', sight: 8,
    shadow: true, drops: { fireflies: [4, 8] }, desc: 'a shadow with opinions. your blows pass through it unless it stands in real light.' });
  G.registerEnemy({ id: '_t_bat', name: 'test bat', glyph: 'b', color: '#a07a9a', hp: 4, atk: 2, speed: 3, ai: 'wander', sight: 5,
    drops: { fireflies: [1, 2] }, desc: 'flaps about. has no plan.' });
  G.registerEnemy({ id: '_t_mouse', name: 'shy mouse', glyph: 'm', color: '#c8b8a0', hp: 3, atk: 1, speed: 2.5, ai: 'skittish', sight: 6,
    drops: { items: [{ id: '_t_berry', chance: 0.5 }] }, desc: 'would rather not.' });
  G.registerEnemy({ id: '_t_gnome', name: 'shed gnome', glyph: 'g', color: '#d27a5a', hp: 12, atk: 4, def: 1, speed: 1.5, ai: 'guard', leash: 4, sight: 6,
    drops: { fireflies: [3, 6] }, desc: 'guards the shed. nobody asked it to.' });

  // Boss stub: chases, and every few seconds slams the floor around itself (telegraphed).
  G.registerEnemy({
    id: '_t_warden', name: 'THE TEST WARDEN', glyph: 'W', color: '#e05a4a', hp: 60, atk: 6, def: 1, speed: 1.2, attackSpeed: 0.8,
    sight: 9, boss: true, drops: { fireflies: [40, 60], items: [{ id: '_t_berry', chance: 1, q: 2 }] },
    desc: 'a large test. it has been waiting a long time to be run.',
    phases: [{ at: 0.5, speed: 2, color: '#ff7a4a', text: 'the warden gets cross. it moves faster.' }],
    ai(e, z, dt) {
      e.slamCd = (e.slamCd == null ? 3 : e.slamCd) - dt;
      const d = Math.abs(e.x - z.player.x) + Math.abs(e.y - z.player.y);
      if (e.engaged && e.slamCd <= 0 && d <= 3) {
        e.slamCd = 4.5;
        const cells = [];
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) <= 3 && (x || y)) cells.push({ x: e.x + x, y: e.y + y });
        W.log('the warden raises its fists.', 'c-bad');
        z.telegraph(cells, 0.9, (cs) => {
          if (e.dead) return;
          if (cs.some((c) => c.x === z.player.x && c.y === z.player.y)) W.hurtPlayer(12, 'the warden');
          z.float(e.x, e.y, 'THUD', '#ff9a6a', 0.8);
        });
        return;
      }
      W.ai.chase(e, z, dt);
    },
    onDeath(e, z) { z.data.wardenDown = true; W.log('the test warden passes. all tests green.', 'c-good'); },
  });

  G.registerZone({
    id: '_test', name: 'the test cellar', ambient: 0, spawn: { x: 3, y: 3 }, respawn: { x: 3, y: 3 },
    map: [
    "############################################################",
    "#.&.....#..................#..............#................#",
    "#.......#..................#..............#..&..........&..#",
    "#.......+..................+..............#................#",
    "#.......#..................#...............................#",
    "#.......#..................#..............#................#",
    "####+####..................#..............#................#",
    "   #.#  ###################################................#",
    "   #.#                                    #................#",
    "   #.#                                    #..&..........&..#",
    "   #.#                                    #................#",
    "####+#################                    ##################",
    "#...........~~.......#                                      ",
    "#...........~~....%..#                                      ",
    "#...........~~....%..#                                      ",
    "#...........==.......#                                      ",
    "#..^........~~.......#                                      ",
    "#...........~~.......#                                      ",
    "#...........~~..&....#                                      ",
    "#...........~~.......#                                      ",
    "######################                                      ",
    ],
    entities: [
      { kind: 'npc', id: 'tester', x: 6, y: 2, name: 'the tester', glyph: 'h', color: '#e9c46a', desc: 'a person with a clipboard.',
        talk(e) {
          if (!G.state.spells.includes('_t_spark')) {
            G.state.spells.push('_t_spark'); G.give('_t_berry', 2);
            G.ui.dialog([{ who: e.name, text: 'oh good, a tester. here: two berries and a spark spell (press 1). the lamp is east. the warden is behind the locked door.' }]);
          } else G.ui.say(e.name, 'still here. still testing.');
        } },
      { kind: 'sign', x: 2, y: 4, text: 'TEST CELLAR\nwasd to move. bump things. f to flash. h to eat.' },
      { kind: 'lamp', id: 'hall_lamp', x: 17, y: 3, cost: 10, onLit: () => W.log('the hall is less frightening now.', 'c-ff') },
      { kind: 'enemy', enemy: '_t_rat', x: 22, y: 2 },
      { kind: 'enemy', enemy: '_t_rat', x: 24, y: 5 },
      { kind: 'enemy', enemy: '_t_crawler', x: 20, y: 6 },
      { kind: 'chest', id: 'key_chest', x: 40, y: 1, fireflies: 30, items: [{ id: '_t_key' }, { id: '_t_berry', q: 2 }] },
      { kind: 'enemy', enemy: '_t_shade', x: 35, y: 4 },
      { kind: 'pickup', x: 30, y: 2, fireflies: 5 },
      { kind: 'pickup', x: 32, y: 6, fireflies: 5 },
      { kind: 'door', id: 'warden_door', x: 42, y: 4, key: '_t_key', lockedText: 'locked. the chest in this room looks keyish.' },
      { kind: 'lamp', id: 'boss_lamp', x: 47, y: 5, cost: 25 },
      { kind: 'enemy', enemy: '_t_warden', id: 'warden', x: 52, y: 6 },
      { kind: 'enemy', enemy: '_t_bat', x: 8, y: 14 },
      { kind: 'enemy', enemy: '_t_mouse', x: 17, y: 16 },
      { kind: 'pickup', x: 2, y: 18, item: '_t_berry', text: 'a berry on the floor. five second rule.' },
      { kind: 'exit', x: 19, y: 18, to: '_test_yard', tx: 2, ty: 10, glyph: '>' },
    ],
    onEnter(z) { console.log('[_test] entered; warden down:', !!z.data.wardenDown); },
  });

  G.registerZone({
    id: '_test_yard', name: 'the test yard', ambient: 0.3, ambientColor: '#7f8fc4', spawn: { x: 2, y: 10 },
    respawn: { zone: '_test', x: 3, y: 3 },
    map: [
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "T,,\"T,,,,,,,T,\",,,,,\",,,,,,,,,,,,,\",T,,,T\",,,\"\",,T",
    "TT,,,,,,,,,,T,T,T,,,TT,,,,,,\",,,,\",,#########,,,,T",
    "T,T,,,,,,,T,\",,,T,,,,,,,,,,,T,T,,,TT#_______#,\",,T",
    "T,,,,,,\",,,,,,%,\"\",TTT,T,,,,T,\",T,,,#_______#,\",,T",
    "T,,,,,,,,T,,,,,,,,,,,,,,,,,,,\"T,,\",,#_______#,,,\"T",
    "T,,,,,,,,,,,T,,,,T,,,,,,T,,,,,,,,,T,####+####,\",,T",
    "T,,\",T,,,,,,,,,\"T,,,,,~~~~~~~,,\",\"T,\",T,:,,\",,,,,T",
    "T,,,,,\"T,,,,T,\",,,,,,~~~~~~~~~\",,,,,T,,\":T,\",,,,,T",
    "T,,,,,,,,,,,,,,T,T,,~~~~~~~~~~~,,,\",,T,,:\",T,,,,,T",
    "T,:,,,::::::::::::::===========,::::::::::::::::,T",
    "T,,,,,,,,,T,T,,\",T,,~~~~~~~~~~~,,,,T,,,,,T,,,,,,,T",
    "T,,,,,T,,,T,,,,,,,,,,~~~~~~~~~,,,,,,,,,,,\",T,,,,,T",
    "T,,,,TT\",,,,\",T,\"T,,,,~~~~~~~,,,,,,,,T,,,\",,T,,T,T",
    "T,,\",,,,,,,\",,,,,,,,,,,,,,\",,,,,T,,,,\",,,,\",,,,,TT",
    "T,\",,,,,,,T,,,,,,,,,,,T,,,,\",,,,,,,,,TT,,,\",\"%\",,T",
    "T,,,,T,,%T,,,,,\",T,,,,,,,\"\",\",,,\"\",T,,\",\"T,,,,T,,T",
    "T,,,,T,,\",,,\",,,,,\",,,,,,,,,,,,,,,,\",,\",,,,,,,,,TT",
    "T,,,\"\",,,,,,,,\",,,,,,,,,,,,\",,,,,,\",,\"\",,,,T\"T,\",T",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    ],
    entities: [
      { kind: 'exit', x: 1, y: 10, to: '_test', tx: 18, ty: 18, glyph: '<' },
      { kind: 'lamp', id: 'yard_lamp', x: 8, y: 9, cost: 5 },
      { kind: 'enemy', enemy: '_t_shade', x: 34, y: 14 },
      { kind: 'enemy', enemy: '_t_gnome', x: 40, y: 8 },
      { kind: 'chest', id: 'shed_chest', x: 40, y: 3, fireflies: 50 },
      { kind: 'npc', x: 18, y: 12, name: 'a frog', glyph: 'f', color: '#8ab17d', lines: ['ribbit.', 'that was a test ribbit. the real one is later.'] },
      { kind: 'pickup', x: 25, y: 16, fireflies: 8 },
    ],
  });
})();
