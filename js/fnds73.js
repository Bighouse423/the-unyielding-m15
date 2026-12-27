// ===== fndS73a: Daniel's 51.1s Recording (Dec 26 @ 10:26 PM), Stage 6 Arena =====
// Lazy-loaded full instrumental. Title, hub, chapel, bosses, death, results and victory keep their existing music.
// ?fndS73=0 disables this addition completely.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS73 = { on: false, ver: 'fndS73a', stage: 6, status: 'idle', err: [], loads: 0 };
  if (Q.get('fndS73') === '0' || typeof SFX === 'undefined') return;
  M.on = true;

  const NAME = 'trk:fnds73_arena';
  const URL = 'js/fnds73_track.js?v=fndS73a';
  const LOOP_START = 2.5, LOOP_END = 160.0;
  // -15.9 LUFS at gain 0.60 matches the existing Stage 4-6 music (-15.7 LUFS at 0.596).
  const VOL = 0.600;
  M.name = NAME; M.url = URL;

  let buffer = null, pending = null, retryAt = 0, attempts = 0, awaySince = 0;
  let transition = null;
  const ER = e => { if (M.err.length < 20) M.err.push(String(e && e.message || e)); };
  const now = () => SFX.ctx ? SFX.ctx.currentTime : 0;

  function inRun() {
    return typeof G !== 'undefined' && typeof RUN !== 'undefined' && RUN.on &&
      !RUN.hub && G.state !== 'title' && G.state !== 'victory' &&
      SFX.stageKey !== 'hub' && SFX.stageKey !== 'victory' && SFX.stageKey !== 'abyss';
  }
  function inArena() {
    return inRun() && (RUN.stage | 0) === 6 && G.state !== 'dead' && G.state !== 'results';
  }
  // Load only when the player enters Stage 6.
  function preload() { return false; }

  function trackBytes() {
    return new Promise((ok, no) => {
      const sc = document.createElement('script');
      let done = false;
      const finish = (err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        sc.onload = null; sc.onerror = null;
        sc.remove();
        const b64 = window.M20E_FULL && window.M20E_FULL.fnds73;
        if (window.M20E_FULL) delete window.M20E_FULL.fnds73;
        if (err) { no(err); return; }
        if (!b64) { no(new Error('no data ' + URL)); return; }
        if (!inArena()) { ok(null); return; }
        fetch('data:application/octet-stream;base64,' + b64).then(r => r.arrayBuffer()).then(ok, no);
      };
      const timer = setTimeout(() => finish(new Error('timeout ' + URL)), 30000);
      sc.src = URL;
      sc.async = true;
      sc.onload = () => finish(null);
      sc.onerror = () => finish(new Error('script ' + URL));
      document.head.appendChild(sc);
    });
  }

  function decode(ab) {
    let oc = null;
    try {
      const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (OC) oc = new OC(2, 32000, 32000);
    } catch (e) { }
    const run = (ctx, data) => new Promise((ok, no) => {
      try {
        const p = ctx.decodeAudioData(data, ok, no);
        if (p && p.catch) p.catch(no);
      } catch (e) { no(e); }
    });
    if (!oc) return run(SFX.ctx, ab);
    const copy = ab.slice(0);
    return run(oc, ab).catch(() => run(SFX.ctx, copy));
  }

  function load() {
    if (pending || !SFX.ctx) return pending;
    if (buffer && SFX.buf[NAME] === buffer) return Promise.resolve(buffer);
    if (Date.now() < retryAt || attempts >= 3) return null;
    attempts++;
    M.status = 'loading'; M.loads++;
    pending = trackBytes().then(ab => ab ? decode(ab) : null).then(b => {
      if (!b) { pending = null; M.status = 'idle'; attempts = 0; return null; }
      pending = null;
      if (!inArena() && !preload()) { M.status = 'idle'; attempts = 0; return null; }
      // The loop seam is already rendered into the file; do not process it again on the main thread.
      b.__m1bake = true;
      buffer = b;
      SFX.buf[NAME] = b;
      SFX.fileVol[NAME] = VOL;
      SFX.fileXF[NAME] = 2.0;
      M.status = 'ready'; attempts = 0;
      return b;
    }).catch(e => {
      pending = null; M.status = 'error'; retryAt = Date.now() + 5000;
      ER(e);
      return null;
    });
    return pending;
  }

  // Use the pre-rendered seamless loop, excluding the short faded tail at the end of the file.
  const start0 = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function () {
    try {
      if (buffer && this.buffer === buffer) {
        this.loop = true;
        this.loopStart = LOOP_START;
        this.loopEnd = Math.min(LOOP_END, buffer.duration);
      }
    } catch (e) { ER(e); }
    return start0.apply(this, arguments);
  };

  function fixLoopMeta() {
    const fm = SFX.fm;
    if (fm && fm.name === NAME && fm.m1 && fm.m1.lp && !fm.m1.lp.f73) {
      fm.m1.lp = { ls: LOOP_START, le: LOOP_END, xf: 0, cut: 1, f73: 1 };
    }
  }

  const baseWant = SFX.musicWant;
    function select(boss, base) {
    if (!inArena()) return base;
    if (boss || (SFX.mus && SFX.mus.boss)) return base;
    if (G.boss && G.boss.alive !== false && !G.boss.dead && G.boss.awake && G.boss.hp > 0 &&
        window.M16 && (M16.state === 'sting' || M16.state === 'fight')) return base;
    if (window.M16 && M16.place === 6 && (M16.state === 'sting' || M16.state === 'fight')) return base;

    // Only take over the normal Arena stage music. Boss, mini-boss and special cues retain priority.
    const normal = base === 'trk:m16_s46' || base === 'trk:m16_s46c';
    const waiting = !base && window.M16 && M16.place === 6 &&
      (M16.state === 'explore' || M16.state === 'combat' || M16.state === 'base' || M16.state === 'idle');
    if (!normal && !waiting) return base;
    if (!buffer || SFX.buf[NAME] !== buffer) {
      if (buffer && SFX.buf[NAME] !== buffer) { buffer = null; M.status = 'idle'; }
      load();
      return base;
    }
    return NAME;
  }

  SFX.musicWant = function (boss) {
    const base = baseWant.apply(this, arguments);
    try {
      let want = select(boss, base);
      if (transition) {
        // While the outgoing song fades, keep the director on that song.
        if (want === transition.target && SFX.fm === transition.from) return transition.from.name;
        if (want !== transition.target) cancelTransition();
      }
      return want;
    } catch (e) { ER(e); return base; }
  };

  function restore(fm) {
    if (!fm || !fm.g || !SFX.ctx || SFX.fm !== fm) return;
    try {
      const t = now(), g = fm.g.gain, v = Math.max(0.0001, g.value);
      g.cancelScheduledValues(t);
      g.setValueAtTime(v, t);
      const tv = SFX.muted || !SFX.musicOn ? 0 : (SFX.fileVol[fm.name] ?? 0.5);
      g.linearRampToValueAtTime(Math.max(0.0001, tv), t + 0.4);
      if (fm.m1) fm.m1.fadeUntil = t + 0.45;
    } catch (e) { ER(e); }
  }
  function cancelTransition() {
    if (!transition) return;
    const tr = transition; transition = null;
    clearTimeout(tr.timer);
    restore(tr.from);
  }

  // Sequential fade: the outgoing song fades down completely before the next song fades in.
  // This preserves the game's single-music-track rule (no overlapping songs).
  const baseFile = SFX.fileMusic;
  let completed = null;
  function wrapped(boss) {
    try {
      fixLoopMeta();
      if (window.FNDM1 && FNDM1.on && FNDM1.dir && SFX.ctx && SFX.ctx.state === 'running') {
        const cur = SFX.fm;
        const st = typeof G !== 'undefined' ? G.state : '';
        if (cur && st !== 'dead' && st !== 'results' && !boss) {
          // Look ahead to see whether the director is about to change songs.
          let desired = null;
          if (inArena() || cur.name === NAME) {
            const saved = transition;
            transition = null;
            try { desired = SFX.musicWant(boss); } finally { transition = saved; }
          }
          const relevant = desired && desired !== cur.name && (desired === NAME || cur.name === NAME);
          const bossCue = desired && (/_st$/.test(desired) || /m16_(boss|bob|bsb|mini|abyssc|s10c)$/.test(desired));
          if (relevant && !bossCue && st !== 'title' && SFX.buf[desired]) {
            if (completed === cur) {
              completed = null;
            } else if (transition && transition.from === cur && transition.target === desired) {
              return true;
            } else {
              if (transition) cancelTransition();
              const t = now(), g = cur.g.gain, v = Math.max(0.0001, g.value);
              const dur = 0.85;
              g.cancelScheduledValues(t);
              g.setValueAtTime(v, t);
              const c = new Float32Array(32);
              for (let i = 0; i < 32; i++) c[i] = Math.max(0.0001, v * Math.cos((i / 31) * Math.PI / 2));
              g.setValueCurveAtTime(c, t, dur);
              if (cur.m1) cur.m1.fadeUntil = t + dur + 0.3;
              const tr = transition = { from: cur, target: desired, timer: 0 };
              tr.timer = setTimeout(() => {
                if (transition !== tr) return;
                transition = null;
                if (SFX.fm === cur) completed = cur;
                try { SFX.fileMusic(!!(SFX.mus && SFX.mus.boss)); }
                catch (e) { ER(e); }
                completed = null;
                if (SFX.fm === cur) restore(cur);
              }, dur * 1000 + 30);
              return true;
            }
          } else if (transition && desired !== transition.target) {
            cancelTransition();
          }
        } else if (transition) {
          // Death and boss cues keep their original, immediate behavior.
          const tr = transition; transition = null; clearTimeout(tr.timer);
        }
      }
    } catch (e) { ER(e); }
    const result = baseFile.apply(this, arguments);
    fixLoopMeta();
    return result;
  }
  Object.assign(wrapped, baseFile);
  SFX.fileMusic = wrapped;

  // Low-frequency housekeeping only; no render or per-frame hooks.
  setInterval(() => {
    try {
      fixLoopMeta();
      if (inArena() || preload()) {
        awaySince = 0;
        if (!buffer && !pending) load();
      } else if (buffer) {
        if (!awaySince) awaySince = Date.now();
        // Release as soon as the player has left and the outgoing voice has stopped.
        if (!SFX.fm || SFX.fm.name !== NAME) {
          if (SFX.buf[NAME] === buffer) delete SFX.buf[NAME];
          buffer = null; M.status = 'idle'; awaySince = 0; attempts = 0; retryAt = 0;
          if (window.M20E_FULL) delete window.M20E_FULL.fnds73;
        }
      }
    } catch (e) { ER(e); }
  }, 1000);

  M.st = () => ({
    on: M.on, status: M.status, stage: M.stage, playing: SFX.fm ? SFX.fm.name : null,
    loaded: !!buffer, sampleRate: buffer ? buffer.sampleRate : null,
    duration: buffer ? buffer.duration : null, loads: M.loads,
    transitioning: !!transition, err: M.err.slice()
  });
})();
