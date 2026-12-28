// ===== fndS77a: music resumes immediately after death on Retry or Continue to the Chapel =====
// Keeps the stage song decoded across death and preloads the Chapel song on the results screen.
// ?fndS77=0 restores the previous behavior.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS77 = { on: Q.get('fndS77') !== '0', v: 'fndS77a', log: [], err: [], retained: [] };
  if (!M.on || typeof SFX === 'undefined' || !window.M16 || !M16.on || !window.FNDM1 || !FNDM1.on || !FNDM1.dir) {
    M.on = false;
    return;
  }

  const FADE = 0.35;
  const key = n => 'trk:m16_' + n;
  const err = (where, e) => { if (M.err.length < 20) M.err.push(where + ': ' + String(e && e.message || e)); };
  const log = (...a) => { M.log.push([Math.round(performance.now())].concat(a)); if (M.log.length > 60) M.log.shift(); };
  const state = () => typeof G !== 'undefined' && G ? G.state : '';
  const dead = () => state() === 'dead' || state() === 'results';
  const ready = n => !!(n && M16.stOf(n) === 'ready' && SFX.buf[key(n)]);
  const copy = (a, b) => { for (const k of Object.keys(a)) { try { b[k] = a[k]; } catch (e) { } } return b; };

  let session = false, retained = new Set(), restart = null, depth = 0;
  const known = new Set();
  const sources = new Set();

  function remember(fm) {
    if (fm) known.add(fm);
    if (known.size > 12) {
      for (const f of known) {
        if (f !== SFX.fm && f !== fm) { known.delete(f); if (known.size <= 12) break; }
      }
    }
  }

  // Track music sources, including voices the director has already started fading out.
  const outs = new WeakMap();
  const oldConnect = AudioNode.prototype.connect;
  const oldDisconnect = AudioNode.prototype.disconnect;
  AudioNode.prototype.connect = function (dst) {
    const r = oldConnect.apply(this, arguments);
    try {
      if (typeof AudioNode !== 'undefined' && dst instanceof AudioNode) {
        let s = outs.get(this);
        if (!s) outs.set(this, s = new Set());
        s.add(dst);
      }
    } catch (e) { }
    return r;
  };
  AudioNode.prototype.disconnect = function () {
    const r = oldDisconnect.apply(this, arguments);
    try {
      if (!arguments.length) outs.delete(this);
      else if (outs.has(this)) outs.get(this).delete(arguments[0]);
    } catch (e) { }
    return r;
  };
  function reachesMusic(n, seen) {
    if (!n) return false;
    if (n === SFX.musBus || n === SFX.musVol) return true;
    seen = seen || new Set();
    if (seen.has(n) || seen.size > 12) return false;
    seen.add(n);
    for (const d of outs.get(n) || []) if (reachesMusic(d, seen)) return true;
    return false;
  }
  const oldStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function () {
    const r = oldStart.apply(this, arguments);
    try {
      if (this.buffer && this.buffer.duration > 8 && reachesMusic(this)) {
        sources.add(this);
        this.addEventListener('ended', () => sources.delete(this), { once: true });
      }
    } catch (e) { }
    return r;
  };

  function position(fm) {
    if (!fm || !fm.m1 || !SFX.ctx) return null;
    const t = SFX.ctx.currentTime - fm.m1.t0 + fm.m1.off, lp = fm.m1.lp;
    if (lp && t > lp.le) return lp.ls + ((t - lp.ls) % Math.max(0.5, lp.le - lp.ls));
    return Math.max(0, t);
  }

  function stopSource(s) {
    try { s.stop(0); } catch (e) { }
    try { s.disconnect(); } catch (e) { }
    sources.delete(s);
    // The source is already silent and detached. Tell the single-track guards now,
    // rather than waiting for the browser's ended event after the level has rebuilt,
    // so they do not hold the new song behind a voice that can no longer be heard.
    try { s.dispatchEvent(new Event('ended')); } catch (e) { }
  }

  function silence(except) {
    if (!SFX.ctx) return;
    remember(SFX.fm);
    const t = SFX.ctx.currentTime;
    for (const fm of known) {
      if (fm === except) continue;
      if (fm === SFX.fm && fm.m1 && !/_st$/.test(fm.name) && fm.name !== 'trk:menutheme') {
        const p = position(fm);
        if (p != null) FNDM1.pos[fm.name] = p;
      }
      try {
        fm.g.gain.cancelScheduledValues(t);
        fm.g.gain.setValueAtTime(0, t);
      } catch (e) { }
      try { fm.g.disconnect(); } catch (e) { }
      for (const v of fm.v || []) {
        stopSource(v.s);
      }
      known.delete(fm);
    }
    const keep = new Set(except ? (except.v || []).map(v => v.s) : []);
    for (const s of sources) {
      if (keep.has(s)) continue;
      stopSource(s);
    }
    if (!except || SFX.fm !== except) SFX.fm = except || null;
  }

  function loopOf(name, b) {
    if (/_st$/.test(name) || /^trk:m19_ix_/.test(name)) return null;
    const k = name.replace(/^trk:(m16_)?/, ''), S = window.M16_SEGS && M16_SEGS[k];
    if (S && /^trk:m16_/.test(name) && Math.abs(b.duration - (S[2] + S[3])) < 0.6) return { ls: 0, le: S[2], xf: 0, cut: 1 };
    const xf = Math.min(2.0, b.duration / 6);
    return { ls: xf, le: b.duration, xf, whole: 1 };
  }
  function bake(name, b, lp) {
    if (!FNDM1.loop || !lp || lp.cut || !lp.xf || b.__m1bake) return;
    const sr = b.sampleRate, n = Math.floor(lp.xf * sr), e = Math.floor(lp.le * sr), s = Math.floor(lp.ls * sr);
    if (n < 64 || e - n < s || s - n < 0) return;
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n;
        d[e - n + i] = d[e - n + i] * Math.cos(x * Math.PI / 2) + d[s - n + i] * Math.sin(x * Math.PI / 2);
      }
    }
    b.__m1bake = 1;
    FNDM1.n.bake++;
  }

  function start(name) {
    const c = SFX.ctx, b = SFX.buf[name];
    if (!c || !b) return false;
    if (c.state === 'suspended') { try { const p = c.resume(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
    const lp = loopOf(name, b);
    bake(name, b, lp);
    silence(null);

    let off = 0;
    if (!/_st$/.test(name)) {
      if (FNDM1.pos[name] != null) off = FNDM1.pos[name];
      else {
        try {
          const X = window.M19 && M19.xf;
          if (X && X.resume && X.resume[name] != null) off = X.resume[name];
        } catch (e) { }
      }
    }
    off = Math.max(0, off || 0);
    if (off > b.duration - 1) off = 0;

    const t = c.currentTime;
    const g = c.createGain();
    g.connect(SFX.musBus || SFX.master);
    const s = c.createBufferSource();
    s.buffer = b;
    if (lp) { s.loop = true; s.loopStart = lp.ls; s.loopEnd = lp.le; }
    s.connect(g);
    const tv = SFX.muted || !SFX.musicOn ? 0 : (SFX.fileVol[name] ?? 0.5);
    const N = 32, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) curve[i] = 0.0001 + (Math.max(0.0001, tv) - 0.0001) * Math.sin((i / (N - 1)) * Math.PI / 2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.setValueCurveAtTime(curve, t, FADE);
    s.start(t, off);
    const v = { s, g, t0: t, next: true, off };
    const fm = { name, g, buf: { duration: 1e9 }, real: b, v: [v], xf: 0, off: 0, m1: { t0: t, off, lp, fadeUntil: t + FADE + 0.05 } };
    s.onended = () => { if (SFX.fm === fm && !lp) fm.ended = true; };
    SFX.fm = fm;
    remember(fm);
    FNDM1.n.xf++;
    FNDM1.log.push([+t.toFixed(2), 'in', name, 'off', +off.toFixed(1), 'xf', FADE, 'from', null]);
    if (restart) {
      restart.started = true;
      restart.fm = fm;
      restart.target = name;
      M.last = { kind: restart.kind, track: name, ms: +(performance.now() - restart.t0).toFixed(1), fade: FADE };
    }
    log('start', name);
    return true;
  }

  function stagePair() {
    try {
      if (SFX.stageKey === 'hub') return ['hub', 'hub'];
      if (RUN.m13sanct === 1 && (RUN.stage | 0) === 11) return M16.map.stage.chapel;
      if (SFX.stageKey === 'abyss') return M16.map.stage.abyss;
      return M16.map.stage[String(RUN.stage | 0)] || M16.map.stage['1'];
    } catch (e) { return M16.map.stage['1']; }
  }
  function syncRetained() { M.retained = Array.from(retained); }

  function observe() {
    if (typeof G === 'undefined' || !G || typeof RUN === 'undefined' || !RUN) return;
    if (restart && restart.building) return;
    if (dead()) {
      if (!session) {
        session = true;
        retained = new Set();
        const pair = stagePair() || [];
        for (const n of pair) {
          const st = M16.stOf(n);
          if (st === 'ready' || st === 'loading') retained.add(n);
        }
        syncRetained();
        log('retain', M.retained.slice());
      }
      if (state() === 'results' && SFX.ctx) preload();
    } else if (session && !restart) {
      // Left the death/results screen another way (for example, back to the title).
      session = false;
      retained.clear();
      syncRetained();
    }
  }

  let preloaded = false;
  function preload() {
    if (!session || !SFX.ctx) return;
    const list = ['hub'];
    const retry = (M16.map.stage['1'] || ['s13'])[0];
    list.push(retry);
    for (const n of list) {
      if (!retained.has(n)) retained.add(n);
      if (!M16.stOf(n)) {
        M16.warm(n);
        log('preload', n);
      }
      if (ready(n)) {
        const b = SFX.buf[key(n)];
        try { bake(key(n), b, loopOf(key(n), b)); } catch (e) { err('bake', e); }
      }
    }
    preloaded = true;
    syncRetained();
  }

  // m16 consults M21L.held for every buffer it is about to release.
  (function hookRetention() {
    const L = window.M21L || (window.M21L = { on: false, ixkeep: false });
    const original = L.held;
    const originallyEnabled = !!L.ixkeep;
    L.held = function (kn, n) {
      try {
        observe();
        if (session && kn === key(n) && retained.has(n)) return true;
      } catch (e) { err('retain', e); }
      if (originallyEnabled && typeof original === 'function') return original.apply(this, arguments);
      return false;
    };
    if (!originallyEnabled) L.ixkeep = true;
  })();

  function urgent() {
    return !!((restart && !restart.started) || (session && dead()));
  }

  // Bypass fndw1's two deferred loading steps for the songs needed by a restart.
  const prevFetch = window.fetch;
  if (typeof prevFetch === 'function') {
    const f = function (u) {
      if (urgent() && typeof u === 'string' && u.length > 200000 && u.startsWith('data:')) {
        try {
          return prevFetch.call(window, new Request(u, arguments[1]));
        } catch (e) { err('fetch', e); }
      }
      return prevFetch.apply(this, arguments);
    };
    copy(prevFetch, f);
    window.fetch = f;
  }

  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (OC && OC.prototype && window.BaseAudioContext &&
      Object.prototype.hasOwnProperty.call(BaseAudioContext.prototype, 'decodeAudioData') &&
      Object.prototype.hasOwnProperty.call(OC.prototype, 'decodeAudioData')) {
    const prevDecode = OC.prototype.decodeAudioData;
    const directDecode = BaseAudioContext.prototype.decodeAudioData;
    if (String(prevDecode).includes("waitCalm('trim')")) {
      OC.prototype.decodeAudioData = function (ab, ok, no) {
        if (urgent() && ab && ab.byteLength > 1000000) return directDecode.apply(this, arguments);
        return prevDecode.apply(this, arguments);
      };
    }
  }

  // Release any fndw1 wait that began before the death or restart.
  const raf = window.requestAnimationFrame;
  if (typeof raf === 'function') {
    const deferred = new WeakMap();
    window.requestAnimationFrame = function (cb) {
      if (typeof cb === 'function' && cb.name === 'go') {
        let isDeferred = deferred.get(cb);
        if (isDeferred === undefined) {
          try { isDeferred = Function.prototype.toString.call(cb).includes('M.mus.push([tag'); }
          catch (e) { isDeferred = false; }
          deferred.set(cb, isDeferred);
        }
        if (isDeferred) {
          return raf.call(window, function (ts) {
            if (!urgent() || typeof G === 'undefined' || !G) return cb.call(this, ts);
            const fade = G.fade;
            try { G.fade = 1; return cb.call(this, ts); }
            finally { G.fade = fade; }
          });
        }
      }
      return raf.apply(window, arguments);
    };
  }

  function predicted(kind) {
    if (kind === 'hub') return 'hub';
    const pair = M16.map.stage['1'] || ['s13', 's13c'];
    if (ready(pair[0])) return pair[0];
    if (ready(pair[1])) return pair[1];
    return pair[0];
  }

  function targetNow(boss) {
    const want = SFX.musicWant(boss);
    if (want === 'trk:fnds73_arena') return want;
    const seg = M16.wantSeg;
    if (seg && seg !== 'results' && M16.seg[seg]) return key(seg);
    return want;
  }

  function finishCache() {
    if (!restart) return;
    if (restart.started) {
      session = false;
      retained.clear();
      preloaded = false;
    } else if (restart.target && restart.target.startsWith('trk:m16_')) {
      const n = restart.target.slice(8);
      retained = new Set([n]);
      session = true;
    }
    syncRetained();
  }

  function advance(boss) {
    if (!restart || restart.building) return false;
    if (dead()) return false;
    if (state() === 'title') { cancel(); return false; }
    const target = targetNow(boss);
    if (target) restart.target = target;
    if (restart.started && SFX.fm === restart.fm && (!target || SFX.fm.name === target)) return true;
    if (restart.started && SFX.fm && SFX.fm !== restart.fm) {
      // Another legitimate transition has already taken over.
      restart.done = true;
      return true;
    }
    if (target && SFX.buf[target]) {
      start(target);
      finishCache();
      return true;
    }
    if (target && target.startsWith('trk:m16_')) {
      const n = target.slice(8);
      retained.add(n);
      session = true;
      syncRetained();
      if (!M16.stOf(n)) M16.warm(n);
    }
    return false;
  }

  function cancel() {
    restart = null;
    if (!dead()) {
      session = false;
      retained.clear();
      preloaded = false;
      syncRetained();
    }
  }

  let baseFile = null, wrappedFile = null;
  function installFile() {
    if (typeof SFX.fileMusic !== 'function' || SFX.fileMusic === wrappedFile || SFX.fileMusic._fnds77) return;
    const base = SFX.fileMusic;
    baseFile = base;
    const w = function (boss) {
      try {
        remember(SFX.fm);
        observe();
        if (restart) {
          if (restart.building) return true;
          if (dead()) {
            cancelRestartOnDeath();
          } else {
            const ok = advance(boss);
            if (!ok && restart && performance.now() - restart.t0 < 30000) return true;
            if (restart) {
              const hold = FNDM1.st().hold;
              // Keep the restarted song intact while the old death hold expires.
              if (hold > 0 && restart.started && SFX.fm === restart.fm) {
                // Let the director update its state only after the hold; m16 was updated by advance().
                return true;
              }
              restart = null;
            }
          }
        }
      } catch (e) { err('music', e); restart = null; }
      const r = base.apply(this, arguments);
      try { remember(SFX.fm); observe(); } catch (e) { err('after', e); }
      return r;
    };
    copy(base, w);
    w._fnds77 = 1;
    wrappedFile = w;
    SFX.fileMusic = w;
  }

  function cancelRestartOnDeath() {
    restart = null;
    observe();
  }

  function kick() {
    if (!SFX.ctx || typeof SFX.fileMusic !== 'function') return;
    SFX.fileMusic(!!(SFX.mus && SFX.mus.boss));
  }

  function hookRestart(name, kind) {
    const f = window[name];
    if (typeof f !== 'function' || f._fnds77) return;
    const w = function () {
      if (depth > 0 || !dead() || !SFX.ctx) return f.apply(this, arguments);
      let began = false;
      try {
        observe();
        // The full-kit debug retry reloads the page; leave that path to the reload.
        const reloads = kind === 'retry' && window.DEBUGALL && DEBUGALL.on;
        if (!reloads) {
          installFile();
          restart = { kind, t0: performance.now(), building: true, started: false, target: key(predicted(kind)), fm: null };
          began = true;
          silence(null);
          const n = predicted(kind);
          if (ready(n)) start(key(n));
          else {
            retained.add(n);
            session = true;
            syncRetained();
            M16.warm(n);
          }
        }
      } catch (e) { err('begin', e); }

      depth++;
      let result;
      try {
        result = f.apply(this, arguments);
      } finally {
        depth--;
        if (began && restart) {
          try {
            restart.building = false;
            if (dead()) {
              // The restart did not take place.
              if (restart.started) silence(null);
              restart = null;
            } else if (state() === 'title') {
              cancel();
            } else {
              finishCache();
              // Synchronize the music map now. If the destination differs from the prediction,
              // advance() replaces the early track before returning to the game.
              kick();
              if (restart && restart.started) finishCache();
            }
          } catch (e) { err('end', e); }
        }
      }
      return result;
    };
    copy(f, w);
    w._fnds77 = 1;
    window[name] = w;
    try {
      if (name === 'newRun') newRun = w;
      else if (name === 'enterHub') enterHub = w;
    } catch (e) { }
  }

  function install() {
    try {
      installFile();
      hookRestart('newRun', 'retry');
      hookRestart('enterHub', 'hub');
    } catch (e) { err('install', e); }
  }
  install();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  window.addEventListener('load', install, { once: true });

  setInterval(() => {
    try {
      install();
      observe();
      if (restart && !restart.building) {
        if (dead()) cancelRestartOnDeath();
        else if (!restart.started || FNDM1.st().hold <= 0) kick();
      }
    } catch (e) { err('tick', e); }
  }, 50);

  M.st = () => ({
    on: M.on, session, retained: Array.from(retained), preloaded,
    restart: restart && { kind: restart.kind, building: restart.building, started: restart.started, target: restart.target },
    last: M.last || null, log: M.log.slice(), err: M.err.slice()
  });
})();
