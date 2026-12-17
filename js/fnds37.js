// fndS37a: HALBERD pass (owner pt797u).
//  ?fndS37=0       everything off (= fndS36a)
//  ?fndS37swing=0  keep the old halberd swings
//  ?fndS37shock=0  keep the old triple-thrust charge
// SWING: the Stormspire / Void halberd poses (fnds32b HALP) made the 3rd blow a full spin into an overhead chop: the head came in
//   from the top edge pointing down. New poses wrap samplePose after fnds32b: swings 1 and 2 are side sweeps that stay on screen,
//   swing 3 is a forward polearm thrust. Visual only (timing / hitboxes unchanged).
// SHOCK: the 0.5 s charged heavy of the STORMSPIRE HALBERD becomes a SHOCK BLAST (forward cone + arcs chaining to nearby foes,
//   brief flinch on trash). The 3 triple-thrust stabs are suppressed. On a 1.0 s hold a bigger, longer shock blast with more chains.
//   The STORMSPIRE spear throw (and the Void Halberd's REAPING MOON throw) is removed (owner t798u): no throw, no stuck spear, no empty hand. Bosses take reduced arc damage and are never stunned; the stage 1 boss
//   takes no arc damage.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search), z = k => Q.get(k) === '0';
  const OFF = z('fndS37');
  const M = window.FNDS37 = { v: 'fndS37a', on: !OFF, swing: !OFF && !z('fndS37swing'), shock: !OFF && !z('fndS37shock'), n: {}, err: [] };
  M.st = () => ({ grip: M.grip, gripHooked: !!M.gripHooked, glow: M.glow, glowHooked: !!M.glowHooked, on: M.on, swing: M.swing, shock: M.shock, n: Object.assign({}, M.n), err: M.err.slice(), arcs: ARCS.length, poseHooked: !!M.poseHooked, shockHooked: !!M.shockHooked });
  if (OFF || (!M.swing && !M.shock)) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const isHal = () => !!(typeof P !== 'undefined' && P.wpn && P.wpn.sword === 'storm' && P.mods && (P.mods.m20halberd || P.mods.voidhal));
  const isStorm = () => !!(typeof P !== 'undefined' && P.wpn && P.wpn.sword === 'storm' && P.mods && P.mods.m20halberd);
  M.isHal = isHal; M.isStorm = isStorm;

  // ------------------------------------------------------------ swing poses
  const R0 = [0, 408, 216, -0.72, 1];
  const POSES = [
    // 1st: small lean back to the right, sweep across toward the left by moving the grip; rotation within +-0.4 rad of rest (-0.72)
    [R0, [0.18, 432, 222, -0.40, 0.84], [0.32, 440, 224, -0.34, 0.84], [0.42, 392, 212, -0.72, 0.86], [0.54, 336, 214, -1.06, 0.86], [0.68, 318, 220, -1.12, 0.84], [0.84, 372, 218, -0.86, 0.84], [1, 408, 216, -0.72, 1]],
    // 2nd: small lean to the left, sweep back toward the right
    [R0, [0.18, 372, 222, -1.04, 0.84], [0.32, 362, 224, -1.10, 0.84], [0.42, 404, 212, -0.72, 0.86], [0.54, 452, 214, -0.38, 0.86], [0.68, 462, 220, -0.32, 0.84], [0.84, 430, 218, -0.58, 0.84], [1, 408, 216, -0.72, 1]],
    // 3rd: pull back low, then straight forward push (translate + scale, almost no rotation)
    [R0, [0.20, 430, 236, -0.66, 0.80], [0.36, 384, 200, -0.70, 0.92], [0.48, 376, 196, -0.70, 0.94], [0.64, 384, 204, -0.70, 0.90], [0.80, 400, 212, -0.72, 0.86], [1, 408, 216, -0.72, 1]],
  ];
  M.POSES = POSES;
  if (M.swing) poll(() => {
    if (typeof samplePose !== 'function' || typeof SWK === 'undefined' || !window.FNDS32B || (FNDS32B.on !== false && !FNDS32B.poseHooked)) return false;
    const _sp = samplePose;
    samplePose = function (keys, t) {
      try { if (P.sw && !G.finisher && isHal() && P.sw.step >= 0 && P.sw.step < 3 && (keys === SWK[P.sw.step] || (FNDS32B.HALP && keys === FNDS32B.HALP[P.sw.step]))) { keys = POSES[P.sw.step]; cnt('pose'); } } catch (e) { fail('pose', e); }
      let r = _sp.call(this, keys, t);
      try { if (keys === POSES[0] || keys === POSES[1] || keys === POSES[2]) { r = r.slice(); r[2] = Math.max(-0.72 - 0.61, Math.min(-0.72 + 0.61, r[2])); r[3] = Math.min(r[3], 0.95); cnt('clamp'); } } catch (e) { fail('clamp', e); }
      return r;
    };
    M.poseHooked = 1; return true;
  }, 9600);

  // ------------------------------------------------------------ grip: closed fist + fingers over the shaft (Daniel t804u/t805u)
  // The baked gauntlet frames 2 and 4 are open rings: at swing angles near -1.1 / 0 the hand showed the shaft through the hole.
  // For the halberd, always use the closed rest grip (frame 3), rotated rigidly with the shaft (R - ang3).
  M.grip = M.swing && Q.get('fndS37grip') !== '0';
  if (M.grip) poll(() => {
    if (typeof h3dFrame !== 'function' || typeof H3D === 'undefined' || !H3D.vm_rh3d) return false;
    const _hf = h3dFrame;
    h3dFrame = function (name, R) {
      const r = _hf.apply(this, arguments);
      try { if (name === 'vm_rh3d' && (r[2] === 2 || r[2] === 4) && isHal()) { cnt('closedFist'); return [r[0], r[0].frames[3], 3]; } } catch (e) { fail('grip', e); }
      return r;
    };
    M.gripHooked = 1; return true;
  }, 9900);
  // blade glow: the additive copies (108x264 halo up to alpha 1.0, 88x244 glow copies 0.63) wash the blade out. Cut to a subtle edge.
  M.glow = Q.get('fndS37glow') !== '0';
  if (M.glow) poll(() => {
    if (typeof drawRot !== 'function') return false;
    const _dr = drawRot;
    drawRot = function (ctx, img) {
      let a = arguments;
      try {
        if (img && arguments[9] === 'lighter' && isHal() && (img.width === 108 && img.height === 264 || img.width === 88 && img.height === 244)) {
          const al = arguments[8] == null ? 1 : arguments[8];
          const cap = img.width === 108 ? 0.07 : 0.10;
          if (al > cap) { a = Array.prototype.slice.call(arguments); a[8] = cap + (al - cap) * 0.05; cnt('glowCut'); }
        }
      } catch (e) { fail('glow', e); }
      return _dr.apply(this, a);
    };
    M.glowHooked = 1; return true;
  }, 9950);

  // ------------------------------------------------------------ HUD label: the halberd no longer throws, its full charge is the shock blast
  poll(() => {
    if (typeof text !== 'function') return false;
    const _tx = text;
    text = function (ctx, str) {
      try { if (typeof str === 'string' && isHal() && str.indexOf('FULL: THROW') >= 0) { const a = Array.prototype.slice.call(arguments); a[1] = str.replace('FULL: THROW', 'FULL: SHOCK BLAST'); cnt('label'); return _tx.apply(this, a); } } catch (e) { fail('label', e); }
      return _tx.apply(this, arguments);
    };
    M.labelHooked = 1; return true;
  }, 9000);

  // ------------------------------------------------------------ shock blast
  const ARCS = []; M.ARCS = ARCS;
  const swMul = () => ((P.mods && P.mods.sword) || 1) * (P.hasEdge ? 1.4 : 1);
  const isBoss = e => !!(e.d && e.d.boss);
  const alive = e => e && e.alive && !e.hidden;
  const low = () => typeof GFX !== 'undefined' && GFX.q < 2;
  const s1boss = e => isBoss(e) && typeof RUN !== 'undefined' && RUN.stage === 1;
  function snd(n, v, rate, delay) {
    try { if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.buf || !SFX.buf[n]) { if (n === 'c2_thunder_crack') SFX.play('heavy', 0.5); return; }
      const c = SFX.ctx, s = c.createBufferSource(); s.buffer = SFX.buf[n]; s.playbackRate.value = rate || 1; const g = c.createGain(); g.gain.value = v; s.connect(g); g.connect(SFX.sfxBus || SFX.master); s.start(c.currentTime + (delay || 0));
    } catch (e) { fail('snd', e); }
  }
  function zap(e, dmg, kb, col) {
    if (s1boss(e)) { cnt('s1boss_immune'); return 0; }
    const boss = isBoss(e), BF = 0.35, d = Math.hypot(e.x - P.x, e.y - P.y) || 1;
    const hp0 = e.hp;
    damageEnemy(e, dmg * (boss ? BF : 1), { dx: (e.x - P.x) / d, dy: (e.y - P.y) / d, dz: 0.15, kb: boss ? 0 : kb, heavy: false, src: 'magic', col });
    if (!boss && e.alive) {
      const now = G.time;
      if (!(e.s37imm > now)) { e.stagger = Math.max(e.stagger || 0, 0.5); e.state = 'stagger'; e.st = 0; e.atk = null; e.s37imm = now + 2.2; cnt('stun'); }
      else cnt('stun_resist');
    }
    e.s37lit = G.time + 0.35;
    return Math.max(0, hp0 - Math.max(0, e.hp));
  }
  function arc(ax, ay, az, bx, by, bz, delay) { ARCS.push({ a: [ax, ay, az], b: [bx, by, bz], t: -(delay || 0), life: 0.32, seed: Math.random() * 1000 }); }
  function shock(big) {
    const f = { x: Math.cos(P.ang), y: Math.sin(P.ang) };
    const R = big ? 7.2 : 5.0, HALF = big ? 0.78 : 0.58, D1 = (big ? 36 : 26) * swMul(), D2 = (big ? 20 : 13) * swMul(), CH = big ? 3.8 : 2.8, MAXC = big ? 6 : 3;
    const hit = [], prim = [];
    for (const e of G.enemies) {
      if (!alive(e)) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d - (e.r || 0.4) > R) continue;
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - P.ang), Math.cos(Math.atan2(dy, dx) - P.ang))); if (d > 1.0 && da > HALF + Math.atan2(e.r || 0.4, Math.max(0.5, d))) continue;
      if (!losTo(P.x, P.y, e.x, e.y)) continue; prim.push(e);
    }
    const ox = P.x + f.x * 0.8, oy = P.y + f.y * 0.8, oz = P.z + 1.0;
    let dmgTot = 0;
    for (const e of prim) { dmgTot += zap(e, D1, 1.2, '#d8ecff'); hit.push(e); arc(ox, oy, oz, e.x, e.y, e.z + e.h * 0.55, 0); }
    // chains: from struck foes to the nearest unstruck foe
    let frontier = prim.slice(), nc = 0;
    for (let hop = 0; hop < (big ? 3 : 2) && frontier.length && nc < MAXC; hop++) {
      const next = [];
      for (const a of frontier) {
        let b = null, bd = CH;
        for (const e of G.enemies) { if (!alive(e) || hit.includes(e)) continue; const d = Math.hypot(e.x - a.x, e.y - a.y); if (d < bd && losTo(a.x, a.y, e.x, e.y)) { bd = d; b = e; } }
        if (!b) continue; hit.push(b); next.push(b); nc++;
        dmgTot += zap(b, D2 * (hop ? 0.7 : 1), 0.8, '#d8ecff'); arc(a.x, a.y, a.z + a.h * 0.55, b.x, b.y, b.z + b.h * 0.55, 0.06 * (hop + 1));
        if (nc >= MAXC) break;
      }
      frontier = next;
    }
    // forward crackle arcs into empty space when nothing is hit
    if (!prim.length) for (let i = -1; i <= 1; i++) { const a = P.ang + i * HALF * 0.7, L = R * 0.8; arc(ox, oy, oz, P.x + Math.cos(a) * L, P.y + Math.sin(a) * L, P.z + 0.8, 0); }
    // flash + subtle glow
    try {
      if (window.M11 && M11.light) M11.light(ox + f.x * 1.5, oy + f.y * 1.5, big ? 5 : 4, [0.7, 0.82, 1], big ? 1.4 : 1.0, 0.22);
      const k = low() ? 6 : 12; for (let i = 0; i < k; i++) { const a = P.ang + (Math.random() - 0.5) * HALF * 2, s = 3 + Math.random() * 6; addP({ k: 'spark', x: ox, y: oy, z: oz, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: (Math.random() - 0.3) * 2, size: 0.04, col: RGB(200, 225, 255), life: 0.2 + Math.random() * 0.15 }); }
      M.flash = big ? 0.09 : 0.06;
    } catch (e) { fail('fx', e); }
    G.shake = Math.min((G.shake || 0) + (big ? 5 : 3.5), 8);
    snd('c2_thunder_crack', big ? 0.85 : 0.7, big ? 1.25 : 1.4, 0);
    snd('c2_lightning_strike', big ? 0.8 : 0.65, big ? 1.1 : 1.25, 0.02);
    if (nc) snd('c2_thunder_crack', 0.35, 1.8, 0.08);
    cnt(big ? 'shock_big' : 'shock'); M.last = { big, prim: prim.length, chains: nc, dmg: Math.round(dmgTot) };
  }
  M.shock = shock;

  if (M.shock) {
    // suppress the triple-thrust stabs of a charged Stormspire halberd
    let supT = -9;
    poll(() => {
      if (typeof swordHit !== 'function' || typeof damageEnemy !== 'function' || typeof updatePlayer !== 'function') return false;
      const _sh = swordHit;
      swordHit = function () {
        let fire = false, big = false;
        try { const sw = P.sw; if (sw && sw.m20c === 'thrust' && isHal() && !sw.s37) { sw.s37 = 1; fire = true; big = !!sw.s37big || !!sw.c2; } } catch (e) { fail('sh', e); }
        const r = _sh.apply(this, arguments);
        if (fire) { try { supT = G.time; shock(big); } catch (e) { fail('shock', e); } }
        return r;
      };
      const _de = damageEnemy;
      damageEnemy = function (e, dmg, o) {
        try { if (o && o.src === 'sword' && P.sw && P.sw.m20c && isHal() && isBoss(e) && !s1boss(e)) { dmg *= 0.5; cnt('bossSwingCut'); } } catch (x) { }
        try { if (o && G.time - supT < 0.32 && o.src === 'sword' && o.kb === 0.9 && o.dz === 0.1 && o.heavy === false && isHal()) { cnt('thrust_suppressed'); return; } } catch (x) { }
        if (arguments.length > 1 && arguments[1] !== dmg) { const a2 = Array.prototype.slice.call(arguments); a2[1] = dmg; return _de.apply(this, a2); }
        return _de.apply(this, arguments);
      };
      M.shockHooked = 1; return true;
    }, 9700);


    // hold length at release (CH.t is reset inside m20f) + remove halberd throws
    let holdMax = 0, keep = null;
    poll(() => {
      if (typeof updatePlayer !== 'function' || !window.M22C || !M22C.POOL || !window.M20F_MOVES || !M20F_MOVES.ch) return false;
      const CH = M20F_MOVES.ch, _up = updatePlayer;
      updatePlayer = function () {
        if (CH.t > holdMax) holdMax = CH.t;
        // the spear launch used to cancel the fresh charged swing while the hand was empty; keep that swing alive
        try { if (keep && !P.sw && isHal() && keep.t < SWING[keep.step].dur * SWING[keep.step].hitAt) { P.sw = keep; cnt('swing_restored'); } } catch (e) { fail('keep', e); }
        const keep0 = keep; keep = null;
        const r = _up.apply(this, arguments);
        try {
          if (P.sw && P.sw.m20c && P.sw.s37big === undefined) { P.sw.s37big = holdMax >= 0.95 ? 1 : 0; }
          if (!CH.t && !(P.sw && P.sw.m20c)) holdMax = 0; else if (!CH.t && P.sw && P.sw.t > 0.1) holdMax = 0;
          if (isHal()) {
            for (const p of M22C.POOL) if (p.on && p.kind === 'throw' && (p.key === 'halberd' || p.key === 'voidhal')) { p.on = false; P.c2empty = 0; M22C.cd = 0; cnt('throw_removed'); }
            if (keep0 && !P.sw && isHal() && keep0.t < SWING[keep0.step].dur * SWING[keep0.step].hitAt) { P.sw = keep0; cnt('swing_restored'); }
            if (P.sw && P.sw.m20c) keep = P.sw;
            if (P.c2empty && !M22C.POOL.some(p => p.on && p.kind === 'throw')) { P.c2empty = 0; cnt('empty_cleared'); }
          }
        } catch (e) { fail('up', e); }
        return r;
      };
      M.throwHooked = 1; return true;
    }, 9800);

    // draw arcs (world overlay after the frame)
    poll(() => {
      if (!window.M8DRAW || typeof project !== 'function' || typeof cam === 'undefined') return false;
      let last = performance.now();
      M8DRAW.push(function (ctx) {
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
        if (M.flash > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(190,215,255," + (M.flash * 0.9).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); ctx.restore(); M.flash = Math.max(0, M.flash - dt * 0.9); } if (!ARCS.length || G.state !== "play") { if (G.state !== 'play' && G.state !== 'pause') ARCS.length = 0; return false; }
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
        for (let i = ARCS.length - 1; i >= 0; i--) {
          const A = ARCS[i]; A.t += dt; if (A.t >= A.life) { ARCS.splice(i, 1); continue; } if (A.t < 0) continue;
          const al = 1 - A.t / A.life; let sd = A.seed + Math.floor(A.t * 30) * 17; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280 - 0.5; };
          const N = 9, pts = [];
          for (let j = 0; j <= N; j++) { const u = j / N, w = (j === 0 || j === N) ? 0 : 1; const x = A.a[0] + (A.b[0] - A.a[0]) * u, y = A.a[1] + (A.b[1] - A.a[1]) * u, zz = A.a[2] + (A.b[2] - A.a[2]) * u;
            const px = -(A.b[1] - A.a[1]), py = (A.b[0] - A.a[0]), pl = Math.hypot(px, py) || 1;
            const pr = project(cam, x + px / pl * R() * 0.22 * w, y + py / pl * R() * 0.22 * w, zz + R() * 0.18 * w); if (pr && pr.d > 0.12) pts.push(pr); }
          if (pts.length < 2) continue;
          for (const [lw, col, a] of [[5, 'rgba(120,160,255,1)', 0.22], [2.2, '#cfe4ff', 0.75], [1, '#ffffff', 0.95]]) { ctx.globalAlpha = al * a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((q, j) => j ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
          ctx.globalAlpha = al * 0.8; ctx.lineWidth = 1; ctx.strokeStyle = '#d8e8ff';
          for (let j = 2; j < pts.length - 1; j += 3) { ctx.beginPath(); ctx.moveTo(pts[j].x, pts[j].y); ctx.lineTo(pts[j].x + R() * 16, pts[j].y + R() * 14); ctx.stroke(); }
        }
        ctx.restore(); return false;
      });
      return true;
    }, 3000);
  }
})();
