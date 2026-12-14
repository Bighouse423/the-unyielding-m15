// ===== fndA6 (fndS6 round, owner pt718u "do em all", proposal A): close bosses and big foes read as a shape, not a red/orange mass.
//   ?fndA6=0       master off = fndS5b exactly (also ?fndS6=0)
//   ?fndA6line=0   no dark outline (only the body lift)
//   ?fndA6lift=0   no body lift (only the outline)
//   ?fndA6near=0   a boss in your face keeps growing past the screen (old look)
//   near: a boss right on top of you stops growing once it is about one screen tall (foes already had this, fndL/fndQ), so you see
//   its shape instead of a wall of magnified texels. Drawing only: its position, reach and hitbox are untouched.
// For a boss (up to 9 tiles) or a big foe (2 of the 3: tall, wide, heavy; up to 5 tiles), after it is drawn:
//   - outline: the background pixels touching its silhouette (top and sides, not under the feet) go to 36% (2px in HD), outer silhouette only. With
//     fndR4's band on top that is a near-black edge, so the silhouette separates from red floors, lava and blood.
//   - lift: its own pixels get a slight value lift and the hottest reds/oranges lose up to ~38% saturation (same hue), so armour,
//     bone and muscle detail stop melting into one red block. Only the foe's own pixels; walls, floor, HUD and weapons untouched.
// An approved exception (owner) to the fndG3 no-FX world rule: subtle, value only, no glow, no new colour.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndA6') || z('fndS6');
  const M = window.FNDA6 = { v: 'fndA6a', on: !off, k: {}, n: {}, err: [], tm: { ms: 0, f: 0 }, K: 0.36, LIFT: 0.06, DES: 0.38 };
  for (const k of ['line', 'lift', 'near']) M.k[k] = !off && !z('fndA6' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), ms: M.tm.f ? +(M.tm.ms / M.tm.f).toFixed(3) : 0 });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
  const REC = []; let NR = 0, ST = null, TAG = 1;
  function big(s) { const a = (s.h || 0) >= 1.65, b = (s.w || 0) >= 1.45, c = (s.w || 0) * (s.h || 0) >= 2.2; return (a + b + c) >= 2; }
  if (M.k.near) poll(() => {
    if (typeof sprNearD !== 'function' || typeof EP === 'undefined') return false;
    if (window.FNDQ && FNDQ.on && FNDQ.k && FNDQ.k.near && !drawSprite._fndQ && (M._n = (M._n || 0) + 1) < 60) return false;
    const _nd = sprNearD;
    window.sprNearD = sprNearD = function (s, depth) {
      const d = _nd.apply(this, arguments);
      try { if (M.k.near && s && s.entB && s.ent) { const dm = (s.h || 1) * EP / (1.05 * EH); if (dm > d) { M.nearHit = 1; return dm; } } } catch (e) { fail('near', e); }
      return d;
    };
    for (const k of Object.keys(_nd)) try { sprNearD[k] = _nd[k]; } catch (e) { }
    return true;
  }, 2500);
  poll(() => {
    if (typeof drawSprite !== 'function' || typeof EP === 'undefined') return false;
    if (window.FNDQ && FNDQ.on && FNDQ.k && FNDQ.k.near && !drawSprite._fndQ && (M._w = (M._w || 0) + 1) < 60) return false;   // go over fndQ's near layer
    const _ds = drawSprite;
    window.drawSprite = drawSprite = function (cam, s) {
      const r = _ds.apply(this, arguments);
      try {
        if (s && s.ent && !s.add && NR < 3 && (G.state === 'play' || G.state === 'dead')) {
          const boss = !!s.entB; if (!boss && !big(s)) return r;
          const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), rx = s.x - cam.x, ry = s.y - cam.y, depth = rx * dx + ry * dy;
          if (depth < 0.15 || depth > (boss ? 9 : 5)) return r;
          const sc = EP / sprNearD(s, depth), lat = -rx * dy + ry * dx, cx = EW / 2 + lat * sc, hor = EH / 2 + cam.pitch;
          const hw = (s.w || 1) * sc * (0.5 + Math.abs(s.skew || 0) + Math.abs(s.wave || 0) + Math.abs(s.legs || 0) + Math.abs(s.lean || 0) * 0.5) + 6;
          const yTop = hor - ((s.z || 0) + (s.h || 1) - cam.eye) * sc;
          let q = REC[NR]; if (!q) q = REC[NR] = new Float64Array(6);
          q[0] = Math.max(3, Math.floor(cx - hw)); q[2] = Math.min(EW - 4, Math.ceil(cx + hw));
          q[1] = Math.max(3, Math.floor(yTop - 6)); q[3] = Math.min(EH - 4, Math.ceil(yTop + (s.h || 1) * sc + 2));
          q[4] = Math.fround(depth); q[5] = boss ? 1 : 0;
          if (q[2] > q[0] && q[3] > q[1]) { NR++; cnt(boss ? 'boss' : 'big'); }
        }
      } catch (e) { fail('rec', e); }
      return r;
    };
    for (const k of Object.keys(_ds)) try { drawSprite[k] = _ds[k]; } catch (e) { }
    drawSprite._fndA6 = 1; return true;
  }, 2600);
  function dk(P32, j, K) { const p = P32[j]; P32[j] = (p & 0xff000000) | ((((p >> 16) & 255) * K | 0) << 16) | ((((p >> 8) & 255) * K | 0) << 8) | (((p & 255) * K) | 0); }
  // outline = the OUTER silhouette only (first/last body pixel of each row, top body pixel of each column): no speckle in leg gaps
  function pass() {
    const P32 = PIX, Z = ZB, w = EW, n = P32.length, hd = (typeof RK === 'number' && RK > 1), K = M.K, LI = M.LIFT, DE = M.DES, line = M.k.line, lift = M.k.lift, th = hd ? 2 : 1;
    if (!ST || ST.length !== n) ST = new Int32Array(n);
    if (++TAG > 2e9) { TAG = 1; ST.fill(0); }
    const tg = TAG;
    for (let k = 0; k < NR; k++) {
      const q = REC[k], fd = q[4], x0 = q[0], y0 = q[1], x1 = q[2], y1 = q[3], far = fd * 1.08 + 0.12;
      if (!M.top || M.top.length < w) M.top = new Int32Array(w * 2);
      const top = M.top; for (let x = x0; x < x1; x++) top[x] = -1;
      for (let y = y0; y < y1; y++) {
        let i = y * w + x0, xl = -1, xr = -1;
        for (let x = x0; x < x1; x++, i++) {
          if (Z[i] !== fd) continue;
          if (xl < 0) xl = x; xr = x; if (top[x] < 0) top[x] = y;
          if (!lift || ST[i] === tg) continue;
          ST[i] = tg;
          const p = P32[i]; let r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255;
          if (r > 60 && r > g * 1.15 && r > b * 1.3) { const l = r * 0.3 + g * 0.59 + b * 0.11, d = DE * Math.min(1, (r - g) / 120); r += (l - r) * d; g += (l - g) * d; b += (l - b) * d; }
          r += (255 - r) * LI; g += (255 - g) * LI; b += (255 - b) * LI;
          P32[i] = (p & 0xff000000) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
        }
        if (line && xl >= 0) {
          const rb = y * w;
          for (let t = 1; t <= th; t++) {
            const a = rb + xl - t, c = rb + xr + t;
            if (xl - t >= 0 && Z[a] > far && ST[a] !== tg) { ST[a] = tg; dk(P32, a, K); }
            if (xr + t < w && Z[c] > far && ST[c] !== tg) { ST[c] = tg; dk(P32, c, K); }
          }
        }
      }
      if (line) for (let x = x0; x < x1; x++) {
        const yt = top[x]; if (yt < 0) continue;
        for (let t = 1; t <= th; t++) { const yy = yt - t; if (yy < 0) break; const a = yy * w + x; if (Z[a] > far && ST[a] !== tg) { ST[a] = tg; dk(P32, a, K); } }
      }
    }
  }
  M.pass = pass;
  poll(() => {
    if (typeof postFX !== 'function' || typeof PIX === 'undefined' || !PIX) return false;
    if (window.FNDR4 && FNDR4.on && !(String(postFX).indexOf('pass()') >= 0) && (M._p = (M._p || 0) + 1) < 60) return false;   // over fndR4's wrapper
    const _pf = postFX;
    const wpf = function () {
      try { if (NR && (G.state === 'play' || G.state === 'dead')) { const t0 = performance.now(); pass(); M.tm.ms += performance.now() - t0; M.tm.f++; } } catch (e) { fail('pass', e); }
      NR = 0;
      return _pf.apply(this, arguments);
    };
    for (const k of Object.keys(_pf)) try { wpf[k] = _pf[k]; } catch (e) { }
    postFX = wpf; return true;
  }, 1200);
  // a frame where postFX does not run (FX off) must not carry stale records
  poll(() => { if (typeof collectSprites !== 'function') return false; const _c = collectSprites; const w = function () { NR = 0; return _c.apply(this, arguments); }; for (const k of Object.keys(_c)) try { w[k] = _c[k]; } catch (e) { } collectSprites = w; return true; }, 1300);
})();
