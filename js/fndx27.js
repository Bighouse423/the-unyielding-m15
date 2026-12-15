// fndS27 (fndX27a): polish + debug pass. Image only: no gameplay, AI, timing or hitbox change.
//   pre  pre-bake at level load: right after newRun()/nextStage() build the level (screen is black, G.fade = 1) the rig / boss-rig / walk-cycle
//        bakes for every type on the level run back to back (budget 2500 ms) instead of being sliced into the first seconds of play,
//        so the first-sight hitch is gone. Anything left over keeps its normal slicing.
//   gap  closes 1-2 px seams at the rig joints (transparent pixels with opaque pixels on both sides, filled with a slightly darker copy)
//        on every rig / boss-rig / walk frame, once per frame texture.
//   rig  (in fndr21.js) azombie rigged legs, imp arms separate from the torso.
// Switches: ?fndS27=0 (exactly fndS26a), ?fndX27pre=0, ?fndX27gap=0, ?fndX27rig=0.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS27');
  const M = window.FNDX27 = { v: 'fndX27a', on: !off, pre: !off && !z('fndX27pre'), gap: !off && !z('fndX27gap'), rig: !off && !z('fndX27rig'), n: {}, err: [], pre_ms: [], gapTex: 0, gapPx: 0 };
  M.st = () => ({ v: M.v, on: M.on, pre: M.pre, gap: M.gap, rig: M.rig, n: Object.assign({}, M.n), err: M.err.slice(), pre_ms: M.pre_ms.slice(-12), gapTex: M.gapTex, gapPx: M.gapPx });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };

  // ---- joint seams ----
  const DONE = new Set();
  function close(t) {
    const W = t.w, H = t.h, d = t.d, o = new Uint32Array(d); let n = 0;
    const op = i => (d[i] >>> 24) > 40;
    const dark = v => { const r = (v & 255) * 0.8, g = ((v >>> 8) & 255) * 0.8, b = ((v >>> 16) & 255) * 0.8; return ((v >>> 24) << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0; };
    for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) {
      const i = y * W + x; if (op(i)) continue;
      let src = -1;
      if (op(i - 1) && op(i + 1)) src = i - 1;
      else if (op(i - W) && op(i + W)) src = i - W;
      else if (op(i - 1) && !op(i + 1) && op(i + 2)) src = i - 1;
      else if (op(i - W) && !op(i + W) && op(i + 2 * W)) src = i - W;
      if (src >= 0) { o[i] = dark(d[src]); n++; }
    }
    if (n) d.set(o);
    return n;
  }
  function gapPass(budget) {
    if (!M.gap || typeof Engine === 'undefined' || !Engine.tex) return;
    const t0 = performance.now();
    for (const k in Engine.tex) {
      if (DONE.has(k) || (k.indexOf('@r21') < 0 && k.indexOf('@r24') < 0)) continue;
      const t = Engine.tex[k]; if (!t || !t.d || !t.w) continue;
      DONE.add(k);
      try { M.gapPx += close(t); M.gapTex++; } catch (e) { fail('gap', e); }
      if (performance.now() - t0 > budget) break;
    }
  }
  // ---- pre-bake ----
  let START = 0;
  function missing(types, A21, A24, AW) { let m = 0;
    for (const t of types) { const d = EDEF[t]; if (!d || !d.spr) continue;
      if (d.boss) { if (A24 && A24.RIG[t] && !(A24.JOBS[t] && A24.JOBS[t].done)) m++; }
      else if (A21 && A21.autoWant && !A21.RIG[t] && !A21.FR[d.spr] && !FNDR21.auto.skip[t]) m++;
      if (AW && AW.want && !z('fndW25_' + t)) { if (!(AW.JOB[t] && AW.JOB[t].done) && !(d.boss && A24 && A24.JOBS[t] && A24.JOBS[t].dead)) m++; } }   // walk cycle not baked yet (its rig may still be pending)
    return m; }
  function drain(budget, late) { if (!late) START = performance.now();
    if (typeof G === 'undefined' || !G.enemies || typeof EDEF === 'undefined' || typeof Engine === 'undefined' || !Engine.tex) return;
    const t0 = performance.now(), left = () => performance.now() - t0 < budget;
    const types = new Set(); for (const e of G.enemies) if (e && e.type && EDEF[e.type]) types.add(e.type);
    if (G.boss && G.boss.type) types.add(G.boss.type);
    const A21 = window.FNDR21 && FNDR21.on !== false && FNDR21.api, A24 = window.FNDR24 && FNDR24.on !== false && FNDR24.api, AW = window.FNDW25 && FNDW25.on && FNDW25.api;
    try { if (A21 && A21.autoWant) { for (const t of types) if (!EDEF[t].boss) A21.autoWant(t); while (A21.autoQ.length && left()) { A21.autoStep(); cnt('autoSync'); } } } catch (e) { fail('r21', e); }
    try { if (A24 && A24.want) { for (const t of types) if (EDEF[t].boss) A24.want(t); while (A24.Q_.length && left()) A24.step(); } } catch (e) { fail('r24', e); }
    // fndS27 fix: fndW25 skips its gait bakes until its wrapper is installed (~9-10 s after load), so the nextStage/newRun pre-bake waits for it
    // (a timer started from inside the black fade; each poll costs nothing) instead of leaving the walk bakes to the first seconds of play.
    try { const xw = !!(window.FNDW25 && (!FNDW25.on || AW));   // installed, or switched off
      if (AW && AW.want) { for (const t of types) AW.want(t); while (AW.Q_.length && left()) AW.step(); }
      else if (!xw && performance.now() - t0 < 20000) { cnt('preWait'); setTimeout(() => { try { drain(budget, true); } catch (e) { fail('drain2', e); } }, 120); }
    } catch (e) { fail('w25', e); }
    // new auto-rig types are only baked by fndR21's own queue after its ~7 s install, and boss rigs land in slices, so keep retrying
    // (cheap polls) while frames are still missing, for up to 30 s after the stage start; each bake is the same code, just earlier.
    try { const miss = missing(types, A21, A24, AW); M.miss = miss; if (miss && performance.now() - START < 30000) { cnt('preRetry'); setTimeout(() => { try { drain(Math.min(budget, 400), true); } catch (e) { fail('drain3', e); } }, 150); } } catch (e) { fail('retry', e); }
    gapPass(Math.max(20, budget - (performance.now() - t0)));
    M.pre_ms.push(Math.round(performance.now() - t0)); cnt('pre');
  }
  function wrap(name) {
    const f = window[name]; if (typeof f !== 'function' || String(f).indexOf('drain(') >= 0) return false;   // fndS27 fix: later slices copy _fndX27 onto their own wrappers, so detect ours by its source
    const w = function () { const r = f.apply(this, arguments); try { if (M.pre) { if (name === 'leaveHubForRun' && window.FNDX && FNDX.k && FNDX.k.fade && (G.fade || 0) < 0.95) setTimeout(() => { try { drain(2500); } catch (e) { fail('drain4', e); } }, 0); else drain(2500); } } catch (e) { fail('drain', e); } return r; };
    for (const k in f) try { w[k] = f[k]; } catch (e) { }
    w._fndX27 = 1; window[name] = w; return true;
  }
  const inst = () => { const a = wrap('nextStage'), b = wrap('newRun'), c = wrap('leaveHubForRun'); return a || b || c; };
  inst(); setTimeout(inst, 9600); setInterval(inst, 500);   // fndS27: other slices re-wrap newRun later (hub path), so keep our wrapper outermost   // again after the late installers, in case one replaced the functions
  setInterval(() => { try { gapPass(3); } catch (e) { fail('gapTick', e); } }, 500);
})();
