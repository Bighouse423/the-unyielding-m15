// ===== fndS79b: Clean articulated weapon swings & whole-sprite warps for all bosses, floor bosses & enemies =====
// Covers:
//   - Stage bosses: s_uknight, s_colossus, s_matriarch, s_witch, s_lich (leaves s_spider to fndS78a, and clean bosses untouched)
//   - Extra & m20 floor bosses: s_m13blackbaron, s_m20forgefather, s_m20gravewarden, s_m20horologist, s_m20huntmaster,
//     s_m20lanista, s_m20matriarch, s_m20oathbound, s_m20osssaint, s_m20roofer, s_m20soulwright, s_m20spire,
//     s_m39abbess (m20thornabbess), s_m20abbot, s_m20ashherald, s_m20assembler, s_m20boghag, s_m20captain,
//     s_m20champion, s_m20cistern, s_m20debtreaper
//   - Regular, elite, floor foes & summons: s_werewolf, s_fzombie, s_azombie, s_royalguard, s_gladiator, s_m13bastion,
//     s_m13butcher, s_m15sexton, s_m20gravedigger, s_m14knell, s_m15ferrum, s_m14penance, s_penitent, s_m38bellringer,
//     s_m13stalker, s_m13leaper, s_m14gargoyle, s_m13abbess, s_m13cantor, s_m14vigil, s_m38hurler, s_m20arbalest,
//     s_m38wraith, s_m20wight, s_m20wisp, s_m38maiden, s_m14houndmaster, s_m20drowned, s_voidshade
// Rebuilds targeted attack frames once at load/bake time. Zero per-frame cost. ?fndS79=0 disables.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS79 = { v: 'fndS79b', on: Q.get('fndS79') !== '0', fixed: [], skipped: [], err: [], ms: 0, passes: 0 };
  if (!M.on) return;
  if (typeof Engine === 'undefined' || !Engine.tex) return;
  const T = Engine.tex;

  // Target configs:
  //   mode: 'art' (clean articulated weapon/arm swing with torso inpaint + shoulder bridge)
  //         'uknight' (central two-handed greatsword lifted cleanly from guard & slashed across)
  //         'dual' (clean dual-arm swing for brawlers/beasts/colossus/assembler without cutting thighs!)
  //         'warp' (smooth whole-sprite warp for winged/wisp/maiden/scroll-caster)
  //   wSide: -1 = weapon on sprite-left (x < cx), +1 = weapon on sprite-right (x > cx), 0 = both arms
  //   px, py: shoulder pivot as fraction of [l..r], [top..bot]
  //   hip: max y-fraction inside torso core (prevents ever cutting legs/thighs!)
  //   core: half-width fraction of torso/leg core protected from limb extraction
  const TARGETS = {
    // ---- Stage Bosses ----
    s_uknight:        { mode: 'uknight', wSide: -1, px: 0.36, py: 0.30, hip: 0.58, core: 0.24 },
    s_colossus:       { mode: 'dual',    wSide: 0,  px: 0.22, py: 0.28, hip: 0.56, core: 0.34 },
    s_matriarch:      { mode: 'warp',    style: 'winged' },
    s_witch:          { mode: 'art',     wSide: 1,  px: 0.66, py: 0.30, hip: 0.62, core: 0.26, staff: 1 },
    s_lich:           { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.62, core: 0.26, staff: 1 },

    // ---- Extra & m20 Floor Bosses ----
    s_m13blackbaron:  { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.64, core: 0.24 },
    s_m20forgefather: { mode: 'art',     wSide: -1, px: 0.32, py: 0.30, hip: 0.60, core: 0.24 },
    s_m20roofer:      { mode: 'art',     wSide: -1, px: 0.28, py: 0.34, hip: 0.60, core: 0.26 },
    s_m20gravewarden: { mode: 'art',     wSide: -1, px: 0.34, py: 0.34, hip: 0.60, core: 0.20, high: 1 },
    s_m20lanista:     { mode: 'art',     wSide: 1,  px: 0.66, py: 0.30, hip: 0.62, core: 0.24 },
    s_m20champion:    { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.60, core: 0.24 },
    s_m20captain:     { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.60, core: 0.24 },
    s_m20debtreaper:  { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.62, core: 0.24 },
    s_m20horologist:  { mode: 'dual',    wSide: 0,  px: 0.28, py: 0.32, hip: 0.60, core: 0.26 },
    s_m20huntmaster:  { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.60, core: 0.24 },
    s_m20abbot:       { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24, staff: 1 },
    s_m20ashherald:   { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24 },
    s_m20assembler:   { mode: 'dual',    wSide: 0,  px: 0.24, py: 0.30, hip: 0.56, core: 0.28 },
    s_m20boghag:      { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.62, core: 0.24, staff: 1 },
    s_m20oathbound:   { mode: 'art',     wSide: -1, px: 0.36, py: 0.30, hip: 0.60, core: 0.24 },
    s_m20osssaint:    { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24 },
    s_m20soulwright:  { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24, staff: 1 },
    s_m20spire:       { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.62, core: 0.24, staff: 1 },
    s_m39abbess:      { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.62, core: 0.24, staff: 1 },
    s_m20matriarch:   { mode: 'warp',    style: 'winged' },
    s_m20cistern:     { mode: 'warp',    style: 'caster' },

    // ---- Regular Enemies, Elites, Floor Foes & Summons ----
    s_werewolf:       { mode: 'dual',    wSide: 0,  px: 0.28, py: 0.32, hip: 0.54, core: 0.26 },
    s_fzombie:        { mode: 'dual',    wSide: 0,  px: 0.30, py: 0.30, hip: 0.54, core: 0.26 },
    s_m13leaper:      { mode: 'dual',    wSide: 0,  px: 0.28, py: 0.32, hip: 0.54, core: 0.26 },
    s_m13butcher:     { mode: 'dual',    wSide: 0,  px: 0.26, py: 0.32, hip: 0.58, core: 0.26 },
    s_m14houndmaster: { mode: 'art',     wSide: -1, px: 0.32, py: 0.32, hip: 0.58, core: 0.26 },
    s_m20drowned:     { mode: 'dual',    wSide: 0,  px: 0.28, py: 0.32, hip: 0.56, core: 0.26 },
    s_azombie:        { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.60, core: 0.24 },
    s_royalguard:     { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24 },
    s_gladiator:      { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.60, core: 0.24 },
    s_m13bastion:     { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.60, core: 0.24 },
    s_m15sexton:      { mode: 'art',     wSide: -1, px: 0.34, py: 0.34, hip: 0.62, core: 0.20, high: 1 },
    s_m20gravedigger: { mode: 'art',     wSide: -1, px: 0.34, py: 0.34, hip: 0.62, core: 0.20, high: 1 },
    s_m14knell:       { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24 },
    s_m15ferrum:      { mode: 'art',     wSide: -1, px: 0.34, py: 0.30, hip: 0.62, core: 0.24 },
    s_m14penance:     { mode: 'art',     wSide: -1, px: 0.32, py: 0.32, hip: 0.60, core: 0.24 },
    s_penitent:       { mode: 'art',     wSide: 1,  px: 0.66, py: 0.32, hip: 0.62, core: 0.24 },
    s_m38bellringer:  { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24 },
    s_m13stalker:     { mode: 'dual',    wSide: 0,  px: 0.30, py: 0.32, hip: 0.58, core: 0.26 },
    s_m38hurler:      { mode: 'art',     wSide: -1, px: 0.32, py: 0.32, hip: 0.58, core: 0.26 },
    s_m20arbalest:    { mode: 'warp',    style: 'caster' },
    s_m38wraith:      { mode: 'art',     wSide: -1, px: 0.34, py: 0.34, hip: 0.64, core: 0.24 },
    s_m20wight:       { mode: 'art',     wSide: -1, px: 0.34, py: 0.32, hip: 0.62, core: 0.24 },
    s_m14gargoyle:    { mode: 'warp',    style: 'winged' },
    s_m13abbess:      { mode: 'warp',    style: 'caster' },
    s_m13cantor:      { mode: 'warp',    style: 'caster' },
    s_m14vigil:       { mode: 'warp',    style: 'caster' },
    s_m20wisp:        { mode: 'warp',    style: 'wisp' },
    s_voidshade:      { mode: 'warp',    style: 'wisp' },
    s_m38maiden:      { mode: 'warp',    style: 'maiden' },
  };

  const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
  const fail = (where, e) => { if (M.err.length < 40) M.err.push(where + ': ' + String(e && e.message || e)); };

  function targetOf(name) {
    if (typeof name !== 'string') return null;
    const at = name.indexOf('@');
    if (at <= 0) return null;
    const spr = name.slice(0, at);
    return TARGETS[spr] ? spr : null;
  }

  const AMP = {
    u0: 0.45, u1: 0.74, u15: 0.88, u2: 1.0,
    s1: 0.82, s12: 0.94, s2: 1.0, s23: 0.92, s3: 0.80,
    r0: 0.62, r1: 0.45, r2: 0.22
  };

  function attackOf(name, spr) {
    const parts = name.slice(spr.length + 1).split('@');
    const first = parts[0];
    if (parts.slice(1).some(p => p !== 's51' && p !== 's56')) return null;
    let family = 'legacy', key = first;
    const m = /^(r21|r24|s51_|f6|m7|m8|a20s)(.*)$/.exec(first);
    if (m) { family = m[1]; key = m[2]; }
    let k = key, fam = '', side = 1;
    const dot = k.indexOf('.');
    if (dot >= 0) { fam = k.slice(0, dot); k = k.slice(dot + 1); }
    if (/L$/.test(fam)) side = -1;
    if (/L$/.test(k)) { side = -1; k = k.slice(0, -1); }
    else if (/R$/.test(k)) { side = 1; k = k.slice(0, -1); }
    fam = fam.replace(/[LR]$/, '');
    let a = 1;
    if (family === 'a20s') k = 's2';
    else if (k === 'a0') k = 'u0';
    else if (k === 'a1') k = 'u2';
    else if (k === 'a1h') k = 'u1';
    else if (k === 'a2') k = 's2';
    else if (k === 'a2h') k = 's1';
    else if (k === 'rc') { k = 'r1'; a = 0.6; }
    else if (k === 'cast') { k = 'u2'; fam = 'ca'; }
    else {
      const mm = /^(th|sw|pl|ca|ov)(W|S)$/.exec(k);
      if (mm) { fam = mm[1]; k = mm[2] === 'W' ? 'u2' : 's2'; }
    }
    if (!(k in AMP)) return null;
    return { k, fam, side, a: a * AMP[k], phase: k[0] };
  }

  const AN_CACHE = Object.create(null);
  function anatomy(spr) {
    const t = T[spr];
    if (!t || !t.d) return null;
    const old = AN_CACHE[spr];
    if (old && old.t === t && old.data === t.d) return old;
    const W = t.w, H = t.h, d = t.d;
    let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if ((d[y * W + x] >>> 24) >= 4) {
        if (y < top) top = y; if (y > bot) bot = y;
        if (x < l) l = x; if (x > r) r = x;
      }
    }
    if (bot < top) return null;
    const edge = [];
    for (let y = top; y <= bot; y++) for (let x = l; x <= r; x++) {
      const i = y * W + x;
      if ((d[i] >>> 24) < 4) continue;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || (d[i - 1] >>> 24) < 4 || (d[i + 1] >>> 24) < 4 ||
        (d[i - W] >>> 24) < 4 || (d[i + W] >>> 24) < 4) edge.push(x, y);
    }
    const A = { t, data: d, W, H, top, bot, l, r, bh: Math.max(1, bot - top), bw: Math.max(1, r - l), cx: (l + r) * 0.5, edge };
    AN_CACHE[spr] = A;
    return A;
  }

  // ---- Clean Articulated Rig Builder (cached once per sprite) ----
  const RIG_CACHE = Object.create(null);
  function buildArtRig(spr, cfg, A) {
    const old = RIG_CACHE[spr];
    if (old && old.data === A.data) return old;
    const W = A.W, H = A.H, d = A.data;
    const hipY = A.top + A.bh * (cfg.hip || 0.60);
    const headY = A.top + A.bh * 0.16;
    const coreHW = A.bw * (cfg.core || 0.24);

    // Build limb mask(s): 1 = primary arm/weapon, 2 = secondary arm (dual mode)
    const lab = new Uint8Array(W * H);
    const limbs = [];

    function extractOneLimb(id, side, pxFrac, pyFrac, isUknight) {
      const px0 = Math.round(A.l + A.bw * pxFrac);
      const py0 = Math.round(A.top + A.bh * pyFrac);
      // Anchor pivot to nearest opaque pixel near shoulder
      let px = px0, py = py0, bestD = 1e9;
      for (let y = Math.max(A.top, py0 - 14); y <= Math.min(A.bot, py0 + 14); y++) {
        for (let x = Math.max(A.l, px0 - 14); x <= Math.min(A.r, px0 + 14); x++) {
          if ((d[y * W + x] >>> 24) < 24) continue;
          const dd = (x - px0) * (x - px0) + (y - py0) * (y - py0);
          if (dd < bestD) { bestD = dd; px = x; py = y; }
        }
      }

      // Candidate zone for this limb/weapon
      const cand = new Uint8Array(W * H);
      for (let y = A.top; y <= A.bot; y++) {
        for (let x = A.l; x <= A.r; x++) {
          const i = y * W + x;
          if ((d[i] >>> 24) < 16 || lab[i]) continue;
          if (isUknight) {
            // Undying Knight: his vertical greatsword on left-center (cx - 0.28*bw .. cx + 0.02*bw) + left shoulder/arm
            const inSword = (y >= A.top + A.bh * 0.30) && (x >= A.cx - A.bw * 0.26) && (x <= A.cx + A.bw * 0.02);
            const inArmL = (y >= A.top + A.bh * 0.20 && y <= A.top + A.bh * 0.52) && (x <= A.cx - A.bw * 0.08);
            if (inSword || inArmL) cand[i] = 1;
          } else {
            const dx = (x - A.cx) * side; // positive on this limb's side
            const topLim = cfg.high ? A.top : headY;
            if (dx >= coreHW * 0.85 && y <= A.bot - 2) {
              if (y <= hipY || dx >= coreHW * 1.12) cand[i] = 1;
            } else if (dx >= coreHW * 0.45 && y >= topLim && y <= hipY * 0.92) {
              cand[i] = 1;
            }
          }
        }
      }

      // Keep only the single 8-connected component (with 2px bridge tolerance for thin chains/hilts)
      // reachable from the shoulder anchor (px, py)
      const q = new Int32Array(W * H);
      const vis = new Uint8Array(W * H);
      let head = 0, tail = 0;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const idx = ny * W + nx;
        if (cand[idx] && !vis[idx]) { vis[idx] = 1; q[tail++] = idx; }
      }
      // If shoulder itself wasn't inside cand, expand slightly outward to grab the arm
      if (tail === 0) {
        for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) {
          const nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const idx = ny * W + nx;
          if (cand[idx] && !vis[idx]) { vis[idx] = 1; q[tail++] = idx; }
        }
      }
      while (head < tail) {
        const cur = q[head++], cx = cur % W, cy = (cur - cx) / W;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (cand[j] && !vis[j]) { vis[j] = 1; q[tail++] = j; }
        }
      }

      const layer = new Uint32Array(W * H);
      let count = 0, lx = W, rx = -1, ty = H, by = -1, farR = 0, tipX = px, tipY = py;
      // Collect shoulder palette colors for solid shoulder bridge
      const shCols = [];
      for (let i = 0; i < W * H; i++) {
        if (!vis[i]) continue;
        lab[i] = id;
        layer[i] = d[i];
        count++;
        const x = i % W, y = (i - x) / W;
        if (x < lx) lx = x; if (x > rx) rx = x;
        if (y < ty) ty = y; if (y > by) by = y;
        const r2 = Math.hypot(x - px, y - py);
        if (r2 > farR) { farR = r2; tipX = x; tipY = y; }
        if (r2 <= 10 && (d[i] >>> 24) >= 180) shCols.push(d[i]);
      }
      const bridgeCol = shCols.length ? shCols[(shCols.length * 0.5) | 0] : d[py * W + px];
      const tipCol = d[tipY * W + tipX] || bridgeCol;
      limbs.push({ id, side, px, py, layer, count, lx, rx, ty, by, farR, tipX, tipY, bridgeCol, tipCol });
    }

    if (cfg.mode === 'uknight') {
      extractOneLimb(1, 1, cfg.px, cfg.py, true);
    } else if (cfg.mode === 'dual') {
      extractOneLimb(1, -1, cfg.px, cfg.py, false);
      extractOneLimb(2,  1, 1 - cfg.px, cfg.py, false);
    } else {
      extractOneLimb(1, cfg.wSide, cfg.px, cfg.py, false);
    }

    // Build cleanly inpainted body (no holes where limb/weapon was extracted!)
    const body = new Uint32Array(W * H);
    for (let i = 0; i < W * H; i++) if (!lab[i]) body[i] = d[i];

    // Inpaint vacated pixels that lie INSIDE the torso/leg silhouette
    function darken(col, f) {
      const a = col >>> 24;
      const r = ((col & 255) * f) | 0;
      const g = (((col >> 8) & 255) * f) | 0;
      const b = (((col >> 16) & 255) * f) | 0;
      return (a << 24) | (b << 16) | (g << 8) | r;
    }

    for (let y = A.top; y <= A.bot; y++) {
      // Find remaining body span on this row
      let bl = W, br = -1;
      for (let x = A.l; x <= A.r; x++) if ((body[y * W + x] >>> 24) >= 16) { if (x < bl) bl = x; if (x > br) br = x; }
      if (br < bl) continue;
      for (let x = A.l; x <= A.r; x++) {
        const i = y * W + x;
        if (!lab[i]) continue;
        // Only fill tight interior slots (mirror from symmetric torso/armor so there are ZERO horizontal streak bands!)
        const insideSpan = (x >= bl && x <= br);
        const nearSocket = (y >= A.top + A.bh * 0.20 && y <= hipY && Math.abs(x - A.cx) <= coreHW * 0.95);
        if (!insideSpan && !nearSocket) continue;
        let fill = 0;
        // First try symmetric mirror across A.cx (produces natural pixel-art armor/robe texture with zero horizontal streaks!)
        const mx = Math.round(A.cx * 2 - x);
        if (mx >= 0 && mx < W && (body[y * W + mx] >>> 24) >= 40) {
          fill = darken(body[y * W + mx], 0.92);
        }
        if (!fill && insideSpan) {
          const dir = x < A.cx ? 1 : -1;
          for (let step = 1; step <= 12; step++) {
            const nx = x + dir * step;
            if (nx >= 0 && nx < W && (body[y * W + nx] >>> 24) >= 40) { fill = darken(body[y * W + nx], 0.88); break; }
          }
        }
        if (fill) body[i] = fill;
      }
    }

    const rig = { data: A.data, body, limbs, lab };
    RIG_CACHE[spr] = rig;
    return rig;
  }

  function offsetOf(name, tex, A) {
    try {
      if (window.FNDS74 && typeof FNDS74._offset === 'function') {
        const o = FNDS74._offset(name);
        if (o && isFinite(o.ox) && isFinite(o.oy)) return o;
      }
    } catch (e) { }
    return { ox: (tex.w - A.W) / 2, oy: tex.h - A.H };
  }

  function topClear(t) {
    const W = t.w, d = t.d;
    for (let y = 0; y < Math.min(2, t.h); y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) return false;
    return true;
  }
  function topClearOut(out, fw, fh) {
    for (let y = 0; y < Math.min(2, fh); y++) for (let x = 0; x < fw; x++) if ((out[y * fw + x] >>> 24) > 24) return false;
    return true;
  }

  // ---- Mode 1 Renderer: Clean Articulated Swing (body lean + rotated limb + shoulder bridge + subtle tip arc) ----
  function renderArticulated(spr, cfg, A, rig, atk, fw, fh, ox, oy, kScale) {
    const W = A.W, H = A.H;
    const out = new Uint32Array(fw * fh);
    const a = atk.a * kScale;
    const isOv = atk.fam === 'ov' || atk.fam === 'pl';
    const isStaff = !!cfg.staff;

    // Subtle grounded body drive (lean back on windup, lunge forward on strike)
    const dir = cfg.wSide || atk.side;
    let bodyLean = 0, bodyCrouch = 0, bodyRear = 0;
    if (atk.phase === 'u') {
      bodyLean = -0.10 * dir * a; bodyRear = 0.05 * a;
    } else if (atk.phase === 's') {
      bodyLean = 0.14 * dir * a; bodyCrouch = 0.07 * a;
    } else {
      bodyLean = 0.06 * dir * a; bodyCrouch = 0.03 * a;
    }

    // 1. Render cleanly warped body (feet planted!)
    const bSrc = rig.body;
    for (let Y = 0; Y < fh; Y++) {
      const y = Y - oy;
      if (y < -12 || y >= H + 12) continue;
      const v = Math.max(0, Math.min(1, (A.bot - y) / A.bh));
      const bend = ss(0.04, 0.96, v);
      const sy = Math.round(y + bodyRear * A.bh * bend - bodyCrouch * A.bh * 0.55 * bend);
      if (sy < 0 || sy >= H) continue;
      const dxShift = bodyLean * A.bw * bend;
      for (let X = 0; X < fw; X++) {
        const sx = Math.round(X - ox - dxShift);
        if (sx < 0 || sx >= W) continue;
        const c = bSrc[sy * W + sx];
        if ((c >>> 24) >= 16) out[Y * fw + X] = c;
      }
    }

    // Helper: stamp a solid disk for shoulder bridge (always welded to body!)
    function stampDisk(cx, cy, rad, col) {
      const r2 = rad * rad;
      const x0 = Math.max(0, Math.floor(cx - rad)), x1 = Math.min(fw - 1, Math.ceil(cx + rad));
      const y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(fh - 1, Math.ceil(cy + rad));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) out[y * fw + x] = col;
      }
    }

    // 2. Render each articulated limb around its warped shoulder pivot
    for (const L of rig.limbs) {
      if (L.count < 20) continue;
      const vP = Math.max(0, Math.min(1, (A.bot - L.py) / A.bh));
      const bP = ss(0.04, 0.96, vP);
      const pivX = L.px + ox + bodyLean * A.bw * bP;
      const pivY = L.py + oy - bodyRear * A.bh * bP + bodyCrouch * A.bh * 0.55 * bP;

      // Compute dramatic swing angle (radians, positive = CW in screen coords)
      // For left-side weapon (L.side === -1): windup raises UP/OUT (CW: +ang), strike slashes DOWN/ACROSS (CCW: -ang)
      // For right-side weapon (L.side === +1): windup raises UP/OUT (CCW: -ang), strike slashes DOWN/ACROSS (CW: +ang)
      let ang = 0;
      const sgn = -L.side; // +1 for left-side weapon, -1 for right-side weapon
      if (cfg.mode === 'uknight') {
        // Greatsword on left-center: windup swings sword HIGH up & out left (+CW), strike slashes hard down & across right (-CCW)!
        if (atk.phase === 'u') ang = (isOv ? 1.75 : 1.38) * a;
        else if (atk.phase === 's') ang = -(atk.k === 's1' ? 0.58 : atk.k === 's3' ? 1.18 : 0.92) * a;
        else ang = -0.38 * a;
      } else if (cfg.mode === 'dual') {
        // Dual-arm brawler/colossus/werewolf: both arms raise HIGH overhead on windup, slam DOWN & IN on strike!
        if (atk.phase === 'u') ang = sgn * (isOv ? 1.55 : 1.25) * a;
        else if (atk.phase === 's') ang = -sgn * (atk.k === 's3' ? 0.95 : 0.78) * a;
        else ang = -sgn * 0.35 * a;
      } else {
        // Single-weapon melee or staff caster
        const uMax = isStaff ? 0.92 : (isOv ? 1.65 : 1.38);
        const sMax = isStaff ? 0.72 : (isOv ? 1.15 : 1.05);
        if (atk.phase === 'u') ang = sgn * uMax * a;
        else if (atk.phase === 's') ang = -sgn * (atk.k === 's1' ? sMax * 0.72 : atk.k === 's3' ? sMax * 1.08 : sMax) * a;
        else ang = -sgn * (sMax * 0.42) * a;
      }

      // Clamp angle if weapon tip would exit canvas or touch top 2 rows
      const cosA = Math.cos(ang), sinA = Math.sin(ang);
      // Paint solid shoulder socket bridge first so limb is 100% welded to torso
      const brRad = Math.max(4, Math.min(9, A.bw * 0.055));
      stampDisk(pivX, pivY, brRad, L.bridgeCol);

      // Inverse-rotate bounding box of rotated limb
      const corners = [[L.lx, L.ty], [L.rx, L.ty], [L.lx, L.by], [L.rx, L.by]];
      let minX = fw, maxX = -1, minY = fh, maxY = -1;
      for (const [cx, cy] of corners) {
        const dx = cx - L.px, dy = cy - L.py;
        const rx = pivX + dx * cosA - dy * sinA;
        const ry = pivY + dx * sinA + dy * cosA;
        if (rx < minX) minX = rx; if (rx > maxX) maxX = rx;
        if (ry < minY) minY = ry; if (ry > maxY) maxY = ry;
      }
      const x0 = Math.max(0, Math.floor(minX) - 1), x1 = Math.min(fw - 1, Math.ceil(maxX) + 1);
      const y0 = Math.max(0, Math.floor(minY) - 1), y1 = Math.min(fh - 1, Math.ceil(maxY) + 1);
      const layer = L.layer;
      for (let Y = y0; Y <= y1; Y++) {
        const dy = Y - pivY;
        for (let X = x0; X <= x1; X++) {
          const dx = X - pivX;
          const sx = Math.round(L.px + dx * cosA + dy * sinA);
          const sy = Math.round(L.py - dx * sinA + dy * cosA);
          if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
          const c = layer[sy * W + sx];
          if ((c >>> 24) >= 16) out[Y * fw + X] = c;
        }
      }

      // On strike frames (s2/s3), draw a tidy, connected 2px motion trail directly behind the weapon tip
      if (atk.phase === 's' && (atk.k === 's2' || atk.k === 's3') && !isStaff && L.farR > 22) {
        const tipDx = L.tipX - L.px, tipDy = L.tipY - L.py;
        const steps = 14;
        const trailSpan = -sgn * 0.42 * a;
        const tr = (L.tipCol & 255), tg = ((L.tipCol >> 8) & 255), tb = ((L.tipCol >> 16) & 255);
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          const ta = ang - trailSpan * f;
          const tc = Math.cos(ta), ts = Math.sin(ta);
          const tx = Math.round(pivX + tipDx * tc - tipDy * ts);
          const ty = Math.round(pivY + tipDx * ts + tipDy * tc);
          const alpha = Math.round(150 * (1 - f * 0.85));
          const col = (alpha << 24) | (Math.min(255, tb + 40) << 16) | (Math.min(255, tg + 40) << 8) | Math.min(255, tr + 40);
          for (let oy2 = -1; oy2 <= 1; oy2++) for (let ox2 = -1; ox2 <= 1; ox2++) {
            const px2 = tx + ox2, py2 = ty + oy2;
            if (px2 >= 0 && py2 >= 2 && px2 < fw && py2 < fh && (out[py2 * fw + px2] >>> 24) < 40) {
              out[py2 * fw + px2] = col;
            }
          }
        }
      }
    }
    return out;
  }

  // ---- Mode 2 Renderer: Smooth Whole-Sprite Warp (for winged, wisp, maiden, scroll-caster) ----
  const D = new Float64Array(2);
  function poseForWarp(style, atk) {
    const a = atk.a, side = atk.side;
    const P = { side, hover: 0, lean: 0, rear: 0, crouch: 0, spread: 0, armX: 0, armY: 0, wingY: 0, bob: 0 };
    if (style === 'winged') {
      P.hover = 1;
      if (atk.phase === 'u') { P.rear = 0.14 * a; P.spread = 0.16 * a; P.wingY = -0.19 * a; P.lean = -0.14 * side * a; P.bob = -0.05 * a; }
      else if (atk.phase === 's') { P.crouch = 0.12 * a; P.spread = -0.06 * a; P.wingY = 0.19 * a; P.lean = 0.22 * side * a; P.bob = 0.05 * a; }
      else { P.crouch = 0.05 * a; P.wingY = 0.06 * a; P.lean = 0.09 * side * a; }
    } else if (style === 'wisp') {
      P.hover = 1;
      if (atk.phase === 'u') { P.rear = 0.12 * a; P.spread = 0.14 * a; P.lean = -0.18 * side * a; P.bob = -0.06 * a; }
      else if (atk.phase === 's') { P.crouch = 0.08 * a; P.spread = 0.16 * a; P.lean = 0.26 * side * a; P.bob = 0.05 * a; }
      else { P.lean = 0.10 * side * a; P.spread = 0.05 * a; }
    } else if (style === 'maiden') {
      if (atk.phase === 'u') { P.rear = 0.11 * a; P.spread = 0.16 * a; P.lean = -0.14 * side * a; }
      else if (atk.phase === 's') { P.crouch = 0.12 * a; P.spread = -0.10 * a; P.lean = 0.22 * side * a; }
      else { P.crouch = 0.05 * a; P.lean = 0.09 * side * a; }
    } else {
      // caster
      if (atk.phase === 'u') { P.rear = 0.15 * a; P.spread = 0.10 * a; P.lean = -0.13 * side * a; P.armX = -0.10 * a; P.armY = -0.18 * a; }
      else if (atk.phase === 's') { P.crouch = 0.08 * a; P.spread = 0.14 * a; P.lean = 0.20 * side * a; P.armX = 0.18 * a; P.armY = 0.08 * a; }
      else { P.crouch = 0.04 * a; P.spread = 0.05 * a; P.lean = 0.08 * side * a; }
    }
    return P;
  }

  function dispWarp(A, P, x, y) {
    const v = Math.max(0, (A.bot - y) / A.bh);
    const q = (x - A.cx) / (A.bw * 0.5);
    const body = P.hover ? (P.hover * 0.25 + (1 - P.hover * 0.25) * ss(0, 1, v)) : ss(0.03, 0.96, v);
    const bend = body * (0.55 + 0.45 * body);
    const upper = ss(0.22, 0.88, v);
    const wSide = ss(-0.15, 0.75, q * P.side);
    const outer = Math.min(1, Math.abs(q));
    D[0] = P.lean * A.bw * bend + P.spread * (x - A.cx) * (0.30 + 0.70 * body) + P.armX * A.bw * upper * wSide * P.side;
    D[1] = -P.rear * A.bh * upper + P.crouch * A.bh * 0.60 * body + P.armY * A.bh * upper * wSide + P.wingY * A.bh * outer * outer * ss(0.15, 0.92, v) + P.bob * A.bh;
  }

  function renderWarp(A, style, atk, fw, fh, ox, oy, keepTop) {
    const P0 = poseForWarp(style, atk);
    const scP = k => ({ side: P0.side, hover: P0.hover, lean: P0.lean*k, rear: P0.rear*k, crouch: P0.crouch*k, spread: P0.spread*k, armX: P0.armX*k, armY: P0.armY*k, wingY: P0.wingY*k, bob: P0.bob*k });
    function fits(k) {
      const S = scP(k), e = A.edge;
      for (let i = 0; i < e.length; i += 2) {
        dispWarp(A, S, e[i], e[i+1]);
        const X = Math.round(e[i] + D[0] + ox), Y = Math.round(e[i+1] + D[1] + oy);
        if (X < 0 || Y < 0 || X >= fw || Y >= fh) return false;
      }
      return true;
    }
    let k = 1;
    if (!fits(1)) { let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) * 0.5; if (fits(m)) lo = m; else hi = m; } k = lo; }
    function draw(kk) {
      const S = scP(kk), step = 4;
      const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
      const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const x = i * step - ox, y = j * step - oy;
        let sx = x, sy = y;
        for (let it = 0; it < 4; it++) { dispWarp(A, S, sx, sy); sx = x - D[0]; sy = y - D[1]; }
        gx[j * gw + i] = sx; gy[j * gw + i] = sy;
      }
      const out = new Uint32Array(fw * fh), W = A.W, H = A.H, src = A.data;
      for (let Y = 0; Y < fh; Y++) {
        const j = (Y / step) | 0, fy = (Y - j * step) / step, r0 = j * gw, r1 = (j + 1 < gh ? j + 1 : j) * gw;
        for (let X = 0; X < fw; X++) {
          const i = (X / step) | 0, fx = (X - i * step) / step, i1 = i + 1 < gw ? i + 1 : i;
          const a = r0 + i, b = r0 + i1, c = r1 + i, d = r1 + i1;
          const sx = Math.round((gx[a] + (gx[b] - gx[a]) * fx) * (1 - fy) + (gx[c] + (gx[d] - gx[c]) * fx) * fy);
          const sy = Math.round((gy[a] + (gy[b] - gy[a]) * fx) * (1 - fy) + (gy[c] + (gy[d] - gy[c]) * fx) * fy);
          if (sx >= 0 && sy >= 0 && sx < W && sy < H) out[Y * fw + X] = src[sy * W + sx];
        }
      }
      return out;
    }
    let out = draw(k);
    if (keepTop && !topClearOut(out, fw, fh) && k > 0) {
      let lo = 0, hi = k;
      for (let i = 0; i < 6; i++) { const m = (lo + hi) * 0.5; if (topClearOut(draw(m), fw, fh)) lo = m; else hi = m; }
      out = draw(lo);
    }
    return out;
  }

  function rebuildFrame(spr, name, tex, atk) {
    const A = anatomy(spr);
    if (!A) return null;
    const cfg = TARGETS[spr];
    const off = offsetOf(name, tex, A);
    const keepTop = topClear(tex);
    const fw = tex.w, fh = tex.h;
    let out;
    if (cfg.mode === 'warp') {
      out = renderWarp(A, cfg.style, atk, fw, fh, off.ox, off.oy, keepTop);
    } else {
      const rig = buildArtRig(spr, cfg, A);
      let k = 1.0;
      out = renderArticulated(spr, cfg, A, rig, atk, fw, fh, off.ox, off.oy, k);
      if (keepTop && !topClearOut(out, fw, fh)) {
        for (const tryK of [0.82, 0.65, 0.48]) {
          const o2 = renderArticulated(spr, cfg, A, rig, atk, fw, fh, off.ox, off.oy, tryK);
          if (topClearOut(o2, fw, fh)) { out = o2; k = tryK; break; }
        }
      }
    }
    return Object.assign({}, tex, { d: out, f79: 2 });
  }


  // ===== fndS79b Walk Cycle Upgrade (alternating steps, wing flaps, prowl & glide) =====
  const WALK_KIND = {
    // Winged flyers -> real wing flaps + hover bob
    s_matriarch: 'winged', s_m20matriarch: 'winged', s_m14gargoyle: 'winged',
    s_gargoyle: 'winged', s_bat: 'winged', s_imp: 'winged', s_m20crow: 'winged',
    // Quadrupeds -> prowling alternating front/rear stride
    s_hellalpha: 'quad', s_hellhound: 'quad', s_m20slag: 'quad', s_m20leech: 'quad',
    // Floating / robed gliders -> eerie hover + flowing robe wave
    s_witch: 'glide', s_lich: 'glide', s_ghost: 'glide', s_m38wraith: 'glide',
    s_m20wisp: 'glide', s_voidshade: 'glide', s_m20wight: 'glide', s_m13abbess: 'glide',
    s_m13cantor: 'glide', s_m14vigil: 'glide', s_m20cistern: 'glide', s_m38maiden: 'glide',
    s_m20broodkeeper: 'spider_skip', s_spider: 'spider_skip', ic_phylactery: 'spider_skip',
  };

  function walkOf(name) {
    if (typeof name !== 'string') return null;
    const at = name.indexOf('@');
    if (at <= 0) return null;
    const spr = name.slice(0, at);
    if (WALK_KIND[spr] === 'spider_skip') return null;
    const parts = name.slice(at + 1).split('@');
    const first = parts[0];
    if (parts.slice(1).some(p => p !== 's51' && p !== 's56')) return null;
    let m;
    if ((m = /^s51_w(\d+)$/.exec(first))) return { spr, idx: +m[1], n: 6 };
    if ((m = /^(?:r21|r24)[wg](\d+)$/.exec(first))) return { spr, idx: +m[1], n: 12 };
    if ((m = /^w(\d+)$/.exec(first))) return { spr, idx: (+m[1]) - 1, n: 2 };
    return null;
  }

  function dispWalk(A, kind, ph, x, y) {
    const v = Math.max(0, Math.min(1, (A.bot - y) / A.bh)); // 0 at feet, 1 at top
    const q = (x - A.cx) / (A.bw * 0.5);                    // -1 left .. +1 right
    const s = Math.sin(ph), c2 = Math.cos(2 * ph);

    if (kind === 'winged') {
      const outer = Math.min(1, Math.abs(q));
      const wingMask = outer * outer * ss(0.15, 0.92, v);
      D[0] = 0.04 * A.bw * Math.cos(ph) * q * outer;
      D[1] = -0.17 * A.bh * s * wingMask + 0.055 * A.bh * s;
      return;
    }

    if (kind === 'glide') {
      const hem = 1 - ss(0.0, 0.45, v);
      D[0] = 0.055 * A.bw * Math.sin(ph + (1 - v) * 2.2) * (0.35 + 0.65 * hem) + 0.03 * A.bw * s * ss(0.3, 0.9, v);
      D[1] = 0.055 * A.bh * s;
      return;
    }

    if (kind === 'quad') {
      const legZone = 1 - ss(0.05, 0.46, v);
      const front = ss(-0.15, 0.35, q), rear = ss(-0.15, 0.35, -q);
      const liftF = Math.max(0, s) * front, liftR = Math.max(0, -s) * rear;
      D[0] = (0.065 * A.bw * s * front - 0.065 * A.bw * s * rear) * legZone + 0.03 * A.bw * s * (1 - legZone);
      D[1] = -(0.11 * A.bh * (liftF + liftR)) * legZone - 0.025 * A.bh * (1 - c2) * 0.5 * (1 - legZone);
      return;
    }

    // Default 'biped': clear alternating left/right leg steps, planted stance foot, hip weight-shift & stride bob!
    const legZone = 1 - ss(0.08, 0.46, v);
    const leftSide = ss(-0.06, 0.24, -q);   // 1 on left leg (q < 0)
    const rightSide = ss(-0.06, 0.24, q);   // 1 on right leg (q > 0)
    const liftL = Math.max(0, s) * leftSide;
    const liftR = Math.max(0, -s) * rightSide;
    const torso = ss(0.36, 0.88, v);

    // Stepping leg lifts clearly up & strides outward/inward; torso counter-sways & bobs on each step!
    const dxLeg = (0.055 * A.bw * s * leftSide - 0.055 * A.bw * s * rightSide) * legZone;
    const dxTorso = -0.048 * A.bw * s * torso;
    const dyLeg = -0.115 * A.bh * (liftL + liftR) * legZone;
    const dyBob = -0.032 * A.bh * (1 - c2) * 0.5 * torso;
    D[0] = dxLeg + dxTorso;
    D[1] = dyLeg + dyBob;
  }

  function renderWalk(A, kind, ph, fw, fh, ox, oy, keepTop) {
    const step = 4;
    const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
    const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * step - ox, y = j * step - oy;
      let sx = x, sy = y;
      for (let it = 0; it < 4; it++) { dispWalk(A, kind, ph, sx, sy); sx = x - D[0]; sy = y - D[1]; }
      gx[j * gw + i] = sx; gy[j * gw + i] = sy;
    }
    const out = new Uint32Array(fw * fh), W = A.W, H = A.H, src = A.data;
    for (let Y = 0; Y < fh; Y++) {
      const j = (Y / step) | 0, fy = (Y - j * step) / step, r0 = j * gw, r1 = (j + 1 < gh ? j + 1 : j) * gw;
      for (let X = 0; X < fw; X++) {
        const i = (X / step) | 0, fx = (X - i * step) / step, i1 = i + 1 < gw ? i + 1 : i;
        const a = r0 + i, b = r0 + i1, c = r1 + i, d = r1 + i1;
        const sx = Math.round((gx[a] + (gx[b] - gx[a]) * fx) * (1 - fy) + (gx[c] + (gx[d] - gx[c]) * fx) * fy);
        const sy = Math.round((gy[a] + (gy[b] - gy[a]) * fx) * (1 - fy) + (gy[c] + (gy[d] - gy[c]) * fx) * fy);
        if (sx >= 0 && sy >= 0 && sx < W && sy < H) out[Y * fw + X] = src[sy * W + sx];
      }
    }
    return out;
  }

  function fixWalkValue(name, tex) {
    const wk = walkOf(name);
    if (!wk || !tex || !tex.d || tex.f79 === 2 || tex.w < 2) return tex;
    const A = anatomy(wk.spr);
    if (!A) return tex;
    try {
      const kind = WALK_KIND[wk.spr] || 'biped';
      const ph = (wk.idx / Math.max(1, wk.n)) * Math.PI * 2;
      const off = offsetOf(name, tex, A);
      const out = renderWalk(A, kind, ph, tex.w, tex.h, off.ox, off.oy, topClear(tex));
      try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      M.fixed.push(name);
      return Object.assign({}, tex, { d: out, f79: 2 });
    } catch (e) { fail('walk ' + name, e); return tex; }
  }

  let busy = false;
  function fixValue(name, tex) {
    if (!tex || !tex.d || tex.f79 === 2 || tex.w < 2) return tex;
    const spr = targetOf(name);
    if (spr) {
      const atk = attackOf(name, spr);
      if (atk) {
    try {
      const r = rebuildFrame(spr, name, tex, atk);
      if (!r) return tex;
      try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      M.fixed.push(name);
      return r;
    } catch (e) { fail(name, e); return tex; }
      }
    }
    return fixWalkValue(name, tex);
  }

  const odp = Object.defineProperty;
  function store(name, value) {
    busy = true;
    try { odp(T, name, { value, writable: true, enumerable: true, configurable: true }); }
    finally { busy = false; }
  }
  function afterWrite(name) {
    if (busy) return;
    let t; try { t = T[name]; } catch (e) { return; }
    if (!t || !t.d || t.f79 === 2) return;
    const r = fixValue(name, t);
    if (r !== t) store(name, r);
  }
  function scan() {
    const t0 = performance.now();
    M.passes++;
    for (const name of Object.keys(T)) {
      if (!targetOf(name) && !walkOf(name)) continue;
      let t; try { t = T[name]; } catch (e) { continue; }
      if (!t || !t.d || t.f79 === 2) continue;
      const r = fixValue(name, t);
      if (r !== t) store(name, r);
    }
    M.ms += performance.now() - t0;
  }

  try {
    Object.defineProperty = function (obj, prop, desc) {
      if (!busy && obj === T && desc && (targetOf(prop) || walkOf(prop))) {
        try {
          if (typeof desc.set === 'function' || typeof desc.get === 'function') {
            const g = desc.get, s = desc.set, d2 = Object.assign({}, desc);
            if (typeof g === 'function') {
              d2.get = function () {
                const v = g.call(this);
                if (!busy && v && v.d && v.f79 !== 2) {
                  const r = fixValue(prop, v);
                  if (r !== v) { store(prop, r); return r; }
                }
                return v;
              };
            }
            if (typeof s === 'function') d2.set = function (v) { s.call(this, v); afterWrite(prop); };
            desc = d2;
          } else if ('value' in desc && desc.value && desc.value.d) {
            const r = fixValue(prop, desc.value);
            if (r !== desc.value) desc = Object.assign({}, desc, { value: r });
          }
        } catch (e) { fail('define ' + prop, e); }
      }
      return odp.call(Object, obj, prop, desc);
    };
  } catch (e) { fail('hook', e); }

  scan();
  M.scan = scan;
  M.TARGETS = TARGETS;
})();
