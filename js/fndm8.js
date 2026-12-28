// ===== fndM8 (fndS8 round, owner pt719u/pt720u, proposal 2): boss-specific attack poses, same art.
//   ?fndM8=0   off = fndS7a exactly (also ?fndS8=0)
// Each boss attack type now has its own wind-up and strike pose instead of one generic lean: a thrust rises and leans in, a sweep
// winds far back and swings wide, a plunge crouches, casts (bats / spikes / wave / mist) rise tall and still. Every pixel of every
// pose is one of the boss's own sprite pixels moved (same remap as fndI / fndF6 / fndM7): same outline, palette, silhouette.
// Texture swap only inside the state the boss is already in: no timing, hitbox, HP, damage or AI change.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndM8') || z('fndS8');
  const M = window.FNDM8 = { v: 'fndM8a', on: !off, n: {}, err: [], frames: {}, ms: 0, q: [] };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), built: Object.keys(M.frames).filter(k => !M.frames[k].none).length, ms: Math.round(M.ms) });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function anat(t, c) {
    const W = t.w, H = t.h, d = t.d; let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
    const hip = top + (bot - top) * c.hip, foot = bot - (c.base || 0) * (bot - top);
    let sx = 0, n = 0; for (let y = Math.round(hip); y <= bot; y++) for (let x = 0; x < W; x++) if ((d[y * W + x] >>> 24) > 24) { sx += x; n++; }
    const cx = n ? sx / n : W / 2;
    return { W, H, top, bot, l, r, hip, foot, cx, bh: bot - top, bw: r - l, body: (c.body || 0.2) * (r - l) };
  }
  // dest -> source remap, nearest pixel: frames only ever reuse the sprite's own pixels
  function remap(t, A, fw, fh, ox, oy, fn, drop) {
    const out = new Uint32Array(fw * fh), s = t.d, W = t.w, H = t.h, p = { x: 0, y: 0 };
    for (let Y = 0; Y < fh; Y++) for (let X = 0; X < fw; X++) {
      p.x = X - ox; p.y = Y - oy; if (fn(p) === false) continue;
      const sx = Math.round(p.x), sy = Math.round(p.y);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      if (drop && drop(X, Y)) continue;
      out[Y * fw + X] = s[sy * W + sx];
    }
    return { w: fw, h: fh, d: out };
  }
  // ---- pose ops (each nudges p = the source point a dest pixel reads) ----
  const O = {
    bob: (A, b) => p => { if (b === 0) return; if (p.y < A.hip + b) p.y -= b; else if (p.y <= A.foot) p.y = A.hip + (p.y - A.hip - b) * (A.foot - A.hip) / (A.foot - A.hip - b); },
    lift: (A, side, L, f) => p => { if (p.y <= A.hip || p.y > A.foot + 0.5) return; const w = side < 0 ? 1 - ss(A.cx - 2, A.cx + 2, p.x) : ss(A.cx - 2, A.cx + 2, p.x); if (w <= 0) return; const lh = A.foot - A.hip, t = (p.y - A.hip) / lh; const ny = A.hip + (p.y - A.hip) * (1 + w * L / lh); if (w > 0.5 && ny > A.foot + 0.5) return false; p.y = ny; p.x -= w * f * t; },
    shear: (A, s) => p => { if (p.y < A.hip) p.x -= s * (A.hip - p.y) / (A.hip - A.top); },
    stretch: (A, k) => p => { if (p.y < A.hip) p.y = A.hip - (A.hip - p.y) / (1 + k); },
    spread: (A, s) => p => { if (p.y > A.hip && p.y <= A.foot) { const t = (p.y - A.hip) / (A.foot - A.hip); p.x -= Math.sign(p.x - A.cx) * s * t; } },
    wing: (A, a) => p => { const dd = Math.abs(p.x - A.cx) - A.body; if (dd <= 0) return; const d = Math.min(1.3, dd / (A.bw / 2 - A.body)); p.y += a * d * d; p.x += Math.sign(p.x - A.cx) * Math.abs(a) * 0.25 * d; },
    tail: (A, amp, ph) => p => { if (p.y > A.hip) { const t = (p.y - A.hip) / (A.bot - A.hip); p.x -= amp * t * Math.sin(ph + t * 3.2); } },
    qlegs: (A, s) => p => { if (p.y > A.hip && p.y <= A.foot) { const t = (p.y - A.hip) / (A.foot - A.hip), fr = 1 - ss(A.cx - 3, A.cx + 3, p.x); p.x -= (fr * s - (1 - fr) * s) * t; } },
    slegs: (A, a) => p => { const dd = Math.abs(p.x - A.cx) - A.body; if (dd <= 0) return; const d = Math.min(1, dd / (A.bw / 2 - A.body)); p.y += (p.x < A.cx ? a : -a) * d; },
  };
  const seq = ops => p => { for (const o of ops) if (o(p) === false) return false; };

  function mk(name, t, A, F, k, ops, px, pt) { const fw = A.W + 2 * px, fh = A.H + pt, n = name + '@m8' + k, r = remap(t, A, fw, fh, px, pt, seq(ops)); Engine.tex[n] = r; F[k] = { n, sx: r.w / A.W, sy: r.h / A.H }; }
  const TH = new Set(['thrust', 'lunge', 'charge', 'pounce', 'gore', 'bite']), SW = new Set(['sweep', 'cleave', 'reap', 'claw', 'rend', 'blades']),
    PL = new Set(['plunge', 'slam', 'stomp', 'swoop']), CA = new Set(['bats', 'spikes', 'wave', 'mist', 'cast', 'volley', 'blink', 'hands', 'breath', 'stone', 'drain', 'raise', 'toll', 'gust', 'venom', 'storm']);
  const KIND = a => TH.has(a) ? 'th' : SW.has(a) ? 'sw' : PL.has(a) ? 'pl' : CA.has(a) ? 'ca' : null;   // 'combo' stays fndM7's
  // fndM9 (?fndM9=0): floor bosses (their attack sits in e.m20a.k) and the attack names fndM8 left on the plain frame
  const TH9 = new Set(['charge', 'lane']), SW9 = new Set(['swing']), PL9 = new Set(['submerge', 'drop', 'rubble']),
    CA9 = new Set(['rain', 'ring', 'summon', 'traps', 'volley', 'spit', 'spears', 'skulls', 'nova', 'erupt', 'brood', 'howl', 'guards', 'whelps', 'throw']);
  const KIND9 = a => TH9.has(a) ? 'th' : SW9.has(a) ? 'sw' : PL9.has(a) ? 'pl' : CA9.has(a) ? 'ca' : null;
  const kindOf = e => { const k = KIND(e.atk); if (k || !(window.FNDM9 && FNDM9.on)) return k; const a = e.atk || (e.m20a && e.m20a.k); const k9 = KIND(a) || KIND9(a); if (k9) FNDM9.n[k9] = (FNDM9.n[k9] || 0) + 1; return k9; };
  M._build = name => build(name);
  function build(name) {
    const t = Engine.tex[name]; if (!t || t.w < 12 || t.h < 12) { M.frames[name] = { none: 1 }; return; }
    const A = anat(t, { hip: 0.6, body: 0.2 }); if (A.bh < 10 || A.bw < 6) { M.frames[name] = { none: 1 }; return; }
    const px = Math.round(A.W * 0.12), pt = Math.round(A.H * 0.06), F = {}, bw = A.bw, bh = A.bh, sh = bw * 0.07, b2 = Math.max(1, Math.round(bh * 0.02));
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L';
      mk(name, t, A, F, 'thW' + S, [O.stretch(A, 0.06), O.shear(A, -s * sh * 0.4)], px, pt);
      mk(name, t, A, F, 'thS' + S, [O.stretch(A, 0.03), O.shear(A, s * sh * 0.8)], px, pt);
      mk(name, t, A, F, 'swW' + S, [O.shear(A, -s * sh * 1.5), O.stretch(A, 0.02)], px, pt);
      mk(name, t, A, F, 'swS' + S, [O.shear(A, s * sh * 1.6), O.stretch(A, -0.03)], px, pt);
    }
    mk(name, t, A, F, 'plW', [O.bob(A, b2), O.stretch(A, -0.06)], px, pt);
    mk(name, t, A, F, 'caW', [O.stretch(A, 0.07)], px, pt);
    M.frames[name] = F; cnt('built');
  }
  let busy = false;
  function pump() { if (busy || !M.q.length) return; busy = true; setTimeout(() => { const t0 = performance.now(), nm = M.q.shift(); try { if (!M.frames[nm]) build(nm); } catch (e) { fail('build ' + nm, e); M.frames[nm] = { none: 1 }; } M.ms += performance.now() - t0; busy = false; pump(); }, 50); }
  const want = nm => { if (M.frames[nm] || M.q.includes(nm)) return; M.q.push(nm); pump(); };
  const isBoss = e => !!(e.d.boss || e.boss || e.isBoss || (window.M20 && M20.FL && M20.FL.boss === e));
  poll(() => {
    if (typeof enemyVisual !== 'function' || typeof Engine === 'undefined' || !Engine.tex) return false;
    if (window.FNDM7 && FNDM7.on && !enemyVisual._fndM7 && (M._w = (M._w || 0) + 1) < 150) return false;   // over fndM7
    const _ev = enemyVisual;
    enemyVisual = function (e) {
      const v = _ev.apply(this, arguments);
      try {
        if (!v || !e || !e.d || e.dead || !e.d.spr || !isBoss(e)) return v;
        const st = e.state; if (st !== 'windup' && st !== 'strike') return v;
        const kd = kindOf(e); if (!kd) return v;
        const nm = e.d.spr, F = M.frames[nm]; if (!F) { want(nm); return v; } if (F.none) return v;
        const F6 = window.FNDF6 && FNDF6.frames && FNDF6.frames[nm], F7 = window.FNDM7 && FNDM7.frames && FNDM7.frames[nm];
        let curK = null, src = null;
        if (v.tex !== nm) { for (const [tag, FF] of [['f6', F6], ['m7', F7]]) { if (!FF) continue; const k = Object.keys(FF).find(k => FF[k] && FF[k].n === v.tex); if (k) { curK = k; src = FF[k]; break; } } if (!curK) return v; }
        if (curK && (curK.startsWith('a1h') || curK.startsWith('a2h')) && !(window.FNDM9 && FNDM9.on && window.M20 && M20.FL && M20.FL.boss === e)) return v;   // fndM9: floor bosses hold fndM7's in-between frame the whole windup, so they take the attack pose   // keep fndM7's in-between first moments
        const side = curK ? curK.slice(-1) : ((e.side || 1) * (v.flip ? -1 : 1) > 0 ? 'R' : 'L');
        let k = null;
        if (kd === 'th' || kd === 'sw') k = kd + (st === 'windup' ? 'W' : 'S') + side;
        else if (st === 'windup') k = kd + 'W';
        const f = k && F[k]; if (!f) return v;
        const sx0 = src ? src.sx : 1, sy0 = src ? src.sy : 1;
        v.tex = f.n; v.w *= f.sx / sx0; v.h *= f.sy / sy0; cnt(kd);
      } catch (er) { fail('ev', er); }
      return v;
    };
    try { Object.assign(enemyVisual, _ev); } catch (e) { }
    enemyVisual._fndM8 = 1; try { GAME.dbg.enemyVisual = enemyVisual; } catch (e) { }
    return true;
  }, 2900);
})();
