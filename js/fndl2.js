// ===== fndL2: CLEAN LOOK II (owner pt694u "going in the right direction make it even better"). Builds on fndL1 (needs it; only acts while the
// clean preset is active = fndL1 on + GLOW & COLOUR FX OFF). VISUAL ONLY: no gameplay, no RNG, no saves, no menu/settings changes.
//   aura  : extra punch on every sword in hand - a few cached additive glow blobs along the blade in the weapon's colour (Emberbrand warmest,
//           flickering, strongest). Starts above the guard so the hand art is untouched. No bloom.
//   eyes  : the m34 enemy eyes glow in the dark again (m34's own pass, run with FX on for the sprite pass only; m10b's world pass stays off)
//   pick  : pickups get a second soft halo (only pickups you can see and that are not inside a secret room). Nothing is added for secrets,
//           cracked or hidden walls.
//   mood  : per-stage colour mood at 35% of the old grade (the stage's own shadow/highlight split tone) + a mild S-curve for contrast and
//           definition on walls/floors. One per-channel table lookup over the world pixels (no fog, no saturation wash, no LUT banding).
//   vig   : a very light vignette (one cached canvas blit) for focus.
// Flags: ?fndL2=0 (master = fndL1 look) | ?fndL2aura=0 | ?fndL2eyes=0 | ?fndL2pick=0 | ?fndL2mood=0 | ?fndL2vig=0
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndL2') || !window.FNDL1 || !FNDL1.on;
  const M = window.FNDL2 = { v: 'fndL2a', on: !off, k: {}, n: { aura: 0, eyes: 0, pick: 0, mood: 0, vig: 0 }, err: [], ms: { mood: 0, eyes: 0, aura: 0 } };
  for (const k of ['aura', 'eyes', 'pick', 'mood', 'vig']) M.k[k] = !off && !z('fndL2' + k);
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  M.st = () => ({ v: M.v, on: M.on, k: M.k, n: M.n, err: M.err, clean: CLEAN, ms: { mood: +M.ms.mood.toFixed(3), eyes: +M.ms.eyes.toFixed(3), aura: +M.ms.aura.toFixed(3) } });
  let CLEAN = false;
  if (off) return;
  const ema = (k, a) => { M.ms[k] = M.ms[k] * 0.95 + (performance.now() - a) * 0.05; };
  try { const _r = render; render = function () { CLEAN = !FX.on && FNDL1.on; return _r.apply(this, arguments); }; } catch (e) { fail('render', e); }

  // ---------- aura ----------
  try {
    if (true) {
      const COL = { fire: [255, 120, 30], base: [170, 100, 255], frost: [110, 210, 255], storm: [150, 150, 255], crimson: [255, 60, 90], skull: [100, 255, 140],
        axe: [255, 110, 50], rapier: [255, 90, 170], ruby: [255, 60, 110], great: [255, 140, 90], void: [180, 80, 255] };
      const GC = {};
      const blob = (k) => { if (GC[k]) return GC[k]; const c = COL[k] || COL.base, s = 32, cv = document.createElement('canvas'); cv.width = cv.height = s; const x = cv.getContext('2d');
        const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(' + c + ',0.9)'); g.addColorStop(0.4, 'rgba(' + c + ',0.35)'); g.addColorStop(1, 'rgba(' + c + ',0)');
        x.fillStyle = g; x.fillRect(0, 0, s, s); return (GC[k] = cv); };
      const _w = window.wpnFX;
      window.wpnFX = function (ctx, name, kind, X, Y, R, S, VFY_, t) {
        const r = _w ? _w.apply(this, arguments) : undefined;
        if (!M.k.aura || !CLEAN || G.state === 'title') return r;
        const a = performance.now();
        try {
          const fire = kind === 'fire', pose = [X, Y, R, S / VSC], sw = P.sw ? 1 : 0, img = blob(kind);
          const base = fire ? 0.38 : 0.24, rad = (fire ? 17 : 12) * (S / VSC);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 5; i++) {
            const u = 0.42 + i * 0.14, p = tipOf(pose, u);
            const fl = fire ? 0.8 + 0.2 * Math.sin(t * 11 + i * 1.9) * Math.sin(t * 4.3 + i) : 0.85 + 0.15 * Math.sin(t * 2.6 + i * 0.8);
            ctx.globalAlpha = Math.min(1, (base + sw * 0.12) * fl); const rr = rad * (1 + 0.15 * sw);
            ctx.drawImage(img, p[0] - rr, p[1] - rr, rr * 2, rr * 2);
          }
          ctx.restore(); M.n.aura++;
        } catch (e) { fail('aura', e); }
        ema('aura', a); return r;
      };
    }
  } catch (e) { fail('aura0', e); }

  // ---------- eyes (m34) : FX on for the sprite pass only, m10b's world pass held off ----------
  try {
    if (typeof drawSprites === 'function') {
      const _ds = drawSprites;
      drawSprites = function () {
        if (!M.k.eyes || !CLEAN || FX.on || G.state === 'title') return _ds.apply(this, arguments);
        const R = window.M10R, ro = R ? R.on : null, a = performance.now();
        FX.on = true; if (R) R.on = false; M.n.eyes++;
        try { return _ds.apply(this, arguments); } finally { FX.on = false; if (R) R.on = ro; ema('eyes', a); }
      };
    }
  } catch (e) { fail('eyes0', e); }

  // ---------- pick: second soft halo on visible pickups (never in secret rooms) ----------
  try {
    if (typeof collectSprites === 'function') {
      const secretAt = (x, y) => { const R = LEVEL && LEVEL.rooms; if (!R) return false; for (const r of R) if (r.kind === 'secret' && x >= r.x0 && x < r.x1 + 1 && y >= r.y0 && y < r.y1 + 1) return true; return false; };
      const _cs = collectSprites;
      collectSprites = function (cam) {
        const S = _cs.apply(this, arguments);
        if (!M.k.pick || !CLEAN || !Array.isArray(S) || G.state !== 'play' || !G.pickups || !(Engine.tex && Engine.tex.glow_w)) return S;
        try {
          let n = 0;
          for (const p of G.pickups) {
            if (p.taken || n >= 12) continue; const d = Math.abs(p.x - P.x) + Math.abs(p.y - P.y); if (d > 14) continue;
            if (secretAt(p.x, p.y) || !losCells(P.x, P.y, p.x, p.y)) continue;
            const D = (typeof PICK !== 'undefined' && PICK[p.type]) || {}, c = D.gc || [255, 220, 120];
            S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.35, w: 1.5, h: 1.5, add: true, alpha: 0.2 + 0.06 * Math.sin(p.t * 4), lit: false, shadow: false, tint: [c[0], c[1], c[2], 1] }); n++;
          }
          M.n.pick += n;
        } catch (e) { fail('pick', e); }
        return S;
      };
    }
  } catch (e) { fail('pick0', e); }

  // ---------- mood: per-stage split tone at 35% + mild S-curve, per-channel tables over the world pixels ----------
  try {
    if (true) {
      let grd = null, key = null; const TR = new Uint32Array(256), TG = new Uint32Array(256), TB = new Uint32Array(256); const RG = new Uint32Array(65536);
      M.K = 0.35; M.S = 0.12;
      const build = () => {
        const g = grd || {}, SH = g.sh || [0.035, -0.02, 0.13], HI = g.hi || [0.035, 0.012, -0.03], k = JSON.stringify([SH, HI, M.K, M.S]); if (k === key) return; key = k;
        const sm = x => x * x * (3 - 2 * x);
        for (let v = 0; v < 256; v++) {
          const l = v / 255, sh = (1 - l) * (1 - l) * (1 - l), hi = l * l, o = [0, 1, 2].map(c => { let y = l + M.K * (sh * SH[c] + hi * HI[c]); y = y < 0 ? 0 : y > 1 ? 1 : y; y = y + M.S * (sm(y) - y); return Math.max(0, Math.min(255, Math.round(y * 255))); });
          TR[v] = o[0]; TG[v] = o[1] << 8; TB[v] = o[2] << 16;
        }
        for (let i = 0; i < 65536; i++) RG[i] = TR[i & 255] | TG[i >> 8];   // one lookup for red+green (HD: ~35% cheaper than 3 lookups)
      };
      if (typeof buildLUT === 'function') { const _bl = buildLUT; buildLUT = function (g) { grd = g || null; return _bl.apply(this, arguments); }; }
      M.rebuild = () => { key = null; build(); };
      const _pf = postFX;
      postFX = function () {
        const r = _pf.apply(this, arguments);
        if (M.k.mood && CLEAN && !FX.on && G.state !== 'title' && typeof PIX !== 'undefined' && PIX) {
          const a = performance.now();
          try { build(); const N = EW * EH, X = PIX; for (let i = 0; i < N; i++) { const q = X[i]; X[i] = 0xff000000 | RG[q & 65535] | TB[(q >> 16) & 255]; } M.n.mood++; } catch (e) { fail('mood', e); }
          ema('mood', a);
        }
        return r;
      };
    }
  } catch (e) { fail('mood0', e); }

  // ---------- vig: very light vignette, one cached blit before the overlay layers ----------
  try {
    if (typeof drawSlashes === 'function') {
      let V = null;
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const g = x.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
        g.addColorStop(0, 'rgba(12,0,22,0)'); g.addColorStop(0.75, 'rgba(12,0,22,0.1)'); g.addColorStop(1, 'rgba(8,0,16,0.26)'); x.fillStyle = g; x.fillRect(0, 0, W, H); return c; };
      const _sl = drawSlashes;
      drawSlashes = function (ctx) {
        if (M.k.vig && CLEAN && !FX.on && G.state !== 'title') { try { if (!V || V.width !== W) V = mk(); ctx.drawImage(V, 0, 0, W, H); M.n.vig++; } catch (e) { fail('vig', e); } }
        return _sl.apply(this, arguments);
      };
    }
  } catch (e) { fail('vig0', e); }
})();
