// ===== fndL1: CLEAN LOOK preset (owner pt693u: "the graphics look awesome with the glow and color fx off ... keep the weapon glow and
// slight effects on the floor ... prolly uses a lot less resources"). VISUAL ONLY: no gameplay, RNG (own math only), save-format or menu changes.
// It is the GLOW & COLOUR FX = OFF state, upgraded. While that setting is OFF the world renders exactly like FX OFF (no colour LUT, no bloom,
// no vignette/grade, no m11b glossy floors / dynamic light, no m19.5 fog/gloom pass, no outline/motes/fog/wisps/eyes/remaster world pass:
// those passes are not run at all, because FX.on stays false for them) and this file brings back only:
//   wpn   : weapon glow in hand - every sword aura / Emberbrand flames / whip glow / crossbow tier glow (m9b, m10a overlays) run with FX on
//           just for the viewmodel draw; crossbow bolts keep their glow (m9b drawBolts). Hit bursts / screen flashes stay off (FX-off look).
//   floor : slight floor light - the nearest torch / brazier pools breathe at half the m9e strength, and the weapon in hand casts a soft
//           coloured pool around you (Emberbrand warm and flickering). Lightmap texels only (saved + restored each frame, like m9e).
//   title : the title-screen backdrop keeps the full look (menus look exactly as before).
//   def   : a fresh install (no saved settings) starts with GLOW & COLOUR FX OFF, so this is the default look. A player who sets it ON gets
//           the full old look, untouched (this file does nothing while FX is ON).
//   throw : thrown weapons (shield throws, thrown blades) keep a soft glow on the weapon and along their trail (a few additive glow sprites,
//           depth-tested by the sprite pass) since there is no bloom to make them shine. No new trails: only throws that already had one.
// Flags: ?fndL1=0 (master: the pin before this slice) | ?fndL1wpn=0 | ?fndL1floor=0 | ?fndL1throw=0 | ?fndL1title=0 | ?fndL1def=0
var __keepL1 = {}; try { for (const n of ['render','renderWorld','postFX','drawHUD','drawTitle','drawBolts','collectSprites','drawVMHD','drawViewModel','drawVMP','drawRot','damageEnemy']) __keepL1[n] = window[n]; } catch (e) { }
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndL1');
  const M = window.FNDL1 = { v: 'fndL1c', on: !off, k: { wpn: !off && !z('fndL1wpn'), floor: !off && !z('fndL1floor'), title: !off && !z('fndL1title'), throw: !off && !z('fndL1throw'), def: !off && !z('fndL1def') },
    n: { thr: 0, vm: 0, bolt: 0, title: 0, floor: 0, texels: 0, defOff: 0 }, err: [], ms: { floor: 0 } };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  M.st = () => ({ v: M.v, on: M.on, k: M.k, n: M.n, err: M.err, fx: FX.on, clean: M.on && !FX.on, floorMs: +M.ms.floor.toFixed(3) });
  if (off) return;
  try {
    // ---------- def: fresh install starts with FX OFF (m8 apply() saves it on its next frame as the player's setting) ----------
    // A player is "fresh" when this preset has never seen their settings (no fndL1 marker) and there is no saved progress at all
    // (only tu_settings / tu_pad in the tub_m39: namespace). Anyone with progress keeps whatever GLOW & COLOUR FX they had.
    const S = window.OPT && OPT.S;
    if (M.k.def && S && !S.fndL1) {
      let prog = false; try { for (const k of Object.keys(localStorage)) if (/^tub_m39:/.test(k) && !/^tub_m39:(tu_settings|tu_pad)$/.test(k)) prog = true; } catch (e) { prog = true; }
      if (!prog && FX.on) { FX.on = false; S.fx = false; M.n.defOff = 1; }
      S.fndL1 = 1; try { OPT.save(); } catch (e) { }
    }
  } catch (e) { fail('def', e); }
  let inScope = false;
  const scoped = (fn, tag) => function () {
    if (inScope || FX.on) return fn.apply(this, arguments);
    inScope = true; FX.on = true; M.n[tag]++;
    try { return fn.apply(this, arguments); } finally { FX.on = false; inScope = false; }
  };
  try {
    if (M.k.wpn) {
      for (const nm of ['drawVMHD', 'drawViewModel', 'drawVMP']) {
        const f = window[nm]; if (typeof f !== 'function') { fail('nohook', nm); continue; }
        const g = scoped(f, 'vm'); g.fndL1 = 1;
        if (nm === 'drawVMHD') drawVMHD = g; else if (nm === 'drawViewModel') drawViewModel = g; else drawVMP = g;
      }
      if (typeof drawBolts === 'function') { const _db = drawBolts; drawBolts = function (ctx, cam, rdt) { if (G.state === 'title') return _db.apply(this, arguments); return boltS.apply(this, arguments); }; const boltS = scoped(_db, 'bolt'); }
    }
  } catch (e) { fail('wpn', e); }

  // ---------- throw: glow on thrown weapons + their trails (clean mode only) ----------
  try {
    if (M.k.throw && typeof collectSprites === 'function') {
      const _cs = collectSprites;
      const gl = (S, x, y, z, s, a, c) => S.push({ tex: 'glow_w', x, y, z: z - s * 0.5, w: s, h: s, add: true, alpha: a, lit: false, shadow: false, tint: [c[0] | 0, c[1] | 0, c[2] | 0, 1] });
      collectSprites = function (cam) {
        const S = _cs.apply(this, arguments);
        if (FX.on || inScope || !Array.isArray(S) || G.state !== 'play' || !(Engine.tex && Engine.tex.glow_w)) return S;
        try {
          const B = window.M63 && M63.S, T = B && B.T;
          if (T && T.K) {
            const tr = T.K.trail || {}, c = tr.col || [190, 120, 255], life = tr.life || 0.3;
            gl(S, T.x, T.y, T.z, 1.1, 0.32, c); M.n.thr++;
            const pts = B.trail || [], n = pts.length;
            for (let i = n - 2, k = 0; i >= 0 && k < 5; i -= 2, k++) { const p = pts[i], age = (G.t - p.t) / life; if (age >= 1 || age < 0 || p.ph) continue; gl(S, p.x, p.y, p.z, 0.75 * (1 - age * 0.6), 0.28 * (1 - age), c); }
          }
          const PL = window.M22C && M22C.POOL;
          if (PL) for (const p of PL) {
            if (!p.on || p.kind !== 'throw') continue; const c = p.rgb || [200, 140, 255];
            gl(S, p.x, p.y, p.z, 1.0, 0.32, c); M.n.thr++;
            const t = p.tr || [], n = t.length / 3 | 0;
            for (let i = n - 3, k = 0; i >= 0 && k < 4; i -= 3, k++) { const f = 1 - k / 4; gl(S, t[i * 3], t[i * 3 + 1], t[i * 3 + 2], 0.6 * f, 0.22 * f, c); }
          }
        } catch (e) { fail('throw', e); }
        return S;
      };
    }
  } catch (e) { fail('throw0', e); }

  // ---------- title: the title backdrop renders with the full look (renderWorld .. drawBolts window only; m8 apply() is outside it) ----------
  let tScope = false;
  try {
    if (M.k.title) {
      const _rw = renderWorld;
      renderWorld = function () {
        if (G.state === 'title' && !FX.on && !inScope) { tScope = true; inScope = true; FX.on = true; M.n.title++; }
        return _rw.apply(this, arguments);
      };
      const _b2 = drawBolts;
      const endT = () => { if (tScope) { tScope = false; inScope = false; FX.on = false; } };
      drawBolts = function () { try { return _b2.apply(this, arguments); } finally { endT(); } };
      // safety: if a title frame bails out before drawBolts, close the window before the HUD / settings code runs
      if (typeof drawHUD === 'function') { const _h = drawHUD; drawHUD = function () { endT(); return _h.apply(this, arguments); }; Object.assign(drawHUD, _h); }
      if (typeof drawTitle === 'function') { const _t = drawTitle; drawTitle = function () { endT(); return _t.apply(this, arguments); }; Object.assign(drawTitle, _t); }
      M.endT = endT;
    }
  } catch (e) { fail('title', e); }

  // ---------- floor: slight light pools (lightmap texels, saved and restored after postFX, LIFO with m9e) ----------
  try {
    if (M.k.floor) {
      let SI = new Int32Array(2048), SR = new Float32Array(2048), SG = new Float32Array(2048), SB = new Float32Array(2048), nS = 0, applied = false;
      const grow = () => { const n = SI.length * 2, a = new Int32Array(n), b = new Float32Array(n), c = new Float32Array(n), d = new Float32Array(n); a.set(SI); b.set(SR); c.set(SG); d.set(SB); SI = a; SR = b; SG = c; SB = d; };
      const put = (idx, f, c) => { if (nS >= SI.length) grow(); SI[nS] = idx; SR[nS] = LMr[idx]; SG[nS] = LMg[idx]; SB[nS] = LMb[idx]; nS++; LMr[idx] += c[0] * f; LMg[idx] += c[1] * f; LMb[idx] += c[2] * f; };
      const MASKS = new Map(); let maskLM = null;
      function maskOf(key, x, y, R, los) {
        if (maskLM !== LMr) { MASKS.clear(); maskLM = LMr; }
        let m = MASKS.get(key); if (m) return m;
        const LW = MW * LR, LH = MH * LR, I = [], Wt = [];
        const x0 = Math.max(0, Math.floor((x - R) * LR)), x1 = Math.min(LW - 1, Math.ceil((x + R) * LR)), y0 = Math.max(0, Math.floor((y - R) * LR)), y1 = Math.min(LH - 1, Math.ceil((y + R) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
          const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - x, wy - y); if (d > R) continue;
          const ci = (wy | 0) * MW + (wx | 0); if (ci < 0 || SOLID[ci] === 1) continue; if (los && d > 0.6 && !losCells(x, y, wx, wy)) continue;
          const f = 1 - d / R; I.push(ly * LW + lx); Wt.push(f * f);
        }
        m = { i: Int32Array.from(I), w: Float32Array.from(Wt), n: I.length }; MASKS.set(key, m);
        if (MASKS.size > 400) MASKS.clear();
        return m;
      }
      const dyn = { i: new Int32Array(1024), w: new Float32Array(1024), n: 0 };
      function dynMask(x, y, R) {   // moving weapon pool: LOS per texel, small radius
        const LW = MW * LR, LH = MH * LR; dyn.n = 0;
        const x0 = Math.max(0, Math.floor((x - R) * LR)), x1 = Math.min(LW - 1, Math.ceil((x + R) * LR)), y0 = Math.max(0, Math.floor((y - R) * LR)), y1 = Math.min(LH - 1, Math.ceil((y + R) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
          const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - x, wy - y); if (d > R) continue;
          const ci = (wy | 0) * MW + (wx | 0); if (ci < 0 || SOLID[ci] === 1) continue; if (d > 0.6 && !losCells(x, y, wx, wy)) continue;
          if (dyn.n >= dyn.i.length) break; const f = 1 - d / R; dyn.i[dyn.n] = ly * LW + lx; dyn.w[dyn.n] = f * f; dyn.n++;
        }
        return dyn;
      }
      // weapon pool colours (Emberbrand first). Swords not listed use the base violet.
      const SPC = { fire: [1.0, 0.5, 0.16], base: [0.6, 0.35, 1.0], frost: [0.4, 0.8, 1.0], storm: [0.6, 0.55, 1.0], crimson: [1.0, 0.25, 0.35], skull: [0.35, 1.0, 0.5],
        axe: [1.0, 0.4, 0.2], rapier: [1.0, 0.3, 0.5], ruby: [1.0, 0.28, 0.4], great: [1.0, 0.45, 0.3], void: [0.7, 0.35, 1.0] };
      M.TK = 0.5;   // torch pools at half the m9e ATMOSPHERE strength
      function restoreL() { if (!applied) return; for (let j = nS - 1; j >= 0; j--) { const i = SI[j]; LMr[i] = SR[j]; LMg[i] = SG[j]; LMb[i] = SB[j]; } nS = 0; applied = false; }
      function applyL() {
        if (!LMr || G.state === 'title' || !LEVEL || !LEVEL.props) return;
        const a = performance.now(); applied = true; const t = G.t;
        const T = []; for (const pr of LEVEL.props) { if (pr.type !== 'torch' && pr.type !== 'brazier') continue; const d = Math.abs(pr.x - P.x) + Math.abs(pr.y - P.y); if (d < 13) T.push([d, pr]); }
        T.sort((p, q) => p[0] - q[0]);
        for (let i = 0; i < Math.min(T.length, 6); i++) {
          const pr = T[i][1], br = pr.type === 'brazier', ph = pr.x * 3.1 + pr.y * 1.7;
          const fl = 0.55 + 0.25 * Math.sin(t * 7.7 + ph) * Math.sin(t * 3.1 + ph * 2) + 0.2 * Math.max(0, Math.sin(t * 1.3 + ph)) ** 6;
          const c = pr.green ? [0.25, 0.9, 0.45] : [1.0, 0.55, 0.22], k = (br ? 0.32 : 0.24) * fl * M.TK, m = maskOf(pr, pr.x, pr.y, br ? 3.6 : 3.0, true);
          for (let j = 0; j < m.n; j++) put(m.i[j], m.w[j] * k, c);
        }
        if ((G.state === 'play' || G.state === 'altar') && P.wpn) {
          const sk = P.wpn.sword || 'base', c = SPC[sk] || SPC.base, sw = P.sw ? 1 : 0, fire = sk === 'fire';
          const pul = fire ? 0.84 + 0.1 * Math.sin(t * 17.3) + 0.06 * Math.sin(t * 41.7 + 1.3) : 0.8 + 0.2 * Math.sin(t * 2.6);
          const k = (sw ? (fire ? 0.3 : 0.22) : (fire ? 0.13 : 0.07)) * pul, R = sw ? 2.6 : (fire ? 2.1 : 1.7);
          const m = dynMask(P.x + Math.cos(P.ang) * 0.5, P.y + Math.sin(P.ang) * 0.5, R);
          for (let j = 0; j < m.n; j++) put(m.i[j], m.w[j] * k, c);
        }
        M.n.floor++; M.n.texels = nS; M.ms.floor = M.ms.floor * 0.95 + (performance.now() - a) * 0.05;
      }
      const _rw = renderWorld;
      renderWorld = function () {
        if (!FX.on && !inScope) { try { restoreL(); applyL(); } catch (e) { try { restoreL(); } catch (e2) { } fail('floor', e); } }
        return _rw.apply(this, arguments);
      };
      const _pf = postFX;
      postFX = function () { try { return _pf.apply(this, arguments); } finally { try { restoreL(); } catch (e) { fail('restore', e); } } };
      M.restore = restoreL;
    }
  } catch (e) { fail('floor0', e); }
  // ---------- reset: SETTINGS RESET (menu) returns to the clean default (GLOW & COLOUR FX OFF + this preset) instead of the old ON default ----------
  try {
    if (M.k.def && typeof render === 'function' && window.OPT) {
      const _r = render; let lastMsg = 0;
      render = function () {
        try { const o = window.OPT; if (o && o.msg === 'SETTINGS RESET' && o.msgT > 1.0 && o.msgT !== lastMsg) { lastMsg = o.msgT; if (FX.on) { FX.on = false; o.S.fx = false; M.n.reset = (M.n.reset || 0) + 1; } o.S.fndL1 = 1; o.save(); } else if (!o.msg || o.msgT <= 0) lastMsg = 0; } catch (e) { fail('reset', e); }
        return _r.apply(this, arguments);
      };
      Object.assign(render, _r);   // fndL3: keep the m21n/m21x hook markers on the wrapped render
    }
  } catch (e) { fail('reset0', e); }
})();

// fndL3: wrappers keep the hook markers (render._m21n, drawHUD._m21p, collectSprites._m21i ...) that pubcheck and later code read
try { for (const n in __keepL1) { const o = __keepL1[n], w = window[n]; if (typeof o === 'function' && typeof w === 'function' && o !== w) for (const k of Object.keys(o)) if (!(k in w)) w[k] = o[k]; } } catch (e) { }
