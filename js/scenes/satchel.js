// Satchel tab: three subscreens, switched by tabs at the top (docs/wiki/33-items-v2.md section 6).
//   gear:       a paper doll. The player's figure with a card per equipment slot (G.SLOTS, thirteen) around it;
//               clicking a slot lists the pieces you own for it (drawing, stat line, the `does` line as "While
//               you wear it: ...", wear / take off) in the side panel. A two-hander in hand empties the other
//               hand (its card says so). Three outfits remember what you wear in every slot and put it back on.
//   collection: the permanent items (G.isPermanent: key, passive or carried; they work just by being carried):
//               a grid of cards in the order found, then one EMPTY FRAME per permanent item not held yet (owner
//               decision 2026-11-28: how many exist and how many are missing, never their names). Above it the
//               "You can ..." line of everything you carry. A card shows its description, its "You can ..."
//               line and, for a verb item, its key.
//   things:     everything else: category tabs (all + G.ITEM_CATS except "carried"), the item list on the left
//               and a side panel on the right with the selected item's drawing, quantity, description, stat
//               line and buttons.
// A search box in the top row ([/] goes to it) looks through all three at once: name, words of the description, what it
// does, its slot and category. Each find says which screen it's on, and "show it there" goes to it (owner, 2026-12-28: "I
// bought a big hat from that bird in the log and I have no idea where or what it is").
// A stats strip (hp bar, attack, defense, light, speed, regen and crit when non-zero) shows on all three; light
// and regen say what they do on hover.
// Categories and drawings come from js/content/item-meta.js. The last subscreen, category, selected item, slot,
// selected permanent and the outfits are remembered in G.state.ui.satchel (so they survive tab switches and saves).
// Unlocked by G.give() on the first item. Item defs: see G.registerItem in 10-tech-contract.md.
// def.use() is responsible for its own consumption (call G.take) and messages.
(function () {
  // Slot ids are G.SLOTS (js/core/player.js). `area` places the card on the paper doll's grid.
  const SLOTS = {
    weapon: { label: 'hand', area: 'hand', empty: 'your bare fist', none: 'You have nothing to hit things with yet.' },
    head: { label: 'head', area: 'head', empty: 'just your hair', none: 'You have nothing to wear on your head yet.' },
    armor: { label: 'body', area: 'body', empty: 'a nightshirt', none: 'You have nothing to wear over your nightshirt yet.' },
    legs: { label: 'legs', area: 'legs', empty: 'bare knees', none: 'You have nothing for your legs yet. The nightshirt comes down to your knees.' },
    hands: { label: 'hands', area: 'hands', empty: 'bare hands', none: 'You have nothing to wear on your hands yet.' },
    feet: { label: 'feet', area: 'feet', empty: 'your socks', none: 'You have nothing for your feet yet, apart from socks.' },
    charm: { label: 'neck', area: 'neck', empty: 'a bare neck', none: 'You have nothing to hang round your neck yet.' },
    trinket: { label: 'charm', area: 'trinket', empty: 'no charm', none: 'You have no charms yet.' },
    lantern: { label: 'light', area: 'light', empty: 'no lantern', none: 'You have nothing to see by yet.' },
    offhand: { label: 'other hand', area: 'offhand', empty: 'nothing', none: 'You have nothing to hold in your other hand yet.' },
    ring: { label: 'ring', area: 'ring', empty: 'a bare finger', none: 'You have no rings yet.' },
    ring2: { label: 'other ring', area: 'ring2', empty: 'a bare finger', none: 'You have no rings yet.' },
    trinket2: { label: 'other charm', area: 'trinket2', empty: 'no charm', none: 'You have no charms yet.' },
    jar: { label: 'jar lid', area: 'jar', empty: 'the plain lid', none: 'You have nothing to fit on the jar yet.' },
  };
  const OUTFITS = 3;
  const STAT_LABELS = { atk: 'attack', def: 'defense', maxHp: 'max hp', hp: 'max hp', light: 'light', speed: 'speed', regen: 'regen', crit: 'crit' };
  // The player, for the middle of the paper doll: a child in a nightshirt.
  const FIGURE = [
    '    .--.    ',
    '   ( oo )   ',
    '    \\__/    ',
    '  .-\'  \'-.  ',
    ' / |    | \\ ',
    '\'  |    |  \'',
    '    |____|  ',
    '    | || |  ',
    '    |_||_|  ',
    '   (_/  \\_) ',
  ].join('\n');
  const EMPTY_QUIPS = ['Nothing but crumbs.', 'A bit of lint.', 'Nothing in here yet.'];

  let el = null;
  const E = G.esc;

  function view() {
    const u = G.state.ui || (G.state.ui = {});
    const v = u.satchel || (u.satchel = {});
    if (v.sub !== 'gear' && v.sub !== 'things' && v.sub !== 'collection') v.sub = 'things';
    if (v.cat !== 'all' && (v.cat === 'carried' || !G.ITEM_CATS.some(c => c.id === v.cat))) v.cat = 'all';
    if (!SLOTS[v.slot]) v.slot = 'weapon';
    if (!Array.isArray(v.outfits) || v.outfits.length !== OUTFITS) v.outfits = Array.from({ length: OUTFITS }, (_, i) => (Array.isArray(v.outfits) && v.outfits[i]) || null);
    return v;
  }

  const fmtNum = (v) => (Math.round(v * 100) / 100).toString();
  function statLine(stats) {
    if (!stats) return '';
    return Object.keys(stats).map(k => (stats[k] >= 0 ? '+' : '') + (k === 'crit' ? Math.round(stats[k] * 100) + '%' : stats[k]) + ' ' + (STAT_LABELS[k] || k)).join(', ');
  }
  function bar(v, max, w = 20) {
    const n = max > 0 ? Math.round(G.clamp(v / max, 0, 1) * w) : 0;
    return '[' + '#'.repeat(n) + '.'.repeat(w - n) + ']';
  }
  const slotOf = (id) => G.wornIn(id);
  const owned = () => Object.keys(G.state.inv).filter(id => G.state.inv[id] > 0 && G.data.items[id]);
  // sort by name without its article ('a fish' next to 'fishing rod', not under 'a')
  const sortName = (d) => d.name.replace(/^(a|an|the|some)\s+/i, '').toLowerCase();
  const byName = (a, b) => sortName(a).localeCompare(sortName(b));
  const desc = (d) => (typeof d.desc === 'function' ? d.desc() : d.desc) || 'Nothing special.';
  const the = (d) => d.name.replace(/^(a|an) /, 'the ');
  const isFixture = (id) => id.startsWith('pt-') || id.startsWith('_t_');
  // the verb a carried item gives (docs/wiki/33-items-v2.md 4b), or null
  const verbOf = (d) => (d.verb && G.data.verbs && G.data.verbs[d.verb]) || null;
  // "While you wear it: ..." for a worn piece with an ability (its `does`; until a zone agent writes one, its description)
  function wornDoes(d) {
    if (!d.ability) return null;
    const t = G.doesText(d);
    return t ? 'While you wear it: ' + t + '.' : desc(d);
  }

  // An item's own color, pushed lighter (night) or darker (dawn) until it reads against the background:
  // e.g. the feather of night (#3a3470) is almost black on the night background.
  function legible(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null;
    let rgb = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const dawn = G.ui.lightPage(); // a light background (dawn, unless soft daylight keeps it dark)
    const target = dawn ? 0 : 255, ok = (c) => (dawn ? lum(c) <= 0.16 : lum(c) >= 0.2);
    for (let i = 0; i < 10 && !ok(rgb); i++) rgb = rgb.map(v => Math.round(v + (target - v) * 0.15));
    return 'rgb(' + rgb.join(',') + ')';
  }
  function artEl(d, cls) {
    const art = G.itemArt(d.id);
    if (!art) return null; // only playtest fixtures (pt-*, _t_*) can lack art: boot validation enforces it for real items
    const pre = G.ui.el('pre', { class: 'sx-art ' + (cls || '') }, E(art));
    const c = legible(d.color); if (c) pre.style.color = c;
    return pre;
  }

  function hpHtml() {
    const st = G.stats(), hp = Math.floor(G.state.hp);
    const cls = hp < st.maxHp * 0.3 ? 'c-bad' : 'c-good';
    return '<span class="muted">hp</span> <span class="' + cls + '">' + bar(hp, st.maxHp) + '</span> ' + hp + ' / ' + st.maxHp;
  }
  function statsStrip() {
    const st = G.stats();
    const box = G.ui.el('div', { class: 'sx-strip' });
    const hp = G.ui.el('span', { class: 'sx-hp' }); hp.id = 'sx-hp'; hp.innerHTML = hpHtml();
    box.appendChild(hp);
    const parts = [['attack', fmtNum(st.atk)], ['defense', fmtNum(st.def)], ['light', fmtNum(st.light), lightHover(st)], ['speed', fmtNum(st.speed)]];
    if (st.regen) parts.push(['regen', fmtNum(st.regen) + '/s (out of a fight)', 'regen ' + fmtNum(st.regen) + '/s: you heal this much a second out of a fight (four times as fast once you have been calm a few seconds)']);
    if (st.crit) parts.push(['crit', Math.round(st.crit * 100) + '%']);
    for (const [k, v, title] of parts) {
      const sp = G.ui.el('span', { class: 'sx-stat' }, '<span class="muted">' + E(k) + '</span> ' + E(v));
      if (title) sp.title = title;
      box.appendChild(sp);
    }
    return box;
  }
  // What light does, with your numbers (docs/wiki/33-items-v2.md 1b): see, burn, dazzle.
  function lightHover(st) {
    const W = G.world; if (!W || !W.dazzleTime) return null;
    const light = st.light || 0, burn = 6 + st.atk + 2 * light;
    const second = G.hasAbility('burnflash') ? 'burns everything else for ' + Math.max(1, Math.round(burn / 2))
      : 'dazzles for ' + fmtNum(G.hasAbility('dazzle') ? W.DAZZLE_STUN : W.dazzleTime()) + ' s';
    return 'light ' + fmtNum(light) + ': you see ' + fmtNum(W.BASE_LIGHT + light) + ' steps; your flash burns shadows for ' + burn + ' and ' + second;
  }
  function tab(label, active, fn, extra) {
    const t = G.ui.el('span', { class: 'clickable sx-tab' + (active ? ' active' : '') + (extra ? ' ' + extra : '') }, E(label));
    t.addEventListener('click', fn);
    return t;
  }

  function render(opts) {
    if (!el) return;
    const v = view(), box = el.querySelector('.sx-search input'), typing = box && document.activeElement === box ? [box.selectionStart, box.selectionEnd] : null;   // the page is drawn afresh at every letter: keep the cursor in the box
    el.innerHTML = '';
    const top = G.ui.el('div', { class: 'sx-subs' });
    top.appendChild(tab('gear', v.sub === 'gear' && !query, () => { query = ''; v.sub = 'gear'; console.log('[satchel] view gear'); render(); }));
    top.appendChild(tab('collection', v.sub === 'collection' && !query, () => { query = ''; v.sub = 'collection'; console.log('[satchel] view collection'); render(); }));
    top.appendChild(tab('things', v.sub === 'things' && !query, () => { query = ''; v.sub = 'things'; console.log('[satchel] view things'); render(); }));
    for (const k of G.satchelLinks || []) if (k.if()) top.appendChild(tab(k.label, false, k.fn));   // screens of their own (js/content/longlog-crown.js)
    top.appendChild(searchBox());
    el.appendChild(top);
    el.appendChild(statsStrip());
    if (typing) { const i = el.querySelector('.sx-search input'); i.focus(); i.setSelectionRange(...typing); }
    if (query.trim()) renderSearch(); else if (v.sub === 'gear') renderGear(v); else if (v.sub === 'collection') renderCollection(v); else renderThings(v);
    // Narrow window: the side panel sits above (things) or below (gear) the list instead of beside it,
    // so bring it into view after a selection. At normal width it is sticky and already in view.
    if (opts && opts.reveal) {
      const p = el.querySelector('.sx-side');
      if (p) { const r = p.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight - 60) p.scrollIntoView({ block: 'nearest' }); }
    }
  }

  // ---------------- gear ----------------
  function piecesFor(slot) {
    const worn = G.state.equip[slot];
    return owned().map(G.item).filter(d => d.slot === G.slotKind(slot) && !G.isPermanent(d))
      .sort((a, b) => (b.id === worn) - (a.id === worn) || byName(a, b));
  }
  function wear(d, slot) { G.equip(d.id, slot); console.log('[satchel] equipped', d.id, 'in', slot); }
  function takeOff(slot) {
    const id = G.state.equip[slot]; if (!id) return;
    G.state.equip[slot] = null;
    console.log('[satchel] unequipped', id, 'from', slot);
    G.emit('item', id, 0);
  }
  const twoHander = () => { const w = G.equipped('weapon'); return w && w.twoHanded ? w : null; };

  // Outfits: what is worn in every slot, remembered; wearing one puts back every remembered piece you still own
  // (and empties the slots it had empty), so a thirteen-slot change before a fight is one click.
  function rememberOutfit(v, n) {
    v.outfits[n] = Object.assign({}, G.state.equip);
    console.log('[satchel] remembered outfit', n + 1 + ':', JSON.stringify(v.outfits[n]));
    render();
  }
  function wearOutfit(v, n) {
    const o = v.outfits[n] && Object.assign({}, v.outfits[n]); if (!o) return;
    const missing = [];
    // an outfit from before a slot existed says nothing about it (undefined), so what you wear there stays on. A piece
    // that has moved to another slot since goes there, and the slot it was remembered in is left alone too
    for (const sl of G.SLOTS) { const d = o[sl] && G.data.items[o[sl]]; if (!d || !d.slot || G.isPermanent(d) || d.slot === G.slotKind(sl)) continue; if (o[d.slot] === undefined) o[d.slot] = d.id; delete o[sl]; }
    // the weapon first, so a remembered other-hand piece is never put down by a two-hander going on after it
    for (const sl of ['weapon'].concat(G.SLOTS.filter(x => x !== 'weapon'))) {
      const id = o[sl]; if (id === undefined) continue;
      if (id == null) { const was = G.state.equip[sl]; if (was) { G.state.equip[sl] = null; G.emit('item', was, 0); } continue; }
      const d = G.data.items[id];
      if (!d || !G.has(id) || d.slot !== G.slotKind(sl) || !G.slotOpen(sl) || G.isPermanent(d)) { missing.push(id); continue; }
      if (G.state.equip[sl] !== id) G.equip(id, sl);
    }
    render();
    console.log('[satchel] wore outfit', n + 1 + (missing.length ? ' (no longer have or can\'t wear: ' + missing.join(', ') + ')' : ''));
  }
  function outfitRow(v) {
    const box = G.ui.el('div', { class: 'sx-outfits' });
    box.appendChild(G.ui.el('div', { class: 'muted' }, 'outfits'));
    for (let n = 0; n < OUTFITS; n++) {
      const row = G.ui.el('div', { class: 'sx-btns' });
      const b = G.ui.btn('wear outfit ' + (n + 1), () => wearOutfit(v, n));
      if (!v.outfits[n]) b.disabled = true;
      row.appendChild(b);
      row.appendChild(G.ui.btn('remember as ' + (n + 1), () => rememberOutfit(v, n), 'small'));
      box.appendChild(row);
    }
    return box;
  }

  function renderGear(v) {
    const body = G.ui.el('div', { class: 'sx-body sx-gear' });
    const left = G.ui.el('div', { class: 'sx-gearleft' });
    const doll = G.ui.el('div', { class: 'sx-doll' });
    doll.appendChild(G.ui.el('pre', { class: 'sx-figure' }, E(FIGURE)));
    const both = twoHander();
    for (const id of G.SLOTS) {
      if (!G.slotOpen(id)) continue;
      const sl = SLOTS[id];
      if (!sl) throw new Error('[satchel] slot ' + id + ' (G.SLOTS) has no entry in SLOTS in js/scenes/satchel.js');
      const d = G.equipped(id), n = piecesFor(id).length;
      const card = G.ui.el('div', { class: 'clickable sx-slotcard sx-at-' + sl.area + (v.slot === id ? ' active' : '') });
      card.style.gridArea = sl.area;
      card.appendChild(G.ui.el('div', { class: 'muted sx-slotlbl' }, E(sl.label) + (n > 1 ? ' <span class="sx-count">(' + n + ')</span>' : '')));
      const emptyText = id === 'offhand' && both ? '(both hands on ' + the(both) + ')' : sl.empty;
      const name = G.ui.el('div', { class: 'sx-slotname' + (d ? '' : ' muted') }, E(d ? d.name : emptyText));
      if (d) { const c = legible(d.color); if (c) name.style.color = c; }
      card.appendChild(name);
      card.addEventListener('click', () => { v.slot = id; render({ reveal: true }); });
      doll.appendChild(card);
    }
    left.appendChild(doll);
    left.appendChild(outfitRow(v));
    body.appendChild(left);

    const side = G.ui.el('div', { class: 'panel sx-side' });
    const sl = SLOTS[v.slot], pieces = piecesFor(v.slot);
    side.appendChild(G.ui.el('div', { class: 'c-acc sx-sidehead' }, E(sl.label)));
    if (v.slot === 'offhand' && both) side.appendChild(G.ui.el('div', { class: 'muted sx-text' }, E('Both your hands are on ' + the(both) + '.')));
    if (!pieces.length) side.appendChild(G.ui.el('div', { class: 'muted sx-text' }, E(sl.none)));
    const grid = G.ui.el('div', { class: 'sx-pieces' });
    for (const d of pieces) {
      const isOn = G.state.equip[v.slot] === d.id, other = !isOn && slotOf(d.id);   // other: on the other finger
      const card = G.ui.el('div', { class: 'sx-piece' + (isOn ? ' on' : '') });
      const art = artEl(d); if (art) card.appendChild(art);
      card.appendChild(G.ui.el('div', { class: 'sx-piecename' }, E(d.name)));
      const st = statLine(G.pieceStats(d.id));
      if (st) card.appendChild(G.ui.el('div', { class: 'c-good sx-text' }, E(st)));
      const does = wornDoes(d);
      if (does) card.appendChild(G.ui.el('div', { class: 'muted sx-text sx-ability' }, E(does)));
      // a two-hander and the other hand: say what wearing this would put down
      const clash = !isOn && G.handsClash(d);
      if (clash) card.appendChild(G.ui.el('div', { class: 'c-acc sx-text sx-clash' }, E((d.twoHanded ? 'takes both hands' : 'takes the other hand') + ': wearing it puts down ' + the(G.item(clash)))));
      else if (d.twoHanded) card.appendChild(G.ui.el('div', { class: 'muted sx-text sx-clash' }, 'takes both hands'));
      const row = G.ui.el('div', { class: 'sx-btns' });
      if (isOn) {
        row.appendChild(G.ui.el('span', { class: 'c-ff sx-tag' }, 'wearing'));
        row.appendChild(G.ui.btn('take off', () => takeOff(v.slot)));
      } else {
        if (other) row.appendChild(G.ui.el('span', { class: 'muted sx-tag' }, 'on your other hand'));
        row.appendChild(G.ui.btn(other ? 'move it here' : 'wear', () => wear(d, v.slot)));
      }
      card.appendChild(row);
      grid.appendChild(card);
    }
    side.appendChild(grid);
    body.appendChild(side);
    el.appendChild(body);
  }

  // ---------------- collection ----------------
  // Permanent items you hold, in the order you first got them (G.state.everHad keeps that order).
  function heldPermanents() {
    const held = owned().map(G.item).filter(d => G.isPermanent(d) && !isFixture(d.id));
    const order = Object.keys(G.state.everHad || {});
    const rank = (d) => { const i = order.indexOf(d.id); return i < 0 ? 1e9 : i; };
    return held.sort((a, b) => rank(a) - rank(b) || byName(a, b));
  }
  // Every permanent item the game has (for the empty frames). Test fixtures don't count.
  const allPermanents = () => Object.keys(G.data.items).filter(id => !isFixture(id) && G.isPermanent(G.data.items[id]));
  // The keys the things you hold answer to. What each does is on its own card (this used to read every one of them out in a sentence).
  function keysLine(held) {
    const keys = held.map(verbOf).filter(Boolean).map((vb) => '[' + vb.key + '] ' + vb.name);
    return keys.length ? G.ui.el('div', { class: 'sx-text sx-always' }, E(keys.join('   '))) : null;
  }
  function renderCollection(v) {
    const held = heldPermanents(), total = allPermanents().length;
    el.appendChild(G.ui.el('div', { class: 'muted sx-text sx-collhead' }, E(held.length + ' of ' + total + ' things that work just by being carried')));
    const keys = keysLine(held); if (keys) el.appendChild(keys);
    if (!held.some(d => d.id === v.perm)) v.perm = held.length ? held[0].id : null;
    const body = G.ui.el('div', { class: 'sx-body sx-collection' });
    const grid = G.ui.el('div', { class: 'sx-coll' });
    for (const d of held) {
      const card = G.ui.el('div', { class: 'clickable sx-card' + (v.perm === d.id ? ' sel' : '') });
      const art = artEl(d, 'sx-art-card'); if (art) card.appendChild(art);
      const vb = verbOf(d);
      card.appendChild(G.ui.el('div', { class: 'sx-cardname' }, E(d.name) + (vb ? ' <span class="c-ff sx-key">' + E(vb.name + ' [' + vb.key + ']') + '</span>' : '')));
      card.addEventListener('click', () => { v.perm = d.id; console.log('[satchel] collection', d.id); render({ reveal: true }); });
      grid.appendChild(card);
    }
    // one empty frame per permanent item not held: how many there are to find, never what they are
    for (let k = held.length; k < total; k++) grid.appendChild(G.ui.el('div', { class: 'sx-card sx-frame', 'aria-label': 'not found yet' }, '<pre class="sx-art sx-art-card"> </pre><div class="sx-cardname">&nbsp;</div>'));
    body.appendChild(grid);
    const side = G.ui.el('div', { class: 'panel sx-side' });
    const d = v.perm && G.data.items[v.perm];
    if (!d) side.appendChild(G.ui.el('div', { class: 'muted' }, E('Nothing yet. The frames are for things you haven\'t found.')));
    else {
      const art = artEl(d, 'sx-art-big'); if (art) side.appendChild(art);
      side.appendChild(G.ui.el('div', { class: 'c-acc sx-sidehead' }, E(d.name)));
      const [, about, how] = /^([\s\S]*?)(?:\s*(\((?:use it|in the realm)[\s\S]*\)))?$/.exec(desc(d));   // "(use it: ...)" gets a line of its own
      side.appendChild(G.ui.el('div', { class: 'sx-text' }, E(about)));
      if (how) side.appendChild(G.ui.el('div', { class: 'c-good sx-text' }, E(how.slice(1, -1))));
      const st = statLine(d.stats);
      if (st) side.appendChild(G.ui.el('div', { class: 'c-good sx-text' }, E(st) + ' <span class="muted">(just by carrying it)</span>'));
      const t = G.doesText(d);
      if (t) side.appendChild(G.ui.el('div', { class: 'c-good sx-text sx-ability' }, 'You can ' + E(t) + '.'));
      const vb = verbOf(d);
      if (vb) side.appendChild(G.ui.el('div', { class: 'c-ff sx-text sx-verb' }, E('Out in the world, press ' + vb.key + ' to ' + vb.name + '.')));
      if (d.use) { const row = G.ui.el('div', { class: 'sx-btns' }); row.appendChild(G.ui.btn('use', () => { console.log('[satchel] use', d.id); d.use(); render(); }, 'ffbtn')); side.appendChild(row); }
    }
    body.appendChild(side);
    el.appendChild(body);
  }

  // ---------------- things ----------------
  // one thing, in the side panel. there: a way to the screen it's kept on (from the search)
  function aboutPanel(d, none, there) {
    const side = G.ui.el('div', { class: 'panel sx-side sx-side-first' });
    if (!d) side.appendChild(G.ui.el('div', { class: 'muted' }, E(none)));
    else {
      const art = artEl(d, 'sx-art-big'); if (art) side.appendChild(art);
      side.appendChild(G.ui.el('div', { class: 'c-acc sx-sidehead' }, E(d.name)));
      const q = G.qty(d.id), worn = slotOf(d.id);
      const cat = G.ITEM_CATS.find(c => c.id === G.itemCat(d.id));
      const meta = [q > 1 ? 'you have ' + q : null, cat ? cat.label + (d.slot && SLOTS[d.slot] ? ' (' + SLOTS[d.slot].label + ')' : '') : null].filter(Boolean);
      if (meta.length) side.appendChild(G.ui.el('div', { class: 'muted' }, E(meta.join(' · '))));
      const [, about, how] = /^([\s\S]*?)(?:\s*(\((?:use it|in the realm)[\s\S]*\)))?$/.exec(desc(d));   // "(use it: ...)" gets a line of its own
      side.appendChild(G.ui.el('div', { class: 'sx-text' }, E(about)));
      if (how) side.appendChild(G.ui.el('div', { class: 'c-good sx-text' }, E(how.slice(1, -1))));
      const st = statLine(d.stats);
      if (st) side.appendChild(G.ui.el('div', { class: 'c-good sx-text' }, E(st)));
      const does = d.slot && wornDoes(d);
      if (does && G.doesText(d)) side.appendChild(G.ui.el('div', { class: 'muted sx-text sx-ability' }, E(does)));
      const vb = verbOf(d);
      if (vb) side.appendChild(G.ui.el('div', { class: 'c-ff sx-text sx-verb' }, E('Out in the world, press ' + vb.key + ' to ' + vb.name + '.')));
      const row = G.ui.el('div', { class: 'sx-btns' });
      if (there) row.appendChild(G.ui.btn('show it there', there));
      if (d.use) row.appendChild(G.ui.btn('use', () => { console.log('[satchel] use', d.id); d.use(); render(); }, 'ffbtn'));
      if (worn) row.appendChild(G.ui.btn('take off', () => takeOff(worn)));
      else if (d.slot) row.appendChild(G.ui.btn('wear', () => wear(d)));
      if (row.childNodes.length) side.appendChild(row);
    }
    return side;
  }

  // ---------------- search ----------------
  function placeOf(d) {   // { text, go }: which screen it's on, in words, and how to get there
    const v = view();
    if (G.isPermanent(d)) return { text: 'collection', go: () => { v.sub = 'collection'; v.perm = d.id; } };
    if (d.slot && SLOTS[d.slot]) { const w = slotOf(d.id); return { text: 'gear, ' + SLOTS[w || d.slot].label + (w ? ' (worn)' : ''), go: () => { v.sub = 'gear'; v.slot = w || d.slot; } }; }
    const c = G.ITEM_CATS.find((q) => q.id === G.itemCat(d.id)); return { text: 'things' + (c ? ', ' + c.label : ''), go: () => { v.sub = 'things'; v.cat = c ? c.id : 'all'; v.sel = d.id; } };
  }
  let query = '', found = null;   // what's typed, and the one chosen among the finds
  function finds() {   // names first, then where only the description says it; every word typed has to be somewhere
    const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((w) => new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), rank = [];   // from the start of a word: "hat" isn't in "that"
    for (const d of owned().map(G.item)) {
      const name = d.name.toLowerCase(), all = [name, desc(d), d.slot || d.ability ? G.doesText(d) || '' : '', placeOf(d).text, statLine(d.stats)].join(' ').toLowerCase();
      if (words.every((w) => w.test(all))) rank.push({ d, r: words.every((w) => w.test(name)) ? 0 : 1 });
    }
    return rank.sort((a, b) => a.r - b.r || byName(a.d, b.d)).map((q) => q.d);
  }
  function renderSearch() {
    const got = finds(); if (!got.some((d) => d.id === found)) found = got.length ? got[0].id : null;
    const body = G.ui.el('div', { class: 'sx-body sx-found' }), list = G.ui.el('div', { class: 'sx-list' });
    if (!got.length) list.appendChild(G.ui.el('div', { class: 'muted' }, 'You have nothing like that.'));
    for (const d of got) {
      const q = G.qty(d.id), line = G.ui.el('div', { class: 'clickable sx-item' + (found === d.id ? ' sel' : '') }, '<span class="muted sx-q">' + (q > 1 ? E(String(q)) + ' x' : '') + '</span> <span class="sx-name">' + E(d.name) + '</span> <span class="muted">' + E(placeOf(d).text) + '</span>');
      line.addEventListener('click', () => { found = d.id; render({ reveal: true }); }); list.appendChild(line);
    }
    const d = found && G.item(found); body.appendChild(list);
    body.appendChild(aboutPanel(d, 'Try part of a name, or what it does.', d && (() => { const p = placeOf(d); query = ''; p.go(); console.log('[satchel] show', d.id, 'in', p.text); render({ reveal: true }); })));
    el.appendChild(body);
  }
  function searchBox() {
    const box = G.ui.el('span', { class: 'sx-search' }), i = G.ui.el('input', { type: 'text', placeholder: 'search [/]', 'aria-label': 'search your satchel', spellcheck: 'false', autocomplete: 'off' }); i.value = query;
    i.addEventListener('input', () => { query = i.value; render(); });
    i.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); query = ''; i.blur(); render(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const l = finds(), at = l.findIndex((d) => d.id === found) + (e.key === 'ArrowDown' ? 1 : -1); if (l[at]) { found = l[at].id; render(); } }
    });
    box.appendChild(i); if (query) { const x = G.ui.btn('clear', () => { query = ''; render(); }, 'small'); box.appendChild(x); } return box;
  }
  window.addEventListener('keydown', (e) => { if (e.key !== '/' || !visible() || e.metaKey || e.ctrlKey || e.altKey || G.ui.dialogOpen() || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; e.preventDefault(); el.querySelector('.sx-search input').focus(); });

  function renderThings(v) {
    // permanent items live on the collection screen, not here
    const items = owned().map(G.item).filter(d => !G.isPermanent(d) || isFixture(d.id));
    const catOf = (d) => G.itemCat(d.id);
    const CATS = G.ITEM_CATS.filter(c => c.id !== 'carried');
    const cats = G.ui.el('div', { class: 'sx-subs sx-cats' });
    cats.appendChild(tab('all ' + items.length, v.cat === 'all', () => { v.cat = 'all'; render(); }, 'small'));
    for (const c of CATS) {
      const n = items.filter(d => catOf(d) === c.id).length;
      cats.appendChild(tab(c.label + ' ' + n, v.cat === c.id, () => { v.cat = c.id; console.log('[satchel] category', c.id); render(); }, 'small' + (n ? '' : ' none')));
    }
    el.appendChild(cats);

    // groups to list: one per category in 'all' (with headers), or just the chosen one
    const slotRank = (d) => (d.slot ? G.SLOTS.indexOf(d.slot) : 99);
    const sortCat = (cat, list) => list.sort(cat === 'gear' ? (a, b) => slotRank(a) - slotRank(b) || byName(a, b) : byName);
    const groups = [];
    for (const c of CATS) if (v.cat === 'all' || v.cat === c.id) groups.push({ label: c.label, list: sortCat(c.id, items.filter(d => catOf(d) === c.id)) });
    if (v.cat === 'all') groups.push({ label: 'test fixtures', list: items.filter(d => !catOf(d)).sort(byName) }); // pt-* / _t_* only
    const shown = groups.flatMap(g => g.list);
    if (!shown.some(d => d.id === v.sel)) v.sel = shown.length ? shown[0].id : null;

    const body = G.ui.el('div', { class: 'sx-body sx-things' });
    const list = G.ui.el('div', { class: 'sx-list' });
    if (!items.length) list.appendChild(G.ui.el('div', { class: 'muted' }, E(EMPTY_QUIPS[G.state.playTime % EMPTY_QUIPS.length])));
    else if (!shown.length) list.appendChild(G.ui.el('div', { class: 'muted' }, 'You have nothing like that.'));
    for (const g of groups) {
      if (!g.list.length) continue;
      if (v.cat === 'all') list.appendChild(G.ui.el('div', { class: 'sx-h' }, '-- ' + E(g.label) + ' --'));
      for (const d of g.list) {
        const q = G.qty(d.id);
        const line = G.ui.el('div', { class: 'clickable sx-item' + (v.sel === d.id ? ' sel' : '') });
        line.appendChild(G.ui.el('span', { class: 'muted sx-q' }, q > 1 ? E(String(q)) + ' x' : ''));
        line.append(' ');
        line.appendChild(G.ui.el('span', { class: 'sx-name' }, E(d.name)));
        if (slotOf(d.id)) line.appendChild(G.ui.el('span', { class: 'c-ff sx-tag' }, ' (worn)'));
        line.addEventListener('click', () => { v.sel = d.id; render({ reveal: true }); });
        list.appendChild(line);
      }
    }

    const side = aboutPanel(v.sel && G.data.items[v.sel], items.length ? '(Click a thing to look at it.)' : 'Your satchel is empty.');
    body.appendChild(list);
    body.appendChild(side);
    el.appendChild(body);
  }

  G.registerTab({
    id: 'satchel', label: 'satchel', order: 20,
    init(e) { el = e; },
    show() { query = ''; render(); },
  });
  const visible = () => el && G.state.tab === 'satchel';
  G.on('item', () => { if (visible()) render(); });
  G.on('tick', () => { if (visible()) { const h = el.querySelector('#sx-hp'); if (h) h.innerHTML = hpHtml(); } });
  G.on('reset', () => { el = null; });
})();
