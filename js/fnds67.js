'use strict';
// ===== fndS67b: Dark Gothic Prelude Main Menu (no Baron Kael, no characters) =====
// fndS67a replaced the dark chapel / Baron Kael title backdrop with a bright dawn "heaven".
// The owner found that too cheerful ("way too happy"), so fndS67b keeps the character-free,
// centered layout but turns the backdrop into a dark, brooding gothic prelude:
// a dithered midnight sky with a pale cold moon and faint stars, a muted blood-dusk band low on
// the horizon, dark cathedral / ruined-abbey silhouettes rising out of cold low mist,
// three slow layers of storm-dark clouds with cold silver rim-light, faint pale moonbeams
// breathing through the mist, drifting ash and mist motes with a few dying embers.
// Runs ONLY while G.state === 'title'; zero per-frame work during gameplay.
// Deterministic hashing only; zero per-frame allocations.
// Master kill switch: ?fndS67=0 (restores exact fndS66a title screen).
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = /[?&]fndS67=0(&|$)/.test(Q);

  const M = window.FNDS67 = {
    v: 'fndS67b',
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

  // Pre-allocated deterministic drifting ash (falling), cold mist (slow lateral) and dying embers (rising)
  const MOTES = [];
  for (let i = 0; i < 46; i++) {
    const k = h01(i * 103 + 29);
    const kind = k < 0.18 ? 2 : (k < 0.55 ? 1 : 0); // 0 ash, 1 mist, 2 ember
    MOTES.push({
      x0: h01(i * 17 + 3) * W0,
      y0: h01(i * 29 + 11) * H0,
      vy: kind === 2 ? -(2.0 + h01(i * 41 + 7) * 3.5) : (kind === 1 ? (0.6 + h01(i * 41 + 7) * 1.2) : (3.0 + h01(i * 41 + 7) * 5.0)),
      vx: kind === 1 ? (3.0 + h01(i * 43 + 5) * 4.0) : (kind === 0 ? -1.2 - h01(i * 47 + 9) * 1.6 : 0),
      swayAmp: 2 + h01(i * 53 + 13) * 5,
      swaySpd: 0.35 + h01(i * 67 + 19) * 0.6,
      phase: h01(i * 79 + 23) * TAU,
      sz: (kind === 1 && h01(i * 97 + 5) < 0.4) ? 2 : 1,
      kind,
      alpha: kind === 2 ? (0.30 + h01(i * 113 + 31) * 0.40) : (kind === 1 ? (0.10 + h01(i * 113 + 31) * 0.14) : (0.22 + h01(i * 113 + 31) * 0.30)),
    });
  }

  // Pre-allocated diagonal pale moonbeams, slanting down from the moon side (upper left); faint, slowly breathing
  const RAYS = [
    { xTop:  84, wTop: 16, xBot: 150, wBot: 54, spd: 0.21, ph: 0.0, base: 0.030, amp: 0.014 },
    { xTop:  92, wTop: 22, xBot: 214, wBot: 66, spd: 0.17, ph: 1.4, base: 0.026, amp: 0.012 },
    { xTop:  76, wTop: 12, xBot:  92, wBot: 44, spd: 0.25, ph: 2.8, base: 0.024, amp: 0.012 },
    { xTop:  98, wTop: 18, xBot: 300, wBot: 70, spd: 0.19, ph: 4.1, base: 0.020, amp: 0.010 },
    { xTop:  70, wTop: 10, xBot:  22, wBot: 40, spd: 0.23, ph: 5.3, base: 0.022, amp: 0.010 },
  ];

  // Midnight sky stops: near-black obsidian zenith -> deep indigo -> slate -> cold moonlit slate,
  // with a muted, dying blood-dusk band just above the horizon, sinking back into cold dark at the bottom.
  const SKY_STOPS = [
    [0.00,   4,   5,  11],
    [0.18,   7,   9,  20],
    [0.38,  12,  15,  30],
    [0.56,  18,  22,  40],
    [0.70,  26,  31,  50],
    [0.80,  36,  36,  52],
    [0.87,  52,  30,  36],
    [0.93,  40,  24,  30],
    [1.00,  14,  14,  22],
  ];

  const MOON_X = 52, MOON_Y = 40, MOON_R = 13;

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
    for (let y = 0; y < H0; y++) {
      const ty = y / (H0 - 1);
      const base = sampleSky(ty);
      for (let px = 0; px < W0; px++) {
        // Cold lunar halo around the pale moon
        const dx = (px - MOON_X) * 1.0, dy = (y - MOON_Y) * 1.0;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const halo = Math.max(0, 1 - dist / 120);
        const hg = halo * halo * halo;
        // Faint cold horizon glow, slightly stronger toward the moon side
        const hz = Math.max(0, 1 - Math.abs(y - 196) / 40) * (0.6 + 0.4 * (1 - px / W0));
        const bayer = (BAYER4[(y & 3) * 4 + (px & 3)] / 16 - 0.5) * 5;
        let r = base[1] + hg * 34 + hz * 6 + bayer;
        let g = base[2] + hg * 38 + hz * 8 + bayer;
        let b = base[3] + hg * 48 + hz * 12 + bayer;
        r = Math.max(0, Math.min(255, Math.round(r / 3) * 3));
        g = Math.max(0, Math.min(255, Math.round(g / 3) * 3));
        b = Math.max(0, Math.min(255, Math.round(b / 3) * 3));
        const idx = (y * W0 + px) * 4;
        d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);

    // Cold, faint stars across the upper sky
    for (let i = 0; i < 70; i++) {
      const sx = Math.floor(h01(i * 31 + 5) * W0);
      const sy = Math.floor(2 + h01(i * 47 + 9) * 120);
      const mdx = sx - MOON_X, mdy = sy - MOON_Y;
      if (mdx * mdx + mdy * mdy < 34 * 34) continue;
      const a = 0.18 + h01(i * 59 + 13) * 0.42;
      x.fillStyle = h01(i * 71 + 3) < 0.25 ? `rgba(214,170,150,${a.toFixed(2)})` : `rgba(190,204,232,${a.toFixed(2)})`;
      x.fillRect(sx, sy, 1, 1);
    }

    return c;
  }

  // Moon is drawn after the far cloud layer so drifting storm clouds never swallow it.
  function drawMoon(x) {
    x.save();
    // Pale cold moon with a soft halo, faint maria, and a thin crescent shade on its lower-right
    x.fillStyle = 'rgba(150,168,204,0.10)';
    x.beginPath(); x.arc(MOON_X, MOON_Y, MOON_R + 9, 0, TAU); x.fill();
    x.fillStyle = 'rgba(170,186,216,0.14)';
    x.beginPath(); x.arc(MOON_X, MOON_Y, MOON_R + 4, 0, TAU); x.fill();
    x.fillStyle = '#c8d2e4';
    x.beginPath(); x.arc(MOON_X, MOON_Y, MOON_R, 0, TAU); x.fill();
    x.fillStyle = '#aab6cc';
    x.fillRect(MOON_X - 6, MOON_Y - 4, 4, 3);
    x.fillRect(MOON_X + 1, MOON_Y + 2, 5, 3);
    x.fillRect(MOON_X - 3, MOON_Y + 6, 3, 2);
    x.fillRect(MOON_X + 4, MOON_Y - 7, 2, 2);
    x.fillStyle = 'rgba(70,80,104,0.34)';
    x.beginPath(); x.arc(MOON_X + 3, MOON_Y + 2, MOON_R - 1, -0.6, 1.9); x.arc(MOON_X - 1, MOON_Y, MOON_R - 2, 1.9, -0.6, true); x.fill();
    x.restore();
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
    // Cold iron finial / cross
    x.fillStyle = rimCol;
    x.fillRect(cx, baseY - h - roofH - 6, 1, 7);
    x.fillRect(cx - 2, baseY - h - roofH - 3, 5, 1);

    // Tall pointed arched lancet windows with a faint, dying ember glow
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

    // Distant jagged mountain / ruin silhouette
    x.fillStyle = 'rgba(14, 16, 28, 0.85)';
    for (let px = 0; px < W0; px += 2) {
      const mh = 18 + Math.sin(px * 0.017) * 10 + Math.sin(px * 0.043 + 1.2) * 6 + Math.cos(px * 0.009) * 8;
      x.fillRect(px, Math.round(baseY - mh), 2, Math.round(mh + 30));
    }

    // Far central ruined cathedral (cold, half-lost in mist)
    const farBody = 'rgba(30, 34, 50, 0.86)';
    const farRim  = 'rgba(104, 118, 150, 0.55)';
    const farShad = 'rgba(10, 11, 18, 0.90)';
    const farWin  = 'rgba(150, 62, 40, 0.55)';

    drawSpire(x, 240, baseY - 4, 26, 52, farBody, farRim, farShad, farWin);
    drawSpire(x, 212, baseY - 2, 14, 36, farBody, farRim, farShad, farWin);
    drawSpire(x, 268, baseY - 2, 14, 36, farBody, farRim, farShad, farWin);
    x.fillStyle = farBody;
    x.fillRect(194, baseY - 28, 92, 28);
    x.fillStyle = farRim;
    x.fillRect(194, baseY - 28, 92, 1);
    x.fillStyle = 'rgba(168, 70, 44, 0.62)';
    x.beginPath(); x.arc(240, baseY - 17, 5, 0, TAU); x.fill();

    // Left gothic cathedral spires & dark colonnade
    const midBody = 'rgba(22, 24, 38, 0.96)';
    const midRim  = 'rgba(120, 134, 168, 0.62)';
    const midShad = 'rgba(6, 7, 12, 0.98)';
    const midWin  = 'rgba(186, 78, 44, 0.70)';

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
      x.fillStyle = 'rgba(140, 60, 40, 0.55)';
      x.fillRect(ax, baseY - 14, 5, 11);
      x.fillRect(ax + 1, baseY - 16, 3, 2);
    }

    // Right gothic cathedral spires & dark colonnade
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
      x.fillStyle = 'rgba(140, 60, 40, 0.55)';
      x.fillRect(ax, baseY - 14, 5, 11);
      x.fillRect(ax + 1, baseY - 16, 3, 2);
    }

    // Cold low mist fade at base so the silhouettes sink into the drifting fog
    const mg = x.createLinearGradient(0, baseY - 24, 0, baseY + 18);
    mg.addColorStop(0, 'rgba(70, 80, 104, 0)');
    mg.addColorStop(1, 'rgba(58, 66, 88, 0.80)');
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
    cloudFarC  = bakeCloudLayer(64,  101, 11, 20, 44, 34, 'rgba(96,106,134,0.40)', 'rgba(26,29,44,0.52)', 'rgba(8,9,16,0.40)', false);
    cloudMidC  = bakeCloudLayer(90,  211, 16, 26, 52, 48, 'rgba(88,98,126,0.46)', 'rgba(20,22,34,0.74)', 'rgba(7,8,13,0.70)', true);
    cloudNearC = bakeCloudLayer(84,  307, 15, 30, 60, 42, 'rgba(70,78,102,0.50)', 'rgba(12,13,21,0.90)', 'rgba(4,4,8,0.88)', true);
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

    // 1. Dithered midnight sky with pale cold moon and faint stars
    ctx.drawImage(skyC, 0, 0);

    // 2. Slow, eerie lunar breathing around the moon
    const breath = 0.5 + 0.5 * Math.sin(t * 0.38);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mg = ctx.createRadialGradient(MOON_X, MOON_Y, 6, MOON_X, MOON_Y, 96);
    mg.addColorStop(0, `rgba(176,192,224,${(0.10 + 0.04 * breath).toFixed(3)})`);
    mg.addColorStop(0.5, `rgba(120,136,176,${(0.04 + 0.02 * breath).toFixed(3)})`);
    mg.addColorStop(1, 'rgba(90,104,146,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, 190, 156);
    ctx.restore();

    // 3. Far high storm clouds, slowly drifting
    drawTiled(ctx, cloudFarC, t * 2.2, 30);

    // 3b. Pale cold moon above the far storm clouds
    drawMoon(ctx);

    // 4. Faint pale moonbeams breathing through the mist
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < RAYS.length; i++) {
      const r = RAYS[i];
      const a = r.base + r.amp * Math.sin(t * r.spd + r.ph);
      if (a <= 0.004) continue;
      const rg = ctx.createLinearGradient(r.xTop, 0, r.xBot, H0);
      rg.addColorStop(0, `rgba(188,202,232,${(a * 1.1).toFixed(3)})`);
      rg.addColorStop(0.55, `rgba(150,164,200,${(a * 0.6).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(120,134,170,0)');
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

    // 5. Dark gothic cathedral / ruined abbey silhouettes rising out of cold mist
    ctx.drawImage(spiresC, 0, 0);

    // 6. Mid storm-cloud bank
    drawTiled(ctx, cloudMidC, t * 4.6, 150);

    // 6b. Low cold ground mist drifting slowly between the mid and near banks
    ctx.save();
    const fg = ctx.createLinearGradient(0, 176, 0, 214);
    const mistPulse = 0.5 + 0.5 * Math.sin(t * 0.27);
    fg.addColorStop(0, 'rgba(96,108,138,0)');
    fg.addColorStop(0.5, `rgba(104,116,146,${(0.16 + 0.05 * mistPulse).toFixed(3)})`);
    fg.addColorStop(1, 'rgba(70,78,102,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 176, W0, 38);
    ctx.restore();

    // 7. Foreground dark fog bank framing the bottom
    drawTiled(ctx, cloudNearC, t * 7.4, 206);

    // 8. Deterministic drifting ash, cold mist wisps and dying embers
    for (let i = 0; i < MOTES.length; i++) {
      const m = MOTES[i];
      const span = H0 + 16;
      let y = (m.y0 + t * m.vy) % span;
      if (y < 0) y += span;
      y -= 8;
      let x = m.x0 + t * m.vx + Math.sin(t * m.swaySpd + m.phase) * m.swayAmp;
      x = ((x % W0) + W0) % W0;
      const tw = 0.5 + 0.5 * Math.sin(t * (m.kind === 2 ? 2.6 : 1.1) + m.phase * 2.1);
      const a = m.alpha * (0.45 + 0.55 * tw);
      if (m.kind === 2) ctx.fillStyle = `rgba(214,96,44,${a.toFixed(3)})`;
      else if (m.kind === 1) ctx.fillStyle = `rgba(140,152,184,${a.toFixed(3)})`;
      else ctx.fillStyle = `rgba(128,132,146,${a.toFixed(3)})`;
      ctx.fillRect(Math.round(x), Math.round(y), m.sz, m.kind === 1 ? 1 : m.sz);
    }

    // 9. Heavy gothic vignette sinking the corners into darkness
    const vg = ctx.createRadialGradient(W0 * 0.5, H0 * 0.46, 96, W0 * 0.5, H0 * 0.46, 290);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.7, 'rgba(2,2,6,0.28)');
    vg.addColorStop(1, 'rgba(0,0,2,0.70)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W0, H0);
  }

  function drawTitleLogo(ctx, t) {
    const ti = (typeof Engine !== 'undefined' && Engine && Engine.imgs && Engine.imgs.txt_title) || null;
    if (!ti || !ti.width) return;
    const tx = Math.round(W0 / 2 - ti.width / 2);
    const ty = 14;

    // Soft dark halo behind the logo so the gold lettering reads crisply against moonlit sky and clouds
    ctx.save();
    const lh = ctx.createRadialGradient(W0 / 2, ty + ti.height / 2, 10, W0 / 2, ty + ti.height / 2, ti.width * 0.62);
    lh.addColorStop(0, 'rgba(2,2,6,0.62)');
    lh.addColorStop(0.6, 'rgba(2,2,6,0.34)');
    lh.addColorStop(1, 'rgba(2,2,6,0)');
    ctx.fillStyle = lh;
    ctx.fillRect(0, 0, W0, ty + ti.height + 30);
    ctx.restore();

    // Deep drop shadow under the golden gothic logo
    ctx.save();
    ctx.globalAlpha = 0.70;
    ctx.drawImage(ti, tx, ty + 2);
    ctx.restore();

    // Faint cold-gold halo behind the logo
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.15);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.10 + 0.08 * pulse;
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
        text(ctx, tag(), 6, H0 - 10, '#7a86a8', 'left');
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
  //    the backdrop beneath them is our dark gothic prelude scene (no Baron Kael).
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
