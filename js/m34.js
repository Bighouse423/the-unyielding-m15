// ===== m34: LIGHTING + ART PASS ("YEAH MAN, DO IT ALL BUT KEEP A CURRENT COPY SO WE CAN GO BACK IF WE DONT LIKE IT", Nov 30 ET) =====
// Rollback: the m33 pin be55ce86637f94aea94b63c25f29b4f07d383ef1 stays live; ?m34=0 turns every m34 item off in this build.
// Kill switches (each item):
//   ?m34light=0  fire light: torches / candelabras / braziers cast stronger, flickering pools; the space between them is darker
//   ?m34flash=0  muzzle + spell flashes: pistol, crossbow, specials, sky bolts and enemy fire light the walls and floor
//   ?m34mood=0   a colour mood per stage (cold blue crypt, blood ossuary, moonlit courtyard, sickly green necropolis, hellforge...)
//   ?m34eyes=0   enemy eyes glow in the dark (brighter the darker it is, hidden behind walls)
//   ?m34tex=0    wall + floor variants: weathered, bloodied, carved and stained-glass walls, stone trim where floors meet walls
//   ?m34props=0  gargoyles, hanging chains, coffins, hanging cages (cosmetic, no collision, kept off paths/doors/pickups/signs)
//   ?m34gore=0   bigger blood pools on kills, and burned / crumbled foes leave remains that linger
//   ?m34show=0   one gothic showpiece room per stage before the boss (carpet, banners, stained glass, candelabras; cosmetic only)
// Quality: on Low quality, or if a frame runs long for a while, eyes / moving lights / far props scale back (M34.q).
// Never touched: hand poses, weapon pixels, bosses, vials, damage, enemy counts, collision, music.
(function () {
  const Q = location.search;
  const off = /[?&]m34=0/.test(Q);
  const k = n => !off && !new RegExp('[?&]m34' + n + '=0').test(Q);
  const M = window.M34 = { on: !off, k: { light: k('light'), flash: k('flash'), mood: k('mood'), eyes: k('eyes'), tex: k('tex'), props: k('props'), gore: k('gore'), show: k('show') }, n: {}, err: [], q: 2, ms: 0, own: 0, acc: 0 };
  const T0 = () => performance.now(), OWN = t0 => { M.acc += performance.now() - t0; };
  if (off) return;
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };
  const copy = (a, b) => { try { for (const x of Object.keys(a)) b[x] = a[x]; } catch (e) { } return b; };
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && G.state !== 'title';
  const onSide = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const thKey = () => { try { return RUN.cfg.theme; } catch (e) { return 'nave'; } };
  const lowQ = () => !!(window.OPT && OPT.S && OPT.S.quality === 'low');
  const clamp8 = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  const pk = (r, g, b, a) => (((a === undefined ? 255 : a) << 24) | (clamp8(b) << 16) | (clamp8(g) << 8) | clamp8(r)) >>> 0;
  const RR = p => p & 255, GG = p => (p >> 8) & 255, BB = p => (p >> 16) & 255, AA = p => p >>> 24;
  // own seeded PRNG (never touches Math.random, so seeded layouts stay identical)
  const rng = s => { s = (s >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
  const lvlSeed = () => { try { return hash((RUN.seed | 0) + 7, (RUN.stage | 0) * 131 + (M20 && M20.FL && M20.FL.cur ? String(M20.FL.cur).length * 977 + String(M20.FL.cur).charCodeAt(1) : 0)); } catch (e) { return 1; } };

  // ---------- 3) MOOD: per-stage colour (haze, shadow ambient, grade). Fire stays warm, so pools of torchlight pop. ----------
  const MOOD = {
    nave:       { haze: [150, 74, 170], amb: [1.0, 0.92, 1.06], sh: [0.05, 0.0, 0.13], hi: [0.10, 0.05, -0.01] },
    crypt:      { haze: [52, 96, 150], amb: [0.80, 0.94, 1.22], sh: [-0.01, 0.03, 0.17], hi: [0.02, 0.04, 0.07] },
    ossuary:    { haze: [134, 24, 58], amb: [1.14, 0.82, 0.92], sh: [0.13, -0.03, 0.04], hi: [0.07, 0.0, -0.02] },
    courtyard:  { haze: [78, 92, 168], amb: [0.86, 0.94, 1.22], sh: [-0.01, 0.02, 0.16], hi: [0.07, 0.07, 0.09] },
    belfry:     { haze: [104, 78, 128], amb: [0.98, 0.92, 1.08], sh: [0.03, 0.04, 0.11], hi: [0.08, 0.05, 0.0] },
    arena:      { haze: [160, 62, 36], amb: [1.18, 0.88, 0.76], sh: [0.11, 0.02, -0.03], hi: [0.11, 0.05, -0.04] },
    necropolis: { haze: [64, 132, 64], amb: [0.84, 1.18, 0.86], sh: [0.01, 0.09, 0.02], hi: [0.04, 0.08, -0.03] },
    kennels:    { haze: [178, 52, 18], amb: [1.24, 0.82, 0.64], sh: [0.15, 0.02, -0.04], hi: [0.13, 0.05, -0.05] },
    cathedral:  { haze: [58, 92, 146], amb: [0.88, 0.98, 1.18], sh: [-0.01, 0.04, 0.13], hi: [0.13, 0.09, 0.0] },
    throne:     { haze: [76, 40, 136], amb: [0.92, 0.94, 1.16], sh: [0.04, 0.07, 0.15], hi: [0.02, 0.09, 0.04] },
    abyss:      { haze: [42, 20, 116], amb: [0.92, 0.86, 1.22], sh: [0.04, -0.02, 0.18], hi: [0.04, 0.0, 0.06] },
  };
  M.MOOD = MOOD;
  if (M.k.mood) poll(() => {
    if (typeof THEMES === 'undefined') return false;
    for (const key in MOOD) {
      const th = THEMES[key], m = MOOD[key]; if (!th) continue;
      th.m34raw = { haze: th.haze && th.haze.slice(), ambient: th.ambient && th.ambient.slice(), grade: th.grade };
      th.haze = m.haze.slice();
      const a0 = th.ambient || (key === 'nave' ? [0.6, 0.5, 0.74] : [0.34, 0.4, 0.36]);
      const l0 = (a0[0] + a0[1] + a0[2]) / 3; const t = [0, 1, 2].map(i => l0 * m.amb[i]);
      th.ambient = t.map((v, i) => +(a0[i] * 0.35 + v * 0.65).toFixed(3));
      const g0 = th.grade || {};
      th.grade = Object.assign({}, g0, { sh: m.sh, hi: m.hi });
      inc('mood_' + key);
    }
    return true;
  }, 100, 50);

  // ---------- 1) FIRE LIGHT: brighter flickering pools, darker between ----------
  const isFire = L => !!L.flicker || (L.c && L.c[0] > 0.75 && L.c[0] >= L.c[1] && L.c[0] >= L.c[2] && L.c[1] > 0.25 && L.c[1] < 0.9);
  if (M.k.light) poll(() => {
    if (typeof buildLightmap !== 'function') return false;
    const _bl = buildLightmap;
    buildLightmap = function (lights, amb) {
      try {
        if (inRun() && Array.isArray(lights) && amb && amb.length >= 3) {
          const und = !!(window.M29 && typeof M29.under === 'function' && M29.under());
          const D = und ? 0.86 : 0.68;   // underground stays readable (his "a little brighter" ask, m29)
          amb = [amb[0] * D, amb[1] * D, amb[2] * D];
          lights = lights.map(L => (L && isFire(L)) ? Object.assign({}, L, { i: (L.i || 1) * 1.4, r: (L.r || 3) * 1.14, flicker: true }) : L);
          inc('lm');
        }
      } catch (e) { fail('light', e); }
      return _bl.call(this, lights, amb);
    }; copy(_bl, buildLightmap);
    return true;
  }, 300, 100);

  // ---------- 2) FLASHES (through m11's one-frame light queue) ----------
  const L11 = (x, y, r, c, i, life) => { try { const fk = (window.OPT && OPT.flashK) ? OPT.flashK() : 1; if (!(fk > 0)) return; if (window.M11 && typeof M11.light === 'function') { M11.light(x, y, r, c, i * fk, life); inc('fl'); } } catch (e) { } };   // honours SETTINGS > SCREEN FLASHES (off = none, low = 40%)
  if (M.k.flash) {
    poll(() => {
      if (typeof firePistol !== 'function' || typeof fireCrossbow !== 'function' || typeof addBolt !== 'function') return false;
      const _fp = firePistol;
      firePistol = function () {
        const had = !!P.pistol, m0 = P.mana; const r = _fp.apply(this, arguments);
        try { if (!had && P.pistol && P.mana < m0) { L11(P.x + Math.cos(P.ang) * 0.7, P.y + Math.sin(P.ang) * 0.7, 5.5, [1.0, 0.84, 0.48], 1.8, 0.11); const fx = P.x + Math.cos(P.ang) * 2.6, fy = P.y + Math.sin(P.ang) * 2.6; if (!SOLID[(fy | 0) * MW + (fx | 0)]) L11(fx, fy, 4.0, [1.0, 0.8, 0.45], 0.9, 0.09); } } catch (e) { fail('pistol', e); }
        return r;
      }; copy(_fp, firePistol);
      const _fc = fireCrossbow;
      fireCrossbow = function () {
        const n0 = typeof BOLTS !== 'undefined' ? BOLTS.length : 0; const r = _fc.apply(this, arguments);
        try { if (typeof BOLTS !== 'undefined' && BOLTS.length > n0) L11(P.x + Math.cos(P.ang) * 0.7, P.y + Math.sin(P.ang) * 0.7, 4.0, [0.95, 0.8, 0.55], 1.0, 0.08); } catch (e) { fail('xbow', e); }
        return r;
      }; copy(_fc, fireCrossbow);
      const _ab = addBolt;
      addBolt = function (x0, y0, z0, x1, y1, z1, col) {
        const r = _ab.apply(this, arguments);
        try { const c = Array.isArray(col) ? col.map(v => v > 1 ? v / 255 : v) : [0.75, 0.85, 1.0]; if (Math.abs(x1 - P.x) + Math.abs(y1 - P.y) < 20) L11(x1, y1, 4.8, c, 1.4, 0.16); } catch (e) { fail('bolt', e); }
        return r;
      }; copy(_ab, addBolt);
      return true;
    }, 300, 100);
    // moving lights: specials in flight (m22c pool) + enemy fire / wisps / blood waves. Life 0.02 = drawn for one frame, renewed each tick.
    const SPC = { fire: [1, 0.5, 0.15], frost: [0.45, 0.8, 1], holy: [1, 0.9, 0.6], void: [0.7, 0.3, 1], blood: [1, 0.15, 0.25], storm: [0.6, 0.75, 1] };
    const spcCol = p => { if (Array.isArray(p.col)) return p.col.map(v => v > 1 ? v / 255 : v); const kk = String(p.key || p.kind || ''); for (const n in SPC) if (kk.indexOf(n) >= 0) return SPC[n]; return /void|rift/.test(kk) ? SPC.void : /trident|tide|net|wave/.test(kk) ? [0.4, 0.8, 1] : /forge|hammer|axe|comet|censer/.test(kk) ? SPC.fire : SPC.holy; };
    poll(() => {
      if (!(window.M9 && M9.on)) return false;
      M9.on('tick', () => {
        try {
          if (!inRun() || G.state !== 'play' || !(window.M11 && M11.light)) return;
          const cap = M.q >= 2 ? 6 : M.q === 1 ? 3 : 1; let n = 0;
          const pool = window.M22C && M22C.pool;
          if (pool) for (const p of pool) { if (!p.on || n >= cap || !(p.x > 0)) continue; if (Math.abs(p.x - P.x) + Math.abs(p.y - P.y) > 16) continue; n++; L11(p.x, p.y, p.kind === 'beam' ? 3.2 : 2.6, spcCol(p), 0.55, 0.02); }
          for (const p of G.projectiles) {
            if (n >= cap) break; if (p.dead || !(p.life > 0)) continue; if (Math.abs(p.x - P.x) + Math.abs(p.y - P.y) > 14) continue;
            const c = p.type === 'fireball' ? (p.spr ? [0.75, 0.45, 1.0] : [1.0, 0.45, 0.12]) : p.type === 'wisp' ? [0.4, 1.0, 0.8] : p.type === 'bloodwave' ? (p.m57g ? [1.0, 0.8, 0.35] : [1.0, 0.15, 0.25]) : null;
            if (!c) continue; n++; L11(p.x, p.y, 2.4, c, 0.5, 0.02);
          }
        } catch (e) { fail('mov', e); }
      });
      return true;
    }, 300, 100);
  }

  // ---------- 4) EYES: small bright pairs in each foe's head become glowing eyes in the dark ----------
  const EYE = {};
  function findEyes(name) {
    if (EYE[name] !== undefined) return EYE[name];
    const t = Engine.tex[name]; if (!t || !t.d) return (EYE[name] = null);
    const w = t.w, h = t.h, d = t.d;
    let top = -1; for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (AA(d[y * w + x]) > 100) { top = y; break; }
    let bot = top; for (let y = h - 1; y > top; y--) { let f = false; for (let x = 0; x < w; x++) if (AA(d[y * w + x]) > 100) { f = true; break; } if (f) { bot = y; break; } }
    if (top < 0) return (EYE[name] = null);
    const yMax = top + Math.max(6, ((bot - top) * 0.42) | 0);
    const cand = new Uint8Array(w * h);
    for (let y = top; y <= yMax; y++) for (let x = 0; x < w; x++) {
      const p = d[y * w + x], a = AA(p); if (a < 200) continue;
      const r = RR(p), g = GG(p), b = BB(p), mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx >= 165 && (mx - mn) / mx >= 0.42 && (a === 250 || (r > 180 && g < 110 && b < 120) || (r > 200 && g > 160 && b < 100) || (g > 175 && r < 140) || (b > 190 && g > 150 && r < 150))) cand[y * w + x] = 1;
    }
    const comps = [], seen = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (!cand[i] || seen[i]) continue;
      const st = [i]; seen[i] = 1; let n = 0, sx = 0, sy = 0, cr = 0, cg = 0, cb = 0;
      while (st.length) { const j = st.pop(); const x = j % w, y = (j / w) | 0; n++; sx += x; sy += y; const p = d[j]; cr += RR(p); cg += GG(p); cb += BB(p);
        for (const o of [-1, 1, -w, w]) { const q = j + o; if (q < 0 || q >= w * h || seen[q] || !cand[q]) continue; if ((o === 1 || o === -1) && ((q / w) | 0) !== y) continue; seen[q] = 1; st.push(q); } }
      if (n <= 14) comps.push({ x: sx / n, y: sy / n, n, c: [cr / n, cg / n, cb / n] });
    }
    let best = null;
    for (let a = 0; a < comps.length; a++) for (let b = a + 1; b < comps.length; b++) {
      const A = comps[a], B = comps[b], dy = Math.abs(A.y - B.y), dx = Math.abs(A.x - B.x);
      if (dy > Math.max(2.5, h * 0.025) || dx < 2 || dx > w * 0.3) continue;
      const sc = (A.y + B.y) / 2 + dy * 4 + Math.abs(A.n - B.n);
      if (!best || sc < best.sc) best = { sc, e: [A, B] };
    }
    let out = best ? best.e : (comps.length && comps.length <= 2 && comps[0].y < top + (bot - top) * 0.3 ? [comps[0]] : null);
    if (out) out = out.map(o => { const mx = Math.max(o.c[0], o.c[1], o.c[2], 1); return { u: (o.x + 0.5) / w, v: (o.y + 0.5) / h, c: o.c.map(v => v / mx), n: o.n }; });
    EYE[name] = out; inc(out ? 'eyeTex' : 'eyeNone'); return out;
  }
  M.findEyes = findEyes; M.EYE = EYE;
  const _lt = [0, 0, 0];
  function drawEyes(cam, S) {
    if (typeof PIX === 'undefined' || !PIX) return;
    const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), hor = EH / 2 + cam.pitch;
    let n = 0; const cap = M.q >= 2 ? 24 : M.q === 1 ? 10 : 4;
    for (const s of S) {
      if (!s.ent || n >= cap || (s.flash || 0) > 0.5 || (s.alpha !== undefined && s.alpha < 0.5)) continue;
      const ey = findEyes(s.tex); if (!ey) continue;
      const rx = s.x - cam.x, ry = s.y - cam.y, depth = rx * dx + ry * dy; if (depth < 0.4 || depth > 22) continue;
      lightAt(s.x, s.y, _lt); const lum = (_lt[0] + _lt[1] + _lt[2]) / 3;
      const g = Math.max(0, Math.min(1, (1.05 - lum) / 0.65)); if (g < 0.08) continue;
      const lat = -rx * dy + ry * dx, sc = EP / (depth < 1.05 ? 1.05 : depth), sw = s.w * sc, sh = s.h * sc, cx = EW / 2 + lat * sc, yTop = hor - (s.z + s.h - cam.eye) * sc;
      const sub = s.sub || [0, 0, 1, 1]; n++;
      for (const e of ey) {
        if (e.u < sub[0] || e.u > sub[2] || e.v < sub[1] || e.v > sub[3]) continue;
        let u = (e.u - sub[0]) / (sub[2] - sub[0]), v = (e.v - sub[1]) / (sub[3] - sub[1]); if (s.flip) u = 1 - u;
        const shift = (s.skew || 0) * (1 - v), rs = 1 + (s.lean || 0) * (1 - v);
        const px = cx + sw * rs * (u - 0.5 + shift), py = yTop + v * sh;
        const ix = px | 0, iy = py | 0; if (ix < 1 || iy < 1 || ix >= EW - 1 || iy >= EH - 1) continue;
        if (ZB[iy * EW + ix] < depth - 0.35) continue;   // behind a wall / nearer thing
        const rad = Math.max(1.2, Math.min(3.2 * RK, sw * 0.028 * Math.sqrt(e.n))), a = 0.85 * g * (s.alpha === undefined ? 1 : s.alpha);
        const cr = 255 * e.c[0], cg = 255 * e.c[1], cb = 255 * e.c[2], R2 = Math.ceil(rad * 1.9);
        for (let yy = -R2; yy <= R2; yy++) for (let xx = -R2; xx <= R2; xx++) {
          const X = ix + xx, Y = iy + yy; if (X < 0 || Y < 0 || X >= EW || Y >= EH) continue;
          const dd = Math.hypot(xx, yy) / rad; if (dd > 1.9) continue;
          const i = Y * EW + X; if (ZB[i] < depth - 0.35) continue;
          const f = (dd < 0.55 ? 1.25 : Math.exp(-(dd - 0.55) * 2.4)) * a; const q = PIX[i];
          PIX[i] = 0xff000000 | (clamp8(BB(q) + cb * f) << 16) | (clamp8(GG(q) + cg * f) << 8) | clamp8(RR(q) + cr * f);
        }
        inc('eyeDraw');
      }
    }
  }

  // ---------- pixel-art kit: part masks drawn with canvas paths, shaded per part with a 4-tone ramp (light from top-left) ----------
  function mask(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const P_ = id => { x.fillStyle = 'rgb(' + id + ',0,0)'; x.strokeStyle = x.fillStyle; };
    draw(x, P_); const im = x.getImageData(0, 0, w, h).data, id = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) if (im[i * 4 + 3] >= 128) id[i] = im[i * 4];
    return { w, h, id };
  }
  function shade(m, ramps, o) {
    o = o || {}; const { w, h, id } = m, d = new Uint32Array(w * h), R = rng(o.seed || 7);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : id[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = id[y * w + x]; if (!p) continue; const rp = ramps[p]; if (!rp) continue;
      const tl = at(x - 1, y) !== p || at(x, y - 1) !== p, br = at(x + 1, y) !== p || at(x, y + 1) !== p;
      let t = tl && !br ? 3 : br && !tl ? 0 : (((x + y) & 1) && R() < 0.35 ? 1 : 2) - (y > h * 0.7 && R() < 0.4 ? 1 : 0);
      if (rp.flat) t = 2; if (t < 0) t = 0;
      const c = rp[Math.min(rp.length - 1, t)], n = o.noise ? (R() - 0.5) * o.noise : 0;
      d[y * w + x] = pk(c[0] + n, c[1] + n, c[2] + n, rp.em ? 250 : 255);
    }
    if (o.outline !== false) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (id[y * w + x]) continue;
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) d[y * w + x] = pk(18, 10, 24, 251);
    }
    return { w, h, d };
  }
  const STONE = [[54, 50, 64], [82, 78, 94], [112, 108, 126], [150, 146, 166]];
  const STONE2 = [[44, 40, 54], [66, 62, 78], [92, 88, 106], [124, 120, 140]];
  const WOOD = [[42, 24, 18], [66, 40, 28], [92, 58, 38], [124, 84, 54]];
  const IRON = [[36, 36, 44], [64, 64, 76], [104, 104, 120], [158, 158, 176]];
  const BRASS = [[92, 62, 20], [150, 108, 34], [200, 156, 60], [244, 210, 120]];
  const BONE = [[110, 100, 80], [160, 150, 122], [200, 190, 160], [232, 226, 200]];
  const EMRED = Object.assign([[170, 30, 30], [210, 50, 40], [250, 80, 60], [255, 140, 110]], { em: 1, flat: 1 });
  function mkTex(name, t) { Engine.tex[name] = t; return name; }
  let texReady = false;
  function makePropTex() {
    if (texReady) return; texReady = true;
    // gargoyle statue on a plinth (44 x 58)
    mkTex('m34_garg', shade(mask(44, 58, (x, P_) => {
      P_(3); x.beginPath(); x.moveTo(13, 27); x.lineTo(2, 7); x.lineTo(5, 20); x.lineTo(1, 22); x.lineTo(8, 34); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(31, 27); x.lineTo(42, 7); x.lineTo(39, 20); x.lineTo(43, 22); x.lineTo(36, 34); x.closePath(); x.fill();
      P_(2); x.beginPath(); x.ellipse(22, 34, 10, 11, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(22, 19, 7, 6.5, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(16, 15); x.lineTo(12, 4); x.lineTo(19, 13); x.fill(); x.beginPath(); x.moveTo(28, 15); x.lineTo(32, 4); x.lineTo(25, 13); x.fill();
      x.beginPath(); x.moveTo(18, 22); x.lineTo(22, 28); x.lineTo(26, 22); x.fill();
      x.beginPath(); x.ellipse(14, 44, 5, 4, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(30, 44, 5, 4, 0, 0, 7); x.fill();
      P_(1); x.fillRect(3, 46, 38, 12); P_(4); x.fillRect(18, 18, 2, 2); x.fillRect(24, 18, 2, 2);
    }), { 1: STONE2, 2: STONE, 3: STONE2, 4: EMRED }, { seed: 11, noise: 14 }));
    // upright coffin (36 x 80) with a brass cross and iron bands
    mkTex('m34_coffin', shade(mask(36, 80, (x, P_) => {
      P_(1); x.beginPath(); x.moveTo(10, 1); x.lineTo(26, 1); x.lineTo(35, 18); x.lineTo(28, 79); x.lineTo(8, 79); x.lineTo(1, 18); x.closePath(); x.fill();
      P_(3); x.fillRect(4, 30, 28, 3); x.fillRect(7, 62, 22, 3);
      P_(2); x.fillRect(16, 12, 4, 38); x.fillRect(10, 22, 16, 4);
    }), { 1: WOOD, 2: BRASS, 3: IRON }, { seed: 13, noise: 10 }));
    // hanging chain (8 x 96)
    mkTex('m34_chain', shade(mask(8, 96, (x, P_) => {
      P_(1); x.lineWidth = 1.6;
      for (let y = 3; y < 94; y += 8) { x.beginPath(); x.ellipse(4, y, 2.6, 3.6, 0, 0, 7); x.stroke(); x.fillRect(3, y + 3, 2, 3); }
    }), { 1: IRON }, { seed: 17 }));
    // hanging cage with a skeleton (34 x 60)
    mkTex('m34_cage', shade(mask(34, 60, (x, P_) => {
      P_(2); x.beginPath(); x.ellipse(17, 25, 4.5, 4, 0, 0, 7); x.fill(); x.fillRect(15, 29, 4, 3); x.fillRect(11, 33, 12, 2); x.fillRect(12, 37, 10, 2); x.fillRect(13, 41, 8, 2); x.fillRect(16, 32, 2, 14);
      x.fillRect(9, 46, 3, 8); x.fillRect(21, 46, 3, 8);
      P_(1); x.lineWidth = 1.5; x.beginPath(); x.ellipse(17, 16, 15, 7, 0, Math.PI, 0); x.stroke();
      for (let bx = 3; bx <= 31; bx += 7) x.fillRect(bx, 15, 2, 42);
      x.fillRect(2, 15, 30, 2); x.fillRect(2, 36, 30, 2); x.fillRect(2, 55, 30, 3); x.fillRect(16, 2, 2, 8); x.beginPath(); x.ellipse(17, 3, 3, 2.5, 0, 0, 7); x.stroke();
    }), { 1: IRON, 2: BONE }, { seed: 19 }));
    inc('propTex');
  }
  // ---------- 5) wall / floor variants (64 x 64 textures, same palette + pixel size as the stage) ----------
  const VAR = new WeakMap(), TRIM = new WeakMap();
  const scaleP = (p, k, add) => pk(RR(p) * k + (add ? add[0] : 0), GG(p) * k + (add ? add[1] : 0), BB(p) * k + (add ? add[2] : 0), AA(p) === 250 ? 250 : 255);
  const mixP = (p, c, a) => pk(RR(p) + (c[0] - RR(p)) * a, GG(p) + (c[1] - GG(p)) * a, BB(p) + (c[2] - BB(p)) * a, 255);
  const VD = new WeakMap();
  // variant def for any wall def: plain defs use the variant object; tall defs keep their upper part
  function vd(def, k, th) {
    const V = wallVariants(def.base, th); if (!def.tall) return V[k];
    let c = VD.get(def); if (!c) { c = {}; VD.set(def, c); }
    return c[k] || (c[k] = Object.assign({}, def, { base: V[k].base }));
  }
  function wallVariants(base, th) {
    let V = VAR.get(base); if (V) return V; V = {};
    const src = base.d, R = rng(hash(src[100] | 0, src[2000] | 0) + 3), cp = () => ({ w: 64, h: 64, d: new Uint32Array(src) });
    // weathered: hairline cracks with a lit lip, grime toward the foot
    { const t = cp(), d = t.d;
      for (let c = 0; c < 3; c++) { let x = 8 + R() * 48, y = 2 + R() * 24; const len = 14 + R() * 22;
        for (let s = 0; s < len; s++) { const xi = x | 0, yi = y | 0; if (xi < 1 || xi > 62 || yi > 62) break; d[yi * 64 + xi] = scaleP(d[yi * 64 + xi], 0.42); d[yi * 64 + xi + 1] = scaleP(d[yi * 64 + xi + 1], 1.18); y += 1; x += (R() - 0.5) * 1.6; if (R() < 0.08) { let bx = x, by = y; for (let b = 0; b < 6; b++) { bx += R() < 0.5 ? -1 : 1; by += 1; const q = (by | 0) * 64 + (bx | 0); if (q > 0 && q < 4096) d[q] = scaleP(d[q], 0.5); } } } }
      for (let y = 50; y < 64; y++) for (let x = 0; x < 64; x++) { const k = 1 - (y - 50) / 14 * 0.28; const i = y * 64 + x; d[i] = /crypt|necro|ossu/.test(th) && R() < 0.08 ? mixP(d[i], [46, 74, 40], 0.5) : scaleP(d[i], k); }
      V.weathered = { base: t }; }
    // bloodied: a splash and a few drips
    { const t = cp(), d = t.d; const bx = 14 + R() * 36, by = 10 + R() * 18, br = 3 + R() * 3;
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const dd = Math.hypot(x - bx, (y - by) * 1.2) / br; if (dd < 1 + (R() - 0.5) * 0.5) { const i = y * 64 + x; d[i] = mixP(d[i], dd < 0.55 ? [70, 2, 8] : [118, 6, 16], 0.82); } else if (dd < 2.4 && R() < 0.06) { const i = y * 64 + x; d[i] = mixP(d[i], [110, 6, 14], 0.7); } }
      for (let k2 = 0; k2 < 4; k2++) { const x = (bx + (R() - 0.5) * br * 1.6) | 0, len = 10 + R() * 30, wdt = R() < 0.4 ? 2 : 1; for (let y = by | 0; y < Math.min(63, by + len); y++) for (let w2 = 0; w2 < wdt; w2++) { const i = y * 64 + Math.min(63, x + w2); d[i] = mixP(d[i], [104, 4, 12], 0.78 * (1 - (y - by) / (len + 6))); } }
      V.bloody = { base: t }; }
    // carved: a deep lancet niche (dark recess, lit sill and right edge) holding a raised stone cross
    { const t = cp(), d = t.d;
      const inside = (x, y) => x >= 20 && x <= 43 && y >= 6 && y <= 57 && (y >= 19 || Math.abs(x - 31.5) <= (y - 6) * 0.92 + 0.5);
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = y * 64 + x;
        if (!inside(x, y)) { if (inside(x - 1, y) || inside(x, y - 1)) d[i] = scaleP(d[i], 1.22); else if (inside(x + 1, y) || inside(x, y + 1)) d[i] = scaleP(d[i], 0.5); continue; }
        const dl = Math.min(x - 20, y - 6 < 13 ? 99 : 99), sh = 0.34 + 0.22 * Math.min(1, (x - 20) / 14) + 0.12 * Math.min(1, (y - 6) / 40);
        const edgeTL = !inside(x - 1, y) || !inside(x, y - 1) || !inside(x - 2, y), edgeBR = !inside(x + 1, y);
        d[i] = scaleP(d[i], edgeTL ? 0.2 : edgeBR ? 0.95 : sh); }
      for (let x = 19; x <= 44; x++) { d[57 * 64 + x] = scaleP(d[57 * 64 + x], 1.5); d[58 * 64 + x] = scaleP(d[58 * 64 + x], 1.15); d[59 * 64 + x] = scaleP(d[59 * 64 + x], 0.45); }
      const cross = (x, y) => (x >= 30 && x <= 33 && y >= 20 && y <= 52) || (x >= 24 && x <= 39 && y >= 28 && y <= 31);
      let ar = 0, ag = 0, ab = 0; for (let k = 0; k < 4096; k += 7) { const v = src[k]; ar += v & 255; ag += (v >> 8) & 255; ab += (v >> 16) & 255; } const nS = Math.ceil(4096 / 7), st = pk(ar / nS * 1.15, ag / nS * 1.15, ab / nS * 1.15);
      for (let y = 18; y < 55; y++) for (let x = 22; x < 42; x++) { const i = y * 64 + x;
        if (cross(x, y)) d[i] = scaleP(st, (!cross(x - 1, y) || !cross(x, y - 1)) ? 1.3 : (!cross(x + 1, y) || !cross(x, y + 1)) ? 0.62 : 0.98);
        else if (cross(x - 1, y - 1) || cross(x - 2, y - 1)) d[i] = scaleP(d[i], 0.55); }   // cast shadow down-right
      V.carved = { base: t }; }
    // stained glass lancet: leaded diamond quarries, a coloured border band and a rose medallion (alpha 250 = emissive glass path)
    { const t = cp(), d = t.d; const cool = /necro|crypt/.test(th);
      const Q = cool ? [[70, 150, 120], [90, 170, 140]] : [[70, 110, 190], [96, 136, 210]], BR = [[170, 24, 38], [210, 160, 46]], MD = [[180, 28, 44], [226, 176, 60], [60, 40, 150]];
      const inside = (x, y) => x >= 21 && x <= 42 && y >= 5 && y <= 58 && (y >= 19 || Math.abs(x - 31.5) <= (y - 5) * 0.78);
      const lead = pk(24, 18, 26);
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = y * 64 + x;
        if (!inside(x, y)) { if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1)) d[i] = pk(40, 34, 42); else if (inside(x + 2, y) || inside(x - 2, y) || inside(x, y - 2)) d[i] = scaleP(d[i], 1.2); continue; }
        const inB = inside(x - 3, y) && inside(x + 3, y) && inside(x, y - 3) && inside(x, y + 3);
        const mr = Math.hypot(x - 31.5, y - 31.5); let c;
        if (!inB) { const k = ((y / 5) | 0) % 2; if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || (inside(x - 2, y) && !inside(x - 3, y)) || (inside(x + 2, y) && !inside(x + 3, y)) || y % 5 === 0) { d[i] = lead; continue; } c = BR[k]; }
        else if (mr < 8.5) { if (Math.abs(mr - 8) < 0.7 || Math.abs(mr - 4) < 0.6) { d[i] = lead; continue; }
          if (mr < 4) c = MD[1]; else { const a = (Math.atan2(y - 31.5, x - 31.5) + 3.1416) / 6.2832 * 8; if (Math.abs(a - Math.round(a)) < 0.09) { d[i] = lead; continue; } c = (Math.floor(a) % 2) ? MD[0] : MD[2]; } }
        else { const u = (x + y) % 7, v = (x - y + 70) % 7; if (u === 0 || v === 0) { d[i] = lead; continue; } c = Q[((((x + y) / 7) | 0) + (((x - y + 70) / 7) | 0)) % 2]; }
        const sp = (((x * 7 + y * 13) % 11) / 11) * 22 - 11 + (y < 30 ? 10 : 0);
        d[i] = pk(c[0] + sp, c[1] + sp, c[2] + sp, 250); }
      V.glass = { base: t }; }
    // banner (showpiece walls): cloth + gold trim + sigil, rod on top
    { const t = cp(), d = t.d; const CL = /necro|witch/.test(th) ? [30, 96, 52] : /crypt|courtyard|cathedral/.test(th) ? [34, 50, 128] : /throne|abyss|belfry/.test(th) ? [84, 30, 120] : [138, 16, 30];
      const inC = (x, y) => x >= 20 && x <= 43 && y >= 6 && (y <= 52 || (y <= 60 && Math.abs(x - 31.5) > (y - 52) * 1.4));
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = y * 64 + x;
        if (y >= 3 && y <= 5 && x >= 16 && x <= 47) { d[i] = pk(...BRASS[y === 3 ? 3 : y === 4 ? 2 : 1]); continue; }
        if (!inC(x, y)) continue; const edge = !inC(x - 2, y) || !inC(x + 2, y) || !inC(x, y + 2); const fold = 0.78 + 0.22 * Math.cos((x - 20) * 0.55);
        d[i] = edge ? pk(...BRASS[(x + y) & 1 ? 2 : 1]) : pk(CL[0] * fold, CL[1] * fold, CL[2] * fold); }
      for (let y = 18; y < 42; y++) for (let x = 29; x <= 34; x++) if (x >= 31 && x <= 32 || (y >= 25 && y <= 27)) d[y * 64 + x] = pk(...BRASS[2]); for (let x = 25; x <= 38; x++) for (let y = 25; y <= 27; y++) d[y * 64 + x] = pk(...BRASS[y === 25 ? 3 : 2]);
      V.banner = { base: t }; }
    VAR.set(base, V); inc('wallVar'); return V;
  }
  function trimTex(ft, msk) {
    let A = TRIM.get(ft); if (!A) { A = []; TRIM.set(ft, A); } if (A[msk]) return A[msk];
    const d = new Uint32Array(ft.d), W2 = 5;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const e = Math.min((msk & 1) ? y : 99, (msk & 2) ? 63 - x : 99, (msk & 4) ? 63 - y : 99, (msk & 8) ? x : 99); if (e >= W2) continue;
      const i = y * 64 + x, along = (msk & 1 && e === y) || (msk & 4 && e === 63 - y) ? x : y;
      d[i] = e === W2 - 1 ? scaleP(d[i], 1.22) : (along % 16 === 0) ? scaleP(d[i], 0.38) : scaleP(d[i], 0.6 + 0.05 * e);
    }
    return (A[msk] = { w: 64, h: 64, d });
  }
  let CARPET = null;
  function carpetTex(axisX, th) {
    if (!CARPET) CARPET = {};
    const key = (axisX ? 'x' : 'y') + th; if (CARPET[key]) return CARPET[key];
    const C = /necro/.test(th) ? [26, 70, 40] : /crypt|courtyard|cathedral/.test(th) ? [30, 40, 100] : [110, 12, 24], d = new Uint32Array(4096);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const a = axisX ? y : x, b = axisX ? x : y; let c;
      if (a < 6 || a > 57) c = BRASS[a === 5 || a === 58 ? 3 : (b % 8 < 4) ? 2 : 1];
      else if (a < 9 || a > 54) c = [C[0] * 0.55, C[1] * 0.55, C[2] * 0.55];
      else { const dm = (Math.abs(((b + 16) % 32) - 16) + Math.abs(a - 31.5)) % 16; c = dm < 1.5 ? BRASS[1] : [C[0] * (0.85 + ((a + b) & 1) * 0.1), C[1], C[2] * (0.9 + ((a * b) & 1) * 0.08)]; }
      d[y * 64 + x] = pk(c[0], c[1], c[2]);
    }
    return (CARPET[key] = { w: 64, h: 64, d });
  }

  // ---------- per-level dressing (lazy, once per level; deterministic from seed + stage) ----------
  const ptsOf = a => { const o = []; if (!a || typeof a !== 'object') return o; const it = Array.isArray(a) ? a : (a instanceof Map || a instanceof Set) ? [...a.values()] : Object.values(a); for (const q of it) { if (!q) continue; if (Array.isArray(q) && q.length >= 2) o.push([+q[0], +q[1]]); else if (typeof q.x === 'number' && typeof q.y === 'number') o.push([q.x, q.y]); } return o; };
  function avoidList(L) {
    const A = [];
    for (const k2 of ['doors', 'signs', 'pickups', 'secrets', 'cracks', 'checkpoints', 'hooks', 'props', 'spawns']) for (const p of ptsOf(L[k2])) A.push(p);
    for (const p of ptsOf(G.pickups)) A.push(p);
    if (L.start) A.push([L.start.x, L.start.y]);
    try { for (const e of (M20.FL.ents || [])) A.push([e.x, e.y]); } catch (e) { }
    try { if (L.m20) { if (L.m20.back) A.push(L.m20.back); if (L.m20.fwd) A.push(L.m20.fwd); } } catch (e) { }
    return A;
  }
  const inBox = (b, x, y, m) => b && x >= b.x0 - m && x <= b.x1 + 1 + m && y >= b.y0 - m && y <= b.y1 + 1 + m;
  let lastRaw = null;   // the lightmap inputs of the current level, so showpiece candles can rebuild it the same way
  poll(() => { if (typeof buildLightmap !== 'function') return false; const _b = buildLightmap; buildLightmap = function (l, a) { lastRaw = { l, a, lv: typeof LEVEL !== 'undefined' ? LEVEL : null }; return _b.apply(this, arguments); }; copy(_b, buildLightmap); return true; }, 300, 100);
  function decorate(L) {
    const D = { sig: [SOLID, MW, MH], w: null, f: null, props: [], show: null };
    if (!inRun()) return D;
    const R = rng(lvlSeed()), th = thKey(), N = MW * MH, side = onSide();
    const open = i => i >= 0 && i < N && SOLID[i] === 0;
    const wallC = i => i >= 0 && i < N && SOLID[i] === 1 && FH[i] > 2.5;
    const A = avoidList(L), far = (x, y, r) => { for (const p of A) if (Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r && Math.hypot(p[0] - x, p[1] - y) < r) return false; return true; };
    const arena = L.arena || null, elite = L.eliteRoom && L.eliteRoom.box ? { x0: L.eliteRoom.box[0], y0: L.eliteRoom.box[1], x1: L.eliteRoom.box[2], y1: L.eliteRoom.box[3] } : null;
    // --- 8) showpiece room (main stages only): the path room nearest the boss arena
    let SR = null;
    if (M.k.show && !side && L.rooms && L.rooms.length && arena) {
      const ax = (arena.x0 + arena.x1) / 2, ay = (arena.y0 + arena.y1) / 2; let best = 1e9;
      for (const r of L.rooms) {
        if (r.style === 'start' || r.x1 - r.x0 < 3 || r.y1 - r.y0 < 3) continue;
        if (!(r.x1 < arena.x0 || r.x0 > arena.x1 || r.y1 < arena.y0 || r.y0 > arena.y1)) continue;
        if (elite && !(r.x1 < elite.x0 || r.x0 > elite.x1 || r.y1 < elite.y0 || r.y0 > elite.y1)) continue;
        const d = Math.hypot((r.x0 + r.x1) / 2 - ax, (r.y0 + r.y1) / 2 - ay) * (r.kind === 'path' ? 1 : 1.6);
        if (d < best) { best = d; SR = r; }
      }
    }
    if (M.k.tex) {
      // walls: the commonest plain wall types of this level get variants on ~1 in 4 visible cells
      const cnt = {}; for (let i = 0; i < N; i++) if (wallC(i) && (open(i - 1) || open(i + 1) || open(i - MW) || open(i + MW))) cnt[WT[i]] = (cnt[WT[i]] || 0) + 1;
      const tot = Object.values(cnt).reduce((a, b) => a + b, 0) || 1;
      const types = Object.keys(cnt).map(Number).filter(t => cnt[t] / tot >= 0.1 && WALLDEFS[t] && WALLDEFS[t].base && WALLDEFS[t].base.w === 64 && WALLDEFS[t].base.h === 64).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3);
      const crack = new Set(ptsOf(L.cracks).map(p => ((p[1] | 0) * MW + (p[0] | 0))));
      const churchy = /nave|cathedral|belfry|throne/.test(th);
      const W2 = new Array(N).fill(null); let nw = 0;
      for (let i = 0; i < N; i++) {
        if (!wallC(i) || types.indexOf(WT[i]) < 0 || crack.has(i)) continue;
        if (!(open(i - 1) || open(i + 1) || open(i - MW) || open(i + MW))) continue;
        const x = i % MW, y = (i / MW) | 0; if (SR && inBox(SR, x, y, 1)) continue;
        const h = hash(i, lvlSeed()) % 1000, df = WALLDEFS[WT[i]];
        const pick = h < 110 ? vd(df, 'weathered', th) : h < 160 ? vd(df, 'bloody', th) : h < 215 ? vd(df, 'carved', th) : (churchy && !side && h < 245) ? vd(df, 'glass', th) : null;
        if (pick) { W2[i] = pick; nw++; }
      }
      // floors: stone trim along wall feet (plain floors only; not blood pools / pits / steps)
      const fc = {}; for (let i = 0; i < N; i++) if (open(i)) fc[FT[i]] = (fc[FT[i]] || 0) + 1;
      const ftypes = Object.keys(fc).map(Number).filter(t => t !== 6 && FLOORTEX[t] && FLOORTEX[t].w === 64).sort((a, b) => fc[b] - fc[a]).slice(0, 2);
      const F2 = new Array(N).fill(null); let nf = 0;
      for (let i = 0; i < N; i++) {
        if (!open(i) || ftypes.indexOf(FT[i]) < 0) continue;
        const nb = (j, ok) => ok && wallC(j) && FH[i] < 1.5;
        const x = i % MW;
        const msk = (nb(i - MW, true) ? 1 : 0) | (nb(i + 1, x < MW - 1) ? 2 : 0) | (nb(i + MW, true) ? 4 : 0) | (nb(i - 1, x > 0) ? 8 : 0);
        if (msk) { F2[i] = trimTex(FLOORTEX[FT[i]], msk); nf++; }
      }
      D.w = W2; D.f = F2; inc('texW' + nw); M.n.lastTex = [nw, nf, types.join('/')];
    }
    if (SR) {
      if (!D.w) D.w = new Array(N).fill(null); if (!D.f) D.f = new Array(N).fill(null);
      const axisX = (SR.x1 - SR.x0) >= (SR.y1 - SR.y0), mid = axisX ? Math.round((SR.y0 + SR.y1) / 2) : Math.round((SR.x0 + SR.x1) / 2);
      const fcA = {}; for (let i = 0; i < N; i++) if (open(i)) fcA[FT[i]] = (fcA[FT[i]] || 0) + 1; const satOf = t => { const T = FLOORTEX[t]; if (!T || !T.d) return 1; let s2 = 0, n2 = 0; for (let k = 0; k < T.d.length; k += 13) { const v = T.d[k], r = v & 255, g = (v >> 8) & 255, b3 = (v >> 16) & 255, mx = Math.max(r, g, b3), mn = Math.min(r, g, b3); s2 += mx ? (mx - mn) / mx : 0; n2++; } return s2 / n2; };
      const plain = Object.keys(fcA).map(Number).filter(t => t !== 6).sort((a2, b2) => fcA[b2] - fcA[a2]).slice(0, 1).filter(t => satOf(t) < 0.32);   // never paint over an existing carpet / tiled feature floor
      let nc = 0; const fhm = {}; for (let y = SR.y0; y <= SR.y1; y++) for (let x = SR.x0; x <= SR.x1; x++) { const i = y * MW + x; if (open(i)) { const k = FH[i].toFixed(2); fhm[k] = (fhm[k] || 0) + 1; } }
      const fh0 = +(Object.keys(fhm).sort((a, b) => fhm[b] - fhm[a])[0] || 0);
      for (let a = (axisX ? SR.x0 : SR.y0); a <= (axisX ? SR.x1 : SR.y1); a++) { const i = axisX ? mid * MW + a : a * MW + mid; if (open(i) && plain.indexOf(FT[i]) >= 0 && Math.abs(FH[i] - fh0) < 0.05) { D.f[i] = carpetTex(axisX, th); nc++; } }
      // perimeter walls: banners and stained glass alternate
      let nb2 = 0; const wt0 = WALLDEFS[0];
      for (let y = SR.y0 - 1; y <= SR.y1 + 1; y++) for (let x = SR.x0 - 1; x <= SR.x1 + 1; x++) {
        if (x > SR.x0 - 1 && x < SR.x1 + 1 && y > SR.y0 - 1 && y < SR.y1 + 1) continue;
        const i = y * MW + x; if (!wallC(i) || !(WALLDEFS[WT[i]] && WALLDEFS[WT[i]].base && WALLDEFS[WT[i]].base.w === 64 && WALLDEFS[WT[i]].base.h === 64)) continue;
        const df = WALLDEFS[WT[i]], m3 = (x + y) % 3; D.w[i] = vd(df, m3 === 0 ? 'banner' : m3 === 1 ? 'glass' : 'carved', th); nb2++;
      }
      // candelabras along the long walls (sprites + real flickering lights)
      const lights = []; const long = axisX ? [SR.y0, SR.y1] : [SR.x0, SR.x1];
      for (const wl of long) for (let a = (axisX ? SR.x0 : SR.y0) + 1; a <= (axisX ? SR.x1 : SR.y1) - 1; a += 2) {
        const cx = axisX ? a + 0.5 : (wl === SR.x0 ? wl + 0.42 : wl + 0.58), cy = axisX ? (wl === SR.y0 ? wl + 0.42 : wl + 0.58) : a + 0.5;
        const ci = (cy | 0) * MW + (cx | 0); if (!open(ci) || !far(cx, cy, 1.1)) continue;
        D.props.push({ t: 'cand', x: cx, y: cy, z: floorAt(cx, cy) }); lights.push({ x: cx, y: cy, r: 3.0, i: 0.62, c: [1.0, 0.62, 0.3], flicker: true, m34: 1 });
      }
      if (lights.length && lastRaw && lastRaw.lv === L && lastRaw.l === L.lights) { for (const l of lights) L.lights.push(l); try { buildLightmap(L.lights, lastRaw.a); } catch (e) { fail('showLM', e); } }
      D.show = { x0: SR.x0, y0: SR.y0, x1: SR.x1, y1: SR.y1, carpet: nc, walls: nb2, cand: lights.length }; inc('show');
    }
    // --- 6) props
    if (M.k.props) {
      makePropTex();
      const kinds = /crypt|ossuary|necropolis/.test(th) ? ['coffin', 'coffin', 'chain', 'cage', 'garg'] : /kennels|arena/.test(th) ? ['cage', 'chain', 'chain', 'garg', 'coffin'] : /courtyard/.test(th) ? ['garg', 'garg', 'coffin'] : ['garg', 'chain', 'cage', 'coffin', 'chain'];
      let open_n = 0; for (let i = 0; i < N; i++) if (open(i)) open_n++;
      const want = Math.min(side ? 14 : 42, Math.round(open_n / (side ? 40 : 34)));
      const used = []; let tries = 0;
      while (D.props.filter(p => p.t !== 'cand').length < want && tries++ < want * 40) {
        const i = (R() * N) | 0; if (!open(i) || FT[i] === 6) continue; const x = i % MW, y = (i / MW) | 0;
        if (arena && inBox(arena, x, y, 1)) continue; if (elite && inBox(elite, x, y, 0)) continue; if (SR && inBox(SR, x, y, 0)) continue;
        const wN = wallC(i - MW), wS = wallC(i + MW), wW = wallC(i - 1), wE = wallC(i + 1), nW = wN + wS + wW + wE;
        if (!nW || nW > 2 || (wN && wS) || (wW && wE)) continue;
        const kind = kinds[(R() * kinds.length) | 0], corner = nW === 2;
        if (kind === 'garg' && !corner) continue; if (kind !== 'garg' && corner && R() < 0.7) continue;
        const ch = CH[i], hang = kind === 'chain' || kind === 'cage'; if (hang && (!(ch > 2.2) || ch > 4.6 || (typeof SKY !== 'undefined' && SKY[i]))) continue;
        if (Math.abs(FH[i]) > 1.5) continue;
        const pw = kind === 'garg' ? 0.62 : kind === 'coffin' ? 0.5 : kind === 'cage' ? 0.46 : 0.1, off = 0.5 - pw / 2 - 0.06;
        let px = x + 0.5 + (wE ? off : wW ? -off : 0), py = y + 0.5 + (wS ? off : wN ? -off : 0);
        if (!far(px, py, kind === 'chain' ? 0.9 : 1.4)) continue;
        if (L.start && Math.hypot(px - L.start.x, py - L.start.y) < 3.5) continue;
        if (used.some(u => Math.hypot(u[0] - px, u[1] - py) < (kind === 'chain' ? 1.6 : 2.6))) continue;
        const z = floorAt(px, py); used.push([px, py]);
        if (kind === 'chain') { const len = Math.min(ch - z - 0.9, 0.9 + R() * 0.9); if (len < 0.6) continue; D.props.push({ t: 'chain', x: px, y: py, z: ch - len, h: len, ph: R() * 6 }); }
        else if (kind === 'cage') { const top = ch; if (top - z < 2.3) continue; D.props.push({ t: 'cage', x: px, y: py, z: Math.max(z + 1.55, top - 1.25), ch: top, ph: R() * 6 }); }
        else D.props.push({ t: kind, x: px, y: py, z, flip: R() < 0.5 });
      }
      inc('props' + D.props.length);
    }
    return D;
  }
  M.decorate = decorate; M.wallVariants = wallVariants;
  function cur() {
    if (typeof LEVEL === 'undefined' || !LEVEL) return null;
    let D = LEVEL.m34;
    if (!D || D.sig[0] !== SOLID || D.sig[1] !== MW || D.sig[2] !== MH) { try { D = LEVEL.m34 = decorate(LEVEL); } catch (e) { fail('decorate', e); D = LEVEL.m34 = { sig: [SOLID, MW, MH], w: null, f: null, props: [] }; } }
    return D;
  }
  M.cur = cur;

  // ---------- 7) GORE: bigger pools on kills; burned / crumbled foes leave remains ----------
  const DRY = /ecto|bone|stone|metal|iron|spirit|void/;
  if (M.k.gore) poll(() => {
    if (typeof killEnemy !== 'function' || typeof paintFloor !== 'function') return false;
    const _ke = killEnemy;
    killEnemy = function (e, o) {
      const was = e && e.alive; const r = _ke.apply(this, arguments);
      try {
        if (was && e.dead && inRun() && !e.hidden && !DRY.test(String(e.d && e.d.mat || '')) && !/ghost|skeleton|wisp|shade|spirit|phyl/.test(e.type)) {
          const R = rng(hash(e.x * 97 | 0, e.y * 89 | 0) + (G.kills | 0)), big = Math.min(1.45, 0.62 + (e.w || 0.8) * 0.42) * (e.d && e.d.boss ? 1.5 : 1);
          paintFloor(e.x, e.y, big, 190);
          for (let i = 0; i < 5; i++) { const a = R() * 6.283, d = 0.4 + R() * (0.8 + big * 0.6); paintFloor(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 0.12 + R() * 0.22, 150); }
          inc('pool');
        }
      } catch (er) { fail('gore', er); }
      return r;
    }; copy(_ke, killEnemy);
    return true;
  }, 300, 100);

  // ---------- render hooks ----------
  poll(() => {
    if (typeof renderWorld !== 'function' || typeof drawSprites !== 'function' || typeof collectSprites !== 'function' || typeof M34V === 'undefined') return false;
    const _rw = renderWorld;
    renderWorld = function (cam) {
      const t0 = T0(); try { if (inRun() && (M.k.tex || M.k.show)) { const D = cur(); M34V.w = D && D.w; M34V.f = D && D.f; } else { M34V.w = null; M34V.f = null; } } catch (e) { M34V.w = M34V.f = null; fail('rw', e); }
      OWN(t0);
      return _rw.apply(this, arguments);
    }; copy(_rw, renderWorld);
    const _ds = drawSprites;
    drawSprites = function (cam, S) {
      const r = _ds.apply(this, arguments);
      const t0 = T0(); try { if (M.k.eyes && inRun() && FX && FX.on !== false) drawEyes(cam, S); } catch (e) { fail('eyes', e); } OWN(t0);
      return r;
    }; copy(_ds, drawSprites);
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments); const t0 = T0();
      try {
        if (!inRun()) return S;
        const D = cur(), X = [], t = G.t, rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang), lim = M.q >= 2 ? 22 : M.q === 1 ? 15 : 10;
        if (D && D.props && (M.k.props || M.k.show)) for (const p of D.props) {
          if (!M.k.props && p.t !== 'cand') continue;
          if (Math.abs(p.x - cam.x) > lim || Math.abs(p.y - cam.y) > lim) continue;
          if (p.t === 'garg') X.push({ tex: 'm34_garg', x: p.x, y: p.y, z: p.z, w: 0.62, h: 0.82, flip: p.flip });
          else if (p.t === 'coffin') X.push({ tex: 'm34_coffin', x: p.x, y: p.y, z: p.z, w: 0.5, h: 1.12, flip: p.flip });
          else if (p.t === 'chain') X.push({ tex: 'm34_chain', x: p.x + Math.sin(t * 0.9 + p.ph) * 0.015, y: p.y, z: p.z, w: 0.075, h: p.h, sub: [0, 0, 1, Math.min(1, p.h / 1.5)], snap: true });
          else if (p.t === 'cage') { const sw2 = Math.sin(t * 0.7 + p.ph) * 0.03; X.push({ tex: 'm34_cage', x: p.x + rx * sw2, y: p.y + ry * sw2, z: p.z, w: 0.46, h: 0.82 }); const cl = p.ch - (p.z + 0.82); if (cl > 0.05) X.push({ tex: 'm34_chain', x: p.x, y: p.y, z: p.z + 0.8, w: 0.06, h: cl, sub: [0, 0, 1, Math.min(1, cl / 1.5)], snap: true }); }
          else if (p.t === 'cand') {
            X.push({ tex: 'candelabra', x: p.x, y: p.y, z: p.z, w: 0.5, h: 0.95 });
            for (const o of [-0.2, 0, 0.2]) { const f = ((t * 10 + o * 9 + p.y) | 0) % 4; X.push({ tex: 'flame' + f, x: p.x + rx * o, y: p.y + ry * o, z: p.z + 0.86, w: 0.07, h: 0.11, lit: false }); }
            X.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z + 0.62, w: 0.9, h: 0.5, add: true, alpha: 0.32 + 0.04 * Math.sin(t * 9 + p.x), lit: false, tint: [255, 150, 60, 1] });
          }
        }
        if (M.k.gore) for (const e of G.enemies) {
          if (!e.dead || e.hidden || !(e.deathT < 45)) continue;
          if (Math.abs(e.x - cam.x) > 16 || Math.abs(e.y - cam.y) > 16) continue;
          if (e.deathType === 'm9ash' && e.deathT > 1.2) X.push({ tex: 'bonescatter', x: e.x, y: e.y, z: floorAt(e.x, e.y), w: Math.min(1.1, 0.5 + (e.w || 0.8) * 0.5), h: 0.3, tint: [26, 14, 16, 0.82], alpha: Math.min(1, (45 - e.deathT) / 6) });
          else if (e.deathType === 'm9crumble' && e.deathT > 0.95) X.push({ tex: 'bonescatter', x: e.x, y: e.y, z: floorAt(e.x, e.y), w: Math.min(1.1, 0.5 + (e.w || 0.8) * 0.5), h: 0.32, tint: [150, 144, 168, 0.45], alpha: Math.min(1, (45 - e.deathT) / 6) });
        }
        if (!X.length) return S;
        const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
        for (const s of X) { s.dep = (s.x - cam.x) * dx + (s.y - cam.y) * dy; if (s.dep > 0.42 && Engine.tex[s.tex]) S.push(s); }
        S.sort((a, b) => b.dep - a.dep);
      } catch (e) { fail('cs', e); }
      OWN(t0); return S;
    }; copy(_cs, collectSprites);
    // quality governor: Low quality = level 1; a long run of slow frames steps down, fast frames step back up
    if (typeof render === 'function') {
      const _r = render; let slow = 0, fast = 0;
      render = function () {
        const t0 = performance.now(); const r = _r.apply(this, arguments); const ms = performance.now() - t0;
        M.ms = M.ms * 0.95 + ms * 0.05; M.own = M.own * 0.95 + M.acc * 0.05; M.acc = 0; const cap = lowQ() ? 1 : 2;
        // step down only when the frame is slow AND m34's own share is a real part of it (cutting m34 cannot fix a slow engine)
        if (M.ms > 15 && M.own > 1.0) { slow++; fast = 0; if (slow > 120 && M.q > 0) { M.q--; slow = 0; inc('qDown'); } } else if (M.ms < 9) { fast++; slow = 0; if (fast > 300 && M.q < cap) { M.q++; fast = 0; } } if (M.q > cap) M.q = cap;
        return r;
      }; copy(_r, render);
    }
    return true;
  }, 300, 100);
})();

