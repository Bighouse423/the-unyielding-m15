// ===== fndI (slice 2: enemy animation). Master ?fndI=0 = the fndG pin (25b12cb3): nothing below runs, no textures are made.
//   Real pixel frames, made at load from each foe's own sprite: every new pixel is a pixel of the source image moved
//   (leg lift, knee bend, lean, wing beat, tail wave, fall), never blended, so outline, palette and silhouette stay the foe's own.
//   Frames only swap the texture inside the existing states (chase/idle, windup, strike, cast, hurt, dead): no timing, hitbox, damage or AI change.
//   ?fndIwalk=0  2-frame idle/walk (step L / step R, breath; wing beat for bat and imp, tail wave for ghost)
//   ?fndIatk=0   2-frame attack: wind-up pose during 'windup', strike pose during 'strike'
//   ?fndIhit=0   hit-react frame while the flinch (hurtT) runs
//   ?fndIdie=0   3-frame death (buckle, kneel, down) for 'collapse' deaths; dissolve for ghost 'fade'; kneel for boss deaths
//   ?fndIboss=0  every frame on the 4 bosses (Vampire Knight, Brood Mother, Colossus, Alpha) off; their telegraph timing is never touched
//   ?fndI_<type>=0  one foe off (e.g. ?fndI_imp=0)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndI');
  const M = window.FNDI = { on: !off, k: {}, n: {}, err: [], v: 'fndIa', frames: {}, ms: 0 };
  for (const k of ['walk', 'atk', 'hit', 'die', 'boss']) M.k[k] = !off && !z('fndI' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), built: Object.keys(M.frames), ms: Math.round(M.ms) });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  // kind: biped / fly (wings) / ghost / quad (side-on four legs, head left) / spider. hip = where legs start (0..1 of the drawn body), base = ground rows that never move
  const CFG = {
    s_skeleton: { k: 'biped', hip: 0.57 }, s_zombie: { k: 'biped', hip: 0.58 }, s_fzombie: { k: 'biped', hip: 0.55 },
    s_azombie: { k: 'biped', hip: 0.62, base: 0.12 }, s_imp: { k: 'fly', body: 0.22, hip: 0.6 }, s_bat: { k: 'fly', body: 0.13, hip: 0.6 },
    s_ghost: { k: 'ghost', hip: 0.45 }, s_hellhound: { k: 'quad', hip: 0.6 },
    s_vknight: { k: 'biped', hip: 0.6, boss: 1 }, s_spider: { k: 'spider', hip: 0.5, body: 0.2, boss: 1 },
    s_colossus: { k: 'biped', hip: 0.62, boss: 1 }, s_alphawolf: { k: 'biped', hip: 0.62, boss: 1 }
  };
  const CAST = { bats: 1, spikes: 1, mist: 1, wave: 1, summon: 1, web: 1, howl: 1, roar: 1 };
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function anat(t, c) {
    const W = t.w, H = t.h, d = t.d; let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
    const hip = top + (bot - top) * c.hip, foot = bot - (c.base || 0) * (bot - top);
    let sx = 0, n = 0; for (let y = Math.round(hip); y <= bot; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { sx += x; n++; }
    const cx = n ? sx / n : W / 2;
    return { W, H, top, bot, l, r, hip, foot, cx, bh: bot - top, bw: r - l, body: (c.body || 0.2) * (r - l) };
  }
  // dest -> source remap, nearest pixel: frames only ever reuse the sprite's own pixels
  function remap(t, A, fw, fh, ox, oy, fn, drop) {
    const out = new Uint32Array(fw * fh), s = t.d, W = t.w, H = t.h, p = { x: 0, y: 0 };
    for (let Y = 0; Y < fh; Y++) for (let X = 0; X < fw; X++) {
      p.x = X - ox; p.y = Y - oy; if (fn(p) === false) continue;
      const sx = Math.round(p.x), sy = Math.round(p.y);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      if (drop && drop(X, Y)) continue;
      out[Y * fw + X] = s[sy * W + sx];
    }
    return { w: fw, h: fh, d: out };
  }
  // ---- pose ops (each nudges p = the source point a dest pixel reads) ----
  const O = {
    bob: (A, b) => p => { if (b === 0) return; if (p.y < A.hip + b) p.y -= b; else if (p.y <= A.foot) p.y = A.hip + (p.y - A.hip - b) * (A.foot - A.hip) / (A.foot - A.hip - b); },
    lift: (A, side, L, f) => p => { if (p.y <= A.hip || p.y > A.foot + 0.5) return; const w = side < 0 ? 1 - ss(A.cx - 2, A.cx + 2, p.x) : ss(A.cx - 2, A.cx + 2, p.x); if (w <= 0) return; const lh = A.foot - A.hip, t = (p.y - A.hip) / lh; const ny = A.hip + (p.y - A.hip) * (1 + w * L / lh); if (w > 0.5 && ny > A.foot + 0.5) return false; p.y = ny; p.x -= w * f * t; },
    shear: (A, s) => p => { if (p.y < A.hip) p.x -= s * (A.hip - p.y) / (A.hip - A.top); },
    stretch: (A, k) => p => { if (p.y < A.hip) p.y = A.hip - (A.hip - p.y) / (1 + k); },
    spread: (A, s) => p => { if (p.y > A.hip && p.y <= A.foot) { const t = (p.y - A.hip) / (A.foot - A.hip); p.x -= Math.sign(p.x - A.cx) * s * t; } },
    wing: (A, a) => p => { const dd = Math.abs(p.x - A.cx) - A.body; if (dd <= 0) return; const d = Math.min(1.3, dd / (A.bw / 2 - A.body)); p.y += a * d * d; p.x += Math.sign(p.x - A.cx) * Math.abs(a) * 0.25 * d; },
    tail: (A, amp, ph) => p => { if (p.y > A.hip) { const t = (p.y - A.hip) / (A.bot - A.hip); p.x -= amp * t * Math.sin(ph + t * 3.2); } },
    qlegs: (A, s) => p => { if (p.y > A.hip && p.y <= A.foot) { const t = (p.y - A.hip) / (A.foot - A.hip), fr = 1 - ss(A.cx - 3, A.cx + 3, p.x); p.x -= (fr * s - (1 - fr) * s) * t; } },
    slegs: (A, a) => p => { const dd = Math.abs(p.x - A.cx) - A.body; if (dd <= 0) return; const d = Math.min(1, dd / (A.bw / 2 - A.body)); p.y += (p.x < A.cx ? a : -a) * d; },
  };
  const seq = ops => p => { for (const o of ops) if (o(p) === false) return false; };
  const bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  M._build = name => build(name);
  function build(name) {
    const t = Engine.tex[name], c = CFG[name]; if (!t || t.w < 4) return false;
    const A = anat(t, c), W = A.W, H = A.H, px = Math.round(W * 0.14), pt = Math.round(H * 0.07), fw = W + 2 * px, fh = H + pt;
    const F = {}, put = (k, ops, drop, w, h, ox, oy) => { const n = name + '@' + k, r = remap(t, A, w || fw, h || fh, ox === undefined ? px : ox, oy === undefined ? pt : oy, seq(ops), drop); Engine.tex[n] = r; F[k] = { n, sx: r.w / W, sy: r.h / H }; };
    const bh = A.bh, bw = A.bw, k = c.k;
    // idle breath + walk
    if (k === 'biped') {
      put('i1', [O.bob(A, Math.max(1, Math.round(bh * 0.012))), O.stretch(A, 0.012)]);
      const b = Math.max(1, Math.round(bh * 0.018)), L = Math.round((A.foot - A.hip) * 0.22), f = bw * 0.035;
      put('w1', [O.bob(A, b), O.lift(A, -1, L, f)]); put('w2', [O.bob(A, b), O.lift(A, 1, L, -f)]);
    } else if (k === 'quad') {
      put('i1', [O.bob(A, 1)]); put('w1', [O.bob(A, 1), O.qlegs(A, bw * 0.045)]); put('w2', [O.qlegs(A, -bw * 0.045)]);
    } else if (k === 'spider') {
      put('i1', [O.bob(A, 1)]); put('w1', [O.slegs(A, bh * 0.035)]); put('w2', [O.slegs(A, -bh * 0.035)]);
    } else if (k === 'fly') {
      put('w1', [O.wing(A, bh * 0.16)]); put('w2', [O.wing(A, -bh * 0.13)]); F.i1 = F.w1;
    } else if (k === 'ghost') {
      put('w1', [O.tail(A, bw * 0.08, 0)]); put('w2', [O.tail(A, bw * 0.08, Math.PI)]); F.i1 = F.w1;
    }
    // attack: wind-up leans away and rises, strike leans in low; L/R so the lean matches the code's side skew
    const fly = k === 'fly', sh = bw * (fly ? 0.06 : 0.09);
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L';
      put('a1' + S, fly ? [O.wing(A, bh * 0.2), O.shear(A, -s * sh)] : k === 'quad' ? [O.shear(A, -s * sh * 0.6), O.stretch(A, 0.05), O.qlegs(A, -bw * 0.03)] : [O.shear(A, -s * sh), O.stretch(A, 0.05), O.bob(A, Math.round(bh * 0.02))]);
      put('a2' + S, fly ? [O.wing(A, -bh * 0.15), O.shear(A, s * sh * 1.2)] : k === 'quad' ? [O.shear(A, s * sh), O.qlegs(A, bw * 0.06), O.bob(A, 2)] : [O.shear(A, s * sh * 1.3), O.stretch(A, -0.04), O.spread(A, bw * 0.05), O.bob(A, Math.round(bh * 0.03))]);
      put('h' + S, fly ? [O.wing(A, -bh * 0.08), O.shear(A, s * sh)] : [O.shear(A, s * sh * 1.1), O.bob(A, Math.round(bh * 0.035)), O.stretch(A, -0.03)]);
    }
    if (c.boss) put('cast', k === 'spider' ? [O.slegs(A, bh * 0.05), O.stretch(A, 0.07)] : [O.stretch(A, 0.07), O.spread(A, bw * 0.03), O.wing(A, bh * 0.05)]);
    // death
    if (k === 'ghost') {
      put('d1', [O.stretch(A, 0.06), O.tail(A, bw * 0.12, 1)]);
      put('d2', [O.stretch(A, 0.12), O.tail(A, bw * 0.16, 2)], (X, Y) => bay[(Y & 3) * 4 + (X & 3)] < 6);
      put('d3', [O.stretch(A, 0.18), O.tail(A, bw * 0.2, 3)], (X, Y) => bay[(Y & 3) * 4 + (X & 3)] < 12);
    } else {
      const lh = A.foot - A.hip;
      put('d1', [O.bob(A, Math.round(lh * 0.3)), O.spread(A, bw * 0.06), O.shear(A, bw * 0.06)]);
      put('d2', [O.bob(A, Math.round(lh * 0.62)), O.spread(A, bw * 0.12), O.shear(A, bw * 0.2)]);
      if (k === 'quad' || k === 'spider') {   // four/eight legs: it sinks flat, legs splayed
        put('d3', [O.bob(A, Math.round(lh * 0.9)), O.spread(A, bw * 0.16), O.stretch(A, -0.3)]);
      } else if (fly) {   // wings: it lands on its back (exact flip, lossless) and lies pressed to the floor
        const fh3 = Math.round(A.bh * 0.62) + 2, fw3 = fw;
        Engine.tex[name + '@d3'] = remap(t, A, fw3, fh3, 0, 0, p => { p.x = p.x - px; p.y = A.top + (fh3 - 1 - p.y) / 0.62; }, null);
        F.d3 = { n: name + '@d3', sx: fw3 / W, sy: fh3 / H };
      } else {
      // down: the body turned flat (exact 90 deg, lossless), feet at the left, then pressed a bit so it lies on the floor
      const sq = 0.72, fw3 = bh + 2 * px + 2, fh3 = Math.round((bw + 2) / sq) > 0 ? Math.round((bw + 2) * sq) + 2 : 4;
      Engine.tex[name + '@d3'] = remap(t, A, fw3, fh3, 0, 0, p => { const X = p.x, Y = p.y; p.x = A.l - 1 + Y / sq; p.y = A.bot - (X - px); }, null);
      F.d3 = { n: name + '@d3', sx: fw3 / W, sy: fh3 / H };
      }
    }
    M.frames[name] = F; cnt('built'); return true;
  }
  const flipS = v => v.flip ? -1 : 1;
  function pick(e, v, F, c) {
    const d = e.d, st = e.state, boss = !!c.boss;
    if (boss && !M.k.boss) return null;
    if (e.dead) {
      if (!M.k.die) return null;
      const dt = e.deathT || 0;
      if (e.deathType === 'collapse') return dt < 0.3 ? F.d1 : dt < 0.66 ? F.d2 : F.d3;
      if (e.deathType === 'fade' && c.k === 'ghost') return dt < 0.25 ? F.d1 : dt < 0.55 ? F.d2 : F.d3;
      if (e.deathType === 'boss' && boss) return (e.bossDeath || 0) < 1.1 ? F.d1 : F.d2;
      return null;
    }
    if (st === 'windup') { if (!M.k.atk) return null; if (boss && CAST[e.atk] && F.cast) return F.cast; return (-(e.side || 1) * flipS(v)) > 0 ? F.a1R : F.a1L; }
    if (st === 'strike') { if (!M.k.atk) return null; const cs = e.atk === 'combo' ? (e.hits % 2 ? 1 : -1) : (e.side || 1); return cs * flipS(v) > 0 ? F.a2R : F.a2L; }
    if (st === 'cast' && boss) return M.k.atk ? F.cast : null;
    if (e.hurtT > 0) return M.k.hit ? ((e.hurtSide || 1) * flipS(v) > 0 ? F.hR : F.hL) : null;
    if (st === 'down' || st === 'intro' || st === 'rage' || st === 'plunge' || e.stagger > 0 || e.riseT < 1) return null;
    if (!M.k.walk) return null;
    const t = e.t || 0;
    if (c.k === 'fly') return Math.sin(t * (e.type === 'bat' ? 15 : 18)) > 0 ? F.w1 : F.w2;
    if (c.k === 'ghost') return Math.sin(t * 4 + (e.id || 0)) > 0 ? F.w1 : F.w2;
    if (st === 'chase') { const s = Math.sin(e.walk || 0); return s > 0.35 ? F.w1 : s < -0.35 ? F.w2 : null; }
    return Math.sin(t * 2.6) > 0.2 ? F.i1 : null;   // idle: slow breath
  }
  poll(() => {   // build once the sprites are in, one sprite per tick so load never stalls
    if (typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.s_skeleton) return false;
    let names = Object.keys(CFG).filter(n => !z('fndI_' + n.slice(2)));
    let i = 0; const deferred = [];
    const step = () => {
      const t0 = performance.now();
      const nm = names[i];
      const S74 = window.FNDS74;
      if (nm && !M.frames[nm] && S74 && S74.on && typeof S74._deferSpr === 'function' && S74._deferSpr(nm)) {
        deferred.push(nm);
      } else {
        try { build(nm); } catch (e) { fail('build ' + nm, e); }
      }
      M.ms += performance.now() - t0;
      if (++i < names.length) setTimeout(step, 0);
      else if (deferred.length) { names = deferred.splice(0); i = 0; setTimeout(step, 400); }
    };
    step(); return true;
  });
  poll(() => {   // outermost wrapper (after fndG's): only swaps v.tex (and sizes for padded frames)
    if (typeof enemyVisual !== 'function') return false;
    if (enemyVisual._fndI) return true;
    if (window.FNDG && FNDG.on && FNDG.k.wash && !enemyVisual._fndG) return false;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d) return v;
        const F = M.frames[e.d.spr]; if (!F || v.tex !== e.d.spr) return v;
        const c = CFG[e.d.spr], f = pick(e, v, F, c); if (!f) return v;
        v.tex = f.n;
        if (e.dead && (f === F.d1 || f === F.d2 || f === F.d3)) {   // frames carry the fall: size from the sprite's own pixel scale, drop the code squash
          v.w = e.w * f.sx; v.h = e.h * f.sy; v.lean = 0; if (f === F.d3) { v.skew = 0; v.flip = (e.deathSide || 1) < 0 ? !v.flip : v.flip; }
          else v.skew = (v.skew || 0) * 0.3;
        } else {
          v.w *= f.sx; v.h *= f.sy;
          if (v.legs) v.legs *= 0.4;   // the code warp stays as a soft layer under the real frames
          if (e.type === 'bat') { const q = Math.abs(Math.sin((e.t || 0) * 15)); v.h *= (0.92 + 0.1 * q) / (0.6 + 0.55 * q); }
        }
        cnt('swap');
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndI = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { } return true;
  }, 5200);
})();
