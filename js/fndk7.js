// ===== fndK7 (fndS7 round, owner pt719u "do it all bro", proposal 4): combat feel per boss. No HP, damage, timing-window or AI change.
//   ?fndK7=0      off = fndS6a exactly (also ?fndS7=0)
//   ?fndK7hs=0    no per-boss hit-pause      ?fndK7stag=0 no stagger flash      ?fndK7wu=0 no fast wind-up tell
// hs:   a landed hit on a boss gets a hit-pause sized to the boss (heavy brutes 60 ms floor and x1.3 the game's own pause, mid 50 ms / x1.15, casters 45 ms; floor bosses by size; capped at 110 ms). It only
//       raises a pause (never shortens one), and freezes boss and hero alike, so nothing gets easier or harder.
// stag: the moment a boss staggers it gets one bright white flash (the sprite's own existing flash channel, no glow) and a short
//       heavier pause, so the opening reads.
// wu:   the fastest wind-ups (boss attacks under 0.6 s incl. phase-2 speed-ups, and foes whose wind-up is 0.45 s or less) start with a
//       stronger, slightly longer glint on the sprite's existing flash channel. Same wind-up length: it is easier to see, not slower.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndK7') || z('fndS7');
  const M = window.FNDK7 = { v: 'fndK7a', on: !off, k: {}, n: {}, err: [] };
  for (const k of ['hs', 'stag', 'wu']) M.k[k] = !off && !z('fndK7' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const HEAVY = /colossus|minotaur|cerberax|golem|alphawolf|vknight|uknight|knight|matriarch|champion|forgefather|cistern|assembler|lanista|brood/;
  const LIGHT = /witch|lich|spire|wisp|horolog|soulwright|saint|herald|abbot/;
  M.hsOf = e => { const t = String(e.type || ''); if (HEAVY.test(t)) return 0.06; if (LIGHT.test(t)) return 0.045; const T = Engine.tex[e.d && e.d.spr]; return T && T.h >= 200 ? 0.055 : 0.05; };
  const isBoss = e => !!(e && e.d && (e.d.boss || e.boss || e.isBoss || (window.M20 && M20.FL && M20.FL.boss === e)));
  const S = new WeakMap();
  function step() {
    if (typeof G === 'undefined' || !G.enemies || G.state !== 'play') return;
    for (const e of G.enemies) {
      if (!e || e.dead || !isBoss(e)) continue;
      const gNow = (e.stagger > 0 || e.state === 'stagger') ? 1 : 0;
      let s = S.get(e); if (!s) { s = { h: e.hurtT || 0, g: gNow }; S.set(e, s); continue; }
      const h = e.hurtT || 0, g = gNow;
      if (M.k.hs && h > s.h + 0.05) { const base = M.hsOf(e), mult = base >= 0.06 ? 1.3 : base >= 0.05 ? 1.15 : 1, cur = G.hitstop || 0, v = Math.min(0.11, Math.max(base, cur * mult)); if (cur < v) { G.hitstop = v; cnt('hs'); } }
      if (M.k.stag && g && !s.g) { e.flash = Math.max(e.flash || 0, 0.85); const v = M.hsOf(e) + 0.03; if ((G.hitstop || 0) < v) G.hitstop = v; cnt('stag'); }
      s.h = h; s.g = g;
    }
  }
  let nP = 0;
  const hook = () => {
    if (typeof frameInner !== 'function' || typeof enemyVisual !== 'function' || typeof Engine === 'undefined') { if (++nP < 600) setTimeout(hook, 100); return; }
    const _fi = frameInner;
    frameInner = function () { try { step(); } catch (e) { fail('step', e); } return _fi.apply(this, arguments); };
    for (const k of Object.keys(_fi)) try { frameInner[k] = _fi[k]; } catch (e) { }
    if (M.k.wu) {
      const _ev = enemyVisual;
      enemyVisual = function (e) {
        const v = _ev.apply(this, arguments);
        try {
          if (v && e && !e.dead && e.state === 'windup' && e.d) {
            const wu = e.d.boss && typeof BOSS_WU !== 'undefined' ? (BOSS_WU[e.atk] || 0.7) / (e.phase2 ? 1.25 : 1) : e.d.windup;
            const lim = e.d.boss ? 0.6 : 0.45, st = e.st || 0;
            if (wu && wu <= lim && st < 0.14) { v.flash = Math.max(v.flash || 0, 0.8 * (1 - st / 0.14)); cnt('wu'); }
          }
        } catch (er) { fail('wu', er); }
        return v;
      };
      try { Object.assign(enemyVisual, _ev); } catch (e) { }
      enemyVisual._fndK7 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    }
    M.hooked = 1;
  };
  setTimeout(hook, 3200);   // after fndF6 / fndM7 wrap enemyVisual
})();
