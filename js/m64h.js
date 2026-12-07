'use strict';
// m64h.js - m64h fixes on top of live m64g (pin 94e41bc9). From the TU Playtester m64g pass A. ?m64h=0 = m64g exactly.
//   ?m64hcatch=0  PT#1  clean-catch flash: ring ~2x radius, 0.48 s (was 0.30), 12 rays, trailing ring, + a 2-frame gold edge pulse and a hand bloom; the plain catch is unchanged (small)
//   ?m64htap=0    PT#2  quick LMB tap while blocking throws a short low-power toss (min hold 0.06 s; was chg0+0.05 = 0.30-0.40 s so a 150 ms tap never threw). Same for all 5 shields; charge curve above the old minimum is untouched (m63.js)
//   ?m64hset=0    PT#3  SET BONUS toast: narrow, top band (y 6), 2.8 s, fast fade the moment a fight starts / you attack (same path as the m64g toasts); never over the crosshair
//   ?m64hdn=0     PT#4  stacked damage numbers on one target: vertical stack + small x spread; numbers slide off the crosshair box
//   ?m64hclamp=0  PT#5  world-space number labels (MARKED 35 ...) clamped inside the screen with a margin
//   ?m64hperf=0   PT#7  shield flecks / hit particles: hard cap on live particles
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m64h');
  const M = window.M64H = { on: !off, k: {}, n: {}, err: [], v: 'm64h', tapMin: 0.06 };
  for (const k of ['catch', 'tap', 'set', 'dn', 'clamp', 'perf']) M.k[k] = !off && !z('m64h' + k);
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 300)) setTimeout(go, 100); }; go(); };
  const SW = () => typeof W === 'number' ? W : 480, SH = () => typeof H === 'number' ? H : 270;

  // ---------- 1. clean catch: ring + rays + bloom (palette #ffffff / #ffe9a0 / #f0c040 only, whole-pixel rects, no blur) ----------
  M.cleanFx = function (ctx, gx, gy, fx, done) {
    const ms = performance.now() - fx.t0, D = 0.48, u = ms / 1000 / D;
    if (u >= 1) { done(); return; }
    const X = Math.round(gx), Y = Math.round(gy - 4), px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    const e = 1 - (1 - u) * (1 - u), a = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
    ctx.save();
    if (ms < 34) {   // 2-frame bloom: gold edge frame + a square bloom round the fist
      const k = 1 - ms / 68, w = SW(), h = SH();
      ctx.globalAlpha = 0.30 * k; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(0, 0, w, 6); ctx.fillRect(0, h - 6, w, 6); ctx.fillRect(0, 6, 6, h - 12); ctx.fillRect(w - 6, 6, 6, h - 12);
      ctx.globalAlpha = 0.20 * k; ctx.fillStyle = '#ffffff'; ctx.fillRect(6, 6, w - 12, 3); ctx.fillRect(6, h - 9, w - 12, 3); ctx.fillRect(6, 9, 3, h - 18); ctx.fillRect(w - 9, 9, 3, h - 18);
      ctx.globalAlpha = 0.55 * k; px(X - 20, Y - 20, 40, 40, '#ffe9a0'); ctx.globalAlpha = 0.75 * k; px(X - 10, Y - 10, 20, 20, '#ffffff');
    }
    ctx.globalAlpha = Math.min(1, a * 1.15);
    const col = u < 0.22 ? '#ffffff' : u < 0.6 ? '#ffe9a0' : '#f0c040';
    const core = u < 0.2 ? 15 : u < 0.45 ? 11 : u < 0.7 ? 7 : 3; px(X - core / 2, Y - core / 2, core, core, u < 0.15 ? '#ffffff' : u < 0.55 ? '#ffe9a0' : '#f0c040');
    // main ring (2 px dots, thick): radius 8 -> 70 (m64g: 7 -> 37)
    const rr = 8 + e * 62, n = Math.max(16, Math.round(Math.PI * 2 * rr / 3));
    for (let i = 0; i < n; i++) { const t = i * Math.PI * 2 / n; px(X + Math.cos(t) * rr - 1, Y + Math.sin(t) * rr - 1, 3, 3, col); }
    // trailing inner ring
    const u2 = cl((u - 0.16) / 0.84, 0, 1), r2 = 8 + (1 - (1 - u2) * (1 - u2)) * 46; if (u > 0.16) { const n2 = Math.max(12, Math.round(Math.PI * 2 * r2 / 5)); ctx.globalAlpha = Math.min(1, a * 0.9);
      for (let i = 0; i < n2; i++) { const t = i * Math.PI * 2 / n2 + 0.13; px(X + Math.cos(t) * r2 - 1, Y + Math.sin(t) * r2 - 1, 2, 2, '#f0c040'); } ctx.globalAlpha = Math.min(1, a * 1.15); }
    // 12 rays, 4 blocks each, flying out past the ring
    const r0 = 12 + e * 54, rc = u < 0.25 ? '#ffffff' : u < 0.6 ? '#ffe9a0' : '#f0c040', bs = u < 0.4 ? 3 : 2;
    for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6 + 0.26 * (i & 1 ? 0 : 0), long = i % 3 === 0 ? 5 : 3;
      for (let j = 0; j < long; j++) px(X + Math.cos(t) * (r0 - 4 + j * 5) - bs / 2, Y + Math.sin(t) * (r0 - 4 + j * 5) - bs / 2, bs, bs, j === long - 1 ? '#ffffff' : rc); }
    ctx.restore(); cnt('cleanFx');
  };

  // ---------- 3. SET BONUS toast through the m64g top-band / fast-fade path ----------
  poll(() => {
    const G6 = window.M64G; if (!G6 || !G6.ts || !G6.fadeOf) return false;
    const _ts = G6.ts;
    G6.ts = function (o, rdt) {
      try {
        if (M.k.set && o && /^SET BONUS/.test(o.t1 || '')) {
          if (o.m64hs === undefined) { o.m64hs = 1; o.dur = Math.min(o.dur || 4.5, 2.8); cnt('set'); }
          const f = G6.fadeOf(o, rdt); if (f >= 1) { o.t = o.dur + 1; return { a: 0, tw: 250, y: 6 }; }
          let ty = (window.M20 && M20.toastY) ? M20.toastY() : 36; if (window.M64D && M64D.toastY) ty = M64D.toastY(ty);
          return { a: 0.85 * (1 - f), tw: 250, y: ty <= 36 ? 6 : ty };
        }
      } catch (e) { fail('set', e); }
      return _ts.apply(this, arguments);
    };
    return true;
  });

  // ---------- 4/5. damage numbers: stack + stagger, off the crosshair, clamped to the screen ----------
  function stack(n) {
    let k = 0; const L = G.dmgNums;
    for (let i = L.length - 2; i >= 0; i--) { const o = L[i]; if (o.t < 0.45 && Math.abs(o.x - n.x) < 0.7 && Math.abs(o.y - n.y) < 0.7 && Math.abs(o.z - n.z) < 1.2) k++; }
    n.m64hk = k; if (k) cnt('stack');
  }
  poll(() => {
    if (typeof dmgNum !== 'function') return false;
    if (!dmgNum._m51 && (M._w = (M._w || 0) + 1) < 40) return false;   // let m51 wrap first, then go over it
    const _d = dmgNum; dmgNum = function () { const r = _d.apply(this, arguments); try { if (M.k.dn && G.dmgNums.length) { const n = G.dmgNums[G.dmgNums.length - 1]; if (n && n.m64hk === undefined) stack(n); } } catch (e) { fail('dn', e); } return r; };
    cp(_d, dmgNum); return true;
  });
  M.dn = function (d, pr, sc) {
    if (!pr) return;
    try {
      const w = SW(), h = SH(), hw = String(d.txt).length * 8 * (sc || 1) / 2;
      if (M.k.dn) {
        const k = d.m64hk || 0;
        if (k) { const kk = k % 6, row = kk >> 1, side = (kk & 1) ? 1 : -1, bs = sc || 1; pr.y -= row * (8 * bs + 3); pr.x += side * (hw + 3) + ((k / 6) | 0) * 5; }   // 2 columns x 3 rows, one number per slot, slots by hit order
        const dy = pr.y - 4 - h / 2, dx = pr.x - w / 2, lim = hw + 8;   // crosshair box +-6 px
        if (Math.abs(dy) < 14 && Math.abs(dx) < lim) { const s = ss((14 - Math.abs(dy)) / 5), sg = dx === 0 ? ((d.m64hk || 0) & 1 ? 1 : -1) : (dx > 0 ? 1 : -1); pr.x += sg * (lim - Math.abs(dx)) * s; cnt('xhair'); }
      }
      if (M.k.clamp) {
        const x0 = cl(pr.x, hw + 4, w - hw - 4), y0 = pr.y < 10 && pr.y > -24 ? 10 : pr.y > h - 40 && pr.y < h + 24 ? h - 40 : pr.y;
        if (x0 !== pr.x || y0 !== pr.y) { pr.x = x0; pr.y = y0; cnt('clamp'); }
      }
    } catch (e) { fail('dn2', e); }
  };

  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
})();
