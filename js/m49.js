'use strict';
// ===== m49 (t432u "make the spades laser look a lot better. its just shooting out of nowhere now. make it shoot
// out of the shovel head. also make the bellclapper maul special a lot cooler.") =====
// Two visual/feel upgrades, damage unchanged, each with its own kill switch:
//  1) GRAVE LIGHT origin (?m49beam=0 -> the m46 floor-origin beam): the beam is tracked to the spade's shovel-head
//     pixel in the viewmodel (same 88x244 pivot, including bob/swing, Classic and HD), with a muzzle flash and a
//     charge glow on the head, a brighter core / softer heat glow, shimmer and sparks along the shaft, and a hit
//     flare on each foe. Numbers stay 6 ticks x 6 = 36, 0.6 s, cooldown 4.5 s.
//  2) TOLLING WAVE (?m49maul=0 -> m22c's original cone wave): same damage (30), cooldown (4 s), range (6), cone
//     (half 0.44 rad) and stagger - 7.5 per foe per cooldown-second, unchanged - but a much bigger bell-toll:
//     expanding gold rings in the cone, radiating ground cracks, bone/dust debris, a warm gold flash, heavier
//     shake, and a deep synthesized bell on the SFX bus (on top of c2_bell_wave).
// ?m49=0 turns both off.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = z('m49'), BEAM = !ALL && !z('m49beam'), MAUL = !ALL && !z('m49maul');
  const M = window.M49 = { on: !ALL, beam: BEAM, maul: MAUL, n: { beams: 0, tolls: 0, hits: 0 }, err: [], hooked: {}, head: null };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (ALL) return;
  const RND = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  const alive = e => e && e.alive && !e.hidden;
  const swMul = () => ((P.mods && P.mods.sword) || 1) * (P.hasEdge ? 1.4 : 1);
  const snd2 = (n, v, fb) => { try { if (!(SFX.ev && SFX.ev(n, v))) SFX.play(fb, v); } catch (e) { } };
  const cp = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; };

  // ================= 1) shovel-head tracking + beam draw =================
  // shovel tip in the 88x244 sprite (same pivot as every sword: SW_PIV = 44,188)
  const TIP = [44, 8];
  let head = null, headT = 0;
  function isSpadeImg(img) {
    if (!img) return false;
    const E = Engine.imgs; if (!E) return false;
    return img === E.vm_m20p_spade || img === E.vm_m20p_spade_glow;
  }
  function capture(img, px, py, x, y, rot, sc, fy) {
    const lx = (TIP[0] - px) * sc, ly = (TIP[1] - py) * sc * (fy == null ? 1 : fy);
    const c = Math.cos(rot), s = Math.sin(rot);
    head = { x: x + lx * c - ly * s, y: y + lx * s + ly * c, rot: rot, t: G.t };
    M.head = head; headT = G.t;
  }
  let GL = null;
  function glows() {
    if (GL) return GL;
    const mk = (r, stops) => { const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'); const g = x.createRadialGradient(r, r, 0, r, r, r); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c; };
    GL = {
      muz: mk(28, [[0, 'rgba(255,250,230,1)'], [0.28, 'rgba(255,200,120,0.85)'], [0.6, 'rgba(255,120,40,0.4)'], [1, 'rgba(255,60,0,0)']]),
      end: mk(32, [[0, 'rgba(255,245,220,1)'], [0.4, 'rgba(255,140,50,0.8)'], [1, 'rgba(255,60,0,0)']]),
      hit: mk(24, [[0, 'rgba(255,255,230,1)'], [0.35, 'rgba(255,160,50,0.85)'], [1, 'rgba(255,80,0,0)']])
    };
    return GL;
  }
  // called from m46.drawBeam (one guarded line there); return true = we drew it (or the beam is idle)
  M.drawBeam = function (ctx, cam) {
    if (!BEAM) return false;
    try {
      const act = window.M46 && M46.active && M46.active();
      if (!act) return true; // swallow the old floor-origin draw while we're on, even between shots
      // m46 keeps the ray on M46; we recompute the same ray the tick uses
      if (!(window.M46 && M46._ray)) return true;
      const r = M46._ray(); if (!r) return true;
      const hx = head && (G.t - headT < 0.25) ? head.x : W * 0.72, hy = head && (G.t - headT < 0.25) ? head.y : H * 0.42;
      const k = (window.M46._fade ? M46._fade() : 1);
      const pts = [{ x: hx, y: hy }];
      // first world sample a short way out so the screen stub is the shovel -> world handoff, then along the ray to the wall
      for (let d = 0.7; d < r.len; d += 0.7) { const q = project(cam, P.x + r.dx * d, P.y + r.dy * d, r.z); if (q) pts.push(q); }
      const e = project(cam, P.x + r.dx * r.len, P.y + r.dy * r.len, r.z); if (e) pts.push(e);
      if (pts.length < 2) return true;
      // subtle heat shimmer: offset interior points perpendicular to the segment
      const sh = (G.t || 0) * 55;
      for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
        const w = Math.sin(sh + i * 1.7) * 1.8;
        pts[i] = { x: pts[i].x - dy / L * w, y: pts[i].y + dx / L * w };
      }
      const G2 = glows();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const fl = 0.85 + 0.15 * Math.sin((G.t || 0) * 70);
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      for (const [wf, col, al] of [[16, 'rgba(255,80,16,1)', 0.22], [9, 'rgba(255,130,40,1)', 0.4], [5, 'rgba(255,180,70,1)', 0.7], [2.2, 'rgba(255,236,190,1)', 0.95], [1, '#ffffff', 1]]) {
        ctx.globalAlpha = al * k; ctx.strokeStyle = col; ctx.lineWidth = wf * fl; ctx.stroke();
      }
      if (e) { ctx.globalAlpha = 0.85 * k; const rr = Math.max(7, Math.min(38, e.s * 0.26)) * fl; ctx.drawImage(G2.end, e.x - rr, e.y - rr, rr * 2, rr * 2); }
      // hit flares on melting foes
      if (typeof project === 'function' && G.enemies) {
        for (const en of G.enemies) {
          if (!alive(en) || !(en.m46m > 0)) continue;
          const q = project(cam, en.x, en.y, en.z + (en.h || 1) * 0.55); if (!q) continue;
          const a = Math.min(1, en.m46m / 0.35) * k, rr = Math.max(10, Math.min(34, q.s * 0.28)) * (0.85 + 0.15 * fl);
          ctx.globalAlpha = 0.9 * a; ctx.drawImage(G2.hit, q.x - rr, q.y - rr, rr * 2, rr * 2);
        }
      }
      ctx.restore();
      return true;
    } catch (e) { fail('beam', e); return true; }
  };
  function muzzle(ctx, cam) {
    if (!BEAM || !head || !window.M46 || !M46.active || !M46.active()) return;
    const G2 = glows(), k = window.M46._fade ? M46._fade() : 1, fl = 0.9 + 0.1 * Math.sin((G.t || 0) * 80);
    const rr = 24 * fl * (0.85 + 0.2 * k);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.globalAlpha = 0.95 * k;
    ctx.drawImage(G2.muz, head.x - rr, head.y - rr, rr * 2, rr * 2);
    // short stub from the tip toward the first world sample, painted over the blade so the laser clearly exits the head
    if (cam && M46._ray) {
      const r = M46._ray();
      if (r) {
        const q = project(cam, P.x + r.dx * 1.15, P.y + r.dy * 1.15, r.z);
        if (q) {
          ctx.beginPath(); ctx.moveTo(head.x, head.y); ctx.lineTo(q.x, q.y);
          for (const [w, col, a] of [[10, 'rgba(255,110,30,1)', 0.45], [4.5, 'rgba(255,200,90,1)', 0.8], [1.6, '#ffffff', 1]]) {
            ctx.globalAlpha = a * k; ctx.strokeStyle = col; ctx.lineWidth = w * fl; ctx.stroke();
          }
        }
      }
    }
    ctx.globalAlpha = k; ctx.fillStyle = '#fff6d8'; ctx.fillRect(head.x - 2, head.y - 2, 4, 4);
    ctx.restore();
  }

  // expose a fade and the current ray on M46 without rewriting its internals
  function bindM46() {
    if (!BEAM || !window.M46 || M46._ray) return !!M46._ray;
    // recompute the same ray m46 uses (copied constants: range 9, z = P.z+0.48)
    M46._ray = function () {
      if (!M46.active()) return null;
      const C = M46.CFG, dx = Math.cos(P.ang), dy = Math.sin(P.ang); let d = 0.5;
      while (d < C.range) { const x = P.x + dx * d, y = P.y + dy * d, c = cellAt(x, y); if (c < 0 || SOLID[c]) break; d += 0.1; }
      return { dx, dy, len: d, z: P.z + 0.48 };
    };
    M46._fade = function () {
      // 0.6 s beam, fade in 0.06 / out 0.1 - same envelope m46 used
      const a = M46._act ? M46._act() : null; if (!a) return 0;
      const C = M46.CFG; return Math.min(1, a.t / 0.06) * Math.min(1, (C.dur - a.t) / 0.1 + 0.2);
    };
    return true;
  }
  // m46's act is private. Patch fire() to publish a handle, and also peek via a light wrap of M46.fire.
  function wrapM46() {
    if (!BEAM || !window.M46 || !M46.fire || M46._m49) return !!window.M46;
    const _f = M46.fire;
    M46.fire = function () { const r = _f.apply(this, arguments); if (r) { M.n.beams++; M46._t0 = G.t; } return r; };
    M46._m49 = 1;
    // active() is already public; we estimate t from G.t - _t0 when needed
    M46._act = function () { if (!M46.active()) return null; const t = Math.max(0, (G.t || 0) - (M46._t0 || 0)); return { t: t }; };
    bindM46(); return true;
  }

  // ================= 2) maul: CATHEDRAL TOLL (same numbers as TOLLING WAVE) =================
  const MC = { dmg: 30, range: 6, half: 0.44, sp: 9, cd: 4, bossK: 0.6, stagger: 0.6 };
  let toll = null, cracks = [], sparks = [];
  M.toll = function () {
    try {
      if (!MAUL) return false;
      const f = { x: Math.cos(P.ang), y: Math.sin(P.ang) };
      toll = { t: 0, r: 0.6, a: P.ang, x: P.x, y: P.y, z: floorAt(P.x, P.y), hit: new Set(), flash: 0.16 };
      M.n.tolls++;
      // ground cracks: 5 jagged lines in the cone, grow with the wave
      cracks = [];
      for (let i = 0; i < 7; i++) {
        const a = P.ang + (i - 3) * (MC.half / 3.1) + RND(-0.05, 0.05), segs = []; let x = P.x + f.x * 0.4, y = P.y + f.y * 0.4;
        for (let k = 0; k < 7; k++) { x += Math.cos(a + RND(-0.18, 0.18)) * (0.7 + RND(0, 0.25)); y += Math.sin(a + RND(-0.18, 0.18)) * (0.7 + RND(0, 0.25)); segs.push({ x, y }); }
        cracks.push({ segs: segs, t: 0, life: 0.9 });
      }
      G.shake = Math.max(G.shake || 0, 11);
      G.flashR = Math.max(G.flashR || 0, 0.08);
      if (window.M11 && M11.light) M11.light(P.x + f.x, P.y + f.y, 5.5, [1, 0.85, 0.4], 1.8, 0.35);
      bell();
      return true;
    } catch (e) { fail('toll', e); return false; }
  };
  function bell() {
    try {
      const c = SFX.ctx; if (!c || SFX.muted) return; const out = SFX.sfxBus || SFX.master; if (!out) return;
      const t = c.currentTime, g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      // low iron bell: 110 / 165 / 220 / 330 Hz, slight pitch drop
      for (const [fr, typ, dec] of [[110, 'sine', 1.1], [165, 'sine', 0.9], [220, 'triangle', 0.7], [330, 'sine', 0.45]]) {
        const o = c.createOscillator(); o.type = typ; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * 0.94, t + dec);
        const gg = c.createGain(); gg.gain.setValueAtTime(fr < 160 ? 0.9 : 0.35, t); o.connect(gg); gg.connect(g); o.start(t); o.stop(t + dec + 0.05);
      }
      g.connect(out);
    } catch (e) { fail('bell', e); }
  }
  function stepToll(dt) {
    if (!toll) {
      for (let i = cracks.length - 1; i >= 0; i--) { cracks[i].t += dt; if (cracks[i].t > cracks[i].life) cracks.splice(i, 1); }
      return;
    }
    if (G.state !== 'play' || !P || P.hp <= 0) { toll = null; return; }
    toll.t += dt; toll.flash = Math.max(0, toll.flash - dt); toll.r += MC.sp * dt;
    const mul = swMul();
    for (const e of G.enemies) {
      if (!alive(e) || toll.hit.has(e)) continue;
      const dx = e.x - toll.x, dy = e.y - toll.y, d = Math.hypot(dx, dy);
      if (Math.abs(d - toll.r) > 0.55 + (e.r || 0.4)) continue;
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - toll.a), Math.cos(Math.atan2(dy, dx) - toll.a)));
      if (da > MC.half) continue;
      toll.hit.add(e);
      const boss = !!(e.d && e.d.boss), hp0 = e.hp;
      damageEnemy(e, MC.dmg * mul * (boss ? MC.bossK : 1), { dx: dx / (d || 1), dy: dy / (d || 1), dz: 0.25, kb: 5, heavy: false, src: 'sword', col: '#e8b860', m22c: 1, m49: 1 });
      M.n.hits++; if (hp0 > 0 && !e.alive) { /* count via n later */ }
      if (!boss) { e.stagger = Math.max(e.stagger || 0, MC.stagger); e.state = 'stagger'; e.st = 0; e.atk = null; }
      for (let i = 0; i < 6; i++) addP({ k: i % 3 ? 'dust' : 'spark', x: e.x, y: e.y, z: e.z + RND(0.1, 0.6), vx: RND(-2, 2), vy: RND(-2, 2), vz: RND(0.5, 3), size: i % 3 ? 0.07 : 0.04, col: i % 3 ? RGB(160, 130, 90) : RGB(255, 220, 150), life: RND(0.3, 0.7) });
    }
    // debris along the front
    if (Math.random() < dt * 28) {
      const a = toll.a + RND(-MC.half, MC.half);
      addP({ k: Math.random() < 0.45 ? 'dust' : 'spark', x: toll.x + Math.cos(a) * toll.r, y: toll.y + Math.sin(a) * toll.r, z: toll.z + 0.12, vx: Math.cos(a) * RND(0.4, 1.6), vy: Math.sin(a) * RND(0.4, 1.6), vz: RND(0.6, 2.2), size: Math.random() < 0.45 ? 0.09 : 0.045, col: Math.random() < 0.45 ? RGB(150, 120, 85) : RGB(230, 210, 160), life: RND(0.35, 0.7) });
    }
    // bone chips (light, sparse)
    if (Math.random() < dt * 8) {
      const a = toll.a + RND(-MC.half, MC.half);
      addP({ k: 'spark', x: toll.x + Math.cos(a) * toll.r, y: toll.y + Math.sin(a) * toll.r, z: toll.z + 0.15, vx: RND(-1, 1), vy: RND(-1, 1), vz: RND(1, 3.5), size: 0.05, col: RGB(220, 205, 175), life: RND(0.4, 0.8) });
    }
    if (toll.r >= MC.range) toll = null;
    for (let i = cracks.length - 1; i >= 0; i--) { cracks[i].t += dt; if (cracks[i].t > cracks[i].life) cracks.splice(i, 1); }
  }
  function drawToll(ctx, cam) {
    if (!toll && !cracks.length) return;
    ctx.save();
    if (toll) {
      const al = Math.max(0, 1 - toll.r / MC.range), n = 18, rings = [0, 0.28, 0.55];
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // two heights so the shockwave reads as a wall, not a floor decal
      for (const zz of [0.08, 0.42]) {
        for (const off of rings) {
          const rr = Math.max(0.15, toll.r - off);
          const pts = [];
          for (let i = 0; i <= n; i++) {
            const a = toll.a - MC.half + i / n * MC.half * 2;
            const pr = project(cam, toll.x + Math.cos(a) * rr, toll.y + Math.sin(a) * rr, toll.z + zz); if (pr && pr.d > 0.3) pts.push(pr);
          }
          if (pts.length > 2) {
            const fade = al * (off === 0 ? 1 : off === 0.28 ? 0.7 : 0.4) * (zz > 0.2 ? 0.75 : 1);
            ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
            for (const [w, col, a] of [[18, 'rgba(200,140,40,1)', 0.3], [9, 'rgba(255,210,110,1)', 0.65], [3, 'rgba(255,245,210,1)', 0.95]]) {
              ctx.globalAlpha = a * fade; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
            }
          }
        }
      }
      // soft gold wash on the floor inside the front
      const fan = [];
      const o0 = project(cam, toll.x, toll.y, toll.z + 0.04);
      if (o0 && o0.d > 0.3) {
        fan.push(o0);
        for (let i = 0; i <= 10; i++) {
          const a = toll.a - MC.half + i / 10 * MC.half * 2;
          const pr = project(cam, toll.x + Math.cos(a) * toll.r, toll.y + Math.sin(a) * toll.r, toll.z + 0.04);
          if (pr) fan.push(pr);
        }
        if (fan.length > 3) {
          ctx.globalAlpha = 0.12 * al; ctx.fillStyle = '#ffd070';
          ctx.beginPath(); fan.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();
        }
      }
      // warm gold flash, short and not washed-out
      if (toll.flash > 0) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.14 * (toll.flash / 0.16); ctx.fillStyle = '#ffe08a'; ctx.fillRect(0, 0, W, H);
      }
    }
    // ground cracks (source-over, dark-gold lines on the floor)
    if (cracks.length) {
      ctx.globalCompositeOperation = 'source-over';
      for (const c of cracks) {
        const grow = Math.min(1, (c.t / 0.22)), fade = 1 - c.t / c.life, nShow = Math.max(1, Math.ceil(c.segs.length * grow));
        const pts = [];
        for (let i = 0; i < nShow; i++) { const q = project(cam, c.segs[i].x, c.segs[i].y, (toll ? toll.z : floorAt(c.segs[i].x, c.segs[i].y)) + 0.03); if (q) pts.push(q); }
        if (pts.length < 2) continue;
        ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = '#2a1604'; ctx.lineWidth = 3.2; ctx.stroke();
        ctx.globalAlpha = 0.75 * fade; ctx.strokeStyle = '#e8b050'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ================= hooks =================
  function hook() {
    if (typeof update !== 'function' || typeof drawSlashes !== 'function' || typeof drawViewModel !== 'function') return false;
    if (BEAM) wrapM46();
    const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { if (MAUL) stepToll(dt); } catch (e) { fail('step', e); } return r; }; cp(_u, update);
    if (BEAM) {
      const _dr = drawRot;
      drawRot = function (ctx, img, px, py, x, y, rot, sc, alpha, op, fy) {
        const r = _dr.apply(this, arguments);
        try { if (isSpadeImg(img)) capture(img, px, py, x, y, rot, sc, fy); } catch (e) { fail('cap', e); }
        return r;
      };
      cp(_dr, drawRot);
      const _dv = drawViewModel;
      drawViewModel = function (ctx, cam) {
        const r = _dv.apply(this, arguments);
        try { muzzle(ctx, cam); } catch (e) { fail('muz', e); }
        return r;
      };
      cp(_dv, drawViewModel);
      M.hooked.rot = M.hooked.vm = true;
    }
    const _d = drawSlashes;
    drawSlashes = function (ctx, cam) {
      const r = _d.apply(this, arguments);
      try { if (MAUL) drawToll(ctx, cam); } catch (e) { fail('draw', e); }
      return r;
    };
    cp(_d, drawSlashes);
    M.hooked.update = M.hooked.draw = true;
    return true;
  }
  M.activeToll = () => !!toll;
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 100) clearInterval(iv); }, 100); }
})();
