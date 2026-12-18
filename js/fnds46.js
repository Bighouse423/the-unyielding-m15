// fndS46a - Replace navigation guide lines with a small, subtle gothic compass arrow
//   ?fndS46=0       master switch (all fndS46a changes off; behaves identically to fndS45a)
//   ?fndS46lines=0  keep legacy guide lines (fnds33 wisps/markers/edge chevron & m9e wayfind), only show compass
//   ?fndS46comp=0   remove legacy guide lines, hide compass
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS46');
  const K = { lines: !off && !z('fndS46lines'), comp: !off && !z('fndS46comp') };
  const ST = {
    lvl: null, px: -1, py: -1, pt: 0, path: [], goal: null,
    rel: 0, disp: 0, lastT: 0, initAng: false, vis: false, cx: 0, cy: 0,
  };
  const M = window.FNDS46 = {
    on: !off, k: K, n: {}, err: [], v: 'fndS46a',
    st: () => ({ on: M.on, k: Object.assign({}, K), n: Object.assign({}, M.n), err: M.err.slice() }),
    dbg: () => ({ visible: ST.vis, cx: ST.cx, cy: ST.cy, goal: ST.goal, pathLen: ST.path.length, relAng: +ST.rel.toFixed(3), dispAng: +ST.disp.toFixed(3) }),
  };
  if (off) return;

  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  const fail = (t, e) => { if (M.err.length < 24) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) try { b[k] = a[k]; } catch (e) { } };
  const poll = (fn, d0) => {
    let tries = 0;
    const go = () => {
      let ok = false;
      try { ok = fn(); } catch (e) { fail('poll', e); ok = true; }
      if (!ok && ++tries < 900) setTimeout(go, 100);
    };
    setTimeout(go, d0 || 200);
  };
  const angd = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const now = () => performance.now() / 1000;

  // ---------------------------------------------------------------- 1. Suppress legacy guide lines
  function killFnds33Lines() {
    if (!K.lines) return;
    try {
      if (window.FNDS33 && FNDS33.k) {
        if (FNDS33.k.guide) { FNDS33.k.guide = false; cnt('s33GuideOff'); }
        if (FNDS33.k.idle) { FNDS33.k.idle = false; cnt('s33IdleOff'); }
      }
    } catch (e) { fail('s33kill', e); }
  }
  killFnds33Lines();

  // Suppress m9e.js wayfind() trail wisps & gate beacon without mutating saved settings
  if (K.lines) {
    poll(() => {
      if (typeof renderAtmos !== 'function') return false;
      if (renderAtmos._fndS46) return true;
      const _ra = renderAtmos;
      renderAtmos = function (cam) {
        const S = window.OPT && OPT.S;
        let had = false, prev;
        if (S) { had = Object.prototype.hasOwnProperty.call(S, 'nav'); prev = S.nav; S.nav = 0; }
        try { return _ra.apply(this, arguments); }
        finally {
          if (S) { if (had) S.nav = prev; else delete S.nav; }
        }
      };
      cp(_ra, renderAtmos);
      renderAtmos._fndS46 = 1;
      cnt('m9eHooked');
      return true;
    }, 100);
  }

  // ---------------------------------------------------------------- 2. Subtle gothic pixel-art compass


  function isHub() {
    return typeof RUN !== 'undefined' && RUN.hub && typeof LEVEL !== 'undefined' && LEVEL && LEVEL.kind === 'hub';
  }
  function isBossActive() {
    if (typeof LEVEL !== 'undefined' && LEVEL && LEVEL.doors && LEVEL.doors.gate && LEVEL.doors.gate.state === 'sealed') return true;
    if (typeof G !== 'undefined' && G && G.boss && G.boss.awake && G.boss.alive) return true;
    return false;
  }
  function currentGoal() {
    if (typeof LEVEL === 'undefined' || !LEVEL || typeof P === 'undefined' || !P) return null;
    if (isBossActive()) return null;
    if (isHub()) {
      const g = LEVEL.doors && LEVEL.doors.gate;
      const hasRuns = typeof SAVE !== 'undefined' && SAVE && SAVE.stats && SAVE.stats.runs > 0;
      if (!hasRuns && Math.hypot(P.x - 10.5, P.y - 4.5) > 2.2) return { x: 10.5, y: 5.4, kind: 'altar' };
      return { x: 10.5, y: g ? g.y + 0.5 : 21.5, kind: 'descent' };
    }
    if (typeof RUN === 'undefined' || !RUN.on) return null;
    const g = LEVEL.doors && LEVEL.doors.gate;
    const cp1 = LEVEL.checkpoints && LEVEL.checkpoints[1];
    if (!g || !cp1) return null;
    return { x: cp1.x, y: cp1.y, kind: g.state === 'open' ? 'open' : 'gate' };
  }

  function computePath(tx, ty) {
    const out = [];
    try {
      if (typeof MW === 'undefined' || typeof MH === 'undefined' || typeof SOLID === 'undefined') return out;
      const sx = P.x | 0, sy = P.y | 0, gx = tx | 0, gy = ty | 0;
      if (sx < 0 || sy < 0 || sx >= MW || sy >= MH || gx < 0 || gy < 0 || gx >= MW || gy >= MH) return out;
      const s = sy * MW + sx, t = gy * MW + gx;
      if (s === t) return out;
      const hasFH = typeof FH !== 'undefined' && FH && FH.length === MW * MH;
      for (let pass = 0; pass < 2; pass++) {
        const checkLedge = pass === 0 && hasFH;
        const prev = new Int32Array(MW * MH).fill(-1);
        const q = [s]; prev[s] = s; let h = 0;
        while (h < q.length) {
          const c = q[h++];
          if (c === t) break;
          const cx = c % MW, cy = (c / MW) | 0;
          for (let k = 0; k < 4; k++) {
            const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0);
            const ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
            if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
            const n = ny * MW + nx;
            if (prev[n] >= 0 || SOLID[n] === 1) continue;
            if (checkLedge && FH[n] > FH[c] + 1.2) continue;
            prev[n] = c; q.push(n);
          }
        }
        if (prev[t] >= 0) {
          for (let c = t; c !== s; c = prev[c]) out.push(c);
          out.reverse();
          return out;
        }
      }
    } catch (e) { fail('bfs', e); }
    return out;
  }

  // Pre-render tiny 24x24 gothic compass bezel once (zero per-frame bezel cost)
  let BEZEL = null;
  function getBezel() {
    if (BEZEL) return BEZEL;
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const x = c.getContext('2d');
    const cx = 12, cy = 12;
    // Outer dark iron rim
    x.fillStyle = 'rgba(10, 3, 18, 0.88)';
    x.beginPath(); x.arc(cx, cy, 10.5, 0, Math.PI * 2); x.fill();
    // Inner obsidian face
    x.fillStyle = 'rgba(18, 8, 32, 0.78)';
    x.beginPath(); x.arc(cx, cy, 8.5, 0, Math.PI * 2); x.fill();
    // Subtle purple inner ring (matches minimap border)
    x.strokeStyle = 'rgba(90, 58, 138, 0.75)';
    x.lineWidth = 1;
    x.beginPath(); x.arc(cx, cy, 8.2, 0, Math.PI * 2); x.stroke();
    // Antique brass outer bezel ring
    x.strokeStyle = '#9a7a42';
    x.lineWidth = 1;
    x.beginPath(); x.arc(cx, cy, 9.6, 0, Math.PI * 2); x.stroke();
    // Subtle top-arc brass sheen
    x.strokeStyle = 'rgba(214, 182, 110, 0.55)';
    x.beginPath(); x.arc(cx, cy, 9.6, -Math.PI * 0.8, -Math.PI * 0.2); x.stroke();
    // Crisp 1px cardinal ticks (N slightly brighter to anchor forward direction)
    x.fillStyle = '#c8a862'; x.fillRect(11, 2, 2, 2);   // top (ahead)
    x.fillStyle = '#745c36'; x.fillRect(11, 20, 2, 2);  // bottom
    x.fillStyle = '#745c36'; x.fillRect(2, 11, 2, 2);   // left
    x.fillStyle = '#745c36'; x.fillRect(20, 11, 2, 2);  // right
    BEZEL = c;
    return BEZEL;
  }

  function drawCompass(ctx) {
    ST.vis = false;
    if (!K.comp) return;
    if (typeof G === 'undefined' || !G || G.state !== 'play' || G.paused) return;
    const goal = currentGoal();
    ST.goal = goal;
    if (!goal) { ST.path = []; return; }

    const dist = Math.hypot(goal.x - P.x, goal.y - P.y);
    if (dist < 1.5) return;

    // Refresh BFS path at most ~2x/sec or on tile/level change
    const t = now();
    const dt = ST.lastT ? Math.min(0.1, Math.max(0, t - ST.lastT)) : 0.016;
    ST.lastT = t;
    const px = P.x | 0, py = P.y | 0;
    if (ST.lvl !== LEVEL || ST.px !== px || ST.py !== py || t - ST.pt > 0.45) {
      if (ST.lvl !== LEVEL) ST.initAng = false;
      ST.lvl = LEVEL; ST.px = px; ST.py = py; ST.pt = t;
      ST.path = computePath(goal.x, goal.y);
    }

    // Target next corridor step (~3 tiles ahead along BFS path) or direct goal if close
    let tx = goal.x, ty = goal.y;
    if (dist > 3.5 && ST.path.length > 1) {
      const idx = Math.min(ST.path.length - 1, 3);
      const cell = ST.path[idx];
      tx = (cell % MW) + 0.5;
      ty = ((cell / MW) | 0) + 0.5;
    }

    const rel = angd(Math.atan2(ty - P.y, tx - P.x) - P.ang);
    ST.rel = rel;
    if (!ST.initAng) { ST.disp = rel; ST.initAng = true; }
    else { ST.disp = angd(ST.disp + angd(rel - ST.disp) * Math.min(1, dt * 12)); }

    // Placement: centered neatly below minimap when minimap is visible, otherwise tucked top-right
    const VW = (ctx.canvas && ctx.canvas.width) || (typeof W !== 'undefined' ? W : 480);
    const mb = G.m20mmBox;
    const cx = mb ? Math.round((mb[0] + mb[1]) * 0.5) : (VW - 18);
    const cy = mb ? (mb[3] + 13) : 20;
    ST.cx = cx; ST.cy = cy; ST.vis = true;

    const bez = getBezel();
    const ang = -Math.PI / 2 + ST.disp;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const tipX = cx + ca * 6.5, tipY = cy + sa * 6.5;
    const backX = cx - ca * 3.8, backY = cy - sa * 3.8;
    const sideL_X = cx - ca * 2.2 - sa * 2.6, sideL_Y = cy - sa * 2.2 + ca * 2.6;
    const sideR_X = cx - ca * 2.2 + sa * 2.6, sideR_Y = cy - sa * 2.2 - ca * 2.6;

    ctx.save();
    ctx.globalAlpha = 0.84;
    ctx.drawImage(bez, cx - 12, cy - 12);

    // Subtle dark backing for arrow contrast
    ctx.fillStyle = '#0e0416';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(sideL_X, sideL_Y);
    ctx.lineTo(backX, backY);
    ctx.lineTo(sideR_X, sideR_Y);
    ctx.closePath();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(10, 3, 18, 0.85)';
    ctx.stroke();

    // Gothic muted-gold/bone directional arrow
    ctx.fillStyle = (goal.kind === 'open' || goal.kind === 'altar') ? '#e8c870' : '#d6c288';
    ctx.fill();

    // Tiny bright tip glint + brass center pin
    ctx.fillStyle = '#fff3d0';
    ctx.fillRect(Math.round(cx + ca * 4.5) - 0.5, Math.round(cy + sa * 4.5) - 0.5, 1, 1);
    ctx.fillStyle = '#7a5e32';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
    ctx.restore();
    cnt('compDraw');
  }

  // ---------------------------------------------------------------- 3. Hook drawHUD AFTER fnds33.js
  poll(() => {
    if (typeof drawHUD !== 'function') return false;
    // Wait for fnds33 to hook drawHUD (unless fndS33=0 disabled it)
    if (window.FNDS33 && FNDS33.on && !FNDS33.hudHooked) return false;
    if (drawHUD._fndS46) return true;
    killFnds33Lines();
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      killFnds33Lines();
      // Temporarily clear FNDS33.GD.goal during inner drawHUD so fnds33's edgeChevron doesn't draw
      let savedGoal = null, hadGD = false;
      if (K.lines && window.FNDS33 && FNDS33.GD && FNDS33.GD.goal) {
        hadGD = true;
        savedGoal = FNDS33.GD.goal;
        FNDS33.GD.goal = null;
      }
      let r;
      try { r = _dh.apply(this, arguments); }
      finally {
        if (hadGD && window.FNDS33 && FNDS33.GD) FNDS33.GD.goal = savedGoal;
      }
      try { drawCompass(ctx); } catch (e) { fail('comp', e); }
      return r;
    };
    cp(_dh, drawHUD);
    drawHUD._fndS46 = 1;
    M.hudHooked = 1;
    cnt('hudHooked');
    return true;
  }, 300);
})();
