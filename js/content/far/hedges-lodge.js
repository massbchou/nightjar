// MRS STOTT'S HOUSE (tw_lodge): the inside of the house in the weighing yard (hedges-yard.js, which owns its door, FAR.LODGE). Owner, 2026-12-28: "you can't go
// in which is a shame. Could stick a thing to get in there". Nothing here is needed for a trip:
//   the stove and its chairs   a cup of tea: full health
//   the job book               the jobs you've finished, by place (G.state.far.book[theme][job], counted from 2026-12-28; far.n is every trip)
//   the frames                 a picture of each lasting prize from the rare places (prizes.js), once you've had it; the empty ones say there is more to find
(function () {
  const FAR = G.farground, W = G.world, NB = '\u00a0', LODGE = FAR.LODGE, ZW = 75, ZH = 20, DOOR = [36, 37, 38];
  LODGE.in = { x: 37, y: 16 };
  const map = () => Array.from({ length: ZH }, (_, y) => Array.from({ length: ZW }, (_, x) => {
    if (y === ZH - 2 && DOOR.includes(x)) return '_'; if (y < 6 || y > ZH - 3 || x < 3 || x > ZW - 4) return '#';
    return ((x - 37) / 15) ** 2 + ((y - 12) / 3.2) ** 2 <= 1 ? 'r' : '_'; }).join(''));
  const thing = (id, x, y, sprite, color, o) => Object.assign({ kind: 'thing', id: 'lodge_' + id, x, y, glyph: NB, color, sprite: sprite.map((r) => r.replace(/¬/g, NB)), spriteAnchor: { x: 0, y: sprite.length - 1 }, solid: true, remember: true, footprint: true, footprintBox: true }, o);
  const tea = { verb: () => 'have a cup of tea', onBump: () => { G.heal(9999); W.log('You sit by the stove with a cup of tea until you\'re back to full health.', 'c-good'); } };
  const WOOD = '#3a2a1c', JOBS = { boss: 'the big nest', hunt: 'marked packs', collect: 'wild shoots', rescue: 'the lost gardener' };
  const PICTURES = [
    ['farbox', ['  ____ ', ' /___/|'], '#c89860'],   // the far cellars' (cellars-rares-more.js)
    ['farapple', ['  _,_  ', ' (___) '], '#ffd860'], ['farthread', [' .~~~. ', ' \'~~~\' '], '#e8e4f0'], ['fartwin', ['  \\ /  ', '   Y   '], '#8cd878'],
    ['fariron', ['  ___  ', ' /_*_\\ '], '#a8c0e8'], ['farwhistle', ['  __   ', ' (__)= '], '#e8c060'], ['farsand', ['  \\:/  ', '  /:\\  '], '#f0dca0'], ['farshoes', [' _  _  ', ' L_ L_ '], '#e8a0c0']];
  const had = (id) => !!(G.state.everHad || {})[id] || G.has(id);
  const picture = ([id, rows, color], k) => { const own = had(id), l = own ? rows : ['       ', '       '], name = G.item(id).name;
    const n = PICTURES.length, step = Math.min(10, Math.floor(68 / n));   /* side by side along the back wall, closer together the more there are (8 fit) */ return thing('pic' + k, 37 - ((step * (n - 1) + 9) >> 1) + k * step, 5, ['.-------.', '|' + l[0].replace(/ /g, '█') + '|', '|' + l[1].replace(/ /g, '█') + '|', '\'-------\''], color, { spriteColor: (c, x, y) => (c === '█' ? (own ? '#1e2a30' : '#14100d') : x === 0 || x === 8 || y === 0 || y === 3 ? '#b08a5a' : color), spriteBg: () => (own ? '#1e2a30' : '#14100d'), spriteWhole: true, verb: () => 'look at it', onBump: (e) => W.log(e.desc, 'c-acc'),
      name: own ? 'a picture of ' + name : 'an empty frame', desc: own ? 'Mrs Stott painted ' + name + ' from memory, so it\'s about twice the size it should be.' : 'An empty picture frame. Mrs Stott paints the special things you bring back from the rare places, but she hasn\'t seen this one yet.' }); };
  function book() {
    const s = FAR.state(), rows = []; let n = 0; for (const [key, b] of Object.entries(s.book || {})) if (FAR.themes[key]) { rows.push('', FAR.themes[key].name); for (const j in JOBS) if (b[j]) { n += b[j]; rows.push('  ' + (FAR.themes[key].book || JOBS)[j] + ': ' + b[j]); } }
    if (n && s.n > n) rows.push('', 'from before she kept a list: ' + (s.n - n));
    G.ui.dialog([{ who: 'the job book', text: s.n ? 'Jobs you\'ve finished: ' + s.n + rows.map((l) => '\n' + l).join('') : 'Your name is at the top of a new page, but you haven\'t finished a job yet.' }], [{ label: 'close it', esc: true, fn: () => {} }]);
  }
  G.registerZone(Object.assign({}, G.twilight.LIGHT, {
    id: 'tw_lodge', name: 'Mrs Stott\'s house', scale: 3, thick: [3, 6], ambient: 0.85, ambientColor: '#d8a878', map: map(), spawn: LODGE.in, entries: { door: LODGE.in }, respawn: { zone: 'tw_gap', x: LODGE.door[0] + 1, y: LODGE.y },
    legend: {
      '#': { tile: '^', solid: true, glyphs: '|' + NB + NB, color: ['#4a382c'], bg: ['#2a1e16'], name: 'a wall', desc: 'A wooden wall.' },
      _: { tile: '_', glyphs: NB + '_' + NB + NB, color: ['#33271c'], bg: ['#17110c'], name: 'floorboards', desc: 'Wooden floorboards, swept clean.' },
      r: { tile: '_', glyph: '"', color: ['#9a4a4a', '#8a4040'], bg: ['#2a1416'], name: 'a rug', desc: 'A red rug.' },
    },
    entities: [
      ...DOOR.map((x, k) => ({ kind: 'exit', id: 'lodge_out' + k, x, y: ZH - 2, to: 'tw_gap', at: 'lodge', glyph: '+', color: '#b08a5a', name: 'the door to the yard' })),
      thing('stove', 6, 10, ['    ||     ', ' ___||_(_)=', '|¬¬.---.¬¬|', '|¬¬|*^*|¬¬|', '|__\'---\'__|'], '#8a8a98', Object.assign({ name: 'the stove', desc: 'A black iron stove with a kettle on it.', spriteColor: (c) => (c === '*' || c === '^' ? '#ffb050' : c === '(' || c === ')' || c === '=' ? '#d8b060' : null), spriteBg: (c, x, y) => (y < 2 ? null : '*^'.includes(c) ? '#5a2410' : '#1c1c22'), light: { radius: 12, color: '#ffa860', intensity: 1, flicker: 0.25 } }, tea)),
      ...[[7, 'a'], [19, 'b']].map(([x, k]) => thing('chair' + k, x, 15, [' .---. ', '(|¬¬¬|)', '(|___|)'], '#c88a5a', Object.assign({ name: 'an armchair', desc: 'An armchair with a cushion on it, and a label that says how much it weighs.', spriteBg: (c) => (c === ' ' ? null : '#3a2018') }, tea))),
      thing('table', 14, 15, ['.__.', '|_u|'], '#b08a5a', { name: 'a small table', desc: 'A small table with a cup and a plate of biscuits on it.', spriteBg: () => WOOD }),
      thing('desk', 54, 10, ['   ___    ______  ', '  |___|  /__|__/  ', '.================.', '|¬[¬¬]¬|¬¬|¬[¬¬]¬|', '|______|__|______|'], '#b08a5a', { name: 'the job book', desc: 'Mrs Stott writes down every job you finish in here.', verb: () => 'read it', onBump: book, spriteColor: (c, x, y) => (y < 2 ? '#e8dcb8' : null), spriteBg: (c, x, y) => (y < 2 ? null : WOOD), light: { radius: 6, color: '#ffc880', intensity: 0.8, flicker: 0.05 } }),
      thing('lamp', 66, 15, [' .-. ', ' |•| ', ' |_| ', '/___\\'], '#a8a4bc', { name: 'a beetle lamp', desc: 'A lamp with a gloaming beetle asleep in it.', spriteColor: (c) => (c === '•' ? '#8ab8ff' : null), light: { radius: 8, color: '#8ab8ff', intensity: 0.9, flicker: 0.1 } }),
    ],
    onEnter(z) { PICTURES.forEach((p, k) => z.spawn(picture(p, k))); },
  }));
})();
