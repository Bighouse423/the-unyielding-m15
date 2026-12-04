'use strict';
// ===== m52 (t454u: wall-clipping + Lich King targets + m52-score polish) =====
// 1) m52wall: robust per-frame wall clearance for every enemy (solid cells, raised blocks, closed doors), validated spawns with
//    relocation, specters never linger inside stone. Spawns / summons / knockback / pulls / teleports all end inside the same net.
// 2) m52lich: the three Phylactery crystals sit in clear space (the old ones hugged the two side pillars).
// 3) m52ui: no glyphs the pixel font cannot draw (em dash etc.), the specials hint folds into the charge tip,
//    typography + specials-hint fold (toast-queue caps and the m51pub shim warning are deferred).
// Kill switches: ?m52wall=0  ?m52lich=0  ?m52ui=0  ?m52=0 (all). No balance / hand-pose / weapon-pixel changes.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const OFF = z('m52');
  const WALL = !OFF && !z('m52wall'), LICH = !OFF && !z('m52lich'), UI = !OFF && !z('m52ui');
  const M = window.M52 = {
    on: !OFF, wall: WALL, lich: LICH, ui: UI,
    n: { push: 0, reloc: 0, spawn: 0, spawnReloc: 0, ghost: 0, fail: 0, glyph: 0, tipfold: 0, hintHeld: 0, phyl: 0, shim: 0 },
    err: [], log: [], hooked: {}
  };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  const note = o => { if (M.log.length < 40) M.log.push(o); };
  if (OFF) return;

  // ---------------------------------------------------------------- 1) wall clearance
  // "blocking" for an enemy = what blocked() would refuse: solid cells, off-map, raised blocks above its step (ground), tall
  // blocks at its body height (flyers). Closed doors are solid cells, so they count too.
  function blk(cx, cy, e) {
    if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) return true;
    const i = cy * MW + cx; if (SOLID[i]) return true;
    if (e.d.fly) return FH[i] > e.z + 0.5 * e.h;
    return FH[i] > e.z + 0.35;
  }
  // how far its body wants to stay from stone (sprite half-width, capped so it still fits a 1-wide corridor)
  function rvOf(e) {
    const rm = e.r * 0.8;
    if (e.r >= 0.6) return Math.min(rm, 0.62);
    return Math.min(0.47, Math.max(rm, 0.34 * (e.w || 0)));
  }
  // distance from (x,y) to the nearest blocking cell (0 if inside one)
  function clearAt(e, x, y) {
    const ix = Math.floor(x), iy = Math.floor(y); let best = 9;
    for (let cy = iy - 1; cy <= iy + 1; cy++) for (let cx = ix - 1; cx <= ix + 1; cx++) {
      if (!blk(cx, cy, e)) continue;
      const nx = Math.max(cx, Math.min(cx + 1, x)), ny = Math.max(cy, Math.min(cy + 1, y));
      const d = Math.hypot(x - nx, y - ny); if (d < best) best = d;
    }
    return best;
  }
  // net push out of every blocking neighbour (opposite walls cancel, so a corridor keeps you centred)
  function pushVec(e, rv) {
    const x = e.x, y = e.y, ix = Math.floor(x), iy = Math.floor(y);
    let pxp = 0, pxn = 0, pyp = 0, pyn = 0, inside = false;
    for (let cy = iy - 1; cy <= iy + 1; cy++) for (let cx = ix - 1; cx <= ix + 1; cx++) {
      if (!blk(cx, cy, e)) continue;
      const nx = Math.max(cx, Math.min(cx + 1, x)), ny = Math.max(cy, Math.min(cy + 1, y));
      const dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
      if (d < 1e-6) { inside = true; continue; }
      if (d >= rv) continue;
      const pen = rv - d, ux = dx / d * pen, uy = dy / d * pen;
      if (ux > pxp) pxp = ux; if (ux < pxn) pxn = ux; if (uy > pyp) pyp = uy; if (uy < pyn) pyn = uy;
    }
    return { x: pxp + pxn, y: pyp + pyn, inside };
  }
  // nearest legal resting point (cell centre) for e, searched in growing rings
  function freeSpot(e, maxR) {
    const ix = Math.floor(e.x), iy = Math.floor(e.y); let best = null, bd = 1e9;
    for (let r = 0; r <= maxR; r++) {
      for (let cy = iy - r; cy <= iy + r; cy++) for (let cx = ix - r; cx <= ix + r; cx++) {
        if (Math.max(Math.abs(cx - ix), Math.abs(cy - iy)) !== r) continue;
        if (blk(cx, cy, e)) continue;
        const i = cy * MW + cx; if (FH[i] < -1) continue;
        const px = cx + 0.5, py = cy + 0.5, d = Math.hypot(px - e.x, py - e.y);
        if (d < bd) { bd = d; best = [px, py, FH[i]]; }
      }
      if (best && r >= 1) break;
    }
    return best;
  }
  function relocate(e, why) {
    const s = freeSpot(e, 7);
    if (!s) { M.n.fail++; return false; }
    note({ k: 'reloc', why, t: e.type, from: [+e.x.toFixed(2), +e.y.toFixed(2)], to: [s[0], s[1]] });
    e.x = s[0]; e.y = s[1]; if (!e.d.fly) { e.z = s[2]; e.vz = 0; } e.kbx = e.kby = 0; M.n.reloc++; return true;
  }
  const skip = e => !e || typeof e.x !== 'number' || e.x < 0.5 || e.y < 0.5 || e.x > MW - 0.5 || e.y > MH - 0.5 || e.type === 'phyl' || e.m52ok === 0;
  // one resolve step. instant = full correction (spawns, teleports); otherwise capped so it reads as a slide, not a snap.
  function resolve(e, dt, instant) {
    if (skip(e)) return;
    const ci = cellAt(e.x, e.y);
    const ghost = !!e.d.phase;
    const inside = ci < 0 || blk(Math.floor(e.x), Math.floor(e.y), e);
    if (ghost) {   // specters drift through stone, but never settle in it
      if (inside) {
        e.m52in = (e.m52in || 0) + dt;
        const rest = e.state !== 'chase' && e.state !== 'strike' && e.state !== 'windup';
        if (e.m52in > (rest ? 0.25 : 1.6) || instant) { if (relocate(e, 'ghost')) { M.n.ghost++; e.m52in = 0; } }
      } else e.m52in = 0;
      return;
    }
    if (e.intangible && e.state === 'ceiling') return;
    if (inside) { relocate(e, 'inside'); return; }
    const rv = rvOf(e);
    if (rv <= 0.05) return;
    for (let it = 0; it < (instant ? 3 : 1); it++) {
      const pv = pushVec(e, rv);
      let mx = pv.x, my = pv.y; const m = Math.hypot(mx, my);
      if (m < 0.004) return;
      if (!instant) { const cap = 4.0 * Math.max(dt, 0.008); if (m > cap) { mx *= cap / m; my *= cap / m; } }
      const d0 = clearAt(e, e.x, e.y);
      let nx = e.x + mx, ny = e.y + my;
      if (clearAt(e, nx, ny) > d0 - 1e-6 && !blk(Math.floor(nx), Math.floor(ny), e)) { e.x = nx; e.y = ny; M.n.push++; continue; }
      // try each axis alone
      if (Math.abs(mx) > 1e-4 && clearAt(e, e.x + mx, e.y) >= d0 && !blk(Math.floor(e.x + mx), Math.floor(e.y), e)) { e.x += mx; M.n.push++; continue; }
      if (Math.abs(my) > 1e-4 && clearAt(e, e.x, e.y + my) >= d0 && !blk(Math.floor(e.x), Math.floor(e.y + my), e)) { e.y += my; M.n.push++; continue; }
      break;
    }
  }
  M.resolve = resolve; M.clearAt = clearAt; M.rvOf = rvOf; M.freeSpot = freeSpot;

  function hookWall() {
    if (!WALL) return true;
    if (typeof updateEnemy === 'function' && !updateEnemy._m52) {
      const _u = updateEnemy;
      updateEnemy = function (e, dt) {
        const r = _u.apply(this, arguments);
        try { if (M.wall) resolve(e, dt, false); } catch (er) { fail('resolve', er); }
        return r;
      };
      updateEnemy._m52 = 1; M.hooked.update = 1;
    }
    if (typeof makeEnemy === 'function' && !makeEnemy._m52) {
      const _m = makeEnemy;
      makeEnemy = function (type, x, y, opt) {
        const e = _m.apply(this, arguments);
        try { if (M.wall && !skip(e)) { const ox = e.x, oy = e.y; M.n.spawn++; resolve(e, 0.016, true); if (e.x !== ox || e.y !== oy) { M.n.spawnReloc++; if (e.d.fly === undefined || !e.d.fly) e.z = floorAt(e.x, e.y); } } } catch (er) { fail('spawn', er); }
        return e;
      };
      makeEnemy._m52 = 1; M.hooked.spawn = 1;
    }
    return !!(M.hooked.update && M.hooked.spawn);
  }

  // ---------------------------------------------------------------- 2) Lich King phylactery crystals
  // were (17.5,4.0) (33.5,4.0) (25.5,8.6): the first two sat on the corners of the pillars at (16,3) and (33,3) and half
  // vanished into them. Same count, same HP, same timing; just clear, open, visible positions.
  function fixLich() {
    if (!LICH || M.hooked.lich) return !!M.hooked.lich;
    try {
      if (typeof LK_PHYL === 'undefined' || !Array.isArray(LK_PHYL) || LK_PHYL.length !== 3) return false;
      M.lichOld = LK_PHYL.map(a => a.slice());
      LK_PHYL[0][0] = 18.5; LK_PHYL[0][1] = 5.0;
      LK_PHYL[1][0] = 31.5; LK_PHYL[1][1] = 5.0;
      M.hooked.lich = 1; M.n.phyl = 3; return true;
    } catch (e) { fail('lich', e); return false; }
  }

  // ---------------------------------------------------------------- 3) UI polish
  // 3a) pixel font: draw only 32..127. Map every common typographic glyph to an ASCII look-alike before it is drawn.
  const GLY = { '\u2014': '-', '\u2013': '-', '\u2212': '-', '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2026': '...', '\u00d7': 'x', '\u2022': '*', '\u00b7': '.', '\u2192': '>', '\u2190': '<', '\u00a0': ' ', '\u2191': '^', '\u2665': '<3', '\u2605': '*', '\u2020': '+', '\u00b0': 'o' };
  const BAD = /[^\x20-\x7e]/;
  function clean(s) {
    s = String(s);
    s = s.replace(/[^\x20-\x7e]/g, ch => { const g = GLY[ch]; if (g !== undefined) return g; const b = ch.normalize ? ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : ch; return /^[\x20-\x7e]*$/.test(b) ? b : ''; });
    return s;
  }
  M.clean = clean;
  function hookText() {
    if (!UI || typeof text !== 'function' || text._m52) return !!UI && typeof text === 'function';
    const _t = text;
    text = function (ctx, str) {
      if (M.ui && typeof str === 'string' && BAD.test(str)) { arguments[1] = clean(str); M.n.glyph++; }
      return _t.apply(this, arguments);
    };
    text._m52 = 1; for (const k of Object.keys(_t)) text[k] = _t[k]; M.hooked.text = 1; return true;
  }
  // card / blurb copy that already exists in the data (UPG[].desc, names) is cleaned at the source too, so wrapped-text
  // measuring (which counts characters) matches what is drawn
  function cleanData() {
    try {
      if (!UI || typeof UPG === 'undefined' || !Array.isArray(UPG)) return false;
      for (const u of UPG) { if (!u) continue; for (const k of ['desc', 'name', 'sub']) if (typeof u[k] === 'string' && BAD.test(u[k])) { u[k] = clean(u[k]); M.n.glyph++; } }
      return true;
    } catch (e) { fail('data', e); return false; }
  }

  // 3b) toast hook: fold the m51 specials hint into the existing charge tip so three tips never stack
  function hookToast() {
    if (!UI || typeof toast !== 'function' || toast._m52) return !!UI && typeof toast === 'function';
    const _toast = toast;
    toast = function (t1, t2, col, dur) {
      try {
        if (M.ui && typeof t1 === 'string') {
          if (/^NEW: CHARGED SPECIALS/.test(t1)) {
            t2 = 'Hold attack past the first charge until the flash and chime, then release. Hold the whip button to charge the whip.';
            if (typeof SAVE !== 'undefined') { SAVE.m51 = SAVE.m51 || {}; if (!SAVE.m51.specialHint) { SAVE.m51.specialHint = 1; if (typeof writeSave === 'function') try { writeSave(); } catch (e) { } } }
            if (window.M51) M51.hintShown = 1; M.tipSeen = 1; M.n.tipfold++;
          }
        }
      } catch (e) { fail('toast', e); }
      return _toast.call(this, t1, t2, col, dur);
    };
    toast._m52 = 1; for (const k of Object.keys(_toast)) toast[k] = _toast[k]; M.hooked.toast = 1; return true;
  }
  // m51's standalone hint would pop at 2.6 s, ahead of the two charge tips (4.2 s / 5.2 s) on a fresh save. Hold it back
  // until the tip has shown (the tip then carries the same words). A save that already saw the tips still gets the hint alone.
  M.tipAtLoad = null;
  function hintHold() {
    try {
      if (!UI || !window.M51 || typeof SAVE === 'undefined') return;
      if (M.tipAtLoad === null) M.tipAtLoad = !!(SAVE.m22c && SAVE.m22c.tip) || !!(SAVE.m51 && SAVE.m51.specialHint);
      if (!M.tipAtLoad && !M.tipSeen) { if (!M51.hintShown) { M51.hintShown = 1; M.heldHint = 1; M.n.hintHeld++; } }
    } catch (e) { fail('hint', e); }
  }

  function hookTick() {
    if (M.hooked.tick) return true;
    try { if (window.M9 && typeof M9.on === 'function') { M9.on('tick', () => { try { hintHold(); } catch (e) { fail('tick', e); } }); M.hooked.tick = 1; return true; } } catch (e) { fail('ontick', e); }
    return false;
  }

  try { hookWall(); fixLich(); hookText(); hookToast(); cleanData(); hookTick(); } catch (e) { fail('load', e); }
  const boot = setInterval(() => {
    try { hookWall(); fixLich(); hookText(); hookToast(); cleanData(); hookTick(); } catch (e) { fail('boot', e); }
  }, 80);
  setTimeout(() => { try { clearInterval(boot); hookWall(); fixLich(); hookText(); hookToast(); hookTick(); setInterval(() => { try { cleanData(); } catch (e) { } }, 2000); } catch (e) { } }, 4000);
})();
