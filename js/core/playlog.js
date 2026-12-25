// Play log: a record of what happened in a play session, for the player to export and share when
// something felt off (owner's request: "a log available for export ... it'll help with debugging player
// experience and seeing what happened"). Docs: docs/wiki/10-tech-contract.md ("play log").
//
// Records, with real time and game play time:
//   - the game's own event lines (console.log messages starting with '[area]'), all warnings and errors,
//     uncaught errors and rejected promises (with stack);
//   - every world log line (what the player read under the map), every dialog line shown (who: text),
//     tab switches, zone entries, boots and new games.
// Kept as a ring buffer (MAX entries) in localStorage under its own key, separate from the save, so it
// survives reloads without bloating saves. Exported as a text file from the options tab.
(function () {
  const KEY = 'nightjar.playlog', MAX = 3000;
  let buf = [];
  try { buf = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(buf)) buf = []; }
  catch (e) { console.warn('[playlog] stored log unreadable, starting a new one:', e.message); buf = []; }
  let dirty = false;

  const pt = () => (G.state && typeof G.state.playTime === 'number' ? Math.floor(G.state.playTime) : 0);
  function add(kind, msg) {
    buf.push([Date.now(), pt(), kind, String(msg).slice(0, 600)]);
    if (buf.length > MAX) buf.splice(0, buf.length - MAX);
    dirty = true;
  }
  function flush() {
    if (!dirty) return;
    try { localStorage.setItem(KEY, JSON.stringify(buf)); dirty = false; }
    catch (e) { buf.splice(0, Math.floor(buf.length / 2)); console.warn('[playlog] storage full, dropped the oldest half:', e.message); }
  }
  G.playlog = { add, flush, entries: () => buf.slice(), clear: () => { buf = []; dirty = true; flush(); } };

  // console: game event lines ('[area] ...'), every warning and error
  const fmt = (args) => args.map((a) => (a instanceof Error ? a.stack || a.message : typeof a === 'object' ? (() => { try { return JSON.stringify(a); } catch (e) { return String(a); } })() : String(a))).join(' ');
  for (const [name, kind] of [['log', 'game'], ['warn', 'WARN'], ['error', 'ERROR']]) {
    const orig = console[name].bind(console);
    console[name] = (...args) => {
      orig(...args);
      if (name !== 'log' || (typeof args[0] === 'string' && args[0].startsWith('['))) add(kind, fmt(args));
    };
  }
  window.addEventListener('error', (ev) => add('ERROR', (ev.error && ev.error.stack) || ev.message + ' at ' + ev.filename + ':' + ev.lineno));
  window.addEventListener('unhandledrejection', (ev) => add('ERROR', 'unhandled rejection: ' + ((ev.reason && ev.reason.stack) || ev.reason)));

  // player-facing events, hooked once every module has loaded
  window.addEventListener('DOMContentLoaded', () => {
    if (G.world && G.world.log) {
      const wl = G.world.log;
      G.world.log = (msg, cls) => { add('world', msg); return wl(msg, cls); };
    }
    if (G.ui && G.ui.dialog) {
      const dl = G.ui.dialog;
      G.ui.dialog = (lines, choices, onDone) => {
        for (const l of lines || []) add('dialog', typeof l === 'string' ? l : (l.who ? l.who + ': ' : '') + (l.text || ''));
        if (choices && choices.length) add('dialog', 'choices: ' + choices.map((c) => (typeof c.label === 'function' ? c.label() : c.label)).join(' | '));
        return dl(lines, choices, onDone);
      };
    }
    G.on('tab', (id) => add('tab', id));
    G.on('zone', (id) => add('zone', id));
    G.on('boot', () => add('boot', 'game loaded'));
    G.on('reset', () => add('boot', '--- new game ---'));
  });
  setInterval(flush, 10000);
  window.addEventListener('beforeunload', flush);

  // The exported text: a header with the game's state, then one line per entry.
  G.playlog.text = () => {
    flush();
    const s = G.state || {}, st = G.stats ? G.stats() : {};
    const flags = Object.keys(s.flags || {}).filter((f) => s.flags[f] && typeof s.flags[f] !== 'object');
    const head = [
      'NIGHTJAR play log, exported ' + new Date().toISOString(),
      'play time ' + pt() + ' s | fireflies ' + Math.floor(s.fireflies || 0) + ' (caught ' + Math.floor(s.totalCaught || 0) + ') | hp ' + Math.ceil(s.hp || 0) + '/' + st.maxHp + ' | atk ' + st.atk + ' def ' + st.def + ' light ' + st.light,
      'where: tab ' + s.tab + (G.world && G.world.zone ? ', zone ' + G.world.zone.id + ' at ' + G.world.zone.player.x + ',' + G.world.zone.player.y : ''),
      'equipped: ' + JSON.stringify(s.equip || {}),
      'flags (' + flags.length + '): ' + flags.join(' '),
      '',
    ];
    const pad = (n) => String(n).padStart(6);
    const lines = buf.map(([t, p, k, m]) => new Date(t).toISOString().slice(5, 19).replace('T', ' ') + ' ' + pad(p) + 's ' + k.padEnd(6) + ' ' + m);
    return head.concat(lines).join('\n');
  };
  G.playlog.download = () => {
    const blob = new Blob([G.playlog.text()], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nightjar-log-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.txt';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    console.log('[playlog] exported', buf.length, 'entries');
  };
})();
