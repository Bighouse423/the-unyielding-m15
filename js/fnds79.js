// ===== fndS79a: Clean whole-sprite attack swings for bosses & regular enemies =====
// fndS76a's articulated limb-cutting swing baker sliced weapons, shields, wings, legs, chains,
// banners, doors, and scrolls off 5 bosses (Undying Knight, Vampire Matriarch, Coven Witch,
// Bone Lich, Black Baron) and 25 regular enemies (including Werewolf's leg, Royal Guard's shield,
// Iron Maiden's door, Vigil's scrolls, etc.).
// fndS79a rebuilds only those targeted sprites' attack frames, once at load/bake time, from each
// sprite's original whole base texture using a style-tuned smooth whole-sprite continuous swing
// warp (planted feet, dramatic windup pullback & weapon-side lift, explosive strike lunge & sweep,
// smooth recover). Already-clean bosses/enemies and fndS78a (Brood Mother) are left untouched.
// Texture names, canvas sizes, padding and footing are unchanged. Zero per-frame cost.
// ?fndS79=0 disables fndS79a and restores the previous frames.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS79 = { v: 'fndS79a', on: Q.get('fndS79') !== '0', fixed: [], skipped: [], err: [], ms: 0, passes: 0 };
  if (!M.on) return;
  if (typeof Engine === 'undefined' || !Engine.tex) return;
  const T = Engine.tex;

  // Curated targets whose fndS76a limb-cut attack frames were visually confirmed broken.
  // Never includes s_spider (handled by fndS78a) or already-clean bosses/enemies.
  const TARGETS = {
    // 5 Bosses
    s_uknight:        'greatsword',
    s_matriarch:      'winged',
    s_witch:          'caster',
    s_lich:           'caster',
    s_m13blackbaron:  'greatsword',
    // 25 Regular Enemies
    s_werewolf:       'claw',
    s_m13leaper:      'claw',
    s_royalguard:     'shield',
    s_gladiator:      'shield',
    s_m13bastion:     'shield',
    s_azombie:        'swing',
    s_m13butcher:     'swing',
    s_m15sexton:      'swing',
    s_m20gravedigger: 'swing',
    s_m14knell:       'swing',
    s_m15ferrum:      'swing',
    s_m14penance:     'swing',
    s_penitent:       'swing',
    s_m38bellringer:  'swing',
    s_m13stalker:     'swing',
    s_m14gargoyle:    'winged',
    s_m13abbess:      'caster',
    s_m13cantor:      'caster',
    s_m14vigil:       'caster',
    s_m38hurler:      'caster',
    s_m20arbalest:    'caster',
    s_m38wraith:      'swoop',
    s_m20wight:       'swoop',
    s_m20wisp:        'wisp',
    s_m38maiden:      'maiden',
  };

  const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
  const fail = (where, e) => { if (M.err.length < 30) M.err.push(where + ': ' + String(e && e.message || e)); };

  function targetOf(name) {
    if (typeof name !== 'string') return null;
    const at = name.indexOf('@');
    if (at <= 0) return null;
    const spr = name.slice(0, at);
    return TARGETS[spr] ? spr : null;
  }

  // ---- attack pose vocabulary (same normalisation as fndS74 / fndS78) ----
  const AMP = {
    u0: 0.45, u1: 0.72, u15: 0.88, u2: 1.0,
    s1: 0.82, s12: 0.94, s2: 1.0, s23: 0.92, s3: 0.80,
    r0: 0.62, r1: 0.46, r2: 0.24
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

  function poseFor(style, atk) {
    const a = atk.a, side = atk.side, fam = atk.fam;
    const P = {
      side, hover: 0,
      lean: 0, rear: 0, crouch: 0, spread: 0,
      armX: 0, armY: 0, offX: 0, wingY: 0, bob: 0
    };
    const isOv = fam === 'ov' || fam === 'pl';
    const isCa = fam === 'ca';

    if (style === 'winged') {
      P.hover = 1;
      if (atk.phase === 'u') {
        P.rear = 0.14 * a; P.spread = 0.15 * a; P.wingY = -0.18 * a;
        P.lean = -0.14 * side * a; P.bob = -0.05 * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.12 * a; P.spread = -0.06 * a; P.wingY = 0.18 * a;
        P.lean = 0.22 * side * a; P.armX = 0.14 * a; P.armY = 0.10 * a; P.bob = 0.05 * a;
      } else {
        P.crouch = 0.05 * a; P.wingY = 0.06 * a; P.lean = 0.09 * side * a;
      }
      return P;
    }

    if (style === 'wisp') {
      P.hover = 1;
      if (atk.phase === 'u') {
        P.rear = 0.12 * a; P.spread = 0.14 * a; P.lean = -0.18 * side * a; P.bob = -0.06 * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.08 * a; P.spread = 0.16 * a; P.lean = 0.26 * side * a; P.bob = 0.05 * a;
      } else {
        P.lean = 0.10 * side * a; P.spread = 0.05 * a;
      }
      return P;
    }

    if (style === 'swoop') {
      P.hover = 0.6;
      if (atk.phase === 'u') {
        P.rear = 0.13 * a; P.spread = 0.08 * a; P.lean = -0.20 * side * a;
        P.armX = -0.14 * a; P.armY = -0.16 * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.10 * a; P.spread = 0.10 * a; P.lean = 0.25 * side * a;
        P.armX = 0.20 * a; P.armY = 0.14 * a;
      } else {
        P.crouch = 0.04 * a; P.lean = 0.10 * side * a; P.armX = 0.08 * a;
      }
      return P;
    }

    if (style === 'maiden') {
      if (atk.phase === 'u') {
        P.rear = 0.10 * a; P.spread = 0.16 * a; P.lean = -0.14 * side * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.12 * a; P.spread = -0.10 * a; P.lean = 0.22 * side * a;
      } else {
        P.crouch = 0.05 * a; P.lean = 0.09 * side * a;
      }
      return P;
    }

    if (style === 'caster' || isCa) {
      if (atk.phase === 'u') {
        P.rear = 0.15 * a; P.spread = 0.10 * a; P.lean = -0.13 * side * a;
        P.armX = -0.10 * a; P.armY = -0.18 * a; P.offX = 0.06 * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.08 * a; P.spread = 0.14 * a; P.lean = 0.20 * side * a;
        P.armX = 0.18 * a; P.armY = 0.08 * a; P.offX = 0.10 * a;
      } else {
        P.crouch = 0.04 * a; P.spread = 0.05 * a; P.lean = 0.08 * side * a;
      }
      return P;
    }

    if (style === 'claw') {
      if (atk.phase === 'u') {
        P.rear = 0.15 * a; P.spread = 0.10 * a; P.lean = -0.20 * side * a;
        P.armX = -0.12 * a; P.armY = -0.18 * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.14 * a; P.spread = 0.12 * a; P.lean = 0.26 * side * a;
        P.armX = 0.22 * a; P.armY = 0.15 * a;
      } else {
        P.crouch = 0.06 * a; P.lean = 0.11 * side * a; P.armX = 0.08 * a;
      }
      return P;
    }

    if (style === 'shield') {
      if (atk.phase === 'u') {
        P.rear = 0.11 * a; P.spread = 0.08 * a; P.lean = -0.18 * side * a;
        P.armX = -0.12 * a; P.armY = -0.15 * a; P.offX = 0.06 * a;
      } else if (atk.phase === 's') {
        P.crouch = 0.11 * a; P.spread = 0.10 * a; P.lean = 0.24 * side * a;
        P.armX = 0.20 * a; P.armY = 0.12 * a; P.offX = -0.05 * a;
      } else {
        P.crouch = 0.05 * a; P.lean = 0.10 * side * a;
      }
      return P;
    }

    // 'greatsword' and 'swing': big heroic windup pullback & overhead/sideways slash follow-through
    const heavy = style === 'greatsword' ? 1.08 : 1.0;
    if (atk.phase === 'u') {
      P.rear = (isOv ? 0.18 : 0.13) * a * heavy;
      P.spread = 0.07 * a;
      P.lean = (isOv ? -0.12 : -0.21) * side * a * heavy;
      P.armX = (isOv ? -0.06 : -0.15) * a * heavy;
      P.armY = (isOv ? -0.22 : -0.17) * a * heavy;
      P.offX = 0.05 * a;
    } else if (atk.phase === 's') {
      P.crouch = (isOv ? 0.14 : 0.11) * a * heavy;
      P.spread = 0.10 * a;
      P.lean = (isOv ? 0.16 : 0.26) * side * a * heavy;
      P.armX = (isOv ? 0.14 : 0.22) * a * heavy;
      P.armY = (isOv ? 0.20 : 0.14) * a * heavy;
      if (atk.k === 's3') { P.lean *= 1.08; P.armX *= 1.06; }
    } else {
      P.crouch = 0.05 * a;
      P.spread = 0.04 * a;
      P.lean = 0.11 * side * a;
      P.armX = 0.08 * a;
    }
    return P;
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

  // Smooth invertible whole-sprite displacement (output = source + D). Feet stay planted on grounded sprites.
  const D = new Float64Array(2);
  function disp(A, P, x, y) {
    const v = Math.max(0, (A.bot - y) / A.bh);
    const q = (x - A.cx) / (A.bw * 0.5);
    const body = P.hover ? (P.hover * 0.25 + (1 - P.hover * 0.25) * ss(0, 1, v)) : ss(0.03, 0.96, v);
    const bend = body * (0.55 + 0.45 * body);
    const upper = ss(0.22, 0.88, v);
    const wSide = ss(-0.15, 0.75, q * P.side);
    const offSide = ss(-0.15, 0.75, -q * P.side);
    const outer = Math.min(1, Math.abs(q));

    let dx = P.lean * A.bw * bend;
    dx += P.spread * (x - A.cx) * (0.30 + 0.70 * body);
    dx += P.armX * A.bw * upper * wSide * P.side;
    dx += P.offX * A.bw * upper * offSide * (-P.side);

    let dy = -P.rear * A.bh * upper;
    dy += P.crouch * A.bh * 0.60 * body;
    dy += P.armY * A.bh * upper * wSide;
    dy += P.wingY * A.bh * outer * outer * ss(0.15, 0.92, v);
    dy += P.bob * A.bh;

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

  function scalePose(P, k) {
    return {
      side: P.side, hover: P.hover,
      lean: P.lean * k, rear: P.rear * k, crouch: P.crouch * k, spread: P.spread * k,
      armX: P.armX * k, armY: P.armY * k, offX: P.offX * k, wingY: P.wingY * k, bob: P.bob * k
    };
  }

  function fits(A, P, k, tex, ox, oy) {
    const e = A.edge;
    const S = scalePose(P, k);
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
    const S = scalePose(P, k);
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

  function warp(spr, name, tex, atk, keepTop) {
    const A = anatomy(spr);
    if (!A) return null;
    const off = offsetOf(name, tex, A);
    const ox = off.ox, oy = off.oy;
    const P = poseFor(TARGETS[spr], atk);
    let k = 1;
    if (!fits(A, P, 1, tex, ox, oy)) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) * 0.5;
        if (fits(A, P, mid, tex, ox, oy)) lo = mid; else hi = mid;
      }
      k = lo;
    }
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
    return Object.assign({}, tex, { d: out, f79: 1, f79k: Math.round(k * 100) / 100 });
  }

  let busy = false;
  function fixValue(name, tex) {
    const spr = targetOf(name);
    if (!spr || !tex || !tex.d || tex.f79 || tex.w < 2) return tex;
    const atk = attackOf(name, spr);
    if (!atk) return tex;
    try {
      const r = warp(spr, name, tex, atk, topClear(tex));
      if (!r) return tex;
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

  function afterWrite(name) {
    if (busy) return;
    let t;
    try { t = T[name]; } catch (e) { return; }
    if (!t || !t.d || t.f79) return;
    const r = fixValue(name, t);
    if (r !== t) store(name, r);
  }

  function scan() {
    const t0 = performance.now();
    M.passes++;
    for (const name of Object.keys(T)) {
      if (!targetOf(name)) continue;
      let t;
      try { t = T[name]; } catch (e) { continue; }
      if (!t || !t.d || t.f79) continue;
      const r = fixValue(name, t);
      if (r !== t) store(name, r);
    }
    M.ms += performance.now() - t0;
  }

  // Bake-time interception: fix targeted attack frames as they are stored or lazily materialized.
  // Rendering reads plain data properties with zero per-frame cost.
  try {
    Object.defineProperty = function (obj, prop, desc) {
      if (!busy && obj === T && desc && targetOf(prop)) {
        try {
          if (typeof desc.set === 'function' || typeof desc.get === 'function') {
            const g = desc.get, s = desc.set;
            const d2 = Object.assign({}, desc);
            if (typeof g === 'function') {
              d2.get = function () {
                const v = g.call(this);
                if (!busy && v && v.d && !v.f79) {
                  const r = fixValue(prop, v);
                  if (r !== v) { store(prop, r); return r; }
                }
                return v;
              };
            }
            if (typeof s === 'function') {
              d2.set = function (v) { s.call(this, v); afterWrite(prop); };
            }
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
