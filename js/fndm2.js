// ===== fndM2 (owner t677u): the starting song hits first, before the BIGHOUSE ENTERTAINMENT splash, then into the select screen =====
// Master ?fndM2=0 (= fndM1b). Parts: ?fndM2hold=0 (splash not held) ?fndM2gate=0 (no press-any-key gate when autoplay is blocked).
// Loaded twice: a tiny early copy right before js/m41.js holds the splash (black) from the first paint; the copy at the end of
// <body> runs the sequence. The splash hold is one line in m41.js (window.FNDM2HOLD).
//  1. fresh load: splash held on black; the audio engine is created as soon as it exists.
//  2. autoplay allowed (context running): the title theme starts, LEAD ms later the splash fades in, plays as before and
//     reveals the title / select screen while the same theme keeps playing (no restart, no crossfade).
//  3. autoplay blocked (context suspended): a minimal "PRESS ANY KEY" gate on black; the first key / click / tap / pad
//     button starts the theme, and that input is swallowed so it neither skips the splash nor presses a title menu item.
//  Debug links that skip the splash (?stage= ?kit= ?m41splash=0 ...) are left alone.
(function () {
  'use strict';
  const Q = location.search || '', off = k => new RegExp('[?&]' + k + '=0(?:&|$)').test(Q);
  const skipQ = /[?&]m41splash=0(&|$)/.test(Q) || /[?&](stage|kit|gofloor|depth)=/.test(Q) || /[?&]unlockall=1(&|$)/.test(Q);
  if (window.FNDM2 && window.FNDM2.loaded) return;          // second copy (end of body): nothing to do
  const early = document.readyState === 'loading' && !document.querySelector('script[src*="audio.js"]');
  const M = window.FNDM2 = { on: !off('fndM2'), hold: !off('fndM2hold'), gate: !off('fndM2gate'), loaded: !early, lead: 1500, t: {}, log: [], err: [] };
  if (!M.on || skipQ) { window.FNDM2HOLD = false; return; }
  const W = () => Math.round(performance.now());
  const L = (...a) => { M.log.push([W()].concat(a)); };
  if (M.hold) window.FNDM2HOLD = true;
  if (early) {
    // hide the splash element until the hold ends (it is black anyway, this just keeps the logo from fading in early)
    try { const st = document.createElement('style'); st.id = 'fndm2style'; st.textContent = 'html.fndm2hold #m41splash{visibility:hidden!important}'; (document.head || document.documentElement).appendChild(st); document.documentElement.classList.add('fndm2hold'); } catch (e) { }
    const held = () => !!window.FNDM2HOLD;
    const swE = ev => { if (!held()) return; try { ev.stopImmediatePropagation(); if (ev.cancelable && !(ev.ctrlKey || ev.metaKey || ev.altKey)) ev.preventDefault(); } catch (e) { }
      if ((ev.type === 'keydown' && !ev.repeat) || ev.type === 'pointerdown' || ev.type === 'mousedown' || ev.type === 'touchstart') { try { if (typeof SFX !== 'undefined') { SFX.init(); if (SFX.ctx && SFX.ctx.state !== 'running') SFX.ctx.resume(); } } catch (e) { } (window.FNDM2.t.gesture = window.FNDM2.t.gesture || Math.round(performance.now())); } };
    for (const t of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend']) addEventListener(t, swE, { capture: true, passive: false });
    return;
  }
  const release = why => { if (!window.FNDM2HOLD && M.t.release) return; window.FNDM2HOLD = false; window.FNDM2REL = performance.now(); document.documentElement.classList.remove('fndm2hold'); M.t.release = W(); L('splash-release', why); dropGate(); };
  M.release = release;
  // safety: never hold the splash forever
  setTimeout(() => release('cap'), 20000);

  let gateEl = null, armed = false;
  function dropGate() { if (gateEl) { try { gateEl.remove(); } catch (e) { } gateEl = null; } }
  function showGate() {
    if (gateEl || !M.gate) return;
    gateEl = document.createElement('div'); gateEl.id = 'fndm2gate';
    gateEl.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#000;display:flex;align-items:center;justify-content:center;cursor:pointer;';
    const t = document.createElement('div');
    t.style.cssText = 'font-family:Georgia,"Times New Roman",serif;letter-spacing:.35em;font-size:clamp(14px,2.2vw,26px);color:#c9a24a;text-shadow:0 0 14px #6a1040;animation:fndm2pulse 1.8s ease-in-out infinite;';
    t.textContent = 'PRESS ANY KEY';
    const ks = document.createElement('style'); ks.textContent = '@keyframes fndm2pulse{0%,100%{opacity:.45}50%{opacity:1}}';
    gateEl.appendChild(ks); gateEl.appendChild(t); document.body.appendChild(gateEl); M.t.gate = W(); L('gate-shown');
  }
  const themePlaying = () => { try { return !!(SFX.ctx && SFX.ctx.state === 'running' && SFX.fm && SFX.fm.name === 'trk:menutheme'); } catch (e) { return false; } };
  let started = 0;
  function onStarted() {
    if (started) return; started = W(); M.t.song = started; L('song-started');
    dropGate();
    setTimeout(() => release('lead'), M.lead);
  }
  const t0 = performance.now();
  const iv = setInterval(() => {
    try {
      if (typeof SFX === 'undefined') return;
      if (!SFX.ctx && typeof G !== 'undefined' && G.state === 'title') { try { SFX.init(); } catch (e) { } }
      if (!SFX.ctx) return;
      if (themePlaying()) { onStarted(); clearInterval(iv); return; }
      if (SFX.ctx.state !== 'running' && !started && performance.now() - t0 > 600 && M.gate && window.FNDM2HOLD) { showGate();  }
      if (performance.now() - t0 > 19000) clearInterval(iv);
    } catch (e) { M.err.push(String(e)); }
  }, 50);
})();
