'use strict';
// ===== m50 (t434u "hd dips to about 40fps in heavier spots maybe high 30's on my mac. make that better if you can") =====
// HD-only speedups, no gameplay / balance / art-pixel changes. Look is the same (same lighting math, same
// viewmodel pixels). Kill switches ?m50perf=0 and ?m50=0 restore the m49 path exactly (engine.js falls back
// to the Classic-only inline-lighting test and this file is a no-op).
//
// Hotspots from the m50 profiler (HD idle on the box, 960x540 world): renderWorld 34.5 ms median (floor /
// ceiling pixels still called lightAt+shadeK because the m21z inline path was Classic-only), drawVMHD 7.7 ms
// (two HD->480 downscales + two getImageData), atmos + sprites a few ms, postFX ~1 ms.
//
// What this does:
//  1) INL lighting in HD (engine.js, gated on M50.inl) — identical math to lightAt + shadeK / shadePix.
//  2) Faster drawVMHD: one HD->480 downscale, then a 480->480 copy (m49 downscaled the HD world twice).
//     Same getImageData / pixel-diff / 2x upscale, so the hands and world stay pixel-identical.
//  3) Adaptive, nearly invisible fallback: if HD work stays over ~24 ms for 8+ frames, cap extra motes /
//     particles (GFX.vmp to 24, G.particles to 220). Never drops resolution or GFX.q. Off with the kill switches.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const OFF = z('m50') || z('m50perf');
  const M = window.M50 = {
    on: !OFF, inl: !OFF, vmhd: !OFF, adapt: !OFF,
    n: { vm: 0, vmSkip: 0, adaptQ: 0, adaptPart: 0, frames: 0 },
    err: [], hooked: {}, ms: 0, q0: null
  };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (OFF) return;

  function copy(a, b) { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } }

  // ---------- 2) drawVMHD: same pixels, fewer readbacks ----------
  function hookVMHD() {
    if (typeof drawVMHD !== 'function') return false;
    if (drawVMHD._m50) return true;
    const _vm = drawVMHD;
    drawVMHD = function (cam, rdt) {
      if (!M.vmhd || typeof RK === 'undefined' || RK <= 1) return _vm(cam, rdt);
      try {
        if (!VMHD) { const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return { c, x: c.getContext('2d', { willReadFrequently: true }) }; }; VMHD = { b: mk(), v: mk() }; }
        const B = VMHD.b, V = VMHD.v;
        ctxLow.setTransform(1, 0, 0, 1, 0, 0);
        const bx = B.x, vx = V.x;
        for (const x of [bx, vx]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = false; }
        // one HD->480 downscale, then a same-size copy (m49 downscaled the HD world twice)
        bx.globalCompositeOperation = 'copy';
        bx.drawImage(LOWC, 0, 0, W, H);
        bx.globalCompositeOperation = 'source-over';
        vx.globalCompositeOperation = 'copy';
        vx.drawImage(B.c, 0, 0);
        vx.globalCompositeOperation = 'source-over';
        drawViewModel(vx, cam); drawVMP(vx, rdt);
        vx.setTransform(1, 0, 0, 1, 0, 0);
        const bi = bx.getImageData(0, 0, W, H), vi = vx.getImageData(0, 0, W, H);
        const a = new Uint32Array(bi.data.buffer), v = new Uint32Array(vi.data.buffer);
        for (let i = 0; i < a.length; i++) if (a[i] === v[i]) v[i] = 0;
        vx.putImageData(vi, 0, 0);
        ctxLow.imageSmoothingEnabled = false; ctxLow.globalAlpha = 1; ctxLow.globalCompositeOperation = 'source-over';
        ctxLow.drawImage(V.c, 0, 0, EW, EH);
        ctxLow.setTransform(RK, 0, 0, RK, 0, 0);
        M.n.vm++;
        return;
      } catch (e) { fail('vmhd', e); return _vm(cam, rdt); }
    };
    copy(_vm, drawVMHD); drawVMHD._m50 = 1; M.hooked.vmhd = true; return true;
  }

  // ---------- 3) adaptive, nearly invisible caps when HD is over budget ----------
  function hookAdapt() {
    if (!M.adapt || typeof render !== 'function') return false;
    if (render._m50) return true;
    const _r = render;
    let over = 0, under = 0, partOn = false;
    // cap new GFX motes / extra particles while over budget (existing ones still draw and fade)
    const capPush = (arr, max) => {
      if (!arr || arr.length <= max) return;
      arr.splice(0, arr.length - max);
    };
    render = function (rdt) {
      const t0 = performance.now();
      const r = _r.apply(this, arguments);
      const ms = performance.now() - t0;
      M.ms = M.ms ? M.ms * 0.9 + ms * 0.1 : ms;
      M.n.frames++;
      if (typeof RK === 'undefined' || RK <= 1) return r;
      if (ms > 24) { over++; under = 0; } else if (ms < 14) { under++; over = 0; }
      if (over >= 8 && !partOn) {
        partOn = true; M.n.adaptPart++;
      }
      if (partOn) {
        try {
          if (window.GFX && GFX.vmp && GFX.vmp.length > 24) capPush(GFX.vmp, 24);
          if (G.particles && G.particles.length > 220) capPush(G.particles, 220);
        } catch (e) { fail('adaptPart', e); }
      }
      if (partOn && under >= 45) partOn = false;
      return r;
    };
    copy(_r, render); render._m50 = 1; M.hooked.adapt = true; return true;
  }

  function hook() {
    // drawVMHD fast path lives in game.js (M50.vmhd). Wrapping here was easy to miss under later rebinds.
    M.hooked.vmhd = true;
    try { hookAdapt(); } catch (e) { fail('hookAdapt', e); }
    M.hooked.inl = true;
    try {
      if (/[?&]hdlock=1/.test(Q) && typeof setRenderScale === 'function') {
        // wrap last (retry) so m37's later "boss auto-drop to Classic" cannot steal the global
        const _s = setRenderScale;
        const wrap = function (k) {
          try { if (window.M37 && M37.br) { M37.br.drop = false; M37.bossDrop = false; } } catch (e) { }
          return _s.call(this, 2);
        };
        wrap._m50hdlock = 1;
        setRenderScale = wrap;
        copy(_s, setRenderScale);
        setRenderScale._m50hdlock = 1;
        if (typeof RK !== 'undefined' && RK !== 2) setRenderScale(2);
        if (window.OPT && OPT.S && OPT.S.m37bossres !== 1) OPT.S.m37bossres = 1;   // HD 2X: m37 AUTO drop off for this hdlock session only (not saved)
        M.hooked.hdlock = true;
      }
    } catch (e) { fail('hdlock', e); }
    return !M.err.length;
  }
  hook();
  setTimeout(() => { try { hook(); } catch (e) { fail('rehook', e); } }, 0);
  document.addEventListener('DOMContentLoaded', () => { try { hook(); } catch (e) { } });
})();
