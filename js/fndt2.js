'use strict';
// ===== fndT2: level touch-ups (owner pt697u, round 2).
//   ?fndT2room=0  SIDE-ROOM FALLBACK: about 1 stage in 24 (stages 3-10) got no fndV1 side room because the map is packed. When fndV1
//                 placed none, fndT2 tries once more with a longer tunnel (up to 22 cells instead of 14) and slimmer safety margins
//                 (start / boss / gate / arena), same room kinds, same carving, same rewards, run by fndV1's own room logic. Own RNG
//                 fnv(seed:fndT2:stage), so stages that already had a room are untouched (no cell changes there).
//   ?fndT2stump=0 STAGE 6 STAIR STUMPS: each stump and the landing get their own pillar face (rounded body shading, dark outline
//                 edges), a bright lip band right under the top edge with a dark line beneath it (the silhouette), and a lighter top
//                 with a bright rim, all built from the stage's own textures, so colours stay in style. FX on or off (re-applied when
//                 the art is re-dressed). Stage 6 always; other stages only where fndW1 found the pillar art matching the walls.
// Master ?fndT2=0 = fndN2 exactly. ?fndT2force=1 (testing only) runs the fallback even when fndV1 placed rooms.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndT2');
  const K = { room: !off && !z('fndT2room'), stump: !off && !z('fndT2stump') };
  const M = window.FNDT2 = { on: !off, k: K, n: {}, err: [], v: 'fndT2b', last: null, stump: null };
  if (off) return;
  const FORCE = /[?&]fndT2force=1/.test(Q);
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const fnv = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const mul = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const I = (x, y) => y * MW + x;
  const KINDS = ['stair', 'lamp', 'cache'];
  const SIZE = { stair: [5, 4], lamp: [5, 4], cache: [4, 4] };
  const TUN = 22;
  const st = () => (typeof RUN !== 'undefined' && RUN.on && !RUN.hub) ? RUN.stage : 0;
  const inFloor = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const V1on = k => !/[?&]fndV1=0(&|$)/.test(Q) && !new RegExp('[?&]fndV1' + k + '=0(&|$)').test(Q);

  // ================================================================ 1) side-room fallback
  function reach() {
    const s = LEVEL.start; if (!s) return null; const seen = new Uint8Array(MW * MH), q = [I(Math.floor(s.x), Math.floor(s.y))]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const j = I(xx, yy); if (seen[j] || SOLID[j] || FH[j] < -0.5) continue; seen[j] = 1; q.push(j); } }
    return seen;
  }
  const marker = B => (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MH - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MW - 1, Math.ceil(x1)); x++) B[I(x, y)] = 1; };
  function common(B, V, mark) {
    const cells = c => { for (const i of c) { const x = i % MW, y = (i / MW) | 0; mark(x - 1, y - 1, x + 1, y + 1); } };
    try { const E = LEVEL.exp01; if (E && E.undo) cells(E.undo.keys()); } catch (e) { }
    try { const F = LEVEL.fndV; if (F && F.undo) cells(F.undo.keys()); } catch (e) { }
    cells(V.undo.keys());
    for (const s of LEVEL.secrets || []) if (s.box) mark(s.box[0] - 1, s.box[1] - 1, s.box[2], s.box[3]);
    for (const c of LEVEL.cracks || []) mark(c.x - 1, c.y - 1, c.x + 1, c.y + 1);
  }
  function blockedT(V) {   // tunnels: never in / next to another room's cells, a crack, a secret, the arena or the gate (as fndV1)
    const B = new Uint8Array(MW * MH), mark = marker(B); common(B, V, mark);
    const A = LEVEL.arena; if (A) mark(A.x0 - 1, A.y0 - 1, A.x1 + 1, A.y1 + 1);
    const gd = LEVEL.doors && LEVEL.doors.gate; if (gd) mark(gd.x - 2, gd.y - 2, gd.x + 2, gd.y + 2);
    return B;
  }
  function blocked(V) {    // rooms: slimmer margins than fndV1 (start / boss / gate 2 instead of 3, arena 1 instead of 2, rooms 2 instead of 3)
    const B = new Uint8Array(MW * MH), mark = marker(B); common(B, V, mark);
    const A = LEVEL.arena; if (A) mark(A.x0 - 1, A.y0 - 1, A.x1 + 1, A.y1 + 1);
    if (LEVEL.boss) mark(LEVEL.boss.x - 2, LEVEL.boss.y - 2, LEVEL.boss.x + 2, LEVEL.boss.y + 2);
    const gd = LEVEL.doors && LEVEL.doors.gate; if (gd) mark(gd.x - 2, gd.y - 2, gd.x + 2, gd.y + 2);
    const s = LEVEL.start; if (s) mark(s.x - 2, s.y - 2, s.x + 2, s.y + 2);
    for (const r of V.rooms) mark(r.box[0] - 2, r.box[1] - 2, r.box[2] + 1, r.box[3] + 1);
    return B;
  }
  function geo(c) {
    const w = c.w, d = c.d, x0 = c.x0, y0 = c.y0;
    const X = (u, v) => c.side === 0 ? [x0 + u, y0 + d - 1 - v] : c.side === 1 ? [x0 + w - 1 - u, y0 + v] : c.side === 2 ? [x0 + d - 1 - v, y0 + w - 1 - u] : [x0 + v, y0 + u];
    const back = c.side === 0 ? [0, -1] : c.side === 1 ? [0, 1] : c.side === 2 ? [-1, 0] : [1, 0];
    return { X, back };
  }
  function fit(k, R, RE, B, BT) {
    const out = [], w = SIZE[k][0], d = SIZE[k][1], m = (w - 1) >> 1;
    for (const side of [0, 1, 2, 3]) {
      const Wd = side < 2 ? w : d, Hd = side < 2 ? d : w;
      for (let y0 = 1; y0 + Hd + 1 < MH; y0++) for (let x0 = 1; x0 + Wd + 1 < MW; x0++) {
        let ok = true;
        for (let y = y0 - 1; y <= y0 + Hd && ok; y++) for (let x = x0 - 1; x <= x0 + Wd; x++) { const i = I(x, y); if (!SOLID[i] || B[i]) { ok = false; break; } }
        if (!ok) continue;
        const c = { x0, y0, w, d, side }, Gm = geo(c), [ex, ey] = Gm.X(m, 0), dx = -Gm.back[0], dy = -Gm.back[1];
        const tun = []; let x = ex + dx, y = ey + dy, hit = -1;
        for (let q = 0; q < TUN; q++) {
          if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) break; const i = I(x, y);
          if (!SOLID[i]) { if (RE[i] && FH[i] > -0.3 && FH[i] < 1.2 && (SKY[i] || CH[i] - FH[i] > 2.0)) hit = i; break; }
          if (BT[i]) break; const ax = dy !== 0, s1 = ax ? I(x - 1, y) : I(x, y - 1), s2 = ax ? I(x + 1, y) : I(x, y + 1); if (!SOLID[s1] || !SOLID[s2]) break; tun.push(i); x += dx; y += dy;
        }
        if (hit < 0 || tun.length < (k === 'cache' ? 2 : 1)) continue;
        if (k === 'lamp') { const [bx, by] = Gm.X(m, d - 1), nx = bx + Gm.back[0], ny = by + Gm.back[1]; let good = true; for (const [ax, ay] of [[0, 0], [Gm.back[0], Gm.back[1]], [Gm.back[1], Gm.back[0]], [-Gm.back[1], -Gm.back[0]]]) { const j = I(nx + ax, ny + ay); if (!SOLID[j]) good = false; } if (!good) continue; }
        out.push(Object.assign(c, { tun, hit, r: R() }));
      }
    }
    return out;
  }
  function carve(V, i, fh, ch, ft, ct) { if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); SOLID[i] = 0; FH[i] = fh; CH[i] = ch; FT[i] = ft; CT[i] = ct; SKY[i] = 0; V.cells.add(i); }
  const NAME = { cache: 'THE HIGH CACHE' };
  // stamp(): the same rooms fndV1 carves (copied so the fallback can use a longer tunnel); fndV1's tick, sprites and lines run them.
  function stamp(V, k, c, R) {
    const f0 = FH[c.hit], ch = f0 + (k === 'stair' ? 4.3 : 3.9), ft = FT[c.hit], ct = CT[c.hit] || 0;
    const r0 = new Set(V.undo.keys()); const w = c.w, d = c.d, m = (w - 1) >> 1, Gm = geo(c), r = { k, x0: c.x0, y0: c.y0, w, d, side: c.side, f0, ch, tun: c.tun.slice(), hit: c.hit, state: 0, t: 0, fndT2: 1 };
    r.X = Gm.X;
    r.P = (u, v) => { const a = Gm.X(Math.floor(u), Math.floor(v)), fu = u - Math.floor(u), fv = v - Math.floor(v); return c.side === 0 ? [a[0] + fu, a[1] + 1 - fv] : c.side === 1 ? [a[0] + 1 - fu, a[1] + fv] : c.side === 2 ? [a[0] + 1 - fv, a[1] + 1 - fu] : [a[0] + fv, a[1] + fu]; };
    const A = Gm.X(0, 0), Bc = Gm.X(w - 1, d - 1); r.box = [Math.min(A[0], Bc[0]), Math.min(A[1], Bc[1]), Math.max(A[0], Bc[0]) + 1, Math.max(A[1], Bc[1]) + 1];
    for (let y = r.box[1] - 1; y <= r.box[3]; y++) for (let x = r.box[0] - 1; x <= r.box[2]; x++) { const i = I(x, y); if (!SOLID[i]) continue; if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); WT[i] = (x + y) & 1; }
    for (const i of c.tun) { const x = i % MW, y = (i / MW) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = I(x + a, y + b); if (SOLID[j] && !c.tun.includes(j)) { if (!V.undo.has(j)) V.undo.set(j, [SOLID[j], FH[j], CH[j], FT[j], CT[j], WT[j], SKY[j]]); WT[j] = 0; } } }
    for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) { const [x, y] = Gm.X(u, v); carve(V, I(x, y), f0, ch, ft, ct); }
    c.tun.forEach((i, j) => { if (k === 'cache' && j === c.tun.length - 1) return; carve(V, i, f0, f0 + 2.6, ft, ct); });
    r.door = c.tun[0];
    r.spr = []; r.entry = r.P(m + 0.5, 0.6); r.entryCell = I(...Gm.X(m, 0));
    const set = (u, v, h) => { const [x, y] = Gm.X(u, v), i = I(x, y); FH[i] = h; WT[i] = 3; if (h < f0 - 1) FT[i] = 3; else if (h > f0 + 0.1) FT[i] = 5; return i; };
    const n = w;
    if (k === 'stair') {
      for (let v = 1; v < d - 1; v++) for (let u = 0; u < w; u++) set(u, v, f0 - 2.2);
      const left = R() < 0.5, U = q => left ? q : w - 1 - q;
      r.stumps = [[U(0), 2, 0.42], [U(2), 2, 0.84], [U(4), 2, 1.26]].map(([u, v, h]) => ({ u, v, h, i: set(u, v, f0 + h) }));
      for (let u = 0; u < w; u++) set(u, 3, f0 + 1.68);
      r.top = 1.68; r.goal = r.P(U(0) + 0.5, 3.5);
      r.route = [r.P(U(0) + 0.5, 0.5), r.P(U(0) + 0.5, 2.5), r.P(U(2) + 0.5, 2.5), r.P(U(4) + 0.5, 2.5), r.P(U(4) + 0.5, 3.5), r.goal];
      V.fills.push({ p: r.P(w / 2, 3.5), r: 3.2, i: 0.9, c: [1.0, 0.65, 0.35] }, { p: r.P(w / 2, 2.0), r: 3.0, i: 0.6, c: [0.75, 0.55, 0.9] }, { p: r.P(m + 0.5, 0.5), r: 2.2, i: 0.5, c: [0.8, 0.55, 0.4] });
      r.spr.push({ tex: 'p_excandle', p: r.P(U(0) + 0.5, 3.75), z: 1.68, w: 0.3, h: 0.54 }, { tex: 'p_excandle', p: r.P(U(4) + 0.5, 3.75), z: 1.68, w: 0.3, h: 0.54 });
    } else if (k === 'lamp') {
      r.stones = [0, 2, 4].map(u => { const [x, y] = r.X(u, 2); return { u, i: I(x, y), p: r.P(u + 0.5, 2.5), on: false }; });
      for (const s of r.stones) FT[s.i] = (FT[s.i] === 5 ? 4 : 5);
      let mask = 1 + ((R() * 7) | 0); for (let q = 0; q < 3; q++) if (mask & (1 << q)) for (const j of [q - 1, q, q + 1]) if (j >= 0 && j < 3) r.stones[j].on = !r.stones[j].on;
      if (r.stones.every(s => s.on)) { for (const j of [0, 1]) r.stones[j].on = !r.stones[j].on; }
      r.start = r.stones.map(s => s.on);
      const nb = Gm.back; const [bx, by] = Gm.X(m, d - 1); r.niche = I(bx + nb[0], by + nb[1]);
      { const i = r.niche; if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); WT[i] = 12; }
      r.goal = r.P(m + 0.5, d - 0.6); r.nicheC = [bx + nb[0] + 0.5, by + nb[1] + 0.5];
      V.fills.push({ p: r.P(w / 2, 2.5), r: 3.4, i: 0.7, c: [1.0, 0.75, 0.45] }, { p: r.P(m + 0.5, d - 0.5), r: 2.0, i: 0.5, c: [0.7, 0.8, 1.0] });
      r.spr.push({ tex: 'skullgreen', p: r.P(0.4, d - 0.5), z: 0.02, w: 0.34, h: 0.34, dim: 1 }, { tex: 'skullgreen', p: r.P(w - 0.4, d - 0.5), z: 0.02, w: 0.34, h: 0.34, dim: 1 });
    } else {
      r.wall = c.tun[c.tun.length - 1]; { const i = r.wall; if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); WT[i] = 12; }
      const wx = r.wall % MW, wy = (r.wall / MW) | 0; r.wallC = [wx + 0.5, wy + 0.5];
      r.crack = { x: wx, y: wy, hp: 2, open: false, ch: f0 + 2.6, from: f0 + 2.6, kind: 'false', room: 'fndV1' };
      LEVEL.cracks = LEVEL.cracks || []; LEVEL.cracks.push(r.crack);
      const left = R() < 0.5, U = q => left ? q : n - 1 - q;
      set(U(3), 1, f0 + 0.42); set(U(3), 2, f0 + 0.84); set(U(3), 3, f0 + 1.26); set(U(0), 3, f0 + 1.26); set(U(1), 3, f0 + 1.26);
      r.goal = r.P(U(0) + 0.5, 3.5);
      r.route = [r.P(U(3) + 0.5, 0.5), r.P(U(3) + 0.5, 1.5), r.P(U(3) + 0.5, 2.5), r.P(U(3) + 0.5, 3.5), r.P(U(1) + 0.5, 3.5), r.goal];
      const a = r.X(U(0), 3), b = r.X(U(1), 3); r.sec = { box: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1], minZ: f0 + 1.0, name: NAME.cache, found: false, fndV1: 1 };
      LEVEL.secrets = LEVEL.secrets || []; LEVEL.secrets.push(r.sec);
      V.fills.push({ p: r.P(U(0) + 0.8, 3.5), r: 2.6, i: 0.8, c: [0.45, 1.0, 0.6] }, { p: r.P(n / 2, 1.0), r: 2.6, i: 0.5, c: [0.8, 0.6, 0.45] });
      r.spr.push({ tex: 'p_excandle', p: r.P(U(0) + 0.3, 3.75), z: 1.26, w: 0.3, h: 0.54 });
    }
    r.ring = [...V.undo.keys()].filter(i => !r0.has(i));
    V.rooms.push(r);
    return r;
  }
  function relight(V, rooms, fills) {   // fndV1's relight, for the fallback room only (the rest of the lightmap is already lit)
    try {
      if (typeof LMr === 'undefined' || !LMr) return; const LW = MW * LR;
      for (const r of rooms) {
        const hx = r.hit % MW, hy = (r.hit / MW) | 0; let br = 0, bg = 0, bb = 0, nn = 0;
        for (let ly = hy * LR; ly < hy * LR + LR; ly++) for (let lx = hx * LR; lx < hx * LR + LR; lx++) { const j = ly * LW + lx; br += LMr[j]; bg += LMg[j]; bb += LMb[j]; nn++; }
        br = Math.max(0.32, br / nn); bg = Math.max(0.28, bg / nn); bb = Math.max(0.3, bb / nn);
        const own = new Set([...r.ring].filter(i => !SOLID[i]));
        for (const i of own) { const x = i % MW, y = (i / MW) | 0; for (let ly = y * LR; ly < y * LR + LR; ly++) for (let lx = x * LR; lx < x * LR + LR; lx++) { const j = ly * LW + lx; LMr[j] = br; LMg[j] = bg; LMb[j] = bb; } }
        for (const F of fills) {
          const [fx, fy] = F.p, R = F.r, x0 = Math.max(0, Math.floor((fx - R) * LR)), x1 = Math.min(LW - 1, Math.ceil((fx + R) * LR)), y0 = Math.max(0, Math.floor((fy - R) * LR)), y1 = Math.min(MH * LR - 1, Math.ceil((fy + R) * LR));
          for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) { const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - fx, wy - fy); if (d > R) continue; const ci = cellAt(wx, wy); if (ci < 0 || !own.has(ci)) continue; let k = 1 - d / R; k = k * F.i * 1.4; const j = ly * LW + lx; LMr[j] += F.c[0] * k; LMg[j] += F.c[1] * k; LMb[j] += F.c[2] * k; }
        }
      }
      cnt('relight');
    } catch (e) { fail('light', e); }
  }
  function fallback() {
    try {
      M.last = null;
      const s = st(); if (!K.room || s < 3 || s > 10 || inFloor() || typeof SOLID === 'undefined' || !SOLID || !LEVEL || !window.FNDV1 || !FNDV1.on) return;
      const V = LEVEL.fndV1; if (!V || V.SOLID !== SOLID || V.fndT2) return;
      V.fndT2 = 1;
      if (V.rooms.length && !FORCE) { M.last = { st: s, had: V.rooms.length }; return; }
      const kinds = KINDS.filter(V1on); if (!kinds.length) return;
      const R = mul(fnv(String(RUN.seed | 0) + ':fndT2:' + s)), RE = reach(); if (!RE) return;
      const own = kinds[(s + (RUN.seed | 0)) % kinds.length], order = [own, ...kinds.filter(k => k !== own && !V.rooms.some(r => r.k === k))];
      const f0 = V.fills.length;
      for (const k of order) {
        const C = fit(k, R, RE, blocked(V), blockedT(V)); if (!C.length) { cnt('nofit_' + k); continue; }
        C.sort((a, b) => a.r - b.r); const r = stamp(V, k, C[0], R); cnt('room_' + k);
        relight(V, [r], V.fills.slice(f0));
        M.last = { st: s, k, tun: r.tun.length, box: r.box, forced: FORCE && V.rooms.length > 1 };
        break;
      }
      if (!M.last) { M.last = { st: s, none: 1 }; cnt('none'); }
    } catch (e) { fail('fallback', e); }
  }

  // ================================================================ 2) stage 6 stair stumps
  const lum = p => ((p & 255) * 0.3 + ((p >> 8) & 255) * 0.59 + ((p >> 16) & 255) * 0.11);
  const cl = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  const mix = (p, m, wr, wg, wb, a) => {   // scale by m, then blend toward the warm highlight (wr,wg,wb) by a
    const r = (p & 255) * m, g = ((p >> 8) & 255) * m, b = ((p >> 16) & 255) * m;
    return (p & 0xff000000) | (cl(b + (wb - b) * a) << 16) | (cl(g + (wg - g) * a) << 8) | cl(r + (wr - r) * a);
  };
  const HL = [255, 226, 168];
  function bodyTex(o) {   // rounded pillar body + dark outline columns + darker foot
    const w = o.w || 64, h = o.h || 64, d = o.d.slice();
    for (let k = 0; k < d.length; k++) { const p = d[k]; if ((p >>> 24) === 250) continue; const x = k % w, y = (k / w) | 0;
      let m = 0.70 + 0.42 * Math.sin(Math.PI * (x + 0.5) / w); if (x < 2 || x >= w - 2) m = 0.42; if (y >= h - 4) m *= 0.75; d[k] = mix(p, m, 0, 0, 0, 0); }
    return { w, h, _nm: 'fndT2body', d, _w1: 1 };
  }
  function lipTex(o) {    // 64 x 12: dark top line (silhouette), bright highlight, lighter stone, dark shadow line under the lip
    const w = o.w || 64, h0 = o.h || 64, H = 12, d = new Array(w * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const p = o.d[(Math.min(h0 - 1, y * 2)) * w + x] | 0xff000000; let v;
      if (y === 0) v = mix(p, 0.45, 0, 0, 0, 0);
      else if (y <= 3) v = mix(p, 1.2, HL[0], HL[1], HL[2], 0.55 - (y - 1) * 0.1);
      else if (y <= 8) v = mix(p, 1.12, HL[0], HL[1], HL[2], 0.08);
      else v = mix(p, 0.5, 0, 0, 0, 0);
      if ((x < 2 || x >= w - 2) && y > 0) v = mix(v, 0.6, 0, 0, 0, 0);
      d[y * w + x] = v;
    }
    return { w, h: H, d };
  }
  function topTex(o, rim) {   // lighter top; stumps get a dark outer line + a bright rim
    const w = o.w || 64, h = o.h || 64, d = o.d.slice();
    for (let k = 0; k < d.length; k++) { const p = d[k]; const x = k % w, y = (k / w) | 0, e = Math.min(x, y, w - 1 - x, h - 1 - y);
      let v = mix(p, 1.16, HL[0], HL[1], HL[2], 0.06);
      if (rim) { if (e < 2) v = mix(p, 0.5, 0, 0, 0, 0); else if (e < 5) v = mix(p, 1.25, HL[0], HL[1], HL[2], 0.45); }
      d[k] = v; }
    return Object.assign({}, o, { d, _nm: rim ? 'fndT2top' : 'fndT2land', fndT2: 1 });
  }
  const S = { lv: null, defs: [], tops: [], cells: [] };
  function want() {
    const s = st(); if (!K.stump || !s || inFloor() || !window.FNDV1 || !FNDV1.rooms) return false;
    if (s === 6) return true;
    try { const w = window.FNDW1 && FNDW1.stump; return !!(w && w.length && w[w.length - 1].st === s && w[w.length - 1].n > 0); } catch (e) { return false; }
  }
  function stumps() {
    S.lv = null; S.defs = []; S.tops = []; S.cells = [];
    if (!want() || typeof WALLDEFS === 'undefined' || typeof FLOORTEX === 'undefined' || typeof WT === 'undefined') return;
    const rooms = FNDV1.rooms().filter(r => r.k === 'stair' && r.box); if (!rooms.length) return;
    const d3 = WALLDEFS[3]; if (!d3 || !d3.base || !d3.base.d) return; const o3 = d3.base.m21src || d3.base;
    const body = bodyTex(o3), lip = lipTex(o3);
    const V = LEVEL.fndV1; const byH = new Map();
    for (const r of rooms) {
      const [x0, y0, x1, y1] = r.box, f0 = r.f0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * MW + x; if (SOLID[i] || FH[i] <= f0 + 0.1) continue;
        const top = +FH[i].toFixed(2), isStump = top < f0 + 1.6;
        let D = byH.get(top);
        if (!D) { D = { base: body, tall: { t: lip, z0: top - 0.16, z1: top + 0.001, rep: false }, fndT2: 1 }; byH.set(top, D); }
        S.cells.push({ i, D, stump: isStump, ft0: FT[i] });
      }
    }
    if (!S.cells.length) return;
    S.defs = [...byH.values()];
    const f5 = FLOORTEX[S.cells[0].ft0] || FLOORTEX[5]; if (!f5 || !f5.d) return;
    S.tops = [topTex(f5, true), topTex(f5, false)];
    S.lv = LEVEL; apply(); M.stump = { st: st(), cells: S.cells.length, heights: S.defs.length }; cnt('stump');
  }
  function apply() {   // (re)install: WALLDEFS / FLOORTEX can be rebuilt by the art re-dress, so indices are checked every frame
    if (S.lv !== LEVEL || !S.cells.length) return;
    let ch = 0;
    // the art passes swap entries for processed copies in place (same slot, same look + seams), so only a rebuilt (shorter) table or an
    // emptied slot means ours is gone; identity is not checked (that re-added every frame: fndT2a bug)
    const gone = (A, o) => o.idx === undefined || A.length <= o.idx || !A[o.idx] || (A[o.idx] !== o && !A[o.idx].fndT2 && A[o.idx]._nm !== o._nm && !o._seen);
    for (const D of S.defs) { if (gone(WALLDEFS, D)) { WALLDEFS.push(D); D.idx = WALLDEFS.length - 1; ch = 1; } }
    for (const T of S.tops) { if (gone(FLOORTEX, T)) { FLOORTEX.push(T); T.idx = FLOORTEX.length - 1; ch = 1; } }
    if (ch) for (const o of [...S.defs, ...S.tops]) o._seen = 1;
    if (ch) { for (const c of S.cells) { WT[c.i] = c.D.idx; FT[c.i] = (c.stump ? S.tops[0] : S.tops[1]).idx; } cnt('apply'); }
  }
  // ================================================================ hooks
  let tries = 0;
  (function hook() {
    if (typeof newGame !== 'function' || typeof frameInner !== 'function' || !window.FNDV1) { if (++tries < 300) setTimeout(hook, 100); return; }
    const _ng = newGame; newGame = function () { const r = _ng.apply(this, arguments); try { fallback(); } catch (e) { fail('fb', e); } try { stumps(); } catch (e) { fail('stump', e); } return r; }; cp(_ng, newGame);
    const _fi = frameInner; frameInner = function () { try { if (S.lv) { if (S.lv === LEVEL) apply(); else S.lv = null; } } catch (e) { fail('frame', e); } return _fi.apply(this, arguments); }; cp(_fi, frameInner);
    try { if (typeof G !== 'undefined' && G.state === 'play') { fallback(); stumps(); } } catch (e) { fail('init', e); }
    M.hooked = 1;
  })();
})();
