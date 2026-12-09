// ===== fndM (slice 6, polish): text that never piles up, calmer close-up foes, teaching toasts wait for calm, real finisher numbers, stage 6/7 wall detail.
//   ?fndM=0      master off = the fndL pin (09e6b383): nothing below runs
//   ?fndMtext=0  floating combat text (numbers, status words, +HP) yields to older text, the elite name plate, the hit-chain counter and the
//                multi-kill banner (newer text slides down, sticky, max 36 px); the hit-chain counter sits under a wide toast instead of on it
//   ?fndMnear=0  non-boss foes in your face: stop growing at 1.6 tiles (fndL 1.35) / 1.05x view height (fndL 1.15x); the purple/gold rim light
//                fades to 45% under 3 tiles so a close foe is not a fringe of coloured blocks. Draw only: hits, ranges, AI untouched. Bosses untouched.
//   ?fndMtip=0   'NEW: ...' teaching toasts and the non-combat TIP boxes (hollow wall, relics, altar) wait until the fight calms (max 12 s)
//   ?fndMnum=0   a finisher / instant kill showed '9999' (the kill sentinel); it now shows the HP it actually took
//   ?fndMwall=0  fndJ wall variants/decals were skipped on cells with tall wall art (stage 6 got 2, stage 7 got 4 vs ~30 elsewhere):
//                those cells now get the same damp/moss/blood/course variants on the lower block, upper art kept (same hash rule, no game RNG)
// No gameplay, timing, RNG, menu or HUD-style change. Vampire Knight and other bosses untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndM');
  const M = window.FNDM = { on: !off, k: {}, n: {}, err: [], v: 'fndMa' };
  for (const k of ['text', 'near', 'tip', 'num', 'wall']) M.k[k] = !off && !z('fndM' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const SW = () => typeof W === 'number' ? W : 480, SH = () => typeof H === 'number' ? H : 270;
  const fight = () => {
    try {
      if (G.combo > 0 && G.comboT > 0) return true;
      if (P.hurtT > -1.5) return true;
      for (const e of G.enemies) if (e.alive && e.awake && !e.hidden && Math.hypot(e.x - P.x, e.y - P.y) < 7) return true;
    } catch (e) { }
    return false;
  };

  // ---------- 1. text ----------
  if (M.k.text) {
    let fr = 0; const tick = () => { fr++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    let seq = 0, cur = { fr: -1, nums: [], plates: [] }, prev = { fr: -2, nums: [], plates: [] };
    const roll = () => { if (cur.fr !== fr) { prev = cur; cur = { fr, nums: [], plates: [] }; } };
    const ov = (a, b, m) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;   // [x0,y0,x1,y1]
    function reserved() {
      const R = [];
      for (const b of prev.plates) R.push(b);
      try {
        if (G.combo >= 3 && G.comboT > 0) { const cy = (window.M51 && M51.comboY) ? M51.comboY(1) : 52, w = Math.max(String(G.combo).length + 5, 9) * 8 * 2; R.push([SW() - 10 - w, cy - 2, SW() - 4, cy + 22]); }
        const B = window.M11 && M11.MK && M11.MK.banner;
        if (B && B.t <= 1.25) { const y = (window.M61 && M61.banY) ? M61.banY(B, 2) : 42, w = String(B.txt).length * 16; R.push([240 - w / 2 - 12, y - 5, 240 + w / 2 + 12 + (B.n >= 3 ? 30 : 0), y + 21]); }
      } catch (e) { }
      return R;
    }
    poll(() => {
      if (!window.M64H || typeof M64H.dn !== 'function') return false;
      if (window.FNDG && FNDG.k && FNDG.k.lane && !M64H.dn._fndG) return false;   // sit outside fndG's lanes
      const _dn = M64H.dn;
      M64H.dn = function (d, pr, sc) {
        const r = _dn.apply(this, arguments);
        try {
          if (pr && d) {
            roll();
            const s = String(d.txt || ''), bs = sc || 1, w = s.length * 8 * bs + 2, h = 8 * bs + 2;
            const box = y => [pr.x - w / 2, y - 4 - h / 2, pr.x + w / 2, y - 4 + h / 2];
            if (d.fmI === undefined) d.fmI = ++seq; const R = reserved(); for (const o of prev.nums) if (o.d !== d && o.d.fmI < d.fmI) R.push(o.b);   // yield only to older text (first seen first)
            let y = pr.y + (d.fmY || 0), n = 0, moved = true;
            while (moved && n++ < 12) { moved = false; const b = box(y); for (const o of R) if (ov(b, o, 1)) { y = o[3] + h / 2 + 5; moved = true; } }
            let dy = Math.min(36, Math.max(d.fmY || 0, y - pr.y)); if (pr.y + dy > SH() - 52) dy = Math.max(0, SH() - 52 - pr.y);
            if (dy > (d.fmY || 0)) { d.fmY = dy; cnt('textShift'); }
            pr.y += d.fmY || 0;
            cur.nums.push({ d, t: d.t || 0, b: box(pr.y) });
          }
        } catch (e) { fail('text', e); }
        return r;
      };
      M64H.dn._fndM = 1; cp(_dn, M64H.dn); return true;
    }, 5200);
    // elite name plates: record where this frame's plate text went (numbers drawn next frame keep off it)
    poll(() => {
      if (typeof drawElitePlates !== 'function' || typeof text !== 'function') return false;
      const _dp = drawElitePlates;
      window.drawElitePlates = drawElitePlates = function (ctx) {
        roll(); const _t = text; let rec = 0;
        window.text = text = function (c, str, x, y, col, align, sc) { try { if (rec < 3) { const w = String(str).length * 8 * (sc || 1); const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; cur.plates.push([x0 - 1, y - 1, x0 + w + 1, y + 8 * (sc || 1) + 1]); rec++; } } catch (e) { } return _t.apply(this, arguments); };
        try { return _dp.apply(this, arguments); } finally { window.text = text = _t; }
      };
      cp(_dp, drawElitePlates); return true;
    }, 5200);
    // hit-chain counter: under a wide toast instead of on it (never lower than 64, where the elite plate rule starts)
    poll(() => {
      if (!window.M51 || typeof M51.comboY !== 'function') return false;
      const _cy = M51.comboY;
      M51.comboY = function (sc) { const y = _cy.apply(this, arguments); try { if (G.toasts && G.toasts.length && G.toastBot > y - 2) { cnt('comboDown'); return Math.max(y, Math.min(64, (G.toastBot | 0) + 3)); } } catch (e) { } return y; };
      return true;
    }, 2000);
  }

  // ---------- 2. near ----------
  if (M.k.near) {
    poll(() => {
      if (typeof sprNearD !== 'function' || typeof drawSprite !== 'function' || typeof EP === 'undefined') return false;
      const _nd = sprNearD;
      window.sprNearD = sprNearD = function (s, depth) {
        if (s && (s.ent || s.entD) && !s.entB && window.FNDL && FNDL.near) { const dm = Math.max(1.6, s.h * EP / (1.05 * EH)); return depth < dm ? dm : depth; }
        return _nd.apply(this, arguments);
      };
      const _ds = drawSprite;
      window.drawSprite = drawSprite = function (cam, s) {
        if (s && s.ent && !s.entB) {
          const dep = (s.x - cam.x) * Math.cos(cam.ang) + (s.y - cam.y) * Math.sin(cam.ang);
          if (dep < 3) {
            const r0 = s.rim, k = 0.45 + 0.55 * Math.max(0, (dep - 1.35) / 1.65);
            s.rim = (r0 === undefined ? (s.lit === false ? 0 : 1) : r0) * k;
            try { return _ds.apply(this, arguments); } finally { s.rim = r0; if (r0 === undefined) delete s.rim; }
          }
        }
        return _ds.apply(this, arguments);
      };
      cp(_ds, drawSprite); return true;
    }, 400);
  }

  // ---------- 3. tips wait for calm ----------
  if (M.k.tip) {
    const q = []; let pass = false;
    poll(() => {
      if (typeof toast !== 'function' || !(window.FNDL ? toast._fndL || !FNDL.toast : true)) return false;
      const _to = toast;
      const f = function (t1) {
        if (!pass) try { if (typeof t1 === 'string' && /^NEW: /.test(t1) && G.state === 'play' && fight()) { q.push([Array.from(arguments), G.time || 0, (window.RUN && RUN.stage) || 0]); cnt('tipDefer'); return; } } catch (e) { }
        return _to.apply(this, arguments);
      };
      cp(_to, f); window.toast = toast = f; return true;
    }, 600);
    setInterval(() => {
      try {
        if (!q.length || G.state !== 'play' || G.paused) return;
        const now = G.time || 0, st = (window.RUN && RUN.stage) || 0;
        for (let i = q.length - 1; i >= 0; i--) if (q[i][2] !== st || now < q[i][1]) q.splice(i, 1);
        if (q.length && (!fight() || now - q[0][1] > 12)) { const a = q.shift(); pass = true; try { toast.apply(null, a[0]); cnt('tipFlush'); } finally { pass = false; } }
      } catch (e) { }
    }, 250);
    const CALM = new Set(['secret', 'relic', 'altar']); let held = 0;
    const hold = () => { try { const c = window.TIPS && TIPS.cur; return !!(c && !c.out && CALM.has(c.id) && TIPS.t < 0.3 && held < 12 && fight()); } catch (e) { return false; } };
    poll(() => {
      if (!window.TIPS || !TIPS.draw || !window.M8DRAW) return false;
      M8DRAW.unshift(function (ctx, rdt) { if (hold()) { held += (rdt || 0.016); TIPS.t = 0; cnt('tipHold'); } else if (!(window.TIPS && TIPS.cur)) held = 0; });
      const _dr = TIPS.drawable; if (_dr) { TIPS.drawable = function () { return hold() ? false : _dr.apply(this, arguments); }; cp(_dr, TIPS.drawable); }
      const _d = TIPS.draw; TIPS.draw = function () { if (hold()) return; return _d.apply(this, arguments); }; cp(_d, TIPS.draw);
      return true;
    }, 6000);
  }

  // ---------- 5. finisher numbers ----------
  if (M.k.num) {
    poll(() => {
      if (typeof damageEnemy !== 'function' || !G || !G.dmgNums) return false;
      const _de = damageEnemy;
      window.damageEnemy = damageEnemy = function (e, dmg) {
        if (!(dmg >= 999) || !e || !e.alive) return _de.apply(this, arguments);
        const pre = Math.max(1, Math.round(e.hp || 0)), L = G.dmgNums, n0 = L.length;
        const r = _de.apply(this, arguments);
        try { for (let i = Math.min(n0, L.length); i < L.length; i++) { const d = L[i], v = +d.txt; if (!isNaN(v) && v >= 999 && v > pre) { d.txt = String(pre); if (d.num !== undefined) d.num = pre; cnt('num'); } } } catch (er) { fail('num', er); }
        return r;
      };
      cp(_de, damageEnemy); return true;
    }, 300);
  }

  // ---------- 9. wall detail on tall-art cells ----------
  if (M.k.wall) {
    const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && !(typeof SFX !== 'undefined' && SFX.stageKey === 'hub');
    poll(() => {
      if (!window.FNDJ || !FNDJ.k || !FNDJ.k.wall) return true;
      if (!FNDJ.wallHooked || typeof M34V === 'undefined' || !FNDJ._var) return false;
      const d0 = Object.getOwnPropertyDescriptor(M34V, 'w'); if (!d0 || !d0.get) return false;
      let sig = [], cache = null;
      const VD = new WeakMap(); const keep = (def, v) => { let c = VD.get(def); if (!c) { c = new Map(); VD.set(def, c); } let o = c.get(v); if (!o) { o = Object.assign({}, def, { base: v.base, fndM: 1 }); c.set(v, o); } return o; };
      function build(src) {
        const N = MW * MH, out = src.slice(), L = (typeof LEVEL !== 'undefined' && LEVEL) || {};
        const feat = []; const pts = a => { const o = []; if (!a) return o; const it = Array.isArray(a) ? a : Object.values(a); for (const q of it) { if (!q) continue; if (Array.isArray(q) && q.length >= 2) o.push([+q[0], +q[1]]); else if (q.x != null) o.push([+q.x, +q.y]); } return o; };
        for (const k2 of ['doors', 'signs', 'secrets', 'cracks', 'checkpoints', 'hooks', 'keys', 'gates']) try { for (const p of pts(L[k2])) feat.push(p); } catch (e) { }
        const near = (x, y) => { for (const p of feat) if (Math.abs(p[0] - x) < 1.8 && Math.abs(p[1] - y) < 1.8) return true; return false; };
        const sA = ((RUN.seed | 0) ^ ((RUN.stage | 0) * 7919)), sB = MW * 131 + MH; let n = 0;
        for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
          const i = y * MW + x, sv = src[i]; if (!sv || !SOLID[i] || sv.fndJ || sv.fndM || !sv.tall || !sv.base || sv.base.w !== 64 || sv.base.h !== 64) continue;
          const t = sv.tall; if (t.span > 0 || t.rep || !t.t) continue;   // gates / full columns keep their art
          if (!(SOLID[i - 1] === 0 || SOLID[i + 1] === 0 || SOLID[i - MW] === 0 || SOLID[i + MW] === 0)) continue;
          if (near(x + 0.5, y + 0.5)) continue;
          const h = hash(sA, sB + i, 77); if (h > 0.22) continue;
          const V = FNDJ._var(sv.base); const v = h < 0.1 ? (V.roll || V.damp) : h < 0.17 ? V.damp : h < 0.205 ? V.moss : V.blood;
          if (v && v.base) { out[i] = keep(sv, v); n++; }
        }
        M.wallsN = n; cnt('wallBuild'); return out;
      }
      Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true, set: d0.set,
        get() {
          const src = d0.get.call(M34V);
          if (!src || !inRun() || typeof SOLID === 'undefined' || !SOLID || (window.M20 && M20.FL && M20.FL.cur)) return src;
          if (sig[0] !== SOLID || sig[1] !== src || sig[2] !== WT) { sig = [SOLID, src, WT]; try { cache = build(src); } catch (e) { fail('wall', e); cache = null; } }
          return cache || src;
        } });
      M.wallHooked = 1; return true;
    }, 3500);
  }
})();
