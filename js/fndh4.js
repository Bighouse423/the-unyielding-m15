// ===== fndH4 (fndF4 build, owner t709u): hit-stop tuned and guarded.
//   ?fndH4=0  master off = the fndG3 build exactly (also ?fndF4=0)
// The game already froze on hits (m11a weapon table 46-130 ms, game.js 50/85 ms, m22k kill = a hit, boss death 220 ms,
// m21zp crowd budget 160 ms per 0.5 s). fndH4 is the outermost damageEnemy hook and only clamps the freeze the hit just set:
//   normal hit      40-60 ms   (axe 70 / bash 80 / pistol 100 came down to 60; rapier 46 and sword 58 unchanged)
//   heavy hit       85-110 ms  (axe heavy 130 came down to 110)
//   finisher hit   100-130 ms  (finisher impacts get at least 100 ms)
//   boss, not dying 30-45 ms normal / 60-80 ms heavy (bosses already got 0.7x)
//   kills stay as m22k set them (a kill feels like a hit); boss death (220 ms) and other cinematic freezes (>160 ms) are not touched
//   crowds: hit freeze added in any 0.5 s window is capped at 120 ms (was 160), so cleaves into packs never stall
// The freeze stops the whole world (player, foes, projectiles, timers) for the same time, so nothing gets easier or harder;
// damage, HP, i-frames and AI are not touched. Damage-over-time (burn, bleed, dot) never freezes.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndH4') || z('fndF4');
  const M = window.FNDH4 = { v: 'fndH4a', on: !off, n: {}, err: [], log: [] };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), log: M.log.slice(-12) });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const WIN = 0.5, BUD = 0.12, H = [];
  const RANGE = { hit: [0.04, 0.06], heavy: [0.085, 0.11], fin: [0.1, 0.13], bossHit: [0.03, 0.045], bossHeavy: [0.06, 0.08] };
  let n = 0;
  const hook = () => {
    if (typeof damageEnemy !== 'function' || typeof G === 'undefined') { if (++n < 600) setTimeout(hook, 100); return; }
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const was = !!(e && e.alive), hs0 = G.hitstop || 0;
      const r = _de.apply(this, arguments);
      try {
        const hs1 = G.hitstop || 0;
        if (!was || !e || hs1 <= hs0 + 1e-6 || hs1 > 0.16) return r;      // this hit set no freeze, or a cinematic one
        o = o || {};
        if (o.dot || o.burn || o.bleed || o.src === 'burn' || o.src === 'dot' || o.src === 'bleed') return r;
        const boss = !!(e.d && e.d.boss), fin = o.src === 'finisher' || !!o.finisher || !!(G.finisher && G.finisher.t < 0.6);
        if (!e.alive && !boss && !fin) { cnt('kill'); return r; }          // m22k owns kill freeze
        if (!e.alive && boss) return r;                                    // boss death: its own beat
        const cls = fin ? 'fin' : boss ? (o.heavy ? 'bossHeavy' : 'bossHit') : (o.heavy ? 'heavy' : 'hit');
        const [lo, hi] = RANGE[cls];
        let want = hs1 < lo ? lo : hs1 > hi ? hi : hs1;
        // crowd budget (real time, the freeze is real time)
        const t = performance.now() / 1000; while (H.length && t - H[0][0] > WIN) H.shift();
        let used = 0; for (const h of H) used += h[1];
        let add = want - hs0; if (add < 0) add = 0;
        if (used + add > BUD) { add = Math.max(0, BUD - used); cnt('budget'); }
        const fin2 = Math.max(hs0, hs0 + add);
        G.hitstop = fin2;
        if (fin2 > hs0) H.push([t, fin2 - hs0]);
        cnt(cls); if (M.log.length > 40) M.log.shift(); M.log.push([cls, +(hs1 * 1000).toFixed(0), +(fin2 * 1000).toFixed(0)]);
      } catch (err) { fail('de', err); }
      return r;
    };
    for (const k of Object.keys(_de)) try { damageEnemy[k] = _de[k]; } catch (e) { }
    M.hooked = 1;
  };
  setTimeout(hook, 400);
})();
