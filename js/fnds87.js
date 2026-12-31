'use strict';
// ===== fndS87a: cleaner gothic graphics pass (Stages 2-10). VISUAL ONLY. PREVIEW.
//   ?fndS87=0      master off = main (e1ee7153) exactly (no hooks installed)
//   ?fndS87tex=0   texture de-speckle + crisp stone relief off
//   ?fndS87depth=0 cleaner shadow-falloff & depth separation off
// Does all work ONCE per stage load (0.00 ms/frame per-frame cost, zero per-frame allocation, no collectSprites wrap).
// Stage 1, Hub, Title, Side Floors, Abyss, weapons, shields, swings, hit effects and gameplay are completely untouched.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS87');
  const K = { tex: !off && !z('fndS87tex'), depth: !off && !z('fndS87depth') };
  const M = window.FNDS87 = {
    v: 'fndS87a', on: !off, k: K, live: true, active: false, theme: '',
    n: { stages: 0, tex: 0, lm: 0, restores: 0, err: 0 }, err: []
  };
  M.st = () => ({ v: M.v, on: M.on, theme: M.theme, active: !!M.active, live: M.live, n: Object.assign({}, M.n), err: M.err.slice() });
  M.set = v => { M.live = !!v; if (!M.live) restoreAll(); else syncStage(true); };
  if (off) return;

  const fail = (w, e) => { M.n.err++; if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const cp = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (_) {} } return b; };
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const inRun = () => typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof G !== 'undefined' && G.state !== 'title' && typeof LEVEL !== 'undefined' && !!LEVEL && LEVEL.kind !== 'hub';

  function curTheme() {
    if (window.M20 && M20.FL && M20.FL.cur) return 'floor';
    if (typeof abyssDepth === 'function' && abyssDepth() > 0) return 'abyss';
    const n = (typeof RUN !== 'undefined' && (RUN.stage | 0)) || 0;
    let cfg = typeof RUN !== 'undefined' ? RUN.cfg : null;
    if (!cfg || cfg.n !== n) cfg = typeof stageCfg === 'function' ? stageCfg(n) : null;
    if (!cfg || cfg.m13sanct) return '';
    return cfg.theme || '';
  }

  function eligible() {
    if (!M.live || !inRun()) return '';
    const st = RUN.stage | 0;
    if (st < 2) return '';
    const th = curTheme();
    if (!th || th === 'nave' || th === 'floor' || th === 'abyss') return '';
    return th;
  }

  // Backup maps for pristine restoration on Stage 1 / Hub / Title / off
  const TEX_BK = new Map(); // Uint32Array -> Uint32Array copy
  let lmRef = null, lmBkR = null, lmBkG = null, lmBkB = null;
  let lastKey = '';

  function restoreAll() {
    let did = false;
    for (const [arr, orig] of TEX_BK) {
      try { arr.set(orig); did = true; } catch (_) {}
    }
    TEX_BK.clear();
    if (lmRef && typeof LMr !== 'undefined' && LMr === lmRef && lmBkR) {
      try { LMr.set(lmBkR); LMg.set(lmBkG); LMb.set(lmBkB); did = true; } catch (_) {}
    }
    lmRef = lmBkR = lmBkG = lmBkB = null;
    if (did) M.n.restores++;
    M.active = false;
    M.theme = '';
    lastKey = '';
  }

  // Structure-preserving 1-pixel de-speckle + crisp stone joint clarity (no random noise, no tint)
  function cleanTex(arr, w, h, strength) {
    if (!arr || arr.length !== w * h || w < 16 || h < 16) return false;
    if (TEX_BK.has(arr)) return false;
    const orig = arr.slice();
    TEX_BK.set(arr, orig);

    // Pass A: remove isolated 1-pixel salt-and-pepper noise spikes while preserving every edge/mortar line
    const luma = new Float32Array(w * h);
    for (let i = 0; i < orig.length; i++) {
      const p = orig[i];
      luma[i] = 0.299 * (p & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * ((p >> 16) & 255);
    }

    const tmp = new Uint32Array(orig.length);
    tmp.set(orig);

    for (let y = 0; y < h; y++) {
      const ym = ((y - 1 + h) % h) * w, y0 = y * w, yp = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w, xp = (x + 1) % w;
        const i = y0 + x;
        const p = orig[i];
        const a = p >>> 24;
        if (a < 200) continue;

        const lc = luma[i];
        const lL = luma[y0 + xm], lR = luma[y0 + xp], lU = luma[ym + x], lD = luma[yp + x];
        const mn = Math.min(lL, lR, lU, lD);
        const mx = Math.max(lL, lR, lU, lD);

        // Isolated 1-pixel spike: strictly brighter or darker than ALL 4 orthogonal neighbors by > 13 luma
        let pull = 0;
        if (lc > mx + 13) pull = 0.58 * strength;
        else if (lc < mn - 13) pull = 0.52 * strength;

        if (pull > 0) {
          // Average of the 4 orthogonal neighbors
          const pL = orig[y0 + xm], pR = orig[y0 + xp], pU = orig[ym + x], pD = orig[yp + x];
          const ar = ((pL & 255) + (pR & 255) + (pU & 255) + (pD & 255)) * 0.25;
          const ag = (((pL >> 8) & 255) + ((pR >> 8) & 255) + ((pU >> 8) & 255) + ((pD >> 8) & 255)) * 0.25;
          const ab = (((pL >> 16) & 255) + ((pR >> 16) & 255) + ((pU >> 16) & 255) + ((pD >> 16) & 255)) * 0.25;
          const r = cl(Math.round((p & 255) * (1 - pull) + ar * pull), 0, 255);
          const g = cl(Math.round(((p >> 8) & 255) * (1 - pull) + ag * pull), 0, 255);
          const b = cl(Math.round(((p >> 16) & 255) * (1 - pull) + ab * pull), 0, 255);
          tmp[i] = (a << 24) | (b << 16) | (g << 8) | r;
        }
      }
    }

    // Pass B: clean local tonal clarity (gentle S-curve around midtone + crisp mortar separation, preserving hue)
    let sumL = 0, cnt = 0;
    for (let i = 0; i < tmp.length; i += 2) {
      const p = tmp[i]; if ((p >>> 24) < 200) continue;
      sumL += 0.299 * (p & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * ((p >> 16) & 255);
      cnt++;
    }
    const avgL = cnt ? sumL / cnt : 90;
    const gain = 1 + 0.08 * strength; // subtle +8% crisp tonal separation

    for (let i = 0; i < tmp.length; i++) {
      const p = tmp[i];
      const a = p >>> 24;
      if (a < 200) { arr[i] = p; continue; }
      const r0 = p & 255, g0 = (p >> 8) & 255, b0 = (p >> 16) & 255;
      const y = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
      // Preserve very bright highlights (torches/glass/gold) untouched
      if (y > 195) { arr[i] = p; continue; }
      const ny = cl(avgL + (y - avgL) * gain, 0, 255);
      const scale = y > 2 ? ny / y : 1;
      const r = cl(Math.round(r0 * scale), 0, 255);
      const g = cl(Math.round(g0 * scale), 0, 255);
      const b = cl(Math.round(b0 * scale), 0, 255);
      arr[i] = (a << 24) | (b << 16) | (g << 8) | r;
    }

    M.n.tex++;
    return true;
  }

  function downMip(d, w, h) {
    const nw = w >> 1, nh = h >> 1;
    if (nw < 1 || nh < 1) return null;
    const o = new Uint32Array(nw * nh);
    for (let y = 0; y < nh; y++) {
      const y0 = y * 2, y1 = y0 + 1;
      for (let x = 0; x < nw; x++) {
        const x0 = x * 2, x1 = x0 + 1;
        const p0 = d[y0 * w + x0], p1 = d[y0 * w + x1], p2 = d[y1 * w + x0], p3 = d[y1 * w + x1];
        const r = ((p0 & 255) + (p1 & 255) + (p2 & 255) + (p3 & 255)) >> 2;
        const g = (((p0 >> 8) & 255) + ((p1 >> 8) & 255) + ((p2 >> 8) & 255) + ((p3 >> 8) & 255)) >> 2;
        const b = (((p0 >> 16) & 255) + ((p1 >> 16) & 255) + ((p2 >> 16) & 255) + ((p3 >> 16) & 255)) >> 2;
        const a = ((p0 >>> 24) + (p1 >>> 24) + (p2 >>> 24) + (p3 >>> 24)) >> 2;
        o[y * nw + x] = (a << 24) | (b << 16) | (g << 8) | r;
      }
    }
    return o;
  }

  function rebuildMips(t) {
    if (!t || !t.mips || !t.d) return;
    let cur = t.d, cw = t.w, ch = t.h;
    for (let i = 0; i < t.mips.length; i++) {
      const m = t.mips[i];
      if (!m || !m.d) break;
      const nx = downMip(cur, cw, ch);
      if (!nx || nx.length !== m.d.length) break;
      if (!TEX_BK.has(m.d)) TEX_BK.set(m.d, m.d.slice());
      m.d.set(nx);
      cur = m.d; cw = m.w; ch = m.h;
    }
  }

  function processTexObj(t, strength) {
    if (!t || !t.d || !t.w || !t.h) return;
    let changed = false;
    if (cleanTex(t.d, t.w, t.h, strength)) changed = true;
    if (t.m38o && t.m38o !== t.d && cleanTex(t.m38o, t.w, t.h, strength)) changed = true;
    if (t.m38f && t.m38f !== t.d && t.m38f !== t.m38o && cleanTex(t.m38f, t.w, t.h, strength)) changed = true;
    if (changed) rebuildMips(t);
  }

  // Cleaner lightmap shadow-falloff curve (once per stage; no tint, no glow)
  function refineLightmap() {
    if (!K.depth || typeof LMr === 'undefined' || !LMr || !LMg || !LMb) return;
    if (lmRef === LMr) return;
    lmRef = LMr;
    lmBkR = LMr.slice(); lmBkG = LMg.slice(); lmBkB = LMb.slice();
    const n = LMr.length;
    for (let i = 0; i < n; i++) {
      const r = LMr[i], g = LMg[i], b = LMb[i];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      // Gently anchor deep ambient shadows (below 0.42) for richer depth without crushing visibility,
      // and give lit areas (0.55..1.1) a clean +4% crisp lift (hue-preserving scalar)
      let s = 1;
      if (l < 0.42) {
        const k = (0.42 - l) / 0.42;
        s = 1 - 0.11 * k * k;
      } else if (l < 1.15) {
        const k = Math.min(1, (l - 0.42) / 0.45);
        s = 1 + 0.045 * k;
      }
      LMr[i] = r * s;
      LMg[i] = g * s;
      LMb[i] = b * s;
    }
    M.n.lm++;
  }

  function syncStage(force) {
    const th = eligible();
    if (!th) {
      if (M.active || TEX_BK.size || lmRef) restoreAll();
      return;
    }
    const key = (RUN.stage | 0) + ':' + (RUN.seed | 0) + ':' + th + ':' + (typeof MW !== 'undefined' ? MW : 0) + 'x' + (typeof MH !== 'undefined' ? MH : 0);
    if (!force && key === lastKey && M.active) return;

    if (lastKey && lastKey !== key) restoreAll();
    lastKey = key;
    M.theme = th;

    try {
      if (K.tex) {
        const seen = new Set();
        // Clean primary structural walls (WALLDEFS 0..2) and floors (FLOORTEX)
        if (typeof WALLDEFS !== 'undefined' && Array.isArray(WALLDEFS)) {
          for (let i = 0; i < Math.min(WALLDEFS.length, 4); i++) {
            const def = WALLDEFS[i];
            if (!def) continue;
            for (const t of [def.base, def.alt, def.top, def.mid]) {
              if (t && !seen.has(t)) { seen.add(t); processTexObj(t, 1.0); }
            }
          }
        }
        if (typeof FLOORTEX !== 'undefined' && Array.isArray(FLOORTEX)) {
          for (const t of FLOORTEX) {
            if (t && !seen.has(t)) { seen.add(t); processTexObj(t, 0.85); }
          }
        }
      }
      refineLightmap();
      M.active = true;
      M.n.stages++;
    } catch (e) {
      fail('sync', e);
    }
  }

  // Hook renderWorld once (runs after fndS85 so it cleans the final dressed stage textures, zero per-frame work after stage load)
  let tries = 0;
  const iv = setInterval(() => {
    if (typeof renderWorld !== 'function') { if (++tries > 200) clearInterval(iv); return; }
    if (renderWorld._fndS87) { clearInterval(iv); return; }
    const _rw = renderWorld;
    const rw = function (cam) {
      try { syncStage(false); } catch (e) { fail('rw', e); }
      return _rw.apply(this, arguments);
    };
    cp(_rw, rw);
    rw._fndS87 = 1;
    renderWorld = rw;
    clearInterval(iv);
  }, 50);
})();
