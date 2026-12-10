// ===== fndW (slice 13, owner t663u "boost the score"): Part B of the fndV brief - dress the bare openings of stages 2 / 6 / 9 + a shorter stage-load hitch.
//   ?fndW=0       master off = the fndV pin (271035b5): nothing below runs
//   ?fndWroom=0   stages 2 + 9 start room ("the opening" you see first; stage 6's was dressed by fndR): warm (s2) / rose-warm (s9) torch pools on
//                 the room's own cells (torch layer of the lightmap), up to three wall sconces, hanging banners, corner webs, and a few floor
//                 candles / bone piles tucked against the walls. Draw only: sprites + lightmap tint, no collision, no LEVEL entries, no game RNG.
//   ?fndWdoor=0   stages 2 / 6 / 9: the doorways (1-2 wide openings in a wall) within 14 tiles of the start get a lit frame on the side you
//                 approach from: a sconce + flame on each jamb wall, a soft floor glow across the threshold (no hanging chain: it read as white squares).
//                 Same draw-only rule (hash of seed + cell); nothing stands inside the opening.
//   ?fndWlut=0    stage load: the colour-grade LUT chain (9 layered passes, ~50 ms) was rebuilt 4x per stage with the same grade; an identical
//                 call within 4 s (same grade, theme, art state, stage) now replays a copy of the result instead of recomputing it.
//                 ?fndWlutchk=1 (test only) recomputes anyway and counts any difference.
// No damage, HP, spawn, AI, timing, map, RNG, menu or HUD change. Bosses untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndW');
  const M = window.FNDW = { on: !off, k: {}, n: {}, err: [], v: 'fndWa' };
  for (const k of ['room', 'door', 'lut']) M.k[k] = !off && !z('fndW' + k);
  M.k.lutchk = M.k.lut && /[?&]fndWlutchk=1(&|$)/.test(Q);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), dress: M.D ? { st: M.D.st, cells: M.D.cells.length, torch: M.D.torch.length, extra: M.D.extra.length, ban: M.D.ban.length, web: M.D.web.length, floor: M.D.floor.length, doors: M.D.doors.length } : null });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const live = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof SOLID !== 'undefined' && SOLID && LEVEL && LEVEL.start && !(window.M20 && M20.FL && M20.FL.cur);
  const ROOM_ST = { 2: 1, 9: 1 }, DOOR_ST = { 2: 1, 6: 1, 9: 1 };
  // light colours: torch layer rgb weights, floor pool, inner pool, flame tex prefix
  const PAL = { 2: { lt: [1.0, 0.52, 0.2], pool: [255, 132, 40], in: [255, 196, 110], fl: 'flame' }, 6: { lt: [1.0, 0.52, 0.2], pool: [255, 132, 40], in: [255, 196, 110], fl: 'flame' },
    9: { lt: [0.9, 0.5, 0.42], pool: [255, 130, 80], in: [255, 190, 150], fl: 'flame' } };   // s9: a rose-warm flame that reads against the violet stone

  // ---------- dressing layout (cached per level) ----------
  let key = null;
  function layout() {
    const S = LEVEL.start, st = RUN.stage; if (key && key[0] === SOLID && key[1] === S && key[2] === LEVEL.props && key[3] === st) return M.D;
    key = [SOLID, S, LEVEL.props, st];
    const sx = Math.floor(S.x), sy = Math.floor(S.y), sA = ((RUN.seed | 0) ^ st * 7919 ^ 0x5717) | 0;
    const isS = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || !!SOLID[y * MW + x];
    const D = { st, sA, cells: [], torch: [], extra: [], ban: [], web: [], floor: [], doors: [], lights: [], pal: PAL[st] || PAL[2] };
    if (M.k.room && ROOM_ST[st]) {
      const inb = (x, y) => Math.abs(x - sx) <= 4 && Math.abs(y - sy) <= 4;
      const seen = new Set([sy * MW + sx]), q = [[sx, sy]];
      while (q.length) { const [x, y] = q.shift(); D.cells.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy, i = yy * MW + xx; if (!inb(xx, yy) || seen.has(i) || SOLID[i]) continue; seen.add(i); q.push([xx, yy]); } }
      const cells = D.cells;
      for (const pr of (LEVEL.props || [])) if (pr.type === 'torch' && !pr.green && Math.abs(pr.x - S.x) < 5.5 && Math.abs(pr.y - S.y) < 5.5) {
        let best = null, bd = 9; for (const [x, y] of cells) { const d = Math.hypot(x + 0.5 - pr.x, y + 0.5 - pr.y); if (d < bd) { bd = d; best = [x + 0.5, y + 0.5]; } }
        if (!best || bd > 1.6) continue; const dx = best[0] - pr.x, dy = best[1] - pr.y, l = Math.hypot(dx, dy) || 1;
        D.torch.push({ x: pr.x, y: pr.y, z: pr.z || 0.9, px: pr.x + dx / l * 0.8, py: pr.y + dy / l * 0.8 });
      }
      const faces = [];
      for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!isS(x + dx, y + dy)) continue;
        const ox = dy !== 0 ? 1 : 0, oy = dx !== 0 ? 1 : 0;
        if (!isS(x + dx + ox, y + dy + oy) || !isS(x + dx - ox, y + dy - oy)) continue;
        faces.push({ x, y, dx, dy, h: hash(sA, (y * MW + x) * 4 + (dx + 1) * 2 + dy + 1, 17), fx: x + 0.5 + dx * 0.4, fy: y + 0.5 + dy * 0.4 });
      }
      faces.sort((a, b) => a.h - b.h);
      const far = (f, L, d) => L.every(o => Math.hypot(o.fx - f.fx, o.fy - f.fy) >= d);
      const tf = D.torch.map(t => ({ fx: t.x, fy: t.y }));
      for (const f of faces) { if (D.extra.length + D.torch.length >= 3) break; if (!far(f, tf.concat(D.extra), 2.5)) continue; const fz = FH[f.y * MW + f.x] || 0; D.extra.push({ fx: f.fx, fy: f.fy, x: f.x + 0.5 + f.dx * 0.46, y: f.y + 0.5 + f.dy * 0.46, z: fz + 1.05, px: f.x + 0.5 - f.dx * 0.3, py: f.y + 0.5 - f.dy * 0.3 }); }
      for (const f of faces) { if (D.ban.length >= 3) break; if (!far(f, tf.concat(D.extra), 1.4) || !far(f, D.ban, 1.9)) continue; const i = f.y * MW + f.x, ch = CH[i], fh = FH[i] || 0; if (!(ch - fh > 1.6 && ch < 20)) continue; D.ban.push({ fx: f.fx, fy: f.fy, x: f.x + 0.5 + f.dx * 0.36, y: f.y + 0.5 + f.dy * 0.36, z: fh + Math.min(ch - fh - 1.44, 0.95) }); }
      for (const [x, y] of cells) { if (D.web.length >= 2) break; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (!isS(x + dx, y) || !isS(x, y + dy)) continue; const i = y * MW + x, ch = CH[i], fh = FH[i] || 0; if (!(ch - fh > 1.4 && ch < 20) || hash(sA, i, 29 + dx * 3 + dy) > 0.7) continue; D.web.push({ x: x + 0.5 + dx * 0.3, y: y + 0.5 + dy * 0.3, z: fh + Math.min(ch - fh - 0.8, 1.75) }); break; } }
      // floor clutter: against a wall, away from the start spot, the sconces and each other; never on a 1-wide passage cell
      const used = D.extra.concat(D.ban).map(o => ({ fx: o.fx, fy: o.fy }));
      for (const f of faces) {
        if (D.floor.length >= 4) break; const cx = f.x + 0.5, cy = f.y + 0.5;
        if (Math.hypot(cx - S.x, cy - S.y) < 1.8 || !far({ fx: cx, fy: cy }, used.concat(D.floor), 1.6)) continue;
        if ((isS(f.x + 1, f.y) && isS(f.x - 1, f.y)) || (isS(f.x, f.y + 1) && isS(f.x, f.y - 1))) continue;
        const h = hash(sA, f.y * MW + f.x, 41), kind = st === 9 ? (h < 0.6 ? 'cand' : 'bone') : (h < 0.45 ? 'cand' : h < 0.8 ? 'bone' : 'scat');
        D.floor.push({ fx: cx, fy: cy, x: cx + f.dx * 0.3, y: cy + f.dy * 0.3, z: FH[f.y * MW + f.x] || 0, kind });
      }
      for (const L of D.torch.concat(D.extra)) D.lights.push({ x: L.px, y: L.py, r: 2.6, i: 0.5 });
      for (const F of D.floor) if (F.kind === 'cand') D.lights.push({ x: F.x, y: F.y, r: 1.4, i: 0.3 });
    }
    if (M.k.door && DOOR_ST[st]) {
      const cand = [];
      for (let y = Math.max(1, sy - 14); y <= Math.min(MH - 2, sy + 14); y++) for (let x = Math.max(1, sx - 14); x <= Math.min(MW - 2, sx + 14); x++) {
        const i = y * MW + x; if (SOLID[i] || (SKY && SKY[i])) continue;
        for (const [ax, ay] of [[1, 0], [0, 1]]) {   // jambs along (ax,ay); passage along (px,py). Openings 1 or 2 cells wide.
          if (!isS(x - ax, y - ay)) continue;
          const wd = isS(x + ax, y + ay) ? 1 : (!SOLID[(y + ay) * MW + x + ax] && isS(x + 2 * ax, y + 2 * ay)) ? 2 : 0; if (!wd) continue;
          const px = ay, py = ax, ox = (wd - 1) * ax, oy = (wd - 1) * ay;   // (ox,oy) = offset of the second cell
          let ok = true; for (let k = 0; k < wd; k++) { const cx = x + k * ax, cy = y + k * ay; if (isS(cx + px, cy + py) || isS(cx - px, cy - py)) ok = false; } if (!ok) continue;
          // a real opening in a wall, not a corridor: the walls continue on both sides
          if (!isS(x - 2 * ax, y - 2 * ay) || !isS(x + ox + 2 * ax, y + oy + 2 * ay) || !isS(x + ox + ax, y + oy + ay)) continue;
          const mx = x + 0.5 + ox / 2, my = y + 0.5 + oy / 2;
          const sd = Math.sign((S.x - mx) * px + (S.y - my) * py) || 1, nx = x + px * sd, ny = y + py * sd;   // approach side
          if (isS(nx - ax, ny - ay) || isS(nx + ox + ax, ny + oy + ay)) continue;   // the approach side must open wider than the gap
          const d = Math.hypot(mx - S.x, my - S.y); if (d < 1.5) continue;
          const i = y * MW + x, ch = CH[i], fh = FH[i] || 0; if (!(ch < 20 && ch - fh > 1.3)) continue;
          cand.push({ x, y, ax, ay, px: px * sd, py: py * sd, d, fh, ch, wd, mx, my });
        }
      }
      cand.sort((a, b) => a.d - b.d);
      for (const c of cand) {
        if (D.doors.length >= 4) break; if (D.doors.some(o => Math.hypot(o.mx - c.mx, o.my - c.my) < 3)) continue;
        if (ROOM_ST[st] && D.cells.some(([x, y]) => x === c.x && y === c.y)) { /* door of the dressed room: still frame it */ }
        const nx = c.x + c.px, ny = c.y + c.py, J = [];
        for (const s of [1, -1]) {   // jamb wall face on the approach side: the open cell beside the gap on the approach row, facing the jamb wall
          const ox = s > 0 ? nx + c.wd * c.ax : nx - c.ax, oy = s > 0 ? ny + c.wd * c.ay : ny - c.ay, fz = FH[oy * MW + ox] || 0;
          J.push({ x: ox + 0.5 - c.px * 0.46, y: oy + 0.5 - c.py * 0.46, z: fz + Math.min(1.0, (CH[oy * MW + ox] - fz) - 0.45), lx: ox + 0.5, ly: oy + 0.5 });
        }
        const door = Object.assign({}, c, { J, gx: c.mx + c.px * 0.35, gy: c.my + c.py * 0.35, chain: false });
        D.doors.push(door);
        for (const j of J) D.lights.push({ x: j.lx, y: j.ly, r: 2.0, i: 0.3 });
      }
    }
    M.D = D; cnt('layout'); return D;
  }
  // lightmap: torch (flicker) layer, line-of-sight checked per texel, re-stamped whenever the active array is replaced or rebuilt
  const SEEN = new WeakMap();
  function lmStamp(D) {
    if (typeof LTr === 'undefined' || !LTr || typeof LR === 'undefined' || !D.lights.length) return;
    if (!D.lm) {
      const LW = MW * LR, LH = MH * LR, add = [];
      for (const T of D.lights) {
        const x0 = Math.max(0, Math.floor((T.x - T.r) * LR)), x1 = Math.min(LW - 1, Math.ceil((T.x + T.r) * LR)), y0 = Math.max(0, Math.floor((T.y - T.r) * LR)), y1 = Math.min(LH - 1, Math.ceil((T.y + T.r) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
          const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - T.x, wy - T.y); if (d > T.r) continue;
          const ci = Math.floor(wy) * MW + Math.floor(wx); if (!SOLID[ci] && typeof losCells === 'function' && !losCells(T.x, T.y, wx, wy)) continue;
          if (SOLID[ci]) { const cx = Math.floor(wx) + 0.5, cy = Math.floor(wy) + 0.5; const ex = cx + Math.sign(T.x - cx) * 0.55, ey = cy + Math.sign(T.y - cy) * 0.55; if (typeof losCells === 'function' && !losCells(T.x, T.y, ex, ey)) continue; }
          let k = 1 - d / T.r; k = k * k * T.i; add.push(ly * LW + lx, k);
        }
      }
      D.lm = add; D.sent = add.length ? add[0] : -1; M.n.lmCells = add.length / 2;
    }
    // own sentinel: the last texel of the map (always rock, never lit) carries a tiny mark, so another stamper (fndR's stage 6 room shares
    // texels with the doorway lights) cannot make us stamp twice; a rebuild of the layer clears the mark and we stamp again
    const a = LTr, Z = a.length - 1, mk = SEEN.get(a);
    if (D.sent < 0 || Z < 1) return;
    if (mk && mk.D === D && a[Z] === mk.v) return;
    const A = D.lm, g = LTg, b = LTb, c = D.pal.lt;
    for (let n = 0; n < A.length; n += 2) { const j = A[n], k = A[n + 1]; if (j >= Z) continue; a[j] += c[0] * k; g[j] += c[1] * k; b[j] += c[2] * k; }
    a[Z] = Math.fround(a[Z] + 0.0009765625); SEEN.set(a, { D, v: a[Z] }); cnt('lmStamp');
  }
  M.layoutNow = () => (live() && (ROOM_ST[RUN.stage] || DOOR_ST[RUN.stage]) ? layout() : null);
  if (M.k.room || M.k.door) poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs.apply(this, arguments);
      try {
        if (S0 && S0.push && live() && (ROOM_ST[RUN.stage] || DOOR_ST[RUN.stage]) && (G.state === 'play' || G.state === 'pick') && Math.abs(P.x - LEVEL.start.x) < 30 && Math.abs(P.y - LEVEL.start.y) < 30) {
          const D = layout(), t = G.t || 0, T = Engine.tex, pal = D.pal;
          const gl = (x, y, zz, w, h, a, c) => S0.push({ tex: 'glow_w', x, y, z: zz, w, h, add: true, alpha: a, lit: false, tint: [c[0], c[1], c[2], 1] });
          lmStamp(D);
          const flame = (x, y, zz, s) => { const f = ((t * 11 + x * 3) | 0) % 4, fl = 1 + Math.sin(t * 17 + y) * 0.08; const tx = pal.fl + f;
            if (T.sconce) S0.push({ tex: 'sconce', x, y, z: zz, w: 0.14 * s, h: 0.24 * s });
            if (T[tx]) S0.push({ tex: tx, x, y, z: zz + 0.2 * s, w: 0.15 * s * fl, h: 0.24 * s * fl, lit: false, glow: 0.35, rim: 0 });
            gl(x, y, zz - 0.05, 0.75 * fl * s, 0.75 * fl * s, 0.42 * fl, pal.pool); };
          for (const L of D.torch.concat(D.extra)) {
            const fl = 1 + 0.07 * Math.sin(t * 9 + L.x * 3) + 0.04 * Math.sin(t * 23 + L.y), fz = floorAt(L.px, L.py); if (fz > 50) continue;
            gl(L.px, L.py, fz + 0.01, 2.6 * fl, 0.4, 0.34 * fl, pal.pool); gl(L.px, L.py, fz + 0.02, 1.4 * fl, 0.22, 0.28 * fl, pal.in); gl(L.x, L.y, L.z - 0.7, 2.0 * fl, 1.9 * fl, 0.2 * fl, pal.pool);
          }
          for (const L of D.extra) flame(L.x, L.y, L.z, 1);
          const bt = T.t_banner ? 't_banner' : T.l_banner ? 'l_banner' : null;
          if (bt) for (const B of D.ban) S0.push({ tex: bt, x: B.x, y: B.y, z: B.z + 0.03 * Math.sin(t * 0.9 + B.x), w: 0.55, h: 1.4, lit: true, alpha: 0.95 });
          if (T.web) for (const W of D.web) S0.push({ tex: 'web', x: W.x, y: W.y, z: W.z, w: 0.85, h: 0.85, alpha: 0.5, lit: true, rim: 0 });
          for (const F of D.floor) {
            if (F.kind === 'cand') { const tx = T.p_m14candles ? 'p_m14candles' : T.candelabra ? 'candelabra' : null; if (tx) S0.push({ tex: tx, x: F.x, y: F.y, z: F.z, w: 0.34, h: 0.34, lit: true }); const fl = 1 + 0.08 * Math.sin(t * 13 + F.x * 5); gl(F.x, F.y, F.z + 0.22, 0.55 * fl, 0.45 * fl, 0.3 * fl, pal.in); gl(F.x, F.y, F.z + 0.01, 1.3, 0.25, 0.22, pal.pool); }
            else if (F.kind === 'bone') { if (T.bonepile) S0.push({ tex: 'bonepile', x: F.x, y: F.y, z: F.z, w: 0.42, h: 0.26, lit: true }); }
            else if (T.bonescatter) S0.push({ tex: 'bonescatter', x: F.x, y: F.y, z: F.z, w: 0.5, h: 0.16, lit: true });
          }
          for (const Dd of D.doors) {
            for (const j of Dd.J) { flame(j.x, j.y, j.z, 1.1); const fz = floorAt(j.lx, j.ly); if (fz < 50) gl(j.lx, j.ly, fz + 0.01, 2.0, 0.34, 0.26, pal.pool); }
            gl(Dd.gx, Dd.gy, Dd.fh + 0.015, 1.2 * Dd.wd, 0.28, 0.24, pal.in);
            if (Dd.chain && T.m20_chains) S0.push({ tex: 'm20_chains', x: Dd.mx + Dd.px * 0.52, y: Dd.my + Dd.py * 0.52, z: Dd.ch - 0.75, w: 0.5, h: 0.75, lit: true, alpha: 0.9 });
          }
        }
      } catch (e) { fail('cs', e); }
      return S0;
    };
    cp(_cs, collectSprites); M.csHooked = 1; return true;
  }, 4200);

  // ---------- lut: replay an identical colour-grade build ----------
  if (M.k.lut) {
    const LC = { k: null, t: 0, lut: null }; M.LC = LC;
    const lutKey = g => { let a = ''; try { a = window.ART ? (ART.theme + ':' + ART.post + ':' + (ART.st ? ART.st().live : '')) : ''; } catch (e) { } return JSON.stringify(g === undefined ? '_u' : g) + '|' + (RUN && RUN.hub ? 'h' : RUN.stage + ':' + (RUN.cfg && RUN.cfg.theme)) + '|' + a + '|' + (window.M21V && M21V.theme) + '|' + (window.M38 && M38.bypassPal ? 1 : 0); };
    poll(() => {
      if (typeof buildLUT !== 'function' || typeof FX === 'undefined' || !buildLUT._m21v || typeof G === 'undefined' || G.state !== 'play') return false;
      if (!M.t0) { M.t0 = performance.now(); return false; } if (performance.now() - M.t0 < 2500) return false;   // let every other wrapper install first
      const _bl = buildLUT;
      buildLUT = function (grd) {
        const k = lutKey(grd), now = performance.now();
        if (LC.lut && LC.k === k && now - LC.t < 4000 && !M.k.lutchk) { FX.lut = LC.lut.slice(); cnt('lutHit'); return; }
        const r = _bl.apply(this, arguments);
        try {
          if (FX.lut) {
            if (M.k.lutchk && LC.lut && LC.k === k && now - LC.t < 4000) { cnt('lutChk'); const A = FX.lut, B = LC.lut; let d = A.length !== B.length ? 1 : 0; for (let i = 0; !d && i < A.length; i++) if (A[i] !== B[i]) d = 1; if (d) cnt('lutDiff'); }
            LC.k = k; LC.t = now; LC.lut = FX.lut.slice(); cnt('lutMiss');
          }
        } catch (e) { fail('lut', e); }
        return r;
      };
      cp(_bl, buildLUT); M.lutHooked = 1; return true;
    }, 2000);
  }
})();
