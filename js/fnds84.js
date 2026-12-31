'use strict';
// ===== fndS84a: visual polish pass — enemy silhouette readability + refined floors, slabs & ceilings. VISUAL ONLY.
//   ?fndS84=0      master off = fndS83a exactly (no hooks installed)
//   ?fndS84foe=0   enemy/boss silhouette & readability pass off
//   ?fndS84surf=0  floor/slab/ceiling texture polish pass off
// Zero gameplay, hitbox, timing, weapon, swing or HUD changes. No collectSprites wrapper, no per-frame allocation.
// Private texture copies are swapped in only during the engine's world pass and always restored to the true originals.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS84');
  const K = { foe: !off && !z('fndS84foe'), surf: !off && !z('fndS84surf') };
  const M = window.FNDS84 = {
    v: 'fndS84a', on: !off, k: K, live: true, active: false, theme: '',
    n: { builds: 0, tex: 0, foes: 0, err: 0 }, err: []
  };
  M.st = () => ({ v: M.v, on: M.on, theme: M.theme, active: !!M.active, live: M.live, n: Object.assign({}, M.n), err: M.err.slice() });
  M.set = v => { M.live = !!v; };
  if (off) return;

  const fail = (w, e) => { M.n.err++; if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (_) {} } return b; };
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && G.state !== 'title' && typeof LEVEL !== 'undefined' && !!LEVEL && LEVEL.kind !== 'hub';

  function curTheme() {
    if (window.M20 && M20.FL && M20.FL.cur) return 'floor';
    if (typeof abyssDepth === 'function' && abyssDepth() > 0) return 'abyss';
    const n = RUN.stage | 0;
    let cfg = RUN.cfg;
    if (!cfg || cfg.n !== n) cfg = typeof stageCfg === 'function' ? stageCfg(n) : null;
    if (!cfg || cfg.m13sanct) return '';
    return cfg.theme || '';
  }

  // ============================================================================
  // PART 1: ENEMY & BOSS SILHOUETTE READABILITY (?fndS84foe=0)
  // ============================================================================
  // [L_r, L_g, L_b, L_str, R_r, R_g, R_b, R_str, outK, hazeK, minL]
  // Warm/red stages -> cool silver-ice left rim + crisp ivory right rim.
  // Cool/dark stages -> warm ivory-gold left rim + cool ice-silver right rim.
  const FOE_TUNE = {
    nave:       [175, 215, 255, 0.70, 255, 232, 175, 0.56, 0.08, 0.20, 0.80],
    crypt:      [255, 220, 145, 0.64, 170, 215, 250, 0.50, 0.08, 0.18, 0.82],
    ossuary:    [170, 225, 255, 0.80, 255, 238, 185, 0.60, 0.06, 0.18, 0.82],
    courtyard:  [255, 222, 148, 0.66, 175, 220, 252, 0.52, 0.08, 0.18, 0.80],
    belfry:     [170, 225, 255, 0.80, 255, 238, 185, 0.60, 0.06, 0.18, 0.82],
    arena:      [165, 225, 255, 0.82, 255, 240, 190, 0.62, 0.06, 0.18, 0.82],
    necropolis: [255, 220, 145, 0.68, 180, 222, 252, 0.52, 0.08, 0.18, 0.82],
    kennels:    [170, 225, 255, 0.80, 255, 238, 185, 0.60, 0.06, 0.18, 0.84],
    cathedral:  [255, 228, 155, 0.74, 175, 225, 255, 0.58, 0.08, 0.20, 0.82],
    throne:     [255, 230, 158, 0.78, 175, 228, 255, 0.60, 0.06, 0.18, 0.84],
  };
  const FOE_DEF = [175, 220, 255, 0.74, 255, 230, 165, 0.58, 0.07, 0.19, 0.82];

  const L_BUF = [1, 1, 1];
  const SUB_DEF = [0, 0, 1, 1];
  let foeTune = FOE_DEF;

  function drawEnemySprite(cam, s) {
    const t = Engine.tex[s.tex]; if (!t) return;
    const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
    const rx = s.x - cam.x, ry = s.y - cam.y;
    const depth = rx * dx + ry * dy; if (depth < 0.15) return;
    const lat = -rx * dy + ry * dx;
    const hor = EH / 2 + cam.pitch;
    const sc = EP / sprNearD(s, depth);
    let sw = s.w * sc, sh = s.h * sc;
    let cx = EW / 2 + lat * sc;
    if (s.snap) { cx = ((cx + 0.5) | 0) + 0.5; sw = Math.max(3, (sw + 0.5) | 0); }
    const yTop = hor - (s.z + s.h - cam.eye) * sc;
    const margin = sw * (0.15 + Math.abs(s.skew || 0) + Math.abs(s.wave || 0) + Math.abs(s.legs || 0) + Math.abs(s.lean || 0) * 0.5 + (s.rot ? 0.5 : 0));
    const x0 = Math.max(0, Math.floor(cx - sw / 2 - margin)), x1 = Math.min(EW, Math.ceil(cx + sw / 2 + margin));
    const y0 = Math.max(0, Math.floor(yTop - (s.rot ? sh * 0.4 : 0))), y1 = Math.min(EH, Math.ceil(yTop + sh + (s.rot ? sh * 0.4 : 0)));
    if (x1 <= x0 || y1 <= y0) return;
    const occN = OCC_N;
    for (let k = 0; k < occN; k++) { const o = OCC[k]; if (o[0] <= y0 && o[1] >= y1 && o[2] <= x0 && o[3] >= x1) return; }

    const ft = foeTune;
    const minL = ft[10];
    L_BUF[0] = 1; L_BUF[1] = 1; L_BUF[2] = 1;
    if (s.lit !== false) {
      lightAt(s.x, s.y, L_BUF);
      let r = L_BUF[0] * 0.62 + 0.58, g = L_BUF[1] * 0.62 + 0.58, b = L_BUF[2] * 0.62 + 0.58;
      if (r < minL) r = minL; if (g < minL) g = minL; if (b < minL) b = minL;
      L_BUF[0] = r; L_BUF[1] = g; L_BUF[2] = b;
    }
    if (s.glow) { L_BUF[0] += s.glow; L_BUF[1] += s.glow; L_BUF[2] += s.glow; }

    let hk = depth * HZR; if (hk > HZM) hk = HZM;
    hk *= ft[9];
    if (s.noHaze) hk = 0;
    const hkO = hk * 0.15; // crisp dark ink silhouette even at mid-distance

    const sub = s.sub || SUB_DEF;
    const su0 = sub[0] * t.w, suw = (sub[2] - sub[0]) * t.w, sv0 = sub[1] * t.h, svh = (sub[3] - sub[1]) * t.h;
    const mask = s.blood > 0 ? bloodMaskFor(s.tex) : null;
    const bl = Math.min(window.FNDL && FNDL.flash && !s.entB ? 0.32 : 0.5, s.blood || 0);
    const soft = !!s.soft; const flip = !!s.flip;
    const rimK = (s.rim === undefined ? (s.lit === false ? 0 : 1) : s.rim) * 1.75;
    const alpha = (s.alpha === undefined ? 1 : s.alpha) * (s.ent && depth < 0.7 ? 0.55 + 0.45 * Math.max(0, (depth - 0.15) / 0.55) : 1);
    const add = !!s.add;
    const flash = s.flash || 0, tint = s.tint;
    const cr = s.rot ? Math.cos(s.rot) : 1, srr = s.rot ? Math.sin(s.rot) : 0;
    const aspect = sh / sw;

    const CK = SPR_CK;
    const t3 = tint ? tint[3] : 0;
    const outK = ft[8];
    for (let code = 0; code < 5; code++) {
      const o = code * 6;
      const hkc = code === 2 ? hkO : hk;
      for (let ch = 0; ch < 3; ch++) {
        let k, c;
        if (code === 2) {
          if (flash) { k = 1 - flash; c = 255 * flash; }
          else { k = outK; c = 0; }
        } else {
          if (code === 1) { k = 1.55; c = 34; }
          else { k = L_BUF[ch] * 1.13; c = -7; }
          if (code === 3) c += rimK * (flip ? ft[7] * ft[4 + ch] : ft[3] * ft[ch]);
          else if (code === 4) c += rimK * (flip ? ft[3] * ft[ch] : ft[7] * ft[4 + ch]);
          if (tint) { k *= 1 - t3; c = c * (1 - t3) + tint[ch] * t3; }
          if (flash) { k *= 1 - flash; c = c * (1 - flash) + 255 * flash; }
        }
        k *= 1 - hkc; c = c * (1 - hkc) + HZ[ch] * hkc;
        CK[o + ch] = k; CK[o + 3 + ch] = c;
      }
    }

    const amin = add || soft ? 4 : 100;
    const tw = t.w, td = t.d;
    const spans = texSpans(s.tex, t);
    const simpleCols = !s.rot && !s.skew && !s.wave && !s.legs && !s.lean;
    if (simpleCols) {
      for (let c = x0; c < x1; c++) { const u = (c + 0.5 - cx) / sw + 0.5; COLTX[c] = (u < 0 || u >= 1) ? -1 : (su0 + (flip ? 1 - u : u) * suw) | 0; }
    }
    const useC = M29P.sprc && simpleCols && sh > svh * 1.5; let cTy = -1, cTag = 0;
    for (let r = y0; r < y1; r++) {
      const v = (r + 0.5 - yTop) / sh;
      if (!s.rot && (v < 0 || v >= 1)) continue;
      const vv = v < 0 ? 0 : v > 1 ? 1 : v;
      let shift = 0, rs = 1;
      if (!simpleCols) {
        shift = (s.skew || 0) * (1 - vv);
        if (s.wave) shift += s.wave * Math.sin(vv * s.waveF + s.waveP) * (0.3 + 0.7 * vv);
        if (s.legs && vv > 0.6) shift += s.legs * (vv - 0.6) * 1.4;
        rs = 1 + (s.lean || 0) * (1 - vv);
      }
      const rowBase = r * EW;
      const tyRow = simpleCols ? ((sv0 + v * svh) | 0) * tw : 0;
      let ka = EW + 1, kb = EW + 1, best = 0;
      for (let k = 0; k < occN; k++) { const o = OCC[k]; if (r >= o[0] && r < o[1]) { const a = o[2] > x0 ? o[2] : x0, b = o[3] < x1 ? o[3] : x1; if (b - a > best) { best = b - a; ka = a; kb = b; } } }
      let cs = x0, ce = x1;
      if (best > 0) { if (ka <= x0) { cs = kb; ka = EW + 1; } if (kb >= x1 && ka <= EW) { ce = ka; ka = EW + 1; } }
      const fast = !simpleCols && !s.rot && !(s.legs && v > 0.6);
      const legRow = FD3 && !simpleCols && !fast && !s.rot, fl2 = fast || legRow;
      const du = fl2 ? 1 / (sw * rs) : 0, u0 = fl2 ? ((0.5 - cx) / sw) / rs + 0.5 - shift : 0;
      let lgs = 0, tyLA = 0, tyLB = 0, okLB = false;
      if (legRow) { lgs = s.legs; const vqB = 0.6 + (v - 0.6) * (1 + Math.abs(lgs) * 3.2); okLB = vqB >= 0 && vqB < 1; tyLA = ((sv0 + v * svh) | 0) * tw; if (okLB) tyLB = ((sv0 + vqB * svh) | 0) * tw; }
      const tyF = fast ? ((sv0 + v * svh) | 0) * tw : 0;
      if (fl2 && du > 0) { const lo = Math.floor(-u0 / du) - 1, hi = Math.ceil((1 - u0) / du) + 1; if (lo > cs) cs = lo; if (hi < ce) ce = hi; }
      if (legRow && spans && du > 0) {
        const rA = (sv0 + v * svh) | 0; let f = spans[rA * 2], l = spans[rA * 2 + 1];
        if (okLB) { const vqB = 0.6 + (v - 0.6) * (1 + Math.abs(lgs) * 3.2), rB = (sv0 + vqB * svh) | 0, f2 = spans[rB * 2], l2 = spans[rB * 2 + 1]; if (f2 <= l2) { if (f > l) { f = f2; l = l2; } else { if (f2 < f) f = f2; if (l2 > l) l = l2; } } }
        if (f > l) continue;
        let A = (f - su0) / suw, B = (l + 1 - su0) / suw; if (flip) { const t2 = 1 - B; B = 1 - A; A = t2; }
        const lo = Math.floor((A - u0) / du) - 1, hi = Math.ceil((B - u0) / du) + 2; if (lo > cs) cs = lo; if (hi < ce) ce = hi;
      }
      if (spans && (fast || simpleCols)) {
        const ty = ((sv0 + v * svh) | 0); const f = spans[ty * 2], l = spans[ty * 2 + 1];
        if (f > l) continue;
        const U0 = simpleCols ? (0.5 - cx) / sw + 0.5 : u0, DU = simpleCols ? 1 / sw : du;
        if (DU > 0) {
          let A = (f - su0) / suw, B = (l + 1 - su0) / suw;
          if (flip) { const t2 = 1 - B; B = 1 - A; A = t2; }
          const lo = Math.floor((A - U0) / DU) - 1, hi = Math.ceil((B - U0) / DU) + 2;
          if (lo > cs) cs = lo; if (hi < ce) ce = hi;
        }
      }
      if (useC) {
        if (tyRow !== cTy) { cTy = tyRow; cTag = ++SPC_TAG; if (cTag > 2e9) { SPC_TAG = cTag = 1; SPC_T.fill(0); } }
        for (let c = cs; c < ce; c++) {
          if (c >= ka && c < kb) { c = kb - 1; continue; }
          const idx = rowBase + c;
          if (ZB[idx] <= depth) continue;
          let R, G2, B, aa;
          if (SPC_T[c] === cTag) { aa = SPC_A[c]; if (aa < 0) continue; R = SPC_R[c]; G2 = SPC_G[c]; B = SPC_B[c]; }
          else {
            SPC_T[c] = cTag;
            const tx = COLTX[c]; if (tx < 0) { SPC_A[c] = -1; continue; }
            const ti = tyRow + tx;
            const p = td[ti]; const a = p >>> 24;
            if (a < amin) { SPC_A[c] = -1; continue; }
            R = p & 255; G2 = (p >> 8) & 255; B = (p >> 16) & 255;
            const o = a === 251 ? 12 : a === 250 ? 6 : a === 252 ? 18 : a === 253 ? 24 : 0;
            if (mask && o !== 12 && mask[ti] < bl) { const m = mask[ti]; const k = m < bl * 0.45 ? 0.82 : 0.55; const wet = ((ti * 7) % 13 === 0) ? 70 : 0; R = R + (150 + m * 70 + wet - R) * k; G2 = G2 * (1 - k) + (4 + wet * 0.5) * k; B = B * (1 - k) + (16 + wet * 0.4) * k; }
            R = R * CK[o] + CK[o + 3]; G2 = G2 * CK[o + 1] + CK[o + 4]; B = B * CK[o + 2] + CK[o + 5];
            aa = a >= 250 ? alpha : alpha * (a / 255);
            SPC_R[c] = R; SPC_G[c] = G2; SPC_B[c] = B; SPC_A[c] = aa;
          }
          if (add) { const q = PIX[idx]; R = (q & 255) + R * aa; G2 = ((q >> 8) & 255) + G2 * aa; B = ((q >> 16) & 255) + B * aa; }
          else if (aa < 0.99) { const q = PIX[idx]; R = (q & 255) * (1 - aa) + R * aa; G2 = ((q >> 8) & 255) * (1 - aa) + G2 * aa; B = ((q >> 16) & 255) * (1 - aa) + B * aa; }
          else ZB[idx] = depth;
          if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255; if (R < 0) R = 0; if (G2 < 0) G2 = 0; if (B < 0) B = 0;
          PIX[idx] = 0xff000000 | (B << 16) | (G2 << 8) | R;
        }
        continue;
      }
      // Fast path for non-rotated, non-legRow rows (vast majority of animated enemy scanlines!):
      // linear tx stepping + HD 2-row pairing when r+1 maps to the exact same texture row!
      if (fast && !add && alpha >= 0.99 && !soft) {
        let pair2 = false;
        if (RK > 1 && r + 1 < y1 && occN === 0) {
          const v2 = (r + 1.5 - yTop) / sh;
          if (v2 >= 0 && v2 < 1 && !(s.legs && v2 > 0.6)) {
            if ((((sv0 + v2 * svh) | 0) * tw) === tyF) pair2 = true;
          }
        }
        // Clamp [cs, ce] to u in [0, 1) so no per-pixel u bounds check needed!
        let c0 = cs, c1 = ce;
        if (du > 0) {
          const loU = Math.ceil(-u0 / du); if (loU > c0) c0 = loU;
          const hiU = Math.floor((1 - 1e-7 - u0) / du) + 1; if (hiU < c1) c1 = hiU;
        }
        if (c0 < c1) {
          const uStart = u0 + c0 * du;
          let tx = su0 + (flip ? 1 - uStart : uStart) * suw;
          const dtx = (flip ? -du : du) * suw;
          let lastTi = -1, lastOk = false, lastPix = 0;
          if (pair2) {
            const rowBase2 = rowBase + EW;
            for (let c = c0; c < c1; c++, tx += dtx) {
              if (c >= ka && c < kb) { const skip = kb - 1 - c; c = kb - 1; tx += dtx * skip; continue; }
              const idx1 = rowBase + c, idx2 = rowBase2 + c;
              const z1 = ZB[idx1] > depth, z2 = ZB[idx2] > depth;
              if (!z1 && !z2) continue;
              const ti = tyF + (tx | 0);
              if (ti !== lastTi) {
                lastTi = ti;
                const p = td[ti], a = p >>> 24;
                if (a < amin) { lastOk = false; continue; }
                lastOk = true;
                let R = p & 255, G2 = (p >> 8) & 255, B = (p >> 16) & 255;
                const o = a === 251 ? 12 : a === 250 ? 6 : a === 252 ? 18 : a === 253 ? 24 : 0;
                if (mask && o !== 12 && mask[ti] < bl) { const m = mask[ti]; const k = m < bl * 0.45 ? 0.82 : 0.55; const wet = ((ti * 7) % 13 === 0) ? 70 : 0; R = R + (150 + m * 70 + wet - R) * k; G2 = G2 * (1 - k) + (4 + wet * 0.5) * k; B = B * (1 - k) + (16 + wet * 0.4) * k; }
                R = R * CK[o] + CK[o + 3]; G2 = G2 * CK[o + 1] + CK[o + 4]; B = B * CK[o + 2] + CK[o + 5];
                if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255; if (R < 0) R = 0; if (G2 < 0) G2 = 0; if (B < 0) B = 0;
                lastPix = 0xff000000 | (B << 16) | (G2 << 8) | R;
              }
              if (!lastOk) continue;
              if (z1) { ZB[idx1] = depth; PIX[idx1] = lastPix; }
              if (z2) { ZB[idx2] = depth; PIX[idx2] = lastPix; }
            }
            r++;
          } else {
            for (let c = c0; c < c1; c++, tx += dtx) {
              if (c >= ka && c < kb) { const skip = kb - 1 - c; c = kb - 1; tx += dtx * skip; continue; }
              const idx = rowBase + c;
              if (ZB[idx] <= depth) continue;
              const ti = tyF + (tx | 0);
              if (ti !== lastTi) {
                lastTi = ti;
                const p = td[ti], a = p >>> 24;
                if (a < amin) { lastOk = false; continue; }
                lastOk = true;
                let R = p & 255, G2 = (p >> 8) & 255, B = (p >> 16) & 255;
                const o = a === 251 ? 12 : a === 250 ? 6 : a === 252 ? 18 : a === 253 ? 24 : 0;
                if (mask && o !== 12 && mask[ti] < bl) { const m = mask[ti]; const k = m < bl * 0.45 ? 0.82 : 0.55; const wet = ((ti * 7) % 13 === 0) ? 70 : 0; R = R + (150 + m * 70 + wet - R) * k; G2 = G2 * (1 - k) + (4 + wet * 0.5) * k; B = B * (1 - k) + (16 + wet * 0.4) * k; }
                R = R * CK[o] + CK[o + 3]; G2 = G2 * CK[o + 1] + CK[o + 4]; B = B * CK[o + 2] + CK[o + 5];
                if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255; if (R < 0) R = 0; if (G2 < 0) G2 = 0; if (B < 0) B = 0;
                lastPix = 0xff000000 | (B << 16) | (G2 << 8) | R;
              }
              if (!lastOk) continue;
              ZB[idx] = depth; PIX[idx] = lastPix;
            }
          }
        }
        continue;
      }
      let lastTi = -1, lastOk = false, lastOpq = false, lastPix = 0, lastR = 0, lastG = 0, lastB = 0, lastAa = 0;
      const invSw = 1 / sw, invRs = 1 / rs, flipS = flip ? -1 : 1;
      for (let c = cs; c < ce; c++) {
        if (c >= ka && c < kb) { c = kb - 1; continue; }
        const idx = rowBase + c;
        if (ZB[idx] <= depth) continue;
        let ti;
        if (simpleCols) { const tx = COLTX[c]; if (tx < 0) continue; ti = tyRow + tx; }
        else if (fast) { const u = u0 + c * du; if (u < 0 || u >= 1) continue; ti = tyF + ((su0 + (flip ? 1 - u : u) * suw) | 0); }
        else if (legRow) {
          const qq = (c + 0.5 - cx) * invSw, u = qq * invRs + 0.5 - shift, side = qq * flipS;
          let ty = tyLA; if (side * lgs > 0 && Math.abs(side) > 0.07) { if (!okLB) continue; ty = tyLB; }
          if (u < 0 || u >= 1) continue;
          ti = ty + ((su0 + (flip ? 1 - u : u) * suw) | 0);
        } else {
          let u = ((c + 0.5 - cx) * invSw) * invRs + 0.5 - shift, vq = v;
          if (s.legs && v > 0.6) { const side = (c + 0.5 - cx) * invSw * flipS; if (side * s.legs > 0 && Math.abs(side) > 0.07) vq = 0.6 + (v - 0.6) * (1 + Math.abs(s.legs) * 3.2); }
          if (s.rot) { const ux = (u - 0.5), vy = (v - 0.5) * aspect; u = ux * cr - vy * srr + 0.5; vq = (ux * srr + vy * cr) / aspect + 0.5; }
          if (u < 0 || u >= 1 || vq < 0 || vq >= 1) continue;
          const uu = flip ? 1 - u : u;
          ti = ((sv0 + vq * svh) | 0) * tw + ((su0 + uu * suw) | 0);
        }
        if (ti === lastTi) {
          if (!lastOk) continue;
          if (lastOpq) { ZB[idx] = depth; PIX[idx] = lastPix; continue; }
          let R = lastR, G2 = lastG, B = lastB; const aa = lastAa;
          if (add) { const q = PIX[idx]; R = (q & 255) + R * aa; G2 = ((q >> 8) & 255) + G2 * aa; B = ((q >> 16) & 255) + B * aa; }
          else { const q = PIX[idx]; R = (q & 255) * (1 - aa) + R * aa; G2 = ((q >> 8) & 255) * (1 - aa) + G2 * aa; B = ((q >> 16) & 255) * (1 - aa) + B * aa; }
          if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255; if (R < 0) R = 0; if (G2 < 0) G2 = 0; if (B < 0) B = 0;
          PIX[idx] = 0xff000000 | (B << 16) | (G2 << 8) | R;
          continue;
        }
        lastTi = ti;
        const p = td[ti]; const a = p >>> 24;
        if (a < amin) { lastOk = false; continue; }
        lastOk = true;
        let R = p & 255, G2 = (p >> 8) & 255, B = (p >> 16) & 255;
        const o = a === 251 ? 12 : a === 250 ? 6 : a === 252 ? 18 : a === 253 ? 24 : 0;
        if (mask && o !== 12 && mask[ti] < bl) { const m = mask[ti]; const k = m < bl * 0.45 ? 0.82 : 0.55; const wet = ((ti * 7) % 13 === 0) ? 70 : 0; R = R + (150 + m * 70 + wet - R) * k; G2 = G2 * (1 - k) + (4 + wet * 0.5) * k; B = B * (1 - k) + (16 + wet * 0.4) * k; }
        R = R * CK[o] + CK[o + 3]; G2 = G2 * CK[o + 1] + CK[o + 4]; B = B * CK[o + 2] + CK[o + 5];
        const aa = a >= 250 ? alpha : alpha * (a / 255);
        if (!add && aa >= 0.99) {
          if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255; if (R < 0) R = 0; if (G2 < 0) G2 = 0; if (B < 0) B = 0;
          lastOpq = true; lastPix = 0xff000000 | (B << 16) | (G2 << 8) | R;
          ZB[idx] = depth; PIX[idx] = lastPix;
        } else {
          lastOpq = false; lastR = R; lastG = G2; lastB = B; lastAa = aa;
          if (add) { const q = PIX[idx]; R = (q & 255) + R * aa; G2 = ((q >> 8) & 255) + G2 * aa; B = ((q >> 16) & 255) + B * aa; }
          else { const q = PIX[idx]; R = (q & 255) * (1 - aa) + R * aa; G2 = ((q >> 8) & 255) * (1 - aa) + G2 * aa; B = ((q >> 16) & 255) * (1 - aa) + B * aa; }
          if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255; if (R < 0) R = 0; if (G2 < 0) G2 = 0; if (B < 0) B = 0;
          PIX[idx] = 0xff000000 | (B << 16) | (G2 << 8) | R;
        }
      }
    }
    M.n.foes++;
  }

  // ============================================================================
  // PART 2: REFINED FLOORS, SLABS & CEILINGS (?fndS84surf=0)
  // ============================================================================
  function hsh(a, b, c) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function downMip(d, w, h) {
    const nw = w >> 1, nh = h >> 1;
    if (nw < 1 || nh < 1) return null;
    const o = new Uint32Array(nw * nh);
    for (let y = 0; y < nh; y++) {
      const y0 = y * 2, y1 = y0 + 1;
      for (let x = 0; x < nw; x++) {
        const x0 = x * 2, x1 = x0 + 1;
        const p0 = d[y0 * w + x0], p1 = d[y0 * w + x1], p2 = d[y1 * w + x0], p3 = d[y1 * w + x1];
        const r = ((p0 & 255) + (p1 & 255) + (p2 & 255) + (p3 & 255)) >> 2;
        const g = (((p0 >> 8) & 255) + ((p1 >> 8) & 255) + ((p2 >> 8) & 255) + ((p3 >> 8) & 255)) >> 2;
        const b = (((p0 >> 16) & 255) + ((p1 >> 16) & 255) + ((p2 >> 16) & 255) + ((p3 >> 16) & 255)) >> 2;
        o[y * nw + x] = 0xff000000 | (b << 16) | (g << 8) | r;
      }
    }
    return { w: nw, h: nh, d: o };
  }

  // Cohesive deblotch: pulls harsh 8-16px color blotches toward the tile's true stone mean color,
  // preserving subtle organic variation via a 2-pass tileable blur + optional saturation calming.
  function deblotch(src, w, h, unifyAmt, calmSat) {
    const N = w * h;
    let mR = 0, mG = 0, mB = 0, cnt = 0;
    let a = new Float32Array(N * 3), b = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const q = src[i];
      const r = q & 255, g = (q >> 8) & 255, bl = (q >> 16) & 255;
      a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = bl;
      if ((q >>> 24) >= 128 && (q >>> 24) !== 250) { mR += r; mG += g; mB += bl; cnt++; }
    }
    if (cnt > 0) { mR /= cnt; mG /= cnt; mB /= cnt; }
    // 2 passes of tileable 3x3 blur to soften coarse pixel clumps
    const wm = w - 1, hm = h - 1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {
        const ym = (y - 1) & hm, yp = (y + 1) & hm;
        for (let x = 0; x < w; x++) {
          const xm = (x - 1) & wm, xp = (x + 1) & wm;
          const i0 = (y * w + x) * 3;
          const i1 = (ym * w + x) * 3, i2 = (yp * w + x) * 3, i3 = (y * w + xm) * 3, i4 = (y * w + xp) * 3;
          for (let c = 0; c < 3; c++) {
            b[i0 + c] = (a[i0 + c] * 2 + a[i1 + c] + a[i2 + c] + a[i3 + c] + a[i4 + c]) / 6;
          }
        }
      }
      const tmp = a; a = b; b = tmp;
    }
    // Pull blotches toward the cohesive stone mean color, then calm harsh saturation if requested
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      let r = a[j] + (mR - a[j]) * unifyAmt;
      let g = a[j + 1] + (mG - a[j + 1]) * unifyAmt;
      let bl = a[j + 2] + (mB - a[j + 2]) * unifyAmt;
      if (calmSat > 0) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
        r = r + (lum - r) * calmSat;
        g = g + (lum - g) * calmSat;
        bl = bl + (lum - bl) * calmSat;
      }
      a[j] = r; a[j + 1] = g; a[j + 2] = bl;
    }
    return a;
  }

  // fndS84a fix7: keep the original pixel-art stone (cobble shapes, moss, palette) and only calm the
  // coarse blotches: remove part of the mid-scale (blurred) colour deviation, keep pixel-level detail.
  // spec: ['calm', blotchCalm, satCalm, detailKeep]
  function calmKeep(src, w, h, blotchCalm, satCalm, detailKeep) {
    const N = w * h;
    const o = new Float32Array(N * 3);
    let mR = 0, mG = 0, mB = 0, cnt = 0;
    for (let i = 0; i < N; i++) {
      const q = src[i], r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
      o[i * 3] = r; o[i * 3 + 1] = g; o[i * 3 + 2] = b;
      if ((q >>> 24) >= 128 && (q >>> 24) !== 250) { mR += r; mG += g; mB += b; cnt++; }
    }
    if (cnt > 0) { mR /= cnt; mG /= cnt; mB /= cnt; }
    let a = o.slice(), b2 = new Float32Array(N * 3);
    for (let pass = 0; pass < 5; pass++) {
      for (let y = 0; y < h; y++) {
        const ym = (y - 1 + h) % h, yp = (y + 1) % h;
        for (let x = 0; x < w; x++) {
          const xm = (x - 1 + w) % w, xp = (x + 1) % w;
          const i0 = (y * w + x) * 3;
          const i1 = (ym * w + x) * 3, i2 = (yp * w + x) * 3, i3 = (y * w + xm) * 3, i4 = (y * w + xp) * 3;
          const i5 = (ym * w + xm) * 3, i6 = (ym * w + xp) * 3, i7 = (yp * w + xm) * 3, i8 = (yp * w + xp) * 3;
          for (let c = 0; c < 3; c++) b2[i0 + c] = (a[i0 + c] * 4 + (a[i1 + c] + a[i2 + c] + a[i3 + c] + a[i4 + c]) * 2 + a[i5 + c] + a[i6 + c] + a[i7 + c] + a[i8 + c]) / 16;
        }
      }
      const t = a; a = b2; b2 = t;
    }
    const out = new Uint32Array(N);
    const mean = [mR, mG, mB];
    for (let i = 0; i < N; i++) {
      const q = src[i], al = q >>> 24;
      if (al < 128 || al === 250) { out[i] = q; continue; }
      const j = i * 3, res = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        const low = a[j + c];
        res[c] = low + (o[j + c] - low) * detailKeep - (low - mean[c]) * blotchCalm;
      }
      if (satCalm > 0) {
        const lum = 0.299 * res[0] + 0.587 * res[1] + 0.114 * res[2];
        for (let c = 0; c < 3; c++) res[c] = res[c] + (lum - res[c]) * satCalm;
      }
      out[i] = (al << 24) | (cl(res[2] | 0, 0, 255) << 16) | (cl(res[1] | 0, 0, 255) << 8) | cl(res[0] | 0, 0, 255);
    }
    const m1 = downMip(out, w, h);
    const m2 = m1 ? downMip(m1.d, m1.w, m1.h) : null;
    return { d: out, m1, m2 };
  }

  function polishTexture(src, w, h, mode, unifyAmt, calmSat, strength, seed) {
    const base = (unifyAmt > 0 || calmSat > 0) ? deblotch(src, w, h, unifyAmt, calmSat) : null;
    const out = new Uint32Array(w * h);
    let mR0 = 0, mG0 = 0, mB0 = 0, mR1 = 0, mG1 = 0, mB1 = 0;
    const tmp = new Float32Array(w * h * 3);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x, q = src[i], al = q >>> 24;
        if (al < 128 || al === 250) { out[i] = q; continue; }
        let r = base ? base[i * 3] : (q & 255);
        let g = base ? base[i * 3 + 1] : ((q >> 8) & 255);
        let b = base ? base[i * 3 + 2] : ((q >> 16) & 255);
        mR0 += (q & 255); mG0 += ((q >> 8) & 255); mB0 += ((q >> 16) & 255);

        // Subtle pixel-art stone grain (2px + 1px)
        const gn = ((hsh(x, y, seed) - 0.5) * 0.12 + (hsh(x >> 1, y >> 1, seed + 3) - 0.5) * 0.10) * strength;
        let mul = 1 + gn;
        let addL = 0;

        if (mode === 'flagstone') {
          const row = y >> 4; // 4 courses of 16px
          const shift = (row & 1) ? 16 : 0;
          const bx = (x + shift) & 31, by = y & 15;
          const col = ((x + shift) >> 5) & 1;
          const tone = (hsh(col, row, seed + 7) - 0.5) * 0.28 * strength;
          mul += tone;
          if (by === 0 || bx === 0) mul *= (1 - 0.56 * strength); // crisp dark mortar seam
          else if (by === 1 || bx === 1) { mul *= (1 + 0.22 * strength); addL = 3 * strength; } // top-left chisel highlight
          else if (by === 15 || bx === 31) mul *= (1 - 0.24 * strength); // bottom-right shadow bevel
          // subtle weathered crack inside occasional stones
          else if (hsh(col, row, seed + 41) > 0.65 && Math.abs((bx - 12) - (by - 7) * 2) <= 0 && by >= 4 && by <= 11) mul *= (1 - 0.28 * strength);
        } else if (mode === 'cobble') {
          const row = y >> 3; // 8 courses of 8px
          const shift = (row & 1) ? 8 : 0;
          const bx = (x + shift) & 15, by = y & 7;
          const col = ((x + shift) >> 4) & 3;
          const tone = (hsh(col, row, seed + 13) - 0.5) * 0.26 * strength;
          mul += tone;
          if (by === 0 || bx === 0) mul *= (1 - 0.54 * strength);
          else if (by === 1 || bx === 1) { mul *= (1 + 0.20 * strength); addL = 3 * strength; }
          else if (by === 7 || bx === 15) mul *= (1 - 0.22 * strength);
        } else if (mode === 'plank') {
          const px = x & 15;
          const pIdx = x >> 4;
          const jOff = (pIdx & 1) ? 32 : 0;
          const py = (y + jOff) & 63;
          const tone = (hsh(pIdx, (y + jOff) >> 6, seed + 21) - 0.5) * 0.22 * strength;
          const grain = Math.sin(y * 0.35 + pIdx * 2.1 + hsh(x, 0, seed) * 3.0) * 0.10 * strength;
          mul += tone + grain;
          if (px === 0 || py === 0) mul *= (1 - 0.56 * strength);
          else if (px === 1) { mul *= (1 + 0.18 * strength); addL = 2 * strength; }
          else if (px === 15) mul *= (1 - 0.22 * strength);
          if ((py === 3 || py === 60) && (px === 4 || px === 11)) mul *= (1 - 0.62 * strength);
        } else if (mode === 'slab') {
          // Carved gothic framed stone slab (32x32)
          const sx = x & 31, sy = y & 31;
          const tone = (hsh(x >> 5, y >> 5, seed + 31) - 0.5) * 0.18 * strength;
          mul += tone;
          if (sx === 0 || sy === 0) mul *= (1 - 0.58 * strength);
          else if (sx === 1 || sy === 1) { mul *= (1 + 0.26 * strength); addL = 5 * strength; }
          else if (sx === 31 || sy === 31) mul *= (1 - 0.26 * strength);
          else if ((sx === 5 || sx === 26) && sy >= 5 && sy <= 26) mul *= (1 - 0.38 * strength);
          else if ((sy === 5 || sy === 26) && sx >= 5 && sx <= 26) mul *= (1 - 0.38 * strength);
          else if ((sx === 6 || sy === 6) && sx >= 6 && sx <= 25 && sy >= 6 && sy <= 25) { mul *= (1 + 0.18 * strength); addL = 3 * strength; }
          // corner rivets / chisel accents
          if ((sx === 3 || sx === 28) && (sy === 3 || sy === 28)) mul *= (1 - 0.45 * strength);
        } else if (mode === 'coffer') {
          // Gothic coffered vaulted stone ceiling (32x32)
          const sx = x & 31, sy = y & 31;
          const rib = (sx < 3 || sx > 28 || sy < 3 || sy > 28);
          const step = (sx === 3 || sx === 28 || sy === 3 || sy === 28);
          const inner = (sx === 7 || sx === 24 || sy === 7 || sy === 24) && sx >= 7 && sx <= 24 && sy >= 7 && sy <= 24;
          const diag = (Math.abs(sx - sy) <= 1 || Math.abs(sx + sy - 31) <= 1) && sx > 7 && sx < 24 && sy > 7 && sy < 24;
          if (rib) { mul *= (1 + 0.34 * strength); addL = 8 * strength; }
          else if (step) { mul *= (1 - 0.46 * strength); }
          else if (inner) { mul *= (1 + 0.22 * strength); addL = 4 * strength; }
          else if (diag) { mul *= (1 + 0.16 * strength); addL = 3 * strength; }
          else { mul *= (1 - 0.20 * strength); }
        } else if (mode === 'beamceil') {
          const by = y & 31, bx = x & 15;
          if (by < 5) {
            mul *= (by === 0 || by === 4) ? (1 - 0.48 * strength) : (1 + 0.28 * strength);
            if (by === 2) addL = 6 * strength;
          } else {
            if (bx === 0) mul *= (1 - 0.46 * strength);
            else mul *= (1 - 0.12 * strength);
          }
        }

        r = r * mul + addL; g = g * mul + addL; b = b * mul + addL;
        tmp[i * 3] = r; tmp[i * 3 + 1] = g; tmp[i * 3 + 2] = b;
        mR1 += r; mG1 += g; mB1 += b;
      }
    }

    const keepMean = mode !== 'coffer' && mode !== 'beamceil';
    const kR = keepMean && mR1 > 1 ? cl(mR0 / mR1, 0.88, 1.12) : 1;
    const kG = keepMean && mG1 > 1 ? cl(mG0 / mG1, 0.88, 1.12) : 1;
    const kB = keepMean && mB1 > 1 ? cl(mB0 / mB1, 0.88, 1.12) : 1;
    for (let i = 0; i < w * h; i++) {
      const q = src[i], al = q >>> 24;
      if (al < 128 || al === 250) continue;
      const R = cl((tmp[i * 3] * kR) | 0, 0, 255);
      const G2 = cl((tmp[i * 3 + 1] * kG) | 0, 0, 255);
      const B = cl((tmp[i * 3 + 2] * kB) | 0, 0, 255);
      out[i] = (al << 24) | (B << 16) | (G2 << 8) | R;
    }

    const m1 = downMip(out, w, h);
    const m2 = m1 ? downMip(m1.d, m1.w, m1.h) : null;
    return { d: out, m1, m2 };
  }

  // Per-stage surface polish recipe: [mode, unifyAmt, calmSat, strength]
  // Stage 1 (nave) keeps its iconic gothic checkered floor untouched!
  const SURF_PLAN = {
    crypt: {
      floors: {
        0: ['calm',      0.40, 0.15, 0.90], // fix7: blotchy brown-green crypt cobble, keep pixel stone
        1: ['calm',      0.45, 0.18, 0.90], // fix7: blotchy mossy crypt cobble, keep pixel stone
        4: ['slab',      0.25, 0.00, 1.05], // plain dark slab
        11:['flagstone', 0.70, 0.28, 0.95],
      },
      ceils: { 0: ['coffer', 0.20, 0.00, 1.10] }
    },
    ossuary: {
      floors: {
        4: ['slab', 0.25, 0.00, 1.00],
      },
      ceils: { 0: ['coffer', 0.25, 0.00, 1.00] }
    },
    courtyard: {
      floors: {
        0: ['calm',      0.40, 0.12, 0.90], // fix7: rough violet/green cobble, keep pixel stone
        1: ['calm',      0.40, 0.12, 0.90], // fix7: blotchy purple courtyard flagstones, keep pixel stone
        4: ['slab',      0.55, 0.24, 1.00],
      },
      ceils: { 0: ['coffer', 0.25, 0.00, 0.95] }
    },
    belfry: {
      floors: {
        1: ['plank', 0.20, 0.00, 1.05], // smooth flat red wood floor
        4: ['slab',  0.25, 0.00, 1.00],
        8: ['plank', 0.20, 0.00, 1.00],
      },
      ceils: { 0: ['beamceil', 0.20, 0.00, 1.05], 1: ['beamceil', 0.20, 0.00, 0.95] }
    },
    arena: {
      floors: {
        0: ['flagstone', 0.30, 0.00, 0.90], // plain arena floor
        1: ['flagstone', 0.30, 0.00, 0.90],
        4: ['slab',      0.25, 0.00, 1.00],
      },
      ceils: { 0: ['coffer', 0.25, 0.00, 1.00] }
    },
    necropolis: {
      floors: {
        0: ['flagstone', 0.40, 0.12, 0.95], // plain dark red-brown floor
        1: ['calm',      0.45, 0.18, 0.90], // fix7: blotchy violet/teal cobble, keep pixel stone + palette
        4: ['slab',      0.68, 0.34, 1.00],
      },
      ceils: { 0: ['coffer', 0.25, 0.00, 1.00] }
    },
    kennels: {
      floors: {
        0: ['calm',      0.40, 0.10, 0.90], // fix7: blotchy purple/red kennel cobble, keep pixel stone
        4: ['slab',      0.25, 0.00, 1.05], // plain dark slab
        5: ['calm',      0.40, 0.10, 0.90],
      },
      ceils: { 0: ['coffer', 0.25, 0.00, 1.00] }
    },
    cathedral: {
      floors: {
        4: ['slab', 0.30, 0.10, 0.95],
      },
      ceils: {}
    },
    throne: {
      floors: {
        4: ['slab', 0.25, 0.00, 1.10], // plain dark purple slab (std=8.2)
      },
      ceils: { 0: ['coffer', 0.20, 0.00, 0.95] }
    }
  };

  const POL_CACHE = new WeakMap();
  const MAX_SWAPS = 20;
  const SWAPS = [];
  for (let i = 0; i < MAX_SWAPS; i++) SWAPS.push({ t: null, o: null, o1: undefined, o2: undefined, o39: undefined, spec: null, seed: 0 });
  let swapN = 0;
  let armed = false, swapped = false, dead = false;
  const SEEN_T = new Set();

  function bail(w, e) {
    fail(w, e); dead = true; M.active = false;
    restoreSwaps();
  }

  function prepSwaps(theme) {
    swapN = 0;
    const plan = SURF_PLAN[theme];
    if (!plan || !K.surf) return;
    SEEN_T.clear();
    const blood = typeof FLOORTEX !== 'undefined' && FLOORTEX ? FLOORTEX[6] : null;
    if (plan.floors && typeof FLOORTEX !== 'undefined' && FLOORTEX) {
      for (const k in plan.floors) {
        if (swapN >= MAX_SWAPS) break;
        const idx = k | 0;
        const t = FLOORTEX[idx];
        if (!t || !t.d || t.w !== 64 || t.h !== 64 || SEEN_T.has(t)) continue;
        if (blood && (t === blood || t.d === blood.d)) continue;
        SEEN_T.add(t);
        const s = SWAPS[swapN++];
        s.t = t; s.o = t.d; s.o1 = t._m21m1; s.o2 = t._m21m2; s.o39 = t._m39m;
        s.spec = plan.floors[k]; s.seed = (idx + 1) * 97 + theme.length * 31;
      }
    }
    if (plan.ceils && typeof CEILTEX !== 'undefined' && CEILTEX) {
      for (const k in plan.ceils) {
        if (swapN >= MAX_SWAPS) break;
        const idx = k | 0;
        const t = CEILTEX[idx];
        if (!t || !t.d || t.w !== 64 || t.h !== 64 || SEEN_T.has(t)) continue;
        SEEN_T.add(t);
        const s = SWAPS[swapN++];
        s.t = t; s.o = t.d; s.o1 = t._m21m1; s.o2 = t._m21m2; s.o39 = t._m39m;
        s.spec = plan.ceils[k]; s.seed = 500 + (idx + 1) * 131 + theme.length * 17;
      }
    }
  }

  function applySwaps() {
    for (let i = 0; i < swapN; i++) {
      const s = SWAPS[i], t = s.t;
      const liveD = t.d;
      let pol = POL_CACHE.get(liveD);
      if (!pol) {
        const sp = s.spec;
        pol = sp[0] === 'calm' ? calmKeep(liveD, t.w, t.h, sp[1], sp[2], sp[3]) : polishTexture(liveD, t.w, t.h, sp[0], sp[1], sp[2], sp[3], s.seed);
        POL_CACHE.set(liveD, pol);
        M.n.builds++;
      }
      t.d = pol.d;
      if (t._m21m1 && pol.m1) t._m21m1 = pol.m1;
      if (t._m21m2 && pol.m2) t._m21m2 = pol.m2;
      t._m39m = undefined;
    }
    swapped = true;
    M.n.tex = swapN;
  }

  function restoreSwaps() {
    if (!swapped) return;
    swapped = false;
    for (let i = 0; i < swapN; i++) {
      const s = SWAPS[i], t = s.t;
      if (!t) continue;
      t.d = s.o; t._m21m1 = s.o1; t._m21m2 = s.o2; t._m39m = s.o39;
      s.t = null; s.o = null; s.o1 = undefined; s.o2 = undefined; s.o39 = undefined;
    }
    swapN = 0;
  }

  function install() {
    if (K.surf && typeof renderWorld === 'function' && typeof hazeVivid === 'function') {
      const _rw = renderWorld;
      const rw = function (cam) {
        if (dead || !M.live || !inRun()) { M.active = false; return _rw.apply(this, arguments); }
        const th = curTheme();
        M.theme = th;
        if (!th || th === 'floor' || th === 'abyss') { M.active = false; return _rw.apply(this, arguments); }
        foeTune = FOE_TUNE[th] || FOE_DEF;
        M.active = true;
        armed = true;
        try {
          return _rw.apply(this, arguments);
        } finally {
          armed = false;
          restoreSwaps();
        }
      };
      cp(_rw, rw); rw._fndS84 = 1; renderWorld = rw;

      const _hv = hazeVivid;
      const hv = function () {
        if (armed && !dead && M.live) {
          armed = false;
          try { prepSwaps(M.theme); } catch (e) { bail('prep', e); }
          const r = _hv.apply(this, arguments);
          if (!dead && swapN > 0) {
            try { applySwaps(); } catch (e) { bail('apply', e); }
          }
          return r;
        }
        return _hv.apply(this, arguments);
      };
      cp(_hv, hv); hv._fndS84 = 1; hazeVivid = hv;
    }

    if (K.foe && typeof drawSprite === 'function') {
      const _ds = drawSprite;
      const ds = function (cam, s) {
        if (!dead && M.live && s && (s.ent || s.entB) && inRun()) {
          const th = M.theme || curTheme();
          if (th && th !== 'floor' && th !== 'abyss') {
            foeTune = FOE_TUNE[th] || FOE_DEF;
            try { return drawEnemySprite(cam, s); }
            catch (e) { bail('foe', e); }
          }
        }
        return _ds.apply(this, arguments);
      };
      cp(_ds, ds); ds._fndS84 = 1; drawSprite = ds;
    }
  }

  try { install(); } catch (e) { bail('install', e); }
})();
