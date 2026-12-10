'use strict';
// ===== fndU: fair-but-hard pass for the rest of the bosses (owner t659u "balance the whole game on the fix. make it hard but doable",
// t662u "keep going"). Analysis: reports/fndU/ANALYSIS.md. Runtime override only; no published file edited. Master ?fndU=0 = fndT exactly.
// Numbers, telegraphs and readability only (no new moves). Per part (all ON):
//   ?fndUmat=0    Gargoyle Matriarch: phase-2 second swoop gets a 0.45 s re-aim (was 0: instant re-target at 13.75 t/s right where the first
//                 dodge ends) with a lane of sparks + screech, aim locks after 0.30 s; timed phase-2 bell toll (no wind-up, rings from
//                 bells behind you) holds the rings 0.55 s at the bells with a golden flare before they roll; rubble is named on the death screen
//   ?fndUwitch=0  Morwen: after a blink that puts her outside your view, at least 0.75 s before her next attack (was 0.3-0.9 / 1.25);
//                 an off-screen volley wind-up is 40% longer (0.52 -> ~0.73 s in phase 2)
//   ?fndUpip=0    pre-hit direction pip: an arrow at the screen centre ring toward any regular enemy (<= 4 tiles) winding up outside your
//                 view (bats/gargoyles circling behind) and toward the Matriarch's off-view swoop re-aim (boss wind-ups keep m32warn's arrow)
//   ?fndUfeet=0   under-your-feet warning: floor eruptions armed within 0.8 tiles of you (rubble, grasping hands, grave flames, spectral
//                 blades, venom, spikes) sit below the bottom of the view; a red bottom-edge band (white in the last 0.25 s) shows them
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndU');
  const K = { mat: !off && !z('fndUmat'), witch: !off && !z('fndUwitch'), pip: !off && !z('fndUpip'), feet: !off && !z('fndUfeet') };
  const M = window.FNDU = { on: !off, k: K, n: {}, err: [], log: [] };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const lg = o => { if (M.log.length < 400) M.log.push(Object.assign({ t: +G.t.toFixed(3) }, o)); };
  const HALF = Math.atan((typeof W !== 'undefined' ? W : 480) / 2 / (typeof PROJ !== 'undefined' ? PROJ : 300)); // ~0.675 rad
  const relA = (x, y) => { const a = Math.atan2(y - P.y, x - P.x); return Math.atan2(Math.sin(a - P.ang), Math.cos(a - P.ang)); };
  const offView = (x, y) => Math.abs(relA(x, y)) > HALF - 0.06;
  const U = M.U = { reaim: 0.50, reLock: 0.20, tollW: 0.55, wiCd: 0.75, wiVol: 0.30, feetR: 0.8, late: 0.25 };

  // ---------------- Matriarch ----------------
  if (K.mat && typeof updateMatriarch === 'function') {
    const _um = updateMatriarch;
    updateMatriarch = function (e, dt) {
      try {
        if (e.fndUre > 0) {
          if (e.state !== 'fndUaim' || e.stagger > 0 || !e.alive) e.fndUre = 0;
          else {
            e.fndUre -= dt; const k = 1 - e.fndUre / U.reaim;
            const ang = Math.atan2(P.y - e.y, P.x - e.x);
            if (k * U.reaim < U.reLock) e.lockA = e.lockA + angDiff(ang, e.lockA) * Math.min(1, dt * 10);
            else if (!e.fndUlk) { e.fndUlk = 1; try { SFX.play('glint', 0.8); } catch (er) { } }
            const dist = Math.hypot(P.x - e.x, P.y - e.y);
            for (let i = 0; i < 3; i++) { const r = rand(0.5, dist + 2.5), x = e.x + Math.cos(e.lockA) * r + rand(-0.2, 0.2), y = e.y + Math.sin(e.lockA) * r + rand(-0.2, 0.2); addP({ k: 'spark', x, y, z: floorAt(x, y) + 0.03, vx: 0, vy: 0, vz: 0.6 + k, size: 0.05 + 0.04 * k, col: e.fndUlk ? RGB(255, 255, 255) : RGB(200, 90, 255), life: 0.18 }); }
            if (e.fndUre <= 0) { e.fndUre = 0; e.state = 'strike'; e.st = 0; e.hitDone = false; lg({ ev: 'swoop2go' }); cnt('reaimGo'); }
          }
        }
      } catch (er) { fail('matpre', er); }
      const s0 = e.swoops, st0 = e.state, a0 = e.atk;
      const r = _um.apply(this, arguments);
      try {
        if (st0 === 'strike' && a0 === 'swoop' && e.state === 'strike' && e.swoops === (s0 || 0) + 1 && e.phase2) {
          e.state = 'fndUaim'; e.fndUre = U.reaim; e.fndUlk = 0; e.st = 0; cnt('reaim'); lg({ ev: 'swoop2aim' });
        }
        if (st0 === 'windup' && e.state === 'strike' && e.atk === 'swoop') lg({ ev: 'swoop1go' });
      } catch (er) { fail('matpost', er); }
      return r;
    };
    cp(_um, updateMatriarch);
  }
  if (K.mat && typeof matToll === 'function') {
    const _mt = matToll;
    matToll = function (e) {
      const n0 = e && e.rings ? e.rings.length : 0, st = e && e.state;
      const r = _mt.apply(this, arguments);
      try {
        const timed = st !== 'strike'; lg({ ev: 'toll', timed });
        if (timed) for (let i = n0; i < e.rings.length; i++) { const R = e.rings[i]; R.fndUw = U.tollW; cnt('tollHold');
          for (let k = 0; k < 18; k++) addP({ k: 'spark', x: R.x + rand(-0.4, 0.4), y: R.y + rand(-0.4, 0.4), z: floorAt(R.x, R.y) + rand(0.1, 2.5), vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(0.5, 2), size: 0.08, col: RGB(255, 220, 130), life: 0.6 }); }
      } catch (er) { fail('toll', er); }
      return r;
    };
    cp(_mt, matToll);
  }
  if (K.mat && typeof beastRings === 'function') {
    const _br = beastRings;
    beastRings = function (e, dt) {
      const held = [];
      try { if (e && e.rings) for (const R of e.rings) if (R.fndUw > 0) { R.fndUw -= dt; held.push([R, R.r, R.hit]); R.hit = true; if (Math.random() < dt * 40) addP({ k: 'spark', x: R.x + rand(-0.6, 0.6), y: R.y + rand(-0.6, 0.6), z: floorAt(R.x, R.y) + 0.05, vx: 0, vy: 0, vz: 1.2, size: 0.07, col: RGB(255, 220, 130), life: 0.3 }); } } catch (er) { fail('ringpre', er); }
      const r = _br.apply(this, arguments);
      try { for (const [R, r0, h0] of held) { R.r = r0; R.hit = h0; if (e.rings.indexOf(R) < 0) e.rings.push(R); } } catch (er) { fail('ringpost', er); }
      return r;
    };
    cp(_br, beastRings);
  }
  if (K.mat && typeof matRubble === 'function') {
    const _mr = matRubble;
    matRubble = function (e) { const n0 = G.hazards.length; const r = _mr.apply(this, arguments); try { for (let i = n0; i < G.hazards.length; i++) { G.hazards[i].fndThow = 'FALLING RUBBLE'; G.hazards[i].fndThy = e; } } catch (er) { } return r; };
    cp(_mr, matRubble);
  }

  // ---------------- Witch ----------------
  if (K.witch && typeof wiBlink === 'function') {
    const _wb = wiBlink;
    wiBlink = function (e) {
      const r = _wb.apply(this, arguments);
      try { const o = offView(e.x, e.y); e.fndUoff = o; lg({ ev: 'blink', off: o }); if (o) { e.fndUbl = G.t; cnt('blinkBehind'); } } catch (er) { fail('blink', er); }
      return r;
    };
    cp(_wb, wiBlink);
  }
  if (K.witch && typeof BOSSREG !== 'undefined' && BOSSREG.witch && typeof BOSSREG.witch.update === 'function') {
    const _uw = BOSSREG.witch.update;
    const upd = function (e, dt) {
      const st0 = e.state;
      const r = _uw.apply(this, arguments);
      try {
        if (e.state === 'chase' && e.fndUbl != null && G.t - e.fndUbl < U.wiCd && e.cd < U.wiCd - (G.t - e.fndUbl)) e.cd = U.wiCd - (G.t - e.fndUbl);
        if (st0 === 'chase' && e.state === 'windup') { e.fndUvo = e.atk === 'volley' && offView(e.x, e.y); lg({ ev: 'wiAtk', atk: e.atk, off: !!e.fndUvo, sinceBlink: e.fndUbl != null ? +(G.t - e.fndUbl).toFixed(2) : null }); if (e.fndUvo) cnt('volOff'); }
        if (e.state === 'windup' && e.fndUvo) e.st -= dt * U.wiVol;
        if (e.state !== 'windup') e.fndUvo = false;
        if (st0 === 'windup' && e.state === 'strike' && e.atk === 'volley') lg({ ev: 'volley' });
      } catch (er) { fail('witch', er); }
      return r;
    };
    BOSSREG.witch.update = upd; cp(_uw, upd); cnt('witchHook');
  }

  // ---------------- on-screen readability ----------------
  function feetThreat() {
    let best = null;
    const R = U.feetR;
    if (G.hazards) for (const h of G.hazards) { if (!h || h.t >= 0 || h.kind === 'venom' && h.t >= 0) continue; const d = Math.hypot(h.x - P.x, h.y - P.y); if (d < R && (!best || h.t > best)) best = h.t; }
    const b = G.boss; if (b && b.alive && b.state === 'windup' && b.marks && (b.type === 'uknight' || b.type === 'lich' || b.type === 'blackbaron') && b.atk !== 'raise') for (const m of b.marks) { if (Math.hypot(m[0] - P.x, m[1] - P.y) < R) { best = best == null ? -0.5 : best; } }
    return best;
  }
  M.feetThreat = feetThreat;
  if ((K.feet || K.pip) && window.M8DRAW) M8DRAW.push(function (ctx) {
    if (G.state !== 'play' || !RUN.on) return false;
    let drew = false;
    try {
      if (K.feet) {
        const t = feetThreat();
        if (t != null) {
          const late = t > -U.late, a = late ? (Math.sin(G.t * 40) > 0 ? 1 : 0.6) : 0.85 + 0.15 * Math.sin(G.t * 22), col = late ? '#ffffff' : '#ff4a64', h = 6, yb = H - 35; // just above the bottom HUD bar
          ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#000000'; ctx.fillRect(0, yb - h - 12, W, h + 12); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, yb - h, W, h);
          ctx.globalAlpha = a * 0.5; ctx.fillRect(0, yb - h - 3, W, 2);
          for (let i = 0; i < 5; i++) { const x = W / 2 + (i - 2) * 22, y = yb - h - 5; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(x, y - 6); ctx.closePath(); ctx.fill(); }
          ctx.restore(); cnt('feet'); drew = true; M.feetT = G.t;
        }
      }
      if (K.pip) {
        const list = [];
        const b = G.boss;
        for (const e of G.enemies || []) {
          if (!e || !e.alive || e.dead || e.hidden) continue;
          const boss = e.d && (e.d.boss || e.m13mini);
          const wind = boss ? e.state === 'fndUaim' : e.state === 'windup'; // boss wind-ups already get the m32warn edge arrow
          if (!wind) continue;
          if (boss && e.type === 'vknight' && e.atk === 'plunge') continue; // fndT draws its own
          const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > (boss ? 10 : 4)) continue;
          if (!offView(e.x, e.y)) continue;
          list.push([e, boss, d]);
        }
        for (const [e, boss] of list.slice(0, 4)) {
          const rel = relA(e.x, e.y), ux = Math.sin(rel), uy = -Math.cos(rel), cx = W / 2 + ux * 78, cy = H / 2 + uy * 50 - 12, s = boss ? 7 : 5;
          const col = boss ? (Math.sin(G.t * 30) > 0 ? '#ffffff' : '#ff3050') : '#ffb040';
          ctx.save(); ctx.globalAlpha = 0.95; ctx.fillStyle = '#000000';
          ctx.beginPath(); ctx.moveTo(cx + ux * (s * 2 + 2), cy + uy * (s * 2 + 2)); ctx.lineTo(cx - uy * (s + 2), cy + ux * (s + 2)); ctx.lineTo(cx + uy * (s + 2), cy - ux * (s + 2)); ctx.closePath(); ctx.fill();
          ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx + ux * s * 2, cy + uy * s * 2); ctx.lineTo(cx - uy * s, cy + ux * s); ctx.lineTo(cx + uy * s, cy - ux * s); ctx.closePath(); ctx.fill();
          ctx.restore(); cnt(boss ? 'pipBoss' : 'pipFoe'); drew = true; M.pipT = G.t;
        }
      }
    } catch (er) { fail('draw', er); }
    return drew;
  });
  // matriarch re-aim: same wind-up tint as her swoop wind-up
  function hookVis() {
    if (typeof enemyVisual !== 'function') return false; if (enemyVisual._fndU) return true;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try { if (v && e && e.state === 'fndUaim') { const k = 1 - (e.fndUre || 0) / U.reaim, p = 0.5 + 0.5 * Math.sin(G.t * 36); v.tint = e.fndUlk ? [255, 255, 255, 0.35 + 0.3 * p] : [200, 90, 255, 0.25 + 0.4 * p * k]; v.rim = 2.2; } } catch (er) { }
      return v;
    };
    cp(_ev, enemyVisual); enemyVisual._fndU = 1; return true;
  }
  if (K.mat) { let n = 0; const go = () => { let ok = false; try { ok = hookVis(); } catch (e) { ok = true; } if (!ok && ++n < 100) setTimeout(go, 150); }; setTimeout(go, 3600); }
})();
