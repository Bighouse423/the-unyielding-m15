'use strict';
// m64g.js - m64g fixes on top of live m64f (pin 06eb5ac3). From the TU Playtester m64f run. ?m64g=0 = m64f exactly.
//   ?m64gcard=0   PT#1  stage card (m15c) + its lore line (m31): compact, top band (y 20..88 of 270, clear of the crosshair), 2.8 s (was 4.2), fades in 0.25 s when a foe is aware within 8 tiles or you attack
//   ?m64gtoast=0  PT#1  stage-intro toast + AMBUSH toast: narrow (250), top, alpha 0.8, 2.4 s / 1.3 s, same fast fade
//   ?m64ggrace=0  PT#2  Stage 1 only: +2.4 s asleep / +0.8 s invuln on top of m18gr's grace, and foes within 12.5 tiles (was 8) start asleep. Enemy stats untouched
//   ?m64gamb=0    PT#2  Stage 1 only: the ambush sprinters rise (screech + toast) and charge 1.1 s later; no ambush trigger inside the grace
//   ?m64ghubq=0   PT#3  entering the Chapel drops the stale boss-intro quote; a TIP waits (max 2.5 s) until the toast on screen is gone, then shows under it
//   ?m64ggoal=0   PT#3  Chapel next-goal plaque: the copy over the sword/whip is dropped (the top plaque stays)  (m21j.js)
//   ?m64gpause=0  PT#3  pause RESUME highlight: 1 px tighter top and bottom (m64g.pause())  (game.js)
//   ?m64gcatch=0  PT#4  shield catch: pixel flash at the fist (small gold / clean = bigger white-gold ring + rays) + a low "thunk" or a bright high chime (existing block / parry samples)
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m64g');
  const M = window.M64G = { on: !off, k: {}, n: {}, err: [], v: 'm64g' };
  for (const k of ['card', 'toast', 'grace', 'amb', 'hubq', 'goal', 'pause', 'catch']) M.k[k] = !off && !z('m64g' + k);
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 300)) setTimeout(go, 100); }; go(); };

  // ---------- shared: is a fight on / are you attacking (the cue to get text out of the way) ----------
  function threat() { try { if (!G.enemies || !P) return false; for (const e of G.enemies) if (e.alive && e.awake && !e.hidden && !(e.d && e.d.boss) && !e.summoned && Math.hypot(e.x - P.x, e.y - P.y) < 8) return true; } catch (e) { } return false; }
  function attacking() { try { if (P.sw || P.whip || P.pistol || P.m63out) return true; const S = window.M63 && M63.S; if (S && S.chg) return true; if (window.MBP && (MBP[0] || MBP[2])) return true; } catch (e) { } return false; }
  M.threat = () => threat() || attacking();
  // 0..1 progress of a "get out of the way" fade stored on the object (never goes back: once cleared it stays cleared)
  function fadeOf(o, rdt) { if (M.threat()) o.m64gf = Math.min(1, (o.m64gf || 0) + (rdt || 0.016) * 4); return o.m64gf || 0; }

  // ---------- 1. stage card: geometry, timeline, fade ----------
  M.CARD_END = 2.8;
  M.cardGeo = function (c) { const bh = 68 + (c && c.mini && !(c.ab) ? 10 : 0), top = 20; return { top, bh, cy: top + bh / 2, bottom: top + bh }; };
  M.cardA = function (t) { return t < 0.2 ? 0 : t < 0.5 ? ss((t - 0.2) / 0.3) : t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 0.6) : 1; };
  M.cardFade = function (c, rdt) { return M.k.card ? fadeOf(c, rdt) : 0; };
  M.loreA = function (t, c) { const a = t < 0.7 ? 0 : t < 1.0 ? (t - 0.7) / 0.3 : t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 0.6) : 1; return a * (1 - ((c && c.m64gf) || 0)); };

  // ---------- 1b. toasts: stage intro + AMBUSH ----------
  M.ts = function (o, rdt) {
    if (!M.k.toast || !o) return null;
    try {
      if (o.m64k === undefined) {
        o.m64k = 0;
        if (o.t1 === 'AMBUSH!') { o.m64k = 'amb'; o.dur = Math.min(o.dur || 1.6, 1.3); cnt('amb'); }
        else if (o.dur === 4 && o.t2 && /^[A-Z][A-Z0-9 '&-]+$/.test(o.t1 || '') && window.RUN && RUN.on && !RUN.hub && (G.time || 0) < 20) { o.m64k = 'int'; o.dur = 2.4; cnt('int'); }
      }
      if (!o.m64k) return null;
      const f = fadeOf(o, rdt); if (f >= 1) { o.t = o.dur + 1; return { a: 0, tw: 250, y: 6 }; }
      let ty = (window.M20 && M20.toastY) ? M20.toastY() : 36; if (window.M64D && M64D.toastY) ty = M64D.toastY(ty);
      return { a: 0.8 * (1 - f), tw: 250, y: ty <= 36 ? 6 : ty };
    } catch (e) { fail('ts', e); return null; }
  };

  // ---------- 2. Stage 1 opening: grace + ambush ----------
  M.ambushOK = function () { try { if (!M.k.amb || !window.RUN || RUN.stage !== 1) return true; const g = window.M18 && M18.graceState; return !(g && g.until > 0 && (G.t || 0) < g.until); } catch (e) { return true; } };
  M.ambush = function (o) { try { if (!M.k.amb || !window.RUN || RUN.stage !== 1 || RUN.hub || (RUN.cfg && RUN.cfg.abyss)) return false; o.m64gWake = (G.t || 0) + 1.1; cnt('ambDelay'); return true; } catch (e) { return false; } };
  function graceExtend() {
    const g = window.M18 && M18.graceState; if (!M.k.grace || !g || !window.RUN || !RUN.on || RUN.hub) return;
    if (g.until > 0 && g.kind === 's1' && g.stage === 1 && g.m64gFor !== g.until && (G.t || 0) < g.until) {
      g.until += 2.4; g.invuln += 0.8; g.m64gFor = g.until; cnt('grace');
      if (G.enemies) for (const e of G.enemies) { if (!e.alive || (e.d && e.d.boss) || e.summoned) continue; if (Math.hypot(e.x - P.x, e.y - P.y) < 12.5) { e.awake = false; e.m18grace = 1; cnt('graceFoe'); } }
    }
  }
  poll(() => {
    if (typeof updateEnemy !== 'function') return false;
    const _ue = updateEnemy; updateEnemy = function (e) {
      try { graceExtend(); } catch (er) { fail('grace', er); }
      const r = _ue.apply(this, arguments);
      try { if (e && e.m64gWake) { if ((G.t || 0) < e.m64gWake) { e.awake = false; e.state = 'idle'; e.cd = Math.max(e.cd || 0, 0.3); } else { e.m64gWake = 0; e.awake = true; e.riseT = 0; cnt('ambWake'); } } } catch (er) { fail('amb', er); }
      return r; }; cp(_ue, updateEnemy); return true;
  });

  // ---------- 3. Chapel clutter ----------
  const STALE = /Turn back, Baron/;
  poll(() => {
    if (typeof enterHub !== 'function') return false;
    const _eh = enterHub; enterHub = function () {
      const r = _eh.apply(this, arguments);
      try { if (M.k.hubq) { if (G.toasts) for (let i = G.toasts.length - 1; i >= 0; i--) if (STALE.test(G.toasts[i].t1 || '')) { G.toasts.splice(i, 1); cnt('quote'); }
          const q = window.M18 && M18.uiState && M18.uiState.toastQ; if (q) for (let i = q.length - 1; i >= 0; i--) if (STALE.test(q[i][0] || '')) { q.splice(i, 1); cnt('quoteQ'); } } } catch (e) { fail('hubq', e); }
      return r; }; cp(_eh, enterHub); return true;
  });
  function tipHold() { try { const c = window.TIPS && TIPS.cur; if (!M.k.hubq || !c || c.out || (c.m64gH || 0) > 2.5) return false; return !!(G.toasts && G.toasts.some(o => o.t < o.dur)); } catch (e) { return false; } }
  poll(() => {
    if (!window.TIPS || !window.M8DRAW || !TIPS.draw) return false;
    M8DRAW.unshift(function (ctx, rdt) { if (tipHold()) { TIPS.cur.m64gH = (TIPS.cur.m64gH || 0) + (rdt || 0.016); TIPS.t = 0; cnt('tipHold'); } });
    const _dr = TIPS.drawable; TIPS.drawable = function () { return tipHold() ? false : _dr.apply(this, arguments); }; cp(_dr, TIPS.drawable);
    return true;
  });
  poll(() => {   // outermost TIPS.draw wrap (m21o wraps its own copy; wait for it, then go over it)
    if (!window.TIPS || !TIPS.draw) return false;
    if (!TIPS.draw._m21o && (M._w = (M._w || 0) + 1) < 40) return false;
    const _d = TIPS.draw; TIPS.draw = function () { if (tipHold()) return; return _d.apply(this, arguments); }; cp(_d, TIPS.draw); return true;
  });
  M.pause = () => M.k.pause;

  // ---------- 4. shield catch feedback ----------
  let seen = null, fx = null;
  const now = () => performance.now();
  function onCatch() {
    const S = window.M63 && M63.S; if (!S || S.catchT === seen) return; const first = seen === null; seen = S.catchT; if (first || !M.k.catch) return;
    if (!(G.t - S.catchT < 0.2)) return;
    const big = (S.catchBig || 1) > 1.05; fx = { t0: now(), big }; cnt(big ? 'cleanFx' : 'catchFx');
    try { if (SFX.ctx && !SFX.muted) {
      if (big) { if (SFX.buf.parry) { SFX.pv = 1.38; SFX.playBuf('parry', 0.5); } else SFX.play('parry', 0.5); }
      else if (SFX.buf.block) { SFX.pv = 0.72; SFX.playBuf('block', 0.55); }
    } } catch (e) { fail('snd', e); }
  }
  poll(() => {
    if (typeof updatePlayer !== 'function') return false;
    const _up = updatePlayer; updatePlayer = function () { const r = _up.apply(this, arguments); try { onCatch(); } catch (e) { fail('catch', e); } return r; }; cp(_up, updatePlayer); return true;
  });
  // pixel flash at the fist (called from game.js after the left hand is drawn). palette: #ffffff / #ffe9a0 / #f0c040 only, whole-pixel rects, no glow blur
  M.catchFx = function (ctx, gx, gy, sc) {
    if (!fx || !M.k.catch) return; if (fx.big && window.M64H && M64H.k.catch) return M64H.cleanFx(ctx, gx, gy, fx, () => { fx = null; });   /* [m64h] PT#1: bigger, longer clean-catch ring + rays + bloom pulse (?m64hcatch=0 = m64g) */  const D = fx.big ? 0.30 : 0.20, u = (now() - fx.t0) / 1000 / D; if (u >= 1) { fx = null; return; }
    const big = fx.big, X = Math.round(gx), Y = Math.round(gy - 4), px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    ctx.save(); ctx.globalAlpha = Math.min(1, 1.6 * (1 - u));
    const core = u < 0.3 ? (big ? 11 : 7) : u < 0.6 ? (big ? 7 : 5) : 3, cc = u < 0.25 ? '#ffffff' : u < 0.6 ? '#ffe9a0' : '#f0c040';
    px(X - core / 2, Y - core / 2, core, core, cc);
    const r0 = (big ? 9 : 6) + u * (big ? 24 : 14), len = u < 0.5 ? 3 : 2, cols = big ? ['#ffffff', '#ffe9a0', '#f0c040'] : ['#ffe9a0', '#f0c040', '#f0c040'];
    const rc = cols[Math.min(2, (u * 3) | 0)];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.round(Math.cos(a)), dy = Math.round(Math.sin(a)); if (!big && (i & 1)) continue;
      for (let j = 0; j < len; j++) px(X + dx * (r0 + j * 2.5) - 1, Y + dy * (r0 + j * 2.5) - 1, 2, 2, rc); }
    if (big) { const rr = 7 + u * 30; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.2; px(X + Math.cos(a) * rr - 1, Y + Math.sin(a) * rr - 1, 2, 2, i % 2 ? '#f0c040' : '#ffe9a0'); } }
    ctx.restore();
  };
  M.fadeOf = fadeOf;   // [m64h] shared with the SET BONUS toast
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
})();
