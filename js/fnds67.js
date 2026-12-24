'use strict';
// ===== fndS67c: Threshold of the Cathedral — first-person gothic entrance main menu =====
// fndS67a (bright dawn "heaven") was too happy; fndS67b (flat midnight sky + silhouettes) was
// "just not good". fndS67c rebuilds the backdrop as a first-person view standing at the threshold
// of THE UNYIELDING's gothic cathedral / crypt entrance, drawn pixel by pixel into a 480x270
// offscreen buffer (the game's internal resolution) and blitted with imageSmoothingEnabled=false:
//   - one-point-perspective entrance hall: weathered carved ashlar side walls with recessed
//     pointed-arch niches, a vaulted ribbed ceiling, engraved flagstone floor
//   - twin iron braziers flanking the hall with animated pixel-art flames, warm amber light
//     pools and bounce on the stone, rising sparks
//   - focal point: a grand pointed gothic gate with a carved archivolt and an iron portcullis
//     half raised, revealing a glowing stained-glass rose window and cool crimson / silver-blue
//     light falling through the bars onto the floor
//   - gentle camera breathing, drifting dust in the light shafts, creeping floor mist
// No characters / no Baron Kael. Title + centered menu select unchanged in layout.
// Runs ONLY while G.state === 'title'; zero per-frame work during gameplay.
// Deterministic hashing only; zero per-frame allocations after warm-up.
// Master kill switch: ?fndS67=0 (restores exact fndS66a title screen).
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = /[?&]fndS67=0(&|$)/.test(Q);

  const M = window.FNDS67 = {
    v: 'fndS67c',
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

  function h01(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  function h2(a, b) { return h01((a | 0) * 73856093 ^ (b | 0) * 19349663); }
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------------- geometry (one-point perspective) ----------------
  const VX = 240, VY = 150;          // vanishing point
  const KX = 720;                   // x = VX + KX * X / Z
  const KY = 700;                   // y = VY + KY * Y / Z
  const XW = 5.0;                    // half width of the hall
  const HC = 4.2;                    // springing height of the vault
  const HR = 2.4;                    // vault rise
  const ZB = 30;                     // depth of the gate wall
  const ZN = KX * XW / VX;           // depth where the side walls leave the screen edge
  const GX0 = -3.0, GX1 = 3.0;       // gate opening half width
  const GSPR = 3.6;                  // gate springing height
  const GAPEX = 6.0;                 // gate apex height
  const GLIFT = 1.35;                // portcullis raised by this much
  const ROSE_Y = 3.55, ROSE_R = 1.35;

  const sx = (X, Z) => VX + KX * X / Z;
  const sy = (Y, Z) => VY - KY * Y / Z;
  function vaultY(X) {
    const u = Math.abs(X) / XW;
    if (u >= 1) return HC;
    // slightly pointed barrel vault
    return HC + HR * Math.pow(1 - Math.pow(u, 1.6), 0.62);
  }
  // gate opening top height at lateral X (pointed arch), -1 if outside opening
  function gateTop(X) {
    if (X <= GX0 || X >= GX1) return -1;
    const u = Math.abs(X) / GX1;
    return GSPR + (GAPEX - GSPR) * Math.pow(1 - u, 0.72);
  }

  // ---------------- palette (sampled from the game's chapel) ----------------
  const WALL = [[170, 109, 35], [163, 106, 33], [150, 94, 30], [138, 86, 28], [122, 78, 26]];
  const MORTAR = [58, 40, 16];
  const FLOOR = [[104, 70, 40], [96, 64, 37], [112, 76, 43], [88, 60, 35]];
  const FLOOR_M = [40, 26, 16];
  const VAULT = [[104, 72, 42], [96, 66, 39], [112, 78, 45]];

  // torch positions (world)
  const TORCH = [
    { X: -4.98, Y: 2.35, Z: 17.0 },
    { X: 4.98, Y: 2.35, Z: 17.0 },
  ];

  let sceneC = null;       // baked static scene (slightly dark; torches animate it)
  let sheenC = null, sheenCtx = null, sheenSrc = null;

  // light frame buffers (low-res light field, W0 x H0 x rgb floats) — allocated once
  let LR = null, LG = null, LB = null;
  let SURF = null;         // surface id per pixel: 0 wall L,1 wall R,2 floor,3 ceil,4 back,5 gate/inside,6 iron

  function idx(x, y) { return y * W0 + x; }

  function bakeScene() {
    const c = document.createElement('canvas');
    c.width = W0; c.height = H0;
    const g = c.getContext('2d');
    const im = g.createImageData(W0, H0);
    const d = im.data;
    SURF = new Uint8Array(W0 * H0);
    LR = new Float32Array(W0 * H0); LG = new Float32Array(W0 * H0); LB = new Float32Array(W0 * H0);

    // screen rows of ceiling/floor edges
    for (let y = 0; y < H0; y++) {
      for (let x = 0; x < W0; x++) {
        const px = x + 0.5, py = y + 0.5;
        let r = 0, gg = 0, b = 0, surf = 4;
        const ax = px - VX, ay = py - VY;
        // Determine surface by casting: side walls occupy |ax| large.
        // Z where ray hits left/right wall plane X = -+XW:  Z = KX*XW/|ax|
        const Zw = ax !== 0 ? KX * XW / Math.abs(ax) : 1e9;
        // Z where ray hits floor Y=0 (below horizon) : Z = KY*0? floor: y = VY + KY*Yc/Z with Yc = eye? use camera eye height 2.1
        const EYE = 2.1;
        const Zf = ay > 0 ? KY * EYE / ay : 1e9;
        const ZcTop = ay < 0 ? -KY * (vaultY(0) - EYE) / ay : 1e9; // rough
        let Z, X, Y;
        // candidate depths
        const hitWall = Zw < ZB && Zw > 0.5;
        const hitFloor = Zf < ZB;
        // ceiling: solve intersection with vault approximately via iteration
        let Zce = 1e9;
        if (ay < 0) {
          let z = 8;
          for (let it = 0; it < 7; it++) {
            const Xc = ax * z / KX;
            const Yc = EYE - ay * z / KY;
            // move z so that Yc matches vaultY(Xc)
            const target = vaultY(Xc) - EYE;
            if (target <= 0.01) { z = 1e9; break; }
            z = -KY * target / ay;
          }
          Zce = z;
        }
        const hitCeil = Zce < ZB;

        if (hitFloor && (!hitWall || Zf < Zw)) {
          surf = 2; Z = Zf; X = ax * Z / KX; Y = 0;
        } else if (hitCeil && (!hitWall || Zce < Zw)) {
          surf = 3; Z = Zce; X = ax * Z / KX; Y = vaultY(X);
        } else if (hitWall) {
          surf = ax < 0 ? 0 : 1; Z = Zw; X = ax < 0 ? -XW : XW; Y = EYE - ay * Z / KY;
        } else {
          // back wall / gate
          Z = ZB; X = ax * Z / KX; Y = EYE - ay * Z / KY;
          surf = 4;
        }

        let col;
        if (surf === 0 || surf === 1) col = wallTex(Z, Y, surf, X);
        else if (surf === 2) col = floorTex(X, Z);
        else if (surf === 3) col = vaultTex(X, Z);
        else {
          const gt = gateTop(X);
          if (gt > 0 && Y < gt && Y > -0.2) {
            const res = gateTex(X, Y);
            col = res.col; surf = res.surf;
          } else if (Math.abs(X) < XW) {
            col = backTex(X, Y);
            // archivolt band around the gate
          } else {
            col = [20, 12, 10];
          }
        }
        SURF[idx(x, y)] = surf;
        d[idx(x, y) * 4] = col[0]; d[idx(x, y) * 4 + 1] = col[1]; d[idx(x, y) * 4 + 2] = col[2]; d[idx(x, y) * 4 + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    sceneC = c;
    M.stats.baked = true;
  }

  // ashlar courses on side walls; Z runs along the wall
  function wallTex(Z, Y, surf, X) {
    if (Y < -0.05) return [20, 12, 10];
    const courseH = 0.62;
    const row = Math.floor(Y / courseH);
    const fy = Y / courseH - row;
    const len = 1.35;
    const off = (row & 1) ? len * 0.5 : 0;
    const zz = Z + off;
    const col = Math.floor(zz / len);
    const fz = zz / len - col;
    // recessed pointed-arch niches repeating along the wall
    const period = 6.0;
    const zc = ((Z % period) + period) % period - period * 0.5;
    const nicheHalf = 1.45;
    let niche = 0;
    if (Math.abs(zc) < nicheHalf && Y > 0.5) {
      const u = Math.abs(zc) / nicheHalf;
      const top = 2.5 + 1.5 * Math.pow(1 - u, 0.72);
      if (Y < top) niche = 1;
      else if (Y < top + 0.18 && Y > top - 0.0) niche = 2;
    }
    const mortarZ = fz * len * (KX / Z) < 1.1;
    const mortarY = fy * courseH * (KY / Z) < 1.1;
    let base;
    if (mortarZ || mortarY) base = MORTAR;
    else {
      const hsh = h2(col + (surf === 1 ? 77 : 0), row);
      base = WALL[Math.floor(hsh * WALL.length)];
      // bevel: top edge lighter, bottom darker
      if (fy > 0.86) base = [base[0] + 26, base[1] + 20, base[2] + 10];
      if (fy < 0.12) base = [base[0] - 30, base[1] - 24, base[2] - 12];
      // grain
      const gr = h2(Math.floor(Z * 9), Math.floor(Y * 9)) ;
      if (gr > 0.86) base = [base[0] - 14, base[1] - 10, base[2] - 6];
      if (gr < 0.06) base = [base[0] + 12, base[1] + 9, base[2] + 4];
    }
    if (niche === 1) {
      const dk = 0.30 + 0.12 * h2(Math.floor(Z * 5), Math.floor(Y * 5));
      base = [base[0] * dk + 10, base[1] * dk + 6, base[2] * dk + 8];
    }
    // base course / plinth
    if (Y < 0.42) base = [base[0] * 0.72 + 8, base[1] * 0.72 + 5, base[2] * 0.7 + 4];
    // string course
    if (Math.abs(Y - 4.05) < 0.09) base = [base[0] + 30, base[1] + 22, base[2] + 8];
    // depth fog toward the far end
    const fog = clamp01((Z - 12) / 26) * 0.55;
    return [base[0] * (1 - fog) + 14 * fog, base[1] * (1 - fog) + 9 * fog, base[2] * (1 - fog) + 10 * fog];
  }

  function floorTex(X, Z) {
    const tw = 1.25, td = 1.25;
    const row = Math.floor(Z / td);
    const col = Math.floor((X + 10) / tw);
    const fz = Z / td - row, fx = (X + 10) / tw - col;
    const pxZ = td * Z / KY;   // world units per pixel along depth (approx)
    const pxX = tw * Z / KX;
    let base;
    if (fz * td / Math.max(pxZ, 0.001) < 1.0 || fx * tw / Math.max(pxX, 0.001) < 1.0) base = FLOOR_M;
    else {
      base = FLOOR[Math.floor(h2(col, row) * FLOOR.length)];
      if (fz > 0.9) base = [base[0] + 18, base[1] + 13, base[2] + 8];
      const gr = h2(Math.floor(X * 7) + 500, Math.floor(Z * 7));
      if (gr > 0.88) base = [base[0] - 12, base[1] - 9, base[2] - 6];
      // engraved border line inset
      if ((fx > 0.12 && fx < 0.16) || (fz > 0.12 && fz < 0.16)) base = [base[0] - 16, base[1] - 12, base[2] - 8];
    }
    // runner carpet down the middle (deep crimson with gold edges) like the chapel
    if (Math.abs(X) < 1.7 && Z < ZB) {
      if (Math.abs(X) > 1.52) base = [176, 136, 52];
      else {
        const pat = (Math.abs(Math.abs(X) - 0.85) < 0.06) || ((Z % 2.0) < 0.08);
        base = pat ? [120, 22, 30] : [138, 12, 22];
        if (Math.abs(X) < 0.2 && Math.abs((Z % 2.0) - 1.0) < 0.25) base = [170, 130, 50];
      }
    }
    const fog = clamp01((Z - 14) / 22) * 0.45;
    return [base[0] * (1 - fog) + 12 * fog, base[1] * (1 - fog) + 8 * fog, base[2] * (1 - fog) + 10 * fog];
  }

  function vaultTex(X, Z) {
    const row = Math.floor(Z / 1.1);
    const u = X / XW;
    let base = VAULT[Math.floor(h2(Math.floor(X * 1.3) + 90, row) * VAULT.length)];
    // transverse ribs every 5 units
    const zr = ((Z % 5.0) + 5.0) % 5.0;
    if (zr < 0.5) base = [150, 106, 56];
    else if (zr < 0.75) base = [60, 40, 24];
    // longitudinal rib at crown
    if (Math.abs(X) < 0.24) base = [146, 102, 54];
    // diagonal ribs
    const dg = ((Z + Math.abs(X) * 1.2) % 5.0);
    if (dg < 0.3) base = [96, 68, 40];
    const cz = Z / 1.1 - row;
    if (cz < 0.08 && zr >= 0.75) base = [base[0] - 26, base[1] - 20, base[2] - 12];
    const fog = clamp01((Z - 10) / 24) * 0.5;
    return [base[0] * (1 - fog) + 10 * fog, base[1] * (1 - fog) + 7 * fog, base[2] * (1 - fog) + 10 * fog];
  }

  function backTex(X, Y) {
    // ashlar of the gate wall
    const courseH = 0.62, len = 1.3;
    const row = Math.floor(Y / courseH);
    const fy = Y / courseH - row;
    const off = (row & 1) ? len * 0.5 : 0;
    const col = Math.floor((X + off + 10) / len);
    const fx = (X + off + 10) / len - col;
    const Z = ZB;
    let base;
    if (fx * len * KX / Z < 1.2 || fy * courseH * KY / Z < 1.2) base = MORTAR;
    else {
      base = WALL[Math.floor(h2(col + 300, row) * WALL.length)];
      if (fy > 0.86) base = [base[0] + 24, base[1] + 18, base[2] + 8];
      if (fy < 0.12) base = [base[0] - 28, base[1] - 22, base[2] - 10];
    }
    // archivolt: band around gate opening
    const aX = Math.abs(X);
    const gt = gateTop(X);
    // distance outside opening (approx)
    let near = false;
    for (let w = 0.0; w <= 0.55; w += 0.55) {
      const g2 = gateTop(X * (GX1 / (GX1 + w)));
      if (aX < GX1 + w + 0.0 && aX > GX1 - 0.01 && Y < GSPR + 0.6) near = true;
    }
    if (gt < 0 && aX < GX1 + 0.62 && Y < GSPR + 0.1) {
      // jambs
      base = ((Math.floor(Y / 0.62) & 1) ? [150, 100, 40] : [128, 84, 34]);
      if (aX < GX1 + 0.1) base = [70, 46, 22];
    }
    if (gt < 0 && aX >= GX1) {
      const u = (aX - 0.62) / GX1;
      if (u < 1) {
        const top = GSPR + (GAPEX - GSPR) * Math.pow(1 - u, 0.72);
        const u2 = aX / GX1;
        const topIn = GSPR + (GAPEX - GSPR) * Math.pow(Math.max(0, 1 - u2), 0.72);
        if (Y >= GSPR - 0.1 && Y > topIn && Y < top + 0.05) {
          base = ((Math.floor((aX + Y) * 1.6) & 1) ? [156, 104, 42] : [132, 86, 34]);
        }
      }
    }
    if (Y < 0) base = [30, 20, 14];
    return [base[0] * 0.78, base[1] * 0.78, base[2] * 0.8];
  }

  // inside the gate opening: stained-glass rose window, dark sanctum, portcullis
  function gateTex(X, Y) {
    // portcullis
    const barSp = 0.5;
    const bx = ((X - GX0) % barSp + barSp) % barSp;
    const isBar = bx < 0.15;
    const yb = Y - GLIFT;
    const hSp = 1.1;
    const hy = ((yb % hSp) + hSp) % hSp;
    const isH = hy < 0.11 && Y > GLIFT;
    const bottomRail = Y > GLIFT && Y < GLIFT + 0.2;
    if ((isBar && Y > GLIFT - 0.0 && bx < 0.15) || isH || bottomRail) {
      const hi = bx < 0.05;
      return { col: hi ? [96, 92, 100] : [34, 32, 40], surf: 6 };
    }
    // spikes at the bottom of the portcullis
    if (Y <= GLIFT && Y > GLIFT - 0.28 && bx < 0.15) return { col: [40, 38, 46], surf: 6 };

    // background sanctum
    let col = [22, 12, 26];
    // rose window
    const dx = X, dy = Y - ROSE_Y;
    const rr = Math.sqrt(dx * dx + dy * dy);
    if (rr < ROSE_R) {
      const ang = Math.atan2(dy, dx);
      if (rr > ROSE_R - 0.1) col = [40, 34, 40];
      else if (rr < 0.3) col = [255, 220, 90];
      else {
        const petals = 12;
        const seg = Math.floor(((ang + Math.PI) / TAU) * petals);
        const ring = rr < 0.78 ? 0 : 1;
        const pal = ring === 0
          ? [[230, 30, 60], [40, 90, 230], [250, 200, 40], [30, 200, 220]]
          : [[200, 20, 120], [30, 220, 90], [255, 120, 30], [60, 60, 220], [230, 40, 40], [40, 180, 240]];
        col = pal[(seg + ring) % pal.length].slice();
        // leading between petals
        const fa = (((ang + Math.PI) / TAU) * petals) % 1;
        if (fa < 0.08 || fa > 0.92 || Math.abs(rr - 0.78) < 0.035 || Math.abs(rr - 0.3) < 0.03) col = [28, 24, 30];
      }
    } else {
      // lancet windows flanking? subtle tall glow behind
      const v = clamp01(1 - Math.abs(X) / GX1);
      col = [26 + 30 * v * clamp01(Y / 4), 12 + 8 * v, 34 + 30 * v];
      // faint vertical stained lancets
      if (Y > 0.3 && Y < 2.6 && Math.abs(Math.abs(X) - 2.2) < 0.32) {
        const topL = 2.6 - Math.pow(Math.abs(Math.abs(X) - 2.2) / 0.32, 2) * 0.5;
        if (Y < topL) col = (Math.floor(Y * 3) & 1) ? [60, 60, 170] : [150, 30, 60];
      }
    }
    return { col, surf: 5 };
  }

  // ---------------- lighting (per frame, flicker) ----------------
  function flick(t, k) {
    return 0.86 + 0.08 * Math.sin(t * 9.1 + k * 2.3) + 0.04 * Math.sin(t * 17.7 + k * 1.1) + 0.03 * Math.sin(t * 31.3 + k);
  }

  function computeLight(t) {
    const f0 = flick(t, 0), f1 = flick(t, 1);
    const sanctum = 0.92 + 0.08 * Math.sin(t * 0.7);
    for (let y = 0; y < H0; y++) {
      const py = y + 0.5;
      for (let x = 0; x < W0; x++) {
        const i = idx(x, y);
        const px = x + 0.5;
        const ax = px - VX, ay = py - VY;
        const s = SURF[i];
        // reconstruct world pos (approx by surface)
        let X, Y, Z;
        const EYE = 2.1;
        if (s === 2) { Z = KY * EYE / Math.max(ay, 0.01); X = ax * Z / KX; Y = 0; }
        else if (s === 3) { Z = KX * XW / Math.max(Math.abs(ax), 0.01); Z = Math.min(Z, ZB); X = ax * Z / KX; Y = vaultY(X); }
        else if (s === 0 || s === 1) { Z = KX * XW / Math.abs(ax); X = s === 0 ? -XW : XW; Y = EYE - ay * Z / KY; }
        else { Z = ZB; X = ax * Z / KX; Y = EYE - ay * Z / KY; }
        let r = 0.22, g = 0.18, b = 0.19;
        if (s === 2) { r = 0.26; g = 0.21; b = 0.21; }
        if (s === 3) { r = 0.40; g = 0.33; b = 0.32; }
        // torches
        for (let k = 0; k < 2; k++) {
          const T = TORCH[k];
          const f = k ? f1 : f0;
          const dx = X - T.X, dy = Y - T.Y, dz = (Z - T.Z) * 0.8;
          const dd = dx * dx + dy * dy + dz * dz;
          const att = 1 / (1 + dd * 0.11);
          let a = att * f * 1.55;
          if ((k === 0 && s === 1) || (k === 1 && s === 0)) a *= 0.55;
          r += a * 1.25; g += a * 0.78; b += a * 0.34;
        }
        // sanctum light through the gate: cool-crimson glow on gate surroundings, shafts on floor
        if (s === 5) { r = 1.0 * sanctum; g = 1.0 * sanctum; b = 1.0 * sanctum; }
        else {
          const gx = X / 3.0, gy = (Y - 3.2) / 3.2;
          const gd = gx * gx * 0.7 + gy * gy;
          const ga = 0.55 / (1 + gd * 1.6) * clamp01((ZB + 0.01 - Z) / 1 + 1) * sanctum;
          r += ga * 0.9; g += ga * 0.35; b += ga * 0.75;
        }
        if (s === 2 && Z < ZB) {
          // shaft falling from gate onto floor, widens toward camera
          const spread = 2.6 + (ZB - Z) * 0.10;
          const inS = clamp01((spread - Math.abs(X)) / 0.8);
          const bars = 0.55 + 0.45 * Math.pow(Math.abs(Math.sin(X / spread * 9.42)), 0.5);
          const fade = clamp01((Z - 6) / 16);
          const a = inS * bars * fade * 1.0 * sanctum;
          r += a * 0.85; b += a * 0.95; g += a * 0.35;
        }
        // distance darkening near camera edges
        LR[i] = r; LG[i] = g; LB[i] = b;
      }
    }
  }

  let outC = null, outCtx = null, outIm = null, SRC = null;
  function composeFrame(t) {
    if (!outC) {
      outC = document.createElement('canvas'); outC.width = W0; outC.height = H0;
      outCtx = outC.getContext('2d');
      outIm = outCtx.createImageData(W0, H0);
    }
    computeLight(t);
    if (!SRC) SRC = sceneC.getContext('2d').getImageData(0, 0, W0, H0).data;
    const src = SRC;
    const d = outIm.data;
    for (let i = 0, j = 0; i < W0 * H0; i++, j += 4) {
      d[j] = clamp(src[j] * LR[i], 0, 255);
      d[j + 1] = clamp(src[j + 1] * LG[i], 0, 255);
      d[j + 2] = clamp(src[j + 2] * LB[i], 0, 255);
      d[j + 3] = 255;
    }
    outCtx.putImageData(outIm, 0, 0);
  }

  // ---------------- braziers ----------------
  // pixel-art flame masks (1 char = 1 art pixel), several frames cycled deterministically
  const FLAME = [
    ['.....r......', '.....rr.....', '....ryr.....', '....ryyr..r.', '...ryyyr.rr.', '...ryyyyrry.', '..rryyyyyyr.', '..ryyywyyyr.', '..ryywwwyyr.', '.rryywwwyyyr', '.ryyywwwyyyr', '.ryyywwyyyy.', '..ryyyyyyyr.', '..rryyyyyrr.', '...rrrrr....'],
    ['.......r....', '......rr....', '.....ryr....', '....ryyr....', '....ryyyr.r.', '...ryyyyrrr.', '...ryyyyyyr.', '..rryywyyyr.', '..ryywwwyyr.', '..ryywwwyyyr', '.rryywwwyyyr', '.ryyywwyyyy.', '..ryyyyyyy..', '..rryyyyrr..', '...rrrrr....'],
    ['....r.......', '....rr......', '...ryr......', '...ryyr..r..', '..ryyyyr.rr.', '..ryyyyyrr..', '.rryyyyyyr..', '.ryyywyyyyr.', '.ryywwwyyyr.', '.ryywwwyyyyr', '.ryyywwyyyy.', '..ryywwyyyy.', '..ryyyyyyr..', '...ryyyyrr..', '....rrrr....'],
    ['......r.....', '.....rr..r..', '.....ryr.r..', '....ryyrrr..', '...ryyyyy...', '...ryyyyyr..', '..rryyyyyyr.', '..ryyywyyyr.', '.rryywwwyyr.', '.ryyywwwyyr.', '.ryyywwwyyyr', '..ryyywyyyy.', '..ryyyyyyr..', '...rryyyrr..', '....rrrr....'],
  ];
  const FCOL = { r: '#b82c14', y: '#f58a1c', w: '#ffe58a' };
  function drawBrazier(ctx, k, t, ox, oy) {
    const T = TORCH[k];
    const bx = Math.round(sx(T.X, T.Z)) + ox, by = Math.round(sy(T.Y, T.Z)) + oy;
    const P = 2; // art pixel size
    const dir = k === 0 ? -1 : 1;
    // iron wall bracket: arm into the wall + diagonal brace + stem
    ctx.fillStyle = '#15131a';
    ctx.fillRect(bx + (dir < 0 ? -10 : 4) * P, by + 9 * P, 6 * P, P);
    for (let i = 0; i < 4; i++) ctx.fillRect(bx + dir * (3 + i) * P, by + (10 + i) * P, P, P);
    ctx.fillRect(bx - P, by + 8 * P, 2 * P, 8 * P);
    ctx.fillStyle = '#3a3846';
    ctx.fillRect(bx - P, by + 8 * P, P, 8 * P);
    // bowl (trapezoid)
    ctx.fillStyle = '#23212b';
    ctx.fillRect(bx - 7 * P, by + 5 * P, 14 * P, P);
    ctx.fillRect(bx - 6 * P, by + 6 * P, 12 * P, P);
    ctx.fillRect(bx - 5 * P, by + 7 * P, 10 * P, P);
    ctx.fillRect(bx - 3 * P, by + 8 * P, 6 * P, P);
    ctx.fillStyle = '#5e5a6c';
    ctx.fillRect(bx - 7 * P, by + 5 * P, 14 * P, 1);
    ctx.fillStyle = '#7a3e18';
    ctx.fillRect(bx - 5 * P, by + 5 * P, 10 * P, P);
    // flame
    const fi = Math.floor(t * 10 + k * 1.7 + (h01(Math.floor(t * 7) + k * 13) > 0.6 ? 1 : 0)) % FLAME.length;
    const fr = FLAME[fi];
    const f = flick(t, k);
    const rows = fr.length;
    const top = by + 5 * P - rows * P;
    for (let r = 0; r < rows; r++) {
      const row = fr[r];
      const sway = r < 6 ? Math.round(Math.sin(t * 9 + k * 2 + r * 0.7) * 0.9) : 0;
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = FCOL[ch];
        ctx.fillRect(bx + (c - 6 + sway) * P, top + r * P, P, P);
      }
    }
  }

  // sparks / embers rising from braziers
  const SPARKS = [];
  for (let i = 0; i < 28; i++) SPARKS.push({ k: i & 1, ph: h01(i * 31 + 5), sp: 0.35 + h01(i * 17 + 2) * 0.4, dx: (h01(i * 13 + 9) - 0.5) * 10 });

  // dust motes
  const DUST = [];
  for (let i = 0; i < 40; i++) DUST.push({ x: h01(i * 7 + 1) * W0, y: h01(i * 11 + 4) * H0, sp: 2 + h01(i * 5 + 3) * 4, ph: h01(i * 3 + 8) * TAU });

  function drawHeavenBackground(ctx, t) {
    if (!sceneC) bakeScene();
    composeFrame(t);
    ctx.imageSmoothingEnabled = false;
    // gentle breathing: sub-pixel? keep integer, slow 1px sway
    const ox = Math.round(Math.sin(t * 0.23) * 1.0);
    const oy = Math.round(Math.sin(t * 0.31 + 1.0) * 1.0);
    ctx.drawImage(outC, ox - 1, oy - 1, W0 + 2, H0 + 2);

    // brazier glow halos (additive, dithered-ish)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      const T = TORCH[k];
      const gx = sx(T.X, T.Z) + ox, gy = sy(T.Y + 0.6, T.Z) + oy;
      const f = flick(t, k);
      const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 52 * f);
      rg.addColorStop(0, 'rgba(255,170,70,' + (0.30 * f).toFixed(3) + ')');
      rg.addColorStop(0.4, 'rgba(230,110,30,' + (0.16 * f).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(180,70,20,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(gx - 80, gy - 80, 160, 160);
    }
    ctx.restore();

    drawBrazier(ctx, 0, t, ox, oy);
    drawBrazier(ctx, 1, t, ox, oy);

    // sparks
    for (let i = 0; i < SPARKS.length; i++) {
      const s = SPARKS[i];
      const T = TORCH[s.k];
      const life = (t * s.sp + s.ph) % 1;
      const bx = sx(T.X, T.Z) + ox, by = sy(T.Y + 0.8, T.Z) + oy;
      const x = bx + s.dx * life + Math.sin(t * 3 + i) * 1.5;
      const y = by - life * 34;
      const a = (1 - life) * 0.9;
      ctx.fillStyle = 'rgba(255,' + Math.round(200 - life * 120) + ',80,' + a.toFixed(3) + ')';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }

    // dust motes in the light
    for (let i = 0; i < DUST.length; i++) {
      const m = DUST[i];
      const y = ((m.y - t * m.sp * 0.4) % H0 + H0) % H0;
      const x = m.x + Math.sin(t * 0.4 + m.ph) * 6;
      const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + m.ph * 2);
      const warm = x < 150 || x > 330;
      ctx.fillStyle = warm ? 'rgba(255,210,140,' + (0.18 + 0.3 * tw).toFixed(3) + ')' : 'rgba(220,190,230,' + (0.12 + 0.22 * tw).toFixed(3) + ')';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }

    // floor mist creeping from the gate
    ctx.save();
    const mp = 0.5 + 0.5 * Math.sin(t * 0.25);
    for (let band = 0; band < 3; band++) {
      const yy = 214 + band * 16;
      const mg = ctx.createLinearGradient(0, yy - 8, 0, yy + 10);
      mg.addColorStop(0, 'rgba(150,140,170,0)');
      mg.addColorStop(0.5, 'rgba(150,140,170,' + (0.07 + 0.04 * mp).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(150,140,170,0)');
      ctx.fillStyle = mg;
      const shift = Math.sin(t * 0.2 + band) * 20;
      ctx.fillRect(40 + shift, yy - 8, 400, 18);
    }
    ctx.restore();

    // vignette
    const vg = ctx.createRadialGradient(W0 * 0.5, H0 * 0.5, 110, W0 * 0.5, H0 * 0.5, 300);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.7, 'rgba(4,2,4,0.22)');
    vg.addColorStop(1, 'rgba(2,0,2,0.62)');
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
