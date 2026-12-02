'use strict';
// ===== m40 (t399u "the enemy chunks are still too big a little. cut them down make them fizzle or something after a few seconds,
// but keep all the blood splatters"). Visual only: gibs never touch gameplay.
//   ?m40gib=0       whole feature off (m39d chunks exactly)
//   ?m40gibsize=0   chunks keep m37's size (no extra shrink)
//   ?m40fizzle=0    resting chunks stay (until m37/m20i's rest caps prune them, as before)
// Chunks = 'gib' particles (flesh / bone / stone bits) and 'piece' body parts. Blood is NOT touched: floor paint, wall splats,
// sprays, screen blood and the blood droplets a flying chunk sheds all run exactly as before (they are separate systems).
// Fizzle: a chunk that has rested 3.5 s (or is stuck mid-air 2.5 s + 3.5 s) shrinks + fades over 0.9 s, lets off 2-3 small embers, then is removed (fewer sprites to draw).
// Saves: none.
(function () {
  const Q = location.search;
  const off = /[?&]m40gib=0(&|$)/.test(Q);
  const k = (n, d) => { const m = Q.match(new RegExp('[?&]m40' + n + '=([01])(&|$)')); return off ? false : m ? m[1] === '1' : d; };
  const M = window.M40 = { on: !off, k: { gibsize: k('gibsize', true), fizzle: k('fizzle', true) }, st: {}, err: [], SIZE: 0.75, REST: 3.5, DUR: 0.9, STUCK: 2.5 };
  if (off) return;
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const inc = (n, v) => { M.st[n] = (M.st[n] || 0) + (v === undefined ? 1 : v); };
  const copy = (a, b) => { for (const x of Object.keys(a)) if (!(x in b)) b[x] = a[x]; };
  const poll = (f, ms) => { let n = 0; const go = () => { let ok = false; try { ok = f(); } catch (e) { fail('poll', e); } if (!ok && n++ < 400) setTimeout(go, ms || 50); }; go(); };
  const isChunk = p => p && (p.k === 'gib' || p.k === 'piece') && p.tex;
  const EMB = [[255, 120, 50], [200, 50, 30], [150, 30, 25], [120, 110, 100]];

  // ---------- fizzle timer (pause-safe: counts updateParticles' own dt) ----------
  if (M.k.fizzle) poll(() => {
    if (typeof updateParticles !== 'function' || typeof G === 'undefined' || typeof addP !== 'function' || typeof RGB !== 'function') return false;
    const _up = updateParticles;
    updateParticles = function (dt) {
      const r = _up.apply(this, arguments);
      try {
        const ps = G.particles, D = M.REST + M.DUR;
        for (let i = 0; i < ps.length; i++) {
          const p = ps[i];
          if (!isChunk(p)) continue;
          if (p.m40l === undefined || p.life > p.m40l + 0.001) { p.m40a = undefined; p.m40e = 0; p.m40f = 0; }   // new chunk (or a pooled object reused)
          p.m40l = p.life;
          if (!p.rest) { p.m40f = (p.m40f || 0) + dt; if (p.m40f < M.STUCK) { p.m40a = undefined; continue; } }   // still flying: only a chunk stuck mid-air (wedged / bouncing) > 2.5 s fizzles too
          if (p.m40a === undefined) { p.m40a = 0; p.m40e = 0; }
          p.m40a += dt;
          if (p.m40a < M.REST) continue;
          const f = (p.m40a - M.REST) / M.DUR;
          if (p.m40e < 1 || (p.m40e < 2 && f > 0.45) || (p.m40e < 3 && p.k === 'piece' && f > 0.75)) {
            p.m40e++; const c = EMB[(Math.random() * EMB.length) | 0], sz = (p.k === 'piece' ? 0.035 : 0.025);
            addP({ k: 'ember', src: 'm40', x: p.x + (Math.random() - 0.5) * 0.12, y: p.y + (Math.random() - 0.5) * 0.12, z: p.z + 0.04, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, vz: 0.5 + Math.random() * 0.6, size: sz, col: RGB(c[0], c[1], c[2]), life: 0.45 + Math.random() * 0.35 });
            inc('ember');
          }
          if (p.m40a >= D) { p.life = 0; inc('fizzled'); }
        }
      } catch (e) { fail('fizzle', e); }
      return r;
    }; copy(_up, updateParticles);
    M.fizzleHooked = 1; return true;
  }, 100);

  // ---------- draw: extra shrink + the fizzle shrink/fade (outermost collectSprites layer, after m37's chunk cap) ----------
  poll(() => {
    if (typeof collectSprites !== 'function' || typeof G === 'undefined') return false;
    if (window.M37 && M37.k && M37.k.chunks && !M37.chunkHooked) return false;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S2 = _cs.apply(this, arguments);
      if (G.state === 'title') return S2;
      try {
        let map = null;
        if (M.k.fizzle) for (const p of G.particles) if (isChunk(p) && p.m40a !== undefined && p.m40a > M.REST) { (map || (map = new Map())).set(p.tex + '|' + p.x + '|' + p.y, Math.min(1, (p.m40a - M.REST) / M.DUR)); }
        for (const s of S2) {
          const gib = s.rot !== undefined && typeof s.tex === 'string' && s.tex.charCodeAt(0) === 103 && /^gib/.test(s.tex) && !s.sub, piece = !!(s.sub && s.blood === 0.85);
          if (!gib && !piece) continue;
          let kk = M.k.gibsize ? M.SIZE : 1;
          if (map) { const f = map.get(s.tex + '|' + s.x + '|' + s.y); if (f !== undefined) { kk *= 1 - 0.8 * f * f; s.alpha = (s.alpha === undefined ? 1 : s.alpha) * (1 - f); inc('fz'); } }
          if (kk !== 1) { s.w *= kk; s.h *= kk; }
        }
      } catch (e) { fail('draw', e); }
      return S2;
    }; copy(_cs, collectSprites);
    M.drawHooked = 1; return true;
  }, 100);
})();
