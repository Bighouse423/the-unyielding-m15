// ===== fndF (slice F): the shield THROW needs a FULL charge meter (owner: "you should have to charge the shield until that meter fills to be able to throw it").
// Master ?fndF=0 = the live fndE pin (0670b98f) exactly. The gate itself is in m63.js (the two release sites, same flag) so all 5 shields (wooden, Starbreaker, Thornwheel, Vesper Rose, Hollow Crown) share it.
//   release before the meter is full -> nothing is thrown: no cooldown, no re-throw lock, no stamina (the throw never starts); a small 'clink' + 'HOLD UNTIL FULL' under the crosshair
//   meter full -> existing 'glint' ping (m63) + a gold flash ring at the crosshair and a bar under it that goes bright
//   ?fndFbar=0 hides the little meter bar / flash (the held-shield ring from m63 / m64c stays); ?fndFcue=0 no fizzle sound / words
// Throw damage, speed, bounces and trails are untouched (a full-charge throw is the old lvl 1 throw). Blocking is unaffected.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndF');
  const M = window.FNDF = { on: !off, k: { bar: !off && !z('fndFbar'), cue: !off && !z('fndFcue') }, n: {}, err: [], v: 'fndFa' };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 600)) setTimeout(go, 100); }; setTimeout(go, 3600); };
  const px = (ctx, x, y, w, h) => ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const rgb = c => 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  let fzT = -9, fzSnd = -9, fullT = -9, wasFull = false;
  // called by m63.js on an early release (t = seconds held)
  M.fizzle = function (t) {
    try {
      if (G.state !== 'play' || P.off !== 'shield') return;
      const n = performance.now() / 1000; cnt('fizzle');
      if (M.k.cue) { fzT = n; if (n - fzSnd > 0.3) { fzSnd = n; try { SFX.play('clink', 0.45); } catch (e) { } } }
    } catch (e) { fail('fizzle', e); }
  };
  function draw(ctx) {
    const n = performance.now() / 1000, W_ = typeof W === 'number' ? W : 480, H_ = typeof H === 'number' ? H : 270, cx = Math.round(W_ / 2), cy = Math.round(H_ / 2);
    const S = window.M63 && M63.S, K = window.M63 && M63.cur && M63.cur(), c = P.m63chg || 0;
    const charging = !!(S && S.chg && S.chg.t > 0.12 && P.off === 'shield');
    if (charging && M.k.bar) {
      const col = (K && K.chg && K.chg[0]) || [255, 208, 96], full = c >= 1, bw = 44, bx = cx - bw / 2, by = cy + 16;
      if (full && !wasFull) { fullT = n; cnt('fullFlash'); }
      ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = '#1a0612'; px(ctx, bx - 2, by - 2, bw + 4, 8);
      ctx.fillStyle = '#3a1020'; px(ctx, bx, by, bw, 4);
      const pulse = full ? (0.75 + 0.25 * Math.sin(n * 30)) : 1; ctx.globalAlpha = pulse; ctx.fillStyle = full ? '#fff6d0' : rgb(col); px(ctx, bx, by, bw * Math.max(0.04, c), 4);
      ctx.globalAlpha = 0.9; ctx.fillStyle = full ? '#ffd060' : '#a08040'; px(ctx, bx - 2, by - 2, bw + 4, 1); px(ctx, bx - 2, by + 5, bw + 4, 1);
      const fa = (n - fullT) / 0.28;
      if (full && fa >= 0 && fa < 1) { ctx.globalAlpha = 1 - fa; ctx.fillStyle = '#fff6d0'; const r = 8 + 22 * fa;
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; px(ctx, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r * 0.8 - 1, 3, 3); }
        px(ctx, bx - 4, by - 4, bw + 8, 1); px(ctx, bx - 4, by + 7, bw + 8, 1); }
      ctx.restore();
    }
    wasFull = charging && c >= 1; if (!charging && !(S && S.chg)) wasFull = false;
    const fz = (n - fzT) / 0.9;
    if (M.k.cue && fz >= 0 && fz < 1 && typeof text === 'function') { ctx.save(); ctx.globalAlpha = fz < 0.6 ? 1 : 1 - (fz - 0.6) / 0.4; text(ctx, 'HOLD UNTIL FULL', cx, cy + 16, '#ff9080', 'center'); ctx.restore(); }
  }
  poll(() => {
    if (typeof drawHUD !== 'function' || !window.M11) return false;
    if (drawHUD._fndF) return true;
    const _dh = drawHUD;
    drawHUD = function (ctx) { const r = _dh.apply(this, arguments); try { if (G.state === 'play') draw(ctx); } catch (e) { fail('draw', e); } return r; };
    try { Object.assign(drawHUD, _dh); } catch (e) { } drawHUD._fndF = 1; return true;
  });
  // charge time to FULL per shield (s), for the report / tests
  M.times = () => { const o = {}; try { for (const d of M63.SHIELDS) o[d.id] = d.chgFull; o._old = M63.B.chgFull; } catch (e) { } return o; };
})();
