'use strict';
// ===== fndR21 (fndS21 round, owner pt729u/pt730u "move their arms and feet and swing", pt731u "set the bar super high"): limb rig, same art.
//   ?fndS21=0 / ?fndR21=0   master off = fndS20a exactly
//   ?fndR21_<foe>=0          one foe off (skeleton, azombie, fzombie, bat, imp, ghost, acolyte, werewolf, zombie)
// Each foe's own hand-drawn sprite is cut into parts with pivots. Every pose is baked once at load into a normal texture: each dest pixel
// reads one source pixel of its part (nearest pixel, never blended); parts overlap a few pixels at the joints. Clean-up per frame:
// lone pixels of moved parts dropped, pin-holes closed, holes a limb leaves inside the torso filled with the torso's own row colour.
// Frames are cropped to their real bounds (centred), so no extra draw area. Frames only swap the texture inside the state the foe is
// already in (chase, idle, windup, strike, recover, hurt, collapse death): no timing, hitbox, damage, HP or AI change. Memory only.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS21') || z('fndR21');
  const M = window.FNDR21 = { v: 'fndR23a', on: !off, foes: {}, n: {}, err: [], built: [], ms: 0, kb: 0, fr: {} };
  M.st = () => ({ auto: M.auto ? { on: M.auto.on, built: M.auto.built.slice(), q: M.auto.q.length } : null, v: M.v, on: M.on, foes: Object.assign({}, M.foes), n: Object.assign({}, M.n), err: M.err.slice(), built: M.built.slice(), ms: Math.round(M.ms), kb: Math.round(M.kb) });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const TAU = Math.PI * 2, WN = 12;   // 12-step walk / flap cycle
  // ---- pose builders. A pose = { part: { a (rad, +cw), dx, dy, sy } }
  function walk6(fn) { const o = {}; for (let i = 0; i < WN; i++) { const p = i / WN * TAU; o['w' + i] = fn(Math.sin(p), Math.cos(p), Math.max(0, Math.sin(p)), Math.max(0, -Math.sin(p))); } return o; }
  function death4(o, P) {   // limbs go slack, knees give, body folds down and tips to one side
    const st = [0.25, 0.55, 0.85, 1];
    st.forEach((k, i) => { const q = {}; for (const n of P.list) q[n] = {};
      q.torso = { a: 0.35 * k * k, dy: P.drop * k, dx: 2 * k };
      if (q.head) q.head = { a: 0.5 * k, dy: 0 };
      for (const n of P.armsL || []) q[n] = { a: -0.5 * k - 0.4 * k * k };
      for (const n of P.armsR || []) q[n] = { a: 0.7 * k + 0.3 * k * k };
      for (const n of P.legsL || []) q[n] = { a: 0.3 * k };
      for (const n of P.legsR || []) q[n] = { a: -0.3 * k };
      for (const n of P.wings || []) q[n] = { a: (n.endsWith('L') ? -1 : 1) * 0.9 * k, dy: P.drop * k };
      o['d' + (i + 1)] = q; });
    return o;
  }
  const RIG = {
    skeleton: {
      spr: 's_skeleton', W: 106, H: 133, pad: { x: 30, t: 24, b: 0 }, heavy: { u2: 1, s1: 1, s3: 1 },
      parts: {
        thL: { piv: [36, 86], join: 'torso', has: (x, y, m) => x < 49 && x > 18 && y >= 84 - m && y < 104 + m },
        shL: { piv: [35, 102], par: 'thL', has: (x, y, m) => x < 49 && x > 18 && y >= 102 - m },
        thR: { piv: [60, 86], join: 'torso', has: (x, y, m) => x >= 49 && x < 78 && y >= 84 - m && y < 104 + m && !(x >= 76 && y > 88) },
        shR: { piv: [60, 102], par: 'thR', has: (x, y, m) => x >= 49 && x < 78 && y >= 102 - m && !(x >= 75 && y > 92) },
        torso: { piv: [47, 80], has: () => true },
        head: { piv: [46, 27], par: 'torso', has: (x, y, m) => y <= 26 + m && x >= 33 && x <= 60 },
        uaR: { piv: [69, 38], par: 'torso', has: (x, y, m) => x >= 64 - m && y >= 40 - m && y < 60 + m && x < 84 },
        faR: { piv: [72, 59], par: 'uaR', has: (x, y, m) => (x >= 63 - m && y >= 57 - m && y <= 92) || (x >= 75 && y > 88) },
        shd: { piv: [27, 38], par: 'torso', has: (x, y, m) => (x <= 31 + m && y >= 42 - m) || (x <= 24 + m && y >= 34 - m) }
      },
      claim: ['faR', 'uaR', 'shd', 'head', 'shL', 'shR', 'thL', 'thR', 'torso'],
      order: ['thL', 'shL', 'thR', 'shR', 'torso', 'head', 'uaR', 'faR', 'shd'],
      D: { list: ['thL', 'shL', 'thR', 'shR', 'torso', 'head', 'uaR', 'faR', 'shd'], armsL: ['shd'], armsR: ['uaR'], legsL: ['thL'], legsR: ['thR'], drop: 22 },
      poses() {
        const o = walk6((s, c, lL, lR) => { const bob = 1.5 - Math.abs(c) * 1.5;
          return { torso: { dy: -bob, dx: 0.8 * s }, head: { a: 0.04 * s },
            thL: { a: -0.16 * s, dy: -bob - 3 * lL, sy: 1 - 0.05 * lL }, shL: { a: 0.3 * lL, dy: -7 * lL, sy: 1 - 0.08 * lL },
            thR: { a: -0.16 * s, dy: -bob - 3 * lR, sy: 1 - 0.05 * lR }, shR: { a: -0.3 * lR, dy: -7 * lR, sy: 1 - 0.08 * lR },
            uaR: { a: -0.24 * s }, faR: { a: -0.2 * s }, shd: { a: 0.10 * s, dy: -bob * 0.5 } }; });
        o.idle = { torso: { dy: -1 }, head: { a: 0.03 }, uaR: { a: -0.05 }, shd: { a: 0.03 } };
        // OVERHEAD CHOP (vertical lane): rises on the toes, sword straight up behind the head; blade comes down the centre; then slumps, shield dropped (punish)
        o.u1 = { torso: { a: -0.05, dy: -1 }, head: { a: -0.08, dy: -1 }, uaR: { a: -1.5 }, faR: { a: -0.4 }, shd: { a: 0.15, dx: 2 }, thL: { a: 0.08 }, thR: { a: -0.1 } };
        o.u2 = { torso: { a: -0.07, dy: -3 }, head: { a: -0.12, dy: -2 }, uaR: { a: -2.75 }, faR: { a: -0.55 }, shd: { a: 0.25, dx: 3, dy: -2 }, thL: { a: 0.12 }, thR: { a: -0.14 } };
        o.s1 = { torso: { a: 0.0, dy: -2 }, head: { a: 0.0 }, uaR: { a: -2.55 }, faR: { a: 0.95 }, shd: { a: 0.1, dx: 1 }, thL: { a: 0.12 }, thR: { a: -0.12 } };
        o.s2 = { torso: { a: 0.04, dy: 3 }, head: { a: 0.1, dy: 2 }, uaR: { a: -0.2 }, faR: { a: 0.45 }, shd: { a: -0.05 }, thL: { a: 0.16 }, thR: { a: -0.16 } };
        o.s3 = { torso: { a: 0.06, dy: 6 }, head: { a: 0.16, dy: 3 }, uaR: { a: 0.45 }, faR: { a: 0.3 }, shd: { a: -0.15, dy: 2 }, thL: { a: 0.2 }, thR: { a: -0.2 } };
        o.r1 = { torso: { a: 0.06, dy: 5 }, head: { a: 0.22, dy: 4 }, uaR: { a: 0.4 }, faR: { a: 0.35 }, shd: { a: -0.35, dy: 5, dx: -1 }, thL: { a: 0.16 }, thR: { a: -0.16 } };
        o.h1 = { torso: { a: -0.07, dy: 2 }, head: { a: -0.22, dy: 1 }, uaR: { a: -0.55 }, faR: { a: -0.35 }, shd: { a: 0.28, dx: -2 }, thL: { a: 0.06 }, shL: { a: -0.1 }, thR: { a: -0.06 }, shR: { a: 0.1 } };
        return death4(o, this.D);
      }
    },
    azombie: {   // armoured zombie rising from a mound: arms + head + torso sway; the mound (base) never moves
      spr: 's_azombie', W: 102, H: 143, pad: { x: 26, t: 20, b: 0 }, heavy: { u2: 1, s3: 1, r1: 1 },
      parts: {
        base: { piv: [50, 125], has: (x, y) => y >= 116 },
        torso: { piv: [50, 112], has: () => true },
        head: { piv: [40, 28], par: 'torso', has: (x, y, m) => y <= 27 + m && x >= 26 && x <= 54 },
        armL: { piv: [30, 38], par: 'torso', has: (x, y, m) => x <= 31 + m && y >= 36 - m && y < 116 },
        armR: { piv: [70, 36], par: 'torso', has: (x, y, m) => x >= 68 - m && y >= 32 - m && y < 112 }
      },
      claim: ['base', 'head', 'armL', 'armR', 'torso'], order: ['base', 'torso', 'head', 'armR', 'armL'],
      D: { list: ['base', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], drop: 26 },
      poses() {
        const o = walk6((s, c) => ({ torso: { a: 0.05 * s, dy: -Math.abs(c) * 1.2 }, head: { a: 0.08 * s }, armL: { a: 0.22 * s }, armR: { a: 0.2 * s } }));
        o.idle = { torso: { a: 0.02 }, head: { a: -0.08 }, armL: { a: 0.05 }, armR: { a: -0.04 } };
        // WIDE SIDE SWEEP (horizontal lane): club arm hauled far out to the side, body twists away; sweeps across; ends hunched, arm across the body (punish)
        o.u1 = { torso: { a: 0.08, dx: -2 }, head: { a: 0.12 }, armL: { a: 1.0 }, armR: { a: -0.3 } };
        o.u2 = { torso: { a: 0.16, dx: -4, dy: 1 }, head: { a: 0.2 }, armL: { a: 1.75 }, armR: { a: -0.55 } };
        o.s1 = { torso: { a: 0.08, dx: -2 }, head: { a: 0.08 }, armL: { a: 1.2 }, armR: { a: -0.35 } };
        o.s2 = { torso: { a: -0.12, dx: 2, dy: 2 }, head: { a: -0.1 }, armL: { a: -0.4 }, armR: { a: 0.25 } };
        o.s3 = { torso: { a: -0.2, dx: 4, dy: 3 }, head: { a: -0.18 }, armL: { a: -1.05 }, armR: { a: 0.4 } };
        o.r1 = { torso: { a: -0.14, dx: 3, dy: 5 }, head: { a: -0.25, dy: 3 }, armL: { a: -0.8 }, armR: { a: 0.5 } };
        o.h1 = { torso: { a: 0.08, dy: 2 }, head: { a: 0.25, dy: 1 }, armL: { a: 0.45 }, armR: { a: -0.5 } };
        return death4(o, this.D);
      }
    },
    fzombie: {   // fast zombie: both arms reach, legs stride
      spr: 's_fzombie', W: 99, H: 123, pad: { x: 26, t: 22, b: 0 },
      parts: {
        legL: { piv: [40, 72], join: 'torso', has: (x, y, m) => y >= 70 - m && x < 50 },
        legR: { piv: [56, 72], join: 'torso', has: (x, y, m) => y >= 70 - m && x >= 50 },
        torso: { piv: [50, 70], has: () => true },
        head: { piv: [56, 34], par: 'torso', has: (x, y, m) => y <= 34 + m && x >= 44 && x <= 72 },
        armL: { piv: [40, 24], par: 'torso', has: (x, y, m) => x <= 40 + m && y >= 14 && y < 72 },
        armR: { piv: [68, 30], par: 'torso', has: (x, y, m) => x >= 68 - m && y >= 24 && y < 98 }
      },
      claim: ['head', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'],
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], legsL: ['legL'], legsR: ['legR'], drop: 24 },
      poses() {
        const o = walk6((s, c, lL, lR) => { const bob = 2 - Math.abs(c) * 2;
          return { torso: { dy: -bob, a: 0.04 * s }, head: { a: 0.06 * s }, legL: { a: -0.22 * s, dy: -4 * lL - bob, sy: 1 - 0.07 * lL }, legR: { a: -0.22 * s, dy: -4 * lR - bob, sy: 1 - 0.07 * lR },
            armL: { a: 0.25 * s }, armR: { a: 0.25 * s } }; });
        o.idle = { torso: { dy: 1 }, head: { a: 0.06 }, armL: { a: 0.06 }, armR: { a: -0.06 } };
        // POUNCE / LUNGE (straight-in lane): drops into a coiled crouch, arms flung up and wide; springs in with both claws snapping to the centre; stumbles low (punish)
        o.u1 = { torso: { a: -0.04, dy: 4 }, head: { a: -0.06, dy: 2 }, armL: { a: 0.7 }, armR: { a: -0.7 }, legL: { a: 0.14 }, legR: { a: -0.14 } };
        o.u2 = { torso: { a: -0.06, dy: 8 }, head: { a: -0.1, dy: 3 }, armL: { a: 1.4 }, armR: { a: -1.4 }, legL: { a: 0.26 }, legR: { a: -0.26 } };
        o.s1 = { torso: { a: 0.02, dy: -3 }, head: { a: 0.02 }, armL: { a: 0.5 }, armR: { a: -0.5 }, legL: { a: 0.06 }, legR: { a: -0.06 } };
        o.s2 = { torso: { a: 0.06, dy: -2 }, head: { a: 0.08 }, armL: { a: -0.55 }, armR: { a: 0.55 }, legL: { a: -0.08 }, legR: { a: 0.08 } };
        o.s3 = { torso: { a: 0.1, dy: 3 }, head: { a: 0.12, dy: 2 }, armL: { a: -0.85 }, armR: { a: 0.85 }, legL: { a: 0.12 }, legR: { a: -0.12 } };
        o.r1 = { torso: { a: 0.12, dy: 6 }, head: { a: 0.2, dy: 4 }, armL: { a: -0.25 }, armR: { a: 0.25 }, legL: { a: 0.2 }, legR: { a: -0.2 } };
        o.h1 = { torso: { a: -0.1, dy: 2 }, head: { a: -0.25 }, armL: { a: 0.5 }, armR: { a: -0.5 }, legL: { a: 0.08 }, legR: { a: -0.08 } };
        return death4(o, this.D);
      }
    },
    bat: {   // wings flap around the shoulders; body bobs against the beat
      spr: 's_bat', W: 82, H: 67, pad: { x: 20, t: 22, b: 8 }, fly: 1,
      parts: {
        torso: { piv: [41, 40], has: () => true },
        wingL: { piv: [33, 31], par: 'torso', has: (x, y, m) => x <= 31 + m && y <= 48 && !(x > 26 && y > 40) },
        wingR: { piv: [51, 29], par: 'torso', has: (x, y, m) => x >= 52 - m && y <= 46 && !(x < 58 && y > 38) }
      },
      claim: ['wingL', 'wingR', 'torso'], order: ['wingL', 'wingR', 'torso'],
      D: { list: ['torso', 'wingL', 'wingR'], wings: ['wingL', 'wingR'], drop: 14 },
      poses() {
        const o = walk6((s, c) => ({ torso: { dy: 2 * s }, wingL: { a: -0.42 * c }, wingR: { a: 0.42 * c } }));
        o.idle = o.w0;
        // DIVE (top-down lane): wings hauled straight up, body pulls back up; wings slam down as it drops in; hangs low, wings drooped (punish)
        o.u1 = { torso: { dy: -3 }, wingL: { a: -0.55 }, wingR: { a: 0.55 } };
        o.u2 = { torso: { dy: -6 }, wingL: { a: -0.85 }, wingR: { a: 0.85 } };
        o.s1 = { torso: { dy: 0 }, wingL: { a: 0.25 }, wingR: { a: -0.25 } };
        o.s2 = { torso: { dy: 5 }, wingL: { a: 0.52 }, wingR: { a: -0.52 } };
        o.s3 = { torso: { dy: 7 }, wingL: { a: 0.6 }, wingR: { a: -0.6 } };
        o.r1 = { torso: { a: 0.1, dy: 6 }, wingL: { a: 0.55 }, wingR: { a: -0.45 } };
        o.h1 = { torso: { a: 0.2, dy: 2 }, wingL: { a: 0.5 }, wingR: { a: 0.2 } };
        return death4(o, this.D);
      }
    },
    imp: {   // wings beat, legs dangle and kick, claws rake on the strike (arms ride the torso)
      spr: 's_imp', W: 90, H: 83, pad: { x: 20, t: 20, b: 6 }, fly: 1,
      parts: {
        legL: { piv: [40, 58], join: 'torso', has: (x, y, m) => y >= 58 - m && x < 46 && x > 24 },
        legR: { piv: [52, 58], join: 'torso', has: (x, y, m) => y >= 58 - m && x >= 46 && x < 68 },
        torso: { piv: [46, 50], has: () => true },
        wingL: { piv: [30, 22], par: 'torso', has: (x, y, m) => x <= 29 + m && y <= 46 },
        wingR: { piv: [61, 22], par: 'torso', has: (x, y, m) => x >= 62 - m && y <= 46 }
      },
      claim: ['wingL', 'wingR', 'legL', 'legR', 'torso'], order: ['wingL', 'wingR', 'legL', 'legR', 'torso'],
      D: { list: ['legL', 'legR', 'torso', 'wingL', 'wingR'], wings: ['wingL', 'wingR'], legsL: ['legL'], legsR: ['legR'], drop: 14 },
      poses() {
        const o = walk6((s, c) => ({ torso: { dy: 2 * s }, wingL: { a: -0.5 * c, dy: 2 * s }, wingR: { a: 0.5 * c, dy: 2 * s }, legL: { a: 0.12 * s, dy: 2 * s }, legR: { a: -0.12 * s, dy: 2 * s } }));
        o.idle = o.w0;
        // CLAW RAKE (drop-kick lane): wings flared high, legs tucked to the chest; legs and body snap down and in; sags low, wings slack (punish)
        o.u1 = { torso: { a: -0.05, dy: -3 }, wingL: { a: -0.65 }, wingR: { a: 0.65 }, legL: { a: 0.3, dy: -3 }, legR: { a: -0.3, dy: -3 } };
        o.u2 = { torso: { a: -0.1, dy: -6 }, wingL: { a: -1.0 }, wingR: { a: 1.0 }, legL: { a: 0.5, dy: -5 }, legR: { a: -0.5, dy: -5 } };
        o.s1 = { torso: { a: 0.04, dy: 0 }, wingL: { a: 0.15 }, wingR: { a: -0.15 }, legL: { a: -0.1 }, legR: { a: 0.1 } };
        o.s2 = { torso: { a: 0.12, dy: 4 }, wingL: { a: 0.55 }, wingR: { a: -0.55 }, legL: { a: -0.35, dy: 2 }, legR: { a: 0.35, dy: 2 } };
        o.s3 = { torso: { a: 0.14, dy: 6 }, wingL: { a: 0.65 }, wingR: { a: -0.65 }, legL: { a: -0.4, dy: 3 }, legR: { a: 0.4, dy: 3 } };
        o.r1 = { torso: { a: 0.1, dy: 6 }, wingL: { a: 0.5 }, wingR: { a: -0.4 }, legL: { a: 0.15 }, legR: { a: -0.1 } };
        o.h1 = { torso: { a: -0.18, dy: 2 }, wingL: { a: 0.45 }, wingR: { a: 0.15 }, legL: { a: 0.3 }, legR: { a: 0.2 } };
        return death4(o, this.D);
      }
    },
    ghost: {   // GRASP (straight-in lane): rises, arms flung wide, tail coils; arms whip in to the centre; sags, arms limp (punish)
      spr: 's_ghost', W: 73, H: 131, pad: { x: 24, t: 20, b: 6 }, fly: 1,
      parts: {
        tail: { piv: [31, 82], par: 'torso', has: (x, y, m) => y >= 82 - m },
        torso: { piv: [31, 60], has: () => true },
        head: { piv: [30, 30], par: 'torso', has: (x, y, m) => y <= 29 + m && x >= 14 && x <= 46 },
        armL: { piv: [21, 32], par: 'torso', has: (x, y, m) => x <= 20 + m && y >= 28 && y < 82 },
        armR: { piv: [41, 30], par: 'torso', has: (x, y, m) => x >= 42 - m && y >= 24 && y < 82 }
      },
      claim: ['head', 'armL', 'armR', 'tail', 'torso'], order: ['tail', 'torso', 'head', 'armL', 'armR'],
      D: { list: ['tail', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], drop: 20 },
      poses() {
        const o = walk6((s, c) => ({ torso: { dy: 2 * s }, head: { a: 0.05 * c }, tail: { a: 0.12 * s }, armL: { a: 0.14 * c }, armR: { a: -0.14 * c } }));
        o.idle = o.w0;
        o.u1 = { torso: { dy: -3 }, head: { a: -0.08 }, tail: { a: 0.15 }, armL: { a: 0.6 }, armR: { a: -0.6 } };
        o.u2 = { torso: { dy: -7 }, head: { a: -0.14, dy: -1 }, tail: { a: 0.3, sy: 0.9 }, armL: { a: 1.25 }, armR: { a: -1.25 } };
        o.s1 = { torso: { dy: -2 }, head: { a: 0.04 }, tail: { a: -0.1 }, armL: { a: 0.4 }, armR: { a: -0.4 } };
        o.s2 = { torso: { dy: 3 }, head: { a: 0.12 }, tail: { a: -0.25 }, armL: { a: -0.55 }, armR: { a: 0.55 } };
        o.s3 = { torso: { dy: 5 }, head: { a: 0.16 }, tail: { a: -0.3 }, armL: { a: -0.8 }, armR: { a: 0.8 } };
        o.r1 = { torso: { dy: 6 }, head: { a: 0.25, dy: 2 }, tail: { a: 0.08, sy: 1.05 }, armL: { a: -0.25 }, armR: { a: 0.25 } };
        o.h1 = { torso: { a: -0.12, dy: 2 }, head: { a: -0.3 }, tail: { a: 0.3 }, armL: { a: 0.6 }, armR: { a: -0.3 } };
        return death4(o, this.D);
      }
    },
    acolyte: {   // SKULL CAST (ranged lane): both fire-hands raised high together over the head; thrown forward and out; arms drop spent, head bowed (punish)
      spr: 's_acolyte', W: 85, H: 130, pad: { x: 22, t: 26, b: 0 },
      parts: {
        torso: { piv: [42, 100], has: () => true },
        head: { piv: [40, 30], par: 'torso', has: (x, y, m) => y <= 29 + m && x >= 27 && x <= 54 },
        armL: { piv: [27, 34], par: 'torso', has: (x, y, m) => x <= 26 + m && y <= 76 },
        armR: { piv: [58, 34], par: 'torso', has: (x, y, m) => x >= 59 - m && y <= 76 }
      },
      claim: ['head', 'armL', 'armR', 'torso'], order: ['torso', 'head', 'armL', 'armR'],
      D: { list: ['torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], drop: 28 },
      poses() {
        const o = walk6((s, c) => ({ torso: { a: 0.03 * s, dy: -Math.abs(c) }, head: { a: 0.04 * s }, armL: { a: 0.1 * s }, armR: { a: 0.1 * s } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.05 }, armL: { a: 0.06 }, armR: { a: -0.06 } };
        o.u1 = { torso: { a: -0.03, dy: -1 }, head: { a: -0.1, dy: -1 }, armL: { a: 0.35, dy: -2 }, armR: { a: -0.35, dy: -2 } };
        o.u2 = { torso: { a: -0.05, dy: -3 }, head: { a: -0.16, dy: -2 }, armL: { a: 0.62, dy: -6 }, armR: { a: -0.62, dy: -6 } };
        o.s1 = { torso: { dy: -1 }, head: { a: 0 }, armL: { a: 0.1, dy: -2 }, armR: { a: -0.1, dy: -2 } };
        o.s2 = { torso: { a: 0.04, dy: 2 }, head: { a: 0.08 }, armL: { a: -0.45 }, armR: { a: 0.45 } };
        o.s3 = { torso: { a: 0.06, dy: 3 }, head: { a: 0.12 }, armL: { a: -0.65 }, armR: { a: 0.65 } };
        o.r1 = { torso: { a: 0.05, dy: 4 }, head: { a: 0.22, dy: 3 }, armL: { a: -0.95, dy: 4 }, armR: { a: 0.95, dy: 4 } };
        o.h1 = { torso: { a: -0.08, dy: 2 }, head: { a: -0.25 }, armL: { a: 0.4 }, armR: { a: -0.2 } };
        return death4(o, this.D);
      }
    },
    werewolf: {   // LEAPING SLASH (lunge lane): sinks into a deep crouch, both claws hauled up and back; springs, claws rake down crossing; hunched, claws low (punish)
      spr: 's_werewolf', W: 103, H: 136, pad: { x: 28, t: 24, b: 0 },
      parts: {
        legL: { piv: [40, 88], join: 'torso', has: (x, y, m) => y >= 86 - m && x < 52 && x > 18 },
        legR: { piv: [63, 88], join: 'torso', has: (x, y, m) => y >= 86 - m && x >= 52 && x < 88 },
        torso: { piv: [51, 86], has: () => true },
        head: { piv: [46, 44], par: 'torso', has: (x, y, m) => y <= 43 + m && x >= 28 && x <= 64 },
        armL: { piv: [30, 42], par: 'torso', has: (x, y, m) => x <= 29 + m && y >= 30 && y < 104 },
        armR: { piv: [69, 44], par: 'torso', has: (x, y, m) => x >= 70 - m && y >= 34 && y < 108 }
      },
      claim: ['head', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'],
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], legsL: ['legL'], legsR: ['legR'], drop: 28 },
      poses() {
        const o = walk6((s, c, lL, lR) => { const bob = 2 - Math.abs(c) * 2;
          return { torso: { dy: -bob, a: 0.04 * s }, head: { a: 0.05 * s, dy: 1 }, legL: { a: -0.18 * s, dy: -5 * lL - bob, sy: 1 - 0.07 * lL }, legR: { a: -0.18 * s, dy: -5 * lR - bob, sy: 1 - 0.07 * lR },
            armL: { a: 0.22 * s }, armR: { a: 0.22 * s } }; });
        o.idle = { torso: { dy: 1 }, head: { a: -0.06 }, armL: { a: 0.08 }, armR: { a: -0.08 } };
        o.u1 = { torso: { a: -0.04, dy: 5 }, head: { a: -0.06, dy: 3 }, armL: { a: 0.8 }, armR: { a: -0.8 }, legL: { a: 0.16 }, legR: { a: -0.16 } };
        o.u2 = { torso: { a: -0.06, dy: 10 }, head: { a: -0.1, dy: 5 }, armL: { a: 1.55 }, armR: { a: -1.55 }, legL: { a: 0.3 }, legR: { a: -0.3 } };
        o.s1 = { torso: { dy: -4 }, head: { a: 0.02, dy: -1 }, armL: { a: 1.1 }, armR: { a: -1.1 }, legL: { a: 0.04 }, legR: { a: -0.04 } };
        o.s2 = { torso: { a: 0.06, dy: 2 }, head: { a: 0.08 }, armL: { a: -0.35 }, armR: { a: 0.35 }, legL: { a: 0.12 }, legR: { a: -0.12 } };
        o.s3 = { torso: { a: 0.1, dy: 5 }, head: { a: 0.12, dy: 2 }, armL: { a: -0.8 }, armR: { a: 0.8 }, legL: { a: 0.18 }, legR: { a: -0.18 } };
        o.r1 = { torso: { a: 0.1, dy: 7 }, head: { a: 0.2, dy: 4 }, armL: { a: -0.3 }, armR: { a: 0.3 }, legL: { a: 0.2 }, legR: { a: -0.2 } };
        o.h1 = { torso: { a: -0.1, dy: 2 }, head: { a: -0.28 }, armL: { a: 0.55 }, armR: { a: -0.55 }, legL: { a: 0.08 }, legR: { a: -0.08 } };
        return death4(o, this.D);
      }
    },
    zombie: {   // DOUBLE-ARM SLAM (vertical lane): both arms raised high over the head; hammer down in front; doubled over, arms dangling (punish)
      spr: 's_zombie', W: 71, H: 131, pad: { x: 30, t: 30, b: 0 },
      parts: {
        legL: { piv: [30, 88], join: 'torso', has: (x, y, m) => y >= 86 - m && x < 36 },
        legR: { piv: [43, 88], join: 'torso', has: (x, y, m) => y >= 86 - m && x >= 36 },
        torso: { piv: [36, 86], has: () => true },
        head: { piv: [34, 30], par: 'torso', has: (x, y, m) => y <= 29 + m && x >= 20 && x <= 48 },
        armL: { piv: [21, 34], par: 'torso', has: (x, y, m) => x <= 20 + m && y >= 30 && y < 78 },
        armR: { piv: [50, 34], par: 'torso', has: (x, y, m) => x >= 51 - m && y >= 30 && y < 80 }
      },
      claim: ['head', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'],
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], legsL: ['legL'], legsR: ['legR'], drop: 26 },
      poses() {
        const o = walk6((s, c, lL, lR) => { const bob = 1.5 - Math.abs(c) * 1.5;
          return { torso: { dy: -bob, a: 0.05 * s }, head: { a: 0.09 * s }, legL: { a: -0.12 * s, dy: -3 * lL - bob, sy: 1 - 0.05 * lL }, legR: { a: -0.12 * s, dy: -3 * lR - bob, sy: 1 - 0.05 * lR },
            armL: { a: 0.18 * s }, armR: { a: 0.18 * s } }; });
        o.idle = { torso: { a: 0.03 }, head: { a: 0.12 }, armL: { a: 0.05 }, armR: { a: -0.05 } };
        o.u1 = { torso: { a: -0.03, dy: -1 }, head: { a: -0.08 }, armL: { a: 1.3 }, armR: { a: -1.3 }, legL: { a: 0.06 }, legR: { a: -0.06 } };
        o.u2 = { torso: { a: -0.05, dy: -3 }, head: { a: -0.14, dy: -1 }, armL: { a: 2.55 }, armR: { a: -2.55 }, legL: { a: 0.1 }, legR: { a: -0.1 } };
        o.s1 = { torso: { dy: -1 }, head: { a: 0 }, armL: { a: 1.6 }, armR: { a: -1.6 }, legL: { a: 0.1 }, legR: { a: -0.1 } };
        o.s2 = { torso: { a: 0.04, dy: 4 }, head: { a: 0.1, dy: 2 }, armL: { a: 0.3 }, armR: { a: -0.3 }, legL: { a: 0.14 }, legR: { a: -0.14 } };
        o.s3 = { torso: { a: 0.06, dy: 7 }, head: { a: 0.16, dy: 3 }, armL: { a: -0.25 }, armR: { a: 0.25 }, legL: { a: 0.16 }, legR: { a: -0.16 } };
        o.r1 = { torso: { a: 0.06, dy: 6 }, head: { a: 0.25, dy: 4 }, armL: { a: -0.1 }, armR: { a: 0.1 }, legL: { a: 0.14 }, legR: { a: -0.14 } };
        o.h1 = { torso: { a: -0.08, dy: 2 }, head: { a: -0.3 }, armL: { a: 0.5 }, armR: { a: -0.5 }, legL: { a: 0.06 }, legR: { a: -0.06 } };
        return death4(o, this.D);
      }
    }
  };
  for (const f of Object.keys(RIG)) M.foes[f] = !z('fndR21_' + f);
  const JM = 3;
  // ---- bake
  function bake(R, t) {
    const W = t.w, H = t.h, d = t.d, px = R.pad.x, pt = R.pad.t, fw = W + 2 * px, fh = H + pt + (R.pad.b || 0);
    const names = R.claim, idx = {}; names.forEach((n, k) => idx[n] = k);
    const own = new Int8Array(W * H).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if ((d[y * W + x] >>> 24) <= 24) continue; for (let k = 0; k < names.length; k++) if (R.parts[names[k]].has(x, y, 0)) { own[y * W + x] = k; break; } }
    const nb = names.map(() => ({})); for (const n of names) { const P = R.parts[n], j = P.par || P.join; if (j) nb[idx[n]][idx[j]] = 1; }
    const tk = idx.torso, poses = R.poses(), F = {};
    const lerp = (A, B, t) => { const o = {}; for (const n of new Set(Object.keys(A || {}).concat(Object.keys(B || {})))) { const a = (A || {})[n] || {}, b = (B || {})[n] || {}; o[n] = { a: (a.a || 0) * (1 - t) + (b.a || 0) * t, dx: (a.dx || 0) * (1 - t) + (b.dx || 0) * t, dy: (a.dy || 0) * (1 - t) + (b.dy || 0) * t, sy: (a.sy || 1) * (1 - t) + (b.sy || 1) * t }; } return o; };
    if (poses.u1 && poses.u2) { poses.u0 = lerp({}, poses.u1, 0.5); poses.u15 = lerp(poses.u1, poses.u2, 0.5); poses.s12 = lerp(poses.s1, poses.s2, 0.5); poses.s23 = lerp(poses.s2, poses.s3, 0.5); poses.r0 = lerp(poses.s3, poses.r1, 0.5); poses.r2 = lerp(poses.r1, {}, 0.5); poses.h0 = lerp({}, poses.h1, 0.5); }
    for (const pk of Object.keys(poses)) {
      const known = window.FNDS74 && FNDS74.on && FNDS74.dimOf && FNDS74.dimOf(R.spr + '@r21' + pk);
      if (known) {
        const nw = known[0], nh = known[1], bot = R.pad.b || 0;
        const name = R.spr + '@r21' + pk;
        Engine.tex[name] = { w: nw, h: nh, d: new Uint32Array(nw * nh) };
        F[pk] = { n: name, sx: nw / W, sy: nh / H, dz: bot / H };
        continue;
      }
      const pose = poses[pk], out = new Uint32Array(fw * fh), who = new Int8Array(fw * fh).fill(-1), T = {};
      const tf = n => { if (T[n]) return T[n]; const P = R.parts[n], q = pose[n] || {}, a = q.a || 0, ca = Math.cos(a), sa = Math.sin(a), sy = q.sy || 1;
        // about the pivot: scale y, rotate, then offset
        let m = { a: ca, b: -sa * sy, c: sa, d: ca * sy };
        m.e = P.piv[0] - (m.a * P.piv[0] + m.b * P.piv[1]) + (q.dx || 0); m.f = P.piv[1] - (m.c * P.piv[0] + m.d * P.piv[1]) + (q.dy || 0);
        if (P.par) { const p = tf(P.par); m = { a: p.a * m.a + p.b * m.c, b: p.a * m.b + p.b * m.d, c: p.c * m.a + p.d * m.c, d: p.c * m.b + p.d * m.d, e: p.a * m.e + p.b * m.f + p.e, f: p.c * m.e + p.d * m.f + p.f }; }
        return (T[n] = m); };
      const moved = {};
      for (const n of R.order) {
        const m = tf(n), P = R.parts[n], k0 = idx[n], det = m.a * m.d - m.b * m.c;
        moved[k0] = Math.abs(m.a - 1) + Math.abs(m.b) + Math.abs(m.c) + Math.abs(m.d - 1) > 0.002;
        const ia = m.d / det, ib = -m.b / det, ic = -m.c / det, id = m.a / det;
        for (let Y = 0; Y < fh; Y++) for (let X = 0; X < fw; X++) {
          const wx = X - px - m.e, wy = Y - pt - m.f, sx = Math.round(ia * wx + ib * wy), sy = Math.round(ic * wx + id * wy);
          if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
          const o = own[sy * W + sx]; if (o < 0) continue;
          if (o !== k0 && !(nb[k0][o] && P.has(sx, sy, JM))) continue;
          out[Y * fw + X] = d[sy * W + sx]; who[Y * fw + X] = k0;
        }
      }
      const A = p => (out[p] >>> 24) > 24;
      // clean-up 1: lone pixels of moved parts (<=1 opaque 8-neighbour)
      for (let Y = 1; Y < fh - 1; Y++) for (let X = 1; X < fw - 1; X++) { const p = Y * fw + X; if (!A(p) || !moved[who[p]]) continue;
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && A(p + dy * fw + dx)) c++;
        if (c <= 1) { out[p] = 0; who[p] = -1; } }
      // clean-up 2: pin-holes (all 4 neighbours opaque) get the left/up neighbour
      for (let Y = 1; Y < fh - 1; Y++) for (let X = 1; X < fw - 1; X++) { const p = Y * fw + X; if (A(p)) continue;
        if (A(p - 1) && A(p + 1) && A(p - fw) && A(p + fw)) { out[p] = out[p - 1]; who[p] = who[p - 1]; } }
      // clean-up 2b (extreme rotations): two passes, drop moved pixels with <=2 neighbours, close gaps with 3+ of 4 neighbours
      for (let it = 0, nIt = R.heavy && R.heavy[pk] ? 2 : 1; it < nIt; it++) {
        for (let Y = 1; Y < fh - 1; Y++) for (let X = 1; X < fw - 1; X++) { const p = Y * fw + X; if (!A(p) || !moved[who[p]]) continue;
          let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && A(p + dy * fw + dx)) c++;
          if (c <= 2) { out[p] = 0; who[p] = -1; } }
        for (let Y = 1; Y < fh - 1; Y++) for (let X = 1; X < fw - 1; X++) { const p = Y * fw + X; if (A(p)) continue;
          const nn = [p - 1, p + 1, p - fw, p + fw].filter(A); if (nn.length >= 3 && moved[who[nn[0]]]) { out[p] = out[nn[0]]; who[p] = who[nn[0]]; } }
      }
      // clean-up 3: holes a limb left inside the torso: copy the nearest torso pixel in the same row (only between torso pixels)
      for (let Y = 0; Y < fh; Y++) { let l = -1, r = -1; for (let X = 0; X < fw; X++) if (who[Y * fw + X] === tk) { if (l < 0) l = X; r = X; }
        if (l < 0) continue; let last = 0;
        for (let X = l; X <= r; X++) { const p = Y * fw + X; if (who[p] === tk) { last = out[p]; continue; }
          if (A(p)) continue; const sx = X - px, sy = Y - pt; if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
          if ((d[sy * W + sx] >>> 24) > 24 && own[sy * W + sx] !== tk && last) { out[p] = last; } } }
      // crop to real bounds, centred on the sprite's centre column, bottom kept (feet anchor)
      let x0 = fw, x1 = -1, y0 = fh; for (let Y = 0; Y < fh; Y++) for (let X = 0; X < fw; X++) if (A(Y * fw + X)) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; }
      const cx = px + W / 2, half = Math.ceil(Math.max(cx - x0, x1 + 1 - cx, W / 2)), nx = Math.max(0, Math.floor(cx - half)), nw = Math.min(fw, nx + 2 * half) - nx;
      const top = Math.min(y0, pt), nh = fh - top, bot = R.pad.b || 0, o2 = new Uint32Array(nw * nh);
      for (let Y = 0; Y < nh; Y++) o2.set(out.subarray((Y + top) * fw + nx, (Y + top) * fw + nx + nw), Y * nw);
      const name = R.spr + '@r21' + pk; Engine.tex[name] = { w: nw, h: nh, d: o2 }; M.kb += o2.length * 4 / 1024;
      // size so source pixels keep their world size; frames that hang below the sprite's feet (fly pad b) shift down via dz
      F[pk] = { n: name, sx: nw / W, sy: nh / H, dz: bot / H };
    }
    return F;
  }
  const FR = {};
  // ===== fndR23 (fndS23 round, owner pt730u "for every single enemy"): auto-rig for every other regular foe.
  //   ?fndS23=0 / ?fndR23=0  off = fndS21a exactly   ?fndR23_<type>=0  one foe off
  // Parts come from the sprite's own anatomy (bounds, hip line, centre of mass): head, two arms, two legs (bipeds); head + four leg
  // bands (wide quadrupeds); two wings (flyers). The side carrying more mass is the weapon arm: it gets the overhead chop, the other
  // arm guards. Baked lazily, one foe type per tick, as soon as that type exists on the current level (not when first seen).
  const offA = z('fndS23') || z('fndR23'); M.auto = { on: !offA, built: [], q: [], skip: {} };
  function autoRig(type, t) {
    const W = t.w, H = t.h, d = t.d; let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
    if (bot - top < 16 || r - l < 10) return null;
    const bh = bot - top, bw = r - l, def = EDEF[type] || {};
    let sx = 0, n = 0; for (let y = top; y <= bot; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { sx += x; n++; }
    const cx = n ? sx / n : (l + r) / 2, R = { spr: def.spr, W, H, pad: { x: Math.round(W * 0.28), t: Math.round(H * 0.2), b: def.fly ? Math.round(H * 0.1) : 0 }, auto: 1 };
    const kind = def.fly ? 'fly' : bw > bh * 1.15 ? 'quad' : 'biped';
    if (kind === 'fly') {
      const wl = l + bw * 0.3, wr = r - bw * 0.3, wy = top + bh * 0.75;
      R.parts = { torso: { piv: [cx, top + bh * 0.6], has: () => true },
        wingL: { piv: [wl + 1, top + bh * 0.35], par: 'torso', has: (x, y, m) => x <= wl + m && y <= wy },
        wingR: { piv: [wr - 1, top + bh * 0.35], par: 'torso', has: (x, y, m) => x >= wr - m && y <= wy } };
      R.claim = ['wingL', 'wingR', 'torso']; R.order = ['wingL', 'wingR', 'torso'];
      R.D = { list: ['torso', 'wingL', 'wingR'], wings: ['wingL', 'wingR'], drop: bh * 0.2 };
      R.poses = function () { const o = walk6((s, c) => ({ torso: { dy: 2 * s }, wingL: { a: -0.42 * c }, wingR: { a: 0.42 * c } })); o.idle = o.w0;
        o.u1 = { torso: { dy: -3 }, wingL: { a: -0.55 }, wingR: { a: 0.55 } }; o.u2 = { torso: { dy: -6 }, wingL: { a: -0.85 }, wingR: { a: 0.85 } };
        o.s1 = { torso: { dy: 0 }, wingL: { a: 0.25 }, wingR: { a: -0.25 } }; o.s2 = { torso: { dy: 5 }, wingL: { a: 0.52 }, wingR: { a: -0.52 } }; o.s3 = { torso: { dy: 7 }, wingL: { a: 0.6 }, wingR: { a: -0.6 } };
        o.r1 = { torso: { a: 0.1, dy: 6 }, wingL: { a: 0.5 }, wingR: { a: -0.42 } }; o.h1 = { torso: { a: 0.18, dy: 2 }, wingL: { a: 0.45 }, wingR: { a: 0.15 } };
        return death4(o, this.D); };
      return R;
    }
    if (kind === 'quad') {   // side-on beast: head at the end with the higher top, four leg bands under the belly
      let mL = 0, mR = 0; for (let y = top; y < top + bh * 0.3; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { if (x < cx) mL++; else mR++; }
      const f = mL >= mR ? -1 : 1, hip = top + bh * 0.62, hx = f < 0 ? l + bw * 0.3 : r - bw * 0.3, q = bw / 4;
      const band = i => (x, y, m) => y >= hip - m && x >= l + q * i - (i ? m : 0) && x < l + q * (i + 1) + (i < 3 ? m : 0);
      R.parts = { torso: { piv: [cx, hip], has: () => true }, head: { piv: [hx, top + bh * 0.45], par: 'torso', has: (x, y, m) => y < hip && (f < 0 ? x <= hx + m : x >= hx - m) } };
      for (let i = 0; i < 4; i++) R.parts['leg' + i] = { piv: [l + q * (i + 0.5), hip], join: 'torso', has: band(i) };
      R.claim = ['head', 'leg0', 'leg1', 'leg2', 'leg3', 'torso']; R.order = ['leg1', 'leg3', 'torso', 'leg0', 'leg2', 'head'];
      R.D = { list: ['torso', 'head', 'leg0', 'leg1', 'leg2', 'leg3'], drop: bh * 0.22 };
      R.poses = function () {
        const o = walk6((s, c, lA, lB) => { const bob = 1.5 - Math.abs(c) * 1.5; return { torso: { dy: -bob }, head: { a: 0.04 * s, dy: bob * 0.5 },
          leg0: { a: 0.25 * s, dy: -3 * lA }, leg3: { a: 0.25 * s, dy: -3 * lA }, leg1: { a: -0.25 * s, dy: -3 * lB }, leg2: { a: -0.25 * s, dy: -3 * lB } }; });
        o.idle = { torso: { dy: 1 }, head: { a: 0.04 * f, dy: 1 } };
        // POUNCE (straight-in lane): sinks back on the haunches, head drawn in low; launches forward; lands low, head down (punish)
        o.u1 = { torso: { dx: -3 * f, dy: 3 }, head: { dx: -2 * f, dy: 3, a: -0.08 * f }, leg0: { a: -0.12 }, leg1: { a: -0.12 }, leg2: { a: 0.12 }, leg3: { a: 0.12 } };
        o.u2 = { torso: { dx: -6 * f, dy: 6 }, head: { dx: -4 * f, dy: 5, a: -0.16 * f }, leg0: { a: -0.25 }, leg1: { a: -0.25 }, leg2: { a: 0.25 }, leg3: { a: 0.25 } };
        o.s1 = { torso: { dx: 4 * f, dy: -4 }, head: { dx: 3 * f, dy: -3, a: 0.1 * f }, leg0: { a: 0.3 * f }, leg1: { a: 0.3 * f }, leg2: { a: -0.3 * f }, leg3: { a: -0.3 * f } };
        o.s2 = { torso: { dx: 8 * f, dy: -2 }, head: { dx: 5 * f, dy: 0, a: 0.18 * f }, leg0: { a: 0.4 * f }, leg1: { a: 0.3 * f }, leg2: { a: -0.4 * f }, leg3: { a: -0.3 * f } };
        o.s3 = { torso: { dx: 9 * f, dy: 3 }, head: { dx: 6 * f, dy: 4, a: 0.12 * f }, leg0: { a: 0.2 * f }, leg3: { a: -0.2 * f } };
        o.r1 = { torso: { dx: 5 * f, dy: 5 }, head: { dx: 3 * f, dy: 7, a: 0.2 * f } };
        o.h1 = { torso: { dx: -3 * f, dy: 2, a: -0.06 * f }, head: { dx: -3 * f, a: -0.25 * f }, leg0: { a: -0.1 }, leg3: { a: 0.1 } };
        return death4(o, this.D); };
      return R;
    }
    // biped
    const hip = top + bh * 0.58, ch = 0.2 * bw, shY = top + bh * 0.25, neck = top + bh * 0.2;
    let tx = 0, tn = 0; for (let y = top; y < neck; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { tx += x; tn++; }
    const hx = tn ? tx / tn : cx; let mL = 0, mR = 0;
    let tL = H, tR = H;   // weapon side = the outer side whose pixels reach highest (a raised blade/mace beats a shield's bulk)
    for (let y = top; y < bot; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { if (x < cx - ch * 1.3) { mL++; if (y < tL) tL = y; } else if (x > cx + ch * 1.3) { mR++; if (y < tR) tR = y; } }
    const D = Math.abs(tL - tR) > bh * 0.06 ? (tR < tL ? 1 : -1) : (mR >= mL ? 1 : -1);
    R.parts = {
      legL: { piv: [cx - bw * 0.1, hip], join: 'torso', has: (x, y, m) => y >= hip - m && x < cx && x >= cx - ch * 1.6 },
      legR: { piv: [cx + bw * 0.1, hip], join: 'torso', has: (x, y, m) => y >= hip - m && x >= cx && x <= cx + ch * 1.6 },
      torso: { piv: [cx, hip], has: () => true },
      head: { piv: [hx, neck], par: 'torso', has: (x, y, m) => y <= neck + m && Math.abs(x - hx) <= bw * 0.24 },
      armL: { piv: [cx - ch, shY], par: 'torso', has: (x, y, m) => x <= cx - ch + m && y >= shY - m && y < hip + bh * 0.2 },
      armR: { piv: [cx + ch, shY], par: 'torso', has: (x, y, m) => x >= cx + ch - m && y >= shY - m && y < hip + bh * 0.2 } };
    R.claim = ['head', 'armL', 'armR', 'legL', 'legR', 'torso']; R.order = ['legL', 'legR', 'torso', 'head', D > 0 ? 'armL' : 'armR', D > 0 ? 'armR' : 'armL'];
    R.D = { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], legsL: ['legL'], legsR: ['legR'], drop: bh * 0.18 };
    R.heavy = { u2: 1, s1: 1, s3: 1 };
    const W_ = D > 0 ? 'armR' : 'armL', O_ = D > 0 ? 'armL' : 'armR', sg = D > 0 ? -1 : 1;   // sg: sign that raises the weapon arm outward/up
    R.poses = function () {
      const o = walk6((s, c, lL, lR) => { const bob = 1.5 - Math.abs(c) * 1.5; return { torso: { dy: -bob, dx: 0.6 * s }, head: { a: 0.04 * s },
        legL: { a: -0.14 * s, dy: -3 * lL - bob, sy: 1 - 0.06 * lL }, legR: { a: -0.14 * s, dy: -3 * lR - bob, sy: 1 - 0.06 * lR }, armL: { a: 0.18 * s }, armR: { a: 0.18 * s } }; });
      o.idle = { torso: { dy: 1 }, head: { a: 0.04 } };
      const P = (wa, oa, ta, tdy, hdy, la) => { const q = { torso: { a: ta, dy: tdy }, head: { a: ta * 1.4, dy: hdy } }; q[W_] = { a: wa }; q[O_] = { a: oa }; q.legL = { a: la }; q.legR = { a: -la }; return q; };
      // OVERHEAD CHOP (vertical lane) with the weapon arm; off arm braces. Ends doubled over, guard down (punish)
      o.u1 = P(sg * 1.2, -sg * 0.15, sg * 0.04, -1, -1, 0.06);
      o.u2 = P(sg * 2.5, -sg * 0.3, sg * 0.07, -3, -2, 0.12);
      o.s1 = P(sg * 1.8, -sg * 0.15, 0, -2, 0, 0.12);
      o.s2 = P(-sg * 0.1, sg * 0.1, -sg * 0.05, 3, 2, 0.16);
      o.s3 = P(-sg * 0.5, sg * 0.25, -sg * 0.07, 6, 3, 0.2);
      o.r1 = P(-sg * 0.4, sg * 0.45, -sg * 0.06, 5, 4, 0.16);
      o.h1 = { torso: { a: -sg * 0.07, dy: 2 }, head: { a: -sg * 0.22 }, armL: { a: 0.4 }, armR: { a: -0.4 }, legL: { a: 0.06 }, legR: { a: -0.06 } };
      return death4(o, this.D); };
    return R;
  }
  const autoQ = M.auto.q, autoWant = type => {
    if (!M.auto.on || M.auto.skip[type] || RIG[type] || autoQ.includes(type)) return;
    const def = EDEF[type]; if (!def || def.boss || !def.spr || FR[def.spr] || z('fndR23_' + type)) { M.auto.skip[type] = 1; return; }
    autoQ.push(type); if (autoQ.length === 1) setTimeout(autoPump, 30);
  };
  function autoStep() {
    const type = autoQ[0]; if (!type) return;
    try { const def = EDEF[type], t = Engine.tex[def.spr];
      if (t && t.d) { const R = autoRig(type, t); if (R) { const t0 = performance.now(); FR[def.spr] = bake(R, t); M.ms += performance.now() - t0; M.auto.built.push(type); M.fr[type] = Object.keys(FR[def.spr]).length; } M.auto.skip[type] = 1; }
      else M.auto.skip[type] = 1;
    } catch (er) { fail('auto ' + type, er); M.auto.skip[type] = 1; }
    autoQ.shift();
  }
  function autoPump() { autoStep(); if (autoQ.length) setTimeout(autoPump, 80); }   // fndS27: body split out (pre-bake); same behaviour
  // queue every type on the current level shortly after it is built (spreads the bake before the foes are met)
  setInterval(() => { try { if (M.auto.on && typeof G !== 'undefined' && G.enemies) for (const e of G.enemies) if (e && e.type && !(e.d && e.d.boss)) autoWant(e.type); } catch (er) { } }, 1500);
  // fndS27 (fndX27rig): azombie gets rigged legs (the mound stays put), (imp arm rig tried and dropped: its claws share pixels with the wings). ?fndS27=0 / ?fndX27rig=0 = the fndS26a rigs
  if (!z('fndS27') && !z('fndX27rig')) {
    RIG.azombie = {
      spr: 's_azombie', W: 102, H: 143, pad: { x: 26, t: 20, b: 0 }, heavy: { u2: 1, s3: 1, r1: 1 },
      parts: {
        base: { piv: [50, 128], has: (x, y) => x >= 22 && (y >= 130 || (y >= 118 && (x < 29 || x > 80))) },
        legL: { piv: [40, 88], join: 'torso', has: (x, y, m) => y >= 88 - m && y < 130 && x >= 27 && x < 52 },
        legR: { piv: [64, 88], join: 'torso', has: (x, y, m) => y >= 92 - m && y < 130 && x >= 52 && x < 82 },
        torso: { piv: [50, 112], has: () => true },
        head: { piv: [40, 28], par: 'torso', has: (x, y, m) => y <= 27 + m && x >= 26 && x <= 54 },
        armL: { piv: [30, 38], par: 'torso', has: (x, y, m) => x <= 31 + m && y >= 36 - m && (x < 22 || (x < 29 && y >= 100 && y < 132) || (y < 118 && (x < 27 || y < 90))) },
        armR: { piv: [70, 36], par: 'torso', has: (x, y, m) => x >= 68 - m && y >= 32 - m && y < 112 && (y < 92 || x >= 80) }
      },
      claim: ['armL', 'base', 'head', 'armR', 'legL', 'legR', 'torso'], order: ['base', 'legL', 'legR', 'torso', 'head', 'armR', 'armL'],
      D: { list: ['base', 'legL', 'legR', 'torso', 'head', 'armL', 'armR'], armsL: ['armL'], armsR: ['armR'], legsL: ['legL'], legsR: ['legR'], drop: 26 },
      poses() {
        const o = walk6((s, c, lL, lR) => ({ torso: { a: 0.05 * s, dy: -Math.abs(c) * 1.2 }, head: { a: 0.08 * s }, armL: { a: 0.22 * s }, armR: { a: 0.2 * s },
          legL: { a: -0.07 * s, dy: -0.8 * lL }, legR: { a: -0.07 * s, dy: -0.5 * lR } }));
        o.idle = { torso: { a: 0.02 }, head: { a: -0.08 }, armL: { a: 0.05 }, armR: { a: -0.04 } };
        o.u1 = { torso: { a: 0.08, dx: -2 }, head: { a: 0.12 }, armL: { a: 1.0 }, armR: { a: -0.3 }, legL: { a: 0.04 }, legR: { a: -0.05 } };
        o.u2 = { torso: { a: 0.16, dx: -4, dy: 1 }, head: { a: 0.2 }, armL: { a: 1.75 }, armR: { a: -0.55 }, legL: { a: 0.07 }, legR: { a: -0.08 } };
        o.s1 = { torso: { a: 0.08, dx: -2 }, head: { a: 0.08 }, armL: { a: 1.2 }, armR: { a: -0.35 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o.s2 = { torso: { a: -0.12, dx: 2, dy: 2 }, head: { a: -0.1 }, armL: { a: -0.4 }, armR: { a: 0.25 }, legL: { a: 0.08 }, legR: { a: -0.08 } };
        o.s3 = { torso: { a: -0.2, dx: 4, dy: 3 }, head: { a: -0.18 }, armL: { a: -1.05 }, armR: { a: 0.4 }, legL: { a: 0.1 }, legR: { a: -0.1 } };
        o.r1 = { torso: { a: -0.14, dx: 3, dy: 5 }, head: { a: -0.25, dy: 3 }, armL: { a: -0.8 }, armR: { a: 0.5 }, legL: { a: 0.08 }, legR: { a: -0.06 } };
        o.h1 = { torso: { a: 0.08, dy: 2 }, head: { a: 0.25, dy: 1 }, armL: { a: 0.45 }, armR: { a: -0.5 }, legL: { a: -0.05 }, legR: { a: 0.05 } };
        return death4(o, this.D);
      }
    };
  }
  M.api = { bake, RIG, FR, autoRig, autoWant, autoStep, autoQ };   // fndS25 (fndW25) reads these; no behaviour change
  function build() {
    if (typeof Engine === 'undefined' || !Engine.tex || typeof EDEF === 'undefined') return false;
    for (const f of Object.keys(RIG)) { const t = Engine.tex[RIG[f].spr]; if (M.foes[f] && (!t || !t.d)) return false; }
    const list = Object.keys(RIG).filter(f => M.foes[f]);
    const one = () => {   // one foe per tick (~0.2 s each) so the load never hitches for a whole second
      const f = list.shift(); if (!f) return; const R = RIG[f], t = Engine.tex[R.spr];
      const S74 = window.FNDS74;
      if (S74 && S74.on && typeof S74._deferRig === 'function' && S74._deferRig(f) && !FR[R.spr]) {
        list.push(f);
        setTimeout(one, 500);
        return;
      }
      if (FR[R.spr]) {
        if (M.built.indexOf(f) < 0) M.built.push(f);
        M.fr[f] = Object.keys(FR[R.spr]).length;
        setTimeout(one, 0);
        return;
      }
      if (t.w !== R.W || t.h !== R.H) fail('size ' + f, t.w + 'x' + t.h);
      else { const t0 = performance.now(); try { const ready = window.FNDS74 && FNDS74.on && FNDS74._readyRig && FNDS74._readyRig(R, t); FR[R.spr] = ready || bake(R, t); M.built.push(f); M.fr[f] = Object.keys(FR[R.spr]).length; } catch (er) { fail('bake ' + f, er); } M.ms += performance.now() - t0; }
      setTimeout(one, 60);
    };
    one();
    return true;
  }
  function curScale(e, v) {
    const nm = e.d.spr; if (v.tex === nm) return [1, 1];
    const sets = [window.FNDI && FNDI.frames && FNDI.frames[nm], window.FNDF6 && FNDF6.frames && FNDF6.frames[nm]];
    for (const S of sets) if (S) for (const k in S) { const f = S[k]; if (f && f.n === v.tex) return [f.sx, f.sy]; }
    if (v.tex.indexOf(nm + '@a20s') === 0) { const I = window.FNDI && FNDI.frames && FNDI.frames[nm]; const f = I && (I.a2L || I.a2R); if (f) return [f.sx, f.sy]; }
    return null;
  }
  function pick(e, F) {
    const d = e.d, st = e.state;
    if (st === 'windup') { const k = (e.st || 0) / (d.windup || 0.5); return k < 0.1 ? F.u0 : k < 0.25 ? F.u1 : k < 0.42 ? F.u15 : F.u2; }
    if (st === 'strike') { const k = (e.st || 0) / (d.strike || 0.15); return k < 0.2 ? F.s1 : k < 0.4 ? F.s12 : k < 0.6 ? F.s2 : k < 0.8 ? F.s23 : F.s3; }
    if (st === 'recover') { const k = (e.st || 0) / (d.recover || 0.5); return k < 0.08 ? F.s3 : k < 0.16 ? F.r0 : k < 0.8 ? F.r1 : k < 0.9 ? F.r2 : null; }   // slumped, guard open: the punish window reads
    if (e.hurtT > 0) { const k = 1 - e.hurtT / (e.hurtMax || 0.3); return k < 0.15 || k > 0.8 ? F.h0 : F.h1; }
    if (d.fly) { const ph = (((e.t || 0) * (e.type === 'bat' ? 15 : e.type === 'ghost' ? 3.5 : 12)) % TAU + TAU) % TAU; return F['w' + (Math.floor(ph / TAU * WN) % WN)]; }
    if (st === 'chase') { const ph = ((e.walk || 0) % TAU + TAU) % TAU; return F['w' + (Math.floor(ph / TAU * WN) % WN)]; }
    if (st === 'idle') return Math.sin((e.t || 0) * 2.4) > 0.3 ? F.idle : null;
    return null;
  }
  let _ev = null;
  const install = () => {
    if (typeof enemyVisual !== 'function' || !enemyVisual._fndI) return false;
    if (window.FNDA20 && FNDA20.on && !enemyVisual._fndA20) return false;   // sit outside fndA20
    if (enemyVisual._fndR21) return true;
    // fndG21 idle life (fndS22) sits inside the rig: wait for its wrapper (or 4 s), then rigged foes bypass it (the rig's own idle/breath frames win)
    if (window.FNDG21 && FNDG21.on && FNDG21.k && FNDG21.k.idle && String(enemyVisual).indexOf('M.bypass') < 0 && (M.wt = (M.wt || 0) + 1) < 40) return false;
    if (!build()) return false;
    _ev = enemyVisual;
    enemyVisual = function (e) {
      const G = window.FNDG21, rig = e && e.d && !e.d.boss && FR[e.d.spr], b0 = G && G.bypass;
      if (rig && G) G.bypass = true;
      let v; try { v = _ev.apply(this, arguments); } finally { if (rig && G) G.bypass = b0; }
      try {
        if (!v || !e || !e.d || e.d.boss) return v;
        const F = FR[e.d.spr]; if (!F) { autoWant(e.type); return v; }
        if (e.dead) {   // collapse: the rig's slack fall carries the motion (size from pixel scale, code squash dropped like fndI)
          if (e.deathType !== 'collapse' || !F.d1) return v;
          const dt = e.deathT || 0, f = dt < 0.15 ? F.d1 : dt < 0.32 ? F.d2 : dt < 0.55 ? F.d3 : F.d4;
          v.tex = f.n; v.w = e.w * f.sx; v.h = e.h * f.sy; v.lean = 0; v.skew = 0; v.z -= f.dz * e.h; cnt('dead'); return v;
        }
        if (e.state === 'down' || e.stagger > 0 || (e.riseT !== undefined && e.riseT < 1)) return v;
        const f = pick(e, F); if (!f) return v;
        const s = curScale(e, v); if (!s) return v;
        v.tex = f.n; const kh = v.h / s[1]; v.w *= f.sx / s[0]; v.h = kh * f.sy; v.z -= f.dz * kh;
        if (v.legs) v.legs = 0;
        cnt(e.state);
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndR21 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    return true;
  };
  let n = 0; const go = () => { let ok = false; try { ok = install(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); };
  setTimeout(go, 7000);
})();
