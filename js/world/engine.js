// World engine: tiles, zones, entities, light + fog of war, input, real-time bump combat,
// rendering, HUD. The `outside` tab (js/world/tab-outside.js) hosts the view.
// Agent-facing reference: docs/wiki/11-world-engine.md. Keep that page true to this file.
(function () {
  'use strict';

  const W = G.world = {
    BASE_LIGHT: 2,            // player light radius before lantern/gear (G.stats().light adds to it)
    SEE_MIN: 0.06,            // brightness at which a cell counts as visible (and gets remembered)
    SHADOW_LIT: 1.1,          // brightness a `shadow` enemy's cell needs before blows can hurt it
                            // (bare jar light is not enough at any distance; a lantern is, up close; lamps help)
    LIGHT_AVERSE_MAX: 0.3,    // `lightAverse` enemies avoid cells brighter than this (your own light excluded)
    LOS_RADIUS: 34,
    CELL_ASPECT: 1.86,        // a map row's height / a column's width on screen (measured: 15.67 / 8.43 px)
    LAMP_GROW: 1.8,           // ordinary lit lamps' radius multiplier (see W._lightLamp)           // how far the player can see a lit cell
    STEP_TIME: 0.118,         // seconds per sideways step at speed 1 (0.15 both ways, then 0.13 when the owner
                              // found horizontal 'a tad sluggish' and vertical 'too fast', then 10% faster on
                              // asking for diagonals and 'a small percentage' more speed)
    VERT_STEP: 1.6,           // an up/down step takes this much longer (a cell is ~1.9x taller than wide).
                              // Deliberately not a full 1.9 match: the owner said matching is 'prob bad'.
                              // A diagonal step takes hypot(1, VERT_STEP) = 1.89x (DIAG_STEP), so moving at an
                              // angle is neither faster nor slower on screen than moving straight.
    ATTACK_TIME: 0.38,        // seconds between player melee hits at speed 1
    BASE_CRIT: 0.05,          // crit chance before gear (G.stats().crit adds to it, 0..1)
    QUIET_SIGHT: 0.7,         // gear ability `quiet` (slippers): creatures notice you at this share of their sight
    QUICK_HANDS: 0.85,        // gear ability `quickhands` (smith's gloves): melee attack time multiplier
    REACH: 2,                 // gear ability `reach` (boathook): melee reaches this many scale-1 cells along your facing
    WOODSMAN: 1.5,            // gear ability `woodsman` (felling axe): melee x this on a creature with `helpless` set
    STONEBREAK: 2,            // gear ability `stonebreak` (mattock): melee x this on a creature with `stone: true`
    LUCKY: 2,                 // gear ability `lucky` (lucky float): creature item drop chances x this (capped at 1)
    // ---- items v2 (docs/wiki/33-items-v2.md; abilities listed in G.ABILITIES, js/core/player.js) ----
    ARMOUR_FLOOR: 0.4,        // def never takes more than 60% of a blow: W.afterDef(raw) >= ceil(raw x this)
    EYESPOTS_STUN: 1,         // `eyespots`: seconds a creature stops dead the first time it notices you
    NIGHTKIN_SIGHT: 0.5,      // `nightkin`: shadow creatures notice you at this share of their sight
    STILL_HIDE: 1,            // `scarecrow` (the straw hat): seconds standing still before unaware creatures stop noticing you
    STRAW_DAZE: 0.6, STRAW_EVERY: 3,          // `straw`: a creature that hits you up close is dazed, once per creature per STRAW_EVERY s
    STAGGER_DAZE: 1,          // `stagger`: a crit dazes an ordinary creature this long
    BLOCK_EVERY: 4,           // `block`: the first hit in any this-many seconds is halved (a piece's `blockEvery` overrides it)
    LEECH: 0.03,              // `leech`: share of each melee blow's damage you heal
    RING_EVERY: 8, RING_RANGE: 3, RING_DAZE: 0.8, RING_LONG: 1.5,   // `ring` (the hand bell) and `ringlong` (the tuning fork)
    WAND_EVERY: 3,            // `wand`: seconds between free homing sparks in a fight (damage 4 + 2 x light)
    WISP_NIP_EVERY: 1, WISP_SPEED: 8,         // `wisptrue` companion: a nip of 3 + 15% atk each second; cells/s
    LURE_AHEAD: 2, LURE_RADIUS: 2, LURE_DARK: 15,   // `lure`: cells ahead of you, its light radius, seconds dark once taken
    DAZZLE_BASE: 0.5, DAZZLE_PER_LIGHT: 0.1, DAZZLE_CAP: 2,   // flash dazzle = 0.5 + 0.1 x light s, at most 2 (W.dazzleTime)
    DAZZLE_IMMUNE: 3,         // a creature a flash dazzled can't be dazzled by a flash again for this long
    FLASH_CD: 0.9,            // seconds between flashes (`burnflash`: BURNFLASH_CD)
    PINHOLE_RADIUS: 4,        // `pinhole`: the flash's reach (half the cost)
    BEAM_WIDTH: 3, BEAM_LENGTH: 16,           // `beam`: the flash as a beam the way you face (scale-1 cells; length in screen distance)
    LONGGLOW_LIFE: 9, LONGGLOW_GLOW: 0.8,     // `longglow`: afterglow life and starting brightness
    BURNFLASH_CD: 3,          // `burnflash`: flash cooldown; ordinary creatures burn for half the shadow damage instead of a daze
    TRAIL_RADIUS: 1.5, TRAIL_LIFE: 3, TRAIL_LIGHT: 0.4,       // `crystalkeep`: the floor round where you walked keeps a faint glow
    WINDSENSE: 1,             // `windsense`: gust warnings start this much earlier (content reads it)
    BIG_ZONE: 40000,          // a zone with more cells than this is `big` (the largest before the labyrinth has 32,000)
    FROZENFALL: 'ǁ',          // map char of a frozen fall: solid unless `iceclimb`
    // ---- creature behaviour (docs/wiki/52-enemy-behaviour.md section 5, hooks H2-H10; "Behaviour hooks" in 11-world-engine.md) ----
    REFLECT: 1.5,             // H2: a `reflect` projectile this close (scale-1 cells, along your facing) is batted back by a blow toward it
    PARRY_BUFF: 'ward',       // H2: while this buff runs, the first `reflect` projectile that reaches you is turned back (the ward spell, js/content/forest.js)
    SLOWED_SPEED: 0.3,        // H5 `slowed`: speed - this
    DROWSY_SLOW_AT: 50, DROWSY_SPEED: 0.35, DROWSY_DRAIN: 10, DROWSY_NOD: 2.5, DROWSY_AFTER: 40,   // H5 `drowsy` meter (0-100)
    ITCH_DPS: 3, ITCH_TIME: 6, ITCH_MAX: 3, ITCH_LAMP: 2, ITCH_LAMP_LIGHT: 0.5,   // H5 `itch`: hp/s per stack, stack life, max stacks, lamp seconds, lamp env light
    DARK_MAX: 4,              // H5 `dark`: stacks sum to at most this much light lost
    GRAB_PRESSES: 4, CARRY_SPEED: 8, CARRY_SLIP: 3,   // H4: presses to break free (x G.pullScale()), carry cells/s (scale-1), cells before `slippery` slips a carry
    BLINK_FADE: 0.4, BLINK_GLOW: 0.4,                 // H8: a blinker fades this long, then its destination glows this long
    EAT_TIME: 0.8,            // eating in a fight (52 section 8, lead decision): this long, no blows, a hit spoils it; instant out of a fight
    zone: null,              // the current Zone instance (null before the first enterZone)
    tiles: {}, kinds: {},
    view: null,               // {map, hud, log} elements, attached by the outside tab
    visible: false,           // true while the outside tab is showing
  };

  // ---- zone scale (11-world-engine.md "Scale") ----
  // A zone def may set `scale: 2`: its map is drawn on a 2x finer grid. Every tuning constant on W
  // is in scale-1 units; the engine multiplies distances, radii and speeds by the current zone's
  // scale where it uses them, so the same walk takes the same time and a lantern lights the same
  // floor. Content uses W.S(n) for its own distances. Zones without `scale` are scale 1.
  // While a zone is being built (its entities spawning: kind init, spec `when`), that zone's scale.
  W.scale = () => (W._building ? W._building.scale : W.zone ? W.zone.scale : 1);
  W.S = (n) => n * W.scale();
  // viewport in cells per scale; VIEW_W / VIEW_H read the current zone's
  W.VIEW_SIZES = { 1: [61, 23], 2: [89, 31], 3: [133, 47] };   // 3: the twilight realm (owner, 2026-12-18), the same view distance as 2
  // W.viewFit [w, h]: at scale 3 only, the view the window has room for (tab-outside.js fitWidth sets it: letters sized
  // to the width, as many rows as fit above the log; owner, 2026-12-19: "nbd if it doesn't cover as much of the map")
  W.viewFit = null;
  const viewSize = () => (W.scale() === 3 && W.viewFit ? W.viewFit : W.VIEW_SIZES[W.scale()]);
  Object.defineProperty(W, 'VIEW_W', { enumerable: true, get: () => viewSize()[0] });
  Object.defineProperty(W, 'VIEW_H', { enumerable: true, get: () => viewSize()[1] });
  // Pure helper for building a finer map from an old one: every character k times across, every
  // row k times down. G.world.upscaleRows(['#.', '.#'], 2) -> ['##..', '##..', '..##', '..##'].
  W.upscaleRows = (rows, k) => {
    if (!Array.isArray(rows) || rows.some((r) => typeof r !== 'string')) throw new Error('[world] upscaleRows needs an array of strings');
    if (!Number.isInteger(k) || k < 1) throw new Error('[world] upscaleRows needs a whole number k >= 1, got ' + k);
    const out = [];
    for (const r of rows) { const wide = Array.from(r).map((c) => c.repeat(k)).join(''); for (let i = 0; i < k; i++) out.push(wide); }
    return out;
  };
  // Scale a light spec for a zone of scale S (radius x S) unless it or its owner opts out with
  // `scaled: false`. Marks the copy `_scaled` so it is never scaled twice. Returns a new object.
  function scaleLight(L, S, optOut) {
    const o = Object.assign({}, L);
    if (!o._scaled && S !== 1 && !optOut && o.scaled !== false) o.radius *= S;
    o._scaled = true;
    return o;
  }

  // ======================================================================
  // colors
  // ======================================================================
  function rgb(c) {
    if (Array.isArray(c)) return c;
    let h = String(c).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('[world] bad color "' + c + '" (use #rgb or #rrggbb)');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hexCache = new Map();
  const q = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0);
  function hex(r, g, b) {
    r = q(r); g = q(g); b = q(b);
    const k = (r << 16) | (g << 8) | b;
    let s = hexCache.get(k);
    if (!s) { s = '#' + (0x1000000 + k).toString(16).slice(1); hexCache.set(k, s); }
    return s;
  }
  W.rgb = rgb; W.hex = hex;
  // 'rat' -> 'the rat'; leaves proper names ('Old Gulp') and names that already carry an article alone.
  W.theName = (n) => (/^(a|an|the|some)\s/i.test(n) || /^[A-Z]/.test(n)) ? n : 'The ' + n;
  const rgbMemo = new Map();
  const rgbCached = (c) => { let v = rgbMemo.get(c); if (!v) { v = rgb(c); rgbMemo.set(c, v); } return v; };
  // Remembered (seen, now dark) terrain: a faint, cold ghost of the tile color.
  const MEM_K = 0.19, MEM_BASE = [11, 12, 18];
  const memOf = (c) => [c[0] * MEM_K + MEM_BASE[0], c[1] * MEM_K + MEM_BASE[1], c[2] * MEM_K + MEM_BASE[2]];

  // ======================================================================
  // tiles
  // ======================================================================
  // def: {name, solid (bool | fn(zone,x,y,ent)), opaque, color ('#hex' or array of variants),
  //       glyph?, glyphs? (string of variant glyphs), frames? (animated glyphs), fps?, wave? (frames
  //       drift as one surface, see wavePhase), bg? ('#hex' or variants: a background block behind the
  //       glyph, lit like the glyph, so solid masses such as trees read as blocks, not grass),
  //       light? {radius, color, intensity, flicker}, desc?, onStep?(zone,x,y), onBump?(zone,x,y)}
  const FACE_MAX = 4;
  function prepTile(t) {
    const cols = Array.isArray(t.color) ? t.color : [t.color];
    t._rgb = cols.map(rgb);
    t._mem = t._rgb.map((c) => hex(...memOf(c)));
    t._glyphs = Array.from(t.glyphs || t.glyph || t.ch);
    t._frames = t.frames ? Array.from(t.frames) : null;
    t._bg = t.bg ? (Array.isArray(t.bg) ? t.bg : [t.bg]).map(rgb) : null;
    t._bgMem = t._bg ? t._bg.map((c) => hex(c[0] * 0.3, c[1] * 0.3, c[2] * 0.3)) : null;
    if (t.light) t.light = prepLight(Object.assign({}, t.light));
    t.up = t.up === true ? 1 : t.up || 0;
    t._face = t.up && !t.slope ? faceTiles(t.face) : null;
    return t;
  }
  // The front of high ground: `rows` rows drawn over the lower ground at its foot (Z.faceAt), the first a shade lighter.
  // tile.face: {bg, color, glyphs, rows}. Kept as tiles, so it is lit and remembered like any other ground.
  function faceTiles(f) {
    const o = Object.assign({ bg: '#0b1018', color: '#3a4458', glyphs: '║│¦', rows: 2 }, f), c = rgb(o.color), b = rgb(o.bg), out = [];
    if (!(o.rows >= 0 && o.rows <= FACE_MAX)) throw new Error('[world] a tile\'s face can be 0 to ' + FACE_MAX + ' rows deep, got ' + o.rows);
    for (let k = 0; k < o.rows; k++) { const q = k ? 0.75 : 1.15; out.push(prepTile({ ch: '|', name: 'the face of a bank', glyphs: o.glyphs, color: hex(c[0] * q, c[1] * q, c[2] * q), bg: hex(b[0] * q, b[1] * q, b[2] * q) })); }
    return out;
  }
  G.registerTile = (ch, def) => {
    if (typeof ch !== 'string' || ch.length !== 1) throw new Error('[world] registerTile: key must be one character, got ' + JSON.stringify(ch));
    const t = Object.assign({ ch, name: ch, solid: false, opaque: false, color: '#888888' }, def, { ch });
    return G.put('tile', W.tiles, ch, prepTile(t));
  };

  // Can the player wade through water? flag 'swim', or any held/equipped item with `swim: true`.
  W.canSwim = () => {
    if (G.flag('swim')) return true;
    for (const id in G.state.inv) { const d = G.data.items[id]; if (d && d.swim) return true; }
    return false;
  };

  // ---- default tile set ----
  G.registerTile(' ', { name: 'nothing', solid: true, color: '#000000', desc: 'Nothing at all.' });
  G.registerTile('#', { name: 'wall', solid: true, opaque: true, color: ['#8d8577', '#867e71', '#958c7d'], desc: 'A wall.' });
  G.registerTile('.', { name: 'floor', color: ['#6f685b', '#686255'], desc: 'floor.' });
  G.registerTile('_', { name: 'floorboards', glyph: '.', color: ['#7a5c3c', '#715536'], desc: 'Old floorboards that creak.' });
  G.registerTile(',', { name: 'grass', glyphs: ",,,'.", color: ['#4f7d3f', '#5a8a45', '#45703a'], desc: 'Short grass.' });
  G.registerTile('"', { name: 'tall grass', color: ['#6a9a4a', '#5c8c40', '#78a352'], desc: 'Tall grass. Something could be hiding in it.' });
  // tree glyphs: no letters, letters are creatures (11-world-engine 'Readability')
  // Trees and bushes carry a background block (owner: 'they really blend into the background since
  // they're still both green and single tile'): trees a dark canopy block, bushes a fainter olive one
  // with a yellower glyph, so a tree, a bush and grass read as three different things.
  G.registerTile('T', { name: 'tree', solid: true, opaque: true, glyphs: '♣', color: ['#6fae5e', '#7ab868', '#64a356'], bg: ['#16351a', '#183a1c', '#14301a'], desc: 'A tree.' });
  G.registerTile('%', { name: 'bush', opaque: true, color: ['#a3b04a', '#98a845'], bg: ['#2a3314', '#2d3616'], desc: 'A bush. You can push through it, but you can\'t see through it.' });
  G.registerTile('~', {
    name: 'water', frames: '~~~~~≈', wave: true, fps: 0.7, color: ['#3d6a8a', '#467aa0', '#355f7e'], water: true,   // `water`: washes latched mites off (status `itch`)
    solid: (z, x, y, ent) => (ent ? !ent.swims : !W.canSwim()),
    desc: 'Cold, deep water.',
    onBump: () => W.logOnce('water', 'The water is cold and deep, and you can\'t swim.', 'muted'),
  });
  // Shallow water (docs/wiki/32-gear.md, ability `wade`): the player can walk in it only with `wade` (the
  // wellies, a key item: carried) or able to swim. Creatures wade it freely. Zones place it to cut off a cache
  // or open a shortcut; a zone legend may override name/desc/colour but keeps this solidity.
  G.registerTile('≈', {
    name: 'shallow water', frames: '≈≈≈≈~', wave: true, fps: 0.7, color: ['#4a7a96', '#5486a2', '#44708c'], shallow: true,   // `shallow`: the vault clears it (legend copies keep it)
    // Without `wade` you can't step in, but you can always wade on while you're already standing in it
    // (a player who took the wellies off mid-brook was stuck, review 2026-11-28; they are a key item now,
    // but dropping one or losing the ability another way must still not strand you).
    solid: (z, x, y, ent) => (ent ? false : !(G.hasAbility('wade') || W.canSwim() || (z.player && z.tileAt(z.player.x, z.player.y).ch === '≈'))),
    desc: 'Shallow, cold water over stones.',
    onBump: () => W.logOnce('shallow', 'The water is only knee deep, but it\'s freezing, and it would come straight over the top of your shoes.', 'muted'),
  });
  G.registerTile(':', { name: 'path', glyph: '·', color: ['#8a7a5a', '#82734f'], desc: 'A worn path.' });
  G.registerTile('+', { name: 'doorway', opaque: true, color: '#a0703a', desc: 'A doorway. You can walk through it, but you can\'t see through it.' });
  G.registerTile('=', { name: 'bridge', color: ['#9a7148', '#8d6740'], desc: 'A creaky bridge.' });
  G.registerTile('^', { name: 'rock', solid: true, color: ['#8c8c96', '#7d7d88'], desc: 'A rock.' });
  // `low: true` (fences, hedges, low walls): solid to walk into, but the vaulting pole's vault clears it.
  G.registerTile('|', { name: 'fence', solid: true, low: true, color: '#7a6a52', desc: 'A low fence.' });
  G.registerTile('-', { name: 'fence', solid: true, low: true, color: '#7a6a52', desc: 'A low fence.' });
  // A frozen fall (docs/wiki/33-items-v2.md 4a, the ice axe): solid unless you can `iceclimb` (the ice axe, which
  // only works with the crampons). Zones place it with the map char W.FROZENFALL.
  G.registerTile('ǁ', {
    name: 'a frozen fall', glyphs: '‖ǁ', color: ['#bfe3f2', '#a8d4ea'], bg: ['#1c2c38', '#1a2934'],
    solid: (z, x, y, ent) => (ent ? true : !G.hasAbility('iceclimb')),
    desc: 'A waterfall frozen solid down the rock.',
    onBump: () => W.logOnce('frozenfall', 'The ice is smooth and hard, and there is nothing to hold on to.', 'muted'),
  });
  G.registerTile('&', {
    name: 'glowcap', color: ['#6fe0c8', '#5fd6c0'], light: { radius: 2.5, color: '#4fd1b5', intensity: 0.55, flicker: 0.05 },
    desc: 'A glowcap. It\'s a mushroom that glows.',
  });

  // ======================================================================
  // lights
  // ======================================================================
  // light: {radius, color='#ffd59a', intensity=1, flicker=0.08}
  function prepLight(L) {
    if (!(L.radius > 0)) throw new Error('[world] light needs a radius > 0');
    L.color = L.color || '#ffd59a';
    const c = rgb(L.color); L._c = [c[0] / 255, c[1] / 255, c[2] / 255];
    if (L.intensity == null) L.intensity = 1;
    if (L.flicker == null) L.flicker = 0.08;
    if (L._phase == null) L._phase = Math.random() * 100;
    return L;
  }
  W.prepLight = prepLight;
  // A light for runtime use in content (e.g. e.light = W.light({...}) when something lights up later):
  // like prepLight, but the radius is in world units, scaled to the current zone (W.S). Specs given at
  // spawn are scaled by the engine already; use this for lights you assign yourself.
  W.light = (spec) => prepLight(Object.assign({}, spec, { radius: W.S(spec.radius) }));
  // Subtle candle flicker: two slow sines plus a little shimmer. Multiplier around 1.
  function flick(L, t) {
    if (!L.flicker) return 1;
    const p = L._phase;
    return 1 + L.flicker * (0.55 * Math.sin(t * 5.3 + p) + 0.3 * Math.sin(t * 11.7 + p * 1.7) + 0.15 * Math.sin(t * 23.1 + p * 3.1));
  }
  // s = zone scale: the '+1' is one world cell, so it doubles at scale 2 (otherwise pools are dimmer there)
  const falloff = (d, r, s = 1) => { const k = 1 - d / (r + s); return k <= 0 ? 0 : Math.pow(k, 1.1); };

  // ======================================================================
  // field of view: recursive shadowcasting (8 octants)
  // ======================================================================
  const OCT = [[1, 0, 0, -1, -1, 0, 0, 1], [0, 1, -1, 0, 0, -1, 1, 0], [0, 1, 1, 0, 0, -1, -1, 0], [1, 0, 0, 1, -1, 0, 0, -1]];
  function castFov(z, ox, oy, radius, visit) {
    visit(ox, oy, 0);
    for (let o = 0; o < 8; o++) castOct(z, ox, oy, radius, 1, 1, 0, OCT[0][o], OCT[1][o], OCT[2][o], OCT[3][o], visit);
  }
  // Distances are measured as they look on screen: a row is ~1.86x as tall as a column is wide
  // (W.CELL_ASPECT), so a vertical step counts for that much. Light pools, the flash, the line of sight
  // and anything "within your light" are round on screen, not tall ovals (owner, 2026-11-28: a lamp's
  // pool over the lake read as 'a weird brown pillar extending down').
  // Area-preserving: a light of radius r covers the same number of cells as before (when distance ignored
  // the aspect), but as a circle on screen: sqrt(K) wider and 1/sqrt(K) as tall, in cells. Fights tuned
  // around light kept their balance far better than with a plain vertical stretch (bots, 2026-11-28).
  const KX = () => 1 / W.CELL_ASPECT, KY = () => W.CELL_ASPECT;
  W.screenDist = (dx, dy) => Math.sqrt(dx * dx * KX() + dy * dy * KY());
  function castOct(z, cx, cy, radius, row, start, end, xx, xy, yx, yy, visit) {
    if (start < end) return;
    const rr = (radius + 0.5) * (radius + 0.5);
    let newStart = 0;
    const reach = Math.ceil((radius + 0.5) * Math.sqrt(W.CELL_ASPECT));   // the widest the circle gets, in cells
    for (let j = row; j <= reach; j++) {
      let dx = -j - 1; const dy = -j; let blocked = false;
      while (dx <= 0) {
        dx++;
        const X = cx + dx * xx + dy * xy, Y = cy + dx * yx + dy * yy;
        const lS = (dx - 0.5) / (dy + 0.5), rS = (dx + 0.5) / (dy - 0.5);
        if (start < rS) continue;
        if (end > lS) break;
        const ax = X - cx, ay = Y - cy, d2 = ax * ax * KX() + ay * ay * KY();
        if (d2 <= rr) visit(X, Y, Math.sqrt(d2));
        const op = z.opaqueAt(X, Y);
        if (blocked) {
          if (op) { newStart = rS; continue; }
          blocked = false; start = newStart;
        } else if (op && j < reach) {
          blocked = true;
          castOct(z, cx, cy, radius, j + 1, start, lS, xx, xy, yx, yy, visit);
          newStart = rS;
        }
      }
      if (blocked) break;
    }
  }

  // ======================================================================
  // entity kinds
  // ======================================================================
  // G.registerEntityKind(kind, {defaults, init?(ent,zone) -> false to not spawn,
  //   onBump?(ent,zone), onStep?(ent,zone), onTick?(ent,dt,zone), descExtra?(ent,zone) -> string added to
  //   the hover description (W.describeCell), remember?, layer?})
  G.registerEntityKind = (kind, def) => {
    if (!kind || typeof kind !== 'string') throw new Error('[world] registerEntityKind needs a kind name');
    return G.put('entity kind', W.kinds, kind, Object.assign({ defaults: {}, layer: 1 }, def, { kind }));
  };
  // Engine bookkeeping inside G.zoneData(zid): dead (unique enemies), opened (chests, doors),
  // lit (lamps), taken (pickups). Keys are entity ids.
  const rec = (z, name) => (z.data[name] = z.data[name] || {});

  // ======================================================================
  // zone memory (persistent)
  // ======================================================================
  function zoneMem(zid) {
    const zm = G.state.zoneMemory || (G.state.zoneMemory = {});
    return zm[zid] || (zm[zid] = { seen: '', data: {} });
  }
  G.zoneData = (zid) => {
    if (!zid) throw new Error('[world] zoneData needs a zone id');
    const m = zoneMem(zid); if (!m.data) m.data = {};
    return m.data;
  };
  function encodeSeen(arr) {
    const bytes = new Uint8Array((arr.length + 7) >> 3);
    for (let i = 0; i < arr.length; i++) if (arr[i]) bytes[i >> 3] |= 1 << (i & 7);
    let s = '';
    for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096));
    return btoa(s);
  }
  function decodeSeen(b64, n) {
    const out = new Uint8Array(n);
    if (!b64) return out;
    const s = atob(b64);
    for (let i = 0; i < n; i++) if ((s.charCodeAt(i >> 3) >> (i & 7)) & 1) out[i] = 1;
    return out;
  }

  // ======================================================================
  // Zone instance
  // ======================================================================
  function Zone(def) {
    this.def = def; this.id = def.id; this.name = def.name || def.id;
    this.scale = def.scale || 1;
    this.h = def.map.length;
    this.w = Math.max(...def.map.map((r) => r.length));
    const n = this.w * this.h;
    this.big = n > W.BIG_ZONE;   // light is worked out near you only, and a tile change rebuilds only what it touches
    this.cells = new Array(n);
    this.vary = new Uint8Array(n);
    this.entities = [];
    this.data = G.zoneData(def.id);
    this.ambient = def.ambient == null ? 0 : def.ambient;
    const ac = rgb(def.ambientColor || '#8593c0');
    this.ambC = [ac[0] / 255, ac[1] / 255, ac[2] / 255];
    this.t = 0;
    this.floats = []; this.projectiles = []; this.telegraphs = [];
    this.player = { x: 0, y: 0, dx: 0, dy: 1 };
    this.opq = new Uint8Array(n);
    this.fovCache = new Map();
    this.LR = new Float32Array(n); this.LG = new Float32Array(n); this.LB = new Float32Array(n);
    // light from stationary sources only (tile lights, non-enemies still where they spawned): the glow
    // drawn on cells out of sight comes from these, so a moving enemy's light never shows through walls
    this.SR = new Float32Array(n); this.SG = new Float32Array(n); this.SB = new Float32Array(n);
    this.env = new Float32Array(n);       // brightness from everything except the player's own light
    this.los = new Uint8Array(n);
    this.losKey = '';
    this.dmap = new Int16Array(n); this.dmapKey = '';
    this.combatT = 0; this.tickAcc = 0;
    this.flash = null;                     // {x,y,t,life,radius}
    this._legendTiles = {};
    this._tileLights = [];
    // tiles + legend entities
    const legend = def.legend || {};
    const spawnLater = [];
    for (let y = 0; y < this.h; y++) {
      const row = def.map[y];
      for (let x = 0; x < this.w; x++) {
        const ch = x < row.length ? row[x] : ' ';
        const i = y * this.w + x;
        this.vary[i] = ((x * 73856093) ^ (y * 19349663)) >>> 0 & 255;
        const L = legend[ch];
        if (L && L.entity) {
          this.cells[i] = this.resolveTile(L.tile || '.');
          spawnLater.push(Object.assign({}, L.entity, { x, y }));
        } else this.cells[i] = this.resolveTile(ch, x, y);
      }
    }
    this.seen = decodeSeen(this._memSeen(), n);
    this.seenDirty = false;
    // zoneDef.forget = { walk, keep(z) -> [{x, y, r}] } (docs/wiki/45): ground goes unseen again once you have walked `walk`
    // cells since it was last in sight, unless a `keep` circle (screen distance, cells) covers it
    if (def.forget) { this.walked = 0; this.seenAt = new Float32Array(n); this._walkFrom = null; }
    for (const spec of (def.entities || [])) spawnLater.push(spec);
    W._building = this;
    try { for (const spec of spawnLater) this.spawn(spec, true); } finally { W._building = null; }
    this.invalidate();
  }
  const Z = Zone.prototype;
  Z._memSeen = function () {
    const m = zoneMem(this.id);
    if (m.w !== this.w || m.h !== this.h) { if (m.seen) console.log('[world] map size of', this.id, 'changed; forgetting fog'); m.seen = ''; m.w = this.w; m.h = this.h; }
    return m.seen;
  };
  Z.flushSeen = function () {
    if (!this.seenDirty) return;
    const m = zoneMem(this.id); m.seen = encodeSeen(this.seen); m.w = this.w; m.h = this.h;
    this.seenDirty = false;
  };
  // Map char -> tile def, through the zone legend (string alias or {tile, ...overrides}).
  Z.resolveTile = function (ch, x, y) {
    if (this._legendTiles[ch]) return this._legendTiles[ch];
    const L = this.def.legend && this.def.legend[ch];
    let t;
    if (L == null) t = W.tiles[ch];
    else if (typeof L === 'string') {
      if (L === ch) throw new Error('[world] zone ' + this.id + ': legend "' + ch + '" aliases itself');
      t = this.resolveTile(L);
    }
    else if (!L.entity) {
      const base = W.tiles[L.tile || ch];
      if (!base) throw new Error('[world] zone ' + this.id + ': legend "' + ch + '" uses unknown base tile "' + (L.tile || ch) + '"');
      const o = Object.assign({}, base, L, { ch });
      delete o.tile; delete o._glyphs; delete o._frames;
      if (L.color == null) o.color = base.color;
      if (L.glyph != null && L.glyphs == null) o.glyphs = null;
      if (L.light) o.light = Object.assign({}, L.light, { _phase: null });
      t = prepTile(o);
    }
    if (!t) throw new Error('[world] zone ' + this.id + ': unknown map char "' + ch + '"' + (x != null ? ' at ' + x + ',' + y : '') + '. Register it with G.registerTile or add it to the zone legend.');
    this._legendTiles[ch] = t;
    return t;
  };
  Z.inside = function (x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; };
  Z.idx = function (x, y) { return y * this.w + x; };
  Z.tileAt = function (x, y) { return this.inside(x, y) ? this.cells[y * this.w + x] : W.tiles[' ']; };
  Z.setTile = function (x, y, ch) {
    if (!this.inside(x, y)) throw new Error('[world] setTile outside the map: ' + x + ',' + y);
    const i = y * this.w + x, old = this.cells[i], t = this.cells[i] = this.resolveTile(ch); this._tileN = (this._tileN || 0) + 1;
    if (this.big) this._retile(x, y, i, old, t); else this.invalidate();
  };
  // Big zones (11-world-engine.md "Big zones"): one tile changed, so only what that tile touches is worked out again
  Z._retile = function (x, y, i, old, t) {
    if (t === old) return;
    if (t.up) this.hasUp = true;
    if (old.light) this._tileLights = this._tileLights.filter((l) => l.x !== x || l.y !== y);
    if (t.light) this._tileLights.push(this._tileLightAt(i));
    const op = t.opaque || this.entities.some((e) => e.opaque && !e.dead && e.x === x && e.y === y) ? 1 : 0;
    if (op !== this.opq[i]) {
      this.opq[i] = op; this.losKey = '';
      for (const [k, c] of this.fovCache) if (Math.abs(c.x - x) <= c.reach && Math.abs(c.y - y) <= c.reach) this.fovCache.delete(k);
    }
    this.dmapKey = ''; this._boxMaps = null; this._climbMap = null;
  };
  Z._tileLightAt = function (i) { const t = this.cells[i]; return { x: i % this.w, y: (i / this.w) | 0, light: this._tileLight(t), own: !!(t.ownLight || t.light.ownLight) }; };
  // H8: a creature with `flies: true` goes over `low` tiles (fences, hedges) and water (it is asked as a swimmer)
  const flierCache = new WeakMap();   // a flier asked as a swimmer, keeping its own fields for tile rules
  const asFlier = (ent) => { let f = flierCache.get(ent); if (!f) { f = Object.create(ent, { swims: { value: true } }); flierCache.set(ent, f); } return f; };
  Z.tileSolid = function (x, y, ent) {
    const t = this.tileAt(x, y);
    if (ent && ent.flies) { if (t.low) return false; ent = asFlier(ent); }
    return typeof t.solid === 'function' ? !!t.solid(this, x, y, ent) : !!t.solid;
  };
  // ---- height (11-world-engine.md "High ground") ----
  // How high the ground is at (x, y): a tile's `up` (true is 1), 0 for ordinary ground. Read from the live tile.
  Z.up = function (x, y) { return this.tileAt(x, y).up; };
  // Is the step from one cell to the next too steep to walk? Down is always free; up is one height at a time, by a
  // `slope: true` tile (the one you leave or the one you step on to).
  Z.steep = function (x0, y0, x1, y1) {
    const a = this.tileAt(x0, y0), b = this.tileAt(x1, y1), d = b.up - a.up;
    return d > 0 && !(d <= 1 && (a.slope || b.slope));
  };
  // The tile that draws the front of higher ground over the ground at its foot, for a cell within its rows south of it, or null
  Z.faceAt = function (x, y) {
    const t = this.tileAt(x, y); if (t.solid === true || t.slope) return null;
    for (let k = 1; k <= FACE_MAX; k++) {
      const u = this.tileAt(x, y - k);
      if (u.up > t.up) return u._face && k <= u._face.length ? u._face[k - 1] : null;
      if (u.solid === true || u.slope) return null;
    }
    return null;
  };
  // May a blow pass between these two places? Always on the same height, and between neighbours
  // you could walk between (the ends of a slope). Between two heights otherwise only if somebody says so: the
  // zone def's `reachUp` (true, or fn(zone, creature, creatureCell, byYou) -> true, false, or nothing for the usual rule), or
  // a `tall: true` creature standing lower than you: you can strike it, and it can strike you.
  W.reaches = (z, e, at, byYou) => {
    const p = z.player, d = z.up(p.x, p.y) - z.up(at.x, at.y); if (!d) return true;
    if (Math.abs(p.x - at.x) + Math.abs(p.y - at.y) === 1 && !z.steep(p.x, p.y, at.x, at.y) && !z.steep(at.x, at.y, p.x, p.y)) return true;   // the foot or the top of a slope: one step apart
    const f = z.def.reachUp, r = typeof f === 'function' ? f(z, e, at, byYou) : f;
    return r == null ? !!(e.tall && d > 0) : !!r;
  };
  Z.opaqueAt = function (x, y) { return !this.inside(x, y) || this.opq[y * this.w + x] === 1; };
  // Rebuild light blockers and caches. Call after changing tiles or opaque/static entities.
  Z.invalidate = function () {
    const n = this.w * this.h; this.hasUp = false;   // hasUp: is any of it high ground
    for (let i = 0; i < n; i++) { this.opq[i] = this.cells[i].opaque ? 1 : 0; if (this.cells[i].up) this.hasUp = true; }
    for (const e of this.entities) if (e.opaque && !e.dead && this.inside(e.x, e.y)) this.opq[e.y * this.w + e.x] = 1;
    this.fovCache.clear(); this.losKey = ''; this.dmapKey = ''; this._boxMaps = null; this._climbMap = null;
    this._tileLights = [];
    for (let i = 0; i < n; i++) if (this.cells[i].light) this._tileLights.push(this._tileLightAt(i));
  };
  // A tile's light in this zone: radius x scale (one shared copy per tile), unless the tile def or
  // its light says `scaled: false`.
  Z._tileLight = function (t) {
    if (this.scale === 1 || t.scaled === false || t.light.scaled === false) return t.light;
    const c = this._tlCache || (this._tlCache = new Map());
    let L = c.get(t);
    if (!L) { L = Object.assign({}, t.light, { radius: t.light.radius * this.scale, _scaled: true }); c.set(t, L); }
    return L;
  };
  // Multi-cell entities: an entity with `sprite` (array of strings) is drawn around its (x, y);
  // with `footprint: true` every cell of the sprite's silhouette also counts as the entity's
  // position (bumping, blocking, projectiles). See 11-world-engine.md "Multi-cell sprites".
  function spriteOf(e) {
    if (e._spr && e._spr.src === e.sprite) return e._spr;
    const lines = e.sprite, h = lines.length, w = Math.max(...lines.map((l) => l.length));
    const outside = new Uint8Array(w * h), q = [];
    const isSpace = (i, j) => (lines[j][i] || ' ') === ' ';
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if ((i === 0 || j === 0 || i === w - 1 || j === h - 1) && isSpace(i, j)) { outside[j * w + i] = 1; q.push(i, j); }
    }
    for (let k = 0; k < q.length; k += 2) {
      const i = q[k], j = q[k + 1];
      for (const [di, dj] of DIRS) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= h || outside[nj * w + ni] || !isSpace(ni, nj)) continue;
        outside[nj * w + ni] = 1; q.push(ni, nj);
      }
    }
    const mask = new Uint8Array(w * h);
    for (let k = 0; k < w * h; k++) mask[k] = outside[k] ? 0 : 1;
    // body: the cells it stands on. e.footprintBox: the whole w x h box, the same in every pose (a creature whose poses
    // have different outlines otherwise grows onto you when it changes pose, and has gaps between its legs)
    const body = e.footprintBox ? new Uint8Array(w * h).fill(1) : mask;
    return (e._spr = { src: lines, w, h, mask, body });
  }
  const spriteAnchor = (e, S) => e.spriteAnchor || { x: S.w >> 1, y: S.h >> 1 };
  // Does entity e stand on (x, y)? Its own cell, or any silhouette cell of a footprint sprite.
  function occupies(e, x, y) {
    if (e.x === x && e.y === y) return true;
    if (!e.footprint || !e.sprite) return false;
    const S = spriteOf(e), a = spriteAnchor(e, S);
    const i = x - e.x + a.x, j = y - e.y + a.y;
    return i >= 0 && j >= 0 && i < S.w && j < S.h && S.body[j * S.w + i] === 1;
  }
  W.occupies = occupies;
  // Map cells covered by an entity's sprite silhouette: [{x, y, ch}] (empty without a sprite).
  W.spriteCells = (e) => {
    if (!e.sprite) return [];
    const S = spriteOf(e), a = spriteAnchor(e, S), out = [];
    for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) if (S.body[j * S.w + i]) out.push({ x: e.x - a.x + i, y: e.y - a.y + j, ch: e.sprite[j][i] || ' ' });
    return out;
  };
  Z.entitiesAt = function (x, y) { return this.entities.filter((e) => !e.dead && occupies(e, x, y)); };
  Z.entityAt = function (x, y, pred) {
    let best = null;
    for (const e of this.entities) {
      if (e.dead || !occupies(e, x, y) || (pred && !pred(e))) continue;
      if (!best || (e.layer || 1) > (best.layer || 1)) best = e;
    }
    return best;
  };
  Z.find = function (id) { return this.entities.find((e) => e.id === id && !e.dead) || null; };
  Z.blocked = function (x, y, ent) {
    if (this.tileSolid(x, y, ent)) return true;
    if (this.player.x === x && this.player.y === y && ent) return true;
    for (const e of this.entities) if (!e.dead && e.solid && e !== ent && occupies(e, x, y)) return true;
    return false;
  };
  let uidSeq = 0;
  // Spawn an entity from a spec {kind, x, y, ...}. Returns the entity (or null if its kind's
  // init declined, e.g. a unique enemy that is already dead).
  Z.spawn = function (spec, fromDef) {
    const kind = spec.kind || 'thing';
    const K = W.kinds[kind];
    if (!K) throw new Error('[world] zone ' + this.id + ': unknown entity kind "' + kind + '"');
    if (spec.x == null || spec.y == null) throw new Error('[world] zone ' + this.id + ': entity ' + (spec.id || kind) + ' needs x and y');
    if (typeof spec.when === 'function' && !spec.when(this)) return null;
    const e = Object.assign({}, K.defaults, spec, { kind });
    e.id = spec.id || kind + '@' + spec.x + ',' + spec.y;
    e._uid = ++uidSeq;   // unique per spawned instance (a decoy planted twice is two different things to a creature)
    if (e.layer == null) e.layer = K.layer;
    if (K.init && K.init(e, this) === false) return null;
    if (e.secret) { e._secretSolid = !!e.solid; e.hidden = true; e.solid = false; }   // until revealed (updateSecrets)
    e._S = e.scaled === false ? 1 : this.scale;   // this entity's scale factor (see "Scale")
    if (e.light) e.light = prepLight(scaleLight(e.light, e._S));
    e._rgb = rgb(e.color || '#cccccc');
    this.entities.push(e);
    if (!fromDef && e.opaque) this.invalidate();
    return e;
  };
  Z.remove = function (e) {
    e.dead = true;
    this.entities = this.entities.filter((x) => x !== e);
    if (e.opaque) this.invalidate();
  };
  // Floating text just above a cell (damage numbers, little sounds), so it never hides the
  // glyph underneath. life in seconds. onCell: draw on the cell itself (e.g. a death mark).
  Z.float = function (x, y, text, color = '#f4d35e', life = 0.9, onCell = false) {
    this.floats.push({ x, y: onCell ? y : y - 1, text: String(text), c: rgb(color), t: 0, life });
  };
  // Last frame's brightness at a cell (0..~2): everything, or everything but the player's light.
  Z.lightAt = function (x, y) {
    if (!this.inside(x, y)) return 0;
    const i = y * this.w + x;
    const a = this.ambient, c = this.ambC;
    return Math.max(this.LR[i] + a * c[0], this.LG[i] + a * c[1], this.LB[i] + a * c[2]);
  };
  Z.envLightAt = function (x, y) { return this.inside(x, y) ? this.env[y * this.w + x] + this.ambient * Math.max(...this.ambC) : 0; };
  Z.canSee = function (x, y) { return this.inside(x, y) && this.los[y * this.w + x] === 1 && this.lightAt(x, y) >= W.SEE_MIN; };
  // A light-cached FOV: [{i, f}] cells within radius in line of sight of (x,y), with falloff.
  Z.fovCells = function (x, y, r, noCache) {
    const key = x + ',' + y + ',' + r;
    let c = noCache ? null : this.fovCache.get(key);
    if (c) return c;
    const idx = [], fall = [], seenHere = new Set(), w = this.w, self = this;
    castFov(this, x, y, r, (X, Y, d) => {
      if (!self.inside(X, Y)) return;
      const i = Y * w + X; if (seenHere.has(i)) return; seenHere.add(i);
      const f = falloff(d, r, self.scale || 1); if (f <= 0) return;
      idx.push(i); fall.push(f);
    });
    c = { idx: Int32Array.from(idx), fall: Float32Array.from(fall), x, y, reach: Math.ceil((r + 0.5) * Math.sqrt(W.CELL_ASPECT)) + 1 };
    if (noCache) return c;
    if (this.fovCache.size > 5000) this.fovCache.clear();   // static lights need one entry each
    this.fovCache.set(key, c);
    return c;
  };
  // Telegraphed attack: cells [{x,y}] show a tell for `delay` seconds, then fn(cells, zone) runs. Returns the
  // telegraph ({cells, t, delay, style, ...}); content may change tg.cells while it runs (a moving band, a creeping
  // root). opts.style (H3, docs/wiki/52-enemy-behaviour.md 2b): 'squares' (default: pulsing `!`), 'lane' (a tinted
  // background, no glyph), 'shadow' (the background darkens from the middle outward over the delay, no glyph; with
  // opts.full it covers all its cells from the start and only darkens: a blow whose edge must be readable early),
  // 'ground' (opts.glyphs, a string, drawn on floor cells only, in `color`), 'light' (the cells get real light,
  // opts.light = {color, intensity = 0.6, ramp}: env light too, so it counts as lamplight; `ramp` brightens it
  // from 40% over the delay). opts.tag: a name for the tell; a flash during it is noted in W.habit as answering it.
  const TELL_STYLES = ['squares', 'lane', 'shadow', 'ground', 'light'];
  const TELL_COLOR = { squares: '#e76f51', lane: '#d8cfa8', shadow: '#40384e', ground: '#9a8a6a', light: '#cfd8ff' };
  Z.telegraph = function (cells, delay, fn, color, opts) {
    const o = opts || {}, style = o.style || 'squares';
    if (!TELL_STYLES.includes(style)) throw new Error('[world] telegraph style "' + style + '": use one of ' + TELL_STYLES.join(', '));
    if (style === 'ground' && !(typeof o.glyphs === 'string' && o.glyphs.length)) throw new Error('[world] a \'ground\' telegraph needs opts.glyphs (a string of floor glyphs)');
    const tg = { cells, t: 0, delay, fn, style, full: !!o.full, c: rgb(color || TELL_COLOR[style]), glyphs: o.glyphs ? Array.from(o.glyphs) : null, tag: o.tag || null, lob: o.lob || null };
    if (style === 'light') { const L = o.light || {}; tg.light = prepLight({ radius: 1, color: L.color || color || TELL_COLOR.light, intensity: L.intensity == null ? 0.6 : L.intensity, flicker: 0 }); tg.ramp = !!L.ramp; }
    this.telegraphs.push(tg);
    return tg;
  };
  // Projectile: {x, y, dx, dy, speed (cells/s), range, glyph, color, damage, fromPlayer,
  //   light?, pierce?, onHit?(target, zone, proj) -> true to skip default damage, onEnd?(zone, proj)}
  //   A creature's (fromPlayer: false) also takes H2's falls, burns, blockable, hazard, knock, down, dark (W.hostileHit) and
  //   reflect (+ reflectTo?, onReflect?(zone, proj, how)): see 11-world-engine.md "Behaviour hooks".
  Z.projectile = function (p) {
    const q = Object.assign({ speed: 12, range: 10, glyph: '*', color: '#f4d35e', damage: 1, fromPlayer: true }, p);
    // speed, range and light radius are in scale-1 units unless the spec says `scaled: false`
    const S = q.scaled === false ? 1 : this.scale;
    q.speed *= S; q.range *= S;
    q.fx = q.x; q.fy = q.y; q.dist = 0; q.acc = 0; q._rgb = rgb(q.color);
    if (q.light) q.light = prepLight(scaleLight(q.light, S));
    this.projectiles.push(q);
    return q;
  };
  W.Zone = Zone;
  // z.recall (nothing: 1): how many times brighter than usual the ground you remember is drawn, in tenths. A dark place that
  // you walk with a small light sets it (js/content/realm/forest-life.js)
  const RECALLED = new Map();
  function recalled(h, m) { const n = Math.round(m * 10), key = h + n; let c = RECALLED.get(key); if (!c) { c = hex(...rgb(h).map((q) => Math.min(255, q * n / 10))); RECALLED.set(key, c); } return c; }

  // ======================================================================
  // zone registry + transitions
  // ======================================================================
  // G.registerZone is defined in core (stores def in G.data.zones). We validate on enter.
  function validateZone(def) {
    if (def.below && !G.data.zones[def.below.zone]) throw new Error('[world] zone ' + def.id + ': below names an unknown zone "' + def.below.zone + '"');
    if (!def.map || !def.map.length) throw new Error('[world] zone ' + def.id + ' has no map');
    if (!def.spawn) throw new Error('[world] zone ' + def.id + ' needs spawn {x,y}');
    if (def.scale != null && !W.VIEW_SIZES[def.scale]) throw new Error('[world] zone ' + def.id + ': scale must be one of ' + Object.keys(W.VIEW_SIZES).join(', ') + ', got ' + def.scale);
  }
  let pendingEnter = null;
  // ---- a saved place that can't be stood on any more (11-world-engine.md "Coming back from a save") ----
  const SIDES4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // the nearest free cell to (x, y), searching outwards over open ground, or null
  function freeNear(z, x, y) {
    const seen = new Set([x + ',' + y]), q = [[x, y]];
    while (q.length && seen.size < 4000) {
      const [cx, cy] = q.shift();
      for (const [dx, dy] of SIDES4) {
        const nx = cx + dx, ny = cy + dy, k = nx + ',' + ny;
        if (seen.has(k) || !z.inside(nx, ny)) continue; seen.add(k);
        if (!z.tileSolid(nx, ny)) { if (!z.blocked(nx, ny)) return [nx, ny]; q.push([nx, ny]); }
      }
    }
    return null;
  }
  // 1 for every cell you could walk from to one of `goals` ([[x, y]]). Down is free, up isn't. open(x, y): may it be walked over
  function walksTo(z, goals, open) {
    const on = new Uint8Array(z.w * z.h), q = []; for (const [x, y] of goals) if (z.inside(x, y) && !on[y * z.w + x]) { on[y * z.w + x] = 1; q.push(y * z.w + x); }
    for (let h = 0; h < q.length; h++) {
      const cx = q[h] % z.w, cy = (q[h] - cx) / z.w;
      for (const [dx, dy] of SIDES4) {
        const nx = cx + dx, ny = cy + dy, j = ny * z.w + nx;
        if (z.inside(nx, ny) && !on[j] && open(nx, ny) && !(z.hasUp && z.steep(nx, ny, cx, cy))) { on[j] = 1; q.push(j); }
      }
    }
    return on;
  }
  const waysIn = (z) => [z.def.spawn, ...Object.values(z.def.entries || {})].filter((c) => c && z.inside(c.x, c.y));
  // Is (x, y) walled in: from there you can't walk to the zone's spawn, one of its entries or a way out, even with everything opened that
  // can be bumped into (doors, people, boulders, a tile with an onBump)? Worked out once an instant.
  W.walledIn = (z, x, y) => {
    const goals = waysIn(z).map((c) => [c.x, c.y]); for (const e of z.entities) if (e.kind === 'exit' && !e.dead) goals.push([e.x, e.y], ...SIDES4.map(([dx, dy]) => [e.x + dx, e.y + dy]).filter(([a, b]) => z.inside(a, b) && !z.tileSolid(a, b)));
    const key = z.t + ' ' + (z._tileN || 0);
    if (!z._home || z._home.key !== key) z._home = { key, on: walksTo(z, goals, (a, b) => !z.tileSolid(a, b) || !!z.tileAt(a, b).onBump) };
    return !z._home.on[y * z.w + x];
  };
  // A place may be walled in and right (a ledge you were flown to, a pad you hop from). So the save says if it already was when it was
  // made (G.state.pos.out), and only one that has become so is left behind (a save from before December 2026 doesn't say, and is believed). Zone def adrift(z, x, y) -> true or false knows better.
  G.on('saving', () => {
    const z = W.zone, p = G.state.pos; if (!z || !p || z.id !== G.state.zone || z.def.walk || !z.inside(p.x, p.y)) return;
    p.out = W.walledIn(z, p.x, p.y);
  });
  const shutIn = (z, x, y, out) => { if (!W.walledIn(z, x, y)) return false; const a = z.def.adrift ? z.def.adrift(z, x, y) : null; return a == null ? out === false : !a; };
  // somewhere to stand for a player whose saved place (x, y) is gone: the nearest cell you can walk from to the spawn (or to the first
  // entry that has any such cell), without a door, a creature, a hole, water or a way out on it
  function footing(z, x, y) {
    const still = new Set(); for (const e of z.entities) if (e.solid && !e.dead && e.kind !== 'enemy') for (const c of e.sprite ? W.spriteCells(e) : [e]) still.add(c.y * z.w + c.x);
    const open = (a, b) => !z.tileSolid(a, b) && !still.has(b * z.w + a);
    const good = (a, b) => { const t = z.tileAt(a, b); return !t.hole && !t.onStep && typeof t.solid !== 'function' && !z.blocked(a, b) && !z.entitiesAt(a, b).some((e) => e.onStep || (W.kinds[e.kind] || {}).onStep); };
    for (const c of waysIn(z)) {
      const from = open(c.x, c.y) ? [c.x, c.y] : freeNear(z, c.x, c.y); if (!from) continue;
      const on = walksTo(z, [from], open); let best = null, bd = Infinity;
      for (let i = 0; i < on.length; i++) if (on[i]) { const a = i % z.w, b = (i - a) / z.w, d = W.screenDist(a - x, b - y); if (d < bd && good(a, b)) { bd = d; best = [a, b]; } }
      if (best) return best;
    }
    return null;
  }
  // Once the zone is built and its content has set it up: may you stand where the save says? If not, stand somewhere you can.
  function settle(z, x, y, out) {
    if (W.zone !== z || z.def.walk || pendingEnter) return;
    const p = z.player, moved = p.x !== x || p.y !== y;   // the zone has put you somewhere itself
    if (z.tileSolid(p.x, p.y) || (!moved && shutIn(z, p.x, p.y, out)) || (z.blocked(p.x, p.y) && !freeNear(z, p.x, p.y))) {
      const why = z.tileSolid(p.x, p.y) ? 'is solid ground now' : z.blocked(p.x, p.y) ? 'is taken, with nowhere free beside it' : 'is walled in', to = footing(z, p.x, p.y);
      if (!to) throw new Error('[world] ' + z.id + ': there is nowhere to stand, not even near its spawn');
      const step = Math.abs(to[0] - p.x) <= 2 && Math.abs(to[1] - p.y) <= 1;   // a column stands there now, say: you are beside it, and nothing is lost
      console[step ? 'warn' : 'error']('[world] a save in ' + z.id + ' at ' + p.x + ',' + p.y + ' can\'t be gone back to: that cell ' + why + '. You stand at ' + to.join(',') + ' instead');
      W.teleport(to[0], to[1]);
    } else if (z.blocked(p.x, p.y)) { const to = freeNear(z, p.x, p.y); console.log('[world] arrival', p.x + ',' + p.y, 'in', z.id, 'is blocked; moved to', to.join(',')); W.teleport(to[0], to[1]); }
  }
  let fromSave = null;
  // Enter the zone a save was made in, at the cell it was made on. Never locks the player out: see settle. (G.enterZone, for places named
  // in code, throws if the place is wrong.)
  W.enterSaved = (id, pos) => { const p = pos || {}; fromSave = { out: p.out }; try { return G.enterZone(id, p.x, p.y); } finally { fromSave = null; } };
  // Enter a zone. x/y default to the zone's spawn. Does not switch tabs (G.debugEnter does).
  G.enterZone = (id, x, y) => {
    const def = G.data.zones[id];
    if (!def) throw new Error('[world] unknown zone "' + id + '"');
    validateZone(def);
    const old = W.zone;
    if (old) {
      old.flushSeen(); slideEnd(old, null);
      if (old.def.onExit) old.def.onExit(old);
      console.log('[world] leave', old.id);
    }
    const z = new Zone(def);
    // the storey you came up from is seen through the floor as you left it (zoneUnder)
    if (old) { if (old._under) old._under._under = null; if (def.below && def.below.zone === old.id && old.id !== id) z._under = old; }
    let px = x == null ? def.spawn.x : x, py = y == null ? def.spawn.y : y;
    // never arrive inside something solid (a wandering creature, a re-darkened lamp on an entry): step to
    // the nearest free cell, searching outwards (engine review: travel could land the player on a rock)
    const saved = fromSave; fromSave = null;   // for this zone alone, not one its onEnter may go to
    if (saved && !z.inside(px, py)) { console.error('[world] a save in ' + id + ' at ' + px + ',' + py + ' is outside the map: at its spawn instead'); px = def.spawn.x; py = def.spawn.y; }
    if (!saved && z.inside(px, py) && z.blocked(px, py)) {
      const found = freeNear(z, px, py);
      if (!found) throw new Error('[world] enterZone ' + id + ': ' + px + ',' + py + ' is blocked and no free cell is reachable from it');
      console.log('[world] arrival', px + ',' + py, 'in', id, 'is blocked; moved to', found.join(','));
      [px, py] = found;
    }
    if (!z.inside(px, py)) throw new Error('[world] enterZone ' + id + ': position ' + px + ',' + py + ' is outside the map');
    z.player.x = px; z.player.y = py;
    W.zone = z; W.stopT = 0;
    G.inCombat = false;
    G.state.zone = id; G.state.pos = { x: px, y: py };
    W.held.clear(); W.queued = null; W.cd.move = 0; W.cd.attack = 0; pendingEnter = null; W._glide = null;
    W.verbVisit = {}; W._stillT = 0; W.lookT = 0;   // `perVisit` verbs re-arm in every zone you enter
    W.status.clear(null, 'zone'); W._eat = null; W.habit.reset();   // statuses and habits are per visit (H5, H7)
    console.log('[world] enter', id, 'at', px + ',' + py + (z.scale !== 1 ? ' (scale ' + z.scale + ')' : ''));
    W.hintLine = null;   // a hint belongs to the zone it was given in
    W.log('- ' + z.name + ' -', 'zone');
    W.returnStolen('zone');   // H6: a stolen item always comes back when you leave
    if (def.onEnter) def.onEnter(z);
    updateLos(z); updateDmap(z);
    G.emit('zone', id, z);
    if (saved) { settle(z, px, py, saved.out); if (W.zone === z) { updateLos(z); updateDmap(z); } }   // after everything has set the zone up
    if (W.visible) W.render(true);
    return z;
  };
  // Queue a transition for the end of the current update (safe from inside callbacks).
  W.goto = (id, x, y) => { pendingEnter = { id, x, y }; };
  // Move the player within the current zone (no onStep triggers).
  W.teleport = (x, y) => {
    const z = W.zone; if (!z) throw new Error('[world] teleport: not in a zone');
    if (!z.inside(x, y)) throw new Error('[world] teleport outside the map: ' + x + ',' + y);
    z.player.x = x; z.player.y = y; G.state.pos = { x, y };
    W.held.clear(); W.queued = null; W._stillT = 0;
  };
  // Could the player stand at (x,y) in this zone def? (map + legend, ignoring entities and
  // conditional solidity such as water.) Used to sanity-check saved positions.
  W.standable = (def, x, y) => {
    const row = def.map[y];
    if (x == null || !row || x < 0 || x >= row.length) return false;
    const ch = row[x], L = def.legend && def.legend[ch];
    let t;
    if (L && L.entity) t = W.tiles[L.tile || '.'];
    else if (typeof L === 'string') t = W.tiles[L];
    else if (L) t = Object.assign({}, W.tiles[L.tile || ch], L);
    else t = W.tiles[ch];
    return !!t && t.solid !== true;
  };
  W.setRespawn = (zone, x, y) => { G.state.respawn = { zone, x, y }; };
  // W.frozen: content sets it during a cutscene that is not a dialog (e.g. the lullaby); the world
  // neither updates nor takes input while it is true.
  W.frozen = false;
  W.isActive = () => !!(W.zone && W.visible && !W.frozen && !(G.ui.dialogOpen && G.ui.dialogOpen()));

  // ======================================================================
  // log
  // ======================================================================
  W.lines = [];
  W._logSeq = 0;   // counts world log lines (W.flash uses it to tell whether a zone said what its flash did)
  W.log = (msg, cls = '') => {
    W._logSeq++;
    // sentence case: lines built from a name ('a bat dies.', 'a sun shard, lying where...') start lowercase
    // (only past leading punctuation: "(1 of Hester's 3 kids home)" stays as written)
    msg = String(msg).replace(/^([^A-Za-z0-9]*)([a-z])/, (m, pre, c) => pre + c.toUpperCase());
    W.lines.push({ msg, cls, t: W.zone ? W.zone.t : 0 });
    if (W.lines.length > 60) W.lines.shift();
    W._logDirty = true;
  };
  // A hint: a clue that points at how to beat something (a boss's tell, why a blow bounced). It goes in the
  // log like any line (class 'hint') and is also pinned on its own line between the map and the log, so a
  // fight's stream of hits can't scroll it away (owner, 2026-12-07: the Rook's clue was lost in the log).
  // It stays until another hint replaces it or you enter another zone. `key` (optional) throttles repeats
  // like W.logOnce. Use it only for clues, not for flavour or damage lines.
  W.hintLine = null;
  W.hint = (msg, key) => {
    if (key) { const now = performance.now(); if (onceSeen[key] && now - onceSeen[key] < 4000) return; onceSeen[key] = now; }
    W.log(msg, 'hint');
    W.hintLine = W.lines[W.lines.length - 1].msg;   // sentence-cased by W.log
    console.log('[world] hint:', W.hintLine);
  };
  const onceSeen = {};
  // Log a message at most once every few seconds (for repeated bumps).
  // Text fields (desc, lockedText, openText) may be a string or a function returning one, so text
  // can follow game state (e.g. a padlock that knows whether the mayor is awake). Read them via W.txt.
  W.txt = (v, ...args) => (typeof v === 'function' ? v(...args) : v);
  // "name: description", or the description alone when its first sentence already says what the thing is ("An old tree stump.").
  // Descriptions are meant to name the thing (docs/wiki/02-voice.md, rule 1); with the name always put in front, builders wrote round it in riddles.
  W.saysName = (name, desc) => {
    const head = String(name || '').toLowerCase().split(/,| (?:of|in|on|with|from|to|for|by|at|under|over|behind) /)[0].trim().split(/\s+/).pop().replace(/[^\p{L}\d'-]/gu, '');
    return head.length > 1 && new RegExp('(^|[^\\p{L}])' + head + '($|[^\\p{L}])', 'iu').test(String(desc).split(/[.!?](\s|$)/)[0]);
  };
  W.nameDesc = (name, desc) => (!desc ? name : W.saysName(name, desc) ? desc : PLAIN.has(desc) ? name : name + ': ' + desc);
  const PLAIN = new Set(['A wall.', 'floor.']);   // what '#' and '.' say: a place's own tile made from one of them keeps it unless it's given its own ("a doorway: floor.")
  W.logOnce = (key, msg, cls) => {
    const now = performance.now();
    if (onceSeen[key] && now - onceSeen[key] < 4000) return;
    onceSeen[key] = now; W.log(msg, cls);
  };

  // ======================================================================
  // light + visibility per frame
  // ======================================================================
  function updateLos(z) {
    const key = z.player.x + ',' + z.player.y;
    if (z.losKey === key) return;
    z.losKey = key; z.los.fill(0);
    const c = z.fovCells(z.player.x, z.player.y, Math.min(W.LOS_RADIUS * z.scale, z.fogR || Infinity), true);   // z.fogR, set in play: fog, you see no further
    for (let k = 0; k < c.idx.length; k++) z.los[c.idx[k]] = 1;
    // def.thick [across, down]: where you see the edge of something you can't see through, you see that much of it behind the edge
    // too, so a bank of hedge looks like a bank and not like a line. Only cells that block sight themselves are ever added
    const T = z.def.thick; if (T) for (let k = 0; k < c.idx.length; k++) { const i = c.idx[k]; if (!z.opq[i]) continue; const x = i % z.w, y = (i - x) / z.w; for (let Y = Math.max(0, y - T[1]); Y <= Math.min(z.h - 1, y + T[1]); Y++) for (let X = Math.max(0, x - T[0]); X <= Math.min(z.w - 1, x + T[0]); X++) if (z.opq[Y * z.w + X]) z.los[Y * z.w + X] = 1; }
  }
  // z.dmap is for creatures that walk: up by the slopes. For one that `climbs`, where there is any height, a map without it
  const mapFor = (e, z) => {
    if (!z.hasUp || !(e.climbs || e.flies)) return z.dmap;
    const key = z.player.x + ',' + z.player.y, m = z._climbMap || (z._climbMap = { d: new Int16Array(z.w * z.h), key: '' });
    if (m.key !== key) { m.key = key; fillDmap(z, m.d, false); }
    return m.d;
  };
  // Breadth-first distance from the player over walkable tiles, eight-way (diagonals that don't cut a
  // corner), with static solid things as walls. Enemies
  // walk down this map to chase and up it to flee.
  const PATH_ENT = { swims: false };
  function updateDmap(z) {
    const key = z.player.x + ',' + z.player.y;
    if (z.dmapKey === key) return;
    z.dmapKey = key;
    fillDmap(z, z.dmap, z.hasUp);
  }
  function fillDmap(z, d, heights) {
    d.fill(-1);
    const w = z.w, h = z.h, far = 40 * z.scale, p = z.player;
    // each cell is asked once whether it is shut: 0 not asked, 1 open, 2 shut (a wall, or a static solid thing)
    const memo = z._shut || (z._shut = new Uint8Array(w * h)), q = z._dq || (z._dq = new Int32Array(w * h)); memo.fill(0);
    // static solid things (lamps, npcs, chests, closed doors) count as walls for pathing
    for (const e of z.entities) if (e.solid && !e.dead && e.kind !== 'enemy' && z.inside(e.x, e.y)) { d[e.y * w + e.x] = -2; memo[e.y * w + e.x] = 2; }
    const at = p.y * w + p.x; d[at] = 0; memo[at] = 0; q[0] = at;
    const open = (x, y, i) => (memo[i] || (memo[i] = z.tileSolid(x, y, PATH_ENT) ? 2 : 1)) === 1;
    for (let head = 0, tail = 1; head < tail; head++) {
      const i = q[head], dv = d[i] + 1; if (dv > far) break;
      const x = i % w, y = (i - x) / w;
      const N = y > 0 && open(x, y - 1, i - w), E = x < w - 1 && open(x + 1, y, i + 1), S = y < h - 1 && open(x, y + 1, i + w), O = x > 0 && open(x - 1, y, i - 1);
      for (let k = 0; k < 8; k++) {
        // no cutting corners: a diagonal needs both side cells open (walls and static solids)
        if (!(k === 0 ? N : k === 1 ? E : k === 2 ? S : k === 3 ? O : k === 4 ? N && E : k === 5 ? S && E : k === 6 ? S && O : N && O)) continue;
        const dx = DIRS8[k][0], dy = DIRS8[k][1], nx = x + dx, ny = y + dy, j = ny * w + nx;
        if (d[j] !== -1 || (k > 3 && !open(nx, ny, j))) continue;
        // a creature there comes this way: can it climb it?
        if (heights && (z.steep(nx, ny, x, y) || (k > 3 && (z.steep(nx, ny, x + dx, y) || z.steep(nx, ny, x, y + dy))))) continue;
        d[j] = dv; q[tail++] = j;
      }
    }
  }
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // Eight-way movement (owner asked for diagonals; creatures move diagonally too). Attacks stay
  // four-way: walking diagonally into a creature never hits it, and creatures hit only from a side.
  const DIRS8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  W.DIAG_STEP = () => Math.hypot(1, W.VERT_STEP);
  // step-time multiplier for a move of (dx, dy): sideways 1, up/down VERT_STEP, diagonal DIAG_STEP
  const stepMul = (dx, dy) => (dx && dy ? W.DIAG_STEP() : dy ? W.VERT_STEP : 1);
  W.stepMul = stepMul;

  // In cells of the current zone: (BASE_LIGHT + gear light + modLight - the `dark` status) x scale.
  W.playerLightRadius = () => {
    if (capped(W.zone)) { const c = heldLight(W.zone); return c ? c.radius : 0.5; }
    let r = W.BASE_LIGHT + (G.stats().light || 0) - W.status.darkness();
    const z = W.zone;
    if (z && z.lightMod) r += z.lightMod.add;
    return Math.max(0.5, r) * W.scale();
  };
  // zoneDef.lightCap (11-world-engine.md "A light cap"): nothing you own gives light but the undying candle. In your hand it
  // is what W.capLight(z) returns ({radius in cells, color, intensity, flicker, name}, or null: you light your own cell and
  // no more); set down it is an entity with `candle: true`. Every other light is seen but lights only the cell it is on,
  // unless it, or its light, says `ownLight: true` (then as usual). Lantern, lure, glint, flare, trail and afterglow are out.
  W.capLight = null;   // js/content/realm/core.js sets it
  const capped = (z) => !!(z && z.def.lightCap);
  W.lightCapped = capped;
  const heldLight = (z) => { const L = W.capLight && W.capLight(z); return L ? (L._c ? L : prepLight(L)) : null; };
  const capShines = (e) => !!(e.candle || e.ownLight || e.light.ownLight);
  const HANDS = ['lure', 'glint', 'ally'];   // kinds that are yours: no light at all under a cap
  // light on one cell only
  function addPoint(z, x, y, L, toEnv, toStatic) { if (z.inside(x, y)) addCells(z, { idx: [y * z.w + x], fall: [1] }, L, toEnv, 1, toStatic); }
  // Temporarily change the player's light radius (e.g. a boss swallows the light).
  W.modLight = (add, seconds) => { if (W.zone) W.zone.lightMod = { add, t: seconds }; };

  function addLight(z, x, y, L, toEnv, mul = 1, toStatic = false) {
    addCells(z, z.fovCells(x, y, L.radius), L, toEnv, mul, toStatic);
  }
  // Add light L over precomputed cells c = {idx, fall} (a fovCells result, or the flash's beam).
  function addCells(z, c, L, toEnv, mul = 1, toStatic = false) {
    const f = L.intensity * flick(L, z.t) * mul;
    const cr = L._c[0] * f, cg = L._c[1] * f, cb = L._c[2] * f, cm = Math.max(cr, cg, cb);
    const LR = z.LR, LG = z.LG, LB = z.LB, env = z.env;
    const st = L.stripe, sx = z.player ? z.player.x : 0, sy = z.player ? z.player.y : 0;
    for (let k = 0; k < c.idx.length; k++) {
      const i = c.idx[k], v = c.fall[k];
      if (st) {   // light through striped glass (W.lightStripe): two colours in slanting bars that turn slowly; as bright as plain
        const y = Math.floor(i / z.w), q = st[Math.floor(((i - y * z.w) - sx + (y - sy) * 2 + z.t * 2) / 6) & 1]; LR[i] += q[0] * f * v; LG[i] += q[1] * f * v; LB[i] += q[2] * f * v; if (toEnv) env[i] += cm * v; continue;
      }
      LR[i] += cr * v; LG[i] += cg * v; LB[i] += cb * v;
      if (toEnv) env[i] += cm * v;
      if (toStatic) { z.SR[i] += cr * v; z.SG[i] += cg * v; z.SB[i] += cb * v; }
    }
  }
  function playerLight() {
    // W.lightTint (js/content/twilight-tortoise.js): a colour you chose for your light, over the lantern's own, or null
    const lan = G.equipped('lantern'), tint = W.lightTint ? W.lightTint() : null, bars = W.lightStripe ? W.lightStripe() : null, key = (lan && lan.id) + '|' + tint + '|' + bars;
    return W._pl = W._pl && W._pl._for === key ? W._pl
      : Object.assign(prepLight({ radius: 1, color: tint || (lan && lan.lightColor) || (lan ? '#ffd59a' : '#f1e48a'), intensity: lan ? 1.6 : 1.5, flicker: 0.06 }), { _for: key, stripe: bars && bars.map((c) => rgb(c).map((n) => n / 255)) });
  }
  function computeLight(z) {
    z._litT = z.t;
    updateLos(z); updateDmap(z);   // cheap when the player has not moved
    z.LR.fill(0); z.LG.fill(0); z.LB.fill(0); z.env.fill(0); z.SR.fill(0); z.SG.fill(0); z.SB.fill(0);
    const cap = capped(z);
    // in a big zone a light too far off to touch anything you could see on the screen is left out
    const NX = Math.max(W.VIEW_W, 133) + 6, NY = Math.max(W.VIEW_H, 47) + 6, P = z.player, B = z.def.below && z.def.below.zone === z.id ? z.def.below : null;
    const from = B ? [0, 1, 2].map((n) => [P.x + n * (B.dx || 0), P.y + n * (B.dy || 0)]) : [[P.x, P.y]];   // the floors you see down to, too
    const far = z.big ? (x, y, L) => { const q = L.radius * 1.4 + 2; return from.every(([a, b]) => Math.abs(x - a) > NX + q || Math.abs(y - b) > NY + q); } : () => false;
    for (const tl of z._tileLights) if (far(tl.x, tl.y, tl.light)) continue; else if (cap && !tl.own) addPoint(z, tl.x, tl.y, tl.light, false, true); else addLight(z, tl.x, tl.y, tl.light, true, 1, true);
    for (const e of z.entities) {
      if (!e.light || e.dead) continue;
      if (e._sx === undefined) { e._sx = e.x; e._sy = e.y; }
      if (far(e.x, e.y, e.light)) continue;
      if (cap && !capShines(e)) { if (!HANDS.includes(e.kind)) addPoint(z, e.x, e.y, e.light, false, false); continue; }
      // light.noEnv: seen, but not lamplight (a thief's carry glow must not scare a light-averse thief off its own glow)
      addLight(z, e.x, e.y, e.light, !e.light.noEnv, 1, e.kind !== 'enemy' && e.x === e._sx && e.y === e._sy);
    }
    for (const p of z.projectiles) if (p.light) { if (cap && !p.ownLight && !p.light.ownLight) addPoint(z, p.x, p.y, p.light, false, false); else addLight(z, p.x, p.y, p.light, true); }
    // 'light' tells (H3): real light on their cells, env too
    for (const tg of z.telegraphs) {
      if (!tg.light) continue;
      const f = tg.light.intensity * (tg.ramp ? 0.4 + 0.6 * Math.min(1, tg.t / tg.delay) : 1), c = tg.light._c, cm = Math.max(c[0], c[1], c[2]) * f;
      for (const cell of tg.cells) { if (!z.inside(cell.x, cell.y)) continue; const i = cell.y * z.w + cell.x; z.LR[i] += c[0] * f; z.LG[i] += c[1] * f; z.LB[i] += c[2] * f; z.env[i] += cm; }
    }
    if (z.flash) {
      // a bright burst (FLASH_BURST s) and a soft afterglow fading over the flash's whole life, so the
      // player can see what the flash lit. The glow tops out at FLASH_GLOW, well below SHADOW_LIT,
      // so it is for seeing, not fighting: the burst alone does the combat work.
      flashCells(z);
      const t = z.flash.t, kb = Math.max(0, 1 - t / W.FLASH_BURST), kg = 1 - t / z.flash.life;
      addCells(z, z.flash, z.flash.light, true, Math.max(kb * kb * 1.9, z.flash.glow * Math.pow(kg, 1.5)));
    }
    // the flare (verb): every cell that was in sight when it went up, as bright as day; fades over its last second
    if (z.flare) addCells(z, z.flare, FLARE_LIGHT, true, Math.min(1, (z.flare.life - z.flare.t) / 1));
    // the crystal lamp's trail (`crystalkeep`): a faint glow where you walked, gone over its last half second
    if (z.trail && z.trail.size && !cap) {
      const c = TRAIL_C, w = z.w;
      for (const [i, left] of z.trail) {
        const v = W.TRAIL_LIGHT * Math.min(1, left / 0.5);
        z.LR[i] += c[0] * v; z.LG[i] += c[1] * v; z.LB[i] += c[2] * v; z.env[i] += v;
      }
    }
    // z.glow = { i: [cells], map: cell -> k, color: [r, g, b], bg, at(k) }: light on exactly these cells, at(k) bright, and
    // that x bg on the ground behind them (compose). Render only: not in env
    if (z.glow) { const g = z.glow, c = g.color; for (let k = 0; k < g.i.length; k++) { const i = g.i[k], v = g.at(k); z.LR[i] += c[0] * v; z.LG[i] += c[1] * v; z.LB[i] += c[2] * v; } }
    const PL = cap ? heldLight(z) || CAP_SELF : playerLight();
    if (!cap) PL.radius = Math.round(W.playerLightRadius() * 2) / 2;
    if (z.dying) { /* no light of your own */ } else if (PL === CAP_SELF) addPoint(z, z.player.x, z.player.y, PL, false, false); else addLight(z, z.player.x, z.player.y, PL, false);
    if (z.def.fronts) litFronts(z, z.def.fronts, NX, NY);
    updateSecrets(z, PL.radius);
  }
  // def.fronts (rows): a wall drawn from the front, several rows high, is lit all the way up by what lights its foot. Without it light stops at the first cell that blocks sight
  function litFronts(z, rows, nx, ny) {
    const w = z.w, x0 = Math.max(0, z.player.x - nx), x1 = Math.min(w - 1, z.player.x + nx), y0 = Math.max(rows, z.player.y - ny), y1 = Math.min(z.h - 2, z.player.y + ny);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (!z.opq[i] || z.opq[i + w]) continue; for (let k = 1; k <= rows; k++) { const j = i - k * w; if (!z.opq[j]) break; z.LR[j] = Math.max(z.LR[j], z.LR[i]); z.LG[j] = Math.max(z.LG[j], z.LG[i]); z.LB[j] = Math.max(z.LB[j], z.LB[i]); } }
  }
  const CAP_SELF = prepLight({ radius: 0.5, color: '#8f98b8', intensity: 0.5, flicker: 0 });   // under a light cap with empty hands: the cell you stand on
  const FLARE_LIGHT = prepLight({ radius: 1, color: '#ffffff', intensity: 1.2, flicker: 0 });
  const TRAIL_C = [0.62, 0.85, 1];   // crystal blue, max channel 1, so env gets TRAIL_LIGHT
  // Secrets (docs/wiki/32-gear.md, ability `reveal`): an entity with `secret: true` is hidden, and not solid,
  // except while a piece with `reveal` (Wen's goggles) is worn and it is in line of sight within your own
  // light radius. Then it is drawn, listed and bumpable like any other entity. Its spec's `solid` is kept
  // in e._secretSolid. (`hidden` alone is the engine's plain "not drawn" flag that other content uses for
  // triggers and creatures; goggles never touch those.)
  function updateSecrets(z, radius) {
    let can = null;
    for (const e of z.entities) {
      if (!e.secret || e.dead) continue;
      if (can === null) can = G.hasAbility('reveal') || W.looking();
      if (e._secretSolid === undefined) e._secretSolid = !!e.solid;
      const dx = e.x - z.player.x, dy = e.y - z.player.y;
      const show = can && !z.dying && z.inside(e.x, e.y) && z.los[e.y * z.w + e.x] === 1 && W.screenDist(dx, dy) <= radius;
      if (show === !e.hidden) continue;
      e.hidden = !show; e.solid = show && e._secretSolid;
      if (show && !e._secretSeen && !e.open) {   // not again for a cache you already emptied
        e._secretSeen = true;
        W.log(e.revealText || ('Through the ' + (G.hasAbility('reveal') ? 'goggles' : 'hag stone') + ' you spot ' + (e.name || 'something') + ' that you would never have seen.'), 'c-acc');
        console.log('[world] secret revealed', e.id, 'in', z.id);
      }
    }
  }

  // ======================================================================
  // input
  // ======================================================================
  W.held = new Map();   // dir key -> press order
  W.cd = { move: 0, attack: 0, flash: 0, spells: {}, verbs: {}, block: 0, ring: 0, wand: 0, lure: 0 };
  W.verbVisit = {};          // verb id -> true once a `perVisit` verb was used in this zone visit
  W.SIDE_KEYS = [];
  W.KEYS = {};               // more keys, from content: {letter: () => {}} (js/content/realm-brews.js)
  // W.pageKey(key, tab, words): a page with a key of its own. The key opens it, from the world or from another page, and the same key or
  // Escape goes back to where you were standing (the world, or the attic), as m does for the map. The tab bar shows the key.
  // `words`: a line on the side panel as well (a string, or z -> string or null)
  const PAGES = {}, TABKEY = W.TABKEY = { map: 'm' }; let place = 'outside', was = null; W.pageBack = {};   // tab -> f() that goes back a step inside the page and says whether it did
  G.on('tab', (id) => { if (id === 'outside' || id === 'jar') place = id; });
  W.pageKey = (key, tab, words) => {
    if (W.KEYS[key] || PAGES[key]) throw new Error('[world] the key ' + key + ' is taken, so ' + tab + ' can\'t have it');
    PAGES[key] = tab; TABKEY[tab] = key;
    W.KEYS[key] = () => { if (!G.tabUnlocked(tab)) return 0; W.held.clear(); console.log('[ui]', key, 'opens', tab); G.ui.switchTab(tab); return 0; };
    if (words) W.SIDE_KEYS.push((z) => { const w = G.tabUnlocked(tab) && (typeof words === 'function' ? words(z) : words); return w ? [key, w] : null; });
  };
  // taken: the world's own (wasd f h m c b e r q x, digits); the order book has o (works-book.js)
  for (const [k, tab] of [['j', 'jar'], ['i', 'satchel'], ['k', 'cauldron'], ['n', 'notes'], ['p', 'options']]) W.pageKey(k, tab);
  window.addEventListener('keydown', () => { was = G.state.tab; }, true);   // the press that opens a page must not shut it again
  document.addEventListener('keydown', (e) => {
    const at = G.state.tab, mine = TABKEY[at]; if (!mine || was !== at || e.defaultPrevented || e.repeat || typing(e) || e.metaKey || e.ctrlKey || e.altKey || G.ui.dialogOpen()) return;
    const k = e.key.toLowerCase(); let to = null;
    if (k === 'escape' && W.pageBack[at] && W.pageBack[at]()) return e.preventDefault();   // a page inside the page: back to that first
    if (at !== 'map' && (k === mine || k === 'escape')) to = place !== at ? place : 'outside';
    else if (PAGES[k] && PAGES[k] !== at && at !== 'cauldron') to = PAGES[k];   // on the cauldron's page the letters are what's on the shelf
    else if (k === 'm' && at !== 'map' && at !== 'cauldron' && G.tabUnlocked('map')) to = 'map';
    if (to && !G.tabUnlocked(to)) to = (k === 'escape' || k === mine) && G.tabUnlocked('jar') && at !== 'jar' ? 'jar' : null;
    if (to) { e.preventDefault(); console.log('[ui]', k, 'goes to', to); G.ui.switchTab(to); }
  });
  W.VERB_KEYS = ['5', '6', '7', '8', '9', '0'];   // spells keep 1-4
  const KEYDIR = {
    w: [0, -1], arrowup: [0, -1], up: [0, -1], s: [0, 1], arrowdown: [0, 1], down: [0, 1],
    a: [-1, 0], arrowleft: [-1, 0], left: [-1, 0], d: [1, 0], arrowright: [1, 0], right: [1, 0],
  };
  let pressSeq = 0;
  const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);
  const agentMode = () => !!(G.debug && G.debug.agentMode);
  // Capture phase on window: runs before ui.js's dialog key handler, so a Space that closes a
  // dialog is never also read as a flash.
  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    // Walking away ends a conversation (user report: dialogs "trap you" until clicked). A movement
    // key while the world's dialog is open closes it (see G.ui.walkAway) and the step goes ahead.
    // Up and down move the highlight in a picker or a sheet (shops, machines, lamps), so they don't walk away from one.
    if (G.ui.listOpen() && (k === 'arrowup' || k === 'arrowdown')) return;
    if (k in KEYDIR && !e.repeat && W.zone && W.visible && !W.frozen && G.ui.dialogOpen()) {
      if (!G.ui.dialogHears(e)) { e.preventDefault(); return; }   // it was down before the words came up
      if (G.ui.dialogAge() < 500) { e.preventDefault(); return; }   // it came up while you were running: a step already on its way must not shut it unread
      if (!G.ui.walkAway()) { e.preventDefault(); return; } // its onDone opened another dialog
    }
    if (!W.isActive()) return;
    if (!(k in KEYDIR) && !['f', ' ', 'h', 'm', '1', '2', '3', '4'].includes(k) && !W.VERB_KEYS.includes(k) && !W.KEYS[k]) return;
    e.preventDefault();
    if (k === 'm') { if (!e.repeat && G.worldmap) { W.held.clear(); G.worldmap.openFromWorld(); } e.stopImmediatePropagation(); return; }   // the world map (js/scenes/worldmap.js); m there comes back
    if (agentMode()) {
      if (e.repeat) return;
      if (G.debug.act) G.debug.act(k); else W.agentStep(k);
      return;
    }
    if (k in KEYDIR) {
      // auto-repeat of a key held through a dialog does not count as a new press
      if (!W.held.has(k) && !e.repeat) {
        W.held.set(k, ++pressSeq);
        // a tap during the move cooldown is buffered, so quick taps never get lost
        // (sliding, slideFrame reads the key at the next cell: a tap toward a wall doesn't stop you)
        if (W.cd.move <= 0.04 && !(W.zone && W.zone.sliding)) { W.cd.move = 0; W.queued = null; stepHeld(); } else { W.queued = KEYDIR[k]; W.queuedPress = pressSeq; }
      }
      return;
    }
    if (!e.repeat) doAction(k);
  }, true);
  window.addEventListener('keyup', (e) => { W.held.delete(e.key.toLowerCase()); });
  window.addEventListener('blur', () => W.held.clear());

  // Perform a non-movement action key. Returns seconds the action "costs" (for agent mode).
  function doAction(k) {
    if (k === 'f' || k === ' ') return W.flash() ? 0.25 : 0;
    if (k === 'h') { W.healBest(); return W._eat ? W._eat.t : 0.25; }   // eating in a fight: its EAT_TIME passes
    if (/^[1-4]$/.test(k)) return W.castSlot(+k) ? 0.25 : 0;
    if (W.VERB_KEYS.includes(k)) return W.useVerb(k) ? 0.25 : 0;
    if (W.KEYS[k]) { const n = W.KEYS[k](); return typeof n === 'number' ? n : 0; }   // seconds it took, if it says
    return 0;
  }
  // The held keys give a direction: the most recently pressed horizontal key and the most recently
  // pressed vertical key, so holding two (W+D) walks diagonally.
  function heldDir() {
    let hx = 0, hs = -1, vy = 0, vs = -1;
    for (const [k, s] of W.held) {
      const [dx, dy] = KEYDIR[k];
      if (dx && s > hs) { hs = s; hx = dx; }
      if (dy && s > vs) { vs = s; vy = dy; }
    }
    return [hx, vy, hs, vs];
  }
  function stepHeld() {
    const [hx, vy, hs, vs] = heldDir();
    if (!hx && !vy) return 0;
    W._press = Math.max(hs, vs);   // which key press this step belongs to (one bump per press, see W.move)
    if (!hx || !vy) return W.move(hx, vy);
    { const z = W.zone, p = z.player;   // on to, or on, ice you can't turn on: one way or the other, the newer key first
      if (slipFixed(z) || slipFixed(z, p.x + hx, p.y + vy)) { const [a, b] = hs > vs ? [[hx, 0], [0, vy]] : [[0, vy], [hx, 0]]; return W.canWalk(a[0], a[1]) || !W.canWalk(b[0], b[1]) ? W.move(a[0], a[1]) : W.move(b[0], b[1]); } }
    if (W.canWalk(hx, vy)) return W.move(hx, vy);
    // the diagonal is shut (a wall, a corner, a creature, a person): slide along whichever side is
    // open, the newer key first; if neither is, that key bumps or attacks as a straight move would
    const sides = hs > vs ? [[hx, 0], [0, vy]] : [[0, vy], [hx, 0]];
    for (const [dx, dy] of sides) if (W.canWalk(dx, dy) || W.enemyAt(dx, dy)) return W.move(dx, dy);
    return W.move(sides[0][0], sides[0][1]);
  }
  W.stepHeld = stepHeld;   // the held-keys step (tools/playtest.js 'diagonal' drives it directly)
  // Can the player step by (dx, dy) without bumping anything? A diagonal also needs both side cells
  // free of walls and solid things (no cutting corners).
  W.canWalk = (dx, dy) => {
    const z = W.zone; if (!z) return false;
    const p = z.player;
    const open = (x, y) => z.inside(x, y) && !z.tileSolid(x, y) && !z.steep(p.x, p.y, x, y) && !z.entityAt(x, y, (e) => e.solid && e.kind !== 'enemy');
    if (!open(p.x + dx, p.y + dy) || z.entityAt(p.x + dx, p.y + dy, (e) => e.solid)) return false;
    return !(dx && dy) || (open(p.x + dx, p.y) && open(p.x, p.y + dy));
  };
  W.enemyAt = (dx, dy) => { const z = W.zone, p = z.player; return !!z.entityAt(p.x + dx, p.y + dy, (e) => e.solid && e.kind === 'enemy'); };

  // ======================================================================
  // player actions
  // ======================================================================
  // a step on a scale-S grid covers 1/S of the world distance, so it takes 1/S of the time
  const stepTime = (dy = 0, dx = 0) => W.STEP_TIME / Math.max(0.2, G.stats().speed || 1) / W.scale() * stepMul(dx, dy);
  // x every worn piece's `attackMul` (a slow heavy weapon; validated by G.checkAttackMul in player.js)
  const attackMul = () => { let m = 1; for (const sl in G.state.equip) { const id = G.state.equip[sl], d = id && G.data.items[id]; if (d && d.attackMul != null) { G.checkAttackMul(id, d); m *= d.attackMul; } } return m; };
  const attackTime = () => W.ATTACK_TIME / Math.max(0.2, G.stats().speed || 1) * G.tune('attackTime', (G.hasAbility('quickhands') ? W.QUICK_HANDS : 1) * attackMul());
  W.attackTime = attackTime;   // tools/playtest.js 'gear' reads it
  // ---- sliding (11-world-engine.md "Ground") ----
  // A step on to a `slip: true` tile goes on the way you were going until something solid stops you, you turn (not where
  // slipTurn is false, on the tile or the zone def), or you stand on ground that isn't slippery. z.sliding = {dx, dy, x, y
  // (where it last put you), cells, left} or null. Anything else that moves you (a grab, a teleport, a carry) ends it; a
  // knock shifts it over and it goes on.
  W.SLIP = 0.75;   // a slide's seconds a cell as a share of your walking step, for a tile that gives no slipEvery
  const slipTime = (t, dx, dy) => (t.slipEvery ? t.slipEvery * stepMul(dx, dy) : stepTime(dy, dx) * W.SLIP);
  // ice you can't turn on (and it is four-way: with two keys held you take one of them, so its rooms can be worked out)
  const slipFixed = (z, x = z.player.x, y = z.player.y) => { const t = z.tileAt(x, y); return !!t.slip && (t.slipTurn == null ? z.def.slipTurn : t.slipTurn) === false; };
  // Arrive at (x, y) by a step or a leap in direction (dx, dy), sliding if it is slippery or you already were. z.sliding is
  // set before the cell's onStep runs, so what onStep does to it holds: W.slideStop, W.slide (a tile that turns you), a knock.
  function arriveSliding(z, dx, dy, x, y) {
    const was = z.sliding, slip = z.tileAt(x, y).slip, p = z.player;
    if (!was && !slip) return arrive(z, x, y);
    if (dx && dy && slipFixed(z, x, y)) dy = 0;
    const s = z.sliding = { dx, dy, x, y, cells: was ? was.cells + 1 : 1, left: was && was.left != null ? was.left - 1 : null };
    arrive(z, x, y);
    if (z.sliding !== s) return;   // onStep ended it, turned it, or took you out of the zone
    if (z.dying || W.zone !== z || p.x !== s.x || p.y !== s.y || !z.tileAt(s.x, s.y).slip || s.left === 0) slideEnd(z, null);
  }
  function slideEnd(z, into) { const s = z.sliding; z.sliding = null; if (s) G.emit('slideEnd', z, { dx: s.dx, dy: s.dy, cells: s.cells, into }); }
  // Start one by hand (thrown on to the ice, a shove): opts.cells caps how far it goes. False on ground that isn't slippery.
  W.slide = (z, dx, dy, opts = {}) => {
    dx = Math.sign(dx || 0); dy = Math.sign(dy || 0); if (!dx && !dy) throw new Error('[world] W.slide needs a direction');
    if (z.dying || !z.tileAt(z.player.x, z.player.y).slip) return false;
    if (dx && dy && slipFixed(z)) dy = 0;
    z.sliding = { dx, dy, x: z.player.x, y: z.player.y, cells: z.sliding ? z.sliding.cells : 0, left: opts.cells > 0 ? Math.round(opts.cells) : null };
    return true;
  };
  W.slideStop = (z) => slideEnd(z || W.zone, null);
  // One step of a slide, if it is time for one. The held keys are read here, for turning.
  function slideFrame(z) {
    const s = z.sliding, p = z.player;
    if (p.x !== s.x || p.y !== s.y || ST.held) return slideEnd(z, null);
    if (W.cd.move > 0) return;
    if (!agentMode() && !slipFixed(z) && !ST.down && (W.held.size || W.queued)) {
      // a key held is the way you go, if you can go there. One that only leads into a wall doesn't stop you
      const q = W.held.size ? heldDir() : W.queued, qx = q[0], qy = q[1], diag = qx && qy;
      const goes = W.canWalk(qx, qy) || (diag && (W.canWalk(qx, 0) || W.canWalk(0, qy))) || (!diag && W.enemyAt(qx, qy));
      if ((qx || qy) && (goes || (qx === s.dx && qy === s.dy))) {
        W.queued = null; if (W.held.size) stepHeld(); else { W._press = W.queuedPress; W.move(qx, qy); }
        if (W.zone === z && z.sliding === s) slideEnd(z, 'solid');   // a blow or a bump, not a step
        return;
      }
    }
    W.queued = null;
    let dx = s.dx, dy = s.dy;
    if (!W.canWalk(dx, dy)) {
      if (dx && dy && W.canWalk(dx, 0)) dy = 0; else if (dx && dy && W.canWalk(0, dy)) dx = 0;   // at an angle against a wall: on along it
      else return slideEnd(z, 'solid');
    }
    walkTo(z, dx, dy);
  }
  // the step itself, on foot or sliding: glide there over exactly its time, and what stands there happens
  function walkTo(z, dx, dy) {
    const p = z.player, nx = p.x + dx, ny = p.y + dy, on = z.tileAt(p.x, p.y), secs = on.slip ? slipTime(on, dx, dy) : stepTime(dy, dx);
    // a held key: the previous step's cooldown ran out partway through the last frame; carry that
    // overshoot (at most one frame's worth) so steps chain at an even pace
    const carried = W.cd.move < 0 && W.cd.move > -0.05 ? -W.cd.move : 0;
    p.dx = dx; p.dy = dy;
    W.glideTo(z, nx, ny, secs, carried);
    W.cd.move = secs - carried;
    arriveSliding(z, dx, dy, nx, ny);
  }
  // Try to move the player one cell (or bump what is there). Returns seconds spent.
  W.move = (dx, dy) => {
    const z = W.zone; if (!z || z.dying) return 0;
    if (z.def.walk) return z.def.walk(z, dx, dy);   // a zone with its own movement (docs/wiki/11, "A zone that moves and draws itself")
    const p = z.player;
    if (z.sliding && slipFixed(z)) return 0;   // no turning on this ice until you stop
    if (ST.down) { W.logOnce('status:down', 'You\'re still getting up.', 'muted'); return 0; }   // H5 `down`: no actions
    // H4: held, a press works at the hold (unless it is a blow the hold allows)
    if (ST.held && heldPress(z, p.x + dx, p.y + dy)) { p.dx = dx; p.dy = dy; W.cd.move = stepTime(dy); return W.cd.move; }
    // diagonals only walk (attacks and bumps are four-way): stepHeld checks W.canWalk first
    if (dx && dy && !W.canWalk(dx, dy)) return 0;
    p.dx = dx; p.dy = dy;
    const nx = p.x + dx, ny = p.y + dy;
    const ent = z.entityAt(nx, ny, (e) => e.solid);
    if (ent) {
      if (ent.kind === 'enemy') {
        if (W.cd.attack > 0) return 0;
        if (W._eat) { W.logOnce('status:eating', 'You\'re still eating.', 'muted'); return 0; }
        W.attack(ent, { x: nx, y: ny });
        W.cd.attack = attackTime(); W.cd.move = Math.max(W.cd.move, W.cd.attack * G.tune('attackRoot', 0.6));
        return W.cd.attack;
      }
      W.cd.move = stepTime(dy) * 1.6;
      // one bump per key press: holding a direction against a wheel, a door or a person used to
      // repeat the action every step (owner playtest: a sluice wheel spun 'crazy fast'). Enemies still
      // take repeated blows from a held key.
      if (W._press != null && W._lastBump && W._lastBump.ent === ent && W._lastBump.press === W._press) return stepTime(dy);
      W._lastBump = { ent, press: W._press };
      bump(ent, z);
      return stepTime(dy);
    }
    // H2: a reflectable projectile coming at you along this line, within W.REFLECT: the press is a swing that turns it back
    const rq = !(dx && dy) && !W._eat ? reflectTarget(z, p, dx, dy) : null;
    if (rq) {
      if (W.cd.attack > 0) return 0;
      reflectProjectile(z, rq, 'blow');
      W.cd.attack = attackTime(); W.cd.move = Math.max(W.cd.move, W.cd.attack * G.tune('attackRoot', 0.6));
      return W.cd.attack;
    }
    // reach (the boathook): a creature further along the facing, with nothing solid between, is hit from
    // here instead of stepping. Four-way only, like every attack.
    // `line` (Tansy's line) does the same from much further, but never at something in the air
    let far = !(dx && dy) && !W._eat && (G.hasAbility('reach') || G.hasAbility('line')) ? reachTarget(z, p, dx, dy) : null;
    if (far && far.e.flies && !far.e.grounded && !G.hasAbility('reach')) far = null;
    if (far && ((W.cantReach && W.cantReach(far.e)) || !W.reaches(z, far.e, far.at, true))) far = null;   // it would slide off: walk instead
    if (far) {
      if (W.cd.attack > 0) return 0;
      W.attack(far.e, far.at, { reach: true });
      W.cd.attack = attackTime(); W.cd.move = Math.max(W.cd.move, W.cd.attack * G.tune('attackRoot', 0.6));
      return W.cd.attack;
    }
    if (!z.inside(nx, ny) || z.tileSolid(nx, ny) || z.steep(p.x, p.y, nx, ny)) {
      const t = z.tileAt(nx, ny);
      W.cd.move = stepTime(dy) * 1.6;
      if (t.onBump) G.ui.talk(z.id + ':' + (t.id || t.name), () => t.onBump(z, nx, ny));
      // say what stopped you (playtests walked into dark trees and walls with no feedback at all)
      else if (t.once && (z._said = z._said || {})[t.name]) { /* a tile you brush against all day (`once: true`) says what it is once a visit */ }
      else if (t.desc && z.inside(nx, ny) && !G.inCombat) (z._said = z._said || {})[t.name] = true, W.logOnce('wall:' + t.name, W.nameDesc(t.name, W.txt(t.desc, t)), 'muted');
      return stepTime(dy);
    }
    walkTo(z, dx, dy);
    return W.cd.move;
  };
  // The player comes to stand on (x, y) by walking or vaulting: the tile's and non-solid entities' onStep run.
  function arrive(z, x, y) {
    const p = z.player;
    p.x = x; p.y = y;
    G.state.pos = { x, y };
    W._stillT = 0;
    if (G.hasAbility('crystalkeep')) markTrail(z, x, y);
    const t = z.tileAt(x, y);
    if (t.onStep) t.onStep(z, x, y);
    for (const e of z.entitiesAt(x, y)) {
      if (W.zone !== z) break;
      if (e.solid) continue;
      const fn = e.onStep || (W.kinds[e.kind].onStep);
      if (fn) fn(e, z);
    }
    if (W.zone === z) { updateLos(z); updateDmap(z); G.emit('step', z, x, y); }
  }
  // crystalkeep (the crystal lamp): the floor within TRAIL_RADIUS of where you walked keeps TRAIL_LIGHT for TRAIL_LIFE s
  function markTrail(z, x, y) {
    const tr = z.trail || (z.trail = new Map()), R = W.TRAIL_RADIUS * z.scale, rx = Math.ceil(R * Math.sqrt(W.CELL_ASPECT)), ry = Math.ceil(R);
    for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
      const X = x + dx, Y = y + dy;
      if (!z.inside(X, Y) || z.opaqueAt(X, Y) || W.screenDist(dx, dy) > R) continue;
      tr.set(Y * z.w + X, W.TRAIL_LIFE);
    }
  }
  // The first visible, solid, not hidden creature 2..W.S(W.REACH) cells from p along (dx, dy), or null.
  // The adjacent cell is already known to hold no solid entity. The blow's line stops where a projectile's
  // would (walls and other opaque solid tiles, solid opaque entities, solid non-creature entities), so it
  // reaches over water and low rocks but not through walls or doors. Returns {e, at}.
  W.LINE_REACH = 6;   // units: 18 cells across at scale 3, half as many up and down (as far to look at)
  function reachTarget(z, p, dx, dy) {
    const n = Math.round(W.S(G.hasAbility('line') ? W.LINE_REACH : W.REACH) / (dy && G.hasAbility('line') ? W.CELL_ASPECT : 1));
    for (let i = 1; i <= n; i++) {
      const x = p.x + dx * i, y = p.y + dy * i;
      if (!z.inside(x, y) || (z.opaqueAt(x, y) && z.tileSolid(x, y, PATH_ENT))) return null;
      const e = i > 1 && z.entityAt(x, y, (q) => q.solid && q.kind === 'enemy' && !q.hidden);
      if (e) return z.canSee(x, y) ? { e, at: { x, y } } : null;
      if (z.entityAt(x, y, (q) => q.solid && (q.opaque || q.kind !== 'enemy'))) return null;
    }
    return null;
  }
  function bump(ent, z) {
    const fn = ent.onBump || W.kinds[ent.kind].onBump;
    if (fn) G.ui.talk(z.id + ':' + ent.id + (ent.who ? ':' + ent.who : ''), () => fn(ent, z));   // so that a talk you walk out of goes on next time
    else if (ent.desc && !ent.hidden) W.logOnce('bump:' + ent.id, W.txt(ent.desc, ent));
  }
  // What bumping (or stepping on) this entity does, as a short verb for the 'nearby' list, or null if
  // it is scenery (only describes itself) or an enemy. Order: the entity's own `verb` (string, fn, or
  // null to opt out), then its kind's `verb(e, z)`, then 'use' for anything with its own onBump/talk or
  // a custom kind with onBump/onStep. See 11-world-engine.md "Interactables".
  W.verbOf = (e, z) => {
    if (e.dead || e.hidden || e.kind === 'enemy') return null;
    if ('verb' in e) return W.txt(e.verb, e, z) || null;
    const k = W.kinds[e.kind];
    if (k.verb) return k.verb(e, z) || null;
    if (e.onBump || e.talk || (k.onBump && e.kind !== 'thing') || k.onStep) return 'use';
    return null;
  };
  // Interactables within W.NEAR_DIST (king's moves) of the player that the player can see, nearest
  // first: [{e, verb, d}]. Footprint sprites count from their nearest cell.
  W.nearby = (z) => {
    z = z || W.zone; if (!z) return [];
    const px = z.player.x, py = z.player.y, out = [];
    for (const e of z.entities) {
      if (e.dead || e.hidden || e.kind === 'enemy') continue;
      const cells = e.sprite && e.footprint ? W.spriteCells(e) : [{ x: e.x, y: e.y }];
      let d = 99, seen = false;
      for (const c of cells) { const dd = Math.max(Math.abs(c.x - px), Math.abs(c.y - py)); if (dd < d) d = dd; if (z.canSee(c.x, c.y)) seen = true; }
      if (d > W.S(W.NEAR_DIST) || !seen) continue;
      const verb = W.verbOf(e, z); if (verb) out.push({ e, verb, d });
    }
    out.sort((a, b) => a.d - b.d);
    // one line per thing: a wide exit or a big object is often several entities with the same name and
    // verb (the nearest one is kept); they still all get the highlight via W._near below
    const seenNV = new Set();
    for (const n of out) { const k = (n.e.name || n.e.kind) + '|' + n.verb; n.dup = seenNV.has(k); seenNV.add(k); }
    // a zone can add hints for things that are not entities (e.g. the lake: 'the water: fish'):
    // zoneDef.nearbyHints(z) -> [{name, verb}]. They are listed first and get no highlight.
    if (z.def.nearbyHints) for (const h of z.def.nearbyHints(z) || []) out.unshift({ e: { name: h.name, x: px, y: py }, verb: h.verb, d: 0, hint: true });
    return out;
  };

  // Player melee. damage = max(1, atk - def) * rand(0.85, 1.15); crit doubles; then the gear abilities
  // woodsman (x W.WOODSMAN on `e.helpless`) and stonebreak (x W.STONEBREAK on `e.stone`); then the
  // 'meleeHit' event: listeners get info = {e, z, amount, crit, at, reach, src: 'melee'} and may change
  // info.amount (content scaling a blow); 0 or less means the blow does nothing (no float, no damage).
  // opts.reach: the blow came by the `reach` ability from more than one cell away.
  W.attack = (e, at, opts = {}) => {
    const st = G.stats(), z = W.zone;
    // H8: a flier is up out of reach until it comes down (content sets e.grounded while it is)
    if (e.flies && !e.grounded) {
      ringSwing(z);
      z.float(e.x, e.y, '~', '#8c86a8', 0.5);
      W.logOnce('flier:' + e.enemy, W.theName(e.name) + ' is up out of reach.', 'muted');
      return 0;
    }
    if (!W.reaches(z, e, at || e, true)) {   // it stands higher or lower than you
      const q = at || e; ringSwing(z); z.float(e.x, e.y, '~', '#8c86a8', 0.5);
      W.logOnce('height:' + e.enemy, W.theName(e.name) + (z.up(q.x, q.y) > z.up(z.player.x, z.player.y) ? ' is up out of reach.' : ' is too far down to reach.'), 'muted');
      return 0;
    }
    let dmg = Math.max(1, st.atk - (e.def || 0)) * G.rand(0.85, 1.15);
    const crit = Math.random() < W.BASE_CRIT + (st.crit || 0);
    if (crit) dmg *= 2;
    if (e.helpless && G.hasAbility('woodsman')) { dmg *= W.WOODSMAN; gearLogOnce(e, 'woodsman', 'blow x' + W.WOODSMAN + ' while helpless (' + e.helpless + ')'); }
    if (e.stone && G.hasAbility('stonebreak')) { dmg *= W.STONEBREAK; gearLogOnce(e, 'stonebreak', 'blow x' + W.STONEBREAK + ' on stone'); }
    if (opts.reach) gearLogOnce(e, 'reach', 'blow from ' + (Math.abs(at.x - z.player.x) + Math.abs(at.y - z.player.y)) + ' cells');
    const info = { e, z, amount: Math.max(1, Math.round(dmg)), crit, at, reach: !!opts.reach, src: 'melee' };
    G.emit('meleeHit', info);
    ringSwing(z);   // the hand bell rings as you swing, whether or not the blow lands
    if (!(info.amount > 0)) return 0;
    e.took = 0; const dealt = W.damageEnemy(e, info.amount, { src: 'melee', crit, at, reach: !!opts.reach });
    // a blow that landed, for grafts and gear. e.took: what content that keeps its own count (a naga's ring) says it did
    if (dealt > 0 || e.took > 0) G.emit('meleeDealt', { e, z, dealt: dealt || e.took, crit, at, reach: !!opts.reach });
    if (dealt > 0) {
      // stagger (the signet ring): a good hit dazes an ordinary creature
      if (crit && !e.dead && !e.boss && G.hasAbility('stagger')) { daze(e, W.STAGGER_DAZE); gearLogOnce(e, 'stagger', 'crit dazes ' + W.STAGGER_DAZE + ' s'); }
      // leech (the drowned ring): heal a share of every blow that lands; fractions carry over between blows
      if (G.hasAbility('leech')) {
        const c = G.count('leechCarry') + dealt * W.LEECH, n = Math.floor(c + 1e-9);   // 1e-9: 0.3 x 10 adds up to 2.9999...
        G.state.counters.leechCarry = Math.max(0, c - n);
        if (n > 0 && G.state.hp < G.stats().maxHp) { G.heal(n); z.float(z.player.x, z.player.y, '+' + n, '#8ab17d', 0.6); }
      }
    }
    return dealt;
  };
  // Daze an ordinary creature for `secs` (at least: an existing longer stun is kept), with a '?' float.
  function daze(e, secs, glyph = '?') {
    e.stun = Math.max(e.stun || 0, secs); e.engaged = true;
    if (W.zone) W.zone.float(e.x, e.y, glyph, '#cfd8ff', 0.6);
  }
  W.daze = daze;
  // ring (the ringers' hand bell): at most every RING_EVERY s, a swing dazes ordinary creatures within RING_RANGE
  function ringSwing(z) {
    if (W.cd.ring > 0 || z.def.underwater || !G.hasAbility('ring')) return;
    W.cd.ring = W.RING_EVERY;
    const secs = W.RING_DAZE * (G.hasAbility('ringlong') ? W.RING_LONG : 1), R = W.S(W.RING_RANGE), p = z.player;
    let n = 0;
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.dead || e.boss || e.hidden) continue;
      if (W.screenDist(e.x - p.x, e.y - p.y) > R) continue;
      daze(e, secs, '♪'); n++;
    }
    z.float(p.x, p.y, '♪', '#f4d35e', 0.7); G.emit('ring', z, secs, R);
    W.log('The hand bell rings' + (n ? ', and ' + (n === 1 ? 'something nearby flinches.' : n + ' creatures nearby flinch.') : '.'), 'c-acc');
    console.log('[gear] ring: dazed', n, 'for', secs, 's in', z.id);
  }
  // One console line per creature per ability, so the play log shows a piece's effect without a line per blow.
  function gearLogOnce(e, ability, what) {
    const seen = e._gearLogged || (e._gearLogged = {});
    if (seen[ability]) return;
    seen[ability] = true;
    console.log('[gear]', ability + ':', what, 'on', e.enemy, e.id || '', 'in', W.zone && W.zone.id);
  }

  // Damage an enemy. opts: {src: 'melee'|'flash'|'spell'|..., crit, pierce (ignore shadow immunity)}.
  // Returns damage dealt (0 if immune).
  // items that change what a blow does by where the creature stands: content pushes f(e, opts, zone) -> a multiplier
  // (the foreman's long taper, js/content/works-bag.js). After onDamage, so a blow that was let through stays let through.
  W.BLOW_MULS = [];
  W.damageEnemy = (e, amount, opts = {}) => {
    const z = W.zone; if (!z || e.dead) return 0;
    e.engaged = true; e.angry = 4; z.combatT = 4;
    if (e.shadow && !opts.pierce && opts.src !== 'flash' && z.lightAt(e.x, e.y) < W.SHADOW_LIT) {
      z.float(e.x, e.y, '~', '#8c86a8', 0.6);
      W.logOnce('immune:' + e.enemy, 'Your blow passes straight through the ' + e.name + '. It needs more light.', 'muted');
      return 0;
    }
    // e.onDamage(e, amount, opts, zone) may change the amount (return a number; <= 0 = no effect).
    // opts.at is the cell that was hit ({x, y}) for melee and projectiles.
    if (e.onDamage) { const r = e.onDamage(e, amount, opts, z); if (r != null) amount = r; if (!(amount > 0)) return 0; }
    const spared = e.rlBoss && e.onDamage && amount < e.hp;
    for (const f of W.BLOW_MULS) amount *= f(e, opts, z);
    amount = Math.max(1, Math.round(amount));
    // a realm boss (RL.fight sets rlBoss) whose own onDamage left it standing isn't killed by what multiplies the blow afterwards:
    // it would be gone from the room without its ending, and the win with it. The next blow asks its onDamage again
    if (spared && amount >= e.hp) { amount = Math.max(0, e.hp - 1); if (!amount) return 0; }
    e.hp -= amount; e.hitT = 0.14; G.emit('enemyHurt', e, amount, opts, z);
    z.float(e.x, e.y, opts.crit ? amount + '!' : amount, opts.crit ? '#fff2a8' : '#f4d35e', opts.crit ? 0.8 : 0.55);
    if (opts.crit) W.log('You land a good hit on ' + W.theName(e.name).replace(/^The /, 'the ') + '.', 'c-ff');
    checkPhases(e, z);
    if (e.hp <= 0) killEnemy(e, z);
    return amount;
  };
  function checkPhases(e, z) {
    if (!e.phases) return;
    while (e.phase < e.phases.length && e.hp / e.maxHp <= e.phases[e.phase].at) {
      const ph = e.phases[e.phase++];
      for (const k in ph) if (k !== 'at' && k !== 'onEnter' && k !== 'text') e[k] = SCALED_STATS.includes(k) ? ph[k] * (e._S || 1) : ph[k];
      if (ph.color) e._rgb = rgb(ph.color);
      if (ph.light) e.light = prepLight(scaleLight(ph.light, e._S || 1));
      if (ph.text) W.log(ph.text, 'c-bad');
      if (ph.onEnter) ph.onEnter(e, z);
      console.log('[world] boss', e.enemy, 'phase', e.phase);
    }
  }
  function killEnemy(e, z) {
    if (e._blink && e._blink.glow) z.remove(e._blink.glow);
    e.dead = true; e.hp = 0;
    z.remove(e);
    if (e.carrying) W.dropCarried(e, z);   // H6: what it stole falls where it dies
    const def = G.data.enemies[e.enemy];
    if (e.unique) rec(z, 'dead')[e.id] = true;
    G.addCount('kills.' + e.enemy);
    z.float(e.x, e.y, 'x', '#8a8070', 0.7, true);
    // say plainly that it died (playtests read 'stops.' / 'gives up.' as the creature giving up the chase)
    W.log(e.deathText || (W.theName(e.name) + ' ' + G.pick(['dies.', 'is dead.', 'falls and doesn\'t get up.', 'goes still for good.'])), 'c-good');
    const dr = e.drops || {};
    if (dr.fireflies) {
      const n = G.income.pay(Array.isArray(dr.fireflies) ? G.irand(dr.fireflies[0], dr.fireflies[1]) : dr.fireflies);
      if (n > 0) { G.gain(n); z.float(e.x, e.y, '+' + G.fmt(n), '#f4d35e', 1.2); W.log('+' + G.fmt(n) + ' ' + G.pl(n, 'firefly', 'fireflies') + ' drift out of it and into the jar.', 'c-ff'); }
    }
    // lucky (the lucky float): chances below 1 are W.LUCKY x as likely, capped at 1
    const lucky = G.hasAbility('lucky');
    for (const it of dr.items || []) {
      const base = it.chance == null ? 1 : it.chance, chance = lucky ? Math.min(1, base * W.LUCKY) : base, roll = Math.random();
      if (roll >= chance) continue;
      if (roll >= base) console.log('[gear] lucky: ' + e.enemy + ' dropped ' + it.id + ' (chance ' + base + ' -> ' + chance + ')');
      G.give(it.id, it.q || 1);
    }
    console.log('[world] killed', e.enemy, e.id, 'in', z.id);
    if (e.onDeath) e.onDeath(e, z);
    else if (def && def.onDeath) def.onDeath(e, z);
    G.emit('kill', e, z);
  }

  // Damage the player (already after defense). Listeners of 'playerHurt' may lower info.amount
  // (shields, wards). src is a short description for the log.
  // opts.hit: true for a blow from a creature (melee, a creature's projectile, a zone's creature `hurt`): only
  // hits can be blocked (the pot lid); hazards (water, cold, gas, falls) pass no opts. opts.by: the creature.
  // What a hit does besides hp (H10, docs/wiki/52-enemy-behaviour.md 2c), only if some damage gets through:
  // opts.knock {dx, dy, n}: W.knock (x G.knockScale()); opts.down (s): status `down` x G.knockScale() (a blow
  // that knocks you over; nodding off is W.status.add); opts.dark {n, s}: status `dark`. A hit spoils a bite you
  // are eating in a fight.
  W.hurtPlayer = (amount, src, opts) => {
    const z = W.zone; if (!z || z.dying) return 0;
    const info = { amount: Math.max(0, Math.round(amount)), src, hit: !!(opts && opts.hit), by: (opts && opts.by) || null };
    G.emit('playerHurt', info);
    if (info.amount <= 0 || (G.market && G.market.safe(z))) { z.float(z.player.x, z.player.y, '0', '#9ad1ff', 0.6); return 0; }   // safe: the moment after the lucky knot
    G.state.hp -= info.amount;
    z.combatT = 4; W.hurtT = 0.18;
    z.float(z.player.x, z.player.y, '-' + info.amount, '#ff7a5c', 0.6);
    // say what hit you (at most once a second per source), so damage from things in the dark is explained
    if (src) { const k = '_hurtLog_' + src; if (!(z[k] > z.t - 1)) { z[k] = z.t; W.log('-' + info.amount + ' hp: ' + src + '.', 'c-bad'); } }
    if (G.state.hp <= 0 && !(G.market && G.market.saved(z))) { G.state.hp = 0; die(z, src); return info.amount; }
    if (info.hit && W._eat) {
      const d = G.data.items[W._eat.id]; W._eat = null;
      W.log('The blow stops you eating. You still have ' + lowerName(d ? d.name : 'it') + '.', 'c-bad');
      console.log('[world] eating interrupted by', src);
    }
    if (opts && opts.knock && !info.rooted) W.knock(opts.knock.dx, opts.knock.dy, opts.knock.n);
    if (opts && opts.down > 0) { const s = G.tune('downTime', opts.down * G.knockScale()); if (s > 0) W.status.add('down', { s }); else console.log('[gear] brass: knock-down stopped'); }
    if (opts && opts.dark) W.status.add('dark', opts.dark);
    return info.amount;
  };
  // Armour (docs/wiki/33-items-v2.md 1b): flat subtraction with a floor. A hit of `raw` does
  // max(raw - def, ceil(raw x ARMOUR_FLOOR)), at least 1, so armour never takes more than 60% of it. Every
  // creature hit uses it: enemyMelee, creature projectiles, and every zone's own `hurt` helper (callers keep
  // their own G.rand jitter, applied to the result). def defaults to the player's.
  W.afterDef = (raw, def) => {
    if (!(raw > 0)) return 0;
    const d = def == null ? (G.stats().def || 0) : def;
    return Math.max(1, raw - d, Math.ceil(raw * W.ARMOUR_FLOOR - 1e-9));
  };
  function enemyMelee(e, z) {
    const dmg = W.afterDef(e.atk || 1) * G.rand(0.85, 1.15);
    W.hurtPlayer(Math.max(1, Math.round(dmg)), e.name, { hit: true, by: e });
    // straw (Gourdon's coat): a creature that hits you up close gets a mouthful of straw
    if (!e.dead && !e.boss && !(e._strawT > z.t - W.STRAW_EVERY) && G.hasAbility('straw')) {
      e._strawT = z.t; daze(e, W.STRAW_DAZE);
      W.logOnce('straw:' + e.enemy, W.theName(e.name) + ' gets a mouthful of straw.', 'c-acc');
    }
  }
  // block (the pot lid, the buckler): the first hit in any `blockEvery` s is halved. Registered at boot, so it
  // runs after the content files' playerHurt listeners (the ward catches a blow whole before the lid is spent).
  function blockHit(info) {
    if (!info.hit || !(info.amount > 0) || W.cd.block > 0) return;
    const d = G.abilitySource('block'); if (!d) return;
    const was = info.amount;
    info.amount = Math.ceil(was / 2);
    W.cd.block = d.blockEvery || W.BLOCK_EVERY;
    const z = W.zone; if (z) z.float(z.player.x, z.player.y - 1, '#', '#9ad1ff', 0.5);
    W.logOnce('block', 'You catch the blow on ' + d.name.replace(/^(a|an) /, 'the ') + '.', 'c-water');
    console.log('[gear] block:', info.src, was, '->', info.amount, '(' + d.id + ', next in', W.cd.block + ' s)');
  }
  G.on('boot', () => G.on('playerHurt', blockHit));

  // ---- flash ----
  // Cost grows slowly with lifetime fireflies caught, so it stays a choice but never a wall. The pin lid
  // (`pinhole`) halves it, rounded up.
  W.flashCost = () => { const c = 5 + Math.floor(Math.sqrt(G.state.totalCaught || 0) / 20); return G.hasAbility('pinhole') ? Math.ceil(c / 2) : c; };
  W.FLASH_RADIUS = 7;
  // gear ability `wideflash` (the farmer's lamp, docs/wiki/32-gear.md): the flash reaches WIDE_FLASH further.
  // `pinhole` (the pin lid) makes the ring W.PINHOLE_RADIUS instead of FLASH_RADIUS (wideflash still adds).
  // Content asks whether a cell is in the flash with W.inFlash(x, y): a beam (`beam`) is not a circle.
  W.WIDE_FLASH = 3;
  W.flashRadius = () => W.S((G.hasAbility('pinhole') ? W.PINHOLE_RADIUS : W.FLASH_RADIUS) + (G.hasAbility('wideflash') ? W.WIDE_FLASH : 0));   // in cells of the current zone
  W.DAZZLE_STUN = 2.5;    // gear ability `dazzle`: seconds an ordinary creature stays dazzled by a flash
  W.FLASH_BURST = 0.75;   // seconds of bright burst (unchanged combat window)
  W.FLASH_LIFE = 3;       // seconds until the afterglow is gone
  W.FLASH_GLOW = 0.5;     // afterglow brightness at its start (SHADOW_LIT is 1.1)
  // How long a flash dazzles an ordinary creature: 0.5 + 0.1 x light s (light 3: 0.8 s), at most DAZZLE_CAP.
  W.dazzleTime = () => Math.min(W.DAZZLE_CAP, W.DAZZLE_BASE + W.DAZZLE_PER_LIGHT * (G.stats().light || 0));
  // Is (x, y) in the current flash (the ring, or the beam)? True for the flash's whole life (z.flash); content
  // that reacts in the 'flash' event sees the burst.
  W.inFlash = (x, y, z) => { z = z || W.zone; const f = z && z.flash; return !!(f && z.inside(x, y) && flashCells(z).cells.has(y * z.w + x)); };
  // A flash content set itself ({x, y, t, life, light}: the drowned bell) gets its cells (a ring of its light's
  // radius) and glow filled in once, so computeLight and W.inFlash treat it like the player's.
  function flashCells(z) {
    const f = z.flash;
    if (!f.idx) { const c = z.fovCells(f.x, f.y, f.light.radius); f.idx = c.idx; f.fall = c.fall; f.cells = null; }
    if (!f.cells) f.cells = new Set(f.idx);
    if (f.glow == null) f.glow = W.FLASH_GLOW;
    return f;
  }
  // The cells a flash fired now covers: {idx, fall, beam} (fall = brightness falloff per cell).
  function flashArea(z) {
    const p = z.player;
    if (!G.hasAbility('beam')) { const r = W.flashRadius(), c = z.fovCells(p.x, p.y, r); return { idx: c.idx, fall: c.fall, beam: false, radius: r }; }
    // the funnel: a beam BEAM_WIDTH cells across and BEAM_LENGTH long (screen distance, like every radius), the way you face
    const S = z.scale, len = W.S(W.BEAM_LENGTH + (G.hasAbility('wideflash') ? W.WIDE_FLASH : 0));
    let fx = Math.sign(p.dx || 0), fy = Math.sign(p.dy || 0); if (!fx && !fy) fy = 1;
    const kx = Math.sqrt(KX()), ky = Math.sqrt(KY()), ul = Math.hypot(fx * kx, fy * ky), ux = fx * kx / ul, uy = fy * ky / ul;
    const half = (W.BEAM_WIDTH * S - 1) / 2;   // in cells across a straight beam
    const c = z.fovCells(p.x, p.y, len), idx = [], fall = [];
    for (let k = 0; k < c.idx.length; k++) {
      const i = c.idx[k], ax = (i % z.w) - p.x, ay = ((i / z.w) | 0) - p.y;
      const along = ax * kx * ux + ay * ky * uy;
      if (along < 0) continue;
      const across = fx && fy ? Math.abs(ax * kx * uy - ay * ky * ux) / ((kx + ky) / 2) : Math.abs(fx ? ay : ax);
      if (across > half + 1e-9) continue;
      idx.push(i); fall.push(Math.max(c.fall[k], 0.35));
    }
    return { idx: Int32Array.from(idx), fall: Float32Array.from(fall), beam: true, radius: len };
  }
  W.flash = () => {
    const z = W.zone; if (!z || z.dying) return false;
    if (W.cd.flash > 0) return false;
    if (!mayAct('flash')) return false;
    const cost = W.flashCost();
    if (!G.spend(cost)) { W.log('The jar is too empty to flash. (' + cost + ' fireflies)', 'c-bad'); return false; }
    const burn = G.hasAbility('burnflash'), longglow = G.hasAbility('longglow');
    W.cd.flash = burn ? W.BURNFLASH_CD : W.FLASH_CD;
    const area = flashArea(z), inFlash = new Set(area.idx);
    const cap = capped(z);   // under a light cap: the burst, and then nothing
    z.flash = { x: z.player.x, y: z.player.y, t: 0, life: cap ? W.FLASH_BURST : longglow ? W.LONGGLOW_LIFE : W.FLASH_LIFE, glow: cap ? 0 : longglow ? W.LONGGLOW_GLOW : W.FLASH_GLOW,
      // light.radius: the ring's radius (or the beam's length); content that rebuilds the ring from it should use W.inFlash
      idx: area.idx, fall: area.fall, cells: inFlash, beam: area.beam, light: prepLight({ radius: area.radius, color: '#fff3c8', flicker: 0 }) };
    const st = G.stats();
    const dmg = 6 + st.atk + 2 * (st.light || 0);
    let hitAny = false, pinned = 0, dazed = 0, burned = 0, still = 0;
    const dazzleNow = G.hasAbility('dazzle'), dz = W.dazzleTime();
    for (const e of z.entities.slice()) {
      if (e.kind !== 'enemy' || e.dead || e._blinkGone || !inFlash.has(e.y * z.w + e.x)) continue;
      hitAny = true;
      // an enemy with its own onFlash (bosses) says what the flash did itself: not counted in the
      // generic 'something blinks, dazzled' line (it read wrong when Old Gulp got the hiccups)
      const own = !!e.onFlash;
      if (e.shadow) { e.stun = Math.max(e.stun || 0, 2.5); W.damageEnemy(e, dmg, { src: 'flash' }); if (!own) pinned++; }
      // burnflash (the burning-glass lid): ordinary creatures burn for half the shadow damage instead of a daze
      else if (!own && burn) { e.engaged = true; W.damageEnemy(e, Math.max(1, Math.round(dmg / 2)), { src: 'flash' }); burned++; }
      // a creature a flash dazzled can't be dazzled by one again for DAZZLE_IMMUNE s ('!' instead of '?'), so a
      // flash every 0.9 s never keeps it stunned. Ordinary creatures: W.dazzleTime() (0.5 + 0.1 x light), or
      // W.DAZZLE_STUN with `dazzle` (the bull's-eye lantern). Anything with its own onFlash (bosses, frogs) gets 0.8, as before.
      else if (!own && e.dazzleImmune > 0) { e.engaged = true; z.float(e.x, e.y, '!', '#cfd8ff', 0.6); still++; }
      else {
        e.stun = Math.max(e.stun || 0, own ? 0.8 : dazzleNow ? W.DAZZLE_STUN : dz); e.engaged = true; z.float(e.x, e.y, '?', '#cfd8ff', 0.6);
        if (!own) { e.dazzleImmune = W.DAZZLE_IMMUNE; dazed++; }
      }
      if (own) { const r = e.onFlash(e, z); if (r === 'dazed') dazed++; else if (r === 'seen') still++; }   // it may say what the flash did, for the line below
    }
    G.addCount('flashes');
    // H7: which tagged tell (if any) the flash answered; H5: the flash burns latched mites off
    const tell = z.telegraphs.find((tg) => tg.tag);
    W.habit.note('flash', { tell: tell ? tell.tag : null });
    if (W.status.has('itch')) { W.status.clear('itch'); W.log('The flash burns the mites off you.', 'c-good'); }
    // say what the flash did, so it never looks like nothing happened
    const did = [];
    if (pinned) did.push(pinned === 1 ? 'a shadow is pinned in the light and burns' : pinned + ' shadows are pinned in the light and burn');
    if (burned) did.push(burned === 1 ? 'something is scorched' : burned + ' creatures are scorched');
    if (dazed) did.push(dazed === 1 ? 'something blinks, dazzled' : dazed + ' creatures blink, dazzled');
    if (still) did.push(still === 1 ? 'something is still seeing spots from the last one and doesn\'t flinch' : still + ' creatures are still seeing spots from the last one and don\'t flinch');
    // zones react first (gas igniting, a bird folding its wings...); if one of them logged what happened,
    // the summary doesn't also claim that nothing here minds the light (owner-visible contradiction in mine3)
    W.log('You open the jar a crack and light floods out' + (area.beam ? ' in a beam' : '') + (did.length ? ': ' + did.join('; ') + '.' : '.') + ' (-' + cost + ')', 'c-ff');
    const seq0 = W._logSeq;
    G.emit('flash', z);
    if (!did.length && W._logSeq === seq0) W.log('Nothing here minds the light.', 'muted');
    if (!hitAny) z.combatT = Math.max(z.combatT, 0);
    return true;
  };

  // ---- healing: H uses the smallest item that fills the gap, else the biggest ----
  // In a fight (G.inCombat) eating takes W.EAT_TIME (docs/wiki/52-enemy-behaviour.md section 8): you can walk, but
  // not strike, flash, cast or use a verb, and a hit (opts.hit) spoils it (the food is kept). Out of a fight it is instant.
  W.SWALLOW = 6;
  W._eat = null;   // {id, t: seconds left} while eating in a fight
  W.healBest = () => {
    if (W.zone && W.zone.dying) return false;
    if (W._eat) { W.logOnce('status:eating', 'You\'re still eating.', 'muted'); return false; }
    if (!mayAct('eat')) return false;
    const st = G.stats(), missing = st.maxHp - G.state.hp;
    if (missing <= 0) { W.log('You feel fine. Save it for later.', 'muted'); return false; }
    const all = Object.keys(G.state.inv).map((id) => G.data.items[id]).filter((d) => d && d.heal > 0);
    if (!all.length) { W.log('You have nothing to eat.', 'muted'); return false; }
    // with the big bottle (ability `swallow`) a potion goes down in a fight at once, and nothing can spoil it
    const pots = all.filter((d) => d.drink).sort((a, b) => a.heal - b.heal);
    if (W.zone && G.inCombat && pots.length && G.hasAbility('swallow') && !(W._swallowZ === W.zone && W.zone.t < W._swallowAt)) {
      W._swallowAt = W.zone.t + W.SWALLOW; W._swallowZ = W.zone; eatNow(pots.find((d) => d.heal >= missing) || pots[pots.length - 1]); return true;
    }
    // food first; a potion (`drink: true`) only when there's no food left (playtest 2026-12-19: 'eat' drank the potions first)
    const food = all.filter((d) => !d.drink), opts = food.length ? food : all;
    opts.sort((a, b) => a.heal - b.heal);
    const it = opts.find((d) => d.heal >= missing) || opts[opts.length - 1];
    if (W.zone && G.inCombat) {
      W._eat = { id: it.id, t: W.EAT_TIME };
      W.log('You start ' + (it.drink ? 'drinking ' : 'eating ') + lowerName(it.name) + '.', 'muted');
      console.log('[world] eating', it.id, 'in a fight:', W.EAT_TIME, 's');
      return true;
    }
    eatNow(it);
    return true;
  };
  function eatNow(it) {
    G.take(it.id, 1); G.emit('ate', it.id);
    const heal = Math.round(it.heal * (G.hasAbility('heartyspoon') ? G.market.SPOON : 1) * G.tune('food', 1));
    G.heal(heal);
    if (W.zone) W.zone.float(W.zone.player.x, W.zone.player.y, '+' + heal, '#8ab17d', 1);
    W.log((it.drink ? 'You drink ' : 'You eat ') + it.name + '. +' + heal + ' hp.', 'c-good');
    W.habit.note('eat', { item: it.id });
  }
  function eatFrame(dt) {
    if (!W._eat || (W._eat.t -= dt) > 0) return;
    const d = G.data.items[W._eat.id]; W._eat = null;
    if (d && G.has(d.id)) eatNow(d);
  }

  // ---- spells: G.registerSpell({id, name, cost, key?, cooldown?, cast(zone, player)}) ----
  W.spellSlots = () => {
    const slots = {}, known = (G.state.spells || []).map((id) => G.data.spells[id]).filter(Boolean);
    for (const s of known) if (s.key && !slots[s.key]) slots[s.key] = s;
    let k = 1;
    for (const s of known) {
      if (s.key) continue;
      while (slots[k] && k <= 4) k++;
      if (k > 4) break;
      slots[k] = s;
    }
    return slots;
  };
  W.castSlot = (n) => {
    const z = W.zone; if (!z || z.dying) return false;
    const s = W.spellSlots()[n]; if (!s) return false;
    if (!mayAct('cast')) return false;
    if ((W.cd.spells[s.id] || 0) > 0) { W.logOnce('cd:' + s.id, s.name + ' isn\'t ready yet.', 'muted'); return false; }
    const cost = Math.ceil(G.tune('spellCost', typeof s.cost === 'function' ? s.cost() : (s.cost || 0)));
    if (!G.canAfford(cost)) { W.log('Not enough fireflies for ' + s.name + '. (' + cost + ')', 'c-bad'); return false; }
    const ok = s.cast(z, z.player);
    if (ok === false) return false;
    G.spend(cost);
    W.cd.spells[s.id] = G.tune('spellWait', G.tune('cd.' + s.id, s.cooldown || 0.5)); G.emit('cast', s.id, z);
    W.habit.note('cast', { spell: s.id });
    return true;
  };

  // ---- verbs: permanent items that add a button (docs/wiki/33-items-v2.md 4b) ----
  // G.registerVerb({id, item, name, key, cooldown, cost?, perVisit?, cast(zone, player)}): while you hold `item`
  // (a `carried: true` item def with `verb: id`) the verb shows on the HUD's key line and its key (5-9, 0)
  // presses it. cast returns false to refuse (nothing is spent, no cooldown). cost: fireflies, a number or a
  // function. perVisit: usable once per zone visit (re-armed by G.enterZone). Cooldowns run in W.cd.verbs.
  G.data.verbs = G.data.verbs || {};
  G.registerVerb = (def) => {
    const id = def && def.id;
    if (!id || typeof id !== 'string') throw new Error('[verb] registerVerb needs an id');
    if (!def.item || typeof def.item !== 'string') throw new Error('[verb] ' + id + ' needs `item`: the id of the carried item that gives it');
    if (!def.name) throw new Error('[verb] ' + id + ' needs a name');
    if (!W.VERB_KEYS.includes(def.key)) throw new Error('[verb] ' + id + ' has key ' + JSON.stringify(def.key) + ': verbs use ' + W.VERB_KEYS.join(', ') + ' (spells keep 1-4)');
    if (typeof def.cast !== 'function') throw new Error('[verb] ' + id + ' needs cast(zone, player)');
    if (!(def.cooldown >= 0)) throw new Error('[verb] ' + id + ' needs a cooldown in seconds (0 or more)');
    for (const o of Object.values(G.data.verbs)) if (o.id !== id && o.key === def.key) throw new Error('[verb] ' + id + ' wants key ' + def.key + ', which ' + o.id + ' already has');
    return G.put('verb', G.data.verbs, id, def);
  };
  // the verbs you hold now, by key: {'5': def, ...}
  W.verbSlots = () => {
    const out = {};
    for (const v of Object.values(G.data.verbs)) { const d = G.data.items[v.item]; if (d && d.verb === v.id && G.has(v.item)) out[v.key] = v; }
    return out;
  };
  const verbCost = (v) => (typeof v.cost === 'function' ? v.cost() : (v.cost || 0));
  W.verbReady = (v) => !((W.cd.verbs[v.id] || 0) > 0) && !(v.perVisit && W.verbVisit[v.id]);
  W.useVerb = (key) => {
    const z = W.zone; if (!z || z.dying) return false;
    const v = W.verbSlots()[key]; if (!v) return false;
    if (!mayAct('verb')) return false;
    if ((W.cd.verbs[v.id] || 0) > 0) { W.logOnce('cd:' + v.id, v.name[0].toUpperCase() + v.name.slice(1) + ' isn\'t ready yet.', 'muted'); return false; }
    if (v.perVisit && W.verbVisit[v.id]) { W.logOnce('cd:' + v.id, W.txt(v.spentText) || 'You have used that here already. Come back another time.', 'muted'); return false; }
    const cost = verbCost(v);
    if (!G.canAfford(cost)) { W.log('Not enough fireflies for that. (' + cost + ')', 'c-bad'); return false; }
    const ok = v.cast(z, z.player);
    if (ok === false) return false;
    if (cost) G.spend(cost);
    W.cd.verbs[v.id] = G.tune('cd.' + v.id, v.cooldown); G.emit('verb', v.id, z);
    if (v.perVisit) W.verbVisit[v.id] = true;
    W.habit.note('verb', { verb: v.id });
    console.log('[verb]', v.id, 'in', z.id, 'at', z.player.x + ',' + z.player.y);
    return true;
  };
  // Boot check: every item with `verb` names a registered verb that belongs to it, and is a permanent item. Verbs
  // whose item is not registered, or has no `verb` yet (a zone agent's to build), are listed as pending and
  // can't be used until it does (W.verbSlots needs the item's `verb` to point back).
  G.validateVerbs = () => {
    const errs = [], pending = [];
    for (const v of Object.values(G.data.verbs)) {
      const d = G.data.items[v.item];
      // not registered yet, or registered but not yet made a verb item (the hag stone before the hills agent): pending
      if (!d || d.verb == null) { pending.push(v.id + ' (' + v.item + (d ? ', not a verb item yet' : '') + ')'); continue; }
      if (!G.isPermanent(d)) errs.push(v.item + ' gives the verb ' + v.id + ' but is not a permanent item (set `carried: true`)');
    }
    for (const id of Object.keys(G.data.items)) {
      const d = G.data.items[id]; if (d.verb == null) continue;
      const v = G.data.verbs[d.verb];
      if (!v) errs.push(id + ' has verb "' + d.verb + '", which is not registered (G.registerVerb)');
      else if (v.item !== id) errs.push(id + ' has verb "' + d.verb + '", which belongs to ' + v.item);
    }
    return { errs, pending };
  };
  G.on('boot', () => {
    const r = G.validateVerbs();
    if (r.pending.length) console.log('[verb] verbs whose item is not registered yet: ' + r.pending.join(', '));
    if (r.errs.length) setTimeout(() => { throw new Error('[items] ' + r.errs.join('; ')); });
  });

  // ---- the six verbs of docs/wiki/33-items-v2.md 4b (the items are the zone agents': ids below) ----
  const facing = (p) => { let fx = Math.sign(p.dx || 0), fy = Math.sign(p.dy || 0); if (!fx && !fy) fy = 1; return [fx, fy]; };
  // vault (a vaulting pole, key 5): leap the way you face over anything low (a `low` tile such as a fence or a
  // low wall, `shallow` water, a `gap`, a creature, a `low` entity) and land on the first free floor after it.
  // VAULT cells, or VAULT_SPRING with the coil spring held. With nothing in the way it is a plain leap (shorter if
  // a wall comes first: you land on the last free cell before it). Refused only when you would come down on
  // something you can't stand on. Diagonals don't cut corners.
  W.VAULT = 3; W.VAULT_SPRING = 6;
  W.vaultLanding = (z, n) => {
    const p = z.player, [fx, fy] = facing(p);
    let over = null, lastFree = null;
    for (let i = 1; i <= n; i++) {
      const x = p.x + fx * i, y = p.y + fy * i;
      if (!z.inside(x, y)) break;
      const t = z.tileAt(x, y), solidT = z.tileSolid(x, y), ent = z.entityAt(x, y, (e) => e.solid);
      // a diagonal leap can't slip between two corners you couldn't walk between: each side cell must be open or vaultable
      if (fx && fy) {
        const sideOk = (sx, sy) => { const st = z.tileAt(sx, sy); return !z.tileSolid(sx, sy) || st.low || st.shallow || st.gap; };
        if (!sideOk(x - fx, y) || !sideOk(x, y - fy)) break;
      }
      const free = !solidT && !ent;
      if (free) { if (over || i === n) return { x, y, over }; lastFree = { x, y, over: null }; continue; }
      const lowTile = solidT && (t.low || t.shallow || t.gap);
      const lowEnt = ent && (ent.kind === 'enemy' || ent.low);
      if ((solidT && !lowTile) || (ent && !lowEnt)) break;
      over = over || (ent && !solidT ? (ent.name || ent.kind) : t.name);
    }
    return over ? null : lastFree;
  };
  G.registerVerb({ id: 'vault', item: 'vaultpole', name: 'vault', key: '5', cooldown: 1.5,
    cast(z, p) {
      const no = z.def.noVault && z.def.noVault(z, p); if (no) { W.logOnce('verb:novault:' + z.id, no, 'muted'); return false; }   // a zone may refuse the pole
      const n = Math.round(W.S(G.has('coilspring') ? W.VAULT_SPRING : W.VAULT)) + G.tune('vaultMore', 0);
      const at = W.vaultLanding(z, n);
      if (!at) { W.logOnce('verb:vault', 'There\'s nowhere to land on the other side.', 'muted'); return false; }
      const from = p.x + ',' + p.y;
      W._glide = null; W.cd.move = Math.max(W.cd.move, stepTime());
      const [fx, fy] = facing(p); slideEnd(z, null); arriveSliding(z, fx, fy, at.x, at.y);
      W.logOnce('verb:vaulted', at.over ? 'You plant the pole and vault over the ' + String(at.over).replace(/^(a|an|the) /, '') + '.' : 'You plant the pole and vault.', 'c-acc');
      console.log('[verb] vault', from, '->', at.x + ',' + at.y, at.over ? 'over ' + at.over : '', 'in', z.id);
    } });
  // glint (Wen's hand mirror, key 6): a spot of your lantern's light lands up to GLINT_RANGE cells the way you
  // face (stopped by walls) and stays GLINT_LIFE s; with `dazzle` worn (the bull's-eye lantern) it dazzles
  // ordinary creatures it lands on. Needs a lantern in the light slot.
  W.GLINT_RANGE = 8; W.GLINT_LIFE = 3; W.GLINT_DAZE = 0.8;
  G.registerVerb({ id: 'glint', item: 'mirror', name: 'glint', key: '6', cooldown: 6,
    cast(z, p) {
      if (capped(z)) { W.logOnce('verb:glint', 'There\'s no light here for the mirror to catch.', 'muted'); return false; }
      if (!G.equipped('lantern')) { W.logOnce('verb:glint', 'The mirror has nothing to catch without a lantern.', 'muted'); return false; }
      const [fx, fy] = facing(p), n = Math.round(W.S(W.GLINT_RANGE));
      let x = p.x, y = p.y;
      for (let i = 1; i <= n; i++) { const X = p.x + fx * i, Y = p.y + fy * i; if (!z.inside(X, Y) || z.opaqueAt(X, Y)) break; x = X; y = Y; }
      for (const g of z.entities.slice()) if (g.kind === 'glint') z.remove(g);
      const g = z.spawn({ kind: 'glint', id: 'verb-glint', x, y, life: W.GLINT_LIFE, light: { radius: 2, color: '#fff3c8', intensity: 0.6, flicker: 0.05 } });
      let n2 = 0;
      if (G.hasAbility('dazzle')) for (const e of z.entities) {
        if (e.kind !== 'enemy' || e.dead || e.boss || e.onFlash) continue;
        if (W.screenDist(e.x - x, e.y - y) <= W.S(1)) { daze(e, W.GLINT_DAZE); n2++; }
      }
      W.logOnce('verb:glint', 'You catch your lantern in the mirror and throw a spot of light ' + (x === p.x && y === p.y ? 'at your feet.' : 'ahead of you.') + (n2 ? ' Something blinks in it.' : ''), 'c-acc');
      return !!g;
    } });
  // plant (the old scarecrow, key 7): unfold it where you stand. It is solid, has DECOY_HP hp, lasts DECOY_LIFE s
  // (one at a time), weighs plates and ropes down (W.pressed), and creatures that hunt by sight go for it first
  // for DECOY_LURE s after they see it (W.targetFor).
  W.DECOY_HP = 40; W.DECOY_LIFE = 20; W.DECOY_LURE = 4;
  G.registerVerb({ id: 'plant', item: 'scarecrow', name: 'plant', key: '7', cooldown: 30,
    cast(z, p) {
      for (const d of z.entities.slice()) if (d.kind === 'decoy' && d.fromVerb) z.remove(d);
      z.spawn({ kind: 'decoy', id: 'verb-scarecrow', fromVerb: true, x: p.x, y: p.y, name: 'the old scarecrow', hp: W.DECOY_HP, maxHp: W.DECOY_HP, life: W.DECOY_LIFE });
      W.log('You unfold the old scarecrow and stand it up where you are.', 'c-acc');
    } });
  // slow (a cracked hourglass, key 8): G.slowAll(SLOW_TIME). It only works once it has been filled with sand
  // (the flag W.HOURGLASS_FLAG, set by the zone that fills it).
  W.SLOW_TIME = 4; W.HOURGLASS_FLAG = 'hourglassFull';
  G.registerVerb({ id: 'slow', item: 'hourglass', name: 'slow', key: '8', cooldown: 60,
    cast() {
      if (!G.flag(W.HOURGLASS_FLAG)) { W.logOnce('verb:slow', 'You turn the hourglass over, but there\'s no sand in it to run.', 'muted'); return false; }
      G.slowAll(W.SLOW_TIME);
      W.log('You turn the hourglass over, and everything around you slows down while the sand runs.', 'c-water');
    } });
  // look through (a hag stone, key 0): for LOOK_TIME s, W.looking() is true. The engine shows secrets (as
  // `reveal`); content shows its own pretenders while it is (live stumps, still rocklings, molemen, wolfshade eyes).
  W.LOOK_TIME = 3; W.lookT = 0;
  W.looking = () => W.lookT > 0;
  G.registerVerb({ id: 'look', item: 'hagstone', name: 'look through', key: '0', cooldown: 20,
    cast(z) {
      W.lookT = W.LOOK_TIME;
      W.log('You hold the hag stone up to your eye and look through the hole.', 'c-acc');
      G.emit('look', z);
    } });
  // flare (a ship's flare, key 9): once per zone visit, every cell in your line of sight lights as bright as day
  // (1.2) for FLARE_TIME s. Emits 'flare' (zone); content tests cells with W.inFlare(x, y) (fire damp ignites).
  W.FLARE_TIME = 6;
  W.inFlare = (x, y, z) => { z = z || W.zone; const f = z && z.flare; return !!(f && z.inside(x, y) && f.cells.has(y * z.w + x)); };
  G.registerVerb({ id: 'flare', item: 'flare', name: 'flare', key: '9', cooldown: 0, perVisit: true,
    spentText: 'You\'ve already lit the flare here.',
    cast(z) {
      if (capped(z)) { W.logOnce('verb:flare', 'You strike the flare, and it goes out in your hand.', 'muted'); return false; }
      updateLos(z);
      const idx = [];
      for (let i = 0; i < z.los.length; i++) if (z.los[i] === 1) idx.push(i);
      z.flare = { t: 0, life: W.FLARE_TIME, idx: Int32Array.from(idx), fall: new Float32Array(idx.length).fill(1), cells: new Set(idx) };
      W.log('You strike the flare and hold it up. Everything you can see goes as bright as day.', 'c-ff');
      G.emit('flare', z);
    } });

  // ---- slowing time (the hourglass) ----
  // G.slowAll(seconds): for that long W.timeScale is 0.5 and the engine passes dt x W.timeScale to enemy AI,
  // entity onTick (kinds and specs), telegraphs, creatures' projectiles, floats and the zone's onFrame. Yours are
  // not scaled: your steps, blows, cooldowns, projectiles and the wisp; nor is the zone's 1 s onTick. Content timers must count dt, not z.t.
  W.timeScale = 1; W.slowT = 0;
  // G.stopAll(seconds): for that long nothing moves but you. Creatures, their marks and shots, floats, effects and the zone's own frame all wait, and
  // z.t stands still; your steps, blows, cooldowns and shots don't (a pinch of hourglass sand, js/content/far/prizes.js).
  W.stopT = 0;
  G.stopAll = (seconds) => { if (!(seconds > 0)) throw new Error('[world] G.stopAll needs seconds > 0, got ' + seconds); W.stopT = Math.max(W.stopT, seconds); console.log('[world] everything stops for', seconds, 's'); };
  G.slowAll = (seconds) => {
    if (!(seconds > 0)) throw new Error('[world] G.slowAll needs seconds > 0, got ' + seconds);
    W.slowT = Math.max(W.slowT, seconds); W.timeScale = 0.5;
    console.log('[world] slowAll', seconds, 's');
  };

  // ---- decoys, plates and ropes (the scarecrow verb; zone puzzles) ----
  // Decoys: entities with `decoy: true` (solid, hp). W.targetFor(e, z) is what a creature that hunts by sight
  // goes for: the nearest decoy it can see within its sight, for its first DECOY_LURE s of seeing that decoy,
  // else the player (z.player). The engine's chase AI calls it; custom AIs that hunt the player by position
  // should too (bosses don't, by design).
  W.decoys = (z) => (z || W.zone).entities.filter((e) => e.decoy && !e.dead);
  // nothing opaque on the straight line between two cells (ends excluded)
  W.lineClear = (z, x0, y0, x1, y1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 1; i < n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (z.opaqueAt(x, y)) return false; }
    return true;
  };
  W.targetFor = (e, z) => {
    z = z || W.zone;
    const ds = W.decoys(z); if (!ds.length) return z.player;
    const seen = e._decoySeen || (e._decoySeen = {});
    let best = null, bd = Infinity;
    for (const d of ds) {
      const dist = Math.abs(d.x - e.x) + Math.abs(d.y - e.y);
      if (dist > e.sight || !W.lineClear(z, e.x, e.y, d.x, d.y)) continue;
      if (seen[d._uid] == null) seen[d._uid] = z.t;
      if (z.t - seen[d._uid] >= W.DECOY_LURE) continue;
      if (dist < bd) { bd = dist; best = d; }
    }
    return best || z.player;
  };
  W.hurtDecoy = (d, amount, by, z) => {
    z = z || W.zone; if (d.dead) return 0;
    amount = Math.max(1, Math.round(amount));
    d.hp -= amount; d.hitT = 0.14;
    z.float(d.x, d.y, amount, '#c8a85a', 0.5);
    if (d.hp <= 0) { z.remove(d); W.log(W.theName(d.name || 'the decoy') + ' gets knocked flat and folds itself up.', 'muted'); console.log('[world] decoy', d.id, 'destroyed by', by && by.enemy, 'in', z.id); }
    return amount;
  };
  // Plates and ropes: a `plate: true` entity is pressed while the player or any `weight: true` entity stands on
  // it; a `rope: true` entity is held while a weight stands on or beside it (king's moves). Zone puzzles read it.
  W.pressed = (e, z) => {
    z = z || W.zone;
    const weighs = (q) => q !== e && q.weight && !q.dead;
    if (e.plate) return (z.player.x === e.x && z.player.y === e.y) || z.entities.some((q) => weighs(q) && occupies(q, e.x, e.y));
    if (e.rope) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (z.entities.some((q) => weighs(q) && occupies(q, e.x + dx, e.y + dy))) return true; return false; }
    throw new Error('[world] W.pressed: ' + e.id + ' is neither a plate nor a rope');
  };

  // ---- the lure and the brightest light ----
  // W.brightestNear(x, y, range = W.S(6)) -> {x, y, kind, e?}: what something that goes for the brightest light
  // near (x, y) goes for: your angler's lure first, then a mirror glint, if within `range` (screen distance),
  // else the player ({kind: 'player'}). Content decides how far its creature looks.
  W.brightestNear = (x, y, range) => {
    const z = W.zone, R = range == null ? W.S(6) : range;
    let best = null, bd = Infinity;
    for (const kind of ['lure', 'glint']) {
      for (const e of z.entities) {
        if (e.kind !== kind || e.dead) continue;
        const d = W.screenDist(e.x - x, e.y - y);
        if (d <= R && d < bd) { bd = d; best = { x: e.x, y: e.y, kind, e }; }
      }
      if (best) return best;
    }
    return { x: z.player.x, y: z.player.y, kind: 'player' };
  };
  // Something took the lure: it goes dark for LURE_DARK s. Returns false if there was no lure out.
  W.takeLure = (by) => {
    const z = W.zone, L = z && z.entities.find((e) => e.kind === 'lure' && !e.dead);
    if (!L) return false;
    z.remove(L); W.cd.lure = W.LURE_DARK;
    W.log((by && by.name ? W.theName(by.name) + ' takes' : 'Something takes') + ' the lure, and its light goes out.', 'muted');
    console.log('[gear] lure taken by', by && (by.enemy || by.id), 'in', z.id);
    return true;
  };

  // ======================================================================
  // creature behaviour hooks (docs/wiki/52-enemy-behaviour.md section 5: H2-H10; reference in
  // 11-world-engine.md "Behaviour hooks")
  // ======================================================================
  const lowerName = (n) => String(n || 'it').replace(/^(A|An|a|an) /, 'the ');
  // H9: the way the player faces ([fx, fy], from the last move or blow; down before any). "Your back" is its opposite.
  W.facing = () => facing(W.zone ? W.zone.player : { dx: 0, dy: 1 });

  // ---- H5 statuses: one system, ticked every frame on the scaled clock, cleared on death and zone change ----
  const STATUS_IDS = ['slowed', 'drowsy', 'itch', 'dark', 'held', 'down'];
  const STATUS_LABEL = { slowed: 'slowed', drowsy: 'drowsy', itch: 'mites', dark: 'darkened', held: 'held', down: 'knocked down' };
  let ST = {};   // id -> record; see W.status
  const statusId = (id) => { if (!STATUS_IDS.includes(id)) throw new Error('[status] unknown status "' + id + '" (known: ' + STATUS_IDS.join(', ') + ')'); return id; };
  W.status = {
    // add(id, opts): slowed {s}; down {s}; drowsy {n} (adds n to the 0-100 meter, nothing while the 'alert' buff runs;
    // at 100 you nod off: down DROWSY_NOD s, meter back to DROWSY_AFTER); itch {s = ITCH_TIME, stacks = 1, src} (a stack
    // per latched mite, at most ITCH_MAX); dark {n, s, stacks = 1, steady} (light -n for s s per stack, summed to at most
    // DARK_MAX; `steadylight` halves n, rounded down, at least 1, unless steady: false, e.g. the wind). held: use W.grab.
    // Returns the record (drowsy: the meter).
    add(id, o = {}) {
      statusId(id);
      const z = W.zone;
      if (id === 'held') throw new Error('[status] held is set by W.grab(e, spec), not W.status.add');
      if (id === 'slowed' || id === 'down') {
        if (!(o.s > 0)) throw new Error('[status] ' + id + ' needs s > 0, got ' + o.s);
        const r = ST[id] || (ST[id] = { left: 0 });
        r.left = Math.max(r.left, o.s);
        if (id === 'down') W.queued = null;   // held keys stay held: you walk on once you're up
        return r;
      }
      if (id === 'drowsy') {
        if (typeof o.n !== 'number' || isNaN(o.n)) throw new Error('[status] drowsy needs n (meter points), got ' + o.n);
        if (o.n > 0 && G.buff('alert')) return ST.drowsy ? ST.drowsy.n : 0;
        const r = ST.drowsy || (ST.drowsy = { n: 0 });
        r.n = G.clamp(r.n + o.n, 0, 100);
        if (r.n >= 100) {
          r.n = W.DROWSY_AFTER;
          W.status.add('down', { s: W.DROWSY_NOD });
          W.log('You nod off.', 'c-bad');
          console.log('[status] drowsy: nodded off, down', W.DROWSY_NOD, 's, meter', r.n);
        }
        if (r.n <= 0) delete ST.drowsy;
        return r.n;
      }
      const k = o.stacks == null ? 1 : o.stacks;
      if (!(k >= 1)) throw new Error('[status] ' + id + ': stacks must be 1 or more, got ' + o.stacks);
      if (id === 'itch') {
        const r = ST.itch || (ST.itch = { stacks: [], acc: 0, lampT: 0, src: null });
        if (o.src) r.src = o.src;
        for (let i = 0; i < k; i++) {
          if (r.stacks.length < W.ITCH_MAX) r.stacks.push(o.s || W.ITCH_TIME);
          else { const m = r.stacks.indexOf(Math.min(...r.stacks)); r.stacks[m] = o.s || W.ITCH_TIME; }
        }
        return r;
      }
      // dark
      if (!(o.n >= 1) || !(o.s > 0)) throw new Error('[status] dark needs n >= 1 and s > 0, got ' + o.n + ', ' + o.s);
      let n = o.n;
      if (o.steady !== false && G.hasAbility('steadylight')) { n = Math.max(1, Math.floor(n / 2)); console.log('[gear] steadylight: dark', o.n, '->', n); }
      const r = ST.dark || (ST.dark = { stacks: [] });
      for (let i = 0; i < k; i++) r.stacks.push({ n, left: o.s });
      if (z) z.float(z.player.x, z.player.y, 'dark', '#8c86a8', 0.6);
      return r;
    },
    has(id) {
      statusId(id); const r = ST[id];
      if (!r) return false;
      if (id === 'drowsy') return r.n > 0;
      if (id === 'itch' || id === 'dark') return r.stacks.length > 0;
      return true;
    },
    get(id) { statusId(id); return ST[id] || null; },
    // clear(id) ends one status; clear() ends all (death, zone change, reset). held ends its grab.
    // why (for a grab, see W.endGrab): 'zone' and 'death' don't set you down with a step
    clear(id, why) {
      if (id == null) { if (ST.held) W.endGrab(why || 'cleared'); ST = {}; return; }
      statusId(id);
      if (id === 'held') { if (ST.held) W.endGrab(why || 'cleared'); return; }
      delete ST[id];
    },
    // light lost to `dark` now (summed stacks, at most DARK_MAX)
    darkness() { return ST.dark ? Math.min(W.DARK_MAX, ST.dark.stacks.reduce((a, s) => a + s.n, 0)) : 0; },
    // [{id, label, left (seconds, or null), n (drowsy meter, itch/dark stacks)}] for the HUD and textView
    list() {
      const out = [];
      for (const id of STATUS_IDS) {
        if (!W.status.has(id)) continue;
        const r = ST[id], o = { id, label: STATUS_LABEL[id], left: null, n: null };
        if (id === 'drowsy') o.n = Math.round(r.n);
        else if (id === 'itch') { o.n = r.stacks.length; o.left = Math.max(...r.stacks); }
        else if (id === 'dark') { o.n = W.status.darkness(); o.left = Math.max(...r.stacks.map((s) => s.left)); }
        else o.left = r.left;
        out.push(o);
      }
      return out;
    },
  };
  // `slowed` and a drowsy meter above DROWSY_SLOW_AT take speed off (moving and blows, as the speed stat does)
  G.on('stats', (st) => {
    if (ST.slowed) st.speed -= W.SLOWED_SPEED;
    if (ST.drowsy && ST.drowsy.n > W.DROWSY_SLOW_AT) st.speed -= W.DROWSY_SPEED;
  });
  // the smelling salts (js/content/cauldron.js) start the 'alert' buff: it clears the drowsy meter too
  G.on('buff', (id, what) => { if (id === 'alert' && what === 'start' && ST.drowsy) { delete ST.drowsy; console.log('[status] drowsy cleared by alert'); } });
  function statusFrame(z, dt) {
    const p = z.player;
    for (const id of ['slowed', 'down']) if (ST[id] && (ST[id].left -= dt) <= 0) delete ST[id];
    // moving (a step in the last 0.4 s) drains the drowsy meter
    if (ST.drowsy && W._stillT < 0.4 && (ST.drowsy.n -= W.DROWSY_DRAIN * dt) <= 0) delete ST.drowsy;
    if (ST.dark) { const r = ST.dark; for (const s of r.stacks) s.left -= dt; r.stacks = r.stacks.filter((s) => s.left > 0); if (!r.stacks.length) delete ST.dark; }
    if (ST.itch) {
      const r = ST.itch;
      r.stacks = r.stacks.map((s) => s - dt).filter((s) => s > 0);
      const t = z.tileAt(p.x, p.y), i = p.y * z.w + p.x;
      r.lampT = z.env[i] >= W.ITCH_LAMP_LIGHT ? r.lampT + dt : 0;
      if (!r.stacks.length) delete ST.itch;
      else if (t.water || t.shallow) { delete ST.itch; W.log('The water washes the mites off you.', 'c-good'); console.log('[status] itch washed off in', z.id); }
      else if (r.lampT >= W.ITCH_LAMP) { delete ST.itch; W.log('The mites let go and drop off in the lamplight.', 'c-good'); console.log('[status] itch: mites dropped in lamplight in', z.id); }
      else if ((r.acc += dt) >= 1) { r.acc -= 1; W.hurtPlayer(W.ITCH_DPS * r.stacks.length, r.src || 'mites'); }   // no def: they're already under your collar
    }
    if (ST.held) grabFrame(z, dt);
  }

  // ---- H4 grabs ----
  // W.grab(e, {hold (s), perSecond? (raw, after def, each second held; not a hit, so no block), attack = 'grabber'
  // ('grabber': you can hit only what holds you; 'any': any blow, and the flash; 'none': nothing), breakPresses =
  // GRAB_PRESSES (x G.pullScale(), at least 1), carryTo? {x, y} (you are carried there at CARRY_SPEED cells/s and dropped;
  // with `slippery` you slip out after slipAfter = CARRY_SLIP cells), until?(z) -> true ends it, onEnd?(z, why), name?}).
  // While held you can't move: each direction press works at the hold, and enough presses break it. It ends on a break,
  // when `hold` runs out, when the grabber dies or is dazed (stun), when `until` says, and on death or a zone change.
  W.grab = (e, spec = {}) => {
    const z = W.zone; if (!z || z.dying) return false;
    if (!(spec.hold > 0)) throw new Error('[grab] W.grab needs hold > 0 seconds, got ' + spec.hold);
    const attack = spec.attack || 'grabber';
    if (!['grabber', 'any', 'none'].includes(attack)) throw new Error('[grab] attack must be grabber, any or none, got ' + attack);
    if (ST.held) W.endGrab('replaced');
    const need = Math.max(1, Math.round((spec.breakPresses || W.GRAB_PRESSES) * G.pullScale()));
    ST.held = { z, by: e, name: spec.name || (e && e.name) || 'something', left: spec.hold, need, presses: 0, attack, perSecond: spec.perSecond || 0, acc: 0,
      carryTo: spec.carryTo || null, carried: 0, carryAcc: 0, slipAfter: spec.slipAfter == null ? W.CARRY_SLIP : spec.slipAfter, until: spec.until || null, onEnd: spec.onEnd || null, lastPress: null };
    W.held.clear(); W.queued = null; W._glide = null;
    W.log(W.theName(ST.held.name) + ' has hold of you.', 'c-bad');
    console.log('[grab]', e && (e.enemy || e.id), 'holds the player', spec.hold + ' s, ' + need + ' presses to break, attack ' + attack + (spec.carryTo ? ', carrying to ' + spec.carryTo.x + ',' + spec.carryTo.y : '') + ' in', z.id);
    return true;
  };
  W.endGrab = (why) => {
    const h = ST.held; if (!h) return false;
    delete ST.held;
    const z = h.z;   // the zone the grab started in (onEnd gets it even after a zone change)
    if (why === 'broke') W.log('You twist free.', 'c-good');
    else if (why === 'slipped') W.log('You slip out of its grip.', 'c-good');
    else if (h.carryTo && (why === 'time' || why === 'carried')) W.log(W.theName(h.name) + ' drops you.', 'c-bad');
    else if (why === 'time' || why === 'dazed' || why === 'until') W.log(W.theName(h.name) + ' lets go of you.', 'muted');
    console.log('[grab] ended:', why, 'after', h.presses + '/' + h.need, 'presses', h.carryTo ? 'carried ' + h.carried + ' cells' : '');
    // a carry puts you down where you are: that cell's onStep runs (a puddle, thorns, a trench)
    if (z && z === W.zone && !z.dying && h.carried > 0 && why !== 'zone' && why !== 'death') arrive(z, z.player.x, z.player.y);
    if (h.onEnd && z) h.onEnd(z, why);
    return true;
  };
  function grabFrame(z, dt) {
    const h = ST.held, p = z.player;
    if (h.by && h.by.dead) return W.endGrab('grabber');
    if (h.by && h.by.stun > 0) return W.endGrab('dazed');
    if (h.until && h.until(z)) return W.endGrab('until');
    if (h.perSecond > 0 && (h.acc += dt) >= 1) { h.acc -= 1; W.hurtPlayer(W.afterDef(h.perSecond), h.name); if (!ST.held) return; }
    if (h.carryTo) {
      h.carryAcc += dt * W.CARRY_SPEED * z.scale;
      while (h.carryAcc >= 1 && ST.held) {
        h.carryAcc -= 1;
        const dx = Math.sign(h.carryTo.x - p.x), dy = Math.sign(h.carryTo.y - p.y);
        if (!dx && !dy) return W.endGrab('carried');
        let moved = false;
        for (const [mx, my] of [[dx, dy], [dx, 0], [0, dy]]) {
          if (!mx && !my) continue;
          const nx = p.x + mx, ny = p.y + my;
          if (!z.inside(nx, ny) || z.tileSolid(nx, ny) || z.entityAt(nx, ny, (q) => q.solid && q !== h.by)) continue;
          p.x = nx; p.y = ny; G.state.pos = { x: nx, y: ny }; moved = true; h.carried++; break;
        }
        if (!moved) return W.endGrab('carried');
        updateLos(z); updateDmap(z);
        if (G.hasAbility('slippery') && h.carried >= h.slipAfter * z.scale) return W.endGrab('slipped');
      }
    }
    if ((h.left -= dt) <= 0) W.endGrab('time');
  }
  // a direction press while held: a blow the hold allows goes ahead (returns false); anything else works at the hold
  function heldPress(z, nx, ny) {
    const h = ST.held;
    const ent = z.entityAt(nx, ny, (e) => e.solid);
    if (ent && ent.kind === 'enemy' && (h.attack === 'any' || (h.attack === 'grabber' && ((ent.redirect && ent.redirect()) || ent) === h.by))) return false;
    if (W._press != null && h.lastPress === W._press) return true;   // one press per key press, not per key repeat
    h.lastPress = W._press; h.presses++;
    z.float(z.player.x, z.player.y, '!', '#f0c080', 0.3);
    if (h.presses >= h.need) W.endGrab('broke');
    return true;
  }
  // what you may do now: 'down' blocks everything; 'held' allows the flash only with attack 'any'; eating blocks blows
  function mayAct(what) {
    if (ST.down) { W.logOnce('status:down', 'You\'re still getting up.', 'muted'); return false; }
    if (ST.held && !(what === 'flash' && ST.held.attack === 'any') && what !== 'eat') { W.logOnce('status:held', 'You can\'t do that with ' + lowerName(ST.held.name) + ' holding on to you.', 'muted'); return false; }
    if (W._eat && what !== 'eat') { W.logOnce('status:eating', 'You\'re still eating.', 'muted'); return false; }
    return true;
  }

  // ---- H10 knockback (also W.hurtPlayer opts.knock) ----
  // Shove the player n scale-1 cells along (dx, dy) (signs are used), x G.knockScale() (0 with `brass`). Stops before
  // a wall, a solid tile or a solid thing; a diagonal doesn't cut corners. The cell you end on runs its onStep.
  // Returns {moved, stop}: stop is what stopped you ({entity} or {tile}) or null. Also kept in W.lastKnock.
  W.knock = (dx, dy, n) => {
    const z = W.zone; if (!z || z.dying) return { moved: 0, stop: null };
    const sx = Math.sign(dx || 0), sy = Math.sign(dy || 0), p = z.player;
    if (n > 0 && !sx && !sy) throw new Error('[world] W.knock needs a direction (dx, dy), got ' + dx + ', ' + dy);
    const steps = Math.round(W.S(n || 0) * G.knockScale());
    let x = p.x, y = p.y, moved = 0, stop = null;
    if (sx || sy) for (let i = 0; i < steps; i++) {
      const nx = x + sx, ny = y + sy;
      if (!z.inside(nx, ny)) { stop = { tile: W.tiles[' '] }; break; }
      const ent = z.entityAt(nx, ny, (e) => e.solid);
      if (ent) { stop = { entity: ent }; break; }
      if (z.tileSolid(nx, ny) || z.steep(x, y, nx, ny)) { stop = { tile: z.tileAt(nx, ny) }; break; }
      if (sx && sy && (z.tileSolid(x + sx, y) || z.tileSolid(x, y + sy))) { stop = { tile: z.tileAt(x + sx, y) }; break; }
      x = nx; y = ny; moved++;
      // every cell you are shoved over runs its onStep (a drop, a trench, an exit), and the shove stops if that
      // moved you, killed you or took you out of the zone
      W._glide = null; W.queued = null;
      arrive(z, x, y);
      if (W.zone !== z || z.dying || z.player.x !== x || z.player.y !== y) { stop = { moved: true }; break; }
    }
    if (z.sliding && moved && W.zone === z && p.x === x && p.y === y) { z.sliding.x = x; z.sliding.y = y; if (!z.tileAt(x, y).slip) slideEnd(z, null); }   // shoved while sliding: it goes on from there
    if (steps === 0 && n > 0 && G.knockScale() === 0) console.log('[gear] brass: knock of', n, 'stopped');
    return (W.lastKnock = { moved, stop });
  };

  // ---- H2 hostile projectiles and lobs ----
  // A creature's projectile or lob landing on you: W.afterDef(damage), x G.fallScale() if `falls`, x 0.5 with `heatproof`
  // if `burns`. It is a hit (blockable) unless `hazard: true`; `blockable: true/false` says so outright. `knock` (n, or
  // {dx, dy, n}; direction defaults to the projectile's), `down` (s) and `dark` ({n, s}) go to W.hurtPlayer. Returns hp lost.
  W.hostileHit = (p, z) => {
    z = z || W.zone;
    let n = W.afterDef(p.damage);
    if (n > 0 && p.falls) n *= G.fallScale();
    if (n > 0 && p.burns && G.hasAbility('heatproof')) { n *= 0.5; console.log('[gear] heatproof: burn halved', p.name || ''); }
    if (n > 0 && G.hasAbility('oilskin')) n *= 2 / 3;   // Tobble's oilskin trousers (js/content/legwear.js)
    const opts = {};
    if (p.blockable != null ? p.blockable : !p.hazard) opts.hit = true;
    if (p.by) opts.by = p.by;
    if (p.knock) opts.knock = typeof p.knock === 'number' ? { dx: p.dx || 0, dy: p.dy || 0, n: p.knock } : Object.assign({ dx: p.dx || 0, dy: p.dy || 0 }, p.knock);
    if (p.down) opts.down = p.down;
    if (p.dark) opts.dark = p.dark;
    return W.hurtPlayer(n > 0 ? Math.max(1, Math.round(n)) : 0, p.name || 'something', opts);
  };
  // W.lob(z, from {x, y}, to {x, y}, t (s), spec): something thrown over everything, landing on `to` (or spec.cells) after
  // t s (scaled clock). Its landing cells get a 'shadow' tell that grows over the flight; the thing (spec.glyph 'o',
  // spec.color) is drawn partway along. If you are on a landing cell when it lands, W.hostileHit(spec) (a hazard unless blockable: true; spec.damage,
  // falls, burns, blockable, hazard, knock, down, dark, name, by). Then spec.onLand(z, tg, hitYou). Returns the telegraph.
  W.lob = (z, from, to, t, spec = {}) => {
    z = z || W.zone;
    if (!(t > 0)) throw new Error('[world] W.lob needs a flight time > 0, got ' + t);
    const cells = spec.cells || [{ x: to.x, y: to.y }];
    return z.telegraph(cells, t, (cs, zz) => {
      let onYou = cs.some((c) => c.x === zz.player.x && c.y === zz.player.y);
      if (onYou && spec.by && !spec.by.dead && G.turnsBack && G.turnsBack(from, zz, spec.name)) {   // back it goes, over everything, to whoever threw it
        onYou = false; const b = spec.by; W.lob(zz, { x: zz.player.x, y: zz.player.y }, { x: b.x, y: b.y }, 0.5, { glyph: spec.glyph, color: spec.color, shadowColor: '#3a5a4a', damage: 0, onLand: () => { if (!b.dead && W.zone === zz) W.damageEnemy(b, 10 + G.stats().atk, { src: 'spell' }); } });
        if (!spec.onLand) return; return spec.onLand(zz, cs, false);
      }
      if (onYou && spec.damage > 0) {
        const dx = Math.sign(to.x - from.x), dy = Math.sign(to.y - from.y);
        const hit = Object.assign({ hazard: true, dx, dy }, spec);
        if (!dx && !dy) delete hit.knock;   // dropped straight down (from == to): no direction to push you in (review)
        W.hostileHit(hit, zz);   // a lob is a hazard unless spec says blockable: true
      }
      if (spec.onLand) spec.onLand(zz, cs, onYou);
    }, spec.shadowColor, { style: 'shadow', tag: spec.tag, lob: { x0: from.x, y0: from.y, x1: to.x, y1: to.y, glyph: spec.glyph || 'o', color: spec.color || '#d8d0b0' } });
  };
  // A blow toward a `reflect` projectile coming at you within W.REFLECT (scale-1 cells, along your facing, within 45
  // degrees of it) turns it back: the nearest such projectile, or null.
  function reflectTarget(z, p, fx, fy) {
    let best = null, bd = Infinity;
    for (const q of z.projectiles) {
      if (q.fromPlayer || !q.reflect) continue;
      const ox = q.x - p.x, oy = q.y - p.y, along = ox * fx + oy * fy, across = Math.abs(ox * fy - oy * fx);
      if (along < 1 || across > along) continue;
      if (q.dx * -ox + q.dy * -oy <= 0) continue;   // going away from you
      const d = Math.max(Math.abs(ox), Math.abs(oy)) - q.acc;
      if (d <= W.S(W.REFLECT) + 1e-9 && d < bd) { bd = d; best = q; }
    }
    return best;
  }
  // Turn a creature's projectile back: it is yours now (it hits creatures), going the way it came, with its damage;
  // `reflectTo` (an entity) makes it home on that; its onReflect(z, q, how) runs (how: 'blow' or 'ward').
  function reflectProjectile(z, q, how) {
    q.fromPlayer = true; q.dx = -q.dx; q.dy = -q.dy; q.dist = 0; q.acc = 0; q.reflected = how;
    if (q.reflectTo) q.homing = q.reflectTo; else if (q.sent) G.realm.turnShot(z, q, -q.sent[0], -q.sent[1]);   // sent at a slant (js/content/realm/core.js): back up the same line
    z.float(z.player.x, z.player.y, '!', '#fff2a8', 0.5);
    W.logOnce('reflect:' + (q.name || ''), how === 'ward' ? 'The ward catches ' + lowerName(q.name) + ' and throws it back.' : how === 'shield' ? 'Your shield sends ' + lowerName(q.name) + ' back the way it came.' : 'You knock ' + lowerName(q.name) + ' back the way it came.', 'c-good');
    console.log('[world] reflect:', q.name || 'a projectile', 'turned back by', how, 'in', z.id);
    if (q.onReflect) q.onReflect(z, q, how);
  }

  // ---- H6 thefts and carriers ----
  // W.steal(e, what): takes it from the player and e carries it (e.carrying = {fireflies?, item?, slot?, food?, carry?}).
  // what: {fireflies: n} (from the jar, at most what's in it) | {item: id} (a worn piece leaves its slot) | {food: true}
  // (your smallest food) | {carry: 'embers'} (just a carried thing, nothing taken: a boss's own); plus glow (colour),
  // glyph (e.glyph while it carries), text (the log line). The carrier glows. Killing it, or dazing it (any stun), drops
  // what it has as a pickup (a `carry` only drops when content calls W.dropCarried). If it gets away (content removes
  // it), fireflies and food are gone; a stolen item always comes back (W.returnStolen) on leaving the zone, on loading,
  // or when content resets a fight. Stolen items are kept in G.state.stolen so a reload can't lose them. Returns
  // e.carrying, or null if there was nothing to take.
  const stolenList = () => G.state.stolen || (G.state.stolen = []);
  W.steal = (e, what = {}) => {
    const z = W.zone; if (!z || !e) return null;
    if (e.carrying) return null;   // one thing at a time
    const c = {};
    let text;
    if (what.fireflies != null) {
      const n = Math.min(Math.floor(what.fireflies), G.ff());
      if (!(n > 0)) return null;
      G.spend(n); c.fireflies = n;
      z.float(e.x, e.y, '-' + n, '#f4d35e', 0.9);
      text = W.theName(e.name) + ' snatches ' + n + ' ' + G.pl(n, 'firefly', 'fireflies') + ' out of the jar.';
    } else if (what.item) {
      const id = what.item, d = G.data.items[id];
      if (!d) throw new Error('[steal] unknown item ' + id);
      if (!G.has(id)) return null;
      const slot = G.SLOTS.find((sl) => G.state.equip[sl] === id) || null;
      G.take(id, 1); c.item = id; c.slot = slot;
      if (slot && G.state.equip[slot] === id) { G.state.equip[slot] = null; G.emit('item', id, 0); }   // you owned two: the worn one is the one taken (and stats refresh)
      stolenList().push({ id, slot, by: e.enemy || e.id, zone: z.id });
      text = W.theName(e.name) + ' takes ' + lowerName(d.name) + '.';
    } else if (what.food) {
      const foods = Object.keys(G.state.inv).map((id) => G.data.items[id]).filter((d) => d && d.heal > 0).sort((a, b) => a.heal - b.heal);
      if (!foods.length) return null;
      G.take(foods[0].id, 1); c.item = foods[0].id; c.food = true;
      text = W.theName(e.name) + ' grabs ' + lowerName(foods[0].name) + ' and runs.';
    } else if (what.carry) { c.carry = what.carry; }
    else throw new Error('[steal] W.steal needs fireflies, item, food or carry');
    e.carrying = c;
    e._carryLight = e.light || null; e._carryGlyph = e.glyph;
    e.light = Object.assign(prepLight(scaleLight({ radius: 1.2, color: what.glow || (c.fireflies ? '#f4d35e' : c.carry ? '#ff9a40' : '#e8dcb0'), intensity: 0.6, flicker: 0.2 }, e._S || 1)), { noEnv: true });
    if (what.glyph) e.glyph = what.glyph;
    if (!c.carry) W.log(what.text || text, 'c-bad');
    console.log('[steal]', e.enemy || e.id, 'took', JSON.stringify(c), 'in', z.id);
    return c;
  };
  // e lets go of what it carries: as a pickup on its cell (unless `lose`: gone, e.g. it got away). Logs it.
  W.dropCarried = (e, z, lose) => {
    z = z || W.zone; const c = e && e.carrying; if (!c) return null;
    e.carrying = null; e.light = e._carryLight || null; e.glyph = e._carryGlyph || e.glyph;
    if (c.carry || !z) return c;
    if (lose) { console.log('[steal]', e.enemy || e.id, 'got away with', JSON.stringify(c)); return c; }
    // a dead carrier drops it where it fell; a live (dazed) one beside it, on the free cell nearest you, so you can reach it
    let at = { x: e.x, y: e.y };
    if (!e.dead && z.entities.includes(e)) {
      const p = z.player, free = (x, y) => z.inside(x, y) && !z.tileSolid(x, y) && !z.blocked(x, y) && !W.occupies(e, x, y) && !(x === p.x && y === p.y);
      const cand = [];
      for (const c of (isBig(e) ? W.spriteCells(e) : [{ x: e.x, y: e.y }])) for (const [dx, dy] of DIRS8) if (free(c.x + dx, c.y + dy)) cand.push({ x: c.x + dx, y: c.y + dy });
      cand.sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
      if (cand.length) at = cand[0];
    }
    const spec = { kind: 'pickup', id: 'dropped-' + (e._uid || e.id) + '-' + Math.round(z.t * 10), x: at.x, y: at.y, respawns: true };
    if (c.fireflies) Object.assign(spec, { fireflies: c.fireflies });
    else {
      const d = G.data.items[c.item];
      Object.assign(spec, { item: c.item, q: 1, name: d.name, glyph: d.glyph || '*', text: 'You get ' + lowerName(d.name) + ' back.' });
      if (!c.food) spec.onTake = () => recovered(c);
    }
    z.spawn(spec);
    W.log(W.theName(e.name) + ' drops ' + (c.fireflies ? 'the fireflies' : lowerName(G.data.items[c.item].name)) + '.', 'c-good');
    console.log('[steal]', e.enemy || e.id, 'dropped', JSON.stringify(c), 'at', e.x + ',' + e.y, 'in', z.id);
    return c;
  };
  // a stolen item picked back up: off the stolen list, back in the slot it was taken from
  function recovered(c) {
    const L = stolenList(), i = L.findIndex((s) => s.id === c.item);
    if (i >= 0) L.splice(i, 1);
    if (c.slot && G.has(c.item) && !G.wornIn(c.item)) G.equip(c.item, c.slot);
    console.log('[steal] recovered', c.item, c.slot ? 'into ' + c.slot : '');
  }
  // Give back every stolen item (into its slot). Content calls it when a fight resets; the engine on zone change and load.
  W.returnStolen = (why) => {
    const L = stolenList(); if (!L.length) return 0;
    const n = L.length;
    for (const s of L.splice(0)) {
      // a dazed thief may have dropped it already: the copy on the floor goes, so you don't end up with two (review)
      if (W.zone) for (const d of W.zone.entities.slice()) if (d.kind === 'pickup' && d.item === s.id && String(d.id).startsWith('dropped-')) W.zone.remove(d);
      G.give(s.id, 1, true);
      if (s.slot && !G.wornIn(s.id) && G.data.items[s.id] && G.data.items[s.id].slot === G.slotKind(s.slot)) G.equip(s.id, s.slot);
      if (W.zone) W.log('You get ' + lowerName(G.data.items[s.id].name) + ' back.', 'c-good');
      console.log('[steal] returned', s.id, 'taken by', s.by, 'in', s.zone, '(' + (why || 'reset') + ')');
    }
    if (W.zone) for (const e of W.zone.entities) if (e.carrying && e.carrying.item && !e.carrying.food) { e.carrying = null; e.light = e._carryLight || null; e.glyph = e._carryGlyph || e.glyph; }
    return n;
  };
  G.on('load', () => { ST = {}; W._eat = null; if (G.state.stolen && G.state.stolen.length) W.returnStolen('load'); });

  // ---- H7 habits: what you did this zone visit, for creatures that read it ----
  // W.habit.note(tag, data) records {tag, t, x, y, data} (the engine notes 'flash' {tell: the tag of a tagged tell
  // that was showing, or null}, 'eat' {item}, 'cast' {spell}, 'verb' {verb}); content notes its own ('spark' {side},
  // 'hide' {stone}, 'gape' {answer}). count(tag), last(tag) -> the newest record or null, list(tag), streak(tag, key):
  // with key, how many of the newest `tag` records in a row have the same data[key] as the newest one; without key,
  // how many of the newest records of any tag in a row are `tag`. Reset on zone enter.
  W.habit = {
    log: [],
    note(tag, data) {
      if (!tag || typeof tag !== 'string') throw new Error('[habit] note needs a tag');
      const z = W.zone, r = { tag, t: z ? z.t : 0, x: z ? z.player.x : 0, y: z ? z.player.y : 0, data: data || {} };
      this.log.push(r); if (this.log.length > 300) this.log.shift();
      return r;
    },
    list(tag) { return this.log.filter((r) => r.tag === tag); },
    count(tag) { return this.list(tag).length; },
    last(tag) { for (let i = this.log.length - 1; i >= 0; i--) if (this.log[i].tag === tag) return this.log[i]; return null; },
    streak(tag, key) {
      if (key == null) { let n = 0; for (let i = this.log.length - 1; i >= 0 && this.log[i].tag === tag; i--) n++; return n; }
      const L = this.list(tag); if (!L.length) return 0;
      const v = L[L.length - 1].data[key]; let n = 0;
      for (let i = L.length - 1; i >= 0 && L[i].data[key] === v; i--) n++;
      return n;
    },
    reset() { this.log = []; },
  };

  // ---- H8 movement: fliers (flies, grounded; see Z.tileSolid and W.attack) and blinkers ----
  // W.ai.blink(e, z, spot {x, y}): e fades out over BLINK_FADE s (not solid, not drawn once gone), a glow shows at spot
  // for BLINK_GLOW s (real light, env too; e.blinkColor), then it appears there (waiting while the cell is taken, and
  // back where it started if that lasts 1.5 s). Its AI doesn't run meanwhile. Returns false if it is already blinking.
  // (W.ai is created in the enemies section below, which hangs these on it)
  const aiBlink = (e, z, spot) => {
    if (e._blink) return false;
    if (!z.inside(spot.x, spot.y) || z.tileSolid(spot.x, spot.y, e)) throw new Error('[world] W.ai.blink: ' + (e.enemy || e.id) + ' can\'t appear at ' + spot.x + ',' + spot.y + ' (a solid tile or off the map)');
    e._blink = { t: 0, to: { x: spot.x, y: spot.y }, from: { x: e.x, y: e.y }, gone: false, glow: null, solid: e.solid };
    return true;
  };
  function blinkFrame(e, z, dt) {
    const b = e._blink; b.t += dt;
    if (b.t < W.BLINK_FADE) { e.fade = 1 - b.t / W.BLINK_FADE; return; }
    if (!b.gone) {
      b.gone = true; e.hidden = true; e.solid = false; e.fade = null; e._blinkGone = true;
      b.glow = z.spawn({ kind: 'thing', id: 'blink-glow-' + e._uid, x: b.to.x, y: b.to.y, solid: false, hidden: true, name: 'a faint glow', light: { radius: 1.5, color: e.blinkColor || '#9fb0ff', intensity: 0.7, flicker: 0.1 } });
    }
    if (b.t < W.BLINK_FADE + W.BLINK_GLOW) return;
    const free = (x, y) => { const ox = e.x, oy = e.y; e.x = x; e.y = y; const cells = isBig(e) ? W.spriteCells(e) : [{ x, y }]; e.x = ox; e.y = oy;
      return cells.every((c) => z.inside(c.x, c.y) && !z.blocked(c.x, c.y, e) && !(z.player.x === c.x && z.player.y === c.y)); };
    let at = free(b.to.x, b.to.y) ? b.to : null;
    if (!at && b.t >= W.BLINK_FADE + W.BLINK_GLOW + 1.5 && free(b.from.x, b.from.y)) at = b.from;
    // both taken for a while: the nearest free cell around either (a creature must never stay invisible; review)
    if (!at && b.t >= W.BLINK_FADE + W.BLINK_GLOW + 3) {
      for (let r = 1; r <= 8 && !at; r++) for (const o of [b.to, b.from]) {
        for (let dy = -r; dy <= r && !at; dy++) for (let dx = -r; dx <= r && !at; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && free(o.x + dx, o.y + dy)) at = { x: o.x + dx, y: o.y + dy };
        if (at) break;
      }
      if (at) console.log('[world] blink:', e.enemy || e.id, 'had nowhere to appear: nearest free cell', at.x + ',' + at.y);
      else if (b.t >= W.BLINK_FADE + W.BLINK_GLOW + 6) throw new Error('[world] blink: ' + (e.enemy || e.id) + ' has no free cell within 8 of its spot or start in ' + z.id);
    }
    if (!at) return;
    if (b.glow) z.remove(b.glow);
    e.x = at.x; e.y = at.y; e.hidden = false; e.solid = b.solid; delete e._blink; delete e._blinkGone;
    console.log('[world] blink:', e.enemy || e.id, b.from.x + ',' + b.from.y, '->', at.x + ',' + at.y, 'in', z.id);
  }

  // ======================================================================
  // death + respawn
  // ======================================================================
  // Death settles the saved state at once (penalty, full hp, respawn position), so a save or
  // reload during the 2.6 s animation cannot dodge it; the animation then just plays out.
  function die(z, src) {
    const def = z.def;
    let to;
    if (def.respawn) to = Object.assign({ zone: def.id }, def.respawn);
    else if (G.state.respawn && G.data.zones[G.state.respawn.zone]) to = G.state.respawn;
    else to = { zone: def.id, x: def.spawn.x, y: def.spawn.y };
    // a respawn point saved before its zone was rebuilt may now be a wall: wake at that zone's spawn
    if (!W.standable(G.data.zones[to.zone], to.x, to.y)) {
      const d2 = G.data.zones[to.zone];
      console.warn('[world] respawn point', to.zone, to.x + ',' + to.y, 'is not walkable (zone rebuilt?): using its spawn');
      to = { zone: to.zone, x: d2.spawn.x, y: d2.spawn.y };
    }
    const lost = def.keepsJar ? 0 : Math.floor(G.ff() * 0.1);   // keepsJar: dying here costs nothing you came with
    if (lost > 0) G.spend(lost);
    G.state.hp = G.stats().maxHp;
    G.state.zone = to.zone; G.state.pos = { x: to.x, y: to.y };
    z.dying = { t: 0, life: 2.6, to, lost, kept: !!def.keepsJar }; slideEnd(z, null);
    pendingEnter = null;
    W.held.clear(); W.queued = null;
    W.status.clear(null, 'death'); W._eat = null;
    G.addCount('deaths');
    W.log(W.playerDeathText(), 'c-bad');
    console.log('[world] player died in', z.id, 'to', src, '- respawn at', to.zone, to.x + ',' + to.y, 'lost', lost);
  }
  // by day (after dawn) there is no dark to take you
  W.playerDeathText = () => (G.flag('dawn') ? 'You black out.' : 'The dark takes you.');
  function respawn() {
    const { to, lost, kept } = W.zone.dying;
    G.enterZone(to.zone, to.x, to.y);
    const wake = G.flag('dawn') ? 'You wake up somewhere safe.' : 'You wake up somewhere less dark.';
    W.log(kept ? wake : lost > 0
      ? wake + ' The jar tipped over on the way, and ' + G.fmt(lost) + ' ' + G.pl(lost, 'firefly', 'fireflies') + ' wandered off.'
      : wake + ' The jar was empty, so nothing spilled.', 'muted');
  }

  // ======================================================================
  // enemies
  // ======================================================================
  // G.registerEnemy (core) stores defs; the `enemy` kind copies a def into each instance.
  const ENEMY_DEFAULTS = { hp: 5, atk: 1, def: 0, speed: 1, attackSpeed: 1, ai: 'chase', sight: 6, drops: {}, glyph: 'e', color: '#d0a070' };
  // enemy stats in scale-1 units that are multiplied by the zone's scale at spawn (and in phases)
  const SCALED_STATS = ['speed', 'sight', 'leash'];
  W.ai = {};
  W.ai.blink = aiBlink;                         // H8, defined with the behaviour hooks above
  W.ai.blinking = (e) => !!(e && e._blink);
  // Multi-cell movers (11-world-engine.md "Multi-cell movers"): an entity with `sprite` +
  // `footprint: true` may move by (dx, dy) only if every silhouette cell's destination is inside the
  // map, not a solid tile for it (respects `swims`), not another solid entity, and not the player.
  // A 1-cell entity checks only its own destination, as before.
  const isBig = (e) => !!(e.footprint && e.sprite);
  function bodyFits(e, z, dx, dy) {
    const walks = z.hasUp && !e.climbs && !e.flies;   // `climbs`: height is nothing to it
    if (!isBig(e)) return !z.blocked(e.x + dx, e.y + dy, e) && !(walks && z.steep(e.x, e.y, e.x + dx, e.y + dy));
    for (const c of W.spriteCells(e)) if (z.blocked(c.x + dx, c.y + dy, e) || (walks && z.steep(c.x, c.y, c.x + dx, c.y + dy))) return false;
    return true;
  }
  W.ai.canStep = bodyFits;
  W.ai.mapFor = mapFor;   // (e, z): the distance map this creature should walk down
  // Distance-map value of an entity shifted by (dx, dy): its own cell, or for a footprint the body
  // cell nearest the player (so a big creature closes in until any part of it is next to you).
  function distOf(e, z, dx, dy) {
    const map = mapFor(e, z);
    if (!isBig(e)) return map[(e.y + dy) * z.w + e.x + dx];
    let best = -1;
    for (const c of W.spriteCells(e)) {
      const x = c.x + dx, y = c.y + dy; if (!z.inside(x, y)) continue;
      const d = map[y * z.w + x];
      if (d >= 0 && (best < 0 || d < best)) best = d;
    }
    return best;
  }
  // Step the enemy one cell (if its move cooldown is ready). Returns true if it moved.
  W.ai.step = (e, z, dx, dy) => {
    if (e.moveCd > 0 || (!dx && !dy)) return false;
    const nx = e.x + dx, ny = e.y + dy;
    if (!bodyFits(e, z, dx, dy)) return false;
    if (dx && dy && !(bodyFits(e, z, dx, 0) && bodyFits(e, z, 0, dy))) return false;   // no cutting corners
    if (e.lightAverse && z.envLightAt(nx, ny) > W.LIGHT_AVERSE_MAX && z.envLightAt(nx, ny) >= z.envLightAt(e.x, e.y)) return false;
    // same screen speed both ways as the player (W.VERT_STEP): a straight up/down step takes longer
    e.moveCd = (1 / Math.max(0.05, e.speed)) * stepMul(dx, dy); e.x = nx; e.y = ny;
    creatureSlips(e, z, dx, dy);
    return true;
  };
  // A creature that steps on to slippery ground goes on that way until something stops it, unless it is `sure` or flies.
  // Its own mind waits meanwhile. (Only for steps by W.ai.step and the built-in AIs: one that sets e.x itself doesn't slip.)
  function creatureSlips(e, z, dx, dy) {
    const t = z.tileAt(e.x, e.y); if (!t.slip || e.sure || e.flies) { e.sliding = null; return; }
    e.sliding = { dx, dy, x: e.x, y: e.y }; e.moveCd = (t.slipEvery || W.SLIP / Math.max(0.05, e.speed)) * stepMul(dx, dy);
  }
  function creatureSlides(e, z) {
    const { dx, dy, x, y } = e.sliding; if (e.x !== x || e.y !== y) { e.sliding = null; return; }   // something else moved it
    if (e.moveCd > 0) return;
    if (!bodyFits(e, z, dx, dy) || (dx && dy && !(bodyFits(e, z, dx, 0) && bodyFits(e, z, 0, dy)))) { e.sliding = null; return; }
    e.x += dx; e.y += dy; creatureSlips(e, z, dx, dy); if (!e.sliding) e.moveCd = 1 / Math.max(0.05, e.speed);
  }
  // Choose the neighbour that best fits `score` (lower wins) and step there.
  function stepBest(e, z, score) {
    let best = null, bv = Infinity;
    const order = DIRS8.slice().sort(() => Math.random() - 0.5);
    for (const [dx, dy] of order) {
      const nx = e.x + dx, ny = e.y + dy;
      if (!bodyFits(e, z, dx, dy)) continue;
      if (dx && dy && !(bodyFits(e, z, dx, 0) && bodyFits(e, z, 0, dy))) continue;
      const v = score(nx, ny); if (v == null) continue;
      if (v < bv) { bv = v; best = [dx, dy]; }
    }
    return best ? W.ai.step(e, z, best[0], best[1]) : false;
  }
  // next to the player (orthogonally); a footprint counts from any of its cells
  // and able to reach across, where the ground has heights
  const beside = (z, x, y) => Math.abs(x - z.player.x) + Math.abs(y - z.player.y) === 1;
  const adjacent = (e, z) => (isBig(e)
    ? W.spriteCells(e).some((c) => beside(z, c.x, c.y) && (!z.hasUp || W.reaches(z, e, c, false)))
    : beside(z, e.x, e.y) && (!z.hasUp || W.reaches(z, e, e, false)));
  // Melee the player if adjacent and the attack cooldown is ready.
  W.ai.melee = (e, z) => {
    if (!adjacent(e, z)) { e.wasAdj = false; return false; }
    if (!e.wasAdj) { e.wasAdj = true; e.atkCd = Math.max(e.atkCd, 0.35); }   // a beat to react
    if (e.atkCd > 0) return false;
    e.atkCd = 1 / Math.max(0.05, e.attackSpeed);
    e.lunge = 0.12;
    enemyMelee(e, z);
    return true;
  };
  // A route map for box-bodied creatures (footprintBox): steps from each anchor cell where the whole box fits on open
  // tiles to a place where the box is next to the player. The player's own map counts one-cell gaps a 3x3 body can't
  // pass, so a big creature walked downhill into a gap and stalled there (twilight review 2026-12-18: warriors stuck on
  // single brambles beside you, a free target). One map per box shape, rebuilt when the player moves.
  function boxMap(e, z) {
    const S = spriteOf(e), a = spriteAnchor(e, S), p = z.player, walks = z.hasUp && !e.climbs && !e.flies;
    const shape = S.w + 'x' + S.h + '@' + a.x + ',' + a.y + (walks ? '' : '^') + (z.hasUp && e.tall ? 't' : ''), key = p.x + ',' + p.y;
    z._boxMaps = z._boxMaps || {};
    const old = z._boxMaps[shape];
    if (old && old.key === key) return old.d;
    // the box stepping from anchor (x, y) by (dx, dy): is any of it too steep?
    const steep = (x, y, dx, dy) => { for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) if (z.steep(x - a.x + i, y - a.y + j, x - a.x + i + dx, y - a.y + j + dy)) return true; return false; };
    const W0 = z.w, H0 = z.h, memo = new Uint8Array(W0 * H0), fits = (x, y) => { const i = y * W0 + x; return (memo[i] || (memo[i] = room(x, y) ? 1 : 2)) === 1; }, room = (x, y) => {
      for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) { const cx = x - a.x + i, cy = y - a.y + j; if (!z.inside(cx, cy) || z.tileSolid(cx, cy)) return false; if (cx === p.x && cy === p.y) return false; }
      return true;
    };
    const d = new Int16Array(W0 * H0).fill(-1), q = [];
    // goals: the box fits and one of its cells is orthogonally next to the player
    for (let y = p.y - a.y - S.h; y <= p.y + S.h; y++) for (let x = p.x - a.x - S.w; x <= p.x + S.w; x++) {
      if (!z.inside(x, y) || !fits(x, y)) continue;
      let next = false;
      for (let j = 0; j < S.h && !next; j++) for (let i = 0; i < S.w; i++) { const cx = x - a.x + i, cy = y - a.y + j; if (Math.abs(cx - p.x) + Math.abs(cy - p.y) === 1 && (!z.hasUp || W.reaches(z, e, { x: cx, y: cy }, false))) { next = true; break; } }
      if (next) { d[y * W0 + x] = 0; q.push(y * W0 + x); }
    }
    for (let k = 0; k < q.length; k++) {
      const c = q[k], x = c % W0, y = (c - x) / W0, v = d[c];
      if (v >= (z.big ? 40 * z.scale : 400)) break;   // a big zone: as far as the player's own map goes
      for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, n = ny * W0 + nx; if (!z.inside(nx, ny) || d[n] >= 0 || !fits(nx, ny) || (walks && steep(nx, ny, -dx, -dy))) continue; d[n] = v + 1; q.push(n); }
    }
    z._boxMaps[shape] = { key, d };
    return d;
  }
  W.ai.chase = (e, z) => {
    if (!e.engaged) return W.ai.wander(e, z, 0.25);
    const tgt = W.targetFor(e, z);
    if (tgt !== z.player) return chaseDecoy(e, z, tgt);
    if (W.ai.melee(e, z)) return;
    if (adjacent(e, z) || e.moveCd > 0) return;
    if (e.footprintBox && e.sprite && e.footprint) {
      const bm = boxMap(e, z), hereB = bm[e.y * z.w + e.x];
      if (hereB > 0) { stepBest(e, z, (x, y) => { const v = bm[y * z.w + x]; return v >= 0 && v < hereB ? v : v === hereB ? 50 : null; }); return; }
    }
    const here = distOf(e, z, 0, 0);
    if (here < 0) {   // no path known: go straight-ish
      const dx = Math.sign(z.player.x - e.x), dy = Math.sign(z.player.y - e.y);
      if (!(dx && W.ai.step(e, z, dx, 0)) && dy) W.ai.step(e, z, 0, dy);
      return;
    }
    // downhill on the distance map; a sideways step (same distance) only if nothing better
    stepBest(e, z, (x, y) => { const d = distOf(e, z, x - e.x, y - e.y); return d >= 0 && d < here ? d : d === here ? 50 : null; });
  };
  // A creature going for a decoy (the old scarecrow): hits it when next to it, else steps closer.
  function chaseDecoy(e, z, d) {
    if (Math.abs(e.x - d.x) + Math.abs(e.y - d.y) === 1) {
      if (e.atkCd > 0) return;
      e.atkCd = 1 / Math.max(0.05, e.attackSpeed); e.lunge = 0.12;
      W.hurtDecoy(d, e.atk || 1, e, z);
      return;
    }
    if (e.moveCd > 0) return;
    const here = W.screenDist(d.x - e.x, d.y - e.y);
    stepBest(e, z, (x, y) => { const v = W.screenDist(d.x - x, d.y - y); return v < here ? v : null; });
  }
  W.ai.wander = (e, z, rate = 0.6) => {
    if (e.engaged && e.ai === 'wander') { if (W.ai.melee(e, z)) return; if (Math.random() < 0.5) return W.ai.chase(e, z); }
    if (e.moveCd > 0) return;
    if (Math.random() > rate) { e.moveCd = 1 / Math.max(0.05, e.speed); return; }
    const home = e.home || { x: e.x, y: e.y }, leash = e.leash || 6 * (e._S || 1);
    stepBest(e, z, (x, y) => (Math.abs(x - home.x) + Math.abs(y - home.y) > leash ? null : Math.random()));
  };
  W.ai.guard = (e, z) => {
    const S = e._S || 1, leash = e.leash || 6 * S;
    const pd = Math.abs(z.player.x - e.home.x) + Math.abs(z.player.y - e.home.y);
    if (e.engaged && pd <= leash + S) return W.ai.chase(e, z);
    e.engaged = false;
    if (W.ai.melee(e, z)) return;
    if (e.x !== e.home.x || e.y !== e.home.y) stepBest(e, z, (x, y) => Math.abs(x - e.home.x) + Math.abs(y - e.home.y));
  };
  W.ai.skittish = (e, z) => {
    if (e.angry > 0) return W.ai.chase(e, z);
    if (!e.engaged) return W.ai.wander(e, z, 0.4);
    const here = distOf(e, z, 0, 0);
    stepBest(e, z, (x, y) => { const d = distOf(e, z, x - e.x, y - e.y); return d < 0 ? -99 : (d >= here ? -d : null); });
  };
  // lightAverse: if standing in light, scurry toward the darkest neighbour first.
  function fleeLight(e, z) {
    if (z.envLightAt(e.x, e.y) <= W.LIGHT_AVERSE_MAX || e.moveCd > 0) return false;
    let best = null, bv = z.envLightAt(e.x, e.y);
    for (const [dx, dy] of DIRS8) {
      const nx = e.x + dx, ny = e.y + dy;
      if (!bodyFits(e, z, dx, dy)) continue;
      if (dx && dy && !(bodyFits(e, z, dx, 0) && bodyFits(e, z, 0, dy))) continue;
      const v = z.envLightAt(nx, ny); if (v < bv) { bv = v; best = [dx, dy]; }
    }
    if (!best) return false;
    e.x += best[0]; e.y += best[1]; e.moveCd = (1 / Math.max(0.05, e.speed)) * stepMul(best[0], best[1]); creatureSlips(e, z, best[0], best[1]);
    return true;
  }
  // gear abilities read once per W.update frame
  let quietNow = false, nightkinNow = false, stillNow = false, eyespotsNow = false, seenNow = 1, kinNow = false, waitNow = 0;
  // G.tune('noticeWait') seconds (the footman's coat, js/content/realm/lich-gear.js): an ordinary creature that notices you stands and looks for that long before
  // it does anything. Once a meeting: `_known`, until it hasn't had you in sight for LOOK_AGAIN s. Kept with the coat off as well, where it changes nothing, so that
  // putting it on in a fight stops nobody. Not one you've hit, not with a boss about, and not `noWait`; an ai that takes no arguments does nothing by itself.
  // When it notices you: at its `sight`. Many realm creatures don't go by that, and those say when in `heeds: (e, z, d, sees) => ...`: d columns off, sees: in your
  // line of sight. It has to be true no later than the first frame their ai does something about you, and not long before: two seconds of looking from across the hall are
  // over by the time you get there. (gearwait in tools/realm/lich-gear.js walks up to every kind and measures it.)
  W.LOOK_NEAR = 23; W.LOOK_AGAIN = 8;
  function looksFirst(e, z, dt, dist, sees, sight) {
    const own = typeof e.ai === 'function'; if (e.boss || e.noWait || (own && !e.ai.length)) return false;
    if (e._known || e.angry > 0) { e._known = true; e._lost = e.angry > 0 || (sees && dist <= Math.max(sight, 2 * W.LOOK_NEAR)) ? 0 : (e._lost || 0) + dt; if (e._lost > W.LOOK_AGAIN) { e._known = false; e._looked = 0; } return false; }
    if (z.dying || (!e.heeds && e.really && e.really(e, z))) return false;   // still taken for a rock or a stump: it gets up as ever, and looks then
    if (!(e.heeds ? e.heeds(e, z, Math.hypot(e.x - z.player.x, (e.y - z.player.y) * W.CELL_ASPECT), sees) : (sees && dist <= (own ? Math.max(sight, W.LOOK_NEAR) : sight)) || (own && e.engaged))) return false;
    if (!e._looked && waitNow > 0) z.float(e.x, e.y - 1, '?', '#e0d8b0', 0.9); e._looked = (e._looked || 0) + dt; if (e._looked < waitNow) return true; e._known = true; return false;
  }
  function updateEnemy(e, z, dt) {
    e.moveCd -= dt; e.atkCd -= dt; if (e.hitT > 0) e.hitT -= dt; if (e.lunge > 0) e.lunge -= dt;
    if (e.angry > 0) e.angry -= dt;
    if (e.dazzleImmune > 0) e.dazzleImmune -= dt;
    if (!adjacent(e, z)) e.wasAdj = false;
    // H6: a dazed carrier drops what it carries (a `carry` of its own stays until content drops it)
    if (e.carrying && e.stun > 0 && !e.carrying.carry) W.dropCarried(e, z);
    if (e._blink) { blinkFrame(e, z, dt); return; }   // H8: no AI while blinking
    if (e.sliding) { creatureSlides(e, z); if (e.sliding) { if (e.stun > 0) e.stun -= dt; return; } }
    if (e.stun > 0) { e.stun -= dt; return; }
    // awareness: within sight and in the player's line of sight
    const dist = Math.abs(e.x - z.player.x) + Math.abs(e.y - z.player.y);
    const inLos = z.los[e.y * z.w + e.x] === 1;
    // gear ability `quiet` (slippers): noticed only at W.QUIET_SIGHT of the range; once engaged it keeps up as before.
    // `nightkin` (the feather of night): shadows notice you at W.NIGHTKIN_SIGHT of theirs. Neither applies to bosses.
    let sight = (e.ai === 'wander' ? Math.min(e.sight, 3 * (e._S || 1)) : e.sight) * (!e.engaged && quietNow ? W.QUIET_SIGHT : 1);
    if (!e.engaged && !e.boss && e.shadow && nightkinNow) sight *= W.NIGHTKIN_SIGHT;
    // `scarecrow` (the straw hat): after STILL_HIDE s standing still, a creature that hasn't noticed you doesn't
    // while you stay still (not a boss, not one you have hit)
    const taken = kinNow && !e.boss && !(e.angry > 0), hidden = taken || (stillNow && !e.engaged && !e.boss && !(e.angry > 0));
    if (!e.boss) sight *= seenNow; if (looksFirst(e, z, dt, dist, inLos && !hidden && !z.dying, sight)) return;
    if (taken && e.engaged) { e.engaged = false; e.noticed = false; }
    if (!z.dying && dist <= sight && inLos && !hidden) {
      if (!e.engaged) e.engaged = true;
      if (!e.noticed) {
        e.noticed = true;
        // `eyespots` (the moth-wing cloak): the first time it notices you, it stops dead
        if (eyespotsNow && !e.boss && !e._eyespots) { e._eyespots = true; e.stun = Math.max(e.stun || 0, W.EYESPOTS_STUN); z.float(e.x, e.y, '!', '#e0c890', 0.6); }
        if (e.onNotice) e.onNotice(e, z);
      }
      e.lostT = 0;
    } else if (e.engaged && (dist > e.sight * 1.5 * (e.boss ? 1 : seenNow) || !inLos)) {
      e.lostT = (e.lostT || 0) + dt;
      if (e.lostT > 3 && !(e.angry > 0)) { e.engaged = false; e.noticed = false; }
    }
    if (z.dying) return;
    if (e.lightAverse && fleeLight(e, z)) return;
    const ai = typeof e.ai === 'function' ? e.ai : W.ai[e.ai];
    if (!ai) throw new Error('[world] enemy ' + e.enemy + ' has unknown ai "' + e.ai + '"');
    ai(e, z, dt);
  }

  // ======================================================================
  // built-in entity kinds
  // ======================================================================
  G.registerEntityKind('thing', { defaults: { glyph: '▪', color: '#cccccc', solid: true } }); // not '?': that glyph means 'read'

  G.registerEntityKind('enemy', {
    layer: 3,
    init(e, z) {
      const def = G.data.enemies[e.enemy];
      if (!def) throw new Error('[world] unknown enemy id "' + e.enemy + '" (register it with G.registerEnemy)');
      const spec = Object.assign({}, e);
      Object.assign(e, ENEMY_DEFAULTS, def, spec, { kind: 'enemy', enemy: def.id });
      // registry stats are in scale-1 units; a scale-S zone multiplies speed, sight and leash by S
      // unless the spec (or def) says `scaled: false` (then its numbers are used as given)
      const S = e.scaled === false ? 1 : z.scale;
      if (S !== 1) { e.speed *= S; e.sight *= S; e.leash = (e.leash || 6) * S; }
      if (e.boss && e.unique == null) e.unique = true;
      if (e.unique && rec(z, 'dead')[e.id]) return false;
      e.maxHp = e.hp; e.solid = true;
      e.home = { x: e.x, y: e.y };
      e.moveCd = Math.random() / Math.max(0.05, e.speed); e.atkCd = 0; e.phase = 0;
      if (e.phases) e.phases = e.phases.slice().sort((a, b) => b.at - a.at);
    },
  });

  G.registerEntityKind('npc', {
    layer: 2, remember: true, verb: () => 'talk',
    defaults: { glyph: 'h', color: '#e9c46a', solid: true },
    onBump(e, z) {
      if (e.talk) return e.talk(e, z);
      if (e.lines) {
        const lines = (typeof e.lines === 'function' ? e.lines(e, z) : e.lines).map((l) => (typeof l === 'string' ? { who: e.name, text: l } : l));
        return G.ui.dialog(lines, e.choices, e.onDone);
      }
      W.logOnce('npc:' + e.id, (e.name || 'someone') + ' has nothing to say.');
    },
  });

  G.registerEntityKind('exit', {
    layer: 1, remember: true, verb: () => 'go',
    defaults: { glyph: '>', color: '#e9c46a', solid: false },
    onStep(e, z) {
      if (e.requires && !e.requires(e, z)) { W.logOnce('exit:' + e.id, W.txt(e.lockedText, e) || 'The way is shut.', 'muted'); return; }
      if (e.text) W.log(W.txt(e.text, e), 'muted');
      if (!e.to) throw new Error('[world] exit ' + e.id + ' in ' + z.id + ' has no `to`');
      // `at: 'name'` resolves to the target zone def's `entries[name]` = {x, y}, so zones built by
      // different authors can link without knowing each other's coordinates.
      if (e.at) {
        const td = G.data.zones[e.to];
        const p = td && td.entries && td.entries[e.at];
        if (!p) throw new Error('[world] exit ' + e.id + ' in ' + z.id + ' wants entry "' + e.at + '" of zone ' + e.to + ', which does not exist');
        return W.goto(e.to, p.x, p.y);
      }
      W.goto(e.to, e.tx, e.ty);
    },
  });

  // A CHEST DRAWN AS ONE, for the big twilight zones (owner, 2026-12-28: "actual sprites or something instead of a $"): the largest of these that fits. It fits where its
  // cells are open and the open ground round it is all one piece, so it can never shut a way through.
  // `keep`: cells it must leave alone besides, [{ x, y }]. An opened one is drawn open. It is the same whether you're standing beside it or not when the zone loads.
  const CHESTS = [[[' .---. ', '/_____\\', '|__o__|'], ['/=====\\', '|     |', '|_____|']], [['.---.', '[_o_]'], ['/===\\', '[___]']], [['[o]'], ['[_]']]];
  W.chestArt = (e, z, keep) => {
    if (e.sprite || !z.tileSolid) return; const open = (x, y) => z.inside(x, y) && !z.tileSolid(x, y), others = (z.entities || []).filter((o) => o !== e && !o.dead && Math.abs(o.x - e.x) < 24 && Math.abs(o.y - e.y) < 14), taken = (x, y) => (z.player && z.player.x === x && z.player.y === y) || (keep || []).some((c) => c.x === x && c.y === y) || others.some((o) => occupies(o, x, y));
    const set = CHESTS.find(([q]) => { const w = q[0].length, h = q.length, x0 = e.x - (w >> 1), y0 = e.y - h + 1, ring = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!open(x, y) || taken(x, y)) return false;
      for (let x = x0 - 1; x <= x0 + w; x++) ring.push(open(x, y0 - 1)); for (let y = y0; y < y0 + h; y++) ring.push(open(x0 + w, y)); for (let x = x0 + w; x >= x0 - 1; x--) ring.push(open(x, y0 + h)); for (let y = y0 + h - 1; y >= y0; y--) ring.push(open(x0 - 1, y));
      return ring.filter((v, i) => v && !ring[(i + ring.length - 1) % ring.length]).length <= 1 && ring.some(Boolean); }); if (!set) return;
    e.chest = set; e.sprite = set[e.open ? 1 : 0]; e.spriteAnchor = { x: set[0][0].length >> 1, y: set[0].length - 1 }; e.footprint = e.footprintBox = true; e.spriteWhole = true; const wood = e.color; e.spriteColor = (c) => (e.open ? '#8a7450' : c === 'o' ? '#ffe08a' : wood); e.spriteBg = (c, i, j) => (c === ' ' && !e.open ? null : e.open ? '#17120c' : '#38240f');
  };
  G.registerEntityKind('chest', {
    layer: 2, remember: true, verb: (e) => (e.open ? null : 'open'),
    defaults: { glyph: '$', color: '#d9a441', openGlyph: '_', openColor: '#6a5a40', solid: true, name: 'a chest' },
    init(e, z) { const drawn = z.scale >= 3 && '$▣'.includes(e.glyph) && /chest|box|crate|\btin\b/.test(e.name); if (rec(z, 'opened')[e.id]) { e.open = true; e.glyph = e.openGlyph; e.color = e.openColor; } if (drawn) W.chestArt(e, z); },
    onBump(e, z) {
      if (e.open) { W.logOnce('chest:' + e.id, e.emptyText || 'It\'s empty. You already opened it.', 'muted'); return; }
      if (e.requires && !e.requires(e, z)) { W.logOnce('chest:' + e.id, W.txt(e.lockedText, e) || 'It won\'t open.', 'muted'); return; }
      e.open = true; e.glyph = e.openGlyph; e._rgb = rgb(e.openColor); if (e.chest) e.sprite = e.chest[1];
      rec(z, 'opened')[e.id] = true;
      W.log(W.txt(e.text, e) || 'You open ' + e.name + '.', 'c-acc');
      if (e.fireflies) { const n = G.income.pay(e.fireflies); G.gain(n); z.float(e.x, e.y, '+' + G.fmt(n), '#f4d35e', 1.3); W.log('+' + G.fmt(n) + ' fireflies, into the jar.', 'c-ff'); }
      for (const it of e.items || []) { const o = typeof it === 'string' ? { id: it } : it; G.give(o.id, o.q || 1); }
      console.log('[world] chest opened', e.id, 'in', z.id);
      if (e.onOpen) e.onOpen(e, z);
    },
  });

  // Lamp wax (docs/wiki/31-cauldron.md "Lamp wax"): a lit lamp that is not `fightLight` grows one lump of
  // `lampwax` (a cauldron ingredient) per WAX_EVERY seconds of play time, at most one waiting. Standing
  // next to it, or bumping it, scrapes it off. Its clock is G.state.lampWax[zoneId + ':' + lampId] =
  // playTime of the last scrape or of lighting, so wax grows while you are in other zones too.
  W.WAX_EVERY = 300;
  const waxBook = () => G.state.lampWax || (G.state.lampWax = {});
  const waxKey = (e, z) => z.id + ':' + e.id;
  W.lampWaxReady = (e, z) => {
    if (!e.isLit || e.fightLight || e.noWax) return false;   // noWax: e.g. the house fireplace
    const since = waxBook()[waxKey(e, z)];
    return since != null && G.state.playTime - since >= W.WAX_EVERY;
  };
  function scrapeWax(e, z) {
    waxBook()[waxKey(e, z)] = G.state.playTime;
    G.give('lampwax', 1, true);
    z.float(e.x, e.y, '+wax', '#f2ead0', 1.1);
    W.log('You scrape a lump of wax off ' + e.name.replace(/^(a|an) /, 'the ') + '.', 'c-acc');
    console.log('[world] lamp wax scraped from', e.id, 'in', z.id, 'at playTime', G.state.playTime);
  }

  // What lighting a lamp costs now: its `cost` (a number or fn(e, z)), halved and rounded up while a piece
  // with the gear ability `lampsale` (the lampfish) is worn (docs/wiki/32-gear.md).
  W.lampBaseCost = (e, z) => (typeof e.cost === 'function' ? e.cost(e, z) : e.cost);
  W.lampCost = (e, z) => { const c = W.lampBaseCost(e, z); return G.hasAbility('lampsale') ? Math.ceil(c / 2) : c; };
  // lamp: costs `cost` fireflies to light; once lit it is a light source and stays lit (zoneData.lit).
  G.registerEntityKind('lamp', {
    layer: 2, remember: true, verb: (e, z) => (e.isLit ? null : 'light it (' + W.lampCost(e, z) + ')'),
    defaults: { glyph: 'i', color: '#5d5850', litColor: '#ffd27a', cost: 10, radius: 5, lightColor: '#ffb85c', solid: true, name: 'a lamp post' },
    init(e, z) { if (e.lit || rec(z, 'lit')[e.id]) W._lightLamp(e, z, true); },
    // wax: scraped as soon as you stand next to the lamp; until then a pale ° rises off it every few seconds
    onTick(e, dt, z) {
      if (!W.lampWaxReady(e, z)) return;
      const p = z.player;
      if (Math.abs(p.x - e.x) <= 1 && Math.abs(p.y - e.y) <= 1) { scrapeWax(e, z); return; }
      e._waxT = (e._waxT || 0) - dt;
      if (e._waxT <= 0) { e._waxT = 2.5; if (z.canSee(e.x, e.y)) z.float(e.x, e.y, '°', '#f2ead0', 1.2); }
    },
    descExtra: (e, z) => (W.lampWaxReady(e, z) ? 'There\'s a lump of wax on it, ready to scrape off.' : ''),
    onBump(e, z) {
      if (e.isLit && W.lampWaxReady(e, z)) { scrapeWax(e, z); return; }
      if (e.isLit) { W.logOnce('lamp:' + e.id, W.txt(e.litText, e) || 'The lamp is lit.', 'c-ff'); return; }
      const base = W.lampBaseCost(e, z), cost = W.lampCost(e, z);
      // e.prompt: one short line about this lamp, without the price. e.wake: you'd wake up here
      const more = W.txt(e.prompt, e), wake = typeof e.wake === 'function' ? e.wake(e, z) : e.wake;
      G.ui.sheet(e.name, 'cold', (more ? [[more, '', 'dim']] : []).concat(wake ? [['you\'d wake up here if anything happened to you']] : []), [
        { label: 'light it (' + cost + ')', cls: G.canAfford(cost) ? '' : 'cant', row: { name: 'light it', price: cost + ' ' + G.pl(cost, 'firefly', 'fireflies') }, fn: () => {
          if (!G.spend(cost)) { W.log('You don\'t have ' + cost + ' fireflies to spare.', 'c-bad'); return; }
          if (cost !== base) console.log('[world] lamp', e.id, 'in', z.id, 'lit for', cost, 'instead of', base, '(lampsale)');
          W._lightLamp(e, z, false);
        } },
        { label: 'not now', row: {}, fn: () => {} },
      ]);
    },
  });
  W._lightLamp = (e, z, silent) => {
    e.isLit = true; e.color = e.litColor; e._rgb = rgb(e.litColor);
    // a lit lamp has nothing left to do, so you can walk past it: solid lit lamps blocked one-wide
    // mine corridors (playtest rC). Set `staySolid: true` in a spec to keep one solid.
    if (!e.staySolid) e.solid = false;
    // `radius` is in scale-1 units: x the zone's scale unless the spec says `scaled: false`
    const S = e.scaled === false ? 1 : z.scale;
    // ordinary lamps throw a much bigger pool (owner: 'their area of effect isn't too big'); a lamp whose
    // light is part of a fight (`fightLight: true`: the stag's sconces, the pike's lures, the well's shade
    // and Gulp lamps, the Mole King's tunnel lamps) keeps its tuned radius
    const grow = e.fightLight ? 1 : W.LAMP_GROW;
    e.light = prepLight({ radius: e.radius * S * grow, _scaled: true, color: e.lightColor, flicker: e.flicker == null ? 0.1 : e.flicker, intensity: e.intensity || 1.4 });
    rec(z, 'lit')[e.id] = true;
    // wax clock starts when the lamp is lit; a lamp lit before lamp wax existed (no entry) starts now
    if (!e.fightLight && !e.noWax && (!silent || waxBook()[waxKey(e, z)] == null)) waxBook()[waxKey(e, z)] = G.state.playTime;
    if (silent) return;
    W.log(W.txt(e.litMsg, e) || 'The fireflies climb into the lamp and it lights up.', 'c-ff');
    console.log('[world] lamp lit', e.id, 'in', z.id);
    if (e.onLit) e.onLit(e, z);
  };

  G.registerEntityKind('sign', {
    layer: 2, remember: true, verb: () => 'read',
    defaults: { glyph: '?', color: '#b08a5a', solid: true, name: 'a sign' },
    onBump(e) {
      const text = typeof e.text === 'function' ? e.text(e) : e.text;
      G.ui.dialog([{ who: e.name, text: text || 'The sign is blank.' }]);
    },
  });

  // wallword: words painted on a wall, read as you walk past, with no panel to open (owner, 2026-12-27, about a sign that gave directions to
  // four places in a paragraph). x, y: the first letter's cell, on wall cells with floor above or below. For directions, one at each fork
  G.registerEntityKind('wallword', {
    layer: 1, remember: true, verb: () => null, defaults: { color: '#d8c9a0', solid: false, spriteWhole: true, name: 'writing on the wall' },
    // it stands on its middle letter, so its light falls evenly; a figure space draws as a gap (a plain one would show the wall)
    init(e) { const m = Math.floor(e.text.length / 2); e.sprite = [e.text.replace(/ /g, '\u2007')]; e.spriteAnchor = { x: m, y: 0 }; e.x += m; e.glyph = e.sprite[0][m]; e.desc = '"' + e.text + '"'; if (e.light === undefined) e.light = { radius: 5, color: '#ffe6b0', intensity: 0.6 }; },
  });

  // pickup: walk over to collect `item` (q) and/or `fireflies`. Persisted unless `respawns`.
  G.registerEntityKind('pickup', {
    layer: 1, verb: () => 'pick up',
    defaults: { glyph: '*', color: '#f4d35e', solid: false },
    init(e, z) {
      if (!e.respawns && rec(z, 'taken')[e.id]) return false;
      if (e.fireflies && !e.item && e.light === undefined) e.light = { radius: 1.5, color: '#f4d35e', intensity: 0.45, flicker: 0.25 };
      // a name for the 'nearby' list and the legend when the spec gives none
      if (!e.name) e.name = e.item ? G.item(e.item).name : e.fireflies ? 'some fireflies' : 'something';
    },
    onStep(e, z) {
      if (e.fireflies) { G.gain(e.fireflies); z.float(e.x, e.y, '+' + G.fmt(e.fireflies), '#f4d35e', 1.1); W.log(e.text || ('+' + G.fmt(e.fireflies) + ' ' + G.pl(e.fireflies, 'firefly', 'fireflies') + '. Into the jar they go.'), 'c-ff'); }
      if (e.item) { G.give(e.item, e.q || 1); if (e.text && !e.fireflies) W.log(e.text, 'c-acc'); }
      if (!e.respawns) rec(z, 'taken')[e.id] = true;
      z.remove(e);
      if (e.onTake) e.onTake(e, z);
    },
  });

  // door: solid + opaque until opened. key (item id, consumed if consumeKey), requires(), cost.
  G.registerEntityKind('door', {
    layer: 2, remember: true, verb: (e) => (e.open ? null : (e.key && !G.has(e.key)) ? 'locked' : 'open'),
    defaults: { glyph: '+', color: '#b07a40', openGlyph: "'", openColor: '#6e5236', solid: true, opaque: true, name: 'a door' },
    init(e, z) { if (rec(z, 'opened')[e.id]) { e.open = true; e.solid = false; e.opaque = false; e.glyph = e.openGlyph; e.color = e.openColor; } },
    onBump(e, z) {
      if (e.key && !G.has(e.key)) { W.logOnce('door:' + e.id, W.txt(e.lockedText, e) || 'It\'s locked. It needs a key.', 'muted'); return; }
      if (e.requires && !e.requires(e, z)) { W.logOnce('door:' + e.id, W.txt(e.lockedText, e) || 'It won\'t budge.', 'muted'); return; }
      if (e.key && e.consumeKey) G.take(e.key);
      e.open = true; e.solid = false; e.opaque = false; e.glyph = e.openGlyph; e._rgb = rgb(e.openColor);
      rec(z, 'opened')[e.id] = true;
      z.invalidate(); updateLos(z); updateDmap(z);
      W.log(W.txt(e.openText, e) || 'The door creaks open.', 'muted');
      if (e.onOpen) e.onOpen(e, z);
    },
  });

  // A spot of reflected light (the mirror's glint): not drawn itself, lights the floor for `life` s.
  G.registerEntityKind('glint', {
    layer: 0, defaults: { hidden: true, solid: false, name: 'a spot of light' },
    onTick(e, dt, z) { e.life -= dt; if (e.life <= 0) z.remove(e); },
  });
  // The old scarecrow, unfolded (verb plant): solid, a decoy, a weight. Gone after `life` s or when beaten to bits.
  G.registerEntityKind('decoy', {
    layer: 2, remember: false, verb: () => null,
    defaults: { glyph: '¥', color: '#c8a85a', solid: true, decoy: true, weight: true, hp: 40, desc: 'The old scarecrow, standing on its own pole.' },
    onTick(e, dt, z) { if (e.life == null) return; e.life -= dt; if (e.life <= 0) { z.remove(e); if (e.fromVerb) W.log('The old scarecrow starts to lean, so you fold it up and tuck it under your arm.', 'muted'); } },
  });
  // Allies (the wisp out of its bottle): engine-driven helpers, never solid.
  G.registerEntityKind('ally', { layer: 2, verb: () => null, defaults: { glyph: '¤', color: '#bfe8ff', solid: false } });
  // The angler's lure on its stick: a small light ahead of you (engine-placed each frame).
  G.registerEntityKind('lure', { layer: 1, verb: () => null, defaults: { glyph: '°', color: '#9fe0c0', solid: false, name: 'your lure', desc: 'Your lure, bobbing on its line.' } });

  // The nearest creature you can see within your light: what the wand's sparks and the wisp go for.
  function inLightTarget(z, from) {
    const p = from || z.player, r = W.playerLightRadius();
    let best = null, bd = Infinity;
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.dead || e.hidden || e.atPeace) continue;   // atPeace: it has nothing against you just now (the footman's coat), so nothing goes for it by itself
      if (!z.canSee(e.x, e.y)) continue;
      const d = W.screenDist(e.x - z.player.x, e.y - z.player.y);
      if (d > r) continue;
      const dd = W.screenDist(e.x - p.x, e.y - p.y);
      if (dd < bd) { bd = dd; best = e; }
    }
    return best;
  }
  // wand (the hazel wand): in a fight, a free homing spark every WAND_EVERY s (the first WAND_FIRST s in)
  W.WAND_FIRST = 1;
  function wandFrame(z, dt) {
    if (!G.inCombat || !G.hasAbility('wand')) { W.cd.wand = W.WAND_FIRST; return; }
    if ((W.cd.wand -= dt) > 0) return;
    const t = inLightTarget(z);
    if (!t) { W.cd.wand = 0.25; return; }
    W.cd.wand = W.WAND_EVERY;
    const p = z.player, light = G.stats().light || 0;
    z.projectile({ x: p.x, y: p.y, dx: Math.sign(t.x - p.x), dy: Math.sign(t.y - p.y), speed: 16, range: 12, glyph: '*', color: '#c8f08a', name: 'a spark',
      damage: 4 + 2 * light, pierce: true, homing: t, wand: true, light: { radius: 2, color: '#c8f08a', intensity: 0.8, flicker: 0.25 } }); G.emit('wandSpark', t, z);
    console.log('[gear] wand: spark at', t.enemy, t.id, 'for', 4 + 2 * light, 'in', z.id);
  }
  // wisptrue (a wisp in a bottle): in a fight the wisp comes out, sits on the nearest creature in your light and
  // nips it for 3 + 15% of your atk every WISP_NIP_EVERY s; its glow is lamplight there (env light, so a shadow it
  // sits on takes your blows). Back in the bottle when the fight ends.
  function wispFrame(z, dt) {
    let w = z.entities.find((e) => e.kind === 'ally' && e.wisp && !e.dead);
    if (!G.inCombat || z.dying || !G.hasAbility('wisptrue')) {
      if (w) { z.remove(w); W.logOnce('wisp:in', 'The wisp goes back into its bottle.', 'muted'); }
      return;
    }
    const p = z.player;
    if (!w) {
      w = z.spawn({ kind: 'ally', wisp: true, id: 'ally-wisp', x: p.x, y: p.y, name: 'the wisp', desc: 'The wisp, out of its bottle.',
        light: { radius: 1.5, color: '#bfe8ff', intensity: 1.25, flicker: 0.2 } });
      w.moveCd = 0; w.nipCd = W.WISP_NIP_EVERY;
      W.logOnce('wisp:out', 'The wisp gets out of its bottle and joins in.', 'c-acc');
    }
    const t = inLightTarget(z, w), goal = t || p;
    w.moveCd -= dt; w.nipCd -= dt;
    if (w.moveCd <= 0 && !(t ? occupies(t, w.x, w.y) : (w.x === p.x && w.y === p.y))) {
      const dx = Math.sign(goal.x - w.x), dy = Math.sign(goal.y - w.y);
      for (const [mx, my] of [[dx, dy], [dx, 0], [0, dy]]) {
        if (!mx && !my) continue;
        if (z.inside(w.x + mx, w.y + my) && !z.opaqueAt(w.x + mx, w.y + my)) { w.x += mx; w.y += my; break; }
      }
      w.moveCd = 1 / (W.WISP_SPEED * z.scale);
    }
    if (t && occupies(t, w.x, w.y) && w.nipCd <= 0) {
      w.nipCd = W.WISP_NIP_EVERY;
      W.damageEnemy(t, Math.max(1, Math.round(3 + 0.15 * G.stats().atk)), { src: 'wisp' });   // no pierce: its own light lets it hurt a shadow
    }
  }
  // lure (an angler's lure): the lure's light LURE_AHEAD cells ahead of you, the way you face (closer if a wall is in the way)
  function lureFrame(z) {
    let L = z.entities.find((e) => e.kind === 'lure' && !e.dead);
    if (z.dying || capped(z) || W.cd.lure > 0 || !G.hasAbility('lure')) { if (L) z.remove(L); return; }
    const p = z.player, [fx, fy] = facing(p), n = Math.round(W.S(W.LURE_AHEAD));
    let x = p.x, y = p.y;
    for (let i = 1; i <= n; i++) { const X = p.x + fx * i, Y = p.y + fy * i; if (!z.inside(X, Y) || z.opaqueAt(X, Y)) break; x = X; y = Y; }
    if (!L) L = z.spawn({ kind: 'lure', id: 'gear-lure', x, y, light: { radius: W.LURE_RADIUS, color: '#9fe0c0', intensity: 0.55, flicker: 0.2 } });
    else { L.x = x; L.y = y; }
  }

  // ======================================================================
  // simulation
  // ======================================================================
  // Advance the world by dt seconds (no rendering). Called by the outside tab's frame and by
  // agentStep. Does nothing while a dialog is open (the world holds its breath).
  W.update = (dt) => {
    const z = W.zone; if (!z) return;
    if (W.frozen || (G.ui.dialogOpen && G.ui.dialogOpen())) { W.held.clear(); W.queued = null; return; }
    const held = W.stopT > 0; if (held) W.stopT -= dt; else z.t += dt;   // held: G.stopAll
    for (const k of ['move', 'attack', 'flash', 'block', 'ring', 'lure']) W.cd[k] -= dt;
    if (W._glide) W._glide.t += dt;
    for (const k in W.cd.spells) W.cd.spells[k] -= dt;
    for (const k in W.cd.verbs) W.cd.verbs[k] -= dt;
    if (W.lookT > 0) W.lookT -= dt;
    W._stillT = (W._stillT || 0) + dt;
    // the hourglass: dt for everything but you (see G.slowAll)
    if (held) W.timeScale = 0; else if (W.slowT > 0) { W.slowT -= dt; W.timeScale = W.slowT > 0 ? 0.5 : 1; } else W.timeScale = 1;
    const sdt = dt * W.timeScale;
    if (z.flare && (z.flare.t += dt) >= z.flare.life) z.flare = null;
    if (z.trail && z.trail.size) for (const [i, left] of z.trail) { if (left - dt <= 0) z.trail.delete(i); else z.trail.set(i, left - dt); }
    if (W.hurtT > 0) W.hurtT -= dt;
    if (z.lightMod && (z.lightMod.t -= dt) <= 0) z.lightMod = null;
    if (z.flash && (z.flash.t += dt) >= z.flash.life) z.flash = null;
    if (z.dying) {
      z.dying.t += dt;
      if (z.dying.t >= z.dying.life) respawn();
      return;
    }
    statusFrame(z, sdt);   // H5 statuses (and H4 grabs) on the scaled clock
    eatFrame(dt);          // eating in a fight: your own action, not slowed by the hourglass
    if (W.zone !== z || z.dying) return;
    // a slide has your feet: as many cells as this frame has time for
    for (let n = 0; z.sliding && n < 4; n++) { slideFrame(z); if (W.zone !== z || z.dying) return; if (W.cd.move > 0) break; }
    if (!z.sliding && !agentMode() && W.cd.move <= 0) {
      if (W.queued) { const q = W.queued; W.queued = null; W._press = W.queuedPress; if (W.held.size) stepHeld(); else W.move(q[0], q[1]); }
      else if (W.held.size) stepHeld();
      if (W.zone !== z) return;   // a step triggered a zone change
    }
    lureFrame(z);
    computeLight(z);
    quietNow = G.hasAbility('quiet'); nightkinNow = G.hasAbility('nightkin'); eyespotsNow = G.hasAbility('eyespots');
    waitNow = G.tune('noticeWait', 0); if (waitNow > 0 && W.zone.entities.some((e) => e.boss && !e.dead && (e.engaged || W.screenDist(e.x - W.zone.player.x, e.y - W.zone.player.y) < 100))) waitNow = 0;
    seenNow = G.tune('seen', 1); kinNow = G.tune('kin', 0) > 0;   // how far off you're noticed; taken for one of them (js/content/realm-brews.js)
    stillNow = W._stillT >= W.STILL_HIDE && G.hasAbility('scarecrow');
    if (!held) for (const e of z.entities.slice()) {
      if (e.dead) continue;
      const K = W.kinds[e.kind];
      if (e.kind === 'enemy') updateEnemy(e, z, sdt);
      if (K.onTick) K.onTick(e, sdt, z);
      if (e.onTick) e.onTick(e, sdt, z);
      if (W.zone !== z) return;
    }
    wandFrame(z, dt);
    wispFrame(z, dt);
    updateProjectiles(z, dt, W.timeScale);
    for (const tg of z.telegraphs.slice()) {
      if (!z.telegraphs.includes(tg)) continue;   // the one before it, landing this same frame, called it off
      tg.t += sdt;
      if (tg.t >= tg.delay) { z.telegraphs.splice(z.telegraphs.indexOf(tg), 1); tg.fn(tg.cells, z); }
    }
    for (const f of z.floats) f.t += sdt;
    z.floats = z.floats.filter((f) => f.t < f.life);
    // combat state (core regen checks G.inCombat). A skittish enemy that is only running away doesn't count unless it has been hit.
    if (z.combatT > 0) z.combatT -= dt;
    // In combat: hit or hitting in the last few seconds (combatT), or an engaged enemy the player can
    // SEE. Engagement only needs line of sight, not light, so an engaged shade sitting unseen in the
    // dark used to hold 'IN COMBAT' (and block calm regen) with nothing on screen (playtests rB, rC).
    // An unseen enemy that attacks still counts: hurting the player sets combatT.
    G.inCombat = z.combatT > 0 || z.entities.some((e) => e.kind === 'enemy' && e.engaged && !e.dead && !(e.ai === 'skittish' && !(e.angry > 0)) && z.canSee(e.x, e.y)
      && Math.max(Math.abs(e.x - z.player.x), Math.abs(e.y - z.player.y)) <= W.COMBAT_NEAR * z.scale); // seen far off (lit, up to LOS_RADIUS) is not a fight yet (playtest rC2)
    if (held) { if (pendingEnter) { const p = pendingEnter; pendingEnter = null; G.enterZone(p.id, p.x, p.y); } return; }
    if (z.def.onFrame) z.def.onFrame(z, sdt);
    G.emit('worldframe', z, sdt);   // for things that work in every zone (js/content/realm-gear.js)
    z.tickAcc += dt;
    while (z.tickAcc >= 1) { z.tickAcc -= 1; if (z.def.onTick) z.def.onTick(z); }
    if (pendingEnter) { const p = pendingEnter; pendingEnter = null; G.enterZone(p.id, p.x, p.y); }
  };
  // ts: the hourglass's time scale, for creatures' projectiles only (yours keep their speed)
  function updateProjectiles(z, dt, ts = 1) {
    for (const p of z.projectiles.slice()) {
      p.acc += dt * (p.fromPlayer ? 1 : ts) * p.speed;
      let ended = false;
      while (p.acc >= 1 && !ended) {
        p.acc -= 1;
        // homing (the hazel wand's sparks): turn towards the creature before every cell
        if (p.homing && !p.homing.dead) {
          const hx = Math.sign(p.homing.x - p.x), hy = Math.sign(p.homing.y - p.y);
          if (hx || hy) { p.dx = hx; p.dy = hy; }
        }
        const nx = p.x + p.dx, ny = p.y + p.dy;
        p.dist++;
        if (!z.inside(nx, ny) || (z.opaqueAt(nx, ny) && z.tileSolid(nx, ny, PATH_ENT)) || z.entityAt(nx, ny, (e) => e.solid && e.opaque)
          || z.entityAt(nx, ny, (e) => e.solid && e.kind !== 'enemy')) {
          // bounces: it comes back off a wall that many times (js/content/realm-secrets.js), turning only the way that is shut
          if (p.bounces > 0) { p.bounces--; const shut = (x, y) => !z.inside(x, y) || z.tileSolid(x, y), a = p.dx && shut(p.x + p.dx, p.y), b = p.dy && shut(p.x, p.y + p.dy); if (a || !b) p.dx = -p.dx; if (b || !a) p.dy = -p.dy; p.dist = 0; G.emit('bounce', p, z); continue; }
          ended = true; break;
        }
        p.x = nx; p.y = ny;
        // 'projectile' (p, z): once for every cell a projectile enters, before it hits anything there
        // (the Mole King's fire damp ignites when a spark enters a gas cell). A listener that sets
        // p.stop = true ends it on this cell without a hit (onEnd still runs).
        G.emit('projectile', p, z);
        if (p.stop) { ended = true; break; }
        let target = null;
        if (p.fromPlayer) target = z.entityAt(nx, ny, (e) => e.kind === 'enemy' && !e._blinkGone);
        else if (nx === z.player.x && ny === z.player.y) target = 'player';
        // H2: the ward (W.PARRY_BUFF) turns back the first reflectable projectile that reaches you, and is spent
        // something worn may turn back what comes at your front (G.turnsBack: the scale shield, js/content/realm-gear.js)
        if (target === 'player' && G.turnsBack && G.turnsBack({ x: p.x - p.dx * 6, y: p.y - p.dy * 6 }, z, p.name)) { p.damage = Math.max(p.damage || 0, 10 + G.stats().atk); p.onHit = null; reflectProjectile(z, p, 'shield'); continue; }
        if (target === 'player' && p.reflect && G.buff(W.PARRY_BUFF)) { G.removeBuff(W.PARRY_BUFF); reflectProjectile(z, p, 'ward'); continue; }
        if (target) {
          p.sentOn = false; const skip = p.onHit && p.onHit(target, z, p);
          if (p.sentOn) { p.sentOn = false; continue; }   // its onHit turned it (G.realm.turnShot): it flies on
          if (!skip) {
            // a creature's projectile: W.hostileHit (afterDef; falls, burns, blockable / hazard, knock, down, dark)
            if (target === 'player') W.hostileHit(p, z);
            else { W.damageEnemy(target, p.damage, { src: 'spell', pierce: p.pierce, at: { x: nx, y: ny } }); if (p.fromPlayer) G.emit('boltHit', target, z, p); }
          }
          ended = true;
        }
        if (p.dist >= p.range) ended = true;
      }
      if (ended) { z.projectiles.splice(z.projectiles.indexOf(p), 1); if (p.onEnd) p.onEnd(z, p); }
    }
  }

  // ======================================================================
  // agent step mode (G.debug.agentMode: the rAF loop does not move the world)
  // ======================================================================
  // agentStep(seconds = 0.25): advance the world that much simulated time; returns seconds.
  // agentStep(key): perform one key action ('w','a','s','d', arrows, 'up'.., 'f', ' ', 'h', '1'-'4', verbs '5'-'9', '0'),
  //   then advance one action's worth of time; returns the seconds advanced.
  // Neither advances the economy tick; G.debug.act() does that with the returned seconds.
  W.agentStep = (arg) => {
    if (!W.zone) throw new Error('[world] agentStep: not in a zone (G.enterZone first)');
    let secs;
    if (typeof arg === 'string') {
      const k = arg.toLowerCase();
      if (W.frozen || (G.ui.dialogOpen && G.ui.dialogOpen())) return 0;
      let spent;
      if (k in KEYDIR) { W.cd.move = 0; W.cd.attack = Math.min(W.cd.attack, 0); W._press = 'agent' + (++pressSeq); spent = W.move(KEYDIR[k][0], KEYDIR[k][1]); }
      else if (k === 'wait' || k === '.') spent = 0.25;
      else spent = doAction(k);
      secs = Math.max(spent || 0, 0.1 / W.scale());
    } else secs = arg == null ? 0.25 : Number(arg);
    if (!(secs >= 0)) throw new Error('[world] agentStep needs seconds >= 0 or a key');
    let left = secs;
    while (left > 1e-9) { const dt = Math.min(0.05, left); W.update(dt); left -= dt; if (G.ui.dialogOpen && G.ui.dialogOpen()) break; }
    if (W.zone) computeLight(W.zone);
    if (W.visible) W.render(true);
    return secs;
  };

  // ======================================================================
  // view composition (shared by the HTML renderer and textView)
  // ======================================================================
  const VC = { ch: [], col: [], bg: [], ents: [] };
  W._vc = VC;   // the last composed view (ch, col, bg per cell), for tools/playtest.js
  W.COMBAT_NEAR = 8;           // an engaged, visible enemy this close (king's moves) keeps you 'in combat'
  W.NEAR_DIST = 2;             // interactables this close (king's moves) get the highlight and the 'nearby' list
  W.NEAR_BG = '#6e5a2c';       // background of a highlighted interactable's cells
  W.GLOW_NEAR = 3;            // lamp glow is drawn on unseen cells only this close to a visible one
  W.SOFT_DAY_AMB = 0.55;      // soft daylight: the most daylight drawn after dawn (compose)
  // The ambient light as drawn, per channel: z.ambient x z.ambC, with the soft-daylight cap (options tab) and, in
  // zones lit by the post-game daylight (z.sunlit), the time of day (G.sky.light(), js/content/sky.js). Render only:
  // z.ambient (and so envLightAt, lightAt and every gameplay light check) is untouched. Used by compose and lake.js.
  W.drawAmb = (z) => {
    const amb = (G.flag('dawn') && G.flag('softDay')) ? Math.min(z.ambient, W.SOFT_DAY_AMB) : z.ambient;
    const sky = z.sunlit && G.sky && G.sky.on() ? G.sky.light() : null;
    return [z.ambC[0] * amb * (sky ? sky[0] : 1), z.ambC[1] * amb * (sky ? sky[1] : 1), z.ambC[2] * amb * (sky ? sky[2] : 1)];
  };
  W.BG_GLOW = 0.13;           // how much light tints the cell background (the 'pool of light' look)
  // ---- smooth movement (owner: stepping read as 'jump, pause, jump', worst vertically) ----
  // Logic stays on the grid; only the drawing glides. A step records W._glide from where the player
  // appears now to the new cell, over exactly that step's duration, so a held key gives continuous
  // motion. Anything else that moves the player (teleport, zone change, respawn) snaps.
  // The glide runs on game time (update() adds dt to g.t), not the wall clock, so a held key chains
  // steps with no slow frame at the boundary (the overshoot of the last step carries into the next),
  // and agent mode, which advances game time without frames, never shows the player between cells.
  W.glideTo = (z, x1, y1, secs, carried = 0) => {
    if (agentMode()) { W._glide = null; return; }
    const v = W.visualPos(z);
    W._glide = { x0: v.x, y0: v.y, x1, y1, t: carried, dur: Math.max(0.016, secs) };
  };
  W.visualPos = (z) => {
    if (z.eye) return z.eye;   // def.walk zones say where you are between cells
    const g = W._glide, p = z.player;
    if (!g || g.x1 !== p.x || g.y1 !== p.y) return { x: p.x, y: p.y };
    const k = G.clamp(g.t / g.dur, 0, 1);
    return { x: g.x0 + (g.x1 - g.x0) * k, y: g.y0 + (g.y1 - g.y0) * k };
  };
  // The camera's (fractional) top-left for a player drawn at (vx, vy). Two zone def hooks:
  //   camera(z, x, y) -> [columns, rows] it looks ahead; make it change smoothly with where you stand. Whatever it answers, you stay in the
  //     view: at least CAM_IN columns and rows from its edge (in the middle, if the view is too small for that), or as near as the edge of
  //     the map brings you. [columns, rows, true] is a look away on purpose (a few seconds that any key ends): only that may leave you behind.
  //   viewIn(z, x, y) -> [x0, y0, x1, y1] the cells the view keeps to, as if the map ended there (null: all of it)
  const CAM_IN = [8, 4];
  function cameraOrigin(z, vx, vy) {
    const s = z.def.camera ? z.def.camera(z, vx, vy) : null, b = z.def.viewIn ? z.def.viewIn(z, vx, vy) : null;
    const along = (v, ahead, V, size, keep, lo, hi) => {
      if (size <= V) return -Math.floor((V - size) / 2);
      const half = V >> 1, m = Math.max(0, Math.min(keep, V - 1 - half));
      if (Number.isNaN(+ahead)) { if (!z._badCam) { z._badCam = true; console.error('[world] ' + z.id + ': camera() answered ' + s + '; it looks straight at you instead'); } ahead = 0; }
      let o = v + ahead - half; if (!(s && s[2])) o = G.clamp(o, v - (V - 1 - m), v - m);
      if (lo != null) o = G.clamp(hi - lo < V ? lo - Math.floor((V - 1 - hi + lo) / 2) : G.clamp(o, lo, hi - V + 1), v - V + 1, v);
      return G.clamp(o, 0, size - V);
    };
    return [along(vx, s ? s[0] : 0, W.VIEW_W, z.w, CAM_IN[0], b && b[0], b && b[2]), along(vy, s ? s[1] : 0, W.VIEW_H, z.h, CAM_IN[1], b && b[1], b && b[3])];
  }
  const viewOrigin = (z) => cameraOrigin(z, z.player.x, z.player.y).map(Math.floor);
  W.viewFrom = (z, x, y) => cameraOrigin(z, x, y).map(Math.floor);   // the cell in the view's top-left corner for a player at (x, y) (tools/realm/view.js)
  // Water moves as one surface (owner: per-cell random frames looked like 'a writhing mess of worms').
  // A `wave: true` tile picks its frame from a smooth function of position, so the rarer frames form
  // soft, slightly wavy bands that drift across together instead of flickering cell by cell. Rows are
  // ~1.9x taller than columns, hence the larger y weight; positions are in world units (/scale).
  const wavePhase = (x, y, S) => {
    const wx = x / S, wy = y / S;
    return wx * 0.16 + wy * 0.42 + 0.9 * Math.sin(wx * 0.11 + wy * 0.23) + 100;
  };
  const shade = (q) => { const p = Math.pow(q, 0.75); return p > 1.6 ? 1.6 : p; };
  // zoneDef.forget: count the player's walking and let go of ground left that far behind
  function forgetGround(z) {
    const p = z.player, f = z._walkFrom; z._walkFrom = { x: p.x, y: p.y };
    if (!f || (f.x === p.x && f.y === p.y)) return;
    z.walked += Math.hypot(p.x - f.x, (p.y - f.y) * W.CELL_ASPECT);
    const cut = z.walked - z.def.forget.walk, keep = z.def.forget.keep ? z.def.forget.keep(z) : [];
    for (let i = 0; i < z.seen.length; i++) {
      if (!z.seen[i] || z.seenAt[i] >= cut) continue;
      const x = i % z.w, y = (i - x) / z.w;
      if (keep.some((k) => Math.hypot(k.x - x, (k.y - y) * W.CELL_ASPECT) <= k.r)) continue;
      z.seen[i] = 0; z.seenDirty = true;
    }
  }
  // ---- the storey below (11-world-engine.md "The storey below") ----
  // zone def below: { zone, dx, dy, dim }: x here + dx is x there. A `seeBelow` tile is a hole, or clear ice: what is under it
  // is drawn in its place, dim. The zone below is the same map (live: its lights, and whoever is there), or another one: the
  // zone you just came up from, as you left it, else as it is on arrival (built once, never entered, its creatures left out).
  W.BELOW_DIM = 0.45;
  function zoneUnder(z) {
    const b = z.def.below; if (!b) return null;
    if (b.zone === z.id) return z;
    if (z._under) return z._under;
    const u = z._under = new Zone(G.data.zones[b.zone]);
    for (const tl of u._tileLights) addLight(u, tl.x, tl.y, tl.light, false, 1, true);
    for (const e of u.entities) if (e.light && e.kind !== 'enemy') addLight(u, e.x, e.y, e.light, false, 1, true);
    return u;
  }
  // What you see down through (x, y): { z, x, y, q }, the zone, the cell, and how bright (0..1); null: nothing to see through,
  // or nothing under it. Through a hole in the storey below as well, twice at most.
  W.below = (z, x, y) => {
    let q = 1, n = 0;
    for (; n < 3 && z.inside(x, y); n++) {
      const t = z.tileAt(x, y), b = z.def.below, u = t.seeBelow && b ? zoneUnder(z) : null; if (!u) break;
      x += b.dx || 0; y += b.dy || 0; q *= t.seeBelow === true ? (b.dim == null ? W.BELOW_DIM : b.dim) : t.seeBelow; z = u;
    }
    return n && z.inside(x, y) ? { z, x, y, q } : null;
  };
  // light on a cell down there, as [r, g, b]: 0.6 in the dark up to 1.5 under a lamp, times q
  const belowLit = (z, B, i) => { const u = B.z, live = u === z, a = u.ambient, f = (v, c) => B.q * Math.min(1.5, 0.6 + v + a * u.ambC[c]); return live ? [f(u.LR[i], 0), f(u.LG[i], 1), f(u.LB[i], 2)] : [f(u.SR[i], 0), f(u.SG[i], 1), f(u.SB[i], 2)]; };
  const tint = (c, f, m) => hex(Math.min(255, c[0] * f[0] * m), Math.min(255, c[1] * f[1] * m), Math.min(255, c[2] * f[2] * m));
  // Fill VC.ch/VC.col for the viewport (and mark newly visible cells as seen).
  // pad: extra columns/rows drawn past the view (the smooth-scrolling renderer draws one more of each and
  // slides the grid by the fraction of a cell); org: an explicit integer origin; drawPlayer: false when the
  // renderer draws the player as an overlay that glides between cells. textView uses the defaults.
  // zoneDef.litSeen(z) -> Uint8Array(w * h) or null: cells you see whether or not anything stands between, as long as they're lit (the
  // ground round the works' own lamps: owner, 2026-12-27, a lamp you've set down kept its light behind the corner). Drawing only: what
  // creatures, blows and z.canSee go by is still the line of sight.
  const seesOf = (z) => { const S = z.def.litSeen ? z.def.litSeen(z) : null; return S ? (i) => z.los[i] === 1 || S[i] === 1 : (i) => z.los[i] === 1; };
  const LIT_FROM = 0.12, hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const litOver = (mem, c, q) => { const o = typeof mem === 'string' ? hx(mem) : mem || [0, 0, 0]; return hex(Math.max(o[0], c[0] * q[0]), Math.max(o[1], c[1] * q[1]), Math.max(o[2], c[2] * q[2])); };
  function compose(z, pad = 0, org = null, drawPlayer = true) {
    const VW = W.VIEW_W + pad, VH = W.VIEW_H + pad, n = VW * VH;
    if (z.seenAt) forgetGround(z);
    const [ox, oy] = org || viewOrigin(z);
    const ch = VC.ch, col = VC.col, bgc = VC.bg, ents = VC.ents;
    bgc.fill(null, 0, n); bgc.length = n;
    ents.length = 0;
    // soft daylight and the post-game time of day (W.drawAmb): render only
    const [aR, aG, aB] = W.drawAmb(z);
    const dim = z.dying ? Math.max(0, 1 - z.dying.t / 1.2) : 1;
    const sees = seesOf(z);
    const top = new Array(n).fill(null);
    const visView = new Uint8Array(n), hidGlow = new Array(n).fill(null), hidSeen = new Uint8Array(n);
    for (const e of z.entities) {
      if (e.dead || e.hidden) continue;
      const vx = e.x - ox, vy = e.y - oy;
      if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue;
      const k = vy * VW + vx;
      if (!top[k] || e.layer > top[k].layer) top[k] = e;
    }
    const tframe = z.t, holes = z.def.below ? new Map() : null;   // holes: zone below -> cell there -> [view cell, light]
    // the ground under a hole at view cell k. The hole's own marks stay (a rim, a crack); its blanks are what you see through
    const drawBelow = (k, x, y, t, own, vis, e) => {
      const B = W.below(z, x, y); if (!B) return;
      const u = B.z, i = B.y * u.w + B.x, los = z.los[y * z.w + x] === 1;
      if (!vis && !z.seen[y * z.w + x] && !(los && u === z && Math.max(z.LR[i], z.LG[i], z.LB[i]) >= W.SEE_MIN)) return;   // in the dark you see a hole only by a light under it
      const f = los ? belowLit(z, B, i) : [B.q * 0.4, B.q * 0.4, B.q * 0.4], b = (u.hasUp && u.faceAt(B.x, B.y)) || u.cells[i], v = u.vary[i];
      if (b._bg) { const n = bgc[k] ? parseInt(bgc[k].slice(1), 16) : 0, o = [n >> 16, (n >> 8) & 255, n & 255], q = b._bg[v % b._bg.length]; bgc[k] = hex(Math.max(o[0], q[0] * f[0] * dim), Math.max(o[1], q[1] * f[1] * dim), Math.max(o[2], q[2] * f[2] * dim)); }
      if (e && vis) return;
      if (own === ' ' || own === '\u00a0' || !(vis || z.seen[y * z.w + x])) {
        ch[k] = b._frames ? b._frames[(((b.wave ? wavePhase(B.x, B.y, u.scale) : v * 0.37) + tframe * (b.fps || 1)) | 0) % b._frames.length] : b._glyphs[(v >> 2) % b._glyphs.length];
        col[k] = tint(b._rgb[v % b._rgb.length], f, dim);
      }
      if (los) { let m = holes.get(u); if (!m) holes.set(u, m = new Map()); m.set(i, [k, f]); }
    };
    for (let vy = 0; vy < VH; vy++) {
      for (let vx = 0; vx < VW; vx++) {
        const k = vy * VW + vx, x = vx + ox, y = vy + oy;
        if (x < 0 || y < 0 || x >= z.w || y >= z.h) { ch[k] = ' '; col[k] = null; continue; }
        const i = y * z.w + x, v = z.vary[i], t = (z.hasUp && z.faceAt(x, y)) || z.cells[i];
        const r = z.LR[i] + aR, g = z.LG[i] + aG, b = z.LB[i] + aB;
        const lum = Math.max(r, g, b);
        const vis = sees(i) && lum >= W.SEE_MIN;
        if (vis) visView[k] = 1;
        let glyph = t._frames ? t._frames[(((t.wave ? wavePhase(x, y, z.scale) : v * 0.37) + tframe * (t.fps || 1)) | 0) % t._frames.length]
          : t._glyphs[(v >> 2) % t._glyphs.length];
        const e = top[k];
        if (vis) {
          if (!z.seen[i]) { z.seen[i] = 1; z.seenDirty = true; }
          if (z.seenAt) z.seenAt[i] = z.walked;
          if (glyph === ' ' && !e && !(t.up && t._bg) && !(holes && t.seeBelow)) { ch[k] = ' '; col[k] = null; continue; }   // the flat top of high ground may be blank: its background shows
          const c = t._rgb[v % t._rgb.length];
          let fr = shade(r) * dim, fg = shade(g) * dim, fb = shade(b) * dim;
          const fm = Math.max(fr, fg, fb);
          if (fm < 0.16 * dim) { const m = (0.16 * dim) / (fm || 1); fr *= m; fg *= m; fb *= m; }
          ch[k] = glyph; col[k] = hex(c[0] * fr, c[1] * fg, c[2] * fb);
          const gk = 255 * W.BG_GLOW * dim;
          let br = Math.min(r, 1.5) * gk, bgg = Math.min(g, 1.5) * gk, bb = Math.min(b, 1.5) * gk;
          // the block is lit like the glyph but capped at its own colour (and the glow under it skipped), so
          // under a lantern it never outshines the glyph on top of it
          if (t._bg) { const q = t._bg[v % t._bg.length], m = Math.min(1, fm || 0); br = q[0] * m; bgg = q[1] * m; bb = q[2] * m; }
          if (z.glow && z.glow.map.has(i)) { const q = 255 * z.glow.bg * z.glow.at(z.glow.map.get(i)) * dim, c2 = z.glow.color; br += c2[0] * q; bgg += c2[1] * q; bb += c2[2] * q; }
          if (br + bgg + bb >= 4) bgc[k] = hex(Math.min(255, br), Math.min(255, bgg), Math.min(255, bb));
          if (e) {
            const ec = e.hitT > 0 ? [255, 255, 255] : (e.stun > 0 ? [150, 170, 255] : e._rgb);
            const es = Math.min(1.15, Math.max(0.6, Math.pow(lum, 0.6))) * dim * (e.fade == null ? 1 : e.fade);   // H8: a blinker fading out
            if (!e.spriteOnly) { ch[k] = e.glyph; col[k] = hex(ec[0] * es, ec[1] * es, ec[2] * es); }   // spriteOnly: its drawing may be away from its cell (the naga's head)
            if (e.flies && !e.grounded) bgc[k] = FLIER_SHADOW;   // H8: a flier's shadow on the ground under it
            ents.push({ e, vx, vy });
            if (e.kind === 'enemy' && !e._met) firstSight(e);
          }
        } else {
          if (z.seen[i] && !(z.forgot > (((Math.imul(i ^ (i >>> 9), 0x9E3779B1) >>> 0) % 997) / 997))) {   // z.forgot, 0..1: how much of what you remember of the ground isn't drawn just now
            // a lit lamp you've seen stays a warm beacon out of sight (owner: lamps 'don't even glow' out of
            // line of sight), so lit places read from across the map
            if (e && e.kind === 'lamp' && e.isLit) { ch[k] = e.glyph; col[k] = hex(e._rgb[0] * 0.85, e._rgb[1] * 0.85, e._rgb[2] * 0.85); }
            else if (e && W.kinds[e.kind].remember) { ch[k] = e.glyph; col[k] = hex(...memOf(e._rgb)); }
            // ground you've walked past that a standing light reaches is drawn lit, though a wall is in the way now (owner, 2026-12-26: "once
            // you place a candle the natural canvas drawing still hides lit areas"). Only the ground, and only what you've seen already
            else if (Math.max(z.SR[i], z.SG[i], z.SB[i]) >= LIT_FROM && !(z.recall > 1)) { const c = t._rgb[v % t._rgb.length], q = [shade(z.SR[i]) * dim, shade(z.SG[i]) * dim, shade(z.SB[i]) * dim], m = t._mem[v % t._mem.length]; ch[k] = glyph; col[k] = litOver(m, c, q); if (t._bg) { const o = t._bg[v % t._bg.length], f = Math.min(1, Math.max(...q)); bgc[k] = hex(o[0] * f, o[1] * f, o[2] * f); } }
            else { ch[k] = glyph; col[k] = z.recall > 1 ? recalled(t._mem[v % t._mem.length], z.recall) : t._mem[v % t._mem.length]; if (t._bgMem) bgc[k] = t._bgMem[v % t._bgMem.length]; }
            if (glyph === ' ' && !(e && W.kinds[e.kind].remember)) col[k] = null;
          } else { ch[k] = ' '; col[k] = null; }
          // Light that reaches a cell the player can't see (behind a corner) still tints its
          // background, so a lamp's pool has no black holes; nothing in the cell is revealed.
          // Only stationary light (SR/SG/SB) is used, so moving enemies are never given away, and a
          // blank (void) cell stays black, as it is when in sight. Applied after this loop, near what
          // is visible (see GLOW_NEAR below).
          if (glyph !== ' ') {
            const gk = 255 * W.BG_GLOW * dim;
            const br = Math.min(z.SR[i], 1.5) * gk, bgg = Math.min(z.SG[i], 1.5) * gk, bb = Math.min(z.SB[i], 1.5) * gk;
            if (br + bgg + bb >= 4) { hidGlow[k] = hex(br, bgg, bb); hidSeen[k] = z.seen[i]; }
          }
        }
        if (holes && t.seeBelow) drawBelow(k, x, y, t, glyph, vis, e);
      }
    }
    // Hidden glow (see above): drawn where the player has seen the cell before, or within GLOW_NEAR
    // cells of something visible now, so lamp pools have no holes but a far-off glowing pickup in
    // unexplored dark is not given away. Where the ground is forgotten (def.forget) only seen cells: a beetle's light on the
    // other side of a hedge would draw the next lane for you.
    const R = W.GLOW_NEAR * z.scale, near = new Uint8Array(n), tmp = new Uint8Array(n);
    for (let vy = 0; vy < VH; vy++) for (let vx = 0; vx < VW; vx++) {
      let hit = 0; for (let d = -R; d <= R && !hit; d++) { const x = vx + d; if (x >= 0 && x < VW && visView[vy * VW + x]) hit = 1; }
      tmp[vy * VW + vx] = hit;
    }
    for (let vy = 0; vy < VH; vy++) for (let vx = 0; vx < VW; vx++) {
      let hit = 0; for (let d = -R; d <= R && !hit; d++) { const y = vy + d; if (y >= 0 && y < VH && tmp[y * VW + vx]) hit = 1; }
      near[vy * VW + vx] = hit;
    }
    for (let k = 0; k < n; k++) if (hidGlow[k] && (hidSeen[k] || (near[k] && !z.def.forget))) bgc[k] = hidGlow[k];
    // whoever and whatever stands under a hole
    if (holes) for (const [u, m] of holes) for (const e of u.entities.filter((e) => !e.dead && !e.hidden && (u === z || e.kind !== 'enemy')).sort((a, b) => a.layer - b.layer)) {
      const S = e.sprite && spriteOf(e), a = S && spriteAnchor(e, S);
      for (let j = 0; j < (S ? S.h : 1); j++) for (let i = 0; i < (S ? S.w : 1); i++) {
        if (S && !S.mask[j * S.w + i]) continue;
        const o = m.get((S ? e.y - a.y + j : e.y) * u.w + (S ? e.x - a.x + i : e.x)); if (!o || top[o[0]]) continue;
        const [k, f] = o, c = S ? e.sprite[j][i] || ' ' : e.glyph; if (c === '\u00a0') continue;
        const sb = S && (typeof e.spriteBg === 'function' ? e.spriteBg(c, i, j, e) : e.spriteBg); if (sb) bgc[k] = tint(rgbCached(sb), f, dim);
        ch[k] = c; const sc = S && e.spriteColor && e.spriteColor(c, i, j, e); col[k] = c === ' ' ? null : tint(sc ? rgbCached(sc) : e._rgb, f, 1.2 * dim * (e.fade == null ? 1 : e.fade));
      }
    }
    const FXV = { VW, VH, ox, oy, ch, col, bgc, drawn: z.fxs && z.fxs.length ? new Uint8Array(n) : null };   // drawn: cells a multi-cell creature covers
    if (z.def.paint) z.def.paint(z, FXV);   // a zone that draws its own ground and sky: every cell, under creatures
    // multi-cell sprites (entity.sprite), drawn over terrain and single-cell entities
    for (const e of z.entities) {
      if (e.dead || e.hidden || !e.sprite) continue;
      const S = spriteOf(e), a = spriteAnchor(e, S);
      let shown = false;
      // e.spriteWhole: while any cell of it is seen (in line of sight and lit), every cell draws (dim where unseen), so
      // a 3x3 creature at the edge of your light isn't a lone head or a pair of legs (twilight blind playtest 2026-12-18)
      let whole = false;
      if (e.spriteWhole) for (const c of W.spriteCells(e)) {
        if (!z.inside(c.x, c.y)) continue; const ii = c.y * z.w + c.x;
        if (sees(ii) && Math.max(z.LR[ii] + aR, z.LG[ii] + aG, z.LB[ii] + aB) >= W.SEE_MIN) { whole = true; break; }
      }
      for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) {
        if (!S.mask[j * S.w + i]) continue;
        const x = e.x - a.x + i, y = e.y - a.y + j, vx = x - ox, vy = y - oy;
        if (vx < 0 || vy < 0 || vx >= VW || vy >= VH || !z.inside(x, y)) continue;
        const k = vy * VW + vx, ii = y * z.w + x;
        const lum = Math.max(z.LR[ii] + aR, z.LG[ii] + aG, z.LB[ii] + aB);
        const vis = sees(ii) && lum >= W.SEE_MIN;
        if (!vis && !e.spriteAlways && !whole) continue;
        shown = true;
        const c = e.sprite[j][i] || ' ';
        if (c === '\u00a0') continue;   // a hard space: part of its body, and you see the floor through it
        ch[k] = c; if (FXV.drawn) FXV.drawn[k] = 1;
        if (e.spriteBg) { const sb = typeof e.spriteBg === 'function' ? e.spriteBg(c, i, j, e) : e.spriteBg; if (sb) bgc[k] = sb; }   // one colour, or (ch, i, j, ent) -> colour or null
        if (c === ' ') { col[k] = null; continue; }
        const sc = e.spriteColor && e.spriteColor(c, i, j, e);
        const base = e.hitT > 0 ? [255, 255, 255] : sc ? rgbCached(sc) : e._rgb;
        const es = (vis ? Math.min(1.15, Math.max(0.6, Math.pow(lum, 0.6))) : 0.6) * dim * (e.fade == null ? 1 : e.fade);
        col[k] = hex(base[0] * es, base[1] * es, base[2] * es);
        if (e.flies && !e.grounded && c !== ' ') bgc[k] = FLIER_SHADOW;
      }
      if (shown && !ents.some((o) => o.e === e)) {
        ents.push({ e, vx: e.x - ox, vy: e.y - oy });
        if (e.kind === 'enemy' && !e._met) firstSight(e);
      }
    }
    // interactables in reach: a soft plate behind every cell they occupy (all footprint cells of a
    // sprite), so what you can use reads at a glance without brackets around glyphs. Telegraphs below
    // draw over it.
    W._near = W.nearby(z);
    for (const n of W._near) {
      if (n.hint) continue;
      const cells = n.e.sprite ? W.spriteCells(n.e) : [{ x: n.e.x, y: n.e.y }];
      for (const c of cells) { const vx = c.x - ox, vy = c.y - oy; if (vx >= 0 && vy >= 0 && vx < VW && vy < VH && z.canSee(c.x, c.y)) bgc[vy * VW + vx] = n.e.nearBg || W.NEAR_BG; }   // nearBg: a darker one for a big picture with its own colours
    }
    // telegraphs (warning cells) and projectiles
    for (const tg of z.telegraphs) {
      if (tg.style === 'light') continue;   // drawn by the light itself (computeLight)
      const pulse = 0.55 + 0.45 * Math.sin(tg.t * 18), prog = Math.min(1, tg.t / (tg.delay || 1));
      // 'shadow': the dark spot grows from the middle of its cells over the delay
      let mx = 0, my = 0, maxR = 0;
      if (tg.style === 'shadow' && tg.cells.length) {
        for (const c of tg.cells) { mx += c.x; my += c.y; }
        mx /= tg.cells.length; my /= tg.cells.length;
        for (const c of tg.cells) maxR = Math.max(maxR, W.screenDist(c.x - mx, c.y - my));
      }
      for (const c of tg.cells) {
        const vx = c.x - ox, vy = c.y - oy; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue;
        const k = vy * VW + vx; if (!z.inside(c.x, c.y) || !sees(c.y * z.w + c.x)) continue;
        // The warning glyph replaces any ground (floor, water, grass...), but never the player or a creature,
        // so the danger line reads as one continuous row of '!' whatever the zone's floor is.
        const occupied = (c.x === z.player.x && c.y === z.player.y) || z.entityAt(c.x, c.y, (e) => e.kind !== 'pickup');
        if (tg.style === 'squares') {
          if (!occupied) ch[k] = '!';
          col[k] = hex(tg.c[0] * pulse, tg.c[1] * pulse, tg.c[2] * pulse);
          bgc[k] = hex(tg.c[0] * 0.16 * pulse, tg.c[1] * 0.1 * pulse, tg.c[2] * 0.1 * pulse);
        } else if (tg.style === 'lane') {
          const q = 0.2 + 0.06 * Math.sin(tg.t * 9);
          bgc[k] = hex(tg.c[0] * q, tg.c[1] * q, tg.c[2] * q);
        } else if (tg.style === 'shadow') {
          if (!tg.full && W.screenDist(c.x - mx, c.y - my) > maxR * prog + 0.5) continue;
          const q = tg.full ? 0.6 + 0.4 * prog : 0.35 + 0.45 * prog;   // a full one is readable from its first frame
          bgc[k] = hex(tg.c[0] * q, tg.c[1] * q, tg.c[2] * q);
          if (!occupied && col[k]) { const fc = rgbCached(col[k]); col[k] = hex(fc[0] * 0.55, fc[1] * 0.55, fc[2] * 0.55); }   // the floor under it dims too
        } else if (tg.style === 'ground') {
          if (occupied || z.tileSolid(c.x, c.y)) continue;
          ch[k] = tg.glyphs[((c.x * 7 + c.y * 13) >>> 0) % tg.glyphs.length];
          col[k] = hex(tg.c[0], tg.c[1], tg.c[2]);
        }
      }
      // a lob (W.lob): the thing in the air, partway from where it was thrown to where it lands
      if (tg.lob) {
        const L = tg.lob, x = Math.round(L.x0 + (L.x1 - L.x0) * prog), y = Math.round(L.y0 + (L.y1 - L.y0) * prog), vx = x - ox, vy = y - oy;
        if (vx >= 0 && vy >= 0 && vx < VW && vy < VH && z.inside(x, y) && sees(y * z.w + x)) { const k = vy * VW + vx; ch[k] = L.glyph; col[k] = L.color; }
      }
    }
    W.fx.draw(z, 'ground', FXV);   // effects on the ground (js/world/fx.js): over the marks, under every big creature
    for (const p of z.projectiles) {
      const vx = p.x - ox, vy = p.y - oy; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue;
      if (!sees(p.y * z.w + p.x)) continue;
      const k = vy * VW + vx; ch[k] = p.glyph; col[k] = hex(...p._rgb);
    }
    W.fx.draw(z, 'air', FXV);
    // the player
    {
      const vx = z.player.x - ox, vy = z.player.y - oy, k = vy * VW + vx;
      if (!drawPlayer) { if (k >= 0 && k < n && vx >= 0 && vx < VW) ch[k] = ' '; /* the renderer's overlay draws the player */ }
      else if (z.dying) { ch[k] = '@'; col[k] = hex(120 * dim + 40, 40, 40); }
      else { ch[k] = W.playerGlyph(); col[k] = W.playerColor(); }
    }
    // floating text (never over the player's own cell: playtesters lost track of the @ under '-9')
    const pk = (z.player.y - oy) * VW + (z.player.x - ox);
    // Floating text never covers a creature or the player (owner: hit numbers obscured small enemies
    // and were clutter): if its row is occupied it rises one row, and occupied cells are skipped.
    const occupied = (wx, wy) => (wx === z.player.x && wy === z.player.y) || z.entitiesAt(wx, wy).some((o) => !o.hidden && o.kind !== 'pickup');
    for (const f of z.floats) {
      const a = 1 - Math.pow(f.t / f.life, 2);
      const x0 = f.x - ((f.text.length - 1) >> 1);
      let wy = f.y;
      if ([...f.text].some((c, i) => occupied(x0 + i, wy))) wy -= 1;
      const vy = wy - oy;
      let vx = x0 - ox;
      if (vy < 0 || vy >= VH) continue;
      if (f.text.length > 4) for (const e of [vx - 1, vx + f.text.length]) if (e >= 0 && e < VW && vy * VW + e !== pk && !occupied(e + ox, wy)) ch[vy * VW + e] = ' ';   // words over a drawing: a gap either side, and a darker ground
      for (const c of f.text) {
        if (vx >= 0 && vx < VW && vy * VW + vx !== pk && !occupied(vx + ox, wy)) { const k = vy * VW + vx; ch[k] = c; col[k] = hex(f.c[0] * a, f.c[1] * a, f.c[2] * a); if (f.text.length > 4 && bgc[k]) bgc[k] = '#101018'; }
        vx++;
      }
    }
    if (z.dying) {
      const msg = W.playerDeathText();
      const a = Math.min(1, z.dying.t / 0.8);
      const vy = (VH - pad) >> 1; let vx = (VW - pad - msg.length) >> 1;   // centred on the view, not the padding
      for (const c of msg) { const k = vy * VW + vx++; ch[k] = c; col[k] = hex(200 * a, 190 * a, 170 * a); }
    }
    return [ox, oy];
  }
  W._compose = compose; W._VC = VC;   // tests read the drawn cells from it
  const FLIER_SHADOW = '#26232e';
  // The @'s colour: red for a moment when hurt, else tinted by the strongest status (H5), else its own.
  const STATUS_TINT = { held: '#e0905a', down: '#9090a8', drowsy: '#b8a8e8', itch: '#c8d070', slowed: '#98c8a8' };
  W.playerGlyph = () => '@';   // content may draw you as something else for a while (js/content/realm-brews.js)
  W.playerColor = () => {
    if (W.hurtT > 0) return '#ff6a4a';
    for (const id of ['held', 'down', 'drowsy', 'itch', 'slowed']) if (W.status.has(id) && (id !== 'drowsy' || ST.drowsy.n > W.DROWSY_SLOW_AT)) return STATUS_TINT[id];
    return (W.coatTint && W.coatTint()) || '#fff4d6';   // a colour from Tansy (js/content/realm-gear.js)
  };
  // The first time you ever see an enemy type, its description goes to the log.
  function firstSight(e) {
    e._met = true;
    if (e.desc && !G.flag('saw.' + e.enemy)) { G.setFlag('saw.' + e.enemy); W.log(W.nameDesc(e.name, W.txt(e.desc, e)), 'c-acc'); }
  }

  // ======================================================================
  // rendering (HTML)
  // ======================================================================
  const ESC = { '<': '&lt;', '>': '&gt;', '&': '&amp;' };
  let lastHud = 0, perfAcc = 0, perfN = 0;
  W.perf = { renderMs: 0 };
  let lastCellKey = '', lastMapT = 0, lastHtml = '', lastMapTf = '', lastMeTf = '', lastMeCol = '', lastMe = null;
  // Draw the composed grid on the canvas: backgrounds as merged rects, then each glyph in its colour.
  function drawCanvas(cv, VW, VH, ch, col, bgc) {
    const c = W.cellPx, dpr = window.devicePixelRatio || 1;
    const pw = Math.ceil(VW * c.w), ph = Math.ceil(VH * c.h);
    if (cv.width !== Math.ceil(pw * dpr) || cv.height !== Math.ceil(ph * dpr)) {
      cv.width = Math.ceil(pw * dpr); cv.height = Math.ceil(ph * dpr); cv.style.width = pw + 'px'; cv.style.height = ph + 'px';
    }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, pw, ph);
    const dark = W.zone && W.zone.def.voidBg; if (dark) { g.fillStyle = dark; g.fillRect(0, 0, pw, ph); }   // where nothing is seen
    for (let vy = 0; vy < VH; vy++) {
      // rows are a fraction of a pixel tall: their edges are put on whole screen pixels, or faint lines show between them on a pale ground
      let vx = 0; const y0 = Math.round(vy * c.h * dpr) / dpr, y1 = Math.round((vy + 1) * c.h * dpr) / dpr;
      while (vx < VW) {
        const b = bgc[vy * VW + vx];
        if (!b) { vx++; continue; }
        let e = vx + 1; while (e < VW && bgc[vy * VW + e] === b) e++;
        g.fillStyle = b; g.fillRect(vx * c.w, y0, (e - vx) * c.w + 0.5, y1 - y0);
        vx = e;
      }
    }
    g.font = c.font; g.textBaseline = 'middle'; g.textAlign = 'left';
    let cur = null;
    for (let vy = 0; vy < VH; vy++) {
      const y = vy * c.h + c.h / 2;
      for (let vx = 0; vx < VW; vx++) {
        const k = vy * VW + vx, chr = ch[k];
        if (chr === ' ' || !col[k]) continue;
        if (col[k] !== cur) { cur = col[k]; g.fillStyle = cur; }
        g.fillText(chr, vx * c.w, y);
      }
    }
  }
  W.FX_MS = 30;    // and this often while an effect is running (js/world/fx.js)
  W.MAP_MS = 50;   // the map's HTML is rebuilt at most this often between steps (see W.render)
  W.render = (force) => {
    const v = W.view; if (!v) return;
    const z = W.zone;
    if (!z) {
      v.map.innerHTML = '<span class="c-dim">' + G.esc('\n\n\n\n\n\n\n\n\n\n            ' + (G.flag('dawn') ? 'You aren\'t anywhere yet.' : 'It\'s dark out here, and you aren\'t anywhere yet.')) + '</span>';
      v.hud.textContent = ''; return;
    }
    const t0 = performance.now();
    if (force || z._litT !== z.t) computeLight(z);   // update() already lit this step
    // smooth scrolling: compose one extra row/column at the integer origin, then slide the grid by the
    // fraction of a cell (CSS transform) and draw the player as an overlay at its gliding position
    const smooth = !!(v.me && W.cellPx && W.cellPx.w);
    const vp = W.visualPos(z);
    const [fx, fy] = cameraOrigin(z, vp.x, vp.y);
    const ox = Math.floor(fx), oy = Math.floor(fy);
    const org = smooth ? [ox, oy] : viewOrigin(z);
    // Rebuilding the map's HTML is the expensive part (a playtester on a slower machine had a hitch every
    // few seconds: the browser re-parsing thousands of colour spans 60 times a second, then collecting the
    // garbage). The grid's contents (flicker, water, creatures between steps) only need ~20 updates a
    // second; the glide itself is a CSS transform, applied every frame below. So the HTML is rebuilt when
    // the origin or the player's cell changes, on a forced render, or at most every MAP_MS.
    const now0 = performance.now(), cellKey = org[0] + ',' + org[1] + ',' + z.player.x + ',' + z.player.y + ',' + (z.dying ? 1 : 0);
    const rebuild = force || cellKey !== lastCellKey || now0 - lastMapT >= (W.fx.busy(z) ? W.FX_MS : W.MAP_MS) || W._mapDirty;
    W._org = org;
    // The map is drawn on a canvas once the cell size is measured (tab-outside.js): one surface, no
    // per-run elements for the browser to lay out and garbage-collect. The <pre> stays for messages and
    // for measuring, and as the renderer when there's no canvas.
    const useCanvas = smooth && !!(v.grid && W.cellPx.font);
    if (v.grid) { v.grid.style.display = useCanvas ? '' : 'none'; v.map.style.visibility = useCanvas ? 'hidden' : ''; }
    if (rebuild) {
    lastCellKey = cellKey; lastMapT = now0; W._mapDirty = false;
    compose(z, smooth ? 1 : 0, W._org, !smooth);
    const VW = W.VIEW_W + (smooth ? 1 : 0), VH = W.VIEW_H + (smooth ? 1 : 0), ch = VC.ch, col = VC.col, bgc = VC.bg;
    if (useCanvas) drawCanvas(v.grid, VW, VH, ch, col, bgc);
    else {
    // Merge runs of identical (color, background). A space has no color of its own, so it
    // joins any run with the same background.
    let html = '';
    const span = (run, fg, bg) => (!fg && !bg ? run
      : '<span style="' + (fg ? 'color:' + fg : '') + (bg ? (fg ? ';' : '') + 'background:' + bg : '') + '">' + run + '</span>');
    for (let vy = 0; vy < VH; vy++) {
      let run = '', rc = null, rb = null;
      for (let vx = 0; vx < VW; vx++) {
        const k = vy * VW + vx, c = ch[k], bg = bgc[k];
        const cc = c === ' ' ? null : col[k];
        if (bg !== rb) { if (run) html += span(run, rc, rb); run = ''; rc = cc; rb = bg; }
        else if (cc !== null && cc !== rc) {
          if (rc === null) rc = cc;
          else { html += span(run, rc, rb); run = ''; rc = cc; }
        }
        run += cc === null ? ' ' : (ESC[c] || c);
      }
      if (run) html += span(run, rc, rb);
      html += '\n';
    }
    if (html !== lastHtml) { v.map.innerHTML = html; lastHtml = html; }   // identical map: no DOM work at all
    }
    }
    if (smooth) {
      const c = W.cellPx;
      // only touch styles that changed (each write can cost the browser a style pass)
      const [sx, sy] = W.fx.offset(z);   // a shaken view
      const mt = 'translate(' + (-(fx - ox) * c.w + sx).toFixed(1) + 'px,' + (-(fy - oy) * c.h + sy).toFixed(1) + 'px)';
      const et = 'translate(' + ((vp.x - fx) * c.w + sx).toFixed(1) + 'px,' + ((vp.y - fy) * c.h + sy).toFixed(1) + 'px)';
      const ec = z.dying ? '#8a3030' : W.playerColor();
      if (lastMe !== v.me) lastMapTf = lastMeTf = lastMeCol = '';   // the view was built again (a save was loaded): the new elements have no place yet
      if (mt !== lastMapTf) { (useCanvas ? v.grid : v.map).style.transform = mt; lastMapTf = mt; }
      if (et !== lastMeTf) { v.me.style.transform = et; lastMeTf = et; }
      if (ec !== lastMeCol) { v.me.style.color = ec; lastMeCol = ec; }
      lastMe = v.me;
      const eg = W.playerGlyph(); if (v.me.textContent !== eg) v.me.textContent = eg;
      if (v.me.style.display) v.me.style.display = '';
    } else if (v.me) { v.map.style.transform = ''; v.me.style.display = 'none'; lastMapTf = lastMeTf = ''; }
    const now = performance.now();
    if (force || now - lastHud > 120 || W._logDirty) { lastHud = now; renderHud(z); renderLog(); }
    perfAcc += now - t0; perfN++;
    if (perfN >= 30) { W.perf.renderMs = +(perfAcc / perfN).toFixed(3); perfAcc = 0; perfN = 0; }
  };

  function bar(frac, len) {
    const n = Math.max(0, Math.min(len, Math.round(frac * len)));
    return '#'.repeat(n) + '·'.repeat(len - n);
  }
  // write an element's HTML only when it changed (the HUD, log and fight strip refresh ~8 times a second)
  const setHtml = (el, h) => { if (el._h !== h) { el.innerHTML = h; el._h = h; } };
  const stockRows = (z) => (z.def.stock ? z.def.stock(z) || [] : []);
  W.stockRows = stockRows;
  function renderHud(z) {
    const st = G.stats(), hp = W.zone && W.zone.dying ? 0 : Math.max(0, Math.ceil(G.state.hp)), frac = hp / st.maxHp;
    const hpCls = frac > 0.5 ? 'c-good' : frac > 0.25 ? 'c-acc' : 'c-bad';
    const lan = G.equipped('lantern'), wep = G.equipped('weapon');
    const L = [];
    const pad = (s, n) => (s + ' '.repeat(n)).slice(0, n);
    L.push('<span class="c-acc">' + G.esc(z.name) + '</span>');
    L.push('<span class="c-dim">' + '-'.repeat(Math.min(24, Math.max(8, z.name.length))) + '</span>');
    // zoneDef.job(z) -> { head, text, n?, cap?, done?, more?: [[heading, [{ t, c? }]]] }: what you're here to do, first thing in the panel and always there (owner, 2026-12-28: "obviously displayed off to the side")
    const job = z.def.job && z.def.job(z);
    if (job) L.push('<span class="hud-job' + (job.done ? ' done' : '') + '"><b>' + G.esc(job.head) + '</b>\n' + G.esc(job.text) + (job.cap > 1 ? '\n<b>' + job.n + ' / ' + job.cap + '</b>' : '') + (job.more || []).map(([h, rows]) => '\n\n' + (h ? '<b>' + G.esc(h) + '</b>\n' : '') + rows.map((q) => (h ? '  ' : '') + (q.c ? '<span style="color:' + q.c + '">' + G.esc(q.t) + '</span>' : G.esc(q.t))).join('\n')).join('') + '</span>');
    L.push('hp  <span class="' + hpCls + '">[' + bar(frac, 14) + ']</span>');
    L.push('    ' + hp + ' / ' + st.maxHp + (G.inCombat ? '  <span class="c-bad">fighting</span>' : ''));
    L.push('jar <span class="c-ff">' + G.fmt(G.ff()) + '</span>');
    // a zone's own stock (zoneDef.stock(z) -> [{glyph, color, name, n, cap?, stored?}]; stored: more kept elsewhere, shown as "(+N stored)"), e.g. the lantern works' glowcaps, wax
    // and candles (owner, 2026-12-10: the player couldn't tell how much of each they had)
    for (const s of stockRows(z)) L.push((s.key ? '<span class="stock-row" data-stock="' + G.esc(s.key) + '">' : '<span>') + '<span style="color:' + s.color + '">' + G.esc(s.glyph) + '</span> ' + G.esc(s.name) + ' <span class="c-ff">' + G.fmt(Math.floor(s.n)) + '</span>' + (s.cap != null ? '<span class="c-dim"> / ' + G.fmt(s.cap) + '</span>' : '') + (s.stored >= 1 ? '<span class="c-dim"> (+' + G.fmt(Math.floor(s.stored)) + ' stored)</span>' : '') + '</span>');
    L.push('');
    const held = capped(z) && heldLight(z);
    if (capped(z)) L.push('<span class="c-dim">light </span>' + G.esc(held ? held.name || 'the candle' : 'none'));
    else L.push('<span class="c-dim">light </span>' + G.esc(lan ? lan.name : 'just the jar') + ' <span class="c-dim">(r' + W.playerLightRadius() / W.scale() + ')</span>');
    L.push('<span class="c-dim">hand  </span>' + G.esc(wep ? wep.name : 'bare hands') + ' <span class="c-dim">(atk ' + st.atk + ')</span>');
    // zoneDef.hudLine(z) -> [label, text] or null: one line of the zone's own (the course through the twilight wood)
    const own = z.def.hudLine && z.def.hudLine(z); if (own) L.push('<span class="c-dim">' + G.esc((own[0] + '      ').slice(0, Math.max(6, own[0].length + 1))) + '</span><span class="c-good">' + G.esc(own[1]) + '</span>');
    // zoneDef.nextLine(z) -> [label, text, label, text, ...] or null: what the player is working towards here (the order book's quest)
    const nxt = z.def.nextLine && z.def.nextLine(z); if (nxt) for (let i = 0; i < nxt.length; i += 2) L.push('<span class="c-dim">' + G.esc((nxt[i] + '      ').slice(0, 6)) + '</span><span class="c-acc">' + G.esc(nxt[i + 1]) + '</span>');
    // active potions/buffs with seconds left (e.g. breath underwater: the player must see it run out)
    for (const b of G.activeBuffs()) {
      const left = Math.ceil(G.buff(b.id)); if (!(left > 0)) continue;
      L.push('<span class="c-water">' + G.esc(G.buffNames[b.id] || b.id) + '</span> <span class="' + (left <= 30 ? 'c-bad' : 'c-dim') + '">' + (left >= 60 ? Math.floor(left / 60) + 'm' + String(left % 60).padStart(2, '0') : left + 's') + '</span>');
    }
    // statuses (H5) and eating, in the same place
    for (const t of statusTexts()) L.push('<span class="c-bad">' + G.esc(t) + '</span>');
    L.push('');
    const heals = Object.keys(G.state.inv).filter((id) => G.data.items[id] && G.data.items[id].heal > 0).reduce((a, id) => a + G.qty(id), 0);
    const near = W._near || [];
    if (near.length) {
      L.push('<span class="c-dim">nearby</span>');
      for (const n of near.filter((q) => !q.dup).slice(0, 4)) L.push('  ' + G.esc(n.e.name || n.e.kind) + ' <span class="c-dim">' + G.esc(n.verb) + '</span>');
      const uniq = near.filter((q) => !q.dup).length;
      if (uniq > 4) L.push('  <span class="c-dim">and ' + (uniq - 4) + ' more</span>');
      L.push('');
    }
    L.push(W.zone && W.zone.def.side ? '<span class="c-dim">[a d] </span> run\n<span class="c-dim">[w]   </span> jump' : '<span class="c-dim">[wasd]</span> move / bump');
    if (G.tabUnlocked('map')) L.push('<span class="c-dim">[m]   </span> map');
    L.push('<span class="c-dim">[f]   </span> flash <span class="c-ff">' + W.flashCost() + '</span>');
    L.push('<span class="c-dim">[h]   </span> eat ' + (heals ? '<span class="c-good">(' + heals + ')</span>' : '<span class="c-dim">(none)</span>'));
    const slots = W.spellSlots();
    for (let k = 1; k <= 4; k++) if (slots[k]) {
      const s = slots[k], c = typeof s.cost === 'function' ? s.cost() : s.cost || 0;
      const rdy = (W.cd.spells[s.id] || 0) <= 0;
      L.push('<span class="c-dim">[' + k + ']   </span> ' + (rdy ? '' : '<span class="c-dim">') + G.esc(s.name) + (rdy ? '' : '</span>') + ' <span class="c-ff">' + c + '</span>');
    }
    // verbs from carried items (keys 5-9, 0), after the spells
    const verbs = W.verbSlots();
    for (const k of W.VERB_KEYS) if (verbs[k]) {
      const v = verbs[k], c = verbCost(v), rdy = W.verbReady(v);
      L.push('<span class="c-dim">[' + k + ']   </span> ' + (rdy ? '' : '<span class="c-dim">') + G.esc(v.name) + (rdy ? '' : '</span>') + (c ? ' <span class="c-ff">' + c + '</span>' : ''));
    }
    for (const f of W.SIDE_KEYS) { const r = f(z); if (r) L.push('<span class="c-dim">[' + r[0] + ']   </span> ' + G.esc(r[1])); }   // keys other content listens for: f(z) -> [key, label] or null
    // target / boss
    let tgt = null;
    for (const e of z.entities) if (e.kind === 'enemy' && !e.dead && e.engaged && z.canSee(e.x, e.y)) {
      if (!tgt || (e.boss && !tgt.boss) || (!!e.boss === !!tgt.boss && dist(e, z) < dist(tgt, z))) tgt = e;
    }
    if (tgt) {
      L.push('');
      L.push((tgt.boss ? '<span class="c-bad">' : '<span class="c-acc">') + G.esc(pad(tgt.name, 26)) + '</span>');
      L.push('<span class="c-bad">[' + bar(tgt.hp / tgt.maxHp, 14) + ']</span> ' + Math.ceil(tgt.hp) + '/' + tgt.maxHp + (tgt.stun > 0 ? ' <span class="c-water">dazed</span>' : ''));
    }
    // the fight strip under the map (W.view.fight): shown while in combat
    if (W.view.fight) {
      if (G.inCombat && !z.dying) {
        const fits = tgt ? G.clamp(Math.floor((48 - tgt.name.length) / 2), 6, 20) : 20;   // both bars get shorter for a long name: the row is as wide as the map, and used to push the panel off the screen
        const big = (f, n) => { const k = Math.round(G.clamp(f, 0, 1) * n); return '\u2588'.repeat(k) + '\u2591'.repeat(n - k); };
        let h = '<span class="c-dim">you </span><span class="' + hpCls + '">' + big(frac, fits) + '</span> ' + hp + '/' + st.maxHp;
        if (tgt) h += '   <span class="c-dim">' + G.esc(tgt.name) + ' </span><span class="c-bad">' + big(tgt.hp / tgt.maxHp, fits) + '</span> ' + Math.ceil(tgt.hp) + '/' + tgt.maxHp;
        const sts = statusTexts();
        if (sts.length) h += '  <span class="c-bad">' + G.esc(sts.join('  ')) + '</span>';
        setHtml(W.view.fight, h);
      } else setHtml(W.view.fight, '&nbsp;');
    }
    if (W.hover) { L.push(''); L.push('<span class="c-dim">' + G.esc(W.hover) + '</span>'); }
    setHtml(W.view.hud, L.join('\n'));
  }
  const dist = (e, z) => Math.abs(e.x - z.player.x) + Math.abs(e.y - z.player.y);
  // 'held 1s', 'drowsy 64', 'mites x2 5s', 'darkened -2 4s', 'eating': the HUD, the fight strip and textView
  function statusTexts() {
    const out = W.status.list().map((s) => s.label + (s.id === 'drowsy' ? ' ' + s.n : (s.id === 'itch' ? ' x' + s.n : s.id === 'dark' ? ' -' + s.n : '') + ' ' + Math.ceil(s.left) + 's'));
    if (W._eat) out.push('eating');
    return out;
  }
  function renderLog() {
    W._logDirty = false;
    if (W.view.hint) {
      W.view.hint.style.display = W.hintLine ? '' : 'none';
      setHtml(W.view.hint, W.hintLine ? '<span class="wh-mark">!</span> ' + G.esc(W.hintLine) : '');
    }
    if (W.fitLog) W.fitLog();
    const shown = W.lines.slice(-5);
    setHtml(W.view.log, shown.map((l, i) => {
      const old = i < shown.length - 2 ? ' old' : '';
      return '<div class="wl ' + (l.cls || '') + old + '">' + G.esc(l.msg) + '</div>';
    }).join(''));
  }

  // Describe the cell under the mouse (only what you can see or remember).
  W.describeCell = (vx, vy) => {
    const z = W.zone; if (!z) return null;
    const [ox, oy] = W._org || viewOrigin(z);   // the origin the map was last drawn with
    const x = vx + ox, y = vy + oy;
    if (!z.inside(x, y)) return null;
    const i = y * z.w + x;
    if (x === z.player.x && y === z.player.y) return 'You, holding a jar.';
    const vis = seesOf(z)(i) && z.lightAt(x, y) >= W.SEE_MIN;
    if (!vis && !z.seen[i]) return null;
    const e = z.entityAt(x, y, (q) => !q.hidden);
    if (e && (vis || W.kinds[e.kind].remember)) {
      // a kind may add a line about the entity's current state (e.g. a lamp with wax waiting)
      const desc = e.desc ? W.txt(e.desc, e) : '', extra = W.kinds[e.kind].descExtra ? W.kinds[e.kind].descExtra(e, z) : '';
      return W.nameDesc(e.name || e.kind, [desc, extra].filter(Boolean).join(' '));
    }
    const t = z.cells[i];
    return W.nameDesc(t.name, t.desc ? W.txt(t.desc, t) : '') + (vis ? '' : ' (remembered)');
  };

  // ======================================================================
  // textView (agent playtesting)
  // ======================================================================
  // {zone, name, hp, maxHp, fireflies, pos, viewport, legendOfVisibleEntities, log, dialogOpen, dead}
  W.textView = () => {
    const z = W.zone;
    if (!z) return { zone: null, hp: G.state.hp, maxHp: G.stats().maxHp, viewport: '', legendOfVisibleEntities: [], log: W.lines.slice(-8).map((l) => l.msg) };
    computeLight(z);
    compose(z);
    const VW = W.VIEW_W, rows = [];
    for (let y = 0; y < W.VIEW_H; y++) rows.push(VC.ch.slice(y * VW, (y + 1) * VW).join('').replace(/\s+$/, ''));
    // parts that pass damage to a body (e.g. Old Gulp's cells, `redirect`) are listed once, as the body
    const legend = VC.ents.filter(({ e }) => !e.redirect).map(({ e }) => {
      const o = { glyph: e.glyph, name: e.name || e.kind, kind: e.kind, dx: e.x - z.player.x, dy: e.y - z.player.y };
      if (e.kind === 'enemy') { o.hp = e.hp; o.maxHp = e.maxHp; if (e.shadow) o.shadow = true; if (e.stun > 0) o.stunned = true; if (e.flies && !e.grounded) o.flying = true; if (e.carrying) o.carrying = e.carrying.fireflies ? 'fireflies' : e.carrying.carry || G.data.items[e.carrying.item].name; }
      if (e.kind === 'lamp' || e.isLit !== undefined) o.lit = !!e.isLit; // lamps, braziers, cairns: anything that can be lit
      if (e.kind === 'chest' || e.kind === 'door') o.open = !!e.open;
      if (e.kind === 'exit' && e.to) o.to = e.to;
      return o;
    });
    return {
      zone: z.id, name: z.name, hp: Math.ceil(G.state.hp), maxHp: G.stats().maxHp, fireflies: G.ff(),
      pos: { x: z.player.x, y: z.player.y }, light: W.playerLightRadius() / z.scale, inCombat: !!G.inCombat,
      // the HUD's key list (what a human reads on the right of the map)
      keys: ['f flash (' + W.flashCost() + ')', 'h eat (' + Object.keys(G.state.inv).filter((id) => G.data.items[id] && G.data.items[id].heal > 0).reduce((a, id) => a + G.qty(id), 0) + ' food)']
        .concat(Object.entries(W.spellSlots()).map(([k, s]) => k + ' ' + s.name + ' (' + (typeof s.cost === 'function' ? s.cost() : s.cost || 0) + ')' + (W.cd.spells[s.id] > 0 ? ' [not ready]' : '')))
        .concat(W.VERB_KEYS.filter((k) => W.verbSlots()[k]).map((k) => { const v = W.verbSlots()[k], c = verbCost(v); return k + ' ' + v.name + (c ? ' (' + c + ')' : '') + (W.verbReady(v) ? '' : ' [not ready]'); })),
      job: z.def.job ? z.def.job(z) : undefined,
      stock: stockRows(z).map((s) => ({ name: s.name, n: Math.floor(s.n), cap: s.cap, stored: s.stored >= 1 ? Math.floor(s.stored) : undefined })),
      buffs: G.activeBuffs().map((b) => (G.buffNames[b.id] || b.id) + ' ' + Math.ceil(G.buff(b.id)) + 's'),
      statuses: statusTexts(),
      // the tells you can see that are not '!' squares (H3): {style, dx, dy, w, h} boxes relative to you, so an agent
      // reading the text view sees a lane, a landing shadow or heaving ground as well as a person would
      tells: z.telegraphs.filter((tg) => tg.style !== 'squares' && tg.cells.some((c) => z.inside(c.x, c.y) && z.los[c.y * z.w + c.x] === 1)).map((tg) => {
        const xs = tg.cells.map((c) => c.x), ys = tg.cells.map((c) => c.y), x0 = Math.min(...xs), y0 = Math.min(...ys);
        return { style: tg.style, dx: x0 - z.player.x, dy: y0 - z.player.y, w: Math.max(...xs) - x0 + 1, h: Math.max(...ys) - y0 + 1, left: +Math.max(0, tg.delay - tg.t).toFixed(2) };
      }),
      // the HUD's 'nearby' list: interactables within NEAR_DIST, with what bumping them does
      nearby: (W._near || []).filter((n) => !n.dup).map((n) => ({ name: n.e.name || n.e.kind, verb: n.verb, dx: n.e.x - z.player.x, dy: n.e.y - z.player.y })),
      dead: !!z.dying, dialogOpen: !!(G.ui.dialogOpen && G.ui.dialogOpen()),
      viewport: rows.join('\n'), legendOfVisibleEntities: legend,
      hint: W.hintLine, log: W.lines.slice(-8).map((l) => l.msg),
    };
  };

  // ======================================================================
  // persistence + lifecycle
  // ======================================================================
  G.on('tick', () => { if (W.zone) W.zone.flushSeen(); });
  window.addEventListener('beforeunload', () => { if (W.zone && !G._wiping) { W.zone.flushSeen(); } }, true);
  // A save was loaded (slot/import/wipe): drop the live zone; the tab re-enters from G.state.
  G.on('reset', () => {
    W.zone = null; W.lines = []; pendingEnter = null; G.inCombat = false;
    W.visible = false; W.held.clear(); W.queued = null; W.cd.spells = {}; W.hover = null; W.hurtT = 0;
    W.cd.verbs = {}; W.verbVisit = {}; W.slowT = 0; W.stopT = 0; W.timeScale = 1; W.lookT = 0; W.cd.block = 0; W.cd.ring = 0; W.cd.lure = 0;
    ST = {}; W._eat = null; W.habit.reset(); W.lastKnock = null;
  });

  // Console-only: jump into any zone (e.g. G.debugEnter('_test')).
  G.debugEnter = (id, x, y) => {
    G.ui.unlockTab('outside');
    G.enterZone(id, x, y);
    G.ui.switchTab('outside');
    return W.zone;
  };
})();
