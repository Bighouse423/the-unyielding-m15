'use strict';
// ===================== m22w — WHIPFX2: each whip (and the Tidecaller) gets its own look =====================
// Visual only: overlays + pooled particles. Range, damage, riders and timings are untouched.
//   Whip (starter)  : Belmont-style holy whip: gold/white sheen, travelling glints, a cross flash on the crack.
//   Blood Whip      : drips blood from the cord; drops fall and splat (screen), the crack flicks real blood onto the floor.
//   Fire Whip       : flame tongues along the whole cord + rising embers.
//   Censer Flail    : green holy fire around the censer, incense smoke, chain glints, censer glow; pyres burn green with smoke.
//   Tidecaller      : water sheen, drips and spray on idle, every swing and every normal hit.
// Kill switch: ?whipfx2=0. Cheap on low GFX (half the particles, no smoke).
(function () {
  const Q = new URLSearchParams(location.search);
  const OFF = Q.get('whipfx2') === '0' || Q.get('m22w') === '0' || Q.get('m22') === '0';
  const M = window.M22W = { on: !OFF, err: [], n: 0, ms: 0 };
  if (OFF) return;
  const err = (w, e) => { M.err.push(w + ' ' + (e && e.message || e)); if (M.err.length > 20) M.err.shift(); };
  const low = () => typeof GFX !== 'undefined' && GFX.q < 2;
  const TAU2 = Math.PI * 2, fr = Math.random, fa = (a, b) => a + (b - a) * fr();
  const whipKind = () => { const w = (P.wpn && P.wpn.whip) || 'base', m = P.mods || {}; if (w === 'fire' && m.m20censer) return 'censer'; if (w === 'chain' && m.m20net) return 'net'; return w; };
  const tridentOn = () => P.wpn && P.wpn.sword === 'rapier' && P.mods && P.mods.m20trident && !P.pistol;
  // ---------- pooled screen particles (fixed array, no per-frame allocation) ----------
  const CAP = 200, SP = []; for (let i = 0; i < CAP; i++) SP.push({ on: 0, k: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, life: 1, c: '#fff', s: 1, fy: 0 });
  let head = 0, liveN = 0;
  function emit(k, x, y, vx, vy, g, life, c, s, fy) {
    const cap = low() ? CAP >> 1 : CAP; if (liveN >= cap) return;
    for (let n = 0; n < CAP; n++) { const p = SP[head]; head = (head + 1) % CAP; if (p.on) continue; p.on = 1; p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.g = g; p.t = 0; p.life = life; p.c = c; p.s = s || 1; p.fy = fy || 0; liveN++; return; }
  }
  // kinds: 0 blood drop, 1 ember (additive), 2 smoke, 3 glint (additive cross), 4 water drop, 5 splat, 6 mist (additive)
  function drawSP(ctx, dt) {
    if (!liveN) return;
    ctx.save();
    for (let pass = 0; pass < 2; pass++) {
      ctx.globalCompositeOperation = pass ? 'lighter' : 'source-over';
      for (let i = 0; i < CAP; i++) {
        const p = SP[i]; if (!p.on) continue; const add = p.k === 1 || p.k === 3 || p.k === 6; if (add !== !!pass) continue;
        if (pass === 0 || !add) { /* updated on the source-over pass */ }
        if ((pass === 0 && !add) || (pass === 1 && add)) {
          p.t += dt; if (p.t >= p.life) { p.on = 0; liveN--; continue; }
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
        }
        const a = 1 - p.t / p.life;
        if (p.k === 0 || p.k === 4) { // drops: fall, then splat at their floor line
          if (p.fy && p.y >= p.fy) { const c = p.c; p.on = 0; liveN--; emit(5, p.x, p.fy, 0, 0, 0, 0.35, c, p.s); for (let j = 0; j < 2; j++) emit(p.k, p.x, p.fy - 1, fa(-30, 30), fa(-40, -15), 260, 0.25, c, 1, 0); continue; }
          ctx.globalAlpha = Math.min(1, a * 1.5); ctx.fillStyle = p.c; const s = p.s; ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s + 1 + (p.vy > 60 ? 1 : 0));
        } else if (p.k === 5) { ctx.globalAlpha = a * 0.9; ctx.fillStyle = p.c; const w = Math.round(2 + p.s * 2 * (0.5 + p.t * 4)); ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y), w, 1); }
        else if (p.k === 2) { ctx.globalAlpha = a * 0.28; ctx.fillStyle = p.c; const r = p.s * (1 + p.t * 2.2); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU2); ctx.fill(); }
        else if (p.k === 1) { ctx.globalAlpha = a * (0.6 + 0.4 * fr()); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
        else if (p.k === 3) { ctx.globalAlpha = a; ctx.fillStyle = p.c; const L = Math.round(p.s * (0.6 + 0.4 * a)); ctx.fillRect(Math.round(p.x) - L, Math.round(p.y), L * 2 + 1, 1); ctx.fillRect(Math.round(p.x), Math.round(p.y) - L, 1, L * 2 + 1); }
        else if (p.k === 6) { ctx.globalAlpha = a * 0.25; ctx.fillStyle = p.c; const r = p.s * (1 + p.t * 3); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU2); ctx.fill(); }
      }
    }
    ctx.restore();
  }
  M.live = () => liveN;
  // ---------- frame clock for the whip overlays (lash/coil do not get a dt) ----------
  let lastT = 0, fdt = 0.016;
  const clock = () => { const n = performance.now(); fdt = Math.min(0.05, Math.max(0.001, (n - lastT) / 1000)); lastT = n; return fdt; };
  let frameId = 0, drawnFrame = -1;
  // ---------- per-whip cord overlays ----------
  const line = (ctx, pts, i0, w, col, al) => { ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[i0][0], pts[i0][1]); for (let i = i0 + 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  function flameTongue(ctx, x, y, h, w, c1, c2, t, seed) {
    const sway = Math.sin(t * 19 + seed * 7) * w * 0.8, hh = h * (0.75 + 0.35 * Math.sin(t * 23 + seed * 3));
    ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.6 + sway * 0.5, y - hh * 0.6, x + sway, y - hh); ctx.quadraticCurveTo(x + w * 0.6 + sway * 0.5, y - hh * 0.6, x + w, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(x - w * 0.45, y); ctx.quadraticCurveTo(x + sway * 0.3, y - hh * 0.55, x + sway * 0.7, y - hh * 0.62); ctx.quadraticCurveTo(x + w * 0.3, y - hh * 0.3, x + w * 0.45, y); ctx.closePath(); ctx.fill();
  }
  function cordFX(ctx, pts, wt, idle) {
    M.n++; const n = pts.length; if (n < 4) return; const k = whipKind(), t = G.t, dt = fdt, L = low() ? 0.5 : 1;
    const energy = idle ? 0.55 : wt < 0.085 ? 0.4 + wt / 0.085 * 0.6 : wt < 0.3 ? 1 : Math.max(0.3, 1 - (wt - 0.3) / 0.16);
    const tip = pts[n - 1], crack = !idle && wt > 0.15 && wt < 0.27;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (k === 'base') { // ---- Belmont holy whip
      ctx.globalCompositeOperation = 'lighter';
      line(ctx, pts, 1, 11, '#ffc040', 0.16 * energy); line(ctx, pts, 1, 5, '#ffe090', 0.35 * energy); line(ctx, pts, 1, 2, '#fffbe8', 0.75 * energy);
      // a sheen that runs down the cord
      const sh = ((t * (idle ? 0.9 : 2.4)) % 1.3) * (n - 1); for (let i = 1; i < n; i++) { const d = Math.abs(i - sh); if (d > 3) continue; const p = pts[i]; ctx.globalAlpha = (1 - d / 3) * energy; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 3, 3); }
      if (fr() < dt * (idle ? 3 : 30) * L) { const p = pts[1 + ((fr() * (n - 2)) | 0)]; emit(3, p[0], p[1], fa(-10, 10), fa(-25, -5), 0, fa(0.3, 0.6), fr() < 0.5 ? '#fff4c0' : '#ffd060', fa(2, 4)); }
      if (crack) { const a = 1 - Math.abs(wt - 0.19) / 0.08; if (a > 0) { // the holy cross
        ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#fff2b0'; const R = 10 + a * 16; ctx.fillRect(Math.round(tip[0]) - 1, Math.round(tip[1] - R), 3, Math.round(R * 2)); ctx.fillRect(Math.round(tip[0] - R * 0.62), Math.round(tip[1] - R * 0.3), Math.round(R * 1.24), 3);
        ctx.globalAlpha = a * 0.3; ctx.fillStyle = '#ffd060'; ctx.beginPath(); ctx.arc(tip[0], tip[1], R * 0.9, 0, TAU2); ctx.fill(); }
        if (crackOnce('base')) for (let i = 0; i < 10 * L; i++) { const an = fr() * TAU2, s = fa(40, 140); emit(3, tip[0], tip[1], Math.cos(an) * s, Math.sin(an) * s, 60, fa(0.25, 0.5), fr() < 0.5 ? '#ffffff' : '#ffe080', 2); }
      }
    } else if (k === 'blood') { // ---- drips + splats
      ctx.globalCompositeOperation = 'source-over';
      line(ctx, pts, 1, 4, '#5a0008', 0.6); line(ctx, pts, 1, 2, '#9a0418', 0.8); // wet sheen
      ctx.globalCompositeOperation = 'lighter'; line(ctx, pts, 1, 6, '#ff1030', 0.12 * energy); line(ctx, pts, 1, 1, '#ff5070', 0.5 * energy);
      ctx.globalCompositeOperation = 'source-over';
      // hanging beads along the cord
      for (let i = 3; i < n; i += 3) { const p = pts[i], hb = 1 + ((Math.sin(t * 3 + i * 1.7) + 1) * 2.2) | 0; ctx.globalAlpha = 0.95; ctx.fillStyle = '#8a0414'; ctx.fillRect(Math.round(p[0]), Math.round(p[1]) + 1, 2, hb); ctx.fillStyle = '#d01028'; ctx.fillRect(Math.round(p[0]), Math.round(p[1]) + hb, 2, 2); ctx.fillStyle = '#ff8090'; ctx.fillRect(Math.round(p[0]), Math.round(p[1]) + hb, 1, 1); }
      const rate = idle ? 9 : 40; for (let r = 0; r < 2; r++) if (fr() < dt * rate * L) { const p = pts[2 + ((fr() * (n - 3)) | 0)]; emit(0, p[0], p[1] + 1, fa(-6, 6) + (idle ? 0 : fa(-20, 20)), fa(0, 20), 420, 1.6, fr() < 0.6 ? '#b00a1c' : '#e01830', fr() < 0.5 ? 2 : 1, Math.min(H - 1, p[1] + fa(40, 110))); }
      if (crack && crackOnce('blood')) { for (let i = 0; i < 12 * L; i++) { const an = fa(-Math.PI, 0), s = fa(40, 130); emit(0, tip[0], tip[1], Math.cos(an) * s, Math.sin(an) * s, 420, 1.2, '#c00a20', fr() < 0.4 ? 2 : 1, Math.min(H - 1, tip[1] + fa(30, 90))); } worldFlick('blood'); }
    } else if (k === 'fire') { // ---- flames along the whole cord + embers
      ctx.globalCompositeOperation = 'lighter';
      line(ctx, pts, 1, 14, '#ff4010', 0.18 * energy); line(ctx, pts, 1, 7, '#ff8a20', 0.32 * energy); line(ctx, pts, 1, 2, '#fff0a0', 0.6 * energy);
      const step = low() ? 3 : 2;
      for (let i = 2; i < n; i += step + 1) { const p = pts[i], s = i / n, h = (9 + 12 * (1 - s * 0.4)) * (0.5 + 0.5 * energy), w = 3 + 2.5 * (1 - s); ctx.globalAlpha = 0.85; flameTongue(ctx, p[0], p[1] + 1, h, w, 'rgba(255,90,20,0.75)', 'rgba(255,220,110,0.9)', t, i); }
      for (let r = 0; r < 2; r++) if (fr() < dt * (idle ? 14 : 60) * L) { const p = pts[1 + ((fr() * (n - 2)) | 0)]; emit(1, p[0] + fa(-2, 2), p[1], fa(-12, 12), fa(-60, -25), -20, fa(0.4, 0.9), fr() < 0.5 ? '#ffb040' : '#ff6020', fr() < 0.3 ? 2 : 1); }
      if (crack && crackOnce('fire')) { for (let i = 0; i < 14 * L; i++) { const an = fr() * TAU2, s = fa(40, 160); emit(1, tip[0], tip[1], Math.cos(an) * s, Math.sin(an) * s - 30, 40, fa(0.3, 0.7), fr() < 0.5 ? '#ffd070' : '#ff7020', 2); } worldFlick('fire'); }
    } else if (k === 'censer') { // ---- green holy fire, incense smoke, chain glints, censer glow
      ctx.globalCompositeOperation = 'lighter';
      line(ctx, pts, 1, 9, '#30ff70', 0.14 * energy); line(ctx, pts, 1, 2, '#c0ffd0', 0.35 * energy);
      // chain glints running down
      for (let j = 0; j < 3; j++) { const i = 1 + Math.floor(((t * 1.6 + j / 3) % 1) * (n - 2)), p = pts[i]; ctx.globalAlpha = 0.9 * energy; ctx.fillStyle = '#e8fff0'; ctx.fillRect(Math.round(p[0]) - 1, Math.round(p[1]), 3, 1); ctx.fillRect(Math.round(p[0]), Math.round(p[1]) - 1, 1, 3); }
      // the censer: glow + green flame tongues
      const gR = 22 + 5 * Math.sin(t * 9) + (crack ? 14 : 0); const g = ctx.createRadialGradient(tip[0], tip[1], 1, tip[0], tip[1], gR); g.addColorStop(0, 'rgba(200,255,200,0.75)'); g.addColorStop(0.4, 'rgba(60,255,110,0.35)'); g.addColorStop(1, 'rgba(0,80,20,0)');
      ctx.globalAlpha = 0.9; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tip[0], tip[1], gR, 0, TAU2); ctx.fill();
      for (let i = 0; i < 3; i++) flameTongue(ctx, tip[0] + (i - 1) * 4, tip[1] + 2, 16 + (i === 1 ? 6 : 0) + (crack ? 10 : 0), 4, 'rgba(40,220,80,0.7)', 'rgba(200,255,190,0.85)', t, i + 11);
      if (fr() < dt * (idle ? 10 : 40) * L) emit(1, tip[0] + fa(-3, 3), tip[1] - 2, fa(-10, 10), fa(-55, -25), -10, fa(0.4, 0.8), fr() < 0.5 ? '#80ff90' : '#d0ffd0', fr() < 0.3 ? 2 : 1);
      if (!low() && fr() < dt * (idle ? 9 : 26)) emit(2, tip[0] + fa(-2, 2), tip[1] - 3, fa(-8, 8) - (idle ? 0 : 20), fa(-22, -10), -4, fa(0.9, 1.6), fr() < 0.5 ? '#6a7a6a' : '#8a968a', fa(2.5, 4));
      if (crack && crackOnce('censer')) { for (let i = 0; i < 14 * L; i++) { const an = fr() * TAU2, s = fa(40, 150); emit(1, tip[0], tip[1], Math.cos(an) * s, Math.sin(an) * s - 20, 30, fa(0.3, 0.7), fr() < 0.5 ? '#a0ffb0' : '#30ff70', 2); } if (!low()) for (let i = 0; i < 4; i++) emit(2, tip[0], tip[1], fa(-30, 30), fa(-30, -5), 0, 1.4, '#7a887a', 4); worldFlick('censer'); }
    }
    ctx.restore();
  }
  let crackRef = null; const crackOnce = k => { if (P.whip && crackRef !== P.whip) { crackRef = P.whip; return true; } return false; };
  // world flick at the crack: real particles in front of you (blood paints the floor where it lands)
  function worldFlick(k) {
    if (typeof addP !== 'function') return; const f = { x: Math.cos(P.ang), y: Math.sin(P.ang) }, n = low() ? 5 : 10;
    const tg = P.whip && P.whip.tgt, D = tg ? Math.max(1.5, Math.hypot(tg.x - P.x, tg.y - P.y)) : 4.5, z0 = tg ? tg.z : P.z + 1.1;
    for (let i = 0; i < n; i++) { const d = D * fa(0.45, 1), x = P.x + f.x * d + fa(-0.3, 0.3), y = P.y + f.y * d + fa(-0.3, 0.3), z = z0 + fa(-0.2, 0.2);
      if (k === 'blood') addP({ k: 'blood', x, y, z, vx: fa(-1, 1), vy: fa(-1, 1), vz: fa(0, 1.5), size: fa(0.03, 0.06), col: RGB(150 + ((fr() * 60) | 0), 0, 12), life: 2, mat: 'flesh' });
      else if (k === 'fire') addP({ k: 'ember', x, y, z, vx: fa(-0.6, 0.6), vy: fa(-0.6, 0.6), vz: fa(0.4, 1.6), size: 0.05, col: RGB(255, (110 + fr() * 100) | 0, 30), life: fa(0.5, 1) });
      else if (k === 'censer') { addP({ k: 'ember', x, y, z, vx: fa(-0.6, 0.6), vy: fa(-0.6, 0.6), vz: fa(0.4, 1.4), size: 0.05, col: RGB(90, 255, 120), life: fa(0.5, 1) }); if (i % 3 === 0 && !low()) addP({ k: 'smoke', x, y, z, vx: 0, vy: 0, vz: 0.5, size: 0.2, col: RGB(80, 100, 80), life: 1.2 }); }
    }
  }
  // ---------- hook WFX.lash / WFX.coil (outermost) ----------
  // m20o/m20p wrap WFX.lash/coil late (when their art is ready) and draw the cord art over whatever is inside,
  // so we re-wrap whenever we are no longer outermost; only the outermost of our wrappers draws.
  // the cord art is drawn after WFX by m20o/m20p (and the hand after that), so we record the points and draw on top in drawVMP
  const DP = []; for (let i = 0; i < 64; i++) DP.push([0, 0]); let dN = 0, dWt = 0, dIdle = true, dFrame = -1, dTr = null;
  function defer(ctx, pts, wt, idle) { try { const n = Math.min(64, pts.length); for (let i = 0; i < n; i++) { DP[i][0] = pts[i][0]; DP[i][1] = pts[i][1]; } dN = n; dWt = wt; dIdle = idle; dFrame = frameId; try { dTr = ctx.getTransform(); } catch (e) { dTr = null; } } catch (e) { err('defer', e); } }
  function flushCord(ctx) {
    if (dFrame !== frameId || dN < 4) return; const t0 = performance.now(); clock();
    ctx.save(); if (dTr) ctx.setTransform(dTr);
    const pts = DP.length === dN ? DP : DP.slice(0, dN);
    try { cordFX(ctx, pts, dWt, dIdle); } catch (e) { err('cord', e); }
    ctx.restore(); M.ms += performance.now() - t0;
  }
  function hookWFX() {
    if (!window.WFX) return false;
    if ((M.rewrap || 0) > 12) return true;
    if (WFX.lash && !WFX.lash._m22w) {
      const _l = WFX.lash; const w = function (ctx, pts, wt) { const r = _l.apply(this, arguments); if (WFX.lash === w) defer(ctx, pts, wt, false); return r; };
      w._m22w = 1; WFX.lash = w; M.rewrap = (M.rewrap || 0) + 1;
    }
    if (WFX.coil && !WFX.coil._m22w) {
      const _c = WFX.coil; const w = function (ctx, pts, c, t) { const r = _c.apply(this, arguments); if (WFX.coil === w) defer(ctx, pts, 0, true); return r; };
      w._m22w = 1; WFX.coil = w;
    }
    return true;
  }
  if (!hookWFX()) { const iv = setInterval(() => { if (hookWFX()) clearInterval(iv); }, 300); setTimeout(() => clearInterval(iv), 20000); }
  // ---------- Tidecaller Trident: water on the blade at all times, spray on swings ----------
  let wHooked = null, lastTri = -1;
  function triFX(ctx, X, Y, R, S, t) {
    if (lastTri === frameId) return; lastTri = frameId; M.tri = (M.tri || 0) + 1;
    const pose = [X, Y, R, S / VSC], L = low() ? 0.5 : 1, dt = fdt;
    const tip = tipOf(pose, 0.92), mid = tipOf(pose, 0.62), base = tipOf(pose, 0.12);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const pulse = 0.55 + 0.25 * Math.sin(t * 4.2), swing = P.sw ? 1 : 0;
    // glow halo around the head
    const gR = 30 + 10 * swing + 4 * Math.sin(t * 5); const g = ctx.createRadialGradient(tip[0], tip[1], 1, tip[0], tip[1], gR); g.addColorStop(0, 'rgba(210,252,255,0.75)'); g.addColorStop(0.4, 'rgba(60,190,255,0.35)'); g.addColorStop(1, 'rgba(0,60,120,0)');
    ctx.globalAlpha = pulse + 0.3 * swing; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tip[0], tip[1], gR, 0, TAU2); ctx.fill();
    // water sheen running up the shaft
    ctx.globalAlpha = 0.3 + 0.3 * swing; ctx.strokeStyle = '#40c8ff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke(); ctx.globalAlpha = 0.55 + 0.3 * swing; ctx.strokeStyle = '#a0f0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
    const u = (t * 1.3) % 1, sp = [base[0] + (tip[0] - base[0]) * u, base[1] + (tip[1] - base[1]) * u]; ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(sp[0]) - 2, Math.round(sp[1]) - 2, 4, 4); const u2 = (u + 0.5) % 1; ctx.fillRect(Math.round(base[0] + (tip[0] - base[0]) * u2) - 1, Math.round(base[1] + (tip[1] - base[1]) * u2) - 1, 3, 3);
    // swirling water ribbon around the head
    ctx.globalAlpha = 0.7 + 0.3 * swing; ctx.strokeStyle = '#c0f6ff'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const a = t * 6 + i * 0.5, r = 10 + i * 0.7; const x = tip[0] + Math.cos(a) * r * 0.9, y = tip[1] + Math.sin(a) * r * 0.5 + i * 0.6; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.restore();
    // drips off the prongs (idle) and spray off the head (swinging)
    if (fr() < dt * 14 * L) emit(4, tip[0] + fa(-5, 5), tip[1] + fa(0, 4), fa(-4, 4), 10, 380, 1.2, fr() < 0.5 ? '#70d8ff' : '#c8f6ff', 1, Math.min(H - 1, tip[1] + fa(60, 140)));
    if (fr() < dt * 8 * L) emit(4, mid[0], mid[1], fa(-3, 3), 6, 380, 1.2, '#70d8ff', 1, Math.min(H - 1, mid[1] + fa(60, 120)));
    if (swing) for (let r = 0; r < 2; r++) if (fr() < dt * 70 * L) { const an = fr() * TAU2, s = fa(30, 110); emit(4, tip[0], tip[1], Math.cos(an) * s, Math.sin(an) * s - 40, 300, 0.7, fr() < 0.5 ? '#90e8ff' : '#ffffff', fr() < 0.3 ? 2 : 1, Math.min(H - 1, tip[1] + fa(40, 120))); if (fr() < 0.35) emit(6, tip[0] + fa(-6, 6), tip[1] + fa(-6, 6), fa(-10, 10), fa(-10, 5), 0, 0.5, '#80e0ff', fa(3, 6)); }
  }
  function hookWpn() {
    if (typeof window.wpnFX !== 'function' || window.wpnFX._m22w) return;
    const _w = window.wpnFX;
    const w = function (ctx, name, kind, X, Y, R, S, VFY_, t) { const r = _w.apply(this, arguments); try { if (tridentOn()) { const t0 = performance.now(); clock(); triFX(ctx, X, Y, R, S, t); M.ms += performance.now() - t0; } } catch (e) { err('tri', e); } return r; };
    w._m22w = 1; window.wpnFX = w; try { wpnFX = w; } catch (e) { } wHooked = w;
  }
  // world splash on every normal trident hit (and green smoke for censer-lit foes)
  if (typeof damageEnemy === 'function') {
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const r = _de.apply(this, arguments);
      try {
        if (o && o.src === 'sword' && !o.m22c && tridentOn() && e) {
          const z = e.z + e.h * 0.6, n = low() ? 4 : 8;
          for (let i = 0; i < n; i++) addP({ k: 'spark', x: e.x + fa(-0.2, 0.2), y: e.y + fa(-0.2, 0.2), z, vx: fa(-2.5, 2.5), vy: fa(-2.5, 2.5), vz: fa(0.5, 3.5), size: 0.035, col: RGB(140, 225, 255), life: fa(0.35, 0.7) });
          if (!low()) for (let i = 0; i < 2; i++) addP({ k: 'mote', x: e.x, y: e.y, z: z + 0.1, vx: fa(-0.5, 0.5), vy: fa(-0.5, 0.5), vz: fa(0.1, 0.5), size: 0.09, col: RGB(150, 230, 255), life: 0.5 });
          if (window.M11 && M11.fx && fr() < 0.6) M11.fx({ k: 'ring', x: e.x, y: e.y, z: floorAt(e.x, e.y) + 0.06, sz: 1.6, col: [110, 220, 255], life: 0.35 });
        }
      } catch (er) { err('de', er); }
      return r;
    };
  }
  // ---------- per-frame: hook drawVMP to tick + draw the pooled screen particles ----------
  if (typeof drawVMP === 'function') {
    const _dv = drawVMP;
    drawVMP = function (ctx, rdt) { const r = _dv.apply(this, arguments); try { flushCord(ctx); frameId++; hookWpn(); hookWFX(); const t0 = performance.now(); drawSP(ctx, Math.min(0.05, rdt || 0.016)); M.ms = M.ms * 0.9 + (performance.now() - t0) * 0.1; } catch (e) { err('vmp', e); } return r; };
  }
  // ---------- censer pyres burn green with smoke ----------
  if (typeof collectSprites === 'function') {
    const _cs = collectSprites; let smokeT = 0;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        const L = window.M20 && M20.pyres; if (L && L.length) {
          smokeT -= 0.016;
          for (let i = 0; i < L.length; i++) { const p = L[i], k = Math.max(0, 1 - p.t / 2.5), z = floorAt(p.x, p.y);
            const rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang);
            for (let j = 0; j < 3; j++) { const f = ((G.t * 12 + j * 1.7 + i) | 0) % 4, o = (j - 1) * 0.28; S.push({ tex: 'gflame' + f, x: p.x + rx * o, y: p.y + ry * o, z, w: (0.34 - Math.abs(j - 1) * 0.08) * (0.5 + 0.5 * k), h: (j === 1 ? 0.75 : 0.5) * (0.4 + 0.6 * k) * (1 + 0.1 * Math.sin(G.t * 13 + j)), lit: false, glow: 0.4, shadow: false }); }
            if (smokeT <= 0 && !low() && typeof addP === 'function') addP({ k: 'smoke', x: p.x + fa(-0.2, 0.2), y: p.y + fa(-0.2, 0.2), z: z + 0.5, vx: 0, vy: 0, vz: 0.6, size: 0.22, col: RGB(70, 95, 75), life: 1.2 });
            if (fr() < 0.25 && typeof addP === 'function') addP({ k: 'ember', x: p.x + fa(-0.4, 0.4), y: p.y + fa(-0.4, 0.4), z: z + 0.2, vx: 0, vy: 0, vz: fa(0.6, 1.4), size: 0.04, col: RGB(110, 255, 130), life: 0.7 });
          }
          if (smokeT <= 0) smokeT = 0.12;
        }
      } catch (e) { err('pyre', e); }
      return S;
    }; try { if (!/[?&]fndV3(mk)?=0(&|$)/.test(location.search)) for (const k in _cs) if (!(k in collectSprites)) collectSprites[k] = _cs[k]; } catch (e) { }   // fndV3: keep earlier hook markers (_m21i/_m21g race)
  }
})();
