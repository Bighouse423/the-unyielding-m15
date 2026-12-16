// fndS32b - LOOKS: every weapon / gauntlet set / shot looks sick, consistently. Same pixel art, same subtle glow language.
//   ?fndS32b=0        master switch (everything below off; the game is exactly 32a)
//   ?fndS32baura=0    faint aura around every gauntlet set (Baron + the 11 others), each in its own colour matching its weapon glow
//   ?fndS32brare=0    rarity auras: held blade + pick-card icon (FORGED faint, HALLOWED brighter, BLOODFORGED / LEGENDARY strongest, slow pulse)
//   ?fndS32banim=0    animation polish: anticipation pull-back, follow-through overshoot, settle, 2-frame smear ghosts at the hit,
//                     whip-tip crack flash, shield-bash flash, own swings for HALBERDS (wind-up twist sweeps + spin-chop) and
//                     HAMMERS (slow raise + slam, a pose per combo step, floor dust + shake). PURELY VISUAL (timing / hitboxes unchanged)
//   ?fndS32bfx=0      explosions / impacts: layered flash + colour bloom + floor light pop + debris + smoke + embers on every projectile
//                     death, crossbow / sidearm bolt hits (enemy + wall) and wrath-orb pickups. Halved on GFX lite, quartered on GFX off
//   ?fndS32bnew=0     3 new weapon types (stage 2+ pick pool; stage 1 and the stage 3/6 unlock offers untouched):
//                     REAPER SCYTHE (wide reaping sweep, drinks 1 HP per hit, 2/s cap), MORNING STAR (3rd blow stuns non-bosses .35s),
//                     GRAVE HAMMER (slow overhead slam, 3rd blow quakes: 12 dmg in 1.6 tiles + .4s stun, non-bosses)
//   ?fndS32bbal=0     the plain longsword (lowest DPS) hits +8% from stage 2 on; stage 1 is untouched
//   ?fndS32blabel=0   pick-card kind label: RAPIER -> THRUST BLADE (fixes 'VAMPIRE RAPIER / SWORD'), AXE, POLEARM, SCYTHE, MACE, WAR HAMMER
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS32b');
  const K = {}; for (const k of ['aura', 'rare', 'anim', 'fx', 'new', 'label', 'bal']) K[k] = !off && !z('fndS32b' + k);
  const M = window.FNDS32B = { on: !off, k: K, n: {}, err: [], v: 'fndS32b', booms: 0 };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 30) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const now = () => (typeof G !== 'undefined' && G.t) || performance.now() / 1000;
  const NEWK = { scythe: 1, mstar: 1, ghammer: 1 };
  const key = () => (P.wpn && P.wpn.sword) || 'base';

  // ---------------------------------------------------------------- cached glow sprites (built once per image+colour, never per frame)
  const GC = new WeakMap();
  function glowOf(img, col, div) {
    if (!img || !img.width) return null;
    let m = GC.get(img); if (!m) GC.set(img, m = {});
    const k = col + '|' + (div || 3); if (m[k]) return m[k];
    const w = img.width, h = img.height, mk = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const s = mk(w, h), x = s.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, w, h);
    const d = div || 3, t = mk(Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d))), tx = t.getContext('2d'); tx.imageSmoothingEnabled = true; tx.drawImage(s, 0, 0, t.width, t.height);
    const o = mk(w, h), ox = o.getContext('2d'); ox.imageSmoothingEnabled = true; for (const q of [[-2, 0], [2, 0], [0, -2], [0, 2], [0, 0]]) ox.drawImage(t, q[0], q[1], w, h);
    cnt('glowBuilt'); return (m[k] = o);
  }
  M.glowOf = glowOf;
  // one prototype hook: images in AURA get their cached glow drawn underneath (additive) - one WeakMap lookup per drawImage call
  const AURA = new WeakMap(); M.AURA = AURA; const KEYB = new WeakMap();
  const pulse = () => 0.8 + 0.3 * Math.sin(now() * 2.4);
  const DI = CanvasRenderingContext2D.prototype.drawImage;
  if (K.aura || K.rare) CanvasRenderingContext2D.prototype.drawImage = function (img) {
    const a = AURA.get(img);
    if (a && a.a > 0 && a.g && this.globalCompositeOperation === 'source-over') {
      try { const ga = this.globalAlpha; this.globalAlpha = ga * a.a * (a.p ? pulse() : 1); this.globalCompositeOperation = 'lighter'; const args = Array.prototype.slice.call(arguments); args[0] = a.g; DI.apply(this, args); this.globalAlpha = ga; this.globalCompositeOperation = 'source-over'; } catch (e) { fail('di', e); }
    }
    return DI.apply(this, arguments);
  };

  // ---------------------------------------------------------------- gauntlet auras (colour per set, matching its trim / gems / weapon glow)
  const HAND = ['vm_larm', 'vm_larm3d', 'vm_lfist', 'vm_lgrip', 'vm_ls3d', 'vm_lw3d', 'vm_rarm', 'vm_rarm3d', 'vm_rh3d', 'vm_rhand'];
  const OCOL = { baron: '#ffb850', bone: '#9ad4ff', blood: '#ff3a58', void: '#b070ff', warden: '#ffac40', s32leather: '#ff9a50', s32chain: '#b8d4ff', s32plate: '#eef2ff', s32bone: '#c8ffd0', s32crimson: '#ff2848', s32gilded: '#ffd848', s32obsidian: '#a050ff' };
  M.OCOL = OCOL;
  if (K.aura) poll(() => {
    if (typeof Engine === 'undefined' || !Engine.imgs.vm_rh3d || !Engine.imgs.vm_rh3d.width) return false;
    const tick = () => { try {
      const o = (window.M9 && M9.outfit) || 'baron', col = OCOL[o] || OCOL.baron;
      for (const n of HAND) { const im = Engine.imgs[n]; if (!im || !im.width) continue; const a = AURA.get(im); if (a && a.o === o) continue; AURA.set(im, { g: glowOf(im, col, 3), a: 0.30, o }); cnt('auraSet'); }
    } catch (e) { fail('aura', e); } };
    tick(); setInterval(tick, 500); M.auraOn = 1; return true;
  }, 1500);

  // ---------------------------------------------------------------- rarity tiers
  const TCOL = { forged: ['#e0b080', 0.16, 0], hallow: ['#d8f2ff', 0.26, 0], blood: ['#ff3050', 0.34, 1], legend: ['#ffd040', 0.34, 1] };
  M.TCOL = TCOL;
  let htF = -1, htV = null;
  function heldTier() {
    const fr = typeof G !== 'undefined' ? G.t : 0; if (fr === htF) return htV; htF = fr; return (htV = heldTier0()); }
  function heldTier0() {
    try {
      const F = window.FNDS32; if (F && F.on && F.cur) { const c = F.cur(); if (c && F.WMT[c]) return F.WMT[c].t; }
      const k = key(); if (k === 'void' || k === 'voidhal' || (P.mods && (P.mods.m20halberd || P.mods.voidhal))) return 'legend';
    } catch (e) { } return null;
  }
  function cardTier(name) {
    try {
      const at = name.indexOf('@'); if (at > 0) { const F = window.FNDS32, A = F && F.WMT && F.WMT[name.slice(at + 1)]; if (A) return A.t; }
      const u = UPG.find(q => q.icon === name && q.kind === 'WEAPON'); if (u && u.r === 'legendary') return 'legend';
    } catch (e) { } return null;
  }
  M.heldTier = heldTier; M.cardTier = cardTier;

  // ---------------------------------------------------------------- new weapons: art
  const ART = window.FNDS32BART || {};
  let artN = 0;
  if (K.new) for (const n in ART) { const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); Engine.imgs[n] = c; Engine.tex[n] = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }; artN++; M.art = artN; } catch (e) { fail('art', e); } }; im.src = 'data:image/png;base64,' + ART[n]; }

  // ---------------------------------------------------------------- poses (visual only; the hit still lands at SWING[step].hitAt)
  const R0 = [0, 408, 216, -0.72, 1];
  const SCY = [
    [R0, [0.20, 470, 190, 0.9, 1.0], [0.36, 480, 178, 1.2, 1.04], [0.48, 300, 170, -0.6, 1.16], [0.62, 120, 210, -2.0, 1.1], [0.80, 100, 232, -2.2, 1.0], [1, 408, 216, -0.72, 1]],
    [R0, [0.20, 170, 186, -1.5, 1.0], [0.36, 140, 176, -1.9, 1.04], [0.48, 300, 160, 0.2, 1.16], [0.62, 460, 200, 1.75, 1.1], [0.80, 476, 228, 2.0, 1.0], [1, 408, 216, -0.72, 1]],
    [R0, [0.24, 380, 130, 0.4, 1.04], [0.42, 340, 90, 0.7, 1.1], [0.52, 260, 170, -0.4, 1.26], [0.66, 200, 270, -1.3, 1.2], [0.82, 240, 290, -1.45, 1.1], [1, 408, 216, -0.72, 1]],
  ];
  // hammers (Grave Hammer + Bell-Clapper Maul + Forgefather's Hammer): slow raise, slam; a different pose per combo step.
  // hit lands at SWING hitAt (.40/.40/.48): the head reaches the floor right at it.
  const HAM = [
    [R0, [0.14, 424, 168, -0.2, 1.0], [0.28, 432, 92, 0.42, 1.06], [0.34, 426, 80, 0.5, 1.08], [0.42, 330, 236, -1.0, 1.26], [0.52, 314, 300, -1.32, 1.22], [0.70, 352, 270, -1.1, 1.1], [0.86, 396, 232, -0.85, 1.02], [1, 408, 216, -0.72, 1]],
    [R0, [0.14, 452, 196, 0.5, 0.98], [0.28, 486, 150, 1.25, 1.04], [0.34, 490, 140, 1.4, 1.06], [0.42, 300, 210, -0.9, 1.24], [0.52, 220, 286, -1.75, 1.2], [0.70, 280, 270, -1.45, 1.08], [0.86, 380, 234, -0.9, 1.02], [1, 408, 216, -0.72, 1]],
    [R0, [0.16, 410, 180, -0.3, 1.02], [0.30, 404, 80, 0.55, 1.1], [0.40, 398, 56, 0.72, 1.14], [0.48, 300, 236, -1.1, 1.34], [0.58, 282, 322, -1.48, 1.28], [0.76, 340, 280, -1.15, 1.1], [0.90, 396, 230, -0.8, 1.02], [1, 408, 216, -0.72, 1]],
  ];
  // halberds (Stormspire + Void Halberd): two-handed horizontal sweeps with a wind-up twist; the 3rd blow is a full spin into an overhead chop
  const TAU = Math.PI * 2;
  const HALP = [
    [R0, [0.18, 470, 206, 1.1, 0.95], [0.30, 488, 198, 1.55, 0.9], [0.36, 486, 194, 1.65, 0.92], [0.42, 300, 168, -0.3, 1.2], [0.52, 120, 204, -1.9, 1.12], [0.68, 82, 228, -2.3, 1.0], [0.86, 330, 222, -1.0, 1.0], [1, 408, 216, -0.72, 1]],
    [R0, [0.18, 170, 196, -1.55, 0.95], [0.30, 132, 186, -1.95, 0.9], [0.36, 128, 184, -2.0, 0.92], [0.42, 290, 160, 0.1, 1.2], [0.52, 462, 200, 1.75, 1.12], [0.68, 492, 226, 2.15, 1.0], [0.86, 440, 220, 0.4, 1.0], [1, 408, 216, -0.72 + TAU * 0, 1]],
    [R0, [0.14, 404, 160, 0.5, 1.0], [0.26, 384, 120, 2.1, 1.0], [0.36, 366, 92, 3.7, 1.04], [0.44, 348, 84, 4.4, 1.1], [0.50, 300, 214, 4.75, 1.32], [0.58, 282, 296, 5.0, 1.26], [0.76, 340, 262, 5.25, 1.08], [1, 408, 216, -0.72 + TAU, 1]],
  ];
  M.HALP = HALP;
  const isHal = () => !!(P.wpn && P.wpn.sword === 'storm' && P.mods && (P.mods.m20halberd || P.mods.voidhal));
  const isHam = () => { const w = key(); return w === 'ghammer' || (w === 'great' && P.mods && P.mods.m20maul) || (w === 'fire' && P.mods && P.mods.m20forge); };
  M.isHal = isHal; M.isHam = isHam;
  M.SCY = SCY; M.HAM = HAM;
  const clamp = (v, a) => Math.max(-a, Math.min(a, v));
  poll(() => {
    if (typeof samplePose !== 'function' || typeof SWK === 'undefined' || typeof SWING === 'undefined' || !window.FNDS32 || (FNDS32.on && !FNDS32.spdHooked)) return false;
    const _sp = samplePose;
    samplePose = function (keys, t) {
      let k2 = keys;
      try { if (P.sw && keys === SWK[P.sw.step]) { const w = key(); if (K.new && w === 'scythe') k2 = SCY[P.sw.step]; else if (K.anim && isHam()) { k2 = HAM[P.sw.step]; cnt('poseHam'); } else if (K.anim && isHal()) { k2 = HALP[P.sw.step]; cnt('poseHal'); } } } catch (e) { }
      const r = _sp.call(this, k2, t);
      if (!K.anim || !P.sw || !r || !k2 || !k2[0] || k2[0][1] !== 408 || k2[0][2] !== 216) return r;
      try {
        const S = SWING[P.sw.step], h = S.hitAt, o = r.slice();
        if (t < h) { const u = t / h, b = Math.max(0, Math.sin(Math.PI * Math.min(1, u / 0.8))); const v = _sp.call(this, k2, Math.min(1, h)); const dx = v[0] - r[0], dy = v[1] - r[1];
          o[0] -= clamp(dx * 0.08 * b, 10); o[1] -= clamp(dy * 0.08 * b, 8); o[2] -= clamp((v[2] - r[2]) * 0.06 * b, 0.08); o[3] *= 1 - 0.035 * b; }
        else if (t < h + 0.3) { const u = (t - h) / 0.3, f = Math.sin(Math.PI * u); const v = _sp.call(this, k2, Math.min(1, t + 0.03));
          o[0] += clamp((v[0] - r[0]) * 1.2 * f, 18); o[1] += clamp((v[1] - r[1]) * 1.2 * f, 14); o[2] += clamp((v[2] - r[2]) * 1.2 * f, 0.14); o[3] *= 1 + 0.05 * f; }
        else { const u = (t - h - 0.3) / Math.max(0.05, 0.7 - h); o[2] += 0.03 * Math.sin(u * Math.PI * 2) * Math.max(0, 1 - u); }
        cnt('pose'); return o;
      } catch (e) { fail('pose', e); return r; }
    };
    cp(_sp, samplePose); M.poseHooked = 1; return true;
  }, 9000);

  // ---------------------------------------------------------------- held blade: rarity aura + smear ghosts (outermost drawRot)
  const prev = [];
  poll(() => {
    if (typeof drawRot !== 'function' || typeof SWSPR === 'undefined' || !window.FNDS32 || (FNDS32.on && !FNDS32.spdHooked)) return false;
    const _dr = drawRot;
    drawRot = function (ctx, img) {
      try {
        if (img && !arguments[9] && typeof P !== 'undefined' && P.wpn) {
          let bl = KEYB.get(img);
          if (bl === undefined) { const ks = key(); bl = null; for (const kk in SWSPR) { const q = SWSPR[kk]; if (q && (img === Engine.imgs[q[0]] || img === Engine.imgs[q[1]])) { bl = q[0]; break; } } if (bl === null) { const F0 = window.FNDS32; if (F0 && F0.on && F0.recol && img.width === 88) { for (const kk in SWSPR) { const q = SWSPR[kk], bi = q && Engine.imgs[q[0]]; if (!bi) continue; for (const mk in (F0.WMT || {})) { try { if (F0.recol(bi, mk) === img) { bl = q[0]; break; } } catch (e) { } } if (bl) break; } } } KEYB.set(img, bl); }
          if (bl) {
            if (K.rare) { const t = heldTier(), T = t && TCOL[t];
              const set = im => { if (!im) return; const a = AURA.get(im); if (T) { if (!a || a.t !== t) AURA.set(im, { g: glowOf(im, T[0], 3), a: T[1], p: T[2], t }); else { a.a = T[1]; a.p = T[2]; } } else if (a) a.a = 0; };
              set(img); const F = window.FNDS32, c = F && F.on && F.cur && F.cur(); if (c && F.recol) { try { set(F.recol(Engine.imgs[bl] || img, c)); } catch (e) { } } }
            if (K.anim && P.sw) { const S = SWING[P.sw.step], ph = P.sw.t / S.dur, A = arguments;
              if (ph > S.hitAt - 0.1 && ph < S.hitAt + 0.14 && prev.length) { const tc = (typeof SWTRAIL !== 'undefined' && SWTRAIL[key()] && SWTRAIL[key()][1]) || '#f0dcff', g = glowOf(img, tc, 2), al = (A[8] === undefined ? 1 : A[8]);
                for (let i = 0; i < prev.length; i++) { const q = prev[i]; _dr.call(this, ctx, g, A[2], A[3], q[0], q[1], q[2], q[3], al * (i ? 0.16 : 0.32), 'lighter', A[10] === undefined ? 1 : A[10]); }
                cnt('smear'); }
              prev.unshift([A[4], A[5], A[6], A[7]]); if (prev.length > 2) prev.length = 2; } else prev.length = 0;
          }
        }
      } catch (e) { fail('dr', e); }
      return _dr.apply(this, arguments);
    };
    cp(_dr, drawRot); M.drHooked = 1; return true;
  }, 9200);

  // ---------------------------------------------------------------- pick cards: icon aura + kind label
  let lastIcon = '';
  poll(() => {
    if (typeof drawIcon !== 'function' || typeof text !== 'function' || typeof UPG === 'undefined') return false;
    const _di = drawIcon;
    drawIcon = function (ctx, name, cx, cy, maxW, maxH) {
      lastIcon = name;
      try { if (K.rare && typeof G !== 'undefined' && G.state === 'pick' && maxW >= 100 && maxW >= 100) { const t = cardTier(name), T = t && TCOL[t]; const base = Engine.imgs[name] || Engine.imgs[String(name).split('@')[0]];
        if (T && base && base.width) { let k = Math.min(maxW / base.width, maxH / base.height); if (k >= 1) k = Math.floor(k); else k = Math.max(0.25, k); const w = Math.round(base.width * k * 1.14), h = Math.round(base.height * k * 1.14);
          const g = glowOf(base, T[0], 2.5), ga = ctx.globalAlpha, op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ga * Math.min(1, T[1] * 2.4) * (T[2] ? pulse() : 1); DI.call(ctx, g, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h); ctx.globalAlpha = ga; ctx.globalCompositeOperation = op; cnt('cardAura_' + t); } } } catch (e) { fail('di2', e); }
      return _di.apply(this, arguments);
    };
    cp(_di, drawIcon);
    if (K.label) { const LBL = { ic_rapier: 'THRUST BLADE', ic_axe: 'AXE', ic_m20halberd: 'POLEARM', ic_voidhalberd: 'POLEARM', ic_m20trident: 'POLEARM', ic_s32b_scythe: 'SCYTHE', ic_s32b_mstar: 'MACE', ic_s32b_ghammer: 'WAR HAMMER' };
      const _tx = text; text = function (ctx, str) { if (str === 'SWORD' && typeof G !== 'undefined' && G.state === 'pick') { const b = String(lastIcon).split('@')[0]; if (LBL[b]) { const a = Array.prototype.slice.call(arguments); a[1] = LBL[b]; cnt('label'); return _tx.apply(this, a); } } return _tx.apply(this, arguments); }; cp(_tx, text); }
    M.cardHooked = 1; return true;
  }, 9300);

  // ---------------------------------------------------------------- explosions / impacts
  const FL = []; M.FL = FL;
  const hex = c => { if (Array.isArray(c)) return c; const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c || ''); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 170, 80]; };
  function boom(x, y, z, col, sz) {
    if (!K.fx || typeof addP !== 'function') return;
    const q = (typeof GFX !== 'undefined' ? GFX.q : 2), sc = q >= 2 ? 1 : q === 1 ? 0.5 : 0.25; sz = sz || 1;
    const c = hex(col), fz = (typeof floorAt === 'function' ? floorAt(x, y) : 0);
    if (FL.length < 24) FL.push({ x, y, z, fz, c, t: 0, sz, q });
    const C = (typeof RGB === 'function') ? RGB(c[0], c[1], c[2]) : c, W = (typeof RGB === 'function') ? RGB(255, 240, 210) : [255, 240, 210], S = (typeof RGB === 'function') ? RGB(70, 60, 66) : [70, 60, 66];
    const R = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < Math.round(9 * sc * sz); i++) addP({ k: 'spark', x, y, z, vx: R(-2.4, 2.4) * sz, vy: R(-2.4, 2.4) * sz, vz: R(0.6, 2.8), size: R(0.025, 0.05), col: i % 3 ? C : W, life: R(0.25, 0.5) });
    for (let i = 0; i < Math.round(5 * sc * sz); i++) addP({ k: 'ember', x, y, z, vx: R(-1, 1), vy: R(-1, 1), vz: R(0.5, 1.4), size: R(0.03, 0.05), col: C, life: R(0.4, 0.8) });
    for (let i = 0; i < Math.max(1, Math.round(3 * sc * sz)); i++) addP({ k: 'smoke', x: x + R(-0.1, 0.1), y: y + R(-0.1, 0.1), z, vx: R(-0.3, 0.3), vy: R(-0.3, 0.3), vz: R(0.2, 0.6), size: R(0.12, 0.2) * sz, col: S, life: R(0.6, 1.0) });
    M.booms++; cnt('boom');
  }
  M.boom = boom;
  if (K.fx) poll(() => {
    if (typeof collectSprites !== 'function' || typeof updateProjectiles !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { if (FL.length && S0 && S0.push) { const dt = 1 / 60;
        for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i]; const age = now() - (f.t0 || (f.t0 = now())); if (age > 0.45) { FL.splice(i, 1); continue; }
          const a = 1 - age / 0.45, s = f.sz;
          if (age < 0.14) { const w = (0.7 + age * 6) * s; S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z - w / 2, w, h: w, add: true, alpha: 1.0 * (1 - age / 0.14), lit: false, tint: [255, 250, 235, 1] }); }
          { const w = (1.3 + age * 4) * s; S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z - w / 2, w, h: w, add: true, alpha: 0.8 * a * a, lit: false, tint: [f.c[0], f.c[1], f.c[2], 1] }); }
          if (f.q >= 1) { const w = (2.6 + age * 4) * s; S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.fz + 0.02, w, h: 0.3, add: true, alpha: 0.55 * a, lit: false, tint: [f.c[0], f.c[1], f.c[2], 1] }); }
        } } } catch (e) { fail('cs', e); }
      return S0;
    };
    cp(_cs, collectSprites);
    const PCOL = { fireball: [255, 140, 40], bloodwave: [255, 40, 60], wisp: [120, 255, 170], web: [220, 220, 230], m38hook: [200, 200, 210] };
    const _up = updateProjectiles;
    updateProjectiles = function () {
      const live = []; try { for (const p of G.projectiles) if (!p.dead) live.push(p); } catch (e) { }
      const r = _up.apply(this, arguments);
      try { for (const p of live) if (p.dead && p.life > 0 && p.type !== 'm38hook') { const c = p.col ? hex(p.col) : PCOL[p.type] || [255, 150, 60]; boom(p.x, p.y, p.z, c, p.type === 'web' ? 0.5 : p.type === 'bloodwave' ? 1.1 : 0.8); } } catch (e) { fail('up', e); }
      return r;
    };
    cp(_up, updateProjectiles);
    // hitscan bolts: enemy hits via damageEnemy src 'pistol', wall hits = the sparks the shot itself throws
    let firing = 0;
    const wrapFire = nm => { const f = window[nm]; if (typeof f !== 'function') return; const w = function () { firing++; try { return f.apply(this, arguments); } finally { firing--; } }; cp(f, w); window[nm] = w; };
    try { const _f = fireCrossbow; fireCrossbow = function () { firing++; try { return _f.apply(this, arguments); } finally { firing--; } }; cp(_f, fireCrossbow); } catch (e) { fail('xb', e); }
    try { const _f = firePistol; firePistol = function () { firing++; try { return _f.apply(this, arguments); } finally { firing--; } }; cp(_f, firePistol); } catch (e) { fail('fp', e); }
    const _spk = sparks; sparks = function (x, y, z) { const r = _spk.apply(this, arguments); try { if (firing) boom(x, y, z, (P.wpn && P.wpn.ranged === 'crossbow') ? [200, 190, 255] : [255, 210, 120], 0.7); } catch (e) { } return r; }; cp(_spk, sparks);
    M.hitscan = wrapFire; M.fxHooked = 1; return true;
  }, 9400);
  // wrath orb pickup pops
  if (K.fx) poll(() => { if (typeof PICK === 'undefined' || !PICK.m11wrath || !PICK.m11wrath.f) return false; const f0 = PICK.m11wrath.f; PICK.m11wrath.f = function () { const r = f0.apply(this, arguments); try { boom(P.x + Math.cos(P.ang) * 0.5, P.y + Math.sin(P.ang) * 0.5, (typeof eyeZ === 'function' ? eyeZ() : 0.6) - 0.4, [255, 50, 80], 1.2); cnt('wrathPop'); } catch (e) { } return r; }; return true; }, 9500);

  // ---------------------------------------------------------------- damage-side hooks: pistol impact booms, new-weapon quirks
  poll(() => {
    if (typeof damageEnemy !== 'function' || typeof swordHit !== 'function' || typeof enemiesInArc !== 'function' || typeof whipResolve !== 'function' || !window.FNDS32 || (FNDS32.on && !FNDS32.spdHooked)) return false;
    const _de = damageEnemy;
    let lsT = -9;
    damageEnemy = function (e, dmg, o) {
      const r = _de.apply(this, arguments);
      try {
        if (K.fx && o && o.src === 'pistol' && e) boom(e.x, e.y, e.z + e.h * 0.55, hex(o.col || '#e8d0ff'), 0.9);
        if (K.new && o && o.src === 'sword' && e) { const w = key();
          if (w === 'scythe' && now() - lsT >= 0.5 && P.hp > 0 && P.hp < P.maxhp) { lsT = now(); P.hp = Math.min(P.maxhp, P.hp + 1); cnt('scyHeal'); try { dmgNum(P.x + Math.cos(P.ang) * 0.6, P.y + Math.sin(P.ang) * 0.6, (typeof eyeZ === 'function' ? eyeZ() : 0.6) - 0.1, '+1', '#80ffb0'); } catch (er) { } }
          if (w === 'mstar' && P.sw && P.sw.step === 2 && e.alive && !(e.d && e.d.boss)) { e.stun = Math.max(e.stun || 0, 0.35); cnt('msStun'); try { dmgNum(e.x, e.y, e.z + e.h + 0.4, 'STUN', '#ffd080'); } catch (er) { } }
        }
      } catch (e2) { fail('de', e2); }
      return r;
    };
    cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
    const _sh = swordHit;
    swordHit = function (step) {
      const r = _sh.apply(this, arguments);
      try { if (K.anim && isHam() && !G.finisher && !(K.new && step === 2 && key() === 'ghammer')) { const fw = { x: Math.cos(P.ang), y: Math.sin(P.ang) }, cx = P.x + fw.x * 1.2, cy = P.y + fw.y * 1.2, fz = (typeof floorAt === 'function' ? floorAt(cx, cy) : 0), q = (typeof GFX !== 'undefined' ? GFX.q : 2), n = q >= 2 ? 14 : q === 1 ? 7 : 3, D = (typeof RGB === 'function') ? RGB(150, 130, 110) : [150, 130, 110];
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 0.8 + Math.random() * 1.6; addP({ k: 'dust', x: cx, y: cy, z: fz + 0.05, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0.3 + Math.random() * 0.6, size: 0.08 + Math.random() * 0.08, col: D, life: 0.5 + Math.random() * 0.4 }); }
        G.shake += step === 2 ? 4 : 2.5; if (FL.length < 24) FL.push({ x: cx, y: cy, z: fz + 0.1, fz, c: [220, 190, 150], t: 0, sz: 0.8, q: 1 }); cnt('slamDust'); } } catch (e) { fail('dust', e); }
      try { if (K.new && step === 2 && key() === 'ghammer' && !G.finisher) { const fw = { x: Math.cos(P.ang), y: Math.sin(P.ang) }, cx = P.x + fw.x * 1.1, cy = P.y + fw.y * 1.1;
        let n = 0; for (const e of G.enemies) { if (!e.alive || Math.hypot(e.x - cx, e.y - cy) > 1.6) continue; _de.call(this, e, 12 * (P.mods.sword || 1), { dx: (e.x - cx), dy: (e.y - cy), dz: 0.4, kb: 1.2, src: 'quake' }); if (e.alive && !(e.d && e.d.boss)) e.stun = Math.max(e.stun || 0, 0.4); n++; }
        G.shake += 4; boom(cx, cy, (typeof floorAt === 'function' ? floorAt(cx, cy) : 0) + 0.1, [120, 240, 255], 1.3); try { SFX.play('heavy', 0.7); } catch (er) { } cnt('quake'); M.quakeHits = (M.quakeHits || 0) + n; } } catch (e) { fail('sh', e); }
      return r;
    };
    cp(_sh, swordHit);
    const _eia = enemiesInArc;
    enemiesInArc = function (range, arc) { try { if (K.new && P.sw) { const w = key(); if (w === 'scythe') return _eia.call(this, range * 1.15, arc * 1.5); if (w === 'mstar') return _eia.call(this, range, arc * 1.2); if (w === 'ghammer') return _eia.call(this, range * 1.1, arc * 1.25); } } catch (e) { } return _eia.apply(this, arguments); };
    cp(_eia, enemiesInArc);
    // whip-tip crack + shield bash flash (visual)
    const _wr = whipResolve; whipResolve = function () { const r = _wr.apply(this, arguments); try { if (K.anim && K.fx) { const a = P.ang, d = 2.2; const wc = { blood: [255, 40, 60], fire: [255, 140, 40], chain: [220, 220, 240] }[P.wpn && P.wpn.whip] || [190, 140, 255]; const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d, zz = (typeof eyeZ === 'function' ? eyeZ() : 0.6) - 0.2; if (FL.length < 24) FL.push({ x, y, z: zz, fz: (typeof floorAt === 'function' ? floorAt(x, y) : 0), c: wc, t: 0, sz: 0.45, q: 0 }); cnt('crack'); } } catch (e) { } return r; }; cp(_wr, whipResolve);
    if (typeof bashResolve === 'function') { const _br = bashResolve; bashResolve = function () { const r = _br.apply(this, arguments); try { if (K.anim && K.fx) { const a = P.ang, x = P.x + Math.cos(a) * 0.9, y = P.y + Math.sin(a) * 0.9; if (FL.length < 24) FL.push({ x, y, z: (typeof eyeZ === 'function' ? eyeZ() : 0.6) - 0.3, fz: (typeof floorAt === 'function' ? floorAt(x, y) : 0), c: [255, 220, 140], t: 0, sz: 0.7, q: 1 }); cnt('bash'); } } catch (e) { } return r; }; cp(_br, bashResolve); }
    M.dmgHooked = 1; return true;
  }, 9600);

  // ---------------------------------------------------------------- new weapons: stats + cards
  if (K.new) poll(() => {
    if (typeof SWSPR === 'undefined' || typeof SWSPD === 'undefined' || typeof SWDMG === 'undefined' || typeof UPG === 'undefined' || typeof RUN === 'undefined' || !window.FNDS32 || (FNDS32.on && !FNDS32.spdHooked)) return false;
    const DEF = {
      scythe: { spr: 'vm_s32b_scythe', trail: ['#50ff9a', '#e0fff0'], dmg: 1.25, spd: 0.92, id: 's32scythesword', name: 'REAPER SCYTHE', icon: 'ic_s32b_scythe',
        desc: 'Wide reaping sweeps (+50% arc, +15% reach). 25% heavier. Hits drink 1 HP (2/s).' },
      mstar: { spr: 'vm_s32b_mstar', trail: ['#ff7040', '#ffe0c0'], dmg: 1.45, spd: 0.80, id: 's32mstarsword', name: 'MORNING STAR', icon: 'ic_s32b_mstar',
        desc: '45% heavier, 20% slower. The 3rd blow STUNS foes 0.35s (not bosses).' },
      ghammer: { spr: 'vm_s32b_ghammer', trail: ['#50e8ff', '#e0fcff'], dmg: 1.65, spd: 0.66, id: 's32ghammersword', name: 'GRAVE HAMMER', icon: 'ic_s32b_ghammer',
        desc: 'Slow overhead slams, 65% heavier. 3rd blow QUAKES: 12 dmg nearby + stun.' },
    };
    M.DEF = DEF;
    const F = window.FNDS32;
    for (const k in DEF) { const D = DEF[k];
      SWSPR[k] = [D.spr, D.spr + '_glow']; if (typeof SWTRAIL !== 'undefined') SWTRAIL[k] = D.trail; SWDMG[k] = D.dmg;
      let base = D.spd; Object.defineProperty(SWSPD, k, { configurable: true, enumerable: true, get() { let s = base; try { const c = F && F.on && F.k && F.k.forge && F.cur ? F.cur() : null; if (c && F.WMT[c.mat]) s *= F.WMT[c.mat].spd; } catch (e) { } return s; }, set(v) { base = v; } });
      if (!UPG.some(u => u.id === D.id)) UPG.push({ id: D.id, kind: 'WEAPON', slot: 'sword', r: 'epic', name: D.name, icon: D.icon, desc: D.desc, s32b: 1,
        ok: () => RUN.stage >= 2 && P.wpn.sword !== k,
        take() { P.wpn.sword = k; for (const m of ['m20trident', 'm20halberd', 'm20spade', 'm20maul', 'm20forge', 'voidhal']) if (P.mods) P.mods[m] = 0; cnt('take_' + k); } });
    }
    // reforge card shows the held new weapon's icon
    try { const _rc = rollChoices; rollChoices = function () { const out = _rc.apply(this, arguments); try { const w = key(); if (DEF[w] && Array.isArray(out)) for (const u of out) if (u && u.id === 's32reforge' && /^vm_sword2/.test(u.icon)) u.icon = DEF[w].icon + (u.icon.indexOf('@') > 0 ? u.icon.slice(u.icon.indexOf('@')) : ''); } catch (e) { } return out; }; cp(_rc, rollChoices); } catch (e) { fail('rc', e); }
    M.newOn = 1; return true;
  }, 9700);
  // ---------------------------------------------------------------- balance: the plain longsword is the lowest DPS; from stage 2 it gets +8% (stage 1 untouched)
  if (K.bal) poll(() => {
    if (typeof SWDMG === 'undefined' || typeof RUN === 'undefined') return false;
    let b0 = SWDMG.base || 1; Object.defineProperty(SWDMG, 'base', { configurable: true, enumerable: true, get() { try { return b0 * (RUN.on && RUN.stage >= 2 ? 1.08 : 1); } catch (e) { return b0; } }, set(v) { b0 = v; } });
    M.balOn = 1; return true;
  }, 9800);
})();
