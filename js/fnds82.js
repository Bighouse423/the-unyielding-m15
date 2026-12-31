'use strict';
// ===== fndS82a: source-tied light pools + motes near lights. VISUAL ONLY.
//   ?fndS82=0       master off = fndS81a exactly (no hooks installed)
//   ?fndS82light=0  light pools off
//   ?fndS82motes=0  motes off
// Only real flame props (torches, braziers, candelabras) cast a pool, in the colour of their visible flame.
//  - Walls: each wall face gets its own baked pool, weighted by how squarely it faces the source and blocked by geometry.
//    Applied through lightAt while the world is drawn, so walls and floors are lit independently.
//  - Floors: pools baked into the static lightmap layer, held back on bright or saturated floor art.
//  - Away from sources light is left alone or deepened slightly. No global tint, no extra saturation.
//  - Per-theme tuning below. Unknown themes, the chapel, upper/lower side floors, the Abyss and any error fall back to the original look.
//  - Motes: a few crisp motes around each flame and inside light shafts; depth tested.
// No collectSprites wrapper, no per-frame allocation, no game RNG, no map or gameplay edits.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS82');
  const K = { light: !off && !z('fndS82light'), motes: !off && !z('fndS82motes') };
  const M = window.FNDS82 = { v: 'fndS82a', on: !off, k: K, live: true, n: { bakes: 0, ms: 0, src: 0, motes: 0, drawn: 0, err: 0 }, err: [] };
  M.st = () => ({ v: M.v, on: M.on, theme: M.theme, active: !!M.active, live: M.live, k: Object.assign({}, K), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const fail = (w, e) => { M.n.err++; if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (_) { } } return b; };
  const poll = fn => { const t0 = Date.now(); const id = setInterval(() => { try { if (fn() || Date.now() - t0 > 20000) clearInterval(id); } catch (e) { fail('poll', e); clearInterval(id); } }, 80); };
  const T = M.tune = { wall: 1.0, floor: 1.0, deep: 0.16, rad: 1.0, gain: 1.0 };
  // w = wall pool, f = floor pool, d = darkening away from sources, n = share of neutral white mixed into the pool colour, c = how far to hold back a surface's dominant channel
  const TUNE = M.TUNE = {
    nave:       { w: 0.9, f: 1.0, d: 0.8, n: 0.25 },
    crypt:      { w: 0.85, f: 0.6, d: 0.8, n: 0.35, c: 1 },
    ossuary:    { w: 0, f: 0, d: 0, n: 0.5 },      // already saturated red: original lighting
    courtyard:  { w: 0.7, f: 0.55, d: 0.7, n: 0.35 },
    belfry:     { w: 0, f: 0, d: 0, n: 0.5 },      // already saturated red: original lighting
    arena:      { w: 0, f: 0, d: 0, n: 0.5 },      // already saturated red: original lighting
    necropolis: { w: 0.45, f: 0.4, d: 0.6, n: 0.55 },
    kennels:    { w: 0, f: 0, d: 0, n: 0.5 },      // already saturated red: original lighting
    cathedral:  { w: 0.5, f: 0.3, d: 0.7, n: 0.4 },
    throne:     { w: 0.7, f: 0.35, d: 0.5, n: 0.45 },
  };
  let TU = TUNE.nave;
  function pickTune() {
    let n = RUN.stage | 0, cfg = RUN.cfg;
    const fl = window.M20 && M20.FL && M20.FL.cur;
    if (fl) { M.theme = 'floor:' + fl; return null; }   // side floors have their own palettes: original lighting
    if (!cfg || cfg.n !== n) cfg = stageCfg(n);
    M.theme = (cfg && cfg.theme) || '';
    if (!cfg || cfg.m13sanct || !Object.prototype.hasOwnProperty.call(TUNE, M.theme)) return null;
    const t = TUNE[M.theme]; return t && (t.w > 0 || t.f > 0) ? t : null;
  }
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && G.state !== 'title' && typeof LEVEL !== 'undefined' && !!LEVEL && LEVEL.kind !== 'hub';
  function hsh(a, b, c) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const ALB = new WeakMap();
  function alb(t) {
    if (!t || !t.d || !t.d.length) return [0.4, 0.4, 0.4];
    let a = ALB.get(t); if (a) return a;
    let r = 0, g = 0, b = 0, n = 0; const d = t.d, st = Math.max(1, (d.length / 600) | 0);
    for (let i = 0; i < d.length; i += st) { const q = d[i]; if ((q >>> 24) < 128) continue; r += q & 255; g += (q >> 8) & 255; b += (q >> 16) & 255; n++; }
    n = (n || 1) * 255; a = [r / n, g / n, b / n]; ALB.set(t, a); return a;
  }

  // ---------- sources ----------
  const WARM = [1.0, 0.62, 0.32], GREEN = [0.32, 1.0, 0.52], CANDLE = [1.0, 0.7, 0.4];
  function sources(ban) {
    const out = [], L = Array.isArray(LEVEL.lights) ? LEVEL.lights : [];
    for (const p of Array.isArray(LEVEL.props) ? LEVEL.props : []) {
      if (!p) continue;
      const ty = p.type; if (ty !== 'torch' && ty !== 'brazier' && ty !== 'candelabra') continue;
      let x = p.x, y = p.y, c = cellAt(x, y);
      if (c < 0 || SOLID[c] || !isFinite(x + y)) continue;
      if (ban[c]) continue;
      let best = null, bd = 0.9;
      for (const l of L) { if (!l || !l.c) continue; const d = Math.hypot(l.x - x, l.y - y); if (d < bd) { bd = d; best = l; } }
      let col = ty === 'candelabra' ? CANDLE : p.green ? GREEN : WARM;
      if (best && ty !== 'candelabra') {   // keep the paired light's hue only when it agrees with the visible flame
        const lc = best.c, isG = lc[1] > lc[0] && lc[1] > lc[2], isW = lc[0] >= lc[1] && lc[0] > lc[2] + 0.2;
        if ((p.green && isG) || (!p.green && isW)) col = [lc[0] * 0.6 + col[0] * 0.4, lc[1] * 0.6 + col[1] * 0.4, lc[2] * 0.6 + col[2] * 0.4];
      }
      const mx = Math.max(col[0], col[1], col[2]) || 1;
      col = [col[0] / mx, col[1] / mx, col[2] / mx];
      // soften the hue a little so pools add light rather than saturation
      const nn = TU.n; const soft = [col[0] * (1 - nn) + nn, col[1] * (1 - nn) + nn, col[2] * (1 - nn) + nn];
      // emitter pushed off the mounting wall
      let ex = x, ey = y;
      if (ty === 'torch') {
        const fx = x - Math.floor(x), fy = y - Math.floor(y);
        if (fx < 0.3 && SOLID[c - 1]) ex = Math.floor(x) + 0.55; else if (fx > 0.7 && SOLID[c + 1]) ex = Math.floor(x) + 0.45;
        if (fy < 0.3 && SOLID[c - MW]) ey = Math.floor(y) + 0.55; else if (fy > 0.7 && SOLID[c + MW]) ey = Math.floor(y) + 0.45;
      }
      const f = FH[c];
      const fz = ty === 'torch' ? (p.z || 1.5) + 0.25 : ty === 'brazier' ? 0.85 : 0.9;
      out.push({ ty, x, y, ex, ey, f, fz, c: soft, raw: col,
        R: (ty === 'torch' ? 2.7 : ty === 'brazier' ? 3.2 : 1.9) * T.rad,
        I: ty === 'torch' ? 1 : ty === 'brazier' ? 1.1 : 0.7 });
    }
    return out;
  }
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

  // ---------- bake ----------
  const FS = 4;   // samples along each wall face
  let rec = null, curLM = null, curLT = null, curLv = null, sig = 0, tick = 0, re = 0;
  const RECS = new WeakMap();
  function tsig() { let s = 0; const N = LTr.length; for (let i = 0; i < N; i += 7) s += LTr[i] + LTg[i]; return s + LTr[N - 1] * 1000 + LTr[N - 2] * 1000; }
  function apply(R, s) { const D = R.d; for (let i = 0, j = 0; i < R.N; i++, j += 3) { R.a[0][i] += D[j] * s; R.a[1][i] += D[j + 1] * s; R.a[2][i] += D[j + 2] * s; } R.on = s > 0; }

  // Added light for one surface point. e = existing light, a = albedo, w = pool weight, c = colour.
  // Aims for a visible rise in the displayed colour without clipping; returns scale on c.
  function amount(e, a, c, w, lift, ceil, maxAdd) {
    if (w <= 0) return 0;
    let resp = 0, cur = 0;
    for (let k = 0; k < 3; k++) { resp = Math.max(resp, a[k] * c[k]); cur = Math.max(cur, a[k] * e[k]); }
    resp = Math.max(resp, 0.08);
    const room = 1 - sm(ceil * 0.6, ceil * 1.1, cur);
    // relative rise, bounded in absolute displayed terms
    let add = lift * (0.22 + cur) / resp;
    add = Math.min(add, maxAdd);
    const head = Math.max(0.45, (ceil * 1.2 - cur) / resp);
    return Math.min(add, head) * w * (0.6 + 0.4 * room);
  }

  function bake() {
    const t0 = performance.now();
    const lw = MW * LR, lh = MH * LR, N = lw * lh, NC = MW * MH;
    if (rec && rec.on) apply(rec, -1);
    rec = null; MP = null; M.active = false; M.src = []; M.n.src = 0; M.n.motes = 0;
    if (!LMr || LMr.length !== N || LMg.length !== N || LMb.length !== N || LTr.length !== N || LTg.length !== N || LTb.length !== N || !SOLID || SOLID.length < NC || N > 400000) return;
    const old = RECS.get(LMr); if (old && old.on) apply(old, -1);
    const tu = pickTune(); if (!tu) return;
    TU = tu;
    const ban = banMask(), S = sources(ban); M.n.src = S.length; M.src = S;
    if (!S.length) return;
    const D = new Float32Array(N * 3);
    let W = null, F = null;
    if (K.light) {
      const F34 = (typeof M34V !== 'undefined' && M34V && M34V.f) || null, W34 = (typeof M34V !== 'undefined' && M34V && M34V.w) || null;
      const E = i => [LMr[i] + LTr[i] * 0.82, LMg[i] + LTg[i] * 0.82, LMb[i] + LTb[i] * 0.82];
      const acc = new Float32Array(N * 3), cov = new Float32Array(N);
      // one albedo for all walls of the stage, so neighbouring faces never step
      const wa = [0, 0, 0]; let wn = 0;
      for (let c = 1; c < NC - MW - 1; c++) if (SOLID[c] && (!SOLID[c - 1] || !SOLID[c + 1] || !SOLID[c - MW] || !SOLID[c + MW])) { const def = (W34 && W34[c]) || WALLDEFS[WT[c]]; const a = alb(def && def.base); wa[0] += a[0]; wa[1] += a[1]; wa[2] += a[2]; wn++; }
      for (let k = 0; k < 3; k++) wa[k] = wn ? wa[k] / wn : 0.4;
      // wall faces: key = ni*4+face ; face 0: seen from -x, 1: from +x, 2: from -y, 3: from +y
      const NX = [-1, 1, 0, 0], NY = [0, 0, -1, 1];
      W = new Float32Array(NC * 4 * FS * 3);
      const wcov = new Float32Array(NC * 4 * FS); F = new Uint8Array(NC * 4);
      // limit the boost on saturated wall art; smoothed along each wall run so the limit itself makes no edge
      let WK = new Float32Array(NC * 4).fill(1);
      const wsat = (Math.max(wa[0], wa[1], wa[2]) - Math.min(wa[0], wa[1], wa[2])) / (Math.max(wa[0], wa[1], wa[2]) || 1);
      for (let ni = 0; ni < NC; ni++) for (let f = 0; f < 4; f++) {
        const ox = ni % MW + NX[f], oy = ((ni / MW) | 0) + NY[f]; if (ox < 0 || oy < 0 || ox >= MW || oy >= MH) continue;
        const oc = oy * MW + ox; if (SOLID[oc] || (!SOLID[ni] && FH[ni] <= FH[oc])) continue;
        F[ni * 4 + f] = 1;
        const def = (W34 && W34[ni]) || WALLDEFS[WT[ni]]; const a = alb(def && def.base);
        const hi = Math.max(a[0], a[1], a[2]), lo = Math.min(a[0], a[1], a[2]), sat = hi > 0 ? (hi - lo) / hi : 0;
        WK[ni * 4 + f] = TU.c ? 1 - 0.6 * sm(0.3, 0.5, sat) : 1 - 0.25 * sm(Math.min(wsat, 0.5), Math.min(wsat, 0.5) + 0.3, sat);
      }
      for (let it = 0; it < 2; it++) {
        const O = WK.slice();
        for (let k = 0; k < NC * 4; k++) { if (!F[k]) continue; const st = (k & 3) < 2 ? MW * 4 : 4; let s = WK[k] * 2, c = 2;
          if (k - st >= 0 && F[k - st]) { s += WK[k - st]; c++; } if (k + st < NC * 4 && F[k + st]) { s += WK[k + st]; c++; } O[k] = s / c; }
        WK = O;
      }
      const facePt = (ni, f, s) => { const mx = ni % MW, my = (ni / MW) | 0, u = (s + 0.5) / FS;
        return f === 0 ? [mx - 0.05, my + u] : f === 1 ? [mx + 1.05, my + u] : f === 2 ? [mx + u, my - 0.05] : [mx + u, my + 1.05]; };
      const tix = (x, y) => cl((y * LR) | 0, 0, lh - 1) * lw + cl((x * LR) | 0, 0, lw - 1);
      // hold back the channel a surface already dominates, so the pool adds light instead of more of that hue
      const bal = (c, a) => { const k = TU.c || 0.3, hi = Math.max(a[0], a[1], a[2], 0.02); return [0, 1, 2].map(q => c[q] * (1 - k * 0.6 * Math.pow(a[q] / hi, 3))); };
      // crypt: aim for a displayed colour close to the flame, compensating for red-tinted art and light
      const comp = (c, a, e) => { const s = [a[0] * e[0], a[1] * e[1], a[2] * e[2]], hi = Math.max(s[0], s[1], s[2], 0.01);
        return [0, 1, 2].map(q => c[q] * cl(Math.pow(0.55 * hi / Math.max(s[q], 0.004), 0.9), 0.4, 1.15)); };
      const merge = (A, j, C, ci, c, v, w) => {   // soft union so overlapping pools don't stack
        for (let k = 0; k < 3; k++) { const o = A[j + k], n = c[k] * v; A[j + k] = Math.max(o, n) + 0.2 * Math.min(o, n); }
        if (w > C[ci]) C[ci] = w;
      };
      for (const s of S) {
        const R = s.R;
        // floor
        const x0 = Math.max(0, Math.floor((s.ex - R) * LR)), x1 = Math.min(lw - 1, Math.ceil((s.ex + R) * LR));
        const y0 = Math.max(0, Math.floor((s.ey - R) * LR)), y1 = Math.min(lh - 1, Math.ceil((s.ey + R) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
          const c = ((ly / LR) | 0) * MW + ((lx / LR) | 0); if (SOLID[c]) continue;
          const x = (lx + 0.5) / LR, y = (ly + 0.5) / LR, d = Math.hypot(x - s.ex, y - s.ey); if (d >= R) continue;
          if (!vis(s.ex, s.ey, x, y)) continue;
          const w = 1 - sm(0.4, R, d), i = ly * lw + lx;
          const a = alb((F34 && F34[c]) || FLOORTEX[FT[c]]);
          const hi = Math.max(a[0], a[1], a[2]), lo = Math.min(a[0], a[1], a[2]), sat = hi > 0 ? (hi - lo) / hi : 0;
          // hold back bright and saturated floors
          let keep = (1 - sm(0.45, 0.8, hi)) * (1 - 0.85 * sm(0.55, 0.9, sat) * sm(0.15, 0.3, hi));
          if (FT[c] === 6) keep = 0;
          const e = E(i);
          merge(acc, i * 3, cov, i, TU.c ? comp(s.c, a, e) : bal(s.c, a), amount(e, a, s.c, w * (0.4 + 0.6 * w) * s.I * keep * T.floor * TU.f, 1.3, 0.8, 3.2), w);
        }
        // walls
        const RW = R * 0.95;
        for (let my = Math.max(0, Math.floor(s.ey - RW) - 1); my <= Math.min(MH - 1, Math.ceil(s.ey + RW)); my++)
          for (let mx = Math.max(0, Math.floor(s.ex - RW) - 1); mx <= Math.min(MW - 1, Math.ceil(s.ex + RW)); mx++) {
            const ni = my * MW + mx;
            for (let f = 0; f < 4; f++) {
              const ox = mx + NX[f], oy = my + NY[f]; if (ox < 0 || oy < 0 || ox >= MW || oy >= MH) continue;
              const oc = oy * MW + ox; if (SOLID[oc]) continue;
              if (!SOLID[ni] && FH[ni] <= FH[oc]) continue;
              const a = wa, fdef = (W34 && W34[ni]) || WALLDEFS[WT[ni]], fa = alb(fdef && fdef.base), fc = bal(s.c, fa);
              const hi = Math.max(a[0], a[1], a[2]), lo = Math.min(a[0], a[1], a[2]), sat = hi > 0 ? (hi - lo) / hi : 0;
              const keep = 1 - 0.5 * sm(0.8, 0.97, sat) * sm(0.5, 0.8, hi);
              for (let q = 0; q < FS; q++) {
                const pt = facePt(ni, f, q), vx = s.ex - pt[0], vy = s.ey - pt[1], d = Math.hypot(vx, vy) || 1e-3;
                if (d >= RW) continue;
                const nd = (vx * NX[f] + vy * NY[f]) / d; if (nd <= 0.02) continue;
                if (!vis(s.ex, s.ey, pt[0] + NX[f] * 0.1, pt[1] + NY[f] * 0.1)) continue;
                const w = (1 - sm(0.3, RW, d)) * sm(0.02, 0.4, nd), wi = (ni * 4 + f) * FS + q;
                const we = E(tix(pt[0], pt[1]));
                merge(W, wi * 3, wcov, wi, TU.c ? comp(s.c, fa, we) : fc, amount(we, wa, s.c, w * w * s.I * keep * T.wall * TU.w * WK[ni * 4 + f], 1.3, 0.95, 1.6), w);
              }
            }
          }
      }
      // compose: pools up, surroundings slightly down (less on already very dark art)
      for (let ly = 0; ly < lh; ly++) for (let lx = 0; lx < lw; lx++) {
        const c = ((ly / LR) | 0) * MW + ((lx / LR) | 0); if (SOLID[c]) continue;
        const i = ly * lw + lx, j = i * 3, e = E(i), a = alb((F34 && F34[c]) || FLOORTEX[FT[c]]);
        const shown = Math.max(a[0] * e[0], a[1] * e[1], a[2] * e[2]);
        const dk = T.deep * TU.d * 0.7 * (1 - sm(0, 0.6, cov[i])) * (0.25 + 0.75 * sm(0.15, 0.6, shown));
        for (let k = 0; k < 3; k++) D[j + k] = acc[j + k] - e[k] * dk;
      }
      for (let i = 0; i < N; i++) {   // extend under wall feet for bilinear sampling
        const lx = i % lw, ly = (i / lw) | 0; if (!SOLID[((ly / LR) | 0) * MW + ((lx / LR) | 0)]) continue;
        for (let s = 0; s < 4; s++) { const q = s === 0 ? i - 1 : s === 1 ? i + 1 : s === 2 ? i - lw : i + lw; if (q < 0 || q >= N) continue;
          if (!SOLID[((((q / lw) | 0) / LR) | 0) * MW + (((q % lw) / LR) | 0)]) { D[i * 3] = D[q * 3]; D[i * 3 + 1] = D[q * 3 + 1]; D[i * 3 + 2] = D[q * 3 + 2]; break; } }
      }
      for (let it = 0; it < (TU.c ? 8 : 3); it++) {
        const O = W.slice();
        for (let k = 0; k < NC * 4; k++) { if (!F[k]) continue; const st = (k & 3) < 2 ? MW * 4 : 4;
          for (let q = 0; q < FS; q++) { const i = k * FS + q;
            const l = q > 0 ? i - 1 : (k - st >= 0 && F[k - st] ? (k - st) * FS + FS - 1 : i), r = q < FS - 1 ? i + 1 : (k + st < NC * 4 && F[k + st] ? (k + st) * FS : i);
            for (let c = 0; c < 3; c++) O[i * 3 + c] = (W[l * 3 + c] + 2 * W[i * 3 + c] + W[r * 3 + c]) * 0.25; } }
        W = O;
      }
      for (let ni = 0; ni < NC; ni++) for (let f = 0; f < 4; f++) {
        if (!F[ni * 4 + f]) continue;
        const a = wa;
        for (let q = 0; q < FS; q++) {
          const pt = facePt(ni, f, q), e = E(tix(pt[0], pt[1])), wi = (ni * 4 + f) * FS + q;
          const shown = Math.max(a[0] * e[0], a[1] * e[1], a[2] * e[2]);
          const dk = T.deep * TU.d * 1.3 * (1 - sm(0, 0.6, wcov[wi])) * (0.25 + 0.75 * sm(0.15, 0.6, shown));
          for (let k = 0; k < 3; k++) W[wi * 3 + k] -= e[k] * dk;
        }
      }
    }
    for (let i = 0; i < D.length; i++) if (!isFinite(D[i])) throw new Error('bad light value');
    if (W) for (let i = 0; i < W.length; i++) if (!isFinite(W[i])) W[i] = 0;
    if (K.motes) placeMotes(S, ban);
    rec = { a: [LMr, LMg, LMb], d: D, W, F, N, lw, lh, solid: SOLID, on: false };
    RECS.set(LMr, rec); M.active = true;
    if (M.live) apply(rec, 1);
    M.n.bakes++; M.n.ms = +(performance.now() - t0).toFixed(1);
  }
  M.rebake = () => { try { bake(); } catch (e) { bail('bake', e); } };
  M.set = v => { M.live = !!v; if (rec && rec.on !== M.live) apply(rec, M.live ? 1 : -1); };

  // ---------- motes ----------
  const ST = 12, MAXD = 40, RAD = 7;
  let MP = null, nM = 0, GX = null, GY = null, GS = null, GN = null, nG = 0;
  function placeMotes(S, ban) {
    const seed = (RUN.seed | 0) ^ ((RUN.stage | 0) * 977);
    const th = M.theme;
    const rise = th === 'kennels' || th === 'arena' ? 0.16 : th === 'ossuary' ? -0.05 : 0.05;
    const groups = [];
    for (const s of S) groups.push({ x: s.ex, y: s.ey, r: s.ty === 'candelabra' ? 0.6 : 1.0, z0: Math.max(s.f + 0.35, Math.min(s.fz, s.f + 1.6) - 1.0), z1: Math.min(s.fz, s.f + 1.6) + 0.3, c: s.raw, n: s.ty === 'candelabra' ? 3 : s.ty === 'brazier' ? 8 : 7 });
    for (const sh of Array.isArray(LEVEL.shafts) ? LEVEL.shafts : []) {
      if (!sh || !sh.c || !(sh.i > 0.05)) continue;
      const c = cellAt(sh.x, sh.y); if (c < 0 || SOLID[c] || ban[c]) continue;
      const mx = Math.max(sh.c[0], sh.c[1], sh.c[2]) || 1;
      groups.push({ x: sh.x, y: sh.y, r: Math.min(0.8, (sh.w || 1) * 0.4), z0: Math.max(FH[c], sh.z0) + 0.3, z1: Math.min(sh.z1, Math.max(FH[c], sh.z0) + 2.6), c: [sh.c[0] / mx, sh.c[1] / mx, sh.c[2] / mx], n: 7 });
    }
    let tot = 0; for (const g of groups) tot += g.n;
    MP = new Float32Array(tot * ST); nG = groups.length; nM = 0;
    GX = new Float32Array(nG); GY = new Float32Array(nG); GS = new Int32Array(nG); GN = new Int32Array(nG);
    groups.forEach((g, gi) => {
      GX[gi] = g.x; GY[gi] = g.y; GS[gi] = nM;
      for (let k = 0; k < g.n * 4 && nM - GS[gi] < g.n; k++) {
        const an = hsh(gi, k, seed) * 6.283, rr = 0.25 + (g.r - 0.2) * Math.sqrt(hsh(gi, k + 1000, seed));
        const x = g.x + Math.cos(an) * rr, y = g.y + Math.sin(an) * rr, c = cellAt(x, y);
        if (cellAt(x + 0.15, y) < 0) continue;
        if (c < 0 || SOLID[c] || !vis(g.x, g.y, x, y)) continue;
        const z0 = Math.max(g.z0, FH[c] + 0.25), z1 = Math.min(g.z1, CH[c] - 0.2); if (z1 - z0 < 0.4) continue;
        const o = nM * ST;
        MP[o] = x; MP[o + 1] = y; MP[o + 2] = z0; MP[o + 3] = z1 - z0; MP[o + 4] = hsh(gi, k + 2000, seed);
        MP[o + 5] = hsh(gi, k + 3000, seed) * 6.28; MP[o + 6] = 0.6 + hsh(gi, k + 4000, seed) * 0.8; MP[o + 7] = rise;
        for (let q = 0; q < 3; q++) MP[o + 8 + q] = Math.min(255, (150 + 105 * g.c[q]) * T.gain);
        MP[o + 11] = hsh(gi, k + 5000, seed);
        nM++;
      }
      GN[gi] = nM - GS[gi];
    });
    M.n.motes = nM;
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
  function drawMotes(cam) {
    let drawn = 0;
    if (!MP || !M.live || curLv !== LEVEL || curSo !== SOLID) { M.n.drawn = 0; return; }
    const gv = (window.M195 && M195.govState && M195.govState.level) | 0;
    const cap = gv >= 3 ? 14 : gv >= 2 ? 24 : MAXD;
    const t = G.t || 0, dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), hor = EH / 2 + cam.pitch, hw = EW / 2, mask = ~(RK - 1);
    for (let gi = 0; gi < nG && drawn < cap; gi++) {
      const gx = GX[gi] - cam.x, gy = GY[gi] - cam.y, gd = gx * dx + gy * dy;
      if (gd < -0.5 || gd > RAD + 1) continue;
      const gl = -gx * dy + gy * dx; if (gl > gd + 1.5 || gl < -gd - 1.5) continue;
      const end = GS[gi] + GN[gi];
      for (let m = GS[gi]; m < end; m++) {
        const o = m * ST, ph = MP[o + 5], sp = MP[o + 6], span = MP[o + 3];
        const rx = MP[o] + Math.sin(t * 0.5 * sp + ph) * 0.14 - cam.x, ry = MP[o + 1] + Math.cos(t * 0.41 * sp + ph * 1.7) * 0.14 - cam.y;
        const d = rx * dx + ry * dy; if (d < 0.8 || d > RAD) continue;
        const sc = EP / d, sx = hw + (-rx * dy + ry * dx) * sc; if (sx < 0 || sx >= EW - RK) continue;
        let u = MP[o + 4] + t * MP[o + 7] * sp / span; u -= Math.floor(u);
        const sy = hor - (MP[o + 2] + u * span + Math.sin(t * 0.7 * sp + ph) * 0.05 - cam.eye) * sc; if (sy < 0 || sy >= EH - RK) continue;
        let a = Math.min(1, u * 5, (1 - u) * 5);
        if (d < 1.5) a *= (d - 0.8) / 0.7; else if (d > RAD - 2) a *= (RAD - d) / 2;
        a *= 0.78 + 0.22 * Math.sin(t * 1.6 * sp + ph * 3);
        if (a < 0.1) continue;
        const X = (sx | 0) & mask, Y = (sy | 0) & mask;
        if (ZB[Y * EW + X] <= d) continue;
        const r = MP[o + 8] | 0, g = MP[o + 9] | 0, b = MP[o + 10] | 0, A = (a * 245) | 0;
        px(X, Y, d, r, g, b, A);
        if (d < 5.2) {
          // 2x2 core with a faint dark rim underneath so it reads on bright stone too
          px(X + RK, Y, d, r, g, b, A); px(X, Y + RK, d, r, g, b, A); px(X + RK, Y + RK, d, r, g, b, A);
          const A2 = (A * 0.35) | 0; px(X, Y + 2 * RK, d, 20, 12, 10, A2); px(X + RK, Y + 2 * RK, d, 20, 12, 10, A2); px(X + 2 * RK, Y + RK, d, 20, 12, 10, A2);
        }
        if (++drawn >= cap) break;
      }
    }
    M.n.drawn = drawn;
  }

  // ---------- hooks ----------
  let curSo = null, dead = false;
  function bail(w, e) {   // any failure: put the original lighting back and stay out of the way
    fail(w, e); dead = true; M.active = false; MP = null;
    try { if (rec && rec.on) apply(rec, -1); } catch (_) { }
    rec = null;
  }
  function sync() {
    if (LMr !== curLM || LTr !== curLT || LEVEL !== curLv || SOLID !== curSo) {
      curLM = LMr; curLT = LTr; curLv = LEVEL; curSo = SOLID; tick = 0; re = 0;
      bake(); sig = tsig();
    } else if ((++tick % 45) === 0 && re < 2) { const s = tsig(); if (s !== sig) { sig = s; re++; bake(); } }
  }
  M.warm = function () { if (!dead && LMr && LTr && inRun()) { seen = LMr; seenT = LTr; sync(); } };
  let seen = null, seenT = null, fkey = -1, fu = 0, inW = false;
  function hookRW() {
    if (typeof renderWorld !== 'function') return false;
    if (renderWorld._fndS82) return true;
    const _rw = renderWorld;
    const w = function (cam) {
      if (!dead) {
        try {
          if (LMr && LTr && inRun()) { if (LMr === seen && LTr === seenT) sync(); seen = LMr; seenT = LTr; }
          else if (rec && (G.state === 'title' || (typeof RUN !== 'undefined' && RUN.hub))) { if (rec.on) apply(rec, -1); rec = null; MP = null; curLM = null; M.active = false; }
        } catch (e) { bail('bake', e); }
      }
      inW = true; fkey = -1;
      try { return _rw.apply(this, arguments); } finally { inW = false; fkey = -1; }
    };
    cp(_rw, w); w._fndS82 = 1; renderWorld = w; return true;
  }
  function hookLA() {
    if (typeof lightAt !== 'function' || typeof drawFace !== 'function') return false;
    if (lightAt._fndS82) return true;
    const _df = drawFace, _la = lightAt;
    const df = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt) {
      fkey = key; fu = u;
      const r = _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);
      fkey = -1; return r;
    };
    const la = function (x, y, out) {
      const o = _la(x, y, out);
      const R = rec;
      if (R === null || !R.on || R.W === null || R.a[0] !== LMr || R.solid !== SOLID) return o;
      // take the floor delta back out: sprites keep their original light, walls get their own
      let lx = (x * LR) | 0, ly = (y * LR) | 0;
      if (lx < 0) lx = 0; else if (lx >= R.lw) lx = R.lw - 1; if (ly < 0) ly = 0; else if (ly >= R.lh) ly = R.lh - 1;
      const D = R.d; let r, g, b;
      if (RK > 1 && window.M20M && M20M.lmap) {   // match m20m's bilinear sampling exactly
        const fx = x * LR, fy = y * LR; let x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        if (x0 < 0) x0 = 0; else if (x0 >= R.lw) x0 = R.lw - 1; if (y0 < 0) y0 = 0; else if (y0 >= R.lh) y0 = R.lh - 1;
        const x1 = x0 + 1 >= R.lw ? R.lw - 1 : x0 + 1, y1 = y0 + 1 >= R.lh ? R.lh - 1 : y0 + 1;
        const a0 = (y0 * R.lw + x0) * 3, a1 = (y0 * R.lw + x1) * 3, a2 = (y1 * R.lw + x0) * 3, a3 = (y1 * R.lw + x1) * 3;
        const w0 = (1 - tx) * (1 - ty), w1 = tx * (1 - ty), w2 = (1 - tx) * ty, w3 = tx * ty;
        r = o[0] - (D[a0] * w0 + D[a1] * w1 + D[a2] * w2 + D[a3] * w3);
        g = o[1] - (D[a0 + 1] * w0 + D[a1 + 1] * w1 + D[a2 + 1] * w2 + D[a3 + 1] * w3);
        b = o[2] - (D[a0 + 2] * w0 + D[a1 + 2] * w1 + D[a2 + 2] * w2 + D[a3 + 2] * w3);
      } else { const j = (ly * R.lw + lx) * 3; r = o[0] - D[j]; g = o[1] - D[j + 1]; b = o[2] - D[j + 2]; }
      if (inW && fkey >= 0 && fkey < R.F.length && R.F[fkey]) {
        const W = R.W; let p = fu * FS - 0.5; if (!(p > -1 && p < FS)) p = 0;
        const q = Math.floor(p), t = p - q, st = (fkey & 3) < 2 ? MW * 4 : 4;
        let i0 = (fkey * FS + q) * 3, i1 = i0 + 3;
        if (q < 0) { const nk = fkey - st; i0 = nk >= 0 && R.F[nk] ? (nk * FS + FS - 1) * 3 : i1; }
        else if (q >= FS - 1) { const nk = fkey + st; i1 = nk < R.F.length && R.F[nk] ? nk * FS * 3 : i0; }
        r += W[i0] + (W[i1] - W[i0]) * t; g += W[i0 + 1] + (W[i1 + 1] - W[i0 + 1]) * t; b += W[i0 + 2] + (W[i1 + 2] - W[i0 + 2]) * t;
      }
      fkey = -1;
      if (!(r === r && g === g && b === b)) { bail('light', 'bad value'); return o; }
      o[0] = r > 0 ? r : 0; o[1] = g > 0 ? g : 0; o[2] = b > 0 ? b : 0;
      return o;
    };
    cp(_df, df); df._fndS82 = 1; drawFace = df;
    cp(_la, la); la._fndS82 = 1; lightAt = la;
    return true;
  }
  function hookRA() {
    if (typeof renderAtmos !== 'function') return false;
    if (renderAtmos._fndS82) return true;
    const _ra = renderAtmos;
    const w = function (cam) {
      const r = _ra.apply(this, arguments);
      if (MP && !dead) { try { if (inRun()) drawMotes(cam); } catch (e) { bail('motes', e); } }
      return r;
    };
    cp(_ra, w); w._fndS82 = 1; renderAtmos = w; return true;
  }
  try {
    if (K.light && !hookLA()) { K.light = false; }   // never bake floor light without the wall hook
    if (!hookRW()) poll(hookRW);
    if (K.motes && !hookRA()) poll(hookRA);
  } catch (e) { bail('install', e); }
})();
