// ===== fndA3: animation (round 3, owner pt704u). ?fndA3=0 = fndV3. Parts: ?fndA3settle=0
// settle: a light swing that is not chained used to snap from its last key pose to the idle pose in one frame (64 px on step 1).
// Now the sword hand follows through: 0.16 s ease-out-back from the last swing pose to the live idle pose (small overshoot).
// Draw only: P.sw, hit timing, damage, input and the swing keys are untouched. Hook: game.js drawViewModel calls FNDA3.settle.
(function () {
  const Q = location.search, off = /[?&]fndA3=0(&|$)/.test(Q), fl = n => !off && !new RegExp('[?&]fndA3' + n + '=0(&|$)').test(Q);
  const M = window.FNDA3 = { on: !off, k: { settle: fl('settle') }, n: { settle: 0 }, v: 'fndA3a' };
  M.st = () => ({ on: M.on, k: M.k, n: M.n, v: M.v });
  const DUR = 0.16, SB = 0.9;
  let last = null, hold = null, T0 = -1;
  M.settle = function (pose, active, t) {
    if (!M.k.settle || !pose) return pose;
    if (active) { last = pose.slice(); T0 = -1; hold = null; return pose; }
    if (last) { hold = last; last = null; T0 = t; M.n.settle++; }
    if (T0 < 0) return pose;
    const u = (t - T0) / DUR;
    if (!(u >= 0) || u >= 1) { T0 = -1; hold = null; return pose; }
    const v = u - 1, e = 1 + (SB + 1) * v * v * v + SB * v * v;   // ease-out-back
    return [hold[0] + (pose[0] - hold[0]) * e, hold[1] + (pose[1] - hold[1]) * e, hold[2] + (pose[2] - hold[2]) * e, hold[3] + (pose[3] - hold[3]) * e];
  };
})();
