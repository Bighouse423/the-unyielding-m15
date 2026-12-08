// ===== fndD (slice D): secrets checklist in the Codex, Ansel's Act II saved, 4 side-room feats, a secrets tally card before Ansel's goodbye on stage 10.
// Master ?fndD=0 = the pin (0a9a7ecc): this file does nothing and the new save fields (SAVE.exp.fd) are never read or written (old / new saves load the same).
//   ?fndDcodex=0  Codex RECORD tab gets a second page (DOWN / UP flips it; the tab strip, fonts and layout are unchanged): per stage KEY, PUZZLE, REST, SECRETS found/total, "???" until found
//   ?fndDact2=0   Ansel's mid-story progress (the stage-4 errand, Act II bells) is saved in SAVE.exp (acts, fd) and SAVE.m20.flags, so a new run / reload keeps it
//   ?fndDfeats=0  4 feats: EVERY RIDDLE, KEYRING, NOTHING HIDDEN, STEADY FEET (existing feat list, popup and Codex look)
//   ?fndDtally=0  stage 10: a stage-card style "your secrets" card (found X of Y, simple words) before Ansel says goodbye
// Level data, foes, boss, HP and the weapon gating are never touched. No new assets.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndD');
  const M = window.FNDD = { on: !off, k: {}, n: {}, err: [], v: 'fndDa' };
  for (const k of ['codex', 'act2', 'feats', 'tally']) M.k[k] = !off && !z('fndD' + k);
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 600)) setTimeout(go, 100); }; setTimeout(go, 3500); };
  const DBG = () => typeof DEBUGRUN !== 'undefined' && !!window.DEBUGRUN;
  const obj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const write = () => { try { if (typeof writeSave === 'function') writeSave(); } catch (e) { } };

  // ---------- save: SAVE.exp.fd (additive, optional; old saves simply do not have it) ----------
  function fdGet(create) {
    try {
      if (typeof SAVE === 'undefined') return null; let e = SAVE.exp;
      if (!obj(e)) { if (!create) return null; e = SAVE.exp = { acts: 0, vaults: {}, lore: {}, rows: {} }; }
      if (!obj(e.rows)) { if (!create) return null; e.rows = {}; }
      let f = e.fd; if (!obj(f)) { if (!create) return null; f = e.fd = {}; }
      for (const k of ['sec', 'rest']) if (!obj(f[k])) { if (!create) f[k] = {}; else f[k] = {}; }
      f.v = 1; return f;
    } catch (er) { fail('fd', er); return null; }
  }
  const rowsOf = n => { try { const e = SAVE.exp; const r = obj(e) && obj(e.rows) ? e.rows['s' + n] : null; return obj(r) ? r : {}; } catch (e) { return {}; } };
  function stageInfo(n) {   // what the checklist shows for stage n
    const r = rowsOf(n), f = fdGet(false) || { sec: {}, rest: {} }, has = n >= 3 && n <= 10;
    const sec = obj(f.sec) && obj(f.sec['s' + n]) ? f.sec['s' + n] : null;
    return { has, key: has && !!r.key, puz: has && !!(r.order || r.dial || r.run), rest: has && !!((obj(f.rest) && f.rest['s' + n]) || r.vault), sf: sec ? sec.f | 0 : 0, st: sec ? sec.t | 0 : 0, seen: !!sec };
  }
  M.stageInfo = stageInfo; M.cl = () => cl;
  const exS = () => { try { const E = (typeof LEVEL !== 'undefined') && LEVEL.exp01; if (!E || E.MW !== MW) return null; if (window.M20 && M20.FL && M20.FL.cur) return null; return E; } catch (e) { return null; } };
  const runOk = () => { try { return !!(window.RUN && RUN.on && !RUN.hub && G.state === 'play' && !DBG() && (RUN.stage | 0) >= 1 && (RUN.stage | 0) <= 10 && !(RUN.cfg && RUN.cfg.abyss)); } catch (e) { return false; } };

  // ---------- 1. Codex: RECORD page 2 ----------
  const PX = 20, PY = 8, PH_ = () => H - 16, CY = PY + 42, RH = 13;
  function pageData() {
    const rows = []; let found = 0, total = 0;
    for (let n = 1; n <= 10; n++) { const i = stageInfo(n); rows.push(Object.assign({ n }, i)); if (i.has) { total += 3; found += (i.key ? 1 : 0) + (i.puz ? 1 : 0) + (i.rest ? 1 : 0); } if (i.seen) { total += i.st; found += Math.min(i.sf, i.st); } }
    return { rows, found, total };
  }
  function drawPage(ctx) {
    const PW = W - 40, cx = PX + 12, PH = PH_(), D = pageData(), fb = (s, x, y, w, col, al) => fitBlock(ctx, s, x, y, w, 9, col, al || 'left');
    text(ctx, D.found + ' / ' + D.total + ' FOUND', PX + PW - 14, PY + 7, '#80ffb0', 'right');
    const X = [cx + 6, cx + 94, cx + 150, cx + 228, cx + 296];
    ['STAGE', 'KEY', 'PUZZLE ROOM', 'REST ROOM', 'SECRETS'].forEach((s, i) => fb(s, X[i], CY, i === 2 ? 74 : 66, '#f0c040'));
    D.rows.forEach((r, j) => {
      const y = CY + (j + 1) * RH;
      fb('STAGE ' + r.n, X[0], y, 84, '#e8e0f0');
      const cell = (ok, x) => { if (!r.has) fb('-', x, y, 40, '#806890'); else if (ok) fb('1 / 1', x, y, 60, '#80ffb0'); else fb('???', x, y, 60, '#806890'); };
      cell(r.key, X[1]); cell(r.puz, X[2]); cell(r.rest, X[3]);
      if (!r.seen) fb('???', X[4], y, 70, '#806890'); else fb(r.sf + ' / ' + r.st, X[4], y, 70, r.st && r.sf >= r.st ? '#80ffb0' : r.sf ? '#ffffff' : '#a090b0');
    });
    const f = fdGet(false), acts = obj(SAVE.exp) ? SAVE.exp.acts | 0 : 0, a2 = acts >= 2 || !!(f && f.act2);
    fb('ANSEL   ACT I  ' + (acts >= 1 ? 'DONE' : '???') + '    ACT II  ' + (a2 ? 'DONE' : '???'), cx + 6, CY + 11 * RH + 5, PW - 40, acts >= 1 ? '#b8e8ff' : '#806890');
    fb('Rooms hide on stages 3 to 10. ??? means not found yet.', cx + 6, CY + 12 * RH + 7, PW - 40, '#806890');
    text(ctx, 'UP - BACK TO RECORD', W / 2, PY + PH - 28, '#806890', 'center');
  }
  poll(() => {
    if (!M.k.codex) return true; if (!window.M9 || !M9.ui || typeof M9.codexDraw !== 'function' || typeof M9.codexInput !== 'function' || typeof M9.openCodex !== 'function') return false;
    if (M9.codexDraw._fndD) return true;
    const UI = M9.ui, isRec = () => !!(M9.TABS && M9.TABS[UI.tab] === 'RECORD');
    const _d = M9.codexDraw, _i = M9.codexInput, _o = M9.openCodex;
    M9.openCodex = function () { UI.fndDpg = 0; return _o.apply(this, arguments); }; cp(_o, M9.openCodex);
    M9.codexInput = function () {
      try {
        if (UI.kind === 'codex' && isRec()) { if (KP.ArrowDown || KP.KeyS || KP.ArrowUp || KP.KeyW) { UI.fndDpg = (KP.ArrowDown || KP.KeyS) ? 1 : 0; delete KP.ArrowDown; delete KP.KeyS; delete KP.ArrowUp; delete KP.KeyW; try { SFX.play('clink', 0.25); } catch (e) { } cnt('flip'); } }
        else UI.fndDpg = 0;
      } catch (e) { fail('in', e); }
      return _i.apply(this, arguments);
    }; cp(_i, M9.codexInput);
    M9.codexDraw = function (ctx) {
      let page2 = false; try { page2 = UI.kind === 'codex' && isRec() && UI.fndDpg === 1; } catch (e) { }
      if (!page2) {
        const r = _d.apply(this, arguments);
        try { if (UI.kind === 'codex' && isRec()) { ctx.save(); text(ctx, 'DOWN - SECRETS', W / 2, PY + PH_() - 28, '#806890', 'center'); ctx.restore(); } } catch (e) { fail('hint', e); }
        return r;
      }
      // page 2: run the original (frame, title, tabs, footer) with its body text muted, then draw the checklist in the same fonts
      const _t = text, _f = fitBlock, y0 = CY - 6, y1 = PY + PH_() - 18;
      const mute = y => typeof y === 'number' && y >= y0 && y < y1;
      text = function (c, s, x, y) { if (mute(y)) return; return _t.apply(this, arguments); };
      fitBlock = function (c, s, x, y) { if (mute(y)) return; return _f.apply(this, arguments); };
      let r; try { r = _d.apply(this, arguments); } finally { text = _t; fitBlock = _f; }
      try { const a = 0.35 + 0.65 * OPT.anim; ctx.save(); ctx.globalAlpha = a; drawPage(ctx); ctx.restore(); cnt('page2'); } catch (e) { fail('draw', e); }
      return r;
    }; M9.codexDraw._fndD = 1; cp(_d, M9.codexDraw); M9.codexDraw._fndD = 1; return true;
  });

  // ---------- 2-4. tracking (rest room found, secrets per stage, run log), Ansel acts, feats ----------
  const FEATS = [['fd_riddles', 'EVERY RIDDLE', 'Solve every puzzle room, stages 3-10.'], ['fd_keyring', 'KEYRING', 'Find all 8 iron keys in one run.'], ['fd_nohide', 'NOTHING HIDDEN', 'Find every secret on a stage.'], ['fd_steady', 'STEADY FEET', 'Fetch a key from a climb, unhurt.']];
  poll(() => {
    if (!M.k.feats) return true; if (!window.ACH || !ACH.list) return false;
    for (const [id, n, d] of FEATS) if (!ACH.list.some(a => a.id === id)) ACH.list.push({ id, n, d });
    try { if (window.M12 && M12.STEAM && M12.STEAM.map) for (const [id] of FEATS) if (!M12.STEAM.map[id]) M12.STEAM.map[id] = 'TU_' + id.toUpperCase(); } catch (e) { }
    M._feats = 1; return true;
  });
  const unlock = id => { try { if (M._feats && window.ACH && ACH.unlock && !ACH.has(id)) { ACH.unlock(id); cnt('ach_' + id); } } catch (e) { fail('ach', e); } };
  let acc = 0, lastHp = 0, lastSt = -1, cl = null;
  const runLog = () => { if (!obj(RUN.fndD) || RUN.fndD.seed !== RUN.seed) RUN.fndD = { seed: RUN.seed, k: {}, p: {}, r: {}, s: {}, t: {} }; return RUN.fndD; };
  function track(dt) {
    if (!runOk()) { lastSt = -1; return; }
    const st = RUN.stage | 0, S = exS(), E = (window.EXP01 && EXP01.ex) ? EXP01.ex() : null, L = runLog();
    if (st !== lastSt) { lastSt = st; cl = null; }
    // hidden walls / secrets of this stage
    try {
      if (typeof LEVEL !== 'undefined' && LEVEL.secrets && LEVEL.secrets.length && !(window.M20 && M20.FL && M20.FL.cur)) {
        const t = LEVEL.secrets.length, f = LEVEL.secrets.filter(s => s.found).length;
        if (f > (L.s[st] | 0) || L.t[st] !== t) { L.s[st] = Math.max(f, L.s[st] | 0); L.t[st] = t; }
        const F = fdGet(true), c = F && F.sec['s' + st];
        if (F && (!c || (c.f | 0) < f || (c.t | 0) !== t)) { F.sec['s' + st] = { f: Math.max(f, c ? c.f | 0 : 0), t }; write(); cnt('sec'); }
      }
    } catch (e) { fail('sec', e); }
    if (!S || S.st !== st || st < 3) return;
    // rest room found = you walked up to Ansel, the shrine or the vault
    try {
      if (!L.r[st]) { const near = (o, r) => o && Math.hypot(P.x - o.x, P.y - o.y) < r; if (near(S.ansel, 4.5) || near(S.shrine, 4.5) || near(S.vault, 4.5)) { L.r[st] = 1; const F = fdGet(true); if (F && !F.rest['s' + st]) { F.rest['s' + st] = 1; write(); cnt('rest'); } } }
      if (E && E.keys && E.keys[st]) L.k[st] = 1;
      if ((S.order && S.order.solved) || (E && E.used && (E.used['dial' + st] || E.used['run' + st]))) L.p[st] = 1;
    } catch (e) { fail('log', e); }
    // no-damage climb: within 12 tiles of the key until it is taken; any HP loss spoils it
    try {
      if (S.keyAt && E && E.keys) {
        const d = Math.hypot(P.x - S.keyAt[0], P.y - S.keyAt[1]);
        if (!E.keys[st]) { if (!cl) cl = { st, hurt: false, near: 0 }; if (d < 12) cl.near += dt; if (cl.near > 0.5 && P.hp < lastHp - 0.5 && d < 14) cl.hurt = true; }
        else if (cl && cl.st === st) { if (cl.near > 1.5 && !cl.hurt && ((S.lids && S.lids.length) || S.keyAt[2] > 0.6)) unlock('fd_steady'); cl = null; }
      }
    } catch (e) { fail('climb', e); }
    // Ansel: errand / Act II persisted
    if (M.k.act2 && E && E.met) {
      try {
        const F = fdGet(false); let ch = false;
        if (E.met.errand2 && !(F && F.errand2)) { const G2 = fdGet(true); G2.errand2 = 1; ch = true; const N = window.M20 && M20.npcSv && M20.npcSv(); if (N && obj(N.flags)) N.flags.anselErrand = 1; cnt('errand2'); }
        if (E.met.act2 && !(F && F.act2)) { const G2 = fdGet(true); G2.act2 = 1; ch = true; try { SAVE.exp.acts = Math.max(SAVE.exp.acts | 0, 2); } catch (e) { } const N = window.M20 && M20.npcSv && M20.npcSv(); if (N && obj(N.flags)) N.flags.anselAct2 = 1; cnt('act2'); }
        if (E.met.act1 === 'part' && !(F && F.act1p)) { const G2 = fdGet(true); G2.act1p = 1; ch = true; }
        if (ch) write();
      } catch (e) { fail('act2', e); }
    }
    // stage-10 tally card (see below)
    if (M.k.tally && st === 10 && S.ansel && S.ansel.said && E && E.met && !E.met.end10 && !TALLY) {
      const A = S.ansel, t = G.time || 0;
      if (!A.fndDt) { if (Math.hypot(P.x - A.x, P.y - A.y) < 2.6) { A.fndDt = 1; A.saidT = t + 2.6; startTally(); } else A.saidT = t + 100; }
    }
  }
  function feats() {
    if (!M.k.feats || !M._feats || !runOk()) return;
    try {
      const rs = n => rowsOf(n), L = runLog(), F = fdGet(false);
      let all = true; for (let n = 3; n <= 10; n++) { const r = rs(n); if (!(r.order || r.dial || r.run)) all = false; } if (all) unlock('fd_riddles');
      let ks = 0; for (let n = 3; n <= 10; n++) if (L.k[n]) ks++; if (ks >= 8) unlock('fd_keyring');
      if (F && obj(F.sec)) for (const k in F.sec) { const c = F.sec[k]; if (c && (c.t | 0) > 0 && (c.f | 0) >= (c.t | 0)) unlock('fd_nohide'); }
    } catch (e) { fail('feats', e); }
  }
  (function reg(n) { try { if (window.M9 && M9.on) { M9.on('tick', dt => { try { track(dt || 0.016); lastHp = P.hp; acc += dt || 0; if (acc > 1) { acc = 0; feats(); } } catch (e) { fail('tick', e); } }); return; } } catch (e) { } if ((n || 0) < 100) setTimeout(() => reg((n || 0) + 1), 200); })();

  // ---------- 4. stage-10 tally card (stage-card look: dark feathered band, gold rules with a diamond) ----------
  let TALLY = null;
  function startTally() {
    try {
      const L = runLog(), cntK = Object.keys(L.k).length, cntP = Object.keys(L.p).length, cntR = Object.keys(L.r).length;
      let sf = 0, stt = 0; for (let n = 1; n <= 10; n++) { sf += Math.min(L.s[n] | 0, L.t[n] | 0); stt += L.t[n] | 0; }
      const X = cntK + cntP + cntR + sf, Y = 24 + stt;
      TALLY = { t: 0, rows: [['KEYS', cntK, 8], ['PUZZLE ROOMS', cntP, 8], ['QUIET ROOMS', cntR, 8], ['SECRET WALLS', sf, stt]], X, Y }; cnt('tally');
    } catch (e) { fail('tally', e); }
  }
  M.tally = () => TALLY;
  function rule(ctx, x0, x1, y) {
    ctx.fillStyle = '#c89030'; ctx.fillRect(x0, y, x1 - x0, 1); ctx.fillStyle = '#5a3010'; ctx.fillRect(x0, y + 1, x1 - x0, 1);
    const m = Math.round((x0 + x1) / 2); ctx.fillStyle = '#ffe080'; for (let i = 0; i < 4; i++) ctx.fillRect(m - i, y - 3 + i, 1 + 2 * i, 1); for (let i = 0; i < 3; i++) ctx.fillRect(m - 2 + i, y + 1 + i, 5 - 2 * i, 1);
    ctx.fillStyle = '#d01040'; ctx.fillRect(m, y - 1, 1, 2); ctx.fillStyle = '#ffe080'; ctx.fillRect(x0 - 2, y - 1, 3, 3); ctx.fillRect(x1 - 1, y - 1, 3, 3);
  }
  const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  function drawTally(ctx, rdt) {
    const c = TALLY; if (!c) return false; if (G.state !== 'play') return false;
    if (!G.paused) c.t += Math.min(0.05, rdt || 0.016); const t = c.t; if (t > 5.2) { TALLY = null; return false; }
    const a = t < 0.5 ? ease(t / 0.5) : t > 4.6 ? Math.max(0, 1 - (t - 4.6) / 0.6) : 1; if (a <= 0) return true;
    const bh = 92, cy = 100, y0 = cy - bh / 2; ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < 24; i++) { const f = i / 24; ctx.fillStyle = 'rgba(8,0,10,' + (0.78 * f).toFixed(3) + ')'; ctx.fillRect(i * 4, y0, 4, bh); ctx.fillRect(W - (i + 1) * 4, y0, 4, bh); }
    ctx.fillStyle = 'rgba(8,0,10,0.78)'; ctx.fillRect(96, y0, W - 192, bh);
    const rw = Math.round(150 * ease((t - 0.2) / 0.6)); rule(ctx, W / 2 - rw, W / 2 + rw, y0 + 2); rule(ctx, W / 2 - rw, W / 2 + rw, y0 + bh - 3);
    text(ctx, 'THE HIDDEN THINGS', W / 2, y0 + 8, '#ffe080', 'center', 2);
    text(ctx, 'You found ' + c.X + ' of ' + c.Y + '.', W / 2, y0 + 28, '#ffffff', 'center');
    c.rows.forEach(([k, f, tot], i) => { const col = i % 2, row = (i / 2) | 0, x = col ? W / 2 + 14 : W / 2 - 14; text(ctx, k + ' ' + f + ' of ' + tot, x, y0 + 42 + row * 11, f >= tot && tot ? '#80ffb0' : '#c8a8d8', col ? 'left' : 'right'); });
    text(ctx, c.X >= c.Y ? 'You found them all. Wow!' : c.X * 2 >= c.Y ? 'Good looking! Some are still hiding.' : 'Many are still hiding. Look again next time!', W / 2, y0 + bh - 18, '#ffc070', 'center');
    ctx.restore(); return true;
  }
  poll(() => { if (!M.k.tally) return true; if (!window.M8DRAW) return false; M8DRAW.push(function (ctx, rdt) { try { return drawTally(ctx, rdt); } catch (e) { fail('tallyDraw', e); TALLY = null; return false; } }); return true; });
})();
