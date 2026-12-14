// ===== fndD6 (fndS6 round, owner pt718u "do em all", proposal D): HD speed pass.
//   ?fndD6=0      master off = fndS5b exactly (also ?fndS6=0)
//   ?fndD6vm=0    HD hands/weapon composite the old way (copy world -> read pixels twice -> diff -> write back)
// HD hands + weapon layer: drawn straight onto a clear 480x270 layer and scaled up over the HD world. The old path copied the
// whole world into that layer, read it back twice from the canvas and diffed it per pixel to find the hand pixels: 5-7 ms a frame.
// Same art, same weapon glow; only the soft edge of an additive glow now sits over the HD world instead of a 480 copy of it.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndD6') || z('fndS6');
  const M = window.FNDD6 = { v: 'fndD6a', on: !off, k: {}, n: {}, err: [] };
  for (const k of ['vm']) M.k[k] = !off && !z('fndD6' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
  let T = null;
  function vm(cam, rdt) {
    if (!T || T.c.width !== W || T.c.height !== H) { const c = document.createElement('canvas'); c.width = W; c.height = H; T = { c, x: c.getContext('2d') }; }
    const x = T.x;
    ctxLow.setTransform(1, 0, 0, 1, 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, W, H);
    drawViewModel(x, cam); drawVMP(x, rdt);
    x.setTransform(1, 0, 0, 1, 0, 0);
    ctxLow.imageSmoothingEnabled = false; ctxLow.globalAlpha = 1; ctxLow.globalCompositeOperation = 'source-over';
    ctxLow.drawImage(T.c, 0, 0, EW, EH);
    ctxLow.setTransform(RK, 0, 0, RK, 0, 0);
  }
  if (M.k.vm) poll(() => {
    if (typeof drawVMHD !== 'function' || typeof drawViewModel !== 'function' || typeof drawVMP !== 'function') return false;
    if (window.M35 && M35.on && M35.k && M35.k.vmhd && !M35.vmhdOld) return false;   // after m35's own swap
    const cur = drawVMHD, fid = /M29\.fid\+\+|M\.fid\+\+/.test(String(cur));
    drawVMHD = function (cam, rdt) {
      if (!(RK > 1) || typeof ctxLow === 'undefined' || !ctxLow) return cur.apply(this, arguments);
      try { if (fid && window.M29 && typeof M29.fid === 'number') M29.fid++; if (window.M35 && M35.n) M35.n.vmhd = (M35.n.vmhd || 0) + 1; vm(cam, rdt); cnt('vm'); }
      catch (e) { fail('vm', e); return cur.apply(this, arguments); }
    };
    for (const k of Object.keys(cur)) try { drawVMHD[k] = cur[k]; } catch (e) { }
    M.vmOld = cur; return true;
  }, 900);
})();
