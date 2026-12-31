'use strict';
// ===== fndS83a: depth lighting for the four red stages (ossuary, belfry, arena, kennels). VISUAL ONLY.
//   ?fndS83=0        master off = fndS82a exactly (no hooks installed)
//   ?fndS83embers=0  embers off
// Away from flames the red is pulled deeper and slightly cooler; around torches, braziers and candles the light turns amber.
// Much of this art has no green or blue at all, so light alone cannot warm it. Private copies of the wall, floor and ceiling
// art carry a little green and blue, and the baked light compensates for it. Original art is never modified; the copies are
// only used while the world is drawn. Sprites keep their original light. Other stages, side floors, the hub and any error
// fall back to the original look.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS83');
  const K = { embers: !off && !z('fndS83embers') };
  const M = window.FNDS83 = { v: 'fndS83a', on: !off, k: K, live: true, n: { bakes: 0, ms: 0, src: 0, embers: 0, drawn: 0, tex: 0, err: 0 }, err: [] };
  M.st = () => ({ v: M.v, on: M.on, theme: M.theme, active: !!M.active, live: M.live, n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const fail = (w, e) => { M.n.err++; if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (_) { } } return b; };
  // ws/fs: shadow level on walls/floors; cool: blue added in shadow; wl/fl: lit level; gold: green share of lit red;
  // lo/hi: bounds of lit red; rad: pool size; hz: distance haze
  const TUNE = M.TUNE = {
    ossuary: { ws: 0.66, fs: 0.62, cool: 0.10, wl: 1.2, fl: 1.0, gold: 0.54, lo: 0.66, hi: 0.95, rad: 0.85, hz: [78, 18, 52] },
    belfry:  { ws: 0.64, fs: 0.6, cool: 0.1, wl: 1.25, fl: 0.98, gold: 0.5, lo: 0.66, hi: 0.95, rad: 0.85, hz: [70, 24, 66] },
    arena:   { ws: 0.62, fs: 0.72, cool: 0.05, wl: 1.05, fl: 1.1, gold: 0.52, lo: 0.7, hi: 0.97, rad: 0.9, hz: [100, 26, 34] },
    kennels: { ws: 0.66, fs: 0.78, cool: 0.12, wl: 1.25, fl: 1.15, gold: 0.54, lo: 0.62, hi: 0.92, rad: 0.9, hz: [90, 22, 44] },
  };
  let TU = null;
  function pickTune() {
    if (window.M20 && M20.FL && M20.FL.cur) { M.theme = 'floor'; return null; }
    if (typeof abyssDepth === 'function' && abyssDepth() > 0) { M.theme = 'abyss'; return null; }
    const n = RUN.stage | 0; let cfg = RUN.cfg;
    if (!cfg || cfg.n !== n) cfg = stageCfg(n);
    M.theme = (cfg && cfg.theme) || '';
    if (!cfg || cfg.m13sanct || !Object.prototype.hasOwnProperty.call(TUNE, M.theme)) return null;
    return TUNE[M.theme];
  }
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && G.state !== 'title' && typeof LEVEL !== 'undefined' && !!LEVEL && LEVEL.kind !== 'hub';
  function hsh(a, b, c) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  function vis(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy) * 6);
    for (let i = 1; i < n; i++) { const t = i / n, c = cellAt(x0 + dx * t, y0 + dy * t); if (c < 0 || (SOLID[c] && FH[c] > 3)) return false; }
    return true;
  }
  function banMask() {
    const NC = MW * MH, ban = new Uint8Array(NC);
    const mark = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MH - 1, Math.floor(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MW - 1, Math.floor(x1)); x++) ban[y * MW + x] = 1; };
    const arr = a => Array.isArray(a) ? a : [];
    for (const s of arr(LEVEL.secrets)) if (s && Array.isArray(s.box)) mark(s.box[0], s.box[1], s.box[2] - 0.01, s.box[3] - 0.01);
    for (const c of arr(LEVEL.cracks)) if (c && c.x != null) mark(c.x - 1, c.y - 1, c.x + 1, c.y + 1);
    for (const r of arr(LEVEL.rooms)) if (r && r.kind === 'secret' && r.x0 != null) mark(r.x0, r.y0, r.x1, r.y1);
    for (const k of ['fndV', 'fndX']) { const X = LEVEL[k]; if (X && X.cells && (Array.isArray(X.cells) || X.cells instanceof Set)) for (const i of X.cells) if (typeof i === 'number' && i >= 0 && i < NC) { const x = i % MW, y = (i / MW) | 0; mark(x - 1, y - 1, x + 1, y + 1); } }
    return ban;
  }

  
  function sources(ban) {
    const out = [];
    for (const p of Array.isArray(LEVEL.props) ? LEVEL.props : []) {
      if (!p) continue;
      const ty = p.type; if (ty !== 'torch' && ty !== 'brazier' && ty !== 'candelabra') continue;
      const x = p.x, y = p.y, c = cellAt(x, y);
      if (c < 0 || SOLID[c] || !isFinite(x + y) || ban[c]) continue;
      let ex = x, ey = y;
      if (ty === 'torch') {
        const fx = x - Math.floor(x), fy = y - Math.floor(y);
        if (fx < 0.3 && SOLID[c - 1]) ex = Math.floor(x) + 0.6; else if (fx > 0.7 && SOLID[c + 1]) ex = Math.floor(x) + 0.4;
        if (fy < 0.3 && SOLID[c - MW]) ey = Math.floor(y) + 0.6; else if (fy > 0.7 && SOLID[c + MW]) ey = Math.floor(y) + 0.4;
      }
      const f = FH[c];
      let fz = ty === 'torch' ? (p.z || 1.5) + 0.25 : ty === 'brazier' ? f + 0.9 : f + 0.95;
      if (fz < f + 0.3) fz = f + 1.6;
      out.push({ ty, x, y, ex, ey, f, fz, R: (ty === 'torch' ? 3.3 : ty === 'brazier' ? 4.0 : 2.4) * TU.rad, I: ty === 'torch' ? 1 : ty === 'brazier' ? 1.1 : 0.75 });
    }
    return out;
  }

  // ---------- art copies with carrier channels ----------
  const CACHE = new WeakMap();
  function avg(d) {
    let r = 0, g = 0, b = 0, n = 0; const st = Math.max(1, (d.length / 500) | 0);
    for (let i = 0; i < d.length; i += st) { const q = d[i]; if ((q >>> 24) < 128 || (q >>> 24) === 250) continue; r += q & 255; g += (q >> 8) & 255; b += (q >> 16) & 255; n++; }
    if (!n) return null; n *= 255; return [r / n, g / n, b / n];
  }
  // carrier: lift green and blue toward a fixed share of the texel's strongest channel
  function carry(d, kr, kg, kb, cr, cg, cb, ag) {
    const o = new d.constructor(d.length);
    for (let i = 0; i < d.length; i++) {
      const q = d[i], al = q >>> 24;
      if (al < 128 || al === 250) { o[i] = q; continue; }
      const r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255, m = r > g ? (r > b ? r : b) : (g > b ? g : b);
      let R = r * kr, G = g * kg, B = b * kb;
      if (cg > 0) {   // carrier follows the texel's value, with extra contrast so surface detail survives
        const v = Math.max(0, m + (m - cr) * 0.6);
        // keep the art's own green detail (often the only detail in clipped red floors)
        const gd = ag > 0 ? cl(1 + (g - ag) / Math.max(ag, 8) * 0.3, 0.6, 1.15) : 1;
        G = g * kg + cg * v * gd; B = b * kb + cb * v * gd;
      }
      o[i] = (al << 24) | ((B > 255 ? 255 : B) << 16) | ((G > 255 ? 255 : G) << 8) | (R > 255 ? 255 : R);
    }
    return o;
  }
  function art(t) {
    if (!t || !t.d || !t.d.length) return null;
    let A = CACHE.get(t.d); if (A !== undefined) return A;
    const a = avg(t.d);
    if (!a || Math.max(a[0], a[1], a[2]) < 0.03) { CACHE.set(t.d, null); return null; }
    const red = sm(0.3, 0.55, (a[0] - a[1]) / (a[0] || 1)) * sm(1.1, 1.8, a[0] / (a[2] + 0.01));
    const P = [1, 1 - 0.8 * red, 1 - 0.5 * red, Math.max(a[0], a[1], a[2]) * 255, 0.02 + 0.4 * red, 0.02 + 0.2 * red, a[1] * 255];
    const nd = carry(t.d, ...P);
    A = { a, b: avg(nd), nd, red, P };
    CACHE.set(t.d, A); return A;
  }
  const DEFS = new WeakMap();
  function cloneTex(t, nd) { const c = Object.assign({}, t); c.d = nd; return c; }
  function fitTo(X, Y) {
    if (X === Y) return X.nd;
        // per texel: mostly Y's channel ratios at X's brightness, so insets never drift green
    const rt = [0, 1, 2].map(q => Y.b[q] / Math.max(Y.b[0], Y.b[1], Y.b[2]));
    const d = X.nd, o = new d.constructor(d.length);
    for (let i = 0; i < d.length; i++) {
      const q = d[i], al = q >>> 24; if (al < 128 || al === 250) { o[i] = q; continue; }
      const r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255, m = Math.max(r, g, b);
      o[i] = (al << 24) | ((b * 0.15 + m * rt[2] * 0.85) << 16) | ((g * 0.15 + m * rt[1] * 0.85) << 8) | (r * 0.15 + m * rt[0] * 0.85);
    }
    return o;
  }
  function wallDef(def) {
    let W = DEFS.get(def);
    if (W && W.src === def.base && W.d === (def.base && def.base.d) && W.tsrc === def.tall) return W;
    const A = art(def.base), T = def.tall && def.tall.t ? art(def.tall.t) : null;
    W = { src: def.base, d: def.base && def.base.d, tsrc: def.tall, def, A };
    if (A) {
      const c = Object.assign({}, def); c.base = cloneTex(def.base, A.nd);
      W.def = c;
      if (T) {
        // base and inset share one light per face: fit the second copy to the first one's response
        const big = def.tall.rep || def.tall.z1 - def.tall.z0 > 1.6, L0 = big ? T : A, L1 = big ? A : T;
        const fit = fitTo(L1, L0); W.A = L0;
        if (big) c.base = cloneTex(def.base, fit);
        c.tall = Object.assign({}, def.tall); c.tall.t = cloneTex(def.tall.t, big ? T.nd : fit);
      }
    }
    DEFS.set(def, W); return W;
  }

  // target displayed colour -> light multiplier. w = pool weight (0..1)
  const OUT = [0, 0, 0];
  function shade(A, er, eg, eb, w, sh, lit, cap) {
    const a = A.a, b = A.b;
    const oR = Math.min(1.05, a[0] * er), oG = Math.min(1, a[1] * eg), oB = Math.min(1, a[2] * eb);
    const om = Math.max(oR, oG, oB);
    // shadow: deeper crimson, a touch cooler
    const q = A.red, k = sh + (1 - sh) * (1 - q) * 0.5;
    const sR = oR * k, sG = oG * k * (1 - 0.2 * q), sB = oB * k + TU.cool * om * k * q;
    // lit: amber on red art, a warmer lift elsewhere
    const lR = cl(om * lit, TU.lo * (cap < 1 ? 0.85 : 1), TU.hi * cap), gold = cap < 1 ? TU.gold * 0.9 : TU.gold;
    const s = cl(lR / (om || 0.01), 1, 1.6);
    const nR = Math.min(1, oR * s * 1.08), nG = Math.min(1, oG * s), nB = oB * s * 0.8;
    const gR = nR + (lR - nR) * q, gG = nG + (Math.max(lR * gold, Math.min(oG, lR * 0.7)) - nG) * q, gB = nB + (lR * 0.1 - nB) * q;
    const tR = sR + (gR - sR) * w, tG = sG + (gG - sG) * w * w, tB = sB + (gB - sB) * w;
    OUT[0] = Math.min(6, tR / Math.max(b[0], 0.02)); OUT[1] = Math.min(6, tG / Math.max(b[1], 0.02)); OUT[2] = Math.min(6, tB / Math.max(b[2], 0.02));
    return OUT;
  }

  // ---------- bake ----------
  const FS = 4;
  let rec = null, curLM = null, curLT = null, curLv = null, curSo = null, sig = 0, tick = 0, re = 0;
    function tsig() { let s = 0; const N = LTr.length; for (let i = 0; i < N; i += 7) s += LTr[i] + LTg[i]; return s; }
  // haze before the boss woke; a later change (boss phase) is left alone even after a rebake
  let hzLv = null, hz0 = 0;
  function haze0() { if (hzLv !== LEVEL || !(G.boss && G.boss.awake)) { hzLv = LEVEL; hz0 = HAZE[0] + HAZE[1] * 1000 + HAZE[2] * 1e6; } return hz0; }
  function bake() {
    const t0 = performance.now();
    const lw = MW * LR, lh = MH * LR, N = lw * lh, NC = MW * MH;
    rec = null; MP = null; M.active = false; M.src = []; M.n.src = 0; M.n.embers = 0;
    if (!LMr || LMr.length !== N || LMg.length !== N || LMb.length !== N || LTr.length !== N || LTg.length !== N || LTb.length !== N || !SOLID || SOLID.length < NC || N > 400000) return;
const tu = pickTune(); if (!tu) return;
    TU = tu;
    const ban = banMask(), S = sources(ban); M.n.src = S.length; M.src = S;
    if (!S.length) return;
    const F34 = f34now(), W34 = w34now();
    const FL = 0.82;
    const cov = new Float32Array(N);
    for (const s of S) {
      const R = s.R;
      const x0 = Math.max(0, Math.floor((s.ex - R) * LR)), x1 = Math.min(lw - 1, Math.ceil((s.ex + R) * LR));
      const y0 = Math.max(0, Math.floor((s.ey - R) * LR)), y1 = Math.min(lh - 1, Math.ceil((s.ey + R) * LR));
      for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
        const c = ((ly / LR) | 0) * MW + ((lx / LR) | 0); if (SOLID[c]) continue;
        const x = (lx + 0.5) / LR, y = (ly + 0.5) / LR, d = Math.hypot(x - s.ex, y - s.ey); if (d >= R) continue;
        if (!vis(s.ex, s.ey, x, y)) continue;
        const w = Math.min(1, (1 - sm(0.5, R, d)) * s.I), i = ly * lw + lx;
        cov[i] = Math.min(1, Math.max(cov[i], w) + 0.15 * Math.min(cov[i], w));
      }
    }
    const D = new Float32Array(N * 3), done = new Uint8Array(N);
    // pixels and every mip cache the engine pass can read or build are swapped in and out together
    const CL = new Map(), swaps = [];
    
    const mk = (t, nd, P) => {
      const mip = m => m && m.d ? { w: m.w, h: m.h, d: carry(m.d, ...P) } : undefined;
      const s = { t, o: t.d, n: nd, m1: mip(t._m21m1), m2: mip(t._m21m2), m39: undefined, o1: undefined, o2: undefined, o39: undefined };
      swaps.push(s); return s;
    };
    const addSwap = (t, A) => {
      if (CL.has(t)) return;
      if (window.M21B && M21B.floormip && typeof M21B.floorPix === 'function' && !t._m21m1) M21B.floorPix(t, 0.5, 0.5, 2);
      CL.set(t, mk(t, A.nd, A.P));
    };
    const blood = FLOORTEX[6];
    const gain = [0, 0, 0]; let gn = 0; const fA = [0, 0, 0], fB = [0, 0, 0];
    for (let ly = 0; ly < lh; ly++) for (let lx = 0; lx < lw; lx++) {
      const c = ((ly / LR) | 0) * MW + ((lx / LR) | 0); if (SOLID[c]) continue;
      const i = ly * lw + lx, j = i * 3;
      const er = LMr[i] + LTr[i] * FL, eg = LMg[i] + LTg[i] * FL, eb = LMb[i] + LTb[i] * FL;
      const t = (F34 && F34[c]) || FLOORTEX[FT[c]];
      const A = (FT[c] === 6 || t === blood || (blood && t && t.d === blood.d)) ? null : art(t);
      done[i] = 1;
      if (!A) continue;
      addSwap(t, A);
      const L = shade(A, er, eg, eb, cov[i], TU.fs, TU.fl, 0.9);
      D[j] = Math.max(L[0], LTr[i] * 0.25) - er; D[j + 1] = Math.max(Math.min(L[1], 2.6), LTg[i] * 0.25) - eg; D[j + 2] = Math.max(Math.min(L[2], 2.2), LTb[i] * 0.25) - eb;
      if ((i & 7) === 0) { gain[0] += L[0]; gain[1] += L[1]; gain[2] += L[2]; gn++; for (let q = 0; q < 3; q++) { fA[q] += A.a[q]; fB[q] += A.b[q]; } }
    }
    // fill under walls so bilinear sampling at wall feet stays clean
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < N; i++) {
      if (done[i]) continue;
      for (let s = 0; s < 4; s++) { const q = s === 0 ? i - 1 : s === 1 ? i + 1 : s === 2 ? i - lw : i + lw;
        if (q >= 0 && q < N && done[q] === pass + 1) {
          // copy the resulting light, not the delta, so nothing under a wall goes negative
          D[i * 3] = LMr[q] + LTr[q] * FL + D[q * 3] - LMr[i] - LTr[i] * FL; D[i * 3 + 1] = LMg[q] + LTg[q] * FL + D[q * 3 + 1] - LMg[i] - LTg[i] * FL; D[i * 3 + 2] = LMb[q] + LTb[q] * FL + D[q * 3 + 2] - LMb[i] - LTb[i] * FL;
          done[i] = pass + 2; break; } }
    }
    // ceilings share the floor light: correct their copies so they follow the same look
    if (gn) {
      const ref = { a: fA.map(v => v / gn), b: fB.map(v => v / gn), red: 1 };
      const gl = gain.map(v => v / gn);
      let er = 0, eg = 0, eb = 0, n = 0; for (let i = 0; i < N; i += 13) { er += LMr[i] + LTr[i] * FL; eg += LMg[i] + LTg[i] * FL; eb += LMb[i] + LTb[i] * FL; n++; }
      er /= n; eg /= n; eb /= n;
      const CC = new Map();
      for (const t of CEILTEX) {
        if (!t || CC.has(t) || CL.has(t)) continue; const A = art(t); if (!A) continue;
        const L = shade(A, er, eg, eb, 0.2, TU.ws, TU.wl, 1).slice();
        const k = [0, 1, 2].map(q => cl(L[q] / Math.max(gl[q], 0.05), 0.3, 2.5));
        CC.set(t, mk(t, carry(A.nd, k[0], k[1], k[2], 0, 0, 0), A.P));
      }
    }
    


    // walls
    const NX = [-1, 1, 0, 0], NY = [0, 0, -1, 1], NW = NC * 4 * FS;
    const F = new Uint8Array(NC * 4), wc = new Float32Array(NW), wz = new Float32Array(NW);
    const facePt = (ni, f, s) => { const mx = ni % MW, my = (ni / MW) | 0, u = (s + 0.5) / FS;
      return f === 0 ? [mx - 0.05, my + u] : f === 1 ? [mx + 1.05, my + u] : f === 2 ? [mx + u, my - 0.05] : [mx + u, my + 1.05]; };
    for (let ni = 0; ni < NC; ni++) for (let f = 0; f < 4; f++) {
      const ox = ni % MW + NX[f], oy = ((ni / MW) | 0) + NY[f]; if (ox < 0 || oy < 0 || ox >= MW || oy >= MH) continue;
      const oc = oy * MW + ox; if (SOLID[oc] || (!SOLID[ni] && FH[ni] <= FH[oc])) continue;
      F[ni * 4 + f] = 1;
    }
    for (const s of S) {
      const RW = s.R;
      for (let my = Math.max(0, Math.floor(s.ey - RW) - 1); my <= Math.min(MH - 1, Math.ceil(s.ey + RW)); my++)
        for (let mx = Math.max(0, Math.floor(s.ex - RW) - 1); mx <= Math.min(MW - 1, Math.ceil(s.ex + RW)); mx++) {
          const ni = my * MW + mx;
          for (let f = 0; f < 4; f++) {
            if (!F[ni * 4 + f]) continue;
            for (let q = 0; q < FS; q++) {
              const pt = facePt(ni, f, q), vx = s.ex - pt[0], vy = s.ey - pt[1], d = Math.hypot(vx, vy) || 1e-3;
              if (d >= RW) continue;
              const nd = (vx * NX[f] + vy * NY[f]) / d; if (nd <= 0.02) continue;
              if (!vis(s.ex, s.ey, pt[0] + NX[f] * 0.1, pt[1] + NY[f] * 0.1)) continue;
              const w = Math.min(1, (1 - sm(0.6, RW, d)) * (0.3 + 0.7 * sm(0.02, 0.45, nd)) * s.I), wi = (ni * 4 + f) * FS + q;
              if (w > wc[wi]) { wz[wi] = s.fz; wc[wi] = Math.min(1, w + 0.15 * wc[wi]); } else wc[wi] = Math.min(1, wc[wi] + 0.15 * w);
            }
          }
        }
    }
    let cv = wc;
    for (let it = 0; it < 3; it++) {
      const O = cv.slice();
      for (let k = 0; k < NC * 4; k++) { if (!F[k]) continue; const st = (k & 3) < 2 ? MW * 4 : 4;
        for (let q = 0; q < FS; q++) { const i = k * FS + q;
          const l = q > 0 ? i - 1 : (k - st >= 0 && F[k - st] ? (k - st) * FS + FS - 1 : i), r = q < FS - 1 ? i + 1 : (k + st < NC * 4 && F[k + st] ? (k + st) * FS : i);
          O[i] = (cv[l] + 2 * cv[i] + cv[r]) * 0.25;
          if (!wz[i] && O[i] > 0) wz[i] = wz[l] || wz[r]; } }
      cv = O;
    }
    // per sample: shadow light (3), lit light (3), weight, flame height
    const W = new Float32Array(NW * 8);
    for (let k = 0; k < NC * 4; k++) {
      if (!F[k]) continue;
      const ni = k >> 2, f = k & 3, def = (W34 && W34[ni]) || WALLDEFS[WT[ni]];
      const A = def && wallDef(def).A;
      if (!A) { F[k] = 0; continue; }
      let any = 0;
      for (let q = 0; q < FS; q++) {
        const pt = facePt(ni, f, q), i = cl((pt[1] * LR) | 0, 0, lh - 1) * lw + cl((pt[0] * LR) | 0, 0, lw - 1), wi = k * FS + q, o = wi * 8;
        const er = LMr[i] + LTr[i] * FL, eg = LMg[i] + LTg[i] * FL, eb = LMb[i] + LTb[i] * FL;
        let L = shade(A, er, eg, eb, 0, TU.ws, TU.wl, 1); W[o] = L[0]; W[o + 1] = L[1]; W[o + 2] = L[2];
        L = shade(A, er, eg, eb, 1, TU.ws, TU.wl, 1); W[o + 3] = L[0]; W[o + 4] = L[1]; W[o + 5] = L[2];
        W[o + 6] = cv[wi]; W[o + 7] = wz[wi]; if (cv[wi] > any) any = cv[wi];
      }
      for (let q = 0; q < FS; q++) { const o = (k * FS + q) * 8; if (!W[o + 7]) for (let p = 0; p < FS; p++) if (W[(k * FS + p) * 8 + 7]) { W[o + 7] = W[(k * FS + p) * 8 + 7]; break; } }
      if (any > 0.08) F[k] = 2;
    }
    for (let i = 0; i < D.length; i++) if (!isFinite(D[i])) throw new Error('bad light value');
    for (let i = 0; i < W.length; i++) if (!isFinite(W[i])) throw new Error('bad wall value');
    if (K.embers) placeEmbers(S);
    rec = { a: [LMr, LMg, LMb], p: [new Float32Array(N), new Float32Array(N), new Float32Array(N)], d: D, W, F, N, lw, lh, solid: SOLID, lv: LEVEL,
      swaps, hz: TU.hz, h0: haze0(), f34: F34 };
    M.active = true; M.n.tex = swaps.length;
