// ===== fndS75a: Bighouse Entertainment from first paint, then the new title screen and its music =====
// The initial splash is static markup in index.html, so it is painted before any game script runs.
// ?fndS75=0 restores the previous boot sequence.
(function () {
  'use strict';
  if (window.FNDS75) {
    if (window.FNDS75.attach) window.FNDS75.attach();
    return;
  }
  const Q = location.search || '';
  const off = /[?&]fndS75=0(?:&|$)/.test(Q);
  const debug = /[?&]m41splash=0(&|$)/.test(Q) || /[?&](stage|kit|gofloor|depth)=/.test(Q) || /[?&]unlockall=1(&|$)/.test(Q);
  const root = document.documentElement;
  const M = window.FNDS75 = { v: 'fndS75a', on: !off && !debug, phase: 'splash', skipped: null, music: 'held', gesture: false, t: {}, err: [] };
  if (!M.on) {
    root.classList.add('fnds75-off');
    M.phase = 'off';
    return;
  }

  const fail = (where, e) => { if (M.err.length < 12) M.err.push(where + ': ' + String(e && e.message || e)); };
  const now = () => performance.now();
  const mark = k => { M.t[k] = Math.round(now()); };
  const sfx = () => { try { return typeof SFX !== 'undefined' ? SFX : null; } catch (e) { return null; } };
  const game = () => { try { return typeof G !== 'undefined' ? G : null; } catch (e) { return null; } };

  // Retire the old music-first hold, which hid the studio splash and exposed the legacy title.
  window.FNDM2 = { on: false, hold: false, gate: false, loaded: true, lead: 0, t: {}, log: [], err: [] };
  // Keep the hidden legacy splash controller (and its gamepad lock) alive until our transition ends.
  window.FNDM2HOLD = true;

  const HOLD = 2450, FADE = 350, CAP = 30000;
  const began = now();
  let shownAt = began, parsed = false, musicAllowed = false;
  let fadeAt = 0, audioHooked = false, musicTimer = 0, preloaded = false, savedSynth = null;
  let padBase = null, skipKeys = {}, skipPointer = false, guardUntil = 0;
  const gp0 = typeof navigator.getGamepads === 'function' ? navigator.getGamepads : null;

  function pads() {
    try { return gp0 ? Array.from(gp0.call(navigator) || []) : []; } catch (e) { return []; }
  }
  function buttons() {
    const down = [];
    for (const p of pads()) if (p && p.buttons) {
      for (let i = 0; i < p.buttons.length; i++) {
        const b = p.buttons[i];
        if (b && (b.pressed || b.value > 0.5)) down.push(p.index + ':' + i);
      }
    }
    return down;
  }

  // Keep the audio engine and decoding alive during the splash, but do not start any music yet.
  function attach() {
    const S = sfx();
    if (!S) return;
    try {
      if (!audioHooked) {
        const desc = Object.getOwnPropertyDescriptor(S, 'fileMusic');
        if (desc && desc.configurable && 'value' in desc) {
          let raw = S.fileMusic;
          let wrapped = null;
          const wrap = fn => {
            if (typeof fn !== 'function') return fn;
            const w = function () {
              if (!musicAllowed) {
                try { if (this.ctx && typeof this.musicWant === 'function') this.musicWant(arguments[0]); } catch (e) { }
                return true;
              }
              return fn.apply(this, arguments);
            };
            Object.assign(w, fn);
            return w;
          };
          wrapped = wrap(raw);
          Object.defineProperty(S, 'fileMusic', {
            configurable: true,
            enumerable: desc.enumerable,
            get() { return wrapped; },
            set(fn) {
              if (fn === wrapped) return;
              raw = fn;
              wrapped = wrap(fn);
            }
          });
          audioHooked = true;
          M.restoreAudio = () => {
            // Preserve any flags later modules wrote onto the wrapper.
            if (typeof raw === 'function' && typeof wrapped === 'function') {
              try { Object.assign(raw, wrapped); } catch (e) { }
            }
            Object.defineProperty(S, 'fileMusic', { configurable: true, enumerable: desc.enumerable, writable: true, value: raw });
          };
        }
      }
      if (!musicAllowed) silence();
    } catch (e) { fail('attach', e); }
  }
  M.attach = attach;

  // Defensive cleanup for any legacy music source that bypasses the music director.
  function silence() {
    const S = sfx();
    if (!S || musicAllowed) return;
    try {
      if (S.fm) {
        const fm = S.fm;
        S.fm = null;
        try { fm.g.disconnect(); } catch (e) { }
        for (const v of fm.v || []) { try { v.s.stop(); } catch (e) { } }
      }
      if (S.mus && S.mus.g && S.mus.g.gain.value !== 0) {
        savedSynth = { g: S.mus.g, value: S.mus.g.gain.value };
        S.mus.g.gain.setValueAtTime(0, S.ctx.currentTime);
      }
    } catch (e) { fail('silence', e); }
  }

  function unlock() {
    const S = sfx();
    if (!S) return null;
    try {
      if (!S.ctx && typeof S.init === 'function') S.init();
      if (S.ctx && S.ctx.state !== 'running' && S.ctx.state !== 'closed') {
        const p = S.ctx.resume();
        if (p && p.catch) p.catch(() => { });
      }
    } catch (e) { fail('unlock', e); }
    return S;
  }

  const AUDIO_EVENTS = ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];
  let watchedCtx = null;

  function playing() {
    const S = sfx();
    return !!(S && S.ctx && S.ctx.state === 'running' && S.fm);
  }

  function stopAudioListeners() {
    for (const t of AUDIO_EVENTS) removeEventListener(t, onAudioGesture, true);
    removeEventListener('gamepadconnected', onPadConnected, true);
    if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
  }

  function startMusic() {
    if (!musicAllowed) return;
    try {
      const g = game();
      if (g && g.state !== 'title') {
        // The player has already entered the game; its own music director takes over.
        stopAudioListeners();
        M.music = 'left-title';
        return;
      }
      const S = unlock();
      if (!S || !S.ctx) { M.music = 'waiting'; return; }
      if (watchedCtx !== S.ctx) {
        watchedCtx = S.ctx;
        try {
          S.ctx.addEventListener('statechange', () => {
            if (musicAllowed && S.ctx && S.ctx.state === 'running' && musicTimer) startMusic();
          });
        } catch (e) { }
      }
      if (window.FNDM1 && FNDM1.ensureTitle) FNDM1.ensureTitle();
      if (!S.fm && typeof S.fileMusic === 'function') S.fileMusic(!!(S.mus && S.mus.boss));
      if (playing()) {
        if (M.music !== 'playing') { M.music = 'playing'; mark('music'); }
        stopAudioListeners();
      } else {
        M.music = S.ctx.state === 'running' ? 'loading' : 'waiting';
      }
    } catch (e) { fail('music', e); }
  }

  function onAudioGesture(ev) {
    if (ev.type === 'keydown' && ev.repeat) return;
    M.gesture = true;
    // Unlock synchronously inside the user gesture, including when the splash is skipped.
    unlock();
    if (musicAllowed) startMusic();
  }
  function onPadConnected() {
    if (musicAllowed) startMusic();
  }
  for (const t of AUDIO_EVENTS) addEventListener(t, onAudioGesture, { capture: true, passive: true });
  addEventListener('gamepadconnected', onPadConnected, true);

  const EV = ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend', 'contextmenu', 'wheel'];

  function skip(how) {
    if (M.phase !== 'splash') return;
    if (!M.skipped) { M.skipped = how; mark('skip'); }
    tick();
  }
  M.skip = skip;

  function swallow(ev) {
    const t = ev.type;
    const key = t === 'keydown' || t === 'keyup' || t === 'keypress';
    const combo = key && (ev.ctrlKey || ev.metaKey || ev.altKey);
    const fkey = key && /^F[0-9]+$/.test(ev.code || '');
    const block = () => {
      try { ev.stopImmediatePropagation(); if (ev.cancelable && !combo && !fkey) ev.preventDefault(); } catch (e) { }
    };

    if (M.phase === 'splash' || M.phase === 'fade') {
      block();
      if (t === 'keyup') delete skipKeys[ev.code || ev.key];
      if (t === 'click') skipPointer = false;
      if (t === 'keydown' && !ev.repeat && !combo && !/^(Shift|Control|Alt|Meta|OS|Fn|CapsLock)/.test(ev.code || '')) {
        skipKeys[ev.code || ev.key] = true;
        skip('key');
      } else if (t === 'pointerdown' || t === 'mousedown' || t === 'touchstart') {
        skipPointer = true;
        skip(t === 'touchstart' ? 'tap' : 'click');
      }
      return;
    }

    // A skip gesture must not also dismiss the photosensitivity notice or activate the title menu.
    const code = ev.code || ev.key;
    if (key && skipKeys[code]) {
      block();
      if (t === 'keyup') delete skipKeys[code];
      return;
    }
    if (skipPointer && !key) {
      if (t === 'pointerdown' || t === 'mousedown' || t === 'touchstart') {
        skipPointer = false;
        return;
      }
      if (now() <= guardUntil || t === 'pointerup' || t === 'mouseup' || t === 'touchend' || t === 'click') {
        block();
        if (t === 'click') skipPointer = false;
      }
    }
  }
  for (const t of EV) addEventListener(t, swallow, { capture: true, passive: false });

  function ready() {
    if (!parsed) return false;
    const g = game();
    if (!g) return false;
    if (g.state === 'play') return true;
    if (g.state !== 'title') return false;
    const T = window.FNDS67;
    if (T && T.on) {
      if (T.stats.framesDrawn > 0) return true;
      // Sub-screens can replace the main menu; accept them only after the new backdrop was baked.
      try {
        const TM = window.M12 && M12.TM;
        if (T.stats.baked && ((TM && (TM.hide || TM.ctrl)) || (window.OPT && OPT.open) || (window.M9 && M9.codex))) return true;
      } catch (e) { }
      return false;
    }
    return /[?&]fndS67=0(?:&|$)/.test(Q);
  }

  function finish(why) {
    if (M.phase === 'done') return;
    const el = document.getElementById('fnds75splash');
    if (el) el.remove();
    root.classList.remove('fnds75-cover');
    root.classList.add('fnds75-reveal', 'fnds75-done');
    M.phase = 'done';
    mark('end');
    M.t.why = why;
    guardUntil = now() + 300;
    clearInterval(timer);
    window.FNDM2HOLD = false;
    try {
      if (window.M41 && M41.on && !M41.done && typeof M41.finish === 'function') {
        M41.shown = true;
        if (M.skipped) M41.skipped = M.skipped;
        M41.finish(M.skipped ? 'skip' : 'auto');
      }
    } catch (e) { fail('finish', e); }
    if (!musicAllowed) releaseMusic();
  }

  function releaseMusic() {
    attach();
    musicAllowed = true;
    // The wrapper remains installed and now passes every call straight through.
    delete M.restoreAudio;
    try {
      const S = sfx();
      if (savedSynth && S && S.ctx && !S.fm) savedSynth.g.gain.setValueAtTime(savedSynth.value, S.ctx.currentTime);
      savedSynth = null;
    } catch (e) { fail('synth', e); }
    mark('musicAttempt');
    musicTimer = setInterval(() => {
      try {
        if (buttons().length) { M.gesture = true; }
        startMusic();
      } catch (e) { fail('musicTimer', e); }
    }, 100);
    startMusic();
  }

  function tick() {
    if (M.phase === 'done') return;
    try {
      attach();
      const t = now();
      // Start decoding the title track during the splash without playing it.
      if (!preloaded && window.MENUTHEME && game() && game().state === 'title') {
        const S = sfx();
        if (S) {
          preloaded = true;
          try { if (!S.ctx) S.init(); mark('preload'); } catch (e) { fail('preload', e); }
        }
      }
      if (M.phase === 'splash') {
        const d = buttons();
        if (padBase === null) padBase = d;
        else {
          if (d.some(x => padBase.indexOf(x) < 0)) {
            M.gesture = true;
            unlock();
            if (!M.skipped) { M.skipped = 'pad'; mark('skip'); }
          }
          padBase = padBase.filter(x => d.indexOf(x) >= 0);
        }
        const elapsed = t - shownAt;
        if ((M.skipped || elapsed >= HOLD) && ready()) {
          // Make sure the canvas underneath the splash contains the new title before revealing it.
          try { if (typeof render === 'function' && game().state === 'title') render(0); } catch (e) { fail('render', e); }
          M.phase = 'fade';
          fadeAt = now();
          mark('transition');
          root.classList.remove('fnds75-cover');
          root.classList.add('fnds75-reveal');
          const el = document.getElementById('fnds75splash');
          if (el) {
            el.style.transition = 'opacity ' + (M.skipped ? 200 : FADE) + 'ms ease';
            void el.offsetWidth;
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
          releaseMusic();
        } else if (t - began > CAP && parsed) {
          // Never leave the player stuck if a game module failed to load.
          fail('timeout', 'title did not become ready');
          finish('auto');
        }
      } else if (M.phase === 'fade') {
        if (t - fadeAt >= (M.skipped ? 200 : FADE)) finish(M.skipped ? 'skip' : 'auto');
      }
    } catch (e) { fail('tick', e); }
  }

  const timer = setInterval(tick, 40);
  function onParsed() { parsed = true; mark('parsed'); attach(); tick(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onParsed, { once: true });
  else onParsed();

  // Count the visible duration from the first animation frame.
  requestAnimationFrame(() => { shownAt = now(); mark('firstFrame'); });

  // Gamepad polling continues after the transition only while music is waiting for input.
  // The music timer above reads the same controller state.
})();
