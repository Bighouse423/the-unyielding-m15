// ===== fndC3: combat feel, DISPLAY ONLY (round 3 slice 3). Nothing here touches damage, HP, hit-stop, slow, timers, AI or any game state.
//   ?fndC3=0       master off = fndH3 exactly
//   ?fndC3jolt=0   hit jolt: when a regular foe takes a hit its sprite is shoved 0.12 tile away from you and eases back over 0.11 s
//                  (drawn position only; e.x / e.y are never written). Light hits 0.07, big hits 0.12. Bosses excluded.
//   ?fndC3snap=0   commit cue: in the last 22% of a regular foe's wind-up the sprite brightens in a quick ramp and swells a few percent, so
//                  the instant before the strike is readable. The wind-up length itself is never read back or changed.
//   ?fndC3ring=0   wind-up ground glow: a soft warm glow on the floor under a regular foe that is winding up (within 14 tiles), growing and
//                  warming toward the strike. Bosses already have their own telegraphs and are not touched.
//   ?fndC3steps=0  HIGH SHELF steps (fndH3): a warm glow on each step top so the climb reads against the green / purple stone
//   ?fndC3shake=0  light camera shake (+0.5 into G.shake, which OPT.shakeK scales) on a big hit to a foe within 7 tiles
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndC3');
  const K = { jolt: !off && !z('fndC3jolt'), snap: !off && !z('fndC3snap'), ring: !off && !z('fndC3ring'), steps: !off && !z('fndC3steps'), shake: !off && !z('fndC3shake') };
  const M = window.FNDC3 = { on: !off, k: K, n: {}, err: [], v: 'fndC3b' };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  const JT = 0.11, JL = 0.07, JB = 0.12;
  function seen(e, now) {
    // rising edge of hurtT = a new hit landed since the last draw of this foe
    let s = e.fndC3; if (!s) s = e.fndC3 = { h: 0, t0: -9, big: 0, dx: 0, dy: 0 };
    if (e.hurtT > s.h + 0.05 && e.hurtT > 0) {
      s.t0 = now; s.big = e.hurtBig ? 1 : 0; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; s.dx = dx / d; s.dy = dy / d; cnt('hit');
      if (K.shake && e.hurtBig && d < 7 && typeof G !== 'undefined' && G.state === 'play') { G.shake += 0.5; cnt('shake'); }
    }
    s.h = e.hurtT > 0 ? e.hurtT : 0; return s;
  }
  poll(() => {
    if (typeof enemyVisual !== 'function') return false;
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.d.boss || !e.alive || typeof G === 'undefined' || G.state !== 'play') return v;
        const now = G.t || 0, s = seen(e, now);
        if (K.jolt) { const a = (now - s.t0) / JT; if (a >= 0 && a < 1) { const k = (1 - a) * (1 - a), m = (s.big ? JB : JL) * k; v.x += s.dx * m; v.y += s.dy * m; cnt('jolt'); } }
        if (K.snap && e.state === 'windup' && e.d.windup > 0) {
          const q = (e.st / e.d.windup - 0.78) / 0.22;
          if (q > 0 && q <= 1.2) { const c = Math.min(1, q); v.flash = Math.max(v.flash || 0, 0.42 * c); v.h *= 1 + 0.04 * c; v.w *= 1 + 0.03 * c; v.rim = Math.max(v.rim || 1, 2.8); cnt('snap'); }
        }
      } catch (er) { fail('ev', er); }
      return v;
    };
    enemyVisual._fndC3 = 1; cp(_ev, enemyVisual); try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { } M.hooked = 1; return true;
  }, 1800);
  if (K.ring || K.steps) poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs.apply(this, arguments);
      try {
        const KR = K.steps && typeof LEVEL !== 'undefined' && LEVEL && LEVEL.fndK3 && LEVEL.fndK3.SOLID === SOLID && LEVEL.fndK3.R;
        if (KR && KR.k === 'shelf' && KR.stepPts && S0 && S0.push && (G.state === 'play' || G.state === 'pick') && Math.abs(P.x - KR.box[0]) < 14 && Math.abs(P.y - KR.box[1]) < 14) {
          const t = G.t || 0; KR.stepPts.forEach((q, i) => { S0.push({ tex: 'glow_w', x: q[0], y: q[1], z: q[2] + 0.03, w: 0.95, h: 0.14, add: true, alpha: 0.36 + 0.08 * Math.sin(t * 2.2 + i), lit: false, tint: [255, 205, 120, 1] }); }); cnt('step');
        }
        if (K.ring && S0 && S0.push && G.state === 'play') for (const e of G.enemies) {
          if (!e.alive || e.hidden || e.d.boss || e.state !== 'windup' || !(e.d.windup > 0) || e.z > 0.6) continue;
          const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy > 196) continue;
          const k = Math.max(0, Math.min(1, e.st / e.d.windup)), w = 0.9 + 0.5 * e.r * 2 + 0.5 * k;
          S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: floorAt(e.x, e.y) + 0.02, w, h: 0.2, add: true, alpha: 0.16 + 0.34 * k, lit: false, tint: [255, 235 - 110 * k, 150 - 100 * k, 1] }); cnt('ring');
        }
      } catch (er) { fail('cs', er); }
      return S0;
    };
    collectSprites._fndC3 = 1; cp(_cs, collectSprites); M.csHooked = 1; return true;
  }, 4950);
})();
