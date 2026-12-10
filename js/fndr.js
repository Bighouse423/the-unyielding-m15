// ===== fndR (slice 11, owner t652u "do it all"): new key-room puzzles (in exp01.js) + stage 6 start room colour.
//   ?fndR=0        master off = the fndQ pin (99ab00f5): no new rooms (exp01.js reads the same flag), nothing below runs
//   ?fndRplates=0  (exp01.js) stages 5 + 10 keep the old hop key room instead of the timed three-stone room
//   ?fndRmural=0   (exp01.js) stage 8 keeps the old hop key room instead of the colour-order room
//   ?fndRs6=0      stage 6 start room: no warm torch pools (torch layer of the lightmap, room cells only) / hanging banners / corner webs / moss-damp-blood wall variants
//                  (folds in and replaces fndQ part e, ?fndQdecal=1). Draw only: sprites, lightmap tint, wall art variants; no collision,
//                  no LEVEL.lights entries, no game RNG (hash of seed + cell).
// No damage, HP, spawn, AI, timing, menu or HUD change. Bosses untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndR');
  const M = window.FNDR = { on: !off, k: {}, n: {}, err: [], v: 'fndRa' };
  for (const k of ['s6']) M.k[k] = !off && !z('fndR' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), room: M.room ? { cells: M.room.cells.length, torches: M.room.torch.length, banners: M.room.ban.length, webs: M.room.web.length, extra: M.room.extra.length } : null, decalN: M.decalN });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const live6 = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && RUN.stage === 6 && typeof SOLID !== 'undefined' && SOLID && LEVEL && LEVEL.start && !(window.M20 && M20.FL && M20.FL.cur);

  // ---------- s6. the stage 6 start room ----------
  if (M.k.s6) {
    let key = null;
    // the room = open cells flood-filled from the start inside a 9x9 box (cached per level)
    function room() {
      const S = LEVEL.start; if (key && key[0] === SOLID && key[1] === S && key[2] === LEVEL.props) return M.room;
      key = [SOLID, S, LEVEL.props];
      const sx = Math.floor(S.x), sy = Math.floor(S.y), sA = ((RUN.seed | 0) ^ 6 * 7919) | 0, inb = (x, y) => Math.abs(x - sx) <= 4 && Math.abs(y - sy) <= 4;
      const seen = new Set([sy * MW + sx]), cells = [], q = [[sx, sy]];
      while (q.length) { const [x, y] = q.shift(); cells.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy, i = yy * MW + xx; if (!inb(xx, yy) || seen.has(i) || SOLID[i]) continue; seen.add(i); q.push([xx, yy]); } }
      const R = { cells, set: seen, torch: [], ban: [], web: [], extra: [], sA };
      const isS = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || !!SOLID[y * MW + x];
      for (const pr of (LEVEL.props || [])) if (pr.type === 'torch' && !pr.green && Math.abs(pr.x - S.x) < 5.5 && Math.abs(pr.y - S.y) < 5.5) {
        let best = null, bd = 9; for (const [x, y] of cells) { const d = Math.hypot(x + 0.5 - pr.x, y + 0.5 - pr.y); if (d < bd) { bd = d; best = [x + 0.5, y + 0.5]; } }
        if (!best || bd > 1.6) continue; const dx = best[0] - pr.x, dy = best[1] - pr.y, l = Math.hypot(dx, dy) || 1;
        R.torch.push({ x: pr.x, y: pr.y, z: pr.z || 0.9, px: pr.x + dx / l * 0.8, py: pr.y + dy / l * 0.8 });
      }
      // wall faces: an open room cell with a solid neighbour (not a doorway: both side cells along the wall must be solid-backed too)
      const faces = [];
      for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!isS(x + dx, y + dy)) continue;
        const ox = dy !== 0 ? 1 : 0, oy = dx !== 0 ? 1 : 0;
        if (!isS(x + dx + ox, y + dy + oy) || !isS(x + dx - ox, y + dy - oy)) continue;
        faces.push({ x, y, dx, dy, h: hash(sA, (y * MW + x) * 4 + (dx + 1) * 2 + dy + 1, 17), fx: x + 0.5 + dx * 0.4, fy: y + 0.5 + dy * 0.4 });
      }
      faces.sort((a, b) => a.h - b.h);
      const far = (f, L, d) => L.every(o => Math.hypot(o.fx - f.fx, o.fy - f.fy) >= d);
      const tf = R.torch.map(t => ({ fx: t.x, fy: t.y }));
      for (const f of faces) { if (R.extra.length + R.torch.length >= 3) break; if (!far(f, tf.concat(R.extra), 2.5)) continue; const x = x0(f), y = y0(f); R.extra.push({ fx: f.fx, fy: f.fy, x, y, z: 1.05, px: f.x + 0.5 - f.dx * 0.3, py: f.y + 0.5 - f.dy * 0.3 }); }
      function x0(f) { return f.x + 0.5 + f.dx * 0.46; } function y0(f) { return f.y + 0.5 + f.dy * 0.46; }
      for (const f of faces) { if (R.ban.length >= 3) break; if (!far(f, tf.concat(R.extra), 1.4) || !far(f, R.ban, 1.9)) continue; const i = f.y * MW + f.x, ch = CH[i]; if (!(ch > 1.6 && ch < 20)) continue; R.ban.push({ fx: f.fx, fy: f.fy, x: f.x + 0.5 + f.dx * 0.36, y: f.y + 0.5 + f.dy * 0.36, z: Math.min(ch - 1.44, 0.95) }); }
      // corner webs: an open cell with two orthogonal solid neighbours
      for (const [x, y] of cells) { if (R.web.length >= 2) break; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (!isS(x + dx, y) || !isS(x, y + dy)) continue; const ch = CH[y * MW + x]; if (!(ch > 1.4 && ch < 20) || hash(sA, y * MW + x, 29 + dx * 3 + dy) > 0.7) continue; R.web.push({ x: x + 0.5 + dx * 0.3, y: y + 0.5 + dy * 0.3, z: Math.min(ch - 0.8, 1.75) }); break; } }
      M.room = R; cnt('room'); return R;
    }
    // warm torch pools in the torch (flicker) layer of the lightmap, on the room's own cells and walls only. Re-stamped whenever
    // the active array changes or was rebuilt in place (sentinel cell), so it survives buildLightmap / the m21art art arrays.
    const SEEN = new WeakMap();
    function lmStamp(R) {
      if (typeof LTr === 'undefined' || !LTr || typeof LR === 'undefined') return;
      if (!R.lm) {
        const pts = R.torch.concat(R.extra).map(L => ({ x: L.px, y: L.py, r: 2.6, i: 0.5 })), mask = new Set();
        for (const [x, y] of R.cells) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = (y + dy) * MW + x + dx; if ((dx === 0 && dy === 0) || SOLID[i]) mask.add(i); }
        const LW = MW * LR, LH = MH * LR, add = [];
        for (const T of pts) {
          const x0 = Math.max(0, Math.floor((T.x - T.r) * LR)), x1 = Math.min(LW - 1, Math.ceil((T.x + T.r) * LR)), y0 = Math.max(0, Math.floor((T.y - T.r) * LR)), y1 = Math.min(LH - 1, Math.ceil((T.y + T.r) * LR));
          for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
            const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - T.x, wy - T.y); if (d > T.r) continue;
            if (!mask.has(Math.floor(wy) * MW + Math.floor(wx))) continue;
            let k = 1 - d / T.r; k = k * k * T.i; add.push(ly * LW + lx, k);
          }
        }
        R.lm = add; R.sent = add.length ? add[0] : -1; M.n.lmCells = add.length / 2;
      }
      if (R.sent < 0 || R.sent >= LTr.length) return;
      const a = LTr, mk = SEEN.get(a);
      if (mk && mk.R === R && a[R.sent] === mk.v) return;
      const A = R.lm, g = LTg, b = LTb;
      for (let n = 0; n < A.length; n += 2) { const j = A[n], k = A[n + 1]; a[j] += 1.0 * k; g[j] += 0.52 * k; b[j] += 0.2 * k; }
      SEEN.set(a, { R, v: a[R.sent] }); cnt('lmStamp');
    }
    M.roomNow = () => (live6() ? room() : null);
    poll(() => {
      if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
      const _cs = collectSprites;
      collectSprites = function (cam) {
        const S0 = _cs.apply(this, arguments);
        try {
          if (S0 && S0.push && live6() && (G.state === 'play' || G.state === 'pick') && Math.abs(P.x - LEVEL.start.x) < 24 && Math.abs(P.y - LEVEL.start.y) < 24) {
            const R = room(), t = G.t || 0, T = Engine.tex;
            const gl = (x, y, zz, w, h, a, c) => S0.push({ tex: 'glow_w', x, y, z: zz, w, h, add: true, alpha: a, lit: false, tint: [c[0], c[1], c[2], 1] });
            lmStamp(R);
            for (const L of R.torch.concat(R.extra)) {
              const fl = 1 + 0.07 * Math.sin(t * 9 + L.x * 3) + 0.04 * Math.sin(t * 23 + L.y), fz = floorAt(L.px, L.py); if (fz > 50) continue;
              gl(L.px, L.py, fz + 0.01, 2.6 * fl, 0.4, 0.36 * fl, [255, 132, 40]);     // the warm pool on the floor
              gl(L.px, L.py, fz + 0.02, 1.4 * fl, 0.22, 0.3 * fl, [255, 196, 110]);
              gl(L.x, L.y, L.z - 0.7, 2.0 * fl, 1.9 * fl, 0.22 * fl, [255, 120, 45]);   // wash on the wall around the flame
            }
            for (const L of R.extra) {   // up to three lit points: a plain sconce torch, drawn like the game's own torch
              const f = ((t * 11 + L.x * 3) | 0) % 4, fl = 1 + Math.sin(t * 17 + L.y) * 0.08;
              if (T.sconce) S0.push({ tex: 'sconce', x: L.x, y: L.y, z: L.z, w: 0.14, h: 0.24 });
              if (T['flame' + f]) S0.push({ tex: 'flame' + f, x: L.x, y: L.y, z: L.z + 0.2, w: 0.15 * fl, h: 0.24 * fl, lit: false, glow: 0.35, rim: 0 });
              gl(L.x, L.y, L.z - 0.05, 0.75 * fl, 0.75 * fl, 0.42 * fl, [255, 140, 40]);
            }
            const bt = T.t_banner ? 't_banner' : T.l_banner ? 'l_banner' : null;
            if (bt) for (const B of R.ban) S0.push({ tex: bt, x: B.x, y: B.y, z: B.z + 0.03 * Math.sin(t * 0.9 + B.x), w: 0.55, h: 1.4, lit: true, alpha: 0.95 });
            if (T.web) for (const W of R.web) S0.push({ tex: 'web', x: W.x, y: W.y, z: W.z, w: 0.85, h: 0.85, alpha: 0.5, lit: true, rim: 0 });
          }
        } catch (e) { fail('s6cs', e); }
        return S0;
      };
      cp(_cs, collectSprites); M.csHooked = 1; return true;
    }, 4000);
    // moss / damp / blood wall variants on the room's walls (fndQ part e, denser and limited to the room's own faces)
    poll(() => {
      if (!window.FNDJ || !FNDJ.k || !FNDJ.k.wall) return true;
      if (!FNDJ.wallHooked || typeof M34V === 'undefined' || !FNDJ._var) return false;
      if (window.FNDM && FNDM.on && FNDM.k.wall && !FNDM.wallHooked) return false;
      if (window.FNDQ && FNDQ.k && FNDQ.k.decal && !FNDQ.decalHooked) return false;
      const d0 = Object.getOwnPropertyDescriptor(M34V, 'w'); if (!d0 || !d0.get) return false;
      const VD = new WeakMap(); const keep = (def, v) => { let c = VD.get(def); if (!c) { c = new Map(); VD.set(def, c); } let o = c.get(v); if (!o) { o = Object.assign({}, def, { base: v.base, fndR: 1 }); c.set(v, o); } return o; };
      let sig = [], cache = null;
      function build(src) {
        const R = room(), out = src.slice(); let n = 0; const done = new Set();
        for (const [x, y] of R.cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const xx = x + dx, yy = y + dy, i = yy * MW + xx; if (xx < 1 || yy < 1 || xx >= MW - 1 || yy >= MH - 1 || done.has(i)) continue; done.add(i);
          const sv = src[i]; if (!sv || !SOLID[i] || sv.fndJ || sv.fndM || sv.fndQ || !sv.base || sv.base.w !== 64 || sv.base.h !== 64) continue;
          if (sv.tall && (sv.tall.span > 0 || sv.tall.rep)) continue;
          const h = hash(R.sA, MW * 131 + MH + i, 93); if (h > 0.72) continue;
          const V = FNDJ._var(sv.base); if (!V) continue;
          const v = h < 0.3 ? V.moss : h < 0.5 ? V.damp : h < 0.6 ? (V.roll || V.damp) : V.blood;
          if (v && v.base) { out[i] = keep(sv, v); n++; }
        }
        M.decalN = n; cnt('decalBuild'); return out;
      }
      Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true, set: d0.set,
        get() {
          const src = d0.get.call(M34V);
          if (!src || !live6()) return src;
          if (sig[0] !== SOLID || sig[1] !== src || sig[2] !== WT || sig[3] !== LEVEL.start) { sig = [SOLID, src, WT, LEVEL.start]; try { cache = build(src); } catch (e) { fail('decal', e); cache = null; } }
          return cache || src;
        } });
      M.decalHooked = 1; return true;
    }, 4600);
  }
})();
