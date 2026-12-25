// What the lantern works is from outside: its building, door and chimney in the village, the pointer to it and its field note.
// (The evening lamp on the peak, old saves' too: works-iron-world.js.) Gate: Old Gulp, the frog at the bottom of the well (the owner's call,
// 2026-12-07); every route past the well beats him, so the gate can't lock the works. Logs: '[works]'.
(function () {
  const W = G.world, H = window.HALL_CORE;
  const open = () => !!G.flag('gulpDead'), been = () => !!(G.state && G.state.hall);
  const busy = () => been() && H.count(G.state.hall, 'bench') > 0;
  const OUT = { x: 158, y: 57 };   // the door cell in the village (a gap in the front wall); you come out one step south
  const V = G.data.zones.village;
  V.entries.works = { x: OUT.x, y: OUT.y + 1 };
  V.entities.push(
    { kind: 'thing', id: 'works_building', x: OUT.x - 3, y: OUT.y - 3, glyph: '▐', color: '#6a4a3a', name: 'the lantern works', verb: null,
      desc: () => (busy() ? 'The old lantern works, with a light in every window.' : 'The old lantern works: a long brick building with a tall chimney and soot round every window.'),
      sprite: ['    ▐█▌        ', '▄▄▄▄███▄▄▄▄▄▄▄▄', '█▒▒█▒▒█▒▒█▒▒█▒█', '███████ ███████'], spriteAnchor: { x: 4, y: 0 }, footprint: true,
      spriteColor: (ch) => (ch === '▒' ? (busy() ? '#ffb050' : '#2a2a3a') : null) },
    { kind: 'exit', id: 'to_works', x: OUT.x, y: OUT.y, glyph: '+', color: '#b07a40', name: 'the works door', to: G.hall.ZID, at: 'door',
      desc: () => (open() ? 'The door of the old lantern works, with a note pinned to it.' : 'The door of the old lantern works, with a chain through the handles.'),
      requires: open, lockedText: 'The door of the old lantern works is chained shut. A notice on it says: "CLOSED UNTIL THE MORNING. - A. TOLL, MAYOR"' },
    { kind: 'thing', id: 'works_chimney', x: OUT.x - 2, y: OUT.y - 3, hidden: true, solid: false, verb: null, name: 'the works chimney',
      light: { radius: 8, color: '#ff9a4a', intensity: 1, flicker: 0.2 }, when: busy },
  );
  // a pointer the first time you're back in the village once it opens (state-based, so old saves get it too)
  G.on('zone', (id) => {
    if (id !== 'village' || !open() || been() || G.flag('worksPointed')) return;
    G.setFlag('worksPointed');
    W.hint('Someone has pinned a note to the door of the old lantern works, the long brick building east of the apothecary.');
  });
  G.registerNote({ id: 'n_works', cat: 'places', title: 'the lantern works',
    text: () => 'The old lantern works, the long brick building east of the apothecary. It had been shut since the night began, until you let yourself in.\n\n'
      + 'Glowcap beds feed the hives, hives make **wax**, and a chandler\'s bench turns the wax into **candles**. Where you put each of them matters, and moving them is free. Ida sells whatever the works doesn\'t need for {ff|fireflies}.\n\n'
      + 'A hatch in the middle of the floor goes down to the old waterworks. A lamp post lit down there sends sand, brass or charcoal up for as long as the works can spare it candles.' });

})();
