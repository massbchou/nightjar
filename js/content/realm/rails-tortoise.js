// MARJORAM, WHOLE: with all sixteen plates back she gets up, and you can ride her, very slowly, about the wood, and
// everything gets out of the way (docs/wiki/60-realm-spec.md "The plates"). Her talk is twilight-tortoise.js; it calls the
// two functions here. RL.marjoram = { whole(), riding(), came(), off() }: the castle asks whole() for its dinner, and came() to
// see whether you arrived on her (from the first frame of the visit; in onEnter it is still riding()). Flag twMarjoramWhole. Riding isn't saved: loaded, you are standing where you were.
(function () {
  const W = G.world, RL = G.realm, TWL = G.twilight, PL = TWL.plates, say = (t) => ({ who: 'Marjoram', text: t });
  const SLOW = 0.55, WAY = 30;   // your speed on her back, as a share; how many columns off a creature starts to move
  // where she will go; anywhere else, she puts you down at the way in
  const HERS = (id) => /^tw_(grove|back|logdoor|roostway)$/.test(id) || window.TWILIGHT_TUNING.WOODS.includes(id);
  const MIRROR = { '/': '\\', '\\': '/', '(': ')', ')': '(', '[': ']', ']': '[' }, flip = (rows) => rows.map((r) => Array.from(r).reverse().map((c) => MIRROR[c] || c).join(''));
  const ART = [PL.ART, flip(PL.ART)], ROW = PL.ART[0].length, SEAT = 14, UP = 2;   // you sit in the middle of the shell
  let on = false, came = null;   // came: the zone she last put you down at, while you are still in it
  TWL.marjoramWhole = () => {
    if (G.flag('twMarjoramWhole')) return []; G.setFlag('twMarjoramWhole'); console.log('[plates] all sixteen: Marjoram gets up');
    return [{ who: '', text: 'She counts them, which takes a while. Then all four of her feet come out, one after another, and the ground drops a little way as she stands up.' },
      say('That\'s all sixteen. I\'d forgotten how high up it is.'),
      say('I\'m going up to the castle, because I was asked to dinner. If I start now I should be there for the pudding. You can climb on until then, if you\'re going anywhere in the wood.')];
  };
  function ride(z) {
    if (on) return; on = true; const m = z.find('tw_marjoram'); if (m) z.remove(m); mount(z, m);
    W.log('You climb up and sit down in the middle of her shell. She sets off. [e] to climb down.', 'c-acc'); console.log('[plates] riding');
  }
  TWL.marjoramRide = ride;
  function mount(z, from) {
    if (from && z.id === 'tw_grove') { const x = from.x - 10 + SEAT, y = from.y - 3 + UP; if (z.inside(x, y) && !z.tileSolid(x, y)) W.teleport(x, y); }
    z.spawn({ kind: 'twride', id: 'tw_ride', x: z.player.x, y: z.player.y });
  }
  function off(why) {
    if (!on) return; on = false; const z = W.zone, e = z && z.find('tw_ride'); if (e) z.remove(e);
    if (why !== 'quiet') W.log(z && z.id === 'tw_grove' ? 'You climb down.' : 'You climb down. Marjoram starts turning round to go home.', 'muted');
    if (z && z.id === 'tw_grove' && !z.find('tw_marjoram')) { const d = z.def.entities.find((q) => q.id === 'tw_marjoram'); if (d) z.spawn(Object.assign({}, d)); if (z.blocked(z.player.x, z.player.y)) W.teleport(d.x + 4, d.y + 5); }
    console.log('[plates] off', why || '');
  }
  G.registerEntityKind('twride', { layer: 2, verb: () => null, defaults: { solid: false, glyph: 'T', color: '#a8a070', name: 'Marjoram', desc: 'Marjoram, all of her, going along underneath you.' },
    init(e) { e.sprite = ART[0]; e.spriteAnchor = { x: SEAT, y: UP }; e.spriteWhole = true; e.footprint = false; e.spriteBg = '#24261c'; e.left = false; e.spriteColor = (c, i, j) => PL.colour(c, e.left ? ROW - 1 - i : i, j); },
    onTick(e, dt, z) {
      const p = z.player; if (p.x < e.x) e.left = true; else if (p.x > e.x) e.left = false;
      e.sprite = ART[e.left ? 1 : 0]; e.spriteAnchor = { x: e.left ? ROW - 1 - SEAT : SEAT, y: UP }; e.x = p.x; e.y = p.y;
      // everything that isn't a great one walks out of her way, and forgets that it was going to bite you
      for (const q of z.entities) {
        if (q.kind !== 'enemy' || q.dead || q.boss || q.seg) continue; const dx = q.x - p.x, dy = (q.y - p.y) * W.CELL_ASPECT, d = Math.hypot(dx, dy); if (d > WAY) continue;
        q.engaged = false; q.noticed = false; q.stun = Math.max(q.stun || 0, 0.15); q.wayT = (q.wayT || 0) - dt; if (q.wayT > 0) continue; q.wayT = 0.07;
        const sx = Math.sign(Math.round(dx)) || 1, sy = Math.abs(dy) > 3 ? Math.sign(dy) : 0; for (const [a, b] of [[sx, sy], [sx, 0], [0, sy || 1], [0, -1]]) if (z.inside(q.x + a, q.y + b) && !z.blocked(q.x + a, q.y + b)) { q.x += a; q.y += b; break; }
      }
    } });
  G.on('stats', (st) => { if (on) st.speed *= SLOW; });
  G.on('zone', (id, z) => { came = null; if (!on) return; if (HERS(id) && z) return id === 'tw_grove' ? (z.find('tw_marjoram') && z.remove(z.find('tw_marjoram')), mount(z)) : mount(z); on = false; came = id; W.log('Marjoram stops there and lets you down. She says she\'ll be along.', 'muted'); });
  G.on('load', () => { on = false; came = null; }); G.on('boot', () => { on = false; });
  G.on('frame', () => { if (on && W.zone && W.zone.dying) off('quiet'); });
  const e0 = W.KEYS.e; W.KEYS.e = (...a) => { if (on) { off(); return 0.2; } return e0 ? e0(...a) : 0; };
  RL.marjoram = { whole: () => !!G.flag('twMarjoramWhole'), riding: () => on, came: () => !!came && !!W.zone && W.zone.id === came, off };
})();
