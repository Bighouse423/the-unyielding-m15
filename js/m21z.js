// ===== m21z: the Baron's crypt entrance, rebuilt. Kill: ?m21z=0 / ?m21=0 (all) | ?cryptfx=0 (old floating hole + light column) | ?pwtoast=0
// cryptfx : a carved gothic arch (skull keystone, moss, cracks, iron candle brackets) standing on a worn stone apron, with
//           steps dropping through nested vault ribs to a lit door below; warm flicker from below, two iron candelabra,
//           embers drifting up. Same spot, same 20-page gate, same stand-on-the-stair trigger. Draw-only: no collision,
//           save, balance or gameplay change. ~10 sprites + one floor tile in the Chapel only.
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m21z') === '0' || Q.get('m21') === '0';
  const M = window.M21Z = { on: !off, cryptfx: !off && Q.get('cryptfx') !== '0' && !!window.M21ZART, ready: false, n: { spr: 0, tile: 0 }, err: [] };
  function fail(t, e) { if (M.err.length < 12) M.err.push(t + ': ' + (e && e.message ? e.message : e)); }
  M.st = () => ({ on: M.on, cryptfx: M.cryptfx, pwtoast: M.pwtoast, ready: M.ready, n: Object.assign({}, M.n), err: M.err.slice() });
  // pwtoast : the hidden finisher warm-up (m20m/m21b, run on every stage load) queued a real "FINISHER" toast that the
  //           m18ui toast queue showed a moment later on entering the Chapel or a stage. Drop only that one. ?pwtoast=0 = old.
  M.pwtoast = !off && Q.get('pwtoast') !== '0'; M.n.pwdrop = 0;
  if (M.pwtoast && typeof toast === 'function') {
    const _t = toast;
    toast = function (t1) {
      try { const F = G.finisher; if (t1 === 'FINISHER' && F && F.e && F.e.hidden) { M.n.pwdrop++; return; } } catch (e) { }
      return _t.apply(this, arguments);
    };
    for (const k of Object.keys(_t)) toast[k] = _t[k];
  }
  if (!M.cryptfx) { M.ready = true; return; }
  const TEX = {};
  let left = 3;
  for (const k of ['arch', 'well', 'candle']) {
    const im = new Image();
    im.onload = function () {
      try {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height); const name = 'm21z_' + k;
        Engine.imgs[name] = c; Engine.tex[name] = { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) }; TEX[k] = Engine.tex[name];
      } catch (e) { fail('load', e); }
      if (--left === 0) M.ready = !!(TEX.arch && TEX.well && TEX.candle);
    };
    im.onerror = function () { fail('load', k); if (--left === 0) M.ready = false; };
    im.src = 'data:image/png;base64,' + M21ZART[k];
  }
  const ent = () => { try { return (RUN.hub && window.M20 && M20.FL && !M20.FL.cur && M20.CRYPT && M20.CRYPT.ent) || null; } catch (e) { return null; } };
  M.mode = 2;   // perf A/B in tests: 0 = old look, 1 = arch + tile only, 2 = full
  M.active = () => M.cryptfx && M.ready && M.mode > 0 && !!ent();
  // floor: the entrance cell gets the stone apron tile (re-applied whenever the Chapel is rebuilt)
  function tileTick() {
    const E = ent(); if (!E || !M.ready) return;
    const ci = cellAt(E.x, E.y); if (ci < 0) return;
    // m21art swaps floor textures for its dressed copies (t.m21src = original): accept those, never push twice
    const mine = t => t === TEX.well || (t && t.m21src === TEX.well);
    let idx = mine(FLOORTEX[FT[ci]]) ? FT[ci] : FLOORTEX.findIndex(mine);
    if (idx < 0) { if (FLOORTEX.length >= 255) return; FLOORTEX.push(TEX.well); idx = FLOORTEX.length - 1; }
    if (FT[ci] !== idx) { M.prevFT = FT[ci]; FT[ci] = idx; M.n.tile++; }
  }
  // flanking candelabra: either side of the doorway, a step out toward the nave, only on open floor
  let side = null, sideKey = '';
  function sides(E) {
    const k = E.x + ',' + E.y; if (k === sideKey) return side; sideKey = k; side = [];
    let ax = E.x - 10.5, ay = E.y - 4.5; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
    for (const s of [-1, 1]) {
      const x = E.x - ay * s * 1.0 + ax * 0.4, y = E.y + ax * s * 1.0 + ay * 0.4, c = cellAt(x, y);
      if (c >= 0 && !SOLID[c] && Math.abs(floorAt(x, y) - E.z) < 0.05) side.push({ x, y });
    }
    return side;
  }
  const glow = (S, x, y, z, w, h, al, c) => S.push({ tex: 'glow_w', x, y, z, w, h, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
  const AW = 1.32, AH = 1.98, CW = 0.55, CH = 1.0;
  function sprites(S, cam) {
    const E = ent(); if (!E) return;
    const t = G.time || 0, z = E.z;
    const fl = (f, p) => 0.82 + 0.1 * Math.sin(t * f + p) + 0.08 * Math.sin(t * f * 2.7 + p * 1.7);
    // toward the camera, so the glows draw over the arch
    let tx = cam.x - E.x, ty = cam.y - E.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang);
    const n0 = S.length;
    S.push({ tex: 'm21z_arch', x: E.x, y: E.y, z, w: AW, h: AH, lit: true, glow: -0.28 });
    if (M.mode < 2) { M.n.spr = S.length - n0; return; }
    // light from below: in the doorway and spilling over the threshold
    glow(S, E.x + tx * 0.06, E.y + ty * 0.06, z + AH * 0.2, AW * 0.3, AH * 0.3, 0.30 * fl(5, 0), [255, 150, 60]);
    // the arch's two candle brackets (texel 5 / 58 of 64, flame at row 38 of 96)
    for (const s of [-1, 1]) {
      const off = s * (26.5 / 64) * AW;
      glow(S, E.x + rx * off + tx * 0.07, E.y + ry * off + ty * 0.07, z + AH * (1 - 38.5 / 96) - 0.12, 0.34, 0.34, 0.5 * fl(9, s), [255, 190, 90]);
    }
    for (const p of sides(E)) {
      S.push({ tex: 'm21z_candle', x: p.x, y: p.y, z, w: CW, h: CH, lit: true });
      glow(S, p.x + tx * 0.03, p.y + ty * 0.03, z + CH * (1 - 4 / 36), 0.7, 0.32, 0.45 * fl(8, p.x), [255, 185, 90]);
    }
    // embers drifting up out of the stair
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.28 + i * 0.25) % 1, a = i * 2.4 + t * 0.5;
      glow(S, E.x + tx * 0.12 + Math.cos(a) * 0.16 * ph, E.y + ty * 0.12 + Math.sin(a) * 0.16 * ph, z + 0.1 + ph * 1.5, 0.05, 0.05, 0.8 * Math.sin(ph * Math.PI), [255, 170, 70]);
    }
    M.n.spr = S.length - n0;
  }
  function hook() {
    if (typeof collectSprites !== 'function' || collectSprites._m21z) return !!(collectSprites && collectSprites._m21z);
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try { if (M.ready && M.mode > 0 && G.state === 'play') { tileTick(); sprites(S, cam); } } catch (e) { fail('spr', e); }
      return S;
    };
    for (const k of Object.keys(_cs)) collectSprites[k] = _cs[k];
    collectSprites._m21z = 1;
    return true;
  }
  if (!hook()) { const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 50); }
})();
