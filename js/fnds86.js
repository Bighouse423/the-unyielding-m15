'use strict';
// ===== fndS86a: graphics mockup options on top of fndS85a. VISUAL ONLY. PREVIEW.
//   ?fndS86=A   "Master Mason": deeper chiseled ashlar stone blocks, crisp bevels & undercut shadows,
//               and wide carved gothic lancet pilasters + stepped capitals/plinths at doorways.
//   ?fndS86=B   "Weathered Palette": A + clear per-block value and hue/temperature variation + tasteful crevice weathering
//               so walls read as hand-laid varied masonry instead of tiled blocks.
//   ?fndS86=C   "Torchlit": B + crisp warm golden-amber light pools baked onto wall masonry around wall torches (and jade-emerald
//               around green torches), spanning adjacent wall tiles with zero bloom/haze and zero per-frame cost.
//   ?fndS86=0 or no flag: off = fndS85a exactly (nothing installed).
// Stages 2-10 only. Zero per-frame allocation, no collectSprites wrapper, no gameplay/hitbox/timing/weapon changes.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const m = /[?&]fndS86=([A-Ca-c])(&|$)/.exec(Q);
  const OPT = m ? m[1].toUpperCase() : '';
  const M = window.FNDS86 = {
    v: 'fndS86a', opt: OPT, on: !!OPT, live: true, active: false,
    n: { builds: 0, stages: 0, tex: 0, restores: 0, torchCells: 0, jambs: 0, err: 0 }, err: []
  };
  M.st = () => ({ v: M.v, opt: M.opt, on: M.on, active: M.active, n: Object.assign({}, M.n), err: M.err.slice() });
  if (!OPT) return;
  const LV = OPT === 'A' ? 1 : OPT === 'B' ? 2 : 3;
  const fail = (w, e) => { M.n.err++; if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (_) {} } return b; };
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  function hsh(a, b, c) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  // ---------------- block segmentation (mortar = locally dark) ----------------
  function segment(src, w, h) {
    const N = w * h, lum = new Float32Array(N), loc = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const q = src[i];
      lum[i] = 0.299 * (q & 255) + 0.587 * ((q >> 8) & 255) + 0.114 * ((q >> 16) & 255);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const yy = (y + dy + h) % h;
        for (let dx = -2; dx <= 2; dx++) s += lum[yy * w + ((x + dx + w) % w)];
      }
      loc[y * w + x] = s / 25;
    }
    const mort = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const al = src[i] >>> 24;
      mort[i] = (al < 128 || al === 250 || (loc[i] > 1 && lum[i] / loc[i] < 0.87)) ? 1 : 0;
    }
    const lab = new Int32Array(N).fill(-1), stack = new Int32Array(N);
    let nc = 0;
    for (let s0 = 0; s0 < N; s0++) {
      if (mort[s0] || lab[s0] >= 0) continue;
      let sp = 0; stack[sp++] = s0; lab[s0] = nc;
      while (sp) {
        const i = stack[--sp], x = i % w, y = (i / w) | 0;
        const n0 = y * w + ((x + 1) % w), n1 = y * w + ((x - 1 + w) % w);
        const n2 = ((y + 1) % h) * w + x, n3 = ((y - 1 + h) % h) * w + x;
        if (!mort[n0] && lab[n0] < 0) { lab[n0] = nc; stack[sp++] = n0; }
        if (!mort[n1] && lab[n1] < 0) { lab[n1] = nc; stack[sp++] = n1; }
        if (!mort[n2] && lab[n2] < 0) { lab[n2] = nc; stack[sp++] = n2; }
        if (!mort[n3] && lab[n3] < 0) { lab[n3] = nc; stack[sp++] = n3; }
      }
      nc++;
    }
    const dist = new Uint8Array(N);
    for (let i = 0; i < N; i++) dist[i] = mort[i] ? 0 : 9;
    for (let pass = 0; pass < 3; pass++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!dist[i]) continue;
      let d = dist[i];
      const a = dist[y * w + ((x - 1 + w) % w)], b = dist[((y - 1 + h) % h) * w + x];
      const c = dist[y * w + ((x + 1) % w)], e = dist[((y + 1) % h) * w + x];
      if (a + 1 < d) d = a + 1; if (b + 1 < d) d = b + 1;
      if (c + 1 < d) d = c + 1; if (e + 1 < d) d = e + 1;
      dist[i] = d;
    }
    const size = new Int32Array(nc);
    for (let i = 0; i < N; i++) if (lab[i] >= 0) size[lab[i]]++;
    return { lum, mort, lab, nc, dist, size };
  }

  function enrich(src, w, h, seed, lv, isRed) {
    const N = w * h, out = new Uint32Array(N);
    const S = segment(src, w, h);
    const { lum, mort, lab, nc, dist, size } = S;

    // Per-block variation tables for Option B/C
    const bVal = new Float32Array(nc + 64), bWarm = new Float32Array(nc + 64), bWeath = new Uint8Array(nc + 64);
    for (let k = 0; k < nc + 64; k++) {
      const r1 = hsh(k, 1, seed + 71), r2 = hsh(k, 2, seed + 72), r3 = hsh(k, 3, seed + 73);
      let v = 1 + (r1 - 0.5) * 0.56;
      if (r3 > 0.80) v *= 0.78;
      else if (r3 < 0.16) v *= 1.16;
      bVal[k] = cl(v, 0.64, 1.38);
      bWarm[k] = (r2 - 0.5) * 2;
      if (r3 >= 0.16 && r3 < 0.34) bWeath[k] = 1;
    }

    let m0 = 0, m1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = src[i], al = q >>> 24;
      if (al < 128 || al === 250) { out[i] = q; continue; }
      let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
      let mul = 1, add = 0;

      if (mort[i]) {
        // Master Mason: deep dark chiseled mortar seams
        mul *= 0.48;
      } else {
        const d = dist[i];
        const up = dist[((y - 1 + h) % h) * w + x] === 0 || dist[y * w + ((x - 1 + w) % w)] === 0;
        const dn = dist[((y + 1) % h) * w + x] === 0 || dist[y * w + ((x + 1) % w)] === 0;
        // Clean, crisp chiseled ashlar stone bevels (readable without crusty noise)
        if (d === 1 && up) { mul *= 1.44; add += 10; }
        else if (d === 1 && dn) { mul *= 0.64; }
        else if (d === 2 && up) { mul *= 1.16; add += 3; }
        else if (d === 2 && dn) { mul *= 0.86; }
        else if (d === 3) {
          // Subtle recessed ashlar chamfer ring inside large stone blocks
          mul *= 0.94;
        } else if (d >= 4) {
          // Smooth dressed stone face centre (slight relief pop)
          mul *= 1.07; add += 2;
        }

        // Option B / C: Weathered Palette — unmistakable per-block value, temperature & weathering
        if (lv >= 2) {
          let k = lab[i];
          if (k < 0 || size[k] < 10 || size[k] > N * 0.20) {
            const row = y >> 3;
            const col = ((x + ((row & 1) ? 8 : 0)) & 63) >> 4;
            k = nc + (((row & 15) * 4 + (col & 3)) & 63);
          }
          mul *= bVal[k];
          const wm = bWarm[k];
          const l0 = 0.299 * r + 0.587 * g + 0.114 * b;
          if (isRed) {
            r *= 1 + 0.14 * wm;
            g = g * (1 + 0.20 * wm) + (wm > 0 ? l0 * 0.14 * wm : 0);
            b = b * (1 - 0.18 * wm) + (wm < 0 ? l0 * 0.10 * (-wm) : 0);
          } else {
            r = r * (1 + 0.18 * wm) + (wm > 0 ? l0 * 0.08 * wm : 0);
            g = g * (1 + 0.04 * wm);
            b = b * (1 - 0.18 * wm) + (wm < 0 ? l0 * 0.10 * (-wm) : 0);
          }
          if (bWeath[k]) {
            const mn = hsh(x >> 1, y >> 1, seed + 77);
            const foot = d <= 2 ? 1.0 : 0.55;
            const a = 0.42 * foot * (0.55 + 0.45 * mn);
            if (isRed) {
              mul *= 1 - 0.30 * a;
              g *= 1 - 0.20 * a;
            } else {
              r = r * (1 - a) + l0 * 0.62 * a;
              g = g * (1 - a) + l0 * 1.12 * a;
              b = b * (1 - a) + l0 * 0.56 * a;
              mul *= 0.94;
            }
          }
        }
      }

      r = r * mul + add; g = g * mul + add; b = b * mul + add;
      m0 += lum[i]; m1 += 0.299 * r + 0.587 * g + 0.114 * b;
      out[i] = (al << 24) | (cl(b, 0, 255) << 16) | (cl(g, 0, 255) << 8) | cl(r, 0, 255);
    }
    const k = m1 > 1 ? cl(m0 / m1, 0.93, 1.07) : 1;
    if (k !== 1) for (let i = 0; i < N; i++) {
      const q = out[i], al = q >>> 24; if (al < 128 || al === 250) continue;
      out[i] = (al << 24) | (cl(((q >> 16) & 255) * k, 0, 255) << 16) | (cl(((q >> 8) & 255) * k, 0, 255) << 8) | cl((q & 255) * k, 0, 255);
    }
    return out;
  }

  // ---------------- stage sync: driven directly by fndS85 ----------------
  const CACHE = new WeakMap();
  let inW = false, dead = false, torchDirty = false;

  function onRestore() {
    M.active = false;
    JMASK = null; JTOP = null;
    TOVL = null; TOVL_SRC = null; TOVL_LV = null;
    M.n.restores++;
  }

  function onS85Sync() {
    if (dead || !M.live) return;
    const F = window.FNDS85;
    if (!F || !F.on || !F.active || typeof WALLDEFS === 'undefined' || !WALLDEFS) { onRestore(); return; }
    try {
      const st = (typeof RUN !== 'undefined' && (RUN.stage | 0)) || 0;
      if (st < 2) { onRestore(); return; }
      const isRed = (st === 3 || st === 5 || st === 6 || st === 8);
      const seed = st * 131 + 17;
      let count = 0;
      const seen = [];
      for (let wi = 0; wi < 2; wi++) {
        const def = WALLDEFS[wi];
        const t = def && def.base;
        if (!t || !t.d || t.w !== 64 || !(t.h === 64 || t.h === 128)) continue;
        if (seen.indexOf(t) >= 0) continue;
        seen.push(t);
        let e = CACHE.get(t.d);
        if (!e) {
          e = enrich(t.d, t.w, t.h, seed + wi * 13, LV, isRed);
          CACHE.set(t.d, e);
          M.n.builds++;
        }
        t.d = e;
        if (t.m38f) t.m38f = e;
        count++;
      }
      M.n.tex = count;
      M.n.stages++;
      M.active = true;
      if (LV >= 3) {
        torchDirty = true;
        TOVL = null; TOVL_SRC = null; TOVL_LV = null;
        ensureM34Hook();
      }
      buildJambMask();
    } catch (e) {
      fail('sync', e);
      dead = true;
      onRestore();
    }
  }
  M._onS85 = onS85Sync;
  M._onRestore = onRestore;

  // ---------------- doorway pilasters (wide carved gothic lancet) ----------------
  let JMASK = null, JTOP = null;
  function buildJambMask() {
    JMASK = null; JTOP = null;
    if (typeof SOLID === 'undefined' || !SOLID || typeof MW === 'undefined' || typeof MH === 'undefined') return;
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
      const def = WALLDEFS && WT ? WALLDEFS[WT[ni]] : null;
      if (def && def.tall) continue;
      for (let face = 0; face < 4; face++) {
        let fx, fy, tx, ty;
        if (face === 0) { fx = -1; fy = 0; } else if (face === 1) { fx = 1; fy = 0; }
        else if (face === 2) { fx = 0; fy = -1; } else { fx = 0; fy = 1; }
        if (face < 2) { tx = 0; ty = 1; } else { tx = 1; ty = 0; }
        const fmx = mx + fx, fmy = my + fy;
        if (fmx < 0 || fmy < 0 || fmx >= MW || fmy >= MH || !openOnly(fmy * MW + fmx)) continue;
        let mm = 0, th = 3.2;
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
          mm |= (e === 0 ? 1 : 2);
          if (hasCH) th = Math.min(CH[fmy * MW + fmx], doorCells[n] ? CH[fmy * MW + fmx] : CH[n]);
        }
        if (mm) {
          const key = (ni << 2) | face;
          mask[key] = mm;
          topH[key] = th > 1.5 ? th : 3.2;
        }
      }
    }
    JMASK = mask; JTOP = topH;
  }

  function paintPilaster(col, r0, r1, d, hor, eye, u, mask, topZ) {
    const step = 1 / 64;
    let e0 = -1, e1 = -1;
    if ((mask & 1) && u < 17 * step) e0 = u;
    if ((mask & 2) && u > 1 - 17 * step) e1 = 1 - u;
    if (e0 < 0 && e1 < 0) return;
    const hz = d / EP;
    const capLo = topZ - 0.66, capHi = topZ - 0.06;
    for (let r = r0; r < r1; r++) {
      const ix = r * EW + col;
      if (ZB[ix] !== d && Math.abs(ZB[ix] - d) > 1e-3) continue;
      let k = 99;
      if (e0 >= 0) k = (e0 / step) | 0;
      if (e1 >= 0) { const k1 = (e1 / step) | 0; if (k1 < k) k = k1; }
      if (k > 16) continue;
      const zz = eye + (hor - (r + 0.5)) * hz;
      const p = PIX[ix];
      let mul = 1, add = 0;

      if (zz < 0.46) {
        if (zz > 0.39) { mul = 1.46; add = 16; }
        else if (zz > 0.33) { mul = 0.48; }
        else if (zz > 0.27) { mul = 1.28; add = 8; }
        else { mul = k <= 1 ? 0.55 : 0.88; }
      } else if (zz > capLo && zz < capHi) {
        const cz = zz - capLo;
        if (cz < 0.07 || (cz > 0.23 && cz < 0.30) || cz > 0.50) { mul = 0.46; }
        else if ((cz >= 0.07 && cz < 0.16) || (cz >= 0.30 && cz < 0.40)) { mul = 1.48; add = 18; }
        else { mul = 1.14; add = 6; }
      } else if (k <= 1) {
        mul = 0.58;
      } else if (k === 2 || k === 3) {
        mul = k === 2 ? 1.44 : 1.22; add = k === 2 ? 16 : 6;
      } else if (k >= 4 && k <= 11) {
        // Wide carved gothic lancet panel (8 texels wide, period 0.92m)
        const per = 0.92, zf = (zz - 0.48) / per, zp = zf - Math.floor(zf);
        const c = k - 7.5;
        const ac = c < 0 ? -c : c;
        if (zp > 0.08 && zp < 0.90) {
          const t = (zp - 0.08) / 0.34;
          const hw = zp < 0.42 ? 3.2 * Math.sin(Math.min(1, t) * Math.PI / 2) : 3.2;
          if (zp > 0.82) {
            if (ac <= hw + 0.6) { mul = zp > 0.86 ? 1.42 : 0.44; add = zp > 0.86 ? 14 : 0; }
          } else if (Math.abs(ac - hw) < 0.78) {
            mul = 0.42;
          } else if (ac < hw && Math.abs(ac - hw) < 1.65) {
            mul = 1.42; add = 14;
          } else if (ac < hw) {
            if (zp > 0.42 && ac < 0.68) { mul = 1.30; add = 8; }
            else { mul = 0.58; }
          }
        } else {
          mul = 1.18; add = 5;
        }
      } else if (k === 12) {
        mul = 0.52;
      } else if (k === 13) {
        mul = 1.38; add = 12;
      } else if (k === 14) {
        mul = 0.48;
      } else {
        mul = k === 15 ? 0.68 : 0.84;
      }

      if (mul === 1 && add === 0) continue;
      let R = (p & 255) * mul + add, G2 = ((p >> 8) & 255) * mul + add, B = ((p >> 16) & 255) * mul + add;
      if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255;
      PIX[ix] = (p & 0xff000000) | ((B | 0) << 16) | ((G2 | 0) << 8) | (R | 0);
    }
    M.n.jambs++;
  }

  // ---------------- C: crisp warm torch pools baked onto wall masonry (no bloom/haze) ----------------
  let TOVL = null, TOVL_SRC = null, TOVL_LV = null;
  const TDEF = new WeakMap();

  function bakeTorchList(srcD, w, h, hits, isRed) {
    const N = w * h, out = new Uint32Array(N);
    out.set(srcD.subarray(0, N));
    const hScale = h / 64;
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      const dv = (v - 0.46) * hScale * 0.95;
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        let warm = 0, grn = 0;
        for (let hi = 0; hi < hits.length; hi++) {
          const H = hits[hi];
          const du = u - H.u;
          const dd = Math.sqrt(du * du * 0.85 + dv * dv * 1.05 + H.perp * H.perp * 0.72);
          const f = cl(1 - dd / 1.35, 0, 1);
          if (f <= 0.01) continue;
          const a = f * f * (0.4 + 0.6 * f);
          if (H.green) { if (a > grn) grn = a; }
          else { if (a > warm) warm = a; }
        }
        if (warm <= 0.01 && grn <= 0.01) continue;
        const i = y * w + x, q = out[i], al = q >>> 24;
        if (al < 128 || al === 250) continue;
        const flick = 0.92 + 0.08 * hsh(x >> 1, y >> 1, 313);
        let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Scale warmth by stone luminance so dark mortar grooves stay crisp and never wash out!
        const m = cl(lum / 75, 0.10, 1.0);
        if (warm > 0.01) {
          const a = cl(warm * flick, 0, 1.0) * m;
          if (isRed) {
            // Red stages already get strong fndS83 firelight: add crisp warm amber-gold stone highlights without blowing out
            r = r * (1 + 0.18 * a) + 12 * a;
            g = g * (1 + 0.22 * a) + 18 * a;
            b = b * (1 + 0.04 * a) + 2 * a;
          } else {
            // Dark/cool stone stages: unmistakable warm golden-amber pool around torches, zero haze
            r = r * (1 + 0.42 * a) + 28 * a;
            g = g * (1 + 0.26 * a) + 14 * a;
            b = b * (1 - 0.05 * a);
          }
        }
        if (grn > 0.01) {
          const a = cl(grn * flick, 0, 1.0) * m;
          // Tasteful cool-emerald torchlight pool on courtyard stone (preserves mortar & blue-stone grit)
          r = r * (1 + 0.04 * a);
          g = g * (1 + 0.28 * a) + 16 * a;
          b = b * (1 + 0.16 * a) + 10 * a;
        }
        out[i] = (al << 24) | (cl(b, 0, 255) << 16) | (cl(g, 0, 255) << 8) | cl(r, 0, 255);
      }
    }
    return out;
  }

  function buildTorchOverlay(src) {
    TOVL = null; TOVL_SRC = src; TOVL_LV = LEVEL;
    if (typeof LEVEL === 'undefined' || !LEVEL || !Array.isArray(LEVEL.props) || typeof SOLID === 'undefined') return;
    const N = MW * MH;
    const cellHits = new Map();
    const props = LEVEL.props;

    for (let pi = 0; pi < props.length; pi++) {
      const p = props[pi];
      if (!p || (p.type !== 'torch' && p.type !== 'brazier')) continue;
      const cx = Math.floor(p.x), cy = Math.floor(p.y);
      let mountDx = 0, mountDy = 0, bestD = 9;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const wx = cx + dx, wy = cy + dy;
        if (wx < 0 || wy < 0 || wx >= MW || wy >= MH || SOLID[wy * MW + wx] !== 1) continue;
        const dd = Math.hypot(p.x - (wx + 0.5), p.y - (wy + 0.5));
        if (dd < bestD) { bestD = dd; mountDx = dx; mountDy = dy; }
      }
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
        const wx = cx + ox, wy = cy + oy;
        if (wx < 0 || wy < 0 || wx >= MW || wy >= MH) continue;
        const ni = wy * MW + wx;
        if (SOLID[ni] !== 1) continue;
        const ddx = p.x - (wx + 0.5), ddy = p.y - (wy + 0.5);
        const dist = Math.hypot(ddx, ddy);
        if (dist > 1.75) continue;
        const sx = ddx > 0.25 ? 1 : ddx < -0.25 ? -1 : 0;
        const sy = ddy > 0.25 ? 1 : ddy < -0.25 ? -1 : 0;
        let exposed = false;
        if (sx && wx + sx >= 0 && wx + sx < MW && SOLID[wy * MW + (wx + sx)] !== 1) exposed = true;
        if (sy && wy + sy >= 0 && wy + sy < MH && SOLID[(wy + sy) * MW + wx] !== 1) exposed = true;
        if (!exposed) continue;

        let u, perp;
        if (Math.abs(ddx) >= Math.abs(ddy)) {
          u = p.y - wy;
          perp = Math.max(0, Math.abs(ddx) - 0.5);
        } else {
          u = p.x - wx;
          perp = Math.max(0, Math.abs(ddy) - 0.5);
        }
        if (ox === mountDx && oy === mountDy) perp *= 0.45;
        let arr = cellHits.get(ni);
        if (!arr) { arr = []; cellHits.set(ni, arr); }
        arr.push({ u, perp, green: !!p.green });
      }
    }

    if (!cellHits.size) { M.n.torchCells = 0; return; }
    const out = src ? src.slice() : new Array(N).fill(null);
    let cells = 0;
    const defCache = new Map();

    for (const [ni, hits] of cellHits) {
      const baseDef = out[ni] || WALLDEFS[WT[ni]];
      if (!baseDef || !baseDef.base || baseDef.base.w !== 64) continue;
      const bt = baseDef.base;
      let key = '';
      for (let i = 0; i < hits.length; i++) {
        const H = hits[i];
        key += ((H.u * 8) | 0) + ',' + ((H.perp * 8) | 0) + ',' + (H.green ? 1 : 0) + ';';
      }
      let td = TDEF.get(bt.d);
      if (!td) { td = new Map(); TDEF.set(bt.d, td); }
      let nt = td.get(key);
      if (!nt) {
        const st0 = (typeof RUN !== 'undefined' && (RUN.stage | 0)) || 0; const isRed0 = (st0 === 3 || st0 === 5 || st0 === 6 || st0 === 8); nt = Object.assign({}, bt, { d: bakeTorchList(bt.d, bt.w, bt.h, hits, isRed0) });
        td.set(key, nt);
      }
      const dKey = baseDef === WALLDEFS[WT[ni]] ? (WT[ni] + ':' + key) : null;
      let nd = dKey ? defCache.get(dKey) : null;
      if (!nd) {
        nd = Object.assign({}, baseDef, { base: nt });
        if (dKey) defCache.set(dKey, nd);
      }
      out[ni] = nd;
      cells++;
    }
    M.n.torchCells = cells;
    TOVL = cells ? out : null;
  }

  let m34Getter = null;
  function ensureM34Hook() {
    if (LV < 3 || typeof M34V === 'undefined') return;
    try {
      const d0 = Object.getOwnPropertyDescriptor(M34V, 'w');
      if (!d0 || (m34Getter && d0.get === m34Getter)) return;
      let raw = d0.get ? null : d0.value;
      const inner = d0.get ? () => d0.get.call(M34V) : () => raw;
      const getter = function () {
        const src = inner();
        if (!M.active || !M.live || !inW) return src;
        if (TOVL_LV !== LEVEL || TOVL_SRC !== src || torchDirty) {
          torchDirty = false;
          try { buildTorchOverlay(src); }
          catch (e) { fail('torch', e); TOVL = null; TOVL_SRC = src; TOVL_LV = LEVEL; }
        }
        return TOVL || src;
      };
      m34Getter = getter;
      Object.defineProperty(M34V, 'w', {
        configurable: true, enumerable: true,
        set(v) { if (d0.set) d0.set.call(M34V, v); else raw = v; },
        get: getter
      });
    } catch (e) { fail('m34hook', e); }
  }

  function install() {
    if (typeof renderWorld !== 'function') return;
    const _rw = renderWorld;
    const rw = function (cam) {
      inW = true;
      try { return _rw(cam); }
      finally { inW = false; }
    };
    cp(_rw, rw); rw._fndS86 = 1; renderWorld = rw;

    ensureM34Hook();

    if (typeof drawFace === 'function') {
      const _df = drawFace;
      const df = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt) {
        const res = _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);
        if (inW && M.active && key >= 0 && d < 14 && JMASK && key < JMASK.length && !(def && def.tall)) {
          const mm = JMASK[key];
          if (mm) {
            try { paintPilaster(col, r0, r1, d, hor, eye, u, mm, zt !== undefined ? zt : JTOP[key]); }
            catch (e) { fail('pil', e); dead = true; }
          }
        }
        return res;
      };
      cp(_df, df); df._fndS86 = 1; drawFace = df;
    }
  }
  try { install(); } catch (e) { fail('install', e); }
})();
