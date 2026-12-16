// ===== fndS32 (owner t776u/t777u/t778u): weapon variety + armor hands. Master ?fndS32=0 = fndS31a exactly.
// Parts (each =0 turns that one off):
//   ?fndS32forge=0  FORGED VARIANTS: about 60% of the sword cards you are offered come forged in a material (IRON, BONE, SILVER,
//                   VERDIGRIS, GILDED, BLOODSTEEL, OBSIDIAN): own name, rarity banner (FORGED / HALLOWED / BLOODFORGED), recoloured blade
//                   + icon, and a small quirk inside +-4% DPS. Sometimes a relic card is swapped for a REFORGE of the sword you hold.
//                   The base card's unlock + take() still run, so stage 3 / 6 unlocks and saves are untouched.
//   ?fndS32tint=0   material recolour of the held blade and the card icon (stats still apply).
//   ?fndS32rapier=0 rapier (+ trident) thrusts: stab poses instead of slashes, narrow long-reach hitbox. Same timing and damage.
//   ?fndS32halberd=0 Stormspire halberd: slower wind-up, wide sweep with +30% reach/arc, x1.3 damage, slower recovery, heavy thud + kick.
//   ?fndS32blood=0  blood whip spray: a blood arc + droplets along the lash, red splatter on every foe the spray touches.
//   ?fndS32bheal=0  blood whip spray heal: 1% max HP per foe sprayed, x1.25 per extra foe, 5% cap per lash; bosses 0.5% (2% lash cap).
//   ?fndS32armor=0  seven new gauntlet sets in GARB (palette + surface pattern on the same art, same poses), unlocked by existing feats.
//   ?fndS32uniq=0   every weapon family gets its own hit particles and a small tell (see UNIQ below). No damage changes.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS32');
  const K = {}; for (const k of ['forge', 'tint', 'rapier', 'halberd', 'blood', 'bheal', 'armor', 'uniq']) K[k] = !off && !z('fndS32' + k);
  const M = window.FNDS32 = { on: !off, k: K, n: {}, err: [], v: 'fndS32a', heal: 0 };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 30) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const play = () => typeof G !== 'undefined' && G.state === 'play';
  const R01 = () => Math.random();
  const halb = () => !!(P.wpn && P.wpn.sword === 'storm' && P.mods && P.mods.m20halberd);
  const skey = () => (P.wpn && P.wpn.sword || 'base') + (P.mods && P.mods.m20halberd ? '+h' : '') + (P.mods && P.mods.m20trident ? '+t' : '');

  // ---------------------------------------------------------------- sounds (lazy, own bus, like fndS30)
  let A = null, sndLoad = 0;
  function graph() { if (A) return A; if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.master) return null; A = { ctx: SFX.ctx, buf: {} }; A.bus = A.ctx.createGain(); A.bus.gain.value = 1; A.bus.connect(SFX.sfxBus || SFX.master); return A; }
  function loadSnd() {
    if (sndLoad || !graph()) return; sndLoad = 1;
    const go = () => { const S = window.FNDS32S || {}; for (const n of Object.keys(S)) { try { const b = atob(S[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); A.ctx.decodeAudioData(u.buffer, x => { A.buf[n] = x; cnt('dec'); }, er => fail('dec ' + n, er)); } catch (e) { fail('b64', e); } } try { delete window.FNDS32S; } catch (e) { } };
    if (window.FNDS32S) { go(); return; }
    const s = document.createElement('script'); s.src = 'js/fnds32snd.js?v=fndS32a'; s.onload = go; s.onerror = () => fail('snd', 'load'); document.head.appendChild(s);
  }
  function snd(n, g) { try { if (!graph()) return false; loadSnd(); const b = A.buf[n]; if (!b) return false; const s = A.ctx.createBufferSource(); s.buffer = b; const gg = A.ctx.createGain(); gg.gain.value = g; s.connect(gg); gg.connect(A.bus); s.start(); cnt('snd_' + n); return true; } catch (e) { fail('snd', e); return false; } }
  if (K.halberd || K.blood) poll(() => { if (!graph()) return false; setTimeout(loadSnd, 6500); return true; }, 2000);

  // ---------------------------------------------------------------- materials
  const WMT = {
    iron:       { n: 'IRON',       t: 'forged', dmg: 0.97, spd: 1.04, d: 'IRON: 4% quicker, 3% lighter.', lo: [38, 36, 40], hi: [170, 168, 172] },
    bone:       { n: 'BONE',       t: 'forged', dmg: 0.95, spd: 1.07, d: 'BONE: 7% quicker, 5% lighter.', lo: [70, 58, 44], hi: [236, 222, 190] },
    silver:     { n: 'SILVER',     t: 'hallow', dmg: 0.96, spd: 1.0, vsGhost: 1.25, d: 'SILVER: +25% vs ghosts and flyers.', lo: [52, 60, 76], hi: [236, 244, 255] },
    verdigris:  { n: 'VERDIGRIS',  t: 'hallow', dmg: 0.95, spd: 1.0, bleed: 1, d: 'VERDIGRIS: hits leave 1 BLEED.', lo: [20, 54, 46], hi: [130, 220, 180] },
    gilded:     { n: 'GILDED',     t: 'hallow', dmg: 0.97, spd: 1.0, shard: 1, d: 'GILDED: kills drop +1 shard.', lo: [74, 44, 14], hi: [255, 226, 120] },
    bloodsteel: { n: 'BLOODSTEEL', t: 'blood',  dmg: 0.97, spd: 1.0, drink: 1, d: 'BLOODSTEEL: hits drink 1 HP (2/s max).', lo: [46, 8, 14], hi: [236, 96, 104] },
    obsidian:   { n: 'OBSIDIAN',   t: 'blood',  dmg: 1.09, spd: 0.93, d: 'OBSIDIAN: +9% damage, 7% slower.', lo: [10, 6, 16], hi: [150, 110, 200] },
  };
  M.WMT = WMT;
  const TIER = { forged: { n: 'FORGED', c: '#e0b080', g: '#8a5a30', w: 0 }, hallow: { n: 'HALLOWED', c: '#d8f0f0', g: '#4a8890', w: 0 }, blood: { n: 'BLOODFORGED', c: '#ff7080', g: '#8a1028', w: 0 } };
  const WMAT = [['iron', 18], ['bone', 16], ['silver', 15], ['verdigris', 13], ['gilded', 13], ['bloodsteel', 13], ['obsidian', 12]];
  const pickMat = () => { let r = R01() * 100; for (const [k, w] of WMAT) { r -= w; if (r <= 0) return k; } return 'iron'; };
  const cur = () => { const s = P.s32; return (s && s.key === skey() && WMT[s.mat]) ? s : null; };
  M.recol = (img, mk) => recolMat(img, mk);
  M.cur = () => { const c = cur(); return c ? c.mat : null; };

  // recolour: low-saturation steel pixels follow the material ramp by brightness; coloured trims/gems stay
  const RC = new WeakMap();
  function recolMat(img, mk) {
    if (!img || !img.width) return img; let m = RC.get(img); if (!m) RC.set(img, m = {}); if (m[mk]) return m[mk];
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, c.width, c.height), d = id.data, A = WMT[mk];
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
      if (s > 0.28 && mk !== 'obsidian') continue; const v = Math.min(1, (r * 0.3 + g * 0.55 + b * 0.15) / 235), k = s > 0.28 ? 0.5 : 1;
      for (let j = 0; j < 3; j++) d[i + j] = Math.round(d[i + j] * (1 - k) + (A.lo[j] + (A.hi[j] - A.lo[j]) * v) * k); }
    x.putImageData(id, 0, 0); m[mk] = c; cnt('recol'); return c;
  }

  if (K.forge) poll(() => {
    if (typeof rollChoices !== 'function' || typeof RARITY === 'undefined' || typeof UPG === 'undefined' || typeof choose !== 'function') return false;
    for (const t in TIER) RARITY['s32_' + t] = TIER[t];
    const isSword = u => u && u.kind === 'WEAPON' && u.r === 'epic' && !/whip|crossbow|xbow|shield|^m6[34]/.test(u.id) && (u.slot === 'sword' || /sword|blade|rapier|axe/.test(u.id));
    const CLONES = {};
    function forged(base, mk) {
      const k = base.id + '@' + mk; if (CLONES[k]) return CLONES[k]; const A = WMT[mk];
      const icon = base.icon + '@' + mk;
      const u = Object.create(base);
      Object.assign(u, { r: 's32_' + A.t, name: A.n + ' ' + base.name.replace(/^(THE )/, ''), icon: K.tint ? icon : base.icon, desc: A.d + ' ' + base.desc, s32mat: mk, s32base: base,
        take() { const r = base.take.apply(base, arguments); try { P.s32 = { mat: mk, key: skey(), n: u.name }; cnt('take_' + mk); } catch (e) { fail('take', e); } return r; } });
      CLONES[k] = u; return u;
    }
    function reforge(mk) {   // the sword you hold, reforged (a cheap card: no unlock, no stat change but the material)
      const key = skey(), A = WMT[mk];
      return { id: 's32reforge', kind: 'WEAPON', slot: 'sword', r: 's32_' + A.t, name: 'REFORGE: ' + A.n, icon: (({ frost: 'ic_frostsword', storm: 'ic_stormsword', rapier: 'ic_rapier', crimson: 'ic_crimsonsword', skull: 'ic_skullblade', axe: 'ic_axe', ruby: 'ic_rubysword', fire: 'ic_firesword', great: 'ic_greatsword', void: 'ic_voidreaver' })[P.wpn.sword] || 'vm_sword2') + (K.tint ? '@' + mk : ''), desc: A.d + ' Your current blade, reforged. Keeps its powers.', ok: () => true,
        take() { P.s32 = { mat: mk, key: skey(), n: A.n }; cnt('reforge_' + mk); } };
    }
    M.forged = forged; M.reforge = reforge; M.isSword = isSword;
    const _rc = rollChoices;
    rollChoices = function (mini) {
      const out = _rc.apply(this, arguments);
      try {
        if (mini || !out || !out.length || !RUN || !RUN.on) return out;
        for (let i = 0; i < out.length; i++) if (isSword(out[i]) && !out[i].s32mat && R01() < 0.6) { out[i] = forged(out[i], pickMat()); cnt('forgedOffer'); }
        if (RUN.stage >= 2 && !out.some(u => isSword(u) || (u && u.id === 's32reforge')) && P.wpn && P.wpn.sword && R01() < 0.22) {
          const ri = out.findIndex(u => u && u.kind === 'RELIC' && u.r !== 'legendary'); const have = cur();
          let mk = pickMat(); if (have && have.mat === mk) mk = mk === 'iron' ? 'silver' : 'iron';
          if (ri >= 0) { out[ri] = reforge(mk); cnt('reforgeOffer'); }
        }
      } catch (e) { fail('rc', e); }
      return out;
    };
    cp(_rc, rollChoices); try { if (window.GAME && GAME.rogue) GAME.rogue.rollChoices = rollChoices; } catch (e) { }
    // icon recolour on demand (drawIcon reads Engine.imgs[name])
    if (typeof drawIcon === 'function') { const _di = drawIcon; drawIcon = function (ctx, name) { try { if (typeof name === 'string' && name.indexOf('@') > 0 && !Engine.imgs[name]) { const [b, mk] = name.split('@'); if (Engine.imgs[b] && WMT[mk]) Engine.imgs[name] = recolMat(Engine.imgs[b], mk); } } catch (e) { fail('icon', e); } return _di.apply(this, arguments); }; cp(_di, drawIcon); }
    M9 && M9.on && M9.on('runStart', () => { P.s32 = null; });
    // material effects on sword hits
    let drinkT = 0, drinkN = 0;
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const c = (o && (o.src === 'sword' || o.src === 'finisher') && e && e.alive) ? cur() : null;
      if (c) { const A = WMT[c.mat]; let k = A.dmg; if ((P.wpn.sword === 'rapier' || P.wpn.sword === 'skull') && A.spd !== 1) k *= A.spd; if (A.vsGhost && e.d && (e.d.fly || e.d.mat === 'ecto') && !e.d.boss) k *= A.vsGhost; dmg *= k; }
      const was = e && e.alive; const r = _de.call(this, e, dmg, o);
      try { if (c) { const A = WMT[c.mat];
        if (A.bleed && e.alive && typeof addBleed === 'function' && !(e.bleed >= 1 && e.bleedT > 0)) addBleed(e, 1);
        if (A.drink) { const t = G.t || 0; if (t - drinkT > 1) { drinkT = t; drinkN = 0; } if (drinkN < 2) { drinkN++; P.hp = Math.min(P.maxhp, P.hp + 1); } }
        if (A.shard && was && !e.alive && !(e.d && e.d.boss) && typeof shardGain === 'function') shardGain(1, e);
        cnt('mhit'); } } catch (er) { fail('mde', er); }
      return r;
    };
    cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
    return true;
  }, 7600);

  // speed: material + halberd phases through SWSPD getters (rapier 1.35 / skull 0.85 are hard-coded in game.js, so those get damage instead)
  poll(() => {
    if (typeof SWSPD === 'undefined' || typeof SWDMG === 'undefined' || !window.M18 || !M18.wpnState) return false;
    const BASE = {}; for (const k of ['base', 'frost', 'storm', 'crimson', 'ruby', 'fire', 'void', 'axe', 'great']) BASE[k] = SWSPD[k] || 1;
    for (const k in BASE) Object.defineProperty(SWSPD, k, { configurable: true, enumerable: true, get() {
      let s = BASE[k]; try { const c = K.forge ? cur() : null; if (c) s *= WMT[c.mat].spd;
        if (k === 'storm' && K.halberd && halb() && P.sw) { const S = SWING[P.sw.step], ph = P.sw.t / S.dur; s = s * (ph < S.hitAt ? 0.66 : ph < 0.75 ? 1.0 : 0.75) / BASE.storm; }
      } catch (e) { } return s; }, set(v) { BASE[k] = v; } });
    const D0 = SWDMG.storm || 1;
    Object.defineProperty(SWDMG, 'storm', { configurable: true, enumerable: true, get() { return D0 * (K.halberd && halb() ? 1.3 : 1); }, set(v) { } });
    M.spdHooked = 1; return true;
  }, 7700);

  // ---------------------------------------------------------------- rapier thrust + halberd sweep (poses / hitboxes)
  const THR = [
    [[0, 408, 216, -0.72, 1], [0.16, 446, 244, -0.58, 0.94], [0.34, 334, 192, -0.42, 1.30], [0.48, 326, 196, -0.36, 1.32], [0.70, 396, 214, -0.66, 1.04], [1, 408, 216, -0.72, 1]],
    [[0, 408, 216, -0.72, 1], [0.16, 430, 250, -0.50, 0.94], [0.34, 312, 200, -0.30, 1.28], [0.48, 306, 204, -0.26, 1.30], [0.70, 392, 218, -0.62, 1.04], [1, 408, 216, -0.72, 1]],
    [[0, 408, 216, -0.72, 1], [0.22, 456, 252, -0.62, 0.90], [0.42, 322, 188, -0.38, 1.42], [0.56, 318, 192, -0.34, 1.44], [0.76, 394, 214, -0.64, 1.06], [1, 408, 216, -0.72, 1]],
  ];
  const SWEEP = [   // halberd: wider + lower arcs with a held wind-up
    [[0, 408, 216, -0.72, 1], [0.20, 468, 186, 1.0, 1.0], [0.34, 476, 176, 1.25, 1.04], [0.46, 300, 158, -0.5, 1.14], [0.60, 110, 200, -1.95, 1.08], [0.76, 90, 226, -2.2, 1.0], [1, 408, 216, -0.72, 1]],
    [[0, 408, 216, -0.72, 1], [0.20, 180, 180, -1.45, 1.0], [0.34, 140, 172, -1.85, 1.04], [0.46, 290, 150, 0.15, 1.14], [0.60, 452, 196, 1.7, 1.08], [0.76, 470, 226, 2.0, 1.0], [1, 408, 216, -0.72, 1]],
    [[0, 408, 216, -0.72, 1], [0.24, 386, 140, 0.35, 1.04], [0.40, 350, 96, 0.62, 1.1], [0.52, 266, 172, -0.3, 1.24], [0.64, 206, 272, -1.25, 1.2], [0.80, 236, 290, -1.4, 1.12], [1, 408, 216, -0.72, 1]],
  ];
  poll(() => {
    if (typeof samplePose !== 'function' || typeof SWK === 'undefined' || typeof enemiesInArc !== 'function' || !window.M18 || !M18.wpnState) return false;
    const _sp = samplePose;
    samplePose = function (keys, t) {
      try { if (P.sw && keys === SWK[P.sw.step]) { if (K.rapier && P.wpn.sword === 'rapier') keys = THR[P.sw.step]; else if (K.halberd && halb()) keys = SWEEP[P.sw.step]; } } catch (e) { }
      return _sp.call(this, keys, t);
    };
    cp(_sp, samplePose);
    const _eia = enemiesInArc;
    enemiesInArc = function (range, arc) {
      try { if (P.sw) { if (K.rapier && P.wpn.sword === 'rapier') return _eia.call(this, range * 1.12, arc * 0.62); if (K.halberd && halb()) return _eia.call(this, range * 1.3, arc * 1.3); } } catch (e) { }
      return _eia.apply(this, arguments);
    };
    cp(_eia, enemiesInArc); M.poseHooked = 1; return true;
  }, 7800);

  // ---------------------------------------------------------------- tint the held blade
  if (K.forge && K.tint) poll(() => {
    if (typeof drawRot !== 'function' || typeof SWSPR === 'undefined') return false;
    const _dr = drawRot;
    drawRot = function (ctx, img) {
      try { const c = P.s32 && cur(); if (c && img) { const s = SWSPR[P.wpn.sword] || SWSPR.base; if (s && img === Engine.imgs[s[0]]) { const a = Array.prototype.slice.call(arguments); a[1] = recolMat(img, c.mat); return _dr.apply(this, a); } } } catch (e) { fail('dr', e); }
      return _dr.apply(this, arguments);
    };
    cp(_dr, drawRot); return true;
  }, 7900);

  // ---------------------------------------------------------------- blood whip spray + heal
  function drop(x, y, z, vx, vy, vz, sz) { try { const F = (typeof MAT === 'object' && MAT && MAT.flesh) || null; addP({ k: 'blood', x, y, z, vx, vy, vz, size: sz, col: F ? F[(Math.random() * F.length) | 0] : RGB(150, 10, 24), life: 1, mat: 'flesh' }); } catch (e) { } }
  if (K.blood || K.bheal) poll(() => {
    if (typeof whipResolve !== 'function' || typeof addP !== 'function') return false;
    const low = () => typeof GFX !== 'undefined' && GFX.q < 2;
    const _wr = whipResolve;
    whipResolve = function () {
      const W_ = P.whip; const r = _wr.apply(this, arguments);
      try {
        if (!W_ || W_.hook || !P.wpn || P.wpn.whip !== 'blood' || !W_.tgt) return r;
        const tx = W_.tgt.x - P.x, ty = W_.tgt.y - P.y, L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L, z0 = P.z + 0.55;
        if (K.blood) { snd('s32_spray', 0.3); const n = low() ? 6 : 12;
          for (let i = 0; i < n; i++) { const f = 0.25 + (i / n) * 0.85, px = P.x + tx * f, py = P.y + ty * f, s = (R01() - 0.5) * 1.6;
            drop(px, py, z0 + (W_.tgt.z - z0) * f + 0.1, -uy * s + ux * 0.8, ux * s + uy * 0.8, 0.6 + R01() * 1.2, 0.028 + R01() * 0.02); } }
        const spr = [];
        for (const e of G.enemies) { if (!e.alive || e.hidden) continue; const ex = e.x - P.x, ey = e.y - P.y, t = ex * ux + ey * uy; if (t < 0.2 || t > Math.min(4.8, Math.max(L + 1.2, 3.2))) continue;
          const dd = Math.abs(ex * -uy + ey * ux); if (dd > 0.9 + (e.r || 0.3)) continue; if (typeof losTo === 'function' && !losTo(P.x, P.y, e.x, e.y)) continue; spr.push(e); }
        if (K.blood) for (const e of spr) { const m = low() ? 3 : 6; for (let i = 0; i < m; i++) drop(e.x, e.y, e.z + e.h * 0.6, (R01() - 0.5) * 2.4 + ux, (R01() - 0.5) * 2.4 + uy, 0.4 + R01() * 1.4, 0.03 + R01() * 0.025); }
        if (K.bheal && spr.length) {
          const reg = spr.filter(e => !(e.d && e.d.boss)).length, bos = spr.length - reg;
          let pct = reg ? Math.min(0.05, 0.01 * reg * (1 + 0.25 * (reg - 1))) : 0; if (bos) pct = Math.min(0.02, pct + 0.005 * bos);
          const h = Math.max(1, Math.round(P.maxhp * pct)), got = Math.min(h, P.maxhp - P.hp);
          if (got > 0) { P.hp += got; M.heal += got; M.lastHeal = { reg, bos, h: got }; cnt('heal');
            const fx = P.x + Math.cos(P.ang) * 0.9, fy = P.y + Math.sin(P.ang) * 0.9; dmgNum(fx, fy, P.z + 0.35, '+' + got, reg >= 3 ? '#80ff90' : '#c8ff80'); }
        }
        cnt('spray');
      } catch (e) { fail('wr', e); }
      return r;
    };
    cp(_wr, whipResolve); M.whipHooked = 1; return true;
  }, 8000);

  // ---------------------------------------------------------------- UNIQ: a signature hit look + small tell per weapon family
  const UQ = { base: ['spark', [255, 240, 200], 3], frost: ['mote', [170, 236, 255], 4], storm: ['spark', [200, 140, 255], 4], fire: ['ember', [255, 140, 50], 4], crimson: ['blood', null, 4],
    ruby: ['spark', [255, 70, 100], 4], skull: ['mote', [170, 255, 170], 4], axe: ['piece', [150, 110, 80], 3], great: ['mote', [255, 236, 170], 4], void: ['mote', [180, 110, 255], 4], rapier: ['spark', [255, 200, 210], 2] };
  if (K.uniq) poll(() => {
    if (typeof damageEnemy !== 'function' || typeof addP !== 'function' || !M.poseHooked) return false;
    const _de = damageEnemy; let lastT = -1, nThis = 0;
    damageEnemy = function (e, dmg, o) {
      const r = _de.apply(this, arguments);
      try {
        if (!o || !e || o.m20x || o.dot || !play()) return r; const t = G.t || 0; if (t !== lastT) { lastT = t; nThis = 0; } if (++nThis > 3) return r;
        const low = typeof GFX !== 'undefined' && GFX.q < 2, z0 = e.z + (e.h || 1) * 0.6;
        if (o.src === 'sword') {
          let fam = P.wpn.sword || 'base'; if (halb()) fam = 'halberd'; const u = UQ[fam] || (fam === 'halberd' ? ['spark', [200, 230, 255], 5] : UQ.base);
          const n = Math.max(1, Math.round(u[2] * (low ? 0.5 : 1)));
          for (let i = 0; i < n; i++) { if (u[0] === 'blood') { drop(e.x, e.y, z0, (R01() - 0.5) * 2, (R01() - 0.5) * 2, R01() * 1.2, 0.03); continue; }
            addP({ k: u[0] === 'piece' ? 'spark' : u[0], x: e.x, y: e.y, z: z0, vx: (R01() - 0.5) * 2.2, vy: (R01() - 0.5) * 2.2, vz: u[0] === 'mote' ? 0.5 + R01() * 0.6 : R01() * 1.6, size: u[0] === 'piece' ? 0.04 : 0.03, col: RGB(u[1][0], u[1][1], u[1][2]), life: u[0] === 'mote' ? 0.7 : 0.35 }); }
          // tells: a heavy family shows its weight, a quick family its speed
          if (o.heavy && (fam === 'axe' || fam === 'great' || fam === 'skull')) G.shake = Math.min((G.shake || 0) + 0.8, 6);
          if (fam === 'halberd' && K.halberd) { G.shake = Math.min((G.shake || 0) + (o.heavy ? 1.6 : 0.9), 6); try { P.kick = (P.kick || 0) + (o.heavy ? 4 : 2); } catch (x) { } if (t - (M.thudT || -9) > 0.12) { M.thudT = t; if (!snd('s32_thud', o.heavy ? 0.5 : 0.34)) try { SFX.play('heavy', o.heavy ? 0.55 : 0.35); } catch (x) { } } }
          if (fam === 'base' && o.heavy && e.alive && !(e.d && e.d.boss)) { const d = Math.hypot(e.x - P.x, e.y - P.y) || 1; e.kbx += (e.x - P.x) / d * 1.2; e.kby += (e.y - P.y) / d * 1.2; }   // longsword heavy: a readable shove
          cnt('uq_' + fam);
        } else if (o.src === 'whip' && P.wpn.whip !== 'blood') {
          const c = P.wpn.whip === 'fire' ? [255, 150, 60] : P.wpn.whip === 'chain' ? [210, 220, 235] : [255, 230, 180];
          for (let i = 0; i < (low ? 1 : 3); i++) addP({ k: 'spark', x: e.x, y: e.y, z: z0, vx: (R01() - 0.5) * 2.6, vy: (R01() - 0.5) * 2.6, vz: R01() * 1.4, size: 0.025, col: RGB(c[0], c[1], c[2]), life: 0.3 });
          cnt('uq_whip');
        }
      } catch (er) { fail('uq', er); }
      return r;
    };
    cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
    return true;
  }, 8200);

  // ---------------------------------------------------------------- armor hands (GARB)
  const hsh = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; };
  const ARM = [
    { id: 's32leather', n: 'LEATHER WRAPS', d: 'Oiled hide wound tight over the knuckles.', how: 'Draw first blood.', ach: 'firstblood',
      plate: [[40, 24, 14], [176, 120, 72]], gold: [[60, 40, 22], [150, 110, 70]], gem: [[50, 30, 18], [120, 80, 50]], pat: (x, y) => ((x + 2 * y) % 9 === 0 ? 0.62 : (x + 2 * y) % 9 === 1 ? 1.12 : 1) },
    { id: 's32chain', n: 'CHAINMAIL SENTINEL', d: 'Riveted rings over a padded glove.', how: 'Fell the Vampire Knight.', ach: 'boss_vknight',
      plate: [[30, 32, 38], [196, 200, 210]], gold: [[80, 70, 50], [200, 180, 130]], gem: [[40, 60, 90], [120, 170, 230]], pat: (x, y) => ((x % 4 === 0) !== (y % 4 === 0) ? 0.7 : (x + y) % 4 === 2 ? 1.18 : 1) },
    { id: 's32plate', n: 'STEEL TEMPLAR', d: 'Bright plate, polished to a mirror.', how: 'Parry 50 times.', ach: 'parry50',
      plate: [[46, 50, 58], [236, 240, 248]], gold: [[90, 92, 100], [230, 232, 240]], gem: [[90, 20, 30], [230, 70, 80]], pat: (x, y) => 0.94 + 0.12 * Math.sin(y * 0.11 + x * 0.04) },
    { id: 's32bone', n: 'BONE CLAW', d: 'Ossuary knuckles, cracked and yellowed.', how: 'Execute a foe with a heavy.', ach: 'executioner',
      plate: [[64, 54, 40], [238, 226, 196]], gold: [[52, 40, 28], [170, 150, 120]], gem: [[30, 80, 60], [110, 230, 170]], pat: (x, y) => (hsh(x, y) % 29 === 0 ? 0.62 : hsh(x >> 1, y >> 1) % 11 === 0 ? 0.88 : 1) },
    { id: 's32crimson', n: 'CRIMSON KNIGHT', d: 'Lacquered red plate, blackened trim.', how: 'Land a 30-hit combo.', ach: 'combo30',
      plate: [[40, 4, 10], [220, 50, 60]], gold: [[16, 10, 12], [90, 70, 74]], gem: [[90, 70, 10], [255, 210, 90]], pat: (x, y) => 0.96 + 0.08 * ((x + y) % 7 === 0 ? 1 : 0) },
    { id: 's32gilded', n: 'GILDED TEMPLAR', d: 'Gold leaf over steel, ivory trim, sapphires.', how: 'Find 5 lore pages.', ach: 'lore5',
      plate: [[70, 42, 10], [255, 222, 120]], gold: [[110, 104, 96], [250, 246, 236]], gem: [[20, 40, 110], [100, 160, 255]], pat: (x, y) => ((x * 7 + y * 3) % 13 === 0 ? 1.22 : 1) },
    { id: 's32obsidian', n: 'OBSIDIAN REAVER', d: 'Volcanic glass, violet fire in the seams.', how: 'Enter the Abyss.', ach: 'abyss1',
      plate: [[6, 4, 12], [120, 90, 170]], gold: [[40, 20, 70], [200, 120, 255]], gem: [[60, 0, 80], [230, 90, 255]], pat: (x, y) => (hsh(x, y) % 19 === 0 ? 1.6 : 0.95) },
  ];
  M.ARM = ARM;
  function armRecol(img, o) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, c.width, c.height), d = id.data, W = c.width;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
      let h = 0; const dl = mx - mn; if (dl) { h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; h /= 6; if (h < 0) h += 1; }
      const hb = h * 12; let fam = null;
      if (s >= 0.25 && mx >= 0.12) fam = hb >= 0.5 && hb < 2.2 ? o.gold : hb >= 6 && hb < 10 ? o.plate : (hb >= 10.4 || hb < 0.5) ? o.gem : null;
      else if (mx < 0.6) fam = o.plate;
      if (!fam) continue; const p = (i >> 2), px = p % W, py = (p / W) | 0;
      const v = Math.min(1, mx * (fam === o.plate ? o.pat(px, py) : 1) * 1.08);
      for (let j = 0; j < 3; j++) d[i + j] = Math.max(0, Math.min(255, Math.round(fam[0][j] + (fam[1][j] - fam[0][j]) * v)));
    }
    x.putImageData(id, 0, 0); return c;
  }
  if (K.armor) poll(() => {
    if (!window.M9 || !M9.OUTFITS || !M9.applyOutfit || !M9.outfitImg || !window.ACH || !Engine.imgs.vm_rh3d || !Engine.imgs.vm_rh3d.width) return false;
    const HAND = ['vm_larm', 'vm_larm3d', 'vm_lfist', 'vm_lgrip', 'vm_ls3d', 'vm_lw3d', 'vm_rarm', 'vm_rarm3d', 'vm_rh3d', 'vm_rhand'];
    for (const o of ARM) if (!M9.OUTFITS.find(q => q.id === o.id)) M9.OUTFITS.push({ id: o.id, n: o.n, d: o.d, how: o.how, s32: o, ok: () => { try { return ACH.has(o.ach); } catch (e) { return false; } } });
    const CA = {};
    const _ap = M9.applyOutfit, _oi = M9.outfitImg;
    M9.applyOutfit = function (id) {
      const o = ARM.find(q => q.id === id); if (!o) return _ap.apply(this, arguments);
      _ap.call(this, 'baron');
      for (const n of HAND) { const src = Engine.imgs[n]; if (!src || !src.width) continue; Engine.imgs[n] = CA[id + n] || (CA[id + n] = armRecol(src, o)); }
      try { for (const k in VM) if (VM[k] && HAND.includes(VM[k]._src)) delete VM[k]; } catch (e) { }
      M9.outfit = id; cnt('armor_' + id);
    };
    M9.outfitImg = function (id, n) { const o = ARM.find(q => q.id === id); if (!o) return _oi.apply(this, arguments); const src = _oi.call(this, 'baron', n); if (!src) return null; return CA[id + n] || (CA[id + n] = armRecol(src, o)); };
    try { if (SAVE.m9 && ARM.find(q => q.id === SAVE.m9.outfit)) { const o = M9.OUTFITS.find(q => q.id === SAVE.m9.outfit); if (o && o.ok()) M9.applyOutfit(o.id); } } catch (e) { fail('arm0', e); }
    M.armHooked = 1; return true;
  }, 8400);
})();
