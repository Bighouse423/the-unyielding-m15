// ===== m56: HD perf + stage 3 variety (owner OK t471u). Cosmetic / perf only: no SOLID / FH / spawns / damage / weapons / saves.
//   ?m56=0      -> everything off (m55 exactly)
//   ?m56perf=0  -> HD light shafts at full per-pixel cost + floor-mip calls as before
//   ?m56s3=0    -> stage 3 rooms look as in m55
// perf: in HD (RK>1) the soft additive light shafts are shaded once per 2x2 pixel block (each pixel keeps its own depth test),
// so they cost ~1/4 and look like the Classic version of the same glow (?m56shaft=0 for full-res shafts). Classic (RK=1) is untouched.
// perf (engine.js, M56F): the m35 floor-mip lookup is inlined in the floor loop instead of 2 wrapper calls per floor pixel - identical pixels.
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m56');
  const M = window.M56 = { on: !off, k: { perf: !off && !z('m56perf'), shaft: !off && !z('m56perf') && !z('m56shaft'), s3: !off && !z('m56s3'), grade: !off && !z('m56s3') && !z('m56grade') }, n: { shaft: 0, wisp: 0, rooms: 0, lights: 0, tint: 0 }, err: [], hooks: {} };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  M.fail = fail;
  if (off) return;

  // ---------------- perf: block-shaded shafts / wisps in HD ----------------
  function shaftHD(cam, s, t) {
    const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
    const rx = s.x - cam.x, ry = s.y - cam.y;
    const depth = rx * dx + ry * dy; if (depth < 0.3) return;
    const lat = -rx * dy + ry * dx; const hor = EH / 2 + cam.pitch; const sc = EP / depth;
    const sw = s.w * sc, cx = EW / 2 + lat * sc;
    const yTop = hor - (s.z1 - cam.eye) * sc, yBot = hor - (s.z0 - cam.eye) * sc;
    const x0 = Math.max(0, Math.floor(cx - sw)), x1 = Math.min(EW, Math.ceil(cx + sw));
    const y0 = Math.max(0, Math.floor(yTop)), y1 = Math.min(EH, Math.ceil(yBot));
    const shim = 0.75 + 0.25 * Math.sin(t * 1.7 + s.ph);
    const ph0 = t * 0.8 + s.ph, du = 1 / sw, base = s.i * shim, cr = s.c[0], cg = s.c[1], cb = s.c[2];
    M.n.shaft++;
    for (let r = y0; r < y1; r += 2) {
      const v = (r + 0.5 - yTop) / (yBot - yTop);
      const slant = s.slant * v * sw;
      const kr = ((1 - v) * 0.6 + 0.4) * base;
      const cc = cx + slant; let ca = Math.max(x0, Math.floor(cc - sw / 1.6) - 1), cbx = Math.min(x1, Math.ceil(cc + sw / 1.6) + 1);
      if (cbx <= ca) continue;
      ca -= (ca & 1);
      const r2 = r + 1 < y1 ? 2 : 1;
      for (let c = ca; c < cbx; c += 2) {
        const u = (c + 0.5 - cc) * du; const e = 1 - Math.abs(u) * 1.6; if (e <= 0) continue;
        const k = e * e * kr * (0.7 + 0.3 * Math.sin(u * 9 + ph0));
        const ak = cr * k, gk = cg * k, bk = cb * k;
        const c2 = c + 1 < EW ? 2 : 1;
        for (let rr = 0; rr < r2; rr++) {
          const rb = (r + rr) * EW + c;
          for (let q2 = 0; q2 < c2; q2++) {
            const idx = rb + q2; if (ZB[idx] <= depth) continue;
            const q = PIX[idx];
            let R = (q & 255) + ak, G = ((q >> 8) & 255) + gk, B = ((q >> 16) & 255) + bk;
            if (R > 255) R = 255; if (G > 255) G = 255; if (B > 255) B = 255;
            PIX[idx] = 0xff000000 | (B << 16) | (G << 8) | R;
          }
        }
      }
    }
  }
  function hookPerf() {
    if (!M.k.shaft) return true;
    if (typeof drawShaft !== 'function' || typeof drawWisp !== 'function') return false;
    if (drawShaft._m56) return true;
    const _s = drawShaft;
    drawShaft = function (cam, s, t) { if (RK > 1 && M.k.shaft) { try { return shaftHD(cam, s, t); } catch (e) { fail('shaft', e); M.k.shaft = false; } } return _s.apply(this, arguments); };
    for (const k of Object.keys(_s)) try { drawShaft[k] = _s[k]; } catch (e) { }
    drawShaft._m56 = 1; M.shaft0 = _s; return true;
  }

  // ---------------- stage 3 (ossuary) variety: one mood per room ----------------
  // Every ossuary room used to read as the same red/violet crypt. Each normal room (not start / boss / sarc / secret) now gets a mood:
  // verdigris (green-teal), gold (amber), frost (blue-grey) or bone (pale ivory), with the old ember look kept for ~1 room in 5.
  // A mood (a) re-tints the baked lightmap inside the room toward its colour at the SAME luminance (so nothing gets darker or brighter -
  // visibility is unchanged), with a soft 1-cell blend at the room edge, and (b) recolours the room's floor tiles and its wall stone toward a
  // matching material (moss stone / sandstone / slate / limestone). Emissive pixels (alpha 250: gate glows, windows) and the focal wall pieces
  // (tall art) are left as they are; the m54 slate runner stays. No SOLID / FH / spawn / light-count change.
  const R8 = p => p & 255, G8 = p => (p >> 8) & 255, B8 = p => (p >> 16) & 255;
  const pk = (r, g, b, a) => ((a << 24) | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
  const MOODS = {
    verd:  { li: [0.45, 1.00, 0.78], mat: [0.78, 1.16, 0.98], ws: 0.86, fs: 0.78 },
    gold:  { li: [1.00, 0.82, 0.45], mat: [1.26, 1.14, 0.80], ws: 0.86, fs: 0.78 },
    frost: { li: [0.55, 0.74, 1.00], mat: [0.88, 1.04, 1.30], ws: 0.86, fs: 0.78 },
    bone:  { li: [1.00, 0.90, 0.70], mat: [1.24, 1.14, 0.94], ws: 0.88, fs: 0.80 },
    ash:   { li: [0.70, 0.68, 1.00], mat: [0.96, 0.94, 1.14], ws: 0.84, fs: 0.76 },   // m61b second palette (only with M61 s3)
    ember: null };
  const ORDER = ['verd', 'gold', 'frost', 'bone', 'ember'];
  const ossu = () => { try { return RUN && RUN.on && RUN.cfg && RUN.cfg.theme === 'ossuary' && LEVEL && LEVEL.kind !== 'hub' && LEVEL.rooms && LEVEL.rooms.length && !(window.M20 && M20.FL && M20.FL.cur); } catch (e) { return false; } };
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
  let moodSig = null, moodList = [];
  function moods() {
    if (!ossu()) return null;
    if (moodSig === LEVEL.rooms) return moodList;
    moodSig = LEVEL.rooms; moodList = [];
    const seed = (RUN && RUN.seed) | 0, off = hash(seed, 7) % ORDER.length;
    let k = 0;
    for (const r of LEVEL.rooms) {
      if (/start|boss|arena|secret|sarc/.test(String(r.style))) continue;
      let m = ORDER[(off + k) % ORDER.length]; k++;
      if (m === 'ember' && window.M61PRE && M61PRE.s3pal && M61PRE.s3pal()) m = 'ash';   // m61b: the red room slot takes the ash palette (?m61s3=0)
      if (MOODS[m]) moodList.push({ r, m, mo: MOODS[m] });
    }
    M.n.rooms = moodList.length; M.moods = moodList.map(o => [o.r.x0, o.r.y0, o.r.x1, o.r.y1, String(o.r.style), o.m]);
    return moodList;
  }
  // (a) lightmap: lum-preserving tint, soft edge. Runs last in the buildLightmap chain (m53 grade + m54 cool lights already in).
  function tintLM() {
    const ml = moods(); if (!ml || !ml.length || typeof LMr === 'undefined' || !LMr || !LMr.length) return;
    const LW = MW * LR, LH = MH * LR;
    for (const { r, mo } of ml) {
      const li = mo.li, ll = 0.3 * li[0] + 0.59 * li[1] + 0.11 * li[2], tr = li[0] / ll, tg = li[1] / ll, tb = li[2] / ll;
      const X0 = r.x0 - 0.5, X1 = r.x1 + 1.5, Y0 = r.y0 - 0.5, Y1 = r.y1 + 1.5;
      const lx0 = Math.max(0, Math.floor(X0 * LR)), lx1 = Math.min(LW - 1, Math.ceil(X1 * LR)), ly0 = Math.max(0, Math.floor(Y0 * LR)), ly1 = Math.min(LH - 1, Math.ceil(Y1 * LR));
      for (let ly = ly0; ly <= ly1; ly++) for (let lx = lx0; lx <= lx1; lx++) {
        const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR;
        const din = Math.min(wx - r.x0, r.x1 + 1 - wx, wy - r.y0, r.y1 + 1 - wy); if (din < -0.5) continue;
        let w = (din + 0.5) / 1.5; if (w > 1) w = 1; w = w * w * (3 - 2 * w);
        const i = ly * LW + lx;
        for (const [A, B, C, S] of [[LMr, LMg, LMb, 0.9], [LTr, LTg, LTb, 0.7]]) {
          const a = A[i], b = B[i], c = C[i]; if (a + b + c <= 0) continue;
          const l = 0.3 * a + 0.59 * b + 0.11 * c, k = w * S;
          A[i] = a + (l * tr - a) * k; B[i] = b + (l * tg - b) * k; C[i] = c + (l * tb - c) * k;
        }
      }
      M.n.tint++;
    }
  }
  function hookLM56() {
    if (!M.k.s3) return true;
    if (typeof buildLightmap !== 'function') return false; if (buildLightmap._m56) return true;
    const _b = buildLightmap;
    const w = function (lights, ambient) { const out = _b.apply(this, arguments); try { if (M.k.s3) tintLM(); } catch (e) { fail('lm', e); } return out; };
    for (const k of Object.keys(_b)) try { w[k] = _b[k]; } catch (e) { } w._m56 = 1; buildLightmap = w;
    try { if (ossu() && typeof LEVEL !== 'undefined' && LEVEL.lights) { /* level already built before this hook: tint now */ tintLM(); } } catch (e) { fail('lm0', e); }
    return true;
  }
  // (b) materials
  const MAT = new Map();
  function matTex(t, mood, str) {
    if (!t || !t.d) return t; let byM = MAT.get(t); if (!byM) { byM = {}; MAT.set(t, byM); }
    const key = mood + str; if (byM[key]) return byM[key];
    const mo = MOODS[mood], m = mo.mat, sd = t.d, d = new Uint32Array(sd.length);
    for (let i = 0; i < sd.length; i++) {
      const p = sd[i], a = p >>> 24; if (a === 250 || a === 0) { d[i] = p; continue; }
      const r = R8(p), g = G8(p), b = B8(p), l = 0.3 * r + 0.59 * g + 0.11 * b;
      d[i] = pk(r + (l * m[0] - r) * str, g + (l * m[1] - g) * str, b + (l * m[2] - b) * str, a);
    }
    const o = {}; for (const k of Object.keys(t)) if (k[0] !== '_' && k !== 'd') o[k] = t[k];
    o.d = d; o.w = t.w; o.h = t.h; o.m56 = mood; o.m56src = t; byM[key] = o; return o;
  }
  function cellMood() {   // per-cell mood index map for the room interiors (+ the wall ring around them)
    const ml = moods(); if (!ml || !ml.length) return null;
    const N = MW * MH, fl = new Array(N).fill(null), wl = new Array(N).fill(null);
    for (const { r, m } of ml) {
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { if (x < 0 || y < 0 || x >= MW || y >= MH) continue; fl[y * MW + x] = m; }
      for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) { if (x < 0 || y < 0 || x >= MW || y >= MH) continue; const i = y * MW + x; if (SOLID[i] && !wl[i]) wl[i] = m; }
    }
    return { fl, wl };
  }
  let fsig = [], fcache = null, wsig = [], wcache = null;
  function buildF(prev) {
    const cm = cellMood(); if (!cm) return prev; const N = MW * MH, out = prev ? prev.slice() : new Array(N).fill(null); let n = 0;
    for (let i = 0; i < N; i++) {
      const m = cm.fl[i]; if (!m || SOLID[i]) continue; if (FT[i] === 6 || FT[i] === 3 || FT[i] === 4) continue;
      const src = (prev && prev[i]) || FLOORTEX[FT[i]]; if (!src || !src.d || src.m54 || src.m56) continue;   // keep the m54 slate runner
      out[i] = matTex(src, m, MOODS[m].fs); n++;
    }
    M.n.floor = n; return out;
  }
  function buildW(prev) {
    const cm = cellMood(); if (!cm) return prev; const N = MW * MH, out = prev ? prev.slice() : new Array(N).fill(null); let n = 0;
    for (let i = 0; i < N; i++) {
      const m = cm.wl[i]; if (!m) continue;
      const e = (prev && prev[i]) || (typeof WALLDEFS !== 'undefined' && WALLDEFS[WT[i]]); if (!e || !e.base || !e.base.d || e.m56) continue;
      let byE = WE.get(e); if (!byE) { byE = {}; WE.set(e, byE); }
      let o = byE[m]; if (!o) { o = Object.assign({}, e); o.base = matTex(e.base, m, MOODS[m].ws); o.m56 = m;
        if (e.tall && e.tall.rep && e.tall.t && e.tall.t.d) { o.tall = Object.assign({}, e.tall); o.tall.t = matTex(e.tall.t, m, MOODS[m].ws * 0.85); }   // tiled skull / bone columns take the mood; one-off focal pieces keep their own colours
        byE[m] = o; }
      out[i] = o; n++;
    }
    M.n.wall = n; return out;
  }
  const WE = new Map();
  function wrapProp(name, build, sigOf) {
    const desc = Object.getOwnPropertyDescriptor(M34V, name) || { value: null, writable: true };
    let raw = desc.value === undefined ? null : desc.value; const pg = desc.get, ps = desc.set;
    let sig = [], cache = null;
    const get = function () {
        const prev = pg ? pg.call(M34V) : raw;
        if (!M.k.s3 || !ossu()) return prev;
        if (sig[0] !== prev || sig[1] !== SOLID || sig[2] !== LEVEL.rooms || sig[3] !== FT || sig[4] !== FLOORTEX || sig[5] !== (typeof WALLDEFS !== 'undefined' && WALLDEFS)) {
          sig = [prev, SOLID, LEVEL.rooms, FT, FLOORTEX, typeof WALLDEFS !== 'undefined' && WALLDEFS];
          try { cache = build(prev); } catch (e) { fail(name, e); cache = null; }
        }
        return cache || prev;
    };
    Object.defineProperty(M34V, name, { configurable: true, enumerable: true, set(v) { if (ps) ps.call(M34V, v); else raw = v; }, get });
    MINE[name] = get;
  }
  const MINE = {};
  // other layers (m53's wall art) may wrap M34V.w after us; keep the mood layer on top (entries already ours are never re-tinted)
  function keepTop() { if (!M.k.s3 || !M.hooks.mat) return; for (const [nm, b] of [['f', buildF], ['w', buildW]]) { const d = Object.getOwnPropertyDescriptor(M34V, nm); if (!d || d.get !== MINE[nm]) { wrapProp(nm, b); M.n.rewrap = (M.n.rewrap || 0) + 1; } } }
  M.keepTop = keepTop;
  function hookMat() {
    if (!M.k.s3) return true;
    if (typeof M34V === 'undefined') return false;
    if (!(window.M54 && M54.hooks && (M54.hooks.floorProp || !M54.k.floor))) return false;   // stack on top of the m54 floor runner
    if (!(window.M53 ? true : true)) return false;
    wrapProp('f', buildF); wrapProp('w', buildW); return true;
  }

  // (c) room grade. The ossuary colour grade (a global 64^3 LUT) crushes green to ~10% and turns any grey magenta, so no tint survives it.
  // Inside a mood room only, postFX uses a mood LUT: the stage grade's own brightness per colour, with the hue pulled toward the
  // input colour + the mood tint. It eases in/out over ~0.4 s in 4 steps (LUTs built ahead, one per frame). Outside mood rooms
  // (and in ember rooms) postFX gets the exact stage LUT. ?m56grade=0 -> no room grade (lighting + materials only).
  const GR = { f: 0, base: null, cache: new Map(), q: [], cur: null };
  M.GR = GR;
  function moodLUT(base, mood, lev) {
    const mo = MOODS[mood], li = mo.li, ll = 0.3 * li[0] + 0.59 * li[1] + 0.11 * li[2], tr = li[0] / ll, tg = li[1] / ll, tb = li[2] / ll;
    const O = new Uint32Array(base.length), S = 0.82 * lev;
    for (let r6 = 0; r6 < 64; r6++) for (let g6 = 0; g6 < 64; g6++) for (let b6 = 0; b6 < 64; b6++) {
      const i = (r6 << 12) | (g6 << 6) | b6, p = base[i];
      const r0 = p & 255, g0 = (p >> 8) & 255, b0 = (p >> 16) & 255, lo = 0.3 * r0 + 0.59 * g0 + 0.11 * b0;
      const ir = r6 * 4 + 2, ig = g6 * 4 + 2, ib = b6 * 4 + 2, li0 = 0.3 * ir + 0.59 * ig + 0.11 * ib + 1;
      let cr = ir / li0, cg = ig / li0, cb = ib / li0;              // input chroma (lum-normalised), a little more vivid
      cr = 1 + (cr - 1) * 1.3; cg = 1 + (cg - 1) * 1.3; cb = 1 + (cb - 1) * 1.3;
      cr = cr * 0.42 + tr * 0.58; cg = cg * 0.42 + tg * 0.58; cb = cb * 0.42 + tb * 0.58;
      const lk = lo * (1.07 - 0.07 * lo / 255); let R = lk * cr, G = lk * cg, B = lk * cb; const mx = Math.max(R, G, B); if (mx > 255) { const k = 255 / mx; R *= k; G *= k; B *= k; }
      O[i] = (p & 0xff000000) | (Math.max(0, (b0 + (B - b0) * S) | 0) << 16) | (Math.max(0, (g0 + (G - g0) * S) | 0) << 8) | Math.max(0, (r0 + (R - r0) * S) | 0);
    }
    return O;
  }
  const LEVS = [0.25, 0.5, 0.75, 1];
  function moodAt(x, y) { const ml = moods(); if (!ml) return null; for (const o of ml) { const r = o.r; if (x >= r.x0 - 0.3 && x <= r.x1 + 1.3 && y >= r.y0 - 0.3 && y <= r.y1 + 1.3) return o.m; } return null; }
  let lastT = 0;
  function gradeTick() {
    if (!M.k.grade || typeof FX === 'undefined' || !FX.lut) return null;
    if (!ossu() || G.state !== 'play') { GR.f = 0; GR.cur = null; return null; }
    const base = FX.lut; if (GR.base !== base) { GR.base = base; GR.cache.clear(); GR.q = []; const ml = moods() || []; const seen = new Set(); for (const o of ml) if (!seen.has(o.m)) { seen.add(o.m); for (const l of LEVS) GR.q.push([o.m, l]); } if (!seen.has('ash') && window.M61PRE && M61PRE.s3hall && M61PRE.s3hall()) for (const l of LEVS) GR.q.push(['ash', l]); }
    if (GR.q.length) { const [m, l] = GR.q.shift(); const k = m + l; if (!GR.cache.has(k)) { const t0 = performance.now(); GR.cache.set(k, moodLUT(base, m, l)); GR.ms = +(performance.now() - t0).toFixed(1); M.n.lut = (M.n.lut || 0) + 1; } }
    const now = performance.now(), dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;
    const m = moodAt(P.x, P.y) || ((window.M61PRE && M61PRE.s3hall && M61PRE.s3hall()) ? 'ash' : null);   // m61b: halls on alt-palette seeds
    if (m) { if (GR.cur !== m) { if (GR.f > 0 && GR.cur) GR.f = Math.max(0, GR.f - dt * 2.5); else GR.cur = m; } else GR.f = Math.min(1, GR.f + dt * 2.5); }
    else GR.f = Math.max(0, GR.f - dt * 2.5);
    if (!GR.cur || GR.f <= 0.01) return null;
    let lv = LEVS[Math.min(3, Math.max(0, Math.round(GR.f * 4) - 1))]; if (GR.f < 0.125) return null;
    if (GR.cur === 'ash' && !moodAt(P.x, P.y)) lv = Math.min(lv, 0.5);   // m61b: halls get the ash palette at half strength
    return GR.cache.get(GR.cur + lv) || null;
  }
  M.warmGrade = function () {
    if (!M.k.grade || typeof FX === 'undefined' || !FX.lut || !ossu()) return;
    const base = FX.lut;
    if (GR.base !== base) { GR.base = base; GR.cache.clear(); GR.q = []; const ml = moods() || []; const seen = new Set(); for (const o of ml) if (!seen.has(o.m)) { seen.add(o.m); for (const l of LEVS) GR.q.push([o.m, l]); } if (!seen.has('ash') && window.M61PRE && M61PRE.s3hall && M61PRE.s3hall()) for (const l of LEVS) GR.q.push(['ash', l]); }
    while (GR.q.length) { const [m, l] = GR.q.shift(); const k = m + l; if (!GR.cache.has(k)) { GR.cache.set(k, moodLUT(base, m, l)); M.n.lut = (M.n.lut || 0) + 1; } }
  };
  function hookGrade() {
    if (!M.k.grade) return true;
    if (typeof postFX !== 'function') return false; if (postFX._m56) return true;
    const _p = postFX;
    const w = function () {
      let L = null; try { L = gradeTick(); } catch (e) { fail('grade', e); M.k.grade = false; }
      if (!L) return _p.apply(this, arguments);
      const keep = FX.lut; FX.lut = L; M.n.graded = (M.n.graded || 0) + 1;
      try { return _p.apply(this, arguments); } finally { if (FX.lut === L) FX.lut = keep; }
    };
    for (const k of Object.keys(_p)) try { w[k] = _p[k]; } catch (e) { } w._m56 = 1; postFX = w; return true;
  }
  M.todo = [['perf', hookPerf], ['lm', hookLM56], ['mat', hookMat], ['grade', hookGrade]];
  const tick = () => { for (const [k, f] of M.todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  M.tick = tick;
  if (M.k.s3) setInterval(() => { try { keepTop(); } catch (e) { fail('top', e); } }, 1000);
  tick(); let tries = 0; const iv = setInterval(() => { tick(); if (++tries > 80 || M.todo.every(([k]) => M.hooks[k])) clearInterval(iv); }, 80);
})();
