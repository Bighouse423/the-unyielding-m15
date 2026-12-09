// ===== m37 (pt362u "do it all bro. get this to a 10") =====
// Master kill: ?m37=0. Every item has its own switch (?m37<name>=0). Saves: tub_m37 (public), settings carried, additive only.
//   ?m37aim=0      AIM ASSIST row back to ON/OFF (m37: DEFAULT / LIGHT / OFF; DEFAULT = the exact old behaviour, still the default)
//   ?m37bossres=0  no HD BOSS FIGHTS setting (m37: AUTO default = only in HD 2X, only while a boss/mini-boss fight is dropping frames,
//                  the world renders at Classic resolution, back to HD 3 s after the fight; HD 2X = never; CLASSIC = every boss fight)
//   ?m37practice=0 no PRACTICE ROOM (m37: opt-in - SETTINGS > PRACTICE ROOM ON adds it to the title menu; off by default.
//                  Not a run: no shards, stats, feats or run saves; dummies never die; BACKSPACE / TAB / CREATE leaves)
//   ?m37censer=0   old censer handle (m37: the spiked iron cap that read as a second head is trimmed to a plain ferrule)
//   ?m37read=0 / ?m37gore=0  stage + gore readability (section 6)
//   ?m37chunks=0 / ?m37flare=0 / ?m37nav=0  smaller+fewer chunks, less wall flare, easier navigation (sections 7-9)
//   ?m37tight=0  hit-confirm crosshair marker (section 10)
//   ?m37trim=1     (m38: OFF by default - t372u 'keep the stage lengths the same as they were'; opt in with ?m37trim=1)
//                  stages 8-10 keep their first layout (m37: like m32's stage 6-7 trim, the shortest of 14 seeded layouts from the
//                  same generator; foe count padded back to the untrimmed number; bosses, vials, foe types and stats unchanged)
// Does not touch bosses, vials, difficulty numbers, hand poses, weapon pixels or his music.
(function () {
  const Q = location.search;
  const off = /[?&]m37=0(&|$)/.test(Q);
  const k = (n, def) => { const m = new RegExp('[?&]m37' + n + '=([01])(&|$)').exec(Q); return off ? false : (m ? m[1] === '1' : def); };
  const M = window.M37 = { on: !off, k: { aim: k('aim', true), bossres: k('bossres', true), practice: k('practice', true), trim: k('trim', false) }, n: {}, err: [] };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  const poll = (f, ms = 200, max = 150) => { let n = 0; const go = () => { let ok = false; try { ok = f(); } catch (e) { fail('poll', e); ok = true; } if (!ok && n++ < max) setTimeout(go, ms); }; go(); };
  const copy = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; };
  M.fail = fail; M.inc = inc; M.poll = poll; M.copy = copy;
  if (off) return;

  // ---------- generic settings rows (main page, before HELP) ----------
  const ROWS = []; M.ROWS = ROWS;   // {id, l, v:()=>str, step:(dir)=>void, after:'hd'}
  poll(() => {
    if (!window.OPT || typeof OPT.rows !== 'function' || typeof OPT.input !== 'function') return false;
    const _rows = OPT.rows.bind(OPT);
    OPT.rows = function () {
      const L = _rows(); if (this.page && this.page !== 'main') return L;
      for (const r of ROWS) {
        if (L.some(x => x && x.id === r.id)) continue;
        const row = { t: 'opt', id: r.id, l: r.l, v: r.v };
        let at = r.after ? L.findIndex(x => x && x.id === r.after) : -1;
        if (at < 0) { const h = L.findIndex(x => x && x.t === 'hdr' && /HELP/i.test(x.l || '')); at = h >= 0 ? h - 1 : L.length - 1; }
        L.splice(at + 1, 0, row);
      }
      return L;
    };
    const _in = OPT.input.bind(OPT);
    OPT.input = function (rdt) {
      try {
        if (OPT.open && (OPT.page === 'main' || !OPT.page)) {
          const L = OPT.rows(), r = L[OPT.sel], R = r && ROWS.find(x => x.id === r.id);
          if (R) {
            const left = KP.ArrowLeft || KP.KeyA, right = KP.ArrowRight || KP.KeyD || KP.Enter || KP.Space || KP.PadOK;
            let d = left ? -1 : right ? 1 : 0; if (!d && MBP[0]) d = 1;
            if (d) { R.step(d); try { OPT.save(); } catch (e) { } try { SFX.play('ui_click', 0.6); } catch (e) { } for (const kk of ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'Enter', 'Space', 'PadOK']) delete KP[kk]; MBP[0] = false; }
          }
        }
      } catch (e) { fail('optin', e); }
      return _in(rdt);
    };
    M.optHooked = 1; return true;
  });
  const S = () => (window.OPT && OPT.S) || {};

  // ---------- 1) AIM ASSIST: DEFAULT / LIGHT / OFF ----------
  if (M.k.aim) poll(() => {
    if (typeof aimAssist !== 'function' || typeof PM_PAD === 'undefined' || typeof pmAct !== 'function') return false;
    const row = PM_PAD.find(r => r.id === 'pas'); if (!row) return true;
    const NAME = v => v === 0 || v === false ? 'OFF' : v === 0.5 ? 'LIGHT' : 'DEFAULT';
    row.label = () => 'AIM ASSIST  ' + NAME(PADCFG.assist);
    const _pa = pmAct;
    pmAct = function (id, dir) {
      if (id === 'pas') { const o = [1, 0.5, 0]; let i = o.indexOf(PADCFG.assist === true ? 1 : PADCFG.assist === false ? 0 : PADCFG.assist); if (i < 0) i = 0; PADCFG.assist = o[(i + (dir < 0 ? 2 : 1)) % 3]; try { savePadCfg(); } catch (e) { } inc('aimStep'); return; }
      return _pa.apply(this, arguments);
    }; copy(_pa, pmAct);
    const _aa = aimAssist;
    aimAssist = function () {
      const r = _aa.apply(this, arguments);
      if (r && PADCFG.assist === 0.5) { r.slow = 1 - (1 - (r.slow == null ? 1 : r.slow)) * 0.5; if (r.pull) r.pull *= 0.5; }
      return r;
    }; copy(_aa, aimAssist);
    M.aimHooked = 1; return true;
  });

  // ---------- 2) HD BOSS FIGHTS: AUTO / HD 2X / CLASSIC ----------
  if (M.k.bossres) {
    const MODES = ['AUTO', 'HD 2X', 'CLASSIC'];
    const mode = () => { const v = S().m37bossres; return v === 1 || v === 2 ? v : 0; };
    ROWS.push({ id: 'm37bossres', l: 'HD BOSS FIGHTS', after: 'hd', v: () => MODES[mode()] + (M.bossDrop ? ' (CLASSIC NOW)' : ''), step: d => { S().m37bossres = (mode() + (d < 0 ? 2 : 1)) % 3; } });
    const BR = M.br = { drop: false, nearT: -1e9, slowN: 0, ivs: [], last: 0, drops: 0, restores: 0 };
    poll(() => {
      if (typeof setRenderScale !== 'function' || typeof resize !== 'function') return false;
      const _srs = setRenderScale;
      // m20m's "keep explicit HD" wrapper turns any k=1 back into 2 when HD is chosen; for the boss fallback only, call through
      // it with the HD flag briefly hidden (restored in the same tick; nothing is saved).
      const srs1 = () => { const S0 = window.OPT && OPT.S, h = S0 ? S0.hd : undefined; if (S0 && h === true) S0.hd = 1; try { return _srs(1); } finally { if (S0 && h === true) S0.hd = h; } };
      setRenderScale = function (k2) { if (BR.drop) return srs1(); return _srs.call(this, k2); };
      copy(_srs, setRenderScale);
      const near = e => e && e.alive && e.awake && Math.hypot(e.x - P.x, e.y - P.y) < 16;
      const fight = () => {
        if (typeof G === 'undefined' || G.state !== 'play') return false;
        if (near(G.boss)) return true; if (window.M20 && M20.FL && near(M20.FL.boss)) return true;
        for (const e of G.enemies) if (e.alive && e.awake && (e.maxhp >= 600 || (e.d && e.d.boss)) && Math.hypot(e.x - P.x, e.y - P.y) < 12) return true;
        return false;
      };
      const loop = t => { if (BR.last) { BR.ivs.push(t - BR.last); if (BR.ivs.length > 30) BR.ivs.shift(); } BR.last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      const setDrop = v => { if (BR.drop === v) return; BR.drop = v; M.bossDrop = v; if (v) { BR.drops++; if (srs1()) resize(); } else { BR.restores++; /* m8 apply() raises it again next frame if HD is still wanted */ } };
      setInterval(() => {
        try {
          const m = mode(), now = performance.now();
          const wantsHd = BR.drop || (typeof RK !== 'undefined' && RK >= 2);
          if (m === 1 || !wantsHd || document.hidden) { setDrop(false); return; }
          const f = fight(); if (f) BR.nearT = now;
          if (!f && now - BR.nearT > 3000) { setDrop(false); BR.slowN = 0; return; }
          if (!f || BR.drop) return;
          if (m === 2) { setDrop(true); return; }
          // AUTO: 30-frame window; average over 18.5 ms or 4+ frames over 25 ms, twice in a row (~0.4 s)
          const a = BR.ivs; if (a.length < 20) return; let s = 0, hard = 0; for (const v of a) { s += v; if (v > 25) hard++; }
          if (s / a.length > 18.5 || hard >= 4) { if (++BR.slowN >= 2) setDrop(true); } else BR.slowN = 0;
        } catch (e) { fail('bossres', e); }
      }, 200);
      M.brHooked = 1; return true;
    });
  }

  // ---------- 3) PRACTICE ROOM (opt-in) ----------
  if (M.k.practice) {
    ROWS.push({ id: 'm37prac', l: 'PRACTICE ROOM', v: () => S().m37prac ? 'ON (TITLE MENU)' : 'OFF', step: () => { S().m37prac = !S().m37prac; } });
    const PR = M.pr = { on: false, t: 0, tip: 0, dummies: [] };
    const TIPS_KB = ['BLOCK: hold F / MMB as he swings', 'PARRY: tap F / MMB just before the hit lands', 'ROLL: Q / E / V through a swing', 'FINISHER: parry, then strike while he reels', 'CHARGE: hold attack, release for your special', 'SHOOT: RMB / K at the far target'];
    const TIPS_PAD = ['BLOCK: hold L2 as he swings', 'PARRY: tap L2 just before the hit lands', 'ROLL: Circle / B through a swing', 'FINISHER: parry, then R2 while he reels', 'CHARGE: hold R2, release for your special', 'SHOOT: R1 at the far target'];
    function spawn(type, dx, dy, passive) {
      const st = LEVEL.start; const a = st.ang || -Math.PI / 2;
      let x = st.x + Math.cos(a) * dx - Math.sin(a) * dy, y = st.y + Math.sin(a) * dx + Math.cos(a) * dy;
      if (typeof isSolid === 'function' && typeof cellAt === 'function' && isSolid(cellAt(x, y))) { x = st.x + Math.cos(a) * 2.5; y = st.y + Math.sin(a) * 2.5; }
      const e = makeEnemy(type, x, y); e.m37dummy = 1; e.m12dummy = true; e.noShards = true; e.hp = e.maxhp = 99999; e.awake = !passive;
      if (passive) { e.d = Object.assign({}, e.d, { speed: 0, dmg: 0 }); e.m37post = 1; }
      else { e.d = Object.assign({}, e.d, { dmg: 6, windup: Math.max(0.85, e.d.windup || 0.6), recover: Math.max(1.0, e.d.recover || 0.6), speed: (e.d.speed || 1) * 0.8 }); }
      G.enemies.push(e); return e;
    }
    M.startPractice = function () {
      try { SFX.init && SFX.init(); } catch (e) { }
      RUN.on = false; RUN.hub = false; if (typeof applyThemeDefault === 'function') applyThemeDefault(); newGame();
      G.enemies = []; G.pickups = [];
      const st = LEVEL.start; P.x = st.x; P.y = st.y; P.ang = st.ang || -Math.PI / 2; P.hp = P.maxhp; P.mana = P.maxmana;
      PR.dummies = [spawn('skeleton', 3, 0, false), spawn('zombie', 5, 2.2, true), spawn('zombie', 7, -2.2, true)];
      PR.on = true; PR.t = 0; PR.tip = 0; G.state = 'play'; G.fade = 1; inc('practice');
    };
    M.endPractice = function () {
      PR.on = false; newGame(); G.state = 'title'; G.fade = 1; if (typeof applyThemeDefault === 'function') applyThemeDefault();
      if (window.M12 && M12.TM) { M12.TM.msg = 'PRACTICE ROOM - LEFT'; M12.TM.msgT = 2; }
    };
    // title menu entry only when the setting is on
    setInterval(() => {
      try {
        if (!window.M12 || !M12.MENU) return; const want = !!S().m37prac, i = M12.MENU.findIndex(m => m.id === 'm37prac');
        if (want && i < 0) { const p = M12.MENU.findIndex(m => m.id === 'play'); M12.MENU.splice(p + 1, 0, { id: 'm37prac', l: 'PRACTICE ROOM' }); }
        else if (!want && i >= 0) { M12.MENU.splice(i, 1); if (M12.TM) M12.TM.sel = Math.min(M12.TM.sel | 0, M12.MENU.length - 1); }
      } catch (e) { fail('pmenu', e); }
    }, 250);
    poll(() => {
      if (!window.M12 || typeof M12.menuAct !== 'function' || typeof frameInner !== 'function' || typeof killEnemy !== 'function') return false;
      const _ma = M12.menuAct; M12.menuAct = function (id) { if (id === 'm37prac') { M.startPractice(); return; } return _ma.apply(this, arguments); }; copy(_ma, M12.menuAct);
      const _ke = killEnemy;
      killEnemy = function (e) { if (PR.on && e && e.m37dummy) { e.hp = e.maxhp; e.alive = true; e.dead = false; inc('dummySave'); return; } return _ke.apply(this, arguments); }; copy(_ke, killEnemy);
      const _fi = frameInner;
      frameInner = function () {
        if (PR.on) {
          try {
            if (G.state !== 'play' || RUN.on) PR.on = false;
            else {
              if (KP.Backspace || KP.Tab || KP.PadTip || KP.PadSelect) { for (const kk of ['Backspace', 'Tab', 'PadTip', 'PadSelect']) delete KP[kk]; M.endPractice(); return; }
              if (P.hp < P.maxhp * 0.4) P.hp = P.maxhp * 0.4; P.mana = P.maxmana;
              for (const e of PR.dummies) { if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp; if (e.m37post) { e.awake = false; e.vx = e.vy = 0; } else if (!e.awake && e.alive) e.awake = true; }
              PR.t += 1 / 60; if (PR.t > 7) { PR.t = 0; PR.tip = (PR.tip + 1) % TIPS_KB.length; }
            }
          } catch (e) { fail('prac', e); }
        }
        return _fi.apply(this, arguments);
      }; copy(_fi, frameInner);
      // overlay
      if (typeof drawHUD === 'function') {
        const _dh = drawHUD;
        drawHUD = function (ctx) {
          const r = _dh.apply(this, arguments);
          if (PR.on) try {
            const pad = G.inputMode === 'pad', cx = (typeof Wd === 'number' ? Wd : 480) / 2;
            ctx.save(); ctx.fillStyle = 'rgba(10,2,20,0.72)'; ctx.fillRect(cx - 120, 62, 240, 33); ctx.fillStyle = 'rgba(240,192,64,0.6)'; ctx.fillRect(cx - 120, 62, 240, 1); ctx.restore();
            text(ctx, 'PRACTICE ROOM - dummies never die', cx, 66, '#ffe080', 'center');
            text(ctx, (pad ? TIPS_PAD : TIPS_KB)[PR.tip], cx, 76, '#d8c8f0', 'center');
            text(ctx, pad ? 'CREATE  leave' : 'BACKSPACE / TAB  leave', cx, 86, '#8070a8', 'center');
          } catch (e) { fail('pracdraw', e); }
          return r;
        }; copy(_dh, drawHUD);
      }
      M.pracHooked = 1; return true;
    });
  }

  // ---------- 4) STAGES 8-10 TRIM (pacing) ----------
  if (M.k.trim) {
    const TH = { kennels: 1, cathedral: 1, throne: 1 };
    const pathLen = () => { const p = LEVEL.path || []; let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (LEVEL.gatePath && p.length) d += Math.hypot(LEVEL.gatePath[0] - p[p.length - 1][0], LEVEL.gatePath[1] - p[p.length - 1][1]); return d; };
    const side = () => { try { return !!(window.M20 && M20.FL && M20.FL.cur); } catch (e) { return false; } };
    M.trim = { picks: [] };
    const vials = () => { let n = 0; for (const a of [LEVEL.pickups, typeof G !== 'undefined' ? G.pickups : null]) if (Array.isArray(a)) for (const q of a) if (q && (q.type === 'vial' || q.type === 'rose')) n++; return n; };
    poll(() => {
      if (typeof buildCrypt !== 'function' || !window.M32) return false;   // after m32's wrapper (so its own stage 6-7 trim still runs inside)
      const _bc = buildCrypt;
      buildCrypt = function (theme, seed) {
        let use = seed, base = null;
        try {
          const main = RUN.on && !RUN.hub && !side() && RUN.cfg && TH[RUN.cfg.theme] && seed === ((RUN.seed + RUN.stage * 7919) | 0);
          if (main) {
            const R0 = Math.random; let best = null; const t0 = performance.now();
            for (let kk = 0; kk < 14; kk++) {
              const sd = (seed + kk * 104729) | 0; let ss = (sd >>> 0) || 1; Math.random = () => ((ss = (Math.imul(ss, 1664525) + 1013904223) >>> 0) / 4294967296);
              try { _bc.call(this, theme, sd); } finally { Math.random = R0; }
              const ns = (LEVEL.spawns || []).length, len = pathLen(), vi = vials();
              if (kk === 0) base = { len: Math.round(len), ns, elite: !!LEVEL.eliteRoom, vi };
              const sc = len + (LEVEL.eliteRoom || !base.elite ? 0 : 1000) + (ns < 0.75 * base.ns ? 400 : 0) + (ns > Math.ceil(1.12 * base.ns) ? 400 : 0) + (vi < base.vi ? 600 : 0);
              if (!best || sc < best.sc) best = { sd, sc, len: Math.round(len), k: kk, ns, vi, elite: !!LEVEL.eliteRoom };
            }
            use = best.sd; best.ms = Math.round(performance.now() - t0); best.base = base; best.theme = RUN.cfg.theme; M.trim.last = best; M.trim.picks.push(best); if (M.trim.picks.length > 12) M.trim.picks.shift(); inc('trim');
          }
        } catch (e) { fail('trim', e); use = seed; }
        let r;
        if (base) { const R0 = Math.random; let ss = (use >>> 0) || 1; Math.random = () => ((ss = (Math.imul(ss, 1664525) + 1013904223) >>> 0) / 4294967296); try { r = _bc.call(this, theme, use); } finally { Math.random = R0; } try { M.trim.last.got = Math.round(pathLen()); M.trim.last.gotVi = vials(); } catch (e) { } }
        else r = _bc.call(this, theme, use);
        try {   // same foe count as the untrimmed layout (filler clones only; never elite / boss / ambush)
          if (use !== seed && base && LEVEL.spawns && LEVEL.spawns.length < base.ns) {
            const pool = LEVEL.spawns.filter(q => !q[3]); let ss = (use >>> 0) || 7; const rr = () => ((ss = (Math.imul(ss, 1664525) + 1013904223) >>> 0) / 4294967296);
            let add = base.ns - LEVEL.spawns.length, tries = 0, pad = 0;
            while (add > 0 && pool.length && tries++ < 400) {
              const q = pool[(rr() * pool.length) | 0], a = rr() * 6.283, d = 0.8 + rr() * 1.2, x = q[1] + Math.cos(a) * d, y = q[2] + Math.sin(a) * d;
              if ((typeof blocked === 'function' && blocked(x, y, 99, 0.35, 0)) || Math.abs(floorAt(x, y) - floorAt(q[1], q[2])) > 0.3) continue;
              LEVEL.spawns.push([q[0], x, y]); add--; pad++;
            }
            M.trim.last.pad = pad; M.trim.last.final = LEVEL.spawns.length;
          }
        } catch (e) { fail('trimpad', e); }
        return r;
      }; copy(_bc, buildCrypt);
      M.trimHooked = 1; return true;
    });
  }
  // ---------- 5) CENSER: ONE HEAD (t363u "theres still two heads on the censer whip") ----------
  // The m20p censer HANDLE ends in a spiked iron mace cap (rows 6-29, spikes out to x 40-84); with the gold censer pot swinging
  // on the chain it reads as a second head. m34b only cleaned the pot's knob. Fix: trim the cap to the shaft's own width
  // (x 53-71, outline kept), so the handle ends in a plain iron ferrule and the pot is the only head. Same in its glow and
  // sheen layers, so HD / Classic / swing / Comet / HUD slot all match. ?m37censer=0 = old handle.
  M.k.censer = k('censer', true);
  if (M.k.censer) {
    const OL = [0x16, 0x06, 0x22], X0 = 53, X1 = 71, Y0 = 0, Y1 = 29;
    const fixTex = A => { try { if (A && A.tex && A.img) { const x = A.img.getContext('2d'); A.tex.d = new Uint32Array(x.getImageData(0, 0, A.img.width, A.img.height).data.buffer); } } catch (e) { fail('ctex', e); } };
    const cen = M.cen = { done: false, n: 0 };
    const apply = () => {
      const A = window.M20P && M20P.ready && M20P.art && M20P.art.censer; if (!A || !A.spr || !A.spr.img) return false;
      const c = A.spr.img; if (c.width !== 110 || c.height !== 150 || !c.getContext) { fail('censer', 'size'); return true; }
      const x = c.getContext('2d'), id = x.getImageData(0, 0, 110, 150), d = id.data, I = (xx, yy) => (yy * 110 + xx) * 4;
      if (d[I(42, 13) + 3] < 20 && d[I(78, 20) + 3] < 20) { cen.done = 'clean'; return true; }   // no spikes: not the art this was made for
      for (let yy = Y0; yy <= Y1; yy++) for (let xx = 0; xx < 110; xx++) {
        const j = I(xx, yy);
        if (xx < X0 || xx > X1 || yy < 7) { if (d[j + 3]) { d[j + 3] = 0; cen.n++; } }
        else if (xx <= X0 + 1 || xx >= X1 - 1 || yy === 7) { d[j] = OL[0]; d[j + 1] = OL[1]; d[j + 2] = OL[2]; d[j + 3] = 255; }
      }
      x.putImageData(id, 0, 0); fixTex(A.spr);
      const op = []; for (let yy = 0; yy < 40; yy++) for (let xx = 0; xx < 110; xx++) if (d[I(xx, yy) + 3] > 20) op.push(xx, yy);
      for (const sl of ['sheen', 'glow']) {
        const g = A[sl] && A[sl].img; if (!g || !g.getContext || g.width !== 110 || g.height !== 150) continue;
        const gx = g.getContext('2d'), gd = gx.getImageData(0, 0, 110, 150), q = gd.data;
        for (let yy = 0; yy <= Y1 + 4; yy++) for (let xx = 0; xx < 110; xx++) {
          const j = I(xx, yy) + 3; if (!q[j]) continue;
          if (sl === 'sheen') { if (xx < X0 || xx > X1 || yy < 7) q[j] = 0; continue; }
          let best = 1e9; for (let i = 0; i < op.length; i += 2) { const dx = xx - op[i], dy = yy - op[i + 1], v = dx * dx + dy * dy; if (v < best) best = v; }
          const kk = Math.max(0, Math.min(1, 1 - (Math.sqrt(best) - 3) / 6)); if (kk < 1) q[j] = Math.round(q[j] * kk);
        }
        gx.putImageData(gd, 0, 0); fixTex(A[sl]);
      }
      cen.done = true; inc('censer'); return true;
    };
    let t = 0; const iv = setInterval(() => { try { if (apply() || ++t > 600) clearInterval(iv); } catch (e) { fail('censer', e); clearInterval(iv); } }, 25);
  }
  // ---------- 6) READABILITY (pt366u "make the stages and gore more readable ... make it wonderful") ----------
  //   ?m37read=0  enemies in dark corners get a light floor + firmer rim (never brighter than a lit foe), pickups get a contact
  //               shadow + a glow that grows with distance, and a faint boss-gate beacon far away (WAYFINDING SUBTLE = faint,
  //               FULL = clearer, OFF = none).
  //   ?m37gore=0  gibs/blood chunks that sit in FRONT of a foe, pickup or projectile go see-through (45%); resting gibs dry
  //               darker after 4 s (less noise, one consistent look); every bone pile (skeleton remains and the ossuary/kennel bone-pile props) uses the shaded bone-scatter art
  //               instead of the flat white blob; respects BLOOD AMOUNT (OFF = untouched) and adds no flashes.
  M.k.read = k('read', true); M.k.gore = k('gore', true); M.k.nav = k('nav', true); M.k.flare = k('flare', true); M.k.chunks = k('chunks', true);
  if (M.k.read || M.k.gore || M.k.nav) poll(() => {
    if (typeof collectSprites !== 'function' || typeof lightAt !== 'function' || typeof PICK === 'undefined') return false;
    const PTX = new Set(Object.keys(PICK).map(x => PICK[x].tex)), L = [0, 0, 0];
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S2 = _cs.apply(this, arguments);
      try {
        if (G.state !== 'play' && G.state !== 'dead') return S2;
        const rd = M.k.read && !M.bypassRead, gr = M.k.gore && !M.bypassGore && !(window.OPT && OPT.S && OPT.S.blood === 0);
        if (!rd && !gr && !(M.k.nav && !M.bypassNav)) return S2;
        const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), add = [];
        const tg = [];   // things gore must not hide: [dep, ang, halfAng]
        for (const s of S2) {
          if (s.dep === undefined) s.dep = (s.x - cam.x) * dx + (s.y - cam.y) * dy;
          const isE = s.ent === 1 && s.tex && !s.add && !s.tell, isP = !s.add && PTX.has(s.tex), isPr = s.add && s.lit === false && /fireball|bolt|orb|proj|spit|skull/i.test(s.tex || '');
          if (rd && isE && s.lit !== false && s.dep > 0.3) {
            lightAt(s.x, s.y, L); const lum = L[0] * 0.3 + L[1] * 0.59 + L[2] * 0.11;
            if (lum < 0.6) { s.glow = (s.glow || 0) + Math.min(0.24, (0.6 - lum) * 0.45); s.rim = Math.max(s.rim === undefined ? 1 : s.rim, 1.35); M.n.rdLift = (M.n.rdLift || 0) + 1; }
          }
          if (rd && isP && s.dep > 0.3) {
            const fz = floorAt(s.x, s.y); if (fz < 50) add.push({ tex: 'glow_w', x: s.x + dx * 0.03, y: s.y + dy * 0.03, z: fz - 0.04, w: 0.55, h: 0.12, alpha: 0.5, soft: true, lit: false, tint: [8, 0, 16, 1], rim: 0, dep: s.dep + 0.03 });
          }
          if (rd && s.tex === 'glow_w' && s.add && s.w === 0.85 && s.h === 0.85 && s.dep > 5) s.alpha = Math.min(0.85, (s.alpha || 0.5) * (1 + Math.min(0.6, (s.dep - 5) * 0.06)));   // pickup halo carries further
          if (gr && (isE || isP || isPr) && s.dep > 0.3) { const lat = -(s.x - cam.x) * dy + (s.y - cam.y) * dx; tg.push(s.dep, lat / s.dep, (s.w || 0.5) * 0.5 / s.dep, (s.z || 0), (s.z || 0) + (s.h || 1)); }
          if (gr && s.tex === 'bonepile') { const corpse = s.w === 0.9 && Math.abs(s.h - 0.32) < 0.01; s.tex = 'bonescatter'; s.w = corpse ? 1.0 : s.w * 1.05; s.h = s.w * 0.39; s.rim = 0.45; M.n.bones = (M.n.bones || 0) + 1; }
        }
        if (gr) {
          const T = G.time || G.t || 0;
          for (const s of S2) {
            if (!(s.rot !== undefined && s.tex && /^gib|^piece/.test(s.tex)) && !(s.sub && s.blood === 0.85)) continue;
            if (s.dep < 0.3) continue;
            const lat = -(s.x - cam.x) * dy + (s.y - cam.y) * dx, an = lat / s.dep, ha = (s.w || 0.2) * 0.5 / s.dep;
            for (let i = 0; i < tg.length; i += 5) {
              if (s.dep >= tg[i] - 0.05) continue;
              if (Math.abs(an - tg[i + 1]) < ha + tg[i + 2]) { s.alpha = Math.min(s.alpha === undefined ? 1 : s.alpha, 0.45); M.n.goreSee = (M.n.goreSee || 0) + 1; break; }
            }
          }
          for (const p of G.particles) {
            if (p.k !== 'gib' || !p.rest) continue;
            if (p.m37r === undefined) p.m37r = T;
          }
        }
        if (add.length) { for (const a of add) S2.push(a); S2.sort((a, b) => b.dep - a.dep); }
        if (M.k.nav && !M.bypassNav && LEVEL.gatePath && RUN.on && !RUN.hub) {
          const nv = window.OPT && OPT.S ? (OPT.S.nav === undefined ? 1 : OPT.S.nav) : 1, g = LEVEL.gatePath, d = Math.hypot(g[0] - cam.x, g[1] - cam.y);
          const bossOn = G.boss && G.boss.awake;
          if (nv > 0 && d > 9 && !bossOn) {
            const fz = floorAt(g[0], g[1]), dep = (g[0] - cam.x) * dx + (g[1] - cam.y) * dy;
            if (fz < 50 && dep > 0.5) { const a = (nv === 2 ? 0.2 : 0.1) * Math.min(1, (d - 9) / 6) * (0.85 + 0.15 * Math.sin((G.t || 0) * 2)); S2.unshift({ tex: 'glow_w', x: g[0], y: g[1], z: fz - 0.2, w: 0.7, h: 3.2, add: true, alpha: a, lit: false, tint: [255, 200, 120, 1], rim: 0, dep }); M.n.beacon = (M.n.beacon || 0) + 1; }
          }
        }
      } catch (e) { fail('read', e); }
      return S2;
    }; copy(_cs, collectSprites);
    // dried gibs: resting gib sprites get darker after 4 s (consistent dark-red / bone look, less glitter)
    if (M.k.gore && typeof G !== 'undefined') {
      const _cs2 = collectSprites;
      collectSprites = function (cam) {
        const S2 = _cs2.apply(this, arguments);
        try {
          if (M.bypassGore || (window.OPT && OPT.S && OPT.S.blood === 0)) return S2;
          const T = G.time || G.t || 0, map = new Map();
          for (const p of G.particles) if (p.k === 'gib' && p.rest && p.m37r !== undefined && T - p.m37r > 4) map.set(p.tex + '|' + p.x.toFixed(3) + '|' + p.y.toFixed(3), Math.min(1, (T - p.m37r - 4) / 3));
          if (map.size) for (const s of S2) { if (!s.tex || !/^gib/.test(s.tex)) continue; const kk = map.get(s.tex + '|' + s.x.toFixed(3) + '|' + s.y.toFixed(3)); if (kk) { s.tint = /bone|stone/.test(s.tex) ? [70, 60, 50, 0.3 * kk] : [60, 0, 8, 0.4 * kk]; s.rim = 0.5; } }
        } catch (e) { fail('dry', e); }
        return S2;
      }; copy(_cs2, collectSprites);
    }
    M.readHooked = 1; return true;
  });
  // ---------- 7) CHUNKS (t368u/t369u "body chunks are cool, but less ... smaller so it doesnt take up half my screen") ----------
  // ?m37chunks=0. Visual only (gibs never touch gameplay): fewer gibs per kill (x0.55), every gib / body piece drawn smaller
  // (gibs x0.6, pieces x0.55), and a hard cap on screen size (gib <= 4% of screen height, piece <= 9%) so a chunk next to the
  // camera can never cover the view; chunks closer than 1.4 fade out. Respects BLOOD AMOUNT.
  if (M.k.chunks) poll(() => {
    if (typeof gibs !== 'function' || typeof collectSprites !== 'function' || typeof EP === 'undefined') return false;
    const _g = gibs;
    gibs = function (x, y, z, n) { const a = Array.prototype.slice.call(arguments); if (!M.bypassChunks && n > 1) { a[3] = Math.max(1, Math.round(n * 0.55)); M.n.gibCut = (M.n.gibCut || 0) + (n - a[3]); } return _g.apply(this, a); }; copy(_g, gibs);
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S2 = _cs.apply(this, arguments);
      if (M.bypassChunks || G.state === 'title') return S2;
      try {
        const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
        for (const s of S2) {
          const gib = s.rot !== undefined && typeof s.tex === 'string' && /^gib/.test(s.tex) && !s.sub, piece = !!(s.sub && s.blood === 0.85);
          if (!gib && !piece) continue;
          const dep = s.dep !== undefined ? s.dep : (s.x - cam.x) * dx + (s.y - cam.y) * dy; if (dep <= 0.15) continue;
          let k = gib ? 0.6 : 0.55; const cap = (gib ? 0.04 : 0.09) * EH * dep / EP;
          if (s.h * k > cap) k = cap / s.h; if (s.w * k > cap * 1.6) k = Math.min(k, cap * 1.6 / s.w);
          s.w *= k; s.h *= k;
          if (dep < 1.4) s.alpha = Math.min(s.alpha === undefined ? 1 : s.alpha, Math.max(0, (dep - 0.6) / 0.8));
          M.n.chunk = (M.n.chunk || 0) + 1;
        }
      } catch (e) { fail('chunks', e); }
      return S2;
    }; copy(_cs, collectSprites);
    M.chunkHooked = 1; return true;
  });

  // ---------- 8) FLARE (t368u "less flare on the walls and shit") ----------
  // ?m37flare=0. Visual only: world bloom x0.65, the wide bloom pass + prop halos (torches, braziers, cauldrons) x0.45,
  // anamorphic streaks follow the bloom (x0.65), torch/brazier/candle glow sprites x0.55 and their flame glow x0.5, ambient motes/embers half as many.
  // Mood (colour grade, lights, fog) unchanged; telegraphs, pickups, projectiles and boss glows are untouched.
  if (M.k.flare) poll(() => {
    if (typeof FX === 'undefined' || typeof drawSlashes !== 'function' || typeof collectSprites !== 'function' || typeof addP !== 'function') return false;
    let bk = FX.bloomK === undefined ? 1 : FX.bloomK;
    Object.defineProperty(FX, 'bloomK', { configurable: true, get() { return bk * (M.bypassFlare ? 1 : 0.65); }, set(v) { bk = v; } });
    const halo = new Set();
    const _sl = drawSlashes;
    drawSlashes = function (ctx) {
      if (M.bypassFlare || !ctx || ctx.m37f) return _sl.apply(this, arguments);
      const di = ctx.drawImage; ctx.m37f = 1;
      ctx.drawImage = function (im) {
        if (this.globalCompositeOperation === 'lighter' && im && im.width) {
          const GX = typeof GFX !== 'undefined' ? GFX : null, wide = !!(GX && GX.bl2 && im === GX.bl2.c), hal = !!(GX && GX.halo && im.width === 64 && im.height === 64 && Object.values(GX.halo).includes(im));
          if (wide || hal) { const a = this.globalAlpha; this.globalAlpha = a * 0.45; try { return di.apply(this, arguments); } finally { this.globalAlpha = a; M.n.flareCut = (M.n.flareCut || 0) + 1; } }
        }
        return di.apply(this, arguments);
      };
      try { return _sl.apply(this, arguments); } finally { ctx.drawImage = di; ctx.m37f = 0; }
    }; copy(_sl, drawSlashes);
    let propKey = null, PK = new Set();
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S2 = _cs.apply(this, arguments);
      if (M.bypassFlare || G.state === 'title') return S2;
      try {
        if (propKey !== LEVEL.props) { propKey = LEVEL.props; PK = new Set(); for (const pr of LEVEL.props || []) if (/torch|brazier|candelabra|sconce|cauldron|lamp|candle/.test(pr.type || '')) PK.add(Math.round(pr.x * 10) + ',' + Math.round(pr.y * 10)); }
        if (PK.size) for (const s of S2) { if (s.lit !== false || !PK.has(Math.round(s.x * 10) + ',' + Math.round(s.y * 10))) continue; if (s.add && s.tex === 'glow_w') s.alpha = (s.alpha || 0) * 0.55; else if (/^g?flame\d/.test(s.tex || '') && s.glow) s.glow *= 0.5; }
      } catch (e) { fail('flare', e); }
      return S2;
    }; copy(_cs, collectSprites);
    const _ap = addP; let cnt = 0;
    addP = function (p) { if (!M.bypassFlare && p && (p.k === 'mote' || p.k === 'ember') && !p.src && ((++cnt) % 2) === 0) { M.n.moteCut = (M.n.moteCut || 0) + 1; return p; } return _ap.apply(this, arguments); }; copy(_ap, addP);
    M.flareHooked = 1; return true;
  });

  // ---------- 9) NAV (t368u "make the stages easier to navigate") ----------
  // ?m37nav=0. No layout or collision change. Minimap: walls, floor and the unexplored edge drawn in clearer colours,
  // a bigger outlined player arrow; plus the faint boss-gate beacon (section 6) that only shows once you are far from it
  // and follows WAYFINDING (OFF = none, SUBTLE = faint, FULL = clearer).
  if (M.k.nav) poll(() => {
    if (typeof drawRunHUD !== 'function') return false;
    const MAP = { '#7a62b0': '#c4b0f0', '#2a1a48': '#463470', '#2f7a56': '#48d890' };
    const _rh = drawRunHUD;
    drawRunHUD = function (ctx) {
      if (M.bypassNav || !ctx) return _rh.apply(this, arguments);
      const fr = ctx.fillRect, fl = ctx.fill;
      const sw = c => { const f = c.fillStyle; const m = typeof f === 'string' && MAP[f]; if (m) { c.fillStyle = m; return f; } return null; };
      ctx.fillRect = function () { const o = sw(this); try { return fr.apply(this, arguments); } finally { if (o) this.fillStyle = o; } };
      ctx.fill = function () { const o = sw(this); try { return fl.apply(this, arguments); } finally { if (o) this.fillStyle = o; } };
      let r; try { r = _rh.apply(this, arguments); } finally { ctx.fillRect = fr; ctx.fill = fl; }
      try {
        const B = G.m20mmBox; if (B && G.state === 'play') {   // the minimap was drawn this frame: [x0,x1,y0,y1]
          const PX = 3, CW = (window.FNDG && FNDG.mm) ? 30 : 24, CHh = (window.FNDG && FNDG.mm) ? 19 : 16, X0 = B[0] + 3, Y0 = B[2] + 3, ox = Math.floor(P.x) - (CW >> 1), oy = Math.floor(P.y) - (CHh >> 1);
          const px = X0 + (P.x - ox) * PX, py = Y0 + (P.y - oy) * PX, a = P.ang;
          const tri = (sz) => { ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * sz * 1.6, py + Math.sin(a) * sz * 1.6); ctx.lineTo(px + Math.cos(a + 2.5) * sz, py + Math.sin(a + 2.5) * sz); ctx.lineTo(px + Math.cos(a - 2.5) * sz, py + Math.sin(a - 2.5) * sz); ctx.closePath(); };
          ctx.save(); ctx.globalAlpha = 1; ctx.fillStyle = '#10001c'; tri(4.4); fl.call(ctx); ctx.fillStyle = '#ffe080'; tri(3); fl.call(ctx); ctx.restore(); M.n.mmArrow = (M.n.mmArrow || 0) + 1;
        }
      } catch (e) { fail('nav', e); }
      return r;
    }; copy(_rh, drawRunHUD);
    M.navHooked = 1; return true;
  });
  // ---------- 10) TIGHT (t370u "tighter stage graphics/gameplay ... make it excellent") ----------
  // ?m37tight=0. Display only, no timing / damage / balance change:
  //  - hit confirm: a crisp 4-tick marker on the crosshair the frame a hit lands (white), red + larger on a kill,
  //    gold on a crit/heavy; 0.14 s, never covers the target (ticks sit 6-10 px off the centre)
  //  - consistent prop scale: bone piles share one art + size rule (section 6), chunk size rule (section 7)
  M.k.tight = k('tight', true);
  if (M.k.tight) poll(() => {
    if (typeof damageEnemy !== 'function' || typeof drawHUD !== 'function') return false;
    const HM = M.hm = { t: 0, kind: 0, n: 0 };
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const was = e && e.alive, hp0 = e ? e.hp : 0;
      const r = _de.apply(this, arguments);
      try {
        if (was && e && !(o && (o.env || o.friendly)) && G.state === 'play' && (e.hp < hp0 || !e.alive) && !(e.dead && e.summoned && o && o.heavy && G.boss && !G.boss.alive)) {
          const kind = !e.alive ? 2 : (o && (o.crit || o.heavy)) ? 1 : 0; if (kind >= HM.kind || HM.t <= 0) HM.kind = kind; HM.t = M.hmHold || 0.14; HM.n++;
        }
      } catch (er) { fail('hm', er); }
      return r;
    }; copy(_de, damageEnemy);
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      const r = _dh.apply(this, arguments);
      try {
        if (HM.t > 0 && !M.bypassTight && G.state === 'play') {
          HM.t -= 1 / 60; const a = Math.max(0, Math.min(1, HM.t / 0.14 * 1.4)), cx = (typeof W === 'number' ? W : 480) / 2, cy = (typeof H === 'number' ? H : 270) / 2;
          const big = HM.kind === 2 ? 1.35 : 1, r0 = 6 * big, r1 = 10 * big; ctx.save(); ctx.globalAlpha = a;
          for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            ctx.fillStyle = '#12001c'; for (let d = r0 - 1; d <= r1 + 1; d++) ctx.fillRect(Math.round(cx + sx * d) - 1, Math.round(cy + sy * d) - 1, 3, 3);
            ctx.fillStyle = HM.kind === 2 ? '#ff3a40' : HM.kind === 1 ? '#ffd060' : '#ffffff'; for (let d = r0; d <= r1; d++) ctx.fillRect(Math.round(cx + sx * d), Math.round(cy + sy * d), 1, 1);
          }
          ctx.restore();
        }
      } catch (er) { fail('hmdraw', er); }
      return r;
    }; copy(_dh, drawHUD);
    M.tightHooked = 1; return true;
  });
})();
