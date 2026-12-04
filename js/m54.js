// ===== m54: visual / polish pass (from the m53 score). Nothing here touches SOLID / FH / spawns / damage / weapons / saves.
//   ?m54=0       -> everything below off (m53 exactly)
//   ?m54slot=0   -> teaching tips + floor-intro banners as before (they may stack over the view)
//   ?m54cool=0   -> stage 3 keeps its all-red light (no pale-blue window / moon pools)
//   ?m54floor=0  -> stage 3 keeps its one-colour floor (no slate runner in the rooms)
// slot: ONE overlay at a time over the view. Order: stage card + lore, then area-intro banners and "NEW:" teaching toasts (queue, max 3, each
// shown at most ~2.8-3.2 s), then the boxed TIP. A banner never opens while a card / TIP / other banner is up, a TIP never opens over a card or banner.
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m54');
  const M = window.M54 = { on: !off, k: { slot: !off && !z('m54slot'), cool: !off && !z('m54cool'), floor: !off && !z('m54floor') },
    n: { held: 0, shown: 0, dup: 0, drop: 0, tipHold: 0, tipCut: 0, lights: 0, lightRebuild: 0, runner: 0 }, err: [], hooks: {}, q: [], tipHold: [] };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  if (off) return;
  const bossUp = () => !!(G.boss && G.boss.alive && G.boss.awake && LEVEL && LEVEL.kind !== 'hub');

  // ---------- 1) one slot ----------
  const isTeach = (t1, t2) => {
    if (typeof t1 !== 'string') return false;
    if (/^NEW: /.test(t1)) return true;                                   // NEW: HOLD ATTACK TO CHARGE / NEW: CHARGED SPECIALS
    t2 = typeof t2 === 'string' ? t2 : '';
    if (/^ANSEL$/.test(t1) && t2.length > 20) return true;                // "This place hides N secret rooms..."
    return t1.length >= 8 && /^[A-Z][A-Z &'\-,.]+$/.test(t1) && t2.length >= 28 && /[a-z]{3}/.test(t2);   // area intro: CASTLE HALL / BONE CHAPELS & BLOOD POOLS + a sentence
  };
  const cardUp = () => { try { const c = window.M15 && M15.card ? M15.card() : null; if (c && !c.sanct) return true; } catch (e) { } try { if (window.M31 && M31.LO && M31.LO.s) return true; } catch (e) { } return false; };
  const bigUp = () => !!(G.bigText && (G.bigText.t || 0) < (G.bigText.dur || 3));
  const teachVisible = () => { for (const t of (G.toasts || [])) if (t && t.t < t.dur && isTeach(t.t1, t.t2)) return true; return false; };
  const tipUp = () => !!(window.TIPS && TIPS.cur);
  let gap = 0, lastT = 0; const shownAt = {};
  function hookToast() {
    if (typeof toast !== 'function' || toast._m54) return typeof toast === 'function';
    const _t = M.under = toast;
    toast = function (t1, t2, col, dur) {
      try {
        if (M.k.slot && isTeach(t1, t2) && !bossUp() && G.state === 'play') {
          const now = performance.now(), last = shownAt[t1];
          if (last && now - last < 30000) { M.n.dup++; return; }          // the same banner twice in 30 s is just noise
          for (const q of M.q) if (q.t1 === t1) { M.n.dup++; return; }
          const cap = /^NEW: /.test(t1) ? 3.0 : 2.6;
          M.q.push({ t1, t2, col, dur: Math.min(dur == null ? 3.2 : dur, cap) }); M.n.held++;
          while (M.q.length > 3) { M.q.shift(); M.n.drop++; }
          return;
        }
      } catch (e) { fail('toast', e); }
      return _t.apply(this, arguments);
    };
    for (const k of Object.keys(_t)) toast[k] = _t[k]; toast._m54 = 1; return true;
  }
  function pump(dt) {
    if (!M.k.slot || G.state !== 'play' || G.paused || (window.OPT && OPT.open)) return;
    const card = cardUp(), big = bigUp(), tv = teachVisible(), tip = tipUp();
    if (card || big || tv || tip) gap = 0.7; else gap = Math.max(0, gap - dt);
    // TIPs wait their turn behind a card / banner (they keep their place in line)
    if (window.TIPS) {
      if ((card || tv || (M.q.length && !tip)) && TIPS.q.length) { while (TIPS.q.length) M.tipHold.push(TIPS.q.shift()); M.n.tipHold++; }
      else if (!card && !tv && !M.q.length && !tip && gap <= 0 && M.tipHold.length && !TIPS.q.length) { const id = M.tipHold.shift(); if (!TIPS.seen[id]) TIPS.q.push(id); }
      if (TIPS.cur && !TIPS.cur.out && TIPS.t > 6.5) { TIPS.cur.out = 0.001; M.n.tipCut++; }   // a tip stays 6.5 s at most (was 10)
    }
    if (M.q.length && !card && !big && !tv && !tip && gap <= 0 && !bossUp()) {
      const o = M.q.shift(); shownAt[o.t1] = performance.now(); M.n.shown++;
      try { M.under(o.t1, o.t2, o.col, o.dur); } catch (e) { fail('show', e); }
    }
  }
  function hookRender() {
    if (typeof render !== 'function' || render._m54) return typeof render === 'function';
    const _r = render;
    const w = function (rdt) {
      try { const n = performance.now(); const dt = Math.min(0.25, Math.max(0, (n - (lastT || n)) / 1000)); lastT = n; pump(dt); } catch (e) { fail('pump', e); }
      const out = _r.apply(this, arguments);
      try { if (M.k.cool) levelTick(); } catch (e) { fail('level', e); }   // after the draw: M34V.w now belongs to this level
      return out;
    };
    for (const k of Object.keys(_r)) w[k] = _r[k]; w._m54 = 1; render = w; return true;
  }

  // ---------- 2) stage 3 (ossuary): pale-blue window light + moon pools, and a slate runner through the rooms ----------
  const R8 = p => p & 255, G8 = p => (p >> 8) & 255, B8 = p => (p >> 16) & 255;
  const pk = (r, g, b, a = 255) => ((a << 24) | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
  let rev = null, revN = 0;
  const nameOf = t => { if (!t) return ''; const tx = (typeof Engine !== 'undefined' && Engine.tex) || {}; const ks = Object.keys(tx);
    if (!rev || revN !== ks.length) { rev = new Map(); for (const kk of ks) rev.set(tx[kk], kk); revN = ks.length; }
    let s0 = t, n0 = 0, nm = rev.get(t); while (!nm && s0 && n0 < 6) { const nx = s0.m21src || s0.src || s0.base; if (!nx || nx === s0) break; s0 = nx; nm = rev.get(s0); n0++; } return nm || ''; };
  const ossu = () => { try { return RUN && RUN.on && RUN.cfg && RUN.cfg.theme === 'ossuary' && LEVEL && LEVEL.kind !== 'hub' && LEVEL.rooms && LEVEL.rooms.length && !(window.M20 && M20.FL && M20.FL.cur); } catch (e) { return false; } };   // main stage only, never inside a side floor
  const blueMemo = new Map();
  const blueish = t => { if (!t || !t.d) return false; let v = blueMemo.get(t); if (v !== undefined) return v; let b = 0, n = 0; const d = t.d; for (let i = 0; i < d.length; i += 3) { const p = d[i]; if ((p >>> 24) < 128) continue; n++; if ((p >>> 24) === 250 && B8(p) > R8(p) && B8(p) > G8(p) - 10) b++; } v = n > 40 && b / n > 0.04; blueMemo.set(t, v); return v; };

  // last lightmap args (same trick m38 uses) so the extra lights can be baked in once the wall art is known
  let lastLM = null;
  function hookLM() {
    if (typeof buildLightmap !== 'function' || buildLightmap._m54) return typeof buildLightmap === 'function';
    const _b = buildLightmap; const w = function (lights, ambient) { try { lastLM = M.lastLM = { l: lights, a: ambient }; } catch (e) { } return _b.apply(this, arguments); };
    for (const k of Object.keys(_b)) w[k] = _b[k]; w._m54 = 1; buildLightmap = w; return true;
  }
  M.blueish = blueish; M.nameOf = nameOf;
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function addCool() {
    if (!M.k.cool || !lastLM || LEVEL.lights._m54) return;
    const w = (typeof M34V !== 'undefined') && M34V.w; if (!w) return;   // wall art not resolved yet: try next frame
    if (window.M53 && M53.on && M53.k && M53.k.decor) { let has = false; for (let i = 0; i < MW * MH; i++) { const e = w[i]; if (e && e.m53) { has = true; break; } } if (!has && (LEVEL.lights._m54try = (LEVEL.lights._m54try || 0) + 1) < 150) return; }   // m53 builds its decals on the first draws; wait for them
    const pts = []; const far = (x, y, d) => pts.every(p => Math.hypot(p[0] - x, p[1] - y) >= d);
    for (let i = 0; i < MW * MH && pts.length < 14; i++) {
      if (!SOLID[i]) continue; const e = w[i]; if (!e || !e.tall || !blueish(e.tall.t)) continue;
      const cx = i % MW, cy = (i / MW) | 0;
      for (const [dx, dy] of DIR4) { const j = (cy + dy) * MW + cx + dx; if (j < 0 || j >= MW * MH || SOLID[j]) continue; const px = cx + 0.5 + dx * 1.3, py = cy + 0.5 + dy * 1.3; if (!far(px, py, 4.2)) break; pts.push([px, py, 0]); break; }
    }
    const nWin = pts.length;
    const rooms = LEVEL.rooms || [];
    let k = 0; for (const r of rooms) {
      if (/start|boss|arena|secret|sarc/.test(String(r.style))) continue; const rw = r.x1 - r.x0 + 1, rh = r.y1 - r.y0 + 1; if (rw < 4 || rh < 4) { continue; }
      k++;                                                                    // a moon pool in every room that has room for one
      const px = (r.x0 + r.x1) / 2 + 0.5, py = (r.y0 + r.y1) / 2 + 0.5; if (pts.length >= 20) break;
      if (!far(px, py, 5)) continue; if (SOLID[(py | 0) * MW + (px | 0)]) continue; pts.push([px, py, 1]);
    }
    for (const p of pts) LEVEL.lights.push({ x: p[0], y: p[1], r: p[2] ? 4.2 : 4.6, i: p[2] ? 0.8 : 1.1, c: p[2] ? [0.42, 0.7, 1.0] : [0.46, 0.74, 1.0], m54: 1 });
    LEVEL.lights._m54 = 1; M.n.lights = pts.length; M.st = { win: nWin, pool: pts.length - nWin };
    try { buildLightmap(LEVEL.lights, lastLM.a); M.n.lightRebuild++; } catch (e) { fail('lm', e); }
  }

  // floor: a slate (cool, desaturated, same stone grain) runner down the middle of each big room, via m34's per-cell floor override
  const SLATE = new Map();
  function slateOf(t) {
    let s = SLATE.get(t); if (s) return s; const d = new Uint32Array(t.d.length);
    for (let i = 0; i < d.length; i++) { const p = t.d[i], r = R8(p), g = G8(p), b = B8(p), l = 0.299 * r + 0.587 * g + 0.114 * b;
      d[i] = pk(l * 0.56 + r * 0.06, l * 0.92 + g * 0.08, l * 1.1 + b * 0.08 + 4, p >>> 24); }
    // a darker 3 px inlay line along both sides of the tile so the runner reads as laid stone, not a stain
    const W = t.w || 64, H = t.h || 64; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (y < 2 || y >= H - 2) { const i = y * W + x; d[i] = pk(R8(d[i]) * 0.6, G8(d[i]) * 0.62, B8(d[i]) * 0.7, d[i] >>> 24); } }
    s = { w: W, h: H, d, m54: 1 }; SLATE.set(t, s); return s;
  }
  const redMemo = new Map();
  const reddish = t => { let v = redMemo.get(t); if (v !== undefined) return v; let r = 0, b = 0; const d = t.d; for (let i = 0; i < d.length; i += 5) { r += R8(d[i]); b += B8(d[i]); } v = r > b * 1.25 && r / (d.length / 5) > 24; redMemo.set(t, v); return v; };
  let fcache = null, fsig = [];
  function buildFloor(prev) {
    const N = MW * MH, out = prev ? prev.slice() : new Array(N).fill(null); let n = 0;
    for (const r of LEVEL.rooms) {
      if (/start|boss|arena|secret|sarc/.test(String(r.style))) continue; const rw = r.x1 - r.x0 + 1, rh = r.y1 - r.y0 + 1; if (rw < 5 && rh < 5) continue;
      const alongX = rw >= rh, c0 = alongX ? Math.floor((r.y0 + r.y1) / 2) : Math.floor((r.x0 + r.x1) / 2), span = alongX ? rh : rw, wide = span >= 7 ? 3 : (span % 2 === 0 ? 2 : 1), ref = alongX ? (c0 * MW + Math.floor((r.x0 + r.x1) / 2)) : (Math.floor((r.y0 + r.y1) / 2) * MW + c0);
      for (let a = 0; a < (alongX ? rw : rh); a++) for (let b = 0; b < wide; b++) {
        const x = alongX ? r.x0 + a : c0 + b, y = alongX ? c0 + b : r.y0 + a; if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) continue; const i = y * MW + x;
        if (SOLID[i] || Math.abs(FH[i] - FH[ref]) > 0.05) continue; const src = (prev && prev[i]) || FLOORTEX[FT[i]]; if (!src || !src.d) continue;
        if (FT[i] === 6 || FT[i] === 3 || FT[i] === 4 || !reddish(src)) continue; out[i] = slateOf(src); n++;
      }
    }
    M.n.runner = n; return out;
  }
  function hookFloor() {
    if (typeof M34V === 'undefined' || !M.k.floor) return false;
    const desc = Object.getOwnPropertyDescriptor(M34V, 'f') || { value: null, writable: true };
    let raw = desc.value === undefined ? null : desc.value; const pg = desc.get, ps = desc.set;
    Object.defineProperty(M34V, 'f', { configurable: true, enumerable: true,
      set(v) { if (ps) ps.call(M34V, v); else raw = v; },
      get() {
        const prev = pg ? pg.call(M34V) : raw;
        if (!M.k.floor || !ossu()) return prev;
        if (fsig[0] !== FT || fsig[1] !== prev || fsig[2] !== SOLID || fsig[3] !== FLOORTEX) { fsig = [FT, prev, SOLID, FLOORTEX]; try { fcache = buildFloor(prev); } catch (e) { fail('floor', e); fcache = null; } }
        return fcache || prev;
      } });
    M.hooks.floorProp = 1; return true;
  }
  let lvSig = null;
  function levelTick() {
    if (!ossu()) return;
    if (lvSig !== LEVEL.lights) { lvSig = LEVEL.lights; }
    if (M.k.cool && !LEVEL.lights._m54) { LEVEL.lights._m54f = (LEVEL.lights._m54f || 0) + 1; if (LEVEL.lights._m54f >= 12) addCool(); }
  }

  // ---------- install ----------
  const todo = [['render', hookRender]];
  if (M.k.slot) todo.push(['toast', hookToast]);
  if (M.k.cool) todo.push(['lm', hookLM]);
  if (M.k.floor) todo.push(['floor', hookFloor]);
  const tick = () => { for (const [k, f] of todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  tick(); let tries = 0; const iv = setInterval(() => { tick(); if (++tries > 80 || todo.every(([k]) => M.hooks[k])) clearInterval(iv); }, 80);
})();
