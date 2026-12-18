'use strict';
// ===== fndS47a (owner t835u/t836u): weapon auras + luminous swing glow, thicker shields + better shield throws, subtle world object glows =====
// Switches:
//   ?fndS47=0      master off (= fndS46a exactly)
//   ?fndS47wpn=0   weapon aura + swing glow off
//   ?fndS47shd=0   shield thickness + throw VFX off
//   ?fndS47obj=0   world object glows off
// Core graphics untouched. Zero per-frame createRadialGradient / shadowBlur / allocations in hot loops.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS47');
  const K = {
    wpn: ALL && !off('fndS47wpn'),
    shd: ALL && !off('fndS47shd'),
    obj: ALL && !off('fndS47obj'),
  };
  const M = window.FNDS47 = {
    v: 'fndS47a',
    on: ALL,
    k: K,
    n: { wpnAura: 0, wpnSwing: 0, shdRim: 0, shdThrow: 0, shdBounce: 0, objGlow: 0 },
    err: [],
  };
  if (!ALL) return;

  const fail = (w, e) => { if (M.err.length < 24) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const cp = (a, b) => { if (!a) return; for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (e) {} } };
  const poll = (fn, maxTries) => {
    let tries = 0;
    const go = () => {
      let ok = false;
      try { ok = fn(); } catch (e) { fail('poll', e); ok = true; }
      if (!ok && ++tries < (maxTries || 240)) setTimeout(go, tries < 40 ? 40 : 100);
    };
    go();
  };

  // =========================================================================
  // 0. Pre-baked offscreen canvases (created ONCE at startup, zero hot-loop gradients)
  // =========================================================================
  function mkCv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function bakeRadialStamp(rgb, size) {
    const c = mkCv(size, size), x = c.getContext('2d');
    const r = size * 0.5;
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    const [R, Gc, B] = rgb;
    g.addColorStop(0.0,  'rgba(255,255,255,0.85)');
    g.addColorStop(0.18, 'rgba(' + R + ',' + Gc + ',' + B + ',0.68)');
    g.addColorStop(0.48, 'rgba(' + R + ',' + Gc + ',' + B + ',0.24)');
    g.addColorStop(0.78, 'rgba(' + R + ',' + Gc + ',' + B + ',0.06)');
    g.addColorStop(1.0,  'rgba(' + R + ',' + Gc + ',' + B + ',0)');
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return c;
  }

  // Elongated tapered blade aura (48 x 140), centered horizontally, tip at top (y~8), hilt at bottom (y~132)
  function bakeBladeAura(rgb, coreHex) {
    const w = 48, h = 140;
    const c = mkCv(w, h), x = c.getContext('2d');
    const [R, Gc, B] = rgb;
    // Soft elongated outer halo (drawn via scaled radial gradient, baked once)
    x.save();
    x.translate(w * 0.5, h * 0.48);
    x.scale(0.38, 1.0);
    const g = x.createRadialGradient(0, 0, 2, 0, 0, h * 0.50);
    g.addColorStop(0.0,  'rgba(' + R + ',' + Gc + ',' + B + ',0.55)');
    g.addColorStop(0.35, 'rgba(' + R + ',' + Gc + ',' + B + ',0.28)');
    g.addColorStop(0.70, 'rgba(' + R + ',' + Gc + ',' + B + ',0.08)');
    g.addColorStop(1.0,  'rgba(' + R + ',' + Gc + ',' + B + ',0)');
    x.fillStyle = g;
    x.beginPath(); x.arc(0, 0, h * 0.50, 0, Math.PI * 2); x.fill();
    x.restore();
    // Crisp luminous blade-spine sheen (tapered needle)
    const lg = x.createLinearGradient(0, 6, 0, h - 10);
    lg.addColorStop(0.0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.14, coreHex);
    lg.addColorStop(0.55, 'rgba(' + R + ',' + Gc + ',' + B + ',0.65)');
    lg.addColorStop(1.0, 'rgba(' + R + ',' + Gc + ',' + B + ',0)');
    x.fillStyle = lg;
    x.beginPath();
    x.moveTo(w * 0.5, 6);
    x.quadraticCurveTo(w * 0.5 + 4.5, h * 0.38, w * 0.5 + 2.2, h - 14);
    x.lineTo(w * 0.5 - 2.2, h - 14);
    x.quadraticCurveTo(w * 0.5 - 4.5, h * 0.38, w * 0.5, 6);
    x.closePath();
    x.fill();
    return c;
  }

  // Crisp luminous ring texture for thrown shields (64x64)
  function bakeSpinRing() {
    const S = 64, c = mkCv(S, S), x = c.getContext('2d');
    const r = S * 0.5;
    const g = x.createRadialGradient(r, r, r * 0.42, r, r, r);
    g.addColorStop(0.0,  'rgba(255,255,255,0)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.76, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.84, 'rgba(255,255,255,0.34)');
    g.addColorStop(1.0,  'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    return c;
  }

  const PAL = {
    base:    { rgb: [165, 212, 255], core: '#edf6ff', css: 'rgba(165,212,255,' },
    frost:   { rgb: [88, 214, 255],  core: '#e8fcff', css: 'rgba(88,214,255,'  },
    storm:   { rgb: [176, 118, 255], core: '#f2e8ff', css: 'rgba(176,118,255,' },
    rapier:  { rgb: [255, 84, 118],  core: '#ffecd0', css: 'rgba(255,84,118,'  },
    crimson: { rgb: [255, 56, 92],   core: '#ffe0e8', css: 'rgba(255,56,92,'   },
    skull:   { rgb: [255, 198, 78],  core: '#fff4cc', css: 'rgba(255,198,78,'  },
    axe:     { rgb: [255, 76, 56],   core: '#ffdcc6', css: 'rgba(255,76,56,'   },
    ruby:    { rgb: [255, 48, 96],   core: '#ffd8e4', css: 'rgba(255,48,96,'   },
    great:   { rgb: [255, 216, 96],  core: '#fffbe2', css: 'rgba(255,216,96,'  },
    void:    { rgb: [168, 94, 255],  core: '#ccffe6', css: 'rgba(168,94,255,'  },
    fire:    { rgb: [255, 132, 42],  core: '#ffecb8', css: 'rgba(255,132,42,'  },
    sea:     { rgb: [78, 218, 240],  core: '#e0fcff', css: 'rgba(78,218,240,'  },
    bone:    { rgb: [215, 224, 240], core: '#ffffff', css: 'rgba(215,224,240,' },
    brass:   { rgb: [255, 208, 112], core: '#fff5d8', css: 'rgba(255,208,112,' },
    emerald: { rgb: [76, 255, 152],  core: '#e0ffec', css: 'rgba(76,255,152,'  },
    ember:   { rgb: [255, 148, 52],  core: '#fff0c8', css: 'rgba(255,148,52,'  },
  };

  const STAMPS = {};
  const BLADES = {};
  for (const k of Object.keys(PAL)) {
    STAMPS[k] = bakeRadialStamp(PAL[k].rgb, 48);
    if (K.wpn) BLADES[k] = bakeBladeAura(PAL[k].rgb, PAL[k].core);
  }

  function weaponPalKey(kind) {
    try {
      if (window.M20P && typeof M20P.current === 'function') {
        const c = M20P.current();
        if (c && c.k) {
          if (c.k === 'trident' || c.k === 'nettrident') return 'sea';
          if (c.k === 'censer' || c.k === 'seal' || c.k === 'halberd' || c.k === 'forgehammer') return 'great';
          if (c.k === 'spade' || c.k === 'maul') return 'bone';
        }
      }
    } catch (e) {}
    return PAL[kind] ? kind : 'base';
  }

  function whipPalKey() {
    const wk = (typeof P !== 'undefined' && P && P.wpn && P.wpn.whip) || 'base';
    if (wk === 'fire') return 'fire';
    if (wk === 'chain') return 'rapier';
    if (wk === 'blood') return 'crimson';
    return 'brass';
  }

  // =========================================================================
  // 1. WEAPON AURAS + LUMINOUS SWING VFX
  // =========================================================================
  if (K.wpn) {
    // Reusable scratch points for swing arc (zero per-frame array churn)
    const ARC_N = 9;
    const arcTipX = new Float32Array(ARC_N + 1);
    const arcTipY = new Float32Array(ARC_N + 1);
    const arcMidX = new Float32Array(ARC_N + 1);
    const arcMidY = new Float32Array(ARC_N + 1);

    function drawWeaponAuraAndSwing(ctx, imgName, kind, X, Y, R, S, VFY_, t) {
      if (typeof P === 'undefined' || !P || typeof tipOf !== 'function' || typeof VSC === 'undefined') return;
      const pk = (P.punish > 0) ? 'crimson' : weaponPalKey(kind);
      const pal = PAL[pk] || PAL.base;
      const bladeCv = BLADES[pk] || BLADES.base;
      const stamp = STAMPS[pk] || STAMPS.base;
      const swinging = !!(P.sw || (typeof G !== 'undefined' && G && G.finisher));
      const pulse = 0.88 + 0.12 * Math.sin(t * 3.2);
      const bladeLen = (typeof BLADE_L !== 'undefined' ? BLADE_L : 175) * S * (VFY_ || 0.86);

      // 1A. Crisp elongated blade light aura (ONE drawImage + ONE tip glint)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (swinging ? 0.56 : 0.36) * pulse;
      ctx.translate(Math.round(X), Math.round(Y));
      ctx.rotate(R);
      const aw = Math.max(22, bladeLen * 0.36);
      const ah = Math.max(58, bladeLen * 1.10);
      ctx.drawImage(bladeCv, -aw * 0.5, -ah * 0.96, aw, ah);
      // Crisp concentrated glint near upper edge of blade
      ctx.globalAlpha = (swinging ? 0.46 : 0.26) * pulse;
      const gs = Math.max(20, bladeLen * 0.28);
      ctx.drawImage(stamp, -gs * 0.5, -bladeLen * 0.78 - gs * 0.5, gs, gs);
      ctx.restore();
      cnt('wpnAura');

      // 1B. Carry weapon-specific glow into a sharp, translucent luminous swing arc
      //     (NO opaque purple ribbon, NO 8-point hit-end star bursts!)
      if (P.sw && typeof SWK !== 'undefined' && typeof SWING !== 'undefined' && typeof SW_TRAIL !== 'undefined' && typeof samplePose === 'function') {
        const step = P.sw.step;
        const keys = SWK[step], swd = SWING[step], tr = SW_TRAIL[step];
        if (!keys || !swd || !tr) return;
        const st = P.sw.t / swd.dur;
        const s0 = tr[0], s1 = tr[1];
        if (st > s0 && st < s1 + 0.13) {
          const tEnd = Math.min(st, s1);
          const tStart = Math.max(s0, tEnd - 0.115);
          if (tEnd <= tStart + 0.002) return;
          const fade = st > s1 ? Math.max(0, 1 - (st - s1) / 0.13) : Math.min(1, (st - s0) / 0.05);
          // Compute current pose offset (bob + sway) so arc aligns tightly with live blade
          const curP = samplePose(keys, st);
          const ox = X - curP[0], oy = Y - curP[1];
          for (let i = 0; i <= ARC_N; i++) {
            const u = i / ARC_N;
            const pp = samplePose(keys, tStart + (tEnd - tStart) * u);
            pp[0] += ox; pp[1] += oy;
            const tip = tipOf(pp, 1.0);
            // Taper width smoothly from 0 at tail to ~24% of blade at leading edge
            const innerF = 1.0 - 0.32 * u * u;
            const mid = tipOf(pp, innerF);
            arcTipX[i] = tip[0]; arcTipY[i] = tip[1];
            arcMidX[i] = mid[0]; arcMidY[i] = mid[1];
          }
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // Translucent tapered luminous glow ribbon
          ctx.beginPath();
          ctx.moveTo(arcTipX[0], arcTipY[0]);
          for (let i = 1; i <= ARC_N; i++) ctx.lineTo(arcTipX[i], arcTipY[i]);
          for (let i = ARC_N; i >= 0; i--) ctx.lineTo(arcMidX[i], arcMidY[i]);
          ctx.closePath();
          ctx.globalAlpha = 0.36 * fade;
          ctx.fillStyle = pal.css + '1)';
          ctx.fill();

          // Razor-sharp luminous leading blade-edge line
          ctx.beginPath();
          ctx.moveTo(arcTipX[0], arcTipY[0]);
          for (let i = 1; i <= ARC_N; i++) ctx.lineTo(arcTipX[i], arcTipY[i]);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 4.6;
          ctx.globalAlpha = 0.34 * fade;
          ctx.strokeStyle = pal.css + '1)';
          ctx.stroke();

          ctx.lineWidth = 2.0;
          ctx.globalAlpha = 0.82 * fade;
          ctx.strokeStyle = pal.core;
          ctx.stroke();

          // Leading-edge luminous tip flare (single pre-baked radial stamp)
          ctx.globalAlpha = 0.60 * fade;
          const ts = 32;
          ctx.drawImage(stamp, arcTipX[ARC_N] - ts * 0.5, arcTipY[ARC_N] - ts * 0.5, ts, ts);
          ctx.restore();
          cnt('wpnSwing');
        }
      }
    }

    // Hook window.wpnFX AFTER fnds45.js has stripped old gfx.js sparks/cross-stars.
    // Mark _fnds45 = 1 so fnds45's late poller never overwrites us, and NEVER call old _orig.
    poll(() => {
      if (typeof window.wpnFX !== 'function') return false;
      if (window.FNDS45 && FNDS45.on && FNDS45.k && FNDS45.k.vfx && !window.wpnFX._fnds45) return false;
      if (window.wpnFX._fnds47) return true;
      const fn = function (ctx, imgName, kind, X, Y, R, S, VFY_, t) {
        try { drawWeaponAuraAndSwing(ctx, imgName, kind, X, Y, R, S, VFY_, t); } catch (e) { fail('wpnFX', e); }
      };
      fn._fnds45 = 1;
      fn._fnds47 = 1;
      window.wpnFX = fn;
      try { wpnFX = fn; } catch (e) {}
      return true;
    }, 240);

    // Whip aura (handle + lash luminous arc) via WFX.whipHandle & WFX.lash
    poll(() => {
      if (!window.WFX || typeof WFX.lash !== 'function') return false;
      if (WFX.lash._fnds47) return true;
      const _lash = WFX.lash;
      WFX.lash = function (ctx, pts) {
        const r = _lash.apply(this, arguments);
        try {
          if (pts && pts.length > 2) {
            const pk = whipPalKey(), pal = PAL[pk] || PAL.brass, st = STAMPS[pk] || STAMPS.brass;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.lineWidth = 4.5;
            ctx.globalAlpha = 0.22;
            ctx.strokeStyle = pal.css + '1)';
            ctx.stroke();
            ctx.lineWidth = 1.4;
            ctx.globalAlpha = 0.52;
            ctx.strokeStyle = pal.core;
            ctx.stroke();
            const last = pts[pts.length - 1];
            ctx.globalAlpha = 0.42;
            ctx.drawImage(st, last[0] - 14, last[1] - 14, 28, 28);
            ctx.restore();
            cnt('wpnSwing');
          }
        } catch (e) { fail('whipLash', e); }
        return r;
      };
      cp(_lash, WFX.lash);
      WFX.lash._fnds47 = 1;

      if (typeof WFX.whipHandle === 'function' && !WFX.whipHandle._fnds47) {
        const _wh = WFX.whipHandle;
        WFX.whipHandle = function (ctx, imgName, hx, hy, hr, wsc, lash) {
          const r = _wh.apply(this, arguments);
          try {
            const pk = whipPalKey(), st = STAMPS[pk] || STAMPS.brass;
            const pulse = 0.88 + 0.12 * Math.sin(((typeof G !== 'undefined' && G && G.t) || 0) * 3.4);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (lash ? 0.30 : 0.18) * pulse;
            ctx.drawImage(st, hx - 22, hy - 22, 44, 44);
            ctx.restore();
            cnt('wpnAura');
          } catch (e) { fail('whipH', e); }
          return r;
        };
        cp(_wh, WFX.whipHandle);
        WFX.whipHandle._fnds47 = 1;
      }
      return true;
    }, 240);

    // Ranged weapon (pistol / crossbow) subtle aura via drawViewModel post-pass
    poll(() => {
      if (typeof drawViewModel !== 'function') return false;
      if (drawViewModel._fnds47) return true;
      const _dvm = drawViewModel;
      drawViewModel = function (ctx, cam) {
        const r = _dvm.apply(this, arguments);
        try {
          if (typeof P !== 'undefined' && P && P.pistol) {
            const isXB = P.wpn && P.wpn.ranged === 'crossbow';
            const st = isXB ? STAMPS.great : STAMPS.brass;
            const t = (typeof G !== 'undefined' && G && G.t) || 0;
            const flash = P.pistol.t < 0.12 ? (1 - P.pistol.t / 0.12) * 0.25 : 0;
            const pulse = 0.88 + 0.12 * Math.sin(t * 3.5);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (0.20 + flash) * pulse;
            if (isXB) {
              ctx.drawImage(st, 96, 152, 56, 56);
              ctx.drawImage(st, 68, 174, 34, 34);
              ctx.drawImage(st, 146, 174, 34, 34);
            } else {
              ctx.drawImage(st, 94, 148, 48, 48);
            }
            ctx.restore();
            cnt('wpnAura');
          }
        } catch (e) { fail('rangedAura', e); }
        return r;
      };
      cp(_dvm, drawViewModel);
      drawViewModel._fnds47 = 1;
      return true;
    }, 240);
  }

  // =========================================================================
  // 2. THICKER SHIELDS + BETTER SHIELD THROWS
  // =========================================================================
  if (K.shd) {
    const SHD_CACHE = new Map();
    const SHD_STYLE = {
      wood:      { dark: '#2b180b', mid: '#5a361b', hi: '#c89862', aura: [224, 176, 112], core: '#fff0d4' },
      m63shield: { dark: '#1a1206', mid: '#5a3c12', hi: '#ffe08a', aura: [255, 208, 96],  core: '#fff8d8' },
      m64thorn:  { dark: '#22060a', mid: '#6e1022', hi: '#ff647c', aura: [232, 48, 72],   core: '#ffd8e0' },
      m64rose:   { dark: '#140c28', mid: '#3f2872', hi: '#b894ff', aura: [140, 90, 255],  core: '#ece0ff' },
      m64crown:  { dark: '#0e1b30', mid: '#2b5284', hi: '#a4dcff', aura: [96, 185, 255],  core: '#e8f8ff' },
    };

    function curShieldStyle() {
      try {
        const c = window.M63 && M63.curT && M63.curT();
        if (c && c.id && SHD_STYLE[c.id]) return SHD_STYLE[c.id];
      } catch (e) {}
      return SHD_STYLE.wood;
    }

    function getShieldRimPack(img, style) {
      const key = img.src || (img.width + 'x' + img.height + ':' + style.hi);
      let pack = SHD_CACHE.get(key);
      if (pack) return pack;
      const w = img.width || 128, h = img.height || 128;
      const pad = 10;

      // Helper: tint a silhouette copy of img onto a temp canvas
      const mkTint = (col) => {
        const tc = mkCv(w, h), tx = tc.getContext('2d');
        tx.drawImage(img, 0, 0);
        tx.globalCompositeOperation = 'source-in';
        tx.fillStyle = col;
        tx.fillRect(0, 0, w, h);
        return tc;
      };
      const tDark = mkTint(style.dark);
      const tMid  = mkTint(style.mid);
      const tHi   = mkTint(style.hi);

      // 2A. Extruded 3D rim thickness (ONLY outside the original sprite silhouette via destination-out!)
      const rim = mkCv(w + pad * 2, h + pad * 2), rx = rim.getContext('2d');
      rx.imageSmoothingEnabled = false;
      // Outer dark bevel thickness stepped along (-dx, +dy) + subtle (+1, +1) outer lip
      rx.drawImage(tDark, pad - 5, pad + 3);
      rx.drawImage(tDark, pad - 4, pad + 2);
      rx.drawImage(tMid,  pad - 3, pad + 2);
      rx.drawImage(tHi,   pad - 2, pad + 1);
      rx.drawImage(tDark, pad + 2, pad + 1);
      rx.drawImage(tMid,  pad - 1, pad - 1);
      // Punch out the exact core shield sprite so 0 pixels of original art are altered
      rx.globalCompositeOperation = 'destination-out';
      rx.drawImage(img, pad, pad);

      // 2B. Tight protective aura rim around shield silhouette
      const [ar, ag, ab] = style.aura;
      const tAura = mkTint('rgb(' + ar + ',' + ag + ',' + ab + ')');
      const aura = mkCv(w + pad * 2, h + pad * 2), ax = aura.getContext('2d');
      ax.globalAlpha = 0.22;
      const offs = [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2],[-5,2],[-4,3]];
      for (let i = 0; i < offs.length; i++) ax.drawImage(tAura, pad + offs[i][0], pad + offs[i][1]);
      ax.globalCompositeOperation = 'destination-out';
      ax.globalAlpha = 0.85;
      ax.drawImage(img, pad, pad);

      pack = { rim, aura, pad };
      SHD_CACHE.set(key, pack);
      return pack;
    }

    // Hook WFX.shield (exact held shield transform, runs right after drawSh(SI) and before forearm/strap)
    poll(() => {
      if (!window.WFX || typeof WFX.shield !== 'function') return false;
      if (window.M63 && M63.on && !WFX.shield._m63) return false;
      if (WFX.shield._fnds47) return true;
      const _ws = WFX.shield;
      WFX.shield = function (ctx, sx, sy, rot, sc, ex) {
        try {
          const SN = (window.M63 && M63.sn) ? M63.sn() : 'vm_shield_in';
          if (SN !== 'm63_none' && typeof Engine !== 'undefined' && Engine.imgs) {
            const SI = Engine.imgs[SN] || Engine.imgs.vm_shield_in;
            if (SI && SI.width > 0) {
              const style = curShieldStyle();
              const pack = getShieldRimPack(SI, style);
              const t = (typeof G !== 'undefined' && G && G.t) || 0;
              const chg = (window.M63 && M63.S && M63.S.chg) ? M63.S.chg : 0;
              const raise = (typeof P !== 'undefined' && P && P.raise) || 0;
              const auraA = (0.24 + raise * 0.14 + Math.min(0.28, chg * 0.35)) * (0.9 + 0.1 * Math.sin(t * 3.0));
              ctx.save();
              ctx.translate(Math.round(sx), Math.round(sy));
              ctx.rotate(rot);
              ctx.scale(sc * ex, sc);
              // Crisp extruded metallic/stone/wood rim thickness
              ctx.globalAlpha = 0.96;
              ctx.drawImage(pack.rim, -pack.pad, -pack.pad);
              // Subtle protective rim aura
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = Math.min(0.65, auraA);
              ctx.drawImage(pack.aura, -pack.pad, -pack.pad);
              ctx.restore();
              cnt('shdRim');
            }
          }
        } catch (e) { fail('shdRim', e); }
        return _ws.apply(this, arguments);
      };
      cp(_ws, WFX.shield);
      WFX.shield._fnds47 = 1;
      return true;
    }, 240);

    // Register pre-baked crisp spin ring texture in Engine.tex ONCE
    poll(() => {
      if (typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
      if (!Engine.tex.f47_shd_ring) {
        const cv = bakeSpinRing();
        const x = cv.getContext('2d');
        const id = x.getImageData(0, 0, cv.width, cv.height);
        Engine.tex.f47_shd_ring = { w: cv.width, h: cv.height, d: id.data, u32: new Uint32Array(id.data.buffer), c: cv };
        if (Engine.imgs) Engine.imgs.f47_shd_ring = cv;
      }
      return true;
    }, 240);

    // Enhance thrown shield in collectSprites (visible rim thickness backing + crisp spinning aura ring)
    poll(() => {
      if (typeof collectSprites !== 'function') return false;
      if (window.M63 && M63.on && !collectSprites._m63) return false;
      if (collectSprites._fnds47shd) return true;
      const _cs = collectSprites;
      collectSprites = function (cam) {
        const Sp = _cs.apply(this, arguments);
        try {
          if (Sp && window.M63 && M63.S && M63.S.T && typeof G !== 'undefined' && G.state === 'play') {
            const T = M63.S.T;
            const st = (T.K && T.K.id && SHD_STYLE[T.K.id]) ? SHD_STYLE[T.K.id] : curShieldStyle();
            const col = st.aura;
            const t = G.t || 0;
            // Visible rim-depth backing slightly behind the flying shield (depth-tested)
            const K0 = T.K;
            if (K0 && K0.tex && !T.phase) {
              const tx = K0.tex;
              const fr = (((T.spin / (tx.period / tx.n)) | 0) % tx.n + tx.n) % tx.n;
              const texName = tx.pre + fr;
              if (Engine.tex && Engine.tex[texName]) {
                Sp.push({
                  tex: texName,
                  x: T.x, y: T.y, z: T.z - 0.27,
                  w: 0.54, h: 0.54,
                  lit: false, glow: 0.15, shadow: false,
                  alpha: 0.85, dep2: 0.006,
                  tint: [col[0] * 0.45, col[1] * 0.45, col[2] * 0.45, 0.72],
                });
              }
            }
            // Crisp orbital luminous spin-ring around flying shield (full ZB occlusion)
            if (Engine.tex && Engine.tex.f47_shd_ring) {
              const pulse = 0.92 + 0.08 * Math.sin(t * 28);
              const sz = (T.ph === 'back' ? 0.76 : 0.68) * pulse;
              Sp.push({
                tex: 'f47_shd_ring',
                x: T.x, y: T.y, z: T.z - sz * 0.5,
                w: sz, h: sz * 0.88,
                add: true, lit: false, shadow: false,
                alpha: (T.ph === 'back' ? 0.52 : 0.40) + 0.15 * (T.lvl || 0),
                tint: [col[0], col[1], col[2], 1],
              });
            }
            cnt('shdThrow');
          }
        } catch (e) { fail('shdSpr', e); }
        return Sp;
      };
      cp(_cs, collectSprites);
      collectSprites._fnds47shd = 1;
      return true;
    }, 240);

    // Pre-allocated projected trail buffer for flying shield luminous motion arc
    const TR_MAX = 16;
    const trX = new Float32Array(TR_MAX);
    const trY = new Float32Array(TR_MAX);
    const trA = new Float32Array(TR_MAX);

    function zbVisible(sx, sy, depth, tol) {
      if (typeof ZB === 'undefined' || typeof EW === 'undefined' || typeof EH === 'undefined') return true;
      const rk = (typeof RK !== 'undefined' && RK) ? RK : 1;
      const cx = Math.max(0, Math.min(EW - 1, (sx * rk) | 0));
      const cy = Math.max(0, Math.min(EH - 1, (sy * rk) | 0));
      return ZB[cy * EW + cx] > depth - (tol || 0.16);
    }

    function drawShieldThrowArcAndBounce(ctx, cam) {
      if (!window.M63 || !M63.S || typeof project !== 'function' || typeof G === 'undefined' || G.state !== 'play') return;
      const S = M63.S;
      const T = S.T;
      const now = G.t || 0;

      // 2C. Clean luminous flight/return motion arc (ZB-occluded)
      if (T && S.trail && S.trail.length > 1) {
        const st = (T.K && T.K.id && SHD_STYLE[T.K.id]) ? SHD_STYLE[T.K.id] : curShieldStyle();
        const col = st.aura;
        const pts = S.trail;
        const start = Math.max(0, pts.length - TR_MAX);
        let n = 0;
        for (let i = start; i < pts.length; i++) {
          const p = pts[i];
          const age = (now - p.t) / 0.22;
          if (age < 0 || age >= 1) continue;
          const pr = project(cam, p.x, p.y, p.z);
          if (!pr || pr.d < 0.25) continue;
          if (!zbVisible(pr.x, pr.y, pr.d, 0.22)) continue;
          trX[n] = pr.x; trY[n] = pr.y; trA[n] = 1 - age;
          n++;
        }
        if (n >= 2) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const retBoost = T.ph === 'back' ? 1.25 : 1.0;
          // Outer soft luminous trail
          ctx.beginPath();
          ctx.moveTo(trX[0], trY[0]);
          for (let i = 1; i < n; i++) ctx.lineTo(trX[i], trY[i]);
          ctx.lineWidth = 8.0 * retBoost;
          ctx.globalAlpha = 0.32 * retBoost;
          ctx.strokeStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
          ctx.stroke();
          // Crisp bright core flight streak
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.80 * retBoost;
          ctx.strokeStyle = st.core;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2D. Clean light flash & expanding shock-ring on bounce/hit (NO cartoon star bursts)
      if (S.fx && S.fx.length) {
        const st = (T && T.K && T.K.id && SHD_STYLE[T.K.id]) ? SHD_STYLE[T.K.id] : curShieldStyle();
        const col = st.aura;
        const stamp = (T && T.K && T.K.id === 'm64crown') ? STAMPS.frost
                    : (T && T.K && T.K.id === 'm64rose') ? STAMPS.storm
                    : (T && T.K && T.K.id === 'm64thorn') ? STAMPS.crimson
                    : STAMPS.great;
        for (let i = 0; i < S.fx.length; i++) {
          const f = S.fx[i];
          if (!f || f.k !== 'ping') continue;
          const a = now - f.t;
          if (a < 0 || a > 0.22) continue;
          const pr = project(cam, f.x, f.y, f.z);
          if (!pr || pr.d < 0.25 || !zbVisible(pr.x, pr.y, pr.d, 0.25)) continue;
          const k = a / 0.22;
          const sc = Math.min(2.6, 2.2 / pr.d);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // Clean soft flash at bounce impact
          const fs = (22 + 16 * (1 - k)) * sc;
          ctx.globalAlpha = (1 - k) * 0.52;
          ctx.drawImage(stamp, pr.x - fs * 0.5, pr.y - fs * 0.5, fs, fs);
          // Crisp expanding light ring
          const rr = (6 + 24 * k) * sc;
          ctx.globalAlpha = (1 - k) * 0.72;
          ctx.lineWidth = Math.max(1, 2.2 * (1 - k));
          ctx.strokeStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, rr, rr * 0.65, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          cnt('shdBounce');
        }
      }
    }

    M._drawShdThrow = drawShieldThrowArcAndBounce;
  }

  // =========================================================================
  // 3. SUBTLE WORLD OBJECT GLOWS (ZB-occluded, distance-faded, zero wall bleed)
  // =========================================================================
  if (K.obj) {
    // Reusable fixed-size pool of extra glowable special sprites captured from collectSprites
    const SPEC_MAX = 24;
    const specX = new Float32Array(SPEC_MAX);
    const specY = new Float32Array(SPEC_MAX);
    const specZ = new Float32Array(SPEC_MAX);
    const specR = new Float32Array(SPEC_MAX);
    const specA = new Float32Array(SPEC_MAX);
    const specK = new Array(SPEC_MAX);
    let specN = 0;

    function pickStampForRGB(gc) {
      if (!gc) return 'great';
      const r = gc[0], g = gc[1], b = gc[2];
      if (b > 200 && r < 140 && g < 190) return 'frost';
      if (b > 200 && r > 140) return 'storm';
      if (g > 200 && r < 120) return 'emerald';
      if (r > 210 && g < 100) return 'crimson';
      if (r > 210 && g > 100 && b < 110) return 'great';
      return 'brass';
    }

    function classifySpecialTex(tex) {
      if (!tex || typeof tex !== 'string') return null;
      if (tex === 'm21z_arch' || tex === 'm20_oath') return ['great', 0.95, 0.20];
      if (tex === 'm21z_candle') return ['ember', 0.50, 0.18];
      if (tex === 'p_anvil' || tex === 'p_throne' || tex === 'p_bell') return ['great', 0.72, 0.16];
      if (tex === 'p_cauldron') return ['emerald', 0.78, 0.20];
      if (tex.indexOf('shrine') >= 0 || tex.indexOf('altar') >= 0) return ['great', 0.90, 0.22];
      if (tex.indexOf('portal') >= 0 || tex.indexOf('exit') >= 0) return ['storm', 1.10, 0.24];
      if (tex.indexOf('chest') >= 0) return ['great', 0.75, 0.20];
      return null;
    }

    poll(() => {
      if (typeof collectSprites !== 'function') return false;
      if (collectSprites._fnds47obj) return true;
      const _cs = collectSprites;
      collectSprites = function (cam) {
        const Sp = _cs.apply(this, arguments);
        specN = 0;
        try {
          if (Sp && typeof G !== 'undefined' && G.state === 'play') {
            for (let i = 0; i < Sp.length && specN < SPEC_MAX; i++) {
              const s = Sp[i];
              if (!s || s.add || s.ent) continue;
              const info = classifySpecialTex(s.tex);
              if (!info) continue;
              specX[specN] = s.x;
              specY[specN] = s.y;
              specZ[specN] = s.z + (s.h || 0.7) * 0.52;
              specK[specN] = info[0];
              specR[specN] = info[1];
              specA[specN] = info[2];
              specN++;
            }
          }
        } catch (e) { fail('objCol', e); }
        return Sp;
      };
      cp(_cs, collectSprites);
      collectSprites._fnds47obj = 1;
      return true;
    }, 240);

    // 5-point ZB occlusion visibility test (0..1) so object glows NEVER bleed through walls
    function zbVis5(sx, sy, depth, radPx, tol) {
      if (typeof ZB === 'undefined' || typeof EW === 'undefined' || typeof EH === 'undefined') return 1;
      const rk = (typeof RK !== 'undefined' && RK) ? RK : 1;
      const cx = (sx * rk) | 0, cy = (sy * rk) | 0;
      const dr = Math.max(2, (radPx * 0.30 * rk) | 0);
      const dRef = depth - tol;
      let vis = 0;
      // Center
      if (cx >= 0 && cx < EW && cy >= 0 && cy < EH && ZB[cy * EW + cx] > dRef) vis++;
      // 4 cardinal points
      const xL = cx - dr, xR = cx + dr, yT = cy - dr, yB = cy + dr;
      if (xL >= 0 && xL < EW && cy >= 0 && cy < EH && ZB[cy * EW + xL] > dRef) vis++;
      if (xR >= 0 && xR < EW && cy >= 0 && cy < EH && ZB[cy * EW + xR] > dRef) vis++;
      if (cx >= 0 && cx < EW && yT >= 0 && yT < EH && ZB[yT * EW + cx] > dRef) vis++;
      if (cx >= 0 && cx < EW && yB >= 0 && yB < EH && ZB[yB * EW + cx] > dRef) vis++;
      return vis * 0.2;
    }

    function drawObjectGlows(ctx, cam) {
      if (typeof G === 'undefined' || G.state !== 'play' || typeof project !== 'function' || !cam) return;
      const t = G.t || 0;
      const W0 = (typeof W !== 'undefined') ? W : 480;
      const H0 = (typeof H !== 'undefined') ? H : 270;
      let drawn = 0;
      const MAX_GLOWS = 22;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const emit = (wx, wy, wz, stampKey, worldRad, baseAlpha, tol) => {
        if (drawn >= MAX_GLOWS) return;
        const pr = project(cam, wx, wy, wz);
        if (!pr || pr.d < 0.35 || pr.d > 14.5) return;
        const rad = worldRad * pr.s;
        if (rad < 3) return;
        if (pr.x + rad < 0 || pr.x - rad > W0 || pr.y + rad < 0 || pr.y - rad > H0) return;
        const vis = zbVis5(pr.x, pr.y, pr.d, rad, tol);
        if (vis <= 0) return;
        // Distance falloff: soft near-to-mid, fades smoothly by 14.5 tiles
        const df = pr.d < 1.2 ? Math.max(0.45, pr.d / 1.2) : Math.max(0, 1 - (pr.d - 1.2) / 13.3);
        const alpha = baseAlpha * vis * df;
        if (alpha < 0.015) return;
        const st = STAMPS[stampKey] || STAMPS.great;
        ctx.globalAlpha = alpha;
        const d2 = rad * 2;
        ctx.drawImage(st, pr.x - rad, pr.y - rad, d2, d2);
        drawn++;
        cnt('objGlow');
      };

      // 3A. Pickups (potions, gems, shards, keys, relics, chalices, lore, blueprints)
      if (G.pickups && typeof PICK !== 'undefined') {
        for (let i = 0; i < G.pickups.length && drawn < MAX_GLOWS; i++) {
          const p = G.pickups[i];
          if (!p || p.taken) continue;
          const D = PICK[p.type];
          const sk = pickStampForRGB(D && D.gc);
          const bob = Math.sin((p.t || t) * 3) * 0.05;
          const pul = 0.88 + 0.12 * Math.sin(t * 4.2 + p.x * 1.7);
          const isKeyOrRelic = (p.type === 'key' || p.type === 'exkey' || p.type === 'reliq' || p.type === 'spoils' || p.type === 'chalice' || p.type === 'exvault');
          emit(p.x, p.y, p.z + 0.24 + bob, sk, isKeyOrRelic ? 0.68 : 0.54, (isKeyOrRelic ? 0.38 : 0.30) * pul, 0.20);
        }
      }

      // 3B. Select world props (torches, braziers, candelabras, floating relics, sacred fonts)
      if (typeof LEVEL !== 'undefined' && LEVEL && LEVEL.props) {
        for (let i = 0; i < LEVEL.props.length && drawn < MAX_GLOWS; i++) {
          const pr = LEVEL.props[i];
          if (!pr) continue;
          if (pr.type === 'torch') {
            const fl = 0.90 + 0.10 * Math.sin(t * 14 + pr.x * 3.1 + pr.y);
            emit(pr.x, pr.y, pr.z + 0.26, pr.green ? 'emerald' : 'ember', 0.56 * fl, 0.26 * fl, 0.28);
          } else if (pr.type === 'brazier') {
            const fl = 0.90 + 0.10 * Math.sin(t * 11 + pr.x * 2.3);
            emit(pr.x, pr.y, 0.82, pr.green ? 'emerald' : 'fire', 0.92 * fl, 0.28 * fl, 0.30);
          } else if (pr.type === 'candelabra') {
            const fl = 0.92 + 0.08 * Math.sin(t * 10 + pr.y * 2.7);
            emit(pr.x, pr.y, 0.88, 'ember', 0.46 * fl, 0.16 * fl, 0.24);
          } else if (pr.type === 'relicfloat') {
            const pul = 0.88 + 0.12 * Math.sin(t * 3.0);
            emit(pr.x, pr.y, pr.z + 0.25, 'storm', 0.94, 0.34 * pul, 0.25);
          } else if (pr.type === 'font') {
            const pul = 0.90 + 0.10 * Math.sin(t * 2.2 + pr.x);
            emit(pr.x, pr.y, (pr.z || 0) + 0.45, 'sea', 0.78, 0.28 * pul, 0.25);
          }
        }
      }

      // 3C. Special shrines / arches / oath stones / portals / cauldrons / anvils
      for (let i = 0; i < specN && drawn < MAX_GLOWS; i++) {
        const pul = 0.90 + 0.10 * Math.sin(t * 2.8 + specX[i]);
        emit(specX[i], specY[i], specZ[i], specK[i], specR[i], specA[i] * pul, 0.28);
      }

      ctx.restore();
    }

    M._drawObjGlows = drawObjectGlows;
  }

  // =========================================================================
  // 4. Unified drawSlashes hook (runs AFTER fnds45/m63, BEFORE viewmodels)
  // =========================================================================
  if (K.shd || K.obj) {
    poll(() => {
      if (typeof drawSlashes !== 'function') return false;
      if (window.FNDS45 && FNDS45.on && FNDS45.k && FNDS45.k.vfx && !drawSlashes._fnds45) return false;
      if (drawSlashes._fnds47) return true;
      const _ds = drawSlashes;
      const wrap = function (ctx, cam, rdt) {
        const r = _ds.apply(this, arguments);
        try { if (K.obj && M._drawObjGlows) M._drawObjGlows(ctx, cam); } catch (e) { fail('objDraw', e); }
        try { if (K.shd && M._drawShdThrow) M._drawShdThrow(ctx, cam); } catch (e) { fail('shdDraw', e); }
        return r;
      };
      cp(_ds, wrap);
      wrap._fnds47 = 1;
      drawSlashes = wrap;
      return true;
    }, 240);
  }
})();
