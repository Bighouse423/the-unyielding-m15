// hz.js - m63l HIGH-REFRESH PROTOTYPE (perfwork only). ?hzinterp=1: render-state interpolation between fixed 1/60 sim steps.
// m20l fixstep runs update() in whole 1/60 s steps and render() draws the latest step, so on 144 Hz every visual value
// (camera pos/yaw/pitch, shield raise, bob, swing, foes) holds for 2 or 3 vsyncs (2,2,3,2,3...). This keeps the sim untouched
// (same steps, same hitboxes, same RNG) and only draws prev + (cur - prev) * alpha, alpha = leftover accumulator / step.
// Visual cost: the picture is up to one sim step (<=16.7 ms) behind the sim, like every interpolating engine.
(function () {
  const Q = location.search || ''; if (/[?&](hzinterp|m63p)=0(&|$)/.test(Q)) return;   // m63p #8: ON by default, but only interpolates when the display is faster than the 60 Hz sim (see HZI.hi); ?hzinterp=0 = off
  const HZ = window.HZI = { n: { steps: 0, frames: 0 }, err: [] }; const STEP = 1 / 60;
  const PF = ['x', 'y', 'z', 'ang', 'pitch', 'raise', 'bob', 'eyeOff', 'landDip', 'kick', 'rollDip', 'rollPitch', 'shieldKick'];
  const prev = {}, cur = {}; let acc = 0, have = false;
  // vsync probe: interpolate only when the display refreshes clearly faster than the 60 Hz sim (>=90 Hz). On 60 Hz it is a no-op (zero added latency, look identical).
  HZ.hi = false; HZ.iv = 16.7; { let last = 0, nn = 0; const pr = (t) => { if (last) { const d = t - last; if (d > 2 && d < 40) { HZ.iv = HZ.iv * 0.9 + d * 0.1; nn++; } } last = t; if (nn > 30) HZ.hi = HZ.iv < 11.5; requestAnimationFrame(pr); }; requestAnimationFrame(pr); }
  const EPV = new WeakMap();
  const snapPrev = () => { for (const k of PF) prev[k] = P[k]; for (const e of G.enemies) { let v = EPV.get(e); if (!v) { v = [0, 0, 0]; EPV.set(e, v); } v[0] = e.x; v[1] = e.y; v[2] = e.z; } if (P.sw) prev.swt = P.sw.t; else prev.swt = undefined; prev.sw = P.sw; have = true; };
  const poll = (fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { HZ.err.push(String(e)); ok = true; } if (!ok && ++n < 300) setTimeout(go, 100); }; go(); };
  poll(() => {
    if (typeof updatePlayer !== 'function' || typeof render !== 'function' || typeof update !== 'function' || !window.M20L || !M20L.fixstep) return false;
    setTimeout(() => {
      const _upP = updatePlayer; updatePlayer = function () { try { snapPrev(); HZ.n.steps++; } catch (e) { } return _upP.apply(this, arguments); }; Object.assign(updatePlayer, _upP);
      const _u = update; update = function (dt) { if (dt > 0) { acc += dt; if (acc > 0.25) acc = 0.25; } const s0 = HZ.n.steps; const r = _u.apply(this, arguments); acc -= (HZ.n.steps - s0) * STEP; if (acc < 0) acc = 0; return r; }; Object.assign(update, _u);
      const _r = render; render = function (rdt) {
        if (!HZ.hi || !have || G.state !== 'play' || G.paused || G.finisher) return _r.apply(this, arguments);   // finisher / hitstop camera stays exact
        const a = Math.min(1, acc / STEP), saved = [];
        for (const k of PF) { cur[k] = P[k]; const p0 = prev[k], c0 = P[k]; if (typeof c0 !== 'number' || typeof p0 !== 'number') continue;
          let d = c0 - p0; if (k === 'ang') { d = Math.atan2(Math.sin(d), Math.cos(d)); } if (Math.abs(d) > (k === 'x' || k === 'y' ? 1.5 : 1e9)) continue;   // teleports: no smear
          P[k] = c0 - d * (1 - a); }
        let swt; if (P.sw && prev.sw === P.sw && typeof prev.swt === 'number') { swt = P.sw.t; P.sw.t = swt - (swt - prev.swt) * (1 - a); }
        for (const e of G.enemies) { const v = EPV.get(e); if (!v) continue; const dx = e.x - v[0], dy = e.y - v[1]; if (dx * dx + dy * dy > 1) continue; saved.push(e, e.x, e.y, e.z); e.x -= dx * (1 - a); e.y -= dy * (1 - a); e.z -= (e.z - v[2]) * (1 - a); }
        HZ.n.frames++; HZ.alpha = a;
        try { return _r.apply(this, arguments); }
        finally { for (const k of PF) if (typeof cur[k] === 'number') P[k] = cur[k]; if (swt !== undefined && P.sw) P.sw.t = swt; for (let i = 0; i < saved.length; i += 4) { const e = saved[i]; e.x = saved[i + 1]; e.y = saved[i + 2]; e.z = saved[i + 3]; } }
      }; Object.assign(render, _r);
    }, 2500);
    return true;
  });
})();
