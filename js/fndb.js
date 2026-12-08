// ===== fndB (slice B, playtester b112 fixes). Master ?fndB=0 = the pin (df4cb699) exactly: this file does nothing.
//   ?fndBedge=0   off-screen / behind-you hits: a stronger directional pixel edge flash (full-height side band toward the hit, both sides + bottom when it came from behind, top when overhead; 0.5 s) + a short panned 'hurt' sting (the m64i heavy/hit sting is swapped for it)
//   ?fndBcalm=0   Stage 1 only: the foes around the start wake a little later (+14 s after the grace) and every third of them sleeps until you come within 4.5 tiles, hurt it, or ~32 s pass. No foe is removed, no stat changes; the Vampire Knight is untouched
//   ?fndBblock=0  a shield BLOCK of a ranged shot (no source foe, or one 3+ tiles away): gold spark burst + the existing 'm12_clink' sample + a small 'BLOCKED' pop above the crosshair (no damage number)
// No new assets; draws with the game's own text() and pixel fills.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndB');
  const M = window.FNDB = { on: !off, k: {}, n: {}, err: [], v: 'fndBa' };
  for (const k of ['edge', 'calm', 'block']) M.k[k] = !off && !z('fndB' + k);
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 400)) setTimeout(go, 100); }; setTimeout(go, 3500); };   // after m64g / m64i have installed their own wraps
  const SW = () => typeof W === 'number' ? W : 480, SH = () => typeof H === 'number' ? H : 270;
  const ad = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
  const BOT = () => { try { return G.paused ? 0 : 36; } catch (e) { return 0; } };
  const halfFov = () => { try { return Math.atan((SW() / 2) / (typeof PROJ === 'number' ? PROJ : 240)); } catch (e) { return 0.6; } };
  let rdt = 0, lpn = 0; const tick = () => { const pn = performance.now(); rdt = lpn ? cl((pn - lpn) / 1000, 0, 0.05) : 0; lpn = pn; };
  const FX = M.FX = [], POP = M.POP = [];

  // ---------- 1. off-screen / behind hits ----------
  function sting(o, k, up) {
    try {
      const S = window.SFX; if (!S || !S.ctx || S.muted || S.cap) return false;
      const b = S.buf && (S.buf.hurt || S.buf.hit); if (!b) return false;
      const c = S.ctx, t = c.currentTime; if (M._st && t - M._st < 0.09) return true; M._st = t;
      const behind = Math.abs(o) > Math.PI / 2;
      const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = up ? 1.28 : behind ? 0.84 : 1.0;
      const f = c.createBiquadFilter(); if (up) { f.type = 'highpass'; f.frequency.value = 600; } else if (behind) { f.type = 'lowpass'; f.frequency.value = 1500; } else { f.type = 'lowpass'; f.frequency.value = 6000; }
      const g = c.createGain(); g.gain.value = 0.42 + 0.3 * k; s.connect(f); let node = f;
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = cl(Math.sin(o) * 0.9, -0.9, 0.9); f.connect(p); node = p; }
      node.connect(g); g.connect(S.sfxBus || S.master); s.start(t); s.stop(t + Math.min(0.45, b.duration)); cnt('sting'); return true;
    } catch (e) { fail('sting', e); return false; }
  }
  const px = (ctx, x, y, w, h) => ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  function drawEdge(ctx) {
    const w = SW(), h = SH(), hb = h - BOT();
    for (let i = FX.length - 1; i >= 0; i--) {
      const e = FX[i]; e.t += rdt; const D = 0.5; if (e.t > D) { FX.splice(i, 1); continue; }
      const u = e.t / D, a = (u < 0.12 ? 1 : Math.pow(1 - (u - 0.12) / 0.88, 1.5)) * (0.6 + 0.4 * e.k);
      const T = Math.round(16 + 30 * e.k);
      const sides = []; if (e.up) sides.push('t');
      if (!e.up || Math.abs(e.o) > 0.5) { if (e.behind) { sides.push('l', 'r', 'b'); } else sides.push(e.o > 0 ? 'r' : 'l'); }
      ctx.save();
      for (const sd of sides) {
        const band = (d, col, al) => { ctx.globalAlpha = a * al; ctx.fillStyle = col;
          if (sd === 'l') px(ctx, 0, 0, d, hb); else if (sd === 'r') px(ctx, w - d, 0, d, hb); else if (sd === 't') px(ctx, 0, 0, w, d); else px(ctx, 0, hb - d, w, d); };
        const k2 = sd === 'b' ? 0.8 : 1;
        band(Math.round(T * k2), '#a00018', 0.5); band(Math.round(T * 0.6 * k2), '#a00018', 0.45); band(Math.round(T * 0.3 * k2), '#ff1030', 0.55); band(3, '#ff4060', 0.9);
      }
      ctx.restore();
    }
  }

  // ---------- 3. ranged block pop ----------
  function drawPop(ctx) {
    const w = SW(), h = SH();
    for (let i = POP.length - 1; i >= 0; i--) {
      const e = POP[i]; e.t += rdt; const D = 0.65; if (e.t > D) { POP.splice(i, 1); continue; }
      const u = e.t / D, al = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3, sc = u < 0.12 ? 0.6 + 0.5 * (u / 0.12) : 1.1 - 0.1 * Math.min(1, (u - 0.12) / 0.2);
      const cx = Math.round(w / 2 + e.sx * 14), cy = Math.round(h * 0.40 - 10 * u);
      ctx.save(); ctx.globalAlpha = al;
      // pixel sparkle: 8 short gold rays that fly outward, then fade
      const R0 = 7 + 22 * Math.min(1, u * 2.2), n = 8; ctx.fillStyle = '#fff0b0';
      for (let j = 0; j < n; j++) { const an = j * Math.PI * 2 / n + 0.39, r = R0 + (j & 1 ? 4 : 0); if (u < 0.45) px(ctx, cx + Math.cos(an) * r, cy + 22 + Math.sin(an) * r * 0.7, 2, 2); }
      ctx.globalAlpha = al * 0.9; ctx.fillStyle = '#ffd84a'; if (u < 0.3) { px(ctx, cx - 1, cy + 14, 3, 17); px(ctx, cx - 8, cy + 21, 17, 3); }
      ctx.globalAlpha = al; if (typeof text === 'function') text(ctx, 'BLOCKED', cx, cy, '#ffe9a0', 'center', sc);
      ctx.restore();
    }
  }
  poll(() => {
    if (typeof hurtPlayer0 !== 'function' || !window.M11) return false;
    const _h = hurtPlayer0;
    hurtPlayer0 = function (dmg, sx, sy, opt) {
      const h0 = P.hp, pt0 = P.parryFlash; const r = _h.apply(this, arguments);
      try {
        if (r === 'hit' && M.k.edge && sx !== undefined && !(opt && opt.env)) {
          const lost = Math.max(0, h0 - P.hp), o = ad(Math.atan2(sy - P.y, sx - P.x) - P.ang), src = opt && opt.src;
          const up = !!(src && typeof src.z === 'number' && src.z - P.z > 1.3), k = cl(0.35 + lost / 40, 0.35, 1);
          if (Math.abs(o) > halfFov() * 0.95 || up) { FX.push({ o, up, k, t: 0, behind: Math.abs(o) > 2.1 }); if (FX.length > 4) FX.shift(); cnt('edge'); sting(o, k, up); }
        }
        if (r === 'block' && M.k.block && !(opt && opt.env)) {
          const src = opt && opt.src, d = src ? Math.hypot(src.x - P.x, src.y - P.y) : 99;
          if (!src || d > 3) {
               // (edge flash is for hits only)
            POP.push({ t: 0, sx: Math.sin(ad(Math.atan2(sy - P.y, sx - P.x) - P.ang)) }); if (POP.length > 2) POP.shift();
            try { if (window.SFX) { SFX.play('m12_clink', 0.8); } } catch (e) { }
            try { if (typeof sparks === 'function') sparks(P.x + Math.cos(P.ang) * 0.7, P.y + Math.sin(P.ang) * 0.7, P.z + 1.15, 14, typeof RGB === 'function' ? RGB(255, 236, 170) : undefined); } catch (e) { }
            cnt('block');
          }
        }
      } catch (e) { fail('hurt', e); }
      return r;
    };
    cp(_h, hurtPlayer0); if (M.k.edge && window.M64I && M64I.k) { M64I.k.sting = false; cnt('m64iStingOff'); } return true;
  });
  poll(() => {
    if (typeof drawHUD !== 'function' || !window.M11) return false;
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      tick(); const r = _dh.apply(this, arguments);
      try { if (G.state === 'play' || G.state === 'dead') { if (M.k.edge && FX.length) drawEdge(ctx); } if (G.state === 'play' && M.k.block && POP.length) drawPop(ctx); } catch (e) { fail('hud', e); }
      return r;
    };
    cp(_dh, drawHUD); return true;
  });

  // ---------- 2. calmer first 30 s of Stage 1 ----------
  let armed = -1;
  const WAKE_EXTRA = 14, SLEEP_MAX = 32, NEAR = 2.2;
  function armCalm(g) {
    const t0 = G.t || 0; const list = [];
    for (const e of (G.enemies || [])) { if (!e.alive || (e.d && e.d.boss) || e.summoned) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < 16) list.push([d, e]); }
    list.sort((a, b) => a[0] - b[0]);
    list.forEach(([d, e], i) => {
      e.fndBwake = Math.max(g.until, t0) + WAKE_EXTRA;   // everyone near the start: asleep a bit longer
      if (i % 3 === 2) { e.fndBsleep = 1; e.fndBwake = t0 + SLEEP_MAX; }   // every third: asleep until approached / hurt / ~32 s
    });
    cnt('calmArm'); M.calmN = list.length;
  }
  poll(() => {
    if (typeof updateEnemy !== 'function') return false;
    const _ue = updateEnemy;
    updateEnemy = function (e) {
      const r = _ue.apply(this, arguments);
      try {
        if (M.k.calm && window.RUN && RUN.on && !RUN.hub && RUN.stage === 1 && !(RUN.cfg && RUN.cfg.abyss)) {
          const g = window.M18 && M18.graceState;
          if (g && g.until > 0 && g.kind === 's1' && g.stage === 1 && armed !== g.until) { armed = g.until; armCalm(g); }
          if (e && e.alive && e.fndBwake) {
            const t = G.t || 0, d = Math.hypot(e.x - P.x, e.y - P.y), hurt = e.hp < e.maxhp;
            if (t >= e.fndBwake || hurt || (e.fndBsleep && d < NEAR)) { e.fndBwake = 0; if (e.fndBsleep) { e.awake = true; e.fndBsleep = 0; } cnt('calmWake'); }
            else { e.awake = false; e.state = 'idle'; e.cd = Math.max(e.cd || 0, 0.4); }
          }
        }
      } catch (er) { fail('calm', er); }
      return r;
    };
    cp(_ue, updateEnemy); return true;
  });
})();
