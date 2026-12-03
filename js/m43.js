'use strict';
// ===== m43 (pt412u / t414u) =====
// 1) KILLS COUNTER: the HUD/results "KILLS n/total" could end a stage over 100% (e.g. 39/36). Cause: several passes re-count
//    G.totalEnemies = G.enemies.length after the stage is built (stage-5 crowd thinning in m20fix, mini-boss / flock / variant
//    passes), but m32 ROOM EVENTS keep their foes OUT of G.enemies until you walk in. Those held foes still count as kills when
//    they are released, so the denominator lost them. Fix: the total is never allowed below
//    kills-so-far + counted foes still standing + foes still held back by a room event. Only the DENOMINATOR moves; G.kills,
//    RUN.kills, lifetime kills, scores, unlocks and spawns are untouched. Kill switch: ?m43fix=0
// 2) ?dmglog=1 (debug, off by default): every HP loss is logged to M43.log and the console with its source
//    (enemy / projectile type, "library tome" hazard, poison or other tick), position and time. No gameplay effect.
(function () {
  const Q = location.search || '';
  const M = window.M43 = { on: !/[?&]m43fix=0(&|$)/.test(Q), dmglog: /[?&]dmglog=1(&|$)/.test(Q), n: { raised: 0, by: 0 }, log: [], err: [] };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  const onSide = () => !!(window.M20 && M20.FL && M20.FL.cur);
  function fixTotal() {
    if (!M.on || typeof RUN === 'undefined' || !RUN.on || RUN.hub || G.state !== 'play' || !G.enemies) return;
    let standing = 0;
    for (const e of G.enemies) if (e && e.alive && !e.dead && !e.summoned && e.deathType !== 'gone') standing++;
    let held = 0;
    const M32 = window.M32;
    if (M32 && M32.evs && !onSide()) for (const ev of M32.evs) if (ev && ev.st !== 'done' && ev.key === M32.key && ev.held) held += ev.held.length;
    const need = (G.kills | 0) + standing + held;
    if ((G.totalEnemies | 0) < need) { M.n.by = Math.max(M.n.by, need - (G.totalEnemies | 0)); G.totalEnemies = need; M.n.raised++; }
  }
  M.fixTotal = fixTotal;
  // ---- ?dmglog=1 ---- every HP drop, measured per frame (catches every path: hits, projectiles, hazards, ticks).
  // The source is read from what was next to you on the frame before the drop.
  let lastHp = null, prev = { proj: [], foe: null, poison: 0 }, tomeShots = 0, tomeT = -9;
  const near = (x, y) => { let best = null, bd = 1e9; for (const e of (G.enemies || [])) { if (!e || !e.alive) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } } return best ? { type: best.type, d: +bd.toFixed(2) } : null; };
  const push = (o) => { o.t = +((G.time || 0).toFixed(2)); o.stage = RUN && RUN.stage; o.px = +P.x.toFixed(2); o.py = +P.y.toFixed(2); o.hp = Math.round(P.hp); M.log.push(o); if (M.log.length > 400) M.log.shift(); try { console.info('[dmglog]', JSON.stringify(o)); } catch (e) { } };
  function tickLog() {
    if (!M.dmglog || typeof P === 'undefined' || typeof G === 'undefined') return;
    try { let n = 0; for (const z of ((window.M14B && M14B.haz) || [])) if (z && z.k === 'tome') n += z.shots || 0; if (n > tomeShots) tomeT = G.time || 0; tomeShots = n; } catch (e) { }
    if (lastHp !== null && P.hp < lastHp && G.state === 'play') {
      const d = +(lastHp - P.hp).toFixed(1); let src;
      const tome = prev.proj.find(q => q.tome) || ((G.time || 0) - tomeT < 0.6 && !(prev.foe && prev.foe.d < 1.6)), pj = prev.proj[0];
      if (tome) src = 'library tome (haunted shelf hazard, m14b)';
      else if (pj) src = 'projectile:' + pj.type + (pj.owner ? ' from ' + pj.owner : '');
      else if (prev.poison > 0 && d <= 1.01) src = 'poison tick';
      else if (prev.foe && prev.foe.d < 2.5) src = 'melee/near: ' + prev.foe.type;
      else src = 'other (hazard / fall / effect)';
      push({ dmg: d, src, nearest: near(P.x, P.y), proj: prev.proj.slice(0, 3) });
    }
    lastHp = P.hp;
    const pr = []; for (const q of (G.projectiles || [])) if (q && Math.hypot(q.x - P.x, q.y - P.y) < 2.2) pr.push({ type: q.type || '?', tome: !!q.m14tome, owner: q.owner && q.owner.type || null });
    prev = { proj: pr, foe: near(P.x, P.y), poison: P.poisonT || 0 };
  }
  function hookUpdate() {
    if (typeof update !== 'function') return false;
    if (update._m43) return true;
    const _u = update;
    update = function (dt) { const r = _u.apply(this, arguments); try { fixTotal(); } catch (e) { fail('fix', e); } try { tickLog(); } catch (e) { fail('tick', e); } return r; };
    for (const x of Object.keys(_u)) update[x] = _u[x];
    update._m43 = 1; M.hooked = true; return true;
  }
  const all = () => hookUpdate();
  if (!all()) { let k = 0; const iv = setInterval(() => { if (all() || ++k > 100) clearInterval(iv); }, 100); }
})();
