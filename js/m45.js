'use strict';
// ===== m45 (t416u "make the pick ups more random ... show the differences before you grab it") =====
// 1) DROPS (?m45drops=0): boss pick screens + weapon caches draw weapons from the SAME pool as before (whatever you have unlocked at the
//    Altar: isUnlocked + the weapon's own ok(); crossbow II/III tier-ups, Abyss loot, elite spoils and Daily Descent untouched) but:
//    - weighted pick: a weapon not yet offered this run x3, the one offered on the last screen x0.25, a weapon you already took this run
//      (stages 1-5) x0.2, the least-offered slot (sword / whip / ranged) x1.5. No crossbow bias (old: forced on S1, 55% S2-3, 60% of caches).
//    - bad-luck protection = the weighting above, applied ONLY inside the weapon slots the game already offers. m45 never adds, removes or
//      replaces a boon / relic / health card (t420u "keep the boons for the progress"): number, frequency and contents are untouched;
//      M45.n.boonTouched counts any screen where a non-weapon card differed from the original roll (must stay 0).
//    ?m45locked=1 (TEST ONLY) also lets locked weapons into the pool - off by default; the Altar economy is unchanged.
// 2) STATS (?m45stats=0): weapon cards on the pick screen and weapon pickups in the world (weapon caches - pre-rolled when you get close -
//    and floor blueprints) show HIT / DPS / SPEED / REACH vs the weapon you have in that slot, green = better, red = worse.
//    Numbers are base stats measured in-engine on a training dummy with no relics (reports/m45/scripts/measure45.py). No gameplay change.
(function () {
  const Q = location.search || '';
  const k = n => !new RegExp('[?&]m45' + n + '=0(&|$)').test(Q);
  const M = window.M45 = { on: !/[?&]m45=0(&|$)/.test(Q), k: { drops: k('drops'), stats: k('stats'), seal: k('seal') }, locked: /[?&]m45locked=1(&|$)/.test(Q), n: { screens: 0, swapped: 0, boons: 0, boonTouched: 0, cache: 0, preroll: 0, card: 0, world: 0 }, err: [], hooked: {} };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (!M.on) { M.k.drops = M.k.stats = M.k.seal = false; return; }
  const WS = M.WSTATS = {"base_sword":{"s":"sword","h":20,"d":60,"p":3.0,"r":1.8,"n":"LONGSWORD (starter)"},"base_whip":{"s":"whip","h":13,"d":23,"p":1.8,"r":4.5,"n":"LEATHER WHIP (starter)"},"pistol":{"s":"ranged","h":22,"d":25,"p":1.1,"r":5.7,"n":"FLINTLOCK (starter)"},"firewhip":{"s":"whip","h":15,"d":33,"p":1.8,"r":4.5,"n":"FIRE WHIP"},"frostsword":{"s":"sword","h":37,"d":116,"p":3.2,"r":1.8,"n":"FROST-TOUCHED LONGSWORD"},"chainwhip":{"s":"whip","h":13,"d":32,"p":1.8,"r":5.7,"n":"HOLY CHAIN WHIP"},"stormsword":{"s":"sword","h":30,"d":109,"p":3.1,"r":1.8,"n":"PURPLE LIGHTNING LONGSWORD"},"rapier":{"s":"sword","h":24,"d":94,"p":4.0,"r":2.1,"n":"VAMPIRE RAPIER"},"crossbow":{"s":"ranged","h":40,"d":45,"p":1.1,"r":5.7,"n":"GOTHIC CROSSBOW"},"crimsonsword":{"s":"sword","h":23,"d":81,"p":3.1,"r":1.8,"n":"CRIMSON-EDGED LONGSWORD"},"skullblade":{"s":"sword","h":44,"d":118,"p":2.7,"r":1.8,"n":"BLACK-GOLD SKULL BLADE"},"bloodwhip":{"s":"whip","h":16,"d":34,"p":1.8,"r":4.5,"n":"ENCHANTED BLOOD WHIP"},"battleaxe":{"s":"sword","h":39,"d":88,"p":2.2,"r":2.1,"n":"BLOODSTAINED BATTLE AXE"},"rubysword":{"s":"sword","h":35,"d":139,"p":3.2,"r":1.8,"n":"VAMPIRE RUBY LONGSWORD"},"greatsword":{"s":"sword","h":35,"d":93,"p":2.7,"r":2.1,"n":"BLOOD-GROOVE GREATSWORD"},"xbow2":{"s":"ranged","h":58,"d":72,"p":1.1,"r":5.7,"n":"HELLFORGE ARBALEST"},"xbow3":{"s":"ranged","h":102,"d":116,"p":1.1,"r":5.7,"n":"THE DAWNBRINGER"},"firesword":{"s":"sword","h":31,"d":108,"p":3.1,"r":1.8,"n":"EMBERBRAND, THE HELLFORGE BLADE"},"m20censer":{"s":"whip","h":15,"d":53,"p":1.8,"r":4.8,"n":"CENSER FLAIL"},"m20trident":{"s":"sword","h":24,"d":94,"p":4.0,"r":2.1,"n":"TIDECALLER TRIDENT"},"m20halberd":{"s":"sword","h":34,"d":168,"p":4.5,"r":1.8,"n":"STORMSPIRE HALBERD"},"m20spade":{"s":"sword","h":39,"d":88,"p":2.3,"r":2.1,"n":"GRAVEDIGGER'S SPADE"},"m20maul":{"s":"sword","h":35,"d":94,"p":2.7,"r":2.1,"n":"BELL-CLAPPER MAUL"},"m20nettrident":{"s":"whip","h":13,"d":46,"p":1.8,"r":5.7,"n":"SERAPH'S SCOURGE"},"m20forgehammer":{"s":"sword","h":31,"d":107,"p":3.1,"r":1.8,"n":"FORGEFATHER'S HAMMER"}};
  // ---------- pool + weights ----------
  const slotOf = u => { if (!u) return null; const s = WS[u.id] && WS[u.id].s; if (s) return s; return /whip/.test(u.id) ? 'whip' : (u.id === 'crossbow' || /^xbow/.test(u.id)) ? 'ranged' : 'sword'; };
  const base = u => u && u.kind === 'WEAPON' && !u.abyss && !/^xbow/.test(u.id) && !/^m20/.test(u.id);
  const unl = u => (M.locked ? true : (typeof isUnlocked !== 'function' || isUnlocked(u.id)));
  const pool = () => UPG.filter(u => base(u) && u.ok() && unl(u));
  const st = () => { if (!RUN.m45d || RUN.m45d.seed !== RUN.seed) RUN.m45d = { seed: RUN.seed, off: {}, last: [], dry: 0, slots: { sword: 0, whip: 0, ranged: 0 } }; return RUN.m45d; };
  function weight(u, S) {
    let w = 1; if (!S.off[u.id]) w *= 3; if (S.last.includes(u.id)) w *= 0.25; if ((RUN.picks || []).includes(u.id) && (RUN.stage | 0) <= 5) w *= 0.2;
    const sl = slotOf(u), mn = Math.min(S.slots.sword, S.slots.whip, S.slots.ranged); if (S.slots[sl] === mn) w *= 1.5; return w;
  }
  function pickW(excl, src) {
    const S = st(); const P0 = (src || pool()).filter(u => !excl || !excl.includes(u)); if (!P0.length) return null;
    const tot = P0.reduce((a, u) => a + weight(u, S), 0); let r = (M.rnd || Math.random)() * tot;
    for (const u of P0) { r -= weight(u, S); if (r <= 0) return u; } return P0[P0.length - 1];
  }
  // caches keep the old cache pool membership (incl. crossbow II/III tier-ups when they pass ok()), just weighted and without the 60% crossbow bias
  const cpool = () => UPG.filter(u => u.kind === 'WEAPON' && !u.abyss && !/^m20/.test(u.id) && u.ok() && unl(u));
  M.pickW = pickW; M.pool = pool; M.cpool = cpool;
  const RK = { common: 0, rare: 1, epic: 2, legendary: 3 };
  const skip = () => (RUN.cfg && RUN.cfg.abyss) || RUN.won || (window.M12 && M12.D && M12.D.on && M12.D.orig);
  function note(out) {
    const S = st(); const ws = out.filter(base); S.last = ws.map(u => u.id);
    for (const u of ws) { S.off[u.id] = (S.off[u.id] || 0) + 1; S.slots[slotOf(u)]++; }
    S.dry = ws.length || out.some(u => u && u.kind === 'WEAPON') ? 0 : S.dry + 1; M.n.screens++;
  }
  function hookDrops() {
    if (typeof rollChoices !== 'function' || rollChoices._m45) return typeof rollChoices === 'function';
    const _rc = rollChoices;
    rollChoices = function (mini) {
      const out = _rc.apply(this, arguments);
      try {
        if (!M.k.drops || mini || !Array.isArray(out) || skip()) return out;
        const S = st(); const nb0 = out.map(u => (u && !base(u)) ? u : null); const idx = []; out.forEach((u, i) => { if (base(u)) idx.push(i); });
        if (idx.length) { const used = out.filter(u => u && !base(u)); for (const i of idx) { const w = pickW(used.concat(out.filter((u, j) => j !== i && base(u) && idx.indexOf(j) < idx.indexOf(i)))); if (w) { if (w !== out[i]) M.n.swapped++; out[i] = w; used.push(w); } } }
        // boon guard (t420u "keep the boons"): every non-weapon card must be exactly the original roll, same slot
        out.forEach((u, i) => { if (nb0[i] && nb0[i] !== u) M.n.boonTouched++; }); M.n.boons += nb0.filter(Boolean).length;
        note(out);
      } catch (e) { fail('roll', e); }
      return out;
    };
    for (const x of Object.keys(_rc)) rollChoices[x] = _rc[x]; rollChoices._m45 = 1; M.hooked.roll = true; return true;
  }
  // weapon caches: same picker (no crossbow bias); a pre-rolled weapon (seen in the stat panel) is the one you get
  function oldCache() { const ws = UPG.filter(u => u.kind === 'WEAPON' && u.ok() && isUnlocked(u.id)); const xb = ws.find(u => u.id === 'crossbow'); return xb && Math.random() < 0.6 ? xb : ws[(Math.random() * ws.length) | 0]; }
  M.cachePick = () => (M.k.drops && !skip()) ? pickW(null, cpool()) : oldCache();
  const dlg = () => !!(window.M29 && M29.q);
  // The cache's weapon is rolled by whoever handles the pickup (m29's keep/swap prompt, or grantWeaponCache), both with
  // UPG.filter(weapon && ok && unlocked) + a 60% crossbow bias. For the duration of the pickup call only, that filter is narrowed
  // to the m45 pre-rolled weapon so every path grants exactly the weapon the stat panel showed. Restored in finally.
  function hookCache() {
    if (typeof PICK === 'undefined' || !PICK.cache) return false;
    if (M._cf && PICK.cache.f === M._cf) return true;   // identity, not a flag: other modules copy own props (incl. flags) onto their wrappers
    const _f = PICK.cache.f;
    PICK.cache.f = function (p) {
      let want = null;
      try { if (p && !skip()) { if (!p.m45u && M.k.drops) p.m45u = pickW(null, cpool()); want = p.m45u || null; } } catch (e) { fail('cache', e); }
      if (!want) return _f.apply(this, arguments);
      const own = Object.prototype.hasOwnProperty.call(UPG, 'filter'), of = UPG.filter;
      UPG.filter = function (fn) { const r = Array.prototype.filter.call(this, fn); return r.includes(want) ? [want] : r; };
      let r; try { r = _f.apply(this, arguments); } finally { if (own) UPG.filter = of; else delete UPG.filter; }
      if (r !== false && (RUN.picks || []).includes(want.id)) { M.n.cache++; try { const S = st(); S.off[want.id] = (S.off[want.id] || 0) + 1; } catch (e) { } }
      return r;
    };
    M._cf = PICK.cache.f; M.hooked.cache = true; return true;
  }
  // ---------- equipped weapon per slot ----------
  const eq = M.eq = { sword: 'base_sword', whip: 'base_whip', ranged: 'pistol' };
  const VAL = { sword: { base: 'base_sword', frost: 'frostsword', storm: 'stormsword', rapier: 'rapier', crimson: 'crimsonsword', skull: 'skullblade', axe: 'battleaxe', ruby: 'rubysword', great: 'greatsword', fire: 'firesword' },
    whip: { base: 'base_whip', fire: 'firewhip', chain: 'chainwhip', blood: 'bloodwhip' }, ranged: { pistol: 'pistol', crossbow: 'crossbow' } };
  function equipped(slot) {
    const v = P.wpn && P.wpn[slot];
    if (slot === 'ranged') { if (v === 'crossbow') return P.wpn.xbt === 3 ? 'xbow3' : P.wpn.xbt === 2 ? 'xbow2' : 'crossbow'; return v === 'pistol' ? 'pistol' : null; }
    const id = eq[slot]; const w = WS[id]; const exp = VAL[slot][v];
    if (id && w && (id === exp || (/^m20/.test(id) && P.mods && P.mods[id]) || (/^m20/.test(id) && valOf(id) === v))) return id;
    return exp || null;
  }
  const valOf = id => { const F = window.M20 && M20.FITEMS; if (!F) return null; for (const k in F) if (F[k].id === id) return F[k].val || F[k].v || null; return null; };
  function hookTake() {
    if (M.hooked.take) return true;
    for (const u of UPG) if (base(u) || (u.kind === 'WEAPON' && WS[u.id])) { const t0 = u.take; if (!t0 || t0._m45) continue; u.take = function () { const r = t0.apply(this, arguments); try { eq[slotOf(u)] = u.id; } catch (e) { } return r; }; u.take._m45 = 1; }
    if (window.M20 && M20.takeItem && !M20.takeItem._m45) { const _t = M20.takeItem; M20.takeItem = function (key) { const r = _t.apply(this, arguments); try { const I = M20.FITEMS[key]; if (I && WS[I.id]) eq[WS[I.id].s] = I.id; } catch (e) { } return r; }; M20.takeItem._m45 = 1; }
    M.hooked.take = true; return true;
  }
  // ---------- stat panel ----------
  const segs = (ctx, parts, x, y, sc) => { let w = 0; for (const [s] of parts) w += s.length * 8 * sc; let px = Math.round(x - w / 2); for (const [s, c] of parts) { text(ctx, s, px, y, c, 'left', sc); px += s.length * 8 * sc; } };
  const fmt = (v, dp) => dp ? v.toFixed(1) : String(Math.round(v));
  function diffParts(a, b) {
    // a = candidate, b = equipped (may be null)
    const rows = [['HIT', 'h', 0], ['DPS', 'd', 0], ['SPD', 'p', 1], ['RCH', 'r', 1]]; const out = [];
    for (const [lbl, key, dp] of rows) {
      out.push([lbl + ' ', '#b8a8d0']); out.push([fmt(a[key], dp), '#ffffff']);
      if (b) { const d = a[key] - b[key]; const z = Math.abs(d) < (dp ? 0.05 : 0.5); out.push([z ? ' =' : (d > 0 ? ' +' : ' -') + fmt(Math.abs(d), dp), z ? '#c8c0d8' : d > 0 ? '#60ff80' : '#ff6060']); }
      out.push(['  ', '#fff']);
    }
    out.pop(); return out;
  }
  const short = n => String(n || '').replace(/ \(starter\)$/, '');
  function panel(ctx, id, y, title, tight) {
    const a = WS[id]; if (!a) return false; const cur = equipped(a.s), b = cur && cur !== id ? WS[cur] : null;
    const line2 = diffParts(a, b); let w2 = 0; for (const [s] of line2) w2 += s.length * 8;
    const vs = b ? '  vs ' + b.n : cur === id ? '  (equipped)' : '';
    const opts = [title + vs, title + (b ? '  vs ' + short(b.n) : vs), title.replace(/^WEAPON CACHE: /, 'CACHE: ') + (b ? '  vs ' + short(b.n) : vs), title.replace(/^WEAPON CACHE: /, '') + (b ? ' vs ' + short(b.n) : vs)];
    const maxc = Math.floor((W - 12) / 8); let t1 = opts.find(o => o.length <= maxc) || opts[3].slice(0, maxc);
    const bw = tight ? W - 8 : Math.min(W - 4, Math.max(w2, t1.length * 8) + 12), bx = Math.round(W / 2 - bw / 2), bh = tight ? 20 : 21;
    ctx.fillStyle = tight ? '#08020e' : 'rgba(8,2,14,0.9)'; ctx.fillRect(bx, y - 2, bw, bh); ctx.fillStyle = '#f0c040'; ctx.fillRect(bx, y - 2, bw, 1); if (!tight) ctx.fillRect(bx, y + 18, bw, 1);
    text(ctx, t1, W / 2, y, '#ffd890', 'center');
    segs(ctx, line2, W / 2, y + 10, 1); return true;
  }
  M.panel = panel; M.equipped = equipped;
  function hookPick() {
    if (typeof drawPick !== 'function' || drawPick._m45) return typeof drawPick === 'function';
    const _d = drawPick;
    drawPick = function (ctx) {
      const r = _d.apply(this, arguments);
      try { if (M.k.stats && !dlg() && !RUN.picked && RUN.pickT > 0.6 && RUN.choices) { const u = RUN.choices[RUN.sel]; if (u && u.kind === 'WEAPON' && WS[u.id]) { if (panel(ctx, u.id, H - 28, u.name, true)) M.n.card++; } } } catch (e) { fail('pick', e); }
      return r;
    };
    for (const x of Object.keys(_d)) drawPick[x] = _d[x]; drawPick._m45 = 1; M.hooked.pick = true; return true;
  }
  // world pickups: weapon cache (pre-rolled within 4 tiles) and floor blueprints, when close and roughly in front of you
  let near = null;
  function scanWorld() {
    try { if (typeof PICK !== 'undefined' && PICK.cache && M._cf && PICK.cache.f !== M._cf) { hookCache(); M.n.rehook = (M.n.rehook || 0) + 1; } } catch (e) { fail('rehook', e); }
    near = null; if (!M.k.stats || G.state !== 'play' || !G.pickups) return;
    let best = null, bd = 9;
    for (const p of G.pickups) {
      if (!p || p.taken) continue; const ty = String(p.type || ''); let id = null;
      const d = Math.hypot(p.x - P.x, p.y - P.y); if (d > 4) continue;
      if (ty === 'cache') { if (!p.m45u && !skip()) { const u = M.cachePick(); if (u) { p.m45u = u; M.n.preroll++; } } id = p.m45u && p.m45u.id; }
      else if (/^m20bp_/.test(ty)) { const I = window.M20 && M20.FITEMS[ty.slice(6)]; id = I && I.kind === 'WEAPON' ? I.id : null; }
      if (!id || !WS[id] || d > 3) continue;
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - P.y, p.x - P.x) - P.ang), Math.cos(Math.atan2(p.y - P.y, p.x - P.x) - P.ang)));
      if (da > 0.9 && d > 1.2) continue;
      if (d < bd) { bd = d; best = { id, name: ty === 'cache' ? 'WEAPON CACHE: ' + WS[id].n : WS[id].n }; }
    }
    near = best;
  }
  function hookWorld() {
    if (typeof update !== 'function' || typeof drawHUD !== 'function') return false;
    if (!update._m45) { const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { scanWorld(); } catch (e) { fail('scan', e); } return r; }; for (const x of Object.keys(_u)) update[x] = _u[x]; update._m45 = 1; }
    if (!M.k.stats) return true;
    if (!drawHUD._m45) { const _h = drawHUD; drawHUD = function (ctx) { const r = _h.apply(this, arguments); try { if (near && G.state === 'play' && !G.paused && !dlg()) { if (panel(ctx, near.id, H - 70, near.name)) M.n.world++; } } catch (e) { fail('hud', e); } return r; }; for (const x of Object.keys(_h)) drawHUD[x] = _h[x]; drawHUD._m45 = 1; }
    M.hooked.world = true; return true;
  }
  M.near = () => near;
  // ---------- 3) SEAL TEXT (?m45seal=0) t423u: "made it to the lich king, ~3900 shards, didnt unlock any weapons" ----------
  // Armory racks open on BRANNOCH's rank, and rank only rises when you TALK to him in the hub (one talk per hub visit, m20npc finishBeat).
  // The m36 label said "SEALED - REACH STAGE 3" even after stage 3 was reached, so players never knew to talk to him. Text only: when a
  // talk with that NPC is waiting, the label reads "TALK TO BRANNOCH" instead. No rank, price or gate change.
  function hookSeal() {
    if (!M.k.seal || typeof altarState !== 'function' || !window.M20 || !M20.nextBeat || !M20.NPC) return false;
    if (M._as && altarState === M._as) return true;
    const _as = altarState;
    altarState = function (it) {
      const st = _as.apply(this, arguments);
      try {
        if (st && st.locked && Array.isArray(st.sealed)) { const id = st.sealed[0], N = M20.NPC[id];
          if (N && M20.nextBeat(id)) { M.n.seal = (M.n.seal || 0) + 1; return Object.assign({}, st, { label: 'TALK TO ' + String(N.name).replace(/^(BROTHER|SAINT|THE) /, ''), m45old: st.label }); } }
      } catch (e) { fail('seal', e); }
      return st;
    };
    for (const x of Object.keys(_as)) altarState[x] = _as[x];
    M._as = altarState; M.hooked.seal = true; return true;
  }
  if (M.k.seal) setInterval(() => { try { hookSeal(); } catch (e) { fail('sealpoll', e); } }, 1000);
  function hookRun() { if (typeof newRun !== 'function') return false; if (newRun._m45) return true; const _n = newRun; newRun = function () { RUN.m45d = null; return _n.apply(this, arguments); }; for (const x of Object.keys(_n)) newRun[x] = _n[x]; newRun._m45 = 1; return true; }
  function all() { let ok = hookRun(); if (M.k.drops) ok = hookDrops() && ok; ok = hookCache() && ok; ok = hookTake() && ok; ok = hookWorld() && ok; if (M.k.stats) ok = hookPick() && ok; return ok; }
  if (!all()) { let n = 0; const iv = setInterval(() => { if (all() || ++n > 100) clearInterval(iv); }, 100); }
})();
