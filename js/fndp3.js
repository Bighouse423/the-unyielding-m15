// ===== fndP3: performance (round 3, owner pt704u). Exact-output speedups only: no look, timing, RNG or gameplay change.
// ?fndP3=0 = fndN3 exactly. Parts: ?fndP3mask=0 (sprite blood-mask builder, same floats, only visits pixels each blob can touch)
(function () {
  const Q = location.search, off = /[?&]fndP3=0(&|$)/.test(Q), fl = n => !off && !new RegExp('[?&]fndP3' + n + '=0(&|$)').test(Q);
  const M = window.FNDP3 = { on: !off, k: { mask: fl('mask') }, n: {}, err: [], v: 'fndP3a' };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  const cp = (a, b) => { for (const p in a) if (!(p in b)) try { b[p] = a[p]; } catch (e) { } };
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err, v: M.v });
  if (off) return;
  // ---------- 1. blood mask: identical output, bounded per blob ----------
  // Original: for every pixel, for every one of 46 blobs, v = min(v, b3*.85 + dd*.4) where dd < 1. dd < 1 needs |dx| < 1 and |dy| < 1,
  // so a blob only touches x in (bx-r, bx+r), y in (by-1.6r, by+1.6r). Same expressions, same order of min -> same floats.
  function fastMask(name) {
    if (Engine.masks[name]) return Engine.masks[name];
    const t = Engine.tex[name]; const w = t.w, h = t.h;
    const m = new Float32Array(w * h), V = new Float64Array(w * h).fill(1);
    let seed = 0; for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const blobs = []; for (let i = 0; i < 46; i++) blobs.push([rnd() * w, rnd() * h * 0.95, 2 + rnd() * w * 0.16, rnd()]);
    for (const b of blobs) {
      const r = b[2], ry = b[2] * 1.6;
      const x0 = Math.max(0, Math.floor(b[0] - r) - 1), x1 = Math.min(w - 1, Math.ceil(b[0] + r) + 1);
      const y0 = Math.max(0, Math.floor(b[1] - ry) - 1), y1 = Math.min(h - 1, Math.ceil(b[1] + ry) + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - b[0]) / b[2], dy = (y - b[1]) / (b[2] * 1.6);
        const dd = dx * dx + dy * dy;
        if (dd < 1) { const i = y * w + x; V[i] = Math.min(V[i], b[3] * 0.85 + dd * 0.4); }
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = V[y * w + x] + ((x * 7 + y * 3) % 5) * 0.01;
    Engine.masks[name] = m; cnt('mask');
    return m;
  }
  if (M.k.mask && typeof bloodMaskFor === 'function') {
    try { const _o = bloodMaskFor; M._origMask = _o; bloodMaskFor = function (name) { try { return fastMask(name); } catch (e) { fail('mask', e); return _o(name); } }; cp(_o, bloodMaskFor); }
    catch (e) { fail('maskHook', e); }
  }
  M.fastMask = fastMask;
})();
