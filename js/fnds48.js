// ===== fndS48a: left wrist slightly thicker to match the right wrist (owner t842u) =====
// The left gauntlet sheets (whip fist vm_lw3d, shield fist vm_ls3d / vm_ls3d_idle) get a widened copy baked ONCE per
// live source image (WeakMap), so every outfit recolour is handled. Only the wrist cuff + the forearm below it are
// widened across the forearm's own axis (nearest-neighbour, same palette, same outline). Fingers, hand, whip and shield
// pixels are untouched. Engine.imgs is never changed persistently: the widened copy is swapped in only for the duration
// of the drawH3D call (try/finally), and m63lArm (resting shield arm pieces) is fed the widened sheet the same way.
// The left vambrace strip (vm_larm3d and derived copies) is widened by the same factor via the drawArm3 width argument.
// ?fndS48=0 disables everything.
(function () {
  const Q = location.search || '';
  if (/[?&]fndS48=0(&|$)/.test(Q)) { window.FNDS48 = { on: false }; return; }
  const num = (k, d) => { const m = new RegExp('[?&]' + k + '=([0-9.]+)').exec(Q); return m ? +m[1] : d; };
  const KW = num('fndS48w', 1.08), KS = num('fndS48s', 1.30);
  const S0 = -30, S1 = -22;
  const M = window.FNDS48 = { on: true, KW, KS, baked: 0, err: [] };
  const BAKED = new WeakMap();
  function widen(src, frames, k) {
    const F = 128, W = src.width, Hh = src.height;
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0);
    const id = x.getImageData(0, 0, W, Hh), D = id.data, S = new Uint8ClampedArray(D);
    const n = Math.floor(W / F);
    for (let i = 0; i < n; i++) {
      const f = frames[Math.min(i, frames.length - 1)], ax = f.arm[0], ay = f.arm[1];
      const dx = ax - f.c[0], dy = ay - f.c[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
      for (let Y = 0; Y < F && Y < Hh; Y++) for (let X = 0; X < F; X++) {
        const px = X + 0.5 - ax, py = Y + 0.5 - ay, s = px * ux + py * uy, t = px * nx + py * ny;
        if (s <= S0) continue;
        const kk = s >= S1 ? k : 1 + (k - 1) * (s - S0) / (S1 - S0);
        const ts = t / kk, sx = ax + s * ux + ts * nx - 0.5, sy = ay + s * uy + ts * ny - 0.5;
        const ix = Math.floor(sx + 0.5), iy = Math.floor(sy + 0.5), o = (Y * W + i * F + X) * 4;
        if (ix >= 0 && ix < F && iy >= 0 && iy < F) { const j = (iy * W + i * F + ix) * 4; D[o] = S[j]; D[o + 1] = S[j + 1]; D[o + 2] = S[j + 2]; D[o + 3] = S[j + 3]; }
        else { D[o] = 0; D[o + 1] = 0; D[o + 2] = 0; D[o + 3] = 0; }
      }
    }
    x.putImageData(id, 0, 0);
    c._src = src._src; M.baked++;
    return c;
  }
  function widened(src, name) {
    if (!src || !src.width) return src;
    let b = BAKED.get(src);
    if (b) return b;
    const frames = name === 'vm_lw3d' ? H3D.vm_lw3d.frames : H3D.vm_ls3d.frames;
    b = widen(src, frames, name === 'vm_lw3d' ? KW : KS);
    BAKED.set(src, b);
    return b;
  }
  const _d = drawH3D;
  drawH3D = function (ctx, name) {
    if (name !== 'vm_lw3d' && name !== 'vm_ls3d') return _d.apply(this, arguments);
    const I = Engine.imgs, src = I[name];
    let w; try { w = widened(src, name); } catch (e) { if (M.err.length < 10) M.err.push(String(e)); return _d.apply(this, arguments); }
    if (w === src) return _d.apply(this, arguments);
    I[name] = w;
    try { return _d.apply(this, arguments); } finally { I[name] = src; }
  };
  if (typeof m63lArm === 'function') {
    const _m = m63lArm;
    m63lArm = function (src) {
      let w = src; try { w = widened(src, 'vm_ls3d'); } catch (e) { if (M.err.length < 10) M.err.push(String(e)); }
      return _m.call(this, w);
    };
  }
  const _a3 = drawArm3;
  drawArm3 = function (ctx, img, w, sx, sy) {
    if (img && w && img !== Engine.imgs.vm_rarm3d && (img._src === 'vm_larm3d' || img === Engine.imgs.vm_larm3d)) {
      const kk = (typeof P !== 'undefined' && P.off === 'shield') ? KS : KW;
      w = [w[0], w[1], w[2] * kk];
    }
    return _a3.call(this, ctx, img, w, sx, sy);
  };
  M.widened = widened;
})();
