'use strict';
// ===== fndS64a: Lower & Upper Floor Gate/Lock Flicker Fix + Unlock Clarity =====
// Switches:
//   ?fndS64=0         master kill (= fndS63a exactly; installs zero hooks)
//   ?fndS64flicker=0  lower & upper floor gate/lock flicker fix off
//   ?fndS64clarity=0  clear unlock status & requirement prompt off
// Standing rules:
//   - Strict zero FPS loss: NEVER wraps collectSprites, ZERO per-frame allocations,
//     ZERO Math.random() calls, zero-overhead fast path when no floor gate/lock is in view.
//   - Zero gameplay/difficulty/boss/RNG/map changes.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS64');
  const K = {
    flicker: ALL && !off('fndS64flicker'),
    clarity: ALL && !off('fndS64clarity'),
  };
  const M = window.FNDS64 = {
    v: 'fndS64a',
    on: ALL,
    k: K,
    n: {
      locksDrawn: 0,
      glowsStabilized: 0,
      panelsDrawn: 0,
      err: 0,
    },
    err: [],
  };
  if (!ALL) return;

  const fail = (w, e) => {
    M.n.err++;
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };

  // =========================================================================
  // PART A: ELIMINATE LOWER & UPPER FLOOR GATE/LOCK FLICKER (?fndS64flicker=0)
  // =========================================================================
  // Root causes fixed:
  //   1. m20m.js intercepts m20_chains in drawSprites and draws it via blitFlat()
  //      with 1/16-tile quantized world & camera coords plus solidD wall-shoving.
  //      On upper floors (m20_ladder shares exact x,y with m20_chains), quantized
  //      depth flips above/below ZB every ~0.03 tiles -> severe z-fighting where
  //      ladder rungs slice through the golden padlock on alternating frames.
  //      On lower floors (m21z_arch), 1/16-tile snapping makes the lock stutter/jump
  //      relative to the smooth archway, and near walls solidD detaches the lock.
  //   2. m26.js animates 5 additive glow_w sprites on m21z_arch with high-frequency
  //      sin(t*9) / sin(t*8) / sin(t*5) modulation, strobing 3,400-4,100 px on the
  //      lower floor gate by up to +-46 RGB per frame even while standing still.
  // Fix:
  //   - Pre-allocated scratch buffers (zero per-frame allocations).
  //   - Fast-path returns immediately when no floor gate or lock is in S.
  //   - Stabilizes m26 archway glow_w alphas to a steady warm illumination.
  //   - Pulls m20_chains out before m20m.js sees it, draws all other sprites via
  //     the existing drawSprites chain, then blits each m20_chains lock with exact
  //     un-quantized float camera projection anchored 0.18 tiles in front of its
  //     gate (m20_ladder / m21z_arch) toward the camera, tested cleanly against ZB.
  if (K.flicker && typeof drawSprites === 'function') {
    const MAX_G = 16;
    const _gx = new Float64Array(MAX_G);
    const _gy = new Float64Array(MAX_G);
    const _gz = new Float64Array(MAX_G);
    const _gk = new Uint8Array(MAX_G);   // 1 = m21z_arch (lower), 2 = m20_ladder (upper)
    const _ga = new Float64Array(MAX_G);
    const _locks = [];
    const _keep = [];

    function blitLockClean(cam, s, wx, wy, z0, z1, hw) {
      const tex = Engine.tex && Engine.tex[s.tex];
      if (!tex || typeof PIX === 'undefined' || typeof ZB === 'undefined') return;
      const td = tex.d, tw = tex.w, th = tex.h;
      const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
      const rx = wx - cam.x, ry = wy - cam.y;
      const depth = rx * dx + ry * dy;
      if (depth < 0.14) return;
      const lat = -rx * dy + ry * dx;
      const sc = EP / depth;
      const cx = EW * 0.5 + lat * sc;
      const halfPx = hw * sc;
      const xa = cx - halfPx, xb = cx + halfPx;
      const c0 = Math.max(0, Math.ceil(xa - 0.5));
      const c1 = Math.min(EW, Math.floor(xb + 0.5));
      if (c1 <= c0) return;

      const hor = EH * 0.5 + cam.pitch;
      const yt = hor - (z1 - cam.eye) * sc;
      const yb = hor - (z0 - cam.eye) * sc;
      const r0 = Math.max(0, Math.ceil(yt - 0.5));
      const r1 = Math.min(EH, Math.floor(yb + 0.5));
      if (r1 <= r0) return;

      const aK = s.alpha === undefined ? 1 : s.alpha;
      if (aK <= 0.02) return;
      const invW = tw / (xb - xa || 1);
      const invH = th / (yb - yt || 1);

      for (let c = c0; c < c1; c++) {
        let u = ((c + 0.5 - xa) * invW) | 0;
        if (u < 0) u = 0; else if (u >= tw) u = tw - 1;
        for (let r = r0; r < r1; r++) {
          const idx = r * EW + c;
          if (ZB[idx] <= depth) continue;
          let v = ((r + 0.5 - yt) * invH) | 0;
          if (v < 0) v = 0; else if (v >= th) v = th - 1;
          const p = td[v * tw + u];
          const a0 = ((p >>> 24) * aK) | 0;
          if (a0 < 10) continue;
          PIX[idx] = 0xff000000 | (p & 0x00ffffff);
          ZB[idx] = depth;
        }
      }
      M.n.locksDrawn++;
    }

    const _ds = drawSprites;
    drawSprites = function (cam, S) {
      if (!S || !S.length) return _ds.apply(this, arguments);
      let gateN = 0, lockN = 0;
      const n = S.length;
      for (let i = 0; i < n; i++) {
        const s = S[i];
        if (!s) continue;
        const tn = s.tex;
        if (tn === 'm20_chains') {
          _locks[lockN++] = s;
        } else if (tn === 'm21z_arch') {
          if (gateN < MAX_G) {
            _gx[gateN] = s.x; _gy[gateN] = s.y; _gz[gateN] = s.z || 0;
            _gk[gateN] = 1; _ga[gateN] = s.alpha === undefined ? 1 : s.alpha;
            gateN++;
          }
        } else if (tn === 'm20_ladder') {
          if (gateN < MAX_G) {
            _gx[gateN] = s.x; _gy[gateN] = s.y; _gz[gateN] = s.z || 0;
            _gk[gateN] = 2; _ga[gateN] = s.alpha === undefined ? 1 : s.alpha;
            gateN++;
          }
        }
      }

      // Fast path: no floor gates or locks in view -> zero overhead
      if (gateN === 0 && lockN === 0) return _ds.apply(this, arguments);

      try {
        // Stabilize m26 lower-floor archway additive glow_w sprites (eliminates high-freq strobe)
        if (gateN > 0) {
          for (let i = 0; i < n; i++) {
            const s = S[i];
            if (!s || !s.add || s.tex !== 'glow_w') continue;
            if (s.w <= 0.12) continue; // leave tiny rising ember motes untouched
            for (let g = 0; g < gateN; g++) {
              if (_gk[g] !== 1) continue;
              const ddx = s.x - _gx[g], ddy = s.y - _gy[g];
              if (ddx * ddx + ddy * ddy < 1.5625) { // within 1.25 tiles of m21z_arch
                const ga = _ga[g];
                // Match midpoint warmth of m26's fl() without sin(t*9) strobing
                if (s.w > 0.55) s.alpha = 0.36 * ga;        // floor candle glow
                else if (s.h > 0.45) s.alpha = 0.20 * ga;   // archway interior glow
                else s.alpha = 0.40 * ga;                   // arch sconce torch glow
                M.n.glowsStabilized++;
                break;
              }
            }
          }
        }

        if (lockN === 0) return _ds.apply(this, arguments);

        // Strip m20_chains into _locks so m20m.js never applies quantized blitFlat/solidD
        let kn = 0;
        for (let i = 0; i < n; i++) {
          const s = S[i];
          if (s && s.tex === 'm20_chains') continue;
          _keep[kn++] = s;
        }
        _keep.length = kn;

        const r = _ds.call(this, cam, _keep);

        // Blit each m20_chains lock smoothly in front of its gate with exact float depth
        for (let i = 0; i < lockN; i++) {
          const s = _locks[i];
          let ax = s.x, ay = s.y, gz = s.z || 0, gKind = 0, bestD2 = 0.4225;
          for (let g = 0; g < gateN; g++) {
            const ddx = s.x - _gx[g], ddy = s.y - _gy[g];
            const d2 = ddx * ddx + ddy * ddy;
            if (d2 < bestD2) {
              bestD2 = d2;
              ax = _gx[g]; ay = _gy[g]; gz = _gz[g]; gKind = _gk[g];
            }
          }
          const toX = cam.x - ax, toY = cam.y - ay;
          const dist = Math.hypot(toX, toY) || 1;
          const pull = gKind ? 0.18 : 0.12;
          const wx = ax + (toX / dist) * pull;
          const wy = ay + (toY / dist) * pull;
          let z0, z1, hw;
          if (gKind === 2) {          // Upper floor ladder lock
            z0 = gz + 0.42; z1 = gz + 1.32; hw = 0.42;
          } else if (gKind === 1) {   // Lower floor archway lock
            z0 = gz + 0.26; z1 = gz + 1.16; hw = 0.45;
          } else {                    // Other doorway chain lock
            z0 = gz; z1 = gz + (s.h || 0.85); hw = (s.w || 0.85) * 0.5;
          }
          blitLockClean(cam, s, wx, wy, z0, z1, hw);
        }
        return r;
      } catch (e) {
        fail('flicker', e);
        return _ds.apply(this, arguments);
      }
    };
    for (const k of Object.keys(_ds)) drawSprites[k] = _ds[k];
    drawSprites._fndS64 = 1;
  }

  // =========================================================================
  // PART B: CLEAR UNLOCK COMMUNICATION (?fndS64clarity=0)
  // =========================================================================
  if (K.clarity) {
    const ACT_STAGES = [[1, 2, 3], [4, 5, 6], [7, 8, 9, 10]];
    const ACT_ROMAN = ['I', 'II', 'III'];

    function actIndexFor(st) {
      if (st <= 3) return 0;
      if (st <= 6) return 1;
      return 2;
    }

    function openHintForAct(FL, stage) {
      try {
        const plan = (typeof RUN !== 'undefined' && RUN.floors) ? RUN.floors : null;
        if (!plan || !Array.isArray(plan.open)) return '';
        const done = Array.isArray(plan.done) ? plan.done : [];
        // 1) Check if the other floor on THIS exact stage is open
        if (FL.ents) {
          for (let i = 0; i < FL.ents.length; i++) {
            const e = FL.ents[i];
            if (e && e.state === 'open') {
              const d = FL.defs && FL.defs[e.id];
              if (d) return 'Open on this stage: ' + d.name + (e.which === 'up' ? ' (Upper)' : ' (Lower)');
            }
          }
        }
        // 2) Otherwise check which floor in this Act is open and not yet done
        const ai = actIndexFor(stage);
        const stages = ACT_STAGES[ai];
        for (let i = 0; i < plan.open.length; i++) {
          const id = plan.open[i];
          if (done.indexOf(id) >= 0) continue;
          const d = FL.defs && FL.defs[id];
          if (!d) continue;
          if (stages.indexOf(d.stage) >= 0) {
            return 'Open in Act ' + ACT_ROMAN[ai] + ': Stage ' + d.stage + ' - ' + d.name;
          }
        }
        return 'Act ' + ACT_ROMAN[ai] + ' side floor already explored this run';
      } catch (e) {
        return '';
      }
    }

    // Suppress m20floor.js's old vague 2-line prompt so our clearer panel replaces it cleanly
    let _hookedFY = false;
    function hookFloorY() {
      if (_hookedFY) return true;
      if (!window.M64I || typeof M64I.floorY !== 'function') return false;
      const _fy = M64I.floorY;
      M64I.floorY = function () {
        if (K.clarity) return -400;
        return _fy.apply(this, arguments);
      };
      M64I._fndS64fy = _fy;
      _hookedFY = true;
      return true;
    }
    if (!hookFloorY()) {
      let tries = 0;
      const iv = setInterval(() => { if (hookFloorY() || ++tries > 60) clearInterval(iv); }, 100);
    }

    function drawPanel(ctx, l1, l2, l3, accent, borderCol, tagText, tagBg) {
      const sw = typeof W === 'number' ? W : 480;
      const has3 = !!l3;
      const bw = Math.min(sw - 16, has3 ? 344 : 316);
      const bh = has3 ? 39 : 28;
      const bx = Math.round((sw - bw) * 0.5);
      let by = 24;
      try {
        if (window.M64I && typeof M64I.bandTop === 'function') by = Math.round(M64I.bandTop() + 4);
      } catch (e) { }
      if (by < 14) by = 14;

      ctx.save();
      // Gothic dark backdrop
      ctx.fillStyle = 'rgba(8, 2, 16, 0.88)';
      ctx.fillRect(bx, by, bw, bh);
      // Outer crisp border
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      // Subtle top accent bar & corner ticks
      ctx.fillStyle = accent;
      ctx.fillRect(bx + 1, by + 1, 3, 1);
      ctx.fillRect(bx + bw - 4, by + 1, 3, 1);
      ctx.fillRect(bx + 1, by + bh - 2, 3, 1);
      ctx.fillRect(bx + bw - 4, by + bh - 2, 3, 1);

      // Optional compact status tag pill on left edge of line 1
      const cx = sw * 0.5;
      if (tagText) {
        ctx.fillStyle = tagBg;
        ctx.fillRect(bx + 3, by + 3, bw - 6, 11);
      }
      ctx.restore();

      if (typeof text === 'function') {
        text(ctx, l1, cx, by + 5, accent, 'center', 0.82);
        text(ctx, l2, cx, by + 16, '#ede4d8', 'center', 0.72);
        if (has3) text(ctx, l3, cx, by + 27, '#ffd98a', 'center', 0.70);
      }
      M.n.panelsDrawn++;
    }

    function drawClarityHUD(ctx) {
        try {
          if (typeof RUN === 'undefined' || !RUN.on || RUN.hub || G.state !== 'play' || G.paused) return false;
          if (window.M9 && M9.ui && M9.ui.kind && M9.ui.kind !== 'tip') return false;
          if (typeof ALTARUI !== 'undefined' && ALTARUI.open) return false;
          const FL = window.M20 && M20.FL;
          if (!FL) return false;
          // Respect floor arrival bigText card guard (same as fndb6)
          if (G.bigText && G.bigText.t < (G.bigText.dur || 3)) return false;

          if (!FL.cur) {
            const ents = FL.ents;
            if (!ents || !ents.length) return false;
            let best = null, bestD = 3.0;
            for (let i = 0; i < ents.length; i++) {
              const e = ents[i];
              const d = Math.hypot(P.x - e.x, P.y - e.y);
              if (d < bestD) { bestD = d; best = e; }
            }
            if (!best) return false;
            const def = FL.defs && FL.defs[best.id];
            if (!def) return false;
            const up = best.which === 'up';
            const dirLabel = up ? '▲ UPPER FLOOR: ' : '▼ LOWER FLOOR: ';

            if (best.state === 'open') {
              const col = up ? '#ffe498' : '#9cffc8';
              const bdr = up ? 'rgba(255,220,120,0.78)' : 'rgba(130,255,185,0.78)';
              const bg = up ? 'rgba(90,65,18,0.35)' : 'rgba(18,75,48,0.35)';
              drawPanel(
                ctx,
                '[UNLOCKED] ' + dirLabel + def.name,
                up ? 'Stand still on the ladder to climb up' : 'Stand still at the archway to descend',
                '',
                col, bdr, true, bg
              );
              return true;
            }
            if (best.state === 'done') {
              drawPanel(
                ctx,
                '[CLEARED] ' + dirLabel + def.name,
                'Already explored this run - can reopen on a new run',
                '',
                '#c4bcd8', 'rgba(165,155,195,0.65)', true, 'rgba(55,48,78,0.35)'
              );
              return true;
            }
            // state === 'sealed'
            const lantern = (typeof FL.lanternOn === 'function' && FL.lanternOn()) ? ' +1 Lantern' : '';
            const l2 = 'Unlocks on a new run (1 side floor opens per Act' + lantern + ')';
            const l3 = openHintForAct(FL, RUN.stage || 1);
            drawPanel(
              ctx,
              '[SEALED] ' + dirLabel + def.name,
              l2,
              l3,
              '#ff9b85', 'rgba(220,105,85,0.78)', true, 'rgba(95,24,20,0.42)'
            );
            return true;
          }

          // Inside an upper/lower floor: clear exit status
          const L = typeof LEVEL !== 'undefined' && LEVEL.m20;
          if (!L) return false;
          const def = FL.defs && FL.defs[FL.cur];
          const db = L.back ? Math.hypot(P.x - L.back[0], P.y - L.back[1]) : 99;
          const df = L.fwd ? Math.hypot(P.x - L.fwd[0], P.y - L.fwd[1]) : 99;
          if (db >= 3.0 && df >= 3.0) return false;
          if (db <= df) {
            drawPanel(
              ctx,
              'BACK TO STAGE ' + (RUN.stage || 1),
              'Stand still here to return where you entered',
              '',
              '#d4ccff', 'rgba(175,165,240,0.75)', true, 'rgba(42,36,88,0.38)'
            );
          } else if (FL.cleared) {
            drawPanel(
              ctx,
              '[UNLOCKED] THE WAY FORWARD',
              'Stand still here to exit further along Stage ' + (RUN.stage || 1),
              '',
              '#ffe070', 'rgba(245,205,95,0.8)', true, 'rgba(88,65,16,0.4)'
            );
          } else {
            const guardName = (def && def.toughName) ? def.toughName : 'the floor guardian';
            drawPanel(
              ctx,
              '[LOCKED] THE WAY FORWARD',
              'Defeat ' + guardName + ' on this floor to unlock',
              '',
              '#ff9b85', 'rgba(220,105,85,0.78)', true, 'rgba(95,24,20,0.42)'
            );
          }
          return true;
        } catch (e) {
          fail('clarity', e);
          return false;
        }
    }

    if (typeof drawHUD === 'function') {
      const _dh = drawHUD;
      drawHUD = function (ctx) {
        const r = _dh.apply(this, arguments);
        drawClarityHUD(ctx);
        return r;
      };
      for (const k of Object.keys(_dh)) drawHUD[k] = _dh[k];
      drawHUD._fndS64 = 1;
    }
  }
})();
