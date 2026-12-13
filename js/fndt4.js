// ===== fndT4 (fndF4 build, owner t709u): cap the on-screen text stack at 3 layers. Nothing is dropped that tells the story.
//   ?fndT4=0      master off = the fndG3 build exactly (also ?fndF4=0)
//   ?fndT4toast=0 toasts (story / lore / quote boxes) are no longer limited
//   ?fndT4ban=0   the multi-kill banner (DOUBLE KILL ...) no longer waits for a free layer
// Layers counted in the top / centre text area, in priority order:
//   1 boss bar  2 big centre text (stage card, A STAIR OPENS ...) and a spoken subtitle line  3 toasts, oldest first  4 multi-kill banner
// At most 3 show at once. A toast that has no free slot waits in place: it stays in G.toasts (so every module that checks it
// still sees it), it is just not drawn and its timer does not run, so it shows in full later. Toasts always keep at least
// one slot. The multi-kill banner (a 1.25 s combat callout, not story) waits up to 1.5 s for a slot, then is skipped.
// Side HUD (hit-chain counter, elite plate) and the floating hit words are unchanged (fndM already orders those).
// Display only: no gameplay, timing, RNG, menu or style change.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndT4') || z('fndF4');
  const M = window.FNDT4 = { v: 'fndT4a', on: !off, k: {}, n: {}, err: [], peak: 0 };
  for (const k of ['toast', 'ban']) M.k[k] = !off && !z('fndT4' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), peak: M.peak, held: HOLD.ban ? HOLD.ban.b.txt : null });
  const HOLD = { ban: null };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };

  const bossBar = () => {
    try {
      if (window.M20 && typeof M20.toastY === 'function') return M20.toastY() > 40;
      const b = G.boss; return !!(b && b.awake && b.alive && RUN && !RUN.hub);
    } catch (e) { return false; }
  };
  const bigOn = () => !!(G.bigText && G.bigText.t < (G.bigText.dur || 3));
  const banNow = () => {
    if (window.M33 && M33.BN && M33.BN.b) return { b: M33.BN.b, where: 'm33' };
    if (window.M11 && M11.MK && M11.MK.banner) return { b: M11.MK.banner, where: 'm11' };
    return null;
  };
  const clearBan = w => { if (w === 'm33') M33.BN.b = null; else M11.MK.banner = null; };
  const putBan = h => { if (h.where === 'm33' && window.M33 && M33.BN) M33.BN.b = h.b; else if (window.M11 && M11.MK) M11.MK.banner = h.b; };

  poll(() => {
    if (typeof drawHUD !== 'function' || typeof G === 'undefined') return false;
    const _dh = drawHUD;
    drawHUD = function () {
      const live = G.state === 'play' && !G.paused && Array.isArray(G.toasts);
      if (!live) return _dh.apply(this, arguments);
      let all = null, shown = null;
      try { const sk = (typeof RUN !== 'undefined' && RUN) ? RUN.stage + ':' + (RUN.seed || 0) : ''; if (sk !== HOLD.sk) { HOLD.sk = sk; HOLD.ban = null; } } catch (e) { }
      try {
        let slots = 3;
        const bb = bossBar(), bt = bigOn();
        if (bb) slots--; if (bt) slots--;
        if ((window.M21X && M21X.sub) || (window.M9 && M9.subOn && M9.subOn())) slots--;   // a spoken line (boss quote / subtitle) on screen is a layer too
        const nT = G.toasts.length;
        let cap = M.k.toast ? Math.max(1, Math.min(2, slots)) : nT;
        if (nT > cap) { all = G.toasts.slice(); shown = all.slice(0, cap); G.toasts.length = 0; for (const o of shown) G.toasts.push(o); cnt('toastHeld'); }
        slots -= Math.min(nT, cap);
        // multi-kill banner: only with a free slot; a newer one replaces a waiting one
        if (M.k.ban) {
          const cur = banNow();
          if (cur && HOLD.ban && cur.b !== HOLD.ban.b) { HOLD.ban = null; }
          const now = performance.now();
          if (slots <= 0) {
            if (cur && cur.b.t < 0.05) { clearBan(cur.where); HOLD.ban = { b: cur.b, where: cur.where, at: HOLD.ban && HOLD.ban.b === cur.b ? HOLD.ban.at : now }; cnt('banHeld'); }
            if (HOLD.ban && now - HOLD.ban.at > 1500) { HOLD.ban = null; cnt('banSkipped'); }
          } else if (HOLD.ban && !banNow()) {
            if (now - HOLD.ban.at <= 1500) { putBan(HOLD.ban); cnt('banShown'); } else cnt('banSkipped');
            HOLD.ban = null;
          }
          if (banNow()) slots--;
        }
        M.peak = Math.max(M.peak, 3 - slots);
      } catch (e) { fail('pre', e); }
      try { return _dh.apply(this, arguments); }
      finally {
        if (all) {
          try {
            const after = G.toasts.slice(), rest = all.filter(o => shown.indexOf(o) < 0), extra = after.filter(o => all.indexOf(o) < 0);
            G.toasts.length = 0;
            for (const o of after) if (all.indexOf(o) >= 0) G.toasts.push(o);
            for (const o of rest) G.toasts.push(o);
            for (const o of extra) G.toasts.push(o);
          } catch (e) { fail('post', e); }
        }
      }
    };
    for (const k of Object.keys(_dh)) try { drawHUD[k] = _dh[k]; } catch (e) { }   // keep the marks other modules look for (_m21p ...)
    M.hooked = 1; return true;
  });
  // a 4th toast pushed past the queue used to shift the oldest one off for good: send it back to the m18 queue instead
  poll(() => {
    if (typeof toast !== 'function' || !M.hooked) return false;
    const _t = toast;
    toast = function () {
      const before = M.k.toast && Array.isArray(G.toasts) ? G.toasts.slice() : null;
      const r = _t.apply(this, arguments);
      try {
        if (before && before.length) {
          const q = window.M18 && M18.uiState && M18.uiState.toastQ;
          const lost = before.filter(o => G.toasts.indexOf(o) < 0 && o.t < (o.dur || 3.2) && !G.toasts.some(g => g.t1 === o.t1 && (g.t2 || '') === (o.t2 || '')) && !(q && q.some(a => a && a[0] === o.t1 && (a[1] || '') === (o.t2 || ''))));
          if (lost.length && q) { q.unshift(...lost.map(o => [o.t1, o.t2, o.col, Math.max(1.2, (o.dur || 3.2) - (o.t || 0)), (M18.uiState.tnow ? M18.uiState.tnow() : 0)])); cnt('saved'); }
        }
      } catch (e) { fail('toast', e); }
      return r;
    };
    for (const k of Object.keys(_t)) try { toast[k] = _t[k]; } catch (e) { }
    return true;
  });
  // (a banner waiting while a stage loads is dropped by the stage check in the drawHUD hook; newRun is left alone)
})();
