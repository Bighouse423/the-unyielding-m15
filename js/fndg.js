// ===== fndG (slice G: readability). Master ?fndG=0 = the fndF pin (2d675c59): every hook below is off and the small edits in game.js / exp01.js / m9e.js / m14d.js / m37.js read FNDG flags that are false.
//   ?fndGlane=0  combat text lanes: damage numbers, status words (BURN/BLEED/BLOODTHIRSTY/HASTED...), heal (+HP) numbers each get their own lane; a number picks a free slot once (sticky) so no two overlap; the fndB BLOCKED pop is a reserved box. Replaces the fndE ?fndEnum lanes (left off).
//   ?fndGwash=0  red wash: damage flash capped (edge 0.33, middle 0.09), low-HP vignette softened (both copies), foes within 3.5 tiles keep their tint/flash under a cap so they stay readable
//   ?fndGwhip=0  the world prompt RMB: WHIP / TAB: SWAP TO WHIP moves to its own slot under the room banner when it would sit on the banner
//   ?fndGmap=0   minimap 30x19 cells (was 24x16): 90x57 px, +25% each way, same frame/colours
//   ?fndGtips=0  one box at a time: the TIP box and the pinned room banner wait while a toast is up
// No new assets; uses the game's own text() and pixel fills.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndG');
  const M = window.FNDG = { on: !off, k: {}, n: {}, err: [], v: 'fndGa', mm: false, banAt: 0, banBox: null };
  for (const k of ['lane', 'wash', 'whip', 'map', 'tips']) M.k[k] = !off && !z('fndG' + k);
  M.mm = M.k.map;
  M.dbg = () => ({ n: 0 });
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 500) setTimeout(go, 100); }; setTimeout(go, d0 || 4500); };   // after m64h / fndc / fnde have installed their wraps
  const SW = () => typeof W === 'number' ? W : 480, SH = () => typeof H === 'number' ? H : 270;

  // ---------- 1. combat text lanes ----------
  const kind = t => /^\+/.test(t) ? 'heal' : /^[0-9][0-9.,x! ]*$/.test(t) ? 'dmg' : /[A-Za-z]{3}/.test(t) ? 'word' : 'dmg';
  const hit = (a, b, m) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + m && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + m;
  function reserved() {
    const R = [], w = SW(), h = SH();
    R.push({ x: w / 2, y: h / 2, w: 22, h: 22 });   // crosshair box
    try { const P_ = window.FNDB && FNDB.POP; if (P_) for (const e of P_) { const u = e.t / 0.65; R.push({ x: w / 2 + e.sx * 14, y: h * 0.40 - 10 * u + 4, w: 64, h: 14 }); } } catch (e) { }   // fndB BLOCKED pop
    try { const B = G.m20mmBox; if (B) R.push({ x: (B[0] + B[1]) / 2, y: (B[2] + B[3]) / 2, w: B[1] - B[0] + 2, h: B[3] - B[2] + 2 }); } catch (e) { }   // minimap
    return R;
  }
  // Each number takes a lane by type (dmg centre, words left, heal right) and the lowest free slot in that lane among the live numbers of the same cluster, once, when it first draws.
  // Slots stack downward (older numbers have risen above newer ones), so the order holds as they float up. A last nudge moves a number off the BLOCKED pop or the minimap.
  const same = (a, b) => Math.abs(a.x - b.x) < 0.9 && Math.abs(a.y - b.y) < 0.9 && Math.abs(a.z - b.z) < 1.4;
  function lane(d, pr, sc) {
    if (!pr || !d) return;
    const t = String(d.txt || ''), bs = sc || 1, w = t.length * 8 * bs + 2, h = 8 * bs + 2, hw = w / 2, W_ = SW(), H_ = SH();
    if (!d.fgL) {
      const ty = kind(t), ivs = [];
      for (const o of G.dmgNums) if (o !== d && o.fgL && o.fgL.ty === ty && o.t < 1.2 && same(o, d)) ivs.push([o.fgL.yc - o.fgL.h / 2, o.fgL.yc + o.fgL.h / 2]);
      let yc = 0, moved = true, n = 0;
      while (moved && n++ < 40) { moved = false; for (const [a0, a1] of ivs) if (yc + h / 2 + 1 > a0 && yc - h / 2 - 1 < a1) { yc = a1 + h / 2 + 2; moved = true; } }
      d.fgL = { ty, yc, h }; cnt('lane_' + ty);
    }
    const L = d.fgL;
    pr.x += L.ty === 'word' ? -(hw + 46) : L.ty === 'heal' ? (hw + 46) : 0;
    try { const half = 4 + 4 * bs; let top = 30 + half; if (G.toasts && G.toasts.length) top = Math.max(top, (G.toastBot || 36) + 2 + half); const B = window.M11 && M11.MK && M11.MK.banner; if (B && B.m61y != null && B.m61y < 140 && window.M61 && M61.banBot) top = Math.max(top, M61.banBot + 2 + half); if (pr.y < top) pr.y = top; } catch (e) { }
    pr.y += L.yc;
    // nudges: BLOCKED pop, minimap, screen/toast band
    try {
      let x0 = pr.x - hw, x1 = pr.x + hw, y0 = pr.y - 4 - h / 2, y1 = pr.y - 4 + h / 2;
      const P_ = window.FNDB && FNDB.POP; if (P_) for (const e of P_) { const u = e.t / 0.65, bx = W_ / 2 + e.sx * 14, by = H_ * 0.40 - 10 * u + 4; if (x1 > bx - 32 && x0 < bx + 32 && y1 > by - 8 && y0 < by + 8) { pr.y += (by + 9) - y0; y0 = by + 9; y1 = y0 + h; cnt('nudgePop'); } }
      const B = G.m20mmBox; if (B && x1 > B[0] - 1 && x0 < B[1] + 1 && y1 > B[2] - 1 && y0 < B[3] + 1) { pr.x -= x1 - (B[0] - 3); cnt('nudgeMap'); }
      const lo = hw + 4; if (pr.x < lo) pr.x = lo; else if (pr.x > W_ - lo) pr.x = W_ - lo;
      if (pr.y > H_ - 52) pr.y = H_ - 52;
    } catch (e) { }
  }
  if (M.k.lane) {
    poll(() => {   // m61's own clamp (lim + (index % 3) * 9) jitters numbers by index; lane() does the clamp itself
      if (!window.M61 || typeof M61.numY !== 'function') return false; if (M61.numY._fndG) return true;
      const _ny = M61.numY; M61.numY = function (pr, i, d) { if (d && d.txt !== undefined) { try { const hw = String(d.txt).length * 4 * (d.big ? 2 : 1) + 4; if (pr.x < hw) pr.x = hw; else if (pr.x > SW() - hw) pr.x = SW() - hw; } catch (e) { } return; } return _ny.apply(this, arguments); };
      M61.numY._fndG = 1; cp(_ny, M61.numY); return true;
    });
    poll(() => {
      if (!window.M64H || typeof M64H.dn !== 'function') return false; if (M64H.dn._fndG) return true;
      const _dn = M64H.dn;
      M64H.dn = function (d, pr, sc) { try { if (d) d.m64hk = 0; } catch (e) { } const r = _dn.apply(this, arguments); try { lane(d, pr, sc); } catch (e) { fail('lane', e); } return r; };
      M64H.dn._fndG = 1; cp(_dn, M64H.dn); return true;
    });
  }

  // ---------- 2. red wash ----------
  if (M.k.wash) {
    poll(() => {   // m11 low-HP vignette canvas (lazy): same shape, softer red, clear in the middle
      if (!window.M11 || !M11.VG || !M11.VG.c) return false;
      if (M11.VG.fndG) return true;
      const c = M11.VG.c, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
      const g = x.createRadialGradient(240, 125, 90, 240, 135, 290); g.addColorStop(0, 'rgba(170,0,20,0)'); g.addColorStop(0.5, 'rgba(170,0,20,0.1)'); g.addColorStop(1, 'rgba(110,0,10,0.62)');
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); M11.VG.fndG = 1; cnt('vg'); return true;
    }, 1500);
    poll(() => {   // foes right in your face keep their look: tint and flash capped inside 3.5 tiles
      if (typeof enemyVisual !== 'function') return false; if (enemyVisual._fndG) return true;
      const _ev = enemyVisual;
      enemyVisual = function (e) {
        const v = _ev.apply(this, arguments);
        try {
          if (v && e && !(e.d && e.d.boss && e.state === 'dead') && Math.hypot(e.x - P.x, e.y - P.y) < 3.5) {
            if (v.tint && v.tint[3] > 0.18) { v.tint = [v.tint[0], v.tint[1], v.tint[2], 0.18]; cnt('tintCap'); }
            if (v.flash > 0.45) v.flash = 0.45;
            if (v.glow > 0.2) v.glow = 0.2;
          }
        } catch (er) { fail('ev', er); }
        return v;
      };
      enemyVisual._fndG = 1; cp(_ev, enemyVisual); try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { } return true;
    });
  }

  // ---------- 3. RMB: WHIP gets its own slot under the room banner ----------
  if (M.k.whip) {
    poll(() => {
      if (typeof promptRow !== 'function') return false; if (promptRow._fndG) return true;
      const _pr = promptRow;
      promptRow = function (ctx, parts, x, y, col, align) {
        try {
          const s0 = Array.isArray(parts) ? String(parts[0]) : '';
          if (/^(RMB: WHIP|TAB: SWAP TO WHIP|\{L2\}|\{triangle\})/.test(s0) && M.banBox && performance.now() - M.banAt < 250) {
            const b = M.banBox;
            if (x > b[0] - 70 && x < b[0] + b[2] + 70 && y > b[1] - 14 && y < b[1] + b[3] + 8) { x = b[0] + b[2] / 2; y = b[1] + b[3] + 5; col = '#ffd040'; align = 'center'; cnt('whipSlot'); }
          }
        } catch (e) { fail('whip', e); }
        return _pr.call(this, ctx, parts, x, y, col, align);
      };
      promptRow._fndG = 1; cp(_pr, promptRow); return true;
    });
  }

  // ---------- 5. one tip box at a time ----------
  if (M.k.tips) {
    const busy = () => { try { return !!(G.toasts && G.toasts.some(o => o && o.t < o.dur && o.t > 0.02)); } catch (e) { return false; } };
    let held = 0;
    const hold = () => { try { const c = window.TIPS && TIPS.cur; return !!(c && !c.out && busy() && held < 9); } catch (e) { return false; } };
    poll(() => {
      if (!window.TIPS || !TIPS.draw || !window.M8DRAW) return false;
      if (!TIPS.draw._m21o && (M._w = (M._w || 0) + 1) < 40) return false;
      M8DRAW.unshift(function (ctx, rdt) { if (hold()) { held += (rdt || 0.016); TIPS.t = 0; cnt('tipHold'); } else if (!busy()) held = 0; });
      const _dr = TIPS.drawable; if (_dr) { TIPS.drawable = function () { return hold() ? false : _dr.apply(this, arguments); }; cp(_dr, TIPS.drawable); }
      const _d = TIPS.draw; TIPS.draw = function () { if (hold()) return; return _d.apply(this, arguments); }; cp(_d, TIPS.draw);
      return true;
    });
  }
})();
