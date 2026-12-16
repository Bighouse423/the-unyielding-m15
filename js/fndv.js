'use strict';
// ===== fndV: four new room kinds so stages repeat less (owner t663u "Make some new room types and boost the score").
// Runtime override only; no published file edited. Master ?fndV=0 = fndU exactly (no room carved, nothing below runs).
// Rooms are carved into solid rock AFTER newGame (spawns, swaps, flocks), from their own RNG fnv(seed:fndV:stage), so the stage's spawns, foes and
// every other cell stay as in fndU (samemap2: only the new rooms' cells + the reliquary secret count differ). Per kind (all ON):
//   ?fndVwalk=0   THE BROKEN WALK - a pit chamber crossed on single stepping stones that crumble 0.6 s after you land (fall = the
//                 usual 15 HP chasm hit, back to the ledge). Crossing raises a bridge back and leaves 8 shards + a blood vial.
//   ?fndVcrypt=0  THE SEALED CRYPT - step in and the door seals: two waves of this stage's own foes rise from the floor. Clear both
//                 and the door opens on 6 + stage shards and a blood vial. (Summoned foes: no extra drops; 90 s fail-safe unseal.)
//   ?fndVchapel=0 A QUIET CHAPEL - a small lit chapel with a grave and a candle. Stand still by it to light it: +30% max HP once
//                 and two short human lines (one per stage).
//   ?fndVreliq=0  THE HIDDEN RELIQUARY - a sealed room behind a plain-looking wall with a faint dust draft. Face the wall up close
//                 for a moment and it gives way. Counts as a stage secret (+10 shards via the normal secret rule) + a mana flask.
// Weapons, unlocks, bosses, menus, style, hidden walls and story text untouched.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndV');
  const K = { walk: !off && !z('fndVwalk'), crypt: !off && !z('fndVcrypt'), chapel: !off && !z('fndVchapel'), reliq: !off && !z('fndVreliq') };
  const M = window.FNDV = { on: !off, k: K, n: {}, err: [], v: 'fndVa' };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const fnv = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const mul = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const I = (x, y) => y * MW + x;
  const NAME = { walk: 'THE BROKEN WALK', crypt: 'THE SEALED CRYPT', chapel: 'A QUIET CHAPEL', reliq: 'THE HIDDEN RELIQUARY' };
  const TIP = { walk: "The stones won't hold you long. Jump.", crypt: 'The door seals behind you.', chapel: 'Stand still a moment.', reliq: '' };
  const SIZE = { walk: 5, crypt: 5, chapel: 4, reliq: 4 };
  const LORE = {
    1: ['A name cut into the stone: MARTA. Below it, a child\'s hand.', 'Someone kept this candle going for years. You light it again.'],
    2: ['Two names on one grave. The second was cut later, by a worse hand.', 'He outlived her by a long time. It shows.'],
    3: ['Soldiers\' boots, lined up in a row. Nobody came back for them.', 'You leave yours where they are. You still need them.'],
    4: ['A hunter\'s grave. His dog is buried at his feet.', 'They kept each other warm out there. That was enough.'],
    5: ['The bell-ringer\'s chapel. He rang for every death in the town.', 'Nobody rang for him. You light the candle instead.'],
    6: ['A gladiator\'s token, worn smooth by a thumb.', 'He fought to buy his sister back. The ledger says he never did.'],
    7: ['Flowers here, dried a long time. Someone still loved the witch once.', 'People are never only one thing.'],
    8: ['A collar on a nail. A name scratched under it: GOOD BOY.', 'Even down here, someone said that.'],
    9: ['A knight\'s vow, carved and then scratched out.', 'He kept it as long as he could. Most men don\'t.'],
    10: ['Your own name, half-finished. The mason stopped mid-letter.', 'Not today. You light the candle and go on.'],
  };
  const st = () => (typeof RUN !== 'undefined' && RUN.on && !RUN.hub) ? RUN.stage : 0;
  const inFloor = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const L = () => (typeof LEVEL !== 'undefined' && LEVEL && LEVEL.fndV && LEVEL.fndV.SOLID === SOLID) ? LEVEL.fndV : null;

  // ---------------- placement ----------------
  function reach() {
    const s = LEVEL.start; if (!s) return null; const seen = new Uint8Array(MW * MH), q = [I(Math.floor(s.x), Math.floor(s.y))]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const j = I(xx, yy); if (seen[j] || SOLID[j] || FH[j] < -0.5) continue; seen[j] = 1; q.push(j); } }
    return seen;
  }
  function blocked(V) { // cells near exp01 rooms, other fndV rooms, secrets, the boss arena
    const B = new Uint8Array(MW * MH), mark = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MH - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MW - 1, Math.ceil(x1)); x++) B[I(x, y)] = 1; };
    try { const E = LEVEL.exp01; if (E && E.undo) for (const i of E.undo.keys()) { const x = i % MW, y = (i / MW) | 0; mark(x - 1, y - 1, x + 1, y + 1); } } catch (e) { }
    for (const s of LEVEL.secrets || []) if (s.box) mark(s.box[0] - 2, s.box[1] - 2, s.box[2] + 2, s.box[3] + 2);
    const A = LEVEL.arena; if (A) mark(A.x0 - 4, A.y0 - 4, A.x1 + 4, A.y1 + 4);
    if (LEVEL.boss) mark(LEVEL.boss.x - 5, LEVEL.boss.y - 5, LEVEL.boss.x + 5, LEVEL.boss.y + 5);
    const s = LEVEL.start; if (s) mark(s.x - 2, s.y - 2, s.x + 2, s.y + 2);
    for (const r of V.rooms) mark(r.x0 - 2, r.y0 - 2, r.x0 + r.n + 2, r.y0 + r.n + 2);
    return B;
  }
  function fit(n, R, RE, B) {
    // all positions where an n x n room + 1 margin is solid rock and a straight tunnel (1-6 cells, solid both sides) reaches a reachable floor
    const out = [];
    for (let y0 = 1; y0 + n + 1 < MH; y0++) for (let x0 = 1; x0 + n + 1 < MW; x0++) {
      let ok = true;
      for (let y = y0 - 1; y <= y0 + n && ok; y++) for (let x = x0 - 1; x <= x0 + n; x++) { const i = I(x, y); if (!SOLID[i] || B[i]) { ok = false; break; } }
      if (!ok) continue;
      const m = (n - 1) >> 1;
      for (const [side, dx, dy, sx, sy] of [[0, 0, 1, x0 + m, y0 + n], [1, 0, -1, x0 + m, y0 - 1], [2, 1, 0, x0 + n, y0 + m], [3, -1, 0, x0 - 1, y0 + m]]) {
        const tun = []; let x = sx, y = sy, hit = -1;
        for (let k = 0; k < 9; k++) { if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) break; const i = I(x, y); if (!SOLID[i]) { if (RE[i] && FH[i] > -0.4 && FH[i] < 1.2 && (SKY[i] || CH[i] - FH[i] > 2.0)) hit = i; break; } if (B[i]) break; const ax = dy !== 0, s1 = ax ? I(x - 1, y) : I(x, y - 1), s2 = ax ? I(x + 1, y) : I(x, y + 1); if (!SOLID[s1] || !SOLID[s2]) break; tun.push(i); x += dx; y += dy; }
        if (hit >= 0 && tun.length >= 1) out.push({ x0, y0, n, side, dx, dy, tun, hit, r: R() });
      }
    }
    return out;
  }
  function carve(V, i, fh, ch, ft, ct) { if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); SOLID[i] = 0; FH[i] = fh; CH[i] = ch; FT[i] = ft; CT[i] = ct; SKY[i] = 0; V.cells.add(i); }
  function build() {
    try {
      const s = st(); if (!s || s > 10 || inFloor() || typeof SOLID === 'undefined' || !SOLID || !LEVEL || LEVEL.fndV && LEVEL.fndV.SOLID === SOLID) return;
      const R = mul(fnv(String(RUN.seed | 0) + ':fndV:' + s)), V = LEVEL.fndV = { SOLID, st: s, undo: new Map(), cells: new Set(), rooms: [], fills: [] };
      const kinds = ['walk', 'crypt', 'chapel', 'reliq'].filter(k => K[k]); for (let i = kinds.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
      // stage bias so the 10 stages share the kinds out: the stage's own kind goes first
      const own = ['walk', 'crypt', 'chapel', 'reliq'][(s + (RUN.seed | 0)) % 4]; if (kinds.includes(own)) { kinds.splice(kinds.indexOf(own), 1); kinds.unshift(own); }
      const want = R() < 0.5 ? 2 : 1, RE = reach(); if (!RE) return;
      for (const k of kinds) {
        if (V.rooms.length >= want) break;
        const C = fit(SIZE[k], R, RE, blocked(V)); if (!C.length) { cnt('nofit_' + k); continue; }
        C.sort((a, b) => a.r - b.r); stamp(V, k, C[0], R); cnt('room_' + k);
      }
      if (V.rooms.length) relight(V);
      M.last = { st: s, rooms: V.rooms.map(r => ({ k: r.k, x0: r.x0, y0: r.y0, n: r.n, side: r.side, tun: r.tun.length })) };
    } catch (e) { fail('build', e); }
  }
  function stamp(V, k, c, R) {
    const hx = c.hit % MW, hy = (c.hit / MW) | 0, f0 = FH[c.hit], ch = Math.max(CH[c.hit], f0 + 3.2), ft = FT[c.hit], ct = CT[c.hit];
    // wall look: copy the corridor's wall texture onto the rock around the room
    let wt = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = I(hx + dx, hy + dy); if (SOLID[j] && WT[j]) { wt = WT[j]; break; } }
    const n = c.n, m = (n - 1) >> 1, r = { k, x0: c.x0, y0: c.y0, n, side: c.side, f0, ch, tun: c.tun.slice(), hit: c.hit, state: 0, t: 0, wt };
    // local (u across, v depth from the door wall): door wall is the side the tunnel leaves from
    r.X = (u, v) => c.side === 0 ? [c.x0 + u, c.y0 + n - 1 - v] : c.side === 1 ? [c.x0 + n - 1 - u, c.y0 + v] : c.side === 2 ? [c.x0 + n - 1 - v, c.y0 + n - 1 - u] : [c.x0 + v, c.y0 + u];
    r.P = (u, v) => { const [x, y] = r.X(Math.floor(u), Math.floor(v)); const fu = u - Math.floor(u), fv = v - Math.floor(v); return c.side === 0 ? [x + fu, y + 1 - fv] : c.side === 1 ? [x + 1 - fu, y + fv] : c.side === 2 ? [x + 1 - fv, y + 1 - fu] : [x + fv, y + fu]; };
    for (let y = c.y0 - 1; y <= c.y0 + n; y++) for (let x = c.x0 - 1; x <= c.x0 + n; x++) { const i = I(x, y); if (wt && SOLID[i] && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) return false; const j = I(xx, yy); return !SOLID[j] && !(xx >= c.x0 && xx < c.x0 + n && yy >= c.y0 && yy < c.y0 + n) && c.tun.indexOf(j) < 0; })) { if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); WT[i] = wt; } }
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const [x, y] = r.X(u, v); carve(V, I(x, y), f0, ch, ft, ct); }
    c.tun.forEach((i, j) => { if (k === 'reliq' && j === c.tun.length - 1) return; carve(V, i, f0, Math.min(ch, f0 + 2.6), ft, ct); });
    if (k === 'reliq') { r.wall = c.tun[c.tun.length - 1]; const i = r.wall; if (!V.undo.has(i)) V.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); if (wt) WT[i] = wt; }
    r.door = c.tun[0]; // the tunnel cell touching the room
    r.box = (() => { const a = r.X(0, 0), b = r.X(n - 1, n - 1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1]; })();
    r.spr = [];
    if (k === 'walk') {
      r.stones = []; let u = m;
      for (let v = 1; v <= n - 2; v++) for (let uu = 0; uu < n; uu++) { const [x, y] = r.X(uu, v); FH[I(x, y)] = f0 - 2.2; }
      for (let v = 1; v <= n - 2; v += 2) { u = v === 1 ? Math.max(0, Math.min(n - 1, m + ((R() * 3) | 0) - 1)) : (u <= m ? Math.min(n - 1, u + 1 + ((R() * 2) | 0)) : Math.max(0, u - 1 - ((R() * 2) | 0))); const [x, y] = r.X(u, v); const i = I(x, y); FH[i] = f0; r.stones.push({ i, u, v, t: 0, down: 0 }); }
      r.entry = r.P(m + 0.5, 0.5); r.goal = r.P(m + 0.5, n - 0.5);
      V.fills.push({ p: r.P(m + 0.5, n - 0.5), r: 3.0, i: 0.9, c: [1.0, 0.62, 0.3] }, { p: r.P(m + 0.5, 0.5), r: 2.4, i: 0.5, c: [0.8, 0.5, 0.35] });
      r.spr.push({ tex: 'p_excandle', p: r.P(0.6, n - 0.4), z: 0.0, w: 0.3, h: 0.54 }, { tex: 'p_excandle', p: r.P(n - 0.6, n - 0.4), z: 0.0, w: 0.3, h: 0.54 });
    } else if (k === 'crypt') {
      r.entry = r.P(m + 0.5, 0.6); r.spots = [[0.6, 4.4], [2.5, 4.5], [4.4, 4.4], [0.6, 2.8], [4.4, 2.8], [2.5, 3.4]].map(q => r.P(q[0], q[1]));
      V.fills.push({ p: r.P(2.5, 2.6), r: 3.6, i: 0.55, c: [0.55, 0.75, 1.0] });
      r.spr.push({ tex: 'skullgreen', p: r.P(0.4, 4.6), z: 0.05, w: 0.36, h: 0.36 }, { tex: 'skullgreen', p: r.P(4.6, 4.6), z: 0.05, w: 0.36, h: 0.36 });
    } else if (k === 'chapel') {
      r.entry = r.P(m + 0.5, 0.6); r.candle = r.P(n / 2, n - 1.2);
      V.fills.push({ p: r.P(n / 2, n - 1.4), r: 3.0, i: 0.75, c: [1.0, 0.7, 0.4] });
      r.spr.push({ tex: 'skullgreen', p: r.P(n / 2, n - 0.5), z: 0.02, w: 0.34, h: 0.34, dim: 1 });
    } else {
      r.entry = r.P(m + 0.5, 0.6);
      V.fills.push({ p: r.P(n / 2, n / 2 + 0.4), r: 3.0, i: 0.7, c: [0.45, 1.0, 0.55] });
      r.spr.push({ tex: 'skullgreen', p: r.P(0.6, n - 0.5), z: 0.02, w: 0.36, h: 0.36 }, { tex: 'skullgreen', p: r.P(n - 0.6, n - 0.5), z: 0.02, w: 0.36, h: 0.36 }, { tex: 'p_excandle', p: r.P(n / 2, n - 0.5), z: 0.0, w: 0.3, h: 0.54 });
      r.sec = { box: r.box.slice(), minZ: -9, name: NAME.reliq, found: false, fndV: 1 };
      LEVEL.secrets = LEVEL.secrets || []; LEVEL.secrets.push(r.sec);
      const wx = r.wall % MW, wy = (r.wall / MW) | 0; r.wallC = [wx + 0.5, wy + 0.5];
    }
    V.rooms.push(r);
  }
  // ---------------- light: copy the corridor's light into the room, then warm fills (lightmap only, no LEVEL.lights entry)
  function relight(V) {
    try {
      if (typeof LMr === 'undefined' || !LMr) return; const LW = MW * LR;
      for (const r of V.rooms) {
        const hx = r.hit % MW, hy = (r.hit / MW) | 0; let br = 0, bg = 0, bb = 0, nn = 0;
        for (let ly = hy * LR; ly < hy * LR + LR; ly++) for (let lx = hx * LR; lx < hx * LR + LR; lx++) { const j = ly * LW + lx; br += LMr[j]; bg += LMg[j]; bb += LMb[j]; nn++; }
        br = Math.max(0.32, br / nn); bg = Math.max(0.28, bg / nn); bb = Math.max(0.3, bb / nn);
        const cells = []; for (let v = 0; v < r.n; v++) for (let u = 0; u < r.n; u++) cells.push(I(...r.X(u, v))); for (const i of r.tun) cells.push(i);
        for (const i of cells) { const x = i % MW, y = (i / MW) | 0; for (let ly = y * LR; ly < y * LR + LR; ly++) for (let lx = x * LR; lx < x * LR + LR; lx++) { const j = ly * LW + lx; LMr[j] = br; LMg[j] = bg; LMb[j] = bb; } }
      }
      for (const F of V.fills) {
        const [fx, fy] = F.p, R = F.r, x0 = Math.max(0, Math.floor((fx - R) * LR)), x1 = Math.min(LW - 1, Math.ceil((fx + R) * LR)), y0 = Math.max(0, Math.floor((fy - R) * LR)), y1 = Math.min(MH * LR - 1, Math.ceil((fy + R) * LR));
        for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) { const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - fx, wy - fy); if (d > R) continue; const ci = cellAt(wx, wy); if (ci < 0 || !V.cells.has(ci)) continue; let k = 1 - d / R; k = k * F.i * 1.4; const j = ly * LW + lx; LMr[j] += F.c[0] * k; LMg[j] += F.c[1] * k; LMb[j] += F.c[2] * k; }
      }
      cnt('relight');
    } catch (e) { fail('light', e); }
  }
  // carve after the whole newGame (spawns, foe swaps, crow flocks, events all ran on the fndU map), so the run's random stream is untouched
  if (typeof newGame === 'function') { const _ng = newGame; newGame = function () { const r = _ng.apply(this, arguments); build(); return r; }; cp(_ng, newGame); }
  if (typeof buildLightmap === 'function') { const _bl = buildLightmap; buildLightmap = function () { const r = _bl.apply(this, arguments); try { const V = L(); if (V && V.rooms.length) relight(V); } catch (e) { } return r; }; cp(_bl, buildLightmap); }

  // ---------------- play ----------------
  const inBox = (r, x, y) => x >= r.box[0] && x < r.box[2] && y >= r.box[1] && y < r.box[3];
  function give(r, shards, pick) { try { if (shards && typeof shardGain === 'function') shardGain(shards, null); if (pick && typeof mkPickup === 'function') { const [x, y] = r.goal || r.candle || r.P((r.n - 1) / 2 + 0.5, r.n - 1.5); G.pickups.push(mkPickup(pick, x, y)); } } catch (e) { fail('give', e); } }
  const SAYQ = []; function say(a, b, c, d) { SAYQ.push([a, b, c, d]); }
  function tick(dt) {
    const V = L(); if (!V || G.state !== 'play') { SAYQ.length = 0; return; }
    if (SAYQ.length && !G.toasts.length) { const q = SAYQ.shift(); toast(q[0], q[1], q[2], q[3]); M.said = q[0]; }
    for (const r of V.rooms) {
      const inside = inBox(r, P.x, P.y);
      if (inside && !r.seen) { r.seen = 1; cnt('enter_' + r.k); if (r.k !== 'reliq') toast(NAME[r.k], TIP[r.k], r.k === 'crypt' ? '#a0c0ff' : r.k === 'chapel' ? '#ffe0a0' : '#ffb070', 3); }
      if (r.k === 'walk') walk(r, dt, inside); else if (r.k === 'crypt') crypt(r, dt, inside); else if (r.k === 'chapel') chapel(r, dt, inside); else reliq(r, dt);
    }
  }
  function walk(r, dt, inside) {
    const pc = cellAt(P.x, P.y);
    for (const s of r.stones) {
      if (s.down > 0) { s.down -= dt; if (s.down <= 0) { if (pc === s.i) s.down = 0.3; else { FH[s.i] = r.f0; s.t = 0; dust(...r.P(s.u + 0.5, s.v + 0.5), r.f0, 6); } } continue; }
      if (pc === s.i && P.onGround && r.state < 2) { s.t += dt; if (s.t > 0.25 && Math.random() < dt * 30) addP({ k: 'dust', x: (s.i % MW) + Math.random(), y: ((s.i / MW) | 0) + Math.random(), z: r.f0 + 0.05, vx: 0, vy: 0, vz: -0.5, size: 0.08, col: RGB(160, 140, 130), life: 0.4 }); if (s.t > 0.6) { FH[s.i] = r.f0 - 2.2; s.down = 3.0; SFX.play('stone', 0.7); G.shake += 2; cnt('crumble'); } }
      else s.t = Math.max(0, s.t - dt);
    }
    if (inside && r.state < 2) { const [, ] = r.entry; const v = pc; if (r.stones.some(s => s.i === v) || FH[v] < r.f0 - 1) { P.lastSafe.x = r.entry[0]; P.lastSafe.y = r.entry[1]; P.lastSafe.z = r.f0; } }
    if (r.state < 2 && inside && Math.hypot(P.x - r.goal[0], P.y - r.goal[1]) < 1.2 && P.onGround && Math.abs(P.z - r.f0) < 0.3) {
      r.state = 2; cnt('walkDone'); SFX.play('secret', 0.6); say('THE BROKEN WALK', 'Crossed. The stones rise behind you.', '#ffb070', 2.6); give(r, 8, 'vial');
      for (let v = 1; v <= r.n - 2; v++) { const [x, y] = r.X((r.n - 1) >> 1, v); FH[I(x, y)] = r.f0; } for (const s of r.stones) { FH[s.i] = r.f0; s.down = 0; }
    }
  }
  function crypt(r, dt, inside) {
    if (r.state === 0 && inside && Math.hypot(P.x - r.entry[0], P.y - r.entry[1]) > 1.2) {
      const [ex, ey] = r.entry, d = Math.hypot(P.x - ex, P.y - ey); if (d < 0.5) return;
      r.state = 1; r.t = 0; r.wave = 0; const i = r.door; SOLID[i] = 1; FH[i] = 99; if (r.wt) WT[i] = r.wt; SFX.play('stone'); SFX.play('door', 0.8); G.shake += 4; toast('THE DOOR SEALS', 'Kill them all.', '#a0c0ff', 2); cnt('seal');
      const pool = []; for (const s of LEVEL.spawns || []) { const t = s[0]; if (typeof EDEF !== 'undefined' && EDEF[t] && !EDEF[t].boss && !EDEF[t].ranged && !EDEF[t].mini && !/^m13/.test(t) && pool.indexOf(t) < 0) pool.push(t); } r.pool = pool.length ? pool : ['zombie', 'skeleton'];
    }
    if (r.state === 1) {
      r.t += dt; const alive = (r.foes || []).filter(e => e.alive && !e.dead).length;
      if ((!r.foes || !alive) && r.t > 0.8) {
        if (r.wave >= 2) { open(r); return; }
        const n = r.wave === 0 ? (V_st() <= 3 ? 2 : 3) : 3; r.foes = []; r.wave++;
        for (let k = 0; k < n; k++) { const t = r.pool[(k + r.wave) % r.pool.length], [x, y] = r.spots[(k * 2 + r.wave) % r.spots.length]; try { const e = makeEnemy(t, x, y, { rise: true }); e.awake = true; e.summoned = true; e.fndV = 1; e.hp = e.maxhp = Math.round(EDEF[t].hp * (RUN.cfg.hp || 1)); G.enemies.push(e); r.foes.push(e); dust(x, y, r.f0, 10); } catch (er) { fail('spawn', er); } }
        SFX.play('roar', 0.4); toast('WAVE ' + r.wave + ' OF 2', '', '#a0c0ff', 1.2); r.t = 0;
      }
      if (r.t > 90) open(r);
    }
  }
  const V_st = () => st();
  const S30F = k => !/[?&]fndS30=0(&|$)/.test(location.search) && !new RegExp('[?&]fndS30' + k + '=0(&|$)').test(location.search);
  const S30CHAP = S30F('chapel'), S30CRYPT = S30F('crypt');   // fndS30: chapel heal 15% / one crypt boon pick per run (?fndS30=0 = fndS27a)
  const s30crypt = () => { try { const E = RUN.exp; if (!S30CRYPT || !E || E.seed !== RUN.seed || E.s30crypt || !(window.PICK && PICK.fnd30crypt)) return false; E.s30crypt = 1; return true; } catch (e) { return false; } };
  function open(r) { const i = r.door; SOLID[i] = 0; FH[i] = r.f0; r.state = 2; SFX.play('door'); SFX.play('secret', 0.6); say('THE CRYPT IS QUIET', 'The door grinds open.', '#a0c0ff', 2.4); give(r, 6 + st(), s30crypt() ? 'fnd30crypt' : 'vial'); cnt('cryptDone'); }
  function chapel(r, dt, inside) {
    if (r.state >= 2 || !inside) { r.t = 0; return; }
    const d = Math.hypot(P.x - r.candle[0], P.y - r.candle[1]), still = Math.hypot(P.vx || 0, P.vy || 0) < 0.4;
    if (d < 1.6 && still) { r.t += dt; if (Math.random() < dt * 10) addP({ k: 'ember', x: r.candle[0], y: r.candle[1], z: r.f0 + 0.5, vx: 0, vy: 0, vz: 0.6, size: 0.04, col: RGB(255, 200, 120), life: 0.6 }); } else r.t = Math.max(0, r.t - dt * 2);
    if (r.t > 1.5) { r.state = 2; const h = Math.round(P.maxhp * (S30CHAP ? 0.15 : 0.3)); P.hp = Math.min(P.maxhp, P.hp + h); const Lr = LORE[st()] || LORE[1]; M.card = { a: Lr[0], b: Lr[1], c: '#ffe0a0', t0: G.t, dur: 7 }; SFX.play('secret', 0.4); dmgNumP('+' + h); cnt('chapelDone'); }
  }
  function dmgNumP(s) { try { dmgNum(P.x + Math.cos(P.ang), P.y + Math.sin(P.ang), P.z + 1.2, s, '#ff8090'); } catch (e) { } }
  function reliq(r, dt) {
    if (r.state >= 2) return;
    const [wx, wy] = r.wallC, d = Math.hypot(P.x - wx, P.y - wy), a = Math.atan2(wy - P.y, wx - P.x), da = Math.abs(Math.atan2(Math.sin(a - P.ang), Math.cos(a - P.ang)));
    if (d < 4 && Math.random() < dt * 3) addP({ k: 'dust', x: wx + (Math.random() - 0.5) * 1.1, y: wy + (Math.random() - 0.5) * 1.1, z: r.f0 + 0.2 + Math.random() * 1.6, vx: (P.x - wx) * 0.15, vy: (P.y - wy) * 0.15, vz: 0.1, size: 0.05, col: RGB(190, 180, 170), life: 1.0 });
    if (d < 1.15 && da < 0.6) { r.t += dt; if (r.t > 0.7) { const i = r.wall; SOLID[i] = 0; FH[i] = r.f0; CH[i] = r.f0 + 2.6; FT[i] = FT[r.hit]; CT[i] = CT[r.hit]; r.state = 2; V_cells(i); SFX.play('stone'); G.shake += 5; dust(wx, wy, r.f0, 18); toast('THE WALL GIVES WAY', '', '#c0ffc0', 1.6); give(r, 0, 'mana'); cnt('reliqOpen'); relightLater(); } }
    else r.t = Math.max(0, r.t - dt);
  }
  function V_cells(i) { const V = L(); if (V) V.cells.add(i); }
  function relightLater() { const V = L(); if (V) relight(V); }
  if (typeof updateEvents === 'function') { const _ue = updateEvents; updateEvents = function (dt) { const r = _ue.apply(this, arguments); try { tick(dt); } catch (e) { fail('tick', e); } return r; }; cp(_ue, updateEvents); }
  if (typeof collectSprites === 'function') {
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try {
        const V = L(); if (V && Array.isArray(S0)) for (const r of V.rooms) {
          if (Math.abs(r.box[0] - P.x) > 16 || Math.abs(r.box[1] - P.y) > 16) continue;
          for (const s of r.spr) S0.push({ tex: s.tex, x: s.p[0], y: s.p[1], z: r.f0 + s.z, w: s.w, h: s.h, lit: false, glow: s.dim ? 0.3 : 0.8 });
          if (r.k === 'chapel') { const lit = r.state >= 2; S0.push({ tex: 'p_excandle', x: r.candle[0], y: r.candle[1], z: r.f0, w: 0.3, h: 0.54, lit: false, glow: lit ? 1 : 0.25 + 0.4 * Math.min(1, r.t / 1.5) }); }
        }
      } catch (e) { fail('spr', e); }
      return S0;
    }; cp(_cs, collectSprites);
  }
  // lore card (own draw: the toast chain trims / defers long lines)
  if (window.M8DRAW) M8DRAW.push(function (ctx) {
    const C = M.card; if (!C || G.state !== 'play') return false; const t = G.t - C.t0; if (t < 0 || t > C.dur) { if (t > C.dur) M.card = null; return false; }
    try {
      const al = Math.min(1, t / 0.4, (C.dur - t) / 0.6), w = Math.min(W - 20, Math.max(C.a.length, C.b.length) * 5 + 16), y = 70;
      ctx.save(); ctx.globalAlpha = 0.72 * al; ctx.fillStyle = '#0e0f14'; ctx.fillRect((W - w) / 2, y - 4, w, 25); ctx.globalAlpha = al;
      text(ctx, C.a, W / 2, y, C.c, 'center'); text(ctx, C.b, W / 2, y + 11, '#d8ccb0', 'center'); ctx.restore(); cnt('card'); return true;
    } catch (e) { fail('card', e); return false; }
  });
  M.rooms = () => { const V = L(); return V ? V.rooms.map(r => ({ k: r.k, state: r.state, entry: r.entry && r.entry.map(v => +v.toFixed(2)), box: r.box, side: r.side, wallC: r.wallC, goal: r.goal, candle: r.candle })) : []; };
})();