M.n.bakes++; M.n.ms = +(performance.now() - t0).toFixed(1);
  }
  M.rebake = () => { try { bake(); } catch (e) { bail('bake', e); } };
  M.set = v => { M.live = !!v; };

  // ---------- embers ----------
  const ST = 10, MAXD = 36, RAD = 8;
  let MP = null, GX = null, GY = null, GS = null, GN = null, nG = 0;
  function placeEmbers(S) {
    const seed = (RUN.seed | 0) ^ ((RUN.stage | 0) * 613);
    const G2 = S.filter(s => s.ty !== 'candelabra');
    nG = G2.length; MP = new Float32Array(nG * 8 * ST);
    GX = new Float32Array(nG); GY = new Float32Array(nG); GS = new Int32Array(nG); GN = new Int32Array(nG);
    let n = 0;
    G2.forEach((s, gi) => {
      GX[gi] = s.ex; GY[gi] = s.ey; GS[gi] = n; const want = s.ty === 'brazier' ? 8 : 5;
      for (let k = 0; k < 24 && n - GS[gi] < want; k++) {
        const an = hsh(gi, k, seed) * 6.283, rr = 0.2 + 0.6 * hsh(gi, k + 100, seed);
        const x = s.x + (s.ex - s.x) * 0.6 + Math.cos(an) * rr, y = s.y + (s.ey - s.y) * 0.6 + Math.sin(an) * rr, c = cellAt(x, y);
        if (c < 0 || SOLID[c]) continue;
        const z0 = s.fz, span = Math.min(1.5, CH[c] - 0.15 - z0); if (span < 0.4) continue;
        const o = n * ST;
        MP[o] = x; MP[o + 1] = y; MP[o + 2] = z0; MP[o + 3] = span; MP[o + 4] = hsh(gi, k + 200, seed); MP[o + 5] = hsh(gi, k + 300, seed) * 6.28; MP[o + 6] = 0.35 + 0.4 * hsh(gi, k + 400, seed);
        n++;
      }
      GN[gi] = n - GS[gi];
    });
    M.n.embers = n;
  }
  function px(x, y, d, r, g, b, a) {
    if (x < 0 || y < 0 || x + RK > EW || y + RK > EH) return;
    const ia = 256 - a, R = r * a, G2 = g * a, B = b * a;
    for (let yy = 0; yy < RK; yy++) { const row = (y + yy) * EW + x; for (let xx = 0; xx < RK; xx++) {
      const i = row + xx; if (ZB[i] <= d) continue;
      const q = PIX[i];
      PIX[i] = 0xff000000 | (((((q >> 16) & 255) * ia + B) >> 8) << 16) | (((((q >> 8) & 255) * ia + G2) >> 8) << 8) | (((q & 255) * ia + R) >> 8);
    } }
  }
  function drawEmbers(cam) {
    let drawn = 0;
    const gv = (window.M195 && M195.govState && M195.govState.level) | 0;
    const cap = gv >= 3 ? 12 : gv >= 2 ? 20 : MAXD;
    const t = G.t || 0, dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), hor = EH / 2 + cam.pitch, hw = EW / 2, mask = ~(RK - 1);
    for (let gi = 0; gi < nG && drawn < cap; gi++) {
      const gx = GX[gi] - cam.x, gy = GY[gi] - cam.y, gd = gx * dx + gy * dy;
      if (gd < -0.5 || gd > RAD + 1) continue;
      const gl = -gx * dy + gy * dx; if (gl > gd + 1.5 || gl < -gd - 1.5) continue;
      const end = GS[gi] + GN[gi];
      for (let m = GS[gi]; m < end; m++) {
        const o = m * ST, ph = MP[o + 5], span = MP[o + 3];
        let u = MP[o + 4] + t * MP[o + 6] / span; u -= Math.floor(u);
        const rx = MP[o] + Math.sin(t * 1.3 + ph) * 0.12 * u - cam.x, ry = MP[o + 1] + Math.cos(t * 1.1 + ph * 1.7) * 0.12 * u - cam.y;
        const d = rx * dx + ry * dy; if (d < 0.8 || d > RAD) continue;
        const sc = EP / d, sx = hw + (-rx * dy + ry * dx) * sc; if (sx < 0 || sx >= EW - RK) continue;
        const sy = hor - (MP[o + 2] + u * span - cam.eye) * sc; if (sy < 0 || sy >= EH - RK) continue;
        let a = Math.min(1, u * 6, (1 - u) * 2.5); if (d > RAD - 2) a *= (RAD - d) / 2;
        if (a < 0.1) continue;
        const X = (sx | 0) & mask, Y = (sy | 0) & mask;
        if (ZB[Y * EW + X] <= d) continue;
        const g = (215 - 120 * u) | 0, b = (110 - 90 * u) | 0, A = (a * 250) | 0;
        px(X, Y, d, 255, g, b, A);
        if (d < 5.5 && u < 0.75) { px(X + RK, Y, d, 255, g, b, A); px(X, Y + RK, d, 255, g, b, A); px(X + RK, Y + RK, d, 255, g, b, A); }
        if (++drawn >= cap) break;
      }
    }
    M.n.drawn = drawn;
  }

  // ---------- hooks ----------
  let dead = false, seen = null, seenT = null, inW = false, armed = false, mode = 0, fr = 0, fg = 0, fb = 0;
  let h0 = 0, h1 = 0, h2 = 0, act = null, stale = false;
  function bail(w, e) { fail(w, e); dead = true; M.active = false; MP = null; mode = 0; rec = null; }
  const f34now = () => (typeof M34V !== 'undefined' && M34V && M34V.f) || null;
  const w34now = () => (typeof M34V !== 'undefined' && M34V && M34V.w) || null;
  function fresh(R) { return R.a[0] === LMr && R.a[1] === LMg && R.a[2] === LMb && R.solid === SOLID; }
  function sync() {
    if (LMr !== curLM || LTr !== curLT || LEVEL !== curLv || SOLID !== curSo) {
      curLM = LMr; curLT = LTr; curLv = LEVEL; curSo = SOLID; tick = 0; re = 0; stale = false; bake(); sig = tsig(); return;
    }
    if (stale || (rec && !fresh(rec))) { if (re < 30) { stale = false; re++; bake(); sig = tsig(); } return; }
    if (re < 4 && ((rec && rec.f34 !== f34now()) || (++tick % 45) === 0)) {
      const s = tsig(); if (s !== sig || (rec && rec.f34 !== f34now())) { sig = s; re++; bake(); }
    }
  }
  // The modified light and art exist only inside the engine's own world pass (entered from hazeVivid, its first call,
  // after every other module's per-frame upkeep) and are taken out again as soon as that pass returns.
  function enter() {
    const R = rec;
    if (!fresh(R)) { stale = true; return; }
    const D = R.d, N = R.N, a0 = R.a[0], a1 = R.a[1], a2 = R.a[2], p0 = R.p[0], p1 = R.p[1], p2 = R.p[2];
    for (let i = 0, j = 0; i < N; i++, j += 3) { p0[i] = a0[i] + D[j]; p1[i] = a1[i] + D[j + 1]; p2[i] = a2[i] + D[j + 2]; }
    h0 = HAZE[0]; h1 = HAZE[1]; h2 = HAZE[2];
    const S = R.swaps;
    for (let i = 0; i < S.length; i++) { const s = S[i], t = s.t; s.o = t.d; s.o1 = t._m21m1; s.o2 = t._m21m2; s.o39 = t._m39m; }
    fastSetup();
    act = R; inW = true; mode = 0;
    LMr = p0; LMg = p1; LMb = p2;
    for (let i = 0; i < S.length; i++) { const s = S[i], t = s.t; t.d = s.n; t._m21m1 = s.m1; t._m21m2 = s.m2; t._m39m = s.m39; }
    if (h0 + h1 * 1000 + h2 * 1e6 === R.h0) { HAZE[0] = R.hz[0]; HAZE[1] = R.hz[1]; HAZE[2] = R.hz[2]; }
  }
  function leave() {
    const R = act; act = null; inW = false; mode = 0;
    if (!R) return;
    LMr = R.a[0]; LMg = R.a[1]; LMb = R.a[2];
    const S = R.swaps;
    for (let i = 0; i < S.length; i++) { const s = S[i], t = s.t; s.m1 = t._m21m1; s.m2 = t._m21m2; s.m39 = t._m39m; t.d = s.o; t._m21m1 = s.o1; t._m21m2 = s.o2; t._m39m = s.o39; }
    HAZE[0] = h0; HAZE[1] = h1; HAZE[2] = h2;
  }
  function hookRW() {
    const _hv = hazeVivid;
    const hv = function () {
      if (armed && !inW && rec !== null) { armed = false; try { enter(); } catch (e) { leave(); bail('enter', e); } }
      return _hv.apply(this, arguments);
    };
    cp(_hv, hv); hv._fndS83 = 1; hazeVivid = hv;
    const _rw = renderWorld;
    const w = function (cam) {
      if (armed || inW) return _rw.apply(this, arguments);
      if (!dead) {
        try {
          if (LMr && LTr && inRun()) { if (LMr === seen && LTr === seenT) sync(); seen = LMr; seenT = LTr; }
          else if (rec && (G.state === 'title' || (typeof RUN !== 'undefined' && RUN.hub))) { rec = null; MP = null; curLM = null; M.active = false; }
        } catch (e) { bail('bake', e); }
      }
      if (rec === null || !M.live || curLv !== LEVEL || curSo !== SOLID || !inRun()) return _rw.apply(this, arguments);
      armed = true;
      try { return _rw.apply(this, arguments); } finally { armed = false; if (act) leave(); }
    };
    cp(_rw, w); w._fndS83 = 1; renderWorld = w;
  }
  // vertical falloff around the flame height
  const band = (dz) => dz > 0 ? 1 - 0.85 * sm(0.5, 2.6, dz) : 1 - 0.35 * sm(0.8, 2.0, -dz);
  const EDGES = [-1.6, -1.2, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.5], NB = EDGES.length;
  const BK = [-1.9, -1.4, -0.3, 0.75, 1.05, 1.35, 1.65, 1.95, 2.3, 2.8].map(band), JIT = [0, 0.12, -0.08, 0.05];
  function lazyDef(def) { try { return wallDef(def); } catch (e) { bail('wall', e); return null; } }
  // ---------- one-pass wall column ----------
  // Same pixels as engine drawFace + m38 corner shade + fndw8 near dither, but every light band of a column is drawn in one loop.
  let FAST = false, AO38 = false, NEAR8 = false;
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], HI = new WeakMap();
  function hiOf(a) {
    let o = HI.get(a); if (o) return o;
    o = new Uint32Array(65536);
    for (let Y = 0; Y < 256; Y++) for (let X = 0; X < 256; X++) {
      const bx = BY[(Y & 3) * 4 + (X & 3)], byy = BY[(X & 3) * 4 + ((Y + 2) & 3)];
      const u = (X + 0.5) / 4 + ((bx + 0.5) / 16 - 0.5) * 0.9, v = (Y + 0.5) / 4 + ((byy + 0.5) / 16 - 0.5) * 0.9;
      o[Y * 256 + X] = a[(Math.floor(v) & 63) * 64 + (Math.floor(u) & 63)];
    }
    HI.set(a, o); return o;
  }
  M.warmHi = function () { if (!NEAR8 || typeof WALLDEFS === 'undefined') return; for (const def of WALLDEFS) if (def && def.base && def.base.d && def.base.w === 64 && (!def.base.h || def.base.h === 64) && def.base.d.length === 4096) hiOf(def.base.d); };
  function fastSetup() {
    FAST = !M.slow && typeof INL !== 'undefined' && INL && typeof shadeK === 'function' && typeof M53B !== 'undefined' && typeof M54F !== 'undefined' && M54F && !(window.VQ && VQ.k && VQ.k.mip);
    AO38 = !!(window.M38 && M38.aoHooked && !M38.bypassSeam);
    NEAR8 = !!(window.FNDW8 && FNDW8.on && FNDW8.hooked && RUN.stage !== 1 && RUN.stage <= 10);
  }
  function cornerK(u, key) {
    if (!AO38 || !(u < 0.17 || u > 0.83)) return 0;
    const ni = key >> 2, face = key & 3; if (SOLID[ni] !== 1) return 0;
    const mx = ni % MW, my = (ni / MW) | 0; let ox = mx, oy = my, ax = 0, ay = 0;
    if (face === 0) { ox = mx - 1; ay = 1; } else if (face === 1) { ox = mx + 1; ay = 1; } else if (face === 2) { oy = my - 1; ax = 1; } else { oy = my + 1; ax = 1; }
    const lo = u < 0.17, nx = ox - (lo ? ax : -ax), ny = oy - (lo ? ay : -ay);
    if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && SOLID[ny * MW + nx] === 1) {
      const e = lo ? u : 1 - u, q = e / 0.17, kk = 0.62 + 0.38 * q * q * (3 - 2 * q); return (kk * 256) | 0;
    }
    return 0;
  }
  function column(col, r0, r1, d, hor, eye, def, u, wint, key, side, zb, zt, sr, sg, sb, lr0, lg0, lb0, w, fz) {
    if (zb === undefined) zb = -99; if (zt === undefined) zt = 99;
    const sideK = side === 0 ? 1.0 : 0.86;
    let hk = d * HZR; if (hk > HZM) hk = HZM; const ik = 1 - hk;
    const ar = HZ[0] * hk, ag = HZ[1] * hk, ab = HZ[2] * hk;
    const base = def.base; let bd = base.d;
    const dec = WDEC.get(key);
    const near = NEAR8 && d < 2 && base.w === 64 && !(base.h && base.h !== 64) && bd.length === 4096 && !dec;
    const K = near ? 0 : cornerK(u, key);
    let bw = 64, bper = 1, bhm = 63.99, bh64 = true, tu;
    if (near) { bd = hiOf(bd); bw = 256; bhm = 255.99; tu = (u * 256) | 0; }
    else { bh64 = !M53B || base.h === 64 || !base.h || base.w !== 64; if (!bh64) { bper = 64 / base.h; bhm = base.h - 0.01; } tu = (u * 64) | 0; }
    const tall = def.tall; let td = null, tw = 0, th = 0, tz0 = 0, tz1 = 0, trep = false, tallU = 0;
    if (tall) {
      let uu = u; if (tall.span) uu = ((side === 0 ? 0 : (wint - tall.x0)) + u) / tall.span;
      td = tall.t.d; tw = tall.t.w; th = tall.t.h; tz0 = tall.z0; tz1 = tall.z1; trep = !!tall.rep;
      tallU = Math.max(0, Math.min(tw - 1, (uu * tw) | 0));
    }
    const du = (u * DEC) | 0, hdf = RK > 1 && !!(window.M20M && M20M.hdfix), cc = hdf ? (col / RK) | 0 : col;
    const P = PIX, Z = ZB, E = EW, ep = EP;
    let top = r0;
    const banded = w >= 0.04, sc = ep / d, jit = JIT[((col / RK) | 0) & 3];
    let e = banded ? NB : 0;
    while (top < r1) {
      let bot = r1, lr = sr * sideK * ik, lg = sg * sideK * ik, lb = sb * sideK * ik;
      if (banded) {
        if (e > 0) { bot = Math.ceil(hor - (fz + EDGES[e - 1] + jit - eye) * sc); if (bot <= top) { e--; continue; } if (bot > r1) bot = r1; }
        const k = w * BK[e]; e--;
        lr = (sr + lr0 * k) * sideK * ik; lg = (sg + lg0 * k * k) * sideK * ik; lb = (sb + lb0 * k) * sideK * ik;
      }
      const dz = d / ep;
      let z = eye + (hor - (top + 0.5)) * dz;
      let lastP = -1, lastCol = 0;
      for (let r = top, ix = top * E + col; r < bot; r++, ix += E, z -= dz) {
        let p;
        if (td !== null && z >= tz0 && (z < tz1 || trep)) {
          let tf = (tz1 - z) / (tz1 - tz0); if (tf < 0) { let fi = tf | 0; if (fi > tf) fi--; tf -= fi; }
          const ti = (tf * th) | 0;
          p = td[(ti < th ? ti : th - 1) * tw + tallU];
        } else {
          const zz = bh64 ? z : z * bper; let zi = zz | 0; if (zi > zz) zi--;
          p = bd[(((1 - (zz - zi)) * bhm) | 0) * bw + tu];
        }
        if (dec) { const row = ((WZ0 - z) * DEC) | 0; if (row >= 0 && row < 128) { const a = dec[row * DEC + du]; if (a > 20) { const bc = BLOODC[a]; p = 0xff000000 | (a > 100 ? bc : ((((p & 0xff) + (bc & 0xff)) >> 1) | ((((p >> 8) & 0xff) >> 2) << 8) | (((((p >> 16) & 0xff) + ((bc >> 16) & 0xff)) >> 2) << 16))); } } }
        let ao = 1; const hz = z - zb; if (hz < 0.5) ao = 0.58 + 0.42 * (hz < 0 ? 0 : hz * 2);
        const tz = zt - z; if (zt < 50 && tz < 0.35) ao *= 0.8 + 0.2 * (tz / 0.35);
        if (ao < 1) { const rr = hdf ? (r / RK) | 0 : r; ao += ((rr + cc) & 1) ? 0.03 : 0; shadeK(ix, p, d, lr * ao, lg * ao, lb * ao, ar, ag, ab, ik); }
        else if ((p >>> 24) !== 250) {
          if (p !== lastP) {
            let R = (p & 255) * lr + ar, G_ = ((p >> 8) & 255) * lg + ag, B = ((p >> 16) & 255) * lb + ab;
            if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255;
            lastCol = 0xff000000 | (B << 16) | (G_ << 8) | R; lastP = p;
          }
          P[ix] = lastCol; Z[ix] = d;
        } else shadeK(ix, p, d, lr, lg, lb, ar, ag, ab, ik);
      }
      top = bot;
    }
    if (K) for (let r = r0, ix = r0 * E + col; r < r1; r++, ix += E) { const p = P[ix]; P[ix] = (p & 0xff000000) | ((((p >> 16) & 255) * K >> 8) << 16) | ((((p >> 8) & 255) * K >> 8) << 8) | ((p & 255) * K >> 8); }
  }
  function hookLA() {
    const _df = drawFace, _la = lightAt;
    const df = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt) {
      if (!inW) return _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);
      const R = act;
      const WD = R !== null && key >= 0 && key < R.F.length && R.F[key] && def ? (DEFS.get(def) || lazyDef(def)) : null;
      if (!WD || !WD.A) { mode = 2; const r = _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt); mode = 0; return r; }
      const W = R.W; let p = u * FS - 0.5; if (!(p > -1 && p < FS)) p = 0;
      const q = Math.floor(p), t = p - q, st = (key & 3) < 2 ? MW * 4 : 4;
      let i0 = (key * FS + q) * 8, i1 = i0 + 8;
      if (q < 0) { const nk = key - st; i0 = nk >= 0 && R.F[nk] ? (nk * FS + FS - 1) * 8 : i1; }
      else if (q >= FS - 1) { const nk = key + st; i1 = nk < R.F.length && R.F[nk] ? nk * FS * 8 : i0; }
      const sr = W[i0] + (W[i1] - W[i0]) * t, sg = W[i0 + 1] + (W[i1 + 1] - W[i0 + 1]) * t, sb = W[i0 + 2] + (W[i1 + 2] - W[i0 + 2]) * t;
      const w = W[i0 + 6] + (W[i1 + 6] - W[i0 + 6]) * t;
      const nd = WD.def;
      if (FAST) {
        try {
          if (w < 0.04) column(col, r0, r1, d, hor, eye, nd, u, wint, key, side, zb, zt, sr, sg, sb, 0, 0, 0, 0, 0);
          else column(col, r0, r1, d, hor, eye, nd, u, wint, key, side, zb, zt, sr, sg, sb, W[i0 + 3] + (W[i1 + 3] - W[i0 + 3]) * t - sr, W[i0 + 4] + (W[i1 + 4] - W[i0 + 4]) * t - sg, W[i0 + 5] + (W[i1 + 5] - W[i0 + 5]) * t - sb, w, W[i0 + 7] || W[i1 + 7]);
          return;
        } catch (err) { fail('column', err); M.slow = true; FAST = false; }
      }
      if (w < 0.04) { mode = 1; fr = sr; fg = sg; fb = sb; const r = _df(col, r0, r1, d, hor, eye, nd, u, wint, key, hx, hy, side, zb, zt); mode = 0; return r; }
      const lr = W[i0 + 3] + (W[i1 + 3] - W[i0 + 3]) * t - sr, lg = W[i0 + 4] + (W[i1 + 4] - W[i0 + 4]) * t - sg, lb = W[i0 + 5] + (W[i1 + 5] - W[i0 + 5]) * t - sb;
      const fz = W[i0 + 7] || W[i1 + 7], sc = EP / d;
      // slight per-column offset of band edges hides steps
      const jit = JIT[((col / RK) | 0) & 3];
      let top = r0, res;
      for (let e = NB; e >= 0 && top < r1; e--) {
        let bot = e > 0 ? Math.ceil(hor - (fz + EDGES[e - 1] + jit - eye) * sc) : r1;
        if (bot <= top) continue; if (bot > r1) bot = r1;
        const k = w * BK[e];
        mode = 1; fr = sr + lr * k; fg = sg + lg * k * k; fb = sb + lb * k;
        res = _df(col, top, bot, d, hor, eye, nd, u, wint, key, hx, hy, side, zb, zt);
        top = bot;
      }
      mode = 0; return res;
    };
    const la = function (x, y, out) {
      if (!inW || mode === 0) return _la(x, y, out);   // sprites and everything outside the world pass read the untouched light
      if (mode === 1) { out[0] = fr; out[1] = fg; out[2] = fb; return out; }
      const o = out;
      const R = act; LMr = R.a[0]; LMg = R.a[1]; LMb = R.a[2];
      try { _la(x, y, o); } finally { LMr = R.p[0]; LMg = R.p[1]; LMb = R.p[2]; }
      o[0] = Math.max(0, o[0] * 0.8); o[1] = Math.max(0, o[1] * 0.8); o[2] = Math.max(0, o[2] * 0.8);
      return o;
    };
    cp(_df, df); df._fndS83 = 1; drawFace = df;
    cp(_la, la); la._fndS83 = 1; lightAt = la;
  }
  function hookRA() {
    const _ra = renderAtmos;
    const w = function (cam) {
      const r = _ra.apply(this, arguments);
      if (MP && !dead && M.live && curLv === LEVEL && curSo === SOLID) { try { if (inRun()) drawEmbers(cam); } catch (e) { bail('embers', e); } }
      return r;
    };
    cp(_ra, w); w._fndS83 = 1; renderAtmos = w;
  }
  try {
    if (typeof renderWorld !== 'function' || typeof lightAt !== 'function' || typeof drawFace !== 'function' || typeof HAZE === 'undefined' || typeof hazeVivid !== 'function') return;
    hookLA(); hookRW();
    if (K.embers && typeof renderAtmos === 'function') hookRA();
  } catch (e) { bail('install', e); }
})();
