// m63pvq.js (m63p #9): ONLY the sharp-bilinear present is ON by default (equal-width game pixels at non-integer window scales). ?vqsharp=0 / ?m63p=0 = off. The other vq* prototypes stay opt-in (?vqdither=1 etc.).
// Every switch is OFF by default, so without URL flags this copy renders exactly like pin 03b03a3.
// Flags (each separate, pick any):  ?vqint=1   integer-scale crisp present (uniform pixels, letterbox)
//   ?vqsharp=1  sharp-bilinear present (fills the window, uniform pixels, only pixel edges are softened)
//   ?vqdither=1 4x4 ordered dither in front of the colour LUT (6-bit LUT banding in fog/gloom -> pixel dither)
//   ?vqmip=1    distant-wall box mips (kills moire / texel crawl on far walls; same 64px texel grid)
//   ?vqsnap=1   billboards snap to whole pixels (no sub-pixel texel swimming when you strafe)
//   ?vqall=1    all of the above except vqint (vqsharp is used instead)
// Live toggles for A/B shots: VQ.k.mip = true/false etc. No swing trails, no block light circle, no art changes.
(function () {
  const Q = location.search || '', on = k => new RegExp('[?&](' + k + '|vqall)=1(&|$)').test(Q);
  const VQ = window.VQ = { k: { int: /[?&]vqint=1(&|$)/.test(Q), sharp: !/[?&](vqsharp|m63p)=0(&|$)/.test(Q) && !/[?&]vqint=1(&|$)/.test(Q), dither: on('vqdither'), mip: on('vqmip'), snap: on('vqsnap') }, n: {}, err: [] };
  const fail = (t, e) => { if (VQ.err.length < 20) VQ.err.push(t + ': ' + (e && e.message || e)); };
  const poll = (fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 300) setTimeout(go, 100); }; go(); };

  // ---------- 1) present: integer crisp / sharp-bilinear ----------
  function present() {
    if (!(VQ.k.int || VQ.k.sharp) || typeof screen === 'undefined' || typeof W === 'undefined') return;
    const dpr = window.devicePixelRatio || 1, s = Math.min(innerWidth / W, innerHeight / H), dev = s * dpr;
    if (VQ.k.int) {
      const k = Math.max(1, Math.floor(dev + 1e-6)); const css = k / dpr;
      screen.style.width = (W * css) + 'px'; screen.style.height = (H * css) + 'px'; screen.style.imageRendering = 'pixelated';
      VQ.n.layout = { dev: +dev.toFixed(3), k, css: +css.toFixed(3) };
    } else {
      // backing store = next whole multiple of the 480x270 grid (nearest-neighbour), browser then scales that DOWN with bilinear:
      // every game pixel gets the same width, only the 1 device px at each pixel border is blended.
      const k = Math.max(1, Math.ceil(dev - 1e-6)); const bs = (typeof RK !== 'undefined' && RK > 1) ? Math.max(2, k + (k & 1)) : k;
      if (Math.abs(dev - Math.round(dev)) < 0.02) { screen.style.imageRendering = 'pixelated'; } else screen.style.imageRendering = 'auto';
      if (screen.width !== W * bs || screen.height !== H * bs) { screen.width = W * bs; screen.height = H * bs; }
      SCALE = bs; screen.style.width = (W * s) + 'px'; screen.style.height = (H * s) + 'px';
      VQ.n.layout = { dev: +dev.toFixed(3), bs, css: +s.toFixed(3) };
    }
  }
  poll(() => {
    if (!(VQ.k.int || VQ.k.sharp)) return true; if (typeof resize !== 'function') return false; if (resize._vq) return true;
    const _rz = resize; resize = function () { const r = _rz.apply(this, arguments); try { present(); } catch (e) { fail('present', e); } return r; };
    Object.assign(resize, _rz); resize._vq = 1; try { resize(); } catch (e) { } setTimeout(() => { try { resize(); } catch (e) { } }, 1500); return true;
  });
  VQ.relayout = () => { try { resize(); } catch (e) { fail('relayout', e); } };

  // ---------- 2) ordered dither right before the LUT lookup ----------
  // engine postFX reads FX.lut once, immediately before its LUT loop (after m11b gloom / pixPass). An accessor on FX.lut that is
  // armed only by the outermost postFX wrapper dithers PIX exactly at that point, once per frame.
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let armed = false, lutV = null;
  function ditherPix() {
    const w = EW, h = EH, sh = (typeof RK !== 'undefined' && RK > 1) ? 1 : 0;   // HD: dither cell = one Classic pixel (2x2) so pixel scale stays uniform
    for (let y = 0, i = 0; y < h; y++) {
      const row = ((y >> sh) & 3) << 2;
      for (let x = 0; x < w; x++, i++) {
        if (ZB[i] > 1e8) continue;   // leave the sky to its own renderer
        const o = BAY[row | ((x >> sh) & 3)] >> 2;   // 0..3 = one LUT step (the LUT keeps 6 of 8 bits)
        if (!o) continue;
        const q = PIX[i]; let r = (q & 255) + o, g = ((q >> 8) & 255) + o, b = ((q >> 16) & 255) + o;
        if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255;
        PIX[i] = (q & 0xff000000) | (b << 16) | (g << 8) | r;
      }
    }
  }
  poll(() => {
    if (!VQ.k.dither) return true;
    if (typeof FX === 'undefined' || !FX.lut || typeof postFX !== 'function' || !window.M60) return false;
    if (FX._vq) return true; FX._vq = 1; lutV = FX.lut;
    Object.defineProperty(FX, 'lut', { configurable: true, enumerable: true, set(v) { lutV = v; },
      get() { if (armed) { armed = false; try { const t = performance.now(); ditherPix(); VQ.n.dms = (VQ.n.dms || 0) * 0.9 + (performance.now() - t) * 0.1; } catch (e) { fail('dither', e); } } return lutV; } });
    setTimeout(() => { const _pf = postFX; postFX = function () { armed = !!VQ.k.dither && FX.on; try { return _pf.apply(this, arguments); } finally { armed = false; } }; }, 2500);   // after m60's poll wrapper
    return true;
  });

  // ---------- 3) distant-wall mips (box filtered, same 64-wide texel grid, so all wall indexing is unchanged) ----------
  const MIPS = new WeakMap();
  function mipOf(t, lvl) {
    let m = MIPS.get(t); if (!m) { m = []; MIPS.set(t, m); }
    if (m[lvl]) return m[lvl];
    const w = t.w, h = t.h, b = 1 << lvl, d = new Uint32Array(w * h);
    for (let y = 0; y < h; y += b) for (let x = 0; x < w; x += b) {
      let r = 0, g = 0, bl = 0, n = 0, a = t.d[y * w + x] >>> 24;
      for (let yy = y; yy < Math.min(h, y + b); yy++) for (let xx = x; xx < Math.min(w, x + b); xx++) { const q = t.d[yy * w + xx]; r += q & 255; g += (q >> 8) & 255; bl += (q >> 16) & 255; n++; }
      const v = ((a << 24) | (((bl / n) | 0) << 16) | (((g / n) | 0) << 8) | ((r / n) | 0)) >>> 0;
      for (let yy = y; yy < Math.min(h, y + b); yy++) for (let xx = x; xx < Math.min(w, x + b); xx++) d[yy * w + xx] = v;
    }
    return (m[lvl] = { w, h, d, _vqmip: lvl });
  }
  poll(() => {
    if (!VQ.k.mip) return true; if (typeof drawFace !== 'function' || !window.M38 || typeof EP === 'undefined') return false; if (drawFace._vq) return true;
    setTimeout(() => {
      const _df = drawFace;
      drawFace = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt) {
        if (!VQ.k.mip || !def || !def.base || !def.base.d) return _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);
        const tpp = def.base.w * d / EP;   // wall texels per screen pixel
        if (tpp < 1.6) return _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);
        const b0 = def.base; def.base = mipOf(b0, tpp < 3.2 ? 1 : 2);
        try { return _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt); } finally { def.base = b0; }
      };
      drawFace._vq = 1;
    }, 2500);
    return true;
  });

  // ---------- 4) billboards on whole pixels ----------
  poll(() => {
    if (!VQ.k.snap) return true; if (typeof collectSprites !== 'function') return false; if (collectSprites._vq) return true;
    setTimeout(() => {
      const _cs = collectSprites;
      collectSprites = function (cam) { const S = _cs.apply(this, arguments); if (VQ.k.snap && S) for (const s of S) if (!s.rot && !s.add && !s.wave && !s.legs) s.snap = 1; return S; }; Object.assign(collectSprites, _cs);
      collectSprites._vq = 1;
    }, 2500);
    return true;
  });
})();
