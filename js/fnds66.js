'use strict';
// ===== fndS66a: Modern Gothic Stone Texture Polish (Stages 2-10) + Crossbow & Upgrade Progression Clarity =====
// Part A (?fndS66tex=0): Load-time-baked gothic stonework polish for flat/low-detail wall, floor, and ceiling
//   textures across Stages 2-10 (skips Stage 1 benchmark, cue/secret walls, carpets/grass/lava).
//   Zero per-frame FPS cost (WeakSet deduplication on tex.d), zero Math.random(), exact same color palette & style.
// Part B (?fndS66prog=0): Guarantees Stage 3 Crossbow & Stage 6 Tier II milestones are never missed by Stage 5,
//   adds a clean Armory Milestone Strip + purpose badges on the pick screen, nearby Weapon Cache HUD cue, and
//   Chapel Altar clarity for Crossbow. Weapon unlocks stay at Stages 3 and 6; weapons/shields/swings untouched.
// Master kill switch: ?fndS66=0.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS66');
  const texOn = !off && !z('fndS66tex');
  const progOn = !off && !z('fndS66prog');

  const M = window.FNDS66 = {
    v: 'fndS66b',
    on: !off,
    k: { tex: texOn, prog: progOn },
    stats: {
      wallsEnhanced: 0,
      floorsEnhanced: 0,
      ceilsEnhanced: 0,
      variantsEnhanced: 0,
      xbowGuaranteed: 0,
      tier2Guaranteed: 0,
      cacheGuided: 0,
      milestonesShown: 0,
      pickDrawn: 0,
      altarClarified: 0,
    },
    enhancedNames: [],
    err: [],
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    k: Object.assign({}, M.k),
    stats: Object.assign({}, M.stats),
    enhancedCount: M.enhancedNames.length,
    err: M.err.slice(),
  });
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };

  function cp(src, dst) {
    if (!src || !dst) return dst;
    const keys = Object.keys(src);
    for (let i = 0; i < keys.length; i++) dst[keys[i]] = src[keys[i]];
    return dst;
  }

  function poll(fn, ms, step) {
    const t0 = Date.now();
    const id = setInterval(() => {
      try {
        if (fn() || Date.now() - t0 > (ms || 15000)) clearInterval(id);
      } catch (e) {
        fail('poll', e);
        clearInterval(id);
      }
    }, step || 80);
  }

  // Deterministic integer hash -> [0, 1) (zero Math.random())
  function h01(x, y, s) {
    let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  }

  function cl255(v) { return v < 0 ? 0 : v > 255 ? 255 : (v | 0); }

  function curStage() {
    if (typeof RUN !== 'undefined' && RUN && RUN.on) return RUN.stage | 0;
    return 0;
  }

  // ============================================================================
  // PART A: LOAD-TIME GOTHIC STONE TEXTURE POLISH (?fndS66tex=0)
  // ============================================================================
  if (texOn) (function () {
    const DONE = new WeakSet();
    const CUE_KEYS = [
      't_cracked', 't_cryptcrack', 'o_crack', 'k_crack', 'b_crack', 'h_crack', 'r_crack', 'l_crack', 'v_crack',
      't_gate', 't_sarc', 't_door', 't_bossdoor',
      't_cryptfalse', 'o_wallfalse', 'k_false', 'b_false', 'h_false', 'r_false', 'l_false', 'v_false'
    ];
    const CUE_WT = { 6: 1, 7: 1, 8: 1, 12: 1 };

    function measure(tex) {
      if (!tex || !tex.d || !tex.w || !tex.h) return null;
      const d = tex.d, w = tex.w, h = tex.h;
      if (!(d instanceof Uint32Array) || d.length < w * h) return null;
      let sr = 0, sg = 0, sb = 0, sL = 0, sL2 = 0, sSat = 0, sGrad = 0, cnt = 0, alphaLow = 0;
      const step = (w * h > 4096) ? 2 : 1;
      for (let y = 0; y < h; y += step) {
        const row = y * w;
        for (let x = 0; x < w; x += step) {
          const q = d[row + x];
          const a = q >>> 24;
          if (a < 235) { alphaLow++; continue; }
          const r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
          const sat = mx > 0 ? (mx - mn) / mx : 0;
          sr += r; sg += g; sb += b; sL += lum; sL2 += lum * lum; sSat += sat; cnt++;
          if (x + step < w && y + step < h) {
            const qr = d[row + x + step], qd = d[(y + step) * w + x];
            const lr = 0.299 * (qr & 255) + 0.587 * ((qr >> 8) & 255) + 0.114 * ((qr >> 16) & 255);
            const ld = 0.299 * (qd & 255) + 0.587 * ((qd >> 8) & 255) + 0.114 * ((qd >> 16) & 255);
            sGrad += Math.abs(lum - lr) + Math.abs(lum - ld);
          }
        }
      }
      if (cnt < 64 || alphaLow > cnt * 0.08) return null;
      const mL = sL / cnt;
      const std = Math.sqrt(Math.max(0, sL2 / cnt - mL * mL));
      return {
        mr: sr / cnt, mg: sg / cnt, mb: sb / cnt,
        lum: mL, std, sat: sSat / cnt, grad: sGrad / cnt
      };
    }

    function applyWallCraft(tex, st, seed) {
      const d = tex.d, w = tex.w, h = tex.h;
      // Skip already-rich high-contrast carved art
      if (st.std >= 46 && st.grad >= 46) return false;
      // Adaptive strength: flat stone slabs get full craft, medium stone gets refined bevel + grain
      const flat = (st.std < 24 || st.grad < 28) ? 1.0 : (st.std < 38 || st.grad < 42) ? 0.75 : 0.48;
      // Hue-preserving highlight vector (keeps exact palette!)
      const mMax = Math.max(12, st.mr, st.mg, st.mb);
      const hr = st.mr / mMax, hg = st.mg / mMax, hb = st.mb / mMax;
      // Dark obsidian/crypt stones get a clean additive catch-light so bevels read sharply in torchlight
      const darkBoost = st.lum < 48 ? (1.0 + (48 - st.lum) / 48 * 1.15) : 1.0;

      const courseH = 16;
      const isStd64 = (w === 64 && h === 64);

      for (let y = 0; y < h; y++) {
        const row = y * w;
        const cIdx = (y / courseH) | 0;
        const ly = y - cIdx * courseH;
        const off = (cIdx & 1) ? 16 : 0;
        const blkW = (cIdx % 3 === 1) ? 24 : 32;

        const isCornice = isStd64 && y < 4;
        const isPlinth = isStd64 && y >= h - 5;

        for (let x = 0; x < w; x++) {
          const i = row + x;
          const q = d[i];
          const a = q >>> 24;
          if (a < 235) continue;
          let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;

          const sx = (x + off) % w;
          const bIdx = (sx / blkW) | 0;
          const lx = sx - bIdx * blkW;

          // Deterministic per-block tonal shift (hand-cut ashlar variation, luminance-balanced)
          const bTone = (h01(bIdx + cIdx * 7, cIdx, seed) - 0.46) * 0.28 * flat;
          // Fine mineral grain & micro-chisel facets
          const grain = (h01(x, y, seed + 31) - 0.48) * 0.18 * flat;
          // Subtle vertical weathering / moisture streak
          const streak = (h01(x >> 1, y >> 3, seed + 73) - 0.5) * 0.10 * flat;
          // Micro-pitting & chisel sparkle
          const pitR = h01(x, y, seed + 137);
          const pit = pitR < 0.045 ? (-0.28 * flat) : pitR > 0.955 ? (0.20 * flat) : 0;

          // Slight interior lift (+0.07*flat) balances recessed dark mortar so average brightness stays identical
          let mul = 1.0 + 0.07 * flat + bTone + grain + streak + pit;
          let lift = 0;

          if (isCornice) {
            if (y === 0) { mul *= 1.0 + 0.24 * flat; lift += 12 * flat * darkBoost; }
            else if (y === 1) { mul *= 1.0 + 0.12 * flat; lift += 5 * flat * darkBoost; }
            else if (y === 2) { mul *= 1.0 - 0.26 * flat; }
            else if (y === 3) { mul *= 1.0 - 0.42 * flat; }
            if ((x & 7) < 4 && y === 1) { mul *= 1.0 + 0.18 * flat; lift += 7 * flat * darkBoost; }
          } else if (isPlinth) {
            if (y === h - 5) { mul *= 1.0 + 0.34 * flat; lift += 15 * flat * darkBoost; }
            else if (y === h - 4) { mul *= 1.0 + 0.12 * flat; lift += 5 * flat * darkBoost; }
            else if (y === h - 1) { mul *= 1.0 - 0.38 * flat; }
            else { mul *= 1.0 - 0.08 * flat; }
          } else {
            const isHMortar = (ly === 0);
            const isVMortar = (lx === 0);
            if (isHMortar || isVMortar) {
              mul *= (1.0 - 0.52 * flat);
            } else if (ly === 1) {
              // Crisp top chisel bevel catch-light along every stone course
              mul *= (1.0 + 0.36 * flat);
              lift += 17 * flat * darkBoost;
            } else if (lx === 1 && ly > 1 && ly < courseH - 1) {
              // Left-edge chisel highlight
              mul *= (1.0 + 0.24 * flat);
              lift += 11 * flat * darkBoost;
            } else if (ly === courseH - 1) {
              // Lower-edge ambient occlusion lip above next mortar joint
              mul *= (1.0 - 0.28 * flat);
            } else if (lx === blkW - 1) {
              // Right-edge shadow chamfer
              mul *= (1.0 - 0.22 * flat);
            } else if (ly === 2) {
              // Soft secondary bevel roll-off
              mul *= (1.0 + 0.12 * flat);
              lift += 5 * flat * darkBoost;
            } else if (ly === 4 || ly === courseH - 4) {
              // Subtle dressed-stone chisel margin line
              mul *= (1.0 - 0.06 * flat);
            }
          }

          r = cl255(Math.round(r * mul + lift * hr));
          g = cl255(Math.round(g * mul + lift * hg));
          b = cl255(Math.round(b * mul + lift * hb));
          d[i] = (a << 24) | (b << 16) | (g << 8) | r;
        }
      }
      return true;
    }

    function applyFloorCraft(tex, st, seed) {
      const d = tex.d, w = tex.w, h = tex.h;
      // Skip carpets (vivid red/purple stripes), grass, and already-detailed floors
      if (st.sat > 0.85 && (st.mr > 160 || st.mb > 130)) return false;
      if (st.mg > st.mr * 1.35 && st.mg > st.mb * 1.35) return false;
      if (st.std >= 52 && st.grad >= 64) return false;

      const flat = (st.std < 28 || st.grad < 32) ? 0.95 : 0.62;
      const mMax = Math.max(12, st.mr, st.mg, st.mb);
      const hr = st.mr / mMax, hg = st.mg / mMax, hb = st.mb / mMax;
      const darkBoost = st.lum < 45 ? 1.35 : 1.0;
      const tile = 32;

      for (let y = 0; y < h; y++) {
        const row = y * w;
        const ty = (y / tile) | 0, ly = y - ty * tile;
        for (let x = 0; x < w; x++) {
          const i = row + x;
          const q = d[i];
          const a = q >>> 24;
          if (a < 235) continue;
          let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;

          const tx = (x / tile) | 0, lx = x - tx * tile;
          const tTone = (h01(tx, ty, seed + 19) - 0.5) * 0.14 * flat;
          const grain = (h01(x, y, seed + 53) - 0.5) * 0.11 * flat;
          let mul = 1.0 + tTone + grain;
          let lift = 0;

          const edgeMin = Math.min(lx, ly, tile - 1 - lx, tile - 1 - ly);
          if (edgeMin === 0) {
            mul *= (1.0 - 0.38 * flat);
          } else if (lx === 1 || ly === 1) {
            mul *= (1.0 + 0.20 * flat);
            lift += 7 * flat * darkBoost;
          } else if (lx === tile - 2 || ly === tile - 2) {
            mul *= (1.0 - 0.16 * flat);
          } else if (edgeMin === 4 && lx >= 4 && lx <= tile - 5 && ly >= 4 && ly <= tile - 5) {
            // Subtle engraved gothic inner flagstone border
            mul *= (1.0 - 0.11 * flat);
          } else if (edgeMin === 5 && (lx === 5 || ly === 5)) {
            mul *= (1.0 + 0.08 * flat);
            lift += 3 * flat * darkBoost;
          }

          r = cl255(r * mul + lift * hr);
          g = cl255(g * mul + lift * hg);
          b = cl255(b * mul + lift * hb);
          d[i] = (a << 24) | (b << 16) | (g << 8) | r;
        }
      }
      return true;
    }

    function applyCeilCraft(tex, st, seed) {
      const d = tex.d, w = tex.w, h = tex.h;
      if (st.std >= 34 && st.grad >= 30) return false;
      const flat = (st.std < 16 || st.grad < 16) ? 1.0 : 0.65;
      const mMax = Math.max(10, st.mr, st.mg, st.mb);
      const hr = st.mr / mMax, hg = st.mg / mMax, hb = st.mb / mMax;
      const darkBoost = st.lum < 25 ? 1.6 : 1.0;

      for (let y = 0; y < h; y++) {
        const row = y * w;
        const ly = y & 31;
        for (let x = 0; x < w; x++) {
          const i = row + x;
          const q = d[i];
          const a = q >>> 24;
          if (a < 235) continue;
          let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;

          const lx = x & 31;
          const grain = (h01(x, y, seed + 97) - 0.5) * 0.10 * flat;
          let mul = 1.0 + grain;
          let lift = 0;

          // Ribbed gothic vault coffering (32x32 bays with dark stone ribs + bevel edge)
          const rib = (lx < 3 || ly < 3 || lx > 29 || ly > 29);
          const ribEdge = (lx === 3 || ly === 3 || lx === 29 || ly === 29);
          const diag = Math.abs(lx - ly) <= 1 || Math.abs(lx + ly - 31) <= 1;
          if (rib) {
            mul *= (1.0 - 0.30 * flat);
          } else if (ribEdge) {
            mul *= (1.0 + 0.24 * flat);
            lift += 6 * flat * darkBoost;
          } else if (diag) {
            mul *= (1.0 + 0.14 * flat);
            lift += 4 * flat * darkBoost;
          } else {
            mul *= (1.0 - 0.06 * flat);
          }

          r = cl255(r * mul + lift * hr);
          g = cl255(g * mul + lift * hg);
          b = cl255(b * mul + lift * hb);
          d[i] = (a << 24) | (b << 16) | (g << 8) | r;
        }
      }
      return true;
    }

    function enhanceOne(tex, kind, seed, tag) {
      if (!tex || !tex.d || DONE.has(tex.d)) return false;
      const st = measure(tex);
      if (!st) return false;
      let ok = false;
      if (kind === 'wall') ok = applyWallCraft(tex, st, seed);
      else if (kind === 'floor') ok = applyFloorCraft(tex, st, seed);
      else if (kind === 'ceil') ok = applyCeilCraft(tex, st, seed);
      DONE.add(tex.d);
      if (ok) {
        if (kind === 'wall') M.stats.wallsEnhanced++;
        else if (kind === 'floor') M.stats.floorsEnhanced++;
        else if (kind === 'ceil') M.stats.ceilsEnhanced++;
        if (M.enhancedNames.length < 120) M.enhancedNames.push(tag);
      }
      return ok;
    }

    let lastL = null, lastWD = null, lastFT = null, lastCT = null, deferTimer = 0;

    function runStagePolish(isDeferred) {
      try {
        if (typeof LEVEL === 'undefined' || !LEVEL) return;
        if (typeof RUN !== 'undefined' && RUN && RUN.hub) return;
        const stg = curStage();
        // Stage 1 is the visual benchmark — keep untouched
        if (stg <= 1) return;

        const Tmap = (typeof Engine !== 'undefined' && Engine.tex) ? Engine.tex : null;
        const cueSet = new Set();
        if (Tmap) {
          for (let i = 0; i < CUE_KEYS.length; i++) {
            const tx = Tmap[CUE_KEYS[i]];
            if (tx && tx.d) cueSet.add(tx.d);
          }
        }
        const seedBase = stg * 977 + 13;

        if (typeof WALLDEFS !== 'undefined' && WALLDEFS) {
          for (let i = 0; i < WALLDEFS.length; i++) {
            if (CUE_WT[i]) continue;
            const wd = WALLDEFS[i];
            const tex = wd && (wd.base || wd.tex);
            if (!tex || !tex.d || cueSet.has(tex.d)) continue;
            enhanceOne(tex, 'wall', seedBase + i * 17, 'S' + stg + ':W' + i);
          }
        }
        if (typeof FLOORTEX !== 'undefined' && FLOORTEX) {
          for (let i = 0; i < FLOORTEX.length; i++) {
            const tex = FLOORTEX[i];
            if (!tex || !tex.d) continue;
            enhanceOne(tex, 'floor', seedBase + 200 + i * 23, 'S' + stg + ':F' + i);
          }
        }
        if (typeof CEILTEX !== 'undefined' && CEILTEX) {
          for (let i = 0; i < CEILTEX.length; i++) {
            const tex = CEILTEX[i];
            if (!tex || !tex.d) continue;
            enhanceOne(tex, 'ceil', seedBase + 400 + i * 29, 'S' + stg + ':C' + i);
          }
        }
        // Also polish any unique M34V / F34 variant buffers (deduplicated via DONE WeakSet)
        if (typeof M34V !== 'undefined' && M34V) {
          if (M34V.w) {
            const keys = Object.keys(M34V.w);
            for (let k = 0; k < keys.length; k++) {
              const wd = M34V.w[keys[k]];
              const tex = wd && (wd.base || wd.tex || wd);
              if (!tex || !tex.d || cueSet.has(tex.d)) continue;
              if (enhanceOne(tex, 'wall', seedBase + 600 + (k & 31) * 13, 'S' + stg + ':VW')) {
                M.stats.variantsEnhanced++;
              }
            }
          }
          if (M34V.f) {
            const keys = Object.keys(M34V.f);
            for (let k = 0; k < keys.length; k++) {
              const tex = M34V.f[keys[k]];
              if (!tex || !tex.d) continue;
              if (enhanceOne(tex, 'floor', seedBase + 800 + (k & 31) * 11, 'S' + stg + ':VF')) {
                M.stats.variantsEnhanced++;
              }
            }
          }
        }
        if (typeof F34 !== 'undefined' && F34 && F34.length) {
          for (let i = 0; i < F34.length; i++) {
            const tex = F34[i];
            if (!tex || !tex.d) continue;
            if (enhanceOne(tex, 'floor', seedBase + 900 + (i & 31) * 7, 'S' + stg + ':F34')) {
              M.stats.variantsEnhanced++;
            }
          }
        }
      } catch (e) {
        fail(isDeferred ? 'texDefer' : 'texRun', e);
      }
    }

    function checkStageChange() {
      if (typeof LEVEL === 'undefined' || !LEVEL) return;
      const wd = typeof WALLDEFS !== 'undefined' ? WALLDEFS : null;
      const ft = typeof FLOORTEX !== 'undefined' ? FLOORTEX : null;
      const ct = typeof CEILTEX !== 'undefined' ? CEILTEX : null;
      if (LEVEL === lastL && wd === lastWD && ft === lastFT && ct === lastCT) return;
      lastL = LEVEL; lastWD = wd; lastFT = ft; lastCT = ct;
      runStagePolish(false);
      if (deferTimer) clearTimeout(deferTimer);
      deferTimer = setTimeout(() => { deferTimer = 0; runStagePolish(true); }, 140);
    }

    poll(() => {
      if (typeof update !== 'function') return false;
      if (update._fndS66tex) return true;
      const _u = update;
      const wrapped = function () {
        checkStageChange();
        return _u.apply(this, arguments);
      };
      cp(_u, wrapped);
      wrapped._fndS66tex = 1;
      update = wrapped;
      checkStageChange();
      return true;
    }, 15000, 60);
  })();

  // ============================================================================
  // PART B: CROSSBOW & UPGRADE PROGRESSION CLARITY (?fndS66prog=0)
  // ============================================================================
  if (progOn) (function () {
    const hasXbow = () => !!(typeof P !== 'undefined' && P && P.wpn && P.wpn.ranged === 'crossbow');
    const xbowTier = () => hasXbow() ? ((P.wpn.xbt | 0) || 1) : 0;
    const isSkipMode = () => !!(typeof RUN !== 'undefined' && RUN && ((RUN.cfg && RUN.cfg.abyss) || RUN.won || (window.M12 && M12.D && M12.D.on && M12.D.orig)));

    function findUpg(id) {
      if (typeof UPG === 'undefined' || !UPG) return null;
      for (let i = 0; i < UPG.length; i++) if (UPG[i] && UPG[i].id === id) return UPG[i];
      return null;
    }

    function canOffer(u) {
      if (!u) return false;
      try {
        if (typeof u.ok === 'function' && !u.ok()) return false;
        if (typeof isUnlocked === 'function' && !isUnlocked(u.id)) return false;
        return true;
      } catch (e) { return false; }
    }

    function placeCard(out, card) {
      if (!out || !card || out.includes(card)) return false;
      if (out.length < 3) { out.push(card); return true; }
      // Prefer replacing a non-legendary weapon slot first, then a common relic, then a rare relic
      let idx = -1;
      for (let i = out.length - 1; i >= 0; i--) {
        const u = out[i];
        if (u && u.kind === 'WEAPON' && u.r !== 'legendary' && u.id !== 'xbow2' && u.id !== 'xbow3') { idx = i; break; }
      }
      if (idx < 0) {
        for (let i = out.length - 1; i >= 0; i--) {
          const u = out[i];
          if (u && u.kind === 'RELIC' && u.r === 'common') { idx = i; break; }
        }
      }
      if (idx < 0) {
        for (let i = out.length - 1; i >= 0; i--) {
          const u = out[i];
          if (u && u.kind === 'RELIC' && u.r !== 'legendary' && !(u.syn && u.syn.has && u.syn.has())) { idx = i; break; }
        }
      }
      if (idx < 0) idx = out.length - 1;
      out[idx] = card;
      return true;
    }

    // 1. Boss pick screen pacing: guarantee Stage 3 Crossbow & Stage 6 Tier II milestones
    poll(() => {
      if (typeof rollChoices !== 'function') return false;
      if (rollChoices._fndS66prog) return true;
      const _rc = rollChoices;
      const wrapped = function (mini) {
        const out = _rc.apply(this, arguments);
        try {
          if (mini || !Array.isArray(out) || !out.length || typeof RUN === 'undefined' || !RUN || !RUN.on || isSkipMode()) return out;
          const stg = RUN.stage | 0;
          // Stage 3 milestone (clearing Stage 2 into Stage 3, or Stage 3+ if still missing Crossbow!)
          if (stg >= 2 && !hasXbow()) {
            const xb = findUpg('crossbow');
            if (canOffer(xb) && !out.includes(xb)) {
              if (placeCard(out, xb)) M.stats.xbowGuaranteed++;
            }
          }
          // Stage 6 milestone (clearing Stage 5 into Stage 6, or Stage 6 into Stage 7): guarantee Hellforge Arbalest (Crossbow II)
          if ((stg === 5 || stg === 6) && hasXbow() && xbowTier() < 2) {
            const xb2 = findUpg('xbow2');
            if (canOffer(xb2) && !out.includes(xb2)) {
              if (placeCard(out, xb2)) M.stats.tier2Guaranteed++;
            }
          }
        } catch (e) { fail('rollChoices', e); }
        return out;
      };
      cp(_rc, wrapped);
      wrapped._fndS66prog = 1;
      rollChoices = wrapped;
      try { if (window.GAME && GAME.rogue) GAME.rogue.rollChoices = rollChoices; } catch (e) { }
      return true;
    }, 15000, 100);

    // 2. Stage 3+ Weapon Cache guarantee + nearby cache HUD cue + Stage 3/6 milestone toast
    let lastMilestoneKey = '';
    let nearCacheDist = 0;

    function scanMilestoneAndCache() {
      nearCacheDist = 0;
      if (typeof G === 'undefined' || !G || G.state !== 'play' || G.paused) return;
      if (typeof RUN === 'undefined' || !RUN || !RUN.on || RUN.hub || isSkipMode()) return;
      const stg = RUN.stage | 0;

      // One-time-per-run Stage 3 & Stage 6 milestone guidance
      const mk = (RUN.seed | 0) + ':' + stg;
      if (mk !== lastMilestoneKey) {
        lastMilestoneKey = mk;
        if (stg === 3 && !hasXbow() && typeof toast === 'function') {
          toast('STAGE 3 ARMORY MILESTONE', 'Gothic Crossbow unlocked — check Weapon Caches & Boss Spoils!', '#ffd868', 4.2);
          M.stats.milestonesShown++;
        } else if (stg === 6 && hasXbow() && xbowTier() < 2 && typeof toast === 'function') {
          toast('STAGE 6 ARMORY MILESTONE', 'Tier II Arms & Hellforge Arbalest now appear in Boss Spoils!', '#ffb868', 4.2);
          M.stats.milestonesShown++;
        }
      }

      // Pre-assign Stage 3+ weapon cache to Crossbow if player doesn't own it yet, and track nearby cache distance
      if (G.pickups && typeof P !== 'undefined' && P) {
        let bestD = 99;
        const xb = (stg >= 3 && !hasXbow()) ? findUpg('crossbow') : null;
        const xbOk = xb && canOffer(xb);
        for (let i = 0; i < G.pickups.length; i++) {
          const p = G.pickups[i];
          if (!p || p.taken || p.type !== 'cache') continue;
          if (xbOk && !p._s66xb) {
            p.m45u = xb;
            p._s66xb = 1;
            M.stats.cacheGuided++;
          }
          const d = Math.hypot(p.x - P.x, p.y - P.y);
          if (d < bestD) bestD = d;
        }
        // Only show distant cue between 3.2 and 10 tiles (m45 shows its own stat panel within 3 tiles)
        if (bestD > 3.2 && bestD < 10.0) nearCacheDist = bestD;
      }
    }

    poll(() => {
      if (typeof update !== 'function' || typeof drawHUD !== 'function') return false;
      if (!update._fndS66prog) {
        const _u = update;
        const wu = function () {
          const r = _u.apply(this, arguments);
          try { scanMilestoneAndCache(); } catch (e) { fail('scan', e); }
          return r;
        };
        cp(_u, wu);
        wu._fndS66prog = 1;
        update = wu;
      }
      if (!drawHUD._fndS66prog) {
        const _dh = drawHUD;
        const wh = function (ctx) {
          const r = _dh.apply(this, arguments);
          try {
            if (nearCacheDist > 0 && typeof G !== 'undefined' && G.state === 'play' && !G.paused && typeof text === 'function') {
              const lbl = (!hasXbow() && curStage() >= 3)
                ? 'CROSSBOW CACHE NEARBY (' + Math.round(nearCacheDist) + 'm)'
                : 'WEAPON CACHE NEARBY (' + Math.round(nearCacheDist) + 'm)';
              const bw = lbl.length * 6 + 14;
              const bx = Math.round(W / 2 - bw / 2);
              const by = H - 46;
              ctx.fillStyle = 'rgba(10,4,18,0.82)';
              ctx.fillRect(bx, by, bw, 12);
              ctx.fillStyle = '#f0c040';
              ctx.fillRect(bx, by, bw, 1);
              ctx.fillRect(bx, by + 11, bw, 1);
              text(ctx, lbl, W / 2, by + 2, '#ffe088', 'center', 0.75);
            }
          } catch (e) { fail('hud', e); }
          return r;
        };
        cp(_dh, wh);
        wh._fndS66prog = 1;
        drawHUD = wh;
      }
      return true;
    }, 15000, 90);

    // 3. Pick Screen Upgrade Clarity: Armory Milestone Strip + Card Purpose Pills
    const XBOW_SYN = { silverbolts: 1, repeater: 1, m13split: 1 };

    function cardTag(u) {
      if (!u) return null;
      const stg = curStage();
      if (u.id === 'crossbow') return { t: stg >= 2 ? 'STAGE 3 UNLOCK' : 'RANGED', bg: '#5a3808', fg: '#ffe078' };
      if (u.id === 'sidearm') return { t: 'RANGED', bg: '#4a2e10', fg: '#ffd080' };
      if (u.id === 'xbow2') return { t: 'STAGE 6 TIER II', bg: '#682408', fg: '#ffb860' };
      if (u.id === 'xbow3') return { t: 'TIER III', bg: '#5c4608', fg: '#fff098' };
      if ((u.syn && u.syn.has && u.syn.has()) || (XBOW_SYN[u.id] && hasXbow())) {
        return { t: 'SYNERGY', bg: '#5a4408', fg: '#ffe868' };
      }
      if (u.kind === 'WEAPON') {
        if (u.slot === 'shield' || /shield/i.test(u.id || '')) return { t: 'SHIELD', bg: '#1e3a58', fg: '#90d8ff' };
        if (/whip|censer|scourge/i.test(u.id || '')) return { t: 'WHIP', bg: '#4e1a32', fg: '#ff98b8' };
        if (/xbow|crossbow/i.test(u.id || '')) return { t: 'RANGED', bg: '#4a2e10', fg: '#ffd080' };
        return { t: 'MELEE', bg: '#4a1c18', fg: '#ffaa78' };
      }
      const d = String(u.desc || '').toLowerCase();
      if (/heal|health|max hp|vial|life|leech|regen|survive/.test(d)) return { t: 'SURVIVAL', bg: '#163c2c', fg: '#80ffb8' };
      if (/mana|cooldown|roll|dodge|speed|move|haste/.test(d)) return { t: 'MOBILITY', bg: '#1c2c4e', fg: '#90c8ff' };
      if (/block|parry|armor|ward|shield|poise|damage taken/.test(d)) return { t: 'DEFENSE', bg: '#262e4a', fg: '#a8d0ff' };
      if (/damage|crit|bleed|burn|bolt|pierce|execute|smite/.test(d)) return { t: 'DAMAGE', bg: '#4a1820', fg: '#ff9098' };
      return { t: 'BOON', bg: '#2e1c42', fg: '#d8b8ff' };
    }

    poll(() => {
      if (typeof drawPick !== 'function') return false;
      if (drawPick._fndS66prog) return true;
      const _dp = drawPick;
      const wrapped = function (ctx) {
        // fndS66b: lift the "STAGE N CLEARED" heading (y=8 -> y=1) on boss pick screens so the milestone strip
        // can sit cleanly below it and above the fndS49 grade ribbon (which starts at y=30).
        let r;
        const lift = typeof RUN !== 'undefined' && RUN && !RUN.mini && typeof text === 'function';
        if (lift) {
          const _tx = text;
          text = function (c, str, x, y) {
            if (y === 8 && typeof str === 'string' && /^STAGE \d+ CLEARED *$/.test(str)) arguments[3] = 1;
            return _tx.apply(this, arguments);
          };
          cp(_tx, text);
          try { r = _dp.apply(this, arguments); } finally { text = _tx; }
        } else {
          r = _dp.apply(this, arguments);
        }
        try {
          if (typeof RUN === 'undefined' || !RUN || RUN.pickT < 0.35 || !RUN.choices || !RUN.cards) return r;
          const stg = RUN.stage | 0;
          // fndS66b: Armory Milestone Strip at y=19..27: below the lifted heading (ends ~y=15) and above the grade ribbon (y=30)
          if (!RUN.mini && typeof text === 'function') {
            const nextS = stg + 1;
            const s3On = nextS >= 3 || hasXbow();
            const s6On = nextS >= 6 || xbowTier() >= 2;
            const xbLabel = hasXbow() ? ('XBOW ' + (xbowTier() === 3 ? 'III' : xbowTier() === 2 ? 'II' : 'I')) : 'FLINTLOCK';
            const strip = 'S1-2 BASE  >  S3 CROSSBOW' + (s3On ? '*' : '') + '  >  S6 TIER II' + (s6On ? '*' : '') + '   |   RANGED: ' + xbLabel;
            const sw = Math.min(W - 8, strip.length * 6 + 10);
            const sx = Math.round(W / 2 - sw / 2);
            ctx.fillStyle = 'rgba(14,4,22,0.90)';
            ctx.fillRect(sx, 19, sw, 8);
            ctx.fillStyle = 'rgba(240,192,64,0.55)';
            ctx.fillRect(sx, 19, sw, 1);
            text(ctx, strip, W / 2, 20, s3On ? '#ffe088' : '#c8b0e0', 'center', 0.66);
          }
          // Purpose pill in upper-right of each card (clear of card number on left and centered icon)
          for (let i = 0; i < RUN.choices.length && i < RUN.cards.length; i++) {
            const u = RUN.choices[i], rect = RUN.cards[i];
            if (!u || !rect) continue;
            const tag = cardTag(u);
            if (!tag) continue;
            const pw = tag.t.length * 5 + 6;
            const px = rect[0] + rect[2] - pw - 3;
            const py = rect[1] + 14;
            ctx.fillStyle = tag.bg;
            ctx.fillRect(px, py, pw, 9);
            ctx.fillStyle = tag.fg;
            ctx.fillRect(px, py, pw, 1);
            text(ctx, tag.t, px + pw / 2, py + 2, tag.fg, 'center', 0.62);
          }
          M.stats.pickDrawn++;
        } catch (e) { fail('drawPick', e); }
        return r;
      };
      cp(_dp, wrapped);
      wrapped._fndS66prog = 1;
      drawPick = wrapped;
      return true;
    }, 15000, 100);

    // 4. Chapel Altar Crossbow Clarity (display only — no save/shard mutation)
    poll(() => {
      if (typeof altarState !== 'function') return false;
      if (altarState._fndS66prog) return true;
      const _as = altarState;
      const wrapped = function (it) {
        const st = _as.apply(this, arguments);
        try {
          if (it && it.id === 'crossbow' && it.tab === 0 && typeof LOCKED !== 'undefined' && !LOCKED.has('crossbow') && st && !st.owned) {
            M.stats.altarClarified++;
            return Object.assign({}, st, { label: 'FREE IN RUNS (STAGE 3+)' });
          }
        } catch (e) { fail('altar', e); }
        return st;
      };
      cp(_as, wrapped);
      wrapped._fndS66prog = 1;
      altarState = wrapped;
      return true;
    }, 15000, 200);
  })();
})();
