'use strict';
// fndS51a - ENEMY SWING SPRITE FIX & FULL MOVEMENT ANIMATION PASS
// Owner: "theres some missing sprites on most of the characters when they swing. make every enemy have better looking movement in everything they do. i think that will push close to a 10"
// 1. Repairs joint-separation holes, floating detached limbs/weapons, and recovery pops on all rigged swing frames (@r21*/@r24*) into cached @s51 copies (originals untouched).
// 2. Bakes tear-free, unclipped elastic-mesh swing (u1/u2/s1/s2/s3/r1), hit-recoil (h1), idle (i0/i1), and 6-frame gait/locomotion (w0..w5) frames for every unrigged / static-base / shear-only enemy & boss (all 77 EDEF types).
// 3. Adds subtle O(1) archetype-tuned secondary motion (stride weight, anticipation crouch, strike lunge snap, follow-through settle, directional hit-recoil, stagger sway) with zero per-frame allocations and zero gameplay/hitbox/AI/RNG changes.
// Switch: ?fndS51=0 -> nothing hooks or bakes; exactly fndS50a.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS51');
  const M = window.FNDS51 = {
    v: 'fndS51a', on: !off,
    k: { repair: !off && !z('fndS51repair'), elastic: !off && !z('fndS51elastic'), motion: !off && !z('fndS51motion'), smear: !off && !z('fndS51smear') },
    n: {}, err: [], repaired: {}, elastic: {}, ms: 0, q: 0
  };
  M.st = () => ({
    v: M.v, on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n),
    err: M.err.slice(), repairedCount: Object.keys(M.repaired).length,
    elasticCount: Object.keys(M.elastic).length, ms: Math.round(M.ms), q: JOBQ.length
  });
  const JOBQ = [], QSET = new Set();
  M.evictSpr = function (nm) {
    delete M.elastic[nm];
    QSET.delete('el:' + nm);
    const pfx = nm + '@';
    for (const rk in M.repaired) {
      if (rk.startsWith(pfx)) { delete M.repaired[rk]; QSET.delete('rp:' + rk); }
    }
  };
  if (off) return;

  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 16) M.err.push(w + ': ' + String(e && e.message || e)); };
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // ---- Archetype classification for all 77 EDEF types ----
  const ARCH_CACHE = {};
  function archOf(type, d) {
    if (ARCH_CACHE[type]) return ARCH_CACHE[type];
    const t = String(type || '').toLowerCase();
    let a = 'biped';
    if (/ghost|voidshade|wisp|wraith|spirit|phantom|shade/.test(t) || (d && d.mat === 'ecto')) a = 'float';
    else if ((d && d.fly) || /bat|imp|gargoyle|crow|murder|matriarch/.test(t)) a = 'fly';
    else if (/spider|brood/.test(t)) a = 'spider';
    else if (/hellhound|cerberax|alphawolf|werewolf|hound|leaper|stalker/.test(t)) a = 'beast';
    else if (/colossus|minotaur|assembler|forgefather|bastion|ferrum|cistern|roofer/.test(t)) a = 'heavy';
    else if (/zombie|ghoul|thrall|drowned|gravedigger|slag|leech/.test(t)) a = 'shamble';
    else if (/witch|lich|acolyte|cantor|abbess|herald|horologist|soulwright|osssaint|boghag|vigil|penance|knell|wclone|phyl/.test(t)) a = 'caster';
    else if ((d && d.ranged) || /arbalest|hurler|huntmaster|bellringer/.test(t)) a = 'ranged';
    else a = 'biped';
    ARCH_CACHE[type] = a;
    return a;
  }

  // ---- Scale cache for O(1) texture size & ground-anchor lookup ----
  const SC = Object.create(null); // texName -> [sx, sy, dz]
  function knownScale(e, texName) {
    const c = SC[texName]; if (c) return c;
    const nm = e && e.d && e.d.spr;
    if (!nm) return null;
    if (texName === nm) return (SC[texName] = [1, 1, 0]);
    const sets = [
      window.FNDI && FNDI.frames && FNDI.frames[nm],
      window.FNDF6 && FNDF6.frames && FNDF6.frames[nm],
      window.FNDM7 && FNDM7.frames && FNDM7.frames[nm],
      window.FNDM8 && FNDM8.frames && FNDM8.frames[nm]
    ];
    for (const S of sets) {
      if (!S) continue;
      for (const k in S) {
        const f = S[k];
        if (f && f.n) SC[f.n] = [f.sx || 1, f.sy || 1, f.dz || 0];
      }
    }
    if (SC[texName]) return SC[texName];
    if (texName.indexOf(nm + '@a20s') === 0) {
      const I = window.FNDI && FNDI.frames && FNDI.frames[nm];
      const f = I && (I.a2L || I.a2R);
      if (f) return (SC[texName] = [f.sx || 1, f.sy || 1, 0]);
    }
    // fallback: derive directly from Engine.tex pixel dimensions vs base sprite
    const bt = typeof Engine !== 'undefined' && Engine.tex && Engine.tex[nm];
    const ct = typeof Engine !== 'undefined' && Engine.tex && Engine.tex[texName];
    if (bt && ct && bt.w > 0 && bt.h > 0 && ct.w > 0 && ct.h > 0) {
      return (SC[texName] = [ct.w / bt.w, ct.h / bt.h, 0]);
    }
    return null;
  }

  // ---- LAYER A: Connected-component joint-bridging + pin-hole fill + strike smear for @r21*/@r24* frames ----
  function addSmear(out, W, H, dir, strength) {
    if (!M.k.smear) return;
    let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if ((out[row + x] >>> 24) > 24) {
          if (y < top) top = y; if (y > bot) bot = y;
          if (x < l) l = x; if (x > r) r = x;
        }
      }
    }
    if (bot <= top) return;
    const midY = top + ((bot - top) * 0.64) | 0;
    const headBot = top + ((bot - top) * 0.28) | 0;
    const midX = (l + r) * 0.5, headHalf = (r - l) * 0.20;
    const maxLen = Math.max(4, Math.min(14, Math.round((r - l) * 0.13 * strength)));
    const src = new Uint32Array(out);
    for (let y = top; y < midY; y++) {
      const wy = 1 - ((y - top) / Math.max(1, midY - top)) * 0.45;
      const len = Math.max(2, Math.round(maxLen * wy));
      const brow = (y & 3) * 4;
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if ((src[row + x] >>> 24) > 24) continue;
        if (y < headBot && Math.abs(x - midX) < headHalf) continue;
        for (let k = 1; k <= len; k++) {
          const sx = x - dir * k;
          if (sx < 0 || sx >= W) break;
          const p = src[row + sx];
          if ((p >>> 24) <= 24) continue;
          const R = p & 255, G = (p >> 8) & 255, B = (p >> 16) & 255;
          const lum = (R * 3 + G * 6 + B) / 2550;
          const prob = (0.58 + 0.25 * lum) * (1 - k / (len + 1));
          if (BAYER4[brow + (x & 3)] / 16 < prob) {
            // slightly brighter crisp kinetic accent, still grounded in sprite's own colors
            const nr = Math.min(255, (R + 28) | 0);
            const ng = Math.min(255, (G + 26) | 0);
            const nb = Math.min(255, (B + 28) | 0);
            out[row + x] = 0xff000000 | (nb << 16) | (ng << 8) | nr;
          }
          break;
        }
      }
    }
  }

  function repairRigFrame(texName, isStrike, smearDir) {
    if (M.repaired[texName]) return M.repaired[texName];
    if (typeof Engine === 'undefined' || !Engine.tex) return null;
    const src = Engine.tex[texName];
    if (!src || !src.d || src.w < 4 || src.h < 4) return null;
    const t0 = performance.now();
    const W = src.w, H = src.h, N = W * H;
    const out = new Uint32Array(src.d);

    // 1. Connected-component labeling (4-connected opaque pixels)
    const comp = new Int32Array(N);
    const qx = new Int32Array(N), qy = new Int32Array(N);
    const sizes = [0];
    let cid = 0, mainId = 0, mainSize = 0;

    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        if (comp[idx] !== 0 || (out[idx] >>> 24) <= 24) continue;
        cid++;
        let head = 0, tail = 0;
        qx[tail] = x; qy[tail] = y; tail++;
        comp[idx] = cid;
        while (head < tail) {
          const cx = qx[head], cy = qy[head]; head++;
          if (cx > 0) { const ni = cy * W + cx - 1; if (comp[ni] === 0 && (out[ni] >>> 24) > 24) { comp[ni] = cid; qx[tail] = cx - 1; qy[tail] = cy; tail++; } }
          if (cx + 1 < W) { const ni = cy * W + cx + 1; if (comp[ni] === 0 && (out[ni] >>> 24) > 24) { comp[ni] = cid; qx[tail] = cx + 1; qy[tail] = cy; tail++; } }
          if (cy > 0) { const ni = (cy - 1) * W + cx; if (comp[ni] === 0 && (out[ni] >>> 24) > 24) { comp[ni] = cid; qx[tail] = cx; qy[tail] = cy - 1; tail++; } }
          if (cy + 1 < H) { const ni = (cy + 1) * W + cx; if (comp[ni] === 0 && (out[ni] >>> 24) > 24) { comp[ni] = cid; qx[tail] = cx; qy[tail] = cy + 1; tail++; } }
        }
        sizes.push(tail);
        if (tail > mainSize) { mainSize = tail; mainId = cid; }
      }
    }

    // 2. Bridge any detached limb/weapon component (>= 5 px) back to the main body
    if (cid > 1 && mainId > 0) {
      // Collect boundary pixels of main component for fast nearest-neighbor search
      const mainBx = [], mainBy = [];
      for (let y = 0; y < H; y++) {
        const row = y * W;
        for (let x = 0; x < W; x++) {
          if (comp[row + x] !== mainId) continue;
          if (x === 0 || x + 1 === W || y === 0 || y + 1 === H ||
              comp[row + x - 1] !== mainId || comp[row + x + 1] !== mainId ||
              comp[row - W + x] !== mainId || comp[row + W + x] !== mainId) {
            mainBx.push(x); mainBy.push(y);
          }
        }
      }
      const maxDist2 = Math.pow(Math.min(28, Math.max(12, Math.round(Math.max(W, H) * 0.24))), 2);
      const mLen = mainBx.length;
      const mStep = mLen > 320 ? 2 : 1;

      for (let id = 1; id <= cid; id++) {
        if (id === mainId || sizes[id] < 5) continue;
        // Collect boundary pixels of detached component
        let bestD2 = maxDist2 + 1, ax = 0, ay = 0, bx = 0, by = 0;
        const cBx = [], cBy = [];
        for (let y = 0; y < H; y++) {
          const row = y * W;
          for (let x = 0; x < W; x++) {
            if (comp[row + x] !== id) continue;
            if (x === 0 || x + 1 === W || y === 0 || y + 1 === H ||
                comp[row + x - 1] !== id || comp[row + x + 1] !== id ||
                comp[row - W + x] !== id || comp[row + W + x] !== id) {
              cBx.push(x); cBy.push(y);
            }
          }
        }
        const cStep = cBx.length > 160 ? 2 : 1;
        for (let i = 0; i < cBx.length; i += cStep) {
          const x1 = cBx[i], y1 = cBy[i];
          for (let j = 0; j < mLen; j += mStep) {
            const dx = x1 - mainBx[j], dy = y1 - mainBy[j];
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) { bestD2 = d2; ax = x1; ay = y1; bx = mainBx[j]; by = mainBy[j]; }
          }
        }
        if (bestD2 <= maxDist2 && bestD2 > 1) {
          const dist = Math.sqrt(bestD2);
          const steps = Math.max(2, Math.ceil(dist * 1.5));
          const colA = out[ay * W + ax], colB = out[by * W + bx];
          // dark outline color from darkest of the two endpoints
          const rA = colA & 255, gA = (colA >> 8) & 255, bA = (colA >> 16) & 255;
          const rB = colB & 255, gB = (colB >> 8) & 255, bB = (colB >> 16) & 255;
          const edgeCol = 0xff000000 | (((Math.min(bA, bB) * 0.45) | 0) << 16) | (((Math.min(gA, gB) * 0.45) | 0) << 8) | ((Math.min(rA, rB) * 0.45) | 0);
          const rad = sizes[id] > 45 ? 2 : 1;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const px = Math.round(ax + (bx - ax) * t);
            const py = Math.round(ay + (by - ay) * t);
            const fillCol = t < 0.5 ? colA : colB;
            for (let oy = -rad; oy <= rad; oy++) {
              const yy = py + oy; if (yy < 0 || yy >= H) continue;
              for (let ox = -rad; ox <= rad; ox++) {
                const xx = px + ox; if (xx < 0 || xx >= W) continue;
                const rr = ox * ox + oy * oy;
                if (rr > rad * rad + 1) continue;
                const oi = yy * W + xx;
                if ((out[oi] >>> 24) > 24) continue;
                out[oi] = (rr >= rad * rad && rad > 1) ? edgeCol : fillCol;
              }
            }
          }
        }
      }
    }

    // 3. Close 1px pin-holes inside the silhouette
    const snap = new Uint32Array(out);
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let x = 1; x < W - 1; x++) {
        const idx = row + x;
        if ((snap[idx] >>> 24) > 24) continue;
        let c = 0, pick = 0;
        const n1 = snap[idx - 1], n2 = snap[idx + 1], n3 = snap[idx - W], n4 = snap[idx + W];
        if ((n1 >>> 24) > 24) { c++; pick = n1; }
        if ((n2 >>> 24) > 24) { c++; pick = n2; }
        if ((n3 >>> 24) > 24) { c++; pick = n3; }
        if ((n4 >>> 24) > 24) { c++; pick = n4; }
        if (c >= 3) out[idx] = pick;
      }
    }

    // 4. Add crisp motion-smear accent on peak strike frames
    if (isStrike) addSmear(out, W, H, smearDir || 1, 1.0);

    const outName = texName + '@s51';
    Engine.tex[outName] = { w: W, h: H, d: out };
    M.repaired[texName] = outName;
    M.ms += performance.now() - t0;
    cnt('repaired');
    return outName;
  }

  M._repairRig = repairRigFrame;
  // ---- LAYER B: Tear-free Elastic-Mesh Frame Baker for ALL Unrigged / Static-Base / Shear-Only Enemies ----
  function analyzeSprite(tex) {
    const W = tex.w, H = tex.h, d = tex.d;
    let top = H, bot = -1, l = W, r = -1;
    let sx = 0, n = 0;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if ((d[row + x] >>> 24) > 24) {
          if (y < top) top = y; if (y > bot) bot = y;
          if (x < l) l = x; if (x > r) r = x;
          sx += x; n++;
        }
      }
    }
    if (bot < top) return null;
    const bh = Math.max(1, bot - top), bw = Math.max(1, r - l);
    const cx = n ? sx / n : (l + r) * 0.5;
    // detect heavier side in upper body (weapon side)
    let mL = 0, mR = 0;
    const yMid = top + bh * 0.58;
    for (let y = top; y <= yMid; y++) {
      const row = y * W;
      for (let x = l; x <= r; x++) {
        if ((d[row + x] >>> 24) > 24) {
          if (x < cx) mL++; else mR++;
        }
      }
    }
    const wSide = mR >= mL ? 1 : -1;
    return { W, H, top, bot, l, r, bh, bw, cx, hip: top + bh * 0.58, shld: top + bh * 0.30, wSide };
  }

  // Smooth inverse-mapping elastic warper (nearest pixel, zero tearing, zero blending!)
  function warpElastic(tex, A, padX, padT, padB, fn, smearDir) {
    const fw = A.W + padX * 2, fh = A.H + padT + padB;
    const out = new Uint32Array(fw * fh);
    const sd = tex.d, W = A.W, H = A.H;
    const p = { x: 0, y: 0 };
    for (let Y = 0; Y < fh; Y++) {
      const row = Y * fw;
      const py0 = Y - padT;
      for (let X = 0; X < fw; X++) {
        p.x = X - padX; p.y = py0;
        fn(p);
        const sx = Math.round(p.x), sy = Math.round(p.y);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        const pix = sd[sy * W + sx];
        if ((pix >>> 24) > 24) out[row + X] = pix;
      }
    }
    if (smearDir) addSmear(out, fw, fh, smearDir, 1.05);
    return { w: fw, h: fh, d: out, sx: fw / W, sy: fh / H, dz: padB / H };
  }

  function buildElasticSet(type, d) {
    if (!d || !d.spr) return null;
    const nm = d.spr;
    if (M.elastic[nm]) return M.elastic[nm];
    if (typeof Engine === 'undefined' || !Engine.tex) return null;
    const tex = Engine.tex[nm];
    if (!tex || !tex.d || tex.w < 4 || tex.h < 4) return null;
    const A = analyzeSprite(tex);
    if (!A) return null;

    const t0 = performance.now();
    const arch = archOf(type, d);
    const padX = Math.max(8, Math.round(A.W * 0.22));
    const padT = Math.max(6, Math.round(A.H * 0.16));
    const padB = (arch === 'fly' || arch === 'float') ? Math.max(4, Math.round(A.H * 0.08)) : 0;
    const F = {};
    const put = (key, fn, smearDir) => {
      const r = warpElastic(tex, A, padX, padT, padB, fn, smearDir);
      const name = nm + '@s51_' + key;
      Engine.tex[name] = { w: r.w, h: r.h, d: r.d };
      SC[name] = [r.sx, r.sy, r.dz];
      F[key] = { n: name, sx: r.sx, sy: r.sy, dz: r.dz };
    };

    const bh = A.bh, bw = A.bw, cx = A.cx, hip = A.hip, top = A.top, bot = A.bot, ws = A.wSide;
    const invBH = 1 / bh, invBW = 1 / bw;

    // Helper: smooth upper/lower/wing/arm masks
    const upM = y => 1 - ss(hip - bh * 0.08, hip + bh * 0.08, y);
    const loM = y => ss(hip - bh * 0.06, hip + bh * 0.10, y);
    const armM = (x, y, side) => {
      const dy = upM(y) * ss(top + bh * 0.05, top + bh * 0.24, y);
      const dx = side > 0 ? ss(cx + bw * 0.06, cx + bw * 0.26, x) : 1 - ss(cx - bw * 0.26, cx - bw * 0.06, x);
      return dy * dx;
    };

    // --- 1. IDLE (i0, i1) ---
    put('i0', p => {
      const u = upM(p.y);
      p.y += u * bh * 0.012;
      p.x = cx + (p.x - cx) * (1 - 0.01 * u);
    });
    put('i1', p => {
      const u = upM(p.y);
      p.y -= u * bh * 0.018;
      p.x = cx + (p.x - cx) * (1 + 0.014 * u);
    });

    // --- 2. LOCOMOTION / WALK (w0..w5, 6 smooth phases) ---
    for (let i = 0; i < 6; i++) {
      const ph = (i / 6) * TAU;
      const s = Math.sin(ph), c = Math.cos(ph);
      const liftL = Math.max(0, s), liftR = Math.max(0, -s);
      put('w' + i, p => {
        const x = p.x, y = p.y;
        const u = upM(y), lo = loM(y);
        if (arch === 'fly') {
          const dd = Math.abs(x - cx) - bw * 0.14;
          if (dd > 0) {
            const wd = Math.min(1.3, dd / Math.max(1, bw * 0.36));
            p.y += s * bh * 0.18 * wd * wd;
            p.x += Math.sign(x - cx) * Math.abs(s) * bw * 0.04 * wd;
          }
          p.y -= c * bh * 0.04;
        } else if (arch === 'float') {
          const ny = clamp((y - top) * invBH, 0, 1);
          p.x -= Math.sin(ph + ny * 3.8) * bw * 0.08 * ny;
          p.y -= s * bh * 0.035;
        } else if (arch === 'spider') {
          const dd = Math.abs(x - cx) - bw * 0.16;
          if (dd > 0) {
            const wd = Math.min(1.2, dd / Math.max(1, bw * 0.34));
            const side = x < cx ? -1 : 1;
            const wave = Math.sin(ph + side * 1.4 + (y - top) * invBH * 5.0);
            p.y += wave * bh * 0.065 * wd;
            p.x -= wave * bw * 0.03 * wd;
          }
          p.y -= Math.abs(s) * bh * 0.025;
        } else if (arch === 'beast') {
          // Bounding quadruped stride
          const fr = 1 - ss(cx - bw * 0.08, cx + bw * 0.08, x);
          const lt = clamp((y - hip) / Math.max(1, bot - hip), 0, 1);
          p.x -= lo * ((fr * s - (1 - fr) * s) * bw * 0.095 * lt);
          p.y += lo * (fr * liftL + (1 - fr) * liftR) * bh * 0.07 * lt;
          p.y -= Math.abs(c) * bh * 0.032 * u;
          p.x -= s * bw * 0.03 * u;
        } else {
          // Biped / heavy / shamble / caster / ranged grounded stride
          const isShamble = arch === 'shamble', isHeavy = arch === 'heavy', isCaster = arch === 'caster';
          const strideX = bw * (isHeavy ? 0.055 : isCaster ? 0.038 : isShamble ? 0.075 : 0.068);
          const liftH = bh * (isHeavy ? 0.055 : isCaster ? 0.028 : isShamble ? 0.048 : 0.065);
          const bobH = bh * (isHeavy ? 0.036 : isCaster ? 0.018 : 0.028);
          const lt = clamp((y - hip) / Math.max(1, bot - hip), 0, 1);
          const isL = 1 - ss(cx - 2, cx + 2, x), isR = 1 - isL;
          // Alternating leg lift & stride
          p.y += lo * (isL * liftL + isR * liftR) * liftH * lt;
          p.x -= lo * ((isL * s - isR * s) * strideX * lt);
          // Pelvis bob (2x per cycle) + hip sway
          const bob = Math.abs(s) * bobH;
          p.y += u * bob;
          p.x -= u * s * bw * (isShamble ? 0.055 : 0.026);
          // Counter-swinging arms
          const aL = armM(x, y, -1), aR = armM(x, y, 1);
          p.y -= (aL * (-s) + aR * s) * bh * 0.038;
          p.x -= (aL * (-s) - aR * s) * bw * 0.028;
          // Shambler head loll / heavy stomp tilt
          if (isShamble) p.x -= u * (1 - clamp((y - top) / Math.max(1, hip - top), 0, 1)) * bw * 0.05 * c;
        }
      });
    }

    // --- 3. WINDUP / TELEGRAPH (u1: coil start, u2: peak raised weapon/claw/wings) ---
    for (const [key, k] of [['u1', 0.55], ['u2', 1.0]]) {
      put(key, p => {
        const x = p.x, y = p.y;
        const u = upM(y), lo = loM(y);
        if (arch === 'fly') {
          const dd = Math.abs(x - cx) - bw * 0.14;
          if (dd > 0) {
            const wd = Math.min(1.3, dd / Math.max(1, bw * 0.36));
            p.y += bh * 0.24 * k * wd * wd; // wings flare high up
          }
          p.y += bh * 0.05 * k; // body rises
          p.x += ws * bw * 0.06 * k * u;
        } else if (arch === 'float') {
          const ny = clamp((y - top) * invBH, 0, 1);
          p.y += bh * 0.06 * k * (1 - ny); // swell upward
          p.x += ws * bw * 0.08 * k * (1 - ny);
          const aW = armM(x, y, ws) + armM(x, y, -ws);
          p.y += aW * bh * 0.13 * k; // both hands raise
        } else if (arch === 'spider') {
          p.y += u * bh * 0.08 * k; // rear up
          const dd = Math.abs(x - cx) - bw * 0.16;
          if (dd > 0) p.y += bh * 0.10 * k * Math.min(1, dd / Math.max(1, bw * 0.34));
        } else if (arch === 'beast') {
          // Coil back low, gather haunches
          p.x += ws * bw * 0.11 * k * u;
          p.y -= u * bh * 0.05 * k; // crouch down
          p.x = cx + (p.x - cx) * (1 + 0.05 * k * lo);
        } else {
          // Biped / heavy / shamble / caster / ranged:
          // Lean torso back, brace legs wide, raise weapon arm high!
          const yt = clamp((hip - y) / Math.max(1, hip - top), 0, 1);
          p.x += ws * bw * 0.11 * k * yt; // lean torso away from strike direction
          p.y += u * bh * 0.045 * k;      // rise/draw back
          const aW = armM(x, y, ws), aO = armM(x, y, -ws);
          // Raise weapon arm high & pull back
          p.y += aW * bh * 0.18 * k;
          p.x += ws * aW * bw * 0.10 * k;
          // Off-hand braces forward/up
          p.y += aO * bh * 0.06 * k;
          // Wide grounded stance
          p.x -= lo * Math.sign(x - cx) * bw * 0.045 * k * clamp((y - hip) / Math.max(1, bot - hip), 0, 1);
        }
      });
    }

    // --- 4. STRIKE / SWING (s1: explosive snap, s2: peak impact arc, s3: deep follow-through) ---
    for (const [key, k, sm] of [['s1', 0.78, ws], ['s2', 1.0, ws], ['s3', 0.85, 0]]) {
      put(key, p => {
        const x = p.x, y = p.y;
        const u = upM(y), lo = loM(y);
        if (arch === 'fly') {
          const dd = Math.abs(x - cx) - bw * 0.14;
          if (dd > 0) {
            const wd = Math.min(1.3, dd / Math.max(1, bw * 0.36));
            p.y -= bh * 0.20 * k * wd * wd; // wings slam down
          }
          p.y -= bh * 0.06 * k;
          p.x -= ws * bw * 0.10 * k * u;
        } else if (arch === 'float') {
          const ny = clamp((y - top) * invBH, 0, 1);
          p.x -= ws * bw * 0.14 * k * (1 - ny * 0.5);
          p.y -= bh * 0.04 * k;
          const aW = armM(x, y, ws) + armM(x, y, -ws);
          p.y -= aW * bh * 0.10 * k;
        } else if (arch === 'spider') {
          p.y -= u * bh * 0.09 * k; // lunge forward/down
          p.x -= ws * bw * 0.08 * k * u;
          const dd = Math.abs(x - cx) - bw * 0.16;
          if (dd > 0) p.y -= bh * 0.08 * k * Math.min(1, dd / Math.max(1, bw * 0.34));
        } else if (arch === 'beast') {
          // Explosive forward pounce/bite
          p.x -= ws * bw * 0.16 * k * u;
          p.y -= u * bh * 0.03 * k;
          const lt = clamp((y - hip) / Math.max(1, bot - hip), 0, 1);
          p.x += ws * lo * bw * 0.09 * k * lt;
        } else {
          // Full forward swing & shoulder drive across the body!
          const yt = clamp((hip - y) / Math.max(1, hip - top), 0, 1);
          const torsoCurve = Math.min(yt, 0.72);
          p.x -= ws * bw * 0.11 * k * torsoCurve; // lunge torso forward without stretching skull
          p.y -= u * bh * 0.04 * k;       // drop weight into the blow
          const aW = armM(x, y, ws), aO = armM(x, y, -ws);
          // Weapon arm whips downward and across!
          p.y -= aW * bh * (key === 's3' ? 0.16 : 0.11) * k;
          p.x -= ws * aW * bw * (key === 's3' ? 0.16 : 0.12) * k;
          // Off-hand counter-rotates back
          p.x += ws * aO * bw * 0.06 * k;
          // Stance widens to absorb impact
          p.x -= lo * Math.sign(x - cx) * bw * 0.065 * k * clamp((y - hip) / Math.max(1, bot - hip), 0, 1);
        }
      }, sm);
    }

    // --- 5. RECOVER (r1: overextended follow-through slump / punish window) ---
    put('r1', p => {
      const x = p.x, y = p.y;
      const u = upM(y), lo = loM(y);
      const yt = clamp((hip - y) / Math.max(1, hip - top), 0, 1);
      p.x -= ws * bw * 0.08 * yt;
      p.y -= u * bh * 0.045; // slumped forward
      const aW = armM(x, y, ws);
      p.y -= aW * bh * 0.08;
      p.x -= lo * Math.sign(x - cx) * bw * 0.03 * clamp((y - hip) / Math.max(1, bot - hip), 0, 1);
    });

    // --- 6. HIT-RECOIL (h1: snapped back on impact) ---
    put('h1', p => {
      const x = p.x, y = p.y;
      const u = upM(y);
      const yt = clamp((hip - y) / Math.max(1, hip - top), 0, 1);
      p.x += ws * bw * 0.13 * yt;
      p.y -= u * bh * 0.04;
      p.x = cx + (p.x - cx) * (1 + 0.04 * u);
    });

    M.elastic[nm] = F;
    M.ms += performance.now() - t0;
    cnt('elasticBuilt');
    return F;
  }

  // ---- Background slice queue so gameplay FPS never stutters ----
  let pumpId = 0;
  function enqueue(job) {
    if (QSET.has(job.id)) return;
    QSET.add(job.id);
    JOBQ.push(job);
    if (!pumpId) pumpId = setTimeout(pump, 16);
  }
  function pump() {
    pumpId = 0;
    const budget = 6; // max 6 ms per tick
    const t0 = performance.now();
    while (JOBQ.length && (performance.now() - t0) < budget) {
      const job = JOBQ.shift();
      QSET.delete(job.id);
      try {
        if (job.kind === 'repair') repairRigFrame(job.tex, job.isStrike, job.dir);
        else if (job.kind === 'elastic') buildElasticSet(job.type, job.d);
      } catch (er) { fail('pump', er); }
    }
    if (JOBQ.length) pumpId = setTimeout(pump, 16);
  }

  // Expose synchronous helpers for audit/tests (never called during normal gameplay)
  M.bakeType = function (type) {
    if (typeof EDEF === 'undefined' || !EDEF[type]) return false;
    return !!buildElasticSet(type, EDEF[type]);
  };
  M.bakeAll = function () {
    if (typeof EDEF === 'undefined') return 0;
    let n = 0;
    for (const type in EDEF) if (buildElasticSet(type, EDEF[type])) n++;
    if (typeof Engine !== 'undefined' && Engine.tex) {
      for (const k of Object.keys(Engine.tex)) {
        if ((k.indexOf('@r21') > 0 || k.indexOf('@r24') > 0) && /([usr][0-9]|s12|s23)$/.test(k)) {
          const isStk = /s[123]/.test(k.slice(k.lastIndexOf('@')));
          repairRigFrame(k, isStk, 1);
        }
      }
    }
    return n;
  };

  // Pre-warm enemies present on the current level in tiny slices
  setInterval(() => {
    try {
      if (typeof G === 'undefined' || !G.enemies || !G.enemies.length) return;
      for (let i = 0; i < G.enemies.length; i++) {
        const e = G.enemies[i];
        if (!e || !e.d || !e.d.spr) continue;
        const nm = e.d.spr;
        if (M.k.elastic && !M.elastic[nm]) {
          enqueue({ id: 'el:' + nm, kind: 'elastic', type: e.type, d: e.d });
        }
      }
      if (M.k.repair && typeof Engine !== 'undefined' && Engine.tex) {
        for (let i = 0; i < G.enemies.length; i++) {
          const e = G.enemies[i];
          if (!e || !e.d || !e.d.spr) continue;
          const nm = e.d.spr;
          const tag = e.d.boss ? '@r24' : '@r21';
          if (Engine.tex[nm + tag + 'u2']) {
            for (const suf of ['u1', 'u15', 'u2', 's1', 's12', 's2', 's23', 's3', 'r0', 'r1', 'r2']) {
              const k = nm + tag + suf;
              if (Engine.tex[k] && !M.repaired[k]) {
                enqueue({ id: 'rp:' + k, kind: 'repair', tex: k, isStrike: suf[0] === 's', dir: 1 });
              }
            }
          }
        }
      }
    } catch (er) { fail('scan', er); }
  }, 600);

  // ---- Helper: swap v.tex safely preserving ground anchor & exact scale ----
  function applyFrame(e, v, f) {
    if (!f || !f.n) return false;
    const s = knownScale(e, v.tex);
    if (!s) return false;
    const kw = v.w / s[0], kh = v.h / s[1];
    v.z += s[2] * kh;
    v.tex = f.n;
    v.w = kw * f.sx;
    v.h = kh * f.sy;
    v.z -= (f.dz || 0) * kh;
    if (v.legs) v.legs = 0;
    return true;
  }

  function isRiggedTex(tex, spr) {
    return tex && (tex.indexOf(spr + '@r21') === 0 || tex.indexOf(spr + '@r24') === 0);
  }
  function isBaseOrShear(tex, spr) {
    if (!tex) return true;
    if (tex === spr) return true;
    if (tex.indexOf(spr + '@r21') === 0 || tex.indexOf(spr + '@r24') === 0) return false;
    if (tex.indexOf(spr + '@s51') === 0) return false;
    // FNDI / FNDF6 / FNDA20 shear or basic frames (@a1L, @a2R, @w1, @w2, @i1, @f6a0*, @hL, @hR, @a20s*)
    return tex.indexOf(spr + '@') === 0;
  }

  // ---- Main enemyVisual wrapper (O(1) per call, zero allocations) ----
  let myV = null;
  function wrapEV() {
    if (typeof enemyVisual !== 'function' || enemyVisual === myV) return false;
    const prev = enemyVisual;
    const w = function (e) {
      if (myV !== w) return prev.apply(this, arguments);
      const v = prev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || e.hidden) return v;
        const d = e.d, spr = d.spr, st = e.state, t = e.t || 0;
        if (!spr || st === 'down' || (e.riseT !== undefined && e.riseT < 1)) return v;

        const arch = archOf(e.type, d);
        const cur = v.tex;

        // 1. If cur is an @r21*/@r24* windup/strike/recover frame, use its joint-bridged repaired copy!
        if (M.k.repair && isRiggedTex(cur, spr) && (st === 'windup' || st === 'strike' || st === 'recover')) {
          const rep = M.repaired[cur];
          if (rep && Engine.tex[rep]) {
            v.tex = rep;
            cnt('useRepair');
          } else {
            const isStk = st === 'strike' && /s(1|12|2)$/.test(cur);
            enqueue({ id: 'rp:' + cur, kind: 'repair', tex: cur, isStrike: isStk, dir: (e.side || 1) >= 0 ? 1 : -1 });
          }
        }
        // Fix recover k>=0.9 pop back to base/i1 on r21 foes
        else if (M.k.repair && st === 'recover' && Engine.tex[spr + '@r21r2']) {
          const r2k = spr + '@r21r2';
          const rep = M.repaired[r2k];
          const use = (rep && Engine.tex[rep]) ? rep : r2k;
          const s = knownScale(e, cur), s2 = knownScale(e, use);
          if (s && s2) {
            const kw = v.w / s[0], kh = v.h / s[1];
            v.tex = use; v.w = kw * s2[0]; v.h = kh * s2[1];
            cnt('fixRecPop');
          }
        }
        // 2. If enemy has no rig frame for this state (static base or crude FNDI shear), use our tear-free elastic set!
        else if (M.k.elastic && isBaseOrShear(cur, spr)) {
          let F = M.elastic[spr];
          if (!F) {
            enqueue({ id: 'el:' + spr, kind: 'elastic', type: e.type, d });
          } else {
            let pickF = null;
            if (e.hurtT > 0 && st !== 'windup' && st !== 'strike') {
              pickF = F.h1;
            } else if (st === 'windup') {
              const dur = d.windup || 0.6;
              const k = clamp((e.st || 0) / dur, 0, 1);
              pickF = k < 0.35 ? F.u1 : F.u2;
            } else if (st === 'strike' || st === 'cast') {
              const dur = d.strike || 0.25;
              const k = clamp((e.st || 0) / dur, 0, 1);
              pickF = k < 0.33 ? F.s1 : k < 0.70 ? F.s2 : F.s3;
            } else if (st === 'recover') {
              const dur = d.recover || 0.6;
              const k = clamp((e.st || 0) / dur, 0, 1);
              pickF = k < 0.18 ? F.s3 : F.r1;
            } else if (st === 'chase' || arch === 'fly' || arch === 'float') {
              const ph = (arch === 'fly')
                ? (((t * (e.type === 'bat' ? 14 : e.type === 'gargoyle' ? 8.5 : 11)) % TAU) + TAU) % TAU
                : (arch === 'float')
                  ? (((t * 3.8 + (e.id || 0)) % TAU) + TAU) % TAU
                  : ((((e.walk || 0) * (d.boss ? 0.85 : 1.05)) % TAU) + TAU) % TAU;
              pickF = F['w' + (Math.floor((ph / TAU) * 6) % 6)];
            } else {
              pickF = Math.sin(t * 2.5 + (e.id || 0)) > 0 ? F.i1 : F.i0;
            }
            if (pickF && applyFrame(e, v, pickF)) cnt('useElastic');
          }
        }

        // 3. Archetype-tuned continuous O(1) secondary motion across ALL states & ALL 77 enemies
        if (M.k.motion) {
          const side = e.side || 1;
          if (st === 'windup') {
            const dur = d.windup || 0.6;
            const k = clamp((e.st || 0) / dur, 0, 1);
            const easeK = k * k * (3 - 2 * k);
            // Coiled anticipation: slight compression then tense rise + lean back
            v.h *= 1 + (0.045 * easeK - 0.03 * Math.sin(k * Math.PI));
            v.w *= 1 + 0.025 * Math.sin(k * Math.PI);
            v.lean = (v.lean || 0) - 0.10 * easeK;
            v.skew = (v.skew || 0) - side * 0.04 * easeK;
          } else if (st === 'strike') {
            const dur = d.strike || 0.25;
            const k = clamp((e.st || 0) / dur, 0, 1);
            const snap = Math.sin(Math.min(1, k * 1.4) * Math.PI);
            // Crisp forward lunge pop & follow-through drive
            v.lean = (v.lean || 0) + 0.16 * snap;
            v.skew = (v.skew || 0) + side * 0.065 * snap;
            v.w *= 1 + 0.045 * snap;
            v.h *= 1 - 0.025 * snap;
          } else if (st === 'recover') {
            const dur = d.recover || 0.6;
            const k = clamp((e.st || 0) / dur, 0, 1);
            const settle = 1 - ss(0, 1, k);
            v.lean = (v.lean || 0) + 0.07 * settle;
            v.h *= 1 - 0.03 * settle;
          } else if (st === 'chase') {
            const wph = e.walk || 0;
            if (arch === 'fly') {
              const b = Math.sin(t * (e.type === 'bat' ? 14 : 9.5) + (e.id || 0));
              v.z += b * 0.035;
              v.skew = (v.skew || 0) + Math.cos(t * 4.5 + (e.id || 0)) * 0.035;
            } else if (arch === 'float') {
              v.z += Math.sin(t * 2.6 + (e.id || 0)) * 0.045;
              v.wave = Math.max(v.wave || 0, 0.045);
              v.waveF = 4.5;
              v.waveP = t * 3.6 + (e.id || 0);
            } else if (arch === 'heavy') {
              // Heavy weighted stomp
              const stp = Math.abs(Math.sin(wph * 0.85));
              v.z += stp * 0.035;
              v.h *= 1 - 0.028 * (1 - stp);
              v.w *= 1 + 0.024 * (1 - stp);
              v.skew = (v.skew || 0) + Math.sin(wph * 0.85) * 0.025;
            } else if (arch === 'shamble') {
              v.skew = (v.skew || 0) + Math.sin(wph * 0.5 + (e.id || 0)) * 0.045;
              v.z += Math.abs(Math.sin(wph)) * 0.025;
            } else if (arch === 'beast' || arch === 'spider') {
              const stp = Math.abs(Math.sin(wph * 1.15));
              v.z += stp * 0.04;
              v.lean = (v.lean || 0) + 0.05 * stp;
            } else {
              // Biped / caster / ranged grounded stride weight
              const stp = Math.abs(Math.sin(wph));
              v.z += stp * 0.028;
              v.skew = (v.skew || 0) + Math.sin(wph) * 0.022;
              if (arch === 'caster') {
                v.wave = Math.max(v.wave || 0, 0.018);
                v.waveF = 4;
                v.waveP = t * 3.0 + (e.id || 0);
              }
            }
          } else if (st === 'idle') {
            const br = Math.sin(t * 2.4 + (e.id || 0));
            v.h *= 1 + 0.014 * br;
            v.w *= 1 - 0.008 * br;
            if (arch === 'float' || arch === 'fly') v.z += br * 0.03;
          }

          // Directional hit-recoil & stagger wobble
          if (e.hurtT > 0) {
            const hk = clamp(e.hurtT / (e.hurtMax || 0.25), 0, 1);
            const h2 = hk * hk;
            const hs = e.hurtSide || 1;
            v.skew = (v.skew || 0) + hs * 0.11 * h2;
            v.lean = (v.lean || 0) - 0.08 * h2;
            v.w *= 1 + 0.045 * h2;
            v.h *= 1 - 0.045 * h2;
          } else if (e.stagger > 0) {
            v.skew = (v.skew || 0) + Math.sin(t * 9.5) * 0.075;
            v.h *= 0.96;
          }
          cnt('motion');
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    for (const k in prev) try { w[k] = prev[k]; } catch (er) { }
    w._fndS51 = 1;
    enemyVisual = w;
    myV = w;
    try { if (window.GAME && GAME.dbg) GAME.dbg.enemyVisual = w; } catch (er) { }
    return true;
  }

  // Install early and re-wrap cleanly if later modules (fndR21/fndR24/fndW25/fndX29) wrap enemyVisual
  let polls = 0;
  const pollWrap = () => {
    try { wrapEV(); } catch (er) { fail('wrap', er); }
    if (++polls < 120) setTimeout(pollWrap, polls < 30 ? 250 : 500);
  };
  setTimeout(pollWrap, 150);
})();
