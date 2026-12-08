// ===== m32: "DO IT ALL BUDDY BOOST THAT SCORE" (Nov 30 08:47 ET) =====
// Kill switches: ?m32=0 (all) and one per feature:
//   ?m32events=0  ROOM EVENTS: 1-2 chambers per stage (stages 2-10) hold their own foes back. Step in and the event fires
//                 (BLOOD RITE / THE DEAD RISE / AMBUSH): the same foes come at you in two waves, then a shard + mana reward.
//                 Zero-sum: no extra foes; if you skip the room they return to their posts when the boss wakes.
//   ?m32mix=0     ENEMY MIXES: ~1 in 6 ordinary foes per stage is swapped for an HP-matched foe from elsewhere in the castle
//                 (ladder-floor ghouls, wights, arbalests... and previews of the next stage). Same count, same HP budget.
//   ?m32sting=0   MINI-BOSS STINGS: a short synthesized stinger (unique motif per mini-boss) when its health bar appears.
//                 (when its name card appears). Played on the music volume; his songs are not touched.
//   ?m32trim=0    STAGES 6-7 TRIM: the Blood Arena and Witch's Necropolis pick the shortest of 6 seeded layouts from the same generator
//                 (shorter route to the gate, fewer filler rooms at the same foe density). Bosses, foe types and difficulty unchanged.
//   ?m32warn=0    BOSS ATTACK WARNINGS: overlay only - a "!" marker with a countdown ring over a boss / mini-boss winding up,
//                 the attack name + what to do, an edge arrow when it is off-screen, and the spider's drop spot. Timing untouched.
//   ?m32pool=0    STAGE 1 BRIDGE: a stone bridge along the carpet across the blood chasm, so the main path no longer forces the jump.
// Bosses, vials, difficulty, prices, hand poses, weapon pixels and his music are untouched.
(function () {
  const Q = location.search;
  const off = /[?&]m32=0/.test(Q);
  const k = n => !off && !new RegExp('[?&]m32' + n + '=0').test(Q);
  const M = window.M32 = { on: !off, k: { events: k('events'), mix: k('mix'), sting: k('sting'), trim: k('trim'), warn: k('warn'), pool: k('pool') }, n: {}, err: [], evs: [] };
  if (off) return;
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };
  const copy = (a, b) => { try { for (const x of Object.keys(a)) b[x] = a[x]; } catch (e) { } return b; };
  const draws = [], tick = [], post = [];
  const onSide = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const inHall = () => !!(window.M31 && M31.HL && M31.HL.on);
  const mainStage = () => RUN.on && !RUN.hub && !onSide() && !inHall() && RUN.cfg;
  const rng = s => { s = (s >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
  const isMini = e => !!(e && (e.m13mini || e.mini || e.m20boss));
  const openAt = (x, y, z) => { const i = cellAt(x, y); return i >= 0 && !SOLID[i] && Math.abs(FH[i] - z) < 0.6 && FH[i] > -0.5; };

  // ---------- e) Stage 1 bridge ----------
  function bridge() {
    const g = LEVEL && LEVEL.grid;
    if (!g || !g[11] || g[11][17] !== '_' || !(LEVEL.doors && LEVEL.doors.gate && LEVEL.doors.gate.x === 17)) return;
    for (let y = 11; y <= 12; y++) for (let x = 16; x <= 18; x++) { const i = y * MW + x; FH[i] = 0; FT[i] = 1; WT[i] = 0; g[y][x] = '='; }
    try { for (const s of LEVEL.signs || []) if (/sea of blood/.test(s.text || '')) s.text2 = 'Keep to the bridge.'; } catch (e) { }
    LEVEL.m32bridge = 1; inc('bridge');
  }

  // ---------- b) enemy mixes ----------
  const FIRST = { zombie: 1, fzombie: 1, azombie: 1, skeleton: 1, bat: 1, imp: 1, ghost: 1, spiderling: 2, werewolf: 4, gladiator: 6, acolyte: 7, hellhound: 8, penitent: 9, royalguard: 10,
    m13bastion: 6, m13cantor: 7, m13leaper: 5, m13stalker: 8, m20ghoul: 2, m20wisp: 2, m20gravedigger: 3, m20arbalest: 3, m20wight: 4, m20murder: 3, m20thrall: 6 };
  M.GUEST = Object.keys(FIRST);
  function mix(R, st) {
    const present = {}; for (const e of G.enemies) present[e.type] = 1;
    const cand = G.enemies.filter(e => e.alive && !e.d.boss && !e.elite && !isMini(e) && !e.eliteRoom && !e.ambush && !e.hidden && FIRST[e.type] && !e.m32ev);
    let want = Math.round(cand.length / 6), n = 0;
    for (let i = cand.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
    for (const e of cand) {
      if (n >= want) break;
      const hp0 = EDEF[e.type].hp, fl0 = !!EDEF[e.type].fly;
      let opts = M.GUEST.filter(t => t !== e.type && EDEF[t] && FIRST[t] <= st + 1 && EDEF[t].hp >= hp0 * 0.7 && EDEF[t].hp <= hp0 * 1.3 && !!EDEF[t].fly === fl0 && !!EDEF[t].ranged === !!EDEF[e.type].ranged);
      const fresh = opts.filter(t => !present[t]); if (fresh.length) opts = fresh;
      if (!opts.length) continue;
      const t = opts[(R() * opts.length) | 0];
      const ne = swapFoe(e, t); if (ne) { n++; present[t] = 1; inc('mix'); }
    }
    return n;
  }
  function swapFoe(e, t) {
    try {
      const ne = makeEnemy(t, e.x, e.y); ne.awake = e.awake; ne.m32mix = e.type;
      const i = G.enemies.indexOf(e); if (i < 0) return null; G.enemies[i] = ne; return ne;
    } catch (er) { fail('swap ' + t, er); return null; }
  }

  // ---------- a) room events ----------
  const EVK = {
    rite: { t1: 'BLOOD RITE', t2: 'The floor drinks. They answer.', col: '#ff4060', sfx: 'roar' },
    dead: { t1: 'THE DEAD RISE', t2: 'This chamber was never empty.', col: '#c0ffb0', sfx: 'rattle' },
    amb: { t1: 'AMBUSH', t2: 'Out of the dark, all at once.', col: '#ffb040', sfx: 'screech' },
  };
  const UNDEAD = /skel|zombie|ghoul|wight|grave|thrall|penit|royal|acolyte/;
  function events(R, st) {
    const rooms = (LEVEL.rooms || []).filter(r => r.style !== 'start');
    const el = LEVEL.eliteRoom && LEVEL.eliteRoom.box, A = LEVEL.arena;
    const inBox = (r, x, y, m) => x >= r.x0 - m && x <= r.x1 + 1 + m && y >= r.y0 - m && y <= r.y1 + 1 + m;
    const ok = rooms.map(r => {
      if (el && !(r.x1 < el[0] || r.x0 > el[2] || r.y1 < el[1] || r.y0 > el[3])) return null;
      if (A && !(r.x1 < A.x0 || r.x0 > A.x1 || r.y1 < A.y0 || r.y0 > A.y1)) return null;
      if (LEVEL.start && inBox(r, LEVEL.start.x, LEVEL.start.y, 6)) return null;
      const foes = G.enemies.filter(e => e.alive && !e.d.boss && !e.elite && !isMini(e) && !e.eliteRoom && !e.ambush && !e.hidden && inBox(r, e.x, e.y, 0));
      const cap = (window.M33H && M33H.evCap) ? M33H.evCap(st, 8) : 8;   // m33 hook (inert without m33)
      return foes.length >= 3 ? { r, foes: foes.slice(0, cap) } : null;
    }).filter(Boolean);
    const want = (window.M33H && M33H.evWant) ? M33H.evWant(st, st >= 5 ? 2 : 1) : (st >= 5 ? 2 : 1), out = [];   // m33 hook
    const path = ok.filter(o => o.r.kind === 'path'), side = ok.filter(o => o.r.kind !== 'path');
    const take = arr => { if (!arr.length) return; const i = (R() * arr.length) | 0; out.push(arr.splice(i, 1)[0]); };
    take(path.length ? path : side); if (want > 1) take(side.length ? side : path);
    for (const o of out) {
      const und = o.foes.filter(e => UNDEAD.test(e.type)).length;
      const kind = und >= o.foes.length * 0.6 ? 'dead' : (R() < 0.5 ? 'rite' : 'amb');
      for (const e of o.foes) { e.m32ev = 1; e.m32home = [e.x, e.y]; const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1); }
      M.evs.push({ key: M.key, r: o.r, box: [o.r.x0 + 0.6, o.r.y0 + 0.6, o.r.x1 + 0.4, o.r.y1 + 0.4], held: o.foes, kind, st: 'armed', t: 0, live: [], stage: st });
      inc('ev_' + kind);
    }
  }
  function placeNear(e) {
    for (let tr = 0; tr < 24; tr++) {
      const a = Math.random() * Math.PI * 2, d = 3.2 + Math.random() * 2.6, x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
      if (openAt(x, y, P.z) && losTo(P.x, P.y, x, y) && !blocked(x, y, floorAt(x, y), e.r || 0.4, 0.4)) return [x, y];
    }
    return e.m32home;
  }
  function release(ev, e, quiet) {
    const [x, y] = quiet ? e.m32home : placeNear(e);
    e.x = x; e.y = y; e.z = e.d.fly ? e.d.fly : floorAt(x, y); e.hidden = false;
    if (!quiet) { e.awake = true; e.state = 'chase'; e.st = 0; e.cd = 0.8 + Math.random() * 0.6; if (!e.d.fly) e.riseT = 0; try { dust(x, y, e.z, 6); } catch (er) { } }
    G.enemies.push(e); ev.live.push(e);
  }
  function evTick(dt) {
    for (const ev of M.evs) {
      if (ev.st === 'done' || ev.key !== M.key || onSide()) continue;
      if (ev.st === 'armed') {
        const bossUp = G.boss && G.boss.awake;
        if (bossUp && window.M33H && M33H.evDissolve && M33H.evDissolve(ev)) { ev.held = []; ev.st = 'done'; inc('ev_dissolve'); continue; }   // m33 hook
        if (bossUp) { for (const e of ev.held) release(ev, e, true); ev.held = []; ev.st = 'done'; inc('ev_quiet'); continue; }
        const b = ev.box;
        if (!inHall() && P.x > b[0] && P.x < b[2] && P.y > b[1] && P.y < b[3] && Math.abs(floorAt(P.x, P.y) - P.z) < 0.4) {
          ev.st = 'fire'; ev.t = 0; const K = EVK[ev.kind]; inc('ev_fire');
          G.bigText = { img: null, t1: K.t1, t2: K.t2, t: 0, dur: 2.2 }; try { SFX.play(K.sfx, 0.8); SFX.play('stone', 0.5); } catch (e) { } G.shake += 4;
          ev.pa = Math.ceil(ev.held.length / 2);
        }
      } else if (ev.st === 'fire') {
        ev.t += dt;
        if (ev.t > 0.6 && ev.pa > 0) { for (let i = 0; i < ev.pa && ev.held.length; i++) release(ev, ev.held.shift()); ev.pa = 0; try { SFX.play(EVK[ev.kind].sfx, 0.5); } catch (e) { } }
        if (ev.t > 2.8 && ev.held.length) { while (ev.held.length) release(ev, ev.held.shift()); try { SFX.play(EVK[ev.kind].sfx, 0.6); } catch (e) { } G.shake += 2; }
        if (ev.t > 3 && !ev.held.length && ev.live.every(e => !e.alive)) {
          ev.st = 'done'; inc('ev_clear');
          const sh = 10 + 2 * ev.stage;
          try { if (typeof shardGain === 'function') shardGain(sh, null); G.pickups.push(mkPickup('mana', P.x + Math.cos(P.ang) * 1.2, P.y + Math.sin(P.ang) * 1.2)); } catch (e) { fail('reward', e); }
          G.bigText = { img: null, t1: ev.kind === 'dead' ? 'LAID TO REST' : ev.kind === 'rite' ? 'RITE BROKEN' : 'AMBUSH BROKEN', t2: '+' + sh + ' shards', t: 0, dur: 2 };
          try { SFX.play('secret', 0.6); } catch (e) { }
        }
      }
    }
  }
  tick.push(dt => { if (M.k.events && M.evs.length) evTick(dt); });

  // ---------- build hooks ----------
  // buildStage: geometry (bridge). rogueStagePost (after newGame made the foes, before stage scaling): mixes; after: events.
  M.key = null;
  poll(() => {
    if (typeof buildStage !== 'function' || typeof rogueStagePost !== 'function' || typeof makeEnemy !== 'function') return false;
    const _bs = buildStage;
    buildStage = function () {
      const r = _bs.apply(this, arguments);
      try { if (LEVEL) LEVEL.m32bridge = 0; if (M.k.pool && RUN.on && !RUN.hub && !onSide()) bridge(); } catch (e) { fail('build', e); }
      return r;
    }; copy(_bs, buildStage);
    const _rp = rogueStagePost;
    rogueStagePost = function () {
      let R = null;
      try {
        if (mainStage()) { M.key = (RUN.seed | 0) + ':' + RUN.stage; M.evs = []; }
        if (mainStage() && RUN.stage >= 2 && G.enemies && G.enemies.length) { R = rng((RUN.seed | 0) * 31 + RUN.stage * 977 + 13); if (M.k.mix) mix(R, RUN.stage); }
      } catch (e) { fail('mix', e); }
      const r = _rp.apply(this, arguments);
      try { if (R && M.k.events && LEVEL.rooms) events(R, RUN.stage); for (const f of post) f(); } catch (e) { fail('events', e); }
      return r;
    }; copy(_rp, rogueStagePost);
    return true;
  }, 300, 100);

  // ---------- f) stages 6-7 trim: pick the shortest of 6 seeded layouts (same generator, same rooms/foe density) ----------
  const TRIMTH = { arena: 1, necropolis: 1 };
  const pathLen = () => { const p = LEVEL.path || []; let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (LEVEL.gatePath && p.length) d += Math.hypot(LEVEL.gatePath[0] - p[p.length - 1][0], LEVEL.gatePath[1] - p[p.length - 1][1]); return d; };
  if (M.k.trim) poll(() => {
    if (typeof buildCrypt !== 'function') return false;
    const _bc = buildCrypt;
    buildCrypt = function (theme, seed) {
      let use = seed;
      try {
        const main = RUN.on && !RUN.hub && !onSide() && RUN.cfg && TRIMTH[RUN.cfg.theme] && seed === ((RUN.seed + RUN.stage * 7919) | 0);
        if (main) {
          const R0 = Math.random; let best = null;
          // fndAperf (?fndAperf=0 / ?fndA=0 off): the 14 trial layouts only need the map + spawns + path (the score), not a lightmap - skip buildLightmap for the trials; the chosen layout is then built once for real below
          const LMS = (!/[?&]fndA(perf)?=0(&|$)/.test(location.search) && typeof buildLightmap === 'function') ? buildLightmap : null; if (LMS) { buildLightmap = function () { }; M.trialLM = (M.trialLM || 0) + 1; }
          const t0 = performance.now(); try { for (let kk = 0; kk < 14; kk++) {
            const sd = (seed + kk * 104729) | 0; let ss = (sd >>> 0) || 1; Math.random = () => ((ss = (Math.imul(ss, 1664525) + 1013904223) >>> 0) / 4294967296);
            try { _bc.call(this, theme, sd); } finally { Math.random = R0; }
            const ns = (LEVEL.spawns || []).length;
            if (kk === 0) { M.trim0 = Math.round(pathLen()); M.trimS0 = ns; }
            // m32h: keep the fights - a layout that loses >15% of its spawn points is only a last resort
            const sc = pathLen() + (LEVEL.eliteRoom ? 0 : 1000) + (ns < 0.75 * M.trimS0 ? 400 : 0); if (!best || sc < best.sc) best = { sd, sc, len: Math.round(pathLen()), k: kk, ns };
          } } finally { if (LMS) buildLightmap = LMS; }
          use = best.sd; M.trimPick = best; best.ms = Math.round(performance.now() - t0); inc('trim');
        }
      } catch (e) { fail('trim', e); use = seed; }
      const r = _bc.call(this, theme, use);
      // m32h: same foe count as the untrimmed layout - clone filler spawns (never elite/boss/ambush) into the shorter map
      try {
        if (use !== seed && M.trimS0 && LEVEL.spawns && LEVEL.spawns.length < M.trimS0) {
          const pool = LEVEL.spawns.filter(q => !q[3]); let ss = (use >>> 0) || 7; const rr = () => ((ss = (Math.imul(ss, 1664525) + 1013904223) >>> 0) / 4294967296);
          let add = M.trimS0 - LEVEL.spawns.length, tries = 0; M.trimPad = 0;
          while (add > 0 && pool.length && tries++ < 400) {
            const q = pool[(rr() * pool.length) | 0], a = rr() * 6.283, d = 0.8 + rr() * 1.2, x = q[1] + Math.cos(a) * d, y = q[2] + Math.sin(a) * d;
            if ((typeof blocked === 'function' && blocked(x, y, 99, 0.35, 0)) || Math.abs(floorAt(x, y) - floorAt(q[1], q[2])) > 0.3) continue;
            LEVEL.spawns.push([q[0], x, y]); add--; M.trimPad++;
          }
        }
      } catch (e) { fail('trimpad', e); }
      return r;
    }; copy(_bc, buildCrypt);
    return true;
  }, 300, 100);

  // ---------- c) mini-boss stings (procedural WebAudio) ----------
  let lastSting = -99;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const MODES = [[0, 3, 7, 10], [0, 1, 5, 7], [0, 3, 6, 9], [0, 5, 7, 12], [0, 2, 3, 7], [0, 4, 6, 11]];
  function sting(type) {
    const c = SFX.ctx; if (!c || SFX.muted || SFX.musicOn === false) return false;
    const h = hash(type), root = 41 + (h % 9), mode = MODES[(h >> 4) % MODES.length], t = c.currentTime + 0.03;
    const out = c.createGain(); out.gain.value = 0.42; out.connect(SFX.musVol || SFX.master);
    const f = m => 440 * Math.pow(2, (m - 69) / 12);
    // timpani-ish hit
    { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f(root - 12) * 2, t); o.frequency.exponentialRampToValueAtTime(f(root - 12), t + 0.25);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.2); }
    // brass stab chord (detuned saws through a closing lowpass), two hits
    const hits = [[0, 0.55], [0.42 + ((h >> 8) % 3) * 0.08, 1.5]];
    for (const [dt, len] of hits) for (let v = 0; v < mode.length; v++) {
      const o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); const tt = t + dt;
      o.type = o2.type = 'sawtooth'; const fr = f(root + mode[v] + (dt > 0 && v === mode.length - 1 ? ((h >> 12) % 2 ? 1 : -2) : 0)); o.frequency.value = fr; o2.frequency.value = fr * 1.006;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, tt); lp.frequency.exponentialRampToValueAtTime(420, tt + len); lp.Q.value = 2;
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.11, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + len);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); o.start(tt); o2.start(tt); o.stop(tt + len + 0.05); o2.stop(tt + len + 0.05);
    }
    // tolling bell (FM) on the root, high
    { const tt = t + hits[1][0], car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
      car.frequency.value = f(root + 24); mod.frequency.value = f(root + 24) * 1.41; mg.gain.value = f(root + 24) * 1.8; mod.connect(mg); mg.connect(car.frequency);
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.16, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 2.2);
      car.connect(g); g.connect(out); car.start(tt); mod.start(tt); car.stop(tt + 2.3); mod.stop(tt + 2.3); }
    // low drone swell
    { const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f(root - 24); lp.type = 'lowpass'; lp.frequency.value = 300;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 2.5); }
    return true;
  }
  M.sting = sting;
  tick.push(() => {
    if (!M.k.sting || !RUN.on) return;
    for (const e of G.enemies) if (e.alive && isMini(e) && (e.m13card || e.m14card) && !e.m32st) {
      e.m32st = 1; const now = performance.now() / 1000; if (now - lastSting < 6) continue; lastSting = now;
      try { if (sting(e.type)) inc('sting'); } catch (er) { fail('sting', er); }
    }
  });

  // ---------- d) boss attack warnings (overlay only) ----------
  const CATS = { area: 'slam stomp toll nova erupt spikes drop plunge storm rubble smash ring rain bury dive traps judge holy dirge', charge: 'charge gore pounce lunge swoop thrust rush lane hook', melee: 'sweep combo cleave claw rend bite reap blades flail saw slash swing whirl lash chain shovel maiden',
    ranged: 'wave bats spit venom skulls throw volley hands spears breath gust stone fling orbs shards hex', summon: 'brood summon raise guards whelps howl mist drain blink exhume whistle mend submerge' };
  const CAT = {}; for (const c in CATS) for (const a of CATS[c].split(' ')) CAT[a] = c;
  const HINT = { area: ['GET CLEAR', '#ff5030'], charge: ['ROLL ASIDE', '#ffa020'], melee: ['BACK OFF', '#ff3040'], ranged: ['KEEP MOVING', '#c070ff'], summon: ['ADDS INCOMING', '#60e0a0'] };
  const SPECIAL = { blink: 'WATCH YOUR BACK', drain: 'BREAK HIS SIGHT', mist: 'KEEP MOVING', howl: 'PACK INCOMING', mend: 'HIT HIM NOW', submerge: 'WATCH THE FLOOR' };
  M.lastWarn = null;
  function warnTargets() {
    const out = []; const B = G.boss;
    if (B && B.alive && B.awake && !B.dead) out.push(B);
    for (const e of G.enemies) if (e !== B && e.alive && isMini(e) && e.awake && (e.m13card || e.m14card) && Math.hypot(e.x - P.x, e.y - P.y) < 16) out.push(e);
    return out;
  }
  function box(ctx, x, y, w, h, a) { ctx.globalAlpha = a; ctx.fillStyle = 'rgba(8,0,12,0.78)'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
  draws.push((ctx, rdt) => {
    if (!M.k.warn || !RUN.on || G.state !== 'play' || G.paused) return;
    let drew = false; const T = performance.now() / 1000;
    for (const B of warnTargets()) {
      if (B.type === 'spider' && B.state === 'ceiling' && B.tgt) {
        const pr = project(cam, B.tgt[0], B.tgt[1], floorAt(B.tgt[0], B.tgt[1]));
        if (pr && pr.d > 0.3) { const rx = Math.min(140, pr.s * 1.3); ctx.save(); ctx.strokeStyle = '#ff3040'; ctx.globalAlpha = 0.55 + 0.35 * Math.sin(T * 14); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, rx, rx * 0.28, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        box(ctx, W / 2 - 70, 58, 140, 11, 0.9); text(ctx, 'FROM ABOVE!  KEEP MOVING', W / 2, 60, '#ff6070', 'center', 1); drew = true; inc('warn_ceiling'); continue;
      }
      const A = B.m13a || B.m20a, aw = A && A.ph === 'wind' ? A.k : null;
      if (B.state !== 'windup' || !(B.atk || aw)) continue;
      const atk = String(aw || B.atk), cat = CAT[atk] || 'melee', hint = SPECIAL[atk] || HINT[cat][0], col = HINT[cat][1];
      const prog = aw ? Math.max(0, Math.min(1, (A.t || 0) / Math.max(0.2, A.dur || 0.8))) : Math.max(0, Math.min(1, (B.st || 0) / Math.max(0.25, (B.d && B.d.windup) || 0.8)));
      const label = atk.toUpperCase() + '!  ' + hint;
      M.lastWarn = { type: B.type, atk, cat, t: G.time };
      const pr = project(cam, B.x, B.y, (B.z || 0) + (B.h || 2) + 0.45);
      const vis = pr && pr.x > 10 && pr.x < W - 10 && losTo(P.x, P.y, B.x, B.y);
      if (vis) {
        const x = pr.x, y = Math.max(44, Math.min(H - 70, pr.y)), s = 8 + 2 * Math.sin(T * 18);
        ctx.save();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(x, y - s - 2); ctx.lineTo(x + s + 2, y); ctx.lineTo(x, y + s + 2); ctx.lineTo(x - s - 2, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(x, y, 12 + 4 * (1 - prog), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - prog)); ctx.stroke();
        ctx.restore();
        text(ctx, '!', x, y - 3, '#ffffff', 'center', 1);
        const tw = label.length * 4 + 10, ly = y - 27 < 34 ? y + 15 : y - 27; box(ctx, x - tw / 2, ly, tw, 11, 0.85); text(ctx, label, x, ly + 2, col, 'center', 1);
      } else {
        const rel = angDiff(Math.atan2(B.y - P.y, B.x - P.x), cam.ang), right = rel > 0, x = right ? W - 12 : 12, y = H / 2 - 30;
        ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(T * 16); ctx.fillStyle = col; ctx.beginPath();
        if (right) { ctx.moveTo(x + 8, y); ctx.lineTo(x - 4, y - 9); ctx.lineTo(x - 4, y + 9); } else { ctx.moveTo(x - 8, y); ctx.lineTo(x + 4, y - 9); ctx.lineTo(x + 4, y + 9); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        const tw = label.length * 4 + 10, lx = right ? W - 20 - tw : 20; box(ctx, lx, y + 12, tw, 11, 0.85); text(ctx, label, lx + tw / 2, y + 14, col, 'center', 1);
      }
      drew = true; inc('warn_' + cat);
    }
    return drew;
  });

  // ---------- shared hooks ----------
  poll(() => {
    if (!(window.M9 && M9.on) || !window.M8DRAW) return false;
    M9.on('tick', dt => { for (const f of tick) try { f(dt); } catch (e) { fail('tick', e); } });
    M8DRAW.push(function (ctx, rdt) { rdt = Math.min(0.1, rdt || 0); let r; for (const f of draws) try { if (f(ctx, rdt)) r = true; } catch (e) { fail('draw', e); } return r; });
    return true;
  }, 300, 100);
})();
