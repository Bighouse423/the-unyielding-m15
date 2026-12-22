'use strict';
// ===== fndS62a: Vespertine + Roster-wide Animation Polish Pass =====
// Switches:
//   ?fndS62=0      master kill (= fndS59a/S61a exactly; installs zero hooks)
//   ?fndS62vesp=0  Vespertine (Stage 2 mini-boss m14gargoyle) motion off
//   ?fndS62all=0   roster-wide polish (bosses, mini-bosses, regular enemies) off
// Rules: wraps enemyVisual ONCE (pass-through when buried, like fndS58a), NEVER wraps collectSprites,
// ZERO Math.random(), ZERO per-frame allocations (scalars + fields written on the enemy only),
// visual-only: no AI / timing / hitbox / damage / cooldown changes (zero boss nerfs).
// Reads e.m14a / e.state / e.st read-only.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS62');
  const K = { vesp: ALL && !off('fndS62vesp'), all: ALL && !off('fndS62all') };
  const M = window.FNDS62 = {
    v: 'fndS62a', on: ALL, k: K,
    n: { ev: 0, vesp: 0, vespWing: 0, vespBank: 0, vespClaw: 0, vespDive: 0, vespLand: 0, vespShard: 0, vespP2: 0, vespHurt: 0, vespDeath: 0,
         all: 0, breath: 0, stride: 0, atk: 0, hurt: 0, death: 0, clamped: 0, installs: 0, err: 0 },
    err: [],
    st() { return { v: M.v, on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), outer: typeof enemyVisual === 'function' && enemyVisual === myEV }; },
  };
  window.S62k = K;
  let myEV = null;
  if (!ALL) return;

  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ease = k => k * k * (3 - 2 * k);
  const fail = (w, e) => { M.n.err++; if (M.err.length < 12) M.err.push(w + ': ' + String((e && e.message) || e)); };

  // Roster classes: 0 regular, 1 mini-boss / floor boss, 2 main boss. (Mirrors fndS58a ROSTER.)
  const CLS = {
    vknight: 2, spider: 2, colossus: 2, alphawolf: 2, matriarch: 2, minotaur: 2, witch: 2, cerberax: 2, uknight: 2, lich: 2, blackbaron: 2,
    m13butcher: 1, m13abbess: 1, m14gargoyle: 1, m14knell: 1, m14penance: 1, m14vigil: 1, m14houndmaster: 1, m15sexton: 1, m15ferrum: 1,
    m20roofer: 1, m20abbot: 1, m20huntmaster: 1, m20cistern: 1, m20spire: 1, m20oathbound: 1, m20gravewarden: 1, m20broodkeeper: 1, m20osssaint: 1,
    m20assembler: 1, m20matriarch: 1, m20horologist: 1, m20champion: 1, m20lanista: 1, m20debtreaper: 1, m20boghag: 1, m20ashherald: 1, m20forgefather: 1,
    m20captain: 1, m20soulwright: 1, m20thornabbess: 1,
  };
  // Flyers / floaters: hover cadence instead of footed breathing.
  const FLY = { bat: 1, imp: 1, ghost: 1, m20wisp: 1, m38wraith: 1, voidshade: 1, gargoyle: 1, matriarch: 2, m20matriarch: 1 };
  // Heavy bodies: slower, deeper breathing, heavier stride.
  const HEAVY = { azombie: 1, colossus: 1, minotaur: 1, m13bastion: 1, m20slag: 1, m20assembler: 1, m20forgefather: 1, m14knell: 1, m13butcher: 1, m15ferrum: 1, m15sexton: 1, m20gravewarden: 1, m20cistern: 1, m20roofer: 1 };
  // Beasts / quadrupeds: quicker, lower stride rhythm.
  const BEAST = { hellhound: 1, werewolf: 1, alphawolf: 1, cerberax: 1, m13stalker: 1, spider: 1, spiderling: 1, m14houndmaster: 1, m20huntmaster: 1 };

  function clsOf(e) {
    if (e.saint) return 2;
    const c = CLS[e.type];
    if (c) return c;
    if (e.m13mini || e.m14mini || e.m15mini || e.m20boss) return 1;
    if (e.d && e.d.boss) return 2;
    return 0;
  }

  function gtime() { return (typeof G !== 'undefined' && G) ? (G.time || G.t || 0) : 0; }

  // Per-enemy motion memory (fields on the enemy, written in place; never allocates objects).
  // Tracks lateral screen velocity (for banking), landing moment, phase-2 flip moment, windup start.
  function mem(e, now) {
    let m = e._s62;
    if (!m) { m = e._s62 = { t: now, x: e.x, y: e.y, lat: 0, aloft: e.aloft > 0 ? 1 : 0, landT: -99, p2: !!e.phase2, p2T: -99, st: e.state, wuT: -99 }; return m; }
    const dt = now - m.t;
    if (dt > 0.0005) {
      const dx = e.x - m.x, dy = e.y - m.y;
      let lat = 0;
      if (dt < 0.25 && typeof P !== 'undefined' && P) {
        const rx = -Math.sin(P.ang), ry = Math.cos(P.ang);
        lat = (dx * rx + dy * ry) / dt;
        if (lat > 12) lat = 12; else if (lat < -12) lat = -12;
      }
      const a = dt * 9 < 1 ? dt * 9 : 1;
      m.lat += (lat - m.lat) * a;
      m.t = now; m.x = e.x; m.y = e.y;
      const al = e.aloft > 0 ? 1 : 0;
      if (m.aloft && !al) m.landT = now;
      m.aloft = al;
      const p2 = !!e.phase2;
      if (p2 && !m.p2) m.p2T = now;
      m.p2 = p2;
      if (e.state === 'windup' && m.st !== 'windup') m.wuT = now;
      m.st = e.state;
    }
    return m;
  }

  function clampVS(v, maxLean) {
    const hi = maxLean || 0.55;
    if (v.lean !== undefined) {
      if (v.lean < -0.48) { v.lean = -0.48; M.n.clamped++; }
      else if (v.lean > hi) { v.lean = hi; M.n.clamped++; }
    }
    if (v.skew !== undefined) {
      if (v.skew < -0.55) { v.skew = -0.55; M.n.clamped++; }
      else if (v.skew > 0.55) { v.skew = 0.55; M.n.clamped++; }
    }
  }

  // ---------------- Vespertine ----------------
  function vespertine(e, v, now) {
    const m = mem(e, now);
    const t = e.t || now;
    const id = (e.id || 0) * 0.7;
    const side = e.side || 1;
    const H = e.h || v.h;
    M.n.vesp++;

    if (e.dead) {
      // Death collapse: wings snap open, then she crumples and topples into rubble with a last shudder.
      const dt = e.deathT || 0;
      if (dt < 0.22) {
        const k = dt / 0.22;
        v.w *= 1 + 0.10 * k; v.h *= 1 + 0.05 * k;
        v.z += 0.10 * k;
      } else if (dt < 0.95) {
        const k = ease((dt - 0.22) / 0.73);
        v.h *= 1.05 - 0.50 * k; v.w *= 1.10 + 0.30 * k;
        v.skew = (v.skew || 0) + side * 0.34 * k;
        v.lean = (v.lean || 0) + 0.10 * k;
        v.z -= 0.05 * k;
      } else {
        const k = clamp((dt - 0.95) / 0.6, 0, 1);
        const sh = Math.sin(dt * 34) * 0.03 * (1 - k);
        v.h *= 0.55 - 0.06 * k + Math.abs(sh) * 0.3; v.w *= 1.40 + 0.05 * k;
        v.skew = (v.skew || 0) + side * (0.34 + 0.06 * k) + sh;
      }
      M.n.vespDeath++;
      clampVS(v, 0.62);   // Vespertine: forward lean cap 0.62 so the claw-strike snap never flattens at 0.55
      return;
    }
    if (e.state === 'down' || (e.riseT !== undefined && e.riseT < 1)) return;

    const A = e.m14a;
    const aloft = e.aloft > 0;
    const p2 = !!e.phase2;

    // 1. Wingbeat & hover cadence: two-beat flap (downstroke quick, upstroke slow) -> lift + wing spread pulse.
    const wf = aloft ? 1.55 : (p2 ? 1.35 : 1.05);      // beats per second
    const ph = (t * wf + id) * TAU;
    const s = Math.sin(ph);
    const beat = s > 0 ? Math.pow(s, 0.7) : -Math.pow(-s, 1.4) * 0.8;   // asymmetric wingbeat
    const busy = A && (A.ph === 'hit');
    const amp = (aloft ? 1.0 : 0.55) * (busy ? 0.35 : 1);
    v.z += (aloft ? 0.11 : 0.035) * beat * amp + (aloft ? 0.04 : 0);
    v.w *= 1 + 0.045 * beat * amp * (aloft ? 1.3 : 1);
    v.h *= 1 - 0.030 * beat * amp;
    M.n.vespWing++;

    // 2. Banking / swoop tilt while chasing or strafing (lateral screen velocity), plus aloft swoop sway.
    if (!A || A.ph !== 'hit') {
      const bank = clamp(m.lat / 3.2, -1, 1);
      const bk = aloft ? 0.16 : 0.10;
      v.skew = (v.skew || 0) + bank * bk;
      v.lean = (v.lean || 0) + (e.state === 'chase' ? 0.05 : 0) * (aloft ? 1.4 : 1);
      if (aloft) v.skew += Math.sin(t * 1.7 + id) * 0.035;
      M.n.vespBank++;
    }

    // 3-5. Attack reads from the m14 clock.
    if (A) {
      const k = A.dur > 0 ? clamp(A.t / A.dur, 0, 1) : 0;
      if (A.k === 'claw') {
        if (A.ph === 'wind') {
          // anticipation: coils back, shoulders rise, claws draw up; tremble grows near release
          const q = ease(k);
          const tr = k > 0.6 ? Math.sin(t * 46) * 0.018 * (k - 0.6) / 0.4 : 0;
          v.lean = (v.lean || 0) - 0.09 * q;
          v.h *= 1 + 0.07 * q; v.w *= 1 - 0.05 * q + 0.06 * q * q;
          v.skew = (v.skew || 0) - side * 0.07 * q + tr;
          v.z += 0.04 * q * H * 0.3;
        } else if (A.ph === 'hit') {
          // forward lunge snap: fast out, slight overshoot
          const q = clamp(A.t / 0.08, 0, 1);
          const snap = 1 - (1 - q) * (1 - q);
          v.lean = (v.lean || 0) + 0.02 * snap;   // was 0.05: fndS58 outer clamp pins lean at 0.55, so keep the snap peak (~0.537) under it
          v.w *= 1 + 0.12 * snap; v.h *= 1 - 0.07 * snap;
          v.z -= 0.03 * snap;
        } else {
          // recovery: pulls back with a damped bob
          const q = clamp(A.t / 0.8, 0, 1);
          const r = (1 - ease(q));
          v.lean = (v.lean || 0) + 0.05 * r;
          v.h *= 1 - 0.05 * r + 0.02 * Math.sin(q * 14) * r;
          v.w *= 1 + 0.04 * r;
        }
        M.n.vespClaw++;
      } else if (A.k === 'dive') {
        if (A.ph === 'wind') {
          if (!aloft) {
            // grounded wind-up before takeoff: crouch
            const q = ease(clamp(k / 0.25, 0, 1));
            v.h *= 1 - 0.12 * q; v.w *= 1 + 0.10 * q;
          } else if (k < 0.30) {
            // vault-dive windup crouch -> launch: compress, then spring upward
            const q = 1 - k / 0.30;
            v.h *= 1 - 0.10 * q; v.w *= 1 + 0.09 * q;
          }
          if (aloft && k >= 0.30 && k < 0.78) {
            // soaring ascent stretch: tall & narrow, wings spread wide at the apex, slight back lean
            const q = ease((k - 0.30) / 0.48);
            v.h *= 1 + 0.10 * q; v.w *= 1 + 0.06 * q;
            v.lean = (v.lean || 0) - 0.10 * q;
          } else if (aloft && k >= 0.78) {
            // hangs at the apex, wings lock, then folds into the plunge (tremble tell)
            const q = (k - 0.78) / 0.22;
            v.h *= 1.10 - 0.06 * q; v.w *= 1.06 - 0.12 * q;
            v.lean = (v.lean || 0) - 0.10 * (1 - q) + 0.14 * q;
            v.skew = (v.skew || 0) + Math.sin(t * 40) * 0.02 * q;
          }
        } else if (A.ph === 'hit') {
          // impact frame: hard squash
          v.h *= 0.78; v.w *= 1.22;
        } else {
          // heavy landing squash with damped rebound while grounded (punish window reads clearly)
          const q = clamp(A.t / 1.1, 0, 1);
          const reb = Math.exp(-q * 4.5) * Math.cos(q * 11);
          v.h *= 1 - 0.20 * Math.max(0, reb) - 0.04 * (1 - q);
          v.w *= 1 + 0.16 * Math.max(0, reb) + 0.03 * (1 - q);
          v.lean = (v.lean || 0) + 0.08 * (1 - q);
        }
        M.n.vespDive++;
      } else if (A.k === 'shards') {
        if (A.ph === 'wind') {
          const q = ease(k);
          v.h *= 1 + 0.06 * q; v.w *= 1 + 0.07 * q;   // chest swells, wings open
          v.lean = (v.lean || 0) - 0.08 * q;
        } else if (A.ph === 'hit') {
          // shard-cast recoil kick: snaps backward
          const q = clamp(A.t / 0.25, 0, 1);
          const r = 1 - q;
          v.lean = (v.lean || 0) - 0.14 * r;
          v.w *= 1 + 0.08 * r; v.h *= 1 - 0.04 * r;
          v.z += 0.05 * r;
        } else {
          const q = clamp(A.t / 0.8, 0, 1);
          v.lean = (v.lean || 0) - 0.06 * (1 - ease(q));
        }
        M.n.vespShard++;
      }
    } else {
      // landing after a chained dive ends aloft=0 without rec? cover generic landings.
      const la = now - m.landT;
      if (la >= 0 && la < 0.45) {
        const q = la / 0.45;
        const reb = Math.exp(-q * 4) * Math.cos(q * 10);
        v.h *= 1 - 0.14 * Math.max(0, reb); v.w *= 1 + 0.11 * Math.max(0, reb);
        M.n.vespLand++;
      }
    }
    // generic landing squash right after touchdown (covers the dive 'hit' -> 'rec' hand-off too)
    if (A && A.k === 'dive' && A.ph === 'hit') M.n.vespLand++;

    // 6. Phase-2 flourish: dramatic crimson wing-pulse swell on the flip, then a faster, fiercer wingbeat.
    const pa = now - m.p2T;
    if (p2 && pa >= 0 && pa < 0.9) {
      const q = pa / 0.9;
      const sw = Math.sin(q * Math.PI);
      const fl = 0.5 + 0.5 * Math.sin(pa * 22);
      v.w *= 1 + (0.10 + 0.05 * fl) * sw;
      v.h *= 1 + 0.08 * sw;
      v.z += 0.18 * sw;
      v.skew = (v.skew || 0) + Math.sin(pa * 40) * 0.035 * sw;
      v.glow = Math.max(v.glow || 0, 0.55 * sw);
      M.n.vespP2++;
    } else if (p2) {
      v.glow = Math.max(v.glow || 0, 0.26 + 0.08 * (0.5 + 0.5 * beat));
    }

    // 7. Hit-stagger recoil: sharp jolt away, squash, quick settle (strongest at the flash).
    if (e.hurtT > 0) {
      const q = clamp(e.hurtT / (e.hurtMax || 0.3), 0, 1);
      const j = q * q;
      v.skew = (v.skew || 0) + (e.hurtSide || side) * 0.08 * j;
      v.lean = (v.lean || 0) - 0.08 * j;
      v.h *= 1 - 0.05 * j; v.w *= 1 + 0.04 * j;
      M.n.vespHurt++;
    }
    if (e.m13brk || e.state === 'stagger') {
      // posture-broken: wings droop, body sags and sways
      v.h *= 0.95; v.w *= 1.04;
      v.skew = (v.skew || 0) + Math.sin(t * 9) * 0.05;
      v.lean = (v.lean || 0) + 0.08;
    }
    clampVS(v, 0.62);   // Vespertine: forward lean cap 0.62 so the claw-strike snap never flattens at 0.55
  }

  // ---------------- Roster-wide polish ----------------
  function roster(e, v, now) {
    const d = e.d;
    const cls = clsOf(e);
    const t = e.t || now;
    const id = (e.id || 0) * 0.61 + (e.x || 0) * 0.13;
    const side = e.side || 1;
    const fly = !!(d.fly || FLY[e.type]);
    const heavy = !!HEAVY[e.type] || (e.h || 0) >= 2.6;
    const beast = !!BEAST[e.type];
    // amplitude scale: bosses/minis already carry fndS58 motion -> only a light complementary touch.
    const cs = cls === 2 ? 0.45 : cls === 1 ? 0.55 : 1;
    M.n.all++;

    if (e.dead) {
      // Death collapse accent: brief knee-buckle dip then settle (adds weight; base death keeps its shape).
      const dt = e.deathT || 0;
      if (cls === 0 && dt < 1.2 && e.deathType !== 'bones' && e.deathType !== 'fade') {
        const k = dt / 1.2;
        const dip = Math.sin(clamp(dt / 0.25, 0, 1) * Math.PI) * (1 - k);
        v.h *= 1 - 0.05 * dip;
        v.w *= 1 + 0.04 * dip;
        if (dt > 0.3) v.skew = (v.skew || 0) + (e.deathSide || side) * 0.03 * Math.sin(clamp((dt - 0.3) / 0.6, 0, 1) * Math.PI);
        M.n.death++;
      } else if (cls !== 0 && dt < 0.3) {
        const k = Math.sin((dt / 0.3) * Math.PI);
        v.z += 0.06 * k * (e.h || 1) * 0.5;
      }
      clampVS(v);
      return;
    }
    if (e.state === 'down' || (e.riseT !== undefined && e.riseT < 1)) return;
    const st = e.state;
    if (st === 'intro' || st === 'rage') { clampVS(v); return; }

    const attacking = st === 'windup' || st === 'strike' || st === 'recover' || st === 'cast';

    // Idle breathing (weight-matched): slow for heavies, quicker for light/beast, hover cadence for flyers.
    if (!attacking && st !== 'stagger') {
      if (fly) {
        const f = t * (beast ? 3.2 : 2.6) + id;
        v.z += Math.sin(f) * 0.035 * (cls ? 0.6 : 1);
        v.h *= 1 + 0.018 * Math.sin(f * 2) * cs;
      } else if (st === 'idle' || st === 'chase' || !st) {
        const moving = st === 'chase' ? 1 : 0;
        const br = heavy ? 1.35 : beast ? 2.6 : 1.9;
        const b = Math.sin(t * br + id);
        const ba = (heavy ? 0.020 : 0.016) * (moving ? 0.45 : 1) * cs;
        v.h *= 1 + ba * b;
        v.w *= 1 - ba * 0.6 * b;
        if (!moving && cls === 0) v.skew = (v.skew || 0) + Math.sin(t * br * 0.5 + id) * 0.010;
        M.n.breath++;
        // Stride rhythm: weight shifts side to side with footfalls, heavier bodies roll more.
        if (moving) {
          const ph = e.walk || 0;
          const sw = Math.sin(ph);
          const sa = (heavy ? 0.030 : beast ? 0.016 : 0.022) * cs;
          v.skew = (v.skew || 0) + sw * sa;
          if (beast) v.lean = (v.lean || 0) + 0.03 * cs + Math.abs(Math.sin(ph)) * 0.02 * cs;
          if (heavy) v.z += Math.abs(sw) * 0.012 * (e.h || 1) * cs;
          M.n.stride++;
        }
      }
    }

    // Attack windup / snap / recovery accents (regulars get full reads; bosses a small extra snap).
    if (attacking) {
      const wu = d.windup || 0.6;
      if (st === 'windup') {
        const k = clamp((e.st || 0) / wu, 0, 1);
        const q = ease(k);
        // anticipation: settle weight back & down early, coil; small tremble in the last third
        const tr = k > 0.66 ? Math.sin(t * 42) * 0.012 * (k - 0.66) / 0.34 : 0;
        if (cls === 0) {
          v.h *= 1 - 0.035 * q; v.w *= 1 + 0.03 * q;
          v.lean = (v.lean || 0) - 0.05 * q;
        }
        v.skew = (v.skew || 0) - side * 0.025 * q * cs + tr * cs;
      } else if (st === 'strike') {
        const sd = d.strike || 0.2;
        const k = clamp((e.st || 0) / sd, 0, 1);
        const snap = 1 - (1 - k) * (1 - k);
        v.lean = (v.lean || 0) + 0.06 * snap * cs;
        v.w *= 1 + 0.035 * snap * cs;
        if (cls === 0) v.z -= 0.015 * (e.h || 1) * snap;
      } else if (st === 'recover') {
        const k = clamp((e.st || 0) / (d.recover || 0.6), 0, 1);
        const r = 1 - ease(k);
        // follow-through settle with a tiny damped rebound
        v.h *= 1 - 0.02 * r * cs + 0.012 * Math.sin(k * 12) * r * cs;
        v.lean = (v.lean || 0) + 0.025 * r * cs;
      }
      M.n.atk++;
    }

    // Hit-flash recoil: extra jolt at impact that settles quickly.
    if (e.hurtT > 0) {
      const q = clamp(e.hurtT / (e.hurtMax || 0.3), 0, 1);
      const j = q * q * cs * (e.hurtBig ? 1.3 : 1);
      v.skew = (v.skew || 0) + (e.hurtSide || side) * 0.06 * j;
      v.lean = (v.lean || 0) - 0.05 * j;
      v.h *= 1 - 0.03 * j;
      M.n.hurt++;
    }
    clampVS(v);
  }

  function wrapEV() {
    if (myEV) return true;
    if (typeof enemyVisual !== 'function') return false;
    const prev = enemyVisual;
    const wrapped = function (e) {
      const v = prev.apply(this, arguments);
            try {
        if (!v || !e || !e.d || e.hidden) return v;
        M.n.ev++;
        const now = gtime();
        if (e.type === 'm14gargoyle') {
          if (K.vesp) vespertine(e, v, now);
          else if (K.all) roster(e, v, now);
        } else if (K.all) {
          roster(e, v, now);
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    for (const p in prev) { if (!(p in wrapped)) { try { wrapped[p] = prev[p]; } catch (_) {} } }
    wrapped._fndS62 = 1;
    enemyVisual = wrapped;
    myEV = wrapped;
    M.n.installs++;
    try { if (window.GAME && GAME.dbg && GAME.dbg.enemyVisual === prev) GAME.dbg.enemyVisual = wrapped; } catch (_) {}
    return true;
  }

  // Install ONCE. Later modules may wrap on top; a buried wrapper still runs, so never re-wrap.
  let polls = 0;
  function pollInstall() {
    try { if (wrapEV()) return; } catch (er) { fail('poll', er); }
    if (++polls < 160) setTimeout(pollInstall, polls < 20 ? 100 : 500);
  }
  pollInstall();
})();
