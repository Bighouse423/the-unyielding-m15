'use strict';
// ===== fndQ2: more quiet human beats (owner pt697u, round 2). Same voice as the fndS1 memorial notes; new words only, no existing story text is
// touched. Display only: nothing to pick up, no stats, no saves, nothing pauses or blocks play. Not shown in boss practice links (?boss=N).
// Master ?fndQ2=0 = fndA2 exactly.
//   ?fndQ2found=0  FOUND THINGS: one more small left-behind thing per stage (1-10), a little candle cluster against a wall on the main
//                  route about a third of the way to the gate. Walk up to it with no foes close for a two-line note.
//   ?fndQ2rest=0   REST: stand still at a checkpoint (not the start) for a few seconds with no foes near, once per stage, for a short breath of a line.
//   ?fndQ2voice=0  VOICES: once per stage, about two-thirds of the way to the boss gate and only when it is quiet, you overhear two unseen survivors.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndQ2');
  const K = { found: !off && !z('fndQ2found'), rest: !off && !z('fndQ2rest'), voice: !off && !z('fndQ2voice') };
  const M = window.FNDQ2 = { on: !off, k: K, n: {}, err: [], v: 'fndQ2a', seen: {}, spot: null, lv: null };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  const FOUND = {
    1: ['A pair of small shoes by the font.', 'Set side by side, as if someone would be back.'],
    2: ['A library slip, signed out forty years ago.', 'Due back by spring. Still overdue.'],
    3: ['A bone whistle on a leather cord.', 'Someone taught a child to call birds with it.'],
    4: ["A gardener's glove, the fingers worn through.", 'The roses outlived him.'],
    5: ["A bell-ringer's tally, chalked on a beam.", 'It stops at nine hundred and twelve.'],
    6: ['A wooden practice sword, notched all over.', 'Every champion was a boy with a stick once.'],
    7: ['A basket of dried flowers by a small grave.', 'Fresh ones came for years. Then they stopped.'],
    8: ["A smith's apron, one pocket sewn shut.", 'Inside: a lock of hair and a baby tooth.'],
    9: ['A choir robe, folded on the last pew.', 'Folded with care, by someone who meant to return.'],
    10: ['A cup of cold tea on the steps.', 'Someone sat here once and waited for him too.']
  };
  const REST = {
    1: ['You lean on a pillar and breathe.', 'Your hands are steadier than you thought.'],
    2: ['You sit with your back to the cold stone.', 'For a moment, nothing is hunting you.'],
    3: ['You wipe the worst of it from your blade.', 'It comes away red, then clean.'],
    4: ['The moon is out. You look at it a while.', 'Some things up here are still beautiful.'],
    5: ['The wind finds you through the slats.', 'It smells like rain, and like home.'],
    6: ['You tighten the straps on your armor.', 'The stands are quiet. So are you.'],
    7: ['You count the graves you can see.', 'Then you stop counting.'],
    8: ['Heat rolls off the forges. You let it.', 'The first warmth in days.'],
    9: ['Rain drips through the broken roof.', 'You let it run down your face.'],
    10: ['You stop at the foot of the last stair.', 'Whatever happens, you came this far.']
  };
  const VOICE = {
    1: ['"Did you hear that? Someone is still fighting."', '"Then there is still hope. Hush now."'],
    2: ['"How long have we been down here?"', '"Stop counting. It does not help."'],
    3: ['"Don\'t look at the walls."', '"I wasn\'t. I promise I wasn\'t."'],
    4: ['"Is that the moon? Are we outside?"', '"Not outside. Just closer to it."'],
    5: ['"The bells used to mean supper."', '"Everything used to mean something."'],
    6: ['"They\'re cheering again."', '"There is no one left to cheer."'],
    7: ['"Say her name, so I don\'t forget it."', '"Maren. Her name was Maren."'],
    8: ['"The hounds know my scent now."', '"Then walk in the water. Go."'],
    9: ['"Do you still pray?"', '"Every night. He just doesn\'t answer."'],
    10: ['"He\'s coming up the stairs."', '"Good. Let him finish it."']
  };
  const COL = { found: '#d8c8a8', rest: '#b9c3cf', voice: '#c9b9a6' };
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof LEVEL !== 'undefined' && LEVEL && typeof G !== 'undefined' && typeof MW !== 'undefined';
  const practice = () => !!(window.FNDP2 && FNDP2.ready) || /[?&]boss=\d/.test(Q);
  const quiet = (r) => !(G.enemies || []).some(e => e.alive && !e.hidden && !(e === G.boss && !e.awake) && Math.abs(e.x - P.x) < r && Math.abs(e.y - P.y) < r) && !(G.boss && G.boss.alive && G.boss.awake && !G.boss.hidden && !['idle', 'intro', 'kneel', 'dormant', 'sealed', 'throne'].includes(G.boss.state) && Math.hypot(G.boss.x - P.x, G.boss.y - P.y) < 14);
  const key = (k) => (RUN.seed || 0) + ':' + RUN.stage + ':' + k;

  // per level: distance-to-gate map (for VOICES) and the found spot
  function prep() {
    const now = performance.now();
    if (M.lv === LEVEL && (!K.found || (M.spot && M.spot.ok) || M.tries >= 3 || now - M.prepT < 2500)) return M.prep;
    if (M.lv !== LEVEL) { M.tries = 0; M.t0 = now; }
    M.lv = LEVEL; M.spot = null; M.prep = null; M.prepT = now; M.tries++;   // the fndV1 side room is carved a moment after the stage starts: retry a few times
    const N = MW * MH, g = LEVEL.doors && LEVEL.doors.gate; if (!g) return null;
    const D = new Int16Array(N).fill(-1), q = [];
    const gi = (g.y | 0) * MW + (g.x | 0); D[gi] = 0; q.push(gi);
    for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && D[j] < 0 && !SOLID[j]) { D[j] = D[i] + 1; q.push(j); } }
    const s = LEVEL.start, si = s ? (s.y | 0) * MW + (s.x | 0) : -1, sd = si >= 0 ? D[si] : -1;
    const DS = new Int16Array(N).fill(-1); if (si >= 0) { DS[si] = 0; q.length = 0; q.push(si); for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && DS[j] < 0 && !SOLID[j]) { DS[j] = DS[i] + 1; q.push(j); } } }
    M.prep = { D, DS, sd };
    if (K.found && FOUND[RUN.stage]) M.spot = findSpot(D);
    return M.prep;
  }
  function cellOK(i) { return i > MW && i < MW * (MH - 1) && !SOLID[i]; }
  function findSpot(D) {
    // a spot on the main route about 35-45% of the way from the start to the gate, tucked against a wall, away from checkpoints and the fndS1 candle
    const pr = M.prep, DS = pr && pr.DS, sd = pr ? pr.sd : -1; if (!DS || sd < 10) { cnt('spotNone'); return { ok: false }; }
    let best = null;
    for (let i = MW; i < MW * (MH - 1); i++) {
      if (!cellOK(i) || DS[i] < 0 || D[i] < 0 || DS[i] + D[i] > sd + 1) continue;
      const f = DS[i] / sd; if (f < 0.3 || f > 0.5) continue;
      const x = i % MW, y = (i / MW) | 0; let wall = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = i + dx + dy * MW; if (SOLID[j]) { wall = wall || [dx, dy]; } else if (Math.abs(FH[j] - FH[i]) > 0.05) { wall = null; break; } }
      if (!wall) continue;
      if ((LEVEL.checkpoints || []).some(c => Math.hypot(c.x - x - 0.5, c.y - y - 0.5) < 3)) continue;
      if (window.FNDS1 && FNDS1.spot && FNDS1.spot.ok && Math.hypot(FNDS1.spot.x - x - 0.5, FNDS1.spot.y - y - 0.5) < 5) continue;
      const sc = Math.abs(f - 0.38); if (!best || sc < best.sc) best = { sc, i, x, y, wall };
    }
    if (!best) {   // fallback (wide halls such as the stage 1 nave): from a route cell in a wider window, step sideways to the nearest wall on the same floor
      for (let i = MW; i < MW * (MH - 1) && !best; i++) {
        if (!cellOK(i) || DS[i] < 0 || D[i] < 0 || DS[i] + D[i] > sd + 1) continue; const f = DS[i] / sd; if (f < 0.2 || f > 0.6) continue;
        const x0 = i % MW, y0 = (i / MW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          for (let k = 1; k <= 5; k++) {
            const x = x0 + dx * k, y = y0 + dy * k, j = y * MW + x; if (!cellOK(j) || Math.abs(FH[j] - FH[i]) > 0.05) break;
            if (SOLID[j + dx + dy * MW]) {
              if ((LEVEL.checkpoints || []).some(c => Math.hypot(c.x - x - 0.5, c.y - y - 0.5) < 3)) break;
              const sc = Math.abs(f - 0.38) + k * 0.01; if (!best || sc < best.sc) best = { sc, i: j, x, y, wall: [dx, dy] }; break;
            }
          }
        }
      }
      if (best) cnt('spotSide');
    }
    if (!best) { cnt('spotNone'); return { ok: false }; }
    cnt('spot'); return { ok: true, x: best.x + 0.5 + best.wall[0] * 0.34, y: best.y + 0.5 + best.wall[1] * 0.34, z: FH[best.i], how: 'route' };
  }
  // ask for the centre slot every 2 s while the condition holds (the toast queue de-duplicates); count it once it is on screen
  const pend = {}, ask = {};
  function show(k, N, col, holds) {
    const kk = key(k); if (M.seen[kk]) return;
    if ((G.toasts || []).some(t => t.t1 === N[0])) { M.seen[kk] = 1; delete pend[kk]; cnt('shown_' + k); return; }
    if (!pend[kk]) { if (!holds) return; pend[kk] = 1; ask[kk] = 0; cnt('trig_' + k); }
    const now = performance.now(); if (now - (ask[kk] || 0) > 2000) { ask[kk] = now; toast(N[0], N[1], col, 6.5); cnt('ask_' + k); }
    try { const q = window.M18 && M18.uiState && M18.uiState.toastQ; if (q && q.length > 1) { const j = q.findIndex(a => a && a[0] === N[0]); if (j > 0) { const [a] = q.splice(j, 1); q.unshift(a); } } } catch (e) { }
  }
  const still = { x: 0, y: 0, t: 0 };
  function tick() {
    if (G.state !== 'play' || practice()) return; const pr = prep(); if (!pr) return; const st = RUN.stage, now = performance.now();
    // found
    const S = M.spot;
    if (K.found && S && S.ok && FOUND[st]) {
      const d = Math.hypot(P.x - S.x, P.y - S.y), kk = key('found');
      if (pend[kk] && d > 4 && !M.seen[kk]) delete pend[kk];
      else show('found', FOUND[st], COL.found, d < 1.3 && quiet(6));
    }
    // rest: still for 3 s within 1.6 of a checkpoint, nothing near
    if (K.rest && REST[st]) {
      if (Math.hypot(P.x - still.x, P.y - still.y) > 0.06) { still.x = P.x; still.y = P.y; still.t = now; }
      const nearCp = now - (M.t0 || now) > 20000 && (LEVEL.checkpoints || []).some((c, j) => j >= 1 && Math.hypot(c.x - P.x, c.y - P.y) < 1.6);   // not the start point
      const kk = key('rest'); if (pend[kk] && !nearCp && !M.seen[kk]) delete pend[kk];
      else show('rest', REST[st], COL.rest, nearCp && now - still.t > 3000 && quiet(8));
    }
    // voices: past the halfway mark to the gate, quiet
    if (K.voice && VOICE[st] && pr.sd > 8) {
      const i = (P.y | 0) * MW + (P.x | 0), d = pr.D[i];
      show('voice', VOICE[st], COL.voice, d >= 6 && d <= pr.sd * 0.4 && pr.DS[i] >= 0 && pr.DS[i] + d <= pr.sd + 12 && quiet(9));   // on the way to the gate, not in the arena
    }
  }
  poll(() => {
    if (typeof frameInner !== 'function' || typeof collectSprites !== 'function' || typeof toast !== 'function') return false;
    const _fi = frameInner; frameInner = function () { const r = _fi.apply(this, arguments); try { if (inRun()) tick(); } catch (e) { fail('tick', e); } return r; }; cp(_fi, frameInner);
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { const S = inRun() && !practice() && M.lv === LEVEL && M.spot; if (S && S.ok && Array.isArray(S0) && Math.abs(S.x - P.x) < 16 && Math.abs(S.y - P.y) < 16) S0.push({ tex: 'p_m14candles', x: S.x, y: S.y, z: S.z, w: 0.34, h: 0.42, lit: false, glow: M.seen[key('found')] ? 0.3 : 0.7 }); } catch (e) { fail('spr', e); }
      return S0;
    }; cp(_cs, collectSprites);
    M.hooked = 1; return true;
  }, 4000);
})();
