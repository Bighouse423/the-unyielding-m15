'use strict';
// ===== fndS56a: Animation Integrity, Floating Sprite/Shadow Fixes, All-Stage Wall Consistency & Prop Density Restraint =====
// Part 1 (?fndS56anim=0): Animation Integrity
//   - Routes ~44 auto-rigged enemies (fndr21.js:344-420) to continuous elastic frames (disables blind bbox slicing & <=2-neighbor erasure).
//   - Widens overhead padding & protects thin strokes on the 9 hand-rigged foes + 11 bosses.
//   - Fixes boss pre-warm prefix mismatch (@r24<fam>.*) and covers all states (chase, idle, hurt, death, windup, strike, recover).
//   - Unifies fndw25 / fnds51 cleanly so animations never fight or double-deform.
//   - Clamps v.lean to [-0.48, 0.55] and v.skew to [-0.55, 0.55] (prevents rs <= 0 upper-body pinch/vanish).
//   - Validates Engine.tex[v.tex] with e.d.spr fallback whenever a frame texture is missing or evicted.
// Part 2 (?fndS56float=0): Floating Distant Sprites & Shadows
//   - Fast 2D solid-wall DDA line-of-sight cull in collectSprites for distant sprites (depth > 7) to eliminate behind-wall sky bleed (ZB = 1e9).
//   - Open-sky/rooftop maps (s1u "The Broken Roof", etc.): smooth distance fade (15-23 tiles) and cull (> 24 tiles).
//   - Grounds braziers & candelabras to pr.z / floorAt instead of hardcoded 0.
//   - Anchors flyers to local floorAt instead of P.z + 1.1.
//   - Guards m10b shadows against void cells, tightens ZB tolerance, and deduplicates double contact shadows.
// Part 3 (?fndS56wall=0): All-Stage Wall Consistency
//   - Harmonizes pale grey-lavender t_stone2 across Stages 2-10 + upper/lower floors, and Stage 3 lower floor (s3d Marrow Pits) plain t_crypt -> red ossuary,
//     via the M34V.w visual layer ONLY (WT is NEVER mutated -> samemap 0/50).
//   - Skips Stage 1 completely (benchmark) and skips EVERY gameplay cue cell (cracks, secrets, gates, doors, signs, and adjacent cue tiles).
// Part 4 (?fndS56props=0): Tasteful Prop Density Restraint
//   - Deterministically thins decorative coffins & floor clutter at sprite-collection time across Stages 2-10 (min ~3-tile spacing, max 1 decorative coffin per room).
//   - Preserves 100% of functional props (p_m38reliq, pickups, lights/torches, shrines, interactables, Stage 2 lore coffin fndz.js:34).
//   - Does NOT alter world/map generation (samemap 0/50).
// Master kill switch: ?fndS56=0.
(function () {
  const Q = location.search || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS56');
  const animOn = !off && !z('fndS56anim');
  const floatOn = !off && !z('fndS56float');
  const wallOn = !off && !z('fndS56wall');
  const propsOn = !off && !z('fndS56props');

  const M = window.FNDS56 = {
    v: 'fndS56a',
    on: !off,
    k: { anim: animOn, float: floatOn, wall: wallOn, props: propsOn },
    stats: {
      autoDisabled: 0,
      autoRerouted: 0,
      thinProtected: 0,
      padWidened: 0,
      bossPrewarmed: 0,
      statePrewarmed: 0,
      w25Unified: 0,
      leanClamped: 0,
      skewClamped: 0,
      texFallback: 0,
      losCulled: 0,
      skyFaded: 0,
      skyCulled: 0,
      brazierGrounded: 0,
      flyerAnchored: 0,
      shadowVoidSkipped: 0,
      shadowDeduped: 0,
      wallHarmonized: 0,
      wallCueSkipped: 0,
      wallMarrowRed: 0,
      propsThinned: 0,
      propsKept: 0,
      propsProtected: 0,
    },
    fixedTex: Object.create(null),
    err: [],
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    k: Object.assign({}, M.k),
    stats: Object.assign({}, M.stats),
    fixedCount: Object.keys(M.fixedTex).length,
    err: M.err.slice(),
  });
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };

  // CRITICAL: copy all enumerable own properties BEFORE setting _fndS56 so hook markers (e.g. _m21i) are never lost
  function cp(orig, wrapped) {
    if (!orig || !wrapped) return wrapped;
    const ks = Object.keys(orig);
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i];
      if (!(k in wrapped)) {
        try { wrapped[k] = orig[k]; } catch (e) { }
      }
    }
    return wrapped;
  }

  function poll(fn, ms, ivMs) {
    let done = false;
    const run = () => {
      if (done) return true;
      try { if (fn()) { done = true; return true; } } catch (e) { fail('poll', e); }
      return false;
    };
    if (run()) return;
    const t0 = Date.now(), iv = setInterval(() => {
      if (run() || Date.now() - t0 > (ms || 15000)) clearInterval(iv);
    }, ivMs || 80);
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function curStageNum() {
    let n = (typeof RUN !== 'undefined' && RUN && RUN.stage) ? (RUN.stage | 0) : 0;
    try {
      const fl = window.M20 && M20.FL && M20.FL.cur;
      if (fl) {
        const m = /^s(\d+)([ud])/.exec(String(fl));
        if (m) n = +m[1];
      }
    } catch (e) { }
    return n;
  }

  function curFloorId() {
    try { return (window.M20 && M20.FL && M20.FL.cur) ? String(M20.FL.cur) : ''; } catch (e) { return ''; }
  }

  // ============================================================================
  // PART 1: ANIMATION INTEGRITY (?fndS56anim=0)
  // ============================================================================
  const HAND_RIG_FOES = Object.create(null);
  ['skeleton', 'azombie', 'fzombie', 'bat', 'imp', 'ghost', 'acolyte', 'werewolf', 'zombie'].forEach(k => { HAND_RIG_FOES[k] = 1; });

  if (animOn) {
    // 1.1 Disable blind bbox auto-rigging in FNDR21 so ~44 regular foes use continuous @s51 elastic frames
    const disableAutoRig = () => {
      if (!window.FNDR21 || !FNDR21.auto) return false;
      if (FNDR21.auto.on) {
        FNDR21.auto.on = false;
        if (Array.isArray(FNDR21.auto.q)) FNDR21.auto.q.length = 0;
        M.stats.autoDisabled++;
      }
      return true;
    };
    disableAutoRig();
    poll(disableAutoRig, 12000, 100);

    // 1.2 Overhead padding widening + thin-stroke protection for 9 hand-rigged foes & 11 bosses
    // Non-destructive: creates cached @s56 copies only when a baked frame clips the top edge (y <= 1) or has 1px stroke breaks
    const FIXED_SC = Object.create(null); // texName -> { n, syMult }
    const FIX_Q = [];
    const FIX_SEEN = Object.create(null);
    let fixTimer = 0;

    function processRigTex(texName) {
      if (M.fixedTex[texName] !== undefined) return M.fixedTex[texName];
      if (typeof Engine === 'undefined' || !Engine.tex) return null;
      const src = Engine.tex[texName];
      if (!src || !src.d || src.w < 8 || src.h < 8) { M.fixedTex[texName] = null; return null; }
      const W = src.w, H = src.h, d = src.d;

      // Check top-edge clipping (any opaque pixel in rows 0..1)
      let topClipped = false;
      for (let x = 0; x < W; x++) {
        if ((d[x] >>> 24) > 24 || (d[W + x] >>> 24) > 24) { topClipped = true; break; }
      }

      // Check 1px thin-stroke gaps (transparent pixel bracketed horizontally OR vertically by opaque pixels)
      let gaps = 0;
      for (let y = 1; y < H - 1; y++) {
        const row = y * W;
        for (let x = 1; x < W - 1; x++) {
          const idx = row + x;
          if ((d[idx] >>> 24) > 24) continue;
          const l = (d[idx - 1] >>> 24) > 24, r = (d[idx + 1] >>> 24) > 24;
          const u = (d[idx - W] >>> 24) > 24, b = (d[idx + W] >>> 24) > 24;
          if ((l && r && (u || b)) || (u && b && (l || r))) gaps++;
        }
      }

      if (!topClipped && gaps < 2) {
        M.fixedTex[texName] = null;
        return null;
      }

      const padTop = topClipped ? Math.max(8, Math.round(H * 0.10)) : 0;
      const nH = H + padTop;
      const out = new Uint32Array(W * nH);
      out.set(d, padTop * W);

      // Protect thin strokes: close 1px gaps along thin blades/limbs/staves (3+ orthogonal neighbors or strict opposite-pair thin bridge)
      let bridged = 0;
      if (gaps >= 2) {
        for (let y = 1; y < H - 1; y++) {
          const sy = y * W, dy = (y + padTop) * W;
          for (let x = 1; x < W - 1; x++) {
            const si = sy + x;
            if ((d[si] >>> 24) > 24) continue;
            const pL = d[si - 1], pR = d[si + 1], pU = d[si - W], pB = d[si + W];
            const l = (pL >>> 24) > 24, r = (pR >>> 24) > 24, u = (pU >>> 24) > 24, b = (pB >>> 24) > 24;
            if ((l && r && (u || b)) || (u && b && (l || r))) {
              out[dy + x] = l ? pL : (u ? pU : pR);
              bridged++;
            }
          }
        }
      }

      const newName = texName + '@s56';
      Engine.tex[newName] = { w: W, h: nH, d: out };
      const rec = { n: newName, padTop, syMult: nH / H };
      M.fixedTex[texName] = rec;
      FIXED_SC[texName] = rec;
      if (padTop > 0) M.stats.padWidened++;
      if (bridged > 0) M.stats.thinProtected++;
      return rec;
    }

    M._prewarm = function (spr, boss) {
      const T = Engine.tex, tag = boss ? '@r24' : '@r21';
      const prefix = spr + tag;
      const names = [];
      if (boss) for (const f of BOSS_FAMS) for (const k of ATK_SUFS) names.push(prefix + f + '.' + k);
      else for (const k of ATK_SUFS) names.push(prefix + k);
      for (const k of ALL_STATE_SUFS) names.push(prefix + k);
      for (const n of names) if (T[n]) processRigTex(n);
    };
    function enqueueFix(texName) {
      if (!texName || FIX_SEEN[texName] || M.fixedTex[texName] !== undefined) return;
      FIX_SEEN[texName] = 1;
      FIX_Q.push(texName);
      if (!fixTimer) fixTimer = setTimeout(pumpFix, 20);
    }

    function pumpFix() {
      fixTimer = 0;
      const t0 = performance.now();
      while (FIX_Q.length && (performance.now() - t0) < 4) {
        const k = FIX_Q.shift();
        try { processRigTex(k); } catch (e) { fail('fixTex', e); }
      }
      if (FIX_Q.length) fixTimer = setTimeout(pumpFix, 24);
    }

    // 1.3 Fix boss pre-warm prefix mismatch (@r24<fam>.*) & cover all states (chase, idle, hurt, death)
    const BOSS_FAMS = ['sw', 'ov', 'th', 'ca'];
    const ATK_SUFS = ['u0', 'u1', 'u15', 'u2', 's1', 's12', 's2', 's23', 's3', 'r0', 'r1', 'r2'];
    const ALL_STATE_SUFS = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11', 'idle', 'h0', 'h1', 'd1', 'd2', 'd3', 'd4', 'd5'];
    const PREWARMED_SPR = Object.create(null);

    function prewarmBossAndStates() {
      try {
        if (typeof G === 'undefined' || !G || !G.enemies || typeof Engine === 'undefined' || !Engine.tex) return;
        const T = Engine.tex;
        for (let i = 0; i < G.enemies.length; i++) {
          const e = G.enemies[i];
          if (!e || !e.d || !e.d.spr) continue;
          const spr = e.d.spr;
          const isBoss = !!e.d.boss;
          const isHand = !!HAND_RIG_FOES[e.type];
          if (!isBoss && !isHand) continue;

          const tag = isBoss ? '@r24' : '@r21';
          const pkKey = spr + tag;
          if (PREWARMED_SPR[pkKey]) continue;

          // Check if FNDR24 / FNDR21 has baked this sprite yet
          let foundAny = false;
          if (isBoss) {
            for (let fi = 0; fi < BOSS_FAMS.length; fi++) {
              const base = spr + '@r24' + BOSS_FAMS[fi] + '.';
              if (T[base + 'u2'] || T[base + 's2']) {
                foundAny = true;
                for (let si = 0; si < ATK_SUFS.length; si++) {
                  const k = base + ATK_SUFS[si];
                  if (T[k]) {
                    enqueueFix(k);
                    M.stats.bossPrewarmed++;
                  }
                }
              }
            }
          } else {
            if (T[spr + '@r21u2'] || T[spr + '@r21s2']) {
              foundAny = true;
              for (let si = 0; si < ATK_SUFS.length; si++) {
                const k = spr + '@r21' + ATK_SUFS[si];
                if (T[k]) enqueueFix(k);
              }
            }
          }

          // Cover all non-attack states (chase, idle, hurt, death)
          for (let si = 0; si < ALL_STATE_SUFS.length; si++) {
            const k = spr + tag + ALL_STATE_SUFS[si];
            if (T[k]) {
              foundAny = true;
              enqueueFix(k);
              M.stats.statePrewarmed++;
            }
          }

          if (foundAny) PREWARMED_SPR[pkKey] = 1;
        }
      } catch (e) { fail('prewarm', e); }
    }
    setInterval(prewarmBossAndStates, 900);

    // 1.4, 1.5, 1.6 Unified outer enemyVisual wrapper:
    //   - Ensures non-hand-rigged, non-boss foes never use auto-rigged @r21 or fight @w25 vs @s51
    //   - Applies @s56 top-padding / thin-stroke repaired textures when ready (preserving exact ground anchor)
    //   - Clamps v.lean to [-0.48, 0.55] and v.skew to [-0.55, 0.55]
    //   - Validates Engine.tex[v.tex] with e.d.spr fallback
    let myEV = null;
    function wrapEV() {
      if (typeof enemyVisual !== 'function' || enemyVisual === myEV) return false;
      const orig = enemyVisual;
      const wrapped = function (e) {
        if (myEV !== wrapped) return orig.apply(this, arguments);
        const v = orig.apply(this, arguments);
        try {
          if (!v || !e || !e.d) return v;
          const d = e.d, spr = d.spr;
          const T = (typeof Engine !== 'undefined' && Engine.tex) ? Engine.tex : null;

          // Keep FNDR21.auto disabled if it ever re-enabled
          if (window.FNDR21 && FNDR21.auto && FNDR21.auto.on) {
            FNDR21.auto.on = false;
            M.stats.autoDisabled++;
          }

          // Unify auto-rigged & fndw25/fnds51:
          // For ~44 non-hand-rigged, non-boss foes, if an @r21 or @w25 texture leaked through while @s51 elastic exists, route cleanly to @s51
          const isHandOrBoss = !!d.boss || !!HAND_RIG_FOES[e.type];
          if (!isHandOrBoss && spr && v.tex && !e.dead) {
            const isAutoR21 = v.tex.indexOf(spr + '@r21') === 0;
            const isW25 = v.tex.indexOf(spr + '@w25') === 0;
            if ((isAutoR21 || isW25) && window.FNDS51 && FNDS51.elastic && FNDS51.elastic[spr]) {
              const F = FNDS51.elastic[spr];
              const st = e.state;
              const f = (st === 'windup') ? (F.u2 || F.u1)
                : (st === 'strike' || st === 'cast') ? (F.s2 || F.s1)
                : (st === 'recover') ? (F.r1 || F.s3)
                : (e.hurtT > 0) ? F.h1
                : (st === 'chase') ? F['w' + (((Math.floor(((e.walk || 0) * 1.05) % 6) + 6) % 6))]
                : (F.i0 || F.w0);
              if (f && f.n && T && T[f.n]) {
                v.tex = f.n;
                v.w = (e.w || 1) * (f.sx || 1);
                v.h = (e.h || 1) * (f.sy || 1);
                if (v.legs) v.legs = 0;
                if (isAutoR21) M.stats.autoRerouted++;
                else M.stats.w25Unified++;
              }
            }
          }

          // Apply @s56 overhead-pad / thin-stroke protected frame on hand-rigged foes & bosses
          if (isHandOrBoss && v.tex) {
            const rec = FIXED_SC[v.tex];
            if (rec && T && T[rec.n]) {
              v.tex = rec.n;
              if (rec.syMult !== 1) v.h *= rec.syMult;
            }
          }

          // Clamp v.lean to [-0.48, 0.55] and v.skew to [-0.55, 0.55] (prevents rs <= 0 upper-body pinch/vanish)
          if (v.lean !== undefined) {
            if (v.lean < -0.48) { v.lean = -0.48; M.stats.leanClamped++; }
            else if (v.lean > 0.55) { v.lean = 0.55; M.stats.leanClamped++; }
          }
          if (v.skew !== undefined) {
            if (v.skew < -0.55) { v.skew = -0.55; M.stats.skewClamped++; }
            else if (v.skew > 0.55) { v.skew = 0.55; M.stats.skewClamped++; }
          }

          // Validate Engine.tex[v.tex] with e.d.spr fallback whenever a frame texture is missing or evicted
          if (T && v.tex && !T[v.tex]) {
            if (spr && T[spr]) {
              v.tex = spr;
              v.w = e.w || v.w;
              v.h = e.h || v.h;
              M.stats.texFallback++;
            }
          }
        } catch (er) { fail('ev', er); }
        return v;
      };
      cp(orig, wrapped);
      wrapped._fndS56 = 1;
      enemyVisual = wrapped;
      myEV = wrapped;
      try { if (window.GAME && GAME.dbg) GAME.dbg.enemyVisual = wrapped; } catch (er) { }
      return true;
    }

    // Poll & re-wrap cleanly so we always sit outermost even after fndR21 (7s), fndR24 (8s), fndW25 (9s), fndS51, fndS54
    let evPolls = 0;
    const pollEV = () => {
      try { wrapEV(); } catch (e) { fail('pollEV', e); }
      if (++evPolls < 60) setTimeout(pollEV, evPolls < 20 ? 300 : 600);
    };
    setTimeout(pollEV, 120);
  }

  // ============================================================================
  // PART 2: FLOATING DISTANT SPRITES & SHADOWS (?fndS56float=0)
  // ============================================================================
  // Fast 2D integer-grid solid-wall DDA (zero allocations!)
  // Returns true if any strictly intermediate cell between (cx,cy) and (sx,sy) is a full-height solid wall (SOLID===1 && FH>6).
  function isSolidOccluded(cx, cy, sx, sy) {
    if (typeof SOLID === 'undefined' || typeof FH === 'undefined' || !MW || !MH) return false;
    let mx = cx | 0, my = cy | 0;
    const tx = sx | 0, ty = sy | 0;
    if (mx === tx && my === ty) return false;
    const rdx = sx - cx, rdy = sy - cy;
    const adx = rdx < 0 ? -rdx : rdx, ady = rdy < 0 ? -rdy : rdy;
    const ddx = adx > 1e-6 ? 1 / adx : 1e9;
    const ddy = ady > 1e-6 ? 1 / ady : 1e9;
    let stepX, sdx, stepY, sdy;
    if (rdx < 0) { stepX = -1; sdx = (cx - mx) * ddx; } else { stepX = 1; sdx = (mx + 1 - cx) * ddx; }
    if (rdy < 0) { stepY = -1; sdy = (cy - my) * ddy; } else { stepY = 1; sdy = (my + 1 - cy) * ddy; }

    for (let step = 0; step < 36; step++) {
      if (sdx < sdy) { sdx += ddx; mx += stepX; } else { sdy += ddy; my += stepY; }
      if (mx === tx && my === ty) return false;
      if (mx < 0 || my < 0 || mx >= MW || my >= MH) return true;
      const ni = my * MW + mx;
      if (SOLID[ni] === 1 && FH[ni] > 6) return true;
    }
    return false;
  }

  // Per-level cache for open-sky detection and elevated braziers/candelabras
  let floatLv = null, floatSolid = null, isOpenSky = false;
  let elevFixtures = null; // array of { x, y, bz } for braziers/candelabras with |bz| > 0.02

  function refreshFloatCache() {
    if (typeof LEVEL === 'undefined' || !LEVEL || typeof SOLID === 'undefined') return;
    if (LEVEL === floatLv && SOLID === floatSolid) return;
    floatLv = LEVEL;
    floatSolid = SOLID;

    // Detect open-sky / rooftop maps (s1u "The Broken Roof", rooftop/rampart/opencourt templates, or >35% open sky cells)
    isOpenSky = false;
    try {
      const fl = curFloorId();
      if (fl && window.M20 && M20.FL && M20.FL.defs && M20.FL.defs[fl]) {
        const tpl = M20.FL.defs[fl].tpl;
        if (tpl === 'rooftop' || tpl === 'rampart' || tpl === 'opencourt') isOpenSky = true;
      }
      if (!isOpenSky && typeof SKY !== 'undefined' && SKY && MW && MH) {
        let openN = 0, skyN = 0;
        const N = MW * MH;
        for (let i = 0; i < N; i += 2) {
          if (!SOLID[i]) { openN++; if (SKY[i]) skyN++; }
        }
        if (openN > 20 && skyN / openN > 0.35) isOpenSky = true;
      }
    } catch (e) { fail('skyDetect', e); }

    // Cache braziers & candelabras that sit on non-zero floor heights (game.js hardcodes z: 0 for them!)
    elevFixtures = null;
    if (LEVEL.props && LEVEL.props.length) {
      for (let i = 0; i < LEVEL.props.length; i++) {
        const pr = LEVEL.props[i];
        if (!pr || (pr.type !== 'brazier' && pr.type !== 'candelabra')) continue;
        const fz = (typeof pr.z === 'number' && Math.abs(pr.z) > 0.02) ? pr.z : (typeof floorAt === 'function' ? floorAt(pr.x, pr.y) : 0);
        if (fz < 50 && fz > -20 && Math.abs(fz) > 0.02) {
          if (!elevFixtures) elevFixtures = [];
          elevFixtures.push({ x: pr.x, y: pr.y, bz: fz, isB: pr.type === 'brazier' });
        }
      }
    }
  }

  // Expose helper for tests/diagnostics
  M._isSolidOccluded = isSolidOccluded;
  M._isOpenSky = () => { refreshFloatCache(); return isOpenSky; };

  if (floatOn) {
    // 2.4 Anchor flyers to local floorAt instead of P.z + 1.1
    poll(() => {
      if (typeof updateEnemy !== 'function' || updateEnemy._fndS56) return false;
      const orig = updateEnemy;
      const wrapped = function (e, dt) {
        const r = orig.apply(this, arguments);
        try {
          if (e && e.alive && !e.dead && !e.hidden && e.d && e.d.fly && typeof floorAt === 'function' && typeof P !== 'undefined') {
            const fz = floorAt(e.x, e.y);
            if (fz < 50 && fz > -20 && Math.abs(P.z - fz) > 0.3) {
              const flyOff = e.type === 'ghost' ? 0.35 : Math.max(0.95, Math.min(1.55, e.d.fly || 1.1));
              const bob = Math.sin((e.t || 0) * 2.2) * 0.15;
              let tz = fz + flyOff + bob;
              if (typeof CH !== 'undefined' && MW && MH) {
                const mx = e.x | 0, my = e.y | 0;
                if (mx >= 0 && my >= 0 && mx < MW && my < MH) {
                  const ceil = CH[my * MW + mx];
                  if (ceil < 50) tz = Math.min(tz, ceil - (e.h || 0.9) - 0.1);
                }
              }
              tz = Math.max(fz + 0.15, tz);
              const k = Math.min(1, (dt || 0.016) * 5.0);
              e.z += (tz - e.z) * k;
              M.stats.flyerAnchored++;
            }
          }
        } catch (er) { fail('flyer', er); }
        return r;
      };
      cp(orig, wrapped);
      wrapped._fndS56 = 1;
      updateEnemy = wrapped;
      return true;
    }, 15000, 80);

    // 2.5 Guard m10b shadows against void cells, tighten ZB tolerance, and deduplicate double contact shadows
    const SHAD_KEYS = new Int32Array(128);
    function safeShadows(cam) {
      if (typeof G === 'undefined' || !G || !G.enemies || typeof floorAt !== 'function') return;
      if (typeof SOLID === 'undefined' || typeof FH === 'undefined' || typeof ZB === 'undefined' || typeof PIX === 'undefined') return;
      const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), hor = EH / 2 + cam.pitch;
      let nKeys = 0;
      for (let ei = 0; ei < G.enemies.length; ei++) {
        const e = G.enemies[ei];
        if (!e || ((!e.alive && !(e.dead && e.deathT < 0.5)) || e.hidden)) continue;
        const mx = e.x | 0, my = e.y | 0;
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) { M.stats.shadowVoidSkipped++; continue; }
        const ci = my * MW + mx;
        if (SOLID[ci] === 1) { M.stats.shadowVoidSkipped++; continue; }
        const fz = floorAt(e.x, e.y);
        if (fz > 50 || fz < -10) { M.stats.shadowVoidSkipped++; continue; }
        const hgt = (e.z || 0) - fz;
        if (hgt > 2.6 || hgt < -0.5) continue;

        const rx = e.x - cam.x, ry = e.y - cam.y, depth = rx * dx + ry * dy;
        if (depth < 0.6 || depth > 22) continue;
        if (depth > 7 && isSolidOccluded(cam.x, cam.y, e.x, e.y)) continue;

        // Deduplicate overlapping contact shadows within 0.25-tile grid cell
        const sk = ((Math.round(e.x * 4) + 2048) << 12) | ((Math.round(e.y * 4) + 2048) & 0xfff);
        let dup = false;
        for (let k = 0; k < nKeys; k++) { if (SHAD_KEYS[k] === sk) { dup = true; break; } }
        if (dup) { M.stats.shadowDeduped++; continue; }
        if (nKeys < 128) SHAD_KEYS[nKeys++] = sk;

        const sc = EP / depth, lat = -rx * dy + ry * dx, sx = EW / 2 + lat * sc, sy = hor - (fz - cam.eye) * sc;
        const rr = Math.max(0.22, (e.r || 0.35) * 1.25) * (1 + Math.max(0, hgt) * 0.25);
        const a = rr * sc, b = Math.max(1.2 * RK, a * Math.min(0.8, Math.max(0.12, (cam.eye - fz) / depth)));
        const str = (e.dead ? 1 - e.deathT * 2 : 1) * 0.72 * Math.max(0, 1 - Math.max(0, hgt) / 2.6);
        if (str <= 0.02 || sx + a < 0 || sx - a > EW || sy + b < 0 || sy - b > EH) continue;
        const x0 = Math.max(0, Math.floor(sx - a)), x1 = Math.min(EW - 1, Math.ceil(sx + a));
        const y0 = Math.max(0, Math.floor(sy - b)), y1 = Math.min(EH - 1, Math.ceil(sy + b));
        const ia = 1 / a, ib = 1 / b;
        const zMin = depth - 0.18, zMax = depth + 0.65;
        for (let y = y0; y <= y1; y++) {
          const v = (y - sy) * ib, v2 = v * v;
          if (v2 >= 1) continue;
          const row = y * EW;
          for (let x = x0; x <= x1; x++) {
            const u = (x - sx) * ia, f = u * u + v2;
            if (f >= 1) continue;
            const idx = row + x;
            const zb = ZB[idx];
            // Tightened ZB tolerance + reject sky (1e9) and background walls behind ledges
            if (zb >= 1e8 || zb < zMin || zb > zMax) continue;
            const m0 = 1 - str * (1 - f) * (1 - f) * 1.6;
            const m = m0 > 0.35 ? m0 : 0.35;
            const q = PIX[idx];
            PIX[idx] = 0xff000000 | (((((q >> 16) & 255) * m) | 0) << 16) | (((((q >> 8) & 255) * m) | 0) << 8) | (((q & 255) * m) | 0);
          }
        }
      }
    }

    let myDS = null;
    function wrapDS() {
      if (typeof drawSprites !== 'function' || drawSprites === myDS) return false;
      const orig = drawSprites;
      const wrapped = function (cam, S) {
        if (myDS !== wrapped) return orig.apply(this, arguments);
        const R = window.M10R;
        const rOn = !!(R && R.on);
        const runSafe = rOn && typeof FX !== 'undefined' && FX.on && (typeof GFX === 'undefined' || GFX.q > 0) && G && G.enemies && G.state !== 'title';
        if (runSafe) {
          try { safeShadows(cam); } catch (e) { fail('shad', e); }
          R.on = false;
        }
        try {
          return orig.apply(this, arguments);
        } finally {
          if (runSafe) R.on = rOn;
        }
      };
      cp(orig, wrapped);
      wrapped._fndS56 = 1;
      drawSprites = wrapped;
      myDS = wrapped;
      return true;
    }
    let dsPolls = 0;
    const pollDS = () => {
      try { wrapDS(); } catch (e) { fail('pollDS', e); }
      if (++dsPolls < 40) setTimeout(pollDS, dsPolls < 15 ? 250 : 600);
    };
    setTimeout(pollDS, 120);
  }

  // ============================================================================
  // PART 3: ALL-STAGE WALL CONSISTENCY (?fndS56wall=0)
  // ============================================================================
  // Harmonizes pale t_stone2 (Stages 2-10 + upper/lower floors) & s3d Marrow Pits plain t_crypt -> red ossuary
  // STRICTLY via M34V.w visual layer (NEVER mutates WT -> samemap 0/50!).
  // Skips Stage 1 completely & skips EVERY gameplay cue cell + adjacent cue tiles.
  if (wallOn) {
    let wLastL = null, wLastS = null, wLastWD = null, wLastFL = null;
    let wOV = null; // Map<cellIdx, wallDef>
    let wVer = 0;
    let wLayerGen = 0, wMyGet = null, wHooked = false;

    const CUE_BASE_KEYS = [
      't_cracked', 't_cryptcrack', 'o_crack', 'k_crack', 'b_crack', 'h_crack', 'r_crack', 'l_crack', 'v_crack',
      't_gate', 't_sarc',
      't_cryptfalse', 'o_wallfalse', 'k_false', 'b_false', 'h_false', 'r_false', 'l_false', 'v_false'
    ];
    // Standard buildCrypt / m7 cue WALLDEFS indices (6=crack, 7=gate, 8=sarc, 12=false/secret)
    const CUE_WT_IDX = { 6: 1, 7: 1, 8: 1, 12: 1 };

    function texLuma(tex) {
      if (!tex || !tex.d || !tex.d.length) return -1;
      const d = tex.d;
      let s = 0, n = 0;
      const step = Math.max(1, (d.length / 256) | 0);
      for (let k = 0; k < d.length; k += step) {
        const v = d[k];
        s += (v & 255) * 0.299 + ((v >> 8) & 255) * 0.587 + ((v >> 16) & 255) * 0.114;
        n++;
      }
      return n ? (s / n) : -1;
    }

    function buildWallOverrides() {
      if (typeof LEVEL === 'undefined' || !LEVEL || typeof WALLDEFS === 'undefined' || !WALLDEFS || typeof SOLID === 'undefined' || typeof WT === 'undefined') return;
      if (typeof RUN !== 'undefined' && RUN && RUN.hub) { wOV = null; return; }
      const stg = curStageNum();
      const fl = curFloorId();
      if (LEVEL === wLastL && SOLID === wLastS && WALLDEFS === wLastWD && fl === wLastFL) return;
      wLastL = LEVEL; wLastS = SOLID; wLastWD = WALLDEFS; wLastFL = fl;
      wOV = null;

      // Skip Stage 1 completely (visual benchmark!)
      if (stg <= 1) return;

      const T = (typeof Engine !== 'undefined' && Engine.tex) ? Engine.tex : null;
      if (!T) return;
      const tStone2 = T.t_stone2;
      const tCrypt = T.t_crypt, tCrypt2 = T.t_crypt2;
      const isMarrow = fl === 's3d';
      const oWall = T.o_wall, oWall2 = T.o_wall2;
      // m30.js clones WALLDEFS bases into graded copies; check original W0 when available (only on main stages)
      const w0 = (!fl && window.M30 && M30._wd && M30._wd[1] === WALLDEFS) ? M30._wd[0] : WALLDEFS;

      // Build set of cue base texture objects
      const cueBases = new Set();
      for (let i = 0; i < CUE_BASE_KEYS.length; i++) {
        const tx = T[CUE_BASE_KEYS[i]];
        if (tx) cueBases.add(tx);
      }

      // Identify pale t_stone2 WALLDEFS indices (works even after m30/m56/fnds38 clones/grades WALLDEFS bases!)
      const lum0 = WALLDEFS[0] ? texLuma(WALLDEFS[0].base) : 60;
      const paleIdx = new Uint8Array(WALLDEFS.length);
      const marrowIdx = new Uint8Array(WALLDEFS.length);
      for (let k = 0; k < WALLDEFS.length; k++) {
        const wd = WALLDEFS[k];
        if (!wd || !wd.base || wd.tall) continue;
        if (CUE_WT_IDX[k]) continue;
        const origBase = (w0[k] && w0[k].base) || wd.base;
        if (cueBases.has(wd.base) || cueBases.has(origBase)) continue;
        const lum = texLuma(wd.base);
        // Pale grey-lavender t_stone2: either direct ref match (orig/cur), or bright outlier (luma >= 105 & +35 over primary)
        if ((tStone2 && (wd.base === tStone2 || origBase === tStone2)) || (lum >= 105 && lum > lum0 + 35)) {
          paleIdx[k] = 1;
        }
        // Stage 3 lower floor (s3d Marrow Pits): plain dark t_crypt walls (slots 0, 1, 4 or ref match) -> red ossuary
        if (isMarrow && oWall) {
          if (k === 0 || k === 1 || k === 4 || (tCrypt && (wd.base === tCrypt || origBase === tCrypt)) || (tCrypt2 && (wd.base === tCrypt2 || origBase === tCrypt2))) {
            marrowIdx[k] = 1;
          }
        }
      }

      // Build per-cell cue mask (cracks, secrets, gates, doors, signs, hooks, switches, WDEC + 1-tile neighbors)
      const N = MW * MH;
      const cueMask = new Uint8Array(N);
      const markCue = (x, y) => {
        const ix = x | 0, iy = y | 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = iy + dy; if (yy < 0 || yy >= MH) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = ix + dx; if (xx < 0 || xx >= MW) continue;
            cueMask[yy * MW + xx] = 1;
          }
        }
      };

      for (let i = 0; i < N; i++) {
        const wt = WT[i];
        const wd = WALLDEFS[wt];
        if (!wd) continue;
        const origBase = (w0[wt] && w0[wt].base) || wd.base;
        if (CUE_WT_IDX[wt] || cueBases.has(wd.base) || cueBases.has(origBase)) {
          cueMask[i] = 1;
          markCue(i % MW, (i / MW) | 0);
        }
      }

      const lists = [LEVEL.doors, LEVEL.secrets, LEVEL.cracks, LEVEL.signs, LEVEL.gates, LEVEL.switches, LEVEL.hooks, LEVEL.portals, LEVEL.stairs];
      for (let li = 0; li < lists.length; li++) {
        const arr = lists[li];
        if (!Array.isArray(arr)) continue;
        for (let j = 0; j < arr.length; j++) {
          const it = arr[j];
          if (!it) continue;
          const x = it.x !== undefined ? it.x : (it.gx !== undefined ? it.gx : (Array.isArray(it) ? it[0] : -1));
          const y = it.y !== undefined ? it.y : (it.gy !== undefined ? it.gy : (Array.isArray(it) ? it[1] : -1));
          if (x >= 0 && y >= 0) markCue(x, y);
        }
      }
      if (LEVEL.gatePath && LEVEL.gatePath.length >= 2) markCue(LEVEL.gatePath[0], LEVEL.gatePath[1]);
      if (typeof WDEC !== 'undefined' && WDEC && WDEC.size) {
        WDEC.forEach((_, key) => {
          const ci = (key / 4) | 0;
          if (ci >= 0 && ci < N) cueMask[ci] = 1;
        });
      }

      // Replacement wall defs matching the stage's own graded primary stone (or red ossuary on s3d)
      const primary0 = WALLDEFS[0] && !paleIdx[0] ? WALLDEFS[0] : (WALLDEFS[1] || null);
      const primary1 = WALLDEFS[1] && !paleIdx[1] && !WALLDEFS[1].tall ? WALLDEFS[1] : primary0;
      const redDef0 = oWall ? { base: oWall, tall: null, _s56: 'marrow' } : null;
      const redDef1 = oWall2 ? { base: oWall2, tall: null, _s56: 'marrow' } : redDef0;
      const stoneRep0 = isMarrow && redDef0 ? redDef0 : (primary0 ? { base: primary0.base, tall: null, _s56: 'stone2' } : null);
      const stoneRep1 = isMarrow && redDef1 ? redDef1 : (primary1 ? { base: primary1.base, tall: null, _s56: 'stone2' } : stoneRep0);

      if (!stoneRep0 && !(isMarrow && redDef0)) return;

      const ov = new Map();
      for (let i = 0; i < N; i++) {
        const wt = WT[i];
        const isPale = paleIdx[wt] === 1;
        const isMarrowCrypt = marrowIdx[wt] === 1;
        if (!isPale && !isMarrowCrypt) continue;

        if (cueMask[i]) {
          M.stats.wallCueSkipped++;
          continue;
        }

        const x = i % MW, y = (i / MW) | 0;
        const alt = ((x * 7 + y * 13) & 1) === 1;
        if (isMarrowCrypt && redDef0) {
          ov.set(i, alt ? redDef1 : redDef0);
          M.stats.wallMarrowRed++;
          M.stats.wallHarmonized++;
        } else if (isPale && stoneRep0) {
          ov.set(i, alt ? stoneRep1 : stoneRep0);
          M.stats.wallHarmonized++;
        }
      }

      if (ov.size > 0) {
        wOV = ov;
        wVer++;
      }
    }

    function hookM34V(force) {
      if (typeof M34V === 'undefined') return wHooked;
      if (wHooked && !force) return wHooked;
      if (wHooked) {
        const cd = Object.getOwnPropertyDescriptor(M34V, 'w');
        if (cd && cd.get === wMyGet) return wHooked;
        if (wLayerGen > 60) return wHooked;
      }
      const gen = ++wLayerGen;
      const desc = Object.getOwnPropertyDescriptor(M34V, 'w') || { value: null, writable: true };
      let raw = desc.value === undefined ? null : desc.value;
      const pg = desc.get, ps = desc.set;
      const myUp = () => (pg ? pg.call(M34V) : raw);
      let lp = null, lv = -1, out = null;

      Object.defineProperty(M34V, 'w', {
        configurable: true,
        enumerable: true,
        set(v) { if (ps) ps.call(M34V, v); else raw = v; },
        get: wMyGet = function () {
          const prev = myUp();
          if (gen !== wLayerGen) return prev;
          try { buildWallOverrides(); } catch (e) { fail('wallBuild', e); }
          if (!wOV || !wOV.size) return prev;
          const N = MW * MH;
          if (!N) return prev;
          if (prev === lp && lv === wVer && out && out.length === N) return out;
          lp = prev; lv = wVer;
          out = (prev && prev.length === N) ? Array.prototype.slice.call(prev) : new Array(N).fill(null);
          wOV.forEach((def, idx) => {
            if (!out[idx] || !out[idx].tall) out[idx] = def;
          });
          return out;
        }
      });
      wHooked = true;
      return true;
    }

    M._wallCount = () => (wOV ? wOV.size : 0);

    let wPolls = 0;
    const pollW = () => {
      try { hookM34V(true); } catch (e) { fail('pollW', e); }
      if (++wPolls < 40) setTimeout(pollW, wPolls < 15 ? 250 : 600);
    };
    setTimeout(pollW, 180);
  }

  // ============================================================================
  // PART 4: TASTEFUL PROP DENSITY RESTRAINT (?fndS56props=0)
  // ============================================================================
  // Deterministically thins decorative coffins & floor clutter at sprite-collection time
  // across Stages 2-10 (Stage 1 untouched as benchmark; min ~3-tile spacing, max 1 decorative coffin per room).
  // 100% protects functional props: p_m38reliq, pickups, lights/torches, shrines, interactables, Stage 2 lore coffin (fndz.js:34).
  let propLv = null, propSolid = null;
  let propDropSet = null; // Set<string> of "tex|qx|qy" deterministically chosen to drop
  let chapelSpots = null; // array of { x, y } for fndV chapel rooms (protects Stage 2 lore coffin & chapel headstones)

  function propKey(tex, x, y) {
    return tex + '|' + Math.round(x * 4) + '|' + Math.round(y * 4);
  }

  function roomBucketOf(x, y) {
    if (typeof LEVEL !== 'undefined' && LEVEL && Array.isArray(LEVEL.rooms)) {
      for (let i = 0; i < LEVEL.rooms.length; i++) {
        const r = LEVEL.rooms[i];
        if (!r) continue;
        const x0 = r.x0 !== undefined ? r.x0 : r.x;
        const y0 = r.y0 !== undefined ? r.y0 : r.y;
        const x1 = r.x1 !== undefined ? r.x1 : (x0 + (r.w || 6));
        const y1 = r.y1 !== undefined ? r.y1 : (y0 + (r.h || 6));
        if (x >= x0 - 0.5 && x <= x1 + 0.5 && y >= y0 - 0.5 && y <= y1 + 0.5) return 'R' + i;
      }
    }
    return 'G' + Math.floor(x / 7) + ',' + Math.floor(y / 7);
  }

  function refreshPropPlan() {
    if (typeof LEVEL === 'undefined' || !LEVEL || typeof SOLID === 'undefined') return;
    if (LEVEL === propLv && SOLID === propSolid) return;
    propLv = LEVEL;
    propSolid = SOLID;
    propDropSet = new Set();
    chapelSpots = [];

    if (typeof RUN !== 'undefined' && RUN && RUN.hub) return;
    // Skip Stage 1 (visual benchmark!)
    if (curStageNum() <= 1) return;

    // Collect chapel spots (Stage 2 lore coffin fndz.js:34 + every stage's quiet chapel)
    try {
      const V = LEVEL.fndV;
      if (V && Array.isArray(V.rooms)) {
        for (let i = 0; i < V.rooms.length; i++) {
          const r = V.rooms[i];
          if (r && r.k === 'chapel' && r.P) {
            const n = r.n || 4;
            const pt = r.P(n / 2, n - 0.32);
            if (pt && pt.length >= 2) chapelSpots.push({ x: pt[0], y: pt[1] });
          }
        }
      }
    } catch (e) { }

    const isNearChapel = (x, y) => {
      for (let i = 0; i < chapelSpots.length; i++) {
        const dx = x - chapelSpots[i].x, dy = y - chapelSpots[i].y;
        if (dx * dx + dy * dy < 16) return true;
      }
      return false;
    };

    // Gather all decorative coffins & floor clutter candidates deterministically from M34, M61, LEVEL.props
    const coffins = [];
    const clutter = [];

    try {
      const D = window.M34 && M34.cur ? M34.cur() : (LEVEL.m34 || null);
      if (D && Array.isArray(D.props)) {
        for (let i = 0; i < D.props.length; i++) {
          const p = D.props[i];
          if (!p) continue;
          if (p.t === 'coffin') coffins.push({ tex: 'm34_coffin', x: p.x, y: p.y });
        }
      }
    } catch (e) { }

    try {
      const DL = window.M61 && M61.dressList ? M61.dressList() : null;
      if (Array.isArray(DL)) {
        for (let i = 0; i < DL.length; i++) {
          const d = DL[i];
          if (!d) continue;
          if (d.tex === 'm34_coffin') coffins.push({ tex: 'm34_coffin', x: d.x, y: d.y });
          else if (d.tex === 'bonescatter' || d.tex === 'p_grave') clutter.push({ tex: d.tex, x: d.x, y: d.y });
        }
      }
    } catch (e) { }

    if (Array.isArray(LEVEL.props)) {
      for (let i = 0; i < LEVEL.props.length; i++) {
        const pr = LEVEL.props[i];
        if (!pr) continue;
        if (pr.type === 'bones') clutter.push({ tex: 'bonescatter', x: pr.x, y: pr.y });
      }
    }

    // Sort deterministically by (qx, qy) so thinning is 100% reproducible and camera-independent
    const cmp = (a, b) => (Math.round(a.x * 4) - Math.round(b.x * 4)) || (Math.round(a.y * 4) - Math.round(b.y * 4));
    coffins.sort(cmp);
    clutter.sort(cmp);

    // Thin decorative coffins: max 1 per room AND min 3.0-tile spacing (never drop chapel lore coffin)
    const keptCoffins = [];
    const coffinRooms = new Set();
    for (let i = 0; i < coffins.length; i++) {
      const c = coffins[i];
      if (isNearChapel(c.x, c.y)) { keptCoffins.push(c); continue; }
      const rb = roomBucketOf(c.x, c.y);
      let drop = coffinRooms.has(rb);
      if (!drop) {
        for (let j = 0; j < keptCoffins.length; j++) {
          const dx = c.x - keptCoffins[j].x, dy = c.y - keptCoffins[j].y;
          if (dx * dx + dy * dy < 9.0) { drop = true; break; }
        }
      }
      if (drop) propDropSet.add(propKey(c.tex, c.x, c.y));
      else { coffinRooms.add(rb); keptCoffins.push(c); }
    }

    // Thin decorative floor clutter (bonescatter, p_grave): min 3.0-tile spacing
    const keptClutter = [];
    for (let i = 0; i < clutter.length; i++) {
      const c = clutter[i];
      if (isNearChapel(c.x, c.y)) { keptClutter.push(c); continue; }
      let drop = false;
      for (let j = 0; j < keptClutter.length; j++) {
        const dx = c.x - keptClutter[j].x, dy = c.y - keptClutter[j].y;
        if (dx * dx + dy * dy < 9.0) { drop = true; break; }
      }
      if (drop) propDropSet.add(propKey(c.tex, c.x, c.y));
      else keptClutter.push(c);
    }
  }

  // ============================================================================
  // SHARED OUTER collectSprites WRAPPER (Parts 1, 2 & 4 - zero allocations!)
  // ============================================================================
  if (animOn || floatOn || propsOn) {
    let myCS = null;
    function wrapCS() {
      if (typeof collectSprites !== 'function' || collectSprites === myCS) return false;
      const orig = collectSprites;
      const wrapped = function (cam) {
        if (myCS !== wrapped) return orig.apply(this, arguments);
        const S = orig.apply(this, arguments);
        try {
          if (!S || !S.length || !cam || typeof G === 'undefined' || G.state === 'title') return S;
          const cdx = Math.cos(cam.ang), cdy = Math.sin(cam.ang);
          const T = (typeof Engine !== 'undefined' && Engine.tex) ? Engine.tex : null;
          if (floatOn) refreshFloatCache();
          if (propsOn) refreshPropPlan();
          const hasElev = floatOn && elevFixtures && elevFixtures.length > 0;
          const doProps = propsOn && propDropSet && propDropSet.size > 0;

          let w = 0;
          for (let i = 0; i < S.length; i++) {
            const s = S[i];
            if (!s) continue;

            // Ground braziers/candelabras that game.js hardcoded to z: 0/0.35/0.62/0.86
            if (hasElev && !s.ent && (s.tex === 'sconce' || s.tex === 'candelabra' || s.tex === 'glow_w' || (s.tex && (s.tex.indexOf('flame') === 0 || s.tex.indexOf('gflame') === 0)))) {
              if (s.z >= -0.05 && s.z <= 0.90) {
                for (let fi = 0; fi < elevFixtures.length; fi++) {
                  const ef = elevFixtures[fi];
                  const dx = s.x - ef.x, dy = s.y - ef.y;
                  if (dx * dx + dy * dy < 0.08) {
                    s.z += ef.bz;
                    M.stats.brazierGrounded++;
                    break;
                  }
                }
              }
            }

            // Part 4: Tasteful deterministic prop thinning (never touch functional props, p_m38reliq, dim===1 lore coffin, tinted corpse remains)
            if (doProps && !s.ent && !s.dim && !s.tint && s.rot === undefined) {
              const tx = s.tex;
              if (tx === 'p_m38reliq' || tx === 'p_reliq' || tx === 'font' || tx === 'sconce' || tx === 'candelabra' || tx === 'p_m14candles') {
                M.stats.propsProtected++;
              } else if (tx === 'm34_coffin' || tx === 'bonescatter' || tx === 'p_grave') {
                if (propDropSet.has(propKey(tx, s.x, s.y))) {
                  M.stats.propsThinned++;
                  continue; // drop in-place
                } else {
                  M.stats.propsKept++;
                }
              }
            }

            // Compute camera depth once
            const dep = (s.dep !== undefined) ? s.dep : ((s.x - cam.x) * cdx + (s.y - cam.y) * cdy);
            const isNavBeacon = s.tex === 'glow_w' && s.add && s.h > 2.5;

            // Part 2: Guard m37 pickup contact shadows against void cells
            if (floatOn && s.tex === 'glow_w' && s.soft && s.tint && s.tint[0] === 8 && s.tint[2] === 16) {
              if (typeof floorAt === 'function') {
                const fz = floorAt(s.x, s.y);
                if (fz < -10 || fz > 50) { M.stats.shadowVoidSkipped++; continue; }
              }
            }

            // Part 2: Open-sky / rooftop smooth distance fade (15-23 tiles) & cull (> 24 tiles) — check before DDA!
            if (floatOn && isOpenSky && dep > 15 && !isNavBeacon) {
              if (dep >= 23) {
                M.stats.skyCulled++;
                continue;
              }
              const fade = (23 - dep) / 8;
              s.alpha = (s.alpha === undefined ? 1 : s.alpha) * (fade < 0 ? 0 : fade > 1 ? 1 : fade);
              M.stats.skyFaded++;
            }

            // Part 2: Distant sprite 2D solid-wall DDA line-of-sight cull (depth > 7) — skip DDA if outside horizontal FOV
            if (floatOn && dep > 7 && !isNavBeacon) {
              const lat = -(s.x - cam.x) * cdy + (s.y - cam.y) * cdx;
              if (Math.abs(lat) < dep * 1.15 + (s.w || 1) + 0.5 && isSolidOccluded(cam.x, cam.y, s.x, s.y)) {
                M.stats.losCulled++;
                continue;
              }
            }

            // Part 1: Final safety check on enemy sprite texture existence
            if (animOn && s.ent && T && s.tex && !T[s.tex]) {
              // Avoid missing texture crash/invisible sprite
              const at = s.tex.indexOf('@');
              if (at > 0) {
                const base = s.tex.slice(0, at);
                if (T[base]) { s.tex = base; M.stats.texFallback++; }
              }
            }

            S[w++] = s;
          }
          if (w !== S.length) S.length = w;
        } catch (er) { fail('cs', er); }
        return S;
      };
      cp(orig, wrapped);
      wrapped._fndS56 = 1;
      collectSprites = wrapped;
      myCS = wrapped;
      return true;
    }

    let csPolls = 0;
    const pollCS = () => {
      try { wrapCS(); } catch (e) { fail('pollCS', e); }
      if (++csPolls < 50) setTimeout(pollCS, csPolls < 20 ? 250 : 600);
    };
    setTimeout(pollCS, 150);
  }
})();
