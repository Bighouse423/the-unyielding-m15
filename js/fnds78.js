// ===== fndS78a: Brood Mother attack frames stay whole =====
// fndS76a's attack baker cut Brood Mother's (s_spider) front legs out of her body and rotated them
// like humanoid arms, which split her attack frames into detached leg pieces and horizontal bands.
// fndS78a rebuilds only those broken s_spider attack frames, once at load/bake time, from the
// original whole s_spider sprite with a smooth whole-sprite warp driven by the fndS74 attack poses
// (rear up and widen on the wind-up, lunge and crouch through the strike, settle on the recover).
// Texture names, canvas sizes, padding and footing are unchanged. No per-frame work.
// ?fndS78=0 restores the previous frames.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS78 = { v: 'fndS78a', on: Q.get('fndS78') !== '0', fixed: [], skipped: [], err: [], ms: 0, passes: 0 };
  if (!M.on) return;
  if (typeof Engine === 'undefined' || !Engine.tex) return;
  const T = Engine.tex;
  const SPR = 's_spider';

  const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
  const fail = (where, e) => { if (M.err.length < 20) M.err.push(where + ': ' + String(e && e.message || e)); };

  // ---- attack pose vocabulary (same normalisation as fndS74) ----
  const AMP = { u0: 0.4, u1: 0.65, u15: 0.82, u2: 1, s1: 0.78, s12: 0.9, s2: 1, s23: 0.92, s3: 0.82,
    r0: 0.65, r1: 0.5, r2: 0.25 };
  function attackOf(name) {
    if (typeof name !== 'string' || name.slice(0, 9) !== SPR + '@') return null;
    const parts = name.slice(9).split('@');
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
      const mm = /^(th|sw|pl|ca)(W|S)$/.exec(k);
      if (mm) { fam = mm[1]; k = mm[2] === 'W' ? 'u2' : 's2'; }
    }
    if (!(k in AMP)) return null;
    return { k, fam, side, a: a * AMP[k], phase: k[0] };
  }

  // Pose parameters. Positive rear raises the front of the body; positive crouch drops it.
  function poseFor(atk) {
    const a = atk.a, side = atk.side, fam = atk.fam;
    const P = { lean: 0, rear: 0, crouch: 0, spread: 0, lunge: 0, lift: 0 };
    const sweep = fam === 'sw';
    if (atk.phase === 'u') {
      // Wind-up: she rears up, front legs lifting, body leaning back/away from the strike side.
      P.rear = (fam === 'ca' ? 0.15 : 0.13) * a;
      P.spread = (fam === 'ca' ? 0.11 : 0.06) * a;
      P.lean = (sweep ? -0.11 : -0.05) * side * a;
      P.lift = 0.05 * a;
      if (fam === 'ca') P.lean *= 0.3;
    } else if (atk.phase === 's') {
      // Strike: she lunges down and forward, body crouching, legs splaying wide.
      P.crouch = (fam === 'ca' ? 0.05 : 0.085) * a;
      P.lunge = 0.05 * a;
      P.spread = (fam === 'ca' ? 0.14 : 0.10) * a;
      P.lean = (sweep ? 0.15 : 0.06) * side * a;
      if (atk.k === 's3') P.lean *= 1.1;
      if (fam === 'ca') P.lean *= 0.4;
    } else {
      // Recover: settling back down, still slightly low and wide.
      P.crouch = 0.045 * a;
      P.spread = 0.035 * a;
      P.lean = (sweep ? 0.08 : 0.035) * side * a;
    }
    return P;
  }

  let AN = null;
  function anatomy() {
    const t = T[SPR];
    if (!t || !t.d) return null;
    if (AN && AN.t === t && AN.data === t.d) return AN;
    const W = t.w, H = t.h, d = t.d;
    let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if ((d[y * W + x] >>> 24) >= 4) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
    }
    if (bot < top) return null;
    const edge = [];
    for (let y = top; y <= bot; y++) for (let x = l; x <= r; x++) {
      const i = y * W + x;
      if ((d[i] >>> 24) < 4) continue;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || (d[i - 1] >>> 24) < 4 || (d[i + 1] >>> 24) < 4 ||
        (d[i - W] >>> 24) < 4 || (d[i + W] >>> 24) < 4) edge.push(x, y);
    }
    AN = { t, data: d, W, H, top, bot, l, r, bh: Math.max(1, bot - top), bw: Math.max(1, r - l), cx: (l + r) * 0.5, edge };
    return AN;
  }

  // Smooth forward displacement of the whole sprite (output = source + D). Feet stay planted.
  const D = new Float64Array(2);
  function disp(A, P, x, y) {
    const v = Math.max(0, (A.bot - y) / A.bh);          // 0 at the feet, 1 at the top
    const q0 = (x - A.cx) / (A.bw * 0.5);               // -1 left edge .. 1 right edge
    const body = ss(0, 1, v);
    const bend = body * (0.65 + 0.35 * body);
    const upper = ss(0.18, 0.95, v);                    // front/upper body and raised front legs
    const outer = Math.min(1, Math.abs(q0));
    let dx = P.lean * A.bw * bend;
    dx += P.spread * (x - A.cx) * (0.35 + 0.65 * body);
    let dy = -P.rear * A.bh * upper * (0.55 + 0.45 * outer);
    dy += P.crouch * A.bh * 0.55 * body;
    dy += P.lunge * A.bh * ss(0.05, 0.6, v);
    // Outer legs lift a touch on the wind-up, smoothly across the body.
    dy -= P.lift * A.bh * outer * outer * ss(0.0, 0.45, v) * (1 - 0.5 * ss(0.7, 1.0, v));
    D[0] = dx; D[1] = dy;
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

  function fits(A, P, k, tex, ox, oy) {
    const e = A.edge;
    const S = {}; for (const n in P) S[n] = P[n] * k;
    for (let i = 0; i < e.length; i += 2) {
      const x = e[i], y = e[i + 1];
      disp(A, S, x, y);
      const X = Math.round(x + D[0] + ox), Y = Math.round(y + D[1] + oy);
      if (X < 0 || Y < 0 || X >= tex.w || Y >= tex.h) {
        const X0 = x + ox, Y0 = y + oy;
        if ((X < 0 && X < X0) || (Y < 0 && Y < Y0) || (X >= tex.w && X > X0) || (Y >= tex.h && Y > Y0)) return false;
      }
    }
    return true;
  }

  // fndS56 adds overhead padding to a rig frame whose rows 0..1 hold opaque pixels. Keep the
  // top rows as clear as they were in the original frame so no @s56 variant changes size.
  function topClear(t) {
    const W = t.w, d = t.d;
    for (let y = 0; y < Math.min(2, t.h); y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) return false;
    return true;
  }
  function topClearOut(out, fw, fh) {
    for (let y = 0; y < Math.min(2, fh); y++) for (let x = 0; x < fw; x++) if ((out[y * fw + x] >>> 24) > 24) return false;
    return true;
  }

  function render(A, P, k, fw, fh, ox, oy) {
    const S = {}; for (const n in P) S[n] = P[n] * k;
    const step = 4;
    const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
    const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * step - ox, y = j * step - oy;
      let sx = x, sy = y;
      for (let it = 0; it < 4; it++) { disp(A, S, sx, sy); sx = x - D[0]; sy = y - D[1]; }
      gx[j * gw + i] = sx; gy[j * gw + i] = sy;
    }
    const out = new Uint32Array(fw * fh), W = A.W, H = A.H, src = A.data;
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
        out[Y * fw + X] = src[sy * W + sx];
      }
    }
    return out;
  }

  function warp(name, tex, atk, keepTop) {
    const A = anatomy();
    if (!A) return null;
    const off = offsetOf(name, tex, A);
    const ox = off.ox, oy = off.oy;
    let P = poseFor(atk);
    let k = 1;
    if (!fits(A, P, 1, tex, ox, oy)) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 8; i++) { const mid = (lo + hi) * 0.5; if (fits(A, P, mid, tex, ox, oy)) lo = mid; else hi = mid; }
      k = lo;
    }
    const S = {}; for (const n in P) S[n] = P[n] * k;
    const fw = tex.w, fh = tex.h;
    let out = render(A, P, k, fw, fh, ox, oy);
    if (keepTop && !topClearOut(out, fw, fh) && k > 0) {
      let lo = 0, hi = k;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) * 0.5;
        const o2 = render(A, P, mid, fw, fh, ox, oy);
        if (topClearOut(o2, fw, fh)) lo = mid; else hi = mid;
      }
      k = lo;
      out = render(A, P, k, fw, fh, ox, oy);
    }
    const result = Object.assign({}, tex, { d: out, f78: 1, f78k: Math.round(k * 100) / 100 });
    return result;
  }

  // Connected opaque islands (8-neighbour, alpha >= 100), ignoring specks, plus empty rows inside the silhouette.
  function integrity(t) {
    const W = t.w, H = t.h, d = t.d;
    const lab = new Int32Array(W * H).fill(-1);
    const sizes = [];
    const stack = new Int32Array(W * H);
    let tot = 0, top = -1, bot = -1;
    const rowHas = new Uint8Array(H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if ((d[i] >>> 24) < 100) continue;
      rowHas[y] = 1; tot++;
      if (top < 0) top = y;
      bot = y;
      if (lab[i] >= 0) continue;
      const id = sizes.length; let n = 0, sp = 0;
      stack[sp++] = i; lab[i] = id;
      while (sp) {
        const c = stack[--sp]; n++;
        const cx = c % W, cy = (c / W) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (lab[j] >= 0 || (d[j] >>> 24) < 100) continue;
          lab[j] = id; stack[sp++] = j;
        }
      }
      sizes.push(n);
    }
    const minS = Math.max(6, tot * 0.01);
    const islands = sizes.filter(s => s >= minS).length;
    let gaps = 0;
    for (let y = top + 1; y < bot; y++) if (!rowHas[y]) gaps++;
    return { islands, gaps, tot };
  }
  M.integrity = integrity;

  function isSpider(name) { return typeof name === 'string' && name.slice(0, 9) === SPR + '@'; }

  let busy = false;
  function fixValue(name, tex) {
    if (!isSpider(name) || !tex || !tex.d || tex.f78 || tex.w < 2) return tex;
    const atk = attackOf(name);
    if (!atk) return tex;
    try {
      const g = integrity(tex);
      if (g.islands <= 1 && g.gaps === 0) return tex;
      const r = warp(name, tex, atk, topClear(tex));
      if (!r) return tex;
      const g2 = integrity(r);
      if (g2.islands > 1 || g2.gaps > 0) { M.skipped.push([name, g.islands, g2.islands, g2.gaps]); return tex; }
      try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      M.fixed.push(name);
      return r;
    } catch (e) { fail(name, e); return tex; }
  }

  const odp = Object.defineProperty;
  function store(name, value) {
    busy = true;
    try { odp(T, name, { value, writable: true, enumerable: true, configurable: true }); }
    finally { busy = false; }
  }

  function scan() {
    const t0 = performance.now();
    M.passes++;
    for (const name of Object.keys(T)) {
      if (!isSpider(name)) continue;
      let t;
      try { t = T[name]; } catch (e) { continue; }
      if (!t || !t.d || t.f78) continue;
      const r = fixValue(name, t);
      if (r !== t) store(name, r);
    }
    M.ms += performance.now() - t0;
  }

  // Bake-time interception: frames written later (boss rigs freed and rebaked between levels) are
  // fixed as they are stored. Rendering reads plain data properties, so there is no per-frame cost.
  try {
    Object.defineProperty = function (obj, prop, desc) {
      if (!busy && obj === T && desc && isSpider(prop)) {
        try {
          if (typeof desc.set === 'function') {
            const s = desc.set;
            desc = Object.assign({}, desc, { set(v) { s.call(this, v); afterWrite(prop); } });
          } else if ('value' in desc && desc.value && desc.value.d) {
            const r = fixValue(prop, desc.value);
            if (r !== desc.value) desc = Object.assign({}, desc, { value: r });
          }
        } catch (e) { fail('define ' + prop, e); }
      }
      return odp.call(Object, obj, prop, desc);
    };
  } catch (e) { fail('hook', e); }

  function afterWrite(name) {
    if (busy) return;
    let t;
    try { t = T[name]; } catch (e) { return; }
    if (!t || !t.d || t.f78) return;
    const r = fixValue(name, t);
    if (r !== t) store(name, r);
  }

  scan();

  M.scan = scan;
  M.report = function () {
    const out = [];
    for (const name of Object.keys(T)) {
      if (name !== SPR && !isSpider(name)) continue;
      const t = T[name]; if (!t || !t.d) continue;
      const g = integrity(t);
      out.push([name, t.w, t.h, g.islands, g.gaps, t.f78 ? 1 : 0]);
    }
    return out;
  };
  M.st = () => ({ v: M.v, on: M.on, fixed: M.fixed.length, skipped: M.skipped.slice(), err: M.err.slice(), ms: Math.round(M.ms), passes: M.passes });
})();
