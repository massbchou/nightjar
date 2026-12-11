// Timed buffs (potions, spells, anything temporary).
//   G.addBuff(id, seconds, stats?)  start a buff, or EXTEND it (seconds are added to what is left).
//                                   stats: same keys as item stats ({atk, def, hp, light, speed, regen, crit}).
//   G.buff(id)                      -> seconds left (0 if not active). Use as a boolean: if (G.buff('breath')) ...
//   G.removeBuff(id)                end it now.
//   G.activeBuffs()                 -> [{id, left, total, stats}]
// Persisted in G.state.buffs ({id: {left, total, stats}}). Buffs count down on game ticks (1/s) while
// the game is not paused (G.paused), so they do not run out during cutscenes or while the page is closed.
// Buff stats are added into G.stats() through the 'stats' event.
// Events: 'buff' (id, 'start' | 'extend' | 'end').
// Optional display names: G.buffNames[id] = 'feeling shiny' (used in the expiry toast).
(function () {
  const B = () => G.state.buffs || (G.state.buffs = {});
  G.buffNames = {};

  G.addBuff = (id, seconds, stats) => {
    if (!id || !(seconds > 0)) throw new Error('G.addBuff(id, seconds>0, stats?) got ' + id + ', ' + seconds);
    const b = B(), cur = b[id];
    if (cur) {
      cur.left += seconds; cur.total = Math.max(cur.total, cur.left);
      if (stats) cur.stats = stats;
      console.log('[buff] extended', id, 'to', cur.left, 's');
      G.emit('buff', id, 'extend');
    } else {
      b[id] = { left: seconds, total: seconds, stats: stats || null };
      console.log('[buff] start', id, seconds, 's', stats || '');
      G.emit('buff', id, 'start');
    }
    return b[id].left;
  };
  G.buff = (id) => { const x = B()[id]; return x ? x.left : 0; };
  G.removeBuff = (id) => {
    if (!B()[id]) return false;
    delete B()[id];
    if (G.state.hp > G.stats().maxHp) G.state.hp = G.stats().maxHp; // an hp buff ended
    console.log('[buff] end', id);
    G.emit('buff', id, 'end');
    return true;
  };
  G.activeBuffs = () => Object.keys(B()).map(id => Object.assign({ id }, B()[id]));

  G.on('stats', (st) => {
    const b = B();
    for (const id in b) {
      const s = b[id].stats; if (!s) continue;
      for (const k in s) { const key = k === 'hp' ? 'maxHp' : k; st[key] = (st[key] || 0) + s[k]; }
    }
  });

  G.on('tick', () => {
    if (G.paused) return;
    const b = B();
    for (const id of Object.keys(b)) {
      b[id].left -= 1;
      if (b[id].left <= 0) {
        // a buff record may carry its own endText ('' = no toast), e.g. a held breath (bell.js) is not a potion
        const endText = b[id].endText;
        G.removeBuff(id);
        if (G.ui && endText !== '') G.ui.toast(endText || ((G.buffNames[id] || id) + ' wears off.'));
      }
    }
  });
})();
