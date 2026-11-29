// ===== m21x: text fit + dedicated text button + hub loadout equip + finisher prewarm.
// Kill: ?m21x=0 / ?m21=0 (all) | ?textfix=0 | ?textbtn=0 | ?hubequip=0 | ?finwarm2=0
// textfix : panel-aware wrapping for the Oath panel (grows upward, never leaves its box), the stage title card and
//           toasts no longer pile on top of a floor banner, TEST BUILD tag + SECRETS/KILLS/time fit their slots.
//           Helpers: M21X.panelFit, M21X.fitBox, M21X.audit(ctx) (draw-time check used by tools/m21x).
// textbtn : a rebindable controller button (default R1) that advances / closes every text box and dismisses tips.
//           While a text box or menu is up, the pad runs in menu mode (Cross never reaches jump), and when it closes
//           the buttons still held are swallowed until released plus a 0.2 s lockout, so the last press cannot jump or swing.
// hubequip: choosing a loadout at the Chapel altar equips it right there (viewmodel, sidearm, whip). Same data as a run start.
// finwarm2: enemy blood masks are built in idle frames and the sprite shader paths are warmed behind the world draw,
//           so the first finisher of a stage no longer hitches. Draw-only, no look change.
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m21x') === '0' || Q.get('m21') === '0';
  const on = k => !off && Q.get(k) !== '0';
  const M = window.M21X = {
    on: !off, textfix: on('textfix'), textbtn: on('textbtn'), hubequip: on('hubequip'), finwarm2: on('finwarm2'),
    n: { panel: 0, card: 0, hud: 0, tbtn: 0, lock: 0, equip: 0, mask: 0, warm: 0, prompt: 0, kmask: 0 },
    err: [], ready: 0, hubEq: false, pad: { was: false, lock: 0, mask: null, cap: 0, tprev: undefined }, kmask: null
  };
  function fail(tag, e) { if (M.err.length < 12) M.err.push(tag + ': ' + (e && e.message ? e.message : e)); }
  M.st = () => ({
    on: M.on, textfix: M.textfix, textbtn: M.textbtn, hubequip: M.hubequip, finwarm2: M.finwarm2,
    n: Object.assign({}, M.n), err: M.err.slice(), lock: +M.pad.lock.toFixed(2), mask: M.pad.mask ? M.pad.mask.size : 0
  });
  if (off) { M.ready = 1; return; }

  // ================= 1. TEXT FIT =================
  // a panel that sizes itself to its text: lines wrap inside the box, the box grows upward, never past the screen
  M.panelFit = function (ctx, t1, t2, col, hold) {
    M.n.panel++;
    const maxBW = W - 20, baseBW = 336, cw2 = 6.4;
    const segs = String(t2 || '').split(/\s{2,}/).filter(Boolean);
    const maxCh = Math.floor((baseBW - 16) / cw2);
    let lines = [];
    for (const s of segs) lines = lines.concat(typeof tfWrap === 'function' ? tfWrap(s, maxCh) : [s]);
    const w1 = String(t1).length * 8;
    let bw = Math.min(maxBW, Math.max(baseBW, w1 + 16));
    const extra = Math.max(0, lines.length - 1) * 10;
    const y = H - 78 - extra, by = y - 6, bh = 36 + extra;
    ctx.save(); ctx.clearRect(W / 2 - bw / 2, by, bw, bh); ctx.fillStyle = 'rgba(6,1,12,0.92)'; ctx.fillRect(W / 2 - bw / 2, by, bw, bh);
    ctx.strokeStyle = 'rgba(200,160,70,0.7)'; ctx.strokeRect(W / 2 - bw / 2 + 0.5, by + 0.5, bw - 1, bh - 1); ctx.restore();
    const hold0 = typeof TF !== 'undefined' ? TF.box : null;
    try { if (typeof TF !== 'undefined') TF.box = [Math.floor(W / 2 - bw / 2 + 4), Math.ceil(W / 2 + bw / 2 - 4)]; } catch (e) { }
    text(ctx, t1, W / 2, y, col, 'center', String(t1).length * 8 > bw - 10 ? (bw - 10) / (String(t1).length * 8) : 1);
    for (let i = 0; i < lines.length; i++) text(ctx, lines[i], W / 2, y + 13 + i * 10, '#f2eadc', 'center', 0.8);
    try { if (typeof TF !== 'undefined') TF.box = hold0; } catch (e) { }
    if (hold > 0.02) { const k = Math.min(1, hold / 0.8); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, 9, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); ctx.restore(); }
  };
  // wrap-or-shrink any paragraph into a box (x,y = top-left of the box)
  M.fitBox = function (ctx, str, x, y, w, h, col, align, sc, lh) {
    if (typeof fitBlock !== 'function') return text(ctx, str, x, y, col, align || 'left', sc || 1);
    const ax = align === 'center' ? x + w / 2 : align === 'right' ? x + w : x;
    return fitBlock(ctx, String(str), ax, y, w, h, col || '#fff', align || 'left', sc || 1, lh || 9);
  };

  // a floor change (stairs, crypt, roof) wipes the old stage title card and its intro toasts
  function hookFloors() {
    if (!M.textfix || !window.M20 || !M20.FL || M20.FL._m21x) return;
    M20.FL._m21x = 1;
    for (const k of ['enter', 'leave']) {
      const f = M20.FL[k]; if (typeof f !== 'function') continue;
      M20.FL[k] = function () {
        const r = f.apply(this, arguments);
        try {
          if (r && M.textfix) {
            const had = !!(window.M15 && M15.card && M15.card());
            if (window.M15 && M15.clearCard) M15.clearCard();
            if (had && G.toasts) G.toasts.length = 0;
            if (had) M.n.card++;
          }
        } catch (e) { fail('floor', e); }
        return r;
      };
    }
  }
  // right HUD stats never run into the off-hand slot
  function hookHUD() {
    if (!M.textfix || typeof drawHUD !== 'function' || drawHUD._m21x) return;
    const _d = drawHUD;
    drawHUD = function () {
      const _t = text;
      text = function (c, str, x, y, col, align, sc, sh) {
        try {
          if (M.textfix && !(window.M21ZT && M21ZT.on) && x === W - 6 && align === 'right' && typeof str === 'string' && /^(SECRETS|KILLS) /.test(str)) {
            const k = (window.M21C && M21C.hudK) ? M21C.hudK() : 1, avail = (W - 6 - 384) * 1;
            const eff = str.length * 8 * (sc || 1);
            if (eff > avail) { sc = (sc || 1) * avail / eff; M.n.hud++; }
          }
        } catch (e) { fail('hud', e); }
        return _t.call(this, c, str, x, y, col, align, sc, sh);
      };
      try { return _d.apply(this, arguments); } finally { text = _t; }
    };
    drawHUD._m21x = 1;
    for (const k of Object.keys(_d)) if (k[0] === '_') drawHUD[k] = _d[k];
  }

  // ================= 2. TEXT BUTTON =================
  function textKind() { try { return (window.M9 && M9.ui && M9.ui.kind) || (window.M20 && M20.ui && M20.ui.kind) || null; } catch (e) { return null; } }
  function rawPad() {
    try {
      const l = navigator.getGamepads ? navigator.getGamepads() : [];
      if (typeof PAD !== 'undefined' && PAD.idx >= 0 && l[PAD.idx]) return l[PAD.idx];
      for (const g of l) if (g && g.connected && g.buttons && g.buttons.length >= 16) return g;
    } catch (e) { }
    return null;
  }
  const down = (gp, i) => { const x = gp.buttons[i]; return !x ? false : typeof x === 'object' ? (x.pressed || x.value > 0.4) : !!x; };
  // m21y padfix: the text button defaults to Square (never R1/L1/Cross) and only acts while a text box or tip is up
  const PF = () => !!(window.M21Y && M21Y.padfix);
  M.textDef = () => (PF() ? 2 : 5);
  M.textBtn = () => (typeof padBind === 'function' ? padBind('text', M.textDef()) : M.textDef());
  const tipUp = () => { try { return !!(window.TIPS && TIPS.cur && !TIPS.cur.out); } catch (e) { return false; } };
  M.tipUp = tipUp;
  function registerAct() {
    try { if (window.M21D && M21D.pacts && !M21D.pacts.some(a => a[0] === 'text')) M21D.pacts.push(['text', 'TEXT / DIALOGUE', M.textDef()]); } catch (e) { fail('act', e); }
  }
  function hookPad() {
    if (!M.textbtn || typeof pollPad !== 'function' || pollPad._m21x) return;
    const _pp = pollPad;
    // m26b: if a later script re-wrapped pollPad (dropping the _m21x mark) this hook gets installed twice;
    // the two layers share M.pad and keep re-locking each other, so gameplay buttons/look go dead (sticks still move).
    // An inner m21x layer now passes straight through. Kill: ?m26pad=0 or ?m26b=0
    const FIX26 = !/[?&](m26pad|m26b)=0(&|$)/.test(location.search);
    const inner = function (rdt) {
      let spoof = false, gp = null, modal = false, kind = null, menuLike = false;
      try {
        gp = rawPad(); kind = textKind();
        const realMenu = G.state !== 'play' || G.paused, optOpen = !!(window.OPT && OPT.open);
        modal = optOpen && !realMenu; menuLike = realMenu || modal;
        const S = M.pad;
        if (S.was && !menuLike) {            // a menu or text box closed on the last frame
          S.lock = 0.2; S.cap = 3; S.mask = new Set(); M.n.lock++;
          if (gp) for (let i = 0; i < 16; i++) if (down(gp, i)) S.mask.add(i);
          if (typeof K !== 'undefined' && K.Space) { M.kmask = { t: 0.9 }; M.n.kmask++; }
        }
        S.was = menuLike;
        spoof = modal;
        if (!menuLike) {
          if (S.lock > 0) { S.lock -= rdt; spoof = true; }
          if (S.mask && S.mask.size) {
            S.cap -= rdt;
            if (gp) for (const i of Array.from(S.mask)) if (!down(gp, i)) S.mask.delete(i);
            if (S.cap <= 0 || !gp) S.mask.clear();
            if (S.mask.size) spoof = true;
          }
        }
      } catch (e) { fail('pad-pre', e); }
      const g0 = G.paused;
      if (spoof) G.paused = true;
      try { var ret = _pp.apply(this, arguments); } finally { G.paused = g0; }
      try {
        if (spoof && !modal) { for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PadOK', 'PadBack', 'PadStart', 'PadRestart', 'PadY']) delete KP[k]; }
        const S = M.pad;
        if (gp) {
          const bi = M.textBtn(), cur = down(gp, bi);
          if (S.tprev === undefined) S.tprev = cur;
          const edge = cur && !S.tprev; S.tprev = cur;
          if (edge) {
            if (modal && kind) { if (PF() && kind === 'codex') KP.PadBack = true; else KP.PadOK = true; M.n.tbtn++; }
            else if (!menuLike && !spoof) {
              if (PF()) { if (tipUp()) { KP.PadTip = true; M.n.tbtn++; } }
              else {
                KP.PadTip = true; M.n.tbtn++;
                if (typeof RUN !== 'undefined' && RUN.hub && window.M20 && M20.hub && M20.hub.near) KP.PadY = true;
              }
            }
          }
          if (PF()) {
            // Circle / B also dismisses a tip during play (the roll still happens if Circle is bound to it)
            const c1 = down(gp, 1); const ce = c1 && S.cprev === false; S.cprev = c1;
            if (ce && !menuLike && tipUp()) { KP.PadTip = true; M.n.tcirc = (M.n.tcirc || 0) + 1; }
            // L1 / R1: roll and weapon swap when no action is bound to them (restores the m21w L1/R1 layout)
            if (window.M21Y && M21Y.padalias && typeof padBind === 'function') {
              const used = i => { try { const B = (PADCFG && PADCFG.binds) || {}; for (const k in B) if (k !== 'text' && (B[k] | 0) === i) return true; } catch (e) { } return false; };
              const l1 = down(gp, 4), r1 = down(gp, 5);
              const le = l1 && S.l1prev === false, re = r1 && S.r1prev === false; S.l1prev = l1; S.r1prev = r1;
              if (!menuLike && !spoof) {
                if (le && !used(4)) { KP.PadRoll = true; M.n.l1 = (M.n.l1 || 0) + 1; }
                if (re && !used(5)) { KP.Tab = true; M.n.r1 = (M.n.r1 || 0) + 1; }
              }
            }
          }
        }
        if (M.kmask) {
          M.kmask.t -= rdt;
          if (M.kmask.t <= 0) M.kmask = null; else { K.Space = false; delete KP.Space; }
        }
      } catch (e) { fail('pad-post', e); }
      return ret;
    };
    pollPad = function (rdt) {
      if (FIX26 && M._padDepth > 0) { M.n.padpass = (M.n.padpass || 0) + 1; return _pp.apply(this, arguments); }
      M._padDepth = (M._padDepth || 0) + 1;
      try { return inner.apply(this, arguments); } finally { M._padDepth--; }
    };
    pollPad._m21x = 1;
    window.addEventListener('keyup', e => { if (e.code === 'Space') M.kmask = null; }, true);
  }
  // text boxes name the real button
  function hookPrompts() {
    if (!M.textbtn || typeof promptRow !== 'function' || promptRow._m21x) return;
    const _pr = promptRow;
    promptRow = function (ctx, parts, x, y, col, align) {
      try {
        if (M.textbtn && typeof G !== 'undefined' && G.inputMode === 'pad' && Array.isArray(parts) && textKind()) {
          let hit = false;
          const g = (window.M21D && M21D.glyph) ? M21D.glyph('text') : (PF() ? '{square}' : '{R1}');
          parts = parts.map((p, i) => { if (p === '{cross}' && /^ (NEXT|CHOOSE)/.test(parts[i + 1] || '')) { hit = true; return g; } return p; });
          if (hit) M.n.prompt++;
        }
        if (PF() && typeof G !== 'undefined' && G.inputMode === 'pad' && Array.isArray(parts) && parts.length === 2 && parts[0] === '{CREATE}' && parts[1] === ' ok') {
          const g = (window.M21D && M21D.glyph) ? M21D.glyph('text') : '{square}';
          parts = [g, '{circle}', ' ok']; M.n.tipglyph = (M.n.tipglyph || 0) + 1;
        }
      } catch (e) { fail('prompt', e); }
      return _pr.call(this, ctx, parts, x, y, col, align);
    };
    promptRow._m21x = 1;
  }

  // ================= 3. HUB EQUIP =================
  function hubResync() {
    if (!M.hubequip) return;
    try {
      if (typeof RUN === 'undefined' || !RUN.hub || RUN.on) return;
      const before = JSON.stringify([P.wpn, P.hasPistol, P.off]);
      P.hasPistol = false; newRunPlayer(); applyMeta(); RUN.picks = [];
      P.sw = null; P.whip = null; P.comboT = 0; P.swordBlood = 0;
      M.n.equip++;
      if (before !== JSON.stringify([P.wpn, P.hasPistol, P.off])) M.hubEq = true;
    } catch (e) { fail('equip', e); }
  }
  M.hubResync = hubResync;
  function hookAltar() {
    if (!M.hubequip || typeof altarBuy !== 'function' || altarBuy._m21x) return;
    const _ab = altarBuy;
    altarBuy = function (it) {
      const r = _ab.apply(this, arguments);
      try { if (it && it.tab === 2) hubResync(); } catch (e) { fail('ab', e); }
      return r;
    };
    altarBuy._m21x = 1;
    if (typeof closeAltar === 'function' && !closeAltar._m21x) {
      const _ca = closeAltar;
      closeAltar = function () {
        const r = _ca.apply(this, arguments);
        try { if (M.hubEq && M.hubequip && RUN.hub) { M.hubEq = false; toast('LOADOUT EQUIPPED', 'Swing it right here in the Chapel', '#ffd060', 3); } } catch (e) { fail('ca', e); }
        return r;
      };
      closeAltar._m21x = 1;
    }
  }

  // ================= 4. FINISHER PREWARM =================
  const WQ = { masks: [], frame: 0, key: '', warmN: 0 };
  function enemySprites() {
    const set = new Set();
    try { for (const e of G.enemies) if (e && e.d && e.d.spr) set.add(e.d.spr); if (G.boss && G.boss.d && G.boss.d.spr) set.add(G.boss.d.spr); } catch (e) { }
    return Array.from(set);
  }
  function stageKey() { try { return [RUN.seed, RUN.stage, RUN.hub ? 1 : 0, (window.M20 && M20.FL && M20.FL.cur) || '', MW, MH].join('|'); } catch (e) { return ''; } }
  function warmTick() {
    if (!M.finwarm2 || typeof G === 'undefined' || G.state !== 'play' || G.paused || (window.OPT && OPT.open)) return;
    const k = stageKey();
    if (k !== WQ.key) { WQ.key = k; WQ.frame = 0; WQ.warmN = 0; WQ.shadowDone = 0; WQ.masks = enemySprites().filter(n => !(Engine.masks && Engine.masks[n]) && Engine.tex[n]); }
    WQ.frame++;
    if (WQ.frame > 20 && WQ.frame % 6 === 0 && WQ.masks.length && !G.finisher && G.hitstop <= 0) {
      const n = WQ.masks.shift();
      try { bloodMaskFor(n); texSpans(n, Engine.tex[n]); M.n.mask++; } catch (e) { fail('mask', e); }
    }
  }
  // a throwaway sprite per enemy type drawn before the world fill (the world draw overwrites every pixel after it)
  function warmDraw(cam) {
    if (!M.finwarm2 || WQ.warmN >= 36 || G.state !== 'play' || !cam) return;
    try {
      const names = enemySprites(); if (!names.length) return;
      const nm = names[WQ.warmN % names.length], t = Engine.tex[nm]; if (!t) return;
      const d = Math.cos(cam.ang), e = Math.sin(cam.ang);
      const v = WQ.warmN % 3;
      const s = { tex: nm, x: cam.x + d * 1.3, y: cam.y + e * 1.3, z: 0, w: 1.0, h: 1.4, ent: 1, flash: v === 0 ? 0.6 : 0, blood: v === 1 ? 0.5 : 0, tint: v === 2 ? [255, 40, 40, 0.3] : null, lit: true, alpha: 1 };
      if (typeof OCC_N !== 'undefined') OCC_N = 0;
      drawSprite(cam, s);
      if (typeof OCC_N !== 'undefined') OCC_N = 0;
      WQ.warmN++; M.n.warm++;
    } catch (e) { fail('warm', e); WQ.warmN = 99; }
  }
  function hookWarm() {
    if (!M.finwarm2 || typeof renderWorld !== 'function' || renderWorld._m21x) return;
    const _rw = renderWorld;
    renderWorld = function (cam) {
      try { if (WQ.frame > 8) warmDraw(cam); warmTick(); } catch (e) { fail('rw', e); }
      return _rw.apply(this, arguments);
    };
    renderWorld._m21x = 1;
    for (const k of Object.keys(_rw)) if (k[0] === '_') renderWorld[k] = _rw[k];
  }

  // m21x: a real throwaway frame in the finisher look (frozen flashing foe at arm's length, white flash, zoom, shake) at a few idle
  // frames after a stage loads, so the first real finisher does not pay the cold render path. Output is repainted by the next frame.
  let inShadow = false;
  const SH_MAX = +((location.search.match(/[?&]shn=(\d+)/) || [0, 9])[1]), SH_GAP = +((location.search.match(/[?&]shg=(\d+)/) || [0, 8])[1]) || 8;
  function shadowFrame() {
    if (inShadow || typeof render !== 'function' || typeof makeEnemy !== 'function') return;
    const names = enemySprites(); if (!names.length) return;
    const sv = { fr: G.flashR, fg: G.flashG, z: G.zoom, sh: G.shake, fade: G.fade, en: G.enemies, pl: G.particles.length, sb: G.screenBlood ? G.screenBlood.length : 0, roll: G.roll };
    inShadow = true;
    try {
      const type = (G.enemies.find(e => e && e.d && e.d.spr === names[0]) || {}).type || 'skeleton';
      const e = makeEnemy(type, P.x + Math.cos(P.ang) * 1.4, P.y + Math.sin(P.ang) * 1.4);
      e.awake = true; e.frozen = true; e.flash = 1; e.blood = 0.8; e.hidden = false;
      G.enemies = sv.en.concat([e]);
      try { if (typeof spray === 'function') { const fx = Math.cos(P.ang), fy = Math.sin(P.ang), mat = (e.d && e.d.mat) || 'flesh'; spray(e.x, e.y, e.z + e.h * 0.6, fx, fy, 0.8, 100, 7, 0.6, mat, 1.5); spray(e.x, e.y, e.z + e.h * 0.6, -fx, -fy, 0.8, 50, 4, 0.8, mat, 1.2); } } catch (e3) { }
      G.flashR = 0.35; G.flashG = 0.9; G.zoom = 0.12; G.shake = 5;
      render(0.001);
      M.n.shadow = (M.n.shadow || 0) + 1;
    } catch (er) { fail('shadow', er); WQ.shadowDone = 99; }
    G.enemies = sv.en; G.flashR = sv.fr; G.flashG = sv.fg; G.zoom = sv.z; G.shake = sv.sh; G.fade = sv.fade; G.roll = sv.roll;
    if (G.particles.length > sv.pl) G.particles.length = sv.pl;
    if (G.screenBlood && G.screenBlood.length > sv.sb) G.screenBlood.length = sv.sb;
    inShadow = false;
  }
  function shadowTick() {
    if (!M.finwarm2 || inShadow || G.state !== 'play' || G.paused || G.finisher || G.hitstop > 0 || G.slow > 0 || (window.OPT && OPT.open) || G.boss) return;
    if (WQ.shadowDone >= SH_MAX || WQ.frame < 30 || WQ.frame % SH_GAP !== 0) return;
    for (const e of G.enemies) if (e && e.alive !== false && e.awake && Math.hypot(e.x - P.x, e.y - P.y) < 9) return;
    WQ.shadowDone = (WQ.shadowDone || 0) + 1;
    shadowFrame();
  }
  function hookShadow() {
    if (!M.finwarm2 || typeof frameInner !== 'function' || frameInner._m21x) return;
    const _fi = frameInner;
    frameInner = function () { const r = _fi.apply(this, arguments); try { shadowTick(); } catch (e) { fail('shtick', e); } return r; };
    frameInner._m21x = 1;
    for (const k of Object.keys(_fi)) if (k[0] === '_') frameInner[k] = _fi[k];
  }

  // the title menu grows with test-build rows (START AT STAGE, CONTINUE): squeeze row height so the last row and the hint stay on screen
  function hookTitle() {
    if (!M.textfix || typeof drawTitle !== 'function' || drawTitle._m21x) return;
    const _dt = drawTitle;
    drawTitle = function (ctx) {
      try {
        const TM = window.M12 && M12.TM, MENU = window.M12 && M12.MENU;
        if (TM && MENU && !TM.hide && !TM.ctrl) {
          const n = MENU.length;
          if (TM.y0 + n * TM.rh + 14 > 264) {
            TM.y0 = 146; TM.rh = Math.max(9, Math.min(12, Math.floor((258 - 146) / n)));
            M.n.title = (M.n.title || 0) + 1;
          }
        }
      } catch (e) { fail('title', e); }
      return _dt.apply(this, arguments);
    };
    drawTitle._m21x = 1;
    for (const k of Object.keys(_dt)) if (k[0] === '_') drawTitle[k] = _dt[k];
  }

  function hookAll() {
    try { registerAct(); } catch (e) { fail('reg', e); }
    try { hookFloors(); } catch (e) { fail('floors-h', e); }
    try { hookHUD(); } catch (e) { fail('hud-h', e); }
    try { hookPad(); } catch (e) { fail('pad-h', e); }
    try { hookPrompts(); } catch (e) { fail('prm-h', e); }
    try { hookAltar(); } catch (e) { fail('alt-h', e); }
    try { hookWarm(); } catch (e) { fail('warm-h', e); }
    try { hookTitle(); } catch (e) { fail('title-h', e); }
    try { hookShadow(); } catch (e) { fail('shadow-h', e); }
    M.ready = 1;
  }
  hookAll();
  setTimeout(function () { try { hookAll(); } catch (e) { fail('late', e); } }, 0);
  setTimeout(function () { try { hookAll(); } catch (e) { fail('late2', e); } }, 1200);
})();
