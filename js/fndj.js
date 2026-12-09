// ===== fndJ (slice 3: graphics polish). Master ?fndJ=0 = the fndI pin (c8a61dda): nothing below runs and engine.js keeps its haze numbers.
//   ?fndJwall=0   2 wall variants (courses shifted half a block, damp streaks) + decals (moss/grime, old blood, an empty iron sconce) on plain wall cells,
//                 made at load from the stage's own wall textures (every pixel re-quantised to that texture's palette; blood uses the game's wall-blood red).
//                 Cells are picked by a hash of map seed + cell: no game RNG is used, map/foes/secrets are untouched. Never on doors, gates,
//                 secret cracks, signs, tall art; 1.6-1.8 tiles clear of level features and rare wall art, and no crack decals (cracks are the game's secret tell).
//   ?fndJfog=0    per-stage fog: small tint toward the stage's own accent and a +-10% density step (HZR/HZM), never darker than the pin
//   ?fndJflk=0    torch flicker: a slow draft wobble on top of the existing flicker (same lights, no new LEVEL.lights)
//   ?fndJfx=0     particles: torch embers, dust motes near you, ceiling drips, stone chips on wall hits; capped at 28 live, own RNG (never Math.random)
//   ?fndJtr=0     transitions: 0.35 s pixel iris-in when a stage starts; 0.3 s dark iris on death (drawn over the frame; load/death timing unchanged)
//   ?fndJkick=0   weapon recoil: the view model kicks a few px when a melee hit lands (P.sway impulse only)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndJ');
  const M = window.FNDJ = { on: !off, k: {}, n: {}, err: [], v: 'fndJa' };
  for (const k of ['wall', 'fog', 'flk', 'fx', 'tr', 'kick']) M.k[k] = !off && !z('fndJ' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  let rs = 0x9e3779b9; const R = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };   // own stream for particles
  const inRun = () => typeof G !== 'undefined' && typeof RUN !== 'undefined' && RUN.on && !RUN.hub && !(typeof SFX !== 'undefined' && SFX.stageKey === 'hub');
  const stg = () => (typeof RUN !== 'undefined' && RUN.stage | 0) || 0;

  // ---------- 1. wall variants + decals ----------
  const lum = p => 0.299 * (p & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * ((p >> 16) & 255);
  const rgb = (r, g, b) => 0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0));
  function palOf(t) { const m = new Map(); for (let i = 0; i < t.d.length; i++) { const p = t.d[i] | 0xff000000; m.set(p, (m.get(p) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 96).map(e => e[0]); }
  function nearest(pal, r, g, b) { let best = pal[0], bd = 1e9; for (const q of pal) { const dr = (q & 255) - r, dg = ((q >> 8) & 255) - g, db = ((q >> 16) & 255) - b, d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = q; } } return best; }
  function shadeMap(pal, k) { const m = new Map(); return p => { p |= 0xff000000; let v = m.get(p); if (v === undefined) { v = nearest(pal, (p & 255) * k, ((p >> 8) & 255) * k, ((p >> 16) & 255) * k); m.set(p, v); } return v; }; }
  function noise(seed, x, y, sx, sy) { const fx = x / sx, fy = y / sy, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const a = hash(seed, x0 & 63, y0 & 63), b = hash(seed, (x0 + 1) & 63, y0 & 63), c = hash(seed, x0 & 63, (y0 + 1) & 63), d = hash(seed, (x0 + 1) & 63, (y0 + 1) & 63);
    const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const VAR = new WeakMap();
  function variants(base) {
    let V = VAR.get(base); if (V) return V;
    const W = base.w, H = base.h, s = base.d, pal = palOf(base), dk = shadeMap(pal, 0.72), dk2 = shadeMap(pal, 0.52), lt = shadeMap(pal, 1.18);
    const mk = f => { const d = new Uint32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = f(x, y, s[y * W + x]); return { base: { w: W, h: H, d, fndJ: 1, m21src: base }, tall: null, fndJ: 1 }; };
    const at = (x, y) => s[(((y % H) + H) % H) * W + (((x % W) + W) % W)];
    const sd = (W * 7 + H * 13 + (s[0] & 0xffff)) | 0;
    let cm = 0, cv = 0; const col = []; for (let x = 0; x < W; x++) { let t = 0; for (let y = 0; y < H; y++) t += lum(s[y * W + x]); col.push(t / H); cm += t / H; } cm /= W; for (const c of col) cv += (c - cm) * (c - cm); const flat = Math.sqrt(cv / W) / Math.max(1, cm) < 0.1;   // no one-off feature in the middle (window, shelf)
    V = {
      roll: flat ? mk((x, y) => at(x + (W >> 1), y)) : null,   // same courses shifted half a block sideways: a different stone run (rows, trim and light direction unchanged)
      damp: mk((x, y, p) => { const n = noise(sd + 1, x, y, 5, 22) * 0.75 + noise(sd + 2, x, y, 2, 9) * 0.25, top = Math.max(0, 1 - y / (H * 0.8)); return n * (0.55 + 0.6 * top) > 0.62 ? (n > 0.78 ? dk2(p) : dk(p)) : p; }),
      moss: mk((x, y, p) => { const bot = y / H; const n = noise(sd + 3, x, y, 4, 3) * 0.8 + noise(sd + 4, x, y, 1.6, 1.6) * 0.2; if (n * (bot > 0.7 ? 1.25 : 0.55) <= 0.66) return p;
        const r = (p & 255), g = (p >> 8) & 255, b = (p >> 16) & 255; return nearest(pal, r * 0.62 + 42 * 0.38, g * 0.62 + 70 * 0.38, b * 0.62 + 30 * 0.38); }),
      blood: mk((x, y, p) => { const cx = W * 0.5 + (hash(sd, 5, 5) - 0.5) * 16, cy = H * 0.42; const dx = x - cx, dy = y - cy; let a = 0;
        const sp = Math.hypot(dx, dy * 1.3); if (sp < 7 + noise(sd + 6, x, y, 2, 2) * 5) a = 1;
        const lane = Math.floor((x + 2) / 4); if (dy > 0 && Math.abs(dx) < 9 && hash(sd, lane, 9) > 0.45 && dy < 10 + hash(sd, lane, 10) * 22 && ((x + 2) & 3) < 2) a = Math.max(a, 0.85);
        if (!a || hash(sd, x * 3, y * 5) < 0.18) return p; const r = (p & 255) * (1 - 0.48 * a) + 70 * 0.48 * a, g = ((p >> 8) & 255) * (1 - 0.6 * a), b = ((p >> 16) & 255) * (1 - 0.52 * a) + 10 * 0.52 * a; return rgb(r, g, b); }),   // old, dried: darker and patchy
      sconce: null
    };
    // empty iron sconce: bracket from the darkest palette tone, one lit edge on the upper left (the game's light comes from above)
    const iron = nearest(pal, 22, 18, 20), hi = nearest(pal, 120, 110, 100), cx = W >> 1, y0 = Math.round(H * 0.38);
    V.sconce = mk((x, y, p) => {
      const dx = x - cx, dy = y - y0;
      if (dy >= 0 && dy < 9 && Math.abs(dx) <= 1) return dx === -1 && dy < 8 ? hi : iron;   // wall plate
      if (dy >= 3 && dy <= 4 && dx >= 2 && dx <= 7) return dy === 3 ? hi : iron;            // arm
      if (dy >= -3 && dy <= 2 && (dx === 6 || dx === 9) ) return dx === 6 ? hi : iron;      // cup sides
      if (dy === 2 && dx >= 6 && dx <= 9) return iron;
      if (dy >= 9 && dy <= 10 && Math.abs(dx) <= 2) return dk2(p);                          // soot under the plate
      if (dy >= -9 && dy < -3 && dx >= 6 && dx <= 9 && hash(sd, x, y) < 0.35 + (dy + 9) * 0.06) return dk(p);   // old soot above the cup
      return p;
    });
    VAR.set(base, V); cnt('varTex'); return V;
  }
  M._var = b => variants(b);
  if (M.k.wall) poll(() => {
    if (typeof M34V === 'undefined') return false;
    const d0 = Object.getOwnPropertyDescriptor(M34V, 'w'); if (!d0) return false;
    if (window.M36 && M36.k && M36.k.walls && !M36.wallsHooked && !d0.get) return false;   // wait for m36's hook so ours sits outside it
    let raw = null; const inner = d0.get ? () => d0.get.call(M34V) : () => raw;
    let cache = null, sig = [];
    function build(src) {
      const N = MW * MH, out = src ? src.slice() : new Array(N).fill(null), L = (typeof LEVEL !== 'undefined' && LEVEL) || {};
      const solid = i => i >= 0 && i < N && SOLID[i] !== 0, open = i => i >= 0 && i < N && SOLID[i] === 0;
      // plain wall defs: the commonest exposed ones, single 64-wide base, no tall art
      const freq = new Map(); let tot = 0;
      for (let i = 0; i < N; i++) { if (!solid(i) || (src && src[i])) continue; if (!(open(i - 1) || open(i + 1) || open(i - MW) || open(i + MW))) continue; freq.set(WT[i], (freq.get(WT[i]) || 0) + 1); tot++; }
      const plain = new Set(), rare = new Set(); for (const [k, v] of freq) { const df = WALLDEFS[k]; if (df && !df.tall && df.base && df.base.w === 64 && df.base.h >= 32 && v >= tot * 0.04) plain.add(k); else rare.add(k); }
      const feat = []; const pts = a => { const o = []; if (!a) return o; const it = Array.isArray(a) ? a : Object.values(a); for (const q of it) { if (!q) continue; if (Array.isArray(q) && q.length >= 2) o.push([+q[0], +q[1]]); else if (q.x != null) o.push([+q.x, +q.y]); } return o; };
      for (const k2 of ['doors', 'signs', 'secrets', 'cracks', 'checkpoints', 'hooks', 'keys', 'gates']) try { for (const p of pts(L[k2])) feat.push(p); } catch (e) { }
      const nf = feat.length;   // level features: 1.8 tiles clear; rare / tall wall art (doors, gates, signs, cracked or secret faces): 1.6 tiles clear
      for (let i = 0; i < N; i++) if (solid(i) && rare.has(WT[i]) && (freq.get(WT[i]) || 0) < tot * 0.04) feat.push([i % MW + 0.5, ((i / MW) | 0) + 0.5]);
      const nearFeat = (x, y) => { for (let j = 0; j < feat.length; j++) { const p = feat[j], r = j < nf ? 1.8 : 1.6; if (Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r) return true; } return false; };
      const sA = ((typeof RUN !== 'undefined' && RUN.seed) | 0) ^ (stg() * 7919), sB = MW * 131 + MH;
      const sconceAt = []; let n = 0;
      for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
        const i = y * MW + x; if (!solid(i)) continue; const sv = src && src[i]; if (sv ? (sv.tall || !sv.base || sv.base.w !== 64 || sv.base.h < 32 || sv.fndJ) : !plain.has(WT[i])) continue;
        let faces = 0; if (open(i - 1)) faces++; if (open(i + 1)) faces++; if (open(i - MW)) faces++; if (open(i + MW)) faces++; if (!faces) continue;
        if (nearFeat(x + 0.5, y + 0.5)) continue;
        const h = hash(sA, sB + i, 77); if (h > 0.25) continue;
        const V = variants(sv ? sv.base : WALLDEFS[WT[i]].base);
        let v = h < 0.1 ? (V.roll || V.damp) : h < 0.17 ? V.damp : h < 0.205 ? V.moss : h < 0.22 ? V.blood : null;
        if (!v && faces === 1 && !sconceAt.some(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 5)) { v = V.sconce; sconceAt.push([x, y]); }
        if (v) { out[i] = v; n++; }
      }
      M.wallsN = n; cnt('wallBuild'); return out;
    }
    Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true,
      set(v) { if (d0.set) d0.set.call(M34V, v); else raw = v; },
      get() {
        const src = inner();
        if (!M.k.wall || !inRun() || typeof SOLID === 'undefined' || !SOLID || typeof WALLDEFS === 'undefined' || (window.M20 && M20.FL && M20.FL.cur)) return src;
        if (sig[0] !== SOLID || sig[1] !== src || sig[2] !== WALLDEFS || sig[3] !== WT) { sig = [SOLID, src, WALLDEFS, WT]; try { cache = build(src); } catch (e) { fail('walls', e); cache = null; } }
        return cache || src;
      } });
    M.wallHooked = 1; return true;
  }, 3000);

  // ---------- 2a. per-stage fog ----------
  // [tint r,g,b, tint amount, density k]: small steps that lean each stage's haze toward its own theme; density never above +10%
  const FOG = [[120, 60, 170, 0.10, 1.0], [70, 120, 90, 0.12, 1.08], [150, 130, 110, 0.10, 0.94], [90, 110, 150, 0.12, 1.06], [150, 60, 60, 0.10, 1.0],
    [80, 90, 140, 0.12, 1.1], [150, 90, 50, 0.12, 0.95], [110, 60, 140, 0.10, 1.05], [170, 140, 90, 0.10, 0.92], [120, 40, 90, 0.12, 1.08]];
  if (M.k.fog) poll(() => {
    if (typeof hazeVivid !== 'function' || typeof HZ === 'undefined') return false;
    const _hv = hazeVivid, R0 = typeof HZR === 'number' ? HZR : 0, M0 = typeof HZM === 'number' ? HZM : 0;
    hazeVivid = function () {
      const r = _hv.apply(this, arguments);
      try {
        if (M.k.fog && inRun()) { const f = FOG[stg() % FOG.length]; const l0 = 0.299 * HZ[0] + 0.587 * HZ[1] + 0.114 * HZ[2];
          for (let i = 0; i < 3; i++) HZ[i] = HZ[i] * (1 - f[3]) + f[i] * (l0 / 110) * f[3];
          try { HZR = R0 * f[4]; HZM = Math.min(0.46, M0 * (0.5 + 0.5 * f[4])); } catch (e) { } }
        else { try { HZR = R0; HZM = M0; } catch (e) { } }
      } catch (e) { fail('fog', e); }
      return r;
    };
    cp(_hv, hazeVivid); return true;
  }, 3500);

  // ---------- 2b. torch draft wobble ----------
  if (M.k.flk) poll(() => {
    if (typeof updateFlicker !== 'function' || typeof FLK === 'undefined') return false;
    const _uf = updateFlicker; let IDX = new Int32Array(0), nI = 0, src = null, c = 0;
    updateFlicker = function (t) {
      const r = _uf.apply(this, arguments);
      try {
        if (!M.k.flk || !FLK || !LTr || !inRun()) return r;
        if (src !== LTr || (++c % 120) === 0) { src = LTr; const N = FLK.length; if (IDX.length < N) IDX = new Int32Array(N); nI = 0; for (let i = 0; i < N; i++) if (LTr[i] !== 0 || LTg[i] !== 0 || LTb[i] !== 0) IDX[nI++] = i; }
        const g1 = 1 + 0.07 * Math.sin(t * 1.3) * Math.max(0, Math.sin(t * 0.37)), g2 = 1 + 0.07 * Math.sin(t * 1.7 + 2) * Math.max(0, Math.sin(t * 0.29 + 1));
        for (let k = 0; k < nI; k++) { const i = IDX[k]; FLK[i] *= (FLKP[i] % 2) < 1 ? g1 : g2; }
      } catch (e) { fail('flk', e); }
      return r;
    };
    cp(_uf, updateFlicker); return true;
  }, 3500);

  // ---------- 3. particles ----------
  if (M.k.fx) {
    const RGBc = (r, g, b) => (typeof RGB === 'function' ? RGB(r, g, b) : 'rgb(' + r + ',' + g + ',' + b + ')');
    let last = 0, live = [];
    const add = p => { p.src = 'fndJ'; live.push(p); cnt('p_' + p.fj); return addP(p); };
    function tick() {
      if (!M.k.fx || !inRun() || G.state !== 'play' || G.paused || typeof addP !== 'function' || !LEVEL) return;
      const t = G.t, dt = Math.min(0.1, t - last); last = t; if (dt <= 0) return;
      live = live.filter(p => p.life > 0); if (live.length >= 28) return;
      // embers off the torches near you (flicker lights only)
      const Ls = LEVEL.lights || []; let near = 0;
      for (let j = 0; j < Ls.length && near < 4; j++) { const L = Ls[j]; if (!L || !L.flicker) continue; const d = Math.hypot(L.x - P.x, L.y - P.y); if (d > 9 || d < 1) continue; near++;
        if (R() < dt * 1.6) { const fz = (typeof floorAt === 'function' ? floorAt(L.x, L.y) : 0); const z0 = (fz > 50 ? 0 : fz) + 1.55 + R() * 0.25;
          add({ fj: 'ember', k: 'mote', x: L.x + (R() - 0.5) * 0.3, y: L.y + (R() - 0.5) * 0.3, z: z0, vx: (R() - 0.5) * 0.25, vy: (R() - 0.5) * 0.25, vz: 0.35 + R() * 0.4, size: 0.022 + R() * 0.012, life: 0.9 + R() * 0.8, col: RGBc(255, 150 + (R() * 60 | 0), 60) }); } }
      // dust motes hanging in the air around you
      if (R() < dt * 2.2) { const a = R() * 6.283, r = 1.2 + R() * 3; const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
        if (typeof isSolid === 'function' && !isSolid(cellAt(x, y))) add({ fj: 'mote', k: 'mote', x, y, z: (P.z || 0) + 0.3 + R() * 1.6, vx: (R() - 0.5) * 0.08, vy: (R() - 0.5) * 0.08, vz: (R() - 0.4) * 0.06, size: 0.012 + R() * 0.008, life: 2 + R() * 2, col: RGBc(70, 64, 78) }); }
      // drips from the ceiling by the walls
      if (R() < dt * 0.9) { const a = R() * 6.283, r = 1.5 + R() * 4; const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r, ci = cellAt(x, y);
        if (ci >= 0 && !isSolid(ci) && (isSolid(cellAt(x + 0.6, y)) || isSolid(cellAt(x - 0.6, y)) || isSolid(cellAt(x, y + 0.6)) || isSolid(cellAt(x, y - 0.6)))) { const fz = floorAt(x, y);
          add({ fj: 'drip', k: 'spark', x, y, z: Math.min(fz + 2.6, 4), vx: 0, vy: 0, vz: -0.4, size: 0.016, life: 0.75, col: RGBc(70, 90, 120) }); } }
    }
    poll(() => {
      if (typeof updateFlicker !== 'function') return false;
      const _u = updateFlicker; updateFlicker = function () { const r = _u.apply(this, arguments); try { tick(); } catch (e) { fail('fx', e); } return r; }; cp(_u, updateFlicker);
      return true;
    }, 3800);
    poll(() => {   // stone chips: the game's own wall-hit sparks call (8 sparks, default colour) also throws grey chips and a puff
      if (typeof sparks !== 'function') return false;
      const _s = sparks;
      sparks = function (x, y, zz, n, col) {
        const r = _s.apply(this, arguments);
        try { if (M.k.fx && n === 8 && col === undefined && inRun()) { for (let i = 0; i < 4; i++) add({ fj: 'chip', k: 'spark', x, y, z: zz, vx: (R() - 0.5) * 2.4, vy: (R() - 0.5) * 2.4, vz: 1 + R() * 1.6, size: 0.02, life: 0.45, col: RGBc(80, 74, 70) });
          add({ fj: 'puff', k: 'dust', x, y, z: zz, vx: 0, vy: 0, vz: 0.2, size: 0.06, life: 0.9, col: RGBc(86, 80, 84) }); } } catch (e) { fail('chip', e); }
        return r;
      };
      cp(_s, sparks); return true;
    }, 3000);
  }

  // ---------- 4. transitions ----------
  if (M.k.tr) {
    let lvl = null, tIn = -1, deadT = -1, prevSt = '';
    function iris(ctx, r, col) {
      const w = typeof W === 'number' ? W : 480, h = typeof H === 'number' ? H : 270, cx = w / 2, cy = h / 2; ctx.fillStyle = col;
      for (let y = 0; y < h; y += 2) { const dy = y + 1 - cy, q = r * r - dy * dy; const hw = q > 0 ? Math.floor(Math.sqrt(q) / 2) * 2 : -1;   // 2 px steps = the game's pixel grid
        if (hw < 0) ctx.fillRect(0, y, w, 2); else { ctx.fillRect(0, y, Math.max(0, cx - hw), 2); ctx.fillRect(cx + hw, y, w - cx - hw, 2); } }
    }
    poll(() => {
      if (typeof drawHUD !== 'function') return false;
      const _d = drawHUD;
      drawHUD = function (ctx) {
        const r = _d.apply(this, arguments);
        try {
          const w = typeof W === 'number' ? W : 480, h = typeof H === 'number' ? H : 270, D = Math.hypot(w, h) / 2 + 4;
          const key = typeof SOLID !== 'undefined' ? SOLID : null;   // a new map = a new SOLID grid (LEVEL can be rebuilt in place)
          if (!M.k.tr) { lvl = key; prevSt = G.state; return r; }
          if (key !== lvl) { if (lvl && G.state === 'play') { tIn = 0; cnt('irisIn'); } lvl = key; }
          const now = performance.now() / 1000;
          if (tIn >= 0) { if (tIn === 0) tIn = now; const k = (now - tIn) / 0.35; if (k >= 1) tIn = -1; else { const e = k * k * (3 - 2 * k); iris(ctx, D * e, '#05010a'); } }
          if (G.state === 'dead' && prevSt !== 'dead') { deadT = now; cnt('irisDead'); } prevSt = G.state;
          if (G.state === 'dead' && deadT > 0) { const k = (now - deadT) / 0.3; if (k < 1) { ctx.save(); ctx.globalAlpha = 0.85; iris(ctx, D * (1 - 0.42 * k), '#140006'); ctx.restore(); } else if (k < 3.3) { ctx.save(); ctx.globalAlpha = 0.85 * (1 - (k - 1) / 2.3); iris(ctx, D * 0.58, '#140006'); ctx.restore(); } }
        } catch (e) { fail('tr', e); }
        return r;
      };
      cp(_d, drawHUD); return true;
    }, 2500);
  }

  // ---------- 5. view-model recoil on landed melee hits ----------
  if (M.k.kick) poll(() => {
    if (typeof damageEnemy !== 'function') return false;
    const _de = damageEnemy; let lastK = -1;
    const DOT = /burn|bleed|poison|dot|aura|thorn|fire|pistol|bolt|throw|shield|proj|bomb|blast/i;
    damageEnemy = function (e, dmg, o) {
      const hp0 = e && e.hp, r = _de.apply(this, arguments);
      try { if (M.k.kick && e && typeof hp0 === 'number' && e.hp < hp0 && !(o && o.src && DOT.test(String(o.src))) && G.state === 'play' && typeof P !== 'undefined' && typeof P.sway === 'number') {
        const t = G.t; if (t - lastK > 0.12) { lastK = t; P.sway += (o && o.heavy ? 9 : 6) * ((e.x - P.x) * Math.sin(P.ang) - (e.y - P.y) * Math.cos(P.ang) > 0 ? 1 : -1); cnt('kick'); } } } catch (er) { fail('kick', er); }
      return r;
    };
    cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (e) { } return true;
  }, 3000);
})();
// fndL (slice 5, polish): close-range sprites, softer kill flash, calmer fight toasts.
//   ?fndL=0      master off = fndK build
//   ?fndLnear=0  old close-range clamp (engine.js sprNearD: non-boss foes stop growing at 1.35 tiles, max 1.15x view height)
//   ?fndLflash=0 old kill flash (game.js: collapse red tint 0.5 -> 0.24, corpse/hurt red coat 0.5 -> 0.3/0.32, finisher wash 0.25 -> 0.14 + 6 lens splats, not 14)
//   ?fndLtoast=0 old toasts (here: a repeat of a toast already on screen updates it in place, an identical repeat within 2.5 s is dropped,
//                VIGOR waits until the fight calms (max 10 s) so it never stacks on the chain counter mid-fight)
// Bosses (Vampire Knight included) keep their old clamp, tint and timing. No gameplay, timing, RNG or HUD-style change.
(function () {
  'use strict';
  const Q = location.search, z = n => new RegExp('[?&]' + n + '=0(&|$)').test(Q);
  const on = !z('fndL');
  const F = window.FNDL = { on, near: on && !z('fndLnear'), flash: on && !z('fndLflash'), toast: on && !z('fndLtoast'), v: 'fndLa', n: { merge: 0, rep: 0, defer: 0, flush: 0 } };
  if (!F.toast) return;
  const DEFER = /^VIGOR$/;
  const last = Object.create(null), q = []; let pass = false;
  const fight = () => {
    try {
      if (G.combo > 0 && G.comboT > 0) return true;
      if (P.hurtT > -1.5) return true;
      for (const e of G.enemies) if (e.alive && e.awake && !e.hidden && Math.hypot(e.x - P.x, e.y - P.y) < 6) return true;
    } catch (e) { }
    return false;
  };
  function wrap(base) {
    const f = function (t1, t2, col, dur) {
      if (pass) return base.apply(this, arguments);
      try {
        const k = typeof t1 === 'string' ? t1 : '';
        if (k && k[0] !== '"' && G.state === 'play' && G.toasts) {
          const now = G.time || 0, s2 = t2 === undefined ? '' : String(t2);
          const live = G.toasts.find(o => o.t1 === t1 && o.t < o.dur - 0.3);
          if (live) { live.t2 = t2 === undefined ? live.t2 : t2; if (col) live.col = col; if (live.t > 0.35) live.t = 0.35; F.n.merge++; return; }
          const L = last[k];
          if (L && now - L[0] < 2.5 && now >= L[0] && L[1] === s2) { F.n.rep++; return; }
          if (DEFER.test(k) && fight()) { q.push([t1, t2, col, dur, now, (window.RUN && RUN.stage) || 0]); F.n.defer++; return; }
          last[k] = [now, s2];
        }
      } catch (e) { }
      return base.apply(this, arguments);
    };
    for (const kk of Object.keys(base)) f[kk] = base[kk];
    f._fndL = 1; return f;
  }
  window.toast = toast = wrap(toast);
  setInterval(() => {
    try {
      if (!q.length) return;
      if (G.state !== 'play' || G.paused) return;
      const now = G.time || 0, st = (window.RUN && RUN.stage) || 0;
      for (let i = q.length - 1; i >= 0; i--) if (q[i][5] !== st || now < q[i][4]) q.splice(i, 1);   // new stage / restarted clock: drop
      if (q.length && (!fight() || now - q[0][4] > 10)) { const a = q.shift(); last[a[0]] = [now, a[1] === undefined ? '' : String(a[1])]; F.n.flush++; pass = true; try { toast(a[0], a[1], a[2], a[3]); } finally { pass = false; } }
    } catch (e) { }
  }, 200);
})();

