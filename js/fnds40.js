'use strict';
// ===== fndS40a (owner pt827u "DO EM ALL", item 1: combat feel & finisher punch). No damage, AI, timing-window or difficulty change.
//   ?fndS40=0      everything off = fndS38a/fndS39a exactly
//   ?fndS40hit=0   weapon-weighted hit-stop off (back to the flat 0.05 / 0.085 s freeze)
//   ?fndS40kick=0  directional camera micro-kick off
//   ?fndS40fin=0   finisher / first-swing hitch fix off
// hit  : the world freeze on a landed blow follows the weapon's weight: snappy on quick blades (rapier, storm, ruby: 0.04 / 0.07 s),
//        unchanged on mid blades, meaty on heavy ones (axe, greatsword, hammers, halberds, scythes: 0.065 / 0.10 s) with +0.02 s on a heavy
//        kill. Parry (0.08 s) and finisher (0.14 s) freezes are untouched. Boss blows are capped at 0.09 s so fights keep flowing. The freeze
//        stops the whole world (foes included), so nothing gets easier or harder, and it can only ever count down (no stuck frames).
// kick : a render-only camera recoil on heavy blows, kills, parries and the finisher: a small yaw toward the swing direction, a roll
//        tilt and a pitch punch that decay in ~60 ms (real time, so it plays out during the freeze). Applied to the drawn camera only and
//        removed after the frame: P.ang / P.pitch (aim) are never touched, so no drift and no fight with mouse or stick. Scaled by the
//        game's own screen-shake setting (shake off = no kick).
// fin  : the ~50 ms hitch on the first finisher / first heavy swing came from fndS32b's held-blade lookup: the first time an 88 px
//        blade frame that is not a stock sprite is drawn, it recolours every sword x every forge material (11 x 7 = 77 canvas builds +
//        getImageData) to identify it. Those recolours are now built ahead of time in tiny idle slices (setTimeout, <= 2 ms each), so
//        the lookup is all cache hits. Same pixels, same cache, nothing else changes.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS40');
  const K = { hit: !off && !z('fndS40hit'), kick: !off && !z('fndS40kick'), fin: !off && !z('fndS40fin') };
  const M = window.FNDS40 = { v: 'fndS40a', on: !off, k: K, n: { hit: 0, hitFast: 0, hitHeavy: 0, hitKill: 0, kick: 0, parry: 0, fin: 0, warm: 0, warmMs: 0 }, errs: [], stats: null, hooked: {} };
  let ky = 0, kr = 0, kp = 0;          // micro-kick: current yaw (rad), roll (rad), pitch (render px at 1x)
  const fail = (w, e) => { if (M.errs.length < 30) M.errs.push(w + ': ' + String(e && e.message || e)); };
  const cp = (f, g) => { try { for (const x of Object.keys(f)) g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };
  M.stats = () => ({ v: M.v, on: M.on, k: Object.assign({}, K), n: Object.assign({}, M.n), hooked: Object.assign({}, M.hooked), kick: { yaw: +ky.toFixed(5), roll: +kr.toFixed(5), pitch: +kp.toFixed(3) }, errs: M.errs.slice() });
  if (off) return;

  // ---------------------------------------------------------------- weapon weight
  const HEAVYRX = /axe|great|hammer|maul|halberd|scythe|star|reaper|grave|storm ?spire|spire/i, FASTRX = /rapier|dagger|knife|trident/i;
  function weight() {
    try {
      const w = (typeof P !== 'undefined' && P.wpn && P.wpn.sword) || 'base';
      const halb = window.FNDS32 && FNDS32.n && P.wpn && /halb/i.test(String(P.wpn.sword || ''));
      if (HEAVYRX.test(w) || halb) return 2;
      if (FASTRX.test(w)) return 0;
      const s = (typeof SWSPD !== 'undefined' && SWSPD[w]) || 1;
      return s <= 0.8 ? 2 : s >= 1.04 ? 0 : 1;
    } catch (e) { return 1; }
  }
  M.weight = weight;

  // ---------------------------------------------------------------- micro-kick state (render only)
  const TAU_K = 0.06;
  function kick(yaw, roll, pitch) {
    if (!K.kick) return;
    let s = 1; try { if (window.OPT && OPT.shakeK) s = OPT.shakeK(); } catch (e) { }
    if (!(s > 0)) return;
    s = Math.min(1, s);
    // impulses do not stack into a big swing: keep the larger of current vs new, same sign wins
    const mx = (a, b) => Math.abs(b) > Math.abs(a) ? b : a;
    ky = Math.max(-0.016, Math.min(0.016, mx(ky, yaw * s)));
    kr = Math.max(-0.014, Math.min(0.014, mx(kr, roll * s)));
    kp = Math.max(-5, Math.min(5, mx(kp, pitch * s)));
    M.n.kick++;
  }
  M.kick = kick;
  const swingDir = () => { try { const st = P.sw ? P.sw.step : 0; return st === 0 ? -1 : st === 1 ? 1 : 0; } catch (e) { return 0; } };

  // ---------------------------------------------------------------- hit-stop + kick on landed blows
  poll(() => {
    if (typeof damageEnemy !== 'function' || typeof G === 'undefined') return false;
    if (damageEnemy._fnds40) return true;
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const pre = G.hitstop, alive0 = !!(e && e.alive);
      const r = _de.apply(this, arguments);
      try {
        o = o || {};
        if (!alive0 || o.dot || o.src === 'pistol' || o.src === 'bolt' || o.src === 'finisher') return r;
        const melee = o.src === 'sword' || o.src === 'whip' || o.src === 'bash' || o.src == null;
        if (!melee) return r;
        const w = o.src === 'whip' ? 0 : o.src === 'bash' ? 1 : weight();
        const killed = e && !e.alive, boss = !!(e && e.d && e.d.boss), heavy = !!o.heavy;
        if (K.hit && G.hitstop > pre - 1e-9) {
          let hs = w === 0 ? (heavy ? 0.07 : 0.04) : w === 2 ? (heavy ? 0.10 : 0.065) : (heavy ? 0.085 : 0.05);
          if (killed && (heavy || w === 2)) hs += 0.02;
          if (boss) hs = Math.min(hs, 0.09);
          hs = Math.min(hs, 0.12);
          G.hitstop = Math.max(pre, hs);
          M.n.hit++; if (w === 0) M.n.hitFast++; if (w === 2) M.n.hitHeavy++; if (killed) M.n.hitKill++;
        }
        if (K.kick) {
          const d = swingDir(), big = heavy || w === 2 || killed;
          if (big) {
            const a = (w === 2 ? 0.0085 : 0.006) * (killed ? 1.3 : 1);
            const sg = d || (Math.random() < 0.5 ? -1 : 1);
            kick(sg * a * (d ? 1 : 0.4), sg * a * 0.7, d === 0 ? 2.6 * (w === 2 ? 1.3 : 1) : 1.2);
          } else if (o.src !== 'whip') kick((d || 1) * 0.0025, (d || 1) * 0.0015, 0.5);
        }
      } catch (er) { fail('hit', er); }
      return r;
    };
    cp(_de, damageEnemy); damageEnemy._fnds40 = 1; M.hooked.hit = 1; return true;
  }, 300);

  // ---------------------------------------------------------------- finisher impact kick
  poll(() => {
    if (typeof updateFinisher !== 'function' || typeof G === 'undefined') return false;
    if (updateFinisher._fnds40) return true;
    const _uf = updateFinisher;
    updateFinisher = function (dt) {
      const F = G.finisher, was = !!(F && !F.done);
      const r = _uf.apply(this, arguments);
      try { if (was && F && F.done) { M.n.fin++; const sg = Math.random() < 0.5 ? -1 : 1; kick(sg * 0.011, sg * 0.012, 3.5); } } catch (er) { fail('fin', er); }
      return r;
    };
    cp(_uf, updateFinisher); updateFinisher._fnds40 = 1; M.hooked.fin = 1; return true;
  }, 300);

  // ---------------------------------------------------------------- apply kick to the drawn camera only
  let lastPF = 0;
  poll(() => {
    if (typeof render !== 'function' || typeof renderWorld !== 'function' || typeof cam === 'undefined') return false;
    if (render._fnds40) return true;
    const _rw = renderWorld;
    let applied = null;
    renderWorld = function (rc) {
      try {
        if (K.kick && (ky || kr || kp) && G.state === 'play') {
          const rk = (typeof RK !== 'undefined' && RK) || 1;
          applied = { a: ky, p: kp };
          cam.ang += ky; cam.pitch += kp;
          if (rc && rc !== cam) { rc.ang += ky; rc.pitch += kp * rk; }
        }
      } catch (e) { fail('rw', e); }
      return _rw.apply(this, arguments);
    };
    cp(_rw, renderWorld);
    const _r = render;
    render = function (rdt) {
      // parry detection (P.parryFlash is set to 1 on a clean parry)
      try { if (K.kick && typeof P !== 'undefined') { const pf = P.parryFlash || 0; if (pf >= 0.999 && lastPF < 0.999) { M.n.parry++; const sg = Math.random() < 0.5 ? -1 : 1; kick(sg * 0.005, sg * 0.008, -2.2); } lastPF = pf; } } catch (e) { fail('parry', e); }
      let r0 = null, rAdd = 0;
      try { if (K.kick && kr && typeof G !== 'undefined' && G.state === 'play') { r0 = G.roll; rAdd = kr; G.roll = r0 + kr; } } catch (e) { fail('roll', e); }
      applied = null;
      let out;
      try { out = _r.apply(this, arguments); }
      finally {
        try {
          if (r0 !== null) { if (G.roll === r0 + rAdd) G.roll = r0; else G.roll -= rAdd; }
          if (applied) { cam.ang -= applied.a; cam.pitch -= applied.p; applied = null; }
          const d = Math.exp(-Math.max(0, Math.min(0.1, rdt || 0)) / TAU_K);
          ky *= d; kr *= d; kp *= d;
          if (Math.abs(ky) < 2e-5) ky = 0; if (Math.abs(kr) < 2e-5) kr = 0; if (Math.abs(kp) < 0.02) kp = 0;
        } catch (e) { fail('rend', e); }
      }
      return out;
    };
    cp(_r, render); render._fnds40 = 1; M.hooked.kick = 1; return true;
  }, 300);

  // ---------------------------------------------------------------- fin: pre-build the fndS32 blade recolours in idle slices
  if (K.fin) {
    const done = new Set();
    let busy = false;
    function todo() {
      const L = [];
      try {
        const F = window.FNDS32; if (!F || !F.on || !F.recol || !F.WMT || typeof SWSPR === 'undefined' || typeof Engine === 'undefined') return null;
        for (const kk in SWSPR) { const q = SWSPR[kk], bi = q && Engine.imgs[q[0]]; if (!bi || !bi.width) continue; for (const mk in F.WMT) { const id = q[0] + '@' + mk; if (!done.has(id)) L.push([id, bi, mk]); } }
      } catch (e) { fail('todo', e); return null; }
      return L;
    }
    function slice() {
      busy = false;
      const L = todo(); if (!L) { setTimeout(slice, 500); return; }
      if (!L.length) { setTimeout(slice, 2000); return; }   // re-check for new swords now and then
      const t0 = performance.now();
      try {
        while (L.length && performance.now() - t0 < 2) { const [id, bi, mk] = L.shift(); FNDS32.recol(bi, mk); done.add(id); M.n.warm++; }
      } catch (e) { fail('warm', e); }
      M.n.warmMs += performance.now() - t0;
      busy = true; setTimeout(slice, L.length ? 40 : 2000);
    }
    setTimeout(slice, 600);
    M.hooked.warm = 1;
  }
  // ---------------------------------------------------------------- fin: exact sight-line cache for the dynamic lights (m9e impact / finisher glow)
  // m9e re-lights every texel of each transient light every frame and each texel calls losCells(). A light that stays put (impact flash,
  // finisher burst, projectile hit) asks the very same rays again on every frame of its life. Rays from an origin seen in an earlier batch
  // are recorded as the short list of distinct grid cells they cross; a repeat ray only re-reads those cells' CURRENT SOLID/FH values, so
  // a door, gate, secret wall or carve that changes a cell is seen at once (a ray is never answered from stale geometry). The table is
  // dropped when the grid itself (MW/MH, SOLID/FH arrays) changes. Moving lights (new origin each frame) and the static
  // buildLightmap bakes (already cached by m63p) pass straight through.
  if (K.fin) poll(() => {
    if (typeof losCells !== 'function' || typeof cellAt !== 'function') return false;
    const _los = losCells; if (_los._fnds40) return true;
    const NS = 1 << 15, MSK = NS - 1, KC = 16;
    const KX = new Float64Array(NS * 4), CL = new Int32Array(NS * KC), CN = new Int8Array(NS);
    const OX = new Float64Array(48), OY = new Float64Array(48); let oN = 0, oW = 0;
    let gMW = -1, gMH = -1, gS = null, gF = null, lx = NaN, ly = NaN, lOk = false;
    const st = M.n; st.losHit = 0; st.losMiss = 0; st.losPass = 0; st.losStale = 0; st.losReset = 0;
    const TMP = new Int32Array(KC + 1);
    function originSeen(x, y) {
      for (let j = 0; j < oN; j++) if (OX[j] === x && OY[j] === y) return true;
      OX[oW] = x; OY[oW] = y; oW = (oW + 1) % 48; if (oN < 48) oN++; return false;
    }
    let inB = 0;
    const wrap = function (x0, y0, x1, y1) {
      if (inB) return _los(x0, y0, x1, y1);   // static lightmap bakes have their own m63p cache: untouched
      if (MW !== gMW || MH !== gMH || SOLID !== gS || FH !== gF) { gMW = MW; gMH = MH; gS = SOLID; gF = FH; CN.fill(0); oN = 0; oW = 0; lx = NaN; st.losReset++; }
      if (x0 !== lx || y0 !== ly) { lx = x0; ly = y0; lOk = originSeen(x0, y0); }
      if (!lOk) { st.losPass++; return _los(x0, y0, x1, y1); }
      let h = Math.imul((x0 * 256) | 0, -1640531535) ^ Math.imul((y0 * 256) | 0, -2048144777) ^ Math.imul((x1 * 64) | 0, -1028477379) ^ Math.imul((y1 * 64) | 0, 668265263);
      h ^= h >>> 15; const s = h & MSK, s4 = s * 4, cn = CN[s];
      if (cn !== 0 && KX[s4] === x0 && KX[s4 + 1] === y0 && KX[s4 + 2] === x1 && KX[s4 + 3] === y1) {
        const b = s * KC;
        if (cn > 0) {   // recorded clear: every crossed cell must still be clear
          let ok = true; for (let j = 0; j < cn; j++) { const c = CL[b + j]; if (SOLID[c] && FH[c] > 3) { ok = false; break; } }
          if (ok) { st.losHit++; return true; }
        } else {        // recorded blocked: the blocking cell (last) must still block
          const c = CL[b - cn - 1]; if (c < 0 || (SOLID[c] && FH[c] > 3)) { st.losHit++; return false; }
        }
        st.losStale++;
      }
      // miss: same arithmetic as engine.js losCells, recording the distinct cells crossed
      st.losMiss++;
      const dx = x1 - x0, dy = y1 - y0; const L = Math.hypot(dx, dy); const n = Math.ceil(L * 3);
      let m = 0, last = -2, res = true;
      for (let i = 1; i < n; i++) {
        const t = i / n; const c = cellAt(x0 + dx * t, y0 + dy * t);
        if (c !== last) { if (m <= KC) TMP[m] = c; m++; last = c; }
        if (c < 0 || (SOLID[c] && FH[c] > 3)) { res = false; break; }
      }
      if (m <= KC) {
        const b = s * KC; for (let j = 0; j < m; j++) CL[b + j] = TMP[j];
        KX[s4] = x0; KX[s4 + 1] = y0; KX[s4 + 2] = x1; KX[s4 + 3] = y1;
        CN[s] = m === 0 ? 0 : (res ? m : -m);
      } else CN[s] = 0;
      return res;
    };
    wrap._fnds40 = 1; cp(_los, wrap);
    losCells = wrap; M.hooked.los = 1; M.los = { orig: _los };
    if (typeof buildLightmap === 'function' && !buildLightmap._fnds40) { const _bl = buildLightmap; buildLightmap = function () { inB++; try { return _bl.apply(this, arguments); } finally { inB--; } }; cp(_bl, buildLightmap); buildLightmap._fnds40 = 1; }
    return true;
  }, 250);
})();
