'use strict';
// ===== m61a: READABILITY + TECH (owner t510u "do it all"). Cosmetic only: no gameplay, balance, altar, weapon-stat or save changes.
//   ?m61=0      -> all of m61 off (m60c exactly)
//   ?m61ban=0   -> old top-of-screen layout (multi-kill banner fixed at y42, floating words can rise into the HUD/toasts,
//                  stage card does not clear stale banners)
//   ?m61near=0  -> bosses / big foes stay fully opaque up close (no near-camera fade)
//   ?m61lite=0  -> no HD LITE settings row (setting ignored)
//   ?m61wrf=0 / ?m61aud=0 -> see m61pre.js
// Settings: VIDEO > HD LITE (OPT.S.m61lite, default OFF). ON = m60 edge smoothing + m60 hit bloom off (the two HD-heavy
// passes); everything else (lighting grade, rim, blood, sparks, animation) stays. Settings key is additive.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m61');
  const M = window.M61 = { on: !off, k: { ban: !off && !z('m61ban'), near: !off && !z('m61near'), lite: !off && !z('m61lite') }, n: {}, err: [] };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  if (off) return;
  const poll = (name, fn, tries) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail(name, e); ok = true; } if (!ok && ++n < (tries || 200)) setTimeout(go, 150); }; go(); };
  const W_ = 480;

  // ---------- 1) BANNER LANES (item #2) ----------
  // Lane 1: toasts (top, already stacked by game.js; G.toastBot = their bottom this frame).
  // Lane 2: multi-kill banner (m11a) goes under the toasts instead of on them; past y100 it drops below the crosshair.
  // Lane 3: elite plates go under lane 2.
  // Floating words / numbers (BLOCKED, +65 SHARDS, damage) never rise into the top HUD rows or the toast stack.
  // Stage card: clears stale banners from the previous stage and holds any new big banner until the card is gone.
  const toastsOn = () => !!(G.toasts && G.toasts.length && !(G.paused || G.state !== 'play'));
  M.banY = function (b, sc) {
    if (!M.k.ban) return 42;
    let t = 42;
    if (toastsOn()) t = Math.max(42, Math.round((G.toastBot || 36) + 6));
    if (t > 100) t = 150;
    if (b.m61y == null || t > b.m61y) { if (b.m61y != null && t !== b.m61y) cnt('banMove'); b.m61y = t; }
    M.banBot = b.m61y + 8 * (sc || 2) + 6; M.banT = performance.now();
    return b.m61y;
  };
  M.plateTop = function (top) {
    if (!M.k.ban) return top;
    const B = window.M11 && M11.MK && M11.MK.banner;
    if (B && M.banBot && performance.now() - (M.banT || 0) < 120 && B.m61y != null && B.m61y < 140) { const t = M.banBot + 20; if (t > top) { top = t; cnt('plateDrop'); } }
    return top;
  };
  M.numY = function (pr, i, d) {
    if (!M.k.ban || !pr) return;
    const big = d && d.big ? 2 : 1, half = 4 + 4 * big;
    let lim = 30 + half;                                                  // stage label / relic row
    if (toastsOn()) lim = Math.max(lim, (G.toastBot || 36) + 2 + half);   // toast stack
    const B = window.M11 && M11.MK && M11.MK.banner;
    if (B && B.m61y != null && B.m61y < 140 && M.banBot && pr.y - half < M.banBot && pr.y + half > B.m61y - 4) lim = Math.max(lim, M.banBot + 2 + half);
    if (pr.y < lim) { pr.y = lim + (i % 3) * 9; cnt('numClamp'); }
    const hw = ((d && d.txt) ? d.txt.length : 2) * 4 * big + 4; if (pr.x < hw) { pr.x = hw; cnt('numClampX'); } else if (pr.x > W_ - hw) { pr.x = W_ - hw; cnt('numClampX'); }
  };
  if (M.k.ban) poll('card', () => {
    if (typeof frameInner !== 'function' || !window.M15 || !M15.card) return false; if (frameInner._m61) return true;
    let last = null, held = null;
    const _fi = frameInner;
    frameInner = function () {
      try {
        const c = M15.card();
        if (c && c !== last) {   // a new stage card: nothing from the previous stage stays on screen under it
          last = c; held = null;
          if (G.bigText && !/^STAGE \d+$/.test(G.bigText.t1 || '')) { G.bigText = null; cnt('cardBig'); }
          if (window.M11 && M11.MK && M11.MK.banner) { M11.MK.banner = null; cnt('cardBan'); }
          if (G.dmgNums && G.dmgNums.length) { G.dmgNums.length = 0; cnt('cardNums'); }
        }
        if (c && G.bigText && !/^STAGE \d+$/.test(G.bigText.t1 || '')) { held = { b: G.bigText, st: RUN.stage, fl: window.M20 && M20.FL && M20.FL.cur }; G.bigText = null; cnt('bigHeld'); }
        if (!c) { last = null; if (held) { if (held.st === RUN.stage && G.state === 'play' && !G.bigText) { held.b.t = 0; G.bigText = held.b; cnt('bigRelease'); } held = null; } }
      } catch (e) { fail('card', e); }
      return _fi.apply(this, arguments);
    };
    frameInner._m61 = 1; return true;
  });

  // ---------- 2) NEAR-CAMERA FADE for bosses and big foes (item #3, cosmetic half) ----------
  // A boss hugging the camera (Alpha Wolf) filled the whole view. Inside ~2.2 tiles its sprite fades toward 50% so the
  // room, the crosshair and its tells stay readable. Hitboxes, AI and damage are untouched (draw alpha only).
  if (M.k.near) poll('near', () => {
    if (typeof collectSprites !== 'function') return false; if (collectSprites._m61) return true;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        if (G.state !== 'play' || !S || !cam) return S;
        const big = []; for (const e of G.enemies) if (e.alive && !e.hidden && (e.d.boss || (e.r || 0) >= 0.75)) big.push(e);
        if (!big.length) return S;
        const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
        for (const e of big) {
          const rx = e.x - cam.x, ry = e.y - cam.y, d = rx * dx + ry * dy;
          if (d > 2.2 || d < 0.05) continue;
          let best = null, bd = 0.6;
          for (const s of S) { if (!s || s.ent !== 1 || s.add) continue; const q = Math.abs(s.x - e.x) + Math.abs(s.y - e.y); if (q < bd) { bd = q; best = s; } }
          if (!best) continue;
          const k = Math.max(0, Math.min(1, (d - 0.9) / 1.3)), a = 0.5 + 0.5 * k;
          best.alpha = (best.alpha === undefined ? 1 : best.alpha) * a; M.lastNear = { d: +d.toFixed(2), a: +a.toFixed(2), t: e.type }; cnt('nearFade');
        }
      } catch (e) { fail('near', e); }
      return S;
    };
    collectSprites._m61 = 1; for (const k in _cs) try { collectSprites[k] = _cs[k]; } catch (e) { }
    return true;
  });

  // ---------- 3) HD LITE settings row (item #8) ----------
  const lite = () => !!(M.k.lite && window.OPT && OPT.S && OPT.S.m61lite === true);
  M.lite = lite;
  let base = null;
  const applyLite = () => {
    const L = window.M60; if (!L || !L.k) return;
    if (!base) base = { edge: L.k.edge, bloom: L.k.bloom };
    const on = lite(); L.k.edge = on ? false : base.edge; L.k.bloom = on ? false : base.bloom; M.liteOn = on;
  };
  M.applyLite = applyLite;
  if (M.k.lite) poll('lite', () => {
    if (!window.OPT || !OPT.rows || !OPT.input || !window.M60) return false; if (OPT._m61) return true; OPT._m61 = 1;
    if (OPT.S && OPT.S.m61lite == null) OPT.S.m61lite = false;
    const _rows = OPT.rows.bind(OPT);
    OPT.rows = function () {
      const L = _rows(); if (L.some(r => r && r.id === 'm61lite')) return L;
      const i = L.findIndex(r => r && r.id === 'hd'); if (i < 0) return L;
      L.splice(i + 1, 0, { t: 'opt', id: 'm61lite', l: 'HD LITE', v: () => (OPT.S && OPT.S.m61lite === true ? 'ON' : 'OFF') }); return L;
    };
    const _in = OPT.input.bind(OPT);
    OPT.input = function (rdt) {
      try {
        if (OPT.open) {
          const L = OPT.rows(), r = L[OPT.sel];
          if (r && r.id === 'm61lite') {
            const d = KP.ArrowLeft || KP.KeyA || KP.ArrowRight || KP.KeyD || KP.Enter || KP.Space || KP.PadOK || MBP[0];
            if (d) { OPT.S.m61lite = OPT.S.m61lite !== true; if (typeof OPT.save === 'function') OPT.save(); applyLite(); cnt('liteToggle');
              delete KP.ArrowLeft; delete KP.KeyA; delete KP.ArrowRight; delete KP.KeyD; delete KP.Enter; delete KP.Space; delete KP.PadOK; MBP[0] = false; try { SFX.ev('ui_click', 0.5, ['clink']); } catch (e) { } }
          }
        }
      } catch (e) { fail('opt', e); }
      return _in(rdt);
    };
    const _save = OPT.save; if (typeof _save === 'function') OPT.save = function () { if (OPT.S && OPT.S.m61lite == null) OPT.S.m61lite = false; return _save.apply(this, arguments); };
    applyLite(); setInterval(applyLite, 1000);   // reset-to-default / other pages
    return true;
  });
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err, lite: M.liteOn, pre: window.M61PRE && { k: M61PRE.k, n: M61PRE.n, err: M61PRE.err } });
})();
