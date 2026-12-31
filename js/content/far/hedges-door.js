// THE HEDGES' WAY OUT of the yard (doors.js): the gap in the back hedge, how the hedge changes with what is in the pan, and Dibble, who used to dig here.
(function () {
  const FAR = G.farground, W = G.world, fx = W.fx, T = FAR.themes.hedges, m = (text) => ({ who: 'Dibble', text }), KEY = 'hedges';
  let cells = null;   // the hedge round the gap, once for each time you come in
  const hedge = (z) => { if (cells && cells.z === z) return cells.L; const L = []; for (let y = 0; y <= 12; y++) for (let x = 24; x <= 96; x++) if (z.tileSolid(x, y) && !z.entities.some((e) => /^gap_board/.test(e.id || '') && Math.abs(e.x - x) < 9 && y >= e.y - 3 && y <= e.y)) L.push([x, y, fx.hash(x, y, 11) + Math.max(0, Math.abs(x - 60) - 18) / 20, fx.hash(x, y, 12)]); cells = { z, L }; return L; };
  const HINTS = { collect: 'You\'ll spot the shoots by their glow. Have a look round before you cut one. It\'s loud, and things come running.', hunt: 'Look for the lights. There\'s usually more than one creature under each, and it\'s easier to get them on their own.', boss: 'I\'d start with the legs. They\'re all I\'ve ever seen of it, and the rest is too high up to reach.', rescue: 'They\'ll be tied up in web. Cut them loose and they\'ll follow you, but they stop whenever something dangerous is close, so clear the way first.' };
  FAR.door(KEY, { slot: 0, note: 'n_farhedges', pays: 'cuttings and hedge silk', noise: ['creak', 'snap', 'grrr', 'crack'],
    board: { collect: 'Cut five shoots', hunt: 'Kill three packs', boss: 'Clear the big nest', rescue: 'Rescue a gardener' },
    mouth: { name: 'the gap', desc: 'A gap in the hedge, with a path through it that goes on further than you can see.', color: ['#4a8a52', '#2a4034'], bg: ['#050a07'] },
    // it reddens, grows out over the yard, and something looks out of the gap
    wild(pen, t, L, at, z) {
      const beat = Math.floor(t * 2);
      for (const [x, y, h, q] of hedge(z)) { if (h > L * 1.05) continue; const k = Math.min(1, (L * 1.05 - h) * 3), a = [74, 138, 82], b = q < 0.4 ? [168, 58, 74] : q < 0.75 ? [118, 62, 118] : [92, 128, 60]; pen.put(x, y, '♣%&¥*♣'[Math.floor(q * 6)], fx.mix(a, b, k), fx.mix([20, 45, 29], [38, 14, 26], k)); }
      for (let x = at.x - 16; x <= at.x + 16; x++) { const inGap = Math.abs(x - at.x) <= 5; let top = 9; while (!inGap && top < 13 && z.tileSolid(x, top + 1)) top++; const len = Math.floor(fx.hash(x, 7, 3) * L * (inGap ? 2.2 : 4.4)); if (fx.hash(x, 9, 4) > 0.35 + L * 0.3) continue; for (let j = 1; j <= len; j++) pen.put(x + Math.round(Math.sin(x + j + (j === len ? beat : 0)) * 0.8), top + j, j === len ? '\'' : ')(|¦'[(x + j) % 4], fx.mix([74, 120, 70], [150, 60, 84], fx.hash(x, j, 5))); }
      for (let i = 0; i < Math.floor(L * 9); i++) { if (Math.floor(t * 1.3 + i * 2.7) % 5 === 0) continue; const x = at.x - 4 + Math.floor(fx.hash(i, 1, 6) * 8), y = 8 + Math.floor(fx.hash(i, 2, 6) * 2), c = i % 3 ? [255, 176, 80] : [255, 90, 80]; pen.put(x, y, '•', c); pen.put(x + 2, y, '•', c); pen.glow(x + 1, y, c, 0.18); }
    },
    person: { id: 'dibble', name: 'Dibble', sprite: [' _===_ ', ' (-.-) ', '/(   )\\', ' m\' \'m '], colors: { '': '#8a7a90', '=': '#e0c070', '_': '#e0c070', '.': '#f0a0b0', m: '#f0b0b8' }, desc: 'A mole in a straw hat. He\'s leaning on a spade that\'s taller than he is.',
      talk() {
        const d = G.zoneData('tw_gap'), opts = () => [{ label: 'the job', fn: () => G.ui.dialog([m(FAR.jobText(FAR.offer(KEY))), m(HINTS[FAR.offer(KEY).job])], opts()) }, { label: 'the hedges', fn: () => G.ui.dialog([m('I used to look after the roots in there. Eleven gardeners did the rest, until the naga turned up and everybody went home.'), m('It grows back differently every time, so you won\'t find it the same twice. If you see a gap like this one out in the wood, that goes to the hedges too.')], opts()) }, { label: 'goodbye', esc: true, fn: () => {} }];
        if (!d.metDibble) { d.metDibble = true; G.meet('dibble'); return G.ui.dialog([m('Oh, hello! I\'m Dibble. Sorry about the holes, I\'m still looking for my good trowel.'), m('Are you going in? I know the hedges pretty well, so ask me if you\'re not sure how to do the job.')], opts()); }
        G.ui.dialog([m(G.pick(['Hello again! I still haven\'t found the trowel.', 'You\'re back! Do you want to know anything about this one?', 'Hello! I dug up four gloves this morning, and every one of them is for the left hand.']))], opts());
      } } });
  G.registerCast({ id: 'dibble', name: 'Dibble', role: 'looked after the roots in the far hedges', line: 'Dug all those holes looking for a trowel, and is sorry about them.' });
  G.data.zones.tw_far_court.respawn = T.yard;   // the court reached through them is part of the trip
})();
