// The stronghold and the six knights (62, parts 2 and 3): what comes home from it. Materials, gear, the knights' colours, the cold
// breath, wants, stock, what the rematch leaves, the pedestal's call, chests, the card, the kobold who sells, the drill and its plate.
// Which piece does what: 71, section 6. Numbers and prices: REALM_ANCHORS.
//
// FOR OTHER PLACES: an ordinary creature with a shield gives its def `offShield(e, z)`: take the shield off e and return true (false: it
// has none left). The ball and chain calls it. Things that fight on your side carry `ally: true`; the whistle runs them to you.
(function () {
  const G = window.G, W = G.world, HD = G.hold, RL = G.realm, TWL = G.twilight, F = W.fx, AS = W.CELL_ASPECT, D = HD.draw, I = G.registerItem, C1 = 'tw_hold1', C2 = 'tw_hold2';
  const say = (...a) => console.log('[hold]', ...a), art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), worn = (id) => Object.values(G.state.equip).includes(id), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), rgb = W.rgb;
  const foe = (e) => e.kind === 'enemy' && !e.dead && !e.gone && !e.hidden, mem = () => HD.mem(), dead = () => RL.dead('knights'), third = (id) => G.grades.of(id) >= 3;

  // ================================================================ materials
  I({ id: 'holdiron', name: 'knight\'s iron', plural: 'pieces of knight\'s iron', color: '#a8b0a0', desc: 'Black iron from the stronghold, a lot heavier than it looks. It doesn\'t ring when you knock two pieces together. (Brannoch can do something with this)', meta: art('ingredients', `
    ____
  _/   /|
 /____/ |
 |    | /
 |____|/`) });
  I({ id: 'holdplate', name: 'a knight\'s plate', plural: 'knights\' plates', color: '#dce4d0', desc: 'A shoulder plate off the armour the six knights share. All six of them have scratched a mark on the inside. (Tansy can use these on the horned helm)', meta: art('ingredients', `
   .-----.
  /  ===  \\
 |  =====  |
  \\_.   ._/
     '-'`) });
  I({ id: 'holdspear', name: 'spear iron', plural: 'lengths of spear iron', color: '#b8c0c8', desc: 'The broken end of a spear, still sharp. (Brannoch can use these on the ball and chain)', meta: art('ingredients', `
        /\\
       /  \\
       \\  /
        ||
        ||
        '|`) });
  I({ id: 'holdbreath', name: 'a cold breath', plural: 'cold breaths', color: '#c8e4ff', desc: 'A cold breath, kept in an old porridge bottle. The glass is frosted on the inside. (in the realm, use it from your hand: one of the six walks forward behind his shield, pushing whatever he meets)', meta: art('ingredients', `
     .-.
     |_|
    / ~ \\
   | ~*~ |
   '-----'`) });
  const CRESTS = [['holdcrest1', 'a crest with a boar on it', 'The boar on this one looks as if it\'s laughing.'], ['holdcrest2', 'a crest with a candle on it', 'The candle has been polished more than the rest of it.'], ['holdcrest3', 'a crest with a bucket on it', 'This knight came from a family that was very proud of its bucket.'], ['holdcrest4', 'a crest with two geese on it', 'The two geese are facing away from each other.'], ['holdcrest5', 'a crest with a spoon on it', 'The spoon matches the ones in the mess.'], ['holdcrest6', 'a crest with nothing on it', 'There are six small holes where something used to be riveted on, before the knight took it off.']];
  for (const [id, name, desc] of CRESTS) I({ id, name, color: '#d8b860', desc: desc + ' If you had all six, there\'d be enough for a whole suit.', meta: art('keepsakes', `
   ._______.
   |   ^   |
   |  <o>  |
   |   v   |
    \\     /
     '._.'`) });

  // ================================================================ what you wear
  Object.assign(G.ABILITIES, {
    movers: 'in the dark, what is moving in line of sight shows to the edge of the view (js/content/realm/hold-set.js; the horned helm)',
    unshield: 'a blow takes the shield off an ordinary creature (js/content/realm/hold-set.js; the ball and chain)',
  });
  RL.gear({ id: 'holdhelm', name: 'the horned helm', color: '#c8d4b0', ability: 'movers', third: 'it goes on showing them for three seconds after they stop', does: 'whatever moves in the dark shows, if nothing\'s in the way',
    desc: 'A helm with two horns, one of them tied back on with string. The glass in the left eyehole is green.', meta: art('gear', `
   \\.         ./
    \\\\.-----.//
     |  ___  |
     | (o)-  |
     |_|||||_|
       '---'`) });
  RL.gear({ id: 'holdball', name: 'the ball and chain', color: '#a8b0b8', ability: 'unshield', third: 'the shield goes flying, and hits whoever is behind', does: 'a blow takes the shield off an ordinary creature, and it stays off',
    desc: 'Brannoch made the ball. The chain came from a goblin, who said sorry to it when it was taken away.', meta: art('gear', `
        .-.
    o-o(###)
   o   '###'
   o
  =#=
   #`) });
  // the helm: what moves in the dark
  function movers(pen, z) {
    if (!worn('holdhelm')) return; const keep = third('holdhelm') ? 3 : 0.45;
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.dead || e.hidden || !e.sprite) { continue; } if (e._mx !== e.x || e._my !== e.y) { if (e._mx != null) e._mt = z.t; e._mx = e.x; e._my = e.y; } const k = e._mt == null ? 1 : (z.t - e._mt) / keep; if (k >= 1) continue;
      const a = e.spriteAnchor || { x: Array.from(e.sprite[0]).length >> 1, y: e.sprite.length >> 1 }, f = 1 - k * 0.6; e.sprite.forEach((r, j) => Array.from(r).forEach((ch, i) => { const x = e.x - a.x + i, y = e.y - a.y + j; if (ch === ' ' || ch === '\u00a0' || !pen.sees(x, y) || z.canSee(x, y)) return; pen.put(x, y, ch, [150 * f, 236 * f, 130 * f], [14, 34, 18]); }));
    }
  }
  // the ball: the shield comes off and lies there
  G.on('meleeHit', (info) => {
    const e = info.e, z = info.z; if (!worn('holdball') || e.boss) return; const d = G.data.enemies[e.enemy]; if (!d || !d.offShield || !d.offShield(e, z)) return;
    const p = z.player, s = Math.sign(e.x - p.x) || 1, to = { x: e.x + s * 9, y: e.y + 1 }, x0 = e.x, y0 = e.y; F.shake(z, 5, 0.2); say('the ball takes the shield off', e.enemy);
    F.add(z, { life: 14, layer: 'ground', draw(pen, t, k) { const q = Math.min(1, t / 0.45), X = x0 + (to.x - x0) * q, Y = y0 + (to.y - y0) * q - Math.sin(q * Math.PI) * 4, c = [220, 200, 140].map((v) => v * (1 - k * 0.6)); (q < 1 && Math.floor(t * 20) % 2 ? ['=='] : ['.--.', '|++|', '\'--\'']).forEach((r, j) => Array.from(r).forEach((ch, i) => pen.put(X - 2 + i, Y - 1 + j, ch, c, [62, 50, 26]))); } });
    if (third('holdball')) TWL.rfx.later(z, 0.4, () => { for (const m of z.entities.slice()) if (foe(m) && !m.boss && m !== e && dist(m, to) < 8) W.damageEnemy(m, Math.round(G.stats().atk), { src: 'shield', at: { x: m.x, y: m.y } }); });
  });

  // ================================================================ one of the six, on your side
  const S = { ready: 0, clock: 0 }, SECS = 8, REST = 20;
  const DRAWN = (e) => { const a = D.art('sword', e.face, e.dy < 0 ? 'back' : 'front', e.step); e.sprite = a.rows; e.look = a; e.spriteAnchor = { x: 5, y: 4 }; };
  const paint = (ch, i, j, e) => { const c = rgb(e.look.fg[j][i]), k = 0.9; return W.hex(c[0] * 0.62 * k, c[1] * 0.92 * k, c[2] * 0.8 * k); }, under = (ch, i, j, e) => { const b = e.look.bg[j][i]; if (!b) return null; const c = rgb(b); return W.hex(c[0] * 0.4, c[1] * 0.62, c[2] * 0.58); };
  const inFront = (e, q) => (q.x - e.x) * e.dx + (q.y - e.y) * AS * e.dy > 0, across = (e, q) => (e.dx ? Math.abs(q.y - e.y) <= 5 : Math.abs(q.x - e.x) <= 8);
  // you strike through him from behind: the first of them within a few steps of his front
  function strikeThrough(e, z) {
    const p = z.player; if (W.cd.attack > 0) return; W._lastBump = null; if (inFront(e, p)) return; let best = null;
    for (const m of z.entities) if (foe(m) && inFront(e, m)) for (const c of m.sprite ? W.spriteCells(m) : [{ x: m.x, y: m.y }]) { const d = dist(c, e); if (across(e, c) && inFront(e, c) && d < 17 && (!best || d < best.d)) best = { m, c, d }; }
    if (!best) return; W.attack(best.m, { x: best.c.x, y: best.c.y }, { reach: true }); W.cd.attack = W.attackTime(); W.cd.move = Math.max(W.cd.move, W.cd.attack * G.tune('attackRoot', 0.6)); const a = Math.atan2((best.c.y - p.y) * AS, best.c.x - p.x), n = Math.max(4, Math.round(dist(best.c, p)));
    F.add(z, { life: 0.2, layer: 'air', draw(pen, t, k) { for (let i = 3; i < n * Math.min(1, k * 2.5); i++) pen.put(p.x + Math.cos(a) * i, p.y + Math.sin(a) * i / AS, Math.abs(Math.cos(a)) > 0.7 ? '-' : '|', [230, 255, 220]); } });
  }
  const fall = (e, z, why) => { z.remove(e); F.bits(z, e.x, e.y - 1, { n: 34, glyphs: '[]#=+/', colors: ['#dce4d0', '#6c7a68', '#b03424'], speed: 26, life: 0.8, up: 5, w: 8, h: 5 }); S.ready = S.clock + REST; say('he goes:', why); };
  G.registerEntityKind('holdman', { layer: 3, verb: () => null, defaults: { solid: true, footprint: true, ally: true, glyph: 'A', color: '#cfe0c0', name: 'one of the six', desc: 'One of the six knights, holding up his shield the way you were facing. He\'ll stand there as long as he can.', spriteColor: paint, spriteBg: under, spriteWhole: true, light: { radius: 6, color: '#b8dcb0', intensity: 0.6 } },
    init(e) { DRAWN(e); }, onBump: (e, z) => strikeThrough(e, z),
    onTick(e, dt, z) {
      e.left -= dt; if (e.left <= 0) return fall(e, z, 'his time is up'); if (e.to) return;
      for (const p of z.projectiles.slice()) if (!p.fromPlayer && across(e, p) && dist(p, e) < 12 && p.dx * e.dx + p.dy * e.dy < 0) { z.projectiles.splice(z.projectiles.indexOf(p), 1); F.bits(z, p.x, p.y, { n: 6, glyphs: '*+', colors: ['#fff4d0'], speed: 20, life: 0.3 }); }
      // nobody stands inside him, and nobody walks through his front
      for (const m of z.entities) if (foe(m) && !m.boss && !m.up && Math.abs(m.x - e.x) < 8 && Math.abs(m.y - e.y) < 5 && inFront(e, m)) { const x = m.x + e.dx, y = m.y + e.dy; if (z.inside(x, y) && !z.tileSolid(x, y)) { m.x = x; m.y = y; } }
      for (const q of (z.kn && z.kn.shots) || []) if (across(e, q) && dist(q, e) < 10) q.done = true;
    } });
  // behind him, nothing that comes from his front reaches you; a heavy blow is the end of him
  G.on('playerHurt', (info) => {
    const z = W.zone, b = info.by, p = z && z.player; if (!z || !info.hit || !b || !(info.amount > 0)) return; const e = z.entities.find((m) => m.kind === 'holdman' && !m.to); if (!e || inFront(e, p) || !inFront(e, b) || !across(e, p) || dist(e, p) > 22) return;
    const heavy = info.amount > G.stats().maxHp * 0.2; info.amount = 0; F.bits(z, e.x + e.dx * 5, e.y + e.dy * 2, { n: 14, glyphs: '*+\'', colors: ['#fff4d0', '#e8b850'], speed: 34, life: 0.4, dir: Math.atan2(e.dy, e.dx), spread: 1 }); F.shake(z, 3, 0.12); if (heavy) { fall(e, z, 'a heavy blow'); W.logOnce('hold:man', 'The knight takes the blow for you, and comes to pieces.', 'c-ff'); }
  });
  const roomy = (z, x, y, dx) => { let n = 0; for (let i = -12; i <= 12; i++) { const X = dx ? x : x + i, Y = dx ? y + Math.round(i / 2) : y; if (z.inside(X, Y) && !z.tileSolid(X, Y)) n++; } return n >= 20; };
  RL.hand({ id: 'holdcolours', name: 'the knights\' colours', color: '#8ac08a', verb: 'plant the colours', auto: true, can: () => G.has('holdcolours'), use(z, a, b) {
    const p = z.player, x = p.x + a * 7, y = p.y + b * 4; if (z.entities.some((e) => e.kind === 'holdman')) { z.float(p.x, p.y, 'he\'s there already', '#a8c0a0', 0.8); return false; } if (S.clock < S.ready) { z.float(p.x, p.y, 'not yet', '#a8c0a0', 0.7); return false; }
    if (z.tileSolid(x, y) || !roomy(z, x, y, a !== 0)) { z.float(p.x, p.y, 'no room for him here', '#a8c0a0', 0.9); return false; }
    z.spawn({ kind: 'holdman', id: 'holdman', x, y, dx: a, dy: b, face: a < 0 ? -1 : 1, left: G.tune('helperSecs', SECS) }); F.bits(z, x, y, { n: 26, glyphs: '[]#=+/', colors: ['#dce4d0', '#8a9a80'], speed: 18, life: 0.5, up: 6, w: 9, h: 6 }); F.wave(z, x, y + 2, { r: 12, t: 0.3, glyphs: '°·', color: '#a8d0a0' }); say('the colours are planted', a, b); return true;
  } });
  I({ id: 'holdcolours', name: 'the knights\' colours', carried: true, color: '#8ac08a', desc: 'A green flag on a short pole. The knights have each mended one of the six small tears in it, some of them better than others. (in the realm, use it from your hand: one of the six stands in front of you behind his shield for eight seconds, and you can strike through him. If a heavy blow breaks him, twenty seconds till the next)', meta: art('carried', `
   |~~~~~~~.
   | #  #  |
   |  ==   /
   | #  # |
   |~~~~~~'
   |
   |`) });

  // the cold breath: he walks
  G.registerEntityKind('holdwalker', { layer: 3, verb: () => null, defaults: { solid: false, ally: true, glyph: 'A', color: '#cfe0c0', name: 'one of the six', desc: 'One of the six, walking forward behind his shield.', spriteColor: paint, spriteBg: under, spriteWhole: true, light: { radius: 7, color: '#c8e4ff', intensity: 0.7 } }, init(e) { DRAWN(e); },
    onTick(e, dt, z) {
      e.t = (e.t || 0) + dt; e.acc = (e.acc || 0) + dt * (e.dx ? 15 : 15 / AS); e.step = Math.floor(e.t * 5) % 2; DRAWN(e); const box = (m, g) => (e.dx ? Math.abs(m.y - e.y) <= 5 && (m.x - e.x) * e.dx > -5 && (m.x - e.x) * e.dx < 9 + g : Math.abs(m.x - e.x) <= 9 && (m.y - e.y) * e.dy > -3 && (m.y - e.y) * e.dy < 5 + g);
      while (e.acc >= 1) {
        e.acc--; const fx = e.x + e.dx * 6, fy = e.y + e.dy * 3; if (e.t > 12 || !z.inside(fx, fy) || z.tileSolid(fx, fy)) { F.shake(z, 6, 0.25); z.remove(e); F.bits(z, e.x, e.y - 1, { n: 40, glyphs: '[]#=+/', colors: ['#dce4d0', '#6c7a68', '#c8e4ff'], speed: 30, life: 0.8, up: 5, w: 8, h: 5 }); say('the cold breath is out at', e.x + ',' + e.y); return; } e.x += e.dx; e.y += e.dy;
        for (const m of z.entities.slice()) {
          if (!foe(m) || !box(m, 0)) continue; if (m.boss) { if (m !== e.hit) { e.hit = m; W.damageEnemy(m, Math.round(G.stats().atk * 2), { src: 'shield', at: { x: m.x, y: m.y } }); } e.t = 99; continue; }
          const x = m.x + e.dx, y = m.y + e.dy; m.stun = Math.max(m.stun || 0, 0.4); if (z.inside(x, y) && !z.tileSolid(x, y) && !z.tileSolid(x + e.dx * 2, y)) { m.x = x; m.y = y; } else if (!(z.t < (m.crushT || 0))) { m.crushT = z.t + 1; W.damageEnemy(m, Math.round(G.stats().atk * 2), { src: 'shield', at: { x: m.x, y: m.y } }); F.shake(z, 4, 0.15); }
        }
      }
      for (const p of z.projectiles.slice()) if (!p.fromPlayer && box(p, 0) && p.dx * e.dx + p.dy * e.dy < 0) z.projectiles.splice(z.projectiles.indexOf(p), 1);
    } });
  RL.hand({ id: 'holdbreath', name: 'a cold breath', color: '#c8e4ff', verb: 'let him out', auto: true, n: () => G.qty('holdbreath'), can: () => G.qty('holdbreath') > 0, use(z, a, b) {
    const p = z.player, x = p.x + a * 7, y = p.y + b * 4; if (z.tileSolid(x, y)) { z.float(p.x, p.y, 'there\'s a wall in the way', '#a8c0d0', 0.9); return false; } if (!G.take('holdbreath', 1)) return false;
    z.spawn({ kind: 'holdwalker', id: 'holdwalker' + z.t, x, y, dx: a, dy: b, face: a < 0 ? -1 : 1 }); F.bits(z, x, y, { n: 40, glyphs: '*+\'.', colors: ['#c8e4ff', '#e8f4ff'], speed: 30, life: 0.8 }); W.log('The frost comes out of the bottle and stands up as a knight.', 'c-magic'); say('a cold breath', a, b); return true;
  } });

  // the sergeant's whistle (Marjoram's, for the lilac plate): they come at a run
  I({ id: 'holdwhistle', name: 'a sergeant\'s whistle', carried: true, color: '#d8c060', desc: 'A brass whistle with a pea in it. (in the realm, use it from your hand: whatever is fighting on your side comes to you at once)', meta: art('carried', `
    _____
   /  o  \\__
  |  (_)  __|
   \\_____/`) });
  const mates = (z) => z.entities.filter((e) => (e.ally || e.kind === 'lichrisen') && !e.dead);
  RL.hand({ id: 'holdwhistle', name: 'the whistle', color: '#d8c060', verb: 'blow the whistle', auto: true, can: (z) => G.has('holdwhistle') && mates(z).length > 0, use(z, a, b) {
    const p = z.player; F.wave(z, p.x, p.y, { r: 30, t: 0.5, glyphs: ')·', color: '#ffe890' }); let i = 0; for (const e of mates(z)) { const s = i++ % 2 ? -1 : 1, x = p.x + a * 7 + (b ? s * (i > 1 ? 9 : 0) : 0), y = p.y + b * 4 + (a ? s * (i > 1 ? 4 : 0) : 0), q = z.tileSolid(x, y) ? RL.freeNear(z, p.x, p.y) : { x, y }; if (!q) continue; e.to = { x0: e.x, y0: e.y, x: q.x, y: q.y, t: 0, d: Math.max(0.15, dist(e, q) / 85) }; if (e.kind === 'holdman' || e.kind === 'holdwalker') { e.dx = a; e.dy = b; e.face = a < 0 ? -1 : a > 0 ? 1 : e.face; DRAWN(e); } } say('the whistle brings', i); return true;
  } });
  const run = (z, dt) => { for (const e of z.entities) if (e.to && (e.ally || e.kind === 'lichrisen')) { const q = e.to; q.t += dt; const k = Math.min(1, q.t / q.d); e.x = Math.round(q.x0 + (q.x - q.x0) * k); e.y = Math.round(q.y0 + (q.y - q.y0) * k); if (k >= 1) e.to = null; } };
  G.on('worldframe', (z, dt) => { S.clock += dt; if (!z.dying) run(z, dt); });
  TWL.gearDraw.push((pen, t, z) => movers(pen, z));

  // ================================================================ what each creature is worth, and where the iron comes from
  const IRON = { holdknight: 1, holdchain: 0.55, holdcrab: 0.3, holdthrow: 0.2, holdred: 0.15, holdsapper: 0.15 };
  G.on('kill', (e, z) => { if (!z.def || z.def.realm !== 'hold' || !e.squad || e.boss) return; G.gain(RL.ff('hold', 'creature')); if (Math.random() < (IRON[e.enemy] || 0)) { const n = e.enemy === 'holdknight' ? 2 : 1; G.give('holdiron', n); z.float(e.x, e.y - 2, '+ iron', '#c8d0c0', 0.9); } });

  // ================================================================ things that lie about: chests, the lump, what the six leave
  const put = (id, e) => TWL.beetles.add(G.data.zones[id], e);
  const loot = (k, items) => Object.assign((e, z) => { const n = RL.ff('hold', 'creature', k); G.gain(n); z.float(e.x, e.y, '+' + G.fmt(n), '#f4d35e', 1.3); for (const [i, q] of items || []) G.give(i, q); }, { has: () => ({ items, fireflies: RL.ff('hold', 'creature', k) }) });   // has: for the reading glasses (lich-gear.js)
  const box = (id, x, y, o) => Object.assign({ kind: 'chest', id: 'hold_' + id, x, y, glyph: '▣', color: '#d8a850', emptyText: 'The chest is empty now.', sprite: ['.===.', '[_▣_]'], spriteAnchor: { x: 2, y: 1 }, footprint: true, spriteColor: () => '#e0b060', spriteBg: () => '#4a3018' }, o);
  put(C1, box('gate', 54, 33, { name: 'a chest by the spears', text: 'There\'s a purse under a spare broom head, and some iron under the purse.', onOpen: loot(6, [['holdiron', 2]]) }));
  put(C1, box('wash', 147, 13, { name: 'a laundry basket', text: 'You go through all the pockets.', emptyText: 'There\'s nothing left but odd socks.', sprite: ['.~%~.', '\\###/'], onOpen: loot(6, [['holdiron', 1], ['healpotion', 1]]) }));
  put(C1, box('bunk1', 31, 52, { name: 'a chest at the foot of a bed', text: 'There are socks on top, and a goblin\'s savings underneath.', onOpen: loot(5, [['holdiron', 1]]) }));
  put(C1, box('bunk2', 31, 73, { name: 'a chest at the foot of a bed', text: 'You take everything out of the chest except the spoons, and there are a lot of spoons.', onOpen: loot(5, [['holdiron', 1]]) }));
  put(C1, box('hoard1', 103, 62, { name: 'a chest', text: 'The goblins have painted their name over an older one on the lid, and the chest is nearly full.', onOpen: loot(16, [['holdiron', 3]]) }));
  put(C1, box('hoard2', 103, 67, { name: 'a chest', text: 'The goblins have counted all this and written the number inside the lid. It\'s been crossed out, and there\'s a smaller number next to it.', onOpen: loot(16, [['healpotion', 2]]) }));
  put(C2, box('passage', 40, 56, { name: 'a chest in a niche', text: 'None of the statues in the passage is looking this way.', onOpen: loot(14, [['holdiron', 2]]) }));
  const POWDER = [{ id: 'altar1', x: 99, y: 43, line: Array.from({ length: 11 }, (_, i) => [99 + (i % 4 === 3 ? 1 : 0), 28 + i]) }, { id: 'altar2', x: 242, y: 22, line: Array.from({ length: 9 }, (_, i) => [242 + (i % 4 === 3 ? 1 : 0), 23 + i]) }];
  // which one stands on powder is settled once a game
  const bad = () => { const m = mem(); if (m.powder == null) m.powder = Math.random() < 0.5 ? 1 : 0; return POWDER[m.powder]; };
  for (const q of POWDER) put(C2, box(q.id, q.x, q.y, { name: 'a chest on an altar', text: 'You lift the lid, and some very old candle smoke comes out.', really: (e) => !e.open && bad() === q && !mem().wet && 'gunpowder underneath', holds: (e) => (e.open ? '' : RL.inside(loot(12, [['holdiron', 2]]).has())), onOpen(e, z) { loot(12, [['holdiron', 2]])(e, z); if (bad() !== q || mem().wet) return; W.log('Something under the altar has started to hiss.', 'c-bad'); say('the altar on powder'); const at = { x: q.x, y: q.y - 2, secs: 2.2 }; HD.fxMob.keg(z, at); RL.blow(z, { cells: RL.disc(at.x, at.y, 30), tell: 2.2, raw: RL.T.raw('hold', 'worst') * RL.scale('hold').atk, name: 'an altar full of powder', heavy: true, hazard: true, knock: 4, onLand: (zz) => HD.fxMob.boom(zz, at) }); } }));
  // the line of grains ends at the keg it was spilt from. Empty that first, and the altar has nothing to go off with
  const kegs = (z) => { const q = bad(); if (z.id !== C2 || z.find('hold_powderkeg')) return; const [x, y] = q.line[q.id === 'altar1' ? 0 : q.line.length - 1]; z.spawn({ kind: 'thing', id: 'hold_powderkeg', x, y, solid: true, footprint: true, name: mem().wet ? 'an empty keg' : 'a keg', verb: () => (mem().wet ? null : 'pull the bung out'), sprite: ['.-=-.', '|###|', '\'-=-\''], spriteAnchor: { x: 2, y: 1 }, spriteColor: (ch) => (ch === '#' ? '#6a5038' : '#c89858'), spriteBg: () => '#4a3018', desc: 'A goblin keg, at one end of the line of black grains.',
    onBump(e) { if (mem().wet) return W.logOnce('hold:wet', 'The keg is empty.', 'muted'); mem().wet = true; e.name = 'an empty keg'; W.fx.bits(z, x, y + 1, { n: 30, glyphs: '.:;', colors: ['#2f2a28', '#5a5048'], speed: 12, life: 0.9, w: 6, h: 2 }); W.log('You pull the bung out, and the powder runs away over the wet flags and washes the black line away with it.', 'c-ff'); say('the keg by the altar is emptied'); } }); };
  // what is left of the lump, at the bottom of the stairs it went down
  const lumpBits = (z) => { if (z.id === C2 && mem().lump && !z.find('hold_lumpbits')) z.spawn(box('lumpbits', 221, 124, { name: 'what\'s left of the lump', sprite: [' ,##. ', '(####)'], spriteAnchor: { x: 2, y: 1 }, spriteColor: () => '#b8c0b0', spriteBg: () => '#2a2e2a', text: 'The lump has come apart along its seams. You take as much iron as you can lift.', emptyText: 'The rest of the lump is too heavy.', onOpen: loot(6, [['holdiron', 8]]) })); };
  // the helm and the colours, where the armour came down. They lie there until you have them
  const LEFT = [['holdhelm', 108, 'a horned helmet', ['\\.---./', ' |o -| ', ' \'|||\''], '#c8d4b0', 'You pick up the horned helmet. One of the eyeholes has green glass in it.'], ['holdcolours', 154, 'a flag on a short pole', ['|~~~~.', '|~##~/', '|~~~~\'', '|     '], '#8ac08a', 'You look round before you take the flag, but nobody stops you.']];
  const leaves = (z) => { if (z.id !== C2 || !dead()) return; for (const [id, x, name, sprite, col, text] of LEFT) if (!G.has(id) && !G.state.everHad[id] && !z.find('left_' + id)) z.spawn({ kind: 'thing', id: 'left_' + id, x, y: 108, name, verb: () => 'pick it up', solid: true, sprite, spriteAnchor: { x: 2, y: 1 }, footprint: true, spriteColor: () => col, spriteBg: () => '#28301e', light: { radius: 7, color: '#ffe8b0', intensity: 0.9 }, desc: 'The six knights left this behind.', onBump(e, zz) { zz.remove(e); G.give(id); W.log(text, 'c-ff'); } }); };
  // the seedling: one, ever, from under the tree. The forest's (dwseedling); without it there's nothing to take
  const seedling = (z) => { if (z.id !== C1 || !G.data.items.dwseedling || mem().seedling || z.find('hold_seedling')) return; z.spawn({ kind: 'thing', id: 'hold_seedling', x: 40, y: 114, glyph: 'ψ', color: '#a0e080', name: 'a seedling', solid: true, verb: () => 'dig it up', light: { radius: 2, color: '#c0f0a0', intensity: 0.5 }, desc: 'A seedling from the only live tree in the building, growing in the one place where the evening comes in.', onBump(e, zz) { mem().seedling = true; zz.remove(e); G.give('dwseedling', 1); W.log('The seedling comes up with a ball of earth on its roots, and a goblin\'s button in the earth.', 'c-ff'); say('the seedling'); } }); };

  // the card, on the wall of the mess
  put(C1, Object.assign(RL.card({ boss: 'knights', text: 'The Watch is asked to line the steps, at seven, in step.\n\n x  x  x  x  x  x', torn: 'torn' }), { x: 176, y: 6 }));

  // ================================================================ the kobold in the cell, who sells through the bars, for bread
  const BREAD = ['dwbread', 'dwbramble', 'nightbun', 'bun', 'honeycake'], bread = () => BREAD.find((id) => G.data.items[id] && G.qty(id) > 0), KB = RL.kobold;
  put(C2, { kind: 'npc', id: 'hold_seller', x: 118, y: 62, name: 'a kobold in a cell', glyph: 'k', color: '#c8a070', nearBg: '#3a3020', sprite: ['/\\_/\\', '(o.o)'], spriteAnchor: { x: 2, y: 0 }, footprint: true, spriteColor: () => '#dca468', spriteBg: () => '#4a3018', talk(e, z) {
    const m = mem(), t = G.state.playTime || 0; if (!m.sold || t - m.sold.t > 600) m.sold = { t, n: 0 }; const b = bread(), says = [{ who: 'a kobold in a cell', text: m.met ? 'Oh, hello again! Have you brought any bread? I\'ve got plenty of other things to swap for it.' : 'Hello! I\'m not a prisoner, you know. I locked myself in with all my things so that nobody could steal them, and then I ate the key, just to be safe. The only thing I haven\'t got in here is bread.' }, ...(m.met ? [] : [{ who: 'a kobold in a cell', text: 'And I can\'t sleep in here! Whenever that last shield in the passage gets hit, the six of them come marching home through my cell with their boots on. There\'s a big room south of here with their graves in it and no way in, and that\'s where they take the armour off.' }])]; m.met = true;
    if (m.sold.n >= 3) return G.ui.dialog([{ who: 'a kobold in a cell', text: 'No more bread for now, thank you, I\'m full. Could you come back in a while?' }]);
    const buy = (label, fn) => ({ label: label + ' (' + (b ? 'one ' + G.item(b).name.replace(/^(a|an) /, '') : 'he wants bread') + ')', cls: b ? 'ffbtn' : 'cant', fn: () => { if (!b) return W.log('The kobold only wants bread, or something else that\'s been baked.', 'muted'); G.take(b, 1); m.sold.n++; fn(); say('the kobold sells for', b); } });
    G.ui.dialog(says, [buy('two pieces of iron through the bars', () => { G.give('holdiron', 2); W.log('The kobold pushes the iron through the bars with a spoon.', 'c-good'); }), ...(!m.clue ? [buy('something worth knowing', () => { m.clue = true; G.discover('n_holdwatch'); G.ui.dialog([{ who: 'a kobold in a cell', text: 'There\'s a slipper stuck in the wall behind me, and it belongs to a lord. He asked the Watch the way home, and they gave him the place in the middle. He\'d have been all right if he\'d stayed in it, but he got out too soon.' }]); })] : []), { label: 'keep it', esc: true, fn: () => {} }]);
  } });
  G.registerNote({ id: 'n_holdwatch', cat: 'things', title: 'the watch', text: 'Six of them walk side by side, with an empty place left between them. They go straight through walls, and if I stand in the empty place I go with them. Every time they halt, it moves to a different place.\n\n**To call them:** hit a shield that a statue is still holding. The last one, in the passage under the stronghold, calls them home to a big room with their graves in it.' });

  // ================================================================ people, shops
  const arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name }; const nar = (text) => ({ who: '', text }), met = (id) => G.wants.met(id) > 0;
  G.registerWant(Object.assign({}, arts.brannoch, { who: 'brannoch', id: 'brannoch_hold', order: 44, again: 'brannoch1', token: () => 1, if: () => G.has('holdiron'), need: { items: { holdiron: 3 } }, label: 'give him three pieces of the iron', asking: 'show him the black iron', short: 'some of the iron out of the stronghold, to find out what they put in it',
    ask: ['That doesn\'t ring when you knock it. ...Iron ought to. I\'d need three pieces to find out why.'], thanks: [nar('He files a corner off one, puts the filings on his tongue, and thinks about it for some time.'), 'They put porridge in it. ...It makes the iron heavy, and it stops it ringing. Nobody would hear you swing it. I could make you something out of the rest, if you\'d like.'] }));
  G.addStock('brannoch', [{ id: 'holdball', once: true, verb: 'have made', if: () => met('brannoch_hold'), cost: () => RL.costOf('holdball'), line: 'Swing it out wide, away from your knees. ...I should have done that when I tried it.' }, ...RL.gradeStock('holdball')]);
  G.addStock('tansy', RL.gradeStock('holdhelm'));
  // a full set of crests: a seventh suit that stands guard by your own front door
  const suit = (z) => { if (!z || z.id !== 'village' || z.find('hold_suit') || !CRESTS.every(([id]) => G.has(id))) return; const d = z.find('to_house'); if (!d) return; const q = [[3, 1], [-3, 1], [3, 2], [-3, 2], [4, 1]].map(([a, b]) => ({ x: d.x + a, y: d.y + b })).find((c) => !z.blocked(c.x, c.y)); if (q) z.spawn({ kind: 'thing', id: 'hold_suit', x: q.x, y: q.y, solid: true, glyph: 'Ä', color: '#d8dcc8', name: 'a suit of armour', desc: 'A suit of armour with all six of its crests. It guards the door so well that the milk can\'t get in.' }); };
  G.on('zone', () => suit(W.zone));

  // ================================================================ calling them back
  RL.rematch({ boss: 'knights', key: 'hold', zone: C2, name: 'the six', several: true, again: { who: 'the six knights', zone: 'tw_hold', at: () => HD.RUIN.mid, how: 'Show something you won here to the six helmets on the pedestal, in the ruin.' }, drops: { armour: 'holdplate', weapon: 'holdspear', rare: 'holdbreath', oneoffs: CRESTS.map((c) => c[0]), everyWin: true },
    rounds: { 1: { name: 'a seventh', setup(e, z) { e.seventh = true; } }, 2: { name: 'the tombs get up', setup(e, z) { e.risers = true; } } } });
  const pedestal = HD.pedestal;
  HD.pedestal = (z) => {
    const m = mem(); if (!dead() || m.trophy) return pedestal(z); if (RL.again('knights')) return W.log('You can hear counting from down there, up to six, over and over.', 'muted');
    const have = HD.trophies(); if (!have.length) return pedestal(z); const it = G.item(have[have.length - 1]).name;
    RL.call('knights', { who: 'the pedestal', text: 'Six carved helmets are looking the other way again. If you stood ' + it + ' up here for a moment, they\'d all look round.', label: 'show them ' + it, no: 'let them rest', onCall: (zz) => { F.shake(zz, 4, 0.9); W.log('All six helmets grind round to look at you, and you can feel marching under your boots.', 'c-ff'); HD.reset(); say('called back'); } });
  };

  const enter = HD.enter; HD.enter = (z) => { enter(z); lumpBits(z); kegs(z); leaves(z); seedling(z); if (z.id === C2) { const q = bad(); F.add(z, { life: 1e9, still: true, draw(pen) { if (!mem().wet) q.line.forEach(([x, y], i) => { pen.put(x, y, '.:·'[i % 3], [96, 88, 82], [18, 14, 14]); if (i % 3 === 0) pen.put(x + 1, y, '.', [80, 74, 70]); }); } }); } drillIn(z); };
  G.on('realmboss', (id) => { if (id !== 'knights') return; const z = W.zone; if (z && z.id === C2) TWL.rfx.later(z, 2.2, () => leaves(z)); });
  HD.leaves = leaves;

  // ================================================================ THE DRILL: the lilac plate
  // Six dummies on the raked yard go through the watch's four figures round an empty place. Stay in it and in step, through all four.
  // Leave it, and they stop. The figures are the boss's own (HD.FIG), at three fifths of the size and round the yard's middle.
  const YC = { x: 95, y: 110 }, HC = { x: 131, y: 108 }, SMALL = 0.62, ORDER = ['rank', 'crossing', 'wheel', 'ring'], EACH = 8, GET = 2.4;   // seconds a figure moves; seconds to find the new empty place
  const cell = (q) => ({ x: YC.x + (q.x - HC.x) * SMALL, y: YC.y + (q.y - HC.y) * SMALL }), won = () => TWL.plates.got('lilac');
  put(C1, { kind: 'thing', id: 'hold_drillbell', x: 95, y: 129, solid: true, glyph: '&', color: '#f0d070', sprite: [' .-. ', ' |o| ', '/___\\'], spriteAnchor: { x: 2, y: 1 }, footprint: true, spriteColor: () => '#f0d070', spriteBg: () => '#4a3a18', name: 'a drill bell', verb: () => 'ring it', desc: 'A bell with DRILL on the frame. Underneath, in smaller letters, it says IN STEP THIS TIME.', onBump: (e, z) => ringDrill(z) });
  const drillIn = (z) => { z.drill = null; };
  function figure(z, X) { const id = ORDER[X.n], q = HD.FIG[id], K = X.K = { n: X.n, a0: 0, sg: 1, ax: 'x' }; q.set(K, { x: HC.x, y: HC.y - 30 }); if (id === 'ring') K.o = { x: HC.x, y: HC.y }; X.gap = id === 'ring' ? 6 : id === 'crossing' ? 3 : q.mid[X.n % q.mid.length]; X.t = -GET; X.was = X.at; }
  const places = (X) => { const q = HD.FIG[ORDER[X.n]], t = Math.max(0, X.t), N = 7, L = []; for (let i = 0; i < N; i++) { const p = cell(q.at(X.K, i, t)); if (X.t < 0 && X.was) { const k = Math.min(1, (X.t + GET) / 1.1), s = k * k * (3 - 2 * k), w = X.was[i]; p.x = w.x + (p.x - w.x) * s; p.y = w.y + (p.y - w.y) * s; } L.push(p); } return L; };
  function ringDrill(z) {
    if (z.drill) return; if (z.squads && z.squads.yard) return W.log('There\'s a goblin squad on the sand already.', 'muted'); const X = z.drill = { n: 0, at: null, off: 0 }; X.at = Array.from({ length: 7 }, (_, i) => ({ x: YC.x + (i - 3) * 9, y: YC.y })); figure(z, X); say('the drill begins');
    W.log('Six more dummies get up out of the sand and line up on the chalk, with one place left empty.', 'c-ff');
    F.add(z, { life: 1e9, layer: 'ground', until: () => z.drill !== X, draw(pen, t) { const g = X.at[X.gap]; if (!g) return; const hurry = X.t < 0 ? 0.6 + 0.4 * Math.sin(t * 12) : 1; for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) pen.glow(g.x + i, g.y + j, X.off > 0 ? [255, 150, 90] : [200, 180, 255], (Math.abs(i) === 4 || Math.abs(j) === 2 ? 0.18 : 0.3) * hurry); D.lights(pen, g.x, g.y, t, 0.8); } });
    F.add(z, { life: 1e9, layer: 'air', until: () => z.drill !== X, draw(pen, t) { X.at.forEach((g, i) => { if (i === X.gap) return; const x = Math.round(g.x), y = Math.round(g.y), hop = Math.floor(t * 4 + i) % 2 && X.t > 0 ? 1 : 0; [' .^. ', '(" ")', '--|--', '  |  '].forEach((r, j) => Array.from(r).forEach((ch, a) => { if (ch !== ' ' || j === 1) pen.put(x - 2 + a, y - 2 + j - (j < 2 ? hop : 0), ch, j === 1 ? [255, 190, 90] : [200, 170, 120], j === 1 ? [128, 60, 18] : null); })); pen.mix(x, y + 2, [0, 0, 0], 0.5, true); }); } });
  }
  const over = (z, why) => { z.drill = null; W.log(why, 'c-bad'); say('the drill stops:', why); };
  const frame = HD.frame;
  HD.frame = (z, dt) => {
    frame(z, dt); const X = z.drill, p = z.player; if (!X || z.dying) return; X.t += dt; X.at = places(X); const g = X.at[X.gap], inn = Math.abs(p.x - g.x) <= 4.6 && Math.abs(p.y - g.y) <= 2.6;
    if (X.t < 0) return; X.off = inn ? 0 : X.off + dt; if (X.off > 0.45) return over(z, 'You\'re out of place. The six pumpkins all turn to look at you, and then lie down in the sand again.'); if (X.t < EACH) return;
    if (++X.n < ORDER.length) { say('drill: figure', X.n); return figure(z, X); } z.drill = null; say('the drill is done'); F.wave(z, p.x, p.y, { r: 24, t: 0.6, glyphs: '°·', color: '#d8c0ff' });
    if (!won()) TWL.plates.win('lilac', 'You get through all four without a step out of place. One of the dummies holds out a lilac plate to you, which it\'s been using as a shield.'); else W.log('You get through all four without a step out of place, and the dummies salute.', 'c-good');
  };
  RL.plate('lilac', { gift: 'holdwhistle' });
  HD.DRILL = { ringDrill, places };
})();
