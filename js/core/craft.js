// What loot is for, as data: grafts (a skill tree), wants, upgrades, graded gear and boss rematches. Design and reasons:
// docs/wiki/47-long-log.md; how a later area plugs in: "Adding an area's set" in docs/wiki/10-tech-contract.md.
// NOTHING IN THIS FILE NAMES AN AREA, A PERSON OR A BOSS. A new area is new content files that call:
//
//   G.registerBough({ id, name, color, order, desc, if?: () => bool, slot?: degrees })   `if`: whether it is on the tree yet
//   G.registerSkill({ id, bough, name, desc, kind: 'bud'|'flower'|'fork', at: [x, y], after?: [ids], fork?: 'group',
//                     cost: {fireflies?, items?}, swap?: cost, stats?, ability?, tune?: {key: (v) => v} })
//        A skill is open once any skill in `after` is learnt (none listed: at once). Of the skills that share a `fork`
//        one works at a time: the first is learnt for `cost`, changing to another costs `swap`.
//   G.registerWant({ id, who, order?, if?, show?: true, need: {items?, fireflies?}, label, short, ask, thanks, give?: [{id, q}],
//                    choose?: () => [{id, q}], onMet?, again?: want id it follows, token?: () => any })
//                    name?, art?, asking?, plain?, offBoard? })
//        `short`: what is wanted, in a few words (the board shows it). `label`: the choice when you can meet it; `asking`: the
//        choice when you can't. `name`, `art`: who, as shown. `plain`: its label says what it costs already. `show`: the things
//        are shown, not taken. `offBoard`: never hung on the board. A want is met once; one with `again` opens after that want
//        is met and can be met once for each new value of `token()`. It is asked in talk: G.twilight.askFor(who).
//   G.registerUpgrade({ id, who, from, to, cost, if?, line? })      the old piece goes in, the better one comes out
//   G.upgradeStock(who, ...ids?)                                    their shop rows (all of who's so far, or the ones named)
//   G.registerRematch({ id, zone, pct, name, won?: () => bool, rounds?: {n: {name, setup(e, z)}}, drops(n, how) })
//   item def `graded: { by: rematch id, pct, steps? }`              a piece whose numbers rise with its grade
//   G.addStock(shopId, [shop items])                                more goods for a shop another file registered
//   G.registerFlow({ id, in: [ids], out: [ids], once? })            what code gives for what, where no table says it
//                                                                   (tools/loop-check.js; 'fireflies' is an id here)
//   G.addTune(key, (v) => v)  and  G.tune(key, base)                a number that skills, gear and potions may change
// Saved in G.state: skills {id: true}, wants {id: {n, token}}, grade and gradeOver {itemId: n},
// twice: the one bough that may have both sides of its fork (js/content/far/prizes.js);
// rematch {id: {wins, out}}: wins so far, and whether it has been called and not yet beaten.
(function () {
  const D = G.data, S = () => G.state;
  for (const k of ['boughs', 'skills', 'wants', 'upgrades', 'rematches', 'flows']) D[k] = D[k] || {};
  const log = (...a) => console.log('[craft]', ...a);
  const reg = (kind, what) => (def) => {
    if (!def || !def.id) throw new Error('[craft] ' + what + ' needs an id');
    if (D[kind][def.id]) throw new Error('[craft] ' + what + ' "' + def.id + '" is registered twice');
    D[kind][def.id] = def; learnt = null; return def;
  };
  let learnt = null;   // cached list of the skill defs working now; null: work it out again
  G.registerBough = reg('boughs', 'a bough'); G.registerSkill = reg('skills', 'a skill'); G.registerWant = reg('wants', 'a want');
  G.registerUpgrade = reg('upgrades', 'an upgrade'); G.registerRematch = reg('rematches', 'a rematch'); G.registerFlow = reg('flows', 'a flow');
  const sorted = (o) => Object.values(o).sort((a, b) => (a.order || 0) - (b.order || 0));

  // ---------------------------------------------------------------- numbers other things may change
  const tunes = {};
  G.addTune = (key, fn) => { (tunes[key] = tunes[key] || []).push(fn); };
  G.tune = (key, base) => {
    let v = base; for (const fn of tunes[key] || []) v = fn(v);
    for (const k of G.skills.on()) if (k.tune && k.tune[key]) v = k.tune[key](v);
    return v;
  };

  // ---------------------------------------------------------------- skills
  const has = (id) => !!(S().skills && S().skills[id]);
  const cost = (c) => { const v = typeof c === 'function' ? c() : c || {}; return { fireflies: v.fireflies || 0, items: Object.assign({}, v.items || {}) }; };
  const K = G.skills = {
    has,
    on: () => (learnt || (learnt = Object.values(D.skills).filter((d) => S() && has(d.id)))),
    boughs: () => sorted(D.boughs).filter((b) => !b.if || b.if()),
    all: () => Object.values(D.skills).filter((d) => { const b = D.boughs[d.bough]; return !b || !b.if || b.if(); }),   // the ones on the tree
    of: (bough) => Object.values(D.skills).filter((d) => d.bough === bough),
    rival: (d) => (d.fork && S().twice !== d.bough ? Object.values(D.skills).find((o) => o.fork === d.fork && o.id !== d.id && has(o.id)) || null : null),
    open: (d) => !(d.after && d.after.length) || d.after.some(has),
    // what learning (or changing to) it costs now
    cost: (d) => cost(K.rival(d) ? d.swap : d.cost),
    // null, or why not: 'has' | 'shut' | 'poor'
    why: (d) => (has(d.id) ? 'has' : !K.open(d) ? 'shut' : G.canPay(K.cost(d)) ? null : 'poor'),
    learn(id) {
      const d = D.skills[id]; if (!d) throw new Error('[craft] no skill "' + id + '"');
      if (K.why(d)) return false; const old = K.rival(d); if (!G.pay(K.cost(d))) return false;
      if (old) delete S().skills[old.id]; S().skills[id] = true; learnt = null;
      log(old ? 'changed ' + old.id + ' for' : 'learnt', id); G.emit('skill', id, old && old.id); G.emit('item', id, 0); return true;
    },
  };
  G.on('load', () => { learnt = null; }); G.on('boot', () => { learnt = null; });
  // G.hasAbility and G.abilitySource (js/core/player.js) ask here too
  G.grantedBy = (ability) => K.on().find((d) => d.ability === ability) || null;

  // ---------------------------------------------------------------- wants
  const rec = (id) => (S().wants && S().wants[id]) || null;
  const N = G.wants = {
    met: (id) => (rec(id) ? rec(id).n : 0),
    // does this person want it now (whether or not you have it)
    open(w) {
      if (w.if && !w.if()) return false;
      if (!w.again) return !N.met(w.id);
      if (!N.met(w.again)) return false; const r = rec(w.id); return !r || !w.token || r.token !== w.token();
    },
    of: (who) => sorted(D.wants).filter((w) => w.who === who && N.open(w)),
    all: () => sorted(D.wants),
    canMeet: (w) => { const c = cost(w.need); return w.show ? Object.keys(c.items).every((i) => G.has(i, c.items[i])) : G.canPay(c); },
    meet(id, pick) {
      const w = D.wants[id]; if (!w) throw new Error('[craft] no want "' + id + '"');
      if (!N.open(w) || !N.canMeet(w)) return false;
      const opts = w.choose ? w.choose() : null; if (opts && !opts[pick]) throw new Error('[craft] want "' + id + '" needs a choice of ' + opts.length);
      if (!w.show && !G.pay(cost(w.need))) return false;
      S().wants[id] = { n: N.met(id) + 1, token: w.token ? w.token() : null };
      for (const g of (w.give || []).concat(opts ? [opts[pick]] : [])) G.give(g.id, g.q || 1);
      if (w.onMet) w.onMet(); log('want met', id, 'x' + N.met(id)); G.emit('want', id, w); return true;
    },
  };

  // ---------------------------------------------------------------- upgrades: rows for the shop of whoever does them
  // Brannoch's tempering stays behind when something from home is made into something of the realm's, which can't be tempered
  const keepsTemper = (u) => !G.item(u.to).graded || !!G.item(u.from).graded;
  G.upgradeStock = (who, ...ids) => Object.values(D.upgrades).filter((u) => u.who === who && (!ids.length || ids.includes(u.id))).map((u) => ({
    service: true, key: 'up_' + u.id, verb: 'make',
    if: () => G.has(u.from) && !G.has(u.to) && (!u.if || u.if()),
    name: () => G.item(u.to).name, desc: () => {
      const t = G.item(u.to), f = G.item(u.from), n = (d) => Object.entries(d.stats || {}).map(([k, v]) => k + ' ' + v).join(', '), txt = (d) => (typeof d.desc === 'function' ? d.desc() : d.desc);
      return [(n(t) ? n(t) + (n(f) ? ' (now ' + n(f) + ')' : '') + '\n' : '') + 'Uses up ' + (f.baseName || f.name).replace(/^(a|an) /, 'the ') + ' you have.' + (!keepsTemper(u) && S().temper && S().temper[u.from] ? ' Its tempering won\'t carry over.' : V.of(u.from) > 1 ? ' Its grade won\'t carry over.' : ''), G.doesText(t) ? 'While you wear it: ' + G.doesText(t) + '.' : '', txt(t)].filter(Boolean).join('\n\n');
    },
    cost: u.cost, line: u.line,
    onBuy: () => {
      const worn = Object.keys(S().equip).find((sl) => S().equip[sl] === u.from);
      G.take(u.from, 1); G.give(u.to, 1); const t = keepsTemper(u) && S().temper && S().temper[u.from]; if (t && !G.has(u.from)) { S().temper[u.to] = Math.max(t, S().temper[u.to] || 0); delete S().temper[u.from]; }
      if (worn && !S().equip[worn] && !G.wornIn(u.to)) G.equip(u.to, worn); log('upgraded', u.from, '->', u.to); G.emit('upgrade', u.id, u);
    } }));

  // ---------------------------------------------------------------- more goods for a shop
  const waiting = [];
  const stock = (id, items) => { const sh = D.shops[id]; if (!sh) return false;
    for (const it of items) if (it.key && sh.items.some((o) => o.key === it.key)) throw new Error('[craft] shop ' + id + ' already has a row "' + it.key + '"');
    sh.items.push(...items); return true; };
  G.addStock = (id, items) => { if (!stock(id, items)) waiting.push([id, items]); };
  G.on('boot', () => { for (const [id, items] of waiting.splice(0)) if (!stock(id, items)) setTimeout(() => { throw new Error('[craft] stock for a shop nobody registered: ' + id); }); });

  // ---------------------------------------------------------------- rematches and the pieces made from them
  const book = (id) => { const d = D.rematches[id]; if (!d) throw new Error('[craft] no rematch "' + id + '"'); const all = S().rematch, b = all[id] || (all[id] = { wins: 0, out: false }); if (!b.wins && d.won && d.won()) b.wins = 1; return b; };   // the first win is the fight's own (won), not counted here
  const R = G.rematch = {
    wins: (id) => book(id).wins, called: (id) => !!book(id).out,
    call(id) { book(id).out = true; log('called', id, 'round', book(id).wins); },
    dismiss(id) { book(id).out = false; },
    // what hp and blows are multiplied by in the fight in hand: one plain percentage a win, without end
    scale: (id, n) => 1 + D.rematches[id].pct * (n == null ? book(id).wins : n),   // n: as if you had won that often (the court in the far hedges)
    // what the rounds have added by now: every entry of `rounds` numbered up to the wins, in order (owner, 2026-12-24: "they
    // just compound"). Runs each one's setup, and returns them
    setup(id, e, z, as) { const n = as == null ? book(id).wins : as, r = D.rematches[id].rounds || {}, on = Object.keys(r).map(Number).filter((k) => k <= n).sort((a, b) => a - b).map((k) => r[k]); for (const t of on) if (t.setup) t.setup(e, z); if (on.length) log(id, 'round', n, 'with:', on.map((t) => t.name).join('; ')); return on; },
    // counts the win and gives this round's drops: [{id, q}]. how: a record of the fight, for challenge drops
    win(id, how, tell) {   // tell(got, wins): said before anything is put in your hands
      const b = book(id), n = b.wins; b.wins++; b.out = false; const got = D.rematches[id].drops(n, how || {}) || []; if (tell) tell(got, b.wins); for (const g of got) G.give(g.id, g.q || 1); log(id, 'beaten,', b.wins, 'times; gave', JSON.stringify(got), JSON.stringify(how || {})); G.emit('rematch', id, b.wins, how, got); return got; },
  };
  const graded = (id) => { const d = D.items[id]; return d && d.graded ? d.graded : null; };
  const V = G.grades = {
    of: (id) => (graded(id) ? (S().grade && S().grade[id]) || 1 : 0),
    cap: (id) => { const g = graded(id); return g ? (g.most || Math.max(1, R.wins(g.by))) + ((S().gradeOver && S().gradeOver[id]) || 0) : 0; },
    raise(id) { if (V.of(id) >= V.cap(id)) return false; S().grade[id] = V.of(id) + 1; log('grade', id, S().grade[id]); G.emit('item', id, 0); return true; },
    over(id, n = 1) { S().gradeOver[id] = (S().gradeOver[id] || 0) + n; },   // n steps past the cap, on one piece
  };
  G.on('stats', (st) => {
    for (const d of K.on()) for (const k in d.stats || {}) { const key = k === 'hp' ? 'maxHp' : k; st[key] = (st[key] || 0) + d.stats[k]; }
    for (const sl in S().equip) {
      const id = S().equip[sl], g = id && graded(id); if (!g) continue; const more = g.pct * (V.of(id) - 1), s = D.items[id].stats || {};
      if (more > 0) for (const k in s) { const key = k === 'hp' ? 'maxHp' : k, v = s[k] * more; st[key] += Number.isInteger(s[k]) ? Math.round(v) : v; }
      if (g.stats) { const x = g.stats(V.of(id)) || {}; for (const k in x) { const key = k === 'hp' ? 'maxHp' : k; st[key] = (st[key] || 0) + x[k]; } }
    }
  });

  // ---------------------------------------------------------------- checks at boot: thrown from a timer, like the other boot checks
  G.validateCraft = () => {
    const errs = [], item = (id, by) => { if (!D.items[id]) errs.push(by + ' names an item that is not registered: ' + id); };
    const costs = (c, by) => { if (typeof c !== 'function') for (const i in cost(c).items) item(i, by); };
    for (const d of Object.values(D.skills)) {
      const by = 'skill ' + d.id; if (!D.boughs[d.bough]) errs.push(by + ' is on no bough: ' + d.bough);
      if (!['bud', 'flower', 'fork'].includes(d.kind) || !d.name || !d.desc || !d.cost || !Array.isArray(d.at)) errs.push(by + ' needs kind, name, desc, cost and at');
      for (const a of d.after || []) if (!D.skills[a]) errs.push(by + ' comes after a skill that is not registered: ' + a);
      if (d.fork && (!d.swap || !Object.values(D.skills).some((o) => o.fork === d.fork && o.id !== d.id))) errs.push(by + ' is a fork with no other side or no swap cost');
      if (d.ability && !G.ABILITIES[d.ability]) errs.push(by + ' gives an unknown ability: ' + d.ability); costs(d.cost, by);
    }
    for (const w of Object.values(D.wants)) { const by = 'want ' + w.id; if (!w.who || !w.need || !w.label || !w.short || !w.ask || !w.thanks) errs.push(by + ' needs who, need, label, short, ask and thanks'); costs(w.need, by); for (const g of w.give || []) item(g.id, by); if (w.again && !D.wants[w.again]) errs.push(by + ' follows no want: ' + w.again); }
    for (const u of Object.values(D.upgrades)) { const by = 'upgrade ' + u.id; item(u.from, by); item(u.to, by); costs(u.cost, by); if (D.items[u.from] && D.items[u.to] && D.items[u.from].slot !== D.items[u.to].slot) errs.push(by + ' changes slot'); }
    for (const r of Object.values(D.rematches)) if (!(r.pct > 0) || typeof r.drops !== 'function') errs.push('rematch ' + r.id + ' needs pct and drops');
    for (const id in D.items) { const g = D.items[id].graded; if (g && (!D.rematches[g.by] || !(g.pct > 0))) errs.push('graded item ' + id + ' needs a registered rematch in `by`, and pct'); }
    return errs;
  };
  G.on('boot', () => { const errs = G.validateCraft(); if (errs.length) setTimeout(() => { throw new Error('[craft] ' + errs.join('; ')); }); });
})();
