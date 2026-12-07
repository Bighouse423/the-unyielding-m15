'use strict';
// m64f.js - m64f fixes on top of live m64e (pin 4a008e01). Visual only. ?m64f=0 (or ?m64e=0 / ?m64d=0) = m64e exactly.
//   ?m64fghost=0  QA m64e#1  epic afterimages: the ghost COUNT is a pure function of sim steps + path length (never of render timing);
//                 no zero-movement duplicate trail points; the trail holds 120 points (was 40) so 144/240 Hz keeps the whole 2-tile path
//   ?m64fcatch=0  QA m64e#2  catch ease aims at the raise's destination (1 while blocking) instead of the stepped / hit-stop-frozen P.raise (m64e.js vraise)
//   ?m64frim=0    AD m64e    Thornwheel held rim steps rest #5a0814 -> mid #a8142a -> full #c8203a (up <0.33 / <0.66 / above), no RGB lerp (m64c.js local())
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m64f') || z('m64e') || z('m64d') || !window.M64D || !window.M64E;
  const M = { on: !off, k: {}, n: {}, err: [], v: 'm64f', tmax: 120 };
  for (const k of ['ghost', 'catch', 'rim']) M.k[k] = !off && !z('m64f' + k);
  if (off) { window.M64F_OFF = M; return; }
  window.M64F = M;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  // ---- trail: skip a point that adds no movement (frames with ~0 dt, e.g. a paused / frozen clock, used to fill the 40-point list with copies of one spot) ----
  M.skip = function (tr, T) {
    const q = tr.length ? tr[tr.length - 1] : null; if (!q) return false;
    const seg = T.wb + (T.ph === 'back' ? 100 : 0);
    if (q.seg === seg && Math.hypot(T.x - q.x, T.y - q.y) < 0.02 && Math.abs(T.z - q.z) < 0.02) { cnt('dupSkip'); return true; }
    return false;
  };
  // ---- ghost count cap: +1 per SIM step since this leg (throw / bounce / return) began; distance placement does the rest ----
  // m64e grew a cap from the previous DRAWN count, so any render-frame dip (a short trail at 144 Hz) was never refilled between sim steps.
  // Now: cap = sim steps since the leg began (M64E.sstep counts updatePlayer calls). Stateless w.r.t. rendering.
  let key = null, base = 0;
  M.cap = function (T, seg) {
    const ss = window.M64E ? M64E.sstep() : 0;
    if (key !== T || M.seg !== seg) { key = T; M.seg = seg; base = ss; cnt('leg'); }
    if (T.ph === 'out' && T.t < 0.05 && M64D.k.rel) { base = ss; return 0; }   // the arm-release window draws no ghosts (m64d RELT): the ramp starts after it, +1 per sim step like m64e at 60 Hz
    return Math.max(0, ss - base);
  };
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
})();
