'use strict';
// ===== fndS3: more quiet beats (round 3, owner pt704u). Same voice as fndS1/fndQ2; new words only, no existing text touched.
// Display only: nothing to pick up, no stats, no saves, nothing pauses or blocks play. Not in boss practice links (?boss=N).
// Master ?fndS3=0 = fndA3 exactly.
//   ?fndS3letter=0  LETTERS: an old lectern against a wall on the main route about two-thirds of the way to the gate; walk up to it
//                   with no foes close for a two-line letter someone never sent.
//   ?fndS3gate=0    THE DOOR: a few steps from the boss door, when it is quiet, one line of what Kael thinks before he opens it.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS3');
  const K = { letter: !off && !z('fndS3letter'), gate: !off && !z('fndS3gate') };
  const M = window.FNDS3 = { on: !off, k: K, n: {}, err: [], v: 'fndS3a', seen: {}, spot: null, lv: null };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  const LETTER = {
    1: ['"Mother, the bread was good. I am sorry I left before it cooled."', 'The letter was never sent.'],
    2: ['"If you find this, the key is under the third stone. Take the food."', 'The food is long gone. The kindness is not.'],
    3: ['"I counted the bones today so I would not count the hours."', 'The tally ends at a number no one should know.'],
    4: ['"The view from up here is the only honest thing left."', 'Signed only with a small drawn moon.'],
    5: ['"Ring the bell if you are alive. I will come."', 'Nobody rang. Someone waited anyway.'],
    6: ['"They paid me to lose. I could not do it."', 'The rest of the page is torn away.'],
    7: ['"Plant something on my grave. Anything that lives."', 'Below it, in another hand: "I did."'],
    8: ['"The fire never goes out. Neither does what I owe."', 'A list of names, each one crossed out.'],
    9: ['"I sang until I had no voice. He still did not come."', 'The ink is smudged where it got wet.'],
    10: ['"If you are reading this, you climbed further than I did."', '"Finish it. For all of us who stopped."']
  };
  const GATE = {
    1: ['Your hand finds the door. It is colder than the rest.', 'You open it anyway.'],
    2: ['Something heavy breathes on the other side.', 'So do you. Slower now.'],
    3: ['You think of everyone who stood here before you.', 'You are not going to be one of them.'],
    4: ['The wind pulls at your cloak, toward the door.', 'Even the tower wants this over.'],
    5: ['The bells have stopped. It is too quiet.', 'Quiet has never meant safe here.'],
    6: ['You hear the crowd that is not there.', 'You give them nothing to cheer.'],
    7: ['You say Maren\'s name once, under your breath.', 'Then you push the door.'],
    8: ['Your armor is hot to the touch.', 'Good. Let it burn on the way in.'],
    9: ['You want to pray. You do not know to whom.', 'You go in without asking.'],
    10: ['This is the last door.', 'You have been walking toward it your whole life.']
  };
  const COL = { letter: '#d8c8a8', gate: '#c9b9a6' };
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof LEVEL !== 'undefined' && LEVEL && typeof G !== 'undefined' && typeof MW !== 'undefined';
  const practice = () => !!(window.FNDP2 && FNDP2.ready) || /[?&]boss=\d/.test(Q);
  const quiet = (r) => !(G.enemies || []).some(e => e.alive && !e.hidden && !(e === G.boss && !e.awake) && Math.abs(e.x - P.x) < r && Math.abs(e.y - P.y) < r) && !(G.boss && G.boss.alive && G.boss.awake && !G.boss.hidden && !['idle', 'intro', 'kneel', 'dormant', 'sealed', 'throne'].includes(G.boss.state) && Math.hypot(G.boss.x - P.x, G.boss.y - P.y) < 14);
  const key = (k) => (RUN.seed || 0) + ':' + RUN.stage + ':' + k;
  function prep() {
    const now = performance.now();
    if (M.lv === LEVEL && (!K.letter || (M.spot && M.spot.ok) || M.tries >= 3 || now - M.prepT < 2500)) return M.prep;
    if (M.lv !== LEVEL) { M.tries = 0; M.t0 = now; }
    M.lv = LEVEL; M.spot = null; M.prep = null; M.prepT = now; M.tries++;
    const N = MW * MH, g = LEVEL.doors && LEVEL.doors.gate; if (!g) return null;
    const D = new Int16Array(N).fill(-1), q = [];
    const gi = (g.y | 0) * MW + (g.x | 0); D[gi] = 0; q.push(gi);
    for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && D[j] < 0 && !SOLID[j]) { D[j] = D[i] + 1; q.push(j); } }
    const s = LEVEL.start, si = s ? (s.y | 0) * MW + (s.x | 0) : -1, sd = si >= 0 ? D[si] : -1;
    const DS = new Int16Array(N).fill(-1); if (si >= 0) { DS[si] = 0; q.length = 0; q.push(si); for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && DS[j] < 0 && !SOLID[j]) { DS[j] = DS[i] + 1; q.push(j); } } }
    M.prep = { D, DS, sd };
    if (K.letter && LETTER[RUN.stage]) M.spot = findSpot(D);
    return M.prep;
  }
  const cellOK = i => i > MW && i < MW * (MH - 1) && !SOLID[i];
  const farFromOthers = (x, y) => !((LEVEL.checkpoints || []).some(c => Math.hypot(c.x - x - 0.5, c.y - y - 0.5) < 3)) &&
    !(window.FNDS1 && FNDS1.spot && FNDS1.spot.ok && Math.hypot(FNDS1.spot.x - x - 0.5, FNDS1.spot.y - y - 0.5) < 5) &&
    !(window.FNDQ2 && FNDQ2.spot && FNDQ2.spot.ok && Math.hypot(FNDQ2.spot.x - x - 0.5, FNDQ2.spot.y - y - 0.5) < 5) &&
    !((LEVEL.pickups || []).some(p => p && Math.hypot(p.x - x - 0.5, p.y - y - 0.5) < 1.5)) &&
    !((LEVEL.props || []).some(p => p && p.tex === 'p_m9lectern' && Math.hypot(p.x - x - 0.5, p.y - y - 0.5) < 3));
  function findSpot(D) {
    const pr = M.prep, DS = pr && pr.DS, sd = pr ? pr.sd : -1; if (!DS || sd < 10) { cnt('spotNone'); return { ok: false }; }
    let best = null;
    for (let i = MW; i < MW * (MH - 1); i++) {
      if (!cellOK(i) || DS[i] < 0 || D[i] < 0 || DS[i] + D[i] > sd + 1) continue;
      const f = DS[i] / sd; if (f < 0.58 || f > 0.78) continue;
      const x = i % MW, y = (i / MW) | 0; let wall = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = i + dx + dy * MW; if (SOLID[j]) { wall = wall || [dx, dy]; } else if (Math.abs(FH[j] - FH[i]) > 0.05) { wall = null; break; } }
      if (!wall || !farFromOthers(x, y)) continue;
      const sc = Math.abs(f - 0.66); if (!best || sc < best.sc) best = { sc, i, x, y, wall };
    }
    if (!best) {   // wide halls: from a route cell, step sideways to the nearest wall on the same floor
      for (let i = MW; i < MW * (MH - 1) && !best; i++) {
        if (!cellOK(i) || DS[i] < 0 || D[i] < 0 || DS[i] + D[i] > sd + 1) continue; const f = DS[i] / sd; if (f < 0.5 || f > 0.85) continue;
        const x0 = i % MW, y0 = (i / MW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          for (let k = 1; k <= 5; k++) {
            const x = x0 + dx * k, y = y0 + dy * k, j = y * MW + x; if (!cellOK(j) || Math.abs(FH[j] - FH[i]) > 0.05) break;
            if (SOLID[j + dx + dy * MW]) { if (!farFromOthers(x, y)) break; const sc = Math.abs(f - 0.66) + k * 0.01; if (!best || sc < best.sc) best = { sc, i: j, x, y, wall: [dx, dy] }; break; }
          }
        }
      }
      if (best) cnt('spotSide');
    }
    if (!best) { cnt('spotNone'); return { ok: false }; }
    cnt('spot'); return { ok: true, x: best.x + 0.5 + best.wall[0] * 0.3, y: best.y + 0.5 + best.wall[1] * 0.3, z: FH[best.i] };
  }
  const pend = {}, ask = {};
  function show(k, N, col, holds) {
    const kk = key(k); if (M.seen[kk]) return;
    if ((G.toasts || []).some(t => t.t1 === N[0])) { M.seen[kk] = 1; delete pend[kk]; cnt('shown_' + k); return; }
    if (!pend[kk]) { if (!holds) return; pend[kk] = 1; ask[kk] = 0; cnt('trig_' + k); }
    const now = performance.now(); if (now - (ask[kk] || 0) > 2000) { ask[kk] = now; toast(N[0], N[1], col, 6.5); cnt('ask_' + k); }
    try { const q = window.M18 && M18.uiState && M18.uiState.toastQ; if (q && q.length > 1) { const j = q.findIndex(a => a && a[0] === N[0]); if (j > 0) { const [a] = q.splice(j, 1); q.unshift(a); } } } catch (e) { }
  }
  function tick() {
    if (G.state !== 'play' || practice()) return; const pr = prep(); if (!pr) return; const st = RUN.stage;
    const S = M.spot;
    if (K.letter && S && S.ok && LETTER[st]) {
      const d = Math.hypot(P.x - S.x, P.y - S.y), kk = key('letter');
      if (pend[kk] && d > 4 && !M.seen[kk]) delete pend[kk];
      else show('letter', LETTER[st], COL.letter, d < 1.3 && quiet(6));
    }
    if (K.gate && GATE[st] && pr.sd > 8) {
      const i = (P.y | 0) * MW + (P.x | 0), d = pr.D[i], kk = key('gate');
      const near = d >= 1 && d <= 4 && !(G.boss && G.boss.awake);
      if (pend[kk] && !near && !M.seen[kk]) delete pend[kk];
      else show('gate', GATE[st], COL.gate, near && quiet(8));
    }
  }
  poll(() => {
    if (typeof frameInner !== 'function' || typeof collectSprites !== 'function' || typeof toast !== 'function') return false;
    const _fi = frameInner; frameInner = function () { const r = _fi.apply(this, arguments); try { if (inRun()) tick(); } catch (e) { fail('tick', e); } return r; }; cp(_fi, frameInner);
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { const S = inRun() && !practice() && M.lv === LEVEL && M.spot; if (S && S.ok && Array.isArray(S0) && Math.abs(S.x - P.x) < 16 && Math.abs(S.y - P.y) < 16) S0.push({ tex: 'p_m9lectern', x: S.x, y: S.y, z: S.z, w: 0.42, h: 0.62, lit: false, glow: M.seen[key('letter')] ? 0.25 : 0.6 }); } catch (e) { fail('spr', e); }
      return S0;
    }; cp(_cs, collectSprites);
    M.hooked = 1; return true;
  }, 4200);
})();
