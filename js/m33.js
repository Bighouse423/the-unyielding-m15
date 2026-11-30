// ===== m33: "ANYTHING ELSE WE CAN DO TO BOOST THE SCORE FOR NOW" (Nov 30 11:17 ET) =====
// Kill switches: ?m33=0 (all) and one per change:
//   ?m33evboss=0  EVENT ROOMS + BOSS: an event room you never stepped into dissolves when the boss wakes (its held foes leave the
//                 stage and the kill count) instead of returning to their posts and piling into the boss fight.
//   ?m33s6=0      STAGE 6 PACING: the Blood Arena gets 1 smaller room event (max 5 foes) instead of 2 x 8.
//   ?m33pad=0     CONTROLLER: prompts name the pad buttons everywhere (swap card, run history, controls page, results retry
//                 = SQUARE, seed box), the seed box takes D-pad digits (up/down digit, left/right delete/add, Triangle random,
//                 Square clear), the title cursor stays put behind it, and the controls page no longer draws over the captions.
//   ?m33motes=0   ART: sparse world-space dust / embers / spores tinted by each stage's haze, hidden behind walls (depth tested).
//   ?m33banner=1  (OFF by default) ART experiment: move the multi-kill banner below the crosshair near signs. Tested: it collides
//                 with the stage title card + subtitle, so it ships disabled.
// Bosses, vials, difficulty, prices, hand poses, weapon pixels and his music are untouched.
(function () {
  const Q = location.search;
  const off = /[?&]m33=0/.test(Q);
  const k = n => !off && !new RegExp('[?&]m33' + n + '=0').test(Q);
  const M = window.M33 = { on: !off, k: { evboss: k('evboss'), s6: k('s6'), pad: k('pad'), motes: k('motes'), banner: !off && /[?&]m33banner=1/.test(Q) }, n: {}, err: [] };
  if (off) return;
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };
  const copy = (a, b) => { try { for (const x of Object.keys(a)) b[x] = a[x]; } catch (e) { } return b; };
  const onSide = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const pad = () => G.inputMode === 'pad';
  const xb = () => !!(window.M15PAD && M15PAD.xb && M15PAD.xb());

  // ---------- 1+2) m32 event hooks ----------
  const H = window.M33H = {};
  if (M.k.s6) {
    H.evWant = (st, def) => st === 6 ? 1 : def;
    H.evCap = (st, def) => st === 6 ? 5 : def;
  }
  if (M.k.evboss) H.evDissolve = ev => {
    const n = (ev.held || []).length; if (!n) return true;
    for (const e of ev.held) { e.alive = false; e.dead = true; e.hidden = true; e.deathType = 'gone'; e.m33gone = 1; }
    G.totalEnemies = Math.max(0, (G.totalEnemies | 0) - n); inc('dissolved'); M.n.dissolvedFoes = (M.n.dissolvedFoes || 0) + n; return true;
  };

  // ---------- 3) controller ----------
  if (M.k.pad) {
    const nm = () => xb() ? { ok: 'A', back: 'B', y: 'Y', x: 'X' } : { ok: 'CROSS', back: 'CIRCLE', y: 'TRIANGLE', x: 'SQUARE' };
    const seedOpen = () => !!(window.M21R && M21R.open && M21R.seedbox && G.state === 'title');
    const MAP = {
      'ESC / ENTER back': b => b.back + ' back',
      'CONTROLS  -  ESC / ENTER back': b => 'CONTROLS  -  ' + b.back + ' back',
      'D-PAD choose   A confirm   B keep': b => 'D-PAD choose   ' + b.ok + ' confirm   ' + b.back + ' keep',
      'R  RETRY NOW': b => b.x + '  RETRY NOW',   // Square retries (Triangle is MORE on this screen)
      'TYPE A NUMBER': b => seedOpen() ? 'UP/DN DIGIT   < > DEL/ADD' : null,
    };
    poll(() => {
      if (typeof text !== 'function') return false;
      const _t = text;
      text = function (ctx, s) { if (typeof s === 'string' && window.TXHOOK) arguments[1] = TXHOOK(s); return _t.apply(this, arguments); };
      copy(_t, text); return true;
    }, 300, 100);
    // m21g's death-screen row said TRIANGLE for retry, but Square is the retry button (Triangle opens MORE)
    poll(() => {
      if (typeof promptRow !== 'function') return false;
      const _pr = promptRow;
      promptRow = function (ctx, parts) {
        try { if (Array.isArray(parts)) { const i = parts.indexOf(' RETRY'); if (i > 0 && parts[i - 1] === '{triangle}') { parts = parts.slice(); parts[i - 1] = '{square}'; arguments[1] = parts; inc('retryglyph'); } } } catch (e) { }
        return _pr.apply(this, arguments);
      }; copy(_pr, promptRow); return true;
    }, 300, 100);
    window.TXHOOK = s => {
      if (!pad()) return s;
      const f = MAP[s]; if (!f) return s;
      try { const r = f(nm()); if (r) { inc('glyph'); return r; } } catch (e) { fail('tx', e); }
      return s;
    };
    // seed box with the D-pad, Triangle retry on results: reads the pad's buttons directly (own edge detection), so it works
    // whichever poll path (m15pad's early menu poll or the main one) set this frame's keys
    const PB = { prev: [] };
    const padBtns = () => { try { const l = navigator.getGamepads ? navigator.getGamepads() : []; const g = PAD && PAD.idx >= 0 ? l[PAD.idx] : null; if (!g || !g.connected) return null; return Array.from(g.buttons || [], b => !!b && (typeof b === 'object' ? (b.pressed || b.value > 0.5) : b > 0.5)); } catch (e) { return null; } };
    poll(() => {
      if (typeof frameInner !== 'function') return false;
      const _fi = frameInner;
      frameInner = function () {
        try {
          if (window.M12 && M12.TM) { if (seedOpen()) { if (PB.sel == null) PB.sel = M12.TM.sel; else M12.TM.sel = PB.sel; } else PB.sel = null; }   // the title cursor stays put behind the seed box
          const bt = padBtns();
          if (bt) {
            const jp = i => bt[i] && !PB.prev[i];
            if (seedOpen()) {
              let b = M21R.buf || ''; const last = () => +(b.slice(-1) || 0);
              if (jp(12)) b = b ? b.slice(0, -1) + ((last() + 1) % 10) : '1';
              if (jp(13)) b = b ? b.slice(0, -1) + ((last() + 9) % 10) : '9';
              if (jp(15) && b.length < 9) b = b ? b + '0' : '1';
              if (jp(14)) b = b.slice(0, -1);
              if (jp(3)) b = String(100000 + ((Math.random() * 900000) | 0));
              if (jp(2)) b = '';
              if (b !== (M21R.buf || '')) { M21R.buf = b; inc('seedpad'); try { SFX.play('swing', 0.2); } catch (e) { } }
              PB.eat = 0.25;   // the D-pad belongs to the seed box while it is open
            }
            PB.prev = bt;
          }
        } catch (e) { fail('fi', e); }
        return _fi.apply(this, arguments);
      }; copy(_fi, frameInner);
      return true;
    }, 300, 100);
    poll(() => {
      if (typeof pollPad !== 'function') return false;
      const _pp = pollPad;
      pollPad = function () {
        const r0 = _pp.apply(this, arguments);
        try { if (seedOpen() && pad()) for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PadY', 'PadRestart']) delete KP[c]; } catch (e) { }
        return r0;
      }; copy(_pp, pollPad);
      return true;
    }, 300, 100);
    // controls page: the triangle/square corner hints and the TEST BUILD / FEATS captions stay hidden
    poll(() => {
      if (!(window.M12 && M12.titleHide && M12.TM)) return false;
      const _th = M12.titleHide;
      M12.titleHide = function (s, x, y) {
        try {
          if (M12.TM.ctrl && G.state === 'title') {
            if (Array.isArray(s) && (s.join('').includes('SETTINGS') || s.join('').includes('CODEX'))) return true;
            if (typeof s === 'string' && (/TEST BUILD/.test(s) || /\bFEATS$/.test(s))) return true;
          }
        } catch (e) { }
        return _th.apply(this, arguments);
      };
      return true;
    }, 300, 100);
  }

  // ---------- 4a) ambient motes (world space, depth tested) ----------
  const MO = M.MO = { p: [], key: null };
  function moteStyle() {
    const th = (RUN && RUN.cfg) || {}, nmT = String(th.theme || th.map || '');
    let hz = th.haze; try { if (!hz && typeof THEMES !== 'undefined' && THEMES[th.theme]) hz = THEMES[th.theme].haze; } catch (e) { }
    hz = hz || [150, 110, 170];
    const c = [0, 1, 2].map(i => Math.min(255, Math.round(hz[i] * 0.55 + 140)));
    const up = /arena|kennel|forge|hell|abyss/.test(nmT) ? 1 : /crypt|necro|ossuary|catac/.test(nmT) ? 0.35 : /court|belfry|roof|spire/.test(nmT) ? -0.45 : 0.08;
    return { c, up, ember: up >= 1 };
  }
  function spawnMote(m, s, near) {
    const a = Math.random() * Math.PI * 2, d = near ? 1.2 + Math.random() * 7.5 : 6 + Math.random() * 3;
    m.x = P.x + Math.cos(a) * d; m.y = P.y + Math.sin(a) * d;
    const f = typeof floorAt === 'function' ? floorAt(m.x, m.y) : 0; if (f > 50) { m.life = 0; return m; }
    m.z = f + 0.2 + Math.random() * 2.4; m.t = 0; m.life = 4 + Math.random() * 5;
    m.vx = (Math.random() - 0.5) * 0.18; m.vy = (Math.random() - 0.5) * 0.18; m.vz = s.up * (0.15 + Math.random() * 0.25);
    m.ph = Math.random() * 6.28; m.big = Math.random() < 0.18;
    return m;
  }
  function drawMotes(ctx, cam) {
    if (!M.k.motes || G.state !== 'play' || !cam || typeof ZB === 'undefined') return;
    const key = (RUN.stage | 0) + ':' + (RUN.hub ? 'h' : '') + (onSide() ? M20.FL.cur : '');
    if (key !== MO.key) { MO.key = key; MO.s = moteStyle(); MO.p = []; }
    const s = MO.s, N = (window.OPT && OPT.S && OPT.S.quality === 'low') ? 30 : 66, dt = Math.min(0.05, window.rdt || 0.016);
    while (MO.p.length < N) MO.p.push(spawnMote({}, s, true));
    const T = performance.now() / 1000;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const m of MO.p) {
      m.t += dt; if (m.t > m.life || Math.hypot(m.x - P.x, m.y - P.y) > 10) { spawnMote(m, s, false); continue; }
      m.x += (m.vx + Math.sin(T * 0.7 + m.ph) * 0.05) * dt; m.y += (m.vy + Math.cos(T * 0.6 + m.ph) * 0.05) * dt; m.z += m.vz * dt;
      const pr = project(cam, m.x, m.y, m.z); if (!pr || pr.d < 0.5 || pr.x < 0 || pr.y < 0 || pr.x >= W || pr.y >= H) continue;
      const zi = ((pr.y * RK) | 0) * EW + ((pr.x * RK) | 0); if (ZB[zi] && ZB[zi] < pr.d) continue;
      const k = m.t / m.life, fade = Math.min(1, k * 4, (1 - k) * 3), tw = 0.65 + 0.35 * Math.sin(T * (s.ember ? 9 : 3) + m.ph);
      const a = fade * tw * (s.ember ? 0.8 : 0.5) * Math.min(1, 3.5 / pr.d + 0.25); if (a < 0.03) continue;
      const sz = (pr.d < 3.5 && m.big) || pr.d < 1.6 ? 2 : 1;
      const c = s.ember ? [255, 150 + (m.ph * 10 | 0) % 60, 60] : s.c;
      ctx.globalAlpha = a; ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(pr.x | 0, pr.y | 0, sz, sz);
    }
    ctx.restore(); inc('motef');
  }
  if (M.k.motes) poll(() => {
    if (typeof drawSlashes !== 'function') return false;
    const _ds = drawSlashes;
    drawSlashes = function (ctx, cam) { try { drawMotes(ctx, cam); } catch (e) { fail('motes', e); } return _ds.apply(this, arguments); };
    copy(_ds, drawSlashes); return true;
  }, 300, 100);

  // ---------- 4b) multi-kill banner de-clutter ----------
  const BN = M.BN = { b: null };
  function busy() {
    try {
      if (G.bigText) return true;
      if (window.M21X && M21X.sub) return true;
      if (window.TIPS && TIPS.cur) return true;
      if (G.finisherPrompt || (G.finisher && G.finisher.t < 0.4)) return true;
      for (const s of (LEVEL && LEVEL.signs) || []) if (Math.hypot(s.x - P.x, s.y - P.y) < (s.r || 1.6) + 0.3) return true;
    } catch (e) { }
    return false;
  }
  function drawBan(ctx, rdt) {
    const b = BN.b; if (!b) return; b.t += rdt; if (b.t > 1.25) { BN.b = null; return; }
    if (b.y == null || (b.t < 0.15 && busy())) b.y = busy() ? 160 : 42;
    const kk = b.t, sc = kk < 0.08 ? 3 : 2, a = kk > 0.95 ? (1.25 - kk) / 0.3 : 1;
    const col = b.n >= 5 ? '#ff3040' : b.n >= 4 ? '#ff8030' : b.n >= 3 ? '#ffc040' : '#ffe9a0';
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    const y = b.y + (kk < 0.08 ? -2 : 0), w = b.txt.length * 8 * sc;
    ctx.fillStyle = 'rgba(20,0,16,0.55)'; ctx.fillRect(240 - w / 2 - 10, y - 4, w + 20, 8 * sc + 8);
    ctx.fillStyle = col; ctx.fillRect(240 - w / 2 - 10, y - 4, w + 20, 1); ctx.fillRect(240 - w / 2 - 10, y + 8 * sc + 3, w + 20, 1);
    text(ctx, b.txt, 240, y, col, 'center', sc, '#2a0008');
    if (b.n >= 3) text(ctx, 'x' + b.n, 240 + w / 2 + 16, y + 4, '#ffffff', 'left', 1);
    ctx.restore(); if (b.y !== 42) inc('banMoved');
  }

  // ---------- shared hooks ----------
  poll(() => {
    if (!(window.M9 && M9.on) || !window.M8DRAW) return false;
    M9.on('tick', dt => {
      try { if (M.k.banner && window.M11 && M11.MK && M11.MK.banner) { const b = M11.MK.banner; M11.MK.banner = null; BN.b = { txt: b.txt, n: b.n, t: b.t || 0, y: null }; } } catch (e) { fail('bantick', e); }
    });
    M8DRAW.push(function (ctx, rdt) { rdt = Math.min(0.1, rdt || 0); try { if (M.k.banner && G.state === 'play') drawBan(ctx, rdt); } catch (e) { fail('ban', e); } return false; });
    return true;
  }, 300, 100);
})();
