'use strict';
// m64e.js - m64e fixes on top of live m64d (pin 2c56fdca). Visual only. ?m64e=0 (or ?m64d=0) = m64d / m64b exactly.
//   ?m64ea=0       AD 6c      epics' held rim draws at rest / raised (m63.js local() early return lets it through)
//   ?m64ecatch=0   QA m64d#1/#2 catch: the visual raise eases from the ACTUAL arm pose (r before the catch) to the new raise over 7 frames; no-block catch keeps the fist where it is. Kick onset is 5 frames so wood/Starbreaker's shared shieldKick (+10x,-10y) doesn't stack a 28px step on the ease
//   ?m64ebuckle=0  QA m64d#3  strap/buckle fades by time (alpha ramp, 4 frames) on raise and lower; no hard-edged wipe
//   ?m64eghost=0   QA m64d#4  epic afterimages grow by SIM steps (not drawn frames): same count at 60 and 144 Hz, steady between steps
//   ?m64ehud=0     QA m64d#5  run HUD stack-count digits sit inside their 14px slot
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m64e') || z('m64d') || !window.M64D;
  const M = { on: !off, k: {}, n: {}, err: [], v: 'm64e' };
  for (const k of ['a', 'catch', 'buckle', 'ghost', 'hud']) M.k[k] = !off && !z('m64e' + k);
  if (off) { window.M64E_OFF = M; return; }
  window.M64E = M;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const now = () => performance.now();
  // ---- catch: visual raise eased from the arm's actual pose ----
  const DUR = 7 / 60 * 1000;   // 7 frames at 60 Hz, by wall time so 144 Hz gets more, smaller steps; does not freeze in hit-stop. 5 frames left wood/Starbreaker at ~28 px (shared kick + raise); 7 keeps every shield at or under a normal raise step
  const sm = v => v * v * (3 - 2 * v), inv = y => 0.5 - Math.sin(Math.asin(1 - 2 * cl(y, 0, 1)) / 3);
  let lastVis = 0, ease = null, catchSeen = -9, catchWall = -1e9, catchClk = 0;
  M.kf = function () { return M.k.catch ? cl(((window.M64F && M64F.k.catch && window.HZI && HZI.hi && window.M64D && M64D.clk ? (M64D.clk() - catchClk) * 1000 : now() - catchWall)) / (5 / 60 * 1000), 0, 1) : 1; };   /* [m64f] at >=90 Hz (HZI.hi) the kick onset runs on the display clock (stops in hit-stop), so it starts from 0 when the freeze ends instead of jumping in by the frozen interpolation alpha */   // catch kick onset ramp (5 frames): wood/Starbreaker use the shared +10x/-10y kick; 2 frames stacked a ~28 px step on the raise ease
  function tick() { const S = window.M63 && M63.S; if (S && S.catchT !== catchSeen) { catchSeen = S.catchT; catchWall = now(); catchClk = window.M64D && M64D.clk ? M64D.clk() : 0; return true; } return false; }
  M.vraise = function () {
    const pr = P.raise; if (!M.k.catch) return pr;
    const tg = (window.M64F && M64F.k.catch && P.shieldUp) ? 1 : pr;   /* [m64f] ease target = where the raise is going (1 while blocking), not the 60 Hz-stepped / hit-stop-frozen interpolated P.raise: no 20+ px step once the freeze ends at 144 Hz */
    try { const S = window.M63 && M63.S;
      if (tick() && tg - lastVis > 0.08 && G.t - S.catchT < 0.3) { ease = { t0: now(), from: lastVis }; cnt('catchEase'); }
      if (ease) { const u = (now() - ease.t0) / DUR; if (u >= 1) { ease = null; }
        else { const e = 0.6 * u + 0.4 * ss(u), rf = sm(cl(ease.from, 0, 1)), rt = sm(cl(tg, 0, 1)); lastVis = inv(rf + (rt - rf) * e); return lastVis; } }
    } catch (e) { fail('vraise', e); }
    lastVis = pr; return pr;
  };
  // ---- strap/buckle alpha ramp duration (game.js m64Strap) ----
  M.sd = () => M.k.buckle ? 0.0667 : 0.05;
  // ---- ghosts by sim step ----
  let sstep = 0; M.sstep = () => sstep;
  // ---- wraps ----
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 300) setTimeout(go, 100); }; go(); };
  poll(() => {
    if (typeof updatePlayer !== 'function' || typeof text !== 'function' || typeof drawRunHUD !== 'function' || !window.M64D || !M64D.pose) return false;
    const _up = updatePlayer; updatePlayer = function () { sstep++; return _up.apply(this, arguments); }; cp(_up, updatePlayer);
    // M64D.pose without its fixed-0.55 catch ease (the eased raise now lives in M.vraise): keeps the charge pull-back
    const _pose = M64D.pose; M64D.pose = function (r) {
      if (!M.k.catch) return _pose.apply(this, arguments);
      const S = window.M63 && M63.S; if (!S) return null; let dx = 0, dy = 0, dr = 0, ds = 0;
      if (M64D.k.rel && S.chg && !P.m63out) { const p = ss(S.chg.t / 0.05); dx += -7 * p; dy += 9 * p; dr += 0.05 * p; ds += -0.03 * p; }
      return (dx || dy || dr || ds) ? [dx, dy, dr, ds] : null; };
    // QA m64d#5: HUD stack digits at x+12 spill into the next 14px slot (stride 16): pull them inside
    if (M.k.hud) { let inH = false; const _tx = text, _rh = drawRunHUD;
      text = function (ctx, str, x, y) { if (inH && y === 30 && typeof str === 'string' && /^\d+$/.test(str) && arguments[4] === '#ffffff' && arguments[5] == null) { const a = Array.prototype.slice.call(arguments); a[2] = x - 5 - 4 * (str.length - 1); cnt('digit'); return _tx.apply(this, a); } return _tx.apply(this, arguments); }; cp(_tx, text);
      drawRunHUD = function () { inH = true; try { return _rh.apply(this, arguments); } finally { inH = false; } }; cp(_rh, drawRunHUD); }
    cnt('ready'); return true;
  });
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
})();
