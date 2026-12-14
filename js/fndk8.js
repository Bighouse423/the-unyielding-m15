// ===== fndK8 (fndS8 round, owner pt719u/pt720u, proposal 4): hit-pause and flash for regular foes, sized to the foe.
//   ?fndK8=0   off = fndS7a exactly (also ?fndS8=0)      ?fndK8hs=0 no hit-pause      ?fndK8fl=0 no flash
// A landed hit on a regular foe now gets a short hit-pause sized to the foe (small 20 ms, mid 30 ms, big 40 ms; only raises a shorter
// pause, never shortens one; freezes foe and hero alike) and a brief white flash on the sprite's own flash channel (small 0.3, big 0.5).
// Bosses keep fndK7. No HP, damage, timing-window or AI change; no glow (fndG3).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndK8') || z('fndS8');
  const M = window.FNDK8 = { v: 'fndK8a', on: !off, k: {}, n: {}, err: [] };
  for (const k of ['hs', 'fl']) M.k[k] = !off && !z('fndK8' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const isBoss = e => !!(e.d.boss || e.boss || e.isBoss || (window.M20 && M20.FL && M20.FL.boss === e));
  const size = e => { const h = e.h || 1, w = e.w || 1; return h * w >= 2.2 || h >= 1.65 ? 2 : h >= 1.0 ? 1 : 0; };
  const HS = [0.02, 0.03, 0.04], FL = [0.3, 0.4, 0.5];
  const S = new WeakMap();
  function step() {
    if (typeof G === 'undefined' || !G.enemies || G.state !== 'play') return;
    for (const e of G.enemies) {
      if (!e || e.dead || !e.d || isBoss(e)) continue;
      const h = e.hurtT || 0, p = S.get(e);
      if (p !== undefined && h > p + 0.05) { const sz = size(e); if (M.k.hs && (G.hitstop || 0) < HS[sz]) { G.hitstop = HS[sz]; cnt('hs'); } if (M.k.fl) { e.flash = Math.max(e.flash || 0, FL[sz]); cnt('fl'); } }
      S.set(e, h);
    }
  }
  let nP = 0;
  const hook = () => {
    if (typeof frameInner !== 'function') { if (++nP < 600) setTimeout(hook, 100); return; }
    const _fi = frameInner;
    frameInner = function () { try { step(); } catch (e) { fail('step', e); } return _fi.apply(this, arguments); };
    for (const k of Object.keys(_fi)) try { frameInner[k] = _fi[k]; } catch (e) { }
    M.hooked = 1;
  };
  setTimeout(hook, 3300);
})();
