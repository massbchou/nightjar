// TWO MORE SHEETS OF OSWIN'S MAP: the deep wood (the dark forest, the swamp, the snowy forest and what lies inside each)
// and the high ground (highlands, thorns, castle). docs/wiki/60-realm-spec.md "Where it all lies"; the sheet before them is
// twilight-course.js, how a sheet is drawn js/scenes/worldmap.js (`paint` below is its hook for ground that isn't an ellipse).
//
// What a place looks like here comes from what the player has done:
//   known   seen from the lich's roof (flag twSawAll): only the edge of it, and its name; with Oswin's map a click sets a course
//   been    filled in, with a ? where something lies inside it that you haven't reached
//   inside  an inner place you have stood in: its picture
//   spread  RL.step of the place: it covers more ground, more thickly, and the ground it has just taken is drawn in its own marks
//   calm    its inner boss is dead: the same outline in quiet colours
// A place file may give RL.place({ sheet: { art, lx, ly, label } }) for a picture of its own, and `stops: [{ id, name, zone,
// x, y, lx, ly, art? }]`: more spots of the place you can travel to once you have stood in that zone.
(function () {
  const RL = G.realm, WM = G.worldmap, TWL = G.twilight, C = TWL.course, r = String.raw;
  const built = (k) => !!RL.PLACES[k], saw = () => !!G.flag('twSawAll'), known = (k) => built(k) && (saw() || RL.been(k));
  const stood = (zone) => { const m = (G.state.zoneMemory || {})[zone]; return !!(m && m.seen) || G.state.zone === zone; };
  for (const k of ['forest', 'swamp', 'snow']) TWL.HEARD[k] = saw;
  TWL.HEARD.lich = () => !!G.flag('twnagaDead');
  const nameOf = (k) => { const p = RL.PLACES[k]; return (p && p.sheet && p.sheet.label) || (p && p.name) || ''; };
  const hereIs = (k) => { const p = RL.PLACES[k]; return !!p && p.inside.includes(G.state.zone); };
  const travel = (k) => { const p = RL.PLACES[k]; return C.go(nameOf(k), p.zone, p.arrive); };

  // ---------------------------------------------------------------- the ground of the deep wood
  // each: middle, half its width and height at step 0, what it is sown with ([characters, colour, share]), and the same when calm
  const LAND = {
    forest: { cx: 24, cy: 10.5, rx: 19, ry: 8, seed: 1, boss: 'urghast', tex: [['^', '#34346e', 0.4], ['A', '#2c2858', 0.22], ['%', '#231f48', 0.3]], edge: ['^', '#6a62b0'], fresh: ['^', '#8a5ab8'], calm: [['^', '#4a6a78', 0.3], ['Y', '#5a7a68', 0.08], ['.', '#4a6a5a', 0.16]] },
    snow: { cx: 88, cy: 10.5, rx: 19, ry: 8, seed: 2, boss: 'queen', tex: [['*', '#c4d4f0', 0.16], ['.', '#8aa0cc', 0.3], ['^', '#90acd4', 0.16], ["'", '#a8bce0', 0.12]], edge: ['*', '#e8f0ff'], fresh: ['*', '#a0c8ff'], calm: [['^', '#6a9a8a', 0.18], ['.', '#8aa8b0', 0.2], [',', '#5a8a6a', 0.14]] },
    swamp: { cx: 56, cy: 26, rx: 27, ry: 6, seed: 3, boss: 'hydra', tex: [['~', '#3e7054', 0.42], ['"', '#6a8a48', 0.12], ['-', '#4a8468', 0.14]], edge: ['~', '#7ab884'], fresh: ['"', '#a0b850'], calm: [['~', '#4a7a9a', 0.24], ['"', '#6aa060', 0.18], [',', '#5a8a58', 0.12]] },
  };
  const FIRE = { cx: 71, cy: 26, rx: 10, ry: 4, seed: 4, tex: [['~', '#a84424', 0.4], ['%', '#7a2c1c', 0.24], ['^', '#e87838', 0.08]], edge: ['~', '#e06a34'], calm: [['~', '#5a7a68', 0.2], [',', '#6aa050', 0.3], ['"', '#8ab060', 0.12]] };
  const GROW = 0.13;
  // how far out a cell lies: under 1 is inside. The edge has lobes, and they are the same every time
  function out(L, x, y, k) { const dx = (x - L.cx) / (L.rx * k), dy = (y - L.cy) / (L.ry * k), a = Math.atan2(dy, dx), s = L.seed; return Math.hypot(dx, dy) / (1 + 0.07 * Math.sin(3 * a + s) + 0.05 * Math.sin(5 * a + s * 2.3) + 0.04 * Math.sin(9 * a + s * 4.1)); }
  function sow(put, speck, L, x, y, tex, more) { let q = speck(x, y, 20 + L.seed); for (const [ch, c, share] of tex) { const n = share * more; if (q < n) return put(x, y, ch, c); q -= n; } put(x, y, ' ', ''); }
  function ground(put, speck) {
    const lands = Object.keys(LAND).filter(known).map((k) => { const L = LAND[k], calm = RL.dead(L.boss), s = calm ? 0 : RL.step(k); return { L, calm, s, been: RL.been(k), rim: 0.7 / L.rx + 0.05 }; });
    for (let y = 0; y < WM.SHEET_H; y++) for (let x = 0; x < WM.SHEET_W; x++) {
      const w = speck(x, y, 12); if (w < 0.055) put(x, y, '^', w < 0.03 ? '#34346a' : '#2a2a50'); else if (w < 0.075) put(x, y, '.', '#3a3a5a');   // ordinary wood, all the way across
      let best = null, bd = 1; for (const q of lands) { const d = out(q.L, x, y, 1 + GROW * q.s); if (d < bd) { bd = d; best = q; } }
      if (!best) continue; const { L, calm, s, been, rim } = best;
      if (bd > 1 - rim) { if (speck(x, y, 9) < (calm ? 0.45 : 0.8)) put(x, y, L.edge[0], calm ? L.calm[0][1] : L.edge[1]); else put(x, y, ' ', ''); continue; }
      if (!been) { if (bd > 0.74 && speck(x, y, 9) < 0.5) sow(put, speck, L, x, y, L.tex, 1); else put(x, y, ' ', ''); continue; }   // only its edge can be seen from up there
      if (s && out(L, x, y, 1) > 1) { if (speck(x, y, 10) < 0.55) put(x, y, L.fresh[0], L.fresh[1]); else sow(put, speck, L, x, y, L.tex, 0.8); continue; }
      sow(put, speck, L, x, y, calm ? L.calm : L.tex, 1 + 0.14 * s);
    }
    if (built('fire') && RL.been('fire')) for (let y = 20; y < 32; y++) for (let x = 58; x < 84; x++) { const d = out(FIRE, x, y, 1); if (d > 1) continue; const calm = RL.dead('hydra'); if (d > 0.86 && speck(x, y, 9) < 0.8) put(x, y, FIRE.edge[0], calm ? '#7aa060' : FIRE.edge[1]); else sow(put, speck, FIRE, x, y, calm ? FIRE.calm : FIRE.tex, 1); }
    if (built('tower') && RL.dead('knights') && RL.been('forest')) for (let i = 0; i < 6; i++) put(Math.round(19 + i * 1.4), 14 - Math.round(i * 0.5), 'o', '#8aff9a');   // the six took their posts along the road
  }

  // ---------------------------------------------------------------- the pictures of the deep wood. in: what it lies inside; q: where its ? goes
  const SPOT = {
    lich: { lx: 48, ly: 14, road: [56, 15], art: { x: 51, y: 6, color: '#9a96b0', colors: { o: '#ffb060', '"': '#5a6a50', '+': '#a8a4b8' }, rows: [
      r`  _|"|_|"|_ `,
      r` |_o_   _o_|`,
      r`   |_ o _|  `,
      r`    |   |   `,
      r`    | o |   `,
      r` +  |   |  +`,
      r`"+""/___\""+`] } },
    forest: { lx: 17, ly: 17, road: [43, 13] }, snow: { lx: 81, ly: 17, road: [69, 13] }, swamp: { lx: 46, ly: 31, road: [55, 21] },
    hold: { in: 'forest', lx: 8, ly: 13, q: { x: 11, y: 10 }, art: { x: 9, y: 8, color: '#8a8698', colors: { o: '#d05050', '&': '#c8b0e0' }, rows: [
      r` _   _ .  _`,
      r`|_|_| |_|| `,
      r`|  __  __ |`,
      r`|_|oo|_&&_|.`] } },
    tower: { in: 'forest', lx: 25, ly: 14, q: { x: 30, y: 8 }, art: { x: 25, y: 3, color: '#a08078', colors: { o: '#ff5a4a', '~': '#e8e4f0', "'": '#c8c4d8', '#': '#8a5a60' }, rows: [
      r`     .~~~.   `,
      r`     ~o o~   `,
      r`    __'_'__  `,
      r`   |o|  |o|  `,
      r` [#]-|  |    `,
      r`     | o|-[#]`,
      r` [#]-|  |    `,
      r`     |  |-[#]`,
      r`    /|__|\   `] } },
    laby: { in: 'swamp', lx: 35, ly: 28, q: { x: 39, y: 24 }, art: { x: 35, y: 22, color: '#a08c60', colors: { '"': '#6a8a48', o: '#e8c060' }, rows: [
      r`   .-"""""-.   `,
      r`  /_ _____ _\  `,
      r` | |_  |  _| | `,
      r` |  _|_o_|_  | `,
      r`/__|___________\ `] } },
    fire: { in: 'swamp', lx: 64, ly: 30, q: { x: 69, y: 24 }, art: { x: 63, y: 22, color: '#5a90b8', colors: { o: '#ffd040', _: '#8a4a30', '.': '#c06038' }, rows: [
      r`  <o\  /o>  <o\  `,
      r`   \ \/ / /o>/ / `,
      r`    \  \/ / / /  `,
      r`  .__\_____/_/__.`] } },
    ice: { in: 'snow', lx: 87, ly: 13, q: { x: 90, y: 7 }, art: { x: 86, y: 3, color: '#a8d0f0', colors: { o: '#e890d8', '#': '#6a90c0' }, rows: [
      r`      /\       `,
      r`  /\  ||  /\   `,
      r`  || /oo\ ||   `,
      r` /oo\|  |/oo\  `,
      r` |  || o||  |  `,
      r` |o  |  | o |  `,
      r`/|__|_/\_|__|\ `,
      r`##############`] } },
    well: { lx: 3, ly: 31, art: { x: 5, y: 25, color: '#a89880', colors: { '~': '#6a90c0', '|': '#8a7050' }, rows: [
      r`  /^^^\ `,
      r`  | : | `,
      r` _|_:_|_`,
      r`(~~~~~~~)`,
      r` '=====' `] } },
    hill: { lx: 95, ly: 31, art: { x: 94, y: 26, color: '#6a9a58', colors: { o: '#ffd27a' }, rows: [
      r`    .-""""-.    `,
      r`  .'  "  "  '.  `,
      r` /  "   "   " \ `,
      r`/_"____[o]__"__\ `] } },
  };
  SPOT.small = SPOT.hill;
  const Q = (c) => ({ x: c.x, y: c.y, color: '#8a80a8', rows: [r` .-. `, r`( ? )`, r` '-' `] });
  function node(k, L) {
    const s = SPOT[k], own = RL.PLACES[k].sheet || {}, here = hereIs(k), n = { id: k, label: nameOf(k), lx: own.lx != null ? own.lx : s.lx, ly: own.ly != null ? own.ly : s.ly, here, road: s.road, art: own.art || s.art };
    if (RL.been(k)) n.act = here ? null : travel(k);
    else if (C.has() && window.TWILIGHT_TUNING.PLACES.includes(k)) { n.marked = C.now() === k; n.act = { label: 'course: ' + n.label, fn: () => { G.ui.switchTab('outside'); C.set(k); } }; }
    else n.heard = true;
    L.push(n); return n;
  }
  // a place's own spot and picture over ours
  const own = (k, d) => { const q = (RL.PLACES[k] || {}).sheet || {}; return Object.assign({}, d, q.lx != null ? { lx: q.lx } : {}, q.ly != null ? { ly: q.ly } : {}, q.art ? { art: q.art } : {}); };
  const stops = (k, L) => { for (const q of (RL.PLACES[k] || {}).stops || []) if (stood(q.zone) && !OURS.includes(q.zone)) { const here = G.state.zone === q.zone; L.push({ id: k + ':' + q.id, label: q.name, lx: q.lx, ly: q.ly, art: q.art, here, act: here ? null : C.go(q.name, q.zone, { x: q.x, y: q.y }) }); } };
  // a spot of ours inside a place, to go to once you've stood there: the zone's own `spawn`, or the place's stop for that zone
  const inner = (zone, label) => { const here = G.state.zone === zone, p = RL.placeOf(zone), q = ((p && p.stops) || []).find((o) => o.zone === zone), d = G.data.zones[zone]; return { here, act: here || !d || !stood(zone) ? null : C.go(label, zone, q ? { x: q.x, y: q.y } : d.spawn) }; };
  const OURS = ['tw_snowcave', 'tw_giants', 'tw_highcave', 'tw_thorn'];
  const DEEP = ['forest', 'hold', 'tower', 'swamp', 'laby', 'fire', 'snow', 'ice', 'well', 'hill', 'small'], HIGH = ['high', 'castle', 'dragon'];
  const zoneIn = (l) => (id) => l.some((k) => built(k) && RL.PLACES[k].inside.includes(id)), anyBeen = (l) => l.some((k) => built(k) && (RL.been(k) || hereIs(k)));
  RL.sheetOf = (zone) => (zoneIn(DEEP)(zone) ? 'deepwood' : zoneIn(HIGH)(zone) ? 'highground' : null);   // twilight-course.js leaves these zones to us
  const rainy = () => !G.flag('twRainStopped');
  WM.sheet({ id: 'deepwood', name: 'the deep wood', order: 3, has: zoneIn(DEEP), when: () => (saw() && Object.keys(LAND).some(built)) || anyBeen(DEEP), paint: ground,
    note: () => (C.has() ? 'The deep wood. Click a place you\'ve been to go there, or one with a name you haven\'t to set a course for it.' : 'The deep wood, as far as you know it. Click a place to go there.'),
    places() {
      const L = [], from = built('lich') && RL.been('lich'); if (from) { node('lich', L); stops('lich', L); }
      for (const k of ['forest', 'snow', 'swamp']) if (known(k)) { const n = node(k, L); if (from && RL.been(k)) n.links = ['lich']; if (RL.been(k)) stops(k, L); }
      for (const k of ['hold', 'tower', 'laby', 'fire', 'ice']) { if (!built(k)) continue; const o = SPOT[k]; if (RL.been(k)) { node(k, L); stops(k, L); } else if (built(o.in) && RL.been(o.in)) L.push({ id: k, label: '', lx: o.q.x, ly: o.q.y, art: Q(o.q) }); }
      if (stood('tw_snowcave')) L.push({ id: 'yeticave', label: 'the yeti\'s cave', ...inner('tw_snowcave', 'the yeti\'s cave'), lx: 71, ly: 14, art: { x: 73, y: 9, color: '#b8c4dc', colors: { '#': '#3a4260' }, rows: [
        r`    _.--._  `,
        r`  .'      '.`,
        r` /   .##.   \ `,
        r`/___/####\___\ `] } });
      for (const k of ['well', 'hill', 'small']) if (built(k) && RL.been(k)) { node(k, L); stops(k, L); }
      if (built('high') && (saw() || RL.been('high'))) L.push({ id: 'up', label: 'the high ground', lx: 48, ly: 4, art: { x: 46, y: 0, color: '#8a8aa4', colors: Object.assign({ o: '#ffd27a' }, rainy() ? { '(': '#a87a78', ')': '#a87a78', '-': '#a87a78' } : {}), rows: rainy() ? [
        r`     .-(-----)--.   `,
        r`  .-(---)---(----)-. `,
        r`     /\/  \ /\  \   `,
        r` ___/      V  \__\__`] : [
        r`           |^|      `,
        r`         /\|o|/\    `,
        r`    /\__/       \_  `,
        r` __/              \_`] }, act: { label: 'look at the high ground', fn: () => WM.show('highground') } });
      return L;
    } });

  // ---------------------------------------------------------------- the high ground
  const THORN = { y: 13, h: 3 };
  function heights(put, speck) {
    const up = RL.been('high'), cloud = up && stood('tw_giants'), burnt = RL.been('castle');
    for (let y = 0; y < WM.SHEET_H; y++) for (let x = 0; x < WM.SHEET_W; x++) {
      const q = speck(x, y, 31), edge = Math.round(1.6 * Math.sin(x / 9) + 1.1 * Math.sin(x / 4.3 + 2));
      const foot = 31 - Math.max(0, Math.abs(x - 56) - 34) * 0.32 + edge * 0.5;   // where the moor drops to the wood
      if (y > foot) { if (q < 0.16) put(x, y, '^', q < 0.08 ? '#34346a' : '#2a2a50'); continue; }
      if (y > foot - 1.2) { put(x, y, q < 0.5 ? '/' : '\\', '#6a6a78'); continue; }
      if (y >= THORN.y + edge * 0.5 && y < THORN.y + THORN.h + edge * 0.5) { if (burnt && Math.abs(x - 56 - edge) < 3) { if (q < 0.4) put(x, y, '.', '#8a8078'); } else if (q < 0.8) put(x, y, 'x%&~'[Math.floor(q * 5)], q < 0.03 ? '#e05060' : q < 0.4 ? '#7a4a34' : '#5a3628'); continue; }
      if (y > THORN.y && up) { if (q < 0.1) put(x, y, '"', '#5a7a58'); else if (q < 0.26) put(x, y, ',', '#4a6a50'); else if (q < 0.34) put(x, y, '.', '#6a8a70'); else if (q < 0.345) put(x, y, 'o', '#8a8a92'); }
      else if (y > THORN.y && q < 0.07) put(x, y, ',', '#4a5a50');
    }
    if (up) for (let i = 0; i < 7; i++) { const y = 31 - i, x = 56 + Math.round(3 * Math.sin(i / 1.7)); put(x, y, ':', '#a08a60'); put(x + 1, y, ':', '#a08a60'); }   // the path up from the wood
    if (cloud) for (let y = 11; y < 21; y++) { const x = 32 + Math.round(1.2 * Math.sin(y)); put(x, y, y % 2 ? '}' : '{', '#6ac060'); put(x + 1, y, y % 2 ? '{' : '}', '#4a9a48'); if (y % 3 === 0) put(x + 2, y, '~', '#8ad070'); }   // the stalk
    // the burning rain: thinner for each of the three that is dead
    if (rainy()) { const n = 3 - RL.finished(); for (let y = 0; y < 30; y++) for (let x = 0; x < WM.SHEET_W; x++) if (speck(x + (y >> 1), y, 41) < 0.035 + 0.05 * n) put(x, y, '/', ['#8a5a50', '#a86048', '#6a4a52'][(x + y) % 3]); }
  }
  const CASTLE = { x: 43, y: 1, color: '#b8b0c4', colors: { o: '#ffd27a', '>': '#d06a5a', '%': '#6a6878' }, rows: [
    r`           |>          `,
    r`      |>  /_\   |>      `,
    r`     /_\  |o|  /_\     `,
    r`  _  |o|__| |__|o|  _  `,
    r` |_|_| o  |o|  o |_|_| `,
    r` |o  |  o     o  |  o| `,
    r` | o | o  ___  o | o | `,
    r` |___|___|:::|___|___| `,
    r` %%%%%%%%%   %%%%%%%%% `,
    r`%%%%%%%%%     %%%%%%%%% `] };
  WM.sheet({ id: 'highground', name: 'the high ground', order: 4, has: zoneIn(HIGH), when: () => (saw() && built('high')) || anyBeen(HIGH), paint: heights,
    note: () => (RL.been('high') ? 'The high ground. Click a place you\'ve been to go there.' : 'The high ground, as you saw it from the lich\'s roof' + (rainy() ? ', under its cloud.' : '.')),
    places() {
      const L = [], cloud = stood('tw_giants'), up = RL.been('high'), inCastle = RL.been('castle');
      L.push({ id: 'castle', label: nameOf('castle') || 'the castle', ...own('castle', { lx: 49, ly: 11, art: CASTLE }), here: hereIs('castle'), heard: !inCastle, act: inCastle && !hereIs('castle') ? travel('castle') : null });
      if (built('dragon') && RL.been('dragon')) L.push({ id: 'dragon', label: nameOf('dragon'), here: hereIs('dragon'), act: hereIs('dragon') ? null : travel('dragon'), ...own('dragon', { lx: 74, ly: 6, art: { x: 76, y: 0, color: '#c8b070', colors: { '*': '#ff7050' }, rows: [
        r`   .-""-.   `,
        r`  / 12 7 \  `,
        r` |  *|    | `,
        r`  \  '-  /  `,
        r`   '-..-'   `] } }) });
      if (built('high')) L.push({ id: 'high', label: up ? nameOf('high') : 'the foot of the highlands', ...(up ? own('high', { lx: 49, ly: 23 }) : { lx: 44, ly: 31 }), here: hereIs('high'), heard: !up && !RL.gate('high').open, act: hereIs('high') || (!up && !RL.gate('high').open) ? null : travel('high') });   // its foot was seen from the roof, so the map takes you there the first time too
      stops('castle', L); stops('dragon', L); if (!up) return L;
      L.push({ id: 'giants', label: cloud ? 'the giants\' cloud' : '', ...(cloud ? inner('tw_giants', 'the giants\' cloud') : {}), lx: 11, ly: 9, art: { x: 6, y: 2, color: cloud ? '#e8e0f4' : '#6a6478', colors: { '/': '#c08a68', '\\': '#c08a68', '|': '#c0a888', o: '#ffd27a' }, rows: cloud ? [
        r`            ____          `,
        r`           /____\         `,
        r`     .--.  |o []|  .-.    `,
        r`  .-(    )-|____|-(   )-. `,
        r` (                       )`,
        r`  '--._.-----._.-----..-' `] : [
        r`     .--.     .-.   .-.   `,
        r`  .-(    )---(   )-(   )-.`,
        r` (                       )`,
        r`  '--._.-----._.-----..-' `] } });
      if (stood('tw_highcave')) L.push({ id: 'caves', label: 'the troll caves', ...inner('tw_highcave', 'the troll caves'), lx: 67, ly: 28, art: { x: 66, y: 23, color: '#8a8890', colors: { '#': '#3a3644', o: '#f0e0b0' }, rows: [
        r`     __..__     `,
        r`  _.'  __  '-._ `,
        r` /   .####.  _ \ `,
        r`/___/##o###\/#\_\ `] } });
      L.push({ id: 'ring', label: '', lx: 80, ly: 19, art: { x: 78, y: 19, color: '#a09cb0', rows: [r`   n   n  n  `, r` n          n`, r`   n  n   n  `] } });
      if (stood('tw_thorn')) L.push({ id: 'thorns', label: 'the thorns', ...inner('tw_thorn', 'the thorns'), lx: 84, ly: 14 });
      stops('high', L); return L;
    } });
})();
