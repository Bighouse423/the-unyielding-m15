// ===== fndQ (slice 10, readability + smoothness, owner t652u "do it all"): draw / HUD / transition only.
//   ?fndQ=0       master off = the fndP pin (638ce970): nothing below runs
//   ?fndQnear=0   non-boss foes in your face never stand taller than the view and never draw a texel bigger than 2.2 px (480x270 grid;
//                 4.4 px on a 960x540 screen); their purple rim light fades a further 50% when close (wind-up rim untouched). Draw only.
//   ?fndQtext=0   at most 2 stacked HUD texts: newer toasts and the FEAT card wait while 2 of toast / big text / FEAT card are up;
//                 repeated floating words merge after they are made ('EXECUTED x2', '+24 HP'; same RNG calls); a toast body that
//                 would be cut with '..' gets a third line; the 'HOLD UNTIL FULL: THROW' hint hides for 0.9 s after a short charge
//                 (the red 'HOLD UNTIL FULL' cue stays).
//   ?fndQfade=0   after a relic pick the screen fades to black (0.2 s, the game's own fade) and the next stage is built only after a
//                 fully black frame, so the 200-350 ms build no longer freezes the relic screen.
//   ?fndQtex=0    m21b texNameOf: cached lookup instead of a scan of every texture (same result).
//   ?fndQdecal=1  (default OFF, no visible gain) stage 6 start room: more damp / moss / blood wall variants (fndJ variant art, hash rule, no game RNG).
// No damage, HP, spawn, AI, timing, RNG, menu or HUD-style change. Bosses (incl. the Vampire Knight) untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndQ');
  const M = window.FNDQ = { on: !off, k: {}, n: {}, err: [], v: 'fndQa', frame: 0 };
  for (const k of ['near', 'text', 'fade', 'tex']) M.k[k] = !off && !z('fndQ' + k);
  M.k.decal = !off && /[?&]fndQdecal=1(&|$)/.test(Q);   // default OFF: the 14-18 variant walls did not read as a visible change at 960x540 (reports/fndQ/shots/fndQ_s6_cmp.jpg)
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };

  // ---------- d. texNameOf cache (read by m21b.js) ----------
  if (M.k.tex) M.texCache = new WeakMap();   // value: name, or the time a miss was seen (misses re-checked after 2 s)

  // ---------- a. near ----------
  M.HF = 1.0; M.BLK = 2.2; M.RIMK = 0.5;
  if (M.k.near) poll(() => {
    if (typeof sprNearD !== 'function' || typeof drawSprite !== 'function' || typeof EP === 'undefined') return false;
    if (window.FNDM && FNDM.on && FNDM.k.near && !drawSprite._fndQ0 && !(window.sprNearD && String(window.sprNearD).indexOf('1.05 * EH') >= 0)) return false;   // outside fndM's near layer
    const _nd = sprNearD;
    window.sprNearD = sprNearD = function (s, depth) {
      const d = _nd.apply(this, arguments);
      try {
        if (s && (s.ent || s.entD) && !s.entB && Engine.tex[s.tex]) {
          const t = Engine.tex[s.tex], svh = s.sub ? (s.sub[3] - s.sub[1]) * t.h : t.h, rk = typeof RK === 'number' ? RK : 1;
          const cap = Math.min(M.HF * EH, M.BLK * rk * svh), dm = s.h * EP / cap;
          if (depth < dm && dm > d) { M.capHit = 1; return dm; }
        }
      } catch (e) { fail('nd', e); }
      return d;
    };
    const _ds = drawSprite;
    window.drawSprite = drawSprite = function (cam, s) {
      if (s && s.ent && !s.entB && !(s.rim > 1.9)) {
        const dep = (s.x - cam.x) * Math.cos(cam.ang) + (s.y - cam.y) * Math.sin(cam.ang);
        if (dep < 3.5) {
          const r0 = s.rim, k = M.RIMK + (1 - M.RIMK) * Math.max(0, Math.min(1, (dep - 1.6) / 1.9));
          s.rim = (r0 === undefined ? (s.lit === false ? 0 : 1) : r0) * k;
          try { return _ds.apply(this, arguments); } finally { s.rim = r0; if (r0 === undefined) delete s.rim; }
        }
      }
      return _ds.apply(this, arguments);
    };
    cp(_ds, drawSprite); drawSprite._fndQ = 1; cnt('nearHook'); return true;
  }, 2500);

  // ---------- b. text ----------
  if (M.k.text) {
    let fz = -9;
    poll(() => {   // hint hide after a short charge
      if (!window.FNDF || typeof FNDF.fizzle !== 'function' || typeof text !== 'function') return false;
      const _f = FNDF.fizzle; FNDF.fizzle = function () { const r = _f.apply(this, arguments); try { if (FNDF.k && FNDF.k.cue) fz = performance.now() / 1000; } catch (e) { } return r; };
      const _t = text;
      window.text = text = function (ctx, str) {
        if ((str === 'HOLD UNTIL FULL: THROW' || str === 'HOLD R2 UNTIL FULL') && performance.now() / 1000 - fz < 0.9) { cnt('hintHide'); return 0; }
        return _t.apply(this, arguments);
      };
      cp(_t, text); return true;
    }, 4500);
    poll(() => {   // toast body: third line instead of '..'
      if (typeof tfLayout !== 'function') return false;
      const _l = tfLayout;
      window.tfLayout = tfLayout = function (str, maxW, sc, maxLines, wrapFirst) {
        const L = _l.apply(this, arguments);
        try {
          if (L && L.trunc && maxLines === 2 && wrapFirst === true && G.toasts && G.toasts.length) {
            const X = window.M20I && M20I.txn;
            if (G.toasts.some(o => o && o.t2 && (o.t2 === str || (X && X(o.t2, 0) === str)))) { const L3 = _l.call(this, str, maxW, sc, 3, true); if (L3 && !L3.trunc) { cnt('line3'); return L3; } }
          }
        } catch (e) { fail('tf', e); }
        return L;
      };
      return true;
    }, 300);
    poll(() => {   // repeated floating words merge (after the original call: same rand() use)
      if (typeof dmgNum !== 'function' || !window.FNDM) return false;
      const _d = dmgNum;
      window.dmgNum = dmgNum = function (x, y, zz, txt) {
        const r = _d.apply(this, arguments);
        try {
          const L = G.dmgNums, n = L && L[L.length - 1]; const s = n && String(n.txt || '');
          if (n && s && isNaN(+s)) {
            const hp = /^\+(\d+) HP$/.exec(s), word = !hp && /^[A-Z][A-Z' !]{2,}$/.test(s);
            if (hp || word) {
              for (let i = L.length - 2; i >= 0; i--) {
                const o = L[i]; if (!o || o.t > 0.45 || o.col !== n.col) continue; const os = String(o.txt || '');
                if (hp) { const m = /^\+(\d+) HP$/.exec(os); if (m) { o.txt = '+' + (+m[1] + +hp[1]) + ' HP'; L.splice(L.length - 1, 1); cnt('mergeHp'); break; } }
                else if (os === s || os.indexOf(s + ' x') === 0) { o._fq = (o._fq || 1) + 1; o.txt = s + ' x' + o._fq; L.splice(L.length - 1, 1); cnt('mergeWord'); break; }
              }
            }
          }
        } catch (e) { fail('dn', e); }
        return r;
      };
      cp(_d, dmgNum); return true;
    }, 6000);
    // <= 2 of: toasts, big text, FEAT card
    const park = []; let arr = null, achHold = 0, achCur = null;
    const live = () => (G.toasts || []).filter(o => o && o.t < o.dur);
    const achOn = () => !!(window.ACH && ACH.cur && ACH.t > 0 && ACH.t < 3.6);
    M.layers = () => { try { return live().length + (G.bigText ? 1 : 0) + (achOn() ? 1 : 0); } catch (e) { return 0; } };
    M.park = park;
    poll(() => {
      if (typeof drawHUD !== 'function' || !drawHUD._fndF) return false;
      const _dh = drawHUD;
      drawHUD = function () {
        M.frame++;
        try {
          if (G.toasts !== arr) { arr = G.toasts; park.length = 0; }
          if (G.state === 'play' && !G.paused && G.toasts) {
            const budget = Math.max(0, 2 - (G.bigText ? 1 : 0) - (achOn() ? 1 : 0));
            let L = live();
            while (L.length > budget) { const o = L[L.length - 1]; const i = G.toasts.indexOf(o); if (i >= 0) G.toasts.splice(i, 1); park.unshift(o); L.pop(); cnt('park'); }
            while (park.length && L.length < budget) { const o = park.shift(); G.toasts.push(o); L.push(o); cnt('unpark'); }
            // FEAT card waits (drawn at alpha ~0, its clock held at the start) while toasts + big text already fill the 2 slots, max 4 s
            if (window.ACH) { if (ACH.cur !== achCur) { achCur = ACH.cur; achHold = 0; }
              const rdt = +arguments[2] || 1 / 60;
              if (ACH.cur && ACH.t < 0.1 && achHold < 4 && L.length + (G.bigText ? 1 : 0) >= 2) { achHold += rdt; ACH.t = -rdt; cnt('achHold'); } }
          }
        } catch (e) { fail('park', e); }
        return _dh.apply(this, arguments);
      };
      cp(_dh, drawHUD); drawHUD._fndQ = 1;
      return true;
    }, 6500);
  }

  // ---------- c. fade before the stage build ----------
  if (M.k.fade) {
    const FADE = 0.2, H = M.hold = { on: 0, t: 0, black: 0 };
    poll(() => {
      if (typeof pickInput !== 'function' || typeof nextStage !== 'function') return false;
      const _pi = pickInput;
      pickInput = function (rdt) {
        try {
          if (G.state === 'pick' && RUN.picked && !RUN.mini && (H.on || RUN.picked.t + rdt > 0.9 || (RUN.picked.t > 0.3 && (KP.Enter || KP.Space || KP.PadOK || MBP[0])))) {   // incl. m30's Enter skip
            if (!H.on) { H.on = 1; H.t = 0; H.black = 0; cnt('fade'); }
            if (H.black < 1) {
              H.t += rdt; const a = Math.min(1, H.t / FADE); G.fade = a + rdt * 2.2; if (a >= 1) H.black++;
              RUN.picked.t = Math.min(RUN.picked.t + rdt, 0.899); return;
            }
            H.on = 0; RUN.picked.t = 0.9; cnt('build');
          } else if (H.on && G.state !== 'pick') H.on = 0;
        } catch (e) { fail('fade', e); H.on = 0; }
        return _pi.apply(this, arguments);
      };
      cp(_pi, pickInput); return true;
    }, 5000);
  }

  // ---------- e. stage 6 start room decals ----------
  if (M.k.decal) poll(() => {
    if (!window.FNDJ || !FNDJ.k || !FNDJ.k.wall) return true;
    if (!FNDJ.wallHooked || typeof M34V === 'undefined' || !FNDJ._var) return false;
    if (window.FNDM && FNDM.on && FNDM.k.wall && !FNDM.wallHooked) return false;
    const d0 = Object.getOwnPropertyDescriptor(M34V, 'w'); if (!d0 || !d0.get) return false;
    const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const VD = new WeakMap(); const keep = (def, v) => { let c = VD.get(def); if (!c) { c = new Map(); VD.set(def, c); } let o = c.get(v); if (!o) { o = Object.assign({}, def, { base: v.base, fndQ: 1 }); c.set(v, o); } return o; };
    let sig = [], cache = null;
    function build(src) {
      const out = src.slice(), S = LEVEL.start; if (!S) return src; let n = 0;
      const sA = ((RUN.seed | 0) ^ 6 * 7919) | 0;
      for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
        if (Math.abs(x + 0.5 - S.x) > 7 || Math.abs(y + 0.5 - S.y) > 7) continue;
        const i = y * MW + x, sv = src[i]; if (!sv || !SOLID[i] || sv.fndJ || sv.fndM || sv.fndQ || !sv.base || sv.base.w !== 64 || sv.base.h !== 64) continue;
        if (sv.tall && (sv.tall.span > 0 || sv.tall.rep)) continue;
        if (!(SOLID[i - 1] === 0 || SOLID[i + 1] === 0 || SOLID[i - MW] === 0 || SOLID[i + MW] === 0)) continue;
        const h = hash(sA, MW * 131 + MH + i, 91); if (h > 0.6) continue;
        const V = FNDJ._var(sv.base); if (!V) continue;
        const v = h < 0.2 ? V.moss : h < 0.38 ? V.damp : h < 0.5 ? (V.roll || V.damp) : V.blood;
        if (v && v.base) { out[i] = keep(sv, v); n++; }
      }
      M.decalN = n; cnt('decalBuild'); return out;
    }
    Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true, set: d0.set,
      get() {
        const src = d0.get.call(M34V);
        if (!src || typeof RUN === 'undefined' || !RUN.on || RUN.hub || RUN.stage !== 6 || typeof SOLID === 'undefined' || !SOLID || (window.M20 && M20.FL && M20.FL.cur)) return src;
        if (sig[0] !== SOLID || sig[1] !== src || sig[2] !== WT) { sig = [SOLID, src, WT]; try { cache = build(src); } catch (e) { fail('decal', e); cache = null; } }
        return cache || src;
      } });
    M.decalHooked = 1; return true;
  }, 4500);
})();
