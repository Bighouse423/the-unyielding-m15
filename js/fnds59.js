'use strict';
// ===== fndS59a: Hub NPC talk on Triangle/Tab + Combat Pop-up Polish =====
// 1. Hub NPC dialogue (?fndS59npc=0):
//    js/m20npc.js opens a Chapel spirit's dialogue when HUB.near is set and KP.Tab / KP.Enter / KP.PadY is
//    pressed (checked in the M9 'tick', which runs at the END of update(), after updatePlayer). fndS55a's
//    swap-reliability wrapper runs sniffKP() at the START of updatePlayer and unconditionally deletes KP.Tab
//    (gamepad Triangle / keyboard Tab). Near a spirit that swallowed the talk press.
//    Fix: latch the talk press right after pollPad / keydown, and just before updatePlayer returns (still before
//    the NPC tick) hand KP.Tab back when in the hub facing a spirit. Away from spirits, Shield<->Whip is unchanged.
// 2. Combat pop-up polish (?fndS59pop=0):
//    - Circle (PadRoll), right mouse button, X, or Escape dismiss all active non-modal pop-ups (toast banners,
//      big text, boxed TIPs, and the fndS33 guidance hint) without consuming or blocking any combat input.
//    - In combat (live foe within 8 m), toast banners and big text cap at ~2.6-3.0 s.
//    - In combat, the fndS33 guidance hint ("THE WAY DOWN" etc.) translates cleanly (box + border + both text
//      lines together) to the bottom edge just above the HUD bar, clear of both the crosshair and top toasts.
// Master kill switch: ?fndS59=0.
(function () {
  const Q = location.search || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS59');
  const npcOn = !off && !z('fndS59npc');
  const popOn = !off && !z('fndS59pop');
  const M = window.FNDS59 = {
    v: 'fndS59a', on: !off, npcOn, popOn,
    stats: { latched: 0, restored: 0, dropped: 0, dismissed: 0, capped: 0, hintMoved: 0, hintHidden: 0 }
  };
  if (off) return;

  // ============================================================================
  // 1. HUB NPC DIALOGUE ON TRIANGLE / TAB (?fndS59npc=0)
  // ============================================================================
  let pend = false, pendAt = 0;

  function hubPlay() {
    try {
      if (typeof G === 'undefined' || G.state !== 'play' || G.paused) return false;
      if (typeof RUN === 'undefined' || !RUN || !RUN.hub) return false;
      if (window.OPT && OPT.open) return false;
      return !!(window.M20 && M20.hub && M20.NPC);
    } catch (e) { return false; }
  }

  // Same rule as m20npc facingNear(): met spirit within 1.7 m and within ~55 degrees of facing
  function facingSpirit() {
    try {
      const H = M20.hub;
      if (H.near && H.near.id) return H.near.id;
      const S = (typeof SAVE !== 'undefined' && SAVE && SAVE.m20) ? SAVE.m20 : null;
      const met = S && S.met;
      for (const id in M20.NPC) {
        const n = M20.NPC[id]; if (!n || !n.slot) continue;
        if (met && !met[id]) continue;
        const [x, y] = n.slot, d = Math.hypot(x - P.x, y - P.y);
        if (d > 1.7) continue;
        let da = Math.atan2(y - P.y, x - P.x) - P.ang;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > 0.96) continue;
        return id;
      }
      return null;
    } catch (e) { return null; }
  }

  function note() {
    try {
      if (typeof KP === 'undefined' || !KP.Tab) return;
      if (!hubPlay()) return;
      if (!facingSpirit()) return;
      if (!pend) M.stats.latched++;
      pend = true; pendAt = performance.now();
    } catch (e) { }
  }

  function deliver() {
    try {
      if (!pend) return;
      pend = false;
      if (performance.now() - pendAt > 400) { M.stats.dropped++; return; }
      if (!hubPlay()) return;
      if (typeof KP === 'undefined') return;
      if (KP.Tab || KP.Enter || KP.PadY) return; // still present: nothing swallowed it
      if (!facingSpirit()) return;
      KP.Tab = true;
      M.stats.restored++;
    } catch (e) { }
  }

  if (npcOn) addEventListener('keydown', function (e) {
    try { if (e.code === 'Tab' && !e.repeat) note(); } catch (err) { }
  }, true);

  function hookNpc() {
    if (!npcOn) return true;
    let ok = true;
    if (typeof pollPad === 'function') {
      if (!pollPad._fndS59) {
        const _pp = pollPad;
        const w = function () { const r = _pp.apply(this, arguments); note(); return r; };
        for (const k of Object.keys(_pp)) w[k] = _pp[k];
        w._fndS59 = 1; pollPad = w;
      }
    } else ok = false;
    if (typeof updatePlayer === 'function') {
      if (!updatePlayer._fndS59) {
        const _up = updatePlayer;
        const w = function () { const r = _up.apply(this, arguments); deliver(); return r; };
        for (const k of Object.keys(_up)) w[k] = _up[k];
        w._fndS59 = 1; updatePlayer = w;
      }
    } else ok = false;
    return ok;
  }
  if (!hookNpc()) {
    let n = 0;
    const iv = setInterval(() => { if (hookNpc() || ++n > 600) clearInterval(iv); }, 50);
  }

  // ============================================================================
  // 2. COMBAT POP-UP TEXT: dismissible, short-lived, tucked at bottom edge (?fndS59pop=0)
  // ============================================================================
  if (popOn) (function () {
    let hintHideUntil = 0, hintLastDraw = -1e9;
    const now = () => performance.now();

    function inPlay() {
      try { return typeof G !== 'undefined' && G.state === 'play' && !G.paused && !(window.OPT && OPT.open); }
      catch (e) { return false; }
    }

    function combat() {
      try {
        if (!inPlay() || (typeof RUN !== 'undefined' && RUN && RUN.hub)) return false;
        const es = G.enemies || [];
        for (let i = 0; i < es.length; i++) {
          const e = es[i];
          if (e && e.alive && !e.dead && !e.hidden && Math.hypot(e.x - P.x, e.y - P.y) < 8) return true;
        }
        return false;
      } catch (e) { return false; }
    }
    M.combat = combat;

    let rmb = false;
    addEventListener('mousedown', e => { if (e.button === 2) rmb = true; }, true);

    function dismissAll(why) {
      let n = 0;
      try {
        if (G.toasts && G.toasts.length) {
          for (let i = 0; i < G.toasts.length; i++) {
            const o = G.toasts[i];
            if (!o) continue;
            const rem = i === 0 ? 0.2 : 0;
            if (o.dur - o.t > rem) { o.t = Math.max(o.t, o.dur - rem); n++; }
          }
        }
        if (G.bigText && G.bigText.dur - G.bigText.t > 0.3) {
          G.bigText.t = Math.max(G.bigText.t, G.bigText.dur - 0.3); n++;
        }
        const T = window.TIPS;
        if (T && T.cur && !T.cur.out) { T.cur.out = 0.001; n++; }
        if (now() - hintLastDraw < 500) { hintHideUntil = now() + 8000; n++; }
      } catch (e) { }
      if (n) { M.stats.dismissed++; M.lastDismiss = why; }
      return n;
    }

    function popTick() {
      try {
        if (typeof G === 'undefined' || G.state !== 'play') return;
        const roll = !!(typeof KP !== 'undefined' && KP.PadRoll);
        const kx = !!(typeof KP !== 'undefined' && KP.KeyX);
        const kesc = !!(typeof KP !== 'undefined' && KP.Escape);
        const dis = roll || rmb || kx || kesc;
        const why = roll ? 'circle' : rmb ? 'rmb' : kx ? 'x' : 'esc';
        rmb = false;
        if (dis && inPlay()) dismissAll(why);
        if (combat()) {
          const CAP = 2.6;
          if (G.toasts) {
            for (const o of G.toasts) {
              if (o && o.dur > CAP && o.t < o.dur - 0.3) {
                o.dur = Math.max(CAP, o.t + 0.3); M.stats.capped++;
              }
            }
          }
          const B = G.bigText;
          if (B && B.dur > CAP + 0.4 && B.t < B.dur - 0.3 && !B.img) {
            B.dur = Math.max(CAP + 0.4, B.t + 0.3); M.stats.capped++;
          }
        }
      } catch (e) { }
    }

    (function hookPad() {
      if (typeof pollPad === 'function') {
        if (!pollPad._fndS59pop) {
          const _pp = pollPad;
          const w = function () { const r = _pp.apply(this, arguments); popTick(); return r; };
          for (const k of Object.keys(_pp)) w[k] = _pp[k];
          w._fndS59pop = 1; if (_pp._fndS59) w._fndS59 = 1;
          pollPad = w;
        }
        return;
      }
      setTimeout(hookPad, 50);
    })();

    // Patch ctx.fillRect on the HUD context so fndS33's drawHint (which wraps its box + border + side bars + both
    // text lines in ctx.save() ... ctx.restore()) either clips out completely when dismissed or translates cleanly
    // as a single unit to the bottom edge just above the HUD bar during combat.
    function patchCtx(ctx) {
      if (!ctx || ctx.__fndS59fill === ctx.fillRect) return;
      const _fill = ctx.fillRect;
      const fw = function (x, y, w, h) {
        try {
          if (h === 25 && w > 40 && this.fillStyle === 'rgba(12, 4, 16, 0.86)') {
            hintLastDraw = now();
            if (now() < hintHideUntil) {
              M.stats.hintHidden++;
              this.beginPath();
              this.rect(0, 0, 0, 0);
              this.clip();
              return;
            }
            if (combat() && y >= 140 && y <= 180) {
              const vh = (typeof H === 'number' && H > 0) ? H : (this.canvas ? this.canvas.height : 270);
              const dy = Math.round(vh - 63 - y);
              if (dy !== 0) {
                M.stats.hintMoved++;
                this.translate(0, dy);
              }
            }
          }
        } catch (e) { }
        return _fill.apply(this, arguments);
      };
      try { ctx.fillRect = fw; ctx.__fndS59fill = fw; } catch (e) { }
    }

    (function hookHUD() {
      if (typeof drawHUD !== 'function') { setTimeout(hookHUD, 50); return; }
      if (drawHUD._fndS59pop) return;
      const _d = drawHUD;
      const w = function (ctx) { try { patchCtx(ctx); } catch (e) { } return _d.apply(this, arguments); };
      for (const k of Object.keys(_d)) w[k] = _d[k];
      w._fndS59pop = 1; drawHUD = w;
    })();

    M.hintState = () => ({ hidden: now() < hintHideUntil, lastDrawAgo: Math.round(now() - hintLastDraw) });
    M.dismissAll = dismissAll;
  })();
})();
