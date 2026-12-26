'use strict';
// ===== fndS71a: Boss Attack Animation Polish, Zero-Ghosting, Smooth Transitions, Graphics Blending & Hammer Top Flatten =====
//   1. Boss Combo Mid-Swing Mirror-Flip Fix (?fndS71combo=0):
//      - Locks swing side & facing per slash on boss combos (and non-combo sweeps) instead of letting
//        e.hits++ mid-strike instantly mirror-flip r24swL <-> r24swR on a held s3 pose
//      - Drives clean per-slash mini-windup -> strike -> follow-through frame progression from baked
//        FNDR24 textures with normalized w/h scaling (visual-only; zero AI/timing/damage changes)
//   2. Cut Stacked Boss Attack Afterimages (?fndS71after=0):
//      - Suppresses overlapping offset ghost copies emitted by fnds54/fnds58 during boss strikes
//        (combos, waves, spikes, sweeps) in drawSprites pre-pass (zero collectSprites wrap, zero allocs)
//   3. Smooth Lean, Skew & Size Transitions + Plunge Cleanup (?fndS71smooth=0):
//      - Exponentially eases boss lean, skew, and w/h ratios across windup -> strike -> recover -> chase
//      - Tames heavy lean on plunge airborne/idle and landing frames so bosses stay grounded & solid
//   4. Final Graphics-Blending Pass (?fndS71blend=0):
//      - Consistent floor contact shadows under grounded world props (pre-allocated single sprite, capped)
//        and refined grounding on enemy/boss contact shadows
//      - Subtle room-tint (sampled from LMr/LMg/LMb) & distance atmospheric gothic palette harmony
//        on enemies, bosses, and props via pre-allocated tint pool (zero per-frame allocs, zero FPS loss)
//   5. Flatten Forgefather's Hammer Top Cap (?fndS71hammer=0):
//      - Runtime pixel patch on vm_m20p_hammer (spr, glow, sheen; 88x244) removing the domed metal cap
//        in rows 43-50 (x 27-56) and rebuilding a clean flat/chamfered warhammer top edge
//      - STRICT: handle, pommel, hands, all other weapons, shields, and ALL swinging animations untouched
//
// Master kill switch: ?fndS71=0 (= fndS70a exactly; installs zero hooks).
// Standing rules: NEVER wraps collectSprites, ZERO per-frame allocations, ZERO Math.random().
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS71');
  const K = {
    combo: !off && !z('fndS71combo'),
    after: !off && !z('fndS71after'),
    smooth: !off && !z('fndS71smooth'),
    blend: !off && !z('fndS71blend'),
    hammer: !off && !z('fndS71hammer'),
  };

  const M = window.FNDS71 = {
    v: 'fndS71a',
    on: !off,
    k: K,
    n: {
      comboFrames: 0,
      sweepLocked: 0,
      afterCut: 0,
      smoothed: 0,
      plungeCleaned: 0,
      tinted: 0,
      propShadows: 0,
      entShadows: 0,
      hammerPatched: 0,
    },
    err: [],
    st() {
      return {
        v: M.v,
        on: M.on,
        k: Object.assign({}, M.k),
        n: Object.assign({}, M.n),
        err: M.err.slice(),
      };
    },
  };
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const cp = (a, b) => {
    for (const k in a) if (!(k in b)) try { b[k] = a[k]; } catch (_) { }
  };
  function poll(fn, maxMs, stepMs) {
    const t0 = performance.now();
    (function tick() {
      try { if (fn()) return; } catch (e) { fail('poll', e); return; }
      if (performance.now() - t0 < maxMs) setTimeout(tick, stepMs);
    })();
  }

  // =========================================================================
  // 5. Runtime Patch: Flatten Forgefather's Hammer Top Cap (spr, glow, sheen)
  // =========================================================================
  let hammerDone = false;
  function texBytes(tex) {
    return new Uint8ClampedArray(tex.d.buffer, tex.d.byteOffset, tex.d.byteLength);
  }
  function makeCanvasFromTex(tex) {
    const c = document.createElement('canvas');
    c.width = tex.w;
    c.height = tex.h;
    const cx = c.getContext('2d');
    const id = cx.createImageData(tex.w, tex.h);
    id.data.set(texBytes(tex));
    cx.putImageData(id, 0, 0);
    return c;
  }

  function setPx(d, W, x, y, r, g, b, a) {
    const i = (y * W + x) * 4;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }

  function patchHammer() {
    if (!K.hammer || hammerDone) return true;
    if (typeof Engine === 'undefined' || !Engine.tex || !Engine.imgs) return false;
    const tSpr = Engine.tex.vm_m20p_hammer;
    const tGlow = Engine.tex.vm_m20p_hammer_glow;
    const tSheen = Engine.tex.vm_m20p_hammer_sheen;
    if (!tSpr || !tSpr.d || !tGlow || !tGlow.d || !tSheen || !tSheen.d) return false;
    if (tSpr.w !== 88 || tSpr.h !== 244) { hammerDone = true; return true; }

    try {
      const W = 88;
      // 1) spr: erase domed cap in y=43..50, x=27..56; rebuild flat chamfered warhammer top along y=50..52
      const sd = texBytes(tSpr);
      for (let y = 43; y <= 50; y++) {
        for (let x = 27; x <= 56; x++) {
          setPx(sd, W, x, y, 0, 0, 0, 0);
        }
      }
      // Subtle 1px slope matching the hammer head top (y=51 on left x=27..33, y=50 on x=34..56 to meet right steel band at x=57)
      for (let x = 27; x <= 56; x++) {
        const topY = x < 34 ? 51 : 50;
        // Outer dark-plum outline (exact m20p outline colour 22,6,34)
        setPx(sd, W, x, topY, 22, 6, 34, 255);
        // Inner dark steel chamfer edge
        const u = (x - 27) / 29;
        const rimLum = Math.round(52 + 34 * Math.sin(u * Math.PI));
        setPx(sd, W, x, topY + 1, rimLum - 4, rimLum - 2, rimLum + 6, 255);
        // Top highlight bevel (blend smoothly with existing row 52/53 steel edge)
        const hiY = topY + 2;
        const hiI = (hiY * W + x) * 4;
        if (sd[hiI + 3] > 0) {
          const curLum = (sd[hiI] * 3 + sd[hiI + 1] * 6 + sd[hiI + 2]) / 10;
          if (curLum < 120) {
            const hl = Math.round(132 + 52 * Math.sin(u * Math.PI));
            setPx(sd, W, x, hiY, hl - 4, hl, hl + 10, 255);
          }
        }
      }
      // Smoothly clear stray cap pixels just above the left bevel at y=50, x=27..33
      for (let x = 27; x < 34; x++) {
        setPx(sd, W, x, 50, 0, 0, 0, 0);
      }

      // 2) sheen: clear domed cap sheen in y=43..50, x=27..56; draw clean flat 1px top sheen
      const hd = texBytes(tSheen);
      for (let y = 43; y <= 51; y++) {
        for (let x = 27; x <= 56; x++) {
          setPx(hd, W, x, y, 0, 0, 0, 0);
        }
      }
      for (let x = 27; x <= 56; x++) {
        const sy = x < 34 ? 52 : 51;
        setPx(hd, W, x, sy, 255, 255, 255, 210);
      }

      // 3) glow: attenuate phantom glow bump above flat top (y=40..49, x=25..56)
      const gd = texBytes(tGlow);
      for (let x = 25; x <= 56; x++) {
        const baseY = x < 34 ? 51 : 50;
        const bi = (baseY * W + x) * 4;
        const br = gd[bi], bg = gd[bi + 1], bb = gd[bi + 2], ba = gd[bi + 3];
        for (let y = 40; y < baseY; y++) {
          const dist = baseY - y;
          const i = (y * W + x) * 4;
          if (dist > 5) {
            gd[i] = 0; gd[i + 1] = 0; gd[i + 2] = 0; gd[i + 3] = 0;
          } else {
            const k = (6 - dist) / 6;
            const na = Math.round(ba * k * k * 0.85);
            if (na < gd[i + 3]) {
              gd[i] = br; gd[i + 1] = bg; gd[i + 2] = bb; gd[i + 3] = na;
            }
          }
        }
      }

      // Rebuild Engine.imgs canvases & sync M20P.art.hammer so both 2D viewmodel & tex paths use patched art
      const cSpr = makeCanvasFromTex(tSpr);
      const cGlow = makeCanvasFromTex(tGlow);
      const cSheen = makeCanvasFromTex(tSheen);
      Engine.imgs.vm_m20p_hammer = cSpr;
      Engine.imgs.vm_m20p_hammer_glow = cGlow;
      Engine.imgs.vm_m20p_hammer_sheen = cSheen;
      if (window.M20P && M20P.art && M20P.art.hammer) {
        if (M20P.art.hammer.spr) { M20P.art.hammer.spr.img = cSpr; M20P.art.hammer.spr.tex = tSpr; }
        if (M20P.art.hammer.glow) { M20P.art.hammer.glow.img = cGlow; M20P.art.hammer.glow.tex = tGlow; }
        if (M20P.art.hammer.sheen) { M20P.art.hammer.sheen.img = cSheen; M20P.art.hammer.sheen.tex = tSheen; }
      }
      hammerDone = true;
      M.n.hammerPatched = 1;
      return true;
    } catch (e) {
      fail('hammer', e);
      hammerDone = true;
      return true;
    }
  }

  // =========================================================================
  // 1 & 3. Boss Combo Mirror-Flip Fix + Smooth Lean/Skew/Size + Plunge Cleanup
  // =========================================================================
  let evWrapped = null;
  let evHasR24 = false;
  function applyS71EV(e, v) {
      if (!v || !e || !e.d || !e.d.boss || e.dead || e.hidden || e.state === 'down') return v;
      try {
        const now = (typeof G !== 'undefined' && G && (G.time || G.t)) || 0;
        const st = e.state;
        const atk = e.atk;

        // ---- 1. Fix Boss Combo Mid-Swing Mirror-Flip & Lock Sweep Side ----
        if (K.combo && window.FNDR24 && FNDR24.on && FNDR24.api && FNDR24.api.FR && FNDR24.api.RIG) {
          const R = FNDR24.api.RIG[e.type];
          const F = FNDR24.api.FR[e.type];
          if (R && F && !(e.stagger > 0)) {
            const fam = R.atk && R.atk[atk];
            if (fam === 'sw') {
              if (st === 'windup') {
                // Lock side & flip once when entering windup
                if (e._s71st !== 'windup' || e._s71atk !== atk) {
                  e._s71cBase = (e.side || 1) >= 0 ? 1 : -1;
                  e._s71cFlip = !!v.flip;
                  e._s71cHit = 0;
                  e._s71cT0 = 0;
                  e._s71cSide = e._s71cBase;
                }
                v.flip = e._s71cFlip;
                const p = 'sw' + (e._s71cSide * (v.flip ? -1 : 1) > 0 ? 'R' : 'L');
                const t = e.st || 0;
                const fk = t < 0.07 ? 'u0' : t < 0.15 ? 'u1' : t < 0.24 ? 'u15' : 'u2';
                const f = F[p + '.' + fk];
                if (f) {
                  const baseW = e.w || v.w;
                  const baseH = e.h || v.h;
                  v.tex = f.n;
                  v.w = baseW * f.sx;
                  v.h = baseH * f.sy;
                  v.z = (e.z || 0) - f.dz * baseH;
                  if (v.legs) v.legs = 0;
                  M.n.sweepLocked++;
                }
              } else if (st === 'strike') {
                if (atk === 'combo') {
                  const hits = e.hits || 1;
                  if (e._s71st !== 'strike' || e._s71atk !== 'combo') {
                    if (!e._s71cBase) e._s71cBase = (e.side || 1) >= 0 ? 1 : -1;
                    e._s71cHit = hits;
                    e._s71cT0 = e.st || 0;
                    e._s71cSide = e._s71cBase;
                    e._s71cFlip = !!v.flip;
                  } else if (hits !== e._s71cHit) {
                    // Cleanly advance to the next alternating slash with its own local clock
                    e._s71cHit = hits;
                    e._s71cT0 = e.st || 0;
                    e._s71cSide = ((hits - 1) & 1) ? -e._s71cBase : e._s71cBase;
                  }
                  // Keep facing locked during the combo so camera-relative flip never snaps mid-slash
                  v.flip = e._s71cFlip;
                  const rage = e.phase2 ? 1.3 : 1;
                  const slashDur = 0.3 / rage;
                  const sk = clamp(((e.st || 0) - (e._s71cT0 || 0)) / slashDur, 0, 1);
                  const p = 'sw' + (e._s71cSide * (v.flip ? -1 : 1) > 0 ? 'R' : 'L');
                  let fk;
                  if (hits <= 1) {
                    fk = sk < 0.18 ? 's1' : sk < 0.36 ? 's12' : sk < 0.56 ? 's2' : sk < 0.78 ? 's23' : 's3';
                  } else {
                    // Alternating slashes 2..N: quick backswing -> full strike arc -> follow-through
                    fk = sk < 0.14 ? 'u1' : sk < 0.26 ? 'u2' : sk < 0.42 ? 's1' : sk < 0.58 ? 's12' : sk < 0.74 ? 's2' : sk < 0.88 ? 's23' : 's3';
                  }
                  const f = F[p + '.' + fk];
                  if (f) {
                    const baseW = e.w || v.w;
                    const baseH = e.h || v.h;
                    v.tex = f.n;
                    v.w = baseW * f.sx;
                    v.h = baseH * f.sy;
                    v.z = (e.z || 0) - f.dz * baseH;
                    if (v.legs) v.legs = 0;
                    // Gentle per-slash arc lean/skew driven by local slash clock sk
                    const arc = Math.sin(sk * Math.PI);
                    v.lean = 0.08 * arc;
                    v.skew = e._s71cSide * (sk < 0.25 ? -0.055 : 0.065 * arc);
                    M.n.comboFrames++;
                  }
                } else {
                  // Non-combo sweep/cleave/claw: keep windup-locked side & flip throughout strike
                  if (e._s71cSide) {
                    v.flip = !!e._s71cFlip;
                    const p = 'sw' + (e._s71cSide * (v.flip ? -1 : 1) > 0 ? 'R' : 'L');
                    const k = clamp((e.st || 0) / (e.d.strike || 0.25), 0, 1);
                    const fk = k < 0.2 ? 's1' : k < 0.4 ? 's12' : k < 0.6 ? 's2' : k < 0.8 ? 's23' : 's3';
                    const f = F[p + '.' + fk];
                    if (f) {
                      const baseW = e.w || v.w;
                      const baseH = e.h || v.h;
                      v.tex = f.n;
                      v.w = baseW * f.sx;
                      v.h = baseH * f.sy;
                      v.z = (e.z || 0) - f.dz * baseH;
                      if (v.legs) v.legs = 0;
                      M.n.sweepLocked++;
                    }
                  }
                }
              } else if (st === 'recover' && e._s71cSide) {
                // Keep final slash's side & flip through recover so recover doesn't mirror-flip at impact end
                v.flip = !!e._s71cFlip;
                const p = 'sw' + (e._s71cSide * (v.flip ? -1 : 1) > 0 ? 'R' : 'L');
                const rd = e.d.recover || 0.7;
                const t = e.st || 0;
                const fk = t < 0.05 ? 's3' : t < 0.12 ? 'r0' : t < rd * 0.85 ? 'r1' : 'r2';
                const f = F[p + '.' + fk];
                if (f) {
                  const baseW = e.w || v.w;
                  const baseH = e.h || v.h;
                  v.tex = f.n;
                  v.w = baseW * f.sx;
                  v.h = baseH * f.sy;
                  v.z = (e.z || 0) - f.dz * baseH;
                  if (v.legs) v.legs = 0;
                }
              }
            }
          }
        }

        // ---- 3. Smooth Lean, Skew & Size Transitions + Plunge Cleanup ----
        if (K.smooth) {
          const prevT = e._s71t;
          const dt = prevT !== undefined ? clamp(now - prevT, 0, 0.05) : 0;
          e._s71t = now;

          // Clean up heavy lean on plunge/drop airborne & landing frames (s51_i0/i1, s51_h1)
          if (st === 'plunge' || st === 'drop') {
            v.lean = clamp((v.lean || 0) * 0.25, -0.05, 0.055);
            v.skew = clamp((v.skew || 0) * 0.35, -0.05, 0.05);
            if (e.hitDone) {
              // Brief grounded impact squash on landing frame without slant
              const landAge = Math.max(0, (e.st || 0) - 1.0);
              const sq = Math.exp(-landAge * 6.5);
              v.h *= (1 - 0.045 * sq);
              v.w *= (1 + 0.045 * sq);
            }
            M.n.plungeCleaned++;
          }

          const tgtLean = clamp(v.lean || 0, -0.11, 0.13);
          const tgtSkew = clamp(v.skew || 0, -0.11, 0.11);
          const bw = e.w > 0 ? e.w : 1;
          const bh = e.h > 0 ? e.h : 1;
          const tgtWR = clamp((v.w || bw) / bw, 0.72, 1.55);
          const tgtHR = clamp((v.h || bh) / bh, 0.72, 1.48);

          if (prevT === undefined || (now - prevT) > 0.25 || dt <= 0) {
            e._s71ln = tgtLean;
            e._s71sk = tgtSkew;
            e._s71wr = tgtWR;
            e._s71hr = tgtHR;
          } else {
            const kLS = 1 - Math.exp(-dt * 16);
            const kSZ = 1 - Math.exp(-dt * 18);
            e._s71ln += (tgtLean - e._s71ln) * kLS;
            e._s71sk += (tgtSkew - e._s71sk) * kLS;
            e._s71wr += (tgtWR - e._s71wr) * kSZ;
            e._s71hr += (tgtHR - e._s71hr) * kSZ;
          }
          v.lean = e._s71ln;
          v.skew = e._s71sk;
          v.w = bw * e._s71wr;
          v.h = bh * e._s71hr;
          M.n.smoothed++;
        }

        e._s71st = st;
        e._s71atk = atk;
      } catch (er) {
        fail('ev', er);
      }
      return v;
  }

  let evGen = 0;
  function hookEnemyVisual() {
    if (!K.combo && !K.smooth) return true;
    if (typeof enemyVisual !== 'function') return false;
    const needR24 = !!(window.FNDR24 && FNDR24.on);
    const needS70 = !!(window.FNDS70 && FNDS70.on && (FNDS70.k.anim || FNDS70.k.split));
    if (enemyVisual === evWrapped) {
      if ((needR24 && !evHasR24) || (needS70 && !enemyVisual._fndS70)) return false;
      return true;
    }
    const prev = enemyVisual;
    if (prev._fndR24) evHasR24 = true;
    const myGen = ++evGen;
    const wrapped = function (e) {
      const v = prev.apply(this, arguments);
      if (myGen !== evGen) return v;
      return applyS71EV(e, v);
    };
    cp(prev, wrapped);
    wrapped._fndS71 = 1;
    evWrapped = wrapped;
    enemyVisual = wrapped;
    try { if (window.GAME && GAME.dbg && GAME.dbg.enemyVisual === prev) GAME.dbg.enemyVisual = wrapped; } catch (_) { }
    if ((needR24 && !evHasR24) || (needS70 && !prev._fndS70)) return false;
    return true;
  }

  // =========================================================================
  // 2 & 4. Unified Zero-Allocation drawSprites Pre-Pass:
  //        - Cut stacked boss attack afterimages
  //        - Subtle room-tint + distance gothic palette harmony
  //        - Consistent floor contact shadows under grounded props & enemies
  // =========================================================================
  const BOSS_MAX = 4;
  const BOSS_SLOTS = [];
  for (let i = 0; i < BOSS_MAX; i++) BOSS_SLOTS.push({ tex: '', x: 0, y: 0 });

  // Pre-allocated tint pool (zero per-frame allocations!)
  const TINT_MAX = 64;
  const TINT_POOL = new Array(TINT_MAX);
  for (let i = 0; i < TINT_MAX; i++) TINT_POOL[i] = [0, 0, 0, 0];

  // One-time per-level grounded prop floor contact AO baked into LMr/LMg/LMb (0.000 ms/frame!)
  let lastLM = null;
  function bakePropContactAO() {
    if (!K.blend || typeof LMr === 'undefined' || !LMr || LMr === lastLM) return;
    if (typeof LEVEL === 'undefined' || !LEVEL || !LEVEL.props || typeof MW === 'undefined' || typeof MH === 'undefined') return;
    lastLM = LMr;
    const props = LEVEL.props;
    const pn = props.length;
    for (let i = 0; i < pn; i++) {
      const pr = props[i];
      if (!pr || !pr.type) continue;
      const t = pr.type;
      // Skip hanging/emissive/light-casting/flat decals
      if (t === 'web' || t === 'torch' || t === 'brazier' || t === 'candle' || t === 'chain' || t === 'cage' || t === 'banner' || t === 'blood') continue;
      const gx = pr.x | 0;
      const gy = pr.y | 0;
      if (gx < 1 || gy < 1 || gx >= MW - 1 || gy >= MH - 1) continue;
      const ci = gy * MW + gx;
      // Subtle grounded contact-shadow darkening on the prop's floor cell (preserves ink contrast, zero per-frame cost)
      LMr[ci] *= 0.86;
      LMg[ci] *= 0.84;
      LMb[ci] *= 0.88;
      M.n.propShadows++;
    }
  }

  let dsWrapped = null;
  function hookDrawSprites() {
    if (!K.after && !K.blend) return true;
    if (typeof drawSprites !== 'function') return false;
    if (drawSprites._fndS71) return true;
    if (window.FNDS70 && FNDS70.on && (FNDS70.k.split || FNDS70.k.anim) && !drawSprites._fndS70) return false;

    const _ds = drawSprites;
    dsWrapped = function (cam, S) {
      if (!S || !S.length) return _ds.apply(this, arguments);
      try {
        const n = S.length;

        // Pass A: collect active boss sprites (max 4, zero allocs)
        let nBoss = 0;
        if (K.after) {
          for (let i = 0; i < n && nBoss < BOSS_MAX; i++) {
            const s = S[i];
            if (s && s.entB && s.tex) {
              const b = BOSS_SLOTS[nBoss++];
              b.tex = s.tex;
              b.x = s.x;
              b.y = s.y;
            }
          }
        }

        const hasLM = K.blend && typeof LMr !== 'undefined' && LMr && typeof LMg !== 'undefined' && LMg && typeof LMb !== 'undefined' && LMb && typeof MW !== 'undefined' && typeof MH !== 'undefined';
        if (K.blend) bakePropContactAO();
        const hzR = (typeof HZ !== 'undefined' && HZ) ? HZ[0] : 26;
        const hzG = (typeof HZ !== 'undefined' && HZ) ? HZ[1] : 18;
        const hzB = (typeof HZ !== 'undefined' && HZ) ? HZ[2] : 34;
        const cx = cam ? cam.x : 0;
        const cy = cam ? cam.y : 0;
        let tintUsed = 0;

        for (let i = 0; i < n; i++) {
          const s = S[i];
          if (!s || !s.tex) continue;

          // ---- 2. Cut Stacked Boss Attack Afterimages ----
          if (nBoss > 0 && !s.ent && !s.entB && !s.entD && !s.add && !s.soft && s.lit === false && s.alpha !== undefined && s.alpha > 0 && s.alpha <= 0.36) {
            let isBossGhost = false;
            for (let bi = 0; bi < nBoss; bi++) {
              const b = BOSS_SLOTS[bi];
              if (s.tex === b.tex || (Math.abs(s.x - b.x) < 1.8 && Math.abs(s.y - b.y) < 1.8 && (s.tex.indexOf('@r24') >= 0 || s.tex.indexOf('@s51') >= 0 || s.tex.charCodeAt(0) === 115 && s.tex.charCodeAt(1) === 95))) {
                isBossGhost = true;
                break;
              }
            }
            if (isBossGhost) {
              s.tex = '';
              M.n.afterCut++;
              continue;
            }
          }

          // ---- 4. Graphics-Blending Pass ----
          if (K.blend) {
            // 4a. Refine existing enemy/boss floor contact shadows for crisper grounding
            if (s.tex === 'glow_w' && s.soft && s.lit === false && s.tint && s.tint[0] <= 20 && s.tint[1] <= 10 && s.tint[2] <= 30) {
              if (s.alpha < 0.64) s.alpha = 0.64;
              s.h *= 0.88;
              s.tint[0] = 8; s.tint[1] = 2; s.tint[2] = 16;
              M.n.entShadows++;
              continue;
            }

            if (s.add || s.soft || s.lit === false) continue;

            const dx = s.x - cx;
            const dy = s.y - cy;
            const d2 = dx * dx + dy * dy;

            // 4b. Subtle room-tint + distance atmospheric gothic harmony
            if (hasLM && tintUsed < TINT_MAX) {
              const gx = s.x | 0;
              const gy = s.y | 0;
              if (gx >= 0 && gy >= 0 && gx < MW && gy < MH) {
                const ci = gy * MW + gx;
                const lr = LMr[ci] || 0.35;
                const lg = LMg[ci] || 0.32;
                const lb = LMb[ci] || 0.38;
                const avg = (lr + lg + lb) * 0.3333 + 0.001;
                // Room chromaticity normalized to 0..255 gothic colour cast
                // Living-comic room chromaticity: keep saturation punchy & ink-crisp (never muddy/washed out)
                const rr = clamp(Math.round((lr / avg) * 128), 22, 235);
                const rg = clamp(Math.round((lg / avg) * 108), 16, 210);
                const rb = clamp(Math.round((lb / avg) * 136), 28, 240);
                const df = d2 <= 12.25 ? 0 : d2 >= 306.25 ? 1 : (d2 - 12.25) * 0.00340136;
                // Subtle distance harmony toward deep gothic ink-plum without washing silhouettes
                const tr = Math.round(rr * (1 - df * 0.42) + hzR * (df * 0.42));
                const tg = Math.round(rg * (1 - df * 0.42) + hzG * (df * 0.42));
                const tb = Math.round(rb * (1 - df * 0.42) + hzB * (df * 0.42));
                const baseK = s.ent ? (s.entB ? 0.045 : 0.060) : 0.078;
                const ta = baseK + df * (s.ent ? 0.042 : 0.052);

                if (!s.tint) {
                  const slot = TINT_POOL[tintUsed++];
                  slot[0] = tr; slot[1] = tg; slot[2] = tb; slot[3] = ta;
                  s.tint = slot;
                  M.n.tinted++;
                } else if (s.tint[3] < 0.45) {
                  // Gently harmonize existing light tint without overriding strong boss/hit tints
                  const slot = TINT_POOL[tintUsed++];
                  const w0 = s.tint[3];
                  const wt = w0 + ta * 0.5;
                  slot[0] = Math.round((s.tint[0] * w0 + tr * ta * 0.5) / wt);
                  slot[1] = Math.round((s.tint[1] * w0 + tg * ta * 0.5) / wt);
                  slot[2] = Math.round((s.tint[2] * w0 + tb * ta * 0.5) / wt);
                  slot[3] = clamp(wt, 0, 0.55);
                  s.tint = slot;
                  M.n.tinted++;
                }
                // Soften cutout rim on static world props so they sit inside the stone lighting
                if (!s.ent && !s.entB && !s.entD && s.rim === undefined) {
                  s.rim = 0.88;
                }
              }
            }

          }
        }
      } catch (e) {
        fail('ds', e);
      }
      return _ds.apply(this, arguments);
    };
    cp(_ds, dsWrapped);
    dsWrapped._fndS71 = 1;
    drawSprites = dsWrapped;
    return true;
  }

  // ---- Install hooks ----
  if (K.hammer && !patchHammer()) poll(patchHammer, 20000, 80);
  if ((K.combo || K.smooth) && !hookEnemyVisual()) poll(hookEnemyVisual, 25000, 250);
  if ((K.after || K.blend) && !hookDrawSprites()) poll(hookDrawSprites, 20000, 60);
})();
