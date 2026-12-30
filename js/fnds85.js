'use strict';
// ===== fndS85a: wall texture richness (stages 2-10) + carved gothic stone surrounds on doorways/archways. VISUAL ONLY. PREVIEW.
//   ?fndS85=0      master off = fndS84a exactly (no hooks installed)
//   ?fndS85wall=0  wall texture richness off
//   ?fndS85arch=0  doorway/arch surrounds off
// Enriches dressed base wall textures (WALLDEFS 0/1) ONCE per stage on first world entry (after m30/fndC4/m21art dress,
// before fndJ variants copy them and before fndS83 bakes), and restores pristine originals on Stage 1, Hub, Title,
// Side Floors, Abyss, or live off.
// Zero per-frame texture swaps, zero per-frame allocation, no collectSprites wrapper, no gameplay/hitbox/timing/weapon changes.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS85');
  const K = { wall: !off && !z('fndS85wall'), arch: !off && !z('fndS85arch') };
  const M = window.FNDS85 = {
    v: 'fndS85a', on: !off, k: K, live: true, active: false, theme: '',
    n: { builds: 0, stages: 0, tex: 0, restores: 0, jambs: 0, err: 0 }, err: []
  };
  M.st = () => ({ v: M.v, on: M.on, theme: M.theme, active: !!M.active, live: M.live, n: Object.assign({}, M.n), err: M.err.slice() });
  M.set = v => { M.live = !!v; if (!M.live) restoreAll(); else syncStage(true); };
  if (off) return;

  const fail = (w, e) => { M.n.err++; if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (_) {} } return b; };
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof G !== 'undefined' && G.state !== 'title' && typeof LEVEL !== 'undefined' && !!LEVEL && LEVEL.kind !== 'hub';

  function curTheme() {
    if (window.M20 && M20.FL && M20.FL.cur) return 'floor';
    if (typeof abyssDepth === 'function' && abyssDepth() > 0) return 'abyss';
    const n = (typeof RUN !== 'undefined' && (RUN.stage | 0)) || 0;
    let cfg = typeof RUN !== 'undefined' ? RUN.cfg : null;
    if (!cfg || cfg.n !== n) cfg = typeof stageCfg === 'function' ? stageCfg(n) : null;
    if (!cfg || cfg.m13sanct) return '';
    return cfg.theme || '';
  }

  function eligible() {
    if (dead || !M.live || !inRun()) return '';
    const st = RUN.stage | 0;
    if (st < 2) return '';
    const th = curTheme();
    if (!th || th === 'nave' || th === 'floor' || th === 'abyss') return '';
    return th;
  }

  function hsh(a, b, c) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  // ---------------- wall richness (once per stage, zero per-frame cost) ----------------
  function enrich(src, w, h, seed, strength) {
    const N = w * h, out = new Uint32Array(N);
    const lum = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const q = src[i];
      lum[i] = 0.299 * (q & 255) + 0.587 * ((q >> 8) & 255) + 0.114 * ((q >> 16) & 255);
    }
    // local 5x5 tileable mean to detect mortar/seams relative to neighbourhood
    const loc = new Float32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const yy = (y + dy + h) % h;
        for (let dx = -2; dx <= 2; dx++) s += lum[yy * w + ((x + dx + w) % w)];
      }
      loc[y * w + x] = s / 25;
    }
    let m0 = 0, m1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = src[i], al = q >>> 24;
      if (al < 128 || al === 250) { out[i] = q; continue; }
      let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
      const l = lum[i], lm = loc[i];
      const rel = lm > 1 ? l / lm : 1;
      let mul = 1, add = 0;
      if (rel < 0.88) {
        // mortar / seam: deepen for chiseled depth
        mul *= 1 - 0.52 * strength * cl((0.88 - rel) / 0.30, 0.4, 1);
      } else {
        const up = lum[((y - 1 + h) % h) * w + x], lf = lum[y * w + ((x - 1 + w) % w)];
        if ((lm > 1 && up / lm < 0.82) || (lm > 1 && lf / lm < 0.82)) {
          // top/left stone bevel highlight (multiplicative to preserve exact stage palette)
          mul *= 1 + 0.34 * strength; add += 4 * strength;
        }
        const dn = lum[((y + 1) % h) * w + x], rt = lum[y * w + ((x + 1) % w)];
        if ((lm > 1 && dn / lm < 0.82) || (lm > 1 && rt / lm < 0.82)) {
          mul *= 1 - 0.20 * strength;
        }
        // pixel-art grit (1px + 2px variation)
        const g1 = (hsh(x, y, seed) - 0.5) * 0.14 * strength;
        const g2 = (hsh(x >> 1, y >> 1, seed + 5) - 0.5) * 0.06 * strength;
        mul *= 1 + g1 + g2;
        // subtle sparse chiseled nicks with faint highlight lip beneath
        const c = hsh(x >> 1, y >> 1, seed + 11);
        if (c > 0.965) mul *= 1 - 0.28 * strength;
        else if (hsh(x >> 1, (y >> 1) - 1, seed + 11) > 0.972) mul *= 1 + 0.10 * strength;
        // gentle stone mottling
        const wv = hsh(x >> 3, y >> 3, seed + 23) - 0.5;
        mul *= 1 + wv * 0.09 * strength;
        // carved gothic inset panel line every 32px on stone faces
        const cx = x & 31, cy = y & 31;
        if (hsh(x >> 5, y >> 5, seed + 31) > 0.45) {
          if ((cx === 6 || cx === 25) && cy >= 6 && cy <= 25) mul *= 1 - 0.28 * strength;
          if ((cy === 6 || cy === 25) && cx >= 6 && cx <= 25) mul *= 1 - 0.28 * strength;
          if ((cx === 7 && cy >= 7 && cy <= 24) || (cy === 7 && cx >= 7 && cx <= 24)) mul *= 1 + 0.12 * strength;
        }
      }
      r = r * mul + add; g = g * mul + add; b = b * mul + add;
      m0 += l; m1 += 0.299 * r + 0.587 * g + 0.114 * b;
      out[i] = (al << 24) | (cl(b, 0, 255) << 16) | (cl(g, 0, 255) << 8) | cl(r, 0, 255);
    }
    const k = m1 > 1 ? cl(m0 / m1, 0.94, 1.06) : 1;
    if (k !== 1) for (let i = 0; i < N; i++) {
      const q = out[i], al = q >>> 24; if (al < 128 || al === 250) continue;
      out[i] = (al << 24) | (cl(((q >> 16) & 255) * k, 0, 255) << 16) | (cl(((q >> 8) & 255) * k, 0, 255) << 8) | cl((q & 255) * k, 0, 255);
    }
    return out;
  }

  // Pristine originals saved per Texture object; enriched buffers cached per original Uint32Array
  const ORIG = new WeakMap();
  const CACHE = new WeakMap();
  const ACTIVE = [];
  let curLv = null, curSo = null, curWD = null, curB0 = null, curB1 = null, curTh = '', inW = false, dead = false;

  function restoreAll() {
    if (!ACTIVE.length) return;
    for (let i = 0; i < ACTIVE.length; i++) {
      const t = ACTIVE[i], o = ORIG.get(t);
      if (!t || !o) continue;
      t.d = o.d;
      if (o.hadO) t.m38o = o.m38o; else if (t.m38o !== undefined) t.m38o = undefined;
      if (o.hadF) t.m38f = o.m38f; else if (t.m38f !== undefined) t.m38f = undefined;
      if (o.hadM1) t._m21m1 = o.m1; else if (t._m21m1 !== undefined) t._m21m1 = undefined;
      if (o.hadM2) t._m21m2 = o.m2; else if (t._m21m2 !== undefined) t._m21m2 = undefined;
      if (o.hadM39) t._m39m = o.m39; else if (t._m39m !== undefined) t._m39m = undefined;
    }
    ACTIVE.length = 0;
    curB0 = null; curB1 = null;
    M.n.tex = 0;
    M.n.restores++;
    if (window.FNDS86 && typeof FNDS86._onRestore === 'function') FNDS86._onRestore();
  }

  // ---------------- doorway / arch surrounds (precomputed per-stage mask) ----------------
  let JMASK = null, JTOP = null;

  function buildJambMask() {
    JMASK = null; JTOP = null;
    if (!K.arch || typeof SOLID === 'undefined' || !SOLID || typeof MW === 'undefined' || typeof MH === 'undefined') return;
    const NC = MW * MH;
    const mask = new Uint8Array(NC * 4);
    const topH = new Float32Array(NC * 4);
    const doorCells = new Uint8Array(NC);
    if (typeof LEVEL !== 'undefined' && LEVEL && LEVEL.doors) {
      const D = LEVEL.doors;
      for (const dk of Object.keys(D)) {
        const dd = D[dk];
        if (dd && dd.x != null && dd.y != null) {
          const ci = (dd.y | 0) * MW + (dd.x | 0);
          if (ci >= 0 && ci < NC) doorCells[ci] = 1;
        }
      }
    }
    const openOrDoor = c => c >= 0 && c < NC && (SOLID[c] !== 1 || doorCells[c] === 1);
    const openOnly = c => c >= 0 && c < NC && SOLID[c] !== 1;
    const hasCH = typeof CH !== 'undefined' && CH && typeof FH !== 'undefined' && FH;

    for (let my = 0; my < MH; my++) for (let mx = 0; mx < MW; mx++) {
      const ni = my * MW + mx;
      if (SOLID[ni] !== 1 || doorCells[ni]) continue;
      const def = typeof WALLDEFS !== 'undefined' && WALLDEFS && typeof WT !== 'undefined' ? WALLDEFS[WT[ni]] : null;
      if (def && def.tall) continue;
      for (let face = 0; face < 4; face++) {
        let fx, fy, tx, ty;
        if (face === 0) { fx = -1; fy = 0; } else if (face === 1) { fx = 1; fy = 0; }
        else if (face === 2) { fx = 0; fy = -1; } else { fx = 0; fy = 1; }
        if (face < 2) { tx = 0; ty = 1; } else { tx = 1; ty = 0; }
        const fmx = mx + fx, fmy = my + fy;
        if (fmx < 0 || fmy < 0 || fmx >= MW || fmy >= MH || !openOnly(fmy * MW + fmx)) continue;
        let m = 0, th = 3.2;
        for (let e = 0; e < 2; e++) {
          const sg = e === 0 ? -1 : 1;
          const nx = mx + tx * sg, ny = my + ty * sg;
          if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
          const n = ny * MW + nx;
          if (!openOrDoor(n)) continue;
          const fxx = nx + fx, fyy = ny + fy, bxx = nx - fx, byy = ny - fy;
          if (fxx < 0 || fyy < 0 || fxx >= MW || fyy >= MH || bxx < 0 || byy < 0 || bxx >= MW || byy >= MH) continue;
          if (!openOnly(fyy * MW + fxx) || !openOnly(byy * MW + bxx)) continue;
          if (hasCH && !doorCells[n] && CH[n] - FH[n] < 1.0) continue;
          m |= (e === 0 ? 1 : 2);
          if (hasCH) th = Math.min(CH[fmy * MW + fmx], doorCells[n] ? CH[fmy * MW + fmx] : CH[n]);
        }
        if (m) {
          const key = (ni << 2) | face;
          mask[key] = m;
          topH[key] = th > 1.5 ? th : 3.2;
        }
      }
    }
    JMASK = mask; JTOP = topH;
  }

  function syncStage(force) {
    if (dead) return;
    const th = eligible();
    M.theme = th;
    if (!th) {
      restoreAll();
      JMASK = null; JTOP = null;
      curLv = typeof LEVEL !== 'undefined' ? LEVEL : null;
      curSo = typeof SOLID !== 'undefined' ? SOLID : null;
      curWD = typeof WALLDEFS !== 'undefined' ? WALLDEFS : null;
      curTh = '';
      M.active = false;
      return;
    }
    const lv = typeof LEVEL !== 'undefined' ? LEVEL : null;
    const so = typeof SOLID !== 'undefined' ? SOLID : null;
    const wd = typeof WALLDEFS !== 'undefined' ? WALLDEFS : null;
    const b0 = wd && wd[0] ? wd[0].base : null;
    const b1 = wd && wd[1] ? wd[1].base : null;
    if (!force && lv === curLv && so === curSo && wd === curWD && b0 === curB0 && b1 === curB1 && th === curTh) return;

    restoreAll();
    curLv = lv; curSo = so; curWD = wd; curB0 = b0; curB1 = b1; curTh = th;
    M.active = true;
    M.n.stages++;

    if (K.wall && wd) {
      const st = RUN.stage | 0;
      const seed = th.length * 37 + st * 101;
      // Slightly gentler strength on red stages (3, 5, 6, 8) because fndS83 carrier boosts contrast
      const isRed = (st === 3 || st === 5 || st === 6 || st === 8);
      const strength = isRed ? 0.85 : 0.95;
      let count = 0;
      for (let wi = 0; wi < 2; wi++) {
        const def = wd[wi];
        const t = def && def.base;
        if (!t || !t.d || t.w !== 64 || !(t.h === 64 || t.h === 128)) continue;
        if (ACTIVE.indexOf(t) >= 0) continue;
        let o = ORIG.get(t);
        if (!o) {
          o = {
            d: t.d,
            hadO: 'm38o' in t, m38o: t.m38o,
            hadF: 'm38f' in t, m38f: t.m38f,
            hadM1: '_m21m1' in t, m1: t._m21m1,
            hadM2: '_m21m2' in t, m2: t._m21m2,
            hadM39: '_m39m' in t, m39: t._m39m
          };
          ORIG.set(t, o);
        }
        // Enrich the current dressed pixel data (preserving m21art & m38 colour/moss/seam)
        let e = CACHE.get(o.d);
        if (!e) {
          e = enrich(o.d, t.w, t.h, seed + wi * 17, strength);
          CACHE.set(o.d, e);
          M.n.builds++;
        }
        t.d = e;
        // If m38 already ran on this dressed texture, update m38f to match enriched d (keep m38o intact for fndC4!)
        if (t.m38f) t.m38f = e;
        if (t._m21m1 !== undefined) t._m21m1 = undefined;
        if (t._m21m2 !== undefined) t._m21m2 = undefined;
        if (t._m39m !== undefined) t._m39m = undefined;
        ACTIVE.push(t);
        count++;
      }
      M.n.tex = count;
    }

    if (K.arch) {
      try { buildJambMask(); } catch (e) { fail('jambMask', e); JMASK = null; }
    }
    if (window.FNDS86 && typeof FNDS86._onS85 === 'function') FNDS86._onS85();
  }

  // Carved gothic stone pilaster profile across k = 0..15 texels from the opening edge:
  // 0: deep reveal shadow | 1: chamfer shadow | 2-3: outer carved bevel highlight | 4: gothic flute groove
  // 5-9: coursed ashlar stone face | 10: inner groove | 11: inner fillet highlight | 12: outer bevel shadow
  const SHAFT_M = [0.34, 0.54, 1.44, 1.28, 0.50, 1.12, 1.07, 1.04, 1.09, 1.02, 0.52, 1.26, 0.48, 0.66, 0.84, 1.0];
  const SHAFT_A = [0, 0, 14, 8, 0, 4, 2, 2, 3, 0, 0, 8, 0, 0, 0, 0];

  function paintJambs(col, r0, r1, d, hor, eye, u, mask, topZ) {
    const step = 1 / 64;
    let e0 = -1, e1 = -1;
    if ((mask & 1) && u < 17.5 * step) e0 = u;
    if ((mask & 2) && u > 1 - 17.5 * step) e1 = 1 - u;
    if (e0 < 0 && e1 < 0) return;

    const span = r1 - r0;
    if (span <= 0) return;

    // Sample 3 vertical anchor colours from this column so the carved stone inherits exact baked lighting,
    // fndS83 firelight bands, and distance fog while smoothing out the underlying brick mortar
    const rA = r0 + (span >> 3), rB = r0 + (span >> 1), rC = r1 - 1 - (span >> 3);
    const pA = PIX[rA * EW + col], pB = PIX[rB * EW + col], pC = PIX[rC * EW + col];
    const aR = pA & 255, aG = (pA >> 8) & 255, aB = (pA >> 16) & 255;
    const bR = pB & 255, bG = (pB >> 8) & 255, bB = (pB >> 16) & 255;
    const cR = pC & 255, cG = (pC >> 8) & 255, cB = (pC >> 16) & 255;
    const invHalf = 2 / Math.max(1, span);
    const hz = d / EP;
    const capLo = topZ - 0.62, capHi = topZ - 0.08;

    for (let r = r0; r < r1; r++) {
      const ix = r * EW + col;
      if (ZB[ix] !== d && Math.abs(ZB[ix] - d) > 1e-3) continue;
      const zz = eye + (hor - (r + 0.5)) * hz;

      let k = 17;
      if (e0 >= 0) { const k0 = (e0 / step) | 0; if (k0 < k) k = k0; }
      if (e1 >= 0) { const k1 = (e1 / step) | 0; if (k1 < k) k = k1; }
      if (k > 16) continue;

      const isPlinth = zz < 0.42;
      const isCap = zz > capLo && zz < capHi;
      const courseF = zz / 0.44;
      const cIdx = Math.floor(courseF);
      const cPos = courseF - cIdx;
      const quoin = (cIdx & 1) === 1;

      // Effective pilaster width: shaft 12px, quoin courses +2px, plinth +2px, capital +3px
      let maxK = quoin ? 14 : 12;
      if (isPlinth) maxK = 14;
      if (isCap) maxK = 15;

      if (k > maxK + 2) continue;

      const p = PIX[ix];
      const oR = p & 255, oG = (p >> 8) & 255, oB = (p >> 16) & 255;

      // Cast shadow onto adjacent brick wall (2 texels outside the carved stone)
      if (k > maxK) {
        const smul = k === maxK + 1 ? 0.62 : 0.82;
        PIX[ix] = (p & 0xff000000) | (((oB * smul) | 0) << 16) | (((oG * smul) | 0) << 8) | ((oR * smul) | 0);
        continue;
      }

      const t = (r - r0) * invHalf;
      let sR, sG, sB;
      if (t < 1) {
        sR = aR + (bR - aR) * t; sG = aG + (bG - aG) * t; sB = aB + (bB - aB) * t;
      } else {
        const u2 = t - 1;
        sR = bR + (cR - bR) * u2; sG = bG + (cG - bG) * u2; sB = bB + (cB - bB) * u2;
      }
      // Dress stone slightly (18% desat) in the exact stage palette, 65% smoothed + 35% pixel
      const sl = 0.299 * sR + 0.587 * sG + 0.114 * sB;
      sR = (sR * 0.82 + sl * 0.18) * 0.65 + oR * 0.35;
      sG = (sG * 0.82 + sl * 0.18) * 0.65 + oG * 0.35;
      sB = (sB * 0.82 + sl * 0.18) * 0.65 + oB * 0.35;

      let mul, add;
      if (k === maxK) {
        mul = 0.46; add = 0;
      } else if (k === maxK - 1) {
        mul = 1.28; add = 8;
      } else if (k === maxK - 2 && maxK >= 12) {
        mul = 0.54; add = 0;
      } else {
        mul = SHAFT_M[k]; add = SHAFT_A[k];
      }

      if (isPlinth) {
        if (zz > 0.36) { mul = Math.max(mul, 1.22) * 1.15; add += 8; }
        else if (zz > 0.31) { mul = 0.44; add = 0; }
        else { mul *= 0.88; }
      } else if (isCap) {
        const cz = zz - capLo;
        if (cz < 0.06 || (cz > 0.24 && cz < 0.30) || cz > 0.48) { mul = 0.44; add = 0; }
        else if ((cz >= 0.06 && cz < 0.13) || (cz >= 0.30 && cz < 0.38)) { mul = Math.max(mul, 1.18) * 1.18; add += 10; }
        else { mul *= 1.06; }
      } else if (k >= 2 && k < maxK) {
        if (cPos < 0.09) {
          // Crisp horizontal ashlar mortar joint cutting cleanly across the stone block
          mul = 0.42; add = 0;
        } else if (cPos < 0.18) {
          // Chiseled top bevel highlight below each mortar joint
          mul *= 1.22; add += 5;
        } else if (cPos > 0.91) {
          // Bottom bevel shadow of stone block
          mul *= 0.78;
        } else {
          mul *= quoin ? 1.05 : 0.96;
          const gr = (hsh(k, (zz * 22) | 0, 19) - 0.5) * 0.18;
          mul *= 1 + gr;
        }
      }

      let R = sR * mul + add, G2 = sG * mul + add, B = sB * mul + add;
      if (R > 255) R = 255; else if (R < 0) R = 0;
      if (G2 > 255) G2 = 255; else if (G2 < 0) G2 = 0;
      if (B > 255) B = 255; else if (B < 0) B = 0;
      PIX[ix] = (p & 0xff000000) | ((B | 0) << 16) | ((G2 | 0) << 8) | (R | 0);
    }
    M.n.jambs++;
  }

  function install() {
    // Restore originals before any stage/level/hub build so Engine.tex is always pristine
    if (typeof buildStage === 'function' && !buildStage._fndS85) {
      const _bs = buildStage;
      const bs = function () { restoreAll(); return _bs.apply(this, arguments); };
      cp(_bs, bs); bs._fndS85 = 1; buildStage = bs;
    }
    if (typeof buildLevel === 'function' && !buildLevel._fndS85) {
      const _bl = buildLevel;
      const bl = function () { restoreAll(); return _bl.apply(this, arguments); };
      cp(_bl, bl); bl._fndS85 = 1; buildLevel = bl;
    }
    if (typeof buildChapel === 'function' && !buildChapel._fndS85) {
      const _bc = buildChapel;
      const bc = function () { restoreAll(); return _bc.apply(this, arguments); };
      cp(_bc, bc); bc._fndS85 = 1; buildChapel = bc;
    }

    if (typeof renderWorld !== 'function') return;
    const _rw = renderWorld;
    const rw = function (cam) {
      if (dead || !M.live || !inRun()) {
        if (ACTIVE.length) restoreAll();
        M.active = false;
        return _rw.apply(this, arguments);
      }
      const th = eligible();
      M.theme = th;
      if (!th) {
        if (ACTIVE.length) restoreAll();
        M.active = false;
        return _rw.apply(this, arguments);
      }
      M.active = true; inW = true;
      try { return _rw.apply(this, arguments); }
      finally { inW = false; }
    };
    cp(_rw, rw); rw._fndS85 = 1; renderWorld = rw;

    // Hook hazeVivid: runs inside engine renderWorld AFTER m30/fndC4/m21art.dress(),
    // and BEFORE engine reads M34V.w (fndJ variants) and BEFORE fndS83 bakes on frame 2!
    if (typeof hazeVivid === 'function') {
      const _hv = hazeVivid;
      const hv = function () {
        if (inW && !dead && M.live) {
          const wd = typeof WALLDEFS !== 'undefined' ? WALLDEFS : null;
          const b0 = wd && wd[0] ? wd[0].base : null;
          const b1 = wd && wd[1] ? wd[1].base : null;
          if (LEVEL !== curLv || SOLID !== curSo || wd !== curWD || b0 !== curB0 || b1 !== curB1 || M.theme !== curTh) {
            try { syncStage(false); } catch (e) { fail('sync', e); restoreAll(); }
          }
        }
        return _hv.apply(this, arguments);
      };
      cp(_hv, hv); hv._fndS85 = 1; hazeVivid = hv;
    }

    if (K.arch && typeof drawFace === 'function') {
      const _df = drawFace;
      const df = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt) {
        const res = _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);
        if (inW && key >= 0 && d < 14 && JMASK && key < JMASK.length && !(def && def.tall)) {
          const m = JMASK[key];
          if (m) {
            try { paintJambs(col, r0, r1, d, hor, eye, u, m, zt !== undefined ? zt : JTOP[key]); }
            catch (e) { fail('arch', e); dead = true; }
          }
        }
        return res;
      };
      cp(_df, df); df._fndS85 = 1; drawFace = df;
    }
  }
  try { install(); } catch (e) { fail('install', e); }
})();
