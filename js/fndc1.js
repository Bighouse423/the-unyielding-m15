'use strict';
// ===== fndC1: crowd clutter (owner pt689u "do it all"). Big fights stacked up to ~47 damage numbers and ~2400 particles at once (stage 7
// worst: rows of RESIST / BLOCKED / WARD words over the same foes). Display only - damage, hits, foes, bosses, loot untouched; works the
// same whatever the FX setting is (the clean-look preset can switch bursts off on top of this). fndD1's 3-row bottom spread still runs
// (it lays out whatever numbers are left). Master ?fndC1=0 = fndF1 exactly. Parts:
//   ?fndC1merge=0  plain damage numbers landing on the same foe within 0.35 s add into the number already there (36 + 36 -> 72)
//   ?fndC1words=0  the same status word (RESIST, BLOCKED, WARD...) within 3 tiles and 0.6 s is shown once, not repeated over every foe
//   ?fndC1cap=0    at most 14 plain damage numbers on screen; the oldest (already fading) go first. Words / heals / shards never dropped
//   ?fndC1spark=0  once more than 900 particles are alive, every other new hit spark / blood fleck is skipped (ambient dust, embers,
//                  magic and gore chunks untouched)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndC1');
  const K = { merge: !off && !z('fndC1merge'), words: !off && !z('fndC1words'), cap: !off && !z('fndC1cap'), spark: !off && !z('fndC1spark') };
  const M = window.FNDC1 = { on: !off, k: K, n: {}, err: [], v: 'fndC1a' };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  const NUM = /^\d+$/, WORD = /^[A-Z][A-Z !]{2,}$/;
  const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r && Math.abs((a.z || 0) - (b.z || 0)) < 0.8;
  const CAP = 14;
  function tidy() {
    const L = G.dmgNums; if (!L || !L.length) return;
    for (let i = 0; i < L.length; i++) {
      const d = L[i]; if (d._c1) continue; d._c1 = 1; const s = String(d.txt);
      if (K.merge && NUM.test(s)) {
        for (let j = 0; j < L.length; j++) { const o = L[j]; if (o === d || !o._c1 || o._c1d || o.col !== d.col || o.t > 0.35 || !NUM.test(String(o.txt)) || !near(o, d, 0.7)) continue;
          o.txt = String((+o.txt) + (+s)); o.t = Math.min(o.t, 0.12); d._c1d = 1; cnt('merge'); break; }
      } else if (K.words && WORD.test(s)) {
        for (let j = 0; j < L.length; j++) { const o = L[j]; if (o === d || !o._c1 || o._c1d || o.txt !== d.txt || o.t > 0.6 || !near(o, d, 3.0)) continue; d._c1d = 1; cnt('word'); break; }
      }
    }
    let n = 0; for (let i = L.length - 1; i >= 0; i--) if (L[i]._c1d) { L.splice(i, 1); n++; }
    if (K.cap) {
      let num = []; for (const d of L) if (NUM.test(String(d.txt))) num.push(d);
      if (num.length > CAP) { num.sort((a, b) => b.t - a.t); const kill = new Set(num.slice(0, num.length - CAP)); for (let i = L.length - 1; i >= 0; i--) if (kill.has(L[i])) L.splice(i, 1); cnt('cap'); M.n.capped = (M.n.capped || 0) + kill.size; }
    }
  }
  poll(() => {
    if (typeof frameInner !== 'function' || typeof G === 'undefined' || !G.dmgNums) return false;
    const _fi = frameInner;
    frameInner = function () { try { if (G.state === 'play') tidy(); } catch (e) { fail('tidy', e); } const r = _fi.apply(this, arguments); try { if (G.state === 'play') tidy(); } catch (e) { fail('tidy2', e); } return r; };
    cp(_fi, frameInner); M.hooked = 1; return true;
  }, 3800);
  if (K.spark) poll(() => {
    if (typeof addP !== 'function' || typeof G === 'undefined' || !G.particles) return false;
    const _a = addP; let flip = 0;
    addP = function (p) {
      if (p && (p.k === 'spark' || p.k === 'blood') && G.particles.length > 900 && (flip ^= 1)) { cnt('sparkSkip'); return p; }
      return _a.apply(this, arguments);
    };
    cp(_a, addP); M.sparkHooked = 1; return true;
  }, 300);
})();
