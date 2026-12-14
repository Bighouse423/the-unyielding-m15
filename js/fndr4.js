// ===== fndR4 (fndF4 build, owner t709u): close-up foes and bosses read better against busy walls and floors.
//   ?fndR4=0  master off = the fndG3 build exactly (also ?fndF4=0)
// Value separation, not glow: the background pixels that touch the silhouette of a close foe (under 5 tiles) or a boss
// (any distance up to 14 tiles) are darkened to 62% in a 1px (2px HD) band on the top and sides (not under the feet).
// m60's light inner rim then sits inside a dark outer edge, so the shape reads at a glance without changing its colours.
// Max 8 sprites a frame, HD works on the 2x grid like m60. Weapons/hands, menus, HUD, walls and the art style are untouched;
// no new glow anywhere (the glow stays on the Baron's weapons only).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndR4') || z('fndF4');
  const M = window.FNDR4 = { v: 'fndR4a', on: !off, n: {}, err: [], tm: { ms: 0, f: 0 }, K: 0.62 };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), ms: M.tm.f ? +(M.tm.ms / M.tm.f).toFixed(3) : 0 });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const R = []; let NR = 0; let ST = null, TAG = 1;
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  poll(() => {
    if (typeof collectSprites !== 'function') return false;
    const _cs = collectSprites;
    const w = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        NR = 0; if (G.state !== 'play' || !S) return S;
        const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), rk = (typeof RK === 'number' ? RK : 1), ep = (typeof EP === 'number' ? EP : PROJ * rk);
        const hor = EH / 2 + cam.pitch * rk;
        for (let i = 0; i < S.length && NR < 8; i++) {
          const s = S[i]; if (!s || !s.ent || s.add) continue;
          const rx = s.x - cam.x, ry = s.y - cam.y, d = rx * dx + ry * dy;
          if (d < 0.3 || d > (s.entB ? 14 : 5)) continue;
          const dd = Math.max(d, 0.6), lat = -rx * dy + ry * dx, sc = ep / dd, cx = EW / 2 + lat * sc, hw = (s.w || 1) * 0.5 * sc * 1.3 + 4;
          const y0 = hor - ((s.z || 0) + (s.h || 1) * 1.1 - cam.eye) * sc - 4, y1 = hor - ((s.z || 0) - cam.eye) * sc + 2;
          let r = R[NR]; if (!r) r = R[NR] = new Float64Array(6);
          r[0] = Math.max(3, Math.floor(cx - hw)); r[1] = Math.max(3, Math.floor(y0)); r[2] = Math.min(EW - 4, Math.ceil(cx + hw)); r[3] = Math.min(EH - 4, Math.ceil(y1));
          r[4] = d - 0.9; r[5] = Math.max(d, 1.7) + 0.7;
          if (r[2] > r[0] && r[3] > r[1]) NR++;
        }
        if (NR) cnt('frames');
      } catch (e) { fail('rects', e); NR = 0; }
      return S;
    };
    for (const k of Object.keys(_cs)) try { w[k] = _cs[k]; } catch (e) { }
    collectSprites = w; return true;
  });
  function dark(P32, j, k) { const q = P32[j]; P32[j] = (q & 0xff000000) | ((((q >> 16) & 255) * k | 0) << 16) | ((((q >> 8) & 255) * k | 0) << 8) | (((q & 255) * k) | 0); }
  function pass() {
    const P32 = PIX, Z = ZB, w = EW, n = P32.length, hd = (typeof RK === 'number' && RK > 1), s = hd ? 2 : 1, ws = w * s, K = M.K;
    if (!ST || ST.length !== n) ST = new Int32Array(n);
    if (++TAG > 2e9) { TAG = 1; ST.fill(0); }
    const tg = TAG, F9 = !!(window.FNDP9 && FNDP9.pf);
    for (let k = 0; k < NR; k++) {
      const r = R[k], dn = r[4], dm = r[5];
      const x0 = hd ? (r[0] + 2) & ~1 : r[0], y0 = hd ? (r[1] + 2) & ~1 : r[1], x1 = r[2] - s, y1 = r[3] - s;
      for (let y = y0; y < y1; y += s) {
        let i = y * w + x0;
        for (let x = x0; x < x1; x += s, i += s) {
          const zc = Z[i]; if (zc > dm || zc < dn) continue;
          const t = zc * 1.3 + 0.15;
          if (F9) {   // fndP9: same three neighbours in the same order, no per-pixel array (pixel-identical)
            let j = i - ws; if (Z[j] > t && ST[j] !== tg) { ST[j] = tg; dark(P32, j, K); if (hd) { dark(P32, j + 1, K); dark(P32, j + w, K); dark(P32, j + w + 1, K); } }
            j = i - s; if (Z[j] > t && ST[j] !== tg) { ST[j] = tg; dark(P32, j, K); if (hd) { dark(P32, j + 1, K); dark(P32, j + w, K); dark(P32, j + w + 1, K); } }
            j = i + s; if (Z[j] > t && ST[j] !== tg) { ST[j] = tg; dark(P32, j, K); if (hd) { dark(P32, j + 1, K); dark(P32, j + w, K); dark(P32, j + w + 1, K); } }
            continue;
          }
          for (const j of [i - ws, i - s, i + s]) {
            if (Z[j] <= t || ST[j] === tg) continue;
            ST[j] = tg; dark(P32, j, K);
            if (hd) { dark(P32, j + 1, K); dark(P32, j + w, K); dark(P32, j + w + 1, K); }
          }
        }
      }
    }
  }
  M.pass = pass;
  poll(() => {
    if (typeof postFX !== 'function' || typeof PIX === 'undefined' || !PIX || !postFX._m60) return false;
    const _pf = postFX;
    const w = function () {
      try {
        if (NR && (G.state === 'play' || G.state === 'dead')) { const t0 = performance.now(); pass(); M.tm.ms += performance.now() - t0; M.tm.f++; }
      } catch (e) { fail('pass', e); NR = 0; }
      return _pf.apply(this, arguments);
    };
    for (const k of Object.keys(_pf)) try { w[k] = _pf[k]; } catch (e) { }
    postFX = w; return true;
  }, 600);
})();
