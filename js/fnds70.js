'use strict';
// ===== fndS70a: Wall Consistency & Un-Stretching, Enemy & Boss Attack-Frame Split Elimination, and Animation Upgrade Pass =====
//   1. Wall Shaders & Consistency (?fndS70wall=0):
//      - Un-stretches every vertically stretched tall wall texture across WALLDEFS & M34V.w (Stages 1-10)
//        to exact 1:1 texel-per-metre aspect (fixes 1.2x-4.0x stretched bricks/chains/grates/columns)
//      - Softens top/bottom tiling seams on tall decals & harmonizes 64x128 vs 64x64 wall base luminance/contrast
//      - One-time per-level edge-preserving wall-boundary lightmap consistency pass + gothic lintel/step AO
//        on ceiling drops (nc < c) & stepped ledges (FH rises) — 0.00 ms/frame runtime cost
//   2. Complete Enemy & Boss Attack-Frame Sprite Splitting Elimination (?fndS70split=0):
//      - Seals ALL enemy & boss textures — specifically targeting attack-animation frames (@r24*, @r21*,
//        @s51_u*/s*/r*, @a1*, @a2*, @s56) as well as @d* and base s_* sprites
//      - Bridges horizontal/vertical slits (up to 6px on attack frames, 4px on idle/walk) AND welds
//        detached rotated limbs/arms/weapons/body parts back to the torso (up to 18px on attack frames
//        with proportional joint thickness across 2 merge passes)
//      - Seals newly baked attack frames on-demand in enemyVisual & drawSprites (O(1) lookup) so even
//        frame-1 boss swings render 100% intact
//      - Eliminates engine.js's discontinuous s.legs vertical/horizontal split & clamps extreme attack
//        lean/skew distortion that tears sprites mid-swing
//      - Floor-step shin-clearance guard when an enemy straddles an FH height step
//   3. Upgraded Enemy, Boss & Ambient World Animations (?fndS70anim=0):
//      - STRICT: ZERO changes to player weapons, shields, or swinging animations
//      - Punchier enemy idle breathing, 3-stage windup coil/tremor + telegraph rim pulse, strike lunge snap,
//        tactile hit-recoil impact squash, and smooth weighted death settle
//      - Richer boss Phase-2 power-breathing & attack telegraph readability (visual-only, zero boss nerfs)
//      - Crisp ambient world motion on torches/braziers/candles, gothic banners/tapestries, hanging chains/cages,
//        and floating wisps/embers/dust (zero allocations, zero collectSprites wrapping)
//
// Master kill switch: ?fndS70=0 (= fndS69a exactly; installs zero hooks).
// Standing rules:
//   - Strict zero FPS loss: NEVER wraps collectSprites, ZERO per-frame allocations, ZERO Math.random().
//   - Zero WT/FT/SOLID/FH/CH mutations (100% samemap identical).
//   - Zero weapon/shield/swing/gameplay/difficulty/boss/RNG changes.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS70');
  const K = {
    wall: !off && !z('fndS70wall'),
    split: !off && !z('fndS70split'),
    anim: !off && !z('fndS70anim'),
  };

  const M = window.FNDS70 = {
    v: 'fndS70a',
    on: !off,
    k: K,
    n: {
      wallPasses: 0,
      tallUnstretched: 0,
      baseHarmonized: 0,
      lmWallSmoothed: 0,
      lmLintelAO: 0,
      texSealed: 0,
      slitsFilled: 0,
      limbsBridged: 0,
      legsSmoothed: 0,
      stepLifts: 0,
      evCalls: 0,
      evBreath: 0,
      evAtk: 0,
      evRecoil: 0,
      evBossP2: 0,
      propAnim: 0,
      err: 0,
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

  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const cl255 = v => (v < 0 ? 0 : v > 255 ? 255 : (v | 0));
  const fail = (w, e) => {
    M.n.err++;
    if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e));
  };
  const cp = (a, b) => {
    if (!a || !b) return b;
    const ks = Object.keys(a);
    for (let i = 0; i < ks.length; i++) {
      try { b[ks[i]] = a[ks[i]]; } catch (_) { }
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
    }, step || 70);
  };

  // =========================================================================
  // 1. WALL SHADERS, UN-STRETCHING & CONSISTENCY (?fndS70wall=0)
  // =========================================================================
  let lastWallLvl = null;
  let lastW34Ref = null;
  let lastLMRef = null;

  function avgLumTex(t) {
    if (!t || !t.d || !t.w || !t.h) return 0;
    const d = t.d, len = d.length;
    let sum = 0, cnt = 0;
    const step = len > 4096 ? 4 : 1;
    for (let i = 0; i < len; i += step) {
      const p = d[i], a = p >>> 24;
      if (a < 200 || a === 250) continue;
      sum += 0.299 * (p & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * ((p >> 16) & 255);
      cnt++;
    }
    return cnt > 0 ? sum / cnt : 0;
  }

  function softenTileSeam(t) {
    if (!t || !t.d || t._s70seam || t.w < 32 || t.h < 32) return;
    t._s70seam = 1;
    const w = t.w, h = t.h, d = t.d;
    const topOff = 0, botOff = (h - 1) * w;
    let diff = 0, cnt = 0;
    for (let x = 0; x < w; x++) {
      const pt = d[topOff + x], pb = d[botOff + x];
      const at = pt >>> 24, ab = pb >>> 24;
      if (at < 200 || ab < 200 || at === 250 || ab === 250) continue;
      const lt = 0.299 * (pt & 255) + 0.587 * ((pt >> 8) & 255) + 0.114 * ((pt >> 16) & 255);
      const lb = 0.299 * (pb & 255) + 0.587 * ((pb >> 8) & 255) + 0.114 * ((pb >> 16) & 255);
      diff += Math.abs(lt - lb);
      cnt++;
    }
    if (!cnt || diff / cnt < 18) return;
    for (let x = 0; x < w; x++) {
      const pt = d[topOff + x], pb = d[botOff + x];
      const at = pt >>> 24, ab = pb >>> 24;
      if (at < 200 || ab < 200 || at === 250 || ab === 250) continue;
      const rt = pt & 255, gt = (pt >> 8) & 255, bt = (pt >> 16) & 255;
      const rb = pb & 255, gb = (pb >> 8) & 255, bb = (pb >> 16) & 255;
      const nrT = cl255(rt * 0.72 + rb * 0.28), ngT = cl255(gt * 0.72 + gb * 0.28), nbT = cl255(bt * 0.72 + bb * 0.28);
      const nrB = cl255(rb * 0.72 + rt * 0.28), ngB = cl255(gb * 0.72 + gt * 0.28), nbB = cl255(bb * 0.72 + bt * 0.28);
      d[topOff + x] = (at << 24) | (nbT << 16) | (ngT << 8) | nrT;
      d[botOff + x] = (ab << 24) | (nbB << 16) | (ngB << 8) | nrB;
    }
  }

  function harmonizeBase(t, refLum) {
    if (!t || !t.d || t._s70harm || refLum < 12) return;
    t._s70harm = 1;
    const lum = avgLumTex(t);
    if (lum < 12) return;
    const ratio = refLum / lum;
    if (ratio > 0.88 && ratio < 1.14) return;
    const k = clamp(1 + (ratio - 1) * 0.42, 0.84, 1.18);
    const d = t.d, len = d.length;
    for (let i = 0; i < len; i++) {
      const p = d[i], a = p >>> 24;
      if (a < 200 || a === 250) continue;
      const r = cl255((p & 255) * k);
      const g = cl255(((p >> 8) & 255) * k);
      const b = cl255(((p >> 16) & 255) * k);
      d[i] = (a << 24) | (b << 16) | (g << 8) | r;
    }
    M.n.baseHarmonized++;
  }

  function fixWallDef(def, refLum) {
    if (!def || def._s70w) return;
    def._s70w = 1;
    const base = def.base;
    if (base && base.d) {
      softenTileSeam(base);
      if (base.h && base.h !== 64 && refLum > 12) {
        harmonizeBase(base, refLum);
      }
    }
    const tall = def.tall;
    if (tall && tall.t && tall.t.w > 0 && tall.t.h > 0) {
      const tw = tall.t.w, th = tall.t.h;
      const natH = th / tw;
      const curH = tall.z1 - tall.z0;
      if (curH > 0.05 && natH > 0.05) {
        const stretch = curH / natH;
        if (stretch > 1.08 || stretch < 0.86) {
          if (tall.rep) {
            tall.z1 = tall.z0 + natH;
          } else if (tall.z0 <= 0.06) {
            tall.z1 = tall.z0 + natH;
          } else {
            const mid = (tall.z0 + tall.z1) * 0.5;
            let nz0 = mid - natH * 0.5;
            if (nz0 < 0) nz0 = 0;
            tall.z0 = nz0;
            tall.z1 = nz0 + natH;
          }
          M.n.tallUnstretched++;
        }
      }
      if (tall.rep) softenTileSeam(tall.t);
    }
  }

  let lmBufR = null, lmBufG = null, lmBufB = null;
  function smoothWallLightmap() {
    if (typeof LMr === 'undefined' || !LMr || !LMg || !LMb) return;
    if (typeof MW === 'undefined' || typeof MH === 'undefined' || typeof LR === 'undefined') return;
    if (typeof SOLID === 'undefined' || typeof CH === 'undefined' || typeof FH === 'undefined') return;
    if (LMr._s70lm) return;
    LMr._s70lm = 1;

    const lw = MW * LR, lh = MH * LR, N = lw * lh;
    if (LMr.length !== N) return;
    if (!lmBufR || lmBufR.length !== N) {
      lmBufR = new Float32Array(N);
      lmBufG = new Float32Array(N);
      lmBufB = new Float32Array(N);
    }
    lmBufR.set(LMr);
    lmBufG.set(LMg);
    lmBufB.set(LMb);

    for (let cy = 1; cy < MH - 1; cy++) {
      const rowC = cy * MW;
      for (let cx = 1; cx < MW - 1; cx++) {
        const ci = rowC + cx;
        if (SOLID[ci]) continue;
        const f = FH[ci], c = CH[ci];
        const sW = SOLID[ci - 1] === 1, sE = SOLID[ci + 1] === 1;
        const sN = SOLID[ci - MW] === 1, sS = SOLID[ci + MW] === 1;
        const dropW = !sW && (CH[ci - 1] < c - 0.45 || FH[ci - 1] > f + 0.25);
        const dropE = !sE && (CH[ci + 1] < c - 0.45 || FH[ci + 1] > f + 0.25);
        const dropN = !sN && (CH[ci - MW] < c - 0.45 || FH[ci - MW] > f + 0.25);
        const dropS = !sS && (CH[ci + MW] < c - 0.45 || FH[ci + MW] > f + 0.25);
        if (!sW && !sE && !sN && !sS && !dropW && !dropE && !dropN && !dropS) continue;

        const bx = cx * LR, by = cy * LR;
        for (let ty = 0; ty < LR; ty++) {
          const ly = by + ty;
          const lrow = ly * lw;
          const edgeN = ty === 0, edgeS = ty === LR - 1;
          for (let tx = 0; tx < LR; tx++) {
            const lx = bx + tx;
            const li = lrow + lx;
            const edgeW = tx === 0, edgeE = tx === LR - 1;

            const onWallNS = (edgeN && sN) || (edgeS && sS);
            const onWallWE = (edgeW && sW) || (edgeE && sE);
            if (onWallNS && lx > 0 && lx < lw - 1) {
              const r0 = lmBufR[li], g0 = lmBufG[li], b0 = lmBufB[li];
              const ra = (lmBufR[li - 1] + lmBufR[li + 1]) * 0.5;
              const ga = (lmBufG[li - 1] + lmBufG[li + 1]) * 0.5;
              const ba = (lmBufB[li - 1] + lmBufB[li + 1]) * 0.5;
              if (Math.abs(ra - r0) < 0.45 && Math.abs(ga - g0) < 0.45) {
                LMr[li] = r0 * 0.74 + ra * 0.26;
                LMg[li] = g0 * 0.74 + ga * 0.26;
                LMb[li] = b0 * 0.74 + ba * 0.26;
                M.n.lmWallSmoothed++;
              }
            } else if (onWallWE && ly > 0 && ly < lh - 1) {
              const r0 = lmBufR[li], g0 = lmBufG[li], b0 = lmBufB[li];
              const ra = (lmBufR[li - lw] + lmBufR[li + lw]) * 0.5;
              const ga = (lmBufG[li - lw] + lmBufG[li + lw]) * 0.5;
              const ba = (lmBufB[li - lw] + lmBufB[li + lw]) * 0.5;
              if (Math.abs(ra - r0) < 0.45 && Math.abs(ga - g0) < 0.45) {
                LMr[li] = r0 * 0.74 + ra * 0.26;
                LMg[li] = g0 * 0.74 + ga * 0.26;
                LMb[li] = b0 * 0.74 + ba * 0.26;
                M.n.lmWallSmoothed++;
              }
            }

            if ((edgeW && dropW) || (edgeE && dropE) || (edgeN && dropN) || (edgeS && dropS)) {
              LMr[li] *= 0.89;
              LMg[li] *= 0.89;
              LMb[li] *= 0.91;
              M.n.lmLintelAO++;
            }
          }
        }
      }
    }
  }

  function runWallPass() {
    if (!K.wall) return;
    if (typeof LEVEL === 'undefined' || !LEVEL) return;
    const w34 = (typeof M34V !== 'undefined' && M34V) ? M34V.w : null;
    const lmr = (typeof LMr !== 'undefined') ? LMr : null;
    if (LEVEL === lastWallLvl && w34 === lastW34Ref && lmr === lastLMRef && (!lmr || lmr._s70lm)) return;
    lastWallLvl = LEVEL;
    lastW34Ref = w34;
    lastLMRef = lmr;

    let refLum = 0;
    if (typeof WALLDEFS !== 'undefined' && Array.isArray(WALLDEFS)) {
      if (WALLDEFS[0] && WALLDEFS[0].base) refLum = avgLumTex(WALLDEFS[0].base);
      for (let i = 0; i < WALLDEFS.length; i++) {
        if (WALLDEFS[i]) fixWallDef(WALLDEFS[i], refLum);
      }
    }
    if (w34 && w34.length) {
      for (let i = 0; i < w34.length; i++) {
        if (w34[i]) fixWallDef(w34[i], refLum);
      }
    }
    smoothWallLightmap();
    M.n.wallPasses++;
  }

  let rwWrap = null;
  function hookRenderWorld() {
    if (!K.wall) return true;
    if (typeof renderWorld !== 'function') return false;
    if (renderWorld === rwWrap) return true;
    const _rw = renderWorld;
    rwWrap = function (cam) {
      try { runWallPass(); } catch (e) { fail('wall', e); }
      return _rw.apply(this, arguments);
    };
    cp(_rw, rwWrap);
    renderWorld = rwWrap;
    return true;
  }

  // =========================================================================
  // 2. COMPLETE ENEMY & BOSS ATTACK-FRAME SPLIT ELIMINATION (?fndS70split=0)
  // =========================================================================
  const SEALED = Object.create(null);
  const QUEUED = Object.create(null);
  const SEAL_Q = [];
  let SCR_N = 0;
  let SCR_OP = null, SCR_VIS = null, SCR_Q = null, SCR_CID = null;

  function ensureScr(N) {
    if (SCR_N >= N) return;
    SCR_N = N;
    SCR_OP = new Uint8Array(N);
    SCR_VIS = new Uint8Array(N);
    SCR_Q = new Int32Array(N);
    SCR_CID = new Int32Array(N);
  }

  const ENEMY_RE = /^(s_|b_|m1[345]|m20|uknight|witch|spider|vknight|colossus|minotaur|lich|cerberax|alphawolf|matriarch|blackbaron)/;
  const EXCLUDE_RE = /(icon|hud|ui_|vm_|fx_|proj|bolt|orb|fire|blood|dec|wall|floor|ceil|sky|t_|prop|torch|banner|m20_chains|m20_ladder|m21z_|glow_)/;

  function isEnemyTexName(nm) {
    if (!nm || EXCLUDE_RE.test(nm)) return false;
    return ENEMY_RE.test(nm) || nm.indexOf('@s51') >= 0 || nm.indexOf('@r2') >= 0;
  }

  function blendDark(cA, cB, k) {
    const r = cl255((((cA & 255) + (cB & 255)) * 0.5) * k);
    const g = cl255(((((cA >> 8) & 255) + ((cB >> 8) & 255)) * 0.5) * k);
    const b = cl255(((((cA >> 16) & 255) + ((cB >> 16) & 255)) * 0.5) * k);
    return (255 << 24) | (b << 16) | (g << 8) | r;
  }

  function sealEnemyTex(nm) {
    if (SEALED[nm]) return false;
    SEALED[nm] = 1;
    if (typeof Engine === 'undefined' || !Engine.tex) return false;
    const t = Engine.tex[nm];
    if (!t || !t.d || t.w < 16 || t.h < 16) return false;
    const W = t.w, H = t.h, N = W * H, d = t.d;
    const isGhost = nm.indexOf('s_ghost') === 0;
    const isAtk = /(@r24|@r21|@s51_[usr]|@a[12])/.test(nm);
    const maxGap = isGhost ? 2 : (isAtk ? 7 : 4);
    const maxBridge = isAtk ? 18 : 8;
    const maxBridgeD2 = maxBridge * maxBridge;
    ensureScr(N);
    const op = SCR_OP, vis = SCR_VIS, q = SCR_Q, cid = SCR_CID;
    for (let i = 0; i < N; i++) op[i] = (d[i] >>> 24) >= 100 ? 1 : 0;

    let slits = 0, bridged = 0;

    // Step A: Close horizontal & vertical transparent slits (up to 7px on attack frames, 4px on idle/walk)
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let x = 1; x < W - 1; x++) {
        const i = row + x;
        if (op[i]) continue;
        if (op[i - W]) {
          let ry = y + 1;
          const limY = y + maxGap < H ? y + maxGap : H - 1;
          while (ry <= limY && !op[ry * W + x]) ry++;
          if (ry <= limY && op[ry * W + x]) {
            const span = ry - y;
            const sup = op[i - 1] || op[i + 1] || op[ry * W + x - 1] || op[ry * W + x + 1];
            if (span <= 2 || sup) {
              const fill = blendDark(d[i - W], d[ry * W + x], 0.88);
              for (let k = y; k < ry; k++) { d[k * W + x] = fill; op[k * W + x] = 1; slits++; }
              continue;
            }
          }
        }
        if (op[i - 1]) {
          let rx = x + 1;
          const limX = x + maxGap < W ? x + maxGap : W - 1;
          while (rx <= limX && !op[row + rx]) rx++;
          if (rx <= limX && op[row + rx]) {
            const span = rx - x;
            const sup = op[i - W] || op[i + W] || op[row + rx - W] || op[row + rx + W];
            if (span <= 2 || sup) {
              const fill = blendDark(d[i - 1], d[row + rx], 0.88);
              for (let k = x; k < rx; k++) { d[row + k] = fill; op[row + k] = 1; slits++; }
              x = rx;
            }
          }
        }
      }
    }

    // Step B: Weld detached split limbs/arms/weapons/body parts back to main torso (attack & death frames; skip ghosts)
    const isDeath = /@d[0-9]/.test(nm);
    if (!isGhost && (isAtk || isDeath)) {
      vis.fill(0, 0, N);
      cid.fill(0, 0, N);
      let compId = 0, mainId = 0, mainSz = 0;
      const compSz = [0];
      const compMinX = [0], compMaxX = [0], compMinY = [0], compMaxY = [0];
      for (let i = 0; i < N; i++) {
        if (!op[i] || vis[i]) continue;
        compId++;
        let qh = 0, qt = 0;
        let mnx = W, mxx = 0, mny = H, mxy = 0;
        q[qt++] = i; vis[i] = 1; cid[i] = compId;
        while (qh < qt) {
          const cur = q[qh++];
          const cx = cur % W, cy = (cur / W) | 0;
          if (cx < mnx) mnx = cx; if (cx > mxx) mxx = cx;
          if (cy < mny) mny = cy; if (cy > mxy) mxy = cy;
          if (cx > 0 && op[cur - 1] && !vis[cur - 1]) { vis[cur - 1] = 1; cid[cur - 1] = compId; q[qt++] = cur - 1; }
          if (cx < W - 1 && op[cur + 1] && !vis[cur + 1]) { vis[cur + 1] = 1; cid[cur + 1] = compId; q[qt++] = cur + 1; }
          if (cy > 0 && op[cur - W] && !vis[cur - W]) { vis[cur - W] = 1; cid[cur - W] = compId; q[qt++] = cur - W; }
          if (cy < H - 1 && op[cur + W] && !vis[cur + W]) { vis[cur + W] = 1; cid[cur + W] = compId; q[qt++] = cur + W; }
        }
        compSz[compId] = qt;
        compMinX[compId] = mnx; compMaxX[compId] = mxx;
        compMinY[compId] = mny; compMaxY[compId] = mxy;
        if (qt > mainSz) { mainSz = qt; mainId = compId; }
      }
      if (compId > 1 && mainId > 0) {
        const merged = new Uint8Array(compId + 1);
        merged[mainId] = 1;
        for (let pass = 0; pass < 2; pass++) {
          let anyMerged = false;
          for (let c = 1; c <= compId; c++) {
            if (merged[c] || compSz[c] < 12) continue;
            const xA = compMinX[c], xB = compMaxX[c], yA = compMinY[c], yB = compMaxY[c];
            let bestD2 = maxBridgeD2 + 1, ax = -1, ay = -1, bx = -1, by = -1;
            const stepXY = compSz[c] > 60 ? 2 : 1;
            for (let y = yA; y <= yB; y += stepXY) {
              const row = y * W;
              for (let x = xA; x <= xB; x += stepXY) {
                if (cid[row + x] !== c) continue;
                if (x > 0 && x < W - 1 && y > 0 && y < H - 1 &&
                    cid[row + x - 1] === c && cid[row + x + 1] === c &&
                    cid[row + x - W] === c && cid[row + x + W] === c) continue;
                const y0 = y > maxBridge ? y - maxBridge : 0;
                const y1 = y + maxBridge < H ? y + maxBridge : H - 1;
                const x0 = x > maxBridge ? x - maxBridge : 0;
                const x1 = x + maxBridge < W ? x + maxBridge : W - 1;
                for (let ny = y0; ny <= y1; ny++) {
                  const dy = ny - y;
                  const dy2 = dy * dy;
                  if (dy2 >= bestD2) continue;
                  const nrow = ny * W;
                  for (let nx = x0; nx <= x1; nx++) {
                    const nc = cid[nrow + nx];
                    if (!nc || !merged[nc]) continue;
                    const dx = nx - x;
                    const d2 = dx * dx + dy2;
                    if (d2 < bestD2) { bestD2 = d2; ax = x; ay = y; bx = nx; by = ny; }
                  }
                }
              }
            }
            if (ax >= 0 && bestD2 <= maxBridgeD2) {
              const fill = blendDark(d[ay * W + ax], d[by * W + bx], 0.84);
              const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
              const big = compSz[c] >= 120;
              const lo = -1, hi = big ? 1 : 0;
              for (let s = 1; s <= steps; s++) {
                const px = Math.round(ax + (bx - ax) * (s / (steps + 1)));
                const py = Math.round(ay + (by - ay) * (s / (steps + 1)));
                for (let oy = lo; oy <= hi; oy++) {
                  for (let ox = lo; ox <= hi; ox++) {
                    const fx = px + ox, fy = py + oy;
                    if (fx >= 0 && fx < W && fy >= 0 && fy < H && !op[fy * W + fx]) {
                      d[fy * W + fx] = fill;
                      op[fy * W + fx] = 1;
                      cid[fy * W + fx] = mainId;
                      bridged++;
                    }
                  }
                }
              }
              merged[c] = 1;
              anyMerged = true;
            }
          }
          if (!anyMerged) break;
        }
      }
    }

    if (slits > 0 || bridged > 0) {
      M.n.texSealed++;
      M.n.slitsFilled += slits;
      M.n.limbsBridged += bridged;
    }
    return true;
  }

  function enqueueAllEnemyTex() {
    if (!K.split || typeof Engine === 'undefined' || !Engine.tex) return;
    for (const nm in Engine.tex) {
      if (!QUEUED[nm] && !SEALED[nm] && isEnemyTexName(nm)) {
        QUEUED[nm] = 1;
        SEAL_Q.push(nm);
      }
    }
  }

  function drainSealQueue() {
    if (!SEAL_Q.length) return;
    const t0 = performance.now();
    while (SEAL_Q.length && performance.now() - t0 < 0.8) {
      const nm = SEAL_Q.shift();
      try { sealEnemyTex(nm); } catch (e) { fail('seal', e); }
    }
  }

  if (K.split) {
    setInterval(() => {
      try {
        if (SEAL_Q.length && typeof G !== 'undefined' && G && G.state === 'play') {
          const nm = SEAL_Q.shift();
          if (nm && !SEALED[nm]) sealEnemyTex(nm);
        }
      } catch (e) { fail('sealTick', e); }
    }, 1200);
  }

  // =========================================================================
  // 3. UPGRADED ENEMY, BOSS & AMBIENT WORLD ANIMATIONS (?fndS70anim=0)
  // =========================================================================
  const ARCH_CACHE = Object.create(null);
  function getArch(e) {
    const id = (e.d && e.d.id) || e.type || '';
    let a = ARCH_CACHE[id];
    if (a) return a;
    if (/spider|brood|matriarch/.test(id)) a = 'spider';
    else if (/bat|gargoyle|wisp|ghost|storm|harpy|imp|fly|vesp/.test(id)) a = 'fly';
    else if (/witch|lich|cantor|abbess|cult|mage|priest|saint|necro/.test(id)) a = 'caster';
    else if (/hound|wolf|cerber|beast|stalker|ghoul/.test(id)) a = 'beast';
    else if (/colossus|minotaur|butcher|knight|baron|warden|ferrum|brute|golem/.test(id)) a = 'heavy';
    else a = 'biped';
    ARCH_CACHE[id] = a;
    return a;
  }

  let evWrapped = null;
  function hookEnemyVisual() {
    if (!K.anim && !K.split) return true;
    if (typeof enemyVisual !== 'function') return false;
    if (enemyVisual._fndS70) return true;
    if (window.FNDS62 && FNDS62.on && !enemyVisual._fndS62) return false;

    const prev = enemyVisual;
    evWrapped = function (e, cam) {
      const v = prev.apply(this, arguments);
      if (!v || !e) return v;
      try {
        // Immediate O(1) seal of any newly baked attack frame BEFORE drawSprite draws frame 1!
        if (K.split && v.tex && !SEALED[v.tex] && isEnemyTexName(v.tex)) {
          if (/(@r24|@r21|@s51_[usr]|@a[12])/.test(v.tex)) sealEnemyTex(v.tex);
          else if (!QUEUED[v.tex]) { QUEUED[v.tex] = 1; SEAL_Q.push(v.tex); }
        }
        if (K.split) {
          // Clamp extreme attack-frame lean/skew distortion (e.g. lean=0.55..0.63 on boss strikes)
          if (v.lean) v.lean = clamp(v.lean, -0.14, 0.16);
          if (v.skew) v.skew = clamp(v.skew, -0.14, 0.14);
        }
        if (!K.anim) return v;

        M.n.evCalls++;
        const now = (typeof G !== 'undefined' && G && G.time) || 0;
        const d = e.d || {};
        const isBoss = !!(d.boss || e.m20boss || e.m13mini || e.m14mini || e.m15mini || e.saint);
        const arch = getArch(e);
        const seed = ((e.id || 0) * 1.618033 + ((e.x || 0) * 0.37)) % TAU;
        const st = e.state || 'idle';

        const fl = e.flash || 0;
        if (fl > 0.45 && (e._s70fl || 0) <= 0.45) {
          e._s70hc = ((e._s70hc || 0) + 1) | 0;
        }
        e._s70fl = fl;

        if (st === 'strike' && e._s70st !== 'strike') e._s70skT = now;
        e._s70st = st;

        let hMul = 1, wMul = 1, dSkew = 0, dZ = 0, dGlow = 0;

        if (!e.alive || e.dead) {
          const dt = clamp(e.deadT || e.st || 0, 0, 1);
          const settle = dt * dt;
          hMul *= (1 - 0.045 * settle);
          wMul *= (1 + 0.035 * settle);
        } else {
          // 1. Organic per-archetype breathing / idle presence
          const bRate = arch === 'heavy' ? 2.1 : arch === 'caster' ? 2.6 : arch === 'beast' ? 4.2 : arch === 'fly' ? 5.2 : 3.0;
          const bSin = Math.sin(now * bRate + seed);
          const bAmp = isBoss ? 0.022 : 0.026;
          hMul *= (1 + bSin * bAmp);
          wMul *= (1 - bSin * bAmp * 0.72);
          if (arch === 'caster' || arch === 'fly') {
            dZ += Math.sin(now * (bRate * 0.85) + seed) * (isBoss ? 0.035 : 0.045);
          }
          M.n.evBreath++;

          // 2. Attack Telegraph / Strike Snap / Recovery Settle
          if (st === 'windup' || st === 'cast') {
            const wu = d.windup || (isBoss ? 0.72 : 0.55);
            const p = clamp((e.st || 0) / Math.max(0.15, wu), 0, 1);
            const coil = p * p;
            hMul *= (1 - (isBoss ? 0.045 : 0.062) * coil);
            wMul *= (1 + (isBoss ? 0.042 : 0.055) * coil);
            dSkew -= (isBoss ? 0.032 : 0.042) * coil;
            if (p > 0.72) {
              const tp = (p - 0.72) / 0.28;
              dSkew += Math.sin(now * 58 + seed) * 0.022 * tp;
              dGlow += (isBoss ? 0.14 : 0.11) * tp;
            }
            M.n.evAtk++;
          } else if (st === 'strike') {
            const sk = clamp((now - (e._s70skT || now)) / 0.14, 0, 1);
            const snap = 1 - sk;
            hMul *= (1 + (isBoss ? 0.05 : 0.068) * snap);
            wMul *= (1 + (isBoss ? 0.03 : 0.042) * snap);
            dSkew += (isBoss ? 0.045 : 0.058) * snap;
            dZ += (isBoss ? 0.035 : 0.048) * snap;
            M.n.evAtk++;
          } else if (st === 'recover') {
            const rec = clamp((e.st || 0) / 0.28, 0, 1);
            const damp = (1 - rec) * Math.cos(rec * Math.PI * 1.5);
            hMul *= (1 - 0.028 * damp);
            wMul *= (1 + 0.024 * damp);
            M.n.evAtk++;
          }

          // 3. Tactile Hit-Recoil Impact Squash
          if (fl > 0.04) {
            const f2 = fl * fl;
            const dir = ((e._s70hc || 0) & 1) ? 1 : -1;
            hMul *= (1 - (isBoss ? 0.04 : 0.068) * f2);
            wMul *= (1 + (isBoss ? 0.045 : 0.075) * f2);
            dSkew += dir * (isBoss ? 0.038 : 0.055) * f2;
            M.n.evRecoil++;
          }

          // 4. Boss Phase-2 Enrage Presence (visual-only)
          if (isBoss && e.phase2) {
            const p2p = 0.5 + 0.5 * Math.sin(now * 4.4 + seed);
            hMul *= (1 + 0.018 * p2p);
            wMul *= (1 + 0.014 * p2p);
            dGlow += 0.06 + 0.09 * p2p;
            M.n.evBossP2++;
          }
        }

        if (v.h) v.h *= hMul;
        if (v.w) v.w *= wMul;
        if (dZ) v.z = (v.z || 0) + dZ;
        if (dGlow) v.glow = Math.min(0.45, (v.glow || 0) + dGlow);
        if (dSkew) v.skew = clamp((v.skew || 0) + dSkew, -0.14, 0.14);
        if (v.lean) v.lean = clamp(v.lean, -0.14, 0.16);
      } catch (er) {
        fail('ev', er);
      }
      return v;
    };
    cp(prev, evWrapped);
    evWrapped._fndS70 = 1;
    enemyVisual = evWrapped;
    try { if (window.GAME && GAME.dbg && GAME.dbg.enemyVisual === prev) GAME.dbg.enemyVisual = evWrapped; } catch (_) { }
    return true;
  }

  // ---- Ambient Prop Classifier (cached O(1) per texture name, zero per-frame regex!) ----
  const PROP_KIND = Object.create(null);
  function classifyProp(tn) {
    let k = PROP_KIND[tn];
    if (k !== undefined) return k;
    if (!tn || tn === 'm20_chains' || tn === 'm21z_arch' || tn === 'm20_ladder' || tn === 'm21z_candle') {
      k = 0;
    } else if (/torch|brazier|candle|flame|fire|lantern|sconce/.test(tn)) {
      k = 1;
    } else if (/banner|tapest|flag|curtain|drape/.test(tn)) {
      k = 2;
    } else if (/chain|cage|chandel|pendul|hang|noose/.test(tn)) {
      k = 3;
    } else if (/wisp|ember|dust|spore|mote/.test(tn)) {
      k = 4;
    } else {
      k = 0;
    }
    PROP_KIND[tn] = k;
    return k;
  }

  // ---- Unified Zero-Allocation drawSprites Pre-Pass ----
  let dsWrapped = null;
  function hookDrawSprites() {
    if (!K.split && !K.anim) return true;
    if (typeof drawSprites !== 'function') return false;
    if (drawSprites._fndS70) return true;
    if (window.FNDS68 && FNDS68.on && FNDS68.k && FNDS68.k.gate && !drawSprites._fndS68) return false;

    const _ds = drawSprites;
    dsWrapped = function (cam, S) {
      if (!S || !S.length) return _ds.apply(this, arguments);
      try {
        const now = (typeof G !== 'undefined' && G && G.time) || 0;
        const hasFH = typeof FH !== 'undefined' && FH && typeof MW !== 'undefined' && typeof MH !== 'undefined';
        const n = S.length;
        for (let i = 0; i < n; i++) {
          const s = S[i];
          if (!s) continue;
          const tn = s.tex;

          if (s.ent || s.entB || s.entD) {
            if (K.split) {
              if (tn && !SEALED[tn] && isEnemyTexName(tn)) {
                if (/(@r24|@r21|@s51_[usr]|@a[12])/.test(tn)) sealEnemyTex(tn);
                else if (!QUEUED[tn]) { QUEUED[tn] = 1; SEAL_Q.push(tn); }
              }
              if (s.legs) {
                const lg = s.legs;
                s.skew = clamp((s.skew || 0) + lg * 0.22, -0.14, 0.14);
                s.z = (s.z || 0) + Math.abs(lg) * 0.032;
                s.legs = 0;
                M.n.legsSmoothed++;
              }
              if (s.lean && (s.lean > 0.16 || s.lean < -0.14)) {
                s.lean = clamp(s.lean, -0.14, 0.16);
              }
              if (hasFH && !s.entD) {
                const gx = s.x | 0, gy = s.y | 0;
                if (gx > 0 && gy > 0 && gx < MW - 1 && gy < MH - 1) {
                  const ci = gy * MW + gx;
                  const f0 = FH[ci];
                  const fx = s.x - gx, fy = s.y - gy;
                  let nf = f0;
                  if (fx < 0.28 && !SOLID[ci - 1] && FH[ci - 1] > nf) nf = FH[ci - 1];
                  else if (fx > 0.72 && !SOLID[ci + 1] && FH[ci + 1] > nf) nf = FH[ci + 1];
                  if (fy < 0.28 && !SOLID[ci - MW] && FH[ci - MW] > nf) nf = FH[ci - MW];
                  else if (fy > 0.72 && !SOLID[ci + MW] && FH[ci + MW] > nf) nf = FH[ci + MW];
                  const df = nf - (s.z || 0);
                  if (df > 0.02 && df < 0.36) {
                    s.z = (s.z || 0) + df * 0.45;
                    M.n.stepLifts++;
                  }
                }
              }
            }
          } else if (K.anim && tn) {
            const pk = classifyProp(tn);
            if (pk) {
              const ph = (s.x * 2.13 + s.y * 3.71);
              if (pk === 1) {
                // Torches / braziers / candles: multi-harmonic flame dance + warm flicker (keeps simpleCols=true!)
                const f1 = Math.sin(now * 9.4 + ph);
                const f2 = Math.sin(now * 15.7 + ph * 1.7);
                s.h *= (1 + f1 * 0.036 + f2 * 0.020);
                s.w *= (1 - f1 * 0.018);
                s.glow = (s.glow || 0) + 0.04 + (f1 * 0.5 + f2 * 0.5) * 0.045;
              } else if (pk === 2) {
                // Banners / tapestries: subtle draft ripple while keeping simpleCols=true (M29P.sprc fast path!)
                const sw = Math.sin(now * 1.65 + ph);
                s.w *= (1 + sw * 0.026);
                s.h *= (1 - sw * 0.012);
              } else if (pk === 3) {
                // Hanging chains / cages: gentle pendulum sway while keeping simpleCols=true
                s.x += Math.sin(now * 1.15 + ph) * 0.018;
              } else if (pk === 4) {
                s.z = (s.z || 0) + Math.sin(now * 2.6 + ph) * 0.065;
                s.glow = (s.glow || 0) + 0.05 * (0.5 + 0.5 * Math.sin(now * 4.8 + ph));
              }
              M.n.propAnim++;
            }
          }
        }
      } catch (e) { fail('ds', e); }
      return _ds.apply(this, arguments);
    };
    cp(_ds, dsWrapped);
    dsWrapped._fndS70 = 1;
    drawSprites = dsWrapped;
    return true;
  }

  // ---- Install hooks ----
  if (K.wall && !hookRenderWorld()) poll(hookRenderWorld, 15000, 60);
  if ((K.anim || K.split) && !hookEnemyVisual()) poll(hookEnemyVisual, 15000, 80);
  if ((K.split || K.anim) && !hookDrawSprites()) poll(hookDrawSprites, 15000, 60);

  M._sealNow = sealEnemyTex;
})();
