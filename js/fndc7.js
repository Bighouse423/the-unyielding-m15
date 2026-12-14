// ===== fndC7 (fndS7 round, owner pt719u "do it all bro", proposal 3): Abyss round 2.
//   ?fndC7=0      off = fndS6a exactly (also ?fndS7=0)
//   ?fndC7acc=0   no accent pillars      ?fndC7near=0 keep the old blocky texels up close (no dither)
// acc:  every depth gets its own accent tone on the void-stone pillars (1 old gold, 2 pale silver, 3 bronze, 4 verdigris, 5 ivory bone),
//       brightness of every pixel kept, so the art is the same pieces in a second tone. Pillars are never hidden or breakable walls.
// near: up close (under 2 tiles) the Abyss stone walls are drawn from a 2x pixel-art upscale (EPX / Scale2x) of the same texture:
//       only colours already in the texture, edges and diagonals kept sharp, the big checker blocks become half the size.
//       Main, second, loose, cracked and false walls all get the identical upscale, so a hidden or breakable wall still looks exactly
//       like the wall beside it. Far walls, other stages, floors and ceilings are untouched. No light / glow / colour FX (fndG3).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndC7') || z('fndS7');
  const M = window.FNDC7 = { v: 'fndC7a', on: !off, k: {}, n: {}, err: [], log: [] };
  for (const k of ['acc', 'near']) M.k[k] = !off && !z('fndC7' + k);
  const BK = new Map(), CUR = { key: null, done: false };
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), log: M.log.slice(-6), key: CUR.key, arrays: BK.size });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const ACCRGB = [[200, 160, 70], [170, 180, 200], [190, 120, 60], [80, 170, 140], [220, 205, 170]];
  const ACCSC = [0.8, 0.45, 0.85, 0.7, 0.4];
  const STONE = /^v_(wall|wall2|loose|crack|false)$/;
  let names = null, namesN = 0;
  function nameOf(t) {
    if (!names || namesN !== Object.keys(Engine.tex).length) { names = new Map(); const K = Object.keys(Engine.tex); namesN = K.length; for (const k of K) names.set(Engine.tex[k], k); }
    let q = t; for (let k = 0; k < 6 && q; k++) { const n = names.get(q); if (n) return n; if (typeof q.m21src === 'string') return q.m21src; q = (q.m21src && typeof q.m21src === 'object' && q.m21src) || (q.src && typeof q.src === 'object' && q.src) || (q.base && typeof q.base === 'object' && q.base) || null; }
    return '';
  }
  const depth = () => { try { return typeof abyssDepth === 'function' ? abyssDepth() | 0 : 0; } catch (e) { return 0; } };
  function key() { try { if (!RUN || !RUN.on || RUN.hub || G.state === 'title') return null; const d = depth(); if (!d) return null; return d + ':' + RUN.stage + ':' + (RUN.seed || 0) + ':' + MW + 'x' + MH; } catch (e) { return null; } }
  // ---- accent pillars (applied after fndC6 has done its depth, undone before it restores)
  function tone(a, rgb, sc) {
    const ty = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2], tA = Math.atan2(rgb[0] - ty, rgb[2] - ty);
    let sm = 0, n = 0; for (let i = 0; i < a.length; i++) { const p = a[i]; if ((p >>> 24) < 200) continue; const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, y = 0.299 * r + 0.587 * g + 0.114 * b; sm += Math.hypot(b - y, r - y); n++; }
    const mag = Math.max(6, n ? sm / n : 0) * sc * 1.6;
    for (let i = 0; i < a.length; i++) {
      const p = a[i]; if ((p >>> 24) < 8) continue;
      const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, y = 0.299 * r + 0.587 * g + 0.114 * b;
      const m = Math.hypot(b - y, r - y); if (m > 60) continue;   // keep strongly coloured cues
      const k = Math.min(1, m / 30 + 0.35), nm = mag * k; const cb = Math.cos(tA) * nm, cr = Math.sin(tA) * nm;
      let R = y + cr, B = y + cb, Gg = (y - 0.299 * R - 0.114 * B) / 0.587;
      R = R < 0 ? 0 : R > 255 ? 255 : Math.round(R); Gg = Gg < 0 ? 0 : Gg > 255 ? 255 : Math.round(Gg); B = B < 0 ? 0 : B > 255 ? 255 : Math.round(B);
      a[i] = (p & 0xff000000) | (B << 16) | (Gg << 8) | R;
    }
  }
  function restore() { for (const [a, bk] of BK) { try { a.set(bk); } catch (e) { } } BK.clear(); }
  function accent(d) {
    const t = Engine.tex.v_pillar; if (!t || !t.d) return;
    const seen = new Set(), idx = (d - 1) % ACCRGB.length;
    const one = def => { const b = def && def.base; if (!b || seen.has(b) || nameOf(b) !== 'v_pillar') return; seen.add(b); for (const a of [b.d, b.m38o, b.m38f]) if (a && a.length === b.w * b.h && !BK.has(a)) { BK.set(a, a.slice()); tone(a, ACCRGB[idx], ACCSC[idx]); } };
    for (const def of WALLDEFS) one(def); const W = typeof M34V !== 'undefined' ? M34V.w : null; if (W) for (const k in W) one(W[k]);
    M.log.push({ depth: d, acc: BK.size }); cnt('acc');
  }
  function tick() {
    const k = key();
    if (k !== CUR.key) { restore(); CUR.key = k; CUR.done = false; HI.cur = null; }
    if (k && !CUR.done && M.k.acc) { const c6 = window.FNDC6; if (!c6 || !c6.on || (c6.st().key === k)) { CUR.done = true; try { accent(depth()); } catch (e) { fail('acc', e); } } }
    else if (k && !M.k.acc) CUR.done = true;
  }
  // ---- near: EPX 2x copies, keyed by the source array, rebuilt if the source changed (fndC6 recolour, accent)
  const HI = { m: new WeakMap(), cur: null };
  function sig(a) { let h = 0; for (let i = 0; i < 4096; i += 97) h = (Math.imul(h, 31) + a[i]) | 0; return h; }
  // 4x texel dither (as the old software renderers did): every 4x4 sub-texel takes the nearest texel after a fixed Bayer offset of up to
  // half a texel, so texel edges break into a fine ordered dither of the two neighbouring texels. Only colours already in the texture.
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function epx(a) {
    const o = new Uint32Array(256 * 256);
    for (let Y = 0; Y < 256; Y++) for (let X = 0; X < 256; X++) {
      const bx = BY[(Y & 3) * 4 + (X & 3)], byy = BY[(X & 3) * 4 + ((Y + 2) & 3)];
      const u = (X + 0.5) / 4 + ((bx + 0.5) / 16 - 0.5) * 0.9, v = (Y + 0.5) / 4 + ((byy + 0.5) / 16 - 0.5) * 0.9;
      const tx = Math.floor(u) & 63, ty = Math.floor(v) & 63;
      o[Y * 256 + X] = a[ty * 64 + tx];
    }
    return o;
  }
  function hiOf(base) {
    const a = base.d; if (!a || a.length !== 4096) return null;
    let e = HI.m.get(a); const s = sig(a);
    if (!e || e.s !== s) { e = { s, hi: epx(a) }; HI.m.set(a, e); cnt('epx'); }
    return e.hi;
  }
  const stoneSet = new WeakMap();
  const isStone = b => { let r = stoneSet.get(b); if (r === undefined) { r = STONE.test(nameOf(b)); stoneSet.set(b, r); } return r; };
  let nP = 0;
  const hook = () => {
    if (typeof renderWorld !== 'function' || typeof drawFace !== 'function' || typeof Engine === 'undefined') { if (++nP < 600) setTimeout(hook, 100); return; }
    const _rw = renderWorld;
    renderWorld = function () { try { tick(); } catch (e) { fail('tick', e); } return _rw.apply(this, arguments); };
    for (const k of Object.keys(_rw)) try { renderWorld[k] = _rw[k]; } catch (e) { }
    if (M.k.near) {
      const _df = drawFace;
      drawFace = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb = -99, zt = 99) {
        if (!M.k.near || d >= 2 || !CUR.key || !def || !def.base) return _df.apply(this, arguments);
        const base = def.base;
        if (base.w !== 64 || (base.h && base.h !== 64) || !isStone(base) || (key >= 0 && WDEC.get(key))) return _df.apply(this, arguments);
        let hi; try { hi = hiOf(base); } catch (e) { fail('epx', e); hi = null; } if (!hi) return _df.apply(this, arguments);
        // same as engine drawFace for a 64x64 wall without blood decal (tall art drawn exactly as before), sampling the 2x copy
        lightAt(hx, hy, _l);
        const sideK = side === 0 ? 1.0 : 0.86;
        let hk = d * HZR; if (hk > HZM) hk = HZM; const ik = 1 - hk;
        const lr = _l[0] * sideK * ik, lg = _l[1] * sideK * ik, lb = _l[2] * sideK * ik, ar = HZ[0] * hk, ag = HZ[1] * hk, ab = HZ[2] * hk;
        const tu = (u * 256) | 0, tall = def.tall;
        let tallU = 0;
        if (tall) { let uu = u; if (tall.span) uu = ((side === 0 ? 0 : (wint - tall.x0)) + u) / tall.span; tallU = Math.max(0, Math.min(tall.t.w - 1, (uu * tall.t.w) | 0)); }
        const hdfix54 = M54F && RK > 1 && !!(window.M20M && M20M.hdfix);
        for (let r = r0; r < r1; r++) {
          const zz = eye + (hor - (r + 0.5)) * d / EP;
          let p;
          if (tall && zz >= tall.z0 && (zz < tall.z1 || tall.rep)) { let tf = (tall.z1 - zz) / (tall.z1 - tall.z0); if (tf < 0) tf -= Math.floor(tf); const tv = Math.min(tall.t.h - 1, (tf * tall.t.h) | 0); p = tall.t.d[tv * tall.t.w + tallU]; }
          else { const fz = zz - Math.floor(zz); const tv = ((1 - fz) * 255.99) | 0; p = hi[tv * 256 + tu]; }
          let ao = 1; const hz = zz - zb; if (hz < 0.5) ao = 0.58 + 0.42 * (hz < 0 ? 0 : hz * 2);
          const tz = zt - zz; if (zt < 50 && tz < 0.35) ao *= 0.8 + 0.2 * (tz / 0.35);
          if (ao < 1) { let rr = r, cc = col; if (M54F ? hdfix54 : (window.M20M && M20M.hdfix && typeof RK === 'number' && RK > 1)) { rr = (r / RK) | 0; cc = (col / RK) | 0; } const da = ((rr + cc) & 1) ? 0.03 : 0; ao += da; shadeK(r * EW + col, p, d, lr * ao, lg * ao, lb * ao, ar, ag, ab, ik); }
          else if (INL && (p >>> 24) !== 250) {
            let R = (p & 255) * lr + ar, G_ = ((p >> 8) & 255) * lg + ag, B = ((p >> 16) & 255) * lb + ab;
            if (R > 255) R = 255; if (G_ > 255) G_ = 255; if (B > 255) B = 255;
            const ix = r * EW + col; PIX[ix] = 0xff000000 | (B << 16) | (G_ << 8) | R; ZB[ix] = d;
          }
          else shadeK(r * EW + col, p, d, lr, lg, lb, ar, ag, ab, ik);
        }
        cnt('nearCol');
      };
      for (const k of Object.keys(_df)) try { drawFace[k] = _df[k]; } catch (e) { }
    }
    M.hooked = 1;
  };
  setTimeout(hook, 350);   // wraps renderWorld outside fndC6 (runs first: undoes accents before fndC6 restores)
})();
