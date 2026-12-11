// Which music plays when. Engine: js/core/music.js. Agent docs: docs/wiki/16-music.md. The owner's list: MUSIC.md.
//
// Every place, boss, menu and shop names its own music (owner, 2026-12-09: "the music player looks at the place
// name, tied to the location, so new areas are easy; phases change it"). A music name is the file
// audio/music/<name>.mp3 (or .ogg), dropped in with no code; a name with no file is skipped quietly.
//   zone def    music: 'name' | ['own', 'fallback', ...] | (z) => either   default: its in-game name (G.music.slug)
//               musicFade: seconds for the crossfade into it                 default: 2
//               at run time (a phase): G.music.setZone('name' | [...], fade) sets G.world.zone.music / musicFade
//   enemy def   music / musicFade, for a boss fight                           default: 'boss-' + its name
//   tab def     music, for a menu tab                                         default: its label's name
//   shop def    music                                                        default: 'shop-' + its id
// What plays, first match wins (each name's '-day' version is tried first after dawn; then 'outside' for places):
//   1. the attic tab ('attic')  2. the finale tab ('finale')   (no file: silence)
//   3. a shop open: its music, then 'shop'           4. a menu tab: its music     (no file: keep the place's music)
//   5. a boss fight, outside: the boss's music, then 'boss'   6. any fight, and 8 s after: 'battle'
//   7. the place: the zone's music, then 'outside'
// To credit a track, add it to CREDITS (shown in the options tab while it plays).
(function () {
  const M = G.music;
  const BATTLE_LINGER = 8;   // seconds battle music keeps going after a fight, so it doesn't flicker between blows
  // music name -> 'Title, by Someone (licence)'
  const CREDITS = {};

  const dawn = () => G.flag('dawn');
  const zone = () => G.world && G.world.zone;
  const outside = () => G.state.tab === 'outside';
  const day = (names) => [].concat(...names.map((n) => (dawn() ? [n + '-day', n] : [n])));
  const titled = (names) => { for (const n of names) { M.slot(n); if (CREDITS[n]) M.tracks[n].title = CREDITS[n]; } return names; };

  // the zone's own music names: what a phase set on the live zone, else its def's `music`, else its in-game name
  M.zoneMusic = (z) => {
    if (!z) return [];
    if (z.music) return M.names(z.music, z);
    if (z.def && z.def.music) return M.names(z.def.music, z);
    return [M.slug(z.def ? z.def.name : z.name)].filter(Boolean);
  };
  const zoneFade = (z) => (z && (z.musicFade || (z.def && z.def.musicFade))) || null;

  // the boss up and fighting here, if any
  function bossUp() {
    const z = zone(); if (!z) return null;
    return z.entities.find((e) => e.boss && !e.dead && (e.engaged || G.inCombat)) || null;
  }
  const bossDef = (b) => (b && G.data.enemies[b.enemy]) || {};
  let lastFight = -1e9;
  const fighting = () => { if (G.inCombat) lastFight = Date.now(); return Date.now() - lastFight < BATTLE_LINGER * 1000; };
  const tabDef = () => G.ui.tabs[G.state.tab] || {};
  const tabName = () => { const t = tabDef(); return t.music ? M.names(t.music) : [M.slug(typeof t.label === 'function' ? t.label() : t.label || t.id)]; };

  let last = ['outside'], lastFade = null;   // the last place's music: menus and shops with no file keep it

  M.rule({ id: 'attic', when: () => G.state.tab === 'jar', track: () => titled(day(['attic'])), fallthrough: false });
  M.rule({ id: 'finale', when: () => G.state.tab === 'inside', track: () => titled(['finale']), fallthrough: false });
  M.rule({ id: 'shop', when: () => { if (G.shopOpen && !G.ui.dialogOpen()) G.shopOpen = null; return !!G.shopOpen; },
    track: () => { const sh = G.data.shops[G.shopOpen] || {}; return titled(day(sh.music ? M.names(sh.music) : ['shop-' + M.slug(G.shopOpen)]).concat(day(['shop']))); } });
  M.rule({ id: 'menu', when: () => !outside(), track: () => titled(day(tabName())) });
  M.rule({ id: 'boss', when: () => outside() && !!bossUp(),
    track: () => { const d = bossDef(bossUp()); return titled(day(d.music ? M.names(d.music) : ['boss-' + M.slug(d.name || bossUp().name)]).concat(day(['boss']))); },
    fade: () => bossDef(bossUp()).musicFade });
  M.rule({ id: 'battle', when: () => outside() && fighting(), track: () => titled(day(['battle'])) });
  M.rule({ id: 'place', when: () => true,
    track: () => { if (outside()) { last = titled(day(M.zoneMusic(zone())).concat(day(['outside']))); lastFade = zoneFade(zone()); } return last; },
    fade: () => lastFade });
})();
