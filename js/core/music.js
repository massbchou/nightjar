// Music: background tracks from audio/music/, chosen by where the player is, crossfaded on change.
// Music NAMES: a place, boss, menu or shop says what it plays by name (zone def `music`, enemy def `music`, tab def
// `music`, shop def `music`; each defaults to its in-game name, see G.music.slug). A name is the file
// audio/music/<name>.mp3 (or .ogg); a name with no file is skipped quietly. Phases change it at run time: set
// `G.world.zone.music` (G.music.setZone). `musicFade` (seconds) on a zone or enemy def sets that crossfade's speed.
// Agent docs: docs/wiki/16-music.md (how to add a track, publishing rules). Tracks and the rules that pick them are
// registered in js/content/music-tracks.js:
//   G.music.track({ id, files: ['audio/music/<name>.mp3', 'audio/music/<name>.ogg'], title, credit, volume })
//   G.music.rule({ id, when: () => bool, track: 'id' })   first matching rule wins; no match = silence
//   `track` may also be a function returning a list of ids, tried in order: the first whose file loads plays.
//   A track with `optional: true` (the drop-in slots) may have no file at all: that is quietly skipped, not an error.
//   If none of a matching rule's tracks can play, the next rule decides, unless the rule says `fallthrough: false`.
// Settings are per browser, not per save (localStorage 'nightjar.music': { on, volume 0..1 }): wiping a game keeps them.
// Browsers refuse sound until the page has had a click or key press, so nothing plays before the first one.
// Plays with <audio> elements (not fetch/Web Audio), so it also works from file:// in the exported zip.
(function () {
  const KEY = 'nightjar.music';
  const FADE = 2.0;   // seconds for a crossfade
  const M = G.music = { tracks: {}, rules: [], current: null, unlocked: false, failed: {} };
  // an in-game name as a music name: "Pell's bakery" -> 'pells-bakery', "the whispering wood" -> 'whispering-wood'
  M.slug = (name) => String(name || '').toLowerCase().replace(/^the\s+/, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  // a music name's track, made on first use: audio/music/<name>.mp3, then .ogg; optional (no file = skip quietly)
  M.slot = (name) => {
    if (!M.tracks[name]) {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error('[music] a music name may only use a-z, 0-9 and -: ' + JSON.stringify(name));
      M.tracks[name] = { id: name, files: ['audio/music/' + name + '.mp3', 'audio/music/' + name + '.ogg'], title: name, credit: '', volume: 1, optional: true };
    }
    return name;
  };
  // a music spec (a name, a list of names in order of preference, or a function returning either) as a list of names
  M.names = (spec, arg) => {
    const v = typeof spec === 'function' ? spec(arg) : spec;
    return [].concat(v || []).filter(Boolean);
  };
  M.DEFAULT_FADE = FADE;

  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { console.error('[music] settings unreadable, using defaults', e); }
    // default: on with a mouse and keyboard, off on phones and tablets (music in a pocket is unwelcome)
    // a phone or tablet: its main pointer is a finger (a touchscreen laptop still has a fine pointer, so it gets music)
    const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    const on = s && typeof s.on === 'boolean' ? s.on : !touch;
    const volume = s && typeof s.volume === 'number' ? Math.max(0, Math.min(1, s.volume)) : 0.5;
    return { on, volume };
  }
  M.settings = load();
  function saveSettings() { localStorage.setItem(KEY, JSON.stringify(M.settings)); }

  M.track = (t) => {
    if (!t || !t.id || !Array.isArray(t.files) || !t.files.length) throw new Error('[music] a track needs an id and files: ' + JSON.stringify(t));
    if (M.tracks[t.id]) throw new Error('[music] track registered twice: ' + t.id);
    M.tracks[t.id] = Object.assign({ volume: 1, title: t.id, credit: '', optional: false }, t);
  };
  M.rule = (r) => {
    if (!r || typeof r.when !== 'function' || !r.track) throw new Error('[music] a rule needs when() and track: ' + JSON.stringify(r));
    M.rules.push(r);
  };

  // the track that should be playing now (null: silence). A broken rule is logged once, not every tick.
  const warned = {};
  const warnOnce = (k, ...a) => { if (!warned[k]) { warned[k] = 1; console.error(...a); } };
  // M.wantFade: the crossfade (seconds) for the change to what M.want() returned (the rule's `fade`, else the default)
  M.wantFade = FADE;
  M.want = () => {
    for (const r of M.rules) {
      const name = r.id || String(r.track);
      let hit = false, ids = null, fade = null;
      try { hit = !!r.when(); if (hit) { ids = M.names(r.track); fade = typeof r.fade === 'function' ? r.fade() : r.fade; } }
      catch (e) { warnOnce('t:' + name, '[music] rule', name, 'threw', e); continue; }
      if (!hit) continue;
      for (const id of ids) {
        try { M.slot(id); } catch (e) { warnOnce('u:' + name + id, '[music] rule', name, e.message); continue; }   // a registered track, or a music name
        if (!M.failed[id]) { M.wantFade = fade > 0 ? fade : FADE; return id; }
      }
      if (r.fallthrough === false) return null;   // all its tracks missing: silence here (attic, finale)
      // otherwise the next rule decides (a menu or battle with no file keeps the place's music)
    }
    return null;
  };

  // the files this browser can play, in the track's order (mp3 everywhere; ogg not in older Safari)
  function playable(t) {
    const probe = document.createElement('audio');
    const type = (f) => ({ mp3: 'audio/mpeg', ogg: 'audio/ogg', opus: 'audio/ogg; codecs=opus', m4a: 'audio/mp4', wav: 'audio/wav' })[(f.split('.').pop() || '').toLowerCase()] || '';
    return t.files.filter((f) => probe.canPlayType(type(f)));
  }

  // one playing voice: { id, el, file } ; fading-out voices in `out`. `pos` keeps where each track was left, so
  // going back to a place picks its tune up where it stopped instead of from the start.
  let voice = null;
  const out = [];
  const pos = {};
  const level = (id) => M.settings.volume * ((M.tracks[id] && M.tracks[id].volume) || 1);

  // a track that can't play: an optional slot with no file is expected (logged plainly); anything else is an error
  function fail(id, why) {
    M.failed[id] = why;
    if (M.tracks[id].optional) console.log('[music] no file for', id + ':', why); else console.error('[music]', id, why);
    if (voice && voice.id === id) M.sync();   // move on to the next candidate now, not at the next tick
  }
  function start(id) {
    const t = M.tracks[id], files = playable(t);
    if (!files.length) { fail(id, 'no playable file for this browser: ' + t.files.join(', ')); return null; }
    let n = 0, file = files[0];
    const el = new Audio(file);
    el.loop = t.loop !== false; el.volume = 0; el.preload = 'auto';
    if (pos[id]) el.addEventListener('loadedmetadata', () => { if (pos[id] < el.duration) el.currentTime = pos[id]; }, { once: true });
    const v = { id, el, file };
    el.addEventListener('error', () => {
      if (++n < files.length) { v.file = file = files[n]; el.src = file; play(v); return; }   // try the next file (the .ogg)
      fail(id, 'could not load ' + files.join(' or ') + ' (error ' + (el.error && el.error.code) + ')');
    });
    el.addEventListener('playing', () => { M.found = true; }, { once: true });
    play(v);
    console.log('[music] now playing', id, '(' + file + ')');
    return v;
  }

  function play(v) {
    const p = v.el.play();
    if (p && p.catch) p.catch((e) => {
      // the browser wants a click first after all: wait for the next one (sync then lets this voice fade out)
      if (e.name === 'NotAllowedError') { M.unlocked = false; console.log('[music] blocked until a click or key press'); }
      // a missing or unplayable file also rejects play(); the element's 'error' event deals with that (next file, or
      // fail()), and a src swap aborts the old play(): neither is a separate problem
      else if (e.name !== 'NotSupportedError' && e.name !== 'AbortError') console.error('[music] play failed', v.id, v.file, e);
    });
  }

  // Bring what plays in line with M.want() and the settings. Called on zone/tab changes, settings changes and each tick.
  M.sync = () => {
    // another browser tab in front: pause where it is, and carry on from there when the game is back
    if (document.hidden) { if (voice && !voice.el.paused) voice.el.pause(); return; }
    const want = M.settings.on && M.unlocked ? M.want() : null;
    if (!voice && !want) { M.current = null; return; }
    if (voice && voice.id === want) { if (voice.el.paused) play(voice); return; }
    if (voice) { pos[voice.id] = voice.el.currentTime; voice.fade = M.wantFade; out.push(voice); console.log('[music] fading out', voice.id, 'over', M.wantFade + ' s'); voice = null; }
    if (want && !M.failed[want]) {
      const back = out.findIndex((v) => v.id === want);   // still fading out: bring it back rather than start it twice
      if (back >= 0) { voice = out.splice(back, 1)[0]; if (voice.el.paused) play(voice); console.log('[music] back to', want); }
      else voice = start(want);
      if (voice) voice.fade = M.wantFade;
    }
    M.current = voice ? voice.id : null;
  };

  // volume ramps, 10 steps a second (setInterval, not the game loop: it must keep going while the game is paused)
  setInterval(() => {
    const step = (v) => 0.1 / Math.max(0.1, v.fade || FADE);   // a full-volume swing over the voice's fade time
    if (voice) {
      const target = level(voice.id), st = step(voice);
      voice.el.volume = Math.max(0, Math.min(1, voice.el.volume + Math.max(-st, Math.min(st, target - voice.el.volume))));
    }
    for (let i = out.length - 1; i >= 0; i--) {
      const v = out[i];
      v.el.volume = Math.max(0, v.el.volume - step(v));
      if (v.el.volume <= 0) { v.el.pause(); v.el.removeAttribute('src'); v.el.load(); out.splice(i, 1); }
    }
  }, 100);

  M.setOn = (on) => { M.settings.on = !!on; saveSettings(); console.log('[music]', on ? 'on' : 'off'); M.sync(); };
  M.setVolume = (v) => { M.settings.volume = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10; saveSettings(); console.log('[music] volume', M.settings.volume); };
  M.nowPlaying = () => (voice ? M.tracks[voice.id] : null);
  // a phase change: the current zone plays `spec` (a name or list) from now on, crossfading over `fade` seconds;
  // null goes back to the zone's own music. Lasts until the zone is rebuilt (leaving and coming back).
  M.setZone = (spec, fade) => {
    const z = G.world && G.world.zone; if (!z) return;
    z.music = spec; z.musicFade = fade; console.log('[music] zone', z.id, 'now plays', JSON.stringify(spec), fade ? 'over ' + fade + ' s' : '');
    M.sync();
  };
  // for the tests and the play log: the playing element's state
  M.status = () => (voice ? { id: voice.id, file: voice.file, paused: voice.el.paused, time: voice.el.currentTime, volume: voice.el.volume } : null);

  // the first click or key press anywhere lets sound start
  const unlock = () => {
    if (M.unlocked) return;
    M.unlocked = true; M.sync();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => M.sync());
  G.on('zone', () => M.sync());
  G.on('tab', () => M.sync());
  G.on('flag', () => M.sync());
  G.on('boot', () => M.sync());
  G.on('tick', () => M.sync());
})();
