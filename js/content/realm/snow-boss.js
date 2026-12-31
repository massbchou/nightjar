// THE ALPHA YETI (66): his hall (zone tw_snowcave) and the top of his mound (tw_snowtop). Spec: docs/wiki/66-snow-forest.md.
// The floor is painted from the state of the fight (S.hall), never edited by hand: `paint` is a pure function of which plates of
// the roof are down, how much of each stump is left, and where he has ploughed.
//
// Nine plates of roof, three by three, 60 x 26 each. One that has come down is a field of snow you can stand on: high ground.
(function () {
  const W = G.world, S = G.realmSnow, AS = W.CELL_ASPECT, NB = '\u00a0';
  const HW = 228, HH = 98, MID = { x: 114, y: 49 }, PW = 60, PH = 26, PX = MID.x - 90, PY = MID.y - 39;
  const soft = (o) => Object.assign({ tile: '.' }, o), hard = (o) => Object.assign({ tile: '^', solid: true }, o), P = S.PAL;
  const FACE = { bg: P.face, color: '#33415f', glyphs: '│' + NB + '╷' + NB + NB, rows: 2 };
  S.isUp = (z, x, y) => z.inside(x, y) && z.up(x, y) > 0;
  const UP = { up: 1, face: FACE };
  // slope tiles go from low to high in five steps, '1' the lowest
  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const FLOOR = '#2f384d', DAY = ['#2f384d', '#343e55', '#3a455e', '#414d68', '#485573', '#4f5d7c'], TOP = '#c8d4e8', ICE = '#b4d2e8';
  const UPWARD = (z) => { if (S.goUp) S.goUp(z); };
  const WAY = (bg, glyphs, more) => soft(Object.assign({ slope: true, way: true, glyphs, color: ['#4aa8ec', '#8fb0d8'], bg, name: 'the heap he went up by', desc: 'The heap of snow goes all the way up to the roof, and there are blue handprints on it.' }, more));
  const T = {
...Object.fromEntries([...'-=+~*'].flatMap((c, n) => [[c, WAY([mix('#5c6c8c', '#f2f6ff', n / 4)], NB.repeat(4) + '░·', n === 4 ? { glyphs: '▴' + NB + NB, onStep: UPWARD } : n === 3 ? { onStep: UPWARD } : {})], ['PQRST'[n], WAY([mix('#46557a', '#b9c8e2', n / 4)], NB.repeat(3) + '╲' + NB, n === 3 ? { onStep: UPWARD } : {})]])),
    f: soft({ glyphs: NB.repeat(14) + '.', color: ['#56637f'], bg: [FLOOR, '#30394f', '#2e374b'], bare: true, floor: true, name: 'the floor of the hall', desc: 'The floor is old ice, scratched all over by very large feet.' }),
    // the floor, a shade lighter for every piece of roof that has come down, and the beams' lines where the sky shows past them
    ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => ['uvwxy'[n - 1], soft({ glyphs: NB.repeat(14) + '.', color: ['#6a7896'], bg: [DAY[n]], bare: true, floor: true, name: 'the floor of the hall', desc: 'The floor is old ice, scratched all over by very large feet.' })])),
    L: soft({ glyphs: NB, color: ['#1a2030'], bg: ['#5d7396'], bare: true, floor: true, name: 'a line of sky', desc: 'Evening, coming in past the end of a beam.' }),
    W: soft({ glyphs: NB.repeat(9) + '░', color: ['#7c8cac'], bg: ['#414d68', '#445070'], slope: true, trench: true, name: 'a trench', desc: 'A trench through the snow, as wide as a cart.' }),
    l: soft({ glyphs: NB, color: ['#1a2030'], bg: ['#20273a'], bare: true, floor: true, name: 'a line of shadow', desc: 'The shadow of a beam. The beams divide the roof into nine pieces.' }),
    o: soft({ glyphs: '•', color: ['#0b0f1a'], bg: [FLOOR], bare: true, floor: true, name: 'a small round shadow', desc: 'The shadow of an icicle that\'s too high up to see.' }),
    t: soft(Object.assign({ glyphs: NB, color: ['#5a6884'], bg: ['#161b2a'], bare: true, floor: true, name: 'shadow' })),
    U: soft(Object.assign({ glyphs: NB.repeat(12) + '╱', color: ['#8fb0ca'], bg: [ICE, '#b7d4ea'], name: 'the top of a stump', desc: 'The top of a stump of fallen ice, about as high as the alpha yeti\'s chin.' }, UP)),
    N: soft(Object.assign({ glyphs: NB.repeat(26) + '.', color: ['#9aabc6'], bg: [TOP, '#cbd7ea', '#c5d2e6'], name: 'the snow that was the roof', desc: 'A piece of the roof with a year of snow on it, lying under the open sky.' }, UP)),
    B: soft(Object.assign({ glyphs: '▄▖▗', color: ['#a8c8e0'], bg: [TOP], name: 'a block of the roof', desc: 'A block of ice from the roof, as clear as a window.' }, UP)),
    V: soft(Object.assign({ glyphs: '▂', color: ['#eef4ff'], bg: [TOP], name: 'the edge', desc: 'The edge of a drop as high as you are.' }, UP)),
    '#': hard({ tile: '#', glyphs: '╲' + NB + '╱' + NB + NB + NB, color: ['#26304a'], bg: ['#0a0e18', '#0b101b'], opaque: true, name: 'the wall of the hall', desc: 'A wall of packed snow, frozen as hard as brick. There are hand prints in it.' }),
    X: hard({ glyphs: '▀', color: ['#46547a'], bg: ['#0a0e18'], opaque: true, name: 'the wall of the hall', desc: 'A wall of packed snow, frozen as hard as brick. There are hand prints in it.' }),
    K: soft({ glyphs: NB.repeat(6) + '.', color: ['#39435c'], bg: ['#232a3c'], name: 'the tunnel', desc: 'The tunnel is full of footprints, and most of them are going in.' }),
    O: soft({ glyphs: '·', color: ['#c4d1e6'], bg: ['#4a5670'], name: 'the way out', desc: 'The way out into the snow, where it\'s cold and quiet.' }),
    g: soft({ glyphs: '▖▗▘▝' + NB + NB, color: ['#9cc0da'], bg: [FLOOR], bare: true, floor: true, name: 'broken ice', desc: 'Broken ice from a stump.' }),
  };
  for (const [c, a] of [[')', '▹'], ['(', '◃'], ['^', '▵']]) T[c] = Object.assign({}, T.W, { glyphs: a, color: ['#c4d4ec'], desc: 'You can walk up here.' });
  for (let k = 1; k <= 5; k++) { T['' + k] = soft({ glyphs: NB + '▹' + NB, color: [mix(FLOOR, '#ffffff', 0.25 + k * 0.1)], bg: [mix(FLOOR, TOP, k / 6)], slope: true, name: 'a slope', desc: 'You can walk up here.' }); T['abcde'[k - 1]] = soft({ glyphs: NB + '◃' + NB, color: [mix(FLOOR, '#ffffff', 0.25 + k * 0.1)], bg: [mix(FLOOR, TOP, k / 6)], slope: true, name: 'a slope', desc: 'You can walk up here.' }); }
  for (let k = 1; k <= 3; k++) T['ijk'[k - 1]] = soft({ glyphs: NB + '▵' + NB + NB, color: [mix(FLOOR, '#ffffff', 0.35 + k * 0.12)], bg: [mix(FLOOR, TOP, k / 4)], slope: true, name: 'a slope', desc: 'You can walk up here.' });

  // ---------------------------------------------------------------- the hall
  // eight stumps in four pairs, the same in every quarter: each pair on one piece of floor, under one plate: the inner one
  // slopes to the middle, the outer one to the wall, and between the two a gap that the pole clears
  const STUMP = { w: 15, h: 5, slope: 4 };
  const STUMPS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sy]) => [[42, 17, 1], [65, 19, 0]].map(([dx, dy, inner]) => ({ x: MID.x + sx * dx - 7, y: MID.y + sy * dy - 2, w: STUMP.w, h: STUMP.h, side: inner ? -sx : sx })));
  const plateOf = (x, y) => { const i = Math.floor((x - PX) / PW), j = Math.floor((y - PY) / PH); return i < 0 || j < 0 || i > 2 || j > 2 ? -1 : j * 3 + i; };
  // the walls: a fat plus with round shoulders, and a mouth in the middle of each side with its tunnel going off
  const inHall = (x, y) => { const dx = Math.abs(x - MID.x), dy = Math.abs(y - MID.y); if (dx <= 100 && dy <= 42) { const cx = Math.max(0, dx - 82), cy = Math.max(0, dy - 32); return (cx / 18) ** 2 + (cy / 10) ** 2 <= 1; } return false; };
  const inTunnel = (x, y) => { const dx = Math.abs(x - MID.x), dy = Math.abs(y - MID.y); return (dx <= 9 + Math.max(0, 46 - dy) && dy > 40) || (dy <= 4 + Math.max(0, 104 - dx) / 2 && dx > 98); };
  const open = (x, y) => x >= 0 && y >= 0 && x < HW && y < HH && (inHall(x, y) || inTunnel(x, y));

  // state: { down: [plates], stumps: [2 whole | 1 half | 0 gone] x 8, trench: [[x, y, half width], ...] }
  const fresh = () => ({ down: [], stumps: STUMPS.map(() => 2), trench: [], heaps: [] });
  const HEAP = { w: 13, h: 4 };   // what an ice bomb leaves
  // how much of a fallen plate's edge has crumbled away: up to three columns and one row, never where it joins another
  function ragged(st, x, y) {
    const k = plateOf(x, y), i = (x - PX) % PW, j = (y - PY) % PH, on = (a, b) => { const X = (k % 3) + a, Y = Math.floor(k / 3) + b; return X >= 0 && Y >= 0 && X < 3 && Y < 3 && st.down.includes(Y * 3 + X); };
    const c = Math.round(1.4 + Math.sin(y * 1.3 + k) * 1.4 + Math.sin(y * 0.6) * 0.6), q = Math.sin(x / 3.1 + k * 2) + Math.sin(x / 7.3) > 0.5 ? 1 : 0;
    return (i < c && !on(-1, 0)) || (PW - 1 - i < c && !on(1, 0)) || (j < q && !on(0, -1)) || (PH - 1 - j < q && !on(0, 1));
  }
  function paint(st) {
    const g = new Array(HW * HH).fill('#'), at = (x, y) => g[y * HW + x], set = (x, y, c) => { if (open(x, y)) g[y * HW + x] = c; }, up = (x, y) => x >= 0 && y >= 0 && x < HW && y < HH && 'UNVB'.includes(at(x, y));
    const cut = new Set(); for (const [cx, cy, r] of st.trench) for (let y = Math.floor(cy - r / AS); y <= cy + r / AS; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, (y - cy) * AS) <= r) cut.add(y * HW + x);
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      if (!open(x, y)) { if (y + 1 < HH && open(x, y + 1)) g[y * HW + x] = 'X'; continue; }
      if (!inHall(x, y)) { g[y * HW + x] = x < 2 || y < 1 || x > HW - 3 || y > HH - 2 ? 'O' : 'K'; continue; }
      const k = plateOf(x, y), day = Math.min(5, st.down.length); let c = day ? 'uvwxy'[day - 1] : 'f';
      if (k >= 0 && st.down.includes(k)) c = cut.has(y * HW + x) ? 'W' : ragged(st, x, y) ? ((x * 7 + y * 5) % 3 ? 'g' : 'f') : (x * 13 + y * 29 + ((x * y) % 7)) % 97 < 2 ? 'B' : 'N';
      else if (k >= 0) { const i = (x - PX) % PW, j = (y - PY) % PH; if (i < 1 || i > PW - 2 || j < 1) c = (i < 1 && st.down.includes(plateOf(x - 1, y))) || (i > PW - 2 && st.down.includes(plateOf(x + 1, y))) || (j < 1 && st.down.includes(plateOf(x, y - 1))) ? 'L' : 'l'; else if (!day && (j === 6 || j === 13 || j === 20) && (i + (j === 13 ? 7 : 0)) % 15 === 8) c = 'o'; }
      g[y * HW + x] = c;
    }
    // a slope up on to each field, in the middle of every side that isn't against another field
    for (const k of st.down) {
      const x0 = PX + (k % 3) * PW, y0 = PY + Math.floor(k / 3) * PH, mx = x0 + PW / 2, my = y0 + PH / 2, other = (i, j) => { const a = (k % 3) + i, b = Math.floor(k / 3) + j; return a >= 0 && b >= 0 && a < 3 && b < 3 && st.down.includes(b * 3 + a); };
      const put = (x, y, c) => { if (!cut.has(y * HW + x)) set(x, y, c); };
      for (let n = 0; n < 5; n++) for (let y = -3; y <= 3; y++) { if (!other(-1, 0)) put(x0 + n, my + y, '' + (n + 1)); if (!other(1, 0)) put(x0 + PW - 1 - n, my + y, 'abcde'[n]); }
      for (let n = 0; n < 3; n++) for (let x = -7; x <= 7; x++) { if (!other(0, 1)) put(mx + x, y0 + PH - 1 - n, 'ijk'[n]); if (!other(0, -1)) put(mx + x, y0 + n, 'ijk'[n]); }
    }
    STUMPS.forEach((s, n) => {
      if (!st.stumps[n] || st.down.includes(plateOf(s.x + 7, s.y + 2))) return; const half = st.stumps[n] === 1, w = half ? 8 : s.w, x0 = half && s.side < 0 ? s.x : half ? s.x + s.w - w : s.x;
      for (let y = 0; y < s.h; y++) for (let x = 0; x < w; x++) set(x0 + x, s.y + y, 'U');
      for (let k = 0; k < STUMP.slope; k++) for (let y = 1; y < s.h; y++) set(s.side < 0 ? s.x - 1 - k : s.x + s.w + k, s.y + y, s.side < 0 ? '5421'[k] : 'edba'[k]);
      if (half) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (at(s.x + x, s.y + y) !== 'U' && (x * 5 + y * 3) % 4) set(s.x + x, s.y + y, 'g');
    });
    for (const [hx, hy] of st.heaps || []) { for (let y = 0; y < HEAP.h; y++) for (let x = 0; x < HEAP.w; x++) { const X = hx - 6 + x, Y = hy - 2 + y; if (inHall(X, Y) && !'UN'.includes(at(X, Y)) && !cut.has(Y * HW + X)) set(X, Y, 'N'); } for (let k = 0; k < 4; k++) for (let y = 0; y < HEAP.h; y++) for (const [X, c] of [[hx - 7 - k, '5421'[k]], [hx + 7 + k, 'edba'[k]]]) if (inHall(X, hy - 2 + y) && !up(X, hy - 2 + y)) set(X, hy - 2 + y, c); }
    if (st.ramp) for (let y = -8; y <= 5; y++) for (let x = -19; x <= 19; x++) {   // a cone of it, lit from the left, its tip up and to the left of its middle
      const X = st.ramp[0] + x, Y = st.ramp[1] + y, rim = 1 + 0.05 * Math.sin(Math.atan2(y * AS, x) * 5 + 1) + 0.05 * Math.sin(Math.atan2(y * AS, x) * 13), out = Math.hypot(x / 18, y / (y < 0 ? 7 : 5)) / rim, tip = Math.hypot((x + 1) / 5, (y + 3) / 2); if (!inHall(X, Y) || out > 1) continue;
      const n = Math.max(0, Math.min(3, Math.floor((1 - out) * 4.6))); g[Y * HW + X] = tip < 1 ? '*' : x > 1 - (y + 3) * 0.8 ? 'PQRS'[n] : '-=+~'[n];
    }
    // one mark for every way up, wherever it is: a small arrow. A trench's side is one, so it has them too
    for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) if (at(x, y) === 'W' && (x + y * 2) % 4 === 0 && (up(x - 1, y) || up(x + 1, y) || up(x, y - 1) || up(x, y + 1) || up(x - 2, y) || up(x + 2, y))) g[y * HW + x] = up(x + 1, y) || up(x + 2, y) ? ')' : up(x - 1, y) || up(x - 2, y) ? '(' : '^';
    // the light comes from the upper left, so whatever is high throws a shadow three columns wide to its right
    for (let y = 0; y < HH; y++) for (let x = HW - 1; x > 2; x--) if ('floguvwxyL'.includes(at(x, y)) && (up(x - 1, y) || up(x - 2, y) || up(x - 3, y))) g[y * HW + x] = 't';
    return g;
  }
  const rows = (g) => { const o = []; for (let y = 0; y < HH; y++) o.push(g.slice(y * HW, y * HW + HW).join('')); return o; };

  const REPAINT = (z, st) => { const g = paint(st); for (let i = 0; i < g.length; i++) z.cells[i] = z.resolveTile(g[i]); z.invalidate(); };
  S.hall = { HW, HH, MID, PW, PH, PX, PY, STUMPS, plateOf, open, inHall, fresh, paint, repaint: REPAINT };

  // braziers: one each side of every mouth
  const FIRE = ['(*)', '\\_/'];
  G.registerEntityKind('snowbrazier', { layer: 2, remember: true, verb: () => null, defaults: { solid: true, glyph: 'Y', color: '#ffb050', name: 'a brazier', desc: 'A brazier full of hot coals. The alpha yeti likes to keep warm.', light: { radius: 4, color: '#ffb066', intensity: 0.8, flicker: 0.2 } },
    init(e) { e.sprite = FIRE; e.spriteAnchor = { x: 1, y: 1 }; e.footprint = true; e.spriteBg = '#20222e'; e.spriteColor = (c, i, j) => (j ? '#8a8498' : c === '*' ? '#ffe08a' : '#ff8a3a'); } });
  const FIRES = [[-17, 41], [17, 41], [-17, -41], [17, -41], [-97, -9], [-97, 9], [97, -9], [97, 9]].map(([x, y], n) => ({ kind: 'snowbrazier', id: 'snow_fire' + n, x: MID.x + x, y: MID.y + y }));
  const exits = [];
  G.registerZone(Object.assign({}, S.LIGHT, {
    id: 'tw_snowcave', name: 'the hall under the mound', scale: 3, realm: 'snow', wakes: true, reachUp: true, ambient: 0.84, ambientColor: '#d4defa', map: rows(paint(fresh())), legend: T, spawn: { x: MID.x, y: HH - 6 }, entries: { s: { x: MID.x, y: HH - 6 }, n: { x: MID.x, y: 5 }, w: { x: 6, y: MID.y }, e: { x: HW - 7, y: MID.y } },
    entities: FIRES.concat(exits),
    onEnter(z) { if (S.hallEnter) S.hallEnter(z); },
    onFrame(z, dt) { if (S.hallFrame) S.hallFrame(z, dt); if (W.zone !== z || z.rlCarry) return; const p = z.player, side = p.y > HH - 2 ? 's' : p.y < 1 ? 'n' : p.x < 2 ? 'w' : p.x > HW - 3 ? 'e' : null; if (side && S.held && S.held(z, side)) return; if (side) W.goto('tw_snow', G.data.zones.tw_snow.entries[side].x, G.data.zones.tw_snow.entries[side].y); },
  }));

  // ---------------------------------------------------------------- the top of the mound
  // The same size as the hall and straight above it, so where you step off is where you come down.
  const TT = {
    s: S.TILES.s, S: Object.assign({}, S.TILES.S, { bg: S.TILES.s.bg, glyphs: NB + NB + '·' + NB + '∙' + NB }), G: S.TILES.G, H: S.TILES.H, m: S.TILES.m, n: S.TILES.n, c: S.TILES.c,
    v: soft({ glyphs: '╵' + NB, color: ['#ffffff'], bg: ['#dfe8f6'], name: 'the edge of the hole', desc: 'The edge of the hole. Snow is still falling in over it.' }),
    x: soft({ glyphs: NB + NB + '╵', color: ['#33415f'], bg: ['#0c111d'], hole: true, name: 'the broken edge of the roof', desc: 'The broken edge of the roof, with a layer of snow in it from every winter.' }),
    h: soft({ glyphs: NB, color: ['#000000'], bg: ['#151b2a'], seeBelow: true, hole: true, name: 'the hole', desc: 'The alpha yeti is down in this hole.' }),
    d: hard({ glyphs: '·' + NB + NB, color: ['#5c6a86'], bg: ['#2a3246'], name: 'the drop', desc: 'It\'s such a long drop on this side that the tops of the firs are below your boots.' }),
  };
  const onTop = (x, y) => (Math.abs(x - MID.x) / 107) ** 9 + (Math.abs(y - (MID.y - 1)) / 43.5) ** 9 <= 0.985;
  function paintTop(st) {
    const g = new Array(HW * HH).fill('d'), bit = new Uint8Array(HW * HH); for (const [a, b, q] of st.bites || []) for (let y = Math.max(0, Math.floor(b - q / AS)); y <= Math.min(HH - 1, b + q / AS); y++) for (let x = Math.max(0, Math.floor(a - q)); x <= Math.min(HW - 1, a + q); x++) if (Math.hypot(x - a, (y - b) * AS) < q) bit[y * HW + x] = 1;
    const hole = (x, y) => { const k = plateOf(x, y); if (bit[y * HW + x]) return true; if (k < 0 || !st.down.includes(k)) return false; const edge = (a, b) => { const q = plateOf(a, b); return q < 0 || !st.down.includes(q); }; const n = Math.round(Math.sin(x / 4 + y) * 0.7 + Math.sin(x / 9 + 2) * 0.7), m = Math.round(Math.sin(y / 2 + x / 40) * 1.4); return !(edge(x, y - 1 - Math.max(0, n)) || edge(x, y + 1 + Math.max(0, -n)) || edge(x - 1 - Math.max(0, m), y) || edge(x + 1 + Math.max(0, -m), y)); };
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) { if (onTop(x, y)) g[y * HW + x] = Math.sin(x / 13 + y * 1.7) + Math.sin(x / 29 + y) > 1.25 && y % 4 === 1 ? 'S' : 's'; else if (y < 6) g[y * HW + x] = y < 2 ? 'H' : 'G'; }
    for (let x = 0; x < HW; x++) for (let y = HH - 1; y > 0; y--) if (g[y * HW + x] === 's' || g[y * HW + x] === 'S') { for (let j = 1; j <= 4 && y + j < HH; j++) g[(y + j) * HW + x] = j < 3 ? 'm' : 'n'; g[y * HW + x] = 'c'; break; }
    for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) if (hole(x, y)) g[y * HW + x] = !hole(x, y - 1) || !hole(x, y - 2) ? 'x' : 'h';
    for (let y = 1; y < HH - 1; y++) for (let x = 2; x < HW - 2; x++) if (g[y * HW + x] === 's' || g[y * HW + x] === 'S') { let near = false; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if ('hx'.includes(g[(y + j) * HW + x + i])) near = true; if (near) g[y * HW + x] = 'v'; }
    return g;
  }
  S.top = { paint: paintTop, repaint: (z, st) => { const g = paintTop(st); for (let i = 0; i < g.length; i++) z.cells[i] = z.resolveTile(g[i]); z.invalidate(); } };
  G.registerZone(Object.assign({}, S.LIGHT, {
    id: 'tw_snowtop', name: 'the top of the mound', scale: 3, realm: 'snow', wakes: true, reachUp: true, map: rows(paintTop({ down: [4] })), legend: TT, below: { zone: 'tw_snowcave', dx: 0, dy: 0, dim: 0.3 }, spawn: { x: MID.x, y: 80 }, entries: { up: { x: MID.x, y: 80 } },
    onEnter(z) { S.snowfall(z, 110); if (S.topEnter) S.topEnter(z); },
    onFrame(z, dt) { if (S.topFrame) S.topFrame(z, dt); },
  }));

  // ---------------------------------------------------------------- him
  // Built from parts, because the parts come and go: six horns, one fewer each sixth of his health; arms by pose; the beetle.
  // 25 columns of chest, 41 with his arms, 16 rows with his horns. He is shaded and shaggy all over, never light and flat:
  // only high ground is light and flat. `wade`: he is in a field of snow up to the chest, so nothing below it is drawn.
  const AW = 47, AH = 17, CX = 23, hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const HORN = ['#2f74cc', '#3f8fe6', '#6cb4f8', '#a8d6ff', '#e0f2ff'];
  // one horn: [x, y, glyph] from the root to the tip, on his left (our right); the other side is the mirror
  const HORNS = [
    [[9, 2, '▟'], [10, 2, '█'], [10, 1, '▟'], [11, 1, '▛'], [11, 0, '▟'], [12, 0, '▘']],
    [[13, 3, '▟'], [14, 3, '█'], [15, 3, '▛'], [15, 2, '▟'], [16, 2, '▛'], [17, 1, '▟'], [18, 1, '▘'], [18, 0, '▞']],
    [[16, 4, '█'], [17, 4, '█'], [18, 4, '▛'], [18, 3, '▟'], [19, 3, '█'], [20, 3, '▘'], [20, 2, '▟'], [21, 2, '▛'], [21, 1, '▗'], [22, 1, '▘']],
  ];
  const MIRROR = { '▟': '▙', '▛': '▜', '▘': '▝', '▝': '▘', '▙': '▟', '▜': '▛', '▗': '▖', '▖': '▗', '▞': '▚', '▌': '▐', '▐': '▌', '(': ')', ')': '(', '/': '\\', '\\': '/' };
  // which horn goes when: from the outside in, his right before his left
  const ORDER = [[2, 1], [2, -1], [1, 1], [1, -1], [0, 1], [0, -1]];
  // beaten: down on the ice with his legs out in front of him, the soles of his feet to you, his mitts off and his bare
  // hands in his lap, and all six horns gone. `look`: he has an eye open, because you're near
  const asArt = (ch, col, bg) => ({ sprite: ch.map((r) => r.join('').replace(/\u00a0/g, '\u2002')), col, bg, spriteAnchor: { x: CX, y: 13 } });   // an en space: a hard one would let the floor show through him
  function satDown(q, ch, col, bg, put, fur, lit) {
    const wide = { 4: 7, 5: 11, 6: 15, 7: 17, 8: 18, 9: 18, 10: 18, 11: 18, 12: 17, 13: 16, 14: 14, 15: 12 };
    for (let y = 4; y <= 15; y++) for (let x = -wide[y]; x <= wide[y]; x++) fur(CX + x, y, lit(CX + x, y - 1));
    for (const s of [-1, 1]) { for (let x = 3; x <= 7; x++) { put(CX + s * x, 7, x === 3 || x === 7 ? '▁' : '▂', '#5a6884'); put(CX + s * x, 8, q.look ? (x === 5 ? '●' : NB) : x === 3 || x === 7 ? NB : '─', q.look ? '#ffd070' : '#1c2438', q.look && x > 3 && x < 7 ? '#1c2438' : undefined); } }
    for (let x = -7; x <= 7; x++) put(CX + x, 10, Math.abs(x) === 7 ? NB : '▾', '#f4f0dc', '#0a1238'); for (const s of [-1, 1]) put(CX + s * 8, 9, '▖', '#0a1238');
    HORNS.forEach((h) => { const [x, y] = h[0]; for (const s of [-1, 1]) put(CX + s * x, y + 2, '▪', '#7cc0ff'); });
    // arms come round to the front, darker underneath, and end in his lap
    for (const s of [-1, 1]) { for (let y = 8; y <= 12; y++) put(CX + s * (15 - Math.max(0, y - 10) * 3), y, s < 0 ? '╲' : '╱', '#46536e'); for (let x = 1; x <= 7; x++) for (let y = 12; y <= 13; y++) put(CX + s * x, y, y === 13 && x % 2 ? '│' : NB, '#7f9fc0', s < 0 ? '#c4def2' : '#aecbe4'); }
    // the soles of his feet, with five toes each
    const foot = { 13: 4, 14: 6, 15: 6, 16: 4 }; for (const s of [-1, 1]) for (let y = 13; y <= 16; y++) for (let x = -foot[y]; x <= foot[y]; x++) put(CX + s * 15 + x, y, y === 13 && x % 2 === 0 ? '•' : NB, '#c4def2', y === 13 ? '#6f86ac' : s < 0 ? '#5a719a' : '#4f658c');
    return asArt(ch, col, bg);
  }
  // o: { horns: 6..0, pose: 'stand' | 'wide' | 'roar' | 'sit' | 'done', look, beetle, wade }
  S.alpha = (o) => {
    const q = Object.assign({ horns: 6, pose: 'stand', beetle: true, wade: false, daze: false }, o), ch = [], col = [], bg = [], sit = q.pose === 'sit' || q.pose === 'done', done = q.pose === 'done';
    for (let y = 0; y < AH; y++) { ch.push(new Array(AW).fill(' ')); col.push(new Array(AW).fill('#ffffff')); bg.push(new Array(AW).fill(null)); }
    const put = (x, y, c, k, b) => { if (x >= 0 && y >= 0 && x < AW && y < AH) { ch[y][x] = c; if (k) col[y][x] = k; if (b !== undefined) bg[y][x] = b; } };
    // fur: lit from the upper left, so he is round; short strokes that hang, thicker where the light is
    const fur = (x, y, l) => { const k = Math.max(0, Math.min(1, l)), n = hash(x, y, 3), side = x < CX ? '╱' : '╲'; put(x, y, n < 0.2 ? side : n < 0.42 ? '│' : n < 0.52 ? '╷' : n < 0.62 ? '╵' : NB, mix('#7d8fb0', '#ffffff', 0.35 + k * 0.65), mix('#36425c', '#96a5c0', k)); };
    const lit = (x, y) => 0.95 - (x - CX + 14) / 48 - (y - 2) / 22 + (hash(x >> 1, y, 8) - 0.5) * 0.12;
    if (done) return satDown(q, ch, col, bg, put, fur, lit);
    // his outline: a hump, shoulders as wide as his arms, and a chest that goes straight down
    const wide = [0, 0, 8, 12, 18, 19, 13, 13, 13, 13, 13, 13, 13, 12, 11]; for (let y = 2; y <= 14; y++) { const w = wide[y] + (y > 5 ? Math.round((hash(y, 1, 5) - 0.5) * 1.6) : 0); for (let x = -w; x <= w; x++) if (y > 5 || q.pose !== 'wide' || Math.abs(x) < 14) fur(CX + x, y, lit(CX + x, y)); }
    // small red eyes under one long brow
    for (let x = -8; x <= 8; x++) put(CX + x, 5, '▀', '#1c2438', '#1c2438'); for (const s of [-1, 1]) for (let x = 3; x <= 7; x++) { const eye = x > 3 && x < 7; put(CX + s * x, 6, (done || q.daze) && eye ? (q.daze ? '×' : '─') : eye && x === 5 ? '●' : NB, '#fff0d8', eye && !done ? '#e0281e' : '#1c2438'); }
    // the mouth goes right across him, full of small teeth
    const m0 = 8, m1 = q.pose === 'roar' ? 13 : 11, mw = 10; for (let y = m0; y <= m1; y++) for (let x = -mw + (y === m0 || y === m1 ? 1 : 0); x <= mw - (y === m0 || y === m1 ? 1 : 0); x++) put(CX + x, y, y === m0 ? '▼' : y === m1 ? '▲' : NB, '#f4f0dc', '#0a1238');
    if (!q.wade) { for (const s of [-1, 1]) for (let x = 2; x <= 10; x++) { const off = q.pose === 'foot' && s > 0 ? 1 : 0; if (off) put(CX + s * x, 16, ' ', null, null); else fur(CX + s * x, 15, 0.25); put(CX + s * x, sit || off ? 15 : 16, x % 3 === 1 ? '╷' : NB, '#1c2438', '#8294b4'); } } for (let x = -1; x <= 1; x++) { put(CX + x, 15, ' ', null, null); put(CX + x, 16, ' ', null, null); }
    // arms like gateposts, joined on at the shoulder, with blue hands
    const arm = (y0, y1, up, sides = [-1, 1]) => { for (const s of sides) for (let y = y0; y <= y1; y++) for (let x = 15; x <= 21; x++) { const X = CX + s * x, hand = up ? y <= y0 + 1 : y >= y1 - 1; if (hand && (x === 15 || x === 21) && y === (up ? y0 : y1)) continue; if (hand) put(X, y, y === (up ? y0 : y1) && x % 2 ? '│' : NB, '#1c5a98', s < 0 ? '#4aa8ec' : '#2f86cc'); else fur(X, y, lit(X, y) - (s > 0 ? 0.05 : -0.1)); } };
    if (q.pose === 'wide') { for (const s of [-1, 1]) for (let x = 13; x <= 23; x++) for (let y = 5; y <= 8; y++) { const X = CX + s * x; if (x >= 20) put(X, y, x === 23 && y % 2 ? '─' : NB, '#1c5a98', s < 0 ? '#4aa8ec' : '#2f86cc'); else fur(X, y, lit(X, y)); } } else if (q.pose === 'hold') { for (const s of [-1, 1]) for (let x = 13; x <= 23; x++) for (let y = 10; y <= 13; y++) { const X = CX + s * x; if (x >= 19) put(X, y, y === 13 && x % 2 ? '│' : NB, '#1c5a98', s < 0 ? '#4aa8ec' : '#2f86cc'); else fur(X, y, lit(X, y)); } } else if (q.pose === 'roar' || q.pose === 'foot') arm(0, 6, true); else if (q.pose === 'backL' || q.pose === 'backR') { const s = q.pose === 'backL' ? -1 : 1; arm(0, 6, true, [s]); arm(6, 15, false, [-s]); } else if (q.pose === 'goneL' || q.pose === 'goneR') arm(6, 15, false, [q.pose === 'goneL' ? 1 : -1]); else if (q.pose === 'swipeL' || q.pose === 'swipeR') { const s = q.pose === 'swipeL' ? -1 : 1; for (let x = 13; x <= 23; x++) for (let y = 9; y <= 12; y++) { const X = CX + s * x; if (x >= 19) put(X, y, x === 23 && y % 2 ? '─' : NB, '#1c5a98', '#3f9ce4'); else fur(X, y, lit(X, y)); } arm(6, 15, false, [-s]); } else arm(6, sit ? 16 : 15, false);
    ORDER.forEach(([h, s], n) => { if (n < 6 - q.horns) { const [x, y] = HORNS[h][0]; put(CX + s * x, y, '▪', '#7cc0ff'); return; } if ((q.pose === 'roar' || q.pose === 'foot') && h === 2) { const [x, y] = HORNS[h][0]; put(CX + s * x, y, '█', HORN[1]); return; } HORNS[h].forEach(([x, y, c], i, a) => put(CX + s * x, y, s < 0 ? MIRROR[c] || c : c, HORN[Math.min(4, Math.floor(i / a.length * 5))], null)); });
    if (q.beetle) put(CX + 1, 7, '*', '#ffe090', '#7a6a4a');
    // a piece of roof on his head: a cap of snow over the brow and both shoulders, hanging in lumps
    if (q.daze) for (let x = -21; x <= 21; x++) { const top = Math.abs(x) < 9 ? 1 : Math.abs(x) < 13 ? 2 : Math.abs(x) < 18 ? 4 : 6, deep = 2 + (hash(x >> 1, 4, 6) < 0.45 ? 1 : 0); for (let j = 0; j < deep; j++) { const y = top + j; if (y < 6 || Math.abs(x) > 12) put(CX + x, y, NB, '#ffffff', mix('#aebbd6', '#ffffff', Math.max(0, Math.min(1, 0.75 - x / 50 - j * 0.2)))); } }
    // up to the chest in snow: lumps of it against him, never a flat light shelf (that would read as high ground)
    if (q.wade) for (let x = 0; x < AW; x++) { const on = ch[13][x] !== ' ' && Math.abs(x - CX) < 22; for (let y = 14; y < AH; y++) put(x, y, ' ', null, null); if (on && hash(x >> 1, 2, 9) < 0.7) put(x, 13, hash(x >> 1, 5, 9) < 0.5 ? '▄' : '▃', TOP); else if (on && hash(x >> 1, 4, 9) < 0.5) put(x, 13, ' ', null, null); }
    return { sprite: ch.map((r) => r.join('').replace(/\u00a0/g, '\u2002')), col, bg,   // an en space: a hard one would let the floor show through him
      spriteAnchor: { x: CX, y: 13 } };
  };
  G.on('enemyHurt', (e, n, o, z) => { if (e.enemy === 'yeti' && F && z === W.zone && ((o && o.src === 'wall') || (o && o.src === 'ball') || F.up || high(z))) { const c = '#ffe680', y = e.y - (e.top ? 15 : 12); z.float(e.x - 1, y, '-' + n, c, 0.9); } });
  S.alphaSpec = (x, y, o) => { const a = S.alpha(o); return { kind: 'thing', x, y, glyph: 'Y', color: '#ffffff', name: 'the alpha yeti', verb: null, spriteOnly: true, footprint: true, sprite: a.sprite, spriteAnchor: a.spriteAnchor, spriteBg: (c, i, j) => a.bg[j][i], spriteColor: (c, i, j) => a.col[j][i], light: { radius: 1.2, color: '#ffd070', intensity: 0.4, flicker: 0.1 } }; };

  // ================================================================ the fight
  // From low ground you reach his legs (LOW of a blow), from high ground his face (all of it). Everything he does is a move out
  // of MOVES, picked by where you are and never the same twice running. Each sixth of his health is a rampage: a horn goes, four
  // bounds after you, and the piece of roof over the fourth comes down and is high ground from then on.
  // Lengths are columns as you see them (a row counts 1.86). Seconds and sizes: AT.
  const RL = G.realm, fx = W.fx, raw = (how) => Math.round(RL.T.raw('snow', how) * (F ? F.atk : 1));
  const AT = S.ALPHA = { LOW: 0.2, SPARK: 0.15, walk: 17, run: 34, box: { w: 20, up: 8, dn: 1 }, near: 14, rest: [0.55, 0.95], grab: { tell: 0.95, reach: 15, hold: 0.8, far: 45 }, swipe: { tell: 1.0, reach: 40, arc: 0.75 }, bomb: { tell: 1.15, r: 13, cloud: 5 }, stamp: { tell: 1.1, speed: 40, r: 74, thick: 2.6 }, heave: { tell: 0.95, w: 44, reach: 42 }, bound: { air: 1.0, gap: 0.3, first: 1.15 }, plate: { tell: 1.95 }, melt: 4.4, ride: 2.3, wait: 5 };
  let F = null;   // the fight now: { st (the hall), horns, hp, hpMax, x, y (him), atk, out: thrown out and not yet back, been: thrown out once }
  S.fightNow = () => F;
  const high = (z) => S.isUp(z, z.player.x, z.player.y) || z.t < (z.hiT || 0);
  const gapTo = (e, p) => { const ox = Math.max(0, Math.abs(p.x - e.x) - AT.box.w), dy = p.y - e.y, oy = Math.max(0, dy > 0 ? dy - AT.box.dn : -dy - AT.box.up); return { ox, oy: oy * AS, d: Math.hypot(ox, oy * AS) }; };
  const boxCells = (x, y) => RL.rect(Math.round(x) - AT.box.w, Math.round(y) - AT.box.up, AT.box.w * 2 + 1, AT.box.up + AT.box.dn + 1).filter((c) => inHall(c.x, c.y));
  const setSt = (z, f) => { f(F.st); REPAINT(z, F.st); };
  const clampAt = (x, y) => ({ x: Math.max(MID.x - 78, Math.min(MID.x + 78, x)), y: Math.max(MID.y - 31, Math.min(MID.y + 37, y)) });
  const isSnow = (z, x, y) => z.inside(x, y) && z.tileAt(x, y).name === T.N.name;

  // his drawing is a thing of its own, laid over the plain box you hit: it can leave the ground while the box stays
  const DRAWN = {};
  const drawn = (o) => { const k = JSON.stringify(o); return DRAWN[k] || (DRAWN[k] = S.alpha(o)); };
  G.registerEntityKind('snowalpha', { layer: 5, verb: () => null, defaults: { solid: false, glyph: ' ', color: '#ffffff', name: 'the alpha yeti', desc: 'The alpha yeti is mostly chest, and his chest is mostly mouth.' } });
  function dress(e, z) {
    const D = e.look, x = Math.round(e.fx), y = Math.round(e.fy), n = (i) => S.isUp(z, x + i, y + 2);
    const a = drawn({ horns: Math.max(0, F.horns), pose: e.swung > z.t && /^swipe/.test(e.pose) ? e.pose.replace('swipe', 'gone') : e.headT > z.t && (e.pose || 'stand') === 'stand' ? 'roar' : e.pose || 'stand', beetle: !e.freed, daze: e.daze > z.t, wade: e.top || (!e.lift && (n(-14) || n(14)) && n(0)) });
    if (D.art !== a) { D.art = a; D.sprite = a.sprite; D.spriteAnchor = a.spriteAnchor; D.spriteBg = (c, i, j) => (D.hot && a.bg[j][i] ? '#e8eefc' : a.bg[j][i]); D.spriteColor = (c, i, j) => a.col[j][i]; }
    D.x = x; D.y = y - Math.round(e.lift || 0); D.hot = e.hitT > 0.07;
  }
  // is this cell behind his drawing? Marks and rings go round behind him, never over his face
  const youLook = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) { const p = z.player; if (!z.rlCarry && !z.dying && behind(z, p.x, p.y)) { pen.put(p.x, p.y, '@', [255, 255, 255], [214, 104, 24]); } } });   // you, when you're up against him: never lost in his fur
  const behind = (z, x, y) => { const D = z.alphaLook; if (!D || !D.art) return false; const i = x - D.x + D.spriteAnchor.x, j = y - D.y + D.spriteAnchor.y; return i >= 0 && j >= 0 && j < AH && i < AW && D.art.sprite[j][i] !== ' '; };
  function marksBehind(z) { for (const b of z.rlBlows || []) if (!b.done && b.tg) b.tg.cells = b.cells.filter((c) => !behind(z, c.x, c.y)); }
  const BOX = Array.from({ length: AT.box.up + AT.box.dn + 1 }, () => NB.repeat(AT.box.w * 2 + 1));   // hard spaces: a body with nothing drawn
  function go(e, st) { e.st = st; e.sT = 0; e.fired = {}; }
  const once = (e, k, at, f) => { if (!e.fired[k] && e.sT >= at) { e.fired[k] = true; f(); } };
  // out of his way: he never stands on you, and being brushed costs nothing
  function shove(e, z) {
    const p = z.player; if (z.rlCarry || z.dying || Math.abs(p.x - e.x) > AT.box.w || p.y < e.y - AT.box.up || p.y > e.y + AT.box.dn) return;
    const side = p.x < e.x ? -1 : 1, ox = AT.box.w + 1 - Math.abs(p.x - e.x), dn = e.y + AT.box.dn + 1 - p.y, up = p.y - (e.y - AT.box.up - 1), c = ox < Math.min(dn, up) * AS ? { x: e.x + side * (AT.box.w + 1), y: p.y } : dn < up ? { x: p.x, y: e.y + AT.box.dn + 1 } : { x: p.x, y: e.y - AT.box.up - 1 };
    const to = RL.freeNear(z, c.x, c.y); if (!to) return; W.glideTo(z, to.x, to.y, 0.12); p.x = to.x; p.y = to.y; G.state.pos = { x: to.x, y: to.y }; z.losKey = '';
  }
  // where he walks through high snow he leaves a trench down to the floor
  function plough(e, z) {
    if (!F.st.down.length || e.lift) return; const x = Math.round(e.fx), y = Math.round(e.fy);
    if (![-15, 0, 15].some((i) => isSnow(z, x + i, y - 1)) || (e.cut && Math.hypot(e.cut.x - x, (e.cut.y - y) * AS) < 5)) return; e.cut = { x, y };
    setSt(z, (st) => { st.trench.push([x, y - 1, 16]); if (st.trench.length > 60) st.trench.shift(); });
    fx.bits(z, x, y - 2, { n: 26, glyphs: '•·°*', colors: ['#ffffff', '#dfe8f6', '#b4c2da'], speed: 34, life: 0.7, up: 8, w: 36, h: 2 });
  }

  // ---------------------------------------------------------------- rings along the floor: they pass under anybody who is up
  function ring(z, x, y, name, big) { (z.snowRings = z.snowRings || []).push({ x, y, r: 12, max: big ? AT.stamp.r : 50, name }); }
  function rings(z, dt) {
    if (!z.snowRings) return; const p = z.player;
    for (const R of z.snowRings) {
      const was = R.r; R.r += AT.stamp.speed * dt; const d = W.screenDist(p.x - R.x, p.y - R.y); if (R.hit || z.rlCarry || d < was - AT.stamp.thick || d > R.r) continue;
      let safe = high(z) || z.tileAt(p.x, p.y).slope; for (let k = 0.15; k < 1 && !safe; k += 0.04) if (S.isUp(z, Math.round(R.x + (p.x - R.x) * k), Math.round(R.y + (p.y - R.y) * k))) safe = true;   // a stump breaks it for whoever is behind
      R.hit = true; if (!safe) RL.hurt(z, { raw: raw('medium'), name: R.name, by: z.find('yeti'), heavy: false, knock: 1, from: { x: R.x, y: R.y } });
    }
    z.snowRings = z.snowRings.filter((R) => R.r < R.max);
  }
  const ringLook = (z) => fx.add(z, { life: 1e9, still: true, draw(pen) { for (const R of z.snowRings || []) { const n = Math.ceil(R.r * 7), k = 1 - R.r / R.max; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; for (let d = 0; d < 3; d++) { const X = Math.round(R.x + Math.cos(a) * (R.r - d * 1.2)), Y = Math.round(R.y + Math.sin(a) * (R.r - d * 1.2) / AS); if (!z.inside(X, Y)) continue; const t = z.tileAt(X, Y); if (t.up || t.solid === true || !t._bg || behind(z, X, Y) || z.dying) continue; pen.put(X, Y, d ? '░' : '▓', fx.mix([90, 110, 150], d ? [170, 190, 226] : [246, 250, 255], 0.35 + 0.65 * k)); } } } } });
  // cracks in the ice, left where something heavy has been
  const cracks = (z, x, y, n = 9, life = 9) => { const L = []; for (let i = 0; i < n; i++) { let a = i / n * 6.28 + Math.random() * 0.5, X = x, Y = y; for (let k = 0; k < 7 + Math.random() * 7; k++) { X += Math.cos(a) * 1.8; Y += Math.sin(a) * 1.8 / AS; a += (Math.random() - 0.5) * 0.9; if (z.inside(Math.round(X), Math.round(Y))) L.push([Math.round(X), Math.round(Y), fx.strokeOf(Math.cos(a), Math.sin(a) / AS)]); } } fx.add(z, { life, still: true, draw(pen, t, k) { for (const [a, b, c] of L) { const q = z.tileAt(a, b); if (q.floor && q._bg) pen.put(a, b, c, fx.mix([10, 14, 24], q._bg[0], k * k)); } } }); };

  // ---------------------------------------------------------------- his moves. Each runs every frame with e.sT, and is over when it goes to 'rest'
  const over = (e, extra = 0) => { e.pose = 'stand'; e.wait = (G.rand(AT.rest[0], AT.rest[1]) + extra) * (F && F.horns < 6 ? [0.45, 0.45, 0.45, 0.55, 0.7, 0.85][Math.max(0, F.horns)] : 1); go(e, 'rest'); };
  const COLD = '#2f55b8';   // marks of snow and of his hands; red is for what really hurts
  const roomFor = (p, d, far) => { const x = Math.round(p.x + d[0] * (far + 6)), y = Math.round(p.y + d[1] * (far + 6) / AS); return x > PX - 4 && x < PX + 3 * PW + 4 && y > PY - 2 && y < PY + 3 * PH + 2; };   // he doesn't throw you out of his own hall
  const HELD = 15;   // rows up, over his hands
  // you come down in his hands again. Hit him while he has you and he drops you there; he does it once a grab
  function caught(e, z) {
    const x = Math.round(e.fx), y = Math.round(e.fy); z.float(e.x, e.y - 12, 'HAH', '#a8d4ff', 0.9); fx.shake(z, 6, 0.3); e.pose = 'roar'; go(e, 'hold'); const back = roomFor({ x, y }, e.dir, AT.grab.far * 0.6) ? 1 : -1;
    RL.carry(z, { path: [[x, y + 2]], secs: AT.grab.hold, height: HELD, by: e, thud: false, view: (pen, X, Y, k) => S.tumble(pen, X, Y, Math.floor(k * 8) % 2 ? 0 : 2), onBlow: (zz) => RL.endCarry(zz), onEnd: (zz, short) => { if (short) { S.fx.powder(zz, zz.player.x, zz.player.y); if (F && e.st === 'hold') over(e, 0.5); return; } go(e, 'threw'); e.pose = 'wide'; e.twice = false; S.throwYou(zz, e.dir[0] * back, e.dir[1] * back, AT.grab.far * 0.6, e, { from: HELD }); } });
  }
  const MOVES = {
    // both arms go out wide; whoever is between them goes up over his head, and on, the way he was facing
    grab(e, z) {
      const p = z.player, g = AT.grab;
      once(e, 'a', 0, () => {
        const q = gapTo(e, p), hor = q.ox > q.oy, x = Math.round(e.fx), y = Math.round(e.fy), b = AT.box; e.pose = 'wide'; e.dir = hor ? [Math.sign(p.x - e.x) || 1, 0] : [0, Math.sign(p.y - e.y + 3) || 1];
        const area = (hor ? RL.rect(e.dir[0] > 0 ? x + b.w + 1 : x - b.w - g.reach, y - b.up - 1, g.reach, b.up + b.dn + 3) : RL.rect(x - b.w - 2, e.dir[1] > 0 ? y + b.dn + 1 : y - b.up - 8, b.w * 2 + 5, 8)).filter((c) => inHall(c.x, c.y));
        z.telegraph(area, g.tell, () => {
          if (z.rlCarry || z.dying || e.st !== 'grab') return;
          if (!area.some((c) => c.x === p.x && c.y === p.y)) { fx.bits(z, x + e.dir[0] * 26, y - 3 + e.dir[1] * 6, { n: 16, glyphs: '·•°', colors: ['#c4d1e6', '#8b9cba'], speed: 24, life: 0.5, w: e.dir[1] ? 36 : 4, h: 4 }); z.float(e.x, e.y - 10, 'whuff', '#9ab0d8', 0.7); over(e, 0.35); return; }
          e.pose = 'roar'; go(e, 'hold');
          RL.carry(z, { path: [[x, y + 2]], secs: g.hold, height: (k) => HELD * Math.min(1, k * 4), by: e, thud: false, view: (pen, X, Y, k) => S.tumble(pen, X, Y, Math.floor(k * 8) % 2 ? 0 : 2), onBlow: (zz) => RL.endCarry(zz),
            onEnd: (zz, short) => { if (short) { S.fx.powder(zz, zz.player.x, zz.player.y); if (F && e.st === 'hold') over(e, 0.5); return; } go(e, 'threw'); e.pose = 'wide'; if (F.horns <= (F.pairs ? 4 : 3) && openAt(x, y)) throwOut(e, zz); else { let far = g.far; while (far > 12 && !roomFor(zz.player, e.dir, far)) far -= 3; const again = F.step >= 2 && !e.twice && far > 24, p0 = zz.player; e.twice = again; if (again) { const c = clampAt(p0.x + e.dir[0] * far, p0.y + e.dir[1] * far / AS); go(e, 'chase'); e.goal = c; } S.throwYou(zz, e.dir[0], e.dir[1], far, e, { from: HELD, onEnd: again ? (z3, how, q) => { if (!F || e.st !== 'chase' || gapTo(e, q).d > 16) return false; caught(e, z3); return true; } : null }); } } });
        }, COLD, { style: 'shadow', full: true });
      });
      if (e.st === 'grab' && e.sT > g.tell + 0.6) over(e);
    },
    hold(e, z) { if (!RL.carried(z) && e.sT > 0.2) over(e); },
    // from the second step on he runs after his own throw, and is under you when you come down
    chase(e, z, dt) { const dx = e.goal.x - e.fx, dy = (e.goal.y - e.fy) * AS, L = Math.hypot(dx, dy), n = Math.min(L, 70 * dt); if (L > 0.5) { e.fx += dx / L * n; e.fy += dy / L * n / AS; } e.pose = 'wide'; if (e.sT > 1.6) over(e, 0.4); },
    threw(e) { if (e.sT > 0.45) over(e, 0.2); },
    // one arm drawn right back, then the top of whatever you are standing on goes, and blocks of it fly on in a fan
    swipe(e, z) {
      const p = z.player, w = AT.swipe;
      once(e, 'a', 0, () => {
        const a = Math.atan2((p.y - e.y + 3) * AS, p.x - e.x), x = Math.round(e.fx), y = Math.round(e.fy) - 3, c = [], side = p.x < e.x ? 'L' : 'R'; e.pose = 'back' + side;
        for (let Y = y - 26; Y <= y + 26; Y++) for (let X = x - 50; X <= x + 50; X++) { const dx = X - x, dy = (Y - y) * AS, d = Math.hypot(dx, dy), q = Math.atan2(dy, dx) - a; if (d < w.reach && d > 6 && Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < w.arc && inHall(X, Y) && !W.occupies(e, X, Y)) c.push({ x: X, y: Y }); }
        RL.blow(z, { cells: c, tell: w.tell, raw: raw('heavy'), name: 'the alpha\'s arm', by: e, heavy: true, knock: 2, from: { x, y }, onLand: () => { if (!F) return; e.pose = 'swipe' + side; broken(z, c); e.swung = z.t + 0.28; sweep(z, x, y, a, 16, w.reach, w.arc, side === 'L' ? -1 : 1); fx.shake(z, 7, 0.25); for (let n = 0; n < 4; n++) fx.bits(z, x + Math.cos(a) * (20 + n * 6), y + Math.sin(a) * (20 + n * 6) / AS, { n: 14, glyphs: '▪▖▗•·', colors: ['#dff2ff', '#9cc0da', '#ffffff'], speed: 60, dir: a, spread: 0.6, life: 0.55, w: 10, h: 4 }); } });
      });
      if (e.sT > w.tell + 0.4) over(e);
    },
    // he scoops up the floor and lobs it: a cloud that slows you, and a heap of snow you can stand on
    bomb(e, z) {
      const p = z.player, b = AT.bomb, side = p.x < e.x ? 'L' : 'R';
      once(e, 'a', 0, () => {
        e.pose = 'back' + side; const c = { x: p.x, y: p.y }, x0 = e.fx + (side === 'L' ? -18 : 18), y0 = e.fy - 13;
        fx.add(z, { life: b.tell, layer: 'air', draw(pen, t) { const k = Math.max(0, (t / b.tell - 0.25) / 0.75), X = x0 + (c.x - x0) * k, Y = y0 + (c.y - y0) * k - 40 * k * (1 - k); for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j * AS) < 3.2) pen.put(X + i, Y + j, i + j < -1 ? '░' : NB, [255, 255, 255], i < 0 ? [214, 230, 248] : [150, 176, 212]); } });
        RL.blow(z, { cells: RL.disc(c.x, c.y, b.r * 2).filter((q) => inHall(q.x, q.y)), tell: b.tell, raw: raw('light'), name: 'an ice bomb', by: e, color: COLD, onLand: () => { if (!F) return; fx.wave(z, c.x, c.y, { r: 16, t: 0.35, glyphs: '▒░', color: '#dff0ff', thick: 3 }); fx.bits(z, c.x, c.y, { n: 40, glyphs: '*•°·', colors: ['#ffffff', '#bfe0ff'], speed: 46, life: 0.8, up: 8 }); cloud(z, c.x, c.y); if (z.tileAt(c.x, c.y).floor) setSt(z, (st) => { st.heaps.push([c.x, c.y]); if (st.heaps.length > 4) st.heaps.shift(); }); } });
      });
      once(e, 'b', b.tell * 0.3, () => { e.pose = 'swipe' + side; }); if (e.sT > b.tell * 0.7) over(e, 0.2);
    },
    // one foot lifts; the ring it sends out runs along the floor
    stamp(e, z) {
      const w = AT.stamp; once(e, 'a', 0, () => { e.pose = 'foot'; const x = Math.round(e.fx), y = Math.round(e.fy); 
        fx.add(z, { life: w.tell, still: true, draw(pen, t, k) { for (const [R, a0, late] of [[25, 1, 0], [38, 0.55, 0.3], [51, 0.3, 0.55]]) { const n = Math.ceil(R * 7), on = Math.max(0, (k - late) / (1 - late)); for (let i = 0; i < n * on; i++) { const a = -1.571 + (i % 2 ? 1 : -1) * i / n * 3.1416, X = Math.round(x + Math.cos(a) * R), Y = Math.round(y + 1 + Math.sin(a) * R / AS); if (z.inside(X, Y) && z.tileAt(X, Y)._bg && !z.tileAt(X, Y).up && z.tileAt(X, Y).solid !== true && !behind(z, X, Y)) pen.put(X, Y, late ? '·' : '▒', fx.mix([70, 88, 128], [255, 255, 255], a0 * (0.6 + 0.4 * Math.sin(t * 16)))); } } } }); });
      once(e, 'b', w.tell, () => { e.pose = 'stand'; const x = Math.round(e.fx), y = Math.round(e.fy); ring(z, x, y, 'the ring from his foot', true); cracks(z, x + 6, y + 3); fx.shake(z, 8, 0.3); }); if (e.sT > w.tell + 0.25) over(e, 0.25);
    },
    // both arms down behind the snow, and a low wide wave of it that pushes you off an edge
    heave(e, z) {
      const p = z.player, h = AT.heave;
      once(e, 'a', 0, () => {
        F.waved = true; e.pose = 'sit'; const q = gapTo(e, p), hor = q.ox > q.oy, x = Math.round(e.fx), y = Math.round(e.fy) - 3, s = hor ? [Math.sign(p.x - e.x) || 1, 0] : [0, Math.sign(p.y - y) || 1], half = Math.round(h.w / AS / 2), deep = Math.round(h.reach / AS), c = (hor ? RL.rect(s[0] > 0 ? x + 21 : x - 20 - h.reach, y - half, h.reach, half * 2) : RL.rect(x - 22, s[1] > 0 ? y + 5 : y - 5 - deep, h.w, deep)).filter((k) => inHall(k.x, k.y));
        // coming: the snow in front of his hands humps up in ridges, each one a little further out. Landing: one wave, higher than you are,
        // with its middle ahead of its ends. Left behind: the ridges it stopped in
        const off = (X, Y) => (hor ? Math.abs(X - x) - 21 : (Math.abs(Y - y) - 5) * AS), across = (X, Y) => (hor ? Math.abs(Y - y) / half : Math.abs(X - x) / 22), bend = (X, Y) => 9 * across(X, Y) ** 2, cells = c.filter((q) => off(q.x, q.y) < h.reach - bend(q.x, q.y));
        const ridge = hor ? (s[0] > 0 ? ')' : '(') : (s[1] > 0 ? '⌣' : '⌢');
        fx.add(z, { life: h.tell, still: true, draw(pen, t, k) { for (const g of cells) { const d = off(g.x, g.y) + bend(g.x, g.y), n = d - t * 26; if (d < h.reach * Math.min(1, k * 1.6) && ((n % 9) + 9) % 9 < 1.6 && !behind(z, g.x, g.y)) pen.put(g.x, g.y, ridge, [255, 255, 255], [120, 156, 226]); } } });
        RL.blow(z, { cells, tell: h.tell, raw: raw('light'), name: 'a wave of snow', by: e, color: COLD, knock: 5, from: { x, y }, onLand: () => {
          e.pose = 'wide'; fx.shake(z, 6, 0.3); fx.add(z, { life: 0.62, layer: 'air', draw(pen, t, k) { for (const g of c) { const a = off(g.x, g.y) + bend(g.x, g.y) - k * (h.reach + 4); if (a > 3 || a < -15) continue; const up = a > -9 ? Math.round(2.2 * Math.sin(Math.max(0, (a + 9) / 12) * 3.14)) : 0;
            if (a > 0) pen.put(g.x, g.y, NB, [0, 0, 0], [58, 78, 122]); else for (let j = 0; j <= up; j++) pen.put(g.x, g.y - j, a > -2 ? ridge : a > -9 ? NB : '░', [255, 255, 255], a > -2 ? [255, 255, 255] : a > -5 ? [222, 232, 248] : a > -9 ? [168, 186, 216] : undefined); } } });
          fx.add(z, { life: 6, still: true, draw(pen, t, k) { for (const g of cells) { const d = off(g.x, g.y) + bend(g.x, g.y); if (d > h.reach * 0.55 && Math.floor(d) % 5 === 0 && t > 0.4 && !behind(z, g.x, g.y)) { const q = z.tileAt(g.x, g.y); if (q._bg) pen.put(g.x, g.y, ridge, fx.mix(q._bg[0], [120, 144, 190], 0.9 * (1 - k))); } } } }); } });
      });
      if (e.sT > h.tell + 0.45) over(e);
    },
    rest(e, z, dt) { walk(e, z, dt); if (e.sT >= e.wait) next(e, z); },
    // three blows in the face and he backs away with his hands over it: you have to come down and find the next stump
    sore(e, z, dt) {
      const p = z.player; once(e, 'ow', 0, () => { e.face = 0; e.pose = 'grab'; z.float(e.x, e.y - 12, 'ow', '#a8d4ff', 0.9); const dx = e.fx - p.x, dy = (e.fy - p.y) * AS, L = Math.hypot(dx, dy) || 1; let best = null, bd = -1; for (let n = -3; n <= 3; n++) { const a = Math.atan2(dy / L, dx / L) + n * 0.45, q = clampAt(e.fx + Math.cos(a) * 34, e.fy + Math.sin(a) * 34 / AS), d = Math.hypot(q.x - p.x, (q.y - p.y) * AS) - Math.abs(n); if (d > bd) { bd = d; best = q; } } e.goal = best; });
      const dx = e.goal.x - e.fx, dy = (e.goal.y - e.fy) * AS, L = Math.hypot(dx, dy), n = Math.min(L, AT.run * dt); if (L > 0.5) { e.fx += dx / L * n; e.fy += dy / L * n / AS; e.x = Math.round(e.fx); e.y = Math.round(e.fy); }
      if (L <= 0.5 || e.sT > 1.3) { e.pose = 'stand'; e.sT = 0; next(e, z); }
    },
    close(e, z, dt) { walk(e, z, dt, AT.run); if (gapTo(e, z.player).d < AT.near || e.sT > 1.3) next(e, z); },
  };
  // the arm going round: a blue hand on the end of a white arm, from one side of the mark to the other, and four scratches after it
  function sweep(z, x, y, a, r0, r1, arc, turn, floorOnly) {
    fx.add(z, { life: 0.3, layer: 'air', draw(pen, t, k) {
      const u = Math.min(1, k * 1.25), q = a + turn * (-arc + 2 * arc * u), hx = Math.cos(q), hy = Math.sin(q);
      for (let r = r0; r < r1 - 5; r += 0.8) for (let w = -2.6; w <= 2.6; w += 0.7) { const X = Math.round(x + hx * r - hy * w), Y = Math.round(y + (hy * r + hx * w) / AS); pen.put(X, Y, (X + Y) % 3 ? NB : '╲', [255, 255, 255], w * turn < 0 ? [150, 168, 200] : [96, 112, 150]); }
      for (let r = r1 - 6; r <= r1; r += 0.8) for (let w = -4.5; w <= 4.5; w += 0.8) pen.put(Math.round(x + hx * r - hy * w), Math.round(y + (hy * r + hx * w) / AS), NB, [28, 90, 152], r > r1 - 1.5 ? [120, 196, 246] : [64, 150, 220]);
      for (let n = 0; n < 4; n++) for (let v = 0; v < 1.1; v += 0.02) { const b = q - turn * v; if ((b - a) * turn < -arc) break; const r = r1 - 1 - n * 5; pen.put(Math.round(x + Math.cos(b) * r), Math.round(y + Math.sin(b) * r / AS), v < 0.35 ? '█' : v < 0.7 ? '▓' : '▒', fx.mix([255, 255, 255], [120, 160, 210], v)); }
    } });
    fx.add(z, { life: 5, still: true, draw(pen, t, k) { for (let n = 0; n < 4; n++) for (let b = a - arc * 0.8; b < a + arc * 0.8; b += 0.02) { const r = r1 - 1 - n * 5, X = Math.round(x + Math.cos(b) * r), Y = Math.round(y + Math.sin(b) * r / AS); if (!z.inside(X, Y)) continue; const g = z.tileAt(X, Y); if (g._bg && !g.hole && g.solid !== true && !behind(z, X, Y)) pen.put(X, Y, fx.strokeOf(-Math.sin(b), Math.cos(b) / AS), fx.mix(g._bg[0], g.up ? [70, 100, 150] : [170, 196, 226], 0.8 * (1 - k))); } } });   // what it leaves on the floor
  }
  // the stumps and heaps a swipe has reached lose half of themselves, or all of it
  function broken(z, cells) { const has = new Set(cells.map((c) => c.y * HW + c.x)); setSt(z, (st) => { STUMPS.forEach((q, n) => { if (st.stumps[n] && has.has((q.y + 2) * HW + q.x + 7)) { st.stumps[n]--; fx.bits(z, q.x + 7, q.y + 2, { n: 34, glyphs: '▪▗▖▘•', colors: ['#dff2ff', '#b4d2e8', '#7fb4d4'], speed: 40, life: 0.8, up: 7, w: 12, h: 4 }); } }); st.heaps = st.heaps.filter(([x, y]) => !has.has(y * HW + x)); }); }
  function cloud(z, x, y) { const r = AT.bomb.r; (z.snowClouds = z.snowClouds || []).push({ x, y, r, until: z.t + AT.bomb.cloud }); fx.add(z, { life: AT.bomb.cloud, layer: 'air', still: true, draw(pen, t, k) { for (let j = -8; j <= 8; j++) for (let i = -15; i <= 15; i++) { const d = Math.hypot(i, j * AS) / r; if (d < 1 && fx.hash(x + i + Math.floor(t * 2), y + j, 5) > 0.45 + d * 0.3) pen.glow(x + i, y + j, [200, 220, 250], 0.3 * (1 - d * d) * (1 - k * k)); } } }); }
  function walk(e, z, dt, v = AT.walk) {
    const p = z.player, q = gapTo(e, p); if (q.d < 3 || z.rlCarry) return; const n = v * dt, c = clampAt(e.fx + q.ox / q.d * n * Math.sign(p.x - e.fx), e.fy + q.oy / q.d * n / AS * Math.sign(p.y - e.fy + 3)); e.fx = c.x; e.fy = c.y; e.step = (e.step || 0) + n; e.pose = 'stand';
    if (e.step > 13) { e.step = 0; e.foot = -(e.foot || 1); fx.bits(z, e.fx + e.foot * 7, e.fy + 3, { n: 8, glyphs: '·.', colors: ['#8b9cba'], speed: 14, life: 0.35, w: 7 }); }
  }
  const climbable = (z, p) => { for (let j = -14; j <= 14; j += 2) for (let i = -28; i <= 28; i += 3) if (Math.hypot(i, j * AS) < 28 && z.inside(p.x + i, p.y + j) && z.tileAt(p.x + i, p.y + j).slope && !z.tileAt(p.x + i, p.y + j).trench) return true; return false; };
  function next(e, z) {
    if (e.due) { e.due = false; e.face = 0; go(e, 'ramp'); return; }
    if (F.horns <= 2 && F.st.down.length) { go(e, 'climb'); return; }
    if (e.face >= 3) { go(e, 'sore'); return; }
    const p = z.player, q = gapTo(e, p), up = S.isUp(z, p.x, p.y), field = isSnow(z, p.x, p.y); let L;
    if (q.d > 32) L = ['bomb', 'close']; else if (q.d > AT.near + 3) L = ['bomb', 'close', 'close']; else if (field) L = F.waved ? ['grab', 'swipe', 'heave'] : ['heave']; else if (up) L = ['swipe', 'swipe', 'grab']; else L = climbable(z, p) ? ['stamp', 'stamp', 'grab'] : ['bomb', 'bomb', 'grab'];   // no ring where there's nothing to climb: he throws snow, and that makes something
    if (F.step >= 1 && q.d > AT.near && helpers(z).length < 1 && F.st.down.length) L.push('lob', 'lob');
    if (F.horns <= (F.pairs ? 4 : 3) && !F.been && q.d <= AT.near + 3 && openAt(e.x, e.y)) L = ['grab', 'grab', 'heave'];   // out through the roof happens once for certain
    const c = L.filter((m) => m !== e.last), m = G.pick(c.length ? c : L); if (m !== 'close') e.last = m; go(e, m); console.log('[yeti]', m, 'hp', e.hp, 'horns', F.horns, up ? 'you are up' : 'you are low');
  }

  // ---------------------------------------------------------------- the rampage
  const openAt = (x, y) => F.st.down.includes(plateOf(Math.round(x), Math.round(y) - 1));
  const plateRect = (k) => ({ x: PX + (k % 3) * PW, y: PY + Math.floor(k / 3) * PH, w: PW, h: PH });
  const roofedBy = (x, y) => { let best = -1, bd = 1e9; for (let k = 0; k < 9; k++) { if (F.st.down.includes(k)) continue; const q = plateRect(k), d = Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w + 1), Math.max(q.y - y, 0, y - q.y - q.h + 1) * AS); if (d < bd) { bd = d; best = k; } } return best; };
  // the landings that bring a piece of roof with them: the fourth, and at the second step the second as well
  const dropsAt = (n) => n % 4 === 0 || (F.step >= 2 && n % 4 === 2);
  // later rounds: two of the stumps shake themselves, and were yetis
  function standUp(e, z) {
    const p = z.player, L = STUMPS.map((q, n) => ({ q, n })).filter((o) => F.st.stumps[o.n] && !F.st.down.includes(plateOf(o.q.x + 7, o.q.y + 2))).sort((a, b) => W.screenDist(a.q.x + 7 - p.x, a.q.y - p.y) - W.screenDist(b.q.x + 7 - p.x, b.q.y - p.y)).slice(1, 3);
    for (const { q, n } of L) { const x = q.x + 7, y = q.y + 2; fx.add(z, { life: 1, layer: 'air', draw(pen, t) { const s = Math.floor(t * 16) % 2; for (const i of [-3, 3]) pen.put(x + i + s, y - 1, 'o', [12, 18, 32], [240, 246, 255]); for (let i = -2; i <= 2; i++) pen.put(x + i + s, y, '▾', [216, 240, 255], [31, 98, 176]); } }); G.twilight.rfx.later(z, 1, () => { if (!F || W.zone !== z) return; setSt(z, (st) => { st.stumps[n] = 0; }); S.fx.powder(z, x, y); helper(z, x, y + 1); }); }
  }
  // an ordinary yeti in his hall. Never more than two of them at once
  const helpers = (z) => z.entities.filter((q) => q.enemy === 'snowyeti' && !q.dead);
  function helper(z, x, y) { if (helpers(z).length >= 2) return null; const c = RL.freeNear(z, Math.round(x), Math.round(y)); if (!c) return null; const q = z.spawn({ kind: 'enemy', enemy: 'snowyeti', x: c.x, y: c.y }); q.paid = true; q.hired = true; q.stun = 0.5; return q; }
  // From the first step on: one of them comes in by a side tunnel, he picks it up and throws that. It lands, gets up, and comes for you
  MOVES.lob = (e, z) => {
    const p = z.player; once(e, 'a', 0, () => { const s = p.x < e.x ? 1 : -1, x0 = s > 0 ? HW - 6 : 6, y0 = MID.y, x1 = Math.round(e.fx) + s * 16, y1 = Math.round(e.fy); e.pose = 'wide'; e.side = s; fx.add(z, { life: 0.75, layer: 'air', draw(pen, t, k) { S.drawYeti(pen, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, Math.floor(t * 9) % 2 ? 'run1' : 'run2', s > 0); } }); });
    once(e, 'b', 0.75, () => { e.pose = 'hold'; const x = Math.round(p.x), y = Math.round(p.y); e.aim = { x, y }; fx.add(z, { life: 1.2, layer: 'air', draw(pen, t, k) { if (!F || !e.aim) return; const up = Math.min(1, k * 4), fly = Math.max(0, (k - 0.55) / 0.45), X = e.fx + (x - e.fx) * fly, Y = (e.fy - 13 * up) * (1 - fly) + y * fly - 26 * fly * (1 - fly); S.drawYeti(pen, X, Y, 'hold', Math.floor(t * 8) % 2 === 1); } });
      RL.blow(z, { cells: RL.disc(x, y, 9).filter((c) => inHall(c.x, c.y)), tell: 1.2, raw: raw('light'), name: 'a yeti, thrown', by: e, onLand: () => { if (!F) return; S.fx.powder(z, x, y); fx.shake(z, 5, 0.25); const q = helper(z, x, y); if (q) z.float(q.x, q.y - 4, 'hff', '#9ad1ff', 0.8); } }); });
    if (e.sT > 1.2 && e.pose === 'hold') e.pose = 'wide'; if (e.sT > 2.1) { e.aim = null; over(e); }
  };
  MOVES.ramp = (e, z, dt) => {
    const B = AT.bound;
    once(e, 'roar', 0, () => {
      e.pose = 'roar'; e.n = 0; e.jump = null; e.plate = -1; F.horns -= F.pairs ? 2 : 1; e.last4 = F.pairs ? 8 : 4; fx.shake(z, 6, 0.8); W.log(F.pairs ? 'Two of his horns break off, and he roars twice.' : 'One of his horns breaks off, and he roars.', 'c-bad'); if (F.stumps) standUp(e, z);
      const x0 = e.fx, y0 = e.fy - 11, s = F.horns % 2 ? 1 : -1; fx.add(z, { life: 1.1, layer: 'air', draw(pen, t, k) { const x = x0 + s * (14 + 26 * k), y = y0 - 16 * k + 30 * k * k, r = Math.floor(t * 12) % 4; for (let i = -2; i <= 2; i++) pen.put(x + i * [1, 0.7, 0, 0.7][r], y + i * [0, 0.5, 1, -0.5][r], '█', [124, 192, 255]); } });
      for (let n = 0; n < 3; n++) fx.wave(z, e.fx, e.fy - 3, { r: 30 + n * 16, t: 0.5 + n * 0.15, glyphs: '·', color: '#c8d8f8', thick: 1 });
    });
    if (e.sT < B.first) return;
    if (!e.jump) {
      if (e.n >= e.last4) { e.lift = 0; over(e, 0.9); return; } e.n++; const p = z.player, v = z.going || { x: 0, y: 0 }; let to = clampAt(p.x + v.x, p.y + 4 + v.y);   // his box comes down with you in the middle of it, or where you're running to: turn, and it misses
     
      if (dropsAt(e.n) && e.plate >= 0) { const q = plateRect(e.plate); to = { x: Math.max(q.x + 22, Math.min(q.x + q.w - 23, p.x)), y: Math.max(q.y + 9, Math.min(q.y + q.h - 4, p.y + 1)) }; }
      e.jump = { x0: e.fx, y0: e.fy, x1: to.x, y1: to.y, t: 0 }; e.pose = 'wide'; S.fx.powder(z, Math.round(e.fx), Math.round(e.fy) + 1);
      e.jump.blow = RL.blow(z, { cells: boxCells(to.x, to.y), tell: B.air, raw: raw('heavy'), name: 'the alpha coming down', by: e, heavy: true, knock: 2, from: to });
      if (e.n % 4 < 2) fx.add(z, { life: B.air, still: true, draw(pen, t, u) { for (const R of [28, 39, 50]) { const m = Math.ceil(R * 5); for (let i = 0; i < m; i++) { if ((i + Math.floor(t * 12)) % 6 > 2) continue; const a = i / m * 6.2832, X = Math.round(to.x + Math.cos(a) * R), Y = Math.round(to.y + Math.sin(a) * R / AS); if (!z.inside(X, Y)) continue; const g = z.tileAt(X, Y); if (g._bg && !g.up && g.solid !== true && !behind(z, X, Y)) pen.put(X, Y, '▒', fx.mix([70, 88, 128], [255, 255, 255], u * (1 - R / 90))); } } } });   // where the ring will run
    }
    // he comes down when his blow does, even if it had to wait
    const J = e.jump; J.t += dt; const left = J.blow.left(), k = J.down ? 1 : Math.min(0.98, J.t / (J.t + left)); e.fx = J.x0 + (J.x1 - J.x0) * k; e.fy = J.y0 + (J.y1 - J.y0) * k; e.lift = J.down ? 0 : 15 * 4 * k * (1 - k);
    if (!J.down && left <= 0) { J.down = J.t; e.fx = J.x1; e.fy = J.y1; e.lift = 0; e.pose = 'stand'; e.x = Math.round(e.fx); e.y = Math.round(e.fy); fx.shake(z, 10, 0.35); cracks(z, e.fx, e.fy + 1, 11); S.fx.powder(z, e.x, e.y + 1); if (e.n % 4 < 2) ring(z, e.x, e.y, 'the ring from his landing', false); icicles(e, z); if (dropsAt(e.n + 1)) bringDown(e, z); }
    if (J.down && J.t - J.down > B.gap) e.jump = null;
  };
  // icicles: chips on a spot, a shadow that grows, and it comes down
  function icicles(e, z) {
    for (let n = 0; n < 3; n++) { const a = Math.random() * 6.28, d = 12 + Math.random() * 20, x = Math.round(z.player.x + Math.cos(a) * d), y = Math.round(z.player.y + Math.sin(a) * d / AS), k = plateOf(x, y); if (k < 0 || F.st.down.includes(k)) continue;
      fx.add(z, { life: 1.15, layer: 'air', draw(pen, t) { for (let i = 0; i < 3; i++) { const u = (t * 2.4 + i / 3) % 1; pen.put(x + (i - 1) * 2, y - 7 + u * 7, '·', [200, 226, 250]); } if (t > 0.95) { const h = (1 - (t - 0.95) / 0.2) * 22; for (let i = 0; i < 6; i++) pen.put(x, y - h - i, i ? '█' : '▼', [190, 224, 246]); } } });
      RL.blow(z, { cells: RL.disc(x, y, 9), tell: 1.15, raw: raw('light'), name: 'an icicle', by: e, color: COLD, onLand: () => fx.bits(z, x, y, { n: 22, glyphs: '▪╱╲·', colors: ['#dff2ff', '#9cc0da'], speed: 34, life: 0.6, up: 5 }) }); }
  }
  // the piece of roof you have led him under: outlined from the third bound, down soon after the fourth
  function bringDown(e, z) {
    const k = e.plate = roofedBy(z.player.x, z.player.y); if (k < 0) return; const q = plateRect(k), cells = RL.rect(q.x, q.y, q.w, q.h).filter((c) => inHall(c.x, c.y));
    fx.add(z, { life: AT.plate.tell, still: true, draw(pen, t, u) { const c = [255, 236 - 60 * u, 190 - 110 * u]; for (let i = 0; i < q.w; i++) for (const y of [q.y, q.y + q.h - 1]) if (!behind(z, q.x + i, y) && (i + Math.floor(t * 14)) % 5) pen.put(q.x + i, y, '━', c); for (let j = 0; j < q.h; j++) for (const x of [q.x, q.x + q.w - 1]) if (!behind(z, x, q.y + j) && (j + Math.floor(t * 14)) % 4) pen.put(x, q.y + j, '┃', c); } });
    fx.add(z, { life: AT.plate.tell, layer: 'air', draw(pen, t, u) { for (let i = 0; i < 40 * u; i++) { const v = (t * 1.7 + fx.hash(i, 2, k)) % 1; pen.put(q.x + fx.hash(i, 3, k) * q.w, q.y + fx.hash(i, 4, k) * q.h - 8 + v * 8, i % 3 ? '·' : '▪', [214, 230, 248]); } } });
    RL.blow(z, { cells, tell: AT.plate.tell, raw: raw('worst'), name: 'a piece of the roof', by: e, heavy: true, keep: true, onLand: () => {
      if (!F) return; setSt(z, (st) => { st.down.push(k); st.heaps = st.heaps.filter(([x, y]) => plateOf(x, y) !== k); st.trench.push([Math.round(e.fx), Math.round(e.fy) - 1, 23]); });
      fx.shake(z, 16, 0.8); fx.wave(z, q.x + q.w / 2, q.y + q.h / 2, { r: 60, t: 0.6, glyphs: '▓▒░', color: '#ffffff', thick: 6 }); for (let n = 0; n < 6; n++) S.fx.powder(z, Math.round(q.x + 5 + Math.random() * 50), Math.round(q.y + 3 + Math.random() * 20));
      fx.add(z, { life: 0.5, layer: 'air', still: true, draw(pen, t, u) { for (const c of cells) if (fx.hash(c.x, c.y, 7) > u) pen.put(c.x, c.y, u < 0.3 ? '█' : '░', [255, 255, 255]); } });
      fx.add(z, { life: 1e9, layer: 'air', still: true, until: () => !F, draw(pen, t) { for (let n = 0; n < 16; n++) { const v = (t * 0.22 + fx.hash(n, 1, k)) % 1; pen.put(q.x + (fx.hash(n, 2, k) * q.w + t * 2 + Math.sin(t + n)) % q.w, q.y + v * q.h, n % 4 ? '·' : '•', [236, 242, 255]); } } });
      W.log(F.st.down.length === 1 ? 'A ninth of the roof comes down with a year of snow on top of it, and grey evening light comes in through the hole.' : 'Another piece of the roof comes down.', 'c-acc');
      if (W.zone === z && !e.gone && !e.dead && !(e.lift > 0) && (e.st === 'ramp' || e.st === 'rest') && e.fx > q.x - 8 && e.fx < q.x + q.w + 8 && e.fy > q.y - 2 && e.fy < q.y + q.h + 4) {   // and on him, if he's under it
        W.damageEnemy(e, Math.round(e.maxHp * 0.03), { src: 'wall' }); if (!F || W.zone !== z || (e.st !== 'ramp' && e.st !== 'rest')) return; if (e.st !== 'ramp' || !e.due) { const secs = e.due ? 0.7 : 1.35; e.jump = null; e.lift = 0; over(e, 0.9); e.daze = z.t + secs; e.wait = secs; for (let i = 0; i < 5; i++) G.twilight.rfx.later(z, i * 0.27, () => { if (e.daze > z.t) z.float(e.x + [-9, 0, 9, 4, -5, 7, -8][i], e.y - 13 - i % 2, '✶', '#ffd860', 0.6); }); } z.float(e.x, e.y - 14, 'OOF', '#a8d4ff', 1.2); } } });
  }

  // ---------------------------------------------------------------- out through the hole, and back
  function throwOut(e, z) {
    const p = z.player, x = p.x, y = p.y; F.out = true; F.been = true; F.x = e.fx; F.y = e.fy; F.hp = e.hp;
    RL.carry(z, { path: [[x, y]], secs: 0.75, height: (k) => HELD + k * k * 34, thud: false, by: e, view: (pen, X, Y, k) => S.tumble(pen, X, Y, k * 9), onEnd: () => { W.goto('tw_snowtop', x, y); } });
    W.log('He throws you straight up, and you go out through the hole in the roof.', 'c-bad');
  }
  S.topEnter = (z) => {
    if (!F || !F.out) { S.top.repaint(z, { down: G.zoneData('tw_snowcave').down || [4] }); return; }
    F.bites = F.up ? F.bites || [] : []; S.top.repaint(z, Object.assign({}, F.st, { bites: F.bites })); const p = z.player, hole = (x, y) => z.inside(x, y) && !!z.tileAt(x, y).hole; let best = null, bd = 1e9;
    for (let y = 8; y < HH - 12; y++) for (let x = 12; x < HW - 12; x += 2) { if (z.tileAt(x, y).name !== TT.s.name || hole(x - 8, y) || hole(x + 8, y) || hole(x, y - 4) || hole(x, y + 4)) continue; const d = Math.hypot(x - p.x, (y - p.y) * AS) + (y < p.y ? 12 : 0); if (d < bd) { bd = d; best = { x, y }; } }
    if (best) { p.x = best.x; p.y = best.y; G.state.pos = { x: best.x, y: best.y }; W._glide = null; z.losKey = ''; } S.fx.powder(z, p.x, p.y); if (F.up) { topStart(z); return; } S.fx.hole(z, p.x, p.y); W.status.add('down', { s: 0.6 });
    z.spawn(S.wolfSpec(p.x + 16, p.y + 1, true, { id: 'snow_topwolf', desc: 'A white wolf, leaning over to look down the hole.' })); z.outT = 0;
  };
  S.topFrame = (z, dt) => {
    const p = z.player; if (z.rlCarry || z.dying) return; if (z.tileAt(p.x, p.y).hole) { if (F && F.out) F.back = true; const e = F && F.up && z.find('yeti'); if (e && e.st === 'slip') { F.fin = true; F.x = e.fx; F.y = e.fy; } W.goto('tw_snowcave', p.x, p.y); return; }
    if (!F || !F.out || F.up) return; z.outT += dt; if (z.outT < AT.wait || z.t < (z.biteT || 0)) return; z.biteT = z.t + 0.45;
    // he pulls the edge of the hole down toward you, a piece at a time, until it is you
    if (!z.bite) { let bd = 1e9; for (let y = 1; y < HH; y++) for (let x = 1; x < HW; x++) if (z.tileAt(x, y).hole) { const d = Math.hypot(x - p.x, (y - p.y) * AS); if (d < bd) { bd = d; z.bite = { x, y }; } } if (!z.bite) return; W.log('Two blue hands come up over the edge of the hole and start pulling it down.', 'c-bad'); }
    const b = z.bite, dx = p.x - b.x, dy = (p.y - b.y) * AS, d = Math.hypot(dx, dy) || 1, n = Math.min(d, 5); b.x += dx / d * n; b.y += dy / d * n / AS; F.bites.push([b.x, b.y, 7]); S.top.repaint(z, Object.assign({}, F.st, { bites: F.bites })); fx.shake(z, 4, 0.2); fx.bits(z, b.x, b.y, { n: 24, glyphs: '•·▪', colors: ['#ffffff', '#c4d1e6'], speed: 26, life: 0.6, up: 4, w: 12, h: 3 });
    const hx = b.x, hy = b.y; fx.add(z, { life: 0.45, draw(pen) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) pen.put(hx + s * 5 + i - 2, hy, '▄', [74, 168, 236]); } });
  };

  // ---------------------------------------------------------------- coming in, every frame, and the end
  // He is put down again each time you go up or come down. unique: false, because the realm's own book says whether he's beaten,
  // and the engine's would refuse the one who sits down at the end; rlBoss, so nothing that multiplies a blow kills any of them
  function stand(z, x, y) {
    const e = z.spawn({ kind: 'enemy', enemy: 'yeti', id: 'yeti', boss: true, unique: false, x: Math.round(x), y: Math.round(y) }); e.rlBoss = 'yeti'; e.rlAgain = RL.again('yeti'); e.fx = x; e.fy = y; e.look = z.spawn({ kind: 'snowalpha', id: 'yeti_look', x: e.x, y: e.y, spriteOnly: true, spriteWhole: true }); z.alphaLook = e.look; return e;
  }
  // the roof is wider than the hall: whoever steps off it over the walls lands just inside them
  const under = (x, y) => { let X = x, Y = y; for (let n = 0; n < 60 && !(inHall(Math.round(X), Math.round(Y)) && inHall(Math.round(X + Math.sign(X - MID.x) * 3), Math.round(Y + Math.sign(Y - MID.y) * 2))); n++) { X += (MID.x - X) * 0.03; Y += (MID.y - Y) * 0.03; } return { x: Math.round(X), y: Math.round(Y) }; };
  S.hallEnter = (z) => {
    ringLook(z); youLook(z); const data = G.zoneData('tw_snowcave'), p = z.player;
    if (F && F.up && (F.back || F.fin)) {   // down through the roof while he is up on it, or both of you at the end
      F.back = false; REPAINT(z, F.st); const set = (x, y) => { const c = under(x, y), to = RL.freeNear(z, c.x, c.y); if (to) { p.x = to.x; p.y = to.y; } G.state.pos = { x: p.x, y: p.y }; W._glide = null; z.losKey = ''; S.fx.powder(z, p.x, p.y); };
      if (!F.fin) { set(p.x, p.y); z.lobT = z.t + 1.5; return; }
      const c = clampAt(F.x, F.y), e = stand(z, c.x, c.y); e.maxHp = F.hpMax; e.hp = 1; e.awake = true; F.up = F.out = false; go(e, 'end'); dress(e, z); set(p.x + (Math.abs(p.x - e.x) < 26 ? (p.x < e.x ? -26 : 26) : 0), p.y); fx.shake(z, 14, 0.6); return;
    }
    if (F && F.out && F.back) {   // the jump: where you step off is where you land
      F.out = F.back = false; REPAINT(z, F.st); const e = stand(z, F.x, F.y); e.maxHp = F.hpMax; e.hp = F.hp; e.awake = e.engaged = true; over(e, 0.3); dress(e, z);
      if (Math.abs(p.x - e.x) < 32 && Math.abs(p.y - e.y + 5) * AS < 32) { p.x = Math.max(e.x - 18, Math.min(e.x + 18, p.x)); p.y = e.y - AT.box.up - 1; e.off = null; go(e, 'ridden');   // his brow: he is south of you, between the horns
        z.hiT = z.t + AT.ride; W.log('You land on his shoulders and grab hold of a horn.', 'c-acc'); }
      const c = under(p.x, p.y), to = e.st === 'ridden' ? null : RL.freeNear(z, c.x, c.y); if (to) { p.x = to.x; p.y = to.y; } G.state.pos = { x: p.x, y: p.y }; W._glide = null; z.losKey = ''; S.fx.powder(z, p.x, p.y); fx.shake(z, 8, 0.3); return;
    }
    F = null; const way = Object.values(z.def.entries).reduce((a, b) => (Math.hypot(b.x - p.x, (b.y - p.y) * AS) < Math.hypot(a.x - p.x, (a.y - p.y) * AS) ? b : a)), far = Math.hypot(way.x - p.x, (way.y - p.y) * AS) > 24; RL.wakeAt(z, way.x, way.y);   // always the mouth of the nearest tunnel
    if (far && RL.standing('yeti')) { p.x = way.x; p.y = way.y; G.state.pos = { x: p.x, y: p.y }; W._glide = null; z.losKey = ''; }
    if (!RL.standing('yeti')) { REPAINT(z, Object.assign(fresh(), { down: data.down || [4] })); after(z); return; }
    begin(z, MID.x, MID.y + 5, fresh(), 'sleep');
  };
  function begin(z, x, y, st, move) {
    F = { st, horns: 6, x, y, atk: 1 }; const e = stand(z, x, y), f = RL.fight('yeti', e, z); F.atk = f.atk; F.step = f.step; F.pairs = !!e.pairs; F.stumps = !!e.stumps; e.maxHp = e.hp = F.hpMax = F.hp = Math.round(RL.T.hp('snow', 'boss') * f.hp); go(e, move); dress(e, z); return e;
  }
  // ---------------------------------------------------------------- calling him back
  // One of his ice bombs always lies in the middle of the floor. Thrown straight up through the roof, it freezes over, a
  // piece at a time from the edges, and something comes down the north tunnel.
  const BALL = ['.-"-.', '( * )', '\'-_-\''];
  G.registerEntityKind('snowball', { layer: 2, verb: () => 'throw it straight up', defaults: { solid: true, glyph: 'o', color: '#cfe6f8', name: 'an ice bomb', desc: 'One of the alpha yeti\'s ice bombs that never went off. It\'s the right size for throwing, if you had a reason to.' }, init(e) { e.sprite = BALL; e.spriteAnchor = { x: 2, y: 1 }; e.footprint = true; e.spriteBg = '#5f86a8'; e.light = { radius: 3, color: '#a8d4ff', intensity: 0.5, flicker: 0.1 }; },
    onBump: (e, z) => RL.call('yeti', { text: 'An ice bomb as big as your head. There\'s grey sky a long way up, where the yeti\'s roof used to be, and you could reach it in one throw.', label: 'throw it straight up', no: 'leave it where it is', onCall: (zz) => freeze(zz, e) }) });
  function after(z, just) {
    if (RL.standing('yeti')) return; const d = data0(), at = d.sat || [MID.x, MID.y - 8]; if (!z.find('snow_sat')) { const p = z.player, s = z.spawn({ kind: 'snowsat', id: 'snow_sat', x: at[0], y: at[1] }); if (z.entitiesAt(p.x, p.y).includes(s)) { const to = RL.freeNear(z, s.x + (p.x < s.x ? -27 : 27), s.y + 2); if (to) { p.x = to.x; p.y = to.y; G.state.pos = { x: to.x, y: to.y }; W._glide = null; z.losKey = ''; } } seats(z, s.x, s.y, just); }
    if (S.card) S.card(z); if (z.find('snow_ball')) return; const c = RL.freeNear(z, at[0], Math.min(HH - 14, at[1] + 10)); if (c) z.spawn({ kind: 'snowball', id: 'snow_ball', x: c.x, y: c.y }); moveOver(z); }
  function freeze(z, ball) {
    const x = ball.x, y = ball.y, sat = z.find('snow_sat'), data = G.zoneData('tw_snowcave'), st = Object.assign(fresh(), { down: (data.down || [4]).slice() }), later = G.twilight.rfx.later; z.remove(ball); if (sat) { S.fx.powder(z, sat.x, sat.y); z.remove(sat); } for (const q of z.entities.filter((o) => o.seat)) { S.fx.powder(z, q.x, q.y); z.remove(q); }
    fx.add(z, { life: 0.9, layer: 'air', draw(pen, t, k) { const Y = y - 46 * k * (2 - k); BALL.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x + i - 2, Y + j - 1, c, [220, 238, 252], [95, 134, 168]); })); } });
    W.log('The ice bomb goes up through the hole and doesn\'t come back down.', 'c-acc'); let n = 0, wait = 1.1; const L = st.down.slice().sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4)); z.freezing = true;
    for (const k of L) { const q = plateRect(k); later(z, wait, () => { fx.add(z, { life: 0.55, layer: 'air', still: true, draw(pen, t, u) { const a = Math.round((1 - u) * q.w / 2), b = Math.round((1 - u) * q.h / 2); for (let i = 0; i < q.w; i++) for (let j = 0; j < q.h; j++) if ((Math.abs(i - q.w / 2) >= a || Math.abs(j - q.h / 2) >= b) && (Math.abs(i - q.w / 2) < a + 4 || Math.abs(j - q.h / 2) < b + 2)) pen.put(q.x + i, q.y + j, (i + j) % 3 ? '░' : '*', [214, 236, 252]); } }); fx.shake(z, 3, 0.2); });
      later(z, wait + 0.5, () => { st.down = st.down.filter((d) => d !== k); REPAINT(z, st); if (++n === L.length) coming(z, st); }); wait += Math.min(0.5, 2.4 / L.length); }
    if (!L.length) coming(z, st);
  }
  function coming(z, st) {
    if (z.dying) return; z.freezing = false; data0().down = []; const p = z.player, to = RL.freeNear(z, p.x, p.y); if (to && (to.x !== p.x || to.y !== p.y)) { p.x = to.x; p.y = to.y; G.state.pos = { x: to.x, y: to.y }; W._glide = null; } z.losKey = '';
    W.log('It\'s dark again, and the roof is whole. Big feet are coming slowly down the north tunnel.', 'c-bad'); const e = begin(z, MID.x, 12, st, 'arrive'); e.awake = false;
  }
  const data0 = () => G.zoneData('tw_snowcave');
  MOVES.arrive = (e, z, dt) => { e.pose = 'stand'; e.fy = Math.min(MID.y - 14, e.fy + 11 * dt); if (Math.floor(e.sT / 0.55) !== e.thump) { e.thump = Math.floor(e.sT / 0.55); fx.shake(z, 4, 0.2); fx.bits(z, e.fx + (e.thump % 2 ? 8 : -8), e.fy + 3, { n: 8, glyphs: '·.', colors: ['#8b9cba'], speed: 14, life: 0.35, w: 7 }); } if (e.fy >= MID.y - 14) { e.awake = true; e.pose = 'roar'; fx.shake(z, 6, 0.6); go(e, 'wake'); } };
  MOVES.sleep = (e, z) => { e.pose = 'stand'; if (gapTo(e, z.player).d < 34 || e.hp < e.maxHp) { e.awake = true; e.pose = 'roar'; fx.shake(z, 6, 0.6); go(e, 'wake'); } };
  MOVES.wake = (e) => { if (e.sT > 1) over(e); };
  // You have him by a horn that's still on. Down is his face, two or three blows of it; sideways he goes the way you pull, and
  // a wall or a stump at the end of that is worse for him than you are
  const holdAt = (e, p) => { let best = 9, side = p.x < e.x ? -1 : 1, bd = 1e9; ORDER.forEach(([h, s], n) => { if (n < 6 - F.horns) return; const d = Math.abs(e.x + s * HORNS[h][0][0] - p.x); if (d < bd) { bd = d; best = HORNS[h][0][0]; side = s; } }); return side * best; };
  MOVES.ridden = (e, z, dt) => {
    const p = z.player; e.pose = e.sT % 0.5 < 0.25 ? 'backL' : 'backR'; z.hiT = z.t + 0.1; z.perch = null; if (e.off == null || e.sT <= dt) { e.off = holdAt(e, p); e.lean = 0; e.crash = false; }
    const pull = Math.sign(p.x - (Math.round(e.fx) + e.off)); if (pull && p.x !== e.rideX) { e.lean = 0.32; e.way = pull; W.logOnce('snow:pull', 'He staggers whichever way you pull him.', 'c-acc'); }
    if (e.lean > 0) { e.lean -= dt; const was = e.fx, want = e.fx + e.way * 50 * dt; e.fx = clampAt(want, e.fy).x; e.step = (e.step || 0) + Math.abs(e.fx - was); if (e.step > 9) { e.step = 0; fx.shake(z, 3, 0.12); S.fx.powder(z, e.fx - e.way * 12, e.fy + 2); }
      const n = STUMPS.findIndex((q, k) => F.st.stumps[k] && !F.st.down.includes(plateOf(q.x + 7, q.y + 2)) && Math.abs(q.y + 2 - e.fy) < 5 && Math.sign(q.x + 7 - e.fx) === e.way && Math.abs(q.x + 7 - e.fx) < 24);
      if (e.fx !== want || n >= 0) {
        const x = Math.round(e.fx) + e.way * 20, y = Math.round(e.fy) - 4; if (n >= 0) broken(z, [{ x: STUMPS[n].x + 7, y: STUMPS[n].y + 2 }]); fx.shake(z, 13, 0.5); for (let k = 0; k < 3; k++) S.fx.powder(z, x, y - 3 + k * 3); fx.wave(z, x, y, { r: 26, t: 0.4, glyphs: '▓▒░', color: '#ffffff', thick: 4 }); z.float(e.x, e.y - 14, 'OW', '#a8d4ff', 1.1); W.log(n >= 0 ? 'He runs head first into a stump with a CLONK, and you\'re still holding on.' : 'He runs head first into the wall, and you\'re still holding on.', 'c-good');
        z.hiT = 0; W._glide = null; W.damageEnemy(e, Math.round(e.maxHp * 0.055), { src: 'wall' }); if (!F || W.zone !== z || e.st !== 'ridden') return; W.knock(-e.way, 0, 4); over(e, 1.6); e.off = null; return;
      } }
    e.rideX = Math.round(e.fx) + e.off; const y = Math.round(e.fy) - AT.box.up - 1; if (p.x !== e.rideX || p.y !== y) { p.x = e.rideX; p.y = y; G.state.pos = { x: p.x, y }; W._glide = null; z.losKey = ''; }
    if (e.sT < AT.ride) return; z.hiT = 0; e.off = null; W.knock(p.x < e.x ? -1 : 1, -1, 4); over(e, 0.3);
  };
  // He goes down where he stands, the beetle lets go of him, and the others come in to see
  MOVES.end = (e, z) => {
    e.pose = e.sT < 0.5 ? 'roar' : 'done'; e.lift = 0; once(e, 'sit', 0.5, () => { fx.shake(z, 12, 0.5); S.fx.powder(z, e.x - 14, e.y + 2); S.fx.powder(z, e.x + 14, e.y + 2); W.log('The alpha yeti sits down so hard that the whole hall jumps.', 'c-good'); });
    once(e, 'steam', 0.7, () => { const X = e.fx, Y = e.fy; fx.add(z, { life: 9, layer: 'air', draw(pen, t, k) { for (let n = 0; n < 26 * (1 - k); n++) { const v = (t * 0.35 + fx.hash(n, 1, 3)) % 1, x = X - 14 + fx.hash(n, 2, 3) * 28 + Math.sin(t + n) * 2, y = Y - 9 - v * 14; pen.glow(x, y, [220, 228, 244], 0.4 * (1 - v)); pen.glow(x + 1, y, [220, 228, 244], 0.3 * (1 - v)); } } }); });
    once(e, 'beetle', 1.3, () => { e.freed = true; const c = RL.freeNear(z, e.x - 28, e.y + 2); if (c) RL.beetle.release(z, c.x, c.y, -1, 0); });
    once(e, 'done', 1.8, () => {
      dress(e, z); win(z, e); if (F.paid) z.float(e.x, e.y - 8, '+' + G.fmt(F.paid), '#f4d35e', 1.6); for (const t of F.says) W.log(...t);
      z.remove(e.look); z.remove(e); F = null; after(z, true); G.twilight.rfx.later(z, 5.6, () => S.showCards && S.showCards());
    });
  };
  // -- after it: he sits in the middle of his hall for good, solid, with one eye on you, and you can talk to him
  G.registerEntityKind('snowsat', { layer: 5, verb: () => 'talk to him', defaults: { solid: true, glyph: ' ', nearBg: '#5b6b8e', color: '#ffffff', name: 'the alpha yeti', desc: 'The alpha yeti has taken his mitts off and put his hands in his lap. It\'s nice and warm next to him.' }, init(e) { satLook(e, false); e.footprint = true; e.light = { radius: 1.2, color: '#ffd070', intensity: 0.3, flicker: 0.1 }; }, onBump: (e, z) => talk(e, z) });
  function satLook(e, look) { const a = drawn({ horns: 0, pose: 'done', look }); if (e.art === a) return; e.art = a; e.sprite = a.sprite; e.spriteAnchor = a.spriteAnchor; e.spriteBg = (c, i, j) => a.bg[j][i]; e.spriteColor = (c, i, j) => a.col[j][i]; e.spriteOnly = e.spriteWhole = true; }
  const SAYS = [
    () => 'He opens one eye and looks you over from your boots up, which doesn\'t take him long. "Hah," he says, and he pats the ice next to him so hard that the hall jumps again.',
    () => 'He points up at the hole and then at you, and pretends to throw something small up in the air. The other yetis all look up to see where you\'ve gone.',
    () => (G.flag('twYetiFur') ? 'He turns you round by one shoulder to look at the back of your coat, and rubs the fur between two fingers. Then he points north, up the falls, and blows, and shakes his head. The wind won\'t bother you now.' : 'He rubs the back of your coat between two fingers. He points north, up the falls, blows as hard as he can, and hugs himself as if he\'s freezing. Then he points at the piece of fur he gave you, and at your back.'),
    () => 'He holds up a hand with the fingers spread, and you put yours against it. Your whole hand covers about half of his thumb.',
  ];
  function talk(e, z) { const d = data0(), n = d.said || 0, first = !G.flag('twYetiFur') && n % 4 !== 2 && n > 0 && n < 3 ? 2 : n % SAYS.length; d.said = n + 1; satLook(e, true); G.ui.dialog([{ who: 'the alpha yeti', text: SAYS[first]() }]); for (const q of z.entities) if (q.seat && !(q.till > z.t)) { S.yetiPose(q, 'hold', false); q.till = z.t + 1.1 + Math.random() * 0.5; } }
  // the others sit round him, and leave the side you came in by open. just: they run in now, by the tunnels
  const SEATS = [[-40, -2, 'w'], [40, -2, 'e'], [-33, 11, 'w'], [33, 11, 'e'], [16, 17, 's']];
  // Whoever sits down where you're standing (or all round you) moves you over: to the nearest floor you can walk to a tunnel from
  S.moveOver = moveOver; function moveOver(z) {
    const p = z.player, from = z.def.entries.s || Object.values(z.def.entries)[0], seen = new Uint8Array(z.w * z.h), q = [[from.x, from.y]], ok = (x, y) => z.inside(x, y) && !z.blocked(x, y); let best = null, bd = 1e9; seen[from.y * z.w + from.x] = 1;
    while (q.length) { const [x, y] = q.pop(), d = W.screenDist(x - p.x, y - p.y); if (d < bd && ok(x, y)) { bd = d; best = { x, y }; } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (ok(X, Y) && !seen[Y * z.w + X]) { seen[Y * z.w + X] = 1; q.push([X, Y]); } } }
    if (!best || !bd) return; p.x = best.x; p.y = best.y; G.state.pos = { x: p.x, y: p.y }; W._glide = null; z.losKey = ''; S.fx.powder(z, p.x, p.y);
  }
  function seats(z, x, y, just) {
    SEATS.forEach(([i, j, by], n) => {
      const c = RL.freeNear(z, Math.max(12, Math.min(HW - 13, x + i)), Math.max(8, Math.min(HH - 14, y + j))); if (!c || z.find('snow_seat' + n)) return; const left = c.x > x;
      const sit = () => { if (W.zone !== z || z.find('snow_seat' + n)) return; const q = z.spawn(S.yetiSpec(c.x, c.y, just ? 'hold' : 'sit', left, { id: 'snow_seat' + n, solid: true, nearBg: '#7a89a8', seat: true, desc: 'A yeti sitting just the way the alpha yeti sits.', verb: () => 'sit down next to it', onBump: (o) => { o.till = z.t + 0.9; S.yetiPose(o, 'hold', false); W.log(G.pick(['The yeti moves over so that there\'s room for you.', 'The yeti holds up both its hands to show you there\'s nothing in them.', 'The yeti sits further down in the snow, to be more like him.']), 'muted'); } })); q.left = left; moveOver(z); if (just) { q.till = z.t + 1.6; S.fx.powder(z, c.x, c.y + 1); if (n < 3) z.float(c.x, c.y - 5, 'hah', '#a8d4ff', 0.9); } };
      if (!just) { sit(); return; } const from = by === 'w' ? { x: 6, y: MID.y } : by === 'e' ? { x: HW - 7, y: MID.y } : { x: MID.x, y: HH - 6 }, wait = 0.5 + n * 0.35, secs = 1.5;
      G.twilight.rfx.later(z, wait, () => { fx.add(z, { life: secs, layer: 'air', draw(pen, t, k) { const u = k * k * (3 - 2 * k); S.drawYeti(pen, from.x + (c.x - from.x) * u, from.y + (c.y - from.y) * u, Math.floor(t * 9) % 2 ? 'run1' : 'run2', c.x < from.x); } }); }); G.twilight.rfx.later(z, wait + secs, sit);
    });
    if (just) W.log('The other yetis come running in from all the tunnels to see what happened. When they see him sitting there, they all sit down round him in the same way.', 'c-good');
  }
  function satFrame(z) { const p = z.player, s = z.find('snow_sat'); if (!s) return; satLook(s, Math.abs(p.x - s.x) < 34 && Math.abs(p.y - s.y) < 14); for (const q of z.entities) if (q.seat && q.till && q.till < z.t) { q.till = 0; S.yetiPose(q, 'sit', q.left); moveOver(z); } }
  function ai(e, z, dt) {
    if (F && F.up && z.id === 'tw_snowtop') { topAI(e, z, dt); return; }
    if (!F || F.out) return; e.stun = 0; e.sT += dt; e.engaged = !!e.awake && e.st !== 'end'; const m = MOVES[e.st]; if (!m) throw new Error('[yeti] no move ' + e.st); m(e, z, dt); if (!F || W.zone !== z || F.out) return;
    e.x = Math.round(e.fx); e.y = Math.round(e.fy); e.solid = !e.lift;   // in the air there's nothing of him down here to walk into
    if (!e.lift) { shove(e, z); if (e.awake && e.st !== 'end') plough(e, z); } F.x = e.fx; F.y = e.fy; dress(e, z);
  }
  // The win is kept from the moment the last blow lands: what comes after it is only to look at, and you can walk out of it.
  function win(z, e) {
    if (F.won) return; F.won = true; e.engaged = false; for (const b of z.rlBlows || []) b.cancel(); z.snowClouds = []; for (const q of helpers(z)) { S.fx.powder(z, q.x, q.y); z.remove(q); } { const d = G.zoneData('tw_snowcave'), c = clampAt(e.st === 'under' || e.x < 4 ? F.x : e.fx, e.st === 'under' || e.x < 4 ? F.y : e.fy); d.down = F.st.down.slice(); d.sat = [Math.round(c.x), Math.round(c.y)]; } const got = RL.beaten('yeti', { x: e.x, y: e.y + 4 }, { roof: F.up }); F.first = got.first; F.paid = got.first ? RL.ff('snow', 'boss') : 0; if (F.paid) G.gain(F.paid); F.says = S.won ? S.won(got.first) || [] : []; console.log('[yeti] beaten', got.first ? 'for the first time' : 'again');
  }
  // something outside this file made a blow count for more than onDamage allowed, and the engine has taken him away
  function fell(e, z) {
    if (!F || F.fin) return; const x = e.st === 'under' || e.x < 4 ? F.x : e.fx, y = e.st === 'under' || e.x < 4 ? F.y : e.fy; F.horns = 0; win(z, e); if (e.look) z.remove(e.look); z.telegraphs.length = 0; z.snowRings = [];
    if (F.up) { F.fin = true; F.x = x; F.y = y; W.goto('tw_snowcave', z.player.x, z.player.y); return; } const b = stand(z, x, y); b.maxHp = F.hpMax; b.hp = 1; b.awake = true; go(b, 'end'); dress(b, z);
  }
  // a horn has cracked and hasn't come off yet, so a blow does nearly nothing: it rings off the horn, and you see why
  const clink = (e, z) => { if (z.t < (z.clinkT || 0)) return; z.clinkT = z.t + 0.18; const s = F.horns % 2 ? 1 : -1, x = Math.round(e.fx + s * 14), y = Math.round(e.fy - 11 - (e.lift || 0)); fx.bits(z, x, y, { n: 12, glyphs: '╱╲·', colors: ['#dff2ff', '#8ec8ff'], speed: 30, life: 0.3, w: 4, h: 2 }); fx.wave(z, x, y, { r: 7, t: 0.25, glyphs: '─·', color: '#bfe4ff', thick: 1 }); z.float(x, y - 2, 'tink', '#a8d4ff', 0.5); };
  function onDamage(e, n, o, z) {
    const top = !!F && F.up && z.id === 'tw_snowtop'; if (!F || (F.out && !top) || (top && e.st !== 'out' && o.src !== 'ball') || e.st === 'end' || F.won || e.lift > 4) return 0; const hand = o.src === 'melee', up = top || high(z) || !!z.rlCarry; e.awake = true;
    n *= o.src === 'wall' || o.src === 'ball' ? 1 : hand ? (up ? 1 : AT.LOW) : AT.SPARK; if (e.st === 'ramp') n *= 0.5; n = Math.max(1, Math.round(n)); const two = F.pairs && !top && F.horns > 2 ? 2 : 1, floor = e.maxHp * (F.horns - two) / 6;
    if (e.hp - n <= floor) {   // a sixth is gone
      if (F.horns <= 1) { F.horns = 0; win(z, e); go(e, top ? 'slip' : 'end'); z.telegraphs.length = 0; z.snowRings = []; return Math.max(0, e.hp - 1); }
      if (top) { F.horns--; F.chase = 3; F.balls = 4; F.owed = 2; e.face = 0; e.ux = e.fx; e.uy = e.fy; e.pose = 'roar'; go(e, 'mad'); W.log('One of his horns breaks off, and he dives under the snow to come after you.', 'c-bad'); return Math.max(0, Math.floor(e.hp - floor)); }
      if (e.st === 'ramp' || e.due) { clink(e, z); return Math.max(0, Math.floor(e.hp - floor) - 1); }
      e.due = true; z.clinkT = z.t + 0.3; z.float(Math.round(e.fx), Math.round(e.fy) - 15, 'CRACK', '#dff2ff', 1); fx.shake(z, 5, 0.25); fx.bits(z, Math.round(e.fx) + (F.horns % 2 ? 14 : -14), Math.round(e.fy) - 11, { n: 24, glyphs: '▪╱╲·', colors: ['#7cc0ff', '#dff2ff'], speed: 36, life: 0.6, up: 6, w: 4, h: 2 }); if (e.st === 'rest' || e.st === 'close') { e.wait = 0; e.sT = Math.max(e.sT, 1.4); } n = Math.max(1, Math.ceil(e.hp - floor));
    }
    if (hand && up && e.st !== 'ramp') { e.face = (e.face || 0) + 1; if (e.face >= 3 && (e.st === 'rest' || e.st === 'close')) e.wait = 0; }
    if (hand && up) { e.headT = z.t + 0.22; fx.bits(z, e.x, e.y - 6, { n: 20, glyphs: '*╱╲✶', colors: ['#fff2a8', '#ffffff', '#ffd060'], speed: 44, life: 0.4, w: 16, h: 3 }); fx.wave(z, e.x, e.y - 6, { r: 15, t: 0.22, glyphs: '▒░', color: '#fff2c8', thick: 2 }); fx.shake(z, 3, 0.12); } return n;
  }
  G.registerEnemy({ id: 'yeti', boss: true, dayOk: true, name: 'alpha yeti', glyph: ' ', color: '#ffffff', hp: RL.T.hp('snow', 'boss'), atk: 1, def: 0, speed: 1, sight: 300, scaled: false, climbs: true, drops: {}, sprite: BOX, spriteAnchor: { x: AT.box.w, y: AT.box.up }, footprint: true, footprintBox: true, spriteOnly: true, desc: 'The alpha yeti is mostly chest, and his chest is mostly mouth. His face is a long way up.', ai, onDamage, onDeath: (e, z) => fell(e, z || W.zone) });
  // ================================================================ the last third: up on the roof
  // With two horns left he climbs out through his own roof and the heap he used is your way after him. Up there he is under the
  // snow, and the snow cracks and lifts where he goes. He comes up through it, and then he is in a hole to his chest, so his
  // face is as high as you are, wherever you stand. Each time he comes up there is less roof. Three blows, and he goes under.
  // When the second last horn goes he chases you across it, coming up three times running with no time between to hit him.
  const UP_ = AT.top = { run: 44, seek: 1.5, most: 2.8, tell: 1.15, rx: 22, stay: 3.3, first: 0.45, sweep: 1.05, back: 1.1, reach: 46, arc: 0.95, blows: 3, lob: 2.7 };
  MOVES.climb = (e, z, dt) => {
    once(e, 'where', 0, () => { let best = null, bd = 1e9; for (const k of F.st.down) { const q = plateRect(k), c = clampAt(q.x + q.w / 2, q.y + q.h / 2 + 2), d = Math.hypot(c.x - e.fx, (c.y - e.fy) * AS); if (d < bd) { bd = d; best = c; } } e.goal = best; e.pose = 'stand'; });
    const g = e.goal, dx = g.x - e.fx, dy = (g.y - e.fy) * AS, L = Math.hypot(dx, dy), n = Math.min(L, AT.run * dt);
    if (L > 0.5 && !e.fired.up) { e.fx += dx / L * n; e.fy += dy / L * n / AS; e.sT = Math.min(e.sT, 0.2); return; }
    once(e, 'up', 0, () => { e.sT = 0; e.pose = 'roar'; W.log('He grabs the edge of the hole with both hands and climbs out through his own roof.', 'c-bad'); fx.shake(z, 8, 0.5); });
    e.lift = 50 * Math.max(0, e.sT - 0.3) ** 2; if (e.lift > 6 && fx.hash(Math.floor(e.sT * 12), 1, 1) < 0.5) fx.bits(z, e.fx, e.fy - e.lift * 0.5, { n: 6, glyphs: '•·*', colors: ['#ffffff', '#c4d1e6'], speed: 14, life: 0.7, w: 34, h: 3 });
    if (e.sT < 1.35) return;
    F.hp = e.hp; F.x = e.fx; F.y = e.fy; F.up = F.out = true; F.bites = []; setSt(z, (st) => { st.ramp = [Math.round(e.fx), Math.round(e.fy) - 2]; st.trench = st.trench.filter(([x, y]) => Math.hypot(x - e.fx, (y - e.fy) * AS) > 34); });
    fx.shake(z, 12, 0.5); S.fx.powder(z, e.x, e.y); z.lobT = z.t + 2.2; if (e.look) z.remove(e.look); z.alphaLook = null; z.remove(e); console.log('[yeti] up on the roof, hp', F.hp);
  };
  S.goUp = (z) => { if (!F || !F.up || z.rlCarry || z.dying) return; const p = z.player, x = p.x, y = p.y; RL.carry(z, { path: [[x, y]], secs: 0.5, height: (k) => k * 26, thud: false, onEnd: () => W.goto('tw_snowtop', x, y) }); };
  // he leans over the hole and drops snow on you for as long as you stay down here
  function lobs(z) {
    if (!F || !F.up || z.rlCarry || z.dying || z.t < (z.lobT || 0)) return; F.lobs = (F.lobs || 0) + 1; z.lobT = z.t + UP_.lob * (1 + 0.5 * Math.min(4, F.lobs - 1)); const c = { x: z.player.x, y: z.player.y };
    fx.add(z, { life: 1.2, layer: 'air', draw(pen, t, k) { const Y = c.y - 34 * (1 - k * k); for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j * AS) < 3.2) pen.put(c.x + i, Y + j, NB, [255, 255, 255], i < 0 ? [214, 230, 248] : [150, 176, 212]); } });
    RL.blow(z, { cells: RL.disc(c.x, c.y, 18).filter((q) => inHall(q.x, q.y)), tell: 1.2, raw: raw('light'), name: 'snow, from the roof', color: COLD, onLand: () => { S.fx.powder(z, c.x, c.y); W.logOnce('snow:lob', 'He\'s leaning over the hole and dropping snow on you.', 'c-warn'); } });
  }
  const onRoof = (x, y) => ({ x: Math.max(MID.x - 78, Math.min(MID.x + 78, Math.round(x))), y: Math.max(20, Math.min(HH - 17, Math.round(y))) });
  function topStart(z) {
    const e = stand(z, 2, 2); e.maxHp = F.hpMax; e.hp = F.hp; e.awake = e.engaged = e.top = true; e.look.hidden = true; e.ux = F.x; e.uy = F.y; e.pose = 'stand'; F.lobs = 0; if (F.balls == null) { F.balls = 4; F.owed = 2; } go(e, F.balls > 0 ? 'roll' : 'under'); e.dizzy = false; z.tracks = []; e.x = e.y = 2; z.crk = [];
    fx.add(z, { life: 1e9, still: true, draw(pen) { z.tracks = (z.tracks || []).filter((c) => z.t - c[3] < 6); for (const [x, y, r, t0] of z.tracks) for (let j = -Math.ceil(r / AS); j <= r / AS; j++) for (let i = -Math.ceil(r); i <= r; i++) { if (Math.hypot(i, j * AS) > r) continue; const X = Math.round(x) + i, Y = Math.round(y) + j, q = z.inside(X, Y) && z.tileAt(X, Y); if (q && !q.hole && !q.solid && q._bg && !behind(z, X, Y)) pen.put(X, Y, (X + Y * 2) % 9 ? NB : '·', [150, 168, 200], fx.mix(q._bg[0], [142, 160, 194], 0.6 * (1 - (z.t - t0) / 6))); } } });   // the flat way a snowball leaves
    fx.add(z, { life: 1e9, still: true, draw(pen, t) {   // where he is, under it: a long back lifting the snow, and the cracks it leaves
      z.crk = z.crk.filter((c) => z.t - c.t < 5); for (const c of z.crk) { const q = z.tileAt(c.x, c.y); if (!q.hole && !q.solid && q._bg && !behind(z, c.x, c.y)) pen.put(c.x, c.y, c.g, fx.mix(q._bg[0], [40, 56, 92], 0.9 * (1 - (z.t - c.t) / 5))); }
      if (!F || (e.st !== 'under' && e.st !== 'rise')) return; const k = e.st === 'rise' ? 1.25 : 1; for (let j = -6; j <= 6; j++) for (let i = -17; i <= 17; i++) { const d = Math.hypot(i / 16, j / 5.4) / k, X = Math.round(e.ux) + i, Y = Math.round(e.uy) - 2 + j; if (d > 1 || !z.inside(X, Y)) continue; const q = z.tileAt(X, Y); if (q.hole) pen.put(X, Y, NB, [0, 0, 0], d < 0.8 ? [58, 72, 102] : [34, 42, 64]); else if (!q.solid && q._bg) { const lit = (-i / 16 - j / 5.4) * 0.5; pen.put(X, Y, fx.hash(X, Y, Math.floor(t * 5)) < 0.12 ? '░' : NB, [150, 172, 206], fx.mix(q._bg[0], lit > 0 ? [255, 255, 255] : [112, 134, 176], Math.min(1, Math.abs(lit) * 1.5 + 0.15) * (1 - d * d * 0.6))); } }
    } });
    W.logOnce('snow:under', 'You can\'t see him up here, but the snow heaves up forty paces away, and then again a bit nearer.', 'c-warn');
  }
  // an arm along the snow, at wherever you are
  function arm(e, z, side, tell) {
    const p = z.player, x = e.x, y = e.y - 3, a = Math.atan2((p.y - y) * AS, p.x - x), c = []; e.pose = 'back' + side; e.side = side;
    for (let Y = y - 25; Y <= y + 25; Y++) for (let X = x - 46; X <= x + 46; X++) { const i = X - x, j = (Y - y) * AS, q = Math.atan2(j, i) - a; if (Math.hypot(i, j) < UP_.reach && Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < UP_.arc && z.inside(X, Y) && !z.tileAt(X, Y).solid && !z.tileAt(X, Y).hole && !W.occupies(e, X, Y)) c.push({ x: X, y: Y }); }
    RL.blow(z, { cells: c, tell, raw: raw('heavy'), name: 'the alpha\'s arm', by: e, heavy: true, from: { x, y }, onLand: (zz, how) => { if (!F || e.st !== 'out') return; e.pose = 'swipe' + side; e.swung = z.t + 0.28; sweep(z, x, y, a, 14, UP_.reach, UP_.arc, side === 'L' ? -1 : 1); fx.shake(z, 7, 0.25); for (let n = 0; n < 4; n++) fx.bits(z, x + Math.cos(a) * (22 + n * 6), y + Math.sin(a) * (22 + n * 6) / AS, { n: 14, glyphs: '*•·°', colors: ['#ffffff', '#c4d1e6'], speed: 56, dir: a, spread: 0.6, life: 0.55, w: 10, h: 4 }); } });
  }
  // Between two times of coming up he is down in his hall, and puts a snowball up through the hole. It rolls after you and gets
  // bigger and faster the further it goes, and turns wider the bigger it is. It ends on you, or on nothing when it falls to
  // bits, or down the hole again, on his head: then he comes up seeing stars, and there's no arm for a while.
  // He puts up as many as four, when he first goes up and after each horn, and stops when two have come back to him; with one horn left they start bigger
  const BALL_ = AT.ball = { tell: 1.1, r0: 5, r1: 10.5, grow: 6, v0: 17, v1: 30, turn: 2.1, life: 10.5, hurt: 0.03 };
  const holes = (z) => { const L = []; for (let y = 2; y < z.h - 2; y += 2) for (let x = 4; x < z.w - 4; x += 4) if (z.tileAt(x, y).hole && z.tileAt(x, y - 2).hole && z.tileAt(x, y + 2).hole && z.tileAt(x - 4, y).hole && z.tileAt(x + 4, y).hole) L.push([x, y]); return L; };
  function roll(e, z, dt) {
    const p = z.player, B = BALL_;
    once(e, 'a', 0, () => {
      const L = holes(z).map(([x, y]) => [x, y, W.screenDist(x - p.x, y - p.y)]).filter((c) => c[2] > 34).sort((a, b) => a[2] - b[2]); if (!L.length) { e.ball = null; F.balls = 0; go(e, 'under'); return; } const [x, y] = L[0]; e.ball = null; e.from = { x, y }; e.ux = x; e.uy = y;
      W.logOnce('snow:ball', 'Two blue hands come up out of the hole and push a snowball at you.', 'c-bad');
      let ex = x, ey = y; const q0 = Math.atan2((p.y - y) * AS, p.x - x); while (z.inside(Math.round(ex), Math.round(ey)) && z.tileAt(Math.round(ex), Math.round(ey)).hole && Math.hypot(ex - x, (ey - y) * AS) < 70) { ex += Math.cos(q0); ey += Math.sin(q0) / AS; } e.from = { x: Math.round(ex - Math.cos(q0) * 4), y: Math.round(ey - Math.sin(q0) * 4 / AS) }; const X0 = e.from.x, Y0 = e.from.y;   // at the edge on your side
      fx.add(z, { life: B.tell + 0.35, layer: 'air', draw(pen, t) { const k = Math.min(1, t / B.tell), h = Math.min(1, k * 1.8), push = Math.max(0, t - B.tell) * 10, r = B.r0 * (0.6 + 0.4 * h);
        const cx = Math.cos(q0), cy = Math.sin(q0), out = 4 - (1 - h) * 9 + push; for (const s of [-1, 1]) { const hx = X0 + cx * out - s * cy * (r + 5), hy = Y0 + (cy * out + s * cx * (r + 5)) / AS;   // two arms up out of the dark, a hand each side of the ball
          for (let m = 11; m >= 2; m -= 0.8) for (let w = -2.4; w <= 2.4; w += 0.8) { const X = Math.round(hx - cx * m - cy * w), Y = Math.round(hy + (-cy * m + cx * w) / AS); pen.put(X, Y, (X + Y) % 3 ? NB : '╲', [220, 230, 248], fx.mix(s < 0 ? [150, 166, 200] : [104, 120, 158], [34, 42, 66], Math.max(0, (m - 3) / 8))); }
          for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) < 4) pen.put(Math.round(hx) + i, Math.round(hy) + j, j === 1 && i % 2 ? '│' : NB, [28, 90, 152], s < 0 ? [74, 168, 236] : [47, 134, 204]); }
        if (t < B.tell) ballAt(pen, X0 + cx * (out - 2), Y0 + cy * (out - 2) / AS, r, 0, q0); } });
    });
    if (e.st !== 'roll' || e.sT < B.tell) return;
    let b = e.ball; if (!b) { const a = Math.atan2((p.y - e.from.y) * AS, p.x - e.from.x); b = e.ball = { x: e.from.x + Math.cos(a) * 2, y: e.from.y + Math.sin(a) * 2 / AS, a, t: 0, d: 0, out: false }; const look = b; fx.add(z, { life: 1e9, layer: 'air', until: () => e.ball !== look || !F, draw(pen) { ballAt(pen, look.x, look.y, look.r, look.d, look.a); } }); fx.shake(z, 4, 0.2); }
    b.t += dt; const g = Math.min(1, b.t / B.grow + (F.owed && F.horns <= 1 ? 0.25 : 0)), v = B.v0 + (B.v1 - B.v0) * g, want = Math.atan2((p.y - b.y) * AS, p.x - b.x), da = Math.atan2(Math.sin(want - b.a), Math.cos(want - b.a)), most = B.turn * (1 - 0.6 * g) * dt; b.r = B.r0 + (B.r1 - B.r0) * g; if (!z.rlCarry) b.a += Math.max(-most, Math.min(most, da));
    b.x += Math.cos(b.a) * v * dt; b.y += Math.sin(b.a) * v * dt / AS; b.d += v * dt; b.puff = (b.puff || 0) + v * dt; if (b.puff > 5) { b.puff = 0; fx.bits(z, b.x - Math.cos(b.a) * b.r, b.y - Math.sin(b.a) * b.r / AS, { n: 5, glyphs: '·•', colors: ['#ffffff', '#c4d1e6'], speed: 12, life: 0.4, w: b.r, h: 2 }); (z.tracks = z.tracks || []).push([b.x, b.y, b.r * 0.8, z.t]); fx.shake(z, 1 + g * 2, 0.1); }
    const x = Math.round(b.x), y = Math.round(b.y), q = z.inside(x, y) ? z.tileAt(x, y) : null, end = (next) => { S.fx.powder(z, b.x, b.y); fx.bits(z, b.x, b.y, { n: 40, glyphs: '•▪▗*', colors: ['#ffffff', '#c4d1e6'], speed: 44, life: 0.7, w: b.r * 2, h: 5 }); e.ball = null; F.balls--; go(e, F.balls > 0 ? 'roll' : next); };
    if (q && q.hole) { if (b.out) {
      e.ball = null; fx.shake(z, 12, 0.5); fx.wave(z, b.x, b.y, { r: 24, t: 0.45, glyphs: '▓▒░', color: '#ffffff', thick: 4 }); z.float(x, y - 3, 'OW', '#a8d4ff', 1.2); W.log(G.pick(['The snowball rolls back down the hole and lands on him.', 'The snowball goes back down the hole and hits him on the head.']), 'c-good');
      const floor = e.maxHp * (F.horns - 1) / 6; W.damageEnemy(e, Math.max(1, Math.min(Math.round(e.maxHp * B.hurt), Math.floor(e.hp - floor) - 2)), { src: 'ball' }); if (!F || W.zone !== z) return; F.owed = (F.owed || 1) - 1; if (F.owed > 0) { F.balls = Math.max(F.balls, 1) + 1; go(e, 'roll'); return; } e.dizzy = true; F.balls = 0; go(e, 'under'); return; } } else b.out = true;
    if (!q || (q.solid === true && !q.hole) || b.t > B.life) { end('under'); return; }
    if (!z.rlCarry && !z.dying && W.screenDist(p.x - b.x, p.y - b.y) < b.r + 0.8) { RL.hurt(z, { raw: raw(g > 0.4 ? 'heavy' : 'medium'), name: 'a snowball', by: e, heavy: g > 0.4, knock: 3, from: { x: b.x, y: b.y } }); if (F && W.zone === z) end('under'); }
  }
  // a ball of snow, lit from the upper left, turning the way it goes: a seam of blue ice goes round it, and what it has picked up
  // (twigs, needles, one brown boot) goes under and comes back
  const STUCK = [[0.4, -0.35, '╲', [96, 66, 40]], [1.7, 0.45, '╱', [40, 92, 70]], [2.9, -0.1, '▀', [120, 72, 36]], [3.9, 0.55, '╲', [96, 66, 40]], [5.0, -0.55, '╱', [40, 92, 70]], [5.7, 0.15, '╳', [84, 60, 40]]];
  function ballAt(pen, x, y, r, d, a = 0) {
    const R = Math.ceil(r), J = Math.ceil(r / AS), ca = Math.cos(a), sa = Math.sin(a), w = Math.ceil(r * 1.1); for (let j = -2; j <= 2; j++) for (let i = -w; i <= w; i++) if (Math.hypot(i / w, j / 2.4) < 1) pen.put(Math.round(x + 1.5) + i, Math.round(y + r / AS) + j, NB, [0, 0, 0], [70, 88, 130]);   // its shadow
    for (let j = -J; j <= J; j++) for (let i = -R; i <= R; i++) { const nx = i / r, ny = j * AS / r, k = nx * nx + ny * ny; if (k > 1) continue; const nz = Math.sqrt(1 - k), u = nx * ca + ny * sa, v = -nx * sa + ny * ca, q = ((Math.atan2(u, nz) - d / r) % 6.2832 + 6.2832) % 6.2832;
      const l = Math.max(0, Math.min(1, 0.5 - nx * 0.38 - ny * 0.42 + nz * 0.28)), seam = Math.abs(v - Math.sin(q * 2) * 0.35) < 0.13, lump = Math.sin(q * 5) + Math.sin(v * 9) > 1.1; let c = fx.mix([92, 114, 160], [255, 255, 255], l * (lump ? 0.82 : 1)); if (seam) c = fx.mix(c, [96, 158, 220], 0.5); if (k > 0.8 && l < 0.55) c = fx.mix(c, [54, 70, 112], 0.6);
      let ch = NB, col = [120, 142, 182]; for (const [sq, sv, sc, sk] of STUCK) { if (r < 6 && sq > 4.5) break; const dq = Math.abs(Math.atan2(Math.sin(q - sq), Math.cos(q - sq))); if (dq * r < 1.3 && Math.abs(v - sv) * r < 1.1) { ch = sc; col = sk; } } pen.put(Math.round(x) + i, Math.round(y) + j, ch, col, c); }
  }
  const ROOF = {
    roll,
    mad(e, z) { if (e.sT < 0.7) return; dive(e, z); },
    under(e, z, dt) {
      const p = z.player, dx = p.x - e.ux, dy = (p.y - e.uy) * AS, d = Math.hypot(dx, dy), n = Math.min(d, UP_.run * dt); if (d > 0.3) { e.ux += dx / d * n; e.uy += dy / d * n / AS; }
      e.cr = (e.cr || 0) + n; while (e.cr > 2) { e.cr -= 2; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 11; z.crk.push({ x: Math.round(e.ux + Math.cos(a) * r), y: Math.round(e.uy - 1 + Math.sin(a) * r / AS), g: '╱╲─│'[Math.floor(Math.random() * 4)], t: z.t }); } }
      const seek = F.chase ? 0.35 : UP_.seek;
      if (Math.floor(e.sT * 3) !== e.qk) { e.qk = Math.floor(e.sT * 3); fx.shake(z, 2, 0.12); } if (!z.rlCarry && ((e.sT > seek && d < 8) || e.sT > UP_.most)) go(e, 'rise');
    },
    rise(e, z) {
      once(e, 'a', 0, () => {
        const c = onRoof(z.player.x, z.player.y + 3); e.fx = c.x; e.fy = c.y; const cells = []; for (let y = -7; y <= 7; y++) for (let x = -UP_.rx - 3; x <= UP_.rx + 3; x++) if (Math.hypot(x / (UP_.rx + 3), y / 7) < 1 && z.inside(c.x + x, c.y - 3 + y)) cells.push({ x: c.x + x, y: c.y - 3 + y });
        RL.blow(z, { cells, tell: UP_.tell, raw: raw('heavy'), name: 'the alpha coming up through the snow', by: e, heavy: true, from: c, onLand: () => {
          if (!F || !F.up) return; for (const [i, r] of [[-13, 9], [0, 10], [13, 9]]) F.bites.push([c.x + i, c.y - 3, r]); S.top.repaint(z, Object.assign({}, F.st, { bites: F.bites }));
          fx.shake(z, 12, 0.4); for (let n = 0; n < 5; n++) S.fx.powder(z, c.x - 24 + n * 12, c.y - 3 + (n % 2 ? 5 : -5)); fx.bits(z, c.x, c.y - 3, { n: 50, glyphs: '▪▗▖•*', colors: ['#ffffff', '#c4d1e6', '#dff2ff'], speed: 60, life: 0.9, up: 14, w: 40, h: 6 });
          e.look.hidden = false; e.pose = 'roar'; go(e, 'out'); fling(e, z, c); } });
      });
      const k = Math.min(1, e.sT / UP_.tell); e.ux += (e.fx - e.ux) * k; e.uy += (e.fy - e.uy) * k;
    },
    out(e, z) {
      const p = z.player; e.x = Math.round(e.fx); e.y = Math.round(e.fy); if (F.chase) { if (e.sT > 0.45) { F.chase--; dive(e, z); } return; } if (e.sT > 0.3 && !e.fired.a) e.pose = 'stand';
      if (e.dizzy) { if (e.sT < 0.1) e.stars = z.t; if (Math.floor(e.sT * 3) !== e.star) { e.star = Math.floor(e.sT * 3); z.float(e.x - 8 + (e.star % 3) * 8, e.y - 14, '*', '#ffe090', 0.7); } if (e.sT > 0.3) e.pose = 'hold'; if ((e.face || 0) >= UP_.blows || e.sT > UP_.stay) { e.dizzy = false; dive(e, z); } return; }
      once(e, 'a', UP_.first, () => arm(e, z, p.x < e.x ? 'L' : 'R', UP_.sweep));
      // and with one horn left the back of the other hand comes after it, from the other side
      const more = F.horns <= 1 ? UP_.back : 0; if (more) once(e, 'b', UP_.first + UP_.sweep + 0.3, () => arm(e, z, e.side === 'L' ? 'R' : 'L', UP_.back - 0.3));
      if (e.sT > UP_.first + UP_.sweep + more + 0.4 && e.pose !== 'hold') e.pose = 'hold';   // both hands on the edge, to hold himself up
      if ((e.face || 0) >= UP_.blows && e.sT > UP_.first + UP_.sweep + more + 0.2 || e.sT > UP_.stay + more) dive(e, z);
    },
    // the last horn: what is left of the roof lets go, with both of you on it
    slip(e, z) {
      e.pose = 'roar'; once(e, 'a', 0, () => { fx.shake(z, 14, 1.2); W.log('His last horn breaks off. He grabs the roof with both hands to hold himself up, and it all comes down.', 'c-acc'); });
      const n = Math.floor(e.sT / 0.14); if (n !== e.sl && n < 9) { e.sl = n; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + n; F.bites.push([e.fx + Math.cos(a) * n * 6, e.fy - 3 + Math.sin(a) * n * 6 / AS, 9]); } S.top.repaint(z, Object.assign({}, F.st, { bites: F.bites })); fx.bits(z, e.fx, e.fy - 3, { n: 30, glyphs: '▪▗▖•·', colors: ['#ffffff', '#c4d1e6'], speed: 50, life: 0.6, w: 20 + n * 12, h: 4 + n * 3 }); }
      if (e.sT > 1.15) { F.fin = true; F.x = e.fx; F.y = e.fy; W.goto('tw_snowcave', z.player.x, z.player.y); }
    },
  };
  function dive(e, z) { S.fx.powder(z, e.x, e.y - 3); fx.bits(z, e.x, e.y - 3, { n: 24, glyphs: '•·', colors: ['#ffffff'], speed: 26, life: 0.6, w: 36, h: 4 }); e.face = 0; e.ux = e.fx; e.uy = e.fy; e.look.hidden = true; if (F.chase) { go(e, 'under'); return; } F.balls = Math.max(F.balls || 0, 1); go(e, 'roll'); }
  // whoever was over him goes up with the snow, and comes down on what is left of the roof
  function fling(e, z, c) {
    const p = z.player; if (z.rlCarry || z.dying || Math.hypot((p.x - c.x) / (UP_.rx + 3), (p.y - c.y + 3) / 7) >= 1) return; let best = null, bs = -1e9;
    for (let n = 0; n < 24; n++) { const a = n / 24 * 6.283, x = Math.round(c.x + Math.cos(a) * 42), y = Math.round(c.y - 3 + Math.sin(a) * 42 / AS); if (!z.inside(x, y) || z.tileAt(x, y).solid || z.tileAt(x, y).hole) continue; const v = -Math.hypot(x - MID.x, (y - MID.y) * AS) * 0.2 - Math.hypot(x - p.x, (y - p.y) * AS); if (v > bs) { bs = v; best = [x, y]; } }
    if (best) RL.carry(z, { path: [best], secs: 0.7, height: 14, by: e, thud: false, view: (pen, X, Y, k) => S.tumble(pen, X, Y, k * 9), onEnd: (zz) => { S.fx.powder(zz, zz.player.x, zz.player.y); S.fx.hole(zz, zz.player.x, zz.player.y); W.status.add('down', { s: 0.4 }); } });
  }
  function topAI(e, z, dt) {
    if (W.zone !== z) return; e.stun = 0; e.sT += dt; const m = ROOF[e.st]; if (!m) throw new Error('[yeti] no move ' + e.st + ' on the roof'); m(e, z, dt); if (!F || W.zone !== z || F.fin) return;
    const on = e.st === 'out' || e.st === 'slip' || e.st === 'mad'; e.solid = on; if (!on) { e.x = e.y = 2; } F.hp = e.hp; F.x = e.fx; F.y = e.fy; if (on) { shove(e, z); dress(e, z); }
  }

  // the candle melts what you stand on: snow gives way under you in a few seconds, ice doesn't
  // how far you'd have got by the time he comes down, if you kept on as you're going
  function going(z, dt) { const p = z.player, g = z.goL = z.goL || []; if (z.rlCarry) { g.length = 0; z.going = null; return; } g.push([z.t, p.x, p.y]); while (g[0][0] < z.t - 0.4) g.shift(); const T0 = Math.max(0.2, z.t - g[0][0]), cap = (v, m) => Math.max(-m, Math.min(m, v)); z.going = { x: cap((p.x - g[0][1]) / T0 * 0.85, 26), y: cap((p.y - g[0][2]) / T0 * 0.85, 11) }; }
  // The key that hits him is the key that walks: when he backs off, one press stops at the edge and the next goes over it
  function perch(z) {
    const p = z.player, q = z.perch, up = S.isUp(z, p.x, p.y), e = z.find('yeti');
    if (F && e && q && q.up && !up && !z.rlCarry && e.st !== 'ridden' && !z.tileAt(p.x, p.y).slope && Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1 && ((p.x - q.x) * (e.x - q.x) > 0 || (p.y - q.y) * (e.y - 3 - q.y) > 0) && gapTo(e, p).d < 40 && !(q.press != null && q.press !== W._press && z.t < q.till)) {
      p.x = q.x; p.y = q.y; G.state.pos = { x: q.x, y: q.y }; W._glide = null; z.losKey = ''; if (q.press !== W._press) z.float(p.x, p.y - 2, 'the edge', '#c4d1e6', 0.5); q.press = W._press; q.till = z.t + 1.5; return;
    }
    if (!q || q.x !== p.x || q.y !== p.y || q.up !== up) z.perch = { x: p.x, y: p.y, up };
  }
  // Once he's up, the tunnels let you go only if you keep walking for most of a second: a swing or a blow doesn't put you out in the wood
  S.held = (z, side) => {
    const e = z.find('yeti'); if (!F || F.won || F.out || F.up || !e || !e.awake || z.dying) return false; const p = z.player, o = z.outT || (z.outT = { side, from: z.t, at: z.t }); if (o.side !== side || z.t - o.at > 0.2) { o.side = side; o.from = z.t; } o.at = z.t; if (z.t - o.from > 0.8) return false;
    if (side === 's') p.y = HH - 2; else if (side === 'n') p.y = 1; else if (side === 'w') p.x = 2; else p.x = HW - 3; W.logOnce('snow:mouth', 'You\'re badly hurt and he\'s still in here, but the wood is just outside if you want to leave.', 'c-warn'); return true;
  };
  S.hallFrame = (z, dt) => {
    satFrame(z); going(z, dt); perch(z); rings(z, dt); marksBehind(z); lobs(z); const p = z.player; if (z.snowClouds) { z.snowClouds = z.snowClouds.filter((c) => c.until > z.t); if (!z.rlCarry && z.snowClouds.some((c) => W.screenDist(p.x - c.x, p.y - c.y) < c.r * 0.9)) W.status.add('slowed', { s: 0.4 }); }
    const m = z.melt = z.melt || { x: p.x, y: p.y, t: 0 }; if (!F || !isSnow(z, p.x, p.y) || z.rlCarry || W.screenDist(p.x - m.x, p.y - m.y) > 7) { m.x = p.x; m.y = p.y; m.t = 0; m.look = false; return; } m.t += dt;
    if (m.t > 1.4 && !m.look) { m.look = true; const x = m.x, y = m.y; fx.add(z, { life: AT.melt, still: true, until: () => !m.look || m.x !== x || m.y !== y, draw(pen) { const k = Math.min(1, (m.t - 1.4) / (AT.melt - 1.4)); for (let j = -4; j <= 4; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i, j * AS) / 7; if (d >= 1 || !z.inside(x + i, y + j)) continue; const q = z.tileAt(x + i, y + j); if (q.up && q._bg) pen.put(x + i, y + j, d > 0.8 && (i + j) % 2 ? '·' : NB, [120, 140, 176], fx.mix(q._bg[0], [84, 100, 132], k * (1 - d * 0.6))); } } }); }
    if (m.t > AT.melt) { const x = m.x, y = m.y; m.t = 0; m.look = false; setSt(z, (st) => { const n = st.heaps.length; st.heaps = st.heaps.filter(([a, b]) => Math.abs(a - x) > 8 || Math.abs(b - y) > 3); if (st.heaps.length === n) st.trench.push([x, y, 7]); }); S.fx.powder(z, x, y); W.logOnce('snow:sink', 'The snow melts under your candle, and you drop down to the floor.', 'muted'); }
  };
})();
