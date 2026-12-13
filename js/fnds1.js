'use strict';
// ===== fndS1: quiet story beats (owner pt689u "do it all"). One small memorial candle per stage (2-9) beside the last checkpoint before the
// boss gate. Walk up to it with no foes close and a short two-line note appears - something a person left behind. New words only; no
// existing story text is touched. Nothing to pick up, no stats, no saves: display only. Not shown in boss practice links (?boss=N).
// Master ?fndS1=0 = fndC1 exactly.
(function () {
  const Q = location.search || '', off = /[?&]fndS1=0(&|$)/.test(Q);
  const M = window.FNDS1 = { on: !off, n: {}, err: [], v: 'fndS1a', seen: {}, spot: null };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  const NOTE = {
    2: ["A child's wooden horse, one leg mended twice.", 'Someone here was loved.'],
    3: ['A letter in a soldier\'s hand, never sent.', '"Tell Mother the bread was good."'],
    4: ['Two names cut into the bark.', 'One was scratched out later. Gently.'],
    5: ['A miner\'s lamp, still half full of oil.', 'He meant to come back for it.'],
    6: ['A torn ticket from the old arena.', 'Row nine. A good seat, once.'],
    7: ['A ring tied to a grave marker with string.', 'No name. Just the ring.'],
    8: ['A dog\'s collar, worn smooth.', "Even the hounds were someone's once."],
    9: ['A prayer book, one page folded over and over.', 'Some prayers you say until they sound true.']
  };
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof LEVEL !== 'undefined' && LEVEL && typeof G !== 'undefined';
  const practice = () => !!(window.FNDP2 && FNDP2.ready) || /[?&]boss=\d/.test(Q);
  const open = (x, y) => { const cx = x | 0, cy = y | 0; if (cx < 1 || cy < 1 || cx >= MW - 1 || cy >= MH - 1) return false; const i = cy * MW + cx; return !SOLID[i]; };
  function spot() {
    if (!inRun() || !NOTE[RUN.stage] || practice()) return null;
    const c = LEVEL.checkpoints && LEVEL.checkpoints[1];
    if (M.spot && M.spot.lv === LEVEL && M.spot.cp === c && M.spot.cx === (c && c.x) && M.spot.cy === (c && c.y)) return M.spot;
    M.spot = { lv: LEVEL, cp: c, cx: c && c.x, cy: c && c.y, ok: false }; if (!c) return M.spot;
    const ci = (c.y | 0) * MW + (c.x | 0), f0 = FH[ci];
    const a = c.ang || 0, px = -Math.sin(a), py = Math.cos(a);
    for (const [s, b] of [[1.1, 0.4], [-1.1, 0.4], [1.1, -0.4], [-1.1, -0.4], [1.6, 0], [-1.6, 0], [1.0, 1.4], [-1.0, 1.4], [0.38, 1.5], [-0.38, 1.5], [0.38, 2.2], [-0.38, 2.2]]) {
      const x = c.x + px * s - Math.cos(a) * b, y = c.y + py * s - Math.sin(a) * b; if (!open(x, y)) continue;
      const i = (y | 0) * MW + (x | 0); if (Math.abs(FH[i] - f0) > 0.05 || (LEVEL.doors && LEVEL.doors.gate && Math.hypot(LEVEL.doors.gate.x + 0.5 - x, LEVEL.doors.gate.y + 0.5 - y) < 1.2)) continue;
      Object.assign(M.spot, { ok: true, x: Math.abs(s) >= 1 ? (x | 0) + 0.5 : x, y: Math.abs(s) >= 1 ? (y | 0) + 0.5 : y, z: f0, st: RUN.stage }); cnt('spot'); break;
    }
    return M.spot;
  }
  // the game shows one centre message at a time and may drop a queued one that went stale: keep asking (the queue de-duplicates)
  // while you stay near, and only count the note as read once it is actually on screen
  let pend = null, lastAsk = 0;
  function tick() {
    const S = spot(); if (!S || !S.ok || G.state !== 'play') return;
    const k = (RUN.seed || 0) + ':' + S.st; if (M.seen[k]) return;
    const N = NOTE[S.st], d = Math.hypot(P.x - S.x, P.y - S.y);
    if ((G.toasts || []).some(t => t.t1 === N[0])) { M.seen[k] = 1; pend = null; cnt('shown'); return; }
    if (pend !== k) { if (d > 1.2) return; if ((G.enemies || []).some(e => e.alive && Math.hypot(e.x - P.x, e.y - P.y) < 6)) return; pend = k; lastAsk = 0; cnt('note'); }   // quiet only
    if (d > 4) { pend = null; return; }
    const now = performance.now(); if (now - lastAsk > 2000) { lastAsk = now; toast(N[0], N[1], '#d8c8a8', 6.5); cnt('ask'); }
  }
  poll(() => {
    if (typeof frameInner !== 'function' || typeof collectSprites !== 'function' || typeof toast !== 'function') return false;
    const _fi = frameInner; frameInner = function () { const r = _fi.apply(this, arguments); try { if (inRun()) tick(); } catch (e) { fail('tick', e); } return r; }; cp(_fi, frameInner);
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { const S = inRun() && spot(); if (S && S.ok && Array.isArray(S0) && Math.abs(S.x - P.x) < 16 && Math.abs(S.y - P.y) < 16) S0.push({ tex: 'p_excandle', x: S.x, y: S.y, z: S.z, w: 0.3, h: 0.54, lit: false, glow: M.seen[(RUN.seed || 0) + ':' + S.st] ? 0.35 : 0.8 }); } catch (e) { fail('spr', e); }
      return S0;
    }; cp(_cs, collectSprites);
    M.hooked = 1; return true;
  }, 4000);
})();
