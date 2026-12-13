// ===== fndP4 (fndF4 build, owner t709u): cheaper HD stage 1-2 opening, same pixels.
//   ?fndP4=0  master off = the fndG3 build exactly (also ?fndF4=0). The switch is read in js/engine.js (FP4).
// renderWorld asked the m34 per-cell override tables (M34V.w walls, M34V.f floors) once per floor span and once per wall face.
// Those are getters stacked by m34/fndG1/fndF1 (each call swaps Object.keys and re-checks caches), run ~2-4 thousand times a frame.
// fndP4 reads them once at the top of renderWorld and uses the same arrays for the frame: same textures, same pixels
// (A/B checked with a pixel hash at fixed cameras, reports/fndF4/scripts/rwbench.py).
// This file only reports state: FNDP4.st().
(function () {
  'use strict';
  const Q = location.search || '', off = /[?&](fndP4|fndF4)=0(&|$)/.test(Q);
  const M = window.FNDP4 = { v: 'fndP4a', on: !off };
  M.st = () => ({ on: M.on, engine: !!(window.FNDP4E && FNDP4E.on) });
})();
