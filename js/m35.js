// ===== m35 (t339u / t343u / t344u): stage-1 latch out, stained-glass flicker fix, HD perf, ENTER SEED hidden =====
// Master kill: ?m35=0
//   ?m35latch=1  -> keep the stage-1 censer whip latch/swing (removed by default). The halo whip secret stays either way.
//   ?m35glass=0  -> old m21f/m21b glass + door swap (it flipped every frame = the window flicker)
//   ?m35vmhd=0   -> old HD viewmodel composite (two full copies + two readbacks). New one is pixel-identical, one copy.
//   ?m35floor=0  -> old floor-mip lookup path (new one skips a per-pixel helper call once mips exist; same pixels)
//   ?m35seed=1   -> show ENTER SEED on the title again (code kept, only hidden)
//   ?m35garg=0   -> m34 gargoyle art (it read as a rabbit: two tall ear-spikes on a round head, t348u)
//   ?m35slowmo=lite|0 -> OPT-IN only: halve / remove the designed slow-motion on perfect dodge, parry, posture break,
//                    finisher and boss death (t347u 'slow downs on finishers and boss rolls'). Default unchanged.
//   ?m35blood=0  -> Blood Whip keeps the old BLOOD TETHER special (new: CRIMSON HARVEST, t350u)
// Does not touch bosses, vials, difficulty, hand poses or weapon pixels. Saves untouched.
(function () {
  const Q = location.search;
  const off = /[?&]m35=0(&|$)/.test(Q);
  const k = (n, def) => { const m = new RegExp('[?&]m35' + n + '=([01])(&|$)').exec(Q); return off ? false : (m ? m[1] === '1' : def); };
  const M = window.M35 = { on: !off, k: { latch: k('latch', false), glass: k('glass', true), vmhd: k('vmhd', true), floor: k('floor', true), seed: k('seed', false), blood: k('blood', true), garg: k('garg', true) },
    n: { latch: 0, sign: 0, restore: 0, vmhd: 0, seedHide: 0 }, err: [] };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  if (off) return;
  const poll = (fn, ms) => { if (fn()) return; const id = setInterval(() => { try { if (fn()) clearInterval(id); } catch (e) { fail('poll', e); clearInterval(id); } }, ms || 200); };

  // ---------- 1) stage-1 censer latch removed (keep with ?m35latch=1) ----------
  function stripLatch() {
    try {
      if (M.k.latch || typeof LEVEL === 'undefined' || !LEVEL) return;
      if (Array.isArray(LEVEL.hooks) && LEVEL.hooks.some(h => h && h.id === 'censer')) {
        LEVEL.hooks = LEVEL.hooks.filter(h => !(h && h.id === 'censer')); M.n.latch++;
        if (typeof P !== 'undefined' && P && P.latch) P.latch = null;
      }
      if (Array.isArray(LEVEL.signs) && LEVEL.signs.some(s => s && /censer hangs/i.test(s.text || ''))) {
        LEVEL.signs = LEVEL.signs.filter(s => !(s && /censer hangs/i.test(s.text || ''))); M.n.sign++;
      }
    } catch (e) { fail('latch', e); }
  }
  if (!M.k.latch) {
    if (typeof buildLevel === 'function') { const _bl = buildLevel; buildLevel = function () { const r = _bl.apply(this, arguments); stripLatch(); return r; }; for (const x of Object.keys(_bl)) buildLevel[x] = _bl[x]; }
    setInterval(stripLatch, 250); stripLatch();
  }

  // ---------- 2) glass / door swap: decide from the true wall every frame (no more 1-frame flip-flop) ----------
  // m21f swaps near glass/door cells to blurred copies, but the copies carry no texture name, so the next frame
  // it no longer recognised the cell and restored it -> the window alternated every frame. We put every swapped cell
  // back to its own original wall right before m21b/m21f run, so their choice depends only on distance (stable).
  function unswap() {
    try {
      const B = window.M21B && M21B._glass, F = window.M21F && M21F._swap;
      if (B) B.forEach((rec, ni) => { if (WT[ni] === rec.close) { WT[ni] = rec.orig; M.n.restore++; } });
      if (F) F.forEach((rec, ni) => { const w = WT[ni]; if (w === rec.mid || w === rec.near || w === rec.soft || w === rec.flat || w === rec.close) { WT[ni] = rec.orig; M.n.restore++; } });
    } catch (e) { fail('unswap', e); }
  }

  // ---------- 3) HD viewmodel composite: same pixels, one copy + snapshot instead of two copies ----------
  // Old: copy LOWC->B, copy LOWC->V, draw viewmodel on V, read B + V, zero equal pixels, put V, upscale V.
  // B was bit-identical to V before the viewmodel was drawn, so we read V before drawing instead of keeping B.
  function vmhd35(cam, rdt) {
    if (!VMHD) { const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return { c, x: c.getContext('2d', { willReadFrequently: true }) }; }; VMHD = { b: mk(), v: mk() }; }
    const V = VMHD.v;
    ctxLow.setTransform(1, 0, 0, 1, 0, 0);
    V.x.setTransform(1, 0, 0, 1, 0, 0); V.x.globalAlpha = 1; V.x.globalCompositeOperation = 'copy'; V.x.imageSmoothingEnabled = false; V.x.drawImage(LOWC, 0, 0, W, H); V.x.globalCompositeOperation = 'source-over';
    const bi = V.x.getImageData(0, 0, W, H);
    drawViewModel(V.x, cam); drawVMP(V.x, rdt);
    V.x.setTransform(1, 0, 0, 1, 0, 0);
    const vi = V.x.getImageData(0, 0, W, H);
    const a = new Uint32Array(bi.data.buffer), v = new Uint32Array(vi.data.buffer);
    for (let i = 0; i < a.length; i++) if (a[i] === v[i]) v[i] = 0;
    V.x.putImageData(vi, 0, 0);
    ctxLow.imageSmoothingEnabled = false; ctxLow.globalAlpha = 1; ctxLow.globalCompositeOperation = 'source-over';
    ctxLow.drawImage(V.c, 0, 0, EW, EH);
    ctxLow.setTransform(RK, 0, 0, RK, 0, 0);
  }
  if (M.k.vmhd) poll(() => {
    if (typeof drawVMHD !== 'function' || typeof drawViewModel !== 'function' || typeof drawVMP !== 'function') return false;
    if (window.M29 && M29.on && M29.k && M29.k.censerlook && M29.fid == null) return false;   // let m29 hook first
    const cur = drawVMHD, m29 = /M\.fid\+\+/.test(String(cur));   // m29's wrapper only counts frames, then calls the original
    drawVMHD = function (cam, rdt) { if (m29 && window.M29) M29.fid++; M.n.vmhd++; return vmhd35(cam, rdt); };
    for (const x of Object.keys(cur)) drawVMHD[x] = cur[x];
    M.vmhdOld = cur; return true;
  }, 300);

  // ---------- 4) floor mips: skip the helper call per floor pixel once a texture has its mips (same result) ----------
  if (M.k.floor) poll(() => {
    if (!window.M21B || typeof M21B.floorPix !== 'function') return false;
    const orig = M21B.floorPix;
    M21B.floorPix = function (ft, fx, fy, dist) {
      if (!ft || dist < 1.15 || !ft._m21m1 || !M21B.floormip) return orig(ft, fx, fy, dist);
      const mip = dist > 2.8 ? ft._m21m2 : ft._m21m1; if (!mip) return orig(ft, fx, fy, dist);
      const s = mip.w;
      let x = (fx * s) | 0, y = (fy * s) | 0;
      if (x < 0) x = 0; if (y < 0) y = 0; if (x >= s) x = s - 1; if (y >= s) y = s - 1;
      return mip.d[y * s + x];
    };
    M.floorOld = orig; return true;
  }, 300);

  // ---------- 5) ENTER SEED hidden from the title (code kept; ?m35seed=1 shows it) ----------
  function hideSeed() {
    try {
      if (M.k.seed || !window.M12 || !M12.MENU) return;
      const MENU = M12.MENU, i = MENU.findIndex(m => m && m.id === 'seed');
      if (i >= 0) {
        const TM = M12.TM, selId = TM && MENU[TM.sel | 0] && MENU[TM.sel | 0].id;
        MENU.splice(i, 1); M.n.seedHide++;
        if (TM) { let j = selId && selId !== 'seed' ? MENU.findIndex(m => m && m.id === selId) : MENU.findIndex(m => m && m.id === 'play'); TM.sel = j >= 0 ? j : 0; }
      }
      if (window.M21R) { M21R.seedbox = false; if (M21R.open) M21R.open = false; }   // nothing (pad, keys, m33) can open the box
    } catch (e) { fail('seed', e); }
  }
  if (!M.k.seed) { hideSeed(); setInterval(hideSeed, 250); }


  // ---------- 6) Blood Whip special: CRIMSON HARVEST (t350u, approved) ----------
  // Same targeting / cooldown as BLOOD TETHER (7 m, narrow cone, line of sight, up to 3 foes, 3.5 s).
  // Barbed crimson lashes hook each foe (21 + bleed), a heart-blood glyph swells on them, then 0.35 s later it
  // ERUPTS: blood geyser + floor ring, 3 splash in 1.3 m, and the blood streams back to your hand (heal 3 / foe, max 9, as before).
  // Single target = 24 total, same as the tether; the splash only adds when foes are bunched. Overlays only.
  const BH = M.bh = [];
  const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  function drawHeart(ctx, x, y, sc, a) {
    ctx.globalAlpha = a; const s = Math.max(1, Math.round(sc)), ox = x - 3.5 * s, oy = y - 3 * s;
    ctx.fillStyle = '#4a0008'; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART[r][c] === 'X') ctx.fillRect(ox + c * s - 1, oy + r * s - 1, s + 2, s + 2);
    ctx.fillStyle = '#ff1a3a'; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART[r][c] === 'X') ctx.fillRect(ox + c * s, oy + r * s, s, s);
    ctx.fillStyle = '#ffc0c8'; ctx.fillRect(ox + 1 * s, oy + 1 * s, s, s);
  }
  if (M.k.blood) {
    M.blood = function (H) {
      const { S, f, hurt, alive, losTo } = H; H.cnt('w35_harvest');
      const L = [];
      for (const e of G.enemies) { if (!alive(e)) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > 7) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - P.ang), Math.cos(Math.atan2(dy, dx) - P.ang))); if (da > 0.62 || !losTo(P.x, P.y, e.x, e.y)) continue; L.push([d, e]); }
      L.sort((a, b) => a[0] - b[0]); const tg = L.slice(0, 3).map(q => q[1]);
      let i = 0; for (const e of tg) { hurt(e, 21, { heavy: i === 0 ? 1 : 0 }, { src: 'whip', col: S.col, kb: 0.4 }); if (typeof addBleed === 'function') try { addBleed(e, 3); } catch (er) { } H.burst(e.x, e.y, e.z + e.h * 0.6, H.low() ? 5 : 8, [255, 30, 50], 3, 0.35, 'blood'); i++; }
      if (!tg.length) { H.spawn({ kind: 'crack', key: 'blood', x: P.x + f.x * 4, y: P.y + f.y * 4, z: P.z + 1.05, dx: f.x, dy: f.y, life: 0.4, col: S.col, rgb: S.rgb, len: 4 }); return; }
      H.lite(tg[0].x, tg[0].y, 4.5, [1, 0.15, 0.2], 1.6, 0.35); H.shake(4);
      BH.push({ t: 0, tg: tg.map(e => ({ e, x: e.x, y: e.y, z: e.z + e.h * 0.6, h: e.h, popped: false })), H, heal: Math.min(9, tg.length * 3), healed: 0, ph: Math.random() * 6 });
    };
    const POP = 0.35, LIFE = 1.3;
    function stepBH(dt) {
      for (let j = BH.length - 1; j >= 0; j--) {
        const b = BH[j]; b.t += dt; const H = b.H;
        for (const q of b.tg) { if (H.alive(q.e)) { q.x = q.e.x; q.y = q.e.y; q.z = q.e.z + q.e.h * 0.6; }
          if (!q.popped && b.t >= POP) { q.popped = true; const fz = floorAt(q.x, q.y);
            for (const e of G.enemies) { if (!H.alive(e) || Math.hypot(e.x - q.x, e.y - q.y) > 1.3 + (e.r || 0.4)) continue; H.hurt(e, 3, { heavy: 0 }, { src: 'whip', col: '#ff2040', kb: 1.2, noHeavy: 1 }); }
            H.burst(q.x, q.y, fz + 0.2, H.low() ? 10 : 18, [200, 10, 30], 5.5, 0.6, 'blood'); H.burst(q.x, q.y, q.z, H.low() ? 4 : 8, [255, 120, 140], 3, 0.4, 'spark');
            for (let n = 0; n < (H.low() ? 6 : 10); n++) H.P_({ k: 'blood', x: q.x + (Math.random() - 0.5) * 0.3, y: q.y + (Math.random() - 0.5) * 0.3, z: fz + 0.1, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2, vz: 4 + Math.random() * 4, size: 0.06, col: RGB(180 + (Math.random() * 60 | 0), 0, 20), life: 0.7 + Math.random() * 0.3, g: 1 });
            H.fx({ k: 'ring', x: q.x, y: q.y, z: fz + 0.08, sz: 2.6, col: [255, 30, 50], life: 0.45 });
            H.lite(q.x, q.y, 4, [1, 0.12, 0.18], 1.8, 0.3); H.shake(5); H.snd('c2_blood_burst', 0.7, 'gib', 0.4); }
          if (q.popped && b.t < LIFE - 0.15 && Math.random() < dt * 14) { const hp = { x: P.x + Math.cos(P.ang) * 0.55, y: P.y + Math.sin(P.ang) * 0.55, z: P.z + 1.05 }; const u = Math.random();
            H.P_({ k: 'blood', x: q.x + (hp.x - q.x) * u, y: q.y + (hp.y - q.y) * u, z: q.z + (hp.z - q.z) * u, vx: (hp.x - q.x) * 1.1, vy: (hp.y - q.y) * 1.1, vz: 0.3, size: 0.05, col: RGB(255, 40, 70), life: 0.3 }); } }
        if (b.t >= POP) { const want = b.heal * Math.min(1, (b.t - POP) / (LIFE - POP - 0.1)), give = want - b.healed; if (give >= 1) { b.healed += Math.floor(give); H.heal(Math.floor(give)); } }
        if (b.t >= LIFE) { if (b.healed < b.heal) H.heal(b.heal - b.healed); BH.splice(j, 1); }
      }
    }
    const H35alive = (b, q) => !!(q.e && q.e.alive && !q.e.hidden);
    function drawBH(ctx, cam) {
      if (!BH.length) return;
      ctx.save();
      for (const b of BH) {
        const t = b.t, sx = W * 0.3, sy = H;
        for (const q of b.tg) {
          const c = project(cam, q.x, q.y, q.z); if (!c || c.d < 0.3) continue;
          if (t < LIFE - 0.05 && (t < POP || H35alive(b, q))) {   // barbed lash: dark outer, hot core, hooked barbs (thins to a pulsing drain line after the pop)
            const k = Math.min(1, t / 0.06), ex = sx + (c.x - sx) * k, ey = sy + (c.y - sy) * k, mx = (sx + ex) / 2 + Math.sin(t * 30 + b.ph) * 8, my = (sy + ey) / 2 + 14;
            const al = t > POP ? Math.max(0, 0.75 - (t - POP) / (LIFE - POP) * 0.75) * (0.7 + 0.3 * Math.sin(t * 26)) : 1;
            ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
            ctx.globalAlpha = 0.75 * al; ctx.strokeStyle = '#3a0006'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
            ctx.globalAlpha = al; ctx.strokeStyle = '#d0102c'; ctx.lineWidth = 4; ctx.stroke();
            ctx.strokeStyle = '#ff8090'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.strokeStyle = '#ffd0d6'; ctx.lineWidth = 1;
            for (let j = 1; j < 7; j++) { const u = j / 7; if (u > k) break; const iu = 1 - u; const bx = iu * iu * sx + 2 * iu * u * mx + u * u * ex, by = iu * iu * sy + 2 * iu * u * my + u * u * ey;
              const tx = 2 * iu * (mx - sx) + 2 * u * (ex - mx), ty = 2 * iu * (my - sy) + 2 * u * (ey - my), tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, bl = 4 + 2 * (j % 2);
              ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + nx * bl - tx / tl * bl * 0.8, by + ny * bl - ty / tl * bl * 0.8); ctx.moveTo(bx, by); ctx.lineTo(bx - nx * bl - tx / tl * bl * 0.8, by - ny * bl - ty / tl * bl * 0.8); ctx.stroke(); }
          }
          if (t < POP) {   // heart swells on the hooked foe
            const sw = 1 + t / POP * 0.9 + Math.sin(t * 40) * 0.1, sc = Math.max(1, Math.min(4, c.s * 0.045)) * sw;
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.fillStyle = '#ff0020'; ctx.beginPath(); ctx.arc(c.x, c.y, 6 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.globalCompositeOperation = 'source-over'; drawHeart(ctx, Math.round(c.x), Math.round(c.y), sc, 1);
          } else if (t < POP + 0.45) {   // eruption flash + rising column
            const k = (t - POP) / 0.45, fz = floorAt(q.x, q.y), g = project(cam, q.x, q.y, fz), top = project(cam, q.x, q.y, fz + 0.5 + 2.2 * Math.min(1, k * 2.5));
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - k) * 0.8; ctx.fillStyle = '#ff2040';
            const R = Math.min(70, c.s * (0.25 + k * 0.9)); ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, Math.PI * 2); ctx.fill();
            if (g && top) { const w = Math.max(2, Math.min(26, g.s * 0.12 * (1 - k * 0.6))); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = '#8a0012'; ctx.fillRect(g.x - w / 2, top.y, w, g.y - top.y); ctx.fillStyle = '#ff3050'; ctx.fillRect(g.x - w / 4, top.y, Math.max(1, w / 2), g.y - top.y); }
          }
        }
      }
      ctx.restore();
    }
    poll(() => {
      if (!window.M22C || !M22C.WH || !M22C.WH.blood || typeof update !== 'function' || typeof drawSlashes !== 'function') return false;
      M22C.WH.blood.nm = 'CRIMSON HARVEST'; M.n.bloodNm = 1;
      const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { if (G.state === 'play' && !G.paused && BH.length) stepBH(Math.min(0.05, dt || 0)); } catch (e) { fail('bh', e); } return r; }; for (const x of Object.keys(_u)) update[x] = _u[x];
      const _d = drawSlashes; drawSlashes = function (ctx, cam) { const r = _d.apply(this, arguments); try { drawBH(ctx, cam); } catch (e) { fail('bhd', e); } return r; }; for (const x of Object.keys(_d)) drawSlashes[x] = _d[x];
      return true;
    }, 300);
  }


  // ---------- 7) gargoyle redraw (t348u "look like rabbits"): same 44x58 size, palette, shading and outline as m34 ----------
  const clamp8 = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  const pk = (r, g, b, a) => (((a === undefined ? 255 : a) << 24) | (clamp8(b) << 16) | (clamp8(g) << 8) | clamp8(r)) >>> 0;
  const rng = s => { s = (s >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  function mask(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const P_ = id => { x.fillStyle = 'rgb(' + id + ',0,0)'; x.strokeStyle = x.fillStyle; };
    draw(x, P_); const im = x.getImageData(0, 0, w, h).data, id = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) if (im[i * 4 + 3] >= 128) id[i] = im[i * 4];
    return { w, h, id };
  }
  function shade(m, ramps, o) {
    o = o || {}; const { w, h, id } = m, d = new Uint32Array(w * h), R = rng(o.seed || 7);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : id[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = id[y * w + x]; if (!p) continue; const rp = ramps[p]; if (!rp) continue;
      const tl = at(x - 1, y) !== p || at(x, y - 1) !== p, br = at(x + 1, y) !== p || at(x, y + 1) !== p;
      let t = tl && !br ? 3 : br && !tl ? 0 : (((x + y) & 1) && R() < 0.35 ? 1 : 2) - (y > h * 0.7 && R() < 0.4 ? 1 : 0);
      if (rp.flat) t = 2; if (t < 0) t = 0;
      const c = rp[Math.min(rp.length - 1, t)], n = o.noise ? (R() - 0.5) * o.noise : 0;
      d[y * w + x] = pk(c[0] + n, c[1] + n, c[2] + n, rp.em ? 250 : 255);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (id[y * w + x]) continue;
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) d[y * w + x] = pk(18, 10, 24, 251);
    }
    return { w, h, d };
  }
  const STONE = [[54, 50, 64], [82, 78, 94], [112, 108, 126], [150, 146, 166]];
  const STONE2 = [[44, 40, 54], [66, 62, 78], [92, 88, 106], [124, 120, 140]];
  const BONE = [[110, 100, 80], [160, 150, 122], [200, 190, 160], [232, 226, 200]];
  const EMRED = Object.assign([[170, 30, 30], [210, 50, 40], [250, 80, 60], [255, 140, 110]], { em: 1, flat: 1 });
  const DARK = Object.assign([[16, 8, 14], [22, 10, 18], [26, 12, 20], [30, 14, 24]], { flat: 1 });
  function gargTex() {
    return shade(mask(44, 58, (x, P_) => {
      // bat wings behind: spread up and out, scalloped lower edge
      P_(3);
      x.beginPath(); x.moveTo(16, 25); x.lineTo(5, 3); x.lineTo(6, 11); x.lineTo(1, 13); x.lineTo(4, 19); x.lineTo(0, 22); x.lineTo(5, 27); x.lineTo(2, 31); x.lineTo(10, 33); x.lineTo(15, 35); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(28, 25); x.lineTo(39, 3); x.lineTo(38, 11); x.lineTo(43, 13); x.lineTo(40, 19); x.lineTo(44, 22); x.lineTo(39, 27); x.lineTo(42, 31); x.lineTo(34, 33); x.lineTo(29, 35); x.closePath(); x.fill();
      // wing bones
      P_(1); x.lineWidth = 1.2;
      for (const [a, b] of [[[15, 25], [5, 4]], [[15, 27], [1, 14]], [[15, 29], [0, 22]], [[29, 25], [39, 4]], [[29, 27], [43, 14]], [[29, 29], [44, 22]]]) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
      // hunched torso + crouched haunches + forearms on the knees
      P_(2);
      x.beginPath(); x.ellipse(22, 32, 9, 8.5, 0, 0, 7); x.fill();
      x.beginPath(); x.ellipse(13.5, 40, 5.5, 5, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(30.5, 40, 5.5, 5, 0, 0, 7); x.fill();
      x.fillRect(15, 33, 4, 10); x.fillRect(25, 33, 4, 10);
      // clawed feet gripping the plinth edge
      for (const fx0 of [8, 15, 25, 32]) { x.beginPath(); x.moveTo(fx0, 44); x.lineTo(fx0 + 4, 44); x.lineTo(fx0 + 3, 48); x.lineTo(fx0 + 2, 46); x.lineTo(fx0 + 1, 48); x.closePath(); x.fill(); }
      // head thrust low and forward, heavy brow
      x.beginPath(); x.ellipse(22, 21, 7, 5.5, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(14, 18); x.lineTo(22, 15.5); x.lineTo(30, 18); x.lineTo(28, 20); x.lineTo(16, 20); x.closePath(); x.fill();
      // muzzle / snout
      x.beginPath(); x.ellipse(22, 25.5, 4.5, 3.2, 0, 0, 7); x.fill();
      // short ram horns curling out and back (no tall ear spikes)
      P_(1); x.lineWidth = 2.4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(17, 17); x.quadraticCurveTo(11, 12, 9.5, 17); x.quadraticCurveTo(9, 20, 12, 20); x.stroke();
      x.beginPath(); x.moveTo(27, 17); x.quadraticCurveTo(33, 12, 34.5, 17); x.quadraticCurveTo(35, 20, 32, 20); x.stroke();
      // open snarl + fangs
      P_(5); x.beginPath(); x.moveTo(18.5, 26); x.lineTo(25.5, 26); x.lineTo(24, 28.5); x.lineTo(20, 28.5); x.closePath(); x.fill();
      P_(6); x.fillRect(19, 26, 1, 2); x.fillRect(24, 26, 1, 2); x.fillRect(21, 28, 2, 1);
      // slanted glowing eyes under the brow
      P_(4); x.fillRect(17, 20, 3, 1); x.fillRect(18, 21, 2, 1); x.fillRect(24, 20, 3, 1); x.fillRect(24, 21, 2, 1);
      // plinth
      P_(1); x.fillRect(3, 47, 38, 11);
    }), { 1: STONE2, 2: STONE, 3: STONE2, 4: EMRED, 5: DARK, 6: BONE }, { seed: 11, noise: 14 });
  }
  M.gargTex = gargTex;
  if (M.k.garg) {
    let G35 = null;
    const swapGarg = () => { try { if (typeof Engine === 'undefined' || !Engine.tex) return; const t = Engine.tex.m34_garg; if (!t || t._m35) return; M.gargOld = t; G35 = G35 || Object.assign(gargTex(), { _m35: 1 }); Engine.tex.m34_garg = G35; try { if (typeof SPANS !== 'undefined' && SPANS) delete SPANS.m34_garg; if (typeof CORE !== 'undefined' && CORE) delete CORE.m34_garg; if (Engine.masks) delete Engine.masks.m34_garg; } catch (e2) { } M.n.garg = (M.n.garg || 0) + 1; } catch (e) { fail('garg', e); } };
    setInterval(swapGarg, 300); swapGarg();
  }

  // ---------- render hook (outermost: m35 loads last) ----------
  if (M.k.glass) poll(() => {
    if (typeof render !== 'function' || !window.M21F) return false;
    const _r = render;
    render = function () { if (G && G.state !== 'title') unswap(); return _r.apply(this, arguments); };
    for (const x of Object.keys(_r)) render[x] = _r[x];
    return true;
  }, 300);
})();

// ---------- m35 slow-mo option (opt-in; default keeps the designed slow-motion) ----------
(function () {
  if (!window.M35 || !M35.on) return;
  const m = /[?&]m35slowmo=(0|off|lite|half)(&|$)/.exec(location.search); if (!m) return;
  const f = (m[1] === 'lite' || m[1] === 'half') ? 0.5 : 0; M35.slowmo = f;
  const hook = () => {
    if (typeof G === 'undefined' || !G) return false;
    let cur = +G.slow || 0;
    try { Object.defineProperty(G, 'slow', { configurable: true, enumerable: true, get() { return cur; }, set(v) { v = +v || 0; cur = v > cur ? cur + (v - cur) * f : v; } }); } catch (e) { M35.err.push('slowmo: ' + e.message); }
    return true;
  };
  if (!hook()) { const id = setInterval(() => { if (hook()) clearInterval(id); }, 100); }
})();
