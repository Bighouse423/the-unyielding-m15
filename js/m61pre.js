'use strict';
// ===== m61pre (loads first). Tech only, no gameplay.
//   ?m61=0     -> all m61 off      ?m61wrf=0 -> no readback reroute      ?m61aud=0 -> keep the public-shim audio warnings
// wrf: load-time art bakes (m34/m37/m47/m48) read the same plain 2D canvas more than once, which makes Chrome log
//      "Multiple readback operations ... willReadFrequently". The 2nd+ read of a context that was NOT created with the
//      flag is copied 1:1 into one reusable flagged scratch canvas and read there: same pixels, no warning.
//      Per-frame readers (m50/m35 HD viewmodel, m12c probe) already use the flag and are untouched.
// aud: on the public pin the m51 shim deliberately rejects the title-file fetches and plays the packed copies; the
//      resulting "audio override failed ... m51pub" console warnings are expected and are dropped.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m61');
  const P = window.M61PRE = { on: !off, k: { wrf: !off && !z('m61wrf'), aud: !off && !z('m61aud'), s3: !off && !z('m61s3') }, n: { wrf: 0, aud: 0 }, err: [] };
  // m61b stage 3 palette flags live here (m56 builds its room moods before m61.js has loaded)
  P.s3pal = () => { try { return P.k.s3 && RUN && RUN.cfg && RUN.cfg.theme === 'ossuary'; } catch (e) { return false; } };
  P.s3hall = () => { try { return P.s3pal() && LEVEL && LEVEL.kind !== 'hub' && !(window.M20 && M20.FL && M20.FL.cur) && (((RUN.seed | 0) & 1) === 1); } catch (e) { return false; } };
  if (off) return;
  if (P.k.wrf) try {
    const C2 = CanvasRenderingContext2D.prototype, gc = HTMLCanvasElement.prototype.getContext, gi = C2.getImageData;
    const META = new WeakMap(); let S = null;
    HTMLCanvasElement.prototype.getContext = function (t, o) {
      const c = gc.apply(this, arguments);
      try { if (t === '2d' && c && !META.has(c)) META.set(c, { f: !!(o && o.willReadFrequently), n: 0 }); } catch (e) { }
      return c;
    };
    C2.getImageData = function (sx, sy, sw, sh) {
      const m = META.get(this);
      if (!m || m.f || ++m.n < 2 || arguments.length < 4 || this.canvas === S) return gi.apply(this, arguments);
      try {
        sx |= 0; sy |= 0; sw |= 0; sh |= 0; if (sw <= 0 || sh <= 0) return gi.apply(this, arguments);
        if (!S) { S = document.createElement('canvas'); S.width = 1; S.height = 1; S._x = gc.call(S, '2d', { willReadFrequently: true }); META.set(S._x, { f: true, n: 0 }); }
        if (S.width < sw || S.height < sh) { S.width = Math.max(S.width, sw); S.height = Math.max(S.height, sh); }
        const x = S._x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = false; x.globalCompositeOperation = 'copy';
        x.drawImage(this.canvas, sx, sy, sw, sh, 0, 0, sw, sh); x.globalCompositeOperation = 'source-over';
        P.n.wrf++; return gi.call(x, 0, 0, sw, sh);
      } catch (e) { if (P.err.length < 5) P.err.push('wrf: ' + e.message); return gi.apply(this, arguments); }
    };
  } catch (e) { P.err.push('wrf init: ' + e.message); }
  if (P.k.aud) try {
    const w = console.warn;
    console.warn = function (a, b) {
      try { if (typeof a === 'string' && /^audio override failed: /.test(a) && b && b.m51pub) { P.n.aud++; return; } } catch (e) { }
      return w.apply(this, arguments);
    };
  } catch (e) { P.err.push('aud: ' + e.message); }
})();
