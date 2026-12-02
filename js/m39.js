'use strict';
// ===== m39: balance tune for the m38 foes/rooms, THE CONVENT OF THORNS (new side floor + boss, stage 9),
// platform-top shimmer fix + a brightening palette/light pass, mid-stage pacing events for stages 8-10.
// Every feature has a kill switch; ?m39=0 turns the whole build off (m38 behaviour, bit-for-bit).
//   ?m39bal=0    m38 foe/room numbers exactly as m38 shipped them
//   ?m39floor=0  no Convent of Thorns (no entrance, no art registered); existing floor plans are never changed either way
//   ?m39hedge=0  the Thorn Abbess fights with the shared floor-boss moves only (no Hedge / Briar Crown)
//   ?m39cfx=0    m39b (t381u/t385u): QUALITY AUTO's low preset cuts weapon FX again (m28 pfx drew the slash/effect layer at tier 0,
//                far weapon/projectile glows were dropped, and the low flag never cleared). Default: only ambient bloom/halos/haze and
//                far non-weapon glows are cut; the flag clears after 10 s at 55+ fps.
//   ?m39bell=0   m39c (t389u "the censer whip still has 2 bells on the end of it"): with a special m20 sword + the censer (m27 combo
//                path) the head was drawn by m27's WFX.coil hook AND its drawCoil hook (m29's t318u one-head rule only covers the
//                plain censer). Now one head per frame: drawCoil's hang point, or the lash's moving head while the lash is out.
//                m39c also: a debug run (?stage=9) whose stage 9 was built before the Convent registered gets its entrance placed late;
//                debug-only ?stage=9&gofloor=s9c drops straight into the Convent (part of ?m39floor=0).
//   ?m39tell=0   the Abbess's marks use the plain M14 glow only (no extra rose disc / rim / thorn spike)
//   ?m39plat=0   platform tops sample as before (no grazing-angle shimmer filter)
//   ?m39pal=0    no brightening grade
//   ?m39pace=0   no mid-stage events on stages 8-10
//   ?m39sfx=0    the new sounds fall back to existing ones
//   ?m39fix=0    side floors keep m34's stale main-stage floor-art overrides (pre-existing bug: ~280 cells of the
//                stage's floor art scattered over every side floor, and their footstep sounds)
// Saves: nothing new is written by this file (floor clears / the feat use the existing floor + feat saves, additive keys).
(function () {
  const Q = location.search;
  const off = /[?&]m39=0(&|$)/.test(Q);
  const k = (n, d) => { const m = Q.match(new RegExp('[?&]m39' + n + '=([01])(&|$)')); return off ? false : m ? m[1] === '1' : d; };
  const M = window.M39 = { on: !off, k: { bal: k('bal', true), floor: k('floor', true), hedge: k('hedge', true), plat: k('plat', true), pal: k('pal', true), pace: k('pace', true), sfx: k('sfx', true), fix: k('fix', true), cfx: k('cfx', true), bell: k('bell', true) }, st: {}, err: [] };
  if (off) return;
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const inc = (n, v) => { M.st[n] = (M.st[n] || 0) + (v === undefined ? 1 : v); };
  const poll = (f, ms) => { let n = 0; const go = () => { let ok = false; try { ok = f(); } catch (e) { fail('poll', e); } if (!ok && n++ < 400) setTimeout(go, ms || 50); }; go(); };
  const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const stg = () => (typeof RUN !== 'undefined' && RUN.stage) | 0;
  const dP = (x, y) => Math.hypot(x - P.x, y - P.y);
  const SND = (n, v) => { try { SFX.play(n, v); } catch (e) { } };
  M.inc = inc; M.fail = fail;
  const solidAt = (x, y) => isSolid(cellAt(x, y));

  // ---------- 0) sounds (synthesised, same voice kit as m38) ----------
  const FALL = { m39thorn: 'stone', m39crown: 'toll', m39bloom: 'heavy', m39rustle: 'ghost', m39abbess: 'groan', m39herald: 'secret' };
  function synth(S, n, t, v) {
    switch (n) {
      case 'm39thorn': for (let i = 0; i < 9; i++) S.nz(t + i * 0.035, 0.05, 'bandpass', 1800 + i * 140, 900, 3, 0.16 * v, 0.002); S.osc(t, 0.5, 'sawtooth', 70, 52, 0.09 * v, 0.03); break;
      case 'm39bloom': S.nz(t, 0.22, 'lowpass', 2600, 240, 1, 0.5 * v, 0.001); for (let i = 0; i < 5; i++) S.nz(t + 0.02 + i * 0.025, 0.03, 'highpass', 2400, 3800, 2, 0.2 * v, 0.001); S.osc(t, 0.2, 'sine', 140, 55, 0.35 * v, 0.001); break;
      case 'm39crown': S.bell(t, 196, 2.6, 0.16 * v); S.bell(t + 0.05, 293.7, 2.2, 0.08 * v); for (const f of [392, 466.2, 587.3]) S.osc(t + 0.1, 1.6, 'sine', f, f * 0.995, 0.035 * v, 0.35); break;
      case 'm39rustle': S.nz(t, 0.9, 'bandpass', 900, 1500, 1.5, 0.12 * v, 0.25); S.nz(t + 0.3, 0.6, 'bandpass', 2400, 1800, 2, 0.06 * v, 0.2); break;
      case 'm39abbess': S.osc(t, 1.4, 'sawtooth', 98, 92, 0.07 * v, 0.2); S.osc(t, 1.4, 'sawtooth', 146.8, 139, 0.05 * v, 0.25); S.nz(t, 1.2, 'bandpass', 700, 500, 6, 0.08 * v, 0.2); S.bell(t + 0.9, 1175, 1.4, 0.05 * v); break;
      case 'm39herald': S.bell(t, 523.3, 1.4, 0.07 * v); S.bell(t + 0.22, 659.3, 1.4, 0.06 * v); S.bell(t + 0.44, 784, 1.8, 0.06 * v); S.nz(t, 0.5, 'bandpass', 600, 1400, 3, 0.06 * v, 0.1); break;
      default: return false;
    }
    return true;
  }
  poll(() => {
    if (typeof SFX === 'undefined' || typeof SFX.play !== 'function') return false;
    const _pl = SFX.play;
    SFX.play = function (name, vol = 1) {
      if (typeof name === 'string' && name.charCodeAt(0) === 109 && name.startsWith('m39')) {
        if (!M.k.sfx) return _pl.call(this, FALL[name] || 'swing', vol);
        if (!this.ctx || this.muted) return; if (this.cap) { this.cap.push([name, vol]); return; }
        const t = this.ctx.currentTime, lt = this.last[name] || -1; if (t - lt < 0.05) return; this.last[name] = t; this.pv = 1;
        try { if (synth(this, name, t, vol)) inc('snd'); } catch (e) { fail('snd', e); }
        return;
      }
      return _pl.apply(this, arguments);
    };
    for (const p in _pl) if (!(p in SFX.play)) try { SFX.play[p] = _pl[p]; } catch (e) { }
    return true;
  });

  // ---------- 1) BALANCE (from reports/m39 duel / threat / pack / ambush bots) ----------
  // Findings: the four m38 foes sit inside the reference band (skeleton / imp / acolyte) on time-to-kill and on damage per
  // second against a player who stands still, and an evading bot (rolls on the tells) took 0 from every one of them -> no
  // stat change. The reliquary ambush was the outlier: on stages 8-10 it raised 4 basic fodder (~35 dmg, ~10 s) for
  // 65-75 shards + mana + a 35% relic. m39: one more riser on stage 5 (4 like stages 6+), and from stage 6 one riser is
  // a stage-appropriate m38 foe (Chain Wraith 6-7, Sister of Thorns 8-10). Same spawn rules as m38 (line of sight,
  // spacing, rise). Reward unchanged.
  const ambExtra = s => (s === 5 ? 1 : 0);
  const ambElite = s => s >= 8 ? 'm38maiden' : s >= 6 ? 'm38wraith' : null;
  function tickBal() {
    if (!M.k.bal || !window.M38 || !Array.isArray(M38.rooms)) return;
    for (const o of M38.rooms) {
      if (o.kind !== 'reliq' || o.st !== 'ambush' || o.m39 || !Array.isArray(o.spawn) || !o.spawn.length) continue;
      o.m39 = 1; const s = stg(), B = o.box, fz0 = o.f; let added = 0;
      const el = ambElite(s);
      if (el && EDEF[el] && Engine.tex[EDEF[el].spr] && Engine.tex[EDEF[el].spr].w > 1) {   // promote one riser (the last one) in place
        const q = o.spawn[o.spawn.length - 1];
        if (q && q.alive) { const e = makeEnemy(el, q.x, q.y, { rise: true }); e.d.speed *= ((RUN.cfg && RUN.cfg.spd) || 1); e.awake = true; e.summoned = true; e.m38amb = 1; e.m39amb = 1;
          q.alive = false; q.dead = true; q.deathType = 'gone'; q.hidden = true; const gi = G.enemies.indexOf(q); if (gi >= 0) G.enemies.splice(gi, 1); G.enemies.push(e); o.spawn[o.spawn.length - 1] = e; inc('ambElite'); }
      }
      const types = o.spawn.map(e => e.type).filter(t => !/^m38/.test(t)); const want = ambExtra(s);
      for (let t = 0; t < 70 && added < want; t++) {
        const x = B.x0 + 0.5 + Math.random() * (B.x1 - B.x0), y = B.y0 + 0.5 + Math.random() * (B.y1 - B.y0);
        if (solidAt(x, y) || Math.hypot(x - P.x, y - P.y) < 1.8 || Math.abs(floorAt(x, y) - fz0) > 0.6) continue;
        if ((typeof blocked === 'function' && blocked(x, y, fz0 + 0.1, 0.35, 0.5)) || o.spawn.some(q => Math.hypot(q.x - x, q.y - y) < 0.9) || !losTo(o.x, o.y, x, y)) continue;
        const ty = types[added % Math.max(1, types.length)] || 'skeleton'; if (!EDEF[ty]) continue;
        const e = makeEnemy(ty, x, y, { rise: true }); e.d.speed *= ((RUN.cfg && RUN.cfg.spd) || 1); e.awake = true; e.summoned = true; e.m38amb = 1; e.m39amb = 1; G.enemies.push(e); o.spawn.push(e); dust(x, y, floorAt(x, y), 10); added++;
      }
      inc('ambAdd', added);
    }
  }

  // ---------- 2) THE CONVENT OF THORNS + THE THORN ABBESS ----------
  const FID = 's9c', BOSS = 'm20thornabbess';
  function regFloor() {
    if (!M.k.floor || !window.M20 || !M20.FL || !M20.FL.register || !M20.FL.addBoss) return true;
    const FL = M20.FL;
    if (!(Engine.tex.t_m39wall && Engine.tex.t_m39wall.w > 1)) return false;   // wait for the art
    if (FL.defs[FID]) return true;
    FL.pal.thorns = { w: ['t_m39wall', 't_m39wall2', 't_m39briar', 't_m39pillar', ['t_m39wall', 't_m39rose', 0.3, 2.9], 't_m39wall2', 't_m39crack', 't_gate', 't_sarc', 't_m39pillar', ['t_m39wall', 't_statue', 0, 2.9], 't_m39wall2', 't_m39false'],
      f: ['f_m39flag', 'f_m39petal', 'f_m39root', 'f_blood', 'f_rubble', (Engine.tex.f_m39dais && Engine.tex.f_m39dais.w > 1) ? 'f_m39dais' : 'f_marble', 'f_plank', 'f_void'], c: ['c_m39vault', 'c_crypt'] };
    const sis = EDEF.m38maiden ? 'm38maiden' : 'acolyte';
    FL.addBoss(BOSS, { spr: 's_m39abbess', h: 3.0, hp: 900, speed: 1.3, range: 2.9, windup: 0.8, strike: 0.25, recover: 0.85, dmg: 18, mat: 'flesh', kbRes: 0.04, col: '#ff6070', c: [230, 70, 90],
      name: 'the Thorn Abbess', title: 'THE THORN ABBESS', sub: 'She grew the convent a hedge so no one would leave. No one did.', p2: 'The briars answer the bell.', death: '"...let the... roses... have me..."',
      moves: p2 => [['swing', 2.9, { wide: true }], ['volley', 11, { n: p2 ? 5 : 3, sp: 8.5, dmg: 12, tint: [220, 70, 90] }], ['lane', 10, { fan: p2 ? 3 : 2, n: 7, col: [220, 60, 80], dmg: 15 }], ['ring', 3.4, { r: 3.4, delay: true }], p2 && ['summon', 30, { t: sis, n: 1, cap: 1 }]] });
    const pool = () => [['acolyte', 1.4], ['skeleton', 1.2], ['m38maiden', 1.5], ['m38bellringer', 1.0], ['m38wraith', 0.9], ['ghost', 0.8]].filter(p => typeof EDEF !== 'undefined' && EDEF[p[0]]);
    const d = { stage: 9, which: 'down', name: 'THE CONVENT OF THORNS', sub: 'Beneath the Cathedral of Bones', tpl: 'tallhall', pal: 'thorns', n: 18, opts: { amb: [0.44, 0.36, 0.38], lc: [1.0, 0.55, 0.6] },
      boss: BOSS, toughName: 'Thorn Abbess', shards: 85, snames: ['The Novice Cells', 'The Rose Garth'], avail: () => false, m39: 1 };
    Object.defineProperty(d, 'pool', { get: pool, enumerable: true, configurable: true });
    FL.register(FID, d);   // registered last: every existing entrance keeps its position; avail() false keeps it out of FL.plan's draw
    // open it on every run that reaches stage 9 (outside the plan's RNG, so the other floors per seed never change)
    const openIt = F => { try { if (M.k.floor && F && Array.isArray(F.open) && !F.open.includes(FID) && !(F.done || []).includes(FID)) F.open.push(FID); } catch (e) { fail('open', e); } return F; };
    const _plan = FL.plan; FL.plan = function () { return openIt(_plan.apply(this, arguments)); };
    const _pe = FL.placeEntrances; FL.placeEntrances = function () { if (typeof RUN !== 'undefined' && RUN.floors) openIt(RUN.floors); return _pe.apply(this, arguments); };
    try { if (M20.BOSSES && !M20.BOSSES.some(b => b[0] === BOSS)) M20.BOSSES.push([BOSS, 'THE THORN ABBESS', 9, 'She kept the novices in with a hedge of iron briars. I cut my way in. They walked out.']); } catch (e) { fail('ledger', e); }
    try { if (window.ACH && !ACH.list.some(a => a.id === 'm20_thornabbess')) ACH.list.push({ id: 'm20_thornabbess', n: 'PRUNED', d: 'Fell the Thorn Abbess in the Convent of Thorns.' }); } catch (e) { fail('feat', e); }
    inc('floorReg');
    // m39c: the debug link (?stage=9) can build stage 9 before the Convent art loads -> its entrance was never placed. Re-place once.
    try { if (typeof RUN !== 'undefined' && RUN.on && RUN.stage === 9 && !FL.cur && RUN.floors && !(FL.ents || []).some(e => e.id === FID) && LEVEL && LEVEL.kind !== 'hub') { FL.placeEntrances(); inc('lateEnt'); } } catch (e) { fail('lateEnt', e); }
    // m39c debug-only: ?stage=9&gofloor=s9c drops straight into the Convent (nothing happens without both params)
    if (window.DEBUGRUN && DEBUGRUN.stage === 9 && /[?&]gofloor=s9c(&|$)/.test(Q)) poll(() => {
      if (typeof RUN === 'undefined' || !RUN.on || RUN.stage !== 9 || typeof G === 'undefined' || G.state !== 'play') return false;
      if (FL.cur) return true;
      if (!(FL.ents || []).some(e => e.id === FID)) { openIt(RUN.floors); FL.placeEntrances(); }
      const e = (FL.ents || []).find(x => x.id === FID); if (e) e.state = 'open';
      if (FL.enter(FID)) { inc('gofloor'); return true; } return false;
    }, 200);
    return true;
  }
  poll(regFloor, 100);

  // the Abbess's own moves (on top of the shared floor-boss set): THE HEDGE (rows of briars march out from her, one gap
  // per row that steps sideways - walk the gap or roll) and, in phase 2, THE BRIAR CROWN (a ring closes round you with
  // one open side, then the centre blooms). Long tells, one at a time, never while another of her attacks is winding up.
  const free = (x, y) => { const c = cellAt(x, y); return c >= 0 && !isSolid(c) && Math.abs(floorAt(x, y) - P.z) < 0.8; };
  const mark = o => { if (window.M14 && M14.marks) M14.marks.push(Object.assign({ t: 0, delay: 1, r: 0.6, dmg: 14, col: [230, 70, 90], k: 'pillar', m39: 1 }, o)); };
  function hedge(e) {
    const a = Math.atan2(P.y - e.y, P.x - e.x), px = -Math.sin(a), py = Math.cos(a); let g = (Math.random() * 5) | 0; let n = 0;
    for (let row = 1; row <= 5; row++) {
      g = cl(g + (Math.random() < 0.5 ? -1 : 1), 0, 5);
      for (let c = 0; c < 7; c++) {
        if (c === g || c === g + 1) continue;
        const off = (c - 3) * 0.95, x = e.x + Math.cos(a) * row * 1.25 + px * off, y = e.y + Math.sin(a) * row * 1.25 + py * off;
        if (!free(x, y)) continue; mark({ x, y, delay: 1.05 + row * 0.3, r: 0.55, dmg: 14, src: e }); n++;
      }
    }
    SND('m39thorn', 1); dmgNum(e.x, e.y, e.z + e.d.h + 0.3, 'THE HEDGE', '#ff8090'); inc('hedge'); return n;
  }
  function crown(e) {
    const gap = Math.random() * TAU, R = 2.3, cx = P.x, cy = P.y; let n = 0;
    for (let i = 0; i < 12; i++) { const ang = i / 12 * TAU; let dg = Math.abs(((ang - gap + Math.PI * 3) % TAU) - Math.PI); if (dg < 0.62) continue; const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R; if (!free(x, y)) continue; mark({ x, y, delay: 1.1, r: 0.6, dmg: 12, src: e }); n++; }
    mark({ x: cx, y: cy, delay: 1.85, r: 1.25, dmg: 16, src: e, col: [255, 90, 110] });
    SND('m39crown', 1); dmgNum(cx, cy, P.z + 1.6, 'THE BRIAR CROWN', '#ff8090'); inc('crown'); return n + 1;
  }
  function tickAbbess(dt) {
    if (!M.k.hedge || !window.M20 || !M20.FL) return; const e = M20.FL.boss;
    if (!e || e.type !== BOSS || !e.alive || !e.awake || e.m20inv || G.state !== 'play') return;
    if (e.m39h === undefined) { e.m39h = 6; e.m39n = 0; SND('m39abbess', 0.9); }
    if (e.m20a || e.state === 'stagger' || (e.stagger || 0) > 0) return;
    e.m39h -= dt; if (e.m39h > 0) return; const d = dP(e.x, e.y); if (d > 11) { e.m39h = 1; return; }
    if (M14.marks.some(m => m.m39 && m.t < m.delay)) { e.m39h = 0.5; return; }
    e.m39n++; if (e.phase2 && e.m39n % 2 === 0) crown(e); else hedge(e);
    e.m39h = e.phase2 ? 9.5 : 12.5; e.m20cd = Math.max(e.m20cd || 0, 1.6);   // she does not stack a shared move on top of it
  }
  M._t = { hedge, crown, regFloor };
  // the Abbess's marks read as clearly as the gold ones the older bosses use: a pale-rose disc that fills in toward the strike,
  // a bright rim in the last 0.35 s, and a thorn spike. Purely visual (hit radius, damage, timing untouched); ?m39tell=0 turns it off
  M.k.tell = M.k.hedge && k('tell', true);
  poll(() => {
    if (typeof collectSprites !== 'function' || !window.M14) return false;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try { if (M._keepFar) M._keepFar(S); } catch (e) { fail('keep', e); }
      try {
        if (!M.k.tell || !S || !S.push || (G.state !== 'play' && G.state !== 'pause') || !M14.marks) return S;
        const gl = (x, y, z, w, h, al, c) => S.push({ tex: 'glow_w', x, y, z, w, h, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
        for (const m of M14.marks) {
          if (!m.m39 || m.t >= m.delay) continue;
          const k = Math.max(0, Math.min(1, m.t / m.delay)), fz = floorAt(m.x, m.y) - 0.06, late = m.delay - m.t < 0.35;
          gl(m.x, m.y, fz, m.r * 1.7, 0.45, 0.4 + 0.35 * k, [255, 170, 205]);
          if (late) gl(m.x, m.y, fz + 0.02, m.r * 1.9, 0.5, 0.85, [255, 235, 245]);
          if (k > 0.55) gl(m.x, m.y, fz + 0.6, 0.3, 1.4 * (k - 0.55) / 0.45, 0.45, [255, 150, 190]);
        }
      } catch (e) { fail('tell', e); }
      return S;
    };
    for (const p in _cs) if (!(p in collectSprites)) try { collectSprites[p] = _cs[p]; } catch (e) { }   // keep earlier hooks' markers (m21i's _m21i)
    return true;
  });

  // ---------- 1b) fix: m34's per-cell floor art belongs to the main stage map only ----------
  // M34V.f is sized for the stage it was built on; side floors (FL.enter) swap the map in place but never cleared it,
  // so cells of the stage's floor art showed through at the same indices. Stash it while the map size differs, put it back on return.
  let m34stash = null;
  function fix34() {
    if (!M.k.fix || typeof M34V === 'undefined' || !M34V) return;
    const N = (typeof MW !== 'undefined' ? MW * MH : 0) | 0;
    if (M34V.f && M34V.f.length !== N) { m34stash = M34V.f; M34V.f = null; inc('fix34'); }
    else if (M34V.f) m34stash = null;
    else if (m34stash && m34stash.length === N && !(window.M20 && M20.FL && M20.FL.cur)) { M34V.f = m34stash; m34stash = null; inc('fix34back'); }
  }
  poll(() => {
    if (!window.M20 || !M20.FL || !M20.FL.enter) return false;
    const FL = M20.FL, _en = FL.enter;
    FL.enter = function () { const r = _en.apply(this, arguments); try { fix34(); } catch (e) { fail('fix34', e); } return r; };
    return true;
  });

  // ---------- 3a) platform tops: footprint mip at grazing angles ----------
  // A raised top seen from just above it (eye - top < 0.5) is sampled with a texel footprint of ~64*d^2/((eye-f)*EP) per row:
  // the m21b floor mip picks by distance only, so busy tops (the arena mosaic) alias into colour noise. Engine passes eye-f
  // for those spans only (ground floors take the unchanged m21b path); we choose the level from the real footprint, with
  // three deeper box mips (8x8, 4x4, 2x2). Same texture, same tint, same light - just the right average.
  function boxMip(d, w, h, k) {
    const s = (w / k) | 0, t = (h / k) | 0, o = new Uint32Array(s * t), n = k * k;
    for (let y = 0; y < t; y++) for (let x = 0; x < s; x++) {
      let r = 0, g = 0, b = 0; const a0 = d[(y * k) * w + x * k] >>> 24;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const p = d[(y * k + j) * w + x * k + i]; r += p & 255; g += (p >>> 8) & 255; b += (p >>> 16) & 255; }
      o[y * s + x] = ((a0 << 24) | (((b / n) | 0) << 16) | (((g / n) | 0) << 8) | ((r / n) | 0)) >>> 0;
    }
    return { w: s, h: t, d: o };
  }
  function mips(ft) {
    if (ft._m39m) return ft._m39m; const w = ft.w || 64, h = ft.h || 64; if (!ft.d || ft.d.length < w * h || w !== 64) return (ft._m39m = null);
    return (ft._m39m = [null, boxMip(ft.d, w, h, 2), boxMip(ft.d, w, h, 4), boxMip(ft.d, w, h, 8), boxMip(ft.d, w, h, 16), boxMip(ft.d, w, h, 32)]);
  }
  M.platLod = (dist, ef) => { const F = dist * dist / Math.max(0.04, ef), T1 = 1.15 * 1.15 / 0.62; if (F < T1 * 0.5) return 0; return Math.min(5, 1 + Math.max(0, Math.floor(Math.log2(F / T1) * 0.75))); };
  if (M.k.plat) poll(() => {
    if (!window.M21B || typeof M21B.floorPix !== 'function') return false;
    const _fp = M21B.floorPix;
    M21B.floorPix = function (ft, fx, fy, dist, ef) {
      if (ef === undefined || !M.k.plat) return _fp.apply(this, arguments);
      try {
        const L = M.platLod(dist, ef); if (!L) return null; const m = mips(ft); if (!m) return _fp.call(this, ft, fx, fy, dist);
        const mp = m[L], s = mp.w; let x = (fx * s) | 0, y = (fy * s) | 0; if (x >= s) x = s - 1; if (y >= s) y = s - 1; return mp.d[y * s + x];
      } catch (e) { fail('plat', e); M.platOK = false; return null; }
    };
    M.platOK = true; return true;
  });

  // ---------- 3b) PALETTE: give back the light m38's grade took (it eased hot reds / clipped highlights and dimmed 6-10%) ----------
  // A luma-only midtone lift folded into the same LUT (free per frame): shadows and mids up, highlights held, hue and
  // m38's saturation easing kept. Applied to whichever LUT is live (m38's or the base one), cached per LUT.
  const LIFT = { g: 0.92 }; M.LIFT = LIFT;
  const lifted = new WeakMap(), liftedSet = new WeakSet();
  function liftLUT(L) {
    const O = new Uint32Array(L.length), g = LIFT.g, F = new Float32Array(256);
    for (let l = 1; l < 256; l++) { let t = 255 * Math.pow(l / 255, g); if (l > 200) t = l + (t - l) * Math.max(0, 236 - l) / 36; F[l] = l >= 236 ? 1 : t / l; }
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; let r = p & 255, gg = (p >> 8) & 255, b = (p >> 16) & 255; const l = (0.299 * r + 0.587 * gg + 0.114 * b) | 0;
      if (l > 0 && l < 236) { const f = F[l]; r *= f; gg *= f; b *= f; const mx = r > gg ? (r > b ? r : b) : (gg > b ? gg : b); if (mx > 255) { const sc = 255 / mx; r *= sc; gg *= sc; b *= sc; } }
      O[i] = (p & 0xff000000) | ((b | 0) << 16) | ((gg | 0) << 8) | (r | 0);
    }
    liftedSet.add(O); return O;
  }
  function tickPal(build) {   // build=true only from the buildLUT wrapper: never lift an unknown LUT from the timer (no compounding)
    if (!M.k.pal || typeof FX === 'undefined' || !FX.lut || liftedSet.has(FX.lut)) return;
    const base = FX.lut; let o = lifted.get(base);
    if (!o) { if (!build) return; const t0 = performance.now(); o = liftLUT(base); lifted.set(base, o); M.liftMs = +(performance.now() - t0).toFixed(1); inc('lift'); }
    FX.lut = o;
  }
  M.tickPal = tickPal;
  if (M.k.pal) poll(() => {
    if (typeof buildLUT !== 'function' || !window.M38 || (M38.k.pal && !M38.lutHooked && false)) return false;
    const _bl = buildLUT; buildLUT = function () { const r = _bl.apply(this, arguments); try { tickPal(true); } catch (e) { fail('lut', e); } return r; };
    for (const p in _bl) if (!(p in buildLUT)) try { buildLUT[p] = _bl[p]; } catch (e) { }
    tickPal(true); return true;
  });
  if (M.k.pal) setInterval(() => { try { tickPal(); } catch (e) { fail('pal', e); } }, 100);

  // ---------- 4) PACING: one mid-stage event on stages 8-10 (stage length untouched: no map, room or count change) ----------
  // Halfway along the walk from the start to the boss arena, the first time you step into that room with no fight on:
  // a 2 s warning (toast + sound), then a themed wave rises at the room's far side, away from you. Clear it for a cache.
  // Risers are 'summoned' (not in the kill count), stage-scaled like every foe, capped, and never during a boss or a fight.
  const PACE = {
    8: { t1: 'THE KENNELS ARE LOOSED', t2: 'Something is coming up the hall...', col: '#ff9050', w: [['hellhound', 2], ['imp', 1], ['m38hurler', 1]] },
    9: { t1: 'THE CHOIR RISES', t2: 'The dead sing in the nave...', col: '#ff8090', w: [['acolyte', 2], ['m38bellringer', 1], ['skeleton', 1]] },
    10: { t1: 'THE THRONE SENDS ITS GUARD', t2: 'Steel in the dark ahead...', col: '#b0a0ff', w: [['royalguard', 1], ['skeleton', 2], ['m38wraith', 1]] },
  };
  M.PACE = PACE;
  let pace = null;   // per-stage state
  function bfs(sx, sy) {
    const N = MW * MH, D = new Int32Array(N).fill(-1), q = new Int32Array(N); let h = 0, t = 0; const s0 = (sy | 0) * MW + (sx | 0); if (s0 < 0 || s0 >= N || SOLID[s0]) return D;
    D[s0] = 0; q[t++] = s0;
    while (h < t) { const c = q[h++], x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const n = ny * MW + nx; if (D[n] >= 0 || SOLID[n] === 1) continue; D[n] = D[c] + 1; q[t++] = n; } }
    return D;
  }
  function planPace() {
    const s = stg(), def = PACE[s]; pace = { s, key: (RUN.seed | 0) + ':' + s, room: null, st: 'none' };
    if (!M.k.pace || !def || !LEVEL || !LEVEL.rooms || !LEVEL.start || !LEVEL.arena || (window.M20 && M20.FL && M20.FL.cur)) { pace.why = { pre: [!!def, !!LEVEL.rooms, !!LEVEL.start, !!LEVEL.arena] }; return; }
    // progress = walking distance from the start, against the farthest reachable path room (the boss gate itself is shut)
    const D = bfs(LEVEL.start.x, LEVEL.start.y); const ctr = r => (((r.y0 + r.y1) / 2) | 0) * MW + (((r.x0 + r.x1) / 2) | 0);
    let dA = 0; for (const r of LEVEL.rooms) if (r.kind === 'path') { const d = D[ctr(r)]; if (d > dA) dA = d; }
    if (!(dA > 10)) { pace.why = { dA }; return; }
    const busy = r => (window.M38 && (M38.rooms || []).some(o => o.room === r.id)) || (LEVEL.eliteRoom && LEVEL.eliteRoom.box && r.x0 <= LEVEL.eliteRoom.box[2] && r.x1 >= LEVEL.eliteRoom.box[0] && r.y0 <= LEVEL.eliteRoom.box[3] && r.y1 >= LEVEL.eliteRoom.box[1]);
    // keep the wave clear of the elite hall: a room within 7 tiles of it would wake the elite into the same fight
    const EB = LEVEL.eliteRoom && LEVEL.eliteRoom.box;
    const nearElite = r => !!EB && Math.max(EB[0] - r.x1, r.x0 - EB[2], 0) < 7 && Math.max(EB[1] - r.y1, r.y0 - EB[3], 0) < 7;
    let best = null;
    for (let pass = 0; pass < 2 && !best; pass++) for (const r of LEVEL.rooms) {
      if (r.kind !== 'path' || r.style === 'start' || (r.x1 - r.x0) < 3 || (r.y1 - r.y0) < 3 || busy(r)) continue;
      if (pass === 0 && nearElite(r)) continue;
      const d = D[ctr(r)]; if (d <= 0) continue;
      const sc = Math.abs(d / dA - 0.5); if (sc < 0.3 && (!best || sc < best.sc)) best = { r, sc, d, pass };
    }
    pace.why = { dA, nr: LEVEL.rooms.length, cand: LEVEL.rooms.filter(r => r.kind === 'path').length };
    if (best) { pace.room = best.r; pace.st = 'armed'; pace.frac = +(best.d / dA).toFixed(2); pace.pass = best.pass; inc('pacePlan'); }
  }
  M.planPace = planPace; M.pace = () => pace;
  const inRoom = (r, x, y) => x >= r.x0 && x < r.x1 + 1 && y >= r.y0 && y < r.y1 + 1;
  function tickPace(dt) {
    if (!M.k.pace || typeof RUN === 'undefined' || !RUN.on || RUN.hub || !LEVEL || LEVEL.kind === 'hub') return;
    if (window.M20 && M20.FL && M20.FL.cur) return;
    const s = stg(); if (!PACE[s]) { pace = null; return; }
    if (!pace || pace.key !== (RUN.seed | 0) + ':' + s || pace.lv !== LEVEL) { planPace(); pace.lv = LEVEL; }
    if (pace.st === 'armed') {
      const r = pace.room; if (!inRoom(r, P.x, P.y)) return;
      if (G.boss && G.boss.alive && G.boss.awake) return;
      if (G.enemies.some(e => e.alive && e.awake && !e.hidden && dP(e.x, e.y) < 9)) return;   // only into a calm room
      const def = PACE[s]; pace.st = 'warn'; pace.t = 2.0; toast(def.t1, def.t2, def.col, 2.4); SND('m39herald', 1); G.shake += 1.5; inc('paceWarn');
    } else if (pace.st === 'warn') {
      if ((pace.t -= dt) > 0) return; pace.st = 'fight'; spawnWave();
    } else if (pace.st === 'fight') {
      if (pace.wave.every(e => !e.alive)) { pace.st = 'done'; payWave(); }
    }
  }
  function spawnWave() {
    const s = stg(), def = PACE[s], r = pace.room, fz0 = floorAt(P.x, P.y); pace.wave = [];
    const list = []; for (const [t, n] of def.w) for (let i = 0; i < n; i++) if (EDEF[t] && (!/^m38/.test(t) || (Engine.tex[EDEF[t].spr] && Engine.tex[EDEF[t].spr].w > 1))) list.push(t);
    // the room and 3 tiles around it (doorways, the next corridor), same floor level, in sight of you, 2.6+ tiles away
    const cells = [];
    for (let y = r.y0 - 3; y <= r.y1 + 3; y++) for (let x = r.x0 - 3; x <= r.x1 + 3; x++) { const cx = x + 0.5, cy = y + 0.5, d = dP(cx, cy); if (d < 2.6 || d > 9 || solidAt(cx, cy) || Math.abs(floorAt(cx, cy) - fz0) > 0.6 || !losTo(P.x, P.y, cx, cy)) continue; cells.push([cx, cy, d]); }
    cells.sort((a, b) => b[2] - a[2]); if (cells.length > 6) cells.splice(Math.max(6, cells.length >> 1));   // the far half
    for (const t of list) {
      const c = cells.find(c => !pace.wave.some(e => Math.hypot(e.x - c[0], e.y - c[1]) < 1.1) && !(typeof blocked === 'function' && blocked(c[0], c[1], fz0 + 0.1, 0.35, 0.5))); if (!c) break;
      if (G.enemies.length >= 160 && G.enemies.filter(e => e.alive).length >= 140) break;
      const e = makeEnemy(t, c[0], c[1], { rise: t === 'skeleton' }); e.d.speed *= ((RUN.cfg && RUN.cfg.spd) || 1); e.awake = true; e.summoned = true; e.m39pace = 1; G.enemies.push(e); pace.wave.push(e); dust(c[0], c[1], floorAt(c[0], c[1]), 10);
    }
    SND('m39bloom', 0.8); inc('paceWave', pace.wave.length); if (!pace.wave.length) pace.st = 'done';
  }
  function payWave() {
    const s = stg(); let x = P.x, y = P.y; const last = pace.wave[pace.wave.length - 1]; if (last) { x = last.x; y = last.y; }
    try { const p1 = Object.assign(mkPickup('shards', x, y), { drop: true, amt: 20 + 4 * s }); G.pickups.push(p1); const p2 = Object.assign(mkPickup('vial', x + 0.5, y), { drop: true }); G.pickups.push(p2); } catch (e) { fail('payWave', e); }
    toast('THE HALL FALLS QUIET', 'They left a tithe behind.', PACE[s].col, 2.2); SND('m38open', 0.8); inc('pacePay');
  }

  // ---------- 5) m39b weapon FX under QUALITY AUTO's low preset (t381u "classic seemed to turn the weapon effects off", t385u "dont lose any quality") ----------
  const CF = M.cfx = { n: { pfx: 0, keep: 0, clear: 0, partial: 0, trip: 0 }, okT: 0, snap: null, lastClear: -1e9, stop: false };
  // 5a) m28 pfx ran drawSlashes with GFX.q = 0, which also starved every weapon-FX layer in the chain (m9b/m10b/m11a/m22c/m22w
  //     read GFX.q). Keep the tier; cut only the ambient gfx.js branch (wide bloom, prop light halos, haze, prop embers) - the one
  //     reader of LEVEL.props inside drawSlashes - by hiding LEVEL.props for that call.
  //     m28 hooks from a setInterval, so it can land outside this wrapper (load-timing race seen in HD): rather than toggling its
  //     switch per call, its pfx switch is taken over for the session and the cut is done here, wherever the layers end up.
  poll(() => {
    if (!M.k.cfx) return true; if (typeof drawSlashes !== 'function' || !window.M28 || !M28.k) return false;
    CF.pfx = !!M28.k.pfx; M28.k.pfx = false;
    const _ds = drawSlashes;
    // m20l skipBloom stops refreshing FX.bloom, but m10b still ran its per-pixel lens-streak pass on the stale buffer (a frozen
    // streak + ~2.5 ms at HD 2X): hide FX.bloom for the call too, so the bloom-derived lens pass goes with the bloom.
    drawSlashes = function () {
      let cut = false, sb = false; try { cut = CF.pfx && M.k.cfx && M28.low() && G.state === 'play' && LEVEL && LEVEL.props; sb = M.k.cfx && G.state === 'play' && window.M20L && M20L.skipBloom && typeof FX !== 'undefined' && FX.bloom; } catch (e) { cut = sb = false; }
      if (!cut && !sb) return _ds.apply(this, arguments);
      const pr = cut ? LEVEL.props : null, fb = sb ? FX.bloom : null;
      if (cut) { LEVEL.props = null; CF.n.pfx++; } if (sb) { FX.bloom = null; CF.n.sb = (CF.n.sb || 0) + 1; }
      try { return _ds.apply(this, arguments); } finally { if (cut) LEVEL.props = pr; if (sb) FX.bloom = fb; }
    };
    for (const p in _ds) if (!(p in drawSlashes)) try { drawSlashes[p] = _ds[p]; } catch (e) { }
    return true;
  });
  // 5b) m28 pglow drops additive sprites > 6 tiles away unless .keep: mark the ones at a projectile or a live weapon effect (M11.FX)
  function keepFar(S) {
    if (!M.k.cfx || !S || !window.M28 || !M28.k || !M28.k.pglow || !M28.low()) return;
    const src = []; for (const q of G.projectiles) if (q && q.x != null) src.push(q);
    if (window.M11 && M11.FX) for (const f of M11.FX) if (f && f.x != null) src.push(f);
    if (!src.length) return; const px = P.x, py = P.y;
    for (const v of S) {
      if (!v || !v.add || v.keep) continue; const dx = v.x - px, dy = v.y - py; if (dx * dx + dy * dy <= 36) continue;
      for (const q of src) { const ax = v.x - q.x, ay = v.y - q.y; if (ax * ax + ay * ay < 1.44) { v.keep = true; CF.n.keep++; break; } }
    }
  }
  M._keepFar = keepFar;
  // 5c) the low preset is sticky for the session; clear it after 10 s back at 55+ fps (never on an explicit QUALITY LOW).
  //     If the preset had pushed an HD player to Classic, only its own flags clear (level stays) so HD does not flip back and forth;
  //     a re-trip within 60 s of a clear stops clearing for the session.
  poll(() => {
    if (!M.k.cfx) return true; if (!window.M27 || typeof M27.lowPreset !== 'function') return false;
    const _lp = M27.lowPreset;
    M27.lowPreset = function () {
      const was = !!M27.low;
      const snap = { zp: window.M21ZP ? (M21ZP.level | 0) : null, l: window.M20L ? (M20L.level | 0) : 0, fh: !!M27._forceHalf };
      const r = _lp.apply(this, arguments);
      if (!was && M27.low) { CF.snap = snap; CF.n.trip++; CF.okT = 0; if (performance.now() - CF.lastClear < 60000) CF.stop = true; }
      return r;
    };
    return true;
  });
  function tickCfx(dt) {
    if (!M.k.cfx || CF.stop || !window.M27 || !M27.low || !M27.n || !M27.n.qlow || !window.M28) return;
    const S = window.OPT && OPT.S; if (S && S.m20lqual === 'low') return;
    if ((M28.fps || 0) >= 55) CF.okT += dt; else CF.okT = 0;
    if (CF.okT < 10) return;
    const sn = CF.snap || { zp: 0, l: 0, fh: false }, hdWanted = !(S && S.hd === false), dropped = hdWanted && typeof RK !== 'undefined' && RK === 1;
    M27.low = false; M27.n.qlow = 0; M27._forceHalf = sn.fh;
    if (!dropped) {
      if (window.M21ZP && sn.zp != null) M21ZP.level = Math.min(M21ZP.level | 0, sn.zp);
      if (window.M20L) { M20L.level = Math.min(M20L.level | 0, sn.l); if (M20L.apply) M20L.apply(); }
      CF.n.clear++;
    } else CF.n.partial++;
    CF.okT = 0; CF.lastClear = performance.now(); inc('cfxClear');
  }

  // ---------- 6) m39c one censer head on the m27 combo path (t389u) ----------
  if (M.k.bell) poll(() => {
    if (typeof drawCoil !== 'function' || !window.WFX || typeof WFX.coil !== 'function' || typeof WFX.lash !== 'function' || !window.M27 || !M27.cHooked || typeof M27.combo !== 'function') return false;
    const B = M.bell = { fid: 0, lashF: -1, inDC: 0 };
    const cp = (a, b) => { for (const x of Object.keys(a)) if (!(x in b)) b[x] = a[x]; };
    { const _dvm = drawViewModel; drawViewModel = function () { B.fid++; return _dvm.apply(this, arguments); }; cp(_dvm, drawViewModel); }
    if (typeof drawVMHD === 'function') { const _hd = drawVMHD; drawVMHD = function () { B.fid++; return _hd.apply(this, arguments); }; cp(_hd, drawVMHD); }
    { const _l = WFX.lash; WFX.lash = function (ctx, pts) { if (M27._cd && pts && pts.length) B.lashF = B.fid; return _l.apply(this, arguments); }; cp(_l, WFX.lash); }
    { const _c = WFX.coil; WFX.coil = function () { if (!B.inDC || !M27._cd) return _c.apply(this, arguments);
        M27._cd = false; inc('bellCoil'); try { return _c.apply(this, arguments); } finally { M27._cd = true; } }; cp(_c, WFX.coil); }
    const _dc = drawCoil;
    drawCoil = function () {
      if (!M27._cd) return _dc.apply(this, arguments);
      let lashOut = B.lashF === B.fid; try { lashOut = lashOut || !!(typeof P !== 'undefined' && P && P.whip); } catch (e) { }
      if (lashOut) { M27._cd = false; inc('bellLash'); try { return _dc.apply(this, arguments); } finally { M27._cd = true; } }
      B.inDC++; try { return _dc.apply(this, arguments); } finally { B.inDC--; }
    };
    cp(_dc, drawCoil);
    inc('bellHooked'); return true;
  }, 100);

  // ---------- frame hook ----------
  let lastT = 0;
  const TICKS = [fix34, tickAbbess, tickBal, tickPace, tickCfx];
  M.addTick = f => TICKS.push(f);
  poll(() => {
    if (typeof updatePlayer !== 'function') return false;
    const _u = updatePlayer;
    updatePlayer = function (dt) {
      const r = _u.apply(this, arguments);
      try { if (typeof G !== 'undefined' && G.state === 'play' && !G.paused) for (const f of TICKS) f(dt || 0.016); } catch (e) { fail('tick', e); }
      return r;
    };
    for (const p in _u) if (!(p in updatePlayer)) try { updatePlayer[p] = _u[p]; } catch (e) { }
    return true;
  });
})();
