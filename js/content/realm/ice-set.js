// The glacier, the ice palace and the snow queen (67): what comes home from it: materials, gear, wants, stock, bough, rematch.
// What each piece does is decided in docs/wiki/71-realm-build.md section 6; the numbers are REALM_ANCHORS. Design: 67.
//
// S: what is going on now, one visit's worth. S.shoes: seconds till the shoes will do it again; S.cuts: the glass sword's
// cuts in the air; S.slides: creatures sliding (cold hands, thin ice); S.patches: ice left where you vaulted from.
// Saved: G.state.flags.iceBlows (blows left in cold hands), zoneData('tw_log').iceShelf, zoneData('tw_grove').icePen.
// A slowed creature has `slowT` > 0 (seconds left): the yeti's mitts, or anything else, can ask that.
(function () {
  const W = G.world, fx = W.fx, RL = G.realm, I = G.ice, TWL = G.twilight, AS = W.CELL_ASPECT, { fade, hash } = fx, rgb = W.rgb, now = () => G.state.playTime;
  const art = (cat, rows) => ({ cat, art: rows.replace(/^\n/, '') }), has = (id) => G.skills.has(id), worn = (id) => TWL.gear.worn(id), grade = (id) => G.grades.of(id);
  const foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden, ordinary = (e) => foe(e) && !e.boss && !e.heavy && !/^twnaga/.test(e.enemy);
  const T = { SHOES: { up: 1, again: 5, high: 5, speed: 30, wide: 10, blow: 1.3 }, CUT: { secs: 2, third: 3, share: 1 / 3 }, HANDS: { blows: 15, speed: 48 }, COLD: { secs: 3, thin: 5, wide: 5, still: 1.5 }, EVENING: 1200 };
  const S = I.set = { T, shoes: 0, cuts: [], slides: [], patches: [], last: new Map(), z: null };

  // ================================================================ the things
  G.registerItem({ id: 'iceclear', name: 'a piece of clear ice', plural: 'pieces of clear ice', color: '#cfe8ff', desc: 'Ice you can read through. It has been in your pocket for some time now and your pocket is dry.', meta: art('ingredients', String.raw`
   ______
  /    /|
 /____/ |
 |    | /
 |____|/`) });
  G.registerItem({ id: 'icepearl', name: 'a frost pearl', plural: 'frost pearls', color: '#e8e0ff', desc: 'It was the middle of one of the blocks. There\'s something in it that goes round.', meta: art('ingredients', String.raw`
   .--.
  / * '\
 |  .  |
  \ ' /
   '--'`) });
  Object.assign(G.ABILITIES, { hover: 'the vault takes you up and you stay up, a second at most, and steer; press it again to come down hard (js/content/realm/ice-set.js; the queen\'s shoes)', cuts: 'each blow leaves its cut in the air (js/content/realm/ice-set.js; the glass sword)', seeunder: 'what is under ice, floors, drifts and duckweed shows (`under: true` on an entity; js/content/realm/ice-set.js; the ice pane)' });
  RL.gear({ id: 'iceshoes', name: 'the queen\'s shoes', ability: 'hover', color: '#8aa8ff', third: 'the blow reaches half as far again',
    does: 'press the vault and you go up and stay up, for a second at most, and steer; press it again and you come down hard on whatever is under you. They need five seconds between',
    desc: 'Dark blue, with a heel, and they fit. There\'s frost on the inside, and it isn\'t cold.', meta: art('gear', String.raw`
        ___
       /  |
   ___/   |
  (___  __|
      '.| |
        |_|`) });
  RL.gear({ id: 'icesword', name: 'the glass sword', ability: 'cuts', color: '#d8f4ff', third: 'a cut hangs for three seconds',
    does: 'each blow leaves its cut hanging in the air for two seconds, and the next creature to walk into it takes a third of the blow again',
    desc: 'Brannoch ground it out of clear ice with wet sand. He says you\'re not to put it down anywhere, because you won\'t find it.', meta: art('gear', String.raw`
        /|
       / |
      / /
     / /
  \_/ /
   /\/
  /  '`) });
  RL.gear({ id: 'icepane', name: 'a lantern with an ice pane', ability: 'seeunder', color: '#c0ecff',
    does: 'what\'s under thin things shows through them: ice, floors, drifts, duckweed',
    desc: 'Junior has let a slice of clear ice into the front of a lantern. The light that comes through it goes on a bit further than it should.', meta: art('gear', String.raw`
     .-.
    _|_|_
   /_____\
   ||///||
   ||///||
   |_____|`) });
  G.registerItem({ id: 'icehands', name: 'cold hands', plural: 'pairs of cold hands', color: '#a8d0ff', use: () => { if (!G.take('icehands', 1)) return; G.state.flags.iceBlows = (G.state.flags.iceBlows || 0) + T.HANDS.blows; console.log('[ice] cold hands,', G.state.flags.iceBlows, 'blows'); G.ui.toast('You pull them on over your own. The next ' + G.state.flags.iceBlows + ' blows will send things sliding.'); },
    desc: 'A pair of very thin gloves made of frost. (use it: for your next fifteen blows, what you hit slides off the way you struck it until it meets something. The great ones don\'t budge)', meta: art('ingredients', String.raw`
    _ _ _     _ _ _
   | | | |   | | | |
   |     |/ \|     |
    \    /   \    /
     |  |     |  |`) });
  G.registerItem({ id: 'icecrown', name: 'a crown of ice', color: '#ffffff', desc: 'A tall white crown, all points. It has never melted, and it has never been warm in here either.', meta: art('keepsakes', String.raw`
   |  .  |  .  |
   | /|\ | /|\ |
   |/ | \|/ | \|
   |=o==o=o==o=|
   '-----------'`) });
  const hang = (id, name, color, desc, rows) => G.registerItem({ id, name, color, desc, meta: art('keepsakes', rows) });
  hang('iceglove', 'a travelling glove', '#c8d0ff', 'One grey glove, for the left hand, buttoned at the wrist. She\'d packed.', String.raw`
     _ _ _
    | | | |_
    |     | |
    |      /
    |==o==|
    |_____|`);
  hang('iceglove2', 'the other travelling glove', '#c8d0ff', 'For the right hand. There\'s a ticket to the castle folded up inside it, not used.', String.raw`
      _ _ _
    _| | | |
   | |     |
    \      |
     |==o==|
     |_____|`);
  hang('icemedal', 'a skating medal, second place', '#c8ccd8', 'It says who came second, and the year. She hasn\'t scratched out the first name, only polished round it.', String.raw`
     \     /
      \___/
      .---.
     /  2  \
     \     /
      '---'`);
  RL.rematch({ boss: 'queen', key: 'ice', zone: 'tw_ice1', name: 'the snow queen', leaves: 'She leaves', drops: { armour: 'iceclear', weapon: 'icepearl', rare: 'icehands', oneoffs: ['iceglove', 'iceglove2', 'icemedal'] },
    rounds: {   // on top of steps 1 and 2 (ice-boss.js reads q.more)
      1: { name: 'the blocks come out in greater numbers', setup: (e, z) => { z.queen.more.blocks = 1; } },
      2: { name: 'she looks round sooner', setup: (e, z) => { z.queen.more.quick = 0.7; } },
      3: { name: 'she goes up again at once', setup: (e, z) => { z.queen.more.twice = 0.5; } },
    } });

  // ================================================================ who makes it, and who wants what
  const seen = () => !!(G.state.everHad || {}).iceclear, smith = () => G.wants.met('brannoch1') > 0, log = () => G.zoneData('tw_log');
  const one = (id, when, line) => ({ id, once: true, verb: 'have made', if: when, cost: () => RL.costOf(id), line });
  G.addStock('brannoch', [one('icesword', () => seen() && smith(), 'I couldn\'t see what I was doing. ...I mean that.')]); G.addStock('brannoch', RL.gradeStock('icesword')); G.addStock('tansy', RL.gradeStock('iceshoes'));
  const shelf = () => log().iceShelf, bottles = () => TWL.bottles().filter((id) => G.qty(id) > 0), ready = () => { const s = shelf(); return !!(s && s.id && now() - s.at >= T.EVENING); };
  G.addStock('junior', [one('icepane', seen, 'Do not breathe on it. I have breathed on it once already, by accident, and I have written that down.'),
    { service: true, key: 'iceshelf', once: true, verb: 'have put up', if: () => G.wants.met('iceJunior') > 0, name: 'a cold shelf, along the back', desc: 'A shelf of clear ice under the others. Leave a bottle on it, and by the next evening there\'s another beside it, the same.', cost: () => RL.costFor('ice', 'thing', { iceclear: 5 }), onBuy: () => { log().iceShelf = {}; }, line: 'It is level. I have checked it from both ends.' },
    { service: true, key: 'icetake', verb: 'take', if: ready, name: () => G.item(shelf().id).name + ', off the cold shelf', desc: 'There are two on the shelf now, and you only left one.', cost: {}, onBuy: () => { G.give(shelf().id, 1); shelf().at = now(); }, line: 'I did not put it there. I have no entry for it at all.' },
    { service: true, key: 'iceleave', verb: 'choose', if: () => !!shelf() && bottles().some((id) => id !== shelf().id), name: () => (shelf().id ? 'a different bottle for the cold shelf' : 'leave a bottle on the cold shelf'), desc: () => (shelf().id ? 'It has ' + G.item(shelf().id).name + ' on it. You get that one back.' : 'One bottle stands there and stays there. Each evening there\'s another beside it.'), cost: {}, line: 'I shall write it in under "Guests".',
      onBuy: () => { const s = shelf(), all = bottles().filter((id) => id !== s.id); G.ui.dialog([{ who: 'Junior', text: 'Which one is it to be?', art: (G.data.wants.junior1 || {}).art }], all.map((id) => ({ label: G.item(id).name, cls: 'ffbtn', fn: () => { if (!G.take(id, 1)) return; if (s.id) G.give(s.id, 1); s.id = id; s.at = now(); console.log('[ice] on the shelf:', id); } })).concat({ label: 'none of them', esc: true, fn: () => {} })); } }]);
  G.registerFlow({ id: 'the cold shelf', in: ['iceclear'], out: ['twsmall', 'twkin', 'twhotfoot'], once: true });

  const who = (w) => { const d = G.data.wants[w] || {}; return { name: d.name || '', art: d.art }; };
  G.registerWant(Object.assign({ id: 'iceJunior', who: 'junior', order: 40, if: () => seen() && G.wants.met('junior1') > 0, need: { items: { iceclear: 3 } }, label: 'give him three pieces of clear ice', asking: 'ask about the labels', short: 'some ice that doesn\'t drip', give: [{ id: 'twsmall', q: 2 }],
    ask: ['It is the labels. I keep one bottle on ice for Mr Box, and the ice drips, and the ink runs.', 'As of this morning it is a bottle of "Bitt". I should like some ice that does not drip.'], thanks: ['It does not drip. I have watched it for some time.', 'I could do a whole shelf of this, if you wanted a bottle kept. Ask me at the counter.'] }, who('junior1')));
  G.registerWant(Object.assign({ id: 'iceOswin', who: 'oswin', order: 41, free: true, need: {}, if: () => !!G.zoneData('tw_ice1').card, label: 'tell him what the whole card says', short: 'the bottom line of a dinner card', give: [{ id: 'twbroth', q: 2 }],
    ask: 'I have eight of these with the bottom gone.', thanks: ['Before the soup. It says that? Before the soup.', { who: '', text: 'He writes it in the ledger, looks at it, and turns back a good many pages to a line that says "soup, twelve, cold".' }, 'Well, that\'s what was the matter with the soup.'] }, who('oswin1'), { name: 'Oswin' }));
  G.registerWant({ id: 'iceWinnie', who: 'winnie', order: 42, free: true, need: {}, name: 'Winnie', if: () => !!G.data.zones.tw_snow && RL.dead('queen') && RL.been('snow'), label: 'tell her about the queen', short: 'to know whether the queen still cheats', give: [{ id: 'honeycake', q: 3 }],
    ask: 'We skated together, you know, as girls. She used to move the finishing line. Does she still?', thanks: ['A gap that wasn\'t there. Oh, that\'s her. That\'s just what she did with the finishing line.', 'I\'ve still got the medal somewhere. First place. She never sent hers back.'] });

  // ================================================================ the queen's shoes
  // Up: RL.carry has your cell, so nothing on the ground reaches you, and its one point is moved by the keys you hold.
  // Its shadow goes where you could have walked. The vault again: RL.endCarry, and the blow is where you come down.
  const DIR = { w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0], arrowup: [0, -1], arrowleft: [-1, 0], arrowdown: [0, 1], arrowright: [1, 0] }, up = (z) => { const c = RL.carried(z); return c && c.o.shoes ? c : null; }; S.up = up;
  function rise(z) {
    const p = z.player, A = T.SHOES; if (!RL.carry(z, { shoes: true, path: [[p.x, p.y]], secs: A.up, thud: false, height: (k) => A.high * Math.min(1, k * 6) * (k > 0.88 ? (1 - k) / 0.12 : 1), onEnd: (zz, short) => (short ? slam(zz) : fx.bits(zz, zz.player.x, zz.player.y, { n: 8, glyphs: '·\'', colors: ['#d8e4ff'], speed: 12, life: 0.3 })) })) return false;
    S.shoes = A.again; S.at = { x: p.x, y: p.y }; if (has('cold_f2')) patch(z, p.x, p.y); fx.wave(z, p.x, p.y, { r: 9, from: 1, t: 0.3, glyphs: '*·', color: '#c8d8ff' }); W.logOnce('iceshoes:up', 'You go up, and you stay up.', 'c-acc'); console.log('[ice] shoes up at', p.x + ',' + p.y); return true;
  }
  function steer(z, dt, c) {
    if (c.short) return; const a = c.pts[0], sp = T.SHOES.speed * dt; let dx = 0, dy = 0; for (const k of W.held.keys()) { const v = DIR[k]; if (v) { dx += v[0]; dy += v[1]; } } if (dx || dy) { const l = Math.hypot(dx, dy * AS) || 1; dx = dx / l * sp; dy = dy / l * sp; }
    const ok = (x, y) => { const X = Math.round(x), Y = Math.round(y); return z.inside(X, Y) && !z.tileSolid(X, Y) && !z.tileAt(X, Y).pit && !z.tileAt(X, Y).rift && !(I.shadowStops && I.shadowStops(z, a, { x, y })); };
    if (dx && ok(a.x + dx, a.y)) a.x += dx; if (dy && ok(a.x, a.y + dy)) a.y += dy; const e = RL.freeNear(z, a.x, a.y, 14) || c.to; c.to = e; G.state.pos = { x: e.x, y: e.y };
  }
  function slam(z) {
    const p = z.player, A = T.SHOES, R = A.wide * (grade('iceshoes') >= 3 ? 1.5 : 1), dmg = Math.round(G.stats().atk * A.blow * (has('leg_f1') ? 1.33 : 1)); let n = 0;
    fx.wave(z, p.x, p.y, { r: R + 2, from: 2, t: 0.32, glyphs: '▓▒░', color: '#c8d8ff', thick: 2 }); fx.bits(z, p.x, p.y, { n: 34, glyphs: '◆▪.\'', colors: ['#ffffff', '#b8c8ff', '#7890e0'], speed: 42, life: 0.55, up: 6 }); fx.shake(z, 7, 0.28); z.float(p.x, p.y - 2, 'TOK', '#e8f0ff', 0.6);
    for (const e of z.entities.slice()) {
      if (!foe(e)) continue; const c = W.spriteCells(e).reduce((m, q) => Math.min(m, I.far(q.x - p.x, q.y - p.y)), I.far(e.x - p.x, e.y - p.y)); if (c > R) continue; n++;
      W.damageEnemy(e, Math.max(1, dmg - (e.def || 0)), { src: 'melee', pierce: true, at: { x: e.x, y: e.y } }); if (e.dead || !ordinary(e)) continue; e.stun = Math.max(e.stun || 0, 0.7); send(z, e, Math.sign(e.x - p.x) || 1, Math.abs(e.y - p.y) * AS > Math.abs(e.x - p.x) ? Math.sign(e.y - p.y) : 0, 8, true);
    }
    console.log('[ice] shoes down,', n, 'under them'); if (I.stamp) I.stamp(z);
  }
  const useVerb = W.useVerb; W.useVerb = function (key) {
    const z = W.zone, v = z && W.verbSlots()[key]; if (!v || v.id !== 'vault' || !worn('iceshoes')) return useVerb.apply(W, arguments);
    if (up(z)) { RL.endCarry(z); return true; }
    if (I.back(z)) return true;   // a hole over your head comes first (ice.js)
    if (S.shoes > 0 || z.dying || RL.carried(z) || W.status.has('down') || W.status.has('held') || (z.def.noVault && z.def.noVault(z, z.player))) return useVerb.apply(W, arguments);
    return rise(z);
  };

  // ================================================================ things that slide
  // e goes off the way it was struck, over anything flat, until it meets something. A wall hurts it, and so does somebody else
  function send(z, e, dx, dy, left, soft) { if (!ordinary(e) || !(e.speed > 0 || e.enemy === 'icecracked')) return; if (dy) dx = 0; S.slides = S.slides.filter((s) => s.e !== e); S.slides.push({ z, e, dx, dy, left, soft, go: 0 }); }
  function slides(z, dt) {
    S.slides = S.slides.filter((s) => {
      const e = s.e; if (s.z !== z || e.dead) return false; e.stun = Math.max(e.stun || 0, 0.12);
      for (s.go += dt * T.HANDS.speed; s.go >= 1; s.go -= s.dy ? AS : 1) {
        if (s.left-- <= 0) return false;
        if (W.ai.canStep(e, z, s.dx, s.dy)) { fx.bits(z, e.x, e.y, { n: 1, glyphs: '─·', colors: ['#d8ecff'], speed: 3, life: 0.35 }); e.x += s.dx; e.y += s.dy; e.fx = e.fy = null; continue; }
        if (s.soft) return false; const other = z.entities.find((o) => o !== e && foe(o) && W.spriteCells(o).some((c) => W.spriteCells(e).some((q) => q.x + s.dx === c.x && q.y + s.dy === c.y))), hit = Math.max(1, Math.round(G.stats().atk * 0.5));
        z.float(e.x, e.y - 2, 'tok', '#e8f4ff', 0.6); fx.shake(z, 3, 0.12); fx.bits(z, e.x, e.y, { n: 12, glyphs: '*·', colors: ['#ffffff', '#a8d0ff'], speed: 24, life: 0.4 }); W.damageEnemy(e, hit, { src: 'spell' }); if (other) { W.damageEnemy(other, hit, { src: 'spell' }); if (ordinary(other)) other.stun = Math.max(other.stun || 0, 0.5); } if (!e.dead) e.stun = 0.6; return false;
      }
      return true;
    });
  }
  // ---------------------------------------------------------------- slowed: the bough's *frostbite*
  function slow(z, e, secs) { if (!ordinary(e)) return; if (!(e.slowT > 0)) { z.float(e.x, e.y - 2, 'slowed', '#b8d8ff', 0.7); fx.bits(z, e.x, e.y, { n: 10, glyphs: '*·', colors: ['#d8ecff'], speed: 10, life: 0.5 }); } e.slowT = Math.max(e.slowT || 0, secs * (has('cold_y') ? 2 : 1)); }
  I.slow = slow;
  function slowed(z, dt) { for (const e of z.entities) if (e.slowT > 0) { if (e.dead) { e.slowT = 0; continue; } e.slowT -= dt; e.slowN = !e.slowN; if (e.slowN && !(e.stun > 0)) { e.stun = 1e-6; e.moveCd = (e.moveCd || 0) + dt; e.atkCd = (e.atkCd || 0) + dt; } } }   // every other moment of it is missed out
  function patch(z, x, y) { S.patches.push({ z, x, y, until: z.t + T.COLD.thin }); }
  function patches(z) {
    S.patches = S.patches.filter((q) => q.z === z && q.until > z.t); if (S.patches.length) for (const e of z.entities) {
      if (!ordinary(e)) continue; const was = S.last.get(e); S.last.set(e, { x: e.x, y: e.y }); if (!was || (was.x === e.x && was.y === e.y) || e.iceT > z.t || S.slides.some((s) => s.e === e) || !S.patches.some((q) => I.far(e.x - q.x, e.y - q.y) <= T.COLD.wide)) continue;
      e.iceT = z.t + 1.2; send(z, e, Math.sign(e.x - was.x), Math.sign(e.y - was.y), 12); } else if (S.last.size) S.last.clear();
  }
  RL.bough('cold', { name: 'the cold bough', color: '#a8d8ff', desc: 'Spliced on with white fur and clear ice. The buds on it are frozen, and they open all the same.', buds: ['thick bark', 'winter sap', 'a sharp edge', 'hoar'],
    f1: ['frostbite', 'Your first blow on an ordinary creature that isn\'t hurt yet slows it for three seconds.'], f2: ['thin ice', 'When you vault, the ground you left is ice for five seconds, and creatures that come after you over it go sliding.'],
    x: ['still', 'A slowed creature that you hit again stops altogether for a second and a half, once each.'], y: ['stiff', 'What you slow stays slow for twice as long.'] });

  // ================================================================ what your blows leave
  G.on('meleeHit', (info) => { const e = info.e; if (has('cold_f1') && ordinary(e) && e.hp >= e.maxHp) info.iceFirst = e.iceFirst = true; });
  G.on('meleeDealt', ({ e, z, at }) => {
    const [a, b] = W.facing(), q = at || e;
    if (e.iceFirst) { e.iceFirst = false; if (!e.dead) slow(z, e, T.COLD.secs); } else if (e.slowT > 0 && has('cold_x') && !e.iceStill && !e.dead) { e.iceStill = true; e.stun = Math.max(e.stun || 0, T.COLD.still); z.float(e.x, e.y - 2, 'stopped', '#ffffff', 0.8); }
    if (G.state.flags.iceBlows > 0 && ordinary(e)) { G.state.flags.iceBlows--; send(z, e, a, b, 60); if (!G.state.flags.iceBlows) W.log('The frost on your hands has worn through.', 'muted'); }
    if (worn('icesword')) { const c = { z, x: q.x, y: q.y, a, b, until: z.t + (grade('icesword') >= 3 ? T.CUT.third : T.CUT.secs), in: new Set() }; c.cells = [-1, 0, 1].map((i) => ({ x: q.x + (b ? i : 0), y: q.y + (b ? 0 : i) })); for (const o of z.entities) if (foe(o) && c.cells.some((k) => W.occupies(o, k.x, k.y))) c.in.add(o); S.cuts.push(c); if (S.cuts.length > 12) S.cuts.shift(); }
  });
  function cuts(z) {
    S.cuts = S.cuts.filter((c) => {
      if (c.z !== z || c.until < z.t) return false;
      for (const e of z.entities) { if (!foe(e)) continue; const on = c.cells.some((k) => W.occupies(e, k.x, k.y)); if (!on) { c.in.delete(e); continue; } if (c.in.has(e)) continue; fx.bits(z, c.x, c.y, { n: 14, glyphs: '╱◆.', colors: ['#ffffff', '#b8f0ff'], speed: 30, life: 0.4 }); z.float(c.x, c.y - 1, 'tsk', '#d8f8ff', 0.5); W.damageEnemy(e, Math.max(1, Math.round(G.stats().atk * T.CUT.share)), { src: 'thorns', at: { x: c.x, y: c.y } }); return false; }
      return true;
    });
  }

  // ================================================================ from frame to frame
  G.on('verb', (id, z) => { if (id === 'vault' && has('cold_f2') && S.at) patch(z, S.at.x, S.at.y); });
  G.on('worldframe', (z, dt) => {
    if (S.z !== z) { S.z = z; Object.assign(S, { cuts: [], slides: [], patches: [], shoes: 0 }); S.last.clear(); }
    const was = S.shoes; S.shoes = Math.max(0, S.shoes - dt); if (was > 0 && !S.shoes && worn('iceshoes')) z.float(z.player.x, z.player.y - 2, '*', '#c8d8ff', 0.4); const c = up(z); if (c) steer(z, dt, c);
    slides(z, dt); slowed(z, dt); patches(z); cuts(z); S.at = { x: z.player.x, y: z.player.y };
  });
  TWL.gearDraw.push((pen, t, z, p) => {
    const c = up(z), g = z.player; if (c) { const m = RL.drawnAt(z); for (let i = 0; i < 5; i++) { const k = (t * 3 + i / 5) % 1; pen.put(m.x + Math.round(Math.sin(i * 5 + t * 4) * 1.4), m.y + 1 + k * (g.y - m.y), '*·\''[i % 3], fade([210, 226, 255], 1 - k)); } for (let x = -8; x <= 8; x++) for (let y = -4; y <= 4; y++) { const d = I.far(x, y); if (d > T.SHOES.wide - 1 && d <= T.SHOES.wide) pen.put(g.x + x, g.y + y, '·', [170, 196, 255]); } }
    else if (worn('iceshoes')) pen.glow(p.x, p.y, [130, 160, 255], S.shoes > 0 ? 0.05 : 0.22);
    for (const q of S.cuts) { const k = Math.min(1, (q.until - z.t) / 0.6), col = fade([216, 248, 255], 0.35 + 0.65 * k); q.cells.forEach((v, i) => { pen.put(v.x, v.y, q.b ? '─' : '╲│╱'[i], col); pen.glow(v.x, v.y, [130, 210, 255], 0.3 * k); }); }
    for (const q of S.patches) { const k = Math.min(1, (q.until - z.t) / 1); for (let y = -3; y <= 3; y++) for (let x = -T.COLD.wide; x <= T.COLD.wide; x++) if (I.far(x, y) <= T.COLD.wide && !z.tileSolid(q.x + x, q.y + y)) { pen.glow(q.x + x, q.y + y, [120, 180, 240], 0.3 * k); if (hash(q.x + x, q.y + y, 3) < 0.16) pen.put(q.x + x, q.y + y, '╱', fade([216, 240, 255], k)); } }
    for (const e of z.entities) if (e.slowT > 0 && !e.dead) { const n = Math.floor(t * 4); for (let i = 0; i < 3; i++) pen.put(e.x - 2 + Math.floor(hash(n, i, e.x) * 5), e.y - Math.floor(hash(n, i, 9) * 2), '*', [190, 222, 255]); pen.glow(e.x, e.y, [120, 170, 255], 0.35); }
    if (G.state.flags.iceBlows > 0) { const [a, b] = W.facing(); pen.put(p.x + (a || 1), p.y + b, '*', [200, 230, 255]); pen.glow(p.x + (a || 1), p.y + b, [140, 190, 255], 0.3); }
    if (worn('icepane')) { const R = (G.stats().light || 6) * 2.6; for (const e of z.entities) { if (!e.under || e.dead || I.far(e.x - p.x, e.y - p.y) > R) continue; const c2 = fade(e._rgb || [200, 230, 255], 0.55 + 0.25 * Math.sin(t * 3 + e.x)); if (e.sprite) for (const q of W.spriteCells(e)) pen.put(q.x, q.y, q.ch, c2); else pen.put(e.x, e.y, e.glyph, c2); pen.glow(e.x, e.y, [150, 210, 255], 0.2); } }
  });
  I.pane = () => worn('icepane');

  // ================================================================ the fish whistle
  // The penguin that went down the hole after it comes to live by Marjoram, and makes a pond to do it in
  G.registerItem({ id: 'icewhistle', name: 'a fish whistle', carried: true, color: '#ff9ac8', desc: 'A tin whistle in the shape of a herring. Marjoram says to blow it once and then get out of the way.', does: 'have something small now and then from the penguin that\'s moved in beside Marjoram', meta: art('carried', String.raw`
       __
  |\__/ o\
  | __ ===>
  |/  \__/`) });
  RL.plate('pink', { zone: 'tw_ice5', x: I.chute.left.x, y: I.chute.left.y + 6, gift: 'icewhistle', text: 'There\'s a pink plate stuck in the snow, on its edge, with a flipper mark on it.' });
  const POND = ['   .-~~~~~~~~-.   ', ' .~  ~ .o>  ~  ~. ', '(  ~  (_)  ~   ~ )', ' \'~.  ~    ~  .~\' ', '    \'-~~~~~~-\'    '];
  G.registerEntityKind('icepond', { layer: 2, verb: () => 'talk', defaults: { solid: true, footprint: true, spriteWhole: true, glyph: 'o', color: '#8ab8e0', sprite: POND, spriteAnchor: { x: 7, y: 2 }, name: 'a penguin in a pond', desc: 'There wasn\'t a pond here before. The penguin is in the middle of it and doesn\'t want to talk about that.', spriteColor: (c) => ('.o>(_)'.includes(c) ? '#ffffff' : null) },
    onBump(e, z) { const d = G.zoneData('tw_grove'); if (d.icePen != null && now() - d.icePen < T.EVENING) return W.logOnce('icepond', 'It holds out both flippers to show you that they\'re empty.', 'muted'); d.icePen = now(); G.give('iceclear', 1); z.float(e.x, e.y - 3, 'ark', '#ffffff', 0.7); W.log('It goes under, and it comes up with a piece of clear ice in its beak, and gives it to you.', 'c-good'); } });
  G.on('zone', (id, z) => { if (id === 'tw_grove' && G.has('icewhistle') && !z.find('ice_pond')) { const c = RL.freeNear(z, 50, 34); z.spawn({ kind: 'icepond', id: 'ice_pond', x: c.x, y: c.y }); } });

  // ================================================================ notes
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, get text() { return typeof text === 'function' ? text() : text; } });
  N('n_glacier', 'places', 'the glacier', () => 'Swept ice, on top of the cliff at the back of the forest. I can only stop on snow, and the penguins know where all of it is.' + ((G.state.everHad || {}).lordslipper2 ? ' There was a slipper in the wall of the blue cave.' : ' There\'s something in the wall of the blue cave at the bottom.'));
  N('n_icepalace', 'places', 'the ice palace', () => 'Five floors, one over the other, and I can see through all of them. The ice holds where the light is. Where there isn\'t any it lets me stand for about three seconds.' + (RL.dead('queen') ? ' The holes haven\'t frozen over since she went.' : ''));
  N('n_snowqueen', 'creatures', 'the snow queen', () => 'She lives at the top of the ice palace, and she\'s dressed to go out.' + (RL.dead('queen') ? '\n\nThere\'s a ring of blocks round her with one gap in it, and it runs from me. She comes down on whatever slab I\'m standing on, so I got to pick which one broke.\n\nHer crown would go back on her chair, if I wanted to see her again.' : ''));
  G.on('zone', (id) => { if (id === 'tw_ice') G.discover('n_glacier'); if (id === 'tw_ice1') G.discover('n_icepalace'); }); I.metQueen = () => G.discover('n_snowqueen');
})();
