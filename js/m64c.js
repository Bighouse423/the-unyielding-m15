// m64c - THE MYTHIC SHIELDS: THE THORNWHEEL (blood crimson), THE VESPER ROSE (violet), THE HOLLOW CROWN (grave frost). Owner t570u + "nice bro add em in".
// Three more rows in the m63/badass shield table (M63.addShield), a new RARITY.mythic tier (weight 0, above the Starbreaker's legendary).
// Art + FX = TU Art Director's final package (art-direction/epic-shield/final/: generator below verbatim, thrown-only glow, 8 path-length afterimages,
// pixel charge rings, NORMAL blend, no swing trails). Stats + rules = TU Game Designer (design/epic-shield-final.md), starting values.
// Unlock: the Starbreaker first, then (expansion-01 has no stage-5/8 vaults or Black Baron yet -> the doc's fallback): Thornwheel best stage >= 5,
//   Vesper Rose best stage >= 7, Hollow Crown first Lich win. Offered on full post-boss picks from stage 5, one epic per run, 50% / 35% / 100% at
//   stage 9, pity after 2 runs that reached stage 5 without an offer (SAVE.m64c.miss).
// Switches: ?m64c=0 all off (= m64a) | ?m64thorn=0 ?m64rose=0 ?m64crown=0 one shield | ?m64ckick=0 shared catch kick (no plate recoil)
//   ?m64cfx=0 registry look (no AD glow/afterimages/pixel rings) | ?m64cghost=0 no afterimages | ?m64cspec=0 no bleed/mark/crown specials
//   ?m64coffer=0 no offers | ?m64cunl=0 no new unlocks | ?m64cqk=0 clean catch reads only RMB/K/L2 (m64a)
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('m64c');
  const M = window.M64C = { on: !off, k: {}, n: {}, err: [], v: 'm64c' };
  for (const k of ['thorn', 'rose', 'crown']) M.k[k] = !off && !z('m64' + k);
  for (const k of ['kick', 'fx', 'ghost', 'spec', 'offer', 'unl', 'qk']) M.k[k] = !off && !z('m64c' + k);
  const A64 = M.k.dart = !off && !/[?&]m64d=0(&|$)/.test(Q) && !z('m64dart');   // [m64d] AD art fixes 6a/6b/6c/7 (?m64dart=0 or ?m64d=0 = m64b art)
  if (off) return;
  const FNDH_ = !/[?&]fndH=0(&|$)/.test(Q), FNDHRING_ = !FNDH_ || /[?&]fndHring=1(&|$)/.test(Q), FNDHGLOW_ = FNDH_ && !/[?&]fndHglow=0(&|$)/.test(Q), FNDHTXT_ = FNDH_ ? 'bar' : 'ring';   // fndH: epic charge rings off unless ?fndHring=1; wooden-style colour charge glow added (?fndHglow=0 off); toast says 'bar'. ?fndH=0 = fndG
  const FNDHAURA_ = FNDH_ && !/[?&]fndHaura=0(&|$)/.test(Q), FNDHIDLE_ = 0.75, fndHA = { aura: FNDHAURA_ };   // fndH: subtle idle aura in the epic's colour when not charging; charging ramps up from it (?fndHaura=0 off)
  // ---------------- TU Art Director generator (final/js/m63_epic_shields.js, verbatim) ----------------
