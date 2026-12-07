// ===== m21zp: smoothness. Hit-stop budget: a single hit / kill still freezes exactly as before, but chained
// hit-stops (whip sweeps through several foes, combo strings) can't add up into a quarter-second stall:
// at most 0.16 s of freeze in any 0.5 s window. Slow-mo, finishers and all damage are untouched.
// Auto-quality with hysteresis (Settings RAY QUALITY = ADAPTIVE only): when frames really miss 60 (interval p90 > 18.5 ms
// for ~1.5 s) it steps down: 1) half-res ray columns (world only; sprites, hands, HUD and text stay full res),
// 2) bloom skip via the m20l governor. It climbs back only after ~4 s of headroom, so it never flickers frame to frame
// (the old m21e switch flipped on a single p95 sample). At full speed nothing changes.
// Kill: ?hsmerge=0 | ?autoq=0 (or ?m21z=0 / ?m21=0)
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m21z') === '0' || Q.get('m21') === '0';
  const M = window.M21ZP = { on: !off, hsmerge: !off && Q.get('hsmerge') !== '0', autoq: !off && Q.get('autoq') !== '0', level: 0, n: { cut: 0, down: 0, up: 0 }, err: [] };
  M.st = () => ({ on: M.on, hsmerge: M.hsmerge, autoq: M.autoq, level: M.level, p90: +(M.p90 || 0).toFixed(1), w90: +(M.w90 || 0).toFixed(1), n: Object.assign({}, M.n), err: M.err.slice(0, 5) });
  if (off || typeof frameInner !== 'function') return;
  const WIN = 500, CAP = 160; const hist = []; let last = 0;
  const _fi = frameInner;
  frameInner = function (now) {
    try {
      const gt = window.M64B && M64B.k.hs && typeof G !== 'undefined';   // m64b bug 2: budget on game time (G.time, the clock hit-stop runs on), not the wall clock (?m64bhs=0 = old)
      const t = gt ? (G.time || 0) * 1000 : performance.now(); if (t < last) hist.length = 0;   // m64b: G.time restarts at 0 on a new run/stage -> drop the old window
      const dt = last ? Math.min(100, Math.max(0, t - last)) : 16.7; last = t;
      if (M.hsmerge && typeof G !== 'undefined' && G.state === 'play' && !G.paused) {
        while (hist.length && t - hist[0][0] > WIN) hist.shift();
        if (G.hitstop > 0 && !G.finisher) {
          let used = 0; for (const h of hist) used += h[1];
          if (used >= CAP) { G.hitstop = 0; M.n.cut++; }
          else hist.push([t, dt]);
        }
      }
    } catch (e) { if (M.err.length < 9) M.err.push(String(e)); }
    return _fi.apply(this, arguments);
  };
  for (const k of Object.keys(_fi)) frameInner[k] = _fi[k];

  // ---------- auto-quality ----------
  const IV = new Float32Array(120), WK = new Float32Array(120); let n = 0, lastRaf = 0, bad = 0, good = 0, settle = 90, lastSt = '';
  const p90 = (a, k) => { const b = Array.prototype.slice.call(a, 0, k).sort((x, y) => x - y); return b[Math.min(k - 1, (k * 0.9) | 0)]; };
  function adaptive() { const v = window.OPT && OPT.S && OPT.S.m21ray; return !(v === 'half' || v === 2 || v === 'full' || v === 0); }
  function apply() {
    try {
      if (window.M20L && M20L.apply) {
        if (M.level >= 2) { if ((M20L.level | 0) < 1) { M20L.level = 1; M20L.apply(); } }
      }
    } catch (e) { if (M.err.length < 9) M.err.push(String(e)); }
  }
  M.reset = () => { M.level = 0; bad = good = 0; settle = 90; };
  if (M.autoq && window.M21E && typeof M21E.stride === 'function') {
    const _s = M21E.stride;
    M21E.stride = function () {
      const r = _s.apply(this, arguments);
      try { const cap = window.OPT && OPT.S && +OPT.S.m21fps; if (adaptive() && M21E.colstride && !(cap && cap <= 30)) { const k = M.level >= 1 ? 2 : 1; M21E.step = k; return k; } } catch (e) { }
      return r;
    };
  }
  if (M.autoq && typeof frame === 'function') {
    const _fr = frame;
    frame = function (now) {
      const a = performance.now(); const r = _fr.apply(this, arguments); const js = performance.now() - a;
      try {
        if (js < 0.5) return r;   // capped/skipped frame
        const st = (typeof G !== 'undefined' && G.state) || '';
        if (st !== lastSt) { lastSt = st; settle = 90; }
        const iv = lastRaf ? now - lastRaf : 16.7; lastRaf = now;
        if (document.hidden || iv > 400 || st !== 'play' || G.paused) { settle = Math.max(settle, 30); return r; }
        if (settle > 0) { settle--; return r; }
        IV[n % 120] = iv; WK[n % 120] = js; n++;
        if (n >= 60 && n % 30 === 0) {
          const k = Math.min(120, n); M.p90 = p90(IV, k); M.w90 = p90(WK, k);
          if (M.p90 > 18.5 && M.w90 > 14) { bad++; good = 0; } else if (M.p90 < 17.4 && M.w90 < 12.5) { good++; bad = 0; } else { bad = Math.max(0, bad - 1); good = Math.max(0, good - 1); }
          if (bad >= 3 && M.level < 2) { M.level++; bad = 0; M.n.down++; apply(); }
          else if (good >= 8 && M.level > 0) { M.level--; good = 0; M.n.up++; apply(); }
        }
      } catch (e) { if (M.err.length < 9) M.err.push(String(e)); }
      return r;
    };
  }
})();
