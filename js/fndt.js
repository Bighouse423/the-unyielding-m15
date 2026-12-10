'use strict';
// ===== fndT: fair-but-hard boss pass (owner t659u-t661u: "almost impossible to kill at the end ... jump stomp every time ... seem to die randomly ...
// balance the whole game on the fix, make it hard but doable"). Analysis: reports/fndT/ANALYSIS.md, plan: reports/fndT/PLAN.md.
// Runtime override only (no published file edited). Master ?fndT=0 = fndS exactly. Per part (all ON):
//   ?fndTvk=0     Vampire Knight jump stomp: wind-up 0.81/0.65 s (was 0.45/0.36) + violet glow + roar; target locks at take-off (no air tracking);
//                 air 0.85/0.78 s; honest ring at the real hit radius 1.9 (was ring 1.7 vs hit 2.0) + on-screen ring/edge warning, white + glint
//                 0.25 s before impact; lands on the mark (no bossLandSpot pull-in); dmg 22/24 (was 28); p2 spikes r3.2/+0.6 s/12 (was 2.3/+0.35/14);
//                 1.1 s punish (was 0.9) with no pressure build; 6 s stomp cooldown, never back-to-back; pressure trigger >5.0 (was 3.5), DoT ticks don't count
//   ?fndTmist=0   VK mist re-strike from behind: 0.45 s / 0.55 s warning (was 0.21 / 0.48) + loud glint + direction pip at the reform; 24 -> 20
//   ?fndTgrace=0  after any hit of 8+ HP, 0.4 s where OTHER sources can't hit you (the same multi-hit attack still connects)
//   ?fndTcap=0    a single boss / boss-hazard hit can take at most 35% of max HP
//   ?fndTdeath=0  death screen names the attack and the damage ("SLAIN BY THE VAMPIRE KNIGHT - JUMP STOMP (24)"); hazards no longer "dark magic"
//   ?fndTmino=0   Minotaur phase-2 stomp spikes r2.6 -> 3.3, delay 0.4 -> 0.6 s
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndT');
  const K = { vk: !off && !z('fndTvk'), mist: !off && !z('fndTmist'), grace: !off && !z('fndTgrace'), cap: !off && !z('fndTcap'), death: !off && !z('fndTdeath'), mino: !off && !z('fndTmino') };
  const M = window.FNDT = { on: !off, k: K, n: {}, err: [], last: null, dead: null, grace: null };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const RNG = (a, b) => a + Math.random() * (b - a);
  const isVK = e => e && e.type === 'vknight';
  const VK = { wuP: 0.8125, up: [0.45, 0.42], hang: [0.25, 0.21], fall: 0.15, R: 1.9, dmg: [22, 24], spR: 3.2, spT: 0.6, spD: 12, rec: 1.1, cd: 6.0, pT: 5.0 };
  M.VK = VK;

  // ---------------- VK: stomp wind-up length (BOSS_WU.plunge / 1.25 in phase 2 -> 0.81 s p1, 0.65 s p2) ----------------
  try { if (K.vk && typeof BOSS_WU !== 'undefined') { BOSS_WU.plunge = VK.wuP; cnt('wu'); } } catch (e) { fail('wu', e); }

  // ---------------- VK: the stomp itself ----------------
  function plunge(e, dt) {
    e.st += dt; e.cd -= dt; e.poise = Math.max(0, (e.poise || 0) - dt * 22);
    if (e.mistA !== undefined && e.mistA < 1) e.mistA = Math.min(1, e.mistA + dt * 4);
    const p2 = e.phase2 ? 1 : 0, rage = p2 ? 1.3 : 1, U = VK.up[p2], Hh = VK.hang[p2], F = VK.fall, A = U + Hh + F;
    let T = e.fndTpl;
    if (!T) { // take-off: lock the mark where the Baron stands now
      let tx = P.x, ty = P.y;
      if (!arenaOK(tx, ty)) { const s = bossLandSpot(tx, ty); if (s) { tx = s[0]; ty = s[1]; } else { tx = e.x; ty = e.y; } }
      T = e.fndTpl = { x0: e.x, y0: e.y, tx, ty, imp: false, rt: 0, gl: false, A }; e.st = 0; cnt('plunge');
    }
    if (!T.imp) {
      const k = Math.min(1, e.st / A), s = k * k * (3 - 2 * k);
      e.x = T.x0 + (T.tx - T.x0) * s; e.y = T.y0 + (T.ty - T.y0) * s;
      const fl = floorAt(e.x, e.y);
      e.z = e.st < U ? fl + 3.6 * Math.sin(e.st / U * Math.PI / 2) : e.st < U + Hh ? fl + 3.6 : fl + 3.6 * Math.max(0, 1 - (e.st - U - Hh) / F);
      const late = e.st > A - 0.25;
      if (late && !T.gl) { T.gl = true; try { SFX.play('glint', 1); } catch (er) { } }
      const fz = floorAt(T.tx, T.ty) + 0.03;
      for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2; addP({ k: 'spark', x: T.tx + Math.cos(a) * VK.R, y: T.ty + Math.sin(a) * VK.R, z: fz, vx: 0, vy: 0, vz: late ? 2 : 0.7, size: late ? 0.07 : 0.06, col: late ? RGB(255, 255, 255) : RGB(255, 40, 70), life: 0.22 }); }
      if (e.st >= A) {
        T.imp = true; e.x = T.tx; e.y = T.ty; e.z = floorAt(e.x, e.y); e.hitDone = true;
        G.shake += 11; G.hitstop = 0.06; SFX.play('heavy'); SFX.play('land', 1); dust(e.x, e.y, e.z, 26); try { rumbleFx('slam', 0.9); } catch (er) { }
        for (let i = 0; i < 12; i++) paintFloor(e.x + RNG(-1.5, 1.5), e.y + RNG(-1.5, 1.5), RNG(0.1, 0.3), 150);
        const pd = Math.hypot(P.x - e.x, P.y - e.y);
        if (pd < VK.R && P.z - groundUnder(P.x, P.y, 0.1) < 0.4) { const r = hurtPlayer(VK.dmg[p2], e.x, e.y, { src: e, noparry: true, blockMul: 0.5 }); cnt('stomp_' + r); } else cnt('stomp_miss');
        if (p2) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const hx = e.x + Math.cos(a) * VK.spR, hy = e.y + Math.sin(a) * VK.spR; if (arenaOK(hx, hy)) G.hazards.push({ x: hx, y: hy, t: -VK.spT, dmg: VK.spD, fndTby: e, fndThow: 'BLOOD SPIKES' }); }
        try { dmgNum(e.x, e.y, e.z + e.h + 0.3, 'STAGGERED', '#ffd060'); } catch (er) { }
      }
    } else {
      T.rt += dt; e.pressure = 0; e.z = floorAt(e.x, e.y);
      if (T.rt > VK.rec) { e.state = 'chase'; e.st = 0; e.cd = RNG(0.3, 0.7) / rage; e.atk = null; e.fndTpl = null; e.fndTlast = G.t; }
    }
  }
  M.plungeState = e => e && e.fndTpl;

  if (typeof bossAI === 'function') {
    const _ai = bossAI;
    bossAI = function (e, dt) {
      if (!isVK(e)) return _ai.apply(this, arguments);
      try { if (K.vk && e.state === 'plunge' && e.awake && e.alive && !(e.stagger > 0)) { plunge(e, dt); return; } } catch (er) { fail('plunge', er); }
      if (K.vk && e.state !== 'plunge' && e.fndTpl) e.fndTpl = null;
      const wasMist = e.state === 'mist';
      let pHold = null;
      if (K.vk && e.state === 'chase' && e.pressure > 3.5 && e.pressure <= VK.pT) { pHold = e.pressure; e.pressure = 3.4; }
      const r = _ai.apply(this, arguments);
      try {
        if (pHold != null && e.pressure > 0) e.pressure = Math.max(0, pHold - dt * 2.2);
        if (K.mist && wasMist && e.state === 'windup' && e.atk === 'sweep') {
          const wu = 0.8 / (e.phase2 ? 1.25 : 1); e.st = Math.max(0, wu - (e.phase2 ? 0.45 : 0.55)); e.fndTmist = 1; cnt('mist');
          try { SFX.play('glint', 1); SFX.play('swingH', 0.35); } catch (er) { }
          const ang = Math.atan2(e.y - P.y, e.x - P.x), rel = Math.atan2(Math.sin(ang - P.ang), Math.cos(ang - P.ang)); G.m18dir = { a: rel, t: 0.55, dmg: 20 };
        }
      } catch (er) { fail('ai', er); }
      return r;
    };
    cp(_ai, bossAI);
  }
  if (typeof bossStartAtk === 'function') {
    const _sa = bossStartAtk;
    bossStartAtk = function (e, atk, ang) {
      try {
        if (isVK(e)) {
          if (atk !== 'sweep' || e.state !== 'mist') e.fndTmist = 0;
          if (K.vk && atk === 'plunge') {
            if (e.lastAtk === 'plunge' || (G.t - (e.fndTlast == null ? -99 : e.fndTlast)) < VK.cd) { arguments[1] = atk = 'sweep'; cnt('plungeSwap'); }
            else { try { SFX.play('roar', 0.6); } catch (er) { } }
          }
        }
      } catch (er) { fail('start', er); }
      return _sa.apply(this, arguments);
    };
    cp(_sa, bossStartAtk);
  }
  if (typeof bossSlash === 'function') {
    const _bs = bossSlash;
    bossSlash = function (e, dmg) { try { if (K.mist && isVK(e) && e.fndTmist && dmg === 24) { arguments[1] = 20; e.fndTmist = 0; cnt('mistHit'); } } catch (er) { } return _bs.apply(this, arguments); };
    cp(_bs, bossSlash);
  }
  if (typeof damageEnemy === 'function' && K.vk) {
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const p0 = e && e.pressure; const r = _de.apply(this, arguments);
      try { if (isVK(e) && o && o.dot && e.pressure > (p0 || 0)) e.pressure = Math.max(0, e.pressure - 1); } catch (er) { }
      return r;
    };
    cp(_de, damageEnemy);
  }
  // wind-up tell: violet glow + crouch on the stomp wind-up (the boss version of the fndN wind-up star)
  function hookVis() {
    if (typeof enemyVisual !== 'function') return false; if (enemyVisual._fndT) return true;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (v && isVK(e) && K.vk && e.state === 'windup' && e.atk === 'plunge') {
          const wu = VK.wuP / (e.phase2 ? 1.25 : 1), k = Math.max(0, Math.min(1, e.st / wu)), pulse = 0.5 + 0.5 * Math.sin(G.t * 30);
          v.tint = [200, 70, 255, 0.25 + 0.45 * k * pulse]; v.glow = Math.max(v.glow || 0, 0.35 * k); v.rim = 2.4; cnt('wuVis');
        }
      } catch (er) { }
      return v;
    };
    cp(_ev, enemyVisual); enemyVisual._fndT = 1; return true;
  }
  if (K.vk) { let n = 0; const go = () => { let ok = false; try { ok = hookVis(); } catch (e) { ok = true; } if (!ok && ++n < 100) setTimeout(go, 150); }; setTimeout(go, 3500); }
  // on-screen warning while he is in the air: the real ring drawn on the floor + red screen edge while you stand inside it
  if (K.vk && window.M8DRAW) M8DRAW.push(function (ctx) {
    const b = G.boss; const T = b && b.alive && b.fndTpl; if (!T || T.imp || G.state !== 'play') return false;
    try {
      const late = b.st > T.A - 0.25, fz = floorAt(T.tx, T.ty), col = late ? '#ffffff' : '#ff3050';
      ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = late ? 1 : 0.75 + 0.25 * Math.sin(G.t * 24);
      const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; pts.push(project(cam, T.tx + Math.cos(a) * VK.R, T.ty + Math.sin(a) * VK.R, fz + 0.02)); }
      const seg = () => { ctx.beginPath(); for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i]; if (!p0 || !p1 || Math.abs(p1.x - p0.x) > W) continue; ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); } ctx.stroke(); };
      const ga = ctx.globalAlpha; ctx.lineCap = 'round'; ctx.globalAlpha = 0.55 * ga; ctx.strokeStyle = '#000000'; ctx.lineWidth = 7; seg(); ctx.globalAlpha = ga; ctx.strokeStyle = col; ctx.lineWidth = 4; seg();
      const inside = Math.hypot(P.x - T.tx, P.y - T.ty) < VK.R + 0.1;
      if (inside) {
        const fl = late ? (Math.sin(G.t * 40) > 0 ? 1 : 0.55) : 0.5 + 0.2 * Math.sin(G.t * 20), c2 = late ? '#ffffff' : '#ff2040', e = 9;
        ctx.globalAlpha = fl; ctx.fillStyle = c2; ctx.fillRect(0, 0, W, e); ctx.fillRect(0, H - e, W, e); ctx.fillRect(0, 0, e, H); ctx.fillRect(W - e, 0, e, H);
        ctx.globalAlpha = fl * 0.45; ctx.fillRect(e, e, W - 2 * e, 3); ctx.fillRect(e, H - e - 3, W - 2 * e, 3); ctx.fillRect(e, e, 3, H - 2 * e); ctx.fillRect(W - e - 3, e, 3, H - 2 * e);
        ctx.globalAlpha = 1; if (typeof text === 'function') text(ctx, late ? 'ROLL NOW!' : 'LEAVE THE RING - ROLL!', W / 2, 44, late ? '#ffffff' : '#ff5a70', 'center', 1);
      }
      // arrow toward him (he is overhead / off-screen)
      const ang = Math.atan2(b.y - P.y, b.x - P.x), rel = Math.atan2(Math.sin(ang - P.ang), Math.cos(ang - P.ang));
      const x = W / 2 + Math.sin(rel) * 70, y = H / 2 - Math.cos(rel) * 42 - 18, ux = Math.sin(rel), uy = -Math.cos(rel), s = 6;
      ctx.globalAlpha = 0.9; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + ux * s * 2, y + uy * s * 2); ctx.lineTo(x - uy * s, y + ux * s); ctx.lineTo(x + uy * s, y - ux * s); ctx.closePath(); ctx.fill();
      ctx.restore(); cnt('hud'); return true;
    } catch (er) { fail('hud', er); return false; }
  });

  // ---------------- what hit me ----------------
  const ATK = { plunge: 'JUMP STOMP', drop: 'CEILING DROP', pounce: 'POUNCE', gore: 'GORE CHARGE', stomp: 'STOMP', reap: 'REAPER SWEEP', charge: 'CHARGE', slam: 'SLAM', claw: 'CLAW COMBO', bite: 'BITE', rend: 'REND', swoop: 'SWOOP', cleave: 'CLEAVE', drain: 'LIFE DRAIN', lunge: 'LUNGE', combo: 'SWORD COMBO', sweep: 'SWEEP', thrust: 'THRUST', gust: 'GUST', breath: 'FIRE BREATH', throw: 'AXE THROW' };
  const PROJ_N = { bloodwave: 'BLOOD WAVE', fireball: 'FIREBALL', web: 'WEB', bolt: 'BOLT', skull: 'SKULL' };
  function findHaz(sx, sy) { const H = G.hazards; if (!H) return null; for (let i = H.length - 1; i >= 0; i--) { const h = H[i]; if (h && h.x === sx && h.y === sy) return h; } return null; }
  function hazHow(h) { if (h.fndThow) return h.fndThow; if (h.kind === 'venom') return 'VENOM'; const t = String(h.tex || ''); if (t === 'm8_blade') return 'SPECTRAL BLADES'; if (t === 'p_hand') return 'GRASPING HANDS'; if (/flame/.test(t)) return 'GRAVE FLAMES'; const b = G.boss; return b && b.type === 'vknight' ? 'BLOOD SPIKES' : b && b.type === 'colossus' ? 'BONE SPEARS' : 'FLOOR SPIKES'; }
  function bossName(b) { return b && b.d && (b.d.title || b.d.name) || null; }
  function describe(src, sx, sy, opt) {
    if (src && src.d) {
      if (src.rings && src.rings.some(R => R && R.x === sx && R.y === sy)) return { name: bossName(src), how: 'SHOCKWAVE' };
      if (src.axe && src.axe.x === sx && src.axe.y === sy) return { name: bossName(src), how: 'AXE THROW' };
      if (isVK(src)) { const a = src.atk; return { name: bossName(src), how: a === 'plunge' ? 'JUMP STOMP' : a === 'sweep' ? (src.fndTmist || src.lastAtk === 'mist' ? 'MIST STRIKE' : 'CRESCENT SWEEP') : a === 'combo' ? 'SWORD COMBO' : a === 'thrust' ? 'LUNGING THRUST' : (ATK[a] || null) }; }
      if (src.d.boss || src.m13mini) return { name: bossName(src), how: src.atk ? (ATK[src.atk] || String(src.atk).toUpperCase()) : null };
      return { name: null, how: null };
    }
    if (opt && opt.env) return { name: null, how: null };
    const h = findHaz(sx, sy); if (h) return { name: bossName(h.fndTby || (G.boss && G.boss.alive ? G.boss : null)), how: hazHow(h), haz: 1 };
    let best = null, bd = 0.8; if (G.projectiles) for (const p of G.projectiles) { const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = p; } }
    if (best) return { name: best.owner && best.owner.d ? (best.owner.d.title || best.owner.d.name) : null, how: PROJ_N[best.type] || null };
    return { name: null, how: null };
  }
  M.describe = describe;

  // ---------------- grace + bookkeeping (hurtPlayer) ----------------
  if (typeof hurtPlayer === 'function') {
    const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      if (typeof G === 'undefined' || G.state !== 'play') return _h.apply(this, arguments);
      const o = opt || {}, src = o.src || null;
      try {
        const g = M.grace;
        if (K.grace && g && G.t < g.until) { const same = src && g.src === src && src.atk && src.atk === g.atk && g.st === src.state; if (!same) { cnt('graceBlock'); return 'none'; } }
      } catch (er) { fail('grace', er); }
      const hp0 = P.hp; let info = null; try { info = describe(src, sx, sy, o); } catch (er) { }
      M.cur = { name: info && info.name, how: info && info.how, hp0 };
      let r; try { r = _h.apply(this, arguments); } finally { M.cur = null; }
      try {
        const lost = hp0 - Math.max(P.hp, 0);
        if (lost > 0) {
          M.last = { name: info && info.name, how: info && info.how, dmg: Math.round(lost), t: G.t };
          if (K.grace && lost >= 8) M.grace = { until: G.t + 0.4, src, atk: src && src.atk, st: src && src.state };
        }
      } catch (er) { fail('hurt', er); }
      return r;
    };
    cp(_h, hurtPlayer);
  }
  // ---------------- cap: a single boss hit <= 35% max HP (final number, after all scaling) ----------------
  if (K.cap && typeof rogueEnemyDmg === 'function') {
    const _rd = rogueEnemyDmg;
    rogueEnemyDmg = function (dmg, opt) {
      let v = _rd.apply(this, arguments);
      try {
        const o = opt || {}, s = o.src; const boss = (s && s.d && (s.d.boss || s.m13mini)) || (!s && !o.env && G.boss && G.boss.alive && G.boss.awake);
        const cap = Math.max(1, Math.floor(P.maxhp * 0.35));
        if (boss && typeof v === 'number' && v > cap) { M.capped = { from: v, to: cap }; v = cap; cnt('cap'); }
      } catch (er) { fail('cap', er); }
      return v;
    };
    cp(_rd, rogueEnemyDmg);
  }
  // ---------------- death screen: name the attack ----------------
  if (K.death && typeof playerDie === 'function') {
    const _pd = playerDie;
    playerDie = function () {
      const r = _pd.apply(this, arguments);
      try {
        const C = M.cur; const L = C ? { name: C.name, how: C.how, dmg: Math.round(C.hp0 - Math.max(P.hp, 0)), t: G.t } : M.last;
        if (L && typeof RUN !== 'undefined' && (G.t - L.t) < 1.5) {
          if (C) M.last = L;
          if (L.name && (!RUN.cause || RUN.cause === 'dark magic')) RUN.cause = L.name;
          M.dead = { cause: String(RUN.cause || 'the dark'), sfx: (L.how ? ' - ' + L.how : '') + ' (' + L.dmg + ')' }; cnt('death');
        }
      } catch (er) { fail('die', er); }
      return r;
    };
    cp(_pd, playerDie);
  }
  if (K.death && typeof text === 'function') {
    const _tx = text;
    text = function (ctx, str) {
      const D = M.dead;
      if (D && typeof str === 'string') {
        if (G.state === 'play') M.dead = null;
        else if (str === D.cause) arguments[1] = str + D.sfx;
        else if (str === 'SLAIN BY  ' + D.cause.toUpperCase() || str === 'SLAIN BY ' + D.cause.toUpperCase()) arguments[1] = str + D.sfx.toUpperCase();
      }
      return _tx.apply(this, arguments);
    };
    cp(_tx, text);
  }
  // ---------------- Minotaur: phase-2 stomp spike ring out of the roll-exit band ----------------
  if (K.mino && typeof BOSSREG !== 'undefined' && BOSSREG.minotaur && typeof BOSSREG.minotaur.update === 'function') {
    const _mu = BOSSREG.minotaur.update;
    BOSSREG.minotaur.update = function (e, dt) {
      const n0 = G.hazards ? G.hazards.length : 0; const r = _mu.apply(this, arguments);
      try {
        const H = G.hazards; if (H && H.length > n0) for (let i = n0; i < H.length; i++) {
          const h = H[i]; const d = Math.hypot(h.x - e.x, h.y - e.y);
          if (h.t === -0.4 && Math.abs(d - 2.6) < 0.05) { const k = 3.3 / d, nx = e.x + (h.x - e.x) * k, ny = e.y + (h.y - e.y) * k; if (arenaOK(nx, ny)) { h.x = nx; h.y = ny; } h.t = -0.6; cnt('minoSpike'); }
        }
      } catch (er) { fail('mino', er); }
      return r;
    };
  }
})();
