// ===== fndG3: WEAPON-ONLY GLOW (owner pt707u: "basically all i want is the graphics like they are with the glow and color fx off. runs well there.
// but keep it as if the glow and color fx are turned on, but just on the main chars weapons"). VISUAL ONLY: no gameplay, RNG, save-format or menu changes.
// While GLOW & COLOUR FX is ON (the default), the world (stages, enemies, bosses, lighting, post-processing) now renders exactly like FX OFF:
// FX.on is held false from the start of render() until the hero's weapon layer, then given back for drawBolts / drawVMHD / drawViewModel / drawVMP,
// so the weapons (every sword aura + Emberbrand flames, whip glow, crossbow tier glow + bolts, swing / hit glints on the weapon) draw with the full
// FX-ON treatment, onto the weapon layer only (nothing is written to the lightmap, LUT, bloom or world buffers).
//   GLOW & COLOUR FX OFF in settings -> everything off, weapon glow too (exactly the old OFF look). ON -> weapons only. SETTINGS RESET -> ON (weapons only).
//   title screen / menus: untouched (full old look on the title backdrop). FX.on is held only from renderWorld to the weapon layer and restored before the HUD / end of render,
//   so m8 apply(), the settings label and the saved S.fx never see the temporary false.
//   mig : once per install, a saved GLOW & COLOUR FX = OFF (the old clean preset) is switched to ON so the weapon glow shows (marker S.fndG3).
// Flags: ?fndG3=0 (master: the parent build exactly) | ?fndG3world=0 (world keeps the old FX look) | ?fndG3wpn=0 (weapons get no glow = plain FX OFF) | ?fndG3mig=0
var __keepG3 = {}; try { for (const n of ['render', 'renderWorld', 'drawBolts', 'drawHUD', 'drawTitle', 'drawVMHD', 'drawViewModel', 'drawVMP']) __keepG3[n] = window[n]; } catch (e) { }
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndG3');
  const M = window.FNDG3 = { v: 'fndG3b', on: !off, k: { world: !off && !z('fndG3world'), wpn: !off && !z('fndG3wpn'), mig: !off && !z('fndG3mig') }, n: { frames: 0, wpn: 0, mig: 0 }, err: [], real: false, held: false };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  M.st = () => ({ v: M.v, on: M.on, k: M.k, n: M.n, err: M.err, fx: FX.on, held: M.held });
  if (off) return;
  // ---------- mig: the old clean preset saved FX OFF; switch it ON once so the weapon glow shows ----------
  try {
    const S = window.OPT && OPT.S;
    if (M.k.mig && S && !S.fndG3) { if (!FX.on) { FX.on = true; S.fx = true; M.n.mig = 1; } S.fndG3 = 1; try { OPT.save(); } catch (e) { } }
  } catch (e) { fail('mig', e); }
  // ---------- hold: world passes run with FX off ----------
  const giveBack = () => { if (M.held) { M.held = false; FX.on = M.real; } };
  try {
    if (typeof render === 'function' && typeof renderWorld === 'function') {
      // hold starts at renderWorld (m8 apply() runs at the top of its render wrapper, before it, and sees the real setting)
      const _rw = renderWorld;
      renderWorld = function () {
        if (M.k.world && FX.on && G.state !== 'title' && !M.held) { M.real = true; M.held = true; FX.on = false; M.n.frames++; }
        return _rw.apply(this, arguments);
      };
      Object.assign(renderWorld, _rw);
      // safety net: whatever happens inside render, FX.on is the real setting again when it returns
      const _r = render;
      render = function () { try { return _r.apply(this, arguments); } finally { giveBack(); } };
      Object.assign(render, _r);
      // the weapon layer starts at drawBolts (crossbow bolts) - FX comes back for it, the viewmodel, the whip and the HUD
      if (typeof drawBolts === 'function') { const _b = drawBolts; drawBolts = function () { if (M.held && M.k.wpn) { giveBack(); M.n.wpn++; } return _b.apply(this, arguments); }; Object.assign(drawBolts, _b); }
      // without the weapon glow (?fndG3wpn=0) FX stays held through the weapon draws and comes back before the HUD / title / menus
      for (const nm of ['drawHUD', 'drawTitle']) { const f = window[nm]; if (typeof f !== 'function') continue; const g = function () { giveBack(); return f.apply(this, arguments); }; Object.assign(g, f); if (nm === 'drawHUD') drawHUD = g; else drawTitle = g; }
    }
  } catch (e) { fail('hold', e); }
})();
