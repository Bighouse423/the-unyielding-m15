'use strict';
// ===== fndS55a: Shield<->Whip Switching Reliability + Buyable Unlocked Weapon Pickups =====
// 1. Shield<->Whip Switching Reliability (?fndS55swap=0):
//    - Capture-phase keydown (Tab, Digit1, Digit2) + wheel with 150ms gesture lock against trackpad inertia.
//    - Preserves KP swap flags across 0-step frames (120 Hz display frames, hit-stop, slow-mo) via render hook.
//    - Single-consume in updatePlayer clears KP swap flags on step 1 so 2-step hitch frames cannot self-cancel.
//    - Anti-self-cancel ignores repeat toggle mashing during the first half of an active swap (~0.17s).
//    - Swing buffering (~0.35s sim-time buffer, up to full 0.46s whip swing) executes cleanly when whip/latch ends;
//      finishers stay locked and uninterrupted.
// 2. Buyable Unlocked Weapon Pickups (?fndS55shop=0):
//    - Adds Hub LOADOUT rows (650 shards each) for the 3 Stage 2+ pickup swords from fnds32b.js:
//      Reaper Scythe (ld_s55scythe), Morning Star (ld_s55mstar), Grave Hammer (ld_s55ghammer).
//    - Immediately persists SAVE.fndS55.found[id] = true (and Codex m11arm) on pickup so dying never loses unlock.
//    - Hidden on fresh saves until found (also honors existing Codex m11arm finds), gated by Brannoch Rank 1 / Stage 3.
//    - Equips cleanly via applyMeta (clearing conflicting sword mods) and Hub resync.
// Master kill switch: ?fndS55=0.
(function () {
  const Q = location.search || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS55');
  const swapOn = !off && !z('fndS55swap');
  const shopOn = !off && !z('fndS55shop');

  const M = window.FNDS55 = {
    v: 'fndS55a',
    on: !off,
    swapOn,
    shopOn,
    k: { swap: swapOn, shop: shopOn },
    stats: {
      captured: 0,
      buffered: 0,
      debounced: 0,
      executed: 0,
      antiCancel: 0,
      singleConsumed: 0,
      zeroStepSaved: 0,
      shopFound: 0,
      shopBought: 0,
      shopEquipped: 0,
    },
    err: [],
  };
  M.st = () => ({
    v: M.v,
    on: M.on,
    swapOn: M.swapOn,
    shopOn: M.shopOn,
    k: Object.assign({}, M.k),
    stats: Object.assign({}, M.stats),
    err: M.err.slice(),
  });
  if (off) return;

  const fail = (w, e) => {
    if (M.err.length < 16) M.err.push(w + ': ' + String((e && e.message) || e));
  };

  // Copy all enumerable own properties so hook markers (e.g. _m21i) are never lost
  function cp(orig, wrapped) {
    if (!orig || !wrapped) return wrapped;
    const ks = Object.keys(orig);
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i];
      if (!(k in wrapped)) wrapped[k] = orig[k];
    }
    return wrapped;
  }

  function poll(fn, ms) {
    let done = false;
    const run = () => {
      if (done) return true;
      try { if (fn()) { done = true; return true; } } catch (e) { fail('poll', e); }
      return false;
    };
    if (run()) return;
    const t0 = Date.now(), iv = setInterval(() => {
      if (run() || Date.now() - t0 > (ms || 12000)) clearInterval(iv);
    }, 60);
  }

  // ============================================================================
  // PART 1: SHIELD <-> WHIP SWITCHING RELIABILITY (?fndS55swap=0)
  // ============================================================================
  if (swapOn) (function () {
    const WHEEL_LOCK_MS = 150;
    const BUF_BASE = 0.35;   // sim-time seconds
    const BUF_WHIP = 0.50;   // covers full 0.46s whip swing if pressed right after startWhip()

    let pending = null;      // null | 'toggle' | 'whip' | 'shield'
    let bufT = 0;            // remaining sim-time seconds
    let bufCounted = false;  // whether current pending was counted as buffered during whip/latch
    let wheelLockUntil = 0;  // performance.now() timestamp
    let domWheelTs = -1e9;   // timestamp of last DOM wheel event seen by capture listener
    let domKeyTs = -1e9;     // timestamp of last DOM swap keydown seen by capture listener
    let domKeyCode = '';

    function gameplayActive(code) {
      try {
        if (typeof G === 'undefined' || G.state !== 'play' || G.paused) return false;
        if (window.OPT && OPT.open) return false;
        if (typeof ALTARUI !== 'undefined' && ALTARUI.open) return false;
        if (window.M20 && M20.hub && M20.hub.talk) return false;
        if (code === 'Tab') {
          if (typeof RUN !== 'undefined' && RUN.hub && window.M20 && M20.hub && M20.hub.near) return false;
          if (window.M31 && M31.hall && M31.hall.on) return false;
          if (window.M37 && M37.practice) return false;
        }
        return true;
      } catch (e) { return false; }
    }

    function queueIntent(intent) {
      if (!intent) return;
      pending = intent;
      const inWhip = (typeof P !== 'undefined' && P && P.whip);
      const inLatch = (typeof P !== 'undefined' && P && P.latch);
      bufT = inWhip ? BUF_WHIP : BUF_BASE;
      bufCounted = false;
      M.stats.captured++;
      if (inWhip || inLatch) {
        M.stats.buffered++;
        bufCounted = true;
      }
    }

    function clearKPSwap() {
      if (typeof KP === 'undefined' || !KP) return;
      let had = false;
      if (KP.Tab) { delete KP.Tab; had = true; }
      if (KP.Wheel) { delete KP.Wheel; had = true; }
      if (KP.Digit1) { delete KP.Digit1; had = true; }
      if (KP.Digit2) { delete KP.Digit2; had = true; }
      return had;
    }

    function sniffKP(fromRender) {
      if (typeof KP === 'undefined' || !KP) return;
      const now = performance.now();
      let intent = null;
      if (KP.Digit1 && gameplayActive('Digit1')) {
        if (!(domKeyCode === 'Digit1' && now - domKeyTs < 25)) intent = 'whip';
      } else if (KP.Digit2 && gameplayActive('Digit2')) {
        if (!(domKeyCode === 'Digit2' && now - domKeyTs < 25)) intent = 'shield';
      } else if (KP.Tab && gameplayActive('Tab')) {
        if (!(domKeyCode === 'Tab' && now - domKeyTs < 25)) intent = 'toggle';
      } else if (KP.Wheel && gameplayActive('Wheel')) {
        if (now - domWheelTs >= 25) {
          if (now < wheelLockUntil) {
            M.stats.debounced++;
          } else {
            wheelLockUntil = now + WHEEL_LOCK_MS;
            intent = 'toggle';
          }
        }
      }
      const had = clearKPSwap();
      if (intent) {
        queueIntent(intent);
        if (fromRender) M.stats.zeroStepSaved++;
      } else if (had && !fromRender) {
        M.stats.singleConsumed++;
      }
    }

    function tryExecutePending() {
      if (!pending || typeof P === 'undefined' || !P || typeof G === 'undefined' || !G) return;
      if (G.finisher) {
        // Keep finishers locked and uninterrupted
        pending = null;
        bufT = 0;
        bufCounted = false;
        return;
      }
      if (P.whip || P.latch) {
        if (!bufCounted) {
          M.stats.buffered++;
          bufCounted = true;
        }
        return;
      }

      // Anti-self-cancel: ignore repeat toggle mashing during the first half of an active swap (~0.17s)
      if (pending === 'toggle' && P.swapT > 0 && P.swapTo && P.swapT > (P.swapDur || 0.34) * 0.5) {
        M.stats.antiCancel++;
        pending = null;
        bufT = 0;
        bufCounted = false;
        return;
      }

      const cur = P.swapTo || P.off;
      const to = pending === 'toggle' ? (cur === 'whip' ? 'shield' : 'whip') : pending;
      pending = null;
      bufT = 0;
      bufCounted = false;

      if (to !== cur && typeof startSwap === 'function') {
        startSwap(to, 0.34);
        M.stats.executed++;
      }
    }

    // Capture-phase keydown listener
    addEventListener('keydown', function (e) {
      try {
        if (!M.swapOn || e.repeat) return;
        const c = e.code;
        if (c !== 'Tab' && c !== 'Digit1' && c !== 'Digit2') return;
        if (!gameplayActive(c)) return;
        domKeyTs = performance.now();
        domKeyCode = c;
        queueIntent(c === 'Digit1' ? 'whip' : c === 'Digit2' ? 'shield' : 'toggle');
      } catch (err) { fail('keydown', err); }
    }, true);

    // Capture-phase wheel listener with 150ms gesture lock
    addEventListener('wheel', function (e) {
      try {
        if (!M.swapOn || Math.abs(e.deltaY) <= 2) return;
        if (!gameplayActive('Wheel')) return;
        const now = performance.now();
        domWheelTs = now;
        if (now < wheelLockUntil) {
          M.stats.debounced++;
          return;
        }
        wheelLockUntil = now + WHEEL_LOCK_MS;
        queueIntent('toggle');
      } catch (err) { fail('wheel', err); }
    }, { capture: true, passive: true });

    // Wrap updatePlayer & render once defined
    poll(() => {
      if (typeof updatePlayer !== 'function' || typeof render !== 'function') return false;

      if (!updatePlayer._fndS55) {
        const _up = updatePlayer;
        const wrappedUp = function (dt) {
          try {
            if (M.swapOn && typeof G !== 'undefined' && G.state === 'play' && !G.paused) {
              sniffKP(false);
              if (pending) {
                tryExecutePending();
              }
            }
          } catch (e) { fail('up_pre', e); }

          const r = _up.apply(this, arguments);

          try {
            if (M.swapOn && typeof G !== 'undefined' && G.state === 'play' && !G.paused) {
              if (pending) {
                // If whip/latch just finished on this tick, execute immediately with zero frame delay
                if (!P.whip && !P.latch && !G.finisher) {
                  tryExecutePending();
                } else {
                  bufT -= (typeof dt === 'number' && dt > 0 ? dt : 1 / 60);
                  if (bufT <= 0) {
                    pending = null;
                    bufT = 0;
                    bufCounted = false;
                  }
                }
              }
            }
          } catch (e) { fail('up_post', e); }

          return r;
        };
        cp(_up, wrappedUp);
        wrappedUp._fndS55 = 1;
        updatePlayer = wrappedUp;
      }

      if (!render._fndS55) {
        const _ren = render;
        const wrappedRen = function () {
          try {
            if (M.swapOn && typeof G !== 'undefined' && G.state === 'play' && !G.paused) {
              // If updatePlayer did not run this display frame (0-step / hit-stop / slow-mo),
              // capture any remaining KP swap flags before game.js clears KP right after render().
              sniffKP(true);
            }
          } catch (e) { fail('ren', e); }
          return _ren.apply(this, arguments);
        };
        cp(_ren, wrappedRen);
        wrappedRen._fndS55 = 1;
        render = wrappedRen;
      }

      M.swapHooked = 1;
      return true;
    }, 10000);
  })();

  // ============================================================================
  // PART 2: BUYABLE UNLOCKED WEAPON PICKUPS IN HUB (?fndS55shop=0)
  // ============================================================================
  if (shopOn) (function () {
    const PRICE = 650;
    const ROWS = [
      { tab: 2, id: 'ld_s55scythe', slot: 'sword', val: 'scythe', need: 's32scythesword', cost: PRICE, name: 'START: REAPER SCYTHE', icon: 'ic_s32b_scythe', s55: 1 },
      { tab: 2, id: 'ld_s55mstar', slot: 'sword', val: 'mstar', need: 's32mstarsword', cost: PRICE, name: 'START: MORNING STAR', icon: 'ic_s32b_mstar', s55: 1 },
      { tab: 2, id: 'ld_s55ghammer', slot: 'sword', val: 'ghammer', need: 's32ghammersword', cost: PRICE, name: 'START: GRAVE HAMMER', icon: 'ic_s32b_ghammer', s55: 1 },
    ];
    const BY_NEED = {};
    const BY_VAL = {};
    for (let i = 0; i < ROWS.length; i++) {
      BY_NEED[ROWS[i].need] = ROWS[i];
      BY_VAL[ROWS[i].val] = ROWS[i];
    }
    const CLEAR_MODS = ['m20trident', 'm20halberd', 'm20spade', 'm20maul', 'm20forge', 'voidhal'];
    const IS_KIT = /[?&]kit=all(&|$)/.test(Q);

    function sv() {
      if (typeof SAVE === 'undefined' || !SAVE) return { found: {} };
      if (!SAVE.fndS55 || typeof SAVE.fndS55 !== 'object') SAVE.fndS55 = { found: {} };
      if (!SAVE.fndS55.found || typeof SAVE.fndS55.found !== 'object') SAVE.fndS55.found = {};
      return SAVE.fndS55;
    }

    function isFound(needId) {
      try {
        if (typeof SAVE === 'undefined' || !SAVE) return false;
        const row = BY_NEED[needId];
        if (SAVE.fndS55 && SAVE.fndS55.found && SAVE.fndS55.found[needId]) return true;
        if (SAVE.m9 && SAVE.m9.m11arm && SAVE.m9.m11arm[needId]) return true;
        if (row && SAVE.unl && SAVE.unl[row.id]) return true;
        return false;
      } catch (e) { return false; }
    }

    function recordFound(needId) {
      try {
        if (typeof SAVE === 'undefined' || !SAVE) return;
        const s = sv();
        const isNew = !s.found[needId];
        s.found[needId] = true;
        SAVE.m9 = SAVE.m9 || {};
        SAVE.m9.m11arm = SAVE.m9.m11arm || {};
        SAVE.m9.m11arm[needId] = 1;
        if (isNew) M.stats.shopFound++;
        if (!IS_KIT && typeof writeSave === 'function') {
          writeSave();
        }
      } catch (e) { fail('recordFound', e); }
    }

    function brannochReady() {
      try {
        if (window.M20 && typeof M20.rankOf === 'function' && M20.rankOf('brannoch') >= 1) return true;
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.best && (SAVE.best.stage | 0) >= 3) {
          // If M20 NPC gating is off, Stage 3 alone unlocks
          if (!(window.M20 && M20.npcgate)) return true;
        }
        return false;
      } catch (e) { return false; }
    }

    M.shopRows = ROWS;
    M.isFound = isFound;

    // 1) Wire ALTAR rows, M20.GATE, altarList, altarState, altarBuy, applyMeta
    poll(() => {
      if (typeof ALTAR === 'undefined' || !ALTAR.items || typeof altarList !== 'function' || typeof altarState !== 'function' || typeof altarBuy !== 'function' || typeof applyMeta !== 'function') return false;

      // Insert 3 rows at the end of LOADOUT tab (right before tab 3 BLESSINGS)
      for (let i = 0; i < ROWS.length; i++) {
        const r = ROWS[i];
        if (!ALTAR.items.some(it => it.id === r.id)) {
          const at = ALTAR.items.findIndex(q => q.tab > 2);
          ALTAR.items.splice(at < 0 ? ALTAR.items.length : at, 0, r);
        }
        // Register Brannoch Rank 1 / Stage 3 progression gate in M20.GATE
        if (window.M20 && M20.GATE) {
          M20.GATE[r.id] = ['brannoch', 1];
        }
      }

      // Wrap altarList to hide undiscovered s55 weapons on fresh saves
      if (!altarList._fndS55) {
        const _al = altarList;
        const wrappedAl = function () {
          const list = _al.apply(this, arguments);
          if (!M.shopOn || !Array.isArray(list)) return list;
          try {
            return list.filter(it => !it || !it.s55 || isFound(it.need));
          } catch (e) { fail('altarList', e); return list; }
        };
        cp(_al, wrappedAl);
        wrappedAl._fndS55 = 1;
        altarList = wrappedAl;
      }

      // Wrap altarState so s55 rows enforce discovery + Brannoch Rank 1 / Stage 3 gate even if M20.GATE isn't active
      if (!altarState._fndS55) {
        const _as = altarState;
        const wrappedAs = function (it) {
          if (M.shopOn && it && it.s55) {
            try {
              if (!isFound(it.need)) return { label: 'FIND IN RUN', locked: true };
              if (window.M20 && M20.GATE && !M20.GATE[it.id]) M20.GATE[it.id] = ['brannoch', 1];
              const st = _as.apply(this, arguments);
              // Fallback Stage 3 / Brannoch gate if M20 npcgate is disabled
              if (!st.done && !st.locked && !SAVE.unl[it.id] && !brannochReady()) {
                return { label: 'SEALED - REACH STAGE 3', locked: true, sealed: ['brannoch', 1] };
              }
              return st;
            } catch (e) { fail('altarState', e); }
          }
          return _as.apply(this, arguments);
        };
        cp(_as, wrappedAs);
        wrappedAs._fndS55 = 1;
        altarState = wrappedAs;
      }

      // Wrap altarBuy to track purchases
      if (!altarBuy._fndS55) {
        const _ab = altarBuy;
        const wrappedAb = function (it) {
          const wasUnl = !!(it && it.s55 && typeof SAVE !== 'undefined' && SAVE.unl && SAVE.unl[it.id]);
          const r = _ab.apply(this, arguments);
          try {
            if (it && it.s55 && !wasUnl && typeof SAVE !== 'undefined' && SAVE.unl && SAVE.unl[it.id]) {
              M.stats.shopBought++;
            }
          } catch (e) { fail('altarBuy', e); }
          return r;
        };
        cp(_ab, wrappedAb);
        wrappedAb._fndS55 = 1;
        altarBuy = wrappedAb;
      }

      // Wrap applyMeta to cleanly equip s55 loadout swords and clear conflicting floor/void sword mods
      if (!applyMeta._fndS55) {
        const _am = applyMeta;
        const wrappedAm = function () {
          const r = _am.apply(this, arguments);
          try {
            if (M.shopOn && typeof SAVE !== 'undefined' && SAVE && SAVE.load && typeof P !== 'undefined' && P && P.wpn) {
              const val = SAVE.load.sword;
              const row = BY_VAL[val];
              if (row && SAVE.unl && SAVE.unl[row.id]) {
                P.wpn.sword = val;
                if (P.mods) {
                  for (let i = 0; i < CLEAR_MODS.length; i++) P.mods[CLEAR_MODS[i]] = 0;
                }
                if (typeof RUN !== 'undefined' && RUN && Array.isArray(RUN.picks) && !RUN.picks.includes(row.need)) {
                  RUN.picks.push(row.need);
                }
                M.stats.shopEquipped++;
              }
            }
          } catch (e) { fail('applyMeta', e); }
          return r;
        };
        cp(_am, wrappedAm);
        wrappedAm._fndS55 = 1;
        applyMeta = wrappedAm;
      }

      M.shopHooked = 1;
      return true;
    }, 10000);

    // 2) Wrap take() on the 3 fnds32b UPG entries for immediate persistent unlock on pickup
    poll(() => {
      if (typeof UPG === 'undefined' || !Array.isArray(UPG)) return false;
      let hooked = 0;
      for (let i = 0; i < ROWS.length; i++) {
        const needId = ROWS[i].need;
        const u = UPG.find(q => q && q.id === needId);
        if (!u || typeof u.take !== 'function') continue;
        if (!u.take._fndS55) {
          const _tk = u.take;
          const wrappedTk = function () {
            const res = _tk.apply(this, arguments);
            // Only persist on real run pickups (not kit=all classification or hub test)
            try {
              if (!IS_KIT && typeof RUN !== 'undefined' && RUN && RUN.on) {
                recordFound(needId);
              }
            } catch (e) { fail('take_' + needId, e); }
            return res;
          };
          cp(_tk, wrappedTk);
          wrappedTk._fndS55 = 1;
          u.take = wrappedTk;
        }
        hooked++;
      }
      if (hooked === ROWS.length) {
        M.takeHooked = hooked;
        return true;
      }
      return false;
    }, 12000);
  })();
})();
