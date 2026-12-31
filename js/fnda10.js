// ===== fndA10 (fndS10 round, owner pt719u/pt720u "get it to a 10", proposal 3): cheaper additive glow sprites in HD.
//   ?fndA10=0  off = fndS9a (also ?fndS10=0)
// The soft 'glow_w' additive sprites (torch and spell halos, ~23 a frame on stage 1, 1.4 ms) are shaded once per 2x2 HD block
// instead of once per HD pixel: same texture, same light/tint/haze/alpha maths, same depth test and additive blend per pixel.
// The halo is a smooth gradient, so sampling it on the 2x grid (the classic pixel grid) is a sub-classic-pixel difference.
// Anything unusual (rotation, warp, lit, entity, blood, snapped columns, classic resolution) goes through the normal path.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndA10') || z('fndS10');
  const M = window.FNDA10 = { v: 'fndA10a', on: !off, n: { fast: 0, slow: 0 }, err: [] };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const CK = new Float64Array(30);
  const SUB_DEF = [0, 0, 1, 1];
  function fast(cam, s) {
    const alpha = s.alpha === undefined ? 1 : s.alpha;
    if (alpha < 0.004) return;
    const t = Engine.tex[s.tex]; if (!t) return;
    const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), rx = s.x - cam.x, ry = s.y - cam.y;
    const depth = rx * dx + ry * dy; if (depth < 0.15) return;
    const lat = -rx * dy + ry * dx, hor = EH / 2 + cam.pitch, sc = EP / sprNearD(s, depth);
    const sw = s.w * sc, sh = s.h * sc, cx = EW / 2 + lat * sc, yTop = hor - (s.z + s.h - cam.eye) * sc;
    const x0 = Math.max(0, Math.floor(cx - sw * 0.5)), x1 = Math.min(EW, Math.ceil(cx + sw * 0.5));
    const y0 = Math.max(0, Math.floor(yTop)), y1 = Math.min(EH, Math.ceil(yTop + sh));
    if (x1 <= x0 || y1 <= y0) return;
    const occN = typeof OCC_N !== 'undefined' ? OCC_N : 0;
    for (let k = 0; k < occN; k++) { const o = OCC[k]; if (o[0] <= y0 && o[1] >= y1 && o[2] <= x0 && o[3] >= x1) return; }
    const L0 = 1 + (s.glow || 0);
    let hk = depth * HZR; if (hk > HZM) hk = HZM; if (s.noHaze) hk = 0;
    const sub = s.sub || SUB_DEF, su0 = sub[0] * t.w, suw = (sub[2] - sub[0]) * t.w, sv0 = sub[1] * t.h, svh = (sub[3] - sub[1]) * t.h;
    const flip = !!s.flip, rimK = s.rim === undefined ? 0 : s.rim, flash = s.flash || 0, tint = s.tint, t3 = tint ? tint[3] : 0;
    for (let code = 0; code < 5; code++) {
      const o = code * 6;
      for (let ch = 0; ch < 3; ch++) {
        let k, c;
        if (code === 2) { if (flash) { k = 1 - flash; c = 255 * flash; } else { k = ch === 2 ? 0.8 : 0.7; c = L0 * (ch === 0 ? 10 : ch === 1 ? 4 : 18); } }
        else {
          if (code === 1) { k = 1.5; c = 30; } else { k = L0; c = 0; }
          if (code === 3) c += rimK * (flip ? RW[3] * RW[ch] : RC[3] * RC[ch]);
          else if (code === 4) c += rimK * (flip ? RC[3] * RC[ch] : RW[3] * RW[ch]);
          if (tint) { k *= 1 - t3; c = c * (1 - t3) + tint[ch] * t3; }
          if (flash) { k *= 1 - flash; c = c * (1 - flash) + 255 * flash; }
        }
        k *= 1 - hk; c = c * (1 - hk) + HZ[ch] * hk;
        CK[o + ch] = k; CK[o + 3 + ch] = c;
      }
    }
    const tw = t.w, td = t.d, invSw = 1 / sw, invSh = 1 / sh;
    const spans = typeof texSpans === 'function' ? texSpans(s.tex, t) : null;
    for (let r = y0; r < y1; r += 2) {
      let v = (r + 0.5 - yTop) * invSh; if (v < 0 || v >= 1) { v = (r + 1.5 - yTop) * invSh; if (r + 1 >= y1 || v < 0 || v >= 1) continue; }
      const ty = (sv0 + v * svh) | 0, tyRow = ty * tw, r2 = r + 1 < y1, rb = r * EW;
      let cs = x0, ce = x1;
      if (spans) {
        const f = spans[ty * 2], l = spans[ty * 2 + 1]; if (f > l) continue;
        let A = (f - su0) / suw, B = (l + 1 - su0) / suw; if (flip) { const tmp = 1 - B; B = 1 - A; A = tmp; }
        const lo = Math.floor(cx + (A - 0.5) * sw) - 1, hi = Math.ceil(cx + (B - 0.5) * sw) + 1;
        if (lo > cs) cs = lo; if (hi < ce) ce = hi;
        if (cs >= ce) continue;
      }
      for (let c = cs; c < ce; c += 2) {
        const c2 = c + 1 < ce;
        const i0 = rb + c, i1 = i0 + 1, i2 = i0 + EW, i3 = i2 + 1;
        const p0 = ZB[i0] > depth, p1 = c2 && ZB[i1] > depth, p2 = r2 && ZB[i2] > depth, p3 = r2 && c2 && ZB[i3] > depth;
        if (!p0 && !p1 && !p2 && !p3) continue;
        let u = (c + 0.5 - cx) * invSw + 0.5; if (u < 0 || u >= 1) { u = (c + 1.5 - cx) * invSw + 0.5; if (!c2 || u < 0 || u >= 1) continue; }
        const ti = tyRow + ((su0 + (flip ? 1 - u : u) * suw) | 0);
        const p = td[ti], a = p >>> 24; if (a < 4) continue;
        const o = a === 251 ? 12 : a === 250 ? 6 : a === 252 ? 18 : a === 253 ? 24 : 0;
        const aa = a >= 250 ? alpha : alpha * (a / 255);
        const R0 = ((p & 255) * CK[o] + CK[o + 3]) * aa, G0 = (((p >> 8) & 255) * CK[o + 1] + CK[o + 4]) * aa, B0 = (((p >> 16) & 255) * CK[o + 2] + CK[o + 5]) * aa;
        if (R0 < 0.5 && G0 < 0.5 && B0 < 0.5) continue;
        if (p0) { const q = PIX[i0]; let R = (q & 255) + R0, G_ = ((q >> 8) & 255) + G0, B = ((q >> 16) & 255) + B0; if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255; PIX[i0] = 0xff000000 | (B << 16) | (G_ << 8) | R; }
        if (p1) { const q = PIX[i1]; let R = (q & 255) + R0, G_ = ((q >> 8) & 255) + G0, B = ((q >> 16) & 255) + B0; if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255; PIX[i1] = 0xff000000 | (B << 16) | (G_ << 8) | R; }
        if (p2) { const q = PIX[i2]; let R = (q & 255) + R0, G_ = ((q >> 8) & 255) + G0, B = ((q >> 16) & 255) + B0; if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255; PIX[i2] = 0xff000000 | (B << 16) | (G_ << 8) | R; }
        if (p3) { const q = PIX[i3]; let R = (q & 255) + R0, G_ = ((q >> 8) & 255) + G0, B = ((q >> 16) & 255) + B0; if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255; PIX[i3] = 0xff000000 | (B << 16) | (G_ << 8) | R; }
      }
    }
  }
  let nP = 0;
  const hook = () => {
    if (typeof drawSprite !== 'function' || typeof EP === 'undefined' || !drawSprite._fndQ && window.FNDQ && FNDQ.on && nP < 40) { if (++nP < 600) setTimeout(hook, 100); return; }
    const _ds = drawSprite;
    window.drawSprite = drawSprite = function (cam, s) {
      if (M.on && s && s.add && s.tex === 'glow_w' && s.lit === false && RK > 1 && !s.ent && !s.entB && !s.rot && !s.skew && !s.wave && !s.legs && !s.lean && !s.snap && !(s.blood > 0) && !s._m21lod) {
        try { fast(cam, s); M.n.fast++; return; } catch (e) { if (M.err.length < 8) M.err.push(String(e && e.message || e)); M.on = false; }
      }
      return _ds.apply(this, arguments);
    };
    for (const k of Object.keys(_ds)) try { drawSprite[k] = _ds[k]; } catch (e) { }
    M.hooked = 1;
  };
  setTimeout(hook, 3200);
})();
