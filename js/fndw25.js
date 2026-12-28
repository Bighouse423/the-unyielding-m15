'use strict';
// ===== fndW25 (fndS25 round, owner pt737u "now just give them all better and more realistic walk animations"): real gait cycles.
//   ?fndS25=0 / ?fndW25=0   off = fndS24a exactly        ?fndW25_<type>=0   one foe type off
// Replaces only the chase / walk frames (and the flyers' wingbeat) of every rigged foe: the 9 hand rigs (fndR21), the auto-rigged
// regulars (fndR23) and the 11 bosses (fndR24). Same parts, same cut, same pixels (nearest pixel, never blended).
// A 12-frame cycle: contact, down, passing, up for each leg. Legs alternate, the lifting leg shortens (knee bends, foot comes up,
// shins fold where the rig has them); pelvis drops at each contact and rises on each passing (twice per cycle); hips sway over the
// stance leg; torso counter-turns a little, head trails; arms (or the weapon arm) swing against the legs; shields stay steady.
// Zombies shamble (slow, lurching, heads lolling; azombie lurches on its dead legs, fzombie drags a leg); four-legged foes trot on
// diagonal pairs; the spider ripples its legs; flyers beat their wings with the body rising on the downstroke, the ghost floats;
// robed casters glide; bosses take slower, heavier strides and the colossus and minotaur stomp on the lead foot.
// The cycle is driven by distance walked (the game's own e.walk, which only grows with movement), not time: no foot skate, cadence
// follows real speed, faster foes take longer strides, a foe that stops settles. Tells, strikes, recovers, hurt and deaths untouched.
// Image only: no speed, hitbox, AI, timing or damage change. Baked lazily per type, one frame per slice; bosses only while on the level.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS25') || z('fndW25');
  const M = window.FNDW25 = { v: 'fndW25a', on: !off, n: {}, err: [], built: {}, fr: {}, kb: {}, ms: 0, maxSlice: 0, freed: [] };
  M.st = () => ({ v: M.v, on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), built: Object.assign({}, M.built), fr: Object.assign({}, M.fr), kb: Object.assign({}, M.kb), ms: Math.round(M.ms), maxSlice: M.maxSlice, freed: M.freed.slice(), q: Q_.length });
  const Q_ = [];
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const TAU = Math.PI * 2, GN = 12;
  const SHAMBLE = { zombie: 1, azombie: 1, fzombie: 1, m20thrall: 1, m20ghoul: 1, m20gravedigger: 1 }, STOMP = { colossus: 1, minotaur: 1 };
  const STEADY = { shd: 1 };   // shields ride the torso, steady
  const arr = x => !x ? [] : Array.isArray(x) ? x : [x];
  // ---- roles of a rig from its own part map
  function roles(R) {
    const P = R.parts, D = R.D || {}, has = n => !!P[n];
    const legL = arr(D.legsL).concat(D.legs ? [D.legs[0]] : []).filter(has), legR = arr(D.legsR).concat(D.legs ? [D.legs[1]] : []).filter(has);
    const armL = arr(D.armsL).concat(arr(D.armL)).filter(has), armR = arr(D.armsR).concat(arr(D.armR)).filter(has);
    const kids = p => Object.keys(P).filter(n => P[n].par === p);
    const wings = arr(D.wings).filter(has).concat(['wingL', 'wingR'].filter(n => has(n) && !arr(D.wings).includes(n)));
    return { legL, legR, armL, armR, kids, wings, head: has('head') ? 'head' : null, tail: has('tail') ? 'tail' : null, robe: !!D.robe,
      quad4: ['leg0', 'leg1', 'leg2', 'leg3'].every(has), cerb: has('legF') && has('legH'), spider: ['legL1', 'legL2', 'legR1', 'legR2'].every(has) };
  }
  // ---- the gait poses (g0..g11, plus gs = settled stance). p: phase; lift of the left leg peaks at p = 90 deg, right at 270 deg
  function gait(type, R, boss, fly) {
    const ro = roles(R), o = {}, H = R.H || 100, sh = SHAMBLE[type], st = STOMP[type];
    const B = (boss ? 2.6 : 1.6) * (H / 130) * (sh ? 1.3 : 1), Sx = (boss ? 1.6 : 1.1) * (H / 130), Ta = sh ? 0.05 : boss ? 0.025 : 0.03, LIFT = (boss ? 7 : 5) * (H / 130);
    for (let i = 0; i < GN; i++) {
      const p = i / GN * TAU, s = Math.sin(p), c = Math.cos(p), lL = Math.max(0, s), lR = Math.max(0, -s), q = {};
      const put = (n, v) => { if (!n) return; const a = q[n] || (q[n] = {}); for (const k in v) a[k] = (a[k] || 0) + v[k]; };
      if (fly || (ro.wings.length && !ro.legL.length && !ro.quad4)) {   // wingbeat: body rises on the downstroke, legs dangle behind
        const up = Math.sin(p - 0.6);
        put('torso', { dy: -(boss ? 4 : 3) * (H / 130) * Math.cos(p) });
        if (ro.wings[0]) put(ro.wings[0], { a: 0.5 * c }); if (ro.wings[1]) put(ro.wings[1], { a: -0.5 * c });
        for (const n of ro.legL) put(n, { a: 0.1 * up }); for (const n of ro.legR) put(n, { a: 0.1 * up });
        if (ro.tail) put(ro.tail, { a: 0.1 * up }); if (ro.head) put(ro.head, { a: 0.03 * Math.sin(p - 1) });
        for (const n of ro.armL) put(n, { a: 0.08 * up }); for (const n of ro.armR) put(n, { a: -0.08 * up });
        if (!ro.wings.length) { q.torso = { dy: -2.5 * (H / 130) * Math.sin(p) }; }   // ghost: float bob, the tail trails
        o['g' + i] = q; continue;
      }
      if (ro.robe) {   // robed caster: glides, hem sways, staff and hands drift against each other
        put('torso', { dy: 1.6 * (H / 130) * Math.cos(2 * p), a: 0.02 * s }); if (ro.head) put(ro.head, { a: -0.03 * Math.sin(p - 0.7) });
        for (const n of ro.armL) put(n, { a: 0.07 * s }); for (const n of ro.armR) put(n, { a: 0.07 * s });
        for (const n of ['staff', 'banner']) if (R.parts[n] && R.parts[n].par === 'torso') put(n, { a: -0.04 * s });
        o['g' + i] = q; continue;
      }
      if (ro.spider) {   // ripple: each leg pair a quarter cycle behind the last
        const ph = { legL1: 0, legR2: Math.PI / 2, legR1: Math.PI, legL2: 1.5 * Math.PI };
        for (const n in ph) { const t = p + ph[n], lf = Math.max(0, Math.sin(t)); put(n, { a: (n.endsWith('1') ? 0.16 : 0.12) * Math.cos(t) * (n.indexOf('L') > 0 ? 1 : -1), dy: -3 * lf }); }
        put('torso', { dy: -1.5 * Math.abs(Math.sin(2 * p)) }); put('fangs', { dy: 1.2 * Math.abs(Math.sin(2 * p + 1)) }); if (ro.head) put(ro.head, { dy: -0.8 * Math.sin(2 * p) });
        o['g' + i] = q; continue;
      }
      if (ro.quad4 || ro.cerb) {   // trot: diagonal pairs together, body bobs twice per cycle, head nods against it
        const pairs = ro.quad4 ? [['leg0', 0], ['leg2', 0], ['leg1', Math.PI], ['leg3', Math.PI]] : [['legF', 0], ['legH', Math.PI]];
        for (const [n, ph] of pairs) { const t = p + ph, lf = Math.max(0, Math.sin(t)); put(n, { a: 0.3 * Math.cos(t), dy: ro.quad4 ? -3.5 * lf * (H / 100) : 0, sy: -0.1 * lf }); }
        put('torso', { dy: -B * Math.abs(Math.sin(2 * p)) + B * 0.5 }); if (ro.head) put(ro.head, { a: 0.05 * Math.sin(2 * p + 0.8), dy: 1.5 * Math.sin(2 * p + 0.8) }); if (ro.tail) put(ro.tail, { a: 0.14 * Math.sin(p - 1) });
        for (const k in q) if (q[k].sy) q[k].sy = 1 + q[k].sy;
        o['g' + i] = q; continue;
      }
      // biped (and frontal beasts on two legs)
      let dL = 1, dR = 1; if (type === 'fzombie') dR = 0.35;   // fzombie drags the right leg
      const down = 1 - Math.abs(s), stomp = st ? Math.pow(down, 4) * 3 * (H / 130) : 0;
      let tdy = B * (down - 0.45) + stomp; if (type === 'azombie') tdy += 2.2 * (H / 130) * Math.max(0, -s);   // dead legs: lurches down on the right step
      put('torso', { dy: tdy, dx: Sx * s * (sh ? 1.6 : 1), a: Ta * c + (sh ? 0.05 * s : 0) });
      if (ro.head) put(ro.head, { a: -Ta * 0.7 * Math.cos(p - 0.6) + (sh ? 0.08 * Math.sin(p + 1.1) : 0) });
      const leg = (n, lf, sg, dd) => { const k = lf * dd; put(n, { a: sg * 0.07 * k - 0.05 * c * (sg > 0 ? 1 : -1) * 0, dy: -LIFT * k + tdy * 0.15, sy: -0.07 * k });
        for (const ch of ro.kids(n)) put(ch, { a: -sg * 0.28 * k, dy: -LIFT * 0.4 * k }); };
      for (const n of ro.legL) leg(n, lL, 1, dL); for (const n of ro.legR) leg(n, lR, -1, dR);
      const Aa = sh ? 0.05 : boss ? 0.09 : 0.12;
      for (const n of ro.armL.concat(ro.armR)) { if (STEADY[n]) continue; put(n, { a: Aa * s * (sh ? 0.5 : 1) + (sh ? 0.04 * Math.sin(p * 2) : 0) });
        for (const ch of ro.kids(n)) if (!STEADY[ch]) put(ch, { a: Aa * 0.6 * Math.sin(p - 0.5) }); }
      for (const n of ['sword', 'axe', 'banner']) if (R.parts[n] && R.parts[n].par === 'torso') put(n, { a: 0.04 * s, dy: tdy * 0.3 });
      for (const k in q) if (q[k].sy) q[k].sy = 1 + q[k].sy;
      o['g' + i] = q;
    }
    if (!fly) o.gs = { torso: { dy: B * 0.3 } };
    return o;
  }
  // ---- sources
  const A21 = () => window.FNDR21 && FNDR21.on && FNDR21.api, A24 = () => window.FNDR24 && FNDR24.on && FNDR24.api;
  const MINE = {}, JOB = {};
  function rigOf(type) {   // -> { R, boss }
    const d = EDEF[type]; if (!d || !d.spr) return null; const a21 = A21(), a24 = A24();
    if (d.boss) { if (!a24 || !a24.RIG[type] || !a24.FR[type] || !a24.JOBS[type] || !a24.JOBS[type].done) return null; return { R: a24.RIG[type], boss: 1 }; }
    if (!a21 || !a21.FR[d.spr]) return null;
    if (a21.RIG[type] && a21.RIG[type].spr === d.spr) return { R: a21.RIG[type] };
    const t = Engine.tex[d.spr]; if (!t || !t.d) return null; const R = a21.autoRig(type, t); return R ? { R, auto: 1 } : null;
  }
  function want(type) {
    if (window.FNDS74 && FNDS74._restoreFreed) FNDS74._restoreFreed();
    if (JOB[type] || z('fndW25_' + type)) return; const g = rigOf(type); if (!g) return;
    const d = EDEF[type], t = Engine.tex[d.spr]; if (!t || !t.d) return;
    const R2 = Object.create(g.R), poses = gait(type, g.R, g.boss, !!d.fly);
    JOB[type] = { type, R2, g, t, keys: Object.keys(poses), poses, F: {}, names: [], t0: performance.now(), boss: g.boss };
    Q_.push(type); if (Q_.length === 1) setTimeout(pump, 30);
  }
  function step() {
    const type = Q_[0]; if (!type) return; const J = JOB[type], t0 = performance.now();
    try {
      if (!J) Q_.shift();
      else if (J.boss) {   // fndR24's sliced bake, same parts / pads
        const a24 = A24(); if (!J.C) { J.R2.poses = () => J.poses; J.C = a24.prep(J.R2, J.t); J.keys = Object.keys(J.C.poses); }
        else { do { if (!J.gen) J.gen = a24.bakeGen(J.C, J.keys[0]); if (J.gen.next().done) { J.gen = null; J.keys.shift(); } } while (J.keys.length && performance.now() - t0 < 3);
          J.F = J.C.F; J.names = J.C.names; }
      } else {   // fndR21's bake, one pose per slice
        const k = J.keys.shift(), a21 = A21(); J.R2.poses = () => ({ [k]: J.poses[k] }); const F = a21.bake(J.R2, J.t); Object.assign(J.F, F); J.names.push(F[k].n);
      }
      if (J && !J.keys.length && (J.C || !J.boss)) { MINE[type] = J.F; M.built[type] = Math.round(performance.now() - J.t0); M.fr[type] = Object.keys(J.F).length;
        M.kb[type] = Math.round(J.names.reduce((s, n) => s + (Engine.tex[n] ? Engine.tex[n].d.length * 4 / 1024 : 0), 0)); J.done = 1; Q_.shift(); if (J.C) J.C.poses = null; }
    } catch (er) { fail('bake ' + type, er); if (J) J.dead = 1; Q_.shift(); }
    const dt = performance.now() - t0; M.ms += dt; M.maxSlice = Math.max(M.maxSlice, Math.round(dt));
  }
  function pump() { step(); if (Q_.length) setTimeout(pump, 30); }   // fndS27: body split out as step() so fndX27 can pre-bake at level load; same behaviour
  function free(type) { const J = JOB[type]; if (J && EDEF[type] && window.FNDS74 && FNDS74._freed) FNDS74._freed(EDEF[type].spr); if (J) for (const n of J.names) delete Engine.tex[n]; delete MINE[type]; delete JOB[type]; const i = Q_.indexOf(type); if (i >= 0) Q_.splice(i, 1); M.freed.push(type); M.fr[type] = 0; delete M.built[type]; }
  setInterval(() => { try {
    if (typeof G === 'undefined' || !G.enemies || typeof Engine === 'undefined' || !Engine.tex) return;
    const here = {}; for (const e of G.enemies) if (e && e.type && !(e.dead && e.dburst)) here[e.type] = 1;
    for (const t in here) {
      if (window.FNDS74 && FNDS74.on && typeof FNDS74._deferRig === 'function' && FNDS74._deferRig(t)) continue;
      want(t);
    }
    for (const t in JOB) { const J = JOB[t]; if (!J.boss || J.pin) continue; if (!here[t]) { J.gone = (J.gone || 0) + 1; if (J.gone > 4) free(t); } else J.gone = 0; }
  } catch (er) { fail('tick', er); } }, 1000);
  M._want = t => { want(t); if (JOB[t]) JOB[t].pin = 1; };
  M.api = { want, step, Q_, JOB };   // fndS27 (fndX27) pre-bake; no behaviour change   // harness only
  // ---- size of whatever frame the layers underneath chose (to keep their scale / squash)
  const SC = {};
  function scaleOf(e, v) {
    const nm = e.d.spr; if (v.tex === nm) return [1, 1, 0];
    let m = SC[nm]; if (m && m[v.tex]) return m[v.tex];
    m = SC[nm] = {}; const a21 = A21(), a24 = A24();
    const sets = [a21 && a21.FR[nm], a24 && a24.FR[e.type], window.FNDI && FNDI.frames && FNDI.frames[nm], window.FNDF6 && FNDF6.frames && FNDF6.frames[nm], window.FNDM7 && FNDM7.frames && FNDM7.frames[nm], window.FNDM8 && FNDM8.frames && FNDM8.frames[nm]];
    for (const S of sets) if (S) for (const k in S) { const f = S[k]; if (f && f.n) m[f.n] = [f.sx, f.sy, f.dz || 0]; }
    return m[v.tex] || null;
  }
  const kOf = d => Math.max(0.55, Math.min(1.2, 1.25 / (0.7 + 0.25 * (d.speed || 1.5)))) * (d.boss ? 0.8 : 1);   // stride: faster foes take longer strides
  const FLYR = { bat: 15, ghost: 3.5, imp: 10 };
  let _ev = null;
  const install = () => {
    if (typeof enemyVisual !== 'function' || typeof Engine === 'undefined') return false;
    if (window.FNDR24 && FNDR24.on && !enemyVisual._fndR24 && (M.wt = (M.wt || 0) + 1) < 200) return false;   // outside fndR24
    if (enemyVisual._fndW25) return true;
    _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || e.hidden) return v;
        const F = MINE[e.type]; if (!F) return v;
        const d = e.d, st = e.state, now = e.t || 0;
        if (e.hurtT > 0 || e.stagger > 0 || st === 'down' || (e.riseT !== undefined && e.riseT < 1)) return v;
        let f = null;
        if (d.fly) { if (st !== 'chase' && st !== 'idle') return v; const ph = ((now * (FLYR[e.type] || 9)) % TAU + TAU) % TAU; f = F['g' + (Math.floor(ph / TAU * GN) % GN)]; }
        else {
          if (st !== 'chase' && st !== 'idle') return v;
          if (e._w25w !== e.walk) { e._w25w = e.walk; e._w25t = now; }
          const still = now - (e._w25t || 0) > 0.25;
          if (still) { if (st === 'idle') return v; f = F.gs; }
          else { const ph = ((e.walk || 0) * kOf(d) % TAU + TAU) % TAU; f = F['g' + (Math.floor(ph / TAU * GN) % GN)]; }
        }
        if (!f) return v;
        const s = scaleOf(e, v); if (!s) { cnt('nosc'); return v; }
        const kw = v.w / s[0], kh = v.h / s[1]; v.z += s[2] * kh;
        v.tex = f.n; v.w = kw * f.sx; v.h = kh * f.sy; v.z -= (f.dz || 0) * kh; if (v.legs) v.legs = 0;
        cnt(d.boss ? 'boss' : d.fly ? 'fly' : 'walk');
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (er) { }
    enemyVisual._fndW25 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (er) { }
    return true;
  };
  let n = 0; const go = () => { let ok = false; try { ok = install(); } catch (er) { fail('poll', er); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); };
  setTimeout(go, 9000);
})();
