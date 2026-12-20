'use strict';
// fndS53a - CLOSE-QUARTERS COMBAT FAIRNESS PASS (Stage 2 tight-spot trapping fix)
// Hard but fair: ZERO enemy/boss HP, damage, aggression, or attack-speed nerfs; ZERO map-gen or art changes.
// Fixes helpless trapping in 1-tile corridors, doorways, pillars, and 3-wall alcoves via 4 skill-based mechanics:
//   1. Dodge/dash enemy slip-through: during active dodge i-frames, pass through enemy bodies (never walls/voids).
//   2. Shield-shove & close-quarters guard recoil: shield bash shoves crowding close enemies back & staggers them;
//      blocking while backed against a wall recoils the attacker slightly instead of gluing you into the wall.
//   3. Anti-pinning enemy separation & wall-slide corner beveling: prevents enemies from stacking on one pixel
//      to form an immovable meat-wall, yields enemies when player is pinned to a wall, and bevels corner snags.
//   4. Anti-stunlock micro-grace: when crowded/pinned by 2+ enemies in close quarters, a hit grants a brief 0.28s
//      reaction window (no false perfect-dodge) so overlapping same-tick hits cannot 0-frame input-lock you.
// Switch: ?fndS53=0 -> disables FNDS53 completely and restores exact baseline behavior.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS53');
  const M = window.FNDS53 = {
    v: 'fndS53a',
    on: !off,
    k: {
      slip: !off && !z('fndS53slip'),
      shove: !off && !z('fndS53shove'),
      sep: !off && !z('fndS53sep'),
      bevel: !off && !z('fndS53bevel'),
      grace: !off && !z('fndS53grace')
    },
    n: { slip: 0, shove: 0, recoil: 0, yield: 0, sep: 0, bevel: 0, grace: 0 },
    err: []
  };
  M.st = () => ({ v: M.v, on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;

  const fail = (w, e) => { if (M.err.length < 16) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (src, dst) => { try { Object.assign(dst, src); } catch (e) {} return dst; };

  // Pre-allocated scratch buffers (zero per-frame allocations)
  const slipBuf = new Array(32);
  let slipLen = 0;
  const nearBuf = new Array(32);

  function wallBehind(px, py, dx, dy, dist) {
    if (typeof blocked !== 'function' || typeof P === 'undefined') return false;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return false;
    const nx = dx / len, ny = dy / len;
    return blocked(px + nx * dist, py + ny * dist, P.z, (typeof PR === 'number' ? PR : 0.24), 0.33, false);
  }

  function wallNearPlayer(dist) {
    if (typeof blocked !== 'function' || typeof P === 'undefined') return false;
    const r = (typeof PR === 'number' ? PR : 0.24);
    const z0 = P.z;
    return (
      blocked(P.x + dist, P.y, z0, r, 0.33, false) ||
      blocked(P.x - dist, P.y, z0, r, 0.33, false) ||
      blocked(P.x, P.y + dist, z0, r, 0.33, false) ||
      blocked(P.x, P.y - dist, z0, r, 0.33, false)
    );
  }

  function dodgeStartingNow() {
    if (typeof P === 'undefined' || typeof G === 'undefined') return false;
    if (P.dodgeCD > 0 || G.finisher || P.latch) return false;
    if (P.dodgeBuf > 0) return true;
    if (typeof KP !== 'undefined' && KP) {
      return !!(KP.KeyQ || KP.KeyE || KP.KeyV || KP.PadRoll || KP.dblKeyA || KP.dblKeyD || KP.dblKeyW || KP.dblKeyS);
    }
    return false;
  }

  function safeGround(x, y, r) {
    if (typeof groundUnder !== 'function') return true;
    return groundUnder(x, y, r) > -0.5;
  }

  // ---------- 1. Wall-slide corner beveling (moveEntity wrap for Player only) ----------
  let _baseMove = null;
  function hookMove() {
    if (!M.k.bevel || typeof window.moveEntity !== 'function' || window.moveEntity._fnds53) return false;
    const _me = window.moveEntity;
    _baseMove = _me;
    window.moveEntity = cp(_me, function (o, dx, dy, r, step, flying) {
      if (flying || typeof P === 'undefined' || o !== P) {
        return _me.apply(this, arguments);
      }
      const adx = Math.abs(dx), ady = Math.abs(dy);
      if (adx + ady < 1e-5) return _me.apply(this, arguments);
      const x0 = o.x, y0 = o.y;
      const hit = _me.call(this, o, dx, dy, r, step, flying);
      if (!hit || typeof blocked !== 'function') return hit;
      try {
        const mx = o.x - x0, my = o.y - y0;
        const maxProbe = 0.22;
        const stepB = Math.min(0.14, Math.max(adx, ady) * 0.95);
        // X-axis was blocked: try beveling along Y to glide around doorframe/pillar corner
        if (adx > 0.004 && Math.abs(mx) < adx * 0.5) {
          const remX = dx - mx;
          const pPos = !blocked(o.x, o.y + stepB, o.z, r, step, false) &&
                       !blocked(o.x + remX, o.y + maxProbe, o.z, r, step, false) &&
                       safeGround(o.x + remX, o.y + stepB, r);
          const pNeg = !blocked(o.x, o.y - stepB, o.z, r, step, false) &&
                       !blocked(o.x + remX, o.y - maxProbe, o.z, r, step, false) &&
                       safeGround(o.x + remX, o.y - stepB, r);
          if (pPos !== pNeg) {
            const sy = pPos ? stepB : -stepB;
            _me.call(this, o, remX, sy, r, step, false);
            M.n.bevel++;
            return true;
          }
        }
        // Y-axis was blocked: try beveling along X to glide around doorframe/pillar corner
        if (ady > 0.004 && Math.abs(my) < ady * 0.5) {
          const remY = dy - my;
          const pPos = !blocked(o.x + stepB, o.y, o.z, r, step, false) &&
                       !blocked(o.x + maxProbe, o.y + remY, o.z, r, step, false) &&
                       safeGround(o.x + stepB, o.y + remY, r);
          const pNeg = !blocked(o.x - stepB, o.y, o.z, r, step, false) &&
                       !blocked(o.x - maxProbe, o.y + remY, o.z, r, step, false) &&
                       safeGround(o.x - stepB, o.y + remY, r);
          if (pPos !== pNeg) {
            const sx = pPos ? stepB : -stepB;
            _me.call(this, o, sx, remY, r, step, false);
            M.n.bevel++;
            return true;
          }
        }
      } catch (e) { fail('bevel', e); }
      return hit;
    });
    window.moveEntity._fnds53 = 1;
    return true;
  }

  // ---------- 2. Dodge slip-through + Pinned wall yield + Enemy anti-stacking ----------
  function hookUpdatePlayer() {
    if (typeof window.updatePlayer !== 'function' || window.updatePlayer._fnds53) return false;
    const _up = window.updatePlayer;
    window.updatePlayer = cp(_up, function (dt) {
      const inPlay = (typeof G !== 'undefined' && G.state === 'play' && !G.paused && typeof P !== 'undefined');
      const doSlip = M.k.slip && inPlay && ((P.dodgeT > 0 && P.iframes > 0) || dodgeStartingNow());
      slipLen = 0;

      if (doSlip && G.enemies) {
        try {
          const skipBoss = !!P.m63out;
          const px = P.x, py = P.y;
          for (let i = 0, n = G.enemies.length; i < n; i++) {
            const e = G.enemies[i];
            if (!e || !e.alive || e.hidden || e.intangible || (e.d && e.d.phase)) continue;
            if (skipBoss && e.d && e.d.boss) continue;
            const dx = e.x - px, dy = e.y - py;
            if (dx * dx + dy * dy < 3.61) { // within 1.9 tiles
              e.intangible = true;
              if (slipLen < 32) slipBuf[slipLen++] = e;
            }
          }
          if (slipLen > 0) M.n.slip++;
        } catch (e) { fail('slip_pre', e); }
      }

      let ret;
      try {
        ret = _up.apply(this, arguments);
      } finally {
        for (let i = 0; i < slipLen; i++) {
          slipBuf[i].intangible = false;
          slipBuf[i] = null;
        }
        slipLen = 0;
      }

      if (!inPlay || !G.enemies || !M.k.sep) return ret;

      try {
        const px = P.x, py = P.y, pz = P.z;
        const pr = (typeof PR === 'number' ? PR : 0.24);
        const isDodging = P.dodgeT > 0 && P.iframes > 0;
        const mv = _baseMove || window.moveEntity;

        // 2a. Pinned-against-wall enemy yield for non-bosses (mirrors game.js boss yield)
        if (!isDodging && typeof mv === 'function') {
          for (let i = 0, n = G.enemies.length; i < n; i++) {
            const e = G.enemies[i];
            if (!e || !e.alive || e.hidden || e.intangible || !e.d || e.d.phase || e.d.boss) continue;
            if (e.z > pz + 1.6 || e.z + e.h < pz + 0.2) continue;
            const dx = px - e.x, dy = py - e.y;
            const md = pr + e.r * 0.8;
            const d2 = dx * dx + dy * dy;
            if (d2 < (md - 0.015) * (md - 0.015)) {
              let nx, ny, d;
              if (d2 > 1e-6) {
                d = Math.sqrt(d2);
                nx = -dx / d; ny = -dy / d;
              } else {
                const a = (i * 2.399963) % (Math.PI * 2);
                d = 0; nx = Math.cos(a); ny = Math.sin(a);
              }
              const push = Math.min(0.28, md - d);
              mv(e, nx * push, ny * push, e.r * 0.8, 0.33, !!e.d.fly);
              M.n.yield++;
            }
          }
        }

        // 2b. Anti-stacking enemy-vs-enemy separation near the player (runs in all states)
        let nearLen = 0;
        for (let i = 0, n = G.enemies.length; i < n; i++) {
          const e = G.enemies[i];
          if (!e || !e.alive || e.hidden || e.intangible || !e.d || e.d.phase || e.d.fly) continue;
          const dx = e.x - px, dy = e.y - py;
          if (dx * dx + dy * dy < 36) { // within 6 tiles
            if (nearLen < 32) nearBuf[nearLen++] = e;
          }
        }
        if (nearLen >= 2 && typeof mv === 'function') {
          const dtC = Math.min(0.05, Math.max(0.001, dt || 0.016));
          for (let i = 0; i < nearLen; i++) {
            const a = nearBuf[i];
            for (let j = i + 1; j < nearLen; j++) {
              const b = nearBuf[j];
              if (Math.abs(a.z - b.z) > 1.2) continue;
              const minSep = Math.min(0.86, (a.r + b.r) * 0.92);
              const sx = a.x - b.x, sy = a.y - b.y;
              const d2 = sx * sx + sy * sy;
              if (d2 < minSep * minSep) {
                let nx, ny, d;
                if (d2 > 1e-6) {
                  d = Math.sqrt(d2);
                  nx = sx / d; ny = sy / d;
                } else {
                  const ang = ((i * 7 + j * 13) % 16) * (Math.PI / 8);
                  d = 0; nx = Math.cos(ang); ny = Math.sin(ang);
                }
                const overlap = minSep - d;
                const stepSep = Math.min(overlap * 0.55, Math.max(0.06, dtC * 4.2));
                if (!a.d.boss) mv(a, nx * stepSep, ny * stepSep, a.r * 0.8, 0.33, false);
                if (!b.d.boss) mv(b, -nx * stepSep, -ny * stepSep, b.r * 0.8, 0.33, false);
                M.n.sep++;
              }
            }
          }
        }
        for (let i = 0; i < nearLen; i++) nearBuf[i] = null;
      } catch (e) { fail('sep', e); }

      return ret;
    });
    window.updatePlayer._fnds53 = 1;
    return true;
  }

  // ---------- 3. Close-quarters shield-shove (bashResolve wrap) ----------
  function hookBash() {
    if (!M.k.shove || typeof window.bashResolve !== 'function' || window.bashResolve._fnds53) return false;
    const _br = window.bashResolve;
    window.bashResolve = cp(_br, function () {
      const r = _br.apply(this, arguments);
      try {
        if (typeof G === 'undefined' || !G.enemies || typeof P === 'undefined') return r;
        const mv = _baseMove || window.moveEntity;
        let shoved = 0;
        for (let i = 0, n = G.enemies.length; i < n; i++) {
          const e = G.enemies[i];
          if (!e || !e.alive || e.hidden || e.intangible || !e.d || e.d.boss) continue;
          if (Math.abs(e.z - P.z) > 1.5) continue;
          const dx = e.x - P.x, dy = e.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d > 2.05) continue;
          const ang = d > 0.001 ? Math.atan2(dy, dx) : P.ang;
          const da = Math.abs(typeof angDiff === 'function' ? angDiff(ang, P.ang) : (ang - P.ang));
          // Wide front shove arc (1.65 rad) OR point-blank corner-pin clear (d < 1.18 in any direction)
          if (da < 1.65 || d < 1.18) {
            const nx = d > 0.001 ? dx / d : Math.cos(P.ang);
            const ny = d > 0.001 ? dy / d : Math.sin(P.ang);
            e.kbx = (e.kbx || 0) + nx * 6.5;
            e.kby = (e.kby || 0) + ny * 6.5;
            if (typeof mv === 'function' && !e.d.phase) {
              mv(e, nx * 0.36, ny * 0.36, e.r * 0.8, 0.33, !!e.d.fly);
            }
            if (e.state !== 'down') {
              e.stagger = Math.max(e.stagger || 0, 0.9);
              e.state = 'stagger';
              e.st = 0;
              e.atk = null;
            }
            shoved++;
          }
        }
        if (shoved > 0) M.n.shove += shoved;
      } catch (e) { fail('shove', e); }
      return r;
    });
    window.bashResolve._fnds53 = 1;
    return true;
  }

  // ---------- 4. Anti-stunlock micro-grace & corner-block recoil (hurtPlayer wrap) ----------
  function hookHurt() {
    if ((!M.k.grace && !M.k.shove) || typeof window.hurtPlayer !== 'function' || window.hurtPlayer._fnds53) return false;
    const _hp = window.hurtPlayer;
    window.hurtPlayer = cp(_hp, function (dmg, srcx, srcy, opt) {
      const res = _hp.apply(this, arguments);
      try {
        if (typeof P === 'undefined' || typeof G === 'undefined' || !G.enemies) return res;
        const o = opt || {};
        if (o.env) return res;

        // 4a. Close-quarters block recoil when backed against a wall
        if (M.k.shove && res === 'block' && o.src && o.src.alive && o.src.d && !o.src.d.boss) {
          const e = o.src;
          const dx = e.x - P.x, dy = e.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d < 1.85 && wallBehind(P.x, P.y, -dx, -dy, 0.58)) {
            // Dampen wall-pin pushback on player and recoil attacker a half-step back
            P.vx *= 0.35;
            P.vy *= 0.35;
            const nx = d > 0.001 ? dx / d : Math.cos(P.ang);
            const ny = d > 0.001 ? dy / d : Math.sin(P.ang);
            e.kbx = (e.kbx || 0) + nx * 3.4;
            e.kby = (e.kby || 0) + ny * 3.4;
            const mv = _baseMove || window.moveEntity;
            if (typeof mv === 'function' && !e.d.phase) {
              mv(e, nx * 0.22, ny * 0.22, e.r * 0.8, 0.33, !!e.d.fly);
            }
            M.n.recoil++;
          }
        }

        // 4b. Multi-enemy / corner-pin anti-stunlock micro-grace (0.28s)
        if (M.k.grace && res === 'hit' && P.hp > 0) {
          let closeCount = 0;
          const px = P.x, py = P.y;
          for (let i = 0, n = G.enemies.length; i < n; i++) {
            const e = G.enemies[i];
            if (!e || !e.alive || e.hidden || e.intangible) continue;
            const ex = e.x - px, ey = e.y - py;
            if (ex * ex + ey * ey < 5.76) { // within 2.4 tiles
              closeCount++;
              if (closeCount >= 2) break;
            }
          }
          const cornerPinned = closeCount >= 1 && wallNearPlayer(0.58);
          if (closeCount >= 2 || cornerPinned) {
            if ((P.iframes || 0) < 0.28) {
              P.iframes = 0.28;
              // Ensure dodgeAge >= 9 so micro-grace never falsely triggers PERFECT DODGE
              if ((P.dodgeAge || 0) < 1) P.dodgeAge = 9;
              M.n.grace++;
            }
            if (cornerPinned) {
              // Prevent overlapping wall-pin knockback from gluing player into wall
              P.vx *= 0.45;
              P.vy *= 0.45;
            }
          }
        }
      } catch (e) { fail('hurt', e); }
      return res;
    });
    window.hurtPlayer._fnds53 = 1;
    return true;
  }

  function installAll() {
    hookMove();
    hookUpdatePlayer();
    hookBash();
    hookHurt();
  }

  installAll();
  // Re-check once after load in case any deferred hook runs late
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('load', () => { try { installAll(); } catch (e) { fail('load', e); } }, { once: true });
  }
})();
