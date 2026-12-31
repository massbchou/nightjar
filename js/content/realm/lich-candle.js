// The great candle, which unlocks calling the lich back, what a call costs, and what his rematches leave (docs/wiki/78-lich-extension.md sections 3 and 4).
// The rules of paying are the realm's (rails.js: `unlock` and `takes` on a rematch's row, RL.unlock, RL.call); the lich's row is in lich-boss.js. Here is the candle
// itself. How tall it stands is read from the wins, so nothing is saved for it: not poured: a dish with what is left of his own; poured and not fought yet: tall;
// after any rematch: burnt down. It only stands in the room when he doesn't: in the fight there is a stub drawn on the floor and nothing to walk into.
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, F = L.flame, B = L.fight, FX = L.fx, fx = W.fx, AS = 1.86;
  const say = (...a) => console.log('[lich]', ...a), art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), I = (d) => G.registerItem(d);
  // the middle of its foot, west of the wheel where you see it as you come up; rows of wax when it is whole
  const C = { x: 48, y: 45 }, TALL = 14, STUB = 2;
  const state = () => (!RL.dead('lich') ? null : !RL.unlocked('lich') ? 'none' : RL.freeCall('lich') ? 'tall' : 'burnt');

  // ---------------------------------------------------------------- the picture: h rows of wax (0: only the dish), lit: 0 to 1
  const WAX = [236, 226, 200], DARK = [120, 106, 112], VIO = [190, 130, 255];
  const DISH = ['     ▄▄▄▄▄▄▄▄▄     ', '  ▄▀▀▒▒▒▒▒▒▒▒▒▀▀▄  ', ' █▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒█ ', '  ▀▄▄▒▒▒▒▒▒▒▒▒▄▄▀  ', '     ▀▀▀▀▀▀▀▀▀     '];   // ▒: the inside of it
  function dish(pen, h) {
    const IN = [22, 18, 28]; DISH.forEach((r, j) => Array.from(r).forEach((g, i) => { if (g === ' ') return; const inside = g === '▒', edge = j === 0 || j === 4 || i < 2 || i > 16; pen.put(C.x - 9 + i, C.y - 2 + j, inside ? ' ' : g, fx.mix([84, 78, 104], [168, 158, 190], j / 4), edge ? null : IN); }));
    // the wax that has run down into it: more of it the lower the candle is
    const r = h ? 5.6 + 2 * (1 - h / TALL) : 3.6; for (let j = -1; j <= 1; j++) for (let i = -7; i <= 7; i++) { if (Array.from(DISH[j + 2])[i + 9] !== '▒') continue; const d = Math.hypot(i / r, j / 1.7) + (fx.hash(i, j, 7) - 0.5) * 0.3; if (d < 1) pen.put(C.x + i, C.y + j, h ? ' ' : fx.hash(i, j, 4) > 0.5 ? '▒' : '░', [84, 74, 88], h ? fx.mix(WAX, DARK, 0.2 + 0.3 * Math.abs(i / r) + (j > 0 ? 0.16 : 0)) : [44, 38, 50]); }
    if (!h) { pen.put(C.x, C.y, '▂', [196, 184, 178], [44, 38, 50]); pen.put(C.x, C.y - 1, ')', [206, 196, 200], [44, 38, 50]); }
  }
  // the columns' own heights at the top: worn down unevenly once it has burnt
  const rough = (i, h) => (h > 5 ? 0 : Math.round((fx.hash(i, 1, 5) - 0.35) * 2.4)), RUN = { '-4': 0.62, '-2': 0.3, 0: 0.48, 1: 0.16, 3: 0.72, 4: 0.36 };   // where wax has run down it, and how far of its height
  function candle(pen, h, lit, t) {
    dish(pen, h); if (h <= 0) return; const top = C.y - h;
    for (let i = -4; i <= 4; i++) {
      const up = Math.max(1, h + rough(i, h)), run = Math.round((RUN[i] || 0) * h), shade = 0.04 + 0.024 * (i + 3) * (i + 3) * (i > -3 ? 0.62 : 3);
      for (let j = 0; j < up; j++) {
        const from = up - 1 - j, y = C.y - j, tint = (k) => fx.mix(fx.mix(WAX, DARK, Math.max(0, Math.min(0.85, k))), VIO, lit * Math.max(0, 0.7 - from * 0.12)), c = tint(shade + (from === 0 ? 0 : 0.08) + (RUN[i - 1] && from < Math.round(RUN[i - 1] * h) ? 0.13 : 0)), d = tint(shade - 0.16);
        if (from === 0 && Math.abs(i) === 4) pen.put(C.x + i, y, '▄', c); else if (from < run) pen.put(C.x + i, y, ' ', d, d); else pen.put(C.x + i, y, from === run && run ? '▀' : ' ', d, from === 0 ? tint(0.3) : c);
      }
      if (h > 5 && (i === -4 || i === 4)) for (let j = 1; j < run - (i < 0 ? 0 : 1); j++) pen.put(C.x + i + Math.sign(i), C.y - up + 1 + j, i < 0 ? '▐' : '▌', fx.mix(WAX, DARK, i < 0 ? 0.05 : 0.62));   // the thickest runs stand out from its sides
    }
    const wy = top - Math.max(0, rough(0, h)); if (h > 5) { pen.put(C.x, wy, '│', [150, 134, 140]); pen.put(C.x, wy + 1, '│', [70, 56, 60]); } else pen.put(C.x, wy, ',', [150, 134, 140]); if (lit <= 0) return;
    FX.flameAt(pen, C.x, wy, t, lit > 0.6 && h > 5 ? 2 : 1); for (let j = -8; j <= 8; j++) for (let i = -15; i <= 15; i++) { const k = 1 - Math.hypot(i, j * AS) / 15; if (k > 0) pen.glow(C.x + i, wy - 1 + j, [160, 96, 255], 0.3 * k * lit); }
  }

  // ---------------------------------------------------------------- the thing itself
  const WHAT = {
    none: { name: 'an iron dish', verb: 'pour him a candle', desc: 'An iron dish as wide as a cartwheel. The lich\'s own candle stood in it, and all that\'s left is a black smear and a bit of wick.', h: 0 },
    tall: { name: 'the great candle', verb: 'light it', desc: 'The great candle that you poured for the lich. It\'s about three times as tall as you are, and it has never been lit.', h: TALL },
    burnt: { name: 'the great candle', verb: 'build it up again', desc: 'The great candle, burnt down to a stump. The last fight used up nearly all of the wax.', h: STUB },
  };
  // it changes height in `secs`: up when it's poured or built, down when it burns
  const grow = (z, to, secs, then) => { const g = z._great; g.from = g.h; g.to = to; g.t0 = z.t; g.secs = secs; g.then = then || null; };
  const moving = (z) => { const g = z._great; if (!g || g.t0 == null) return; const k = Math.min(1, (z.t - g.t0) / g.secs); g.h = Math.round(g.from + (g.to - g.from) * k); if (k >= 1) { g.t0 = null; const f = g.then; g.then = null; if (f) f(z); } };
  const set = (z) => { const w = WHAT[state()], e = z.find('lich_great'); Object.assign(e, { name: w.name, does: w.verb, desc: w.desc, arrowAt: { x: C.x, y: C.y - (w.h === TALL ? TALL + 3 : w.h ? 3 : 2) } }); };
  // it catches light, and he comes up out of it: the room is entered again with him in it
  function light(z) { const g = z._great; g.litAt = z.t; fx.shake(z, 2, 0.3); L.after(z, 1.1, () => { const p = z.player; L.candle.lit = true; W.goto('tw_lich5', p.x, p.y); W.log('Every candle in the room lights up violet, and the lich is back.', 'c-magic'); }); }
  function touch(z) {
    const g = z._great; if (g.t0 != null || g.litAt != null) return; const now = state();
    if (now === 'none') return RL.unlock('lich', { label: 'pour him a candle', no: 'leave it', text: 'The lich\'s own candle stood in this dish, and it has burnt down to nothing. He can\'t come back without one, but you could pour him a new one out of grave wax. Melting that much wax takes a lot of fireflies.',
      onPaid: (zz) => { W.log('You melt the wax and pour it in, bucket after bucket, until the candle is about three times as tall as you.', 'c-good'); zz.find('lich_great').does = null; grow(zz, TALL, 2.4, set); } });   // nothing to light till it's done growing
    if (now === 'tall') return RL.call('lich', { label: 'light it', no: 'leave it', text: 'The wick of the great candle is far out of your reach, but the wax has run down the side in lumps, and you could climb up those with your lantern.', onCall: (zz) => light(zz) });
    return RL.call('lich', { label: 'build it up and light it', no: 'leave it', text: 'What\'s left of the great candle only comes up to your knees. You\'ll need more wax to build it up again, and a new wick, which has to be plaited out of linen.', onCall: (zz) => { W.log('You build the candle up again, round a new linen wick.', 'c-good'); grow(zz, TALL, 1.7, light); } });
  }
  // put it in his room, whenever he isn't standing there (lich-boss.js, after()). What you walk into is as round as the dish
  L.greatCandle = (z) => {
    if (z.id !== 'tw_lich5' || z.find('lich_great') || RL.standing('lich')) return; z._great = { h: WHAT[state()].h, t0: null, litAt: null };
    const e = L.bit(z, 'lich_great', C.x - 9, C.y - 2, 19, 5, { sprite: DISH.map((r) => r.replace(/[^ ]/g, '\u00a0')), onBump: () => touch(z) }); set(z);
    fx.add(z, { life: 1e9, still: () => z._great.t0 == null && z._great.litAt == null, layer: 'air', until: () => !z.entities.includes(e), draw(pen) { moving(z); const g = z._great; candle(pen, g.h, g.litAt == null ? 0 : Math.min(1, 0.3 + (z.t - g.litAt)), z.t); } });
    const p = z.player; if (W.occupies(e, p.x, p.y)) { const c = RL.freeNear(z, C.x, C.y + 4, 8); if (c) W.teleport(c.x, c.y); }   // the fight can end with you standing where it goes
  };
  // in the fight: it burns from the top to the bottom while he comes, and the stub is only a picture on the floor
  G.on('zone', () => {
    const z = W.zone, lit = L.candle.lit; L.candle.lit = false; if (!z || z.id !== 'tw_lich5' || !RL.again('lich')) return; const t0 = z.t, SECS = 3.6;
    fx.add(z, { life: SECS, still: false, layer: 'ground', until: () => !lit, draw(pen, t) { candle(pen, Math.max(STUB, Math.round(TALL - (TALL - STUB) * Math.pow(t / SECS, 0.8))), 1, z.t); } });
    fx.add(z, { life: 1e9, still: true, layer: 'ground', until: () => !!z.find('lich_great'), draw(pen) { if (!lit || z.t - t0 >= SECS) candle(pen, STUB, 0, z.t); } });
  });

  // ---------------------------------------------------------------- what his rematches leave
  // The row in lich-boss.js asks for this beside the usual (a cracked shield, gilt, the violet spark, the one-offs). n: wins before this one, 1 for the first rematch.
  // The gold wick has the gold scale's chances and its two grades (REALM_TUNING.NAGA.gold, goldGrades), so the two stay alike.
  const NT = window.REALM_TUNING.NAGA;
  const leaves = (n) => (Math.random() < NT.gold(n) ? [{ id: 'lichwick', q: 1 }] : []);
  I({ id: 'lichwick', name: 'a gold wick', plural: 'gold wicks', color: '#ffd23a', desc: 'A wick plaited out of gold wire. Brannoch or Tansy can work it into a piece of the lich\'s gear, and then that piece can go two grades past its limit.', meta: art('ingredients', `
      ,
     (|
      |)
     (|
    .-|-.
    '---'`) });
  const PC = RL.T.PIECES, by = (who) => Object.keys(PC).filter((id) => PC[id].by === 'lich' && PC[id].who === who);
  const LINE = { brannoch: '...I\'ve wound it round the handle. It gets warm if you leave it near a candle.', tansy: 'I\'ve sewn it into the lining, dear, and it\'s the first gold thread I\'ve had that didn\'t snap.' };
  for (const who of ['brannoch', 'tansy']) G.addStock(who, RL.overStock('lichwick', NT.goldGrades, by(who), LINE));

  // the dust sheet: under it, everything ordinary loses you until you do something. The engine's own creatures take you for something else (tune `kin`, as the naga's
  // shed skin); the ones with a mind of their own (their `ai` is a function) stand still, since each of those looks for you in its own way.
  // It's no use while a boss is about: a boss's copies and second bodies aren't marked `boss`, and would stand still with the rest. Anything you use takes it off: out of your hand (z.rlUseT, core.js), on a key of its own
  // (candle, beetle), out of the bag (whatever is used up), a verb, a bite to eat, or something you walk into
  let under = null; const ordinary = (e) => e.kind === 'enemy' && !e.dead && !e.boss, bossy = (z) => z.entities.some((e) => e.boss && !e.dead);
  const off = (why) => { if (!under) return; const z = under.z; under = null; say('the dust sheet comes off:', why); if (z === W.zone) fx.bits(z, z.player.x, z.player.y - 1, { n: 10, glyphs: '.,°', colors: ['#d8d4ec', '#8a84a0'], speed: 12, life: 0.6, up: 4 }); };
  I({ id: 'lichsheet', name: 'a dust sheet', carried: true, color: '#d8d4ec', desc: 'A dust sheet off one of the figures in the lich\'s walls, with a moth hole in it at just the right height to look out of. (in the realm, use it from your hand when there\'s no boss about: creatures lose you until you move, strike or use something else)', meta: art('carried', `
     .---.
    /     \\
   |       |
   |       |
   /_/\\_/\\_\\`) });
  RL.hand({ id: 'lichsheet', name: 'a dust sheet', color: '#d8d4ec', verb: 'get under the dust sheet', auto: true, can: (z) => G.has('lichsheet') && !under && !bossy(z), use(z) {
    const p = z.player; under = { z, x: p.x, y: p.y, t: z.t }; let n = 0; for (const e of z.entities) if (ordinary(e)) { if (e.engaged || e.awake) { n++; z.float(e.x, e.y - 1, '?', '#d8d4ec', 0.8); } e.angry = 0; e.engaged = e.noticed = e.awake = false; } say('under the dust sheet,', n, 'lose you'); return true; } });
  G.addTune('kin', (v) => (under && under.z === W.zone ? 1 : v));
  G.on('worldframe', (z) => { if (!under) return; const p = z.player; if (under.z !== z || z.dying) { under = null; return; } if (p.x !== under.x || p.y !== under.y) return off('you moved'); if (z.rlUseT > under.t) return off('you used something'); if (bossy(z)) return off('a boss'); for (const e of z.entities) if (ordinary(e)) { e.angry = 0; if (typeof e.ai === 'function') { e.awake = false; e.stun = Math.max(e.stun || 0, 0.12); } } });
  G.on('meleeDealt', () => off('you struck')); G.on('cast', () => off('a spell')); G.on('flash', () => off('a flash')); G.on('playerHurt', (i) => { if (i.hit && i.amount > 0) off('a blow'); }); G.on('load', () => { under = null; });
  for (const [ev, why] of [['ate', 'you ate'], ['verb', 'you used something'], ['flare', 'a flare'], ['ring', 'a bell']]) G.on(ev, () => off(why)); G.on('item', (id, q) => { if (q < 0) off('you used something'); });
  G.on('boot', () => { for (const k of ['c', 'b']) { const key = W.KEYS[k]; W.KEYS[k] = (...a) => { const n = key(...a); if (n) off('you used something'); return n; }; } const move = W.move; W.move = (...a) => { off('you moved'); return move(...a); }; const eat = W.healBest; W.healBest = (...a) => { const n = eat(...a); if (n) off('you ate'); return n; }; });
  G.twilight.gearDraw.push((pen, t, z, p) => {
    if (!under || under.z !== z) return; const k = Math.min(1, (z.t - under.t) * 5), ROWS = ['  ▄▄▄  ', ' █████ ', ' █████ ', '███████', '▀█▀█▀█▀'], n = Math.ceil(ROWS.length * k);
    ROWS.slice(0, n).forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === ' ') return; const f = Math.abs(i - 2.4) * 0.09 + (i % 2 && j > 1 ? 0.13 : 0); pen.put(p.x - 3 + i, p.y - 3 + j, c, fx.mix([226, 222, 240], [96, 90, 122], Math.min(0.8, f + 0.05 * j))); }));
  });

  // a dining chair for the attic (js/scenes/attic.js draws it once you have it)
  I({ id: 'lichchair', name: 'a dining chair', color: '#b08850', desc: 'A dining chair from the lich\'s tower, with a tall back. You\'ve put it in the attic, next to your jar.', meta: art('keepsakes', `
    .--.
    |##|
    |##|
    |##|___
    |______|
     |    |
     |    |`) });

  L.candle = { C, TALL, state, leaves, under: () => under, lit: false };
})();
