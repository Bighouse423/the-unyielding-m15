'use strict';
// fndS54a - HUB EMBERBRAND FIRE CLEANUP + NEXT-LEVEL ANIMATION PASS
// 1. Hub Emberbrand Fire Fix (?fndS54hub=0):
//    In the Hub (RUN.on === false, G.state === 'play'), Emberbrand's Stage-2 charged beam (m22c.js)
//    drops floor fire patches via M13.C.addFire(x, y, 2.0), which m13c.js collectSprites renders
//    unconditionally, while m13c.js tick(dt) exits early whenever !RUN.on. As a result, fire patches
//    in the Hub stayed at f.t === 0 forever. We tick and expire M13.C.fires (and any stray M13.C.axes)
//    on their exact normal 2.0s lifetime when !RUN.on && G.state === 'play', with deterministic ember
//    sparks and zero heap allocations, and clear stale fires on enterHub.
// 2. Animation Upgrade Pass (?fndS54anim=0):
//    Layers cleanly on top of fndS51a (enemies) and FNDA3 / M64D (first-person weapon & shield):
//    - Enemies: 3-phase windup coil & tension tremor, ease-out-quart strike acceleration + pre-allocated
//      heavy-swing afterimage silhouette (max 4, zero allocs), damped-spring recovery settle,
//      archetype-distinct idle breathing/hover/prowl cadence, sharper hit-recoil & stagger tilt.
//    - First-person weapon & shield: weapon-weight anticipation pull-back, mid-swing velocity punch,
//      impact hit-stop recoil bounce, damped weight-tuned follow-through settle, charged-attack
//      tension & energy tremor, movement/landing inertia, and shield block/bash spring polish.
// Switches: ?fndS54=0 (all off), ?fndS54hub=0 (hub fire fix off), ?fndS54anim=0 (anim pass off).
(function () {
  const Q = location.search || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS54');
  const M = window.FNDS54 = {
    v: 'fndS54a',
    on: !off,
    k: {
      hub: !off && !z('fndS54hub'),
      anim: !off && !z('fndS54anim')
    },
    n: {
      hubFireTicks: 0,
      hubFireExpired: 0,
      hubClear: 0,
      enemyAnim: 0,
      afterimage: 0,
      wpnAnim: 0,
      shdAnim: 0
    },
    err: []
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    k: Object.assign({}, M.k),
    n: Object.assign({}, M.n),
    err: M.err.slice()
  });
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const TAU = Math.PI * 2;

  // Deterministic local phase helper (never calls Math.random)
  let detSeed = 1337;
  function detNext() {
    detSeed = (detSeed * 1664525 + 1013904223) >>> 0;
    return detSeed / 4294967296;
  }

  // =========================================================================
  // PART 1: HUB EMBERBRAND FIRE CLEANUP (M.k.hub)
  // =========================================================================
  let hubEmberAcc = 0;
  function tickHubM13(dt) {
    if (!M.k.hub) return;
    if (typeof RUN === 'undefined' || RUN.on) return; // m13c.js handles active runs
    if (typeof G === 'undefined') return;
    const C = window.M13 && M13.C;
    if (!C) return;

    // Clear stale effects when not playing or paused
    if (G.state !== 'play') {
      if (G.state !== 'pause') {
        if (C.fires && C.fires.length) { C.fires.length = 0; M.n.hubClear++; }
        if (C.axes && C.axes.length) { C.axes.length = 0; }
      }
      return;
    }

    const d = clamp(dt || 0.016, 0, 0.05);
    const fires = C.fires;
    if (fires && fires.length) {
      M.n.hubFireTicks++;
      hubEmberAcc += d * 8;
      const emit = hubEmberAcc >= 1;
      if (emit) hubEmberAcc -= Math.floor(hubEmberAcc);
      const canEmit = emit && typeof addP === 'function' && typeof RGB === 'function';

      for (let i = fires.length - 1; i >= 0; i--) {
        const f = fires[i];
        if (!f) { fires.splice(i, 1); continue; }
        f.t = (f.t || 0) + d;
        const dur = f.dur > 0 ? f.dur : 2.0;
        if (f.t >= dur) {
          fires.splice(i, 1);
          M.n.hubFireExpired++;
          continue;
        }
        if (canEmit && (i & 1) === (detSeed & 1)) {
          const ox = (detNext() - 0.5) * 0.4;
          const oy = (detNext() - 0.5) * 0.4;
          const vz = 0.8 + detNext() * 1.0;
          addP({
            k: 'ember',
            x: f.x + ox,
            y: f.y + oy,
            z: (f.z || 0) + 0.1,
            vx: 0,
            vy: 0,
            vz: vz,
            size: 0.04,
            col: RGB(255, 150, 40),
            life: 0.5
          });
        }
      }
    }

    const axes = C.axes;
    if (axes && axes.length) {
      for (let i = axes.length - 1; i >= 0; i--) {
        const a = axes[i];
        if (!a) { axes.splice(i, 1); continue; }
        a.t = (a.t || 0) + d;
        if (a.t > 4) axes.splice(i, 1);
      }
    }
  }

  let hookedHaz = null;
  function wrapHubHooks() {
    if (!M.k.hub) return;
    if (!hookedHaz && typeof updateHazards === 'function') {
      const prev = updateHazards;
      const wrapped = function (dt) {
        const r = prev.apply(this, arguments);
        try { tickHubM13(dt); } catch (e) { fail('hubTick', e); }
        return r;
      };
      hookedHaz = wrapped;
      for (const p in prev) if (!(p in wrapped)) try { wrapped[p] = prev[p]; } catch (er) { }
      updateHazards = wrapped;
    }
    if (typeof enterHub === 'function' && !enterHub._fndS54) {
      const prevEH = enterHub;
      const wrappedEH = function () {
        const r = prevEH.apply(this, arguments);
        try {
          if (window.M13 && M13.C) {
            if (M13.C.fires && M13.C.fires.length) { M13.C.fires.length = 0; M.n.hubClear++; }
            if (M13.C.axes && M13.C.axes.length) { M13.C.axes.length = 0; }
          }
        } catch (e) { fail('enterHub', e); }
        return r;
      };
      wrappedEH._fndS54 = true;
      for (const p in prevEH) if (!(p in wrappedEH)) try { wrappedEH[p] = prevEH[p]; } catch (er) { }
      wrappedEH._fndS54 = true;
      enterHub = wrappedEH;
    }
  }

  // =========================================================================
  // PART 2: NEXT-LEVEL ANIMATION UPGRADE PASS (M.k.anim)
  // =========================================================================

  // Archetype classifier (cached, zero per-frame allocations)
  const ARCH = Object.create(null);
  function archOf(type, d) {
    const c = ARCH[type];
    if (c) return c;
    const t = String(type || '').toLowerCase();
    let a = 'biped';
    if (/ghost|voidshade|wisp|wraith|spirit|phantom|shade/.test(t) || (d && d.mat === 'ecto')) a = 'float';
    else if ((d && d.fly) || /bat|imp|gargoyle|crow|murder|matriarch/.test(t)) a = 'fly';
    else if (/spider|brood/.test(t)) a = 'spider';
    else if (/hellhound|cerberax|alphawolf|werewolf|hound|leaper|stalker/.test(t)) a = 'beast';
    else if (/colossus|minotaur|assembler|forgefather|bastion|ferrum|cistern|roofer/.test(t)) a = 'heavy';
    else if (/zombie|ghoul|thrall|drowned|gravedigger|slag|leech/.test(t)) a = 'shamble';
    else if (/witch|lich|acolyte|cantor|abbess|herald|horologist|soulwright|osssaint|boghag|vigil|penance|knell|wclone|phyl/.test(t)) a = 'caster';
    else if ((d && d.ranged) || /arbalest|hurler|huntmaster|bellringer/.test(t)) a = 'ranged';
    ARCH[type] = a;
    return a;
  }

  // Pre-allocated pool of 4 afterimage sprite slots (zero per-frame heap allocations)
  const GHOST_MAX = 4;
  const GHOSTS = [];
  for (let i = 0; i < GHOST_MAX; i++) {
    GHOSTS.push({
      tex: '', x: 0, y: 0, z: 0, w: 1, h: 1,
      flip: false, alpha: 0.24, add: false, lit: false, glow: 0.12,
      lean: 0, skew: 0, dep: 0, tint: null
    });
  }
  const TINT_HEAVY = [255, 195, 140, 1];
  const TINT_ECTO = [150, 235, 255, 1];
  const TINT_STD = [230, 200, 185, 1];

  let hookedEV = null;
  function wrapEnemyVisual() {
    if (!M.k.anim) return;
    if (hookedEV || typeof enemyVisual !== 'function') return;
    const prev = enemyVisual;
    const wrapped = function (e) {
      const v = prev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || e.hidden) return v;
        const st = e.state;
        if (st === 'down' || (e.riseT !== undefined && e.riseT < 1)) return v;

        const d = e.d;
        const arch = archOf(e.type, d);
        const t = e.t || (typeof G !== 'undefined' ? G.t : 0) || 0;
        const id = e.id || 0;
        const side = e.side || 1;
        const bossScale = d.boss ? 0.72 : 1.0;

        M.n.enemyAnim++;

        if (st === 'windup') {
          const dur = d.windup > 0 ? d.windup : 0.6;
          const k = clamp((e.st || 0) / dur, 0, 1);
          // Phase 1 (0..0.38): grounded gather / squash coil
          // Phase 2 (0.38..0.88): taut peak hold + electric muscular tremor
          // Phase 3 (0.88..1.0): pre-release forward micro-snap
          if (k < 0.38) {
            const p = Math.sin((k / 0.38) * Math.PI);
            v.h *= 1 - 0.042 * p * bossScale;
            v.w *= 1 + 0.036 * p * bossScale;
            v.lean = (v.lean || 0) - 0.045 * p;
          } else if (k < 0.88) {
            const h = (k - 0.38) / 0.50;
            const tension = h * h;
            const tremor = Math.sin(t * 44 + id * 2.1) * 0.011 * tension * bossScale;
            v.h *= 1 + 0.035 * tension * bossScale;
            v.w *= 1 - 0.022 * tension * bossScale;
            v.lean = (v.lean || 0) - 0.06 * tension + tremor;
            v.skew = (v.skew || 0) - side * 0.028 * tension + tremor * 0.7;
          } else {
            const r = (k - 0.88) / 0.12;
            v.lean = (v.lean || 0) + 0.085 * r;
            v.skew = (v.skew || 0) + side * 0.035 * r;
          }
        } else if (st === 'strike' || st === 'cast') {
          const dur = d.strike > 0 ? d.strike : 0.25;
          const k = clamp((e.st || 0) / dur, 0, 1);
          // Sharp ease-out-quart snap through the impact arc
          const u = clamp(k * 2.2, 0, 1);
          const inv = 1 - u;
          const snap = (1 - inv * inv * inv * inv) * (1 - k * 0.55);
          v.lean = (v.lean || 0) + 0.095 * snap * bossScale;
          v.skew = (v.skew || 0) + side * 0.045 * snap * bossScale;
          v.w *= 1 + 0.038 * snap * bossScale;
          v.h *= 1 - 0.026 * snap * bossScale;
        } else if (st === 'recover') {
          const dur = d.recover > 0 ? d.recover : 0.6;
          const k = clamp((e.st || 0) / dur, 0, 1);
          // Damped harmonic spring settle back into stance
          const damp = Math.exp(-k * 5.2) * Math.cos(k * 9.4);
          v.lean = (v.lean || 0) + 0.065 * damp * bossScale;
          v.skew = (v.skew || 0) + side * 0.025 * damp * bossScale;
          v.h *= 1 - 0.022 * damp * bossScale;
          v.w *= 1 + 0.018 * damp * bossScale;
        } else if (st === 'stagger' || (e.staggerT && e.staggerT > 0)) {
          // Pronounced off-balance stagger tilt
          const wob = Math.sin(t * 14 + id * 1.7);
          v.skew = (v.skew || 0) + wob * 0.085;
          v.lean = (v.lean || 0) - 0.09 + Math.cos(t * 11 + id) * 0.035;
          v.h *= 0.96;
          v.w *= 1.03;
        } else {
          // Archetype-distinct idle / prowl / hover breathing cadence
          const ph = id * 1.37;
          if (arch === 'heavy') {
            const br = Math.pow(0.5 + 0.5 * Math.sin(t * 1.75 + ph), 1.7);
            v.h *= 1 + 0.022 * br;
            v.w *= 1 + 0.016 * br;
          } else if (arch === 'beast' || arch === 'spider') {
            const pr = Math.sin(t * 3.4 + ph);
            v.h *= 1 - 0.022 * (0.5 + 0.5 * pr);
            v.w *= 1 + 0.020 * (0.5 + 0.5 * pr);
            v.skew = (v.skew || 0) + Math.cos(t * 1.7 + ph) * 0.018;
          } else if (arch === 'float' || arch === 'caster') {
            v.z += Math.sin(t * 2.3 + ph) * 0.028;
            v.skew = (v.skew || 0) + Math.sin(t * 1.15 + ph) * 0.024;
          } else if (arch === 'fly') {
            v.z += Math.sin(t * 6.8 + ph) * 0.024;
            v.skew = (v.skew || 0) + Math.sin(t * 3.4 + ph) * 0.028;
          } else if (arch === 'shamble') {
            v.skew = (v.skew || 0) + Math.sin(t * 2.1 + ph) * 0.032;
            v.h *= 1 - 0.015 * Math.abs(Math.sin(t * 2.1 + ph));
          } else {
            // Biped / ranged: asymmetric inhale-exhale breathing
            const br = Math.pow(0.5 + 0.5 * Math.sin(t * 2.3 + ph), 1.6);
            v.h *= 1 + 0.018 * br;
            v.w *= 1 + 0.010 * br;
          }
        }

        // Crisp impact recoil on hit (stacks cleanly on non-strike states)
        if (e.hurtT > 0) {
          const hk = clamp(e.hurtT / 0.18, 0, 1);
          const hk2 = hk * hk;
          v.lean = (v.lean || 0) - 0.11 * hk2;
          v.skew = (v.skew || 0) - side * 0.055 * hk2;
          v.w *= 1 + 0.055 * hk2 * bossScale;
          v.h *= 1 - 0.048 * hk2 * bossScale;
        }
      } catch (er) {
        fail('enemyVisual', er);
      }
      return v;
    };
    hookedEV = wrapped;
    for (const p in prev) if (!(p in wrapped)) try { wrapped[p] = prev[p]; } catch (er) { }
    enemyVisual = wrapped;
  }

  // Heavy-swing afterimage silhouette in collectSprites (max 4, pre-allocated)
  let hookedCS = null;
  function wrapCollectSprites() {
    if (!M.k.anim) return;
    if (hookedCS || typeof collectSprites !== 'function') return;
    const prev = collectSprites;
    const wrapped = function (cam) {
      const S = prev.apply(this, arguments);
      try {
        if (!S || !S.length || typeof G === 'undefined' || !G.enemies || !G.enemies.length) return S;
        if (typeof GFX !== 'undefined' && GFX.q < 1) return S;
        let used = 0;
        const n = G.enemies.length;
        for (let i = 0; i < n && used < GHOST_MAX; i++) {
          const e = G.enemies[i];
          if (!e || !e.alive || e.hidden || e.state !== 'strike' || !e.d) continue;
          const dur = e.d.strike > 0 ? e.d.strike : 0.25;
          const k = (e.st || 0) / dur;
          if (k < 0.04 || k > 0.78) continue;
          // Find this enemy's sprite in S (tagged with sp.ent === 1)
          let src = null;
          let srcIdx = -1;
          for (let j = 0; j < S.length; j++) {
            const sp = S[j];
            if (sp && sp.ent === 1 && sp.tex && Math.abs(sp.x - e.x) < 0.55 && Math.abs(sp.y - e.y) < 0.55) {
              src = sp;
              srcIdx = j;
              break;
            }
          }
          if (!src) continue;
          const g = GHOSTS[used++];
          const fade = Math.sin(((k - 0.04) / 0.74) * Math.PI);
          const arch = archOf(e.type, e.d);
          // Offset slightly back from player camera line / strike vector
          const dx = cam ? (e.x - cam.x) : 0;
          const dy = cam ? (e.y - cam.y) : 0;
          const dist = Math.hypot(dx, dy) || 1;
          const back = 0.14;
          const lat = (e.side || 1) * 0.11;
          g.tex = src.tex;
          g.x = src.x + (dx / dist) * back - (dy / dist) * lat;
          g.y = src.y + (dy / dist) * back + (dx / dist) * lat;
          g.z = src.z + 0.02;
          g.w = src.w * 1.03;
          g.h = src.h * 0.99;
          g.flip = !!src.flip;
          g.alpha = 0.24 * fade;
          g.add = false;
          g.lit = false;
          g.glow = 0.10;
          g.lean = (src.lean || 0) * 0.45;
          g.skew = (src.skew || 0) * 0.45;
          g.tint = arch === 'float' ? TINT_ECTO : (arch === 'heavy' || e.d.boss) ? TINT_HEAVY : TINT_STD;
          g.dep = (src.dep || dist) + 0.12;
          S.splice(srcIdx, 0, g);
          M.n.afterimage++;
        }
      } catch (er) {
        fail('afterimage', er);
      }
      return S;
    };
    hookedCS = wrapped;
    for (const p in prev) if (!(p in wrapped)) try { wrapped[p] = prev[p]; } catch (er) { }
    collectSprites = wrapped;
  }

  // ---- First-Person Weapon Animation Upgrade (wraps FNDA3.settle, zero allocs) ----
  const POSE_OUT = [408, 216, -0.72, 1];
  let prevSwT = 0;
  let prevBlood = 0;
  let impactKick = 0;
  let lastT = 0;
  let inertiaX = 0;
  let inertiaY = 0;
  let inertiaR = 0;
  let wasSwinging = false;
  let settleT0 = -1;
  let settleWeight = 1.0;

  function weaponWeight() {
    if (typeof P === 'undefined' || !P.wpn) return 1.0;
    const w = P.wpn.sword || 'base';
    const m = P.mods || {};
    if (m.m20maul || m.m20forge || m.m20spade || w === 'axe' || w === 'great' || w === 'skull') return 1.32;
    if (w === 'rapier' || w === 'crimson') return 0.78;
    return 1.0;
  }

  let hookedSettle = null;
  function wrapWeaponSettle() {
    if (!M.k.anim) return;
    if (hookedSettle || !window.FNDA3 || typeof FNDA3.settle !== 'function') return;
    const prev = FNDA3.settle;
    const wrapped = function (pose, active, t) {
      const base = prev.apply(this, arguments);
      try {
        if (!base || typeof P === 'undefined') return base;
        const dt = lastT > 0 ? clamp(t - lastT, 0, 0.05) : 0.016;
        lastT = t;

        let x = base[0];
        let y = base[1];
        let r = base[2];
        let sc = base[3];
        const wt = weaponWeight();
        M.n.wpnAnim++;

        // 1. Movement & landing inertia spring (subtle, never obscures center aim)
        const ca = Math.cos(P.ang || 0);
        const sa = Math.sin(P.ang || 0);
        const vx = P.vx || 0;
        const vy = P.vy || 0;
        const sideVel = -vx * sa + vy * ca;
        const fwdVel = vx * ca + vy * sa;
        const tgtX = clamp(-sideVel * 1.45 * wt, -11, 11);
        const tgtY = clamp(Math.abs(fwdVel) * 0.55 + (P.landDip || 0) * 55 * wt, -6, 14);
        const tgtR = clamp(-sideVel * 0.012 * wt, -0.075, 0.075);
        const kSpring = 1 - Math.exp(-dt * 12);
        inertiaX += (tgtX - inertiaX) * kSpring;
        inertiaY += (tgtY - inertiaY) * kSpring;
        inertiaR += (tgtR - inertiaR) * kSpring;

        if (!active) {
          x += inertiaX;
          y += inertiaY;
          r += inertiaR;
        } else {
          x += inertiaX * 0.35;
          y += inertiaY * 0.35;
        }

        // 2. Impact hit-stop / recoil bounce detection
        const blood = P.swordBlood || 0;
        if ((typeof G !== 'undefined' && G.hitStop > 0.005) || (blood - prevBlood > 0.05)) {
          impactKick = Math.max(impactKick, 1.0);
        }
        prevBlood = blood;
        if (impactKick > 0.001) {
          const ik = impactKick * impactKick;
          x += Math.sin(t * 95) * 3.2 * ik * wt;
          y += 4.5 * ik * wt;
          r -= 0.065 * ik * wt;
          sc += 0.032 * ik;
          impactKick = Math.max(0, impactKick - dt * 11.5);
        }

        // 3. Active swing anticipation pull-back & mid-swing velocity snap
        if (P.sw && !(typeof G !== 'undefined' && G.finisher)) {
          wasSwinging = true;
          settleT0 = -1;
          settleWeight = wt;
          const step = P.sw.step | 0;
          const dur = (typeof SWING !== 'undefined' && SWING[step] && SWING[step].dur) ? SWING[step].dur : 0.35;
          const st = clamp(P.sw.t / dur, 0, 1);
          if (st < 0.24) {
            // Crisp anticipation coil
            const ak = Math.sin((st / 0.24) * Math.PI);
            const dir = step === 1 ? -1 : 1;
            x += dir * 9.0 * ak * wt;
            y -= 5.5 * ak * wt;
            r += dir * 0.11 * ak * wt;
          } else if (st < 0.58) {
            // Snappy strike commitment & scale pop
            const sk = Math.sin(((st - 0.24) / 0.34) * Math.PI);
            const dir = step === 1 ? 1 : -1;
            x += dir * 6.5 * sk;
            y += 4.0 * sk;
            sc += 0.042 * sk * wt;
          }
          prevSwT = st;
        } else {
          // 4. Weight-tuned post-swing damped settle dip
          if (wasSwinging) {
            wasSwinging = false;
            settleT0 = t;
          }
          if (settleT0 >= 0) {
            const su = (t - settleT0) / (0.22 * settleWeight);
            if (su >= 1 || su < 0) {
              settleT0 = -1;
            } else {
              const damp = Math.exp(-su * 6.0) * Math.sin(su * Math.PI * 1.5);
              y += 5.5 * damp * settleWeight;
              r += 0.045 * damp * settleWeight;
            }
          }

          // 5. Charged-attack coil tension & energy tremor (m20f_moves / m22c)
          const ch = window.M20F_MOVES && M20F_MOVES.ch;
          if (ch && ch.t > 0.06 && !(typeof G !== 'undefined' && G.finisher)) {
            const c1 = clamp((ch.t - 0.06) / 0.44, 0, 1);
            const c2 = clamp((ch.t - 0.50) / 0.50, 0, 1);
            const ease = c1 * c1 * (3 - 2 * c1);
            const ready = c1 >= 0.98 ? 1 : 0;
            const trem = (ready ? (1.1 + c2 * 1.3) : (0.35 * ease));
            x += 18 * ease + 8 * c2 + Math.sin(t * 62) * trem;
            y += 9 * ease + 4 * c2 + Math.cos(t * 53) * trem * 0.7;
            r += 0.21 * ease + 0.09 * c2 + Math.sin(t * 48) * 0.012 * trem;
            sc += 0.035 * ease + 0.025 * c2;
          }
        }

        POSE_OUT[0] = x;
        POSE_OUT[1] = y;
        POSE_OUT[2] = r;
        POSE_OUT[3] = sc;
        return POSE_OUT;
      } catch (er) {
        fail('wpnSettle', er);
        return base;
      }
    };
    hookedSettle = wrapped;
    for (const p in prev) if (!(p in wrapped)) try { wrapped[p] = prev[p]; } catch (er) { }
    FNDA3.settle = wrapped;
  }

  // ---- Shield Animation Upgrade (wraps M64D.pose, zero allocs) ----
  const SHD_OUT = [0, 0, 0, 0];
  let hookedShd = null;
  function wrapShieldPose() {
    if (!M.k.anim) return;
    if (hookedShd || !window.M64D || typeof M64D.pose !== 'function') return;
    const prev = M64D.pose;
    const wrapped = function (r) {
      const base = prev.apply(this, arguments);
      try {
        let dx = base ? base[0] : 0;
        let dy = base ? base[1] : 0;
        let dr = base ? base[2] : 0;
        let ds = base ? base[3] : 0;
        if (typeof P !== 'undefined' && typeof G !== 'undefined') {
          const t = G.t || 0;
          M.n.shdAnim++;
          // Subtle breathing weight on shield arm
          const br = Math.sin(t * 2.1);
          dy += br * (1.2 - 0.5 * (r || 0));
          dr += Math.cos(t * 1.4) * 0.008;
          // Crisp bash anticipation & damped follow-through
          if (P.bash && P.bash.t >= 0) {
            const bk = clamp(P.bash.t / 0.38, 0, 1);
            if (bk < 0.22) {
              const p = Math.sin((bk / 0.22) * Math.PI);
              dx -= 8 * p;
              dy += 5 * p;
              dr -= 0.05 * p;
            } else if (bk < 0.62) {
              const p = Math.sin(((bk - 0.22) / 0.40) * Math.PI);
              dx += 10 * p;
              ds += 0.035 * p;
            } else {
              const u = (bk - 0.62) / 0.38;
              const damp = Math.exp(-u * 5.0) * Math.sin(u * Math.PI);
              dx -= 5 * damp;
              dy += 4 * damp;
            }
          }
          // Block impact absorption recoil
          if (P.blockShake > 0.02) {
            const bs = clamp(P.blockShake, 0, 1);
            dx -= 6 * bs;
            dy += 4 * bs;
            ds -= 0.025 * bs;
          }
        }
        SHD_OUT[0] = dx;
        SHD_OUT[1] = dy;
        SHD_OUT[2] = dr;
        SHD_OUT[3] = ds;
        return SHD_OUT;
      } catch (er) {
        fail('shdPose', er);
        return base;
      }
    };
    hookedShd = wrapped;
    for (const p in prev) if (!(p in wrapped)) try { wrapped[p] = prev[p]; } catch (er) { }
    M64D.pose = wrapped;
  }

  function installAll() {
    try { wrapHubHooks(); } catch (e) { fail('installHub', e); }
    try { wrapEnemyVisual(); } catch (e) { fail('installEV', e); }
    try { wrapCollectSprites(); } catch (e) { fail('installCS', e); }
    try { wrapWeaponSettle(); } catch (e) { fail('installWpn', e); }
    try { wrapShieldPose(); } catch (e) { fail('installShd', e); }
  }

  installAll();
  setTimeout(installAll, 0);
  setTimeout(installAll, 250);
  setTimeout(installAll, 1000);
})();
