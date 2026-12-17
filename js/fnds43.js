// ===== fndS43a: Biome & Wall Detail Pass + Hanging Chain Shimmer Fix (build 4 of 5) =====
// ?fndS43=0 turns everything off. Parts: ?fndS43ch=0 (chain shimmer fix) | ?fndS43bio=0 (biome / wall detail pass)
// Cost model: everything is baked ONCE per stage (when the stage's wall table is first seen) into cached 64-texel-per-metre wall
// textures that the existing raycaster already samples. No new per-frame drawing: the only per-frame work is a reference
// compare to notice a new stage, and the m34 swaying free-hanging chain billboards are removed (less per-frame work than before).
//  CH : (1) m34 free-hanging chain props (8px-wide billboards, w 0.075, swaying 1.5 cm every frame = the leftover crawl) are taken
//       out of the prop list and re-baked as iron chains stamped INTO the wall face they hung beside.
//       (2) m21b's baked chain walls drew a 64x128 chain image stretched over 2.2 m (58 texels/m vs the 64/m brick grid, 3-texel
//       high-contrast links): rebuilt as a composite of the cell's own brick texture + chain links drawn at integer texel
//       coordinates, z0/z1 snapped to the 1/64 m texel grid, so every chain texel lands exactly on a wall texel (no fractional drift).
//       (3) cage chains: chain texture re-cut with solid 2-texel links (texture-time only).
//  BIO: per-biome carved pilasters (plinth, fluted shaft, biome capital, emblem medallion, baked top light + foot AO, cast shadow)
//       stamped on irregularly spaced straight wall cells, stone-only (never openings / glass: no windows anywhere, tunnels included).
// Never touched: secret / false / loose / cracked walls (and 2 cells around them), doors, gates, puzzles, menus, story text,
// gameplay, bosses, collision, map tables (WT / SOLID untouched: overrides live in the m34 per-cell table).
(function () {
  'use strict';
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = n => new RegExp('[?&]' + n + '=0(&|$)').test(Q);
  const ALL = !off('fndS43');
  const M = window.FNDS43 = { v: 'fndS43a', on: ALL, k: { ch: ALL && !off('fndS43ch'), bio: ALL && !off('fndS43bio') },
    n: { stages: 0, chainWall: 0, chainDrop: 0, rebake: 0, relief: 0, tex: 0, cageTex: 0, ms: 0, err: 0 }, errs: [], biome: '', undo: [], ab: null, _pt: 0, _settle: 0 };
  if (!ALL) return;
  const fail = (w, e) => { M.n.err++; if (M.errs.length < 8) M.errs.push(w + ': ' + (e && e.message || e)); };
  const cl = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  const pk = (r, g, b) => (0xff000000 | (cl(b) << 16) | (cl(g) << 8) | cl(r)) >>> 0;
  const R_ = p => p & 255, G_ = p => (p >> 8) & 255, B_ = p => (p >> 16) & 255;
  const TPM = 64;                                   // texels per metre (matches drawFace's 64-row wall grid)
  const snap = v => Math.round(v * TPM) / TPM;
  const inRun = () => { try { return typeof RUN !== 'undefined' && RUN.on && !RUN.hub && G.state !== 'title'; } catch (e) { return false; } };

  // ---------- undo log (capture-only A/B: FNDS43.ab(false/true)) ----------
  function setK(o, k, v) { M.undo.push([o, k, o[k], v]); o[k] = v; }
  M.ab = function (on) { layerOn = !!on; const L = M.undo; if (on) for (let i = 0; i < L.length; i++) L[i][0][L[i][1]] = L[i][3]; else for (let i = L.length - 1; i >= 0; i--) L[i][0][L[i][1]] = L[i][2]; return L.length; };

  // ---------- base sampling identical to engine drawFace (incl. m53 64x128 bases) ----------
  function baseRow(base, z) {
    const bh64 = !(typeof M53B !== 'undefined' && M53B) || base.h === 64 || !base.h || base.w !== 64;
    if (bh64) { const fz = z - Math.floor(z); return ((1 - fz) * 63.99) | 0; }
    const zz = z * (64 / base.h), fz = zz - Math.floor(zz); return ((1 - fz) * (base.h - 0.01)) | 0;
  }
  // composite texture: the cell's own base, re-laid on the exact 1/64 m grid between z0 and z1 (both already snapped)
  function composite(base, z0, z1, tl) {
    const h = Math.max(2, Math.round((z1 - z0) * TPM)), w = 64, d = new Uint32Array(w * h);
    const bw = base.w || 64;
    for (let v = 0; v < h; v++) {
      const z = z1 - (v + 0.5) / TPM;
      if (tl && z >= tl.z0 && (z < tl.z1 || tl.rep)) {   // keep an existing low trim band (m53 plinth) exactly as drawFace samples it
        let tf = (tl.z1 - z) / (tl.z1 - tl.z0); if (tf < 0) tf -= Math.floor(tf);
        const tv = Math.min(tl.t.h - 1, (tf * tl.t.h) | 0), tw = tl.t.w;
        for (let u = 0; u < w; u++) d[v * w + u] = tl.t.d[tv * tw + Math.min(tw - 1, ((u / 64) * tw) | 0)] | 0xff000000;
        continue;
      }
      const tv = baseRow(base, z), ro = tv * bw;
      for (let u = 0; u < w; u++) d[v * w + u] = base.d[ro + u] | 0xff000000;   // alpha forced to 255: never the engine's 250 (shimmering glass) inside a baked wall
    }
    M.n.tex++;
    return { w, h, d };
  }
  const get = (t, x, y) => t.d[y * t.w + x];
  const put = (t, x, y, p) => { if (x >= 0 && y >= 0 && x < t.w && y < t.h) t.d[y * t.w + x] = p >>> 0 | 0xff000000; };
  const mul = (t, x, y, k) => { if (x < 0 || y < 0 || x >= t.w || y >= t.h) return; const p = get(t, x, y); put(t, x, y, pk(R_(p) * k, G_(p) * k, B_(p) * k)); };
  const mix = (t, x, y, c, a) => { if (x < 0 || y < 0 || x >= t.w || y >= t.h) return; const p = get(t, x, y); put(t, x, y, pk(R_(p) + (c[0] - R_(p)) * a, G_(p) + (c[1] - G_(p)) * a, B_(p) + (c[2] - B_(p)) * a)); };

  // ---------- iron chain stamped onto a composite (integer texel geometry, 2-texel links, 1-texel soft outline, cast shadow) ----------
  function stampChain(t, cx) {
    const w = t.w, h = t.h, m = new Uint8Array(w * h);         // 0 none, 2 body
    const setB = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) m[y * w + x] = 2; };
    // wall staple plate + ring at the top
    for (let y = 0; y <= 4; y++) for (let x = cx - 5; x <= cx + 4; x++) setB(x, y);
    const ell = (ccx, ccy, rx, ry, th) => { for (let y = Math.floor(ccy - ry - 1); y <= Math.ceil(ccy + ry + 1); y++) for (let x = Math.floor(ccx - rx - 1); x <= Math.ceil(ccx + rx + 1); x++) { const dx = (x + 0.5 - ccx), dy = (y + 0.5 - ccy); const o = (dx * dx) / ((rx + 0.5) * (rx + 0.5)) + (dy * dy) / ((ry + 0.5) * (ry + 0.5)); const ii = (dx * dx) / Math.max(0.3, (rx - th + 0.5) * (rx - th + 0.5)) + (dy * dy) / Math.max(0.3, (ry - th + 0.5) * (ry - th + 0.5)); if (o <= 1 && ii > 1) setB(x, y); } };
    ell(cx, 7, 3, 3, 2);
    let y = 9, k = 0;
    const end = h - 9;
    while (y + 10 < end) {
      if (k & 1) { for (let yy = y; yy < y + 11; yy++) for (let x = cx - 1; x <= cx; x++) setB(x, yy); setB(cx - 2, y + 3); setB(cx + 1, y + 7); }   // edge-on link: 2-texel bar
      else ell(cx, y + 5.5, 3, 5.5, 2);                                     // face-on link: oval, 2-texel ring
      y += 9; k++;
    }
    ell(cx, Math.min(h - 6, y + 4), 4, 4, 2);                               // shackle ring at the bottom
    // cast shadow (+2,+2) on the stone
    for (let yy = 0; yy < h; yy++) for (let x = 0; x < w; x++) { if (m[yy * w + x]) continue; const sx = x - 2, sy = yy - 2; if (sx >= 0 && sy >= 0 && m[sy * w + sx] === 2) mul(t, x, yy, 0.62); }
    // outline (dilate by 1, half-strength so no 1-texel hard edge)
    for (let yy = 0; yy < h; yy++) for (let x = 0; x < w; x++) { if (m[yy * w + x]) continue; let nb = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const xx = x + r, y2 = yy + q; if (xx >= 0 && y2 >= 0 && xx < w && y2 < h && m[y2 * w + xx] === 2) nb++; } if (nb) mix(t, x, yy, [14, 12, 16], 0.55); }
    // body: dark iron with a top-left highlight and bottom-right shade (2-texel features only)
    for (let yy = 0; yy < h; yy++) for (let x = 0; x < w; x++) { if (m[yy * w + x] !== 2) continue;
      const L = x > 0 && m[yy * w + x - 1] === 2, U = yy > 0 && m[(yy - 1) * w + x] === 2, Rr = x < w - 1 && m[yy * w + x + 1] === 2, D = yy < h - 1 && m[(yy + 1) * w + x] === 2;
      let c = [62, 60, 70]; if (!L || !U) c = [138, 132, 146]; else if (!Rr || !D) c = [34, 32, 40];
      put(t, x, yy, pk(c[0], c[1], c[2])); }
    return t;
  }

  // ---------- biome identity ----------
  const BIO = {
    cathedral: { trim: [214, 170, 86], hi: [255, 222, 160], sh: [40, 26, 40], stone: [150, 128, 116], emb: 'cross' },
    ossuary:   { trim: [214, 204, 172], hi: [196, 220, 255], sh: [16, 22, 40], stone: [120, 118, 122], emb: 'skull' },
    iron:      { trim: [168, 120, 70], hi: [255, 196, 130], sh: [30, 20, 18], stone: [128, 110, 96], emb: 'rivet' },
    moss:      { trim: [130, 150, 96], hi: [230, 236, 190], sh: [20, 30, 26], stone: [128, 130, 118], emb: 'leaf' },
    hell:      { trim: [230, 96, 40], hi: [255, 170, 90], sh: [40, 8, 8], stone: [122, 80, 70], emb: 'horn' },
    frost:     { trim: [170, 210, 240], hi: [230, 246, 255], sh: [14, 24, 48], stone: [130, 140, 156], emb: 'flake' },
  };
  function biomeKey() {
    let th = ''; try { th = String((window.M18 && M18.ceilState && M18.ceilState.key) || (RUN && RUN.cfg && RUN.cfg.theme) || '') + '|' + String((LEVEL && (LEVEL.kind || LEVEL.theme)) || ''); } catch (e) { }
    if (/hell|infer|lava|forge|abyss|brim/i.test(th)) return 'hell';
    if (/frost|ice|glac|snow/i.test(th)) return 'frost';
    if (/crypt|ossuar|catac|tomb|necro|grave|bone/i.test(th)) return 'ossuary';
    if (/kennel|arena|barrack|armou?ry|prison|dungeon/i.test(th)) return 'iron';
    if (/court|garden|cloist|wood|forest|marsh/i.test(th)) return 'moss';
    return 'cathedral';
  }
  M.biomeKey = biomeKey;
  // 11x11 emblem bitmaps: '#' trim, '+' highlight, '.' shadow
  const EMB = {
    cross: ['    ###    ', '    #+#    ', '    #+#    ', ' ####+#### ', ' #+++++++# ', ' ####+#### ', '    #+#    ', '    #+#    ', '    #+#    ', '    #+#    ', '    ###    '],
    skull: ['   #####   ', '  #+++++#  ', ' #+++++++# ', ' #+..+..+# ', ' #+..+..+# ', ' #+++.+++# ', '  #+++++#  ', '   #+#+#   ', '   #####   ', ' #       # ', '#+#     #+#'],
    rivet: ['  #######  ', ' #+++++++# ', '#+.#####.+#', '#+#+   #+#', '#+#     #+#', '#+#  +  #+#', '#+#     #+#', '#+#     #+#', '#+.#####.+#', ' #+++++++# ', '  #######  '],
    leaf:  ['     #     ', '    #+#    ', '   #+++#   ', '  #++#++#  ', ' #++.#.++# ', ' #+..#..+# ', '  #+.#.+#  ', '   #+#+#   ', '    ###    ', '     #     ', '     #     '],
    horn:  ['#         #', '#+       +#', ' #+     +# ', ' #++###++# ', '  #+++++#  ', '  #+.+.+#  ', '  #+++++#  ', '   #+++#   ', '   #+.+#   ', '    #+#    ', '     #     '],
    flake: ['     #     ', '  #  #  #  ', '   #+#+#   ', '    +++    ', ' #++#+#++# ', '#+++++++++#', ' #++#+#++# ', '    +++    ', '   #+#+#   ', '  #  #  #  ', '     #     '],
  };
  // carved pilaster on a composite whose bottom row is the floor
  function stampPilaster(t, B) {
    const w = t.w, h = t.h;
    const lift = (x, y, k, tint) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const p = get(t, x, y); let r = R_(p), g = G_(p), b = B_(p); r += (B.stone[0] - r) * 0.18; g += (B.stone[1] - g) * 0.18; b += (B.stone[2] - b) * 0.18; r *= k; g *= k; b *= k; if (tint) { r += (tint[0] - r) * tint[3]; g += (tint[1] - g) * tint[3]; b += (tint[2] - b) * tint[3]; } put(t, x, y, pk(r, g, b)); };
    const capH = Math.min(18, (h * 0.12) | 0) + 4, plH = Math.min(16, (h * 0.1) | 0) + 3;
    const s0 = 22, s1 = 41;
    for (let y = 0; y < h; y++) {
      const fy = y / h, top = 1.10 - 0.18 * fy, foot = (h - y) < plH + 10 ? 0.86 + 0.14 * Math.min(1, (h - y - plH) / 10) : 1;   // baked gothic top light + foot AO
      const inCap = y < capH, inPl = y >= h - plH;
      const a0 = inCap ? (y < 5 ? 14 : 17) : inPl ? 18 : s0, a1 = inCap ? (y < 5 ? 49 : 46) : inPl ? 45 : s1;
      for (let x = a0; x <= a1; x++) {
        let k = top * foot;
        if (x <= a0 + 1) { lift(x, y, k * 1.18, [B.hi[0], B.hi[1], B.hi[2], 0.42]); continue; }
        if (x >= a1 - 2) { lift(x, y, k * 0.5, [B.sh[0], B.sh[1], B.sh[2], 0.45]); continue; }
        if (!inCap && !inPl) { const f = x - s0; if (f === 6 || f === 7 || f === 12 || f === 13) k *= 0.78; else if (f === 8 || f === 14) k *= 1.08; }   // 2-texel flutes
        lift(x, y, k, null);
      }
      // cast shadow on the bare wall to the right of the relief
      for (let q = 1; q <= 4; q++) mul(t, a1 + q, y, 0.5 + 0.12 * q);
      // horizontal mouldings (2 texels: highlight over shade)
      if (inCap && (y === 4 || y === capH - 2)) for (let x = a0; x <= a1; x++) mix(t, x, y, B.trim, 0.45);
      if (inCap && (y === 5 || y === capH - 1)) for (let x = a0; x <= a1; x++) mix(t, x, y, B.sh, 0.45);
      if (inPl && (y === h - plH || y === h - plH + 1)) for (let x = a0; x <= a1; x++) mix(t, x, y, y === h - plH ? B.hi : B.trim, 0.4);
      if (inPl && y === h - plH - 1) for (let x = s0; x <= s1; x++) mix(t, x, y, B.sh, 0.5);
    }
    // capital motif between the mouldings: biome-specific crown (cathedral crockets / ossuary teeth / iron studs / leaves / horns / ice)
    const cy0 = 6, cy1 = capH - 3;
    for (let x = 17; x <= 46; x++) for (let y = cy0; y <= cy1; y++) {
      const ph = (x - 17) % 6, yy = y - cy0;
      let on = false;
      if (B.emb === 'cross' || B.emb === 'leaf') on = (ph === 2 || ph === 3) && yy >= ph % 2;
      else if (B.emb === 'skull') on = (ph === 1 || ph === 2 || ph === 3) && yy < (cy1 - cy0) - 1;
      else if (B.emb === 'rivet') on = (ph === 2 || ph === 3) && (yy === 1 || yy === 2);
      else if (B.emb === 'horn') on = (ph === 2 || ph === 3) && yy <= (cy1 - cy0) - (ph - 2);
      else on = (ph === 2 || ph === 3) && (yy & 1) === 0;
      if (on) { mix(t, x, y, B.trim, 0.55); mix(t, x + 1, y + 1, B.sh, 0.25); }
    }
    // emblem medallion ~1.65 m above the floor (2x scale, 22x22, ring of trim)
    const my = h - Math.round(1.65 * TPM); if (my > capH + 14 && my < h - plH - 14) {
      const cx = 31.5;
      for (let y = my - 13; y <= my + 13; y++) for (let x = 18; x <= 45; x++) { const d = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - my); if (d <= 13 && d > 11) mix(t, x, y, d > 12 ? B.sh : B.trim, d > 12 ? 0.5 : 0.6); else if (d <= 11) mul(t, x, y, 0.84); }
      const E = EMB[B.emb] || EMB.cross;
      for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) { const c = E[j][i]; if (c === ' ') continue; for (let q = 0; q < 2; q++) for (let r = 0; r < 2; r++) { const x = 21 + i * 2 + r, y = my - 11 + j * 2 + q; if (c === '#') mix(t, x, y, B.trim, 0.7); else if (c === '+') mix(t, x, y, B.hi, 0.55); else mix(t, x, y, B.sh, 0.7); } }
    }
    return t;
  }

  // ---------- helpers on the stage ----------
  function chainTexes() { const T = (typeof Engine !== 'undefined' && Engine.tex) || {}; return [T.a_chain, T.h_chain, T.m20j_chain, T.m20i_hchain].filter(Boolean); }
  function guardSet(wide) {
    // cells we must never decorate: secret/false/loose/cracked walls, doors/gates, secret boxes, the castle's moving wall (+2 cell margin)
    const N = MW * MH, g = new Uint8Array(N);
    const mark = (x, y, r) => { if (!wide) r = 0; x |= 0; y |= 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < MW && yy < MH) g[yy * MW + xx] = 1; } };
    try { for (const c of (LEVEL.cracks || [])) if (c) mark(c.x, c.y, 2); } catch (e) { }
    try { if (LEVEL.secret) mark(LEVEL.secret.x, LEVEL.secret.y, 2); } catch (e) { }
    try { for (const s of (LEVEL.secrets || [])) if (s && s.box) { const b = s.box; for (let y = b[1] - 1; y <= b[3]; y++) for (let x = b[0] - 1; x <= b[2]; x++) mark(x, y, 0); } } catch (e) { }
    try { const ds = LEVEL.doors; if (ds) { const list = Array.isArray(ds) ? ds : Object.values(ds); for (const d of list) { if (!d) continue; if (Array.isArray(d)) { for (const e of d) if (e && e.x != null) mark(e.x, e.y, 2); } else if (d.x != null) mark(d.x, d.y, 2); } } } catch (e) { }
    try { for (const s of (LEVEL.signs || [])) if (s && s.x != null) mark(s.x, s.y, 1); } catch (e) { }
    try { const ex = window.EXP01 && EXP01.touched ? EXP01.touched() : null; if (ex) for (const i of ex) mark(i % MW, (i / MW) | 0, 1); } catch (e) { }
    return g;
  }
  function safeDefIdx() {
    // only the stage's plain masonry defs (crypt-style tables: 0 wall, 1 wall2; hand-built castle: 0 stone). Never loose/crack/false/gate.
    const s = new Set([0]); const d1 = WALLDEFS[1]; if (d1 && !d1.tall && WALLDEFS[0] && d1.base && (d1.base.w === 64)) { const kd = (LEVEL && LEVEL.kind) || ''; if (kd !== 'castle') s.add(1); }
    return s;
  }

  // ---------- our own layer on the M34V.w per-cell wall-art chain (m34 -> fndj/fndG1/m36/m53 ...); m56 mood may re-wrap above it ----------
  const OV = new Map(); let OVver = 0, layerOn = true, hooked = false;
  let upGet = () => null;
  let layerGen = 0, myGet = null, rew = 0;
  function hookLayer(force) {
    if (typeof M34V === 'undefined') return hooked;
    if (hooked && !force) return hooked;
    if (hooked) { const cd = Object.getOwnPropertyDescriptor(M34V, 'w'); if (cd && cd.get === myGet) return hooked; if (layerGen > 60) return hooked; }   // already on top (or give up stacking)
    const gen = ++layerGen;
    const desc = Object.getOwnPropertyDescriptor(M34V, 'w') || { value: null, writable: true };
    let raw = desc.value === undefined ? null : desc.value; const pg = desc.get, ps = desc.set;
    const myUp = () => (pg ? pg.call(M34V) : raw);
    upGet = myUp;
    let lp = null, lv = -1, out = null;
    Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true,
      set(v) { if (ps) ps.call(M34V, v); else raw = v; },
      get: myGet = function () {
        const prev = myUp();
        if (gen !== layerGen || !layerOn || !OV.size || !prev || prev.length !== MW * MH) return prev;   // only the top-most instance applies
        if (prev === lp && lv === OVver && out) return out;
        lp = prev; lv = OVver; pending = 0; out = Array.prototype.slice.call(prev);
        for (const [i, sp] of OV) { const d = realize(i, sp, prev); if (d) out[i] = d; }   // composites are built from the art the cell really shows (cached; only on a table change)
        return out;
      } });
    hooked = true; return true;
  }
  // build (once, cached by source texture identity) the baked def for an override spec on top of the cell's real upstream art
  const RC = new Map(), TID = new WeakMap(); let tidN = 0;
  const tid = o => { if (!o) return 0; let v = TID.get(o); if (!v) { v = ++tidN; TID.set(o, v); } return v; };
  let pending = 0;
  const sig16 = a => { let h = 0; const st = Math.max(1, (a.length / 16) | 0); for (let j = 0; j < a.length; j += st) h = (Math.imul(h, 31) + a[j]) | 0; return h; };
  function graded(t) {
    const S = window.FNDS38; if (!S || !S.on || !S.k || !S.k.grade || !S.wb) return true;
    for (let j = 0; j < S.wb.length; j++) if (S.wb[j].d === t.d) return true;
    return false;
  }
  M.pending = () => pending; M.top = () => { const d = Object.getOwnPropertyDescriptor(M34V, 'w'); return !!(d && d.get === myGet); }; M.gen = () => layerGen;
  function realize(i, sp, prev) {
    const e0 = (prev && prev[i]) || WALLDEFS[WT[i]];
    const e = e0 && sp.rb ? { base: e0.base, tall: null } : e0;          // m21b chain wall: rebuild on its stone, drop the stretched chain image
    if (!e || !e.base || e.base.w !== 64 || !(!e.tall || e.m53 === 'trim')) return null;

    const key = sp.k + '|' + tid(e.base) + ':' + sig16(e.base.d) + '|' + (e.tall ? tid(e.tall.t) + ':' + e.tall.z0 : '') + '|' + sp.z0 + '|' + sp.z1 + '|' + (sp.bk || '');
    let d = RC.get(key);
    if (!d) {
      const comp = composite(e.base, sp.z0, sp.z1, e.tall);
      const t = sp.k === 'chain' ? stampChain(comp, 32) : stampPilaster(comp, BIO[sp.bk] || BIO.cathedral);
      d = { base: e.base, tall: { t, z0: sp.z0, z1: sp.z1, span: 0, x0: 0 }, _s43: sp.k };
      if (RC.size > 600) RC.clear();
      RC.set(key, d);
    }
    return d;
  }
  let lastL = null, lastS = null, lastWD = null, lastWL = -1, lastD = null;
  function bakeStage() {
    if (typeof LEVEL === 'undefined' || !LEVEL || typeof WALLDEFS === 'undefined' || !WALLDEFS || typeof SOLID === 'undefined') return;
    let D = null; try { D = window.M34 && M34.cur ? M34.cur() : null; } catch (e) { }
    if (LEVEL === lastL && SOLID === lastS && WALLDEFS === lastWD && WALLDEFS.length === lastWL && D === lastD) return;
    const fresh = LEVEL !== lastL || SOLID !== lastS || D !== lastD;
    lastL = LEVEL; lastS = SOLID; lastWD = WALLDEFS; lastWL = WALLDEFS.length; lastD = D;
    const t0 = performance.now();
    if (fresh) { M._settle = 600; rew = 0; M.undo.length = 0; M.n.stages++; M._cells = new Set(); M.list = []; OV.clear(); OVver++; }
    hookLayer(fresh);   // sit on top of every per-cell art layer (room recolours / mood), so composites sample the art the cell really shows
    const up = hooked ? upGet() : null, W = up && up.length === MW * MH ? up : null;
    const eff = i => (W && W[i]) || WALLDEFS[WT[i]];
    const okTall = d => !d.tall || d.m53 === 'trim';
    const setCell = (i, def) => { OV.set(i, def); OVver++; };
    const g = guardSet(true), g0 = guardSet(false);
    const cells = M._cells;
    // ----- CH (2): rebake m21b chain walls on the texel grid -----
    if (M.k.ch) {
      const CT = chainTexes(), BK = new Set(); try { if (window.M21B && M21B._bakedCells) for (const ci of M21B._bakedCells) BK.add(WT[ci]); } catch (e) { }
      try {
        for (let k = 0; k < WALLDEFS.length; k++) {
          const d = WALLDEFS[k]; if (!d || !d.tall || d._s43 || !(CT.indexOf(d.tall.t) >= 0 || BK.has(k)) || !d.base || d.base.w !== 64) continue;
          const z1 = snap(d.tall.z1), z0 = snap(d.tall.z0); if (z1 - z0 < 0.4) continue;
          d._s43 = 1;
          for (const ci of (window.M21B && M21B._bakedCells) || []) if (WT[ci] === k && !cells.has(ci)) { setCell(ci, { k: 'chain', z0, z1, rb: 1 }); cells.add(ci); M.n.rebake++; M.list.push({ i: ci, k: 'rebake', z0, z1 }); }
        }
      } catch (e) { fail('rebake', e); }
      // ----- CH (1): m34 free-hanging chain props -> chain baked into the wall face they hang beside -----
      if (fresh && D && D.props && D.props.length) {
        try {
          const keep = [], gone = [];
          for (const p of D.props) {
            if (p.t !== 'chain') { keep.push(p); continue; }
            gone.push(p);
            const x = p.x | 0, y = p.y | 0, fx = p.x - x, fy = p.y - y;
            // the wall it was pushed toward (m34 offsets the chain 0.39 toward its wall)
            let ni = -1;
            if (fx > 0.75) ni = y * MW + x + 1; else if (fx < 0.25) ni = y * MW + x - 1; else if (fy > 0.75) ni = (y + 1) * MW + x; else if (fy < 0.25) ni = (y - 1) * MW + x;
            const oi = y * MW + x;
            if (ni < 0 || !SOLID[ni] || g0[ni] || cells.has(ni) || !hooked) { M.n.chainDrop++; continue; }
            const ed = eff(ni); if (!ed || !okTall(ed) || !ed.base || ed.base.w !== 64) { M.n.chainDrop++; continue; }
            const ch = CH[oi], wallTop = FH[ni] > 50 ? 99 : FH[ni];
            const z1 = snap(Math.min(ch, wallTop) - 0.03), z0 = snap(Math.max(FH[oi] + 0.4, z1 - Math.max(0.9, p.h + 0.15)));
            if (!(z1 - z0 >= 0.6)) { M.n.chainDrop++; continue; }
            setCell(ni, { k: 'chain', z0, z1 }); cells.add(ni); M.n.chainWall++; M.list.push({ i: ni, k: 'chain', o: oi, z0, z1 });
          }
          if (gone.length) setK(D, 'props', keep);
        } catch (e) { fail('chain', e); }
      }
    }
    // ----- BIO: carved biome pilasters on straight plain-masonry wall runs -----
    if (M.k.bio && fresh) {
      try {
        const bk = biomeKey(), B = BIO[bk]; M.biome = bk;
        const SAFE = safeDefIdx(), cache = new Map(), BID = new Map();
        const open = i => i >= 0 && i < MW * MH && !SOLID[i];
        let lastPick = -9;
        for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
          const i = y * MW + x; if (!SOLID[i] || g[i] || cells.has(i)) continue;
          if (!SAFE.has(WT[i]) || !(FH[i] > 50 || FH[i] > 2.6)) continue;
          const ed = eff(i); if (!ed || !okTall(ed) || !ed.base || ed.base.w !== 64) continue;
          const oN = open(i - MW), oS = open(i + MW), oW = open(i - 1), oE = open(i + 1), no = oN + oS + oW + oE;
          if (no !== 1) continue;
          const oi = oN ? i - MW : oS ? i + MW : oW ? i - 1 : i + 1;
          const along = (oN || oS) ? 1 : MW;                         // straight run: both neighbours along the wall are solid plain walls with the same open side
          const a = i - along, b = i + along;
          if (!SOLID[a] || !SOLID[b] || g[a] || g[b]) continue;
          if (!open(a + (oi - i)) || !open(b + (oi - i))) continue;
          if (typeof SKY !== 'undefined' && SKY && SKY[oi] && bk !== 'moss') continue;
          const hsh = ((x * 92837111) ^ (y * 689287499) ^ 0x5bd1e995) >>> 0;
          if (hsh % 5 > 1) continue;                                 // ~2/5 of candidate cells, irregular rhythm
          if (cells.has(a) || cells.has(b) || cells.has(i - 2 * along) || cells.has(i + 2 * along)) continue;
          const fl = FH[oi], ce = CH[oi]; if (!(ce - fl > 2.4)) continue;
          const z0 = snap(fl), z1 = snap(Math.min(ce - 0.02, fl + 3.4));
          const base = ed.base;
          let bid = BID.get(base); if (!bid) { bid = BID.size + 1; BID.set(base, bid); }
          const key = bid + '|' + (ed.tall ? 't' + ed.tall.z0 : '') + '|' + z0 + '|' + z1;
          setCell(i, { k: 'bio', z0, z1, bk }); cells.add(i); M.n.relief++; M.list.push({ i, k: 'bio', o: oi, z0, z1 });
        }
      } catch (e) { fail('bio', e); }
    }
    M.n.ms = Math.round((performance.now() - t0) * 10) / 10;
  }

  // (3) cage chains: re-cut m34_chain with solid 2-texel links (texture-time; same size, same alpha footprint style)
  function recutCage() {
    try {
      const T = Engine.tex, o = T && T.m34_chain; if (!o || o._s43) return;
      const w = o.w, h = o.h, d = new Uint32Array(w * h), cx = w >> 1;
      for (let y = 0; y < h; y++) { const ph = y % 8; for (let x = 0; x < w; x++) { const dx = x - cx + 0.5; let c = 0;
        if (ph < 6 && Math.abs(Math.abs(dx) - 2) < 1.01) c = dx < 0 ? 2 : 1; else if ((ph === 0 || ph === 5) && Math.abs(dx) < 2.5) c = 1; else if (ph >= 5 && Math.abs(dx) < 1) c = 3;
        d[y * w + x] = c === 0 ? 0 : c === 2 ? pk(136, 130, 146) : c === 3 ? pk(90, 88, 98) : pk(52, 50, 60); } }
      const n = { w, h, d, _s43: 1 }; setK(T, 'm34_chain', n); M.n.cageTex++;
    } catch (e) { fail('cage', e); }
  }

  if (typeof collectSprites === 'function') {
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        if (inRun()) {
          const wl = M.n.chainWall; bakeStage();
          // stage-load settle window only (first ~10 s of a stage): stay the top-most art layer and re-read the stone once
          // late in-place passes (colour grade, room recolour, mood) have landed. After that: nothing per frame but this counter.
          if (M._settle > 0) { M._settle--; if ((M._settle & 31) === 0) { if (rew < 8 && !M.top()) { rew++; hookLayer(true); } OVver++; } }
          if (M.k.ch) { if (!M._cage) { M._cage = 1; recutCage(); } if (M.n.chainWall !== wl && S && S.length) { let w = 0; for (let i = 0; i < S.length; i++) { const s = S[i]; if (s && s.tex === 'm34_chain' && s.w > 0.07) continue; S[w++] = s; } S.length = w; } }   // first frame only
        }
      } catch (e) { fail('cs', e); }
      return S;
    };
    try { for (const x of Object.keys(_cs)) collectSprites[x] = _cs[x]; } catch (e) { }
  }
  M.st = () => ({ v: M.v, on: M.on, k: M.k, n: M.n, biome: M.biome, errs: M.errs, undo: M.undo.length });
})();