// ===== m34b: CENSER HEAD, ONE BELL ("the censer fliar still has two bells or whatever it is on the end of it", Nov 30 ET) =====
// Rollback: the m34 pin 03cde223c721d6589d31f1a8aa3f81be292f7f42 stays live; ?m34censer=0 brings back the old head art in this build.
// What it was: every state already draws exactly ONE head per frame (m29 removed the duplicate coil draw), but the head art itself
// has a small bell-shaped spout/knob bolted on its upper-left shoulder (tip pixels x0-4, y12-21), so it read as a little bell next to the big one.
// Fix: erase that knob from the censer-head image (and fade its green halo), close the pot outline. Only the head changes:
// handle, hand pose, chain, Censer Comet, numbers are untouched. Edited in place so every user of the head (whip, Comet, HUD slot) matches.
(function () {
  const on = !/[?&]m34censer=0(?:&|$)/.test(location.search);
  const M = window.M34B = { on, done: false, n: { knob: 0, glow: 0 }, err: [] };
  if (!on) return;
  const KNOB = { 12: 3, 13: 3, 14: 4, 15: 4, 16: 4, 17: 4, 18: 4, 19: 4, 20: 4, 21: 4 };   // row -> last knob column
  const OUT = [0x16, 0x06, 0x22];
  function fixTex(A) { try { if (A && A.tex && A.img) { const x = A.img.getContext('2d'); A.tex.d = new Uint32Array(x.getImageData(0, 0, A.img.width, A.img.height).data.buffer); } } catch (e) { M.err.push('tex: ' + e.message); } }
  function apply() {
    const A = window.M20P && M20P.ready && M20P.art && M20P.art.censer; if (!A || !A.tip || !A.tip.img) return false;
    const tc = A.tip.img; if (tc.width !== 42 || tc.height !== 53 || !tc.getContext) { M.err.push('size'); return true; }   // not the art this was made for: leave it
    const tx = tc.getContext('2d'), td = tx.getImageData(0, 0, 42, 53), d = td.data;
    const P = (x, y) => (y * 42 + x) * 4;
    if (d[P(1, 15) + 3] < 20) { M.err.push('noknob'); return true; }   // already clean
    for (const y in KNOB) for (let x = 0; x <= KNOB[y]; x++) { d[P(x, +y) + 3] = 0; M.n.knob++; }
    for (let y = 16; y < 22; y++) { const i = P(5, y); d[i] = OUT[0]; d[i + 1] = OUT[1]; d[i + 2] = OUT[2]; d[i + 3] = 255; }
    tx.putImageData(td, 0, 0); fixTex(A.tip);
    const gc = A.tipglow && A.tipglow.img;
    if (gc && gc.getContext && gc.width === 42 && gc.height === 53) {
      const op = []; for (let y = 0; y < 53; y++) for (let x = 0; x < 42; x++) if (d[P(x, y) + 3] > 20) op.push(x, y);
      const gx = gc.getContext('2d'), gd = gx.getImageData(0, 0, 42, 53), g = gd.data;
      for (let y = 6; y < 28; y++) for (let x = 0; x < 12; x++) {
        const ax = x - 1, ay = y - 1; let best = 1e9;   // the glow is drawn 1px up-left of the head
        for (let i = 0; i < op.length; i += 2) { const dx = ax - op[i], dy = ay - op[i + 1], q = dx * dx + dy * dy; if (q < best) best = q; }
        const k = Math.max(0, Math.min(1, 1 - (Math.sqrt(best) - 1.5) / 3)); const j = P(x, y) + 3; if (k < 1) { g[j] = Math.round(g[j] * k); M.n.glow++; }
      }
      gx.putImageData(gd, 0, 0); fixTex(A.tipglow);
    }
    M.done = true; return true;
  }
  let t = 0; const iv = setInterval(() => { try { if (apply() || ++t > 600) clearInterval(iv); } catch (e) { M.err.push(e.message); clearInterval(iv); } }, 25);
})();
