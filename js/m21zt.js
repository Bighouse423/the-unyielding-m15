// ===== m21zt: one crisp text format everywhere.
// The 8px bitmap font has 1px strokes, so any fractional scale (0.7-0.9 or 1.15/1.25) dropped or doubled
// pixel rows ("the S is cut through the middle"). Every text() draw now lands on an integer pixel scale:
//  - sc < 1  -> the normal 8px font if it still fits the intended width, else the same glyphs at a 6px
//               advance (columns trimmed, all rows kept), never a squashed glyph;
//  - sc > 1 non-integer -> nearest whole scale (1.15/1.25 HUD-scale text -> 1x, 1.8 -> 2x);
//  - any canvas transform with a non-integer scale -> drawn at the nearest whole scale at the same spot;
//  - bottom-right SECRETS / KILLS counter -> normal 8px font, "SECRETS 0/5" format, never shrunk.
// Draw-only: positions, values and gameplay are untouched. Kill: ?txtfix=0 (or ?m21z=0 / ?m21=0)
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('txtfix') === '0' || Q.get('m21z') === '0' || Q.get('m21') === '0';
  const M = window.M21ZT = { on: !off, n: { frac: 0, cond: 0, up: 0, xf: 0, hud: 0, split: 0 }, err: [], log: null };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(0, 5) });
  function fail(t, e) { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message ? e.message : e)); }
  if (typeof text !== 'function') { fail('init', 'no text()'); return; }
  const _t = text;
  const isInt = v => Math.abs(v - Math.round(v)) < 1e-6;
  function cond(ctx, str, x, y, col, align, sh) {
    if (window.M23T && str.indexOf(' / ') > 0) str = str.replace(/(\d) \/ (\d)/g, '$1/$2');   // m23 one counter format
    const lw = str.length * 6;
    let px = align === 'center' ? Math.round(x - lw / 2) : align === 'right' ? Math.round(x - lw) : Math.round(x);
    const cw = (ctx.canvas && ctx.canvas.width) || W;
    if (px + lw > cw - 2) px = cw - 2 - lw; if (px < 2) px = 2;
    tfDrawCond(ctx, str, px, Math.round(y), col, sh === undefined ? '#1a0612' : sh);
    M.n.cond++; return lw;
  }
  function hudCounter(ctx, str, x, y, col, align, sh) {
    // "SECRETS 0 / 5" -> "SECRETS 0/5"; 8px glyphs, right edge unchanged, left edge stays clear of the off-hand slot (x 380)
    str = str.replace(/\s*\/\s*/, '/'); M.n.hud++;
    const room = x - 382;
    if (str.length * 8 <= room) return _t(ctx, str, x, y, col, align, 1, sh);
    const sp = str.indexOf(' '), lab = str.slice(0, sp), val = str.slice(sp + 1);
    if ((lab.length + val.length) * 8 + 4 <= room + 2) {   // tighter gap between label and numbers, same font
      M.n.split++;
      const vw = _t(ctx, val, x, y, col, 'right', 1, sh);
      _t(ctx, lab, x - vw - 4, y, col, 'right', 1, sh); return vw + 4 + lab.length * 8;
    }
    return _t(ctx, str, x, y, col, align, 1, sh);
  }
  const fixed = function (ctx, str, x, y, col, align, sc, sh) {
    if (!M.on || !ctx) return _t.apply(this, arguments);
    try {
      str = String(str); let s = sc == null ? 1 : +sc; if (!(s > 0)) s = 1;
      if (M.log) M.log.push([str.slice(0, 40), +s.toFixed(3), align || 'left', G.state, ctx.getTransform ? +ctx.getTransform().a.toFixed(3) : 1]);
      if (align === 'right' && x === W - 6 && /^(SECRETS|KILLS) \d/.test(str)) return hudCounter(ctx, str, x, y, col, align, sh);
      // a scaled canvas transform (zooming banners etc.): draw at the nearest whole scale in device pixels
      let tf = null;
      if (ctx.getTransform) { const m = ctx.getTransform(); if (!m.b && !m.c && m.a > 0 && Math.abs(m.a - m.d) < 1e-6 && !isInt(m.a)) tf = m; }
      if (tf) {
        const k = tf.a, want = k * s, ks = Math.max(1, Math.round(want));
        const dx = tf.a * x + tf.e, dy = tf.d * y + tf.f;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        try { M.n.xf++; return _t(ctx, str, Math.round(dx), Math.round(dy), col, align, ks, sh); } finally { ctx.restore(); }
      }
      if (isInt(s)) return _t(ctx, str, x, y, col, align, s, sh);
      M.n.frac++;
      if (s > 1) { M.n.up++; return _t(ctx, str, x, y, col, align, Math.max(1, Math.round(s)), sh); }
      // s < 1: keep roughly the width the caller laid out for
      const want = str.length * 8 * s;
      if (str.length * 8 <= want * 1.12 + 3 || typeof tfDrawCond !== 'function') return _t(ctx, str, x, y, col, align, 1, sh);
      // m23: a centred prompt sub-line under a 300px plate reads in the normal font whenever it fits (Kill: ?m23small=0)
      if (window.M23 && M23.k.small && align === 'center' && x === W / 2 && s >= 0.75 && str.length * 8 <= 288) return _t(ctx, str, x, y, col, align, 1, sh);
      return cond(ctx, str, x, y, col, align, sh);
    } catch (e) { fail('text', e); return _t.apply(this, arguments); }
  };
  for (const k of Object.keys(_t)) fixed[k] = _t[k];
  fixed._m21zt = 1;
  text = fixed;
})();
