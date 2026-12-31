// The dragon (69, part 3): what comes home from it: materials, gear, stock, the hour bough, the rematch, the card, notes.
// Which pieces, where they're made and what they cost: docs/wiki/71-realm-build.md section 6. (The yellow plate, the wants and the
// suit are the castle's: castle-set.js.) Everything a piece does shows on the map: gearDraw below, over the player, in every zone.
(function () {
  const W = G.world, fx = W.fx, RL = G.realm, D = RL.dragon, TWL = G.twilight, A = window.REALM_ANCHORS, AS = W.CELL_ASPECT, I = G.registerItem;
  const art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), { worn, grade } = TWL.gear, say = (...a) => console.log('[dragon-set]', ...a), foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden;
  // half: half a tick, in seconds, at grades 1 and 3; owe: seconds a blow comes in over, the same; minute: the spare minute's wait;
  // back: the six seconds; fresh: how long a spell is fresh; first, firstClaw: what the first win leaves
  const N = { half: [0.1, 0.17], owe: [6, 9], minute: 60, back: 6, fresh: 1, first: 10, firstClaw: 2 };

  // ================================================================ what it leaves
  I({ id: 'dragonscale', name: 'a dragon scale', plural: 'dragon scales', color: '#c8c060', meta: art('ingredients', String.raw`
    .-----.
   /  .-.  \
  |  /   \  |
  |  \   /  |
   \  '-'  /
    '.   .'
      '-'`), desc: 'A scale as big as a tea tray, green one way and gold the other. It stayed warm for a whole day after you picked it up.' });
  I({ id: 'dragonclaw', name: 'a dragon\'s claw', plural: 'dragon\'s claws', color: '#e2d6b8', meta: art('ingredients', String.raw`
     .--.
    (    )
     \   \
      '.  \
        '. \
          '.|`), desc: 'A claw as long as your forearm, with a groove worn in it from holding on to a clock.' });
  I({ id: 'dragonsecond', name: 'a second and a half', plural: 'seconds and a half', color: '#d8c8ff', use: () => now(), meta: art('ingredients', String.raw`
      ___
     |___|
     /   \
    |  .  |
    |  |. |
     \___/`), desc: 'A second and a half that came off the clock with the hand. It\'s kept in a jar so that it can\'t get away. (use it: everything you\'re waiting for is ready at once)' });
  I({ id: 'dragonnapkin', name: 'a napkin folded like a swan', color: '#f0ece4', meta: art('keepsakes', String.raw`
      __
     (  >
      \ \   _.
     __\ \_/ /
    \________/`), desc: 'A napkin folded like a swan. It was stuck behind one of the dragon\'s back teeth, and it\'s still beautifully ironed.' });
  I({ id: 'dragoncard', name: 'somebody\'s place card', color: '#f0e6d0', meta: art('keepsakes', String.raw`
    .-----------.
    |  Table 9  |
    |  ~~~ ~~~  |
    '-----------'`), desc: 'A place card for table nine, by the window. The dragon has licked the name off.' });
  I({ id: 'dragontooth', name: 'a tooth the size of a door', color: '#ece2c4', meta: art('keepsakes', String.raw`
     .-------.
    /    |    \
    |    |    |
    |   o|    |
    |    |    |
     \   |   /
      '. | .'
        '-'`), desc: 'One of the dragon\'s teeth. It has two holes down one side, just right for hinges.' });

  // ================================================================ the two made pieces
  const third = (id) => grade(id) >= 3;
  Object.assign(G.ABILITIES, { ontick: 'a blow that lands as it ticks counts double (js/content/realm/dragon-set.js; the minute hand)', lateblow: 'a blow comes in over some seconds, and food or drink stops the rest of it (js/content/realm/dragon-set.js; the scale from under the clock)' });
  RL.gear({ id: 'dragonhand', name: 'the minute hand', ability: 'ontick', color: '#c8c4e8', third: 'the tick lasts nearly twice as long', does: 'it ticks once a second, and a blow that lands on the tick does double', meta: art('gear', String.raw`
        ^
       /|\
       |||
       |||
      /( )\
      \( )/
       |||
       (o)`), desc: 'The end of the big hand, with a grip on it. Brannoch keeps setting it, but it goes back to the right time whenever he looks away.' });
  RL.gear({ id: 'dragonshield', name: 'a scale from under the clock', ability: 'lateblow', color: '#a8b050', third: 'a blow comes in over nine seconds', does: () => 'blows hurt you over ' + (third('dragonshield') ? 'nine' : 'six') + ' seconds, and eating or drinking stops the rest', meta: art('gear', String.raw`
     .-------.
   .'  .---.  '.
  /  .' XII '.  \
 |  |    |    |  |
 |  |    o--  |  |
  \  '.     .'  /
   '.  '---'  .'
     '-------'`), desc: 'The scale that the dragon lay on all those years. The clock has worn a round place in it, which is always half a minute slow.' });

  // ---- the minute hand: how far from the tick this moment is, in seconds
  const off = (z) => { const f = z.t % 1; return f > 0.5 ? f - 1 : f; }, half = () => N.half[third('dragonhand') ? 1 : 0];
  G.on('meleeHit', (info) => {
    if (!worn('dragonhand') || !(info.amount > 0) || Math.abs(off(info.z)) > half()) return; RL.times(info, 2); const z = info.z, q = info.at || info.e; z.float(q.x, q.y - 2, 'tick', '#ffe08a', 0.6);
    fx.wave(z, q.x, q.y, { r: 9, t: 0.25, glyphs: '|/-\\', color: '#ffe08a' }); fx.bits(z, q.x, q.y, { n: 14, glyphs: '*\'.', colors: ['#ffe08a', '#ffffff', '#ffb050'], speed: 28, life: 0.45, up: 5 });
  });

  // ---- the scale: what is still to come in, blow by blow
  let owe = [], dripping = false; const owed = () => owe.reduce((n, q) => n + q.left, 0), late = {};
  G.on('playerHurt', (info) => { if (dripping || !worn('dragonshield') || info.amount < 4) return; const secs = N.owe[third('dragonshield') ? 1 : 0]; owe.push({ left: info.amount - 1, per: (info.amount - 1) / secs, src: info.src }); say('to come:', info.amount - 1, 'over', secs, 's'); info.amount = 1; });
  function drip(z, dt) {
    if (!owe.length) { late.t = 0; return; } late.t = (late.t || 0) + dt; if (late.t < 0.5) return; let n = 0; const src = owe[0].src; for (const q of owe) { const k = Math.min(q.left, q.per * late.t); q.left -= k; n += k; } owe = owe.filter((q) => q.left > 0.01); late.t = 0; late.over = (late.over || 0) + n; n = Math.floor(late.over + 1e-6); late.over -= n; if (!n) return;
    if (n < G.state.hp) { G.state.hp -= n; z.float(z.player.x, z.player.y, '-' + n, '#e08a6a', 0.5); return; } dripping = true; owe = []; try { if (!spared(z, n)) W.hurtPlayer(n, src || 'a blow from a moment ago'); } finally { dripping = false; }
  }
  const stopped = () => { if (!owe.length) return; const z = W.zone, n = Math.round(owed()); owe = []; if (z) { z.float(z.player.x, z.player.y - 2, n + ' never comes', '#c8d070', 1); fx.wave(z, z.player.x, z.player.y, { r: 8, t: 0.3, glyphs: '°·', color: '#c8d070' }); } say('stopped', n); };
  G.on('ate', stopped); G.on('bottle', stopped);

  // ================================================================ the last six seconds: what the spare minute and spare time go by
  // a recording of its own, kept only while something wants it (the clock's own pale ones have theirs: dragon-life.js)
  const HAND = 'dragonminute'; let rec = null; const wants = () => G.has(HAND) || G.skills.has('hour_y');
  function record(z, dt) {
    if (!wants()) { rec = null; return; } if (!rec || rec.z !== z) { rec = { z, player: z.player, get t() { return z.t; } }; rec.tick = RL.pale.record(rec, N.back * RL.pale.HZ + 2); rec.at = [z.player.x, z.player.y]; }
    const p = z.player, moved = rec.at[0] !== p.x || rec.at[1] !== p.y, on = z.id === 'tw_clock' ? D.pushing(z) : !moved && W.held.size > 0 && !RL.carried(z) && z.blocked(p.x + (p.dx || 0), p.y + (p.dy || 0)); rec.at = [p.x, p.y]; if (on && rec.paleRec.act !== 'hit') RL.pale.note(rec, 'push');
    rec.tick(dt); const L = rec.paleRec.all; for (let i = L.length - 1; i >= 0 && L[i].hp == null; i--) L[i].hp = G.state.hp;
  }
  G.on('meleeHit', () => { if (rec) RL.pale.note(rec, 'hit'); }); G.on('verb', (id) => { if (rec && id === 'vault') RL.pale.note(rec, 'leap'); });

  // ---- the spare minute: a pale you does them over again, beside you. Its blows are blows; on the clock its pushing pushes, and
  // anywhere else each one is told to the zone: G.on('palepush', (z, { x, y, dx, dy }) => ...)
  I({ id: 'dragonminute', name: 'the spare minute', carried: true, color: '#c8d8ff', does: 'press e, and a pale you repeats your last six seconds beside you', meta: art('carried', String.raw`
       (_)
     .--"--.
    /  .    \
   |   |     |
   |   o--   |
    \  [▪]  /
     '-----'`), desc: 'The last minute-stone off the castle clock, in a watch case that won\'t quite shut.' });
  let ghost = null; const wait = () => W.cd.verbs[HAND] || 0;
  RL.hand({ id: HAND, name: 'the spare minute', color: '#c8d8ff', verb: 'do it again', auto: true, can: () => G.has(HAND), use(z) {
    if (wait() > 0) { W.logOnce('cd:' + HAND, 'The spare minute has to run all the way round again first.', 'muted'); return false; } const S = rec && rec.z === z ? rec.paleRec.all.slice(-N.back * RL.pale.HZ) : []; if (S.length < 20) { W.logOnce('spare:none', 'You haven\'t done anything here yet that it could do again.', 'muted'); return false; }
    ghost = { z, S: S.map((q) => Object.assign({}, q)), i: 0, out: 0 }; W.cd.verbs[HAND] = G.tune('cd.' + HAND, N.minute); const s = S[0], p = z.player, mine = ghost; fx.wave(z, p.x, p.y, { r: 12, t: 0.4, glyphs: '░·°', color: '#c8d8ff' }); fx.wave(z, s.x, s.y, { r: 10, t: 0.4, glyphs: '░·', color: '#ffffff' });
    fx.add(z, { life: 1e9, until: () => ghost !== mine, draw(pen) { RL.pale.draw(pen, mine.S, Math.min(mine.S.length - 1, Math.floor(mine.i)), mine.out ? Math.max(0, 1 - mine.out * 1.6) : 1); } }); say('six seconds over again:', ['hit', 'push'].map((k) => S.filter((q) => q.act === k).length + ' ' + k).join(', ')); return true;
  } });
  function again(z, dt) {
    if (!ghost) return; if (ghost.z !== z) { ghost = null; return; } if (ghost.out) { z.sparePush = 0; if ((ghost.out += dt) > 0.7) ghost = null; return; }
    // it can't walk through the hand: where the recording has you further round than the hand is now, it stands and pushes till there's room (3 s more at the most)
    const from = Math.floor(ghost.i), next = ghost.S[Math.min(ghost.S.length - 1, from + 1)], shut = z.id === 'tw_clock' && next.act === 'push' && (ghost.late || 0) < 3 && D.life.past(z, next);
    if (shut) { ghost.late = (ghost.late || 0) + dt; z.sparePush = 1; return; } ghost.i += dt * RL.pale.HZ; const n = Math.min(ghost.S.length - 1, Math.floor(ghost.i));
    for (let j = from; j < n; j++) { const s = ghost.S[j]; if (s.act === 'hit') strike(z, s); if (s.act === 'push') G.emit('palepush', z, s); }
    z.sparePush = z.id === 'tw_clock' && ghost.S[n].act === 'push' && D.life.touching(z, ghost.S[n]) ? 1 : 0; if (ghost.i >= ghost.S.length) { ghost.out = 0.01; z.sparePush = 0; }
  }
  function strike(z, s) {
    if (z.id === 'tw_clock' && z.brain) return D.life.strike(z, s); let e = null, at = null; for (let k = 1; k <= 4 && !e; k++) { const x = s.x + s.dx * k, y = s.y + s.dy * k; for (const q of z.entities) if (foe(q) && !(q.flies && !q.grounded)) { at = W.spriteCells(q).find((c) => Math.abs(c.x - x) <= 1 && Math.abs(c.y - y) <= 1); if (at) { e = q; break; } } }
    if (e) W.damageEnemy(e, Math.max(1, Math.round((G.stats().atk - (e.def || 0)) * G.rand(0.85, 1.15))), { src: 'melee', at, pale: true });
  }

  // ---- a second and a half: nothing you're waiting for is still to be waited for
  function now() {
    const c = W.cd, waits = Object.values(c.spells).concat(Object.values(c.verbs), c.block || 0, c.ring || 0, c.lure || 0).filter((v) => v > 0).length; if (!waits) return G.ui.toast('You aren\'t waiting for anything.'); if (!G.take('dragonsecond', 1)) return;
    for (const o of [c.spells, c.verbs]) for (const k in o) o[k] = 0; c.block = c.ring = c.lure = 0; G.ui.toast('You open the jar, and everything you were waiting for is ready.'); say('waits over:', waits); const z = W.zone; if (z) { G.ui.switchTab('outside'); fx.wave(z, z.player.x, z.player.y, { r: 16, t: 0.5, glyphs: '|/-\\', color: '#d8c8ff', thick: 3 }); }
  }

  // ================================================================ who makes them
  const gear = (id) => ({ id, cost: () => RL.costOf(id), if: () => !!G.flag('twDragonDead') });
  G.addStock('brannoch', [gear('dragonhand')].concat(RL.gradeStock('dragonhand'))); G.addStock('tansy', [gear('dragonshield')].concat(RL.gradeStock('dragonshield', 'castlesuit')));
  // the last grade of any made thing: dragon scales worked into it, once a piece. Blades at Brannoch's, the rest at Tansy's
  const LAST = 3, had = (id) => !!(G.zoneData('tw_realm').last || {})[id];
  const rowed = new Set();   // boot may come more than once in a page
  G.on('boot', () => {
    const rows = { brannoch: [], tansy: [] }; for (const d of Object.values(G.data.items)) { const p = A.PIECES[d.id], own = Object.getOwnPropertyDescriptor(d, 'graded'); if (rowed.has(d.id) || !(p && p.by) && !(own && own.value) || !d.graded) continue;   // a piece whose boss can't be called back has no grades
       rowed.add(d.id); const smith = d.slot === 'weapon', plain = () => (d.baseName || d.name).replace(/^(a|an|the) /, 'the ').replace(/, grade \d+$/, '');
      rows[smith ? 'brannoch' : 'tansy'].push({ service: true, key: 'last_' + d.id, verb: 'work in', if: () => !!G.flag('twDragonDead') && G.has(d.id) && !!d.graded && !had(d.id), name: () => LAST + ' dragon scales, into ' + plain(), cost: { items: { dragonscale: LAST } }, desc: 'Raises it one grade past its limit. This only works once on each piece.', onBuy: () => RL.lastGrade(d.id), line: smith ? 'That took all day. ...Careful, it\'s still warm.' : 'There you are, dear. I\'ve hidden the join, so you can\'t see where the dragon starts.' }); }
    for (const who in rows) if (rows[who].length) G.addStock(who, rows[who]);
  });

  // ================================================================ the hour bough
  RL.bough('hour', { name: 'the hour', color: '#e8d08a', desc: 'A branch that came up through the crack the scale left in the bark. Clement says there are twelve leaves on it, and that they turn.', buds: ['a second leaf', 'a slow ring', 'a hard minute', 'a quarter past'],
    f1: ['again', 'A spell you cast within a second of its being ready costs nothing.'], f2: ['early', 'In any fight, the first big mark drawn for you stands a second longer than it should.'],
    x: ['second hand', 'Everything you wait for comes back a fifth sooner.'], y: ['spare time', 'Once between rests, a blow that would kill you puts you back where you were six seconds ago.'] });
  const has = (k) => G.skills.has('hour_' + k);
  // again: when each spell came ready
  const fresh = {}, was = {}; let free = null;
  G.addTune('spellCost', (v) => (free ? 0 : v));
  const cast = W.castSlot; W.castSlot = (n) => { const s = W.spellSlots()[n], z = W.zone; if (s && z && has('f1') && fresh[s.id] && z.t - fresh[s.id] <= N.fresh && !((W.cd.spells[s.id] || 0) > 0)) free = s.id; try { const ok = cast(n); if (ok && free) { z.float(z.player.x, z.player.y - 2, 'again', '#e8d08a', 0.7); say('cast for nothing:', free); } return ok; } finally { free = null; } };
  const freshen = (z) => { for (const id in W.cd.spells) { const v = W.cd.spells[id]; if (was[id] > 0 && v <= 0) fresh[id] = z.t; was[id] = v; } };
  // early: once a fight, and you see it wait: a hand goes once round over the mark
  let quiet = 99, early = true; const blow = RL.blow;
  RL.blow = (z, o) => {
    const B = blow(z, o); if (!early || !has('f2') || !B || B.done || !B.heavy || !B.cells.length) return B; const p = z.player; if (!B.cells.some((c) => Math.hypot(c.x - p.x, (c.y - p.y) * AS) < W.S(4))) return B; early = false; B.tg.delay += 1; say('early: a second longer');
    fx.add(z, { life: B.left(), layer: 'air', until: () => B.done, draw(pen, t) { const c = B.cells.reduce((s, q) => [s[0] + q.x / B.cells.length, s[1] + q.y / B.cells.length], [0, 0]), a = Math.min(1, t) * Math.PI * 2, k = t < 1 ? 1 : Math.max(0, 1 - (t - 1) * 3); if (k <= 0) return; for (let r = 1; r < 9; r += 0.7) pen.put(c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r / AS, '*', fx.fade([232, 208, 138], k)); for (let i = 0; i < 12; i++) pen.put(c[0] + Math.sin(i * Math.PI / 6) * 10, c[1] - Math.cos(i * Math.PI / 6) * 10 / AS, '·', fx.fade([255, 240, 200], k)); } }); return B;
  };
  // second hand: everything with a wait
  const quick = new Set(); G.on('boot', () => { for (const id of Object.keys(G.data.spells).concat(Object.keys(G.data.verbs), HAND)) if (!quick.has(id) && quick.add(id)) G.addTune('cd.' + id, (v) => (has('x') ? v * 0.8 : v)); });
  // spare time: back to where you stood, with what you had left then
  let spent = false; G.on('rested', () => { spent = false; });
  function spared(z, n) {
    if (spent || !has('y') || !rec || rec.z !== z || n < G.state.hp) return false; const S = rec.paleRec.all, q = S[0]; if (!q) return false; spent = true; owe = []; const p = z.player, from = { x: p.x, y: p.y }; G.state.hp = Math.min(G.stats().maxHp, Math.max(q.hp || 0, Math.round(G.stats().maxHp / 4)));
    if (!z.def.walk && !RL.carried(z)) { const c = RL.freeNear(z, q.x, q.y, 20); if (c) { p.x = c.x; p.y = c.y; G.state.pos = { x: c.x, y: c.y }; z.losKey = ''; W._glide = null; } }
    const road = S.map((s) => ({ x: s.x, y: s.y })); fx.add(z, { life: 0.9, layer: 'air', draw(pen, t, k) { const m = Math.floor((1 - k) * (road.length - 1)); for (let j = 0; j <= m; j++) pen.glow(road[j].x, road[j].y, [200, 216, 255], 0.6); pen.put(road[m].x, road[m].y, '@', [255, 255, 255]); } }); fx.wave(z, from.x, from.y, { r: 14, t: 0.4, glyphs: '░·', color: '#c8d8ff' }); fx.wave(z, p.x, p.y, { r: 14, t: 0.5, glyphs: '|/-\\', color: '#ffffff' });
    W.log('That would have killed you, but it\'s six seconds ago again.', 'c-good'); say('spare time: back to', p.x, p.y, 'with', G.state.hp); return true;
  }
  G.on('playerHurt', (info) => { if (!dripping && info.amount >= G.state.hp && spared(W.zone, info.amount)) info.amount = 0; });

  // ================================================================ every frame
  let zone = null;
  G.on('worldframe', (z, dt) => { if (zone !== z) { zone = z; owe = []; early = true; quiet = 0; for (const k in fresh) delete fresh[k]; } if (z.dying) { owe = []; return; } quiet = G.inCombat || z.fight ? 0 : quiet + dt; if (quiet > 5) early = true; record(z, dt); again(z, dt); drip(z, dt); freshen(z); });
  TWL.gearDraw.push((pen, t, z, p) => {
    if (worn('dragonhand')) {   // a hand going round you once a second, and a flash as it comes to the top
      const on = Math.abs(off(z)) <= half(), a = (z.t % 1) * Math.PI * 2, c = on ? [255, 240, 180] : [120, 114, 150]; for (const r of on ? [2, 3, 4, 5] : [3, 4]) pen.put(p.x + Math.sin(a) * r, p.y - Math.cos(a) * r / AS, fx.strokeOf(Math.sin(a), -Math.cos(a) / AS), c);
      if (on) for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) pen.glow(p.x + x, p.y + y, [255, 214, 120], 0.4 * Math.max(0, 1 - Math.hypot(x, y * AS) / 4.5));
    }
    if (owe.length) { const k = Math.min(1, owed() / Math.max(1, G.state.hp)), n = Math.max(1, Math.round(12 * k)); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * Math.PI / 6, r = 6 - 1.2 * ((t * 1.5) % 1); pen.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r / AS, '•', fx.mix([232, 150, 110], [255, 60, 50], k)); } }   // what is still to come, closing in: a full round of twelve is all you have left
    if (has('f1')) for (const id in fresh) if (z.t - fresh[id] < N.fresh) { const k = 1 - (z.t - fresh[id]) / N.fresh; for (let i = 0; i < 16 * k; i++) { const a = -Math.PI / 2 + i * Math.PI / 8; pen.put(p.x + Math.cos(a) * 4, p.y + Math.sin(a) * 4 / AS, '\'', [232, 208, 138]); } }
    if (G.has(HAND) && wait() > 0 && wait() < 0.5) pen.glow(p.x, p.y, [200, 216, 255], 0.6);
  });
  D.set = { owed, off, half, ghost: () => ghost, rec: () => rec };   // for tools/realm/dragon.js

  // ================================================================ calling it back: the spindle, once it's dead (dragon-boss.js D.touch)
  RL.rematch({ boss: 'dragon', key: 'dragon', zone: 'tw_clock', name: 'the dragon', again: { zone: 'tw_clock', at: () => D.at(0, 0), how: 'Turn the brass key in the middle of the clock.' }, drops: { armour: 'dragonscale', weapon: 'dragonclaw', rare: 'dragonsecond', oneoffs: ['dragonnapkin', 'dragoncard', 'dragontooth'] },
    rounds: { 1: { name: 'it starts awake', setup: (B) => { B.awake = true; } }, 2: { name: 'it goes for the small hand as well', setup: (B) => { B.small = true; } } } });
  D.callBack = () => RL.call('dragon', { text: 'Both hands are on seven. There\'s a brass key in the spindle that wasn\'t there before, and it only turns backwards.', label: 'wind it back to ten to seven', no: 'leave it at seven', onCall: (z) => D.wind(z) });
  // what the first win leaves, on top of the fireflies (dragon-boss.js D.won)
  D.firstLeft = () => { G.give('dragonscale', N.first); G.give('dragonclaw', N.firstClaw); G.give(HAND, 1); W.log('One of the minute-stones rolls up against your boot, and you put it in a watch case.', 'c-good'); };

  // ================================================================ its card, and the notes
  const q = D.at(23, 79.5); G.data.zones.tw_clock.entities.push(Object.assign(RL.card({ boss: 'dragon', torn: 'chewed', text: 'I will / will not be attending.\n\nNothing has been crossed out, but there are tooth marks in both of the top corners.' }), { x: Math.round(q.x), y: Math.round(q.y) }));
  G.registerNote({ id: 'n_twclock', cat: 'places', title: 'the castle clock', get text() { return 'The ballroom floor is a clock with hands you can push. The big one comes up to my chest, but I\'ve been over worse than that with the pole.\n\n**The minute-stones:** some of them have a hollow in them, about the size of a beetle.' + (G.flag('twDragonDead') ? '\n\nIt says seven now, and there\'s a key in the spindle that winds it back.' : '\n\n**The big hand** has stood at ten to seven since the evening stopped. It only moves if I push it the way it goes, and only when nothing is leaning on the other side.'); } });
  G.registerNote({ id: 'n_twdragon', cat: 'creatures', title: 'the dragon', get text() { return 'The dragon lies round the outside of the clock and keeps a foot against the big hand.\n\n**The foot:** I can only reach its claws from behind the hand. From the other side, it takes about ten good blows, and then the foot comes off for a few seconds.\n\n**The jaw:** if it bites the floor it has to chew, and its jaw is soft.\n\n**The minutes:** when it drags one back, I\'m still there in that minute, pushing.' + (G.flag('twDragonDead') ? '\n\nIt fell on the lawn at seven o\'clock.' : ''); } });
  G.on('zone', (id) => { if (id === 'tw_clock') G.discover('n_twclock'); }); G.on('clockwoken', () => G.discover('n_twdragon'));
})();
