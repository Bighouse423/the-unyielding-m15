// ===== fndK3: THE CANDLE ORDER - optional puzzle room (round 3, owner pt704u: puzzles + secrets, existing art and systems).
// A 4x4 room carved into solid rock beside the reachable map (same carving rules as fndV/fndX rooms: never on the start, arena, boss,
// secrets, exp01 puzzles or other new rooms; joined by a short tunnel to an open, reachable floor cell). Three stone plates, each with
// 1, 2 or 3 candles beside it. Step on them in candle order (one, two, three): a soft chime each, a wrong plate resets with a low thud.
// Solved: small reward (4 + stage shards and a short line), once. Nothing blocks, nothing hurts, no timer.
// On stages 2-10 when no fndV/fndX room crowds it and it fits; about 45% of loads per stage, seeded from run seed + stage (own RNG, never the
// game's). Built after the whole newGame so foes, spawns and the main route are exactly fndS3's.
// ?fndK3=0 = fndS3 exactly.
// fndH3 (round 3, platform-reach secret): the same room slot (same places, same frequency) is now one of two kinds, picked by the own RNG
// after the place is chosen: the candle order, or THE HIGH SHELF - three stone steps (+0.5 m each, inside the 0.66 m jump) up to a shelf
// with a small reward and a line. Falling just lands you on the room floor. ?fndK3shelf=0 = candle rooms only (fndK3b exactly).
(function () {
  const Q = location.search || '', off = /[?&]fndK3=0(&|$)/.test(Q);
  const M = window.FNDK3 = { on: !off, n: {}, err: [], v: 'fndK3c', shelf: !/[?&]fndK3shelf=0(&|$)/.test(Q) };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  const I = (x, y) => y * MW + x, fnv = t => { let h = 2166136261 >>> 0; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const mulb = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const inFloor = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const LK = () => (typeof LEVEL !== 'undefined' && LEVEL && LEVEL.fndK3 && LEVEL.fndK3.SOLID === SOLID) ? LEVEL.fndK3 : null;
  const LINES = {
    2: 'Someone lit these for the ones who drowned.', 3: 'One for each of the children they found down here.', 4: 'A watchman kept these burning. Then he stopped.',
    5: 'The bell-ringer lit one for every hour he stayed.', 6: 'Champions lit them before a bout. Most never came back for them.',
    7: 'Three graves. Three candles. Somebody remembered the order.', 8: 'The smiths lit these to count the days of the hunt.',
    9: 'The choir lit them, low to high, like a hymn.', 10: 'The last candles anyone lit for him. You finish the prayer.'
  };
  const SHELF = {
    2: 'A sailor kept his pay up here, out of the water. He never came back for it.', 3: 'A child hid here once. They left their marbles behind.',
    4: 'A gardener kept his seeds up high, away from the rats.', 5: 'The bell-ringer slept up here. It was the only quiet place.',
    6: 'A champion stashed his winnings. Nobody ever won them back.', 7: 'A mourner climbed up here to be alone. The candle is still warm.',
    8: 'A smith hid his best work from the hounds.', 9: 'A choirboy hid his songbook here. Someone kept it dry.',
    10: "A guard's last ration, saved for a better day."
  };
  function reach() {
    const s0 = LEVEL.start; if (!s0) return null; const seen = new Uint8Array(MW * MH), q = [I(Math.floor(s0.x), Math.floor(s0.y))]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const j = I(xx, yy); if (seen[j] || SOLID[j] || FH[j] < -0.5) continue; seen[j] = 1; q.push(j); } }
    return seen;
  }
  function blocked() {
    const B = new Uint8Array(MW * MH), mark = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MH - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MW - 1, Math.ceil(x1)); x++) B[I(x, y)] = 1; };
    try { const E = LEVEL.exp01; if (E && E.undo) for (const i of E.undo.keys()) { const x = i % MW, y = (i / MW) | 0; mark(x - 1, y - 1, x + 1, y + 1); } } catch (e) { }
    for (const s of LEVEL.secrets || []) if (s.box) mark(s.box[0] - 2, s.box[1] - 2, s.box[2] + 2, s.box[3] + 2);
    const A = LEVEL.arena; if (A) mark(A.x0 - 4, A.y0 - 4, A.x1 + 4, A.y1 + 4);
    if (LEVEL.boss) mark(LEVEL.boss.x - 5, LEVEL.boss.y - 5, LEVEL.boss.x + 5, LEVEL.boss.y + 5);
    const s0 = LEVEL.start; if (s0) mark(s0.x - 2, s0.y - 2, s0.x + 2, s0.y + 2);
    const g = LEVEL.doors && LEVEL.doors.gate; if (g) mark(g.x - 3, g.y - 3, g.x + 3, g.y + 3);
    for (const V of [LEVEL.fndV, LEVEL.fndX]) if (V && V.SOLID === SOLID) { for (const r of V.rooms) mark(r.x0 - 2, r.y0 - 2, r.x0 + r.n + 2, r.y0 + r.n + 2); for (const i of V.cells) { const x = i % MW, y = (i / MW) | 0; mark(x - 2, y - 2, x + 2, y + 2); } }
    for (const c of LEVEL.checkpoints || []) mark(c.x - 2, c.y - 2, c.x + 2, c.y + 2);
    return B;
  }
  function fit(n, R, RE, B, maxTun) {
    const out = [];
    for (let y0 = 1; y0 + n + 1 < MH; y0++) for (let x0 = 1; x0 + n + 1 < MW; x0++) {
      let ok = true;
      for (let y = y0 - 1; y <= y0 + n && ok; y++) for (let x = x0 - 1; x <= x0 + n; x++) { const i = I(x, y); if (!SOLID[i] || B[i]) { ok = false; break; } }
      if (!ok) continue; const m = (n - 1) >> 1;
      for (const [side, dx, dy, sx, sy] of [[0, 0, 1, x0 + m, y0 + n], [1, 0, -1, x0 + m, y0 - 1], [2, 1, 0, x0 + n, y0 + m], [3, -1, 0, x0 - 1, y0 + m]]) {
        const tun = []; let x = sx, y = sy, hit = -1;
        for (let k = 0; k < maxTun; k++) { if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) break; const i = I(x, y); if (!SOLID[i]) { if (RE[i] && FH[i] > -0.4 && FH[i] < 1.2 && (SKY[i] || CH[i] - FH[i] > 2.0)) hit = i; break; } if (B[i]) break; const ax = dy !== 0, s1 = ax ? I(x - 1, y) : I(x, y - 1), s2 = ax ? I(x + 1, y) : I(x, y + 1); if (!SOLID[s1] || !SOLID[s2]) break; tun.push(i); x += dx; y += dy; }
        if (hit >= 0 && tun.length >= 1) out.push({ x0, y0, n, side, dx, dy, tun, hit, r: R() });
      }
    }
    return out;
  }
  // start->gate walking distance (tiles); used to prove the main route is unchanged by the carve
  function route() {
    const g = LEVEL.doors && LEVEL.doors.gate, s0 = LEVEL.start; if (!g || !s0) return -1; const N = MW * MH, D = new Int32Array(N).fill(-1), q = [];
    const a = (s0.y | 0) * MW + (s0.x | 0), b = (g.y | 0) * MW + (g.x | 0); D[a] = 0; q.push(a);
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === b) return D[i]; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && D[j] < 0 && (!SOLID[j] || j === b)) { D[j] = D[i] + 1; q.push(j); } }
    return -2;
  }
  function build() {
    try {
      const s = (typeof RUN !== 'undefined' && RUN.on && !RUN.hub) ? RUN.stage : 0; if (s < 2 || s > 10 || inFloor() || typeof SOLID === 'undefined' || !SOLID || !LEVEL || (LEVEL.fndK3 && LEVEL.fndK3.SOLID === SOLID)) return;
      const R = mulb(fnv(String(RUN.seed | 0) + ':fndK3:' + s));
      const K = LEVEL.fndK3 = { SOLID, st: s, rooms: [], cells: new Set(), wtc: new Set() };
      const nV = (LEVEL.fndV && LEVEL.fndV.SOLID === SOLID ? LEVEL.fndV.rooms.length : 0) + (LEVEL.fndX && LEVEL.fndX.SOLID === SOLID ? LEVEL.fndX.rooms.length : 0);
      if (R() > 0.45 || nV >= 2) { cnt('skip'); return; }
      const RE = reach(); if (!RE) return; const B = blocked(); let C = [];
      for (const mt of [8, 12]) { C = fit(4, R, RE, B, mt); if (C.length) break; }
      if (!C.length) { cnt('noFit'); return; }
      C.sort((a, b) => a.r - b.r); const d0 = route(); K.kind = 'candles'; if (M.shelf && R() < 0.5) K.kind = 'shelf'; stamp(K, C[0], R); relight(K); cnt('built'); M.last = { st: s, fit: C.length, tun: C[0].tun.length, route0: d0, route1: route(), cells: K.cells.size, kind: K.kind };
    } catch (e) { fail('build', e); }
  }
  M.build = build;
  // plain wall type for the new room's walls: the most common non-decor, non-door wall facing open floor near the tunnel mouth
  // (rock cells deep in the map can carry window / banner / glass types that were never visible; owner rule: no windows in tunnels)
  const DECOR = /window|banner|statue|glass|slit|skull|rack|crystal|tomb|gate|door|crack|grate|kennel|secret|sign|plaque|hook/i;
  function plainWT(hx, hy) {
    try {
      const tx = (typeof Engine !== 'undefined' && Engine.tex) || {}, rev = new Map(); for (const k of Object.keys(tx)) rev.set(tx[k], k);
      const nm = t => rev.get(t) || (t && (rev.get(t.m21src) || rev.get(t.src) || rev.get(t.base))) || '';
      const ok = w => { const df = typeof WALLDEFS !== 'undefined' && WALLDEFS[w]; if (!df || !df.base || df.tall) return false; const n = nm(df.base); return !(n && DECOR.test(n)); };   // processed textures have no name: then only 'no tall decor' + most common wins
      const C = new Map(), RF = new Map();
      for (let y = Math.max(1, hy - 7); y <= Math.min(MH - 2, hy + 7); y++) for (let x = Math.max(1, hx - 7); x <= Math.min(MW - 2, hx + 7); x++) {
        const i = I(x, y); if (!SOLID[i] || !WT[i]) continue; if (![I(x + 1, y), I(x - 1, y), I(x, y + 1), I(x, y - 1)].some(j => !SOLID[j])) continue;
        if (ok(WT[i])) { C.set(WT[i], (C.get(WT[i]) || 0) + 1); if (!RF.has(WT[i])) RF.set(WT[i], []); RF.get(WT[i]).push(i); }
      }
      let best = 0, bn = 0; for (const [w, n] of C) if (n > bn) { bn = n; best = w; } plainWT.refs = RF.get(best) || []; return best;
    } catch (e) { fail('wt', e); return 0; }
  }
  function stamp(K, c, R) {
    const hx = c.hit % MW, hy = (c.hit / MW) | 0, f0 = FH[c.hit], ch = Math.max(CH[c.hit], f0 + 3.0), ft = FT[c.hit], ct = CT[c.hit], n = c.n;
    const RE0 = j => { const x = j % MW, y = (j / MW) | 0; return [I(x + 1, y), I(x - 1, y), I(x, y + 1), I(x, y - 1)].some(q => !SOLID[q] && !K.cells.has(q) && c.tun.indexOf(q) < 0); };
    const r = { k: 'candles', x0: c.x0, y0: c.y0, n, side: c.side, f0, tun: c.tun.slice(), hit: c.hit, state: 0, step: 0, last: -1, t: 0 };
    r.X = (u, v) => c.side === 0 ? [c.x0 + u, c.y0 + n - 1 - v] : c.side === 1 ? [c.x0 + n - 1 - u, c.y0 + v] : c.side === 2 ? [c.x0 + n - 1 - v, c.y0 + n - 1 - u] : [c.x0 + v, c.y0 + u];
    r.P = (u, v) => { const [x, y] = r.X(Math.floor(u), Math.floor(v)); const fu = u - Math.floor(u), fv = v - Math.floor(v); return c.side === 0 ? [x + fu, y + 1 - fv] : c.side === 1 ? [x + 1 - fu, y + fv] : c.side === 2 ? [x + 1 - fv, y + 1 - fu] : [x + fv, y + fu]; };
    const carve = (i, fh, chh) => { SOLID[i] = 0; FH[i] = fh; CH[i] = chh; FT[i] = ft; CT[i] = ct; SKY[i] = 0; K.cells.add(i); };
    const wt = plainWT(hx, hy); r.wt = wt; K.refs = (plainWT.refs || []).slice();
    if (wt) for (let y = c.y0 - 1; y <= c.y0 + n; y++) for (let x = c.x0 - 1; x <= c.x0 + n; x++) { const i = I(x, y); if (SOLID[i] && !RE0(i)) { WT[i] = wt; K.wtc.add(i); } }
    if (wt) for (const t of c.tun) { const x = t % MW, y = (t / MW) | 0; for (const j of [I(x + 1, y), I(x - 1, y), I(x, y + 1), I(x, y - 1)]) if (SOLID[j] && c.tun.indexOf(j) < 0 && !RE0(j)) { WT[j] = wt; K.wtc.add(j); } }
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const [x, y] = r.X(u, v); carve(I(x, y), f0, ch); }
    c.tun.forEach(i => carve(i, f0, Math.min(ch, f0 + 2.6)));
    r.box = (() => { const a = r.X(0, 0), b = r.X(n - 1, n - 1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1]; })();
    // plates along the back half; candle counts shuffled by the own RNG so the order is not always left-to-right
    const spots = [[0.7, 2.6], [2.0, 3.3], [3.3, 2.6]], cnts = [1, 2, 3]; for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cnts[i], cnts[j]] = [cnts[j], cnts[i]]; }
    r.plates = spots.map((s, i) => ({ p: r.P(s[0], s[1]), c: cnts[i], lit: 0 }));
    r.reward = r.P(2.0, 1.6);
    K.fills = [{ p: r.P(2, 2.6), r: 2.6, i: 0.7, c: [1.0, 0.7, 0.4] }];
    if (K.kind === 'shelf') {
      r.k = 'shelf'; r.plates = []; const top = f0 + 4.4;
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const [x, y] = r.X(u, v); CH[I(x, y)] = top; }
      r.steps = [[3, 1, 0.5], [3, 2, 1.0], [3, 3, 1.5], [2, 3, 2.0], [1, 3, 2.0]];
      for (const [u, v, h] of r.steps) { const [x, y] = r.X(u, v); FH[I(x, y)] = f0 + h; }
      r.shelfZ = f0 + 2.0; r.reward = r.P(1.5, 3.5); r.stepPts = r.steps.map(([u, v, h]) => [...r.P(u + 0.5, v + 0.5), f0 + h]);
      K.fills = [{ p: r.P(1.5, 3.3), r: 2.4, i: 0.8, c: [1.0, 0.72, 0.4] }, { p: r.P(3.5, 1.5), r: 1.8, i: 0.35, c: [0.8, 0.6, 0.45] }];
    }
    K.rooms.push(r); K.R = r;
  }
  function relight(K) {
    try {
      if (typeof LMr === 'undefined' || !LMr || !K.rooms.length) return; const LW = MW * LR, r = K.R;
      const hx = r.hit % MW, hy = (r.hit / MW) | 0; let br = 0, bg = 0, bb = 0, nn = 0;
      for (let ly = hy * LR; ly < hy * LR + LR; ly++) for (let lx = hx * LR; lx < hx * LR + LR; lx++) { const j = ly * LW + lx; br += LMr[j]; bg += LMg[j]; bb += LMb[j]; nn++; }
      br = Math.max(0.3, br / nn); bg = Math.max(0.26, bg / nn); bb = Math.max(0.28, bb / nn);
      for (const i of K.cells) { const x = i % MW, y = (i / MW) | 0; for (let ly = y * LR; ly < y * LR + LR; ly++) for (let lx = x * LR; lx < x * LR + LR; lx++) { const j = ly * LW + lx; LMr[j] = br; LMg[j] = bg; LMb[j] = bb; } }
      for (const F of K.fills) { const [fx, fy] = F.p, Rr = F.r, x0 = Math.max(0, Math.floor((fx - Rr) * LR)), x1 = Math.min(LW - 1, Math.ceil((fx + Rr) * LR)), y0 = Math.max(0, Math.floor((fy - Rr) * LR)), y1 = Math.min(MH * LR - 1, Math.ceil((fy + Rr) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) { const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - fx, wy - fy); if (d > Rr) continue; const ci = cellAt(wx, wy); if (ci < 0 || !K.cells.has(ci)) continue; const k = (1 - d / Rr) * F.i * 1.4, j = ly * LW + lx; LMr[j] += F.c[0] * k; LMg[j] += F.c[1] * k; LMb[j] += F.c[2] * k; } }
      cnt('relight');
    } catch (e) { fail('light', e); }
  }
  if (typeof newGame === 'function') { const _ng = newGame; newGame = function () { const r = _ng.apply(this, arguments); build(); return r; }; cp(_ng, newGame); }
  // the first stage can start before this file loads (boot runs earlier in index.html): build for it once it is up
  poll(() => { if (typeof LEVEL === 'undefined' || !LEVEL || typeof SOLID === 'undefined' || !SOLID || typeof RUN === 'undefined' || typeof G === 'undefined' || G.state !== 'play') return false; build(); return true; }, 300);
  if (typeof buildLightmap === 'function') { const _bl = buildLightmap; buildLightmap = function () { const r = _bl.apply(this, arguments); try { const K = LK(); if (K && K.rooms.length) relight(K); } catch (e) { } return r; }; cp(_bl, buildLightmap); }
  // the per-cell wall-art layer (M34V.w: m34 variants, fndG1 windows, m56 mood) was resolved before the carve, so a new wall could show a
  // window or glass variant. Each time that array is (re)built, give our walls the most common art of the plain reference walls.
  function artFix() {
    const K = LK(); if (!K || !K.wtc.size || typeof M34V === 'undefined') return; const w = M34V.w; if (!w || w === K.wDone || typeof w.length !== 'number') return;
    const df = WALLDEFS[K.R.wt], pl = v => !v || v.m36plain || (df && v.base === df.base);   // only plain art (no banner / glass / window base)
    const C = new Map(); for (const i of K.refs) { const v = w[i] || null; if (!pl(v)) continue; C.set(v, (C.get(v) || 0) + 1); }
    let best = null, bn = 0; for (const [v, n] of C) if (n > bn) { bn = n; best = v; }
    for (const i of K.wtc) w[i] = best; for (const i of K.cells) if (w[i]) w[i] = best;
    K.wDone = w; cnt('artFix');
  }
  function tick(dt) {
    try { artFix(); } catch (e) { fail('art', e); }
    const K = LK(); if (!K || G.state !== 'play') return; const r = K.R; if (!r) return;
    const inside = P.x >= r.box[0] && P.x < r.box[2] && P.y >= r.box[1] && P.y < r.box[3];
    if (r.k === 'shelf') {
      if (inside && !r.seen) { r.seen = 1; cnt('shelfEnter'); toast('THE HIGH SHELF', 'Something was left up there. Climb.', '#ffd090', 3.4); }
      if (r.state === 0 && inside && P.onGround && P.z > r.shelfZ - 0.1 && Math.hypot(P.x - r.reward[0], P.y - r.reward[1]) < 1.3) {
        r.state = 2; cnt('shelfDone');
        try { SFX.play('secret', 0.7); } catch (e) { }
        try { if (typeof shardGain === 'function') shardGain(4 + RUN.stage, null); } catch (e) { fail('give', e); }
        toast('THE HIGH SHELF', SHELF[RUN.stage] || 'Someone hid this well.', '#ffe0a0', 5.5);
      }
      return;
    }
    if (inside && !r.seen) { r.seen = 1; cnt('enter'); toast('THE CANDLE ORDER', 'One, two, three. Light them as they were lit.', '#ffd090', 3.4); }
    if (r.state !== 0 || !inside || !P.onGround) return;
    let on = -1; r.plates.forEach((pl, i) => { if (Math.hypot(P.x - pl.p[0], P.y - pl.p[1]) < 0.45) on = i; });
    if (on < 0) { r.last = -1; return; }
    if (on === r.last) return; r.last = on;
    const pl = r.plates[on];
    if (pl.lit) return;
    if (pl.c === r.step + 1) {
      pl.lit = 1; r.step++; cnt('right'); try { SFX.play('pickup', 0.5); } catch (e) { }
      if (r.step >= 3) {
        r.state = 2; cnt('solved');
        try { SFX.play('secret', 0.7); } catch (e) { }
        try { if (typeof shardGain === 'function') shardGain(4 + RUN.stage, null); } catch (e) { fail('give', e); }
        toast('THE CANDLES BURN TOGETHER', LINES[RUN.stage] || 'Someone remembered.', '#ffe0a0', 5.5);
      }
    } else {
      cnt('wrong'); try { SFX.play('stone', 0.5); } catch (e) { }
      r.plates.forEach(q => q.lit = 0); r.step = 0;
    }
  }
  poll(() => {
    if (typeof updateEvents !== 'function') return false;
    const _ue = updateEvents; updateEvents = function (dt) { const r = _ue.apply(this, arguments); try { tick(dt); } catch (e) { fail('tick', e); } return r; }; cp(_ue, updateEvents); return true;
  }, 1500);
  poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs.apply(this, arguments);
      try {
        const K = LK(); if (K && K.R && S0 && S0.push && (G.state === 'play' || G.state === 'pick')) {
          const r = K.R, t = G.t || 0, T = Engine.tex;
          if (Math.abs(P.x - r.box[0]) < 20 && Math.abs(P.y - r.box[1]) < 20) {
            const gl = (x, y, zz, w, h, a, c) => S0.push({ tex: 'glow_w', x, y, z: zz, w, h, add: true, alpha: a, lit: false, tint: [c[0], c[1], c[2], 1] });
            if (r.k === 'shelf') {
              const done = r.state === 2;
              gl(r.reward[0], r.reward[1], r.shelfZ + 0.02, 0.9, 0.18, done ? 0.15 : 0.35 + 0.1 * Math.sin(t * 2.5), done ? [150, 255, 150] : [255, 200, 110]);
              if (!done) gl(r.reward[0], r.reward[1], r.shelfZ + 0.5, 0.5, 0.5, 0.18 + 0.06 * Math.sin(t * 3), [255, 210, 130]);
              if (T.p_excandle) { S0.push({ tex: 'p_excandle', x: r.reward[0] + 0.3, y: r.reward[1], z: r.shelfZ, w: 0.24, h: 0.44 }); for (const q of r.stepPts.slice(0, 3)) S0.push({ tex: 'p_excandle', x: q[0], y: q[1], z: q[2], w: 0.18, h: 0.32 }); }
            }
            for (const pl of r.plates) {
              const done = r.state === 2;
              gl(pl.p[0], pl.p[1], r.f0 + 0.02, 0.8, 0.16, done ? 0.35 : pl.lit ? 0.45 : 0.3 + 0.08 * Math.sin(t * 2), pl.lit || done ? [255, 200, 110] : [170, 150, 130]);
              if (T.p_excandle) for (let k = 0; k < pl.c; k++) { const a = (k - (pl.c - 1) / 2) * 0.22; const dx = pl.p[0] - r.reward[0], dy = pl.p[1] - r.reward[1], L = Math.hypot(dx, dy) || 1; S0.push({ tex: 'p_excandle', x: pl.p[0] + dx / L * 0.45 - dy / L * a, y: pl.p[1] + dy / L * 0.45 + dx / L * a, z: r.f0, w: 0.22, h: 0.4 }); }
            }
          }
        }
      } catch (e) { fail('cs', e); }
      return S0;
    };
    cp(_cs, collectSprites); M.hooked = 1; return true;
  }, 4900);
})();
