'use strict';
// ===== m42: Chapel pause menu. In the hub (no run yet) SAVE & QUIT TO TITLE used to do nothing.
//   SAVE & QUIT -> back to the title (there is no run to save; the Chapel itself needs no save).
//   (RESTART LEVEL already works in the hub: it puts you back at the Chapel door. Left alone.)
// Kill switch: ?m42ui=0 (also turns off the m42 Grave Coin count fix in m21g.js). The boss fix is ?m42bossfix=0 (m20fboss.js).
(function () {
  const Q = location.search || '';
  const M = window.M42 = { on: !/[?&]m42ui=0(&|$)/.test(Q), boss: window.M42BOSS || null, n: { quit: 0 }, err: [] };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (!M.on) return;
  const inHub = () => typeof RUN !== 'undefined' && !RUN.on && !!RUN.hub && typeof G !== 'undefined' && G.state === 'play';
  function hook() {
    if (typeof pmAct !== 'function' || pmAct._m42) return !!(typeof pmAct === 'function');
    const _pm = pmAct;
    pmAct = function (id, dir) {
      try {
        if (!dir && inHub()) {
          if (id === 'savequit') {
            G.paused = false; RUN.hub = false; G.state = 'title'; G.fade = 1;
            if (typeof releaseAll === 'function') releaseAll();
            if (document.exitPointerLock) document.exitPointerLock();
            if (typeof applyThemeDefault === 'function') applyThemeDefault();
            M.n.quit++; return;
          }
        }
      } catch (e) { fail('pm', e); }
      return _pm.apply(this, arguments);
    };
    pmAct._m42 = 1; M.hooked = true; return true;
  }
  if (!hook()) { let k = 0; const iv = setInterval(() => { if (hook() || ++k > 100) clearInterval(iv); }, 100); }
})();
