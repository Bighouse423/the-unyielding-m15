// ===== m60: FALL FIX + LOOK + HIT FX + ANIMATION (owner t493u-t496u). Overlays and safety only: no gameplay, balance, altar,
// weapon-stat or save changes. Hand/weapon pixel art untouched (transform/overlay only).
//   ?m60=0      -> everything off (m59 exactly)
//   ?m60fall=0  -> old fall rule (falling off an upper floor dumps you back to the stage, entrance stays used)
//   ?m60look=0  -> no lighting/edge pass   (sub: ?m60edge=0 ?m60rim=0 ?m60grade=0 ?m60bloom=0)
//   ?m60hit=0   -> no extra hit FX
//   ?m60anim=0  -> no extra animation (enemy breathing/lean/anticipation/flinch/death weight, weapon smears, follow-through)
//   ?m60smear=1 -> m60c: re-enable the m60b per-weapon swing trails (off by default per t502u; comparison only)
//   ?m60gmode=mul -> A/B only: old two-composite multiply grade instead of the zero-cost vignette-blit grade
// m60b perf: HD edge/rim run on the 2x grid; grade rides the existing FX.vig blit; smears are 2 strokes.
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m60');
  const M = window.M60 = { on: !off, k: { fall: !off && !z('m60fall'), look: !off && !z('m60look'), hit: !off && !z('m60hit'), anim: !off && !z('m60anim') }, n: {}, err: [], hooks: {} };
  M.k.smear = !off && /[?&]m60smear=1(&|$)/.test(Q);   // m60c (t502u): swing trails OFF unless ?m60smear=1 (comparison only)
  M.k.edge = M.k.look && !z('m60edge'); M.k.rim = M.k.look && !z('m60rim'); M.k.grade = M.k.look && !z('m60grade'); M.k.bloom = M.k.look && !z('m60bloom');
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  if (off) return;
  const todo = [];
  const poll = (name, fn) => todo.push([name, fn]);

  // ---------- 1) FALL (t493u "some i fell off the stage and couldnt go back") ----------
  // Upper floors: a fall snaps you back to your last safe footing ON that floor (same 12% HP slap as before, never kills),
  // instead of dumping you to the stage with the ladder already used. Before or after the clear (re-entering a cleared floor
  // would re-spawn its boss and coffer, so the ladder is NOT reopened; the floor's own back/forward exits still work).
  // Practice placement (m59 goboss) uses M60.safeNear() and sets lastSafe.
  M.safeNear = function (bx, by, r0) {
    const ok = (x, y) => { const c = cellAt(x, y); if (c < 0 || isSolid(c)) return false; const h = floorAt(x, y); if (!(h > -0.5 && h < 50)) return false;
      for (const [dx, dy] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
        const c2 = cellAt(x + dx, y + dy); if (c2 < 0) return false; if (isSolid(c2)) continue; const h2 = floorAt(x + dx, y + dy); if (h2 < -0.4 || Math.abs(h2 - h) > 0.6) return false; }
      return true; };
    for (const r of [r0 || 4.5, 4, 3.5, 5, 3, 5.5, 2.5, 6]) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r; if (ok(x, y)) return [x, y]; }
    return null;
  };
  M.setSafe = function () { try { P.lastSafe = { x: P.x, y: P.y, z: floorAt(P.x, P.y) }; } catch (e) { } };
  if (M.k.fall) poll('fall', () => {
    const FL = window.M20 && M20.FL; if (!FL || typeof FL.tick !== 'function' || typeof FL.leave !== 'function') return false; if (FL._m60) return true;
    const _t = FL.tick;
    FL.tick = function (dt) {
      try {
        if (FL.cur && G.state === 'play' && !G.paused && P.z < -0.45 && P.vz < 0) {
          const def = FL.defs[FL.cur];
          if (def && def.which === 'up' && def.fallOut !== false) {
            const dmg = Math.round(P.maxhp * 0.12); P.hp = Math.max(1, P.hp - dmg); P.hurtT = 0.4; G.flashR = 0.35; G.shake += 6;
            const s = P.lastSafe || {}; let x = s.x, y = s.y;
            if (!(floorAt(x, y) > -0.5)) { const f = M.safeNear(x, y, 1); if (f) { x = f[0]; y = f[1]; } }
            P.x = x; P.y = y; P.z = floorAt(x, y); P.vz = 0; P.vx = P.vy = 0; P.iframes = Math.max(P.iframes || 0, 0.8);
            toast('YOU FALL', 'Caught on the ledge. (-' + dmg + ' HP)', '#ff9080', 2.2); cnt('fallSnap'); return;
          }
        }
      } catch (e) { fail('fall', e); }
      return _t.apply(this, arguments);
    };
    FL._m60 = 1; M.hooks.fall = 1; return true;
  });

  // ---------- 2) LOOK (t494u "smoother edges ... use hades as an inspiration ... keep it the same fps") ----------
  // a) EDGE: depth-edge anti-alias inside the software frame (before the colour LUT). Only pixels on a geometry/sprite
  //    silhouette (z-buffer jump > 28%) take half of the nearer neighbour, so texture interiors stay pixel-crisp: no blur.
  // b) RIM: enemy silhouettes inside their screen boxes get a cool 1px (2px HD) rim on the edges against the background.
  // c) GRADE: one multiply layer (cool shadow top, warm floor, deeper painterly vignette) + one faint warm additive pool,
  //    drawn under slashes/VFX/hands, so VFX stay vivid and the hand/weapon pixels are untouched.
  // d) BLOOM: richer glow halos on hit VFX only (walls/torches unchanged, m37 "less flare on the walls").
  const RECTS = []; let NR = 0; const TM = M.tm = { rim: 0, edge: 0, grade: 0, f: 0 };
  const OPTS = () => (window.OPT && OPT.S) || {};
  if (M.k.rim) poll('rimrects', () => {
    if (typeof collectSprites !== 'function') return false; if (collectSprites._m60) return true;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        NR = 0; if (G.state !== 'play' || !S) return S;
        const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), rk = (typeof RK === 'number' ? RK : 1), ep = (typeof EP === 'number' ? EP : PROJ * rk);
        const hor = EH / 2 + cam.pitch * rk;
        for (let i = 0; i < S.length && NR < 10; i++) {
          const s = S[i]; if (!s || !s.ent || s.add) continue;
          const rx = s.x - cam.x, ry = s.y - cam.y, d = rx * dx + ry * dy; if (d < 0.35 || d > 14) continue;
          const lat = -rx * dy + ry * dx, sc = ep / d, cx = EW / 2 + lat * sc, hw = (s.w || 1) * 0.5 * sc * 1.25 + 2;
          const y0 = hor - ((s.z || 0) + (s.h || 1) * 1.08 - cam.eye) * sc - 2, y1 = hor - ((s.z || 0) - cam.eye) * sc + 2;
          let r = RECTS[NR]; if (!r) r = RECTS[NR] = new Float64Array(5);
          r[0] = Math.max(1, Math.floor(cx - hw)); r[1] = Math.max(1, Math.floor(y0)); r[2] = Math.min(EW - 2, Math.ceil(cx + hw)); r[3] = Math.min(EH - 2, Math.ceil(y1)); r[4] = d;
          if (r[2] > r[0] && r[3] > r[1]) NR++;
        }
      } catch (e) { fail('rimrects', e); NR = 0; }
      return S;
    };
    for (const k of Object.keys(_cs)) try { collectSprites[k] = _cs[k]; } catch (e) { }
    collectSprites._m60 = 1; return true;
  });
  function rimAdd(P32, j, ar, ag, a) { const q = P32[j]; let R = (q & 255) + ar, Gc = ((q >> 8) & 255) + ag, B = ((q >> 16) & 255) + a; if (R > 255) R = 255; if (Gc > 255) Gc = 255; if (B > 255) B = 255; P32[j] = (q & 0xff000000) | (B << 16) | (Gc << 8) | R; }
  function avgR(P32, j, MK) { const b = P32[j]; P32[j] = (b & 0xff000000) | (((P32[j - 1] & MK) >>> 1) + ((b & MK) >>> 1)); }   // fndP9 helpers: same arithmetic as the array loops below
  function avgL(P32, j, MK) { const a = P32[j]; P32[j] = (a & 0xff000000) | (((a & MK) >>> 1) + ((P32[j + 1] & MK) >>> 1)); }
  function avgD(P32, j, w, MK) { const b = P32[j]; P32[j] = (b & 0xff000000) | (((P32[j - w] & MK) >>> 1) + ((b & MK) >>> 1)); }
  function avgU(P32, j, w, MK) { const a = P32[j]; P32[j] = (a & 0xff000000) | (((a & MK) >>> 1) + ((P32[j + w] & MK) >>> 1)); }
  function edgePassHD9(P32, Z, w, h, MK) {
    for (let y = 0; y < h - 2; y += 2) {
      const row = y * w;
      for (let x = 1; x < w - 2; x += 2) {
        const i = row + x, z0 = Z[i], z1 = Z[i + 1];
        if (z1 > z0 * 1.28 + 0.2) { avgR(P32, i + 1, MK); avgR(P32, i + 1 + w, MK); }
        else if (z0 > z1 * 1.28 + 0.2) { avgL(P32, i, MK); avgL(P32, i + w, MK); }
        const k = i + w, zd = Z[k + w], zk = Z[k];
        if (zd > zk * 1.28 + 0.2) { avgD(P32, k + w, w, MK); avgD(P32, k + w - 1, w, MK); }
        else if (zk > zd * 1.28 + 0.2) { avgU(P32, k, w, MK); avgU(P32, k - 1, w, MK); }
      }
    }
  }
  function rimPassHD() {   // HD: sample on the 2x grid (4x fewer reads), 2px rim written as a 2x2 block
    const P32 = PIX, Z = ZB, w = EW, w2 = w * 2, F9 = !!(window.FNDP9 && FNDP9.pf);
    for (let k = 0; k < NR; k++) {
      const r = RECTS[k], x0 = (r[0] + 2) & ~1, y0 = (r[1] + 2) & ~1, x1 = r[2] - 2, y1 = r[3] - 2, dm = r[4] + 0.7, dn = r[4] - 0.9;
      for (let y = y0; y < y1; y += 2) {
        let i = y * w + x0;
        for (let x = x0; x < x1; x += 2, i += 2) {
          const zc = Z[i]; if (zc > dm || zc < dn) continue;
          const t = zc * 1.3; let a = 0;
          if (Z[i - w2] > t) a = 74; else if (Z[i - 2] > t) a = 58; else if (Z[i + 2] > t) a = 40;
          if (!a) continue;
          const ar = a * 0.55 | 0, ag = a * 0.7 | 0;
          if (F9) { rimAdd(P32, i, ar, ag, a); rimAdd(P32, i + 1, ar, ag, a); rimAdd(P32, i + w, ar, ag, a); rimAdd(P32, i + w + 1, ar, ag, a); continue; }   // fndP9: no per-pixel array (pixel-identical)
          for (const j of [i, i + 1, i + w, i + w + 1]) {
            const q = P32[j]; let R = (q & 255) + ar, Gc = ((q >> 8) & 255) + ag, B = ((q >> 16) & 255) + a;
            if (R > 255) R = 255; if (Gc > 255) Gc = 255; if (B > 255) B = 255;
            P32[j] = (q & 0xff000000) | (B << 16) | (Gc << 8) | R;
          }
        }
      }
    }
  }
  function edgePassHD() {   // HD: the frame is already 2x; one AA check per 2x2 block, blended across the block seam
    const P32 = PIX, Z = ZB, w = EW, h = EH, MK = 0x00fefefe;
    if (window.FNDP9 && FNDP9.pf) return edgePassHD9(P32, Z, w, h, MK);
    for (let y = 0; y < h - 2; y += 2) {
      const row = y * w;
      for (let x = 1; x < w - 2; x += 2) {
        const i = row + x, z0 = Z[i], z1 = Z[i + 1];
        if (z1 > z0 * 1.28 + 0.2) { for (const j of [i + 1, i + 1 + w]) { const b = P32[j]; P32[j] = (b & 0xff000000) | (((P32[j - 1] & MK) >>> 1) + ((b & MK) >>> 1)); } }
        else if (z0 > z1 * 1.28 + 0.2) { for (const j of [i, i + w]) { const a = P32[j]; P32[j] = (a & 0xff000000) | (((a & MK) >>> 1) + ((P32[j + 1] & MK) >>> 1)); } }
        const k = i + w, zd = Z[k + w];
        const zk = Z[k];
        if (zd > zk * 1.28 + 0.2) { for (const j of [k + w, k + w - 1]) { const b = P32[j]; P32[j] = (b & 0xff000000) | (((P32[j - w] & MK) >>> 1) + ((b & MK) >>> 1)); } }
        else if (zk > zd * 1.28 + 0.2) { for (const j of [k, k - 1]) { const a = P32[j]; P32[j] = (a & 0xff000000) | (((a & MK) >>> 1) + ((P32[j + w] & MK) >>> 1)); } }
      }
    }
  }
  function rimPass() {
    const P32 = PIX, Z = ZB, w = EW, wide = (typeof RK === 'number' && RK > 1);
    for (let k = 0; k < NR; k++) {
      const r = RECTS[k], x0 = r[0], y0 = r[1], x1 = r[2], y1 = r[3], dm = r[4] + 0.7, dn = r[4] - 0.9;
      for (let y = y0; y < y1; y++) {
        let i = y * w + x0;
        for (let x = x0; x < x1; x++, i++) {
          const zc = Z[i]; if (zc > dm || zc < dn) continue;
          const t = zc * 1.3;
          const zl = Z[i - 1], zr = Z[i + 1], zu = Z[i - w];
          let a = 0;
          if (zu > t) a = 74; else if (zl > t) a = 58; else if (zr > t) a = 40;
          else if (wide && (Z[i - 2] > t || Z[i - w - w] > t)) a = 34;
          if (!a) continue;
          const q = P32[i]; let R = (q & 255) + (a * 0.55 | 0), Gc = ((q >> 8) & 255) + (a * 0.7 | 0), B = ((q >> 16) & 255) + a;
          if (R > 255) R = 255; if (Gc > 255) Gc = 255; if (B > 255) B = 255;
          P32[i] = (q & 0xff000000) | (B << 16) | (Gc << 8) | R;
        }
      }
    }
  }
  function edgePass() {
    const P32 = PIX, Z = ZB, w = EW, h = EH, MK = 0x00fefefe;
    for (let y = 0; y < h - 1; y++) {
      let i = y * w; const e = i + w - 1; let z0 = Z[i];
      for (; i < e; i++) {
        const z1 = Z[i + 1], zd = Z[i + w];
        if (z1 > z0 * 1.28 + 0.2) { const b = P32[i + 1]; P32[i + 1] = (b & 0xff000000) | (((P32[i] & MK) >>> 1) + ((b & MK) >>> 1)); }
        else if (z0 > z1 * 1.28 + 0.2) { const a = P32[i]; P32[i] = (a & 0xff000000) | (((a & MK) >>> 1) + ((P32[i + 1] & MK) >>> 1)); }
        if (zd > z0 * 1.28 + 0.2) { const b = P32[i + w]; P32[i + w] = (b & 0xff000000) | (((P32[i] & MK) >>> 1) + ((b & MK) >>> 1)); }
        else if (z0 > zd * 1.28 + 0.2) { const a = P32[i]; P32[i] = (a & 0xff000000) | (((a & MK) >>> 1) + ((P32[i + w] & MK) >>> 1)); }
        z0 = z1;
      }
    }
  }
  if (M.k.edge || M.k.rim || M.k.grade) poll('edge', () => {
    if (typeof postFX !== 'function' || typeof PIX === 'undefined' || !PIX) return false; if (postFX._m60) return true;
    const _pf = postFX;
    const w = function () {
      try {
        if (G.state === 'play' || G.state === 'dead' || G.state === 'altar' || G.state === 'pick') {
          const t0 = performance.now();
          if (M.k.rim && NR) { if (RK > 1) rimPassHD(); else rimPass(); cnt('rim'); }
          const t1 = performance.now();
          if (M.k.edge) { if (RK > 1) edgePassHD(); else edgePass(); cnt('edge'); }
          const t2 = performance.now(); TM.rim += t1 - t0; TM.edge += t2 - t1; TM.f++;
          if (M.k.grade && M.softGrade) { softGrade(); TM.grade += performance.now() - t2; cnt('sgrade'); }
        }
      } catch (e) { fail('edge', e); M.k.edge = M.k.rim = false; }
      return _pf.apply(this, arguments);
    };
    for (const k of Object.keys(_pf)) try { w[k] = _pf[k]; } catch (e) { }
    postFX = w; postFX._m60 = 1; return true;
  });
  // software grade (m60 perf): the same layers as mkGrade() baked into per-pixel multiply/add tables at 480x270, applied
  // inside the frame before the LUT, only on spans that differ from identity (the clear centre is skipped). Avoids two
  // full-frame canvas composites (about 2 ms in HD on CPU-raster browsers).
  let SG = null;
  function mkSoftGrade() {
    const N = W * H, F = new Uint16Array(N * 3), A = new Uint8Array(N * 3), sp = new Int16Array(H * 2);
    const lerp = (a, b, u) => a + (b - a) * u;
    const vstops = [[0, [208, 216, 246]], [0.4, [242, 244, 255]], [0.6, [255, 255, 255]], [1, [255, 244, 232]]];
    const rstops = [[0, [255, 255, 255], 0], [0.5, [170, 160, 205], 0.22], [1, [52, 40, 84], 0.7]];
    const wst = [[0, 0.12], [0.6, 0.05], [1, 0]];
    const cx = W / 2, cy = H * 0.54, r0 = H * 0.42, r1 = W * 0.6, wy = H * 1.05, wr0 = 10, wr1 = H * 0.95;
    const pick = (st, u) => { for (let i = 0; i < st.length - 1; i++) if (u <= st[i + 1][0]) return [i, (u - st[i][0]) / (st[i + 1][0] - st[i][0])]; return [st.length - 2, 1]; };
    for (let y = 0; y < H; y++) {
      const [vi, vu] = pick(vstops, y / (H - 1)); const vc = [0, 1, 2].map(c => lerp(vstops[vi][1][c], vstops[vi + 1][1][c], vu) / 255);
      let x0 = -1, x1 = -1;
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), u = Math.max(0, Math.min(1, (d - r0) / (r1 - r0)));
        const [ri, ru] = pick(rstops, u), al = lerp(rstops[ri][2], rstops[ri + 1][2], ru);
        const dw = Math.hypot(x + 0.5 - cx, y + 0.5 - wy), uw = Math.max(0, Math.min(1, (dw - wr0) / (wr1 - wr0)));
        const [wi, wu] = pick(wst, uw), wa = lerp(wst[wi][1], wst[wi + 1][1], wu);
        const k = (y * W + x) * 3; let id = true;
        for (let c = 0; c < 3; c++) {
          const rc = lerp(rstops[ri][1][c], rstops[ri + 1][1][c], ru), f = vc[c] * (255 * (1 - al) + rc * al) / 255;
          F[k + c] = Math.round(f * 256); A[k + c] = Math.round([255, 150, 70][c] * wa);
          if (F[k + c] < 254 || A[k + c] > 0) id = false;
        }
        if (!id) { if (x0 < 0) x0 = x; x1 = x + 1; }
      }
      sp[y * 2] = x0; sp[y * 2 + 1] = x1;
    }
    return { F, A, sp };
  }
  function softGrade() {
    if (!SG) SG = mkSoftGrade();
    const F = SG.F, A = SG.A, sp = SG.sp, P32 = PIX, rk = RK > 1 ? 2 : 1, ew = EW;
    for (let y = 0; y < H; y++) {
      const x0 = sp[y * 2], x1 = sp[y * 2 + 1]; if (x0 < 0) continue;
      for (let x = x0; x < x1; x++) {
        const k = (y * W + x) * 3, fr = F[k], fg = F[k + 1], fb = F[k + 2], ar = A[k], ag = A[k + 1], ab = A[k + 2];
        for (let dy = 0; dy < rk; dy++) {
          let i = (y * rk + dy) * ew + x * rk;
          for (let dx = 0; dx < rk; dx++, i++) {
            const q = P32[i];
            let R = (((q & 255) * fr) >> 8) + ar, G2 = ((((q >> 8) & 255) * fg) >> 8) + ag, B = ((((q >> 16) & 255) * fb) >> 8) + ab;
            if (R > 255) R = 255; if (G2 > 255) G2 = 255; if (B > 255) B = 255;
            P32[i] = (q & 0xff000000) | (B << 16) | (G2 << 8) | R;
          }
        }
      }
    }
  }
  M.softGrade = false;   // kept for reference (about 2 ms HD); the default grade rides the existing vignette blit instead
  M.gmode = /[?&]m60gmode=mul(&|$)/.test(Q) ? 'mul' : 'vig';   // ?m60gmode=mul -> the two-composite multiply grade (A/B only)
  // 'vig' grade: zero extra per-frame cost. The game already blits FX.vig (480x270, source-over) every frame; during
  // render() it is swapped for a cached copy with the m60 layers painted on (cool top, deeper painterly vignette, warm
  // floor pool), then swapped back, so m20i/m21art vignette logic never sees it.
  const VC = new WeakMap();
  function vigPlus(src) {
    let c = VC.get(src); if (c) return c;
    c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    let g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(26,34,96,0.24)'); g.addColorStop(0.38, 'rgba(30,40,110,0.06)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(255,140,60,0)'); g.addColorStop(1, 'rgba(255,140,60,0.06)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createRadialGradient(W / 2, H * 0.54, H * 0.42, W / 2, H * 0.54, W * 0.6);
    g.addColorStop(0, 'rgba(20,12,40,0)'); g.addColorStop(0.5, 'rgba(24,16,48,0.14)'); g.addColorStop(1, 'rgba(10,4,24,0.5)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createRadialGradient(W / 2, H * 1.05, 10, W / 2, H * 1.05, H * 0.95);
    g.addColorStop(0, 'rgba(255,150,70,0.09)'); g.addColorStop(0.6, 'rgba(255,120,50,0.035)'); g.addColorStop(1, 'rgba(255,100,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    VC.set(src, c); cnt('vigbuild'); return c;
  }
  if (M.k.grade && M.gmode === 'vig') poll('vig', () => {
    if (typeof render !== 'function' || typeof FX === 'undefined') return false; if (render._m60) return true;
    const _r = render;
    const w = function () {
      const live = M.k.grade && FX.on && FX.vig && (G.state === 'play' || G.state === 'dead' || G.state === 'altar' || G.state === 'pick');
      if (!live) return _r.apply(this, arguments);
      const o = FX.vig; let swapped = false;
      try { FX.vig = vigPlus(o); swapped = true; } catch (e) { fail('vig', e); }
      try { return _r.apply(this, arguments); } finally { if (swapped && FX.vig === VC.get(o)) FX.vig = o; cnt('grade'); }
    };
    for (const k of Object.keys(_r)) try { w[k] = _r[k]; } catch (e) { }
    render = w; render._m60 = 1; return true;
  });
  // grade layers (480x270, built once)
  let GR = null;
  function mkGrade() {
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const a = mk(), x = a.getContext('2d');
    let g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgb(208,216,246)'); g.addColorStop(0.4, 'rgb(242,244,255)'); g.addColorStop(0.6, 'rgb(255,255,255)'); g.addColorStop(1, 'rgb(255,244,232)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createRadialGradient(W / 2, H * 0.54, H * 0.42, W / 2, H * 0.54, W * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(170,160,205,0.22)'); g.addColorStop(1, 'rgba(52,40,84,0.7)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const b = mk(), y = b.getContext('2d');
    g = y.createRadialGradient(W / 2, H * 1.05, 10, W / 2, H * 1.05, H * 0.95);
    g.addColorStop(0, 'rgba(255,150,70,0.12)'); g.addColorStop(0.6, 'rgba(255,120,50,0.05)'); g.addColorStop(1, 'rgba(255,100,40,0)');
    y.fillStyle = g; y.fillRect(0, 0, W, H);
    return { mul: a, add: b };
  }
  M.imp = 0; M.impC = '255,240,230';
  function drawGrade(ctx) {
    if (!GR) GR = mkGrade();
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(GR.mul, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(GR.add, 0, 0, W, H);
    ctx.restore(); cnt('grade');
  }
  function drawImpact(ctx) {   // heavy-hit impact frame: a short contrast punch + hit-colour flash (SCREEN FLASHES setting respected)
    const fl = OPTS().flash; if (fl === 0) { M.imp = 0; return; }
    const k = Math.min(1, M.imp / 0.07) * (fl === 1 ? 0.5 : 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16 * k; ctx.fillStyle = 'rgb(' + M.impC + ')'; ctx.fillRect(0, 0, W, H);
    if (GR) { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.6 * k; ctx.drawImage(GR.mul, 0, 0, W, H); }
    ctx.restore(); cnt('imp');
  }
  // weapon arc smear (overlay under the hands; sword swings only)
  // per-family swing smear (overlay only): sword arc, heavy arc (axe/great/hammer/maul/spade/polearms), whip ribbon,
  // flail/chain blur; elemental blades tint the arc. Drawn under the hands so weapon/hand pixels are untouched.
  const HEAVY = /^(axe|great|forge|maul|spade|halberd|voidhal|trident|net|hammer)/;
  const ELEM = { fire: ['255,150,60', '255,220,160'], frost: ['110,210,255', '220,245,255'], storm: ['255,240,120', '255,255,230'], void: ['170,80,255', '230,200,255'],
    ruby: ['255,60,90', '255,200,210'], crimson: ['230,30,50', '255,190,190'], skull: ['150,255,170', '230,255,230'] };
  function famOf() {
    const w = (P.wpn && P.wpn.sword) || ''; return HEAVY.test(w) ? 'heavy' : 'sword';
  }
  function stroke(ctx, layers, path) {
    for (const [lw, al, col] of layers) { ctx.globalAlpha = al; ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = lw; ctx.beginPath(); path(); ctx.stroke(); }
  }
  function drawSmear(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    try {
      if (P.sw && typeof SWING !== 'undefined' && SWING[P.sw.step] && SWING[P.sw.step].dur) {
        const S = SWING[P.sw.step], p = P.sw.t / S.dur, fam = famOf(), hv = fam === 'heavy';
        const lo = hv ? 0.14 : 0.1, hi = hv ? 0.7 : 0.62;
        if (p > lo && p < hi) {
          const u = (p - lo) / (hi - lo), k = Math.sin(u * Math.PI), st = P.sw.step;
          const cx = W / 2 + (st === 2 ? 30 : 0), cy = H * 1.02, R = st === 2 ? 150 : hv ? 175 : 190, span = hv ? 1.25 : 0.9;
          let a0, a1;
          if (st === 0) { a1 = -0.25 - u * 2.6; a0 = a1 + span; } else if (st === 1) { a1 = -2.9 + u * 2.6; a0 = a1 - span; } else { a1 = -1.9 + u * 1.5; a0 = a1 - span * 0.9; }
          const el = ELEM[(P.wpn && P.wpn.sword) || ''];
          const c1 = el ? el[0] : hv ? '255,170,90' : '170,120,255', c2 = el ? el[1] : hv ? '255,225,180' : '235,225,255';
          const L = hv ? [[30, 0.16 * k, c1], [6, 0.36 * k, c2]] : [[18, 0.17 * k, c1], [4, 0.4 * k, c2]];   // 2 strokes (perf)
          stroke(ctx, L, () => (a0 < a1 ? ctx.arc(cx, cy, R, a0, a1) : ctx.arc(cx, cy, R, a1, a0)));
          if (hv && RK === 1) { ctx.globalAlpha = 0.12 * k; ctx.fillStyle = 'rgb(' + c1 + ')'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R + 14, Math.min(a0, a1), Math.max(a0, a1)); ctx.closePath(); ctx.fill(); }
          cnt(hv ? 'smearH' : 'smear');
        }
      }
      if (P.whip && P.whip.t > 0.03 && P.whip.t < 0.34) {
        const u = (P.whip.t - 0.03) / 0.31, k = Math.sin(u * Math.PI), kind = (P.wpn && P.wpn.whip) || '';
        const hx = W * 0.3, hy = H * 0.98, tx = W * 0.5 + (u - 0.5) * 40, ty = H * 0.42 + Math.sin(u * 6) * 10;
        const chain = /chain|flail|censer/.test(kind);
        const col = kind === 'fire' ? ['255,140,50', '255,220,150'] : kind === 'blood' ? ['220,20,40', '255,160,160'] : chain ? ['170,170,190', '235,235,255'] : ['190,130,255', '240,220,255'];
        const path = (o) => () => { ctx.moveTo(hx, hy); ctx.bezierCurveTo(hx + 30, hy - 70 - o, tx - 70, ty + 40 + o * 0.5, tx, ty); };
        if (chain) { ctx.setLineDash([6, 5]); for (let j = 0; j < 3; j++) { ctx.lineDashOffset = -j * 4 - u * 30; stroke(ctx, [[6, 0.13 * k, col[0]], [2, 0.25 * k, col[1]]], path(j * 9 - 9)); } ctx.setLineDash([]); cnt('smearF'); }
        else { stroke(ctx, [[16, 0.09 * k, col[0]], [6, 0.2 * k, col[1]], [2, 0.32 * k, '255,255,255']], path(Math.sin(u * 9) * 12)); cnt('smearW'); }
      }
    } finally { ctx.restore(); }
  }
  let lastT = 0;
  if (M.k.grade || M.k.hit || M.k.anim) poll('grade', () => {
    if (typeof drawSlashes !== 'function') return false; if (drawSlashes._m60) return true;
    const _ds = drawSlashes;
    drawSlashes = function (ctx) {
      try {
        const live = G.state === 'play' || G.state === 'dead' || G.state === 'altar' || G.state === 'pick';
        const dt = Math.min(0.1, Math.max(0, G.t - lastT)); lastT = G.t;
        if (live && ctx) {
          if (M.k.grade && M.gmode === 'mul') drawGrade(ctx);
          if (M.imp > 0) { if (M.k.hit) drawImpact(ctx); M.imp -= Math.max(dt, 0.016); }
          if (M.k.smear && G.state === 'play') drawSmear(ctx);   // m60c: off by default (t502u)
        }
      } catch (e) { fail('grade', e); M.k.grade = false; }
      return _ds.apply(this, arguments);
    };
    for (const k of Object.keys(_ds)) try { drawSlashes[k] = _ds[k]; } catch (e) { }
    drawSlashes._m60 = 1; return true;
  });

  // ---------- 3) HIT FX (t495u "more hit fx like blood spills too for the sword and whips") ----------
  // Overlays only: directional blood spurts + floor splatter (BLOOD AMOUNT scales/skips them), per-weapon sparks, whip crack
  // flash, bloom halo, heavy-hit impact frame. Budgeted (token bucket) and skipped near the particle cap.
  let tok = 60, tokT = 0;
  function hitFx(e, o, dmg) {
    const now = G.t; tok = Math.min(60, tok + (now - tokT) * 240); tokT = now;
    const np = G.particles ? G.particles.length : 0; const lite = np > 1400; if (np > 2000) return;
    const s = OPTS(), bl = s.blood === undefined ? 2 : s.blood, bk = [0.25, 0.55, 1][bl] || 1;
    const mat = e.d.mat || 'flesh', fleshy = mat !== 'ecto' && mat !== 'bone' && mat !== 'stone';
    const src = o.src || '', heavy = !!o.heavy || src === 'finisher';
    const fx = Math.cos(P.ang), fy = Math.sin(P.ang), lx = -fy, ly = fx;
    const st = P.sw ? P.sw.step : 0, side = src === 'whip' ? (Math.random() < 0.5 ? -1 : 1) : st === 0 ? -1 : st === 1 ? 1 : 0;
    const px = e.x - fx * e.r * 0.6, py = e.y - fy * e.r * 0.6, pz = e.z + e.h * (o.hz || 0.62);
    let dx = fx * 0.75 + lx * side * 0.65, dy = fy * 0.75 + ly * side * 0.65; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const melee = src === 'sword' || src === 'finisher' || src === 'whip' || src === 'bash';
    if (fleshy && tok > 4) {
      let n = Math.round((heavy ? 20 : src === 'whip' ? 13 : melee ? 12 : 6) * bk * (lite ? 0.4 : 1));
      n = Math.min(n, tok | 0); tok -= n;
      if (n > 0) spray(px, py, pz, dx, dy, st === 2 && src !== 'whip' ? -0.2 : 0.35, n, heavy ? 5.2 : 4.2, 0.28, mat === 'ecto' ? 'ecto' : 'flesh', 1.5);
      if (bl > 0 || Math.random() < 0.35) {
        const fz = floorAt(e.x, e.y); if (Math.abs(fz - e.z) < 0.8) {
          paintFloor(e.x + dx * 0.45, e.y + dy * 0.45, heavy ? 0.55 : 0.4, heavy ? 220 : 190); paintFloor(e.x - fx * 0.5, e.y - fy * 0.5, heavy ? 0.32 : 0.22, 170);
          if (heavy || Math.random() < 0.5) paintFloor(e.x + dx * (0.9 + Math.random() * 0.4), e.y + dy * (0.9 + Math.random() * 0.4), 0.22, 170);
        }
      }
      cnt('blood');
    }
    if (!lite) {
      if (src === 'sword' || src === 'finisher') { sparks(px, py, pz, heavy ? 7 : 4, RGB(255, 246, 225)); cnt('spk'); }
      else if (src === 'whip') {
        addP({ k: 'impact', x: px, y: py, z: pz, life: 0.07, max: 0.07, sz: 1.5, col: [235, 205, 255] });
        sparks(px, py, pz, 6, RGB(205, 150, 255)); sparks(px, py, pz, 3, RGB(255, 255, 255)); cnt('crack');
      } else if (src === 'bash') { if (typeof dust === 'function') dust(px, py, pz - 0.3, 3); }
      else { sparks(px, py, pz, 3, RGB(255, 210, 150)); }
      if (M.k.bloom) addP({ k: 'impact', x: px, y: py, z: pz, life: 0.16, max: 0.16, sz: heavy ? 2.5 : 1.7, col: fleshy ? [120, 30, 30] : mat === 'ecto' ? [40, 120, 90] : [110, 100, 80] });
    }
    if (heavy || (e.hp <= 0 && (e.d.boss || e.maxhp >= 120))) { M.imp = 0.07; M.impC = fleshy ? '255,200,190' : '230,240,255'; cnt('impact'); }
  }
  if (M.k.hit) poll('hit', () => {
    if (typeof damageEnemy !== 'function' || typeof spray !== 'function') return false; if (damageEnemy._m60) return true;
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const ok = e && e.alive && o && !o.dot, hp0 = e ? e.hp : 0;
      const r = _de.apply(this, arguments);
      try { if (ok && e.hp < hp0 && e.d) hitFx(e, o, hp0 - e.hp); } catch (err) { fail('hit', err); }
      return r;
    };
    for (const k of Object.keys(_de)) try { damageEnemy[k] = _de[k]; } catch (e) { }
    damageEnemy._m60 = 1; return true;
  });

  // ---------- 4) ANIMATION (t496u "make the animations better") ----------
  // Enemies: anticipation squash on wind-ups, a decaying hit-react wobble, a stretch-then-squash death with a floor thump.
  // Weapon: follow-through drift after each sword swing via the existing sway offset (hand/weapon pixels untouched) + arc smear.
  // per-enemy presentation state lives in e._m6x fields only (never read by AI/collision); timings/hitboxes unchanged
  const ez = (u) => u * u * (3 - 2 * u);
  function animEnemy(e, v) {
    const t = G.t, boss = !!e.d.boss, bs = boss ? 0.6 : 1;
    if (e._m60s !== e.state) { e._m60ps = e._m60s; e._m60s = e.state; e._m60t = t; }
    const st = t - (e._m60t || t);
    if (!e.dead) {
      // idle breathing
      if (!e.awake || e.state === 'idle') { const b = Math.sin(t * 2.3 + (e.x * 3.1 + e.y * 1.7)); v.h *= 1 + 0.028 * b * bs; v.w *= 1 - 0.016 * b * bs; }
      // walk: lean into the screen-space direction of travel + a little extra step bounce
      const px = e._m60x, py = e._m60y; e._m60x = e.x; e._m60y = e.y;
      if (px !== undefined && !e.d.fly) {
        const ca = Math.cos(P.ang), sa = Math.sin(P.ang), vx = e.x - px, vy = e.y - py;
        const lat = (-vx * sa + vy * ca) * 60; e._m60l = (e._m60l || 0) + (Math.max(-1, Math.min(1, lat)) - (e._m60l || 0)) * 0.12;
        v.skew = (v.skew || 0) + e._m60l * 0.09 * bs;
        if (e.state === 'chase') v.z += Math.abs(Math.sin((e.walk || 0))) * 0.025 * e.h * bs;
      }
      // anticipation: pull back + squash on the wind-up, a lunge stretch on the strike, a settle on recover
      if (e.state === 'windup' && !(window.M64B && M64B.k.wu)) {   // m64b fix 5: replaced by m64b.js (?m64bwu=0 = this)
        const k = ez(Math.min(1, st / (boss ? 0.55 : 0.3))), kb = boss ? 1.35 : 1;
        v.h *= 1 - 0.16 * k * kb; v.w *= 1 + 0.12 * k * kb; v.skew = (v.skew || 0) - (e.hurtSide || 1) * 0.1 * k; v.z -= 0.03 * k * e.h;
        v.w *= 1 - 0.04 * k; v.h *= 1 - 0.03 * k;      // pulls back (reads smaller) before the lunge
        if (boss && k > 0.85) v.skew += Math.sin(t * 50) * 0.02;
      } else if (e.state === 'strike' && st < 0.16) {
        const k = 1 - st / 0.16; v.h *= 1 + 0.13 * k * bs; v.w *= 1 + 0.08 * k * bs; v.skew = (v.skew || 0) + (e.hurtSide || 1) * 0.08 * k;
      } else if (e.state === 'recover' || (e._m60ps === 'strike' && st < 0.35)) {
        const u = Math.min(1, st / 0.35); const o = Math.sin(u * Math.PI * 2) * (1 - u); v.h *= 1 - 0.05 * o * bs; v.w *= 1 + 0.04 * o * bs;
      }
      // hit flinch: short knock tilt away from the blow + decaying wobble
      if (e.hurtT > 0 && e.hurtMax) {
        const k = e.hurtT / e.hurtMax, u = 1 - k, sd = e.hurtSide || 1;
        v.skew = (v.skew || 0) + sd * 0.16 * k * k * bs + Math.sin(u * Math.PI * 3) * 0.09 * k * sd * bs;
        v.w *= 1 + 0.06 * k * bs; v.h *= 1 - 0.05 * k * bs;
      }
      // boss landing weight
      if (boss) {
        const air = e.z - floorAt(e.x, e.y);
        if (air > 0.6) e._m60air = 1;
        else if (e._m60air && air < 0.08) { e._m60air = 0; G.shake = Math.min(14, (G.shake || 0) + 5); if (typeof dust === 'function' && G.particles.length < 1600) dust(e.x, e.y, e.z, 10); cnt('bland'); }
      }
    } else if (typeof e.deathT === 'number') {
      const dt = e.deathT;
      // impact stretch, then the type's own collapse; a little extra crumple, then sink + fade (staggered per corpse)
      if (dt < 0.12) { const k = 1 - dt / 0.12; v.h *= 1 + 0.08 * k; v.w *= 1 - 0.05 * k; }
      if ((e.deathType === 'collapse' || e.deathType === 'dismember') && !boss) {
        if (dt > 0.3 && dt < 0.9) { const u = (dt - 0.3) / 0.6; v.h *= 1 - 0.06 * Math.sin(u * Math.PI); }
        const d0 = 2.6 + ((e.x * 7.3 + e.y * 3.9) % 1 + 1) % 1 * 1.6;
        if (dt > d0) { const u = Math.min(1, (dt - d0) / 2.2); v.z -= v.h * 0.35 * ez(u); v.h *= 1 - 0.25 * u; v.alpha = (v.alpha === undefined ? 1 : v.alpha) * (1 - ez(u)); if (u >= 1) { e._m60gone = 1; } }
      }
      if (!e._m60d) e._m60d = 1;
      if (e._m60d === 1 && dt > 0.42 && !e.d.fly) {
        e._m60d = 2; const fz = floorAt(e.x, e.y);
        if (typeof dust === 'function' && G.particles.length < 1600) dust(e.x, e.y, fz, boss ? 8 : 3);
        G.shake = Math.min(14, (G.shake || 0) + (boss ? 3 : 0.8));
        if ((e.d.mat || 'flesh') === 'flesh') paintFloor(e.x, e.y, boss ? 0.7 : 0.34, 120);
        cnt('thump');
      }
    }
  }
  if (M.k.anim) poll('anim', () => {
    if (typeof enemyVisual !== 'function') return false; if (enemyVisual._m60) return true;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      if (!v || !e || !e.d) return v;
      if (e._m60gone) return null;
      try { animEnemy(e, v); } catch (err) { fail('anim', err); }
      return v;
    };
    for (const k of Object.keys(_ev)) try { enemyVisual[k] = _ev[k]; } catch (e) { }
    enemyVisual._m60 = 1; return true;
  });
  let ftOff = 0, kick = 0;
  if (M.k.anim) poll('follow', () => {
    if (typeof drawViewModel !== 'function') return false; if (drawViewModel._m60) return true;
    const _dv = drawViewModel;
    drawViewModel = function () {
      let off = 0;
      try {
        if (P.sw && typeof SWING !== 'undefined' && SWING[P.sw.step]) {
          const p = P.sw.t / SWING[P.sw.step].dur, st = P.sw.step;
          const hv = famOf() === 'heavy', dir = (st === 0 ? -1 : st === 1 ? 1 : 0);
          if (p > 0.5 && p < 1) off = dir * Math.sin((p - 0.5) / 0.5 * Math.PI) * (hv ? 13 : 9);
          if (P.sw.done && !P.sw._m60k) { P.sw._m60k = 1; kick = -dir * (hv ? 7 : 4) || (hv ? 5 : 3); }   // contact recoil
        }
        off += kick; kick *= 0.78; if (Math.abs(kick) < 0.3) kick = 0;
        ftOff += (off - ftOff) * 0.35; off = Math.round(ftOff * 2) / 2;
        if (!(off && typeof P.sway === 'number')) off = 0;
      } catch (e) { off = 0; }
      if (!off) return _dv.apply(this, arguments);
      const s0 = P.sway; P.sway = s0 + off;
      try { return _dv.apply(this, arguments); }
      finally { const s1 = P.sway; P.sway = s1 === s0 + off ? s0 : s1 - off * 0.84; }
    };
    for (const k of Object.keys(_dv)) try { drawViewModel[k] = _dv[k]; } catch (e) { }
    drawViewModel._m60 = 1; return true;
  });

  // ---------- run the hooks ----------
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    for (let i = todo.length - 1; i >= 0; i--) { try { if (todo[i][1]()) { M.hooks[todo[i][0]] = 1; todo.splice(i, 1); } } catch (e) { fail(todo[i][0], e); todo.splice(i, 1); } }
    if (!todo.length || tries > 400) clearInterval(iv);
  }, 80);
})();
