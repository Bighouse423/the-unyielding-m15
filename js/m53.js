// ===== m53: visual-only graphics pass (t456u "tighter, 60 fps, lean towards Hades", t457u "still those half gates", t460u "muddy rooms ... all kinds of
// different walls and decorations", t461u "old school rpg vibe ... Daggerfall", t462u "and Hades"). Nothing here touches SOLID / WT / FH / CH, spawns,
// collision, damage or any save: it only changes which art a wall cell shows, the colour grade, the baked lightmap tint and sprite edge pixels.
//   ?m53gates=0  -> half gates as before (engine samples 64x128 bases only over their top 64 rows; green arched grates tile every metre; bare gate tops)
//   ?m53decor=0  -> walls as before (wall / wall2 mixed cell by cell, every decal kind in one room, carved niches stacked up the wall)
//   ?m53look=0   -> m52 grade, lightmap and sprites (no ink outline / rim, no deeper shadows / warm torch pools)
//   ?m53=0       -> all of the above
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m53');
  const M = window.M53 = { on: !off, k: { gates: !off && !z('m53gates'), decor: !off && !z('m53decor'), look: !off && !z('m53look') },
    n: { build: 0, arch: 0, hdr: 0, unify: 0, strip: 0, keep: 0, outl: 0, lut: 0, lm: 0 }, err: [] };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  if (off) return;
  if (M.k.gates) try { M53B = true; } catch (e) { fail('m53b', e); }

  // ---------- helpers ----------
  let rev = null, revN = 0;
  const nameOf = t => { if (!t) return ''; const tx = (typeof Engine !== 'undefined' && Engine.tex) || {}; const ks = Object.keys(tx);
    if (!rev || revN !== ks.length) { rev = new Map(); for (const kk of ks) rev.set(tx[kk], kk); revN = ks.length; }
    let s0 = t, n0 = 0, nm = rev.get(t); while (!nm && s0 && n0 < 6) { const nx = s0.m21src || s0.src || s0.base; if (!nx || nx === s0) break; s0 = nx; nm = rev.get(s0); n0++; } return nm || ''; };
  const R8 = p => p & 255, G8 = p => (p >> 8) & 255, B8 = p => (p >> 16) & 255;
  const pk = (r, g, b, a = 255) => ((a << 24) | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
  const plainOf = new Map(); const plain = base => { let p = plainOf.get(base); if (!p) { p = { base, tall: null, m53plain: 1 }; plainOf.set(base, p); } return p; };
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
  const meanOf = new Map(); const mean = t => { let m = meanOf.get(t); if (m) return m; let r = 0, g = 0, b = 0; const d = t.d, n = Math.min(d.length, 64 * 64); for (let i = 0; i < n; i++) { r += R8(d[i]); g += G8(d[i]); b += B8(d[i]); } m = [r / n, g / n, b / n]; meanOf.set(t, m); return m; };

  // ---------- gate art (baked once per wall texture + floor height) ----------
  // A full arched portcullis doorway for every t_grate cell: palette stone around it (same phase as the wall above, so no seam), a voussoir ring,
  // a dark recess with a green glow rising from the floor (emissive, alpha 250) and iron bars + rails that stop at the arch. 64 x 160 = 2.5 m.
  const ARCH = new Map(), AH = 2.5, ATH = 160;
  function archTex(base, fh) {
    const key = fh.toFixed(2); let byB = ARCH.get(base); if (!byB) { byB = new Map(); ARCH.set(base, byB); } let t = byB.get(key); if (t) return t;
    const d = new Uint32Array(64 * ATH), bd = base.d, bh = base.h || 64, per = 64 / bh;
    const zs = 1.62, rad = 22.5 / 64, cx = 31.5, x0 = 9, x1 = 54;
    for (let r = 0; r < ATH; r++) {
      const zl = AH * (1 - (r + 0.5) / ATH), za = fh + zl; const zz = za * per; const fz = zz - Math.floor(zz); const tv = Math.min(bh - 1, ((1 - fz) * (bh - 0.01)) | 0);
      for (let x = 0; x < 64; x++) {
        const stone = bd[tv * 64 + x];
        // arch mask in metres: straight jambs to zs, a semicircle above
        const ux = (x + 0.5 - cx) / 64; let inside, ring;
        if (zl <= zs) { inside = x >= x0 && x <= x1; ring = !inside && x >= x0 - 5 && x <= x1 + 5; }
        else { const dd = Math.hypot(ux, zl - zs); inside = dd < rad; ring = !inside && dd < rad + 5.5 / 64; }
        let p;
        if (inside) {
          const g = Math.max(0, 1 - zl / (zs + rad)); const gg = g * g;
          let rr = 12 + 16 * gg, gr = 20 + 130 * gg, bb = 14 + 50 * gg;
          const xr = Math.abs(ux) / (rad); rr *= 1 - 0.35 * xr * xr; gr *= 1 - 0.35 * xr * xr; bb *= 1 - 0.35 * xr * xr;
          const bar = (x - x0 - 3) % 7, rail = [0.42, 1.08, 1.62].some(q => Math.abs(zl - q) < 1.6 / 64);
          if (bar === 0 || bar === 1 || rail) { const hl = (bar === 0 || (rail && (zl * 64 | 0) % 2 === 0)) ? 1 : 0; p = pk(hl ? 112 : 58, hl ? 120 : 62, hl ? 118 : 66); }
          else p = pk(rr, gr, bb);
        } else if (ring) {
          // voussoirs: the wall stone lightened and greyed, dark joints radiating from the arch centre
          const ang = zl > zs ? Math.atan2(zl - zs, ux) : (x < cx ? Math.PI : 0); const seg = Math.floor((ang + 0.0001) / (Math.PI / 9));
          const jt = zl > zs ? Math.abs(((ang / (Math.PI / 9)) % 1) - 0.5) > 0.44 : ((zl * 64) | 0) % 14 === 0;
          const k = 1.18 + (seg % 2) * 0.08; const l = (R8(stone) + G8(stone) + B8(stone)) / 3;
          p = jt ? pk(R8(stone) * 0.45, G8(stone) * 0.45, B8(stone) * 0.45) : pk((R8(stone) * 0.6 + l * 0.4) * k, (G8(stone) * 0.6 + l * 0.4) * k, (B8(stone) * 0.6 + l * 0.4) * k);
        } else p = stone;
        d[r * 64 + x] = p;
      }
    }
    t = { w: 64, h: ATH, d, m53: 'arch' }; byB.set(key, t); return t;
  }
  // an iron header with rivets and spikes for gates that stand free under the sky (a bare 2.4 m bar block ended mid-tile before)
  let HDR = null;
  function hdrTex() {
    if (HDR) return HDR; const h = 18, d = new Uint32Array(64 * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < 64; x++) {
      let p = 0;
      if (y >= 6 && y <= 12) { const hl = y === 6 ? 1.5 : y === 12 ? 0.55 : 1; p = pk(64 * hl, 60 * hl, 58 * hl); if (y === 9 && (x % 16) === 8) p = pk(170, 150, 110); }
      else if (y < 6) { const c = x % 8; const tip = 6 - Math.abs(c - 3.5) * 1.6; p = y > 6 - tip ? pk(80, 80, 86) : pk(18, 16, 20); }
      else { p = pk(40, 38, 40); }
      d[y * 64 + x] = p;
    }
    HDR = { w: 64, h, d, m53: 'hdr' }; return HDR;
  }

  // ---------- per-cell wall art layer (wraps the m34 / m36 M34V.w chain) ----------
  const DOORISH = /gate|door|crack|grate|kennel|secret|false|irondoor|sign|exit/;
  const KEEPT = /chain|rose|organ|gate|door|grate|kennel|crack|irondoor|exit|false/;   // hook chains and set pieces stay exactly where they are
  const active = () => typeof RUN !== 'undefined' && RUN.on && !(typeof SFX !== 'undefined' && SFX.stageKey === 'hub') && typeof SOLID !== 'undefined' && SOLID && typeof WALLDEFS !== 'undefined';
  function build(prev) {
    const N = MW * MH, out = prev ? Array.from(prev) : new Array(N).fill(null), L = (typeof LEVEL !== 'undefined' && LEVEL) || {};
    const solid = i => i >= 0 && i < N && SOLID[i] !== 0, open = i => i >= 0 && i < N && SOLID[i] === 0;
    const eff = i => out[i] || WALLDEFS[WT[i]];
    const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const faces = i => { const f = []; for (let d = 0; d < 4; d++) if (open(i + DIRS[d][0] + DIRS[d][1] * MW)) f.push(d); return f; };
    const tn = new Map(); const tname = df => { if (!df || !df.tall || !df.tall.t) return ''; let s = tn.get(df.tall.t); if (s == null) { s = nameOf(df.tall.t); tn.set(df.tall.t, s); } return s; };
    const bnm = new Map(); const bname = df => { if (!df || !df.base) return ''; let s = bnm.get(df.base); if (s == null) { s = nameOf(df.base); bnm.set(df.base, s); } return s; };
    const W0 = WALLDEFS[0], W1 = WALLDEFS[1];
    // ---- gates ----
    if (M.k.gates) for (let i = 0; i < N; i++) {
      if (!solid(i)) continue; const e = eff(i); if (!e || !e.base) continue; const bn = bname(e);
      if (bn === 't_grate' || (e.tall && tname(e) === 't_grate')) {
        const f = faces(i); let fh = -99; for (const d of f) { const j = i + DIRS[d][0] + DIRS[d][1] * MW; if (FH[j] > fh) fh = FH[j]; } if (fh < -1) fh = 0;
        const pb = (W0 && W0.base && W0.base.w === 64) ? W0.base : e.base;
        let runOK = false; if (f.length === 1) { const ax = DIRS[(f[0] + 1) % 4]; const s1 = i + ax[0] + ax[1] * MW, s2 = i - ax[0] - ax[1] * MW; runOK = solid(s1) && solid(s2); }
        if (runOK) { out[i] = { base: pb, tall: { t: archTex(pb, Math.round(fh * 20) / 20), z0: Math.round(fh * 20) / 20, z1: Math.round(fh * 20) / 20 + AH, span: 0, x0: 0 }, m53: 'arch' }; M.n.arch++; }
        else { out[i] = plain(pb); }
      } else if (bn === 't_gate' && !e.tall && FH[i] < 40 && FH[i] > 0.8) {
        const top = FH[i]; out[i] = { base: e.base, tall: { t: hdrTex(), z0: top - 0.28, z1: top, span: 0, x0: 0 }, m53: 'hdr' }; M.n.hdr++;
      }
    }
    if (!M.k.decor) return out;
    // ---- rooms: one masonry per room, one decoration kind per room, spaced on a rhythm ----
    const rooms = Array.isArray(L.rooms) ? L.rooms : [];
    const roomOf = new Int16Array(N).fill(-1);
    rooms.forEach((rm, k) => { if (!rm || rm.x0 == null) return; for (let y = Math.max(0, rm.y0 - 1); y <= Math.min(MH - 1, rm.y1 + 1); y++) for (let x = Math.max(0, rm.x0 - 1); x <= Math.min(MW - 1, rm.x1 + 1); x++) { const i = y * MW + x; if (roomOf[i] < 0) roomOf[i] = k; } });
    if (!W0 || !W1 || !W0.base || !W1.base || W0.tall || W1.tall) return out;
    const cnt = new Int32Array(WALLDEFS.length); for (let i = 0; i < N; i++) if (SOLID[i]) cnt[WT[i]]++;
    // m14d weathered variants of wall / wall2 (pushed after the theme's own defs, plain, used by many cells); false walls (<=4 cells) never qualify
    const vcls = new Map(); const m0 = mean(W0.base), m1 = mean(W1.base);
    for (let k = 13; k < WALLDEFS.length; k++) { const df = WALLDEFS[k]; if (!df || df.tall || !df.base || df.base.w !== 64 || df.base.h !== 64 || cnt[k] < 10 || /false/.test(bname(df))) continue;
      const m = mean(df.base); const d0 = Math.hypot(m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]), d1 = Math.hypot(m[0] - m1[0], m[1] - m1[1], m[2] - m1[2]); if (Math.min(d0, d1) < 40) vcls.set(k, d0 <= d1 ? 0 : 1); }
    const wv = [null, null]; for (const [k, c] of vcls) if (!wv[c]) wv[c] = WALLDEFS[k];
    const V34 = b => { try { return (window.M34 && M34.wallVariants && b) ? M34.wallVariants(b, '') : null; } catch (e) { return null; } };
    const v0 = V34(W0.base), v1 = V34(W1.base);
    const seed = ((typeof RUN !== 'undefined' && (RUN.seed | 0)) || 1) ^ ((typeof RUN !== 'undefined' && RUN.stage | 0) * 977);
    const rbOf = k => k < 0 ? 0 : (hash(seed, (rooms[k] && rooms[k].id != null ? rooms[k].id : k) + 31) % 3 === 0 ? 1 : 0);
    // which room does a wall cell belong to: the room of the open cell it faces (else its own rect)
    const ownRoom = (i, f) => { for (const d of f) { const j = i + DIRS[d][0] + DIRS[d][1] * MW; if (roomOf[j] >= 0) return roomOf[j]; } return roomOf[i]; };
    const feat = []; for (let i = 0; i < N; i++) { if (!solid(i)) continue; const df = WALLDEFS[WT[i]]; if (df && DOORISH.test(bname(df) + ' ' + tname(df))) feat.push([i % MW, (i / MW) | 0]); }
    for (const k2 of ['doors', 'signs', 'secrets', 'cracks', 'checkpoints', 'hooks']) try { const a = L[k2]; if (!a) continue; for (const q of (Array.isArray(a) ? a : Object.values(a))) { if (!q) continue; const x = Array.isArray(q) ? q[0] : q.x, y = Array.isArray(q) ? q[1] : q.y; if (x != null && y != null) feat.push([x | 0, y | 0]); } } catch (e) { }
    const nearFeat = (x, y, r) => { for (const p of feat) if (Math.abs(p[0] - x) <= r && Math.abs(p[1] - y) <= r) return true; return false; };
    const kbase = new Map(), kcount = new Map();
    const dfr = new Map(), vids = new Map(); const vid = b => { let v = vids.get(b); if (v == null) { v = vids.size; vids.set(b, v); } return v; };
    const decorFrac = b => { let f = dfr.get(b); if (f != null) return f; let best = 1; for (const w0 of [W0.base, W1.base]) { let n = 0; for (let k = 0; k < 4096; k += 3) { const p = b.d[k], q = w0.d[k]; if (Math.abs(R8(p) - R8(q)) + Math.abs(G8(p) - G8(q)) + Math.abs(B8(p) - B8(q)) > 70) n++; } best = Math.min(best, n / 1366); } dfr.set(b, best); return best; };
    // pass 1: classify
    const cls = new Int8Array(N); // 0 other, 1 masonry, 2 decor
    const wcls = new Int8Array(N).fill(-1), vkind = new Array(N); const dkind = new Array(N);
    for (let i = 0; i < N; i++) {
      if (!solid(i)) continue; const raw = out[i], base = WALLDEFS[WT[i]]; if (!base) continue; const e = raw || base;
      if (e.m53) continue;
      if (WT[i] === 0 || WT[i] === 1 || vcls.has(WT[i])) {
        const c = WT[i] === 0 ? 0 : WT[i] === 1 ? 1 : vcls.get(WT[i]); const v = c ? v1 : v0;
        if (!raw || raw === base || raw.m36plain) { cls[i] = 1; wcls[i] = c; vkind[i] = (WT[i] > 1) ? 'w14' : ''; continue; }
        if (v && raw.base === (v.weathered && v.weathered.base)) { cls[i] = 1; wcls[i] = c; vkind[i] = 'w34'; continue; }
        if (v && raw.base === (v.bloody && v.bloody.base) && !raw.tall) { cls[i] = 2; wcls[i] = c; dkind[i] = 'bloody'; continue; }
        if (v && raw.base === (v.carved && v.carved.base) && !raw.tall) { cls[i] = 2; wcls[i] = c; dkind[i] = 'carved'; continue; }
        if (!raw.tall && raw.base && raw.base.w === 64 && raw.base.h === 64) { const fr = decorFrac(raw.base); if (fr > 0.10) { cls[i] = 2; wcls[i] = c; dkind[i] = 'v' + vid(raw.base); kbase.set(dkind[i], raw.base); continue; } else { cls[i] = 1; wcls[i] = c; vkind[i] = 'w34'; continue; } }
        if (raw.tall && !(raw.tall.span > 0) && !KEEPT.test(tname(raw))) { cls[i] = 2; wcls[i] = c; dkind[i] = tname(raw) || ('t' + (raw.tall.t.w + 'x' + raw.tall.t.h)); continue; }
        continue;
      }
      if (raw && WT[i] === 4 && !raw.tall && raw.base && raw.base.w === 64 && raw.base.h === 64 && raw.base !== base.base) { const fr = decorFrac(raw.base); if (fr > 0.10) { cls[i] = 2; wcls[i] = 0; dkind[i] = 'v' + vid(raw.base); kbase.set(dkind[i], raw.base); } else { cls[i] = 1; wcls[i] = 0; vkind[i] = ''; } continue; }
      if (e.tall && !(e.tall.span > 0) && cnt[WT[i]] >= 6 && !KEEPT.test(tname(e) + ' ' + bname(e)) && (e.base === W0.base || e.base === W1.base)) { cls[i] = 2; wcls[i] = e.base === W1.base ? 1 : 0; dkind[i] = tname(e) || 'tall' + WT[i]; }
    }
    // pass 2: dominant decoration per room
    const tally = new Map();
    for (let i = 0; i < N; i++) if (cls[i] === 2) { const f = faces(i); if (f.length !== 1) continue; const k = ownRoom(i, f); const key = k + '|' + dkind[i]; tally.set(key, (tally.get(key) || 0) + 1); }
    const dom = new Map(); for (const [key, n] of tally) { const [k, kind] = key.split('|'); if (kind === 'carved' || kind === 'bloody') continue; const cur = dom.get(k); if (!cur || n > cur[1]) dom.set(k, [kind, n]); }
    const masonryFor = (i, c, vk) => { const rb = c; if (vk === 'w14' && wv[rb]) return wv[rb]; if (vk === 'w34') { const v = rb ? v1 : v0; if (v && v.weathered) return v.weathered; } return rb ? W1 : W0; };
    const kept = new Map(); let unify = 0, strip = 0, keep = 0;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const i = y * MW + x; if (!cls[i]) continue; const f = faces(i); if (!f.length) continue; const k = ownRoom(i, f); const rb = rbOf(k);
      if (cls[i] === 1) { const want = masonryFor(i, rb, vkind[i]); if (want !== eff(i)) { out[i] = want === WALLDEFS[WT[i]] ? null : want; unify++; } continue; }
      // decor
      let ok = f.length === 1 && dkind[i] !== 'carved';
      if (ok) { const d = f[0], ax = DIRS[(d + 1) % 4], fr = DIRS[d]; const runOK = s => { const j = i + ax[0] * s + ax[1] * s * MW; return solid(j) && open(j + fr[0] + fr[1] * MW); };
        if (!runOK(1) || !runOK(-1)) ok = false;
        if (ok && nearFeat(x, y, 2)) ok = false;
        const dm = dom.get(String(k)); if (ok && dkind[i] !== 'bloody' && (!dm || dm[0] !== dkind[i])) ok = false;
        const sp = dkind[i] === 'bloody' ? 5 : k < 0 ? 5 : 3;
        if (ok) for (let s = -sp; s <= sp && ok; s++) { if (!s) continue; const j = i + ax[0] * s + ax[1] * s * MW; if (kept.get(j) === d) ok = false; }
        if (ok) kept.set(i, d); }
      if (dkind[i] && dkind[i][0] === 'v') { out[i] = masonryFor(i, rb, ''); if (out[i] === WALLDEFS[WT[i]]) out[i] = null; strip++; continue; }   // re-placed below as a grounded focal piece
      if (ok) { keep++; if (wcls[i] !== rb && out[i] && out[i].tall && !out[i].m53) { /* keep the decal, swap the stone around it to the room's */ out[i] = { base: (rb ? W1 : W0).base, tall: out[i].tall, m53: 'redecal' }; } else if (wcls[i] !== rb && !out[i] && WALLDEFS[WT[i]].tall) out[i] = { base: (rb ? W1 : W0).base, tall: WALLDEFS[WT[i]].tall, m53: 'redecal' }; }
      else { out[i] = masonryFor(i, rb, ''); if (out[i] === WALLDEFS[WT[i]]) out[i] = null; strip++; }
    }
    // ---- dressing: one grounded focal piece per wall run + a plinth course on every plain wall ----
    for (let i = 0; i < N; i++) if (cls[i] === 2 && dkind[i] && dkind[i][0] === 'v') kcount.set(dkind[i], (kcount.get(dkind[i]) || 0) + 1);
    let gk = null, gn = 0; for (const [k2, n] of kcount) if (n > gn) { gk = k2; gn = n; }
    const focalBase = k => { const dm = dom.get(String(k)); if (dm && kbase.get(dm[0])) return kbase.get(dm[0]); return gk ? kbase.get(gk) : null; };
    const stack2 = new Map(); const stackTex = b => { let t = stack2.get(b); if (!t) { const d = new Uint32Array(64 * 128); d.set(b.d.subarray(0, 4096), 0); d.set(b.d.subarray(0, 4096), 4096); t = { w: 64, h: 128, d, m53: 'stack' }; stack2.set(b, t); } return t; };
    const cl = new Map(); const cloneB = w => { let b = cl.get(w.base); if (!b) { b = { w: 64, h: 64, d: new Uint32Array(w.base.d) }; cl.set(w.base, b); } return b; };
    const floorH = (i, f) => { let fh = -99; for (const d of f) { const j = i + DIRS[d][0] + DIRS[d][1] * MW; if (FH[j] > fh) fh = FH[j]; } return fh < -1 ? 0 : fh; };
    let focal = 0, trim = 0; const seenRun = new Uint8Array(N * 4);
    const qual = (i, d) => { if (!solid(i) || !cls[i]) return false; const f = faces(i); if (f.length !== 1 || f[0] !== d) return false; const e = eff(i); if (e && e.m53 && e.m53 !== 'decal') return false; if (e && e.tall && e.m53 !== 'decal' && !(cls[i] === 2)) return false; return true; };
    if (gk) for (let d = 0; d < 4; d++) {
      const ax = DIRS[(d + 1) % 4], st = ax[0] + ax[1] * MW;
      for (let i = 0; i < N; i++) {
        if (seenRun[i * 4 + d] || !qual(i, d)) continue;
        let a0 = i; while (qual(a0 - st, d) && a0 - st >= 0) a0 -= st;
        const run = []; for (let c = a0; qual(c, d) && c < N; c += st) { run.push(c); seenRun[c * 4 + d] = 1; }
        const L = run.length; if (L < 3) continue;
        const tg = L <= 7 ? [L >> 1] : []; if (L > 7) for (let q = 3; q <= L - 4; q += 6) tg.push(q);
        for (const q of tg) {
          let has = false; for (let r = Math.max(0, q - 3); r <= Math.min(L - 1, q + 3); r++) if (out[run[r]] && out[run[r]].m53 === 'decal') { has = true; break; }
          if (has) continue; const c = run[q], cx = c % MW, cy = (c / MW) | 0; if (nearFeat(cx, cy, 1)) continue;
          const f = faces(c), k = ownRoom(c, f), rb = rbOf(k), tb = focalBase(k); if (!tb) continue;
          const fh = floorH(c, f), z0 = Math.abs(fh - Math.round(fh)) < 0.06 ? Math.round(fh) : Math.ceil(fh);
          const nb = c + DIRS[d][0] + DIRS[d][1] * MW, ch = CH[nb] < 90 ? CH[nb] : 99; const two = false; const zb = fh + 0.35;
          out[c] = { base: cloneB(rb ? W1 : W0), tall: { t: tb, z0: zb, z1: zb + 1, span: 0, x0: 0 }, m53: 'decal' }; focal++;
        }
      }
    }
    const PL = new Map(); const PLH = 18;
    const plinthTex = (base, z0) => { const key = z0.toFixed(2); let m = PL.get(base); if (!m) { m = new Map(); PL.set(base, m); } let t = m.get(key); if (t) return t;
      const d = new Uint32Array(64 * PLH), bd = base.d, z1 = z0 + PLH / 64;
      for (let r = 0; r < PLH; r++) { const z = z1 - (r + 0.5) / 64, zz = z - Math.floor(z), tv = Math.min(63, ((1 - zz) * 63.99) | 0);
        for (let x = 0; x < 64; x++) { const p = bd[tv * 64 + x]; let k = 0.86; if (r === 0) k = 0.5; else if (r === 1) k = 1.28; else if (r >= PLH - 2) k = 0.66; if ((x & 31) === 0 && r > 1) k *= 0.6; d[r * 64 + x] = pk(R8(p) * k, G8(p) * k, B8(p) * k * 0.98); } }
      t = { w: 64, h: PLH, d, m53: 'plinth' }; m.set(key, t); return t; };
    for (let i = 0; i < N; i++) {
      if (!cls[i] || !solid(i)) continue; const e = eff(i); if (!e || e.tall || !e.base || e.base.w !== 64 || e.base.h !== 64 || (e.m53 && e.m53 !== 'plain')) continue;
      const f = faces(i); if (!f.length) continue; const fh = floorH(i, f), z0 = Math.round(fh * 20) / 20;
      out[i] = { base: e.base, tall: { t: plinthTex(e.base, z0), z0, z1: z0 + PLH / 64, span: 0, x0: 0 }, m53: 'trim' }; trim++;
    }
    M.n.unify = unify; M.n.strip = strip; M.n.keep = keep; M.n.focal = focal; M.n.trim = trim;
    return out;
  }
  let cache = null, sig = [];
  function hookCells() {
    if (typeof M34V === 'undefined') return false;
    const desc = Object.getOwnPropertyDescriptor(M34V, 'w') || { value: null, writable: true };
    let raw = desc.value === undefined ? null : desc.value; const pg = desc.get, ps = desc.set;
    Object.defineProperty(M34V, 'w', { configurable: true, enumerable: true,
      set(v) { if (ps) ps.call(M34V, v); else raw = v; },
      get() {
        const prev = pg ? pg.call(M34V) : raw;
        if (M.bypass || !(M.k.gates || M.k.decor) || !active()) return prev;
        if (sig[0] !== SOLID || sig[1] !== prev || sig[2] !== WALLDEFS || sig[3] !== WT || sig[4] !== MW) { sig = [SOLID, prev, WALLDEFS, WT, MW]; try { cache = build(prev); M.n.build++; } catch (e) { fail('build', e); cache = null; } }
        return cache || prev;
      } });
    M.cellsHooked = 1; return true;
  }
  M.rebuild = () => { sig = []; };

  // ---------- look: grade (LUT, zero per-frame cost), lightmap (once per level), sprite ink + rim (once per texture) ----------
  function gradeLUT(L) {
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; let r = R8(q) / 255, g = G8(q) / 255, b = B8(q) / 255;
      const l = 0.299 * r + 0.587 * g + 0.114 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > 0 ? (mx - mn) / mx : 0;
      // inky shadows (Hades): the bottom third sinks, the very darkest a touch violet
      if (l < 0.32) { const k = (0.32 - l) / 0.32; const m = 1 - 0.26 * k * k; r *= m; g *= m; b *= m * (1 + 0.04 * k); }
      // saturated accents pop against them (magic, blood, gold, emerald)
      if (sat > 0.38 && l > 0.12) { const s = 1 + 0.16 * Math.min(1, (sat - 0.38) * 3) * Math.min(1, (l - 0.12) * 4); const l2 = 0.299 * r + 0.587 * g + 0.114 * b; r = l2 + (r - l2) * s; g = l2 + (g - l2) * s; b = l2 + (b - l2) * s; }
      // warm torchlit highlights (Daggerfall)
      if (l > 0.55 && r >= b) { const k = (l - 0.55) / 0.45; r += 0.035 * k; g += 0.012 * k; b -= 0.03 * k; }
      L[i] = pk(r * 255, g * 255, b * 255);
    }
    L._m53 = 1; M.n.lut++;
  }
  function hookLUT() {
    if (typeof buildLUT !== 'function') return false; if (buildLUT._m53) return true;
    const _b = buildLUT; const w = function () { const r = _b.apply(this, arguments); try { if (typeof FX !== 'undefined' && FX.lut && !FX.lut._m53) gradeLUT(FX.lut); } catch (e) { fail('lut', e); } return r; };
    for (const k of Object.keys(_b)) w[k] = _b[k]; w._m53 = 1; buildLUT = w;
    try { if (typeof FX !== 'undefined' && FX.lut && !FX.lut._m53) gradeLUT(FX.lut); } catch (e) { fail('lut0', e); }
    return true;
  }
  // torch pools: light above ambient is warmed and lifted a little; cells that only see ambient sink deeper. Baked into LM* once per buildLightmap.
  function gradeLM(amb) {
    if (!LMr || !LMr.length) return; const a = Array.isArray(amb) ? amb : [0.3, 0.3, 0.3]; const am = Math.max(a[0], a[1], a[2], 0.05);
    for (let i = 0; i < LMr.length; i++) {
      const r = LMr[i], g = LMg[i], b = LMb[i]; const mx = Math.max(r, g, b); const ex = mx - am;
      if (ex <= 0.02) { const k = 0.8; LMr[i] = r * k; LMg[i] = g * k; LMb[i] = b * (k + 0.03); continue; }
      const t = Math.min(1, ex / 0.7), base = 0.8 + 0.2 * t, lift = 1 + 0.1 * t;
      LMr[i] = r * base * lift * (1 + 0.07 * t); LMg[i] = g * base * lift * (1 + 0.015 * t); LMb[i] = b * base * lift * (1 - 0.08 * t);
    }
    M.n.lm++;
  }
  function hookLM() {
    if (typeof buildLightmap !== 'function') return false; if (buildLightmap._m53) return true;
    const _b = buildLightmap; const w = function (lights, ambient) { const r = _b.apply(this, arguments); try { if (!(typeof SFX !== 'undefined' && SFX.stageKey === 'hub')) gradeLM(ambient); } catch (e) { fail('lm', e); } return r; };
    for (const k of Object.keys(_b)) w[k] = _b[k]; w._m53 = 1; buildLightmap = w; return true;
  }
  // sprite silhouettes: a 1-texel ink outline outside the shape and a pale rim on its upper / left edge, baked into the enemy texture once
  const OUT = new Set();
  function outline(name) {
    if (OUT.has(name)) return; OUT.add(name);
    const t = Engine.tex[name]; if (!t || !t.d || t.w < 12 || t.h < 12 || t.m53o) return;
    const w = t.w, h = t.h, s = t.d, d = new Uint32Array(s); const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : (s[y * w + x] >>> 24);
    let opq = 0; for (let i = 0; i < s.length; i++) if ((s[i] >>> 24) >= 200) opq++; if (opq < 30) return;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = s[i] >>> 24;
      if (a < 40) { if (A(x - 1, y) >= 200 || A(x + 1, y) >= 200 || A(x, y - 1) >= 200 || A(x, y + 1) >= 200) d[i] = 0xff140a12; }
      else if (a >= 200 && a !== 250) { const up = A(x, y - 1) < 40, lf = A(x - 1, y) < 40, rt = A(x + 1, y) < 40; if (up || lf || rt) { const p = s[i]; const k = up ? 0.42 : 0.26; const tr = rt && !up ? [255, 150, 90] : [255, 236, 214]; d[i] = pk(R8(p) + (tr[0] - R8(p)) * k, G8(p) + (tr[1] - G8(p)) * k, B8(p) + (tr[2] - B8(p)) * k, a); } }
    }
    t.d = d; t.m53o = 1; M.n.outl++;
    try { delete SPANS[name]; } catch (e) { } try { delete CORE[name]; } catch (e) { } try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
  }
  function hookEV() {
    if (typeof enemyVisual !== 'function') return false; if (enemyVisual._m53) return true;
    const _e = enemyVisual; const w = function (e) { const v = _e.apply(this, arguments); try { if (v && v.tex && !OUT.has(v.tex) && !(e && e.d && e.d.mat === 'ecto')) outline(v.tex); } catch (er) { fail('ev', er); } return v; };
    w._m53 = 1; enemyVisual = w; return true;
  }

  // ---------- install ----------
  const todo = [];
  if (M.k.gates || M.k.decor) todo.push(['cells', hookCells]);
  if (M.k.look) todo.push(['lut', hookLUT], ['lm', hookLM], ['ev', hookEV]);
  M.hooks = {};
  const tick = () => { for (const [k, f] of todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  tick(); let tries = 0; const iv = setInterval(() => { tick(); if (++tries > 60 || todo.every(([k]) => M.hooks[k])) clearInterval(iv); }, 80);
})();
