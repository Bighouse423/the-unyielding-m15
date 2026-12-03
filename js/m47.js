'use strict';
// ===== m47 (NEW-67, t426u/t427u/t428u): the rapier gets fancier, and the specials get a congruence pass =====
// 1) RAPIER LOOK (?m47rapier=0 -> old look): a gilded swept-hilt colichemarde built at runtime from the original vm_sword_rapier
//    (same 88x244 canvas, pivot and grip, so the locked hand pose fits unchanged; the original image is never edited). It covers only
//    the plain rapier: the trident borrows the rapier view, but m20p swaps its own art in every frame, so it is unaffected.
// 2) RAPIER SPECIAL (?m47rapier=0 -> old BLOOD NEEDLE): BLOOD NEEDLE -> SANGUINE WALTZ. Teleport-slash: you blink THROUGH up to
//    5 foes in sequence (nearest-next, 7 tiles, line of sight, 0.11 s per blink), with each blink a piercing slash: 18 to the target and to
//    any foe on the blink path. A lone foe is struck twice (through, then back). Brief invulnerability while blinking, +2 HP per slash
//    (max 8, old needle healed up to 6). Cooldown-only cost like every special: 4.5 s (old 2.5 s).
//      old BLOOD NEEDLE: 22 to each foe on a line, cd 2.5           -> 8.8 per foe per second of cooldown
//      new SANGUINE WALTZ: 18 per foe (36 on a lone foe), cd 4.5    -> 4.0 per foe/s in a crowd (up to 5 foes = 90 total), 8.0/s single target
//    The landing spot is checked (open floor, no big drop, no lava, line of sight); otherwise you strike from where you stand.
// 3) CONGRUENCE (?m47cong=0): every weapon's special (swords + whips) now gives the same small "special ready" ring pulse and a soft
//    tick when its cooldown ends. Before this, only the hold-to-charge chime existed, so long-cooldown specials (Mjolnir, Reaping Moon,
//    Net, Censer) gave no cue. Visual/sound only. Balance findings are proposals in reports/m47/REPORT.md.
// ?m47=0 turns all of m47 off.
(function () {
// ---- art builder (reports/m47/art/rapier47.js) ----
// m47 fancy rapier, built at runtime from the original vm_sword_rapier (88x244, same pivot/grip so the locked hand pose fits unchanged)
window.buildRapier47 = function (src) {
  const W = src.width, H = src.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.drawImage(src, 0, 0); const id = x.getImageData(0, 0, W, H), d = id.data;
  const at = (X, Y) => (Y * W + X) * 4, A = (X, Y) => (X < 0 || Y < 0 || X >= W || Y >= H) ? 0 : d[at(X, Y) + 3];
  const put = (X, Y, r, g, b, a = 255) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = at(X, Y); d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a; };
  const orig = new Uint8ClampedArray(d);
  const oA = (X, Y) => (X < 0 || Y < 0 || X >= W || Y >= H) ? 0 : orig[at(X, Y) + 3];
  const OUT = [10, 2, 18];
  // 1) hilt (guard, grip wire, pommel): silver/white -> gilded gold ramp; rubies brighter; dark outline kept
  for (let Y = 138; Y < H; Y++) for (let X = 0; X < W; X++) {
    const i = at(X, Y); if (orig[i + 3] < 10) continue; const r = orig[i], g = orig[i + 1], b = orig[i + 2];
    const L = (r * 0.3 + g * 0.59 + b * 0.11) / 255, sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (r > 150 && g < 90 && b < 110) { put(X, Y, 255, Math.min(255, g + 20), Math.min(255, b + 40)); continue; } // ruby / red wrap
    if (L < 0.12) continue; // outline
    if (sat < 60) { if (L > 0.88) put(X, Y, 255, 244, 190); else if (L > 0.7) put(X, Y, 246, 204, 92); else if (L > 0.45) put(X, Y, 214, 158, 48); else put(X, Y, 140, 92, 26); }
  }
  // 2) blade: re-forged colichemarde profile (wide forte near the guard, needle point), steel with a glowing crimson fuller + gilt runes
  const cx = 44;
  const hw = Y => Y < 6 ? 0.6 : Y < 100 ? 0.9 + (Y - 6) / 94 * 1.9 : Y < 108 ? 2.8 + (Y - 100) / 8 * 1.3 : 4.1;
  for (let Y = 3; Y <= 139; Y++) for (let X = 36; X <= 52; X++) put(X, Y, 0, 0, 0, 0);
  for (let Y = 3; Y <= 139; Y++) {
    const h = hw(Y), L = Math.round(cx - h), R = Math.round(cx + h);
    for (let X = L - 1; X <= R + 1; X++) {
      if (X === L - 1 || X === R + 1) { put(X, Y, ...OUT); continue; }
      const u = (X - L) / Math.max(1, R - L);
      let r = 150 + u * 90, g = 158 + u * 86, b = 196 + u * 59;
      if (X === R) { r = 255; g = 255; b = 255; }
      if (X === L) { r = 96; g = 92; b = 130; }
      put(X, Y, r | 0, g | 0, b | 0);
    }
    if (Y > 18 && Y < 137) { // fuller: crimson channel with a hot core
      put(cx, Y, 230, 30, 70); if (h > 2.2) { put(cx - 1, Y, 150, 20, 50); }
      if (Y % 9 === 0) put(cx, Y, 255, 150, 170);
    }
    if (Y > 104 && Y < 137 && Y % 7 === 2) { put(cx - 3, Y, 246, 204, 92); put(cx + 3, Y, 246, 204, 92); put(cx - 2, Y + 1, 214, 158, 48); put(cx + 2, Y + 1, 214, 158, 48); }
  }
  for (let Y = 0; Y < 3; Y++) for (let X = 40; X <= 48; X++) put(X, Y, 0, 0, 0, 0);
  put(cx, 2, ...OUT); put(cx, 3, 255, 255, 255);
  // 3) swept-hilt rings (behind the original guard/grip pixels only) + quillon-tip rubies
  const ringPx = (ox, oy, rx, ry, a0, a1, th) => { for (let t = a0; t <= a1; t += 0.01) { const X = Math.round(ox + Math.cos(t) * rx), Y = Math.round(oy + Math.sin(t) * ry); for (let k = 0; k < th; k++) { const yy = Y + k; if (oA(X, yy) > 10) continue; put(X, yy, k === 0 ? 255 : 214, k === 0 ? 236 : 158, k === 0 ? 170 : 48); } } };
  const ringOut = (ox, oy, rx, ry, a0, a1) => { for (let t = a0; t <= a1; t += 0.008) { for (const s of [-1, 2]) { const X = Math.round(ox + Math.cos(t) * rx), Y = Math.round(oy + Math.sin(t) * ry) + s; if (oA(X, Y) > 10 || A(X, Y) > 10) continue; put(X, Y, ...OUT); } } };
  for (const [ox, oy, rx, ry] of [[44, 168, 21, 15], [44, 165, 13, 9]]) { ringOut(ox, oy, rx, ry, 0.15, Math.PI - 0.15); ringPx(ox, oy, rx, ry, 0.15, Math.PI - 0.15, 2); }
  const gem = (X, Y) => { for (let a = -2; a <= 2; a++) for (let b2 = -2; b2 <= 2; b2++) { const q = Math.abs(a) + Math.abs(b2); if (q > 2) continue; put(X + a, Y + b2, q === 2 ? OUT[0] : 210, q === 2 ? OUT[1] : 20, q === 2 ? OUT[2] : 60); } put(X - 1, Y - 1, 255, 200, 210); put(X, Y, 255, 60, 100); };
  gem(4, 144); gem(83, 144);
  x.putImageData(id, 0, 0);
  // glow: soft crimson-gold halo from the new silhouette (lighter-blended by the game like every *_glow)
  const g = document.createElement('canvas'); g.width = W; g.height = H; const gx = g.getContext('2d');
  gx.filter = 'blur(3px)'; gx.drawImage(c, 0, 0); gx.filter = 'none'; gx.globalCompositeOperation = 'source-in';
  const gr = gx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,60,110,0.9)'); gr.addColorStop(0.55, 'rgba(255,40,80,0.85)'); gr.addColorStop(0.62, 'rgba(255,200,90,0.8)'); gr.addColorStop(1, 'rgba(255,170,60,0.6)');
  gx.fillStyle = gr; gx.fillRect(0, 0, W, H);
  return { main: c, glow: g };
};
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = z('m47'), RAP = !ALL && !z('m47rapier'), CONG = !ALL && !z('m47cong');
  const M = window.M47 = { on: !ALL, rapier: RAP, cong: CONG, n: { waltz: 0, blinks: 0, hits: 0, kills: 0, heal: 0, ready: 0, noMove: 0 }, err: [], hooked: {}, art: false };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (ALL) return;
  const C = M.CFG = { nm: 'SANGUINE WALTZ', cd: 4.5, dmg: 18, max: 5, range: 7, hop: 0.11, delay: 0.22, bossK: 0.6, heal: 2, healMax: 8, pathW: 0.6 };
  const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  const alive = e => e && e.alive && !e.hidden;
  const swMul = () => ((P.mods && P.mods.sword) || 1) * (P.hasEdge ? 1.4 : 1);
  const isRapier = () => P && P.wpn && P.wpn.sword === 'rapier' && !(P.mods && P.mods.m20trident);
  // ================= 1) look =================
  function buildArt() {
    if (M.art || !RAP || typeof Engine === 'undefined' || typeof SWSPR === 'undefined') return M.art;
    const src = Engine.imgs.vm_sword_rapier; if (!src || !(src.width > 8) || (src.complete === false)) return false;
    const o = window.buildRapier47(src);
    const tex = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) }; };
    // sheen mask (gfx.js wpnFX uses <name>_sheen): the new blade silhouette in white
    const sh = document.createElement('canvas'); sh.width = o.main.width; sh.height = o.main.height; const sx = sh.getContext('2d');
    sx.drawImage(o.main, 0, 0, o.main.width, 140, 0, 0, o.main.width, 140); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fff'; sx.fillRect(0, 0, sh.width, sh.height);
    for (const [n, c] of [['vm_m47rapier', o.main], ['vm_m47rapier_glow', o.glow], ['vm_m47rapier_sheen', sh]]) { Engine.imgs[n] = c; Engine.tex[n] = tex(c); }
    M.oldSpr = SWSPR.rapier ? SWSPR.rapier.slice() : null; M.oldTrail = (typeof SWTRAIL !== 'undefined' && SWTRAIL.rapier) ? SWTRAIL.rapier.slice() : null;
    SWSPR.rapier = ['vm_m47rapier', 'vm_m47rapier_glow'];
    if (typeof SWTRAIL !== 'undefined') SWTRAIL.rapier = ['#ff2050', '#ffe6a8'];
    M.art = true; return true;
  }
  // ================= 2) special =================
  let act = null; const fxs = [], ghosts = [];
  function applySW() {
    const S = window.M22C && M22C.SW && M22C.SW.rapier; if (!S) return false; if (S.m47) return true;
    M.old = { nm: S.nm, cd: S.cd }; Object.assign(S, { nm: C.nm, cd: C.cd, m47: 1 }); M.hooked.sw = true; return true;
  }
  function okSpot(x, y, fromX, fromY) {
    const c = cellAt(x, y); if (c < 0 || SOLID[c]) return false;
    for (const [ox, oy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { const q = cellAt(x + ox, y + oy); if (q < 0 || SOLID[q]) return false; }
    const fz = floorAt(x, y); if (fz > P.z + 0.6 || fz < P.z - 1.2) return false;
    if (typeof FT !== 'undefined' && FT[c] === 3 && typeof FH !== 'undefined' && FH[c] < 0) return false;   // lava channel
    if (typeof losTo === 'function' && !losTo(fromX, fromY, x, y)) return false;
    return true;
  }
  function pickTargets() {
    const out = [], used = new Set(); let x = P.x, y = P.y;
    for (let i = 0; i < C.max; i++) {
      let b = null, bd = i === 0 ? C.range : C.range * 0.8;
      for (const e of G.enemies) { if (!alive(e) || used.has(e)) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd && (typeof losTo !== 'function' || losTo(x, y, e.x, e.y))) { bd = d; b = e; } }
      if (!b) break; used.add(b); out.push(b); x = b.x; y = b.y;
    }
    return out;
  }
  // called from m22c launch('rapier') (one guarded line there); return true = handled
  M.waltz = function () {
    try {
      if (!RAP || !isRapier()) return false;
      const T = pickTargets(); if (!T.length) return false;   // nobody in reach -> the old needle (never a wasted cooldown)
      if (T.length === 1) T.push(T[0]);                        // lone foe: through, then back
      act = { T, i: 0, t: C.hop - C.delay, healed: 0, hitN: new Map() }; M.n.waltz++; return true;   // first blink after the charged thrust (0.18 s) resolves where you stand
    } catch (e) { fail('waltz', e); act = null; return false; }
  };
  function strike(e, dx, dy, mul) {
    const n = act.hitN.get(e) || 0; if (n >= 2) return; act.hitN.set(e, n + 1);
    const boss = !!(e.d && e.d.boss), hp0 = e.hp;
    damageEnemy(e, C.dmg * mul * (boss ? C.bossK : 1), { dx, dy, dz: 0.2, kb: 1.2, heavy: false, src: 'sword', col: '#ff3060', m22c: 1, m47: 1 });
    M.n.hits++; if (hp0 > 0 && !e.alive) M.n.kills++;
    if (act.healed < C.healMax) { const mx = P.maxhp || P.maxHp; if (mx > 0 && P.hp > 0 && P.hp < mx) { const h = Math.min(C.heal, C.healMax - act.healed, mx - P.hp); P.hp += h; act.healed += h; M.n.heal += h; } }
    for (let i = 0; i < 6; i++) addP({ k: 'spark', x: e.x, y: e.y, z: e.z + R(0.4, 0.9) * (e.h || 1), vx: dx * R(1, 4) + R(-1.5, 1.5), vy: dy * R(1, 4) + R(-1.5, 1.5), vz: R(0, 2.4), size: 0.04, col: i % 3 ? RGB(255, 40, 70) : RGB(255, 220, 160), life: R(0.3, 0.6) });
  }
  function blink() {
    const e = act.T[act.i]; act.i++; act.t = 0;
    if (!alive(e)) return;
    const x0 = P.x, y0 = P.y; let dx = e.x - x0, dy = e.y - y0; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const rr = (e.r || 0.4) + 0.55; let tx = e.x + dx * rr, ty = e.y + dy * rr;                     // land BEHIND the foe (pierce through)
    if (!okSpot(tx, ty, x0, y0)) { tx = e.x - dx * rr; ty = e.y - dy * rr; if (!okSpot(tx, ty, x0, y0)) { tx = x0; ty = y0; M.n.noMove++; } }
    const mul = swMul();
    // pierce: everyone on the blink path, the target always
    const sx = tx - x0, sy = ty - y0, L = Math.hypot(sx, sy);
    if (L > 0.05) for (const o of G.enemies) { if (!alive(o) || o === e) continue; const rx = o.x - x0, ry = o.y - y0, al = (rx * sx + ry * sy) / L; if (al < 0 || al > L) continue; if (Math.abs(-rx * sy + ry * sx) / L > C.pathW + (o.r || 0.4)) continue; strike(o, dx, dy, mul); }
    strike(e, dx, dy, mul);
    ghosts.push({ x: x0, y: y0, z: P.z, t: 0, life: 0.45 });
    if (L > 0.05) { P.x = tx; P.y = ty; P.z = floorAt(tx, ty); P.vx = 0; P.vy = 0; P.vz = 0; }
    P.ang = Math.atan2(e.y - P.y, e.x - P.x);   // face the foe just cut (the next blink re-aims)
    P.iframes = Math.max(P.iframes || 0, C.hop + 0.3);
    fxs.push({ x0, y0, x1: P.x, y1: P.y, z: P.z + 0.55, t: 0, life: 0.4, s: (M.n.blinks & 1) ? 1 : -1, flash: 0.12 });
    M.n.blinks++;
    if (window.M11 && M11.light) M11.light(e.x, e.y, 3, [1, 0.25, 0.35], 1.3, 0.15);
    G.shake = Math.max(G.shake || 0, 3);
    snd2('c2_needle', 0.55, 'swing'); whoosh();
  }
  function step(dt) {
    if (act) {
      if (G.state !== 'play' || !P || P.hp <= 0) act = null;
      else { act.t += dt; if (act.t >= C.hop) { if (act.i < act.T.length) blink(); else { snd2('c2_blood_burst', 0.5, 'hit'); act = null; } } }
    }
    for (let i = fxs.length - 1; i >= 0; i--) { fxs[i].t += dt; if (fxs[i].t > fxs[i].life) fxs.splice(i, 1); }
    for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].t += dt; if (ghosts[i].t > ghosts[i].life) ghosts.splice(i, 1); }
  }
  function snd2(n, v, fb) { try { if (!(SFX.ev && SFX.ev(n, v))) SFX.play(fb, v); } catch (e) { } }
  function whoosh() {   // short synthesized blink: high noise sweep on the SFX bus
    try {
      const c = SFX.ctx; if (!c || SFX.muted || !SFX.noise) return; const out = SFX.sfxBus || SFX.master; if (!out) return;
      const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.noise;
      f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.1);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.14);
    } catch (e) { fail('whoosh', e); }
  }
  // drawing: blink streaks (world ribbon), screen slash arcs + a light crimson flash (2D overlay pass); afterimages (sprites)
  function drawFX(ctx, cam) {
    if (!fxs.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const f of fxs) {
      const k = 1 - f.t / f.life;
      // world streak from where you were to where you landed
      const pts = []; for (let u = 0; u <= 1.001; u += 0.25) { const q = project(cam, f.x0 + (f.x1 - f.x0) * u, f.y0 + (f.y1 - f.y0) * u, f.z); if (q) pts.push(q); }
      if (pts.length > 1) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); for (const [w, col, a] of [[10, '#ff1040', 0.35], [4, '#ff7090', 0.7], [1.5, '#fff0f4', 0.9]]) { ctx.globalAlpha = a * k; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); } }
      // screen slash arc (alternating diagonals), fast
      if (f.t < 0.2) {
        const a = 1 - f.t / 0.2, s = f.s, cx = W / 2, cy = H / 2, rr = Math.min(W, H) * 0.42;
        ctx.beginPath(); ctx.arc(cx - s * rr * 0.25, cy + rr * 0.15, rr, s > 0 ? -2.4 : -0.74 - 0.3, s > 0 ? -2.4 + 1.3 : -0.74 + 1.0 - 0.3);
        for (const [w, col, al] of [[14, '#ff2050', 0.3], [5, '#ff90a8', 0.65], [2, '#ffffff', 0.95]]) { ctx.globalAlpha = al * a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
      }
      if (f.t < f.flash) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.14 * (1 - f.t / f.flash); ctx.fillStyle = '#ff2040'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'; }
    }
    ctx.restore();
  }
  function sprites(S) {
    for (const g of ghosts) { const a = 1 - g.t / g.life; S.push({ tex: 'glow_w', x: g.x, y: g.y, z: g.z + 0.55, w: 0.55, h: 1.3, add: true, alpha: 0.5 * a, lit: false, shadow: false, tint: [255, 50, 90, 1] }); }
    for (const f of fxs) { const a = 1 - f.t / f.life; for (let u = 0.25; u < 1; u += 0.25) S.push({ tex: 'glow_w', x: f.x0 + (f.x1 - f.x0) * u, y: f.y0 + (f.y1 - f.y0) * u, z: f.z - 0.1, w: 0.4, h: 0.4, add: true, alpha: 0.4 * a, lit: false, shadow: false, tint: [255, 80, 110, 1] }); }
  }
  // ================= 3) congruence: cooldown-ready pulse for every special =================
  let lastCd = 0, lastWcd = 0; const pulses = [];
  function cong(dt) {
    const C2 = window.M22C; if (!C2 || !C2.on) return;
    const cd = C2.cd || 0, wcd = C2.wcd || 0;
    if (lastCd > 0 && cd <= 0 && G.state === 'play') { const S = C2.SW[C2.wkey()] || C2.SW.base; pulses.push({ t: 0, col: S.col, r: 11, x: 0 }); M.n.ready++; snd2('c2_ready', 0.28, 'glint'); }
    if (lastWcd > 0 && wcd <= 0 && G.state === 'play' && P.off === 'whip') { const S = C2.WH[C2.whkey()] || C2.WH.base; pulses.push({ t: 0, col: S.col, r: 6, x: -26 }); M.n.ready++; }
    lastCd = cd; lastWcd = wcd;
    for (let i = pulses.length - 1; i >= 0; i--) { pulses[i].t += dt; if (pulses[i].t > 0.45) pulses.splice(i, 1); }
  }
  function congDraw(ctx) {
    if (!pulses.length || G.state !== 'play') return false; ctx.save();
    for (const p of pulses) { const k = p.t / 0.45; ctx.globalAlpha = 0.85 * (1 - k); ctx.strokeStyle = p.col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(W / 2 + p.x, H / 2 + 14, p.r + k * 7, 0, TAU); ctx.stroke(); }
    ctx.restore(); return true;
  }
  // ================= hooks =================
  function hook() {
    if (typeof update !== 'function' || typeof collectSprites !== 'function' || typeof drawSlashes !== 'function') return false;
    if (RAP && !applySW()) return false;
    const cp = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; };
    const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { if (RAP) { if (!M.art) buildArt(); step(dt); } if (CONG) cong(dt); } catch (e) { fail('step', e); } return r; }; cp(_u, update);
    if (RAP) {
      const _c = collectSprites; collectSprites = function (cam) { const S = _c.apply(this, arguments); try { if (Array.isArray(S)) sprites(S); } catch (e) { fail('spr', e); } return S; }; cp(_c, collectSprites);
      const _d = drawSlashes; drawSlashes = function (ctx, cam) { const r = _d.apply(this, arguments); try { drawFX(ctx, cam); } catch (e) { fail('draw', e); } return r; }; cp(_d, drawSlashes);
      M.hooked.spr = M.hooked.draw = true;
    }
    if (CONG) { window.M8DRAW = window.M8DRAW || []; M8DRAW.push(function (ctx) { try { return congDraw(ctx); } catch (e) { fail('cong', e); return false; } }); M.hooked.cong = true; }
    M.hooked.update = true; return true;
  }
  M.active = () => !!act; M.fx = () => fxs.length;
  M.buildArt = buildArt;
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 100) clearInterval(iv); }, 100); }
})();
