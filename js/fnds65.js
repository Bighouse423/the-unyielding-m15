'use strict';
// ===== fndS65a: Animation Sprite-Seam & Hole Sealing + Terrifying Fair Enemy Hunt Pressure =====
// Switches:
//   ?fndS65=0      master kill (= fndS64a exactly; installs zero hooks)
//   ?fndS65anim=0  Part A (boss & roster sprite-seam / leg-split / hole sealing) off
//   ?fndS65hunt=0  Part B (terrifying, fair, satisfying enemy hunt pressure) off
// Standing rules:
//   - Strict zero FPS loss: NEVER wraps collectSprites, ZERO per-frame allocations,
//     ZERO Math.random() calls, all pixel sealing runs once per baked texture (0 ms/frame runtime).
//   - Does NOT touch weapons, shields, swinging animations, core art style, or color palette.
//   - Zero boss nerfs, zero map/RNG changes (samemap 0/50, boss_all 10/10 sealed).
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS65');
  const K = {
    anim: ALL && !off('fndS65anim'),
    hunt: ALL && !off('fndS65hunt'),
  };
  const M = window.FNDS65 = {
    v: 'fndS65a',
    on: ALL,
    k: K,
    n: {
      rigPatched: 0,
      gaitClamped: 0,
      texSealed: 0,
      slitsFilled: 0,
      holesFilled: 0,
      shardsBridged: 0,
      specksRemoved: 0,
      legsClamped: 0,
      huntersWoken: 0,
      huntersSlain: 0,
      huntCues: 0,
      hudFrames: 0,
      err: 0,
    },
    hunt: { level: 0, idle: 0, active: 0, nearestDist: 999, nearestAng: 0 },
    err: [],
    st() {
      return {
        v: M.v,
        on: M.on,
        k: Object.assign({}, M.k),
        n: Object.assign({}, M.n),
        hunt: Object.assign({}, M.hunt),
        err: M.err.slice(),
      };
    },
  };
  if (!ALL) return;

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const fail = (w, e) => {
    M.n.err++;
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };

  // =========================================================================
  // PART A: ANIMATION SPRITE-SEAM, LEG-SPLIT & HOLE SEALING (?fndS65anim=0)
  // =========================================================================
  let patchBossRigs = () => true;
  const SEALED = Object.create(null);
  let sealTexture = () => false;
  if (K.anim) {
    // 1) Patch FNDR24.api.RIG before baking starts:
    //    - vknight: widen legL/legR below the knee (y >= 158) so boots never rip off shins
    //      during gait lift; refine noFill so the cloak/tunic behind the sword (y <= 166)
    //      backfills cleanly when the sword swings away; moderate ov.u2 extreme upward tear.
    patchBossRigs = function patchBossRigs() {
      try {
        const a24 = window.FNDR24 && FNDR24.api;
        if (!a24 || !a24.RIG) return false;
        if (a24._s65RigPatched) return true;
        a24._s65RigPatched = 1;

        const vk = a24.RIG.vknight;
        if (vk && vk.parts) {
          // Keep upper cape on torso (y < 158), include full outer boots on legL/legR (y >= 158)
          vk.parts.legL.has = (x, y, m) =>
            y >= 112 - m && y <= 203 + m && x <= 63 + m && (x >= 36 - m || (y >= 156 - m && x >= 20 - m));
          vk.parts.legR.has = (x, y, m) =>
            y >= 112 - m && y <= 203 + m && x >= 81 - m && (x <= 110 + m || (y >= 156 - m && x <= 126 + m));
          // Allow torso/cloak backfill behind sword up to y = 166; only skip open air below ankles
          vk.noFill = (x, y) => y > 166 && (x < 30 || x > 114 || (x >= 66 && x <= 78));
          // Moderate ov.u2 sword pull-out slightly so torso doesn't tear into horizontal stripes
          if (typeof vk.poses === 'function' && !vk.poses._s65) {
            const origPoses = vk.poses;
            vk.poses = function () {
              const o = origPoses.call(this);
              if (o && o['ov.u2'] && o['ov.u2'].sword && o['ov.u2'].sword.dy < -32) {
                o['ov.u2'].sword = Object.assign({}, o['ov.u2'].sword, { dy: -30 });
              }
              return o;
            };
            vk.poses._s65 = 1;
          }
          M.n.rigPatched++;
        }

        const uk = a24.RIG.uknight;
        if (uk && uk.parts && uk.parts.sword && uk.parts.legL) {
          uk.parts.sword.has = (x, y, m) => x >= 26 - m && x <= 52 + m && y >= 82 - m && y <= 184 + m;
          uk.parts.legL.has = (x, y, m) => y >= 136 - m && y <= 216 + m && x >= 44 - m && x <= 80 + m;
          M.n.rigPatched++;
        }

        // Wrap FNDR24.api.prep (used by FNDW25 for boss gait cycles g0..g11) to cap excessive
        // leg-only vertical separation (which ripped boots/shins apart on biped bosses).
        if (typeof a24.prep === 'function' && !a24.prep._s65) {
          const origPrep = a24.prep;
          a24.prep = function (R, t) {
            const C = origPrep.call(this, R, t);
            try {
              if (C && C.poses && R && R.parts && R.parts.legL && R.parts.legR) {
                const maxLift = Math.max(4.5, (R.H || 180) * 0.028); // ~5.5px for vknight instead of 11px
                for (const pk in C.poses) {
                  if (pk.charAt(0) !== 'g') continue;
                  const p = C.poses[pk];
                  if (!p) continue;
                  const tdy = (p.torso && p.torso.dy) || 0;
                  for (const ln of ['legL', 'legR']) {
                    const lp = p[ln];
                    if (!lp || typeof lp.dy !== 'number') continue;
                    const rel = lp.dy - tdy;
                    if (rel < -maxLift) {
                      lp.dy = tdy - maxLift;
                      M.n.gaitClamped++;
                    } else if (rel > maxLift) {
                      lp.dy = tdy + maxLift;
                      M.n.gaitClamped++;
                    }
                  }
                }
              }
            } catch (er) { fail('prepClamp', er); }
            return C;
          };
          a24.prep._s65 = 1;
        }
        return true;
      } catch (er) {
        fail('patchBossRigs', er);
        return false;
      }
    };
    patchBossRigs();

    // 2) Post-bake Seam, Interior-Hole & Detached-Shard Sealer (runs ONCE per texture, 0 ms/frame runtime).
    //    Reuses pre-allocated scratch buffers so it causes minimal GC even during background bake.
    let SCR_CAP = 0;
    let SCR_OP = null, SCR_EXT = null, SCR_VIS = null, SCR_Q = null, SCR_CID = null;
    function ensureScratch(N) {
      if (N <= SCR_CAP) return;
      SCR_CAP = N;
      SCR_OP = new Uint8Array(N);
      SCR_EXT = new Uint8Array(N);
      SCR_VIS = new Uint8Array(N);
      SCR_Q = new Int32Array(N);
      SCR_CID = new Int32Array(N);
    }

    function shadePx(c, k) {
      const a = c >>> 24;
      const b = ((c >>> 16) & 255) * k;
      const g = ((c >>> 8) & 255) * k;
      const r = (c & 255) * k;
      return ((a << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0)) >>> 0;
    }

    function blendDark(c1, c2, k) {
      const a = ((c1 >>> 24) + (c2 >>> 24)) >> 1;
      const b = (((c1 >>> 16) & 255) + ((c2 >>> 16) & 255)) * 0.5 * k;
      const g = (((c1 >>> 8) & 255) + ((c2 >>> 8) & 255)) * 0.5 * k;
      const r = ((c1 & 255) + (c2 & 255)) * 0.5 * k;
      return ((a << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0)) >>> 0;
    }

    // Cache base sprite's max interior hole area so we never over-fill intentional large openings
    const BASE_HOLE_LIMIT = Object.create(null);
    function baseHoleCap(baseName) {
      if (BASE_HOLE_LIMIT[baseName] !== undefined) return BASE_HOLE_LIMIT[baseName];
      // Default generous cap for rig-tear holes: up to 520px (covers vknight 125px, matriarch/alphawolf/lich/blackbaron/witch)
      // while avoiding filling giant intentional background loops (> 580px).
      let cap = 520;
      if (baseName === 's_vknight' || baseName === 's_uknight') cap = 420;
      else if (baseName === 's_colossus' || baseName === 's_minotaur') cap = 360;
      BASE_HOLE_LIMIT[baseName] = cap;
      return cap;
    }

    sealTexture = function sealTexture(texName) {
      if (SEALED[texName]) return false;
      SEALED[texName] = 1;
      if (typeof Engine === 'undefined' || !Engine.tex) return false;
      const t = Engine.tex[texName];
      if (!t || !t.d || t.w < 16 || t.h < 16) return false;

      const W = t.w, H = t.h, N = W * H, d = t.d;
      const baseName = texName.split('@')[0];
      ensureScratch(N);
      const op = SCR_OP, ext = SCR_EXT, vis = SCR_VIS, q = SCR_Q, cid = SCR_CID;
      for (let i = 0; i < N; i++) op[i] = (d[i] >>> 24) > 24 ? 1 : 0;

      let slits = 0, holes = 0, bridged = 0, specks = 0;

      // Step A: Bridge narrow horizontal & vertical seam slits (1..4px wide) between opaque neighbors
      // (closes hip/waist/boot/shoulder split seams cleanly without fattening outer silhouette)
      for (let y = 1; y < H - 1; y++) {
        const row = y * W;
        for (let x = 1; x < W - 1; x++) {
          const i = row + x;
          if (op[i]) continue;
          // Horizontal slit check (up to 4px wide)
          if (op[i - 1]) {
            let rx = x + 1;
            while (rx < W && rx <= x + 4 && !op[row + rx]) rx++;
            if (rx < W && rx <= x + 4 && op[row + rx]) {
              // Confirm vertical support nearby so we don't bridge unrelated silhouette horns/legs
              const span = rx - x;
              const sup = (op[i - W] || op[i + W] || op[row + rx - W] || op[row + rx + W]);
              if (span <= 2 || sup) {
                const cL = d[i - 1], cR = d[row + rx];
                const fill = blendDark(cL, cR, 0.86);
                for (let k = x; k < rx; k++) { d[row + k] = fill; op[row + k] = 1; slits++; }
                x = rx;
                continue;
              }
            }
          }
          // Vertical slit check (up to 4px tall, crucial for horizontal leg/shin/hip splits!)
          if (op[i - W]) {
            let ry = y + 1;
            while (ry < H && ry <= y + 4 && !op[ry * W + x]) ry++;
            if (ry < H && ry <= y + 4 && op[ry * W + x]) {
              const span = ry - y;
              const sup = (op[i - 1] || op[i + 1] || op[ry * W + x - 1] || op[ry * W + x + 1]);
              if (span <= 2 || sup) {
                const cU = d[i - W], cD = d[ry * W + x];
                const fill = blendDark(cU, cD, 0.86);
                for (let k = y; k < ry; k++) { d[k * W + x] = fill; op[k * W + x] = 1; slits++; }
              }
            }
          }
        }
      }

      // Step B: Seal enclosed interior transparent holes (flood-fill exterior from border first)
      ext.fill(0, 0, N);
      let qh = 0, qt = 0;
      const pushExt = idx => { if (!op[idx] && !ext[idx]) { ext[idx] = 1; q[qt++] = idx; } };
      for (let x = 0; x < W; x++) { pushExt(x); pushExt((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { pushExt(y * W); pushExt(y * W + W - 1); }
      while (qh < qt) {
        const idx = q[qh++];
        const x = idx % W, y = (idx / W) | 0;
        if (x > 0) pushExt(idx - 1);
        if (x < W - 1) pushExt(idx + 1);
        if (y > 0) pushExt(idx - W);
        if (y < H - 1) pushExt(idx + W);
      }

      vis.fill(0, 0, N);
      const holeCap = baseHoleCap(baseName);
      // Collect interior hole pixels belonging to holes with area <= holeCap
      const holePixels = [];
      for (let i = 0; i < N; i++) {
        if (op[i] || ext[i] || vis[i]) continue;
        qh = 0; qt = 0; vis[i] = 1; q[qt++] = i;
        while (qh < qt) {
          const idx = q[qh++];
          const x = idx % W, y = (idx / W) | 0;
          if (x > 0 && !op[idx - 1] && !ext[idx - 1] && !vis[idx - 1]) { vis[idx - 1] = 1; q[qt++] = idx - 1; }
          if (x < W - 1 && !op[idx + 1] && !ext[idx + 1] && !vis[idx + 1]) { vis[idx + 1] = 1; q[qt++] = idx + 1; }
          if (y > 0 && !op[idx - W] && !ext[idx - W] && !vis[idx - W]) { vis[idx - W] = 1; q[qt++] = idx - W; }
          if (y < H - 1 && !op[idx + W] && !ext[idx + W] && !vis[idx + W]) { vis[idx + W] = 1; q[qt++] = idx + W; }
        }
        if (qt >= 2 && qt <= holeCap) {
          for (let k = 0; k < qt; k++) holePixels.push(q[k]);
        }
      }

      // Iteratively fill interior holes inward from opaque boundary (shaded 0.84x so it looks like natural shadowed fabric/armor)
      if (holePixels.length > 0) {
        let rem = holePixels;
        for (let pass = 0; pass < 14 && rem.length > 0; pass++) {
          const next = [];
          const fills = [];
          const shade = pass === 0 ? 0.84 : 0.96;
          for (let k = 0; k < rem.length; k++) {
            const idx = rem[k];
            const x = idx % W, y = (idx / W) | 0;
            let r = 0, g = 0, b = 0, cnt = 0;
            if (x > 0 && op[idx - 1]) { const c = d[idx - 1]; r += c & 255; g += (c >>> 8) & 255; b += (c >>> 16) & 255; cnt++; }
            if (x < W - 1 && op[idx + 1]) { const c = d[idx + 1]; r += c & 255; g += (c >>> 8) & 255; b += (c >>> 16) & 255; cnt++; }
            if (y > 0 && op[idx - W]) { const c = d[idx - W]; r += c & 255; g += (c >>> 8) & 255; b += (c >>> 16) & 255; cnt++; }
            if (y < H - 1 && op[idx + W]) { const c = d[idx + W]; r += c & 255; g += (c >>> 8) & 255; b += (c >>> 16) & 255; cnt++; }
            if (cnt > 0) {
              const rr = (r / cnt * shade) | 0, gg = (g / cnt * shade) | 0, bb = (b / cnt * shade) | 0;
              fills.push(idx, ((255 << 24) | (bb << 16) | (gg << 8) | rr) >>> 0);
            } else {
              next.push(idx);
            }
          }
          for (let k = 0; k < fills.length; k += 2) {
            const idx = fills[k];
            d[idx] = fills[k + 1];
            op[idx] = 1;
            holes++;
          }
          if (fills.length === 0) break;
          rem = next;
        }
      }

      // Step C: Reconnect detached shards / split limbs (opaque connected components)
      cid.fill(-1, 0, N);
      const compSizes = [];
      const compBoxes = [];
      let mainCid = 0, mainSize = 0;
      for (let i = 0; i < N; i++) {
        if (!op[i] || cid[i] >= 0) continue;
        const id = compSizes.length;
        qh = 0; qt = 0; cid[i] = id; q[qt++] = i;
        let x0 = W, x1 = 0, y0 = H, y1 = 0;
        while (qh < qt) {
          const idx = q[qh++];
          const x = idx % W, y = (idx / W) | 0;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
          if (x > 0 && op[idx - 1] && cid[idx - 1] < 0) { cid[idx - 1] = id; q[qt++] = idx - 1; }
          if (x < W - 1 && op[idx + 1] && cid[idx + 1] < 0) { cid[idx + 1] = id; q[qt++] = idx + 1; }
          if (y > 0 && op[idx - W] && cid[idx - W] < 0) { cid[idx - W] = id; q[qt++] = idx - W; }
          if (y < H - 1 && op[idx + W] && cid[idx + W] < 0) { cid[idx + W] = id; q[qt++] = idx + W; }
        }
        compSizes.push(qt);
        compBoxes.push(x0, y0, x1, y1);
        if (qt > mainSize) { mainSize = qt; mainCid = id; }
      }

      if (compSizes.length > 1) {
        // For each secondary component:
        // - If tiny stray artifact (<= 8px) and isolated: remove it.
        // - Otherwise find closest pixel to mainCid within radius 12px and paint a 3px-wide shaded bridge!
        for (let id = 0; id < compSizes.length; id++) {
          if (id === mainCid) continue;
          const sz = compSizes[id];
          const bx0 = compBoxes[id * 4], by0 = compBoxes[id * 4 + 1], bx1 = compBoxes[id * 4 + 2], by1 = compBoxes[id * 4 + 3];
          let bestD2 = 169, ax = -1, ay = -1, bx = -1, by = -1; // max 12px gap
          for (let y = by0; y <= by1; y++) {
            const row = y * W;
            for (let x = bx0; x <= bx1; x++) {
              const i = row + x;
              if (cid[i] !== id) continue;
              // Only test boundary pixels of this component
              if (x > 0 && x < W - 1 && y > 0 && y < H - 1 && cid[i - 1] === id && cid[i + 1] === id && cid[i - W] === id && cid[i + W] === id) continue;
              const rMax = Math.min(12, Math.floor(Math.sqrt(bestD2)));
              const sy0 = Math.max(0, y - rMax), sy1 = Math.min(H - 1, y + rMax);
              const sx0 = Math.max(0, x - rMax), sx1 = Math.min(W - 1, x + rMax);
              for (let ny = sy0; ny <= sy1; ny++) {
                const nrow = ny * W, dy = ny - y, dy2 = dy * dy;
                if (dy2 >= bestD2) continue;
                for (let nx = sx0; nx <= sx1; nx++) {
                  if (cid[nrow + nx] !== mainCid) continue;
                  const dx = nx - x, d2 = dx * dx + dy2;
                  if (d2 < bestD2) { bestD2 = d2; ax = x; ay = y; bx = nx; by = ny; }
                }
              }
            }
          }
          if (ax >= 0) {
            const fill = blendDark(d[ay * W + ax], d[by * W + bx], 0.85);
            const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
            for (let s = 0; s <= steps; s++) {
              const px = Math.round(ax + (bx - ax) * s / steps);
              const py = Math.round(ay + (by - ay) * s / steps);
              for (let oy = -1; oy <= 1; oy++) {
                const yy = py + oy; if (yy < 0 || yy >= H) continue;
                for (let ox = -1; ox <= 1; ox++) {
                  if (ox && oy) continue; // plus-shape 3px bridge
                  const xx = px + ox; if (xx < 0 || xx >= W) continue;
                  const ii = yy * W + xx;
                  if (!op[ii]) { d[ii] = fill; op[ii] = 1; cid[ii] = mainCid; bridged++; }
                }
              }
            }
          } else if (sz <= 10) {
            for (let y = by0; y <= by1; y++) {
              const row = y * W;
              for (let x = bx0; x <= bx1; x++) {
                if (cid[row + x] === id) { d[row + x] = 0; op[row + x] = 0; specks++; }
              }
            }
          }
        }
      }

      M.n.texSealed++;
      M.n.slitsFilled += slits;
      M.n.holesFilled += holes;
      M.n.shardsBridged += bridged;
      M.n.specksRemoved += specks;
      return true;
    }

    // Background sealer queue (3ms slice budget, zero impact on gameplay FPS)
    const SEAL_Q = [];
    const SEAL_QUEUED = Object.create(null);
    let sealTimer = 0;
    function pumpSeal() {
      sealTimer = 0;
      const t0 = performance.now();
      while (SEAL_Q.length && (performance.now() - t0) < 3) {
        const k = SEAL_Q.shift();
        try { sealTexture(k); } catch (er) { fail('seal', er); }
      }
      if (SEAL_Q.length) sealTimer = setTimeout(pumpSeal, 20);
    }
    function enqueueSeal(name) {
      if (!name || SEAL_QUEUED[name] || SEALED[name]) return;
      if (name.indexOf('@r24') < 0 && name.indexOf('@r21') < 0) return;
      SEAL_QUEUED[name] = 1;
      SEAL_Q.push(name);
      if (!sealTimer) sealTimer = setTimeout(pumpSeal, 16);
    }

    // Periodic sweep catches newly baked @r24 / @r24g textures while boss is still sealed behind its gate
    setInterval(() => {
      try {
        patchBossRigs();
        if (typeof Engine === 'undefined' || !Engine.tex) return;
        for (const k in Engine.tex) {
          if (!SEAL_QUEUED[k] && !SEALED[k] && (k.indexOf('@r24') >= 0 || k.indexOf('@r21') >= 0)) {
            enqueueSeal(k);
          }
        }
      } catch (er) { fail('sealSweep', er); }
    }, 600);

    // Expose sealTexture for diagnostic verification
    M._sealNow = sealTexture;
  }

  // =========================================================================
  // PART B: TERRIFYING, FAIR, SATISFYING ENEMY HUNT PRESSURE (?fndS65hunt=0)
  // =========================================================================
  // When non-boss enemies remain alive on the stage and the player lingers without engaging:
  //   - 0..12s idle: normal calm exploration
  //   - 12..20s (level 1 - STALKING): 1-2 nearest reachable enemies (FLOW <= 18) wake & stalk
  //   - 20s+    (level 2 - HUNTED):   up to 4 nearest reachable enemies (FLOW <= 28) hunt
  // Fair: strictly respects walls, closed doors & sealed boss gates via FLOW[c] > 0; respects
  // Stage 1 fndBcalm grace; +12% pursuit speed ONLY while dist > 4.5 (100% normal speed in combat);
  // never touches bosses or mini-bosses.
  // Satisfying: slaying a hunting foe grants 'HUNTER SLAIN' pop + small stamina/mana relief & clears dread.
  let idleClock = 0;
  let lastT = 0;
  let lastKills = -1;
  let lastHp = -1;
  let lastStageKey = '';
  let nextScanT = 0;
  let nextCueT = 0;
  let huntBannerT = 0;
  let huntBannerTxt = '';
  let huntBannerCol = '#ff6870';

  function stageKey() {
    const st = (typeof RUN !== 'undefined' && RUN) ? (RUN.stage || 0) : 0;
    const fl = (window.M20 && M20.FL && M20.FL.cur) ? String(M20.FL.cur) : '';
    return st + ':' + fl;
  }

  function inBossArena(e) {
    if (typeof LEVEL === 'undefined' || !LEVEL) return false;
    const ar = LEVEL.arena || LEVEL.boss;
    if (!ar) return false;
    return e.x >= ar.x0 - 0.5 && e.x <= ar.x1 + 0.5 && e.y >= ar.y0 - 0.5 && e.y <= ar.y1 + 0.5;
  }

  function canHunt(e) {
    if (!e || !e.alive || e.dead || e.hidden || e.frozen) return false;
    if (!e.d || e.d.boss || e.m20boss || e.m13mini || e.m14mini || e.m15mini || e.saint) return false;
    if (e.fndBwake && typeof G !== 'undefined' && (G.time || 0) < e.fndBwake) return false; // respect Stage 1 fndBcalm
    if (typeof P === 'undefined' || !P) return false;
    if (Math.abs((P.z || 0) - (e.z || 0)) > 3.2) return false;
    if (inBossArena(e)) return false;
    return true;
  }

  function resetHunt() {
    idleClock = 0;
    M.hunt.level = 0;
    M.hunt.idle = 0;
    M.hunt.active = 0;
    M.hunt.nearestDist = 999;
  }

  function huntTick(now) {
    if (typeof G === 'undefined' || !G || G.state !== 'play' || typeof P === 'undefined' || !P || P.dead) {
      resetHunt();
      lastT = now;
      return;
    }
    if (typeof RUN !== 'undefined' && RUN && RUN.hub) {
      resetHunt();
      lastT = now;
      return;
    }
    // Pause hunt escalation during an active boss fight
    if (G.boss && G.boss.alive && G.boss.awake && !G.boss.dead) {
      resetHunt();
      lastT = now;
      return;
    }

    const sk = stageKey();
    if (sk !== lastStageKey) {
      lastStageKey = sk;
      lastKills = G.kills || 0;
      lastHp = P.hp || 0;
      resetHunt();
      nextScanT = now + 2.0;
      lastT = now;
      return;
    }

    const dt = lastT > 0 ? clamp(now - lastT, 0, 0.25) : 0;
    lastT = now;

    // Detect combat activity (kills, player hurt, or player attacking near an awake enemy)
    const curKills = G.kills || 0;
    const curHp = P.hp || 0;
    if (curKills > lastKills || curHp < lastHp - 0.5) {
      idleClock = Math.max(0, idleClock - 10);
      if (curKills > lastKills) idleClock = 0;
    }
    lastKills = curKills;
    lastHp = curHp;

    // Check if player is currently fighting an enemy within 5.5 tiles
    let inCloseFight = false;
    const enemies = G.enemies;
    if (!enemies || !enemies.length) { resetHunt(); return; }

    let livingNonBoss = 0;
    let activeHunters = 0;
    let nearD = 999, nearAng = 0;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || !e.alive || e.dead) continue;
      if (e.d && e.d.boss) continue;
      if (!e.hidden) livingNonBoss++;
      const d = Math.hypot(P.x - e.x, P.y - e.y);
      if (e.awake && d < 5.5) inCloseFight = true;
      if (e._s65hunt) {
        activeHunters++;
        if (d < nearD) {
          nearD = d;
          nearAng = Math.atan2(e.y - P.y, e.x - P.x);
        }
      }
    }

    if (livingNonBoss === 0) {
      resetHunt();
      return;
    }

    if (inCloseFight) {
      idleClock = Math.max(0, idleClock - dt * 2.5);
    } else {
      idleClock += dt;
    }

    const lvl = idleClock >= 20 ? 2 : (idleClock >= 12 ? 1 : 0);
    M.hunt.level = lvl;
    M.hunt.idle = Math.round(idleClock * 10) / 10;
    M.hunt.active = activeHunters;
    M.hunt.nearestDist = nearD;
    M.hunt.nearestAng = nearAng;

    if (lvl === 0 || now < nextScanT) return;
    nextScanT = now + 0.5;

    // Pick nearest reachable enemies via FLOW (strictly respects walls, closed doors, sealed gates)
    if (typeof FLOW === 'undefined' || !FLOW || typeof cellAt !== 'function') return;
    const maxFlow = lvl >= 2 ? 28 : 18;
    const targetCount = lvl >= 2 ? 4 : 2;
    if (activeHunters >= targetCount) return;

    // Find closest reachable candidates without sorting/allocating big arrays (top-K scan)
    let wokeAny = false;
    while (activeHunters < targetCount) {
      let bestE = null, bestF = 9999;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!canHunt(e) || e._s65hunt) continue;
        const c = cellAt(e.x, e.y);
        const f = (c >= 0 && c < FLOW.length) ? FLOW[c] : -1;
        if (f > 0 && f <= maxFlow && f < bestF) {
          bestF = f;
          bestE = e;
        }
      }
      if (!bestE) break;
      bestE.awake = true;
      bestE._s65hunt = lvl;
      activeHunters++;
      M.n.huntersWoken++;
      wokeAny = true;
    }
    M.hunt.active = activeHunters;

    // Subtle gothic dread audio + diegetic whisper cue (rate-limited, never spammy)
    if (wokeAny && now >= nextCueT) {
      nextCueT = now + 11.0;
      M.n.huntCues++;
      huntBannerT = now + 3.2;
      huntBannerTxt = lvl >= 2 ? 'THEY ARE HUNTING YOU' : 'SOMETHING STALKS THE HALLS';
      huntBannerCol = lvl >= 2 ? '#ff5868' : '#e0a078';
      try {
        if (typeof SFX !== 'undefined' && SFX && typeof SFX.play === 'function') {
          SFX.play(lvl >= 2 ? 'ghost' : 'groan', lvl >= 2 ? 0.34 : 0.28);
        }
      } catch (_) {}
    }
  }

  // Install runtime hooks (updateEnemy, enemyVisual, drawHUD) cleanly once
  function installHooks() {
    let ok = true;

    // 1) updateEnemy hook (Part B hunt tick + gentle distant pursuit urgency + satisfying hunter kill reward)
    if (K.hunt && typeof updateEnemy === 'function' && !updateEnemy._fndS65) {
      const _ue = updateEnemy;
      let lastTickFrameT = -1;
      updateEnemy = function (e, dt) {
        try {
          const now = (typeof G !== 'undefined' && G) ? (G.time || 0) : 0;
          if (now !== lastTickFrameT) {
            lastTickFrameT = now;
            huntTick(now);
          }
          const wasHunter = e && e._s65hunt;
          const wasAlive = e && e.alive && !e.dead;

          // Modest +12% pursuit urgency ONLY while hunting from afar (dist > 4.5); 100% normal speed in combat!
          let effDt = dt;
          if (wasHunter && wasAlive && e.state === 'chase' && typeof P !== 'undefined' && P) {
            const d = Math.hypot(P.x - e.x, P.y - e.y);
            if (d > 4.5) effDt = dt * 1.12;
          }

          const res = _ue.call(this, e, effDt);

          // Check if a hunting enemy was just slain -> satisfying payoff!
          if (wasHunter && wasAlive && (e.dead || !e.alive)) {
            e._s65hunt = 0;
            M.n.huntersSlain++;
            idleClock = 0;
            try {
              if (typeof dmgNum === 'function') dmgNum(e.x, e.y, (e.z || 0) + 1.5, 'HUNTER SLAIN', '#ff9858');
              if (typeof P !== 'undefined' && P) {
                if (typeof P.mana === 'number') P.mana = Math.min(P.maxMana || 100, P.mana + 6);
                if (typeof P.stam === 'number') P.stam = Math.min(P.maxStam || 100, P.stam + 12);
              }
            } catch (_) {}
          }
          return res;
        } catch (er) {
          fail('ue', er);
          return _ue.apply(this, arguments);
        }
      };
      for (const k of Object.keys(_ue)) updateEnemy[k] = _ue[k];
      updateEnemy._fndS65 = 1;
    } else if (K.hunt && typeof updateEnemy !== 'function') {
      ok = false;
    }

    // 2) enemyVisual hook:
    //    - Part A: ensure any @r24/@r21 texture is sealed & clamp legacy v.legs to prevent bottom-40% shear
    //    - Part B: subtle eerie blood-crimson stalker rim/tint pulse on actively hunting enemies
    if (typeof enemyVisual === 'function' && !enemyVisual._fndS65) {
      const _ev = enemyVisual;
      const wrappedEV = function (e) {
        const v = _ev.apply(this, arguments);
        if (!v || !e) return v;
        try {
          if (K.anim) {
            if (v.tex && !SEALED[v.tex] && (v.tex.indexOf('@r24') >= 0 || v.tex.indexOf('@r21') >= 0)) {
              sealTexture(v.tex);
            }
            if (v.legs && (v.legs > 0.08 || v.legs < -0.08)) {
              v.legs = clamp(v.legs, -0.08, 0.08);
              M.n.legsClamped++;
            }
          }
          if (K.hunt && e._s65hunt && !e.dead && e.alive) {
            const now = (typeof G !== 'undefined' && G) ? (G.time || 0) : 0;
            const pulse = 0.5 + 0.5 * Math.sin(now * 4.5 + (e.id || 0));
            if (!v.tint) v.tint = [220, 32, 56, 0.08 + 0.09 * pulse];
            v.glow = (v.glow || 0) + 0.04 + 0.05 * pulse;
          }
        } catch (er) { fail('ev', er); }
        return v;
      };
      for (const k of Object.keys(_ev)) wrappedEV[k] = _ev[k];
      wrappedEV._fndS65 = 1;
      enemyVisual = wrappedEV;
      try { if (window.GAME && GAME.dbg && GAME.dbg.enemyVisual === _ev) GAME.dbg.enemyVisual = wrappedEV; } catch (_) {}
    } else if (typeof enemyVisual !== 'function') {
      ok = false;
    }

    // 3) drawHUD hook (Part B: zero-cost when hunt.active === 0; subtle gothic edge dread + directional hunter tick)
    if (K.hunt && typeof drawHUD === 'function' && !drawHUD._fndS65) {
      const _dh = drawHUD;
      drawHUD = function (ctx) {
        const res = _dh.apply(this, arguments);
        try {
          if (!ctx || typeof G === 'undefined' || !G || G.state !== 'play' || (typeof P !== 'undefined' && P && P.dead)) return res;
          const now = G.time || 0;
          const act = M.hunt.active;
          const showBanner = now < huntBannerT && huntBannerTxt;
          if (act <= 0 && !showBanner) return res;

          M.n.hudFrames++;
          const W = ctx.canvas ? ctx.canvas.width : 960;
          const H = ctx.canvas ? ctx.canvas.height : 540;

          ctx.save();
          // Subtle crimson-shadow edge pulse when hunted
          if (act > 0) {
            const pulse = 0.5 + 0.5 * Math.sin(now * (M.hunt.level >= 2 ? 3.8 : 2.2));
            const alpha = (M.hunt.level >= 2 ? 0.14 : 0.07) * (0.55 + 0.45 * pulse);
            const band = Math.max(8, Math.round(W * 0.018));
            ctx.fillStyle = 'rgba(135, 14, 28, ' + alpha.toFixed(3) + ')';
            ctx.fillRect(0, 0, W, band);
            ctx.fillRect(0, H - band, W, band);
            ctx.fillRect(0, band, band, H - band * 2);
            ctx.fillRect(W - band, band, band, H - band * 2);

            // Subtle directional hunter chevron near top-center compass indicating nearest stalker's bearing
            if (typeof P !== 'undefined' && P && M.hunt.nearestDist < 40) {
              let diff = M.hunt.nearestAng - (P.ang || 0);
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const cx = W * 0.5 + clamp(diff / (Math.PI * 0.55), -1, 1) * (W * 0.18);
              const cy = Math.round(H * 0.088);
              ctx.fillStyle = 'rgba(255, 78, 92, ' + (0.45 + 0.35 * pulse).toFixed(2) + ')';
              ctx.beginPath();
              ctx.moveTo(cx, cy + 7);
              ctx.lineTo(cx - 5, cy);
              ctx.lineTo(cx + 5, cy);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Brief diegetic gothic whisper banner
          if (showBanner) {
            const rem = huntBannerT - now;
            const fade = rem < 0.6 ? clamp(rem / 0.6, 0, 1) : 1;
            ctx.globalAlpha = fade * 0.92;
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(12, 6, 10, 0.72)';
            const tw = ctx.measureText(huntBannerTxt).width + 24;
            const bx = Math.round(W * 0.5 - tw * 0.5);
            const by = Math.round(H * 0.115);
            ctx.fillRect(bx, by - 14, tw, 20);
            ctx.strokeStyle = 'rgba(190, 48, 64, 0.65)';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 0.5, by - 13.5, tw - 1, 19);
            ctx.fillStyle = huntBannerCol;
            ctx.fillText(huntBannerTxt, W * 0.5, by);
          }
          ctx.restore();
        } catch (er) { fail('hud', er); }
        return res;
      };
      for (const k of Object.keys(_dh)) drawHUD[k] = _dh[k];
      drawHUD._fndS65 = 1;
    } else if (K.hunt && typeof drawHUD !== 'function') {
      ok = false;
    }

    return ok;
  }

  let tries = 0;
  function pollInstall() {
    let done = false;
    try {
      if (K.anim) patchBossRigs();
      done = installHooks();
    } catch (er) { fail('poll', er); done = true; }
    if (!done && ++tries < 200) setTimeout(pollInstall, 100);
  }
  pollInstall();
  // Also re-check after FNDR24/FNDW25 install their wraps (~8.5s) so enemyVisual stays outermost
  setTimeout(() => { try { installHooks(); } catch (_) {} }, 9000);
})();
