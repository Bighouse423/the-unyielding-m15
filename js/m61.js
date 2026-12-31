'use strict';
// ===== m61a: READABILITY + TECH (owner t510u "do it all"). Cosmetic only: no gameplay, balance, altar, weapon-stat or save changes.
//   ?m61=0      -> all of m61 off (m60c exactly)
//   ?m61ban=0   -> old top-of-screen layout (multi-kill banner fixed at y42, floating words can rise into the HUD/toasts,
//                  stage card does not clear stale banners)
//   ?m61near=0  -> bosses / big foes stay fully opaque up close (no near-camera fade)
//   ?m61lite=0  -> no HD LITE settings row (setting ignored)
//   ?m61s3=0    -> m61b stage 3 second palette + room dressing off (?m61dress=0: palette only)
//   ?m61wrf=0 / ?m61aud=0 -> see m61pre.js
// Settings: VIDEO > HD LITE (OPT.S.m61lite, default OFF). ON = m60 edge smoothing + m60 hit bloom off (the two HD-heavy
// passes); everything else (lighting grade, rim, blood, sparks, animation) stays. Settings key is additive.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m61');
  const M = window.M61 = { on: !off, k: { ban: !off && !z('m61ban'), near: !off && !z('m61near'), lite: !off && !z('m61lite'), s3: !off && !z('m61s3') }, n: {}, err: [] };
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
    let t = 44;
    if (toastsOn()) t = Math.max(44, Math.round((G.toastBot || 36) + 10));
    if (t > 104) t = 150;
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

  // ---------- 4) STAGE 3 SECOND PALETTE + ROOM DRESSING (m61b item #6) ----------
  // Palette: the m56 "ember" room slot becomes ASH (cool violet-grey stone, same luminance), and on odd seeds the halls between
  // rooms take ASH at half strength, so a run is no longer red end to end; even seeds keep the classic red halls.
  // Dressing: render-only sprites in the corners of stage 3 rooms (candle clusters, bone piles, standing coffins, cages, graves),
  // a set per room mood. Not in LEVEL.props, no collision, no light, no spawn/RNG use; nothing on doorways or in the arena.

  // ---------- m61c) ALPHA WOLF CONTACT PUSH-BACK (item #3, gameplay half; owner-approved t510u). ?m61wpush=0 -> old ----------
  // When the Wolf's body sits on top of the camera (closer than 1.5 tiles; body contact already holds it at ~1.2) outside its strike frames, it is eased back out
  // (max 3 tiles/s, wall-aware via moveEntity). Its claw reach is 2.6 so it still hits; the player is never moved.
  M.k.wpush = /[?&]m61wpush=1(&|$)/.test(Q);   // m61c: OFF by default (A/B: push left the bot with more Wolf HP at death); ?m61wpush=1 opts in
  if (M.k.wpush) {   // runs after each game frame (an updateEnemy wrapper was lost to a later m52 re-wrap race)
    let lastT = null;
    const tick = () => {
      if (typeof G === 'undefined' || G.state !== 'play' || typeof moveEntity !== 'function') { lastT = null; return; }
      const dt = lastT === null ? 0 : Math.min(0.05, Math.max(0, G.t - lastT)); lastT = G.t; if (dt <= 0) return;
      for (const e of G.enemies) {
        if (!e || e.type !== 'alphawolf' || !e.alive || e.hidden || e.state === 'strike' || e.state === 'intro') continue;
        const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy), MIN = 1.5;
        if (d >= MIN) continue;
        const ux = d > 0.01 ? dx / d : Math.cos(P.ang), uy = d > 0.01 ? dy / d : Math.sin(P.ang), step = Math.min(MIN - d, 3 * dt);
        moveEntity(e, ux * step, uy * step, (e.d && e.d.r) || 0.5, 0.6, false); cnt('wpush');
      }
    };
    poll('wpush', () => {
      if (typeof frameInner !== 'function') return false; if (frameInner._m61w) return true;
      const _fi = frameInner;
      frameInner = function () { const r = _fi.apply(this, arguments); try { tick(); } catch (er) { fail('wpush', er); } return r; };
      frameInner._m61w = 1; return true;
    });
  }
  M.k.dress = M.k.s3 && !z('m61dress');
  const ossu3 = () => { try { return RUN && RUN.on && RUN.cfg && RUN.cfg.theme === 'ossuary' && LEVEL && LEVEL.kind !== 'hub' && LEVEL.rooms && !(window.M20 && M20.FL && M20.FL.cur); } catch (e) { return false; } };
  M.s3pal = () => !!(window.M61PRE && M61PRE.s3pal()); M.s3hall = () => !!(window.M61PRE && M61PRE.s3hall());
  const H2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
  const SETS = {   // tex, w, h, extra glow
    verd: [['m34_cage', 0.42, 0.78], ['bonescatter', 0.9, 0.36], ['p_grave', 0.42, 0.55]],
    gold: [['p_m14candles', 0.5, 0.5, 1], ['m34_coffin', 0.42, 0.95], ['candelabra', 0.42, 0.8, 1]],
    frost: [['m34_coffin', 0.42, 0.95], ['bonescatter', 0.9, 0.36], ['p_grave', 0.42, 0.55]],
    bone: [['bonescatter', 0.9, 0.36], ['p_m14candles', 0.5, 0.5, 1], ['m34_coffin', 0.42, 0.95]],
    ash: [['p_m14candles', 0.5, 0.5, 1], ['m34_cage', 0.42, 0.78], ['bonescatter', 0.9, 0.36]],
    ember: [['bonescatter', 0.9, 0.36], ['m34_coffin', 0.42, 0.95], ['p_m14candles', 0.5, 0.5, 1]] };
  let dsig = null, DL = [];
  function dressList() {
    if (dsig === LEVEL.rooms) return DL; dsig = LEVEL.rooms; DL = [];
    const ml = (window.M56 && M56.moods) || [];
    const moodOf = r => { const q = ml.find(a => a[0] === r.x0 && a[1] === r.y0 && a[2] === r.x1 && a[3] === r.y1); return q ? q[5] : 'ember'; };
    const solid = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || !!SOLID[y * MW + x];
    const A = LEVEL.arena;
    for (const r of LEVEL.rooms) {
      if (/start|boss|arena|secret|sarc/.test(String(r.style))) continue;
      if (A && !(r.x1 < A.x0 || r.x0 > A.x1 || r.y1 < A.y0 || r.y0 > A.y1)) continue;
      if ((r.x1 - r.x0) < 3 || (r.y1 - r.y0) < 3) continue;
      const set = SETS[moodOf(r)] || SETS.ember, h0 = H2((RUN.seed | 0) + 61, r.x0 * 97 + r.y0);
      const corners = [[r.x0, r.y0, 1, 1], [r.x1, r.y0, -1, 1], [r.x0, r.y1, 1, -1], [r.x1, r.y1, -1, -1]];
      let k = 0;
      for (let c = 0; c < 4; c++) {
        const [cx, cy, sx, sy] = corners[(c + h0) & 3];
        if (solid(cx, cy) || !solid(cx - sx, cy) || !solid(cx, cy - sy)) continue;            // a real corner: walls on both outer sides
        if (!solid(cx - sx, cy + sy) || !solid(cx + sx, cy - sy)) continue;                   // no doorway right next to it
        const fh = FH[cy * MW + cx]; if (Math.abs(FH[cy * MW + cx + sx] - fh) > 0.05 || Math.abs(FH[(cy + sy) * MW + cx] - fh) > 0.05) continue;
        const it = set[(k + h0) % set.length]; if (!Engine.tex[it[0]]) continue;
        DL.push({ tex: it[0], x: cx + 0.5 - sx * 0.2, y: cy + 0.5 - sy * 0.2, z: fh, w: it[1], h: it[2], gl: !!it[3] }); k++;
        if (k >= 2) break;
      }
    }
    M.n.dress = DL.length; return DL;
  }
  M.dressList = () => { try { return ossu3() ? dressList() : []; } catch (e) { return []; } };
  if (M.k.dress) poll('dress', () => {
    if (typeof collectSprites !== 'function') return false; if (collectSprites._m61d) return true;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        if (!S || G.state === 'title' || !ossu3()) return S;
        const t = G.t || 0;
        for (const d of dressList()) {
          if (Math.abs(d.x - cam.x) + Math.abs(d.y - cam.y) > 16) continue;
          S.push({ tex: d.tex, x: d.x, y: d.y, z: d.z, w: d.w, h: d.h });
          if (d.gl) S.push({ tex: 'glow_w', x: d.x, y: d.y, z: d.z + d.h * 0.45, w: 0.8, h: 0.6, add: true, alpha: 0.28 + 0.04 * Math.sin(t * 9 + d.x), lit: false, tint: [255, 170, 80, 1] });
        }
      } catch (e) { fail('dress', e); }
      return S;
    };
    for (const k in _cs) try { collectSprites[k] = _cs[k]; } catch (e) { } collectSprites._m61d = 1; return true;
  });
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err, lite: M.liteOn, pre: window.M61PRE && { k: M61PRE.k, n: M61PRE.n, err: M61PRE.err } });
})();
