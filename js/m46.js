'use strict';
// ===== m46 (NEW-66, t425u "grave digger spade should have a cooler special. it should be a laser beam that melts enemies") =====
// GRAVEDIGGER'S SPADE charged special: GRAVE HEAVE (dirt cone) -> GRAVE LIGHT, a searing beam from the spade that follows your aim for
// 0.6 s, pierces every foe on the line up to a wall (9 tiles) and MELTS them: glowing molten flesh, dripping slag, and a slag puddle
// where a melted foe dies. Same trigger as every other weapon special (hold attack 1 s, release), same cooldown-only cost model
// (no special in the game costs mana). Numbers (sword mods + the 0.6 boss factor apply exactly like m22c's hurt()):
//   old GRAVE HEAVE: 20 per foe in a 5-tile cone, stagger 0.5 s, knockback, cooldown 3 s   -> 6.7 per foe per second of cooldown
//   new GRAVE LIGHT: 6 ticks x 6 = 36 per foe on the line, no stagger, cooldown 4.5 s      -> 8.0 per foe per second of cooldown
//   (others: Ember 38/4 = 9.5, Ruby Lance 34/3.5 = 9.7, Mjolnir 45/5 = 9.0, Thunder 30/3.5 = 8.6 - so it sits mid-pack, not on top)
// Kill switch: ?m46beam=0 (or ?m46=0) -> the old GRAVE HEAVE exactly (m22c's own cone code runs; name/cooldown untouched).
(function () {
  const Q = location.search || '';
  const off = /[?&]m46beam=0(&|$)/.test(Q) || /[?&]m46=0(&|$)/.test(Q);
  const M = window.M46 = { on: !off, beam: !off, n: { fire: 0, ticks: 0, hits: 0, melt: 0, kills: 0 }, err: [], hooked: {} };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (off) return;
  const C = M.CFG = { nm: 'GRAVE LIGHT', dur: 0.6, tick: 0.1, dmg: 6, range: 9, w: 0.32, cd: 4.5, bossK: 0.6, melt: 1.1, rgb: [255, 120, 40], core: [255, 236, 190] };
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
  const alive = e => e && e.alive && !e.hidden;
  const swMul = () => ((P.mods && P.mods.sword) || 1) * (P.hasEdge ? 1.4 : 1);
  let act = null; const melting = new Set(), pud = [];
  // ---------- table entry (name / cooldown / colour) - only while on ----------
  function applySW() {
    const S = window.M22C && M22C.SW && M22C.SW.spade; if (!S) return false; if (S.m46) return true;
    M.old = { nm: S.nm, cd: S.cd, col: S.col, rgb: S.rgb.slice(), snd: S.snd };
    Object.assign(S, { nm: C.nm, cd: C.cd, col: '#ff9a50', rgb: C.rgb.slice(), snd: 'beam', fb: 'fire', m46: 1 }); M.hooked.sw = true; return true;
  }
  // ---------- beam geometry ----------
  function ray() {
    const dx = Math.cos(P.ang), dy = Math.sin(P.ang); let d = 0.5;
    while (d < C.range) { const x = P.x + dx * d, y = P.y + dy * d, c = cellAt(x, y); if (c < 0 || SOLID[c]) break; d += 0.1; }
    return { dx, dy, len: d, z: P.z + 0.48 };   // just under eye level (cam eye 0.6): the beam meets the crosshair
  }
  // called from m22c launch('spade') (one guarded line there); return true = handled
  M.fire = function () {
    try { if (!M.beam) return false; act = { t: 0, tk: 0, n: 0 }; M.n.fire++; hum(); return true; } catch (e) { fail('fire', e); return false; }
  };
  function tick(r) {
    M.n.ticks++; const mul = swMul();
    for (const e of G.enemies) {
      if (!alive(e)) continue; const rx = e.x - P.x, ry = e.y - P.y, along = rx * r.dx + ry * r.dy; if (along < 0.2 || along > r.len + (e.r || 0.4)) continue;
      const lat = Math.abs(-rx * r.dy + ry * r.dx); if (lat > C.w + (e.r || 0.4)) continue;
      const boss = !!(e.d && e.d.boss);
      damageEnemy(e, C.dmg * mul * (boss ? C.bossK : 1), { dx: r.dx, dy: r.dy, dz: 0, kb: 0.25, heavy: false, src: 'sword', col: '#ffb060', m22c: 1, m46: 1 });
      M.n.hits++; e.m46m = C.melt; melting.add(e);
      for (let i = 0; i < 2; i++) addP({ k: 'spark', x: e.x - r.dx * 0.2, y: e.y - r.dy * 0.2, z: e.z + R(0.3, 1) * (e.h || 1), vx: R(-1.5, 1.5) - r.dx * 1.2, vy: R(-1.5, 1.5) - r.dy * 1.2, vz: R(0.2, 2.2), size: 0.04, col: RGB(255, R(140, 230) | 0, 60), life: R(0.25, 0.5) });
    }
  }
  function step(dt) {
    if (act) {
      if (G.state !== 'play' || !P || P.hp <= 0) { act = null; }
      else {
        act.t += dt; act.tk -= dt; const r = ray(); act.r = r;
        if (act.tk <= 0 && act.n < Math.round(C.dur / C.tick)) { act.tk += C.tick; act.n++; tick(r); }
        // scorch sparks at the wall end
        if (Math.random() < 0.6) addP({ k: 'spark', x: P.x + r.dx * (r.len - 0.1), y: P.y + r.dy * (r.len - 0.1), z: r.z + R(-0.15, 0.15), vx: R(-2, 2), vy: R(-2, 2), vz: R(0, 2.5), size: 0.035, col: RGB(255, 200, 120), life: R(0.2, 0.4) });
        if (window.M11 && M11.light && Math.random() < 0.35) M11.light(P.x + r.dx * Math.min(r.len, 3), P.y + r.dy * Math.min(r.len, 3), 3.2, [1, 0.55, 0.2], 1.1, 0.12);
        G.shake = Math.max(G.shake || 0, 1.5);
        if (act.t >= C.dur) act = null;
      }
    }
    for (const e of melting) {
      if (!e.alive || e.hidden) { if (e.m46m > 0 && !e.m46pud) { e.m46pud = 1; pud.push({ x: e.x, y: e.y, z: floorAt(e.x, e.y) + 0.02, t: 0, life: 1.8, s: Math.min(1.6, 0.7 + (e.r || 0.4)) }); M.n.kills++; snd2('c2_splash', 0.35, 'hit'); } melting.delete(e); continue; }
      e.m46m -= dt; if (e.m46m <= 0) { melting.delete(e); continue; }
      M.n.melt++;
      if (Math.random() < 0.35) addP({ k: 'spark', x: e.x + R(-0.25, 0.25), y: e.y + R(-0.25, 0.25), z: e.z + R(0.2, 0.9) * (e.h || 1), vx: 0, vy: 0, vz: R(-1.6, -0.6), size: 0.045, col: RGB(255, R(90, 170) | 0, 30), life: R(0.35, 0.7) });
    }
    for (let i = pud.length - 1; i >= 0; i--) { pud[i].t += dt; if (pud[i].t > pud[i].life) pud.splice(i, 1); }
  }
  // ---------- sound: m22c's beam stinger (from launch) + a short synthesized searing hum on the SFX bus ----------
  function snd2(n, v, fb) { try { if (!(SFX.ev && SFX.ev(n, v))) SFX.play(fb, v); } catch (e) { } }
  function hum() {
    try {
      const c = SFX.ctx; if (!c || SFX.muted) return; const out = SFX.sfxBus || SFX.master; if (!out) return;
      const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2200, t + C.dur); f.Q.value = 2.5;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.04); g.gain.setValueAtTime(0.16, t + C.dur - 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + C.dur + 0.05);
      for (const [fr, ty] of [[118, 'sawtooth'], [177, 'square'], [236.5, 'sawtooth']]) { const o = c.createOscillator(); o.type = ty; o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * 1.06, t + C.dur); o.connect(f); o.start(t); o.stop(t + C.dur + 0.08); }
      if (SFX.noise) { const s = c.createBufferSource(); s.buffer = SFX.noise; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; const ng = c.createGain(); ng.gain.value = 0.35; s.connect(hp); hp.connect(ng); ng.connect(f); s.start(t); s.stop(t + C.dur + 0.05); }
      f.connect(g); g.connect(out);
    } catch (e) { fail('hum', e); }
  }
  // ---------- drawing: beam (2D overlay pass, same as m22c's crescents) + melt glows / slag puddles (sprites) ----------
  // pre-rendered glows (no per-frame gradient objects)
  let GL = null;
  function glows() {
    if (GL) return GL; const mk = (r, stops) => { const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'); const g = x.createRadialGradient(r, r, 0, r, r, r); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c; };
    GL = { end: mk(32, [[0, 'rgba(255,245,220,1)'], [0.4, 'rgba(255,140,50,0.8)'], [1, 'rgba(255,60,0,0)']]), muz: mk(22, [[0, 'rgba(255,250,230,1)'], [0.5, 'rgba(255,150,60,0.6)'], [1, 'rgba(255,80,0,0)']]) }; return GL;
  }
  function drawBeam(ctx, cam) {
    if (window.M49 && M49.drawBeam && M49.drawBeam(ctx, cam)) return;   // m49: beam from the shovel head (?m49beam=0 -> this old origin)
    if (!act || !act.r) return; const r = act.r, k = Math.min(1, act.t / 0.06) * Math.min(1, (C.dur - act.t) / 0.1 + 0.2);
    const hx = W * 0.64, hy = H * 0.80, pts = [{ x: hx, y: hy }];
    for (let d = 1.6; d < r.len; d += 0.8) { const q = project(cam, P.x + r.dx * d, P.y + r.dy * d, r.z); if (q) pts.push(q); }
    const e = project(cam, P.x + r.dx * r.len, P.y + r.dy * r.len, r.z); if (e) pts.push(e);
    if (pts.length < 2) return; const G2 = glows();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const fl = 0.85 + 0.15 * Math.sin(G.t * 70);
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    // one path, four widths: outer heat haze -> hot core (tapers visually because the far end converges)
    for (const [wf, col, al] of [[11, 'rgba(255,90,20,1)', 0.28], [6, 'rgba(255,150,60,1)', 0.6], [2.6, 'rgba(255,236,190,1)', 0.95], [1, '#ffffff', 1]]) { ctx.globalAlpha = al * k; ctx.strokeStyle = col; ctx.lineWidth = wf * fl; ctx.stroke(); }
    if (e) { ctx.globalAlpha = 0.8 * k; const rr = Math.max(6, Math.min(36, e.s * 0.24)) * fl; ctx.drawImage(G2.end, e.x - rr, e.y - rr, rr * 2, rr * 2); }
    ctx.globalAlpha = 0.9 * k; ctx.drawImage(G2.muz, hx - 22, hy - 22, 44, 44);
    ctx.restore();
  }
  function sprites(S) {
    for (const e of melting) { if (!alive(e) || !(e.m46m > 0)) continue; const a = Math.min(1, e.m46m / C.melt); S.push({ tex: 'glow_w', x: e.x, y: e.y, z: e.z + (e.h || 1) * 0.45, w: 1.1 * (e.r || 0.4) / 0.4, h: (e.h || 1) * 1.1, add: true, alpha: 0.55 * a, lit: false, shadow: false, tint: [255, 110, 30, 1] }); }
    for (const p of pud) { const a = 1 - p.t / p.life; S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z, w: p.s * (0.8 + 0.3 * Math.min(1, p.t * 4)), h: 0.18, add: true, alpha: 0.65 * a, lit: false, shadow: false, tint: [255, 90, 20, 1] }); }
    if (act && act.r && Engine.tex.glow_w) { const r = act.r; for (let d = 1.2; d < r.len; d += 1.4) S.push({ tex: 'glow_w', x: P.x + r.dx * d, y: P.y + r.dy * d, z: r.z - 0.35, w: 0.7, h: 0.7, add: true, alpha: 0.35, lit: false, shadow: false, tint: [255, 140, 60, 1] }); }
  }
  // ---------- hooks ----------
  function hook() {
    if (typeof update !== 'function' || typeof collectSprites !== 'function' || typeof drawSlashes !== 'function') return false;
    if (!applySW()) return false;
    const cp = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; };
    const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { step(dt); } catch (e) { fail('step', e); } return r; }; cp(_u, update);
    const _c = collectSprites; collectSprites = function (cam) { const S = _c.apply(this, arguments); try { if (Array.isArray(S)) sprites(S); } catch (e) { fail('spr', e); } return S; }; cp(_c, collectSprites);
    const _d = drawSlashes; drawSlashes = function (ctx, cam) { const r = _d.apply(this, arguments); try { drawBeam(ctx, cam); } catch (e) { fail('draw', e); } return r; }; cp(_d, drawSlashes);
    M.hooked.update = M.hooked.spr = M.hooked.draw = true; return true;
  }
  M.active = () => !!act; M.melting = () => melting.size; M.puddles = () => pud.length;
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 100) clearInterval(iv); }, 100); }
})();
