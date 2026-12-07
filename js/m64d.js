'use strict';
// m64d.js - TU Animator m64d: throw / catch / finisher / corpse / latch feel fixes on top of m64b (pin 13191898). Visual only unless noted.
// Switches (all ON by default): ?m64d=0 = m64b exactly.
//   ?m64dcatch=0  F1 / QA#1  catch: the return homes (drawn) onto the arm at about (95,200), plate eases raise 0.55 -> pose over 3 frames
//   ?m64drel=0    F2 / QA#3  release: 3-frame plate pull-back at charge start; the disc is drawn from the arm (about 110,190) over its first 3 frames, no glow/ghosts until then
//   ?m64dhs=0     F3         throw hit-stop = the shield's own hs (no generic 0.085/0.05 from damageEnemy); return-pass hits 0 frames   [GAMEPLAY: freeze time only]
//   ?m64dfin=0    F4         finisher entry blends from the current sword pose over 4 frames
//   ?m64dslo=0    F5         finisher pose advances every display frame in slow-mo (prev step + (cur - prev) * own fixstep accumulator / step), 60 and 144 Hz
//   ?m64dcorpse=0 F6         corpse launch: no move during hit-stop, collapse held until touchdown, 2-frame landing squash + one small bounce (the m65 slide stays)
//   ?m64dwood=0   F7         wooden disc spin locked to 23.56 rad/s (one art frame per 60 Hz step), walls no longer slow it
//   ?m64dlatch=0  F8         latch: 2-frame hit-stop + kick, slack wobble while swinging, whip follow-through within 0.1 s of latching, land dip
//   ?m64dinterp=0 F9 / QA#9  144 Hz: whip t and latch t interpolated like HZI's fields (the thrown disc already steps on the display dt, so it is left alone)
//   ?m64dbuckle=0 QA#2/QA#4  strap buckle: never see-through; it wipes in/out (opaque) from the forearm over 3 frames, both ways
//   ?m64dghost=0  QA#5       epic afterimages placed by path length only (no 150 ms wall-clock age cap) and at most +1 per drawn frame, so the count ramps 0..7 by one and holds through hit-stops
//   ?m64dring=0   AD#3       Hollow Crown full-charge arc fades to 0 (ra = 0.9*(1-fa)), outer #60d0ff ring fades out with the flash
//   ?m64dart=0    AD#6a/6b/6c/7 (m64c.js / m9b.js): Thornwheel flight glow:0 + ink outline, Crown glow centred, epics' own held rim instead of the pink additive glow, no Bayer haze on the Thornwheel back
//   ?m64dhud=0    QA#8       run HUD: equip toast sits clear of the item row; oversized icons (void halberd / void crossbow chips) scale to fit their 14px slot
//   ?m64dtrail=0  AD#4       ghost alpha follows the row's trail.a (cap 0.5); Crown trail.a 0.6 -> 0.5
(function () {
  const Q = location.search || '', off = /[?&]m64d=0(&|$)/.test(Q), z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const M = { on: !off, k: {}, n: {}, err: [], v: 'm64d' };
  for (const k of ['catch', 'rel', 'hs', 'fin', 'slo', 'corpse', 'wood', 'latch', 'interp', 'buckle', 'ghost', 'ring', 'trail', 'hud']) M.k[k] = !off && !z('m64d' + k);
  if (off) { window.M64D_OFF = M; return; }   // ?m64d=0: no window.M64D at all, so every game.js / m63 / m64c hook takes its m64b branch
  window.M64D = M;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); }, lp = (a, b, t) => a + (b - a) * t;
  const now = () => performance.now();
  // ---- display clock that stops in hit-stop / pause (catch ease, release, squash) ----
  let clk = 0, lastNow = 0; M.clk = () => clk;
  // ---- per-sim-step snapshots for 144 Hz interpolation ----
  const pv = { T: null, x: 0, y: 0, z: 0, spin: 0, t: 0, w: null, wt: 0, L: null, lt: 0 };
  function snap() { pv.w = P.whip || null; if (P.whip) pv.wt = P.whip.t; pv.L = P.latch || null; if (P.latch) pv.lt = P.latch.t; }
  let A = 1; M.alpha = () => A;   // this frame's interpolation alpha (1 = draw the latest step)
  // ---- inverse projection: a screen point (logical 480x270) at a given depth -> world ----
  function unproj(sx, sy, d) { const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), sc = PROJ / d, lat = (sx - W / 2) / sc;
    return [cam.x + dx * d - dy * lat, cam.y + dy * d + dx * lat, cam.eye - (sy - H / 2 - cam.pitch) / sc]; }
  const gp = { T: null, seg: -1, n: 0 };
  const REL = [110, 190, 1.1], CAT = [95, 200, 1.1], RELT = 0.05;
  // ---- F1/F2/F9: thrown disc draw (wraps m63 drawDiscBD) ----
  M.disc = function (Sp, T, base) {
    const S = M63.S, sv = [T.x, T.y, T.z, T.spin, T.t]; let sg = null, st = null; const n0 = Sp.length;
    try {
      /* QA#9 disc: no interp here - stepThrowBD already runs on the display dt (0.125 tile/f steady at 144 Hz in m64b); a per-step lerp made it judder */
      if (M.k.rel && T.ph === 'out' && T.t < RELT) {   // drawn from the arm, opaque, no glow / afterimages yet
        const a = unproj(REL[0], REL[1], REL[2]), e = ss(T.t / RELT); T.x = lp(a[0], T.x, e); T.y = lp(a[1], T.y, e); T.z = lp(a[2], T.z, e);
        sg = S.ghosts; S.ghosts = []; st = S.trail; S.trail = []; cnt('relDraw'); }
      else if (M.k.catch && T.ph === 'back') {   // last ~1.2 tiles of the return are drawn onto the arm
        const tx = P.x + Math.cos(P.ang) * 0.3, ty = P.y + Math.sin(P.ang) * 0.3, tz = P.z + 1.0, l = Math.hypot(tx - T.x, ty - T.y, tz - T.z), s = ss((1.8 - l) / 1.2);
        if (s > 0) { const a = unproj(CAT[0], CAT[1], CAT[2]); T.x = lp(T.x, a[0], s); T.y = lp(T.y, a[1], s); T.z = lp(T.z, a[2], s); cnt('catchDraw'); } }
      M.last = [T.x, T.y, T.z, T.ph, +T.t.toFixed(4)]; T._m64in = 1; base(Sp, T);
      if (M.k.ghost && T.K && T.K.draw) { const seg = T.wb + (T.ph === 'back' ? 100 : 0); let k = 0;   // QA#5: at most one new afterimage per drawn frame (distance placement can add 2 in one 60 Hz step)
        const cap = (window.M64F && M64F.k.ghost) ? M64F.cap(T, seg) : (gp.T === T && gp.seg === seg) ? gp.n + (window.M64E && M64E.k.ghost ? Math.max(0, M64E.sstep() - gp.s) : 1) : 7;   /* [m64e] +1 per SIM step, not per drawn frame */ for (let i = n0; i < Sp.length; i++) { if (/_t\d+$/.test(Sp[i].tex || '') && ++k > cap) { Sp.splice(i, 1); i--; } }
        gp.T = T; gp.seg = seg; gp.n = Math.min(k, cap); gp.s = window.M64E ? M64E.sstep() : 0; }
      { let ng = 0, ga = 0; for (let i = n0; i < Sp.length; i++) { const tx = Sp[i].tex || ''; if (/_t\d+$/.test(tx)) { ng++; ga = Math.max(ga, Sp[i].alpha || 0); } } M.ng = ng; M.ga = +ga.toFixed(3); }   // debug: drawn ghosts / max ghost alpha
      if (sg) { for (let i = Sp.length - 1; i >= n0; i--) { const tx = Sp[i].tex || ''; if (tx === 'glow_w' || /_g\d*$/.test(tx)) Sp.splice(i, 1); } }
    } catch (e) { fail('disc', e); }
    finally { T._m64in = 0; T.x = sv[0]; T.y = sv[1]; T.z = sv[2]; T.spin = sv[3]; T.t = sv[4]; if (sg) S.ghosts = sg; if (st) S.trail = st; }
  };
  // ---- QA#5: trail trimmed by path length (2.0 tiles = 7 ghosts x 0.24 + slack), not by wall-clock age ----
  M.trim = function (tr, T) { let L = Math.hypot(T.x - tr[tr.length - 1].x, T.y - tr[tr.length - 1].y); for (let i = tr.length - 1; i > 1; i--) L += Math.hypot(tr[i].x - tr[i - 1].x, tr[i].y - tr[i - 1].y); return L > 2.0; };
  // ---- F1 + F2 viewmodel: catch ease and charge pull-back (deltas on the shield pose; game.js applies them) ----
  let catchSeen = -9, catchC = -9;
  M.pose = function (r) {
    const S = window.M63 && M63.S; if (!S) return null; let dx = 0, dy = 0, dr = 0, ds = 0;
    if (M.k.catch && S.catchT != null) { if (S.catchT !== catchSeen) { catchSeen = S.catchT; catchC = clk; }
      const u = (clk - catchC) / 0.05; if (u < 1 && G.t - S.catchT < 0.5) { const r0 = ss(0.55), rv = lp(r0, r, ss(u)), d = rv - r; dx += 64 * d; dy += -20 * d; dr += 0.14 * d; ds += 0.35 * d; cnt('catchEase'); } }
    if (M.k.rel && S.chg && !P.m63out) { const p = ss(S.chg.t / 0.05); dx += -7 * p; dy += 9 * p; dr += 0.05 * p; ds += -0.03 * p; }
    return (dx || dy || dr || ds) ? [dx, dy, dr, ds] : null;
  };
  // ---- QA#2/#4: buckle wipe ----
  M.buckleOn = () => M.k.buckle;
  M.buckleClip = function (ctx, wA, eA, a, sc) {   // opaque reveal around the forearm axis, half-width grows with a
    const ux = eA[0] - wA[0], uy = eA[1] - wA[1], L = Math.hypot(ux, uy) || 1, u = [ux / L, uy / L], nrm = [-u[1], u[0]], hw = a * 120 * sc, X = 400;
    ctx.beginPath(); ctx.moveTo(wA[0] - u[0] * X + nrm[0] * hw, wA[1] - u[1] * X + nrm[1] * hw); ctx.lineTo(eA[0] + u[0] * X + nrm[0] * hw, eA[1] + u[1] * X + nrm[1] * hw);
    ctx.lineTo(eA[0] + u[0] * X - nrm[0] * hw, eA[1] + u[1] * X - nrm[1] * hw); ctx.lineTo(wA[0] - u[0] * X - nrm[0] * hw, wA[1] - u[1] * X - nrm[1] * hw); ctx.closePath(); ctx.clip(); };
  // ---- F4 + F5: finisher ----
  let lastPose = null, fB = 0, fF = null, fP = 0, fC = 0, macc = 0, steps = 0;
  M.finT = function (F) {   // F5: draw prev step + (cur - prev) * alpha, alpha = own fixstep accumulator / step (slow-mo dt*0.3 fills it every frame)
    if (!M.k.slo) return F.t; if (F !== fF) return (M.ft = F.t);
    return (M.ft = lp(fP, fC, cl(macc * 60, 0, 1)));
  };
  M._upd = function (_u) { return function (dt) { const F0 = G.finisher, t0 = F0 ? F0.t : null, s0 = steps; const r = _u.apply(this, arguments);
    try { if (dt > 0) { macc += dt; if (macc > 0.25) macc = 0.25; } const n = steps - s0; macc -= n / 60; if (macc < 0) macc = 0;
      const F = G.finisher; if (n > 0 && F) { if (F !== fF || t0 == null || F0 !== F) { fF = F; fC = F.t; fP = Math.max(0, F.t - n / 60); } else { fC = F.t; fP = F.t - (F.t - t0) / n; } } if (!F) fF = null; } catch (e) { fail('finacc', e); }
    return r; }; };
  let finSeen = null;
  M.finPose = function (pose) {
    if (!M.k.fin) return pose; const F = G.finisher;
    if (!F) { lastPose = pose.slice(); finSeen = null; return pose; }
    if (F !== finSeen) { finSeen = F; fB = now(); M.finFrom = lastPose; cnt('finBlend'); }
    const from = M.finFrom; if (!from) return pose; const u = (now() - fB) / (4000 / 60); if (u >= 1) return pose; const e = ss(u + 0.25 * (1 - u) * 0);
    return [lp(from[0], pose[0], e), lp(from[1], pose[1], e), lp(from[2], pose[2], e), lp(from[3], pose[3], e)];
  };
  // ---- F8 + F9: whip time (follow-through inside the first 0.1 s of the latch; 144 Hz interp) and latch wobble ----
  M.whipT = function (w) {
    let wt = w.t; if (M.k.interp && A < 1 && pv.w === w) wt = w.t - (w.t - pv.wt) * (1 - A);
    if (M.k.latch && w._m64l) { if (P.latch) { const lt = latchT(); return (M.wt = 0.1833 + (0.46 - 0.1833) * ss(lt / 0.1)); } return (M.wt = Math.max(wt, 0.46)); }
    return (M.wt = wt);
  };
  function latchT() { const L = P.latch; if (!L) return 0; return (M.k.interp && A < 1 && pv.L === L) ? L.t - (L.t - pv.lt) * (1 - A) : L.t; }
  M.latchW = function () {
    if (!M.k.latch || !P.latch) return null; const L = P.latch, t = latchT(), k = cl(t / L.dur, 0, 1), env = Math.sin(Math.PI * Math.min(1, k * 1.15)), jerk = Math.max(0, 1 - t / 0.08);
    return [Math.sin(t * 17) * 3.5 * env - 6 * jerk, Math.sin(t * 11 + 0.7) * 4 * env + 10 * jerk, Math.sin(t * 17 + 1.1) * 0.05 * env];
  };
  // ---- wraps ----
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 300) setTimeout(go, 100); }; go(); };
  poll(() => {
    if (typeof updatePlayer !== 'function' || typeof render !== 'function' || typeof damageEnemy !== 'function' || typeof updateDead !== 'function' || !window.M63 || !M63.S || !M63.SHIELDS) return false;
    // F7 wood spin, AD#4 Crown trail.a
    for (const o of M63.SHIELDS) {
      if (o.id === 'wood' && M.k.wood) { const step = o.tex.period / o.tex.n * 60; o.spinFn = (T, dt) => { if (T._m64w == null) { T._m64w = 1; T.spin += o.tex.period / o.tex.n / 2; } T.spin += step * dt; };   /* start mid-frame so float error never lands on a frame edge */ cnt('woodSpin'); }
      if (o.id === 'm64crown' && M.k.trail && o.trail) { o.trail.a = 0.5; cnt('crownA'); }
    }
    const _up = updatePlayer; updatePlayer = function () { steps++; try { snap(); } catch (e) { fail('snap', e); }
      const hadL = !!P.latch; const r = _up.apply(this, arguments);
      try { if (M.k.latch) { if (hadL && !P.latch) M.landWait = 1; if (M.landWait && P.onGround) { M.landWait = 0; P.landDip = Math.max(P.landDip || 0, 0.06); cnt('latchDip'); } } } catch (e) { fail('dip', e); }
      return r; }; cp(_up, updatePlayer);
    if (M.k.slo) { const _uu = update; update = M._upd(_uu); cp(_uu, update); }
    const _r = render; let hzf = -1; render = function () {
      const t = now(); if (lastNow && !(G.hitstop > 0) && !G.paused) clk += Math.min(0.1, (t - lastNow) / 1000); lastNow = t;
      A = 1; try { if (window.HZI && HZI.hi && HZI.n && HZI.n.frames !== hzf && HZI.alpha != null) A = HZI.alpha; if (window.HZI && HZI.n) hzf = HZI.n.frames; } catch (e) { }
      return _r.apply(this, arguments); }; cp(_r, render);
    // F3: the shield's own hit-stop (hitFoeBD then calls hstop(K.hs)); return hits get none
    const _de = damageEnemy; damageEnemy = function (e, dmg, o) { if (!(M.k.hs && o && o.src === 'm63')) return _de.apply(this, arguments);
      const h0 = G.hitstop || 0; const r = _de.apply(this, arguments); if (G.hitstop > h0) { G.hitstop = h0; cnt('hsOwn'); } return r; }; cp(_de, damageEnemy);
    // F6: corpse launch
    const _ud = updateDead; updateDead = function (e, dt) {
      if (!M.k.corpse || !e || !e._bdL) return _ud.apply(this, arguments);
      const L = e._bdL; if (G.hitstop > 0) { e._bdL = null; try { return _ud.apply(this, arguments); } finally { e._bdL = L; cnt('corpseHold'); } }
      const vz0 = L.vz, air0 = !L.td; const r = _ud.apply(this, arguments);
      try { if (air0 && (!e._bdL || L.vz === 0)) { L.td = 1; e._m64td = clk; e._m64off = e._m64air ? Math.max(0, e.deathT - 0.08) : 0; if (e._bdL && vz0 < -2 && !L.bounced) { L.bounced = 1; L.vz = -vz0 * 0.22; } cnt('touchdown'); }
        if (air0 && !L.td) e._m64air = (e._m64air || 0) + dt; } catch (er) { fail('corpse', er); }
      return r; }; cp(_ud, updateDead);
    if (typeof enemyVisual === 'function') { const _ev = enemyVisual; enemyVisual = function (e) {
        if (!M.k.corpse || !e || !e.dead) return _ev.apply(this, arguments);
        let sv = null; if (e._bdL && !e._bdL.td && e._m64air) { sv = e.deathT; e.deathT = Math.min(e.deathT, 0.08); }
        else if (e._m64off) { sv = e.deathT; e.deathT = Math.max(0, e.deathT - e._m64off); }   // after touchdown the collapse resumes from the held pose (no skip)
        let v; try { v = _ev.apply(this, arguments); } finally { if (sv !== null) e.deathT = sv; }
        if (v && e._m64td != null && clk - e._m64td < 0.034) { v.h = (v.h || 1) * 0.86; v.w = (v.w || 1) * 1.1; cnt('squash'); }
        return v; }; cp(_ev, enemyVisual); }
    // F8: latch hit-stop + kick
    if (typeof triggerHook === 'function') { const _th = triggerHook; triggerHook = function (h) { const had = P.latch; const r = _th.apply(this, arguments);
        try { if (M.k.latch && P.latch && P.latch !== had) { G.hitstop = Math.max(G.hitstop || 0, 0.034); P.kick = (P.kick || 0) - 5; G.shake += 1.5; if (P.whip) P.whip._m64l = 1; cnt('latch'); } } catch (e) { fail('latch', e); }
        return r; }; cp(_th, triggerHook); }
    // QA#8 run HUD: (a) the item row (y 22..36) is overlapped by the toast box (starts ty-3); (b) drawIcon floors the scale at 0.25, so the 71x82 void-halberd / 74x72 void-crossbow chips spill out of their 14px slot
    M.toastY = function (ty) { try { if (!M.k.hud || !window.RUN || !RUN.on || !P || !P.wpn) return ty; const w = P.wpn;
        const row = (RUN.picks && RUN.picks.length) || w.sword === 'frost' || w.sword === 'storm' || w.sword === 'rapier' || w.sword === 'crimson' || w.sword === 'skull' || w.whip === 'fire' || w.whip === 'chain' || w.whip === 'blood' || w.ranged === 'crossbow';
        if (row && ty < 40) { cnt('toastY'); return 40; } } catch (e) { fail('toastY', e); } return ty; };
    if (M.k.hud && typeof drawRunHUD === 'function' && typeof drawIcon === 'function') { let inH = false; const _di = drawIcon, _rh = drawRunHUD;
      drawIcon = function (ctx, name, cx, cy, mw, mh) { if (inH) { try { const im = Engine.imgs[name];
            if (im && im.width && mw && mh) { const k = Math.min(mw / im.width, mh / im.height);
              if (k < 0.25) { const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)); ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h); cnt('iconFit'); return; } } } catch (e) { fail('iconFit', e); } }
        return _di.call(this, ctx, name, cx, cy, mw, mh); }; cp(_di, drawIcon);
      drawRunHUD = function (ctx) { inH = true; try { return _rh.apply(this, arguments); } finally { inH = false; } }; cp(_rh, drawRunHUD); }
    cnt('ready'); return true;
  });
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
})();