// m63_epic_shields.js - THORNWHEEL / VESPER ROSE / HOLLOW CROWN: face + back generators, spin frames, HUD/card icons, thrown glow/ghost textures,
// per-shield FX colour table and DESIGNER-SUGGESTION stat table.  (final art, BEER-FAST-approved sheet)
//
// Written in the style of m63.js discFace()/discBack(): per-pixel loop, squashed ellipse (face) / 160x190 plate (back), 4x4 Bayer dither, 3-tone ladders.
// Pure pixel code (no canvas AA), so the Python port (py/esx.py) is pixel-identical (checked: py/parity.py).
// PASTE: inside the m63.js IIFE, directly AFTER discBack() (m63.js l.88).  It needs only m63.js's own helpers: cv(), BAYER, hexc().
// Every colour is a hex already in the game (style-baseline.md / m63.js / rogue.js). Crown's dim glow band #2a7ae0 is rogue.js RARITY.rare.g.
// m63_epic_shields.js - THORNWHEEL / VESPER ROSE / HOLLOW CROWN: face + back generators, spin frames, HUD/card icons, thrown glow/ghost textures,
// per-shield FX colour table and DESIGNER-SUGGESTION stat table.  (final art, BEER-FAST-approved sheet)
//
// Written in the style of m63.js discFace()/discBack(): per-pixel loop, squashed ellipse (face) / 160x190 plate (back), 4x4 Bayer dither, 3-tone ladders.
// Pure pixel code (no canvas AA), so the Python port (py/esx.py) is pixel-identical (checked: py/parity.py).
// PASTE: inside the m63.js IIFE, directly AFTER discBack() (m63.js l.88).  It needs only m63.js's own helpers: cv(), BAYER, hexc().
// Every colour is a hex already in the game (style-baseline.md / m63.js / rogue.js). Crown's dim glow band #2a7ae0 is rogue.js RARITY.rare.g.
const EPIC = (function (cv, BAYER, hexc) {
  const PI = Math.PI, mod = (a, b) => ((a % b) + b) % b, HC = {}, H = h => HC[h] || (HC[h] = hexc(h));
  const tone = (l, th, a, b, c) => H(l > 0.62 + th * 0.2 ? a : l < 0.32 + th * 0.2 ? c : b);
  const SKULL = ['...#####...', '.#########.', '###########', '##ooo#ooo##', '##ooo#ooo##', '###########', '.####.####.', '..#######..', '..#.#.#.#..', '..#######..'];
  // ---- shared per-pixel context (face: squashed ellipse, rotated by `spin`; back: 160x190 plate seen from behind, so u is mirrored) ----
  function mk(px, py, S, squash, spin, blur, back) {
    const c = { px, py, S, blur, back };
    if (back) { c.rx = 76; c.ry = 90; c.u = (px - 80) / 76; c.v = (py - 95) / 90; c.r = Math.hypot(c.u, c.v); c.l = (-c.u * 0.5 - c.v * 0.85) * 0.5 + 0.5; c.ru = -c.u; c.rv = c.v; }
    else { c.cx = (S - 1) / 2; c.rx = S / 2 - 1; c.ry = c.rx * squash; c.u = (px - c.cx) / c.rx; c.v = (py - c.cx) / c.ry; c.r = Math.hypot(c.u, c.v); c.l = (-c.u * 0.6 - c.v * 0.8) * 0.5 + 0.5;
      const cs = Math.cos(spin), sn = Math.sin(spin); c.ru = c.u * cs + c.v * sn; c.rv = -c.u * sn + c.v * cs; }
    c.th = BAYER[(py & 3) * 4 + (px & 3)] / 16; c.ang = Math.atan2(c.rv, c.ru);
    c.at = (dx, dy) => mk(px + dx, py + dy, S, squash, spin, blur, back);
    return c;
  }
  // ============================== THORNWHEEL (unholy / blood): 7 uneven hooked thorns, eye jewel ==============================
  const D2R = PI / 180, TRB = 0.74, THORNS = [[0, 46, .25, .90], [56, 34, .14, .78], [100, 52, .30, .93], [165, 30, .13, .72], [206, 48, .27, .91], [268, 38, .17, .82], [318, 42, .23, .90]];
  const BLOOD = ['#ff6070', '#c8203a', '#5a0814'];
  const tProf = (p, tp) => p < tp ? Math.pow(p / tp, 2.3) : Math.max(0, 1 - Math.pow((p - tp) / (1 - tp), 0.8));
  function tEdge(ang) { const a = mod(ang, 2 * PI); let best = 0, tipk = -1, pk = 0;
    for (let k = 0; k < 7; k++) { const [s, w, h, tp] = THORNS[k], p = mod(a - s * D2R, 2 * PI) / (w * D2R); if (p < 1) { const v = h * tProf(p, tp); if (v > best) { best = v; tipk = k; pk = p; } } }
    return [TRB + best, tipk, pk]; }
  function thornColor(c) {
    const ang = c.ang, K = c.rx / 29, back = c.back, [R, k, p] = tEdge(ang); if (c.r > R) return null;
    const r = c.r, l = c.l, th = c.th, lb = l + 0.10, rim = 1 - (c.rx < 40 ? 3.0 : 4.5) / (TRB * c.rx);   // lb: whole iron body lifted one step (g1: dark-stage readability)
    if (r > TRB) { const [s, w, h, tp] = THORNS[k], ext = (r - TRB) / Math.max(1e-6, R - TRB);
      if (ext > 0.60) return tone(l, th, ...BLOOD);                                     // blood-dipped tip
      if (p < tp * 0.80 && ext > 0.10 && (p > tp * 0.5 || ext > 0.35)) return H(l > 0.40 ? '#7a8098' : '#3e4256');   // silver edge-light on the outer face
      return tone(lb, th, '#4a4e60', '#2e313e', '#17181f'); }
    const rr = r / TRB;
    if (rr > rim) { const a = mod(Math.atan2(c.rv, c.ru) / (2 * PI / (c.rx < 40 ? 16 : 32)), 1); if (!c.blur && Math.min(a, 1 - a) < 0.10) return H('#0c0c12'); return tone(lb, th, '#7a8098', '#3e4256', '#17181f'); }
    if (rr > rim - (c.rx < 40 ? 0.045 : 0.03)) return H('#0c0c12');
    let col = tone(lb, th, '#4a4e60', '#2e313e', '#17181f');
    if (rr < 0.62 && !(A64 && back)) { const kq = 1 - rr / 0.62;   /* [m64d] AD#7: no dithered #5a0814 haze on the held back (smudged the cuff) */ if (kq > 0.55 + (th - 0.5) * 0.5) col = H('#5a0814'); }   // dried-blood haze round the eye
    if (!c.blur) {
      for (let i = 0; i < 7; i++) { const [s, w, h, tp] = THORNS[i], tip = (s + w * tp) * D2R, a = tip - 1.0 * (0.76 - rr);          // blood channels curve into each thorn
        if (rr > 0.34 && rr < 0.76) { const d = Math.abs(mod(ang - a + PI, 2 * PI) - PI) * rr * TRB * c.rx, wd = (0.4 + 2.1 * Math.pow(rr - 0.34, 1.1)) * K * (back ? 1.3 : 1.15);
          if (d < wd) return l > 0.34 ? H('#c8203a') : H('#7a0010'); } }
      if (!back) { const ex = Math.abs(c.u) / 0.34, ey = Math.abs(c.v) / 0.21;               // eye jewel (UPRIGHT: never rotates with the wheel)
        if (ex + ey < 1.0) { if (Math.abs(c.u) < 0.05 && ey < 0.80) return H('#16060e'); if (c.u < -0.05 && c.v < -0.02 && ex + ey > 0.38 && ex + ey < 0.62) return H('#ff9696'); return tone(c.l, c.th, ...BLOOD); }
        if (ex + ey < 1.18) return H('#0c0c12'); }
    }
    return col;
  }
  // ============================== VESPER ROSE (holy / arcane): 8 violet panes in a silver rosette ==============================
  const VRB = 0.86, SLv = '#b8bed4', SMv = '#7a8098', SDv = '#3e4256';
  const vEdgeR = ang => VRB * (0.88 + 0.12 * Math.pow(Math.abs(Math.cos(4 * ang)), 0.55));
  function vPane(rr, d, back) { if (rr < 0.30 || rr > 0.80) return [false, false]; const t = (rr - 0.30) / 0.50, hw = 0.36 * Math.pow(Math.sin(Math.min(1, t * 1.15) * PI / 2), 0.8) * (1 - Math.pow(t, 3.2)), arc = Math.abs(d) * rr, k = back ? 0.80 : 0.62;
    return [arc < hw * k, arc < hw * k + 0.05]; }
  function vesperColor(c) {
    const ang = c.ang, R = vEdgeR(ang), back = c.back; if (c.r > R) return null;
    const r = c.r, l = c.l, th = c.th, rim = 1 - (c.rx < 40 ? 3.0 : 4.5) / (R * c.rx), rr = r / R;
    if (rr > rim) { const a = mod(ang / (2 * PI / 8), 1); if (!c.blur && Math.min(a, 1 - a) < 0.06) return H(back ? SMv : SDv); return tone(l + (back ? 0.12 : 0), th, SLv, SMv, SDv); }   // 8 ticks aligned to the 8 petal tips (period 45 deg; 32 was half-period ambiguous at the 5.625 deg step)
    if (rr > rim - (c.rx < 40 ? 0.05 : 0.03)) return H(back ? '#3e4256' : '#0c0c12');
    const sect = 2 * PI / 8;
    let col = back ? tone(l + 0.22, th, '#4a4e60', '#2e313e', '#17181f') : tone(l, th, '#2e313e', '#17181f', '#0e0f14');
    const rb = r / VRB, a = mod((ang + sect / 2) / sect, 1.0), d = (a - 0.5) * sect, [ins, lead] = vPane(rb, d, back);
    if (ins) { const g = 1 - (rb - 0.30) / 0.50, v = g + (l - 0.5) * 0.45 + (th - 0.5) * 0.35 + (back ? 0.52 : 0);                // held back: glass reads backlit (+0.52, g2)
      if (v > 1.02 && Math.abs(d) * rb < (back ? 0.075 : 0.06)) return H('#d890ff'); if (v > (back ? 0.60 : 0.78)) return H('#7846ff'); if (v > (back ? 0.20 : 0.40)) return H('#5a4f7b'); return H('#393053'); }
    if (lead) return back && l > 0.30 ? H(SLv) : (l > 0.42 ? H(SMv) : H(SDv));
    if (rb < 0.30) {
      if (!c.blur) { const ex = Math.abs(c.u) / 0.19, ey = Math.abs(c.v) / 0.27;                                                // faceted crystal (UPRIGHT)
        if (ex + ey < 1.0 && !back) { if (c.u < 0 && c.v < 0) return H('#d890ff'); if (c.u >= 0 && c.v < 0) return H('#c060ff'); if (c.u < 0) return H('#7846ff'); return H('#5a4f7b'); }
        if (ex + ey < 1.25 && !back) return H('#0c0c12');
        if (back) { const e2 = Math.hypot(c.u, c.v * 0.8); if (e2 < 0.17) return l > 0.55 ? H('#d890ff') : (l > 0.35 ? H('#c060ff') : H('#7846ff')); if (e2 < 0.23) return H('#3e4256'); } }
      return tone(l, th, SLv, SMv, SDv);
    }
    return col;
  }
  // ============================== HOLLOW CROWN (royal / grave-cold): 5 gold spires, fluted iron dome, bone skull ==============================
  const CRB = 0.86, COY = 0.10, GL = '#ffe08a', GM = '#d8a440', GD = '#7a4c14', SPIRES = [[-0.60, 0.80], [-0.32, 0.92], [0.0, 1.0], [0.32, 0.92], [0.60, 0.80]], BASEW = [0.09, 0.11, 0.14, 0.11, 0.09];
  function cSpire(x, y) { for (let i = 0; i < 5; i++) { const [sx, top] = SPIRES[i], base = -Math.sqrt(Math.max(0, CRB * CRB - sx * sx)) * 0.92; if (y > base) continue; const t = (base - y) / (base + top + COY); if (t < 0 || t > 1) continue;
      const w = BASEW[i] * Math.pow(1 - t, 0.8); if (Math.abs(x - sx) < w) return [i, t]; } return null; }
  function skullCh(c) {   // bitmap cell at this pixel (upright, unrotated), also used for the 1px ink ring (g3)
    if (c.back || c.blur) return null; const x = c.ru, y = c.rv - COY, rr = Math.hypot(x, y) / CRB; if (!(rr < 0.62 && Math.hypot(c.u, c.v) < 0.55)) return null;
    const half = 0.40, bx = Math.floor((c.u + half) / (2 * half) * 11), by = Math.floor((c.v + half * 0.80) / (half * 1.60) * 10);
    if (by >= 0 && by < 10 && bx >= 0 && bx < 11) { const ch = SKULL[by][bx]; if (ch !== '.') return [ch, bx, by]; } return null; }
  function crownColor(c) {
    const back = c.back, x = c.ru, y = c.rv - COY, r = Math.hypot(x, y), l = c.l, th = c.th, sp = cSpire(x, y);
    if (r > CRB && !sp) return null;
    if (r > CRB || (sp && r > CRB * 0.9)) { const [i, t] = sp || [0, 0];
      if (sp) { if (Math.abs(t - 0.62) < 0.07 && Math.abs(x - SPIRES[i][0]) < (i === 2 ? 0.030 : 0.022)) return H('#60d0ff'); if (t > 0.86) return H('#fff6d0');
        let col = tone(l, th, GL, GM, GD); if (Math.abs(x - SPIRES[i][0]) < 0.012 && t < 0.8) col = H(l > 0.4 ? GL : GM); return col; } }
    const rr = r / CRB, rimK = 1 - (c.rx < 40 ? 3.0 : 4.5) / (CRB * c.rx);
    if (rr > rimK) { const a = mod(Math.atan2(c.rv - COY, c.ru) / (2 * PI / (c.rx < 40 ? 16 : 32)), 1); if (!c.blur && Math.min(a, 1 - a) < 0.11) return H('#8a5a1c'); return tone(l, th, GL, GM, GD); }
    if (rr > rimK - (c.rx < 40 ? 0.04 : 0.025)) return H('#0c0c12');
    const lf = l - 0.20 * Math.cos(16 * Math.atan2(y, x));   // flute ridge, period 22.5 deg (= frame step). Even/odd parity had a 45 deg period and shimmered.
    let col = tone(lf, th, '#4a4e60', '#2e313e', '#17181f');
    if (!c.blur && rr > 0.45) { const a = mod(Math.atan2(y, x) / (2 * PI / 16), 1); if (Math.min(a, 1 - a) * (2 * PI / 16) * rr * CRB * c.rx < 0.55 * (c.rx / 29)) col = H('#0e0f14'); }
    if (!c.blur) { const ak = Math.atan2(y, x) / (2 * PI / 16), fa = ak - pyRound(ak);                       // gold studs on the facet seams
      for (const rs of (back ? [0.70, 0.50] : [0.70])) { if (mod(pyRound(ak), 2) !== 0 && !back) continue;
        const dpx = Math.hypot((rr - rs) * CRB * c.rx, fa * (2 * PI / 16) * rr * CRB * c.rx);
        if (dpx < 1.35 * Math.pow(c.rx / 29, 0.8) && (rs === 0.70 || rr < 0.62 || back)) return dpx < 0.6 * (c.rx / 29) ? H('#ffe08a') : H('#d8a440'); } }
    const sk = skullCh(c);
    if (sk) { const [ch, bx, by] = sk;
      if (ch === '#' && by <= 1 && (by === 1 || bx === 3 || bx === 5 || bx === 7)) return tone(l, th, GL, GM, GD);   // the hollow crown worn on the brow
      if (ch === '#') return tone(l + 0.12, th, '#c0a070', '#907850', '#684020');                                     // bone
      if (ch === 'o') return (bx === 3 || bx === 7) && by === 4 ? H('#60d0ff') : H('#16060e'); }                        // frost eyes
    else if (!c.blur && !back && rr < 0.70) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (skullCh(c.at(dx, dy))) return H('#16060e'); }   // g3: 1px ink ring round the skull
    return col;
  }
  const pyRound = v => { const f = Math.floor(v), d = v - f; return d < 0.5 ? f : d > 0.5 ? f + 1 : (f % 2 === 0 ? f : f + 1); };   // Python round(): half to even (parity with py/esx.py)
  const COLORFN = { thornwheel: thornColor, vesper: vesperColor, crown: crownColor };
  const FACE_OUT = { thornwheel: A64 ? 'inkc' : 'steel', vesper: 'ink', crown: 'ink' }, BACK_OUT = { thornwheel: ['steel', 'ink'], vesper: ['ink', 'ink'], crown: ['ink', 'ink'] };
  // ---- 1px silhouette pass: 'ink' #120a04 (face) / #1a1008 (plate), 'steel' = rim-light: silver on the lit side, #3e4256 on the shade side ----
  function ring(d, m, Lc, w, h, mode) {   // [m64d] mode 'inkc' = #0e0f14 (AD#6a Thornwheel flight outline)
    const edge = new Uint8Array(w * h), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && !(at(x, y - 1) && at(x, y + 1) && at(x - 1, y) && at(x + 1, y))) edge[y * w + x] = 1;
    for (let i = 0; i < w * h; i++) if (edge[i]) { const q = mode === 'ink' ? H('#120a04') : mode === 'inkc' ? H('#0e0f14') : mode === 'inkp' ? H('#1a1008') : H(Lc[i] > 0.40 ? '#7a8098' : '#3e4256'); d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; m[i] = 0; }
  }
  // RGBA pixel data -> canvas
  const toCanvas = o => { const c = cv(o.w, o.h), x = c.getContext('2d'), id = x.createImageData(o.w, o.h); id.data.set(o.d); x.putImageData(id, 0, 0); return c; };
  // ---- face: squashed ellipse, `spin` rotates body only (centrepiece stays upright) ----
  function faceData(id, S, squash, spin, blur, flight) {
    const fn = COLORFN[id], d = new Uint8ClampedArray(S * S * 4), m = new Uint8Array(S * S), Lc = new Float64Array(S * S);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { const c = mk(px, py, S, squash, spin, blur, false); if (c.r > 1) continue; const col = fn(c); if (!col) continue;
      const i = py * S + px; d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255; m[i] = 1; Lc[i] = c.l; }
    ring(d, m, Lc, S, S, (id === 'thornwheel' && A64 && !flight) ? 'steel' : FACE_OUT[id]); return { w: S, h: S, d };   // [m64d] ink flight outline only on the thrown disc frames (flight=true); the card icon keeps steel
  }
  // ---- back: the held 160x190 plate (same frame + grip bar as discBack()/vm_shield_in) ----
  function backData(id) {
    const W0 = 160, H0 = 190, fn = COLORFN[id], d = new Uint8ClampedArray(W0 * H0 * 4), m = new Uint8Array(W0 * H0), Lc = new Float64Array(W0 * H0);
    for (let py = 0; py < H0; py++) for (let px = 0; px < W0; px++) { const c = mk(px, py, 160, 1, 0, false, true); if (c.r > 1) continue; const col = fn(c); if (!col) continue;
      const i = py * W0 + px; d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255; m[i] = 1; Lc[i] = c.l; }
    for (const mode of BACK_OUT[id]) ring(d, m, Lc, W0, H0, mode === 'ink' ? 'inkp' : mode);
    const x0 = 72, y0 = 38, x1 = 108, y1 = 86, w = 10, ang = Math.atan2(y1 - y0, x1 - x0), Ln = Math.hypot(x1 - x0, y1 - y0), ca = Math.cos(ang), sa = Math.sin(ang);   // hand-grip bar, pure pixels
    const fill = (xa, ya, xb, yb, col) => { const q = H(col); for (let py = 0; py < H0; py++) for (let px = 0; px < W0; px++) { const dx = px + 0.5 - x0, dy = py + 0.5 - y0, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
      if (lx >= xa && lx < xb && ly >= ya && ly < yb) { const i = (py * W0 + px) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; } } };
    fill(-1, -w / 2 - 1, Ln + 1, w / 2 + 1, '#1a0e06'); fill(0, -w / 2, Ln, w / 2, '#8a5220'); fill(0, -w / 2, Ln, -w / 2 + 2, '#c8843c'); for (let i = 4; i < Ln - 2; i += 7) fill(i, -w / 2 + 2, i + 2, w / 2 - 1, '#5a3412');
    return { w: W0, h: H0, d };
  }
  // ---- thrown FX: per-shield colour table (see README-build). bands = dim/mid/bright as [hex, alpha] ----
  const FXC = {
    thornwheel: { name: 'BLOOD CRIMSON', bands: [['#5a0814', 1], ['#a8142a', 1], ['#c8203a', 1]], tint: [200, 32, 58], add: false, ring: [232, 48, 72], ring2: [90, 8, 20], spark: [255, 96, 112], sparkHex: ['#ff6070', '#c8203a'], hit: '#ff6070', ping: '#ff6070' },
    vesper:     { name: 'VESPER VIOLET', bands: [['#393053', 1], ['#7846ff', 1], ['#c060ff', 1]], tint: [120, 70, 255], add: false,  ring: [120, 70, 255], ring2: [57, 48, 83], spark: [216, 144, 255], sparkHex: ['#d890ff', '#7846ff'], hit: '#d890ff', ping: '#d890ff' },
    crown:      { name: 'GRAVE FROST',   bands: [['#2a7ae0', 1], ['#60a0ff', 1], ['#60d0ff', 1]], tint: [96, 208, 255], add: false, ring: [96, 160, 255], ring2: [96, 208, 255], spark: [128, 216, 255], sparkHex: ['#60d0ff', '#60a0ff'], hit: '#80d8ff', ping: '#60d0ff' },
  };
  // glow: 104x70 banded/dithered halo, NO smooth gradient, NO white core. Inner hole is hidden under the disc.
  function glowData(id, w, h, cut) { w = w || 104; h = h || 70; cut = cut == null ? 0.56 : cut; const B = FXC[id].bands.map(b => [H(b[0]), b[1]]), d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x - (w - 1) / 2) / (w / 2), v = (y - (h - 1) / 2) / (h / 2), e = Math.hypot(u, v); if (e > 1 || e < cut - 0.12) continue;
      const f = Math.min(1, (1 - e) / (1 - cut)), t = BAYER[(y & 3) * 4 + (x & 3)] / 16, q = f + (t - 0.5) * 0.5, k = q > 0.74 ? 2 : q > 0.40 ? 1 : q > 0.12 ? 0 : -1; if (k < 0) continue;
      const i = (y * w + x) * 4, b = B[k]; d[i] = b[0][0]; d[i + 1] = b[0][1]; d[i + 2] = b[0][2]; d[i + 3] = Math.round(255 * b[1]); } return { w, h, d }; }
  // afterimage: the disc silhouette recoloured to the shield's 3-tone ladder by luminance (+Bayer), so thorns / lobes / spires trail too
  function ghostData(id, src) { const B = FXC[id].bands.map(b => [H(b[0]), b[1]]), d = new Uint8ClampedArray(src.w * src.h * 4);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const i = (y * src.w + x) * 4; if (!src.d[i + 3]) continue; const lum = (0.3 * src.d[i] + 0.59 * src.d[i + 1] + 0.11 * src.d[i + 2]) / 255, t = BAYER[(y & 3) * 4 + (x & 3)] / 16, q = lum * 1.7 + (t - 0.5) * 0.3, b = B[q > 0.62 ? 2 : q > 0.28 ? 1 : 0];
      d[i] = b[0][0]; d[i + 1] = b[0][1]; d[i + 2] = b[0][2]; d[i + 3] = Math.round(255 * b[1]); } return { w: src.w, h: src.h, d }; }
  // ---- HOLLOW CROWN only: spire-following glow + spire-only afterimages (the crown must never get an even blue ring round its gold disc) ----
  // glow = banded halo hugging ONLY the spire tips (outside the dome rim): it breaks between the 5 spires and spins with them. afterimages = the 5 spires only.
  const GP = 12;   // glow canvas = face + 12px each side (84x84 for the 60px face); world size 0.6*84/60 = 0.84
  function crownSpireMask(S, squash, spin, rmin) { const m = new Uint8Array(S * S);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { const c = mk(px, py, S, squash, spin, false, false); if (c.r > 1) continue; const x = c.ru, y = c.rv - COY;
      if (cSpire(x, y) && Math.hypot(x, y) > CRB * rmin) m[py * S + px] = 1; } return m; }
  function crownGlowData(S, squash, spin) { S = S || 60; squash = squash == null ? 0.62 : squash; spin = spin || 0; const G = S + 2 * GP, sm = crownSpireMask(S, squash, spin, 1.0), fa = faceData('crown', S, squash, spin, false), D = new Int32Array(G * G).fill(1e9);
    for (let my = 0; my < S; my++) for (let mx = 0; mx < S; mx++) if (sm[my * S + mx]) for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const d2 = dx * dx + dy * dy; if (d2 > 20) continue; const i = (my + GP + dy) * G + mx + GP + dx; if (d2 < D[i]) D[i] = d2; }
    const B = FXC.crown.bands.map(b => H(b[0])), d = new Uint8ClampedArray(G * G * 4);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const i = y * G + x; if (D[i] > 20) continue; const iy = y - GP, ix = x - GP; if (iy >= 0 && iy < S && ix >= 0 && ix < S && fa.d[(iy * S + ix) * 4 + 3]) continue;
      const dd = Math.sqrt(D[i]), t = BAYER[(y & 3) * 4 + (x & 3)] / 16, q = 1 - dd / 4.5 + (t - 0.5) * 0.3, k = q > 0.66 ? 2 : q > 0.36 ? 1 : q > 0.12 ? 0 : -1; if (k < 0) continue;
      d[i * 4] = B[k][0]; d[i * 4 + 1] = B[k][1]; d[i * 4 + 2] = B[k][2]; d[i * 4 + 3] = 255; }
    return { w: G, h: G, d }; }
  function crownGhostData(S, squash, spin) { S = S || 60; squash = squash == null ? 0.62 : squash; const f = faceData('crown', S, squash, spin, false), sm = crownSpireMask(S, squash, spin, 0.78);
    for (let i = 0; i < S * S; i++) if (!sm[i]) f.d[i * 4 + 3] = 0; const g = ghostData('crown', f), dim = H(FXC.crown.bands[0][0]), out = new Uint8ClampedArray(g.d);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (g.d[i * 4 + 3]) continue; let near = false;
      for (let oy = -1; oy <= 1 && !near; oy++) for (let ox = -1; ox <= 1; ox++) { if (!ox && !oy) continue; const xx = x + ox, yy = y + oy; if (xx >= 0 && yy >= 0 && xx < S && yy < S && g.d[(yy * S + xx) * 4 + 3]) { near = true; break; } }
      if (near) { out[i * 4] = dim[0]; out[i * 4 + 1] = dim[1]; out[i * 4 + 2] = dim[2]; out[i * 4 + 3] = 255; } }   // +1px dim-blue fringe: the spire streaks read at distance without ever joining into a ring
    return { w: S, h: S, d: out }; }
  // item-card icon (replaces ic_m63shield's smooth radial gradient): banded glow in the shield colour + 50px face
  function icon66(id) { const c = cv(66, 64), x = c.getContext('2d'); x.drawImage(toCanvas(glowData(id, 66, 64, 0.60)), 0, 0); x.drawImage(toCanvas(faceData(id, 50, 1, 0.3, false)), 8, 7); return c; }
  const SPIN = { thornwheel: 16, vesper: 8, crown: 16 };   // spin frames: Vesper is 8-fold symmetric (period 45 deg = 8 frames of 5.625); the other two are not symmetric (16 x 22.5 deg)
  const STEP = id => id === 'vesper' ? PI / 32 : PI / 8;
  const SPINRATE = { thornwheel: [3.0, 3.4], vesper: [2.2, 2.8], crown: [2.4, 3.1] };   // rev/s out / back (TU Animator); spin angle accumulates on game dt, smoothed ~90 ms, no phase reset at the turnaround
  // ---- DESIGNER SUGGESTIONS (not playtested). M.B-style: Object.assign(M.B, EPIC.SH[id].B) when the shield is equipped. Starbreaker row = shipped M.B for comparison. ----
  const SH = {
    starbreaker: { name: 'THE STARBREAKER', rarity: 'legendary', B: { dmg0: 36, dmgK: 30, decay: 0.85, bounce: 3, retFrac: 0.3, sp: 15, back: 19, range: 9, seek: 7, bashMul: 2, parryW: 0.30, chg0: 0.25, chgFull: 0.75, stagger: 0.55, kb: 3.4, pierce: 0, bleed: 0, slow: 0, block: 0.85 } },
    thornwheel:  { name: 'THE THORNWHEEL', rarity: 'mythic', B: { dmg0: 32, dmgK: 24, decay: 0.88, bounce: 4, retFrac: 0.40, sp: 16, back: 20, range: 10, seek: 8, bashMul: 2, parryW: 0.30, chg0: 0.25, chgFull: 0.70, stagger: 0.35, kb: 2.4, pierce: 0, bleed: 1, slow: 0, block: 0.85 } },
    vesper:      { name: 'THE VESPER ROSE', rarity: 'mythic', B: { dmg0: 36, dmgK: 28, decay: 0.90, bounce: 4, retFrac: 0.40, sp: 17, back: 22, range: 9, seek: 7, bashMul: 2, parryW: 0.34, chg0: 0.20, chgFull: 0.60, stagger: 0.45, kb: 3.0, pierce: 0, bleed: 0, slow: 2.5, block: 0.88 } },
    crown:       { name: 'THE HOLLOW CROWN', rarity: 'mythic', B: { dmg0: 50, dmgK: 36, decay: 0.85, bounce: 3, retFrac: 0.40, sp: 13, back: 17, range: 8, seek: 6, bashMul: 3, parryW: 0.28, chg0: 0.30, chgFull: 0.90, stagger: 1.20, kb: 5.0, pierce: 0, bleed: 0, slow: 0, block: 0.92 } },
  };
  return { ids: ['thornwheel', 'vesper', 'crown'], faceData, backData, glowData, ghostData, crownGlowData, crownGhostData, toCanvas, icon66, FXC, SPIN, STEP, SPINRATE, SH,
    face: (id, S, sq, spin, blur) => toCanvas(faceData(id, S, sq, spin, blur)), back: id => toCanvas(backData(id)), hud22: id => toCanvas(faceData(id, 22, 1, 0, false)) };
})(typeof cv === 'function' ? cv : (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
   typeof BAYER !== 'undefined' ? BAYER : [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
   typeof hexc === 'function' ? hexc : h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  // ======================= m64c: rows, art, FX, specials, unlocks, offers =======================
  const M63 = window.M63; if (!M63 || !M63.on || !M63.addShield) { M.err.push('no M63'); return; }
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const poll = (name, fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail(name, e); ok = true; } if (!ok && ++n < 300) setTimeout(go, 120); }; go(); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };   // keeps _m21* / _m63 hook markers on wrapped functions
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const DEBUGRUN = /[?&](stage|kit|depth)=/.test(Q);
  M63.qk = M.k.qk;   // clean catch also reads the dedicated block keys F / C / L / MMB (game.js quickShield)
  // ---- the rows (design/epic-shield-final.md §2; numbers = starting values) ----
  const ART = { m64thorn: 'thornwheel', m64rose: 'vesper', m64crown: 'crown' };
  const S63 = () => M63.S;
  const ROWS = [
    { id: 'm64thorn', name: 'THE THORNWHEEL', rank: 3, own: () => !!(P.mods && P.mods.m64thorn),
      chg0: 0.25, chgFull: 0.70, dmg0: 30, dmgK: 24, decay: 0.88, bounce: 4, bounceFull: 1, walls: 3, seek: 7, range: 10,
      sp0: 14, spK: 4, back: 20, retFrac: 0.30, stag: 0.35, bank: 1.15, lock: 0, spin0: 16, spinK: 6, turn: 9, mana: 4,
      tex: { pre: 'm64c_thornwheel_d', n: 16, period: Math.PI * 2, blur: null },
      heldGlow: '#c8203a', heldGlowRest: '#5a0814', heldGlowMid: '#a8142a',   /* [m64f] AD: middle step of the existing ramp, so the rim never snaps rest -> full at up 0.5 */
      glow: { col: [200, 32, 58], a: 0.25, add: false }, chg: [[232, 48, 72], [90, 8, 20]],
      spark: { n: 16, col: [255, 96, 112], shake: 1.8 },
      trail: { ghosts: 8, col: [200, 32, 58], col2: [90, 8, 20], a: 0.5, life: 0.15, w: 0.26, add: false, fleck: 'star', fcols: [[255, 96, 112], [200, 32, 58]], rate: 90 },
      kb: 2.4, parryW: 0.30, bashMul: 2, blk: 0.85, hit: '#ff6070', pingHex: '#ff6070', ringHex: '#c8203a', fx: { bleed: 1 },
      unlock: { stage: 5 }, desc: 'MYTHIC SHIELD. Throw: shreds up to 4 foes (5 at full charge), 3 wall bounces. Every outbound hit adds a BLEED stack.' },
    { id: 'm64rose', name: 'THE VESPER ROSE', rank: 3, own: () => !!(P.mods && P.mods.m64rose),
      chg0: 0.25, chgFull: 0.70, dmg0: 32, dmgK: 27, decay: 0.85, bounce: 3, bounceFull: 1, walls: 3, seek: 7, range: 9,
      sp0: 13, spK: 4, back: 21, retFrac: 0.15, stag: 0.45, bank: 1.15, lock: 0, spin0: 11, spinK: 5, turn: 10, mana: 6,
      tex: { pre: 'm64c_vesper_d', n: 8, period: Math.PI / 4, blur: null },
      heldGlow: '#c060ff', heldGlowRest: '#7846ff',
      glow: { col: [120, 70, 255], a: 0.25, add: false }, chg: [[120, 70, 255], [57, 48, 83]],
      spark: { n: 16, col: [216, 144, 255], shake: 1.8 },
      trail: { ghosts: 8, col: [120, 70, 255], col2: [57, 48, 83], a: 0.45, life: 0.15, w: 0.26, add: false, fleck: 'star', fcols: [[216, 144, 255], [120, 70, 255]], rate: 90 },
      kb: 3.0, parryW: 0.34, bashMul: 2, blk: 0.85, hit: '#d890ff', pingHex: '#d890ff', ringHex: '#7846ff', fx: { mark: { t: 4.0, hits: 3, max: 6, whip: 1.40, pistol: 1.25, sword: 1.25, boss: 1.10, parryFoes: 2, parryR: 4 } },
      unlock: { stage: 7 }, desc: 'MYTHIC SHIELD. The return pass and perfect parries MARK foes for 4 s: your next 3 whip (x1.4), sword or bolt (x1.25) hits cash in.' },
    { id: 'm64crown', name: 'THE HOLLOW CROWN', rank: 3, own: () => !!(P.mods && P.mods.m64crown),
      chg0: 0.35, chgFull: 1.05, dmg0: 50, dmgK: 40, decay: 0.80, bounce: 2, bounceFull: 0, walls: 2, seek: 6, range: 8,
      sp0: 11, spK: 3, back: 17, retFrac: 0.40, stag: 0.90, bank: 1.15, lock: 0.50, spin0: 13, spinK: 4.5, turn: 7, mana: 4,
      hs: [0.05, 0.03, 0.07], catchHs: 0.04,
      tex: { pre: 'm64c_crown_d', n: 16, period: Math.PI * 2, blur: null },
      heldGlow: '#60a0ff', heldGlowRest: '#2a7ae0',
      glow: { col: [96, 160, 255], a: 0.25, add: false }, chg: [[96, 160, 255], [96, 208, 255]],
      spark: { n: 18, col: [96, 208, 255], shake: 2.0 },
      trail: { ghosts: 8, col: [96, 208, 255], col2: [42, 122, 224], a: 0.6, life: 0.15, w: 0.30, add: false, fleck: null, fcols: [[96, 208, 255], [96, 160, 255]], rate: 70 },
      kb: 5.0, parryW: 0.28, bashMul: 3, blk: 0.90, hit: '#80d8ff', pingHex: '#60d0ff', ringHex: '#60a0ff', fx: { crown: { mul: 1.10, t: 6.0, minHits: 1 } },
      unlock: { win: 1 }, desc: 'MYTHIC SHIELD. A slow, crushing single-target throw: 2 foes, heavy stagger. Catch it CLEAN after a hit and your next throw is CROWNED (+10% first hit).' },
  ];
  if (!A64) for (const r of ROWS) { delete r.heldGlow; delete r.heldGlowRest; delete r.heldGlowMid; }   // [m64d] ?m64dart=0 / ?m64d=0: rows exactly as m64b
  const ROW = {}; for (const r of ROWS) ROW[r.id] = r;
  const live = ROWS.filter(r => M.k[r.id.slice(3)]);   // per-shield flags ?m64thorn=0 ?m64rose=0 ?m64crown=0
  M.ids = () => live.map(r => r.id);
  const curRow = M.cur = () => { const K = M63.curT && M63.curT(); return K && ROW[K.id] ? K : null; };
  M.curId = () => { const K = curRow(); return K ? K.id : null; };
  const owned = () => { for (const r of live) if (P.mods && P.mods[r.id]) return r; return null; };
  // ---- art: the Art Director's generator (EPIC), built once per shield ----
  const FX = EPIC.FXC;
  const toTex = (name, c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); Engine.tex[name] = { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) }; };
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const artDone = M.art = {};
  function buildArt(id) {
    const A = ART[id]; if (artDone[id]) return true; const n = EPIC.SPIN[A], st = EPIC.STEP(A), t0 = performance.now(), pre = 'm64c_' + A;
    Engine.imgs['m64c_in_' + A] = EPIC.back(A);
    const hud = EPIC.hud22(A); Engine.imgs['m64c_hud_' + A] = hud; const ho = cvs(22, 22), hx = ho.getContext('2d'); hx.globalAlpha = 0.35; hx.drawImage(hud, 0, 0); Engine.imgs['m64c_hud_' + A + 'out'] = ho;
    Engine.imgs['ic_' + id] = EPIC.icon66(A);
    for (let k = 0; k < n; k++) { const f = EPIC.faceData(A, 60, 0.62, k * st, false, true);
      toTex(pre + '_d' + k, EPIC.toCanvas(f));
      toTex(pre + '_t' + k, EPIC.toCanvas(A === 'crown' ? EPIC.crownGhostData(60, 0.62, k * st) : EPIC.ghostData(A, f)));
      if (A === 'crown') toTex(pre + '_g' + k, EPIC.toCanvas(EPIC.crownGlowData(60, 0.62, k * st))); }
    if (A !== 'crown') toTex(pre + '_g', EPIC.toCanvas(EPIC.glowData(A)));
    artDone[id] = +(performance.now() - t0).toFixed(1); cnt('art_' + id); return true;
  }
  poll('art', () => { if (typeof Engine === 'undefined' || !Engine.imgs || !Engine.tex) return false;
    let i = 0; const next = () => { const r = ROWS[i++]; if (!r) return; try { buildArt(r.id); } catch (e) { fail('art ' + r.id, e); } setTimeout(next, 0); }; next(); return true; });
  // ---- thrown look: glow + 8 afterimages resampled by PATH LENGTH (exact 0.24 tiles, refresh-rate independent) + the disc ----
  const GAP = 0.24;
  M.ghostsOf = T => ghostsOf(T);   // tests
  function ghostsOf(T) {   // walk the trail back from the head, same segment only (cleared ONLY at T.wb++ bounces and the T.ph='back' turnaround, never on heading change: the curved return keeps its trail), <= 150 ms old
    const tr = S63().trail, seg = T.wb + (T.ph === 'back' ? 100 : 0), out = []; let px = T.x, py = T.y, pz = T.z, pf = T.spin, acc = 0, want = GAP;
    for (let i = tr.length - 1; i >= 0 && out.length < 7; i--) { const q = tr[i]; if (q.seg !== seg || (!(window.M64D && M64D.k.ghost) && G.t - q.t > 0.15)) break;   /* [m64d] QA#5: no wall-clock age cap */
      const dx = q.x - px, dy = q.y - py, dz = q.z - pz, L = Math.hypot(dx, dy);
      while (L > 1e-6 && acc + L >= want && out.length < 7) { const f = (want - acc) / L; out.push({ x: px + dx * f, y: py + dy * f, z: pz + dz * f, f: pf + ((q.f == null ? pf : q.f) - pf) * f, s: out.length + 1 }); want += GAP; }
      acc += L; px = q.x; py = q.y; pz = q.z; pf = q.f == null ? pf : q.f; }
    return out;
  }
  function draw(Sp, T, fr) {
    const K = T.K, A = ART[K.id]; if (!artDone[K.id]) buildArt(K.id); const pre = 'm64c_' + A, crown = A === 'crown', ph = T.phase, tx = K.tex, vl = Math.hypot(T.vx, T.vy) || 1, off = crown && !A64 ? 0.12 : 0, gl0 = A64 && A === 'thornwheel';   // [m64d] AD#6b crown glow centred; AD#6a thornwheel glow:0 (the _g texture already carries the crimson)
    const frOf = a => ((Math.floor(a / (tx.period / tx.n)) % tx.n) + tx.n) % tx.n;
    if (!ph) Sp.push({ tex: crown ? pre + '_g' + fr : pre + '_g', x: T.x - T.vx / vl * off, y: T.y - T.vy / vl * off, z: T.z - (crown ? 0.42 : 0.35), w: crown ? 0.84 : 1.0, h: crown ? 0.84 : 0.7, alpha: Math.min(0.5, 0.30 + 0.20 * T.lvl), lit: false, shadow: false });
    if (M.k.ghost) for (const g of ghostsOf(T)) { const sz = 0.6 * (1 - 0.035 * g.s);
      Sp.push({ tex: pre + '_t' + frOf(g.f), x: g.x, y: g.y, z: g.z - sz / 2, w: sz, h: sz, lit: false, glow: gl0 ? 0 : 0.4, shadow: false, alpha: (ph ? 0.5 : 1) * (window.M64D && M64D.k.trail ? Math.min(0.5, K.trail.a) : 0.50) * Math.pow(1 - g.s / 8, 1.3) });   /* [m64d] AD#4: trail.a applies (cap 0.5) */ cnt('ghost'); }
    Sp.push({ tex: pre + '_d' + fr, x: T.x, y: T.y, z: T.z - 0.3, w: 0.6, h: 0.6, lit: false, glow: gl0 ? 0 : 0.6, shadow: !ph, alpha: ph ? 0.5 : 1 });
  }
  // epicSpin (TU Animator): rev/s per leg, scaled by disc speed, ~90 ms exponential smoothing, accumulates on game dt, no phase reset at the turnaround
  const SPINR = { m64thorn: [3.0, 3.4], m64rose: [2.2, 2.8], m64crown: [2.4, 3.1] };
  function spinFn(K, T, dt) { const r = SPINR[K.id], out = T.ph === 'out', leg = out ? (T.sp0 || 1) : K.back, spd = Math.hypot(T.vx, T.vy) || leg, tgt = r[out ? 0 : 1] * 2 * Math.PI * Math.min(1.3, spd / leg);
    T.w = T.w == null ? tgt : T.w + (tgt - T.w) * (1 - Math.exp(-dt / 0.09)); T.spin += T.w * dt; }
  // ---- charge ring + catch burst on the held plate: pixel rings in the shield colours, normal blend, never a fill ----
  // [m64d] AD#6c held-plate rim: 3px band around the plate silhouette (2 solid rings + a checker ring), cached per plate image + colour
  const RIMW = 3, RIMC = {};
  function rimOf(vm, hex) { const key = vm + hex; if (RIMC[key]) return RIMC[key]; const im = Engine.imgs[vm]; if (!im || !im.width || !hex) return null;
    const w = im.width + 2 * RIMW, h = im.height + 2 * RIMW, c = cvs(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, RIMW, RIMW); const id = x.getImageData(0, 0, w, h), d = id.data, op = new Uint8Array(w * h), q = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
    for (let i = 0; i < w * h; i++) op[i] = d[i * 4 + 3] > 100 ? 1 : 0;
    const out = x.createImageData(w, h), o = out.data;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const i = y * w + xx; if (op[i]) continue; let best = 9;
      for (let dy = -RIMW; dy <= RIMW; dy++) for (let dx = -RIMW; dx <= RIMW; dx++) { const X = xx + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || !op[Y * w + X]) continue; const e = Math.hypot(dx, dy); if (e < best) best = e; }
      if (best > RIMW + 0.2) continue; if (best > 2.2 && ((xx + y) & 1)) continue;
      o[i * 4] = q[0]; o[i * 4 + 1] = q[1]; o[i * 4 + 2] = q[2]; o[i * 4 + 3] = 255; }
    x.clearRect(0, 0, w, h); x.putImageData(out, 0, 0); RIMC[key] = c; return c; }
  M.heldRim = () => A64 && !!curRow();   // m9b.js WFX.shield skips its additive glow for the epics when true
  function local(ctx, sx, sy, rot, sc, ex, c, ca) {
    const K = curRow(); if (!K) return; const S = S63(), f = FX[ART[K.id]], t = G.t, cx = 80, cy = 95, HP = Math.PI / 2, crown = K.id === 'm64crown';
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(rot); ctx.scale(sc * ex, sc); ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt';
    if (A64) { try { const up = P.shieldUp ? (P.raise == null ? 1 : P.raise) : 0, rim = rimOf(K.vm, window.M64F && M64F.k.rim ? (up < 0.33 ? K.heldGlowRest : up < 0.66 ? (K.heldGlowMid || K.heldGlowRest) : K.heldGlow) : (up > 0.5 ? K.heldGlow : K.heldGlowRest));   /* [m64f] 3-step ramp, no RGB lerp (?m64frim=0 = m64e) */   // [m64d] AD#6c: the epic's own held glow = a pixel rim, source-over, never additive
        if (rim) { ctx.globalAlpha = cl(0.28 + 0.20 * up, 0, 1); ctx.drawImage(rim, -RIMW, -RIMW); cnt('heldRim'); } } catch (er) { fail('rim', er); } }
    { const chgOn = !!(S.chg && S.chg.t > 0.12), kG = chgOn && FNDHGLOW_ ? (fndHA.aura ? FNDHIDLE_ + (1 - FNDHIDLE_) * c : Math.max(c, 0.15)) : (fndHA.aura ? FNDHIDLE_ : 0); if (kG > 0) { const TH = K.id === 'm64thorn', GC = TH ? [255, 104, 116] : (K.chg && K.chg[0]) || f.ring, GC2 = TH ? [255, 150, 150] : (K.chg && K.chg[1]) || f.ring2, op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 104); g.addColorStop(0, css(GC, 0.05 * kG)); g.addColorStop(0.72, css(GC, 0.45 * kG * (chgOn ? 0.6 + 0.4 * Math.sin(t * (10 + 16 * c)) : 0.85 + 0.15 * Math.sin(t * 2.2)))); g.addColorStop(0.86, css(GC2, 0.35 * kG)); g.addColorStop(1, css(GC2, 0)); ctx.fillStyle = g; ctx.fillRect(cx - 108, cy - 112, 216, 224); ctx.globalCompositeOperation = op; cnt(chgOn ? 'fndHglow' : 'fndHaura'); } }   // fndH: Thornwheel aura uses a lighter red so it reads on red brick; fndH: same edge glow as the wooden shield, in this epic's charge colours, brightening with the charge
    if (S.chg && S.chg.t > 0.12) { const k = Math.max(c, 0.15), pul = 0.6 + 0.4 * Math.sin(t * (10 + 16 * c));
      if (FNDHRING_) { ctx.globalAlpha = 0.35 * k * pul * (window.M64D && M64D.k.ring && crown && c >= 1 ? cl(1 - (S.chg.t - K.chgFull) / 0.12, 0, 1) : 1); ctx.strokeStyle = css(f.ring2, 1);   /* [m64d] AD#3: outer ring goes with the flash */ ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 88, 102, 0, 0, 6.283); ctx.stroke(); }
      let ra = 0.6 + 0.4 * k, rw = c >= 1 ? 4 : 3;
      if (crown && c >= 1) { const fa = cl((S.chg.t - K.chgFull) / 0.12, 0, 1); ra = window.M64D && M64D.k.ring ? 0.9 * (1 - fa) : 0.9 - 0.65 * fa; rw = 2;   /* [m64d] AD#3 */ cnt('crownRing'); }   // AD watch item: the Crown's #60a0ff full ring stays thin and fades fast
      if (FNDHRING_) { ctx.globalAlpha = ra; ctx.strokeStyle = css(f.ring, 1); ctx.lineWidth = rw; ctx.beginPath(); ctx.ellipse(cx, cy, 80, 94, 0, -HP, -HP + 6.283 * Math.max(0.05, c)); ctx.stroke(); }
      for (let i = 0; i < 14; i++) { const a = i * 0.449 + t * 2.4, d = (1 - ((t * 1.8 + i * 0.071) % 1)) * 50 + 82; ctx.globalAlpha = 0.6 + 0.4 * k; ctx.fillStyle = f.sparkHex[i & 1]; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 1.15) - 1, 3, 3); }
      if (FNDHRING_) { if (c >= 1 && !crown) { ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 30); ctx.strokeStyle = css(f.ring2, 1); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 74, 88, 0, 0, 6.283); ctx.stroke(); } }   // fndH: epic charge rings off (meter bar replaces them)
      cnt('chgDraw'); }
    if (ca >= 0 && ca < 0.25) { const k = ca / 0.25, lw = Math.max(1, Math.round(2 / sc)), cb = S.catchBig || 1;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3927, d = (84 + 46 * k) * cb; ctx.globalAlpha = 0.6 * (1 - k); ctx.fillStyle = f.sparkHex[i & 1]; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 1.15) - 1, 3, 3); }
      ctx.globalAlpha = 0.85 * (1 - k); ctx.strokeStyle = css(f.ring, 1); ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(cx, cy, Math.round((80 + 14 * k) * cb), Math.round((94 + 16 * k) * cb), 0, 0, 6.283); ctx.stroke(); cnt('catchDraw'); }
    ctx.restore();
  }
  // ---- specials ----
  const ST = M.st = { killT: -9, crownT: -9, kick: null, marks: 0, bleedAdds: 0, cash: 0, fangCut: 0 };
  function addBleed(e) {   // the chain-whip bleed rule (rogue.js: stacks cap 3, 4 s, 0.5 s ticks of 2 x stacks x whip mod); thorn-only stacks never feed the Fang heal
    const was = e.bleedT > 0; if (!was) e._m64tb = 1;
    e.bleed = Math.min(3, (was ? e.bleed || 0 : 0) + 1); e.bleedT = 4; e.bleedTick = e.bleedTick || 0; ST.bleedAdds++;
    try { dmgNum(e.x, e.y, e.z + e.h + 0.35, 'BLEED ' + e.bleed, '#ff3050'); } catch (er) { } cnt('bleed');
  }
  const MK = ROW.m64rose.fx.mark;
  function markN() { let n = 0; for (const e of G.enemies) if (e.alive && e._m64mk && e._m64mk.t > G.t && e._m64mk.hits > 0) n++; return n; }
  function mark(e) {
    if (!e || !e.alive || e.hidden) return false; const m = e._m64mk, act = m && m.t > G.t && m.hits > 0;
    if (!act && markN() >= MK.max) { cnt('markCap'); return false; }
    e._m64mk = { t: G.t + MK.t, hits: MK.hits }; ST.marks++; cnt('mark');
    try { S63().fx.push({ k: 'ping', x: e.x, y: e.y, z: e.z + e.h * 0.8, t: G.t, big: true, noring: true, col: '#d890ff' }); dmgNum(e.x, e.y, e.z + e.h + 0.45, 'MARKED', '#d890ff'); } catch (er) { }
    return true;
  }
  const crownRow = ROW.m64crown;
  for (const r of ROWS) {
    r.vm = 'm64c_in_' + ART[r.id]; r.hudI = 'm64c_hud_' + ART[r.id];
    if (M.k.fx) { r.draw = draw; r.local = local; r.noRibbon = true; r.spinFn = (T, dt) => spinFn(r, T, dt); }   // AD §10: the afterimages replace the per-update ribbon (not layered); epicSpin
    r.onHit = (e, T, ret) => { if (!M.k.spec) return;
      if (r.fx.bleed && !ret && e.alive) addBleed(e);
      if (r.fx.mark && ret && e.alive) mark(e); };
    r.onThrow = T => { if (r.fx.crown && M.k.spec && ST.crownT > G.t) { T.m64crowned = 1; ST.crownT = -9; cnt('crownedThrow'); } };
    r.dmgMul = (e, T, ret) => { if (r.fx.crown && T.m64crowned === 1 && !ret && T.hits === 0) { T.m64crowned = 2; cnt('crownHit'); try { dmgNum(e.x, e.y, e.z + e.h + 0.6, 'CROWNED', '#ffd060'); } catch (er) { } return r.fx.crown.mul; } return 1; };
    r.onCatch = (clean, T) => {
      if (r.fx.crown && M.k.spec && clean && T.hits >= r.fx.crown.minHits) { ST.crownT = G.t + r.fx.crown.t; cnt('crownSet'); }
      if (M.k.kick) { P.shieldKick = 0; ST.kick = { t: 0, w: { m64thorn: 1.0, m64rose: 0.8, m64crown: 1.4 }[r.id] || 1 }; cnt('kick'); } };
  }
  M.mark = mark; M.markN = markN;
  // catch kick (TU Animator): -5 px x, +8 px y, +0.07 rot, +0.03 scale; hold 33 ms then tau 45 ms on game dt. game.js reads M63.kick (?m64ckick=0 -> the shared kick).
  function kickTick(dt) { const q = ST.kick; if (!q) { M63.kick = null; return; } q.t += dt; const t = q.t, k = t < 0.033 ? 1 : Math.exp(-(t - 0.033) / 0.045), w = q.w;
    if (k < 0.03) { ST.kick = null; M63.kick = null; return; } M63.kick = { k, dx: -5 * w * k, dy: 8 * w * k, rot: 0.07 * w * k, sc: 0.03 * w * k }; }
  for (const r of live) { const o = M63.addShield(r); M63.shieldIds.add(r.id); const hs0 = o.catchHs;
    Object.defineProperty(o, 'catchHs', { get: () => (G.t - ST.killT < 0.15 ? 0 : hs0), configurable: true }); }   // AD/Animator: no clean-catch freeze right after a kill
  // ---- rarity + items ----
  poll('rarity', () => { if (typeof RARITY === 'undefined') return false; if (!RARITY.mythic) RARITY.mythic = { n: 'MYTHIC', c: '#ff6070', g: '#c8203a', w: 0 }; return true; });   // w 0: never in a random roll
  const PADON = () => typeof PAD !== 'undefined' && PAD.connected;
  const give = M.give = id => { if (!ROW[id]) id = { thornwheel: 'm64thorn', thorn: 'm64thorn', vesper: 'm64rose', rose: 'm64rose', crown: 'm64crown' }[id] || id; if (!ROW[id] || !live.includes(ROW[id])) return 0;
    for (const r of ROWS) if (P.mods) P.mods[r.id] = 0; P.mods.m63sh = 1; P.mods[id] = 1; P.m63out = false; if (M63.S) M63.S.T = null; if (P.off !== 'shield') { P.off = 'shield'; P.swapT = 0; } try { buildArt(id); } catch (e) { } cnt('give'); return 1; };
  M.clear = () => { for (const r of ROWS) if (P.mods) P.mods[r.id] = 0; };
  M63.giveEpic = give;
  const ITEMS = M.items = live.map(r => ({ id: r.id, kind: 'WEAPON', r: 'mythic', name: r.name, icon: 'ic_' + r.id, slot: 'shield', desc: r.desc,
    ok: () => false,   // never in the random pools (rogue.js picks weapons uniformly): offered only by the wrapper below
    take() { give(r.id); try { SAVE.unl = SAVE.unl || {}; SAVE.unl.m63shield = 1; SAVE.unl[r.id] = 1; } catch (e) { } cnt('take_' + r.id);
      try { if (window.M11 && M11.armory && M11.armory.learn) M11.armory.learn(r.id); } catch (e) { }
      try { const f_ = !/[?&]fndF=0(&|$)/.test(location.search); toast(r.name, f_ ? (PADON() ? `MYTHIC - hold L2, hold R2 until the ${FNDHTXT_} is full, then let go to THROW` : `MYTHIC - hold RMB/K, hold LMB/J until the ${FNDHTXT_} is full, then let go to THROW`) : (PADON() ? 'MYTHIC - hold L2, keep R2 held to charge, release to THROW' : 'MYTHIC - hold RMB/K, keep LMB/J held to charge, release to THROW'), '#ff6070', 4); } catch (e) { } } }));
  poll('upg', () => { if (typeof UPG === 'undefined' || typeof rollChoices !== 'function' || !rollChoices._m63) return false;
    for (const it of ITEMS) if (!UPG.find(u => u.id === it.id)) UPG.push(it);
    if (!M.k.offer || rollChoices._m64c) return true;
    const _rc = rollChoices;
    rollChoices = function (mini) { const out = _rc.apply(this, arguments); try { if (!mini && Array.isArray(out)) offer(out); } catch (e) { fail('offer', e); } return out; };
    cp(_rc, rollChoices); rollChoices._m64c = 1; return true; });
  // ---- unlocks (Starbreaker first; expansion-01 has no stage-5/8 vaults or Black Baron yet -> the doc's fallback routes) ----
  const sv = () => { try { if (!SAVE.m64c || typeof SAVE.m64c !== 'object') SAVE.m64c = { miss: 0 }; return SAVE.m64c; } catch (e) { return { miss: 0 }; } };
  const unl = M.unlocked = id => { try { return !!(SAVE.unl && SAVE.unl[id]); } catch (e) { return false; } };
  const starOK = () => { try { return M63.unlocked(); } catch (e) { return false; } };
  function routeOK(r) { const u = r.unlock; try {
    if (u.stage) return Math.max(SAVE.best && SAVE.best.stage || 0, RUN.on ? RUN.stage : 0) >= u.stage;
    if (u.win) return (SAVE.stats && SAVE.stats.wins >= 1) || !!(RUN.on && RUN.won);
  } catch (e) { } return false; }
  function unlockTick(quiet) { if (!M.k.unl || !starOK()) return; for (const r of live) { if (unl(r.id) || !routeOK(r)) continue;
    SAVE.unl[r.id] = 1; cnt('unlock_' + r.id); if (!DEBUGRUN && typeof writeSave === 'function') writeSave();
    if (!quiet) try { toast('MYTHIC SHIELD UNLOCKED', r.name + ' can now be found (stage 5+)', '#ff6070', 3); } catch (e) { } } }
  poll('legacy', () => { if (typeof SAVE === 'undefined' || typeof RUN === 'undefined') return false; unlockTick(true); return true; });
  // ---- offers: post-boss full pick, stage >= 5, one epic per run; 50% first eligible pick, 35% later, 100% at stage 9 if not offered yet; pity at 2 missed runs ----
  const RUNS = () => { if (!RUN.m64 || RUN.m64.seed !== RUN.seed) RUN.m64 = { seed: RUN.seed, epic: undefined, elig: 0, offered: 0, reach5: 0 }; return RUN.m64; };
  const pool = () => live.filter(r => unl(r.id));
  M.offerP = (R, stage, miss) => (!R.offered && (miss >= 2 || stage >= 9)) ? 1 : R.elig === 0 ? 0.5 : 0.35;
  M.rollEpic = (rnd) => { const p = pool(); return p.length ? p[Math.floor((rnd == null ? Math.random() : rnd) * p.length)].id : null; };
  function offer(out) {
    if (!RUN.on || RUN.stage < 5 || !starOK() || owned()) return; const R = RUNS();
    if (R.epic === undefined || (R.epic && !unl(R.epic))) R.epic = M.rollEpic(); if (!R.epic) return;
    const p = M.offerP(R, RUN.stage, sv().miss | 0); R.elig++; cnt('elig');
    if (Math.random() >= p) return;
    const it = ITEMS.find(i => i.id === R.epic); if (!it || out.includes(it)) return;
    const wi = out.findIndex(u => u && u.kind === 'WEAPON'); if (wi >= 0) out[wi] = it; else if (out.length >= 3) out[out.length - 1] = it; else out.push(it);
    R.offered++; sv().miss = 0; cnt('offer'); cnt('offer_' + it.id);
  }
  poll('newrun', () => { if (typeof newRun !== 'function') return false; if (newRun._m64c) return true; const _n = newRun;
    newRun = function () { try { const R = RUN.m64; if (R && R.reach5 && R.epic && !R.offered && !DEBUGRUN) { sv().miss = (sv().miss | 0) + 1; cnt('miss'); } RUN.m64 = null; ST.crownT = -9; } catch (e) { fail('newrun', e); } return _n.apply(this, arguments); };
    cp(_n, newRun); newRun._m64c = 1; return true; });
  // ---- hooks: tick, hurt (crown lost, rose parry marks), damage (rose cash-in, thorn bleed bookkeeping), Fang heal cut ----
  poll('update', () => { if (typeof update !== 'function' || !update._m63) return false; if (update._m64c) return true; const _u = update;
    update = function (dt) { const r = _u.apply(this, arguments); try { if (G.state === 'play') { kickTick(dt); if (RUN.on) { unlockTick(false); if (RUN.stage >= 5 && pool().length && starOK()) RUNS().reach5 = 1; } } } catch (e) { fail('tick', e); } return r; };
    cp(_u, update); update._m64c = 1; return true; });
  poll('hurt', () => { if (typeof hurtPlayer !== 'function' || !hurtPlayer._m63) return false; if (hurtPlayer._m64c) return true; const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) { const r = _h.apply(this, arguments);
      try { if (r === 'hit' && ST.crownT > G.t) { ST.crownT = -9; cnt('crownLost'); }
        const K = curRow(); if (r === 'parry' && K && K.fx.mark && M.k.spec) { let n = 0; const src = opt && opt.src; if (src && mark(src)) n++;
          if (src) for (const e of G.enemies) { if (n >= 1 + MK.parryFoes) break; if (e === src || !e.alive || !e.awake || e.hidden) continue; if (Math.hypot(e.x - src.x, e.y - src.y) <= MK.parryR && mark(e)) n++; }
          cnt('parryMark'); } } catch (e) { fail('hurt', e); }
      return r; };
    cp(_h, hurtPlayer); hurtPlayer._m64c = 1; return true; });
  poll('dmg', () => { if (typeof damageEnemy !== 'function' || !damageEnemy._m63) return false; if (damageEnemy._m64c) return true; const _d = damageEnemy;
    damageEnemy = function (e, dmg, o) { let stun = null;
      try { if (e && o && !o.dot) {
          const sword = o.src === 'sword' || o.src === 'finisher';
          if ((o.src === 'whip' && P.wpn && P.wpn.whip === 'chain') || (sword && P.wpn && P.wpn.sword === 'rapier' && typeof synOn === 'function' && synOn('fang'))) e._m64tb = 0;   // a whip/rapier stack: bleed is no longer thorn-only
          const m = e._m64mk;
          if (M.k.spec && m && m.hits > 0 && m.t > G.t && (o.src === 'whip' || o.src === 'sword' || o.src === 'pistol')) {
            const boss = e.d && e.d.boss, mul = boss ? MK.boss : MK[o.src]; dmg *= mul; arguments[1] = dmg; m.hits--; ST.cash++; cnt('cash_' + o.src);
            if (o.src === 'whip' && !boss) stun = e;
            if (m.hits <= 0) e._m64mk = null; } } } catch (er) { fail('dmg', er); }
      const wasA = !!(e && e.alive), r = _d.apply(this, arguments); if (wasA && !e.alive) ST.killT = G.t;   // killT only on an alive -> dead transition
      if (stun && stun.alive) { stun.stagger = Math.max(stun.stagger || 0, 0.25); stun.state = 'stagger'; stun.st = 0; stun.atk = null; }   // +0.25 s stun AFTER the hit (no stagger bonus on the cash-in itself)
      return r; };
    cp(_d, damageEnemy); damageEnemy._m64c = 1; return true; });
  poll('fang', () => { if (typeof rogueEnemyTick !== 'function') return false; if (rogueEnemyTick._m64c) return true; const _t = rogueEnemyTick;
    rogueEnemyTick = function (e, dt) { if (!(e && e._m64tb && e.bleedT > 0 && P.mods && P.mods.fang)) return _t.apply(this, arguments);
      const hp0 = P.hp, r = _t.apply(this, arguments); if (P.hp > hp0) { P.hp = hp0; ST.fangCut++; cnt('fangCut'); } return r; };
    cp(_t, rogueEnemyTick); rogueEnemyTick._m64c = 1; return true; });
  M.status = () => ({ on: M.on, k: M.k, n: M.n, err: M.err, cur: M.curId(), art: artDone, rows: live.map(r => r.id), unl: live.map(r => [r.id, unl(r.id)]), run: RUN.m64 || null, miss: sv().miss | 0, st: ST });
})();
