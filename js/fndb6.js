// ===== fndB6 (fndS6 round, owner pt718u "do em all", proposal B): floor arrivals.
//   ?fndB6=0       master off = fndS5b exactly (also ?fndS6=0)
//   ?fndB6light=0  upper/lower floors keep their old (darker) arrival light
//   ?fndB6title=0  the floor title shares the screen with the shrine / exit prompts again
// light: when you step onto an upper/lower floor its lightmap is rebuilt once with a warm lantern-like light where you arrive
//        (radius 7.5) and 15% more ambient, so the first room reads instead of opening on near-black. Same floor, same lights;
//        the floor's own light list, layout, foes and RNG are untouched (the stage map is never touched at all).
// title: while the floor's name card is up (about 3 s) it is the only text in the middle: the OATH SHRINE panel and the
//        BACK TO THE STAGE prompt wait until it fades, and so do their stand-still timers (nothing can be sworn or left unseen).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndB6') || z('fndS6');
  const M = window.FNDB6 = { v: 'fndB6a', on: !off, k: {}, n: {}, err: [] };
  for (const k of ['light', 'title']) M.k[k] = !off && !z('fndB6' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), guard: guard() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
  let card = null;   // the bigText object FL.enter put up
  function guard() {
    try { const FL = window.M20 && M20.FL; const b = G.bigText; return !!(M.k.title && FL && FL.cur && card && b === card && b.t < (b.dur || 3) - 0.25); } catch (e) { return false; }
  }
  M.guard = guard;
  poll(() => {
    if (!window.M20 || !M20.FL || typeof M20.FL.enter !== 'function' || typeof buildLightmap !== 'function') return false;
    const FL = M20.FL, _en = FL.enter;
    FL.enter = function (id) {
      const r = _en.apply(this, arguments);
      try {
        if (r && FL.cur && FL.cur !== 'bcrypt') {
          card = G.bigText || null;
          if (M.k.light && LEVEL && LEVEL.start && Array.isArray(LEVEL.lights)) {
            const def = FL.defs[FL.cur] || {}, L = LEVEL.m20 || {}, a0 = def.amb || L.amb || [0.32, 0.34, 0.4];
            const lights = LEVEL.lights.concat([{ x: LEVEL.start.x, y: LEVEL.start.y, r: 7.5, i: 0.85, c: [1.0, 0.85, 0.62] }]);
            const _mr = Math.random; Math.random = (window.M20 && M20.rng) ? M20.rng(((LEVEL.start.x * 73856093) ^ (LEVEL.start.y * 19349663)) | 0) : _mr;   // flicker phases from a local stream: the game's own random stream is not touched
            try { buildLightmap(lights, a0.map(v => Math.min(1, v * 1.15))); } finally { Math.random = _mr; }
            cnt('light');
          }
        }
      } catch (e) { fail('enter', e); }
      return r;
    };
    for (const k of Object.keys(_en)) try { FL.enter[k] = _en[k]; } catch (e) { }
    return true;
  }, 1500);
  if (M.k.title) {
    poll(() => {
      if (!window.M21X || typeof M21X.panelFit !== 'function') return false;
      const _pf = M21X.panelFit;
      M21X.panelFit = function () { if (guard()) { cnt('panelHeld'); return; } return _pf.apply(this, arguments); };
      return true;
    }, 1600);
    poll(() => {
      if (!window.M64I || typeof M64I.floorY !== 'function') return false;
      const _fy = M64I.floorY;
      M64I.floorY = function () { if (guard()) { cnt('promptHeld'); return -400; } return _fy.apply(this, arguments); };
      return true;
    }, 1600);
    poll(() => {
      if (typeof frameInner !== 'function' || !window.M20 || !M20.FL) return false;
      const _fi = frameInner;
      frameInner = function () {
        try { if (guard()) { if (M20.OATH) M20.OATH.hold = 0; M20.FL.hold = 0; } } catch (e) { fail('hold', e); }
        return _fi.apply(this, arguments);
      };
      for (const k of Object.keys(_fi)) try { frameInner[k] = _fi[k]; } catch (e) { }
      return true;
    }, 1700);
  }
})();
