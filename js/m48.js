'use strict';
// ===== m48 (t430u "change the great sword out with the holy great sword. make it look cooler and its special will be like 3 quick arc
// blasts that destroy everything in its path") =====
// BLOOD-GROOVE GREATSWORD -> HOLY GREATSWORD. Same item id ('greatsword'), rack, price (Rack 3, 3200) and unlock rules, so every existing
// unlock/ownership carries over untouched (saves are not touched at all).
//  - Look: gold hilt, ivory grip, sapphire, radiant gold fuller, gold-white glow + an ivory-gold icon, built at runtime from the
//    original vm_sword_great / ic_greatsword (same canvas, pivot, grip -> the locked hand pose fits unchanged; originals never edited).
//  - Special BLOOD CROSS -> HALLOWED ARCS: 3 quick golden arc blasts (0.14 s apart, each follows your aim) that fly 9 tiles to a wall,
//    PIERCE and hit everything in their path (2.5 tiles wide) and turn enemy projectiles they pass back on their owners.
//      old BLOOD CROSS:   2 crossing beams x 22, cooldown 4 s -> 44 on a foe both blades hit = 11 per foe per cooldown-second (outlier)
//      new HALLOWED ARCS: 3 arcs x 12,         cooldown 4 s -> 36 per foe in the path             =  9.0 per foe per cooldown-second
//    (others: Ember 9.5, Ruby Lance 9.7, Mjolnir 9.0, Tidecaller 9.0 -> top group, no longer above it). Sword mods + the 0.6 boss
//    factor apply exactly like m22c's hurt(). Swings, heavy strikes and the heavy-strike wave are unchanged.
// Kill switch: ?m48holy=0 (or ?m48=0) -> the old name, look, icon and BLOOD CROSS exactly.
// ---- art builder (reports/m48/art/holy48.js) ----
// m48 Holy Greatsword art, built at runtime from the original vm_sword_great (88x244) / ic_greatsword (66x101): same canvas, pivot, grip
// (locked hand pose fits unchanged); originals never edited. Blood-red -> radiant gold, steel -> bright silver, leather -> ivory wrap,
// amethyst -> sapphire, emerald -> sunstone; gold-white glow.
window.buildHoly48 = function (src, icon) {
  function recolor(im, bladeY, isIcon) {
    const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.drawImage(im, 0, 0); const id = x.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue; const r = d[i], g = d[i + 1], b = d[i + 2], y = ((i / 4) / W) | 0;
      const L = r * 0.3 + g * 0.59 + b * 0.11, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      let o = null;
      if (!isIcon && y >= bladeY && r > 120 && g > 70 && b < 60 && r > g && g > b) {   // leather wrap -> ivory
        const t = (L - 80) / 100; o = [Math.min(255, 205 + 45 * t), Math.min(255, 198 + 45 * t), Math.min(255, 180 + 45 * t)];
      } else if (!isIcon && y >= 172 && y < 206 && r > g + 50 && r > b + 40) {   // grip wrap -> royal blue
        o = r < 100 ? [26, 40, 110] : r < 140 ? [48, 78, 180] : [90, 130, 235];
      } else if (r > g + 50 && r > b + 40) {                                   // blood red -> gold (fuller glows brighter)
        const t = Math.min(1, r / 200);
        o = y < bladeY ? [255, 200 + 40 * t, 90 + 60 * t] : (r < 90 ? [120, 82, 22] : r < 140 ? [190, 140, 42] : r < 190 ? [236, 190, 82] : [255, 234, 156]);
      } else if (b > r + 20 && b > g + 40 && mx > 70) {                 // amethyst -> sapphire
        const t = mx / 255; o = [40 + 60 * t, 110 + 110 * t, 255];
      } else if (g > r + 40 && g > b) {                                  // emerald -> sunstone
        const t = g / 255; o = [255, 170 + 80 * t, 60 + 120 * t];
      } else if (isIcon && L > 40 && mx - mn < 60) {                     // icon: dark iron -> ivory/gold ramp
        const t = Math.min(1, (L - 40) / 120); o = [150 + 105 * t, 112 + 118 * t, 50 + 140 * t];
      } else if (!isIcon && y < bladeY && L > 85 && mx - mn < 40) {     // blade steel -> bright warm silver
        o = [Math.min(255, r + 22), Math.min(255, g + 18), Math.min(255, b + 4)];
      }
      if (o) { d[i] = o[0] | 0; d[i + 1] = o[1] | 0; d[i + 2] = o[2] | 0; }
    }
    x.putImageData(id, 0, 0); return c;
  }
  const main = recolor(src, 140, false);
  const glow = document.createElement('canvas'); glow.width = src.width; glow.height = src.height; const gx = glow.getContext('2d');
  gx.filter = 'blur(3px)'; gx.drawImage(main, 0, 0); gx.filter = 'none'; gx.globalCompositeOperation = 'source-in';
  const gr = gx.createLinearGradient(0, 0, 0, src.height); gr.addColorStop(0, 'rgba(255,232,150,0.7)'); gr.addColorStop(0.55, 'rgba(255,205,90,0.6)'); gr.addColorStop(1, 'rgba(255,180,60,0.45)');
  gx.fillStyle = gr; gx.fillRect(0, 0, src.width, src.height);
  return { main, glow, icon: icon ? recolor(icon, 0, true) : null };
};
(function () {
  const Q = location.search || '';
  const off = /[?&]m48holy=0(&|$)/.test(Q) || /[?&]m48=0(&|$)/.test(Q);
  const M = window.M48 = { on: !off, holy: !off, n: { fire: 0, arcs: 0, hits: 0, kills: 0, reflect: 0 }, err: [], hooked: {}, art: false, names: false };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (off) return;
  const C = M.CFG = { nm: 'HALLOWED ARCS', name: 'HOLY GREATSWORD', n: 3, gap: 0.14, dmg: 12, sp: 15, range: 9, hw: 1.25, cd: 4, bossK: 0.6, rgb: [255, 226, 140] };
  const R = (a, b) => a + Math.random() * (b - a);
  const alive = e => e && e.alive && !e.hidden;
  const swMul = () => ((P.mods && P.mods.sword) || 1) * (P.hasEdge ? 1.4 : 1);
  // ---------- names / table ----------
  function applySW() {
    const S = window.M22C && M22C.SW && M22C.SW.great; if (!S) return false; if (S.m48) return true;
    M.old = { nm: S.nm, cd: S.cd, col: S.col }; Object.assign(S, { nm: C.nm, cd: C.cd, col: '#ffe28a', rgb: C.rgb.slice(), m48: 1 }); M.hooked.sw = true; return true;
  }
  function applyNames() {
    if (M.names) return true; let ok = false;
    try {
      if (typeof UPG !== 'undefined') { const u = UPG.find(q => q.id === 'greatsword'); if (u) { M.oldName = u.name; u.name = C.name; u.desc = '+85% damage, 32% slower. Heavy strikes hurl a crimson BLOOD WAVE down the line (34 dmg). Charged special: HALLOWED ARCS - 3 piercing golden arc blasts.'; if (M.art) u.icon = 'ic_m48holy'; ok = true; } }
      if (window.M45 && M45.WSTATS && M45.WSTATS.greatsword) M45.WSTATS.greatsword.n = C.name;
      if (typeof ALTAR !== 'undefined' && ALTAR.items) { const it = ALTAR.items.find(q => q.id === 'ld_great'); if (it) { it.name = 'START: ' + C.name; if (M.art) it.icon = 'ic_m48holy'; } }
    } catch (e) { fail('names', e); }
    if (ok && M.art) M.names = true; return ok;
  }
  // ---------- look ----------
  function buildArt() {
    if (M.art || typeof Engine === 'undefined' || typeof SWSPR === 'undefined') return M.art;
    const src = Engine.imgs.vm_sword_great, ic = Engine.imgs.ic_greatsword; if (!src || !(src.width > 8) || src.complete === false) return false;
    const o = window.buildHoly48(src, ic && ic.width > 4 && ic.complete !== false ? ic : null);
    const tex = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) }; };
    for (const [n, c] of [['vm_m48holy', o.main], ['vm_m48holy_glow', o.glow]].concat(o.icon ? [['ic_m48holy', o.icon]] : [])) { Engine.imgs[n] = c; Engine.tex[n] = tex(c); }
    if (Engine.imgs.vm_sword_great_sheen) { Engine.imgs.vm_m48holy_sheen = Engine.imgs.vm_sword_great_sheen; if (Engine.tex.vm_sword_great_sheen) Engine.tex.vm_m48holy_sheen = Engine.tex.vm_sword_great_sheen; }
    M.oldSpr = SWSPR.great ? SWSPR.great.slice() : null;
    SWSPR.great = ['vm_m48holy', 'vm_m48holy_glow'];
    if (typeof SWTRAIL !== 'undefined') SWTRAIL.great = ['#ffc840', '#fffbe0'];
    M.art = true; M.names = false; applyNames(); return true;
  }
  // ---------- special ----------
  const queue = [], arcs = [];
  M.fire = function () {
    try { if (!M.holy) return false; for (let i = 0; i < C.n; i++) queue.push({ t: i * C.gap, k: i }); M.n.fire++; return true; } catch (e) { fail('fire', e); return false; }
  };
  function spawn(k) {
    const dx = Math.cos(P.ang), dy = Math.sin(P.ang);
    arcs.push({ x: P.x + dx * 0.5, y: P.y + dy * 0.5, z: P.z + 0.38, dx, dy, d: 0, t: 0, hit: new Set(), tilt: k === 1 ? -0.4 : k === 2 ? 0.12 : 0.4, dead: false, fade: 0 });
    M.n.arcs++;
    if (k > 0) snd2('c2_beam', 0.55, 'swingH'); shimmer(k);
    if (window.M11 && M11.light) M11.light(P.x + dx, P.y + dy, 4, [1, 0.9, 0.55], 1.4, 0.2);
    G.shake = Math.max(G.shake || 0, 3);
  }
  function wallAt(x, y) { const c = cellAt(x, y); return c < 0 || SOLID[c]; }
  function stepArc(a, dt) {
    if (a.dead) { a.fade += dt; return; }
    const st = C.sp * dt, x0 = a.x, y0 = a.y; a.x += a.dx * st; a.y += a.dy * st; a.d += st; a.t += dt;
    if (wallAt(a.x, a.y) || a.d >= C.range) { a.dead = true; for (let i = 0; i < 8; i++) addP({ k: 'spark', x: a.x - a.dx * 0.2, y: a.y - a.dy * 0.2, z: a.z + R(-0.3, 0.3), vx: R(-2.5, 2.5), vy: R(-2.5, 2.5), vz: R(0, 2.5), size: 0.04, col: RGB(255, R(200, 245) | 0, 140), life: R(0.25, 0.5) }); }
    const mul = swMul();
    for (const e of G.enemies) {
      if (!alive(e) || a.hit.has(e)) continue;
      const rx = e.x - x0, ry = e.y - y0, al = rx * a.dx + ry * a.dy; if (al < -0.4 || al > st + 0.4) continue;
      if (Math.abs(-rx * a.dy + ry * a.dx) > C.hw + (e.r || 0.4)) continue;
      a.hit.add(e); const boss = !!(e.d && e.d.boss), hp0 = e.hp;
      damageEnemy(e, C.dmg * mul * (boss ? C.bossK : 1), { dx: a.dx, dy: a.dy, dz: 0.2, kb: 1.4, heavy: false, src: 'sword', col: '#ffe08a', m22c: 1, m48: 1 });
      M.n.hits++; if (hp0 > 0 && !e.alive) M.n.kills++;
      for (let i = 0; i < 5; i++) addP({ k: 'spark', x: e.x, y: e.y, z: e.z + R(0.3, 0.9) * (e.h || 1), vx: a.dx * R(1, 4) + R(-1.5, 1.5), vy: a.dy * R(1, 4) + R(-1.5, 1.5), vz: R(0, 2.2), size: 0.04, col: i % 2 ? RGB(255, 236, 170) : RGB(255, 255, 255), life: R(0.3, 0.55) });
    }
    for (const q of G.projectiles || []) {   // turn enemy shots back (Blood Cross also reflected)
      if (q.reflected || q.dead) continue; const rx = q.x - a.x, ry = q.y - a.y; if (Math.abs(rx * a.dx + ry * a.dy) > 0.6 || Math.abs(-rx * a.dy + ry * a.dx) > C.hw) continue;
      q.reflected = true; q.vx = -q.vx; q.vy = -q.vy; q.vz = 0; q.life = 3; M.n.reflect++;
    }
  }
  function step(dt) {
    if (G.state !== 'play') { queue.length = 0; arcs.length = 0; return; }
    for (let i = queue.length - 1; i >= 0; i--) { queue[i].t -= dt; if (queue[i].t <= 0) { const k = queue[i].k; queue.splice(i, 1); spawn(k); } }
    for (let i = arcs.length - 1; i >= 0; i--) { stepArc(arcs[i], dt); if (arcs[i].dead && arcs[i].fade > 0.15) arcs.splice(i, 1); }
  }
  // ---------- sound ----------
  function snd2(n, v, fb) { try { if (!(SFX.ev && SFX.ev(n, v))) SFX.play(fb, v); } catch (e) { } }
  function shimmer(k) {   // a short bright choir-ish chord on the SFX bus, rising per arc
    try {
      const c = SFX.ctx; if (!c || SFX.muted) return; const out = SFX.sfxBus || SFX.master; if (!out) return;
      const t = c.currentTime, g = c.createGain(), base = [523.25, 587.33, 659.25][k] || 523.25;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      for (const m of [1, 1.5, 2, 3]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(base * m, t); o.detune.setValueAtTime(R(-6, 6), t); o.connect(g); o.start(t); o.stop(t + 0.4); }
      g.connect(out);
    } catch (e) { fail('shimmer', e); }
  }
  // ---------- drawing (2D overlay pass like m22c's crescents) + glow sprites ----------
  function drawArcs(ctx, cam) {
    if (!arcs.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const a of arcs) {
      const k = (a.dead ? Math.max(0, 1 - a.fade / 0.15) : Math.min(1, a.t / 0.04 + 0.3)) * Math.min(1, Math.max(0, (a.d - 0.6) / 0.8)); if (k <= 0) continue;   // fade in past 0.6 tiles (no screen-wide near-plane streak)
      const px = -a.dy, py = a.dx, pts = [];
      for (let u = -1; u <= 1.001; u += 0.2) { const b = (1 - u * u) * 0.45, q = project(cam, a.x + a.dx * b + px * u * C.hw, a.y + a.dy * b + py * u * C.hw, a.z + u * a.tilt); if (q) pts.push(q); }
      if (pts.length < 3) continue;
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      const sc = Math.max(0.5, Math.min(3, (pts[(pts.length / 2) | 0].s || 120) / 120));
      for (const [w, col, al] of [[14, 'rgba(255,190,70,1)', 0.3], [7, 'rgba(255,226,140,1)', 0.6], [3, 'rgba(255,250,225,1)', 0.95], [1.2, '#ffffff', 1]]) { ctx.globalAlpha = al * k; ctx.strokeStyle = col; ctx.lineWidth = w * sc; ctx.stroke(); }
    }
    ctx.restore();
  }
  function sprites(S) {
    if (!Engine.tex.glow_w) return;
    for (const a of arcs) { if (a.dead) continue; const px = -a.dy, py = a.dx; for (const u of [-0.7, 0, 0.7]) S.push({ tex: 'glow_w', x: a.x + px * u * C.hw, y: a.y + py * u * C.hw, z: a.z - 0.3, w: 0.9, h: 0.8, add: true, alpha: 0.4, lit: false, shadow: false, tint: [255, 220, 130, 1] }); }
  }
  // ---------- hooks ----------
  function hook() {
    if (typeof update !== 'function' || typeof collectSprites !== 'function' || typeof drawSlashes !== 'function') return false;
    if (!applySW()) return false;
    const cp = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; };
    const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { if (!M.art) buildArt(); if (!M.names) applyNames(); step(dt); } catch (e) { fail('step', e); } return r; }; cp(_u, update);
    const _c = collectSprites; collectSprites = function (cam) { const S = _c.apply(this, arguments); try { if (Array.isArray(S)) sprites(S); } catch (e) { fail('spr', e); } return S; }; cp(_c, collectSprites);
    const _d = drawSlashes; drawSlashes = function (ctx, cam) { const r = _d.apply(this, arguments); try { drawArcs(ctx, cam); } catch (e) { fail('draw', e); } return r; }; cp(_d, drawSlashes);
    M.hooked.update = M.hooked.spr = M.hooked.draw = true; applyNames(); return true;
  }
  M.active = () => arcs.length + queue.length; M.buildArt = buildArt;
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 100) clearInterval(iv); }, 100); }
})();
