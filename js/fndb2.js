'use strict';
// ===== fndB2: boss flair (owner pt697u, round 2). Display only - boss HP, damage, timings, patterns, AI and the seeded RNG are untouched
// (own PRNG; particles use the rand-free 'dust'/'spark' kinds). Master ?fndB2=0 = fndQ2 exactly.
//   ?fndB2tell=0   CLEARER TELLS: while a boss winds up one of its big attacks it glows and pulses in a warning red with a stronger rim,
//                  and a small ring of sparks marks the ground under it at the start of the windup.
//   ?fndB2phase=0  PHASE MOMENT: when a boss drops to half health a short banner in the existing stage-card style names it with one line,
//                  plus a brief flash and a short camera shake where its own phase change has none.
//   ?fndB2arena=0  ARENA ATMOSPHERE: while a boss is awake, slow motes drift through the air around you in the stage's colours (ash,
//                  embers, spores, rain-dust...), thicker and redder in the second phase.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndB2');
  const K = { tell: !off && !z('fndB2tell'), phase: !off && !z('fndB2phase'), arena: !off && !z('fndB2arena') };
  const M = window.FNDB2 = { on: !off, k: K, n: {}, err: [], v: 'fndB2a' };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  let seed = 0x9e3779b9; const R = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + R() * (b - a);
  const BIG = { plunge: 1, wave: 1, spikes: 1, sweep: 1, slam: 1, drop: 1, brood: 1, raise: 1, nova: 1, storm: 1, spears: 1, reap: 1, blades: 1, lunge: 1, mist: 1, drain: 1, venom: 1, charge: 1, gore: 1, stomp: 1, pounce: 1, rend: 1, swoop: 1, rubble: 1, toll: 1, breath: 1, erupt: 1 };
  const LINE = {
    vknight: 'His blood is up. So is yours.', spider: 'The brood stirs in the walls.', colossus: 'The bones grind louder.',
    alphawolf: 'The pack-hunger takes him.', matriarch: 'The bells answer her.', minotaur: 'The dead crowd roars for blood.',
    witch: 'The graves are listening now.', cerberax: 'Three throats. One fury.', uknight: 'The oath still holds. Barely.', lich: 'The cold deepens.'
  };
  const MOTE = { castle: [190, 170, 200], crypt: [150, 200, 180], ossuary: [220, 90, 110], courtyard: [200, 210, 255], belfry: [210, 200, 180],
    arena: [230, 180, 120], necropolis: [140, 230, 170], kennels: [255, 140, 60], cathedral: [190, 200, 230], throne: [170, 160, 255] };
  const fight = () => typeof G !== 'undefined' && G.state === 'play' && G.boss && G.boss.alive && G.boss.awake && !G.boss.hidden && G.boss.d && G.boss.d.boss && typeof RUN !== 'undefined' && RUN.on;
  const names = {};
  function tick(dt) {
    if (!fight()) return; const e = G.boss, ty = e.type;
    // remember the boss's own name from its intro card (no new names invented)
    if (G.bigText && G.bigText.t1 && !names[ty] && (e.state === 'intro' || G.bigText.t < 0.2)) names[ty] = G.bigText.t1;
    if (K.phase && e.phase2 && !e._b2ph) {
      e._b2ph = 1; const sh0 = G.shake || 0;
      setTimeout(() => { try {
        if ((G.shake || 0) < 4) { G.shake = (G.shake || 0) + 7; }
        if (!(G.flashR > 0.1)) G.flashR = 0.22;
        if (!G.bigText || G.bigText.t >= (G.bigText.dur || 3)) G.bigText = { img: null, t1: e.d.title || names[ty] || e.d.name || ty.toUpperCase(), t2: LINE[ty] || 'It will not fall easily.', t: 0, dur: 2.0, fndB2: 1 };
        cnt('phase');
      } catch (er) { fail('ph', er); } }, 650);
    }
    if (K.tell && e.state === 'windup' && e.atk && BIG[e.atk]) {
      const id = e.atk + ':' + (e.lockA || 0).toFixed(3);
      if (e._b2w !== id) { e._b2w = id; cnt('tell'); if (typeof addP === 'function' && typeof RGB === 'function') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; addP({ k: 'spark', x: e.x + Math.cos(a) * 0.9, y: e.y + Math.sin(a) * 0.9, z: (e.z || 0) + 0.05, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, vz: rr(0.6, 1.6), size: 0.03, col: RGB(255, 70, 50), life: rr(0.25, 0.45) }); } }
    } else if (e.state !== 'windup') e._b2w = null;
    if (K.arena && typeof addP === 'function' && typeof RGB === 'function' && typeof P !== 'undefined') {
      const c = MOTE[(window.SFX && SFX.stageKey) || ''] || [200, 190, 200], p2 = !!e.phase2, rate = p2 ? 14 : 7;
      if (R() < dt * rate) { const col = p2 ? RGB(Math.min(255, c[0] + 40), (c[1] * 0.6) | 0, (c[2] * 0.6) | 0) : RGB(c[0], c[1], c[2]);
        addP({ k: 'dust', x: P.x + rr(-4, 4), y: P.y + rr(-4, 4), z: rr(0.2, 2.2), vx: rr(-0.25, 0.25), vy: rr(-0.25, 0.25), vz: rr(-0.15, 0.25), size: rr(0.025, 0.05), col, life: rr(1.6, 3.2) }); cnt('mote'); }
    }
  }
  function visual(e, v) {
    if (!K.tell || !v || !e || !e.d || !e.d.boss || e !== G.boss || e.state !== 'windup' || !BIG[e.atk]) return v;
    const pulse = 0.5 + 0.5 * Math.sin((G.t || 0) * 22);
    v.glow = Math.max(v.glow || 0, 0.35 + 0.25 * pulse); v.rim = Math.max(v.rim || 1, 2.8);
    if (!v.tint || (v.tint[3] || 0) < 0.2) v.tint = [255, 50, 40, 0.18 + 0.17 * pulse];
    return v;
  }
  let lt = 0;
  poll(() => {
    if (typeof frameInner !== 'function' || typeof enemyVisual !== 'function') return false;
    const _fi = frameInner; frameInner = function () { const r = _fi.apply(this, arguments); try { const now = performance.now(), dt = Math.min(0.1, lt ? (now - lt) / 1000 : 0.016); lt = now; tick(dt); } catch (e) { fail('tick', e); } return r; }; cp(_fi, frameInner);
    const _ev = enemyVisual; enemyVisual = function (e) { const v = _ev.apply(this, arguments); try { return visual(e, v); } catch (er) { fail('vis', er); return v; } }; cp(_ev, enemyVisual);
    M.hooked = 1; return true;
  }, 3000);
})();
