// THE HOLLOW TREE (zones `hollow1`..`hollow3`, scale 2) and its boss, THE HOLLOW STAG.
// Pilot redesign (docs/wiki/50-pilot-redesign.md). You climb up inside the trunk of the enormous tree
// at the north end of the Whispering Wood.
//   hollow1 (the roots): a wide ring around a knot of roots. Barkmite packs (swarm, scatter from
//     lamplight), eyes in the walls (some real: wolfshades), 2 resin lamps, a chest. Respawn point.
//   hollow2 (the heartwood): an outer ring; the heart chamber in the middle is sealed by knotted roots
//     that only a flash opens (kind `rootdoor`). The chamber holds `heartwood` (Brannoch needs it for the
//     iron sword) and a chest. A weak bit of bark in the west wall (kind `weakwall`, bump it three
//     times) hides a sap pocket (secret hollow_sap). A resin lamp by the up-ladder is a checkpoint.
//   hollow3 (the crown): the Stag's hall, one screen big: five sconces (lamps), five knots of living
//     wood (pillars), and a knothole lookout at the top (secret hollow_lookout).
// THE STAG (enemy `stag`, a 9x5 footprint sprite, driven by a controller entity of kind `stagbrain`
// that moves it by its own logic, never by chase pathing):
//   stalk: only its eyes and antler tips show, hopping between dark spots where its body fits.
//   aim: it appears lined up with you and lowers its antlers; the whole lane it will run flashes.
//   charge: it runs the lane. Hits you hard; or crashes: into a knot of living wood its antlers stick
//     (stunned 4 s, hide strained), into a wall it only staggers.
//   exposed: it stands and sweeps its antlers around itself (telegraphed ring). It can be hurt.
//   stalking in the dark it heals (8 hp/s, at most 30 per stalk), unless sconce light touched it since it last hid.
//   held in sconce light for 5 s it drinks that sconce and slips away.
//   Its hide: def 9 in the dark (stuck or not: your blows do 1), 3 in sconce light, 0 stuck in sconce
//     light. Spells and the flash's burn do a fifth in the dark. In sconce light it cannot fade.
//   flash while its eyes are in reach pins it (cooldown 8 s, +4 s per pin: "it has learned"); a flash during its aim
//   or charge stops it dead.
//   knots wear out (docs/wiki/51-bosses-economy.md 1.2): the first crash into a knot cracks it, the second splits
//     it (splinters burst round the knot after a 0.5 s tell: 16 to you and to wolfshades, 60 to the Stag) and it
//     becomes a low split stump that only staggers a charge. A knockback that throws you into a knot pins you (+10).
//     Knots are tiles ('O' whole, 'C' cracked, 'X' split), rebuilt from the map on every visit, so a reset restores them.
//   phase 2 (<= 60%): every time it fades it drinks a lit sconce (one by a knot it crashed into first, else the
//     nearest), and every time it gets stuck it bellows and a pair of real eyes opens in the hall wall: 1.5 s later
//     two wolfshades come out, unless a flash catches the eyes first (they come out pinned and burning, as in the wood).
//   phase 3 (<= 30%): the dark bellow puts every sconce out at once (the knots' shelf fungus still glows faintly);
//     it charges twice in a row; shorter warnings.
// Drops 5000 ff, sunshard, antler, 4 hartshorn; flag stagDead. Design record: docs/wiki/20-world.md, challenge and
// bot results in docs/wiki/50-pilot-redesign.md (forest brief) and 51-bosses-economy.md 1.2.
(function () {
  const W = G.world;
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  // ---------- items ----------
  // Items v2 (docs/wiki/33-items-v2.md 1b, 3): the neck's atk piece; its light +1 is gone (no filler light)
  G.registerItem({ id: 'antler', name: 'the stag\'s antler', slot: 'trinket', stats: { atk: 3 }, color: '#c8c0ff',
    desc: 'A branch of the stag\'s antler on a thong, black all the way through and sharp at the tip. It still smells of the dark.' });
  // more to find (docs/wiki/32-gear.md "Item rework"): a lump of foxfire glowing in a split in hollow1's east wall
  // (a light, a straight upgrade on the old lantern), and Fennick's old hat on an owls' ledge in hollow2 (ability
  // `thrift`, js/content/forest.js spellCost; Fennick says the owls took it up the tree)
  G.registerItem({ id: 'foxfire', name: 'a lump of foxfire', slot: 'lantern', stats: { light: 4 }, color: '#8ae0a0', lightColor: '#a8f0c0',
    desc: 'A lump of soft rotten wood from inside the Hollow Tree, tied up in string, that glows green all by itself. It lights further than grandpa\'s lantern.' });
  G.registerItem({ id: 'fennickhat', name: 'Fennick\'s old hat', slot: 'head', ability: 'thrift', color: '#7a6ab0', does: 'every spell costs fewer fireflies',
    desc: 'A tall blue hat with a floppy point, a lot of owl feathers stuck in the brim and FENNICK written inside. While you wear it the fireflies ask less for every spell, as if they think you\'re him.' });

  // the Stag's boss material (docs/wiki/51-bosses-economy.md section 2): the cauldron turns it into smelling salts
  // Saves that beat the Stag before it dropped hartshorn (rebuild, 2026-11-28) get it once, so the smith's
  // tiers that need it aren't shut to players who already won (the owner's own save among them).
  const hartshornBackfill = () => {
    if (!G.flag('stagDead') || G.flag('stagHartshorn')) return;
    G.setFlag('stagHartshorn'); G.give('hartshorn', HARTSHORN, true);
    console.log('[hollow3] backfill: gave', HARTSHORN, 'hartshorn to a save that beat the Stag before it dropped any');
    if (G.ui && G.ui.toast) G.ui.toast('You find ' + HARTSHORN + ' pieces of hartshorn in your satchel, from the Stag you beat.');
  };
  G.on('boot', hartshornBackfill); G.on('load', hartshornBackfill);
  G.registerItem({ id: 'hartshorn', name: 'a piece of hartshorn', plural: 'pieces of hartshorn', ingredient: true, color: '#e8e0d0', glyph: 'y',
    desc: 'A tine from the Hollow Stag\'s crown, gone pale now that the dark is out of it. If you sniff it, your eyes water.' });

  // ---------- enemies ----------
  // barkmites come in packs, rush you, and scatter out of lamplight (not your lantern). Latchers (docs/wiki/52-enemy-
  // behaviour.md 3.2): a mite whose first bite lands (MITE_BITE) latches on instead of biting again: it leaves the map
  // and rides on you as a stack of the `itch` status (src 'barkmites': 3 hp/s for 6 s each, at most 3, drawn as 'm'
  // over you by mitesOnYou). The engine burns them off with a flash, lamplight (2 s in a lamp's pool) or water.
  const MITE_BITE = 10;
  // at the most mites you can carry (W.ITCH_MAX) a mite bites like any other and stays on the map
  function miteLatch(e, z) {
    const r = W.status.get('itch'); if (r && r.stacks.length >= W.ITCH_MAX) return;
    W.status.add('itch', { src: 'barkmites' }); G.addCount('miteLatch');
    W.logOnce('mite:latch', 'The barkmite bites, and then it hangs on under your collar and keeps biting.', 'c-bad');
    console.log('[hollow] barkmite', e.id, 'latched on in', z.id, '(itch x' + W.status.get('itch').stacks.length + ')');
    e.drops = {}; z.remove(e);
  }
  G.registerEnemy({ id: 'barkmite', name: 'barkmite', glyph: 'm', color: '#b8a070', hp: 8, atk: MITE_BITE, speed: 3, sight: 6, lightAverse: true,
    drops: { fireflies: [1, 3] }, desc: 'A beetle the size of a fist that lives inside trees and hates lamps. They come in crowds.',
    ai(e, z, dt) {
      const hp0 = G.state.hp;
      if (W.ai.melee(e, z)) { if (G.state.hp < hp0) miteLatch(e, z); return; }
      W.ai.chase(e, z, dt);
    } });
  // latched mites ride on you: an 'm' for each over the @ now and then (every hollow floor's onFrame)
  function mitesOnYou(z) {
    const r = W.status.get('itch'); if (!r || !r.stacks.length || z.t < (z._miteFx || 0)) return;
    z._miteFx = z.t + 0.8; z.float(z.player.x, z.player.y, 'm'.repeat(r.stacks.length), '#c8b080', 0.6);
  }

  // ---------- notes, secrets, cast ----------
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_hollow', 'places', 'the Hollow Tree', () => 'The biggest tree in the wood is hollow all the way up, with ladders of roots to climb inside it.\n\n' + (G.flag('stagDead') ? 'Something used to live at the top.' : 'Something lives at the top.'));
  N('n_barkmite', 'creatures', 'barkmites', 'Fat beetles that live in the walls of the Hollow Tree and come at you in crowds. They hate lamplight and scuttle out of it, but they don\'t mind your lantern.\n\nOne that bites you hangs on and keeps biting until something gets it off: a flash burns them off, they let go after a couple of seconds in a lamp\'s light, and water washes them off.');
  N('n_rootdoor', 'things', 'the knotted roots', () => G.zoneData('hollow2').rootOpen ? 'Roots as thick as arms, knotted across a doorway. They flinched from your lantern, but not enough, so you hit them with a flash and they curled back into the walls.' : 'Roots as thick as arms, knotted across a doorway. They flinch from your lantern, but not enough. Something brighter, all at once, might do it.');
  N('n_stag', 'creatures', 'the Hollow Stag', () => 'A stag as big as a cart, made of darkness, with a crown of branches. Out in the dark you only see its eyes.\n\n' +
    '- It appears lined up with you, lowers its antlers and charges. Don\'t stand in the lane.\n' +
    '- In the dark its hide is like bark. Your blows hardly mark it, and the dark mends it while it hides.\n' +
    '- When it stands still it hooks anything near its head with its antlers and throws it. Its rump end is safe.\n' +
    '- It drinks the light of the lamps when it is angry.' +
    (G.count('stagFeint') ? '\n- When it\'s angry it sometimes fakes a charge and comes at you from the side. A real charge paws the floor twice first.' : '') +
    (G.count('stagMites') ? '\n- At the end, barkmites crawl out of the knots onto it and tend it while it\'s stuck, unless that knot\'s sconce is lit.' : '') +
    (G.count('stagKnotSplit') ? '\n- Its charges crack the knots of wood, and a cracked knot splits the next time it runs into it.' : '') +
    (G.count('stagWallEyes') ? '\n- When its antlers are stuck it bellows, and eyes open in the walls of the hall.' : '') +
    (G.flag('stagDead') ? '\n\nYou beat it, and it came apart into ordinary dark.' : ''));
  G.registerSecret('hollow_sap', 'the sap pocket');
  G.registerSecret('hollow_lookout', 'the view from the top');
  G.registerCast({ id: 'stag', name: 'the Hollow Stag', role: 'the dark at the top of the tree', order: 50,
    // you can meet it and still reach the ending without beating it (3 of the 4 shards are enough)
    get line() { return G.flag('stagDead') ? 'Was only there where your light wasn\'t, so you brought more light.' : 'Was only there where your light wasn\'t. It\'s still up in the tree.'; } });

  // ---------- shared tiles for the trunk ----------
  const LEGEND = {
    B: { tile: '#', glyphs: '##▓█', color: ['#6e5236', '#634a30', '#77593a', '#5a4229'], name: 'the inside of the trunk', desc: 'Bark, from the inside.' },
    w: { tile: '.', glyphs: '.,.`', color: ['#5a4630', '#523f2b', '#5e4a33'], name: 'heartwood', desc: 'The floor is the inside of the tree, and it\'s springy underfoot.' },
    R: { tile: '#', glyph: '∫', color: ['#7a5a3a', '#6a4e32'], name: 'a knot of roots', desc: 'Roots knotted into a wall. Some of them twitch.' },
    O: { tile: '#', glyph: '◙', color: ['#8a6a48', '#7a5e40'], name: 'a knot of living wood', desc: 'A pillar of knotted wood, hard as stone. Something has gouged long scrapes into it at antler height.' },
    // the Stag's knots as they wear out (hollow3): cracked by one charge, split by the second
    C: { tile: '#', glyph: '◘', color: ['#a88458', '#9a7850'], name: 'a cracked knot of living wood', desc: 'A pillar of knotted wood with a fresh crack down the middle. Sap is running out of it.' },
    X: { tile: '#', glyphs: '▄▖▗▄', color: ['#6a5034', '#5e4630'], name: 'a split knot', desc: 'A knot of living wood split down the middle, so all that\'s left is a low stump of splinters.' },
  };
  const trunk = (w, h, seed) => G.mapkit.grid(w, h, 'B', seed);
  const snapper = (K) => { const used = new Set(); return (x, y) => { const c = K.nearest(x, y, (ch, X, Y) => ch === 'w' && !used.has(X + ',' + Y)); used.add(c.x + ',' + c.y); return c; }; };
  // eyes on wall cells bordering the floor (kind `eyes`, js/content/forest.js): every 3rd is real
  function wallEyes(K, zid, n, seed, avoid) {
    const R = G.mapkit.rng(seed), spots = [], out = [];
    for (let y = 2; y < K.h - 2; y++) for (let x = 2; x < K.w - 2; x++) {
      if (K.get(x, y) !== 'B' || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => K.get(x + dx, y + dy) === 'w')) continue;
      if (avoid.some((a) => dist(a, { x, y }) < 14)) continue;
      spots.push({ x, y });
    }
    for (let g = 0; out.length < n && spots.length && g < 2000; g++) {
      const s = spots.splice(Math.floor(R() * spots.length), 1)[0];
      if (out.some((o) => dist(o, s) < 14)) continue;
      out.push({ kind: 'eyes', id: zid + '_eyes_' + out.length, x: s.x, y: s.y, real: out.length % 3 === 2 });
    }
    return out;
  }
  const exits3 = (id, x, y, spec) => [-1, 0, 1].map((dx) => Object.assign({ kind: 'exit', id: dx ? id + (dx < 0 ? '_w' : '_e') : id, x: x + dx, y }, spec));
  const pack = (at, x, y, tag, n = 3) => { const out = []; for (let k = 0; k < n; k++) out.push(at(x + (k % 2) * 3, y + (k >> 1) * 2, { kind: 'enemy', id: tag + '_' + k, enemy: 'barkmite' })); return out; };

  // ======================================================================
  // hollow1: the roots
  // ======================================================================
  {
    const K = trunk(97, 45, 2101);
    K.disc(48, 22, 45, 20.5, 'w');
    K.disc(48, 22, 17, 7.5, 'R');
    for (const [x, y] of [[20, 12], [76, 12], [18, 32], [77, 31], [48, 37]]) K.rect(x, y, x + 2, y + 1, 'R');
    for (let y = 40; y <= 44; y++) for (let x = 47; x <= 49; x++) K.set(x, y, 'w');
    for (let y = 0; y <= 3; y++) for (let x = 47; x <= 49; x++) K.set(x, y, 'w');
    // the eyes are picked from the walls first, so carving the foxfire's split below leaves them where they were
    const h1Eyes = wallEyes(K, 'h1', 7, 7101, [{ x: 48, y: 42 }]);
    for (let y = 21; y <= 23; y++) for (let x = 93; x <= 95; x++) K.set(x, y, 'w');   // a split in the east wall (the foxfire)
    const s = snapper(K);
    const at = (x, y, spec) => Object.assign(s(x, y), spec);
    G.registerZone({
      id: 'hollow1', name: 'the hollow tree: roots', scale: 2, music: 'hollow-tree', ambient: 0, legend: LEGEND, map: K.rows(),
      spawn: { x: 48, y: 41 }, entries: { bottom: { x: 48, y: 41 }, top: { x: 48, y: 3 } },
      entities: [
        ...exits3('h1_down', 48, 44, { to: 'forest', at: 'hollow', glyph: '<', color: '#c8a070', name: 'the way out, into the wood' }),
        ...exits3('h1_up', 48, 0, { to: 'hollow2', at: 'bottom', glyph: '>', color: '#d0b080', name: 'a ladder of roots, going up' }),
        at(18, 8, { kind: 'lamp', id: 'h1_lamp_w', cost: 50, name: 'a resin lamp', litMsg: 'The resin catches and burns amber. Barkmites can\'t stand this light.', lightColor: '#ffa040' }),
        at(78, 36, { kind: 'lamp', id: 'h1_lamp_e', cost: 50, name: 'a resin lamp', litMsg: 'The resin catches and burns amber, and smells of pine.', lightColor: '#ffa040' }),
        at(4, 22, { kind: 'chest', id: 'h1_chest', fireflies: 140, items: [{ id: 'bun', q: 1 }], text: 'A hollow in the wall, with a chest in it.' }),
        { kind: 'pickup', id: 'h1_foxfire', x: 95, y: 22, item: 'foxfire', glyph: '¤', color: '#8ae0a0', name: 'a green glow in the bark',
          light: { radius: 2.5, color: '#8ae0a0', intensity: 0.6, flicker: 0.04 },
          text: 'In a split in the bark is a lump of rotten wood that glows green all by itself. It\'s soft and dry, and it comes away in one piece. You tie some string round it so you can hold it up.',
          onTake: () => console.log('[hollow1] foxfire taken') },
        // the hollow's three wishing pennies (51-bosses-economy.md section 3): one per floor, in odd corners
        at(81, 32, { kind: 'pickup', id: 'h1_penny', item: 'penny', glyph: '¢', color: '#7ab08a', name: 'something green in the roots',
          text: 'Pressed into the bark behind the roots is a green old penny with a hole in it.' }),
        ...pack(at, 28, 10, 'h1_mites_n'), ...pack(at, 68, 34, 'h1_mites_se'), ...pack(at, 12, 30, 'h1_mites_w', 4),
        ...h1Eyes,
      ],
      onFrame: mitesOnYou,
      onEnter(z) {
        z.ambient = G.flag('dawn') ? 0.6 : 0;
        W.setRespawn('hollow1', 48, 41);
        G.discover('n_hollow');
        if (!G.flag('hollowArrived')) { G.setFlag('hollowArrived'); W.log('Inside, the tree is hollow and dark, and the walls creak when you lean on them. Far above you, something heavy is walking about.', 'muted'); }
      },
    });
  }

  // ======================================================================
  // hollow2: the heartwood
  // ======================================================================
  G.registerEntityKind('rootdoor', {
    layer: 2, remember: true, verb: () => 'push',
    defaults: { solid: true, opaque: true, glyph: '§', color: '#a07a50', name: 'knotted roots', desc: 'Roots as thick as arms, knotted across the way. They twitch away from your lantern, but not far enough.' },
    init(e, z) { if (z.data.rootOpen) return false; },
    onBump(e) { G.discover('n_rootdoor'); W.logOnce('rootdoor', 'The roots twitch away from your lantern, then settle back. Your lantern isn\'t bright enough to move them all at once.', 'muted'); },
  });
  // Deliberately disguised as the trunk wall around it (same glyph, no verb in the nearby list): a secret you find by bumping.
  G.registerEntityKind('weakwall', {
    layer: 2, remember: true, verb: () => null,
    defaults: { solid: true, opaque: true, glyph: '▓', color: '#6a5034', name: 'the inside of the trunk', desc: 'Bark, from the inside. This bit sounds more hollow than the rest.' },
    init(e, z) { if (z.data.sapOpen) return false; },
    onBump(e, z) {
      e.knocks = (e.knocks || 0) + 1;
      if (e.knocks === 1) W.log('You bump the wall, and it creaks in a hollow sort of way.', 'muted');
      else if (e.knocks === 2) W.log('It creaks again and bits of bark come off. Something behind it smells sweet.', 'muted');
      else { z.data.sapOpen = true; z.remove(e); z.invalidate(); W.log('The bark gives way with a crunch, and behind it is a little pocket of sticky amber.', 'c-acc'); console.log('[hollow2] weak wall broken'); }
    },
  });
  const ROOT_IDS = ['h2_roots', 'h2_roots_2', 'h2_roots_3'];
  {
    const K = trunk(101, 47, 2207);
    K.disc(50, 23, 46, 21, 'w');
    K.disc(50, 23, 22.5, 10.5, 'B');
    K.disc(50, 23, 17, 7, 'w');
    for (let y = 29; y <= 34; y++) for (let x = 49; x <= 51; x++) K.set(x, y, 'w');   // the doorway into the heart
    for (let y = 43; y <= 46; y++) for (let x = 49; x <= 51; x++) K.set(x, y, 'w');
    for (let y = 0; y <= 3; y++) for (let x = 49; x <= 51; x++) K.set(x, y, 'w');
    for (let y = 22; y <= 24; y++) for (let x = 1; x <= 2; x++) K.set(x, y, 'w');      // the sap pocket, behind the weak wall at (3, 23)
    K.set(3, 23, 'w');
    for (const [x, y] of [[14, 30], [84, 14], [30, 40], [70, 6]]) K.rect(x, y, x + 2, y + 1, 'R');
    const s = snapper(K);
    const at = (x, y, spec) => Object.assign(s(x, y), spec);
    G.registerZone({
      id: 'hollow2', name: 'the hollow tree: heartwood', scale: 2, music: 'hollow-tree', ambient: 0, legend: LEGEND, map: K.rows(),
      spawn: { x: 50, y: 43 }, entries: { bottom: { x: 50, y: 43 }, top: { x: 50, y: 4 } },
      entities: [
        ...exits3('h2_down', 50, 46, { to: 'hollow1', at: 'top', glyph: '<', color: '#d0b080', name: 'the ladder down' }),
        ...exits3('h2_up', 50, 0, { to: 'hollow3', at: 'bottom', glyph: '>', color: '#d0b080', name: 'a ladder of roots, going up into the dark' }),
        ...ROOT_IDS.map((id, k) => ({ kind: 'rootdoor', id, x: 49 + k, y: 32 })),
        { kind: 'weakwall', id: 'h2_weak', x: 3, y: 23 },
        { kind: 'chest', id: 'h2_sap', x: 1, y: 23, fireflies: 350, items: [{ id: 'honeycake', q: 2 }], name: 'a lump of amber', color: '#ffb040', openGlyph: '.', text: 'A lump of amber the size of a loaf. Inside it are fireflies from long ago, still glowing, and they come out stretching. Someone also hid two honeycakes in here.',
          onOpen: () => G.findSecret('hollow_sap') },
        { kind: 'lamp', id: 'h2_checkpoint', x: 46, y: 4, cost: 60, name: 'a resin lamp by the ladder', lightColor: '#ffa040',
          prompt: 'A resin lamp at the foot of the ladder. If it were lit, you think you could find your way back here, whatever happens upstairs.\nLight it with 60 fireflies?',
          litMsg: 'The lamp burns amber at the foot of the ladder. Whatever happens up there, you\'ll wake up here.', onLit: () => { W.setRespawn('hollow2', 50, 5); console.log('[hollow2] checkpoint lit'); } },
        // the heart chamber
        { kind: 'pickup', id: 'h2_heartwood', x: 50, y: 21, item: 'heartwood', glyph: '*', color: '#e0a060', name: 'a block of heartwood',
          text: 'In the very middle of the tree the wood has grown into a warm block as hard as stone, and it comes loose in your hands. Brannoch would know what to do with this.',
          light: { radius: 2, color: '#ffb060', intensity: 0.5, flicker: 0.1 }, onTake: () => console.log('[hollow2] heartwood taken') },
        { kind: 'chest', id: 'h2_chest', x: 62, y: 23, fireflies: 200, text: 'A chest in the heart of the tree.' },
        at(22, 10, { kind: 'lamp', id: 'h2_lamp_nw', cost: 60, name: 'a resin lamp', lightColor: '#ffa040' }),
        at(78, 36, { kind: 'lamp', id: 'h2_lamp_se', cost: 60, name: 'a resin lamp', lightColor: '#ffa040' }),
        at(12, 16, { kind: 'enemy', id: 'h2_owl_w', enemy: 'owl' }),
        at(7, 10, { kind: 'pickup', id: 'h2_hat', item: 'fennickhat', glyph: '▲', color: '#7a6ab0', name: 'a tall blue hat',
          text: 'Wedged on the owls\' ledge, full of feathers and old twigs, is a tall blue hat with FENNICK written inside the band.', onTake: () => console.log('[hollow2] fennickhat taken') }), at(88, 30, { kind: 'enemy', id: 'h2_owl_e', enemy: 'owl' }),
        at(93, 28, { kind: 'pickup', id: 'h2_penny', item: 'penny', glyph: '¢', color: '#7ab08a', name: 'something green in the twigs',
          text: 'The owls have woven a green old penny into the twigs under their perch.' }),
        ...pack(at, 74, 40, 'h2_mites_se', 4), ...pack(at, 20, 36, 'h2_mites_sw'), ...pack(at, 76, 8, 'h2_mites_ne'),
        ...wallEyes(K, 'h2', 7, 7207, [{ x: 50, y: 44 }, { x: 50, y: 3 }, { x: 3, y: 23 }]),
      ],
      onFrame: mitesOnYou,
      onEnter(z) {
        z.ambient = G.flag('dawn') ? 0.6 : 0;
        if (z.data.lit && z.data.lit.h2_checkpoint) W.setRespawn('hollow2', 50, 5);
      },
    });
  }
  G.on('flash', (z) => {
    if (!z || z.id !== 'hollow2') return;
    const doors = ROOT_IDS.map((id) => z.find(id)).filter(Boolean); if (!doors.length) return;
    if (!doors.some((d) => W.inFlash(d.x, d.y, z))) return;
    z.data.rootOpen = true; for (const d of doors) z.remove(d); z.invalidate();
    G.discover('n_rootdoor');
    W.log('The roots flinch from the flash all at once and curl back into the walls. The way into the heart of the tree is open.', 'c-acc');
    console.log('[hollow2] roots opened by flash');
  });

  // ======================================================================
  // hollow3: the crown, and the Stag
  // ======================================================================
  const STAG_HP = 650, CHARGE_DMG = 50;
  // warnings (s) by phase 1 / 2 / 3: the charge's lane
  const CHARGE_TELL = [0.8, 0.75, 0.6];   // 0.9 / 0.9 / 0.7 until the behaviour step: the paws are an earlier tell now, and a bot that dodged every lane took no charge at all
  // Behaviour step 2 (docs/wiki/52-enemy-behaviour.md 4.2). Numbers raw, the T2 band (52 section 2a).
  //   hook and throw (replaces the antler sweep's ring of squares): exposed, with you within HOOK_REACH of its body on its
  //     head end (the way it last charged, e.face; the middle counts as head), it tips its antlers toward you for
  //     HOOK_TELL s (the pose), then hooks: HOOK_DMG and throws you HOOK_THROW scale-1 cells (W.knock: brass stops it);
  //     thrown into a knot you are pinned (+PINNED_DMG). Its rump end can't hook, and shows a tail ('~') when side-on.
  //   the feint (from 60%): one charge in FEINT_EVERY is a feint, never two in a row. A real charge paws twice during
  //     its tell (',' dust behind its hooves, 'thud'); a feint doesn't. A feint runs half its lane, skids, and re-aims at
  //     once from 90 degrees (FEINT_TELL s), pawing this time.
  //   barkmite tenders (from 30%): each time it gets stuck, MITES barkmites crawl out of that knot onto its body (drawn
  //     as 'm' on it) unless the knot's sconce is lit; while it stays stuck each heals it MITE_HEAL hp/s and adds 1 to
  //     its hide. A flash on it scatters them (onto you, as `itch`, if you are within MITE_SPILL). From 30% a fade no
  //     longer drinks a sconce, so one you relight stays lit.
  //   no free window from "no lane": with no lane to you and no lit sconce it keeps stalking (and healing) in the dark.
  //   phase turn: entering phases 2 and 3 it stops for TURN_T s (no attacks) with its bellow.
  const HOOK_DMG = 34, HOOK_TELL = [0.8, 0.8, 0.7], HOOK_REACH = 2, HOOK_THROW = 2, HOOK_CD = [1.9, 1.9, 1.5];
  // the wake (behaviour step, 52 4.2 coordinator retune): the lane's edges (WAKE_W cells beyond it: 1 row above and below a
  // sideways charge, WAKE_W columns either side of an up/down one) are tinted with it; standing there as it passes clips
  // you for WAKE_DMG and a 1-cell shove. A player who steps clear of the lane by a margin takes nothing.
  const WAKE_DMG = 18, WAKE_W = 2;   // 22 put the hub matador at 68-109% hp lost (bots, coordinator retune)
  const FEINT_EVERY = 3, FEINT_TELL = 0.7, MITES = 4, MITE_HEAL = 3, MITE_SPILL = 2, TURN_T = 1.3;
  // knots wear out: the second crash into a knot splits it, splinters fly round it (to you and to wolfshades, after a
  // short tell) and the Stag takes SPLIT_DMG. A knockback that throws you into a knot pins you there for PINNED_DMG more.
  const SPLIT_DMG = 60, SPLINTER_DMG = 18, SPLINTER_TELL = 0.5, PINNED_DMG = 10;
  // phase 2: every time it gets stuck, real eyes open in the hall wall; this long after, two wolfshades come out
  const WALL_EYES_DELAY = 1.5;
  // Its aim is readable and steerable (a cold playtester: 'I could not control which side the stag charges from'):
  // for the last SETTLE s of a stalk its eyes go to the spot it will charge from (picked as before, at random among
  // the dark spots lined up with you), stop and go red; the charge then comes from that side, straight through where
  // you stand when it goes. So you read the eyes and put a knot behind you.
  // Part of the stalk, not added to it: the fight's pace is unchanged. By phase (1 / 2 / 3).
  const SETTLE = [1.0, 1.0, 0.8];
  // a findable heal in the hall (a cold playtester: 'no healing mid-fight except leaving'): rainwater pooled in a
  // hollow of bark by the west wall, RAIN_HEAL hp once a visit (it is full again whenever you come back up)
  const RAIN_HEAL = 30;
  const STAG_FF = [4800, 5200], HARTSHORN = 4;   // its payout (51-bosses-economy.md 1.2: ~4 min of ~22 ff/s)
  // hide (def) by situation; melee is atk - def, so at par (atk 10) that is 1 (dark, stuck or not) / 4 (sconce light) / 10 (stuck in sconce light) per blow.
  // Sconce light was 3 (7 a blow) until the 51-bosses-economy rebuild: a bot that only stood in sconce light and traded won 3/3.
  const HIDE = { dark: 9, darkStuck: 9, lamp: 6, lampStuck: 0 };
  const LAMP_HOLD = 4;   // seconds sconce light can hold it before it drinks that sconce and slips away (5 until the behaviour step: with the hook in place of the ring sweep, trading in sconce light won at 5)
  // hp per second it recovers while it stalks in the dark, at most DARK_HEAL_MAX per stalk; none after
  // an exposure in which sconce light touched it (the burn doesn't close up)
  const DARK_HEAL = 8, DARK_HEAL_MAX = 30;
  const A = { w: 89, h: 31, cx: 44, cy: 15 };
  const KNOTS = [[22, 9], [66, 9], [22, 21], [66, 21], [44, 15]];          // centres of 6x3 knots
  const SCONCES = [[16, 5], [72, 5], [16, 25], [72, 25], [44, 11]];        // each knot has one within LAMP_REACH
  const LAMP_REACH = 5;                                                     // scale-1 cells: 'in lamplight' = this close to a lit sconce, in its sight
  const OLD_KNOT = [54, 4];   // a sixth knot by the knothole, split long ago (h3_oldknot): it shows that charges break knots
  const K3 = trunk(A.w, A.h, 2311);
  K3.disc(A.cx, A.cy, 42.5, 14, 'w');
  // a 6x3 knot with its corners cut, centred on (x, y); returns its cells
  const knotCells = (x, y) => { const out = []; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 3; i++) if (!((i === -2 || i === 3) && j !== 0)) out.push({ x: x + i, y: y + j }); return out; };
  const KNOT_CELLS = KNOTS.map(([x, y]) => knotCells(x, y));
  for (const cs of KNOT_CELLS) for (const c of cs) K3.set(c.x, c.y, 'O');
  for (const c of knotCells(...OLD_KNOT)) K3.set(c.x, c.y, 'X');
  const KNOT_CH = new Set(['O', 'C']);   // a knot that still catches antlers (whole or cracked); 'X' (split) only staggers it
  const knotIndex = (x, y) => KNOT_CELLS.findIndex((cs) => cs.some((c) => c.x === x && c.y === y));
  const isKnotTile = (z, x, y) => KNOT_CH.has(z.tileAt(x, y).ch) || z.tileAt(x, y).ch === 'X';
  for (let y = 28; y <= 30; y++) for (let x = A.cx - 1; x <= A.cx + 1; x++) K3.set(x, y, 'w');
  K3.set(A.cx, 1, 'w');
  // the Stag's poses (9 x 5, anchor on its face). Same silhouette in every pose, so changing pose never
  // moves its body into a wall.
  const POSE = {
    stand: ['\\|/   \\|/', ' \\\\_^_// ', '  (°_°)  ', ' /█████\\ ', '  ╨   ╨  '],
    aim:   ['/|\\   /|\\', ' \\\\_^_// ', '  (●_●)  ', ' /█████\\ ', '  ╨   ╨  '],
    stuck: ['\\|/   \\|/', ' \\\\_^_// ', '  (x_x)  ', ' /█████\\ ', '  ╨   ╨  '],
  };
  POSE.dazed = POSE.stuck;   // pinned by a flash: same look, but its hide stays as thick as the light around it says
  // dress: the pose's sprite with what shows on it: the antlers tipped toward you while it winds up a hook (b.hookDir),
  // a tail on its rump end when it faces sideways (e.face), barkmites on its back (b.mites). Same silhouette always.
  const HOOK_ANTLERS = { L: '<=/   <=/', R: '\\=>   \\=>', U: '/|\\   /|\\', D: 'v|v   v|v' };
  function dress(e, b) {
    const rows = POSE[e.pose || 'stand'].slice(), f = e.face || [0, 1];
    if (b && b.hookT > 0 && b.hookDir) rows[0] = HOOK_ANTLERS[b.hookDir[0] < 0 ? 'L' : b.hookDir[0] > 0 ? 'R' : b.hookDir[1] < 0 ? 'U' : 'D'];
    // the rump end shows a tail: side-on at that end of its back; facing up, mid-back (rump below); facing down, between its antlers' roots (rump above)
    if (f[0] > 0) rows[3] = ' ~' + rows[3].slice(2); else if (f[0] < 0) rows[3] = rows[3].slice(0, 7) + '~ ';
    else if (f[1] < 0) rows[3] = rows[3].slice(0, 4) + '~' + rows[3].slice(5); else rows[1] = rows[1].slice(0, 4) + '~' + rows[1].slice(5);
    if (b && b.mites > 0) { let r = rows[3].split(''), n = b.mites; for (let i = 0; i < r.length && n > 0; i++) if (r[i] === '█' && i % 2 === 0) { r[i] = 'm'; n--; } for (let i = 0; i < r.length && n > 0; i++) if (r[i] === '█') { r[i] = 'm'; n--; } rows[3] = r.join(''); }
    e.sprite = rows;
  }
  const ANCHOR = { x: 4, y: 2 };
  const EYES_SPRITE = ['\\|/   \\|/', '         ', '   ° °   '];
  const EYES_AIM = ['/|\\   /|\\', '         ', '   ● ●   '];   // settled, about to charge from here
  const bodyCells = (x, y) => W.spriteCells({ x, y, sprite: POSE.stand, spriteAnchor: ANCHOR });
  // anchors where the whole body stands on floor (entities are checked at the moment of use)
  const FIT = [];
  K3.c.forEach((row, y) => row.forEach((ch, x) => { if (ch === 'w' && bodyCells(x, y).every((c) => K3.get(c.x, c.y) === 'w') && y < 27) FIT.push({ x, y }); }));

  // the rainwater hollow: the westmost floor cell on the hall's middle row, against the bark
  const RAIN_AT = (() => { for (let x = 1; x < 20; x++) if (K3.get(x, A.cy) === 'w') return { x, y: A.cy }; throw new Error('[hollow3] no floor for the rainwater hollow'); })();
  function drinkRain(e) {
    if (e.drunk) return W.log('The hollow in the bark is empty. It will have filled up again by the next time you climb up here.', 'muted');
    if (G.state.hp >= G.stats().maxHp) return W.log('Rainwater has pooled in a hollow of the bark here. You aren\'t hurt, so you leave it.', 'muted');
    e.drunk = true; e.light = null; e.color = '#5a5070'; e._rgb = W.rgb(e.color);
    G.heal(RAIN_HEAL);
    G.world.zone.float(e.x, e.y, '+' + RAIN_HEAL, '#8ad0a0', 1);
    W.log('Rain has run down the inside of the bark and pooled in a hollow here. You drink it all. It\'s cold and tastes of wood. (+' + RAIN_HEAL + ' hp)', 'c-good');
    console.log('[hollow3] drank the rainwater (+' + RAIN_HEAL + ' hp)');
  }
  const WALL_SPOTS = [];
  for (let y = 1; y < A.h - 4; y++) for (let x = 1; x < A.w - 2; x++) {
    if (K3.get(x, y) !== 'B' || K3.get(x + 1, y) !== 'B') continue;
    if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => K3.get(x + dx, y + dy) === 'w')) WALL_SPOTS.push({ x, y });
  }

  function stagLookout() {
    G.findSecret('hollow_lookout');
    const lamps = Math.max(0, Math.min(8, G.count('lamps') || 0));
    const caps = G.meadow ? G.meadow.planted() : 0;
    const houses = []; for (let k = 0; k < 8; k++) houses.push(k < lamps ? 'n*' : 'n.');
    const field = caps === 0 ? '______' : caps < 8 ? '__.:__' : caps < 18 ? '_.:*:.' : '.:***:.';
    const day = G.flag('dawn') && G.sky.sunUp();   // after the ending, the view follows the time of day
    const bird = day ? '  \\O/  ' : '  ,v,  ';
    const sky = (row) => (day ? row.replace(/[.*]/g, ' ') : row);   // no stars by day
    const art = [
      sky('   .        *          .            *       .   '),
      sky('        .        .         .     ') + bird + sky('   .    '),
      sky('   /\\       .           /\\        /   \\   /\\    '),
      '  /  \\__      ____    _/  \\_____/     \\_/  \\_  ',
      ' /      \\____/    \\__/                       \\ ',
      ' ' + houses.join(' ') + '       ' + field,
    ].join('\n');
    const lines = [];
    lines.push(day ? 'You put your eye to the knothole. The whole valley is out there in the sun.' : 'You put your eye to the knothole. The whole night is out there.');
    if (day) lines.push('Down below is Hollowmere, roofs and chimneys in the sun.' + (lamps ? ' ' + lamps + ' of its lamps ' + (lamps === 1 ? 'is' : 'are') + ' lit, though by day you can hardly tell.' : ''));
    else lines.push(lamps ? 'Down below is Hollowmere. ' + lamps + ' of its lamps ' + (lamps === 1 ? 'is' : 'are') + ' lit.' : 'Down below is Hollowmere, so dark you only know it by where the stars stop.');
    if (caps) lines.push('To the east, Glimmerfield glows teal. ' + (caps >= 24 ? 'The whole field is glowing.' : 'Those are the glowcaps you planted.'));
    lines.push(day ? (G.flag('endingLullaby') ? 'And far to the north, on the tallest peak, something dark and enormous is asleep in the sun.' : 'And far to the north, on the tallest peak, there\'s nothing big up there any more, only a mountain in the sun.') : !G.flag('dawn') ? 'And far to the north, on the tallest peak, there\'s a patch of dark that\'s a different shape from the rest. It\'s big, and it doesn\'t move.'
      : G.flag('endingLullaby') ? 'And far to the north, on the tallest peak, something enormous is asleep against the stars, and it doesn\'t worry you any more.'
      : 'And far to the north, on the tallest peak, there\'s nothing big up there any more, only the mountain against the stars.');
    G.ui.dialog([{ who: 'a knothole', text: art + '\n\n' + lines.join('\n') }]);
  }

  // ---- the Stag ----
  const STAG_COL = { antler: '#d8d0ff', eye: '#ffffff', eyeAim: '#ff5a4a', body: '#6a5aa8', stuck: '#8aa0ff' };
  G.registerEnemy({
    id: 'stag', name: 'the Hollow Stag', glyph: 'Ψ', color: STAG_COL.body, hp: STAG_HP, atk: 1, def: HIDE.dark, speed: 1.4, sight: 40, boss: true,
    sprite: POSE.stand, spriteAnchor: ANCHOR, footprint: true, spriteAlways: true, scaled: false,
    spriteColor: (ch, i, j, e) => (ch === 'm' ? '#c8a870' : e.pose === 'stuck' ? STAG_COL.stuck : ch === '°' || ch === 'x' ? STAG_COL.eye : ch === '●' ? STAG_COL.eyeAim : j === 0 && /[<>=v]/.test(ch) ? '#ffe0a0' : j <= 1 ? STAG_COL.antler : STAG_COL.body),
    drops: { fireflies: STAG_FF, items: [{ id: 'sunshard' }, { id: 'antler' }, { id: 'hartshorn', q: HARTSHORN }] },
    desc: 'An antlered shape made of darkness, as big as a cart. Out in the dark you can only see its eyes.',
    deathText: 'The Hollow Stag lowers its antlers one last time and comes apart into ordinary dark.',
    // the engine's flash dazes every creature it touches; the Stag ignores that (its own flash rules are below)
    onFlash(e, z) { e.stun = Math.max(0, (e.realStun || 0) - z.t); },
    ai() {},   // moved by its controller (kind `stagbrain`), never by chase pathing
    onDamage(e, amount, opts, z) {
      const b = brainOf(z); if (!b) return amount;
      const lamp = b.lampLit, stuck = e.pose === 'stuck';
      if (opts.src === 'melee') {
        if (!lamp && !stuck) { if (!b.hintDark) { b.hintDark = true; W.hint('Your blow skids off its dark hide. Out here in the dark it\'s like hitting a tree.'); } }
        else if (lamp) W.hint('In the lamplight its hide goes thin, and that one went in.', 'stag:thin');
        else W.hint('Its antlers are stuck, but out here in the dark its hide is still like bark.', 'stag:strain');
        return amount;
      }
      // spells and the flash's burn only scorch its hide in the dark; in sconce light they go in
      // (the hazel wand's sparks are projectiles, src 'spell'; the wisp's nips are src 'wisp': the same rule)
      if ((opts.src === 'spell' || opts.src === 'flash' || opts.src === 'wisp') && !lamp) { W.hint('The light spatters off its dark hide.', 'stag:spell'); return amount * 0.2; }
      return amount;
    },
    onDeath(e, z) {
      G.setFlag('stagDead'); G.setFlag('stagHartshorn');   // its drops include the hartshorn (see the backfill below)
      console.log('[hollow3] the Hollow Stag is dead (fight time', Math.round(z.t - ((brainOf(z) || {}).t0 || 0)) + 's)');
      const b = brainOf(z); if (b) z.remove(b);
      z.telegraphs.length = 0;
      for (const l of z.entities) if (l.kind === 'lamp' && !l.isLit) W._lightLamp(l, z, true);
      for (const s of z.entities.slice()) if ((s.kind === 'enemy' && s.enemy === 'wolfshade') || s.kind === 'stageyes') { z.float(s.x, s.y, '~', '#8c86a8', 0.8); z.remove(s); }
      z.ambient = 0.2;
      W.log('Where it stood, something small and warm is glowing, and you pick it up. The sconces flare up on their own and the whole tree creaks, all the way down to its roots.', 'c-ff');
      G.ui.toast('The Hollow Stag is gone.', 5000);
    },
  });
  const brainOf = (z) => z.entities.find((e) => e.kind === 'stagbrain' && !e.dead) || null;
  const bodyOf = (z) => z.entities.find((e) => e.kind === 'enemy' && e.enemy === 'stag' && !e.dead) || null;
  const EYES_LIGHT = { radius: 0.5, color: '#b8a8ff', intensity: 0.22, flicker: 0 };
  // 'dark' for the stag = no sconce (or other) light on it, and not right up against your lantern
  const isDark = (z, x, y) => z.envLightAt(x, y) < 0.35 && z.lightAt(x, y) < 1.0;
  // can its body stand at anchor (x, y) right now? (floor, no solid entity, not on the player)
  const fits = (z, x, y, self) => bodyCells(x, y).every((c) => !z.tileSolid(c.x, c.y) && !(c.x === z.player.x && c.y === z.player.y) && !z.entityAt(c.x, c.y, (q) => q.solid && q !== self));
  const nearBody = (x, y, p) => Math.min(...bodyCells(x, y).map((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y)));
  function darkSpot(z, dmin, dmax) {
    const p = z.player, ok = [], any = [];
    for (const f of FIT) {
      const d = nearBody(f.x, f.y, p);
      if (d < dmin || d > dmax || !fits(z, f.x, f.y)) continue;
      (isDark(z, f.x, f.y) ? ok : any).push(f);
    }
    if (ok.length) return G.pick(ok);
    if (!any.length) return null;
    any.sort((a, b) => z.envLightAt(a.x, a.y) - z.envLightAt(b.x, b.y));
    return any[Math.floor(Math.random() * Math.min(5, any.length))];
  }
  // A charge from (x, y) along (dx, dy): step the body cell by cell. Returns the cells swept (for the
  // telegraph), whether the player is in the lane, and what it ends against.
  function lane(z, x, y, dx, dy, self) {
    const p = z.player, cells = [], seen = new Set();
    let hits = false, k = 0;
    for (; k < 60; k++) {
      const nx = bodyCells(x + dx, y + dy);
      if (nx.some((c) => z.tileSolid(c.x, c.y) || z.entityAt(c.x, c.y, (q) => q.solid && q !== self && q.enemy !== 'stag'))) {
        // the step it crashes on: the charge checks for you before the obstacle (bodyAI), so the open cells of that
        // step hit you too. Warn them as well (bot finding: standing beside a cold sconce or the bark, the lane
        // stopped one row short of you and the charge still caught you)
        for (const c of nx) { const key = c.x + ',' + c.y; if (seen.has(key) || z.tileSolid(c.x, c.y)) continue; seen.add(key); cells.push(c); if (c.x === p.x && c.y === p.y) hits = true; }
        break;
      }
      x += dx; y += dy;
      for (const c of nx) { const key = c.x + ',' + c.y; if (!seen.has(key)) { seen.add(key); cells.push(c); } if (c.x === p.x && c.y === p.y) hits = true; }
    }
    return { cells, hits, steps: k };
  }
  // does a run from (x, y) reach the player within n steps? (cheap: only the leading edge is checked)
  function laneHits(z, x, y, dx, dy, n) {
    const p = z.player;
    for (let k = 0; k < n; k++) {
      const nx = bodyCells(x + dx, y + dy);
      if (nx.some((c) => c.x === p.x && c.y === p.y)) return true;
      if (nx.some((c) => z.tileSolid(c.x, c.y) || z.entityAt(c.x, c.y, (q) => q.solid && q.kind !== 'enemy'))) return false;
      x += dx; y += dy;
    }
    return false;
  }
  // a dark spot lined up with the player, 10-36 cells away, with a clear run through the player. Without `near`, any
  // of them at random (as before the readability pass: where its eyes settle). With `near` (the settled eyes), the
  // one nearest them on the same side if there is one (`near.sdx/sdy`): if you move, it slides along its side to line
  // up with you again, so the charge comes from where you saw its eyes.
  function aimSpot(z, near, dirs) {
    const p = z.player, c = [];
    for (const [dx, dy] of dirs || [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const offs = dx ? [-1, 0, 1] : [-2, -1, 0, 1, 2];
      for (let k = 10; k <= 36; k += 2) for (const o of offs) {
        const x = dx ? p.x - dx * k : p.x + o, y = dy ? p.y - dy * k : p.y + o;
        if (!z.inside(x, y) || !fits(z, x, y) || !isDark(z, x, y)) continue;
        if (laneHits(z, x, y, dx, dy, k + 6)) c.push({ x, y, dx, dy });
      }
    }
    // nothing lined up (you stand where no dark run reaches you): the callers handle null (it tries again, then drinks
    // a sconce). Until 2026-11-29 this threw on an empty list, which ended the fight with a page error.
    if (!c.length) return null;
    let a;
    if (!near || !near.settled) a = G.pick(c);
    else {
      const side = c.filter((q) => q.dx === near.sdx && q.dy === near.sdy), pool = side.length ? side : c;
      const d2 = (q) => (q.x - near.x) * (q.x - near.x) + (q.y - near.y) * (q.y - near.y);
      a = pool[0]; for (const q of pool) if (d2(q) < d2(a)) a = q;
    }
    a.L = lane(z, a.x, a.y, a.dx, a.dy);
    return a;
  }
  function lampLitBody(z, e) {
    const R = W.S(LAMP_REACH);
    const pts = [{ x: e.x, y: e.y }, ...bodyCells(e.x, e.y).filter((c, i) => i % 4 === 0)];
    for (const l of z.entities) {
      if (l.kind !== 'lamp' || !l.isLit || !l.id.startsWith('h3_sconce')) continue;
      if (!l._fov || l._fovFor !== z.t0key) { l._fov = new Set(z.fovCells(l.x, l.y, R).idx); l._fovFor = z.t0key; }
      if (pts.some((q) => Math.hypot(l.x - q.x, l.y - q.y) <= R && l._fov.has(q.y * z.w + q.x))) return true;
    }
    return false;
  }
  function snuffLamp(z, l, quiet) {
    l.isLit = false; l.light = null; l.solid = true; /* cold again: solid, so it can be bumped and relit (lit lamps are walkable) */ l.color = '#5d5850'; l._rgb = W.rgb(l.color);
    if (z.data.lit) delete z.data.lit[l.id];
    z.float(l.x, l.y, '...', '#8c86a8', 1.2);
    if (!quiet) W.log('The stag\'s antlers drink the light from a sconce, and it goes out.', 'c-bad');
    console.log('[hollow3] stag snuffed', l.id);
    return true;
  }
  function snuffNearest(z, from) {
    const lit = z.entities.filter((l) => l.kind === 'lamp' && l.isLit);
    if (!lit.length) return false;
    lit.sort((a, b) => dist(a, from) - dist(b, from));
    return snuffLamp(z, lit[0]);
  }
  // from 60%, on a fade: the sconce beside a knot it crashed into goes first (most recent crash first), else the nearest
  function snuffOnFade(b, z, from) {
    for (const k of b.crashed) { const l = z.find('h3_sconce_' + k); if (l && l.isLit) return snuffLamp(z, l); }
    return snuffNearest(z, from);
  }
  function setPose(e, pose) { e.pose = pose; dress(e, brainOf(W.zone)); }
  // the stalking eyes: moving and pale, or settled and red (it charges from here next)
  function settle(b, on) { b.settled = on; b.sprite = on ? EYES_AIM : EYES_SPRITE; }
  function manifest(b, z, x, y, pose) {
    const e = z.spawn({ kind: 'enemy', enemy: 'stag', id: 'stag', x, y });
    if (!e) return null;
    e.hp = b.hp; e.engaged = true; setPose(e, pose);
    b.hidden = true; b.light = null; b.x = x; b.y = y; settle(b, false);
    return e;
  }
  function fade(b, z, body, drank) {
    b.hp = body.hp;
    z.remove(body);
    b.fades = (b.fades || 0) + 1;
    const spot = darkSpot(z, W.S(6), W.S(12)) || darkSpot(z, W.S(3), W.S(40)) || { x: body.x, y: body.y };
    b.x = spot.x; b.y = spot.y; b.hidden = false; b.light = W.light(EYES_LIGHT);
    b.st = 'stalk'; b.t = b.phase >= 1 ? 1.6 + Math.random() : 2.4 + Math.random() * 1.2; b.hopT = 0.7; b.healed = b.burned ? DARK_HEAL_MAX : 0; b.burned = false; settle(b, false);
    W.logOnce('stag:fade', G.pick(['The stag steps backwards into the dark and is gone.', 'It slips into the shadows, and its eyes open somewhere else.']), 'muted');
    if (b.phase === 1 && !drank) snuffOnFade(b, z, spot);   // from 30% the fade no longer drinks a sconce (the dark bellow did)
    b.mites = 0; b.hookT = 0;
  }
  function setPhase(b, z, frac) {
    if (b.phase < 1 && frac <= 0.6) { b.phase = 1; b.turnT = TURN_T; W.log('The stag throws its head back and bellows. The sconces flicker, as if something is drinking from them.', 'c-bad'); console.log('[hollow3] stag phase 2'); }
    if (b.phase < 2 && frac <= 0.3) {
      b.phase = 2; b.turnT = TURN_T;
      // the dark bellow: every sconce in the hall goes out at once (relight them under pressure, 40 each)
      const lit = z.entities.filter((l) => l.kind === 'lamp' && l.isLit && l.id.startsWith('h3_sconce'));
      for (const l of lit) snuffLamp(z, l, true);
      W.log('The stag stamps and bellows, and every sconce in the hall goes out at once. Only the fungus on the knots still glows.', 'c-bad');
      console.log('[hollow3] stag phase 3: the dark bellow put out', lit.length, 'sconces');
      // as built: two pieces of the dark break off and hunt you through the dark phase
      const ws = G.data.enemies.wolfshade;
      const spots = FIT.filter((f) => nearBody(f.x, f.y, z.player) > W.S(4)).sort((a, c) => z.envLightAt(a.x, a.y) - z.envLightAt(c.x, c.y)).slice(0, 300);
      let made = 0;
      for (let tries = 0; made < 2 && tries < 200 && spots.length; tries++) {
        const c = spots[Math.floor(Math.random() * spots.length)];
        if (!W.spriteCells({ x: c.x, y: c.y, sprite: ws.sprite, spriteAnchor: ws.spriteAnchor }).every((q) => !z.blocked(q.x, q.y, { swims: false }))) continue;
        const w = z.spawn({ kind: 'enemy', enemy: 'wolfshade', id: 'h3_wolf_' + made, x: c.x, y: c.y, drops: { fireflies: [11, 15] } }); if (w) { w.engaged = true; made++; }
      }
      if (made < 2) throw new Error('[hollow3] found room for only ' + made + ' of 2 wolfshades');
      W.log('Two pieces of the dark break off and come at you with teeth.', 'c-bad');
    }
  }
  // ---- the bellow (phase 2): real eyes open in the hall wall each time it gets stuck ----
  // Somewhere you can see, inside a flash's reach if there is such a spot (so the stuck window is a choice:
  // hit the Stag, or flash the eyes), else anywhere in sight, else anywhere on the wall.
  function openWallEyes(b, z) {
    const p = z.player, fr = W.flashRadius();
    const free = WALL_SPOTS.filter((c) => !z.entityAt(c.x, c.y, (q) => q.kind === 'stageyes') && !z.entityAt(c.x + 1, c.y, (q) => q.kind === 'stageyes'));
    const seen = free.filter((c) => z.los[c.y * z.w + c.x] === 1);
    const near = seen.filter((c) => { const d = Math.hypot(c.x - p.x, c.y - p.y); return d >= W.S(3) && d <= fr - 2; });
    const pool = near.length ? near : seen.length ? seen : free;
    if (!pool.length) throw new Error('[hollow3] no wall left for the bellow eyes');
    const c = G.pick(pool);
    z.spawn({ kind: 'stageyes', id: 'h3_walleyes_' + (b.eyesN = (b.eyesN || 0) + 1), x: c.x, y: c.y });
    G.addCount('stagWallEyes');
    W.log('With its antlers stuck, the stag bellows, and a pair of eyes opens in the wall of the hall.', 'c-bad');
    console.log('[hollow3] bellow: eyes in the wall at', c.x + ',' + c.y, near.length ? '(in flash reach)' : seen.length ? '(in sight, out of flash reach)' : '(out of sight)');
  }
  // a free spot for a wolfshade near (x, y), not touching the player
  function wolfRoom(z, x, y) {
    const ws = G.data.enemies.wolfshade, p = z.player;
    for (let r = 1; r <= W.S(8); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const cs = W.spriteCells({ x: x + i, y: y + j, sprite: ws.sprite, spriteAnchor: ws.spriteAnchor });
      if (cs.every((q) => z.inside(q.x, q.y) && !z.blocked(q.x, q.y, { swims: false }) && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) > 1)) return { x: x + i, y: y + j };
    }
    return null;
  }
  // the eyes let out two wolfshades; pinned (a flash caught the eyes first): they come out stunned and burning, as in the wood
  function wallEyesOut(z, e, pinned) {
    z.remove(e);
    const st = G.stats(), flashDmg = 6 + st.atk + 2 * (st.light || 0);
    let made = 0;
    for (let k = 0; k < 2; k++) {
      const c = wolfRoom(z, e.x, e.y);
      if (!c) continue;
      // boss adds pay a tenth of a wolfshade in the wood (51-bosses-economy.md section 2)
      const w = z.spawn({ kind: 'enemy', enemy: 'wolfshade', id: e.id + '_wolf' + k, x: c.x, y: c.y, drops: { fireflies: [11, 15] } });
      if (!w) continue;
      made++; w.engaged = true; w.atkCd = pinned ? 0 : 0.4;
      if (pinned) { w.stun = 2.5; W.damageEnemy(w, flashDmg, { src: 'flash' }); }
    }
    if (made < 2) throw new Error('[hollow3] found room for only ' + made + ' of 2 wolfshades by ' + e.id);
    W.log(pinned ? 'The flash catches the eyes in the wall, and two wolfshades tumble out of it, burning.' : 'The eyes in the wall don\'t blink. Two wolfshades come out of the wood.', pinned ? 'c-good' : 'c-bad');
    console.log('[hollow3]', e.id, pinned ? 'flashed' : 'sprang', '-> 2 wolfshades');
  }
  // ---- knots wearing out ----
  function setKnot(z, k, ch) { for (const c of KNOT_CELLS[k]) z.setTile(c.x, c.y, ch); }
  function crashKnot(b, e, z, k) {
    e.stun = 4; e.realStun = z.t + 4; setPose(e, 'stuck');
    const kn = b.knots[k]; kn.hits++;
    b.crashed = [k, ...b.crashed.filter((q) => q !== k)];
    if (kn.hits === 1) {
      setKnot(z, k, 'C');
      W.log('The stag runs antlers-first into the knot of living wood. Its antlers are stuck fast, and it heaves and bellows.', 'c-good');
      W.hint('The knot cracks down the middle.');
    } else {
      setKnot(z, k, 'X');
      W.log('The stag runs into the cracked knot, and the knot splits apart round its antlers. Splinters are about to fly.', 'c-good');
      // splinters: a ring 2 cells round the knot, after a short tell
      const own = new Set(KNOT_CELLS[k].map((c) => c.x + ',' + c.y)), ring = new Map();
      for (const c of KNOT_CELLS[k]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > 2) continue;
        const x = c.x + dx, y = c.y + dy, key = x + ',' + y;
        if (own.has(key) || !z.inside(x, y) || z.tileSolid(x, y)) continue;
        ring.set(key, { x, y });
      }
      z.telegraph([...ring.values()], SPLINTER_TELL, (cs) => {
        const hit = new Set(cs.map((c) => c.x + ',' + c.y));
        if (hit.has(z.player.x + ',' + z.player.y)) W.hurtPlayer(Math.max(1, Math.round(W.afterDef(SPLINTER_DMG) * G.rand(0.9, 1.1))), 'splinters');   // a burst, not a blow: no `hit`
        for (const w of z.entities.slice()) if (w.kind === 'enemy' && w.enemy === 'wolfshade' && !w.dead && W.spriteCells(w).some((c) => hit.has(c.x + ',' + c.y))) W.damageEnemy(w, SPLINTER_DMG, { src: 'splinters', pierce: true });
        if (bodyOf(z) === e && !e.dead) { W.damageEnemy(e, SPLIT_DMG, { src: 'splinters' }); W.log('Splinters as long as your arm go into the stag\'s hide.', 'c-good'); }
      }, '#e0c080');
      G.addCount('stagKnotSplit');
    }
    console.log('[hollow3] stag stuck in knot', k, 'at', e.x + ',' + e.y, kn.hits === 1 ? '(cracked)' : '(split)');
    endCharge(b, e, z, 'stuck');
    if (b.phase === 1) openWallEyes(b, z);
    // phase 3: barkmites come out of the knot to tend it, unless that knot's sconce is lit (they hate lamplight)
    if (b.phase === 2) {
      const l = z.find('h3_sconce_' + k);
      if (l && l.isLit) { W.hint('Barkmites peer out of the knot and pull back from the sconce light.', 'stag:mitesno'); console.log('[hollow3] mites stayed in knot', k, '(its sconce is lit)'); }
      else {
        b.mites = MITES; dress(e, b); G.addCount('stagMites');
        W.log('Barkmites crawl out of the knot and swarm over the stag\'s back, licking its wounds.', 'c-bad');
        console.log('[hollow3]', MITES, 'barkmites came out of knot', k, 'to tend the stag');
      }
    }
  }
  // its head end: the way it faces (e.face, the way it last charged); the middle of its body counts as head
  function headSide(e, p) { const [fx, fy] = e.face || [0, 1]; return fx ? (p.x - e.x) * fx >= -1 : (p.y - e.y) * fy >= 0; }
  // the way a hook throws you: sideways if you are beside its body, else up or down
  function hookDir(e, p) { return bodyCells(e.x, e.y).some((c) => c.y === p.y) ? [Math.sign(p.x - e.x) || 1, 0] : [0, Math.sign(p.y - e.y) || 1]; }
  function hookResolve(b, e, z) {
    const p = z.player;
    if (!(nearBody(e.x, e.y, p) <= HOOK_REACH && headSide(e, p))) { W.logOnce('stag:hookmiss', 'The antlers hook the empty air where you were.', 'muted'); return; }
    const [dx, dy] = hookDir(e, p);
    W.lastKnock = null;
    const n = W.hurtPlayer(Math.max(1, Math.round(W.afterDef(HOOK_DMG) * G.rand(0.9, 1.1))), 'the Hollow Stag\'s antlers', { hit: true, by: e, knock: { dx, dy, n: HOOK_THROW } });
    G.addCount('stagHook');
    if (!(n > 0) || z.dying) return;
    if (G.knockScale() === 0) { W.logOnce('stag:hookbrass', 'The antlers bang off your helmet, and you stay on your feet.', 'muted'); return; }
    W.log('The antlers hook you and throw you across the floor.', 'c-bad');
    const k = W.lastKnock, q = z.player;
    if (k && k.stop && k.stop.tile && isKnotTile(z, q.x + dx, q.y + dy)) {
      W.log('You land against a knot, and it pins you there with its antlers.', 'c-bad');
      W.hurtPlayer(Math.max(1, Math.round(PINNED_DMG * G.rand(0.9, 1.1))), 'pinned against a knot', { hit: true, by: e });
    }
  }
  // a real charge paws twice during its tell (dust behind its hooves, 'thud'); a feint doesn't (b.aimT counts the tell)
  function pawTick(b, e, z, dt) {
    if (b.feint) return;
    const tell = b.tell || CHARGE_TELL[b.phase], t0 = b.aimT || 0; b.aimT = t0 + dt;
    for (const at of [0.15, 0.5]) if (t0 < at * tell && b.aimT >= at * tell) {
      const hx = b.dx ? e.x - b.dx * 3 : e.x, hy = b.dy ? e.y - b.dy * 3 : e.y + 2;
      for (const ox of [-2, 2]) z.float(hx + (b.dx ? 0 : ox), hy + (b.dx ? 2 : 0), ',', '#a08a6a', 0.5, true);
      z.float(e.x, e.y - 3, 'thud', '#c0b0e0', 0.4);
    }
  }
  // a feint runs half its lane, skids, and comes again at once from 90 degrees
  function feintSkid(b, e, z) {
    z.float(e.x, e.y - 3, 'skid', '#c0b0e0', 0.6);
    for (const ox of [-3, 0, 3]) z.float(e.x + ox, e.y + 2, ',', '#a08a6a', 0.6, true);
    G.addCount('stagFeint');
    W.log('The stag skids to a stop halfway and swings round at you.', 'c-bad');
    const a = aimSpot(z, null, b.dx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]);
    console.log('[hollow3] feint skid at', e.x + ',' + e.y, a ? 're-aims from ' + a.x + ',' + a.y : 'no lane from 90 degrees: it stops');
    b.feint = false;
    // no lane from 90 degrees: it slips back into the dark (a feint never leaves it standing there to be hit)
    if (!a) { b.line = null; setPose(e, 'stand'); fade(b, z, e, true); return; }
    z.remove(e);
    const e2 = manifest(b, z, a.x, a.y, 'aim');
    if (!e2) { b.st = 'stalk'; b.t = 0.5; b.hidden = false; b.light = W.light(EYES_LIGHT); return; }
    aimAt(b, z, e2, a, FEINT_TELL);
  }
  // the aim: its lane shows (squares, one of its two), the line names the side, and the charge goes when the tell ends
  function aimAt(b, z, e, a, tell) {
    b.st = 'aim'; b.dx = a.dx; b.dy = a.dy; b.k = 0; b.aimT = 0; b.tell = tell; b.feintSteps = Math.max(2, Math.floor(a.L.steps / 2));
    e.face = [a.dx, a.dy]; dress(e, b);
    const from = a.dx > 0 ? 'the left' : a.dx < 0 ? 'the right' : a.dy > 0 ? 'above' : 'below';
    b.aimN = (b.aimN || 0) + 1;
    W.log(b.aimN % 2 ? 'The stag lowers its antlers at you from ' + from + ', and the floor between you shivers.'
      : 'From ' + from + ', the stag drops its head and scrapes the floor. It\'s coming at you.', 'c-bad');
    z.float(e.x, e.y - 3, '!', STAG_COL.eyeAim, tell);
    z.telegraph(a.L.cells, tell, () => { if (bodyOf(z) === e && b.st === 'aim') { b.st = 'charge'; e.runT = 0; } }, '#b8a8ff');
    // the wake: the cells along both edges of the lane (tinted, H3 'lane'), where its shoulders and antler tips pass
    const inLane = new Set(a.L.cells.map((c) => c.x + ',' + c.y)), wake = new Map(), [px, py] = a.dx ? [0, 1] : [1, 0];
    for (const c of a.L.cells) for (const s of [-1, 1]) { const x = c.x + px * s * WAKE_W, y = c.y + py * s; const k = x + ',' + y; if (!inLane.has(k) && z.inside(x, y) && !z.tileSolid(x, y)) wake.set(k, { x, y }); if (a.dx === 0) for (let w = 1; w < WAKE_W; w++) { const x2 = c.x + s * w, k2 = x2 + ',' + c.y; if (!inLane.has(k2) && z.inside(x2, c.y) && !z.tileSolid(x2, c.y)) wake.set(k2, { x: x2, y: c.y }); } }
    b.wake = new Set(wake.keys()); b.wakeHit = false;
    z.telegraph([...wake.values()], tell, () => {}, '#9a86d8', { style: 'lane' });
  }
  function bodyAI(b, e, z, dt) {
    const p = z.player;
    if (b.st === 'aim') return;
    if (b.st === 'charge') {
      e.runT = (e.runT || 0) - dt;
      while (e.runT <= 0 && b.st === 'charge') {
        e.runT += 0.035;
        const nx = bodyCells(e.x + b.dx, e.y + b.dy);
        if (nx.some((c) => c.x === p.x && c.y === p.y)) {
          W.hurtPlayer(Math.max(1, Math.round(W.afterDef(CHARGE_DMG) * G.rand(0.9, 1.1))), 'the Hollow Stag\'s charge', { hit: true, by: e });
          W.log('The antlers catch you hard.', 'c-bad');
          // knockback x G.knockScale() (the diving helmet's `brass`: nothing knocks you over, so nothing pins you either)
          if (!z.dying) { if (G.knockScale() > 0) knockAside(b, e, z); else { W.logOnce('stag:brass', 'The antlers bang off your helmet, and you stay on your feet.', 'muted'); console.log('[hollow3] charge knockback cancelled (knockScale 0)'); } }
          endCharge(b, e, z, 'hit'); break;
        }
        const knot = nx.find((c) => KNOT_CH.has(z.tileAt(c.x, c.y).ch));
        if (knot) { crashKnot(b, e, z, knotIndex(knot.x, knot.y)); break; }
        if (b.feint && b.k >= b.feintSteps) { feintSkid(b, e, z); break; }
        if (nx.some((c) => z.tileSolid(c.x, c.y) || z.entityAt(c.x, c.y, (q) => q.solid && q !== e)) || ++b.k > 60) {
          e.stun = 0.8; e.realStun = z.t + 0.8;
          if (nx.some((c) => z.tileAt(c.x, c.y).ch === 'X')) W.logOnce('stag:stump', 'The stag crashes into what\'s left of a split knot. There\'s nothing left there to hold its antlers, and it only staggers.', 'muted');
          else W.logOnce('stag:wall', 'The stag thuds into the wall, shakes its head, and turns.', 'muted');
          endCharge(b, e, z, 'wall'); break;
        }
        e.x += b.dx; e.y += b.dy;
        // its wake: standing right at the lane's edge as it passes, its shoulder clips you aside (once a charge)
        if (!b.wakeHit && b.wake && b.wake.has(p.x + ',' + p.y) && bodyCells(e.x, e.y).some((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) <= WAKE_W)) {
          b.wakeHit = true;
          const sx = b.dx ? 0 : Math.sign(p.x - e.x) || 1, sy = b.dx ? Math.sign(p.y - e.y) || 1 : 0;
          W.hurtPlayer(Math.max(1, Math.round(W.afterDef(WAKE_DMG) * G.rand(0.9, 1.1))), 'the Hollow Stag\'s shoulder', { hit: true, by: e, knock: { dx: sx, dy: sy, n: 1 } });
          W.logOnce('stag:wake', 'You were right at the edge of its run, and its shoulder clips you as it goes past.', 'c-bad');
          G.addCount('stagWake');
        }
      }
      return;
    }
    if (b.st !== 'exposed' || e.stun > 0) { b.hookT = 0; return; }
    if (b.turnT > 0) return;   // a phase's turn moment: no attacks
    if (e.pose === 'stuck' || e.pose === 'dazed') {
      if (b.mites) { b.mites = 0; W.log('The barkmites drop off the stag and scuttle back into the wood.', 'muted'); }
      setPose(e, 'stand'); W.logOnce('stag:free', 'The stag wrenches its antlers free.', 'muted');
    }
    // hook and throw: close to its head end it tips its antlers toward you, then hooks
    b.sweepCd -= dt;
    if (b.hookT > 0) {
      if ((b.hookT -= dt) <= 0) { hookResolve(b, e, z); dress(e, b); }
    } else if (b.sweepCd <= 0 && nearBody(e.x, e.y, p) <= HOOK_REACH && headSide(e, p)) {
      b.sweepCd = HOOK_CD[b.phase]; b.hookT = HOOK_TELL[b.phase]; b.hookDir = hookDir(e, p); dress(e, b);
      z.float(e.x, e.y - 3, '!', '#ffe0a0', HOOK_TELL[b.phase]);
      W.log('The stag tips its antlers toward you.', 'c-bad');
    }
    // in lamplight it cannot fade: it backs away from the light
    if (b.lampLit && e.moveCd <= 0) {
      let best = null, bv = z.envLightAt(e.x, e.y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!fits(z, e.x + dx, e.y + dy, e)) continue;
        const v = z.envLightAt(e.x + dx, e.y + dy); if (v < bv) { bv = v; best = [dx, dy]; }
      }
      e.moveCd = 1 / W.S(e.speed);
      if (best) { e.x += best[0]; e.y += best[1]; }
    }
  }
  // you are knocked 3 cells out of its way, to one side; thrown into a knot, you are pinned against it (+PINNED_DMG)
  function knockAside(b, e, z) {
    const p = z.player, body = bodyCells(e.x, e.y), far = Math.max(1, Math.round(3 * G.knockScale()));   // the miner's knee pads halve it
    for (const [qx, qy] of [[b.dy, b.dx], [-b.dy, -b.dx]]) {
      let last = null, pinned = false;
      for (let s = 1; s <= far; s++) {
        const tx = p.x + qx * s, ty = p.y + qy * s;
        if (body.some((c) => c.x === tx && c.y === ty)) break;
        if (z.blocked(tx, ty)) { pinned = isKnotTile(z, tx, ty); break; }
        last = { x: tx, y: ty };
      }
      if (!pinned && !(last && Math.abs(last.x - p.x) + Math.abs(last.y - p.y) === far)) continue;
      if (last) W.teleport(last.x, last.y);
      if (pinned) {
        W.log('It throws you against a knot and pins you there with its antlers.', 'c-bad');
        W.hurtPlayer(Math.max(1, Math.round(PINNED_DMG * G.rand(0.9, 1.1))), 'pinned against a knot', { hit: true, by: e });
      }
      return;
    }
  }
  function endCharge(b, e, z, how) {
    b.line = null;
    if (how !== 'stuck') setPose(e, 'stand');
    if (b.phase >= 2 && how === 'wall' && !b.chained) {   // phase 3: straight into a second charge
      b.chained = true; b.hp = e.hp; b.x = e.x; b.y = e.y; z.remove(e); b.st = 'stalk'; b.t = 0.35; b.hidden = false; b.light = W.light(EYES_LIGHT); return;
    }
    b.chained = false;
    b.st = 'exposed'; b.t = how === 'stuck' ? 6 : how === 'hit' ? 2.5 : 2.2; b.sweepCd = how === 'stuck' ? 4.6 : 0.8;
  }

  G.registerEntityKind('stagbrain', {
    layer: 1,
    // nightOnly + dayDrops: by day the post-game removes it and leaves the Stag's loot (js/content/postgame.js)
    defaults: { nightOnly: true, dayDrops: [{ id: 'sunshard' }, { id: 'antler' }, { id: 'hartshorn', q: HARTSHORN }], solid: false, glyph: ' ', color: '#cfc8ff', name: 'eyes in the dark',
      desc: 'Two eyes, high up, with antlers above them.', sprite: EYES_SPRITE, spriteAnchor: ANCHOR, spriteAlways: true,
      spriteColor: (ch) => (ch === '°' ? '#e8e0ff' : ch === '●' ? STAG_COL.eyeAim : '#4a4470') },
    init(e) {
      if (G.flag('stagDead')) return false;
      e.st = 'dormant'; e.healed = 0; e.hp = STAG_HP; e.phase = 0; e.t = 0; e.pinCd = 0; e.hopT = 0; e.sweepCd = 0; e.hidden = true;
      e.knots = KNOTS.map(() => ({ hits: 0 })); e.crashed = [];   // this visit's knots (the map restores them on every visit)
      e.light = Object.assign({}, EYES_LIGHT);
    },
    onTick(b, dt, z) {
      const p = z.player;
      b.pinCd -= dt;
      if (b.st !== 'dormant') z.combatT = Math.max(z.combatT, 1);   // no regen while the Stag hunts you
      const body = bodyOf(z);
      b.lampLit = !!body && lampLitBody(z, body);
      if (b.lampLit) b.burned = true;
      if (body) {
        body.stun = Math.min(body.stun || 0, Math.max(0, (body.realStun || 0) - z.t));
        const stuck = body.pose === 'stuck';
        body.def = (b.lampLit ? (stuck ? HIDE.lampStuck : HIDE.lamp) : (stuck ? HIDE.darkStuck : HIDE.dark)) + (stuck ? b.mites || 0 : 0);
        // barkmites tending it while it is stuck: MITE_HEAL hp/s each
        if (stuck && b.mites > 0 && body.hp < STAG_HP) {
          b.miteAcc = (b.miteAcc || 0) + MITE_HEAL * b.mites * dt;
          if (b.miteAcc >= 4) { const n = Math.min(STAG_HP - body.hp, Math.floor(b.miteAcc)); b.miteAcc -= n; body.hp += n; z.float(body.x, body.y - 3, '+' + n, '#8fe08a', 0.7); }
        }
        if (b.st === 'aim') pawTick(b, body, z, dt);
        // the felling axe's `woodsman` reads this (engine W.attack): stuck in a knot, or pinned by a flash
        body.helpless = stuck ? 'stuck' : body.pose === 'dazed' && body.stun > 0 ? 'pinned' : null;
        b.hp = body.hp;
        bodyAI(b, body, z, dt);
      }
      setPhase(b, z, b.hp / STAG_HP);
      // a phase's turn moment: no new attacks (bodyAI skips the hook; a stalk doesn't aim), but an exposed Stag's own
      // clocks keep running, so the turn is never free time on top of a window
      if (b.turnT > 0) { b.turnT -= dt; if (b.st === 'stalk') return; }
      if (b.st === 'dormant') {
        if (p.y > 26) return;
        b.st = 'stalk'; b.t = 2.5; b.hopT = 0.1; b.t0 = z.t;
        G.meet('stag'); G.discover('n_stag');
        W.log('High up in the dark, two eyes open. Above them is a crown of antlers, wider than a cart.', 'c-bad');
        console.log('[hollow3] stag awake');
        return;
      }
      if (b.st === 'stalk') {
        b.t -= dt; b.hopT -= dt;
        // the dark closes its wounds while it stalks (purple +n floats over its eyes): you can't wear it down out here
        if (b.hp < STAG_HP && b.healed < DARK_HEAL_MAX && isDark(z, b.x, b.y)) {
          b.healAcc = (b.healAcc || 0) + DARK_HEAL * dt;
          if (b.healAcc >= 5) { const n = Math.min(STAG_HP - b.hp, DARK_HEAL_MAX - b.healed, Math.floor(b.healAcc)); b.healAcc -= 5; b.hp += n; b.healed += n; z.float(b.x, b.y - 2, '+' + n, '#8c86c8', 0.8);
            W.hint('The stag\'s wounds close over while it waits out in the dark.', 'stag:heal'); }
        }
        // settling: the eyes move to the lined-up spot nearest them and go red; unless you move, the charge comes from there
        if (!b.settled && b.t <= SETTLE[b.phase] && (b.settleTry = (b.settleTry || 0) - dt) <= 0) {
          b.settleTry = 0.2;   // aimSpot is a few hundred lane checks: not every frame while nothing lines up
          const q = aimSpot(z, null); if (q) { b.x = q.x; b.y = q.y; b.sdx = q.dx; b.sdy = q.dy; settle(b, true); }
        }
        if (b.hopT <= 0 && !b.settled) {
          b.hopT = 0.6 + Math.random() * 0.4;
          if (!isDark(z, b.x, b.y) || !fits(z, b.x, b.y) || Math.random() < 0.5) { const s = darkSpot(z, W.S(5), W.S(11)); if (s) { b.x = s.x; b.y = s.y; } }
          b.hidden = false; if (!b.light) b.light = W.light(EYES_LIGHT);
        }
        if (b.t <= 0) {
          const a = aimSpot(z, b);
          if (!a) { b.t = 0.4; b.misses = (b.misses || 0) + 1; if (b.misses < 6) return; }
          b.misses = 0;
          if (!a) {
            settle(b, false);
            // nowhere dark to run at you from: it only comes at you along lanes, so it drinks the sconce nearest you
            // from where it waits (bot finding: standing in sconce light with no lane open made it step out beside
            // you into the light, a free trade window). With no sconce lit (you hug a corner) it keeps stalking in the
            // dark and heals until you step into a lane (52 4.2: the corner is a stalemate the Stag wins; it used to step
            // out next to you, a free window for a player standing where no lane fits).
            const litS = z.entities.filter((l) => l.kind === 'lamp' && l.isLit && l.id.startsWith('h3_sconce'));
            if (litS.length) {
              litS.sort((q, r) => dist(q, p) - dist(r, p));
              snuffLamp(z, litS[0], true);
              W.log('The stag can\'t find a way at you through the light, so its eyes fix on a sconce, and the sconce goes out.', 'c-bad');
              b.t = 0.6; return;
            }
            b.t = 0.8; b.healed = Math.min(b.healed, DARK_HEAL_MAX / 2);   // it keeps healing while it waits for you
            console.log('[hollow3] no lane to the player and no lit sconce: it waits in the dark (hp ' + b.hp + ')');
            W.logOnce('stag:wait', 'The stag\'s eyes wait out in the dark, and its wounds close.', 'c-bad');
            return;
          }
          const e = manifest(b, z, a.x, a.y, 'aim');
          if (!e) return;
          // from 60% one charge in FEINT_EVERY is a feint (never two in a row): no pawing, and it stops halfway
          b.feint = b.phase >= 1 && !b.lastFeint && Math.random() < 1 / FEINT_EVERY; b.lastFeint = b.feint;
          if (b.feint) console.log('[hollow3] this charge is a feint');
          aimAt(b, z, e, a, CHARGE_TELL[b.phase]);
        }
        return;
      }
      if (b.st === 'exposed') {
        if (!body) { b.st = 'stalk'; b.t = 2; b.hidden = false; b.light = W.light(EYES_LIGHT); return; }
        b.t -= dt;
        // held in sconce light it can't slip away; but it won't stay there long: it drinks the light that holds it
        if (b.lampLit && !(body.stun > 0)) {
          b.heldT = (b.heldT || 0) + dt;
          if (b.heldT > LAMP_HOLD) { b.heldT = 0; snuffNearest(z, body); fade(b, z, body, true); return; }
        }
        if (b.t <= 0 && !(body.stun > 0)) {
          if (b.lampLit) W.hint('The stag stands in the lamplight, blinking. It can\'t slip away while the light is on it.', 'stag:lamplight');
          else { b.heldT = 0; fade(b, z, body); }
        }
      }
    },
  });
  // the bellow's eyes (phase 2): a pair of eyes in the hall wall that never blinks, the wood's own tell for real eyes
  // (amber, red with `redeye` or the hag stone's look, as in the forest). WALL_EYES_DELAY after they open, two wolfshades come out.
  const WALL_EYE_COL = '#ffa040', WALL_EYE_RED = '#ff2a2a';
  // `redeye` (the red glass, carried) or looking through the hag stone (W.looking), as in the wood
  const redGlass = () => G.hasAbility('redeye') || W.looking();
  G.registerEntityKind('stageyes', {
    layer: 1,
    defaults: { glyph: '°', sprite: ['°°'], spriteAnchor: { x: 0, y: 0 }, color: WALL_EYE_COL, solid: false, name: 'eyes in the wall',
      desc: 'A pair of eyes in the wall of the hall, looking at you. They don\'t blink.' },
    init(e) { e.t = WALL_EYES_DELAY; e._glass = null; },
    onTick(e, dt, z) {
      const glass = redGlass();
      if (glass !== e._glass) {
        e._glass = glass; e.color = glass ? WALL_EYE_RED : WALL_EYE_COL; e._rgb = W.rgb(e.color);
        e.light = W.light(glass ? { radius: 0.8, color: '#ff2020', intensity: 0.45, flicker: 0 } : { radius: 0.6, color: '#ff8a40', intensity: 0.25, flicker: 0 });
        e.name = glass ? 'red eyes in the wall' : 'eyes in the wall';
      }
      e.t -= dt;
      if (e.t <= 0) wallEyesOut(z, e, false);
    },
  });
  // shelf fungus on the knots: a faint glow, so the knots still show when every sconce is out
  G.registerEntityKind('h3fungus', {
    layer: 1,
    defaults: { glyph: '"', color: '#7ad0b0', solid: false, name: 'shelf fungus', desc: 'Pale shelf fungus on the side of the knot, giving off a faint green light.',
      light: { radius: 1, color: '#7ad0b0', intensity: 0.22, flicker: 0.05 } },
  });
  G.on('flash', (z) => {
    if (!z || z.id !== 'hollow3') return;
    const b = brainOf(z); if (!b || b.st === 'dormant') return;
    const inF = (x, y) => W.inFlash(x, y, z);   // a beam (the funnel) is not a circle
    for (const ey of z.entities.slice()) if (ey.kind === 'stageyes' && !ey.dead && (inF(ey.x, ey.y) || inF(ey.x + 1, ey.y))) wallEyesOut(z, ey, true);
    const body = bodyOf(z);
    // barkmites on its back scatter from a flash, onto you if you are close
    if (b.mites > 0 && body && inF(body.x, body.y)) {
      const n = Math.min(W.ITCH_MAX, b.mites); b.mites = 0; dress(body, b);
      if (nearBody(body.x, body.y, z.player) <= W.S(MITE_SPILL)) { W.status.add('itch', { stacks: n, src: 'barkmites' }); W.log('The flash scatters the barkmites off the stag, and some of them land on you.', 'c-bad'); }
      else W.log('The flash scatters the barkmites off the stag.', 'c-good');
      console.log('[hollow3] flash scattered the stag\'s mites');
    }
    if ((b.st === 'aim' || b.st === 'charge') && body && inF(body.x, body.y)) {
      z.telegraphs.length = 0;
      setPose(body, 'stand'); body.stun = 1.2; body.realStun = z.t + 1.2; b.chained = false; b.feint = false;
      b.st = 'exposed'; b.t = 3; b.sweepCd = 1.6;
      W.log('The flash catches the stag mid-stride, and it stops dead, dazzled.', 'c-good');
      console.log('[hollow3] flash stopped a charge');
      return;
    }
    if (b.st !== 'stalk' || !inF(b.x, b.y)) return;
    if (b.pinCd > 0) { W.logOnce('stag:learned', 'The stag has learned, and shuts its eyes against the flash. Give it a moment to forget.', 'muted'); return; }
    const spot = fits(z, b.x, b.y) ? b : darkSpot(z, 2, W.S(10));
    if (!spot) return;
    const e = manifest(b, z, spot.x, spot.y, 'dazed'); if (!e) return;
    e.face = [0, Math.sign(z.player.y - e.y) || 1]; dress(e, b);   // pinned, it faces you
    b.pins = (b.pins || 0) + 1; b.pinCd = 4 + 4 * b.pins; b.st = 'exposed'; b.t = 3.5; b.sweepCd = 2.8;
    e.stun = 2.5; e.realStun = z.t + 2.5;
    const st = G.stats();
    W.damageEnemy(e, 6 + st.atk + 2 * (st.light || 0), { src: 'flash' });
    W.log('The flash pins the stag where it stands, dazzled!', 'c-good');
    console.log('[hollow3] flash pinned the stag');
  });

  G.registerZone({
    id: 'hollow3', name: 'the hollow tree: the crown', scale: 2, music: 'hollow-tree', ambient: 0, legend: LEGEND, map: K3.rows(),
    spawn: { x: A.cx, y: 28 }, entries: { bottom: { x: A.cx, y: 28 } },
    onFrame: mitesOnYou,
    entities: [
      ...exits3('h3_down', A.cx, 30, { to: 'hollow2', at: 'top', glyph: '<', color: '#d0b080', name: 'the ladder down' }),
      { kind: 'thing', id: 'h3_knothole', x: A.cx, y: 1, glyph: '⊙', verb: 'look through', color: '#8ab0e0', name: 'a knothole', desc: () => G.flag('dawn') && G.sky.sunUp() ? 'A hole in the bark, about eye-sized. Cold air comes through it, and daylight.' : 'A hole in the bark, about eye-sized. Cold air comes through it, and a little starlight.',
        light: { radius: 1.5, color: '#8ab0e0', intensity: 0.35, flicker: 0.05 }, onBump: stagLookout },
      ...SCONCES.map(([x, y], k) => ({ kind: 'lamp', id: 'h3_sconce_' + k, x, y, cost: 40, radius: 6, fightLight: true, intensity: 1.5, name: 'a sconce of resin', lightColor: '#ffb050',
        prompt: 'A sconce of old resin, cold. The knot of wood beside it is covered in scrapes.\nLight it with 40 fireflies?', litMsg: 'The sconce flares amber and lights up the knot of wood beside it.' })),
      { kind: 'stagbrain', id: 'stagbrain', x: A.cx, y: 6 },
      { kind: 'thing', id: 'h3_oldknot', x: OLD_KNOT[0], y: OLD_KNOT[1], glyph: 'y', color: '#d8d0ff', name: 'a split knot',
        desc: 'A knot of living wood, split clean down the middle. A broken tine is still stuck in the crack.' },
      ...KNOTS.flatMap(([x, y], k) => [{ kind: 'h3fungus', id: 'h3_fungus_' + k + 'a', x: x - 1, y: y - 1 }, { kind: 'h3fungus', id: 'h3_fungus_' + k + 'b', x: x + 2, y: y + 1 }]),
      { kind: 'thing', id: 'h3_rain', x: RAIN_AT.x, y: RAIN_AT.y, glyph: 'u', color: '#9ab8e0', name: 'rainwater in the bark', verb: (e) => (e.drunk ? null : 'drink'),
        desc: (e) => (e.drunk ? 'A hollow in the bark, empty now.' : 'A hollow in the bark by the wall, full of rainwater that ran down the inside of the tree.'),
        light: { radius: 1, color: '#9ab8e0', intensity: 0.3, flicker: 0.05 }, onBump: drinkRain },
      { kind: 'pickup', id: 'h3_penny', x: A.cx + 3, y: 2, item: 'penny', glyph: '¢', color: '#7ab08a', name: 'something green under the knothole',
        text: 'Someone has pushed a green old penny into the bark beside the knothole and left it there.' },
    ],
    onEnter(z) {
      z.t0key = 'k' + Math.random();   // invalidates the sconces' cached sight sets for this visit
      z.ambient = G.flag('dawn') ? 0.6 : G.flag('stagDead') ? 0.2 : 0;
      if (!G.flag('stagDead') && !G.flag('crownArrived')) { G.setFlag('crownArrived'); W.log('This is the top of the tree, a wide dark hall with a ceiling of branches and knots of living wood standing in it like pillars.', 'muted'); }
    },
  });
})();
