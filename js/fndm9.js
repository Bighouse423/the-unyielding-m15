// ===== fndM9 (fndS9 round, owner pt719u/pt720u "get it to a 10", proposal 4): attack poses for the floor bosses and the
// attack names fndM8 left on the plain frame (spears, skulls, nova, erupt, brood, howl, throw, drop, rubble ...).
//   ?fndM9=0  off = fndS8a (also ?fndS9=0). The poses are fndM8's: built only from each boss's own pixels, same scale.
// Floor bosses keep their attack in e.m20a.k (charge, lane, swing, submerge, rain, ring, summon, traps, volley).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndM9') || z('fndS9');
  const M = window.FNDM9 = { v: 'fndM9a', on: !off, n: {}, err: [] };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice() });
})();
