'use strict';
// ===================== m22k — KILLSTOP: a kill feels like another hit (user t296u) =====================
// Kills, multi-kills and finishers no longer add their own longer freeze / slow-mo. The freeze on a killing blow is
// capped at what that same blow would freeze for if the foe had survived (weapon feel table from m11a, base 0.05/0.085);
// the multi-kill slow-mo (0.22 s) is dropped; the finisher's slow-mo (0.6 s) and impact freezes (0.14 + 0.2 s) are
// capped at one heavy hit (0.1 s). Bosses are untouched (boss deaths keep their cinematic). Whip hits (0.055 s) are
// already no longer than a sword hit (0.058 s), so they are unchanged. Damage, timings of attacks and AI are untouched.
// Kill switch: ?killstop=0 (old values).
(function () {
  const Q = new URLSearchParams(location.search);
  const OFF = Q.get('killstop') === '0' || Q.get('m22') === '0';
  const M = window.M22K = { on: !OFF, n: { kill: 0, cut: 0, slowCut: 0, fin: 0 }, err: [] };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice() });
  if (OFF) return;
  const HEAVY = 0.1; // a heavy sword hit (m11a feel)
  function normalFor(o, boss) { // the freeze this blow gets when the foe survives
    if (!o || o.dot) return 0;
    const s = o.src || '', h = !!o.heavy, k = (P.wpn && P.wpn.sword) || 'base'; let hs = 0;
    if (s === 'sword') hs = k === 'axe' ? (h ? 0.13 : 0.07) : k === 'fire' ? (h ? 0.11 : 0.062) : k === 'rapier' ? (h ? 0.09 : 0.046) : (h ? 0.1 : 0.058);
    else if (s === 'finisher') hs = HEAVY;
    else if (s === 'bash') hs = 0.08; else if (s === 'whip') hs = 0.055; else if (s === 'smite') hs = 0.06;
    else if (s === 'pistol') hs = 0.1; // the strongest pistol tier; lower tiers fall back to the base 0.05/0.085
    if (boss) hs *= 0.7;
    return Math.max(hs, h ? 0.085 : 0.05);
  }
  M.normalFor = normalFor;
  if (typeof damageEnemy === 'function') {
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const was = !!(e && e.alive), hs0 = G.hitstop || 0, sl0 = G.slow || 0;
      const r = _de.apply(this, arguments);
      try {
        if (was && e && !e.alive && !(e.d && e.d.boss) && !G.finisher) {
          M.n.kill++;
          const cap = Math.max(hs0, normalFor(o || {}, false));
          if (G.hitstop > cap) { G.hitstop = cap; M.n.cut++; }
          if (G.slow > sl0) { G.slow = sl0; M.n.slowCut++; }
        }
      } catch (er) { if (M.err.length < 9) M.err.push(String(er)); }
      return r;
    };
  }
  if (typeof startFinisher === 'function') {
    const _sf = startFinisher;
    startFinisher = function (e) { const sl0 = G.slow || 0; const r = _sf.apply(this, arguments); try { if (!(e && e.d && e.d.boss) && G.slow > Math.max(sl0, HEAVY)) { G.slow = Math.max(sl0, HEAVY); M.n.fin++; } } catch (er) { } return r; }; try { if (!/[?&]fndV3(mk)?=0(&|$)/.test(location.search)) for (const k in _sf) if (!(k in startFinisher)) startFinisher[k] = _sf[k]; } catch (e) { }   // fndV3: keep earlier hook markers (_m21i/_m21g race)
  }
  if (typeof updateFinisher === 'function') {
    const _uf = updateFinisher;
    updateFinisher = function (dt) {
      const F = G.finisher, was = F && F.done, hs0 = G.hitstop || 0, sl0 = G.slow || 0;
      const r = _uf.apply(this, arguments);
      try { if (F && F.done && !was && !(F.e && F.e.d && F.e.d.boss)) { const cap = Math.max(hs0, HEAVY); if (G.hitstop > cap) { G.hitstop = cap; M.n.cut++; } if (G.slow > Math.max(sl0, HEAVY)) G.slow = Math.max(sl0, HEAVY); } } catch (er) { }
      return r;
    };
  }
})();
