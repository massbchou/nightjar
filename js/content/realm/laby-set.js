// The labyrinth and the minotaur (64, parts 2 and 3): what comes home from it, and calling him back. Design: 60-realm-spec.md and
// 71-realm-build.md, section 6. Maze horn: bulls (their `drops`, laby-life.js). The nose ring: the beetle's nest, loose. His axe: his first win.
(function () {
  const G = window.G, W = G.world, RL = G.realm, LB = RL.laby, AS = W.CELL_ASPECT, I = G.registerItem, meta = (cat, s) => ({ cat, art: s.replace(/^\n/, '') });
  I({ id: 'keypick', name: 'a key-shaped pick', slot: null, color: '#e8d48a', desc: 'A pick with a head cut like a key, in square turns. It goes through any wall that has the same pattern on it.', carried: true,
    meta: { cat: 'carried', art: [' ┌┬┐      ', '┌┘╞╧╕     ', '└─┘  ╲    ', '      ╲   ', '       ╲  ', '        ╲ '].join('\n') } });
  I({ id: 'labywafer', name: 'a dry wafer', plural: 'dry wafers', heal: 90, color: '#d8c090', desc: 'It keeps for ever, which is just as well. You can eat it walking.', meta: { cat: 'food', art: [' .-------. ', ' |. . . .| ', ' | . . . | ', ' |. . . .| ', ' \'-------\' '].join('\n') } });

  // ================================================================ maze horn: bulls leave it, one in three (LB.shed, from their onDeath)
  I({ id: 'labyhorn', name: 'maze horn', plural: 'pieces of maze horn', color: '#e4d6ae', desc: 'A bull\'s horn, broken off square. It has grown with corners in it.', meta: meta('ingredients', `
   __
  |  |__
  |__   |
     |  |__
     |_____>`) });

  // ================================================================ the horn cup: food you have no room for stays on top, till it's knocked off
  I({ id: 'labycup', name: 'a horn cup', color: '#d8c698', carried: true, desc: 'Junior turned it on the lathe, and it still has one corner. Food you\'ve no room for stays on top of your health, up to a fifth of it, until something knocks it off.', meta: meta('carried', `
   .-----.
   |~ ~ ~|
   |     |_
    \\   __|
     '-'`) });
  const cup = () => G.zoneData('tw_realm').labycup || 0, full = () => Math.round(G.stats().maxHp / 5);
  G.on('ate', (id) => {
    if (!G.qty('labycup')) return; const heal = G.item(id).heal || 0, over = Math.round(G.state.hp + heal - G.stats().maxHp); if (over <= 0) return;
    const was = cup(), now = G.zoneData('tw_realm').labycup = Math.min(full(), was + over); if (now === was) return;
    if (W.zone) W.zone.float(W.zone.player.x, W.zone.player.y - 1, '+' + (now - was) + ' on top', '#ffe9a0', 1.2); console.log('[laby] the horn cup holds', now);
  });
  G.on('playerHurt', (info) => {
    const n = Math.min(cup(), info.amount); if (n <= 0) return; G.zoneData('tw_realm').labycup = cup() - n; info.amount -= n;
    if (W.zone) W.zone.float(W.zone.player.x + 2, W.zone.player.y - 1, '-' + n + ' off the top', '#ffe9a0', 0.9); console.log('[laby] the horn cup took', n, 'left', cup());
  });
  G.addStock('junior', [{ id: 'labycup', verb: 'have turned', if: () => G.qty('labycup') < 1 && (RL.dead('minotaur') || G.qty('labyhorn') > 0), cost: () => RL.costFor('laby', 'thing', { labyhorn: 4 }), line: 'It came out with a corner in it. I sanded for an hour, and now it\'s a smooth corner.' }]);

  // ================================================================ his axe: the longer the straight run you've just had, the harder it lands, up to double, and on through to whoever is behind
  G.ABILITIES.labyrun = 'the longer the straight run you have just had, the harder the blow, up to double, and it goes on through to what is behind (js/content/realm/laby-set.js; the minotaur\'s axe)';
  RL.gear({ id: 'labyaxe', name: 'the minotaur\'s axe', color: '#dfe6f4', ability: 'labyrun', third: 'half the run is enough', does: 'the longer the straight run you\'ve just had, the harder the blow, up to double, and it goes on through to whoever is behind', desc: 'It\'s as long as you are. There\'s onion on the edge.', meta: meta('gear', `
   /\\   /\\
  (  |_|  )
  (  |_|  )
   \\/ | \\/
      |
      |`) });
  const run = { dx: 0, dy: 0, n: 0, t: -9, x: 0, y: 0 }, LONG = 34;   // columns of straight run for a doubled blow
  G.on('step', (z, x, y) => {
    if (!G.hasAbility('labyrun')) return; const dx = Math.sign(x - run.x), dy = Math.sign(y - run.y), near = Math.abs(x - run.x) <= 2 && Math.abs(y - run.y) <= 2;
    run.n = near && dx === run.dx && dy === run.dy && z.t - run.t < 0.25 ? run.n + (dy ? AS : 1) : 0; run.dx = dx; run.dy = dy; run.x = x; run.y = y; run.t = z.t;
  });
  G.on('meleeHit', (info) => {
    const z = info.z, k = z.t - run.t < 0.5 ? Math.min(1, run.n / (G.grades.of('labyaxe') >= 3 ? LONG / 2 : LONG)) : 0; run.hit = 0; if (!G.hasAbility('labyrun') || k < 0.25) return;
    run.hit = k; RL.times(info, 1 + k); W.fx.bits(z, info.at.x, info.at.y, { n: 6 + Math.round(10 * k), glyphs: '/\\─*', colors: ['#f4f8ff', '#cfd8f0'], speed: 30, life: 0.3, up: 2 });
  });
  G.on('meleeDealt', (d) => {
    const k = run.hit; run.hit = 0; run.n = 0; if (!k || !G.hasAbility('labyrun')) return; const z = d.z, p = z.player, L = Math.hypot(run.dx, run.dy * AS) || 1, ux = run.dx / L, uy = run.dy * AS / L;
    for (const q of z.entities.filter((e) => e.kind === 'enemy' && e !== d.e && !e.dead && !e.hidden && !e.boss)) { const x = q.x - p.x, y = (q.y - p.y) * AS, on = x * ux + y * uy; if (on > 0 && on < 16 && Math.abs(x * uy - y * ux) < 4) W.damageEnemy(q, d.dealt * 0.6, { src: 'gear' }); }
    console.log('[laby] his axe, after a run:', (1 + k).toFixed(2));
  });

  // ================================================================ the nose ring: an ordinary creature that runs or leaps at you goes a little past, and is a moment turning round
  G.ABILITIES.labypast = 'an ordinary creature that runs or leaps at you goes a little past, and is a moment turning round. Never a yeti (js/content/realm/laby-set.js; the nose ring)';
  RL.gear({ id: 'labyring', name: 'a nose ring, too small', color: '#e8c860', ability: 'labypast', does: 'an ordinary creature that runs or leaps at you goes a little past, and is a moment turning round', desc: 'Brass, for a calf. He must have been very proud of it.', meta: meta('gear', `
    .--.
   /    \\
  |      |
   \\    /
    '()'`) });
  // told by how it moves, so it works on anything that rushes: faster than a run at you (30 columns a second), and then it stops beside you
  G.on('worldframe', (z, dt) => {
    if (!z || !G.hasAbility('labypast') || z.dying || !(dt > 0)) return; const p = z.player;
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.dead || e.boss || e.hidden || /yeti/.test(e.enemy)) continue; const q = e._past || (e._past = { x: e.x, y: e.y, v: 0, u: 0, w: 0, t: -9 }), dx = e.x - q.x, dy = (e.y - q.y) * AS, step = Math.hypot(dx, dy); q.x = e.x; q.y = e.y; if (step > 20) { q.v = 0; continue; }
      const was = q.v; q.v += (step / dt - q.v) * Math.min(1, dt * 12); if (step) { q.u = dx / step; q.w = dy / step; } const far = Math.hypot(p.x - e.x, (p.y - e.y) * AS), at = q.u * (p.x - e.x) + q.w * (p.y - e.y) * AS > 0; if (was > 30 && at && far < 40) q.t = z.t;
      if (q.v < 12 && z.t - q.t < 0.6 && far < 16 && !(e.stun > 0)) { q.t = -9; let n = 0; for (; n < 5; n++) { const X = e.x + Math.round(q.u), Y = e.y + (Math.abs(q.w) > 0.6 && n % 2 ? Math.sign(q.w) : 0); if (!z.inside(X, Y) || z.tileSolid(X, Y) || (X === p.x && Y === p.y) || z.entityAt(X, Y, (o) => o.solid && o !== e)) break; e.x = X; e.y = Y; if (e.fx != null) { e.fx = X; e.fy = Y; } } W.daze(e, 0.9); z.float(e.x, e.y - 2, 'past!', '#e8c860', 0.8); console.log('[laby] the nose ring:', e.enemy, 'goes', n, 'past'); }
    }
  });

  // ================================================================ from calling him back: red hide, shoe nails, dregs of the stew, and two that only hang about
  I({ id: 'labyhide', name: 'red hide', plural: 'pieces of red hide', color: '#c05a44', desc: 'It has a white patch on it, and one small mushroom that won\'t come off.', meta: meta('ingredients', `
  .-~~~-._
 (  .--.  )
  ) (__) (
 (___,-.__)`) });
  I({ id: 'labynail', name: 'a shoe nail', plural: 'shoe nails', color: '#c8d0dc', desc: 'As long as your hand, and square. He goes through a lot of them, and through a lot of everything.', meta: meta('ingredients', `
  ___
 [___]
   |
   |
   V`) });
  I({ id: 'labydregs', name: 'dregs of the stew', plural: 'jars of dregs', color: '#d84a3a', desc: 'What was stuck to the bottom of the pot. (use it: for one fight, the less health you have left, the harder you hit)', meta: meta('ingredients', `
   .---.
   |___|
  /~ o ~\\
 (  o  ° )
  '-----'`), use() {
    const z = W.zone; if (!z || z.dying) return void G.ui.toast('Not here.'); if (dregs) return void G.ui.toast('Your mouth is still on fire from the last lot.'); if (!G.take('labydregs', 1)) return; dregs = { z, t: z.t, seen: z.t }; W.log('It takes the roof of your mouth off. Everything goes red round the edges, and stays red.', 'c-magic'); if (LB.fx) LB.fx.red(z); console.log('[laby] dregs');
  } });
  let dregs = null;
  G.on('meleeHit', (info) => { if (!dregs || dregs.z !== info.z) return; const k = 1 - Math.max(0, Math.min(1, G.state.hp / G.stats().maxHp)); if (k > 0.05) RL.times(info, 1 + k); });
  G.on('worldframe', (z) => { if (!dregs) return; if (z !== dregs.z || z.dying) { dregs = null; return; } if (G.inCombat) dregs.seen = z.t; if (z.t - dregs.seen > 12) { dregs = null; W.log('Your mouth stops burning.', 'muted'); console.log('[laby] dregs over'); } });
  I({ id: 'labyapron', name: 'his other apron', color: '#e8e0d0', desc: 'It says KISS THE COOK, and under that, in pencil, NOT WHILE HE IS HOLDING THAT.', meta: meta('keepsakes', `
   .-----.
   |     |
 --|     |--
  /  KISS \\
 | THE COOK|
 |_________|`) });
  I({ id: 'labymat', name: 'a doormat', color: '#a8865a', desc: 'WIPE, it says. It\'s on the ground outside Mr Thole\'s now, and everybody does.', meta: meta('keepsakes', `
 ,,,,,,,,,,,,,
 |  W I P E  |
 ''''''''''''' `) });
  const TWL = G.twilight;

  RL.rematch({ boss: 'minotaur', key: 'laby', zone: 'tw_laby2', name: 'the minotaur', drops: { armour: 'labyhide', weapon: 'labynail', rare: 'labydregs', oneoffs: ['labyapron', 'labymat'] },
    rounds: { 1: { name: 'he has a pick as well', setup: (e) => { e.pickaxe = true; } } } });
  // his horn, on a nail by the way you come in, on both floors, from the first win on. Blow it, and he's at his pot again and his ground is whole
  G.registerEntityKind('labyhorncall', { layer: 2, remember: true, verb: () => 'blow it', defaults: { solid: true, glyph: 'J', color: '#efe2bd', name: 'a horn on a nail', desc: 'It\'s one of his. It was broken off square.' },
    onBump(e, z) { RL.call('minotaur', { text: 'It came off in your fight, and somebody has bored a hole in the thin end. If you blew it down here, it\'d go into every lane there is.', label: 'blow it', no: 'leave it on the nail', onCall: () => { W.log('It\'s the lowest note you\'ve ever heard. A long way down somebody puts a lid back on a pot.', 'c-bad'); G.enterZone(z.id); } }); } });
  LB.hornCall = (z) => { if (!RL.dead('minotaur') || RL.standing('minotaur') || z.find('laby_horn')) return; const c = window.LABY.mid(z.lb.m.first); z.spawn({ kind: 'labyhorncall', id: 'laby_horn', x: c.x + 5, y: c.y - 2, sprite: ['\\\\_ ', ' \\_>'], spriteAnchor: { x: 1, y: 1 }, footprint: true, light: { radius: 3, color: '#ffe0a0', intensity: 0.7, flicker: 0.1 } }); };

  // ================================================================ who does what with it, and what the log wants
  G.addStock('brannoch', RL.gradeStock('labyaxe'));
  const arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => G.registerWant(Object.assign({ who }, arts[who], o)), nar = (text) => ({ who: '', text });
  want('thole', { id: 'laby_thole', plain: true, order: 48, if: () => G.qty('labyhorn') > 0 || RL.dead('minotaur'), need: { items: { labyhorn: 2 } }, label: 'give him two pieces of maze horn', asking: 'ask him again, louder', short: 'something louder to hear with',
    ask: ['Sorting? I\'ve done the sorting.', 'It\'s the ears. I\'ve four of them, and they\'re all the same one. If I\'d something with a big end and a little end, and a few corners in it to slow the words down.'],
    thanks: [nar('He puts one in each of the top two and turns round to face you.'), 'Say something. ...No, just the once. I heard it the first time.', 'So THAT\'S what you\'re called.'] });
  want('clement', { id: 'laby_clement', plain: true, order: 52, if: () => RL.dead('minotaur'), need: {}, free: true, label: 'draw him the way through', asking: 'draw him the way through', short: 'the plans of a maze built by somebody who can\'t garden', ask: [],
    thanks: ['Is that a hedge? No. Brick. Well, you don\'t have to water it.', nar('He turns it round, and round again, and holds it up to the lamp.'), 'There\'s nothing growing in it at all. And he cooked, you say. You\'d think he\'d want a bit of parsley.'] });
  RL.CARDLABY = RL.card({ boss: 'minotaur', torn: 'torn', text: 'For Him Downstairs.\n\nThere is a line left for the answer. It says, very neatly: I eat at home.' });
  const NOTE = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  NOTE('n_labybulls', 'creatures', 'bulls with trousers', 'They run in a straight line and stop at the next wall, or the one after. A whole herd goes round sometimes. If I stand against the wall it goes by, and nobody can hear a thing for a bit after that.');
  G.registerNote({ id: 'n_labyhim', cat: 'creatures', title: 'the minotaur', get text() { return G.state && RL.dead('minotaur') ? 'He\'s lying outside in the reeds, looking at the sky. He hadn\'t seen it for years. The stew was very good.' : 'He lives in the middle of the lower floor, and he cooks. He can\'t see far. He can hear me put a foot down two lanes away, and walls are nothing to him.'; } });
  G.on('zone', (id) => { if (id === 'tw_laby1') G.discover('n_labybulls'); if (id === 'tw_laby2') G.discover('n_labyhim'); });
  TWL.logEnter.push((z) => { if (!G.has('labymat') || z.find('laby_mat')) return; const Q = TWL.log; z.spawn({ kind: 'thing', id: 'laby_mat', x: 84, y: Math.round(Q.MY - Q.half(84)) + 3, solid: false, layer: 1, glyph: '=', color: '#c8a070', sprite: [',,,,,,,,,', '| WIPE  |', "'''''''''"], spriteAnchor: { x: 4, y: 1 }, footprint: true, name: 'a doormat', desc: 'WIPE.' }); });
})();
