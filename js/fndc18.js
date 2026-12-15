// ===== fndC18 (fndS18 round, owner pt722u): harder, fair regular foes.
//   ?fndC18=0 off = fndS16a exactly (also ?fndS18=0)     ?fndC18p=0 no whiff punish     ?fndC18f=0 no feints
// PUNISH: when a hero sword swing hits nothing (no foe in the swing arc), ONE regular melee foe already in reach (attack range + 0.5)
//   skips its post-attack cooldown and starts a real attack at once. The wind-up still starts from 0 (same pose, same fndK7 glint),
//   it just runs 1.3x faster. Per-foe cooldown 2.5 s. Damage unchanged.
// FEINT (stage 5 and deeper): a regular melee foe that starts a wind-up may fake it (stages 5-7: 18%, stage 8+: 26%; per-foe cooldown 5 s).
//   It shows the normal wind-up tell for 60% of the wind-up, then hops back (visible step) and re-engages after 0.35 s; the next attack
//   is always real. Ranged, flying, boss and hidden foes are untouched. No HP / damage / boss change; no glow; killstop (m22k) untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndC18') || z('fndS18');
  const M = window.FNDC18 = { v: 'fndC18a', on: !off, k: {}, n: {}, err: [] };
  for (const k of ['p', 'f']) M.k[k] = !off && !z('fndC18' + k);
  M.T = { reach: 0.5, quick: 1.3, pcd: 2.5, f57: 0.18, f8: 0.26, fAt: 0.6, hop: 1.4, fcd: 5, after: 0.35 };
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const T = M.T, cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const melee = e => e && e.alive && !e.dead && !e.hidden && e.awake && e.d && !e.d.boss && !e.d.ranged && !e.d.fly && !e.frozen && !(e.stagger > 0) && !(e.downT > 0);
  const now = () => (typeof G !== 'undefined' && G.time) || 0;
  let nP = 0;
  const hook = () => {
    if (typeof swordHit !== 'function' || typeof updateEnemy !== 'function' || typeof enemiesInArc !== 'function' || typeof G === 'undefined') { if (++nP < 300) setTimeout(hook, 200); return; }
    if (M.k.p) {
      const _sh = swordHit;
      swordHit = function () {
        let whiff = false;
        try { whiff = !G.finisher && enemiesInArc(1.75, 0.95).length === 0; } catch (er) { fail('arc', er); }
        const r = _sh.apply(this, arguments);
        try {
          if (whiff && !G.finisher) {
            let best = null, bd = 1e9; const t = now();
            for (const e of G.enemies) {
              if (!melee(e) || (e._c18p || -9) > t) continue;
              if (!(e.state === 'chase' || (e.state === 'recover' && e.st >= e.d.recover * 0.5))) continue;
              const d = Math.hypot(P.x - e.x, P.y - e.y); if (d > (e.d.range || 1.2) + T.reach || Math.abs(P.z - e.z) > 1.3) continue;
              if (!losTo(e.x, e.y, P.x, P.y)) continue;
              if (d < bd) { bd = d; best = e; }
            }
            if (best) { best._c18p = t + T.pcd; best._c18q = 1; best._c18noF = 1; best.cd = 0; best.state = 'windup'; best.st = 0; try { SFX.play('windup', 0.6); } catch (er) { } cnt('punish'); }
          }
        } catch (er) { fail('punish', er); }
        return r;
      };
      for (const k of Object.keys(_sh)) try { swordHit[k] = _sh[k]; } catch (er) { }
    }
    const _ue = updateEnemy;
    updateEnemy = function (e, dt) {
      const s0 = e && e.state;
      const r = _ue.apply(this, arguments);
      try {
        if (!e || !e.d || e.d.boss) return r;
        const s1 = e.state;
        if (s1 !== 'windup') { if (s0 === 'windup') { e._c18q = 0; e._c18f = 0; e._c18noF = 0; } return r; }
        if (s0 !== 'windup') {   // a new wind-up began this tick
          const t = now(), stg = (typeof RUN !== 'undefined' && RUN.on) ? (RUN.stage || 0) : 0;
          if (M.k.f && !e._c18noF && stg >= 5 && melee(e) && (e._c18fc || -9) <= t && Math.random() < (stg >= 8 ? T.f8 : T.f57)) { e._c18f = 1; e._c18fc = t + T.fcd; cnt('feintArm'); }
        }
        if (e._c18q && M.k.p) e.st += dt * (T.quick - 1);
        if (e._c18f && M.k.f && e.st >= (e.d.windup || 0.5) * T.fAt) {
          e._c18f = 0; e.state = 'chase'; e.st = 0; e.cd = T.after; e._c18noF = 0;
          const dx = e.x - P.x, dy = e.y - P.y, l = Math.hypot(dx, dy) || 1; e.kbx = (e.kbx || 0) + dx / l * T.hop; e.kby = (e.kby || 0) + dy / l * T.hop;
          e._c18real = 1; cnt('feint');
        }
      } catch (er) { fail('ue', er); }
      return r;
    };
    for (const k of Object.keys(_ue)) try { updateEnemy[k] = _ue[k]; } catch (er) { }
    M.hooked = 1;
  };
  setTimeout(hook, 3600);
})();
