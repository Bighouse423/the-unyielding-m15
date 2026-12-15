// ===== fndG21 (t726u/t727u: "graphics ... immersion", owner loosened fndG3: subtle, understated, gothic world colour/light allowed). VISUAL ONLY:
// no gameplay, RNG, timing, hitbox, wake-logic, save, menu or story change. Stage-1 balance untouched. All work happens at lightmap BUILD time
// (once per stage) or as a pose tweak on the returned sprite, so there is no new per-pixel pass.
//   ?fndS22=0       master off = the parent build exactly
//   ?fndG21grade=0  per-stage colour grade baked into the lightmap (shadow / highlight split tone) + fog tint nudged toward it
//   ?fndG21torch=0  warm torch pools: existing warm flickering lights get a slightly larger, warmer pool (flicker = the existing fndG1 flame breathing)
//   ?fndG21idle=0   idle life on idle regular foes: occasional head turn (glance), weapon/shoulder shift, slow breath. Wake logic untouched.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS22');
  const M = window.FNDG21 = { v: 'fndG21a', on: !off, k: { grade: !off && !z('fndG21grade'), torch: !off && !z('fndG21torch'), idle: !off && !z('fndG21idle') }, n: { lm: 0, torch: 0, idle: 0 }, err: [] };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  M.st = () => ({ v: M.v, on: M.on, k: M.k, n: M.n, err: M.err, g: M.lastGrade || null });
  if (off) return;
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub;
  // per-stage grade: sh = shadow tint, hi = lit tint (multipliers - 1), haze = fog colour to lean toward (15%)
  const GR = {
    1: { sh: [0.00, -0.03, 0.06], hi: [0.04, 0.01, -0.04], haze: [110, 80, 150] },       // ruined nave: faint violet dusk, warm candles
    2: { sh: [-0.06, 0.00, 0.08], hi: [0.03, 0.02, -0.03], haze: [60, 96, 120] },        // catacombs: cold blue-green stone
    3: { sh: [0.07, -0.05, 0.00], hi: [0.05, -0.01, -0.04], haze: [120, 40, 60] },       // ossuary: bruised blood red
    4: { sh: [-0.05, -0.01, 0.09], hi: [0.03, 0.01, -0.03], haze: [70, 86, 150] },       // courtyard: moonlit blue
    5: { sh: [0.02, -0.04, 0.07], hi: [0.04, 0.00, -0.04], haze: [96, 64, 140] },        // cathedral: violet
    6: { sh: [0.06, -0.02, -0.04], hi: [0.06, 0.02, -0.05], haze: [130, 70, 50] },       // arena: ember / dust
    7: { sh: [-0.02, 0.05, 0.02], hi: [0.02, 0.03, -0.03], haze: [70, 110, 80] },        // witch: sickly green
    8: { sh: [0.04, -0.02, -0.02], hi: [0.05, 0.01, -0.04], haze: [120, 70, 50] },       // hound kennels: rust
    9: { sh: [-0.04, 0.03, 0.06], hi: [0.01, 0.02, 0.00], haze: [60, 100, 110] },        // lich: grave cold
    10: { sh: [0.05, -0.04, 0.05], hi: [0.04, 0.00, -0.02], haze: [100, 40, 90] },       // final: dark wine
  };
  const grade = () => { const s = (RUN && RUN.stage) | 0; return GR[s] || GR[((s - 1) % 10) + 1] || null; };
  const warm = c => c && c[0] >= 0.8 && c[0] > c[2] + 0.25 && c[0] >= c[1];   // orange / yellow flame lights only (green witch / violet lights keep their colour)
  if (typeof buildLightmap === 'function') {
    const _bl = buildLightmap;
    buildLightmap = function (lights, ambient) {
      let L = lights;
      try {
        if (M.k.torch && inRun() && Array.isArray(lights)) {
          let n = 0;
          L = lights.map(l => { if (!l || !l.flicker || !warm(l.c)) return l; n++; return Object.assign({}, l, { r: l.r * 1.14, i: l.i * 1.1, c: [Math.min(1, l.c[0] * 1.0), l.c[1] * 0.93, l.c[2] * 0.78] }); });
          M.n.torch = n;
        }
      } catch (e) { fail('torch', e); L = lights; }
      const r = _bl.call(this, L, ambient);
      try {
        if (M.k.grade && inRun()) {
          const T = grade();
          if (T && LMr) {
            const N = LMr.length, sh = T.sh, hi = T.hi;
            for (let i = 0; i < N; i++) {
              const l = (LMr[i] + LMg[i] + LMb[i]) * 0.3333; let s = 1 - l / 0.9; s = s < 0 ? 0 : s > 1 ? 1 : s; const h = 1 - s;
              LMr[i] *= 1 + sh[0] * s + hi[0] * h; LMg[i] *= 1 + sh[1] * s + hi[1] * h; LMb[i] *= 1 + sh[2] * s + hi[2] * h;
              if (LTr[i]) { LTr[i] *= 1 + hi[0]; LTg[i] *= 1 + hi[1]; LTb[i] *= 1 + hi[2]; }
            }
            if (typeof HAZE !== 'undefined' && T.haze) { const hs = HAZE[0] + ',' + HAZE[1] + ',' + HAZE[2]; if (hs !== M.hazeOut || !M.hazeBase) M.hazeBase = [HAZE[0], HAZE[1], HAZE[2]]; for (let c = 0; c < 3; c++) HAZE[c] = Math.round(M.hazeBase[c] * 0.85 + T.haze[c] * 0.15); M.hazeOut = HAZE[0] + ',' + HAZE[1] + ',' + HAZE[2]; }
            M.lastGrade = RUN.stage; M.n.lm++;
          }
        }
      } catch (e) { fail('grade', e); }
      return r;
    };
    try { for (const k in _bl) buildLightmap[k] = _bl[k]; } catch (e) { }
  }
  // ---------- idle life (pose only; installs after fndG1's anim layer and fndA20's wrapper so it sits on top) ----------
  if (M.k.idle) {
    let tries = 0;
    const hook = () => {
      const a20 = () => window.FNDA20 && FNDA20.on && (FNDA20.k.swing || FNDA20.k.hit || FNDA20.k.walk);   // wait for fndA20's wrapper (installs ~6.5 s+) so idle life always sits on top of it
      if (typeof enemyVisual !== 'function' || ((!enemyVisual.fndG1 || (a20() && !enemyVisual._fndA20)) && tries++ < 160)) return setTimeout(hook, 250);
      if (enemyVisual.fndG21) return;
      const _ev = enemyVisual;
      enemyVisual = function (e) {
        const v = _ev.apply(this, arguments);
        try {
          if (!v || !e || e.dead || !inRun() || (e.d && e.d.boss) || e.state !== 'idle' || e.hurtT > 0 || M.bypass) return v;   // a hit (fndA20 squash) is never layered with idle motion
          const t = G.t || 0; let ph = e.__g21; if (ph === undefined) ph = e.__g21 = (((e.x * 7.31 + e.y * 3.17) * 13.7) % 100 + 100) % 100;   // position hash, no RNG draw
          const fly = e.d && e.d.fly;
          // slow breath (chest rise) - on top of fndG1's breathing, kept tiny
          v.h *= 1 + 0.012 * Math.sin(t * 1.7 + ph);
          // weapon / shoulder shift every ~4.5 s: a short settle of the stance
          const ws = ((t + ph) % 4.5) / 4.5; if (ws < 0.12) { const k = Math.sin(ws / 0.12 * Math.PI); v.skew = (v.skew || 0) + 0.05 * k * (ph % 2 < 1 ? 1 : -1); v.w *= 1 + 0.02 * k; }
          // head turn: every ~7 s a ground foe glances the other way for ~0.9 s (eased lean so it does not snap)
          if (!fly) { const gs = ((t * 0.9 + ph * 1.7) % 7) ; if (gs < 0.9) { const k = Math.sin(gs / 0.9 * Math.PI); v.lean = (v.lean || 0) + 0.06 * k; if (k > 0.55) v.flip = !v.flip; } }
          M.n.idle++;
        } catch (er) { fail('idle', er); }
        return v;
      };
      try { for (const k in _ev) enemyVisual[k] = _ev[k]; } catch (e) { }
      enemyVisual.fndG21 = 1; try { if (window.GAME && GAME.dbg) GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    };
    setTimeout(hook, 300);
  }
})();
