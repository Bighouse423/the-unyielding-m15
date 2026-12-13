// ===== fndL3: CLEAN LOOK III (owner pt702u "the weapon and stage effects still dont look like they were added in ... use less resources but
// let the weapons pop out more" + t703u "the stage effects with effects turned off were excellent"). Replaces fndL2 (not loaded). Needs fndL1.
// Only acts in the clean preset (fndL1 on + GLOW & COLOUR FX OFF). VISUAL ONLY: no gameplay, no RNG, no saves, no menu/settings changes.
// Stages look exactly like GLOW & COLOUR FX OFF: no tint, no vignette, no fog/mood, no extra eyes or pickup halos, and fndL1's half-strength
// torch pools are switched off too. The only world light left is fndL1's small weapon pool around you (and the existing pickup/throw glows).
//   edge  : every sword / blade weapon in hand gets a baked pixel edge: 1 px dark outline (silhouette against the stage), a 1 px dithered
//           ring in the weapon's own palette colour and a light rim on the top/left inner edge. Built ONCE per sprite x colour from the
//           sprite's alpha (cached canvas), drawn with the sword's own transform (same pixel grid, nearest-neighbour) = 1 extra drawImage.
//   flare : swings and hits flash that ring brighter (one 'lighter' draw of a cached 2 px palette ring, only while it is visible).
//   lite  : the old smooth additive blade glow (m9b WEAPON FX FULL) is drawn at LITE inside the clean look, so the blade reads as lit metal
//           instead of an airbrushed blob; Emberbrand flames (m10a) and whip glow stay. A player's own WEAPON FX OFF is respected.
//   torch : fndL1's torch pools off (the stage lighting is the FX-OFF lighting). ?fndL3torch=0 keeps them.
// Flags: ?fndL3=0 (master = fndL1 look) | ?fndL3edge=0 | ?fndL3flare=0 | ?fndL3lite=0 | ?fndL3torch=0
var __keepL3 = {}; try { for (const n of ['render','renderWorld','postFX','drawHUD','drawTitle','drawBolts','collectSprites','drawVMHD','drawViewModel','drawVMP','drawRot','damageEnemy']) __keepL3[n] = window[n]; } catch (e) { }
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndL3') || !window.FNDL1 || !FNDL1.on;
  const M = window.FNDL3 = { v: 'fndL3c', on: !off, k: {}, n: { edge: 0, flare: 0, lite: 0, built: 0 }, err: [], ms: { build: 0 } };
  for (const k of ['edge', 'flare', 'lite', 'torch']) M.k[k] = !off && !z('fndL3' + k);
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  let CLEAN = false, inVM = 0;
  M.st = () => ({ v: M.v, on: M.on, k: M.k, n: M.n, err: M.err, clean: CLEAN, ms: M.ms, tk: window.FNDL1 && FNDL1.TK });
  if (off) return;
  try { const _r = render; render = function () { CLEAN = !FX.on && FNDL1.on; return _r.apply(this, arguments); }; Object.assign(render, _r); } catch (e) { fail('render', e); }
  try { if (M.k.torch) FNDL1.TK = 0; } catch (e) { fail('torch', e); }

  // ---------- viewmodel window (+ lite) ----------
  const vmWrap = (f) => function () {
    if (!CLEAN || inVM) { inVM++; try { return f.apply(this, arguments); } finally { inVM--; } }
    const S = window.OPT && OPT.S; let w0 = null;
    if (M.k.lite && S && S.wfx === 2) { w0 = 2; S.wfx = 1; M.n.lite++; }
    inVM++;
    try { return f.apply(this, arguments); } finally { inVM--; if (w0 !== null) S.wfx = w0; }
  };
  try { if (typeof drawVMHD === 'function') drawVMHD = vmWrap(drawVMHD); if (typeof drawViewModel === 'function') drawViewModel = vmWrap(drawViewModel); } catch (e) { fail('vm', e); }

  // ---------- edge + flare: baked per-sprite pixel rings ----------
  const PAD = 3;
  // palette-matched ring colours (the game's own weapon hues, picked from the sprites' glow tones)
  const COL = { fire: [255, 136, 40], base: [176, 112, 255], frost: [120, 216, 255], storm: [160, 160, 255], crimson: [255, 72, 104], skull: [112, 255, 152],
    axe: [255, 120, 56], rapier: [255, 104, 176], ruby: [255, 72, 120], great: [255, 152, 96], void: [184, 88, 255] };
  const OUT = [16, 6, 24];
  const cache = new Map();
  function build(img, kind) {
    const a0 = performance.now();
    const w = img.width, h = img.height, W2 = w + PAD * 2, H2 = h + PAD * 2;
    const src = document.createElement('canvas'); src.width = W2; src.height = H2; const sx = src.getContext('2d', { willReadFrequently: true });
    sx.drawImage(img, PAD, PAD); const A = sx.getImageData(0, 0, W2, H2).data;
    const N = W2 * H2, m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = A[i * 4 + 3] > 60 ? 1 : 0;
    const dil = (s, eight) => { const o = new Uint8Array(N); for (let y = 1; y < H2 - 1; y++) for (let x = 1; x < W2 - 1; x++) { const i = y * W2 + x; if (s[i]) { o[i] = 1; continue; }
      if (s[i - 1] || s[i + 1] || s[i - W2] || s[i + W2] || (eight && (s[i - W2 - 1] || s[i - W2 + 1] || s[i + W2 - 1] || s[i + W2 + 1]))) o[i] = 1; } return o; };
    const d1 = dil(m, true), d2 = dil(d1, false), d3 = dil(d2, false);
    const c = COL[kind] || COL.base, hi = [Math.min(255, c[0] * 0.55 + 115), Math.min(255, c[1] * 0.55 + 115), Math.min(255, c[2] * 0.55 + 115)];
    const mk = () => { const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const x = cv.getContext('2d'); return [cv, x, x.createImageData(W2, H2)]; };
    const [ec, ex, ed] = mk(), [fc, fx, fd] = mk(), E = ed.data, F = fd.data;
    const set = (D, i, r, g, b, a) => { D[i * 4] = r; D[i * 4 + 1] = g; D[i * 4 + 2] = b; D[i * 4 + 3] = a; };
    for (let y = 1; y < H2 - 1; y++) for (let x = 1; x < W2 - 1; x++) {
      const i = y * W2 + x;
      if (m[i]) {   // inner rim: edge pixel whose top or left neighbour is outside -> light catches it
        if (!m[i - W2] || !m[i - 1]) set(E, i, hi[0], hi[1], hi[2], 165);
        continue;
      }
      if (d1[i]) { set(E, i, OUT[0], OUT[1], OUT[2], 230); set(F, i, c[0], c[1], c[2], 255); }
      else if (d2[i]) { set(E, i, c[0], c[1], c[2], ((x + y) & 1) ? 170 : 80); set(F, i, c[0], c[1], c[2], ((x + y) & 1) ? 230 : 120); }
      else if (d3[i] && ((x + y) & 1)) set(F, i, c[0], c[1], c[2], 90);
    }
    ex.putImageData(ed, 0, 0); fx.putImageData(fd, 0, 0);
    M.n.built++; M.ms.build += performance.now() - a0;
    return { edge: ec, flare: fc };
  }
  const get = (img, kind) => { let mm = cache.get(img); if (!mm) { mm = new Map(); cache.set(img, mm); } let r = mm.get(kind); if (!r) { r = build(img, kind); mm.set(kind, r); } return r; };
  // swing / hit pulse (render clock only)
  let fk = 0, lastT = 0, lastHit = -9;
  const pulse = () => {
    const now = performance.now() / 1000, dt = Math.min(0.05, Math.max(0, now - lastT)); lastT = now;
    let want = 0; if (P.sw) want = 0.45; if (G.hitstop > 0 || (G.t - lastHit) < 0.08) want = 0.95;
    fk = want > fk ? want : fk * Math.pow(0.0025, dt); return fk;
  };
  try {
    if (typeof damageEnemy === 'function') { const _de = damageEnemy; damageEnemy = function (e, dmg, o) { const r = _de.apply(this, arguments); try { if (CLEAN && o && !o.dot && (P.sw || G.finisher)) lastHit = G.t; } catch (x) { } return r; }; }
  } catch (e) { fail('hit', e); }
  try {
    if ((M.k.edge || M.k.flare) && typeof drawRot === 'function') {
      const _dr = drawRot;
      drawRot = function (ctx, img, px, py, x, y, rot, sc, alpha, op, fy) {
        const r = _dr.apply(this, arguments);
        if (CLEAN && inVM && img && px === 44 && py === 188 && !op && (alpha === undefined || alpha === 1) && G.state !== 'title') {
          try {
            const H = get(img, (P.wpn && P.wpn.sword) || 'base');
            if (M.k.edge) { _dr(ctx, H.edge, px + PAD, py + PAD, x, y, rot, sc, 1, null, fy); M.n.edge++; }
            if (M.k.flare) { const k = pulse(); if (k > 0.04) { _dr(ctx, H.flare, px + PAD, py + PAD, x, y, rot, sc, Math.min(1, k), 'lighter', fy); M.n.flare++; } }
          } catch (e) { fail('edge', e); }
        }
        return r;
      };
    }
  } catch (e) { fail('edge0', e); }
})();

// fndL3: wrappers keep the hook markers (render._m21n, drawHUD._m21p, collectSprites._m21i ...) that pubcheck and later code read
try { for (const n in __keepL3) { const o = __keepL3[n], w = window[n]; if (typeof o === 'function' && typeof w === 'function' && o !== w) for (const k of Object.keys(o)) if (!(k in w)) w[k] = o[k]; } } catch (e) { }
