'use strict';
// m64i.js - m64i fixes on top of live m64h (pin 27179799). From the TU Playtester m64h rescore. ?m64i=0 = m64h exactly.
//   ?m64iedge=0   PT#1  hit from any side: pixel screen-edge flash on that side (stepped bands + inward wedge, #ff1030/#a00018/#ff4060), scaled by damage, 0.35 s
//   ?m64isting=0  PT#1  hit from off-screen / above: a directional audio sting (existing hit/heavy sample, stereo-panned by direction, muffled behind, brighter above)
//   ?m64iwarn=0   PT#1  an off-screen / overhead foe in its wind-up within reach: amber pixel chevron on that edge for the last ~0.35 s before the strike (bosses excluded)
//   ?m64iname=0   PT#2  Stage 1 opening toast names the real Stage 1 boss (was "The Lich King has claimed..." vs card "THE VAMPIRE KNIGHT WAITS BELOW"). Boss AI / timings / visuals untouched
//   ?m64iband=0   PT#3  multi-kill banner always in the top band (never the y150 drop), SHATTER words queue under it in the top band instead of floating on the crosshair line
//   ?m64ihint=0   PT#3  'HOLD ATTACK: THROW' shows for the first 1.5 s of a raise only, and never again after 3 throws (saved, tu_m64i)  (m63.js)
//   ?m64isecret=0 PT#4  Stage 1: one cracked-brick false wall in the narthex west wall (11,38), 2 hits, a niche with a relic + 30 shards; dust trickle tell
//   ?m64iroof=0   PT#4  THE BROKEN ROOF opens on every run until you have climbed it once (not on Daily runs)
//   ?m64idoor=0   PT#4  Chapel: green floor sparks run down the aisle to the iron door + a small DESCENT chevron while the door is behind you
//   ?m64itap=0    PT#5  any LMB press while blocking throws (a click that goes down and up between two frames is latched; min hold 0.06 -> 0.012 s)
//   ?m64ilore=0   minor stage lore line (no card) in the top band, not just above the crosshair  (m31.js)
//   ?m64ifloor=0  minor UPPER/LOWER FLOOR prompt in the top band, not bottom-centre over the whip  (m20floor.js)
//   ?m64iretry=0  minor R RETRY under ?kit=all reloads the page so the kit loadout comes back
//   ?m64idbg=0    minor ?kit=all: no 'DEBUG RUN' toast (the KIT panel and its \ toggle stay)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m64i');
  const M = window.M64I = { on: !off, k: {}, n: {}, err: [], v: 'm64i' };
  for (const k of ['edge', 'sting', 'warn', 'name', 'band', 'hint', 'secret', 'roof', 'door', 'tap', 'lore', 'floor', 'retry', 'dbg']) M.k[k] = !off && !z('m64i' + k);
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 300)) setTimeout(go, 100); }; go(); };
  const SW = () => typeof W === 'number' ? W : 480, SH = () => typeof H === 'number' ? H : 270;
  const ad = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
  const BOT = () => { try { return G.paused ? 0 : 36; } catch (e) { return 0; } };   // bottom HUD bar (HP/MP/portrait) height
  const halfFov = () => { try { return Math.atan((SW() / 2) / (typeof PROJ === 'number' ? PROJ : 240)); } catch (e) { return 0.6; } };
  let rdt = 0, lpn = 0; const tick = () => { const pn = performance.now(); rdt = lpn ? cl((pn - lpn) / 1000, 0, 0.05) : 0; lpn = pn; };
  // saved bits (own key; kit=all/debug runs never write SAVE)
  const KEY = 'tu_m64i'; let SV = {}; try { SV = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { SV = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { } };
  M.SV = SV;

  // ---------- 1. damage edge flash + sting ----------
  const EDGE = M.EDGE = [], WARN = M.WARN = new Map();
  function edgePt(sx, sy) {   // where the ray from the view centre in (sx,sy) meets the view edge (above the bottom HUD bar)
    const w = SW(), hb = SH() - BOT(), cx = w / 2, cy = SH() / 2;
    const tx = Math.abs(sx) > 1e-4 ? (cx - 2) / Math.abs(sx) : 1e9, ty = Math.abs(sy) > 1e-4 ? (sy > 0 ? hb - cy - 2 : cy - 2) / Math.abs(sy) : 1e9, t = Math.min(tx, ty);
    return { x: cx + sx * t, y: cy + sy * t, side: tx < ty ? (sx > 0 ? 'r' : 'l') : (sy > 0 ? 'b' : 't') };
  }
  function sting(o, k, up) {
    try {
      const S = window.SFX; if (!S || !S.ctx || S.muted || S.cap) return;
      const c = S.ctx, b = S.buf && (S.buf.heavy || S.buf.hit || S.buf.block); if (!b) { S.play('heavy', 0.5); cnt('stingSynth'); return; }
      const t = c.currentTime; if (M._st && t - M._st < 0.09) return; M._st = t;
      const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = up ? 1.32 : Math.abs(o) > Math.PI / 2 ? 0.86 : 1.08;
      const f = c.createBiquadFilter(); if (up) { f.type = 'highpass'; f.frequency.value = 700; } else if (Math.abs(o) > Math.PI / 2) { f.type = 'lowpass'; f.frequency.value = 1100; } else { f.type = 'lowpass'; f.frequency.value = 5000; }
      const g = c.createGain(); g.gain.value = 0.45 + 0.35 * k; let node = f;
      s.connect(f);
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = cl(Math.sin(o) * 0.9, -0.9, 0.9); f.connect(p); node = p; }
      node.connect(g); g.connect(S.sfxBus || S.master); s.start(t); s.stop(t + Math.min(0.6, b.duration));
      cnt('sting');
    } catch (e) { fail('sting', e); }
  }
  poll(() => {
    if (typeof hurtPlayer0 !== 'function') return false;
    const _h = hurtPlayer0;
    hurtPlayer0 = function (dmg, sx, sy, opt) {
      const h0 = P.hp; const r = _h.apply(this, arguments);
      try {
        if (r === 'hit' && sx !== undefined && !(opt && opt.env) && (M.k.edge || M.k.sting)) {
          const lost = Math.max(0, h0 - P.hp), o = ad(Math.atan2(sy - P.y, sx - P.x) - P.ang), src = opt && opt.src;
          const up = !!(src && typeof src.z === 'number' && src.z - P.z > 1.3), k = cl(0.35 + lost / 40, 0.35, 1);
          if (M.k.edge) { EDGE.push({ o, up, k, t: 0 }); if (EDGE.length > 5) EDGE.shift(); cnt('edge'); }
          if (M.k.sting && (Math.abs(o) > halfFov() * 0.95 || up)) sting(o, k, up);
        }
      } catch (e) { fail('hurt', e); }
      return r;
    };
    cp(_h, hurtPlayer0); return true;
  });
  const px = (ctx, x, y, w, h) => ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  function drawEdge(ctx) {
    const w = SW(), h = SH();
    for (let i = EDGE.length - 1; i >= 0; i--) {
      const e = EDGE[i]; e.t += rdt; const D = 0.35; if (e.t > D) { EDGE.splice(i, 1); continue; }
      const u = e.t / D, a = (u < 0.15 ? 1 : Math.pow(1 - (u - 0.15) / 0.85, 1.4)) * (0.55 + 0.45 * e.k);
      const dirs = [];
      if (e.up) dirs.push([0, -1, 1]);
      const sx = Math.sin(e.o), sy = -Math.cos(e.o); if (!e.up || Math.abs(e.o) > 0.5) dirs.push([sx, sy, 1]);
      ctx.save();
      for (const [dx, dy] of dirs) {
        const E = edgePt(dx, dy), T = Math.round(10 + 22 * e.k), hb = h - BOT();   // band thickness by damage
        const band = (d, col, al) => { ctx.globalAlpha = a * al; ctx.fillStyle = col;
          if (E.side === 'l') px(ctx, 0, 0, d, h); else if (E.side === 'r') px(ctx, w - d, 0, d, h); else if (E.side === 't') px(ctx, 0, 0, w, d); else px(ctx, 0, hb - d, w, d); };
        band(T, '#a00018', 0.42); band(Math.round(T * 0.55), '#a00018', 0.45); band(3, '#ff1030', 0.85);
        // inward wedge: stacked whole-pixel rows centred on the hit point, narrowing toward the middle
        const L = Math.round(14 + 16 * e.k), base = Math.round(100 + 110 * e.k); ctx.fillStyle = '#ff1030';
        for (let j = 0; j < L; j++) {
          const span = base * (1 - j / L), al = (j < 3 ? 0.95 : 0.72) * (1 - j / L * 0.55); ctx.globalAlpha = a * al; ctx.fillStyle = j < 2 ? '#ff4060' : '#ff1030';
          if (E.side === 'l' || E.side === 'r') { const yy = cl(E.y, base / 2, hb - base / 2); px(ctx, E.side === 'l' ? j * 2 : w - (j + 1) * 2, yy - span / 2, 2, span); }
          else { const xx = cl(E.x, base / 2, w - base / 2); px(ctx, xx - span / 2, E.side === 't' ? j * 2 : hb - (j + 1) * 2, span, 2); }
        }
      }
      ctx.restore();
    }
  }
  // off-screen wind-up warning
  function scanWarn() {
    WARN.clear(); if (!M.k.warn || G.state !== 'play' || !G.enemies) return;
    const hf = halfFov();
    for (const e of G.enemies) {
      if (!e.alive || e.hidden || e.state !== 'windup' || !e.d || e.d.boss) continue;
      const d = e.d, dist = Math.hypot(e.x - P.x, e.y - P.y); if (dist > (d.ranged ? 14 : (d.range || 2) + 2.5)) continue;
      const wu = d.windup || 0.5, rem = wu - (e.st || 0); if (rem > 0.35 || rem < -0.05) continue;
      const o = ad(Math.atan2(e.y - P.y, e.x - P.x) - P.ang), up = typeof e.z === 'number' && e.z - P.z > 1.3 && dist < 3.5;
      if (Math.abs(o) < hf * 0.95 && !up) continue;
      WARN.set(e, { o, up, rem }); cnt('warn');
    }
  }
  function chev(ctx, x, y, dx, dy, s) {   // pixel chevron pointing (dx,dy), built from 2 px blocks
    const nx = -dy, ny = dx;
    for (let i = 0; i < s; i++) { const bx = x - dx * i * 2, by = y - dy * i * 2; px(ctx, bx + nx * i * 2 - 1, by + ny * i * 2 - 1, 3, 3); px(ctx, bx - nx * i * 2 - 1, by - ny * i * 2 - 1, 3, 3); }
  }
  function drawWarn(ctx) {
    if (!WARN.size) return;
    ctx.save();
    for (const [, w] of WARN) {
      const dx = w.up ? 0 : Math.sin(w.o), dy = w.up ? -1 : -Math.cos(w.o), L = Math.hypot(dx, dy) || 1, E = edgePt(dx / L, dy / L);
      const blink = ((performance.now() / 60) | 0) % 2 ? 1 : 0.65, x = cl(E.x, 14, SW() - 14), y = cl(E.y, 14, SH() - BOT() - 14);
      ctx.globalAlpha = 0.95 * blink; ctx.fillStyle = '#3a0008'; chev(ctx, x - dx / L * 6 + 1, y - dy / L * 6 + 1, dx / L, dy / L, 8);
      ctx.fillStyle = '#ffc040'; chev(ctx, x - dx / L * 6, y - dy / L * 6, dx / L, dy / L, 8);
      ctx.fillStyle = '#ffffff'; chev(ctx, x - dx / L * 16, y - dy / L * 16, dx / L, dy / L, 3);
    }
    ctx.restore();
  }

  // ---------- 2. Stage 1 opening toast names the Stage 1 boss ----------
  const LICH = 'The Lich King has claimed the Black Reliquary. Take it back.';
  poll(() => {
    if (typeof toast !== 'function') return false;
    const _t = toast;
    toast = function (t1, t2) {
      try {
        if (M.k.name && t2 === LICH) { let b = 'vknight'; try { b = curTheme().boss || b; } catch (e) { } if (b === 'vknight') { arguments[1] = 'The Vampire Knight guards the Nave. Cut him down.'; cnt('name'); } }
        if (M.k.dbg && t1 === 'DEBUG RUN' && window.DEBUGALL && DEBUGALL.on) { cnt('dbg'); return; }
      } catch (e) { fail('toast', e); }
      return _t.apply(this, arguments);
    };
    cp(_t, toast);
    // ?kit=all can start the run (and post its DEBUG RUN toast) before this file loads: drop it for the first seconds
    let n = 0; const dropDbg = () => { try { if (M.k.dbg && window.DEBUGALL && DEBUGALL.on && G.toasts) for (let i = G.toasts.length - 1; i >= 0; i--) if (G.toasts[i].t1 === 'DEBUG RUN') { G.toasts.splice(i, 1); cnt('dbg'); } } catch (e) { } if (++n < 60) setTimeout(dropDbg, 200); }; dropDbg();
    return true;
  });

  // ---------- 3. top band: multi-kill banner + SHATTER words ----------
  const BQ = M.BQ = [];
  const toastsOn = () => !!(G.toasts && G.toasts.length && !(G.paused || G.state !== 'play'));
  M.bandTop = () => { let t = 42; if (toastsOn()) t = Math.max(42, Math.round(Math.max(G.toastBot || 36, M._bandBot || 0) + 4)); return Math.min(t, 72); };
  // m64g/m64h band toasts (stage intro, AMBUSH, SET BONUS) draw at their own y and leave G.toastBot alone: note their real bottom
  poll(() => {
    const G6 = window.M64G; if (!G6 || !G6.ts || !window.M64H || (M._tw = (M._tw || 0) + 1) < 20) return false;
    const _ts = G6.ts;
    G6.ts = function (o) {
      const g = _ts.apply(this, arguments);
      try { if (g && g.a > 0.05 && typeof tfLayout === 'function') { const TXN = window.M20I && M20I.txn, T1 = TXN ? TXN(o.t1, 1) : o.t1, T2 = TXN && o.t2 ? TXN(o.t2, 0) : o.t2;
        const L1 = tfLayout(T1, g.tw, 1, 2, true), L2 = T2 ? tfLayout(T2, g.tw, 1, 2, true) : null, b = g.y + 9 * (L1.length - 1) + (L2 ? 10 + 9 * (L2.length - 1) : 0) + 8 + (L2 ? 4 : 5) - 3;
        if (b > (M._bandBot || 0)) M._bandBot = b; } } catch (e) { fail('tsBot', e); }
      return g;
    };
    return true;
  });
  poll(() => {
    const M61 = window.M61; if (!M61 || !M61.banY) return false;
    const _b = M61.banY;
    M61.banY = function (b, sc) {
      if (!M.k.band || !M61.k || !M61.k.ban) return _b.apply(this, arguments);
      try { const t = M.bandTop(); if (b.m61y == null || t > b.m61y) b.m61y = t; M61.banBot = b.m61y + 8 * (sc || 2) + 6; M61.banT = performance.now(); cnt('ban'); return b.m61y; } catch (e) { fail('ban', e); return _b.apply(this, arguments); }
    };
    return true;
  });
  function pullBQ() {
    if (!M.k.band || !G.dmgNums) return;
    for (let i = G.dmgNums.length - 1; i >= 0; i--) { const d = G.dmgNums[i]; if (d && /^SHATTER/.test(d.txt) && !d.m64iq) { G.dmgNums.splice(i, 1); BQ.push({ txt: d.txt, col: d.col || '#e0d8c0', t: 0 }); if (BQ.length > 3) BQ.shift(); cnt('bq'); } }
  }
  function drawBQ(ctx) {
    if (!BQ.length) return;
    const B = window.M11 && M11.MK && M11.MK.banner, M61 = window.M61;
    let y = B && M61 && M61.banBot && performance.now() - (M61.banT || 0) < 120 ? M61.banBot + 2 : M.bandTop();
    for (let i = BQ.length - 1; i >= 0; i--) { const q = BQ[i]; q.t += rdt; if (q.t > 0.9) BQ.splice(i, 1); }
    ctx.save();
    for (const q of BQ) { ctx.globalAlpha = q.t > 0.6 ? Math.max(0, (0.9 - q.t) / 0.3) : 1; text(ctx, q.txt, SW() / 2, y, q.t < 0.05 ? '#ffffff' : q.col, 'center', 1, '#1a0612'); y += 10; }
    ctx.restore();
  }

  // ---------- 3b. throw hint ----------
  let raiseT = -9, wasUp = false, lastThrow = null;
  M.hintA = function () {
    if (!M.k.hint) return 1;
    if ((SV.thr || 0) >= 3) return 0;
    const t = (G.t || 0) - raiseT; return t < 1.1 ? 1 : t < 1.5 ? 1 - (t - 1.1) / 0.4 : 0;
  };

  // ---------- 4. Stage 1 secret ----------
  function secret(live) {
    if (!M.k.secret || !RUN.on || RUN.hub || !LEVEL || LEVEL.kind !== 'castle' || (RUN.cfg && (RUN.cfg.abyss || RUN.cfg.endless)) || MW !== 38 || MH !== 40) return;
    const I = (x, y) => y * MW + x;
    for (let x = 7; x <= 11; x++) for (const y of [37, 38]) if (!SOLID[I(x, y)]) { cnt('secretSkip'); return; }
    if (SOLID[I(12, 38)] || !SOLID[I(11, 39)]) { cnt('secretSkip'); return; }
    for (let x = 7; x <= 10; x++) { const i = I(x, 38); SOLID[i] = 0; FH[i] = 0; CH[i] = 2.8; FT[i] = 2; CT[i] = 1; WT[i] = 0; }
    const ci = I(11, 38); SOLID[ci] = 1; FH[ci] = 99; WT[ci] = 9;   // existing cracked-brick wall art (t_cracked)
    LEVEL.cracks = LEVEL.cracks || []; LEVEL.cracks.push({ x: 11, y: 38, hp: 2, open: false, ch: 2.8, kind: 'false', room: 'm64i' });
    LEVEL.secrets.push({ id: 'm64iniche', name: "The Pilgrim's Niche", box: [7, 38, 11, 39], minZ: -9, found: false });
    LEVEL.pickups.push({ type: 'reliq', x: 7.6, y: 38.5 }, { type: 'shards', x: 9.2, y: 38.5, amt: 30 });
    LEVEL.props && LEVEL.props.push({ type: 'candelabra', x: 7.4, y: 38.2, z: 0 });
    LEVEL.lights.push({ x: 8.5, y: 38.5, r: 3.2, i: 1.0, c: [1.0, 0.72, 0.36] });
    try { const th = curTheme(); const n = LEVEL.lights.length; if (th.light) LEVEL.lights[n - 1].c = th.light(LEVEL.lights[n - 1].c); buildLightmap(LEVEL.lights, th.ambient || [0.6, 0.5, 0.74]); } catch (e) { fail('secretLight', e); }
    M.crack = LEVEL.cracks[LEVEL.cracks.length - 1]; cnt('secret');
    if (live) { try { for (const q of LEVEL.pickups.slice(-2)) G.pickups.push(Object.assign(mkPickup(q.type, q.x, q.y), { drop: false, amt: q.amt })); } catch (e) { fail('secretPk', e); } }
  }
  poll(() => {
    if (typeof buildStage !== 'function') return false;
    const _bs = buildStage; buildStage = function () { const r = _bs.apply(this, arguments); try { secret(); } catch (e) { fail('secret', e); } return r; }; cp(_bs, buildStage);
    // a debug launch (?kit=all / ?stage=1) can build Stage 1 before this file loads: add it to the live stage once
    const late = n => { try { if (typeof G !== 'undefined' && G.state === 'play' && RUN.on && LEVEL && LEVEL.secrets && !LEVEL.secrets.some(s => s.id === 'm64iniche')) { secret(true); return; } } catch (e) { fail('secretLate', e); } if (n < 60) setTimeout(() => late(n + 1), 150); };
    late(0); return true;
  });
  function crackTell() {
    const c = M.crack; if (!c || c.open || LEVEL.cracks.indexOf(c) < 0) return;
    if (Math.hypot(P.x - 11.5, P.y - 38.5) > 8) return;
    if (Math.random() < rdt * 3.2) try { addP({ k: 'dust', x: 11.95 + Math.random() * 0.08, y: 38.2 + Math.random() * 0.6, z: 1.2 + Math.random() * 1.2, vx: 0.15, vy: 0, vz: -0.6, size: 0.035, col: RGB(200, 190, 170), life: 0.9 }); cnt('tell'); } catch (e) { }
  }

  // ---------- 4b. THE BROKEN ROOF opens until climbed once ----------
  poll(() => {
    const FL = window.M20 && M20.FL; if (!FL || !FL.plan) return false;
    const _p = FL.plan;
    FL.plan = function () {
      const r = _p.apply(this, arguments);
      try { if (M.k.roof && r && Array.isArray(r.open) && !RUN.m12daily && !SV.roof && FL.defs.s1u && !(FL.sv().cleared || {}).s1u && !r.open.includes('s1u')) { r.open.push('s1u'); cnt('roof'); } } catch (e) { fail('roof', e); }
      return r;
    };
    return true;
  });

  // ---------- 4c. Chapel: the way down ----------
  const HUB = { t: 0, seen: false };
  function hubTick() {
    if (!M.k.door || !RUN.hub || !LEVEL || LEVEL.kind !== 'hub' || G.state !== 'play') { HUB.t = 0; HUB.seen = false; return; }
    HUB.t += rdt;
    const o = ad(Math.atan2(21.5 - P.y, 10.5 - P.x) - P.ang); if (Math.abs(o) < 0.45 || P.y > 20.4) HUB.seen = true; HUB.o = o;
    if (Math.random() < rdt * 9) try { const k = Math.random(); addP({ k: 'spark', x: 10.5 + (Math.random() - 0.5) * 0.5, y: 17.0 + k * 3.8, z: 0.04, vx: 0, vy: 1.2, vz: 0.25, size: 0.045, col: RGB(120, 255, 170), life: 0.5 }); } catch (e) { }
  }
  function drawHub(ctx) {
    if (!M.k.door || !RUN.hub || HUB.seen || HUB.t < 2.2 || G.state !== 'play' || G.paused || (typeof ALTARUI !== 'undefined' && ALTARUI.open)) return;
    if (Math.abs(HUB.o || 0) < 1.9) return;
    const a = Math.min(1, (HUB.t - 2.2) * 2) * (0.7 + 0.3 * Math.sin(performance.now() / 160)), x = SW() / 2, y = SH() - 46;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#1a0612'; chev(ctx, x + 1, y + 1, 0, 1, 5); ctx.fillStyle = '#a0ffd0'; chev(ctx, x, y, 0, 1, 5);
    text(ctx, 'THE DESCENT IS BEHIND YOU', x, y - 20, '#a0ffd0', 'center', 0.75); ctx.restore(); cnt('hubCue');
  }

  // ---------- 5. tap: any press while blocking ----------
  let latch = false;
  const down = (e) => { try { if ((e.type === 'keydown' ? e.code === 'KeyJ' && !e.repeat : e.button === 0) && G.state === 'play' && P.off === 'shield' && P.shieldUp) latch = true; } catch (x) { } };
  addEventListener('mousedown', down, true); addEventListener('keydown', down, true);
  poll(() => { if (!window.M64H) return false; if (M.k.tap && M64H.k.tap) M64H.tapMin = 0.012; return true; });

  // ---------- per-frame + draw wiring ----------
  poll(() => {
    if (typeof update !== 'function' || !update._m63) return false;
    const _u = update;
    update = function (dt) {
      const r = _u.apply(this, arguments);
      try {
        if (G.state === 'play') {
          const S = window.M63 && M63.S;
          if (P.shieldUp && !wasUp) raiseT = G.t || 0; wasUp = !!P.shieldUp;
          if (S) { if (lastThrow === null) lastThrow = S.throwT; if (S.throwT !== lastThrow) { lastThrow = S.throwT; if (S.throwT > 0) { SV.thr = (SV.thr || 0) + 1; save(); cnt('thr'); } } }
          if (latch) { latch = false;
            const MBd = typeof MB !== 'undefined' && MB[0], held = MBd || (typeof K !== 'undefined' && K.KeyJ);
            if (M.k.tap && S && !held && !S.chg && !S.T && !P.m63out && P.off === 'shield' && P.shieldUp && P.raise > 0.5 && !G.finisher) { S.chg = { t: 1 / 60 }; cnt('tap'); } }
          try { const FL = window.M20 && M20.FL; if (FL && FL.cur === 's1u' && !SV.roof) { SV.roof = 1; save(); } } catch (e) { }
        }
      } catch (e) { fail('upd', e); }
      return r;
    };
    cp(_u, update); return true;
  });
  poll(() => {
    if (typeof drawHUD !== 'function' || !window.M11 || (M._hw = (M._hw || 0) + 1) < 30) return false;
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      tick();
      M._bandBot = 0; try { if (G.state === 'play' && !RUN.hub) crackTell(); pullBQ(); hubTick(); } catch (e) { fail('hudPre', e); }
      const r = _dh.apply(this, arguments);
      try { if ((G.state === 'play' || G.state === 'dead') && M.k.edge) drawEdge(ctx); if (G.state === 'play') { scanWarn(); drawWarn(ctx); drawBQ(ctx); drawHub(ctx); } } catch (e) { fail('hud', e); }
      return r;
    };
    cp(_dh, drawHUD); return true;
  });

  // ---------- minor: retry under kit=all, lore line + floor prompt in the top band ----------
  poll(() => {
    if (typeof newRun !== 'function') return false;
    const _nr = newRun;
    newRun = function () {
      try { if (M.k.retry && window.DEBUGALL && DEBUGALL.on && (G.state === 'dead' || G.state === 'results') && !M._rl) { M._rl = 1; cnt('retry'); location.reload(); return; } } catch (e) { fail('retry', e); }
      return _nr.apply(this, arguments);
    };
    cp(_nr, newRun); return true;
  });
  M.loreY = y => M.k.lore ? M.bandTop() : y;
  M.floorY = y => M.k.floor ? M.bandTop() + 4 : y;

  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), thr: SV.thr || 0 });
})();
