// ===== m55: Ossuary Colossus fairness (stage 3 boss). Owner OK'd (t468u). Diagnosis: not a regression (m51/m52/m53/m54 equal within bot noise),
// so this is a gentle, switchable ease toward a calmer fight. No weapon / altar / price / boon / HP changes.
//   ?m55=0          -> everything off (m54 exactly)
//   ?m55colossus=0  -> Colossus exactly as before
// What changes (Colossus only):  telegraph windows +12% (slam .85->.95, sweep .7->.78, skulls .65->.73, spikes .75->.84, charge .95->1.06, summon 1.0->1.12),
// his own hits -12% (slam 28->25, sweep 22->19, charge 30->26, skull volley / ring follow), floor hazards he calls (bone spears, bone rain, stun debris) -15%.
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m55');
  const M = window.M55 = { on: !off, k: { colossus: !off && !z('m55colossus') }, n: { wu: 0, hit: 0, haz: 0 }, err: [], hooks: {} };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  if (off || !M.k.colossus) return;
  const WU = 1.12, DMG = 0.88, HAZ = 0.85;
  function hookWU() {
    if (typeof GO_WU === 'undefined' || GO_WU.m55) return !!(typeof GO_WU !== 'undefined' && GO_WU.m55);
    for (const k of Object.keys(GO_WU)) { GO_WU[k] = Math.round(GO_WU[k] * WU * 100) / 100; M.n.wu++; }
    Object.defineProperty(GO_WU, 'm55', { value: 1, enumerable: false }); return true;
  }
  function hookHit() {
    if (typeof hurtPlayer !== 'function' || hurtPlayer._m55) return !!(typeof hurtPlayer === 'function' && hurtPlayer._m55);
    const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      try { const s = opt && opt.src; if (s && s.type === 'colossus' && typeof dmg === 'number' && dmg > 1) { dmg = Math.max(1, Math.round(dmg * DMG)); M.n.hit++; arguments[0] = dmg; } } catch (e) { fail('hit', e); }
      return _h.apply(this, arguments);
    };
    for (const k of Object.keys(_h)) try { hurtPlayer[k] = _h[k]; } catch (e) { }   // keep older builds' _mNN markers visible
    hurtPlayer._m55 = 1; return true;
  }
  function hookHaz() {
    if (typeof updateGolem !== 'function' || updateGolem._m55) return !!(typeof updateGolem === 'function' && updateGolem._m55);
    const _u = updateGolem;
    updateGolem = function (e, dt) {
      const r = _u.apply(this, arguments);
      try { const H = G.hazards; if (H && e && e.alive && e.awake) for (let i = 0; i < H.length; i++) { const h = H[i]; if (h && !h.m55 && typeof h.dmg === 'number') { h.m55 = 1; if (h.dmg > 2) { h.dmg = Math.max(1, Math.round(h.dmg * HAZ)); M.n.haz++; } } } } catch (er) { fail('haz', er); }
      return r;
    };
    for (const k of Object.keys(_u)) try { updateGolem[k] = _u[k]; } catch (e) { }
    updateGolem._m55 = 1; return true;
  }
  const todo = [['wu', hookWU], ['hit', hookHit], ['haz', hookHaz]];
  const tick = () => { for (const [k, f] of todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  tick(); let tries = 0; const iv = setInterval(() => { tick(); if (++tries > 80 || todo.every(([k]) => M.hooks[k])) clearInterval(iv); }, 80);
})();
