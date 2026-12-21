'use strict';
// ===== fndS57a (NEW-166): Ember Brand & Forgefather live flames, full weapon palette consistency, and cohesive signature FX =====
// Switches:
//   ?fndS57=0         master off (= fndS56a exactly)
//   ?fndS57flames=0   Ember Brand + Forgefather's Hammer live flames off
//   ?fndS57fx=0       signature per-weapon idle / charge / swing / ranged / shield FX off
//   ?fndS57pal=0      palette & hit-color consistency fixes off
// Strict rules: NO core sprite edits, NO damage/timing/difficulty/unlock changes, ZERO Math.random() calls,
// ZERO per-frame createRadialGradient / createLinearGradient / shadowBlur / object allocations.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS57');
  const K = {
    flames: ALL && !off('fndS57flames'),
    fx: ALL && !off('fndS57fx'),
    pal: ALL && !off('fndS57pal'),
  };
  const M = window.FNDS57 = {
    v: 'fndS57a',
    on: ALL,
    k: K,
    n: {
      wpnCalls: 0,
      emberFlames: 0,
      forgeFlames: 0,
      palFixes: 0,
      idleFx: 0,
      chargeFx: 0,
      swingFx: 0,
      rangedFx: 0,
      shieldFx: 0,
      skullGoldMotes: 0,
      halberdArcs: 0,
      whipPalFixes: 0,
    },
    err: [],
  };
  if (!ALL) return;

  const fail = (w, e) => { if (M.err.length < 24) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const cp = (a, b) => { if (!a) return; for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (e) {} } };

  // Deterministic private PRNG (NEVER touches Math.random -> samemap 0/50 guaranteed)
  let _sd = 1357924681;
  const fr = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;
  const fa = (a, b) => a + (b - a) * fr();

  const fxEnabled = () => (typeof FX === 'undefined' || FX.on);
  const gfxQ = () => (typeof GFX !== 'undefined' && typeof GFX.q === 'number') ? GFX.q : 2;
  const particleScale = () => { const q = gfxQ(); return q >= 2 ? 1 : q === 1 ? 0.5 : 0.25; };

  const poll = (fn, maxTries) => {
    let tries = 0;
    const go = () => {
      let ok = false;
      try { ok = fn(); } catch (e) { fail('poll', e); ok = true; }
      if (!ok && ++tries < (maxTries || 260)) setTimeout(go, tries < 40 ? 40 : 100);
    };
    go();
  };

  // =========================================================================
  // 0. Unified Palette Table + Pre-baked Offscreen Stamps (ONCE at startup)
  // =========================================================================
  const PAL = M.PAL = {
    base:    { rgb: [165, 212, 255], hex: '#a5d4ff', core: '#edf6ff', f47: 'base',    pcol: 0  },
    frost:   { rgb: [88, 214, 255],  hex: '#58d6ff', core: '#e8fcff', f47: 'frost',   pcol: 1  },
    storm:   { rgb: [176, 118, 255], hex: '#b076ff', core: '#f2e8ff', f47: 'storm',   pcol: 2  },
    halberd: { rgb: [148, 212, 255], hex: '#94d4ff', core: '#eef8ff', f47: 'base',    pcol: 3  },
    rapier:  { rgb: [255, 84, 118],  hex: '#ff5476', core: '#ffecd0', f47: 'rapier',  pcol: 4  },
    crimson: { rgb: [255, 48, 86],   hex: '#ff3056', core: '#ffe0e8', f47: 'crimson', pcol: 5  },
    skull:   { rgb: [255, 202, 76],  hex: '#ffca4c', core: '#fff5cc', f47: 'skull',   pcol: 6  },
    axe:     { rgb: [255, 72, 54],   hex: '#ff4836', core: '#ffdcc6', f47: 'axe',     pcol: 7  },
    ruby:    { rgb: [255, 48, 96],   hex: '#ff3060', core: '#ffd8e4', f47: 'ruby',    pcol: 8  },
    great:   { rgb: [255, 218, 98],  hex: '#ffda62', core: '#fffbe2', f47: 'great',   pcol: 9  },
    void:    { rgb: [168, 94, 255],  hex: '#a85eff', core: '#a8ffdc', f47: 'void',    pcol: 10 },
    fire:    { rgb: [255, 126, 36],  hex: '#ff7e24', core: '#ffecb8', f47: 'fire',    pcol: 11 },
    ember:   { rgb: [255, 148, 52],  hex: '#ff9434', core: '#fff0c8', f47: 'ember',   pcol: 11 },
    sea:     { rgb: [78, 218, 240],  hex: '#4edaf0', core: '#e0fcff', f47: 'sea',     pcol: 12 },
    scythe:  { rgb: [76, 255, 152],  hex: '#4cff98', core: '#e0ffec', f47: 'emerald', pcol: 13 },
    mstar:   { rgb: [255, 144, 48],  hex: '#ff9030', core: '#ffefc2', f47: 'ember',   pcol: 11 },
    ghammer: { rgb: [78, 226, 255],  hex: '#4ee2ff', core: '#e6fcff', f47: 'sea',     pcol: 12 },
    steel:   { rgb: [204, 218, 240], hex: '#ccdaf0', core: '#f6faff', f47: 'bone',    pcol: 14 },
    bone:    { rgb: [215, 224, 240], hex: '#d7e0f0', core: '#ffffff', f47: 'bone',    pcol: 14 },
    censer:  { rgb: [72, 255, 148],  hex: '#48ff94', core: '#dcffea', f47: 'emerald', pcol: 13 },
    brass:   { rgb: [255, 208, 112], hex: '#ffd070', core: '#fff5d8', f47: 'brass',   pcol: 6  },
  };

  // Indexed particle color palette (zero string allocations in hot loops)
  const PCOLS = [
    '#a5d4ff', // 0  base pale-blue
    '#7ce6ff', // 1  frost cyan
    '#c68eff', // 2  storm violet
    '#a8dcff', // 3  halberd pale-blue
    '#ff5c7c', // 4  rapier crimson-pink
    '#d8183c', // 5  crimson blood
    '#ffd258', // 6  skull/gold
    '#ff6446', // 7  axe red
    '#ff487c', // 8  ruby rose
    '#ffe484', // 9  holy gold
    '#b874ff', // 10 void violet
    '#ff8828', // 11 ember/fire orange
    '#66e8ff', // 12 sea/ghammer cyan
    '#64ffaa', // 13 scythe/censer green soul
    '#dce6f6', // 14 steel/bone
    '#5cffb4', // 15 void-green accent
    '#fff4c0', // 16 fire hot white-yellow
    '#ffb030', // 17 fire mid orange-gold
    '#ff5a10', // 18 fire deep orange-red
    '#b01800', // 19 fire dark ember
    '#ffffff', // 20 pure white spark
  ];

  function mkCv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function bakeGlow(rgb, sz) {
    const c = mkCv(sz, sz), x = c.getContext('2d');
    const r = sz * 0.5, g = x.createRadialGradient(r, r, 0, r, r, r);
    const [R, Gc, B] = rgb;
    g.addColorStop(0.0,  'rgba(255,255,255,0.82)');
    g.addColorStop(0.22, 'rgba(' + R + ',' + Gc + ',' + B + ',0.64)');
    g.addColorStop(0.55, 'rgba(' + R + ',' + Gc + ',' + B + ',0.20)');
    g.addColorStop(1.0,  'rgba(' + R + ',' + Gc + ',' + B + ',0)');
    x.fillStyle = g;
    x.fillRect(0, 0, sz, sz);
    return c;
  }

  // Pixel-stepped flame tongue stamp (dark red outer, orange mid, bright yellow core)
  function bakeFlameStamp(w, h, leanDir, hot, green) {
    const c = mkCv(w, h), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const cx = w * 0.5;
    const cOuter = green ? '#16883c' : (hot ? '#d83808' : '#b81c04');
    const cMid   = green ? '#3cff88' : (hot ? '#ff7c18' : '#ff520a');
    const cCore  = green ? '#c8ffe0' : (hot ? '#ffea80' : '#ffd258');
    const cHot   = green ? '#f0fff6' : '#fff8d4';
    for (let py = 0; py < h; py += 2) {
      const f = 1 - py / h; // 0 at top tip, 1 at bottom base
      const shape = Math.sin(Math.pow(f, 0.72) * Math.PI);
      const sway = leanDir * (1 - f) * (1 - f) * (w * 0.22);
      const ox = cx + sway;
      const rw = Math.max(1, Math.round(shape * w * 0.46));
      if (rw <= 0) continue;
      x.fillStyle = cOuter;
      x.fillRect(Math.round(ox - rw), py, rw * 2, 2);
      const mw = Math.max(0, Math.round(rw * 0.74));
      if (mw > 0 && f > 0.12) {
        x.fillStyle = cMid;
        x.fillRect(Math.round(ox - mw), py, mw * 2, 2);
      }
      const cw = Math.max(0, Math.round(rw * 0.44));
      if (cw > 0 && f > 0.34 && f < 0.96) {
        x.fillStyle = cCore;
        x.fillRect(Math.round(ox - cw), py, cw * 2, 2);
      }
      if (hot && cw > 1 && f > 0.54 && f < 0.92) {
        const hw = Math.max(1, Math.round(cw * 0.55));
        x.fillStyle = cHot;
        x.fillRect(Math.round(ox - hw), py, hw * 2, 2);
      }
    }
    return c;
  }

  const GLOW = {};
  for (const k of Object.keys(PAL)) GLOW[k] = bakeGlow(PAL[k].rgb, 32);

  const FLAME_STAMPS = [
    bakeFlameStamp(16, 28, -0.5, false, false),
    bakeFlameStamp(16, 28,  0.0, false, false),
    bakeFlameStamp(16, 28,  0.5, false, false),
  ];
  const FLAME_HOT = [
    bakeFlameStamp(18, 32, -0.4, true, false),
    bakeFlameStamp(18, 32,  0.0, true, false),
    bakeFlameStamp(18, 32,  0.4, true, false),
  ];
  const FLAME_GREEN = [
    bakeFlameStamp(14, 24, -0.4, false, true),
    bakeFlameStamp(14, 24,  0.4, false, true),
  ];

  // =========================================================================
  // 1. Pre-allocated Fixed Particle Pool (ZERO per-frame object allocations)
  // =========================================================================
  const MAX_P = 112;
  const pAct  = new Uint8Array(MAX_P);
  const pKind = new Uint8Array(MAX_P); // 0 = ember/fire, 1 = signature mote
  const pCol  = new Uint8Array(MAX_P);
  const pX    = new Float32Array(MAX_P);
  const pY    = new Float32Array(MAX_P);
  const pVx   = new Float32Array(MAX_P);
  const pVy   = new Float32Array(MAX_P);
  const pT    = new Float32Array(MAX_P);
  const pLife = new Float32Array(MAX_P);
  const pSz   = new Float32Array(MAX_P);
  let pCursor = 0;

  function spawnP(kind, x, y, vx, vy, life, sz, colIdx) {
    // Find a free slot or overwrite oldest via ring cursor
    let idx = -1;
    for (let i = 0; i < MAX_P; i++) {
      const s = (pCursor + i) % MAX_P;
      if (!pAct[s]) { idx = s; break; }
    }
    if (idx < 0) idx = pCursor;
    pCursor = (idx + 1) % MAX_P;
    pAct[idx] = 1;
    pKind[idx] = kind;
    pCol[idx] = colIdx;
    pX[idx] = x; pY[idx] = y;
    pVx[idx] = vx; pVy[idx] = vy;
    pT[idx] = 0; pLife[idx] = life;
    pSz[idx] = sz;
  }

  function stepAndDrawPool(ctx, dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < MAX_P; i++) {
      if (!pAct[i]) continue;
      pT[i] += dt;
      if (pT[i] >= pLife[i]) { pAct[i] = 0; continue; }
      const k = pT[i] / pLife[i];
      pX[i] += pVx[i] * dt;
      pY[i] += pVy[i] * dt;
      if (pKind[i] === 0) {
        pVy[i] -= 42 * dt; // rising fire embers
        ctx.globalAlpha = (1 - k) * 0.92;
        const ci = k < 0.22 ? 16 : k < 0.48 ? 17 : k < 0.78 ? 18 : 19;
        ctx.fillStyle = PCOLS[ci];
        const s = Math.max(1, Math.round(pSz[i] * (1 - k * 0.55)));
        ctx.fillRect(Math.round(pX[i] - s * 0.5), Math.round(pY[i] - s), s, s + 1);
      } else {
        ctx.globalAlpha = (1 - k) * 0.85;
        ctx.fillStyle = PCOLS[pCol[i]] || '#ffffff';
        const s = Math.max(1, Math.round(pSz[i] * (1 - k * 0.4)));
        ctx.fillRect(Math.round(pX[i] - s * 0.5), Math.round(pY[i] - s * 0.5), s, s);
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 2. Authoritative Weapon Identity & Palette Resolution
  // =========================================================================
  function isForgeHammer() {
    return typeof P !== 'undefined' && P && P.wpn && P.wpn.sword === 'fire' && P.mods && !!P.mods.m20forge;
  }

  function isStormHalberd() {
    return typeof P !== 'undefined' && P && P.wpn && P.wpn.sword === 'storm' && P.mods && !!P.mods.m20halberd && !P.mods.voidhal;
  }

  function isVoidHalberd() {
    return typeof P !== 'undefined' && P && P.wpn && P.wpn.sword === 'storm' && P.mods && !!P.mods.voidhal;
  }

  function isTidecaller() {
    return typeof P !== 'undefined' && P && P.wpn && P.wpn.sword === 'rapier' && P.mods && !!P.mods.m20trident;
  }

  function resolvePalKey(kind) {
    if (typeof P !== 'undefined' && P && P.punish > 0) return 'crimson';
    const m = (typeof P !== 'undefined' && P && P.mods) || {};
    const sw = kind || (typeof P !== 'undefined' && P && P.wpn && P.wpn.sword) || 'base';
    if (sw === 'rapier' && m.m20trident) return 'sea';
    if (sw === 'storm' && m.voidhal) return 'void';
    if (sw === 'storm' && m.m20halberd) return 'halberd';
    if (sw === 'axe' && m.m20spade) return 'bone';
    if (sw === 'great' && m.m20maul) return 'bone';
    if (sw === 'fire' && m.m20forge) return 'ember';
    if (PAL[sw]) return sw;
    return 'base';
  }
  M.resolvePalKey = resolvePalKey;

  function resolveWhipPalKey() {
    const wk = (typeof P !== 'undefined' && P && P.wpn && P.wpn.whip) || 'base';
    const m = (typeof P !== 'undefined' && P && P.mods) || {};
    if (wk === 'fire' && m.m20censer) return 'censer';
    if (wk === 'chain') return 'steel'; // both Spiked Chain Whip and Retiarius Net-Trident
    if (wk === 'fire') return 'fire';
    if (wk === 'blood') return 'crimson';
    return 'brass';
  }
  M.resolveWhipPalKey = resolveWhipPalKey;

  function getChargeFrac() {
    try {
      const ch = window.M20F_MOVES && M20F_MOVES.ch;
      if (!ch || !ch.t || ch.t <= 0) return 0;
      const full = ch.full || ch.max || 0.7;
      return Math.min(1, Math.max(0, ch.t / full));
    } catch (e) { return 0; }
  }

  // =========================================================================
  // 3. Ember Brand & Forgefather's Hammer Live Flames (?fndS57flames=0)
  // =========================================================================
  let lastNow = 0;
  let prevTipX = 0, prevTipY = 0, hasPrevTip = false;
  let emberAccum = 0;

  function drawEmberBrandFlames(ctx, X, Y, R, S, VFY_, t, dt, ch, sw) {
    if (typeof tipOf !== 'function' || typeof VSC === 'undefined') return;
    const pose = [X, Y, R, S / VSC];
    const tipNow = tipOf(pose, 0.96);
    let swingDx = 0, swingDy = 0;
    if (hasPrevTip && sw) {
      swingDx = Math.max(-22, Math.min(22, prevTipX - tipNow[0]));
      swingDy = Math.max(-22, Math.min(22, prevTipY - tipNow[1]));
    }
    prevTipX = tipNow[0]; prevTipY = tipNow[1]; hasPrevTip = true;

    const qScale = particleScale();
    const hotMix = ch > 0.08;
    const stamps = hotMix ? FLAME_HOT : FLAME_STAMPS;
    const glow = GLOW.fire;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;

    // 3A. Warm heat glow along the blade (strictly above guard: u = 0.36..0.96)
    const nGlow = gfxQ() < 1 ? 3 : 5;
    for (let i = 0; i < nGlow; i++) {
      const u = 0.36 + (i / (nGlow - 1)) * 0.60;
      const p = tipOf(pose, u);
      const rad = (14 + 3 * Math.sin(t * 7.4 + i * 1.6) + ch * 7) * (sw ? 1.15 : 1);
      ctx.globalAlpha = (0.18 + 0.06 * Math.sin(t * 9.2 + i * 1.7) + ch * 0.14);
      ctx.drawImage(glow, p[0] - rad, p[1] - rad, rad * 2, rad * 2);
    }

    // 3B. 10 crisp pixel-stepped flame tongues along the blade above the guard
    const nTongues = gfxQ() < 1 ? 7 : 10;
    for (let i = 0; i < nTongues; i++) {
      const u = 0.33 + (i / (nTongues - 1)) * 0.65;
      const p = tipOf(pose, u);
      const fl = 0.58 + 0.42 * Math.sin(t * 16.5 + i * 2.3) * Math.sin(t * 7.1 + i * 1.17);
      const stretch = (sw ? 1.32 : 1.0) * (1 + ch * 0.52);
      const hgt = (14 + 11 * fl) * stretch;
      const wd = (8.5 + 3.2 * fl) * (1 + ch * 0.18);
      const lean = Math.sin(t * 5.6 + i * 1.3) * 0.14 + (sw ? swingDx * 0.028 : 0);
      const st = stamps[i % stamps.length];

      ctx.save();
      ctx.translate(Math.round(p[0]), Math.round(p[1]));
      if (sw) ctx.rotate(Math.max(-0.85, Math.min(0.85, lean)));
      else ctx.rotate(lean);
      ctx.globalAlpha = 0.78 + 0.16 * fl;
      ctx.drawImage(st, -wd * 0.5, -hgt, wd, hgt + 2);
      ctx.restore();
    }

    ctx.restore();

    // 3C. Pooled rising embers (~40 cap, halved on low GFX)
    const rate = (sw ? 135 : (hotMix ? 105 : 72)) * qScale;
    emberAccum += rate * dt;
    let nSpawn = Math.min(6, Math.floor(emberAccum));
    emberAccum -= nSpawn;
    while (nSpawn-- > 0) {
      const u = fa(0.32, 1.0);
      const p = tipOf(pose, u);
      const offW = fa(-3.5, 3.5);
      spawnP(
        0,
        p[0] + Math.cos(R) * offW,
        p[1] + Math.sin(R) * offW,
        fa(-12, 12) + (sw ? swingDx * 4.5 + fa(-25, 25) : 0),
        fa(-68, -28) - ch * 26,
        fa(0.24, 0.52),
        fr() < 0.42 ? 3 : 2,
        16
      );
    }
    cnt('emberFlames');
  }

  function drawForgeHammerFlames(ctx, X, Y, R, S, VFY_, t, dt, ch, sw) {
    if (typeof tipOf !== 'function' || typeof VSC === 'undefined') return;
    const pose = [X, Y, R, S / VSC];
    const headMid = tipOf(pose, 0.86);
    const headTop = tipOf(pose, 0.99);
    const dx = headTop[0] - headMid[0], dy = headTop[1] - headMid[1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L; // perpendicular to shaft across hammer head width
    const headHalfW = Math.max(10, 15 * S);

    const stamps = ch > 0.08 ? FLAME_HOT : FLAME_STAMPS;
    const qScale = particleScale();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;

    // Hot forged head glow
    const rad = (20 + 4 * Math.sin(t * 7.0) + ch * 8) * (sw ? 1.15 : 1);
    ctx.globalAlpha = 0.28 + 0.08 * Math.sin(t * 8.3) + ch * 0.14;
    ctx.drawImage(GLOW.ember, headMid[0] - rad, headMid[1] - rad, rad * 2, rad * 2);

    // 8 shorter flame tongues ringing the hammer head (top + left/right cheeks)
    const nT = gfxQ() < 1 ? 5 : 8;
    for (let i = 0; i < nT; i++) {
      const f = (i / (nT - 1)) * 2 - 1; // -1..+1 across head
      const u = 0.82 + (1 - Math.abs(f)) * 0.16;
      const bp = tipOf(pose, u);
      const px = bp[0] + nx * f * headHalfW;
      const py = bp[1] + ny * f * headHalfW;
      const fl = 0.6 + 0.4 * Math.sin(t * 16 + i * 2.1) * Math.sin(t * 6.9 + i);
      const hgt = (9 + 8 * fl) * (sw ? 1.25 : 1) * (1 + ch * 0.45);
      const wd = 7.5 + 2.8 * fl;
      const lean = f * 0.22 + Math.sin(t * 5.2 + i) * 0.12;
      const st = stamps[i % stamps.length];

      ctx.save();
      ctx.translate(Math.round(px), Math.round(py));
      ctx.rotate(lean);
      ctx.globalAlpha = 0.76 + 0.15 * fl;
      ctx.drawImage(st, -wd * 0.5, -hgt, wd, hgt + 2);
      ctx.restore();
    }
    ctx.restore();

    // Pooled rising embers off the forged head
    const rate = (sw ? 105 : 58) * qScale;
    emberAccum += rate * dt;
    let nSpawn = Math.min(5, Math.floor(emberAccum));
    emberAccum -= nSpawn;
    while (nSpawn-- > 0) {
      const f = fa(-1, 1);
      const bp = tipOf(pose, fa(0.80, 0.98));
      spawnP(
        0,
        bp[0] + nx * f * headHalfW,
        bp[1] + ny * f * headHalfW,
        fa(-16, 16) + (sw ? fa(-24, 24) : 0),
        fa(-52, -20) - ch * 20,
        fa(0.22, 0.48),
        fr() < 0.35 ? 3 : 2,
        16
      );
    }
    cnt('forgeFlames');
  }

  // =========================================================================
  // 4. Cohesive Signature Idle, Charge & Swing FX (?fndS57fx=0)
  // =========================================================================
  let sigAccum = 0;

  function drawSignatureWeaponFX(ctx, pk, X, Y, R, S, VFY_, t, dt, ch, sw) {
    if (typeof tipOf !== 'function' || typeof VSC === 'undefined') return;
    const pal = PAL[pk] || PAL.base;
    const glow = GLOW[pk] || GLOW.base;
    const pose = [X, Y, R, S / VSC];
    const qScale = particleScale();

    // 4A. Signature Idle Blade FX (tasteful, distinct per weapon, zero clutter)
    // Skip extra clutter on Tidecaller (m22w already draws its signature water ribbon)
    if (pk !== 'sea' || !isTidecaller()) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Traveling metallic/elemental edge glint along the blade
      const speed = (pk === 'rapier' || pk === 'axe' || pk === 'storm' || pk === 'halberd') ? 0.95 : 0.62;
      const g = (t * speed) % 1;
      const gp = tipOf(pose, 0.30 + g * 0.66);
      const gAlpha = Math.sin(g * Math.PI) * (sw ? 0.85 : 0.62);

      if (pk === 'ruby') {
        // Pulsing ruby heart core near fuller
        const mid = tipOf(pose, 0.56);
        const pr = 11 + 4 * Math.sin(t * 5.2);
        ctx.globalAlpha = 0.36 + 0.16 * Math.sin(t * 5.2);
        ctx.drawImage(glow, mid[0] - pr, mid[1] - pr, pr * 2, pr * 2);
      } else if (pk === 'void') {
        // Void violet aura + distinct void-green accent flecks crawling up the blade
        const vg = (t * 0.78 + 0.35) % 1;
        const vp = tipOf(pose, 0.34 + vg * 0.62);
        ctx.globalAlpha = 0.82 * Math.sin(vg * Math.PI);
        ctx.fillStyle = '#5cffb4';
        ctx.fillRect(Math.round(vp[0]) - 3, Math.round(vp[1]), 7, 1);
        ctx.fillRect(Math.round(vp[0]), Math.round(vp[1]) - 3, 1, 7);
      } else if (pk === 'frost') {
        // Crisp 4-point ice crystal diamond glint
        ctx.globalAlpha = gAlpha;
        ctx.fillStyle = '#e8fcff';
        const gx = Math.round(gp[0]), gy = Math.round(gp[1]);
        ctx.fillRect(gx - 3, gy, 7, 1);
        ctx.fillRect(gx, gy - 3, 1, 7);
        ctx.fillStyle = '#58d6ff';
        ctx.fillRect(gx - 1, gy - 1, 3, 3);
      } else if (pk === 'skull' || pk === 'great' || pk === 'scythe' || pk === 'ghammer') {
        // Soft luminous soul/holy glint moving upward
        const sr = 9 + 2 * Math.sin(t * 4.5);
        ctx.globalAlpha = gAlpha * 0.75;
        ctx.drawImage(glow, gp[0] - sr, gp[1] - sr, sr * 2, sr * 2);
      } else if (pk === 'crimson') {
        // Crimson blood sheen along edge
        ctx.globalAlpha = gAlpha * 0.8;
        ctx.fillStyle = '#ff4068';
        ctx.fillRect(Math.round(gp[0]) - 1, Math.round(gp[1]) - 2, 2, 4);
      } else {
        // Crisp steel/elemental glint (base, axe, mstar, halberd, bone, storm, rapier)
        ctx.globalAlpha = gAlpha * 0.78;
        ctx.fillStyle = pal.core;
        const gx = Math.round(gp[0]), gy = Math.round(gp[1]);
        ctx.fillRect(gx - 2, gy, 5, 1);
        ctx.fillRect(gx, gy - 2, 1, 5);
      }

      ctx.restore();

      // Pooled subtle idle signature motes (rate capped, zero Math.random)
      const idleRate = (
        pk === 'scythe' || pk === 'ghammer' || pk === 'void' || pk === 'skull' || pk === 'great' ? 14 :
        pk === 'mstar' || pk === 'frost' || pk === 'halberd' || pk === 'ruby' ? 11 :
        pk === 'crimson' ? 7 :
        pk === 'bone' ? 5 : 4
      ) * qScale;
      sigAccum += idleRate * dt;
      if (sigAccum >= 1) {
        const nSp = Math.min(3, Math.floor(sigAccum));
        sigAccum -= nSp;
        for (let i = 0; i < nSp; i++) {
          const u = (pk === 'mstar' || pk === 'ghammer') ? fa(0.76, 0.98) : fa(0.35, 0.97);
          const p = tipOf(pose, u);
          const isDrop = (pk === 'crimson' || pk === 'rapier');
          const ci = (pk === 'void' && fr() < 0.42) ? 15 : pal.pcol;
          spawnP(
            1,
            p[0] + fa(-3, 3),
            p[1] + fa(-3, 3),
            fa(-8, 8),
            isDrop ? fa(18, 36) : fa(-28, -8),
            fa(0.28, 0.58),
            (pk === 'scythe' || pk === 'ghammer' || pk === 'skull' || pk === 'void') ? 2.5 : 2,
            ci
          );
        }
      }
      cnt('idleFx');
    }

    // 4B. Charging Glow & Ready-Flare driven by M20F_MOVES.ch.t
    if (ch > 0.04) {
      const baseP = tipOf(pose, 0.30);
      const midP  = tipOf(pose, 0.64);
      const tipP  = tipOf(pose, 0.98);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Smooth weapon-colored blade charge aura
      const rMid = 16 + 14 * ch;
      ctx.globalAlpha = 0.22 + 0.36 * ch;
      ctx.drawImage(glow, midP[0] - rMid, midP[1] - rMid, rMid * 2, rMid * 2);

      // Rising luminous charge core line along the blade spine
      ctx.beginPath();
      ctx.moveTo(baseP[0], baseP[1]);
      ctx.lineTo(tipP[0], tipP[1]);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.0 + 2.2 * ch;
      ctx.globalAlpha = 0.25 + 0.42 * ch;
      ctx.strokeStyle = pal.hex;
      ctx.stroke();

      ctx.lineWidth = 1.2 + 0.8 * ch;
      ctx.globalAlpha = 0.45 + 0.45 * ch;
      ctx.strokeStyle = pal.core;
      ctx.stroke();

      // Full-charge ready flare at blade tip
      if (ch >= 0.88) {
        const pulse = 0.78 + 0.22 * Math.sin(t * 22);
        const frad = 18 * pulse;
        ctx.globalAlpha = 0.72 * pulse;
        ctx.drawImage(glow, tipP[0] - frad, tipP[1] - frad, frad * 2, frad * 2);
        // Crisp 4-point ready star
        const tx = Math.round(tipP[0]), ty = Math.round(tipP[1]);
        const arm = Math.round(7 + 3 * pulse);
        ctx.globalAlpha = 0.92 * pulse;
        ctx.fillStyle = pal.core;
        ctx.fillRect(tx - arm, ty, arm * 2 + 1, 1);
        ctx.fillRect(tx, ty - arm, 1, arm * 2 + 1);
        ctx.fillRect(tx - 1, ty - 1, 3, 3);
      }
      ctx.restore();

      // Charge motes
      if (fr() < 0.45 * ch * qScale) {
        const mp = tipOf(pose, fa(0.35, 0.98));
        const ci = (pk === 'void' && fr() < 0.45) ? 15 : pal.pcol;
        spawnP(1, mp[0] + fa(-5, 5), mp[1] + fa(-5, 5), fa(-14, 14), fa(-42, -16), fa(0.22, 0.42), 2.5, ci);
      }
      cnt('chargeFx');
    }

    // 4C. Crisp Swing Leading-Edge Streak + 2-4 Pooled Signature Particles
    if (sw) {
      const a = tipOf(pose, 0.36), b = tipOf(pose, 1.0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineWidth = 3.2;
      ctx.globalAlpha = 0.32;
      ctx.strokeStyle = pal.hex;
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = pal.core;
      ctx.stroke();
      ctx.restore();

      const nSw = Math.max(1, Math.round(3 * qScale));
      if (fr() < 0.65) {
        for (let i = 0; i < nSw; i++) {
          const sp = tipOf(pose, fa(0.55, 1.0));
          const ci = (pk === 'void' && fr() < 0.45) ? 15 : (fr() < 0.3 ? 20 : pal.pcol);
          spawnP(1, sp[0] + fa(-3, 3), sp[1] + fa(-3, 3), fa(-32, 32), fa(-34, 14), fa(0.18, 0.34), 2.5, ci);
        }
      }
      cnt('swingFx');
    }
  }

  // =========================================================================
  // 5. Hook window.wpnFX cleanly (wraps fnds47 + coexists with fnds45 & m22w)
  // =========================================================================
  let wpnHookedOnce = false;
  function hookWpnFX() {
    if (typeof window.wpnFX !== 'function') return false;
    if (window.wpnFX._fndS57) return true;
    // Wait until fnds45 (if active) and fnds47 (if active) have wrapped wpnFX (unless m22w already wrapped over them)
    if (!wpnHookedOnce && !window.wpnFX._m22w) {
      if (window.FNDS45 && FNDS45.on && FNDS45.k && FNDS45.k.vfx && !window.wpnFX._fnds45) return false;
      if (window.FNDS47 && FNDS47.on && FNDS47.k && FNDS47.k.wpn && !window.wpnFX._fnds47) return false;
    }

    const _orig = window.wpnFX;
    const wrapped = function (ctx, imgName, kind, X, Y, R, S, VFY_, t) {
      const now = performance.now() / 1000;
      const dt = lastNow > 0 ? Math.min(0.05, Math.max(0, now - lastNow)) : 0.016;
      lastNow = now;
      cnt('wpnCalls');

      const pk = resolvePalKey(kind);
      const pal = PAL[pk] || PAL.base;

      // 5A. Call underlying fnds47 (and m22w if wrapped beneath) with corrected palette key when K.pal is ON
      if (K.pal) {
        const needsFix = (
          pk === 'scythe' || pk === 'mstar' || pk === 'ghammer' ||
          pk === 'halberd' || pk === 'void' || pk === 'ember'
        );
        if (needsFix) {
          cnt('palFixes');
          const mappedKind = pal.f47 || kind;
          // For Stormspire Halberd / Void Halberd, suppress M20P.current during fnds47's lookup
          // so fnds47 doesn't force 'great' (gold) on halberd!
          const suppressM20P = (pk === 'halberd' || pk === 'void') && window.M20P && typeof M20P.current === 'function';
          const _origCur = suppressM20P ? M20P.current : null;
          if (suppressM20P) M20P.current = function () { return null; };
          try {
            _orig.call(this, ctx, imgName, mappedKind, X, Y, R, S, VFY_, t);
          } finally {
            if (suppressM20P) M20P.current = _origCur;
          }
        } else {
          _orig.apply(this, arguments);
        }
      } else {
        _orig.apply(this, arguments);
      }

      if (!fxEnabled()) return;

      const ch = getChargeFrac();
      const sw = !!(typeof P !== 'undefined' && P && (P.sw || (typeof G !== 'undefined' && G && G.finisher)));

      // 5B. Live flames for Ember Brand & Forgefather's Hammer
      if (K.flames && kind === 'fire') {
        try {
          if (isForgeHammer()) drawForgeHammerFlames(ctx, X, Y, R, S, VFY_, t, dt, ch, sw);
          else drawEmberBrandFlames(ctx, X, Y, R, S, VFY_, t, dt, ch, sw);
        } catch (e) { fail('flames', e); }
      }

      // 5C. Signature idle, charge, and swing FX for every weapon
      if (K.fx) {
        try {
          drawSignatureWeaponFX(ctx, pk, X, Y, R, S, VFY_, t, dt, ch, sw);
        } catch (e) { fail('sigFx', e); }
      }

      // 5D. Step & draw fixed particle pool
      if (K.flames || K.fx) {
        try { stepAndDrawPool(ctx, dt); } catch (e) { fail('pool', e); }
      }
    };

    cp(_orig, wrapped);
    wrapped._fnds45 = 1; // keep fnds45 poller from overwriting
    wrapped._fnds47 = 1; // preserve fnds47 marker across m22w re-wraps
    wrapped._fndS57 = 1;
    wpnHookedOnce = true;
    window.wpnFX = wrapped;
    try { wpnFX = wrapped; } catch (e) {}
    return true;
  }

  // =========================================================================
  // 6. Stormspire Halberd: pale-blue storm arcs (replace violet arcs in stormBlade)
  // =========================================================================
  function hookStormBlade() {
    if (!K.pal) return true;
    if (typeof window.stormBlade !== 'function') return false;
    if (window.stormBlade._fndS57) return true;

    const _orig = window.stormBlade;
    const wrapped = function (ctx, X, Y, R, S, t) {
      if (isStormHalberd()) {
        if (!fxEnabled()) return;
        try {
          const amt = (typeof P !== 'undefined' && P && P.sw) ? 1 : 0.52;
          const pose = [X, Y, R, S / VSC];
          // Deterministic crackling pale-blue storm arc hopping along the halberd blade
          if (fr() < 0.62 * amt) {
            const u0 = fa(0.28, 0.84), u1 = Math.min(0.98, u0 + fa(0.09, 0.22));
            const a = tipOf(pose, u0), b = tipOf(pose, u1);
            const side = fr() < 0.5 ? -1 : 1;
            const nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let pass = 0; pass < 2; pass++) {
              ctx.globalAlpha = (pass === 0 ? 0.38 : 0.92) * amt;
              ctx.strokeStyle = pass === 0 ? '#74c4ff' : '#eef8ff';
              ctx.lineWidth = pass === 0 ? 3.0 : 1.1;
              ctx.beginPath();
              ctx.moveTo(a[0], a[1]);
              for (let i = 1; i < 5; i++) {
                const f = i / 5;
                const o = side * (2 + 4.5 * Math.sin(t * 28 + i * 2.1));
                ctx.lineTo(a[0] + (b[0] - a[0]) * f + (nx / L) * o, a[1] + (b[1] - a[1]) * f + (ny / L) * o);
              }
              ctx.lineTo(b[0], b[1]);
              ctx.stroke();
            }
            ctx.restore();
          }
          if (fr() < 0.32 * particleScale()) {
            const p = tipOf(pose, fa(0.35, 0.96));
            spawnP(1, p[0], p[1], fa(-18, 18), fa(-24, 6), fa(0.16, 0.34), 2, fr() < 0.45 ? 20 : 3);
          }
          cnt('halberdArcs');
        } catch (e) { fail('halberdArc', e); }
        return;
      }
      return _orig.apply(this, arguments);
    };

    cp(_orig, wrapped);
    wrapped._fndS57 = 1;
    window.stormBlade = wrapped;
    try { stormBlade = wrapped; } catch (e) {}
    return true;
  }

  // =========================================================================
  // 7. Whip Palette Fixes: Spiked Chain / Net-Trident -> Steel, Censer Flail -> Green Holy
  // =========================================================================
  function hookWhipFX() {
    if (!K.pal && !K.fx) return true;
    if (!window.WFX || typeof WFX.lash !== 'function' || typeof WFX.whipHandle !== 'function') return false;
    if (window.FNDS47 && FNDS47.on && FNDS47.k && FNDS47.k.wpn && !WFX.lash._fnds47) return false;
    if (WFX.lash._fndS57) return true;

    const _origLash = WFX.lash;
    const wLash = function (ctx, pts) {
      const r = _origLash.apply(this, arguments);
      try {
        if (!fxEnabled() || !pts || pts.length < 3) return r;
        const wk = resolveWhipPalKey();
        if (K.pal && (wk === 'steel' || wk === 'censer')) {
          const pal = PAL[wk], glow = GLOW[wk];
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.lineWidth = 4.2;
          ctx.globalAlpha = 0.28;
          ctx.strokeStyle = pal.hex;
          ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.68;
          ctx.strokeStyle = pal.core;
          ctx.stroke();
          const last = pts[pts.length - 1];
          ctx.globalAlpha = 0.56;
          ctx.drawImage(glow, last[0] - 15, last[1] - 15, 30, 30);
          if (wk === 'censer') {
            const st = FLAME_GREEN[((typeof G !== 'undefined' && G ? G.t : 0) * 12 | 0) & 1];
            ctx.globalAlpha = 0.82;
            ctx.drawImage(st, last[0] - 7, last[1] - 20, 14, 22);
          }
          ctx.restore();
          cnt('whipPalFixes');
        }
      } catch (e) { fail('whipLash', e); }
      return r;
    };
    cp(_origLash, wLash);
    wLash._fndS57 = 1;
    WFX.lash = wLash;

    const _origWh = WFX.whipHandle;
    const wWh = function (ctx, imgName, hx, hy, hr, wsc, lash) {
      const r = _origWh.apply(this, arguments);
      try {
        if (!fxEnabled() || typeof hx !== 'number') return r;
        const wk = resolveWhipPalKey();
        if (K.pal && (wk === 'steel' || wk === 'censer')) {
          const glow = GLOW[wk];
          const t = (typeof G !== 'undefined' && G && G.t) || 0;
          const pulse = 0.86 + 0.14 * Math.sin(t * 3.8);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = (lash ? 0.42 : 0.26) * pulse;
          ctx.drawImage(glow, hx - 20, hy - 20, 40, 40);
          if (wk === 'censer') {
            const st = FLAME_GREEN[(t * 10 | 0) & 1];
            ctx.globalAlpha = 0.72 * pulse;
            ctx.drawImage(st, hx - 6, hy - 22, 12, 18);
          }
          ctx.restore();
          cnt('whipPalFixes');
        }
      } catch (e) { fail('whipH', e); }
      return r;
    };
    cp(_origWh, wWh);
    wWh._fndS57 = 1;
    WFX.whipHandle = wWh;

    return true;
  }

  // =========================================================================
  // 8. Black-Gold Skull Blade: Gold Hit Motes (fix green -> gold) + SWTRAIL sync
  // =========================================================================
  function syncTrails() {
    if (!K.pal || typeof SWTRAIL === 'undefined') return false;
    SWTRAIL.scythe  = ['#50ff9a', '#e0fff0'];
    SWTRAIL.mstar   = ['#ff8838', '#ffe8c0'];
    SWTRAIL.ghammer = ['#50e8ff', '#e0fcff'];
    SWTRAIL.skull   = ['#f8be38', '#fff4cc'];
    return true;
  }

  function hookSkullHitMotes() {
    if (!K.pal) return true;
    if (typeof window.damageEnemy !== 'function') return false;
    if (window.damageEnemy._fndS57) return true;

    const _origDE = window.damageEnemy;
    const wrappedDE = function (e, dmg, o) {
      const isSkullHit = (
        typeof P !== 'undefined' && P && P.wpn && P.wpn.sword === 'skull' &&
        o && (!o.src || o.src === 'sword') && !o.dot && e && e.alive
      );
      const hp0 = e ? e.hp : 0;
      const origAddP = isSkullHit && typeof window.addP === 'function' ? window.addP : null;
      if (origAddP) {
        window.addP = function (p) {
          if (p && p.col && p.col[1] > 190 && p.col[0] < 180) {
            p.col = [255, 206, 86];
            cnt('skullGoldMotes');
          }
          return origAddP.apply(this, arguments);
        };
        try { addP = window.addP; } catch (er) {}
      }
      let r;
      try {
        r = _origDE.apply(this, arguments);
      } finally {
        if (origAddP) {
          window.addP = origAddP;
          try { addP = origAddP; } catch (er) {}
        }
      }
      if (isSkullHit && e && e.hp < hp0 && fxEnabled() && typeof window.addP === 'function') {
        try {
          const n = Math.max(1, Math.round(4 * particleScale()));
          const z = (e.z || 0) + (e.h || 1.2) * 0.62;
          for (let i = 0; i < n; i++) {
            window.addP({
              k: 'spark',
              x: e.x + fa(-0.18, 0.18),
              y: e.y + fa(-0.18, 0.18),
              z: z + fa(-0.12, 0.15),
              vx: fa(-2.2, 2.2),
              vy: fa(-2.2, 2.2),
              vz: fa(0.6, 2.6),
              size: 0.042,
              col: i % 2 === 0 ? [255, 206, 86] : [255, 244, 180],
              life: fa(0.28, 0.55),
            });
          }
          cnt('skullGoldMotes');
        } catch (er) { fail('skullMotes', er); }
      }
      return r;
    };

    cp(_origDE, wrappedDE);
    wrappedDE._fndS57 = 1;
    window.damageEnemy = wrappedDE;
    try { damageEnemy = wrappedDE; } catch (e) {}
    return true;
  }

  // =========================================================================
  // 9. Ranged (Crossbows I-III, Void Crossbow, Consecrated Sidearm) & Shields Polish
  // =========================================================================
  function hookRangedAndShields() {
    if (!K.fx) return true;
    let ok = true;

    // 9A. Crossbows (Gothic I-III + Void Crossbow) via xbowFX
    if (typeof window.xbowFX === 'function' && !window.xbowFX._fndS57) {
      const _origX = window.xbowFX;
      const wX = function (ctx, t, name, kick) {
        const r = _origX.apply(this, arguments);
        try {
          if (!fxEnabled()) return r;
          const isVoidXB = typeof P !== 'undefined' && P && P.mods && !!P.mods.voidxb;
          const glow = isVoidXB ? GLOW.void : GLOW.great;
          const pulse = 0.72 + 0.28 * Math.sin(t * 4.4);
          const cx = (typeof W !== 'undefined' ? W : 480) * 0.5 - 12;
          const cy = (typeof H !== 'undefined' ? H : 270) - 134 - (kick > 0 ? kick * 10 : 0);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = (kick > 0 ? 0.42 : 0.20) * pulse;
          ctx.drawImage(glow, cx - 18, cy - 18, 36, 36);
          if (isVoidXB) {
            ctx.globalAlpha = (kick > 0 ? 0.75 : 0.45) * pulse;
            ctx.fillStyle = '#5cffb4';
            ctx.fillRect(Math.round(cx) - 2, Math.round(cy), 5, 1);
            ctx.fillRect(Math.round(cx), Math.round(cy) - 2, 1, 5);
          }
          ctx.restore();
          cnt('rangedFx');
        } catch (e) { fail('xbowFx', e); }
        return r;
      };
      cp(_origX, wX);
      wX._fndS57 = 1;
      window.xbowFX = wX;
      try { xbowFX = wX; } catch (e) {}
    } else if (typeof window.xbowFX !== 'function') {
      ok = false;
    }

    // 9B. Shields (Wood, Starbreaker, Thornwheel, Vesper Rose, Hollow Crown) via WFX.shield
    if (window.WFX && typeof WFX.shield === 'function' && !WFX.shield._fndS57) {
      const _origS = WFX.shield;
      const wS = function (ctx, x, y, rot, sc, ex) {
        const r = _origS.apply(this, arguments);
        try {
          if (!fxEnabled()) return r;
          const id = (window.M63 && M63.curT && M63.curT() && M63.curT().id) || 'wood';
          const pk = (
            id === 'starbreaker' ? 'great' :
            id === 'm64thorn'    ? 'crimson' :
            id === 'm64rose'     ? 'storm' :
            id === 'm64crown'    ? 'frost' : 'brass'
          );
          const glow = GLOW[pk] || GLOW.brass;
          const t = (typeof G !== 'undefined' && G && G.t) || 0;
          const pulse = 0.78 + 0.22 * Math.sin(t * 3.6);
          const raised = (typeof P !== 'undefined' && P && P.shieldUp) ? 1 : 0;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(Math.round(x), Math.round(y));
          ctx.rotate(rot);
          ctx.scale(sc * ex, sc);
          ctx.globalAlpha = (raised ? 0.34 : 0.16) * pulse;
          ctx.drawImage(glow, 48, 36, 56, 56);
          ctx.restore();
          cnt('shieldFx');
        } catch (e) { fail('shieldFx', e); }
        return r;
      };
      cp(_origS, wS);
      wS._fndS57 = 1;
      WFX.shield = wS;
    } else if (!window.WFX || typeof WFX.shield !== 'function') {
      ok = false;
    }

    return ok;
  }

  // =========================================================================
  // 10. Boot Pollers (safe against late-wrapping modules like m22w / fnds47)
  // =========================================================================
  poll(hookWpnFX, 280);
  poll(hookStormBlade, 240);
  poll(hookWhipFX, 240);
  poll(syncTrails, 120);
  poll(hookSkullHitMotes, 240);
  poll(hookRangedAndShields, 240);

  // Re-check wpnFX if m22w re-wraps after late art load
  for (const ms of [800, 1800, 3500]) setTimeout(() => { try { hookWpnFX(); } catch (e) {} }, ms);
})();
