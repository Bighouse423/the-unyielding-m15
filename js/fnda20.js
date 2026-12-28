'use strict';
// ===== fndA20 (fndS20 round, owner pt726u "better swing, hit, and walk animations"): regular-foe animation pass, same art.
//   ?fndS20=0 / ?fndA20=0  master off = fndS19a exactly
//   ?fndA20swing=0  swing: wind-up coil-and-rise, a smear frame on the strike start, follow-through hold + settle in recover
//   ?fndA20hit=0    getting hit: impact squash, recoil away from the hero, damped spring back (flyers tumble)
//   ?fndA20walk=0   walk: foot-contact weight squash + upper-body lag (ground foes)
//   ?fndA20_<type>=0  one foe off (skeleton, azombie, bat, imp, fzombie)
// Visual only: reads e.state / e.st / e.walk / e.hurtT and changes the returned visual object (pose, texture, draw offset).
// No timing, hitbox, damage, HP or AI value is read-modified-written. Smear frames are the foe's own strike-frame pixels
// duplicated along the swing (nearest pixel, dithered, never blended): same outline and palette. 2 extra textures per foe; same draw cost.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS20') || z('fndA20');
  const M = window.FNDA20 = { v: 'fndA20a', on: !off, k: {}, n: {}, err: [], built: [] };
  for (const k of ['swing', 'hit', 'walk']) M.k[k] = !off && !z('fndA20' + k);
  const TYPES = ['skeleton', 'azombie', 'bat', 'imp', 'fzombie'];
  M.types = {}; for (const t of TYPES) M.types[t] = !off && !z('fndA20_' + t);
  M.st = () => ({ v: M.v, on: M.on, k: Object.assign({}, M.k), types: Object.assign({}, M.types), n: Object.assign({}, M.n), err: M.err.slice(), built: M.built.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const SM = {};   // spr -> { a2L: {n,sx,sy}, a2R: ... } smear frames keyed by the strike frame they replace
  function smear(src, dir) {   // dir -1: streak to the left of the body (swing moving right), +1: to the right
    const W = src.w, H = src.h, d = src.d, out = new Uint32Array(d);
    let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
    if (bot < 0) return null;
    const hip = top + (bot - top) * 0.58, N = Math.max(3, Math.round((r - l) * 0.22));
    for (let y = top; y < hip; y++) {
      const wy = 1 - (y - top) / (hip - top) * 0.5;   // longer streak up top (arms / weapon)
      for (let x = 0; x < W; x++) {
        const i = y * W + x; if ((d[i] >>> 24) > 24) continue;
        for (let k = 1; k <= Math.round(N * wy); k++) {
          const sx = x - dir * k; if (sx < 0 || sx >= W) break;
          const p = d[y * W + sx]; if ((p >>> 24) <= 24) continue;
          if (bay[(y & 3) * 4 + (x & 3)] / 16 < 0.62 * (1 - k / (N * wy + 1))) out[i] = p;
          break;
        }
      }
    }
    return { w: W, h: H, d: out };
  }
  M._build = () => build();
  function build() {
    const I = window.FNDI && FNDI.frames; if (!I || typeof Engine === 'undefined' || !Engine.tex || typeof EDEF === 'undefined') return false;
    for (const t of TYPES) {
      const def = EDEF[t]; if (!def) continue; const nm = def.spr, F = I[nm]; if (!F || !F.a2L || !F.a2R) continue;
      if (SM[nm]) continue;
      const S74 = window.FNDS74;
      if (S74 && S74.on && typeof S74._deferSpr === 'function' && S74._deferSpr(nm)) { M._pending = 1; continue; }
      const S = SM[nm] = {};
      for (const [k, dir] of [['a2L', 1], ['a2R', -1]]) {
        const tx = Engine.tex[F[k].n]; if (!tx || !tx.d) continue;
        const s = smear(tx, dir); if (!s) continue;
        const n = nm + '@a20s' + k.slice(2); Engine.tex[n] = s; S[k] = { n, sx: F[k].sx, sy: F[k].sy, base: F[k].n };
      }
      M.built.push(t);
    }
    return true;
  }
  const ease = x => x * x * (3 - 2 * x), cl = (x, a, b) => x < a ? a : x > b ? b : x;
  let _ev = null;
  const install = () => {
    if (typeof enemyVisual !== 'function' || !enemyVisual._fndI || !(window.FNDI && FNDI.frames && FNDI.frames.s_skeleton)) return false;
    if (enemyVisual._fndA20) return true;
    try { build(); } catch (er) { fail('build', er); }
    _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || e.d.boss || !M.types[e.type]) return v;
        const d = e.d, st = e.state, t = e.t || 0;
        if (M.k.swing) {
          if (st === 'windup') {   // coil down, then rise and draw back, a short tremble right before release
            const k = cl((e.st || 0) / (d.windup || 0.5), 0, 1), c = k < 0.3 ? ease(k / 0.3) : 1 - ease((k - 0.3) / 0.7);
            v.h *= 1 - 0.07 * c + 0.05 * ease(cl((k - 0.3) / 0.7, 0, 1)); v.w *= 1 + 0.06 * c;
            v.lean = (v.lean || 0) - 0.12 * ease(cl((k - 0.3) / 0.7, 0, 1));
            if (k > 0.82) v.skew = (v.skew || 0) + Math.sin(t * 70) * 0.03;
            cnt('wu');
          } else if (st === 'strike') {   // smear on the first half of the strike, snap forward
            const k = cl((e.st || 0) / (d.strike || 0.15), 0, 1), S = SM[d.spr];
            if (S && k < 0.55) { for (const key of ['a2L', 'a2R']) { const f = S[key]; if (f && v.tex === f.base) { v.tex = f.n; cnt('smear'); break; } } }
            v.w *= 1 + 0.08 * (1 - k); v.h *= 1 - 0.05 * (1 - k); v.lean = (v.lean || 0) + 0.12 * (1 - k);
          } else if (st === 'recover') {   // follow-through: overshoot, hold, then settle with a small spring
            const R = d.recover || 0.5, s = e.st || 0, k = cl(s / R, 0, 1);
            const sp = Math.exp(-5 * k) * Math.cos(k * 11);
            v.lean = (v.lean || 0) + 0.16 * sp; v.skew = (v.skew || 0) + (e.side || 1) * 0.07 * sp;
            v.h *= 1 - 0.04 * Math.max(0, sp); cnt('rec');
          }
        }
        if (M.k.hit && e.hurtT > 0 && st !== 'down') {   // impact squash, recoil away from the hero, damped spring
          const mx = e.hurtMax || 0.3, k = cl(1 - e.hurtT / mx, 0, 1), big = e.hurtBig ? 1.5 : 1;
          const imp = k < 0.18 ? 1 - k / 0.18 * 0.4 : 0.6 * Math.exp(-7 * (k - 0.18)) * Math.cos((k - 0.18) * 16);
          v.w *= 1 + 0.10 * imp * big; v.h *= 1 - 0.09 * imp * big;
          v.skew = (v.skew || 0) + (e.hurtSide || 1) * 0.16 * imp * big * (d.fly ? 2 : 1);
          v.lean = (v.lean || 0) - 0.14 * imp * big;
          if (typeof P !== 'undefined' && P) { const dx = e.x - P.x, dy = e.y - P.y, L = Math.hypot(dx, dy) || 1, o = 0.09 * big * Math.max(0, imp); v.x += dx / L * o; v.y += dy / L * o; }
          if (d.fly) v.z += 0.06 * imp;
          cnt('hit');
        }
        if (M.k.walk && st === 'chase' && !d.fly && !(e.hurtT > 0)) {   // weight on foot contact, upper body lags the step
          const ph = e.walk || 0, c = 1 - Math.min(1, Math.abs(Math.sin(ph)) / 0.3);
          v.h *= 1 - 0.035 * c; v.w *= 1 + 0.03 * c; v.z -= 0.012 * c * v.h;
          v.skew = (v.skew || 0) + 0.035 * Math.sin(ph - 0.9);
          cnt('walk');
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndA20 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    return true;
  };
  let n = 0; const go = () => { let ok = false; try { ok = install(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); };
  setTimeout(go, 6500);
})();
