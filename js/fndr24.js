'use strict';
// ===== fndR24 (fndS24 round, owner pt730u "for every single enemy", pt735u "make it bad ass ... skill full ... esp to dodge"):
// hand-tuned limb rigs for the 11 bosses, same art.
//   ?fndS24=0 / ?fndR24=0   master off = fndS23a exactly
//   ?fndR24_<boss>=0        one boss off (vknight spider colossus alphawolf matriarch minotaur witch cerberax uknight lich blackbaron)
// Each boss's own sprite is cut into hand-mapped parts with pivots (weapon, arms, legs, head, wings ...). Every pose is baked into a
// normal texture (nearest pixel, never blended; same cut / overlap / clean-up as fndR21). Each attack family has its own tell:
//   sw  sweep / cleave / claw / combo: weapon wound far back on the side it comes from, swing crosses the body, held follow-through
//   ov  slam / plunge / stomp / swoop: weapon or body raised high overhead (vertical lane), crashes down, stays bent over (punish)
//   th  bite / gore / pounce / charge: drawn back low, lunges straight in, overextended recover
//   ca  casts: rises tall, arms / staff up and wide, holds; sags after
// Frames only swap the texture inside the state the boss is already in (chase, idle, windup, strike, recover, hurt, boss death):
// no timing, hitbox, HP, damage or AI change. fndM7 / fndM8 / fndM9 / BOSSVIS still run underneath: their tints, rims, lean, skew,
// squash and phase colours stay; states this rig has no frame for (intro, mist, pant, stagger, frenzy ...) keep their frames.
// Bake: only the boss of the current level, one pose per slice (~6 ms budget per 40 ms tick), as soon as it exists (sealed behind
// its gate, long before the fight). A boss no longer on the level is freed (its textures dropped).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS24') || z('fndR24');
  const M = window.FNDR24 = { v: 'fndR24a', on: !off, bosses: {}, n: {}, err: [], built: {}, ms: 0, kb: {}, fr: {}, freed: [] };
  M.st = () => ({ v: M.v, on: M.on, bosses: Object.assign({}, M.bosses), n: Object.assign({}, M.n), err: M.err.slice(), built: Object.assign({}, M.built), ms: Math.round(M.ms), kb: Object.assign({}, M.kb), fr: Object.assign({}, M.fr), freed: M.freed.slice(), q: Q_.length });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const TAU = Math.PI * 2, WN = 8, JM = 3;
  const walk8 = fn => { const o = {}; for (let i = 0; i < WN; i++) { const p = i / WN * TAU; o['w' + i] = fn(Math.sin(p), Math.cos(p), Math.max(0, Math.sin(p)), Math.max(0, -Math.sin(p))); } return o; };
  // humanoid boss death (bossDeath 0..2.4 then the burst): d1 recoil, head thrown back / d2 stagger, weapon slipping /
  // d3 knees buckle / d4 kneels, head bowed, weapon falls away / d5 arches up as the light tears out of him
  function deathH(o, D) {
    const L = D.L, q = k => { const r = {}; for (const n of D.list) r[n] = {}; return r; };
    const legs = (r, s, k) => { for (const n of D.legs || []) r[n] = { sy: s, dy: L * (1 - s) }; r.torso.dy = (r.torso.dy || 0) + L * (1 - s); };
    const W = D.wpn, Wf = D.wfall || { a: 0.6, dx: 20, dy: 30 };
    let r = q(); r.torso = { a: -0.05 * D.s, dy: -2 }; if (r.head) r.head = { a: -0.28 * D.s, dy: -1 };
    if (D.armL) r[D.armL] = { a: 0.55 }; if (D.armR) r[D.armR] = { a: -0.55 }; if (W) r[W] = { a: Wf.a * 0.2, dx: Wf.dx * 0.1 }; for (const n of D.wings || []) r[n] = { a: (n.endsWith('L') ? -1 : 1) * 0.25 };
    o.d1 = r;
    r = q(); r.torso = { a: 0.1 * D.s, dy: 5 }; if (r.head) r.head = { a: 0.2 * D.s, dy: 1 };
    if (D.armL) r[D.armL] = { a: 0.25 }; if (D.armR) r[D.armR] = { a: -0.3 }; if (W) r[W] = { a: Wf.a * 0.45, dx: Wf.dx * 0.35, dy: Wf.dy * 0.25 }; for (const n of D.wings || []) r[n] = { a: (n.endsWith('L') ? 1 : -1) * 0.2, dy: 4 };
    if (D.robe) r.torso.sy = 0.95; else for (const n of D.legs || []) r[n] = { a: n.endsWith('L') ? 0.08 : -0.05 };
    o.d2 = r;
    r = q(); r.torso = { a: 0.07 * D.s, dy: 4 }; if (r.head) r.head = { a: 0.3 * D.s, dy: 2 };
    if (D.armL) r[D.armL] = { a: 0.15 }; if (D.armR) r[D.armR] = { a: -0.15 }; if (W) r[W] = { a: Wf.a * 0.75, dx: Wf.dx * 0.7, dy: Wf.dy * 0.6 }; for (const n of D.wings || []) r[n] = { a: (n.endsWith('L') ? 1 : -1) * 0.45, dy: 10 };
    if (D.robe) r.torso.sy = 0.86; else legs(r, 0.8);
    o.d3 = r;
    r = q(); r.torso = { a: 0.1 * D.s, dy: 4 }; if (r.head) r.head = { a: 0.42 * D.s, dy: 5 };
    if (D.armL) r[D.armL] = { a: 0.12 }; if (D.armR) r[D.armR] = { a: -0.1 }; if (W) r[W] = { a: Wf.a, dx: Wf.dx, dy: Wf.dy }; for (const n of D.wings || []) r[n] = { a: (n.endsWith('L') ? 1 : -1) * 0.7, dy: 16 };
    if (D.robe) r.torso.sy = 0.74; else legs(r, 0.56);
    o.d4 = r;
    r = q(); r.torso = { a: -0.05 * D.s, dy: 0 }; if (r.head) r.head = { a: -0.38 * D.s, dy: -2 };
    if (D.armL) r[D.armL] = { a: 0.7 }; if (D.armR) r[D.armR] = { a: -0.7 }; if (W) r[W] = { a: Wf.a, dx: Wf.dx, dy: Wf.dy }; for (const n of D.wings || []) r[n] = { a: (n.endsWith('L') ? -1 : 1) * 0.35, dy: 6 };
    if (D.robe) r.torso.sy = 0.78; else legs(r, 0.6);
    o.d5 = r;
    return o;
  }
  const mirror = (R, pose) => { const o = {}; for (const n in pose) { const q = pose[n], m = (R.mir && R.mir[n]) || n; o[m] = { a: -(q.a || 0), dx: -(q.dx || 0), dy: q.dy || 0, sy: q.sy || 1 }; } return o; };
  const lerp = (A, B, t) => { const o = {}; for (const n of new Set(Object.keys(A || {}).concat(Object.keys(B || {})))) { const a = (A || {})[n] || {}, b = (B || {})[n] || {}; o[n] = { a: (a.a || 0) * (1 - t) + (b.a || 0) * t, dx: (a.dx || 0) * (1 - t) + (b.dx || 0) * t, dy: (a.dy || 0) * (1 - t) + (b.dy || 0) * t, sy: (a.sy || 1) * (1 - t) + (b.sy || 1) * t }; } return o; };
  // all poses of a rig: walk, idle, hurt, death, plus per attack family u1 u2 s1 s2 s3 r1 and the in-betweens
  function allPoses(R) {
    const P = R.poses.call(R), o = {};
    for (const k in P) if (k.indexOf('.') < 0) o[k] = P[k];
    if (o.h1) o.h0 = lerp({}, o.h1, 0.5);
    const fams = new Set(Object.values(R.atk));
    for (const f of fams) {
      const g = k => P[f + '.' + k]; if (!g('u1')) continue;
      const S = { u1: g('u1'), u2: g('u2'), s1: g('s1'), s2: g('s2'), s3: g('s3'), r1: g('r1') };
      S.u0 = lerp({}, S.u1, 0.45); S.u15 = lerp(S.u1, S.u2, 0.5); S.s12 = lerp(S.s1, S.s2, 0.5); S.s23 = lerp(S.s2, S.s3, 0.5); S.r0 = lerp(S.s3, S.r1, 0.5); S.r2 = lerp(S.r1, {}, 0.5);
      const sides = f === 'sw' ? ['R', 'L'] : [''];
      for (const sd of sides) for (const k in S) o[f + sd + '.' + k] = sd === 'L' ? mirror(R, S[k]) : S[k];
    }
    return o;
  }
  // ---- bake (fndR21's cut, split so one pose bakes per slice)
  function prep(R, t) {
    const W = t.w, H = t.h, d = t.d, names = R.claim, idx = {}; names.forEach((n, k) => idx[n] = k);
    const own = new Int8Array(W * H).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if ((d[y * W + x] >>> 24) <= 24) continue; for (let k = 0; k < names.length; k++) if (R.parts[names[k]].has(x, y, 0)) { own[y * W + x] = k; break; } }
    const nb = names.map(() => ({})); for (const n of names) { const P = R.parts[n], j = P.par || P.join; if (j) nb[idx[n]][idx[j]] = 1; }
    return { R, t, own, nb, idx, poses: allPoses(R), F: {}, names: [] };
  }
  function* bakeGen(C, pk) {
    const R = C.R, t = C.t, W = t.w, H = t.h, d = t.d, px = R.pad.x, pt = R.pad.t, pb = R.pad.b || 0, fw = W + 2 * px, fh = H + pt + pb, own = C.own, nb = C.nb, idx = C.idx, tk = idx.torso;
    const known = window.FNDS74 && FNDS74.on && FNDS74.dimOf && FNDS74.dimOf(R.spr + '@r24' + pk);
    if (known) {
      const nw = known[0], nh = known[1];
      const name = R.spr + '@r24' + pk;
      Engine.tex[name] = { w: nw, h: nh, d: new Uint32Array(nw * nh) };
      C.names.push(name);
      C.F[pk] = { n: name, sx: nw / W, sy: nh / H, dz: pb / H, kb: nw * nh * 4 / 1024 };
      return;
    }
    const pose = C.poses[pk], out = new Uint32Array(fw * fh), who = new Int8Array(fw * fh).fill(-1), T = {};
    const tf = n => { if (T[n]) return T[n]; const P = R.parts[n], q = pose[n] || {}, a = q.a || 0, ca = Math.cos(a), sa = Math.sin(a), sy = q.sy || 1;
      let m = { a: ca, b: -sa * sy, c: sa, d: ca * sy };
      m.e = P.piv[0] - (m.a * P.piv[0] + m.b * P.piv[1]) + (q.dx || 0); m.f = P.piv[1] - (m.c * P.piv[0] + m.d * P.piv[1]) + (q.dy || 0);
      if (P.par) { const p = tf(P.par); m = { a: p.a * m.a + p.b * m.c, b: p.a * m.b + p.b * m.d, c: p.c * m.a + p.d * m.c, d: p.c * m.b + p.d * m.d, e: p.a * m.e + p.b * m.f + p.e, f: p.c * m.e + p.d * m.f + p.f }; }
      return (T[n] = m); };
    const moved = {}; let bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1;
    for (const n of R.order) {
      const m = tf(n), P = R.parts[n], k0 = idx[n], det = m.a * m.d - m.b * m.c;
      moved[k0] = Math.abs(m.a - 1) + Math.abs(m.b) + Math.abs(m.c) + Math.abs(m.d - 1) > 0.002 || Math.abs(m.e) + Math.abs(m.f) > 0.5;
      const ia = m.d / det, ib = -m.b / det, ic = -m.c / det, id = m.a / det;
      // only scan the part's dest bounding box
      const bb = P._bb; let X0 = 0, X1 = fw - 1, Y0 = 0, Y1 = fh - 1;
      if (bb) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [sx, sy] of [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]]) { const X = m.a * sx + m.b * sy + m.e + px, Y = m.c * sx + m.d * sy + m.f + pt; a0 = Math.min(a0, X); a1 = Math.max(a1, X); b0 = Math.min(b0, Y); b1 = Math.max(b1, Y); }
        X0 = Math.max(0, Math.floor(a0) - 2); X1 = Math.min(fw - 1, Math.ceil(a1) + 2); Y0 = Math.max(0, Math.floor(b0) - 2); Y1 = Math.min(fh - 1, Math.ceil(b1) + 2); }
      for (let Y = Y0; Y <= Y1; Y++) { if ((Y - Y0) % 64 === 63) yield 0; for (let X = X0; X <= X1; X++) {
        const wx = X - px - m.e, wy = Y - pt - m.f, sx = Math.round(ia * wx + ib * wy), sy = Math.round(ic * wx + id * wy);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        const o = own[sy * W + sx]; if (o < 0) continue;
        if (o !== k0 && !(nb[k0][o] && P.has(sx, sy, JM))) continue;
        out[Y * fw + X] = d[sy * W + sx]; who[Y * fw + X] = k0;
      } }
      if (X0 < bx0) bx0 = X0; if (X1 > bx1) bx1 = X1; if (Y0 < by0) by0 = Y0; if (Y1 > by1) by1 = Y1;
      yield 0;
    }
    bx0 = Math.max(1, bx0 - 2); by0 = Math.max(1, by0 - 2); bx1 = Math.min(fw - 2, bx1 + 2); by1 = Math.min(fh - 2, by1 + 2);
    const A = p => (out[p] >>> 24) > 24;
    for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) { const p = Y * fw + X; if (!A(p) || !moved[who[p]]) continue;
      let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && A(p + dy * fw + dx)) c++;
      if (c <= 1) { out[p] = 0; who[p] = -1; } }
    yield 0;
    for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) { const p = Y * fw + X; if (A(p)) continue;
      if (A(p - 1) && A(p + 1) && A(p - fw) && A(p + fw)) { out[p] = out[p - 1]; who[p] = who[p - 1]; } }
    for (let it = 0; it < 2; it++) {
      for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) { const p = Y * fw + X; if (!A(p) || !moved[who[p]]) continue;
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && A(p + dy * fw + dx)) c++;
        if (c <= 2) { out[p] = 0; who[p] = -1; } }
      for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) { const p = Y * fw + X; if (A(p)) continue;
        const nn = [p - 1, p + 1, p - fw, p + fw].filter(A); if (nn.length >= 3 && moved[who[nn[0]]]) { out[p] = out[nn[0]]; who[p] = who[nn[0]]; } }
      yield 0;
    }
    yield 0;
    // holes a moved part leaves inside the body: continue the torso's own texture down / up the same column (a reflected
    // 10-row band of the nearest torso pixels), a shade darker so it reads as the body behind the limb; never one flat streak
    { const mt = tf('torso'), dt = mt.a * mt.d - mt.b * mt.c, ja = mt.d / dt, jb = -mt.b / dt, jc = -mt.c / dt, jd = mt.a / dt, PB = 10;
      const sh = c => { const a = c >>> 24; return ((a << 24) | (((c >>> 16) & 255) * 0.72 << 16) | (((c >>> 8) & 255) * 0.72 << 8) | ((c & 255) * 0.72)) >>> 0; };
      for (let Y = by0; Y <= by1; Y++) { if ((Y - by0) % 48 === 47) yield 0; for (let X = bx0; X <= bx1; X++) { const p = Y * fw + X; if (A(p)) continue;
        const wx = X - px - mt.e, wy = Y - pt - mt.f, sx = Math.round(ja * wx + jb * wy), sy = Math.round(jc * wx + jd * wy);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; const s0 = sy * W + sx;
        if ((d[s0] >>> 24) <= 24 || own[s0] === tk || (R.noFill && R.noFill(sx, sy))) continue;
        let ya = -1, yb = -1; for (let k = 1; k < 48; k++) { if (ya < 0 && sy - k >= 0 && own[(sy - k) * W + sx] === tk) ya = sy - k; if (yb < 0 && sy + k < H && own[(sy + k) * W + sx] === tk) yb = sy + k; if (ya >= 0 || yb >= 0) break; }
        let src = -1;
        if (ya >= 0) { const q = ya - ((sy - ya - 1) % PB); if (q >= 0 && own[q * W + sx] === tk) src = q * W + sx; else src = ya * W + sx; }
        else if (yb >= 0) { const q = yb + ((yb - sy - 1) % PB); if (q < H && own[q * W + sx] === tk) src = q * W + sx; else src = yb * W + sx; }
        if (src >= 0) { out[p] = sh(d[src]); who[p] = tk; } } } }
    yield 0;
    let x0 = fw, x1 = -1, y0 = fh; for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) if (A(Y * fw + X)) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; }
    const cx = px + W / 2, half = Math.ceil(Math.max(cx - x0, x1 + 1 - cx, W / 2)), nx = Math.max(0, Math.floor(cx - half)), nw = Math.min(fw, nx + 2 * half) - nx;
    const top = Math.min(y0, pt), nh = fh - top, o2 = new Uint32Array(nw * nh);
    for (let Y = 0; Y < nh; Y++) o2.set(out.subarray((Y + top) * fw + nx, (Y + top) * fw + nx + nw), Y * nw);
    const name = R.spr + '@r24' + pk; Engine.tex[name] = { w: nw, h: nh, d: o2 }; C.names.push(name);
    C.F[pk] = { n: name, sx: nw / W, sy: nh / H, dz: pb / H, kb: o2.length * 4 / 1024 };
  }

  const B = (x0, y0, x1, y1) => (x, y, m) => x >= x0 - m && x <= x1 + m && y >= y0 - m && y <= y1 + m;
  const ALL = () => true;
  // biped stride: heavy, slow, knees lift; arms counter-swing; weapon sways
  const walkB = (L, R, A, X) => walk8((s, c, lL, lR) => { const bob = 2 - Math.abs(c) * 2, o = { torso: { dy: -bob, dx: 1.2 * s }, head: { a: 0.03 * s } };
    o[L[0]] = { a: -0.11 * s, dy: -bob - 5 * lL, sy: 1 - 0.06 * lL }; o[L[1]] = { a: -0.11 * s, dy: -bob - 5 * lR, sy: 1 - 0.06 * lR };
    if (A) { o[A[0]] = { a: 0.07 * s }; o[A[1]] = { a: 0.07 * s }; } if (X) Object.assign(o, X(s, c, bob)); return o; });
  const legsK = (L, s, len) => ({ [L[0]]: { sy: s, dy: len * (1 - s) }, [L[1]]: { sy: s, dy: len * (1 - s) } });
  const J = (...a) => Object.assign({}, ...a);
  const RIG = {
    vknight: { spr: 's_vknight', W: 144, H: 203, pad: { x: 64, t: 84 }, noFill: (x, y) => y > 118,
      parts: { sword: { piv: [72, 76], par: 'torso', has: (x, y, m) => (y >= 60 - m && y < 95 && x >= 56 - m && x <= 88 + m) || (y >= 95 && x >= 63 - m && x <= 81 + m) },
        head: { piv: [72, 34], par: 'torso', has: B(56, 0, 90, 34) }, armL: { piv: [48, 50], par: 'torso', has: B(24, 46, 56, 100) }, armR: { piv: [96, 50], par: 'torso', has: B(88, 46, 120, 100) },
        legL: { piv: [50, 112], join: 'torso', has: B(36, 112, 62, 203) }, legR: { piv: [94, 112], join: 'torso', has: B(82, 112, 110, 203) }, torso: { piv: [72, 112], has: ALL } },
      claim: ['sword', 'head', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'armL', 'armR', 'head', 'sword'],
      mir: { armL: 'armR', armR: 'armL', legL: 'legR', legR: 'legL' }, atk: { sweep: 'sw', combo: 'sw', mist: 'ca', plunge: 'ov' },
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR', 'sword'], legs: ['legL', 'legR'], armL: 'armL', armR: 'armR', wpn: 'sword', wfall: { a: -1.3, dx: 28, dy: 44 }, L: 91, s: 1 },
      poses() {
        const o = walkB(['legL', 'legR'], ['armL', 'armR'], (s, c, bob) => ({ sword: { a: 0.05 * s, dy: -bob } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.03 }, sword: { dy: 1 } };
        o.h1 = { torso: { a: -0.06, dy: 2 }, head: { a: -0.22 }, sword: { a: 0.14 }, armL: { a: 0.2 }, armR: { a: -0.2 } };
        // SWEEP: greatsword hauled back high over the left shoulder, crosses the body, ends out wide right; tip drags (punish)
        o['sw.u1'] = { sword: { a: 1.5, dx: -10, dy: -12 }, armL: { a: 0.7 }, armR: { a: 0.55 }, torso: { a: -0.06, dy: -1 }, head: { a: -0.05 } };
        o['sw.u2'] = { sword: { a: 2.35, dx: -18, dy: -24 }, armL: { a: 1.1 }, armR: { a: 0.95 }, torso: { a: -0.1, dy: -2 }, head: { a: -0.1, dy: -1 }, legL: { a: 0.06 }, legR: { a: -0.04 } };
        o['sw.s1'] = { sword: { a: 1.0, dx: -6, dy: -14 }, armL: { a: 0.5 }, armR: { a: 0.3 }, torso: { a: -0.03 } };
        o['sw.s2'] = { sword: { a: -1.0, dx: 10, dy: -12 }, armL: { a: -0.25 }, armR: { a: -0.7 }, torso: { a: 0.08 } };
        o['sw.s3'] = { sword: { a: -1.75, dx: 18, dy: -6 }, armL: { a: -0.5 }, armR: { a: -1.0 }, torso: { a: 0.13, dy: 2 }, head: { a: 0.08 }, legL: { a: -0.04 }, legR: { a: 0.08 } };
        o['sw.r1'] = { sword: { a: -0.7, dx: 14, dy: 8 }, armL: { a: -0.2 }, armR: { a: -0.55 }, torso: { a: 0.12, dy: 6 }, head: { a: 0.2, dy: 3 } };
        // MIST: blade turned point-up before the face, rises tall and still; sags after
        o['ca.u1'] = { sword: { a: 3.14, dy: -6 }, armL: { a: 0.1 }, armR: { a: -0.1 }, torso: { dy: -2 }, head: { a: -0.06, dy: -1 } };
        o['ca.u2'] = { sword: { a: 3.14, dy: -16 }, armL: { a: 0.15 }, armR: { a: -0.15 }, torso: { dy: -4 }, head: { a: -0.12, dy: -2 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o['ca.s1'] = o['ca.s2'] = o['ca.s3'] = { sword: { a: 3.14, dy: -20 }, armL: { a: 0.2 }, armR: { a: -0.2 }, torso: { dy: -5 }, head: { a: -0.15, dy: -2 } };
        o['ca.r1'] = { sword: { a: 0.15, dy: 4 }, armL: { a: 0.1 }, armR: { a: -0.1 }, torso: { a: 0.05, dy: 4 }, head: { a: 0.2, dy: 3 } };
        // PLUNGE: greatsword hoisted point-down high over the head (vertical lane), driven into the floor; braced low over it (punish)
        o['ov.u1'] = { sword: { dy: -26 }, armL: { a: 0.35 }, armR: { a: -0.35 }, torso: { dy: -2 }, head: { a: -0.05 } };
        o['ov.u2'] = { sword: { dy: -46 }, armL: { a: 0.6 }, armR: { a: -0.6 }, torso: { dy: -4 }, head: { a: -0.1, dy: -1 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o['ov.s1'] = { sword: { dy: -20 }, armL: { a: 0.3 }, armR: { a: -0.3 } };
        o['ov.s2'] = J({ sword: { dy: 10 }, torso: { dy: 5 } }, legsK(['legL', 'legR'], 0.93, 91));
        o['ov.s3'] = J({ sword: { dy: 14 }, torso: { dy: 9 }, head: { a: 0.06, dy: 2 } }, legsK(['legL', 'legR'], 0.89, 91));
        o['ov.r1'] = J({ sword: { dy: 14 }, torso: { dy: 9 }, head: { a: 0.16, dy: 3 } }, legsK(['legL', 'legR'], 0.89, 91));
        return deathH(o, this.D); } },
    colossus: { spr: 's_colossus', W: 137, H: 178, pad: { x: 84, t: 88 },
      parts: { head: { piv: [69, 38], par: 'torso', has: B(48, 0, 90, 38) },
        armL: { piv: [42, 42], par: 'torso', has: (x, y, m) => x <= 50 + m && y >= 28 - m && (y < 110 || x <= 44 + m) },
        armR: { piv: [96, 42], par: 'torso', has: (x, y, m) => x >= 88 - m && y >= 28 - m && (y < 110 || x >= 95 - m) },
        legL: { piv: [56, 110], join: 'torso', has: B(44, 110, 68, 178) }, legR: { piv: [84, 110], join: 'torso', has: B(70, 110, 96, 178) }, torso: { piv: [69, 110], has: ALL } },
      claim: ['head', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'],
      mir: { armL: 'armR', armR: 'armL', legL: 'legR', legR: 'legL' }, atk: { charge: 'th', slam: 'ov', sweep: 'sw' },
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'], legs: ['legL', 'legR'], armL: 'armL', armR: 'armR', L: 68, s: 1 },
      poses() {
        const o = walkB(['legL', 'legR'], ['armL', 'armR']);
        o.idle = { torso: { dy: 1 }, head: { a: 0.03 }, armL: { a: 0.02 }, armR: { a: -0.02 } };
        o.h1 = { torso: { a: -0.05, dy: 2 }, head: { a: -0.2 }, armL: { a: 0.25 }, armR: { a: -0.25 } };
        // SLAM: both fists hauled straight up over the head (vertical lane), crash down, knees bent, fists in the dirt (punish)
        o['ov.u1'] = { armL: { a: 1.6 }, armR: { a: -1.6 }, torso: { dy: -2 }, head: { dy: -1 } };
        o['ov.u2'] = { armL: { a: 2.75, dy: -4 }, armR: { a: -2.75, dy: -4 }, torso: { dy: -5 }, head: { dy: -3, a: -0.06 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o['ov.s1'] = { armL: { a: 1.6 }, armR: { a: -1.6 }, torso: { dy: 0 } };
        o['ov.s2'] = J({ armL: { a: 0.2, dy: 4 }, armR: { a: -0.2, dy: 4 }, torso: { dy: 6 }, head: { dy: 2 } }, legsK(['legL', 'legR'], 0.92, 68));
        o['ov.s3'] = J({ armL: { a: -0.15, dy: 6 }, armR: { a: 0.15, dy: 6 }, torso: { dy: 10 }, head: { dy: 3, a: 0.05 } }, legsK(['legL', 'legR'], 0.86, 68));
        o['ov.r1'] = J({ armL: { a: -0.1, dy: 5 }, armR: { a: 0.1, dy: 5 }, torso: { dy: 9 }, head: { a: 0.14, dy: 4 } }, legsK(['legL', 'legR'], 0.87, 68));
        // SWEEP: left fist wound far out and up, the whole torso turns, swings across to the right
        o['sw.u1'] = { armL: { a: 1.2 }, armR: { a: 0.3 }, torso: { a: -0.08 }, head: { a: -0.05 } };
        o['sw.u2'] = { armL: { a: 2.1, dy: -3 }, armR: { a: 0.5 }, torso: { a: -0.14, dy: -2 }, head: { a: -0.1 }, legL: { a: 0.06 } };
        o['sw.s1'] = { armL: { a: 1.0 }, armR: { a: 0.2 }, torso: { a: -0.04 } };
        o['sw.s2'] = { armL: { a: -0.7 }, armR: { a: -0.5 }, torso: { a: 0.1 } };
        o['sw.s3'] = { armL: { a: -1.15 }, armR: { a: -0.8 }, torso: { a: 0.15, dy: 2 }, head: { a: 0.1 }, legR: { a: 0.06 } };
        o['sw.r1'] = { armL: { a: -0.6, dy: 4 }, armR: { a: -0.4, dy: 3 }, torso: { a: 0.12, dy: 6 }, head: { a: 0.16, dy: 3 } };
        // CHARGE: sinks low, fists out wide, head tucked; drives in; ends hunched (punish)
        o['th.u1'] = J({ torso: { dy: 5 }, head: { dy: 3 }, armL: { a: 0.3 }, armR: { a: -0.3 } }, legsK(['legL', 'legR'], 0.93, 68));
        o['th.u2'] = J({ torso: { dy: 10 }, head: { dy: 6 }, armL: { a: 0.6, dy: 2 }, armR: { a: -0.6, dy: 2 } }, legsK(['legL', 'legR'], 0.86, 68));
        o['th.s1'] = { torso: { dy: -2 }, armL: { a: -0.2 }, armR: { a: 0.2 }, legL: { a: -0.08 }, legR: { a: 0.04, dy: -4 } };
        o['th.s2'] = { torso: { dy: -3 }, armL: { a: -0.4 }, armR: { a: 0.4 }, legL: { a: 0.08, dy: -4 }, legR: { a: -0.08 } };
        o['th.s3'] = { torso: { dy: 2 }, armL: { a: -0.3 }, armR: { a: 0.3 } };
        o['th.r1'] = J({ torso: { dy: 8, a: 0.04 }, head: { dy: 4, a: 0.12 }, armL: { a: 0.1, dy: 3 }, armR: { a: -0.1, dy: 3 } }, legsK(['legL', 'legR'], 0.89, 68));
        return deathH(o, this.D); } },
    alphawolf: { spr: 's_alphawolf', W: 160, H: 206, pad: { x: 70, t: 70 },
      parts: { head: { piv: [82, 80], par: 'torso', has: B(56, 0, 110, 80) },
        armL: { piv: [52, 50], par: 'torso', has: (x, y, m) => (x <= 58 + m && y >= 35 - m && y < 150) || (x <= 44 + m && y >= 150 && y <= 192) },
        armR: { piv: [108, 50], par: 'torso', has: (x, y, m) => (x >= 104 - m && y >= 35 - m && y < 150) || (x >= 128 - m && y >= 150 && y <= 192) },
        legL: { piv: [58, 150], join: 'torso', has: B(26, 150, 82, 206) }, legR: { piv: [108, 150], join: 'torso', has: B(84, 150, 138, 206) }, torso: { piv: [82, 150], has: ALL } },
      claim: ['head', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'],
      mir: { armL: 'armR', armR: 'armL', legL: 'legR', legR: 'legL' }, atk: { claw: 'sw', pounce: 'th', rend: 'ov' },
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR'], legs: ['legL', 'legR'], armL: 'armL', armR: 'armR', L: 56, s: 1 },
      poses() {
        const o = walkB(['legL', 'legR'], ['armL', 'armR'], (s) => ({ head: { a: 0.05 * s, dy: Math.abs(s) * 2 } }));
        o.idle = { torso: { dy: 2 }, head: { a: 0.04, dy: 1 }, armL: { a: 0.04 }, armR: { a: -0.04 } };
        o.h1 = { torso: { a: -0.06, dy: 2 }, head: { a: -0.25, dy: -2 }, armL: { a: 0.3 }, armR: { a: -0.3 } };
        o['sw.u1'] = { armL: { a: 1.0, dy: -4 }, armR: { a: 0.2 }, torso: { a: -0.06 }, head: { a: -0.08 } };
        o['sw.u2'] = { armL: { a: 1.9, dy: -8 }, armR: { a: 0.3 }, torso: { a: -0.12, dy: -3 }, head: { a: -0.14, dy: -2 } };
        o['sw.s1'] = { armL: { a: 0.9, dy: -4 }, torso: { a: -0.03 } };
        o['sw.s2'] = { armL: { a: -0.7 }, armR: { a: -0.2 }, torso: { a: 0.1 }, head: { a: 0.08 } };
        o['sw.s3'] = { armL: { a: -1.1, dy: 2 }, armR: { a: -0.3 }, torso: { a: 0.16, dy: 3 }, head: { a: 0.14 } };
        o['sw.r1'] = { armL: { a: -0.5, dy: 5 }, torso: { a: 0.12, dy: 6 }, head: { a: 0.18, dy: 5 } };
        // REND: rears up, both claws high over the head; rakes straight down; crouched, head low (punish)
        o['ov.u1'] = { armL: { a: 1.0 }, armR: { a: -1.0 }, torso: { dy: -3 }, head: { dy: -4 } };
        o['ov.u2'] = { armL: { a: 2.6, dy: -6 }, armR: { a: -2.6, dy: -6 }, torso: { dy: -7 }, head: { dy: -6, a: -0.06 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o['ov.s1'] = { armL: { a: 0.9 }, armR: { a: -0.9 }, torso: { dy: -2 } };
        o['ov.s2'] = J({ armL: { a: 0.1, dy: 4 }, armR: { a: -0.1, dy: 4 }, torso: { dy: 5 } }, legsK(['legL', 'legR'], 0.92, 56));
        o['ov.s3'] = J({ armL: { a: -0.25, dy: 6 }, armR: { a: 0.25, dy: 6 }, torso: { dy: 8 }, head: { dy: 4 } }, legsK(['legL', 'legR'], 0.86, 56));
        o['ov.r1'] = J({ armL: { a: -0.15, dy: 6 }, armR: { a: 0.15, dy: 6 }, torso: { dy: 8 }, head: { dy: 5, a: 0.1 } }, legsK(['legL', 'legR'], 0.86, 56));
        // POUNCE: coils low, claws out; springs up, claws thrown high; lands low and open (punish)
        o['th.u1'] = J({ torso: { dy: 5 }, head: { dy: 3 }, armL: { a: 0.25 }, armR: { a: -0.25 } }, legsK(['legL', 'legR'], 0.91, 56));
        o['th.u2'] = J({ torso: { dy: 10 }, head: { dy: 5 }, armL: { a: 0.5 }, armR: { a: -0.5 } }, legsK(['legL', 'legR'], 0.82, 56));
        o['th.s1'] = { torso: { dy: -8 }, head: { dy: -3 }, armL: { a: 0.7, dy: -4 }, armR: { a: -0.7, dy: -4 }, legL: { a: 0.1, dy: -8 }, legR: { a: -0.1, dy: -8 } };
        o['th.s2'] = { torso: { dy: -6 }, armL: { a: 0.9 }, armR: { a: -0.9 }, legL: { a: 0.08, dy: -6 }, legR: { a: -0.08, dy: -6 } };
        o['th.s3'] = J({ torso: { dy: 6 }, head: { dy: 4 }, armL: { a: 0.3, dy: 4 }, armR: { a: -0.3, dy: 4 } }, legsK(['legL', 'legR'], 0.89, 56));
        o['th.r1'] = J({ torso: { dy: 9 }, head: { dy: 6, a: 0.08 }, armL: { a: 0.1, dy: 5 }, armR: { a: -0.1, dy: 5 } }, legsK(['legL', 'legR'], 0.84, 56));
        return deathH(o, this.D); } },
    matriarch: { spr: 's_matriarch', W: 202, H: 198, pad: { x: 30, t: 44, b: 0 },
      parts: { head: { piv: [101, 55], par: 'torso', has: B(80, 0, 122, 55) },
        armL: { piv: [80, 88], par: 'torso', has: B(46, 86, 82, 165) }, armR: { piv: [122, 88], par: 'torso', has: B(120, 86, 154, 135) },
        wingL: { piv: [82, 48], par: 'torso', has: (x, y, m) => y <= 152 && (x <= 64 + m || (x <= 80 + m && y <= 86)) },
        wingR: { piv: [120, 48], par: 'torso', has: (x, y, m) => y <= 152 && (x >= 140 - m || (x >= 122 - m && y <= 86)) },
        tail: { piv: [104, 150], par: 'torso', has: B(76, 150, 136, 198) }, torso: { piv: [101, 150], has: ALL } },
      claim: ['head', 'armL', 'armR', 'wingL', 'wingR', 'tail', 'torso'], order: ['wingL', 'wingR', 'tail', 'torso', 'head', 'armL', 'armR'],
      mir: { armL: 'armR', armR: 'armL', wingL: 'wingR', wingR: 'wingL' }, atk: { gust: 'ca', swoop: 'ov', toll: 'ca' },
      D: { list: ['torso', 'head', 'armL', 'armR', 'wingL', 'wingR', 'tail'], armL: 'armL', armR: 'armR', wings: ['wingL', 'wingR'], robe: 1, s: 1 },
      poses() {
        const o = walk8((s, c) => ({ torso: { dy: 2 * s }, wingL: { a: 0.16 * c }, wingR: { a: -0.16 * c }, tail: { a: 0.06 * s }, head: { a: 0.02 * s }, armL: { a: 0.05 * s }, armR: { a: 0.05 * s } }));
        o.idle = { torso: { dy: 1 }, wingL: { a: 0.05 }, wingR: { a: -0.05 }, tail: { a: 0.04 } };
        o.h1 = { torso: { a: -0.05, dy: 2 }, head: { a: -0.2 }, wingL: { a: -0.15 }, wingR: { a: 0.25 }, armL: { a: 0.25 }, armR: { a: -0.25 } };
        // GUST / TOLL: wings flung up and wide, claws up; great downbeat; wings sag (punish)
        o['ca.u1'] = { wingL: { a: 0.25 }, wingR: { a: -0.25 }, torso: { dy: -3 }, head: { dy: -1, a: -0.05 }, armL: { a: 0.4 }, armR: { a: -0.4 } };
        o['ca.u2'] = { wingL: { a: 0.5, dy: -3 }, wingR: { a: -0.5, dy: -3 }, torso: { dy: -6 }, head: { dy: -2, a: -0.1 }, armL: { a: 0.9 }, armR: { a: -0.9 }, tail: { a: 0.1 } };
        o['ca.s1'] = { wingL: { a: -0.3, dy: 3 }, wingR: { a: 0.3, dy: 3 }, torso: { dy: -2 }, armL: { a: 0.6 }, armR: { a: -0.6 } };
        o['ca.s2'] = { wingL: { a: -0.42, dy: 5 }, wingR: { a: 0.42, dy: 5 }, armL: { a: 0.5 }, armR: { a: -0.5 } };
        o['ca.s3'] = { wingL: { a: -0.3, dy: 4 }, wingR: { a: 0.3, dy: 4 }, torso: { dy: 2 } };
        o['ca.r1'] = { wingL: { a: -0.2, dy: 6 }, wingR: { a: 0.2, dy: 6 }, torso: { dy: 4, a: 0.04 }, head: { a: 0.15, dy: 3 }, armL: { a: 0.1 }, armR: { a: -0.1 }, tail: { a: -0.08 } };
        // SWOOP: climbs, wings raised high, claws cocked; dives, claws forward; lands low, wings dropped (punish)
        o['ov.u1'] = { torso: { dy: -8 }, wingL: { a: 0.45 }, wingR: { a: -0.45 }, armL: { a: 0.3 }, armR: { a: -0.3 }, head: { dy: -1 } };
        o['ov.u2'] = { torso: { dy: -18 }, wingL: { a: 0.75, dy: -3 }, wingR: { a: -0.75, dy: -3 }, armL: { a: 0.7 }, armR: { a: -0.7 }, head: { dy: -2, a: -0.08 }, tail: { a: 0.15 } };
        o['ov.s1'] = { torso: { dy: -6 }, wingL: { a: 0.6 }, wingR: { a: -0.6 }, armL: { a: -0.3 }, armR: { a: 0.3 } };
        o['ov.s2'] = { torso: { dy: 2 }, wingL: { a: 0.55, dy: 4 }, wingR: { a: -0.55, dy: 4 }, armL: { a: -0.5 }, armR: { a: 0.5 }, head: { dy: 2 } };
        o['ov.s3'] = { torso: { dy: 4 }, wingL: { a: -0.2, dy: 6 }, wingR: { a: 0.2, dy: 6 }, armL: { a: -0.3, dy: 3 }, armR: { a: 0.3, dy: 3 }, head: { dy: 3, a: 0.08 } };
        o['ov.r1'] = { torso: { dy: 4, sy: 0.95 }, wingL: { a: -0.35, dy: 8 }, wingR: { a: 0.35, dy: 8 }, head: { a: 0.18, dy: 4 }, armL: { a: 0.1 }, armR: { a: -0.1 } };
        return deathH(o, this.D); } },
    minotaur: { spr: 's_minotaur', W: 149, H: 212, pad: { x: 74, t: 76 },
      parts: { head: { piv: [86, 48], par: 'torso', has: B(55, 0, 118, 48) },
        axe: { piv: [40, 132], par: 'armL', has: (x, y, m) => x <= 60 + m && y >= 126 - m },
        armL: { piv: [60, 52], par: 'torso', has: (x, y, m) => x <= 64 + m && x >= 14 - m && y >= 40 - m && y <= 146 + m },
        armR: { piv: [118, 52], par: 'torso', has: B(112, 40, 149, 152) },
        legL: { piv: [74, 145], join: 'torso', has: B(60, 145, 92, 212) }, legR: { piv: [110, 145], join: 'torso', has: B(94, 145, 130, 212) }, torso: { piv: [92, 145], has: ALL } },
      claim: ['head', 'axe', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'head', 'armR', 'armL', 'axe'],
      mir: { armL: 'armR', armR: 'armL', legL: 'legR', legR: 'legL' }, atk: { cleave: 'sw', stomp: 'ov', gore: 'th', throw: 'ca' },
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR', 'axe'], legs: ['legL', 'legR'], armL: 'armL', armR: 'armR', wpn: 'axe', wfall: { a: 0.9, dx: -8, dy: 10 }, L: 67, s: 1 },
      poses() {
        const o = walkB(['legL', 'legR'], ['armL', 'armR'], (s) => ({ axe: { a: 0.06 * s } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.04 }, axe: { a: 0.03 } };
        o.h1 = { torso: { a: -0.06, dy: 2 }, head: { a: -0.22 }, armL: { a: 0.2 }, armR: { a: -0.25 } };
        // CLEAVE: axe swung up and back over the left shoulder, whole body coiled; sweeps across; buried low right (punish)
        o['sw.u1'] = { armL: { a: 1.3 }, axe: { a: 0.4 }, armR: { a: 0.15 }, torso: { a: -0.07 }, head: { a: -0.06 } };
        o['sw.u2'] = { armL: { a: 2.4, dy: -4 }, axe: { a: 0.7 }, armR: { a: 0.25 }, torso: { a: -0.13, dy: -3 }, head: { a: -0.12 }, legL: { a: 0.05 } };
        o['sw.s1'] = { armL: { a: 1.4 }, axe: { a: 0.3 }, torso: { a: -0.05 } };
        o['sw.s2'] = { armL: { a: -0.6 }, axe: { a: -0.4 }, armR: { a: -0.3 }, torso: { a: 0.1 } };
        o['sw.s3'] = { armL: { a: -1.2 }, axe: { a: -0.6 }, armR: { a: -0.5 }, torso: { a: 0.16, dy: 3 }, head: { a: 0.12 } };
        o['sw.r1'] = { armL: { a: -0.7, dy: 6 }, axe: { a: -0.3 }, torso: { a: 0.13, dy: 7 }, head: { a: 0.2, dy: 4 } };
        // STOMP: right knee hauled high, arms thrown wide; hoof comes down; braced low (punish)
        o['ov.u1'] = { legR: { sy: 0.82, a: -0.1 }, torso: { dy: -2 }, armL: { a: 0.5 }, armR: { a: -0.5 }, head: { dy: -1 } };
        o['ov.u2'] = { legR: { sy: 0.62, a: -0.18 }, torso: { dy: -4, a: 0.04 }, armL: { a: 0.95 }, armR: { a: -0.95 }, head: { dy: -3, a: -0.08 } };
        o['ov.s1'] = { legR: { sy: 0.9 }, torso: { dy: -1 }, armL: { a: 0.4 }, armR: { a: -0.4 } };
        o['ov.s2'] = J({ torso: { dy: 5 }, armL: { a: 0.1 }, armR: { a: -0.1 } }, legsK(['legL', 'legR'], 0.93, 67));
        o['ov.s3'] = J({ torso: { dy: 8 }, head: { dy: 3, a: 0.06 }, armL: { a: -0.05 }, armR: { a: 0.05 } }, legsK(['legL', 'legR'], 0.88, 67));
        o['ov.r1'] = J({ torso: { dy: 8, a: 0.03 }, head: { dy: 5, a: 0.14 } }, legsK(['legL', 'legR'], 0.88, 67));
        // GORE: horns dropped low, shoulders up; drives in; overextended, head down (punish)
        o['th.u1'] = J({ head: { dy: 8 }, torso: { dy: 4 }, armL: { a: 0.3 }, armR: { a: -0.3 } }, legsK(['legL', 'legR'], 0.94, 67));
        o['th.u2'] = J({ head: { dy: 16, a: 0.04 }, torso: { dy: 8 }, armL: { a: 0.5 }, armR: { a: -0.5 } }, legsK(['legL', 'legR'], 0.88, 67));
        o['th.s1'] = { head: { dy: 6 }, torso: { dy: -2 }, legL: { a: -0.1 } };
        o['th.s2'] = { head: { dy: 4 }, torso: { dy: -3 }, armL: { a: -0.3 }, armR: { a: 0.3 } };
        o['th.s3'] = J({ head: { dy: 10 }, torso: { dy: 4 } }, legsK(['legL', 'legR'], 0.94, 67));
        o['th.r1'] = J({ head: { dy: 14, a: 0.1 }, torso: { dy: 9 } }, legsK(['legL', 'legR'], 0.87, 67));
        // THROW: free arm wound high behind the head; hurls forward; follow-through
        o['ca.u1'] = { armR: { a: -1.3 }, torso: { a: 0.06 }, head: { a: 0.04 } };
        o['ca.u2'] = { armR: { a: -2.6, dy: -4 }, torso: { a: 0.1, dy: -3 }, head: { a: 0.08 } };
        o['ca.s1'] = { armR: { a: -1.0 }, torso: { a: 0.02 } };
        o['ca.s2'] = { armR: { a: 0.4 }, torso: { a: -0.08 } };
        o['ca.s3'] = { armR: { a: 0.6 }, torso: { a: -0.1, dy: 3 } };
        o['ca.r1'] = { armR: { a: 0.3, dy: 4 }, torso: { a: -0.06, dy: 6 }, head: { a: 0.15, dy: 4 } };
        return deathH(o, this.D); } },
    witch: { spr: 's_witch', W: 130, H: 198, pad: { x: 54, t: 56 },
      parts: { head: { piv: [70, 62], par: 'torso', has: B(52, 22, 88, 62) },
        armL: { piv: [54, 66], par: 'torso', has: (x, y, m) => x <= 58 + m && y >= 4 - m && y <= 86 + m },
        staff: { piv: [100, 66], par: 'torso', has: (x, y, m) => x >= 90 - m && y <= 190 && (y <= 76 + m || (x >= 95 - m && x <= 106 + m)) },
        torso: { piv: [68, 196], has: ALL } },
      claim: ['head', 'armL', 'staff', 'torso'], order: ['torso', 'head', 'staff', 'armL'],
      mir: {}, atk: { volley: 'sw', raise: 'ov', hands: 'ca' },
      D: { list: ['torso', 'head', 'armL', 'staff'], armL: 'armL', wpn: 'staff', wfall: { a: 0.5, dx: 14, dy: 20 }, robe: 1, s: 1 },
      poses() {
        const o = walk8((s, c) => ({ torso: { dy: -Math.abs(c) * 1.5, a: 0.015 * s }, head: { a: 0.03 * s }, armL: { a: 0.05 * s }, staff: { a: 0.03 * s, dy: -Math.abs(c) } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.03 }, armL: { a: 0.04 } };
        o.h1 = { torso: { a: -0.05, sy: 0.97 }, head: { a: -0.22 }, armL: { a: -0.3 }, staff: { a: 0.1 } };
        // VOLLEY: casting hand drawn up and back; sweeps across the room; hangs out wide (punish)
        o['sw.u1'] = { armL: { a: 0.45 }, torso: { a: -0.04 }, head: { a: -0.05 }, staff: { a: 0.05 } };
        o['sw.u2'] = { armL: { a: 0.85, dy: -3 }, torso: { a: -0.08, dy: -2 }, head: { a: -0.1 }, staff: { a: 0.1 } };
        o['sw.s1'] = { armL: { a: 0.2 }, torso: { a: -0.02 } };
        o['sw.s2'] = { armL: { a: -0.9 }, torso: { a: 0.06 }, head: { a: 0.05 } };
        o['sw.s3'] = { armL: { a: -1.3 }, torso: { a: 0.09 }, head: { a: 0.08 } };
        o['sw.r1'] = { armL: { a: -0.8, dy: 4 }, torso: { a: 0.06, sy: 0.97 }, head: { a: 0.16, dy: 3 } };
        // RAISE: staff lifted high off the floor, hand up; staff driven down; bowed (punish)
        o['ov.u1'] = { staff: { dy: -14 }, armL: { a: 0.3 }, torso: { dy: -2 }, head: { a: -0.06 } };
        o['ov.u2'] = { staff: { dy: -30, a: -0.06 }, armL: { a: 0.6 }, torso: { dy: -4 }, head: { a: -0.12, dy: -1 } };
        o['ov.s1'] = { staff: { dy: -10 }, armL: { a: 0.3 } };
        o['ov.s2'] = { staff: { dy: 4, a: -0.08 }, torso: { dy: 2 } };
        o['ov.s3'] = { staff: { dy: 6, a: -0.12 }, torso: { dy: 3, sy: 0.97 }, head: { a: 0.08 } };
        o['ov.r1'] = { staff: { dy: 6, a: -0.15 }, torso: { sy: 0.95 }, head: { a: 0.16, dy: 3 }, armL: { a: -0.2 } };
        // HANDS: casting hand thrust high over her head, rises tall; hangs, head bowed
        o['ca.u1'] = { armL: { a: 0.5 }, torso: { dy: -2 }, head: { a: -0.08 } };
        o['ca.u2'] = { armL: { a: 0.95, dy: -4 }, torso: { dy: -4 }, head: { a: -0.15, dy: -1 }, staff: { a: 0.08 } };
        o['ca.s1'] = o['ca.s2'] = o['ca.s3'] = { armL: { a: 1.0, dy: -5 }, torso: { dy: -5 }, head: { a: -0.18, dy: -1 } };
        o['ca.r1'] = { armL: { a: -0.3, dy: 3 }, torso: { sy: 0.96 }, head: { a: 0.18, dy: 3 } };
        return deathH(o, this.D); } },
    lich: { spr: 's_lich', W: 166, H: 228, pad: { x: 70, t: 60 },
      parts: { head: { piv: [88, 62], par: 'torso', has: B(68, 0, 110, 62) },
        armL: { piv: [66, 64], par: 'torso', has: B(28, 58, 72, 118) },
        staff: { piv: [36, 88], par: 'armL', has: (x, y, m) => x <= 54 + m && (y <= 112 || (x >= 29 - m && x <= 43 + m && y <= 192)) },
        armR: { piv: [120, 66], par: 'torso', has: B(118, 58, 166, 128) }, torso: { piv: [86, 226], has: ALL } },
      claim: ['head', 'armL', 'staff', 'armR', 'torso'], order: ['torso', 'head', 'armR', 'staff', 'armL'],
      mir: {}, atk: { guards: 'ca', nova: 'ov', spears: 'th' },
      D: { list: ['torso', 'head', 'armL', 'armR', 'staff'], armL: 'armL', armR: 'armR', wpn: 'staff', wfall: { a: -0.6, dx: -10, dy: 20 }, robe: 1, s: 1 },
      poses() {
        const o = walk8((s, c) => ({ torso: { dy: -Math.abs(c) * 1.5, a: 0.012 * s }, head: { a: 0.025 * s }, armL: { a: 0.03 * s }, armR: { a: 0.05 * s }, staff: { a: -0.03 * s } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.03 }, armR: { a: -0.05 } };
        o.h1 = { torso: { a: -0.05, sy: 0.97 }, head: { a: -0.2 }, armR: { a: 0.3 }, armL: { a: -0.1 } };
        // GUARDS: staff hoisted high, free hand raised; staff struck down; sags
        o['ca.u1'] = { armL: { a: 0.3 }, armR: { a: -0.5 }, torso: { dy: -2 }, head: { a: -0.05 } };
        o['ca.u2'] = { armL: { a: 0.55, dy: -4 }, armR: { a: -1.1 }, staff: { a: -0.15 }, torso: { dy: -4 }, head: { a: -0.1 } };
        o['ca.s1'] = { armL: { a: 0.35 }, armR: { a: -0.8 }, torso: { dy: -2 } };
        o['ca.s2'] = { armL: { a: 0.1 }, armR: { a: -0.4 }, torso: { dy: 1 } };
        o['ca.s3'] = { armL: { a: 0.05 }, armR: { a: -0.3 }, torso: { dy: 2 } };
        o['ca.r1'] = { torso: { sy: 0.96 }, head: { a: 0.15, dy: 3 }, armR: { a: 0.1 } };
        // NOVA: both arms flung high, staff overhead, rises; released down and out; bowed (punish)
        o['ov.u1'] = { armL: { a: 0.6 }, armR: { a: -0.9 }, torso: { dy: -3 }, head: { a: -0.08 } };
        o['ov.u2'] = { armL: { a: 1.1, dy: -4 }, armR: { a: -1.8, dy: -4 }, staff: { a: -0.3 }, torso: { dy: -6 }, head: { a: -0.15, dy: -2 } };
        o['ov.s1'] = { armL: { a: 0.8 }, armR: { a: -1.4 }, torso: { dy: -3 } };
        o['ov.s2'] = { armL: { a: -0.1 }, armR: { a: 0.3 }, torso: { dy: 2 } };
        o['ov.s3'] = { armL: { a: -0.2 }, armR: { a: 0.5 }, torso: { dy: 3 } };
        o['ov.r1'] = { armR: { a: 0.2 }, torso: { sy: 0.96 }, head: { a: 0.18, dy: 3 } };
        // SPEARS: staff tipped back, free hand drawn in; staff levelled out at you; leans in (punish)
        o['th.u1'] = { staff: { a: -0.25 }, armL: { a: 0.2 }, armR: { a: -0.4 }, torso: { a: -0.04 } };
        o['th.u2'] = { staff: { a: -0.5 }, armL: { a: 0.35, dy: -3 }, armR: { a: -0.8 }, torso: { a: -0.08, dy: -2 }, head: { a: -0.1 } };
        o['th.s1'] = { staff: { a: 0.3 }, armR: { a: -0.2 }, torso: { a: 0.02 } };
        o['th.s2'] = { staff: { a: 0.7 }, armL: { a: -0.15 }, torso: { a: 0.06 } };
        o['th.s3'] = { staff: { a: 0.8 }, armL: { a: -0.2 }, torso: { a: 0.08, dy: 2 } };
        o['th.r1'] = { staff: { a: 0.5, dy: 4 }, torso: { a: 0.06, sy: 0.97 }, head: { a: 0.15, dy: 3 } };
        return deathH(o, this.D); } },
    uknight: { spr: 's_uknight', W: 136, H: 216, pad: { x: 80, t: 90 },
      parts: { head: { piv: [60, 48], par: 'torso', has: B(40, 0, 80, 48) },
        sword: { piv: [40, 88], par: 'armL', has: (x, y, m) => x >= 24 - m && x <= 54 + m && y >= 82 - m },
        armL: { piv: [44, 54], par: 'torso', has: B(12, 44, 58, 100) }, armR: { piv: [86, 54], par: 'torso', has: B(82, 44, 114, 122) },
        legL: { piv: [66, 140], join: 'torso', has: B(55, 140, 80, 216) }, legR: { piv: [92, 140], join: 'torso', has: B(81, 140, 108, 216) }, torso: { piv: [72, 140], has: ALL } },
      claim: ['head', 'sword', 'armL', 'armR', 'legL', 'legR', 'torso'], order: ['legL', 'legR', 'torso', 'armR', 'head', 'armL', 'sword'],
      mir: { armL: 'armR', armR: 'armL', legL: 'legR', legR: 'legL' }, atk: { combo: 'sw', slam: 'ov', plunge: 'th' },
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'armR', 'sword'], legs: ['legL', 'legR'], armL: 'armL', armR: 'armR', wpn: 'sword', wfall: { a: 0.7, dx: -10, dy: 16 }, L: 76, s: 1 },
      poses() {
        const o = walkB(['legL', 'legR'], ['armL', 'armR'], (s) => ({ sword: { a: -0.07 * s } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.03 }, sword: { a: 0.02 } };
        o.h1 = { torso: { a: -0.06, dy: 2 }, head: { a: -0.22 }, armL: { a: 0.2 }, armR: { a: -0.25 } };
        o['sw.u1'] = { armL: { a: 1.0 }, sword: { a: 0.4 }, armR: { a: 0.15 }, torso: { a: -0.07 }, head: { a: -0.06 } };
        o['sw.u2'] = { armL: { a: 1.7, dy: -4 }, sword: { a: 0.6 }, armR: { a: 0.25 }, torso: { a: -0.13, dy: -3 }, head: { a: -0.12 }, legL: { a: 0.05 } };
        o['sw.s1'] = { armL: { a: 0.9 }, sword: { a: 0.3 }, torso: { a: -0.05 } };
        o['sw.s2'] = { armL: { a: -0.7 }, sword: { a: -0.5 }, armR: { a: -0.3 }, torso: { a: 0.1 } };
        o['sw.s3'] = { armL: { a: -1.1 }, sword: { a: -0.7 }, armR: { a: -0.5 }, torso: { a: 0.15, dy: 3 }, head: { a: 0.12 } };
        o['sw.r1'] = { armL: { a: -0.6, dy: 5 }, sword: { a: -0.3 }, torso: { a: 0.12, dy: 6 }, head: { a: 0.2, dy: 4 } };
        // SLAM: greatsword raised straight over the head (vertical lane), crashes down, crouched, blade in the floor (punish)
        o['ov.u1'] = { armL: { a: 1.4 }, sword: { a: 0.3 }, armR: { a: -0.4 }, torso: { dy: -2 }, head: { a: -0.04 } };
        o['ov.u2'] = { armL: { a: 2.6, dy: -6 }, sword: { a: 0.45 }, armR: { a: -0.8 }, torso: { dy: -5, a: 0.03 }, head: { a: -0.1, dy: -2 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o['ov.s1'] = { armL: { a: 1.5 }, sword: { a: 0.2 }, armR: { a: -0.4 } };
        o['ov.s2'] = J({ armL: { a: 0.3 }, sword: { a: -0.25 }, torso: { dy: 5 } }, legsK(['legL', 'legR'], 0.93, 76));
        o['ov.s3'] = J({ armL: { a: -0.1, dy: 4 }, sword: { a: -0.2 }, torso: { dy: 9 }, head: { dy: 3, a: 0.06 } }, legsK(['legL', 'legR'], 0.88, 76));
        o['ov.r1'] = J({ armL: { a: -0.05, dy: 4 }, sword: { a: -0.15 }, torso: { dy: 9 }, head: { a: 0.15, dy: 4 } }, legsK(['legL', 'legR'], 0.88, 76));
        // PLUNGE: blade lifted point-down high in front, drives straight down; knelt over it (punish)
        o['th.u1'] = { armL: { a: 1.1, dy: -4 }, sword: { a: -1.1 }, torso: { dy: -2 } };
        o['th.u2'] = { armL: { a: 2.0, dy: -8 }, sword: { a: -2.0 }, armR: { a: -0.6 }, torso: { dy: -5 }, head: { a: -0.1, dy: -2 } };
        o['th.s1'] = { armL: { a: 1.2, dy: -4 }, sword: { a: -1.2 } };
        o['th.s2'] = J({ armL: { a: 0.2, dy: 6 }, sword: { a: -0.2 }, torso: { dy: 6 } }, legsK(['legL', 'legR'], 0.92, 76));
        o['th.s3'] = J({ armL: { a: 0.1, dy: 10 }, sword: { a: -0.1 }, torso: { dy: 11 }, head: { dy: 3, a: 0.08 } }, legsK(['legL', 'legR'], 0.85, 76));
        o['th.r1'] = J({ armL: { a: 0.1, dy: 10 }, sword: { a: -0.1 }, torso: { dy: 11 }, head: { dy: 4, a: 0.16 } }, legsK(['legL', 'legR'], 0.85, 76));
        return deathH(o, this.D); } },
    blackbaron: { spr: 's_m13blackbaron', W: 157, H: 226, pad: { x: 70, t: 60 },
      parts: { head: { piv: [72, 78], par: 'torso', has: B(55, 38, 90, 78) },
        armL: { piv: [60, 76], par: 'torso', has: (x, y, m) => x <= 62 + m && y >= 38 - m && (y <= 98 + m || (x >= 42 - m && y <= 140 + m)) && !(x > 46 && y < 62) },
        banner: { piv: [100, 72], par: 'torso', has: (x, y, m) => x >= 98 - m && y <= 206 },
        legL: { piv: [68, 170], join: 'torso', has: B(55, 170, 80, 226) }, legR: { piv: [94, 170], join: 'torso', has: B(81, 170, 97, 226) }, torso: { piv: [80, 170], has: ALL } },
      claim: ['head', 'armL', 'banner', 'legL', 'legR', 'torso'], order: ['banner', 'legL', 'legR', 'torso', 'head', 'armL'],
      mir: { legL: 'legR', legR: 'legL' }, atk: { combo: 'sw', slam: 'ov', plunge: 'th' },
      D: { list: ['legL', 'legR', 'torso', 'head', 'armL', 'banner'], legs: ['legL', 'legR'], armL: 'armL', wpn: 'banner', wfall: { a: 0.35, dx: 14, dy: 22 }, L: 56, s: 1 },
      poses() {
        const o = walkB(['legL', 'legR'], ['armL', 'banner']);
        o.idle = { torso: { dy: 1 }, head: { a: 0.03 }, banner: { a: 0.015 } };
        o.h1 = { torso: { a: -0.06, dy: 2 }, head: { a: -0.22 }, armL: { a: 0.25 }, banner: { a: 0.06 } };
        // COMBO: blade cocked far back left, slashes across to the right
        o['sw.u1'] = { armL: { a: -0.35 }, torso: { a: -0.06 }, head: { a: -0.06 }, banner: { a: -0.03 } };
        o['sw.u2'] = { armL: { a: -0.65, dy: -3 }, torso: { a: -0.12, dy: -2 }, head: { a: -0.1 }, banner: { a: -0.05 }, legL: { a: 0.05 } };
        o['sw.s1'] = { armL: { a: 0.2 }, torso: { a: -0.03 } };
        o['sw.s2'] = { armL: { a: 1.5 }, torso: { a: 0.08 }, banner: { a: 0.03 } };
        o['sw.s3'] = { armL: { a: 2.0 }, torso: { a: 0.13, dy: 3 }, head: { a: 0.1 }, banner: { a: 0.05 } };
        o['sw.r1'] = { armL: { a: 1.6, dy: 5 }, torso: { a: 0.1, dy: 5 }, head: { a: 0.18, dy: 3 } };
        // SLAM: blade straight up over the head, chopped down hard; bent over (punish)
        o['ov.u1'] = { armL: { a: 0.4, dy: -4 }, torso: { dy: -2 }, head: { a: -0.05 } };
        o['ov.u2'] = { armL: { a: 0.75, dy: -10 }, torso: { dy: -4 }, head: { a: -0.1, dy: -1 }, legL: { a: 0.05 }, legR: { a: -0.05 } };
        o['ov.s1'] = { armL: { a: 1.3, dy: -4 } };
        o['ov.s2'] = J({ armL: { a: 2.3 }, torso: { dy: 4 } }, legsK(['legL', 'legR'], 0.92, 56));
        o['ov.s3'] = J({ armL: { a: 2.65, dy: 4 }, torso: { dy: 7 }, head: { dy: 3, a: 0.06 } }, legsK(['legL', 'legR'], 0.87, 56));
        o['ov.r1'] = J({ armL: { a: 2.5, dy: 4 }, torso: { dy: 7 }, head: { a: 0.15, dy: 4 } }, legsK(['legL', 'legR'], 0.87, 56));
        // PLUNGE: the banner pole hoisted high, driven into the floor; braced over it (punish)
        o['th.u1'] = { banner: { dy: -12 }, torso: { dy: -2 }, head: { a: 0.04 } };
        o['th.u2'] = { banner: { dy: -26, a: -0.04 }, torso: { dy: -4, a: 0.03 }, head: { a: 0.08, dy: -1 }, armL: { a: 0.2 } };
        o['th.s1'] = { banner: { dy: -10 } };
        o['th.s2'] = J({ banner: { dy: 6 }, torso: { dy: 4 } }, legsK(['legL', 'legR'], 0.92, 56));
        o['th.s3'] = J({ banner: { dy: 8, a: 0.03 }, torso: { dy: 7 }, head: { dy: 3, a: 0.1 } }, legsK(['legL', 'legR'], 0.87, 56));
        o['th.r1'] = J({ banner: { dy: 8, a: 0.04 }, torso: { dy: 7 }, head: { dy: 4, a: 0.16 } }, legsK(['legL', 'legR'], 0.87, 56));
        return deathH(o, this.D); } },

    spider: { spr: 's_spider', W: 118, H: 152, pad: { x: 44, t: 40 },
      parts: { head: { piv: [60, 48], par: 'torso', has: B(32, 0, 88, 46) },
        fangs: { piv: [60, 86], par: 'torso', has: B(44, 84, 76, 118) },
        legL1: { piv: [44, 62], join: 'torso', has: (x, y, m) => x <= 42 + m && y < 96 + m }, legL2: { piv: [42, 96], join: 'torso', has: (x, y, m) => x <= 44 + m && y >= 96 - m },
        legR1: { piv: [74, 62], join: 'torso', has: (x, y, m) => x >= 76 - m && y < 96 + m }, legR2: { piv: [76, 96], join: 'torso', has: (x, y, m) => x >= 74 - m && y >= 96 - m },
        torso: { piv: [60, 100], has: ALL } },
      claim: ['fangs', 'head', 'legL1', 'legL2', 'legR1', 'legR2', 'torso'], order: ['legL2', 'legR2', 'legL1', 'legR1', 'torso', 'head', 'fangs'],
      mir: { legL1: 'legR1', legR1: 'legL1', legL2: 'legR2', legR2: 'legL2' }, atk: { bite: 'th', brood: 'ca', sweep: 'sw' },
      poses() {
        const o = walk8((s, c) => ({ torso: { dy: -1.5 * Math.abs(c) }, legL1: { a: 0.12 * s }, legR2: { a: 0.1 * s }, legL2: { a: -0.1 * s }, legR1: { a: -0.12 * s }, fangs: { dy: Math.abs(s) } }));
        o.idle = { torso: { dy: 1 }, fangs: { dy: 1.5 }, legL1: { a: 0.03 }, legR1: { a: -0.03 } };
        o.h1 = { torso: { dy: -3 }, legL1: { a: 0.3 }, legR1: { a: -0.3 }, legL2: { a: 0.15 }, legR2: { a: -0.15 }, fangs: { dy: 3 } };
        // BITE: rears up, front legs raised, fangs spread; slams down on you; stays low (punish)
        o['th.u1'] = { torso: { dy: -4 }, legL1: { a: 0.3 }, legR1: { a: -0.3 }, fangs: { dy: 2 }, head: { dy: -1 } };
        o['th.u2'] = { torso: { dy: -8 }, legL1: { a: 0.6 }, legR1: { a: -0.6 }, legL2: { a: 0.15 }, legR2: { a: -0.15 }, fangs: { dy: 4 }, head: { dy: -2 } };
        o['th.s1'] = { torso: { dy: -2 }, legL1: { a: 0.1 }, legR1: { a: -0.1 } };
        o['th.s2'] = { torso: { dy: 6 }, legL1: { a: -0.2 }, legR1: { a: 0.2 }, fangs: { dy: 5 } };
        o['th.s3'] = { torso: { dy: 8 }, legL1: { a: -0.25 }, legR1: { a: 0.25 }, legL2: { a: -0.1 }, legR2: { a: 0.1 }, fangs: { dy: 4 } };
        o['th.r1'] = { torso: { dy: 7 }, legL1: { a: -0.15 }, legR1: { a: 0.15 }, fangs: { dy: 2 } };
        // SWEEP: the left legs hoisted high and wide, raked across the floor to the right
        o['sw.u1'] = { legL1: { a: 0.5 }, legL2: { a: 0.3 }, torso: { a: -0.05 } };
        o['sw.u2'] = { legL1: { a: 1.0 }, legL2: { a: 0.6 }, torso: { a: -0.1, dx: -4 }, head: { a: -0.05 } };
        o['sw.s1'] = { legL1: { a: 0.4 }, legL2: { a: 0.2 } };
        o['sw.s2'] = { legL1: { a: -0.4 }, legL2: { a: -0.3 }, torso: { a: 0.06, dx: 3 } };
        o['sw.s3'] = { legL1: { a: -0.6 }, legL2: { a: -0.4 }, torso: { a: 0.1, dx: 5 }, head: { a: 0.05 } };
        o['sw.r1'] = { legL1: { a: -0.3 }, legL2: { a: -0.2 }, torso: { a: 0.08, dy: 4 } };
        // BROOD: rears tall, every leg up and spread, abdomen lifted; settles
        o['ca.u1'] = { torso: { dy: -4 }, legL1: { a: 0.25 }, legR1: { a: -0.25 }, legL2: { a: 0.12 }, legR2: { a: -0.12 }, head: { dy: -3 } };
        o['ca.u2'] = { torso: { dy: -8 }, legL1: { a: 0.5 }, legR1: { a: -0.5 }, legL2: { a: 0.3 }, legR2: { a: -0.3 }, head: { dy: -6 } };
        o['ca.s1'] = o['ca.s2'] = o['ca.s3'] = { torso: { dy: -8 }, legL1: { a: 0.55 }, legR1: { a: -0.55 }, legL2: { a: 0.32 }, legR2: { a: -0.32 }, head: { dy: -8 }, fangs: { dy: 3 } };
        o['ca.r1'] = { torso: { dy: 5 }, legL1: { a: -0.1 }, legR1: { a: 0.1 }, head: { dy: 2 } };
        // death: rears, then the legs curl in under the sinking body
        const dl = (k, dy) => ({ torso: { dy }, legL1: { a: -0.7 * k }, legR1: { a: 0.7 * k }, legL2: { a: -0.45 * k }, legR2: { a: 0.45 * k }, fangs: { dy: 3 * k } });
        o.d1 = { torso: { dy: -4 }, legL1: { a: 0.35 }, legR1: { a: -0.35 }, legL2: { a: 0.2 }, legR2: { a: -0.2 }, fangs: { dy: 4 } };
        o.d2 = dl(0.3, 4); o.d3 = dl(0.6, 10); o.d4 = dl(1, 16); o.d5 = dl(0.85, 15);
        return o; } },
    cerberax: { spr: 's_hellalpha', W: 182, H: 170, pad: { x: 46, t: 40 }, noFill: (x, y) => ((x - 38) * (x - 38)) / 2300 + ((y - 74) * (y - 74)) / 2300 <= 1,
      parts: { head: { piv: [80, 72], par: 'torso', has: (x, y, m) => ((x - 38) * (x - 38)) / ((46 + m) * (46 + m)) + ((y - 74) * (y - 74)) / ((46 + m) * (46 + m)) <= 1 },
        tail: { piv: [150, 100], par: 'torso', has: (x, y, m) => x >= 150 - m && y >= 74 - m && y <= 136 + m },
        legF: { piv: [56, 116], par: 'torso', has: (x, y, m) => x <= 90 + m && y >= 116 - m },
        legH: { piv: [130, 112], par: 'torso', has: (x, y, m) => x >= 94 - m && y >= 112 - m },
        torso: { piv: [110, 112], has: ALL } },
      claim: ['head', 'tail', 'legF', 'legH', 'torso'], order: ['legH', 'tail', 'torso', 'legF', 'head'],
      mir: {}, atk: { bite: 'th', breath: 'ca', pounce: 'ov' },
      poses() {
        const o = walk8((s, c) => ({ torso: { dy: -1.5 * Math.abs(c) }, head: { a: 0.04 * s, dy: Math.abs(s) }, legF: { a: 0.16 * s }, legH: { a: -0.16 * s }, tail: { a: 0.1 * c } }));
        o.idle = { torso: { dy: 1 }, head: { a: 0.04, dy: 1 }, tail: { a: 0.08 } };
        o.h1 = { torso: { dx: 3, dy: 1 }, head: { a: 0.08, dx: 2, dy: -2 }, tail: { a: -0.2 } };
        // BITE: head drawn back and up, jaws open; snaps forward low; overreached, head down (punish)
        o['th.u1'] = { head: { dx: 6, dy: -4, a: 0.1 }, torso: { dx: 3 } };
        o['th.u2'] = { head: { dx: 10, dy: -6, a: 0.22 }, torso: { dx: 5, dy: -2 }, legF: { a: -0.1 }, tail: { a: -0.2 } };
        o['th.s1'] = { head: { dx: -8, dy: 2, a: -0.1 }, torso: { dx: -4 } };
        o['th.s2'] = { head: { dx: -16, dy: 4, a: -0.18 }, torso: { dx: -7 }, legF: { a: 0.15 }, legH: { a: 0.12 } };
        o['th.s3'] = { head: { dx: -18, dy: 6, a: -0.1 }, torso: { dx: -8 }, legF: { a: 0.12 } };
        o['th.r1'] = { head: { dx: -12, dy: 10, a: -0.2 }, torso: { dx: -6, dy: 3 } };
        // BREATH: rears the head right back, chest swells; head thrust forward and low as the fire goes; hangs, panting
        o['ca.u1'] = { head: { a: 0.14, dy: -5, dx: 5 }, torso: { dy: -3, a: 0.04 }, tail: { a: -0.15 } };
        o['ca.u2'] = { head: { a: 0.26, dy: -8, dx: 8 }, torso: { dy: -5, a: 0.07 }, legF: { a: -0.15 }, tail: { a: -0.3 } };
        o['ca.s1'] = { head: { a: -0.15, dx: -6, dy: 4 }, torso: { dy: 0 } };
        o['ca.s2'] = o['ca.s3'] = { head: { a: -0.25, dx: -10, dy: 6 }, torso: { dx: -3 } };
        o['ca.r1'] = { head: { a: -0.3, dx: -6, dy: 10 }, torso: { dy: 3 } };
        // POUNCE: coils back on the haunches; launches high; lands long and low (punish)
        o['ov.u1'] = { torso: { dy: 4, dx: 4 }, head: { dy: 2 }, legF: { a: -0.12, sy: 0.92 }, legH: { a: 0.12, sy: 0.92 } };
        o['ov.u2'] = { torso: { dy: 8, dx: 8 }, head: { dy: 4, a: -0.06 }, legF: { a: -0.25, sy: 0.84 }, legH: { a: 0.25, sy: 0.84 }, tail: { a: -0.2 } };
        o['ov.s1'] = { torso: { dy: -12, dx: -6, a: 0.08 }, head: { dy: -3, a: 0.1 }, legF: { a: 0.5 }, legH: { a: -0.4 } };
        o['ov.s2'] = { torso: { dy: -16, dx: -12, a: 0.04 }, legF: { a: 0.6 }, legH: { a: -0.5 }, tail: { a: 0.2 } };
        o['ov.s3'] = { torso: { dy: 2, dx: -14 }, legF: { a: 0.2, sy: 0.95 }, legH: { a: -0.1, sy: 0.95 } };
        o['ov.r1'] = { torso: { dy: 6, dx: -10 }, head: { dy: 6, a: -0.15 }, legF: { sy: 0.88 }, legH: { sy: 0.88 } };
        // death: rears with a last howl, legs give, sinks onto its side
        o.d1 = { head: { a: 0.32, dy: -4 }, torso: { dy: -2 }, tail: { a: -0.3 } };
        o.d2 = { head: { a: 0.1, dy: 2 }, torso: { dy: 6 }, legF: { a: 0.2, sy: 0.88 }, legH: { a: -0.2, sy: 0.88 } };
        o.d3 = { head: { a: -0.2, dy: 6 }, torso: { dy: 13, a: -0.05 }, legF: { a: 0.45, sy: 0.75 }, legH: { a: -0.45, sy: 0.75 }, tail: { a: 0.2 } };
        o.d4 = { head: { a: -0.35, dy: 8 }, torso: { dy: 22, a: -0.08 }, legF: { a: 0.9, sy: 0.6 }, legH: { a: -0.9, sy: 0.6 }, tail: { a: 0.4 } };
        o.d5 = { head: { a: 0.22, dy: 2 }, torso: { dy: 21, a: -0.06 }, legF: { a: 0.9, sy: 0.6 }, legH: { a: -0.9, sy: 0.6 }, tail: { a: 0.3 } };
        return o; } }
  };

  for (const b of Object.keys(RIG)) M.bosses[b] = !z('fndR24_' + b);
  const FR = {}, JOBS = {}, Q_ = []; M.FR = FR; M.RIG = RIG;
  function keysOf(C) {   // walk + idle first (seen first), then the attack families, hurt, death
    const all = Object.keys(C.poses), pri = k => /^w\d|^idle$/.test(k) ? 0 : k.indexOf('.') > 0 ? 1 : /^h/.test(k) ? 2 : 3;
    return all.sort((a, b) => pri(a) - pri(b));
  }
  function prepBB(C) {
    const R = C.R, t = C.t, W = t.w, H = t.h;
    R.claim.forEach((n, k) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (C.own[y * W + x] === k) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      R.parts[n]._bb = x1 < 0 ? [0, 0, 0, 0] : [Math.max(0, x0 - JM - 1), Math.max(0, y0 - JM - 1), Math.min(W - 1, x1 + JM + 1), Math.min(H - 1, y1 + JM + 1)]; });
  }
  function want(type) {
    if (window.FNDS74 && FNDS74._restoreFreed) FNDS74._restoreFreed();
    if (JOBS[type] || !RIG[type] || !M.bosses[type]) return;
    const R = RIG[type], t = Engine.tex[R.spr]; if (!t || !t.d) return;
    if (t.w !== R.W || t.h !== R.H) { JOBS[type] = { dead: 1 }; fail('size ' + type, t.w + 'x' + t.h); return; }
    JOBS[type] = { type, C: null, keys: null, t0: performance.now() }; Q_.push(type); if (Q_.length === 1) setTimeout(pump, 40);
  }
  function step() {
    const type = Q_[0]; if (!type) return; const J = JOBS[type];
    const t0 = performance.now();
    try {
      if (!J || J.dead) { Q_.shift(); }
      else if (!J.C) { const R = RIG[type]; J.C = prep(R, Engine.tex[R.spr]); prepBB(J.C); J.keys = keysOf(J.C); FR[type] = J.C.F; M.fr[type] = 0; }
      else { do { if (!J.g) J.g = bakeGen(J.C, J.keys[0]); if (J.g.next().done) { J.g = null; J.keys.shift(); } } while (J.keys.length && performance.now() - t0 < 3);
        M.fr[type] = Object.keys(J.C.F).length; M.kb[type] = Math.round(Object.values(J.C.F).reduce((s, f) => s + f.kb, 0));
        if (!J.keys.length) { M.built[type] = Math.round(performance.now() - J.t0); J.done = 1; Q_.shift(); J.C.poses = null; } }
    } catch (er) { fail('bake ' + type, er); if (J) J.dead = 1; Q_.shift(); }
    M.ms += performance.now() - t0; M.maxSlice = Math.max(M.maxSlice || 0, Math.round(performance.now() - t0));
  }
  function pump() { step(); if (Q_.length) setTimeout(pump, 24); }   // fndS27: body split out as step() so fndX27 can pre-bake at level load; same behaviour
  M.api = { prep, bakeGen, RIG, FR, JOBS, want, step, Q_ };   // fndS25 (fndW25) reads these; no behaviour change
  M._want = t => { want(t); if (JOBS[t]) JOBS[t].pin = 1; };
  function free(type) {
    const J = JOBS[type];
    if (J && RIG[type] && window.FNDS74 && FNDS74._freed) FNDS74._freed(RIG[type].spr); if (!J) return; if (J.C) for (const n of J.C.names) delete Engine.tex[n];
    delete FR[type]; delete JOBS[type]; const i = Q_.indexOf(type); if (i >= 0) Q_.splice(i, 1); M.freed.push(type); M.fr[type] = 0; M.kb[type] = 0; delete M.built[type];
  }
  // the current level's boss: bake as soon as it exists; free a boss that is no longer on the level
  setInterval(() => { try {
    if (typeof G === 'undefined' || !G.enemies || typeof Engine === 'undefined' || !Engine.tex) return;
    const here = {}; for (const e of G.enemies) if (e && e.d && e.d.boss && RIG[e.type] && !(e.dead && e.dburst)) here[e.type] = 1;
    if (G.boss && G.boss.type && RIG[G.boss.type] && !(G.boss.dead && G.boss.dburst)) here[G.boss.type] = 1;
    for (const t in here) {
      if (window.FNDS74 && FNDS74.on && typeof FNDS74._deferRig === 'function' && FNDS74._deferRig(t)) continue;
      want(t);
    }
    for (const t in JOBS) if (!here[t] && !JOBS[t].pin) { JOBS[t].gone = (JOBS[t].gone || 0) + 1; if (JOBS[t].gone > 4) free(t); } else JOBS[t].gone = 0;
  } catch (er) { fail('tick', er); } }, 1000);
  function curScale(e, v) {
    const nm = e.d.spr; if (v.tex === nm) return [1, 1];
    const sets = [window.FNDI && FNDI.frames && FNDI.frames[nm], window.FNDF6 && FNDF6.frames && FNDF6.frames[nm], window.FNDM7 && FNDM7.frames && FNDM7.frames[nm], window.FNDM8 && FNDM8.frames && FNDM8.frames[nm]];
    for (const S of sets) if (S) for (const k in S) { const f = S[k]; if (f && f.n === v.tex) return [f.sx, f.sy]; }
    return null;
  }
  const fr = (F, p, k) => F[p + '.' + k];
  function pick(e, F, R, v) {
    const d = e.d, st = e.state;
    if (st === 'windup' || st === 'strike' || st === 'recover') {
      const fam = R.atk[e.atk]; if (!fam) return null;
      let p = fam; if (fam === 'sw') { const cs = e.atk === 'combo' ? ((e.hits || 0) % 2 ? 1 : -1) : (e.side || 1); p += cs * (v.flip ? -1 : 1) > 0 ? 'R' : 'L'; }
      const t = e.st || 0;
      if (st === 'windup') return fr(F, p, t < 0.07 ? 'u0' : t < 0.15 ? 'u1' : t < 0.24 ? 'u15' : 'u2');   // the full tell is up in a quarter second and held
      if (st === 'strike') { const k = t / (d.strike || 0.25); return fr(F, p, k < 0.2 ? 's1' : k < 0.4 ? 's12' : k < 0.6 ? 's2' : k < 0.8 ? 's23' : 's3'); }
      const rd = d.recover || 0.7; return fr(F, p, t < 0.05 ? 's3' : t < 0.1 ? 'r0' : t < rd * 0.85 ? 'r1' : 'r2');   // held, open: the punish window reads
    }
    if (e.hurtT > 0 && (st === 'chase' || st === 'idle')) { const k = 1 - e.hurtT / (e.hurtMax || 0.3); return k < 0.15 || k > 0.8 ? F.h0 : F.h1; }
    if (st === 'chase') { const ph = ((e.walk || 0) % TAU + TAU) % TAU; return F['w' + (Math.floor(ph / TAU * WN) % WN)]; }
    if (st === 'idle') return Math.sin((e.t || 0) * 1.8) > 0.2 ? F.idle : null;
    return null;
  }
  let _ev = null;
  const install = () => {
    if (typeof enemyVisual !== 'function' || typeof Engine === 'undefined' || !Engine.tex) return false;
    if (window.FNDR21 && FNDR21.on && !enemyVisual._fndR21 && (M.wt = (M.wt || 0) + 1) < 150) return false;   // sit outside fndR21
    if (enemyVisual._fndR24) return true;
    _ev = enemyVisual;
    enemyVisual = function (e) {
      const R = e && e.d && e.d.boss && RIG[e.type], F = R && M.bosses[e.type] && FR[e.type], G2 = window.FNDG21, b0 = G2 && G2.bypass;
      if (F && G2) G2.bypass = true;
      let v; try { v = _ev.apply(this, arguments); } finally { if (F && G2) G2.bypass = b0; }
      try {
        if (!v || !F) return v;
        if (e.dead) {
          if (e.deathType !== 'boss' || e.dburst) return v;
          const t = e.bossDeath || 0, f = t < 0.35 ? F.d1 : t < 0.7 ? F.d2 : t < 1.0 ? F.d3 : t < 1.9 ? F.d4 : F.d5; if (!f) return v;
          v.tex = f.n; v.w = e.w * f.sx; v.h = e.h * f.sy; v.z -= f.dz * e.h; v.lean = 0; cnt('dead'); return v;
        }
        if (e.state === 'down' || e.stagger > 0 || e.hidden) return v;
        const f = pick(e, F, R, v); if (!f) return v;
        const s = curScale(e, v); let kw, kh;
        if (s) { kw = v.w / s[0]; kh = v.h / s[1]; } else { kw = e.w; kh = e.h; cnt('base'); }
        v.tex = f.n; v.w = kw * f.sx; v.h = kh * f.sy; v.z -= f.dz * kh; if (v.legs) v.legs = 0;
        cnt(e.state);
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (er) { }
    enemyVisual._fndR24 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (er) { }
    return true;
  };
  let n = 0; const go = () => { let ok = false; try { ok = install(); } catch (er) { fail('poll', er); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); };
  setTimeout(go, 8000);
})();
