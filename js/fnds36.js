// fndS36a: controller drift fix. Scaled radial deadzone on both sticks, applied at the source (navigator.getGamepads),
// so every reader (pad.js and its wrappers) gets clean axes. It also stops pad.js rest calibration from learning a
// deflected stick as "rest", which made the player/view drift the other way after release.
// ?fndS36dz=0 turns it off; ?fndS36dz=0.25 sets the deadzone (0.05..0.40). Default 0.22.
(function () {
  try {
    const Q = new URLSearchParams(location.search);
    const v = Q.get('fndS36dz');
    let DZ = 0.22;
    if (v !== null && v !== '' && isFinite(+v)) DZ = +v <= 0 ? 0 : Math.max(0.05, Math.min(0.40, +v));
    const S = window.FNDS36 = { on: DZ > 0, dz: DZ, ver: 'fndS36a', calls: 0, err: [] };
    if (!(DZ > 0) || typeof navigator.getGamepads !== 'function') return;
    const prev = navigator.getGamepads;
    // radial deadzone. Inside DZ -> 0. Outside, the value passes through unchanged, so pad.js's own deadzone and
    // rescale behave exactly as before for real pushes (no double deadzone, full tilt still reaches 1).
    const shape = (x, y) => (Math.hypot(x, y) < DZ ? [0, 0] : [x, y]);
    const ldz = () => { try { return (window.M21Q && M21Q.live && M21Q.moveDZ) ? M21Q.moveDZ() : 0.22; } catch (e) { return 0.22; } };
    const rdzv = () => { try { return (window.M21Q && M21Q.live && M21Q.lookDZ) ? M21Q.lookDZ() : 0.18; } catch (e) { return 0.18; } };
    const memo = new WeakMap();
    function fix(gp) {
      if (!gp || !gp.axes) return gp;
      let raw; try { raw = Array.prototype.slice.call(gp.axes); } catch (e) { return gp; }
      if (raw.length < 2) return gp;
      // rest calibration: small learned offsets (|rest| < 0.3) are drift or a stick held at connect; don't subtract them
      try { const P_ = (typeof PAD !== 'undefined') ? PAD : null; if (P_ && P_.rest && P_.connected && P_.idx === gp.index) { for (let i = 0; i < 4 && i < P_.rest.length; i++) if (Math.abs(P_.rest[i]) < 0.3) P_.rest[i] = 0; } } catch (e) { }
      const out = raw.map(x => +x || 0);
      const L = shape(+raw[0] || 0, +raw[1] || 0); out[0] = L[0]; out[1] = L[1];
      if (raw.length >= 4) { const R = shape(+raw[2] || 0, +raw[3] || 0); out[2] = R[0]; out[3] = R[1]; }
      let m = memo.get(gp);
      if (!m) {
        const proxy = new Proxy(gp, { get(t, k) { if (k === 'axes') return m.axes; const x = Reflect.get(t, k, t); return typeof x === 'function' ? x.bind(t) : x; } });
        m = { axes: out, proxy }; memo.set(gp, m);
        return proxy;
      }
      m.axes = out; return m.proxy;
    }
    navigator.getGamepads = function () {
      const list = prev.apply(this, arguments);
      try { S.calls++; const r = []; for (let i = 0; i < list.length; i++) r.push(fix(list[i])); return r; }
      catch (e) { S.err.push(String(e && e.message || e)); return list; }
    };
  } catch (e) { try { window.FNDS36 = { on: false, err: [String(e)] }; } catch (_) { } }
})();
