// ===== m26: playtest fixes. Same game, same numbers; draw-only except the Chapel crypt stair's spot.
// Master kill: ?m26=0. Per item:
//   ?m26sword=0   with the Censer Flail or the Net-Trident equipped, the right-hand sword was hidden the whole time the
//                 whip was the off-hand (it still swung and hit, just invisible). It now stays drawn like every other whip.
//                 The approved empty hand while a charged throw is out (m22c) is untouched.
//   ?m26censer=0  the Censer Flail lashed out as the Fire Whip's burning leather rope and coiled back as the censer on its
//                 chain, so it flipped between two whips. The lash is now the censer's chain the whole way (same path,
//                 range, timing, green FX and censer head), and the HUD off-hand slot shows the censer, not the fire whip.
//   ?m26crypt=0   the Baron's crypt stair opened in the centre aisle right in front of the altar. It now opens beside the
//                 altar dais (left side, then right if blocked). Same arch, same 20-page gate, same stand-on-it trigger.
//   ?m26holes=0   every descent to a side floor (and the way back down out of an upper floor) used the old floating hole.
//                 They now use the crypt's carved stone arch: steps going down, stone apron tile, candle brackets,
//                 warm light from below. Same spots, same triggers, chains still bar sealed/locked ones. Draw-only.
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m26') === '0';
  const k = n => !off && Q.get('m26' + n) !== '0';
  const M = window.M26 = { on: !off, k: { sword: k('sword'), censer: k('censer'), crypt: k('crypt'), holes: k('holes') },
    n: { lash: 0, hud: 0, crypt: 0, holes: 0, tile: 0 }, err: [] };
  function fail(t, e) { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message ? e.message : e)); }
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(0, 5), crypt: (window.M20 && M20.CRYPT && M20.CRYPT.ent) || null });
  if (off) return;
  const keep = (from, to) => { try { for (const kk of Object.keys(from)) to[kk] = from[kk]; } catch (e) { } return to; };   // carry other modules' hook marks (_m21p ...)
  const censer = () => { try { if (window.M27 && M27.cen && M27.k && M27.k.censer && M20P && M20P.ready) return M27.cen(); return !!(window.M20P && M20P.current && (M20P.current() || {}).k === 'censer'); } catch (e) { return false; } };   // m27: also with a forged unique in the right hand (?m27censer=0 = old)

  // ---------- censer: one look (chain lash + censer head; HUD slot) ----------
  if (M.k.censer && typeof drawLash === 'function') {
    const _dl = drawLash;
    drawLash = function () {
      if (!censer() || !P.wpn || !P.mods) return _dl.apply(this, arguments);
      // drawLash picks the cord by P.wpn.whip: draw it as the chain for this call only, then hand the real state back
      // before the whip FX (m22w censer fire, m20p censer head) run, so they see the censer as before.
      const w = P.wpn.whip, nm = P.mods.m20net, L = window.WFX && WFX.lash; let back = false;
      const restore = () => { if (!back) { back = true; P.wpn.whip = w; P.mods.m20net = nm; } };
      P.wpn.whip = 'chain'; P.mods.m20net = 0; M.n.lash++;
      if (L) WFX.lash = function () { restore(); return L.apply(this, arguments); };
      try { return _dl.apply(this, arguments); }
      catch (e) { fail('lash', e); }
      finally { restore(); if (L) WFX.lash = L; }
    };
    keep(_dl, drawLash);
  }
  // the idle coil: the same chain (drawCord picks the cord by P.wpn.whip; the censer head is drawn after it by m20p's WFX.coil hook)
  if (M.k.censer && typeof drawCord === 'function') {
    const _dc = drawCord;
    drawCord = function () {
      if (!censer() || !P.wpn || !P.mods) return _dc.apply(this, arguments);
      const w = P.wpn.whip, nm = P.mods.m20net; P.wpn.whip = 'chain'; P.mods.m20net = 0;
      try { return _dc.apply(this, arguments); } catch (e) { fail('cord', e); } finally { P.wpn.whip = w; P.mods.m20net = nm; }
    };
    keep(_dc, drawCord);
  }
  let hudImg = null;
  function censerIcon() {
    if (hudImg) return hudImg;
    const E = Engine.imgs, h = E.vm_m20p_censerhandle, tip = E.vm_m20p_censertip, base = E.vm_lwhip_fire;
    if (!h || !base) return null;
    const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    // the HUD slot crops (10,14,92,110) of this image: the censer handle on the left, the censer head hanging right
    const bbox = im => { const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const tx = t.getContext('2d'); tx.drawImage(im, 0, 0);
      const d = tx.getImageData(0, 0, im.width, im.height).data; let x0 = im.width, y0 = im.height, x1 = -1, y1 = -1;
      for (let yy = 0; yy < im.height; yy++) for (let xx = 0; xx < im.width; xx++) if (d[(yy * im.width + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
      return x1 < 0 ? [0, 0, im.width, im.height] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
    const fit = (im, X, Y, Wd, Ht, ax, ay) => { const r = bbox(im), sc = Math.min(Wd / r[2], Ht / r[3]), w = r[2] * sc, hh = r[3] * sc; x.drawImage(im, r[0], r[1], r[2], r[3], Math.round(X + (Wd - w) * ax), Math.round(Y + (Ht - hh) * ay), Math.round(w), Math.round(hh)); };
    const bx = 10, by = 14, bw = 92, bh = 110;
    fit(h, bx, by, bw * 0.62, bh, 0.3, 0.5);
    if (tip) fit(tip, bx + bw * 0.38, by + bh * 0.36, bw * 0.62, bh * 0.64, 0.5, 1);
    hudImg = c; return c;
  }
  if (M.k.censer && typeof drawHUD === 'function') {
    const _dh = drawHUD;
    drawHUD = function () {
      let prev = null;
      try { if (censer() && P.off !== 'shield') { const ic = censerIcon(); if (ic) { prev = Engine.imgs.vm_lwhip_fire; Engine.imgs.vm_lwhip_fire = ic; M.n.hud++; } } } catch (e) { fail('hud', e); }
      try { return _dh.apply(this, arguments); } finally { if (prev) Engine.imgs.vm_lwhip_fire = prev; }
    };
    keep(_dh, drawHUD);
  }

  // ---------- crypt stair beside the altar ----------
  const ALT = [10.5, 4.5];
  const SPOTS = [[4.5, 4.5], [16.5, 4.5], [4.5, 6.5], [16.5, 6.5]];
  function freeSpot(x, y) {
    const c = cellAt(x, y); if (c < 0 || SOLID[c] || Math.abs(FH[c]) > 0.05) return false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = cellAt(x + dx, y + dy); if (n >= 0 && !SOLID[n] && Math.abs(FH[n]) <= 0.05) return true; }
    return false;
  }
  function moveCrypt() {
    const C = window.M20 && M20.CRYPT; if (!C || !C.ent || !RUN.hub || (M20.FL && M20.FL.cur)) return;
    if (C.ent.m26) return;
    for (const [x, y] of SPOTS) {
      if (!freeSpot(x, y)) continue;
      const props = (LEVEL.props || []).some(p => Math.hypot(p.x - x, p.y - y) < 0.9); if (props) continue;
      C.ent = { x, y, z: floorAt(x, y), m26: 1 }; M.n.crypt++; return;
    }
  }
  M.moveCrypt = moveCrypt;
  if (M.k.crypt && typeof enterHub === 'function') {
    const _eh = enterHub;
    enterHub = function () { const r = _eh.apply(this, arguments); try { moveCrypt(); } catch (e) { fail('crypt', e); } return r; };
    keep(_eh, enterHub);
    // m21y's late placement (cryptfix) can set the stair after enterHub: catch it on the next frames too
    if (window.M9 && M9.on) M9.on('tick', () => { try { const C = window.M20 && M20.CRYPT; if (C && C.ent && !C.ent.m26) moveCrypt(); } catch (e) { fail('crypt t', e); } });
    // the first-time banner said "Behind the altar"
    if (window.M9 && M9.on) M9.on('tick', () => { try { const b = G.bigText; if (b && b.t1 === 'A STAIR OPENS' && /Behind the altar/.test(b.t2 || '')) b.t2 = 'Beside the altar, the floor gives way to old steps.'; } catch (e) { } });
  }

  // ---------- descent holes -> the crypt's carved arch ----------
  const AW = 1.32, AH = 1.98, CW = 0.55, CH = 1.0;
  const glow = (S, x, y, z, w, h, al, c) => S.push({ tex: 'glow_w', x, y, z, w, h, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
  function tile(x, y) {
    const well = Engine.tex.m21z_well; if (!well || typeof FLOORTEX === 'undefined') return;
    const ci = cellAt(x, y); if (ci < 0) return;
    const mine = t => t === well || (t && t.m21src === well);
    let idx = mine(FLOORTEX[FT[ci]]) ? FT[ci] : FLOORTEX.findIndex(mine);
    if (idx < 0) { if (FLOORTEX.length >= 255) return; FLOORTEX.push(well); idx = FLOORTEX.length - 1; }
    if (FT[ci] !== idx) { FT[ci] = idx; M.n.tile++; }
  }
  const candleSpots = {};
  function candles(x, y, z) {
    const key = (LEVEL && LEVEL.grid ? '' : '') + x.toFixed(2) + ',' + y.toFixed(2) + ',' + MW + 'x' + MH;
    if (candleSpots[key]) return candleSpots[key];
    // flank the arch along the axis with more open floor on both sides
    const out = [];
    for (const [ax, ay] of [[1, 0], [0, 1]]) {
      const pts = [[x + ax, y + ay], [x - ax, y - ay]].filter(([px, py]) => { const c = cellAt(px, py); return c >= 0 && !SOLID[c] && Math.abs(floorAt(px, py) - z) < 0.05; });
      if (pts.length === 2) { for (const [px, py] of pts) out.push({ x: x + (px - x) * 0.95, y: y + (py - y) * 0.95 }); break; }
    }
    return (candleSpots[key] = out);
  }
  function arch(S, cam, x, y, z, alpha, open) {
    const t = G.time || 0;
    const fl = (f, p) => 0.82 + 0.1 * Math.sin(t * f + p) + 0.08 * Math.sin(t * f * 2.7 + p * 1.7);
    let tx = cam.x - x, ty = cam.y - y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang), a = alpha == null ? 1 : alpha;
    S.push({ tex: 'm21z_arch', x, y, z, w: AW, h: AH, lit: true, glow: -0.28, alpha: a < 1 ? a : undefined });
    glow(S, x + tx * 0.06, y + ty * 0.06, z + AH * 0.2, AW * 0.3, AH * 0.3, (open ? 0.30 : 0.14) * fl(5, x) * a, [255, 150, 60]);
    for (const s of [-1, 1]) { const o = s * (26.5 / 64) * AW; glow(S, x + rx * o + tx * 0.07, y + ry * o + ty * 0.07, z + AH * (1 - 38.5 / 96) - 0.12, 0.34, 0.34, 0.5 * fl(9, s + x) * a, [255, 190, 90]); }
    for (const p of candles(x, y, z)) { S.push({ tex: 'm21z_candle', x: p.x, y: p.y, z, w: CW, h: CH, lit: true }); glow(S, p.x + tx * 0.03, p.y + ty * 0.03, z + CH * (1 - 4 / 36), 0.7, 0.32, 0.45 * fl(8, p.x) * a, [255, 185, 90]); }
    if (open) for (let i = 0; i < 3; i++) { const ph = (t * 0.28 + i * 0.33) % 1, an = i * 2.4 + t * 0.5; glow(S, x + tx * 0.12 + Math.cos(an) * 0.16 * ph, y + ty * 0.12 + Math.sin(an) * 0.16 * ph, z + 0.1 + ph * 1.5, 0.05, 0.05, 0.8 * Math.sin(ph * Math.PI) * a, [255, 170, 70]); }
  }
  function hookHoles() {
    if (typeof collectSprites !== 'function' || collectSprites._m26) return !!(collectSprites && collectSprites._m26);
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        if (!Engine.tex.m21z_arch || !window.M21Z || !M21Z.ready || G.state !== 'play') return S;
        const holes = [];
        for (let i = 0; i < S.length; i++) {
          const s = S[i]; if (!s || s.tex !== 'm20_hole') continue;
          holes.push({ x: s.x, y: s.y, z: s.z + 0.02, a: s.alpha });
          S[i] = null;
        }
        if (!holes.length) return S;
        // drop the green "open" glow and lift the chains into the doorway for each replaced hole
        let open = {}; const chains = [];
        for (let i = 0; i < S.length; i++) {
          const s = S[i]; if (!s) continue;
          for (const h of holes) {
            if (Math.abs(s.x - h.x) > 1e-3 || Math.abs(s.y - h.y) > 1e-3) continue;
            if (s.tex === 'glow_w' && s.tint && s.tint[0] === 110 && s.tint[1] === 255) { S[i] = null; open[h.x + ',' + h.y] = 1; }
            else if (s.tex === 'm20_chains') { let tx = cam.x - h.x, ty = cam.y - h.y; const tl = Math.hypot(tx, ty) || 1; s.x = h.x + tx / tl * 0.14; s.y = h.y + ty / tl * 0.14; s.z = h.z + 0.55; s.w = 0.95; s.h = 0.95; s.tint = [255, 120, 90, 0.2]; chains.push(s); S[i] = null; }
          }
        }
        let j = 0; for (let i = 0; i < S.length; i++) if (S[i]) S[j++] = S[i]; S.length = j;
        for (const h of holes) { tile(h.x, h.y); arch(S, cam, h.x, h.y, h.z, h.a, !!open[h.x + ',' + h.y]); M.n.holes++; }
        for (const c of chains) S.push(c);   // after the arch, so the chains bar the doorway
      } catch (e) { fail('holes', e); }
      return S;
    };
    for (const kk of Object.keys(_cs)) collectSprites[kk] = _cs[kk];
    collectSprites._m26 = 1;
    return true;
  }
  if (M.k.holes) { if (!hookHoles()) { const iv = setInterval(() => { if (hookHoles()) clearInterval(iv); }, 50); } }
})();
