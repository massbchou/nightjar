// THINGS THAT BELONG TO NO ONE PLACE: the naga's cast skin (the way into the lich's tower) and the five things the lord of
// the castle has lost. docs/wiki/60-realm-spec.md "What shuts each place" and "What he lost". The places give the lord's
// things out themselves (`G.give('lordcoat')` or RL.loose), and the castle takes them; here are the items and the notes.
(function () {
  const W = G.world, RL = G.realm, TWL = G.twilight, A = (s) => s.replace(/^\n/, '').replace(/\n$/, ''), r = String.raw;

  // ---------------------------------------------------------------- the naga's cast skin
  // It hangs over the court's north wall from the naga's death on. An old save finds it on the next visit, called back or
  // not. AT is well clear of MID.x + 46, where the naga comes over the wall in a rematch (twilight-naga.js `comeOver`).
  const MID = TWL.naga.MID, AT = { x: MID.x - 12, y: 4 }, court = () => G.zoneData('tw_court');
  G.registerItem({ id: 'nagaskin', name: 'the naga\'s cast skin', color: '#8ab898', desc: 'The skin of the whole naga, jaw and all, rolled up. There\'s a hard ring in it every foot or so, about as far apart as the rungs of a ladder.',
    meta: { cat: 'keepsakes', art: A(r`
     .--------.
   .' .------. '.
  / .' .--. '. \ \
  | | ( () ) | | |
  \ '. '--' .' / /
   '. '----' .' /
  (o_o)-------'`) } });
  G.registerNote({ id: 'n_nagaskin', cat: 'things', title: 'the naga\'s cast skin', text: 'It was hanging over the north wall of the court, where the naga must have pulled itself out of it. It\'s as long as a tower is high, and there are rings in it all the way up.' });
  const SKIN = [
    ' (=======) ',
    ' (=======) ',
    '  (=======)',
    '  (=======)',
    ' (=======) ',
    '(=======)  ',
    ' \\ o   o / ',
    '  \\_v_v_/  '];
  const skinOut = () => !!G.flag('twnagaDead') && !court().skin && !G.has('nagaskin');
  function hang(z) {
    if (!skinOut() || z.find('tw_nagaskin') || G.rematch.called('naga')) return;   // not in the middle of a fight
    z.spawn({ kind: 'thing', id: 'tw_nagaskin', x: AT.x, y: AT.y, solid: true, name: 'the naga\'s cast skin', glyph: '=', color: '#8ab898', sprite: SKIN, spriteAnchor: { x: 5, y: 4 }, spriteBg: '#1c2a22', footprint: true, spriteColor: (c) => (c === 'o' ? '#d8e0a0' : c === '=' ? '#6a9a7c' : null),
      verb: () => 'pull it down', desc: 'The naga\'s empty skin, hanging over the wall by its middle. The jaw is on this side, and the rest goes down the other.',
      onBump(e) { court().skin = true; z.remove(e); G.give('nagaskin'); G.discover('n_nagaskin'); if (W.fx.bits) W.fx.bits(z, AT.x, AT.y, { n: 24, glyphs: '°·,', colors: ['#8ab898', '#c8b060'], speed: 20, life: 0.9, up: 4 }); W.log('You pull, and it comes over the wall a ring at a time, until there\'s a heap of it as high as your waist. When you roll it up it\'s quite small.', 'c-acc'); console.log('[realm] the naga\'s skin taken'); } });
    W.log('Something long and empty is hanging over the north wall.', 'c-ff');
  }
  G.on('zone', (id, z) => { if (id === 'tw_court') hang(z || W.zone); });
  // the first time, it is there once the naga's body has gone to scales
  let left = 0; G.on('kill', (e) => { if (e && e.enemy === 'twnaga') left = 5; });
  G.on('frame', (dt) => { if (left > 0 && (left -= dt) <= 0 && W.zone && W.zone.id === 'tw_court') hang(W.zone); });
  RL.skin = { AT, out: skinOut };

  // ---------------------------------------------------------------- what the lord of the castle has lost
  const LORD = RL.LORD = ['lordcoat', 'lordslipper', 'lordslipper2', 'lordwool', 'lordsash'];
  const lost = (id, name, color, desc, art) => G.registerItem({ id, name, color, desc, meta: { cat: 'keepsakes', art: A(art) } });
  lost('lordcoat', 'a very good overcoat', '#8a94c0', 'An overcoat with a castle on every button. There\'s a shoehorn in one pocket and a handful of white pebbles in the other.', r`
     __.--.__
   /'  \  /  '\
  / /|  \/  |\ \
 /_/ |  o|  | \_\
     |  o|  |
     |  o|  |
     |   |  |
     '---'--'`);
  lost('lordslipper', 'a left slipper', '#c05a5a', 'A left slipper in red felt, full of brick dust, with a small castle sewn on the toe.', r`
   ____
  /    \__
 |  ..    '--.
 |  ''   |^|  \
 '-.__________/`);
  lost('lordslipper2', 'a right slipper', '#c05a5a', 'A right slipper in red felt, with a small castle sewn on the toe. It has been in the ice so long that it\'s flat.', r`
         ____
      __/    \
  .--'    ..  |
 /  |^|   ''  |
 \__________.-'`);
  lost('lordwool', 'a ball of blue wool', '#6a8ae0', 'A big ball of blue wool that used to be a dressing gown. One of the pockets is still on the end of it.', r`
     .-"""-.
   .'/ / \ \'.
  / / /   \ \ \
  | \ \   / / |
  \  \ '-' /  /___
   '._'---'_.'  |_|
      '''''`);
  lost('lordsash', 'the sash of a dressing gown', '#6a8ae0', 'A blue sash with a tassel at each end, and a hole in the middle where a rose grew through it.', r`
  _              _
 (_)--.      .--(_)
  |||  \ (@) /  |||
  |||  .'---'.  |||
      /  / \  \
     /__/   \__\ `);
  // one note for all five, that fills in
  const got = () => LORD.filter((id) => G.has(id) || (G.state.everHad || {})[id]);
  const LINE = { lordcoat: 'an overcoat with castles on the buttons', lordslipper: 'a left slipper with a castle on the toe', lordslipper2: 'a right slipper with a castle on the toe', lordwool: 'most of a blue dressing gown, as wool', lordsash: 'the sash off a blue dressing gown' };
  G.registerNote({ id: 'n_lordthings', cat: 'things', title: 'somebody\'s clothes', get text() { const l = got().map((id) => LINE[id]); return 'Somebody has been losing their clothes, one at a time, all over the realm. Found so far: ' + (l.join(', ') || 'nothing') + '.' + (l.length === LORD.length ? ' That would be everything except their pyjamas.' : ''); } });
  G.on('item', (id, q) => { if (q > 0 && LORD.includes(id)) G.discover('n_lordthings'); });
})();
