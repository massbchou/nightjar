// THE CLERK'S HOUSE: the bramble path from the twilight glade, the overgrown front garden and its bone warriors, the
// long hall (the ordeal) and Oswin Fell, the lantern works' old clerk, in his room behind it.
// Spec: docs/wiki/43-twilight-wood.md. Numbers: js/content/twilight-tuning.js. The wood behind the house:
// js/content/twilight-wood.js (loaded first; it sets up G.twilight).
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, TW = window.TWILIGHT_CORE;
  const TWL = G.twilight, LIGHT = TWL.LIGHT;
  // What the people of the twilight look like standing up, wherever they stand (owner, 2026-12-29, of Clement as three rows of sticks: "give
  // this guy a better sprite"). `ink`: a colour for each cell, by letter; a space is the person's own colour.
  const look = (color, rows, inks, ink, o) => ({ color, sprite: rows, spriteAnchor: { x: rows[0].length >> 1, y: rows.length - 1 }, spriteColor: (c, i, j) => inks[(ink[j] || '')[i]] || null, ...o });
  TWL.LOOKS = {
    clement: look('#a9753f', [
      '  .---.    ',
      ' _|___|_ ♣,',
      '  (o o) ♣♣♣',
      '  /\\=/\\  | ',
      ' /[_:_]\\_/ ',
      '  |_|_|    '], { h: '#e0c070', f: '#f0d0a8', m: '#e8e4dc', g: '#7ac86a', w: '#9a7a52' }, [
      '  hhhhh    ',
      ' hhhhhhh gg',
      '  fffff ggg',
      '   mmm   w ',
      '         w ',
      '           ']),
    oswin: look('#8a7ac0', [
      '   ,~~.    ',
      '  ((oo))   ',
      '   \\-=/  | ',
      ' [=]|:|\\_o ',
      '    |:|    ',
      '   _/ \\_   '], { h: '#e8e4f0', f: '#f0d0a8', y: '#ffd27a', b: '#c89060', s: '#6a9ac0' }, [
      '   hhhh    ',
      '  hhffhh   ',
      '   ffff  y ',
      ' bbb     y ',
      '           ',
      '   ss ss   ']),
  };
  const B = T.BONES, SH = T.SHIELD, AR = T.ARCHER, CP = T.CAPTAIN;
  const BONE = '#d8d0b8';
  const rnd = (a, b) => a + Math.random() * (b - a);
  // A tell outlasts its blow by PAD s: the blow is resolved on the creature's own timer (e.act), which can run a frame
  // after the engine has cleared a tell of the same length. A lane tell for a charge stays up through the charge.
  const PAD = 0.15;
  // every creature hit here goes through the armour floor and counts as a hit (11-world-engine.md "Combat")
  function hurt(raw, src, e, opts) {
    const n = Math.max(1, Math.round(W.afterDef(raw) * rnd(0.9, 1.1)));
    W.hurtPlayer(n, src, Object.assign({ hit: true, by: e }, opts || {}));
    // knocked down by one of these blows (the bearer's rush, the captain's lunge): no creature here starts a new blow
    // until you are up again and have a moment (design review 2026-12-19: a landed rush left you down in front of a
    // shield for a bash you couldn't avoid). It belongs to the zone it happened in: every zone's clock starts at 0, so
    // a grace kept across zones froze every creature in the next one (code review 2026-12-19)
    if (opts && opts.down && W.zone) { TWL.downUntil = W.zone.t + opts.down + 0.3; TWL.downZone = W.zone; }
  }
  const mayStrike = (z) => !(TWL.downZone === z && TWL.downUntil > z.t);
  // the archer's arrows knock you down too (they land through the engine, not hurt()): the same grace after them
  // (blind playtest 2026-12-19: an arrow put you down under the captain's swing with no way out)
  G.on('playerHurt', (info) => {
    const z = W.zone;
    // (not the floor archer's: its arrows don't knock you down, and a grace after them froze every creature: code review 2026-12-19)
    if (z && z.id === 'tw_house' && info.src === 'a bone arrow' && info.amount > 0 && !(info.by && info.by.enemy === 'twarcherf')) { TWL.downUntil = z.t + AR.arrowDown + 0.3; TWL.downZone = z; }
  });
  TWL.mayStrike = mayStrike;
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  // Big creatures (scale 3, a sprite with a footprint) are measured from their nearest body cell, not their anchor:
  // bodyDist is cells from p to the nearest cell of e's body; reach() is "next to it" in cells at this zone's scale
  // (1 cell, at every scale: you have to stand next to a body to hit it, so its blows reach exactly as far as yours;
  // a reach of 2 at scale 3 let warriors cut you while you were still stepping in, 2026-12-18 fight bots).
  const bodyCells = (e) => (e.sprite && e.footprint ? W.spriteCells(e) : [{ x: e.x, y: e.y }]);
  const bodyDist = (e, p) => bodyCells(e).reduce((m, c) => Math.min(m, cheb(c, p)), 1e9);
  const reach = () => 1;
  // scale 3: is p straight beside its body (a body cell one step away, four-way)?
  const orthNext = (e, p) => bodyCells(e).some((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) === 1);
  // the cut's row: the cells just outside its body on the side you are on (the whole side, three cells for a 3x3)
  function cutRow(e, p) {
    const cs = bodyCells(e), x0 = Math.min(...cs.map((c) => c.x)), x1 = Math.max(...cs.map((c) => c.x)), y0 = Math.min(...cs.map((c) => c.y)), y1 = Math.max(...cs.map((c) => c.y)), out = [];
    if (p.y < y0) for (let x = x0; x <= x1; x++) out.push({ x, y: y0 - 1 });
    else if (p.y > y1) for (let x = x0; x <= x1; x++) out.push({ x, y: y1 + 1 });
    else if (p.x < x0) for (let y = y0; y <= y1; y++) out.push({ x: x0 - 1, y });
    else for (let y = y0; y <= y1; y++) out.push({ x: x1 + 1, y });
    return out;
  }
  const big = () => W.scale() >= 3;
  function pose(e, spr, anchor) { e.sprite = spr; e.spriteAnchor = anchor || { x: 0, y: spr.length - 1 }; }

  // ======================================================================== bone creatures: shared rules
  // warning tells owned by their creature (defined in twilight-wood.js, shared on G.twilight)
  const { tellOf, clearTells, sweepTells } = TWL;
  // At 0 hp a bone creature falls into a pile (not solid). The pile stands up again after B.rise s at half hp unless
  // you walk onto it first, which scatters it: then it is dead for real (drops, unique bookkeeping). Nothing else
  // (blows, spells, thrown things) touches a pile.
  function toPile(e, z) {
    e.pile = true; e.riseT = B.rise; e.act = null; e.rush = null; e.stuckT = 0; e.staggerT = 0; clearTells(e, z); e.solid = false; e.engaged = false;
    pose(e, big() ? PILE_BIG : ['%'], big() ? { x: 1, y: 1 } : null); e.color = '#a8a090'; e._rgb = W.rgb(e.color);
    W.log((e.pileText || 'The bone warrior') + ' falls apart into a heap of bones.', 'muted');
    console.log('[twilight] pile', e.id, 'at', e.x, e.y);
  }
  function scatter(e, z) {
    if (e.dead || e.scattering) return;
    e.scattering = true;
    console.log('[twilight] scattered', e.id);
    W.log('You kick the bones apart, so they can\'t get up again.', 'muted');
    W.damageEnemy(e, e.hp + 9999, { src: 'scatter', pierce: true });
  }
  function boneDamage(e, amount, opts, z) {
    if (e.scattering) return amount;
    if (e.pile) { W.logOnce('twbones:pile', 'Hitting the heap makes the bones rattle, but it doesn\'t hurt them.', 'muted'); return 0; }   // only stepping on a pile scatters it
    // a warrior working its sword out of the ground takes double (B.stuckMul)
    if (e.stuckT > 0) { amount = Math.round(amount * B.stuckMul); z.float(e.x, e.y - 1, '!', '#f4d35e', 0.4); }
    // a blow that would kill it leaves it on 1 hp as a pile (the engine subtracts what this returns)
    if (amount >= e.hp) { toPile(e, z); return Math.max(0, e.hp - 1); }
    return amount;
  }
  // a pile's own tick: scattered when you stand on it; stands up when its time runs out
  function pileTick(e, z, dt) {
    const p = z.player;
    e.engaged = false; e.atkCd = 99;
    if ((p.x === e.x && p.y === e.y) || W.occupies(e, p.x, p.y)) return scatter(e, z);
    e.riseT -= dt;
    // the last moment before it stands: the bones pull together (a big pile shows it; nothing else changes)
    if (e.riseT > 0) { if (big() && e.riseT < 0.6 && !e.rising) { e.rising = true; pose(e, PILE_RISE, { x: 1, y: 1 }); } return; }
    e.rising = false;
    e.pile = false; e.solid = true; e.hp = Math.max(1, Math.round(e.maxHp * B.riseHp)); e.atkCd = 0.6;   // its plain blow back (code review 2026-12-19: 99 from the pile stuck)
    e.color = e.baseColor || BONE; e._rgb = W.rgb(e.color); e.stand(e);
    W.log((e.pileText || 'The bone warrior') + ' pulls itself back together and stands up.', 'c-bad');
    console.log('[twilight] rose', e.id, 'hp', e.hp);
  }
  // a tell in progress (pose already set): runs fn when its time is up
  // when the wind-up ends, its marks go with it: a mark is there only while a creature winds up, never once the blow
  // is thrown, the arrow loosed or the charge begun (owner 2026-12-19)
  function acting(e, dt) { if (!e.act) return false; e.act.t -= dt; if (e.act.t <= 0) { const a = e.act; e.act = null; if (e._tgs && W.zone) for (const t of e._tgs.slice()) { const i = W.zone.telegraphs.indexOf(t); if (i >= 0) W.zone.telegraphs.splice(i, 1); } a.fn(); } return true; }
  // The engine skips a creature's AI while it is dazed (e.stun: the flash, a bell). A wind-up it was dazed in the
  // middle of is lost (its tell has gone), so it never lands unannounced afterwards. Call first in every AI here.
  function dazed(e, z) {
    if (e._aiT != null && z.t - e._aiT > 0.2 && (e.act || e.rush)) { e.act = null; e.rush = null; clearTells(e, z); if (e.stand) e.stand(e); console.log('[twilight] daze broke the wind-up of', e.id); }
    e._aiT = z.t;
  }
  // slow idle wandering near home, until it notices you
  function idle(e, z, dt) {
    e.wT = (e.wT || rnd(0.5, 2)) - dt;
    if (e.wT > 0) return;
    e.wT = rnd(1.2, 2.6);
    const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
    const nx = e.x + d[0], ny = e.y + d[1];
    if (Math.abs(nx - e.home.x) <= W.S(B.leash) && Math.abs(ny - e.home.y) <= W.S(B.leash)) W.ai.step(e, z, d[0], d[1]);
  }

  // ======================================================================== bone warrior
  // Poses. Scale 1-2: one letter and its sword. Scale 3 (the twilight realm's 3x3 rebuild): a skeleton three cells
  // wide and three rows tall, every pose in the same 3 x 3 box with the same anchor (its middle), so a pose change
  // never pushes its body into a wall or onto you. stand: sword hanging at its side. draw: sword pulled back to cut.
  // raise: sword up over its head in both hands (the chop).
  const WAR = { stand: ['k'], draw: ['k/'], raise: ['†', 'k'] };
  const WAR_BIG = { stand: [' o ', '/H|', '/ \\'], draw: [' o─', '/H ', '/ \\'], raise: ['\\o/', ' H ', '/ \\'], stuck: [' o ', '/H\\', '/┼\\'] };
  WAR.stuck = ['k_'];
  const PILE_BIG = [' o ', '%≡%'], PILE_RISE = [' o ', '/H\\', '%≡%'];
  // which characters of a pose are the sword (drawn steel-grey) and the skull (white)
  const STEEL = { stand: ['2,1'], draw: ['2,0'], raise: ['0,0', '2,0'], stuck: ['1,2'] };
  function warPose(e, k) {
    if (!big()) return pose(e, WAR[k]);
    e.warK = k; e.footprint = true; e.footprintBox = true; pose(e, WAR_BIG[k], { x: 1, y: 1 });   // body: the whole 3x3 box in every pose (review 2026-12-18: outlines differ, so a raise grew onto you)
  }
  const warColor = (ch, i, j, e) => (e.pile ? '#a8a090' : (STEEL[e.warK] || []).includes(i + ',' + j) ? '#c8d0e0' : ch === 'o' ? '#f4efe0' : e.color);
  // the chop's cells: scale 1-2, your cell and the one beyond; scale 3, the same idea scaled to bodies: a lane out of
  // its front toward you, about one world unit wide and one and a half deep (a wider, deeper wedge was six times the
  // old area and the careless fight bot could no longer survive the garden, 2026-12-18)
  function chopCells(e, z, p) {
    const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
    if (!big()) return [{ x: p.x, y: p.y }, { x: p.x + dx, y: p.y + dy }];
    const R = Math.round(W.S(1.5)), vx = (p.x - e.x) / Math.sqrt(W.CELL_ASPECT), vy = (p.y - e.y) * Math.sqrt(W.CELL_ASPECT), vl = Math.hypot(vx, vy) || 1, out = [], mine = bodyCells(e);
    for (let y = e.y - R; y <= e.y + R; y++) for (let x = e.x - R; x <= e.x + R; x++) {
      if (!z.inside(x, y) || z.tileSolid(x, y) || mine.some((c) => c.x === x && c.y === y)) continue;
      const wx = (x - e.x) / Math.sqrt(W.CELL_ASPECT), wy = (y - e.y) * Math.sqrt(W.CELL_ASPECT), wl = Math.hypot(wx, wy) || 1;
      if ((wx * vx + wy * vy) / (wl * vl) < 0.8) continue;
      if (bodyDist(e, { x, y }) <= R - 1 && Math.abs((wx * vy - wy * vx) / vl) <= Math.sqrt(W.CELL_ASPECT) * W.S(0.5) + 0.5) out.push({ x, y });
    }
    return out;
  }
  G.registerEnemy({ id: 'twbones', dayOk: true, spriteWhole: true, noSting: true, name: 'bone warrior', glyph: 'k', color: BONE, hp: B.hp, atk: B.hit, attackSpeed: 1 / B.hitEvery, def: B.def, speed: B.speed, sight: B.sight,
    leash: B.leash, drops: { fireflies: B.ff },
    desc: 'A skeleton in rusty mail, with a sword. It\'s trying to tiptoe, but it rattles.',
    onNotice: () => G.discover('n_twbones'),
    spriteColor: warColor,
    onDamage: boneDamage, ai: warriorAi });
  function warStand(e) { warPose(e, 'stand'); }
  function warriorAi(e, z, dt) {
    if (!e.stand) { e.stand = warStand; warStand(e); e.chopCd = rnd(B.chopEvery[0], B.chopEvery[1]); }
    if (e.pile) return pileTick(e, z, dt);
    dazed(e, z);
    e.chopCd -= dt;
    if (e.stuckT > 0) {
      e.stuckT -= dt;
      if (e.stuckT <= 0) { warStand(e); e.atkCd = Math.max(e.atkCd, 0.4); W.logOnce('twbones:free', 'The bone warrior pulls its sword out of the ground.', 'muted'); }
      return;
    }
    if (acting(e, dt)) return;
    if (!e.engaged) { warStand(e); return idle(e, z, dt); }
    const p = z.player;
    // at scale 3 it fights only from straight beside you (your blows are four-way too); from a diagonal it steps round
    // (second blind playtest 2026-12-18: cuts from a diagonal, where you couldn't hit back, were most of the damage)
    if (big() ? orthNext(e, p) : bodyDist(e, p) <= reach()) {
      if (e.chopCd <= 0 && mayStrike(z)) {
        // the overhead chop: sword up two-handed, a tell over your cell and the one beyond (at scale 3: a lane out of
        // its body toward you, see chopCells), then down. Squares (pulsing !), not a tinted lane: the lane tint was too
        // faint to see on the night floor, and a missed chop is the warrior's opening, so it has to be readable
        e.chopCd = rnd(B.chopEvery[0], B.chopEvery[1]);
        const cells = chopCells(e, z, p);
        warPose(e, 'raise');
        tellOf(e, z, cells, B.chopTell + PAD, () => {}, '#e8a060');
        e.act = { t: B.chopTell, fn: () => {
          warStand(e); if (e.pile || e.dead) return;
          if (cells.some((c) => c.x === z.player.x && c.y === z.player.y)) {
            hurt(B.chop, 'a bone warrior\'s chop', e, { down: B.chopDown });
            e.atkCd = Math.max(e.atkCd, B.chopDown + 0.3);   // no blow while you're still getting up (review 2026-12-18)
            console.log('[twilight] chop landed', e.id); return;
          }
          // missed: the sword bites into the ground and it has to work it free
          e.stuckT = B.stuck; warPose(e, 'stuck'); z.float(e.x, e.y - 1, 'thunk', '#c8d0e0', 0.7);
          W.logOnce('twbones:stuck', 'The bone warrior\'s sword gets stuck in the ground, and it tugs at the hilt.', 'c-acc');
          console.log('[twilight] chop missed; stuck', e.id);
        } };
        return;
      }
      // the plain blow, unmarked, like any creature's (owner 2026-12-19); it replaces the marked cut
      if (mayStrike(z)) W.ai.melee(e, z);
      return;
    }
    W.ai.chase(e, z, dt);
  }

  // ======================================================================== shield bearer (the hall, wave 2)
  // Scale 3 rework (owner 2026-12-18/19: "really easy to kite but at the same time seem really frustrating to hit", "the
  // gameplay pattern seemed weird and they moved slow enough to get kited easily"; design and its review: docs/wiki/43
  // "Scale 3: the rest of the realm"). A 3x3 skeleton behind a shield drawn across the side it faces; blows from that
  // side do nothing. It turns a quarter toward you every SH.turn s. Next to its shield: the bash. Next to its side or
  // back: the pivot (it swings round to face you). Both hit exactly their three marked cells. 2-9 units off on a clear
  // line: the rush, down the line to you and on past you; if it runs into something solid past you it staggers (shield
  // down: every blow lands, x staggerMul). Scale 1-2 (no zone uses it there now): the old one-letter bearer, bash only.
  const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const SHIELD_SPR = { '0,1': ['K', '▄'], '1,0': ['K▌'], '0,-1': ['▀', 'K'], '-1,0': ['▐K'] };
  const SHIELD_BIG = { '0,1': [' o ', '/H\\', '▀▀▀'], '1,0': [' o▐', '/H▐', '/ ▐'], '0,-1': ['▄▄▄', '/H\\', '/ \\'], '-1,0': ['▌o ', '▌H\\', '▌ \\'] };
  const SHIELD_PLANT = { '0,1': [' o ', '/H\\', '███'], '1,0': [' o█', '/H█', '/ █'], '0,-1': ['███', '/H\\', '/ \\'], '-1,0': ['█o ', '█H\\', '█ \\'] };
  const SHIELD_STAGGER = ['\\o/', ' H ', '/▄\\'];
  const SH_CH = '▀▄▌▐█';
  const shieldColor = (ch, i, j, e) => (e.pile ? '#a8a090' : SH_CH.includes(ch) ? (e.planted ? '#e8c070' : '#9a9aa8') : ch === 'o' ? '#f4efe0' : e.color);
  G.registerEnemy({ id: 'twshield', dayOk: true, spriteWhole: true, noSting: true, name: 'shield bearer', glyph: 'K', color: BONE, hp: SH.hp, atk: SH.hit, attackSpeed: 1 / SH.hitEvery, def: SH.def, speed: SH.speed, sight: 12,
    drops: { fireflies: SH.ff },
    desc: 'A skeleton with a shield as big as a door, which it always keeps between you and it.',
    onNotice: () => G.discover('n_twbones'),
    spriteColor: shieldColor,
    onDamage: (e, amount, opts, z) => {
      if (!e.pile && !e.scattering && !(e.staggerT > 0) && inFront(e, z.player)) {
        z.float(e.x, e.y, 'clank', '#b8b0a0');
        // the log says so too, at most every few seconds (playtest 2026-12-19: blocked blows left no record)
        if (!(G.state.playTime - (e.clankLogT || -99) < 4)) { e.clankLogT = G.state.playTime; W.log('The skeleton blocks your blow with its shield.', 'muted'); }
        console.log('[twilight] shield blocked a blow on', e.id);
        return 0;
      }
      if (e.staggerT > 0 && !e.pile && !e.scattering) amount = Math.round(amount * SH.staggerMul);
      return boneDamage(e, amount, opts, z);
    },
    ai: shieldAi });
  // is p on the side e faces? (measured from its middle: the faced axis is the bigger difference, or a tie that includes it)
  function inFront(e, p) {
    const dx = p.x - e.x, dy = p.y - e.y, f = e.face || [0, 1];
    if (f[0]) return Math.sign(dx) === f[0] && Math.abs(dx) >= Math.abs(dy);
    return Math.sign(dy) === f[1] && Math.abs(dy) >= Math.abs(dx);
  }
  function shieldStand(e) {
    if (!e.act && !e.rush) e.planted = false;
    const k = e.face.join(',');
    if (big()) { e.footprint = true; e.footprintBox = true; return pose(e, (e.planted ? SHIELD_PLANT : SHIELD_BIG)[k], { x: 1, y: 1 }); }
    pose(e, SHIELD_SPR[k], e.face[0] === -1 ? { x: 1, y: 0 } : e.face[0] === 1 ? { x: 0, y: 0 } : e.face[1] === -1 ? { x: 0, y: 1 } : { x: 0, y: 0 });
  }
  const faceOf = (e, p) => { const dx = p.x - e.x, dy = p.y - e.y; return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy) || 1]; };
  // the way a shove from its shield sends you: straight away from it, or (a wall or another body right behind you, where
  // a knock would leave you pinned in front of it for the next blow: the hall's corners, 2026-12-19 fight bot) sideways
  // along the wall, to the side with more room
  function shoveDir(z, p, d) {
    const room = (a, b) => { let n = 0; for (let k = 1; k <= 6; k++) { const x = p.x + a * k, y = p.y + b * k; if (!z.inside(x, y) || z.tileSolid(x, y) || z.blocked(x, y, p)) break; n++; } return n; };
    if (room(d[0], d[1]) >= 2) return d;
    const sides = [[d[1], d[0]], [-d[1], -d[0]]].sort((a, b) => room(b[0], b[1]) - room(a[0], a[1]));
    return room(sides[0][0], sides[0][1]) ? sides[0] : d;
  }
  // one quarter turn toward p
  function turnToward(e, p) {
    const want = faceOf(e, p);
    const i = FACES.findIndex((f) => f[0] === e.face[0] && f[1] === e.face[1]), j = FACES.findIndex((f) => f[0] === want[0] && f[1] === want[1]);
    if (i !== j) { const cw = (j - i + 4) % 4; e.face = FACES[(i + (cw <= 2 ? 1 : 3)) % 4]; shieldStand(e); }
  }
  function shieldAi(e, z, dt) {
    if (!e.face) { e.face = [0, 1]; e.pileText = 'The shield bearer'; e.stand = shieldStand; shieldStand(e); e.turnT = SH.turn; e.bashCd = 1; e.pivotCd = 1; e.rushCd = 1.5; }
    if (e.pile) return pileTick(e, z, dt);
    dazed(e, z);
    e.bashCd -= dt; e.pivotCd -= dt; e.rushCd -= dt;
    if (e.staggerT > 0) {
      e.staggerT -= dt;
      if (e.staggerT <= 0) { e.staggerT = 0; shieldStand(e); W.logOnce('twshield:up', 'The shield bearer gets its shield back up.', 'muted'); }
      return;
    }
    if (e.rush) return shieldRushing(e, z, dt);
    if (acting(e, dt)) return;
    if (!e.engaged) { shieldStand(e); return idle(e, z, dt); }
    const p = z.player, adj = big() ? orthNext(e, p) : cheb(e, p) <= 1;
    // it turns to face you on its own only while you are away from it; right beside it, only the pivot (marked) turns it
    // (2026-12-19 fight bot: turning every 0.6 s beside you as well shut every flank before a blow, the owner's
    // "frustrating to hit" again)
    e.turnT -= dt;
    if (e.turnT <= 0) { e.turnT = SH.turn; if (!adj || !big()) turnToward(e, p); }
    if (adj) {
      if (!mayStrike(z)) return;
      const front = inFront(e, p);
      if (front && e.bashCd <= 0) return shieldBlow(e, z, p, 'bash');
      if (!front && big() && e.pivotCd <= 0) return shieldBlow(e, z, p, 'pivot');
      // between them, the plain blow (owner 2026-12-19), from its shield side only: its flanks and back are where you
      // fight it from, and the marked pivot is its answer there (fight bot 2026-12-19: a plain blow on every side took
      // 600-800 hp a run while the bot worked round to a flank)
      if (front) W.ai.melee(e, z);
      return;
    }
    if (big() && e.rushCd <= 0 && mayStrike(z)) { const r = rushLane(e, z, p); if (r) return startRush(e, z, p, r); }
    // two bearers keep a body's width (3 cells) of floor between them: shoulder to shoulder in a corner, both shields
    // facing you, they sealed you in where no blow or spell could land (2026-12-19 fight bot, pinned in the pantry corner)
    const ox = e.x, oy = e.y, gap0 = bearerGap(e, z);
    W.ai.chase(e, z, dt);
    if ((e.x !== ox || e.y !== oy) && big()) { const g = bearerGap(e, z); if (g < 4 && g < gap0) { e.x = ox; e.y = oy; } }
  }
  // cells between e's body and the nearest other standing shield bearer's (Chebyshev, body cell to body cell)
  function bearerGap(e, z) {
    let m = 99;
    for (const o of z.entities) if (o !== e && o.enemy === 'twshield' && !o.dead && !o.pile) for (const c of bodyCells(e)) m = Math.min(m, bodyDist(o, c));
    return m;
  }
  // the bash (you at its shield) and the pivot (you at its side or back): the cells beside its body on your side, marked
  function shieldBlow(e, z, p, kind) {
    const bash = kind === 'bash', cells = big() ? cutRow(e, p) : [{ x: p.x, y: p.y }], side = faceOf(e, p);
    if (bash) { e.bashCd = SH.bashEvery; e.planted = true; } else e.pivotCd = SH.pivotEvery;
    if (big()) pose(e, (bash ? SHIELD_PLANT : SHIELD_BIG)[e.face.join(',')], { x: 1, y: 1 }); else pose(e, ['K', '█']);
    tellOf(e, z, cells, (bash ? SH.bashTell : SH.pivotTell) + PAD, () => {}, bash ? '#e8c070' : '#d8cfa8');
    e.act = { t: bash ? SH.bashTell : SH.pivotTell, fn: () => {
      if (!bash) e.face = side;   // the pivot ends facing the side you were on
      e.planted = false; shieldStand(e);
      if (e.pile || e.dead) return;
      if (cells.some((c) => c.x === z.player.x && c.y === z.player.y)) {
        const k = shoveDir(z, z.player, side);
        hurt(bash ? SH.bash : SH.pivot, 'a shield bearer', e, { knock: { dx: k[0], dy: k[1], n: bash ? SH.bashKnock : SH.pivotKnock } });
        console.log('[twilight]', kind, 'landed', e.id);
      }
    } };
  }
  // what stops a 3x3 body standing with its middle at c: 'solid' (a wall, table, pillar, the map edge), 'creature', or null
  function boxStop(z, e, c) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = c.x + dx, y = c.y + dy; if (!z.inside(x, y) || z.tileSolid(x, y)) return 'solid'; }
    for (const o of z.entities) if (o !== e && o.solid && !o.dead && o.kind !== 'player' && Math.abs(o.x - c.x) <= 2 && Math.abs(o.y - c.y) <= 2 && (W.occupies ? [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => W.occupies(o, c.x + dx, c.y + dy))) : true)) return 'creature';
    return null;
  }
  // the rush's route: the straight line from its middle through you and SH.rushPast units on. null unless you are
  // SH.rushMin..rushMax units off and its whole body fits all the way to you (a clear line). It ends at the first place
  // its body won't fit past you: 'solid' there means it will stagger (design review 2026-12-19: cover between you and it
  // used to hand out free staggers).
  function rushLane(e, z, p) {
    const d = bodyDist(e, p);
    if (d < W.S(SH.rushMin) || d > W.S(SH.rushMax)) return null;
    const vx = p.x - e.x, vy = p.y - e.y, len = Math.hypot(vx, vy) || 1, total = len + W.S(SH.rushPast);
    const path = []; let last = { x: e.x, y: e.y }, end = 'open';
    for (let i = 1; ; i++) {
      const c = { x: e.x + Math.round(vx / len * i / 2), y: e.y + Math.round(vy / len * i / 2) };
      if (Math.hypot(c.x - e.x, c.y - e.y) > total) break;
      if (c.x === last.x && c.y === last.y) continue;
      const stop = boxStop(z, e, c), passed = Math.hypot(c.x - e.x, c.y - e.y) > len;
      if (stop) { if (!passed) return null; end = stop; break; }
      path.push(c); last = c;
    }
    if (!path.length) return null;
    return { path, stagger: end === 'solid', dir: [Math.sign(vx), Math.sign(vy)] };
  }
  // the 3 x 3 boxes round a path's cells, not the body's own cells
  function box3(path, e) {
    const out = [], seen = new Set(bodyCells(e).map((c) => c.x + ',' + c.y));
    for (const c of path) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (c.x + dx) + ',' + (c.y + dy); if (!seen.has(k)) { seen.add(k); out.push({ x: c.x + dx, y: c.y + dy }); } }
    return out;
  }
  function startRush(e, z, p, r) {
    e.rushCd = SH.rushEvery; e.face = faceOf(e, p);
    const lane = []; const seen = new Set(bodyCells(e).map((c) => c.x + ',' + c.y));
    for (const c of r.path) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (c.x + dx) + ',' + (c.y + dy); if (!seen.has(k)) { seen.add(k); lane.push({ x: c.x + dx, y: c.y + dy }); } }
    e.act = { t: SH.rushTell, fn: () => { e.rush = { cells: r.path.slice(), t: 0, hit: false, stagger: r.stagger, dir: r.dir }; console.log('[twilight] shield rush', e.id, r.path.length, 'cells, ends', r.stagger ? 'in a wall' : 'in the open'); } };
    e.planted = true; pose(e, SHIELD_PLANT[e.face.join(',')], { x: 1, y: 1 });
    tellOf(e, z, lane, SH.rushTell + PAD, () => {}, '#e8c070');   // gone when the charge starts
    z.float(e.x, e.y - 2, 'HUP', '#e8e0c8');
  }
  function shieldRushing(e, z, dt) {
    const r = e.rush;
    r.t += dt * W.S(SH.rushSpeed);
    let stop = null;
    while (r.t >= 1 && r.cells.length) {
      r.t -= 1; const c = r.cells.shift(), p = z.player;
      if (Math.abs(p.x - c.x) <= 1 && Math.abs(p.y - c.y) <= 1) {
        r.hit = true; stop = 'you';
        const k = shoveDir(z, p, r.dir[0] && r.dir[1] ? (Math.abs(p.x - e.x) > Math.abs(p.y - e.y) ? [r.dir[0], 0] : [0, r.dir[1]]) : r.dir);
        hurt(SH.rush, 'a shield bearer\'s rush', e, { knock: { dx: k[0], dy: k[1], n: SH.rushKnock }, down: SH.rushDown });
        console.log('[twilight] rush landed', e.id); break;
      }
      const why = boxStop(z, e, c);
      if (why) { stop = why; break; }   // something moved into the way since it planted
      // it pulls up rather than charge in beside the other bearer (the gap rule above; with the hall's middle open,
      // a rush was how two ended shoulder to shoulder: 2026-12-19)
      const g0 = bearerGap(e, z), ox = e.x, oy = e.y; e.x = c.x; e.y = c.y;
      if (bearerGap(e, z) < 4 && bearerGap(e, z) < g0) { e.x = ox; e.y = oy; stop = 'crowd'; break; }
    }
    if (stop || !r.cells.length) {
      e.rush = null; clearTells(e, z);
      if (!r.hit && (stop === 'solid' || (!stop && r.stagger))) {
        e.staggerT = SH.stagger; e.planted = false; pose(e, SHIELD_STAGGER, { x: 1, y: 1 });
        z.float(e.x, e.y - 2, 'CLANG', '#f4d35e', 0.8);
        W.logOnce('twshield:stagger', 'The shield bearer runs into the wall with a CLANG and staggers about with its shield down.', 'c-acc');
        console.log('[twilight] shield staggered', e.id);
      } else shieldStand(e);
    }
  }

  // ======================================================================== bone archer (the hall gallery, wave 3)
  // Scale 3: it walks the gallery along the hall's west end to your row, draws (a lane one world unit tall, east from
  // the rail to the first solid thing, marked for the draw and the flight) and looses three arrows side by side down it.
  // Blows can't reach it behind the rail; spells can, and so can its middle arrow turned back. If a table or pillar has
  // kept your row shadowed from it for AR.lobAfter s, it lobs one over instead (a 3x3 landing shadow): no cover is
  // permanent (design review 2026-12-19).
  const ARC = { stand: [' o ', '(H ', '/ \\'], draw: [' o ', '(H─', '/ \\'] };
  G.registerEnemy({ id: 'twarcher', pileText: 'The bone archer', dayOk: true, spriteWhole: true, noSting: true, name: 'bone archer', glyph: 'a', color: BONE, hp: AR.hp, atk: 0, def: AR.def, speed: 4, sight: 60,
    // a pale glow of its own: up in the dark gallery it was never drawn (blind playtest 2026-12-19)
    light: { radius: 1.5, color: '#d8cfa8', intensity: 0.7, flicker: 0.1 },
    drops: { fireflies: AR.ff },
    desc: 'A skeleton with a bow, up on the gallery where you can\'t get at it.',
    onDamage: (e, amount, opts, z) => {
      if (opts && opts.src === 'melee') { if (!e.toldReach) { e.toldReach = true; W.log('The archer is up on the gallery, where you can\'t reach it.', 'muted'); } return 0; }
      return amount;
    },
    ai: archerAi });
  function arcPose(e, k) { if (!big()) return pose(e, k === 'draw' ? ['a', '¦'] : ['a']); e.footprint = true; e.footprintBox = true; pose(e, ARC[k], { x: 1, y: 1 }); }
  // the first solid cell east of x0 along row y (the arrow's lane ends just before it)
  // The two galleries (owner 2026-12-19: "one additional archer from a different direction"): the west one along the
  // hall's west end, shooting east down rows; the north one above the north-east floor, shooting south down columns.
  // g.axis: the axis it walks along ('y': it walks up and down, lanes run in +x); g.at: its fixed coordinate on the other
  // axis; g.from: the first floor cell beyond the rail on the lane axis; g.lo..g.hi: the range it walks.
  const GALS = {
    west: { axis: 'y', at: 4, from: 8, lo: 2, hi: 23 },
    north: { axis: 'x', at: 2, from: 5, lo: 61, hi: 92 },
  };
  // the first solid cell from (x, y) on in direction (dx, dy) (an arrow's lane ends just before it)
  function laneStop(z, x, y, dx, dy) { while (z.inside(x, y) && !z.tileSolid(x, y)) { x += dx; y += dy; } return { x, y }; }
  // a whole volley's lane: three lanes side by side, one world unit wide, from `from` on to the first solid cell each
  function volleyLanes(z, x0, y0, dx, dy) {
    const out = [];
    for (const k of [-1, 0, 1]) {
      const sx = x0 + (dx ? 0 : k), sy = y0 + (dy ? 0 : k), end = laneStop(z, sx, sy, dx, dy), lane = [];
      for (let x = sx, y = sy; x !== end.x || y !== end.y; x += dx, y += dy) lane.push({ x, y });
      out.push({ k, sx, sy, lane });
    }
    return out;
  }
  // loose a volley down `lanes` (from volleyLanes): an arrow down each, unmarked once loosed (the draw marked the
  // lanes: owner 2026-12-19, marks go when the shot is made), the middle one turnable back at the shooter
  function loose(e, z, lanes, dx, dy, spec) {
    z.lastVolley = z.t;
    for (const L of lanes) {
      if (!L.lane.length) continue;
      const mid = L.k === 0 && spec.reflect;
      z.projectile({ x: L.sx, y: L.sy, dx, dy,
        // it ends at the end of its lane: the engine stops a projectile only at walls you can't see through, so it
        // flew on over tables and pillars past its mark (2026-12-19). range is in world units (x scale = cells moved)
        speed: spec.speed, range: Math.min(spec.range, Math.max(1, L.lane.length - 1) / W.S(1)), glyph: dx ? '─' : '│', color: BONE, damage: spec.damage, down: spec.down, fromPlayer: false,
        name: 'a bone arrow', by: e, reflect: mid, reflectTo: mid ? e : undefined,
        onReflect: mid ? (zz, qq, how) => { qq.damage = AR.back; qq.range = W.S(spec.range); console.log('[twilight] arrow turned back by', how); } : undefined });
    }
  }
  // archers never loose within AR.volleyGap s of another volley in the hall, and not while you are getting up: two
  // galleries and the floor archers must not chain knockdowns (design review 2026-12-19). A draw books its release time
  // (z.lastVolley = when it will loose), so a second archer can't start a draw that would land on top of it; and a
  // volley whose moment comes while you are down is not loosed (its marks go).
  const volleyOk = (z) => mayStrike(z) && !(z.lastVolley > z.t - AR.volleyGap);
  const book = (z, tell) => { z.lastVolley = z.t + tell; };
  function archerAi(e, z, dt) {
    const p = z.player, g = GALS[e.gal || 'west'], ax = g.axis === 'y';
    if (!e.stand) { e.stand = (x) => arcPose(x, 'stand'); arcPose(e, 'stand'); }
    dazed(e, z);
    e.atkCd = 99; e.engaged = true;
    e.drawCd = (e.drawCd == null ? 1.5 : e.drawCd) - dt;
    if (acting(e, dt)) return;
    // walk the gallery toward your row (west) or column (north), at speed 4 in world units: it keeps up with a walk
    e.mT = (e.mT || 0) - dt;
    const mine = ax ? e.y : e.x, yours = ax ? p.y : p.x, t = Math.max(g.lo, Math.min(g.hi, yours));
    if (mine !== t && e.mT <= 0) { e.mT = 1 / W.S(4); if (ax) e.y += Math.sign(t - e.y); else e.x += Math.sign(t - e.x); }
    const dx = ax ? 1 : 0, dy = ax ? 0 : 1;
    const onFloor = ax ? p.x >= g.from : p.y >= g.from;
    const stop = laneStop(z, ax ? g.from : p.x, ax ? p.y : g.from, dx, dy);
    const shadowed = onFloor && (ax ? stop.x < p.x : stop.y < p.y);
    e.shadowT = shadowed && Math.abs(mine - yours) <= 1 ? (e.shadowT || 0) + dt : 0;
    if (!onFloor || e.drawCd > 0 || !volleyOk(z)) return;
    if (e.shadowT >= AR.lobAfter) {
      e.shadowT = 0; e.drawCd = AR.every; arcPose(e, 'draw');
      const cells = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!z.tileSolid(p.x + i, p.y + j)) cells.push({ x: p.x + i, y: p.y + j });
      W.lob(z, { x: e.x, y: e.y }, { x: p.x, y: p.y }, AR.lobTell, { cells, damage: AR.lob, name: 'an arrow over the table', glyph: '↓', color: BONE, by: e });
      z.lastVolley = z.t;
      e.act = { t: 0.3, fn: () => arcPose(e, 'stand') };
      console.log('[twilight] archer lobs over cover at', p.x, p.y);
      return;
    }
    // it looses once it has reached your row, or the end of its walk nearest you: the volley's three lanes cover the
    // floor's first and last rows from there (code review 2026-12-19: rows 1 and 24 were never shot at)
    if (mine !== t || Math.abs(mine - yours) > 1 || shadowed) return;
    e.drawCd = AR.every; arcPose(e, 'draw'); book(z, AR.tell);
    const lanes = volleyLanes(z, ax ? g.from : e.x, ax ? e.y : g.from, dx, dy), cells = lanes.flatMap((L) => L.lane);
    tellOf(e, z, cells, AR.tell + PAD, () => {}, '#d8cfa8');
    e.act = { t: AR.tell, fn: () => {
      arcPose(e, 'stand');
      clearTells(e, z);
      if (e.dead || !mayStrike(z)) return;
      loose(e, z, lanes, dx, dy, { speed: AR.speed, range: AR.range, damage: AR.arrow, down: AR.arrowDown, reflect: true });
    } };
  }

  // ======================================================================== bone archer on the floor (the hall, wave 3)
  // Owner 2026-12-19: "1-3 on the floor" with the captain. Down on the floor, so blows reach it; it keeps its distance
  // (backs off when you come within AR.floorNear units), lines up with your row or column some way off, and looses a
  // volley down the line at you (the same three-lane volley, no knockdown: the galleries' arrows already knock you down).
  G.registerEnemy({ id: 'twarcherf', pileText: 'The bone archer', dayOk: true, spriteWhole: true, noSting: true, name: 'bone archer', glyph: 'a', color: BONE, hp: AR.floorHp, atk: 0, def: AR.floorDef, speed: 4, sight: 60,
    light: { radius: 1.5, color: '#d8cfa8', intensity: 0.7, flicker: 0.1 },
    drops: { fireflies: AR.ff },
    desc: 'A skeleton with a bow, down on the floor of the hall. It backs away when you get close.',
    onDamage: boneDamage, ai: floorArcherAi });
  function floorArcherAi(e, z, dt) {
    const p = z.player;
    if (!e.stand) { e.stand = (x) => arcPose(x, 'stand'); arcPose(e, 'stand'); e.drawCd = 1.5; }
    if (e.pile) return pileTick(e, z, dt);
    dazed(e, z);
    e.atkCd = 99; e.engaged = true; e.lostT = 0;
    e.drawCd -= dt; e.mT = (e.mT || 0) - dt;
    if (acting(e, dt)) return;
    const d = bodyDist(e, p), far = W.S(AR.floorNear);
    // one step on its own clock; the clock only resets on a step taken, so a blocked direction lets the next be tried
    // (code review 2026-12-19: the first failed try spent the step and it stood wedged)
    const step = (sx, sy) => { if (e.mT > 0) return false; if (!W.ai.step(e, z, sx, sy)) return false; e.mT = 1 / W.S(AR.floorSpeed); return true; };
    const walkUp = () => { if (e.mT > 0) return; const ox = e.x, oy = e.y; e.moveCd = 0; W.ai.chase(e, z, dt); if (e.x !== ox || e.y !== oy) e.mT = 1 / W.S(AR.floorSpeed); };
    // too close: back off (whichever way away from you is open)
    if (d < far) {
      const ox = Math.sign(e.x - p.x) || 1, oy = Math.sign(e.y - p.y) || 1;
      for (const [sx, sy] of [[ox, 0], [0, oy], [ox, oy], [ox, -oy], [-ox, oy]]) if (step(sx, sy)) break;
      return;
    }
    // lined up with you (row or column, within one cell), a clear line, not too far: draw and loose
    const rowWise = Math.abs(e.y - p.y) <= 1, colWise = Math.abs(e.x - p.x) <= 1;
    if ((rowWise || colWise) && e.drawCd <= 0 && volleyOk(z) && d <= W.S(AR.floorRange)) {
      const dx = rowWise ? Math.sign(p.x - e.x) : 0, dy = rowWise ? 0 : Math.sign(p.y - e.y);
      const x0 = rowWise ? e.x + dx * 2 : e.x, y0 = rowWise ? e.y : e.y + dy * 2;
      const lanes = volleyLanes(z, x0, y0, dx, dy);
      if (lanes.some((L) => L.lane.some((c) => c.x === p.x && c.y === p.y))) {   // nothing between it and you
        e.drawCd = AR.floorEvery; arcPose(e, 'draw'); book(z, AR.floorTell);
        tellOf(e, z, lanes.flatMap((L) => L.lane), AR.floorTell + PAD, () => {}, '#d8cfa8');
        e.act = { t: AR.floorTell, fn: () => {
          arcPose(e, 'stand'); clearTells(e, z);
          if (e.dead || e.pile || !mayStrike(z)) return;
          loose(e, z, lanes, dx, dy, { speed: AR.speed, range: AR.floorRange + 2, damage: AR.floorArrow, down: 0, reflect: false });
        } };
        return;
      }
    }
    // otherwise get in line, staying a way off: too far, or a table or wall in the way, it walks toward you round
    // things (the engine's chase: code review 2026-12-19, a single greedy step wedged it on tables and the pantry wall);
    // in range, it sidesteps onto your row or column, whichever is nearer, either way round
    if (d > W.S(AR.floorRange) - 3) return walkUp();
    const rowFirst = Math.abs(e.y - p.y) <= Math.abs(e.x - p.x);
    const tries = rowFirst ? [[0, Math.sign(p.y - e.y)], [Math.sign(p.x - e.x), 0]] : [[Math.sign(p.x - e.x), 0], [0, Math.sign(p.y - e.y)]];
    for (const [sx, sy] of tries) if ((sx || sy) && step(sx, sy)) return;
    walkUp();
  }

  // ======================================================================== bone captain (the hall, wave 3)
  const CAP = { stand: ['╓K╖', '╜ ╙'], back: ['\\K╖', '╜ ╙'], plant: ['╓K╖', '╜|╙'] };
  // scale 3: five wide, three tall, the same box in every pose (anchor its middle): skull and breastplate, the long blade
  // held across (stand), drawn back over its shoulder (back), planted point-down in the floor (plant)
  const CAP_BIG = { stand: ['╔╗O╔╗', '═▓█▓╪', ' / \\ '], back: ['\\╗O╔╗', ' ▓█▓║', ' / \\ '], plant: ['╔╗O╔╗', '║▓█▓║', ' /┼\\ '] };
  // steel: the blade's characters (and, drawn back, the blade over its shoulder at the top left); the skull white
  const capColor = (ch, i, j, e) => ('═╪┼'.includes(ch) || (e.capK === 'back' && i === 0 && j === 0) ? '#c8d0e0' : ch === 'O' ? '#f4efe0' : e.color);
  G.registerEnemy({ id: 'twcaptain', dayOk: true, noSting: true, name: 'bone captain', glyph: 'K', color: '#e8e0c8', hp: CP.hp, atk: CP.hit, attackSpeed: 1 / CP.hitEvery, def: CP.def, speed: CP.speed, sight: 40,
    footprint: true, spriteWhole: true, spriteColor: capColor, drops: { fireflies: CP.ff },
    desc: 'A big skeleton in a breastplate, with a blade as long as you are.',
    onDamage(e, amount, opts, z) { if (e.openT > 0) { z.float(e.x, e.y - 2, '!', '#f4d35e', 0.4); return Math.round(amount * CP.openMul); } return amount; },
    ai: captainAi });
  // the captain's marks: a cold violet shadow, bright enough to read on the hall's dark boards from the first frame
  // (blind playtest 2026-12-19: the engine's default shadow colour barely showed until the blow was nearly due)
  const CAP_TELL = '#9080c8';
  function capPose(e, k) { e.capK = k; if (big()) { e.footprintBox = true; return pose(e, CAP_BIG[k], { x: 2, y: 1 }); } pose(e, CAP[k], { x: 1, y: 1 }); }
  // the cells within its reach of its body on the (sx, sy) side (its own body excepted)
  function capHalf(e, z, sx, sy) {
    const R = W.S(CP.reach), cells = [], mine = bodyCells(e);
    for (let y = e.y - R - 2; y <= e.y + R + 2; y++) for (let x = e.x - R - 3; x <= e.x + R + 3; x++) {
      if ((sx && Math.sign(x - e.x) !== sx && x !== e.x) || (sy && Math.sign(y - e.y) !== sy && y !== e.y)) continue;
      if (!z.inside(x, y) || z.tileSolid(x, y) || mine.some((c) => c.x === x && c.y === y) || bodyDist(e, { x, y }) > R) continue;
      cells.push({ x, y });
    }
    return cells;
  }
  // the cells between r0 and r1 (world units) of its body
  function capBand(e, z, r0, r1) {
    const a = Math.round(W.S(r0)), b = Math.round(W.S(r1)), cells = [];
    for (let y = e.y - b - 2; y <= e.y + b + 2; y++) for (let x = e.x - b - 3; x <= e.x + b + 3; x++) { const d = bodyDist(e, { x, y }); if (d >= a && d <= b && z.inside(x, y) && !z.tileSolid(x, y)) cells.push({ x, y }); }
    return cells;
  }
  // one stage of a pattern: pose, mark `cells` for `tell` s, then the blow on whoever is still in them; then `next()`
  // (the next stage, or null), unless this one knocked you down or it has fallen
  function capStage(e, z, st) {
    console.log('[twilight] captain', st.name);
    capPose(e, st.pose);
    // its blade's reach as a shadow on the floor (as the old sweep), the stamp as heaving ground
    tellOf(e, z, st.cells, st.tell + PAD, () => {}, st.color || CAP_TELL, { style: st.style || 'shadow', full: true, glyphs: st.glyphs });
    e.act = { t: st.tell, fn: () => {
      capPose(e, 'stand'); if (e.dead) return;
      clearTells(e, z);
      const p = z.player;
      if (st.cells.some((c) => c.x === p.x && c.y === p.y)) { hurt(st.dmg, st.src, e, st.opts(p)); console.log('[twilight] captain', st.name, 'landed'); }
      const nx = st.next ? st.next() : null;
      if (nx && mayStrike(z)) return capStage(e, z, nx);
      opening(e, z);
    } };
  }
  // after a whole pattern it leans on its blade, open: no blow for CP.open s, and yours land harder (onDamage)
  function opening(e, z) {
    e.openT = CP.open; e.patCd = CP.open + rnd(CP.gap[0], CP.gap[1]); e.atkCd = Math.max(e.atkCd, CP.open);
    capPose(e, 'plant'); W.logOnce('twcaptain:open', 'The captain leans on its blade to get its breath back.', 'c-acc');
  }
  // the reap: the half toward you, then the other half
  function reap(e, z) {
    const p = z.player, sx = Math.sign(p.x - e.x), sy = Math.sign(p.y - e.y);
    return { name: 'reap', pose: 'back', cells: capHalf(e, z, sx, sy), tell: CP.sweepTell, dmg: CP.sweep, src: 'the captain\'s blade', opts: (q) => ({ knock: { dx: sx || 1, dy: sy, n: CP.sweepKnock } }),
      next: () => ({ name: 'backswing', pose: 'back', cells: capHalf(e, z, -sx, -sy), tell: CP.backTell, dmg: CP.back, src: 'the captain\'s backswing', opts: (q) => ({ knock: { dx: -sx || -1, dy: -sy, n: CP.sweepKnock } }) }) };
  }
  // the spin: the whole ring round it; then (below half hp, when `stamp`) the band beyond it
  function spin(e, z, stamp) {
    const ring = capBand(e, z, 0, CP.reach).filter((c) => !W.occupies(e, c.x, c.y));
    return { name: 'spin', pose: 'back', cells: ring, tell: CP.spinTell, dmg: CP.spin, src: 'the captain\'s spin', opts: (q) => ({ knock: { dx: Math.sign(q.x - e.x) || 1, dy: Math.sign(q.y - e.y), n: CP.spinKnock } }),
      next: stamp ? () => ({ name: 'stamp', pose: 'plant', cells: capBand(e, z, CP.reach, CP.reach + 1.5), tell: CP.stampTell, color: '#e0b070', style: 'ground', glyphs: '≈~', dmg: CP.stamp, src: 'the captain\'s stamp', opts: () => ({ down: CP.stampDown }) }) : null };
  }
  // the cleave where a lunge lands: the half toward you
  function cleave(e, z) {
    const p = z.player, sx = Math.sign(p.x - e.x), sy = Math.sign(p.y - e.y);
    return { name: 'cleave', pose: 'back', cells: capHalf(e, z, sx, sy), tell: CP.cleaveTell, dmg: CP.cleave, src: 'the captain\'s blade', opts: () => ({ knock: { dx: sx || 1, dy: sy, n: CP.sweepKnock } }) };
  }
  function captainAi(e, z, dt) {
    if (!e.capInit) { e.capInit = true; e.stand = (x) => capPose(x, 'stand'); capPose(e, 'stand'); e.patCd = 1.5; e.n = 0; e.farT = 0; e.lungeCd = 0; }
    dazed(e, z);
    // patCd: time to its next pattern (its own field: the engine runs down and resets moveCd for walking: code review 2026-12-19)
    e.patCd -= dt; e.lungeCd -= dt; e.engaged = true;
    if (e.rush) return rushing(e, z, dt);
    if (acting(e, dt)) return;
    if (e.openT > 0) { e.openT -= dt; if (e.openT <= 0) { capPose(e, 'stand'); z.float(e.x, e.y - 2, 'HUP', '#e8e0c8', 0.6); } else return; }
    const p = z.player;
    if (!e.p2 && e.hp <= e.maxHp / 2) {
      e.p2 = true; capPose(e, 'plant');
      W.log('The captain plants its blade in the floor.', 'c-bad');
      console.log('[twilight] captain phase 2');
      e.act = { t: CP.turn, fn: () => capPose(e, 'stand') };
      return;
    }
    const near = bodyDist(e, p) <= W.S(CP.reach);
    if (!mayStrike(z)) { if (!near) W.ai.chase(e, z, dt); return; }
    if (near) e.farT = 0;
    if (near && e.patCd <= 0) {
      // reap and spin by turns (never the same twice running); below half hp every other spin is spin-then-stamp
      e.n++;
      return capStage(e, z, e.n % 2 ? reap(e, z) : spin(e, z, e.p2 && e.n % 4 === 0));
    }
    if (near) { W.ai.melee(e, z); return; }   // between its moves, the plain blow (owner 2026-12-19)
    // the lunge: kept out of reach, it lowers the blade and charges down a lane at you
    e.farT += dt;
    if (e.farT >= CP.lungeWait && e.lungeCd <= 0) { startLunge(e, z, CP.lungeTell, false); return; }
    W.ai.chase(e, z, dt);
  }
  function startLunge(e, z, tell, second) {
    const p = z.player;
    e.lungeCd = CP.lungeEvery; e.farT = 0; capPose(e, 'back');
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, n = W.S(CP.lungeLen), cells = [];
    for (let i = 1; i <= n; i++) { const c = { x: e.x + Math.round(dx / d * i), y: e.y + Math.round(dy / d * i) }; if (z.tileSolid(c.x, c.y)) break; cells.push(c); }
    // the tell marks every cell the charge can hit: its hit box round each step (code review 2026-12-19); gone when
    // the charge starts
    const box = (path) => { const hw = big() ? 3 : 2, hh = 2, seen = new Set(), out = []; for (const c of path) for (let y = c.y - hh; y <= c.y + hh; y++) for (let x = c.x - hw; x <= c.x + hw; x++) { const k = x + ',' + y; if (!seen.has(k) && z.inside(x, y) && !z.tileSolid(x, y)) { seen.add(k); out.push({ x, y }); } } return out; };
    tellOf(e, z, box(cells), tell + PAD, () => {}, CAP_TELL, { style: 'shadow', full: true, tag: 'lunge' });
    z.float(e.x, e.y, 'HAH', '#e8e0c8');
    e.act = { t: tell, fn: () => { capPose(e, 'plant'); e.rush = { cells, t: 0, hit: false, second }; console.log('[twilight] captain lunges', cells.length, second ? '(again)' : ''); } };
  }
  function rushing(e, z, dt) {
    const r = e.rush;
    r.t += dt * W.S(CP.lungeSpeed);
    while (r.t >= 1 && r.cells.length) {
      r.t -= 1; const c = r.cells.shift();
      // you, at or next to the body it is moving into
      const hw = big() ? 2 : 1, hh = big() ? 1 : 1;   // (the lunge's tell marks this same box round each step)
      if (!r.hit && Math.abs(z.player.x - c.x) <= hw + 1 && Math.abs(z.player.y - c.y) <= hh + 1) {
        r.hit = true; hurt(CP.lunge, 'the captain\'s charge', e, { down: CP.lungeDown }); console.log('[twilight] lunge landed');
        r.cells = []; break;
      }
      if (!W.ai.canStep(e, z, c.x - e.x, c.y - e.y)) { r.cells = []; break; }   // its whole body must fit (a table, a wall)
      e.x = c.x; e.y = c.y;
    }
    if (r.cells.length) return;
    e.rush = null; capPose(e, 'stand'); clearTells(e, z);
    // where it lands: below half hp, a second lunge if you are still out of reach; else the cleave toward you. Not if
    // the charge knocked you down (that is the grace's job)
    if (r.hit || !mayStrike(z) || e.dead) return;
    if (e.p2 && !r.second && bodyDist(e, z.player) > W.S(CP.reach)) return startLunge(e, z, CP.lunge2Tell, true);
    if (bodyDist(e, z.player) <= W.S(CP.reach) + 1) capStage(e, z, cleave(e, z)); else opening(e, z);
  }

  // ======================================================================== the bramble path and the front garden
  // Scale 3 (owner, 2026-12-18). From the south: the glade's path comes in at the bottom and winds north through
  // brambles (y 60..129), past a fallen gatepost, to the garden gate in a hedge (y 56). The front garden (y 9..55) is
  // a big walled garden gone wild: a gravel walk up the middle to the door, a dry fountain in the centre, four hedge
  // beds that make lanes, statues on plinths, long grass. The six bone warriors each walk their own patch of it. The
  // house front fills the top (y 0..8), with the front door in the middle of it.
  const PW = 150, PH = 130;
  const FRONT = { x0: 73, x1: 77, y: 8 };
  const GATE = { x0: 71, x1: 79, y: 56 };
  const FOUNT = { x: 75, y: 32 };
  // the warriors' patches: by the fountain's west and east sides, among the statues in the north-west and north-east,
  // and in the long grass of the south-west and south-east beds
  const GARDEN = [{ x: 50, y: 31 }, { x: 101, y: 33 }, { x: 28, y: 17 }, { x: 122, y: 17 }, { x: 26, y: 46 }, { x: 124, y: 46 }];
  const STATUES = [{ x: 18, y: 22 }, { x: 38, y: 13 }, { x: 112, y: 13 }, { x: 132, y: 22 }, { x: 60, y: 48 }, { x: 90, y: 48 }];
  const BEDS = [{ x0: 40, y0: 20, x1: 60, y1: 23 }, { x0: 90, y0: 20, x1: 110, y1: 23 }, { x0: 40, y0: 40, x1: 60, y1: 43 }, { x0: 90, y0: 40, x1: 110, y1: 43 }];
  // statues and the fallen gatepost as small pictures (K.art) rather than 2x2 blocks: a figure on a plinth with one arm
  // gone, a statue lying on its side, a stone post lying in the brambles
  const STATUE = { tile: '^', color: ['#6e6a72', '#66626a'], name: 'a broken statue', desc: 'A broken statue that used to hold up a lantern. The lantern has gone, and so has the arm.' };
  const POST = { tile: '^', color: ['#7a6a5a'], name: 'a fallen gatepost', desc: 'A stone gatepost lying in the brambles, a long way from the house.' };
  const STATUE_ART = [' o ', '/█ ', '▟▀▙'], FALLEN_ART = ['o═█═▀'], POST_ART = ['╒════╕', '╘════╛'];
  const ART = {};   // legend keys K.art made, merged into tw_path's legend
  // Side trails (owner 2026-12-19: the path was "literally just a reskinned straight path ... more branching paths with
  // some goodies and a mob or two ... something simple is nice"): narrow trails off the main path, each ending in a
  // small clearing with a cache; a bone warrior stands in two of them. `from` is a cell on the main path, `bend` an
  // optional corner, `at` the clearing's middle. The north-west one runs on and comes back onto the path near the
  // garden, so it is a second way round as well as a dead end with a cache.
  const TRAILS = [
    { from: [44, 110], at: [16, 110], chest: { fireflies: 100000, items: [{ id: 'healpotion', q: 1 }, { id: 'gloambeetle', q: 3 }] } },
    { from: [90, 98], bend: [90, 112], at: [104, 116], bones: true, chest: { fireflies: 200000, items: [{ id: 'twbark', q: 1 }, { id: 'gloambeetle', q: 5 }] } },
    { from: [106, 86], at: [134, 84], chest: { fireflies: 120000, items: [{ id: 'shinepotion', q: 1 }, { id: 'gloambeetle', q: 3 }] } },
    { from: [44, 100], bend: [24, 76], at: [32, 68], on: [75, 64], bones: true, chest: { fireflies: 200000, items: [{ id: 'healpotion', q: 2 }, { id: 'gloambeetle', q: 5 }] } },
  ];
  const pathMap = (() => {
    const K = G.mapkit.grid(PW, PH, 'Y', 9411);
    // ---- the bramble path: five wide, winding, brambles thick on both sides, trees beyond
    K.rect(73, PH - 3, 77, PH - 1, ':');   // the bottom rows (walk() keeps 2 cells off the edge)
    // straight runs joined at corners (second blind playtest 2026-12-18: a diagonal path is a staircase when you move
    // four ways, and every straight key press ran into the brambles): west, north, a long run east, north, back west
    const way = [[75, PH - 3], [75, 118], [44, 118], [44, 98], [106, 98], [106, 74], [75, 74], [75, GATE.y + 1]];
    // walk() carves at most 2 wide, so widen it to five: an ellipse round every centre cell it walked
    const centre = [];
    for (let i = 1; i < way.length; i++) centre.push(...K.walk(way[i - 1][0], way[i - 1][1], way[i][0], way[i][1], { ch: ':', width: 2, wiggle: 0.12 }));
    for (const c of centre) K.disc(c.x, c.y, 3.5, 2.2, ':', (o, x, y) => y > GATE.y && y < PH - 1 && x > 1 && x < PW - 2);
    // the side trails: three wide (room for a warrior), then a clearing; a trail with `on` carries on back to the path
    const inside = (o, x, y) => y > GATE.y + 1 && y < PH - 2 && x > 2 && x < PW - 3;
    for (const t of TRAILS) {
      const legs = [t.from].concat(t.bend ? [t.bend] : [], [t.at], t.on ? [t.on] : []);
      for (let i = 1; i < legs.length; i++) for (const c of K.walk(legs[i - 1][0], legs[i - 1][1], legs[i][0], legs[i][1], { ch: ':', width: 2, wiggle: 0.2 })) K.disc(c.x, c.y, 2, 1.4, '.', inside);
      K.disc(t.at[0], t.at[1], 9, 4.5, '.', inside);
    }
    // the trails are trodden earth ('.'), the path stone (':'); both count as open for the smoothing below
    // smooth its edges (blind playtest 2026-12-18: one- and two-cell pockets off the path's sides caught you every few
    // steps): a cell with path on 3 of its 4 sides becomes path (fills notches), and a path cell with path on at most 1
    // side goes back to wood (trims spurs), three times over
    for (let it = 0; it < 3; it++) {
      const flip = [];
      for (let y = GATE.y + 1; y < PH - 3; y++) for (let x = 2; x < PW - 2; x++) {
        const open = (ch) => ch === ':' || ch === '.';
        const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => open(K.get(x + a, y + b))).length, c = K.get(x, y);
        if (!open(c) && n >= 3) flip.push([x, y, [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => K.get(x + a, y + b) === ':') ? ':' : '.']); else if (open(c) && n <= 1) flip.push([x, y, 'Y']);
      }
      for (const [x, y, ch] of flip) K.set(x, y, ch);
    }
    // brambles: a band 3-9 cells wide either side of the path, with gaps
    for (let y = GATE.y + 2; y < PH; y++) for (let x = 2; x < PW - 2; x++) {
      if (K.get(x, y) !== 'Y') continue;
      const op = (ch) => ch === ':' || ch === '.';
      let near = 99; for (let d = 1; d <= 9 && near === 99; d++) if (op(K.get(x - d, y)) || op(K.get(x + d, y)) || op(K.get(x, y - Math.ceil(d / 2))) || op(K.get(x, y + Math.ceil(d / 2)))) near = d;
      if (near <= 2) K.set(x, y, 'j');                          // a solid thorn wall along the path
      else if (near <= 8 && K.r() < 0.7) K.set(x, y, 'j');      // thickets behind it, thinning into the trees
    }
    // by the path, never on it: a broken statue fallen beside it, and a fallen gatepost (the garden's old outer gate),
    // each on the first bramble cell found near where it was meant to go
    // (drawn as small pictures, K.art: owner 2026-12-19, the 2x2 blocks "just appear as blobs")
    for (const [x0, y0, art, base] of [[94, 70, FALLEN_ART, STATUE], [60, 103, POST_ART, POST]]) {
      const w = Math.max(...art.map((r) => Array.from(r).length)), h = art.length;
      const fits = (x, y) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (K.get(x + i, y + j) !== 'j') return false; return true; };
      const touches = (x, y) => { for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (K.get(x + i, y + j) === ':') return true; return false; };
      const q = K.nearest(x0, y0, (c, x, y) => fits(x, y) && touches(x, y));
      K.art(q.x, q.y, art, base, ART);
    }
    // ---- the garden: hedge all round, the gate in the south hedge
    K.rect(4, 9, PW - 5, GATE.y, 'h');
    K.rect(5, 9, PW - 6, GATE.y - 1, ',');   // the north side is the house wall itself, so the top row is open
    K.rect(GATE.x0, GATE.y, GATE.x1, GATE.y, ':');
    // long grass and weeds everywhere, thinned near the walk (no single bramble tufts: a 3x3 warrior can't step past one,
    // and stuck on one it was a free target, review 2026-12-18)
    for (let i = 0; i < 900; i++) { const x = 6 + Math.floor(K.r() * (PW - 12)), y = 11 + Math.floor(K.r() * (GATE.y - 12)); if (K.get(x, y) === ',' && Math.abs(x - 75) > 4) K.set(x, y, K.r() < 0.6 ? '"' : 'b'); }
    // the gravel walk, gate to door, and a ring walk round the fountain
    K.rect(FRONT.x0 - 1, FRONT.y + 1, FRONT.x1 + 1, GATE.y - 1, 'g');
    for (let y = FOUNT.y - 9; y <= FOUNT.y + 9; y++) for (let x = FOUNT.x - 20; x <= FOUNT.x + 20; x++) { const d = Math.hypot((x - FOUNT.x) / 18, (y - FOUNT.y) / 8.5); if (d >= 0.78 && d <= 1) K.set(x, y, 'g'); else if (d < 0.78 && K.get(x, y) !== 'g') K.set(x, y, ','); }
    // the dry fountain: a basin you can't walk into, with a statue in the middle
    for (let y = FOUNT.y - 4; y <= FOUNT.y + 4; y++) for (let x = FOUNT.x - 9; x <= FOUNT.x + 9; x++) { const d = Math.hypot((x - FOUNT.x) / 8.5, (y - FOUNT.y) / 4.2); if (d <= 1) K.set(x, y, d > 0.72 ? 'f' : 'd'); }
    K.art(FOUNT.x - 1, FOUNT.y - 1, ['\\o/', '▐█▌'], STATUE, ART);   // the statue in the middle, arms up
    // hedge beds (solid, low enough to see over? no: they're tall, they make lanes and hide you)
    for (const q of BEDS) K.rect(q.x0, q.y0, q.x1, q.y1, 'h');
    // statues on plinths
    for (const q of STATUES) K.art(q.x - 1, q.y - 1, STATUE_ART, STATUE, ART);
    // a clear patch round each warrior's start, so its whole body stands on open ground
    for (const q of GARDEN) for (let y = q.y - 2; y <= q.y + 2; y++) for (let x = q.x - 3; x <= q.x + 3; x++) if (K.get(x, y) !== 'h' && K.get(x, y) !== 'u') K.set(x, y, ',');
    // ---- the house front
    K.rect(8, 0, PW - 9, FRONT.y, '#');
    for (let x = 16; x <= PW - 17; x += 9) if (Math.abs(x - 75) > 8) { K.rect(x, 3, x + 2, 5, 'w'); }
    K.rect(FRONT.x0, FRONT.y, FRONT.x1, FRONT.y, ':');           // the door's cells (the exits stand on them)
    return K.rows();
  })();
  // named cells for tests and tools (see twilight.js). door: press w to go in; fight: where the garden fight bot starts
  G.twilight.house = { get CAP_AT() { return CAP_AT; }, GALS, get FLOOR_AT() { return FLOOR_AT; } };   // for tests (the wood scenario's hall checks)
  G.twilight.warPose = warPose;   // for tests (the wood scenario sets each pose and compares bodies)
  G.twilight.SPOTS = G.twilight.SPOTS || {};
  G.twilight.SPOTS.path = { door: { x: 75, y: FRONT.y + 1 }, fight: { x: 75, y: GATE.y - 3 }, garden: GARDEN, trails: TRAILS };
  G.registerZone(Object.assign({
    id: 'tw_path', name: 'the bramble path', scale: 3, map: pathMap,
    onFrame(z) { sweepTells(z); },
    spawn: { x: 75, y: PH - 3 }, entries: { glade: { x: 75, y: PH - 3 }, house: { x: 75, y: FRONT.y + 2 } },
    respawn: { zone: 'tw_path', x: 75, y: PH - 3 },
    legend: Object.assign(ART, {
      Y: TWL.WOOD_LEGEND.Y, ',': TWL.WOOD_LEGEND[','], b: TWL.WOOD_LEGEND.b,
      ':': { tile: ':', color: ['#8a7a6a', '#7e7060'], name: 'a path', desc: 'A path of mossy flat stones.' },
      '.': { tile: '.', glyphs: '.,.\'', color: ['#6a6070', '#625868'], name: 'a trail', desc: 'A narrow trail trodden through the brambles.' },
      // brambles are a wall you can see over (rock: solid, not opaque), so the winding path ahead stays in view
      j: { tile: '^', glyph: '§', color: ['#6a5a7e', '#5e5072', '#74648a'], name: 'brambles', desc: 'Brambles with blue thorns, far too thick to push through.' },
      '"': { tile: '"', color: ['#4e6a6a', '#466262'], name: 'long grass', desc: 'Long, uncut grass.' },
      h: { tile: 'T', glyph: '▒', color: ['#3a5a4a', '#34524a', '#3e5e4e'], name: 'a hedge', desc: 'An overgrown garden hedge. It\'s taller than you and too thick to see through.' },
      g: { tile: ':', glyph: '·', color: ['#9a9088', '#8e847c'], name: 'gravel', desc: 'A gravel walk, with weeds coming up through it.' },
      f: { tile: '^', glyph: '▓', color: ['#5e5a62', '#56525a'], name: 'the fountain\'s rim', desc: 'The stone rim of a big fountain, cracked and dry.' },
      d: { tile: '^', glyph: '░', color: ['#5a5a6a'], name: 'a dry basin', desc: 'The bottom of the fountain, full of dead leaves and a few green coins.' },
      '#': { tile: '#', color: ['#6a5a50', '#5e5046', '#56483e'], name: 'the house', desc: 'A big old house, with ivy up to the gutters and most of the windows boarded over.' },
      w: { tile: '#', glyph: '▤', color: ['#4a3e34'], name: 'a boarded window', desc: 'A window with boards nailed across it from the inside.' },
    }),
    entities: [
      // the old ids first (twpath_to_glade, _2; twpath_to_house, _2), then the rest of each five-wide way
      ...[0, 1, 2, 3, 4].map((k) => ({ kind: 'exit', id: 'twpath_to_glade' + (k === 1 ? '_2' : k ? '_' + (k + 1) : ''), x: 73 + k, y: PH - 1, to: 'twilight', at: 'path', glyph: 'v', color: '#9a9ac0', name: 'the way back to the glade' })),
      ...[0, 1, 2, 3, 4].map((k) => ({ kind: 'exit', id: 'twpath_to_house' + (k === 1 ? '_2' : k ? '_' + (k + 1) : ''), x: FRONT.x0 + k, y: FRONT.y, to: 'tw_house', at: 'front', glyph: '+', color: '#b08a5a', name: 'the front door' })),
      ...GARDEN.map((g, k) => ({ kind: 'enemy', enemy: 'twbones', id: 'tw_garden' + k, x: g.x, y: g.y, unique: true })),
      // the side trails' caches, at the far side of each clearing, and their warriors, between you and the cache
      ...TRAILS.map((t, k) => Object.assign({ kind: 'chest', id: 'tw_trailbox' + k,   // was tw_trailcache (opened ones held 400-900 ff; renamed 2026-12-19 so they hold the beetles)
       x: t.at[0] + (t.at[0] < t.from[0] ? -6 : 6), y: t.at[1] - 2, glyph: '▣', color: '#b08a5a',
        name: 'an old strongbox', text: 'You prise the lid off the old strongbox.', emptyText: 'The strongbox is empty now.' }, t.chest)),
      ...TRAILS.filter((t) => t.bones).map((t, k) => ({ kind: 'enemy', enemy: 'twbones', id: 'tw_trailbones' + k, x: t.at[0], y: t.at[1], unique: true })),
    ],
    onEnter(z) {
      G.discover('n_twpath');
      if (!z.data.told) { z.data.told = true; W.log('There\'s a path through the brambles, and a big dark house at the end of it. Something is walking about in the front garden.', 'muted'); }
    },
  }, LIGHT));

  // ======================================================================== the house: the long hall, the pantry, Oswin's room
  // Scale 3 (docs/wiki/43 "Scale 3: the rest of the realm"). The hall is one screen: 113 x 26 cells fits the owner's
  // window (113 x 27 at 1288 x 676) and the camera clamps to the map, so the whole fight, archer included, is always in
  // view. The gallery is the west end (x 1..6) behind its rail (x 7); the floor is x 8..111, y 1..24; the pantry is walled
  // off in the south-east corner (barred until the ordeal is won); the front door is in the south wall; the inner door in
  // the east wall leads to Oswin's room, its own screen (tw_oswin).
  const HW = 113, HH = 26;
  const HOUSE = { railX: 7, galX: 4, galY0: 2, galY1: 23, startY: 21, front: { x0: 50, x1: 52 }, inner: { x: 112, y0: 4, y1: 6 }, pantry: { x0: 101, x1: 103, y: 13 } };
  // where the hall's creatures stand up (each a 3x3 patch of open floor), and the captain's middle
  const RISE = [[30, 12], [60, 12], [88, 8], [20, 4], [60, 21], [88, 20]], CAP_AT = [56, 12];
  // shorter tables pushed out toward the ends of the hall: the middle is open floor for the captain (owner 2026-12-19:
  // "captain doesn't have much room to maneuver"); four units long, still cover from the galleries
  const TABLES = [[14, 8], [70, 8], [14, 17], [70, 17]], TABLE_LEN = 12;
  const PILLARS = [[40, 3], [90, 14], [40, 21], [76, 21]];
  const NORTH = { x0: 60, x1: 93, y0: 1, y1: 3, rail: 4 };   // the north gallery (GALS.north walks it)
  const houseMap = (() => {
    const K = G.mapkit.grid(HW, HH, '#', 9555);
    K.rect(1, 1, 6, HH - 2, '=');                    // the gallery: reached by no stair
    K.rect(HOUSE.railX, 1, HOUSE.railX, HH - 2, 'r'); // its rail
    K.rect(8, 1, HW - 2, HH - 2, '_');               // the hall floor
    K.rect(50, 0, 58, 0, 'H');                       // the hearth in the north wall
    K.rect(NORTH.x0, NORTH.y0, NORTH.x1, NORTH.y1, 'n'); K.rect(NORTH.x0 - 1, NORTH.rail, NORTH.x1 + 1, NORTH.rail, 'r'); K.rect(NORTH.x0 - 1, 1, NORTH.x0 - 1, NORTH.rail, 'r'); K.rect(NORTH.x1 + 1, 1, NORTH.x1 + 1, NORTH.rail, 'r');   // the north gallery, railed round
    for (const [x, y] of TABLES) K.rect(x, y, x + TABLE_LEN - 1, y, 't');
    for (const [x, y] of PILLARS) K.rect(x, y, x + 2, y + 1, 'P');
    // the pantry
    // its two inner walls let light and sight through (solid, not opaque): opaque, the pantry's corner cut a stepped
    // shadow out of your own lantern light across the hall floor (owner and blind playtest 2026-12-19)
    K.rect(95, 13, HW - 2, 13, 'W'); K.rect(95, 13, 95, HH - 2, 'W'); K.rect(HOUSE.pantry.x0, 13, HOUSE.pantry.x1, 13, '_');
    K.rect(97, 14, HOUSE.pantry.x0 - 2, 14, 's'); K.rect(HOUSE.pantry.x1 + 2, 14, 110, 14, 's');   // shelves either side of the door
    K.rect(HOUSE.front.x0, HH - 1, HOUSE.front.x1, HH - 1, '_'); K.rect(HOUSE.inner.x, HOUSE.inner.y0, HOUSE.inner.x, HOUSE.inner.y1, '_');
    // roots through the floor, ivy in from the windows (never where something stands up, nor on the way in)
    for (let i = 0; i < 90; i++) {
      const x = 9 + Math.floor(K.r() * 85), y = 2 + Math.floor(K.r() * 22);
      if (K.get(x, y) === '_' && !RISE.concat([CAP_AT]).some(([a, b]) => Math.abs(a - x) < 4 && Math.abs(b - y) < 3) && Math.abs(x - 51) > 2) K.set(x, y, K.r() < 0.5 ? 'q' : 'l');
    }
    return K.rows();
  })();
  // Oswin's quarters (wood3 2026-12-19, owner: room "kinda small"; was one 36 x 24 room): 96 x 42 cells. A wide passage
  // runs east-west through the middle from the hall's door (west wall) to the back door (east wall); off it, four rooms
  // through open doorways: his study (north-west, where he sits), the kitchen (north-east), the lantern store
  // (south-west) and his bedroom (south-east). Furniture is see-through (tile '^'), so nothing throws a wedge of shadow.
  const OW = 96, OH = 42, BACKDOOR = { x: OW - 1, y0: 20, y1: 22 }, HALLDOOR = { x: 0, y0: 20, y1: 22 };
  const OSWIN_AT = { x: 24, y: 11 };   // his feet: he stands in front of the tall desk, clear of it
  const oswinMap = (() => {
    const K = G.mapkit.grid(OW, OH, '#', 9556);
    K.rect(1, 1, OW - 2, OH - 2, '_');
    K.rect(HALLDOOR.x, HALLDOOR.y0, HALLDOOR.x, HALLDOOR.y1, '_'); K.rect(BACKDOOR.x, BACKDOOR.y0, BACKDOOR.x, BACKDOOR.y1, '_');
    // the passage's walls, with a doorway into each room; the wall between the rooms on each side
    // inner walls are thin boards (tile W: solid, see-through), so the rooms never show as hard black wedges through
    // their doorways (the owner's complaint about the hall's shadows)
    K.rect(1, 16, OW - 2, 16, 'W'); K.rect(1, 26, OW - 2, 26, 'W');
    K.rect(47, 1, 47, 15, 'W'); K.rect(47, 27, 47, OH - 2, 'W');
    for (const x of [22, 70]) { K.rect(x, 16, x + 3, 16, '_'); K.rect(x, 26, x + 3, 26, '_'); }
    // the study: his tall desk, shelves of ledgers along the north wall, a chair
    K.rect(3, 1, 44, 1, 's'); K.rect(16, 5, 32, 5, 'd'); K.set(24, 6, 'c'); K.rect(4, 6, 6, 12, 's');
    // the kitchen: the stove, a table, a dresser
    K.rect(78, 2, 84, 4, 'v'); K.rect(56, 8, 68, 10, 'k'); K.rect(88, 3, 93, 3, 's'); K.rect(50, 2, 52, 13, 'x');
    // the lantern store: stacks of empty lanterns in rows
    for (let y = 29; y <= 39; y += 3) for (let x = 4; x <= 40; x += 6) K.rect(x, y, x + 3, y + 1, 'L');
    // the bedroom: a narrow bed, a chest, a washstand
    K.rect(82, 30, 92, 32, 'B'); K.rect(52, 37, 56, 38, 'x'); K.rect(88, 37, 92, 38, 'k');
    return K.rows();
  })();
  // front: the entry cell; hall: a cell that starts the ordeal; oswin: beside him (zone tw_oswin); cap*/war*: open floor
  // for a test captain or warrior and where the player stands facing it; pantry: in front of its box
  G.twilight.SPOTS.house = { front: { x: 51, y: HH - 3 }, hall: { x: 51, y: 19 }, oswinZone: 'tw_oswin', oswin: { x: OSWIN_AT.x, y: OSWIN_AT.y + 2 },
    capSpawn: { x: 56, y: 12 }, capStand: { x: 56, y: 24 }, warSpawn: { x: 30, y: 12 }, warStand: { x: 30, y: 14 }, pantry: { x: 107, y: 22 } };
  const HOUSE_LEGEND = {
    '#': { tile: '#', color: ['#4a3e36', '#443830'], name: 'a wall', desc: 'A wall of dark old panelling, with ivy coming in through the cracks.' },
    _: { tile: '_', name: 'floorboards', desc: 'Old, bumpy floorboards. Roots are coming up through some of them.' },
    q: { tile: '_', glyph: '∩', color: ['#5a4a3a'], name: 'a root', desc: 'A root as thick as your arm, coming up through the floorboards.' },
    l: { tile: '_', glyph: '"', color: ['#3e5a46'], name: 'ivy', desc: 'Ivy that has come in through a broken window and spread across the floor.' },
  };
  const innerShut = () => !G.zoneData('tw_house').ordeal;
  G.registerZone(Object.assign({
    id: 'tw_house', name: 'the clerk\'s house', scale: 3, map: houseMap,
    spawn: { x: 51, y: HH - 3 }, entries: { front: { x: 51, y: HH - 3 }, oswin: { x: HW - 3, y: 5 } },
    respawn: { zone: 'tw_path', x: 75, y: FRONT.y + 2 },   // outside the front door
    legend: Object.assign({}, HOUSE_LEGEND, {
      '=': { tile: '_', glyph: '=', color: ['#6a5040'], name: 'the gallery', desc: 'A gallery at the end of the hall. There are no stairs up to it any more.' },
      n: { tile: '_', glyph: '=', color: ['#6a5040'], name: 'the gallery', desc: 'A gallery along the north wall, over the floor. There are no stairs up to it.' },
      r: { tile: '^', glyph: '║', color: ['#7a6050'], name: 'the gallery rail', desc: 'A carved rail along the edge of the gallery, too high to climb.' },
      H: { tile: '#', glyph: '▓', color: ['#5a4030'], name: 'the hearth', desc: 'A cold hearth, big enough to stand up in.' },
      t: { tile: '^', glyph: '╤', color: ['#6a5040'], name: 'a long table', desc: 'A long table laid for a feast, with a generous helping of dead leaves on every plate.' },
      W: { tile: '^', glyph: '#', color: ['#4a3e36', '#443830'], name: 'a wall', desc: 'The pantry wall, made of old boards with light showing between them.' },
      P: { tile: '^', glyph: '█', color: ['#5a4a40'], name: 'a pillar', desc: 'A thick wooden pillar holding up the roof, carved with leaves.' },
      s: { tile: '^', glyph: '▭', color: ['#6a5a48'], name: 'shelves', desc: 'Pantry shelves, full of jars that went off years ago.' },
    }),
    entities: [
      ...[0, 1, 2].map((k) => ({ kind: 'exit', id: 'twhouse_to_path' + (k === 1 ? '_2' : k ? '_3' : ''), x: HOUSE.front.x0 + k, y: HH - 1, to: 'tw_path', at: 'house', glyph: '+', color: '#b08a5a', name: 'the front door',
        requires: () => !ordealRunning(), lockedText: 'Something is holding the doors shut.' })),
      ...[0, 1, 2].map((k) => ({ kind: 'exit', id: 'twhouse_to_oswin' + (k ? '_' + (k + 1) : ''), x: HOUSE.inner.x, y: HOUSE.inner.y0 + k, to: 'tw_oswin', at: 'hall', glyph: '+', color: '#8a6a4a', name: 'a heavy door',
        requires: () => !innerShut(), lockedText: 'The door won\'t open, but there\'s light under it.',
        desc: () => (innerShut() ? 'A heavy door in the east wall of the hall. There\'s light under it, but it won\'t open.' : 'The door to Oswin\'s room, open now.') })),
      // shut, the inner door is a solid door in the wall (no alcove to be cornered in: 2026-12-19 fight bot)
      ...[0, 1, 2].map((k) => ({ kind: 'thing', id: 'tw_innerdoor' + (k ? '_' + (k + 1) : ''), x: HOUSE.inner.x, y: HOUSE.inner.y0 + k, glyph: '+', color: '#8a6a4a', solid: true, opaque: true,
        name: 'a heavy door', verb: () => null, when: innerShut, desc: 'A heavy door in the east wall of the hall. There\'s light under it, but it won\'t open.' })),
      // the pantry door is barred while the ordeal runs, and until it is won (design review 2026-12-19: a safe room)
      ...[0, 1, 2].map((k) => ({ kind: 'thing', id: 'tw_pantrydoor' + (k ? '_' + (k + 1) : ''), x: HOUSE.pantry.x0 + k, y: HOUSE.pantry.y, glyph: '+', color: '#8a6a4a', solid: true, opaque: true,
        name: 'a pantry door', verb: () => null, when: innerShut, desc: 'A low door into a pantry. Something on the other side is holding it shut.' })),
      { kind: 'chest', id: 'tw_pantrybox', x: 108, y: 22, glyph: '▣', color: '#b08a5a', name: 'a bread crock', text: 'You lift the lid off the big bread crock.', emptyText: 'The crock is empty now.',
        fireflies: 150000, items: [{ id: 'honeycake', q: 2 }, { id: 'healpotion', q: 1 }, { id: 'gloambeetle', q: 4 }] },
    ],
    onEnter(z) {
      G.discover('n_twhouse');
      z.ord = null;
      // the pantry's walls and floor count as seen from the start: unseen, its corner of the hall drew as a hole in the
      // map (owner 2026-12-19: "the right side randomly not being there looks like a glitch")
      for (let y = 12; y < z.h; y++) for (let x = 94; x < z.w; x++) { const i = y * z.w + x; if (!z.seen[i]) { z.seen[i] = 1; z.seenDirty = true; } }
      if (!G.zoneData('tw_house').ordeal && !z.data.toldHall) { z.data.toldHall = true; W.log('You\'re in a long, cold hall with plants growing all over it. The tables are still laid for a feast, and there\'s light under a door in the far wall.', 'muted'); }
    },
    // the hall is one lit room: from anywhere in it, all of it is in view, so the pantry's corner doesn't cut a stepped
    // dark wedge across the floor (blind playtest 2026-12-19). In the pantry, plain line of sight.
    roomSight(z, x, y) {
      const inPantry = (px, py) => px >= 95 && py >= 13;
      if (inPantry(x, y)) return null;
      if (!z.hallIdx) { z.hallIdx = []; for (let yy = 0; yy < z.h; yy++) for (let xx = 0; xx < z.w; xx++) if (!inPantry(xx, yy) || xx === 95 || yy === 13) z.hallIdx.push(yy * z.w + xx); }
      return z.hallIdx;
    },
    onFrame(z, dt) { sweepTells(z); ordealFrame(z, dt); },
  // a low fire-glow of its own (owner 2026-12-19: with only your lamp, every pillar and table threw a hard black wedge)
  }, LIGHT, { ambient: 0.8, ambientColor: '#c89a70' }));
  G.registerZone(Object.assign({
    id: 'tw_oswin', name: 'the clerk\'s house', scale: 3, map: oswinMap,
    spawn: { x: 2, y: 21 }, entries: { hall: { x: 2, y: 21 }, back: { x: OW - 3, y: 21 } },
    respawn: { zone: 'tw_path', x: 75, y: FRONT.y + 2 },
    legend: Object.assign({}, HOUSE_LEGEND, {
      W: { tile: '^', glyph: '#', color: ['#4a3e36', '#443830'], name: 'a wall', desc: 'A thin wall of old boards that lets the light through.' },
      s: { tile: '^', glyph: '▥', color: ['#6a5040', '#5e483a'], name: 'shelves of ledgers', desc: 'Shelves of ledgers, all labelled "the evening round" with the year. The last one stops halfway down a page.' },
      k: { tile: '^', glyph: '▭', color: ['#7a5a40'], name: 'a table', desc: 'A scrubbed table, laid for one.' },
      x: { tile: '^', glyph: '▤', color: ['#6a5a4a'], name: 'a dresser', desc: 'A dresser of blue china, with one of each kind of plate and cup.' },
      d: { tile: '^', glyph: '▤', color: ['#8a6a4a'], name: 'a tall desk', desc: 'The ledger on this clerk\'s desk is open. Every line says "out by six, back by seven", and they\'ve all been ticked except the last one.' },
      B: { tile: '^', glyph: '▬', color: ['#6a5a6a'], name: 'a narrow bed', desc: 'A narrow bed, still neatly made because it\'s never late enough to go to bed.' },
      L: { tile: '^', glyph: 'ō', color: ['#9a8a6a'], name: 'lanterns', desc: 'A stack of empty storm lanterns, with O.F. scratched on the bottom of every one.' },
      c: { tile: '_', glyph: '╥', color: ['#7a6a5a'], name: 'a chair', desc: 'A chair by the stove.' },
      v: { tile: '^', glyph: '▓', color: ['#3a3a40'], name: 'a stove', desc: 'A warm iron stove. The pot on it is full of leek broth.' },
    }),
    entities: [
      ...[0, 1, 2].map((k) => ({ kind: 'exit', id: 'twoswin_to_hall' + (k ? '_' + (k + 1) : ''), x: HALLDOOR.x, y: HALLDOOR.y0 + k, to: 'tw_house', at: 'oswin', glyph: '+', color: '#8a6a4a', name: 'the door to the hall' })),
      ...[0, 1, 2].map((k) => ({ kind: 'exit', id: 'twhouse_to_back' + (k === 1 ? '_2' : k ? '_3' : ''), x: BACKDOOR.x, y: BACKDOOR.y0 + k, to: 'tw_back', at: 'house', glyph: '+', color: '#b08a5a', name: 'the back door' })),
      { kind: 'npc', id: 'tw_oswin', x: OSWIN_AT.x, y: OSWIN_AT.y, name: 'Oswin', glyph: '☻', ...TWL.LOOKS.oswin, footprint: true, footprintBox: true /* all of him is solid: no stepping between his legs */, desc: 'An old man in a clerk\'s coat with ink on the cuffs. He checks his pocket watch every few seconds.', talk: oswin },
      { kind: 'lamp', id: 'tw_oswinlamp', x: 20, y: 4, lit: true, radius: 4, lightColor: '#ffc880', name: 'a lantern on the desk', litText: 'The only lantern in the house that\'s lit.' },
    ],
  // lit like the hall (a warm glow of his own), so his lamp alone doesn't throw hard shadows round the furniture
  }, LIGHT, { ambient: 0.8, ambientColor: '#c89a70' }));

  // ---------------------------------------------------------------- the ordeal
  function ordealRunning() { const z = W.zone; return !!(z && z.id === 'tw_house' && z.ord && !z.ord.won); }
  // a hall creature pays (fireflies, beetles) only the first time its slot is beaten: the ordeal starts over if you
  // leave mid-fight, and fast travel out is allowed (design review 2026-12-19: a beetle farm). Saved in tw_house.paid.
  const paidRec = () => { const d = G.zoneData('tw_house'); return (d.paid = d.paid || {}); };
  function ordealFrame(z, dt) {
    const d = G.zoneData('tw_house');
    if (d.ordeal) return;
    const p = z.player;
    if (!z.ord) {
      if (p.y <= HOUSE.startY) {
        z.ord = { wave: -1, live: [], tell: 0.6 };
        // the front doors bang shut: solid while it runs (the doorway was a pocket a shield bearer could pin you in)
        for (let x = HOUSE.front.x0; x <= HOUSE.front.x1; x++) z.spawn({ kind: 'thing', id: 'tw_frontshut' + x, x, y: HH - 1, glyph: '+', color: '#8a6a4a', solid: true, opaque: true,
          name: 'the front door', verb: () => null, desc: 'Something is holding the front doors shut.' });
        W.log('The doors bang shut behind you, and the floorboards in the hall start to lift.', 'c-bad');
        console.log('[twilight] ordeal starts');
      }
      return;
    }
    const o = z.ord;
    if (o.won) return;
    // they fight until the end: no losing you behind a pillar (the engine drops a creature after 3 s out of sight)
    for (const e of o.live) if (!e.pile && !e.dead) { e.engaged = true; e.lostT = 0; }
    for (const e of o.live) if (e.dead && !paidRec()[e.id]) { paidRec()[e.id] = true; console.log('[twilight] hall slot paid', e.id); }
    o.live = o.live.filter((e) => !e.dead && z.entities.includes(e));
    // the last wave's second floor archer: up when the captain is down to half
    const w0 = T.WAVES[o.wave];
    if (w0 && w0.reinforce && !o.reinforced && o.live.some((e) => e.enemy === 'twcaptain' && e.p2)) {
      o.reinforced = true;
      // the spot furthest from you that no creature is standing near (code review 2026-12-19: it could stand up inside the
      // first floor archer, still near its own spot)
      const clear = (s) => !z.entities.some((q) => q.kind === 'enemy' && !q.dead && Math.abs(q.x - s[0]) < 6 && Math.abs(q.y - s[1]) < 5);
      const spots = FLOOR_AT.slice().sort((a, b) => (clear(b) - clear(a)) || (Math.hypot(b[0] - p.x, b[1] - p.y) - Math.hypot(a[0] - p.x, a[1] - p.y)));
      for (let i = 0; i < w0.reinforce; i++) rise(z, o, [{ enemy: 'twarcherf', at: spots[i], tag: 'r' + i }], 'A heap of bones by the wall stands up with a bow.');
    }
    if (o.live.length || o.rising) return;
    if (o.wave >= T.WAVES.length - 1) return win(z);
    // the next wave: the floor heaves where they will stand up, then they stand up
    o.wave++;
    const w = T.WAVES[o.wave], specs = [];
    let k = 0;
    for (let i = 0; i < (w.bones || 0); i++) specs.push({ enemy: 'twbones', at: RISE[k++] });
    for (let i = 0; i < (w.shield || 0); i++) specs.push({ enemy: 'twshield', at: RISE[k++] });
    if (w.captain) specs.push({ enemy: 'twcaptain', at: CAP_AT, wide: true });
    if (w.archer) specs.push({ enemy: 'twarcher', at: [GALS.west.at, 12], noTell: true, gal: 'west' });
    if (w.archerN) specs.push({ enemy: 'twarcher', at: [76, GALS.north.at], noTell: true, gal: 'north', tag: 'n' });
    for (let i = 0; i < (w.floor || 0); i++) specs.push({ enemy: 'twarcherf', at: FLOOR_AT[i], tag: 'f' + i });
    rise(z, o, specs, o.wave === 2 ? 'Something moves up on both galleries, and the biggest heap of bones stands up in the middle of the hall.' : null);
  }
  // the floor heaves where they will stand up (gallery archers come unmarked), then they stand up; a slot's id is fixed
  // (wave, kind, number or tag) so it pays only the first time (paidRec)
  const FLOOR_AT = [[100, 6], [22, 21], [22, 4]];
  function rise(z, o, specs, text) {
    o.rising = true;
    const cells = [];
    for (const s of specs) if (!s.noTell) for (let dy = -1; dy <= 1; dy++) for (let dx = s.wide ? -2 : -1; dx <= (s.wide ? 2 : 1); dx++) cells.push({ x: s.at[0] + dx, y: s.at[1] + dy });
    z.telegraph(cells.length ? cells : [{ x: specs[0].at[0], y: specs[0].at[1] }], T.WAVE_TELL, () => {
      o.rising = false;
      specs.forEach((s, n) => {
        const id = 'tw_hall_' + o.wave + '_' + s.enemy + '_' + (s.tag || n);
        const e = z.spawn({ kind: 'enemy', enemy: s.enemy, id, x: s.at[0], y: s.at[1] });
        if (!e) return;
        if (s.gal) e.gal = s.gal;
        e.engaged = true; o.live.push(e);
        if (paidRec()[id]) e.drops = {};
      });
      console.log('[twilight] wave', o.wave + 1, 'up:', specs.map((s) => s.enemy + (s.gal ? '(' + s.gal + ')' : '')).join(', '));
      if (text) W.log(text, 'c-bad');
    }, '#9a8a6a', { style: 'ground', glyphs: '≈#' });
  }
  function win(z) {
    const o = z.ord; o.won = true;
    G.zoneData('tw_house').ordeal = true;
    for (const e of z.entities.filter((x) => /^tw_(pantrydoor|innerdoor|frontshut)/.test(x.id))) z.remove(e);
    z.invalidate();
    console.log('[twilight] ordeal won');
    W.log('The last of the bones goes still. The doors creak open, and so does the door in the far wall. A voice calls out from the room behind it, "You can come in now, but please wipe your feet!"', 'c-good');
  }

  // ---------------------------------------------------------------- Oswin
  G.registerPortrait('Oswin', [
    '     _______',
    '    /  ___  \\',
    '   |  (o o)  |',
    '   |    ^    |',
    '    \\  ---  /',
    '   __|_____|__',
    '  /  |  :  |  \\',
  ].join('\n'));
  const os = (t) => ({ who: 'Oswin', text: t });
  G.registerCast({ id: 'oswin', name: 'Oswin Fell', role: 'clerk of the evening round', order: 47, line: 'Still waiting for it to be seven o\'clock.' });
  function oswin(e, z) {
    G.meet('oswin'); G.discover('n_oswin');
    const d = G.zoneData('tw_house'), bk = G.zoneData('tw_back'), rd = G.zoneData('tw_roost');
    const lines = [], metBefore = !!d.said_hello;   // the beetles come up from the second talk on
    const once = (k, ls) => { if (d['said_' + k]) return false; d['said_' + k] = true; lines.push(...ls.map(os)); console.log('[twilight] Oswin says', k); return true; };
    once('hello', [
      'Oh, hello! I\'m Oswin Fell. I\'m so sorry about the skeletons. I live with them, and they\'re lovely once they get used to you.',
      'I can\'t stay long, because I\'ve got to have the lanterns back at the works by seven. I followed them through the fairy ring one evening, and my watch has said five to seven ever since.',
    ]);
    // two bubbles to a talk (docs/wiki/02-voice.md): his news about the lamps waits for the second one
    if (metBefore) {
      if (G.flag('worksFar')) once('farshop', ['The lamps always came home with half their light gone, and I never knew who\'d used it, so I\'ve had to leave the OUT column in my ledger empty. Now I can write down that it went to the old workshop!']);
      else if (G.flag('worksRound')) once('outcol', ['They\'ve hung my board up again? Then they must be sending the lamps out every evening! I only ever filled in the BACK column, when they came home. I don\'t know who was supposed to fill in the one headed OUT, at the other end of the round.']);
    }
    // the wood: a choice for as long as he hasn't told you. His short reminder further down gives both hints as well, so they can't be missed
    const wood = () => {
      console.log('[twilight] Oswin says wood'); d.said_wood = d.said_raven = true;
      const ls = [os('That\'s the wood. Everybody gets lost in there, but if you turn round and go back the way you came, you\'ll always pop out at my gate.')];
      if (!G.qty('twmap')) ls.push(os('The raven is the only one who knows the way around. Bring me one of its feathers and I\'ll draw you a map with it.'));
      G.ui.dialog(ls);
    };
    if (G.qty('ravenfeather')) {
      G.take('ravenfeather', 1); G.give('twmap', 1); G.discover('n_twmap');
      console.log('[twilight] Oswin made the map');   // never the way itself: the play log is downloadable
      lines.push({ who: '', text: 'Oswin sharpens the raven\'s feather into a pen, dips it in ink, and draws for a long time on the back of a page from his ledger. Then he blows on it and gives it to you.' },
        os('There you are! That\'s the wood, or as much of it as the raven knew. Mark the place you want to go, and the way there will light up.'));
      G.ui.tabs.map._new = true; G.ui.renderTabs();   // the world map has a new sheet's worth on it (twilight-course.js)
    } else if (lines.length) {
      // a first talk: the introduction is enough
    } else if (!G.qty('twmap') && ((bk.guesses || []).length >= 1 || (bk.lostOuts || 0) >= 2) && !rd.seen) {
      // the counting stone (twilight-wood.js): he points at it once there is a row on it, on old saves too ('four' was
      // keyed on lostOuts and may be spent already)
      if (!once('four', [
        'Are you still looking? I counted once, and the wood never lets you go more than four clearings before it puts you back at my gate.',
        'I\'d tell you the way if I could, but it\'s different for everybody who comes through the ring, so mine wouldn\'t be any use to you.',
      ]) && !((bk.guesses || []).length && once('stone', [
        'Have you looked at the stone by my gate? Every time the wood puts you back, there\'s another row of pebbles on it, and it shows how close you came.',
        'I don\'t know who lays them. I\'ve tried saying thank you to the stone, just in case.',
      ]))) lines.push(os((bk.guesses || []).length ? 'Oh dear, four clearings and you\'re back at my gate again. Have a look at the stone, and do keep trying.' : 'Oh dear, four clearings and you\'re back at my gate again, but do keep trying.'));   // a save from before the stone has lost walks but no rows yet
    } else if (!G.qty('twmap') && rd.seen && !G.flag('twravenDead')) {
      if (!((rd.tries || 0) >= 1 && once('lit', ['You found the roost! Did the raven hurt you? Ravens hate a lit tree, you know. The light gets in their eyes.']))) lines.push(os('So you\'ve found the raven\'s roost! I\'ve heard the raven often enough, but I\'ve never managed to find where it lives.'));
    } else if (G.qty('nagascale') >= T.PLATES.coat.scales && once('scales', ['Are those naga scales? I\'ve got a needle that goes through anything, so if you bring me everything on my list, I\'ll sew you a coat that nothing can get a grip on.'])) {
      // he offers the coat (shop `oswin`, twilight-beetles.js) the first time you carry enough scales
    } else if (G.qty('twmap')) {
      lines.push(os(['You\'ve seen more of that wood than I have now! I only know the parts that the raven\'s feather wanted to draw.', 'The map will take you back to anywhere you\'ve already been. I still go by the lamps myself.', 'I must get back to the works and hand my ledger in. It\'ll be seven any minute now.'][Math.floor(Math.random() * 3)]));
    } else {
      lines.push(os('The wood\'s through my back door, and if you get lost, just go back the way you came. If you can bring me one of the raven\'s feathers, I\'ll draw you a map.'));
    }
    // the beetles (twilight-beetles.js): he asks for them once you've met him, then trades. What he says grows with
    // his count (tw_house.counted, beetles traded): he has noticed where they go, and it points into the wood.
    if (metBefore && !d.said_beetles && once('beetles', [
      'Have you seen the little beetles in the grass, blue at one end and pink at the other? I\'ll trade you for any you catch. The house is full of things the skeletons don\'t want. I\'m still a clerk, though, so I\'ll have to charge you some fireflies as well.',
    ])) G.discover('n_twbeetles');
    else if (d.said_beetles) {
      const c = d.counted || 0, L = T.COUNT_LINES, tier = c >= L[2] ? 3 : c >= L[1] ? 2 : c >= L[0] ? 1 : 0;
      if (tier >= 1) once('count1', ['Have you ever put a beetle down and watched where it goes? They all go the same way, away from the house and into the wood.']);
      if (tier >= 2) once('count2', ['I let one go at my back gate once and followed it. It took four turnings, and then it stopped and sat there as if it was waiting for a door to open.']);
      if (tier >= 3) once('count3', ['I\'ve counted an awful lot of beetles now, and I\'m sure they\'re all walking to the same thing out in that wood. I only wish I knew what it was.']);
    }
    const trade = [];
    if (!d.said_wood) trade.push({ label: 'what\'s out the back door?', fn: wood });
    if (d.said_beetles) trade.push({ label: 'trade', fn: () => G.openShop('oswin') });
    if (trade.length) trade.push({ label: 'goodbye', fn: () => {}, esc: true });
    G.ui.dialog(lines, trade.length ? trade : undefined);
  }

  // ---------------------------------------------------------------- notes
  G.registerNote({ id: 'n_twpath', cat: 'places', title: 'the bramble path', text: 'A path north from the twilight glade, through brambles, to a big overgrown house. Skeletons walk about in the front garden.' });
  G.registerNote({ id: 'n_twhouse', cat: 'places', title: 'the clerk\'s house', text: 'The big house at the end of the bramble path. Its long hall is full of bones that stand up when you walk in. Oswin lives in the room behind it.' });
  G.registerNote({ id: 'n_oswin', cat: 'people', title: 'Oswin Fell', text: 'The old clerk of the evening round at the lantern works. He followed his lanterns through the fairy ring one evening, and his watch has said five to seven ever since.\n\n**If I get lost in the wood behind his house:** turn round and go back the way I came, and I\'ll always come out at his back gate.' });
  G.registerNote({ id: 'n_twbones', cat: 'creatures', title: 'bone warriors', text: 'Skeletons with swords and shields. When one falls apart, it pulls itself back together after a while.\n\n**To stop it getting up:** kick the bones apart first.' });
})();
