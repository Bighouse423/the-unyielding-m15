// ===== m64b (TU Animator prototype, on m63p df0c071): animation timing/offset pass. No new art, no swing trails, kills keep m22k's short cap.
// Master kill ?m64b=0. Each fix has its own flag (default ON unless noted):
//   ?m64bvm=0    bug: Low/auto-low viewmodel redraws every 2nd frame (m28 pvm) even while swinging -> full rate whenever the hands move (m28.js want())
//   ?m64bhs=0    bug: m21zp hit-stop budget measured on the wall clock -> measured on game time (m21zp.js)
//   ?m64blite=0  fixes 1-3: light swings s0/s1 re-keyed (slower wind-up, peak pulled on-screen, recovery from below). Same 0.30 s length, same hit frame (hitAt 0.40)
//   ?m64bheavy=1 fix 4 (OPT-IN): heavy s2 hang at the top + compressed strike, same 0.44 s length, same hit frame (hitAt 0.48)
//   ?m64bwu=0    fix 5: one eased enemy wind-up (replaces game.js linear stretch + m60 squash that cancelled out), tremble in the last 15%
//   ?m64bsnap=0  fix 6: enemy strike frame snaps toward the camera (x1.12, up to 0.25 tile), held 2/3/4 frames by size, eases back 0.12 s
//   ?m64bhit=0   fix 7: player-hit reaction scaled by attacker size: hit-stop 3/4/5 frames (m63p already gives every hit 3), decaying hand kick 6/12/18 px, camera pitch kick -4/-6/-9 (m63p: -4 for all)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('m64b');
  const M = window.M64B = { on: !off, k: { vm: !off && !z('m64bvm'), hs: !off && !z('m64bhs'), lite: !off && !z('m64blite'), heavy: !off && /[?&]m64bheavy=1(&|$)/.test(Q), wu: !off && !z('m64bwu'), snap: !off && !z('m64bsnap'), hit: !off && !z('m64bhit') }, n: {}, err: [], kk: null };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const ss = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
  const size = d => d.boss ? 2 : d.h < 1.0 ? 0 : d.h < 2.0 ? 1 : 2;   // small / medium / large by sprite height (tiles)
  if (off) return;
  const poll = (fn, delay) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 300) setTimeout(go, 100); }; setTimeout(go, delay || 0); };

  // ---------- fixes 1-3 / 4: swing re-keys (pose keys only; SWING durations and hitAt untouched -> identical hit timing) ----------
  // key = [t, pivotX, pivotY, rot, scale]; contact keys (t = hitAt) keep the shipped contact pose.
  M.SWK0 = typeof SWK !== 'undefined' ? SWK.map(k => k.map(r => r.slice())) : null;
  const LITE = [
    [[0, 408, 216, -0.72, 1], [0.20, 436, 186, 0.22, 1.0], [0.30, 430, 180, 0.40, 1.03], [0.40, 300, 148, -0.55, 1.1], [0.52, 150, 188, -1.8, 1.05], [0.64, 118, 216, -2.1, 1.0], [0.80, 250, 330, -1.6, 1.0], [1, 408, 216, -0.72, 1]],
    [[0, 408, 216, -0.72, 1], [0.20, 226, 186, -0.42, 1.0], [0.30, 190, 180, -0.55, 1.03], [0.40, 284, 142, 0.1, 1.1], [0.52, 430, 184, 1.55, 1.05], [0.64, 456, 216, 1.9, 1.0], [0.80, 380, 330, 1.4, 1.0], [1, 408, 216, -0.72, 1]],
  ];
  const HEAVY = [[0, 408, 216, -0.72, 1], [0.16, 382, 150, 0.30, 1.05], [0.30, 344, 106, 0.58, 1.1], [0.40, 340, 102, 0.64, 1.11], [0.48, 268, 166, -0.25, 1.2], [0.55, 214, 262, -1.2, 1.16], [0.72, 240, 282, -1.35, 1.1], [1, 408, 216, -0.72, 1]];
  try {
    if (typeof SWK !== 'undefined') {
      if (M.k.lite) { SWK[0].splice(0, SWK[0].length, ...LITE[0]); SWK[1].splice(0, SWK[1].length, ...LITE[1]); cnt('lite'); }
      if (M.k.heavy) { SWK[2].splice(0, SWK[2].length, ...HEAVY); cnt('heavy'); }
    }
  } catch (e) { fail('swk', e); }

  // ---------- bug 1 helper: "the hands are moving" (m28 pvm only caches the viewmodel when this is false) ----------
  let lastRaise = 0, lastBob = 0, busyT = 0;
  M.vmBusy = function () {
    if (!M.k.vm) return false;
    try {
      const mv = Math.abs((P.raise || 0) - lastRaise) > 1e-4 || (P.bobAmt || 0) > 0.03 || Math.abs(P.sway || 0) > 0.3; lastRaise = P.raise || 0;
      const act = !!(P.sw || P.whip || G.finisher || P.swapT > 0 || P.bash || P.pistol || P.hurtT > 0 || P.dodgeT > 0 || P.m63out || (P.shieldKick || 0) > 0.01 || (P.blockShake || 0) > 0.01 || (P.parryFlash || 0) > 0.01 || M.kickA() || P.latch);
      if (act || mv) busyT = G.t; return G.t - busyT < 0.1;   // stay full rate 0.1 s after the last motion so the cache never resumes mid-settle
    } catch (e) { return true; }
  };

  // ---------- fix 7: player hit reaction ----------
  M.kickA = function () {   // 0..1 envelope: 2-frame attack, then exp decay (tau 90 ms), gone by 0.5 s
    const k = M.kk; if (!k) return 0; const tt = G.t - k.t0; if (tt < 0 || tt > 0.5) { if (tt > 0.5) M.kk = null; return 0; }
    return tt < 0.033 ? tt / 0.033 : Math.exp(-(tt - 0.033) / 0.09);
  };
  if (M.k.hit) poll(() => {
    if (typeof hurtPlayer !== 'function') return false; if (hurtPlayer._m64b) return true;
    const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      const r = _h.apply(this, arguments);
      try {
        if (r === 'hit' && opt && opt.src && opt.src.d) {
          const e = opt.src, s = size(e.d), HS = [0, 4 / 60, 5 / 60][s];
          if (HS) G.hitstop = Math.max(G.hitstop || 0, HS);
          const lat = -(e.x - P.x) * Math.sin(P.ang) + (e.y - P.y) * Math.cos(P.ang);
          M.kk = { t0: G.t, a: [6, 12, 18][s], s: lat < 0 ? -1 : 1 }; P.kick -= [0, 2, 5][s]; cnt('hit' + s);
        }
      } catch (er) { fail('hit', er); }
      return r;
    };
    Object.assign(hurtPlayer, _h); hurtPlayer._m64b = 1; return true;
  }, 3000);
  if (M.k.hit) poll(() => {
    if (typeof drawViewModel !== 'function') return false; if (drawViewModel._m64b) return true;
    const _dv = drawViewModel;
    drawViewModel = function (ctx) {
      const k = M.kickA(); if (!k || !M.kk) return _dv.apply(this, arguments);
      const dx = Math.round(-M.kk.s * M.kk.a * 0.5 * k), dy = Math.round(M.kk.a * k);
      ctx.save(); ctx.translate(dx, dy); try { return _dv.apply(this, arguments); } finally { ctx.restore(); }
    };
    Object.assign(drawViewModel, _dv); drawViewModel._m64b = 1; return true;
  }, 3200);

  // ---------- fixes 5 + 6: enemy wind-up curve + strike snap (visual only; AI, hitboxes and damage frames untouched) ----------
  if (M.k.wu || M.k.snap) poll(() => {
    if (typeof enemyVisual !== 'function' || !enemyVisual._m60 && window.M60 && M60.k && M60.k.anim) return false; if (enemyVisual._m64b) return true;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || e.dead) return v;
        const d = e.d, boss = !!d.boss, s = size(d);
        if (e.st !== e._m64st || e.state !== e._m64ss) { e._m64st = e.st; e._m64ss = e.state; e._m64T = G.t; }
        const sts = e.st + Math.min(1 / 60, Math.max(0, G.t - e._m64T));   // sub-step time so 144 Hz frames between 60 Hz sim steps don't hold
        if (M.k.wu && e.state === 'windup') {
          const wu = boss ? ((typeof BOSS_WU !== 'undefined' && BOSS_WU[e.atk]) || 0.7) / (e.phase2 ? 1.25 : 1) : (d.windup || 0.5);
          const u = Math.max(0, Math.min(1, sts / wu)), A = u < 0.85 ? ss(u / 0.85) : 1, kb = boss ? 1.25 : 1;
          v.h *= 1 - 0.14 * A * kb; v.w *= 1 + 0.10 * A * kb; v.lean = (v.lean || 0) - 0.28 * A; v.z -= 0.03 * A * e.h;
          v.skew = (v.skew || 0) - (e.side || 1) * 0.10 * A;
          if (u > 0.85) v.skew += Math.sin(G.t * 55) * 0.035 * ((u - 0.85) / 0.15);   // deterministic tremble, last 15%
          cnt('wu');
        }
        if (M.k.snap) {
          if (e.state === 'strike' && e._m64prev !== 'strike') e._m64s0 = G.t;
          e._m64prev = e.state;
          if (e._m64s0 != null) {
            const hold = [2, 3, 4][s] / 60, back = 0.12, tt = G.t - e._m64s0;
            if (tt < hold + back) {
              const k = tt < hold ? 1 : 1 - ss((tt - hold) / back), amp = (d.ranged ? 0.5 : 1) * (boss ? 0.6 : 1), sc = 1 + 0.12 * k * amp;
              v.w *= sc; v.h *= sc;
              const dx = P.x - e.x, dy = P.y - e.y, L = Math.hypot(dx, dy) || 1, mv = Math.min(0.25 * k * amp, Math.max(0, L - 0.45));
              v.x += dx / L * mv; v.y += dy / L * mv; cnt('snap');
            } else e._m64s0 = null;
          }
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    Object.assign(enemyVisual, _ev); enemyVisual._m64b = 1; return true;
  }, 3000);
})();
