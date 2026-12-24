'use strict';
// ===== fndS68a: Visual Consistency & Declutter Pass =====
//   1. Remove redundant round compass below minimap (minimap's own directional arrow stays intact) (?fndS68comp=0)
//   2. Harmonize plain gray/clashing wall stone blocks/slabs to match each stage's gothic stonework (?fndS68wall=0)
//   3. Re-bake stairs & stepped blocks (t_stone2 risers & treads) into cohesive carved gothic masonry (?fndS68stair=0)
//   4. Scale down & gothic-restyle stair gates (m21z_arch, m20_ladder, m20_chains, m21z_candle),
//      declutter surrounding props, and tuck mid-room stair gates cleanly against a room wall/alcove (?fndS68gate=0)
// Master kill switch: ?fndS68=0 (= fndS67d exactly; installs zero hooks).
// Standing rules:
//   - Strict zero FPS loss: NEVER wraps collectSprites, ZERO per-frame allocations,
//     ZERO Math.random() calls, zero-overhead fast path in drawSprites when no floor gate is in view.
//   - Zero WT/FT/SOLID/FH/CH mutations (100% samemap identical).
//   - Zero weapon/shield/swing/gameplay/difficulty/boss/RNG changes.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS68');
  const K = {
    comp: !off && !z('fndS68comp'),
    wall: !off && !z('fndS68wall'),
    stair: !off && !z('fndS68stair'),
    gate: !off && !z('fndS68gate'),
  };

  const M = window.FNDS68 = {
    v: 'fndS68a',
    on: !off,
    k: K,
    n: {
      compHidden: 0,
      wallsBaked: 0,
      stairsBaked: 0,
      gatesMoved: 0,
      propsCleared: 0,
      archTinted: 0,
      chainsBaked: 0,
      candleBaked: 0,
      gateScaled: 0,
    },
    err: [],
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    k: Object.assign({}, M.k),
    n: Object.assign({}, M.n),
    err: M.err.slice(),
  });
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e));
  };
  const cp = (a, b) => {
    if (!a || !b) return b;
    const ks = Object.keys(a);
    for (let i = 0; i < ks.length; i++) {
      try { b[ks[i]] = a[ks[i]]; } catch (e) { }
    }
    return b;
  };
  const poll = (fn, ms, step) => {
    const t0 = Date.now();
    const id = setInterval(() => {
      try {
        if (fn() || Date.now() - t0 > (ms || 15000)) clearInterval(id);
      } catch (e) {
        fail('poll', e);
        clearInterval(id);
      }
    }, step || 80);
  };
  const cl255 = v => (v < 0 ? 0 : v > 255 ? 255 : (v | 0));
  const h01 = (x, y, s) => {
    let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  };
  const curStage = () => (typeof RUN !== 'undefined' && RUN && RUN.on && !RUN.hub) ? (RUN.stage | 0) : 0;

  // ============================================================================
  // 1. REMOVE REDUNDANT ROUND COMPASS BELOW MINIMAP (?fndS68comp=0)
  // ============================================================================
  if (K.comp) {
    function hideCompass() {
      if (window.FNDS46 && FNDS46.k) {
        if (FNDS46.k.comp) {
          FNDS46.k.comp = false;
          M.n.compHidden++;
        }
        return true;
      }
      return false;
    }
    if (!hideCompass()) poll(hideCompass, 12000, 60);
  }

  // ============================================================================
  // SHARED TEXTURE PALETTE HELPERS (load-time only, zero per-frame cost)
  // ============================================================================
  function texStats(tex) {
    if (!tex || !tex.d || !tex.w || !tex.h) return null;
    const d = tex.d, len = d.length;
    const step = len > 4096 ? 4 : 1;
    let sr = 0, sg = 0, sb = 0, sL = 0, sSat = 0, n = 0;
    for (let i = 0; i < len; i += step) {
      const q = d[i];
      if ((q >>> 24) < 128) continue;
      const r = q & 255, g = (q >>> 8) & 255, b = (q >>> 16) & 255;
      sr += r; sg += g; sb += b;
      sL += r * 0.299 + g * 0.587 + b * 0.114;
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      sSat += (mx - mn);
      n++;
    }
    if (!n) return null;
    return { r: sr / n, g: sg / n, b: sb / n, L: sL / n, sat: sSat / n };
  }

  function cloneTex(src) {
    if (!src || !src.d) return null;
    const copy = {
      w: src.w,
      h: src.h,
      d: new Uint32Array(src.d),
      m21src: src.m21src || src,
      _s68: 1,
    };
    return copy;
  }

  function isTexNamed(tex, key) {
    if (!tex || typeof Engine === 'undefined' || !Engine.tex) return false;
    const t = Engine.tex[key];
    if (!t) return false;
    return tex === t || tex.m21src === t;
  }

  // Harmonize a texture's pixels toward target RGB (tr, tg, tb) while preserving full pixel luminance contrast.
  // Optional skipFn(r, g, b, lum, sat) returns true to leave special pixels (like dark iron bars or gold trim) untouched.
  function harmonizeTex(tex, tr, tg, tb, strength, lumScale, skipFn) {
    const d = tex.d, w = tex.w, h = tex.h;
    const st = texStats(tex);
    if (!st || st.L < 1) return;
    const tL = Math.max(18, tr * 0.299 + tg * 0.587 + tb * 0.114);
    const rr = tr / tL, rg = tg / tL, rb = tb / tL;
    const s = strength;
    const invS = 1 - s;
    const ls = lumScale || 1;
    for (let i = 0; i < w * h; i++) {
      const q = d[i];
      const a = q >>> 24;
      if (a < 16) continue;
      const r = q & 255, g = (q >>> 8) & 255, b = (q >>> 16) & 255;
      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const sat = mx - mn;
      if (skipFn && skipFn(r, g, b, lum, sat)) continue;
      // Preserve relative luminance contrast around mean, mapped to target luminance
      const rel = lum / Math.max(14, st.L);
      const nl = Math.min(245, Math.max(6, tL * ls * (0.28 + 0.72 * rel)));
      const nr = cl255(r * invS + nl * rr * s);
      const ng = cl255(g * invS + nl * rg * s);
      const nb = cl255(b * invS + nl * rb * s);
      d[i] = (a << 24) | (nb << 16) | (ng << 8) | nr;
    }
  }

  // Bake a handcrafted gothic carved ashlar stair-riser / trim block texture in the stage's wall palette
  function bakeGothicRiser(tex, w0, seed) {
    const w = tex.w, h = tex.h, d = tex.d;
    const baseR = Math.max(24, w0.r * 0.90);
    const baseG = Math.max(18, w0.g * 0.90);
    const baseB = Math.max(20, w0.b * 0.90);
    const rows = h >= 64 ? 4 : 2;
    const rowH = Math.max(8, (h / rows) | 0);
    const blkW = Math.max(12, (w / 2) | 0);
    for (let y = 0; y < h; y++) {
      const rowIdx = (y / rowH) | 0;
      const ly = y - rowIdx * rowH;
      const stagger = (rowIdx & 1) ? (blkW >> 1) : 0;
      for (let x = 0; x < w; x++) {
        const bx = (x + stagger) % w;
        const colIdx = (bx / blkW) | 0;
        const lx = bx - colIdx * blkW;
        // Per-stone variation
        const sv = 0.90 + 0.20 * h01(colIdx, rowIdx, seed);
        // Fine stone grain
        const gr = 0.93 + 0.14 * h01(x, y, seed + 17);
        let shade = sv * gr;
        // Top bullnose / carved step lip on top 4px of texture
        if (y === 0) shade *= 1.24;
        else if (y === 1) shade *= 1.15;
        else if (y === 2) shade *= 0.96;
        else if (y === 3) shade *= 0.62; // crisp shadow line under step lip
        // Mortar seams & bevels
        const isHSeam = (y > 3) && (ly === 0 || ly === rowH - 1);
        const isVSeam = (y > 3) && (lx === 0);
        if (isHSeam || isVSeam) {
          shade *= 0.44;
        } else if (y > 3 && ly === 1) {
          shade *= 1.14; // top bevel highlight of each stone course
        } else if (y > 3 && lx === 1) {
          shade *= 1.08;
        } else if (y > 3 && lx === blkW - 1) {
          shade *= 0.80; // right bevel shadow
        }
        // Subtle bottom grounding shadow
        if (y >= h - 3) shade *= 0.72 + (h - 1 - y) * 0.08;
        const r = cl255(baseR * shade);
        const g = cl255(baseG * shade);
        const b = cl255(baseB * shade);
        d[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
      }
    }
  }

  // Bake a handcrafted worn gothic flagstone stair-tread texture harmonized with the stage's wall & floor palette
  function bakeGothicTread(tex, w0, f0, seed) {
    const w = tex.w, h = tex.h, d = tex.d;
    // Blend 65% wall palette + 35% floor palette (clamped so lava/blood floors don't make neon treads)
    const fSat = f0 ? f0.sat : 0;
    const useF = (f0 && fSat < 140) ? 0.35 : 0.10;
    const baseR = Math.max(24, w0.r * (1 - useF) + (f0 ? f0.r * useF : 0)) * 0.88;
    const baseG = Math.max(18, w0.g * (1 - useF) + (f0 ? f0.g * useF : 0)) * 0.88;
    const baseB = Math.max(20, w0.b * (1 - useF) + (f0 ? f0.b * useF : 0)) * 0.88;
    const slabH = Math.max(8, (h / 2) | 0);
    const slabW = Math.max(8, (w / 2) | 0);
    for (let y = 0; y < h; y++) {
      const sy = (y / slabH) | 0, ly = y - sy * slabH;
      const stag = (sy & 1) ? (slabW >> 1) : 0;
      for (let x = 0; x < w; x++) {
        const bx = (x + stag) % w;
        const sx = (bx / slabW) | 0, lx = bx - sx * slabW;
        const sv = 0.91 + 0.18 * h01(sx, sy, seed + 31);
        const gr = 0.94 + 0.12 * h01(x, y, seed + 53);
        let shade = sv * gr;
        // Worn center highlight + subtle slab border bevels
        if (ly === 0 || lx === 0) shade *= 0.50;
        else if (ly === 1 || lx === 1) shade *= 1.12;
        else if (ly === slabH - 1 || lx === slabW - 1) shade *= 0.80;
        // Subtle outer tread rim
        if (y === 0 || y === h - 1 || x === 0 || x === w - 1) shade *= 0.82;
        const r = cl255(baseR * shade);
        const g = cl255(baseG * shade);
        const b = cl255(baseB * shade);
        d[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
      }
    }
  }

  // ============================================================================
  // 2 & 3. HARMONIZE GRAY WALL BLOCKS & RE-BAKE STAIRS AT STAGE LOAD
  // ============================================================================
  const BAKED_TEX = new WeakSet();

  function polishStageStone() {
    if (!K.wall && !K.stair) return;
    if (typeof WALLDEFS === 'undefined' || !WALLDEFS || !WALLDEFS.length) return;
    if (typeof FLOORTEX === 'undefined' || !FLOORTEX) return;
    const stg = curStage();
    if (stg <= 0) return; // don't alter Chapel hub

    const w0Tex = WALLDEFS[0] && WALLDEFS[0].base;
    const w0 = texStats(w0Tex);
    if (!w0) return;
    const f0 = texStats(FLOORTEX[0]);

    // Count which WT / FT indices are actually used on SOLID walls vs elevated steps
    const solidWT = new Uint16Array(256);
    const stepWT = new Uint16Array(256);
    const stepFT = new Uint16Array(256);
    if (typeof SOLID !== 'undefined' && typeof WT !== 'undefined' && typeof FH !== 'undefined' && typeof FT !== 'undefined') {
      const len = WT.length;
      for (let i = 0; i < len; i++) {
        if (SOLID[i]) solidWT[WT[i]]++;
        else if (FH[i] > 0.05 && FH[i] < 50) {
          stepWT[WT[i]]++;
          stepFT[FT[i]]++;
        }
      }
    }

    // ---- Stairs & stepped blocks (Stages 2-10; Stage 1 keeps its iconic nave/altar) ----
    if (K.stair && stg >= 2) {
      // Re-bake t_stone2 in WALLDEFS (WT=11 on Stages 2-10: stair risers & gray stone blocks)
      for (let i = 1; i < WALLDEFS.length; i++) {
        const def = WALLDEFS[i];
        if (!def || !def.base || !def.base.d) continue;
        if (def.tall) continue; // never overwrite window/banner/statue walls
        if (def.fndW1) continue; // keep fndW1/fndT2 Stage 6 custom stumps intact
        const isStone2 = isTexNamed(def.base, 't_stone2');
        const isStepUsed = stepWT[i] > 0;
        if (!isStone2 && !isStepUsed) continue;
        if (BAKED_TEX.has(def.base.d)) continue;

        // Skip wood/altar/sarcophagus unless it's t_stone2 or wildly clashing bright flat color
        if (!isStone2) {
          if (isTexNamed(def.base, 'f_wood') || isTexNamed(def.base, 't_sarc') || isTexNamed(def.base, 't_skullcol') || isTexNamed(def.base, 't_skulls')) continue;
          const st = texStats(def.base);
          if (!st) continue;
          const dist = Math.abs(st.r - w0.r) + Math.abs(st.g - w0.g) + Math.abs(st.b - w0.b);
          if (dist < 75) continue;
        }

        const copy = cloneTex(def.base);
        if (!copy) continue;
        bakeGothicRiser(copy, w0, stg * 97 + i * 13);
        BAKED_TEX.add(copy.d);
        def.base = copy;
        M.n.stairsBaked++;
      }

      // Re-bake t_stone2 in FLOORTEX (FT=4 on Stages 2-10: stair treads & raised landings)
      for (let i = 0; i < FLOORTEX.length; i++) {
        const ft = FLOORTEX[i];
        if (!ft || !ft.d || BAKED_TEX.has(ft.d)) continue;
        if (!isTexNamed(ft, 't_stone2')) continue;
        const copy = cloneTex(ft);
        if (!copy) continue;
        bakeGothicTread(copy, w0, f0, stg * 131 + i * 19);
        BAKED_TEX.add(copy.d);
        FLOORTEX[i] = copy;
        M.n.stairsBaked++;
      }
    }

    // ---- Plain gray / clashing stone blocks on walls (Stages 2-10, plus subtle t_gate polish on Stage 1) ----
    if (K.wall) {
      for (let i = 1; i < WALLDEFS.length; i++) {
        const def = WALLDEFS[i];
        if (!def || !def.base || !def.base.d || BAKED_TEX.has(def.base.d)) continue;
        if (def.tall) continue; // leave stained-glass/banner/statue/chain overlays untouched
        if (solidWT[i] === 0 && stepWT[i] === 0) continue;

        // Stage 1 is the visual benchmark: keep its nave & boss arena walls iconic; only gently polish t_gate if cold gray
        if (stg === 1) {
          if (!isTexNamed(def.base, 't_gate')) continue;
          const copy = cloneTex(def.base);
          if (!copy) continue;
          // Harmonize only the cold gray stone pixels of t_gate, keeping dark iron bars & gold intact
          harmonizeTex(copy, w0.r * 0.78, w0.g * 0.78, w0.b * 0.78, 0.55, 0.92, (r, g, b, lum, sat) => lum < 36 || (r > 150 && g > 110 && b < 80));
          BAKED_TEX.add(copy.d);
          def.base = copy;
          M.n.wallsBaked++;
          continue;
        }

        // Skip intentional organic/feature wall textures
        if (isTexNamed(def.base, 't_skulls') || isTexNamed(def.base, 't_skullcol') ||
            isTexNamed(def.base, 'k_ivy') || isTexNamed(def.base, 'k_hedge') ||
            isTexNamed(def.base, 't_sarc') || isTexNamed(def.base, 'f_wood')) continue;

        const isGate = isTexNamed(def.base, 't_gate');
        const isStone2 = isTexNamed(def.base, 't_stone2');
        const st = texStats(def.base);
        if (!st) continue;

        const dist = Math.abs(st.r - w0.r) + Math.abs(st.g - w0.g) + Math.abs(st.b - w0.b);
        const isColdGraySlab = (st.sat < 42 && dist > 62) ||
                               (st.L > w0.L * 1.42 && st.b >= st.r * 0.90 && w0.r > w0.b * 1.12);

        if (!isGate && !isStone2 && !isColdGraySlab) continue;

        const copy = cloneTex(def.base);
        if (!copy) continue;
        if (isGate) {
          // Harmonize stone frame of boss gate while preserving dark iron bars & warm metal accents
          harmonizeTex(copy, w0.r * 0.84, w0.g * 0.84, w0.b * 0.84, 0.68, 0.95,
            (r, g, b, lum, sat) => lum < 34 || (r > 145 && g > 105 && b < 80));
        } else if (isStone2) {
          bakeGothicRiser(copy, w0, stg * 73 + i * 11);
        } else {
          // Harmonize plain gray wall slab toward stage's primary wall palette while preserving cracks/mortar/tells
          harmonizeTex(copy, w0.r * 0.92, w0.g * 0.92, w0.b * 0.92, 0.72, 0.96,
            (r, g, b, lum, sat) => lum < 22);
        }
        BAKED_TEX.add(copy.d);
        def.base = copy;
        M.n.wallsBaked++;
      }
    }
  }

  // ============================================================================
  // 4. STAIR GATE RESTYLE, SCALE-DOWN, PROP DECLUTTER & WALL-EDGE PLACEMENT
  // ============================================================================
  let restyleGateArt = null;
  let placeGatesCleanly = null;
  if (K.gate) {
    // 4A. Keep clean original copy of m21z_arch so we can re-tint cleanly for each stage's stonework
    let _origArch = null;
    let _lastArchStage = -1;

    restyleGateArt = function () {
      if (typeof Engine === 'undefined' || !Engine.tex) return;
      const T = Engine.tex;

      // Restyle m20_chains ONCE: slim dark forged wrought-iron chains + antique tarnished-bronze gothic lock
      if (T.m20_chains && T.m20_chains.d && !T.m20_chains._s68) {
        const tex = T.m20_chains;
        const w = tex.w, h = tex.h, d = tex.d;
        d.fill(0);
        const px = (x, y, r, g, b, a) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          d[y * w + x] = ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
        };
        const rect = (x0, y0, rw, rh, r, g, b) => {
          for (let yy = y0; yy < y0 + rh; yy++)
            for (let xx = x0; xx < x0 + rw; xx++) px(xx, yy, r, g, b, 255);
        };
        // Draw two slim wrought-iron X-chains with dark iron outline & muted steel glint
        const diags = [[3, 4, w - 4, h - 5], [w - 4, 4, 3, h - 5]];
        for (let di = 0; di < 2; di++) {
          const [ax, ay, bx, by] = diags[di];
          const links = 7;
          for (let i = 0; i <= links; i++) {
            const t = i / links;
            const cx = Math.round(ax + (bx - ax) * t);
            const cy = Math.round(ay + (by - ay) * t);
            // Dark iron link ring (5x4 with hollow center)
            for (let dy = -2; dy <= 1; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                const edge = Math.abs(dx) === 2 || dy === -2 || dy === 1;
                if (!edge) continue;
                const hi = (dy === -2 && dx <= 0);
                px(cx + dx, cy + dy, hi ? 82 : 34, hi ? 76 : 30, hi ? 74 : 34, 255);
              }
            }
          }
        }
        // Compact antique wrought-iron & tarnished-bronze padlock at center
        const lx = (w >> 1) - 4, ly = (h >> 1) - 3;
        // Shackle
        rect(lx + 2, ly - 3, 4, 1, 66, 62, 60);
        rect(lx + 1, ly - 2, 1, 3, 52, 48, 48);
        rect(lx + 6, ly - 2, 1, 3, 42, 38, 40);
        // Body (dark iron border + aged bronze face)
        rect(lx, ly, 8, 8, 34, 24, 20);
        rect(lx + 1, ly + 1, 6, 6, 92, 66, 32);
        rect(lx + 1, ly + 1, 6, 1, 122, 92, 48); // subtle top glint
        rect(lx + 1, ly + 6, 6, 1, 56, 38, 18);   // bottom bevel
        // Keyhole
        rect(lx + 3, ly + 3, 2, 2, 22, 14, 12);
        rect(lx + 3, ly + 5, 2, 1, 22, 14, 12);
        tex._s68 = 1;
        M.n.chainsBaked++;
      }

      // Restyle m21z_candle ONCE: slender dark wrought-iron gothic candelabra (replaces bright flat yellow/white)
      if (T.m21z_candle && T.m21z_candle.d && !T.m21z_candle._s68) {
        const tex = T.m21z_candle;
        const w = tex.w, h = tex.h, d = tex.d;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = y * w + x;
            const q = d[idx];
            const a = q >>> 24;
            if (a < 16) continue;
            const r = q & 255, g = (q >>> 8) & 255, b = (q >>> 16) & 255;
            const lum = r * 0.299 + g * 0.587 + b * 0.114;
            if (y < h * 0.18 && lum > 165) {
              // Soft warm amber flame tip
              d[idx] = (a << 24) | (cl255(b * 0.45) << 16) | (cl255(g * 0.80) << 8) | cl255(Math.min(245, r * 0.96));
            } else if (y < h * 0.34 && lum > 140) {
              // Aged ivory beeswax taper (muted, not blinding white)
              d[idx] = (a << 24) | (cl255(118 + (b - 140) * 0.25) << 16) | (cl255(156 + (g - 140) * 0.25) << 8) | cl255(184 + (r - 140) * 0.25);
            } else {
              // Dark forged wrought-iron stand & branches with subtle antique bronze glint
              const k = 0.34 + 0.12 * (lum / 255);
              d[idx] = (a << 24) | (cl255(r * k * 0.78) << 16) | (cl255(g * k * 0.86) << 8) | cl255(r * k * 1.02);
            }
          }
        }
        tex._s68 = 1;
        M.n.candleBaked++;
      }

      // Harmonize m21z_arch stonework to current stage's gothic wall palette (so it never looks like a cold gray-blue monolith)
      if (T.m21z_arch && T.m21z_arch.d && typeof WALLDEFS !== 'undefined' && WALLDEFS[0] && WALLDEFS[0].base) {
        const stg = curStage();
        if (!_origArch) _origArch = new Uint32Array(T.m21z_arch.d);
        if (stg > 0 && _lastArchStage !== stg) {
          const w0 = texStats(WALLDEFS[0].base);
          if (w0) {
            const d = T.m21z_arch.d;
            d.set(_origArch);
            // Only harmonize the cold blue-gray stonework pixels; keep warm amber doorway glow & dark shadows
            harmonizeTex(T.m21z_arch, w0.r * 0.84, w0.g * 0.82, w0.b * 0.80, 0.72, 0.88,
              (r, g, b, lum, sat) => {
                // Keep warm amber inner doorway glow and deep shadows intact
                if (lum < 26) return true;
                if (r > b + 35 && r > 110 && g > 55) return true;
                return false;
              });
            // Tone down neon green moss pixels into muted dark gothic lichen
            for (let i = 0; i < d.length; i++) {
              const q = d[i];
              const a = q >>> 24;
              if (a < 16) continue;
              const r = q & 255, g = (q >>> 8) & 255, b = (q >>> 16) & 255;
              if (g > r + 18 && g > b + 18) {
                d[i] = (a << 24) | (cl255(b * 0.75) << 16) | (cl255(g * 0.56) << 8) | cl255(r * 0.85);
              }
            }
            _lastArchStage = stg;
            M.n.archTinted++;
          }
        }
      }
    }

    // 4B. Tuck mid-room stair gates cleanly against a natural wall/alcove edge & clear nearby clutter props
    const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const CLUTTER_PROPS = {
      candelabra: 1, p_m14candles: 1, cand: 1, bonescatter: 1, p_grave: 1,
      coffin: 1, m34_coffin: 1, pew: 1,
    };

    function isFlatOpen(cx, cy, z0) {
      if (cx < 1 || cy < 1 || cx >= MW - 1 || cy >= MH - 1) return false;
      const i = cy * MW + cx;
      if (SOLID[i]) return false;
      if (FH[i] < -0.5 || Math.abs(FH[i] - z0) > 0.05) return false;
      return true;
    }

    placeGatesCleanly = function () {
      if (!window.M20 || !M20.FL || !M20.FL.ents || !M20.FL.ents.length) return;
      if (M20.FL.cur) return; // only tidy main-floor entrances
      if (typeof RUN === 'undefined' || !RUN.on || RUN.hub) return;
      if (typeof SOLID === 'undefined' || typeof FH === 'undefined') return;

      const ents = M20.FL.ents;
      const avoid = [];
      if (LEVEL && LEVEL.start) avoid.push([LEVEL.start.x, LEVEL.start.y, 2.6]);
      if (LEVEL && LEVEL.boss) avoid.push([LEVEL.boss.x, LEVEL.boss.y, 3.0]);
      if (LEVEL && LEVEL.doors && LEVEL.doors.gate) avoid.push([LEVEL.doors.gate.x, LEVEL.doors.gate.y, 2.8]);

      for (let ei = 0; ei < ents.length; ei++) {
        const e = ents[ei];
        if (!e || e._s68) continue;
        const ox = Math.floor(e.x), oy = Math.floor(e.y), oz = e.z || 0;

        // Check if already backed by a wall
        let wallCount = 0;
        for (let k = 0; k < 4; k++) {
          const nx = ox + NB4[k][0], ny = oy + NB4[k][1];
          if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && SOLID[ny * MW + nx]) wallCount++;
        }

        // If floating in the middle of the room (wallCount === 0), search within 1..5 tiles for a clean wall-backed spot
        if (wallCount === 0) {
          let best = null, bestScore = 1e9;
          for (let dy = -5; dy <= 5; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
              const dist2 = dx * dx + dy * dy;
              if (dist2 < 1 || dist2 > 25) continue;
              const cx = ox + dx, cy = oy + dy;
              if (!isFlatOpen(cx, cy, oz)) continue;

              // Must be directly reachable on flat floor from (ox, oy) via simple 2-step check
              const mx = ox + Math.round(dx * 0.5), my = oy + Math.round(dy * 0.5);
              if (!isFlatOpen(mx, my, oz)) continue;

              // Count cardinal walls & open neighbors
              let wc = 0, oc = 0, wx = 0, wy = 0;
              for (let k = 0; k < 4; k++) {
                const nx = cx + NB4[k][0], ny = cy + NB4[k][1];
                const ni = ny * MW + nx;
                if (SOLID[ni]) { wc++; wx += NB4[k][0]; wy += NB4[k][1]; }
                else if (isFlatOpen(nx, ny, oz)) oc++;
              }
              // Ideal: 1 solid wall directly behind (or 2 adjacent walls in a corner) and >= 2 open flat neighbors
              if (wc < 1 || wc > 2 || oc < 2) continue;
              if (wc === 2 && wx === 0 && wy === 0) continue; // never block a 1-tile corridor!

              // Check front tile opposite the wall is open flat floor (clean approach)
              const fx = cx - Math.sign(wx), fy = cy - Math.sign(wy);
              if (!isFlatOpen(fx, fy, oz)) continue;

              // Don't crowd start / boss / gate / other entrances
              let bad = false;
              const tx = cx + 0.5, ty = cy + 0.5;
              for (let a = 0; a < avoid.length; a++) {
                if (Math.hypot(tx - avoid[a][0], ty - avoid[a][1]) < avoid[a][2]) { bad = true; break; }
              }
              if (bad) continue;
              for (let j = 0; j < ents.length; j++) {
                if (j !== ei && Math.hypot(tx - ents[j].x, ty - ents[j].y) < 3.0) { bad = true; break; }
              }
              if (bad) continue;

              // Prefer 1-wall flush placement closest to original spot
              const score = Math.sqrt(dist2) + (wc === 2 ? 0.6 : 0);
              if (score < bestScore) {
                bestScore = score;
                best = { cx, cy, wx: Math.sign(wx), wy: Math.sign(wy) };
              }
            }
          }
          if (best) {
            e.x = best.cx + 0.5 + best.wx * 0.14;
            e.y = best.cy + 0.5 + best.wy * 0.14;
            e.z = typeof floorAt === 'function' ? floorAt(e.x, e.y) : oz;
            M.n.gatesMoved++;
          }
        }
        e._s68 = 1;
      }

      // Declutter loose props sitting right on top of / directly in front of any stair gate
      if (LEVEL && Array.isArray(LEVEL.props) && LEVEL.props.length) {
        for (let pi = LEVEL.props.length - 1; pi >= 0; pi--) {
          const pr = LEVEL.props[pi];
          if (!pr || !CLUTTER_PROPS[pr.type]) continue;
          let nearGate = false;
          for (let ei = 0; ei < ents.length; ei++) {
            const e = ents[ei];
            const d = Math.hypot(pr.x - e.x, pr.y - e.y);
            if (d < 1.55) { nearGate = true; break; }
          }
          if (nearGate) {
            LEVEL.props.splice(pi, 1);
            M.n.propsCleared++;
          }
        }
      }
    }

    // 4C. Scale down stair gates & declutter their flanking candelabras in drawSprites
    //     (NEVER wraps collectSprites; zero-overhead fast path when no gate is in S)
    const MAX_G = 8;
    const _gx = new Float64Array(MAX_G);
    const _gy = new Float64Array(MAX_G);
    const _gz = new Float64Array(MAX_G);
    const _gk = new Uint8Array(MAX_G); // 1 = m21z_arch, 2 = m20_ladder

    function hookDrawSprites() {
      if (typeof drawSprites !== 'function') return false;
      if (drawSprites._fndS68) return true;
      // Wait for fnds64 to hook drawSprites first (unless fndS64=0) so our scaling runs BEFORE fnds64's blitLock
      if (window.FNDS64 && FNDS64.on && FNDS64.k && FNDS64.k.flicker && !drawSprites._fndS64) return false;

      const _ds = drawSprites;
      drawSprites = function (cam, S) {
        if (!S || !S.length) return _ds.apply(this, arguments);
        // Leave Chapel hub crypt arch untouched (only scale in-stage stair gates)
        if (typeof RUN !== 'undefined' && RUN && RUN.hub) return _ds.apply(this, arguments);

        let gateN = 0;
        const n = S.length;
        for (let i = 0; i < n; i++) {
          const s = S[i];
          if (!s) continue;
          const tn = s.tex;
          if (tn === 'm21z_arch') {
            if (gateN < MAX_G) {
              _gx[gateN] = s.x; _gy[gateN] = s.y; _gz[gateN] = s.z || 0; _gk[gateN] = 1;
              gateN++;
            }
          } else if (tn === 'm20_ladder') {
            if (gateN < MAX_G) {
              _gx[gateN] = s.x; _gy[gateN] = s.y; _gz[gateN] = s.z || 0; _gk[gateN] = 2;
              gateN++;
            }
          }
        }

        // Zero-overhead fast path when no floor gate is in view
        if (gateN === 0) return _ds.apply(this, arguments);
        if (restyleGateArt && typeof Engine !== 'undefined' && Engine.tex && ((Engine.tex.m20_chains && !Engine.tex.m20_chains._s68) || (Engine.tex.m21z_candle && !Engine.tex.m21z_candle._s68) || _lastArchStage !== curStage())) { try { restyleGateArt(); } catch (e) { fail('art', e); } }

        try {
          for (let i = 0; i < n; i++) {
            const s = S[i];
            if (!s) continue;
            const tn = s.tex;
            if (tn === 'm21z_arch') {
              // Tasteful, proportional gothic archway instead of a giant full-screen monolith
              s.w = 0.88;
              s.h = 1.34;
              M.n.gateScaled++;
            } else if (tn === 'm20_ladder') {
              s.w = 0.58;
              s.h = 1.78;
            } else if (tn === 'm20_chains') {
              // Match nearest gate scale & doorway height
              let best = -1, bestD2 = 1.0;
              for (let g = 0; g < gateN; g++) {
                const dx = s.x - _gx[g], dy = s.y - _gy[g], d2 = dx * dx + dy * dy;
                if (d2 < bestD2) { bestD2 = d2; best = g; }
              }
              if (best >= 0) {
                s.w = 0.58;
                s.h = 0.58;
                s.z = _gz[best] + (_gk[best] === 1 ? 0.34 : 0.52);
                s.tint = null;
              }
            } else if (tn === 'm21z_candle') {
              // Compact, tucked-in dark iron sconces instead of giant bright candelabras blocking the room
              let best = -1, bestD2 = 2.25;
              for (let g = 0; g < gateN; g++) {
                if (_gk[g] !== 1) continue;
                const dx = s.x - _gx[g], dy = s.y - _gy[g], d2 = dx * dx + dy * dy;
                if (d2 < bestD2) { bestD2 = d2; best = g; }
              }
              if (best >= 0) {
                s.w = 0.30;
                s.h = 0.62;
                // Pull sconce closer to the narrower arch (0.64 tiles instead of 0.95)
                s.x = _gx[best] + (s.x - _gx[best]) * 0.66;
                s.y = _gy[best] + (s.y - _gy[best]) * 0.66;
              }
            } else if (tn === 'glow_w') {
              // Soften & tighten the oversized additive glows around m21z_arch
              for (let g = 0; g < gateN; g++) {
                if (_gk[g] !== 1) continue;
                const dx = s.x - _gx[g], dy = s.y - _gy[g];
                if (dx * dx + dy * dy < 1.5625) {
                  s.w = (s.w || 0.3) * 0.62;
                  s.h = (s.h || 0.3) * 0.62;
                  if (s.alpha !== undefined) s.alpha *= 0.62;
                  // Bring upper candle/bracket glows down to match scaled arch height
                  const dz = (s.z || 0) - _gz[g];
                  if (dz > 0.15) s.z = _gz[g] + dz * 0.66;
                  break;
                }
              }
            }
          }
        } catch (e) { fail('ds', e); }

        return _ds.apply(this, arguments);
      };
      cp(_ds, drawSprites);
      drawSprites._fndS68 = 1;
      return true;
    }
    if (!hookDrawSprites()) poll(hookDrawSprites, 15000, 60);

    // Hook M20.FL.placeEntrances so newly placed entrances are tidied immediately
    function hookPlaceEnts() {
      if (!window.M20 || !M20.FL || typeof M20.FL.placeEntrances !== 'function') return false;
      if (M20.FL.placeEntrances._fndS68) return true;
      const _pe = M20.FL.placeEntrances;
      M20.FL.placeEntrances = function () {
        const r = _pe.apply(this, arguments);
        try { placeGatesCleanly(); } catch (e) { fail('placeEnts', e); }
        return r;
      };
      cp(_pe, M20.FL.placeEntrances);
      M20.FL.placeEntrances._fndS68 = 1;
      return true;
    }
    if (!hookPlaceEnts()) poll(hookPlaceEnts, 15000, 80);
  }

  // ============================================================================
  // STAGE LOAD HOOKS (run stone polish + gate art restyle once per stage load)
  // ============================================================================
  function onStageReady() {
    try { polishStageStone(); } catch (e) { fail('stone', e); }
    if (K.gate) {
      try {
        if (typeof restyleGateArt === 'function') restyleGateArt();
        if (typeof placeGatesCleanly === 'function') placeGatesCleanly();
      } catch (e) { fail('gate', e); }
    }
  }

  function hookStageLoads() {
    let ok = true;
    if (typeof newGame === 'function' && !newGame._fndS68) {
      const _ng = newGame;
      newGame = function () {
        const r = _ng.apply(this, arguments);
        onStageReady();
        // Catch late m21art texture dressing / M21Z async PNG load once
        setTimeout(onStageReady, 180);
        return r;
      };
      cp(_ng, newGame);
      newGame._fndS68 = 1;
    } else if (typeof newGame !== 'function') ok = false;

    if (typeof nextStage === 'function' && !nextStage._fndS68) {
      const _ns = nextStage;
      nextStage = function () {
        const r = _ns.apply(this, arguments);
        onStageReady();
        setTimeout(onStageReady, 180);
        return r;
      };
      cp(_ns, nextStage);
      nextStage._fndS68 = 1;
    }
    return ok;
  }
  if (!hookStageLoads()) poll(hookStageLoads, 15000, 80);

  // Also catch initial stage load if already in play when script finishes
  poll(() => {
    if (typeof G === 'undefined' || !G) return false;
    if (G.state === 'play' && typeof WALLDEFS !== 'undefined' && WALLDEFS.length) {
      onStageReady();
      return true;
    }
    return false;
  }, 15000, 120);
})();
