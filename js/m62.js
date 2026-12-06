// m62a - COMBAT FEEL (owner-approved t513u/t514u/t515u). Same pixel style, no swing trails, same frame rate. All draw-only except the
// G.hitstop / G.slow caps (which only SHORTEN stacked freezes). Damage, hitboxes, i-frames and AI are untouched.
//   ?m62=0 all off | ?m62beam=0 arc-laser sword beams | ?m62kill=0 kill spark burst + weapon-colour outline pop
//   ?m62shield=0 light shield while blocking (+cracks on block) | ?m62parry=0 parry ring burst + ting flash
//   ?m62xbow=0 crossbow muzzle glow, glowing bolt streak, splinter burst | ?m62edge=0 low-HP / high-combo screen-edge pulse
//   ?m62elite=0 elite colour glow | ?m62wind=0 heavy wind-up camera push | ?m62cap=0 no freeze cap
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('m62');
  const K = ['beam', 'kill', 'shield', 'parry', 'xbow', 'edge', 'elite', 'wind', 'cap'];
  const M = window.M62 = { on: !off, k: {}, n: {}, err: [] }; for (const k of K) M.k[k] = !off && !z('m62' + k);
  M.k.barrier = !off && /[?&]m62shield=1(&|$)/.test(Q);   // m63f: the light-shield barrier circle (rim, lattice, orbit dot) is OFF by default (owner t527); ?m62shield=1 brings it back. Block cracks + sparks stay.
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  if (off) return;
  const poll = (name, fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail(name, e); ok = true; } if (!ok && ++n < 200) setTimeout(go, 150); }; go(); };
  const css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const hex = h => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16); return isNaN(n) ? [230, 220, 255] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const R = (a, b) => a + Math.random() * (b - a);
  const FX = { pops: [], shots: [], chips: [], crack: 0, parry: 0, lastT: null };
  M.FX = FX;
  // weapon colour for kill pops (sword key -> rgb); matches the m22c special colours
  const WCOL = { base: [215, 228, 255], crimson: [255, 50, 64], frost: [160, 225, 255], storm: [170, 200, 255], ruby: [255, 60, 90], fire: [255, 140, 40], void: [170, 90, 255], great: [255, 40, 56], rapier: [235, 240, 255], skull: [140, 255, 90] };
  const wcol = () => { try { const s = P.wpn && P.wpn.sword; for (const k in WCOL) if (s && String(s).indexOf(k) >= 0) return WCOL[k]; } catch (e) { } return [255, 236, 190]; };

  // ---------- 1) ARC-LASER BEAMS: crackling core + coloured glow on every beam sword except the fire sword / skull thrower ----------
  const SKIP = { fire: 1, skull: 1, shard: 1 };
  function jag(ctx, pts, amp, lw, col) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i < pts.length; i++) { const q = pts[i], j = (i && i < pts.length - 1) ? amp : 0; const x = Math.round(q.x + R(-j, j)), y = Math.round(q.y + R(-j, j)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  function arcBeam(ctx, cam, p) {
    const c = p.rgb || [220, 230, 255], fade = Math.max(0.2, Math.min(1, (p.range - (p.d || 0)) * 0.8 + 0.2));
    const nx = -p.dy, ny = p.dx, w = (p.w || 0.9) * Math.min(1, p.t * 8) * 1.08, pts = [];
    // the crescent's leading edge, re-jittered every frame = a crackling arc in the beam's own colour
    for (let i = 0; i <= 10; i++) { const s = (i / 10 - 0.5) * w, bend = (s * s) / (w * 0.5 + 0.01) * 0.9;
      const q = project(cam, p.x + nx * s - p.dx * bend + p.dx * 0.03, p.y + ny * s - p.dy * bend + p.dy * 0.03, p.z + s * 0.12); if (!q || q.d < 0.45) return; pts.push(q); }
    const sc = Math.max(0.6, Math.min(3, 2.6 / pts[5].d));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
    ctx.globalAlpha = 0.22 * fade; jag(ctx, pts, 1.5 * sc, Math.max(6, Math.round(9 * sc)), css(c, 1));
    ctx.globalAlpha = 0.38 * fade; jag(ctx, pts, 2.6 * sc, Math.max(3, Math.round(5 * sc)), css(c, 1));
    if (Math.random() < 0.5 && typeof sparks === 'function') try { sparks(p.x, p.y, p.z, 1, RGB(c[0], c[1], c[2])); } catch (e) { }
    // a saturated colour band first (source-over, so it does not wash out to white on bright crescents), then the crackling strands
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.9 * fade; jag(ctx, pts, 1.2 * sc, Math.max(2, Math.round(3 * sc)), css(c.map(v => v * 0.85), 1));
    ctx.globalCompositeOperation = 'lighter';
    for (let st = 0; st < 2; st++) { ctx.globalAlpha = 0.95 * fade; jag(ctx, pts, 2.8 * sc, Math.max(1, Math.round(2 * sc)), css(c, 1)); ctx.globalAlpha = fade; jag(ctx, pts, 1.8 * sc, Math.max(1, Math.round(1 * sc)), '#ffffff'); }
    // forks: short crackles leaping off the arc
    for (let f = 0; f < 6; f++) { const q = pts[1 + ((Math.random() * 9) | 0)], a = R(0, 6.283), l = R(7, 16) * sc;
      const fp = [q, { x: q.x + Math.cos(a) * l * 0.5, y: q.y + Math.sin(a) * l * 0.5 }, { x: q.x + Math.cos(a + R(-0.9, 0.9)) * l, y: q.y + Math.sin(a + R(-0.9, 0.9)) * l }];
      ctx.globalAlpha = 0.9 * fade; jag(ctx, fp, 1.5, 1, Math.random() < 0.5 ? '#ffffff' : css(c, 1)); }
    // arc-laser: a crackling lightning stream from the sword tip on screen to the beam, bright on release then thinning out
    { const k = Math.max(0.3, 1 - p.t / 0.35) * fade, h = pts[5], sx = W * 0.56, sy = H * 0.31, tp = [], n = 10;
      for (let i = 0; i <= n; i++) tp.push({ x: sx + (h.x - sx) * i / n, y: sy + (h.y - sy) * i / n });
      ctx.globalAlpha = 0.35 * k; jag(ctx, tp, 6, k > 0.5 ? 6 : 4, css(c, 1)); ctx.globalAlpha = 0.95 * k; jag(ctx, tp, 6, 2, css(c, 1)); jag(ctx, tp, 5, 1, css(c, 1)); ctx.globalAlpha = k; jag(ctx, tp, 3, k > 0.6 ? 2 : 1, '#ffffff');
      for (let f = 0; f < 3; f++) { const q = tp[1 + ((Math.random() * (n - 1)) | 0)], a = R(0, 6.283), l = R(6, 14); ctx.globalAlpha = 0.8 * k; jag(ctx, [q, { x: q.x + Math.cos(a) * l * 0.5, y: q.y + Math.sin(a) * l * 0.5 }, { x: q.x + Math.cos(a + R(-1, 1)) * l, y: q.y + Math.sin(a + R(-1, 1)) * l }], 1.5, 1, '#ffffff'); } cnt('arcTether'); }
    // tips: hot pixels
    ctx.globalAlpha = fade; ctx.fillStyle = '#ffffff'; for (const q of [pts[0], pts[10]]) ctx.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 2, 2);
    ctx.restore(); cnt('arc');
  }

  // ---------- world overlay (beams, kill pops, bolt streaks, splinters) + screen overlay (shield, parry, edges) ----------
  function world(ctx, cam) {
    const t = G.t;
    if (M.k.beam && window.M22C && M22C.POOL) for (const p of M22C.POOL) if (p.on && p.kind === 'beam' && !p.tex && !SKIP[p.style]) try { arcBeam(ctx, cam, p); } catch (e) { fail('arc', e); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = FX.pops.length - 1; i >= 0; i--) { const o = FX.pops[i], a = t - o.t; if (a > 0.22 || a < 0) { FX.pops.splice(i, 1); continue; }
      const pr = project(cam, o.x, o.y, o.z); if (!pr || pr.d < 0.35) continue; const k = a / 0.22, r = Math.max(4, (o.h * 140 / pr.d) * (0.45 + 0.6 * k));
      ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = css(o.c, 1); ctx.lineWidth = Math.max(1, Math.round(3 * (1 - k)));
      ctx.strokeRect(Math.round(pr.x - r * 0.55), Math.round(pr.y - r), Math.round(r * 1.1), Math.round(r * 2));
      ctx.globalAlpha = (1 - k) * 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(Math.round(pr.x - r * 0.45), Math.round(pr.y - r * 0.9), Math.round(r * 0.9), Math.round(r * 1.8)); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
  function screen(ctx) {
    const t = G.t;
    if (M.k.shield && P.shieldUp && P.raise > 0.05 && G.state === 'play') {
      // a pale-gold light barrier projected ahead of the shield: rim + pixel hex lattice, flickers; cracks + sparks when a hit is blocked
      const a = Math.min(1, P.raise), cx = W * 0.47, cy = H * 0.5, rw = 96 * (0.7 + 0.3 * a), rh = 66 * (0.7 + 0.3 * a), fl = 0.85 + 0.15 * Math.sin(t * 18), hit = FX.crack > 0 ? FX.crack / 0.45 : 0;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (M.k.barrier) { ctx.globalAlpha = (0.13 + 0.15 * hit) * a * fl; ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, 6.283); ctx.fill();
      ctx.globalAlpha = (0.55 + 0.4 * hit) * a * fl; ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 0.3 * a; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, rw - 5, rh - 4, 0, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      for (let gy = -3; gy <= 3; gy++) for (let gx = -5; gx <= 5; gx++) { const x = gx * 16 + (gy & 1) * 8, y = gy * 16; if ((x * x) / (rw * rw) + (y * y) / (rh * rh) > 0.8) continue;
        const sh = 0.5 + 0.5 * Math.sin(t * 6 - (gx + gy) * 0.7); ctx.globalAlpha = (0.12 + 0.25 * sh + 0.3 * hit) * a; ctx.fillRect(Math.round(cx + x) - 1, Math.round(cy + y) - 1, 2, 2); }
      const u = t * 2.2; ctx.globalAlpha = 0.8 * a; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(cx + Math.cos(u) * rw) - 1, Math.round(cy + Math.sin(u) * rh) - 1, 3, 3); }
      if (hit) { ctx.globalAlpha = 0.95 * hit; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.lineCap = 'square';
        const ix = cx + (FX.crackX || 0), iy = cy - 6;
        for (let i = 0; i < 7; i++) { let x = ix, y = iy, an = i * 0.9 + R(-0.3, 0.3); ctx.beginPath(); ctx.moveTo(Math.round(x), Math.round(y)); for (let s = 0; s < 4; s++) { x += Math.cos(an) * R(8, 15); y += Math.sin(an) * R(5, 10); an += R(-0.6, 0.6); ctx.lineTo(Math.round(x), Math.round(y)); } ctx.stroke(); }
        ctx.fillStyle = '#ffd070'; for (let i = 0; i < 14; i++) { const an = R(0, 6.283), r = R(4, 40) * (1.3 - hit); ctx.fillRect(Math.round(ix + Math.cos(an) * r), Math.round(iy + Math.sin(an) * r * 0.7), 2, 2); } }
      ctx.restore(); cnt('shieldDraw');
    }
    if (M.k.parry && FX.parry > 0) {
      const k = 1 - FX.parry / 0.32, cx = W * 0.47, cy = H * 0.5, r = 18 + k * 130; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, (1 - k) * 1.4); ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = Math.max(2, Math.round(6 * (1 - k))); ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = '#ffd060'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.7, r * 0.43, 0, 0, 6.283); ctx.stroke();
      if (k < 0.45) { ctx.globalAlpha = (0.45 - k) * 2; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, l = 10 + 40 * k; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillRect(6 + l * 0.3, -1, l, 2); ctx.restore(); } }
      ctx.restore();
    }
    if (M.k.edge && G.state === 'play' && P.maxhp) {
      const low = P.hp / P.maxhp < 0.3 && P.hp > 0, mk = window.M11 && M11.MK, combo = mk && mk.n >= 5 && G.time - mk.t < 1.5;
      if (low || combo) { const c = low ? [255, 30, 40] : [255, 200, 80], a = (low ? 0.16 : 0.10) * (0.6 + 0.4 * Math.sin(t * (low ? 7 : 5))), E = 22;
        ctx.save(); for (const [x, y, w, h, x0, y0, x1, y1] of [[0, 0, E, H, 0, 0, E, 0], [W - E, 0, E, H, W, 0, W - E, 0], [0, 0, W, E, 0, 0, 0, E], [0, H - E, W, E, 0, H, 0, H - E]]) {
          const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
        ctx.restore(); cnt(low ? 'edgeLow' : 'edgeCombo'); }
    }
  }
  poll('draw', () => {
    if (typeof drawSlashes !== 'function' || typeof project !== 'function') return false; if (drawSlashes._m62) return true;
    const _ds = drawSlashes;
    drawSlashes = function (ctx, cam) {
      const r = _ds.apply(this, arguments);
      FX.cam = cam; try { world(ctx, cam); } catch (e) { fail('world', e); }
      try { screen(ctx); } catch (e) { fail('screen', e); }
      const dt = FX.lastS === undefined ? 0 : Math.max(0, Math.min(0.05, G.t - FX.lastS)); FX.lastS = G.t; FX.crack = Math.max(0, FX.crack - dt); FX.parry = Math.max(0, FX.parry - Math.max(dt, 0.004));
      return r;
    };
    for (const x of Object.keys(_ds)) try { drawSlashes[x] = _ds[x]; } catch (e) { } drawSlashes._m62 = 1; return true;
  });


  // crossbow FX are drawn AFTER the crossbow viewmodel: the impact sits at the crosshair, which the crossbow rail covers
  function xbowPost(ctx, bx, by) {
    const cam = FX.cam, t = G.t; if (!cam || (!FX.shots.length && !FX.chips.length)) return;
    const pt = P.pistol ? P.pistol.t : 1, raise = Math.min(1, pt / 0.06), lower = Math.max(0, Math.min(1, (pt - 0.62) / 0.18)), kick = Math.max(0, 1 - pt / 0.14);
    const mx = Math.round(W / 2 - 8 + bx * 0.7), my = Math.round(H - 152 + by * 0.6 + (1 - raise) * 70 + lower * 150 - kick * 12);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'square';
    for (let i = FX.shots.length - 1; i >= 0; i--) { const o = FX.shots[i], a = t - o.t; if (a > 0.32 || a < 0) { FX.shots.splice(i, 1); continue; }
      const B = project(cam, o.b[0], o.b[1], o.b[2]); const k = 1 - a / 0.32, bx2 = B && B.d > 0.3 ? B.x : W / 2, by2 = B && B.d > 0.3 ? B.y : H / 2;
      // muzzle glow in the bolt colour
      if (a < 0.16) { const m = 1 - a / 0.16, r = (o.big ? 26 : 18) * m + 4; const g = ctx.createRadialGradient(mx, my, 0, mx, my, r); g.addColorStop(0, css([255, 255, 255], 0.9 * m)); g.addColorStop(0.35, css(o.c, 0.8 * m)); g.addColorStop(1, css(o.c, 0));
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(mx - r, my - r, r * 2, r * 2); }
      // glowing bolt streak: the head races from the muzzle to the impact in ~0.05 s, the tail follows
      const hd = Math.min(1, a / 0.06), tl = Math.max(0, Math.min(1, (a - 0.06) / 0.22));
      const hx = mx + (bx2 - mx) * hd, hy = my + (by2 - my) * hd, tx = mx + (bx2 - mx) * tl, ty = my + (by2 - my) * tl;
      ctx.globalAlpha = 0.55 * k; ctx.strokeStyle = css(o.c, 1); ctx.lineWidth = o.big ? 7 : 5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.globalAlpha = k; ctx.lineWidth = o.big ? 3 : 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      // impact flare (brighter + bigger for charged / elemental bolts)
      if (hd >= 1) { const f = Math.max(0, 1 - (a - 0.06) / 0.26), fr = (o.big ? 24 : 15) * f + 3; ctx.globalAlpha = 0.85 * f; ctx.fillStyle = css(o.c, 1);
        ctx.fillRect(Math.round(bx2 - fr), Math.round(by2) - 1, Math.round(fr * 2), 2); ctx.fillRect(Math.round(bx2) - 1, Math.round(by2 - fr * 0.7), 2, Math.round(fr * 1.4));
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(bx2) - 2, Math.round(by2) - 2, 4, 4); }
      cnt('xbowDraw'); }
    ctx.globalCompositeOperation = 'source-over';
    const dt = FX.lastX === undefined ? 0 : Math.max(0, Math.min(0.05, t - FX.lastX)); FX.lastX = t;
    for (let i = FX.chips.length - 1; i >= 0; i--) { const o = FX.chips[i]; o.l -= dt; if (o.l <= 0) { FX.chips.splice(i, 1); continue; }
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vz -= 9 * dt; if (o.z < o.f) { o.z = o.f; o.vz *= -0.3; o.vx *= 0.6; o.vy *= 0.6; }
      const pr = project(cam, o.x, o.y, o.z); if (!pr || pr.d < 0.3) continue; const sz = Math.max(1, Math.min(4, Math.round(3 / pr.d)));
      ctx.globalAlpha = Math.min(1, o.l * 3); ctx.fillStyle = o.c; ctx.fillRect(Math.round(pr.x), Math.round(pr.y), sz + (o.long ? sz : 0), sz); }
    ctx.restore();
  }
  if (M.k.xbow) poll('xbowDraw', () => {
    if (typeof drawCrossbow !== 'function') return false; if (drawCrossbow._m62) return true;
    const _dc = drawCrossbow;
    drawCrossbow = function (ctx, bx, by) { const r = _dc.apply(this, arguments); try { xbowPost(ctx, bx || 0, by || 0); } catch (e) { fail('xbowDraw', e); } return r; };
    for (const x of Object.keys(_dc)) try { drawCrossbow[x] = _dc[x]; } catch (e) { } drawCrossbow._m62 = 1; return true;
  });

  // ---------- event hooks (visual only) ----------
  poll('kill', () => {
    if (typeof killEnemy !== 'function') return false; if (killEnemy._m62) return true;
    const _k = killEnemy;
    killEnemy = function (e, o) {
      const r = _k.apply(this, arguments);
      try { if (M.k.kill && e && G.state === 'play') { const c = (o && o.src === 'pistol') ? hex((o && o.col) || '#e8d0ff') : wcol(); const h = e.h || 1.4;
        FX.pops.push({ x: e.x, y: e.y, z: e.z + h * 0.55, h, c, t: G.t }); if (FX.pops.length > 12) FX.pops.shift();
        sparks(e.x, e.y, e.z + h * 0.6, (o && (o.heavy || o.finisher)) ? 22 : 14, RGB(c[0], c[1], c[2])); cnt('kill'); } } catch (er) { fail('kill', er); }
      return r;
    };
    for (const x of Object.keys(_k)) try { killEnemy[x] = _k[x]; } catch (e) { } killEnemy._m62 = 1; return true;
  });
  poll('hurt', () => {
    if (typeof hurtPlayer !== 'function') return false; if (hurtPlayer._m62) return true;
    const _h = hurtPlayer;
    hurtPlayer = function () {
      const r = _h.apply(this, arguments);
      try { if (r === 'block') { FX.crack = 0.45; FX.crackX = R(-30, 30); cnt('block'); } else if (r === 'parry') { FX.parry = 0.32; G.flashG = Math.max(G.flashG || 0, 0.5); cnt('parry'); } } catch (er) { fail('hurt', er); }
      return r;
    };
    for (const x of Object.keys(_h)) try { hurtPlayer[x] = _h[x]; } catch (e) { } hurtPlayer._m62 = 1; return true;
  });
  if (M.k.xbow) poll('xbow', () => {
    if (typeof fireCrossbow !== 'function' || typeof addBolt !== 'function') return false; if (fireCrossbow._m62) return true;
    let inShot = 0; const _fc = fireCrossbow, _ab = addBolt;
    addBolt = function (x0, y0, z0, x1, y1, z1, col) {
      const r = _ab.apply(this, arguments);
      try { if (inShot) { const c = hex(col || '#c8a8ff'), big = !!(col && !/c8a8ff/i.test(col)); FX.shots.push({ a: [x0, y0, z0], b: [x1, y1, z1], c, big, t: G.t }); if (FX.shots.length > 10) FX.shots.shift();
        const f = (typeof floorAt === 'function') ? floorAt(x1, y1) : z1 - 1, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
        for (let i = 0; i < (big ? 14 : 10); i++) FX.chips.push({ x: x1 - dx / L * 0.1, y: y1 - dy / L * 0.1, z: z1, f, vx: -dx / L * R(0.5, 2.5) + R(-1.5, 1.5), vy: -dy / L * R(0.5, 2.5) + R(-1.5, 1.5), vz: R(0.5, 3), l: R(0.35, 0.7), c: i % 3 ? '#8a6a44' : (big ? css(c, 1) : '#e8d8b0'), long: i % 2 });
        if (FX.chips.length > 80) FX.chips.splice(0, FX.chips.length - 80); G.flashG = Math.max(G.flashG || 0, big ? 0.18 : 0.08); cnt('xbow'); } } catch (er) { fail('xbow', er); }
      return r;
    };
    fireCrossbow = function () { inShot++; try { return _fc.apply(this, arguments); } finally { inShot--; } };
    for (const x of Object.keys(_fc)) try { fireCrossbow[x] = _fc[x]; } catch (e) { } fireCrossbow._m62 = 1; return true;
  });
  // elite glow + caps + wind-up push, once per rendered frame
  if (M.k.elite) poll('elite', () => {
    if (typeof collectSprites !== 'function') return false; if (collectSprites._m62) return true;
    const _cs = collectSprites;
    collectSprites = function () {
      const S = _cs.apply(this, arguments);
      try { if (S && G.state === 'play') for (const e of G.enemies) if (e.alive && !e.hidden && e.elite && e.elite.length) { const h = e.h || 1.5, p = 0.85 + 0.15 * Math.sin(G.t * 4 + e.x), md = (typeof ELITES !== 'undefined' && ELITES[e.elite[((G.t * 0.7) | 0) % e.elite.length]]) || null, tn = (md && md.tint) || [255, 196, 90];
        S.push({ tex: 'glow_w', x: e.x, y: e.y, z: e.z + h * 0.05, w: (e.w || 1) * 1.7, h: h * 1.15, add: true, alpha: 0.26 * p, lit: false, shadow: false, tint: [tn[0], tn[1], tn[2], 1] }); cnt('elite'); } } catch (er) { fail('elite', er); }
      return S;
    };
    for (const x of Object.keys(_cs)) try { collectSprites[x] = _cs[x]; } catch (e) { } collectSprites._m62 = 1; return true;
  });
  poll('tick', () => {
    if (typeof frameInner !== 'function') return false; if (frameInner._m62) return true;
    const _fi = frameInner; let lastSw = null;
    frameInner = function () {
      try {
        if (M.k.cap) { if (G.hitstop > 0.22) { G.hitstop = 0.22; cnt('capHS'); } if (G.slow > 1.2) { G.slow = 1.2; cnt('capSlow'); } }
        if (M.k.wind && P.sw && P.sw !== lastSw) { lastSw = P.sw; if (P.sw.step === 2 && !P.sw.m20l) { G.zoom = Math.min(0.2, (G.zoom || 0) + 0.018); cnt('wind'); } }
      } catch (e) { fail('tick', e); }
      return _fi.apply(this, arguments);
    };
    for (const x of Object.keys(_fi)) try { frameInner[x] = _fi[x]; } catch (e) { } frameInner._m62 = 1; return true;
  });
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err });
})();
