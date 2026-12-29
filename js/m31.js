// ===== m31: design pass he approved ("Do all of them", Nov 30 06:20 ET) =====
// Kill switches: ?m31=0 (all) and one per feature:
//   ?m31hall=0   first-run TRAINING HALL: on a fresh save (no runs yet), the first time you walk through the Chapel's iron door
//                you get a ~60 s lesson in the Ruined Nave against a sparring skeleton - MOVE, DASH, STRIKE, SHOOT, SPECIAL,
//                FINISHER - then drop straight into Stage 1. No title popup, no menu entry. Each lesson moves on by itself after 9 s
//                (about 60 s even if you press nothing), so it can never get stuck. Skip any time: BACKSPACE / TAB, or CREATE (the small button left of the touchpad).
//                Not a run: no shards, stats or run save. Remembered additively in SAVE.m31.hall. ?m31hall=1 forces it (testing).
//   ?m31altar=0  ALTAR GUIDE: when nothing on the altar is affordable yet (or in your first 3 runs) it opens on "EARN FIRST":
//                the next 1-3 offerings you can actually buy, with shard progress bars. ENTER jumps to that offering in the full
//                list, A/D/TAB shows the full altar, ESC leaves.
//   ?m31death=0  BOSS DEATH 2.4 s -> 1.6 s: the same kneel, light, burst and key, played 1.5x faster up to the burst.
//   ?m31lore=0   one gothic line of lore under each stage intro card.
//   ?m31decor=0  Stage 10: bone piles near bone-type foes' spawns (and every other one in the throne room) become gold candelabra
//                and standing crown banners, so skeletons don't melt into the floor decor.
// Bosses, vials, difficulty, prices, hand poses, weapon pixels and his music are untouched.
(function () {
  const Q = location.search;
  const off = /[?&]m31=0/.test(Q);
  const k = n => !off && !new RegExp('[?&]m31' + n + '=0').test(Q);
  const M = window.M31 = { on: !off, k: { hall: k('hall'), altar: k('altar'), death: k('death'), lore: k('lore'), decor: k('decor') }, n: {}, err: [] };
  if (off) return;
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };
  const copy = (a, b) => { try { for (const x of Object.keys(a)) b[x] = a[x]; } catch (e) { } return b; };
  const forceHall = /[?&]m31hall=1/.test(Q);
  const draws = [];
  const tick = [];

  // ---------- a) first-run training hall ----------
  const STEPS = [
    { n: 'MOVE', kb: 'WASD to walk, mouse to look. Walk toward him.', pad: 'Left stick to walk, right stick to look.', ok: HL => Math.hypot(P.x - HL.sx, P.y - HL.sy) > 2 },
    { n: 'DASH', kb: 'Q / E / V - roll. You cannot be hit mid-roll.', pad: 'CIRCLE - roll. You cannot be hit mid-roll.', ok: HL => (P.rolls || 0) > HL.r0 },
    { n: 'STRIKE', kb: 'Left click - sword. Hit him twice.', pad: 'R2 - sword. Hit him twice.', ok: HL => HL.mel >= 2 },
    { n: 'SHOOT', kb: 'R - holy sidearm. Shoot him.', pad: 'SQUARE - holy sidearm. Shoot him.', ok: HL => HL.rng >= 1 },
    { n: 'SPECIAL', kb: 'HOLD left click 1 s, then release.', pad: 'HOLD R2 1 s, then release.', ok: HL => HL.sp >= 1 },
    { n: 'FINISHER', kb: 'He reels - strike him now!', pad: 'He reels - R2 now!', ok: HL => HL.fin >= 1 },
  ];
  const HL = M.HL = { on: false, step: 0, t: 0, stepT: 0, okT: 0, done: false, endT: 0, dummy: null, mel: 0, rng: 0, sp: 0, fin: 0, r0: 0, sx: 0, sy: 0, keep: null, lh: null };
  const fresh = () => {
    if (forceHall) return !HL.forcedOnce;
    try { return !(SAVE.m31 && SAVE.m31.hall) && !((SAVE.stats && SAVE.stats.runs) > 0) && !(SAVE.best && SAVE.best.stage > 0); } catch (e) { return false; }
  };
  const c2sum = () => { try { let s = 0; const n = (window.M22C && M22C.n) || {}; for (const x in n) if (/^(c2_|w2_)/.test(x)) s += n[x]; return s; } catch (e) { return 0; } };
  function spawnDummy() {
    const a = P.ang; let x = P.x + Math.cos(a) * 4, y = P.y + Math.sin(a) * 4;
    if (SOLID[(y | 0) * MW + (x | 0)]) { x = P.x; y = P.y - 3; }
    const e = makeEnemy('skeleton', x, y); e.m31dummy = true; e.summoned = true; e.hp = e.maxhp = 99999; e.noShards = true;
    e.d = Object.assign({}, e.d, { dmg: 4, speed: (e.d.speed || 1) * 0.7, windup: Math.max(0.9, e.d.windup || 0.6), recover: Math.max(1.0, e.d.recover || 0.6) });
    e.awake = true; G.enemies.push(e); return e;
  }
  function startHall() {
    inc('hallStart'); HL.forcedOnce = true;
    RUN.on = false; RUN.hub = false;
    applyThemeDefault(); newGame();
    if (G.boss) { G.boss.alive = false; G.boss.hidden = true; G.boss.awake = false; }
    G.enemies = []; G.pickups = []; G.totalEnemies = 0;
    const st = LEVEL.start; P.x = st.x; P.y = st.y; P.ang = st.ang != null ? st.ang : -Math.PI / 2; P.pitch = 0;
    HL.keep = { hasPistol: P.hasPistol, mana: P.mana };
    P.hp = P.maxhp; P.mana = P.maxmana;
    Object.assign(HL, { on: true, step: 0, t: 0, stepT: 0, okT: 0, done: false, endT: 0, mel: 0, rng: 0, sp: 0, fin: 0, r0: P.rolls || 0, sx: P.x, sy: P.y, c0: c2sum() });
    HL.dummy = spawnDummy();
    G.state = 'play'; G.fade = 1; G.bigText = { t1: 'THE TRAINING HALL', t2: 'Sixty seconds, Baron. Then the descent.', t: 0, dur: 2.6 };
  }
  function endHall(why) {
    if (!HL.on) return; HL.on = false; inc('hallEnd_' + why);
    try { if (HL.keep) { P.hasPistol = HL.keep.hasPistol; } } catch (e) { }
    try { if (!forceHall) { SAVE.m31 = Object.assign({}, SAVE.m31 || {}, { hall: 1 }); if (typeof writeSave === 'function') writeSave(); } } catch (e) { fail('hallsave', e); }
    try { if (HL.dummy) { HL.dummy.alive = false; HL.dummy.hidden = true; } G.enemies = []; G.kills = 0; G.time = 0; G.killFlash = 0; G.combo = 0; G.comboT = 0; G.comboPop = 0; } catch (e) { }
    if (typeof HL.lh === 'function') HL.lh(); else if (typeof newRun === 'function') newRun();
  }
  M.startHall = startHall; M.endHall = endHall;
  function advance() {
    HL.step++; HL.stepT = 0; HL.okT = 1.1; inc('step');
    try { SFX.play('secret', 0.5); } catch (e) { }
    if (HL.step === 3) { P.hasPistol = true; P.mana = P.maxmana; }
    if (HL.step === 4) { HL.c0 = c2sum(); P.mana = P.maxmana; }
    if (HL.step >= STEPS.length) { HL.done = true; HL.endT = 1.8; }
  }
  if (M.k.hall) poll(() => {
    if (typeof leaveHubForRun !== 'function' || typeof damageEnemy !== 'function' || typeof startFinisher !== 'function' || typeof hurtPlayer !== 'function') return false;
    const _lh = leaveHubForRun;
    leaveHubForRun = function () {
      try { if (fresh()) { HL.lh = () => _lh.apply(this, arguments); startHall(); return; } } catch (e) { fail('hallgo', e); }
      return _lh.apply(this, arguments);
    }; copy(_lh, leaveHubForRun);
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const r = _de.apply(this, arguments);
      try { if (HL.on && e && e.m31dummy) { if (o && o.src === 'pistol') HL.rng++; else HL.mel++; e.hp = Math.max(e.hp, 5000); e.alive = true; e.dead = false; } } catch (er) { }
      return r;
    }; copy(_de, damageEnemy);
    const _sf = startFinisher;
    startFinisher = function (e) { const r = _sf.apply(this, arguments); try { if (HL.on && e && e.m31dummy) HL.fin++; } catch (er) { } return r; }; copy(_sf, startFinisher);
    if (typeof firePistol === 'function') { const _fp = firePistol; firePistol = function () { const was = P.pistol, m0 = P.mana; const r = _fp.apply(this, arguments); try { if (HL.on && (P.pistol !== was || P.mana < m0)) HL.rng++; } catch (er) { } return r; }; copy(_fp, firePistol); }
    const _hp = hurtPlayer;
    hurtPlayer = function () { const r = _hp.apply(this, arguments); try { if (HL.on && P.hp < 40) P.hp = 40; } catch (er) { } return r; }; copy(_hp, hurtPlayer);
    return true;
  }, 300, 100);
  tick.push(dt => {
    if (!HL.on) return;
    if (G.state === 'title' || G.state === 'dead' || G.state === 'victory') { HL.on = false; inc('hallAbort'); return; }
    if (G.state !== 'play' || G.paused) return;
    if (KP.Backspace || KP.Tab || KP.PadSelect || KP.PadTip) { delete KP.Backspace; delete KP.Tab; delete KP.PadSelect; delete KP.PadTip; endHall('skip'); return; }
    HL.t += dt; HL.stepT += dt; if (HL.okT > 0) HL.okT -= dt;
    if (window.TIPS) { TIPS.cur = null; TIPS.q = []; }
    try { if (G.toasts) G.toasts.length = 0; if (LEVEL && LEVEL.signs) for (const sg of LEVEL.signs) sg.shown = true; } catch (e) { }
    if (HL.done) { if ((HL.endT -= dt) <= 0) endHall('done'); return; }
    if (HL.t > 80) { endHall('time'); return; }
    const e = HL.dummy;
    if (e) {
      if (!e.alive && !HL.fin) { e.alive = true; e.dead = false; e.hp = 5000; }
      e.awake = true;
      if (Math.hypot(e.x - P.x, e.y - P.y) > 7) { const nx = P.x + Math.cos(P.ang) * 3, ny = P.y + Math.sin(P.ang) * 3; if (!SOLID[(ny | 0) * MW + (nx | 0)]) { e.x = nx; e.y = ny; } }
      if (STEPS[HL.step] && STEPS[HL.step].n === 'FINISHER') { if (!(e.stagger > 0.5)) { e.stagger = 2.5; e.state = 'stagger'; } }
    }
    if (HL.step === 4) HL.sp = c2sum() - HL.c0;
    const s = STEPS[HL.step];
    if (s && (s.ok(HL) || HL.stepT > 9)) { if (HL.stepT > 9) inc('stepAuto'); advance(); }
  });
  draws.push(ctx => {
    if (!HL.on || G.state !== 'play') return;
    const pad = G.inputMode === 'pad', Wd = W;
    ctx.save(); ctx.fillStyle = 'rgba(10,2,18,0.8)'; ctx.fillRect(40, 24, 400, 42); ctx.fillStyle = 'rgba(240,192,64,0.75)'; ctx.fillRect(40, 24, 400, 1); ctx.fillRect(40, 65, 400, 1);
    // progress pips
    for (let i = 0; i < STEPS.length; i++) { ctx.fillStyle = i < HL.step ? '#a0ffb0' : i === HL.step ? '#ffe080' : 'rgba(120,90,150,0.7)'; ctx.fillRect(Wd / 2 - 33 + i * 11, 60, 8, 3); }
    ctx.restore();
    if (HL.done) { text(ctx, 'TRAINING COMPLETE', Wd / 2, 30, '#a0ffb0', 'center'); text(ctx, 'Now descend, Baron Dragomir.', Wd / 2, 44, '#d8c8f0', 'center'); return true; }
    const s = STEPS[Math.min(HL.step, STEPS.length - 1)];
    text(ctx, 'TRAINING ' + (HL.step + 1) + '/' + STEPS.length + '  ' + s.n + (HL.okT > 0 ? '   GOOD!' : ''), Wd / 2, 28, HL.okT > 0 ? '#a0ffb0' : '#ffe080', 'center');
    text(ctx, pad ? s.pad : s.kb, Wd / 2, 40, '#e8dcff', 'center');
    text(ctx, pad ? 'CREATE  skip training' : 'BACKSPACE  skip training', Wd / 2, 51, '#9080b8', 'center');
    return true;
  });

  // ---------- b) altar guide ----------
  const AG = M.AG = { show: false, sel: 0, goals: [], t: 0 };
  // how each spirit's seal breaks (from the beat requirements in m20npc) - plain words for the guide
  const SEALHOW = {
    wick: ['Speak with Brother Wick, here in the Chapel.', 'Finish 5 runs, then speak with Wick.', 'Win a run, then speak with Wick.'],
    auberon: ['Fall once, then speak with Auberon Dragomir.', 'Reach Stage 6, then speak with Auberon.', 'Reach Stage 8, then speak with Auberon.'],
    brannoch: ['Reach Stage 3. Brannoch the smith will come.', 'Reach Stage 6, then speak with Brannoch.', 'Reach Stage 8, then speak with Brannoch.', 'Win a run, then speak with Brannoch.'],
    cecily: ['Fell the Gargoyle Matriarch (Stage 5).', 'Win a run, then speak with Saint Cecily.', 'Win 3 runs, then speak with Cecily.'],
    isolde: ['Fell Morwen the witch (Stage 7).', 'Win a run, then speak with Isolde Vane.'],
    ozmeth: ['Fell Cerberax (Stage 8).', 'Reach Stage 9, then speak with Ozmeth.'],
    ansel: ['Find 3 secret rooms, or finish 6 runs.', 'Find 8 secrets or reach Stage 6.', 'Reach Stage 8, then speak with Ansel.']
  };
  const SEALORD = ['wick', 'auberon', 'brannoch', 'ansel', 'cecily', 'isolde', 'ozmeth'];
  function goals() {
    try {
      const buy = [], seals = {};
      for (const it of ALTAR.items) {
        const st = altarState(it); if (!st || st.done) continue;
        if (st.sealed && st.sealed.length === 2) { const key = st.sealed[0] + ':' + st.sealed[1]; (seals[key] = seals[key] || { kind: 'seal', npc: st.sealed[0], rank: st.sealed[1], items: [], label: st.label }).items.push(it); continue; }
        if (st.locked || !(st.cost > 0)) continue; buy.push({ kind: 'buy', it, st, cost: st.cost });
      }
      buy.sort((x, y) => x.cost - y.cost);
      const sl = Object.values(seals).filter(g => SEALHOW[g.npc]).sort((x, y) => (x.rank - y.rank) || (SEALORD.indexOf(x.npc) - SEALORD.indexOf(y.npc)));
      for (const g of sl) { g.items.sort((x, y) => (x.cost || 999) - (y.cost || 999)); g.it = g.items[0]; g.how = SEALHOW[g.npc][g.rank - 1] || 'Speak with the spirits in the Chapel.'; }
      const cheap = buy.filter(x => x.cost <= 300).slice(0, 2);
      const out = cheap.concat(sl).concat(buy.filter(x => x.cost > 300)).slice(0, 3);
      return out;
    } catch (e) { fail('goals', e); return []; }
  }
  const anyCan = () => { try { return ALTAR.items.some(it => { const s = altarState(it); return s && !s.done && !s.locked && s.can; }); } catch (e) { return true; } };
  if (M.k.altar) poll(() => {
    if (typeof openAltar !== 'function' || typeof drawAltar !== 'function' || typeof altarInput !== 'function' || typeof ALTAR === 'undefined') return false;
    const _oa = openAltar;
    openAltar = function () {
      const r = _oa.apply(this, arguments);
      try { const g = goals(); const runs = (SAVE.stats && SAVE.stats.runs) | 0; if (g.length && (!anyCan() || runs < 3)) { AG.show = true; AG.sel = 0; AG.goals = g; AG.t = 0; inc('guide'); } else AG.show = false; } catch (e) { fail('oa', e); }
      return r;
    }; copy(_oa, openAltar);
    const _da = drawAltar;
    drawAltar = function (ctx) {
      const r = _da.apply(this, arguments);
      if (!AG.show) return r;
      try {
        const fx = 22, fy = 6, fw = W - 44, fh = H - 24;
        ctx.fillStyle = 'rgb(22,6,34)'; ctx.fillRect(fx + 3, fy + 24, fw - 6, fh - 27); ctx.fillRect(fx + 6, fy + 4, 60, 14); ctx.fillStyle = 'rgba(14,0,24,1)'; ctx.fillRect(0, fy + fh + 1, W, H - fy - fh - 1);
        text(ctx, 'EARN FIRST', W / 2, fy + 30, '#ffe080', 'center', 2);
        text(ctx, 'Shards drop from foes, secrets and bosses. They are kept when you fall.', W / 2, fy + 50, '#c8b8e0', 'center');
        let y = fy + 66;
        AG.goals.forEach((g, i) => {
          const inf = altarInfo(g.it), sel = i === AG.sel, have = SAVE.shards | 0;
          ctx.fillStyle = sel ? 'rgba(160,80,255,0.35)' : 'rgba(40,10,60,0.6)'; ctx.fillRect(fx + 20, y - 3, fw - 40, 30);
          if (sel) { ctx.fillStyle = '#f0c040'; ctx.fillRect(fx + 20, y - 3, 2, 30); }
          ctx.fillStyle = RARITY[inf.r] ? RARITY[inf.r].g : '#806090'; ctx.fillRect(fx + 28, y, 22, 22); ctx.fillStyle = '#12040e'; ctx.fillRect(fx + 29, y + 1, 20, 20);
          drawIcon(ctx, inf.icon, fx + 39, y + 11, 18, 18);
          if (g.kind === 'seal') {
            { const gl = g.label.replace(/^SEALED - /, ''), gh = 'BREAK THE SEAL: ' + gl, room = fx + fw - 28 - ('OPENS ' + g.items.length).length * 8 - 6 - (fx + 58); text(ctx, gh.length * 8 > room ? gl : gh, fx + 58, y + 1, sel ? '#ffe080' : '#f0d070', 'left'); }   // [fndS81a] drop the prefix when the label would run into OPENS n
            text(ctx, g.how, fx + 58, y + 13, '#d8c8e8', 'left');
            text(ctx, 'OPENS ' + g.items.length, fx + fw - 28, y + 1, '#a0ffd0', 'right');
          } else {
            const k = Math.min(1, have / g.cost);
            text(ctx, inf.name, fx + 58, y + 1, sel ? '#ffffff' : '#e0d0e8', 'left');
            const bx = fx + 58, bw = fw - 150, by = y + 13;
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx, by, bw, 7); ctx.fillStyle = k >= 1 ? '#60ffb0' : '#b060ff'; ctx.fillRect(bx, by, Math.round(bw * k), 7);
            ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx, by, Math.round(bw * k), 1);
            drawIcon(ctx, 'p_shard', fx + fw - 80, y + 6, 8, 8);
            text(ctx, Math.min(have, g.cost) + ' / ' + g.cost, fx + fw - 28, y + 2, k >= 1 ? '#60ffb0' : '#e0a0ff', 'right');
            text(ctx, k >= 1 ? 'READY' : (g.cost - have) + ' MORE', fx + fw - 28, y + 13, k >= 1 ? '#a0ffd0' : '#a090b0', 'right');
          }
          y += 36;
        });
        const it = AG.goals[AG.sel]; if (it) { const inf = altarInfo(it.it); if (it.kind === 'seal') inf.desc = 'Opens ' + it.items.slice(0, 4).map(x => altarInfo(x).name).join(', ') + (it.items.length > 4 ? ' and ' + (it.items.length - 4) + ' more.' : '.'); ctx.fillStyle = 'rgba(30,6,40,0.9)'; ctx.fillRect(fx + 10, fy + fh - 52, fw - 20, 30); fitBlock(ctx, inf.desc, W / 2, fy + fh - 48, 432, 26, '#d8c8e0', 'center'); }
        const pad = G.inputMode === 'pad';
        ctx.fillStyle = 'rgb(14,2,24)'; ctx.fillRect(fx + 6, fy + fh - 18, fw - 12, 12);
        text(ctx, pad ? 'UP/DOWN pick   CROSS go to it   L1/R1 full altar   CIRCLE leave' : 'W/S pick   ENTER go to it   A/D/TAB full altar   ESC leave', W / 2, fy + fh - 16, '#c0a0ff', 'center');
        ALTARUI.hit = { tabs: [], rows: AG.goals.map((g, i) => [fx + 20, fy + 63 + i * 36, fw - 40, 30, i]) };
      } catch (e) { fail('dag', e); AG.show = false; }
      return r;
    }; copy(_da, drawAltar);
    const _ai = altarInput;
    altarInput = function (rdt) {
      if (!AG.show) return _ai.apply(this, arguments);
      try {
        AG.t += rdt; ALTARUI.t += rdt;
        const n = AG.goals.length; const ck = ALTARUI.click; ALTARUI.click = null; ALTARUI.wheel = 0;
        const go = i => { const g = AG.goals[i]; if (!g) return; ALTARUI.tab = g.it.tab; const L = altarList(); ALTARUI.sel = Math.max(0, L.indexOf(g.it)); ALTARUI.top = 0; AG.show = false; inc('guideGo'); try { SFX.play('glint', 0.4); } catch (e) { } };
        if (KP.ArrowUp || KP.KeyW) { AG.sel = (AG.sel + n - 1) % n; try { SFX.play('clink', 0.25); } catch (e) { } }
        if (KP.ArrowDown || KP.KeyS) { AG.sel = (AG.sel + 1) % n; try { SFX.play('clink', 0.25); } catch (e) { } }
        if (ck && ck.row !== undefined) { if (ck.row === AG.sel && AG.t > 0.25) go(AG.sel); else AG.sel = Math.min(n - 1, ck.row); }
        if (AG.t > 0.25 && (KP.Enter || KP.Space || KP.PadOK)) go(AG.sel);
        else if (KP.ArrowLeft || KP.ArrowRight || KP.KeyA || KP.KeyD || KP.KeyQ || KP.KeyE || KP.Tab) { AG.show = false; inc('guideFull'); }
        else if (AG.t > 0.25 && (KP.Escape || KP.PadBack || KP.Backspace)) { AG.show = false; closeAltar(); }
        for (const x of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE', 'Tab', 'Enter', 'Space', 'PadOK', 'Escape', 'PadBack', 'Backspace']) delete KP[x];
      } catch (e) { fail('agi', e); AG.show = false; }
    }; copy(_ai, altarInput);
    return true;
  }, 300, 100);

  // ---------- c) shorter boss death (2.4 s -> 1.6 s up to the burst) ----------
  if (M.k.death) poll(() => {
    if (typeof updateBossDeath !== 'function') return false;
    const _ub = updateBossDeath;
    updateBossDeath = function (e, dt) {
      let s = 1; try { if (e && !e.dburst && (e.bossDeath || 0) < 2.4) { s = 1.5; if (!e._m31d) { e._m31d = 1; inc('death'); } } } catch (er) { }
      return _ub.call(this, e, dt * s);
    }; copy(_ub, updateBossDeath);
    return true;
  }, 300, 100);

  // ---------- d) a line of lore under each stage card ----------
  const LORE = {
    nave: 'Dragomir knelt in this hall and swore. He rises now.',
    crypt: 'The catacombs weep for those the Brood has taken.',
    ossuary: 'Every bone here was a soldier. Some still know his name.',
    courtyard: 'The blood moon is up. Something in the hedges howls.',
    belfry: 'Each bell was cast for a dead lord. Tonight they toll.',
    arena: 'The crowd is only bones, yet it still roars for blood.',
    necropolis: 'Morwen raises what Dragomir buries. Bury it deeper.',
    kennels: 'The forges never cooled. Neither did the hounds.',
    cathedral: 'Sir Valcor kept his oath past death. So will Dragomir.',
    throne: 'The Black Reliquary hums. The Lich King knows his name.',
    abyss: 'Below the throne the dark goes on. So does Dragomir.'
  };
  const LO = M.LO = { s: null, t: 0, dur: 4.2 };
  if (M.k.lore) poll(() => {
    if (typeof stageIntro !== 'function') return false;
    const _si = stageIntro;
    stageIntro = function () {
      const r = _si.apply(this, arguments);
      try { const th = RUN.cfg.theme; const s = RUN.cfg.endless ? LORE.abyss : (LORE[th] || (/abyss/.test(th) ? LORE.abyss : null)); if (s) { LO.s = s; LO.t = 0; inc('lore'); } } catch (e) { fail('lore', e); }
      return r;
    }; copy(_si, stageIntro);
    return true;
  }, 300, 100);
  draws.push((ctx, rdt) => {
    if (!LO.s || G.state !== 'play' || G.paused) return;
    const card = window.M15 && M15.card ? M15.card() : null;
    let a, y;
    if (card && !card.sanct) {   // ride under m15c's stage card (cy 130, 96 tall) with its fade
      const t = card.t; LO.t = t; y = 184;
      a = t < 1.1 ? 0 : t < 1.5 ? (t - 1.1) / 0.4 : t > 3.5 ? Math.max(0, 1 - (t - 3.5) / 0.7) : 1;
      if (window.M64G && M64G.k.card) { y = M64G.cardGeo(card).bottom + 4; a = M64G.loreA(t, card); }   // [m64g] PT#1 rides under the compact card
    } else {
      LO.t += rdt; if (LO.t > LO.dur) { LO.s = null; return; }
      if (G.boss && G.boss.alive && G.boss.awake) return;
      y = (window.M64I && M64I.loreY) ? M64I.loreY(118) : 118; /* [m64i] lore line in the top band (?m64ilore=0) */ a = Math.max(0, Math.min(1, (LO.t - 0.35) * 3, (LO.dur - LO.t) * 1.6));
    }
    if (LO.t > 4.4) { LO.s = null; return; }
    if (a <= 0) return true;
    ctx.save(); ctx.globalAlpha = a; const w = LO.s.length * 8 + 14;
    ctx.fillStyle = 'rgba(8,0,10,0.7)'; ctx.fillRect(W / 2 - w / 2, y - 2, w, 13);
    text(ctx, LO.s, W / 2, y, '#e8c8a0', 'center'); ctx.restore();
    return true;
  });

  // ---------- e) stage 10: candelabra + crown banners instead of some bone piles ----------
  const BONEFOE = /skel|royalguard|acolyte|penitent|lich|bone|reaper|colossus/;
  function bannerTex() {
    if (Engine.tex.m31_banner) return Engine.tex.m31_banner;
    const s = Engine.tex.l_banner; if (!s) return null;
    // crop the cloth (purple + gold) out of the wall banner, hang it from a crossbar on an iron pole
    const bg = s.d[0], Wb = 40, Hb = 150, d = new Uint32Array(Wb * Hb);
    const sx0 = 14, sx1 = 50, sy0 = 4, sy1 = 124;   // cloth region in the 64x128 source
    const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < Wb && y < Hb) d[y * Wb + x] = c; };
    const IRON = 0xff2a2230, IRON2 = 0xff3e3446, GOLD = 0xff40b8f0;
    for (let y = 2; y < Hb; y++) { px(19, y, IRON); px(20, y, IRON2); }
    for (let x = 1; x < Wb - 1; x++) { px(x, 6, IRON2); px(x, 7, IRON); }
    px(0, 6, GOLD); px(Wb - 1, 6, GOLD); px(19, 1, GOLD); px(20, 1, GOLD); px(19, 0, GOLD); px(20, 0, GOLD);
    for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) {
      const v = s.d[y * s.w + x]; if ((v >>> 24) < 200 || v === bg) continue;
      const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255; if (r + g + b < 60) continue;
      px(2 + (x - sx0), 8 + (y - sy0), v);
    }
    for (let y = Hb - 6; y < Hb; y++) for (let x = 15; x < 25; x++) px(x, y, y === Hb - 6 ? IRON2 : IRON);
    return (Engine.tex.m31_banner = { w: Wb, h: Hb, d });
  }
  M.setDecor = on => { try { for (const pr of LEVEL.props) if (pr.m31was) { if (!pr.m31to) pr.m31to = pr.type; pr.type = on ? pr.m31to : pr.m31was; } } catch (e) { } return !!on; };
  if (M.k.decor) poll(() => {
    if (typeof buildStage !== 'function' || typeof collectSprites !== 'function' || !Engine.tex.l_banner) return false;
    const _bs = buildStage;
    buildStage = function () {
      const r = _bs.apply(this, arguments);
      try {
        if (RUN.on && RUN.cfg && RUN.cfg.theme === 'throne' && !(window.M20 && M20.FL && M20.FL.cur) && LEVEL && LEVEL.props) {
          bannerTex();
          const sp = (LEVEL.spawns || []).filter(s => BONEFOE.test(String(s[0])));
          let alt = 0, n = 0;
          for (const pr of LEVEL.props) {
            if (pr.type !== 'bones') continue;
            const nearFoe = sp.some(s => Math.hypot(s[1] - pr.x, s[2] - pr.y) < 7);
            const throneRoom = pr.y < 11;
            if (!nearFoe && !(throneRoom && (alt++ % 2 === 0))) continue;
            pr.m31was = 'bones'; pr.type = (n++ % 2 === 0) ? 'candelabra' : 'm31banner'; inc('decor_' + pr.type);
          }
        }
      } catch (e) { fail('decor', e); }
      return r;
    }; copy(_bs, buildStage);
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        if (S && S.push && LEVEL && LEVEL.props && Engine.tex.m31_banner) for (const pr of LEVEL.props) if (pr.type === 'm31banner') {
          if (Math.abs(pr.x - P.x) > 30 || Math.abs(pr.y - P.y) > 30) continue;
          S.push({ tex: 'm31_banner', x: pr.x, y: pr.y, z: floorAt(pr.x, pr.y), w: 0.5, h: 1.75 });
        }
      } catch (e) { fail('cs', e); }
      return S;
    }; copy(_cs, collectSprites);
    return true;
  }, 300, 100);

  // ---------- shared hooks ----------
  poll(() => {
    if (!(window.M9 && M9.on) || !window.M8DRAW) return false;
    M9.on('tick', dt => { for (const f of tick) try { f(dt); } catch (e) { fail('tick', e); } });
    M8DRAW.push(function (ctx, rdt) { rdt = Math.min(0.1, rdt || 0); let r; for (const f of draws) try { if (f(ctx, rdt)) r = true; } catch (e) { fail('draw', e); } return r; });
    return true;
  }, 300, 100);
})();
