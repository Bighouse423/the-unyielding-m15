'use strict';
// ===== fndV1: three more room kinds for stages 3-10 so a stage's side rooms rotate (owner pt689u "do it all": puzzle variety).
// Runtime override, carved into solid rock AFTER newGame and after fndV's rooms, from its own RNG fnv(seed:fndV1:stage), so spawns,
// foes, fndV rooms and every other cell stay as before (samemap2: only these rooms' cells + the high-cache secret count differ).
// Master ?fndV1=0 = fndP2 exactly. Per kind:
//   ?fndV1stair=0 THE FALLEN STAIR - platforming: three stone stumps rising out of a pit, then a high landing. Fall = the usual 15 HP
//                 chasm hit, back to the last stump. The landing holds shards + a blood vial.
//   ?fndV1lamp=0  THE LAMP STONES - puzzle: three floor stones, each with a candle. Stepping on a stone flips its candle AND its
//                 neighbours'. Light all three and a niche in the back wall opens (shards + a mana flask). Always solvable.
//   ?fndV1cache=0 THE HIGH CACHE - secret: a false wall (the usual hairline-crack look, 2 hits) leads to a room with steps up to a
//                 high shelf across a gap. Reaching the shelf counts as a stage secret (+10 shards by the normal rule) + a relic-free
//                 shard purse.
// Rotation: each stage's first kind is KINDS[(stage + seed) % 3] (so two stages in a row never lead with the same kind), 50% a second,
// never the same kind twice on one stage. Main path, gate, keys, vaults, hidden walls, fndV rooms untouched (rooms are dead-end side rooms).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndV1');
  const K = { stair: !off && !z('fndV1stair'), lamp: !off && !z('fndV1lamp'), cache: !off && !z('fndV1cache') };
  const M = window.FNDV1 = { on: !off, k: K, n: {}, err: [], v: 'fndV1a' };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const fnv = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const mul = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const I = (x, y) => y * MW + x;
  const KINDS = ['stair', 'lamp', 'cache'];
  const NAME = { stair: 'THE FALLEN STAIR', lamp: 'THE LAMP STONES', cache: 'THE HIGH CACHE' };
  const TIP = { stair: 'Jump stump to stump. Up is the only way.', lamp: 'Each stone flips its own candle and its neighbours.', cache: 'Up the steps, then jump the gap.' };
  const SIZE = { stair: [5, 4], lamp: [5, 4], cache: [4, 4] };
  const st = () => (typeof RUN !== 'undefined' && RUN.on && !RUN.hub) ? RUN.stage : 0;
  const inFloor = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const L = () => (typeof LEVEL !== 'undefined' && LEVEL && LEVEL.fndV1 && LEVEL.fndV1.SOLID === SOLID) ? LEVEL.fndV1 : null;
  function reach() {
    const s = LEVEL.start; if (!s) return null; const seen = new Uint8Array(MW * MH), q = [I(Math.floor(s.x), Math.floor(s.y))]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const j = I(xx, yy); if (seen[j] || SOLID[j] || FH[j] < -0.5) continue; seen[j] = 1; q.push(j); } }
    return seen;
  }
  function blockedT(V) {   // tunnels: never in / next to another room's cells, a crack, a secret, the arena or the gate
    const B = new Uint8Array(MW * MH), mark = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MH - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MW - 1, Math.ceil(x1)); x++) B[I(x, y)] = 1; };
    const cells = c => { for (const i of c) { const x = i % MW, y = (i / MW) | 0; mark(x - 1, y - 1, x + 1, y + 1); } };
    try { const E = LEVEL.exp01; if (E && E.undo) cells(E.undo.keys()); } catch (e) { }
    try { const F = LEVEL.fndV; if (F && F.undo) cells(F.undo.keys()); } catch (e) { }
    for (const r of V.rooms) cells(r.ring || []);
    for (const s of LEVEL.secrets || []) if (s.box) mark(s.box[0] - 1, s.box[1] - 1, s.box[2], s.box[3]);
    for (const c of LEVEL.cracks || []) mark(c.x - 1, c.y - 1, c.x + 1, c.y + 1);
    const A = LEVEL.arena; if (A) mark(A.x0 - 1, A.y0 - 1, A.x1 + 1, A.y1 + 1);
    const gd = LEVEL.doors && LEVEL.doors.gate; if (gd) mark(gd.x - 2, gd.y - 2, gd.x + 2, gd.y + 2);
    return B;
  }
  function blocked(V) {
    const B = new Uint8Array(MW * MH), mark = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MH - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MW - 1, Math.ceil(x1)); x++) B[I(x, y)] = 1; };
    const cells = c => { for (const i of c) { const x = i % MW, y = (i / MW) | 0; mark(x - 1, y - 1, x + 1, y + 1); } };
    try { const E = LEVEL.exp01; if (E && E.undo) cells(E.undo.keys()); } catch (e) { }
    try { const F = LEVEL.fndV; if (F && F.undo) cells(F.undo.keys()); } catch (e) { }
    for (const s of LEVEL.secrets || []) if (s.box) mark(s.box[0] - 1, s.box[1] - 1, s.box[2], s.box[3]);
    for (const c of LEVEL.cracks || []) mark(c.x - 1, c.y - 1, c.x + 1, c.y + 1);
    const A = LEVEL.arena; if (A) mark(A.x0 - 2, A.y0 - 2, A.x1 + 2, A.y1 + 2);
    if (LEVEL.boss) mark(LEVEL.boss.x - 3, LEVEL.boss.y - 3, LEVEL.boss.x + 3, LEVEL.boss.y + 3);
    const gd = LEVEL.doors && LEVEL.doors.gate; if (gd) mark(gd.x - 3, gd.y - 3, gd.x + 3, gd.y + 3);
    const s = LEVEL.start; if (s) mark(s.x - 3, s.y - 3, s.x + 3, s.y + 3);
    for (const r of V.rooms) mark(r.box[0] - 3, r.box[1] - 3, r.box[2] + 2, r.box[3] + 2);
    return B;
  }
  function geo(c) {   // local u (across, 0..w-1), v (depth from the door wall, 0..d-1) -> world cell; side = which way the tunnel leaves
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
        const c = { x0, y0, w, d, side }, G = geo(c), [ex, ey] = G.X(m, 0), dx = -G.back[0], dy = -G.back[1];
        const tun = []; let x = ex + dx, y = ey + dy, hit = -1;
        for (let q = 0; q < 14; q++) { if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) break; const i = I(x, y); if (!SOLID[i]) { if (RE[i] && FH[i] > -0.3 && FH[i] < 1.2 && (SKY[i] || CH[i] - FH[i] > 2.0)) hit = i; break; } if (BT[i]) break; const ax = dy !== 0, s1 = ax ? I(x - 1, y) : I(x, y - 1), s2 = ax ? I(x + 1, y) : I(x, y + 1); if (!SOLID[s1] || !SOLID[s2]) break; tun.push(i); x += dx; y += dy; }
        if (hit < 0 || tun.length < (k === 'cache' ? 2 : 1)) continue;
        if (k === 'lamp') { const [bx, by] = G.X(m, d - 1), nx = bx + G.back[0], ny = by + G.back[1]; let good = true; for (const [ax, ay] of [[0, 0], [G.back[0], G.back[1]], [G.back[1], G.back[0]], [-G.back[1], -G.back[0]]]) { const j = I(nx + ax, ny + ay); if (!SOLID[j]) good = false; } if (!good) continue; }
        out.push(Object.assign(c, { tun, hit, r: R() }));
      }
    }
    return out;
  }
  function carve(V, i, fh, ch, ft, ct) { if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); SOLID[i] = 0; FH[i] = fh; CH[i] = ch; FT[i] = ft; CT[i] = ct; SKY[i] = 0; V.cells.add(i); }
  function build() {
    try {
      const s = st(); if (s < 3 || s > 10 || inFloor() || typeof SOLID === 'undefined' || !SOLID || !LEVEL || L()) return;
      const R = mul(fnv(String(RUN.seed | 0) + ':fndV1:' + s)), V = LEVEL.fndV1 = { SOLID, st: s, undo: new Map(), cells: new Set(), rooms: [], fills: [] };
      const own = KINDS[(s + (RUN.seed | 0)) % 3];
      const rest = KINDS.filter(k => k !== own); if (R() < 0.5) rest.reverse();
      const kinds = [own, ...rest].filter(k => K[k]);
      const want = R() < 0.5 ? 2 : 1, RE = reach(); if (!RE) return;
      for (const k of kinds) {
        if (V.rooms.length >= want) break;
        const C = fit(k, R, RE, blocked(V), blockedT(V)); if (!C.length) { cnt('nofit_' + k); continue; }
        C.sort((a, b) => a.r - b.r); stamp(V, k, C[0], R); cnt('room_' + k);
      }
      if (V.rooms.length) relight(V);
      M.last = { st: s, rooms: V.rooms.map(r => ({ k: r.k, x0: r.x0, y0: r.y0, w: r.w, d: r.d, side: r.side, tun: r.tun.length })) };
    } catch (e) { fail('build', e); }
  }
  function stamp(V, k, c, R) {
    const f0 = FH[c.hit], ch = f0 + (k === 'stair' ? 4.3 : 3.9), ft = FT[c.hit], ct = CT[c.hit] || 0;
    const r0 = new Set(V.undo.keys()); const w = c.w, d = c.d, m = (w - 1) >> 1, G = geo(c), r = { k, x0: c.x0, y0: c.y0, w, d, side: c.side, f0, ch, tun: c.tun.slice(), hit: c.hit, state: 0, t: 0 };
    r.X = G.X;
    r.P = (u, v) => { const a = G.X(Math.floor(u), Math.floor(v)), fu = u - Math.floor(u), fv = v - Math.floor(v); return c.side === 0 ? [a[0] + fu, a[1] + 1 - fv] : c.side === 1 ? [a[0] + 1 - fu, a[1] + fv] : c.side === 2 ? [a[0] + 1 - fv, a[1] + 1 - fu] : [a[0] + fv, a[1] + fu]; };
    const A = G.X(0, 0), Bc = G.X(w - 1, d - 1); r.box = [Math.min(A[0], Bc[0]), Math.min(A[1], Bc[1]), Math.max(A[0], Bc[0]) + 1, Math.max(A[1], Bc[1]) + 1];
    // plain wall look on the rock around the room (theme base wall 0 / 1: never a window, banner or grate face)
    for (let y = r.box[1] - 1; y <= r.box[3]; y++) for (let x = r.box[0] - 1; x <= r.box[2]; x++) { const i = I(x, y); if (!SOLID[i]) continue; if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); WT[i] = (x + y) & 1; }
    for (const i of c.tun) { const x = i % MW, y = (i / MW) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = I(x + a, y + b); if (SOLID[j] && !c.tun.includes(j)) { if (!V.undo.has(j)) V.undo.set(j, [SOLID[j], FH[j], CH[j], FT[j], CT[j], WT[j], SKY[j]]); WT[j] = 0; } } }
    for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) { const [x, y] = G.X(u, v); carve(V, I(x, y), f0, ch, ft, ct); }
    c.tun.forEach((i, j) => { if (k === 'cache' && j === c.tun.length - 1) return; carve(V, i, f0, f0 + 2.6, ft, ct); });
    r.door = c.tun[0];
    r.spr = []; r.entry = r.P(m + 0.5, 0.6); r.entryCell = I(...G.X(m, 0));
    const set = (u, v, h) => { const [x, y] = G.X(u, v), i = I(x, y); FH[i] = h; WT[i] = 3; if (h < f0 - 1) FT[i] = 3; else if (h > f0 + 0.1) FT[i] = 5; return i; };
    const n = w;
    if (k === 'stair') {
      for (let v = 1; v < d - 1; v++) for (let u = 0; u < w; u++) set(u, v, f0 - 2.2);
      const left = R() < 0.5, U = q => left ? q : w - 1 - q;
      r.stumps = [[U(0), 2, 0.42], [U(2), 2, 0.84], [U(4), 2, 1.26]].map(([u, v, h]) => ({ u, v, h, i: set(u, v, f0 + h) }));
      for (let u = 0; u < w; u++) set(u, 3, f0 + 1.68);   // the high landing (back row)
      r.top = 1.68; r.goal = r.P(U(0) + 0.5, 3.5);
      r.route = [r.P(U(0) + 0.5, 0.5), r.P(U(0) + 0.5, 2.5), r.P(U(2) + 0.5, 2.5), r.P(U(4) + 0.5, 2.5), r.P(U(4) + 0.5, 3.5), r.goal];
      V.fills.push({ p: r.P(w / 2, 3.5), r: 3.2, i: 0.9, c: [1.0, 0.65, 0.35] }, { p: r.P(w / 2, 2.0), r: 3.0, i: 0.6, c: [0.75, 0.55, 0.9] }, { p: r.P(m + 0.5, 0.5), r: 2.2, i: 0.5, c: [0.8, 0.55, 0.4] });
      r.spr.push({ tex: 'p_excandle', p: r.P(U(0) + 0.5, 3.75), z: 1.68, w: 0.3, h: 0.54 }, { tex: 'p_excandle', p: r.P(U(4) + 0.5, 3.75), z: 1.68, w: 0.3, h: 0.54 });
    } else if (k === 'lamp') {
      r.stones = [0, 2, 4].map(u => { const [x, y] = r.X(u, 2); return { u, i: I(x, y), p: r.P(u + 0.5, 2.5), on: false }; });
      for (const s of r.stones) FT[s.i] = (FT[s.i] === 5 ? 4 : 5);   // marble / stone slab: the three stones read as different from the floor
      // a solvable, never-already-solved start: press a random non-empty subset backwards
      let mask = 1 + ((R() * 7) | 0); for (let q = 0; q < 3; q++) if (mask & (1 << q)) for (const j of [q - 1, q, q + 1]) if (j >= 0 && j < 3) r.stones[j].on = !r.stones[j].on;
      if (r.stones.every(s => s.on)) { for (const j of [0, 1]) r.stones[j].on = !r.stones[j].on; }
      r.start = r.stones.map(s => s.on);
      const nb = G.back; const [bx, by] = G.X(m, d - 1); r.niche = I(bx + nb[0], by + nb[1]);
      { const i = r.niche; if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); WT[i] = 12; }
      r.goal = r.P(m + 0.5, d - 0.6); r.nicheC = [bx + nb[0] + 0.5, by + nb[1] + 0.5];
      V.fills.push({ p: r.P(w / 2, 2.5), r: 3.4, i: 0.7, c: [1.0, 0.75, 0.45] }, { p: r.P(m + 0.5, d - 0.5), r: 2.0, i: 0.5, c: [0.7, 0.8, 1.0] });
      r.spr.push({ tex: 'skullgreen', p: r.P(0.4, d - 0.5), z: 0.02, w: 0.34, h: 0.34, dim: 1 }, { tex: 'skullgreen', p: r.P(w - 0.4, d - 0.5), z: 0.02, w: 0.34, h: 0.34, dim: 1 });
    } else {
      // cache: false wall at the tunnel's corridor end, a small room: steps up one side, a gap, the shelf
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
  }
  function relight(V) {
    try {
      if (typeof LMr === 'undefined' || !LMr) return; const LW = MW * LR;
      for (const r of V.rooms) {
        const hx = r.hit % MW, hy = (r.hit / MW) | 0; let br = 0, bg = 0, bb = 0, nn = 0;
        for (let ly = hy * LR; ly < hy * LR + LR; ly++) for (let lx = hx * LR; lx < hx * LR + LR; lx++) { const j = ly * LW + lx; br += LMr[j]; bg += LMg[j]; bb += LMb[j]; nn++; }
        br = Math.max(0.32, br / nn); bg = Math.max(0.28, bg / nn); bb = Math.max(0.3, bb / nn);
        for (const i of V.cells) { const x = i % MW, y = (i / MW) | 0; if (!(x >= r.box[0] - 8 && x < r.box[2] + 8 && y >= r.box[1] - 8 && y < r.box[3] + 8)) continue; for (let ly = y * LR; ly < y * LR + LR; ly++) for (let lx = x * LR; lx < x * LR + LR; lx++) { const j = ly * LW + lx; LMr[j] = br; LMg[j] = bg; LMb[j] = bb; } }
      }
      for (const F of V.fills) {
        const [fx, fy] = F.p, R = F.r, x0 = Math.max(0, Math.floor((fx - R) * LR)), x1 = Math.min(LW - 1, Math.ceil((fx + R) * LR)), y0 = Math.max(0, Math.floor((fy - R) * LR)), y1 = Math.min(MH * LR - 1, Math.ceil((fy + R) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) { const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - fx, wy - fy); if (d > R) continue; const ci = cellAt(wx, wy); if (ci < 0 || !V.cells.has(ci)) continue; let k = 1 - d / R; k = k * F.i * 1.4; const j = ly * LW + lx; LMr[j] += F.c[0] * k; LMg[j] += F.c[1] * k; LMb[j] += F.c[2] * k; }
      }
      cnt('relight');
    } catch (e) { fail('light', e); }
  }
  if (typeof newGame === 'function') { const _ng = newGame; newGame = function () { const r = _ng.apply(this, arguments); build(); return r; }; cp(_ng, newGame); }
  if (typeof buildLightmap === 'function') { const _bl = buildLightmap; buildLightmap = function () { const r = _bl.apply(this, arguments); try { const V = L(); if (V && V.rooms.length) relight(V); } catch (e) { } return r; }; cp(_bl, buildLightmap); }

  const inBox = (r, x, y) => x >= r.box[0] && x < r.box[2] && y >= r.box[1] && y < r.box[3];
  function give(r, shards, pick, at) { try { if (shards && typeof shardGain === 'function') shardGain(shards, null); if (pick && typeof mkPickup === 'function') { const [x, y] = at || r.goal; G.pickups.push(mkPickup(pick, x, y)); } } catch (e) { fail('give', e); } }
  const SAYQ = []; function say(a, b, c, d) { SAYQ.push([a, b, c, d]); }
  function tick(dt) {
    const V = L(); if (!V || G.state !== 'play') { SAYQ.length = 0; return; }
    if (SAYQ.length && !G.toasts.length) { const q = SAYQ.shift(); toast(q[0], q[1], q[2], q[3]); M.said = q[0]; }
    for (const r of V.rooms) {
      const inside = inBox(r, P.x, P.y);
      if (inside && !r.seen) { r.seen = 1; cnt('enter_' + r.k); toast(NAME[r.k], TIP[r.k], r.k === 'lamp' ? '#ffe0a0' : r.k === 'cache' ? '#c0ffc0' : '#ffb070', 3); }
      if (r.k === 'stair') stair(r, inside); else if (r.k === 'lamp') lamp(r, inside); else cache(r, inside);
    }
  }
  function stair(r, inside) {
    if (r.state >= 2 || !inside) return;
    if (P.z < r.f0 - 1.0 && P.hp > 0) { hurtPlayer(15, P.x, P.y, { unblockable: true, nopd: true, env: true }); if (P.hp > 0) { P.x = P.lastSafe.x; P.y = P.lastSafe.y; P.z = P.lastSafe.z; P.vz = 0; P.vx = P.vy = 0; } cnt('stairFall'); return; }
    const pc = cellAt(P.x, P.y);
    if (P.onGround && pc === r.entryCell) { P.lastSafe.x = r.entry[0]; P.lastSafe.y = r.entry[1]; P.lastSafe.z = r.f0; }
    const sp = r.stumps.find(s => s.i === pc); if (sp && P.onGround && P.z > r.f0 + sp.h - 0.1) { const [x, y] = r.P(sp.u + 0.5, sp.v + 0.5); P.lastSafe.x = x; P.lastSafe.y = y; P.lastSafe.z = r.f0 + sp.h; }
    if (Math.hypot(P.x - r.goal[0], P.y - r.goal[1]) < 1.3 && P.onGround && P.z > r.f0 + 1.5) {
      r.state = 2; cnt('stairDone'); SFX.play('secret', 0.6); say('THE FALLEN STAIR', 'You made the top. Somebody left supplies.', '#ffb070', 2.6); give(r, 8 + st(), 'vial');
    }
  }
  function lamp(r, inside) {
    if (r.state >= 2) return;
    const pc = inside && P.onGround ? cellAt(P.x, P.y) : -1;
    const k = r.stones.findIndex(s => s.i === pc);
    if (k >= 0 && r.on !== k) {
      for (const j of [k - 1, k, k + 1]) if (j >= 0 && j < 3) r.stones[j].on = !r.stones[j].on;
      try { SFX.play(r.stones[k].on ? 'glint' : 'clink', 0.6); } catch (e) { } cnt('lampStep');
      const lit = r.stones.filter(s => s.on).length;
      if (lit === 3) { r.state = 2; cnt('lampDone'); setTimeout(() => { try { if (L() && L().rooms.includes(r)) openNiche(r); } catch (e) { fail('niche', e); } }, 350); }
      else toast(lit + ' OF 3 CANDLES LIT', '', '#ffe0a0', 1.0);
    }
    r.on = k;
  }
  function openNiche(r) {
    const i = r.niche, [x, y] = [i % MW, (i / MW) | 0];
    SOLID[i] = 0; FH[i] = r.f0; CH[i] = r.f0 + 2.4; FT[i] = FT[r.hit]; CT[i] = 0; WT[i] = 0; const V = L(); if (V) V.cells.add(i);
    try { SFX.play('stone'); SFX.play('secret', 0.6); } catch (e) { } G.shake += 3;
    say('THE CANDLES BURN TOGETHER', 'A niche opens in the back wall.', '#ffe0a0', 2.6); give(r, 6 + st(), 'mana', r.nicheC); if (V) relight(V);
  }
  function cache(r, inside) {
    if (r.crack && r.crack.open && !r.opened) { r.opened = 1; const V = L(); if (V) { V.cells.add(r.wall); relight(V); } cnt('cacheOpen'); }
    if (r.state >= 2 || !inside) return;
    if (Math.hypot(P.x - r.goal[0], P.y - r.goal[1]) < 1.0 && P.onGround && P.z > r.f0 + 1.1) { r.state = 2; cnt('cacheDone'); give(r, 12 + st(), 'mana'); }
  }
  if (typeof updateEvents === 'function') { const _ue = updateEvents; updateEvents = function (dt) { const r = _ue.apply(this, arguments); try { tick(dt); } catch (e) { fail('tick', e); } return r; }; cp(_ue, updateEvents); }
  if (typeof collectSprites === 'function') {
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try {
        const V = L(); if (V && Array.isArray(S0)) for (const r of V.rooms) {
          if (Math.abs(r.box[0] - P.x) > 16 || Math.abs(r.box[1] - P.y) > 16) continue;
          for (const s of r.spr) S0.push({ tex: s.tex, x: s.p[0], y: s.p[1], z: r.f0 + s.z, w: s.w, h: s.h, lit: false, glow: s.dim ? 0.3 : 0.8 });
          if (r.k === 'lamp') for (const s of r.stones) S0.push({ tex: 'p_excandle', x: s.p[0], y: s.p[1], z: r.f0, w: 0.3, h: 0.54, lit: false, glow: s.on || r.state >= 2 ? 1 : 0.12 });
        }
      } catch (e) { fail('spr', e); }
      return S0;
    }; cp(_cs, collectSprites);
  }
  M.diag = () => { const V = L() || { rooms: [] }, RE = reach(), B = blocked(V), BT = blockedT(V); const o = {}; for (const k of KINDS) o[k] = fit(k, Math.random, RE, B, BT).length; return o; };
  M.rooms = () => { const V = L(); return V ? V.rooms.map(r => ({ k: r.k, state: r.state, entry: r.entry, box: r.box, side: r.side, goal: r.goal, route: r.route, wallC: r.wallC, crack: r.crack && { open: r.crack.open, hp: r.crack.hp }, stones: r.stones && r.stones.map(s => ({ p: s.p, on: s.on })), niche: r.niche, hit: [r.hit % MW + 0.5, ((r.hit / MW) | 0) + 0.5], tun: r.tun.map(i => [i % MW + 0.5, ((i / MW) | 0) + 0.5]) })) : []; };
})();
