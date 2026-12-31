// The dark tower and the ur-ghast (63): what comes home from it: materials, gear, wants, stock, bough, rematch, notes, the card and
// the brown plate. Which piece does what is decided in 71, section 6 (it wins over 63 where they differ); numbers and prices come
// from REALM_ANCHORS. The fight itself is tower-boss.js, which reads the rematch's rounds off the creature (e.pairs, e.more).
(function () {
  const W = G.world, RL = G.realm, DT = G.dtower, TWL = G.twilight, fx = W.fx, AS = W.CELL_ASPECT, I = G.registerItem, NB = '\u00a0', hash = (a, b, c = 0) => fx.hash(a, b, c);
  const log = (...a) => console.log('[tower]', ...a), art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), worn = (id) => Object.values(G.state.equip).includes(id), D2 = (a, b) => W.screenDist(a.x - b.x, a.y - b.y);
  const foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden && !e.gone, ordinary = (e) => foe(e) && !e.boss && !e.rlBoss, dead = () => RL.dead('urghast'), met = (id) => G.wants.met(id) > 0;

  // ================================================================ materials
  I({ id: 'towerwood', name: 'borer wood', plural: 'pieces of borer wood', color: '#d8b080', desc: 'A plank that borers have drilled full of small round holes. It\'s half the weight of an ordinary plank, but just as strong.', meta: art('ingredients', `
   .--------------.
  / o  . o  o .  /|
 /  . o  . o  o / /
 '-------------' /
 '-------------'`) });
  I({ id: 'towerhide', name: 'white hide', plural: 'pieces of white hide', color: '#f0eadc', desc: 'A piece of the weeping thing\'s hide. It\'s as thin as a sheet, but it\'s so tough that it has bent three of Tansy\'s needles. (Tansy can use these on a coat)', meta: art('ingredients', `
    ___.-~-.___
   (    '      )
    )  .    ' (
   (  '   .    )
    '-~.___.~-'`) });
  I({ id: 'towerhook', name: 'a feeler\'s hook', plural: 'feelers\' hooks', color: '#e8e0d0', desc: 'The very tip of a feeler, curled up tight. It opens a little if you put your finger near it. (Tansy can use these on a chain)', meta: art('ingredients', `
      __
     /  \\
    |    |
    |   _/
    |
   _|
  (_)`) });
  I({ id: 'towerdrop', name: 'a tear that never dries', color: '#bcdcff', desc: 'One of the weeping thing\'s tears, as big as an egg. It wobbles when you walk, but it never spills.', meta: art('keepsakes', `
       .
      / \\
     /   \\
    |  '  |
    | (   |
     '._.'`) });

  // ================================================================ what you wear
  Object.assign(G.ABILITIES, { wound: 'every blow you take winds the coat up, and your next blow lets it go (js/content/realm/tower-set.js; the winding coat)', raintear: 'under a quarter, it rains on whatever is beside you, once a fight (js/content/realm/tower-set.js; the tear on a chain)' });
  RL.gear({ id: 'towercoat', name: 'the winding coat', ability: 'wound', color: '#d8b080', does: 'blows you take are saved up and added to your next hit', third: 'half of what it lets go stays wound for the blow after', desc: 'A coat of thin borer-wood slats, laid like roof tiles over a spring. It ticks when you\'ve been hit.', meta: art('gear', `
     .--.   .--.
    /|==|\\_/|==|\\
   / |==| @ |==| \\
   \\_|==| @ |==|_/
     |==| @ |==|
     |==|___|==|`) });
  RL.gear({ id: 'towertear', name: 'the tear on a chain', ability: 'raintear', color: '#bcdcff', does: 'under a quarter health, it rains hard on everything beside you for four seconds. Once a fight', third: 'the rain lasts seven seconds', desc: 'The weeping thing\'s tear, with a cap on it so that Tansy could hang it on a chain. She says to keep it off silk.', meta: art('gear', `
   o-o-o   o-o-o
        o-o
         |
        /_\\
       ( ' )
        '-'`) });
  const S = { wind: 0, rain: 0, rained: false, spot: null, n: 0, up: [], fallen: false, wet: 0, lay: null, mine: null }, third = (id) => G.grades.of(id) >= 3;
  G.on('load', () => Object.assign(S, { wind: 0, rain: 0, rained: false, spot: null, n: 0, up: [], fallen: false, lay: null, mine: null })); G.on('rested', () => { S.wind = 0; S.fallen = false; });
  G.on('playerHurt', (info) => {
    const z = W.zone; if (!info.hit || !(info.amount > 0) || !z) return; const max = G.stats().maxHp;
    if (worn('towercoat')) { S.wind = Math.min(max, S.wind + info.amount); log('coat wound to', Math.round(S.wind)); }
    const left = G.state.hp - info.amount; if (worn('towertear') && !S.rained && left > 0 && left < max / 4) { S.rained = true; S.rain = third('towertear') ? 7 : 4; W.log('The tear on your chain tips over, and it starts to rain.', 'c-good'); log('the tear rains'); }
  });
  G.on('meleeDealt', ({ e, z }) => {
    if (!worn('towercoat') || S.wind < 1) return; const n = Math.round(S.wind); S.wind = third('towercoat') && n > 8 ? n / 2 : 0; const p = z.player; log('the coat lets go', n);
    fx.add(z, { life: 0.4, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + k * 5, r = 2 + k * 9; pen.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r / AS, '=', [255, 220 - 90 * k, 150 - 90 * k]); } } }); fx.shake(z, 3, 0.15); z.float(p.x, p.y - 2, 'twang', '#f0d090', 0.6);
    if (!e.dead) W.damageEnemy(e, n, { src: 'melee', at: { x: e.x, y: e.y } });
  });
  function rain(z, dt) {
    if (!(z.combatT > 0) && S.rain <= 0) S.rained = false; if (S.rain <= 0) return; S.rain -= dt; S.wet -= dt; if (S.wet > 0) return; S.wet = 0.5; const p = z.player, n = Math.max(1, Math.round(G.stats().atk * 0.45));
    for (const e of z.entities.slice()) if (foe(e) && (D2(e, p) < 13 || (e.sprite && W.spriteCells(e).some((c) => D2(c, p) < 11)))) W.damageEnemy(e, n, { src: 'spell', at: { x: e.x, y: e.y } });
  }

  // ================================================================ what you carry
  // THE POCKET BUILDER. One bridge, from firm ground to firm ground, the way you face: eight planks of three columns, taken up once you're over.
  // A zone where it must not work (63, "What it's not for") sets def.noPlanks
  const GAP = /water|sea|pool|mere|lake|river|brook|stream|pond|hole|way down|chasm|drop|gap/i, FIRE = /lava|fire|burning|cinder|ember/i, PL = '╫';
  const gap = (z, x, y) => { if (!z.inside(x, y)) return false; const t = z.tileAt(x, y), n = t.name || ''; if (t.seeBelow) return true; const hard = z.tileSolid(x, y, z.player); return hard ? !z.opaqueAt(x, y) && (GAP.test(n) || FIRE.test(n)) : FIRE.test(n); };
  const firm = (z, x, y) => z.inside(x, y) && !gap(z, x, y) && !z.tileSolid(x, y, z.player) && !z.entityAt(x, y, (e) => e.solid);
  function bridge(z, dx, dy) {
    const p = z.player; if (S.lay) { takeUp(z); return true; } if (z.def.noPlanks) { W.log('The box ticks for a moment and stops.', 'muted'); return false; }
    if (!dx && !dy) return false; if (dx) dy = 0; const max = dx ? 24 : 13; let a = 1; while (a < 3 && firm(z, p.x + dx * a, p.y + dy * a)) a++; let b = a; while (b - a <= max && gap(z, p.x + dx * b, p.y + dy * b)) b++;
    if (b === a) { z.float(p.x, p.y - 1, 'nothing to cross', '#d8c8a8', 0.8); return false; } if (b - a > max || !firm(z, p.x + dx * b, p.y + dy * b)) { W.log('The box pushes a plank out, feels about for the other side, and pulls the plank in again.', 'muted'); return false; }
    if (!z.def.legend) z.def.legend = {}; z.def.legend[PL] = z.def.legend[PL] || { tile: '_', glyph: '=', color: ['#c8a070', '#b89060'], bg: ['#4a3424'], name: 'a plank', desc: 'A plank out of your pocket builder.' };
    const cells = []; let hot = false; for (let i = a; i < b; i++) for (let s = dx ? -1 : -2; s <= (dx ? 1 : 2); s++) { const x = p.x + dx * i + (dy ? s : 0), y = p.y + dy * i + (dx ? s : 0); if (!gap(z, x, y)) continue; hot = hot || FIRE.test(z.tileAt(x, y).name || ''); cells.push({ x, y, at: (i - a) * (dx ? 0.03 : 0.055), was: z.cells[y * z.w + x] }); }
    S.lay = { z, cells, t: 0, far: [p.x + dx * b, p.y + dy * b], from: [p.x, p.y], dx, dy, hot, on: false }; log('pocket bridge', cells.length, 'cells', hot ? 'over fire' : ''); return true;
  }
  function takeUp(z) {
    const L = S.lay; S.lay = null; if (!L || L.z !== z) return; for (const c of L.cells) if (c.down) z.cells[c.y * z.w + c.x] = c.was; z.invalidate(); fx.bits(z, L.far[0], L.far[1], { n: 8, glyphs: '=-', colors: ['#c8a070'], speed: 10, life: 0.4 }); const p = z.player; if (!L.cells.some((c) => c.x === p.x && c.y === p.y)) return;
    const at = RL.freeNear(z, L.from[0], L.from[1]); if (at) W.teleport(at.x, at.y); W.log('The planks give way under you, and you scramble back the way you came.', 'c-bad'); if (L.hot) RL.hurt(z, { raw: RL.T.raw('tower', 'light'), name: 'the fire', hazard: true });
  }
  function layFrame(z, dt) {
    const L = S.lay; if (!L) return; if (L.z !== z) { S.lay = null; return; } L.t += dt; let did = false; for (const c of L.cells) if (!c.down && c.at <= L.t) { c.down = true; z.cells[c.y * z.w + c.x] = z.resolveTile(PL); did = true; if (hash(c.x, c.y, 3) < 0.2) fx.bits(z, c.x, c.y, { n: 2, glyphs: '\'-', colors: ['#e0b070'], speed: 8, life: 0.25 }); } if (did) z.invalidate();
    const p = z.player, on = L.cells.some((c) => c.x === p.x && c.y === p.y); if (on) L.on = true; if ((L.on && !on) || L.t > (L.hot ? 3 : 25)) takeUp(z);
  }
  I({ id: 'towerbuilder', name: 'the pocket builder', carried: true, color: '#d8a060', desc: 'A carpenter\'s box with a handle, small enough for a coat pocket. It lays up to eight planks the way you\'re facing, over water or a hole, and takes them up again when you\'re across. (in the realm, use it from your hand)', meta: art('carried', `
     .---.
   .-'---'-.
   |[=] [=]|===
   | ·   · |===
   '-------'`) });
  RL.hand({ id: 'towerbuilder', name: 'the pocket builder', color: '#d8a060', verb: 'lay a bridge', auto: true, can: (z) => G.has('towerbuilder') && !z.ghast, use: (z, dx, dy) => bridge(z, dx, dy) });

  // A FIERY TEAR. Thrown fourteen columns: a hot wind for five seconds, and ordinary creatures over it are carried up and dropped
  I({ id: 'towerfire', name: 'a fiery tear', plural: 'fiery tears', color: '#ff9a60', desc: 'A tear that\'s red all the way through, and won\'t keep still in your hand. (in the realm, throw it from your hand: a hot wind that lifts whatever stands there, for five seconds)', meta: art('tools', `
       ,
      /|\\
     / ^ \\
    ( ^^^ )
    (^^^^^)
     '---'`) });
  RL.hand({ id: 'towerfire', name: 'a fiery tear', color: '#ff9a60', verb: 'throw a fiery tear', auto: true, n: () => G.qty('towerfire'), can: () => G.qty('towerfire') > 0, use(z, dx, dy) {
    const p = z.player; let x = p.x, y = p.y; for (let i = 1; i <= 14; i++) { const a = p.x + dx * i, b = p.y + Math.round(dy * i / AS); if (!z.inside(a, b) || z.opaqueAt(a, b)) break; x = a; y = b; } if (!G.take('towerfire', 1)) return false; updraught(z, x, y, p.x, p.y); return true; } });
  function updraught(z, x, y, ax, ay) {
    S.up.push({ z, x, y, t: -0.45, had: new Set() }); log('a hot wind at', x + ',' + y);
    fx.add(z, { life: 0.45, layer: 'air', draw(pen, t, k) { pen.put(ax + (x - ax) * k, ay + (y - ay) * k - Math.sin(k * 3.14) * 4, '●', [255, 170, 90], [120, 40, 20]); } });
    fx.add(z, { life: 5.5, layer: 'air', draw(pen, t) { if (t < 0.45) return; const k = Math.min(1, (5.5 - t) / 0.8); for (let i = 0; i < 90; i++) { const a = hash(i, 1) * 6.283, r = Math.sqrt(hash(i, 2)) * 11, h = (t * (1 + hash(i, 3)) + hash(i, 4)) % 1; pen.put(x + Math.cos(a + h) * r, y + Math.sin(a + h) * r / AS - h * 13, h < 0.4 ? '^' : h < 0.7 ? '\'' : '·', [255 * k, (190 - 110 * h) * k, (110 - 80 * h) * k]); } for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + t; pen.put(x + Math.cos(a) * 11, y + Math.sin(a) * 11 / AS, '~', [255 * k, 140 * k, 70 * k]); } } });
  }
  function windFrame(z, dt) {
    for (const o of S.up.slice()) {
      if (o.z !== z || (o.t += dt) > 5) { S.up.splice(S.up.indexOf(o), 1); continue; } if (o.t < 0) continue;
      for (const e of z.entities) {
        if (!ordinary(e) || o.had.has(e) || D2(e, o) > 12 || !e.maxHp || e.maxHp >= 1e6) continue; o.had.add(e); e.hidden = true; e.stun = 1.6; (z.lifts = z.lifts || []).push({ e, t: z.t + 1.4 }); const rows = e.sprite ? Array.from(e.sprite) : [e.glyph], an = (e.sprite && e.spriteAnchor) || { x: 0, y: 0 }, col = W.rgb(e.color || '#ffffff'), x = e.x, y = e.y;
        fx.add(z, { life: 1.4, layer: 'air', draw(pen, t, k) { const h = Math.sin(Math.min(1, k * 1.05) * Math.PI) * 11; for (let i = -3; i <= 3; i++) pen.mix(x + i, y, [10, 8, 12], 0.4); rows.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x - an.x + i, y - an.y + j - Math.round(h), c, col, [60, 30, 22]); })); } });
      }
    }
    for (const l of (z.lifts || []).slice()) if (z.t >= l.t) { z.lifts = z.lifts.filter((q) => q !== l); l.e.hidden = false; if (l.e.dead) continue; fx.wave(z, l.e.x, l.e.y, { r: 8, t: 0.25, color: '#c8a888' }); fx.shake(z, 3, 0.15); W.damageEnemy(l.e, Math.round(G.stats().atk * 1.6), { src: 'spell', at: { x: l.e.x, y: l.e.y } }); }
  }

  // THE CARPENTER'S PENCIL (the brown plate): your own marks on any floor, kept in the save, eight to a place
  I({ id: 'towerpencil', name: 'a carpenter\'s pencil', carried: true, color: '#e0a060', desc: 'A carpenter\'s pencil, made flat so that it can\'t roll off a roof. (use it: marks the floor with a cross, or rubs one out)', use() {
    const z = W.zone; if (!z || z.dying) return G.ui.toast('There\'s nothing here to write on.'); const m = G.state.pencil || (G.state.pencil = {}), L = m[z.id] || (m[z.id] = []), p = z.player, i = L.findIndex((c) => Math.abs(c[0] - p.x) < 3 && Math.abs(c[1] - p.y) < 2);
    if (i >= 0) { L.splice(i, 1); G.ui.toast('You rub it out.'); } else { L.push([p.x, p.y]); if (L.length > 8) L.shift(); G.ui.toast(L.length === 8 ? 'You put a cross on the floor. The oldest one here wears off when you make the next.' : 'You put a cross on the floor.'); } log('pencil', z.id, L.length); }, meta: art('carried', `
        __
       /_/|
      / / /
     / / /
    /_/_/
    |//
    '`) });

  // ================================================================ the line bough
  RL.bough('line', { name: 'the line', color: '#c8a8d8', desc: 'A piece of lilac and brown wood, cut from a tree that was trained along a wire. It\'s as straight as a ruler.', buds: ['a straight shoot', 'a peg', 'a level', 'a tight knot'],
    f1: ['hold it', 'While you stay within a step of where you last struck, each blow is a little harder than the one before, up to half as hard again.'], f2: ['not alone', 'Whatever fights on your side lasts half as long again.'],
    x: ['no way past', 'An ordinary creature you\'ve hit goes for you and nobody else until it\'s dead.'], y: ['put back', 'Once between rests, something on your side that falls gets up again.'] });
  const has = (k) => G.skills.has('line_' + k);
  G.on('meleeHit', (info) => {
    const { e, z } = info, p = z.player; if (has('x') && ordinary(e) && !e.onlyYou) { e.onlyYou = true; z.float(e.x, e.y - 2, '!', '#c8a8d8', 0.6); }
    if (!has('f1')) return; if (S.spot && S.spot.z === z && Math.abs(p.x - S.spot.x) <= 1 && Math.abs(p.y - S.spot.y) <= 1) S.n = Math.min(6, S.n + 1); else S.n = 0; S.spot = { z, x: p.x, y: p.y, t: z.t }; if (S.n) RL.times(info, 1 + S.n / 12);
  });
  const target0 = W.targetFor; W.targetFor = (e, z) => (e && e.onlyYou && has('x') ? (z || W.zone).player : target0(e, z));   // it doesn't look at a decoy any more
  // on your side: whatever decoys, and what a place spawns to fight for you (e.ally, or a kind in ALLY)
  const ALLY = new Set(['decoy', 'lichrisen']), mine = (e) => e.decoy || e.ally || ALLY.has(e.kind);
  function sides(z) {
    const now = z.entities.filter(mine); if (has('f2')) for (const e of now) if (!e.lineLong) { e.lineLong = true; if (e.until > z.t) e.until += (e.until - z.t) / 2; if (e.life > 0) e.life *= 1.5; log('not alone:', e.id); }
    if (has('y') && !S.fallen && S.mine && S.mine.z === z) for (const o of S.mine.list) if (o.decoy && o.hp <= 0 && !z.entities.includes(o)) { S.fallen = true; const q = z.spawn(Object.assign({}, o.asNew, { x: o.x, y: o.y, life: Math.max(4, o.life || 0) })); if (q) { q.lineLong = true; fx.wave(z, o.x, o.y, { r: 10, t: 0.4, color: '#c8a8d8' }); W.log(W.theName(o.name || 'it') + ' gets up again.', 'c-good'); log('put back:', o.id); } break; }
    for (const e of now) if (e.decoy && !e.asNew) e.asNew = { kind: e.kind, id: e.id, name: e.name, hp: e.maxHp || e.hp, maxHp: e.maxHp || e.hp, fromVerb: e.fromVerb }; S.mine = { z, list: now };
  }

  // ================================================================ every frame, and what shows on you
  G.on('worldframe', (z, dt) => { if (z.dying) return; rain(z, dt); layFrame(z, dt); windFrame(z, dt); sides(z); });
  TWL.gearDraw.push((pen, t, z, p) => {
    if (worn('towercoat') && S.wind >= 1) { const k = Math.min(1, S.wind / 120), n = 3 + Math.round(5 * k); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * (1 + 6 * k); pen.put(p.x + Math.cos(a) * 2.6, p.y + Math.sin(a) * 1.4, '=', fx.mix([150, 110, 70], [255, 220, 140], k)); } }
    if (S.rain > 0) for (let i = 0; i < 70; i++) { const a = hash(i, 1) * 6.283, r = Math.sqrt(hash(i, 2)) * 12, h = (t * 2.2 + hash(i, 3)) % 1; pen.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r / AS - (1 - h) * 9, h > 0.88 ? '*' : '|', h > 0.88 ? [220, 240, 255] : [130, 180, 240]); }
    if (has('f1') && S.n && S.spot && S.spot.z === z && z.t - S.spot.t < 3 && Math.abs(p.x - S.spot.x) <= 1 && Math.abs(p.y - S.spot.y) <= 1) for (let i = 0; i < S.n; i++) pen.put(p.x - 3 + i, p.y + 1, '▪', [200, 168, 216]);
    const L = G.state.pencil && G.state.pencil[z.id]; if (L) for (const [x, y] of L) if (x !== p.x || y !== p.y) { pen.put(x, y, 'X', [255, 224, 150]); pen.put(x - 1, y, '-', [190, 150, 90]); pen.put(x + 1, y, '-', [190, 150, 90]); }
  });

  // ================================================================ what each creature is worth, and where the wood comes from
  G.on('kill', (e, z) => {
    if (z.def.realm !== 'tower') return; const golem = e.enemy === 'twgolem'; if (golem || e.enemy === 'twwarder') G.gain(RL.ff('tower', 'creature')); else if (e.enemy === 'twweeper' && !e.led && !e.fed) G.gain(Math.round(RL.ff('tower', 'creature') / 3));
    const n = golem ? 1 + (Math.random() < 0.4 ? 1 : 0) : e.enemy === 'twborer' && Math.random() < 0.12 ? 1 : 0; if (n) { G.give('towerwood', n); z.float(e.x, e.y, '+ wood', '#d8b080', 0.9); }
  });

  // ================================================================ people, shops
  const nar = (text) => ({ who: '', text }), arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => G.registerWant(Object.assign({ who, token: () => 1 }, arts[who], o));
  want('junior', { id: 'junior_tower', order: 60, again: 'junior1', if: () => G.has('towerwood') && dead(), need: { items: { towerwood: 4 } }, label: 'give him four pieces of borer wood', asking: 'ask what he\'s looking up at', short: 'something to reach the top shelf with',
    ask: ['I am looking at my top shelf. I put it up when I was thirty, and I am afraid I have not been able to reach it since. I know exactly what is on it.', 'Could you please find me something that will take hold of a bottle and bring it down the right way up? Please do not suggest a ladder. I do not get on with ladders.'], thanks: [nar('He measures each piece twice, writes the measurements on them, and screws them together into a pair of jaws on a stick.'), 'Thank you very much. It opens and shuts, and it does not breathe on the glass. I can fetch from two shelves at once now, so if you buy a pair of bottles, you may have them for less than the price of two.'] });
  want('tolliver', { id: 'tolliver_tower', order: 61, again: 'tolliver1', if: () => G.has('toweridle'), need: { items: { toweridle: 1 } }, label: 'give him the machine that does nothing', asking: 'ask what he collects', short: 'a machine that does nothing',
    ask: ['I sell nearly everything, but there\'s one thing I collect, and that\'s machines that don\'t do anything. They\'re ever so hard to find, because people will keep giving them a job. If you come across one, bring it to me first, won\'t you?'], thanks: [nar('He winds it up. It ticks and turns a small wheel, which isn\'t joined to anything.'), 'Look at it go, and not doing a blessed thing! That\'s the best one I\'ve ever seen. I\'m going to stand it right here beside me, and if anybody asks, I paid you a fortune for it.'], onMet: () => idle(W.zone) });
  want('thole', { id: 'thole_tower', plain: true, order: 62, again: 'thole1', free: true, if: dead, need: {}, label: 'tell him it\'s stopped crying', asking: 'ask if he slept well', short: 'to know if that crying\'s stopped',
    ask: ['Hello! It\'s very quiet, isn\'t it? There\'s been somebody crying over that way since before I had this door, and last night I couldn\'t hear them at all. I\'d like to know if they\'ve really stopped, or if it\'s only my ears.'], thanks: [nar('He sits down on his stool and doesn\'t say anything for a bit.'), 'You went all the way up there, and it\'s really stopped? Thank you. I miss most things, but I could always hear that one, every single night. I used to tell people it was the wind. It\'ll take me a while to get used to the quiet.'] });
  I({ id: 'toweridle', name: 'a machine that does nothing', color: '#c8a878', desc: 'A machine with a key, a drum and eleven wheels. When you wind it up, all the wheels go round, and that\'s all it does.', meta: art('keepsakes', `
      _.._   ,
    .'(o)'.-(_)
    | -=- |  '
    |(o)=(|)
    '-----'`) });
  // Tolliver's machine stands on the street beside him, going
  function idle(z) {
    if (!z || z.id !== 'tw_log' || !met('tolliver_tower') || z.find('tw_idle')) return; const t = z.entities.find((e) => e.name === 'Tolliver Pye'), at = t && RL.freeNear(z, t.x + 11, t.y); if (!at) return; const A = ['  _.._  ', '.\'(o)\'.o', '| -=- | ', '\'-----\' '], B = ['  _.._ o', '.\'(+)\'. ', '| =-= | ', '\'-----\' '];
    z.spawn({ kind: 'thing', id: 'tw_idle', x: at.x, y: at.y, solid: true, footprint: true, glyph: '%', color: '#c8a878', sprite: A, spriteAnchor: { x: 3, y: 3 }, spriteBg: '#2c2018', name: 'a machine that does nothing', desc: 'Tolliver\'s machine that does nothing, with all its wheels going round. The card on it says NOT FOR SALE, underlined twice.', onTick(e) { e.sprite = Math.floor(z.t * 2) % 2 ? A : B; } });
  }
  TWL.logEnter.push(idle);
  G.addStock('tansy', [{ id: 'towercoat', once: true, verb: 'have made', if: () => dead() || G.has('towerwood'), cost: () => RL.costOf('towercoat'), line: 'Arms up, dear. It\'ll tick for a day or two, until it gets used to you.' }, { id: 'towertear', once: true, verb: 'have made', if: () => G.has('towerdrop') || G.has('towertear'), cost: () => { const c = RL.costOf('towertear'); return { fireflies: c.fireflies, items: Object.assign({}, c.items, { towerdrop: 1 }) }; }, line: 'I\'ve put a cap on it, dear, so it won\'t get into your collar. It was crying all over my cutting table, poor thing.' }, ...RL.gradeStock('towercoat', 'towertear')]);
  // Junior's clamp: a pair of the same bottle at a time, for less than two. Bottles pay for nothing, so this feeds nothing
  G.addStock('junior', TWL.bottles().map((id) => ({ service: true, key: 'pair_' + id, verb: 'buy', if: () => met('junior_tower') && !!(G.state.everHad || {})[id], name: () => 'a pair off the top shelf: ' + G.item(id).name, desc: () => 'A pair of bottles. ' + (G.item(id).desc || ''), cost: () => RL.costFor('tower', 'use', { towerwood: 1 }), onBuy: () => { G.give(id, 2); }, line: 'I have brought both down at once, and I did not spill a drop.' })));

  // ================================================================ the rematch: 71, section 6
  RL.rematch({ boss: 'urghast', key: 'tower', zone: 'tw_dtowerx', name: 'the weeping thing', again: { at: 'tw_bottle', how: 'Pour the big bottle into the machine, on the roof of the tower.' }, drops: { armour: 'towerhide', weapon: 'towerhook', rare: 'towerfire' },
    rounds: { 1: { name: 'its little ones come in pairs', setup: (e) => { e.pairs = true; } }, 2: { name: 'more of them holding on', setup: (e) => { e.more = true; } } } });
  G.registerEntityKind('twtowerleft', { layer: 2, verb: () => 'take it', defaults: { solid: false, glyph: NB, color: '#bcdcff' }, onStep(e, z) { z.remove(e); G.give(e.item); if (e.said) W.log(e.said, 'c-good'); log('taken:', e.item); } });
  // what is on the roof once it has gone: its tear, a carpenter's box out of the wreck of the lid, and Junior's bottle by the last machine
  const never = (id) => !G.has(id) && !(G.state.everHad || {})[id];
  // afterwards: with the lid gone, evening comes down the inside of the tower and out at the door, on to the ground in front of it
  G.on('zone', (id, zz) => {
    const z = zz || W.zone; if (id !== 'tw_dark' || !G.flag('twUrghastDead') || RL.standing('urghast')) return; const d = z.def.entries && z.def.entries.tower; if (!d) return;
    let dx = 0, dy = 0; for (let r = 1; r < 14 && !dx && !dy; r++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!dx && !dy && z.inside(d.x + i * r, d.y + j * r) && z.tileSolid(d.x + i * r, d.y + j * r)) { dx = -i; dy = -j; } if (!dx && !dy) dx = -1;
    fx.add(z, { life: 1e9, layer: 'ground', until: () => RL.standing('urghast'), anywhere: true, draw(pen, t) { const p = z.player; if (Math.abs(p.x - d.x) > W.VIEW_W || Math.abs(p.y - d.y) > W.VIEW_H) return; for (let a = -4; a < 34; a++) { const w = 4 + a * 0.34; for (let b = -Math.ceil(w); b <= w; b++) { const x = d.x + (dx ? dx * a : b * 1.86), y = d.y + (dy ? dy * a / 1.86 : b / 1.86), k = (0.44 - a * 0.011) * (1 - Math.abs(b) / (w + 1) * 0.6); if (k > 0) pen.mix(Math.round(x), Math.round(y), [255, 158, 104], k * 0.75, true); } } for (let i = 0; i < 9; i++) { const a = ((t * (1.2 + hash(i, 3)) + hash(i, 4) * 34) % 34), b = (hash(i, 5) - 0.5) * (5 + a * 0.6); pen.put(Math.round(d.x + (dx ? dx * a : b)), Math.round(d.y + (dy ? dy * a / 1.86 : b / 1.86)), '·', [255, 214, 160]); } } });
    if (!DT.st().evening && Math.abs(z.player.x - d.x) < 40) { DT.st().evening = true; W.log('There\'s evening light on the ground in front of the tower. It comes in where the lid used to be, all the way down the inside, and out at the door.', 'c-good'); }
  });
  DT.after = (z) => {
    if (RL.standing('urghast') || z.ghast) return; const { D, MID } = DT.ROOF;
    // what it leaves lies near you, towards the middle, and a thin light stands over it until it's taken
    const p = z.player, C = z.t > 3 ? { x: Math.round(p.x + Math.sign(MID.x - p.x) * Math.min(30, Math.abs(MID.x - p.x))), y: G.clamp(p.y, D.y0 + 12, D.y1 - 12) } : { x: MID.x, y: MID.y + 20 }, spot = (dx) => RL.freeNear(z, C.x + dx, C.y) || { x: C.x + dx, y: C.y };
    const beam = (id, color) => { const c = W.rgb(color); fx.add(z, { life: 1e9, anywhere: true, layer: 'ground', until: () => !z.find(id), draw(pen, t) { const o = z.find(id); if (!o) return; for (let j = 0; j < 22; j++) for (let i = -2; i <= 2; i++) if (o.y - 2 - j >= 0) pen.mix(o.x + i, o.y - 2 - j, c, (0.42 - Math.abs(i) * 0.12) * (1 - j / 22) * (0.8 + 0.2 * Math.sin(t * 2 + j * 0.3)), true); } }); };
    const put = (id, x, y, item, sprite, color, name, desc, said) => { if (never(item) && !z.find(id)) z.spawn({ kind: 'twtowerleft', id, x, y, item, sprite, spriteAnchor: { x: sprite[0].length >> 1, y: sprite.length - 1 }, spriteColor: () => color, name, desc, said, light: { radius: 5, color, intensity: 0.8, flicker: 0.1 } }); };
    const L = spot(-8), M = spot(8); put('tw_drop', L.x, L.y, 'towerdrop', [' . ', '/ \\', '\\_/'], '#bcdcff', 'a tear', 'A tear as big as an egg, wobbling on the boards but not breaking.', 'You pick up the tear. It\'s heavy and warm, and it doesn\'t run.');
    put('tw_pocket', M.x, M.y, 'towerbuilder', ['.---.', '|=·=|', '\'---\''], '#e8b070', 'a carpenter\'s box', 'A carpenter\'s box that came down out of the lid of the tower. It\'s one of the plank machines, made small enough to carry.', 'The box folds up smaller than you\'d think, and ticks once in your pocket.');
    beam('tw_drop', '#bcdcff'); beam('tw_pocket', '#e8b070');
    if (z.find('tw_drop') || z.find('tw_pocket')) W.log('The weeping thing has left something on the boards, and there\'s a light shining over it.', 'c-acc');
    if (!z.find('tw_bottle')) z.spawn({ kind: 'thing', id: 'tw_bottle', x: D.x1 - 18, y: DT.ROOF.TOWERS[3].y - 2, solid: true, footprint: true, glyph: 'ü', color: '#a8d0c0', sprite: ['  _  ', ' |=| ', '/   \\', '|~~~|', '\'---\''], spriteAnchor: { x: 2, y: 4 }, spriteBg: '#22302e', name: 'a bottle', verb: () => 'pour it in', desc: 'A big bottle standing under a drip from the last machine, full to the neck. Junior\'s label on it says RAIN, UPPER, UNSORTED.',
      onBump: () => { if (!RL.call('urghast', { text: 'The machine has a funnel in its lid, and the bottle\'s full of what the weeping thing cried. You could pour it all back in.', label: 'pour it in', no: 'leave it standing', onCall: (q) => { const p = q.player; W.goto('tw_dtowerx', p.x, p.y); W.log('The bottle gurgles all the way down the tower. Then every chequered box on every floor starts to tick at once, and it gets dark overhead.', 'c-magic'); } })) W.logOnce('dt:bottle', 'The bottle\'s full to the neck.', 'muted'); } });
  };

  // ================================================================ the card, the brown plate, the machine that does nothing
  const zd = (id) => G.data.zones[id], add = (id, list) => { const d = zd(id); d.entities = (d.entities || []).concat(list); }, onEnter = (id, f) => { const d = zd(id), was = d.onEnter; d.onEnter = (z) => { if (was) was(z); f(z); }; };
  add('tw_dtower12', [Object.assign(RL.card({ boss: 'urghast', torn: 'torn', text: 'For the one at the top of the tower. You needn\'t mind about the stairs.' }), { x: 70, y: 15 })]);
  const PIECE = ['▓|▓', '=+=', '▓|▓'], BITE = { x: 122, y: 38 };
  G.registerEntityKind('twwallpiece', { layer: 3, remember: true, verb: () => 'pick up', defaults: { solid: true, footprint: true, glyph: '+', color: '#8a6258', name: 'a post', desc: 'A post standing in with all the others, but this one has a piece of painted plaster on each side.' },
    init(e) { if (DT.st().piece) return false; e.sprite = PIECE; e.spriteAnchor = { x: 1, y: 2 }; e.spriteBg = '#3e2c2a'; }, onBump(e, z) { DT.st().piece = 'you'; z.remove(e); W.log('The post isn\'t nailed to anything. You get your arms round it and pick it up, and it turns out to be a piece of a wall.', 'c-acc'); log('wall piece picked up'); } });
  add('tw_dtower9', [{ kind: 'twwallpiece', id: 'tw_wallpiece', x: 72, y: 38 }]);
  const plate = RL.plate('brown', { gift: 'towerpencil', x: BITE.x, y: BITE.y + 3, text: 'You pick up the brown plate that was behind the wall.' });
  // it goes home by itself: out of your arms, over the room and into the hole, and what was in the hole is pushed out
  onEnter('tw_dtower10', (z) => {
    const st = DT.st(), whole = () => { const b = z.entities.find((e) => e.what === 'bite'); if (b) { b.sprite = ['▓▓▓▓▓▓▓▓▓', '▓▓▓▓|▓▓▓▓', '▓▓▓=+=▓▓▓', '▓▓▓▓|▓▓▓▓']; b.name = 'a wall'; b.desc = 'The wall is all here now, and you can only see the join if you know where to look.'; } if (!z.find(plate.id)) z.spawn(Object.assign({}, plate)); };
    if (st.piece === 'home') { whole(); return; } if (st.piece !== 'you') return; W.log('A chequered box ticks somewhere in the room.', 'muted'); st.piece = 'home';
    G.twilight.rfx.later(z, 1, () => { const a = { x: z.player.x, y: z.player.y - 2 }; W.log('The piece of wall floats up out of your arms.', 'c-acc');
      fx.add(z, { life: 2.6, anywhere: true, layer: 'air', draw(pen, t, k) { const q = k * k * (3 - 2 * k), x = a.x + (BITE.x - a.x) * q, y = a.y + (BITE.y - a.y) * q - Math.sin(q * 3.14) * 7; PIECE.forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 1 + i, y - 2 + j, c, [214, 160, 140], [62, 44, 42]))); } });
      G.twilight.rfx.later(z, 2.6, () => { whole(); fx.shake(z, 4, 0.3); fx.bits(z, BITE.x, BITE.y, { n: 24, glyphs: '▓=\'', colors: ['#c89a88', '#8a6258'], speed: 18, life: 0.6 }); W.log('The piece goes into the wall with a click, and something falls out of the bottom.', 'c-good'); log('wall whole'); }); });
  });
  add('tw_dtower6', [{ kind: 'thing', id: 'tw_toweridle', x: 40, y: 16, solid: true, footprint: true, glyph: '%', color: '#c8a878', sprite: [' _.._ ', '\'(o)\'.', '| -=-|'], spriteAnchor: { x: 3, y: 2 }, spriteBg: '#2c2018', name: 'a small machine', verb: () => 'take it', desc: 'A small machine with no stand and no label. All its wheels are going round, but they aren\'t joined to anything.', when: () => never('toweridle'), onBump(e, z) { z.remove(e); G.give('toweridle'); W.log('You look it over from every side, and you can\'t find anything that it does.', 'c-acc'); } }]);

  // ================================================================ notes
  const note = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  note('n_dtower', 'places', 'the dark tower', 'Twelve floors of workshop, with extra rooms hung on the outside like lanterns. If I take anything away in there, the tower puts it back. The carpenters have all gone home, but the tower is still building things.');
  note('n_dtowerx', 'places', 'the open roof', 'The dark tower has lost its lid, and the thing that took it off was as big as the roof. It had been crying up there since before anybody I know can remember. The four machines on the corners were meant for it.');
  note('n_urghast', 'things', 'the weeping thing', 'The weeping thing had been laced up with chain, and there were four machines on the roof for pulling it down. I could see the whole wood from on top of it.');
  onEnter('tw_dtower', () => G.discover('n_dtower')); onEnter('tw_dtowerx', (z) => { G.discover('n_dtowerx'); if (dead()) G.discover('n_urghast'); DT.after(z); });
  DT.set = { S, updraught, bridge };
})();
