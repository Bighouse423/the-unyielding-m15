// ===== m59: STEAM-READY MODES (owner OK t476u). Additive only: new feats go into the existing SAVE.m9.ach list, records go in a
// NEW key (tu_m59). Nothing here changes unlocks, prices, boons, the altar or combat numbers.
//   ?m59=0        -> everything off (m58 exactly)
//   ?m59ach=0     -> no new feats (the 72 older feats are unchanged either way)
//   ?m59daily=0   -> Daily Descent without score / best-time records
//   ?m59rush=0    -> no Boss Rush
//   ?m59modes=0   -> title menu keeps the old DAILY DESCENT entry (no CHALLENGES page)
// DAILY DESCENT (m12f): already one seeded run per date, the same for everyone, played with your OWN unlocks (nothing extra).
//   m59 adds a score (stages x1000 + kills x10 + elites x50 + secrets x100, win +5000 + 5 per second under 30:00) and keeps the
//   local best score and best time per day plus the all-time best.
// BOSS RUSH: unlocks after your first victory (or ?unlockall=1 for testing). A normal run with your normal loadout, difficulty and
//   boon picks, but every stage starts you at the boss gate with the stage's other foes gone, at full health (the heal between
//   bosses). All 10 bosses back to back. No shards are banked from a rush, it does not count as a victory or a stage record,
//   and it is not written to run history. Local best time kept.
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m59');
  const M = window.M59 = { on: !off, k: { ach: !off && !z('m59ach'), daily: !off && !z('m59daily'), rush: !off && !z('m59rush'), modes: !off && !z('m59modes') }, n: { ach: 0, retro: 0, prep: 0, rushDone: 0, dailyRec: 0 }, err: [], hooks: {}, added: [] };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  if (off) return;
  const KEY = 'tu_m59';
  const load = () => { let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } s = s && typeof s === 'object' ? s : {}; s.v = 1; s.daily = s.daily || {}; s.dailyBest = s.dailyBest || null; s.rush = s.rush || { best: 0, runs: 0, wins: 0, bestN: 0 }; return s; };
  const R = M.rec = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) { } };
  const pad = n => String(n).padStart(2, '0');
  const fmt = s => { s = Math.max(0, s | 0); return ((s / 60) | 0) + ':' + pad(s % 60); };
  M.fmt = fmt;
  const runT = () => ((RUN.time || 0) + (G.time || 0));
  const unlockedRush = () => /[?&]unlockall=1/.test(Q) || !!(SAVE && ((SAVE.stats && SAVE.stats.wins) || (SAVE.best && SAVE.best.win))) || !!(window.ACH && ACH.has && ACH.has('win'));
  M.rushOpen = unlockedRush;

  // ---------- 1) feats ----------
  const title = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  function hookAch() {
    if (!M.k.ach) return true;
    if (!window.ACH || !ACH.list || typeof ALTAR === 'undefined' || typeof UPG === 'undefined' || !window.M9 || !M9.on) return false;
    if (ACH.m59) return true;
    const add = (id, n, d) => { if (!ACH.list.some(a => a.id === id)) { ACH.list.push({ id, n, d }); M.added.push(id); } };
    add('m59_flawless', 'UNSCATHED', 'Defeat a boss without taking damage in the fight.');
    const wl = ALTAR.items.filter(it => it.tab === 0);
    for (const it of wl) { const u = UPG.find(q => q.id === it.id); if (!u) continue; add('m59_w_' + it.id, 'ARMED: ' + u.name, 'Unlock the ' + title(u.name) + ' at the altar.'); }
    add('m59_armory', 'THE FULL ARMORY', 'Unlock every weapon at the altar.');
    add('m59_daily', 'DAILY DEVOTION', 'Clear a stage in the Daily Descent.');
    add('m59_dailywin', 'THE SAME DAWN', 'Win a Daily Descent.');
    add('m59_rush', 'THE GAUNTLET', 'Complete the Boss Rush.');
    add('m59_rushfast', 'NO REST FOR THE WICKED', 'Complete the Boss Rush in under 15:00.');
    if (window.M12 && M12.STEAM) for (const id of M.added) M12.STEAM.map[id] = 'TU_' + id.toUpperCase();
    const S = () => SAVE.m9;
    // weapons already owned are credited silently (no popup flood), like the m9 retro pass
    let n = 0; for (const it of wl) { const id = 'm59_w_' + it.id; if (SAVE.unl && SAVE.unl[it.id] && !S().ach[id] && ACH.list.some(a => a.id === id)) { S().ach[id] = Date.now(); n++; } }
    if (wl.length && wl.every(it => SAVE.unl && SAVE.unl[it.id]) && !S().ach.m59_armory) { S().ach.m59_armory = Date.now(); n++; }
    if (n) { M.n.retro = n; M9.write(); }
    let acc = 0;
    M9.on('tick', dt => {
      acc += dt || 0; if (acc < 0.5) return; acc = 0;
      try {
        for (const it of wl) if (SAVE.unl && SAVE.unl[it.id] && !ACH.has('m59_w_' + it.id)) { ACH.unlock('m59_w_' + it.id); M.n.ach++; }
        if (wl.length && wl.every(it => SAVE.unl && SAVE.unl[it.id])) ACH.unlock('m59_armory');
        if (RUN.on && RUN.m9 && G.boss && G.boss.alive && G.boss.awake && !G.boss.hidden && (!RUN.m59bt || RUN.m59bt.e !== G.boss)) RUN.m59bt = { e: G.boss, t0: RUN.m9.taken };
      } catch (e) { fail('tick', e); }
    });
    M9.on('kill', e => { try { const b = RUN.m59bt; if (b && b.e === e && e.d && e.d.boss && RUN.m9 && RUN.m9.taken === b.t0) { ACH.unlock('m59_flawless'); M.n.ach++; } } catch (er) { fail('kill', er); } });
    ACH.m59 = 1; return true;
  }
  // tiny alt for hub-time checks (altar purchases happen in the Chapel, where RUN.on is false but ticks still run)

  // ---------- 2) daily records ----------
  function score() {
    const won = !!RUN.won, st = RUN.stage | 0, cleared = won ? 10 : Math.max(0, st - 1), t = runT();
    return Math.max(0, Math.round(cleared * 1000 + ((RUN.kills | 0) + (G.kills | 0)) * 10 + (RUN.elites | 0) * 50 + (RUN.secrets | 0) * 100 + (won ? 5000 + Math.max(0, 1800 - t) * 5 : 0)));
  }
  M.score = score;
  function recDaily() {
    if (!M.k.daily || !RUN.m12daily || RUN.m59drec || RUN.m59rush) return;
    RUN.m59drec = true;
    const key = RUN.m12daily, sc = score(), t = runT() | 0, won = !!RUN.won, d = R.daily[key] || { score: 0, time: 0, tries: 0, won: false };
    d.tries++; const newS = sc > d.score; if (newS) d.score = sc; let newT = false; if (won && (!d.time || t < d.time)) { d.time = t; newT = true; } d.won = d.won || won;
    R.daily[key] = d; if (!R.dailyBest || sc > R.dailyBest.score) R.dailyBest = { score: sc, key };
    const ks = Object.keys(R.daily).sort(); while (ks.length > 60) delete R.daily[ks.shift()];   // keep the last 60 days
    save(); RUN.m59d = { sc, t, won, newS, newT, best: d.score, bestT: d.time }; M.n.dailyRec++;
    if (won && M.k.ach && window.ACH) ACH.unlock('m59_dailywin');
  }

  // ---------- 3) boss rush ----------
  function prep() {
    if (!RUN.m59rush || G.state !== 'play' || RUN.hub) return false;
    const c = LEVEL.checkpoints && LEVEL.checkpoints[1]; if (!c) return false;
    G.enemies = G.enemies.filter(e => (e.d && e.d.boss) || e === G.boss);
    G.checkpoint = 1; GAME.tp(c.x, c.y, c.ang); P.hp = P.maxhp; if (P.maxmana) P.mana = P.maxmana;
    RUN.m59rush.st = RUN.stage | 0; M.n.prep++; return true;
  }
  const prepSoon = () => { let n = 0; const iv = setInterval(() => { try { if (prep() || ++n > 40) clearInterval(iv); } catch (e) { fail('prep', e); clearInterval(iv); } }, 100); };
  M.startRush = function () {
    if (!M.k.rush || !unlockedRush()) return false;
    try { if (window.M12 && M12.D && M12.D.on) { if (M12.D.orig) Math.random = M12.D.orig; M12.D.orig = null; M12.D.on = false; } } catch (e) { }
    newRun(); RUN.m59rush = { t0: 0, st: 1 }; RUN.m12rec = true;   // m12f history skips rush runs
    R.rush.runs++; save(); prepSoon();
    setTimeout(() => { try { if (RUN.m59rush && G.state === 'play') toast('BOSS RUSH', 'Ten bosses. A full heal between each. No shards.', '#ff8090', 4); } catch (e) { } }, 1200);
    return true;
  };
  function finishRush() {
    const t = runT() | 0, r = R.rush; r.wins++; const nb = !r.best || t < r.best; if (nb) r.best = t; r.bestN = 10; save();
    RUN.m59r = { t, nb, best: r.best, done: true }; M.n.rushDone++;
    if (M.k.ach && window.ACH) { ACH.unlock('m59_rush'); if (t < 900) ACH.unlock('m59_rushfast'); }
    RUN.shardsRun = 0; RUN.won = false; startResults();
  }
  function hookRun() {
    if (typeof nextStage !== 'function' || typeof startResults !== 'function' || typeof startWin !== 'function' || !startWin._m58 && window.M58 && M58.k && M58.k.ending) return false;
    if (nextStage._m59) return true;
    const _ns = nextStage, _sr = startResults, _sw = startWin;
    nextStage = function () {
      const r = _ns.apply(this, arguments);
      try {
        if (RUN.m59rush) prepSoon();
        if (RUN.m12daily && (RUN.stage | 0) >= 2 && M.k.ach && window.ACH) ACH.unlock('m59_daily');
      } catch (e) { fail('ns', e); }
      return r;
    };
    startResults = function () {
      try {
        if (RUN.m59rush) { RUN.shardsRun = 0; if (!RUN.m59r) { const st = RUN.stage | 0; RUN.m59r = { t: runT() | 0, done: false, st }; R.rush.bestN = Math.max(R.rush.bestN || 0, st - 1); save(); } }
        else recDaily();
      } catch (e) { fail('sr', e); }
      return _sr.apply(this, arguments);
    };
    startWin = function () {
      if (RUN.m59rush && M.k.rush) { try { return finishRush(); } catch (e) { fail('rushwin', e); } }
      try { recDaily(); } catch (e) { fail('win', e); }
      return _sw.apply(this, arguments);
    };
    for (const [w, o] of [[nextStage, _ns], [startResults, _sr], [startWin, _sw]]) for (const k of Object.keys(o)) try { w[k] = o[k]; } catch (e) { }
    nextStage._m59 = startResults._m59 = startWin._m59 = 1; return true;
  }
  // rush banks nothing: the failed-run depth tithe (m19econ) and any shards picked up are dropped
  function hookBank() {
    if (typeof bankRun !== 'function') return false; if (bankRun._m59) return true;
    const _b = bankRun;
    bankRun = function () {
      if (!RUN.m59rush) return _b.apply(this, arguments);
      const s0 = SAVE.shards, t0 = SAVE.stats.shards; const r = _b.apply(this, arguments);
      try { SAVE.shards = s0; SAVE.stats.shards = t0; RUN.banked = 0; RUN.shardsRun = 0; writeSave(); } catch (e) { fail('bank', e); }
      return r;
    };
    for (const k of Object.keys(_b)) try { bankRun[k] = _b[k]; } catch (e) { } bankRun._m59 = 1; return true;
  }
  // a new normal run / daily / chapel clears the rush tag
  function hookNew() {
    if (typeof newRun !== 'function' || newRun._m59) return typeof newRun === 'function';
    const _nr = newRun; newRun = function () { RUN.m59rush = null; RUN.m59r = null; RUN.m59d = null; RUN.m59drec = false; RUN.m59bt = null; return _nr.apply(this, arguments); };
    for (const k of Object.keys(_nr)) try { newRun[k] = _nr[k]; } catch (e) { } newRun._m59 = 1; return true;
  }

  // ---------- 4) results lines ----------
  function hookDraw() {
    if (!window.M8DRAW) return false; if (M.drawOn) return true;
    M8DRAW.push(function (ctx) {
      if (G.state !== 'results' || (window.OPT && OPT.open) || RUN.winScreen) return false;
      if (RUN.m59r) {
        const r = RUN.m59r;
        if (r.done) { ctx.fillStyle = 'rgb(18,4,10)'; ctx.fillRect(40, 4, W - 80, 70); text(ctx, 'THE GAUNTLET IS RUN', W / 2, 16, '#ffe080', 'center', 2); text(ctx, 'ALL TEN BOSSES FELL', W / 2, 44, '#ff9ab0', 'center'); text(ctx, 'BOSS RUSH - NO SHARDS BANKED', W / 2, 58, '#a090b0', 'center'); }
        text(ctx, r.done ? 'BOSS RUSH  ' + fmt(r.t) + (r.nb ? '  NEW BEST' : '  BEST ' + fmt(r.best)) : 'BOSS RUSH  FELL AT BOSS ' + r.st + '  -  ' + fmt(r.t), W / 2, 226, r.done ? '#ffe080' : '#ff9a80', 'center'); return true;
      }
      if (RUN.m59d && M.k.daily) { const d = RUN.m59d; text(ctx, 'DAILY SCORE ' + d.sc + (d.newS ? '  NEW BEST' : '  BEST ' + d.best) + (d.won ? '   TIME ' + fmt(d.t) + (d.newT ? ' (BEST)' : '  BEST ' + fmt(d.bestT)) : ''), W / 2, 226, '#a0ffb0', 'center'); return true; }
      return false;
    });
    M.drawOn = 1; return true;
  }

  // ---------- 5) CHALLENGES page on the title ----------
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  M.dayKey = dayKey;
  function openModes() { const u = M9.ui; u.kind = 'm59modes'; u.t = 0; u.sel = u.sel || 0; u.then = null; OPT.open = true; OPT.page = 'm9'; OPT.from = 'title'; OPT.anim = 0; releaseAll && releaseAll(); }
  M.openModes = openModes;
  function modesInput(rdt) {
    const u = M9.ui; u.t += rdt; const n = M.k.rush ? 2 : 1;
    if (KP.ArrowUp || KP.KeyW || KP.PadUp) u.sel = (u.sel + n - 1) % n;
    if (KP.ArrowDown || KP.KeyS || KP.PadDown) u.sel = (u.sel + 1) % n;
    if ((KP.Escape || KP.PadBack || KP.Backspace) && u.t > 0.15) { M9.closeUI(); return; }
    if ((KP.Enter || KP.Space || KP.PadOK || MBP[0]) && u.t > 0.2) {
      if (u.sel === 0) { M9.closeUI(); M12.startDaily(); return; }
      if (!unlockedRush()) { u.msg = 'DESTROY THE LICH KING TO UNLOCK'; u.msgT = 2; try { SFX.play('clink', 0.3); } catch (e) { } return; }
      M9.closeUI(); M.startRush();
    }
    if (u.msgT > 0) u.msgT -= rdt;
  }
  function modesDraw(ctx) {
    const u = M9.ui, today = dayKey(), d = R.daily[today];
    ctx.fillStyle = 'rgba(8,2,14,0.94)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e0b850'; ctx.fillRect(40, 30, W - 80, 1); ctx.fillRect(40, 236, W - 80, 1);
    text(ctx, 'CHALLENGES', W / 2, 12, '#ffe080', 'center', 2);
    const box = (i, y, h, head, lines) => {
      const on = u.sel === i; ctx.fillStyle = on ? 'rgba(160,80,255,0.28)' : 'rgba(40,20,60,0.5)'; ctx.fillRect(28, y, W - 56, h);
      ctx.fillStyle = on ? '#ffe080' : '#6a5a80'; ctx.fillRect(28, y, 2, h);
      text(ctx, (on ? '> ' : '') + head, 40, y + 6, on ? '#ffe080' : '#d8c8f0', 'left', 1);
      let yy = y + 20; for (const [s, c] of lines) { text(ctx, s, 48, yy, c, 'left'); yy += 11; }
    };
    box(0, 40, 88, 'DAILY DESCENT   ' + today, [
      ['One seeded descent a day, the same for all.', '#c0a0ff'],
      ['Baron difficulty, your own unlocks.', '#a090b0'],
      ['TODAY: ' + (d ? 'BEST SCORE ' + d.score + (d.won ? '  BEST TIME ' + fmt(d.time) : '') + '  (' + d.tries + (d.tries > 1 ? ' TRIES)' : ' TRY)') : 'NOT ATTEMPTED'), '#a0ffb0'],
      ['ALL-TIME BEST: ' + (R.dailyBest ? R.dailyBest.score + '  (' + R.dailyBest.key + ')' : '-'), '#ffd848'],
    ]);
    if (M.k.rush) {
      const open = unlockedRush(), r = R.rush;
      box(1, 136, 88, 'BOSS RUSH' + (open ? '' : '   [LOCKED]'), open ? [
        ['All ten bosses back to back, full heal between.', '#c0a0ff'],
        ['Your loadout and boons. No shards banked.', '#a090b0'],
        ['BEST TIME: ' + (r.best ? fmt(r.best) : '-') + '   CLEARS: ' + (r.wins | 0) + '   RUNS: ' + (r.runs | 0), '#ffd848'],
        ['FURTHEST: ' + (r.wins ? 'ALL 10 BOSSES' : (r.bestN | 0) + ' OF 10 BOSSES'), '#a0ffb0'],
      ] : [
        ['All ten bosses back to back, full heal between.', '#c0a0ff'],
        ['Destroy the Lich King to unlock.', '#ff9a80'],
      ]);
    }
    if (u.msgT > 0) text(ctx, u.msg, W / 2, 244, '#ff9a80', 'center');
    else text(ctx, G.inputMode === 'pad' ? 'D-PAD choose   CROSS start   CIRCLE back' : 'UP/DOWN choose   ENTER start   ESC back', W / 2, 244, '#8070a8', 'center');
  }
  function hookModes() {
    if (!M.k.modes) return true;
    if (!window.M12 || !M12.MENU || !window.M9 || !M9.ui || typeof M9.codexDraw !== 'function' || !M12.menuAct || !M12.startDaily) return false;
    if (M9.codexDraw._m59) return true;
    const i = M12.MENU.findIndex(m => m.id === 'daily');
    if (i >= 0) M12.MENU[i] = { id: 'm59modes', l: 'CHALLENGES' }; else { const j = M12.MENU.findIndex(m => m.id === 'play'); M12.MENU.splice(j + 1, 0, { id: 'm59modes', l: 'CHALLENGES' }); }
    const _act = M12.menuAct; M12.menuAct = function (id) { if (id === 'm59modes') { openModes(); return; } return _act.apply(this, arguments); };
    const _d = M9.codexDraw, _i = M9.codexInput;
    M9.codexDraw = function (ctx) { if (M9.ui.kind === 'm59modes') { try { return modesDraw(ctx); } catch (e) { fail('mdraw', e); M9.closeUI(); return; } } return _d.apply(this, arguments); };
    M9.codexInput = function (rdt) { if (M9.ui.kind === 'm59modes') { try { return modesInput(rdt); } catch (e) { fail('minput', e); M9.closeUI(); return; } } return _i.apply(this, arguments); };
    M9.codexDraw._m59 = 1; return true;
  }
  // m20i / m21w may re-add or strip the 'daily' entry later; keep CHALLENGES in its place
  function keepMenu() { if (!M.k.modes || !window.M12 || !M12.MENU) return; const i = M12.MENU.findIndex(m => m.id === 'daily'); if (i >= 0) { if (M12.MENU.some(m => m.id === 'm59modes')) M12.MENU.splice(i, 1); else M12.MENU[i] = { id: 'm59modes', l: 'CHALLENGES' }; } }
  M.keepMenu = keepMenu;

  // ---------- 6) boss practice links (debug runs only; nothing happens without the params). Kill: ?m59boss=0 ----------
  //   ?stage=8&kit=forge&gofloor=s8u          -> straight into that stage's side floor (any s1u..s10d; s9c stays with m39)
  //   ...&goboss=1                            -> at the boss: floor boss (with gofloor) or the stage's boss gate, other foes cleared
  M.k.boss = !z('m59boss');
  const GF = (Q.match(/[?&]gofloor=(s\d+[udc])(&|$)/) || [])[1] || null, GB = /[?&]goboss=1(&|$)/.test(Q);
  M.dbg = { gf: GF, gb: GB, entered: 0, placed: 0, why: '' };
  function practice() {
    if (!window.DEBUGRUN || !M.k.boss || (!GF && !GB)) return;
    const want = DEBUGRUN.stage; let t = 0;
    const iv = setInterval(() => {
      try {
        if (++t > 300) { clearInterval(iv); M.dbg.why = 'timeout'; return; }
        if (typeof RUN === 'undefined' || !RUN.on || RUN.hub || G.state !== 'play' || (RUN.stage | 0) !== want) return;
        const FL = window.M20 && M20.FL;
        if (GF && GF !== 's9c') {
          if (!FL) return;
          if (!FL.cur) {
            const F = RUN.floors; if (F && Array.isArray(F.open) && !F.open.includes(GF)) F.open.push(GF);
            let e = (FL.ents || []).find(x => x.id === GF);
            if (!e && FL.placeEntrances) { FL.placeEntrances(); e = (FL.ents || []).find(x => x.id === GF); }
            if (!e) { M.dbg.why = 'noent'; return; }
            e.state = 'open'; P.x = e.x; P.y = e.y;
            if (FL.enter(GF) === true) M.dbg.entered++;
            return;
          }
          if (!GB) { clearInterval(iv); return; }
          const b = FL.boss; if (!b || !b.alive) return;
          G.enemies = G.enemies.filter(q => q === b || (q.d && q.d.boss)); G.projectiles.length = 0;
          let x = b.x + 4.5, y = b.y; if (isSolid(cellAt(x, y))) { x = b.x; y = b.y + 4.5; } if (isSolid(cellAt(x, y))) { x = b.x - 4.5; y = b.y; }
          if (window.M60 && M60.k && M60.k.fall && M60.safeNear) { const f = M60.safeNear(b.x, b.y, 4.5); if (f) { x = f[0]; y = f[1]; } }
          GAME.tp(x, y, Math.atan2(b.y - y, b.x - x)); if (window.M60 && M60.setSafe) M60.setSafe(); P.hp = P.maxhp; M.dbg.placed++; clearInterval(iv); return;
        }
        if (GF === 's9c' && !GB) { clearInterval(iv); return; }
        if (GF === 's9c') { if (!FL || !FL.cur) return; const b = FL.boss; if (!b) return; G.enemies = G.enemies.filter(q => q === b || (q.d && q.d.boss)); GAME.tp(b.x + 4.5, b.y, Math.PI); M.dbg.placed++; clearInterval(iv); return; }
        if (GB) {
          const c = LEVEL.checkpoints && LEVEL.checkpoints[1]; if (!c) return;
          G.enemies = G.enemies.filter(e => (e.d && e.d.boss) || e === G.boss);
          G.checkpoint = 1; GAME.tp(c.x, c.y, c.ang); if (window.M60 && M60.setSafe) M60.setSafe(); P.hp = P.maxhp; M.dbg.placed++; clearInterval(iv);
          setTimeout(() => { try { toast('BOSS PRACTICE', 'The gate is ahead. Progress is NOT saved.', '#80ffb0', 3); } catch (e) { } }, 300);
        }
      } catch (e) { fail('practice', e); clearInterval(iv); }
    }, 200);
  }
  try { practice(); } catch (e) { fail('practice0', e); }

  // ---------- 7) GIBS (t489u "body chunks still too big, especially in the abyss ... fizzle out after a few seconds"). Kill: ?m58gib=0 ----------
  // Visual only. Every gib / body piece from every spawn path (gibs(), boss bursts, stone/bone bursts, pooled m20m gibs, Abyss) is
  // spawned smaller (gibs x0.7, pieces x0.65, Abyss stages another x0.8; hard caps gib 0.15, piece 0.55 world units). Once a chunk
  // comes to rest it shrinks and fades out after ~0.8 s over 2.2 s (a chunk still flying after 3 s does the same), so ~3-4 s total.
  // Blood decals on floors/walls stay. BLOOD AMOUNT still sets how many chunks spawn (m37).
  M.k.gib = !z('m58gib');
  function hookGib() {
    if (!M.k.gib) return true;
    if (typeof updateParticles !== 'function' || !G || !G.particles) return false; if (updateParticles._m59) return true;
    const _u = updateParticles;
    updateParticles = function (dt) {
      const r = _u.apply(this, arguments);
      try {
        const ab = !!(RUN && RUN.on && RUN.cfg && RUN.cfg.abyss), d = dt || 0;
        for (const p of G.particles) {
          if (p.k !== 'gib' && p.k !== 'piece') continue;
          let m = p.m58;
          if (!m || p.life > m.L + 0.01) {   // new (or a pooled object reused)
            let k = (p.k === 'gib' ? 0.7 : 0.65) * (ab ? 0.8 : 1);
            const w = p.w || 0, h = p.h || w;
            if (p.k === 'gib') { if (w * k > 0.15) k = 0.15 / w; } else { const mx = Math.max(w, h); if (mx * k > 0.55) k = 0.55 / mx; }
            m = p.m58 = { w: w * k, h: h * k, t: 0, rt: -1, L: p.life }; p.w = m.w; if (p.h !== undefined) p.h = m.h; M.n.gib = (M.n.gib || 0) + 1;
          }
          m.t += d; if (p.rest && m.rt < 0) m.rt = m.t;
          const s0 = m.rt >= 0 ? m.t - m.rt - 0.8 : m.t - 3.0;
          if (s0 > 0) {
            const f = Math.max(0, 1 - s0 / 2.2);
            if (f <= 0) { p.life = 0; m.L = 0; continue; }
            const sc = 0.3 + 0.7 * f; p.w = m.w * sc; if (p.h !== undefined) p.h = m.h * sc; if (p.k === 'gib') p.fade = Math.min(p.fade === undefined ? 1 : p.fade, f);
          }
          m.L = p.life;
        }
      } catch (e) { fail('gib', e); }
      return r;
    };
    for (const k of Object.keys(_u)) try { updateParticles[k] = _u[k]; } catch (e) { } updateParticles._m59 = 1;
    // lying bodies (collapsed / dismembered corpses of normal foes) fizzle too: after 1.4 s they shrink and fade over 2.2 s.
    // Visual only: the enemy object is untouched (shades / reassembly / counters still see it). Bosses and bone piles keep their own look.
    if (typeof enemyVisual === 'function' && !enemyVisual._m59) {
      const _e = enemyVisual;
      enemyVisual = function (e) {
        const v = _e.apply(this, arguments);
        try {
          if (v && e && e.dead && !(e.d && e.d.boss) && (e.deathType === 'collapse' || e.deathType === 'dismember')) {
            const s0 = (e.deathT || 0) - 1.4;
            if (s0 > 0) { const f = 1 - s0 / 2.2; if (f <= 0) return null; const sc = 0.35 + 0.65 * f; v.w *= sc; v.h *= sc; v.alpha = (v.alpha === undefined ? 1 : v.alpha) * f; }
          }
        } catch (er) { fail('body', er); }
        return v;
      };
      for (const k of Object.keys(_e)) try { enemyVisual[k] = _e[k]; } catch (er) { } enemyVisual._m59 = 1; if (window.GAME && GAME.dbg) GAME.dbg.enemyVisual = enemyVisual;
    }
    return true;
  }

  const todo = [['ach', hookAch], ['run', hookRun], ['new', hookNew], ['bank', hookBank], ['gib', hookGib], ['draw', hookDraw], ['modes', hookModes]];
  const tick = () => { for (const [k, f] of todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  tick(); let tries = 0; const iv = setInterval(() => { tick(); try { keepMenu(); } catch (e) { } if ((++tries > 80 && todo.every(([k]) => M.hooks[k])) || tries > 400) { clearInterval(iv); setInterval(() => { try { keepMenu(); } catch (e) { } }, 400); } }, 80);
})();
