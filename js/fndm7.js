// ===== fndM7 (fndS7 round, owner pt719u "do it all bro", proposal 2): boss in-between frames, same art.
//   ?fndM7=0     off = fndS6a exactly (also ?fndS7=0)
//   ?fndM7walk=0 no stride frames      ?fndM7mid=0 no half-way frames (wind-up start, strike start, recover, flinch)
// The later bosses and the floor bosses had only fndF6's key poses (wind-up, strike, flinch, breath). This adds the frames in between:
// a half wind-up, a strike-start, a recover pose, a half flinch, and two stride frames for the chase. Every pixel of every new frame
// is one of the boss's own sprite pixels moved (nearest pixel, never blended): same outline, palette and silhouette, no redesign.
// Texture swap only inside the state the boss is already in: no timing, hitbox, HP, damage or AI change.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndM7') || z('fndS7');
  const M = window.FNDM7 = { v: 'fndM7a', on: !off, k: {}, n: {}, err: [], frames: {}, ms: 0, q: [] };
  for (const k of ['walk', 'mid']) M.k[k] = !off && !z('fndM7' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), built: Object.keys(M.frames).filter(k => !M.frames[k].none).length, ms: Math.round(M.ms), q: M.q.length });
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

  function mk(name, t, A, F, k, ops, px, pt) { const fw = A.W + 2 * px, fh = A.H + pt, n = name + '@m7' + k, r = remap(t, A, fw, fh, px, pt, seq(ops)); Engine.tex[n] = r; F[k] = { n, sx: r.w / A.W, sy: r.h / A.H }; }
  M._build = name => build(name);
  function build(name) {   // same anatomy, padding and shear size as fndF6's boss frames, so a swap needs no rescale
    const t = Engine.tex[name]; if (!t || t.w < 12 || t.h < 12) { M.frames[name] = { none: 1 }; return; }
    const A = anat(t, { hip: 0.6, body: 0.2 }); if (A.bh < 10 || A.bw < 6) { M.frames[name] = { none: 1 }; return; }
    const px = Math.round(A.W * 0.12), pt = Math.round(A.H * 0.06), F = {}, bh = A.bh, bw = A.bw, sh = bw * 0.07, b1 = Math.max(1, Math.round(bh * 0.008));
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L';
      if (M.k.mid) {
        mk(name, t, A, F, 'a1h' + S, [O.shear(A, -s * sh * 0.5), O.stretch(A, 0.02)], px, pt);
        mk(name, t, A, F, 'a2h' + S, [O.shear(A, s * sh * 0.6), O.stretch(A, -0.012)], px, pt);
        mk(name, t, A, F, 'rc' + S, [O.shear(A, s * sh * 0.35), O.stretch(A, -0.008)], px, pt);
        mk(name, t, A, F, 'hh' + S, [O.shear(A, s * sh * 0.45), O.stretch(A, -0.012)], px, pt);
      }
      if (M.k.walk) mk(name, t, A, F, 'w' + S, [O.bob(A, b1), O.shear(A, s * bw * 0.022)], px, pt);
    }
    M.frames[name] = F; cnt('built');
  }
  let busy = false;
  function pump() { if (busy || !M.q.length) return; busy = true; setTimeout(() => { const t0 = performance.now(), nm = M.q.shift(); try { if (!M.frames[nm]) build(nm); } catch (e) { fail('build ' + nm, e); M.frames[nm] = { none: 1 }; } M.ms += performance.now() - t0; busy = false; pump(); }, 40); }
  const want = nm => { if (M.frames[nm] || M.q.includes(nm)) return; M.q.push(nm); pump(); };
  const isBoss = e => !!(e.d.boss || e.boss || e.isBoss || (window.M20 && M20.FL && M20.FL.boss === e));
  poll(() => {
    if (typeof enemyVisual !== 'function' || typeof Engine === 'undefined' || !Engine.tex) return false;
    if (window.FNDF6 && FNDF6.on && !enemyVisual._fndF6 && (M._w = (M._w || 0) + 1) < 120) return false;   // over fndF6
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || !e.d.spr || !isBoss(e)) return v;
        const nm = e.d.spr, F = M.frames[nm]; if (!F) { want(nm); return v; } if (F.none) return v;
        const F6 = window.FNDF6 && FNDF6.frames && FNDF6.frames[nm];
        let curK = null;
        if (v.tex !== nm) { if (!F6 || !F6.gen) return v; curK = Object.keys(F6).find(k => F6[k] && F6[k].n === v.tex); if (!curK) return v; }   // someone else's texture: leave it
        const st = e.state, side = curK ? curK.slice(-1) : ((e.side || 1) * (v.flip ? -1 : 1) > 0 ? 'R' : 'L');
        let k = null;
        if (e.hurtT > 0) { const kk = e.hurtT / (e.hurtMax || 0.3); if (kk < 0.45 && curK && curK[0] === 'h') k = 'hh' + side; }
        else if (st === 'windup' && curK && curK.startsWith('a1')) { const wu = e.d.boss && typeof BOSS_WU !== 'undefined' ? (BOSS_WU[e.atk] || 0.7) / (e.phase2 ? 1.25 : 1) : (e.d.windup || 0.5); if ((e.st || 0) / wu < 0.3) k = 'a1h' + side; }
        else if (st === 'strike' && curK && curK.startsWith('a2')) { e.__m7s = side; if ((e.st || 0) < 0.07) k = 'a2h' + side; }
        else if (st === 'recover' && e.__m7s) { const kk = 1 - Math.min(1, (e.st || 0) / (e.d.recover || 0.6)); if (kk > 0.45) k = 'rc' + e.__m7s; }
        else if (st === 'chase' && !(e.stagger > 0)) { const s = Math.sin(e.walk || 0); if (s > 0.3) k = 'wR'; else if (s < -0.3) k = 'wL'; }
        const f = k && F[k]; if (!f) return v;
        if (!curK) { v.w *= f.sx; v.h *= f.sy; }
        v.tex = f.n; cnt(k.replace(/[LR]$/, ''));
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndM7 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    return true;
  }, 2600);
})();
