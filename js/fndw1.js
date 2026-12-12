'use strict';
// ===== fndW1: the three weak spots from the fndS1 score review (owner pt695u "okay cool fix them all"). Master ?fndW1=0 = fndS1 exactly.
//   ?fndW1mus=0   music loading: the two main-thread-heavy steps of a full-song load (turning the 3 MB base64 song into bytes, and the
//                 trim copy right after decoding) wait for a calm moment - the black stage fade, or no foe within 9 tiles with the view still - for at
//                 most 15 s when a song is already playing (a preload) and 1.5 s when none is. Same code, same bytes, only later; nothing about the audio data changes.
//   ?fndW1stump=0 THE FALLEN STAIR: where the pillar art is the same colour as the walls (stage 6's red arena and a few others), the stumps
//                 and the landing get their own copy of that pillar art: body a touch darker (x0.88), darker corner bands (x0.59) and a darker
//                 foot (x0.63), so the block edges read against the same-coloured walls. Same art, same style; works with GLOW & COLOUR FX on
//                 or off (the shading is re-applied after the FX re-dress).
//   ?fndW1note=0  fndS1 memorial note: the candle moves ~7 steps back along the route from the gate checkpoint, so its note plays before the
//                 gate's own lines, and once it has asked for the centre slot it goes to the head of the one-at-a-time queue (it
//                 still waits for whatever message is on screen right now).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndW1');
  const K = { mus: !off && !z('fndW1mus'), stump: !off && !z('fndW1stump'), note: !off && !z('fndW1note') };
  const M = window.FNDW1 = { on: !off, k: K, n: {}, err: [], v: 'fndW1a', mus: [], stump: [] };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 200); };

  // ---------- 1. music: wait for a calm moment ----------
  const LM = [0, 0, 0];
  const calm = () => {
    try {
      if (typeof G === 'undefined' || typeof P === 'undefined') return true;
      if ((G.fade || 0) >= 0.95 || G.state !== 'play') return true;
      if (G.boss && G.boss.alive !== false && G.boss.awake) return false;
      for (const e of G.enemies || []) if (e.alive && Math.abs(e.x - P.x) < 9 && Math.abs(e.y - P.y) < 9) return false;
      // ...and the view is still (a frame hitch while the camera moves is what you notice)
      const m = Math.abs(P.x - LM[0]) + Math.abs(P.y - LM[1]) + Math.abs((P.ang || 0) - LM[2]) * 2; LM[0] = P.x; LM[1] = P.y; LM[2] = P.ang || 0;
      return m < 0.003;
    } catch (e) { return true; }
  };
  // a song already playing = this load is a preload (next / boss song): it can wait up to 15 s; with no music playing, at most 1.5 s
  const playing = () => { try { return !!(window.M16 && M16.cur); } catch (e) { return false; } };
  const waitCalm = (tag) => new Promise(res => { const t0 = performance.now(), cap = playing() ? 15000 : 1500; let ok = 0; const go = () => { const w = performance.now() - t0; if (calm()) ok++; else ok = 0; if (ok >= 2 || w > cap) { M.mus.push([tag, Math.round(w), ok >= 2 ? 'calm' : 'timeout', +((G && G.fade) || 0).toFixed(2)]); if (M.mus.length > 30) M.mus.shift(); res(); } else requestAnimationFrame(go); }; requestAnimationFrame(go); });
  if (K.mus) {
    const _f = window.fetch;
    window.fetch = function (u, o) {
      if (typeof u === 'string' && u.length > 200000 && u.charCodeAt(0) === 100 && u.startsWith('data:')) { cnt('b64'); const self = this, a = arguments; return waitCalm('b64').then(() => _f.apply(self, a)); }
      return _f.apply(this, arguments);
    };
    cp(_f, window.fetch);
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (OC && OC.prototype.decodeAudioData) {
      const _d = OC.prototype.decodeAudioData;
      OC.prototype.decodeAudioData = function (ab, ok, no) {
        if (!(ab && ab.byteLength > 1000000)) return _d.apply(this, arguments);
        cnt('dec');
        const okW = typeof ok === 'function' ? (b => { waitCalm('trim').then(() => ok(b)); }) : ok;
        const p = _d.call(this, ab, okW, no);
        return p && p.then ? p.then(b => typeof ok === 'function' ? b : waitCalm('trim').then(() => b)) : p;
      };
    }
  }

  // ---------- 2. stair stumps ----------
  const avg = t => { if (!t || !t.d) return null; let r = 0, g = 0, b = 0, n = 0; for (let k = 0; k < t.d.length; k += 3) { const p = t.d[k]; r += p & 255; g += (p >> 8) & 255; b += (p >> 16) & 255; n++; } return n ? [r / n, g / n, b / n] : null; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const SHK = 184;   // 184/256 = 0.72
  const dark = A => { if (!A) return; for (let k = 0; k < A.length; k++) { const p = A[k]; if ((p >>> 24) === 250) continue; A[k] = (p & 0xff000000) | ((((p >> 16) & 255) * SHK >> 8) << 16) | ((((p >> 8) & 255) * SHK >> 8) << 8) | ((p & 255) * SHK >> 8); } };
  // rim(): a light body shade plus darker corner bands and a darker foot, so the stump's edges read against same-coloured walls
  const sh = (p, m) => (p & 0xff000000) | ((((p >> 16) & 255) * m >> 8) << 16) | ((((p >> 8) & 255) * m >> 8) << 8) | ((p & 255) * m >> 8);
  const rim = (A, w, h) => { if (!A || !w || !h) return; const e = Math.max(2, Math.round(w * 3 / 64)), f = Math.max(2, Math.round(h * 6 / 64));
    for (let k = 0; k < A.length; k++) { const p = A[k]; if ((p >>> 24) === 250) continue; const x = k % w, y = (k / w) | 0; let m = 224; if (x < e || x >= w - e) m = 150; else if (y >= h - f) m = 160; A[k] = sh(p, m); } };
  const DEFS = new Set();
  function keepDark() {
    for (const df of DEFS) { const b = df.base; if (!b || b._w1) continue; for (const A of new Set([b.d, b.m38f, b.m38o])) if (A && A.length === b.w * b.h) rim(A, b.w, b.h); b._w1 = 1; cnt('darken'); }
  }
  function stumps() {
    if (!K.stump || !window.FNDV1 || !FNDV1.rooms || typeof WALLDEFS === 'undefined' || typeof WT === 'undefined') return;
    const rooms = FNDV1.rooms().filter(r => r.k === 'stair' && r.box); if (!rooms.length) return;
    const d3 = WALLDEFS[3]; if (!d3 || !d3.base) return; const o3 = d3.base.m21src || d3.base, o0 = WALLDEFS[0] && WALLDEFS[0].base && (WALLDEFS[0].base.m21src || WALLDEFS[0].base);
    const a3 = avg(o3), a0 = avg(o0); if (!a3 || !a0 || dist(a3, a0) >= 30) return;
    const t = { w: o3.w, h: o3.h, _nm: 'fndW1stump', d: o3.d.slice() }; rim(t.d, t.w, t.h); t._w1 = 1;
    const df = { base: t, tall: null, fndW1: 1 }; WALLDEFS.push(df); const idx = WALLDEFS.length - 1; DEFS.clear(); DEFS.add(df);
    let n = 0;
    for (const r of rooms) { const [x0, y0, x1, y1] = r.box; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * MW + x; if (!SOLID[i] && WT[i] === 3 && FT[i] === 5) { WT[i] = idx; n++; } } }
    M.stump.push({ st: RUN.stage, wt: idx, n, d: Math.round(dist(a3, a0)) }); if (M.stump.length > 12) M.stump.shift(); cnt('stump');
  }

  // ---------- 3. memorial note before the gate lines ----------
  // jump(): once the note has asked for the centre slot, put it at the head of the one-at-a-time queue so it follows whatever is on screen now
  function jump() {
    const q = window.M18 && M18.uiState && M18.uiState.toastQ; if (!K.note || !q || q.length < 2) return;
    const k = q.findIndex(a => a && a[2] === '#d8c8a8' && a[3] === 6.5); if (k > 0) { const [a] = q.splice(k, 1); q.unshift(a); cnt('noteJump'); }
  }
  function moveNote() {
    const S = window.FNDS1 && FNDS1.spot; if (!K.note || !S || !S.ok || S._w1 || S.lv !== LEVEL) return;
    S._w1 = 1; const c = S.cp; if (!c || !LEVEL.start) return;
    const N = MW * MH, D = new Int16Array(N).fill(-1), q = [(c.y | 0) * MW + (c.x | 0)]; D[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && D[j] < 0 && !SOLID[j] && Math.abs(FH[j] - FH[i]) < 0.6) { D[j] = D[i] + 1; q.push(j); } }
    let i = (LEVEL.start.y | 0) * MW + (LEVEL.start.x | 0); if (D[i] < 0) return; let guard = 0;
    while (D[i] > 7 && guard++ < 4000) { let nx = -1; for (const j of [i - 1, i + 1, i - MW, i + MW]) if (j >= 0 && j < N && D[j] >= 0 && D[j] < D[i]) { nx = j; break; } if (nx < 0) break; i = nx; }
    if (D[i] < 5 || Math.abs(FH[i] - S.z) > 0.6) return;
    const x = i % MW, y = (i / MW) | 0; let ox = 0, oy = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (SOLID[(y + dy) * MW + x + dx]) { ox = dx * 0.36; oy = dy * 0.36; break; }
    const old = [S.x, S.y]; S.x = x + 0.5 + ox; S.y = y + 0.5 + oy; S.z = FH[i]; M.note = { st: RUN.stage, from: old, to: [S.x, S.y], steps: D[i] }; cnt('noteMoved');
  }

  poll(() => {
    if (typeof frameInner !== 'function' || typeof newGame !== 'function' || !window.FNDV1) return false;
    const _ng = newGame; newGame = function () { const r = _ng.apply(this, arguments); try { stumps(); keepDark(); } catch (e) { fail('stump', e); } return r; }; cp(_ng, newGame);
    const _fi = frameInner; frameInner = function () { try { if (DEFS.size) keepDark(); moveNote(); jump(); } catch (e) { fail('frame', e); } return _fi.apply(this, arguments); }; cp(_fi, frameInner);
    try { if (typeof G !== 'undefined' && G.state === 'play') { stumps(); keepDark(); } } catch (e) { fail('stump0', e); }
    M.hooked = 1; return true;
  }, 50);
})();
