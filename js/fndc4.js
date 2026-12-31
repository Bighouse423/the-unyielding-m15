// ===== fndC4 (fndF4 build, owner t710u): wall palettes per stage, stage 1 as the reference.
//   ?fndC4=0      master off = the fndG3 build exactly (also ?fndF4=0)
//   ?fndC4tall=0  leave the tall upper-wall art (the ivy / moss / course art tiled up a wall) as it was
//   ?fndC4acc=0   leave the accent walls (bone columns, hedges, beams, ivy) as they were; only the stone walls are pulled in
// Owner: "the first stage looks great. the further you go they kinda get super random". Stage 1 is not touched.
// Stages 2-10: the stage's own main wall (WALLDEFS[0]) sets the anchor tone. Every other structural wall texture in use on the
// stage (second wall, pillars, loose / cracked / false walls, the m34 / fndJ / m53 weathered, damp, carved and arch copies)
// has the hue of each pixel pulled toward the anchor (stone 65%, accents 40%) and an over-bright colour capped at 1.5x (accents 3x) the
// anchor's colour strength. Brightness (luma) of every pixel is kept exactly, so the texture, the pixel art and its detail stay;
// the stage keeps its own identity (red arena, blue-grey courtyard ...) with 2-4 related tones instead of jumps.
// Kept as they were: gates, doors, vaults, windows / stained glass, banners, statues, grates, shelves, sarcophagi, any
// puzzle / rune / sigil / dial / plate / lever art, the tall overlays, floors and ceilings, and inside any wall texture the
// pixels whose colour is far from that texture's own (blood, moss, glass, cue colours).
// The main wall itself, its copies and the false / hidden walls (drawn to look like it) are not changed, so a hidden wall still
// looks exactly like the wall next to it.
// Recolour is in place on the texture data, done once per stage at load, undone on the next stage (originals kept).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndC4') || z('fndF4');
  const M = window.FNDC4 = { v: 'fndC4a', on: !off, k: { acc: !off && !z('fndC4acc'), tall: !off && !z('fndC4tall') }, n: {}, err: [], log: [] };
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), log: M.log.slice(-12), stage: CUR.key, tex: CUR.tex, arrays: BK.size });
  const CUR = { key: null, tex: 0, anchor: null };
  const BK = new Map();   // array -> original copy
  M.bk = BK;
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const SKIP = /gate|door|vault|window|glass|banner|statue|grate|shelf|sarc|tomb|altar|candle|torch|bell|dial|plate|lever|switch|rune|sigil|glyph|seal|mural|key|slit|clock|portal|mirror|lock|chest|sign|arrow|hint|throne|organ|fount|lava|forge|magma|ember|fire|flame|glow|blood/i;
  const ACC = /skull|bone|hedge|ivy|beam|cpillar|moss|root|vine/i;
  const FALSE = /false/i;
  let names = null, namesDirty = true;
  function refreshNames() { names = new Map(); for (const k in Engine.tex) names.set(Engine.tex[k], k); namesDirty = false; }
  function nameOf(t) {
    if (!names || namesDirty) refreshNames();
    let q = t; for (let k = 0; k < 6 && q; k++) { const n = names.get(q); if (n) return { n, root: q }; if (typeof q.m21src === 'string') return { n: q.m21src, root: q }; q = (q.m21src && typeof q.m21src === 'object' && q.m21src) || (q.src && typeof q.src === 'object' && q.src) || (q.base && typeof q.base === 'object' && q.base) || null; }
    return { n: '', root: t };
  }
  // chroma stats in the Cb/Cr plane (luma-free)
  function stats(d) {
    let sx = 0, sy = 0, sm = 0, n = 0;
    for (let i = 0; i < d.length; i += 2) { const p = d[i]; if ((p >>> 24) < 200) continue; const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, y = 0.299 * r + 0.587 * g + 0.114 * b, cb = b - y, cr = r - y; const m = Math.hypot(cb, cr); sm += m; if (m > 1) { sx += cb; sy += cr; } n++; }
    return { ang: Math.atan2(sy, sx), mag: n ? sm / n : 0 };
  }
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  // the per-pixel pull: rotate the pixel's Cb/Cr angle toward the anchor by 'pull', scale its strength by 'sc'; luma kept
  function recolor(d, A, own, pull, sc, keepRef) {
    const ownA = own.ang, lim = 0.9;   // ~52 deg: pixels further from the texture's own colour (blood, moss, glass) are kept
    for (let i = 0; i < d.length; i++) {
      const p = d[i]; if ((p >>> 24) < 8) continue;
      if (keepRef && p === keepRef[i]) continue;
      const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, y = 0.299 * r + 0.587 * g + 0.114 * b;
      let cb = b - y, cr = r - y; const m = Math.hypot(cb, cr); if (m < 3) continue;
      const a = Math.atan2(cr, cb);
      if (Math.abs(wrap(a - ownA)) > lim && m > 10) continue;
      const na = a + wrap(A - a) * pull, nm = m * sc;
      cb = Math.cos(na) * nm; cr = Math.sin(na) * nm;
      let R = y + cr, B = y + cb, Gg = (y - 0.299 * R - 0.114 * B) / 0.587;
      R = R < 0 ? 0 : R > 255 ? 255 : Math.round(R); Gg = Gg < 0 ? 0 : Gg > 255 ? 255 : Math.round(Gg); B = B < 0 ? 0 : B > 255 ? 255 : Math.round(B);
      d[i] = (p & 0xff000000) | (B << 16) | (Gg << 8) | R;
    }
  }
  function restore() { for (const [arr, bk] of BK) { try { arr.set(bk); } catch (e) { } } BK.clear(); CUR.tex = 0; }
  M.restore = restore;
  const arraysOf = t => { const out = []; for (const a of [t.d, t.m38o, t.m38f]) if (a && a.length === t.w * t.h && out.indexOf(a) < 0) out.push(a); return out; };
  function doTex(t, isFloorCeil) {
    if (!t || !t.d || isFloorCeil.has(t.d) || isFloorCeil.has(t.m38o)) return;
    const A = CUR.anchor; const arrs = arraysOf(t);
    // m38 builds its seam copy from the data it first sees: a copy made after we recoloured must not be recoloured again
    if (t.m38o && BK.has(t.m38o) && t.m38f && !BK.has(t.m38f)) { BK.set(t.m38f, null); }
    const todo = arrs.filter(a => !BK.has(a)); if (!todo.length) return;
    const { n, root } = nameOf(t);
    if ((n && SKIP.test(n)) || t._em || (root && root._em)) {   // glowing walls (lava, forge, runes) carry their own colour on purpose
      for (const a of todo) BK.set(a, null); cnt('skipGlow'); return; }
    if (false) { for (const a of todo) BK.set(a, null); cnt('skipName'); return; }
    const isFalse = FALSE.test(n), acc = ACC.test(n);
    if (t === CUR.anchorTex || root === CUR.anchorTex || isFalse) { for (const a of todo) BK.set(a, null); cnt(isFalse ? 'false' : 'anchor'); return; }   // the main wall and the false walls (built to look like it) stay exactly as they were
    if (acc && !M.k.acc) { for (const a of todo) BK.set(a, null); return; }
    const pull = acc ? 0.4 : 0.65;
    const rootBk = root !== t && root && root.d ? (BK.get(root.m38o || root.d) || null) : null;
    const rootNow = rootBk ? (root.m38o || root.d) : null;
    for (const a of todo) {
      const orig = a.slice();
      const own = isFalse ? A : stats(rootBk || orig);
      const capK = acc ? 3 : 1.5; let sc = 1; if (!isFalse && A.mag > 0 && own.mag > A.mag * capK) sc = (A.mag * capK) / own.mag;   // accents (hedges, bone, beams) keep more of their own colour
      recolor(a, A.ang, own, t === CUR.anchorTex ? 0 : pull, sc, rootNow && rootNow.length === a.length ? rootNow : null);
      BK.set(a, orig);
    }
    CUR.tex++; cnt(isFalse ? 'false' : acc ? 'acc' : 'stone');
  }
  // tall upper-wall art that is bright in places (lava falls, lit windows, banners) keeps its colour
  const BR = new WeakMap();
  function bright(t) {
    const d = (t && (t.m38o || t.d)); if (!d) return true; if (BR.has(d)) return BR.get(d);
    const src = BK.get(d) || d; let n = 0, b = 0;
    for (let i = 0; i < src.length; i++) { const p = src[i]; if ((p >>> 24) < 200) continue; n++; const y = 0.299 * (p & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * ((p >> 16) & 255); if (y > 140) b++; }
    const r = n > 0 && b / n > 0.04; BR.set(d, r); return r;
  }
  function scan() {
    if (typeof WALLDEFS === 'undefined' || !WALLDEFS.length || !CUR.anchor) return;
    const fc = new Set(); for (const t of (FLOORTEX || []).concat(CEILTEX || [])) if (t) { if (t.d) fc.add(t.d); if (t.m38o) fc.add(t.m38o); if (t.m38f) fc.add(t.m38f); }
    const seen = new Set();
    const one = def => { if (!def) return; if (def.base && !seen.has(def.base)) { seen.add(def.base); doTex(def.base, fc); } const tt = M.k.tall && def.tall && def.tall.t; if (tt && !seen.has(tt)) { seen.add(tt); if (!bright(tt)) doTex(tt, fc); else cnt('skipBright'); } };
    for (const def of WALLDEFS) one(def);
    const W = typeof M34V !== 'undefined' ? M34V.w : null;
    if (W) for (const k in W) one(W[k]);
  }
  function stageKey() { try { if (!RUN || !RUN.on || RUN.hub || G.state === 'title') return null; return RUN.stage + ':' + (RUN.seed || 0) + ':' + MW + 'x' + MH; } catch (e) { return null; } }
  function tick() {
    const key = stageKey();
    if (key !== CUR.key) {
      restore(); CUR.key = key; CUR.anchor = null; CUR.anchorTex = null;
      const st = key ? RUN.stage : 0;
      if (key && st >= 2 && st <= 10 && WALLDEFS[0] && WALLDEFS[0].base) {
        const at = WALLDEFS[0].base; CUR.anchorTex = at; const src = at.m38o || at.d; CUR.anchor = stats(src);
        const t0 = performance.now(); scan(); const ms = performance.now() - t0;
        M.log.push({ stage: st, anchor: nameOf(at).n || 'anon', deg: +(CUR.anchor.ang * 180 / Math.PI).toFixed(0), mag: +CUR.anchor.mag.toFixed(1), tex: CUR.tex, ms: +ms.toFixed(1) });
        cnt('stage');
      }
      return;
    }
    if (CUR.anchor && !CUR.lateDone && ++FR === 8) { CUR.lateDone = 1; namesDirty = true; const n0 = CUR.tex; scan(); if (CUR.tex !== n0) cnt('late'); }
  }
  M.warmLate = function () { if (CUR.anchor && !CUR.lateDone) { CUR.lateDone = 1; namesDirty = true; const n0 = CUR.tex; scan(); if (CUR.tex !== n0) cnt('late'); } };
  let FR = 0;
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
