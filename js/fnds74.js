// ===== fndS74a: Continuous enemy and boss animation =====
// Rebuilds derived enemy animation frames once, from the original base sprite, using smooth inverse-mapped fields.
// Existing texture names, dimensions, pixel scale and ground anchors are retained.
// ?fndS74=0 disables this module completely.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS74 = { v: 'fndS74a', on: false, err: [], n: { baked: 0, copied: 0, fallback: 0, armed: 0 }, ms: 0 };
  if (Q.get('fndS74') === '0') return;
  if (typeof Engine === 'undefined' || !Engine.tex || typeof EDEF === 'undefined') return;
  M.on = true;

  const T = Engine.tex, TAU = Math.PI * 2;
  const INFO = Object.create(null), PARSED = Object.create(null), ARMED = Object.create(null);
  const fail = (where, e) => { if (M.err.length < 20) M.err.push(where + ': ' + String(e && e.message || e)); };
  const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const ANIM = /^(?:r21|r24|s51_|f6|m7|m8|a20s|i\d+$|w\d+$|a[012][LR]$|h[LR]$|d[1-5]$|cast$)/;

  function archOf(type, d) {
    const t = String(type || '').toLowerCase();
    if (/ghost|voidshade|wisp|wraith|spirit|phantom|shade/.test(t) || (d && d.mat === 'ecto')) return 'float';
    if ((d && d.fly) || /bat|imp|gargoyle|crow|murder|matriarch/.test(t)) return 'fly';
    if (/spider|brood/.test(t)) return 'spider';
    if (/hellhound|cerberax|alphawolf|werewolf|hound|leaper|stalker/.test(t)) return 'beast';
    if (/colossus|minotaur|assembler|forgefather|bastion|ferrum|cistern|roofer/.test(t)) return 'heavy';
    if (/zombie|ghoul|thrall|drowned|gravedigger|slag|leech/.test(t)) return 'shamble';
    if (/witch|lich|acolyte|cantor|abbess|herald|horologist|soulwright|osssaint|boghag|vigil|penance|knell|wclone|phyl/.test(t)) return 'caster';
    return 'biped';
  }

  function register() {
    for (const type of Object.keys(EDEF)) {
      const d = EDEF[type];
      if (!d || !d.spr) continue;
      const old = INFO[d.spr];
      if (old && !(d.boss && !old.d.boss)) continue;
      INFO[d.spr] = { type, d, spr: d.spr, arch: archOf(type, d), A: null };
    }
  }
  register();

  function parse(name) {
    if (typeof name !== 'string') return null;
    if (name in PARSED) return PARSED[name];
    const at = name.indexOf('@');
    if (at < 1) return null; // base sprites are never cached as derived frames
    const spr = name.slice(0, at);
    if (!INFO[spr]) return null;
    const parts = name.slice(at + 1).split('@');
    const first = parts[0];
    if (!ANIM.test(first) || parts.slice(1).some(p => p !== 's51' && p !== 's56')) {
      PARSED[name] = null;
      return null;
    }
    let family = 'legacy', key = first;
    const m = /^(r21|r24|s51_|f6|m7|m8|a20s)(.*)$/.exec(first);
    if (m) { family = m[1]; key = m[2]; }
    const p = { name, spr, info: INFO[spr], family, key, primary: spr + '@' + first, parts };
    PARSED[name] = p;
    return p;
  }

  function anatomy(info) {
    const t = T[info.spr];
    if (!t || !t.d || t.w < 2 || t.h < 2) return null;
    if (info.A && info.A.t === t && info.A.data === t.d) return info.A;
    const W = t.w, H = t.h, d = t.d;
    let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if ((d[y * W + x] >>> 24) >= 4) {
        if (y < top) top = y;
        if (y > bot) bot = y;
        if (x < l) l = x;
        if (x > r) r = x;
      }
    }
    if (bot < top) return null;
    const edge = [];
    for (let y = top; y <= bot; y++) for (let x = l; x <= r; x++) {
      const i = y * W + x;
      if ((d[i] >>> 24) < 4) continue;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 ||
          (d[i - 1] >>> 24) < 4 || (d[i + 1] >>> 24) < 4 ||
          (d[i - W] >>> 24) < 4 || (d[i + W] >>> 24) < 4) edge.push(x, y);
    }
    // Use the sprite's horizontal centre so the torso, cape and a centred weapon move together.
    const A = { t, data: d, W, H, top, bot, l, r, bh: Math.max(1, bot - top), bw: Math.max(1, r - l),
      cx: (l + r) * 0.5, edge };
    info.A = A;
    return A;
  }

  function rigFor(p) {
    const spr = p.spr;
    if (p.family === 'r24' && window.FNDR24 && FNDR24.api) {
      const R = FNDR24.api.RIG;
      for (const k in R) if (R[k].spr === spr) return R[k];
    }
    if (p.family === 'r21' && window.FNDR21 && FNDR21.api) {
      const R = FNDR21.api.RIG;
      for (const k in R) if (R[k].spr === spr) return R[k];
    }
    return null;
  }

  function offsets(p, tex, A) {
    const W = A.W, H = A.H;
    let pb = 0;
    if (p.family === 'r21' || p.family === 'r24') {
      const R = rigFor(p);
      if (R && R.pad) pb = R.pad.b || 0;
      else if (p.family === 'r21') {
        for (const type in EDEF) {
          const d = EDEF[type];
          if (d && d.spr === p.spr && !d.boss && d.fly) { pb = Math.round(H * 0.1); break; }
        }
      }
    } else if (p.family === 's51_') {
      const E = window.FNDS51 && FNDS51.elastic && FNDS51.elastic[p.spr];
      const f = E && E[p.key];
      if (f && typeof f.dz === 'number') pb = Math.round(f.dz * H);
      else if (p.info.arch === 'fly' || p.info.arch === 'float') pb = Math.max(4, Math.round(H * 0.08));
    }
    let ox = (tex.w - W) / 2;
    if (p.family === 'r21' || p.family === 'r24') {
      // The rig baker crops symmetrically around the centre, flooring the left crop boundary.
      const R = rigFor(p);
      let px = R && R.pad ? R.pad.x : Math.round(W * 0.28);
      if (!R && p.family === 'r21') px = Math.round(W * 0.28);
      const cx = px + W / 2;
      // Recover the crop from the output width. Normally nw = 2 * half.
      let half = Math.ceil(tex.w / 2);
      if (tex.w % 2 === 0) {
        const nx = Math.max(0, Math.floor(cx - half));
        ox = px - nx;
      } else {
        // A crop clipped at the right edge of the padded canvas.
        let found = false;
        for (let h = Math.floor(tex.w / 2); h <= Math.ceil(W + px); h++) {
          const nx = Math.max(0, Math.floor(cx - h));
          const nw = Math.min(W + 2 * px, nx + 2 * h) - nx;
          if (nw === tex.w) { ox = px - nx; found = true; break; }
        }
        if (!found) ox = Math.round(ox);
      }
    }
    return { ox, oy: tex.h - H - pb, pb };
  }

  function pose(p) {
    let k = p.key, fam = '', side = 1;
    const dot = k.indexOf('.');
    if (dot >= 0) { fam = k.slice(0, dot); k = k.slice(dot + 1); }
    if (/L$/.test(fam)) side = -1;
    if (/L$/.test(k)) { side = -1; k = k.slice(0, -1); }
    else if (/R$/.test(k)) { side = 1; k = k.slice(0, -1); }
    if (fam.endsWith('L') || fam.endsWith('R')) fam = fam.slice(0, -1);

    // Forward displacement parameters. Positive stretch raises the upper body.
    const P = { lean: 0, stretch: 0, spread: 0, stride: 0, lift: 0, wing: 0, swing: 0, wave: 0, phase: 0, bob: 0 };
    const arch = p.info.arch;
    let m;
    if ((m = /^w(\d+)(h)?$/.exec(k)) || (m = /^g(\d+)$/.exec(k))) {
      const i = +m[1];
      let ph;
      if (k[0] === 'g') ph = i / 12 * TAU;
      else if (p.family === 's51_') ph = i / 6 * TAU;
      else if (p.family === 'r24') ph = i / 8 * TAU;
      else if (p.family === 'r21') ph = i / 6 * TAU;
      else {
        // Legacy two-step walk: w1 and w2 are opposite steps; f6 w1h/w2h are half steps.
        ph = i === 1 ? Math.PI / 2 : i === 2 ? -Math.PI / 2 : 0;
      }
      let s = Math.sin(ph), c = Math.cos(ph);
      if (/h$/.test(k)) { s *= 0.5; c *= 0.5; }
      const heavy = arch === 'heavy' ? 0.8 : arch === 'shamble' ? 1.15 : 1;
      P.lean = 0.030 * s * heavy;
      P.stride = -0.040 * s * heavy;
      P.lift = 0.026 * s;
      P.bob = 0.012 * (0.5 - 0.5 * Math.cos(2 * ph));
      P.stretch = -0.010 * (0.5 + 0.5 * Math.cos(2 * ph));
      P.swing = -0.035 * s;
      P.wing = (arch === 'fly' ? 0.105 : arch === 'spider' ? 0.040 : 0.012) * (arch === 'fly' ? c : s);
      P.wave = arch === 'float' ? 0.055 : arch === 'spider' ? 0.018 : 0.008;
      P.phase = ph;
      return P;
    }
    if (k === 'w') {
      P.lean = 0.025 * side; P.stride = -0.035 * side; P.lift = 0.022 * side;
      P.swing = -0.025 * side; P.bob = 0.008;
      return P;
    }
    if (k === 'gs') { P.stretch = -0.008; P.spread = 0.006; return P; }
    if (k === 'idle' || /^i\d+$/.test(k)) {
      const b = k === 'i0' ? -1 : 1;
      P.stretch = 0.016 * b;
      P.spread = -0.008 * b;
      P.lean = 0.006 * b;
      P.wing = arch === 'fly' ? -0.025 * b : 0;
      P.wave = arch === 'float' ? 0.018 : 0;
      return P;
    }

    // Normalize legacy, in-between and attack-family names to one pose vocabulary.
    let kind = k, a = 1;
    if (p.family === 'a20s') { kind = 's2'; }
    else if (k === 'a0') { kind = 'u0'; }
    else if (k === 'a1') { kind = 'u2'; }
    else if (k === 'a1h') { kind = 'u1'; }
    else if (k === 'a2') { kind = 's2'; }
    else if (k === 'a2h') { kind = 's1'; }
    else if (k === 'h') { kind = 'h1'; }
    else if (k === 'hh') { kind = 'h0'; }
    else if (k === 'rc') { kind = 'r1'; a = 0.6; }
    else if (k === 'cast') { kind = 'u2'; fam = 'ca'; }
    else if ((m = /^(th|sw|pl|ca)(W|S)$/.exec(k))) {
      fam = m[1]; kind = m[2] === 'W' ? 'u2' : 's2';
    }

    const amp = { u0: 0.4, u1: 0.65, u15: 0.82, u2: 1, s1: 0.78, s12: 0.9, s2: 1, s23: 0.92, s3: 0.82,
      r0: 0.65, r1: 0.5, r2: 0.25, h0: 0.5, h1: 1 };
    if (amp[kind] !== undefined) a *= amp[kind];

    if (kind[0] === 'u') {
      P.lean = -0.085 * side * a;
      P.stretch = (fam === 'ov' || fam === 'ca' ? 0.045 : fam === 'th' || fam === 'pl' ? -0.055 : 0.018) * a;
      P.spread = -0.018 * a;
      P.swing = -0.045 * side * a;
      P.wing = -(arch === 'fly' ? 0.12 : 0.045) * a;
      P.stride = 0.012 * side * a;
      if (fam === 'ca') { P.lean *= 0.35; P.spread = 0.025 * a; }
    } else if (kind[0] === 's') {
      P.lean = 0.105 * side * a;
      P.stretch = (fam === 'ov' || fam === 'pl' ? -0.085 : fam === 'ca' ? -0.025 : -0.040) * a;
      P.spread = 0.030 * a;
      P.swing = 0.065 * side * a;
      P.wing = (arch === 'fly' ? 0.12 : 0.040) * a;
      P.stride = -0.018 * side * a;
      if (kind === 's3') { P.lean *= 0.9; P.swing *= 1.15; }
      if (fam === 'ca') { P.lean *= 0.55; P.spread = 0.045 * a; }
    } else if (kind[0] === 'r') {
      P.lean = 0.065 * side * a;
      P.stretch = -0.045 * a;
      P.spread = 0.012 * a;
      P.swing = 0.030 * side * a;
      P.wing = 0.025 * a;
    } else if (kind[0] === 'h') {
      P.lean = -0.090 * side * a;
      P.stretch = -0.045 * a;
      P.spread = 0.025 * a;
      P.swing = -0.035 * side * a;
      P.wing = -0.030 * a;
    } else if ((m = /^d([1-5])$/.exec(k))) {
      const n = +m[1];
      if (n === 1) {
        P.lean = -0.055; P.stretch = -0.06; P.spread = 0.015; P.wing = -0.025;
      } else {
        const z = p.family === 'r24' ? [0, 0, 0.25, 0.5, 0.78, 0.7][n] :
          p.family === 'r21' ? [0, 0, 0.38, 0.65, 0.9][n] || 0.9 :
          [0, 0, 0.45, 0.85][n] || 0.85;
        P.lean = 0.20 * z;
        P.stretch = -0.43 * z;
        P.spread = 0.12 * z;
        P.swing = 0.025 * z;
        P.wing = 0.07 * z;
      }
    }
    return P;
  }

  // Forward displacement of the whole sprite. Every term is smooth across the entire image.
  const D = new Float64Array(2);
  function disp(A, P, x, y, arch, mound) {
    const v = (A.bot - y) / A.bh;
    const q0 = (x - A.cx) / (A.bw * 0.5);
    const q = q0 / Math.sqrt(1 + q0 * q0) * 1.41421356237;
    const body = ss(0, 1, v);
    const bend = body * (0.65 + 0.35 * body);
    const low = 1 - ss(0.05, 0.68, v);
    const outer = ss(0.05, 0.65, v) * (1 - 0.35 * ss(0.8, 1.1, v));
    const arms = Math.sin(Math.PI * ss(0.08, 1.02, v));
    let dx = P.lean * A.bw * bend;
    dx += P.spread * (x - A.cx) * (0.25 + 0.75 * body);
    dx += P.stride * A.bw * low;
    dx += P.swing * A.bw * 0.35 * arms;
    let dy = -P.stretch * (A.bot - y);
    dy -= P.bob * A.bh * body;
    dy += P.swing * A.bh * q * arms * 0.65;
    dy += P.wing * A.bh * Math.min(q * q, 4) * 0.5 * outer;

    // Broad alternating stride: the transition spans the whole body, never a narrow centre seam.
    const side = Math.sin(Math.max(-1.5, Math.min(1.5, q0 * 1.25)) * 1.0471975512);
    dy -= P.lift * A.bh * side * low * ss(-0.02, 0.16, v);
    dx += P.stride * A.bw * 0.35 * side * low * ss(0, 0.2, v);

    if (P.wave) {
      if (arch === 'float') dx += P.wave * A.bw * Math.sin(P.phase + v * 3.2) * (1 - body * 0.65);
      else if (arch === 'spider') dy += P.wave * A.bh * Math.sin(P.phase + q0 * 2.4 + v * 2.0) * Math.min(1, q0 * q0) * outer;
      else dx += P.wave * A.bw * Math.sin(P.phase + v * 3.0) * body;
    }
    if (mound) {
      const keep = ss(0.08, 0.32, v);
      dx *= keep; dy *= keep;
    }
    D[0] = dx; D[1] = dy;
  }

  const SCALED = {};
  function scaled(P, k) {
    for (const n in P) SCALED[n] = n === 'phase' ? P[n] : P[n] * k;
    return SCALED;
  }

  function fits(A, P, k, tex, ox, oy, arch, mound) {
    const S = scaled(P, k), e = A.edge;
    for (let i = 0; i < e.length; i += 2) {
      const x = e[i], y = e[i + 1];
      disp(A, S, x, y, arch, mound);
      const X = Math.round(x + D[0] + ox), Y = Math.round(y + D[1] + oy);
      if (X < 0 || Y < 0 || X >= tex.w || Y >= tex.h) {
        // Preserve any original edge placement; only reject newly introduced clipping.
        const X0 = x + ox, Y0 = y + oy;
        if ((X < 0 && X < X0) || (Y < 0 && Y < Y0) ||
            (X >= tex.w && X > X0) || (Y >= tex.h && Y > Y0)) return false;
      }
    }
    return true;
  }

  function legacyDeath(p, tex, A, out) {
    if (p.family !== 'legacy' || p.key !== 'd3') return false;
    const spr = p.spr, px = Math.round(A.W * 0.14);
    if (spr === 's_spider' || spr === 's_hellhound' || spr === 's_ghost') return false;
    const fly = spr === 's_bat' || spr === 's_imp';
    for (let Y = 0; Y < tex.h; Y++) for (let X = 0; X < tex.w; X++) {
      let x, y;
      if (fly) { x = X - px; y = A.top + (tex.h - 1 - Y) / 0.62; }
      else { x = A.l - 1 + Y / 0.72; y = A.bot - (X - px); }
      x = Math.round(x); y = Math.round(y);
      if (x >= 0 && y >= 0 && x < A.W && y < A.H) out[Y * tex.w + X] = A.data[y * A.W + x];
    }
    return true;
  }

  // Suppress the older repair passes for this one enemy frame. They otherwise fill natural openings
  // between legs, wings and weapons after the continuous frame has been generated.
  const dummy = { w: 1, h: 1, d: new Uint32Array(1) };
  function put(name, value) {
    Object.defineProperty(T, name, { value, writable: true, enumerable: true, configurable: true });
  }
  function suppressRepairs(name) {
    const desc = Object.getOwnPropertyDescriptor(T, name);
    try {
      put(name, dummy);
      if (window.FNDS65 && typeof FNDS65._sealNow === 'function') FNDS65._sealNow(name);
      if (window.FNDS70 && typeof FNDS70._sealNow === 'function') FNDS70._sealNow(name);
    } finally {
      if (desc) Object.defineProperty(T, name, desc);
      else delete T[name];
    }
  }

  function build(p, tex) {
    const A = anatomy(p.info);
    if (!A) return tex;
    const out = new Uint32Array(tex.w * tex.h);

    // Repaired/padded copies are regenerated from the same base pose.
    if (p.parts.length > 1) {
      const src = T[p.primary];
      if (src && src.f74 && src.w === tex.w && src.h <= tex.h && src.d) {
        out.set(src.d, (tex.h - src.h) * tex.w);
        M.n.copied++;
        return finish(p, tex, A, out);
      }
    }

    if (!legacyDeath(p, tex, A, out)) {
      const { ox, oy } = offsets(p, tex, A);
      const arch = p.info.arch, mound = p.spr === 's_azombie';
      let P = pose(p);

      // Keep the entire original silhouette inside the existing canvas without changing its scale.
      let k = 1;
      if (!fits(A, P, 1, tex, ox, oy, arch, mound)) {
        // A very small inward compression of the upper body can preserve a readable lean
        // on tightly cropped frames. Try it before reducing the whole motion.
        const compressed = Object.assign({}, P);
        compressed.spread -= Math.min(0.07, 0.025 + Math.abs(P.lean) * 0.65);
        if (P.stretch > 0) compressed.stretch *= 0.35;
        if (fits(A, compressed, 1, tex, ox, oy, arch, mound)) P = compressed;
        else {
          // Choose whichever candidate retains more of the intended movement.
          const search = candidate => {
            let lo = 0, hi = 1;
            for (let i = 0; i < 7; i++) {
              const mid = (lo + hi) * 0.5;
              if (fits(A, candidate, mid, tex, ox, oy, arch, mound)) lo = mid; else hi = mid;
            }
            return lo;
          };
          const k0 = search(P), k1 = search(compressed);
          if (k1 > k0 + 0.12) { P = compressed; k = k1; } else k = k0;
        }
      }
      P = Object.assign({}, scaled(P, k));

      // Evaluate the smooth inverse field on a fine grid, then interpolate between grid samples.
      const fw = tex.w, fh = tex.h, step = 4;
      const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
      const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const x = i * step - ox, y = j * step - oy;
        let sx = x, sy = y;
        for (let it = 0; it < 4; it++) {
          disp(A, P, sx, sy, arch, mound);
          sx = x - D[0]; sy = y - D[1];
        }
        gx[j * gw + i] = sx; gy[j * gw + i] = sy;
      }

      const ghostFade = p.family === 'legacy' && p.spr === 's_ghost' ?
        (p.key === 'd2' ? 6 : p.key === 'd3' ? 12 : 0) : 0;
      const W = A.W, H = A.H, src = A.data;
      for (let Y = 0; Y < fh; Y++) {
        const j = (Y / step) | 0, fy = (Y - j * step) / step;
        const r0 = j * gw, r1 = (j + 1 < gh ? j + 1 : j) * gw;
        for (let X = 0; X < fw; X++) {
          const i = (X / step) | 0, fx = (X - i * step) / step;
          const i1 = i + 1 < gw ? i + 1 : i;
          const a = r0 + i, b = r0 + i1, c = r1 + i, d = r1 + i1;
          const x0 = gx[a] + (gx[b] - gx[a]) * fx, x1 = gx[c] + (gx[d] - gx[c]) * fx;
          const y0 = gy[a] + (gy[b] - gy[a]) * fx, y1 = gy[c] + (gy[d] - gy[c]) * fx;
          const sx = Math.round(x0 + (x1 - x0) * fy), sy = Math.round(y0 + (y1 - y0) * fy);
          if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
          if (ghostFade && BAYER[(sy & 3) * 4 + (sx & 3)] < ghostFade) continue;
          out[Y * fw + X] = src[sy * W + sx];
        }
      }
      M.n.baked++;
    }
    return finish(p, tex, A, out);
  }

  function finish(p, tex, A, out) {
    const result = Object.assign({}, tex, { d: out, f74: 1 });
    // The base art already carries its own outline; do not add a second outline to the warped copy.
    if (A.t.m53o) result.m53o = 1;
    return result;
  }

  function convert(name, tex) {
    if (!tex || tex.f74 || !tex.d) return tex;
    const p = parse(name);
    if (!p) return tex;
    const t0 = performance.now();
    try {
      const result = build(p, tex);
      if (result !== tex) {
        suppressRepairs(name);
        try { if (typeof SPANS !== 'undefined') delete SPANS[name]; } catch (e) { }
        try { if (typeof CORE !== 'undefined') delete CORE[name]; } catch (e) { }
        try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      }
      M.ms += performance.now() - t0;
      return result;
    } catch (e) {
      fail(name, e);
      return tex;
    }
  }

  // One-shot setters intercept newly baked frames. Once written, each entry becomes an ordinary
  // data property, so rendering reads the cached texture directly.
  function arm(name) {
    if (Object.prototype.hasOwnProperty.call(T, name)) return;
    Object.defineProperty(T, name, {
      configurable: true, enumerable: false,
      get() { return undefined; },
      set(value) { put(name, convert(name, value)); }
    });
    if (!ARMED[name]) { ARMED[name] = 1; M.n.armed++; }
  }

  const common = ['i0', 'i1', 'a0L', 'a0R', 'a1L', 'a1R', 'a2L', 'a2R', 'hL', 'hR', 'cast',
    'd1', 'd2', 'd3', 'd4', 'd5', 'w1', 'w2', 'a20sL', 'a20sR'];
  const f6 = ['f6i1', 'f6w1h', 'f6w2h', 'f6a0L', 'f6a0R'];
  const m7 = ['m7wL', 'm7wR'];
  const m8 = ['m8plW', 'm8caW'];
  for (const s of ['L', 'R']) {
    for (const k of ['a1', 'a2', 'h']) f6.push('f6' + k + s);
    for (const k of ['a1h', 'a2h', 'rc', 'hh']) m7.push('m7' + k + s);
    for (const k of ['thW', 'thS', 'swW', 'swS']) m8.push('m8' + k + s);
  }
  const attack = ['u0', 'u1', 'u15', 'u2', 's1', 's12', 's2', 's23', 's3', 'r0', 'r1', 'r2'];
  const elastic = ['i0', 'i1', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'u1', 'u2', 's1', 's2', 's3', 'r1', 'h1'].map(k => 's51_' + k);
  const rigCommon = ['idle', 'h0', 'h1', 'd1', 'd2', 'd3', 'd4', 'd5', 'gs'];
  for (let i = 0; i < 12; i++) rigCommon.push('w' + i, 'g' + i);

  const registered = Object.create(null);
  function armAll() {
    register();
    for (const spr in INFO) {
      if (registered[spr]) continue;
      registered[spr] = 1;
      const list = common.concat(f6, m7, m8, elastic);
      let boss = false, regular = false;
      for (const type in EDEF) if (EDEF[type] && EDEF[type].spr === spr) {
        if (EDEF[type].boss) boss = true; else regular = true;
      }
      if (boss) {
        for (const k of rigCommon) list.push('r24' + k);
        for (const f of ['swR', 'swL', 'ov', 'th', 'ca']) for (const k of attack) list.push('r24' + f + '.' + k);
      }
      if (regular) {
        for (const k of rigCommon.concat(attack)) list.push('r21' + k);
      }
      for (const k of list) {
        const n = spr + '@' + k;
        arm(n);
        if (k.startsWith('r21') || k.startsWith('r24')) {
          arm(n + '@s51'); arm(n + '@s56');
          arm(n + '@s51@s56'); arm(n + '@s56@s51');
        }
      }
    }
  }

  // These two background passes only repair the old cut-up rig frames.
  if (window.FNDX27) FNDX27.gap = false;
  if (window.FNDX29) FNDX29.seam = false;

  function ensure(name) {
    const t = T[name];
    if (!t || t.f74) return t;
    const p = parse(name);
    if (!p) return t;
    const result = convert(name, t);
    if (result !== t) put(name, result);
    return result;
  }

  for (const name of Object.keys(T)) ensure(name);
  armAll();

  // Boss frames are freed between levels. Rearm those entries before the next bake.
  const bossNames = Object.keys(ARMED).filter(n => {
    const p = parse(n);
    return p && (p.family === 'r24' || p.family === 'r21');
  });
  function rearm() {
    for (let i = 0; i < bossNames.length; i++) {
      const n = bossNames[i];
      if (!Object.prototype.hasOwnProperty.call(T, n)) arm(n);
    }
    if (Object.keys(EDEF).length !== defCount) { defCount = Object.keys(EDEF).length; armAll(); }
  }
  let defCount = Object.keys(EDEF).length;

  function wrapPrep(api, key) {
    if (!api || typeof api[key] !== 'function') return;
    const prev = api[key];
    const w = function () {
      rearm();
      return prev.apply(this, arguments);
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    api[key] = w;
  }
  // Rearming every frame would be wasteful; do it only when a new rig is requested.
  wrapPrep(window.FNDR24 && FNDR24.api, 'want');
  wrapPrep(window.FNDW25 && FNDW25.api, 'want');

  // Internal boss scheduling calls its own want(), so also restore hooks when a level is built.
  function wrapGlobal(name) {
    const prev = window[name];
    if (typeof prev !== 'function' || prev._fndS74) return;
    const w = function () {
      rearm();
      return prev.apply(this, arguments);
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74 = 1;
    window[name] = w;
  }
  wrapGlobal('newRun'); wrapGlobal('nextStage'); wrapGlobal('leaveHubForRun');

  // Safety net for an overwritten or freed-and-rebaked frame: convert before its first draw.
  // Cached frames only require a property check; no per-frame objects are allocated.
  function check(s) {
    if (!s || !(s.ent || s.entB || s.entD)) return;
    const t = T[s.tex];
    if (t && !t.f74) {
      const p = parse(s.tex);
      if (p) { M.n.fallback++; ensure(s.tex); }
    }
  }
  let myDraw = null;
  function hookDraw() {
    if (typeof drawSprites !== 'function' || drawSprites === myDraw) return;
    const prev = drawSprites;
    const w = function (cam, S) {
      if (S) for (let i = 0; i < S.length; i++) check(S[i]);
      return prev.apply(this, arguments);
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74 = 1;
    myDraw = w;
    drawSprites = w;
  }
  hookDraw();

  // Base sprites can also be selected with the renderer's legacy leg shear. Keep that motion continuous.
  let myEV = null;
  function hookEV() {
    if (typeof enemyVisual !== 'function' || enemyVisual === myEV) return;
    const prev = enemyVisual;
    const w = function (e) {
      const v = prev.apply(this, arguments);
      if (v && e && e.d && v.legs && INFO[e.d.spr]) {
        const lg = v.legs;
        v.skew = (v.skew || 0) + lg * 0.22;
        v.legs = 0;
      }
      return v;
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74 = 1;
    myEV = w;
    enemyVisual = w;
    try { if (window.GAME && GAME.dbg && GAME.dbg.enemyVisual === prev) GAME.dbg.enemyVisual = w; } catch (e) { }
  }
  hookEV();

  let polls = 0;
  const timer = setInterval(() => {
    try {
      rearm();
      wrapGlobal('newRun'); wrapGlobal('nextStage'); wrapGlobal('leaveHubForRun');
      hookDraw(); hookEV();
    } catch (e) { fail('install', e); }
    if (++polls >= 40) {
      clearInterval(timer);
      setInterval(() => { try { rearm(); } catch (e) { fail('rearm', e); } }, 1000);
    }
  }, 500);

  M.ensure = ensure;
  M.scan = function () { let n = 0; for (const name of Object.keys(T)) { const t = T[name]; if (t && !t.f74 && parse(name)) { ensure(name); n++; } } return n; };
  M.parse = parse;
  M.st = () => ({ v: M.v, on: M.on, enemies: Object.keys(EDEF).length, sprites: Object.keys(INFO).length,
    n: Object.assign({}, M.n), ms: Math.round(M.ms), err: M.err.slice() });
})();
