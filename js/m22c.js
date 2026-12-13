'use strict';
// ===================== m22c — CHARGE 2: charged ranged specials =====================
// Hold attack past the m20f charge (0.5 s) to 1.0 s: release still does the Stage-1 wave/slam/thrust AND
// launches the weapon's ranged special. Hold the off-hand (whip) 0.7 s and release for the whip's special.
// Kill switches: ?charge2=0 / ?m22=0 (all off), ?moves=0 (m20f off => this off), ?c2hand=0 (no empty hand:
// thrown weapons fly as a spectral copy), ?c2whip=0 (no whip specials), ?c2trail=0, ?c2shake=0.
// Settings: CHARGED SPECIALS ON/OFF (OPT.S.m22c). Saves: additive only (SAVE.m22c.tip).
(function () {
  const Q = new URLSearchParams(location.search), z0 = k => Q.get(k) === '0';
  const OFF = z0('charge2') || z0('m22') || z0('moves') || z0('m20f');
  const M = window.M22C = { on: !OFF, n: {}, err: [], live: 0, ms: 0, msMax: 0 };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), live: M.live, err: M.err.slice(), cd: M.cd, wcd: M.wcd, empty: !!M.empty });
  if (OFF) return;
  const MV = window.M20F_MOVES; if (!MV || !MV.on || !MV.ch) { M.on = false; return; }
  const CH = MV.ch, HAND = !z0('c2hand'), WHIPS = !z0('c2whip'), TRAIL = !z0('c2trail'), SHAKE = !z0('c2shake');
  M.hand = HAND; M.whips = WHIPS;
  const TAU2 = Math.PI * 2, STAGE2 = 1.0, WSTAGE = 0.7, BOSSK = 0.6;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const err = (w, e) => { M.err.push(w + ' ' + (e && e.message || e)); if (M.err.length > 20) M.err.shift(); };
  const low = () => typeof GFX !== 'undefined' && GFX.q < 2;
  const enabled = () => !(typeof OPT !== 'undefined' && OPT.S && OPT.S.m22c === false);
  const swMul = () => ((P.mods && P.mods.sword) || 1) * (P.hasEdge ? 1.4 : 1);
  const whMul = () => ((P.mods && P.mods.whip) || 1);
  const isBoss = e => !!(e.d && e.d.boss);
  const alive = e => e && e.alive && !e.hidden;
  const fw = () => ({ x: Math.cos(P.ang), y: Math.sin(P.ang) });
  // ---------- particle budget (token bucket: bounds our live particles to ~220 however hard it is spammed) ----------
  let tok = 220, lightT = 0;
  const can = n => { const cap = low() ? 110 : 220; if (tok > cap) tok = cap; if (tok < n) return false; tok -= n; return true; };
  const P_ = o => { if (can(1)) addP(o); };
  const lite = (x, y, r, c, i, life) => { if (lightT > 0 || !window.M11 || !M11.light) return; lightT = 0.09; M11.light(x, y, r, c, i, life); };
  const fx = o => { if (window.M11 && M11.fx) M11.fx(o); };
  const shake = v => { if (SHAKE) G.shake = Math.max(G.shake || 0, v); };
  const snd = (name, vol, fb, fv) => { try { if (!(SFX.ev && SFX.ev(name, vol))) { if (fb) SFX.play(fb, fv == null ? vol : fv); } } catch (e) { } };
  // ---------- SFX (loaded only while on, so ?charge2=0 never fetches them) ----------
  const SNDS = ['ready', 'beam', 'dirt', 'needle', 'blood_burst', 'ice_shatter', 'skull_wail', 'bell_wave', 'thunder_crack', 'spear_throw', 'splash', 'ruby_ring', 'fire_whoosh', 'hammer_throw', 'hammer_impact', 'hammer_catch', 'lightning_strike', 'rift_open', 'rift_implode', 'reaping_moon', 'whip_crack', 'fire_serpent', 'blood_tether', 'net_whoosh', 'censer_comet'];
  let sfxLoaded = false;
  function loadSnd() {
    if (sfxLoaded || typeof SFX === 'undefined' || !SFX.ctx) return; sfxLoaded = true;
    const sec = { _dir: 'sfx/' }; for (const s of SNDS) sec['c2_' + s] = { vol: 0.75, max: 3 };
    const viaData = () => { // public build: no binary audio in the repo, decode the data-URI pack instead
      const go = () => { const D = window.M22SFX || {}; for (const s of SNDS) { const n = 'c2_' + s, u = D[n]; if (!u || SFX.buf[n]) continue; SFX.fileVol[n] = 0.75; SFX.sfxMeta[n] = { fixed: false, duck: 0, max: 3, loop: false };
        fetch(u).then(r => r.arrayBuffer()).then(ab => new Promise((ok, no) => SFX.ctx.decodeAudioData(ab, ok, no))).then(bf => { SFX.buf[n] = bf; }).catch(e => err('sfxd ' + n, e)); } M.sfx = 'data'; };
      if (window.M22SFX) return go(); const sc = document.createElement('script'); sc.src = 'js/m22sfx.js?v=m22'; sc.onload = go; sc.onerror = () => err('sfx', 'm22sfx.js missing'); document.head.appendChild(sc);
    };
    try { fetch('audio/sfx/c2_ready.mp3', { cache: 'force-cache' }).then(r => { if (r.ok && SFX.loadSfx) { SFX.loadSfx(sec, true); M.sfx = 'files'; } else viaData(); }).catch(viaData); } catch (e) { err('sfx', e); }
  }
  // ---------- weapon resolution + the special table (DESIGN.md §3, approved numbers) ----------
  function wkey() {
    const w = P.wpn && P.wpn.sword, m = P.mods || {};
    if (w === 'storm' && m.voidhal) return 'voidhal';
    if (w === 'storm' && m.m20halberd) return 'halberd';
    if (w === 'rapier' && m.m20trident) return 'trident';
    if (w === 'fire' && m.m20forge) return 'forge';
    if (w === 'great' && m.m20maul) return 'maul';
    if (w === 'axe' && m.m20spade) return 'spade';
    return w || 'base';
  }
  function whkey() { const w = P.wpn && P.wpn.whip, m = P.mods || {}; if (w === 'fire' && m.m20censer) return 'censer'; if (w === 'chain' && m.m20net) return 'net'; return w || 'base'; }
  const SW = {
    base: { nm: 'SPIRIT CRESCENT', cd: 2.5, col: '#e8f0ff', rgb: [210, 225, 255], snd: 'beam', fb: 'swingH' },
    spade: { nm: 'GRAVE HEAVE', cd: 3, col: '#c8a070', rgb: [200, 160, 110], snd: 'dirt', fb: 'heavy' },
    rapier: { nm: 'BLOOD NEEDLE', cd: 2.5, col: '#ff5070', rgb: [255, 70, 100], snd: 'needle', fb: 'swing' },
    crimson: { nm: 'CRIMSON CRESCENT', cd: 3, col: '#ff3040', rgb: [255, 40, 60], snd: 'beam', fb: 'swingH' },
    frost: { nm: 'GLACIAL CRESCENT', cd: 3, col: '#a8e8ff', rgb: [160, 225, 255], snd: 'beam', fb: 'swingH' },
    axe: { nm: 'RETURNING AXE', cd: 3.5, col: '#ff8040', rgb: [255, 130, 60], snd: 'spear_throw', fb: 'swingH', thrown: 1 },
    skull: { nm: 'WAILING SKULL', cd: 3.5, col: '#b0ff70', rgb: [170, 255, 110], snd: 'skull_wail', fb: 'swingH' },
    maul: { nm: 'TOLLING WAVE', cd: 4, col: '#e8b860', rgb: [235, 185, 95], snd: 'bell_wave', fb: 'toll' },
    great: { nm: 'BLOOD CROSS', cd: 4, col: '#ff2838', rgb: [255, 40, 56], snd: 'beam', fb: 'swingH' },
    storm: { nm: 'THUNDER CRESCENT', cd: 3.5, col: '#a8c8ff', rgb: [170, 200, 255], snd: 'thunder_crack', fb: 'heavy' },
    trident: { nm: 'TIDECALLER', cd: 4, col: '#60e0ff', rgb: [90, 220, 255], snd: 'spear_throw', fb: 'swingH', thrown: 1 },
    ruby: { nm: 'RUBY LANCE', cd: 3.5, col: '#ff2a6a', rgb: [255, 40, 110], snd: 'ruby_ring', fb: 'glint' },
    fire: { nm: 'EMBER CRESCENT', cd: 4, col: '#ff9a30', rgb: [255, 150, 50], snd: 'fire_whoosh', fb: 'fire' },
    forge: { nm: 'MJOLNIR', cd: 5, col: '#ffb040', rgb: [255, 175, 70], snd: 'hammer_throw', fb: 'swingH', thrown: 1 },
    halberd: { nm: 'STORMSPIRE', cd: 5, col: '#b8c8ff', rgb: [180, 200, 255], snd: 'spear_throw', fb: 'swingH', thrown: 1 },
    void: { nm: 'VOID RIFT', cd: 5, col: '#b070ff', rgb: [170, 110, 255], snd: 'rift_open', fb: 'heavy' },
    voidhal: { nm: 'REAPING MOON', cd: 6, col: '#c080ff', rgb: [190, 120, 255], snd: 'reaping_moon', fb: 'swingH', thrown: 1 },
  };
  const WH = {
    base: { nm: 'HOLY CRACK', cd: 2.5, col: '#ffe8a0', rgb: [255, 230, 150], snd: 'whip_crack', fb: 'whip' },
    chain: { nm: 'CHAIN YANK', cd: 3, col: '#c8d0e0', rgb: [200, 210, 225], snd: 'whip_crack', fb: 'clink' },
    fire: { nm: 'FIRE SERPENT', cd: 3, col: '#ff8a30', rgb: [255, 140, 50], snd: 'fire_serpent', fb: 'fire' },
    blood: { nm: 'BLOOD TETHER', cd: 3.5, col: '#ff2040', rgb: [255, 30, 60], snd: 'blood_tether', fb: 'whip' },
    net: { nm: 'NET CAST', cd: 4.5, col: '#80f0ff', rgb: [130, 240, 255], snd: 'net_whoosh', fb: 'swing' },
    censer: { nm: 'CENSER COMET', cd: 4.5, col: '#70ff90', rgb: [110, 255, 140], snd: 'censer_comet', fb: 'fire' },
  };
  M.SW = SW; M.WH = WH; M.wkey = wkey; M.whkey = whkey;
  M.cd = 0; M.wcd = 0; M.empty = null;
  // ---------- textures for flying weapons (built from the existing art, never edited) ----------
  function mkTex(name, src, H_, rot) {
    if (Engine.tex[name]) return name; if (!src || !src.width) return null;
    const sc = H_ / Math.max(src.width, src.height), w = Math.max(4, Math.round(src.width * sc)), h = Math.max(4, Math.round(src.height * sc));
    const S = Math.max(w, h), c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.translate(S / 2, S / 2); if (rot) x.rotate(rot); x.drawImage(src, -w / 2, -h / 2, w, h);
    const d = x.getImageData(0, 0, S, S); Engine.tex[name] = { w: S, h: S, d: new Uint32Array(d.data.buffer) }; if (Engine.imgs) Engine.imgs[name] = c; return name;
  }
  const img = n => Engine.imgs && Engine.imgs[n];
  const firstImg = l => { for (const n of l) { const i = img(n); if (i && i.width) return i; } return null; };
  const TEXSRC = {
    forge: ['ic_m20forgehammer'], trident: ['ic_m20trident'], halberd: ['ic_m20halberd'], voidhal: ['ic_voidhalberd'], axe: ['ic_axe'], net: ['ic_m20nettrident'],
  };
  function wtex(k) { const s = firstImg(TEXSRC[k] || []); return s ? mkTex('m22c_' + k, s, 64, 0) : null; }
  function skullTex() {
    if (Engine.tex.m22c_skull) return 'm22c_skull';
    const S = 40, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d');
    const g = x.createRadialGradient(20, 18, 2, 20, 18, 19); g.addColorStop(0, 'rgba(220,255,160,0.9)'); g.addColorStop(0.5, 'rgba(90,220,80,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.fillStyle = '#ece6c8'; x.beginPath(); x.ellipse(20, 17, 10, 10, 0, 0, TAU2); x.fill(); x.fillRect(14, 22, 12, 8);
    x.fillStyle = '#c8bf98'; x.fillRect(14, 27, 12, 3);
    x.fillStyle = '#0a1a08'; x.beginPath(); x.ellipse(16, 17, 3, 3.4, 0, 0, TAU2); x.ellipse(24, 17, 3, 3.4, 0, 0, TAU2); x.fill(); x.fillRect(19, 21, 2, 3);
    x.fillStyle = '#b0ff60'; x.fillRect(15, 16, 2, 2); x.fillRect(23, 16, 2, 2);
    x.fillStyle = '#0a1a08'; for (let i = 0; i < 4; i++) x.fillRect(15 + i * 3, 28, 1, 3);
    const d = x.getImageData(0, 0, S, S); Engine.tex.m22c_skull = { w: S, h: S, d: new Uint32Array(d.data.buffer) }; return 'm22c_skull';
  }
  // ---------- projectile pool ----------
  const POOL = []; for (let i = 0; i < 24; i++) POOL.push({ on: false, hit: new Set(), tr: [] }); M.POOL = POOL;   // m62: read-only access for the arc-laser beam overlay
  const live = () => POOL.filter(p => p.on);
  function spawn(o) {
    let p = POOL.find(q => !q.on); if (!p) return null;
    p.hit.clear(); p.tr.length = 0; for (const k in p) if (k !== 'hit' && k !== 'tr') delete p[k];
    Object.assign(p, { on: true, t: 0, d: 0, nhit: 0, heavy: 1, trT: 0 }, o); return p;
  }
  M.pool = POOL;
  // ---------- geometry helpers ----------
  const wallAt = (x, y, zz) => { const c = cellAt(x, y); if (c < 0 || SOLID[c]) return true; return floorAt(x, y) > zz + 0.05; };
  function eHitsLine(x, y, zz, r) { // enemies whose body overlaps a sphere-ish volume
    const out = []; for (const e of G.enemies) { if (!alive(e)) continue; if (Math.hypot(e.x - x, e.y - y) > (e.r || 0.4) + r) continue; if (zz < e.z - r || zz > e.z + e.h + r) continue; out.push(e); } return out;
  }
  function hurt(e, base, p, o) {
    o = o || {};
    const whip = o.src === 'whip';
    let dmg = base * (whip ? whMul() : swMul()) * (isBoss(e) ? BOSSK : 1);
    const heavy = !o.noHeavy && p && p.heavy > 0 && !p.noHeavy; if (heavy) p.heavy = 0;
    const ddx = o.dx != null ? o.dx : (p ? (p.dx || 0) : 0), ddy = o.dy != null ? o.dy : (p ? (p.dy || 0) : 0);
    const hp0 = e.hp;
    damageEnemy(e, dmg, { dx: ddx, dy: ddy, dz: 0.25, kb: o.kb == null ? 2 : o.kb, heavy, src: o.src || 'sword', col: o.col || (p && p.col) || '#ffffff', m22c: 1 });
    cnt('hits'); M.dmg = (M.dmg || 0) + Math.max(0, hp0 - Math.max(0, e.hp));
    return hp0 - Math.max(0, e.hp);
  }
  function heal(n) { const mx = P && (P.maxhp || P.maxHp); if (n <= 0 || !P || !(mx > 0) || !(P.hp >= 0) || P.hp >= mx) return; P.hp = Math.min(mx, P.hp + n); dmgNum(P.x + Math.cos(P.ang) * 0.8, P.y + Math.sin(P.ang) * 0.8, P.z + 1.5, '+' + Math.round(n), '#60ff80'); }
  function stagger(e, t) { if (!alive(e) || isBoss(e)) return; e.stagger = Math.max(e.stagger || 0, t); e.state = 'stagger'; e.st = 0; e.atk = null; }
  function pull(e, tx, ty, k) { if (!alive(e) || isBoss(e)) return; const d = Math.hypot(tx - e.x, ty - e.y) || 1; e.kbx = (e.kbx || 0) + (tx - e.x) / d * k; e.kby = (e.kby || 0) + (ty - e.y) / d * k; }
  function burst(x, y, zz, n, rgb, sp, life, k) { const c = RGB(rgb[0], rgb[1], rgb[2]); for (let i = 0; i < n; i++) { const a = rand(0, TAU2), s = rand(0.3, 1) * sp; P_({ k: k || 'spark', x, y, z: zz, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(-0.5, 1.6) * sp * 0.5, size: k === 'ember' ? 0.05 : 0.035, col: c, life: rand(0.5, 1) * life }); } }
  function aoe(x, y, r, base, p, o, fn) { let n = 0; for (const e of G.enemies) { if (!alive(e)) continue; const d = Math.hypot(e.x - x, e.y - y); if (d > r + (e.r || 0.4)) continue; hurt(e, base, p, Object.assign({ dx: (e.x - x) / (d || 1), dy: (e.y - y) / (d || 1) }, o)); n++; if (fn) fn(e); } return n; }
  function reflectNear(x, y, zz, r) { let n = 0; for (const q of G.projectiles || []) { if (q.reflected || q.dead) continue; if (Math.hypot(q.x - x, q.y - y) > r || Math.abs((q.z || 0) - zz) > 1.2) continue; q.reflected = true; q.vx = -q.vx; q.vy = -q.vy; q.vz = 0; q.life = 3; n++; } if (n) { cnt('reflect'); dmgNum(x, y, zz + 0.6, 'REFLECT', '#ffc040'); } return n; }
  function nearestFoe(x, y, r, skip) { let b = null, bd = r; for (const e of G.enemies) { if (!alive(e) || (skip && skip.has(e))) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd && losTo(x, y, e.x, e.y)) { bd = d; b = e; } } return b; }
  // ---------- launch: swords ----------
  const handPos = () => { const f = fw(); return { x: P.x + f.x * 0.55, y: P.y + f.y * 0.55, z: P.z + 1.05 }; };
  function aimDz() { return Math.max(-0.5, Math.min(0.5, -(P.pitch || 0) / 300)); }
  function beam(k, o) { if (window.M57 && M57.tune) o = M57.tune(k, o); const h = handPos(), f = fw(); return spawn(Object.assign({ kind: 'beam', key: k, x: h.x, y: h.y, z: P.z + 0.95, dx: f.x, dy: f.y, sp: 14, range: 8, w: 0.9, maxHits: 99, dmg: 20, col: SW[k].col, rgb: SW[k].rgb, style: k }, o)); }
  function thrown(k, o) {
    if (window.M57 && M57.tune) o = M57.tune(k, o);   // m57 weapon tuning (inert unless m57 sets it). Kill: ?m57wpn=0
    const h = handPos(), f = fw();
    const p = spawn(Object.assign({ kind: 'throw', key: k, x: h.x, y: h.y, z: P.z + 1.0, dx: f.x, dy: f.y, sp: 14, range: 10, phase: 'out', dmg: 30, ret: 20, tex: wtex(k), col: SW[k].col, rgb: SW[k].rgb, style: k, size: 0.9 }, o));
    if (p && HAND) { M.empty = p; P.c2empty = 1; }
    return p;
  }
  function launch(k) {
    const S = SW[k]; cnt('c2_' + k); M.last = k;
    snd('c2_' + S.snd, 0.85, S.fb, 0.8); shake(5);
    const f = fw(), h = handPos();
    burst(h.x + f.x * 0.4, h.y + f.y * 0.4, h.z, 8, S.rgb, 3, 0.4);
    lite(h.x, h.y, 3.5, S.rgb.map(v => v / 255), 1.2, 0.25);
    switch (k) {
      case 'base': beam(k, { dmg: 18, range: 7, maxHits: 2, w: 0.9, sp: 14 }); break;
      case 'rapier': if (window.M47 && M47.waltz && M47.waltz()) break; beam(k, { dmg: 22, range: 9, w: 0.3, sp: 24, healLeft: 6, style: 'needle' }); break;   // m47: SANGUINE WALTZ (?m47rapier=0 -> this old needle)
      case 'crimson': beam(k, { dmg: 24, range: 8, w: 1.0, noHeavy: 1, end: 'nova' }); break;
      case 'frost': beam(k, { dmg: 24, range: 8, w: 1.0, end: 'shards' }); break;
      case 'storm': beam(k, { dmg: 30, range: 9, w: 1.0, sp: 18, style: 'storm' }); break;
      case 'ruby': beam(k, { dmg: 34, range: 9, w: 0.45, sp: 20, healLeft: 9, style: 'ruby' }); break;
      case 'fire': beam(k, { dmg: 38, range: 9, w: 1.1, sp: 13, style: 'fire', lane: 1 }); break;
      case 'void': beam(k, { dmg: 42, range: 10, w: 1.2, sp: 12, noHeavy: 1, style: 'void', end: 'rift' }); break;
      case 'great': {
        if (window.M48 && M48.fire && M48.fire()) break;   // m48: HALLOWED ARCS (?m48holy=0 -> this old BLOOD CROSS)
        for (const s of [-1, 1]) { const a = P.ang + s * 0.16; beam(k, { dmg: 22, range: 8, w: 1.3, sp: 13, noHeavy: 1, dx: Math.cos(a), dy: Math.sin(a), turn: -s * 0.32, style: 'great', reflect: 1 }); }
        break;
      }
      case 'skull': spawn({ kind: 'beam', key: k, x: h.x, y: h.y, z: P.z + 1.0, dx: f.x, dy: f.y, sp: 11, range: 8, w: 0.5, maxHits: 99, dmg: 28, col: S.col, rgb: S.rgb, style: 'skull', tex: skullTex(), execute: 1 }); break;
      case 'spade': if (window.M46 && M46.fire && M46.fire()) break; cone(k, 20, 5, 0.35); break;   // m46: GRAVE LIGHT beam (?m46beam=0 -> this old cone)
      case 'maul': if (window.M49 && M49.toll && M49.toll()) break; spawn({ kind: 'wave', key: k, x: P.x, y: P.y, z: floorAt(P.x, P.y), a: P.ang, half: 0.44, r: 0.6, sp: 9, range: 6, dmg: 30, col: S.col, rgb: S.rgb }); break;   // m49: CATHEDRAL TOLL look (?m49maul=0 -> this old wave)
      case 'axe': {
        const two = P.relics && (P.relics.m13return || (Array.isArray(P.relics) && P.relics.includes('m13return')));
        if (two) { for (const s of [-1, 1]) { const a = P.ang + s * 0.2; thrown(k, { dmg: 26, ret: 26, range: 6.5, sp: 13, dx: Math.cos(a), dy: Math.sin(a), spin: 16, size: 0.8, twin: s }); } }
        else thrown(k, { dmg: 26, ret: 26, range: 6.5, sp: 13, spin: 16, size: 0.85 });
        break;
      }
      case 'trident': thrown(k, { dmg: 36, ret: 18, range: 12, sp: 18, spear: 1, size: 1.1, pin: 0.6, maxOut: 99 }); break;
      case 'halberd': thrown(k, { dmg: 40, ret: 20, range: 12, sp: 18, spear: 1, size: 1.2, stick: 1 }); break;
      case 'forge': thrown(k, { dmg: 45, ret: 20, range: 10, sp: 14, spin: 13, size: 0.95, bounces: 2, maxOut: 1 }); break;
      case 'voidhal': thrown(k, { dmg: 50, ret: 30, range: 10, sp: 13, spin: 15, size: 1.5, curve: 0.55, drag: 1 }); break;
    }
  }
  const delayed = [];
  function cone(k, dmg, r, half) {
    const S = SW[k], fx0 = fw(), ox = P.x, oy = P.y; let n = 0;
    for (const e of G.enemies) {
      if (!alive(e)) continue; const dx = e.x - ox, dy = e.y - oy, d = Math.hypot(dx, dy); if (d > r + (e.r || 0.4)) continue;
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - P.ang), Math.cos(Math.atan2(dy, dx) - P.ang))); if (da > half + 0.15) continue;
      if (!losTo(ox, oy, e.x, e.y)) continue;
      delayed.push({ t: d / 14, fn: () => { if (!alive(e)) return; hurt(e, dmg, { heavy: n === 0 ? 1 : 0 }, { dx: dx / d, dy: dy / d, kb: 4, col: S.col }); stagger(e, 0.5); } }); n++;
    }
    // flying earth + bone chips
    const zz = floorAt(P.x, P.y) + 0.3, cols = [RGB(110, 80, 50), RGB(80, 58, 36), RGB(150, 120, 80), RGB(220, 210, 180)];
    for (let i = 0; i < (low() ? 16 : 30); i++) { const a = P.ang + rand(-half, half), s = rand(4, 11); P_({ k: i % 6 ? 'spark' : 'dust', x: P.x + fx0.x * 0.7, y: P.y + fx0.y * 0.7, z: zz, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(2, 5), size: i % 4 ? 0.06 : 0.09, col: cols[i % 4], life: rand(0.5, 0.9) }); }
    if (typeof dust === 'function') dust(P.x + fx0.x * 1.2, P.y + fx0.y * 1.2, zz, 6);
    shake(7);
  }
  // ---------- whips ----------
  function wlaunch(k) {
    const S = WH[k]; cnt('w2_' + k); M.lastW = k; snd('c2_' + S.snd, 0.85, S.fb, 0.8); shake(4);
    const f = fw(), h = handPos();
    // play the lash with no damage (the visible crack/arc of the special)
    try { const tp = { x: P.x + f.x * 5, y: P.y + f.y * 5, z: P.z + 1 }; P.whip = { t: 0, done: true, hook: null, tx: null, tgt: tp, m22c: 1 }; } catch (e) { }
    switch (k) {
      case 'base': { // holy crack: ray 9.6 m, first 3 foes, swats projectiles on the line
        const hits = rayFoes(9.6, 0.55, 3); let i = 0;
        for (const e of hits) { hurt(e, 18, { heavy: i === 0 ? 1 : 0 }, { src: 'whip', col: S.col, kb: 3 }); i++; }
        for (let d = 1; d < 9.6; d += 1.2) reflectNear(P.x + f.x * d, P.y + f.y * d, P.z + 1, 0.9);
        const tipD = hits.length ? Math.hypot(hits[hits.length - 1].x - P.x, hits[hits.length - 1].y - P.y) : 6;
        spawn({ kind: 'crack', key: k, x: P.x + f.x * tipD, y: P.y + f.y * tipD, z: P.z + 1.05, dx: f.x, dy: f.y, life: 0.45, col: S.col, rgb: S.rgb, len: tipD });
        fx({ k: 'star', x: P.x + f.x * tipD, y: P.y + f.y * tipD, z: P.z + 1.05, sz: 2.4, col: [255, 240, 180], life: 0.3, n: 8 });
        lite(P.x + f.x * tipD, P.y + f.y * tipD, 4, [1, 0.9, 0.6], 1.4, 0.3);
        break;
      }
      case 'chain': {
        if (window.M28 && M28.k && M28.k.holychain) { spawn({ kind: 'serpent', holy: 1, key: k, x: h.x, y: h.y, z: floorAt(P.x, P.y) + 0.25, dx: f.x, dy: f.y, sp: 9, range: 8, dmg: 22, src: 'whip', col: '#fff0b0', rgb: [255, 240, 170], w: 0.7, maxHits: 99, ph: rand(0, 6) }); if (M28.n) M28.n.hchain = (M28.n.hchain || 0) + 1; break; }
        const e = rayFoes(9, 0.5, 1)[0];
        if (e) { hurt(e, 20, { heavy: 1 }, { src: 'whip', col: S.col, kb: 0 }); if (!isBoss(e)) { pull(e, P.x, P.y, 9); stagger(e, 0.45); } burst(e.x, e.y, e.z + e.h * 0.6, 10, [230, 235, 255], 4, 0.4); }
        const d = e ? Math.hypot(e.x - P.x, e.y - P.y) : 9;
        spawn({ kind: 'chain', key: k, x: P.x + f.x * d, y: P.y + f.y * d, z: P.z + 1.0, tgt: e, life: 0.5, col: S.col, rgb: S.rgb });
        break;
      }
      case 'fire': spawn({ kind: 'serpent', key: k, x: h.x, y: h.y, z: floorAt(P.x, P.y) + 0.25, dx: f.x, dy: f.y, sp: 9, range: 8, dmg: 22, src: 'whip', col: S.col, rgb: S.rgb, w: 0.7, maxHits: 99, ph: rand(0, 6) }); break;
      case 'blood': {
        if (window.M35 && M35.on && M35.k && M35.k.blood && typeof M35.blood === 'function') { try { M35.blood({ S, k, f, h, hurt, heal, spawn, fx, burst, lite, shake, alive, losTo, snd, cnt, P_, low }); break; } catch (e35) { err('m35blood', e35); } }   // m35: CRIMSON HARVEST (?m35blood=0 -> tether)
        const L = []; for (const e of G.enemies) { if (!alive(e)) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > 7) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - P.ang), Math.cos(Math.atan2(dy, dx) - P.ang))); if (da > 0.62 || !losTo(P.x, P.y, e.x, e.y)) continue; L.push([d, e]); }
        L.sort((a, b) => a[0] - b[0]); const tg = L.slice(0, 3).map(q => q[1]);
        let i = 0; for (const e of tg) { hurt(e, 24, { heavy: i === 0 ? 1 : 0 }, { src: 'whip', col: S.col, kb: 0.5 }); if (typeof addBleed === 'function') try { addBleed(e, 3); } catch (er) { } i++; }
        if (tg.length) { spawn({ kind: 'tether', key: k, x: P.x, y: P.y, z: P.z, tg, life: 1.5, heal: Math.min(9, tg.length * 3), healed: 0, col: S.col, rgb: S.rgb }); }
        else spawn({ kind: 'crack', key: k, x: P.x + f.x * 4, y: P.y + f.y * 4, z: P.z + 1.05, dx: f.x, dy: f.y, life: 0.4, col: S.col, rgb: S.rgb, len: 4 });
        break;
      }
      case 'net': if (window.M27 && M27.k && M27.k.scourge && window.M28 && M28.k && M28.k.scourgespecial && M28.judgment) { M28.judgment({ f, h, rayFoes, hurt, isBoss, stagger, losTo, fx, burst, lite, shake, spawn, cnt, alive }); break; }
      case 'net': if (window.M27 && M27.k && M27.k.scourge) { spawn({ kind: 'serpent', holy: 1, scourge: 1, big: 1.5, end: 'holyburst', key: k, x: h.x, y: h.y, z: floorAt(P.x, P.y) + 0.25, dx: f.x, dy: f.y, sp: 10, range: 11, dmg: 28, src: 'whip', col: '#ffe9a0', rgb: [255, 235, 160], w: 1.4, maxHits: 99, ph: rand(0, 6) }); if (M27.n) M27.n.scc2 = (M27.n.scc2 || 0) + 1; break; }
      spawn({ kind: 'net', key: k, x: h.x, y: h.y, z: P.z + 1.1, dx: f.x, dy: f.y, sp: 14, range: 10, phase: 'out', dmg: 32, col: S.col, rgb: S.rgb, tex: wtex('net'), size: 0.9, nr: 0.3 }); break;
      case 'censer': if (window.M27 && M27.k && M27.k.holy && !(window.M28 && M28.k && M28.k.comet)) { spawn({ kind: 'serpent', holy: 1, key: k, x: h.x, y: h.y, z: floorAt(P.x, P.y) + 0.25, dx: f.x, dy: f.y, sp: 9, range: 8, dmg: 22, src: 'whip', col: '#c8ffb0', rgb: [170, 255, 150], w: 0.7, maxHits: 99, ph: rand(0, 6) }); if (M27.n) M27.n.holyc2 = (M27.n.holyc2 || 0) + 1; break; }
      spawn({ kind: 'comet', key: k, x: h.x, y: h.y, z0: P.z + 1.1, z: P.z + 1.1, dx: f.x, dy: f.y, sp: 10, range: 9, dmg: 28, col: S.col, rgb: S.rgb }); break;
    }
  }
  function rayFoes(range, rad, max) {
    const f = fw(), out = [];
    for (const e of G.enemies) { if (!alive(e)) continue; const rx = e.x - P.x, ry = e.y - P.y, along = rx * f.x + ry * f.y; if (along < 0.2 || along > range + (e.r || 0.4)) continue; const lat = Math.abs(-rx * f.y + ry * f.x); if (lat > rad + (e.r || 0.4)) continue; if (!losTo(P.x, P.y, e.x, e.y)) continue; out.push([along, e]); }
    out.sort((a, b) => a[0] - b[0]); return out.slice(0, max).map(q => q[1]);
  }
  // ---------- per-frame projectile update ----------
  function endBeam(p) {
    p.on = false; const S = SW[p.key] || WH[p.key];
    if (p.end === 'nova') { aoe(p.x, p.y, 1.5, 10, null, { noHeavy: 1, col: '#ff3040', kb: 3 }, () => heal(2)); fx({ k: 'ring', x: p.x, y: p.y, z: floorAt(p.x, p.y) + 0.1, sz: 3, col: [255, 40, 60], life: 0.4 }); burst(p.x, p.y, p.z, 18, [255, 40, 60], 5, 0.5); if (typeof spray === 'function') spray(p.x, p.y, p.z, 0, 0, 0.5, low() ? 6 : 12, 3, 3.1, 'flesh'); snd('c2_blood_burst', 0.7, 'gib'); cnt('nova'); }
    if (p.end === 'shards') { for (let i = 0; i < 5; i++) { const a = Math.atan2(p.dy, p.dx) + (i - 2) * 0.55; spawn({ kind: 'beam', key: 'frost', x: p.x, y: p.y, z: p.z, dx: Math.cos(a), dy: Math.sin(a), sp: 15, range: 2.5, w: 0.25, maxHits: 1, dmg: 6, col: '#c8f4ff', rgb: [200, 244, 255], style: 'shard', noHeavy: 1 }); } burst(p.x, p.y, p.z, 16, [200, 240, 255], 4, 0.6); snd('c2_ice_shatter', 0.75, 'glint'); cnt('shards'); }
    if (p.end === 'holyburst') { const n0 = aoe(p.x, p.y, 2.2, 18, null, { noHeavy: 1, src: 'whip', col: p.col, kb: 2 }); fx({ k: 'ring', x: p.x, y: p.y, z: floorAt(p.x, p.y) + 0.1, sz: 4.4, col: [255, 235, 160], life: 0.5 }); burst(p.x, p.y, p.z + 0.3, 26, [255, 240, 180], 6, 0.6, 'ember'); burst(p.x, p.y, p.z + 0.3, 14, [120, 255, 150], 5, 0.5); cnt('holyburst'); }
    if (p.end === 'rift') { spawn({ kind: 'rift', key: 'void', x: p.x, y: p.y, z: floorAt(p.x, p.y), life: 1.05, col: S.col, rgb: S.rgb }); cnt('rift'); }
  }
  function stepBeam(p, dt) {
    if (p.turn) { const a = Math.atan2(p.dy, p.dx) + p.turn * dt; p.dx = Math.cos(a); p.dy = Math.sin(a); }
    const st = p.sp * dt, n = Math.max(1, Math.ceil(st / 0.25));
    for (let i = 0; i < n; i++) {
      const nx = p.x + p.dx * st / n, ny = p.y + p.dy * st / n;
      if (p.kind === 'serpent') p.z = floorAt(nx, ny) + 0.25;
      if (wallAt(nx, ny, p.kind === 'serpent' ? p.z + 0.1 : p.z - 0.6)) { burst(p.x, p.y, p.z, 8, p.rgb, 3, 0.4); endBeam(p); return; }
      p.x = nx; p.y = ny; p.d += st / n;
      for (const e of eHitsLine(p.x, p.y, p.z, p.w * 0.5)) {
        if (p.hit.has(e)) continue; p.hit.add(e); p.nhit++;
        let base = p.dmg;
        if (p.style === 'ruby') e.rubyN = (e.rubyN || 0) + 1; // +1 here, +1 from the sword rider = 2 stacks
        if (p.execute && !isBoss(e) && e.hp > 0 && e.hp / (e.maxhp || e.maxHp) < 0.3) { base = e.hp / swMul() + 1; dmgNum(e.x, e.y, e.z + e.h + 0.45, 'EXECUTE', '#b0ff70'); cnt('execute'); }
        hurt(e, base, p, { src: p.src || 'sword', col: p.col, kb: p.style === 'void' ? 0.5 : 2.5 });
        if (p.healLeft > 0) { const hv = Math.min(p.style === 'ruby' ? 3 : 2, p.healLeft); p.healLeft -= hv; heal(hv); }
        if (p.style === 'void') pull(e, p.x + p.dx, p.y + p.dy, 2);
        burst(e.x, e.y, e.z + e.h * 0.6, 8, p.rgb, 4, 0.4);
        if (p.nhit >= p.maxHits) { endBeam(p); return; }
      }
      if (p.reflect) reflectNear(p.x, p.y, p.z, p.w * 0.6);
      if (p.lane && window.M13 && M13.C && M13.C.addFire && p.d - (p.laneD || 0) > 0.7) { p.laneD = p.d; M13.C.addFire(p.x, p.y, 2.0); }
      else if (p.lane && !(window.M13 && M13.C && M13.C.addFire)) { for (const e of G.enemies) if (alive(e) && Math.hypot(e.x - p.x, e.y - p.y) < 0.8) e.burnT = Math.max(e.burnT || 0, 2); }
      if (p.d >= p.range) { endBeam(p); return; }
    }
    // trail sparks / flavour
    const q = low() ? 0.5 : 1;
    if (Math.random() < dt * 40 * q) {
      const st2 = p.style, c = p.rgb;
      if (st2 === 'fire' || p.kind === 'serpent') P_({ k: 'ember', x: p.x + rand(-0.3, 0.3), y: p.y + rand(-0.3, 0.3), z: p.z + rand(-0.2, 0.3), vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: rand(0.6, 1.8), size: 0.05, col: p.holy ? (Math.random() < 0.4 ? RGB(255, 245, rand(170, 220) | 0) : RGB(rand(110, 190) | 0, 255, rand(120, 170) | 0)) : RGB(255, rand(120, 200) | 0, 40), life: rand(0.4, 0.8) });
      else if (st2 === 'void') P_({ k: 'mote', x: p.x + rand(-0.5, 0.5), y: p.y + rand(-0.5, 0.5), z: p.z + rand(-0.4, 0.4), vx: -p.dx * 2, vy: -p.dy * 2, vz: rand(-0.2, 0.4), size: 0.05, col: RGB(150, 80, 255), life: 0.5 });
      else if (st2 === 'skull') P_({ k: 'ember', x: p.x, y: p.y, z: p.z + 0.2, vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), vz: rand(0.5, 1.2), size: 0.05, col: RGB(140, 255, 90), life: 0.6 });
      else P_({ k: 'spark', x: p.x + rand(-0.2, 0.2), y: p.y + rand(-0.2, 0.2), z: p.z + rand(-0.2, 0.2), vx: -p.dx, vy: -p.dy, vz: rand(-0.3, 0.6), size: 0.03, col: RGB(c[0], c[1], c[2]), life: 0.35 });
    }
    if (p.style === 'storm' && Math.random() < dt * 6) lite(p.x, p.y, 3, [0.7, 0.8, 1], 1.0, 0.12);
  }
  function catchIt(p) {
    p.on = false; if (M.empty === p) { M.empty = null; P.c2empty = 0; }
    snd(p.key === 'forge' ? 'c2_hammer_catch' : 'c2_hammer_catch', 0.6, 'clink', 0.6); cnt('catch'); P.kick = (P.kick || 0) - 6;
    const h = handPos(); burst(h.x, h.y, h.z, 6, p.rgb, 2, 0.3);
  }
  function stepThrow(p, dt) {
    if (p.phase === 'stick') {
      p.st += dt;
      if (!p.struck && p.st > 0.25) { p.struck = 1; strike(p); }
      if (p.st > 0.5) { p.phase = 'back'; p.hit.clear(); }
      return;
    }
    if (p.phase === 'out') {
      if (p.curve) { const a = Math.atan2(p.dy, p.dx) + p.curve * dt * (p.t < 0.3 ? 0.2 : p.t < 0.75 ? 1 : 1.8); p.dx = Math.cos(a); p.dy = Math.sin(a); }
      if (p.retarget && alive(p.retarget)) { const a = Math.atan2(p.retarget.y - p.y, p.retarget.x - p.x); p.dx = Math.cos(a); p.dy = Math.sin(a); p.z += ((p.retarget.z + p.retarget.h * 0.55) - p.z) * Math.min(1, dt * 8); }
      const st = p.sp * dt, n = Math.max(1, Math.ceil(st / 0.25));
      for (let i = 0; i < n; i++) {
        const nx = p.x + p.dx * st / n, ny = p.y + p.dy * st / n;
        if (wallAt(nx, ny, p.z - 0.6)) { burst(p.x, p.y, p.z, 10, p.rgb, 3, 0.4); if (p.key === 'forge') impact(p, null); if (p.stick) { p.phase = 'stick'; p.st = 0; } else { p.phase = 'back'; p.hit.clear(); } SFX.play('clink', 0.5); return; }
        p.x = nx; p.y = ny; p.d += st / n;
        for (const e of eHitsLine(p.x, p.y, p.z, p.size * 0.4)) {
          if (p.hit.has(e)) continue; p.hit.add(e); p.nhit++;
          if (p.key === 'forge') { impact(p, e); return; }
          hurt(e, p.dmg, p, { col: p.col, kb: 3 });
          if (p.pin && !p.pinned && !isBoss(e)) { p.pinned = 1; stagger(e, p.pin); cnt('pin'); }
          if (p.key === 'trident') { if (typeof spray === 'function') spray(e.x, e.y, e.z + e.h * 0.6, p.dx, p.dy, 0.4, low() ? 4 : 8, 3, 0.6, 'ecto'); burst(e.x, e.y, e.z + e.h * 0.6, 12, [120, 230, 255], 4, 0.5); snd('c2_splash', 0.6, 'hit'); }
          else burst(e.x, e.y, e.z + e.h * 0.6, 10, p.rgb, 4, 0.4);
        }
        if (p.d >= p.range) { if (p.stick) { p.phase = 'stick'; p.st = 0; } else { p.phase = 'back'; p.hit.clear(); } return; }
      }
    } else { // back to the hand
      const h = handPos(), dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy);
      const sp = Math.max(p.sp, 16) * (M.recall ? 1.8 : 1);
      if (d < 0.6 || p.t > 6) { catchIt(p); return; }
      const st = Math.min(d, sp * dt); p.dx = dx / d; p.dy = dy / d; p.x += p.dx * st; p.y += p.dy * st; p.z += (h.z - p.z) * Math.min(1, dt * 6);
      for (const e of eHitsLine(p.x, p.y, p.z, p.size * 0.4)) {
        if (p.hit.has(e)) continue; p.hit.add(e);
        hurt(e, p.ret, p, { col: p.col, kb: p.drag ? 0 : 2, noHeavy: 1 });
        if (p.drag && alive(e)) pull(e, P.x, P.y, p.pull || 5);
        if (p.drag && !alive(e)) { heal(2); }
      }
    }
    // trail
    const c = p.rgb, q = low() ? 0.5 : 1;
    if (Math.random() < dt * 50 * q) {
      if (p.key === 'forge') P_({ k: 'ember', x: p.x + rand(-0.2, 0.2), y: p.y + rand(-0.2, 0.2), z: p.z + rand(-0.2, 0.2), vx: rand(-0.6, 0.6), vy: rand(-0.6, 0.6), vz: rand(0.3, 1.5), size: 0.055, col: RGB(255, rand(110, 210) | 0, 40), life: rand(0.4, 0.8) });
      else if (p.key === 'trident') P_({ k: 'spark', x: p.x + rand(-0.15, 0.15), y: p.y + rand(-0.15, 0.15), z: p.z, vx: rand(-0.8, 0.8), vy: rand(-0.8, 0.8), vz: rand(0, 1.5), size: 0.035, col: RGB(140, 230, 255), life: 0.5 });
      else if (p.key === 'voidhal') P_({ k: 'mote', x: p.x + rand(-0.6, 0.6), y: p.y + rand(-0.6, 0.6), z: p.z + rand(-0.3, 0.3), vx: 0, vy: 0, vz: rand(0, 0.4), size: 0.06, col: RGB(160, 90, 255), life: 0.6 });
      else P_({ k: 'spark', x: p.x, y: p.y, z: p.z, vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: rand(0, 1), size: 0.03, col: RGB(c[0], c[1], c[2]), life: 0.35 });
    }
    if (p.key === 'forge' || p.key === 'halberd') lite(p.x, p.y, 2.6, c.map(v => v / 255), 0.9, 0.12);
  }
  function impact(p, e) { // Mjolnir
    const x = e ? e.x : p.x, y = e ? e.y : p.y, zz = e ? e.z + e.h * 0.55 : p.z;
    if (e) hurt(e, p.nhit <= 1 ? p.dmg : 30, p, { col: '#ffc040', kb: 5 }); // first hit heavy => the forge's own 16 slam
    if (!e) aoe(x, y, 2, 16, null, { noHeavy: 1, col: '#ff9030', kb: 3 });
    fx({ k: 'star', x, y, z: zz, sz: 3.6, col: [255, 200, 90], life: 0.32, n: 8 });
    fx({ k: 'ring', x, y, z: floorAt(x, y) + 0.08, sz: 4, col: [255, 150, 50], life: 0.45 });
    lite(x, y, 6, [1, 0.7, 0.3], 2.2, 0.35);
    burst(x, y, zz, low() ? 16 : 30, [255, 170, 60], 7, 0.7, 'ember'); burst(x, y, zz, 12, [255, 255, 220], 6, 0.3);
    if (typeof dust === 'function') dust(x, y, floorAt(x, y) + 0.1, 6);
    G.flashR = Math.max(G.flashR || 0, 0.1); shake(9); snd('c2_hammer_impact', 0.9, 'heavy'); cnt('impact');
    // ricochet to the next foe
    if (e && p.bounces > 0) { const nb = nearestFoe(x, y, 4, p.hit); if (nb) { p.bounces--; p.retarget = nb; p.d = Math.max(0, p.range - 4.5); p.x = x; p.y = y; return; } }
    p.retarget = null; p.phase = 'back'; p.hit.clear();
  }
  function strike(p) { // halberd lightning
    const up = LEVEL.m20 && FL && FL.cur && FL.defs[FL.cur] && FL.defs[FL.cur].which === 'up';
    const dmg = up ? 34 : 22; aoe(p.x, p.y, p.sr || 1.8, dmg, null, { noHeavy: 1, src: 'magic', col: '#c0e0ff', kb: 2 }, e => stagger(e, 0.3));
    spawn({ kind: 'bolt', key: 'halberd', x: p.x, y: p.y, z: floorAt(p.x, p.y), life: 0.4, col: '#d8e4ff', rgb: [200, 215, 255], seed: Math.random() * 1000 });
    fx({ k: 'ring', x: p.x, y: p.y, z: floorAt(p.x, p.y) + 0.08, sz: 3.6, col: [190, 210, 255], life: 0.4 });
    lite(p.x, p.y, 7, [0.75, 0.85, 1], 2.6, 0.3); G.flashR = Math.max(G.flashR || 0, 0.12); shake(8);
    burst(p.x, p.y, floorAt(p.x, p.y) + 0.3, low() ? 14 : 26, [200, 220, 255], 6, 0.5); snd('c2_lightning_strike', 0.9, 'heavy'); cnt('strike');
  }
  function stepWave(p, dt) {
    p.r += p.sp * dt;
    for (const e of G.enemies) {
      if (!alive(e) || p.hit.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (Math.abs(d - p.r) > 0.55 + (e.r || 0.4)) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.a), Math.cos(Math.atan2(dy, dx) - p.a))); if (da > p.half) continue;
      p.hit.add(e); hurt(e, p.dmg, p, { dx: dx / d, dy: dy / d, kb: 5, col: p.col }); stagger(e, 0.6);
    }
    if (Math.random() < dt * 30 * (low() ? 0.5 : 1)) { const a = p.a + rand(-p.half, p.half); P_({ k: 'dust', x: p.x + Math.cos(a) * p.r, y: p.y + Math.sin(a) * p.r, z: p.z + 0.1, vx: Math.cos(a), vy: Math.sin(a), vz: rand(0.5, 1.5), size: 0.08, col: RGB(160, 130, 90), life: 0.6 }); }
    if (p.r >= p.range) p.on = false;
  }
  function stepRift(p, dt) {
    if (p.t < 0.8) { for (const e of G.enemies) if (alive(e) && Math.hypot(e.x - p.x, e.y - p.y) < 3) pull(e, p.x, p.y, 10 * dt * 6); if (Math.random() < dt * 40) { const a = rand(0, TAU2), r = rand(1, 3); P_({ k: 'mote', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z: p.z + rand(0.2, 1.4), vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1.6, vz: 0, size: 0.06, col: RGB(170, 100, 255), life: 0.6 }); } }
    else if (!p.boom) { p.boom = 1; aoe(p.x, p.y, 2.2, 40, null, { noHeavy: 1, col: '#c080ff', kb: 4 }); fx({ k: 'star', x: p.x, y: p.y, z: p.z + 0.8, sz: 4, col: [190, 120, 255], life: 0.35, n: 6 }); lite(p.x, p.y, 6, [0.7, 0.4, 1], 2.2, 0.3); burst(p.x, p.y, p.z + 0.8, low() ? 16 : 28, [190, 120, 255], 6, 0.6); shake(8); snd('c2_rift_implode', 0.9, 'heavy'); cnt('implode'); }
  }
  function stepNet(p, dt) {
    if (p.phase === 'out') {
      p.nr = Math.min(2.5, 0.3 + p.d / p.range * 2.4);
      const st = p.sp * dt, nx = p.x + p.dx * st, ny = p.y + p.dy * st;
      let land = p.d + st >= p.range || wallAt(nx, ny, p.z - 0.6);
      if (!land) { p.x = nx; p.y = ny; p.d += st; if (eHitsLine(p.x, p.y, p.z, 0.5).length) land = true; }
      if (land) {
        p.phase = 'land'; p.lt = 0; p.nr = 2.5; let i = 0;
        for (const e of G.enemies) { if (!alive(e) || Math.hypot(e.x - p.x, e.y - p.y) > 2.5 + (e.r || 0.4)) continue; hurt(e, p.dmg, { heavy: i === 0 ? 1 : 0 }, { src: 'whip', col: p.col, kb: 0.5 }); e.m20netT = Math.max(e.m20netT || 0, 1.5); i++; }
        burst(p.x, p.y, p.z, 16, [140, 240, 255], 4, 0.5); snd('c2_splash', 0.6, 'clink'); cnt('net');
      }
    } else if (p.phase === 'land') { p.lt += dt; if (p.lt > 0.9) p.phase = 'back'; }
    else { const h = handPos(), dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy); if (d < 0.6) { p.on = false; return; } const st = Math.min(d, 20 * dt); p.x += dx / d * st; p.y += dy / d * st; p.nr = Math.max(0.2, p.nr - dt * 5); }
  }
  function stepComet(p, dt) {
    const st = p.sp * dt, nx = p.x + p.dx * st, ny = p.y + p.dy * st; p.d += st;
    const arc = Math.sin(Math.PI * Math.min(1, p.d / p.range)) * 1.6; const fz = floorAt(nx, ny);
    p.z = p.z0 + arc - (p.d / p.range) * (p.z0 - fz - 0.3);
    let boom = p.d >= p.range || wallAt(nx, ny, p.z - 0.4) || eHitsLine(nx, ny, p.z, 0.45).length > 0;
    p.x = nx; p.y = ny;
    if (Math.random() < dt * 60 * (low() ? 0.5 : 1)) { P_({ k: 'ember', x: p.x + rand(-0.15, 0.15), y: p.y + rand(-0.15, 0.15), z: p.z, vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), vz: rand(0.2, 1.2), size: 0.05, col: RGB(110, 255, rand(100, 160) | 0), life: rand(0.4, 0.8) }); P_({ k: 'smoke', x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0.5, size: 0.18, col: RGB(70, 90, 70), life: 0.9 }); }
    if (boom) {
      p.on = false; const x = p.x, y = p.y, fz2 = floorAt(x, y);
      aoe(x, y, 1.8, p.dmg, { heavy: 1 }, { src: 'whip', col: '#70ff90', kb: 3 });
      if (window.M20 && Array.isArray(M20.pyres)) { const n0 = M20.pyres.length; const tpl = n0 ? Object.assign({}, M20.pyres[n0 - 1]) : null; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU2; M20.pyres.push(Object.assign({}, tpl || {}, { x: x + Math.cos(a) * 0.9, y: y + Math.sin(a) * 0.9, t: 0, tick: 0 })); } if (M20.pyres.length > 12) M20.pyres.splice(0, M20.pyres.length - 12); }
      fx({ k: 'star', x, y, z: fz2 + 0.6, sz: 3.4, col: [120, 255, 140], life: 0.32, n: 8 }); fx({ k: 'ring', x, y, z: fz2 + 0.08, sz: 4.2, col: [90, 255, 120], life: 0.45 });
      lite(x, y, 6, [0.4, 1, 0.5], 2.2, 0.35); burst(x, y, fz2 + 0.4, low() ? 16 : 30, [110, 255, 140], 6, 0.7, 'ember'); shake(7); snd('c2_hammer_impact', 0.7, 'heavy'); cnt('comet');
    }
  }
  function stepTether(p, dt) {
    const want = p.heal * Math.min(1, p.t / p.life), give = want - p.healed; if (give >= 1) { p.healed += Math.floor(give); heal(Math.floor(give)); }
    if (p.t >= p.life) { if (p.healed < p.heal) heal(p.heal - p.healed); p.on = false; return; }
    for (const e of p.tg) if (alive(e) && Math.random() < dt * 14) { const k = Math.random(); const h = handPos(); P_({ k: 'blood', x: e.x + (h.x - e.x) * k, y: e.y + (h.y - e.y) * k, z: e.z + e.h * 0.6 + (h.z - e.z - e.h * 0.6) * k, vx: (h.x - e.x) * 0.8, vy: (h.y - e.y) * 0.8, vz: 0.4, size: 0.04, col: RGB(200, 10, 30), life: 0.35 }); }
  }
  function step(dt) {
    tok += dt * 550; lightT -= dt; let n = 0;
    for (let i = delayed.length - 1; i >= 0; i--) { delayed[i].t -= dt; if (delayed[i].t <= 0) { try { delayed[i].fn(); } catch (e) { err('dl', e); } delayed.splice(i, 1); } }
    for (const p of POOL) {
      if (!p.on) continue; n++; p.t += dt;
      try {
        if (p.kind === 'beam' || p.kind === 'serpent') stepBeam(p, dt);
        else if (p.kind === 'throw') stepThrow(p, dt);
        else if (p.kind === 'wave') stepWave(p, dt);
        else if (p.kind === 'rift') { stepRift(p, dt); if (p.t > p.life) p.on = false; }
        else if (p.kind === 'net') stepNet(p, dt);
        else if (p.kind === 'comet') stepComet(p, dt);
        else if (p.kind === 'tether') stepTether(p, dt);
        else if (p.t > (p.life || 0.4)) p.on = false;
        if (p.on && TRAIL && (p.kind === 'beam' || p.kind === 'throw' || p.kind === 'serpent' || p.kind === 'comet' || p.kind === 'net')) { p.trT -= dt; if (p.trT <= 0) { p.trT = 0.016; p.tr.push(p.x, p.y, p.z); if (p.tr.length > 30) p.tr.splice(0, 3); } }
      } catch (e) { err('step ' + p.kind, e); p.on = false; }
    }
    M.live = n;
    if (M.empty && !M.empty.on) { M.empty = null; P.c2empty = 0; }
  }
  function clearAll() { for (const p of POOL) p.on = false; delayed.length = 0; M.empty = null; if (typeof P !== 'undefined') P.c2empty = 0; M.cd = 0; M.wcd = 0; }
  M.clear = clearAll;
  // ---------- input driver ----------
  let WT = 0, wReady = false, readyPlayed = false, lastStage = null;
  const offHeld = () => !!((typeof MB !== 'undefined' && MB[2]) || (typeof K !== 'undefined' && K.KeyK) || (typeof PAD !== 'undefined' && PAD.l2));
  M.recall = false;
  const _up = updatePlayer;
  updatePlayer = function (dt) {
    const t0 = performance.now();
    const prev = CH.t;
    let ate = false;
    try {
      if (G.state === 'play' && M.empty && HAND) {
        if ((typeof MBP !== 'undefined' && MBP[0]) || (typeof KP !== 'undefined' && KP.KeyJ)) { MBP[0] = false; if (KP) delete KP.KeyJ; ate = true; if (!M.recall) { M.recall = true; M.empty.phase = M.empty.phase === 'out' || M.empty.phase === 'stick' ? 'back' : M.empty.phase; M.empty.hit.clear(); cnt('recall'); SFX.play('swing', 0.4); } }
      }
    } catch (e) { err('pre', e); }
    const r = _up.apply(this, arguments);
    try {
      if (typeof RUN !== 'undefined' && lastStage !== RUN.stage) { lastStage = RUN.stage; clearAll(); }
      if (G.state !== 'play') { if (G.state !== 'pause') { if (live().length) clearAll(); } return r; }
      loadSnd();
      if (!M.warm && Engine.imgs && Engine.imgs.ic_m20forgehammer) { M.warm = 1; try { for (const k in TEXSRC) wtex(k); skullTex(); } catch (e) { err('warm', e); } }
      if (M.cd > 0) M.cd -= dt; if (M.wcd > 0) M.wcd -= dt;
      // finisher while the weapon is out: it snaps back into the hand
      if (M.empty && G.finisher) catchIt(M.empty);
      if (!M.empty) M.recall = false;
      if (M.empty && HAND) { CH.t = 0; CH.ready = false; if (P.sw && P.sw.t < 0.06) P.sw = null; }
      const on = enabled();
      // sword stage 2: m20f released this frame (fresh m20c swing) after a hold past STAGE2
      if (on && P.sw && P.sw.m20c && !P.sw.c2 && P.sw.t < 0.05 && prev >= STAGE2 && M.cd <= 0 && !P.pistol) {
        const k = wkey(); P.sw.c2 = 1; if (SW[k]) { M.cd = SW[k].cd; M.pend = { k, t: 0.06 }; }
      }
      if (M.pend) { M.pend.t -= dt; if (M.pend.t <= 0) { const k = M.pend.k; M.pend = null; try { launch(k); } catch (e) { err('launch ' + k, e); } } }
      // ready chime at 1.0 s
      if (on && CH.t >= STAGE2 && M.cd <= 0 && !readyPlayed && !M.empty) { readyPlayed = true; snd('c2_ready', 0.55, 'glint', 0.9); cnt('ready2'); }
      if (CH.t < STAGE2) readyPlayed = false;
      // whip: hold the off-hand 0.7 s after the lash is done, release to cast
      if (on && WHIPS && P.off === 'whip' && !P.pistol && !P.latch) {
        const h = offHeld();
        if (h && !P.whip) { WT += dt; if (WT >= WSTAGE && !wReady && M.wcd <= 0) { wReady = true; snd('c2_ready', 0.5, 'glint', 0.8); cnt('wready'); } }
        else if (!h) { if (wReady && M.wcd <= 0 && !P.whip) { const k = whkey(); if (WH[k]) { M.wcd = WH[k].cd; try { wlaunch(k); } catch (e) { err('wl ' + k, e); } } } WT = 0; wReady = false; }
        else if (P.whip && !P.whip.m22c) { WT = 0; wReady = false; }
      } else { WT = 0; wReady = false; }
      M.wt = WT;
      step(dt);
    } catch (e) { err('post', e); }
    const ms = performance.now() - t0; M.ms = M.ms * 0.95 + ms * 0.05; return r;
  };
  // ---------- HUD ring (outside the m20f ring) ----------
  window.M8DRAW = window.M8DRAW || [];
  M8DRAW.push(function (ctx) {
    if (G.state !== 'play' || !enabled()) return false;
    const cx = W / 2, cy = H / 2 + 14; let drew = false;
    ctx.save();
    if (CH.t > CH_SHOW && !M.empty) {
      const S = SW[wkey()] || SW.base, k = Math.min(1, (CH.t - 0.5) / (STAGE2 - 0.5)), cd = M.cd > 0;
      ctx.globalAlpha = 0.9; ctx.strokeStyle = 'rgba(20,8,30,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, TAU2); ctx.stroke();
      if (cd) { ctx.strokeStyle = '#504060'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, 11, -Math.PI / 2, -Math.PI / 2 + TAU2 * (1 - M.cd / S.cd)); ctx.stroke(); }
      else if (CH.t > 0.5) {
        const full = k >= 1; ctx.strokeStyle = full ? S.col : '#9080a8'; ctx.lineWidth = full ? 2 : 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, 11, -Math.PI / 2, -Math.PI / 2 + TAU2 * k); ctx.stroke();
        if (full) { ctx.globalAlpha = 0.35 + 0.25 * Math.sin(G.t * 18); ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1; text(ctx, S.nm, cx, cy + 20, S.col, 'center'); }
      }
      drew = true;
    }
    if (WT > 0.12 && P.off === 'whip') {
      const S = WH[whkey()] || WH.base, k = Math.min(1, WT / WSTAGE), cd = M.wcd > 0, x0 = cx - 26;
      ctx.globalAlpha = 0.9; ctx.strokeStyle = 'rgba(20,8,30,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x0, cy, 6, 0, TAU2); ctx.stroke();
      ctx.strokeStyle = cd ? '#504060' : k >= 1 ? S.col : '#9080a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x0, cy, 6, -Math.PI / 2, -Math.PI / 2 + TAU2 * (cd ? 1 - M.wcd / S.cd : k)); ctx.stroke();
      if (k >= 1 && !cd) text(ctx, S.nm, x0, cy + 12, S.col, 'center');
      drew = true;
    }
    ctx.restore(); return drew;
  });
  const CH_SHOW = 0.55;
  // ---------- world rendering: sprites ----------
  const _cs = collectSprites;
  collectSprites = function (cam) {
    const S = _cs.apply(this, arguments);
    try {
      for (const p of POOL) {
        if (!p.on) continue;
        if ((p.kind === 'throw' || p.kind === 'net') && p.tex) {
          const sz = p.size || 1; let rot = 0;
          if (p.spin) rot = p.t * p.spin * (p.twin === -1 ? -1 : 1);
          else { // spear: point along the screen-space direction of travel
            const a = project(cam, p.x, p.y, p.z), b = project(cam, p.x + p.dx * 0.5, p.y + p.dy * 0.5, p.z);
            if (a && b) rot = Math.atan2(b.x - a.x, -(b.y - a.y)); if (p.phase === 'back') rot += Math.PI; if (p.phase === 'stick') rot = Math.PI * 0.85;
          }
          const spectral = !HAND;
          S.push({ tex: p.tex, x: p.x, y: p.y, z: p.z - sz / 2, w: sz, h: sz, rot, lit: false, glow: 0.5, shadow: false, alpha: spectral ? 0.85 : 1, tint: spectral ? [p.rgb[0], p.rgb[1], p.rgb[2], 0.35] : null });
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - sz * 0.8, w: sz * 1.8, h: sz * 1.6, add: true, alpha: 0.45, lit: false, shadow: false, tint: [p.rgb[0], p.rgb[1], p.rgb[2], 1] });
        } else if (p.kind === 'beam' && p.tex) {
          const w = 0.6 + 0.05 * Math.sin(p.t * 30); S.push({ tex: p.tex, x: p.x, y: p.y, z: p.z - w / 2, w, h: w, lit: false, glow: 0.6, shadow: false });
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.6, w: 1.5, h: 1.3, add: true, alpha: 0.5, lit: false, shadow: false, tint: [140, 255, 90, 1] });
        } else if (p.kind === 'beam' || p.kind === 'serpent') {
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - p.w * 0.7, w: p.w * 2.2, h: p.w * 1.5, add: true, alpha: 0.5, lit: false, shadow: false, tint: [p.rgb[0], p.rgb[1], p.rgb[2], 1] });
          if (p.kind === 'serpent' || p.style === 'fire') for (let i = 0; i < 3; i++) { const f = ((G.t * 14 + i * 1.3) | 0) % 4; const bg = p.big || 1; S.push({ tex: (p.holy && Engine.tex.gflame0 ? 'gflame' : 'flame') + f, x: p.x - p.dx * i * 0.35 * bg, y: p.y - p.dy * i * 0.35 * bg, z: p.z - 0.25 * bg, w: (0.4 - i * 0.08) * bg, h: (0.7 - i * 0.14) * bg, lit: false, glow: 0.4, shadow: false }); }
        } else if (p.kind === 'comet') {
          const f = ((G.t * 14) | 0) % 4;
          S.push({ tex: 'gflame' + f, x: p.x, y: p.y, z: p.z - 0.2, w: 0.45, h: 0.7, lit: false, glow: 0.5, shadow: false });
          S.push({ tex: Engine.tex.ic_m20censer ? 'ic_m20censer' : 'glow_w', x: p.x, y: p.y, z: p.z - 0.25, w: 0.5, h: 0.5, lit: false, glow: 0.3, shadow: false, rot: p.t * 8 });
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.8, w: 1.8, h: 1.6, add: true, alpha: 0.5, lit: false, shadow: false, tint: [90, 255, 120, 1] });
        } else if (p.kind === 'rift') {
          const k = p.t < 0.8 ? 0.6 + p.t * 0.5 : Math.max(0, 1 - (p.t - 0.8) * 4);
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z + 0.1, w: 3 * k, h: 2.2 * k, add: true, alpha: 0.6, lit: false, shadow: false, tint: [150, 80, 255, 1] });
        } else if (p.kind === 'bolt') {
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z, w: 3, h: 3, add: true, alpha: 0.7 * (1 - p.t / p.life), lit: false, shadow: false, tint: [200, 220, 255, 1] });
        }
      }
    } catch (e) { err('spr', e); }
    return S;
  }; try { if (!/[?&]fndV3(mk)?=0(&|$)/.test(location.search)) for (const k in _cs) if (!(k in collectSprites)) collectSprites[k] = _cs[k]; } catch (e) { }   // fndV3: keep earlier hook markers (_m21i/_m21g race)
  // ---------- world rendering: 2D overlays (crescents, ribbons, lightning, nets, tethers, rings) ----------
  const occl = pr => { try { const ix = (pr.x * RK) | 0, iy = (pr.y * RK) | 0; if (ix < 0 || iy < 0 || ix >= EW || iy >= EH) return false; return ZB[iy * EW + ix] < pr.d - 0.25; } catch (e) { return false; } };
  const css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function ribbon(ctx, cam, p, w0, colA, colB) {
    const tr = p.tr; if (tr.length < 6) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    let prev = null; const n = tr.length / 3;
    for (let i = 0; i < n; i++) {
      const pr = project(cam, tr[i * 3], tr[i * 3 + 1], tr[i * 3 + 2]); if (!pr || pr.d < 0.3) { prev = null; continue; }
      if (prev && !occl(pr)) { const k = i / n; ctx.strokeStyle = k > 0.6 ? colB : colA; ctx.globalAlpha = k * 0.85; ctx.lineWidth = Math.max(1, Math.min(18, w0 * pr.s * k)); ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pr.x, pr.y); ctx.stroke(); }
      prev = pr;
    }
    ctx.globalAlpha = 1;
  }
  function crescent(ctx, cam, p) {
    const nx = -p.dy, ny = p.dx, w = p.w, c = p.rgb, k = Math.min(1, p.t * 8), fade = Math.min(1, (p.range - p.d) * 0.8 + 0.2);
    const pts = [], inn = [];
    for (let i = 0; i <= 10; i++) { const s = (i / 10 - 0.5) * w * k, bend = (s * s) / (w * 0.5 + 0.01) * 0.9; const wob = p.style === 'storm' ? rand(-0.06, 0.06) : 0;
      const a = project(cam, p.x + nx * s - p.dx * bend, p.y + ny * s - p.dy * bend, p.z + wob + s * 0.12); const th = 0.42 * (1 - Math.pow(2 * i / 10 - 1, 2));
      const b = project(cam, p.x + nx * s - p.dx * (bend + th), p.y + ny * s - p.dy * (bend + th), p.z + wob + s * 0.12);
      if (!a || !b || a.d < 0.3) return; pts.push(a); inn.push(b); }
    if (occl(pts[5])) return;
    const dark = p.style === 'void';
    ctx.globalCompositeOperation = dark ? 'source-over' : 'lighter';
    ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = dark ? 'rgba(20,0,40,0.85)' : css(c, 0.75);
    ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); for (let i = inn.length - 1; i >= 0; i--) ctx.lineTo(inn[i].x, inn[i].y); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = dark ? '#c080ff' : '#ffffff'; ctx.lineWidth = Math.max(1, Math.min(4, pts[5].s * 0.03)); ctx.globalAlpha = fade;
    ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
    ctx.globalAlpha = 0.35 * fade; ctx.lineWidth = Math.max(2, Math.min(12, pts[5].s * 0.1)); ctx.strokeStyle = css(c, 1); ctx.stroke();
    if (p.style === 'storm') { ctx.globalAlpha = fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; for (let j = 0; j < 2; j++) { ctx.beginPath(); const q0 = pts[(Math.random() * 10) | 0]; ctx.moveTo(q0.x, q0.y); let x = q0.x, y = q0.y; for (let s = 0; s < 4; s++) { x += rand(-6, 6); y += rand(-6, 6); ctx.lineTo(x, y); } ctx.stroke(); } }
    ctx.globalAlpha = 1;
  }
  function needle(ctx, cam, p) {
    const a = project(cam, p.x, p.y, p.z), b = project(cam, p.x - p.dx * 1.4, p.y - p.dy * 1.4, p.z); if (!a || !b || a.d < 0.3 || occl(a)) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.strokeStyle = css(p.rgb, 0.5); ctx.lineWidth = Math.max(2, Math.min(8, a.s * 0.06)); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, Math.min(3, a.s * 0.02)); ctx.stroke();
    if (p.style === 'ruby') { ctx.fillStyle = '#ffd0e0'; const r = Math.max(1.5, Math.min(6, a.s * 0.04)); ctx.beginPath(); ctx.moveTo(a.x, a.y - r * 1.6); ctx.lineTo(a.x + r, a.y); ctx.lineTo(a.x, a.y + r * 1.6); ctx.lineTo(a.x - r, a.y); ctx.fill(); }
  }
  function bolt(ctx, cam, p) {
    const k = p.t / p.life, a = 1 - k; let sd = p.seed; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280 - 0.5; };
    const pts = []; for (let i = 0; i <= 10; i++) { const zz = p.z + (1 - i / 10) * 7; const pr = project(cam, p.x + (i < 10 ? R() * 0.5 : 0), p.y + (i < 10 ? R() * 0.5 : 0), zz); if (pr) pts.push(pr); }
    if (pts.length < 2) return; ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    for (const [lw, col, al] of [[7, 'rgba(140,170,255,1)', 0.35], [3, '#d8e4ff', 0.8], [1.2, '#ffffff', 1]]) { ctx.globalAlpha = a * al; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
    ctx.globalAlpha = a; ctx.lineWidth = 1; ctx.strokeStyle = '#c8d8ff'; for (let j = 2; j < pts.length - 1; j += 3) { ctx.beginPath(); ctx.moveTo(pts[j].x, pts[j].y); ctx.lineTo(pts[j].x + R() * 30, pts[j].y + Math.abs(R()) * 20); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function floorRing(ctx, cam, x, y, zz, r, n) { const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU2; const pr = project(cam, x + Math.cos(a) * r, y + Math.sin(a) * r, zz); if (!pr || pr.d < 0.3) return null; pts.push(pr); } return pts; }
  function strokePts(ctx, pts) { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
  function drawOverlays(ctx, cam) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of POOL) {
      if (!p.on) continue;
      try {
        if (p.kind === 'beam') {
          if (TRAIL && p.style !== 'shard') ribbon(ctx, cam, p, p.style === 'needle' || p.style === 'ruby' ? 0.08 : 0.22, css(p.rgb, 0.9), '#ffffff');
          if (p.style === 'needle' || p.style === 'ruby' || p.style === 'shard') needle(ctx, cam, p);
          else if (p.style !== 'skull') crescent(ctx, cam, p);
          else if (TRAIL) ribbon(ctx, cam, p, 0.3, 'rgba(120,255,80,0.8)', '#e0ffc0');
        } else if (p.kind === 'throw') {
          if (!TRAIL) continue;
          if (p.key === 'forge') { ribbon(ctx, cam, p, 0.5, 'rgba(255,90,20,0.9)', 'rgba(255,220,120,1)'); }
          else if (p.key === 'trident') { // water helix around the flight
            ribbon(ctx, cam, p, 0.16, 'rgba(60,180,255,0.9)', '#e0fbff');
            const tr = p.tr, n = tr.length / 3; for (const ph of [0, Math.PI]) { let prev = null; for (let i = 0; i < n; i++) { const a = i * 0.9 + p.t * 20 + ph, r = 0.18 * (i / n); const pr = project(cam, tr[i * 3] - p.dy * Math.cos(a) * r, tr[i * 3 + 1] + p.dx * Math.cos(a) * r, tr[i * 3 + 2] + Math.sin(a) * r); if (!pr) { prev = null; continue; } if (prev) { ctx.globalAlpha = i / n; ctx.strokeStyle = '#90f0ff'; ctx.lineWidth = Math.max(1, Math.min(4, pr.s * 0.02)); ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pr.x, pr.y); ctx.stroke(); } prev = pr; } }
          } else if (p.key === 'voidhal') ribbon(ctx, cam, p, 0.9, 'rgba(110,40,220,0.7)', 'rgba(220,170,255,0.9)');
          else ribbon(ctx, cam, p, 0.25, css(p.rgb, 0.8), '#ffffff');
        } else if (p.kind === 'serpent') { if (p.scourge) ribbon(ctx, cam, p, 0.6, 'rgba(255,205,80,0.85)', 'rgba(255,255,230,1)'); else if (p.holy) ribbon(ctx, cam, p, 0.35, 'rgba(70,255,120,0.85)', 'rgba(255,250,205,1)'); else ribbon(ctx, cam, p, 0.35, 'rgba(255,80,10,0.9)', 'rgba(255,220,100,1)'); }
        else if (p.kind === 'comet') { ribbon(ctx, cam, p, 0.3, 'rgba(60,255,110,0.8)', 'rgba(220,255,200,1)'); }
        else if (p.kind === 'bolt') bolt(ctx, cam, p);
        else if (p.kind === 'wave') {
          const n = 14, pts = []; for (let i = 0; i <= n; i++) { const a = p.a - p.half + i / n * p.half * 2; const pr = project(cam, p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r, p.z + 0.08); if (pr && pr.d > 0.3) pts.push(pr); }
          if (pts.length > 2) { const al = 1 - p.r / p.range; ctx.globalAlpha = al; ctx.strokeStyle = css(p.rgb, 1); ctx.lineWidth = 3; strokePts(ctx, pts); ctx.globalAlpha = al * 0.4; ctx.lineWidth = 8; strokePts(ctx, pts); ctx.globalAlpha = al; ctx.strokeStyle = '#fff4d0'; ctx.lineWidth = 1; strokePts(ctx, pts); }
        } else if (p.kind === 'rift') {
          for (let j = 0; j < 3; j++) { const r = (p.t < 0.8 ? 2.4 - ((p.t * 3 + j / 3) % 1) * 2.2 : 0.2 + (p.t - 0.8) * 10) ; const pts = floorRing(ctx, cam, p.x, p.y, p.z + 0.06, Math.max(0.1, r), 18); if (!pts) continue; ctx.globalAlpha = 0.7; ctx.strokeStyle = j ? '#b070ff' : '#e0c0ff'; ctx.lineWidth = 2; strokePts(ctx, pts); }
          const c = project(cam, p.x, p.y, p.z + 0.7); if (c && !occl(c) && p.t < 0.85) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.85; ctx.fillStyle = '#0a0014'; const r = Math.min(40, c.s * 0.35 * (0.6 + Math.sin(p.t * 20) * 0.1)); ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 1.3, 0, 0, TAU2); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c080ff'; ctx.lineWidth = 1.5; ctx.stroke(); }
        } else if (p.kind === 'net') {
          const c = project(cam, p.x, p.y, p.z); if (!c || c.d < 0.4) continue;
          ctx.globalAlpha = p.phase === 'land' ? Math.max(0, 1 - p.lt / 0.9) : 0.9; ctx.strokeStyle = '#a0f4ff'; ctx.lineWidth = 1;
          const zz = p.phase === 'out' ? p.z : floorAt(p.x, p.y) + 0.15;
          for (const rr of [p.nr, p.nr * 0.66, p.nr * 0.33]) { const pts = floorRing(ctx, cam, p.x, p.y, zz, rr, 16); if (pts) strokePts(ctx, pts); }
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU2; const q = project(cam, p.x + Math.cos(a) * p.nr, p.y + Math.sin(a) * p.nr, zz); const o = project(cam, p.x, p.y, zz); if (q && o) { ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }
          const h = project(cam, P.x + Math.cos(P.ang) * 0.6, P.y + Math.sin(P.ang) * 0.6, P.z + 1.0); if (h) { ctx.strokeStyle = '#c0c8d8'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(W * 0.62, H); ctx.lineTo(c.x, c.y); ctx.stroke(); }
        } else if (p.kind === 'tether') {
          const pulse = 0.6 + 0.4 * Math.sin(p.t * 22), al = 1 - Math.max(0, (p.t - p.life + 0.3) / 0.3);
          for (const e of p.tg) { if (!alive(e)) continue; const q = project(cam, e.x, e.y, e.z + e.h * 0.6); if (!q || q.d < 0.3) continue;
            const sx = W * 0.3, sy = H; const mx = (sx + q.x) / 2 + Math.sin(p.t * 9) * 6, my = (sy + q.y) / 2 + 10;
            ctx.globalAlpha = al * 0.45; ctx.strokeStyle = '#ff1030'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, q.x, q.y); ctx.stroke();
            ctx.globalAlpha = al * pulse; ctx.strokeStyle = '#ff6070'; ctx.lineWidth = 1.5; ctx.stroke();
            ctx.fillStyle = '#ffb0b8'; for (let j = 0; j < 4; j++) { const u = ((p.t * 1.8 + j / 4) % 1), iu = 1 - u; const bx = iu * iu * q.x + 2 * iu * u * mx + u * u * sx, by = iu * iu * q.y + 2 * iu * u * my + u * u * sy; ctx.fillRect(bx - 1, by - 1, 2, 2); } }
        } else if (p.kind === 'crack') {
          const k = p.t / p.life, c = project(cam, p.x, p.y, p.z); if (!c || c.d < 0.3) continue;
          const R = Math.min(80, c.s * (0.3 + k * 1.2)); ctx.globalAlpha = (1 - k); ctx.strokeStyle = css(p.rgb, 1); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, TAU2); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c.x, c.y, R * 0.6, 0, TAU2); ctx.stroke();
          if (p.key === 'base') { ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = '#fff6d0'; const L = R * 0.9; ctx.fillRect(c.x - 1, c.y - L, 2, L * 2); ctx.fillRect(c.x - L * 0.6, c.y - L * 0.35, L * 1.2, 2); }
        } else if (p.kind === 'chain' && p.tgt && alive(p.tgt)) {
          const q = project(cam, p.tgt.x, p.tgt.y, p.tgt.z + p.tgt.h * 0.6); if (!q) continue; const k = p.t / p.life; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#d8e0f0'; ctx.lineWidth = 2;
          ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.moveTo(W * 0.62, H); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.setLineDash([]);
        }
      } catch (e) { err('ov ' + p.kind, e); }
    }
    ctx.restore();
  }
  const _ds = drawSlashes;
  drawSlashes = function (ctx, cam, rdt) { const r = _ds.apply(this, arguments); try { if (M.live) drawOverlays(ctx, cam); } catch (e) { err('ds', e); } return r; };
  // ---------- the empty hand: hide the weapon (arm + hand art untouched) while it is in flight ----------
  if (HAND) {
    const _dv = drawViewModel;
    drawViewModel = function (ctx, cam) {
      if (!M.empty || !P.c2empty || P.pistol) return _dv.apply(this, arguments);
      const oa = drawArm3, oh = drawH3D, orr = drawRot, ot = tipOf, ow = window.wpnFX, ofb = typeof frostBlade === 'function' ? frostBlade : null, osb = typeof stormBlade === 'function' ? stormBlade : null, orb = typeof rapierBlade === 'function' ? rapierBlade : null;
      let gap = false;
      try {
        drawArm3 = function (c, im) { const r = oa.apply(this, arguments); if (im === (Engine.imgs && Engine.imgs.vm_rarm3d)) gap = true; return r; };
        drawH3D = function (c, name) { if (name === 'vm_rh3d') gap = false; return oh.apply(this, arguments); };
        drawRot = function () { if (gap) return; return orr.apply(this, arguments); };
        tipOf = function (pose) { return [pose[0], pose[1]]; };
        if (ow) window.wpnFX = function () { };
        if (ofb) frostBlade = function () { }; if (osb) stormBlade = function () { }; if (orb) rapierBlade = function () { };
        return _dv.apply(this, arguments);
      } finally { drawArm3 = oa; drawH3D = oh; drawRot = orr; tipOf = ot; if (ow) window.wpnFX = ow; if (ofb) frostBlade = ofb; if (osb) stormBlade = osb; if (orb) rapierBlade = orb; cnt('emptyFrames'); }
    };
  }
  // ---------- settings row: CHARGED SPECIALS ON/OFF (inserted after the m21c FOE / PICKUP MARKS row) ----------
  function hookOpt() {
    if (!window.OPT || OPT._m22c || !OPT.rows || !OPT.input) return; OPT._m22c = 1;
    if (OPT.S && OPT.S.m22c == null) OPT.S.m22c = true;
    const _rows = OPT.rows.bind(OPT);
    OPT.rows = function () {
      const L = _rows(); if (this.page && this.page !== 'main') return L; if (L.some(r => r && r.id === 'm22c')) return L;
      const row = { t: 'opt', id: 'm22c', l: 'CHARGED SPECIALS', v: () => (OPT.S && OPT.S.m22c === false ? 'OFF' : 'ON') };
      let i = L.findIndex(r => r && r.id === 'm21cbout'); if (i < 0) i = L.findIndex(r => r && r.t === 'hdr' && /HELP/i.test(r.l || '')) - 1;
      if (i >= -1 && L.length) L.splice(i + 1, 0, row); else L.push(row); return L;
    };
    const _in = OPT.input.bind(OPT);
    OPT.input = function (rdt) {
      try {
        if (OPT.open && (OPT.page === 'main' || !OPT.page)) {
          const L = OPT.rows(), r = L[OPT.sel];
          if (r && r.id === 'm22c') {
            const d = KP.ArrowLeft || KP.KeyA || KP.ArrowRight || KP.KeyD || KP.Enter || KP.Space || KP.PadOK || MBP[0];
            if (d) { OPT.S.m22c = OPT.S.m22c === false; if (typeof OPT.save === 'function') OPT.save(); delete KP.ArrowLeft; delete KP.KeyA; delete KP.ArrowRight; delete KP.KeyD; delete KP.Enter; delete KP.Space; delete KP.PadOK; MBP[0] = false; try { SFX.ev('ui_click', 0.5, ['clink']); } catch (e) { } }
          }
        }
      } catch (e) { err('opt', e); }
      return _in(rdt);
    };
    const _save = OPT.save; if (typeof _save === 'function') OPT.save = function () { if (OPT.S && OPT.S.m22c == null) OPT.S.m22c = true; return _save.apply(this, arguments); };
  }
  hookOpt(); if (!window.OPT || !OPT._m22c) { const iv = setInterval(() => { hookOpt(); if (window.OPT && OPT._m22c) clearInterval(iv); }, 500); setTimeout(() => clearInterval(iv), 20000); }
  // ---------- one-time tip (additive save field) ----------
  try {
    const _ns = typeof stageIntro === 'function' ? stageIntro : null;
    if (_ns) stageIntro = function () {
      const r = _ns.apply(this, arguments);
      try { if (typeof SAVE !== 'undefined' && RUN.stage >= 1 && SAVE.m20f && SAVE.m20f.movesTip && !(SAVE.m22c && SAVE.m22c.tip)) { SAVE.m22c = SAVE.m22c || {}; SAVE.m22c.tip = 1; if (typeof writeSave === 'function') writeSave(); setTimeout(() => { if (G.state === 'play') toast('NEW: CHARGED SPECIALS', 'Keep holding attack past the charge (1 s) to unleash your weapon\'s ranged special. Hold the whip button to charge the whip.', '#ffd060', 6); }, 5200); } } catch (e) { }
      return r;
    };
  } catch (e) { }
})();
