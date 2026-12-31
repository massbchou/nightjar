// UI shell: header counter, tabs, toasts, dialog panel.
// Tabs are registered with G.registerTab({ id, label, order, init(el), show(el), hide(el), frame(dt) }).
// Each tab owns a persistent container element (#tab-<id>); init runs once, show on every switch.
(function () {
  const ui = G.ui = {};
  const tabs = {};
  G.registerTab = (def) => G.put('tab', tabs, def.id, def);
  ui.tabs = tabs;

  const $ = (sel) => document.querySelector(sel);
  ui.$ = $;
  ui.el = (tag, attrs = {}, html = '') => {
    const e = document.createElement(tag);
    for (const k in attrs) {
      if (k === 'onclick') e.addEventListener('click', attrs[k]);
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (html) e.innerHTML = html;
    return e;
  };
  // A text button in the CB style: looks like [ text ]
  // Whether the page has the light (daytime) theme: after dawn, unless the "soft daylight" option keeps
  // it dark (css/style.css body.dawn.soft-day). Code that picks colours to read on the page background asks this.
  ui.lightPage = () => document.body.classList.contains('dawn') && !document.body.classList.contains('soft-day') && !document.body.classList.contains('night');
  ui.btn = (label, onclick, cls = '') => {
    const b = ui.el('button', { class: 'btn ' + cls }); b.textContent = label;
    b.addEventListener('click', (ev) => { ev.stopPropagation(); onclick(ev); });
    return b;
  };
  // Buttons refreshed on a timer (every tick) must NOT be rebuilt each time: a browser fires `click`
  // only if mousedown and mouseup hit the same live element, so a button replaced mid-press (a human
  // press takes ~100 ms) silently eats the click. syncButtons keeps the existing elements while the
  // label list is unchanged and only updates their handlers and disabled state.
  // specs: [{label, fn, cls?, disabled?}]
  ui.syncButtons = (container, specs) => {
    const sig = specs.map(s => s.label + '|' + (s.cls || '')).join('\n');
    if (container._btnSig !== sig) {
      container.innerHTML = '';
      for (const s of specs) { const b = ui.btn(s.label, (ev) => b._fn(ev), s.cls || ''); container.appendChild(b); }
      container._btnSig = sig;
    }
    specs.forEach((s, i) => { const b = container.children[i]; b._fn = s.fn; b.disabled = !!s.disabled; });
  };

  ui.build = () => {
    const root = $('#app');
    root.innerHTML = '';
    root.appendChild(ui.el('div', { id: 'topline' }, '<div id="top"><div id="counter"></div><div id="tabs"></div></div>'));
    root.appendChild(ui.el('div', { id: 'main' }));
    root.appendChild(ui.el('div', { id: 'toasts' }));
    root.appendChild(ui.el('div', { id: 'dialog', class: 'hidden' }));
    const main = $('#main');
    const ordered = Object.values(tabs).sort((a, b) => (a.order || 0) - (b.order || 0));
    for (const t of ordered) {
      const c = ui.el('div', { id: 'tab-' + t.id, class: 'tab-pane hidden' });
      main.appendChild(c);
      t._el = c; t._inited = false;
    }
    ui.renderTabs();
    ui.switchTab(G.state.tab && G.tabUnlocked(G.state.tab) ? G.state.tab : 'jar', true);
    ui.updateCounter();
  };

  ui.renderTabs = () => {
    const bar = $('#tabs'); if (!bar) return;
    bar.innerHTML = '';
    const unlocked = Object.values(tabs).filter(t => G.tabUnlocked(t.id)).sort((a, b) => (a.order || 0) - (b.order || 0));
    // Utility tabs (def.utility, e.g. options) sit quietly at the end of the bar and don't count
    // toward the "2+ tabs" rule, so the bar of real places only appears once there are two of them.
    const places = unlocked.filter(t => !t.utility);
    const shown = places.length >= 2 ? unlocked : unlocked.filter(t => t.utility);
    bar.classList.toggle('only-utility', places.length < 2);
    for (const t of shown) {
      const b = ui.el('span', { class: 'tab' + (t.utility ? ' util' : '') + (G.state.tab === t.id ? ' active' : '') + (t._new ? ' new' : '') });
      b.textContent = (typeof t.label === 'function' ? t.label() : t.label);
      const key = G.world && G.world.TABKEY && G.world.TABKEY[t.id]; if (key) b.dataset.key = key;
      b.addEventListener('click', () => ui.switchTab(t.id));
      bar.appendChild(b);
    }
  };

  ui.unlockTab = (id) => {
    if (G.tabUnlocked(id)) return;
    G.state.tabsUnlocked.push(id);
    if (tabs[id]) tabs[id]._new = true;
    ui.renderTabs();
  };

  ui.current = () => tabs[G.state.tab];
  ui.switchTab = (id, force) => {
    const t = tabs[id];
    if (!t) throw new Error('Unknown tab ' + id);
    const prev = tabs[G.state.tab];
    if (prev && prev !== t && prev.hide) prev.hide(prev._el);
    if (prev) swapDialogs(prev.id, id); // dialogs stay with their page
    for (const k in tabs) tabs[k]._el && tabs[k]._el.classList.add('hidden');
    t._el.classList.remove('hidden');
    if (!t._inited) { t._inited = true; if (t.init) t.init(t._el); }
    G.state.tab = id; t._new = false;
    if (t.show) t.show(t._el);
    ui.renderTabs();
    G.emit('tab', id);
  };

  G.on('fireflies', () => ui.updateCounter()); // refresh at once on spend/gain, not on the next tick
  ui.updateCounter = () => {
    const c = $('#counter'); if (!c) return;
    const n = G.ff();
    const custom = G.counterText && G.counterText(n);
    c.innerHTML = (custom || ('You have <b class="ff">' + G.fmt(n) + '</b> ' + G.pl(n, 'firefly', 'fireflies') + '.')) + perSecond();
  };
  // all that comes in a second, beside the jar, once anything adds to the one you start with. Worked out twice a second at most: a fight can pay many times in a frame
  let rateAt = -1e9, rateSaid = '';
  const perSecond = () => {
    const t = performance.now(); if (t - rateAt < 500) return rateSaid; rateAt = t;
    const r = G.shownRate(); return (rateSaid = r >= 1.5 ? ' <span class="muted">+' + G.rateNum(r) + '/s</span>' : '');
  };

  // toasts: short-lived messages bottom-left
  // A find card: the item's picture, name and what it is, top centre, for a few seconds; click-through, so it never blocks a button.
  // Shown once per item ever (G.give tracks state.everHad); not for food, ingredients or papers.
  const FIND_CATS = { gear: 1, tools: 1, carried: 1, keepsakes: 1 };
  // holdFinds(ms): cards wait that long, so they don't cover something worth seeing (a boss going down)
  let findsFrom = 0; ui.holdFinds = (ms) => { findsFrom = performance.now() + ms; };
  ui.found = (id) => {
    const wait = findsFrom - performance.now(); if (wait > 0) { setTimeout(() => ui.found(id), wait + 10); return; }
    const cat = G.itemCat ? G.itemCat(id) : null;
    if (!FIND_CATS[cat] || !document.body) return;
    const d = G.item(id), art = G.itemArt ? G.itemArt(id) : null;
    const desc = typeof d.desc === 'function' ? d.desc() : d.desc;
    let box = $('#finds'); if (!box) { box = ui.el('div', {}); box.id = 'finds'; document.body.appendChild(box); }
    const c = ui.el('div', { class: 'find-card' });
    c.innerHTML = '<div class="find-head">' + (cat === 'carried' ? 'Found, and always with you now:' : cat === 'gear' ? 'Found something to wear:' : cat === 'keepsakes' ? 'Found, and in your satchel with the keepsakes:' : 'Found:') + '</div>'
      + (art ? '<pre class="find-art">' + G.esc(art) + '</pre>' : '') + '<div class="find-name">' + G.esc(d.name) + '</div>'
      + (desc ? '<div class="find-desc">' + G.esc(desc) + '</div>' : '');
    // [x] closes it early (owner, 2026-12-07); Escape closes every card (keydown handler below). The
    // rest of the card stays click-through.
    const x = ui.btn('x', () => { c.remove(); console.log('[ui] find card closed:', id); }, 'find-x');
    x.title = 'close (Esc)';
    c.prepend(x);
    box.appendChild(c);
    while (box.children.length > 2) box.firstChild.remove();
    setTimeout(() => c.classList.add('fade'), 7000); setTimeout(() => c.remove(), 8200);
    console.log('[ui] found', id, '(' + cat + ')');
  };
  // Close every find card; true if there were any (so Escape is used up by them).
  ui.closeFinds = () => {
    const cards = document.querySelectorAll('#finds .find-card');
    cards.forEach((c) => c.remove());
    if (cards.length) console.log('[ui] find cards closed with Escape:', cards.length);
    return cards.length > 0;
  };
  // Hotkey label: the key shows in front of the button text (CSS ::before, so textContent, which tests
  // and tools/play.js match on, is unchanged). Hidden on touch screens. The caller handles the key itself.
  ui.hotkey = (b, key) => { (b.querySelector('.w-name') || b).dataset.key = key; return b; };
  ui.toast = (msg, ms = 3200) => {
    const t = $('#toasts'); if (!t) return;
    // sentence case even when a message is built from a name ('new field note: ...')
    const e = ui.el('div', { class: 'toast' }); e.textContent = String(msg).replace(/^[a-z]/, (c) => c.toUpperCase());   // not after '+ 5 ' ('+ 5 Gloaming beetles')
    t.appendChild(e);
    while (t.children.length > 4) t.firstChild.remove(); // cap: never bury the screen
    setTimeout(() => e.classList.add('fade'), ms);
    setTimeout(() => e.remove(), ms + 800);
  };

  // Dialog: a speech panel. lines = [{who, text, art?}] or strings. choices = [{label, fn}]
  // ui.say(who, text, choices) for a single line.
  // A dialog opened while another is showing: if the open one carries choices or an onDone, the new
  // one waits its turn (replacing it used to drop those, e.g. a reward at the end of a speech). A
  // plain open dialog (just text) is simply replaced, so clicking things in quick succession shows
  // the latest text instead of piling up a queue.
  //
  // Dialogs belong to the page (tab) they were opened on: each tab keeps its own open dialog and
  // queue. Switching tabs hides the old tab's dialog and shows the new tab's (if any); coming back
  // shows it again, choices intact. A dialog opened in the same task as a scripted switchTab (e.g. a
  // zone intro opened just before the code switches to 'outside') follows the switch.
  // Dialog portraits by speaker name (the dialog line's `who`), e.g. G.registerPortrait('Ida', '...').
  // Several names may share one portrait (call it once per name). Registered by content files.
  const portraits = {};
  G.registerPortrait = (who, art) => {
    if (!who || typeof art !== 'string') throw new Error('[ui] registerPortrait(who, art) needs a name and a string');
    G.put('portrait', portraits, who, art.replace(/^\n+|\n+$/g, ''));
  };
  G.portraitOf = (who) => portraits[who] || null;
  G.portraitNames = () => Object.keys(portraits); // for tests (tools/playtest.js 'maps')
  let dialogQueue = null; // the CURRENT tab's open dialog: {lines, choices, onDone, line}
  let waiting = [];       // the CURRENT tab's queue
  const parked = {};      // tabId -> {q, waiting} for tabs that are not showing
  let freshTab = null;    // tab whose dialog was opened in the current task (see switchTab)
  // A dialog doesn't hear what was pressed before it came up (a playtester ran into somebody and never saw what they said): a key that was
  // down when it opened means nothing to it until it has been let go, a key held down does one thing and no more, and for the first
  // OPEN_DEAF ms nothing is heard, unless it follows straight on from another dialog (an answer that opens the next one).
  const OPEN_DEAF = 300, down = new Set(), stale = new Set(); let shutAt = 0, played = 0;
  G.on('frame', (dt) => { played += dt * 1000; });   // a test plays seconds in an instant: those count too
  const keyOf = (e) => String(e.key).toLowerCase();
  window.addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) down.add(keyOf(e)); }, true);   // on Mac the keyup of a key pressed with cmd never comes
  window.addEventListener('keyup', (e) => { down.delete(keyOf(e)); stale.delete(keyOf(e)); }, true);
  window.addEventListener('blur', () => { down.clear(); stale.clear(); });
  const opened = (q) => { q.at = Date.now(); q.from = played; q.deaf = q.at - shutAt > 60 && !(G.debug && G.debug.agentMode); stale.clear(); for (const k of down) stale.add(k); };
  ui.dialogHears = (e) => !e.repeat && !stale.has(keyOf(e)) && !(dialogQueue && dialogQueue.deaf && Math.max(Date.now() - dialogQueue.at, played - dialogQueue.from) < OPEN_DEAF - 1);
  const LEAVE = /^(not (now|yet|today)|leave|bye|goodbye|stay|keep|later|never mind|no thanks|back away|put it (back|away)|push it back|(say )?you'll come back)\b/i;
  // A talk you walk out of goes on from the same place next time (owner, 2026-12-30: "if you walk away from marjoram (or anybody I think) mid talk
  // ... it counts as talking to it, so you can miss info"). The engine runs what bumping into somebody does through ui.talk(key, fn); walkAway keeps
  // the lines you hadn't got to, the one that was up first, in G.state.unheard[key]: { lines, again }. again: there was a question at the end, so once
  // the old lines are heard they go on as they would have today, which asks it afresh (an old question's answers could be out of date by then).
  let by = null, lead = null;   // who is being talked to while their code runs; lines left over from last time, for the next dialog it opens
  const as = (key, fn) => { const was = by; by = key; try { return fn(); } finally { by = was; } };
  ui.talk = (key, fn) => as(key, () => {
    const all = G.state.unheard || {}, left = all[key]; if (left) { delete all[key]; console.log('[ui] going on from where', key, 'was cut off'); if (!left.again) return ui.dialog(left.lines); lead = left.lines; }
    try { fn(); if (lead) ui.dialog([]); } finally { lead = null; }
  });
  function keepUnheard(q, again) {
    if (!q.by || !q.lines.length) return; const lines = [q.line, ...q.lines]; if (!lines.some((l) => l && l.who)) return;   // somebody has to be speaking: a sign says it all again anyway
    const all = G.state.unheard || (G.state.unheard = {}), had = all[q.by]; all[q.by] = { lines: (had ? had.lines : []).concat(lines), again: again || !!(had && had.again) };
  }
  ui.dialog = (lines, choices, onDone) => {
    const q = { lines: (lead || []).concat(lines), choices, onDone, at: Date.now(), by }; lead = null;
    freshTab = G.state.tab; setTimeout(() => { freshTab = null; }, 0);
    if (dialogQueue && (dialogQueue.onDone || (dialogQueue.choices && dialogQueue.choices.length))) {
      waiting.push(q); console.log('[ui] dialog queued behind the open one'); return;
    }
    opened(q); dialogQueue = q;
    advance();
  };
  // Called by switchTab before the tab changes.
  function swapDialogs(from, to) {
    if (from === to) return;
    if (freshTab === from && dialogQueue) {
      // opened by the action that is switching tabs: carry it along, ahead of anything parked there
      const p = parked[to]; delete parked[to];
      if (p && p.q) { waiting.push(p.q); waiting.push(...p.waiting); }
      console.log('[ui] dialog follows the switch from', from, 'to', to);
      return;
    }
    if (dialogQueue || waiting.length) { parked[from] = { q: dialogQueue, waiting }; console.log('[ui] dialog parked on', from); }
    const p = parked[to]; delete parked[to];
    dialogQueue = p ? p.q : null; waiting = p ? p.waiting : [];
    render();
  }
  ui._swapDialogs = swapDialogs;
  ui.say = (who, text, choices, onDone) => ui.dialog([{ who, text }], choices, onDone);
  ui.dialogOpen = () => !$('#dialog').classList.contains('hidden');
  // Is a dialog waiting on a tab that is not showing? (e.g. the world map refuses travel while the
  // outside tab has a conversation parked: 11-world-engine.md "World map")
  ui.dialogParked = (tabId) => !!(parked[tabId] && (parked[tabId].q || parked[tabId].waiting.length));
  // Drop a parked dialog that only offers something (one of its choices is 'leave it' or 'stay here'): walking off is leaving it
  ui.leaveParked = (tabId) => {
    const p = parked[tabId], q = p && p.q; if (!q || p.waiting.length || q.lines.length || q.onDone || !(q.choices || []).some((c) => c.label === 'leave it' || c.label === 'stay here')) return false;
    delete parked[tabId]; console.log('[ui] a parked offer on', tabId, 'was left'); return true;
  };
  // Move to the next line of the current dialog (or close it after the last one).
  function advance() {
    if (!dialogQueue) { render(); return; }
    const line = dialogQueue.lines.shift();
    if (line === undefined) { close(); return; }
    dialogQueue.line = typeof line === 'string' ? { text: line } : line;
    render();
  }
  // Draw the current tab's dialog as it stands (no line is consumed): used by advance and by tab switches.
  function render() {
    const d = $('#dialog'); if (!d) return;
    if (!dialogQueue) { d.classList.add('hidden'); return; }
    const L = dialogQueue.line;
    d.innerHTML = '';
    d.classList.remove('hidden');
    // A line's own `art` wins; otherwise the speaker's registered portrait (G.registerPortrait), so
    // every conversation with a named character shows their face without each call passing it.
    const art = L.art || (L.who && portraits[L.who]);
    if (art) d.appendChild(ui.el('pre', { class: 'dlg-art' }, G.esc(art)));
    const body = ui.el('div', { class: 'dlg-body' });
    if (L.who) body.appendChild(ui.el('div', { class: 'dlg-who' }, G.esc(L.who) + (L.note ? '<span class="dlg-note">' + G.esc(L.note) + '</span>' : '')));
    if (L.facts) {
      const f = ui.el('div', { class: 'dlg-facts' });
      for (const [a, b, cls] of L.facts) f.appendChild(ui.el('div', { class: 'df ' + (cls || '') + (b ? '' : ' wide') }, '<span>' + G.esc(a) + '</span>' + (b ? '<span>' + G.esc(b) + '</span>' : '')));
      body.appendChild(f);
    } else body.appendChild(ui.el('div', { class: 'dlg-text' }, L.html || G.esc(L.text)));
    const row = ui.el('div', { class: 'dlg-choices' });
    const shown = dialogQueue.lines.length === 0 && dialogQueue.choices ? dialogQueue.choices.filter((ch) => !ch.if || ch.if()) : [];
    dialogQueue.pick = null; dialogQueue.rows = null;
    if (shown.some((ch) => ch.row)) { rowsView(body, shown); d.appendChild(body); return; }
    if (shown.some((ch) => ch.ware)) {
      pickView(body, shown);
      d.appendChild(body);
      return;
    }
    if (shown.length) {
      let n = 0; // number keys 1-9 pick the shown choices in order (keydown handler below)
      for (const ch of shown) {
        n++;
        const onPick = () => answer(ch.fn);
        const b = row.appendChild(ui.btn(typeof ch.label === 'function' ? ch.label() : ch.label, onPick, ch.cls || ''));
        if (n <= 9) ui.hotkey(b, String(n));
      }
    } else {
      row.appendChild(ui.btn(dialogQueue.lines.length ? '...' : 'ok', advance));
    }
    body.appendChild(row);
    d.appendChild(body);
  }
  // The picker (owner, 2026-12-18: shops and build menus were "extremely cluttered on one pane"): when any choice
  // carries `ware: {name, price, detail?, note?, act?, title?}`, the dialog shows short rows (name, price) on the left
  // and the highlighted row's detail on the right, with one button that does it. Picking is highlight, then confirm
  // (owner's choice, so nothing is bought while reading): a click on a row or its number key highlights it; the same
  // again, Enter, or the detail's button does it. Choices without `ware` (leave) sit underneath; Escape picks a lone one.
  //   detail: string | fn -> string, the right pane's text (what it is, what it does, what you're short of)
  //   cost:   {fireflies, items}, beside `price`: the row is red where you're short, and says what you have (G.costHtml)
  //   tag:    a word after the name, lit up ('new')
  //   act:    the detail button's words (default 'do it'); the choice's `cls` ('cant') dims the row and the button
  // After a row is done, a dialog from the same speaker that reopens straight away (a shop after a sale, the build
  // menu) keeps that row highlighted and armed, so buying the same thing again is one press. Any other close forgets it.
  let lastPick = null;   // {who, name} of the row just done
  function pickView(body, shown) {
    const q = dialogQueue, who = (q.line && q.line.who) || '', rows = shown.filter((ch) => ch.ware), rest = shown.filter((ch) => !ch.ware);
    if (q.sel == null) {
      // only a reopen straight after (a shop after a sale) keeps the row armed; a later visit starts unarmed
      const i = lastPick && lastPick.who === who && Date.now() - lastPick.at < 1500 ? rows.findIndex((ch) => ch.ware.name === lastPick.name) : -1;
      q.sel = Math.max(0, i); q.armed = i;   // armed: the row a press would do (-1 until one is chosen)
    }
    if (q.sel >= rows.length) { q.sel = 0; q.armed = -1; }
    const doIt = (ch) => { console.log('[ui] picker:', who, 'chose', JSON.stringify(ch.ware.name)); const key = q.by; close(true); lastPick = { who, name: ch.ware.name, at: Date.now() }; if (ch.fn) as(key, ch.fn); };
    // a dear row (`ware.dear`: a million or more) isn't bought by pressing it again, only by its button or enter: a tester lost 12M reading about one
    const choose = (i, sure) => { if (i === q.armed) { if (sure || !rows[i].ware.dear) return doIt(rows[i]); const go = document.querySelector('#dialog .pk-go'); if (go) { go.classList.remove('nudge'); void go.offsetWidth; go.classList.add('nudge'); } return; } q.sel = i; q.armed = i; render(); };
    q.pick = { rows, choose, move: (dy) => { const i = Math.min(rows.length - 1, Math.max(0, q.sel + dy)); if (i !== q.sel || q.armed !== i) { q.sel = i; q.armed = i; render(); } }, go: () => choose(q.sel, true) };   // Enter: does the armed row, else arms the highlighted one
    const grid = ui.el('div', { class: 'dlg-pick' }), list = ui.el('div', { class: 'dlg-list' }), det = ui.el('div', { class: 'dlg-detail' });
    rows.forEach((ch, i) => {
      const b = ui.btn('', () => choose(i), 'ware ' + (ch.cls || '') + (i === q.sel ? ' sel' : ''));
      b.dataset.label = typeof ch.label === 'function' ? ch.label() : (ch.label || ch.ware.name);   // tests match choices by label
      b.innerHTML = '<span class="w-name">' + G.esc(ch.ware.name) + (ch.ware.tag ? ' <span class="w-tag">' + G.esc(ch.ware.tag) + '</span>' : '') + '</span><span class="w-price">' + (ch.ware.cost ? G.costHtml(ch.ware.cost) : G.esc(ch.ware.price || '')) + '</span>';
      if (i < 10) ui.hotkey(b, String((i + 1) % 10));
      list.appendChild(b);
    });
    const ch = rows[q.sel], w = ch.ware, text = typeof w.detail === 'function' ? w.detail() : w.detail;
    det.appendChild(ui.el('div', { class: 'pk-name' }, G.esc(w.title || w.name)));
    if (text) det.appendChild(ui.el('div', { class: 'pk-text' }, G.esc(text)));
    if (w.note) det.appendChild(ui.el('div', { class: 'pk-note' }, G.esc(w.note)));
    if (w.price) det.appendChild(ui.el('div', { class: 'pk-price' }, w.cost ? G.costHtml(w.cost, true) : G.esc(w.price)));
    det.appendChild(ui.btn(w.act || 'do it', () => doIt(ch), 'pk-go ' + (ch.cls || '')));
    grid.appendChild(list); grid.appendChild(det); body.appendChild(grid);
    // a highlight redraws the list: keep its scroll, and keep the highlighted row in view
    if (q.scroll) list.scrollTop = q.scroll;
    list.addEventListener('scroll', () => { q.scroll = list.scrollTop; });
    setTimeout(() => { const el = list.children[q.sel]; if (el && el.isConnected) { el.scrollIntoView({ block: 'nearest' }); q.scroll = list.scrollTop; } }, 0);
    const row = ui.el('div', { class: 'dlg-choices' });
    for (const c of rest) row.appendChild(ui.btn(typeof c.label === 'function' ? c.label() : c.label, () => { const key = q.by; close(true); lastPick = null; if (c.fn) as(key, c.fn); }, c.cls || ''));
    body.appendChild(row);
  }
  // A sheet (owner, 2026-12-26: the works' panels were "wordy, very much so"): a panel you act from, numbers first.
  //   note: beside the name ('level 4'); facts: [[left, right?, class?]], one short line each (class: 'dim', 'warn', 'good')
  //   choices: {label, row: {name?, note?, gain?, bad?, price?, sure?}, fn, cls}: one line each, done by one press of its number, a click,
  //   or the arrows and Enter. `gain`: what it would do here (`bad`: in red). `sure`: the words that ask first; the second press does it.
  // For anything somebody says, or that's read for its own sake, use ui.say.
  ui.sheet = (who, note, facts, choices, onDone) => ui.dialog([{ who, note, facts, text: '' }], choices, onDone);
  function rowsView(body, shown) {
    const q = dialogQueue, row = ui.el('div', { class: 'dlg-choices dlg-rows' });
    if (q.at2 == null) q.at2 = -1;
    const run = (ch, i) => { if (ch.row && ch.row.sure && q.sure !== i) { q.sure = i; q.at2 = i; return render(); } answer(ch.fn); };
    q.rows = { n: shown.length, at: (i) => (shown[i] ? shown[i].row || {} : null), move: (dy) => { q.at2 = q.at2 < 0 ? (dy > 0 ? 0 : shown.length - 1) : Math.min(shown.length - 1, Math.max(0, q.at2 + dy)); if (q.sure !== q.at2) q.sure = null; render(); }, go: () => { if (q.at2 >= 0) run(shown[q.at2], q.at2); } };
    shown.forEach((ch, i) => {
      const r = ch.row || {}, label = typeof ch.label === 'function' ? ch.label() : ch.label, ask = r.sure && q.sure === i;
      const b = ui.btn('', () => run(ch, i), 'drow ' + (ch.cls || '') + (i === q.at2 ? ' sel' : '') + (ask ? ' ask' : ''));
      b.dataset.label = label;   // tests match choices by label
      b.innerHTML = ask ? '<span class="r-key"></span><span class="r-ask">' + G.esc(r.sure) + '</span>'
        : '<span class="r-key">' + (i < 10 ? (i + 1) % 10 : '') + '</span><span class="r-name">' + G.esc(r.name || label) + '</span><span class="r-note">' + G.esc(r.note || '') + '</span><span class="r-gain' + (r.bad ? ' bad' : r.flat ? ' flat' : '') + '">' + G.esc(r.gain || '') + '</span><span class="r-price">' + G.esc(r.price || '') + '</span>';
      row.appendChild(b);
    });
    body.appendChild(row); const sel = row.children[q.at2]; if (sel) setTimeout(() => { if (sel.isConnected) sel.scrollIntoView({ block: 'nearest' }); }, 0);   // a long list scrolls (css #dialog)
  }
  // a picker row for something built with fireflies (the works' clear tiles and chalk squares)
  ui.buildWare = (name, detail, ff) => {
    const short = () => { const n = Math.ceil(ff - G.state.fireflies); return n > 0 ? '\n\nYou\'re short of ' + G.fmt(n) + ' more ' + G.pl(n, 'firefly', 'fireflies') + '.' : ''; };
    return { name, price: G.fmt(ff) + ' ' + G.pl(ff, 'firefly', 'fireflies'), detail: () => detail + short(), act: 'build it' };
  };
  ui.listOpen = () => !!(dialogQueue && (dialogQueue.pick || dialogQueue.rows) && ui.dialogOpen());   // up and down move a highlight in what's on screen
  ui.pickState = () => (dialogQueue && dialogQueue.pick ? { names: dialogQueue.pick.rows.map((c) => c.ware.name), sel: dialogQueue.sel, armed: dialogQueue.armed } : null);   // for tests
  const answer = (fn) => { const key = dialogQueue && dialogQueue.by; close(true); if (fn) as(key, fn); };   // what an answer opens is still the same talk
  function close(skipDone) {
    const q = dialogQueue; dialogQueue = null; if (q) shutAt = Date.now();
    $('#dialog').classList.add('hidden');
    if (q && q.onDone && !skipDone) as(q.by, q.onDone);
    if (!dialogQueue && waiting.length) { dialogQueue = waiting.shift(); opened(dialogQueue); advance(); }
  }
  ui.closeDialog = () => close();
  // The player walked away (a movement key in the world). What somebody hadn't got to yet is kept for the
  // next time (keepUnheard). A plain dialog's onDone runs, as if they had clicked through. A dialog with choices closes unanswered (no choice, no
  // onDone): talking to them again asks again. Returns true if no dialog is left showing afterwards
  // (an onDone may open a new one), so the caller knows whether the step may happen.
  ui.dialogAge = () => (dialogQueue ? Date.now() - dialogQueue.at : 1e9);   // ms since it opened
  ui.walkAway = () => {
    if (!dialogQueue) return true;
    const q = dialogQueue, hasChoices = !!(q.choices && q.choices.some(ch => !ch.if || ch.if()));
    console.log('[ui] walked away from a dialog' + (hasChoices ? ' (choices left unanswered)' : ''));
    lastPick = null; keepUnheard(q, hasChoices);
    if (hasChoices) close(true); else { q.lines.length = 0; close(); }
    return !ui.dialogOpen();
  };
  // Drop everything (new game / load): stale dialogs from the old state must not reappear.
  G.on('reset', () => { waiting = []; dialogQueue = null; for (const k in parked) delete parked[k]; const d = $('#dialog'); if (d) d.classList.add('hidden'); });
  document.addEventListener('keydown', (e) => {
    // A find card sits on top of everything, so Escape closes it before it reaches a dialog.
    if (e.key === 'Escape' && !e.repeat && ui.closeFinds()) { e.preventDefault(); return; }
    if (!ui.dialogOpen()) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return hear(e);   // typing in a dialog's own box
    if (!ui.dialogHears(e)) { if (['Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown'].includes(e.key) || /^[0-9]$/.test(e.key)) e.preventDefault(); return; }   // nor may it fall through to the buttons underneath
    hear(e);
  });
  function hear(e) {
    const pk = dialogQueue && dialogQueue.pick;
    if (pk) {
      // the picker: a number highlights its row (the same number again does it), arrows move, Enter does it
      const k = parseInt(e.key, 10);
      if (k >= 0 && k <= 9) { const i = (k + 9) % 10; if (pk.rows[i]) { e.preventDefault(); pk.choose(i); } return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pk.move(e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Enter') { e.preventDefault(); pk.go(); return; }
      if (e.key === ' ') return;
      if (e.key === 'Escape') { const rest = document.querySelectorAll('#dialog .dlg-choices .btn'); if (rest.length) { e.preventDefault(); rest[rest.length - 1].click(); } return; }   // the last one is leave
    }
    const rw = dialogQueue && dialogQueue.rows;
    if (rw) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rw.move(e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (rw.n === 1) rw.move(1); rw.go(); return; }
      if (e.key === '0' || e.key === 'Escape') { const B = document.querySelectorAll('#dialog .dlg-choices .btn'), b = e.key === '0' ? B[9] : B[B.length - 1]; if (b) { e.preventDefault(); b.click(); } return; }   // the last one is leave
    }
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      const btns = document.querySelectorAll('#dialog .dlg-choices .btn');
      if (btns.length === 1) { e.preventDefault(); btns[0].click(); }
      else if (e.key === 'Escape' && !(dialogQueue && dialogQueue.choices)) { e.preventDefault(); close(); }
      // a choice marked `esc: true` (e.g. Oswin's "goodbye") is what Escape picks when there are several, or a last choice that plainly leaves (LEAVE)
      else if (e.key === 'Escape' && dialogQueue && dialogQueue.choices) { let i = dialogQueue.choices.findIndex((c) => c && c.esc); if (i < 0) { const n = dialogQueue.choices.length - 1, c = dialogQueue.choices[n]; if (c && LEAVE.test(typeof c.label === 'function' ? c.label() : c.label)) i = n; } if (i >= 0 && btns[i]) { e.preventDefault(); btns[i].click(); } }
    }
    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= 9) {
      const btns = document.querySelectorAll('#dialog .dlg-choices .btn');
      // a choice marked `slow` has just taken the place of something else under the same number: a key pressed over and over doesn't pick it
      const ch = rw && dialogQueue.rows.at(num - 1); if (ch && ch.slow && ui.dialogAge() < 700) return e.preventDefault();
      if (btns[num - 1]) { e.preventDefault(); btns[num - 1].click(); }
    }
  }
})();
