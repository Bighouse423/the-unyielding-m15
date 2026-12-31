// ===== fndG1 (t679u + t680u graphics pass: lighting, props, effects, stage atmosphere, enemy animation, dynamic environments, window logic).
// Master ?fndG1=0 = the pin before this slice (nothing below runs). Per part (each =0 turns that part off):
//   ?fndG1light=0  torch light: each flickering light breathes as one flame (whole pool moves together, with rare gutters and gusts) instead of
//                  per-texel noise; flame sprites pulse/lean in sync; warm floor pools under fires; twinkle glints on pickups and brass
//   ?fndG1props=0  set dressing per stage (draw only, no collision, never near secrets/cracks/puzzles/doors/hooks/pickups): bones, rubble,
//                  candle clusters with live flames, corner webs that stir, chains hanging from ceilings that sway
//   ?fndG1fx=0     impact stars on hits, death bursts (blood/bone/ecto/stone colours) + dust on landing, boss soul flare, pickup sparkle,
//                  halos around projectiles (no trails) and a pop when they end, orbiting motes on casters
//   ?fndG1atmos=0  per-stage air: dust in the light, drips + splash rings, spores, bone dust, fireflies, rising embers + ash, rain in the open,
//                  void motes, low fog wisps; ambient events every 18-40 s (dust fall, a gust that bends every flame, ember bursts, a passing wisp)
//   ?fndG1anim=0   enemy animation layer over the game's own (every EDEF type): breathing with volume, idle weight shift, hover bob + banking
//                  for flyers, anticipation dip, strike snap, recover overshoot, knock-back offset + shake on hit, low-hp limp, per-family touches
//                  (hounds pant, armour breathes slow, robes stir, spirits drift, spiders twitch). Visual only: hitboxes/timings untouched.
//   ?fndG1win=0    location logic: stained glass / windows / arrow slits that face a tunnel, low passage or an underground floor become carved
//                  niches or plain wall; colour "sunbeam" shafts underground become pale grate light
// Own PRNG/hash only (never Math.random), LEVEL.props and the sim are never touched; samemap stays identical.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndG1');
  const PR = [];   // own props
  const M = window.FNDG1 = { on: !off, k: {}, n: {}, err: [], v: 'fndG1a', win: { log: [] } };
  for (const k of ['light', 'props', 'fx', 'atmos', 'anim', 'win']) M.k[k] = !off && !z('fndG1' + k);
  M._pr = () => PR.map(p => [p.kind, +p.x.toFixed(2), +p.y.toFixed(2)]);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), props: PR.length, win: { n: M.win.n || 0, kinds: M.win.kinds || {} } });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 16) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const hsh = (a, b, c) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul((c | 0) + 0x165667b1, 0x27d4eb2f); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  let rs = 1234567; const R = () => { rs = (rs + 0x6D2B79F5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && typeof G !== 'undefined' && !(typeof SFX !== 'undefined' && SFX.stageKey === 'hub') && typeof LEVEL !== 'undefined' && LEVEL && typeof SOLID !== 'undefined' && SOLID;
  const gov = () => { try { return (window.M195 && M195.govState && M195.govState.level) | 0; } catch (e) { return 0; } };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- stage profile ----------
  function stageInfo() {
    let n = (typeof RUN !== 'undefined' && RUN.stage) | 0, under = false, up = false, fl = null;
    try { fl = window.M20 && M20.FL && M20.FL.cur; } catch (e) { }
    if (fl) { const m = /^s(\d+)([ud])/.exec(String(fl)); if (m) { n = +m[1]; under = m[2] === 'd'; up = m[2] === 'u'; } }
    if (!fl && (n === 2 || n === 3)) under = true;   // Weeping Catacombs, Blood Ossuary: below ground
    return { n: cl(n || 1, 1, 10), under, up, fl };
  }
  // accent colour per stage (light pools + fog + motes): subtle
  const ACC = { 1: [255, 170, 90], 2: [140, 220, 150], 3: [255, 110, 100], 4: [150, 175, 255], 5: [255, 205, 150], 6: [255, 150, 80], 7: [120, 255, 160], 8: [255, 120, 50], 9: [180, 160, 255], 10: [200, 130, 255] };

  // ---------- own textures ----------
  function mk(name, w, h, f) { if (typeof Engine === 'undefined' || !Engine.tex || Engine.tex[name]) return; const d = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = f(x, y); if (a > 0) d[y * w + x] = 0xff000000 | 0xffffff; } Engine.tex[name] = { w, h, d }; }
  function makeTex() {
    mk('fg1_ring', 32, 10, (x, y) => { const u = (x + 0.5 - 16) / 15.5, v = (y + 0.5 - 5) / 4.6, r = u * u + v * v; return r < 1 && r > 0.55 ? 1 : 0; });
    mk('fg1_star', 15, 15, (x, y) => { const u = Math.abs(x - 7), v = Math.abs(y - 7); return (u === 0 && v < 8) || (v === 0 && u < 8) || (u === 1 && v < 3) || (v === 1 && u < 3) || (u === 1 && v === 1) ? 1 : 0; });
    mk('fg1_drop', 2, 8, (x, y) => y > 0 ? 1 : 0);
    mk('fg1_dot', 3, 3, (x, y) => (x === 1 || y === 1) ? 1 : 0);
    mk('fg1_flake', 3, 2, () => 1);
    return !!(Engine.tex.fg1_ring);
  }

  // =====================================================================================================================
  // per-level cache: props, light weights, exclusion mask
  let LV = null, lvTok = null;
  function levelTok() { return [LEVEL, SOLID, typeof LTr !== 'undefined' ? LTr : null]; }
  function sameTok(a, b) { return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }
  function ensureLevel() {
    if (!inRun()) return null;
    const tk = levelTok();
    if (LV && LV.tok[0] === tk[0] && LV.tok[1] === tk[1]) { if (LV.tok[2] !== tk[2]) { LV.tok[2] = tk[2]; buildLight(LV); } return LV; }
    LV = { tok: tk, si: stageInfo() }; try { buildMask(LV); } catch (e) { fail('mask', e); }
    try { buildLight(LV); } catch (e) { fail('lightb', e); }
    try { if (M.k.props) buildProps(LV); else PR.length = 0; } catch (e) { fail('props', e); }
    LV.parts = []; LV.ev = { next: (G.t || 0) + 14 + hsh(LV.si.n, 7, 3) * 12, k: null, t0: 0 }; cnt('level');
    return LV;
  }
  // cells to keep clear (0 ok, 1 blocked)
  function buildMask(L) {
    const N = MW * MH, B = new Uint8Array(N); L.mask = B;
    const mark = (x, y, r) => { const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(MW - 1, Math.floor(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(MH - 1, Math.floor(y + r)); for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) B[yy * MW + xx] = 1; };
    const box = (b, m) => { if (!b) return; let x0, y0, x1, y1; if (Array.isArray(b)) [x0, y0, x1, y1] = b; else if (b.x0 != null) ({ x0, y0, x1, y1 } = b); else return; for (let y = Math.floor(y0 - m); y <= Math.ceil(y1 + m); y++) for (let x = Math.floor(x0 - m); x <= Math.ceil(x1 + m); x++) if (x >= 0 && y >= 0 && x < MW && y < MH) B[y * MW + x] = 1; };
    const cells = (s, r) => { if (!s) return; const it = s instanceof Set ? s : (Array.isArray(s) ? s : null); if (!it) return; for (const i of it) if (typeof i === 'number') { if (r) mark(i % MW + 0.5, ((i / MW) | 0) + 0.5, r); else if (i >= 0 && i < N) B[i] = 1; } };
    const pts = (a, r) => { if (!a) return; const it = Array.isArray(a) ? a : (typeof a === 'object' ? Object.values(a) : []); for (const q of it) { if (!q) continue; if (Array.isArray(q) && q.length >= 2 && typeof q[0] === 'number') mark(q[0], q[1], r); else if (q.x != null && typeof q.x === 'number') mark(q.x, q.y, r); } };
    const BK = M.n.maskBy = {}; let lastN = 0; const tally = k => { let c = 0; for (let i = 0; i < N; i++) if (B[i] && !SOLID[i]) c++; BK[k] = c - lastN; lastN = c; };
    tally('sec');
    pts(LEVEL.cracks, 2.2); tally('crk'); pts(LEVEL.hooks, 1.6); pts(LEVEL.pickups, 1.2); tally('hp'); pts(LEVEL.props, 0.45); tally('prop'); pts(LEVEL.signs, 1.2); pts(LEVEL.checkpoints, 1.4);
    if (LEVEL.start) pts([LEVEL.start], 2); if (LEVEL.gatePath) mark(LEVEL.gatePath[0], LEVEL.gatePath[1], 2.2); if (LEVEL.doors) pts(LEVEL.doors, 2.2);
    tally('misc');
    for (const r of LEVEL.m38rooms || []) { box(r.box, 1); if (r.x != null) mark(r.x, r.y, 2); }
    const E = LEVEL.exp01;
    if (E) { cells(E.cells, 0); cells(E.fmask, 0); cells(E.pits, 1); cells(E.doorOK, 0); for (const r of E.rooms || []) if (r.kind === 'puzzle') box(r.box, 0.6); for (const zz of E.zones || []) if (!zz.breather) box(zz.box, 0.6);
      pts(E.hooks, 1.6); pts(E.plates, 1.6); pts(E.gates, 2); pts(E.lids, 1.4); pts(E.spr, 1); pts(E.tips, 1); pts(E.dw, 1.5); for (const k of ['vault', 'shrine', 'ansel', 'niche']) if (E[k] && E[k].x != null) mark(E[k].x, E[k].y, 2);
      for (const k of ['keyAt', 'lorePos', 'lidEntry', 'keySpot', 'tokSpot', 'tokenPos', 'hopEntry']) { const v = E[k]; if (Array.isArray(v) && typeof v[0] === 'number') mark(v[0], v[1], 1.6); else if (v && v.x != null) mark(v.x, v.y, 1.6); } }
    tally('exp01');
    for (const k of ['fndV', 'fndX']) { const X = LEVEL[k]; if (!X) continue; cells(X.cells, 0); for (const r of X.rooms || []) { box(r.box || r, 0.6); } }
    tally('fndVX'); if (LEVEL.m34 && LEVEL.m34.show) box(LEVEL.m34.show, 0.5);
    for (let i = 0; i < N; i++) if (!SOLID[i] && (FT[i] === 6 || FH[i] > 50)) B[i] = 1; tally('floor');
  }

  // ---------- 1. LIGHT ----------
  const FL = { k: [], ph: [], f: new Float32Array(0), U: new Int32Array(0), nU: 0, num: new Float32Array(0), ws: new Float32Array(0), map: null, gust: 0, gustDir: 0 };
  function buildLight(L) {
    FL.k = []; FL.nU = 0; L.lights = [];
    if (typeof FLK === 'undefined' || !FLK || typeof LMC === 'undefined') return;
    const N = FLK.length; if (FL.ws.length !== N) { FL.ws = new Float32Array(N); FL.num = new Float32Array(N); FL.U = new Int32Array(N); } else FL.ws.fill(0);
    const seen = new Uint8Array(N); const map = new Int16Array(MW * MH).fill(-1), bd = new Float32Array(MW * MH); FL.map = map;
    const Ls = (LEVEL.lights || []); let nk = 0;
    for (const Lt of Ls) {
      if (!Lt || !Lt.flicker) continue;
      const key = Lt.x + ',' + Lt.y + ',' + Lt.r + ',' + Lt.i + ',' + (Lt.nolos ? 1 : 0);
      let hit = LMC.on ? LMC.m.get(key) : null;
      if (!hit && typeof losCells === 'function') {   // not in the engine cache: same falloff the engine bakes (k = (1-d/R)^2 * i), LOS checked
        const Rr = Lt.r, LW = MW * LR, LH = MH * LR, x0 = Math.max(0, Math.floor((Lt.x - Rr) * LR)), x1 = Math.min(LW - 1, Math.ceil((Lt.x + Rr) * LR)), y0 = Math.max(0, Math.floor((Lt.y - Rr) * LR)), y1 = Math.min(LH - 1, Math.ceil((Lt.y + Rr) * LR)); const ix = [], ik = [];
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) { const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, dd = Math.hypot(wx - Lt.x, wy - Lt.y); if (dd > Rr) continue; if (cellAt(wx, wy) < 0) continue; if (!Lt.nolos && !losCells(Lt.x, Lt.y, wx, wy)) continue; let kk = 1 - dd / Rr; ix.push(ly * LW + lx); ik.push(kk * kk * Lt.i); }
        hit = { ix: Int32Array.from(ix), ik: Float32Array.from(ik) }; cnt('flkOwn');
      }
      const lum = (Lt.c[0] + Lt.c[1] + Lt.c[2]) / 3;
      const k = nk++; FL.k.push({ L: Lt, ix: hit ? hit.ix : null, ik: hit ? hit.ik : null, lum, ph: hsh(Lt.x * 100, Lt.y * 100, 11) * 6.283, ph2: hsh(Lt.x * 37, Lt.y * 91, 5) * 6.283 }); L.lights.push(Lt);
      if (hit) for (let j = 0; j < hit.ix.length; j++) { const ii = hit.ix[j]; FL.ws[ii] += hit.ik[j] * lum; if (!seen[ii]) { seen[ii] = 1; FL.U[FL.nU++] = ii; } }
      const cx = Lt.x | 0, cy = Lt.y | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= MW || y >= MH) continue; const i = y * MW + x, dd = Math.hypot(Lt.x - x - 0.5, Lt.y - y - 0.5); if (map[i] < 0 || dd < bd[i]) { map[i] = k; bd[i] = dd; } }
    }
    if (FL.f.length < nk) FL.f = new Float32Array(nk + 8);
    M.n.flkLights = nk; M.n.flkTexels = FL.nU;
  }
  // one flame: mean ~0.82 like the game's, with a rare gutter and the global gust
  const flame = (t, a, b) => { const g = Math.pow(Math.max(0, Math.sin(t * 0.41 + a * 3.1)), 40) * 0.32 + Math.pow(Math.max(0, Math.sin(t * 0.23 + b * 2.3)), 60) * 0.25;
    return 0.85 + 0.065 * Math.sin(t * 6.9 + a) + 0.045 * Math.sin(t * 12.7 + b) + 0.028 * Math.sin(t * 23.3 + a * 2.1) - g - FL.gust * (0.12 + 0.08 * Math.sin(t * 17 + a)); };
  function flickTick(t) {
    if (!M.k.light || !LV || !FL.k.length || typeof FLK === 'undefined' || !FLK || FL.ws.length !== FLK.length) return;
    const K = FL.k, F = FL.f, num = FL.num, U = FL.U, nU = FL.nU, ws = FL.ws;
    for (let k = 0; k < K.length; k++) F[k] = flame(t, K[k].ph, K[k].ph2);
    for (let u = 0; u < nU; u++) num[U[u]] = 0;
    for (let k = 0; k < K.length; k++) { const q = K[k]; if (!q.ix) continue; const f = F[k] * q.lum, ix = q.ix, ik = q.ik; for (let j = 0; j < ix.length; j++) num[ix[j]] += ik[j] * f; }
    for (let u = 0; u < nU; u++) { const i = U[u], w = ws[i]; if (w > 1e-6) FLK[i] = FLK[i] * 0.3 + (num[i] / w) * 0.7; }
    cnt('flk');
  }

  // ---------- 2. PROPS ----------
  const SET = {
    1: { floor: ['candles', 'rubble', 'candles', 'bones'], web: 0.25, chain: 0.0, dens: 0.06 },
    2: { floor: ['bones', 'rubble', 'bonepile', 'candles'], web: 0.6, chain: 0.5, dens: 0.08 },
    3: { floor: ['bonepile', 'bones', 'gibbone', 'candles', 'rubble'], web: 0.3, chain: 0.6, dens: 0.09 },
    4: { floor: ['rubble', 'rubble', 'bones'], web: 0.1, chain: 0.0, dens: 0.05 },
    5: { floor: ['rubble', 'rubble', 'bones', 'candles'], web: 0.6, chain: 0.7, dens: 0.06 },
    6: { floor: ['bones', 'rubble', 'gibbone'], web: 0.2, chain: 0.7, dens: 0.07 },
    7: { floor: ['candles', 'bones', 'rubble', 'bonepile'], web: 0.5, chain: 0.2, dens: 0.07 },
    8: { floor: ['rubble', 'bones', 'gibbone'], web: 0.1, chain: 0.9, dens: 0.07 },
    9: { floor: ['rubble', 'rubble', 'candles', 'bones'], web: 0.5, chain: 0.2, dens: 0.08 },
    10: { floor: ['candles', 'bonepile', 'rubble'], web: 0.2, chain: 0.6, dens: 0.07 },
  };
  function buildProps(L) {
    PR.length = 0; const si = L.si, S = SET[si.n] || SET[1], seed = ((typeof RUN !== 'undefined' && RUN.seed) | 0) ^ (si.n * 7919) ^ (si.fl ? 0x5a5a : 0), B = L.mask;
    const open = i => i >= 0 && i < MW * MH && !SOLID[i];
    let nF = 0, nW = 0, nC = 0; const capF = 34, capW = 10, capC = 12;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const i = y * MW + x; if (!open(i) || B[i]) continue;
      const fz = FH[i], ch = CH[i]; const roof = ch < 50;
      // walls around
      const wN = !open(i - MW), wS = !open(i + MW), wW = !open(i - 1), wE = !open(i + 1), nw = (wN ? 1 : 0) + (wS ? 1 : 0) + (wW ? 1 : 0) + (wE ? 1 : 0);
      const flat = [i - 1, i + 1, i - MW, i + MW].every(j => !open(j) || Math.abs(FH[j] - fz) < 0.05);
      const h1 = hsh(seed, i, 1), h2 = hsh(seed, i, 2), h3 = hsh(seed, i, 3);
      if (nw >= 1 && flat && nF < capF && h1 < S.dens) {
        // hug the wall
        let ox = 0.5, oy = 0.5; if (wN) oy = 0.22; else if (wS) oy = 0.78; if (wW) ox = 0.22; else if (wE) ox = 0.78; ox += (h2 - 0.5) * 0.3 * (wN || wS ? 1 : 0); oy += (h3 - 0.5) * 0.3 * (wW || wE ? 1 : 0);
        const kind = S.floor[(h2 * S.floor.length) | 0]; const px = x + ox, py = y + oy;
        PR.push({ kind, x: px, y: py, z: fz, ph: h3 * 6.283, s: 0.85 + h1 / S.dens * 0.3 }); nF++;
      }
      if (roof && nw >= 2 && nW < capW && h2 < 0.3 * S.web && ch < 7) {
        // corner web: needs two walls meeting
        if ((wN || wS) && (wW || wE)) { const px = x + (wW ? 0.12 : 0.88), py = y + (wN ? 0.12 : 0.88); PR.push({ kind: 'web', x: px, y: py, z: fz + ch - 1.05, ph: h1 * 6.283, s: 0.9 + h3 * 0.3 }); nW++; }
      }
      const ar = LEVEL.arena; if (roof && nw === 0 && nC < capC && !(ar && x >= ar.x0 - 1 && x <= ar.x1 + 1 && y >= ar.y0 - 1 && y <= ar.y1 + 1) && h3 < 0.05 * S.chain && ch - 1.95 >= 0.55 && ch < 7) {
        const len = Math.min(ch - 1.95, 0.9 + h1 * 1.4); PR.push({ kind: 'chain', x: x + 0.3 + h2 * 0.4, y: y + 0.3 + h1 * 0.4, z: fz + ch - len, h: len, ph: h2 * 6.283, s: 1 }); nC++;
      }
    }
    let nb = 0; for (let i = 0; i < B.length; i++) nb += B[i]; M.n.maskPct = Math.round(nb / B.length * 100); M.n.props = PR.length; M.n.propF = nF; M.n.propW = nW; M.n.propC = nC;
  }
  function propSprites(S, cam, t, near) {
    const rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang), cdx = Math.cos(cam.ang), cdy = Math.sin(cam.ang);
    const lim = near * near;
    for (const p of PR) {
      const qx = p.x - cam.x, qy = p.y - cam.y; const d2 = qx * qx + qy * qy; if (d2 > lim) continue; const dep = qx * cdx + qy * cdy; if (dep < -0.3) continue;
      if (Math.abs(-qx * cdy + qy * cdx) > Math.max(0, dep) * 1.2 + 2) continue;
      switch (p.kind) {
        case 'bones': S.push({ tex: 'bonescatter', x: p.x, y: p.y, z: p.z, w: 0.62 * p.s, h: 0.25 * p.s, flip: p.ph > 3 }); break;
        case 'bonepile': S.push({ tex: 'bonepile', x: p.x, y: p.y, z: p.z, w: 0.5 * p.s, h: 0.24 * p.s, flip: p.ph > 3 }); break;
        case 'gibbone': S.push({ tex: 'gibbone', x: p.x, y: p.y, z: p.z, w: 0.26, h: 0.14, rot: p.ph }); S.push({ tex: 'gibbone', x: p.x + 0.15, y: p.y - 0.1, z: p.z, w: 0.22, h: 0.12, rot: p.ph * 2 }); break;
        case 'rubble': for (let k = 0; k < 3; k++) { const a = p.ph + k * 2.1, r = 0.12 + k * 0.06; S.push({ tex: 'gibstone', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z: p.z, w: 0.16 + 0.05 * k, h: 0.13 + 0.04 * k, flip: k === 1 }); } break;
        case 'candles': {
          for (let k = 0; k < 3; k++) { const a = p.ph + k * 2.3, r = k ? 0.1 : 0; const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, hh = 0.15 - k * 0.03;
            S.push({ tex: 'p_excandle', x, y, z: p.z, w: 0.07, h: hh });
            const f = flame(t * 1.3, p.ph + k, p.ph * 2 + k); const fr = ((t * 9 + k * 1.3 + p.ph) | 0) % 4; const lean = FL.gust * 0.5 * Math.sin(FL.gustDir);
            S.push({ tex: 'flame' + fr, x, y, z: p.z + hh - 0.01, w: 0.045 * f, h: 0.075 * (0.8 + 0.4 * f), lit: false, glow: 0.4, rim: 0, skew: lean });
          }
          const f0 = flame(t * 1.3, p.ph, p.ph * 2);
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z + 0.02, w: 0.55 * f0, h: 0.45 * f0, add: true, alpha: 0.28 * f0, lit: false, tint: [255, 160, 60, 1] });
          S.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.05, w: 0.9, h: 0.13, add: true, alpha: 0.12 * f0, lit: false, tint: [255, 140, 50, 1] });
          break; }
        case 'web': { const sw = Math.sin(t * 0.8 + p.ph) * 0.03 + FL.gust * 0.06 * Math.sin(t * 5 + p.ph); S.push({ tex: 'web', x: p.x, y: p.y, z: p.z, w: 0.95 * p.s, h: 0.95 * p.s, alpha: 0.42, rim: 0, wave: 0.02 + Math.abs(sw), waveF: 3, waveP: t * 1.3 + p.ph, flip: p.ph > 3 }); break; }
        case 'chain': {
          // pendulum: bottom swings, top stays pinned (skew pulls the top back)
          const sw = Math.sin(t * (1.25 / Math.sqrt(p.h)) + p.ph) * 0.07 * p.h + FL.gust * 0.12 * p.h * Math.sin(t * 2 + p.ph);
          const ox = Math.cos(p.ph) * sw, oy = Math.sin(p.ph) * sw; const lat = ox * rx + oy * ry; const w = 0.09;
          S.push({ tex: 'ex_chain', x: p.x + ox, y: p.y + oy, z: p.z, w, h: p.h, skew: -lat / w, snap: false, rim: 0.6 }); break; }
      }
    }
  }

  // ---------- 3/4. own particles (fx + atmos) ----------
  const PT = []; const PCAP = () => { const g = gov(); return g >= 3 ? 40 : g >= 2 ? 80 : 150; };
  const addPt = p => { if (PT.length >= PCAP()) return null; p.t = 0; PT.push(p); return p; };
  function stepPts(dt) {
    for (let k = PT.length - 1; k >= 0; k--) { const p = PT[k]; p.t += dt; if (p.t >= p.life) { if (p.end) try { p.end(p); } catch (e) { } PT.splice(k, 1); continue; }
      if (p.grav) p.vz -= p.grav * dt; if (p.drag) { const f = Math.pow(p.drag, dt); p.vx *= f; p.vy *= f; p.vz *= f; }
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.z += (p.vz || 0) * dt;
      if (p.floor) { const fz = floorAt(p.x, p.y); if (p.z <= fz && fz < 50) { p.z = fz; if (p.land) { const f = p.land; p.land = null; try { f(p); } catch (e) { } } if (p.die) p.t = p.life; else { p.vz = 0; p.vx *= 0.3; p.vy *= 0.3; } } }
    }
  }
  function ptSprites(S, cam) {
    const cdx = Math.cos(cam.ang), cdy = Math.sin(cam.ang);
    for (const p of PT) {
      const qx = p.x - cam.x, qy = p.y - cam.y, dep = qx * cdx + qy * cdy; if (dep < 0.2) continue;
      const k = p.t / p.life, a = (p.fade ? (k < 0.15 ? k / 0.15 : 1 - Math.pow(k, 1.6)) : 1 - k);
      const sz = p.sz * (p.grow ? 1 + p.grow * k : 1), al = p.a * a * (p.tw ? 0.5 + 0.5 * Math.sin(p.t * p.tw + p.ph) : 1); if (al < 0.02) continue;
      const s = { tex: p.tex || 'glow_w', x: p.x, y: p.y, z: p.z - sz * (p.flat ? 0.12 : 0.5), w: sz * (p.wk || 1), h: sz * (p.flat ? 0.24 : (p.hk || 1)), add: p.add !== false, alpha: al, lit: !!p.lit, tint: p.c ? [p.c[0], p.c[1], p.c[2], 1] : null, rim: 0 };
      if (p.add === false) s.glow = p.glow || 0;
      S.push(s);
    }
  }

  // ---------- 3. FX ----------
  const ET = new WeakMap(); let projPrev = new Map();
  const matCol = e => { const m = e.d && e.d.mat; return m === 'bone' ? [235, 225, 195] : m === 'ecto' ? [90, 255, 180] : m === 'stone' ? [170, 165, 160] : m === 'fire' ? [255, 140, 40] : m === 'metal' || m === 'armor' ? [230, 230, 245] : m === 'shadow' || m === 'void' ? [170, 90, 255] : [220, 20, 30]; };
  function fxTick(cam, t, dt) {
    if (!M.k.fx) return;
    for (const e of G.enemies) {
      if (!e || !e.d) continue; let s = ET.get(e); if (!s) { s = { alive: e.alive && !e.dead, hurt: e.hurtT || 0, dust: false, flare: false }; ET.set(e, s); continue; }
      const cx = e.x, cy = e.y, ez = e.z || 0, eh = e.h || 1.2, big = !!e.d.boss;
      if ((e.hurtT || 0) > s.hurt + 0.02 && e.alive && !e.dead) {   // fresh hit
        const ax = cam.x - cx, ay = cam.y - cy, l = Math.hypot(ax, ay) || 1, hz = ez + eh * (0.45 + 0.2 * hsh(t * 100, 1, 2));
        addPt({ tex: 'fg1_star', x: cx + ax / l * 0.25, y: cy + ay / l * 0.25, z: hz, sz: big ? 0.6 : 0.42, grow: 0.6, life: 0.14, a: 0.95, c: [255, 240, 200] });
        addPt({ x: cx + ax / l * 0.2, y: cy + ay / l * 0.2, z: hz, sz: big ? 1.0 : 0.6, grow: 0.8, life: 0.12, a: 0.45, c: matCol(e) });
        for (let k = 0; k < 4; k++) { const a = R() * 6.283; addPt({ tex: 'fg1_dot', x: cx + ax / l * 0.2, y: cy + ay / l * 0.2, z: hz, vx: Math.cos(a) * 1.6 + ax / l * 0.8, vy: Math.sin(a) * 1.6 + ay / l * 0.8, vz: 0.6 + R() * 1.4, grav: 6, drag: 0.2, floor: true, die: true, sz: 0.04, life: 0.5, a: 0.9, c: matCol(e), add: e.d.mat === 'ecto' }); }
        cnt('fx_hit');
      }
      s.hurt = e.hurtT || 0;
      if (s.alive && (e.dead || !e.alive)) {   // death burst
        const c = matCol(e), n = big ? 22 : 10, hz = ez + eh * 0.5;
        addPt({ x: cx, y: cy, z: hz, sz: big ? 2.4 : 1.0, grow: 1.4, life: big ? 0.5 : 0.28, a: 0.55, c });
        addPt({ tex: 'fg1_ring', x: cx, y: cy, z: (floorAt(cx, cy) < 50 ? floorAt(cx, cy) : ez) + 0.03, sz: big ? 1.4 : 0.7, grow: 2.2, life: 0.45, a: 0.5, c, flat: false, wk: 1, hk: 0.3 });
        for (let k = 0; k < n; k++) { const a = R() * 6.283, sp = 0.8 + R() * 2.2; addPt({ tex: 'fg1_dot', x: cx, y: cy, z: hz, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 0.5 + R() * 2.2, grav: e.d.mat === 'ecto' ? -0.6 : 5.5, drag: 0.3, floor: e.d.mat !== 'ecto', die: true, sz: 0.035 + R() * 0.03, life: 0.6 + R() * 0.5, a: 0.9, c, add: e.d.mat === 'ecto' || e.d.mat === 'fire' }); }
        if (big || e.d.mat === 'ecto' || /ghost|wraith|wisp|shade|lich|soul|phyl/.test(e.type)) for (let k = 0; k < (big ? 6 : 2); k++) addPt({ x: cx + (R() - 0.5) * 0.4, y: cy + (R() - 0.5) * 0.4, z: hz, vz: 0.5 + R() * 0.5, drag: 0.6, sz: big ? 0.5 : 0.3, life: 1.6 + R(), a: 0.4, c: [200, 230, 255], fade: true, tw: 9, ph: k });
        s.alive = false; s.dt0 = t; cnt('fx_death');
      }
      if (!s.alive && !s.dust && e.dead && !e.d.fly && t - (s.dt0 || t) > (big ? 0.9 : 0.5)) {   // body hits the floor
        s.dust = true; const fz = floorAt(cx, cy); if (fz < 50) for (let k = 0; k < (big ? 10 : 5); k++) { const a = R() * 6.283; addPt({ x: cx + Math.cos(a) * 0.2, y: cy + Math.sin(a) * 0.2, z: fz + 0.08, vx: Math.cos(a) * (0.5 + R() * 0.6), vy: Math.sin(a) * (0.5 + R() * 0.6), vz: 0.1, drag: 0.15, sz: big ? 0.6 : 0.35, grow: 1.2, life: 0.8 + R() * 0.4, a: 0.22, c: [130, 120, 110], add: false, lit: true, fade: true }); }
      }
      if (e.alive && !e.dead && (e.state === 'cast' || (e.state === 'windup' && e.d.ranged)) && R() < dt * 14) {   // casters: motes spiral in
        const a = t * 5 + R() * 6.283, r = 0.35 + R() * 0.25, hz = ez + eh * 0.6, c = e.d.boss && e.phase2 ? [190, 80, 255] : e.d.mat === 'ecto' ? [90, 255, 180] : [255, 150, 60];
        addPt({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, z: hz + (R() - 0.5) * 0.4, vx: -Math.cos(a) * r * 2.4, vy: -Math.sin(a) * r * 2.4, vz: 0.1, sz: 0.07, life: 0.4, a: 0.8, c });
      }
    }
    // pickups taken
    for (const p of G.pickups) { if (!p || p._fg1) continue; if (p.taken) { p._fg1 = 1; const D = (typeof PICK !== 'undefined' && PICK[p.type]) || {}; const c = D.gc || [255, 220, 120];
      addPt({ tex: 'fg1_ring', x: p.x, y: p.y, z: (p.z || 0) + 0.1, sz: 0.4, grow: 2, life: 0.4, a: 0.6, c, hk: 0.3 });
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; addPt({ tex: 'fg1_star', x: p.x, y: p.y, z: (p.z || 0) + 0.3, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.9, vz: 0.8 + R() * 0.6, drag: 0.1, sz: 0.12, life: 0.55, a: 0.9, c }); }
      cnt('fx_pick'); } }
    // projectiles: remember positions, pop where they end
    const cur = new Map(); for (const p of G.projectiles) if (p) cur.set(p, [p.x, p.y, p.z, p.type]);
    for (const [p, v] of projPrev) if (!cur.has(p)) { const c = v[3] === 'fireball' ? [255, 140, 40] : v[3] === 'bloodwave' ? [230, 20, 40] : [255, 200, 120]; addPt({ x: v[0], y: v[1], z: v[2], sz: 0.5, grow: 1.2, life: 0.18, a: 0.6, c }); for (let k = 0; k < 4; k++) { const a = R() * 6.283; addPt({ tex: 'fg1_dot', x: v[0], y: v[1], z: v[2], vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, vz: R() * 1.5, grav: 4, sz: 0.035, life: 0.35, a: 0.9, c }); } cnt('fx_pop'); }
    projPrev = cur;
  }
  function projHalos(S, t) {
    if (!M.k.fx) return;
    for (const p of G.projectiles) { if (!p) continue; const c = p.type === 'fireball' ? [255, 120, 30] : p.type === 'bloodwave' ? [255, 20, 40] : (p.col && p.col.length >= 3 ? p.col : [255, 190, 110]); const pu = 0.85 + 0.15 * Math.sin(t * 22 + (p.x * 7 | 0));
      S.push({ tex: 'glow_w', x: p.x, y: p.y, z: (p.z || 0) - 0.3 * pu, w: 0.6 * pu, h: 0.6 * pu, add: true, alpha: 0.22, lit: false, tint: [c[0], c[1], c[2], 1], dep2: 0.01 }); }
  }

  // ---------- 1b. LIGHT sprites: synced flames, floor pools, glints ----------
  function lightSprites(S, cam, t, nS0) {
    if (!M.k.light || !FL.map) return;
    // sync the game's flames + glows to the light they belong to; gusts lean them
    const lean = FL.gust * Math.sin(FL.gustDir) * 0.6;
    for (let k = nS0.from; k < nS0.to; k++) { const s = S[k]; if (!s || typeof s.tex !== 'string') continue;
      const fl = s.tex.charCodeAt(0) === 102 && (s.tex.startsWith('flame') ) || s.tex.startsWith('gflame'); const gl = s.tex === 'glow_w' && s.add && s.lit === false;
      if (!fl && !gl) continue; const cx = s.x | 0, cy = s.y | 0; if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) continue; const li = FL.map[cy * MW + cx]; if (li < 0) continue;
      const r = FL.f[li] / 0.84; if (fl) { s.h *= 0.8 + 0.2 * r; s.w *= 0.9 + 0.1 * r; s.skew = (s.skew || 0) + lean + 0.04 * Math.sin(t * 9 + li); } else if (s.alpha != null) s.alpha *= 0.7 + 0.3 * r;
    }
    // warm floor pools
    const acc = ACC[LV.si.n] || ACC[1], lim = 12 * 12, cdx = Math.cos(cam.ang), cdy = Math.sin(cam.ang); let np = 0; const cap = gov() >= 2 ? 6 : 14;
    for (let k = 0; k < FL.k.length && np < cap; k++) { const Lt = FL.k[k].L; const qx = Lt.x - cam.x, qy = Lt.y - cam.y; if (qx * qx + qy * qy > lim) continue; const dep = qx * cdx + qy * cdy; if (dep < 0.3) continue;
      if (Math.abs(-qx * cdy + qy * cdx) > dep * 1.1 + 1.5) continue;
      const ci = cellAt(Lt.x, Lt.y); if (ci < 0 || SOLID[ci]) continue; const fz = FH[ci]; if (fz > 50) continue;
      const f = FL.f[k] / 0.84, w = Math.min(2.4, Lt.r * 0.5) * (0.95 + 0.05 * f), c = Lt.c;
      S.push({ tex: 'glow_w', x: Lt.x, y: Lt.y, z: fz - w * 0.1, w, h: w * 0.2, add: true, alpha: 0.11 * Math.min(1.3, Lt.i) * f, lit: false, tint: [Math.min(255, c[0] * 200 * 0.8 + acc[0] * 0.2), Math.min(255, c[1] * 200 * 0.8 + acc[1] * 0.2), Math.min(255, c[2] * 200 * 0.8 + acc[2] * 0.2), 1] }); np++; }
    M.n.pools = np;
    // glints on pickups + brass
    for (const p of G.pickups) { if (!p || p.taken) continue; const qx = p.x - cam.x, qy = p.y - cam.y; if (qx * qx + qy * qy > 100) continue; const ph = hsh(p.x * 10, p.y * 10, 4) * 6.283, tw = Math.pow(Math.max(0, Math.sin(t * 1.7 + ph)), 18); if (tw < 0.05) continue;
      S.push({ tex: 'fg1_star', x: p.x, y: p.y, z: (p.z || 0) + 0.16 + Math.sin(p.t * 3) * 0.06, w: 0.32 * tw + 0.05, h: 0.32 * tw + 0.05, add: true, alpha: 0.9 * tw, lit: false, tint: [255, 250, 225, 1], dep2: -0.01 }); }
    for (const pr of LEVEL.props) { if (pr.type !== 'candelabra') continue; const qx = pr.x - cam.x, qy = pr.y - cam.y; if (qx * qx + qy * qy > 64) continue; const ph = hsh(pr.x * 10, pr.y * 10, 9) * 6.283, tw = Math.pow(Math.max(0, Math.sin(t * 0.9 + ph)), 30); if (tw < 0.05) continue;
      S.push({ tex: 'fg1_star', x: pr.x, y: pr.y, z: 0.45, w: 0.2 * tw, h: 0.2 * tw, add: true, alpha: 0.7 * tw, lit: false, tint: [255, 230, 170, 1], dep2: -0.01 }); }
  }

  // ---------- 4. ATMOS ----------
  const AT = {
    1: { mote: [255, 205, 140], moteR: 3, smoke: 0.15 },
    2: { mote: [150, 200, 150], moteR: 2, drip: 2.2, spore: 1.2, fog: [70, 110, 80] },
    3: { mote: [220, 190, 170], moteR: 2, dust: 1.5, fog: [110, 40, 40], drip: 0.8 },
    4: { mote: [170, 190, 255], moteR: 1.2, fly: 1.6, fog: [70, 85, 120] },
    5: { mote: [230, 210, 170], moteR: 2.5, dust: 2.2 },
    6: { mote: [255, 190, 120], moteR: 2.5, ember: 0.8, sand: 1 },
    7: { mote: [130, 255, 170], moteR: 1.5, wisp: 0.4, fog: [50, 110, 70], fly: 0.6 },
    8: { mote: [255, 150, 80], moteR: 1, ember: 3.5, ash: 1.8 },
    9: { mote: [190, 180, 255], moteR: 1.5, rain: 26, drip: 1.6, fog: [70, 70, 110] },
    10: { mote: [200, 140, 255], moteR: 2.5, void: 2, fog: [70, 40, 100] },
  };
  const sky = (x, y) => { const i = cellAt(x, y); return i >= 0 && !SOLID[i] && CH[i] > 50; };
  const openAt = (x, y) => { const i = cellAt(x, y); return i >= 0 && !SOLID[i] && FH[i] < 50; };
  function atmosTick(dt, t) {
    if (!M.k.atmos || !LV) return; const si = LV.si; const A = Object.assign({}, AT[si.n] || AT[1]); if (si.under) { A.drip = Math.max(A.drip || 0, 1.6); A.rain = 0; A.fly = 0; A.fog = A.fog || [70, 80, 90]; }
    const g = gov(), K = g >= 3 ? 0.3 : g >= 2 ? 0.6 : 1, px = P.x, py = P.y, pz = P.z || 0;
    const rp = (r0, r1) => { const a = R() * 6.283, r = r0 + R() * (r1 - r0); return [px + Math.cos(a) * r, py + Math.sin(a) * r]; };
    // motes hanging in the light
    if (R() < dt * A.moteR * 1.5 * K) { const [x, y] = rp(0.8, 4); if (openAt(x, y)) { const fz = floorAt(x, y); addPt({ tex: 'fg1_dot', x, y, z: fz + 0.4 + R() * 1.8, vx: (R() - 0.5) * 0.1, vy: (R() - 0.5) * 0.1, vz: (R() - 0.5) * 0.05, sz: 0.03, life: 3 + R() * 2, a: 0.45, c: A.mote, fade: true, tw: 3, ph: R() * 6 }); } }
    if (A.drip && R() < dt * A.drip * K) { const [x, y] = rp(1.2, 5); const ci = cellAt(x, y); if (ci >= 0 && !SOLID[ci] && CH[ci] < 50 && FH[ci] < 50) { const fz = FH[ci];
      addPt({ tex: 'fg1_drop', x, y, z: fz + Math.min(CH[ci], 4.5) - 0.1, vz: -0.3, grav: 9, floor: true, die: true, sz: 0.05, hk: 2.5, wk: 0.5, life: 2, a: 0.7, c: [140, 170, 210], add: false, lit: true, glow: 0.2,
        land: q => { addPt({ tex: 'fg1_ring', x: q.x, y: q.y, z: fz + 0.02, sz: 0.12, grow: 2.4, life: 0.5, a: 0.4, c: FT[ci] === 6 ? [200, 40, 50] : [150, 180, 220], hk: 0.3 }); for (let k = 0; k < 3; k++) { const a = R() * 6.283; addPt({ tex: 'fg1_dot', x: q.x, y: q.y, z: fz + 0.02, vx: Math.cos(a) * 0.5, vy: Math.sin(a) * 0.5, vz: 0.8 + R() * 0.5, grav: 7, sz: 0.02, life: 0.3, a: 0.6, c: [170, 200, 235] }); } } }); } }
    if (A.spore && R() < dt * A.spore * K) { const [x, y] = rp(1, 4.5); if (openAt(x, y)) addPt({ x, y, z: floorAt(x, y) + 0.3 + R() * 1.2, vx: (R() - 0.5) * 0.15, vy: (R() - 0.5) * 0.15, vz: 0.05, sz: 0.05, life: 4, a: 0.35, c: [130, 230, 120], fade: true, tw: 2, ph: R() * 6 }); }
    if (A.dust && R() < dt * A.dust * K) { const [x, y] = rp(0.8, 4); const ci = cellAt(x, y); if (ci >= 0 && !SOLID[ci] && CH[ci] < 50) addPt({ tex: 'fg1_flake', x, y, z: FH[ci] + Math.min(CH[ci], 4) - 0.2, vz: -0.25, vx: (R() - 0.5) * 0.08, sz: 0.018, life: 6, a: 0.5, c: A.mote, add: false, lit: true, glow: 0.2, floor: true, die: true, fade: true }); }
    if (A.fly && R() < dt * A.fly * K) { const [x, y] = rp(2, 7); if (openAt(x, y)) addPt({ x, y, z: floorAt(x, y) + 0.4 + R() * 1.0, vx: (R() - 0.5) * 0.4, vy: (R() - 0.5) * 0.4, vz: (R() - 0.5) * 0.1, drag: 0.9, sz: 0.06, life: 5, a: 0.85, c: si.n === 7 ? [140, 255, 120] : [220, 255, 140], fade: true, tw: 5, ph: R() * 6 }); }
    if (A.ember && R() < dt * A.ember * K) { const [x, y] = rp(1, 5); if (openAt(x, y)) addPt({ tex: 'fg1_dot', x, y, z: floorAt(x, y) + R() * 0.6, vx: (R() - 0.5) * 0.3, vy: (R() - 0.5) * 0.3, vz: 0.5 + R() * 0.5, sz: 0.04, life: 2.5 + R() * 1.5, a: 0.95, c: [255, 140 + (R() * 70 | 0), 50], fade: true, tw: 11, ph: R() * 6 }); }
    if (A.ash && R() < dt * A.ash * K) { const [x, y] = rp(0.8, 4); if (openAt(x, y)) addPt({ tex: 'fg1_flake', x, y, z: pz + 2.4, vz: -0.3, vx: 0.12 + (R() - 0.5) * 0.1, vy: (R() - 0.5) * 0.1, sz: 0.022, life: 6, a: 0.55, c: [90, 85, 85], add: false, lit: true, floor: true, die: true, fade: true }); }
    if (A.sand && R() < dt * A.sand * K) { const [x, y] = rp(1, 4); if (openAt(x, y)) addPt({ tex: 'fg1_dot', x, y, z: floorAt(x, y) + 0.1 + R() * 0.5, vx: 0.4 + R() * 0.3, vy: (R() - 0.5) * 0.2, vz: 0.02, sz: 0.018, life: 2.5, a: 0.4, c: [210, 170, 120], add: false, lit: true, fade: true }); }
    if (A.void && R() < dt * A.void * K) { const [x, y] = rp(1, 4.5); if (openAt(x, y)) addPt({ x, y, z: floorAt(x, y) + R() * 0.5, vz: 0.25 + R() * 0.2, vx: (R() - 0.5) * 0.06, sz: 0.06, life: 4, a: 0.5, c: [190, 120, 255], fade: true, tw: 4, ph: R() * 6 }); }
    if (A.wisp && R() < dt * A.wisp * K * 0.3) { const [x, y] = rp(4, 8); if (openAt(x, y)) { const a = R() * 6.283; addPt({ x, y, z: floorAt(x, y) + 0.8 + R() * 0.6, vx: Math.cos(a) * 0.5, vy: Math.sin(a) * 0.5, vz: 0, sz: 0.22, life: 6, a: 0.55, c: [110, 255, 160], fade: true, tw: 7, ph: R() * 6 }); } }
    if (A.rain) { const n = A.rain * dt * K; for (let k = 0; k < n + (R() < n % 1 ? 1 : 0); k++) { const [x, y] = rp(0.6, 6); if (!sky(x, y)) continue; const fz = FH[cellAt(x, y)];
      addPt({ tex: 'fg1_drop', x, y, z: pz + 3.2, vz: -11, vx: 0.8, floor: true, die: true, sz: 0.09, hk: 2.5, wk: 0.25, life: 1.0, a: 0.4, c: [170, 180, 230], add: false, lit: true, glow: 0.2,
        land: q => { if (R() < 0.5) addPt({ tex: 'fg1_ring', x: q.x, y: q.y, z: fz + 0.02, sz: 0.1, grow: 2, life: 0.3, a: 0.35, c: [160, 175, 225], hk: 0.3 }); } }); } }
    if (A.smoke && R() < dt * A.smoke * K) { // incense curling off a nearby candelabra
      let best = null, bd = 49; for (const pr of LEVEL.props) { if (pr.type !== 'candelabra') continue; const d = (pr.x - px) ** 2 + (pr.y - py) ** 2; if (d < bd) { bd = d; best = pr; } }
      if (best) addPt({ x: best.x, y: best.y, z: 0.95, vz: 0.3, vx: (R() - 0.5) * 0.1, drag: 0.7, sz: 0.18, grow: 2, life: 3, a: 0.12, c: [180, 170, 160], add: false, lit: true, fade: true }); }
    // ambient events
    const ev = LV.ev; if (t > ev.next && !ev.k) { const sk = sky(px, py); const opts = ['gust', 'gust', sk ? 'gust' : 'dust', A.ember ? 'embers' : 'dust', A.wisp || A.fly ? 'wisp' : 'dust']; ev.k = opts[(R() * opts.length) | 0]; ev.t0 = t; FL.gustDir = R() * 6.283; cnt('ev_' + ev.k);
      if (ev.k === 'dust') { const [x, y] = rp(1.5, 3.5); const ci = cellAt(x, y); if (ci >= 0 && !SOLID[ci] && CH[ci] < 50) for (let k = 0; k < 26; k++) addPt({ tex: 'fg1_flake', x: x + (R() - 0.5) * 0.7, y: y + (R() - 0.5) * 0.7, z: FH[ci] + Math.min(CH[ci], 4) - R() * 0.3, vz: -0.6 - R() * 0.8, sz: 0.025, life: 3, a: 0.7, c: [170, 160, 145], add: false, lit: true, floor: true, die: true, fade: true }); }
      if (ev.k === 'embers') for (let k = 0; k < 14; k++) { const [x, y] = rp(0.8, 3); if (openAt(x, y)) addPt({ tex: 'fg1_dot', x, y, z: floorAt(x, y) + 0.2, vx: (R() - 0.5) * 0.6, vy: (R() - 0.5) * 0.6, vz: 0.8 + R() * 0.8, sz: 0.035, life: 2.5, a: 1, c: [255, 160, 60], fade: true, tw: 13, ph: k }); }
      if (ev.k === 'wisp') { const [x, y] = rp(3, 6); if (openAt(x, y)) { const a = Math.atan2(py - y, px - x) + 1.2; addPt({ x, y, z: floorAt(x, y) + 1, vx: Math.cos(a) * 1.1, vy: Math.sin(a) * 1.1, sz: 0.3, life: 5, a: 0.6, c: si.n === 7 ? [120, 255, 170] : [170, 200, 255], fade: true, tw: 6, ph: 1 }); } }
    }
    if (ev.k) { const e = t - ev.t0; FL.gust = ev.k === 'gust' ? Math.max(0, Math.sin(Math.min(1, e / 1.6) * Math.PI)) : 0; if (e > 1.8) { ev.k = null; FL.gust = 0; ev.next = t + 18 + R() * 22; } }
  }
  // low fog wisps (drawn by the engine's own wisp painter: dithered, depth tested)
  function fogDraw(cam) {
    if (!M.k.atmos || !LV || gov() >= 2 || typeof drawWisp !== 'function') return; const si = LV.si; const A = AT[si.n] || AT[1]; const c = A.fog || (si.under ? [70, 80, 90] : null); if (!c) return;
    const t = G.t, gx = Math.floor(cam.x / 3), gy = Math.floor(cam.y / 3); let n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const cx = gx + dx, cy = gy + dy, h = hsh(cx, cy, 77 + si.n); if (h > 0.45) continue;
      const x = cx * 3 + 1.5 + Math.sin(t * 0.07 + h * 40) * 1.2 + FL.gust * Math.cos(FL.gustDir) * 0.8, y = cy * 3 + 1.5 + Math.cos(t * 0.05 + h * 30) * 1.2 + FL.gust * Math.sin(FL.gustDir) * 0.8;
      if (!openAt(x, y)) continue; const fz = floorAt(x, y); const br = 0.8 + 0.2 * Math.sin(t * 0.3 + h * 9);
      drawWisp(cam, x, y, fz + 0.22, 1.5 * br, 0.28, c[0], c[1], c[2], 0.09); if (++n >= 5) return; }
  }

  // ---------- 5. ANIM ----------
  const FAM = [
    [/hound|wolf|cerber|werewolf|kennel|leaper|ghoul/, { br: 8.5, ba: 0.022, pant: 1 }],
    [/knight|guard|bastion|oathbound|champion|gladiator|baron|ferrum|captain|forgefather|colossus|minotaur|thrall|butcher|lanista|assembler/, { br: 1.4, ba: 0.016, heavy: 1 }],
    [/witch|lich|acolyte|cantor|abbess|abbot|soulwright|maiden|horologist|phyl|sexton|herald|boghag|matriarch|osssaint|debtreaper|penitent|vigil|penance/, { br: 1.9, ba: 0.014, robe: 1 }],
    [/ghost|wraith|wisp|shade|wight|drowned|soul/, { br: 1.2, ba: 0.02, spirit: 1 }],
    [/spider|brood|leech|stalker/, { br: 4, ba: 0.01, twitch: 1 }],
    [/bat|gargoyle|murder|imp|stormwing|spire|roofer/, { br: 3, ba: 0.012 }],
  ];
  const famOf = new Map(); const fam = ty => { let f = famOf.get(ty); if (!f) { f = { br: 2.2, ba: 0.013 }; for (const [re, v] of FAM) if (re.test(ty)) { f = v; break; } famOf.set(ty, f); } return f; };
  const AN = new WeakMap();
  function anim(e, v) {
    if (!v || !e || !e.d || e.hidden) return v; const d = e.d, t = G.t, f = fam(e.type || '');
    let a = AN.get(e); if (!a) { a = { ph: hsh((e.x * 977) | 0, (e.y * 613) | 0, (e.type || '').length) * 6.283 }; AN.set(e, a); }
    const ph = a.ph, boss = !!d.boss, alive = e.alive && !e.dead, st = e.st || 0, s = e.state;
    cnt('anim');
    if (!alive) return v;
    const calm = s !== 'windup' && s !== 'strike' && s !== 'down' && s !== 'plunge' && !(e.stagger > 0);
    // breathing with volume kept
    if (calm) { const br = f.br * (boss ? 0.75 : 1), amp = f.ba * (boss ? 1.3 : 1) * (s === 'chase' ? 0.6 : 1); const b = Math.sin(t * br + ph) + (f.pant ? 0.35 * Math.sin(t * br * 2 + ph) : 0);
      v.h *= 1 + amp * b; v.w *= 1 - amp * 0.5 * b; if (f.pant) v.z += 0.004 * b * v.h; }
    // idle weight shift / robes / spirits / twitch
    if (s === 'idle' || s === 'intro') v.skew = (v.skew || 0) + Math.sin(t * 0.8 + ph) * (f.heavy ? 0.015 : 0.03);
    if (f.robe && calm) { v.wave = (v.wave || 0) + 0.016; v.waveF = v.waveF || 5; v.waveP = (v.waveP || 0) + t * 1.6 + ph; }
    if (f.spirit) { v.z += Math.sin(t * 1.3 + ph) * 0.05; v.alpha = (v.alpha == null ? 1 : v.alpha) * (0.92 + 0.08 * Math.sin(t * 3.1 + ph)); }
    if (f.twitch && calm) { const tw = Math.pow(Math.max(0, Math.sin(t * 2.3 + ph * 3)), 30); v.skew = (v.skew || 0) + tw * 0.08 * Math.sin(t * 40); }
    // flyers: hover bob + bank into lateral motion
    if (d.fly) { v.z += Math.sin(t * 2.1 + ph) * 0.05 * Math.min(1.5, v.h); const vx = e.x - (a.px == null ? e.x : a.px), vy = e.y - (a.py == null ? e.y : a.py); const c0 = typeof P !== 'undefined' ? Math.atan2(e.y - P.y, e.x - P.x) : 0; const lat = -vx * Math.sin(c0) + vy * Math.cos(c0); a.bank = (a.bank || 0) * 0.85 + cl(lat * 6, -0.2, 0.2) * 0.15; v.skew = (v.skew || 0) + a.bank; }
    a.px = e.x; a.py = e.y;
    // chase: lean into the run
    if (s === 'chase' && !d.fly) v.lean = (v.lean || 0) + (f.heavy ? 0.03 : 0.06);
    // anticipation: a short dip before the wind-up stretch
    if (s === 'windup' && st < 0.12) { const k = Math.sin(st / 0.12 * Math.PI); v.h *= 1 - 0.07 * k; v.w *= 1 + 0.04 * k; v.z -= 0.01 * k; }
    // strike snap
    if (s === 'strike' && st < 0.08) { const k = 1 - st / 0.08; v.w *= 1 + 0.07 * k; v.h *= 1 - 0.03 * k; }
    // recover: damped overshoot (follow-through)
    if (s === 'recover') { const k = Math.exp(-6 * st) * Math.sin(st * 18); v.skew = (v.skew || 0) + (e.side || 1) * 0.07 * k; v.h *= 1 + 0.025 * k; }
    // hit: knocked back a little away from you + a short shake
    if ((e.hurtT || 0) > 0 && typeof P !== 'undefined') { const k = cl(e.hurtT / (e.hurtMax || 0.3), 0, 1), dx = e.x - P.x, dy = e.y - P.y, l = Math.hypot(dx, dy) || 1, kb = (boss ? 0.035 : 0.09) * (e.hurtBig ? 1.4 : 1) * Math.sin(k * Math.PI * 0.5);
      v.x += dx / l * kb; v.y += dy / l * kb; const sh = 0.02 * k * Math.sin(t * 95 + ph); v.x += -dy / l * sh; v.y += dx / l * sh; }
    // low hp: an uneven limp
    const mh = e.maxhp || e.mhp || e.hpMax || d.hp; if (mh && e.hp > 0 && e.hp / mh < 0.3 && !boss && !d.fly && s === 'chase') { v.skew = (v.skew || 0) + Math.max(0, Math.sin((e.walk || 0) * 0.5)) * 0.06; v.z -= Math.max(0, Math.sin(e.walk || 0)) * 0.01 * v.h; }
    // boss phase-2: heavier breath, a heat shimmer edge
    if (boss && e.phase2 && calm) { v.wave = (v.wave || 0) + 0.012; v.waveF = v.waveF || 6; v.waveP = (v.waveP || 0) + t * 5; }
    return v;
  }

  // ---------- 6. WINDOWS (location logic) ----------
  function winHook() {
    if (typeof M34V === 'undefined') return false;
    const d0 = Object.getOwnPropertyDescriptor(M34V, 'w'); if (!d0 || !d0.get) return false;
    const GS = new WeakMap(); const glassy = t => { if (!t || !t.d) return false; let r = GS.get(t); if (r != null) return r; let n = 0, br = 0; const D = t.d; for (let k = 0; k < D.length; k++) { const p = D[k]; if ((p >>> 24) !== 250) continue; n++; const R0 = p & 255, G0 = (p >> 8) & 255, B0 = (p >> 16) & 255; if ((B0 > R0 + 30 && B0 > G0) || (R0 > G0 + 60 && R0 > B0 + 30 && G0 < 120)) br++; } r = n >= 280 && br / n > 0.35; GS.set(t, r); return r; };
    let rev = null, revN = 0;
    const syncRev = () => { const tx = Engine.tex, ks = Object.keys(tx); if (!rev || revN !== ks.length) { rev = new Map(); for (let i = 0; i < ks.length; i++) rev.set(tx[ks[i]], ks[i]); revN = ks.length; } };
    const nameOf = t => { if (!t) return ''; if (!rev) syncRev(); let s = t, n = 0, nm = rev.get(t); while (!nm && s && n < 6) { const nx = s.m21src || s.src || s.base; if (!nx || nx === s) break; s = nx; nm = rev.get(s); n++; } return nm || s._nm || ''; };
    const WIN_RE = /window|rose|r_glass|glass|stain|b_slit/, SLIT = /b_slit/;
    const WTC = new WeakMap();
    const isWinTex = t => { if (!t) return false; let r = WTC.get(t); if (r !== undefined) return r; r = !!(glassy(t) || WIN_RE.test(nameOf(t))); WTC.set(t, r); return r; };
    let sig = [], cache = null;
    function plainBase() { for (const df of WALLDEFS) if (df && df.base && df.base.w === 64 && df.base.h === 64 && !df.tall && !isWinTex(df.base)) return df.base; return WALLDEFS[0] && WALLDEFS[0].base; }
    const REP = new Map();
    function build(src) {
      syncRev();
      const N = MW * MH, out = src ? src.slice() : new Array(N).fill(null), si = stageInfo(), Rm = (LEVEL.rooms || []).filter(r => r && r.x0 != null);
      const inRoom = (x, y) => Rm.some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
      const keep = new Uint8Array(N); const E = LEVEL.exp01;   // puzzle rooms keep their glass (clues)
      const kb = (b, m) => { if (!b) return; for (let y = Math.max(0, b[1] - m); y <= Math.min(MH - 1, b[3] + m); y++) for (let x = Math.max(0, b[0] - m); x <= Math.min(MW - 1, b[2] + m); x++) keep[y * MW + x] = 1; };
      if (E) { for (const r of E.rooms || []) kb(r.box, 2); for (const zz of E.zones || []) kb(zz.box, 2); for (const p of E.plates || []) if (p && p.x != null) kb([p.x | 0, p.y | 0, p.x | 0, p.y | 0], 5); }
      for (const c of LEVEL.cracks || []) if (c && c.x != null) kb([c.x | 0, c.y | 0, c.x | 0, c.y | 0], 1);   // the hidden-wall tell itself stays as built
      const pb = plainBase(); let V = null; try { if (window.M34 && M34.wallVariants && pb) V = M34.wallVariants(pb, ''); } catch (e) { }
      const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]]; let n = 0; const kinds = {}; const log = [];
      for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
        const i = y * MW + x; if (!SOLID[i] || keep[i]) continue; const df = out[i] || WALLDEFS[WT[i]]; if (!df) continue;
        const bW = isWinTex(df.base), tW = !!(df.tall && df.tall.t && isWinTex(df.tall.t)); if (!bW && !tW) continue;
        // which open cells does this face look into?
        let tunnel = false, why = '';
        for (const [dx, dy] of D4) { const j = i + dx + dy * MW; if (SOLID[j]) continue; const jx = x + dx, jy = y + dy;
          if (si.under) { tunnel = true; why = 'underground'; break; }
          if (CH[j] > 50) continue;   // outdoors: a window in an outside wall is fine
          if (CH[j] < 3.0) { tunnel = true; why = 'low'; break; }
          if (Rm.length && !inRoom(jx, jy)) { tunnel = true; why = 'corridor'; break; }
          let across = 0; for (let s2 = 1; s2 <= 3; s2++) { const k2 = i + dx * s2 + dy * s2 * MW; if (k2 < 0 || k2 >= N || SOLID[k2]) break; across++; }
          // narrow passage: open across <=2 and walls on both sides along the face
          const ax = dy !== 0 ? 1 : 0, ay = dx !== 0 ? 1 : 0; const side = (s2) => { const k3 = j + ax * s2 + ay * s2 * MW; return k3 >= 0 && k3 < N && !SOLID[k3]; };
          if (across <= 2 && (side(1) || side(-1))) { let w = 1; for (let q = 1; q <= 3; q++) { const k4 = j + ay * q + ax * q * MW, k5 = j - ay * q - ax * q * MW; if (k4 >= 0 && k4 < N && !SOLID[k4]) w++; if (k5 >= 0 && k5 < N && !SOLID[k5]) w++; } if (w <= 2) { tunnel = true; why = 'narrow'; break; } }
        }
        if (!tunnel) continue;
        if (tW && !bW && why !== 'underground' && SLIT.test(nameOf(df.tall.t))) continue;   // arrow slits are fine in tower passages
        const h = hsh(i, MW * 31 + MH, 61);
        let rep;
        if (bW) { const base = (V && (h < 0.55 ? V.carved : h < 0.8 ? V.weathered : null) || null); const nb = base ? base.base : pb; rep = df.tall && !tW ? Object.assign({}, df, { base: nb, fndG1: 1 }) : { base: nb, tall: null, fndG1: 1 }; }
        else { let r0 = REP.get(df); if (!r0) { const nb = (V && h < 0.5 && V.carved) ? V.carved.base : df.base; r0 = { base: isWinTex(nb) ? pb : nb, tall: null, fndG1: 1 }; REP.set(df, r0); } rep = r0; }
        out[i] = rep; n++; const kk = (bW ? 'glass-wall' : 'window-decal:' + (nameOf(df.tall.t) || '?')) + '/' + why; kinds[kk] = (kinds[kk] || 0) + 1; if (log.length < 60) log.push([x, y, kk]);
      }
      M.win.n = n; M.win.kinds = kinds; M.win.log = log; M.win.st = si.n + (si.fl ? ':' + si.fl : ''); cnt('winBuild'); return out;
    }
    Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true, set: d0.set,
      get() {
        const src = d0.get.call(M34V);
        if (!M.k.win || !inRun() || typeof WALLDEFS === 'undefined' || M.win.bypass) return src;
        if (sig[0] !== SOLID || sig[1] !== src || sig[2] !== WALLDEFS || sig[3] !== LEVEL) { sig = [SOLID, src, WALLDEFS, LEVEL]; try { cache = build(src); } catch (e) { fail('win', e); cache = null; } }
        return cache || src;
      } });
    M.winHooked = 1; return true;
  }
  // colour "sunbeams" underground -> pale grate light (render only)
  function shaftFix() {
    if (!M.k.win || !LV || !LV.si.under || LV.shf === LEVEL.shafts) return; LV.shf = LEVEL.shafts; let n = 0;
    for (const s of LEVEL.shafts || []) { if (!s || !s.c || s._fg1) continue; const c = s.c, m = (c[0] + c[1] + c[2]) / 3; s._fg1 = c.slice(); s.c = [Math.round(m * 0.75 + 150 * 0.25), Math.round(m * 0.75 + 165 * 0.25), Math.round(m * 0.75 + 185 * 0.25)]; s.i = (s.i || 0.2) * 0.8; n++; }
    M.n.shaftFix = (M.n.shaftFix || 0) + n;
  }

  // ===================================================================================================================== hooks
  let lastT = 0;
  poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    makeTex();
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S = _cs.apply(this, arguments);
      try {
        if (!inRun() || !Array.isArray(S)) return S;
        const L = ensureLevel(); if (!L) return S;
        const t = G.t || 0; let dt = t - lastT; lastT = t; if (!(dt > 0) || dt > 0.1) dt = dt > 0.1 ? 0.1 : 0;
        const n0 = S.length;
        if (dt > 0 && G.state === 'play') { rs = (rs + (t * 1000 | 0)) | 0; stepPts(dt); try { fxTick(cam, t, dt); } catch (e) { fail('fx', e); } try { atmosTick(dt, t); } catch (e) { fail('atmos', e); } }
        shaftFix();
        try { lightSprites(S, cam, t, { from: 0, to: n0 }); } catch (e) { fail('lights', e); }
        if (M.k.props && PR.length) try { propSprites(S, cam, t, gov() >= 3 ? 7 : 13); } catch (e) { fail('propsd', e); }
        try { projHalos(S, t); } catch (e) { fail('halo', e); }
        try { ptSprites(S, cam); } catch (e) { fail('pts', e); }
        M.n.spr = S.length - n0; M.n.pts = PT.length;
      } catch (e) { fail('cs', e); }
      return S;
    };
    cp(_cs, collectSprites); collectSprites.fndG1 = 1; return true;
  }, 4800);
  if (M.k.light) poll(() => {
    if (typeof updateFlicker !== 'function' || typeof FLK === 'undefined') return false;
    const _uf = updateFlicker; updateFlicker = function (t) { const r = _uf.apply(this, arguments); try { if (inRun() && LV) flickTick(t); } catch (e) { fail('flk', e); } return r; }; cp(_uf, updateFlicker); updateFlicker.fndG1 = 1; return true;
  }, 4900);
  if (M.k.atmos) poll(() => {
    if (typeof renderAtmos !== 'function') return false;
    const _ra = renderAtmos; renderAtmos = function (cam) { const r = _ra.apply(this, arguments); try { if (inRun() && LV && (typeof FX === 'undefined' || FX.on)) fogDraw(cam); } catch (e) { fail('fog', e); } return r; }; cp(_ra, renderAtmos); renderAtmos.fndG1 = 1; return true;
  }, 5000);
  if (M.k.anim) poll(() => {
    if (typeof enemyVisual !== 'function') return false;
    const _ev = enemyVisual; enemyVisual = function (e) { const v = _ev.apply(this, arguments); try { if (v && inRun()) return anim(e, v); } catch (er) { fail('anim', er); } return v; }; cp(_ev, enemyVisual); enemyVisual.fndG1 = 1; return true;
  }, 5100);
  if (M.k.win) poll(() => {
    if (typeof M34V === 'undefined') return false;
    // load after the other wall hooks (fndJ/fndM/fndQ/fndR) so this is the outermost getter
    if (window.FNDR && FNDR.on && FNDR.k && FNDR.k.decal && !FNDR.decalHooked) return false;
    if (window.FNDQ && FNDQ.k && FNDQ.k.decal && !FNDQ.decalHooked) return false;
    if (window.FNDJ && FNDJ.k && FNDJ.k.wall && !FNDJ.wallHooked) return false;
    return winHook();
  }, 5600);
})();
