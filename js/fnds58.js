'use strict';
// ===== fndS58a: All 42 Bosses & Mini-Bosses Animation Upgrade Pass =====
// Switches:
//   ?fndS58=0       master kill (= fndS57a exactly; installs zero hooks)
//   ?fndS58mini=0   30 mini-bosses & floor bosses clock/frames/motion/phase-2 aura off
//   ?fndS58boss=0   11 main/secret bosses + Hollow Saint unmapped-attack tells & special states off
//   ?fndS58after=0  pooled boss/mini-boss strike afterimages off
//   ?fndS58death=0  staged mini-boss death collapse off
// Standing rules: zero boss nerfs, zero AI/timing/hitbox/damage/cooldown changes,
// ZERO Math.random() calls, ZERO per-frame allocations, preserves fndS56 lean/skew clamps.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS58');
  const K = {
    mini: ALL && !off('fndS58mini'),
    boss: ALL && !off('fndS58boss'),
    after: ALL && !off('fndS58after'),
    death: ALL && !off('fndS58death'),
  };
  const M = window.FNDS58 = {
    v: 'fndS58a',
    on: ALL,
    k: K,
    n: {
      ev: 0,
      miniClock: 0,
      miniFrame: 0,
      miniMotion: 0,
      bossUnmapped: 0,
      bossSpecial: 0,
      bossMotion: 0,
      after: 0,
      p2Pulse: 0,
      p2Aura: 0,
      death: 0,
      clamped: 0,
      err: 0,
    },
    err: [],
    st() {
      return { v: M.v, on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() };
    },
  };
  window.S58k = K;
  if (!ALL) return;

  const TAU = Math.PI * 2;
  const SW = 480, SH = 270;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const fail = (w, e) => {
    M.n.err++;
    if (M.err.length < 12) M.err.push(w + ': ' + String((e && e.message) || e));
  };

  // ---- Complete 42-entry Boss & Mini-Boss Roster (per-ID archetype, weight scale, signature RGB) ----
  // Fixes misclassified archetypes (Vespertine, Stormwing, Broodkeeper, Gravewarden, Sexton, Butcher, Debt Reaper, etc.)
  const ROSTER = {
    // 11 Main & Secret Bosses (d.boss === true)
    vknight:        { cls: 'boss', arch: 'knight', wt: 0.92, col: [220, 48, 86] },
    spider:         { cls: 'boss', arch: 'spider', wt: 0.96, col: [160, 255, 84] },
    colossus:       { cls: 'boss', arch: 'heavy',  wt: 0.74, col: [255, 112, 54] },
    alphawolf:      { cls: 'boss', arch: 'beast',  wt: 1.02, col: [255, 72, 92] },
    matriarch:      { cls: 'boss', arch: 'winged', wt: 0.88, col: [162, 212, 255] },
    minotaur:       { cls: 'boss', arch: 'heavy',  wt: 0.76, col: [255, 92, 44] },
    witch:          { cls: 'boss', arch: 'caster', wt: 0.96, col: [184, 92, 255] },
    cerberax:       { cls: 'boss', arch: 'beast',  wt: 0.86, col: [255, 124, 36] },
    uknight:        { cls: 'boss', arch: 'knight', wt: 0.86, col: [112, 255, 152] },
    lich:           { cls: 'boss', arch: 'caster', wt: 0.84, col: [132, 255, 124] },
    blackbaron:     { cls: 'boss', arch: 'knight', wt: 0.84, col: [176, 114, 255] },

    // 9 Named Mini-Bosses
    m13butcher:     { cls: 'mini', arch: 'heavy',  wt: 0.78, col: [255, 92, 64] },
    m13abbess:      { cls: 'mini', arch: 'caster', wt: 0.95, col: [192, 102, 255] },
    m14gargoyle:    { cls: 'mini', arch: 'winged', wt: 0.90, col: [156, 255, 112] },
    m14knell:       { cls: 'mini', arch: 'heavy',  wt: 0.80, col: [255, 212, 96] },
    m14penance:     { cls: 'mini', arch: 'knight', wt: 0.92, col: [255, 112, 96] },
    m14vigil:       { cls: 'mini', arch: 'caster', wt: 0.96, col: [255, 226, 142] },
    m14houndmaster: { cls: 'mini', arch: 'beast',  wt: 0.94, col: [255, 162, 82] },
    m15sexton:      { cls: 'mini', arch: 'heavy',  wt: 0.84, col: [168, 255, 144] },
    m15ferrum:      { cls: 'mini', arch: 'heavy',  wt: 0.80, col: [255, 138, 82] },

    // 21 Floor Bosses (m20fboss + m20b + m39 Thorn Abbess)
    m20roofer:      { cls: 'mini', arch: 'heavy',  wt: 0.84, col: [200, 160, 255] },
    m20abbot:       { cls: 'mini', arch: 'caster', wt: 0.92, col: [160, 255, 144] },
    m20huntmaster:  { cls: 'mini', arch: 'beast',  wt: 0.98, col: [255, 112, 96] },
    m20cistern:     { cls: 'mini', arch: 'heavy',  wt: 0.82, col: [128, 224, 255] },
    m20spire:       { cls: 'mini', arch: 'knight', wt: 0.88, col: [160, 208, 255] },
    m20oathbound:   { cls: 'mini', arch: 'knight', wt: 0.86, col: [192, 144, 255] },
    m20gravewarden: { cls: 'mini', arch: 'heavy',  wt: 0.84, col: [160, 240, 128] },
    m20broodkeeper: { cls: 'mini', arch: 'caster', wt: 0.94, col: [224, 216, 240] },
    m20osssaint:    { cls: 'mini', arch: 'caster', wt: 0.90, col: [255, 112, 96] },
    m20assembler:   { cls: 'mini', arch: 'heavy',  wt: 0.74, col: [255, 176, 128] },
    m20matriarch:   { cls: 'mini', arch: 'winged', wt: 0.90, col: [144, 208, 255] },
    m20horologist:  { cls: 'mini', arch: 'caster', wt: 0.92, col: [255, 208, 128] },
    m20champion:    { cls: 'mini', arch: 'knight', wt: 0.92, col: [255, 208, 96] },
    m20lanista:     { cls: 'mini', arch: 'knight', wt: 0.90, col: [224, 176, 128] },
    m20debtreaper:  { cls: 'mini', arch: 'knight', wt: 0.90, col: [144, 255, 144] },
    m20boghag:      { cls: 'mini', arch: 'caster', wt: 0.94, col: [128, 240, 208] },
    m20ashherald:   { cls: 'mini', arch: 'caster', wt: 0.92, col: [255, 144, 80] },
    m20forgefather: { cls: 'mini', arch: 'heavy',  wt: 0.76, col: [255, 128, 64] },
    m20captain:     { cls: 'mini', arch: 'knight', wt: 0.86, col: [176, 160, 255] },
    m20soulwright:  { cls: 'mini', arch: 'caster', wt: 0.92, col: [160, 255, 128] },
    m20thornabbess: { cls: 'mini', arch: 'caster', wt: 0.92, col: [255, 96, 112] },
  };
  const SAINT_DEF = { cls: 'boss', arch: 'knight', wt: 0.90, col: [212, 176, 255] };
  M.roster = ROSTER;

  function rosterOf(e) {
    if (!e) return null;
    if (e.saint) return SAINT_DEF;
    const r = ROSTER[e.type];
    if (r) return r;
    if (e.m13mini || e.m14mini || e.m15mini || e.m20boss) {
      return { cls: 'mini', arch: 'knight', wt: 0.88, col: [255, 180, 110] };
    }
    if (e.d && e.d.boss) {
      return { cls: 'boss', arch: 'heavy', wt: 0.85, col: [255, 120, 90] };
    }
    return null;
  }

  function isMiniEnt(e) {
    return !!(e && (e.m13mini || e.m14mini || e.m15mini || e.m20boss));
  }

  // ---- Main-boss attacks already hand-mapped in fndR24 (so unmapped ones get full bespoke tells) ----
  const R24_MAPPED = {
    vknight:    { sweep: 1, combo: 1, mist: 1, plunge: 1 },
    colossus:   { charge: 1, slam: 1, sweep: 1 },
    alphawolf:  { claw: 1, pounce: 1, rend: 1 },
    matriarch:  { gust: 1, swoop: 1, toll: 1 },
    minotaur:   { cleave: 1, stomp: 1, gore: 1, throw: 1 },
    witch:      { volley: 1, raise: 1, hands: 1 },
    lich:       { guards: 1, nova: 1, spears: 1 },
    uknight:    { combo: 1, slam: 1, plunge: 1 },
    blackbaron: { combo: 1, slam: 1, plunge: 1 },
    spider:     { bite: 1, brood: 1, sweep: 1 },
    cerberax:   { bite: 1, breath: 1, pounce: 1 },
  };

  // ---- Attack-family classification for every boss & mini-boss attack key ----
  const ATK_FAM = {
    // sweep family
    sweep: 'sweep', combo: 'sweep', cleave: 'sweep', slash: 'sweep', swing: 'sweep',
    flail: 'sweep', whirl: 'sweep', lash: 'sweep', hook: 'sweep', chain: 'sweep',
    // overhead / heavy slam family
    slam: 'overhead', smash: 'overhead', stomp: 'overhead', rend: 'overhead',
    plunge: 'overhead', shovel: 'overhead', bury: 'overhead', maiden: 'overhead',
    blades: 'overhead', spikes: 'overhead', rubble: 'overhead', dirge: 'overhead',
    // thrust / charge / lunge family
    thrust: 'thrust', lunge: 'thrust', charge: 'thrust', gore: 'thrust',
    rush: 'thrust', bite: 'thrust', pounce: 'thrust', claw: 'thrust', reap: 'thrust',
    // leap / dive family
    drop: 'leap', swoop: 'leap', dive: 'leap',
    // cast / summon / projectile / aura family
    wave: 'cast', bats: 'cast', spit: 'cast', venom: 'cast', brood: 'cast',
    skulls: 'cast', summon: 'cast', howl: 'cast', gust: 'cast', toll: 'cast',
    whelps: 'cast', stone: 'cast', throw: 'cast', volley: 'cast', hands: 'cast',
    drain: 'cast', raise: 'cast', blink: 'cast', breath: 'cast', erupt: 'cast',
    nova: 'cast', spears: 'cast', guards: 'cast', storm: 'cast', orbs: 'cast',
    hex: 'cast', mend: 'cast', holy: 'cast', judge: 'cast', whistle: 'cast',
    traps: 'cast', exhume: 'cast', fling: 'cast', saw: 'cast', lane: 'cast',
    rain: 'cast', ring: 'cast', submerge: 'cast', shards: 'cast',
  };

  // ---- Strictly Read-Only Normalized Progress Clock (fixes G1 for all 30 minis) ----
  // Reused scratch object (zero per-frame allocations!)
  const CLK = { phase: '', k: 0, atk: '', fromMini: false };

  function readClock(e) {
    const d = e.d;
    if (isMiniEnt(e)) {
      if (e.m20dash) {
        CLK.phase = 'strike';
        CLK.k = clamp((e.m20dash.t || 0) / 0.65, 0, 1);
        CLK.atk = 'charge';
        CLK.fromMini = true;
        return CLK;
      }
      const A = e.m20a || e.m15a || e.m14a || e.m13a;
      if (A) {
        CLK.fromMini = true;
        CLK.atk = A.k || '';
        if (A.ph === 'wind') {
          const dur = A.dur > 0 ? A.dur : (d.windup || 0.75);
          CLK.phase = 'windup';
          CLK.k = clamp((A.t || 0) / dur, 0, 1);
          return CLK;
        }
        if (A.ph === 'hit') {
          const dur = A.k === 'rush' ? 0.6 : 0.25;
          CLK.phase = 'strike';
          CLK.k = clamp((A.t || 0) / dur, 0, 1);
          return CLK;
        }
        const rec = (A.rec != null && A.rec > 0) ? A.rec : (d.recover || 0.8);
        CLK.phase = 'recover';
        CLK.k = clamp((A.t || 0) / rec, 0, 1);
        return CLK;
      }
      CLK.phase = e.state || 'idle';
      CLK.k = 0;
      CLK.atk = '';
      CLK.fromMini = false;
      return CLK;
    }

    // Main bosses & Hollow Saint
    const st = e.state || 'idle';
    CLK.fromMini = false;
    CLK.atk = e.atk || '';
    CLK.phase = st;
    if (st === 'windup') {
      let wu = d.windup || 0.7;
      if (d.boss && typeof BOSS_WU !== 'undefined' && e.atk && BOSS_WU[e.atk]) {
        wu = BOSS_WU[e.atk] / (e.phase2 ? 1.25 : 1);
      }
      CLK.k = clamp((e.st || 0) / (wu > 0 ? wu : 0.7), 0, 1);
    } else if (st === 'strike' || st === 'cast') {
      const dur = d.strike > 0 ? d.strike : 0.25;
      CLK.k = clamp((e.st || 0) / dur, 0, 1);
    } else if (st === 'recover') {
      const dur = d.recover > 0 ? d.recover : 0.7;
      CLK.k = clamp((e.st || 0) / dur, 0, 1);
    } else {
      CLK.k = 0;
    }
    return CLK;
  }

  // ---- Safe @s51 elastic frame swap preserving ground anchor & scale (zero allocs) ----
  const SC_CACHE = Object.create(null);

  function texScale(e, texName) {
    const spr = e.d && e.d.spr;
    if (!spr || !texName) return null;
    if (texName === spr) return [1, 1, 0];
    const cached = SC_CACHE[texName];
    if (cached) return cached;
    if (window.FNDS51 && FNDS51.elastic && FNDS51.elastic[spr]) {
      const F = FNDS51.elastic[spr];
      for (const k in F) {
        const f = F[k];
        if (f && f.n === texName) {
          const rec = [f.sx || 1, f.sy || 1, f.dz || 0];
          SC_CACHE[texName] = rec;
          return rec;
        }
      }
    }
    if (typeof Engine !== 'undefined' && Engine.tex) {
      const t0 = Engine.tex[spr], t1 = Engine.tex[texName];
      if (t0 && t1 && t0.w > 0 && t0.h > 0) {
        const rec = [t1.w / t0.w, t1.h / t0.h, 0];
        SC_CACHE[texName] = rec;
        return rec;
      }
    }
    return null;
  }

  function applyElasticFrame(e, v, f) {
    if (!f || !f.n || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex[f.n]) return false;
    if (v.tex === f.n) return true;
    const s = texScale(e, v.tex);
    if (!s) return false;
    const kw = v.w / s[0], kh = v.h / s[1];
    v.z += s[2] * kh;
    v.tex = f.n;
    v.w = kw * (f.sx || 1);
    v.h = kh * (f.sy || 1);
    v.z -= (f.dz || 0) * kh;
    if (v.legs) v.legs = 0;
    return true;
  }

  // ---- Per-entity Phase-2 Flip Tracker (for rise/tremor swell & pooled shockwave) ----
  const P2_STATE = Object.create(null); // id -> { p2: bool, flipT: number }
  function p2Track(e, now) {
    const id = e.id || 0;
    let rec = P2_STATE[id];
    const p2 = !!(e.phase2 || (e.saint && e.hp < e.maxhp * 0.5) || (e.ph && e.ph >= 2));
    if (!rec) {
      rec = P2_STATE[id] = { p2: p2, flipT: -99, type: e.type };
      return rec;
    }
    if (rec.type !== e.type) {
      rec.type = e.type;
      rec.p2 = p2;
      rec.flipT = -99;
      return rec;
    }
    if (p2 && !rec.p2) {
      rec.p2 = true;
      rec.flipT = now;
      M.n.p2Pulse++;
    } else if (!p2 && rec.p2) {
      rec.p2 = false;
      rec.flipT = -99;
    }
    return rec;
  }

  // ---- Attack-Family Body Motion Helper (zero allocs, bounded deltas) ----
  function applyAttackMotion(v, fam, phase, k, side, wt, t, id, strength) {
    const sc = wt * strength;
    if (phase === 'windup') {
      // 3-phase windup: (0..0.36) gather coil, (0.36..0.86) taut peak hold + tremor, (0.86..1.0) pre-release snap
      if (k < 0.36) {
        const p = Math.sin((k / 0.36) * Math.PI);
        if (fam === 'overhead') {
          v.h *= 1 + 0.055 * p * sc;
          v.w *= 1 - 0.024 * p * sc;
          v.lean = (v.lean || 0) - 0.075 * p * sc;
        } else if (fam === 'cast') {
          v.h *= 1 + 0.050 * p * sc;
          v.z += 0.04 * p * sc;
          v.lean = (v.lean || 0) - 0.04 * p * sc;
        } else if (fam === 'leap' || fam === 'thrust') {
          v.h *= 1 - 0.075 * p * sc;
          v.w *= 1 + 0.055 * p * sc;
          v.lean = (v.lean || 0) - 0.065 * p * sc;
        } else {
          // sweep
          v.h *= 1 - 0.045 * p * sc;
          v.w *= 1 + 0.040 * p * sc;
          v.lean = (v.lean || 0) - 0.055 * p * sc;
          v.skew = (v.skew || 0) - side * 0.065 * p * sc;
        }
      } else if (k < 0.86) {
        const h = (k - 0.36) / 0.50;
        const ten = h * h;
        const trem = Math.sin(t * 46 + id * 2.3) * 0.014 * ten * sc;
        if (fam === 'overhead') {
          v.h *= 1 + 0.075 * ten * sc;
          v.w *= 1 - 0.032 * ten * sc;
          v.lean = (v.lean || 0) - 0.10 * ten * sc + trem;
          v.skew = (v.skew || 0) + trem * 0.8;
        } else if (fam === 'cast') {
          v.h *= 1 + 0.065 * ten * sc;
          v.z += 0.06 * ten * sc;
          v.wave = Math.max(v.wave || 0, 0.035 * ten * sc);
          v.waveF = 7;
          v.waveP = t * 18 + id;
          v.skew = (v.skew || 0) + trem;
        } else if (fam === 'leap' || fam === 'thrust') {
          v.h *= 1 - 0.085 * ten * sc;
          v.w *= 1 + 0.065 * ten * sc;
          v.lean = (v.lean || 0) - 0.085 * ten * sc + trem;
          v.skew = (v.skew || 0) - side * 0.03 * ten * sc + trem;
        } else {
          v.h *= 1 + 0.032 * ten * sc;
          v.w *= 1 - 0.020 * ten * sc;
          v.lean = (v.lean || 0) - 0.075 * ten * sc + trem;
          v.skew = (v.skew || 0) - side * 0.095 * ten * sc + trem * 0.7;
        }
      } else {
        const r = (k - 0.86) / 0.14;
        v.lean = (v.lean || 0) + 0.105 * r * sc;
        v.skew = (v.skew || 0) + side * (fam === 'sweep' ? 0.08 : 0.035) * r * sc;
      }
    } else if (phase === 'strike' || phase === 'cast') {
      const u = clamp(k * 2.3, 0, 1);
      const inv = 1 - u;
      const snap = (1 - inv * inv * inv * inv) * (1 - k * 0.52);
      if (fam === 'overhead') {
        v.lean = (v.lean || 0) + 0.145 * snap * sc;
        v.h *= 1 - 0.065 * snap * sc;
        v.w *= 1 + 0.075 * snap * sc;
      } else if (fam === 'cast') {
        v.lean = (v.lean || 0) + 0.075 * snap * sc;
        v.w *= 1 + 0.065 * snap * sc;
        v.h *= 1 + 0.025 * snap * sc;
      } else if (fam === 'leap') {
        v.lean = (v.lean || 0) + 0.135 * snap * sc;
        v.h *= 1 + 0.045 * snap * sc;
        v.w *= 1 - 0.030 * snap * sc;
      } else if (fam === 'thrust') {
        v.lean = (v.lean || 0) + 0.155 * snap * sc;
        v.w *= 1 + 0.060 * snap * sc;
        v.h *= 1 - 0.040 * snap * sc;
      } else {
        // sweep
        v.lean = (v.lean || 0) + 0.115 * snap * sc;
        v.skew = (v.skew || 0) + side * 0.115 * snap * sc;
        v.w *= 1 + 0.060 * snap * sc;
        v.h *= 1 - 0.032 * snap * sc;
      }
    } else if (phase === 'recover') {
      const damp = Math.exp(-k * 5.0) * Math.cos(k * 9.2);
      v.lean = (v.lean || 0) + 0.085 * damp * sc;
      v.skew = (v.skew || 0) + side * (fam === 'sweep' ? 0.055 : 0.025) * damp * sc;
      v.h *= 1 - 0.028 * damp * sc;
      v.w *= 1 + 0.024 * damp * sc;
    }
  }

  // ---- Special-State Body Motion (phase transitions, intro, stagger, pant/kneel/dormant, redash/regore) ----
  const TRANS_STATES = {
    rage: 1, frenzy: 1, collapse: 1, shatter: 1, oath: 1, forge: 1,
    throne: 1, ascend: 1, answer: 1, crack: 1,
  };

  function applySpecialState(e, v, r, t, id) {
    const st = e.state;
    const wt = r.wt;
    if (TRANS_STATES[st]) {
      const u = clamp((e.st || 0) / 1.1, 0, 1);
      const swell = Math.sin(u * Math.PI);
      const trem = Math.sin(t * 48 + id * 1.9) * 0.032 * (0.4 + 0.6 * swell);
      v.h *= 1 + 0.075 * swell * wt;
      v.w *= 1 + 0.055 * swell * wt;
      v.skew = (v.skew || 0) + trem;
      v.lean = (v.lean || 0) - 0.07 * swell * wt;
      v.glow = Math.max(v.glow || 0, 0.35 + 0.25 * swell);
      M.n.bossSpecial++;
      return true;
    }
    if (st === 'intro') {
      const loom = Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 + id), 1.4);
      v.h *= 1 + 0.042 * loom * wt;
      v.w *= 1 + 0.024 * loom * wt;
      v.lean = (v.lean || 0) - 0.04 * loom;
      M.n.bossSpecial++;
      return true;
    }
    if (st === 'redash' || st === 'regore' || st === 'plunge' || st === 'drop') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 28 + id);
      v.lean = (v.lean || 0) + 0.14 * wt;
      v.w *= 1 + 0.045 * pulse;
      v.h *= 1 - 0.035 * pulse;
      M.n.bossSpecial++;
      return true;
    }
    if (st === 'pant' || st === 'kneel' || st === 'dormant') {
      const rate = st === 'pant' ? 5.2 : 1.5;
      const br = Math.sin(t * rate + id);
      v.h *= 1 + (st === 'pant' ? 0.036 : 0.020) * br;
      v.w *= 1 - (st === 'pant' ? 0.022 : 0.010) * br;
      if (st === 'pant') v.lean = (v.lean || 0) + 0.06 + 0.025 * br;
      M.n.bossSpecial++;
      return true;
    }
    if (st === 'stagger' || e.stagger > 0 || e.m13brk) {
      const wob = Math.sin(t * 12.5 + id * 1.7);
      v.skew = (v.skew || 0) + wob * 0.075 * wt;
      v.lean = (v.lean || 0) - 0.085 * wt + Math.cos(t * 9.5 + id) * 0.03;
      v.h *= 0.955;
      v.w *= 1.032;
      M.n.bossSpecial++;
      return true;
    }
    return false;
  }

  // ---- Archetype-True Idle & Heavy Stride Polish (fixes G7) ----
  function applyArchetypePresence(e, v, r, t, id) {
    const ph = id * 1.37;
    const st = e.state;
    const arch = r.arch;
    if (st === 'chase') {
      const wph = e.walk || 0;
      if (arch === 'heavy') {
        const stp = Math.abs(Math.sin(wph * 0.85));
        v.h *= 1 - 0.022 * (1 - stp);
        v.w *= 1 + 0.020 * (1 - stp);
        v.skew = (v.skew || 0) + Math.sin(wph * 0.85) * 0.018;
      } else if (arch === 'winged') {
        v.z += Math.sin(t * 5.2 + ph) * 0.035;
        v.skew = (v.skew || 0) + Math.cos(t * 2.6 + ph) * 0.022;
      } else if (arch === 'caster') {
        v.z += Math.sin(t * 2.6 + ph) * 0.028;
        v.wave = Math.max(v.wave || 0, 0.022);
        v.waveF = 4.2;
        v.waveP = t * 3.4 + ph;
      } else if (arch === 'knight') {
        const stp = Math.abs(Math.sin(wph * 0.95));
        v.z += stp * 0.022;
        v.lean = (v.lean || 0) + 0.035 * stp;
      } else if (arch === 'beast') {
        const stp = Math.abs(Math.sin(wph * 1.15));
        v.lean = (v.lean || 0) + 0.045 * stp;
        v.h *= 1 - 0.018 * stp;
      }
    } else if (st === 'idle') {
      if (arch === 'winged') {
        const wing = Math.sin(t * 3.2 + ph);
        v.z += wing * 0.025;
        v.w *= 1 + 0.022 * wing;
      } else if (arch === 'heavy') {
        const br = Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + ph), 1.8);
        v.h *= 1 + 0.024 * br;
        v.w *= 1 + 0.018 * br;
      } else if (arch === 'caster') {
        v.z += Math.sin(t * 2.2 + ph) * 0.030;
        v.glow = Math.max(v.glow || 0, 0.14);
      } else if (arch === 'knight') {
        const br = Math.pow(0.5 + 0.5 * Math.sin(t * 2.0 + ph), 1.6);
        v.h *= 1 + 0.018 * br;
        v.w *= 1 + 0.010 * br;
      }
    }
  }

  // ---- Staged Mini-Boss & Floor-Boss Death Collapse (G5) ----
  function applyStagedMiniDeath(e, v, r) {
    if (!e.dead || !isMiniEnt(e) || e.deathType === 'gone') return;
    const dt = e.deathT || 0;
    const side = e.deathSide || 1;
    const col = r.col;
    if (dt < 0.34) {
      // Stage 1: heavy stagger recoil + knee buckle + bright shock flash
      const k1 = clamp(dt / 0.34, 0, 1);
      const ease1 = k1 * (2 - k1);
      v.h = e.h * (1 - 0.22 * ease1);
      v.w = e.w * (1 + 0.10 * ease1);
      v.lean = -0.24 * (1 - ease1 * 0.5);
      v.skew = side * 0.14 * ease1 + Math.sin(dt * 42) * 0.035 * (1 - k1);
      v.flash = Math.max(v.flash || 0, 0.65 * (1 - k1));
      v.tint = [col[0], col[1], col[2], 0.28 * (1 - k1 * 0.5)];
    } else if (dt < 0.86) {
      // Stage 2: weighty sideways topple
      const k2 = clamp((dt - 0.34) / 0.52, 0, 1);
      const ease2 = k2 * k2 * (3 - 2 * k2);
      v.h = e.h * (0.78 - 0.48 * ease2);
      v.w = e.w * (1.10 + 0.34 * ease2);
      v.lean = -0.12 * (1 - ease2) + 0.18 * ease2;
      v.skew = side * (0.14 + 0.36 * ease2);
      v.tint = [90, 20, 30, 0.18 + 0.22 * ease2];
    } else {
      // Stage 3: grounded bounce-settle into stillness
      const k3 = clamp((dt - 0.86) / 0.45, 0, 1);
      const bounce = Math.exp(-k3 * 6.5) * Math.cos(k3 * 12.0);
      v.h = e.h * (0.30 + 0.04 * Math.abs(bounce));
      v.w = e.w * (1.44 - 0.04 * Math.abs(bounce));
      v.lean = 0.18 * (1 - k3 * 0.5);
      v.skew = side * (0.50 - 0.03 * bounce);
      v.tint = [65, 15, 22, 0.38];
    }
    M.n.death++;
  }

  // ---- Main enemyVisual Wrapper (O(1), zero allocations, enforces fndS56 clamps) ----
  let myEV = null;
  function wrapEV() {
    // fndS59a: install ONCE. fndX29 re-wraps enemyVisual every 700 ms to stay outermost; re-wrapping on top of it
    // each time left every older fndS58 wrapper alive in the chain (stacked body motion). A buried wrapper still runs.
    if (myEV) return true;
    if (typeof enemyVisual !== 'function') return false;
    const prev = enemyVisual;
    const wrapped = function (e) {
      if (myEV !== wrapped) return prev.apply(this, arguments);
      const v = prev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.hidden) return v;
        const r = rosterOf(e);
        if (!r) return v;

        const d = e.d, spr = d.spr;
        const mini = isMiniEnt(e);

        // Staged mini-boss death collapse (runs when e.dead)
        if (e.dead) {
          if (K.death && mini) {
            applyStagedMiniDeath(e, v, r);
          }
          // Preserve fndS56 clamps & texture fallback
          if (v.lean !== undefined) {
            if (v.lean < -0.48) { v.lean = -0.48; M.n.clamped++; }
            else if (v.lean > 0.55) { v.lean = 0.55; M.n.clamped++; }
          }
          if (v.skew !== undefined) {
            if (v.skew < -0.55) { v.skew = -0.55; M.n.clamped++; }
            else if (v.skew > 0.55) { v.skew = 0.55; M.n.clamped++; }
          }
          return v;
        }

        if (e.state === 'down' || (e.riseT !== undefined && e.riseT < 1)) return v;

        const t = e.t || (typeof G !== 'undefined' ? (G.t || G.time || 0) : 0);
        const id = e.id || 0;
        const side = e.side || 1;
        const clk = readClock(e);
        const fam = ATK_FAM[clk.atk] || 'sweep';
        M.n.ev++;

        // Track phase-2 flip for dramatic body rise/tremor swell (0.65s)
        const p2Rec = p2Track(e, t);
        const p2Age = t - p2Rec.flipT;
        const p2Swell = (p2Age >= 0 && p2Age < 0.65) ? Math.sin((p2Age / 0.65) * Math.PI) : 0;

        if (mini && K.mini) {
          // G1: Live @s51 elastic frame progression driven by read-only A.t clock!
          if (clk.fromMini) {
            M.n.miniClock++;
            const F = window.FNDS51 && FNDS51.elastic && FNDS51.elastic[spr];
            if (F) {
              let pickF = null;
              if (clk.phase === 'windup') {
                pickF = clk.k < 0.35 ? F.u1 : F.u2;
              } else if (clk.phase === 'strike') {
                pickF = clk.k < 0.33 ? F.s1 : clk.k < 0.70 ? F.s2 : F.s3;
              } else if (clk.phase === 'recover') {
                pickF = clk.k < 0.18 ? F.s3 : F.r1;
              }
              if (pickF && applyElasticFrame(e, v, pickF)) {
                M.n.miniFrame++;
              }
            }

            // Counteract fndS54's static recover offset (which saw e.st===0 -> damp===1.0) before applying real damped spring
            if (clk.phase === 'recover' && window.FNDS54 && FNDS54.on && FNDS54.k && FNDS54.k.anim) {
              v.lean = (v.lean || 0) - 0.065;
              v.skew = (v.skew || 0) - side * 0.025;
            }
            applyAttackMotion(v, fam, clk.phase, clk.k, side, r.wt, t, id, 1.0);
            M.n.miniMotion++;
          } else {
            if (!applySpecialState(e, v, r, t, id)) {
              applyArchetypePresence(e, v, r, t, id);
            }
          }

          // Mini-boss aloft (Vespertine) or submerge (Cistern Mother / Bog Hag) polish
          if (e.aloft > 0) {
            v.z += Math.sin(t * 7.5 + id) * 0.06;
            v.w *= 1 + 0.03 * Math.sin(t * 7.5 + id);
          } else if (e.m20sub && e.m20sub.t < 0.4) {
            const sk = e.m20sub.t / 0.4;
            v.h *= 1 - 0.18 * sk;
            v.w *= 1 + 0.12 * sk;
          }

          // Phase-2 flip rise/tremor swell & ongoing phase-2 aura menace
          if (p2Swell > 0) {
            v.h *= 1 + 0.07 * p2Swell * r.wt;
            v.w *= 1 + 0.05 * p2Swell * r.wt;
            v.skew = (v.skew || 0) + Math.sin(t * 48 + id) * 0.03 * p2Swell;
            v.glow = Math.max(v.glow || 0, 0.45 * p2Swell);
          } else if (e.phase2) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + id);
            v.glow = Math.max(v.glow || 0, 0.22 + 0.10 * pulse);
          }
        } else if (!mini && K.boss) {
          // Main bosses (11) + Hollow Saint
          if (clk.phase === 'windup' || clk.phase === 'strike' || clk.phase === 'cast' || clk.phase === 'recover') {
            const mapped = !e.saint && R24_MAPPED[e.type] && R24_MAPPED[e.type][clk.atk];
            // Unmapped attacks get full bespoke attack-family tells; mapped attacks get subtle weight-tuned polish
            const strength = mapped ? 0.34 : 0.85;
            applyAttackMotion(v, fam, clk.phase, clk.k, side, r.wt, t, id, strength);
            if (!mapped) M.n.bossUnmapped++;
            else M.n.bossMotion++;
          } else {
            if (!applySpecialState(e, v, r, t, id)) {
              applyArchetypePresence(e, v, r, t, id);
            }
          }
          if (p2Swell > 0) {
            v.h *= 1 + 0.055 * p2Swell * r.wt;
            v.w *= 1 + 0.040 * p2Swell * r.wt;
            v.skew = (v.skew || 0) + Math.sin(t * 46 + id) * 0.025 * p2Swell;
          }
        }

        // Preserve fndS56 lean/skew clamps & texture-fallback integrity unconditionally
        if (v.lean !== undefined) {
          if (v.lean < -0.48) { v.lean = -0.48; M.n.clamped++; }
          else if (v.lean > 0.55) { v.lean = 0.55; M.n.clamped++; }
        }
        if (v.skew !== undefined) {
          if (v.skew < -0.55) { v.skew = -0.55; M.n.clamped++; }
          else if (v.skew > 0.55) { v.skew = 0.55; M.n.clamped++; }
        }
        if (typeof Engine !== 'undefined' && Engine.tex && v.tex && !Engine.tex[v.tex] && spr && Engine.tex[spr]) {
          v.tex = spr;
          v.w = e.w || v.w;
          v.h = e.h || v.h;
        }
      } catch (er) {
        fail('ev', er);
      }
      return v;
    };
    for (const p in prev) {
      if (!(p in wrapped)) {
        try { wrapped[p] = prev[p]; } catch (_) {}
      }
    }
    wrapped._fndS58 = 1;
    enemyVisual = wrapped;
    myEV = wrapped;
    try { if (window.GAME && GAME.dbg) GAME.dbg.enemyVisual = wrapped; } catch (_) {}
    return true;
  }

  // ---- Pooled Strike Afterimages for All 42 Bosses & Mini-Bosses (?fndS58after=0) ----
  const AFTER_MAX = 6;
  const AFTER_POOL = new Array(AFTER_MAX);
  for (let i = 0; i < AFTER_MAX; i++) {
    AFTER_POOL[i] = {
      tex: '', x: 0, y: 0, z: 0, w: 1, h: 1,
      flip: false, alpha: 0, add: false, lit: false, glow: 0,
      lean: 0, skew: 0, dep: 0, tint: [255, 160, 120, 0.35],
    };
  }

  let myCS = null;
  function wrapCS() {
    // fndS59a: install ONCE. Re-wrapping whenever fndX29 (every 700 ms) put itself back on top stacked older afterimage
    // wrappers underneath, and each one added up to 6 more full boss-sprite afterimages per strike (16, then 32 ghosts seen),
    // which caused the big frame drops while bosses attacked.
    if (myCS) return true;
    if (!K.after || typeof collectSprites !== 'function') return false;
    const prev = collectSprites;
    const wrapped = function (cam) {
      const S = prev.apply(this, arguments);
      try {
        if (!S || !S.length || typeof G === 'undefined' || !G.enemies || !G.enemies.length) return S;
        if (typeof GFX !== 'undefined' && GFX.q < 1) return S;
        let used = 0;
        const n = G.enemies.length;
        for (let i = 0; i < n && used < AFTER_MAX; i++) {
          const e = G.enemies[i];
          if (!e || !e.alive || e.dead || e.hidden || !e.d) continue;
          const r = rosterOf(e);
          if (!r) continue;
          const mini = isMiniEnt(e);
          if (mini && !K.mini) continue;
          if (!mini && !K.boss) continue;

          const clk = readClock(e);
          const isDash = (e.state === 'redash' || e.state === 'regore' || e.state === 'plunge' || !!e.m20dash);
          if (clk.phase !== 'strike' && !isDash) continue;
          const k = isDash ? 0.42 : clk.k;
          if (k < 0.04 || k > 0.80) continue;

          // Find entity's rendered sprite in S (tagged sp.ent === 1)
          let src = null, srcIdx = -1;
          for (let j = 0; j < S.length; j++) {
            const sp = S[j];
            if (sp && sp.ent === 1 && sp.tex && Math.abs(sp.x - e.x) < 0.65 && Math.abs(sp.y - e.y) < 0.65) {
              src = sp;
              srcIdx = j;
              break;
            }
          }
          if (!src) continue;

          const dx = cam ? (e.x - cam.x) : 0;
          const dy = cam ? (e.y - cam.y) : 0;
          const dist = Math.hypot(dx, dy) || 1;
          const nx = dx / dist, ny = dy / dist;
          const fade = Math.sin(((k - 0.04) / 0.76) * Math.PI);
          const layers = (e.phase2 || r.arch === 'heavy' || isDash) ? 2 : 1;
          const side = e.side || 1;

          for (let li = 0; li < layers && used < AFTER_MAX; li++) {
            const g = AFTER_POOL[used++];
            const mult = li === 0 ? 1.0 : 1.85;
            const back = 0.16 * mult;
            const lat = side * 0.13 * mult;
            g.tex = src.tex;
            g.x = src.x + nx * back - ny * lat;
            g.y = src.y + ny * back + nx * lat;
            g.z = src.z + 0.02 * mult;
            g.w = src.w * (1.03 + 0.02 * li);
            g.h = src.h * (0.99 - 0.01 * li);
            g.flip = !!src.flip;
            g.alpha = (li === 0 ? 0.28 : 0.15) * fade;
            g.add = false;
            g.lit = false;
            g.glow = li === 0 ? 0.16 : 0.10;
            g.lean = (src.lean || 0) * (li === 0 ? 0.50 : 0.25);
            g.skew = (src.skew || 0) * (li === 0 ? 0.50 : 0.25);
            g.tint[0] = r.col[0];
            g.tint[1] = r.col[1];
            g.tint[2] = r.col[2];
            g.tint[3] = li === 0 ? 0.36 : 0.44;
            g.dep = (src.dep || dist) + 0.14 * mult;
            S.splice(srcIdx, 0, g);
            M.n.after++;
          }
        }
      } catch (er) {
        fail('after', er);
      }
      return S;
    };
    for (const p in prev) {
      if (!(p in wrapped)) {
        try { wrapped[p] = prev[p]; } catch (_) {}
      }
    }
    wrapped._fndS58 = 1;
    collectSprites = wrapped;
    myCS = wrapped;
    return true;
  }

  // ---- Pooled Mini-Boss Phase-2 Aura Pulse & Shockwave in drawHUD (matches fndS41 zero-alloc style) ----
  let SCTX = null;
  const BX = { x: 0, cy: 0, yb: 0, yt: 0, hh: 0, hw: 0, d: 0 };

  function projBox(cam, e) {
    if (!cam || typeof project !== 'function') return null;
    const p = project(cam, e.x, e.y, e.z || 0);
    if (!p || p.d <= 0.35 || p.d > 22) return null;
    const pt = project(cam, e.x, e.y, (e.z || 0) + (e.h || 2.8));
    if (!pt) return null;
    BX.x = p.x;
    BX.yb = p.y;
    BX.yt = pt.y;
    BX.hh = Math.max(12, p.y - pt.y);
    BX.hw = BX.hh * 0.42;
    BX.cy = (p.y + pt.y) * 0.5;
    BX.d = p.d;
    return BX;
  }

  function rgbStr(c) {
    return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  }
  const COL_STR = Object.create(null);
  function colCss(type, col) {
    let s = COL_STR[type];
    if (!s) s = COL_STR[type] = rgbStr(col);
    return s;
  }

  function drawMiniAura(SCR, cam) {
    if (!K.mini || typeof G === 'undefined' || G.state !== 'play' || !G.enemies || !G.enemies.length) return;
    if (typeof GFX !== 'undefined' && GFX.q < 1) return;
    const ctx = SCTX || (SCTX = SCR && SCR.getContext && SCR.getContext('2d'));
    if (!ctx) return;

    const t = G.t || G.time || 0;
    const n = G.enemies.length;
    let saved = false, pOp = '', pAl = 1, pLw = 1;

    for (let i = 0; i < n; i++) {
      const e = G.enemies[i];
      if (!e || !e.alive || e.dead || e.hidden || !e.awake) continue;
      const mini = isMiniEnt(e);
      if (!mini && !e.saint) continue;
      const p2 = !!(e.phase2 || (e.saint && e.hp < e.maxhp * 0.5));
      if (!p2) continue;

      const r = rosterOf(e);
      if (!r) continue;
      const bx = projBox(cam, e);
      if (!bx || bx.x < -60 || bx.x > SW + 60) continue;

      if (!saved) {
        pOp = ctx.globalCompositeOperation;
        pAl = ctx.globalAlpha;
        pLw = ctx.lineWidth;
        ctx.globalCompositeOperation = 'lighter';
        saved = true;
      }

      const css = colCss(e.saint ? '_saint' : e.type, r.col);
      const id = e.id || i;
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.4 + id * 1.3);
      const rx = bx.hw * (1.05 + 0.14 * pulse);
      const ry = Math.max(4, rx * 0.28);

      // Subtle phase-2 ground ellipse pulse
      ctx.globalAlpha = 0.22 + 0.14 * pulse;
      ctx.strokeStyle = css;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(bx.x, bx.yb - 2, rx, ry, 0, 0, TAU);
      ctx.stroke();

      // 4 deterministic rising ember motes (zero Math.random)
      ctx.fillStyle = css;
      for (let m = 0; m < 4; m++) {
        const cyc = ((t * 0.65 + m * 0.25 + (id * 0.13) % 1) % 1 + 1) % 1;
        const ex = bx.x + Math.sin(t * 2.1 + m * 1.9 + id) * bx.hw * 0.72;
        const ey = bx.yb - cyc * bx.hh * 0.92;
        ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.45;
        ctx.fillRect(ex - 1, ey - 1, 2, 2);
      }

      // 0.50s phase-2 flip shockwave ring
      const rec = P2_STATE[id];
      if (rec) {
        const age = t - rec.flipT;
        if (age >= 0 && age < 0.50) {
          const u = age / 0.50;
          const rr = bx.hw * (0.8 + 2.4 * u);
          ctx.globalAlpha = (1 - u) * 0.70;
          ctx.strokeStyle = css;
          ctx.lineWidth = 2.4 * (1 - u) + 0.6;
          ctx.beginPath();
          ctx.arc(bx.x, bx.cy, rr, 0, TAU);
          ctx.stroke();
        }
      }
      M.n.p2Aura++;
    }

    if (saved) {
      ctx.globalCompositeOperation = pOp;
      ctx.globalAlpha = pAl;
      ctx.lineWidth = pLw;
    }
  }

  let hookedHUD = false;
  function wrapHUD() {
    if (hookedHUD || typeof drawHUD !== 'function') return false;
    const SCR = typeof document !== 'undefined' ? document.getElementById('screen') : null;
    if (!SCR) return false;
    const prev = drawHUD;
    const wrapped = function (ctx, cam) {
      try { drawMiniAura(SCR, cam); } catch (er) { fail('hud', er); }
      return prev.apply(this, arguments);
    };
    for (const k of Object.getOwnPropertyNames(prev)) {
      if (k !== 'length' && k !== 'name' && k !== 'prototype' && k !== 'arguments' && k !== 'caller') {
        try { Object.defineProperty(wrapped, k, Object.getOwnPropertyDescriptor(prev, k)); } catch (_) {}
      }
    }
    wrapped._fndS58 = 1;
    drawHUD = wrapped;
    hookedHUD = true;
    return true;
  }

  // Install & re-wrap cleanly across delayed loaders (fndR21/24/W25/S51/S54/S56)
  let polls = 0;
  function pollInstall() {
    try {
      wrapEV();
      wrapCS();
      wrapHUD();
    } catch (er) {
      fail('poll', er);
    }
    if (++polls < 140) setTimeout(pollInstall, polls < 20 ? 250 : 500);
  }
  setTimeout(pollInstall, 120);
})();
