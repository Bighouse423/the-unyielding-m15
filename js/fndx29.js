// fndS29 (fndX29b): owner pt753u "the small spiders seem to disappear a lot ... some of the animations make some of the enemies split apart ...
//   make them better ... make the graphics more charming ... dont sacrifice performance". Image only: no gameplay, AI, timing, hitbox or difficulty change.
//   spider  a foe closer than 0.42 to the lens was dropped from the frame (game.js + m18ui "would balloon" cull), and spiderlings
//           (radius 0.14) bite from right at your feet, so they blinked out whenever they reached you. Small ground foes now stay drawn,
//           parked just past the cull line (their size is already clamped by the M9 near clamp, so nothing balloons).
//   seam    rig / boss-rig / walk frames where a limb piece came loose from the body (more separate pixel islands than the source sprite)
//           get the loose piece pulled back until it touches the body again, once per frame texture, then the draw caches for it are reset.
//   anim    subtle life: idle breathing, a short crouch before a regular foe's attack and a snap on the strike, a squash on hits that
//           springs back, and the spiderling's row-wave (which sliced the tiny sprite into strips) toned down. Bosses' tells untouched.
//   fx      pickups throw a small glint now and then.
// Switches: ?fndS29=0 (exactly fndS27a/28a), ?fndS29spider=0, ?fndS29seam=0, ?fndS29anim=0, ?fndS29fx=0.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS29');
  const M = window.FNDX29 = { v: 'fndX29b', on: !off, spider: !off && !z('fndS29spider'), seam: !off && !z('fndS29seam'), anim: !off && !z('fndS29anim'), fx: !off && !z('fndS29fx'),
    n: {}, err: [], seamTex: 0, seamFix: 0, seamSkip: 0, kept: 0, fixed: [] };
  M.st = () => ({ v: M.v, on: M.on, spider: M.spider, seam: M.seam, anim: M.anim, fx: M.fx, n: Object.assign({}, M.n), err: M.err.slice(), seamTex: M.seamTex, seamFix: M.seamFix, seamSkip: M.seamSkip, kept: M.kept });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;

  // ---------------- seam: loose limb pieces ----------------
  const SEEN = new WeakSet(), BASE = {};
  function islands(t) {
    const W = t.w, H = t.h, d = t.d, lab = new Int32Array(W * H).fill(-1), L = [], st = [];
    for (let i = 0; i < W * H; i++) {
      if (lab[i] >= 0 || (d[i] >>> 24) < 100) continue;
      const id = L.length, px = []; lab[i] = id; st.push(i);
      while (st.length) { const j = st.pop(); px.push(j); const x = j % W, y = (j / W) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue; const q = qy * W + qx; if (lab[q] < 0 && (d[q] >>> 24) >= 100) { lab[q] = id; st.push(q); } } }
      L.push(px);
    }
    let tot = 0; for (const p of L) tot += p.length;
    const thr = Math.max(6, tot * 0.01);
    return { lab, L, sig: L.map((p, i) => i).filter(i => L[i].length >= thr).sort((a, b) => L[b].length - L[a].length), tot };
  }
  function baseInfo(b) { if (b in BASE) return BASE[b]; const t = Engine.tex[b]; let r = null;
    if (t && t.d) { const I = islands(t); r = { n: I.sig.length, sizes: I.sig.map(i => I.L[i].length / I.tot) }; } BASE[b] = r; return r; }
  function fixTex(name, t) {
    const at = name.indexOf('@'); const suf = name.slice(at + 1);
    if (/^(r21d|r24d|d)\d*$/.test(suf)) return 0;    // death frames fall apart on purpose
    const B = baseInfo(name.slice(0, at)); if (!B) return 0;
    const I = islands(t); if (I.sig.length <= B.n) return 0;
    const W = t.w, H = t.h, d = t.d, main = I.sig[0];
    // islands the source sprite also has (a floating orb, a held weapon) are matched by relative size and kept as they are
    const bs = B.sizes.slice(1), cand = I.sig.slice(1), used = new Set();
    for (const s of bs) { let best = -1, bd = 1e9; for (const c of cand) { if (used.has(c)) continue; const r = Math.abs(Math.log((I.L[c].length / I.tot) / s)); if (r < bd) { bd = r; best = c; } } if (best >= 0 && bd < 0.7) used.add(best); }
    const loose = cand.filter(c => !used.has(c)).slice(0, I.sig.length - B.n);
    if (!loose.length) return 0;
    // distance field from the main body (BFS, chebyshev) with the nearest body pixel
    const dist = new Int16Array(W * H).fill(-1), src = new Int32Array(W * H), q = new Int32Array(W * H); let qh = 0, qt = 0;
    for (const j of I.L[main]) { dist[j] = 0; src[j] = j; q[qt++] = j; }
    while (qh < qt) { const j = q[qh++]; const x = j % W, y = (j / W) | 0, dj = dist[j]; if (dj > 18) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue; const k = qy * W + qx; if (dist[k] < 0) { dist[k] = dj + 1; src[k] = src[j]; q[qt++] = k; } } }
    let n = 0;
    for (const c of loose) {
      const px = I.L[c]; let bp = -1, bd = 1e9; for (const j of px) { const dj = dist[j]; if (dj >= 0 && dj < bd) { bd = dj; bp = j; } }
      if (bp < 0 || bd < 2 || bd > 16) { M.seamSkip++; continue; }
      const tgt = src[bp]; let vx = (tgt % W) - (bp % W), vy = ((tgt / W) | 0) - ((bp / W) | 0);
      // stop one pixel short of the body pixel along the way so the piece overlaps the edge by a pixel instead of covering it
      const vals = px.map(j => d[j]);
      for (const j of px) d[j] = 0;
      for (let k = 0; k < px.length; k++) { const j = px[k], x = j % W + vx, y = ((j / W) | 0) + vy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = y * W + x; if ((d[o] >>> 24) < 100) d[o] = vals[k]; }
      n++;
    }
    // fndS29b: a thin piece (a flail handle end, a chain link) can land on top of the body when pulled, so it stays detached.
    // Bridge what is still loose with a 1-px line in the piece's own darkest colour, from the piece to the nearest body pixel.
    try { const J = islands(t); if (J.sig.length > B.n) { const main2 = J.sig[0], ms = new Set(J.L[main2]); let nb = 0;
      for (const c of J.sig.slice(1)) { if (J.sig.length - nb <= B.n) break; const px = J.L[c]; if (px.length > 260) continue;
        let bp = -1, bq = -1, bd = 1e9;
        for (const j of px) { const x = j % W, y = (j / W) | 0;
          for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue; const k = qy * W + qx; if (!ms.has(k)) continue; const dd = Math.max(Math.abs(dx), Math.abs(dy)); if (dd < bd) { bd = dd; bp = j; bq = k; } } }
        if (bp < 0 || bd < 2 || bd > 9) continue;
        let col = d[bp], lum = 1e9; for (const j of px) { const v = d[j], l = (v & 255) + ((v >>> 8) & 255) + ((v >>> 16) & 255); if (l < lum) { lum = l; col = v; } }
        const x0 = bp % W, y0 = (bp / W) | 0, x1 = bq % W, y1 = (bq / W) | 0, steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let i = 1; i < steps; i++) { const x = Math.round(x0 + (x1 - x0) * i / steps), y = Math.round(y0 + (y1 - y0) * i / steps), o = y * W + x; if ((d[o] >>> 24) < 100) d[o] = col; }
        nb++; M.bridge = (M.bridge || 0) + 1; }
      if (nb) n += nb; } } catch (e) { fail('bridge', e); }
    if (n) { try { delete SPANS[name]; } catch (e) { } try { delete CORE[name]; } catch (e) { } try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      M.seamFix += n; if (M.fixed.length < 400) M.fixed.push(name); }
    return n;
  }
  function seamPass(budget) {
    if (!M.seam || typeof Engine === 'undefined' || !Engine.tex) return;
    const t0 = performance.now();
    for (const k in Engine.tex) {
      if (k.indexOf('@r21') < 0 && k.indexOf('@r24') < 0) continue;
      const t = Engine.tex[k]; if (!t || !t.d || !t.w || SEEN.has(t)) continue;
      SEEN.add(t); M.seamTex++;
      try { fixTex(k, t); } catch (e) { fail('seam', e); }
      if (performance.now() - t0 > budget) break;
    }
  }
  M.seamPass = seamPass;
  setInterval(() => { try { seamPass(3); } catch (e) { fail('seamTick', e); } }, 250);

  // ---------------- enemy visual layer (spider keep + anim) ----------------
  let FC = 0, inV = false, inC = false, myV = null, myC = null;
  const small = e => { const d = e.d || (typeof EDEF !== 'undefined' && EDEF[e.type]); return d && !d.boss && !d.fly && (d.h || 1) <= 0.8 && e.type !== 'bat' && e.type !== 'ghost'; };
  function visWrap() {
    if (typeof enemyVisual !== 'function' || enemyVisual === myV) return false;
    const f = enemyVisual;
    const w = function (e) {
      if (inV) return f.apply(this, arguments);
      inV = true; let v; try { v = f.apply(this, arguments); } finally { inV = false; }
      try {
        if (v && e) {
          if (M.spider) { e._x29v = v; e._x29f = FC; }
          if (M.anim && !e.dead && e.alive !== false && !(e.d && e.d.boss)) {
            const t = (typeof G !== 'undefined' ? G.t : 0) || 0, ph = (e._x29p === undefined ? (e._x29p = Math.random() * 6.28) : e._x29p);
            let sx = 1, sy = 1;
            if (e.state === 'idle' || e.state === 'chase' && !(e.walk > 0 && e._x29w !== e.walk)) { const b = Math.sin(t * 2.3 + ph); sy *= 1 + 0.014 * b; sx *= 1 - 0.007 * b; }
            e._x29w = e.walk;
            const wu = (e.d && e.d.windup) || 0.5;
            if (e.state === 'windup') { const k = clamp01(e.st / wu); const a = k * k * (3 - 2 * k); sy *= 1 - 0.045 * a; sx *= 1 + 0.03 * a; }
            else if (e.state === 'strike' && e.st < 0.1) { const k = 1 - e.st / 0.1; sy *= 1 + 0.04 * k; sx *= 1 - 0.025 * k; }
            if (e.hurtT > 0 && e.hurtMax > 0) { const k = clamp01(e.hurtT / e.hurtMax), s = k * k; sy *= 1 - 0.06 * s; sx *= 1 + 0.06 * s; }
            if (sx !== 1 || sy !== 1) { v.w *= sx; v.h *= sy; }
            if (e.type === 'spiderling' && v.wave) v.wave *= 0.35;
          }
        }
      } catch (er) { fail('vis', er); }
      return v;
    };
    for (const k in f) try { w[k] = f[k]; } catch (er) { }
    w._fndX29 = 1; enemyVisual = w; myV = w; return true;
  }
  function csWrap() {
    if (typeof collectSprites !== 'function' || collectSprites === myC) return false;
    const f = collectSprites;
    const w = function (cam) {
      if (inC) return f.apply(this, arguments);
      FC++; inC = true; let S; try { S = f.apply(this, arguments); } finally { inC = false; }
      try {
        if (S && cam && typeof G !== 'undefined' && G.enemies) {
          const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang);
          if (M.spider) {
            let have = null;
            for (const e of G.enemies) {
              if (!e || e._x29f !== FC || !e._x29v || e.dead || e.alive === false || e.hidden || !small(e)) continue;
              const v = e._x29v, dep = (v.x - cam.x) * dx + (v.y - cam.y) * dy;
              if (dep < 0.1 || dep >= 0.42) continue;
              if (!have) have = new Set(S);
              if (have.has(v)) continue;
              const k = 0.43 - dep; v.x += dx * k; v.y += dy * k; v.dep = 0.43; S.push(v); M.kept++;
            }
          }
          if (M.fx && G.pickups) {
            const t = G.t || 0;
            for (const p of G.pickups) {
              if (!p || p.taken) continue;
              const qx = p.x - cam.x, qy = p.y - cam.y, dep = qx * dx + qy * dy; if (dep < 0.6 || dep > 14) continue;
              const ph = ((p.x * 7.13 + p.y * 3.71) % 1 + 1) % 1, c = ((t * 0.42 + ph) % 1);
              if (c > 0.09) continue;
              const k = Math.sin(c / 0.09 * Math.PI), o = 0.12;
              const g = { tex: 'glow_w', x: p.x - dy * o, y: p.y + dx * o, z: (p.z || 0) + 0.32 + Math.sin((p.t || t) * 3) * 0.06, w: 0.22 * k, h: 0.22 * k, add: true, alpha: 0.85 * k, lit: false, tint: [255, 250, 220, 1], dep: dep - 0.02 };
              let i = S.length; while (i > 0 && S[i - 1].dep !== undefined && S[i - 1].dep < g.dep) i--; S.splice(i, 0, g);
            }
          }
        }
      } catch (er) { fail('cs', er); }
      return S;
    };
    for (const k in f) try { w[k] = f[k]; } catch (er) { }
    w._fndX29 = 1; collectSprites = w; myC = w; return true;
  }
  // stay outermost: later slices wrap these too, so re-check (cheap) and re-wrap on top when someone else got there after us
  const inst = () => { try { visWrap(); } catch (e) { fail('instV', e); } try { csWrap(); } catch (e) { fail('instC', e); } };
  inst(); setTimeout(inst, 10500); setInterval(inst, 700);
})();
