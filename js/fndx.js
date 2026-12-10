// ===== fndX (slice 14, owner t664u "YEAH FOR SURE!"): load fade on every stage change + bold art (s6 arena, s9 start room) + room placement / timed bridge.
//   ?fndX=0       master off = the fndW pin (d9e78dae): nothing below runs
//   ?fndXfade=0   every stage change is hidden: a stage change that is not already behind black (fndQfade covers relic picks) first fades
//                 to black (0.2 s, the game's own fade colour; in play: m13a's stage 10 -> endless timer and any in-loop call), and after any stage build (nextStage / newRun) the screen stays black
//                 until two frames in a row are quick again (max 0.7 s), then fades in as before. No game time passes in the held frames
//                 beyond what the game already does; no damage while the screen is fading out (player hits ignored for those 0.2 s).
//   (lightmap: coalescing the 5-7 lightmap builds per stage load was tried and NOT shipped: with the random numbers kept in order the
//   run's RNG, enemies and flicker phases matched, but the lit/torch layers differed on 27/27 seed x stage loads (other code paints into
//   the lightmap between builds), so the result was not identical; logs/lmchk_*.json)
//   ?fndXart=0    stage 6 boss arena + stage 9 start room: pillars set into the walls (theme pillar art, rubble at the base), braziers in
//                 the corners (the game's own brazier look + warm torch-layer light), pale light shafts near the walls, warm floor pools.
//                 Draw only: no collision, no LEVEL entries, no game RNG (hash of seed + cell).
// No damage, HP, spawn, AI, map, menu or HUD change. Bosses untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndX');
  const M = window.FNDX = { on: !off, k: {}, n: {}, err: [], v: 'fndXa', ms: [] };
  for (const k of ['fade', 'art', 'rooms', 'bridge']) M.k[k] = !off && !z('fndX' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  M.hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

  // ---------- fade ----------
  const F = M.F = { pend: null, t: 0, black: 0, hold: 0, holdT: 0, good: 0 };
  if (M.k.fade) poll(() => {
    if (typeof nextStage !== 'function' || typeof newRun !== 'function' || typeof frameInner !== 'function' || typeof G === 'undefined' || G.state !== 'play') return false;
    if (!M.t0) { M.t0 = performance.now(); return false; } if (performance.now() - M.t0 < 2800) return false;   // after every other wrapper (fndQ pick fade, m4, fndW lut...)
    const wrapBuild = (fn, name) => function () {
      const t0 = performance.now(); let r;
      r = fn.apply(this, arguments);
      M.ms.push([name, +(performance.now() - t0).toFixed(1)]); if (M.ms.length > 40) M.ms.shift();
      if (M.k.fade) { F.hold = 1; F.holdT = 0; F.good = 0; G.fade = 1; }
      return r;
    };
    const _ns = nextStage, nsB = wrapBuild(_ns, 'nextStage');
    nextStage = function () {
      if (!M.k.fade || F.pend) return F.pend ? undefined : nsB.apply(this, arguments);
      if ((G.fade || 0) >= 0.95 || G.state !== 'play') return nsB.apply(this, arguments);   // already black (fndQ relic fade, hub gate)
      if (!F.inFrame && !(RUN.stage >= 10)) return nsB.apply(this, arguments);   // direct calls from outside the game loop (tools) stay synchronous; m13a's stage 10 timer is faded
      F.pend = { self: this, args: arguments }; F.t = 0; F.black = 0; cnt('fadeOut'); return undefined;
    };
    cp(_ns, nextStage);
    const _nr = newRun; newRun = wrapBuild(_nr, 'newRun'); cp(_nr, newRun);
    // frame hook: drive the fade-out and the black hold
    const _fi = frameInner; let last = 0;
    frameInner = function (now) {
      const dt = last ? now - last : 16; last = now;
      F.inFrame = 1;
      try {
        if (F.pend) {
          F.t += Math.min(0.05, dt / 1000); const a = Math.min(1, F.t / 0.2); G.fade = Math.max(G.fade || 0, a + 0.05);
          if (a >= 1 && ++F.black >= 2) { const p = F.pend; F.pend = null; cnt('fadeBuild'); nsB.apply(p.self, p.args); last = performance.now(); }
        } else if (F.hold) {
          F.holdT += dt; G.fade = Math.max(G.fade || 0, 1.0 + 0.05);
          if (dt < 34) F.good++; else F.good = 0;
          if (F.good >= 2 || F.holdT > 700) { F.hold = 0; cnt('holdEnd'); M.lastHold = Math.round(F.holdT); }
        }
      } catch (e) { fail('frame', e); F.pend = null; F.hold = 0; }
      try { return _fi.apply(this, arguments); } finally { F.inFrame = 0; }
    };
    cp(_fi, frameInner);
    // no damage while fading out of a stage
    if (typeof hurtPlayer === 'function') { const _hp = hurtPlayer; hurtPlayer = function () { if (F.pend) { cnt('hitIgnored'); return; } return _hp.apply(this, arguments); }; cp(_hp, hurtPlayer); }
    M.hooked = 1; return true;
  }, 2000);

  // ---------- art: stage 6 boss arena + stage 9 start room ----------
  // pillars set into the walls (sprite 0.04 off the face, base rubble), braziers in the corners (the game's own brazier look, warm light in the
  // torch layer, line-of-sight checked), pale light shafts near the walls, warm floor pools. Draw only: no collision, no LEVEL entries, no game RNG.
  if (M.k.art) {
    const liveA = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && (RUN.stage === 6 || RUN.stage === 9) && typeof SOLID !== 'undefined' && SOLID && LEVEL && LEVEL.start && !(window.M20 && M20.FL && M20.FL.cur);
    let akey = null;
    function layoutA() {
      const st = RUN.stage, S = LEVEL.start; if (akey && akey[0] === SOLID && akey[1] === S && akey[2] === st) return M.A;
      akey = [SOLID, S, st];
      const sA = ((RUN.seed | 0) ^ st * 104729 ^ 0x58a7) | 0, h = (i, k) => M.hash(sA, i, k);
      const isS = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || !!SOLID[y * MW + x];
      const A = { st, cells: [], pil: [], braz: [], shaft: [], rub: [], lights: [], box: null };
      if (st === 6 && LEVEL.arena) {
        const a = LEVEL.arena; A.box = { x0: a.x0 - 1, x1: a.x1 + 1, y0: a.y0 - 1, y1: a.y1 + 1 };
        for (let y = Math.floor(a.y0); y <= Math.ceil(a.y1); y++) for (let x = Math.floor(a.x0); x <= Math.ceil(a.x1); x++) if (!isS(x, y) && !(SKY && SKY[y * MW + x])) A.cells.push([x, y]);
      } else if (st === 9) {
        const sx = Math.floor(S.x), sy = Math.floor(S.y), seen = new Set([sy * MW + sx]), q = [[sx, sy]];
        while (q.length) { const [x, y] = q.shift(); A.cells.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy, i = yy * MW + xx; if (Math.abs(xx - sx) > 4 || Math.abs(yy - sy) > 4 || seen.has(i) || SOLID[i]) continue; seen.add(i); q.push([xx, yy]); } }
        A.box = { x0: sx - 6, x1: sx + 7, y0: sy - 6, y1: sy + 7 };
      }
      if (!A.cells.length) { M.A = A; return A; }
      const big = st === 6, set = new Set(A.cells.map(([x, y]) => y * MW + x));
      const fz = (x, y) => FH[y * MW + x] || 0, chOK = (x, y, need) => { const i = y * MW + x; return CH[i] < 20 && CH[i] - (FH[i] || 0) > need; };
      // pillars on wall faces where the wall runs on (no doorway), spaced out
      const faces = [];
      for (const [x, y] of A.cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!isS(x + dx, y + dy)) continue; const ox = dy !== 0 ? 1 : 0, oy = dx !== 0 ? 1 : 0;
        if (!isS(x + dx + ox, y + dy + oy) || !isS(x + dx - ox, y + dy - oy)) continue;
        if (isS(x + ox, y + oy) || isS(x - ox, y - oy)) continue;   // not a corner cell (braziers go there)
        faces.push({ x, y, dx, dy, h: h(y * MW + x, dx * 3 + dy + 5) });
      }
      faces.sort((p, q) => p.h - q.h);
      const nP = big ? 6 : 3, gap = big ? 4.5 : 2.0;
      for (const f of faces) { if (A.pil.length >= nP) break; const px = f.x + 0.5 + f.dx * 0.42, py = f.y + 0.5 + f.dy * 0.42; if (A.pil.some(o => Math.hypot(o.x - px, o.y - py) < gap) || Math.hypot(px - S.x, py - S.y) < 1.5) continue; if (!chOK(f.x, f.y, 2.0) && !(CH[f.y * MW + f.x] >= 20)) continue;
        A.pil.push({ x: px, y: py, z: fz(f.x, f.y), hgt: Math.min(2.7, (CH[f.y * MW + f.x] < 20 ? CH[f.y * MW + f.x] : 99) - fz(f.x, f.y) - 0.05) }); A.rub.push({ x: f.x + 0.5 + f.dx * 0.12, y: f.y + 0.5 + f.dy * 0.12, z: fz(f.x, f.y) }); }
      // braziers: corner cells (two walls meet), up to 4 / 2, apart from each other and the start spot
      const corners = [];
      for (const [x, y] of A.cells) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (isS(x + dx, y) && isS(x, y + dy)) corners.push({ x, y, dx, dy, h: h(y * MW + x, 70 + dx * 3 + dy) });
      corners.sort((p, q) => p.h - q.h);
      for (const c of corners) { if (A.braz.length >= (big ? 4 : 2)) break; const bx = c.x + 0.5 + c.dx * 0.12, by = c.y + 0.5 + c.dy * 0.12; if (A.braz.some(o => Math.hypot(o.x - bx, o.y - by) < (big ? 6 : 2.5)) || Math.hypot(bx - S.x, by - S.y) < 1.6) continue;
        A.braz.push({ x: bx, y: by, z: fz(c.x, c.y) }); A.lights.push({ x: c.x + 0.5, y: c.y + 0.5, r: big ? 3.6 : 2.8, i: 0.5 }); }
      for (const P0 of A.pil) A.lights.push({ x: P0.x - (P0.x - Math.floor(P0.x) - 0.5) * 1.2, y: P0.y - (P0.y - Math.floor(P0.y) - 0.5) * 1.2, r: 1.8, i: 0.22 });
      // light shafts: near walls (never across the middle of the fight), pale
      const cx = A.cells.reduce((a, c) => a + c[0], 0) / A.cells.length + 0.5, cy = A.cells.reduce((a, c) => a + c[1], 0) / A.cells.length + 0.5;
      const cand = A.cells.filter(([x, y]) => { let w = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isS(x + dx, y + dy)) w++; return w === 0 && (chOK(x, y, 2.2) || (!big && (CH[y * MW + x] >= 20 || chOK(x, y, 1.6)))) && (!big || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => isS(x + dx, y + dy))); })
        .map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, h: h(y * MW + x, 91) })).sort((p, q) => p.h - q.h);
      for (const c of cand) { if (A.shaft.length >= (big ? 3 : 1)) break; if (A.shaft.some(o => Math.hypot(o.x - c.x, o.y - c.y) < (big ? 6 : 3)) || Math.hypot(c.x - S.x, c.y - S.y) < 1.2) continue; const ci = Math.floor(c.y) * MW + Math.floor(c.x); A.shaft.push({ x: c.x, y: c.y, z: FH[ci] || 0, top: Math.min(CH[ci] < 20 ? CH[ci] : 99, (FH[ci] || 0) + 3.2) }); }
      M.A = A; cnt('artLayout'); return A;
    }
    const SEENA = new WeakMap();
    function lmA(A) {
      if (typeof LTr === 'undefined' || !LTr || !A.lights.length) return;
      if (!A.lm) { const LW = MW * LR, LH = MH * LR, add = [];
        for (const T of A.lights) { const x0 = Math.max(0, Math.floor((T.x - T.r) * LR)), x1 = Math.min(LW - 1, Math.ceil((T.x + T.r) * LR)), y0 = Math.max(0, Math.floor((T.y - T.r) * LR)), y1 = Math.min(LH - 1, Math.ceil((T.y + T.r) * LR));
          for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) { const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - T.x, wy - T.y); if (d > T.r) continue;
            const ci = Math.floor(wy) * MW + Math.floor(wx);
            if (!SOLID[ci]) { if (!losCells(T.x, T.y, wx, wy)) continue; } else { const qx = Math.floor(wx) + 0.5, qy = Math.floor(wy) + 0.5; if (!losCells(T.x, T.y, qx + Math.sign(T.x - qx) * 0.55, qy + Math.sign(T.y - qy) * 0.55)) continue; }
            let k = 1 - d / T.r; k = k * k * T.i; add.push(ly * LW + lx, k); } }
        A.lm = add; M.n.artLm = add.length / 2; }
      const a = LTr, Z = a.length - 2, mk = SEENA.get(a);   // own sentinel texel (fndW uses the last one)
      if (Z < 1 || (mk && mk.A === A && a[Z] === mk.v)) return;
      const L = A.lm; for (let n = 0; n < L.length; n += 2) { const j = L[n], k = L[n + 1]; if (j >= Z) continue; a[j] += 1.0 * k; LTg[j] += 0.5 * k; LTb[j] += 0.22 * k; }
      a[Z] = Math.fround(a[Z] + 0.0009765625); SEENA.set(a, { A, v: a[Z] }); cnt('artStamp');
    }
    M.artNow = () => (liveA() ? layoutA() : null);
    poll(() => {
      if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
      if (window.FNDW && FNDW.on && (FNDW.k.room || FNDW.k.door) && !FNDW.csHooked) return false;
      const _cs = collectSprites;
      collectSprites = function (cam) {
        const S0 = _cs.apply(this, arguments);
        try {
          if (S0 && S0.push && liveA() && (G.state === 'play' || G.state === 'pick')) {
            const A = layoutA(), B = A.box;
            if (B && P.x > B.x0 - 14 && P.x < B.x1 + 14 && P.y > B.y0 - 14 && P.y < B.y1 + 14) {
              const t = G.t || 0, T = Engine.tex; lmA(A);
              const gl = (x, y, zz, w, hh, al, c) => S0.push({ tex: 'glow_w', x, y, z: zz, w, h: hh, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
              const th = (RUN.cfg && RUN.cfg.theme) || '', pre = th.charAt(0) + '_pillar', ptex = T[pre] ? pre : T.t_pillar ? 't_pillar' : T.h_pillar ? 'h_pillar' : null;
              if (ptex) for (const p of A.pil) S0.push({ tex: ptex, x: p.x, y: p.y, z: p.z, w: 0.62, h: p.hgt, lit: true });
              if (T.f_rubble) for (const r of A.rub) S0.push({ tex: 'f_rubble', x: r.x, y: r.y, z: r.z, w: 0.55, h: 0.2, lit: true });
              for (const b of A.braz) {   // the game's own brazier, plus a floor pool
                S0.push({ tex: 'sconce', x: b.x, y: b.y, z: b.z, w: 0.5, h: 0.85 });
                gl(b.x, b.y, b.z + 0.35, 1.9, 1.7, 0.36 + 0.05 * Math.sin(t * 11 + b.x), [255, 90, 50]);
                gl(b.x, b.y, b.z + 0.01, 3.0, 0.45, 0.3, [255, 130, 50]);
                for (let i = 0; i < 3; i++) { const f = ((t * 12 + i * 1.7 + b.x) | 0) % 4, o = (i - 1) * 0.12; if (T['flame' + f]) S0.push({ tex: 'flame' + f, x: b.x + o * 0.7, y: b.y + o * 0.7, z: b.z + 0.62, w: 0.3, h: 0.55 * (1 + 0.1 * Math.sin(t * 13 + i)), lit: false, glow: 0.45 }); }
              }
              for (const s of A.shaft) {   // pale shaft from the roof: three soft additive columns + a pool where it lands
                const fl = 1 + 0.06 * Math.sin(t * 0.7 + s.x), hh = s.top - s.z;
                gl(s.x, s.y, s.z, 1.0, hh, 0.13 * fl, [225, 215, 255]); gl(s.x, s.y, s.z, 0.5, hh, 0.14 * fl, [255, 250, 235]);
                gl(s.x, s.y, s.z + 0.01, 1.9, 0.34, 0.26 * fl, [240, 230, 255]);
              }
            }
          }
        } catch (e) { fail('artcs', e); }
        return S0;
      };
      cp(_cs, collectSprites); M.artHooked = 1; return true;
    }, 4600);
  }
  // test helper: fingerprint of the lighting state (scripts/lmchk.py)
  M.lmFp = () => { const h = A => { let x = 17; for (let i = 0; i < A.length; i += 7) x = (Math.imul(x, 31) + Math.round(A[i] * 4096)) | 0; return x; }; return [h(LMr), h(LMg), h(LMb), h(LTr), h(LTg), h(LTb), h(FLKP), LEVEL.lights.length, LMr.length]; };
})();
