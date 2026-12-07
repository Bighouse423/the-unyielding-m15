// ===== m28: t309u "Do it all. We need to shoot for 60 fps." =====
//   ?m28scourgefire=0  Seraph's Scourge lashes get the Censer's 34% chance to leave holy fire (same pyre: 6 every 0.5 s for 2.5 s, max 6)
//   ?m28perf=0         all perf changes off. Sub-switches (Low / auto-low only; High is drawn exactly as before):
//       ?m28pvm=0      hand weapons + their glow/particles drawn every 2nd frame into a cached layer (the sprites are untouched)
//       ?m28phud=0     HUD panel redrawn every 2nd frame in play (menus, pause, fades, pick screens always full rate)
//       ?m28pfx=0      Low: screen-space glow passes (wide bloom, light halos, haze, anamorphic streaks) skipped; weapon FX untouched
//       ?m28pglow=0    Low: additive glow sprites farther than 6 tiles skipped (near glows, telegraphs, pyres, projectiles all still drawn)
//       ?m28pray=0     Low and still under 24 fps: walls raycast every 3rd column instead of every 2nd (upscaled)
//       ?m28pauto=0    auto-low reacts faster: 3 slow 1-s windows in a row at >= 22 ms after 5 s of play (m27: 6 windows at > 20 ms)
//   ?m28fps=1          (debug, off by default) fps / frame-ms / quality overlay, bottom-centre
//   ?m28diff=0         Stage 7 (Necropolis) ordinary enemies: HP x0.60, damage x0.55 (m27 was x0.65 / x0.60). Bosses, vials, other stages untouched.
//   ?m28audio=0        audio polish: charged-special stingers trimmed (0.75 -> 0.65, 'ready' ping 0.5) and they dip the music to 75% while
//                      they play; the click-heavy samples (xbow crank, latch, hook, ui click, clink) go through a 7.5 kHz soft low-pass;
//                      the silent 'heal' cue (twin mend / ghost heal) plays the health-pickup sample. Music tracks are never touched.
//   ?m28comet=0        (t311u/t313u) the Censer keeps its ORIGINAL charge CENSER COMET (m26: 28, lingering fire); =0 brings back m27's HOLY FLAMES.
//                      The censer swap fix and its holy glow overlay stay.
//   ?m28holychain=0    (t307u/t313u) the regular CHAIN WHIP becomes the HOLY CHAIN WHIP: gold-white / green holy glow OVERLAY along the chain
//                      and handle (art + hand poses untouched); charge HOLY FLAMES = Fire-Serpent wave in holy colours (22 per foe, range 8,
//                      pierces) instead of CHAIN YANK (20, one foe, pull).
//   ?m28scourgelook=0  (t312u) SERAPH'S SCOURGE gets its own look instead of a scaled censer: the chain-whip base drawn over with gold-and-white
//                      segments, three radiant tails with star tips and a halo at the handle (overlay; hand poses untouched). SERAPH FLAMES kept.
//   ?m28scourgespecial=0 (t314u) the Scourge's charge becomes HEAVENLY JUDGMENT: a crack, then pillars of holy light slam down on up to 5 foes
//                      in front (11 m, ~80 deg cone, line of sight): 36 each + stagger, after the crack itself (14 to the first 4 foes on the line), a gold ring + starburst, and each pillar leaves holy fire
//                      (1.5 s of the censer pyre = 3 ticks of 6). =0 falls back to m27's SERAPH FLAMES.
//   ?m28bossmus=0      (t315u) Stage 1: clearing a side floor and taking the way forward set you down INSIDE the boss chamber, past the
//                      gate trigger (freeNear wanted a 3x3 clear spot and the transept corridor is narrow), so the gate never sealed,
//                      the Vampire Knight never woke and no boss music played. Now you are set down just outside the gate (the gate,
//                      checkpoint and intro then run as normal). Safety net on every stage: a boss that is awake and fighting within
//                      16 m with no boss music flips the music to the boss track. Bosses themselves unchanged.
//   ?m28swap=0         (t315u) walking over a floor weapon (the blueprint weapons on the side floors) no longer auto-equips it: a card asks
//                      SWAP or KEEP (keys: left/right + Enter/Space, E = swap, Esc/Backspace = keep; pad: d-pad + A, B = keep; mouse click).
//                      Either way the blueprint is registered at the Altar as before. Same weapon already in hand: no card.
//   ?m28hammername=0   (t315u) the Forgefather's Hammer charge MJOLNIR is renamed ANVIL OF WRATH (same throw, damage, cooldown, sound).
//   ?m28fin=0          (t315u) finisher frame dips: while a finisher plays, its blood sprays spawn fewer particles (High keeps
//                      60%, Low 40%; gibs, sparks and every other effect untouched) and splats walls 4 times instead of 8 (Low 2).
//   ?m28=0             everything off
(function () {
  const q = location.search, off = /[?&]m28=0(&|$)/.test(q);
  const k = n => !off && !new RegExp('[?&]m28' + n + '=0(&|$)').test(q);
  const perf = k('perf');
  const M = window.M28 = { on: !off, k: { scourgefire: k('scourgefire'), perf, pvm: perf && k('pvm'), phud: perf && k('phud'), pauto: perf && k('pauto'), pfx: perf && k('pfx'), pglow: perf && k('pglow'), pray: perf && k('pray'), diff: k('diff'), audio: k('audio'), comet: k('comet'), holychain: k('holychain'), scourgelook: k('scourgelook'), scourgespecial: k('scourgespecial'), bossmus: k('bossmus'), fin: perf && k('fin'), swap: k('swap'), hammername: k('hammername'), fps: !off && /[?&]m28fps=1(&|$)/.test(q) },
    n: { sfire: 0, vmDraw: 0, vmSkip: 0, hudDraw: 0, hudSkip: 0, c2duck: 0, soft: 0, heal: 0, silent: {} }, err: [] };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err.slice(), low: M.low(), build: typeof BUILD !== 'undefined' ? BUILD : '' });
  M.low = () => false;
  if (off) return;
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };

  // ---------- 1) Scourge holy fire ----------
  const scHeld = () => { try { return !!(P.mods && P.wpn && P.mods.m20net && P.wpn.whip === 'chain' && window.M27 && M27.k && M27.k.scourge); } catch (e) { return false; } };
  if (M.k.scourgefire) poll(() => {
    if (typeof rogueOnHit !== 'function' || !window.M20 || !M20.pyres) return false;
    const _oh = rogueOnHit;
    rogueOnHit = function (e, o) {
      const r = _oh.apply(this, arguments);
      try { if (o && !o.m20x && o.src === 'whip' && e && scHeld() && Math.random() < 0.34 && M20.pyres.length < 6) { M20.pyres.push({ x: e.x, y: e.y, t: 0, tick: 0 }); M.n.sfire++; if (window.SFX) SFX.play('fire', 0.4); } } catch (er) { fail('sfire', er); }
      return r;
    };
    return true;
  }, 200);

  // ---------- 3) Stage 7 ----------
  if (M.k.diff && window.M27 && M27.DIFF && M27.k && M27.k.diff) { M.diffOld = Object.assign({}, M27.DIFF[7]); M27.DIFF[7] = { hp: 0.60, dmg: 0.55 }; }

  // ---------- 2) performance ----------
  M.low = () => {
    try {
      const S = window.OPT && OPT.S; if (S && S.m20lqual === 'high') return false; if (S && S.m20lqual === 'low') return true;
      return !!((window.M27 && M27.n && M27.n.qlow) || (window.M20L && M20L.level >= 2));
    } catch (e) { return false; }
  };
  let frame = 0;
  if (M.k.pvm) poll(() => {
    if (typeof drawViewModel !== 'function' || typeof drawVMP !== 'function' || typeof ctxLow === 'undefined' || !ctxLow) return false;
    const _dvm = drawViewModel, _vmp = drawVMP;
    let VC = null, VX = null, ok = false, drew = false, acc = 0, active = false;
    const want = (ctx) => M.k.pvm && M.low() && ctx === ctxLow && (typeof RK === 'undefined' || RK === 1) && G.state === 'play' && !G.paused && !(window.M64B && M64B.vmBusy && M64B.vmBusy());   // m64b bug 1: never half-rate while the hands move (?m64bvm=0 = old)
    drawViewModel = function (ctx, cam) {
      if (!want(ctx)) { active = false; ok = false; return _dvm.apply(this, arguments); }
      active = true;
      if (!VC || VC.width !== ctx.canvas.width || VC.height !== ctx.canvas.height) { VC = document.createElement('canvas'); VC.width = ctx.canvas.width; VC.height = ctx.canvas.height; VX = VC.getContext('2d'); ok = false; }
      if (!ok || (frame & 1) === 0) { VX.setTransform(1, 0, 0, 1, 0, 0); VX.clearRect(0, 0, VC.width, VC.height); VX.imageSmoothingEnabled = false; const r = _dvm.call(this, VX, cam); drew = true; ok = true; M.n.vmDraw++; return r; }
      drew = false; M.n.vmSkip++;
    };
    for (const x of Object.keys(_dvm)) drawViewModel[x] = _dvm[x];
    drawVMP = function (ctx, rdt) {
      if (!active || ctx !== ctxLow) return _vmp.apply(this, arguments);
      let r; if (drew) { r = _vmp.call(this, VX, rdt + acc); acc = 0; } else acc += rdt || 0;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(VC, 0, 0); ctx.restore();
      return r;
    };
    for (const x of Object.keys(_vmp)) drawVMP[x] = _vmp[x];
    return true;
  }, 300);
  if (M.k.phud) poll(() => {
    if (typeof drawHUD !== 'function') return false;
    const _dh = drawHUD; let have = false;
    drawHUD = function (ctx) {
      const can = M.k.phud && M.low() && G.state === 'play' && !G.paused && !(G.fade > 0) && !(window.OPT && OPT.open) && !G.bigText;
      if (!can) { have = false; return _dh.apply(this, arguments); }
      if (!have || (frame & 1) === 0) { have = true; M.n.hudDraw++; return _dh.apply(this, arguments); }
      M.n.hudSkip++;
    };
    for (const x of Object.keys(_dh)) drawHUD[x] = _dh[x];
    return true;
  }, 300);

  // Low-only cuts measured with in-session A/B on stage 10 at 4x (reports/m28/logs/ab_*.txt)
  poll(() => {
    if (typeof drawSlashes !== 'function' || typeof drawSprites !== 'function' || typeof GFX === 'undefined') return false;
    const _ds = drawSlashes;
    drawSlashes = function () {
      if (!(M.k.pfx && M.low() && G.state === 'play')) return _ds.apply(this, arguments);
      const q0 = GFX.q; GFX.q = 0; M.n.pfx = (M.n.pfx || 0) + 1;
      try { return _ds.apply(this, arguments); } finally { GFX.q = q0; }
    };
    for (const x of Object.keys(_ds)) drawSlashes[x] = _ds[x];
    const _sp = drawSprites;
    drawSprites = function (c, S) {
      if (M.k.pglow && S && S.length && M.low() && G.state === 'play') {
        const px = P.x, py = P.y; const T = []; let cut = 0;
        for (let i = 0; i < S.length; i++) { const s = S[i]; if (s.add && !s.keep && ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py)) > 36) { cut++; continue; } T.push(s); }
        M.n.glowCut = (M.n.glowCut || 0) + cut; const a = Array.prototype.slice.call(arguments); a[1] = T; return _sp.apply(this, a);
      }
      return _sp.apply(this, arguments);
    };
    for (const x of Object.keys(_sp)) drawSprites[x] = _sp[x];
    if (window.M21E && typeof M21E.stride === 'function') {
      const _st = M21E.stride;
      M21E.stride = function () { const r = _st.apply(this, arguments);
        try { const S = window.OPT && OPT.S; if (M.k.pray && r === 2 && M.low() && M.fps && M.fps < 24 && G.state === 'play' && !(S && (S.m21ray === 'full' || S.m21ray === 'half' || S.m21ray === 0 || S.m21ray === 2))) { M21E.step = 3; M.n.ray3 = (M.n.ray3 || 0) + 1; return 3; } } catch (e) { }
        return r; };
      for (const x of Object.keys(_st)) M21E.stride[x] = _st[x];
    }
    return true;
  }, 300);
  // frame counter + faster auto-low + fps overlay (wraps the top-level render)
  poll(() => {
    if (typeof render !== 'function') return false;
    const _r = render; let last = 0, acc = 0, nf = 0, fps = 0, ms = 0, slow = 0, tAcc = 0, tN = 0;
    render = function (rdt) {
      frame++;
      const t0 = performance.now(); const r = _r.apply(this, arguments); const t1 = performance.now();
      if (last) { acc += t1 - last; nf++; tAcc += t1 - t0; tN++; if (acc >= 1000) { fps = 1000 * nf / acc; ms = tAcc / tN; acc = 0; nf = 0; tAcc = 0; tN = 0;
        if (G.state !== 'play') M.playT = 0;
        if (M.k.pauto && window.M27 && M27.k && M27.k.qual && !M27.n.qlow && G.state === 'play') { const S = window.OPT && OPT.S; if (!(S && (S.m20lqual === 'high' || S.m20lqual === 'low'))) {
          if (!M.playT) M.playT = t1; if (t1 - M.playT < 5000) slow = 0; else if (1000 / Math.max(1, fps) >= 22) slow++; else slow = 0;
          if (slow >= 3 && M27.lowPreset) { try { M27.lowPreset('m28fast'); M.n.fast = (M.n.fast || 0) + 1; } catch (e) { fail('fast', e); } } } } } }
      last = t1; M.fps = fps; M.ms = ms;
      if (M.k.fps) try { const c = document.getElementById('screen').getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const s = Math.max(1, c.canvas.width / 480);
        c.font = 'bold ' + (9 * s | 0) + 'px monospace'; const y0 = 214 * s; c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(150 * s, y0 - 9 * s, 180 * s, 12 * s); c.fillStyle = fps >= 55 ? '#80ff80' : fps >= 30 ? '#ffe060' : '#ff6060';
        c.fillText('FPS ' + fps.toFixed(1) + '  ' + ms.toFixed(1) + 'ms  ' + (M.low() ? 'LOW' : 'HIGH') + (M.k.perf ? '' : ' m28perf=0'), 154 * s, y0); c.restore(); } catch (e) { }
      return r;
    };
    for (const x of Object.keys(_r)) render[x] = _r[x];
    return true;
  }, 300);

  // ---------- 4) audio polish (SFX only; music files untouched) ----------
  const SYN = new Set('block,clink,dodge,finisher,fire,ghost,gib,giggle,glint,groan,heavy,hit,howl,hurt,jump,land,latch,parry,pickup,pistol,rattle,roar,screech,secret,step,stone,swing,swingH,toll,whip,windup,wing'.split(','));
  const HARSH = new Set(['xbow_crank', 'latch', 'm13_hook', 'ui_click', 'm12_clink']);
  if (M.k.audio) poll(() => {
    if (typeof SFX === 'undefined' || !SFX.fileVol || !SFX.sfxMeta || typeof SFX.play !== 'function' || typeof SFX.playBuf !== 'function') return false;
    const _p = SFX.play;
    SFX.play = function (name, vol) {
      try {
        if (name === 'heal' && !(this.buf && this.buf.heal)) { M.n.heal++; return _p.call(this, 'pickup_health', (vol == null ? 1 : vol) * 0.8); }
        if (this.ctx && !(this.buf && this.buf[name]) && !SYN.has(name) && !/^c2_/.test(name)) M.n.silent[name] = (M.n.silent[name] || 0) + 1;
      } catch (e) { }
      return _p.apply(this, arguments);
    };
    for (const x of Object.keys(_p)) SFX.play[x] = _p[x];
    const _pb = SFX.playBuf;
    SFX.playBuf = function (name) {
      try {
        if (/^c2_/.test(name) && !M._c2t) { M._c2t = 1; const fv = SFX.fileVol; for (const n of Object.keys(fv)) if (/^c2_/.test(n) && !SFX['_m28' + n]) { SFX['_m28' + n] = 1; fv[n] = n === 'c2_ready' ? 0.5 : 0.65; const m = SFX.sfxMeta[n]; if (m && n !== 'c2_ready') m.duck = 0.75; } M._c2t = 0; }
        if (/^c2_/.test(name) && name !== 'c2_ready') M.n.c2duck++;
        if (HARSH.has(name) && this.ctx && this.sfxBus) {
          if (!M.soft) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 7500; f.Q.value = 0.5; f.connect(this.sfxBus); M.soft = f; }
          const b = this.sfxBus; this.sfxBus = M.soft; M.n.soft++;
          try { return _pb.apply(this, arguments); } finally { this.sfxBus = b; }
        }
      } catch (e) { fail('pb', e); }
      return _pb.apply(this, arguments);
    };
    for (const x of Object.keys(_pb)) SFX.playBuf[x] = _pb[x];
    return true;
  }, 300);
  // ---------- 5) t311u-t313u: Censer Comet back, holy CHAIN WHIP, Scourge's own look ----------
  if (M.k.comet) poll(() => { // m27 renamed the censer's charge to HOLY FLAMES; put the m26 name back once m27's hook ran
    if (!window.M22C || !M22C.WH || !M22C.WH.censer || !window.M27) return false;
    if (M27.k && M27.k.holy && !M27.hHooked) return false;
    Object.assign(M22C.WH.censer, { nm: 'CENSER COMET', fb: 'fire' }); M.n.comet = 1; return true;
  }, 600);
  const isChain = () => { try { return !!(P && P.wpn && P.mods && P.wpn.whip === 'chain' && !P.mods.m20net && !P.mods.m20censer); } catch (e) { return false; } };
  M.hcOn = () => M.k.holychain && !M._scl && isChain();
  M.sclOn = () => { try { return !!(M.k.scourgelook && window.M27 && M27.k && M27.k.scourge && P && P.wpn && P.mods && P.wpn.whip === 'chain' && P.mods.m20net); } catch (e) { return false; } };
  const T = () => (typeof G !== 'undefined' && G.t) || 0;
  function star(ctx, x, y, r, a) { // pixel 4-point radiant star
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = 'rgba(255,215,110,' + (0.35 * a).toFixed(3) + ')'; ctx.fillRect(x - r - 2, y - 1, 2 * r + 5, 3); ctx.fillRect(x - 1, y - r - 2, 3, 2 * r + 5);
    ctx.fillStyle = 'rgba(255,250,225,' + (0.9 * a).toFixed(3) + ')'; ctx.fillRect(x - r, y, 2 * r + 1, 1); ctx.fillRect(x, y - r, 1, 2 * r + 1);
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = 'rgba(255,230,150,' + (0.6 * a).toFixed(3) + ')'; const d = Math.max(1, r >> 1); ctx.fillRect(x - d, y - d, 1, 1); ctx.fillRect(x + d, y - d, 1, 1); ctx.fillRect(x - d, y + d, 1, 1); ctx.fillRect(x + d, y + d, 1, 1);
  }
  function segs(ctx, pts, a, thick) { // gold / white alternating links over the chain
    let k = 0;
    for (let i = 1; i < pts.length; i++) {
      const x0 = pts[i - 1][0], y0 = pts[i - 1][1], x1 = pts[i][0], y1 = pts[i][1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 5));
      for (let j = 0; j < n; j++, k++) {
        const u = (j + 0.5) / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u);
        if (k % 2) { ctx.fillStyle = 'rgba(255,252,235,' + a.toFixed(3) + ')'; ctx.fillRect(x - 1, y - 1, thick, thick); }
        else { ctx.fillStyle = 'rgba(232,178,60,' + a.toFixed(3) + ')'; ctx.fillRect(x - 2, y - 1, thick + 1, thick); ctx.fillStyle = 'rgba(255,225,120,' + a.toFixed(3) + ')'; ctx.fillRect(x - 1, y - 1, thick - 1, 1); }
      }
    }
  }
  function scourgeLook(ctx, pts, amt) {
    if (!pts || pts.length < 2) return; const t = T(), pu = 0.85 + 0.15 * Math.sin(t * 5);
    const n = pts.length, p0 = pts[0];
    const tails = [[0, 1]];
    const low = M.low();
    for (const sgn of [-1, 1]) { // two extra tails fanning off the main chain
      const tp = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[Math.min(n - 1, i + 1)], r = pts[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], L = Math.hypot(dx, dy) || 1, u = i / (n - 1);
        const off = sgn * (3 + 15 * u) * (0.8 + 0.2 * Math.sin(t * 6 + i * 0.6 + sgn));
        tp.push([p[0] - dy / L * off, p[1] + dx / L * off]);
      }
      tails.push([tp, 0.8]);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = q => { ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); };
    for (const [q, w] of tails) { const qq = q === 0 ? pts : q;
      path(qq); ctx.strokeStyle = 'rgba(255,200,90,' + (0.18 * pu * w).toFixed(3) + ')'; ctx.lineWidth = 9 * w; ctx.stroke();
      path(qq); ctx.strokeStyle = 'rgba(255,245,200,' + (0.35 * pu * w).toFixed(3) + ')'; ctx.lineWidth = 2.5 * w; ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.imageSmoothingEnabled = false;
    for (const [q, w] of tails) { const qq = q === 0 ? pts : q; segs(ctx, qq, (q === 0 ? 0.95 : 0.85), q === 0 ? 3 : 2); }
    ctx.globalCompositeOperation = 'lighter';
    for (const [q, w] of tails) { const qq = q === 0 ? pts : q, e = qq[qq.length - 1];
      const g = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], q === 0 ? 16 : 10); g.addColorStop(0, 'rgba(255,250,215,' + (0.55 * pu).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,210,100,0)');
      ctx.fillStyle = g; ctx.fillRect(e[0] - 16, e[1] - 16, 32, 32); star(ctx, e[0], e[1], q === 0 ? 6 : 4, pu); }
    // halo ring around the main tip
    const e = pts[n - 1]; ctx.strokeStyle = 'rgba(255,230,140,' + (0.75 * pu).toFixed(3) + ')'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(Math.round(e[0]), Math.round(e[1]) - 9, 7, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
    if (!low) for (let j = 0; j < 5; j++) { const u = ((t * 0.5 + j / 5) % 1), i = Math.min(n - 1, Math.floor(u * (n - 1))), p = pts[i], rise = ((t * 1.6 + j * 0.31) % 1) * 8;
      ctx.fillStyle = 'rgba(255,240,190,' + ((1 - rise / 8) * 0.6).toFixed(3) + ')'; ctx.fillRect(Math.round(p[0] + Math.sin(t * 3 + j) * 2), Math.round(p[1] - rise), 2, 2); }
    ctx.restore(); M.n.sclook = (M.n.sclook || 0) + 1;
  }
  function handleHalo(ctx, hx, hy, gold) {
    const t = T(), a = 0.75 + 0.25 * Math.sin(t * 4.2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
    if (gold) { g.addColorStop(0, 'rgba(255,248,210,' + (0.34 * a).toFixed(3) + ')'); g.addColorStop(0.5, 'rgba(255,205,90,' + (0.16 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,200,90,0)'); }
    else { g.addColorStop(0, 'rgba(255,248,200,' + (0.30 * a).toFixed(3) + ')'); g.addColorStop(0.45, 'rgba(90,255,140,' + (0.16 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,255,120,0)'); }
    ctx.fillStyle = g; ctx.fillRect(hx - 26, hy - 26, 52, 52);
    if (gold) { ctx.strokeStyle = 'rgba(255,225,130,' + (0.7 * a).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(Math.round(hx), Math.round(hy) - 2, 13, 5, -0.3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  if (M.k.holychain || M.k.scourgelook) poll(() => {
    if (!window.WFX || typeof WFX.lash !== 'function' || typeof WFX.coil !== 'function' || typeof drawViewModel !== 'function' || !window.M27) return false;
    if (M27.k && M27.k.scourge && !M27.sHooked) return false; // wrap outside m27's Scourge layer
    if (M27.k && M27.k.holy && !M27.hHooked) return false;
    for (const f of ['lash', 'coil']) { const _f = WFX[f]; WFX[f] = function (ctx, pts) { const r = _f.apply(this, arguments); try {
      if (M._scl) scourgeLook(ctx, pts, 1); else if (M.hcOn() && M27.holyPts) { M27.holyPts(ctx, pts, f === 'lash' ? 1 : 0.8); M.n.hcglow = (M.n.hcglow || 0) + 1; }
    } catch (e) { fail('hc-' + f, e); } return r; }; for (const x of Object.keys(_f)) WFX[f][x] = _f[x]; }
    if (typeof WFX.whipHandle === 'function') { const _h = WFX.whipHandle; WFX.whipHandle = function (ctx, nm, hx, hy) { const r = _h.apply(this, arguments); try {
      if (typeof hx === 'number') { if (M._scl) handleHalo(ctx, hx, hy, 1); else if (M.hcOn()) handleHalo(ctx, hx, hy, 0); }
    } catch (e) { fail('hc-h', e); } return r; }; for (const x of Object.keys(_h)) WFX.whipHandle[x] = _h[x]; }
    if (M.k.scourgelook && M27.k && M27.k.scourge) { const _dvm = drawViewModel; drawViewModel = function () {
      if (!M.sclOn()) return _dvm.apply(this, arguments);
      const mn = P.mods.m20net; P.mods.m20net = 0; M._scl = 1; // draw the chain-whip base (not the censer), then the scourge overlay
      try { return _dvm.apply(this, arguments); } finally { P.mods.m20net = mn; M._scl = 0; } };
      for (const x of Object.keys(_dvm)) drawViewModel[x] = _dvm[x]; }
    if (M.k.holychain) {
      if (window.M22C && M22C.WH && M22C.WH.chain) Object.assign(M22C.WH.chain, { nm: 'HOLY FLAMES', col: '#fff0b0', rgb: [255, 240, 170], snd: 'fire_serpent', fb: 'fire' });
      try { if (typeof UPG !== 'undefined' && UPG) for (const u of UPG) if (u && u.id === 'chainwhip') { u.name = 'HOLY CHAIN WHIP'; u.desc = u.desc.replace(/\s*Charge:.*$/, '') + ' Charge: HOLY FLAMES.'; } } catch (e) { }
      try { if (typeof ALTAR !== 'undefined' && ALTAR.items) for (const it of ALTAR.items) if (it.id === 'ld_chain') it.name = 'START: HOLY CHAIN WHIP'; } catch (e) { }
    }
    M.hcHooked = 1; return true;
  }, 900);
  // ---------- 6) t314u: Seraph's Scourge charge = HEAVENLY JUDGMENT ----------
  M.cols = []; // HEAVENLY JUDGMENT light columns + seraph wings (world sprites, additive)
  if (M.k.scourgespecial) poll(() => {
    if (typeof collectSprites !== 'function' || typeof G === 'undefined' || typeof Engine === 'undefined' || !Engine.tex) return false;
    const mk = (name, w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
      const d = x.getImageData(0, 0, w, h); Engine.tex[name] = { w, h, d: new Uint32Array(d.data.buffer) }; if (Engine.imgs) Engine.imgs[name] = c; };
    mk('m28beam', 16, 64, (x, w, h) => { // pixel beam of holy light: white core, gold edges, fades at the top
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const u = Math.abs(xx - 7.5) / 8, v = yy / h, top = Math.min(1, v * 2.2), core = u < 0.2 ? 1 : u < 0.45 ? 0.75 : u < 0.75 ? 0.35 : 0.12;
        const a = core * top * (yy > h - 3 ? 0.7 : 1); if (a <= 0.02) continue; const wht = u < 0.2;
        x.fillStyle = `rgba(${255},${wht ? 252 : 222},${wht ? 235 : 130},${a.toFixed(3)})`; x.fillRect(xx, yy, 1, 1); }
      x.fillStyle = 'rgba(255,255,240,0.9)'; for (let j = 0; j < 7; j++) x.fillRect((j * 5) % 12 + 2, (j * 9 + 3) % 56, 1, 2); });
    const wing = (x, w, h, flip) => { // pixel feathered wing, root at the inner edge
      for (let f = 0; f < 6; f++) { const len = w * (0.95 - f * 0.12), y0 = 2 + f * 2.3;
        for (let i = 0; i < len; i++) { const xx = flip ? i : w - 1 - i, yy = Math.round(y0 + Math.pow(i / len, 1.6) * (h * 0.55 - f)), a = 1 - i / len * 0.45;
          x.fillStyle = f === 0 ? `rgba(255,255,240,${a})` : `rgba(255,${235 - f * 8},${190 - f * 18},${(a * 0.9).toFixed(3)})`; x.fillRect(xx, yy, 1, 2); } } };
    mk('m28wingL', 32, 20, (x, w, h) => wing(x, w, h, false)); mk('m28wingR', 32, 20, (x, w, h) => wing(x, w, h, true));
    const _cs = collectSprites; let last = 0;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      M.n.csCall = (M.n.csCall || 0) + 1;
      try { if (M.cols.length && S && S.push) { M.n.colSpr = (M.n.colSpr || 0) + 1;
        const now = performance.now(), dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
        for (let i = M.cols.length - 1; i >= 0; i--) { const c = M.cols[i]; c.t += dt; if (c.t > 1.1) { M.cols.splice(i, 1); continue; }
          const k = c.t < 0.1 ? c.t / 0.1 : Math.max(0, 1 - (c.t - 0.1) / 1.0), fl = 0.85 + 0.15 * Math.sin(c.t * 40), nw = c.t < 0.1 ? 0.5 + 5 * c.t : 1;
          S.push({ tex: 'm28beam', x: c.x, y: c.y, z: c.z, w: 1.5 * nw * (0.7 + 0.3 * k), h: 5.2, add: true, keep: 1, alpha: Math.min(1, 1.0 * k * fl), lit: false, shadow: false });
          S.push({ tex: 'glow_w', x: c.x, y: c.y, z: c.z + 0.02, w: 2.6, h: 0.8, add: true, keep: 1, alpha: 0.8 * k, lit: false, shadow: false, tint: [255, 245, 200, 1] });
          const ca = (cam && typeof cam.ang === 'number') ? cam.ang : P.ang, wk = Math.min(1, c.t / 0.22), wz = c.z + 1.25 + 0.2 * wk, wa = Math.min(1, 1.1 * k); // seraph wings opening above the foe
          for (const sd of [-1, 1]) S.push({ tex: sd < 0 ? 'm28wingL' : 'm28wingR', x: c.x - Math.sin(ca) * sd * 0.75 * wk, y: c.y + Math.cos(ca) * sd * 0.75 * wk, z: wz, w: 1.4 * (0.4 + 0.6 * wk), h: 0.9 * (0.6 + 0.4 * wk), add: true, keep: 1, alpha: wa, lit: false, shadow: false });
        }
      } } catch (e) { fail('cols', e); }
      return S;
    };
    for (const x of Object.keys(_cs)) collectSprites[x] = _cs[x];
    return true;
  }, 600);
  M.judgment = (A) => {
    const { f, hurt, isBoss, stagger, losTo, fx, burst, lite, shake, spawn, cnt, alive } = A;
    const L = [];
    for (const e of G.enemies) { try { if (!alive(e) || e.hidden) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > 11) continue;
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - P.ang), Math.cos(Math.atan2(dy, dx) - P.ang))); if (da > 0.7 || !losTo(P.x, P.y, e.x, e.y)) continue; L.push([d, e]); } catch (er) { } }
    L.sort((a, b) => a[0] - b[0]); const tg = L.slice(0, 5).map(q => q[1]);
    const pts = tg.length ? tg.map(e => [e.x, e.y]) : [[P.x + f.x * 4, P.y + f.y * 4], [P.x + f.x * 6.5 - f.y * 1.2, P.y + f.y * 6.5 + f.x * 1.2], [P.x + f.x * 6.5 + f.y * 1.2, P.y + f.y * 6.5 - f.x * 1.2]];
    try { for (const e of A.rayFoes(9, 0.6, 4)) hurt(e, 14, { heavy: 0 }, { src: 'whip', col: '#fff3c0', kb: 0.5, m20x: 1 }); } catch (er) { } // the crack itself
    for (const e of tg) { if (!alive(e)) continue; hurt(e, 36, { heavy: 1 }, { src: 'whip', col: '#fff3c0', kb: 1.5, m20x: 1 }); try { if (!isBoss(e)) stagger(e, 0.5); } catch (er) { } }
    const lowq = M.low();
    try { spawn({ kind: 'crack', key: 'net', x: P.x + f.x * 6, y: P.y + f.y * 6, z: P.z + 1.05, dx: f.x, dy: f.y, life: 0.45, col: '#fff3c0', rgb: [255, 240, 190], len: 6 }); } catch (er) { }
    for (const [x, y] of pts) {
      const z = floorAt(x, y);
      fx({ k: 'pillar', x, y, z, sz: 1.6, life: 1.1 }); M.cols.push({ x, y, z, t: 0 });
      fx({ k: 'ring', x, y, z: z + 0.08, sz: 3.2, col: [255, 235, 160], life: 0.7 });
      fx({ k: 'ring', x, y, z: z + 0.08, sz: 1.6, col: [140, 255, 160], life: 0.5 });
      fx({ k: 'star', x, y, z: z + 2.4, sz: 3.4, col: [255, 250, 220], life: 0.55, n: 8 });
      burst(x, y, z + 0.4, lowq ? 10 : 22, [255, 240, 180], 6, 0.7, 'ember'); burst(x, y, z + 0.4, lowq ? 5 : 10, [120, 255, 150], 4, 0.5);
      lite(x, y, 5, [1, 0.92, 0.6], 1.8, 0.5);
      if (window.M20 && M20.pyres && M20.pyres.length < 6) M20.pyres.push({ x, y, t: 1.0, tick: 0 });
    }
    fx({ k: 'star', x: P.x + f.x * 1.2, y: P.y + f.y * 1.2, z: P.z + 1.4, sz: 2.2, col: [255, 240, 190], life: 0.35, n: 8 });
    shake(9); try { cnt('judgment'); } catch (er) { } M.n.judg = (M.n.judg || 0) + 1; M.n.judgHits = (M.n.judgHits || 0) + tg.length;
    if (typeof SFX !== 'undefined') try { SFX.play('toll', 0.55); } catch (er) { }
  };
  if (M.k.scourgespecial) poll(() => {
    if (!window.M27 || !M27.k || !M27.k.scourge) return true;
    if (!M27.sHooked || !window.M22C || !M22C.WH || !M22C.WH.net) return false;
    Object.assign(M22C.WH.net, { nm: 'HEAVENLY JUDGMENT', col: '#fff3c0', rgb: [255, 240, 190] });
    try { const I = M20.FITEMS && M20.FITEMS.nettrident; if (I) { I.desc = I.desc.replace('SERAPH FLAMES', 'HEAVENLY JUDGMENT'); if (typeof UPG !== 'undefined') for (const u of UPG) if (u && u.id === 'm20nettrident') u.desc = I.desc; } } catch (e) { }
    M.n.jname = 1; return true;
  }, 900);
  // ---------- 7) t315u: boss music / trigger after a side floor ----------
  if (M.k.bossmus) poll(() => {
    if (!window.M20 || !M20.FL || typeof M20.FL.leave !== 'function' || typeof render !== 'function') return false;
    const FL = M20.FL, _lv = FL.leave;
    const free = (x, y) => { try { const i = (y | 0) * MW + (x | 0); return x > 0 && y > 0 && x < MW && y < MH && !SOLID[i] && Math.abs(floorAt(x, y) - floorAt(17.5, 12.5)) < 0.6; } catch (e) { return false; } };
    FL.leave = function (how) {
      const r = _lv.apply(this, arguments);
      try {
        const g = LEVEL && LEVEL.doors && LEVEL.doors.gate;
        if (r && (RUN.stage | 0) === 1 && LEVEL.kind !== 'crypt' && LEVEL.kind !== 'hub' && g && g.state === 'closed' && G.boss && G.boss.alive && !G.boss.awake && P.y < 9.9) {
          const C = [[17.5, 11.5], [17.5, 12.5], [16.5, 11.5], [18.5, 11.5], [17.5, 13.5], [16.5, 12.5], [18.5, 12.5], [17.5, 14.5]];
          for (const [x, y] of C) if (free(x, y)) { Object.assign(P, { x, y, z: floorAt(x, y), vx: 0, vy: 0, vz: 0, ang: -Math.PI / 2 }); P.lastSafe = { x, y, z: P.z }; M.n.bmove = (M.n.bmove || 0) + 1; break; }
        }
      } catch (e) { fail('bmove', e); }
      return r;
    };
    for (const x of Object.keys(_lv)) FL.leave[x] = _lv[x];
    // safety net: an awake, fighting boss near you with no boss music
    let acc = 0;
    const _r = render;
    render = function () {
      const out = _r.apply(this, arguments);
      try {
        if (++acc >= 15) { acc = 0;
          const b = G.boss;
          if (G.state === 'play' && !FL.cur && b && b.alive && b.awake && !b.hidden && b.state && b.state !== 'idle' && typeof SFX !== 'undefined' && SFX.mus && !SFX.mus.boss && !(b.dead) && Math.hypot(b.x - P.x, b.y - P.y) < 16) {
            SFX.mus.boss = true; if (!SFX.bossKey && b.type) SFX.bossKey = b.type; M.n.bmus = (M.n.bmus || 0) + 1;
          }
        }
      } catch (e) { fail('bmus', e); }
      return out;
    };
    for (const x of Object.keys(_r)) render[x] = _r[x];
    return true;
  }, 900);
  // ---------- 8) t315u: hammer special name ----------
  if (M.k.hammername) poll(() => { if (!window.M22C || !M22C.SW || !M22C.SW.forge) return false; M.hamOld = M22C.SW.forge.nm; M22C.SW.forge.nm = 'ANVIL OF WRATH'; return true; }, 600);

  // ---------- 9) t315u: floor weapons ask SWAP / KEEP ----------
  if (M.k.swap) poll(() => {
    if (!window.M20 || !M20.FITEMS || typeof PICK === 'undefined' || typeof pauseMenuInput !== 'function') return false;
    const ks = Object.keys(M20.FITEMS).filter(k => M20.FITEMS[k].kind === 'WEAPON' && PICK['m20bp_' + k]);
    if (!ks.length) return false;
    const MODK = { censer: 'm20censer', trident: 'm20trident', halberd: 'm20halberd', spade: 'm20spade', maul: 'm20maul', forgehammer: 'm20forge', nettrident: 'm20net' };
    const holding = (k) => { try { return !!(P.mods && P.mods[MODK[k]]); } catch (e) { return false; } };
    for (const k of ks) {
      const D = PICK['m20bp_' + k], _f = D.f;
      D.f = function (p) {
        if (M._swapGo || !M.k.swap || holding(k) || G.state !== 'play') return _f.apply(this, arguments);
        if (M.swapQ || (M.swapSkip === p)) return false;
        M.swapQ = { k, p, f: _f, I: M20.FITEMS[k], sel: 0, t: 0 }; G.paused = true; G.pmSel = 0; G.pmPage = null; M.n.swapAsk = (M.n.swapAsk || 0) + 1;
        try { if (typeof releaseAll === 'function') releaseAll(); } catch (e) { }
        return false;
      };
      for (const x of Object.keys(_f)) D.f[x] = _f[x];
    }
    const decide = (swap) => {
      const q = M.swapQ; if (!q) return; M.swapQ = null; G.paused = false;
      try {
        let snap = null;
        if (!swap) snap = { wpn: Object.assign({}, P.wpn), mods: Object.assign({}, P.mods), picks: RUN.picks ? RUN.picks.slice() : null };
        M._swapGo = 1; let ok; try { ok = q.f.call(PICK['m20bp_' + q.k], q.p); } finally { M._swapGo = 0; }
        if (snap) { Object.assign(P.wpn, snap.wpn); for (const x of Object.keys(P.mods)) if (!(x in snap.mods)) delete P.mods[x]; Object.assign(P.mods, snap.mods); if (snap.picks) RUN.picks = snap.picks;
          if (G.bigText) G.bigText.t2 = 'Kept your weapon. ' + (G.bigText.t2 || ''); M.n.swapKeep = (M.n.swapKeep || 0) + 1; }
        else M.n.swapYes = (M.n.swapYes || 0) + 1;
        if (ok !== false) { q.p.taken = true; try { SFX.play('pickup'); } catch (e) { } }
      } catch (e) { fail('swap', e); }
      try { if (typeof releaseAll === 'function') releaseAll(); } catch (e) { }
    };
    M.swapDecide = decide;
    const _pmi = pauseMenuInput;
    pauseMenuInput = function () {
      const q = M.swapQ; if (!q) return _pmi.apply(this, arguments);
      try {
        q.t += 1 / 60; if (q.t < 0.25) return;
        if (KP.ArrowLeft || KP.KeyA || KP.ArrowRight || KP.KeyD || KP.ArrowUp || KP.ArrowDown) { q.sel = 1 - q.sel; try { SFX.play('swing', 0.25); } catch (e) { } }
        if (KP.KeyE) return decide(true);
        if (KP.Escape || KP.Backspace || KP.PadBack) return decide(false);
        if (KP.Enter || KP.Space || KP.PadOK) return decide(q.sel === 0);
        if (typeof MBP !== 'undefined' && MBP[0] && M.swapHit != null) return decide(M.swapHit === 0);
      } catch (e) { fail('swapin', e); decide(false); }
    };
    for (const x of Object.keys(_pmi)) pauseMenuInput[x] = _pmi[x];
    addEventListener('mousemove', e => { try { if (!M.swapQ || !M.swapBox) return; const r = screen.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; M.swapHit = null;
      M.swapBox.forEach((b, i) => { if (x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]) { M.swapHit = i; M.swapQ.sel = i; } }); } catch (er) { } });
    const wrap = (str, n) => { const out = []; let line = ''; for (const w of String(str).split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line.trim()); line = w; } else line += ' ' + w; } if (line.trim()) out.push(line.trim()); return out; };
    const card = (c) => {
      const q = M.swapQ; if (!q) return; const I = q.I, pad = G.inputMode === 'pad';
      c.save(); c.fillStyle = 'rgba(10,0,20,0.78)'; c.fillRect(0, 0, W, H);
      const w = 372, h = 172, x = (W - w) / 2 | 0, y = (H - h) / 2 - 6 | 0;
      c.fillStyle = '#140818'; c.fillRect(x, y, w, h); if (typeof goldFrame === 'function') goldFrame(c, x, y, w, h, '#f0c040');
      text(c, 'NEW WEAPON', W / 2, y + 9, '#c8a0ff', 'center', 1);
      text(c, I.name, W / 2, y + 22, '#ffe080', 'center', 1.2);
      const L = wrap(I.desc || '', 48).slice(0, 4); L.forEach((l, i) => text(c, l, W / 2, y + 42 + i * 10, '#e8dcff', 'center', 0.72));
      if (window.M29 && M29.k && M29.k.card) { const yy = y + 86 + Math.max(0, L.length - 3) * 10; text(c, 'SWAP replaces your ' + (I.slot === 'whip' ? 'whip' : 'sword') + '.', W / 2, yy, '#a090b0', 'center', 0.62); text(c, 'Registered at the Altar either way.', W / 2, yy + 9, '#a090b0', 'center', 0.62); }
      else text(c, 'SWAP replaces your ' + (I.slot === 'whip' ? 'whip' : 'sword') + '. Registered at the Altar either way.', W / 2, y + 88 + Math.max(0, L.length - 3) * 10, '#a090b0', 'center', 0.62);
      const bw = 110, bh = 22, by = y + h - 50, b0 = [W / 2 - bw - 8 | 0, by, bw, bh], b1 = [W / 2 + 8 | 0, by, bw, bh]; M.swapBox = [b0, b1];
      [[b0, 'SWAP', '#80ffb0'], [b1, 'KEEP', '#ffb0a0']].forEach(([b, lb, col], i) => {
        const sel = q.sel === i; c.fillStyle = sel ? 'rgba(160,80,255,0.55)' : 'rgba(60,30,80,0.8)'; c.fillRect(b[0], b[1], b[2], b[3]);
        c.fillStyle = sel ? '#f0c040' : '#5a3a70'; c.fillRect(b[0], b[1], b[2], 1); c.fillRect(b[0], b[1] + b[3] - 1, b[2], 1); c.fillRect(b[0], b[1], 1, b[3]); c.fillRect(b[0] + b[2] - 1, b[1], 1, b[3]);
        text(c, lb, b[0] + b[2] / 2, b[1] + 7, sel ? '#ffffff' : col, 'center', 1.2);
      });
      text(c, pad ? 'D-PAD choose   A confirm   B keep' : 'LEFT/RIGHT choose  ENTER confirm  E swap  ESC keep', W / 2, y + h - 18, '#b8a8c8', 'center', 0.62);
      c.restore(); M.n.swapDraw = (M.n.swapDraw || 0) + 1;
    };
    { const _r = render; render = function () { const o = _r.apply(this, arguments); try { if (M.swapQ) card(sctx); } catch (e) { fail('swapcard', e); } return o; }; for (const x of Object.keys(_r)) render[x] = _r[x]; }
    return true;
  }, 900);
  // ---------- 10) t315u: lighter finishers ----------
  M.fin = { keepH: 0.6, keepL: 0.4, wallH: 4, wallL: 2 };
  if (M.k.fin) poll(() => {
    if (typeof addP !== 'function' || typeof wallSplatNear !== 'function' || typeof spray !== 'function') return false;
    const _ap = addP; let acc = 0, walls = 0, lastF = null;
    addP = function (o) {
      try { const F = G.finisher;
        if (M.k.fin && F && !M._inSp && o && (o.k === 'blood' || o.k === 'ecto')) { const keep = M.low() ? M.fin.keepL : M.fin.keepH; acc += keep; if (acc < 1) { M.n.finCut = (M.n.finCut || 0) + 1; return; } acc -= 1; }
      } catch (e) { }
      return _ap.apply(this, arguments);
    };
    for (const x of Object.keys(_ap)) addP[x] = _ap[x];
    const _sp = spray; // m20m's pooled spray bypasses addP, so trim the count here too
    spray = function (x, y, z, dx, dy, dz, n) {
      try { if (M.k.fin && G.finisher && typeof n === 'number' && n > 4) { const a = Array.prototype.slice.call(arguments); const k = M.low() ? M.fin.keepL : M.fin.keepH; a[6] = Math.max(4, Math.round(n * k)); M.n.finSpray = (M.n.finSpray || 0) + (n - a[6]); M._inSp = 1; try { return _sp.apply(this, a); } finally { M._inSp = 0; } } } catch (e) { }
      return _sp.apply(this, arguments);
    };
    for (const x of Object.keys(_sp)) spray[x] = _sp[x];
    const _ws = wallSplatNear;
    wallSplatNear = function () {
      try { const F = G.finisher; if (M.k.fin && F) { if (F !== lastF) { lastF = F; walls = 0; } if (++walls > (M.low() ? M.fin.wallL : M.fin.wallH)) { M.n.finWall = (M.n.finWall || 0) + 1; return; } } } catch (e) { }
      return _ws.apply(this, arguments);
    };
    for (const x of Object.keys(_ws)) wallSplatNear[x] = _ws[x];
    M.n.fin = 1; return true;
  }, 600);
})();
