// ===== fndW14 (fndS14 round, owner pt721u: extend to stage 1 and its floors; same code as fndW8 gated to stage 1; ORIGINAL HEADER:) (fndS8 round, owner pt719u/pt720u, proposal 3): close-up wall smoothing on the regular stages.
//   ?fndW14=0   off = fndS7a exactly (also ?fndS8=0)
// The Abyss (fndC7) dither now on stages 2-10 and their upper/lower floors: walls closer than 2 tiles are drawn from a 4x ordered-dither
// copy of the same texture (each texel edge breaks into a fine Bayer dither of the two neighbouring texels; only colours already in
// the texture, no blur). EVERY 64x64 wall texture gets the identical treatment, so a hidden, false or breakable wall still looks
// exactly like the wall beside it. Stage 1 walls untouched (standing rule); the Abyss keeps fndC7; far walls, floors, ceilings,
// blood-decal walls and tall art untouched. No light / glow / colour FX (fndG3).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndW14') || z('fndS14');
  const M = window.FNDW14 = { v: 'fndW14a', on: !off, n: {}, err: [] };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const on = () => { try { if (!M.on || !RUN || !RUN.on || RUN.hub || G.state === 'title') return false; if (RUN.stage !== 1) return false; if (typeof abyssDepth === 'function' && abyssDepth()) return false; return true; } catch (e) { return false; } };
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function epx(a) {
    const o = new Uint32Array(256 * 256);
    for (let Y = 0; Y < 256; Y++) for (let X = 0; X < 256; X++) {
      const bx = BY[(Y & 3) * 4 + (X & 3)], byy = BY[(X & 3) * 4 + ((Y + 2) & 3)];
      const u = (X + 0.5) / 4 + ((bx + 0.5) / 16 - 0.5) * 0.9, v = (Y + 0.5) / 4 + ((byy + 0.5) / 16 - 0.5) * 0.9;
      const tx = Math.floor(u) & 63, ty = Math.floor(v) & 63;
      o[Y * 256 + X] = a[ty * 64 + tx];
    }
    return o;
  }
  const HI = new WeakMap();
  function sig(a) { let h = 0; for (let i = 0; i < 4096; i += 97) h = (Math.imul(h, 31) + a[i]) | 0; return h; }
  function hiOf(base) { const a = base.d; let e = HI.get(a); const s = sig(a); if (!e || e.s !== s) { e = { s, hi: epx(a) }; HI.set(a, e); cnt('dither'); } return e.hi; }
  let nP = 0;
  const hook = () => {
    if (typeof drawFace !== 'function' || typeof Engine === 'undefined') { if (++nP < 600) setTimeout(hook, 100); return; }
    const _df = drawFace;
      drawFace = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb = -99, zt = 99) {
        if (!on() || d >= 2 || !def || !def.base) return _df.apply(this, arguments);
        const base = def.base;
        if (base.w !== 64 || (base.h && base.h !== 64) || !base.d || base.d.length !== 4096 || (key >= 0 && WDEC.get(key))) return _df.apply(this, arguments);
        let hi; try { hi = hiOf(base); } catch (e) { fail('epx', e); hi = null; } if (!hi) return _df.apply(this, arguments);
        // same as engine drawFace for a 64x64 wall without blood decal (tall art drawn exactly as before), sampling the 2x copy
        lightAt(hx, hy, _l);
        const sideK = side === 0 ? 1.0 : 0.86;
        let hk = d * HZR; if (hk > HZM) hk = HZM; const ik = 1 - hk;
        const lr = _l[0] * sideK * ik, lg = _l[1] * sideK * ik, lb = _l[2] * sideK * ik, ar = HZ[0] * hk, ag = HZ[1] * hk, ab = HZ[2] * hk;
        const tu = (u * 256) | 0, tall = def.tall;
        let tallU = 0;
        if (tall) { let uu = u; if (tall.span) uu = ((side === 0 ? 0 : (wint - tall.x0)) + u) / tall.span; tallU = Math.max(0, Math.min(tall.t.w - 1, (uu * tall.t.w) | 0)); }
        const hdfix54 = M54F && RK > 1 && !!(window.M20M && M20M.hdfix);
        for (let r = r0; r < r1; r++) {
          const zz = eye + (hor - (r + 0.5)) * d / EP;
          let p;
          if (tall && zz >= tall.z0 && (zz < tall.z1 || tall.rep)) { let tf = (tall.z1 - zz) / (tall.z1 - tall.z0); if (tf < 0) tf -= Math.floor(tf); const tv = Math.min(tall.t.h - 1, (tf * tall.t.h) | 0); p = tall.t.d[tv * tall.t.w + tallU]; }
          else { const fz = zz - Math.floor(zz); const tv = ((1 - fz) * 255.99) | 0; p = hi[tv * 256 + tu]; }
          let ao = 1; const hz = zz - zb; if (hz < 0.5) ao = 0.58 + 0.42 * (hz < 0 ? 0 : hz * 2);
          const tz = zt - zz; if (zt < 50 && tz < 0.35) ao *= 0.8 + 0.2 * (tz / 0.35);
          if (ao < 1) { let rr = r, cc = col; if (M54F ? hdfix54 : (window.M20M && M20M.hdfix && typeof RK === 'number' && RK > 1)) { rr = (r / RK) | 0; cc = (col / RK) | 0; } const da = ((rr + cc) & 1) ? 0.03 : 0; ao += da; shadeK(r * EW + col, p, d, lr * ao, lg * ao, lb * ao, ar, ag, ab, ik); }
          else if (INL && (p >>> 24) !== 250) {
            let R = (p & 255) * lr + ar, G_ = ((p >> 8) & 255) * lg + ag, B = ((p >> 16) & 255) * lb + ab;
            if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255;
            const ix = r * EW + col; PIX[ix] = 0xff000000 | (B << 16) | (G_ << 8) | R; ZB[ix] = d;
          }
          else shadeK(r * EW + col, p, d, lr, lg, lb, ar, ag, ab, ik);
        }
        cnt('nearCol');
      };
      for (const k of Object.keys(_df)) try { drawFace[k] = _df[k]; } catch (e) { }
    M.hooked = 1;
  };
  setTimeout(hook, 450);
})();
