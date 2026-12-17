// ===== fndS41a: Boss Spectacle & Phase Tells pass =====
// Purely visual. ZERO gameplay change: no boss HP / damage / speed / AI timing / windup / attack-pattern edits.
// ?fndS41=0 all off. Per part: ?fndS41p2=0 (phase-2 signature aura + 0.45 s flip shockwave), ?fndS41tel=0 (windup glint + contracting
// telegraph ring), ?fndS41atmo=0 (arena perimeter vignette + ember drift keyed to boss HP / phase 2).
// Cost model: early-out (3 property reads) unless a boss is awake & alive in 'play'. In a fight: <= 4 edge-strip blits of one pre-built
// 160x90 vignette, ~12-16 fillRects, 1-3 arc/ellipse strokes. No shadowBlur, no gradients built per frame, no per-frame allocations.
(function () {
  'use strict';
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = n => new RegExp('[?&]' + n + '=0(&|$)').test(Q);
  const ALL = !off('fndS41');
  const M = window.FNDS41 = { v: 'fndS41a', on: ALL, k: { p2: ALL && !off('fndS41p2'), tel: ALL && !off('fndS41tel'), atmo: ALL && !off('fndS41atmo') },
    n: { frames: 0, drawn: 0, pulse: 0, tel: 0, err: 0 }, errs: [] };
  if (!ALL) return;
  const fail = (w, e) => { M.n.err++; if (M.errs.length < 8) M.errs.push(w + ': ' + (e && e.message || e)); };
  const SW = 480, SH = 270, TAU = Math.PI * 2;

  // ---------- per-boss phase-2 signatures: [r,g,b] main, [r,g,b] hot core, ember style ----------
  const SIG = {
    vknight:   { c: [190, 50, 255], h: [255, 70, 110], name: 'blood-amethyst' },
    spider:    { c: [80, 255, 120], h: [210, 255, 120], name: 'venom' },
    colossus:  { c: [255, 170, 40], h: [255, 236, 150], name: 'molten core' },
    alphawolf: { c: [150, 190, 255], h: [235, 245, 255], name: 'moonlit frost' },
    matriarch: { c: [90, 220, 240], h: [210, 255, 255], name: 'storm' },
    minotaur:  { c: [255, 40, 30], h: [255, 170, 120], name: 'bloodrage' },
    witch:     { c: [255, 60, 200], h: [255, 190, 250], name: 'hex' },
    cerberax:  { c: [255, 90, 20], h: [255, 220, 90], name: 'hellforge' },
    uknight:   { c: [255, 215, 110], h: [255, 255, 225], name: 'oathbound' },
    lich:      { c: [90, 235, 255], h: [200, 255, 240], name: 'soulfire' },
  };
  const DEF = { c: [200, 60, 255], h: [255, 200, 255], name: 'default' };
  const css = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')';
  for (const k in SIG) { const s = SIG[k]; s.cs = css(s.c); s.hs = css(s.h); }
  DEF.cs = css(DEF.c); DEF.hs = css(DEF.h);

  // ---------- telegraph colours by attack type (visual only) ----------
  const TC = { heavy: ['#ff2a3a', '#ffd0c8'], combo: ['#ffb02a', '#fff2c0'], magic: ['#b46aff', '#f2e4ff'], ice: ['#7fd8ff', '#f0fbff'] };
  const HEAVY = /^(sweep|slam|stomp|cleave|gore|rubble|rend|plunge|bite|claw|erupt|reap|spikes|stone|drop|breath|toll)$/;
  const COMBO = /^(combo|charge|pounce|thrust|swoop|lunge|throw|redash|regore|gust|blink)$/;
  function telCol(e) {
    const a = e.atk || '';
    if (HEAVY.test(a)) return TC.heavy;
    if (COMBO.test(a)) return TC.combo;
    return (e.type === 'lich' || e.type === 'alphawolf' || e.type === 'matriarch') ? TC.ice : TC.magic;
  }

  // ---------- pre-built assets (built once, lazily) ----------
  let VIG = null;   // 160x90 white edge vignette (alpha in canvas); tinted per boss via a 2nd tiny canvas cache
  const VT = {};
  function vigFor(key, c) {
    if (VT[key]) return VT[key];
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; const x = cv.getContext('2d');
    const g = x.createRadialGradient(80, 45, 26, 80, 45, 98);
    g.addColorStop(0, css(c, 0)); g.addColorStop(0.55, css(c, 0.18)); g.addColorStop(1, css(c, 0.95));
    x.fillStyle = g; x.fillRect(0, 0, 160, 90);
    // darker inner shade layer for the gothic edge (multiplied in once at build time)
    x.globalCompositeOperation = 'source-atop';
    const g2 = x.createLinearGradient(0, 0, 0, 90); g2.addColorStop(0, 'rgba(0,0,0,0.25)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.15)');
    x.fillStyle = g2; x.fillRect(0, 0, 160, 90);
    VT[key] = cv; return cv;
  }
  // ember field: fixed pseudo-random table (no Math.random per frame)
  const EMB = []; { let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) EMB.push({ x: r() * SW, ph: r() * TAU, sp: 14 + r() * 22, sz: r() < 0.3 ? 2 : 1, sw: 4 + r() * 8, life: 0.55 + r() * 0.4 }); }
  const AUR = []; { let s = 4141; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 12; i++) AUR.push({ a: r() * TAU, ph: r(), sp: 0.55 + r() * 0.5, rr: 0.55 + r() * 0.5, sz: r() < 0.35 ? 2 : 1 }); }

  // ---------- state ----------
  let curB = null, lastP2 = false, pulseT = -1, pulseX = SW / 2, pulseY = SH / 2, pulseR = 30, SCTX = null;
  function active() {
    if (typeof G === 'undefined' || G.state !== 'play') return null;
    const b = G.boss;
    if (!b || !b.awake || b.alive === false || b.hidden || b.dead || !(b.hp > 0) || !b.d || !b.d.boss) return null;
    return b;
  }
  function boxOf(cam, e) {
    const z0 = e.z || 0, h = e.h || 2;
    const pb = project(cam, e.x, e.y, z0), pt = project(cam, e.x, e.y, z0 + h);
    if (!pb || !pt) return null;
    const hh = Math.max(6, pb.y - pt.y);
    let yf = pb.y; if (z0 > 0.25 && typeof floorAt === 'function') { const pf = project(cam, e.x, e.y, floorAt(e.x, e.y)); if (pf) yf = pf.y; }
    return { x: pb.x, yb: pb.y, yf, yt: pt.y, cy: (pb.y + pt.y) * 0.5, hh, s: pb.s, d: pb.d };
  }

  // ---------- 1. arena atmosphere ----------
  function drawAtmo(ctx, e, sg, t, fade) {
    const fr = Math.max(0, Math.min(1, e.hp / (e.maxhp || e.hp || 1)));
    const dmg = 1 - fr, p2 = !!e.phase2;
    // heartbeat: double-thump, faster as HP drops / in phase 2
    const rate = 0.55 + 0.6 * dmg + (p2 ? 0.35 : 0);
    const ph = (t * rate) % 1; const beat = Math.max(0, 1 - Math.abs(ph - 0.08) * 9) + 0.6 * Math.max(0, 1 - Math.abs(ph - 0.27) * 9);
    const base = (0.16 + 0.26 * dmg + (p2 ? 0.12 : 0)) * fade;
    const a = Math.min(0.62, base * (0.82 + 0.3 * beat));
    const v = vigFor(e.type + (p2 ? '2' : '1'), p2 ? sg.c : [Math.round(sg.c[0] * 0.55 + 70), Math.round(sg.c[1] * 0.35 + 10), Math.round(sg.c[2] * 0.45 + 20)]);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
    // edge strips only (src 160x90 -> 480x270, x3): top/bottom 14 src rows, sides 22 src cols
    ctx.drawImage(v, 0, 0, 160, 14, 0, 0, SW, 42);
    ctx.drawImage(v, 0, 76, 160, 14, 0, SH - 42, SW, 42);
    ctx.drawImage(v, 0, 14, 22, 62, 0, 42, 66, SH - 84);
    ctx.drawImage(v, 138, 14, 22, 62, SW - 66, 42, 66, SH - 84);
    // ember drift from the floor edge
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p2 ? sg.hs : '#ff9a4a';
    const n = p2 ? 16 : (dmg > 0.25 ? 12 : 8), ea = (0.35 + 0.35 * dmg + (p2 ? 0.2 : 0)) * fade;
    for (let i = 0; i < n; i++) {
      const m = EMB[i]; const u = ((t * m.sp / 110 + m.ph) % m.life) / m.life;   // 0..1 rise
      const y = SH - u * 118, x = (m.x + Math.sin(t * 1.3 + m.ph) * m.sw + SW) % SW;
      ctx.globalAlpha = ea * (1 - u) * (u < 0.12 ? u / 0.12 : 1);
      ctx.fillRect(x | 0, y | 0, m.sz, m.sz);
    }
  }

  // ---------- 2. phase-2 signature aura + flip pulse ----------
  function drawP2(ctx, e, sg, bx, t, fade) {
    const mist = e.mistA == null ? 1 : e.mistA;
    if (bx && e.phase2) {
      const R = Math.min(110, bx.hh * 0.62), cx = bx.x, cy = bx.cy;
      ctx.globalCompositeOperation = 'lighter';
      // ground brand: two ellipses at the feet, slow breathing
      const br = 0.5 + 0.5 * Math.sin(t * 3.1);
      ctx.globalAlpha = (0.32 + 0.22 * br) * fade * mist; ctx.strokeStyle = sg.cs; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(cx, bx.yf, R * (0.95 + 0.08 * br), R * 0.2, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = (0.18 + 0.14 * br) * fade * mist; ctx.strokeStyle = sg.hs; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, bx.yf, R * 0.62, R * 0.13, 0, 0, TAU); ctx.stroke();
      // rim embers rising off the silhouette edge
      ctx.fillStyle = sg.hs;
      for (let i = 0; i < AUR.length; i++) {
        const m = AUR[i]; const u = (t * m.sp + m.ph) % 1;
        const side = (i & 1) ? 1 : -1;
        const x = cx + side * R * (0.42 + 0.22 * m.rr) + Math.sin(t * 2.3 + m.a) * 3;
        const y = bx.yb - bx.hh * (0.08 + u * 1.0);
        ctx.globalAlpha = (1 - u) * 0.85 * fade * mist; ctx.fillRect(x | 0, y | 0, m.sz, m.sz + 1);
        if (m.sz > 1) { ctx.globalAlpha *= 0.5; ctx.fillStyle = sg.cs; ctx.fillRect((x | 0) - 1, (y | 0) + 2, 3, 1); ctx.fillStyle = sg.hs; }
      }
    }
    // flip pulse (0.45 s): shockwave rings + palette flash
    if (pulseT >= 0) {
      const u = (t - pulseT) / 0.45;
      if (u < 0 || u >= 1) { pulseT = -1; return; }
      if (bx) { pulseX = bx.x; pulseY = bx.cy; pulseR = Math.min(120, bx.hh * 0.5); }
      const k = 1 - u, ease = 1 - k * k * k;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 * k * k; ctx.fillStyle = sg.cs; ctx.fillRect(0, 0, SW, SH);
      ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = sg.hs; ctx.lineWidth = 1 + 4 * k;
      ctx.beginPath(); ctx.arc(pulseX, pulseY, pulseR + ease * 300, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.7 * k; ctx.strokeStyle = sg.cs; ctx.lineWidth = 1 + 2.5 * k;
      ctx.beginPath(); ctx.arc(pulseX, pulseY, pulseR * 0.6 + ease * 190, 0, TAU); ctx.stroke();
    }
  }

  // ---------- 3. telegraph glint + ring ----------
  function star(ctx, x, y, L, w) {   // 4-point glint: two thin diamonds
    ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x, y - w); ctx.lineTo(x + L, y); ctx.lineTo(x, y + w); ctx.closePath();
    ctx.moveTo(x, y - L); ctx.lineTo(x + w, y); ctx.lineTo(x, y + L); ctx.lineTo(x - w, y); ctx.closePath(); ctx.fill();
  }
  function drawTel(ctx, e, bx, fade) {
    if (!bx) return;
    const st = e.state, s = e.st || 0;
    const wind = st === 'windup', snap = st === 'strike' && s < 0.12;
    if (!wind && !snap) return;
    const col = telCol(e), mist = e.mistA == null ? 1 : e.mistA, R = Math.min(150, bx.hh * 0.6);
    ctx.globalCompositeOperation = 'lighter';
    if (wind) {
      M.n.tel++;
      const k = Math.min(1, s / 0.55), fin = Math.min(1, s / 0.08);
      // contracting ring around the silhouette
      const rr = R * (1.75 - 0.75 * k);
      ctx.globalAlpha = (0.25 + 0.45 * k) * fin * fade * mist; ctx.strokeStyle = col[0]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx.x, bx.cy, rr, 0, TAU); ctx.stroke();
      ctx.globalAlpha = (0.2 + 0.5 * k) * fin * fade * mist; ctx.strokeStyle = col[1]; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(bx.x, bx.cy, rr - 1.5, 0, TAU); ctx.stroke();
      // glint at weapon height on windup start (0.22 s), small echo at 0.5 s
      const g1 = s < 0.22 ? 1 - s / 0.22 : 0, g2 = s > 0.45 && s < 0.6 ? 1 - Math.abs(s - 0.52) / 0.08 : 0, g = Math.max(g1, g2 * 0.6);
      if (g > 0) {
        const gx = bx.x + (e.side || 1) * R * 0.28, gy = bx.yt + bx.hh * 0.18, L = 6 + R * 0.22 * g;
        ctx.globalAlpha = g * fade * mist; ctx.fillStyle = col[1]; star(ctx, gx, gy, L, 1.4);
        ctx.globalAlpha = g * 0.6 * fade * mist; ctx.fillStyle = col[0]; star(ctx, gx, gy, L * 0.5, 2.2);
      }
    } else {
      const u = s / 0.12;   // release snap: ring collapses into a crisp flash
      ctx.globalAlpha = (1 - u) * 0.8 * fade * mist; ctx.strokeStyle = col[1]; ctx.lineWidth = 2.5 * (1 - u) + 0.5;
      ctx.beginPath(); ctx.arc(bx.x, bx.cy, R * (1 + 0.35 * u), 0, TAU); ctx.stroke();
    }
  }

  function overlay(SCR, cam) {
    M.n.frames++;
    if (!M.on) return;
    const e = active();
    if (!e) { if (curB && (typeof G === 'undefined' || G.boss !== curB)) { curB = null; pulseT = -1; } return; }
    const t = G.t || 0;
    if (e !== curB) { curB = e; lastP2 = !!e.phase2; pulseT = -1; }   // spawned already in phase 2: no pulse
    else if (e.phase2 && !lastP2) { lastP2 = true; if (M.k.p2) { pulseT = t; M.n.pulse++; } }
    else if (!e.phase2) lastP2 = false;
    const sg = SIG[e.type] || DEF;
    const ctx = SCTX || (SCTX = SCR.getContext('2d'));
    const pOp = ctx.globalCompositeOperation, pAl = ctx.globalAlpha, pLw = ctx.lineWidth;
    let bx = null; try { if (cam && typeof project === 'function') bx = boxOf(cam, e); } catch (er) { bx = null; }
    if (bx && bx.d > 26) bx = null;
    const fade = e.state === 'intro' ? Math.min(1, (e.st || 0) / 1.2) : 1;
    try {
      if (M.k.atmo) drawAtmo(ctx, e, sg, t, fade);
      if (M.k.p2) drawP2(ctx, e, sg, bx, t, fade);
      if (M.k.tel) drawTel(ctx, e, bx, fade);
      M.n.drawn++;
    } catch (er) { fail('overlay', er); }
    ctx.globalCompositeOperation = pOp; ctx.globalAlpha = pAl; ctx.lineWidth = pLw;
  }
  M.sig = SIG;
  // hook drawHUD (world already blitted to #screen, HUD not yet): overlays never tint HUD / menus
  try {
    const SCR = document.getElementById('screen');
    const _dh = drawHUD;
    const wdh = function (ctx, cam) {
      try { overlay(SCR, cam); } catch (er) { fail('hook', er); }
      return _dh.apply(this, arguments);
    };
    for (const k of Object.getOwnPropertyNames(_dh)) if (k !== 'length' && k !== 'name' && k !== 'prototype' && k !== 'arguments' && k !== 'caller') { try { Object.defineProperty(wdh, k, Object.getOwnPropertyDescriptor(_dh, k)); } catch (er) { } }
    drawHUD = wdh;
  } catch (er) { fail('install', er); }
})();
