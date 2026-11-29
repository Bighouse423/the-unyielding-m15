// ===== m25: gameplay bug + consistency sweep. Same game, same look, same numbers; stuck spots and leaks fixed.
// Master kill: ?m25=0. Per item:
//   ?m25rooms=0   floors: a chamber the template walled off completely (enemies, vials and sometimes the secret inside)
//                 gets one doorway to its reachable neighbour, in the template's own doorway style (no RNG used)
//   ?m25pick=0    floors: a vial/mana placed before a secret vault's wall went up was sealed inside that wall; it now sits
//                 on the nearest free floor cell instead
//   ?m25secret=0  floor secret rooms: a cracked wall whose only approach cell later became a pillar is reachable again
//                 (the pillar on that one cell is cleared; built inside the seeded template, so no RNG is consumed)
//   ?m25flow=0    enemy path field no longer routes walkers up ledges taller than their 0.33 step
//                 (they used to press into the ledge forever; now they take the stairs/ramp, or hold if there is none)
//   ?m25ledge=0   walkers no longer stroll off a ledge into a chasm/void on their own (knockback still drops them in)
//   ?m25proj=0    enemy shots test the path they travel each frame, not just where they land (no corner clipping)
//   ?m25throw=0   a charged throw in flight at Save & Quit no longer follows you into Continue / New Run (empty hand)
//   ?m25menu=0    title: CONTINUE always sits right under NEW RUN (it landed under ENTER SEED after a reload)
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m25') === '0';
  const k = n => !off && Q.get('m25' + n) !== '0';
  const M = window.M25 = { on: !off, k: { rooms: k('rooms'), pick: k('pick'), secret: k('secret'), flow: k('flow'), ledge: k('ledge'), proj: k('proj'), throw: k('throw'), menu: k('menu') },
    n: { pick: 0, pickFail: 0, rooms: 0, roomsFail: 0, secret: 0, secretFail: 0, ledge: 0, proj: 0, throw: 0, menu: 0 }, err: [] };
  function fail(t, e) { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message ? e.message : e)); }
  M.doors = []; M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(0, 5) });
  if (off) return;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];


  // ---------- 0. floors: no sealed chambers ----------
  function fixRooms(L, K) {
    const FL = window.M20 && M20.FL; if (!L || !FL || !L.start) return;
    const bars = L.bars || [], barSet = new Set(bars.map(b => b[1] * MW + b[0]));
    const keep = new Set(); // secret vaults + their walls stay as they are
    for (const s of (L.secrets || [])) if (s.box) for (let y = s.box[1] - 1; y <= s.box[3]; y++) for (let x = s.box[0] - 1; x <= s.box[2]; x++) keep.add(y * MW + x);
    for (const c of (L.cracks || [])) keep.add(c.y * MW + c.x);
    for (let pass = 0; pass < 6; pass++) {
      const D = FL.reach(L.start.x, L.start.y, bars), N = MW * MH, comp = new Int32Array(N).fill(-1); const comps = [];
      for (let i = 0; i < N; i++) {
        if (SOLID[i] || D[i] >= 0 || comp[i] >= 0 || FH[i] < -0.9 || keep.has(i)) continue;
        const id = comps.length, q = [i]; comp[i] = id; const cells = [];
        while (q.length) { const j = q.pop(); cells.push(j); const x = j % MW, y = (j / MW) | 0;
          for (const [dx, dy] of NB) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const n = ny * MW + nx;
            if (SOLID[n] || comp[n] >= 0 || D[n] >= 0 || FH[n] < -0.9 || keep.has(n) || Math.abs(FH[n] - FH[j]) > 0.55) continue; comp[n] = id; q.push(n); } }
        comps.push(cells);
      }
      const big = comps.map((c, id) => [c, id]).filter(([c]) => c.length >= 12); if (!big.length) return;
      let opened = 0;
      for (const [cells, id] of big) {
        let best = null, bs = -1;
        for (let w = 0; w < N; w++) {
          if (!SOLID[w] || keep.has(w) || barSet.has(w)) continue; const x = w % MW, y = (w / MW) | 0; if (!K.inb(x, y)) continue;
          for (const [dx, dy] of [[1, 0], [0, 1]]) {
            const a = (y - dy) * MW + (x - dx), b = (y + dy) * MW + (x + dx); if (a < 0 || b >= N) continue;
            let r = -1, u = -1; if (D[a] >= 0 && comp[b] === id) { r = a; u = b; } else if (D[b] >= 0 && comp[a] === id) { r = b; u = a; } else continue;
            if (SOLID[r] || SOLID[u] || Math.abs(FH[r] - FH[u]) > 0.33 || FH[r] < -0.9) continue;
            const sc = (FH[r] >= -0.05 ? 4 : 0) + (FH[u] >= -0.05 ? 4 : 0) + (WT[w] === 3 ? 0 : 1);
            if (sc > bs) { bs = sc; best = [w, r, u, dx, dy]; }
          }
        }
        if (!best) { M.n.roomsFail++; continue; }
        const [w, r, u, dx, dy] = best, x = w % MW, y = (w / MW) | 0, fh = Math.max(FH[r], FH[u]), ch = Math.min(CH[r], CH[u]) || 3.2, ft = L.water ? 1 : FT[r];
        K.open(x, y, fh, ch, ft, false);
        // a second cell along the wall, like the template's own two-wide doorways
        const sx = x + dy, sy = y + dx, s2 = sy * MW + sx;
        if (K.inb(sx, sy) && SOLID[s2] && !keep.has(s2) && !barSet.has(s2)) { const a2 = s2 - (dy * MW + dx), b2 = s2 + (dy * MW + dx); if (!SOLID[a2] && !SOLID[b2] && Math.abs(FH[a2] - FH[b2]) <= 0.33) K.open(sx, sy, fh, ch, ft, false); }
        M.n.rooms++; if (M.doors.length < 40) M.doors.push([x, y, dx, dy]); opened++; break; // recompute reach before the next one
      }
      if (!opened) return;
    }
  }

  // ---------- 0b. floors: no pickups sealed in walls ----------
  function fixPicks(L) {
    if (!L || !L.pickups) return; const crack = new Set((L.cracks || []).map(c => c.y * MW + c.x));
    for (const p of L.pickups) {
      const c = cellAt(p.x, p.y); if (c < 0 || !SOLID[c] || crack.has(c)) continue;
      const x0 = Math.floor(p.x), y0 = Math.floor(p.y); let best = null, bd = 1e9;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) continue; const i = y * MW + x;
        if (SOLID[i] || FH[i] < -0.05 || (L.pickups.some(q => q !== p && cellAt(q.x, q.y) === i))) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [x, y]; } }
      if (!best) { M.n.pickFail++; continue; }
      p.x = best[0] + 0.5; p.y = best[1] + 0.5; M.n.pick++;
    }
  }
  // ---------- 1. floor secrets: clear a pillar that seals the only approach to a cracked wall ----------
  function fixSecrets(L, K) {
    const FL = window.M20 && M20.FL; if (!L || !L.cracks || !FL) return;
    const bars = L.bars || [], barSet = new Set(bars.map(b => b[1] * MW + b[0]));
    const crackSet = new Set(L.cracks.map(c => c.y * MW + c.x));
    let D = null;
    for (const c of L.cracks) {
      if (!(c.room <= -10) || c.m20fh === undefined) continue;
      const s = L.secrets && L.secrets[-10 - c.room]; if (!s || !s.box) continue;
      const bx = (s.box[0] + s.box[2]) / 2, by = (s.box[1] + s.box[3]) / 2;
      let dx = 0, dy = 0; if (Math.abs(bx - (c.x + 0.5)) > Math.abs(by - (c.y + 0.5))) dx = bx > c.x + 0.5 ? 1 : -1; else dy = by > c.y + 0.5 ? 1 : -1;
      const ox = c.x - dx, oy = c.y - dy; if (!K.inb(ox, oy)) continue; const oi = oy * MW + ox;
      if (!D) D = FL.reach(L.start.x, L.start.y, bars);
      if (!SOLID[oi] && D[oi] >= 0) continue; // approach is fine
      if (!SOLID[oi] || crackSet.has(oi) || barSet.has(oi)) { M.n.secretFail++; continue; }
      // a reachable neighbour of the blocked approach cell at the same floor height
      let src = -1;
      for (const [ax, ay] of NB) { const nx = ox + ax, ny = oy + ay; if (nx === c.x && ny === c.y) continue; if (!K.inb(nx, ny)) continue; const j = ny * MW + nx; if (!SOLID[j] && D[j] >= 0 && Math.abs(FH[j] - c.m20fh) <= 0.34) { src = j; break; } }
      if (src < 0) { M.n.secretFail++; continue; }
      K.open(ox, oy, FH[src], CH[src], FT[src], SKY[src]);
      M.n.secret++; D = null;
    }
  }
  // only touch the layout FL.build is going to keep (it retries a new seed when the tough spot / reward / exits are cut off),
  // so every seed still picks exactly the same floor layout it did in m24
  function accepted(L) {
    const FL = M20.FL; if (!L || !L.start) return false;
    const D = FL.reach(L.start.x, L.start.y, L.bars);
    const need = [L.tough && [L.tough.cx, L.tough.cy], L.reward, L.fwd, L.back].filter(Boolean);
    return need.every(p => D[((p[1] | 0) * MW + (p[0] | 0))] >= 0);
  }
  function hookTpl() {
    const FL = window.M20 && M20.FL; if (!FL || !FL.tpl || FL.tpl._m25) return;
    for (const name of Object.keys(FL.tpl)) {
      const t = FL.tpl[name]; if (typeof t !== 'function' || t._m25) continue;
      const w = function (R, def, K) { const L = t.apply(this, arguments); if (!accepted(L)) return L; if (M.k.rooms) { try { fixRooms(L, K || FL.kit); } catch (e) { fail('rooms', e); } } if (M.k.secret) { try { fixSecrets(L, K || FL.kit); } catch (e) { fail('secret', e); } } if (M.k.pick) { try { fixPicks(L); } catch (e) { fail('pick', e); } } return L; };
      w._m25 = 1; FL.tpl[name] = w;
    }
    Object.defineProperty(FL.tpl, '_m25', { value: 1, enumerable: false });
  }
  if (M.k.secret || M.k.rooms || M.k.pick) { try { hookTpl(); } catch (e) { fail('tpl', e); } }

  // ---------- 2. path field: walkers cannot climb more than their step ----------
  if (M.k.flow && typeof updateFlow === 'function') {
    updateFlow = function () {
      const pc = cellAt(P.x, P.y); if (pc === flowCell && flowT > 0) return; flowCell = pc; flowT = 0.4;
      FLOW = new Int16Array(MW * MH).fill(-1);
      if (pc < 0) return;
      const q = [pc]; FLOW[pc] = 0; let h = 0;
      while (h < q.length) {
        const c = q[h++]; const cx = c % MW, cy = (c / MW) | 0, d = FLOW[c];
        for (const [ox, oy] of NB) {
          const nx = cx + ox, ny = cy + oy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
          const n = ny * MW + nx; if (FLOW[n] >= 0 || SOLID[n]) continue;
          if (FH[n] - FH[c] > 0.35) continue;  // (as before) no hopping down from the far side
          if (FH[c] - FH[n] > 0.35) continue;  // m25: and no climbing what a 0.33 step can't climb
          if (FH[n] < -1) continue;
          FLOW[n] = d + 1; q.push(n);
        }
      }
    };
  }

  // ---------- 3. walkers don't walk into chasms on their own ----------
  if (M.k.ledge && typeof moveEntity === 'function') {
    const _me = moveEntity;
    const guarded = o => o && o !== P && o.d && o.alive && !o.d.fly && !o.d.phase && !o.d.boss && !(Math.abs(o.kbx || 0) + Math.abs(o.kby || 0) > 0.01);
    moveEntity = function (o, dx, dy, r, step, flying) {
      if (flying || !guarded(o)) return _me.apply(this, arguments);
      const c0 = cellAt(o.x, o.y); if (c0 < 0 || FH[c0] < -1) return _me.apply(this, arguments);
      const x0 = o.x, y0 = o.y;
      const hit = _me.call(this, o, dx, dy, r, step, flying);
      const c1 = cellAt(o.x, o.y); if (c1 < 0 || FH[c1] >= -1) return hit;
      o.x = x0; o.y = y0; M.n.ledge++;
      _me.call(this, o, dx, 0, r, step, flying); const cx = cellAt(o.x, o.y); if (cx < 0 || FH[cx] < -1) { o.x = x0; o.y = y0; }
      else return true;
      _me.call(this, o, 0, dy, r, step, flying); const cy = cellAt(o.x, o.y); if (cy < 0 || FH[cy] < -1) { o.x = x0; o.y = y0; }
      return true;
    };
  }

  // ---------- 4. enemy shots: no corner clipping ----------
  if (M.k.proj && typeof updateProjectiles === 'function') {
    const _up = updateProjectiles;
    updateProjectiles = function (dt) {
      try {
        if (G && G.projectiles && dt > 0) for (const p of G.projectiles) {
          if (p.dead || !(p.life > dt)) continue;
          const ex = p.x + p.vx * dt, ey = p.y + p.vy * dt, ez = p.z + p.vz * dt;
          const ce = cellAt(ex, ey); if (ce < 0 || SOLID[ce] || FH[ce] > ez) continue; // the game already stops it there
          // walk every grid cell the segment touches (exact DDA); stop at the first wall / raised floor
          const dx = ex - p.x, dy = ey - p.y; let cx = Math.floor(p.x), cy = Math.floor(p.y); const tx = Math.floor(ex), ty = Math.floor(ey);
          if (cx === tx && cy === ty) continue;
          const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
          const ddx = dx !== 0 ? Math.abs(1 / dx) : 1e9, ddy = dy !== 0 ? Math.abs(1 / dy) : 1e9;
          let mx = dx !== 0 ? (dx > 0 ? (cx + 1 - p.x) : (p.x - cx)) * ddx : 1e9, my = dy !== 0 ? (dy > 0 ? (cy + 1 - p.y) : (p.y - cy)) * ddy : 1e9;
          for (let g = 0; g < 64 && !(cx === tx && cy === ty); g++) {
            let t; if (mx < my) { t = mx; mx += ddx; cx += sx; } else { t = my; my += ddy; cy += sy; }
            if (t > 1) break;
            const c = (cx < 0 || cy < 0 || cx >= MW || cy >= MH) ? -1 : cy * MW + cx, z = p.z + p.vz * dt * t;
            if (c < 0 || SOLID[c] || FH[c] > z) {
              const len = Math.hypot(dx, dy) || 1; let f = t;
              for (const e of [0.01, 0.002, 0.0004, 0.00005]) { f = t + e / len; if (cellAt(p.x + dx * f, p.y + dy * f) === c) break; } // just inside the blocking cell
              p.x = p.x + dx * f - p.vx * dt; p.y = p.y + dy * f - p.vy * dt; p.z = p.z + p.vz * dt * f - p.vz * dt; M.n.proj++; break;
            }
          }
        }
      } catch (e) { fail('proj', e); }
      return _up.apply(this, arguments);
    };
  }

  // ---------- 5. no thrown weapon carried across Save & Quit ----------
  function clearThrow() { try { if (window.M22C && M22C.clear && (M22C.empty || (typeof P !== 'undefined' && P.c2empty) || M22C.live)) { M22C.clear(); M.n.throw++; } } catch (e) { fail('throw', e); } }
  function hookNG() {
    if (typeof newGame !== 'function' || newGame._m25) return;
    const _ng = newGame; newGame = function () { clearThrow(); return _ng.apply(this, arguments); }; newGame._m25 = 1;
  }
  if (M.k.throw) {
    hookNG();
    if (typeof newRun === 'function' && !newRun._m25) { const _nr = newRun; newRun = function () { clearThrow(); return _nr.apply(this, arguments); }; newRun._m25 = 1; }
  }

  // ---------- 6. title: CONTINUE right under NEW RUN ----------
  function menuOrder() {
    const MENU = window.M12 && M12.MENU; if (!MENU) return;
    const ci = MENU.findIndex(m => m && m.id === 'cont'), pi = MENU.findIndex(m => m && m.id === 'play');
    if (ci < 0 || pi < 0 || ci === pi + 1) return;
    const TM = M12.TM, selId = TM && MENU[TM.sel | 0] && MENU[TM.sel | 0].id;
    const row = MENU.splice(ci, 1)[0]; MENU.splice(MENU.findIndex(m => m && m.id === 'play') + 1, 0, row);
    if (TM && selId) { const j = MENU.findIndex(m => m && m.id === selId); if (j >= 0) TM.sel = j; }
    M.n.menu++;
  }
  if (M.k.menu) {
    const tick = () => { try { if (typeof G === 'undefined' || G.state === 'title') menuOrder(); } catch (e) { fail('menu', e); } };
    setInterval(tick, 400); addEventListener('load', tick); tick();
  }
  M.menuOrder = menuOrder;
})();
