// The drawings on the world map's home sheet (js/scenes/worldmap.js), one per zone with a `travel` block. The sheet is
// 112 x 34 cells. land: the country round it (an ellipse sown with characters). art: the picture. lx, ly: its label.
// road: where paths to it end. To add a place: find an empty part of the sheet and add an entry; without one it still
// shows, as an `o`. docs/wiki/11-world-engine.md "World map".
(function () {
  const A = G.worldmap.art, r = String.raw;
  A.forest = { land: { cx: 55, cy: 5, rx: 27, ry: 5, tex: [['^', '#3f6a45', 0.3], ['^', '#2f5238', 0.25], ['Yt', '#4a5a3a', 0.12]] }, lx: 47, ly: 8, road: [55, 9],
    art: { x: 48, y: 1, color: '#5c9a5c', colors: { '|': '#8a6a48', '(': '#8a6a48', ')': '#8a6a48', '/': '#8a6a48', '\\': '#8a6a48', _: '#8a6a48', o: '#f0d070' }, rows: [
      r`   .@@@@@.`,
      r` .@@@@@@@@@.`,
      r`@@@@@@@@@@@@@`,
      r` '@@\\|//@@'`,
      r`     |o |`,
      r`    _/  \_`] } };
  A.village = { land: { cx: 56, cy: 17, rx: 21, ry: 4.6, tex: [['.,', '#4e5a40', 0.2], ["'", '#5e6a48', 0.08]] }, lx: 51, ly: 20, road: [56, 17],
    art: { x: 42, y: 13, color: '#b0a080', colors: { '^': '#c07a5a', '/': '#c07a5a', '\\': '#c07a5a', _: '#9a7a60', o: '#f4d35e', '>': '#d06a5a', '*': '#f4d35e' }, rows: [
      r`             |>`,
      r`   __       /^\        __       _`,
      r`  /^^\  __  |o|   _   /^^\  __ /^\ `,
      r` /____\/^^\ | |  /^\ /____\/^^\|_|`,
      r` |o  o||_o| |_|  |o| | oo ||o_||o|`,
      r`         .  * .   . *  .  * .`] } };
  A.lake = { land: { cx: 19, cy: 15, rx: 18, ry: 5.5, tex: [['~', '#4a7a9a', 0.4], ['~', '#3a5f80', 0.4], ['-', '#6a9ab0', 0.06]] }, lx: 15, ly: 21, road: [37, 16],
    art: { x: 9, y: 11, color: '#a8a08a', colors: { '~': '#6fa0c0', o: '#c8a050', '+': '#d8c890', '|': '#a8a08a' }, rows: [
      r`    +`,
      r`   / \ `,
      r`   |o|          |\ `,
      r`   | |          |_\ `,
      r`~~~~~~~~     \__|__/`,
      r`            ~~~~~~~~~`] } };
  A.meadow = { land: { cx: 92, cy: 15.5, rx: 18, ry: 5, tex: [['"', '#7a8a48', 0.22], [',;', '#6a7a40', 0.3], ['*', '#c8a850', 0.03]] }, lx: 86, ly: 19, road: [76, 16],
    art: { x: 81, y: 11, color: '#b89858', colors: { ';': '#d8b850', ',': '#a89040', '/': '#b05a48', '\\': '#b05a48', _: '#b05a48', o: '#e0c890', '~': '#c8b070' }, rows: [
      r`              ______`,
      r`   _o_       /\_____\ `,
      r`  /~|~\     /  \_____\ `,
      r`    |       | []| [] |`,
      r`;,;,|,;,;,; |___|____|`,
      r`,;,;,;,;,;,;,;,;`] } };
  A.works = { land: { cx: 80, cy: 25, rx: 11, ry: 2.6, tex: [['.', '#5a5048', 0.3]] }, lx: 73, ly: 27, road: [72, 24],
    art: { x: 73, y: 21, color: '#a88868', colors: { ')': '#8a8a90', '(': '#8a8a90', '/': '#8a6a58', o: '#ffb050', '#': '#a06048' }, rows: [
      r`  (`,
      r` ##   /|  /|  /|`,
      r` ##__/ | / | / |`,
      r` ##  |  |  |   |`,
      r` ##oo| o| o| o |`,
      r` ##__|__|__|_n_|`] } };
  A.hills = { land: { cx: 48, cy: 28.5, rx: 22, ry: 4.6, tex: [['^', '#6a6a72', 0.13], ['.', '#5a5a60', 0.2], ["'", '#6a6a72', 0.1]] }, lx: 42, ly: 32, road: [55, 25],
    art: { x: 33, y: 26, color: '#9a9aa4', colors: { '#': '#7a5a40', o: '#f0c060', w: '#d8d8d0' }, rows: [
      r`        /\ `,
      r`   /\  /  \   __    /\ `,
      r`  /  \/    \ /  \  /  \_`,
      r` /    \  #### \  \/  w  \ `,
      r`/   w  \ #o # w\  \   w  \ `] } };
  A.lookout = { lx: 17, ly: 28, road: [30, 27], art: { x: 21, y: 23, color: '#8a8a96', colors: { o: '#f0c060', '_': '#a08a6a', '/': '#a08a6a', '\\': '#a08a6a', '^': '#6a6a72' }, rows: [
      r`   __ `,
      r`  /o_\ `,
      r`  ^^^^^ `,
      r` ^^^^^^^ `] } };
  A.summit1 = { land: { cx: 100, cy: 30, rx: 12, ry: 3, tex: [['.', '#5a5a68', 0.25], ['^', '#6a6a7a', 0.1]] }, lx: 93, ly: 33, road: [87, 32],
    art: { x: 87, y: 21, color: '#8a8aa0', colors: { '*': '#e8e8f8', '.': '#c8b070', v: '#6a6ab0' }, rows: [
      r`       v`,
      r`           /\ `,
      r`          /**\ `,
      r`         /****\ `,
      r`        / *  * \/\ `,
      r`       /  ..  /*  \ `,
      r`      /     ../    \ `,
      r`     /   ...  \     \ `,
      r`    / ...      \     \ `,
      r`   /    ....    \     \ `,
      r`  / ....         \     \ `] } };
  A.twilight = { land: { cx: 101, cy: 4, rx: 10, ry: 4, tex: [['.', '#5a4a80', 0.3], ["'", '#7a5a9a', 0.15]] }, lx: 90, ly: 8, road: [94, 8],
    art: { x: 95, y: 1, color: '#d08ab0', colors: { '*': '#c8a0f0' }, rows: [
      r`   . o .`,
      r` o       o`,
      r`o    *    o`,
      r` o       o`,
      r`   ' o '`] } };
})();
