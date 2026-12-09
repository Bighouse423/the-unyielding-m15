// ===== fndO (slice 8, animation polish from the TU Animator daily checks of 2026-12-08 / 12-09): three small draw-only fixes.
//   ?fndO=0       master off = the fndN pin (1848cfe4): nothing below runs
//   ?fndOdeath=1  (fndP: ON by default, approved by TU Art Director on Dec 9; ?fndOdeath=0 turns it off; FNDO_DEATH_DEFAULT below)
//                 collapse deaths (fndI zombie/skeleton/azombie frames) and the gladiator / royal guard bone-fall: over the last 67 ms
//                 (4 frames at 60 Hz, time based) before each death-pose swap the held pose squashes toward the next pose's body height,
//                 feet anchored, same pixels, so the swap lands on a matching silhouette instead of a 57-96 px one-frame pop.
//   ?fndOedge=0   a hit from a foe you are facing no longer paints m64i's red top band for 20 frames: m64i's edge flash is turned off ONLY
//                 while fndB's directional edge flash is active (fndB covers behind / off-screen / overhead hits). With ?fndBedge=0 or
//                 ?fndB=0 m64i's flash stays, so rear hits still get one.
//   ?fndOkick=0   fndJ's weapon recoil (P.sway impulse) is held at full through the hit-stop and then fades by time (half-life ~66 ms at any
//                 frame rate: the old per-draw-frame 16 % ease lasted 66 ms at 60 Hz but 28 ms at 144 Hz and lost 40 % during hit-stop).
//                 Amplitudes unchanged (5.04 light / 7.59 heavy on the first drawn frame).
// No damage, HP, spawn, AI, timing, hit-stop, RNG, menu or HUD-style change. Bosses (incl. the Vampire Knight) untouched.
(function () {
  'use strict';
  const FNDO_DEATH_DEFAULT = 1;   // <- the ONE constant: 0 = death squash is opt-in (?fndOdeath=1), 1 = ships ON (?fndOdeath=0 turns it off)
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), one = k => new RegExp('[?&]' + k + '=1(&|$)').test(Q);
  const off = z('fndO');
  const M = window.FNDO = { on: !off, k: {}, n: {}, err: [], v: 'fndPa', deathDefault: FNDO_DEATH_DEFAULT };
  M.k.death = !off && (FNDO_DEATH_DEFAULT ? !z('fndOdeath') : one('fndOdeath'));
  M.k.edge = !off && !z('fndOedge');
  M.k.kick = !off && !z('fndOkick');
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };

  // ---------- 1. death-pose squash (default OFF) ----------
  if (M.k.death) {
    const W = M.W = 0.067, FR = {};
    const frac = n => { if (FR[n] !== undefined) return FR[n]; const t = Engine.tex[n]; if (!t || !t.d) return 1; let top = t.h, bot = -1;
      for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if ((t.d[y * t.w + x] >>> 24) > 24) { if (y < top) top = y; if (y > bot) bot = y; }
      return (FR[n] = bot >= top ? (bot - top + 1) / t.h : 1); };
    const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const MINK = 0.5;   // fndP: never squash below 0.5 of the held pose (nearest-neighbour then skips at most every other texel row, so 1 px outline rows stay)
    const squashK = k => { if (k < MINK) { cnt('clamp'); return MINK; } return k; };
    poll(() => {
      if (typeof enemyVisual !== 'function') return false;
      if (window.FNDN && FNDN.on && !enemyVisual._fndN) return false;   // wrap outside fndN's visual layer
      const _ev = enemyVisual;
      enemyVisual = function (e) {
        const v = _ev.apply(this, arguments);
        try {
          if (!v || !e || !e.dead || !e.d || e.d.boss) return v;
          const dt = e.deathT || 0;
          if (e.deathType === 'collapse' && window.FNDI && FNDI.frames && FNDI.frames[e.d.spr]) {
            const F = FNDI.frames[e.d.spr]; let cur = null, nxt = null, tEnd = 0;
            if (F.d1 && v.tex === F.d1.n && F.d2) { cur = F.d1; nxt = F.d2; tEnd = 0.3; }
            else if (F.d2 && v.tex === F.d2.n && F.d3) { cur = F.d2; nxt = F.d3; tEnd = 0.66; }
            if (cur && dt > tEnd - W) { const r = (nxt.sy * frac(nxt.n)) / (cur.sy * frac(cur.n)), q = ss((dt - (tEnd - W)) / W); if (r < 1) { v.h *= squashK(1 + (r - 1) * q); cnt('col'); } }
          } else if (e.deathType === 'm9bonefall' && v.tex === e.d.spr && dt > 0.32 - W && dt < 0.32) {
            const r = (0.34 * frac('bonepile')) / (v.h * frac(v.tex)), q = ss((dt - (0.32 - W)) / W); if (r < 1) { v.h *= squashK(1 + (r - 1) * q); cnt('bone'); }
          }
        } catch (er) { fail('death', er); }
        return v;
      };
      try { Object.assign(enemyVisual, _ev); } catch (e) { }
      enemyVisual._fndOd = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
      return true;
    }, 300);
  }

  // ---------- 2. no double edge flash on frontal hits ----------
  // m64i paints an edge band on EVERY hit (20 frames); fndB already draws the directional flash for behind / off-screen / overhead hits.
  // Switch m64i's off only while fndB's is active, so ?fndBedge=0 / ?fndB=0 keep m64i's flash.
  if (M.k.edge) poll(() => {
    if (!(window.M64I && M64I.k)) return false;
    if (window.FNDB && FNDB.on !== false && FNDB.k && FNDB.k.edge) { M64I.k.edge = false; cnt('m64iEdgeOff'); }
    return true;
  }, 100);

  // ---------- 3. weapon recoil: hold through hit-stop, fade by time ----------
  // fndJ adds an impulse to P.sway; game.js eases P.sway toward its turn target by 16 % per DRAWN frame (no dt). We track the kick part
  // K and, before each drawViewModel, pre-compensate P.sway so the same ease leaves K*g behind: g = 0.84 on the landing frame (= the old
  // first-frame amplitude), 1 while G.hitstop > 0, then 0.5^(dt/0.066). Rendering still reads P.sway, the turn-lag part is untouched.
  if (M.k.kick) {
    const HL = 0.066, EASE = 0.84;
    let K = 0, fresh = 0, lastG = -1;
    poll(() => {
      if (typeof damageEnemy !== 'function' || typeof drawViewModel !== 'function' || !window.FNDJ) return false;
      const _de = damageEnemy;
      damageEnemy = function (e, dmg, o) {
        const s0 = (typeof P !== 'undefined') ? P.sway : 0, k0 = FNDJ.n && FNDJ.n.kick || 0;
        const r = _de.apply(this, arguments);
        try { if (typeof P !== 'undefined' && typeof P.sway === 'number' && (FNDJ.n.kick || 0) > k0) { const d = P.sway - s0; if (d) { K += d; fresh += d; cnt('kick'); } } } catch (er) { fail('kickhit', er); }
        return r;
      };
      try { Object.assign(damageEnemy, _de); } catch (e) { }
      try { GAME.dbg.damageEnemy = damageEnemy; } catch (e) { }
      const _dv = drawViewModel;
      drawViewModel = function () {
        let comp = 0;
        try {
          const t = G.t, dtt = lastG < 0 ? 1 / 60 : Math.max(0, Math.min(0.1, t - lastG)); lastG = t;
          if (K && (G.state !== 'play' || Math.abs(K) < 0.03)) { K = 0; fresh = 0; }
          if (K) {
            const old = K - fresh, hold = G.hitstop > 0, g = hold ? 1 : Math.pow(0.5, dtt / HL);
            comp = old * (g / EASE - 1);          // the ease multiplies the whole sway by 0.84; this makes the old kick end up at old*g
            K = old * g + fresh * EASE; fresh = 0;  // a kick that landed this frame keeps the normal first-frame ease (5.04 / 7.59)
            if (Math.abs(K) < 0.03) K = 0;
            cnt('kickFrames');
          }
        } catch (er) { fail('kick', er); comp = 0; }
        if (comp) P.sway += comp;
        return _dv.apply(this, arguments);
      };
      try { for (const k of Object.keys(_dv)) drawViewModel[k] = _dv[k]; } catch (e) { }
      drawViewModel._fndO = 1;
      M.kickK = () => K;
      return true;
    }, 3500);
  }
})();
