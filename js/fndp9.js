// ===== fndP9 (fndS9 round, owner pt719u/pt720u "get it to a 10", proposals 1-3): live HD speed, same picture.
//   ?fndP9=0  all off = fndS8a exactly (also ?fndS9=0)   ?fndP9pf=0 postFX passes back to the old loops   ?fndP9fl=0 fndP8's far-only rows
// fl: HD floor and ceiling are shaded on every other row at all distances (fndP8 did it past 2.5 tiles); near the camera a floor
//     texel already covers 2+ HD rows, so the copy lands inside the same texel (at most half a classic pixel of shift).
// hy: the adaptive ray stride (m21e) gets hysteresis. It still drops to every-2nd-ray when p95 > 22 ms, but only goes back to
//     every ray once p95 is under 15 ms, instead of flipping back after 90 frames and hitching on a burst of full-cost frames.   ?fndP9hy=0
// pf: the outline (fndR4), rim and edge (m60) passes write the same pixels in the same order without building a small array
//     per pixel (pixel-identical; the hot loops no longer allocate).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndP9') || z('fndS9');
  const M = window.FNDP9 = { v: 'fndP9a', on: !off, pf: !off && !z('fndP9pf'), fl: !off && !z('fndP9fl'), hy: !off && !z('fndP9hy'), n: {}, err: [] };
  let H = false;
  M.st = () => ({ on: M.on, pf: M.pf, fl: M.fl, hy: M.hy, heavy: H, n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  let nP = 0;
  const hook = () => {
    if (!window.M21E || typeof M21E.stride !== 'function') { if (++nP < 300) setTimeout(hook, 100); return; }
    const _s = M21E.stride;
    M21E.stride = function () {
      const r = _s.apply(this, arguments);
      try {
        if (!M.hy) { H = false; return r; }
        if (r === 2) { H = true; return r; }
        const S = (window.OPT && OPT.S) || {};
        if (r === 1 && H && S.m21ray !== 'full' && S.m21ray !== 0 && M21E.p95 >= 15) { M21E.step = 2; M.n.held = (M.n.held || 0) + 1; return 2; }
        H = false;
      } catch (e) { if (M.err.length < 8) M.err.push('hy: ' + (e && e.message || e)); }
      return r;
    };
    for (const k of Object.keys(_s)) try { M21E.stride[k] = _s[k]; } catch (e) { }
    M.hooked = 1;
  };
  hook();
})();
