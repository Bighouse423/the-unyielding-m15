'use strict';
// ===== fndF1: performance (owner pt689u "do it all": smooth the stage-change hitch, no visual change).
// Measured in normal play (in-game stage change, fade path): the stage build already sits behind fndX's black fade; the heaviest
// pure-waste item inside it was fndG1's window pass looking up texture names - every lookup copied the ~900-key texture table
// (56-77 ms per stage change, and the 43-50 ms first-frame spike after a stage loads). Output is identical (window map verified
// cell-for-cell on vs off, stages 2-10, two seeds); only the waste is gone.
// Master ?fndF1=0 = fndV1 exactly. Part:
//   ?fndF1win=0   window pass: while fndG1 rebuilds its per-stage window map, Object.keys(Engine.tex) is answered from one cached copy
//                 (re-read after M34.wallVariants, the only call in that pass that adds textures).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndF1');
  const K = { win: !off && !z('fndF1win') };
  const M = window.FNDF1 = { on: !off, k: K, n: {}, err: [], v: 'fndF1a', win: { ms: [] } };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };

  // ---------- 1. window pass ----------
  if (K.win) poll(() => {
    if (!window.FNDG1 || !FNDG1.winHooked || typeof M34V === 'undefined') return false;
    const d = Object.getOwnPropertyDescriptor(M34V, 'w'); if (!d || !d.get) return false;
    const OK = Object.keys;
    Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true, set: d.set, get() {
      if (!K.win || typeof Engine === 'undefined' || !Engine.tex) return d.get.call(M34V);
      const tx = Engine.tex; let c = null; const n0 = FNDG1.n.winBuild || 0, t0 = performance.now();
      const W = window.M34 && M34.wallVariants, hasW = typeof W === 'function';
      Object.keys = function (o) { if (o === tx) { if (!c) c = OK(o); return c; } return OK(o); };
      if (hasW) M34.wallVariants = function () { try { return W.apply(this, arguments); } finally { c = null; } };
      try { return d.get.call(M34V); }
      finally {
        Object.keys = OK; if (hasW) M34.wallVariants = W;
        if ((FNDG1.n.winBuild || 0) !== n0) { M.win.ms.push(+(performance.now() - t0).toFixed(1)); if (M.win.ms.length > 20) M.win.ms.shift(); cnt('winBuild'); }
      }
    } });
    M.winHooked = 1; return true;
  });

})();
