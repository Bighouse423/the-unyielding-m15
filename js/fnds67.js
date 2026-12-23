'use strict';
// ===== fndS67a: Peaceful Live "Heaven" Main Menu (no Baron Kael, no characters) =====
// Replaces the dark chapel / Baron Kael title backdrop with a serene, live, animated celestial
// gothic pixel-art "heaven" vista (dithered dawn sky, distant ivory cathedral spires in golden mist,
// 3-layer drifting pixel-art cloud sea, soft breathing golden light shafts, and deterministic rising
// light motes), with the title logo and menu select cleanly centered and effortlessly readable.
// Runs ONLY while G.state === 'title' — zero per-frame work during active gameplay.
// Zero Math.random(), zero per-frame allocations.
// Master kill switch: ?fndS67=0 (restores exact fndS66a title screen).
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = /[?&]fndS67=0(&|$)/.test(Q);

  const M = window.FNDS67 = {
    v: 'fndS67a',
    on: !off,
    stats: {
      framesDrawn: 0,
      baked: false,
      ctrlFrames: 0,
      hideFrames: 0,
      clicksHandled: 0,
    },
    err: [],
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    stats: Object.assign({}, M.stats),
    err: M.err.slice(),
  });
  if (off) return;

  const TAU = Math.PI * 2;
  const W0 = 480, H0 = 270;

  // Deterministic hash (0..1) — zero Math.random()
  function h01(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  // 4x4 Bayer matrix for authentic pixel-art sky dithering
  const BAYER4 = [
     0,  8,  2, 10,
    12,  4, 14,  6,
     3, 11,  1,  9,
    15,  7, 13,  5,
  ];

  // Pre-baked offscreen layers (created once on first title frame)
  let skyC = null, spiresC = null, cloudFarC = null, cloudMidC = null, cloudNearC = null;
  let sheenC = null, sheenCtx = null, sheenSrc = null;

  // Pre-allocated deterministic rising golden light motes & serene ivory sparkles
  const MOTES = [];
  for (let i = 0; i < 42; i++) {
    MOTES.push({
      x0: h01(i * 17 + 3) * W0,
      y0: h01(i * 29 + 11) * H0,
      vy: 4.0 + h01(i * 41 + 7) * 8.5,
      swayAmp: 3 + h01(i * 53 + 13) * 8,
      swaySpd: 0.45 + h01(i * 67 + 19) * 0.85,
      phase: h01(i * 79 + 23) * TAU,
      sz: h01(i * 97 + 5) < 0.28 ? 2 : 1,
      kind: h01(i * 103 + 29) < 0.35 ? 1 : 0,
      alpha: 0.36 + h01(i * 113 + 31) * 0.48,
    });
  }

  // Pre-allocated diagonal golden light shafts (soft, peaceful breathing god rays)
  const RAYS = [
    { xTop: 152, wTop: 22, xBot: 54,  wBot: 76,  spd: 0.30, ph: 0.0,  base: 0.048, amp: 0.022 },
    { xTop: 202, wTop: 28, xBot: 142, wBot: 86,  spd: 0.26, ph: 1.4,  base: 0.062, amp: 0.026 },
    { xTop: 240, wTop: 32, xBot: 240, wBot: 96,  spd: 0.22, ph: 2.8,  base: 0.068, amp: 0.028 },
    { xTop: 278, wTop: 28, xBot: 338, wBot: 86,  spd: 0.28, ph: 4.1,  base: 0.060, amp: 0.025 },
    { xTop: 328, wTop: 22, xBot: 426, wBot: 76,  spd: 0.33, ph: 5.3,  base: 0.046, amp: 0.020 },
  ];

  // Celestial dawn sky stops: serene azure-cerulean -> soft periwinkle -> warm pearl -> golden dawn -> rose-gold mist
  const SKY_STOPS = [
    [0.00,  72, 118, 182],
    [0.16, 102, 148, 206],
    [0.32, 146, 184, 224],
    [0.48, 198, 214, 232],
    [0.64, 238, 226, 198],
    [0.78, 250, 214, 162],
    [0.90, 244, 198, 158],
    [1.00, 232, 188, 170],
  ];

  function sampleSky(t) {
    if (t <= 0) return SKY_STOPS[0];
    if (t >= 1) return SKY_STOPS[SKY_STOPS.length - 1];
    for (let i = 0; i < SKY_STOPS.length - 1; i++) {
      const a = SKY_STOPS[i], b = SKY_STOPS[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const k = (t - a[0]) / (b[0] - a[0]);
        return [
          t,
          a[1] + (b[1] - a[1]) * k,
          a[2] + (b[2] - a[2]) * k,
          a[3] + (b[3] - a[3]) * k,
        ];
      }
    }
    return SKY_STOPS[SKY_STOPS.length - 1];
  }

  function bakeSky() {
    const c = document.createElement('canvas');
    c.width = W0; c.height = H0;
    const x = c.getContext('2d');
    const img = x.createImageData(W0, H0);
    const d = img.data;
    const sunX = 240, sunY = 114;

    for (let y = 0; y < H0; y++) {
      const ty = y / (H0 - 1);
      const base = sampleSky(ty);
      for (let px = 0; px < W0; px++) {
        const dx = (px - sunX) * 0.85, dy = (y - sunY) * 1.15;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const glow = Math.max(0, 1 - dist / 165);
        const g2 = glow * glow;
        const bayer = (BAYER4[(y & 3) * 4 + (px & 3)] / 16 - 0.5) * 6;
        let r = base[1] + g2 * 30 + bayer;
        let g = base[2] + g2 * 24 + bayer;
        let b = base[3] + g2 * 10 + bayer;
        r = Math.max(0, Math.min(255, Math.round(r / 4) * 4));
        g = Math.max(0, Math.min(255, Math.round(g / 4) * 4));
        b = Math.max(0, Math.min(255, Math.round(b / 4) * 4));
        const idx = (y * W0 + px) * 4;
        d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);

    // Subtle delicate zenith stars
    for (let i = 0; i < 26; i++) {
      const sx = Math.floor(h01(i * 31 + 5) * W0);
      const sy = Math.floor(4 + h01(i * 47 + 9) * 42);
      const a = 0.24 + h01(i * 59 + 13) * 0.36;
      x.fillStyle = `rgba(255,252,238,${a.toFixed(2)})`;
      x.fillRect(sx, sy, 1, 1);
    }
    return c;
  }

  function drawSpire(x, cx, baseY, w, h, bodyCol, rimCol, shadCol, winCol) {
    const half = Math.floor(w / 2);
    x.fillStyle = shadCol;
    x.fillRect(cx - half, baseY - h, w, h);
    x.fillStyle = bodyCol;
    x.fillRect(cx - half + 2, baseY - h, Math.max(1, w - 3), h);
    // Horizontal stone masonry bands for crisp gothic pixel-art texture
    x.fillStyle = shadCol;
    for (let by = baseY - h + 8; by < baseY - 4; by += 10) {
      x.fillRect(cx - half + 1, by, w - 2, 1);
    }
    // Pointed gothic spire roof
    const roofH = Math.floor(w * 1.45) + 8;
    for (let ry = 0; ry < roofH; ry++) {
      const k = 1 - ry / roofH;
      const rw = Math.max(1, Math.round(w * k));
      const rx = cx - Math.floor(rw / 2);
      x.fillStyle = shadCol;
      x.fillRect(rx, baseY - h - ry, rw, 1);
      if (rw > 2) {
        x.fillStyle = bodyCol;
        x.fillRect(rx + 1, baseY - h - ry, rw - 2, 1);
      }
      x.fillStyle = rimCol;
      if (cx < 240) x.fillRect(rx + rw - 1, baseY - h - ry, 1, 1);
      else x.fillRect(rx, baseY - h - ry, 1, 1);
    }
    // Delicate golden finial
    x.fillStyle = rimCol;
    x.fillRect(cx, baseY - h - roofH - 6, 1, 7);
    x.fillRect(cx - 2, baseY - h - roofH - 3, 5, 1);

    // Tall pointed arched lancet windows glowing with warm heavenly light
    if (w >= 14 && h >= 28) {
      const winW = w >= 24 ? 4 : 3;
      const winH = Math.min(18, Math.floor(h * 0.36));
      const wy = baseY - h + 7;
      x.fillStyle = winCol;
      if (w >= 24) {
        x.fillRect(cx - 6, wy + 2, winW, winH);
        x.fillRect(cx - 5, wy, winW - 2, 2);
        x.fillRect(cx + 2, wy + 2, winW, winH);
        x.fillRect(cx + 3, wy, winW - 2, 2);
      } else {
        x.fillRect(cx - Math.floor(winW / 2), wy + 2, winW, winH);
        x.fillRect(cx - Math.floor(winW / 2) + 1, wy, Math.max(1, winW - 2), 2);
      }
    }
  }

  function bakeSpires() {
    const c = document.createElement('canvas');
    c.width = W0; c.height = H0;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;

    const baseY = 206;

    // Distant misty heavenly mountain silhouette
    x.fillStyle = 'rgba(176, 190, 216, 0.42)';
    for (let px = 0; px < W0; px += 2) {
      const mh = 18 + Math.sin(px * 0.017) * 10 + Math.sin(px * 0.043 + 1.2) * 6 + Math.cos(px * 0.009) * 8;
      x.fillRect(px, Math.round(baseY - mh), 2, Math.round(mh + 30));
    }

    // Far central celestial sanctuary (softly veiled in golden sunlight behind open center)
    const farBody = 'rgba(232, 224, 214, 0.68)';
    const farRim  = 'rgba(255, 248, 218, 0.88)';
    const farShad = 'rgba(166, 180, 208, 0.58)';
    const farWin  = 'rgba(255, 242, 188, 0.92)';

    drawSpire(x, 240, baseY - 4, 26, 52, farBody, farRim, farShad, farWin);
    drawSpire(x, 212, baseY - 2, 14, 36, farBody, farRim, farShad, farWin);
    drawSpire(x, 268, baseY - 2, 14, 36, farBody, farRim, farShad, farWin);
    x.fillStyle = farBody;
    x.fillRect(194, baseY - 28, 92, 28);
    x.fillStyle = farRim;
    x.fillRect(194, baseY - 28, 92, 1);
    x.fillStyle = 'rgba(255, 246, 204, 0.92)';
    x.beginPath(); x.arc(240, baseY - 17, 5, 0, TAU); x.fill();

    // Left heavenly cathedral spires & marble colonnade
    const midBody = 'rgba(224, 218, 214, 0.86)';
    const midRim  = 'rgba(255, 244, 206, 0.96)';
    const midShad = 'rgba(148, 164, 196, 0.82)';
    const midWin  = 'rgba(255, 236, 174, 0.95)';

    drawSpire(x, 38,  baseY + 4, 20, 60, midBody, midRim, midShad, midWin);
    drawSpire(x, 70,  baseY + 2, 28, 74, midBody, midRim, midShad, midWin);
    drawSpire(x, 106, baseY + 4, 16, 46, midBody, midRim, midShad, midWin);
    drawSpire(x, 134, baseY + 6, 12, 34, farBody, farRim, farShad, farWin);
    x.fillStyle = midShad;
    x.fillRect(16, baseY - 22, 128, 26);
    x.fillStyle = midBody;
    x.fillRect(18, baseY - 21, 124, 24);
    x.fillStyle = midRim;
    x.fillRect(16, baseY - 22, 128, 1);
    for (let ax = 24; ax <= 134; ax += 12) {
      x.fillStyle = 'rgba(255, 236, 184, 0.72)';
      x.fillRect(ax, baseY - 14, 5, 11);
      x.fillRect(ax + 1, baseY - 16, 3, 2);
    }

    // Right heavenly cathedral spires & marble colonnade
    drawSpire(x, 442, baseY + 4, 20, 60, midBody, midRim, midShad, midWin);
    drawSpire(x, 410, baseY + 2, 28, 74, midBody, midRim, midShad, midWin);
    drawSpire(x, 374, baseY + 4, 16, 46, midBody, midRim, midShad, midWin);
    drawSpire(x, 346, baseY + 6, 12, 34, farBody, farRim, farShad, farWin);
    x.fillStyle = midShad;
    x.fillRect(336, baseY - 22, 128, 26);
    x.fillStyle = midBody;
    x.fillRect(338, baseY - 21, 124, 24);
    x.fillStyle = midRim;
    x.fillRect(336, baseY - 22, 128, 1);
    for (let ax = 342; ax <= 452; ax += 12) {
      x.fillStyle = 'rgba(255, 236, 184, 0.72)';
      x.fillRect(ax, baseY - 14, 5, 11);
      x.fillRect(ax + 1, baseY - 16, 3, 2);
    }

    // Soft golden mist fade at base so spires float seamlessly in the clouds
    const mg = x.createLinearGradient(0, baseY - 24, 0, baseY + 18);
    mg.addColorStop(0, 'rgba(255, 240, 208, 0)');
    mg.addColorStop(1, 'rgba(255, 234, 198, 0.88)');
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = mg;
    x.fillRect(0, baseY - 24, W0, 48);
    x.globalCompositeOperation = 'source-over';
    return c;
  }

  // Seamless horizontally-tileable pixel-art cloud bank
  function bakeCloudLayer(h, seed, count, minR, maxR, yBase, topCol, midCol, shadCol, fillBottom) {
    const c = document.createElement('canvas');
    c.width = W0; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;

    function puff(cx, cy, rx, ry, col) {
      x.fillStyle = col;
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let py = y0; py <= y1; py += 2) {
        if (py < 0 || py >= h) continue;
        const ny = (py - cy) / ry;
        const rem = 1 - ny * ny;
        if (rem <= 0) continue;
        const span = Math.floor(Math.sqrt(rem) * rx);
        const lx = Math.floor(cx - span), rw = span * 2;
        if (rw <= 0) continue;
        for (const offX of [-W0, 0, W0]) {
          const dx = lx + offX;
          if (dx + rw > 0 && dx < W0) x.fillRect(dx, py, rw, 2);
        }
      }
    }

    const puffs = [];
    for (let i = 0; i < count; i++) {
      const cx = (i / count) * W0 + (h01(seed + i * 19) - 0.5) * (W0 / count) * 0.9;
      const rx = minR + h01(seed + i * 37) * (maxR - minR);
      const ry = rx * (0.40 + h01(seed + i * 53) * 0.22);
      const cy = yBase + (h01(seed + i * 71) - 0.5) * 16;
      puffs.push({ cx: ((cx % W0) + W0) % W0, cy, rx, ry });
    }

    for (const p of puffs) puff(p.cx, p.cy + 4, p.rx * 1.04, p.ry * 0.96, shadCol);
    if (fillBottom) { x.fillStyle = shadCol; x.fillRect(0, Math.floor(yBase + 6), W0, h); }
    for (const p of puffs) puff(p.cx, p.cy, p.rx, p.ry, midCol);
    if (fillBottom) { x.fillStyle = midCol; x.fillRect(0, Math.floor(yBase + 10), W0, h); }
    for (const p of puffs) puff(p.cx, p.cy - 3, p.rx * 0.86, p.ry * 0.60, topCol);
    return c;
  }

  function ensureBaked() {
    if (M.stats.baked) return;
    skyC = bakeSky();
    spiresC = bakeSpires();
    cloudFarC  = bakeCloudLayer(64,  101, 11, 20, 44, 34, 'rgba(255,252,240,0.62)', 'rgba(240,240,246,0.44)', 'rgba(182,198,226,0.34)', false);
    cloudMidC  = bakeCloudLayer(90,  211, 16, 26, 52, 48, 'rgba(255,246,218,0.88)', 'rgba(246,232,216,0.78)', 'rgba(188,198,222,0.66)', true);
    cloudNearC = bakeCloudLayer(84,  307, 15, 30, 60, 42, 'rgba(255,248,228,0.96)', 'rgba(248,232,210,0.92)', 'rgba(204,196,216,0.86)', true);
    M.stats.baked = true;
  }

  function drawTiled(ctx, img, scrollX, y) {
    const sx = ((Math.round(scrollX) % W0) + W0) % W0;
    ctx.drawImage(img, sx - W0, y);
    ctx.drawImage(img, sx, y);
  }

  function drawHeavenBackground(ctx, t) {
    ensureBaked();
    ctx.imageSmoothingEnabled = false;

    // 1. Dithered celestial dawn sky
    ctx.drawImage(skyC, 0, 0);

    // 2. Soft breathing central heavenly sun-halo
    const breath = 0.5 + 0.5 * Math.sin(t * 0.52);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(240, 112, 8, 240, 112, 122);
    sg.addColorStop(0, `rgba(255,250,226,${(0.20 + 0.08 * breath).toFixed(3)})`);
    sg.addColorStop(0.45, `rgba(255,228,168,${(0.09 + 0.04 * breath).toFixed(3)})`);
    sg.addColorStop(1, 'rgba(255,216,154,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(100, 0, 280, 236);
    ctx.restore();

    // 3. Far upper drifting clouds
    drawTiled(ctx, cloudFarC, t * 2.6, 36);

    // 4. Soft breathing diagonal golden god rays
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < RAYS.length; i++) {
      const r = RAYS[i];
      const a = r.base + r.amp * Math.sin(t * r.spd + r.ph);
      if (a <= 0.004) continue;
      const rg = ctx.createLinearGradient(r.xTop, 0, r.xBot, H0);
      rg.addColorStop(0, `rgba(255,248,214,${(a * 1.1).toFixed(3)})`);
      rg.addColorStop(0.55, `rgba(255,234,178,${(a * 0.65).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255,220,162,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(r.xTop - r.wTop * 0.5, 0);
      ctx.lineTo(r.xTop + r.wTop * 0.5, 0);
      ctx.lineTo(r.xBot + r.wBot * 0.5, H0);
      ctx.lineTo(r.xBot - r.wBot * 0.5, H0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 5. Distant ethereal ivory/marble cathedral spires & colonnade
    ctx.drawImage(spiresC, 0, 0);

    // 6. Mid drifting cumulus banks
    drawTiled(ctx, cloudMidC, t * 5.2, 156);

    // 7. Foreground cloud sea framing bottom of viewport
    drawTiled(ctx, cloudNearC, t * 8.8, 202);

    // 8. Deterministic gently rising golden light motes & serene ivory sparkles
    ctx.save();
    for (let i = 0; i < MOTES.length; i++) {
      const m = MOTES[i];
      const y = H0 - (((H0 - m.y0 + t * m.vy) % (H0 + 16)) + (H0 + 16)) % (H0 + 16) + 8;
      const x = ((m.x0 + Math.sin(t * m.swaySpd + m.phase) * m.swayAmp) % W0 + W0) % W0;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + m.phase * 2.1);
      const a = m.alpha * tw;
      ctx.fillStyle = m.kind === 0
        ? `rgba(255,240,178,${a.toFixed(3)})`
        : `rgba(255,253,246,${a.toFixed(3)})`;
      ctx.fillRect(Math.round(x), Math.round(y), m.sz, m.sz);
    }
    ctx.restore();

    // 9. Gentle luminous corner framing (no dark gloom)
    const vg = ctx.createRadialGradient(W0 * 0.5, H0 * 0.46, 118, W0 * 0.5, H0 * 0.46, 296);
    vg.addColorStop(0, 'rgba(255,250,235,0)');
    vg.addColorStop(1, 'rgba(72,88,130,0.16)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W0, H0);
  }

  function drawTitleLogo(ctx, t) {
    const ti = (typeof Engine !== 'undefined' && Engine && Engine.imgs && Engine.imgs.txt_title) || null;
    if (!ti || !ti.width) return;
    const tx = Math.round(W0 / 2 - ti.width / 2);
    const ty = 14;

    // Soft warm drop-shadow so the golden gothic logo pops crisply over the bright sky
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(ti, tx, ty + 2);
    ctx.restore();

    // Soft celestial golden halo behind the logo
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.15);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.14 + 0.10 * pulse;
    ctx.drawImage(ti, tx - 1, ty);
    ctx.drawImage(ti, tx + 1, ty);
    ctx.drawImage(ti, tx, ty - 1);
    ctx.drawImage(ti, tx, ty + 1);
    ctx.restore();

    // Crisp logo
    ctx.drawImage(ti, tx, ty);

    // Gentle slow celestial sheen gliding across the gold lettering
    if (!sheenC || sheenSrc !== ti) {
      sheenC = document.createElement('canvas');
      sheenC.width = ti.width; sheenC.height = ti.height;
      sheenCtx = sheenC.getContext('2d');
      sheenCtx.imageSmoothingEnabled = false;
      sheenSrc = ti;
    }
    const phase = (t * 0.15) % 1.9;
    if (phase < 1.2) {
      sheenCtx.clearRect(0, 0, ti.width, ti.height);
      sheenCtx.globalCompositeOperation = 'source-over';
      sheenCtx.drawImage(ti, 0, 0);
      sheenCtx.globalCompositeOperation = 'source-atop';
      const bx = (phase - 0.2) * ti.width;
      const sg = sheenCtx.createLinearGradient(bx, 0, bx + 44, 10);
      sg.addColorStop(0, 'rgba(255,252,230,0)');
      sg.addColorStop(0.5, 'rgba(255,255,245,0.58)');
      sg.addColorStop(1, 'rgba(255,252,230,0)');
      sheenCtx.fillStyle = sg;
      sheenCtx.fillRect(0, 0, ti.width, ti.height);
      sheenCtx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.50;
      ctx.drawImage(sheenC, tx, ty);
      ctx.restore();
    }

    // Subtle best-stage badge only if player has recorded a run
    if (typeof RUN !== 'undefined' && RUN && RUN.best > 0 && typeof text === 'function') {
      const bStr = 'BEST DESCENT: STAGE ' + RUN.best;
      const bw = bStr.length * 8 + 14;
      const bx = Math.round(W0 / 2 - bw / 2), by = ty + ti.height + 4;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 26, 48, 0.62)';
      ctx.fillRect(bx, by, bw, 12);
      ctx.strokeStyle = 'rgba(245, 214, 130, 0.65)';
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 11);
      ctx.restore();
      text(ctx, bStr, W0 / 2, by + 2, '#fff0be', 'center');
    }
  }

  function drawMenuPanel(ctx, t) {
    const TM = window.M12 && M12.TM;
    const MENU = window.M12 && M12.MENU;
    if (!TM || !MENU || !MENU.length) return;

    const cx = Math.round(W0 / 2); // 240 — dead center!
    const y0 = TM.y0, rh = TM.rh, n = MENU.length;
    const w = 178, h = n * rh + 14;
    const x = cx - Math.floor(w / 2), y = y0 - 8;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1);

    ctx.save();
    // Soft outer celestial glow behind panel
    ctx.fillStyle = 'rgba(255, 248, 224, 0.22)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

    // Refined deep-twilight translucent frosted glass backing (effortless contrast over bright heaven!)
    ctx.fillStyle = 'rgba(18, 24, 46, 0.80)';
    ctx.fillRect(x, y, w, h);

    // Crisp warm gold outer border + subtle inner ivory hairline
    ctx.strokeStyle = `rgba(245, 212, 128, ${(0.78 + 0.16 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.strokeStyle = 'rgba(255, 248, 226, 0.24)';
    ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);

    // Ornate pixel-art gold corner ticks
    ctx.fillStyle = '#ffe48e';
    const tick = (px, py, dx, dy) => {
      ctx.fillRect(px, py, 7 * dx, 1);
      ctx.fillRect(px, py, 1, 7 * dy);
    };
    tick(x + 2, y + 2, 1, 1);
    tick(x + w - 3, y + 2, -1, 1);
    tick(x + 2, y + h - 3, 1, -1);
    tick(x + w - 3, y + h - 3, -1, -1);
    ctx.restore();

    // Menu rows
    for (let i = 0; i < n; i++) {
      const m = MENU[i];
      const yy = y0 + i * rh;
      const on = i === TM.sel;
      if (on) {
        const ha = 0.28 + 0.12 * pulse;
        ctx.fillStyle = `rgba(245, 206, 112, ${ha.toFixed(3)})`;
        ctx.fillRect(x + 6, yy - 1, w - 12, Math.max(9, rh));
        ctx.fillStyle = '#ffe48a';
        ctx.fillRect(x + 6, yy - 1, 2, Math.max(9, rh));
        ctx.fillRect(x + w - 8, yy - 1, 2, Math.max(9, rh));
      }
      const lab = m.id === 'play' && M12.mode ? 'NEW RUN - ' + M12.mode().l : m.l;
      text(ctx, (on ? '> ' : '') + lab + (on ? ' <' : ''), cx, yy, on ? '#fff5c0' : '#edf0ff', 'center');
    }

    // Readable footer hint pill below the panel (8px per glyph so text never overflows box)
    let foot = '', fCol = '#f0e6c8';
    if (TM.sel === 0 && M12.mode && !(TM.msgT > 0)) {
      foot = '< > ' + M12.mode().d;
      fCol = '#ffe8a8';
    } else if (TM.msgT > 0) {
      foot = TM.msg;
      fCol = '#ffb098';
    } else {
      const pad = typeof G !== 'undefined' && G.inputMode === 'pad';
      foot = pad
        ? (window.M15PAD && M15PAD.xb() ? 'D-PAD choose   A select' : 'D-PAD choose   CROSS select')
        : 'UP/DOWN choose   ENTER select';
    }
    if (foot) {
      const footY = Math.min(H0 - 12, y + h + 3);
      const fw = Math.min(W0 - 20, foot.length * 8 + 16);
      ctx.save();
      ctx.fillStyle = 'rgba(18, 24, 46, 0.76)';
      ctx.fillRect(Math.round(cx - fw / 2), footY - 1, fw, 11);
      ctx.strokeStyle = 'rgba(245, 212, 128, 0.40)';
      ctx.strokeRect(Math.round(cx - fw / 2) + 0.5, footY - 0.5, fw - 1, 10);
      ctx.restore();
      text(ctx, foot, cx, footY + 1, fCol, 'center');
    }
  }

  function drawControlsPanel(ctx) {
    const cx = Math.round(W0 / 2);
    const pad = typeof G !== 'undefined' && G.inputMode === 'pad';
    const rows = pad
      ? [
          ['L STICK', 'move'],
          ['R STICK', 'look'],
          ['R2', 'sword combo'],
          ['L2', 'off-hand: whip / shield'],
          ['TRIANGLE', 'swap whip / shield'],
          ['CIRCLE', 'roll'],
          ['CROSS / L3', 'jump / sprint'],
          ['SQUARE', 'holy sidearm'],
          ['OPTIONS', 'pause / settings'],
        ]
      : [
          ['W A S D', 'move'],
          ['MOUSE', 'look'],
          ['LMB', 'sword combo'],
          ['RMB', 'off-hand: whip / shield'],
          ['Q', 'swap whip / shield'],
          ['SHIFT', 'sprint / roll'],
          ['SPACE', 'jump'],
          ['F', 'holy sidearm / crossbow'],
          ['ESC', 'pause / settings'],
        ];
    const pw = 316, ph = rows.length * 12 + 34;
    const px = Math.round(cx - pw / 2), py = Math.round(H0 / 2 - ph / 2 + 28);

    ctx.save();
    ctx.fillStyle = 'rgba(18, 24, 46, 0.84)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(245, 212, 128, 0.85)';
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    ctx.restore();

    text(ctx, 'CONTROLS  -  ESC / ENTER back', cx, py + 7, '#ffe89a', 'center');
    let yy = py + 24;
    for (let i = 0; i < rows.length; i++) {
      text(ctx, rows[i][0], cx - 10, yy, '#ffe08a', 'right');
      text(ctx, rows[i][1], cx + 8, yy, '#eef2ff', 'left');
      yy += 12;
    }
  }

  function drawTopChrome(ctx) {
    // Preserve gold-trimmed border capstone cosmetic if unlocked
    try {
      if (window.SAVE && SAVE.m20 && SAVE.m20.goldtrim) {
        ctx.save();
        ctx.strokeStyle = '#d8b454'; ctx.lineWidth = 1;
        ctx.strokeRect(3.5, 3.5, W0 - 7, H0 - 7);
        ctx.strokeStyle = '#ffe284';
        ctx.strokeRect(5.5, 5.5, W0 - 11, H0 - 11);
        ctx.fillStyle = '#ffe284';
        ctx.fillRect(3, 3, 5, 5); ctx.fillRect(W0 - 8, 3, 5, 5);
        ctx.fillRect(3, H0 - 8, 5, 5); ctx.fillRect(W0 - 8, H0 - 8, 5, 5);
        ctx.restore();
      }
    } catch (e) { }

    // Preserve controller prompt at top-right if no gamepad is connected (8px/char)
    try {
      if (typeof PAD !== 'undefined' && !PAD.connected && navigator.getGamepads && !(window.OPT && OPT.open)) {
        const s = 'CONTROLLER? PRESS ANY BUTTON';
        const w = s.length * 8 + 12;
        ctx.save();
        ctx.fillStyle = 'rgba(18, 24, 46, 0.74)';
        ctx.fillRect(W0 - w - 6, 4, w, 12);
        ctx.strokeStyle = 'rgba(245, 212, 128, 0.65)';
        ctx.strokeRect(W0 - w - 5.5, 4.5, w - 1, 11);
        ctx.restore();
        text(ctx, s, W0 - 12, 7, '#ffe8a0', 'right');
      }
    } catch (e) { }

    // Preserve TEST BUILD: ALL UNLOCKED stamp when ?kit=all / m20lall is active
    try {
      if (window.M20LALL && M20LALL.on) {
        const x = 10, y = H0 - 22, label = 'TEST BUILD: ALL UNLOCKED';
        ctx.save();
        ctx.fillStyle = 'rgba(18, 24, 46, 0.80)';
        ctx.fillRect(x - 4, y - 2, label.length * 8 + 8, 11);
        ctx.restore();
        text(ctx, label, x, y, '#80ffb0', 'left');
      }
    } catch (e) { }

    // Preserve build tag at bottom-left
    try {
      if (typeof tag === 'function') {
        text(ctx, tag(), 6, H0 - 10, '#445074', 'left');
      }
    } catch (e) { }
  }

  function paintFullTitle(ctx) {
    const t = performance.now() * 0.001;
    const TM = window.M12 && M12.TM;
    drawHeavenBackground(ctx, t);
    if (TM && TM.hide) {
      M.stats.hideFrames++;
      drawTopChrome(ctx);
      return;
    }
    drawTitleLogo(ctx, t);
    if (TM && TM.ctrl) {
      M.stats.ctrlFrames++;
      drawControlsPanel(ctx);
      drawTopChrome(ctx);
      return;
    }
    drawMenuPanel(ctx, t);
    drawTopChrome(ctx);
    M.stats.framesDrawn++;
  }

  // 1) Wrap drawTitle so even when sub-screens (TM.hide / Codex / Settings) are open,
  //    the backdrop beneath them is our peaceful heaven scene (no Baron Kael).
  let titleWrap = null;
  function hookTitle() {
    if (typeof drawTitle !== 'function') return false;
    if (drawTitle === titleWrap) return true;
    const _dt = drawTitle;
    titleWrap = function (ctx) {
      const r = _dt.apply(this, arguments);
      if (typeof G === 'undefined' || G.state !== 'title') return r;
      try { paintFullTitle(ctx); } catch (e) { if (M.err.length < 8) M.err.push(String(e && e.stack || e)); }
      return r;
    };
    Object.assign(titleWrap, _dt);
    titleWrap._fndS67 = 1;
    drawTitle = titleWrap;
    return true;
  }

  // 2) Wrap render so late sctx overlays (like fnds33's off-center menuOverlay at x=222)
  //    cannot paint over our centered heaven title screen.
  //    Zero gameplay overhead: immediately returns when G.state !== 'title'.
  let renderWrap = null;
  function hookRender() {
    if (typeof render !== 'function' || typeof sctx === 'undefined') return false;
    if (render === renderWrap) return true;
    const _r = render;
    renderWrap = function () {
      const r = _r.apply(this, arguments);
      if (typeof G === 'undefined' || G.state !== 'title') return r;
      if (window.OPT && OPT.open) return r;
      if (window.M9 && M9.codex) return r;
      const TM = window.M12 && M12.TM;
      if (TM && TM.hide) return r;
      try {
        sctx.save();
        sctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        paintFullTitle(sctx);
        sctx.restore();
      } catch (e) {
        if (M.err.length < 8) M.err.push(String(e && e.stack || e));
      }
      return r;
    };
    Object.assign(renderWrap, _r);
    renderWrap._fndS67 = 1;
    render = renderWrap;
    return true;
  }

  // Centered menu mouse hitbox sync (cx=240 -> x=151..329); m12a handles 220..360,
  // so we cover the left extension 151..220 on title screen only (zero gameplay cost).
  function onMouseMove() {
    if (typeof G === 'undefined' || G.state !== 'title') return;
    if (window.OPT && OPT.open) return;
    const TM = window.M12 && M12.TM, MENU = window.M12 && M12.MENU;
    if (!TM || !MENU || TM.hide || TM.ctrl || !window.OPT) return;
    const mx = OPT.mx, my = OPT.my;
    if (mx >= 151 && mx < 220 && my >= TM.y0 - 2 && my < TM.y0 - 2 + MENU.length * TM.rh) {
      const hov = Math.floor((my - TM.y0 + 2) / TM.rh);
      if (hov >= 0 && hov < MENU.length) TM.sel = hov;
    }
  }
  function onMouseDown(e) {
    if (e && e.button !== 0) return;
    if (typeof G === 'undefined' || G.state !== 'title') return;
    if (window.OPT && OPT.open) return;
    const TM = window.M12 && M12.TM, MENU = window.M12 && M12.MENU;
    if (!TM || !MENU || TM.hide || TM.ctrl || !window.OPT) return;
    const mx = OPT.mx, my = OPT.my;
    if (mx >= 151 && mx < 220 && my >= TM.y0 - 2 && my < TM.y0 - 2 + MENU.length * TM.rh) {
      const hov = Math.floor((my - TM.y0 + 2) / TM.rh);
      if (hov >= 0 && hov < MENU.length && M12.activate) {
        TM.sel = hov;
        M.stats.clicksHandled++;
        M12.activate(MENU[hov].id);
      }
    }
  }

  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('mousedown', onMouseDown, { passive: true });

  // Hook immediately and re-assert outermost position for 4s (after fnds33's 2.4s/2.6s poll)
  hookTitle();
  hookRender();
  let ticks = 0;
  const keepOutermost = setInterval(() => {
    hookTitle();
    hookRender();
    if (++ticks >= 16) clearInterval(keepOutermost);
  }, 250);
})();
