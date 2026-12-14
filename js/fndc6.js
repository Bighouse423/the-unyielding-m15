// ===== fndC6 (fndS6 round, owner pt718u "do em all", proposal C): Abyss wall variety per depth.
//   ?fndC6=0   off = fndS5b exactly (also ?fndS6=0)
// Every Abyss depth used the same violet void-stone. Now each depth gets its own stone tone, picked to sit with that depth's
// corrupted boss: depth 1 stays the reference violet, 2 cold indigo, 3 blood-violet (Blood Arena), 4 deep slate-teal, 5 ashen bone
// (Ossuary); deeper depths cycle. Only the hue/strength of the stone's own colour moves: brightness of every pixel is kept, so the
// pixel art, veins and detail are untouched. Pixels far from the stone's own colour (the green crystal cracks, blood) keep theirs.
// One transform per depth for every structural void-stone texture (main wall, second wall, pillars, loose / cracked / false walls
// and their weathered copies), so a hidden or breakable wall still looks exactly like the wall beside it. Gates, sarcophagi,
// banners, crystals, floors, ceilings and anything glowing are not touched. No light / glow / screen colour change (fndG3 kept).
// Done once in place at depth load, undone when leaving (originals kept).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndC6') || z('fndS6');
  const M = window.FNDC6 = { v: 'fndC6a', on: !off, n: {}, err: [], log: [] };
  const BK = new Map(), CUR = { key: null, tex: 0 };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), log: M.log.slice(-8), key: CUR.key, tex: CUR.tex, arrays: BK.size });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  // per depth: [hue turn in degrees, colour strength]
  const PAL = [[0, 1], [-38, 1.0], [42, 1.08], [-105, 0.8], [-12, 0.42]];
  M.pal = PAL;
  const STONE = /^v_(wall|wall2|loose|crack|false|pillar)$/;
  let names = null, namesN = 0;
  function nameOf(t) {
    if (!names || namesN !== Object.keys(Engine.tex).length) { names = new Map(); const K = Object.keys(Engine.tex); namesN = K.length; for (const k of K) names.set(Engine.tex[k], k); }
    let q = t; for (let k = 0; k < 6 && q; k++) { const n = names.get(q); if (n) return n; if (typeof q.m21src === 'string') return q.m21src; q = (q.m21src && typeof q.m21src === 'object' && q.m21src) || (q.src && typeof q.src === 'object' && q.src) || (q.base && typeof q.base === 'object' && q.base) || null; }
    return '';
  }
  function ownAng(d) { let sx = 0, sy = 0; for (let i = 0; i < d.length; i += 2) { const p = d[i]; if ((p >>> 24) < 200) continue; const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, y = 0.299 * r + 0.587 * g + 0.114 * b, cb = b - y, cr = r - y; if (Math.hypot(cb, cr) > 1) { sx += cb; sy += cr; } } return Math.atan2(sy, sx); }
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  function recolor(d, own, turn, sc) {
    for (let i = 0; i < d.length; i++) {
      const p = d[i]; if ((p >>> 24) < 8) continue;
      const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, y = 0.299 * r + 0.587 * g + 0.114 * b;
      let cb = b - y, cr = r - y; const m = Math.hypot(cb, cr); if (m < 2) continue;
      const a = Math.atan2(cr, cb); if (Math.abs(wrap(a - own)) > 0.9 && m > 10) continue;
      const na = a + turn, nm = m * sc; cb = Math.cos(na) * nm; cr = Math.sin(na) * nm;
      let R = y + cr, B = y + cb, Gg = (y - 0.299 * R - 0.114 * B) / 0.587;
      R = R < 0 ? 0 : R > 255 ? 255 : Math.round(R); Gg = Gg < 0 ? 0 : Gg > 255 ? 255 : Math.round(Gg); B = B < 0 ? 0 : B > 255 ? 255 : Math.round(B);
      d[i] = (p & 0xff000000) | (B << 16) | (Gg << 8) | R;
    }
  }
  let OWN = null;
  function restore() { for (const [a, bk] of BK) { try { if (bk) a.set(bk); } catch (e) { } } BK.clear(); CUR.tex = 0; }
  M.restore = restore;
  const arraysOf = t => { const o = []; for (const a of [t.d, t.m38o, t.m38f]) if (a && a.length === t.w * t.h && o.indexOf(a) < 0) o.push(a); return o; };
  function doTex(t, P) {
    if (!t || !t.d || t._em) return;
    if (t.m38o && BK.has(t.m38o) && t.m38f && !BK.has(t.m38f)) BK.set(t.m38f, null);   // m38 seam copy made from already-recoloured data
    const todo = arraysOf(t).filter(a => !BK.has(a)); if (!todo.length) return;
    const n = nameOf(t); if (!STONE.test(n)) { for (const a of todo) BK.set(a, null); return; }
    for (const a of todo) { const o = a.slice(); recolor(a, OWN, P[0] * Math.PI / 180, P[1]); BK.set(a, o); }
    CUR.tex++; cnt('tex');
  }
  function scan(P) {
    const seen = new Set(), one = def => { if (def && def.base && !seen.has(def.base)) { seen.add(def.base); doTex(def.base, P); } };
    for (const def of WALLDEFS) one(def);
    const W = typeof M34V !== 'undefined' ? M34V.w : null; if (W) for (const k in W) one(W[k]);
  }
  const depth = () => { try { return typeof abyssDepth === 'function' ? abyssDepth() | 0 : 0; } catch (e) { return 0; } };
  function key() { try { if (!RUN || !RUN.on || RUN.hub || G.state === 'title') return null; const d = depth(); if (!d) return null; return d + ':' + RUN.stage + ':' + (RUN.seed || 0) + ':' + MW + 'x' + MH; } catch (e) { return null; } }
  let FR = 0, P = null;
  function tick() {
    const k = key();
    if (k !== CUR.key) {
      restore(); CUR.key = k; P = null;
      if (!k || typeof WALLDEFS === 'undefined' || !WALLDEFS[0]) return;
      const d = depth(), p = PAL[(d - 1) % PAL.length]; if (!p[0] && p[1] === 1) { cnt('ref'); return; }
      const ref = Engine.tex.v_wall; if (!ref || !ref.d) return;
      OWN = ownAng(ref.d); P = p; const t0 = performance.now(); scan(P);
      M.log.push({ depth: d, turn: p[0], sc: p[1], tex: CUR.tex, ms: +(performance.now() - t0).toFixed(1) }); cnt('depth');
      return;
    }
    if (P && (++FR % 45) === 0) { const n0 = CUR.tex; scan(P); if (CUR.tex !== n0) cnt('late'); }
  }
  let nP = 0;
  const hook = () => {
    if (typeof renderWorld !== 'function' || typeof Engine === 'undefined') { if (++nP < 600) setTimeout(hook, 100); return; }
    const _rw = renderWorld;
    renderWorld = function () { try { tick(); } catch (e) { fail('tick', e); } return _rw.apply(this, arguments); };
    for (const k of Object.keys(_rw)) try { renderWorld[k] = _rw[k]; } catch (e) { }
    M.hooked = 1;
  };
  setTimeout(hook, 300);
})();
