// ===== fndN (slice 7, polish): foes that read in the dark, a clear wind-up glint on regular foes, a crisp impact burst on hits,
//       an earlier roll/block lesson, and stage-start cache warm-up.
//   ?fndN=0      master off = the fndM pin (3490c339): nothing below runs
//   ?fndNread=0  non-boss foes standing in dark or fogged cells get a small light lift (capped) so their silhouette separates from the wall
//                behind them; their haze is eased the same way. Draw only.
//   ?fndNtele=0  REGULAR foes only (never bosses): while a foe winds up an attack a small pixel star glints above its head (gold = melee,
//                orange = ranged), popping in at the start of the wind-up and growing with it. It only shows when the foe is in view
//                (not through walls). Wind-up timings, damage and AI untouched.
//   ?fndNhit=0   every hit on a non-boss foe throws a short (0.13 s) pixel impact burst from the hit point. Draw only, no RNG used.
//   ?fndNtip=0   stage 1-2: the first time a foe winds up near you, one 'NEW: ROLL AND BLOCK' card names Q/E roll and F block / parry.
//                Once per save; it waits for the fight to calm like the fndM teaching toasts.
//   ?fndNperf=1  (default OFF) stage start: the sprite span / core / blood-mask caches for every foe sprite are filled during the stage-intro iris
//                instead of on the first frame a foe is seen (same values, filled earlier).
// No gameplay, damage, HP, spawn, timing, RNG, menu or HUD-style change. Vampire Knight and other bosses untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndN');
  const M = window.FNDN = { on: !off, k: {}, n: {}, err: [], v: 'fndNb' };
  for (const k of ['read', 'tele', 'hit', 'tip']) M.k[k] = !off && !z('fndN' + k);
  M.k.perf = !off && /[?&]fndNperf=1(&|$)/.test(Q);   // default OFF: A/B on stages 3-4 showed no stage-start gain (see reports/fndN/BASELINE.md)
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const L3 = [0, 0, 0];

  // ---------- read + hit marks (outermost enemyVisual wrapper, after fndI) ----------
  if (M.k.read || M.k.hit) poll(() => {
    if (typeof enemyVisual !== 'function') return false;
    if (enemyVisual._fndN) return true;
    if (window.FNDI && FNDI.on && !enemyVisual._fndI) return false;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.d.boss) return v;
        if (M.k.hit && !e.dead) { const f = e.flash || 0; if (f > 0.9 && !(e._fnF > 0.9)) { e._fnHit = G.t; cnt('hitMark'); } e._fnF = f; }
        if (M.k.read && !e.dead && v.lit !== false && typeof lightAt === 'function') {
          lightAt(e.x, e.y, L3); const lum = (L3[0] + L3[1] + L3[2]) / 3;
          if (lum < M.LUM) { const lift = Math.min(M.LIFT, (M.LUM - lum) * M.LK); v.glow = (v.glow || 0) + lift; cnt('lift'); M.lastLum = lum; }
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndN = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { } return true;
  }, 5600);
  M.LUM = 0.8; M.LIFT = 0.2; M.LK = 0.55;

  // ---------- tele + hit: overlays on the world layer (under the weapon, moves with shake) ----------
  const seen = (cam, x, y, zz) => {   // on screen and no wall between you and the foe (other foes in front do not hide it)
    try {
      const p = project(cam, x, y, zz); if (!p) return null;
      if (p.x < 2 || p.x > W - 2 || p.y > H - 2) return null;
      if (typeof losTo === 'function' && !losTo(cam.x, cam.y, x, y)) return null;
      return p;
    } catch (e) { return null; }
  };
  function star(ctx, x, y, r, col, a, core) {
    x = Math.round(x); y = Math.round(y); r = Math.max(2, Math.round(r));
    ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#1a0610';   // dark backing so it reads on bright walls
    ctx.fillRect(x - 1, y - r - 1, 3, 2 * r + 3); ctx.fillRect(x - r - 1, y - 1, 2 * r + 3, 3);
    ctx.globalAlpha = a; ctx.fillStyle = col;
    ctx.fillRect(x, y - r, 1, 2 * r + 1); ctx.fillRect(x - r, y, 2 * r + 1, 1);
    const d = Math.max(1, Math.round(r * 0.4)); for (let i = 1; i <= d; i++) { ctx.fillRect(x - i, y - i, 1, 1); ctx.fillRect(x + i, y - i, 1, 1); ctx.fillRect(x - i, y + i, 1, 1); ctx.fillRect(x + i, y + i, 1, 1); }
    ctx.fillStyle = core; ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.globalAlpha = 1;
  }
  if (M.k.tele || M.k.hit) poll(() => {
    if (typeof drawSlashes !== 'function' || typeof project !== 'function') return false;
    if (drawSlashes._fndN) return true;
    const _ds = drawSlashes;
    drawSlashes = function (ctx, cam, rdt) {
      const r = _ds.apply(this, arguments);
      try {
        if (G.state === 'play' && G.enemies) {
          ctx.save();
          for (const e of G.enemies) {
            if (!e || !e.alive || e.dead || e.hidden || !e.d || e.d.boss) continue;
            const dx = e.x - cam.x, dy = e.y - cam.y, dd = dx * dx + dy * dy; if (dd > 196) continue;
            if (M.k.tele && e.state === 'windup' && e.awake) {
              const wu = e.d.windup || 0.5, k = Math.max(0, Math.min(1, (e.st || 0) / wu));
              let p = null; const pb = seen(cam, e.x, e.y, (e.z || 0) + (e.h || 1) * 0.6);
              if (pb) { const ph = project(cam, e.x, e.y, (e.z || 0) + (e.h || 1) * 0.86 + 0.08); p = { x: pb.x, y: Math.max(12, ph ? ph.y : 12), s: pb.s }; }   // head above the view: the glint stays at the top edge
              if (p) {
                const pop = (e.st || 0) < 0.08 ? 1.5 - 0.5 * (e.st / 0.08) : 1, base = Math.max(4, Math.min(10, p.s * 0.07));
                const ranged = !!e.d.ranged, pul = 0.85 + 0.15 * Math.sin((G.t || 0) * 30);
                star(ctx, p.x, p.y, base * (0.75 + 0.35 * k) * pop, ranged ? '#ff9a28' : '#ffd448', Math.min(1, 0.8 + 0.2 * k) * pul, '#ffffff');
                cnt('teleDraw');
              }
            }
            if (M.k.hit && e._fnHit !== undefined) {
              const a = (G.t || 0) - e._fnHit; if (a >= 0 && a < 0.13) {
                const p = seen(cam, e.x, e.y, (e.z || 0) + (e.h || 1) * 0.6); if (p && p.y >= 2) {
                  const q = a / 0.13, R = Math.max(4, Math.min(16, p.s * 0.09)), r0 = R * (0.25 + 0.75 * q), r1 = r0 + R * 0.45 * (1 - q), al = 1 - q * q;
                  ctx.globalAlpha = al; ctx.fillStyle = q < 0.35 ? '#ffffff' : '#ffe0a0';
                  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + 0.39; const c = Math.cos(an), s = Math.sin(an);
                    for (let rr = r0; rr <= r1; rr += 1) ctx.fillRect(Math.round(p.x + c * rr), Math.round(p.y + s * rr * 0.85), 1, 1); }
                  ctx.globalAlpha = 1; cnt('hitDraw');
                }
              }
            }
          }
          ctx.restore();
        }
      } catch (er) { fail('ds', er); }
      return r;
    };
    try { Object.assign(drawSlashes, _ds); } catch (e) { }
    drawSlashes._fndN = 1; return true;
  }, 5600);

  // ---------- tip ----------
  if (M.k.tip) {
    let pend = 0, calmT = 0;
    setInterval(() => {
      try {
        if (G.state !== 'play' || !window.RUN || !RUN.on || RUN.hub || typeof SAVE === 'undefined' || !SAVE) return;
        if (SAVE.fndN && SAVE.fndN.dodgeTip) return;
        if (!pend) {
          if (RUN.stage > 2) return;
          for (const e of G.enemies) if (e.alive && !e.d.boss && e.state === 'windup' && Math.hypot(e.x - P.x, e.y - P.y) < 4) { pend = G.time || 0.001; calmT = 0; cnt('tipArm'); break; }
          return;
        }
        let busy = P.hurtT > -1.2; for (const e of G.enemies) if (e.alive && e.awake && !e.hidden && Math.hypot(e.x - P.x, e.y - P.y) < 7) { busy = true; break; }
        calmT = busy ? 0 : calmT + 0.25;
        if (calmT >= 1 || (G.time || 0) - pend > 20) {
          SAVE.fndN = SAVE.fndN || {}; SAVE.fndN.dodgeTip = 1; if (typeof writeSave === 'function') writeSave();
          toast('NEW: ROLL AND BLOCK', 'A glint over a foe means it is about to strike. Roll with Q / E (or double-tap a direction). Hold F to block - block just as it lands to PARRY.', '#ffe080', 6);
          cnt('tipShown'); pend = 0;
        }
      } catch (e) { fail('tip', e); }
    }, 250);
  }

  // ---------- perf: warm the per-sprite caches before the first fight frame ----------
  if (M.k.perf) {
    const warm = () => {   // a few sprites per tick (<= 4 ms each) so the warm-up itself never makes a long frame
      let names = [];
      try {
        const S = new Set();
        for (const e of (G.enemies || [])) if (e && e.d && e.d.spr) S.add(e.d.spr);
        if (window.FNDI && FNDI.frames) for (const n of Array.from(S)) { const F = FNDI.frames[n]; if (F) for (const k in F) { const f = F[k]; if (f && f.n) S.add(f.n); else if (Array.isArray(f)) for (const g of f) if (g && g.n) S.add(g.n); } }
        names = Array.from(S);
      } catch (e) { fail('warm', e); }
      let i = 0, ms = 0, worst = 0;
      const step = () => {
        const t0 = performance.now();
        try {
          while (i < names.length && performance.now() - t0 < 4) {
            const n = names[i++], t = Engine.tex[n]; if (!t) continue;
            try { texSpans(n, t); } catch (e) { } try { if (typeof sprCore === 'function') sprCore(n); } catch (e) { } try { bloodMaskFor(n); } catch (e) { } cnt('warmTex');
          }
        } catch (e) { fail('warm', e); i = names.length; }
        const d = performance.now() - t0; ms += d; if (d > worst) worst = d;
        if (i < names.length) setTimeout(step, 0); else { M.warmMs = +ms.toFixed(1); M.warmWorst = +worst.toFixed(1); }
      };
      step();
    };
    M.warm = warm;
    poll(() => {
      if (typeof nextStage !== 'function') return false;
      if (nextStage._fndN) return true;
      const _ns = nextStage;
      nextStage = function () { const r = _ns.apply(this, arguments); setTimeout(warm, 60); return r; };
      try { Object.assign(nextStage, _ns); } catch (e) { }
      nextStage._fndN = 1; return true;
    }, 5600);
  }
})();
