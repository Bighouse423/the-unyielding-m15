'use strict';
// ===== fndS63a: Brutal Combat Visual Feel + Tasteful Graphics Polish Pass =====
// Switches:
//   ?fndS63=0        master kill (= fndS62a exactly; installs zero hooks)
//   ?fndS63combat=0  brutal combat visual feel pass off
//   ?fndS63gfx=0     tasteful graphics & lighting cohesion polish pass off
// Standing rules:
//   - Strict zero FPS loss: NEVER wraps collectSprites, ZERO per-frame allocations,
//     ZERO per-frame gradients/shadowBlur, LUT & vignette baked once per stage/biome.
//   - Zero gameplay/difficulty/boss/RNG/map changes (ZERO Math.random() calls).
//   - Respects fndS45a (no cartoon 8-point starbursts or wide anime swing ribbons).
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS63');
  const K = {
    combat: ALL && !off('fndS63combat'),
    gfx: ALL && !off('fndS63gfx'),
  };
  const M = window.FNDS63 = {
    v: 'fndS63a',
    on: ALL,
    k: K,
    n: {
      hits: 0,
      kills: 0,
      parries: 0,
      gashes: 0,
      drops: 0,
      sparks: 0,
      bursts: 0,
      beads: 0,
      lut: 0,
      vig: 0,
      frames: 0,
      err: 0,
    },
    err: [],
  };
  if (!ALL) return;

  const fail = (w, e) => {
    M.n.err++;
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };
  const cl255 = v => (v < 0 ? 0 : v > 255 ? 255 : v) | 0;

  // Deterministic LCG PRNG (ZERO Math.random() anywhere in fnds63.js)
  let _rng = 0x5f3759df;
  function R01() {
    _rng = (Math.imul(_rng, 1664525) + 1013904223) >>> 0;
    return _rng / 4294967296;
  }
  function R(a, b) { return a + (b - a) * R01(); }

  // =========================================================================
  // BIOME DETECTION (read-only, zero allocations)
  // =========================================================================
  function getBiome() {
    let th = '';
    try {
      th = String(
        (window.ART && ART.theme) ||
        (typeof LEVEL !== 'undefined' && LEVEL && (LEVEL.theme || LEVEL.kind)) ||
        ''
      );
    } catch (e) { }
    const st = (typeof RUN !== 'undefined' && RUN) ? (RUN.stage | 0) : 1;
    if (/hell|lava|infer|fire|forge/i.test(th) || st === 8) return 'hell';
    if (/frost|ice|snow|cold|glac/i.test(th)) return 'cold';
    if (/crypt|tomb|ossu|catac|belfry|gothic|cave/i.test(th) || (st >= 2 && st <= 7)) return 'crypt';
    return 'castle';
  }
  M.biome = getBiome;

  // =========================================================================
  // PART 1: BRUTAL COMBAT VISUAL FEEL (?fndS63combat=0)
  // All pools pre-allocated once at load time -> ZERO per-frame GC / alloc.
  // =========================================================================
  const MAX_GASH = 12;
  const MAX_DROP = 80;
  const MAX_SPARK = 48;
  const MAX_BURST = 10;
  const MAX_BEAD = 14;

  // Directional wound-gash incisions at 3D impact point
  const GASH = new Array(MAX_GASH);
  for (let i = 0; i < MAX_GASH; i++) {
    GASH[i] = { on: 0, x: 0, y: 0, z: 0, ang: 0, t: 0, dur: 0.14, len: 0.9, heavy: 0, mat: 0 };
  }
  let gashIdx = 0;

  // Velocity-stretched arterial blood droplets & bone/stone/ecto spray
  const DROPS = new Array(MAX_DROP);
  for (let i = 0; i < MAX_DROP; i++) {
    DROPS[i] = { on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, dur: 0.45, sz: 2, mat: 0, dark: 0 };
  }
  let dropIdx = 0;

  // Steel-on-bone / heavy clash sparks
  const SPARKS = new Array(MAX_SPARK);
  for (let i = 0; i < MAX_SPARK; i++) {
    SPARKS[i] = { on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, dur: 0.22, hot: 1 };
  }
  let sparkIdx = 0;

  // Tight impact shock-burst / arterial mist pop at 3D hit point
  const BURSTS = new Array(MAX_BURST);
  for (let i = 0; i < MAX_BURST; i++) {
    BURSTS[i] = { on: 0, x: 0, y: 0, z: 0, t: 0, dur: 0.16, rad: 0.65, kill: 0, mat: 0 };
  }
  let burstIdx = 0;

  // Subtle edge-only wet crimson micro-beads on close-range heavy/kill blows
  const BEADS = new Array(MAX_BEAD);
  for (let i = 0; i < MAX_BEAD; i++) {
    BEADS[i] = { on: 0, x: 0, y: 0, vy: 0, r: 2, t: 0, dur: 1.2 };
  }
  let beadIdx = 0;

  // Peripheral impact pulse state (zero alloc, drawn only when > 0.004)
  let hitPulse = 0;      // 0..1 crimson peripheral impact pulse
  let killFlash = 0;     // 0..1 sharp contrast pop on kill/heavy
  let parryPulse = 0;    // 0..1 warm steel-gold clash pulse on parry
  let lastParry = -10;
  let lastHurt = -10;

  // Pre-baked 160x90 peripheral crimson impact ring (center completely clear!)
  let PULSE_CV = null;
  let PARRY_CV = null;
  function getPulseCv() {
    if (PULSE_CV) return PULSE_CV;
    const c = document.createElement('canvas');
    c.width = 160; c.height = 90;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(80, 45, 36, 80, 45, 92);
    g.addColorStop(0, 'rgba(90,0,16,0)');
    g.addColorStop(0.62, 'rgba(110,4,20,0)');
    g.addColorStop(0.86, 'rgba(140,6,24,0.34)');
    g.addColorStop(1, 'rgba(72,2,12,0.68)');
    x.fillStyle = g;
    x.fillRect(0, 0, 160, 90);
    PULSE_CV = c;
    return c;
  }
  function getParryCv() {
    if (PARRY_CV) return PARRY_CV;
    const c = document.createElement('canvas');
    c.width = 160; c.height = 90;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(80, 45, 38, 80, 45, 92);
    g.addColorStop(0, 'rgba(255,230,150,0)');
    g.addColorStop(0.7, 'rgba(255,210,110,0)');
    g.addColorStop(1, 'rgba(255,225,130,0.42)');
    x.fillStyle = g;
    x.fillRect(0, 0, 160, 90);
    PARRY_CV = c;
    return c;
  }

  function matCode(m) {
    if (m === 'bone') return 1;
    if (m === 'ecto') return 2;
    if (m === 'stone') return 3;
    return 0; // flesh
  }

  function spawnGash(x, y, z, ang, heavy, mat) {
    const g = GASH[gashIdx];
    gashIdx = (gashIdx + 1) % MAX_GASH;
    g.on = 1; g.x = x; g.y = y; g.z = z;
    g.ang = ang; g.t = 0;
    g.dur = heavy ? 0.165 : 0.115;
    g.len = heavy ? 0.88 : 0.62;
    g.heavy = heavy ? 1 : 0;
    g.mat = mat;
    M.n.gashes++;
  }

  function spawnDropBurst(x, y, z, dx, dy, count, spd, spread, mat, big) {
    const baseAng = (dx * dx + dy * dy > 0.001) ? Math.atan2(dy, dx) : R(0, 6.283);
    for (let i = 0; i < count; i++) {
      const p = DROPS[dropIdx];
      dropIdx = (dropIdx + 1) % MAX_DROP;
      const a = baseAng + R(-spread, spread);
      const s = spd * R(0.45, 1.35);
      p.on = 1;
      p.x = x + R(-0.08, 0.08);
      p.y = y + R(-0.08, 0.08);
      p.z = z + R(-0.10, 0.10);
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s;
      p.vz = R(0.6, 3.2) * (big ? 1.25 : 1.0);
      p.t = 0;
      p.dur = R(0.24, 0.48) * (big ? 1.15 : 1.0);
      p.sz = big ? (R01() < 0.45 ? 3 : 2) : (R01() < 0.35 ? 2 : 1);
      p.mat = mat;
      p.dark = R01() < 0.45 ? 1 : 0;
      M.n.drops++;
    }
  }

  function spawnSparks(x, y, z, dx, dy, count, spd, hot) {
    const baseAng = (dx * dx + dy * dy > 0.001) ? Math.atan2(dy, dx) : R(0, 6.283);
    for (let i = 0; i < count; i++) {
      const p = SPARKS[sparkIdx];
      sparkIdx = (sparkIdx + 1) % MAX_SPARK;
      const a = baseAng + R(-1.35, 1.35);
      const s = spd * R(0.55, 1.45);
      p.on = 1;
      p.x = x + R(-0.04, 0.04);
      p.y = y + R(-0.04, 0.04);
      p.z = z + R(-0.06, 0.06);
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s;
      p.vz = R(0.4, 3.6);
      p.t = 0;
      p.dur = R(0.11, 0.24);
      p.hot = hot ? 1 : 0;
      M.n.sparks++;
    }
  }

  function spawnBurst(x, y, z, rad, kill, mat) {
    const b = BURSTS[burstIdx];
    burstIdx = (burstIdx + 1) % MAX_BURST;
    b.on = 1; b.x = x; b.y = y; b.z = z;
    b.t = 0; b.dur = kill ? 0.19 : 0.12;
    b.rad = rad; b.kill = kill ? 1 : 0; b.mat = mat;
    M.n.bursts++;
  }

  function spawnEdgeBeads(count) {
    const W0 = (typeof W !== 'undefined') ? W : 480;
    const H0 = (typeof H !== 'undefined') ? H : 270;
    for (let i = 0; i < count; i++) {
      const b = BEADS[beadIdx];
      beadIdx = (beadIdx + 1) % MAX_BEAD;
      const left = R01() < 0.5;
      b.on = 1;
      b.x = left ? R(4, W0 * 0.11) : R(W0 * 0.89, W0 - 4);
      b.y = R(14, H0 - 54);
      b.vy = R(6, 16);
      b.r = R01() < 0.4 ? 3 : 2;
      b.t = 0;
      b.dur = R(0.95, 1.55);
      M.n.beads++;
    }
  }

  function onEnemyHit(e, dmg, o) {
    if (!e || !o || o.dot) return;
    M.n.hits++;
    const mat = matCode(e.d && e.d.mat);
    const heavy = !!(o.heavy || o.finisher || o.punish || dmg >= 32);
    const src = o.src || '';
    const isMelee = (src === 'sword' || src === 'finisher' || src === 'whip' || src === 'bash');
    const px = e.x - Math.cos(P.ang) * (e.r || 0.35) * 0.55;
    const py = e.y - Math.sin(P.ang) * (e.r || 0.35) * 0.55;
    const pz = (e.z || 0) + (e.h || 1.4) * (o.hz || 0.62);
    const dx = (o.dx != null && (o.dx !== 0 || o.dy !== 0)) ? o.dx : Math.cos(P.ang);
    const dy = (o.dy != null && (o.dx !== 0 || o.dy !== 0)) ? o.dy : Math.sin(P.ang);

    // 1. Crisp directional wound-gash incision on melee/whip/finisher hits
    if (isMelee) {
      const step = (typeof P !== 'undefined' && P.sw) ? (P.sw.step | 0) : 0;
      const baseAng = src === 'whip' ? R(-0.22, 0.22)
        : step === 0 ? -0.58
        : step === 1 ? 0.58
        : 1.28;
      spawnGash(px, py, pz, baseAng + R(-0.14, 0.14), heavy, mat);
    }

    // 2. Meaty directional blood/crimson spray droplets
    const dropN = heavy ? 13 : 7;
    spawnDropBurst(px, py, pz, dx, dy, dropN, heavy ? 4.4 : 3.2, heavy ? 0.72 : 0.52, mat, heavy);

    // 3. Steel-on-bone / heavy impact sparks
    if (isMelee || mat === 1 || mat === 3 || heavy) {
      const sparkN = (mat === 1 || mat === 3) ? (heavy ? 10 : 6) : (heavy ? 7 : 4);
      spawnSparks(px, py, pz, -dx * 0.4 + dy * 0.6, -dy * 0.4 - dx * 0.6, sparkN, heavy ? 5.2 : 3.8, mat === 1 || heavy);
    }

    // 4. Tight impact burst & peripheral contrast pulse
    if (heavy) {
      spawnBurst(px, py, pz, 0.58, 0, mat);
      hitPulse = Math.max(hitPulse, 0.48);
      killFlash = Math.max(killFlash, 0.35);
      // Close-range heavy flesh hit: 2 subtle edge-only micro-beads
      if (mat === 0 && typeof P !== 'undefined') {
        const distSq = (e.x - P.x) * (e.x - P.x) + (e.y - P.y) * (e.y - P.y);
        if (distSq < 5.5) spawnEdgeBeads(2);
      }
    } else {
      hitPulse = Math.max(hitPulse, 0.22);
    }
  }

  function onEnemyKill(e, o) {
    if (!e) return;
    M.n.kills++;
    const mat = matCode(e.d && e.d.mat);
    const cx = e.x, cy = e.y, cz = (e.z || 0) + (e.h || 1.4) * 0.56;
    const dx = Math.cos(P.ang), dy = Math.sin(P.ang);

    // Richer kill-blow arterial spray & burst
    spawnDropBurst(cx, cy, cz, dx, dy, 20, 5.4, 1.35, mat, true);
    spawnSparks(cx, cy, cz, dx, dy, mat === 1 || mat === 3 ? 12 : 8, 5.6, true);
    spawnBurst(cx, cy, cz, e.d && e.d.boss ? 1.25 : 0.85, 1, mat);
    spawnGash(cx, cy, cz, R(-0.9, 0.9), true, mat);

    hitPulse = Math.max(hitPulse, e.d && e.d.boss ? 0.92 : 0.72);
    killFlash = Math.max(killFlash, e.d && e.d.boss ? 0.75 : 0.52);

    if (mat === 0 && typeof P !== 'undefined') {
      const distSq = (e.x - P.x) * (e.x - P.x) + (e.y - P.y) * (e.y - P.y);
      if (distSq < 7.5) spawnEdgeBeads(e.d && e.d.boss ? 5 : 3);
    }
  }

  function copyProps(src, dst) {
    for (const k of Object.getOwnPropertyNames(src)) {
      if (k === 'length' || k === 'name' || k === 'prototype' || k === 'arguments' || k === 'caller') continue;
      try { Object.defineProperty(dst, k, Object.getOwnPropertyDescriptor(src, k)); } catch (e) { }
    }
  }

  function hookCombat() {
    if (!K.combat) return;
    if (typeof damageEnemy === 'function' && !damageEnemy._fndS63) {
      const _de = damageEnemy;
      const w = function (e, dmg, o) {
        const wasAlive = !!(e && e.alive);
        const r = _de.apply(this, arguments);
        try {
          if (wasAlive && e) onEnemyHit(e, dmg, o);
        } catch (er) { fail('de', er); }
        return r;
      };
      copyProps(_de, w);
      w._fndS63 = 1;
      damageEnemy = w;
    }
    if (typeof killEnemy === 'function' && !killEnemy._fndS63) {
      const _ke = killEnemy;
      const w = function (e, o) {
        const r = _ke.apply(this, arguments);
        try {
          if (e) onEnemyKill(e, o);
        } catch (er) { fail('ke', er); }
        return r;
      };
      copyProps(_ke, w);
      w._fndS63 = 1;
      killEnemy = w;
    }
  }

  // Render all pooled brutal combat VFX onto world screen canvas (sctx, 480x270 units, before HUD)
  function drawCombatVfx(ctx, cam, rdt) {
    if (!K.combat || !cam) return;
    const W0 = (typeof W !== 'undefined') ? W : 480;
    const H0 = (typeof H !== 'undefined') ? H : 270;
    const prj = (typeof PROJ !== 'undefined') ? PROJ : 240;
    const cAng = Math.cos(cam.ang), sAng = Math.sin(cam.ang);
    const halfW = W0 * 0.5, halfH = H0 * 0.5 + cam.pitch;

    // Detect parry / player hurt for subtle crisp feedback without wrapping hurtPlayer
    if (typeof P !== 'undefined' && typeof G !== 'undefined') {
      if (P.parryFlash > 0.88 && G.t - lastParry > 0.25) {
        lastParry = G.t;
        parryPulse = 0.72;
        M.n.parries++;
        spawnSparks(P.x + cAng * 0.75, P.y + sAng * 0.75, (P.z || 0) + 1.05, cAng, sAng, 10, 4.6, true);
      }
      if (P.hurtT > 0.34 && G.t - lastHurt > 0.25) {
        lastHurt = G.t;
        hitPulse = Math.max(hitPulse, 0.55);
      }
    }

    const pOp = ctx.globalCompositeOperation;
    const pAl = ctx.globalAlpha;

    // 1. Tight impact shock-bursts (arterial mist pop)
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < MAX_BURST; i++) {
      const b = BURSTS[i];
      if (!b.on) continue;
      b.t += rdt;
      if (b.t >= b.dur) { b.on = 0; continue; }
      const rx = b.x - cam.x, ry = b.y - cam.y;
      const depth = rx * cAng + ry * sAng;
      if (depth < 0.18 || depth > 22) continue;
      const lat = -rx * sAng + ry * cAng;
      const sc = prj / depth;
      const sx = (halfW + lat * sc) | 0;
      const sy = (halfH - (b.z - cam.eye) * sc) | 0;
      const k = b.t / b.dur;
      const inv = 1 - k;
      const rad = Math.min(54, b.rad * sc * (0.28 + 0.85 * Math.sqrt(k)));
      if (rad < 2) continue;

      // Crisp pixel-stepped dark crimson arterial burst ring
      ctx.globalAlpha = inv * (b.kill ? 0.58 : 0.40);
      ctx.strokeStyle = b.mat === 2 ? '#30ffaa' : b.mat === 1 ? '#e8d8b0' : '#9a081e';
      ctx.lineWidth = b.kill ? 2 : 1;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, 6.2832);
      ctx.stroke();

      if (b.kill && k < 0.45) {
        ctx.globalAlpha = (1 - k / 0.45) * 0.45;
        ctx.fillStyle = b.mat === 2 ? '#70ffd0' : b.mat === 1 ? '#fff0d0' : '#c80c24';
        const cr = Math.max(2, (rad * 0.34) | 0);
        ctx.fillRect(sx - cr, sy - cr, cr * 2, cr * 2);
      }
    }

    // 2. Velocity-stretched directional arterial blood droplets & bone/ecto spray
    for (let i = 0; i < MAX_DROP; i++) {
      const p = DROPS[i];
      if (!p.on) continue;
      p.t += rdt;
      if (p.t >= p.dur) { p.on = 0; continue; }
      p.x += p.vx * rdt;
      p.y += p.vy * rdt;
      p.z += p.vz * rdt;
      p.vz -= 12.5 * rdt;
      const rx = p.x - cam.x, ry = p.y - cam.y;
      const depth = rx * cAng + ry * sAng;
      if (depth < 0.16 || depth > 20) continue;
      const lat = -rx * sAng + ry * cAng;
      const sc = prj / depth;
      const sx = halfW + lat * sc;
      const sy = halfH - (p.z - cam.eye) * sc;
      if (sx < -8 || sx > W0 + 8 || sy < -8 || sy > H0 + 8) continue;

      // Tail position 18ms back for crisp directional streak
      const tx = p.x - p.vx * 0.018, ty = p.y - p.vy * 0.018, tz = p.z - p.vz * 0.018;
      const rtx = tx - cam.x, rty = ty - cam.y;
      const d2 = rtx * cAng + rty * sAng;
      const alpha = Math.min(1, (1 - p.t / p.dur) * 1.45);
      const sz = Math.max(1, Math.min(4, Math.round(p.sz * (sc / 140))));

      ctx.globalAlpha = alpha;
      if (d2 > 0.16) {
        const sc2 = prj / d2;
        const sx2 = halfW + (-rtx * sAng + rty * cAng) * sc2;
        const sy2 = halfH - (tz - cam.eye) * sc2;
        // Dark clotted outer streak
        ctx.strokeStyle = p.mat === 2 ? '#124a38' : p.mat === 1 ? '#5a4a38' : p.mat === 3 ? '#3a3236' : '#3a020a';
        ctx.lineWidth = sz + 1;
        ctx.beginPath();
        ctx.moveTo(sx2, sy2);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        // Wet crimson inner streak
        ctx.strokeStyle = p.mat === 2 ? '#48ffba' : p.mat === 1 ? '#eadbc0' : p.mat === 3 ? '#9a9096' : (p.dark ? '#9c081c' : '#dc122c');
        ctx.lineWidth = Math.max(1, sz);
        ctx.beginPath();
        ctx.moveTo(sx2, sy2);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      // Wet specular droplet head
      ctx.fillStyle = p.mat === 2 ? '#c0ffe8' : p.mat === 1 ? '#fff8e8' : p.mat === 3 ? '#d0c8ce' : '#ff465c';
      ctx.fillRect((sx - (sz >> 1)) | 0, (sy - (sz >> 1)) | 0, Math.max(1, sz), Math.max(1, sz));
    }

    // 3. Crisp directional wound-gash incisions (razor-sharp steel cut, NOT cartoon starbursts)
    for (let i = 0; i < MAX_GASH; i++) {
      const g = GASH[i];
      if (!g.on) continue;
      g.t += rdt;
      if (g.t >= g.dur) { g.on = 0; continue; }
      const rx = g.x - cam.x, ry = g.y - cam.y;
      const depth = rx * cAng + ry * sAng;
      if (depth < 0.18 || depth > 20) continue;
      const lat = -rx * sAng + ry * cAng;
      const sc = prj / depth;
      const sx = halfW + lat * sc;
      const sy = halfH - (g.z - cam.eye) * sc;
      const k = g.t / g.dur;
      const inv = 1 - k;
      const halfLen = Math.min(48, g.len * sc * 0.42 * (0.65 + 0.55 * Math.min(1, k * 4.5)));
      if (halfLen < 3) continue;
      const ca = Math.cos(g.ang), sa = Math.sin(g.ang);
      const x0 = sx - ca * halfLen, y0 = sy - sa * halfLen;
      const x1 = sx + ca * halfLen, y1 = sy + sa * halfLen;

      // Dark crimson wound tear shadow
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = inv * 0.88;
      ctx.strokeStyle = g.mat === 2 ? '#0e3c2c' : g.mat === 1 ? '#382a1e' : '#42030e';
      ctx.lineWidth = g.heavy ? 4 : 3;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

      // Arterial crimson wound core
      ctx.globalAlpha = inv * 0.95;
      ctx.strokeStyle = g.mat === 2 ? '#44ffba' : g.mat === 1 ? '#f0dec0' : '#d4102c';
      ctx.lineWidth = g.heavy ? 2.2 : 1.6;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

      // Razor-sharp 1px steel-cut specular glint (fades slightly faster for crisp bite)
      if (k < 0.68) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - k / 0.68) * 0.92;
        ctx.strokeStyle = g.mat === 2 ? '#d8fff0' : '#fff4e4';
        ctx.lineWidth = 1;
        const gl = halfLen * 0.78;
        ctx.beginPath();
        ctx.moveTo(sx - ca * gl, sy - sa * gl);
        ctx.lineTo(sx + ca * gl, sy + sa * gl);
        ctx.stroke();
      }
    }

    // 4. Steel-on-bone / armor ricochet sparks
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < MAX_SPARK; i++) {
      const p = SPARKS[i];
      if (!p.on) continue;
      p.t += rdt;
      if (p.t >= p.dur) { p.on = 0; continue; }
      p.x += p.vx * rdt;
      p.y += p.vy * rdt;
      p.z += p.vz * rdt;
      p.vz -= 11 * rdt;
      const rx = p.x - cam.x, ry = p.y - cam.y;
      const depth = rx * cAng + ry * sAng;
      if (depth < 0.16 || depth > 20) continue;
      const lat = -rx * sAng + ry * cAng;
      const sc = prj / depth;
      const sx = halfW + lat * sc;
      const sy = halfH - (p.z - cam.eye) * sc;
      if (sx < -6 || sx > W0 + 6 || sy < -6 || sy > H0 + 6) continue;
      const tx = p.x - p.vx * 0.022, ty = p.y - p.vy * 0.022, tz = p.z - p.vz * 0.022;
      const rtx = tx - cam.x, rty = ty - cam.y;
      const d2 = rtx * cAng + rty * sAng;
      const inv = 1 - p.t / p.dur;
      if (d2 > 0.16) {
        const sc2 = prj / d2;
        const sx2 = halfW + (-rtx * sAng + rty * cAng) * sc2;
        const sy2 = halfH - (tz - cam.eye) * sc2;
        ctx.globalAlpha = inv * 0.85;
        ctx.strokeStyle = p.hot ? '#ffaa38' : '#ffd070';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx2, sy2); ctx.lineTo(sx, sy); ctx.stroke();
      }
      ctx.globalAlpha = inv;
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(sx | 0, sy | 0, 1, 1);
    }

    // 5. Edge-only wet crimson micro-beads (strictly outer 11% edges, never center)
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < MAX_BEAD; i++) {
      const b = BEADS[i];
      if (!b.on) continue;
      b.t += rdt;
      if (b.t >= b.dur) { b.on = 0; continue; }
      b.y += b.vy * rdt;
      b.vy *= 0.96;
      const inv = 1 - b.t / b.dur;
      const a = Math.min(0.75, inv * 1.4);
      const bx = b.x | 0, by = b.y | 0, r = b.r;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#48040e';
      ctx.fillRect(bx - 1, by - 1, r + 2, r + 3);
      ctx.fillStyle = '#b80c24';
      ctx.fillRect(bx, by, r, r + 1);
      ctx.fillStyle = '#ff5a6c';
      ctx.fillRect(bx, by, 1, 1);
    }

    // 6. Peripheral crimson impact pulse & sharp hit-contrast pop (skipped when idle)
    if (hitPulse > 0.004) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(0.75, hitPulse);
      ctx.drawImage(getPulseCv(), 0, 0, W0, H0);
      hitPulse *= Math.pow(0.0015, rdt);
      if (hitPulse < 0.004) hitPulse = 0;
    }
    if (killFlash > 0.004) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = killFlash * 0.09;
      ctx.fillStyle = '#ff3a28';
      ctx.fillRect(0, 0, W0, H0);
      killFlash *= Math.pow(0.0002, rdt);
      if (killFlash < 0.004) killFlash = 0;
    }
    if (parryPulse > 0.004) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = parryPulse * 0.65;
      ctx.drawImage(getParryCv(), 0, 0, W0, H0);
      parryPulse *= Math.pow(0.0008, rdt);
      if (parryPulse < 0.004) parryPulse = 0;
    }

    ctx.globalCompositeOperation = pOp;
    ctx.globalAlpha = pAl;
  }

  // =========================================================================
  // PART 2: TASTEFUL GRAPHICS & LIGHTING COHESION POLISH (?fndS63gfx=0)
  // Baked once into FX.lut & FX.vig -> ZERO extra per-frame cost!
  // =========================================================================
  const POLISHED_LUT = new WeakSet();
  const VIG_CACHE = {};
  let lastBiome = '';
  let lastStage = -99;
  let gfxTick = 0;

  // Stage-aware LUT refinement folded directly into FX.lut (already indexed by postFX)
  function polishLUT() {
    if (!K.gfx || typeof FX === 'undefined' || !FX.lut) return;
    const L = FX.lut;
    if (POLISHED_LUT.has(L)) return;
    const bk = getBiome();
    // Biome-specific micro-grade parameters:
    // - castle (Stage 1 benchmark): subtle shadow depth + warm torch highlight sheen
    // - crypt (Stages 2-7): tame bright magenta-pink floor midtones toward grounded gothic stone + torch warmth
    // - hell (Stage 8+): deeper forge obsidian shadows + rich molten ember gold highlights
    // - cold: crisp slate shadows + moonlight-silver highlight clarity
    const tameMagenta = (bk === 'crypt') ? 0.20 : (bk === 'castle') ? 0.04 : 0.06;
    const warmHi = (bk === 'hell') ? 1.15 : (bk === 'cold') ? 0.25 : 0.85;
    const shAnchor = (bk === 'hell') ? 0.055 : 0.040;

    for (let i = 0; i < L.length; i++) {
      const q = L[i];
      let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
      let rf = r / 255, gf = g / 255, bf = b / 255;
      const lum = rf * 0.299 + gf * 0.587 + bf * 0.114;

      // 1. Subtle S-curve crispness (+3.5% micro-contrast)
      const sm = lum * lum * (3 - 2 * lum);
      const dLum = (sm - lum) * 0.055;
      rf += dLum; gf += dLum; bf += dLum;

      // 2. Crisp shadow anchoring (prevents hazy/muddy darks without crushing blacks)
      if (lum < 0.22) {
        const w = (0.22 - lum) / 0.22;
        const k = 1 - shAnchor * w;
        rf *= k;
        gf *= k;
        bf = bf * (k + 0.012 * w); // tiny obsidian-indigo undertone
      }

      // 3. Floor/corridor lighting cohesion: tame overly loud pink-magenta midtones on crypt/belfry floors
      //    while strictly preserving deep crimson blood (where rf >> bf)
      if (tameMagenta > 0 && rf > gf + 0.05 && bf > gf + 0.05 && lum > 0.16 && lum < 0.72) {
        const mag = Math.min(rf - gf, bf - gf);
        const bloodGuard = Math.max(0, 1 - Math.max(0, rf - bf) * 3.2); // 0 for pure red blood, 1 for pink/magenta
        const pull = mag * tameMagenta * bloodGuard;
        rf -= pull * 0.62;
        bf -= pull * 0.85;
        gf += pull * 0.22;
      }

      // 4. Warm torchlight / ember highlight cohesion
      if (lum > 0.50) {
        const hw = (lum - 0.50) * 2.0;
        const w2 = hw * hw * 0.042 * warmHi;
        rf += w2 * 1.15;
        gf += w2 * 0.45;
        bf -= w2 * 0.65;
      }

      L[i] = (q & 0xff000000) | (cl255(bf * 255) << 16) | (cl255(gf * 255) << 8) | cl255(rf * 255);
    }
    POLISHED_LUT.add(L);
    M.n.lut++;
  }

  // Stage-tuned pre-baked FX.vig (replaces engine's existing FX.vig blit -> ZERO extra draw calls!)
  function buildStageVignette(bk) {
    if (VIG_CACHE[bk]) return VIG_CACHE[bk];
    const W0 = (typeof W !== 'undefined') ? W : 480;
    const H0 = (typeof H !== 'undefined') ? H : 270;
    const c = document.createElement('canvas');
    c.width = W0; c.height = H0;
    const x = c.getContext('2d');

    // Clean gothic edge vignette (obsidian-indigo corners, 100% crisp center)
    const gr = x.createRadialGradient(W0 * 0.5, H0 * 0.48, H0 * 0.34, W0 * 0.5, H0 * 0.5, W0 * 0.65);
    if (bk === 'hell') {
      gr.addColorStop(0, 'rgba(18,4,8,0)');
      gr.addColorStop(0.68, 'rgba(26,5,10,0.12)');
      gr.addColorStop(1, 'rgba(14,2,6,0.52)');
    } else if (bk === 'cold') {
      gr.addColorStop(0, 'rgba(8,14,28,0)');
      gr.addColorStop(0.68, 'rgba(10,16,34,0.13)');
      gr.addColorStop(1, 'rgba(6,8,20,0.50)');
    } else {
      gr.addColorStop(0, 'rgba(14,6,26,0)');
      gr.addColorStop(0.68, 'rgba(18,8,32,0.14)');
      gr.addColorStop(1, 'rgba(10,4,20,0.50)');
    }
    x.fillStyle = gr;
    x.fillRect(0, 0, W0, H0);

    // Subtle upper-archway depth shadow for corridor height
    const topG = x.createLinearGradient(0, 0, 0, H0 * 0.16);
    topG.addColorStop(0, 'rgba(8,4,16,0.18)');
    topG.addColorStop(1, 'rgba(8,4,16,0)');
    x.fillStyle = topG;
    x.fillRect(0, 0, W0, H0 * 0.16);

    // Ultra-subtle warm torch-bounce floor lighting cohesion near lower edges
    const botG = x.createLinearGradient(0, H0 * 0.68, 0, H0);
    if (bk === 'hell') {
      botG.addColorStop(0, 'rgba(255,110,36,0)');
      botG.addColorStop(1, 'rgba(255,110,36,0.042)');
    } else if (bk === 'cold') {
      botG.addColorStop(0, 'rgba(130,175,245,0)');
      botG.addColorStop(1, 'rgba(130,175,245,0.025)');
    } else {
      botG.addColorStop(0, 'rgba(255,155,70,0)');
      botG.addColorStop(1, 'rgba(255,155,70,0.032)');
    }
    x.fillStyle = botG;
    x.fillRect(0, H0 * 0.68, W0, H0 * 0.32);

    VIG_CACHE[bk] = c;
    return c;
  }

  function syncGfxStage() {
    if (!K.gfx || typeof FX === 'undefined') return;
    const st = (typeof RUN !== 'undefined' && RUN) ? (RUN.stage | 0) : -1;
    const bk = getBiome();
    if (FX.lut && !POLISHED_LUT.has(FX.lut)) polishLUT();
    if (bk !== lastBiome || st !== lastStage) {
      lastBiome = bk;
      lastStage = st;
      FX.vig = buildStageVignette(bk);
      M.n.vig++;
      // Subtle stage-tuned bloom cohesion (only nudging default 0.65 slightly)
      if (typeof FX.bloomK === 'number' && FX.bloomK >= 0.60 && FX.bloomK <= 0.74) {
        FX.bloomK = (bk === 'hell') ? 0.72 : (bk === 'cold') ? 0.66 : 0.68;
      }
    }
  }

  // 8 deterministic edge-biased warm torch-ember motes (zero alloc, zero Math.random)
  const EMBER_N = 8;
  const EMBERS = new Array(EMBER_N);
  for (let i = 0; i < EMBER_N; i++) {
    const left = (i & 1) === 0;
    EMBERS[i] = {
      x: left ? R(10, 118) : R(362, 470),
      y: R(24, 240),
      sp: R(5.5, 11.5),
      ph: R(0, 6.283),
      sz: (i % 3 === 0) ? 2 : 1,
    };
  }

  function drawTorchEmbers(ctx) {
    if (!K.gfx || typeof G === 'undefined' || G.state !== 'play') return;
    const W0 = (typeof W !== 'undefined') ? W : 480;
    const H0 = (typeof H !== 'undefined') ? H : 270;
    const t = G.t || 0;
    const bk = lastBiome || getBiome();
    const c1 = bk === 'hell' ? '#ff8828' : bk === 'cold' ? '#b8dcff' : '#ffb854';
    const c2 = bk === 'hell' ? '#ffe080' : bk === 'cold' ? '#eef8ff' : '#ffe6a0';
    const pOp = ctx.globalCompositeOperation, pAl = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < EMBER_N; i++) {
      const e = EMBERS[i];
      const y = ((e.y - t * e.sp) % H0 + H0) % H0;
      const x = (e.x + Math.sin(t * 0.85 + e.ph) * 7 + W0) % W0;
      const tw = 0.28 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.8 + e.ph));
      ctx.globalAlpha = tw;
      ctx.fillStyle = (i & 2) ? c2 : c1;
      ctx.fillRect(x | 0, y | 0, e.sz, e.sz);
    }
    ctx.globalCompositeOperation = pOp;
    ctx.globalAlpha = pAl;
  }

  function hookBuildLUT() {
    if (!K.gfx) return;
    if (typeof buildLUT === 'function' && !buildLUT._fndS63) {
      const _bl = buildLUT;
      const w = function () {
        const r = _bl.apply(this, arguments);
        try {
          polishLUT();
          lastBiome = ''; // force vignette sync after LUT rebuild
          syncGfxStage();
        } catch (e) { fail('lut', e); }
        return r;
      };
      copyProps(_bl, w);
      w._fndS63 = 1;
      buildLUT = w;
    }
    try { polishLUT(); syncGfxStage(); } catch (e) { fail('lutInit', e); }
  }

  // =========================================================================
  // HUD HOOK (draws onto world screen canvas BEFORE HUD blits -> never tints HUD!)
  // =========================================================================
  let SCTX = null;
  let hudHooked = false;
  function hookHUD() {
    if (hudHooked || typeof drawHUD !== 'function') return;
    const _dh = drawHUD;
    const SCR = document.getElementById('screen');
    const w = function (ctx, cam, rdt) {
      try {
        M.n.frames++;
        if (K.gfx && ((gfxTick++ & 31) === 0)) syncGfxStage();
        if (SCR && typeof G !== 'undefined' && (G.state === 'play' || G.state === 'dead')) {
          const s = SCTX || (SCTX = SCR.getContext('2d'));
          const dt = (typeof rdt === 'number' && rdt > 0 && rdt < 0.1) ? rdt : 0.016;
          if (K.gfx) drawTorchEmbers(s);
          if (K.combat) drawCombatVfx(s, cam, dt);
        }
      } catch (e) { fail('hud', e); }
      return _dh.apply(this, arguments);
    };
    copyProps(_dh, w);
    w._fndS63 = 1;
    drawHUD = w;
    hudHooked = true;
  }

  // =========================================================================
  // PART 3: CENTER PAUSED / CLEARED / CONTROLLER / VICTORY HEADINGS
  // m18ui.js appends a trailing space at sc >= 2 to prevent right-edge glyph
  // clipping, shifting centered headings 4*sc px (~8px at sc=2) to the left.
  // Compensate x by +4*sc when align === 'center' and m18ui is active.
  // =========================================================================
  let textHooked = false;
  function hookPauseHeading() {
    if (textHooked || typeof text !== 'function' || text._fndS63) return;
    const _tx = text;
    const w = function (ctx, str, x, y, col, align, sc, shadow) {
      if (
        sc >= 2 &&
        align === 'center' &&
        typeof str === 'string' &&
        /PAUSED|CLEARED|CONTROLLER|VICTORY/.test(str) &&
        window.M18 && M18.ui
      ) {
        return shadow === undefined
          ? _tx.call(this, ctx, str, x + 4 * sc, y, col, align, sc)
          : _tx.call(this, ctx, str, x + 4 * sc, y, col, align, sc, shadow);
      }
      return _tx.apply(this, arguments);
    };
    copyProps(_tx, w);
    w._fndS63 = 1;
    text = w;
    textHooked = true;
  }

  // Install hooks cleanly (poll briefly if engine/game globals are still initializing)
  function init() {
    try { hookCombat(); } catch (e) { fail('initC', e); }
    try { hookBuildLUT(); } catch (e) { fail('initG', e); }
    try { hookHUD(); } catch (e) { fail('initH', e); }
    try { hookPauseHeading(); } catch (e) { fail('initP', e); }
  }
  init();
  if (!hudHooked) {
    let tries = 0;
    const iv = setInterval(() => {
      init();
      if (hudHooked || ++tries > 120) clearInterval(iv);
    }, 50);
  }
})();
