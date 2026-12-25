// Options tab: manual save slots, export/import, wipe, autosave indicator, accessibility.
// It is a utility tab (def.utility): always unlocked, drawn small at the end of the tab bar,
// and it does not count toward the "2+ tabs before the bar appears" rule (see ui.renderTabs).
// Accessibility: G.state.flags.reduceFlicker (true = calmer visuals). Other code should read
// G.flag('reduceFlicker'); body gets class "reduce-flicker" which disables CSS animations.
(function () {
  const SLOTS = [1, 2, 3];
  let el = null, prevTab = 'jar', confirming = null, msg = null, picked = null, draft = ''; // draft: textarea text, kept across re-renders
  const E = G.esc;

  function ensureUnlocked() {
    if (!G.state.tabsUnlocked.includes('options')) G.state.tabsUnlocked.push('options'); // silently: no "new" pulse
  }
  function applyFlicker() { document.body.classList.toggle('reduce-flicker', !!G.flag('reduceFlicker')); }
  // Soft daylight (flag softDay): after dawn the page keeps a dark theme and the world's daylight is drawn
  // dimmer (render only: W.softDayAmb in engine.js compose; light levels for gameplay are unchanged).
  function applySoftDay() { document.body.classList.toggle('soft-day', !!G.flag('softDay')); }

  const pad = (n) => String(n).padStart(2, '0');
  function when(t) {
    const d = new Date(t);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function played(sec) {
    sec = Math.floor(sec || 0);
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
    return h ? h + 'h ' + pad(m) + 'm' : m ? m + 'm ' + pad(sec % 60) + 's' : sec + 's';
  }
  function ago() {
    if (!G.lastSaved) return 'not yet';
    const s = Math.max(0, Math.round((Date.now() - G.lastSaved.t) / 1000));
    return s < 2 ? 'just now' : s + 's ago';
  }
  function say(text, cls = '') { msg = { text: String(text).replace(/^([^A-Za-z]*)([a-z])/, (m, pre, c) => pre + c.toUpperCase()), cls }; render(); } // sentence case

  // ---- the save as a file: the export text in a .txt (js/core/state.js exportSave) ----
  function downloadSave() {
    const d = new Date(), name = 'nightjar-save-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.txt', a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([G.exportSave()], { type: 'text/plain' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    console.log('[options] downloaded', name); return name;
  }
  // The save text in a file. People paste exports into notes and word processors, so take the whole file without its line breaks
  // (mail wraps long lines), or else the longest run of save text in it (an .rtf has codes round it). Throws if none is a save.
  function saveText(raw) {
    const longest = (t) => (t.match(/[A-Za-z0-9+/=]{200,}/g) || []).sort((a, b) => b.length - a.length)[0] || '', tries = [raw.replace(/\s+/g, ''), longest(raw), longest(raw.replace(/\\?\r?\n/g, ''))].filter((t) => /^[A-Za-z0-9+/=]{200,}$/.test(t));
    if (!tries.length) throw new Error('there\'s no save in it');
    let why; for (const t of tries) try { G.readSave(t); return t; } catch (e) { why = e; }
    throw why;
  }
  function pickFile() {
    const old = document.getElementById('op-pick'); if (old) old.remove();   // left by a cancelled dialog
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.rtf,text/plain'; i.id = 'op-pick'; i.style.display = 'none';
    i.addEventListener('change', () => {
      const f = i.files[0]; i.remove(); if (!f) return;
      f.text().then((raw) => {
        const text = saveText(raw), p = G.readSave(text); picked = { name: f.name, text, t: p.t, fireflies: p.s.fireflies, playTime: p.s.playTime }; msg = null; render();
      }).catch((e) => { console.error('[options] import failed:', e); picked = null; say(f.name + ' wouldn\'t open (' + e.message + ').', 'c-bad'); });
    });
    document.body.appendChild(i); i.click();
  }
  function bringIn(text, what, hint) {
    try { G.importSave(text); draft = ''; G.save(); console.log('[options] imported save'); G.ui.toast('Imported. Welcome back.'); }
    catch (e) { console.error('[options] import failed:', e); msg = { text: what + ' (' + e.message + ').' + (hint ? ' ' + hint : ''), cls: 'c-bad' }; render(); }
  }

  // Inline two-step confirm: first click arms `key`, the second (yes) runs fn.
  function confirmBtns(key, label, question, yesLabel, fn) {
    const box = G.ui.el('span');
    if (confirming === key) {
      box.appendChild(G.ui.el('span', { class: 'c-bad' }, E(question) + ' '));
      box.appendChild(G.ui.btn(yesLabel, () => { confirming = null; fn(); }, 'danger'));
      box.appendChild(G.ui.btn('no', () => { confirming = null; render(); }));
    } else {
      box.appendChild(G.ui.btn(label, () => { confirming = key; render(); }));
    }
    return box;
  }

  function render() {
    if (!el) return;
    el.innerHTML = '';
    const bar = document.querySelector('#tabs');
    if (bar && bar.classList.contains('only-utility') && G.ui.tabs[prevTab]) {
      el.appendChild(G.ui.btn('back', () => G.ui.switchTab(prevTab)));
    }
    el.appendChild(G.ui.el('pre', { class: 'op-head c-acc' }, E('  .-.\n (cfg)   saves and settings.\n  \'-\'')));

    el.appendChild(G.ui.el('div', { class: 'muted' }, 'Build: ' + E(G.BUILD) + '. Your save carries over when you open a newer copy in the same browser.'));
    // ---- save slots ----
    el.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- save slots --'));
    for (const n of SLOTS) {
      const info = G.slotInfo(n);
      const line = G.ui.el('div', { class: 'op-slot' });
      let text = 'slot ' + n + '  ';
      if (!info) text += '<span class="muted">empty.</span>';
      else if (info.corrupt) text += '<span class="c-bad">unreadable (corrupt save)</span>';
      else text += E(when(info.t)) + '  <span class="c-ff">' + E(G.fmt(info.fireflies)) + '</span> ' + G.pl(info.fireflies, 'firefly', 'fireflies') + '  <span class="muted">' + E(played(info.playTime)) + ' played</span>';
      line.appendChild(G.ui.el('span', { class: 'op-slot-text' }, text));
      const act = G.ui.el('span', { class: 'op-slot-act' });
      const doSave = () => { if (G.saveSlot(n)) { console.log('[options] saved slot', n); say('saved to slot ' + n + '.', 'c-good'); } };
      if (info) act.appendChild(confirmBtns('save' + n, 'save', 'Save over slot ' + n + '?', 'yes, save', doSave));
      else act.appendChild(G.ui.btn('save', doSave));
      if (info && !info.corrupt) act.appendChild(confirmBtns('load' + n, 'load', 'Load slot ' + n + '? Unsaved progress will be lost.', 'yes, load', () => {
        G.loadSlot(n); G.save(); console.log('[options] loaded slot', n);
        G.ui.toast('Loaded slot ' + n + '.');
      }));
      line.appendChild(act);
      el.appendChild(line);
    }
    const auto = G.ui.el('div', { class: 'muted op-auto' });
    auto.id = 'op-auto';
    auto.textContent = autosaveText();
    el.appendChild(auto);

    // ---- play log (js/core/playlog.js) ----
    el.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- play log --'));
    el.appendChild(G.ui.el('div', { class: 'muted' }, 'A record of what happened as you played: what you read, where you went, and any errors. Download it to share when something goes wrong.'));
    const lg = G.ui.el('div');
    lg.appendChild(G.ui.btn('download play log', () => { G.playlog.download(); say('Downloaded (' + G.playlog.entries().length + ' lines).', 'c-good'); }));
    el.appendChild(lg);
    // ---- export / import ----
    el.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- carry it elsewhere --'));
    el.appendChild(G.ui.el('div', { class: 'muted' }, 'Download your game as a file to keep a copy or to carry it to another computer. Load the file here to go on from it.'));
    const fl = G.ui.el('div', { class: 'op-file' });
    fl.appendChild(G.ui.btn('download save file', () => { const name = downloadSave(); say('Downloaded ' + name + '.', 'c-good'); }));
    if (picked) {
      const p = picked, box = G.ui.el('span');
      box.appendChild(G.ui.el('span', { class: 'c-bad' }, 'Replace this game with ' + E(p.name) + ' (' + E(p.t ? when(p.t) + ', ' : '') + E(G.fmt(p.fireflies)) + ' ' + G.pl(p.fireflies, 'firefly', 'fireflies') + ', ' + E(played(p.playTime)) + ' played)? '));
      box.appendChild(G.ui.btn('yes, load it', () => { picked = null; bringIn(p.text, 'That file wouldn\'t open'); }));
      box.appendChild(G.ui.btn('no', () => { picked = null; render(); }));
      fl.appendChild(box);
    } else fl.appendChild(G.ui.btn('load save file', pickFile));
    el.appendChild(fl);
    el.appendChild(G.ui.el('div', { class: 'muted' }, 'Or do it as text: export writes your game out as a long string, and import reads one back. Paste all of it.'));
    const ta = G.ui.el('textarea', { class: 'op-text', spellcheck: 'false', rows: '4', placeholder: 'save text goes here' });
    ta.value = draft;
    ta.addEventListener('input', () => { draft = ta.value; });
    const btns = G.ui.el('div');
    btns.appendChild(G.ui.btn('export', () => { draft = ta.value = G.exportSave(); ta.select(); console.log('[options] exported', ta.value.length, 'chars'); }));
    btns.appendChild(G.ui.btn('copy', () => {
      if (!ta.value) { say('Nothing to copy yet. Export first.', 'c-bad'); return; }
      ta.select();
      const done = () => say('copied.', 'c-good');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, () => { document.execCommand('copy') ? done() : say('Could not copy. Select the text and copy it by hand.', 'c-bad'); });
      else document.execCommand('copy') ? done() : say('Could not copy. Select the text and copy it by hand.', 'c-bad');
    }));
    btns.appendChild(confirmBtns('import', 'import', 'Replace this game with the pasted one?', 'yes, import', () => {
      const text = ta.value.trim();
      if (!text) { say('Paste a save into the box first.', 'c-bad'); return; }
      bringIn(text, 'That save wouldn\'t open', 'Check it was copied whole.');
    }));
    el.appendChild(ta);
    el.appendChild(btns);

    // ---- music (js/core/music.js; settings are per browser, not per save) ----
    el.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- music --'));
    const mu = G.music.settings;
    el.appendChild(G.ui.btn('music: ' + (mu.on ? 'on' : 'off'), () => { G.music.setOn(!mu.on); render(); }));
    el.appendChild(G.ui.btn('quieter', () => { G.music.setVolume(mu.volume - 0.1); render(); }, mu.volume <= 0 ? 'cant' : ''));
    el.appendChild(G.ui.btn('louder', () => { G.music.setVolume(mu.volume + 0.1); render(); }, mu.volume >= 1 ? 'cant' : ''));
    const np = G.music.nowPlaying();
    el.appendChild(G.ui.el('span', { class: 'muted' }, ' volume ' + Math.round(mu.volume * 100) + '%'
      + (np ? '. Now playing: ' + E(np.title) + (np.credit ? ' (' + E(np.credit) + ')' : '') + '.'
        : !mu.on ? '' : G.music.found ? '. Nothing is playing here.' : '. No music has been added yet.')));

    // ---- comfort ----
    el.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- comfort --'));
    const calm = !!G.flag('reduceFlicker');
    el.appendChild(G.ui.btn('reduce flicker: ' + (calm ? 'on' : 'off'), () => {
      G.setFlag('reduceFlicker', !calm); applyFlicker(); G.save(); render();
    }));
    el.appendChild(G.ui.el('span', { class: 'muted' }, calm ? ' Blinks, glows and shimmers are toned down.' : ' Turn it on for fewer blinks, glows and shimmers.'));
    el.appendChild(G.ui.el('br'));
    const soft = !!G.flag('softDay');
    el.appendChild(G.ui.btn('soft daylight: ' + (soft ? 'on' : 'off'), () => {
      G.setFlag('softDay', !soft); applySoftDay(); G.save(); render();
    }));
    el.appendChild(G.ui.el('span', { class: 'muted' }, soft ? ' After the sun comes up, the screen stays dark and the daylight is gentler.' : ' Turn it on to keep the screen dark after the sun comes up.'));

    // ---- wipe ----
    el.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- start over --'));
    const w = G.ui.el('div');
    w.appendChild(confirmBtns('wipe', 'wipe this game', 'Forget this game forever? Your 3 save slots are kept.', 'yes, wipe it', () => {
      console.log('[options] wiping game and reloading');
      G._wiping = true; // stop beforeunload from saving the game straight back
      G.wipe();
      location.reload();
    }));
    el.appendChild(w);

    if (msg && msg.text) el.appendChild(G.ui.el('div', { class: 'op-msg ' + (msg.cls || '') }, E(msg.text)));
    el.appendChild(G.ui.el('div', { class: 'muted op-ver' }, 'v' + E(G.VERSION)));
  }
  function autosaveText() { return 'autosave: ' + ago() + '. The game saves itself every 10 seconds, and when you close it.'; }

  G.registerTab({
    id: 'options', label: 'options', order: 90, utility: true,
    init(e) { el = e; },
    show() { msg = null; confirming = null; picked = null; draft = ''; render(); },
  });
  G.on('tab', (id) => { if (id !== 'options') prevTab = id; });
  G.on('tick', () => { const a = el && G.state.tab === 'options' && el.querySelector('#op-auto'); if (a) a.textContent = autosaveText(); });
  G.on('boot', () => { ensureUnlocked(); applyFlicker(); applySoftDay(); G.ui.renderTabs(); });
  G.on('reset', () => { el = null; confirming = null; picked = null; ensureUnlocked(); applyFlicker(); applySoftDay(); });
  G.on('flag', (n) => { if (n === 'reduceFlicker') applyFlicker(); if (n === 'softDay') applySoftDay(); });
})();
