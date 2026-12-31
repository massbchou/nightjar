// THE WAYS OUT OF THE YARD (docs/wiki/74-far-ground.md, "The way in"): one a theme, all in the weighing yard (hedges-yard.js), which makes room for each
// as it opens. Owner, 2026-12-28: "we could make this a second hub", "a new character per door is still cool".
//   FAR.door(key, { slot, board: { collect, hunt, boss, rescue: a line }, mouth: { name, desc, bg, color }, look?(pen, t, at, z), wild(pen, t, L, at, z), noise: [words], person?: { id, name, sprite, colors, desc, talk() } })
//     slot: 0 to 9, in the order of SLOTS. board: the job in ordinary words, at most 18 letters (the theme's name stands over it, 18 at most too; owner, 2026-12-28, of "THREE PACKS / KILL THEM": "too caveman"). look: drawn always; wild: how it changes by what is in the pan, L from 0 to 1
//     both draw in the way out's own strip, `at.x` 16 columns either way at most, and towards the yard: down from a back one, up from a front one
//     person.sprite: about 7 wide and 4 high; it stands on the middle of its bottom row. colors: by character, '' for the rest. G.registerCast is yours to call
//     opens: said once, in the first place you come to after it opens (hedges' has none: Mrs Stott and the map do it). note: the field note you get when you first stand there. pays: what the jobs pay, in words. stott: { ask, says() -> [bubbles] }, what Mrs Stott has to say about it, as a choice of hers
//     `at` = { x, y0, y1, dir, stand, person }: the middle of the way out, its rows, which way it leads (-1 up, 1 down), where you arrive, where its person stands
// Call it after FAR.theme and before core.js, which reads the theme's `yard` once. It is open when its theme is (FAR.open).
(function () {
  const FAR = G.farground, ACROSS = [60, 38, 82, 16, 104]; FAR.doors = {};
  FAR.SLOTS = [1, -1].flatMap((back) => ACROSS.map((x) => (back > 0 ? { x, y0: 8, y1: 10, dir: -1, stand: { x, y: 13 }, person: { x: x + 11, y: 14 } } : { x, y0: 35, y1: 37, dir: 1, stand: { x, y: 34 }, person: { x: x + 11, y: 36 } })));
  FAR.door = (key, d) => {
    const at = FAR.SLOTS[d.slot], T = FAR.themes[key]; if (!at || !T) throw new Error('[far] a door for ' + key + ': no slot ' + d.slot + ', or no such theme');
    const other = Object.values(FAR.doors).find((o) => o.slot === d.slot && o.key !== key); if (other) throw new Error('[far] ' + key + ' and ' + other.key + ' both want way out ' + d.slot);
    for (const job of Object.keys(FAR.JOBS)) if (!d.board[job] || d.board[job].length > 18 || T.name.length > 18) throw new Error('[far] ' + key + ': the sign needs a name and a line of at most 18 letters for ' + job);
    if (typeof d.wild !== 'function' || !(d.noise || []).length) throw new Error('[far] ' + key + ': a way out needs `wild` and `noise`');
    T.yard = { zone: 'tw_gap', x: at.stand.x, y: at.stand.y }; return (FAR.doors[key] = Object.assign({}, d, { key, at }));
  };
  FAR.doorsOpen = () => Object.values(FAR.doors).filter((d) => FAR.open(FAR.themes[d.key]));
  // you've stood at it. Until then the map says it's new (FAR.places in trip.js; the tab, longlog-news.js), once you know the yard at all
  FAR.stood = (key) => { const s = FAR.state(), d = FAR.doors[key], first = !(s.been = s.been || {})[key]; s.been[key] = true; if (d && d.note) G.discover(d.note); if (first && G.ui.renderTabs) G.ui.renderTabs(); };
  // what Mrs Stott pays, for the long log's page of who does what
  FAR.pays = () => { const l = FAR.doorsOpen().filter((d) => d.pays); return l.map((d) => d.pays + ' for a job' + (l.length > 1 ? ' in ' + FAR.themes[d.key].name : '')).join(', and '); };
  FAR.unseen = () => { const b = FAR.state().been || {}; return Object.keys(b).length ? FAR.doorsOpen().filter((d) => !b[d.key]) : []; };
  G.on('zone', (id) => { if (FAR.trip() || id === 'tw_gap') return; const s = FAR.state(), t = s.toldWay = s.toldWay || {}; for (const d of FAR.doorsOpen()) if (d.opens && !t[d.key]) { t[d.key] = true; if ((s.been || {})[d.key]) continue; G.world.log(d.opens, 'c-acc'); G.ui.toast('new on the world map: ' + FAR.themes[d.key].name); console.log('[far] told that', d.key, 'is open'); } });
})();
