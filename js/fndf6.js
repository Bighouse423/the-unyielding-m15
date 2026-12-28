// ===== fndF6 (fndS6 round, owner pt718u "do em all", proposal F): smoother enemy motion, same pixel art.
//   ?fndF6=0      master off = fndS5b exactly (also ?fndS6=0)
//   ?fndF6mid=0   no in-between frames on the 12 foes/bosses fndI animates (walk half-steps, wind-up start pose)
//   ?fndF6gen=0   no frames for the other foes, floor bosses and later bosses (breath, wind-up lean, strike lean, flinch)
// Frames are made the way fndI makes them: every pixel of a new frame is a pixel of the foe's own sprite moved (nearest pixel,
// never blended), so outline, palette and silhouette stay exactly the foe's own. Only the texture inside an existing state is
// swapped: no timing, hitbox, damage, AI or telegraph change. Generic frames move the body above the hips only (no guessed legs),
// are built in the background a few at a time the first time a foe type is seen, and fall back to the old look until ready.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndF6') || z('fndS6');
  const M = window.FNDF6 = { v: 'fndF6a', on: !off, k: {}, n: {}, err: [], frames: {}, ms: 0, q: [] };
  for (const k of ['mid', 'gen']) M.k[k] = !off && !z('fndF6' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), built: Object.keys(M.frames).length, ms: Math.round(M.ms), q: M.q.length });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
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

  // fndI's own sprite set (its CFG): kinds for the in-between frames
  const KIND = { s_skeleton: ['biped', 0.57], s_zombie: ['biped', 0.58], s_fzombie: ['biped', 0.55], s_azombie: ['biped', 0.62, 0.12], s_vknight: ['biped', 0.6], s_colossus: ['biped', 0.62], s_alphawolf: ['biped', 0.62], s_hellhound: ['quad', 0.6], s_spider: ['spider', 0.5], s_imp: ['fly', 0.6], s_bat: ['fly', 0.6], s_ghost: ['ghost', 0.45] };
  function mk(name, t, A, F, k, ops, px, pt) { const fw = A.W + 2 * px, fh = A.H + pt, n = name + '@f6' + k, r = remap(t, A, fw, fh, px, pt, seq(ops)); Engine.tex[n] = r; F[k] = { n, sx: r.w / A.W, sy: r.h / A.H }; }
  M._buildMid = name => buildMid(name);
  M._buildGen = name => buildGen(name);
  function buildMid(name) {
    const t = Engine.tex[name], K = KIND[name]; if (!t || !K) return;
    const c = { hip: K[1], base: K[2] || 0, body: name === 's_bat' ? 0.13 : 0.2 }, A = anat(t, c), px = Math.round(A.W * 0.14), pt = Math.round(A.H * 0.07), F = {}, bh = A.bh, bw = A.bw;
    if (K[0] === 'biped') {
      const b = Math.max(1, Math.round(bh * 0.009)), L = Math.round((A.foot - A.hip) * 0.11), f = bw * 0.018;
      mk(name, t, A, F, 'w1h', [O.bob(A, b), O.lift(A, -1, L, f)], px, pt); mk(name, t, A, F, 'w2h', [O.bob(A, b), O.lift(A, 1, L, -f)], px, pt);
    } else if (K[0] === 'quad') { mk(name, t, A, F, 'w1h', [O.qlegs(A, bw * 0.022)], px, pt); mk(name, t, A, F, 'w2h', [O.qlegs(A, -bw * 0.022)], px, pt); }
    else if (K[0] === 'spider') { mk(name, t, A, F, 'w1h', [O.slegs(A, bh * 0.017)], px, pt); mk(name, t, A, F, 'w2h', [O.slegs(A, -bh * 0.017)], px, pt); }
    else if (K[0] === 'fly') { mk(name, t, A, F, 'w1h', [O.wing(A, bh * 0.05)], px, pt); mk(name, t, A, F, 'w2h', [O.wing(A, -bh * 0.04)], px, pt); }
    else if (K[0] === 'ghost') { mk(name, t, A, F, 'w1h', [O.tail(A, bw * 0.08, Math.PI / 2)], px, pt); mk(name, t, A, F, 'w2h', [O.tail(A, bw * 0.08, -Math.PI / 2)], px, pt); }
    const fly = K[0] === 'fly', sh = bw * (fly ? 0.03 : 0.045);
    for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L'; mk(name, t, A, F, 'a0' + S, fly ? [O.wing(A, bh * 0.1), O.shear(A, -s * sh)] : [O.shear(A, -s * sh), O.stretch(A, 0.025)], px, pt); }
    F.mid = 1; M.frames[name] = F; cnt('mid');
  }
  function buildGen(name) {
    const t = Engine.tex[name]; if (!t || t.w < 12 || t.h < 12) { M.frames[name] = { none: 1 }; return; }
    const A = anat(t, { hip: 0.6, body: 0.2 }); if (A.bh < 10 || A.bw < 6) { M.frames[name] = { none: 1 }; return; }
    const px = Math.round(A.W * 0.12), pt = Math.round(A.H * 0.06), F = {}, bh = A.bh, bw = A.bw, sh = bw * 0.07;
    mk(name, t, A, F, 'i1', [O.bob(A, Math.max(1, Math.round(bh * 0.01))), O.stretch(A, 0.012)], px, pt);
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L';
      mk(name, t, A, F, 'a1' + S, [O.shear(A, -s * sh), O.stretch(A, 0.04)], px, pt);
      mk(name, t, A, F, 'a2' + S, [O.shear(A, s * sh * 1.2), O.stretch(A, -0.03)], px, pt);
      mk(name, t, A, F, 'h' + S, [O.shear(A, s * sh * 0.9), O.stretch(A, -0.025)], px, pt);
    }
    F.gen = 1; M.frames[name] = F; cnt('gen');
  }
  let busy = false;
  function pump() {
    if (busy || !M.q.length) return; busy = true;
    setTimeout(() => {
      const t0 = performance.now(); const nm = M.q.shift();
      const S74 = window.FNDS74;
      if (nm && !M.frames[nm] && S74 && S74.on && typeof S74._deferSpr === 'function' && S74._deferSpr(nm)) {
        M.q.push(nm);
        M.ms += performance.now() - t0; busy = false;
        setTimeout(pump, 400);
        return;
      }
      try { if (!M.frames[nm]) (KIND[nm] ? buildMid : buildGen)(nm); } catch (e) { fail('build ' + nm, e); M.frames[nm] = { none: 1 }; }
      M.ms += performance.now() - t0; busy = false; pump();
    }, 30);
  }
  const want = nm => { if (M.frames[nm] || M.q.includes(nm)) return; if (KIND[nm] ? !M.k.mid : !M.k.gen) { M.frames[nm] = { none: 1 }; return; } M.q.push(nm); pump(); };
  const flipS = v => v.flip ? -1 : 1;
  function setTex(v, e, cur, f) {   // cur: frame object currently on v (or null = base sprite); f: new frame (or null = base)
    const sx0 = cur ? cur.sx : 1, sy0 = cur ? cur.sy : 1, sx1 = f ? f.sx : 1, sy1 = f ? f.sy : 1;
    v.tex = f ? f.n : e.d.spr; v.w *= sx1 / sx0; v.h *= sy1 / sy0;
  }
  poll(() => {
    if (typeof enemyVisual !== 'function' || typeof Engine === 'undefined' || !Engine.tex) return false;
    if (window.FNDI && FNDI.on && !enemyVisual._fndI && (M._w = (M._w || 0) + 1) < 80) return false;   // over fndI
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || !e.d.spr) return v;
        const nm = e.d.spr, F = M.frames[nm];
        if (!F) { want(nm); return v; }
        if (F.none) return v;
        const st = e.state;
        if (F.mid) {
          const I = window.FNDI && FNDI.frames && FNDI.frames[nm]; if (!I) return v;
          const curK = Object.keys(I).find(k => I[k] && I[k].n === v.tex), cur = curK ? I[curK] : null;
          if (v.tex !== nm && !cur) return v;   // someone else's texture: leave it
          if (st === 'windup' && (e.st || 0) < 0.1 && (curK === 'a1L' || curK === 'a1R')) { setTex(v, e, cur, F[curK === 'a1L' ? 'a0L' : 'a0R']); cnt('midA'); return v; }
          if (st === 'chase' && e.hurtT <= 0 && !(e.stagger > 0) && (curK === 'w1' || curK === 'w2' || !cur)) {
            const s = Math.sin(e.walk || 0);
            let k = null; if (s >= 0.55) k = 'w1'; else if (s > 0.15) k = 'w1h'; else if (s <= -0.55) k = 'w2'; else if (s < -0.15) k = 'w2h';
            const f = k === 'w1' || k === 'w2' ? I[k] : k ? F[k] : null;
            if (k && !f) return v;
            setTex(v, e, cur, f); if (k === 'w1h' || k === 'w2h') cnt('midW');
          } else if ((I.w1 && I.w1.n === v.tex || I.w2 && I.w2.n === v.tex) && (e.d.fly || nm === 's_ghost')) {
            const tt = e.t || 0, ph = Math.sin(tt * (nm === 's_bat' ? 15 : nm === 's_imp' ? 18 : 4) + (nm === 's_ghost' ? (e.id || 0) : 0));
            if (Math.abs(ph) < 0.45) { setTex(v, e, cur, F[ph > 0 ? 'w1h' : 'w2h']); cnt('midF'); }
          }
          return v;
        }
        if (F.gen && v.tex === nm) {
          let f = null;
          if (st === 'windup') f = F[(-(e.side || 1) * flipS(v)) > 0 ? 'a1R' : 'a1L'];
          else if (st === 'strike') { const cs = e.atk === 'combo' ? (e.hits % 2 ? 1 : -1) : (e.side || 1); f = F[cs * flipS(v) > 0 ? 'a2R' : 'a2L']; }
          else if (e.hurtT > 0) f = F[(e.hurtSide || 1) * flipS(v) > 0 ? 'hR' : 'hL'];
          else if (st === 'down' || st === 'intro' || st === 'rage' || st === 'plunge' || e.stagger > 0 || (e.riseT !== undefined && e.riseT < 1)) f = null;
          else if (Math.sin((e.t || 0) * 2.6 + (e.id || 0)) > 0.2) f = F.i1;
          if (f) { setTex(v, e, null, f); cnt('genSwap'); }
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndF6 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    // prebuild the fndI set's in-betweens in the background
    setTimeout(() => { for (const nm of Object.keys(KIND)) want(nm); }, 1500);
    return true;
  }, 2000);
})();
