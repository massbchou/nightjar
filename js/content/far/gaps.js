// GAPS YOU COME ACROSS (docs/wiki/74-far-ground.md, "The way in"): once the naga's dead, a clearing of the twilight wood sometimes has a way into a
// random area standing in it. It leads into a trip of its own (FAR.wildOffer), and the yard's job waits as it was. A gap is a dare: it is 10% to 30% harder than
// the yard's plain job and pays the dial's bonus for that without your tipping anything in, but come out without finishing the job, any way at all, and it costs you
// the fireflies that much would have cost in the yard (trip.js, `owed`). It says all of it before you go in. Rare places are as likely as anywhere (owner, 2026-12-29:
// "how do you even know to take them and is there any reason to not?", "Lets do harder and you pay a penalty if you fail ... No guarentee for a rare").
// That there are any is said by Mrs Stott, who comes over after your first finished job (hedges-yard.js), and from then on they are on the map (FAR.gapPlace). It is off the ways through the clearing and off the course's light, which goes round it.
//   theme.gap = { name, desc, sprite (5 rows of 13, ¬ for the dark inside), color(ch), bg, light, seen: line, look: line (what touching it says first), through: line }   what this theme's looks like
// Saved in G.state.far: gap ({ zone, walk, x, y, key, offer }, or { zone, walk } for none: the last clearing's roll, so a reload changes nothing), gapped (you've been through one).
(function () {
  const FAR = G.farground, W = G.world, TWL = G.twilight, NB = '\u00a0', WILD = FAR.WILD = { chance: 0.1, put: [2, 6] };   // a clearing in ten; put: how hard, in the yard's steps of 5%
  const RX = 8, UP = 5, DOWN = 2;   // the room it wants round it
  G.registerEntityKind('fargap', { layer: 2, remember: true, verb: () => 'look through it', defaults: { solid: true, footprint: true, footprintBox: true, glyph: NB, color: '#a8a4bc' },
    init(e) { const q = FAR.themes[e.theme].gap; Object.assign(e, { name: q.name, desc: q.desc, spriteAnchor: { x: 6, y: 4 }, light: { radius: 7, color: q.light, intensity: 0.9, flicker: 0.25 } }, FAR.gapArt(FAR.themes[e.theme])); },
    onBump(e) { const g = FAR.state().gap, o = g.offer, k = FAR.terms(o.put), pc = (v) => Math.round((v - 1) * 100) + '%';
      G.ui.dialog([{ who: '', text: FAR.themes[g.key].gap.look + ' ' + FAR.jobText(o) + ' This time: ' + o.mods.map((id) => FAR.mods[id].short).join(', ') + '.\n\nEverything in there is ' + pc(k.hard) + ' stronger than usual, and you bring back ' + pc(k.all) + ' more of everything. With that, the job pays ' + FAR.said(FAR.pay(o)) + '.\n\nIf you die or come out before the job\'s done, you lose ' + G.fmt(o.owed) + ' fireflies.' }], [{ label: 'go through', fn: () => into(g) }, { label: 'leave it', esc: true, fn: () => {} }]); } });
  function into(g) { const s = FAR.state(), d = G.zoneData('tw_back'); if (!FAR.start(g.key, g.offer)) return; s.gap = null; s.gapped = true; d.path = []; d.square = false; W.log(FAR.themes[g.key].gap.through, 'c-ff'); }
  const offer = (key) => { const [a, b] = WILD.put; return FAR.wildOffer(key, a + Math.floor(Math.random() * (b - a + 1))); };
  // the wood on the twilight's map once you've been told: a click takes you to the back gate, where you walk in
  FAR.gapPlace = (go) => (FAR.state().toldGaps ? { id: 'gaps', label: 'gaps in the wood', lx: 60, ly: 26, fresh: FAR.state().gapped ? null : 'new', act: go, art: { x: 66, y: 22, color: '#4a9a58', colors: { '%': '#8cc468', '¬': '#a8f070' }, rows: [' .♣%♣♣. ', '♣%♣  ♣%♣', '♣♣    ♣♣'] } } : null);
  // somewhere in the clearing, away from the two ways through it, with open ground all round and nobody standing there
  function room(z) {
    const all = []; for (let y = 9; y < z.h - 6; y++) for (let x = 14; x < z.w - 14; x += 2) { if (Math.abs(x - 71) < 13 || Math.abs(y - 28) < 7) continue; let ok = !z.entities.some((e) => Math.abs(e.x - x) <= RX && e.y >= y - UP && e.y <= y + DOWN); for (let j = -UP; j <= DOWN && ok; j++) for (let i = -RX; i <= RX; i += 2) if (z.tileSolid(x + i, y + j)) { ok = false; break; } if (ok) all.push({ x, y }); }
    return all[Math.floor(Math.random() * all.length)];
  }
  G.on('zone', (id, z) => {
    if (!window.TWILIGHT_TUNING.WOODS.includes(id)) return; const open = Object.values(FAR.themes).filter((t) => t.yard && t.gap && FAR.open(t)); if (!open.length) return;
    const s = FAR.state(), d = G.zoneData('tw_back'), walk = [d.trips || 0, d.square ? 'sq' : ''].concat(d.path || []).join(' ');
    if (!s.gap || s.gap.zone !== id || s.gap.walk !== walk) {   // a fresh clearing
      s.gap = { zone: id, walk };
      if (Math.random() < WILD.chance) { const c = room(z), key = open[Math.floor(Math.random() * open.length)].key; if (c) { Object.assign(s.gap, c, { key, offer: offer(key) }); console.log('[far] a gap in', id, JSON.stringify(s.gap)); } else console.warn('[far] no room for a gap in', id); }
    }
    const g = s.gap; if (!g.key || !FAR.themes[g.key]) return; if (!g.offer) g.offer = offer(g.key);   /* one from before 2026-12-29 */ z.spawn({ kind: 'fargap', id: 'tw_fargap', x: g.x, y: g.y, theme: g.key }); W.log(FAR.themes[g.key].gap.seen, 'c-ff');
    z.keepOff = (x, y) => Math.abs(x - g.x) <= RX && y >= g.y - UP && y <= g.y + DOWN - 1; TWL.course.relay(z);   // the course's light goes round it
  });
})();
