// m65 - BADASS PASS, difficulty half (design/badass-pass.md §6; owner t560u "make it harder", approved t567 WITHOUT the whip trim).
// The shield half (every shield throws, wall bounces, trails, clean catch) lives in m63.js under [bd] markers.
//   Enemy HP x1.07 | enemy dmg 1+0.11k (was 0.10k) | boss HP 1+0.23k (was 0.22k), x1.06 on stages 1-2 | Baron follows stage 10 | Abyss HP x1.05
//   Between-stage heal 40% -> 30% | finisher heal +12 -> +8 | vial drop 16% -> 14% | elite dmg x1.15 -> x1.20
//   WHIP: unchanged (13). There is deliberately no whip code here.
// Switches: ?badass=0 everything off | ?bddiff=0 all difficulty numbers | ?bdheal=0 the three heal levers only | ?bdkill=0 kill feel (overkill bursts, corpse launch, x1.25 knockback)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('badass'), M = window.M65 = { on: !off, diff: !off && !z('bddiff'), heal: !off && !z('bddiff') && !z('bdheal'), n: {}, err: [] };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  // ---- m64a bdkill: kill FEEL only (overkill bursts + corpse launch + x1.25 knockback on kills). No hit-stop, no extra shake beyond +3, no damage/HP/heal change. ?bdkill=0 off.
  M.kill = !off && !z('bdkill');
  if (M.kill) {
    const HSQ = []; const okBurst = () => { const t = performance.now(); while (HSQ.length && t - HSQ[0] > 500) HSQ.shift(); if (HSQ.length >= 3) return false; HSQ.push(t); return true; };
    if (typeof killEnemy === 'function') { const _k2 = killEnemy; killEnemy = function (e, o) {
        let pre = null;
        try { if (e && e.alive && o && !(e.d && e.d.boss) && e.type !== 'ghost' && !(e.d && e.d.reassemble) && o.src !== 'burn') pre = { hp: e.hp, maxhp: e.maxhp, kbx: e.kbx || 0, kby: e.kby || 0, shake: G.shake, fin: !!(o.finisher || o.src === 'finisher') }; } catch (er) { fail('kill0', er); }
        let o2 = o, promoted = false;
        try { if (pre && !pre.fin && !o.finisher) { const ov = -pre.hp / Math.max(1, pre.maxhp); pre.ov = ov; if (ov >= 0.5 && okBurst()) { o2 = Object.assign({}, o, { finisher: true }); promoted = true; cnt('okBurst'); } } } catch (er) { fail('kill1', er); }
        const r = _k2.call(this, e, o2);
        try { if (pre) {
            if (promoted) G.shake = Math.min(G.shake, pre.shake + 3);   // the burst's own shake stays modest
            if (!pre.fin && e.dead && (e.deathType === 'collapse' || e.deathType === 'dismember')) {   // corpse launch: the hit's knockback x1.25, flung along the blow
              let dx = e.x - P.x, dy = e.y - P.y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
              const kb = Math.hypot(pre.kbx, pre.kby), v = Math.max(5, Math.min(12, kb * 1.25 * 3.2 + 3 * Math.min(1, Math.max(0, pre.ov || 0))));
              e._bdL = { vx: dx * v, vy: dy * v, vz: 2.6 + 2.2 * Math.min(1, Math.max(0, pre.ov || 0)), t: 0 }; cnt('launch'); } } } catch (er) { fail('kill2', er); }
        return r; }; cp(_k2, killEnemy); }
    if (typeof updateDead === 'function') { const _ud = updateDead; updateDead = function (e, dt) {
        const r = _ud.apply(this, arguments);
        try { const L = e && e._bdL; if (L && e.dead) { L.t += dt;
            if (L.t > 0.9 || Math.hypot(L.vx, L.vy) < 0.15) { e._bdL = null; if (!(e.z > 0)) { } }
            else { moveEntity(e, L.vx * dt, L.vy * dt, e.r * 0.5, 0.33, false); const dec = Math.pow(0.004, dt); L.vx *= dec; L.vy *= dec;
              const g = (typeof groundUnder === 'function') ? groundUnder(e.x, e.y, e.r * 0.5) : 0;
              L.vz -= 12 * dt; e.z += L.vz * dt; if (e.z <= g) { e.z = g; if (L.vz < -1.5 && !L.landed) { L.landed = 1; try { dust(e.x, e.y, e.z, 3); } catch (er) { } } L.vz = 0; } } } } catch (er) { fail('launch', er); e._bdL = null; }
        return r; }; cp(_ud, updateDead); }
  }
  M.st = () => ({ on: M.on, diff: M.diff, heal: M.heal, kill: M.kill, n: M.n, err: M.err });
  if (off || !M.diff) return;
  // ---- stage curve (wraps the outermost stageCfg, same pattern as m9c/m13a) ----
  function adj(c) {
    if (!c || c._bd) return c; c._bd = 1;
    if (c.abyss) { c.hp *= 1.05; cnt('abyss'); return c; }
    const n = c.m13sanct ? 10 : c.n, k = Math.max(0, n - 1);
    if (n > 10) return c;
    c.hp *= 1.07; c.dmg += 0.01 * k;
    if (c.m13sanct) c.bossHp = c.bossHp / 1.08 / (1 + 0.22 * 9) * (1 + 0.23 * 9) * 1.08;   // Baron = stage-10 boss term x1.08, so +3% like the Lich
    else c.bossHp += 0.01 * k;
    if (n <= 2 && !c.m13sanct) c.bossHp *= 1.06;
    return c;
  }
  if (typeof stageCfg === 'function') { const _sc = stageCfg; stageCfg = function (n) { const c = _sc.apply(this, arguments); try { adj(c); } catch (e) { fail('cfg', e); } return c; }; cp(_sc, stageCfg);
    try { if (window.GAME && GAME.rogue) GAME.rogue.stageCfg = stageCfg; } catch (e) { }
    // late load (debug launches can start a run before this file runs): re-read the stage and rescale what already spawned, once
    try { if (window.RUN && RUN.cfg && !RUN.cfg._bd) { const o = RUN.cfg, c = stageCfg(RUN.on ? (o.n || RUN.stage || 1) : 1); RUN.cfg = c;
        if (RUN.on && G && G.enemies) for (const e of G.enemies) { if (e._bdS) continue; e._bdS = 1; const f = e.d && e.d.boss ? c.bossHp / o.bossHp : c.hp / o.hp; if (f > 0 && isFinite(f)) { e.maxhp = Math.round(e.maxhp * f); e.hp = Math.round(e.hp * f); }
          if (e.elite && e.dmgMul) e.dmgMul *= 1.20 / 1.15; }
        cnt('lateFix'); } } catch (e) { fail('late', e); } }
  // ---- elites hit harder ----
  if (typeof makeElite === 'function') { const _me = makeElite; makeElite = function (e) { const r = _me.apply(this, arguments); try { if (e && e.dmgMul) { e.dmgMul *= 1.20 / 1.15; cnt('elite'); } } catch (er) { fail('elite', er); } return r; }; cp(_me, makeElite); }
  if (!M.heal) return;
  // ---- between-stage heal 40% -> 30% (recomputed from the pre-call HP; leaves any other module's change alone) ----
  if (typeof nextStage === 'function') { const _ns = nextStage; nextStage = function () {
      const hp0 = P.hp; const r = _ns.apply(this, arguments);
      try { const want40 = Math.min(P.maxhp, hp0 + P.maxhp * 0.4); if (Math.abs(P.hp - want40) < 0.01 && RUN && RUN.on) { P.hp = Math.min(P.maxhp, hp0 + P.maxhp * 0.3); cnt('heal30'); } } catch (e) { fail('heal', e); }
      return r; }; cp(_ns, nextStage); try { if (window.GAME && GAME.rogue && GAME.rogue.nextStage) GAME.rogue.nextStage = nextStage; } catch (e) { } }
  // ---- finisher heal +12 -> +8 (the heal lands right before the finisher's damageEnemy call) ----
  let hpF = null;
  if (typeof update === 'function') { const _u = update; update = function () { hpF = P.hp; return _u.apply(this, arguments); }; cp(_u, update); }
  if (typeof damageEnemy === 'function') { const _d = damageEnemy; damageEnemy = function (e, dmg, o) {
      try { if (o && o.src === 'finisher' && !o._bdh) { o._bdh = 1; if (P.hp < P.maxhp - 0.01) P.hp = Math.max(1, P.hp - 4); else if (hpF != null) P.hp = Math.min(P.maxhp, Math.max(hpF, P.maxhp - 12) + 8); cnt('fin8'); } } catch (er) { fail('fin', er); }
      return _d.apply(this, arguments); }; cp(_d, damageEnemy); }
  // ---- vial drop 16% -> 14% (1 in 8 of the vials a kill drops is withheld; mana drops unchanged) ----
  if (typeof killEnemy === 'function') { const _k = killEnemy; killEnemy = function (e) {
      const n0 = G.pickups.length; const r = _k.apply(this, arguments);
      try { if (G.pickups.length === n0 + 1) { const p = G.pickups[n0]; if (p && p.type === 'vial' && e && !(e.d && e.d.boss) && Math.random() < 0.125) { G.pickups.pop(); cnt('vialCut'); } else if (p && p.type === 'vial') cnt('vial'); } } catch (er) { fail('vial', er); }
      return r; }; cp(_k, killEnemy); }
})();
