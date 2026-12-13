// ===== fndV3: round 3 perf + hook-marker fix (owner pt704u; approved proposals 1-4). Status only; the changes live in the files below.
// ?fndV3=0 = old paths everywhere. Parts: ?fndV3vm=0 (m9b hand-mask dirty rect), ?fndV3flk=0 (m195perf flicker angle addition),
// ?fndV3verb=0 (m36 reverb impulse warm-up), ?fndV3mk=0 (m22c/m22w/m22k keep earlier hook markers). ?fndV3vmchk=1 = pixel check of the mask.
(function () {
  const Q = location.search, off = /[?&]fndV3=0(&|$)/.test(Q), fl = n => !off && !new RegExp('[?&]fndV3' + n + '=0(&|$)').test(Q);
  const M = window.FNDV3 = { on: !off, k: { vm: fl('vm'), flk: fl('flk'), verb: fl('verb'), mk: fl('mk') }, v: 'fndV3a' };
  M.st = () => ({ on: M.on, k: M.k, v: M.v, vm: window.FNDV3VM && FNDV3VM.n, flk: !!(window.M195 && M195.perf && M195.perf.fv3), irWarm: window.M36 && M36.n ? M36.n.irWarm || 0 : null,
    markers: { cs21i: !!(window.collectSprites && collectSprites._m21i), sf21g: !!(window.startFinisher && startFinisher._m21g) } });
})();
