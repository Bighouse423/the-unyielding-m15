// ===== fndS38a: Hades / modern-Castlevania style visual pass (prototype, not published) =====
// ?fndS38=0 turns everything off. Per part: ?fndS38grade=0 ?fndS38rim=0 ?fndS38slash=0 ?fndS38atmo=0
// Cost model: grade + rim are baked into the existing 64^3 colour LUT / sprite texels once (zero per-frame work);
// slash + atmo are a few vector fills / pre-baked overlay blits on the 480x270 world canvas before the HUD is blitted.
(function () {
  'use strict';
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = n => new RegExp('[?&]' + n + '=0(&|$)').test(Q);
  const ALL = !off('fndS38');
  const KEEP = /[?&]fndS38ab=1(&|$)/.test(Q);   // capture A/B only: keep full graded backup copies (proc). Normal play keeps only the ungraded originals.
  const M = window.FNDS38 = { v: 'fndS38a', on: ALL, k: { grade: ALL && !off('fndS38grade'), rim: ALL && !off('fndS38rim'), slash: ALL && !off('fndS38slash'), atmo: ALL && !off('fndS38atmo') },
    n: { lut: 0, rim: 0, frames: 0, slash: 0, star: 0, err: 0 }, rimDone: {}, errs: [] };
  if (!ALL) return;
  const fail = (w, e) => { M.n.err++; if (M.errs.length < 8) M.errs.push(w + ': ' + (e && e.message || e)); };
  const cl = v => v < 0 ? 0 : v > 255 ? 255 : v;

  // ---------- biome looks (subtle) ----------
  const LOOKS = {
    warm:   { sh: [-16, -8, 30], hi: [22, 10, -18], con: 0.16, sat: 0.24, sc: 0.55 },
    gothic: { sh: [-14, -10, 34], hi: [18, 7, -12], con: 0.16, sat: 0.22, sc: 0.55 },
    cold:   { sh: [-18, -6, 32], hi: [12, 10, -8], con: 0.15, sat: 0.22, sc: 0.5 },
    hell:   { sh: [-8, -10, 24], hi: [26, 6, -20], con: 0.16, sat: 0.24, sc: 0.55 },
  };
  function biome() {
    let th = ''; try { th = String((window.ART && ART.theme) || (typeof LEVEL !== 'undefined' && LEVEL && (LEVEL.theme || LEVEL.kind)) || ''); } catch (e) { }
    const st = (typeof RUN !== 'undefined' && RUN) ? (RUN.stage | 0) : 1;
    M.theme = th;
    if (/crypt|frost|ice|cave|tomb/i.test(th)) return 'cold';
    if (/hell|lava|infer|fire/i.test(th)) return 'hell';
    if (/gothic|hall|cathedral|chapel/i.test(th) || st === 3) return 'gothic';
    return 'warm';
  }
  M.biome = biome;

  // ---------- 1. grade: folded into FX.lut (applied by the existing postFX LUT loop) ----------
  let graded = null, gradedKey = ''; const LUTBASE = new WeakMap(); const RIMORIG = {};
  function gradeLUT() {
    if (!M.k.grade || typeof FX === 'undefined' || !FX.lut) return;
    const L = FX.lut;
    if (L === graded) return;
    const base = L.slice(); LUTBASE.set(L, base);
    const bk = biome(), Pp = LOOKS[bk];
    for (let i = 0; i < L.length; i++) {
      const q = base[i]; let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
      // S-curve on each channel: smoothstep blended in by Pp.sc, plus a linear contrast term
      const f = x => { let y = x / 255; y = 0.5 + (y - 0.5) * (1 + Pp.con); y = y < 0 ? 0 : y > 1 ? 1 : y; const sm = y * y * (3 - 2 * y); y = y + (sm - y) * Pp.sc; return y * 255; };
      r = f(r); g = f(g); b = f(b);
      let l = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      // vibrancy: stronger on mid/high tones, gentle in deep shadows
      const sat = Pp.sat * (0.55 + 0.45 * Math.min(1, l / 0.35));
      r += (r - l * 255) * sat; g += (g - l * 255) * sat; b += (b - l * 255) * sat;
      l = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      const sw = (1 - l) * (1 - l) * Math.min(1, l / 0.05);
      const hw = l * l;
      r += Pp.sh[0] * sw + Pp.hi[0] * hw; g += Pp.sh[1] * sw + Pp.hi[1] * hw; b += Pp.sh[2] * sw + Pp.hi[2] * hw;
      if (l < 0.04) { const k = (0.04 - l) / 0.04; r += 2 * k; g += 1 * k; b += 5 * k; }
      L[i] = (q & 0xff000000) | (cl(b) << 16) | (cl(g) << 8) | cl(r);
    }
    graded = L; gradedKey = bk; M.n.lut++;
  }

  // ---------- 2. rim / ink silhouette: baked into sprite texels once ----------
  const RIMRX = /^(s_|s3[0-9]c?_|s34c?_|s35c?_|p_)/;
  const RIMSKIP = /(glow|_sheen|halo|^p_(mana|vial|shard|key|rose|chalice|pistol|blade)$)/;
  function bakeRim(name, T) {
    const w = T.w, h = T.h, d = T.d, src = d.slice();
    const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? false : (src[y * w + x] >>> 24) >= 8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = src[i]; if ((q >>> 24) < 8) continue;
      const up = !A(x, y - 1), dn = !A(x, y + 1), lf = !A(x - 1, y), rt = !A(x + 1, y);
      let r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
      if (up || dn || lf || rt) {   // crisp 1px dark-ink outline
        r = r * 0.14 + 2; g = g * 0.12 + 1; b = b * 0.20 + 8;
      } else {
        const up2 = !A(x, y - 2) || !A(x - 1, y - 1) || !A(x + 1, y - 1), lf2 = !A(x - 2, y) || !A(x - 1, y + 1), rt2 = !A(x + 2, y) || !A(x + 1, y + 1);
        const lum = r * 0.3 + g * 0.55 + b * 0.15;
        if (lum > 8 && (up2 || lf2)) { const k = 0.80; r += (255 - r) * k; g += (206 - g) * k * 0.85; b += (120 - b) * k * 0.6; }   // warm gold rim top-left
        else if (lum > 8 && rt2) { const k = 0.70; r += (170 - r) * k * 0.7; g += (150 - g) * k * 0.6; b += (255 - b) * k; }          // cool violet/cyan rim right
      }
      d[i] = (q & 0xff000000) | (cl(b) << 16) | (cl(g) << 8) | cl(r);
    }
  }
  function rimPass() {
    if (!M.k.rim || typeof Engine === 'undefined' || !Engine.tex) return;
    for (const n in Engine.tex) {
      const T = Engine.tex[n]; if (!T || !T.d || T.w < 8) continue;
      if (!RIMRX.test(n) || RIMSKIP.test(n)) continue;
      if (M.rimDone[n] === T.d) continue;
      try { bakeRim(n, T); M.rimDone[n] = T.d; M.n.rim++; if (typeof SPANS !== 'undefined') delete SPANS[n]; } catch (e) { fail('rim ' + n, e); M.rimDone[n] = T.d; }
    }
  }
  M.rebake = rimPass;

  // ---------- hooks: grade after every LUT build; periodic maintenance ----------
  if (typeof buildLUT === 'function') {
    const _bl = buildLUT;
    const wbl = function () { const r = _bl.apply(this, arguments); try { gradeLUT(); } catch (e) { fail('grade', e); } return r; };
    for (const k of Object.getOwnPropertyNames(_bl)) if (k !== 'length' && k !== 'name' && k !== 'prototype' && k !== 'arguments' && k !== 'caller') { try { Object.defineProperty(wbl, k, Object.getOwnPropertyDescriptor(_bl, k)); } catch (e) { } }
    buildLUT = wbl;   // keep marker flags (e.g. buildLUT._m21v) visible
  }
  function evictUnused() {
    try {
      if (typeof Engine === 'undefined' || !Engine.tex) return;
      const liveSpr = new Set();
      if (typeof G !== 'undefined' && G.enemies) {
        for (let i = 0; i < G.enemies.length; i++) { const e = G.enemies[i]; if (e && e.d && e.d.spr) liveSpr.add(e.d.spr); }
      }
      if (typeof G !== 'undefined' && G.boss && G.boss.d && G.boss.d.spr) liveSpr.add(G.boss.d.spr);
      const evictedSpr = new Set();
      const POSE_RE = /^(.+)@(s51|m7|m8)/;
      for (const k of Object.keys(Engine.tex)) {
        const m = POSE_RE.exec(k);
        if (!m) continue;
        const base = m[1];
        if (liveSpr.has(base)) continue;
        delete Engine.tex[k];
        delete BAKED[k];
        delete M.rimDone[k];
        if (typeof SPANS !== 'undefined') delete SPANS[k];
        evictedSpr.add(base);
      }
      if (evictedSpr.size) {
        for (const nm of evictedSpr) {
          if (window.FNDM7 && FNDM7.frames) delete FNDM7.frames[nm];
          if (window.FNDM8 && FNDM8.frames) delete FNDM8.frames[nm];
          if (window.FNDS51 && FNDS51.evictSpr) FNDS51.evictSpr(nm);
        }
      }
      for (const n in BAKED) {
        const T = Engine.tex[n];
        if (!T || BAKED[n].T !== T) delete BAKED[n];
      }
      // Prune WB to only world textures still referenced on the current level
      const liveW = new Set();
      const addW = t => { if (t && t.d) liveW.add(t.d); };
      if (typeof FLOORTEX !== 'undefined') for (const t of FLOORTEX) addW(t);
      if (typeof CEILTEX !== 'undefined') for (const t of CEILTEX) addW(t);
      if (typeof WALLDEFS !== 'undefined') for (const w of WALLDEFS) { if (!w) continue; addW(w.base); if (w.tall && w.tall.t) addW(w.tall.t); else if (w.tall) addW(w.tall); }
      if (typeof M34V !== 'undefined' && M34V) { for (const k of ['f', 'w', 'c']) { const A = M34V[k]; if (A && A.length) for (const t of A) addW(t); } }
      for (let i = WB.length - 1; i >= 0; i--) {
        if (!WB[i] || !liveW.has(WB[i].d)) WB.splice(i, 1);
      }
    } catch (e) { fail('evict', e); }
  }
  M.evictUnused = evictUnused;
  let lastStage = -99, tick = 0, pendingBake = false;
  function maintain() {
    try {
      const st = (typeof RUN !== 'undefined' && RUN) ? RUN.stage : -1;
      if (st !== lastStage) { lastStage = st; pendingBake = false; evictUnused(); bakeAll(); }
      else if (pendingBake || (tick++ & 63) === 0) { bakeAll(3); }
    } catch (e) { fail('maintain', e); }
  }
  M.maintain = maintain;
  M.bakeAll = bakeAll;

  // ---------- overlays (atmo + slash), drawn on the world canvas right before the HUD is blitted ----------
  let VIG = null; const HAZEC = {}; let MOTES = null;
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function vignette() {
    if (VIG) return VIG;
    const c = mk(W, H), x = c.getContext('2d');
    const gr = x.createRadialGradient(W / 2, H / 2, H * 0.30, W / 2, H / 2, W * 0.66);
    gr.addColorStop(0, 'rgba(8,6,22,0)'); gr.addColorStop(0.62, 'rgba(8,6,22,0)'); gr.addColorStop(0.85, 'rgba(8,6,22,0.16)'); gr.addColorStop(1, 'rgba(6,4,18,0.38)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H); VIG = c; return c;
  }
  function hazeImg(bk) {
    if (HAZEC[bk]) return HAZEC[bk];
    const c = mk(W, H), x = c.getContext('2d');
    const top = bk === 'hell' ? [120, 40, 50] : bk === 'cold' ? [70, 100, 150] : [78, 70, 140];
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(' + top.join(',') + ',0.035)'); g.addColorStop(0.45, 'rgba(' + top.join(',') + ',0.01)'); g.addColorStop(1, 'rgba(' + top.join(',') + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const f = x.createLinearGradient(0, H * 0.62, 0, H);
    const warm = bk === 'cold' ? [150, 170, 210] : [190, 120, 70];
    f.addColorStop(0, 'rgba(' + warm.join(',') + ',0)'); f.addColorStop(1, 'rgba(' + warm.join(',') + ',0.035)');
    x.fillStyle = f; x.fillRect(0, H * 0.62, W, H * 0.38);
    HAZEC[bk] = c; return c;
  }
  function motes() {
    if (MOTES) return MOTES;
    let s = 1234; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    MOTES = []; for (let i = 0; i < 26; i++) MOTES.push({ x: R() * W, y: R() * H, sp: 4 + R() * 9, ph: R() * 6.28, warm: R() < 0.75, sz: R() < 0.3 ? 2 : 1 });
    return MOTES;
  }
  function drawAtmo(ctx) {
    const t = G.t || 0;
    const pOp = ctx.globalCompositeOperation, pAl = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(vignette(), 0, 0);
    const m = motes(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < m.length; i++) {
      const p = m[i];
      const y = ((p.y - t * p.sp) % H + H) % H, x = (p.x + Math.sin(t * 0.5 + p.ph) * 9 + W) % W;
      const tw = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.1 + p.ph));
      ctx.globalAlpha = tw; ctx.fillStyle = p.warm ? '#ffc46a' : '#c8c0ff';
      ctx.fillRect(x | 0, y | 0, p.sz, p.sz);
    }
    ctx.globalCompositeOperation = pOp; ctx.globalAlpha = pAl;
  }

  const SC = {
    base: ['#5a2a9a', '#c9a0ff', '#fff6e8'], storm: ['#1f4fa8', '#8fd0ff', '#f0fbff'], frost: ['#1d6f9a', '#9fe8ff', '#ffffff'],
    fire: ['#a8280c', '#ff9a3c', '#fff2c0'], crimson: ['#8a0c24', '#ff4a62', '#ffd8d0'], ruby: ['#8a0c24', '#ff4a62', '#ffd8d0'],
    axe: ['#8a2010', '#ff7040', '#ffe0b0'], skull: ['#1c7a3a', '#7dff9a', '#eafff0'], void: ['#4a1a8a', '#b070ff', '#f4e8ff'],
    rapier: ['#8a2040', '#ff90b0', '#fff0f4'], halberd: ['#2a3f9a', '#9ab8ff', '#f4f8ff'],
  };
  function scol() { let k = (typeof P !== 'undefined' && P.wpn && P.wpn.sword) || 'base'; if (typeof P !== 'undefined' && P.punish > 0) return ['#8a0c24', '#ff3a50', '#ffd0c8']; return SC[k] || SC.base; }
  function crescent(ctx, cx, cy, R, a0, a1, th, cols, alpha) {
    const N = 22;
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    const path = (rin) => {
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + (a1 - a0) * u; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      for (let i = N; i >= 0; i--) { const u = i / N, a = a0 + (a1 - a0) * u; const tp = Math.pow(Math.sin(Math.PI * u), 0.7); const rr = R - th * rin * tp; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      ctx.closePath();
    };
    ctx.globalAlpha = alpha * 0.85; ctx.fillStyle = cols[0]; path(1.0); ctx.fill();
    ctx.globalAlpha = alpha; ctx.fillStyle = cols[1]; path(0.72); ctx.fill();
    ctx.globalAlpha = alpha; ctx.fillStyle = cols[2]; path(0.3); ctx.fill();
    ctx.restore();
  }
  const HIST = [];
  let lastSw = null;
  function circle(a, b, c) {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-3) return null;
    const ux = ((a.x * a.x + a.y * a.y) * (b.y - c.y) + (b.x * b.x + b.y * b.y) * (c.y - a.y) + (c.x * c.x + c.y * c.y) * (a.y - b.y)) / d;
    const uy = ((a.x * a.x + a.y * a.y) * (c.x - b.x) + (b.x * b.x + b.y * b.y) * (a.x - c.x) + (c.x * c.x + c.y * c.y) * (b.x - a.x)) / d;
    return { x: ux, y: uy, r: Math.hypot(a.x - ux, a.y - uy) };
  }
  // Catmull-Rom resample of a polyline
  function smooth(pts, per) {
    const out = []; const m = pts.length;
    for (let i = 0; i < m - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(m - 1, i + 2)];
      for (let j = 0; j < per; j++) {
        const t = j / per, t2 = t * t, t3 = t2 * t;
        out.push({ x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
                   y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) });
      }
    }
    out.push(pts[m - 1]); return out;
  }
  function drawSlash(ctx) {
    if (typeof P === 'undefined' || !P) return;
    const sw = P.sw;
    if (!sw) { HIST.length = 0; lastSw = null; return; }
    let n = HIST.length; if (n < 3) return;
    const dur = (typeof SWING !== 'undefined' && SWING[sw.step]) ? SWING[sw.step].dur : 0.3;
    const ph = sw.t / dur;
    if (ph < 0.1 || ph > 0.93) return;
    // strike path only: start after the last direction reversal (skip the wind-up)
    let start = 0;
    for (let i = n - 2; i >= 1; i--) {
      const ax = HIST[i].x - HIST[i - 1].x, ay = HIST[i].y - HIST[i - 1].y, bx = HIST[i + 1].x - HIST[i].x, by = HIST[i + 1].y - HIST[i].y;
      if (ax * bx + ay * by < 0 && Math.hypot(bx, by) > 6) { start = i; break; }
    }
    let raw = HIST.slice(start);
    // drop near-duplicate samples
    const dd = [raw[0]]; for (let i = 1; i < raw.length; i++) if (Math.hypot(raw[i].x - dd[dd.length - 1].x, raw[i].y - dd[dd.length - 1].y) > 8) dd.push(raw[i]);
    if (dd.length < 3) return;
    const pts = smooth(dd, 6), m = pts.length;
    let len = 0; for (let i = 1; i < m; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (len < 40) return;
    const fo = ph <= 0.5 ? 1 : Math.max(0, 1 - (ph - 0.5) / 0.42); const alpha = Math.min(1, (ph - 0.1) / 0.08) * fo * fo * (3 - 2 * fo);
    if (alpha <= 0.01) return;
    const cols = scol();
    const TH = 26;
    const side = (i, sgn, wmul) => {
      const p = pts[i], pa = pts[Math.max(0, i - 1)], pb = pts[Math.min(m - 1, i + 1)];
      let dx = pb.x - pa.x, dy = pb.y - pa.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const u = i / (m - 1);
      // taper: sharp tail, full body, pointed head
      const w = TH * wmul * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.75);
      return [p.x - dy * w * sgn, p.y + dx * w * sgn];
    };
    const ribbon = (outer, inner) => {   // band between outer edge (sgn +1) and inner edge
      ctx.beginPath();
      for (let i = 0; i < m; i++) { const q = side(i, 1, outer); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      for (let i = m - 1; i >= 0; i--) { const q = inner === null ? side(i, -0.12, outer) : side(i, 1, inner); ctx.lineTo(q[0], q[1]); }
      ctx.closePath();
    };
    ctx.save(); ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.92 * alpha; ctx.fillStyle = cols[0]; ribbon(1.12, null); ctx.fill();     // bold coloured outer edge
    ctx.globalAlpha = 0.9 * alpha; ctx.fillStyle = cols[1]; ribbon(0.92, null); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.95 * alpha; ctx.fillStyle = cols[2]; ribbon(0.62, 0.22); ctx.fill();     // bright core line near outer edge
    ctx.restore();
    M.n.slash++;
  }
  if (typeof drawRot === 'function') {
    const _dr = drawRot;
    drawRot = function (ctx, img, px, py, x, y, rot, sc) {
      const r = _dr.apply(this, arguments);
      if (!M.k.slash || typeof P === 'undefined' || !P || !P.sw || !img) return r;   // no swing: instant pass-through
      try {
        if (img) {
          const swk = (P.wpn && P.wpn.sword) || 'base';
          const S = (typeof SWSPR !== 'undefined') ? (SWSPR[swk] || SWSPR.base) : null;
          if (S && img === Engine.imgs[S[0]]) {
            const fy = arguments[10] || 1; const len = (img.height || 100) - py - 4;
            const ly = -len; const cs = Math.cos(rot), sn = Math.sin(rot);
            const tx = Math.round(x) - ly * fy * sn * sc, ty = Math.round(y) + ly * fy * cs * sc;
            if (lastSw !== P.sw) { HIST.length = 0; lastSw = P.sw; }
            const L = HIST[HIST.length - 1];
            if (!L || Math.hypot(L.x - tx, L.y - ty) > 1.5) HIST.push({ x: tx, y: ty });
            if (HIST.length > 16) HIST.shift();
          }
        }
      } catch (e) { fail('tip', e); }
      return r;
    };
  }

  const STARS = [];
  function star(x, y, size, cols, life, dir) { STARS.push({ x, y, s: size, c: cols, t: 0, life, dir: dir || 0 }); if (STARS.length > 12) STARS.shift(); }
  M.star = star; M.HIST = HIST;
  function drawStars(ctx, rdt) {
    if (!STARS.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    for (let i = STARS.length - 1; i >= 0; i--) {
      const s = STARS[i]; s.t += rdt; const k = s.t / s.life; if (k >= 1) { STARS.splice(i, 1); continue; }
      const grow = k < 0.25 ? k / 0.25 : 1, fade = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
      const R = s.s * (0.6 + 0.4 * grow) * (1 + k * 0.35), r = R * 0.22;
      ctx.globalAlpha = fade;
      const spike = (R1, col) => { ctx.fillStyle = col; ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = s.dir + j * Math.PI / 4 - Math.PI / 2; const rr = (j & 1) ? r * (R1 / R) : R1; const x = s.x + Math.cos(a) * rr, y = s.y + Math.sin(a) * rr; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); ctx.fill(); };
      spike(R * 1.18, '#140a1e'); spike(R, s.c[1]); spike(R * 0.55, s.c[2]);
      ctx.fillStyle = s.c[1];
      for (let j = 0; j < 4; j++) { const a = s.dir + (j - 1.5) * 0.55 + Math.PI; const d = R * (0.9 + k * 1.4); const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; const L = 5 * (1 - k) + 1;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.lineTo(x + Math.cos(a + 1.57) * 1.3, y + Math.sin(a + 1.57) * 1.3); ctx.lineTo(x - Math.cos(a) * L * 0.6, y - Math.sin(a) * L * 0.6); ctx.lineTo(x - Math.cos(a + 1.57) * 1.3, y - Math.sin(a + 1.57) * 1.3); ctx.closePath(); ctx.fill(); }
    }
    ctx.restore();
  }
  const SEEN = new WeakSet();
  let lastParry = 0;
  function pollHits() {
    const S = G.slashes;
    if (S) for (let i = 0; i < S.length; i++) {
      const s = S[i]; if (SEEN.has(s)) continue; SEEN.add(s);
      const pr = project(cam, s.x, s.y, s.z); if (!pr) continue;
      const crit = !!s.heavy || (typeof P !== 'undefined' && P.punish > 0);
      star(pr.x, pr.y, crit ? 32 : 24, scol(), crit ? 0.28 : 0.22, s.ang); M.n.star++;
    }
    if (typeof P !== 'undefined' && P.parryFlash > 0.9 && G.t - lastParry > 0.2) { lastParry = G.t; star(W * 0.36, H * 0.62, 26, ['#6a4a10', '#ffd24a', '#fffbe0'], 0.3, 0.3); M.n.star++; }
  }

  let lastR = 0;
  // ---------- baked grade (zero per-frame cost) ----------
  // The old screen-space grade (canvas filter + full-screen copy every frame) cost ~8 ms/frame. The same transform is now
  // baked ONCE into texture pixel arrays (walls, floors, ceilings, sky, sprites/props) and cached vm_* images.
  // Transform = CSS brightness(1.05) -> contrast(1.12) -> saturate(1.24), then soft-light split-tone ramp at alpha 0.42.
  const GRADE = { contrast: 1.15, sat: 1.92, tone: 0.58, bright: 1.06, floor: 0.034 };   // fndS38a tune: bolder jewel grade + shadow floor lift
  M.GRADE = GRADE;
  const RAMP = {};
  function ramp(bk) {
    if (RAMP[bk]) return RAMP[bk];
    const sh = bk === 'gothic' ? [30, 22, 112] : bk === 'cold' ? [18, 32, 116] : bk === 'hell' ? [56, 16, 84] : [34, 22, 104];
    const hi = bk === 'hell' ? [255, 140, 56] : bk === 'cold' ? [246, 226, 176] : [255, 190, 92];
    const t = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) { const u = i / 255; for (let k = 0; k < 3; k++) t[i * 3 + k] = u < 0.5 ? sh[k] + (128 - sh[k]) * (u / 0.5) : 128 + (hi[k] - 128) * ((u - 0.5) / 0.5); }
    RAMP[bk] = t; return t;
  }
  const soft = (cb, bb) => { if (bb <= 0.5) return cb - (1 - 2 * bb) * cb * (1 - cb); const d = cb <= 0.25 ? ((16 * cb - 12) * cb + 4) * cb : Math.sqrt(cb); return cb + (2 * bb - 1) * (d - cb); };
  const GT = {};   // biome -> Uint8 LUTs (built once per biome)
  function gradeTables(bk) {
    if (GT[bk]) return GT[bk];
    const rp = ramp(bk), S = GRADE.sat, A = GRADE.tone;
    const pre = new Float32Array(256);   // brightness + contrast
    for (let v = 0; v < 256; v++) { let c = v / 255 * GRADE.bright; c = (c - 0.5) * GRADE.contrast + 0.5; pre[v] = c < 0 ? 0 : c > 1 ? 1 : c; }
    const out = [new Uint8Array(1 << 18), new Uint8Array(1 << 18), new Uint8Array(1 << 18)];
    const m = [
      [0.213 + 0.787 * S, 0.715 - 0.715 * S, 0.072 - 0.072 * S],
      [0.213 - 0.213 * S, 0.715 + 0.285 * S, 0.072 - 0.072 * S],
      [0.213 - 0.213 * S, 0.715 - 0.715 * S, 0.072 + 0.928 * S]];
    for (let r = 0; r < 64; r++) for (let g = 0; g < 64; g++) for (let b = 0; b < 64; b++) {
      // 6-bit cube centres -> 8-bit representative
      const R0 = pre[Math.min(255, r * 4 + 2)], G0 = pre[Math.min(255, g * 4 + 2)], B0 = pre[Math.min(255, b * 4 + 2)];
      const c = [0, 1, 2].map(k => { const v = m[k][0] * R0 + m[k][1] * G0 + m[k][2] * B0; return v < 0 ? 0 : v > 1 ? 1 : v; });
      const li = Math.round((c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) * 255);
      const idx = (r << 12) | (g << 6) | b;
      const o = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const bl = soft(c[k], rp[li * 3 + k] / 255); const v = c[k] * (1 - A) + bl * A; o[k] = v < 0 ? 0 : v > 1 ? 1 : v; }
      // shadow floor: lift the darkest tones slightly toward cool indigo so blacks never crush
      const lo = o[0] * 0.299 + o[1] * 0.587 + o[2] * 0.114;
      if (lo < 0.14) { const w = (0.14 - lo) / 0.14, F = GRADE.floor * w; const fl = [F * 0.7, F * 0.6, F * 1.5]; for (let k = 0; k < 3; k++) o[k] = Math.min(1, o[k] + fl[k] * (1 - o[k])); }
      for (let k = 0; k < 3; k++) out[k][idx] = Math.round(o[k] * 255);
    }
    GT[bk] = out; return out;
  }
  function gradeArray(d, bk) {
    const t = gradeTables(bk), tr = t[0], tg = t[1], tb = t[2];
    for (let i = 0; i < d.length; i++) {
      const q = d[i]; if ((q >>> 24) === 0) continue;
      const idx = ((q & 0xfc) << 10) | ((q >> 4) & 0xfc0) | ((q >> 18) & 0x3f);
      d[i] = (q & 0xff000000) | (tb[idx] << 16) | (tg[idx] << 8) | tr[idx];
    }
  }
  M.gradeArray = gradeArray;
  // originals: name -> {T, d, orig, proc, rim}
  const BAKED = {}; const SKIPTEX = /^(ic_|txt|font|ui_)/;
  let bakedBk = '';
  function bakeAll(budgetMs) {
    if (typeof Engine === 'undefined' || !Engine.tex) return;
    const bk = biome();
    const regrade = bk !== bakedBk; bakedBk = bk;
    const tEnd = (budgetMs > 0 && !regrade) ? (performance.now() + budgetMs) : 0;
    let partial = false;
    for (const n in Engine.tex) {
      if (tEnd && performance.now() >= tEnd) { partial = true; break; }
      const T = Engine.tex[n]; if (!T || !T.d || T.d.length < 4 || SKIPTEX.test(n)) continue;
      let e = BAKED[n];
      if (e && e.T === T && e.d === T.d) {
        if (regrade && AB && e.derived) { try { regradeDerived(n, e, bk); } catch (er) { fail('regrade derived ' + n, er); } continue; }
        if (regrade && AB && !e.orig) continue;
        if (regrade && AB) { T.d.set(e.orig); if (e.rim) bakeRim(n, T); if (M.k.grade) gradeArray(T.d, bk); e.proc = KEEP ? T.d.slice() : T.d; e.bk = bk; if (typeof SPANS !== 'undefined') delete SPANS[n]; }
        continue;
      }
      // new texture (or replaced). Derivatives named base@xxx are copied from an already-processed base -> already graded.
      const at = n.indexOf('@'); const base = at > 0 ? n.slice(0, at) : null;
      const be = base && BAKED[base];
      try {
        if (be && be.d !== T.d && baseOfGraded(T, be)) { BAKED[n] = { T, d: T.d, orig: null, proc: T.d, rim: false, derived: base, bk: bakedBk }; continue; }
        const orig = T.d.slice();
        const isSpr = RIMRX.test(n) || (base && RIMRX.test(base));
        const rim = M.k.rim && isSpr && !RIMSKIP.test(n);
        if (rim) bakeRim(n, T);
        if (M.k.grade) gradeArray(T.d, bk);
        BAKED[n] = { T, d: T.d, orig, proc: KEEP ? T.d.slice() : T.d, rim, bk };
        if (typeof SPANS !== 'undefined') delete SPANS[n];
        M.n.baked = (M.n.baked || 0) + 1; if (rim) M.n.rim++;
      } catch (er) { fail('bake ' + n, er); }
    }
    pendingBake = partial;
    if (partial) return;
    bakeVM();
    bakeWorld();
    hookSky();
    try { snapSources(); } catch (e) { fail('srcSnap', e); }
  }
  // a derivative is "already graded" if its opaque pixels are a subset of the processed base's colours (cheap sample check)
  function baseOfGraded(T, be) {
    const pr = be.proc && be.proc !== be.d ? be.proc : be.d; if (!pr) return false;
    const set = be._set || (be._set = new Set(pr));
    const oset = be._oset || (be.orig ? (be._oset = new Set(be.orig)) : null);
    let hitP = 0, hitO = 0, tot = 0; const d = T.d, step = Math.max(1, (d.length / 400) | 0);
    for (let i = 0; i < d.length; i += step) { const q = d[i]; if ((q >>> 24) < 8) continue; tot++; if (set.has(q)) hitP++; if (oset && oset.has(q)) hitO++; }
    if (!tot) return true;
    return hitP >= hitO && hitP / tot > 0.6;
  }
  // world surfaces are NOT Engine.tex: m21art swaps FLOORTEX / CEILTEX / WALLDEFS for enhanced copies, and the m19.5 sky
  // repaints its own double buffers a few rows per frame. Grade those copies once (re-grade only if rewritten).
  const WB = [];   // {t, d, orig, proc, bk}
  const WMAP = new WeakMap();
  // cheap fingerprint of a pixel array (sampled) used to notice external rewrites when no graded backup copy is kept
  // sampled snapshot (~64 pixels, same sampling as sampleEq) used to notice external rewrites when no graded backup copy is kept
  function fp(d) { const st = Math.max(1, (d.length / 64) | 0); const o = new Uint32Array(Math.ceil(d.length / st)); let k = 0; for (let i = 0; i < d.length; i += st) o[k++] = d[i]; return o.subarray(0, k); }
  function sampleEqFp(d, f) { if (!f) return false; const st = Math.max(1, (d.length / 64) | 0); let eq = 0, tot = 0, k = 0; for (let i = 0; i < d.length; i += st, k++) { tot++; if (k < f.length && d[i] === f[k]) eq++; } return tot ? eq / tot >= 0.98 : true; }
  // derived frame after a biome change: map its pixels from the base's previous graded colours to the base's newly graded colours
  function regradeDerived(n, e, bk) {
    const d = e.T.d;
    let be = BAKED[e.derived], guard = 0; while (be && !be.orig && be.derived && guard++ < 6) be = BAKED[be.derived];
    const oldBk = e.bk || '';
    if (!be || !be.orig || !oldBk || oldBk === bk) { e.bk = bk; return; }
    const key = oldBk + '>' + bk;
    const maps = be._dm || (be._dm = {});
    let map = maps[key];
    if (!map) {
      const mk2 = (k2) => { const c = { w: be.T.w, h: be.T.h, d: be.orig.slice() }; if (be.rim) bakeRim('', c); gradeArray(c.d, k2); return c.d; };
      const oldG = mk2(oldBk), newG = mk2(bk);
      map = new Map(); for (let i = 0; i < oldG.length; i++) if (!map.has(oldG[i])) map.set(oldG[i], newG[i]);
      maps[key] = map;
    }
    for (let i = 0; i < d.length; i++) { const o = map.get(d[i]); if (o !== undefined) d[i] = o; }
    e.bk = bk; e.proc = KEEP ? d.slice() : d;
    if (typeof SPANS !== 'undefined') delete SPANS[n];
    M.n.dre = (M.n.dre || 0) + 1;
  }
  function sampleEq(d, ref) { let eq = 0, tot = 0; const st = Math.max(1, (d.length / 64) | 0); for (let i = 0; i < d.length && i < ref.length; i += st) { tot++; if (d[i] === ref[i]) eq++; } return tot ? eq / tot : 1; }
  function bakeWorldTex(t, bk) {
    if (!t || !t.d || t.d.length < 4) return false;
    let e = WMAP.get(t.d);
    if (!e) { const orig = t.d.slice(); if (M.k.grade && AB) gradeArray(t.d, bk); e = { t, d: t.d, orig, proc: KEEP ? t.d.slice() : t.d, bk, fp: fp(t.d) }; WMAP.set(t.d, e); WB.push(e); M.n.world = (M.n.world || 0) + 1; return !!(M.k.grade && AB); }
    if (!AB) return false;
    if (e.bk !== bk) { t.d.set(e.orig); if (M.k.grade) gradeArray(t.d, bk); e.proc = KEEP ? t.d.slice() : t.d; e.bk = bk; e.fp = fp(t.d); return true; }
    // rewritten by someone else? (matches neither our graded nor original sample) -> treat current as new original
    if (!KEEP) {
      if (e.fp === undefined) e.fp = fp(e.d);
      if (!sampleEqFp(t.d, e.fp) && sampleEq(t.d, e.orig) < 0.98) { e.orig = t.d.slice(); if (M.k.grade) gradeArray(t.d, bk); e.fp = fp(t.d); M.n.wre = (M.n.wre || 0) + 1; return true; }
      
      return false;
    }
    if (sampleEq(t.d, e.proc) < 0.98 && sampleEq(t.d, e.orig) < 0.98) { e.orig = t.d.slice(); if (M.k.grade) gradeArray(t.d, bk); e.proc = t.d.slice(); M.n.wre = (M.n.wre || 0) + 1; return true; }
    return false;
  }
  let mipPending = false;   // a world texture changed since the last mip sync (sticky across calls)
  function bakeWorld() {
    const bk = bakedBk || biome();
    try {
      let changed = false;
      if (typeof FLOORTEX !== 'undefined') for (const t of FLOORTEX) if (bakeWorldTex(t, bk)) changed = true;
      if (typeof CEILTEX !== 'undefined') for (const t of CEILTEX) if (bakeWorldTex(t, bk)) changed = true;
      if (typeof WALLDEFS !== 'undefined') for (const w of WALLDEFS) { if (!w) continue; if (bakeWorldTex(w.base, bk)) changed = true; if (w.tall && w.tall.t) { if (bakeWorldTex(w.tall.t, bk)) changed = true; } else if (w.tall && w.tall.d) { if (bakeWorldTex(w.tall, bk)) changed = true; } }
      if (typeof M34V !== 'undefined' && M34V) { for (const k of ['f', 'w', 'c']) { const A = M34V[k]; if (A && A.length) for (const t of A) if (t && t.d) if (bakeWorldTex(t, bk)) changed = true; } }
      if (changed) mipPending = true;
      // only rebuild mips when some world texture was (re)graded, or when a mip was created lazily (m21b) since the last sync;
      // no-op 64-frame polls then cost only a flag scan instead of rebuilding every mip.
      if (mipPending || freshMips()) { syncAllMips(); mipPending = false; }
    } catch (er) { fail('world', er); }
  }
  M.wb = WB;
  // fndW1.stumps() / fndT2 read wall SOURCE pixels (base.m21src || base).d to decide/build stair-stump wall defs.
  // Give every wall base an m21src that is an ungraded snapshot object (never drawn), so those reads see OFF-identical pixels.
  const SRCSNAP = new WeakMap(); const SNAPOBJS = new WeakSet();
  let BAKED_BY_D = new Map();
  function origOf(t) {
    if (!t || !t.d) return null;
    const e = BAKED_BY_D.get(t.d); if (e && e.orig) return e.orig;
    const w = WMAP.get(t.d); if (w && w.orig) return w.orig;
    return null;
  }
  function snapSources() {
    if (!M.k.grade || typeof WALLDEFS === 'undefined') return;
    BAKED_BY_D = new Map(); for (const n in BAKED) { const e = BAKED[n]; if (e && e.d && e.orig) BAKED_BY_D.set(e.d, e); }
    for (const w of WALLDEFS) {
      if (!w || !w.base || !w.base.d) continue;
      const b = w.base; const cur = b.m21src;
      if (cur && typeof cur === 'object' && SNAPOBJS.has(cur)) { refreshSnap(cur); continue; }
      const src = (cur && typeof cur === 'object' && cur.d) ? cur : b;
      const o = origOf(src); if (!o) continue;
      let sn = SRCSNAP.get(src);
      if (!sn) { sn = Object.assign({}, src, { d: o.slice() }); delete sn.m21; SNAPOBJS.add(sn); SRCSNAP.set(src, sn); sn._s38src = src; }
      else refreshSnap(sn);
      b.m21src = sn; M.n.srcSnap = (M.n.srcSnap || 0) + 1;
    }
  }
  function refreshSnap(sn) { try { const o = origOf(sn._s38src); if (o && o.length === sn.d.length) sn.d.set(o); } catch (e) { } }
  // floor mips (_m21m1/_m21m2) are m21b box-downscales of the floor pixels, built lazily on first use and then cached on the texture.
  // Rebuild them IN PLACE (same objects/arrays, so any cached reference stays valid) directly from the texture's CURRENT t.d,
  // exactly as m21b.boxMip would, so they always match the graded (or ungraded) floor. Previously syncMips graded the mip buffers
  // themselves from a stored snapshot; on progression a floor texture can be replaced by a new object that shares the old mip
  // objects, and the snapshot path then left stale / mismatched mips -> blurred Stage 3 floor on progression.
  function boxInto(dst, src, w, h, scale) {
    const sw = Math.max(1, (w / scale) | 0), sh = Math.max(1, (h / scale) | 0);
    if (dst.length !== sw * sh) return false;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
        const xx = Math.min(w - 1, x * scale + dx), yy = Math.min(h - 1, y * scale + dy);
        const q = src[yy * w + xx];
        r += q & 255; g += (q >> 8) & 255; b += (q >> 16) & 255; a += q >>> 24; n++;
      }
      dst[y * sw + x] = ((a / n) << 24) | ((b / n) << 16) | ((g / n) << 8) | (r / n);
    }
    return true;
  }
  function blurInto(dst, src, w, h) {
    if (dst.length !== w * h) return false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = (x + dx + w) % w, yy = (y + dy + h) % h, q = src[yy * w + xx];
        r += q & 255; g += (q >> 8) & 255; b += (q >> 16) & 255; a += q >>> 24; n++;
      }
      dst[y * w + x] = ((a / n) << 24) | ((b / n) << 16) | ((g / n) << 8) | (r / n);
    }
    return true;
  }
  function syncMips(e) {
    const t = e.t; if (!t || !t.d) return;
    const src = t.d;   // current pixels (graded when ON, original when A/B off or ungraded for generation)
    const w = t.w || 64, h = t.h || 64;
    if (src.length < w * h) return;
    try {
      if (t._m21m1 && t._m21m1.d) boxInto(t._m21m1.d, src, w, h, 2);
      if (t._m21m2 && t._m21m2.d) boxInto(t._m21m2.d, src, w, h, 4);
      if (t._m21mip && t._m21mip.d && t._m21mip.w === w && t._m21mip.h === h) blurInto(t._m21mip.d, src, w, h);
      if (t._m21m1) t._m21m1._s38m = t.d;
      if (t._m21m2) t._m21m2._s38m = t.d;
      if (t._m21mip) t._m21mip._s38m = t.d;
      M.n.mipSync = (M.n.mipSync || 0) + 1;
    } catch (er) { fail('mips', er); }
  }
  // a mip is fresh if it exists but was never synced by fndS38, or was synced from a different pixel array (texture replaced
  // by a new object that shares the old mip objects). Cheap: flag/identity checks only.
  function freshMips() {
    let f = false;
    const one = (t) => { if (f || !t || !t.d) return; if ((t._m21m1 && t._m21m1._s38m !== t.d) || (t._m21m2 && t._m21m2._s38m !== t.d) || (t._m21mip && t._m21mip._s38m !== t.d)) f = true; };
    try {
      if (typeof FLOORTEX !== 'undefined') for (const t of FLOORTEX) one(t);
      if (typeof CEILTEX !== 'undefined') for (const t of CEILTEX) one(t);
      if (typeof WALLDEFS !== 'undefined') for (const w of WALLDEFS) { if (!w) continue; one(w.base); if (w.tall) { one(w.tall.t); one(w.tall); } }
      for (const e of WB) if (e.t) one(e.t);
    } catch (er) { fail('freshMips', er); }
    return f;
  }
  // rebuild the mips of every live world texture (floors, ceilings, walls) from its current pixels
  function syncAllMips() {
    const seen = new Set();
    const one = (t) => { if (!t || seen.has(t) || !(t._m21m1 || t._m21m2 || t._m21mip)) return; seen.add(t); syncMips({ t }); };
    try {
      if (typeof FLOORTEX !== 'undefined') for (const t of FLOORTEX) one(t);
      if (typeof CEILTEX !== 'undefined') for (const t of CEILTEX) one(t);
      if (typeof WALLDEFS !== 'undefined') for (const w of WALLDEFS) { if (!w) continue; one(w.base); if (w.tall) { one(w.tall.t); one(w.tall); } }
      for (const e of WB) if (e.t) one(e.t);
    } catch (er) { fail('mipsAll', er); }
  }
  // sky: grade the rows right after the amortized sky painter writes them (a few rows per frame, ~0 cost)
  function gradeSkyRows(dst, y0, y1, bk) {
    const t = gradeTables(bk), tr = t[0], tg = t[1], tb = t[2];
    const Wd = 512, a0 = Math.max(0, y0) * Wd, a1 = Math.min(dst.length / Wd, y1) * Wd;
    for (let i = a0; i < a1; i++) { const q = dst[i]; if ((q >>> 24) === 0) continue; const idx = ((q & 0xfc) << 10) | ((q >> 4) & 0xfc0) | ((q >> 18) & 0x3f); dst[i] = (q & 0xff000000) | (tb[idx] << 16) | (tg[idx] << 8) | tr[idx]; }
  }
  let skyHooked = false;
  function hookSky() {
    if (skyHooked) return;
    const S = window.M195 && M195.skyState;
    if (S && typeof S.blitRows === 'function' && !S.blitRows._s38) {
      const _b = S.blitRows;
      const w = function (dst, key, t, q, y0, y1) { const r = _b.apply(this, arguments); try { if (AB && M.k.grade && dst) gradeSkyRows(dst, y0, y1, bakedBk || biome()); } catch (e) { fail('sky', e); } return r; };
      w._s38 = 1; S.blitRows = w; skyHooked = true; M.n.skyHook = 1;
    }
  }
  // view-model images: replace Engine.imgs.vm_* with graded canvases (originals kept for restore)
  const VMB = {};
  function bakeVM() {
    if (!M.k.grade || typeof Engine === 'undefined' || !Engine.imgs) return;
    const bk = bakedBk || biome();
    for (const n in Engine.imgs) {
      if (!/^vm_/.test(n)) continue;
      const im = Engine.imgs[n]; if (!im || !im.width) continue;
      const e = VMB[n];
      if (e && e.proc === im && e.bk === bk) continue;
      try {
        const src = e && e.proc === im ? null : im;        // external replacement -> treat as new original
        const orig = e && e.proc === im ? e.orig : im;
        const c = mk(orig.width, orig.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(orig, 0, 0);
        const id = x.getImageData(0, 0, c.width, c.height); gradeArray(new Uint32Array(id.data.buffer), bk); x.putImageData(id, 0, 0);
        c._src = n; VMB[n] = { orig, proc: c, bk }; Engine.imgs[n] = c; M.n.vm = (M.n.vm || 0) + 1;
      } catch (er) { fail('vm ' + n, er); }
    }
  }
  M.baked = BAKED; M.vmb = VMB;
  // capture-only A/B: FNDS38.ab(false) shows the pre-pass pixels (original LUT + original sprite texels, no overlays) in the SAME session
  let AB = true; const LUTGRADED = new WeakMap();
  M.ab = function (on) {
    on = !!on; if (on === AB) return;
    for (const n in BAKED) {
      const e = BAKED[n]; const d = e.T.d;
      if (e.derived) {   // derived frames: swap via stored copies if present
        if (!on) { if (!e.origD) ungradeDerived(n, e); else d.set(e.origD); }
        else if (e.procD) d.set(e.procD);
        if (typeof SPANS !== 'undefined') delete SPANS[n]; continue;
      }
      if (!on) { e.proc = d.slice(); if (e.orig) d.set(e.orig); } else if (e.proc && e.proc !== d) d.set(e.proc);
      if (typeof SPANS !== 'undefined') delete SPANS[n];
    }
    for (const n in VMB) Engine.imgs[n] = on ? VMB[n].proc : VMB[n].orig;
    for (const e of WB) { if (!on) { if (!KEEP || sampleEq(e.d, e.proc) >= 0.98) e.d.set(e.orig); } else { if (!KEEP) { if (sampleEq(e.d, e.orig) >= 0.98) { if (M.k.grade) gradeArray(e.d, e.bk || bakedBk || biome()); e.fp = fp(e.d); } } else if (sampleEq(e.d, e.orig) >= 0.98) e.d.set(e.proc); } }
    AB = on;
    syncAllMips();
    skyResync(on);
  };
  // derived frame: rebuild the ungraded version from the base's original pixels is not trivial; approximate by inverse-free copy:
  // use the base original mapping only when the derived frame is a pure copy - otherwise leave as is.
  function ungradeDerived(n, e) {
    let be = BAKED[e.derived], guard = 0; while (be && !be.orig && be.derived && guard++ < 6) be = BAKED[be.derived];
    const d0 = e.T.d; if (!be || !be.orig || !be.proc) { e.origD = d0.slice(); e.procD = d0.slice(); return; }
    const map = be._inv || (be._inv = (() => { const m = new Map(); for (let i = 0; i < be.proc.length; i++) if (!m.has(be.proc[i])) m.set(be.proc[i], be.orig[i]); return m; })());
    const d = e.T.d; e.procD = d.slice();
    for (let i = 0; i < d.length; i++) { const o = map.get(d[i]); if (o !== undefined) d[i] = o; }
    e.origD = d.slice();
  }
  // sky buffers: rebuild graded/ungraded state by re-grading from... sky is double buffered and rewritten continuously;
  // when switching ON, grade the current front buffer once; when switching OFF the next rebuild (~3-8 frames) repaints it ungraded.
  function skyResync(on) {
    try { const t = Engine.tex.sky; if (!t || !t.d) return; if (on && M.k.grade) { if (!t._s38g) { gradeSkyRows(t.d, 0, t.d.length / 512, bakedBk || biome()); } } } catch (e) { }
  }
  let SCTX = null;
  function overlay(SCR) {
    if (!AB) { M.n.frames++; return; }
    const now = performance.now(); const rdt = Math.min(0.05, (now - lastR) / 1000 || 0.016); lastR = now;
    maintain();
    M.n.frames++;
    const st = G.state;
    if (!(st === 'play' || st === 'dead')) { STARS.length = 0; return; }
    const ctx = SCTX || (SCTX = SCR.getContext('2d'));
    const pOp = ctx.globalCompositeOperation, pAl = ctx.globalAlpha;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';   // transform is SCALE (480x270 units) here
    try {
      if (M.k.atmo && st === 'play') drawAtmo(ctx);
      if (M.k.slash && st === 'play') { pollHits(); drawSlash(ctx); drawStars(ctx, rdt); }
    } catch (e) { fail('overlay', e); }
    ctx.globalCompositeOperation = pOp; ctx.globalAlpha = pAl;
  }
  // Stage generation (newGame -> fndW1.stumps / fndT2) reads wall texture pixels to decide and build stair-stump wall defs,
  // and fndC4 recolours walls from the anchor wall's pixels. If those pixels are graded, maps can differ (samemap).
  // So: swap every baked texture back to its ungraded pixels right before newGame builds the stage, and re-apply the grade
  // right after newGame returns (both synchronous, no frame is drawn in between). Load-time only work; zero per-frame cost.
  const UNG = [];
  function ungradeForGen() {
    UNG.length = 0;
    for (const n in BAKED) { const e = BAKED[n]; if (!e || e.derived || !e.orig) continue; const d = e.T.d; if (d !== e.d) continue; UNG.push([d, d.slice(), e.orig]); d.set(e.orig); }
    for (const e of WB) { if (!e.orig || !e.d) continue; UNG.push([e.d, e.d.slice(), e.orig]); e.d.set(e.orig); }
    try { syncAllMips(); } catch (e) { }   // mips follow the ungraded floor while the stage is generated
  }
  function regradeAfterGen() {
    for (const [d, graded] of UNG) { try { d.set(graded); } catch (e) { } }
    UNG.length = 0;
    try { syncAllMips(); } catch (e) { }   // ...and the graded floor afterwards
  }
  (function hookGen() {
    let tries = 0;
    const t = setInterval(() => {
      if (typeof newGame !== 'function') { if (++tries > 400) clearInterval(t); return; }
      clearInterval(t);
      const _ng = newGame;
      const w = function () {
        let swapped = false;
        try { if (AB && M.k.grade) { ungradeForGen(); swapped = true; } } catch (e) { fail('ungen', e); }
        try { return _ng.apply(this, arguments); }
        finally { if (swapped) { try { regradeAfterGen(); } catch (e) { fail('regrade', e); } try { bakeAll(); } catch (e) { fail('rebake', e); } } }
      };
      for (const k of Object.getOwnPropertyNames(_ng)) if (k !== 'length' && k !== 'name' && k !== 'prototype' && k !== 'arguments' && k !== 'caller') { try { Object.defineProperty(w, k, Object.getOwnPropertyDescriptor(_ng, k)); } catch (e) { } }
      newGame = w; M.n.genHook = 1;
    }, 50);
  })();
  // hook: drawHUD runs after the world canvas was blitted to the screen and before the HUD canvas is blitted,
  // so overlays land on the world only and never tint the HUD / menus.
  try {
    const SCR = document.getElementById('screen');
    const _dh = drawHUD;
    const wdh = function () {
      try { overlay(SCR); } catch (e) { fail('hook', e); }
      return _dh.apply(this, arguments);
    };
    for (const k of Object.getOwnPropertyNames(_dh)) if (k !== 'length' && k !== 'name' && k !== 'prototype' && k !== 'arguments' && k !== 'caller') { try { Object.defineProperty(wdh, k, Object.getOwnPropertyDescriptor(_dh, k)); } catch (e) { } }
    drawHUD = wdh;   // keep marker flags (e.g. drawHUD._m21p) visible
  } catch (e) { fail('install', e); }
})();
