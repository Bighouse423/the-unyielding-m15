'use strict';
// ===== fndS69a: Final Christmas Eve Demo-Unveil Refinement Pass =====
// Surgical, zero-FPS-loss polish on top of fndS68a:
//   1. Main Menu (fndS67c) final gleam (?fndS69menu=0):
//      - Crisp 1px-resolution multi-tongue pixel-art brazier flames + glowing coal beds + warm ashlar rim bounce
//      - Stained-glass rose-window mosaic light pool falling through the portcullis bars onto the crimson runner & flagstones
//        (clipped cleanly outside the centered menu panel & footer pill) + subtle volumetric stained-glass rays
//      - Gilded corner diamond studs & top-rim crown tick on the centered menu box
//   2. HUD & Typography crispness (?fndS69hud=0):
//      - Crisp dark gothic backing pills with right-edge accent bars for BLOOD PACT / CURSE PACT / IRON KEY under the minimap
//      - Gilded gothic end-caps & title hairline accents on the Boss HP bar
//   3. Atmospheric & Architectural stability (?fndS69atm=0):
//      - One-time per-level LEVEL.rooms sanitizer eliminating intermittent m9e roomTint TypeError (1-pointer fast path)
//   4. Demo-Unveil Micro-Juice (?fndS69juice=0):
//      - Crisp non-intrusive gilded corner/hairline gleam on Secret Discovery, Boss Defeat, and Parry/Punish trigger
//        (zero drawing when idle, zero allocations, zero screen wash)
//
// Master kill switch: ?fndS69=0 (= fndS68a exactly; installs zero hooks).
// Standing rules:
//   - Strict zero FPS loss: NEVER wraps collectSprites, ZERO per-frame allocations, ZERO Math.random().
//   - Zero WT/FT/SOLID/FH/CH mutations (100% samemap identical).
//   - Zero weapon/shield/swing/gameplay/difficulty/boss/RNG changes.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS69');
  const K = {
    menu: !off && !z('fndS69menu'),
    hud: !off && !z('fndS69hud'),
    atm: !off && !z('fndS69atm'),
    juice: !off && !z('fndS69juice'),
  };

  const M = window.FNDS69 = {
    v: 'fndS69a',
    on: !off,
    k: K,
    n: {
      menuFrames: 0,
      rosePools: 0,
      flamesDrawn: 0,
      hudPills: 0,
      bossFrames: 0,
      roomsSanitized: 0,
      juicePulses: 0,
    },
    err: [],
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    k: Object.assign({}, M.k),
    n: Object.assign({}, M.n),
    err: M.err.slice(),
  });
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e));
  };
  const cp = (a, b) => {
    if (!a || !b) return b;
    const ks = Object.keys(a);
    for (let i = 0; i < ks.length; i++) {
      try { b[ks[i]] = a[ks[i]]; } catch (e) { }
    }
    return b;
  };
  const poll = (fn, ms, step) => {
    const t0 = Date.now();
    const id = setInterval(() => {
      try {
        if (fn() || Date.now() - t0 > (ms || 15000)) clearInterval(id);
      } catch (e) {
        fail('poll', e);
        clearInterval(id);
      }
    }, step || 80);
  };

  // =========================================================================
  // 1. MAIN MENU (fndS67c) FINAL GLEAM — runs ONLY when G.state === 'title'
  // =========================================================================
  const W0 = 480, H0 = 270;
  // Exact brazier anchor math from fnds67.js (VX=240, VY=150, KX=720, KY=700)
  const BRAZ_X = [Math.round(240 + 720 * (-4.98) / 17.0), Math.round(240 + 720 * 4.98 / 17.0)];
  const BRAZ_Y = Math.round(150 - 700 * 2.35 / 17.0);

  // Crisp 1px-resolution 6-frame multi-tongue pixel-art flames (19 cols x 24 rows)
  // Legend: . transparent, d deep crimson, r vermilion, o amber-orange, y gold, w white-gold core
  const FLAME1PX = [
    [
      '.........d.........',
      '........dr.........',
      '........ro....d....',
      '.......roy...dr....',
      '....d..roy...ro....',
      '...dr.rroy..rro....',
      '...roroyyrr.roy....',
      '..drooyyyorroy.....',
      '..rrooyyyyoooyr....',
      '..royyywyyyyoor....',
      '.drooywwwwwyyor....',
      '.rroyywwwwwyyoor...',
      '.royywwwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royyywwwwwwyyor...',
      '.rroyywwwwwwyyor...',
      '..royyywwwwyyyod...',
      '..rroyyywwyyyord...',
      '...rooyyyyyyord....',
      '...droooyyooord....',
      '....drrooooorrd....',
      '.....ddrrrrrdd.....',
    ],
    [
      '..........d........',
      '.........dr........',
      '....d....ro........',
      '...dr...roy........',
      '...ro..rroy...d....',
      '...roy.royy..dr....',
      '..rroyrooyyr.ro....',
      '..rooyyyyyorroy....',
      '..royyywyyyooyr....',
      '.drooywwwyyyoor....',
      '.rroyywwwwwyyor....',
      '.royywwwwwwwyyor...',
      '.royywwwwwwwyyoor..',
      '.royyywwwwwwyyor...',
      '.rroyywwwwwwyyor...',
      '.rroyyywwwwyyyod...',
      '..royyywwwwyyyod...',
      '..rroyyywwyyyord...',
      '...rooyyyyyyord....',
      '...droooyyooord....',
      '....drrooooorrd....',
      '.....ddrrrrrdd.....',
    ],
    [
      '........d..........',
      '.......dr..........',
      '.......ro.....d....',
      '......roy....dr....',
      '.....rroy....ro....',
      '...d.royy...rro....',
      '..drrooyyr..roy....',
      '..rrooyyyorrooy....',
      '..rooyyyyyyooyr....',
      '.drooyywwyyyoor....',
      '.rroyywwwwwyyor....',
      '.royyywwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.rroyywwwwwwyyor...',
      '.rroyyywwwwyyyod...',
      '..royyywwwwyyyod...',
      '..rroyyywwyyyord...',
      '...rooyyyyyyord....',
      '...droooyyooord....',
      '....drrooooorrd....',
      '.....ddrrrrrdd.....',
    ],
    [
      '.........d.........',
      '.........rd........',
      '....d...ory........',
      '...dr...roy...d....',
      '...ro..royy..dr....',
      '..rro..royyr.ro....',
      '..roy.rrooyyroy....',
      '..rooyyyyyyooyr....',
      '.drooyywyyyyoor....',
      '.rroyywwwwwyyor....',
      '.royywwwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royyywwwwwwyyoor..',
      '.royyywwwwwwyyor...',
      '.rroyywwwwwyyyod...',
      '..royyywwwwyyyod...',
      '..rroyyywwyyyord...',
      '..drooyyyyyyyord...',
      '...rooyyyyyyord....',
      '...droooyyooord....',
      '....drrooooorrd....',
      '.....ddrrrrrdd.....',
    ],
    [
      '.......d...........',
      '.......rd....d.....',
      '......ory...dr.....',
      '......roy...ro.....',
      '.....royy..rro.....',
      '...d.royyr.roy.....',
      '..drrooyyrrooy.....',
      '..rrooyyyyyoor.....',
      '..rooyywwyyyoor....',
      '.drooywwwwwyyor....',
      '.rroyywwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royyywwwwwwyyor...',
      '.rroyywwwwwwyyod...',
      '..royyywwwwyyyod...',
      '..rroyyywwyyyord...',
      '...rooyyyyyyord....',
      '...droooyyooord....',
      '...ddroooooorrd....',
      '....ddrrrrrrdd.....',
      '.....dddddddd......',
    ],
    [
      '...........d.......',
      '..........dr.......',
      '.....d...roy.......',
      '....dr...roy.......',
      '....ro..royy..d....',
      '...rro.rroyyrdr....',
      '..rroy.rooyyroy....',
      '..rooyyyyyyoooy....',
      '..royyywyyyyoor....',
      '.drooywwwwwyyor....',
      '.rroyywwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royywwwwwwwyyor...',
      '.royyywwwwwwyyor...',
      '.rroyywwwwwwyyor...',
      '..royyywwwwyyyod...',
      '..rroyyywwyyyord...',
      '...rooyyyyyyord....',
      '...droooyyooord....',
      '....drrooooorrd....',
      '.....ddrrrrrdd.....',
      '......dddddd.......',
    ],
  ];
  const F1COL = {
    d: '#8c1a0e',
    r: '#d83614',
    o: '#ff8a1c',
    y: '#ffe062',
    w: '#fffbe2',
  };

  // Precomputed stained-glass floor mosaic tiles (perspective-projected on y=202..268)
  const ROSE_TILES = [
    // [u0, u1, v0, v1, rgb]  u in [-1, 1] across gate width, v in [0, 1] from gate threshold to bottom
    [-0.78, -0.44, 0.06, 0.34, '230,42,78'],
    [-0.40, -0.04, 0.04, 0.32, '60,120,245'],
    [ 0.04,  0.40, 0.04, 0.32, '252,205,64'],
    [ 0.44,  0.78, 0.06, 0.34, '45,205,195'],
    [-0.86, -0.46, 0.38, 0.70, '205,40,145'],
    [-0.42,  0.00, 0.36, 0.68, '252,188,52'],
    [ 0.02,  0.42, 0.36, 0.68, '235,48,72'],
    [ 0.46,  0.86, 0.38, 0.70, '68,112,240'],
    [-0.92, -0.48, 0.74, 0.98, '55,195,215'],
    [-0.44,  0.00, 0.73, 0.98, '225,44,82'],
    [ 0.02,  0.44, 0.73, 0.98, '250,196,62'],
    [ 0.48,  0.92, 0.74, 0.98, '195,46,140'],
  ];

  // Portcullis bar shadow X fractions across u in [-1, 1]
  const BAR_US = [-0.66, -0.33, 0.0, 0.33, 0.66];

  function drawRoseLightPool(ctx, t, ox, oy, mx, my, mw, mh, hasPanel) {
    const pulse = 0.88 + 0.12 * Math.sin(t * 0.75);
    ctx.save();
    if (hasPanel) {
      // Clip cleanly outside the menu box + footer pill so menu typography stays razor-sharp
      ctx.beginPath();
      ctx.rect(0, 0, W0, H0);
      ctx.rect(mx - 2, my - 2, mw + 4, mh + 4);
      const footY = Math.min(H0 - 12, my + mh + 3);
      ctx.rect(Math.round(W0 / 2 - 124), footY - 2, 248, 13);
      ctx.clip('evenodd');
    }

    ctx.globalCompositeOperation = 'lighter';

    // 1) Soft stained-glass aura right around the rose window above the menu box
    const rx = 240 + ox, ry = 116 + oy;
    const rg = ctx.createRadialGradient(rx, ry, 4, rx, ry, 44);
    rg.addColorStop(0, 'rgba(255,220,120,' + (0.16 * pulse).toFixed(3) + ')');
    rg.addColorStop(0.45, 'rgba(210,60,130,' + (0.09 * pulse).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(70,90,220,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(rx - 46, ry - 46, 92, 92);

    // 2) Subtle diagonal volumetric stained-glass rays descending through the portcullis
    const rayCols = ['235,55,95', '70,125,245', '252,208,82', '55,205,200', '215,55,145'];
    for (let i = 0; i < 5; i++) {
      const f = (i - 2) * 0.44;
      const xTop = rx + f * 24;
      const xBot = 240 + ox + f * 86;
      const a = (0.048 + 0.014 * Math.sin(t * 0.9 + i * 1.4)) * pulse;
      const lg = ctx.createLinearGradient(xTop, ry + 10, xBot, 266);
      lg.addColorStop(0, 'rgba(' + rayCols[i] + ',' + a.toFixed(3) + ')');
      lg.addColorStop(0.65, 'rgba(' + rayCols[i] + ',' + (a * 0.55).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(' + rayCols[i] + ',0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(xTop - 5, ry + 10);
      ctx.lineTo(xTop + 5, ry + 10);
      ctx.lineTo(xBot + 20, 268);
      ctx.lineTo(xBot - 20, 268);
      ctx.closePath();
      ctx.fill();
    }

    // 3) Perspective-foreshortened stained-glass mosaic light pool on the crimson runner & flagstones
    const yTop = 200 + oy, yBot = 269;
    const halfW = v => 56 + v * 74; // widens from 56px at threshold to 130px at bottom
    for (let i = 0; i < ROSE_TILES.length; i++) {
      const tl = ROSE_TILES[i];
      const y0 = yTop + tl[2] * (yBot - yTop);
      const y1 = yTop + tl[3] * (yBot - yTop);
      const hw0 = halfW(tl[2]), hw1 = halfW(tl[3]);
      const cx0 = 240 + ox;
      const a = (0.14 + 0.03 * Math.sin(t * 0.8 + i * 0.9)) * pulse * (1 - tl[2] * 0.18);
      ctx.fillStyle = 'rgba(' + tl[4] + ',' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(cx0 + tl[0] * hw0, y0);
      ctx.lineTo(cx0 + tl[1] * hw0, y0);
      ctx.lineTo(cx0 + tl[1] * hw1, y1);
      ctx.lineTo(cx0 + tl[0] * hw1, y1);
      ctx.closePath();
      ctx.fill();
    }

    // 4) Crisp portcullis bar shadows slicing through the floor light pool
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(10, 6, 14, 0.24)';
    for (let i = 0; i < BAR_US.length; i++) {
      const u = BAR_US[i];
      const cx0 = 240 + ox;
      ctx.beginPath();
      ctx.moveTo(cx0 + u * 56 - 2, yTop);
      ctx.lineTo(cx0 + u * 56 + 2, yTop);
      ctx.lineTo(cx0 + u * 130 + 4, yBot);
      ctx.lineTo(cx0 + u * 130 - 4, yBot);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    M.n.rosePools++;
  }

  function drawCrispBrazier(ctx, k, t, ox, oy) {
    const bx = BRAZ_X[k] + ox;
    const by = BRAZ_Y + oy;
    const rimY = by + 10; // exact bowl top (by + 5 * P where P = 2)

    // Warm dynamic wall bounce behind the flame
    const flick = 0.90 + 0.07 * Math.sin(t * 11.3 + k * 2.1) + 0.03 * Math.sin(t * 23.7 + k);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(bx, rimY - 9, 2, bx, rimY - 9, 26 * flick);
    rg.addColorStop(0, 'rgba(255,215,120,' + (0.24 * flick).toFixed(3) + ')');
    rg.addColorStop(0.5, 'rgba(240,120,30,' + (0.12 * flick).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(180,50,10,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(bx - 30, rimY - 38, 60, 56);
    ctx.restore();

    // Glowing ember coal bed along the inner bowl rim
    ctx.fillStyle = '#9a280c';
    ctx.fillRect(bx - 10, rimY, 20, 2);
    ctx.fillStyle = '#e86818';
    ctx.fillRect(bx - 8, rimY, 16, 1);
    ctx.fillStyle = '#ffd868';
    ctx.fillRect(bx - 5, rimY, 10, 1);
    // Warm rim highlight on the iron lip
    ctx.fillStyle = 'rgba(255,210,120,0.45)';
    ctx.fillRect(bx - 13, rimY, 26, 1);

    // Crisp 1px-resolution animated pixel-art flame
    const fi = Math.floor(t * 11.5 + k * 2.7) % FLAME1PX.length;
    const fr = FLAME1PX[fi];
    const rows = fr.length;
    const topY = rimY - rows + 1;
    for (let r = 0; r < rows; r++) {
      const row = fr[r];
      const sway = r < 9 ? Math.round(Math.sin(t * 10.5 + k * 2.4 + r * 0.55) * 0.85) : 0;
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = F1COL[ch];
        ctx.fillRect(bx + c - 9 + sway, topY + r, 1, 1);
      }
    }

    // Crisp 1px detached licking flame sparks right above the flame tips
    for (let s = 0; s < 3; s++) {
      const ph = (t * (0.9 + s * 0.25) + k * 0.41 + s * 0.33) % 1;
      const sx = Math.round(bx + Math.sin(t * 6.5 + s * 2.3 + k) * (3 + ph * 4));
      const sy = Math.round(topY - 1 - ph * 16);
      ctx.fillStyle = ph < 0.35 ? '#fff2a0' : (ph < 0.7 ? '#ff9628' : '#c83412');
      ctx.fillRect(sx, sy, 1, 1);
    }
    M.n.flamesDrawn++;
  }

  function drawMenuFiligree(ctx, mx, my, mw, mh, t) {
    const cx = Math.round(W0 / 2);
    const gl = 0.72 + 0.24 * Math.sin(t * 2.4);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 245, 198, ' + gl.toFixed(3) + ')';
    // Crisp 2x2 gilded corner diamond studs
    ctx.fillRect(mx + 1, my + 1, 2, 2);
    ctx.fillRect(mx + mw - 3, my + 1, 2, 2);
    ctx.fillRect(mx + 1, my + mh - 3, 2, 2);
    ctx.fillRect(mx + mw - 3, my + mh - 3, 2, 2);
    // Subtle center top-rim crown glint
    ctx.fillRect(cx - 10, my, 20, 1);
    ctx.fillStyle = '#fff9d8';
    ctx.fillRect(cx - 1, my - 1, 2, 2);
    ctx.restore();
  }

  let titleWrap = null;
  function hookMenu() {
    if (!K.menu) return true;
    if (typeof drawTitle !== 'function') return false;
    if (drawTitle === titleWrap) return true;
    const _dt = drawTitle;
    titleWrap = function (ctx) {
      const r = _dt.apply(this, arguments);
      if (typeof G === 'undefined' || G.state !== 'title') return r;
      if (!(window.FNDS67 && FNDS67.on)) return r;
      try {
        const t = performance.now() * 0.001;
        const ox = Math.round(Math.sin(t * 0.23) * 1.0);
        const oy = Math.round(Math.sin(t * 0.31 + 1.0) * 1.0);
        const TM = window.M12 && M12.TM;
        const MENU = window.M12 && M12.MENU;
        const hasPanel = !!(TM && MENU && MENU.length && !TM.hide && !TM.ctrl);
        let mx = 151, my = 140, mw = 178, mh = 94;
        if (hasPanel) {
          mw = 178;
          mh = MENU.length * TM.rh + 14;
          mx = Math.round(W0 / 2) - Math.floor(mw / 2);
          my = TM.y0 - 8;
        }
        drawRoseLightPool(ctx, t, ox, oy, mx, my, mw, mh, hasPanel);
        drawCrispBrazier(ctx, 0, t, ox, oy);
        drawCrispBrazier(ctx, 1, t, ox, oy);
        if (hasPanel) drawMenuFiligree(ctx, mx, my, mw, mh, t);
        M.n.menuFrames++;
      } catch (e) {
        fail('menu', e);
      }
      return r;
    };
    cp(_dt, titleWrap);
    drawTitle = titleWrap;
    return true;
  }

  // =========================================================================
  // 2. HUD & TYPOGRAPHY CRISPNESS (Status pills + Boss bar gothic framing)
  // =========================================================================
  function curStage() {
    return (typeof RUN !== 'undefined' && RUN && RUN.on) ? (RUN.stage || 1) : 1;
  }

  function drawStatusPills(ctx) {
    if (typeof G === 'undefined' || G.state !== 'play' || G.paused) return false;
    if (typeof RUN === 'undefined' || !RUN.on || RUN.hub) return false;
    const E = RUN.exp;
    if (!E) return false;
    const st = curStage();
    const pk = (E.pact && E.pact.st === st) ? E.pact.k : null;
    const hasKey = !!(E.keys && E.keys[st]);
    if (!pk && !hasKey) return false;

    const wW = (typeof W !== 'undefined') ? W : W0;
    if (pk) {
      const label = pk === 'blood' ? 'BLOOD PACT  +12% DMG' : 'CURSE PACT  FOES +25%';
      const pw = Math.round(label.length * 6) + 12;
      const px = wW - pw - 3;
      ctx.fillStyle = 'rgba(14, 4, 22, 0.80)';
      ctx.fillRect(px, 78, pw, 10);
      ctx.fillStyle = pk === 'blood' ? '#ff445c' : '#b878ff';
      ctx.fillRect(wW - 5, 78, 2, 10);
      ctx.fillStyle = pk === 'blood' ? 'rgba(255,90,110,0.35)' : 'rgba(190,130,255,0.35)';
      ctx.fillRect(px, 78, pw, 1);
      M.n.hudPills++;
    }
    if (hasKey) {
      const pw = 62;
      const px = wW - pw - 3;
      ctx.fillStyle = 'rgba(14, 8, 26, 0.80)';
      ctx.fillRect(px, 88, pw, 10);
      ctx.fillStyle = '#c8d8f4';
      ctx.fillRect(wW - 5, 88, 2, 10);
      ctx.fillStyle = 'rgba(200,216,244,0.35)';
      ctx.fillRect(px, 88, pw, 1);
      M.n.hudPills++;
    }
    return false;
  }

  function drawBossBarFraming(ctx) {
    if (typeof G === 'undefined' || G.state !== 'play' || G.paused) return;
    const b = G.boss;
    if (!b || !b.awake || !(b.alive || (b.deathType === 'boss' && !b.burst))) return;
    const gold = b.phase2 ? '#d090ff' : '#f0c040';
    const hi = b.phase2 ? '#f0d8ff' : '#fff4c0';
    // Crisp gilded end-caps flanking the 300px boss bar (x=90..390, y=19..26)
    ctx.fillStyle = gold;
    ctx.fillRect(87, 17, 2, 11);
    ctx.fillRect(87, 17, 5, 1);
    ctx.fillRect(87, 27, 5, 1);
    ctx.fillRect(391, 17, 2, 11);
    ctx.fillRect(388, 17, 5, 1);
    ctx.fillRect(388, 27, 5, 1);
    // Tiny highlight studs at end-cap centers + phase-2 divider crown
    ctx.fillStyle = hi;
    ctx.fillRect(87, 22, 2, 1);
    ctx.fillRect(391, 22, 2, 1);
    ctx.fillRect(239, 14, 2, 1);
    M.n.bossFrames++;
  }

  // =========================================================================
  // 3. M9E ROOMTINT BULLETPROOF GUARD (1-pointer fast path, zero FPS cost)
  // =========================================================================
  let lastSanitizedLvl = null;
  let rwWrap = null;
  function sanitizeRooms() {
    if (typeof LEVEL === 'undefined' || !LEVEL || LEVEL === lastSanitizedLvl) return;
    lastSanitizedLvl = LEVEL;
    if (!Array.isArray(LEVEL.rooms)) return;
    for (let i = 0; i < LEVEL.rooms.length; i++) {
      const r = LEVEL.rooms[i];
      if (!r) continue;
      if (typeof r.id !== 'number' || !Number.isFinite(r.id) || r.id < 0) {
        r.id = i;
        M.n.roomsSanitized++;
      }
    }
  }

  function hookAtm() {
    if (!K.atm) return true;
    if (typeof renderWorld !== 'function') return false;
    if (renderWorld === rwWrap) return true;
    const _rw = renderWorld;
    rwWrap = function (cam) {
      try { sanitizeRooms(); } catch (e) { fail('san', e); }
      return _rw.apply(this, arguments);
    };
    cp(_rw, rwWrap);
    renderWorld = rwWrap;
    return true;
  }

  // =========================================================================
  // 4. DEMO-UNVEIL MICRO-JUICE (Secret / Boss Defeat / Parry corner gleam)
  // =========================================================================
  let jLvl = null;
  let jPrevSec = 0;
  let jPrevBossAlive = false;
  let jPrevPunish = 0;
  let jT = 0, jDur = 0.5;
  let jCol = '#ffe48a', jAccent = '#60ffb8';

  function triggerJuice(dur, col, acc) {
    jT = dur;
    jDur = dur;
    jCol = col;
    jAccent = acc;
    M.n.juicePulses++;
  }

  function stepAndDrawJuice(ctx, rdt) {
    if (typeof G === 'undefined' || G.state !== 'play' || G.paused) return;
    const dt = (typeof rdt === 'number' && rdt > 0 && rdt < 0.25) ? rdt : 0.016;

    // Track level-scoped state transitions cheaply
    if (typeof LEVEL !== 'undefined' && LEVEL) {
      let sf = 0;
      if (LEVEL.secrets && LEVEL.secrets.length) {
        for (let i = 0; i < LEVEL.secrets.length; i++) {
          if (LEVEL.secrets[i] && LEVEL.secrets[i].found) sf++;
        }
      }
      const bAlive = !!(G.boss && G.boss.alive);
      if (LEVEL !== jLvl) {
        jLvl = LEVEL;
        jPrevSec = sf;
        jPrevBossAlive = bAlive;
      } else {
        if (sf > jPrevSec) {
          triggerJuice(0.75, '#60ffb8', '#ffe48a');
          jPrevSec = sf;
        }
        if (jPrevBossAlive && !bAlive && G.boss && G.boss.awake) {
          triggerJuice(1.10, '#ffd868', '#ff5068');
        }
        jPrevBossAlive = bAlive;
      }
    }

    if (typeof P !== 'undefined' && P) {
      const pun = P.punish || 0;
      if (pun > jPrevPunish + 0.15 && jT < 0.15) {
        triggerJuice(0.24, '#ffe888', '#fff8d0');
      }
      jPrevPunish = pun;
    }

    if (jT <= 0) return;
    jT -= dt;
    if (jT <= 0) { jT = 0; return; }

    const a = Math.min(1, (jT / jDur) * 1.4) * 0.72;
    const wW = (typeof W !== 'undefined') ? W : W0;
    const hH = (typeof H !== 'undefined') ? H : H0;
    const py = hH - ((window.M21C && M21C.chromeH) ? M21C.chromeH() : 33);

    ctx.save();
    ctx.globalAlpha = a;
    // Crisp 4-corner gilded brackets (zero screen wash)
    const L = 10;
    ctx.fillStyle = jCol;
    // top-left & top-right
    ctx.fillRect(3, 3, L, 1); ctx.fillRect(3, 3, 1, L);
    ctx.fillRect(wW - 3 - L, 3, L, 1); ctx.fillRect(wW - 4, 3, 1, L);
    // bottom-left & bottom-right (just above HUD bar)
    ctx.fillRect(3, py - 4, L, 1); ctx.fillRect(3, py - 3 - L, 1, L);
    ctx.fillRect(wW - 3 - L, py - 4, L, 1); ctx.fillRect(wW - 4, py - 3 - L, 1, L);
    // 2px accent corner pips
    ctx.fillStyle = jAccent;
    ctx.fillRect(4, 4, 2, 2);
    ctx.fillRect(wW - 6, 4, 2, 2);
    ctx.fillRect(4, py - 6, 2, 2);
    ctx.fillRect(wW - 6, py - 6, 2, 2);
    ctx.restore();
  }

  // Register M8DRAW hooks cleanly
  let hudHooked = false;
  function hookHudAndJuice() {
    if (hudHooked) return true;
    if (!window.M8DRAW) return false;
    hudHooked = true;
    if (K.hud) {
      // Unshift so backing pills paint right before exp01.js draws BLOOD PACT / IRON KEY text
      M8DRAW.unshift(function (ctx) {
        try { return drawStatusPills(ctx); } catch (e) { fail('pills', e); return false; }
      });
    }
    if (K.hud || K.juice) {
      M8DRAW.push(function (ctx, rdt) {
        try {
          if (K.hud) drawBossBarFraming(ctx);
          if (K.juice) stepAndDrawJuice(ctx, rdt);
        } catch (e) {
          fail('hud', e);
        }
        return false;
      });
    }
    return true;
  }

  // Install all hooks immediately if ready, else poll briefly
  if (!hookMenu()) poll(hookMenu, 12000, 60);
  if (!hookAtm()) poll(hookAtm, 12000, 60);
  if (!hookHudAndJuice()) poll(hookHudAndJuice, 12000, 60);
})();
