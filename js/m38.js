// ===== m38 (pt371u "You can do it." -> variety next) =====
// Master kill: ?m38=0. Every item has its own switch (?m38<name>=0). Saves: tub_m38 (public), settings carried, additive only.
//   ?m38foes=0   no new foes. m38 adds four, each with its own art, sounds, tell and counter, swapped in for a share of the
//                ordinary fodder a stage already rolled (same foe count, nothing added on top):
//                BONE HURLER (stage 2+)    lobs a skull at where you stand; the landing spot glows first - keep moving
//                BELLRINGER (stage 3+)     rings a handbell that spurs nearby foes (faster for 4 s, gold glow) - kill it first
//                CHAIN WRAITH (stage 4+)   flies; throws a spectral hook that drags you in - sidestep, roll or block it
//                SISTER OF THORNS (5+)     iron-shelled; screeches, then charges in a line. Armoured until she slams a wall,
//                                          then she is STUCK (open to a FINISHER, takes more damage)
//   ?m38rooms=0  no set-piece rooms. Up to two rooms a stage (stage 1, the nave, has none) get one of three, all opt-in by striking them:
//                THE GREAT BELL       strike it: every foe near you is staggered (finisher-ready); 30 s to ring again
//                THE SEALED RELIQUARY strike it: the seals break and an ambush rises; kill them and it opens (shards, mana,
//                                     sometimes a relic)
//                THE PENITENT'S ALTAR strike it: bleed 15% of your max HP for PENANCE (+20% damage for 45 s); once
//   ?m38seam=0   wall + floor texture seam pass (big light/dark bands that striped every wall unit flattened, hard tile edges
//                cross-faded, soft shadow in inside corners)
//   ?m38pal=0    palette rebalance (over-saturated reds / magentas eased, clipped highlights rolled off) - colour grade only
//   ?m38light=0  lighting rebalance (the hottest light pools capped, coloured filler pools eased, a touch more base light)
//   ?m38onb=0    onboarding: a few more first-time tips (roll / parry the tell, finishers, the sidearm, each new foe and room)
//   ?m38stick=0  no extra look curves (m38 adds DUAL-ZONE, S-CURVE, QUADRATIC to the LOOK CURVE row; DEFAULT unchanged)
//   ?m38sfx=0    the new foes / rooms use existing sounds instead of their own
// m38 also turns m37's stage 8-10 trim OFF by default (t372u: stage lengths as they were; ?m37trim=1 opts back in).
// Does not touch bosses, vials, hand poses, weapon pixels, crossbow (280) / pistol (154) damage, or his music.
(function () {
  const Q = location.search;
  const off = /[?&]m38=0(&|$)/.test(Q);
  const k = (n, def) => { const m = new RegExp('[?&]m38' + n + '=([01])(&|$)').exec(Q); return off ? false : (m ? m[1] === '1' : def); };
  const M = window.M38 = { on: !off, k: { foes: k('foes', true), rooms: k('rooms', true), seam: k('seam', true), pal: k('pal', true), light: k('light', true), onb: k('onb', true), stick: k('stick', true), sfx: k('sfx', true) }, n: {}, err: [], st: {} };
  const fail = (w, e) => { if (M.err.length < 16) M.err.push(w + ': ' + (e && e.message || e)); };
  const inc = (w, a = 1) => { M.n[w] = (M.n[w] || 0) + a; };
  const poll = (f, ms = 200, max = 150) => { let n = 0; const go = () => { let ok = false; try { ok = f(); } catch (e) { fail('poll', e); ok = true; } if (!ok && n++ < max) setTimeout(go, ms); }; go(); };
  const copy = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; };
  if (off) return;
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && typeof LEVEL !== 'undefined' && LEVEL.kind !== 'hub';
  const stg = () => (typeof RUN !== 'undefined' && RUN.stage) || 1;
  const lowq = () => typeof GFX !== 'undefined' && GFX.q < 2;
  const dP = (x, y) => Math.hypot(x - P.x, y - P.y);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  // own seeded hash rng (never consumes Math.random, so runs / dailies keep their streams)
  const hrng = s => { let h = (s >>> 0) || 1; return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }; };
  const seedOf = salt => (((typeof RUN !== 'undefined' && RUN.seed) | 0) * 2654435761 ^ (stg() * 40503) ^ salt) >>> 0;
  const SND = (n, v, x, y) => { try { const vv = x === undefined ? v : v * cl(1 - dP(x, y) / 17, 0.22, 1); SFX.play(n, vv); } catch (e) { } };

  // ---------- 0) sounds ----------
  const FALL = { m38handbell: 'pickup', m38greatbell: 'toll', m38chain: 'rattle', m38hook: 'whip', m38yank: 'heavy', m38lob: 'swing', m38crack: 'gib', m38grunt: 'groan', m38scrape: 'screech', m38charge: 'roar', m38slam: 'heavy', m38seal: 'stone', m38open: 'secret', m38penance: 'ghost' };
  function synth(S, n, t, v) {
    switch (n) {
      case 'm38handbell': S.bell(t, 1046, 0.7, 0.07 * v); S.bell(t + 0.2, 1046, 0.8, 0.065 * v); S.bell(t + 0.4, 988, 1.0, 0.06 * v); break;
      case 'm38greatbell': S.bell(t, 82, 5.0, 0.24 * v); S.osc(t, 3.2, 'sine', 41, 40.6, 0.22 * v, 0.004); S.nz(t, 0.08, 'bandpass', 900, 300, 2, 0.26 * v, 0.001); break;
      case 'm38chain': for (let i = 0; i < 7; i++) { S.nz(t + i * 0.045, 0.03, 'bandpass', 3400, 2600, 7, 0.2 * v, 0.001); S.osc(t + i * 0.045, 0.05, 'triangle', 1850 + i * 55, 1700, 0.035 * v, 0.001); } break;
      case 'm38hook': S.nz(t, 0.22, 'bandpass', 500, 2600, 1.4, 0.3 * v, 0.02); S.osc(t + 0.2, 0.18, 'triangle', 2300, 2100, 0.05 * v, 0.001); break;
      case 'm38yank': S.nz(t, 0.18, 'lowpass', 1400, 160, 1, 0.5 * v); S.osc(t, 0.2, 'sine', 140, 60, 0.4 * v); for (let i = 0; i < 4; i++) S.nz(t + 0.05 + i * 0.03, 0.03, 'bandpass', 3000, 2400, 6, 0.15 * v, 0.001); break;
      case 'm38lob': S.nz(t, 0.35, 'bandpass', 280, 900, 1.2, 0.28 * v, 0.06); S.osc(t, 0.25, 'sawtooth', 130, 85, 0.08 * v, 0.02); break;
      case 'm38crack': S.nz(t, 0.16, 'lowpass', 2200, 220, 1, 0.55 * v, 0.001); for (let i = 0; i < 4; i++) S.nz(t + 0.02 + i * 0.03, 0.025, 'highpass', 2600, 3400, 2, 0.22 * v, 0.001); S.osc(t, 0.12, 'sine', 160, 60, 0.3 * v, 0.001); break;
      case 'm38grunt': S.osc(t, 0.32, 'sawtooth', 105, 70, 0.1 * v, 0.03); S.nz(t, 0.3, 'bandpass', 420, 260, 5, 0.1 * v, 0.03); break;
      case 'm38scrape': S.osc(t, 0.75, 'sawtooth', 560, 940, 0.06 * v, 0.08); S.osc(t, 0.75, 'square', 1130, 1880, 0.025 * v, 0.08); S.nz(t, 0.8, 'bandpass', 2200, 3200, 6, 0.16 * v, 0.06); break;
      case 'm38charge': S.osc(t, 0.5, 'sawtooth', 220, 120, 0.14 * v, 0.02); S.nz(t, 0.5, 'lowpass', 1600, 300, 1, 0.3 * v, 0.02); break;
      case 'm38slam': S.nz(t, 0.25, 'lowpass', 1800, 100, 1, 0.75 * v, 0.001); S.osc(t, 0.3, 'sine', 110, 38, 0.6 * v, 0.001); S.bell(t, 233, 1.0, 0.05 * v); break;
      case 'm38seal': for (let i = 0; i < 3; i++) { S.nz(t + i * 0.12, 0.1, 'lowpass', 2400, 300, 1, 0.4 * v, 0.001); S.osc(t + i * 0.12, 0.08, 'triangle', 700 - i * 90, 400, 0.06 * v, 0.001); } S.osc(t + 0.3, 1.0, 'sine', 196, 147, 0.08 * v, 0.2); break;
      case 'm38open': S.osc(t, 0.45, 'sawtooth', 120, 180, 0.05 * v, 0.05); S.nz(t, 0.4, 'bandpass', 600, 1200, 4, 0.1 * v, 0.05); S.bell(t + 0.35, 784, 1.2, 0.08 * v); S.bell(t + 0.5, 1175, 1.2, 0.06 * v); break;
      case 'm38penance': for (const f of [220, 261.6, 329.6]) S.osc(t, 1.8, 'sine', f, f * 0.996, 0.06 * v, 0.25); S.osc(t, 0.18, 'sine', 62, 45, 0.35 * v, 0.004); S.osc(t + 0.32, 0.18, 'sine', 58, 42, 0.3 * v, 0.004); break;
      default: return false;
    }
    return true;
  }
  poll(() => {
    if (typeof SFX === 'undefined' || typeof SFX.play !== 'function') return false;
    const _pl = SFX.play;
    SFX.play = function (name, vol = 1) {
      if (typeof name === 'string' && name.charCodeAt(0) === 109 && name.startsWith('m38')) {
        if (!M.k.sfx) return _pl.call(this, FALL[name] || 'swing', vol);
        if (!this.ctx || this.muted) return; if (this.cap) { this.cap.push([name, vol]); return; }
        const t = this.ctx.currentTime, lt = this.last[name] || -1; if (t - lt < 0.05) return; this.last[name] = t; this.pv = 1;
        try { if (synth(this, name, t, vol)) inc('snd'); } catch (e) { fail('snd', e); }
        return;
      }
      return _pl.apply(this, arguments);
    }; copy(_pl, SFX.play);
    return true;
  });

  // ---------- 1) FOUR NEW FOES ----------
  const NEWT = ['m38hurler', 'm38bellringer', 'm38wraith', 'm38maiden'];
  const isNew = e => e && NEWT.includes(e.type);
  if (M.k.foes) {
    EDEF.m38hurler = { spr: 's_m38hurler', h: 1.55, hp: 62, speed: 1.25, range: 10, windup: 0.85, strike: 0.1, recover: 1.9, dmg: 13, mat: 'flesh', kbRes: 0.8, ranged: true, keep: 6.4, name: 'a Bone Hurler' };
    EDEF.m38bellringer = { spr: 's_m38bellringer', h: 1.62, hp: 52, speed: 1.35, range: 9, windup: 1.1, strike: 0.1, recover: 2.6, dmg: 8, mat: 'flesh', kbRes: 1.0, ranged: true, keep: 5.6, name: 'a Bellringer' };
    EDEF.m38wraith = { spr: 's_m38wraith', h: 1.85, hp: 72, speed: 1.75, range: 1.5, windup: 0.55, strike: 0.2, recover: 0.75, dmg: 11, mat: 'ecto', kbRes: 1.0, fly: 1.25, name: 'a Chain Wraith' };
    EDEF.m38maiden = { spr: 's_m38maiden', h: 1.95, hp: 118, speed: 1.05, range: 1.6, windup: 0.7, strike: 0.2, recover: 0.85, dmg: 12, mat: 'flesh', kbRes: 0.3, name: 'a Sister of Thorns' };
    try { if (typeof UNDEAD !== 'undefined' && UNDEAD.add) NEWT.forEach(t => UNDEAD.add(t)); } catch (e) { }
  }
  const PLATE = { m38hurler: ['BONE HURLER', '#e8d8b0'], m38bellringer: ['BELLRINGER', '#ffd070'], m38wraith: ['CHAIN WRAITH', '#90f0ff'], m38maiden: ['SISTER OF THORNS', '#ff8070'] };
  const FODDER = ['skeleton', 'zombie', 'azombie', 'fzombie', 'acolyte', 'imp', 'spiderling', 'hellhound', 'gladiator', 'm20ghoul', 'm20gravedigger', 'm20murder', 'm20wight', 'm20thrall', 'm20slag', 'm20drowned'];
  const AIRY = ['bat', 'ghost', 'gargoyle', 'm20wisp'];
  const inBox = (b, x, y) => !!(b && x > b.x0 - 1 && x < b.x1 + 1 && y > b.y0 - 1 && y < b.y1 + 1);
  function convert() {
    if (!M.k.foes || !inRun() || !G.enemies) return;
    const s = stg(), R = hrng(seedOf(0x38f0e)), c = RUN.cfg || { hp: 1, spd: 1 };
    const rate = { m38hurler: s >= 2 ? Math.min(0.1, 0.055 + 0.004 * s) : 0, m38bellringer: s >= 3 ? (s === 5 ? 0.08 : 0.045) : 0, m38wraith: s >= 4 ? (s === 7 ? 0.085 : 0.05) : 0, m38maiden: s >= 5 ? (s === 9 ? 0.075 : 0.045) : 0 };
    const cap = { m38hurler: 4, m38bellringer: s === 5 ? 3 : 2, m38wraith: 3, m38maiden: s === 9 ? 3 : 2 };
    M.lastConv = [];
    const got = { m38hurler: 0, m38bellringer: 0, m38wraith: 0, m38maiden: 0 };
    const EB = LEVEL.eliteRoom && LEVEL.eliteRoom.box ? { x0: LEVEL.eliteRoom.box[0], y0: LEVEL.eliteRoom.box[1], x1: LEVEL.eliteRoom.box[2] - 1, y1: LEVEL.eliteRoom.box[3] - 1 } : null;
    for (let i = 0; i < G.enemies.length; i++) {
      const e = G.enemies[i];
      if (!e || !e.alive || e.d.boss || e.elite || e.hidden || e.ambush || e.summoned || e.champ || e.saint || e.m11thief || e.m12dummy || e.m37dummy || e.m20var || e.eliteRoom || e.forceElite) continue;
      if (inBox(LEVEL.arena, e.x, e.y) || inBox(EB, e.x, e.y)) continue;
      const fod = FODDER.includes(e.type), air = AIRY.includes(e.type); if (!fod && !air) continue;
      const r = R(); let acc = 0, pick = null;
      for (const t of NEWT) { if (air && t !== 'm38wraith') continue; acc += rate[t]; if (r < acc) { pick = t; break; } }
      if (!pick || got[pick] >= cap[pick] || !EDEF[pick] || !Engine.tex[EDEF[pick].spr] || Engine.tex[EDEF[pick].spr].w < 2) continue;
      const R0 = Math.random; let n; Math.random = R; try { n = makeEnemy(pick, e.x, e.y); } finally { Math.random = R0; }   // never touch the run's random stream
      if (!n) continue;
      if (!RUN.ready) n.hp = n.maxhp = Math.round(n.maxhp * (c.hp || 1)); n.d.speed *= (c.spd || 1);   // makeEnemy scales hp itself only once RUN.ready
      n.plateName = PLATE[pick][0]; n.plateCol = PLATE[pick][1]; n.m38 = 1; n.m38was = e.type;
      G.enemies[i] = n; got[pick]++; inc('conv_' + pick); M.lastConv.push(n);
    }
    M.st.conv = got; M.st.convStage = s;
  }
  // ---- lobbed skulls (Bone Hurler) ----
  const LOBS = M.lobs = [];
  function lob(e) {
    const ez = e.z + e.h * 0.75, lead = 0.32;
    let tx = P.x + cl(P.vx || 0, -6, 6) * lead, ty = P.y + cl(P.vy || 0, -6, 6) * lead;
    if (Math.hypot(tx - P.x, ty - P.y) > 1.3) { const a = Math.atan2(ty - P.y, tx - P.x); tx = P.x + Math.cos(a) * 1.3; ty = P.y + Math.sin(a) * 1.3; }
    const c = cellAt(tx, ty); if (c < 0 || SOLID[c]) { tx = P.x; ty = P.y; }
    const dist = Math.hypot(tx - e.x, ty - e.y), T = 0.95 + Math.min(0.45, dist * 0.035);
    LOBS.push({ sx: e.x, sy: e.y, sz: ez, tx, ty, tz: floorAt(tx, ty), t: 0, T, dmg: e.d.dmg, src: e, r: 1.25 });
    SND('m38lob', 0.8, e.x, e.y); inc('lob');
  }
  function tickLobs(dt) {
    for (let i = LOBS.length - 1; i >= 0; i--) {
      const L = LOBS[i]; L.t += dt; if (L.t < L.T) continue;
      LOBS.splice(i, 1);
      const fz = L.tz > 50 ? 0 : L.tz; gibs(L.tx, L.ty, fz + 0.3, lowq() ? 3 : 6, 'bone', 0.8); dust(L.tx, L.ty, fz, lowq() ? 4 : 8);
      SND('m38crack', 0.9, L.tx, L.ty);
      const d = Math.hypot(P.x - L.tx, P.y - L.ty);
      if (d < L.r + 0.25 && P.z - fz < 1.1 && G.state === 'play') { const r = hurtPlayer(L.dmg, L.tx, L.ty, { src: L.src && L.src.alive ? L.src : null }); inc('lobHit_' + r); }
      if (d < 4) G.shake = Math.max(G.shake || 0, 1.5);
    }
  }
  // ---- toll (Bellringer) ----
  function toll(e) {
    let n = 0;
    for (const o of G.enemies) {
      if (o === e || !o.alive || o.hidden || o.d.boss || o.type === 'm38bellringer' || Math.hypot(o.x - e.x, o.y - e.y) > 7) continue;
      if (!(o.m38emb > 0)) { o.m38sp0 = o.d.speed; o.m38wu0 = o.d.windup; o.d.speed *= 1.2; o.d.windup *= 0.85; }
      o.m38emb = 4; o.awake = true; n++;
    }
    for (let i = 0; i < (lowq() ? 12 : 24); i++) { const a = i / 24 * Math.PI * 2; addP({ k: 'spark', x: e.x + Math.cos(a) * 0.5, y: e.y + Math.sin(a) * 0.5, z: e.z + 0.4, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5, vz: 0.3, size: 0.05, col: RGB(255, 210, 90), life: 0.55 }); }
    dmgNum(e.x, e.y, e.z + e.h + 0.3, n ? 'TOLL! x' + n : 'TOLL!', '#ffd070'); inc('toll'); inc('emb', n);
  }
  function tickEmb(dt) {
    for (const o of G.enemies) {
      if (!(o.m38emb > 0)) continue;
      o.m38emb -= dt;
      if (o.m38emb <= 0 || !o.alive) { o.m38emb = 0; if (o.m38sp0) o.d.speed = o.m38sp0; if (o.m38wu0) o.d.windup = o.m38wu0; o.m38sp0 = o.m38wu0 = 0; }
      else if (!lowq() && Math.random() < dt * 6) addP({ k: 'spark', x: o.x + rand(-0.3, 0.3), y: o.y + rand(-0.3, 0.3), z: o.z + rand(0.2, o.h), vx: 0, vy: 0, vz: 0.8, size: 0.035, col: RGB(255, 210, 90), life: 0.5 });
    }
  }
  // ---- hook (Chain Wraith) ----
  function hookShot(e) {
    const ez = e.z + e.h * 0.5, a = Math.atan2(P.y - e.y, P.x - e.x), d = dP(e.x, e.y), sp = 12.5, dz = (P.z + 1.0) - ez;
    G.projectiles.push({ type: 'm38hook', x: e.x, y: e.y, z: ez, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: dz / Math.max(0.5, d) * sp, dmg: 5, owner: e, life: Math.min(1.0, (d + 1.5) / sp), m38: 1,
      spr: (p, t) => ({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.18, w: 0.36, h: 0.36, add: true, alpha: 0.95, lit: false, tint: [140, 245, 255, 1] }),
      onHit: r => { inc('hook_' + r); if (r === 'hit' && e.alive) { P.m38pull = { e, t: 0.32 }; SND('m38yank', 1); dmgNum(P.x + Math.cos(P.ang) * 0.8, P.y + Math.sin(P.ang) * 0.8, P.z + 1.4, 'HOOKED!', '#90f0ff'); e.cd = 0; } } });
    SND('m38hook', 0.9, e.x, e.y); inc('hook');
  }
  function tickPull(dt) {
    const H = P.m38pull; if (!H) return;
    H.t -= dt; const e = H.e; if (H.t <= 0 || !e || !e.alive || G.state !== 'play') { P.m38pull = null; return; }
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d < 1.45) { P.m38pull = null; return; }
    const sp = Math.min(9.5, (d - 1.4) / Math.max(0.05, H.t)) * dt; moveEntity(P, dx / d * sp, dy / d * sp, 0.3, 0.33, false);
  }
  // ---- charge (Sister of Thorns) ----
  function startCharge(e) { e.m38ch = { ph: 'wind', t: 0, dx: 0, dy: 0 }; e.state = 'windup'; e.st = 0; e.atk = null; SND('m38scrape', 0.9, e.x, e.y); inc('chargeWind'); }
  function chargeStep(e, dt) {
    const C = e.m38ch, dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
    C.t += dt;
    if (C.ph === 'wind') {
      e.state = 'windup'; e.st = C.t * (e.d.windup / 0.95);
      if (C.t < 0.7) { C.dx = dx / d; C.dy = dy / d; const lat = -C.dx * Math.sin(P.ang) + C.dy * Math.cos(P.ang); if (Math.abs(lat) > 0.3) e.flip = lat < 0; }
      if (C.t >= 0.95) { C.ph = 'run'; C.t = 0; C.hit = false; SND('m38charge', 1, e.x, e.y); inc('charge'); }
      return;
    }
    e.state = 'strike'; e.st = 0.01;
    const sp = 8.6 * dt, x0 = e.x, y0 = e.y;
    const hit = moveEntity(e, C.dx * sp, C.dy * sp, e.r * 0.8, 0.33, false);
    if (!lowq() && Math.random() < 0.6) dust(e.x, e.y, e.z, 1);
    if (!C.hit && d < e.r + 0.65 && Math.abs(P.z - e.z) < 1.3) {
      C.hit = true; const r = hurtPlayer(17, e.x, e.y, { src: e }); inc('chargeHit_' + r);
      if (r === 'hit') { P.vx = (P.vx || 0) + C.dx * 7; P.vy = (P.vy || 0) + C.dy * 7; G.shake += 3; }
      if (r !== 'dodged') { e.m38ch = null; if (e.state !== 'stagger') { e.state = 'recover'; e.st = 0; } e.cd = 1.0; return; }
    }
    const moved = Math.hypot(e.x - x0, e.y - y0);
    if (hit && moved < sp * 0.5) {   // slammed a wall: stuck, open
      e.m38ch = null; e.m38stuck = 1.8; e.stagger = 1.8; e.state = 'stagger'; e.st = 0; e.kbx = e.kby = 0;
      SND('m38slam', 1, e.x, e.y); sparks(e.x + C.dx * 0.4, e.y + C.dy * 0.4, e.z + e.h * 0.6, 18, RGB(255, 190, 120));
      if (dP(e.x, e.y) < 8) G.shake += 2.5; dmgNum(e.x, e.y, e.z + e.h + 0.3, 'STUCK!', '#ffb070'); inc('stuck'); return;
    }
    if (C.t > 1.1) { e.m38ch = null; e.state = 'recover'; e.st = 0; e.cd = 0.9; }
  }
  // ---- AI wrapper ----
  function basics(e, dt) {   // what updateEnemy does first, for the frames our own move logic owns
    e.t += dt; e.flash = Math.max(0, e.flash - dt * 10); e.hurtT -= dt;
    if (RUN.on && !e.hidden && e.alive) { const d2 = rogueEnemyTick(e, dt); if (d2 <= 0 || !e.alive) return -1; dt = d2; }
    return dt;
  }
  const busy = e => e.stagger > 0 || e.frozen || e.freezeT > 0 || e.downT > 0 || e.riseT < 1 || e.hidden || !e.awake || (e.iceT > 0);
  function pre(e, dt) {
    const dist = dP(e.x, e.y);
    if (e.type === 'm38maiden') {
      if (e.m38ch) {
        if (busy(e)) { e.m38ch = null; return false; }
        const d2 = basics(e, dt); if (d2 < 0) return true; chargeStep(e, d2); return true;
      }
      e.m38cc = (e.m38cc === undefined ? rand(1.5, 3) : e.m38cc) - dt;
      if (e.m38cc <= 0 && !busy(e) && (e.state === 'chase' || e.state === 'idle') && dist > 3 && dist < 8.5 && Math.abs(P.z - e.z) < 1.0 && losTo(e.x, e.y, P.x, P.y)) {
        e.m38cc = rand(5, 7); const d2 = basics(e, dt); if (d2 < 0) return true; startCharge(e); return true;
      }
      return false;
    }
    if (e.type === 'm38wraith') {
      if (e.m38hw) {
        if (busy(e)) { e.m38hw = null; return false; }
        const d2 = basics(e, dt); if (d2 < 0) return true;
        e.m38hw.t += d2; e.state = 'windup'; e.st = e.m38hw.t * (e.d.windup / 0.9);
        const fz0 = floorAt(e.x, e.y), tz = Math.max(fz0 + 0.35, P.z + 0.2) + Math.sin(e.t * 2.2) * 0.12; if (fz0 < 50) e.z += (tz - e.z) * Math.min(1, d2 * 2);
        if (e.m38hw.t >= 0.9) { e.m38hw = null; e.state = 'recover'; e.st = 0; if (losTo(e.x, e.y, P.x, P.y)) hookShot(e); }
        return true;
      }
      e.m38hc = (e.m38hc === undefined ? rand(2, 3.5) : e.m38hc) - dt;
      if (e.m38hc <= 0 && !busy(e) && e.state === 'chase' && dist > 3.2 && dist < 9 && losTo(e.x, e.y, P.x, P.y)) {
        e.m38hc = rand(6, 8); e.m38hw = { t: 0 }; e.state = 'windup'; e.st = 0; SND('m38chain', 0.9, e.x, e.y); inc('hookWind'); return true;
      }
      return false;
    }
    if ((e.type === 'm38hurler' || e.type === 'm38bellringer') && e.cd <= 0.05 && e.state === 'chase') { try { if (SFX.ctx) SFX.hushT.giggle = SFX.ctx.currentTime + 0.04; } catch (er) { } }
    return false;
  }
  if (M.k.foes) poll(() => {
    if (typeof updateEnemy !== 'function' || typeof enemyStrike !== 'function') return false;
    const _ue = updateEnemy;
    updateEnemy = function (e, dt) {
      if (!e || !e.alive || e.dead || !isNew(e)) return _ue.apply(this, arguments);
      try { if (pre(e, dt)) return; } catch (er) { fail('ai', er); }
      const was = e.state, r = _ue.apply(this, arguments);
      try {
        if (was !== 'windup' && e.state === 'windup') { if (e.type === 'm38hurler') SND('m38grunt', 0.8, e.x, e.y); else if (e.type === 'm38bellringer') SND('m38handbell', 1, e.x, e.y); }
        if (e.m38stuck > 0) { e.m38stuck -= dt; if (e.stagger <= 0) e.m38stuck = 0; }
        if (e.type === 'm38wraith' && e.alive && e.state !== 'strike') { const fz = floorAt(e.x, e.y); if (fz < 50) { const tz = Math.max(fz + 0.35, P.z + 0.2) + Math.sin(e.t * 2.2) * 0.12; e.z += (tz - e.z) * Math.min(1, dt * 3); } }
      } catch (er) { fail('ai2', er); }
      return r;
    }; copy(_ue, updateEnemy);
    const _es = enemyStrike;
    enemyStrike = function (e) {
      try {
        if (e && e.type === 'm38hurler') { lob(e); return; }
        if (e && e.type === 'm38bellringer') { if (dP(e.x, e.y) < 1.8) { hurtPlayer(e.d.dmg, e.x, e.y, { src: e }); return; } toll(e); return; }
      } catch (er) { fail('strike', er); }
      return _es.apply(this, arguments);
    }; copy(_es, enemyStrike);
    const _di = rogueDmgIn;
    rogueDmgIn = function (e, dmg, o) {
      dmg = _di.apply(this, arguments);
      try {
        if (e && e.type === 'm38maiden' && o && !o.dot) {
          if (e.m38stuck > 0) dmg *= 1.4;
          else { dmg *= 0.62; if (Math.random() < 0.6) sparks(e.x, e.y, e.z + e.h * 0.6, 6, RGB(255, 200, 150)); if (!e.m38armTip && o.src === 'sword') { e.m38armTip = 1; dmgNum(e.x, e.y, e.z + e.h + 0.2, 'IRON', '#d0c0b0'); } }
        }
      } catch (er) { fail('dmgin', er); }
      return dmg;
    }; copy(_di, rogueDmgIn);
    const _rv = rogueVisual;
    rogueVisual = function (e, v) {
      v = _rv.apply(this, arguments);
      try {
        if (v && e && !e.dead && e.m38emb > 0 && (!v.tint || v.tint[3] < 0.25)) { v.tint = [255, 205, 90, 0.2 + 0.08 * Math.sin(e.t * 9)]; v.glow = Math.max(v.glow || 0, 0.16); }
        if (v && e && e.m38ch && e.m38ch.ph === 'run') { v.lean = (v.lean || 0) + 0.25; }
      } catch (er) { }
      return v;
    }; copy(_rv, rogueVisual);
    M.foeHooked = 1; return true;
  });
  // telegraph + projectile sprites
  function foeSprites(S, cam) {
    const t = G.t;
    for (const L of LOBS) {
      const k = cl(L.t / L.T, 0, 1), x = L.sx + (L.tx - L.sx) * k, y = L.sy + (L.ty - L.sy) * k, fz = L.tz > 50 ? 0 : L.tz;
      const z = L.sz + (fz + 0.2 - L.sz) * k + Math.sin(k * Math.PI) * (1.6 + Math.hypot(L.tx - L.sx, L.ty - L.sy) * 0.12);
      S.push({ tex: 'skullproj', x, y, z: z - 0.15, w: 0.32, h: 0.32, lit: true, glow: 0.15, rot: t * 9 });
      const pul = 0.5 + 0.5 * Math.sin(t * (10 + 20 * k));
      S.push({ tex: 'glow_w', x: L.tx, y: L.ty, z: fz - 0.12, w: L.r * 2.1, h: 0.42, add: true, alpha: 0.18 + 0.32 * k + 0.12 * pul, lit: false, tint: [255, 196, 120, 1] });
      S.push({ tex: 'glow_w', x: L.tx, y: L.ty, z: fz - 0.08, w: L.r * 2.1 * (1 - k * 0.85), h: 0.3, add: true, alpha: 0.25 + 0.3 * k, lit: false, tint: [255, 120, 60, 1] });
    }
    for (const e of G.enemies) {
      if (!e.alive || e.hidden) continue;
      if (e.m38hw) {   // spectral line toward you while the hook winds up
        const k = cl(e.m38hw.t / 0.9, 0, 1), dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, n = Math.min(8, Math.ceil(d / 0.9));
        for (let i = 1; i <= n; i++) { const f = i / (n + 1) * (0.35 + 0.65 * k); S.push({ tex: 'glow_w', x: e.x + dx * f, y: e.y + dy * f, z: e.z + e.h * 0.5 + (P.z + 1.0 - e.z - e.h * 0.5) * f - 0.09, w: 0.18, h: 0.18, add: true, alpha: 0.25 + 0.5 * k, lit: false, tint: [140, 240, 255, 1] }); }
      }
      if (e.type === 'm38bellringer' && e.state === 'windup') { const k = cl(e.st / e.d.windup, 0, 1); S.push({ tex: 'glow_w', x: e.x, y: e.y, z: floorAt(e.x, e.y) - 0.14, w: 1 + 6 * k, h: 0.5, add: true, alpha: 0.3 * (1 - k * 0.5), lit: false, tint: [255, 205, 90, 1] }); }
      if (e.type === 'm38maiden' && e.m38ch && e.m38ch.ph === 'wind') { const C = e.m38ch, k = cl(C.t / 0.95, 0, 1); for (let i = 1; i <= 5; i++) { const f = i * 1.3; S.push({ tex: 'glow_w', x: e.x + C.dx * f, y: e.y + C.dy * f, z: floorAt(e.x, e.y) - 0.12, w: 0.8, h: 0.28, add: true, alpha: (0.1 + 0.3 * k) * (1 - i / 7), lit: false, tint: [255, 60, 50, 1] }); } }
    }
  }

  // ---------- 2) THREE SET-PIECE ROOMS ----------
  const RK3 = ['bell', 'reliq', 'altar'];
  const RT = { bell: { tex: 'p_m38bell', h: 1.75, solid: 0.55, light: [1.0, 0.78, 0.4], li: 0.5, text: 'A great bell hangs here, cracked but whole.', text2: 'Strike it - every foe near you reels.' },
    reliq: { tex: 'p_m38reliq', h: 0.82, solid: 0.46, light: [0.72, 0.4, 1.0], li: 0.55, text: 'A reliquary, sealed three times.', text2: 'Break the seals - the dead will want it back.' },
    altar: { tex: 'p_m38altar', h: 0.92, solid: 0.5, light: [1.0, 0.42, 0.28], li: 0.65, text: 'A penitent\'s altar. The candles are still warm.', text2: 'Strike it: bleed for PENANCE (+20% damage, 45 s).' } };
  let lastLM = null;   // the latest lightmap inputs for this level (so our lights rebuild it the same way)
  const RM = M.rooms = [];
  const solidAt = (x, y) => { const c = cellAt(x, y); return c < 0 || SOLID[c]; };
  function rooms() {
    RM.length = 0; LEVEL.m38rooms = RM; M.st.rooms = [];
    if (!M.k.rooms || !inRun() || !Array.isArray(LEVEL.rooms) || !LEVEL.rooms.length) return;
    const R = hrng(seedOf(0x38a11)), s = stg();
    const last = LEVEL.rooms.filter(r => r.kind === 'path').slice(-1)[0];
    const EB = LEVEL.eliteRoom && LEVEL.eliteRoom.box;
    const showB = (() => { try { const D = window.M34 && (M34.D || M34.last); return D && D.show; } catch (e) { return null; } })();
    const cand = LEVEL.rooms.filter(r => r.kind === 'path' && r !== last && r.style !== 'start' && r.style !== 'hall' && r.hallWith === undefined && (r.x1 - r.x0) >= 4 && (r.y1 - r.y0) >= 4 && !inBox(LEVEL.arena, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)
      && !(EB && (r.x0 + r.x1) / 2 >= EB[0] && (r.x0 + r.x1) / 2 <= EB[2] && (r.y0 + r.y1) / 2 >= EB[1] && (r.y0 + r.y1) / 2 <= EB[3]) && !(showB && inBox(showB, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)));
    const want = s === 1 ? 1 : 2; const kinds = s === 1 ? ['bell'] : RK3.slice().sort(() => R() - 0.5);
    const order = cand.map(r => [R(), r]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    const busyAt = (x, y) => (LEVEL.props || []).some(p => Math.hypot(p.x - x, p.y - y) < 1.25) || (LEVEL.pickups || []).some(p => Math.hypot(p.x - x, p.y - y) < 1.1) || (LEVEL.signs || []).some(p => Math.hypot(p.x - x, p.y - y) < 0.9)
      || (G.enemies || []).some(e => e.d && e.d.boss && Math.hypot(e.x - x, e.y - y) < 3);
    for (const r of order) {
      if (RM.length >= want) break;
      const kind = kinds[RM.length]; const cx = Math.floor((r.x0 + r.x1) / 2), cy = Math.floor((r.y0 + r.y1) / 2); let spot = null;
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1]]) {
        const x = cx + ox + 0.5, y = cy + oy + 0.5, f0 = floorAt(x, y); if (f0 > 50 || solidAt(x, y)) continue;
        let ok = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const xx = x + a, yy = y + b; if (solidAt(xx, yy) || Math.abs(floorAt(xx, yy) - f0) > 0.05) { ok = false; break; } }
        if (!ok || busyAt(x, y)) continue; spot = [x, y, f0]; break;
      }
      if (!spot) continue;
      const D = RT[kind], ci = cellAt(spot[0], spot[1]), ch = (typeof CH !== 'undefined' && CH[ci]) || 3.6;
      const o = { kind, x: spot[0], y: spot[1], z: kind === 'bell' ? Math.max(spot[2] + 0.6, Math.min(spot[2] + 0.9, Math.min(ch, spot[2] + 5) - D.h - 0.2)) : spot[2], f: spot[2], room: r.id, box: { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }, st: 'ready', cd: 0, sw: 0, t: 0, solid: D.solid };
      RM.push(o); inc('room_' + kind);
      LEVEL.lights.push({ x: o.x, y: o.y, r: kind === 'bell' ? 4.6 : 3.6, i: D.li, c: D.light, flicker: kind === 'altar', m38: 1 });
      if (kind !== 'reliq') for (const sd of [-1, 1]) { const x = o.x + sd * 1.6, y = o.y; if (!solidAt(x, y) && !busyAt(x, y)) LEVEL.props.push({ type: 'candelabra', x, y, z: 0, m38: 1 }); }
      else for (let i = 0; i < 3; i++) { const a = R() * 6.28, x = o.x + Math.cos(a) * 1.4, y = o.y + Math.sin(a) * 1.4; if (!solidAt(x, y)) LEVEL.props.push({ type: 'bones', x, y, z: 0, m38: 1 }); }
      LEVEL.signs.push({ x: o.x, y: o.y, r: 2.6, text: D.text, text2: D.text2, shown: false, m38: 1 });
    }
    if (RM.length && lastLM && lastLM.l === LEVEL.lights) { try { buildLightmap(LEVEL.lights, lastLM.a); inc('roomLM'); } catch (e) { fail('roomLM', e); } }
    M.st.rooms = RM.map(o => o.kind + '@' + o.x + ',' + o.y);
  }
  const fodTypes = () => { const c = {}; for (const e of G.enemies) if (e.alive && !e.d.boss && !e.summoned && (FODDER.includes(e.type) || NEWT.includes(e.type))) c[e.type] = (c[e.type] || 0) + 1; const L = Object.keys(c).sort((a, b) => c[b] - c[a]); return L.length ? L : ['skeleton', 'zombie']; };
  function strikeRoom(o) {
    const s = stg();
    if (o.kind === 'bell') {
      if (o.cd > 0) { dmgNum(o.x, o.y, o.z + 0.6, 'IT STILL HUMS', '#d8c890'); SFX.play('clink', 0.5); return; }
      o.cd = 30; o.sw = 1; let n = 0;
      for (const e of G.enemies) { if (!e.alive || e.hidden || e.d.boss || dP(e.x, e.y) > 8) continue; e.stagger = Math.max(e.stagger || 0, 1.35); e.state = 'stagger'; e.st = 0; e.awake = true; if (e.m38ch) e.m38ch = null; if (e.m38hw) e.m38hw = null; n++; }
      SND('m38greatbell', 1); G.shake += 4; try { rumbleFx('stomp', 1); } catch (e) { }
      for (let i = 0; i < (lowq() ? 16 : 36); i++) { const a = i / 36 * 6.283; addP({ k: 'spark', x: P.x + Math.cos(a) * 0.6, y: P.y + Math.sin(a) * 0.6, z: P.z + 0.5, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, vz: 0.2, size: 0.05, col: RGB(255, 215, 120), life: 0.7 }); }
      toast('THE GREAT BELL', n ? n + ' foe' + (n > 1 ? 's' : '') + ' reel - FINISH them' : 'The toll rolls through the halls.', '#ffd070', 1.8); inc('bellRing'); inc('bellStag', n); return;
    }
    if (o.kind === 'reliq') {
      if (o.st !== 'ready') { if (o.st === 'ambush') dmgNum(o.x, o.y, o.z + 1, 'SEALED', '#c090ff'); return; }
      o.st = 'ambush'; o.spawn = []; const T = fodTypes(), n = 3 + (s >= 6 ? 1 : 0); const B = o.box;
      // the room's corners first, then rings round the reliquary (small rooms have few free corners); never on top of the player
      const spots = B ? [[B.x0 + 0.6, B.y0 + 0.6], [B.x1 + 0.4, B.y1 + 0.4], [B.x1 + 0.4, B.y0 + 0.6], [B.x0 + 0.6, B.y1 + 0.4]] : [];
      const a0 = hrng(seedOf(0x38a3b + (o.room | 0)))() * 6.283;
      for (const rr of [2.2, 3.0, 1.6]) for (let i = 0; i < 10; i++) { const a = a0 + i / 10 * 6.283; spots.push([o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr]); }
      const fz0 = floorAt(o.x, o.y);
      for (const [x, y] of spots) {
        if (o.spawn.length >= n) break; if (solidAt(x, y) || Math.hypot(x - P.x, y - P.y) < 1.6 || Math.abs(floorAt(x, y) - fz0) > 0.6) continue;
        if ((typeof blocked === 'function' && blocked(x, y, fz0 + 0.1, 0.35, 0.5)) || o.spawn.some(q => Math.hypot(q.x - x, q.y - y) < 0.9) || !losTo(o.x, o.y, x, y)) continue;
        const ty = T[o.spawn.length % Math.min(2, T.length)]; if (!EDEF[ty]) continue;
        const e = makeEnemy(ty, x, y, { rise: true }); e.d.speed *= ((RUN.cfg && RUN.cfg.spd) || 1); e.awake = true; e.summoned = true; e.m38amb = 1; G.enemies.push(e); o.spawn.push(e); dust(x, y, floorAt(x, y), 10);
      }
      SND('m38seal', 1); G.shake += 2.5; toast('THE SEALS BREAK', 'The dead rise to guard it.', '#c090ff', 2.2); inc('reliqOpen'); inc('reliqSpawn', o.spawn.length);
      if (!o.spawn.length) payReliq(o); return;
    }
    if (o.kind === 'altar') {
      if (o.st !== 'ready') return;
      if (P.hp <= P.maxhp * 0.25) { dmgNum(o.x, o.y, o.z + 1.2, 'TOO WEAK TO BLEED', '#ff9080'); SFX.play('clink', 0.5); return; }
      const cost = Math.round(P.maxhp * 0.15); P.hp = Math.max(1, P.hp - cost); P.hurtT = 0.3; G.flashR = Math.max(G.flashR || 0, 0.3);
      try { spray(P.x, P.y, P.z + 1.0, Math.cos(P.ang), Math.sin(P.ang), 0.3, 18, 2.2, 0.7); } catch (e) { }
      o.st = 'used'; P.m38pen = 45; SND('m38penance', 1); dmgNum(P.x + Math.cos(P.ang) * 0.8, P.y + Math.sin(P.ang) * 0.8, P.z + 1.4, '-' + cost, '#ff4060');
      toast('PENANCE', '+20% damage for 45 s', '#ff8070', 2.2); inc('altarUse');
    }
  }
  function payReliq(o) {
    o.st = 'open'; const s = stg(), R = hrng(seedOf(0x38c0d + (o.room | 0)));
    const drop = (type, amt, ox, oy) => { try { const p = Object.assign(mkPickup(type, o.x + ox, o.y + oy), { drop: true }); if (amt) p.amt = amt; G.pickups.push(p); } catch (e) { fail('drop', e); } };
    drop('shards', 25 + 5 * s, 0.6, 0.3); drop('mana', 0, -0.6, 0.3); if (R() < 0.35 && PICK.reliq) drop('reliq', 0, 0, -0.7);
    SND('m38open', 1); toast('THE RELIQUARY OPENS', 'Shards, mana' + (G.pickups.some(p => p.type === 'reliq' && !p.taken && Math.hypot(p.x - o.x, p.y - o.y) < 1.5) ? ' and a relic.' : '.'), '#c090ff', 2.2); inc('reliqPay');
  }
  function tickRooms(dt) {
    for (const o of RM) {
      o.t += dt; if (o.cd > 0) o.cd -= dt; if (o.sw > 0) o.sw = Math.max(0, o.sw - dt * 0.18);
      if (o.kind === 'reliq' && o.st === 'ambush' && o.spawn && o.spawn.every(e => !e.alive)) payReliq(o);
    }
    if (P.m38pen > 0) P.m38pen -= dt;
  }
  function roomSprites(S) {
    const t = G.t;
    for (const o of RM) {
      const D = RT[o.kind], tx = Engine.tex[D.tex]; if (!tx || tx.w < 2) continue; const w = D.h * tx.w / tx.h;
      if (o.kind === 'bell') {
        const sw = Math.sin(t * 2.6) * 0.16 * o.sw;
        S.push({ tex: D.tex, x: o.x + sw * Math.cos(P.ang + 1.57), y: o.y + sw * Math.sin(P.ang + 1.57), z: o.z, w, h: D.h, skew: sw * 0.6, glow: 0.05 });
        if (o.cd <= 0) S.push({ tex: 'glow_w', x: o.x, y: o.y, z: o.z - 0.25, w: 0.7, h: 0.7, add: true, alpha: 0.22 + 0.1 * Math.sin(t * 3), lit: false, tint: [255, 210, 110, 1] });
      } else {
        const sh = o.kind === 'reliq' && o.st === 'ambush' ? Math.sin(t * 40) * 0.02 : 0;
        S.push({ tex: D.tex, x: o.x + sh, y: o.y, z: o.f, w, h: D.h, glow: o.kind === 'altar' && o.st === 'ready' ? 0.12 : 0.02, tint: o.st === 'used' || o.st === 'open' ? [40, 30, 50, 0.35] : null });
        if (o.st === 'ready' || o.st === 'ambush') S.push({ tex: 'glow_w', x: o.x, y: o.y, z: o.f + D.h * 0.35, w: 1.3, h: 0.9, add: true, alpha: (o.kind === 'reliq' ? 0.2 : 0.16) + 0.06 * Math.sin(t * 4), lit: false, tint: o.kind === 'reliq' ? [180, 100, 255, 1] : [255, 110, 70, 1] });
      }
    }
  }

  // ---------- 3) TEXTURE SEAM PASS ----------
  const SEAMC = new Map();   // original Uint32Array -> fixed Uint32Array
  M.bypassSeam = false; M.bypassPal = false; M.bypassLight = false;
  function seamRatio(d, w, h) { let e = 0, n = 0, ev = 0, nv = 0; const g = (x, y) => d[y * w + x];
    const df = (p, q) => Math.abs((p & 255) - (q & 255)) + Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)) + Math.abs(((p >> 16) & 255) - ((q >> 16) & 255));
    for (let y = 0; y < h; y++) { e += df(g(0, y), g(w - 1, y)); n += df(g(0, y), g(1, y)); }
    for (let x = 0; x < w; x++) { ev += df(g(x, 0), g(x, h - 1)); nv += df(g(x, 0), g(x, 1)); }
    return [e / Math.max(1, n), ev / Math.max(1, nv)]; }
  function fixData(src, W2, H2) {   // works on the top 64x64 the renderer samples; returns a new array
    const w = 64, h = 64, N = w * h, out = new Uint32Array(src.length); out.set(src);
    const R = new Float32Array(N), Gc = new Float32Array(N), B = new Float32Array(N), A = new Uint32Array(N), L = new Float32Array(N);
    for (let i = 0; i < N; i++) { const p = src[i]; A[i] = p & 0xff000000; R[i] = p & 255; Gc[i] = (p >> 8) & 255; B[i] = (p >> 16) & 255; L[i] = 0.299 * R[i] + 0.587 * Gc[i] + 0.114 * B[i]; }
    // 1) flatten low-frequency light/dark bands (wrap-around box blur, radius 12, two passes)
    const T = new Float32Array(N), Bl = new Float32Array(N); Bl.set(L);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; for (let k = -12; k <= 12; k++) s += Bl[y * w + ((k + w) % w)]; for (let x = 0; x < w; x++) { T[y * w + x] = s / 25; s += Bl[y * w + ((x + 13) % w)] - Bl[y * w + ((x - 12 + w) % w)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let k = -12; k <= 12; k++) s += T[((k + h) % h) * w + x]; for (let y = 0; y < h; y++) { Bl[y * w + x] = s / 25; s += T[((y + 13) % h) * w + x] - T[((y - 12 + h) % h) * w + x]; } }
    }
    let mean = 0; for (let i = 0; i < N; i++) mean += Bl[i]; mean /= N;
    if (mean > 6) for (let i = 0; i < N; i++) { const gk = cl(Math.pow(mean / Math.max(4, Bl[i]), 0.6), 0.78, 1.3); R[i] *= gk; Gc[i] *= gk; B[i] *= gk; }
    const pack = i => A[i] | (cl(B[i] | 0, 0, 255) << 16) | (cl(Gc[i] | 0, 0, 255) << 8) | cl(R[i] | 0, 0, 255);
    const tmp = new Uint32Array(N); for (let i = 0; i < N; i++) tmp[i] = pack(i);
    // 2) cross-fade hard tile edges with a half-shifted copy (only where an edge is a real seam, not a designed trim band)
    const [hr, vr] = seamRatio(tmp, 64, 64); const KX = 6;
    const lerpP = (p, q, a) => (p & 0xff000000) | ((((p >> 16) & 255) * (1 - a) + ((q >> 16) & 255) * a) << 16) | ((((p >> 8) & 255) * (1 - a) + ((q >> 8) & 255) * a) << 8) | (((p & 255) * (1 - a) + (q & 255) * a) | 0);
    let res = tmp;
    if (hr > 1.3 && hr < 4.5) { const o2 = new Uint32Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = Math.min(x, w - 1 - x); const a = e < KX ? 1 - (e + 0.5) / KX : 0; o2[y * w + x] = a > 0 ? lerpP(res[y * w + x], res[y * w + ((x + 32) % w)], a) : res[y * w + x]; } res = o2; }
    if (vr > 1.3 && vr < 3.6) { const o2 = new Uint32Array(N); for (let y = 0; y < h; y++) { const e = Math.min(y, h - 1 - y); const a = e < KX ? 1 - (e + 0.5) / KX : 0; for (let x = 0; x < w; x++) o2[y * w + x] = a > 0 ? lerpP(res[y * w + x], res[((y + 32) % h) * w + x], a) : res[y * w + x]; } res = o2; }
    out.set(res.subarray(0, N), 0); return { d: out, hr, vr };
  }
  function seamTex(t) {
    if (!t || !t.d || t.d.length < 4096 || (t.w && t.w !== 64)) return;
    if (!t.m38o) { t.m38o = t.d; if (!SEAMC.has(t.d)) { try { const r = fixData(t.d); SEAMC.set(t.d, r.d); inc('seamTex'); } catch (e) { fail('seam', e); SEAMC.set(t.d, t.d); } } t.m38f = SEAMC.get(t.m38o); }
    const want = M.bypassSeam ? t.m38o : t.m38f; if (t.d !== want) t.d = want;
  }
  let seamSig = null;
  function seamPass(force) {
    if (!M.k.seam) return;
    const sig = [typeof WALLDEFS !== 'undefined' && WALLDEFS, typeof FLOORTEX !== 'undefined' && FLOORTEX, typeof M34V !== 'undefined' && M34V.w, typeof M34V !== 'undefined' && M34V.f, M.bypassSeam];
    if (!force && seamSig && sig.every((v, i) => v === seamSig[i])) return; seamSig = sig;
    try {
      for (const df of (WALLDEFS || [])) if (df && df.base) seamTex(df.base);
      for (const f of (FLOORTEX || [])) seamTex(f);
      if (typeof M34V !== 'undefined') { const seen = new Set(); for (const arr of [M34V.w, M34V.f]) if (arr) for (const v of arr) { if (!v || seen.has(v)) continue; seen.add(v); if (v.base) seamTex(v.base); else if (v.d) seamTex(v); } }
    } catch (e) { fail('seamPass', e); }
  }
  // soft shadow in inside corners (where a wall face meets a perpendicular wall)
  if (M.k.seam) poll(() => {
    if (typeof drawFace !== 'function' || typeof PIX === 'undefined') return false;
    const _df = drawFace;
    let aoN = 0; Object.defineProperty(M.n, 'aoCol', { get: () => aoN, enumerable: true, configurable: true });
    drawFace = function (col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt) {
      const r = _df(col, r0, r1, d, hor, eye, def, u, wint, key, hx, hy, side, zb, zt);   // hot path: direct call (undefined zb/zt still take drawFace's defaults)
      if (!(u < 0.17 || u > 0.83) || key < 0 || M.bypassSeam) return r;
      try {
        {
          const ni = key >> 2, face = key & 3; if (SOLID[ni] !== 1) return r;
          const mx = ni % MW, my = (ni / MW) | 0; let ox = mx, oy = my, ax = 0, ay = 0;
          if (face === 0) { ox = mx - 1; ay = 1; } else if (face === 1) { ox = mx + 1; ay = 1; } else if (face === 2) { oy = my - 1; ax = 1; } else { oy = my + 1; ax = 1; }
          const lo = u < 0.17, nx = ox - (lo ? ax : -ax), ny = oy - (lo ? ay : -ay);
          if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && SOLID[ny * MW + nx] === 1) {
            const e = lo ? u : 1 - u, q = e / 0.17, kk = 0.62 + 0.38 * q * q * (3 - 2 * q), K = (kk * 256) | 0;
            for (let rr = r0; rr < r1; rr++) { const ix = rr * EW + col, p = PIX[ix]; PIX[ix] = (p & 0xff000000) | ((((p >> 16) & 255) * K >> 8) << 16) | ((((p >> 8) & 255) * K >> 8) << 8) | ((p & 255) * K >> 8); }
            aoN++;
          }
        }
      } catch (e) { }
      return r;
    }; copy(_df, drawFace);
    M.aoHooked = 1; return true;
  });

  // ---------- 4) PALETTE REBALANCE (colour LUT only) ----------
  let lutBase = null, lutNew = null;
  function rebalLUT(L) {
    const O = new Uint32Array(L.length);
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; let r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx > 0) {
        const sat = (mx - mn) / mx, l = 0.299 * r + 0.587 * g + 0.114 * b;
        if (sat > 0.55) { let kk = (0.55 + (sat - 0.55) * 0.55) / sat; if (r > g * 1.7 && r > b * 1.7 && r > 140) kk *= 0.93; if (r > g * 1.5 && b > g * 1.5 && mx > 140) kk *= 0.95; r = l + (r - l) * kk; g = l + (g - l) * kk; b = l + (b - l) * kk; }
      }
      const ro = v => v > 232 ? 232 + (v - 232) * 0.55 : v < 10 ? v + (10 - v) * 0.25 : v;
      r = ro(r); g = ro(g); b = ro(b);
      O[i] = (p & 0xff000000) | (cl(b | 0, 0, 255) << 16) | (cl(g | 0, 0, 255) << 8) | cl(r | 0, 0, 255);
    }
    return O;
  }
  function applyLUT() { if (!lutBase) return; FX.lut = (M.bypassPal || !M.k.pal) ? lutBase : lutNew; }
  if (M.k.pal) poll(() => {
    if (typeof buildLUT !== 'function' || typeof FX === 'undefined') return false;
    const _bl = buildLUT;
    buildLUT = function () { const r = _bl.apply(this, arguments); try { if (FX.lut) { lutBase = FX.lut; lutNew = rebalLUT(lutBase); applyLUT(); inc('lut'); } } catch (e) { fail('lut', e); } return r; }; copy(_bl, buildLUT);
    if (FX.lut && FX.lut !== lutNew) { lutBase = FX.lut; lutNew = rebalLUT(lutBase); applyLUT(); }
    return true;
  });

  // ---------- 5) LIGHTING REBALANCE + lightmap capture ----------
  const isFire = L => !!L.flicker || (L.c && L.c[0] > 0.75 && L.c[0] >= L.c[1] && L.c[0] >= L.c[2] && L.c[1] > 0.25 && L.c[1] < 0.9);
  poll(() => {
    if (typeof buildLightmap !== 'function') return false;
    const _b = buildLightmap;
    buildLightmap = function (lights, amb) {
      lastLM = { l: lights, a: amb };
      try {
        if (M.k.light && !M.bypassLight && inRun() && Array.isArray(lights) && amb && amb.length >= 3) {
          amb = [amb[0] + 0.022, amb[1] + 0.022, amb[2] + 0.022];
          lights = lights.map(L => { if (!L || L.m38) return L; let i = L.i || 1; if (!isFire(L)) i *= 0.85; if (i > 1.0) i = 1.0 + (i - 1.0) * 0.6; return i === L.i ? L : Object.assign({}, L, { i }); });
          inc('lm');
        }
      } catch (e) { fail('light', e); }
      return _b.call(this, lights, amb);
    }; copy(_b, buildLightmap);
    return true;
  });
  M.reapply = function () { try { seamPass(true); applyLUT(); if (lastLM) buildLightmap(lastLM.l, lastLM.a); } catch (e) { fail('reapply', e); } };

  // ---------- 6) ONBOARDING: more first-time tips (same TIPS box, same "seen once ever" store) ----------
  const kbn = id => { try { return OPT.keyName(OPT.bindOf(OPT.ACTS.find(a => a[0] === id))); } catch (e) { return '?'; } };
  const pdn = (act, def) => { try { return padName(padBind(act, def)); } catch (e) { return '?'; } };
  const TDEF = {
    m38tell: { t: 'READ THE TELL', kb: () => 'A foe flashes and leans in before it strikes. ROLL (' + kbn('roll') + ') through it, or block (' + kbn('off') + ' / ' + kbn('shield') + ') just before it lands to PARRY.', pad: () => 'A foe flashes and leans in before it strikes. ROLL (' + pdn('roll', 1) + ') through it, or block (L2) just before it lands to PARRY.' },
    m38finish: { t: 'FINISHER', kb: () => 'That foe is staggered (shaking, red). Hit it with your sword now for a FINISHER.', pad: () => 'That foe is staggered (shaking, red). Hit it with your sword (R2) now for a FINISHER.' },
    m38side: { t: 'HOLY SIDEARM', kb: () => 'Press ' + kbn('side') + ' to fire your sidearm. Use it on archers and casters you cannot reach.', pad: () => 'Press ' + pdn('side', 2) + ' to fire your sidearm. Use it on archers and casters you cannot reach.' },
    m38f_m38hurler: { t: 'BONE HURLER', kb: () => 'It lobs skulls at where you stand. The landing spot glows first - keep moving, then close in.' },
    m38f_m38bellringer: { t: 'BELLRINGER', kb: () => 'Its handbell spurs nearby foes (gold glow: faster for a few seconds). Kill it first.' },
    m38f_m38wraith: { t: 'CHAIN WRAITH', kb: () => 'A cyan line means a hook is coming. Sidestep, roll or block it, or it drags you in.' },
    m38f_m38maiden: { t: 'SISTER OF THORNS', kb: () => 'Iron-shelled: blows glance off. When she screeches she charges in a line - dodge so she slams a wall, then FINISH her.' },
    m38r_bell: { t: 'THE GREAT BELL', kb: () => 'Strike the bell: every foe near you is staggered and open to a FINISHER. It needs 30 s to ring again.' },
    m38r_reliq: { t: 'SEALED RELIQUARY', kb: () => 'Strike it to break the seals. The dead rise to guard it - kill them and it opens.' },
    m38r_altar: { t: 'PENITENT\'S ALTAR', kb: () => 'Strike it to bleed 15% of your max HP for PENANCE: +20% damage for 45 s. Once per altar.' },
  };
  M.TDEF = TDEF;
  // tips are paced by m27 / m18gr (held while a fight is on, shown when it is calm), so 'queued' means in any of those lists
  const TQ = M.tipsQueued = new Set();
  const tipPending = id => { try { return TIPS.q.includes(id) || (TIPS.cur && TIPS.cur.id === id) || (window.M27 && Array.isArray(M27.held) && M27.held.includes(id)) || (Array.isArray(TIPS._held) && TIPS._held.includes(id)) || !!TIPS.seen[id]; } catch (e) { return false; } };
  const fireTip = id => { try { if (window.TIPS && TDEF[id] && OPT.S.tips !== false && !TIPS.seen[id]) { TIPS.fire(id); if (!TQ.has(id) && tipPending(id)) { TQ.add(id); inc('tipQ'); } } } catch (e) { } };
  let tipT = 0;
  function scanTips(dt) {
    if ((tipT -= dt) > 0) return; tipT = 0.35;
    if (!window.TIPS || G.state !== 'play' || G.paused || !inRun()) return;
    const cand = G.enemies.filter(e => e.alive && !e.hidden && !e.d.boss && dP(e.x, e.y) < 9);
    if (!M.k.onb) return;
    {
      if (TIPS.seen.enemy && cand.some(e => e.state === 'windup' && dP(e.x, e.y) < 3.4)) fireTip('m38tell');
      if (cand.some(e => e.stagger > 0 && dP(e.x, e.y) < 6)) fireTip('m38finish');
      if (P.hasPistol && cand.some(e => e.d.ranged && dP(e.x, e.y) > 6 && losTo(P.x, P.y, e.x, e.y))) fireTip('m38side');
    }
    for (const e of cand) if (isNew(e) && e.awake && losTo(P.x, P.y, e.x, e.y)) fireTip('m38f_' + e.type);
    for (const o of RM) if (dP(o.x, o.y) < 3.2) fireTip('m38r_' + o.kind);
  }
  poll(() => {
    if (!window.TIPS || typeof TIPS.draw !== 'function') return false;
    const _d = TIPS.draw;
    TIPS.draw = function (ctx) {
      const c = TIPS.cur; if (!c || !TDEF[c.id]) return _d.apply(this, arguments);
      const d = TDEF[c.id], a = Math.min(1, TIPS.t * 5) * (c.out ? 1 - c.out : 1); if (a <= 0) return;
      const pad = G.inputMode === 'pad', body = (pad && d.pad ? d.pad : d.kb)();
      const bw = 300, bh = 46, x = Math.round(W / 2 - bw / 2), y = window.M23 && M23.k && M23.k.tip ? M23.tipY(bh, TIPS.t) : Math.round(H - 94 + (1 - Math.min(1, TIPS.t * 5)) * 8);
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(14,2,24,0.86)'; ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = '#c060ff'; ctx.fillRect(x, y, bw, 1); ctx.fillRect(x, y + bh - 1, bw, 1); ctx.fillStyle = '#f0c040'; ctx.fillRect(x, y, 2, bh);
      text(ctx, 'TIP  ' + d.t, x + 7, y + 4, '#ffe080');
      if (pad && typeof promptRow === 'function') promptRow(ctx, ['{CREATE}', ' ok'], x + bw - 5, y + 3, '#a898c0', 'right'); else text(ctx, 'X ok', x + bw - 5, y + 4, '#a898c0', 'right');
      fitBlock(ctx, body, x + 7, y + 15, bw - 12, 29, '#ece0f4', 'left');
      ctx.fillStyle = 'rgba(192,96,255,0.5)'; ctx.fillRect(x + 2, y + bh - 2, Math.round((bw - 4) * Math.max(0, 1 - TIPS.t / 10)), 1);
      ctx.restore();
    }; copy(_d, TIPS.draw);
    return true;
  });

  // ---------- 7) LOOK CURVES (adds to m21q's LOOK CURVE row; DEFAULT unchanged) ----------
  const CURV = ['default', 'linear', 'heavy', 'dual', 'scurve', 'quad'];
  const CLAB = { default: 'DEFAULT', linear: 'LINEAR', heavy: 'HEAVY', dual: 'DUAL-ZONE', scurve: 'S-CURVE', quad: 'QUADRATIC' };
  M.curve = function (m, c) {
    if (c === 'dual') return m < 0.78 ? 0.5 * Math.pow(m / 0.78, 1.5) : 0.5 + 0.5 * ((m - 0.78) / 0.22);
    if (c === 'scurve') { const s = m * m * (3 - 2 * m); return 0.35 * m + 0.65 * s; }
    if (c === 'quad') return m * m;
    return null;
  };
  // m21q re-seats its own pmAct wrapper (0 / 900 / 2000 ms) whenever another module wraps pmAct without copying its marks,
  // so this wrapper re-seats itself on top too (marked _m38c; later wrappers that copy marks still pass pcurve down to it)
  function hookCurve() {
    if (typeof pmAct !== 'function' || pmAct._m38c) return;
    const _pa = pmAct;
    pmAct = function (id, dir) {
      if (id === 'pcurve') { let i = CURV.indexOf((PADCFG && PADCFG.curve) || 'default'); if (i < 0) i = 0; i = (i + (dir < 0 ? CURV.length - 1 : 1)) % CURV.length; if (CURV[i] === 'default') delete PADCFG.curve; else PADCFG.curve = CURV[i]; try { savePadCfg(); } catch (e) { } inc('curveStep'); try { SFX.play('ui_click', 0.6); } catch (e) { } return; }
      return _pa.apply(this, arguments);
    }; copy(_pa, pmAct); pmAct._m38c = 1; inc('curveHook');
  }
  if (M.k.stick) poll(() => {
    if (!window.M21Q || typeof M21Q.resp !== 'function' || typeof pmAct !== 'function' || !pmAct._m21q || typeof PM_PAD === 'undefined' || !PM_PAD._m21q) return false;
    const _r = M21Q.resp;
    M21Q.resp = function (m) { const c = typeof PADCFG !== 'undefined' && PADCFG.curve; const v = M.curve(m, c); return v == null ? _r.apply(this, arguments) : v; };
    const row = PM_PAD.find(r => r && r.id === 'pcurve'); if (row) row.label = () => 'LOOK CURVE  ' + (CLAB[(typeof PADCFG !== 'undefined' && PADCFG.curve) || 'default'] || 'DEFAULT');
    hookCurve(); for (const ms of [1000, 2300, 4000, 8000]) setTimeout(() => { try { hookCurve(); } catch (e) { fail('curveHook', e); } }, ms);
    M.stickHooked = 1; return true;
  });
  M.curveOuter = () => typeof pmAct === 'function' && !!pmAct._m38c;

  // PENANCE (altar room) damage bonus: its own wrapper, so ?m38foes=0 keeps the rooms whole
  if (M.k.rooms) poll(() => {
    if (typeof rogueDmgIn !== 'function') return false;
    const _dp = rogueDmgIn;
    rogueDmgIn = function (e, dmg, o) {
      dmg = _dp.apply(this, arguments);
      try { if (P.m38pen > 0 && o && !o.dot) dmg *= 1.2; } catch (er) { fail('pen', er); }
      return dmg;
    }; copy(_dp, rogueDmgIn);
    M.penHooked = 1; return true;
  });
  // test hooks (read-only use by the m38 test scripts; nothing in the game calls these)
  M._t = { lob, tickLobs, toll, hookShot, startCharge, strikeRoom, payReliq };

  // ---------- glue ----------
  poll(() => {
    if (typeof rogueStagePost !== 'function') return false;
    const _p = rogueStagePost;
    rogueStagePost = function () {
      const r = _p.apply(this, arguments);
      try { LOBS.length = 0; if (typeof P !== 'undefined') { P.m38pull = null; P.m38pen = 0; } convert(); } catch (e) { fail('convert', e); }
      try { rooms(); } catch (e) { fail('rooms', e); }
      try { seamPass(true); } catch (e) { fail('seam0', e); }
      return r;
    }; copy(_p, rogueStagePost);
    return true;
  });
  poll(() => {
    if (typeof updatePlayer !== 'function') return false;
    const _u = updatePlayer;
    updatePlayer = function (dt) {
      const r = _u.apply(this, arguments);
      try {
        if (inRun() && G.state === 'play' && !G.paused) { tickLobs(dt); tickEmb(dt); tickPull(dt); tickRooms(dt); scanTips(dt); }
        seamPass(false);
      } catch (e) { fail('tick', e); }
      return r;
    }; copy(_u, updatePlayer);
    return true;
  });
  poll(() => {
    if (typeof collectSprites !== 'function') return false;
    const _c = collectSprites;
    collectSprites = function (cam) {
      const S = _c.apply(this, arguments);
      try {
        if (inRun() && (LOBS.length || RM.length || G.enemies.some(e => e.m38hw || e.m38ch || (e.type === 'm38bellringer' && e.state === 'windup')))) {
          const n0 = S.length; foeSprites(S, cam); roomSprites(S);
          if (S.length > n0) { const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang); for (let i = n0; i < S.length; i++) { const s = S[i]; s.dep = (s.x - cam.x) * dx + (s.y - cam.y) * dy; } for (let i = S.length - 1; i >= n0; i--) { const s = S[i]; if (s.dep < 0.42 && Math.abs(s.x - cam.x) < 0.5 && Math.abs(s.y - cam.y) < 0.5) S.splice(i, 1); } S.sort((a, b) => b.dep - a.dep); }
        }
      } catch (e) { fail('spr', e); }
      return S;
    }; copy(_c, collectSprites);
    return true;
  });
  // striking a set piece: any melee swing that sweeps it (the same arc test the sword / shield bash use)
  poll(() => {
    if (typeof enemiesInArc !== 'function') return false;
    const _a = enemiesInArc;
    enemiesInArc = function (range, arc) {
      const r = _a.apply(this, arguments);
      try {
        if (RM.length && G.state === 'play') for (const o of RM) {
          const d = dP(o.x, o.y); if (d > range + 0.55) continue;
          const a = Math.atan2(o.y - P.y, o.x - P.x); let df = a - P.ang; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI;
          if (Math.abs(df) > arc + 0.25 && d > 0.7) continue;
          if ((o.hitT || 0) > G.t - 0.35) continue; o.hitT = G.t;
          sparks(o.x, o.y, o.kind === 'bell' ? o.z + 0.7 : o.f + 0.6, 8); strikeRoom(o);
        }
      } catch (e) { fail('arc', e); }
      return r;
    }; copy(_a, enemiesInArc);
    return true;
  });
  // a new stage build starts with no m38 rooms (otherwise the previous stage's blockers shift spawn placement)
  poll(() => {
    if (typeof buildStage !== 'function') return false;
    const _bs = buildStage;
    buildStage = function () { RM.length = 0; M.st.rooms = []; return _bs.apply(this, arguments); }; copy(_bs, buildStage);
    return true;
  });
  // the bell, chest and altar are solid (small round blockers); the bell hangs low in the room, at eye level
  poll(() => {
    if (typeof blocked !== 'function') return false;
    const _bk = blocked;
    blocked = function (x, y, z, r, step, flying) {
      // only this stage's rooms: stale colliders must never leak into the next stage's build (spawn placement)
      if (RM.length) for (let i = 0; i < RM.length; i++) { const o = RM[i]; if (!o.solid || flying) continue; const dx = x - o.x, dy = y - o.y, rr = o.solid + (r || 0.3); if (dx * dx + dy * dy < rr * rr && z < o.f + 0.8) return true; }
      return _bk.apply(this, arguments);
    }; copy(_bk, blocked);
    return true;
  });
  // PENANCE timer on the HUD
  poll(() => {
    if (typeof drawHUD !== 'function') return false;
    const _h = drawHUD;
    drawHUD = function (ctx) {
      const r = _h.apply(this, arguments);
      try { if (P.m38pen > 0 && G.state === 'play' && inRun()) { const s = Math.ceil(P.m38pen); text(ctx, 'PENANCE +20%  ' + s + 's', W - 8, H - 82, s <= 5 && (G.t * 4 | 0) % 2 ? '#ffd0c0' : '#ff8070', 'right'); } } catch (e) { }
      return r;
    }; copy(_h, drawHUD);
    return true;
  });
  M.hooks = () => ({ foe: !!M.foeHooked, ao: !!M.aoHooked, stick: !!M.stickHooked });
})();
