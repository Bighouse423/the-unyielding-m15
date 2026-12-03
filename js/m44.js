'use strict';
// ===== m44 (t415u "you couldn't see them being thrown before") : the haunted-library tomes TELL you they are coming =====
// The m14b shelf hazard is unchanged (same damage, same 0.75 s wind-up, same speed, same 3 books per shelf, same range/LOS).
// Only what you SEE and HEAR changes:
//   1) WIND-UP: a real book shakes and slides out of the glowing shelf face, with a bigger green glow, for the whole 0.75 s.
//   2) IN FLIGHT: the thrown book is drawn as a flapping book (4 frames) with a green halo and a trail of loose pages.
//   3) SOUND: the wind-up cue is twice as loud (0.35 -> 0.7) plus a page-rustle (wing flutter).
//   4) HIT: a "TOME" damage label and a green hit-direction marker around the crosshair pointing at the shelf.
//   5) ROOM: the first time you step into a library room on a stage: "THE SHELVES HERE ARE HAUNTED" toast.
// Kill switch: ?m44tell=0 (exact m43 look and sound). No saves touched.
(function () {
  const Q = location.search || '';
  const M = window.M44 = { tell: !/[?&]m44tell=0(&|$)/.test(Q), n: { wind: 0, thrown: 0, hits: 0, blocks: 0, dodges: 0, toasts: 0 }, err: [], hooked: {} };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (!M.tell) return;
  // ---------- textures (procedural pixel art) ----------
  function reg(name, w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; draw(x);
    const d = x.getImageData(0, 0, w, h); Engine.tex[name] = { w, h, d: new Uint32Array(d.data.buffer) }; Engine.imgs[name] = c;
  }
  const R = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  function makeTex() {
    if (Engine.tex.m44book_c) return;
    // closed book, spine toward you: leather cover, gold bands, cream page block, glowing green clasp
    reg('m44book_c', 24, 16, x => {
      R(x, '#2a0d12', 1, 2, 22, 13); R(x, '#7a1f2b', 2, 2, 20, 12); R(x, '#9c2f3c', 2, 2, 20, 2);
      R(x, '#e8dcb8', 3, 13, 18, 2); R(x, '#c9b98e', 3, 14, 18, 1);
      R(x, '#d8a840', 5, 2, 2, 12); R(x, '#d8a840', 17, 2, 2, 12); R(x, '#f4d070', 5, 3, 1, 10); R(x, '#f4d070', 17, 3, 1, 10);
      R(x, '#8cffa0', 11, 6, 2, 4); R(x, '#e0ffe8', 11, 7, 1, 2);
    });
    // open, flapping book: 4 frames, covers going from spread wide to half closed
    const lift = [0, 2, 4, 2];
    for (let f = 0; f < 4; f++) reg('m44book_o' + f, 28, 18, x => {
      const L = lift[f];
      for (let i = 0; i < 12; i++) { const yy = 8 - Math.round((L * i) / 11); R(x, '#7a1f2b', 1 + i, yy - 1 + (L ? 0 : 0), 1, 7); R(x, '#7a1f2b', 26 - i, yy - 1, 1, 7); }
      for (let i = 0; i < 11; i++) { const yy = 8 - Math.round((L * i) / 11); R(x, '#efe4c4', 2 + i, yy, 1, 4); R(x, '#efe4c4', 25 - i, yy, 1, 4); if (i % 3 === 1) { R(x, '#6a6052', 2 + i, yy + 1, 1, 1); R(x, '#6a6052', 25 - i, yy + 2, 1, 1); } }
      R(x, '#d8a840', 13, 6, 2, 8); R(x, '#8cffa0', 13, 9, 2, 2);
      R(x, '#2a0d12', 1, 14, 26, 1);
    });
    reg('m44page', 6, 5, x => { R(x, '#efe4c4', 0, 0, 6, 5); R(x, '#a89c80', 1, 2, 4, 1); });
  }
  // ---------- helpers ----------
  const tomes = () => ((window.M14B && M14B.haz) || []).filter(z => z && z.k === 'tome');
  const inBox = (b, x, y) => b && x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
  const faceOut = (z, a) => 0.5 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.3); // distance from shelf-cell centre to its face along a
  const live = new Map();   // tome projectile -> {x,y,a0}
  let lastHp = null, ind = null;   // ind: {a (world angle to source), t}
  const lastPh = new WeakMap();
  function bookSpr(p) { const f = ((G.time * 14) | 0) % 4; return { tex: 'm44book_o' + f, x: p.x, y: p.y, z: p.z - 0.3, w: 0.84, h: 0.54, lit: false }; }
  // ---------- per frame ----------
  function tick() {
    if (G.state !== 'play' || typeof RUN === 'undefined' || !RUN.on || !window.M14B) { lastHp = (typeof P !== 'undefined') ? P.hp : null; return; }
    makeTex();
    // 3) wind-up sound: on each 0 -> 1 phase change add a second ghost cue (0.35 + 0.35 = 0.7) and a page rustle
    for (const z of tomes()) { const was = lastPh.get(z); if (z.ph === 1 && was === 0) { try { SFX.play('ghost', 0.35); SFX.play('wing', 0.5); } catch (e) { } M.n.wind++; } lastPh.set(z, z.ph); }
    // 2) restyle new tome projectiles + page trail
    const cur = new Set();
    for (const p of (G.projectiles || [])) {
      if (!p || !p.m14tome) continue; cur.add(p);
      if (!p.m44) { p.m44 = 1; p.spr = bookSpr; M.n.thrown++; live.set(p, { x: p.x, y: p.y, sx: p.x - p.vx * 0.1, sy: p.y - p.vy * 0.1 }); }
      const L = live.get(p); if (L) { L.x = p.x; L.y = p.y; }
      if (Math.random() < 0.55) addP({ k: 'dust', x: p.x + rand(-0.1, 0.1), y: p.y + rand(-0.1, 0.1), z: p.z - 0.05, vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), vz: -0.5, size: 0.045, col: RGB(235, 226, 196), life: 0.55 });
    }
    // 4) a tome that vanished next to you: hit / blocked / dodged
    const hp = P.hp;
    for (const [p, L] of live) {
      if (cur.has(p)) continue; live.delete(p);
      if (Math.hypot(L.x - P.x, L.y - P.y) > 1.4) continue;
      const a = Math.atan2(L.sy - P.y, L.sx - P.x);
      if (lastHp !== null && hp < lastHp - 0.01) {
        const blocked = P.blockShake > 0.8; if (blocked) M.n.blocks++; else M.n.hits++;
        try { dmgNum(P.x + Math.cos(P.ang) * 1.8, P.y + Math.sin(P.ang) * 1.8, P.z + 1.0, blocked ? 'TOME (BLOCKED)' : 'TOME', blocked ? '#c0ffd0' : '#8cffa0'); } catch (e) { }
        ind = { a, t: 0 };
      } else if (P.iframes > 0) M.n.dodges++;
      else if (P.parryFlash > 0.5) M.n.blocks++;
    }
    lastHp = hp;
    if (ind) { ind.t += 1 / 60; if (ind.t > 1.3) ind = null; }
    // 5) the first time you step into each library room this stage
    for (const rm of (M14B.rooms || [])) {
      if (!rm || rm.type !== 'library' || rm.m44told) continue;
      if (inBox(rm.box, P.x, P.y)) { if (rm.m44at === undefined) rm.m44at = G.time + 1.2; else if (G.time >= rm.m44at) { rm.m44told = 1; M.n.toasts++; toast('THE SHELVES HERE ARE HAUNTED', 'A shelf glows green before it throws. Block or dodge.', '#a0ffb0', 4); } }
    }
  }
  // ---------- drawing ----------
  function sprites(S) {
    if ((G.state !== 'play' && G.state !== 'pause') || !window.M14B || !Engine.tex.m44book_c) return;
    const t = G.time;
    for (const z of tomes()) {
      if (z.ph !== 1 || Math.abs(z.x - P.x) > 16 || Math.abs(z.y - P.y) > 16) continue;
      const k = Math.min(1, z.t / 0.75), a = Math.atan2(P.y - z.y, P.x - z.x), r = faceOut(z, a) + 0.05 + 0.25 * k;
      const sh = Math.sin(t * 46) * 0.035 * (0.4 + k), px = -Math.sin(a), py = Math.cos(a);
      const bx = z.x + Math.cos(a) * r + px * sh, by = z.y + Math.sin(a) * r + py * sh;
      const gw = 1.0 + 1.2 * k;
      S.push({ tex: 'glow_w', x: bx, y: by, z: 1.3 - gw / 2, w: gw, h: gw, add: true, alpha: 0.6 + 0.4 * k, lit: false, tint: [140, 255, 160, 1] });
      S.push({ tex: 'glow_w', x: bx, y: by, z: 1.3 - gw * 0.3, w: gw * 0.6, h: gw * 0.6, add: true, alpha: 1, lit: false, tint: [200, 255, 210, 1] });
      S.push({ tex: 'm44book_c', x: bx, y: by, z: 1.04 + Math.abs(sh) * 0.6, w: 0.72, h: 0.48, lit: false });
    }
    for (const p of (G.projectiles || [])) if (p && p.m14tome) S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.6, w: 1.2, h: 1.2, add: true, alpha: 0.85, lit: false, tint: [140, 255, 160, 1] });
  }
  function hud(ctx) {
    if (!ind || G.state !== 'play') return;
    const rel = Math.atan2(Math.sin(ind.a - P.ang), Math.cos(ind.a - P.ang)), al = Math.max(0, 1 - ind.t / 1.3);
    const cx = W / 2, cy = H / 2, Rr = Math.min(W, H) * 0.24, sx = cx + Math.sin(rel) * Rr, sy = cy - Math.cos(rel) * Rr, ang = rel;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.globalAlpha = al;
    ctx.fillStyle = '#8cffa0'; ctx.beginPath(); ctx.moveTo(0, -Rr * 0.16); ctx.lineTo(Rr * 0.11, 0); ctx.lineTo(-Rr * 0.11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#103018'; ctx.fillRect(-Rr * 0.11, 0, Rr * 0.22, Math.max(1, Rr * 0.03));
    ctx.restore();
  }
  M.state = () => ({ live: live.size, ind: !!ind });
  // ---------- hooks ----------
  function hookAll() {
    if (typeof update === 'function' && !update._m44) { const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { tick(); } catch (e) { fail('tick', e); } return r; }; for (const x of Object.keys(_u)) update[x] = _u[x]; update._m44 = 1; M.hooked.update = true; }
    if (typeof collectSprites === 'function' && !collectSprites._m44) { const _c = collectSprites; collectSprites = function (cam) { const S = _c.apply(this, arguments); try { if (S) sprites(S); } catch (e) { fail('spr', e); } return S; }; for (const x of Object.keys(_c)) collectSprites[x] = _c[x]; collectSprites._m44 = 1; M.hooked.spr = true; }
    if (typeof drawHUD === 'function' && !drawHUD._m44) { const _d = drawHUD; drawHUD = function (ctx) { const r = _d.apply(this, arguments); try { hud(ctx); } catch (e) { fail('hud', e); } return r; }; for (const x of Object.keys(_d)) drawHUD[x] = _d[x]; drawHUD._m44 = 1; M.hooked.hud = true; }
    return !!(M.hooked.update && M.hooked.spr && M.hooked.hud);
  }
  if (!hookAll()) { let k = 0; const iv = setInterval(() => { if (hookAll() || ++k > 100) clearInterval(iv); }, 100); }
})();
