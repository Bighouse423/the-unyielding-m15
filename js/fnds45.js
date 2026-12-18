'use strict';
// ===== fndS45a (owner pt829u): strip hit-end star effects & weapon swing VFX; enforce strict single-track music =====
// Switches:
//   ?fndS45=0      master off (= fndS44a exactly)
//   ?fndS45vfx=0   keep hit-end star & weapon swing VFX
//   ?fndS45mus=0   keep previous music layering behaviour
// No gameplay, damage, AI, boss, puzzle, map, RNG, menu, story or SFX changes. Zero per-frame allocation.
(function () {
  const Q = (typeof location !== 'undefined' && location.search) || '';
  const off = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ALL = !off('fndS45');
  const VFX = ALL && !off('fndS45vfx');
  const MUS = ALL && !off('fndS45mus');
  const M = window.FNDS45 = {
    v: 'fndS45a',
    on: ALL,
    k: { vfx: VFX, mus: MUS },
    n: { vfxSlashes: 0, vfxHits: 0, vfxSparks: 0, musSwaps: 0, musKilled: 0, musBlocked: 0, musVolReset: 0, synthMuted: 0, guardKills: 0 },
    gen: 0,
    cur: null,
    err: [],
    log: [],
  };
  if (!ALL) return;
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + String((e && e.message) || e)); };
  const note = (...a) => { M.log.push([+(performance.now() / 1000).toFixed(2)].concat(a)); if (M.log.length > 80) M.log.shift(); };

  // =========================================================================
  // 1. VFX: Strip hit-end star/burst effects and weapon swing trail/spark VFX
  // =========================================================================
  if (VFX) {
    function applyVfxFlags() {
      try {
        if (window.FNDS38 && window.FNDS38.k) {
          window.FNDS38.k.slash = false; // disables fnds38 sword swing ribbon, tip history, and 8-point hit/parry stars
          if (Array.isArray(window.FNDS38.HIST)) window.FNDS38.HIST.length = 0;
        }
      } catch (e) { fail('s38flag', e); }
      try {
        if (window.FNDN && window.FNDN.k) {
          window.FNDN.k.hit = false; // disables fndn 8-ray hit starburst (keeps read + tele intact)
        }
      } catch (e) { fail('fndnflag', e); }
      try {
        if (window.M60 && window.M60.k) {
          window.M60.k.smear = false; // keeps m60 swing smear off
        }
      } catch (e) { fail('m60flag', e); }
    }

    function hookVfx() {
      applyVfxFlags();
      // Suppress extra blade swing sheen / swing sparks / pulsing tip cross-star (actual weapon sprite + blood on blade stay untouched)
      try {
        if (typeof window.wpnFX === 'function' && !window.wpnFX._fnds45) {
          const _origWpn = window.wpnFX;
          const noopWpn = function () {};
          noopWpn._fnds45 = 1;
          noopWpn._orig = _origWpn;
          window.wpnFX = noopWpn;
        }
      } catch (e) { fail('wpnfx', e); }

      // Outer drawSlashes wrapper: clear hit-end slash streaks (G.slashes) and m9b hit-star/ray/sigil bursts (WFXDBG.HITS)
      // and swing sparks (WFXDBG.VX) BEFORE the drawSlashes chain runs, while keeping every piggybacked world overlay intact.
      try {
        if (typeof drawSlashes === 'function' && !drawSlashes._fnds45) {
          const _ds = drawSlashes;
          const wrap = function (ctx, cam, rdt) {
            try {
              if (typeof G !== 'undefined' && G && G.slashes && G.slashes.length) {
                M.n.vfxSlashes += G.slashes.length;
                G.slashes.length = 0;
              }
              if (window.WFXDBG) {
                if (WFXDBG.HITS && WFXDBG.HITS.length) {
                  M.n.vfxHits += WFXDBG.HITS.length;
                  WFXDBG.HITS.length = 0;
                }
                if (WFXDBG.VX && WFXDBG.VX.length) {
                  M.n.vfxSparks += WFXDBG.VX.length;
                  WFXDBG.VX.length = 0;
                }
              }
              if (typeof GFX !== 'undefined' && GFX && GFX.vmp && GFX.vmp.length) {
                GFX.vmp.length = 0;
              }
            } catch (e) { fail('dsClear', e); }
            return _ds.apply(this, arguments);
          };
          for (const k of Object.keys(_ds)) { try { wrap[k] = _ds[k]; } catch (e) {} }
          wrap._fnds45 = 1;
          drawSlashes = wrap;
          return true;
        }
      } catch (e) { fail('dsHook', e); }
      return typeof drawSlashes === 'function' && !!drawSlashes._fnds45;
    }

    if (!hookVfx()) {
      let tries = 0;
      const iv = setInterval(() => {
        if (hookVfx() || ++tries > 120) clearInterval(iv);
      }, 100);
    }
    // Re-assert flags once late pollers settle
    setTimeout(applyVfxFlags, 500);
    setTimeout(applyVfxFlags, 2500);
  }

  // =========================================================================
  // 2. MUSIC: Strict single-track exclusivity (<= 1 audible music track ever)
  // =========================================================================
  if (MUS) {
    const dsts = new WeakMap();
    const c0 = AudioNode.prototype.connect;
    const d0 = AudioNode.prototype.disconnect;
    const s0 = AudioBufferSourceNode.prototype.start;
    const st0 = AudioBufferSourceNode.prototype.stop;

    AudioNode.prototype.connect = function (d) {
      try {
        if (d instanceof AudioNode) {
          let a = dsts.get(this);
          if (!a) dsts.set(this, a = []);
          if (a.indexOf(d) < 0) a.push(d);
        }
      } catch (e) {}
      return c0.apply(this, arguments);
    };
    AudioNode.prototype.disconnect = function () {
      try {
        if (!arguments.length) dsts.delete(this);
        else {
          const a = dsts.get(this);
          if (a) { const i = a.indexOf(arguments[0]); if (i >= 0) a.splice(i, 1); }
        }
      } catch (e) {}
      return d0.apply(this, arguments);
    };

    function getSFX() { try { return typeof SFX !== 'undefined' ? SFX : null; } catch (e) { return null; } }
    function bufName(b) {
      const S = getSFX();
      if (!b || !S || !S.buf) return null;
      for (const k in S.buf) if (S.buf[k] === b) return k;
      return null;
    }

    // Walk downstream graph from node to see if it feeds SFX.musBus or SFX.musVol directly.
    function musicPath(node) {
      const S = getSFX();
      if (!S) return null;
      const gains = [];
      const seen = new Set();
      let bus = null;
      const walk = (x, depth) => {
        if (!x || seen.has(x) || depth > 12) return false;
        seen.add(x);
        if (x === S.musBus) { bus = 'musBus'; return true; }
        if (x === S.musVol) { bus = 'musVol'; return true; }
        if (x instanceof GainNode) gains.push(x);
        const outs = dsts.get(x);
        if (outs) {
          for (let i = 0; i < outs.length; i++) {
            if (walk(outs[i], depth + 1)) return true;
          }
        }
        if (x instanceof GainNode) gains.pop();
        return false;
      };
      return walk(node, 0) ? { bus, gains } : null;
    }

    const voices = []; // { s, buf, name, gains, tail, gen, ended, killed }

    function killVoice(v, why) {
      if (!v || v.killed) return;
      v.killed = true;
      const S = getSFX();
      const t = S && S.ctx ? S.ctx.currentTime : 0;
      try {
        for (let i = 0; i < v.gains.length; i++) {
          const g = v.gains[i].gain;
          try { g.cancelScheduledValues(t); } catch (e) {}
          try { g.setValueAtTime(0, t); } catch (e) {}
        }
      } catch (e) {}
      // Detach tail from musBus/musVol synchronously so it cannot contribute even 1 render quantum
      try {
        const tail = v.gains.length ? v.gains[v.gains.length - 1] : v.s;
        d0.call(tail);
        dsts.delete(tail);
      } catch (e) {}
      try { d0.call(v.s); dsts.delete(v.s); } catch (e) {}
      try { st0.call(v.s); } catch (e) {}
      v.ended = true;
      M.n.musKilled++;
      note('kill', v.name, why);
    }

    // Retire m20e.js watchdog and sever any pre-existing orphaned music bed connected directly to SFX.musVol
    // (m20e.js can start a 9s looping trk:m19_ix_theme bed directly on SFX.musVol BEFORE fndm1/fnds39/fnds45 load!)
    let volResetCtx = null;
    function sanitizeMusVol() {
      const S = getSFX();
      if (!S || !S.ctx || !S.musVol || !S.out || !S.musBus) return;
      try {
        if (window.M20E && window.M20E.iv) {
          clearInterval(window.M20E.iv);
          window.M20E.iv = 0;
        }
      } catch (e) {}
      if (volResetCtx === S.ctx) return;
      volResetCtx = S.ctx;
      try {
        const c = S.ctx;
        const oldVol = S.musVol;
        const curG = oldVol.gain ? oldVol.gain.value : 1;
        const newVol = c.createGain();
        newVol.gain.value = curG;
        c0.call(newVol, S.out);
        // Re-route SFX.musBus -> newVol (preserving any lowpass filter if m20floor already spliced one)
        const busOuts = (dsts.get(S.musBus) || []).slice();
        let rerouted = false;
        for (let i = 0; i < busOuts.length; i++) {
          const n = busOuts[i];
          if (n === oldVol) {
            try { d0.call(S.musBus, oldVol); } catch (e) {}
            c0.call(S.musBus, newVol);
            dsts.set(S.musBus, [newVol]);
            rerouted = true;
          } else if (n instanceof BiquadFilterNode) {
            try { d0.call(n, oldVol); } catch (e) {}
            c0.call(n, newVol);
            dsts.set(n, [newVol]);
            rerouted = true;
          }
        }
        if (!rerouted) {
          try { d0.call(S.musBus); } catch (e) {}
          c0.call(S.musBus, newVol);
          dsts.set(S.musBus, [newVol]);
        }
        // Re-route procedural synth music gain if present (kept muted whenever file music plays)
        if (S.mus && S.mus.g) {
          try { d0.call(S.mus.g); } catch (e) {}
          c0.call(S.mus.g, newVol);
          dsts.set(S.mus.g, [newVol]);
        }
        // Sever oldVol completely: silences m20e.js orphaned bed and any pre-load rogue sources
        try { oldVol.gain.cancelScheduledValues(c.currentTime); } catch (e) {}
        try { oldVol.gain.setValueAtTime(0, c.currentTime); } catch (e) {}
        try { d0.call(oldVol); } catch (e) {}
        S.musVol = newVol;
        M.n.musVolReset++;
        note('musVol-reset');
      } catch (e) { fail('musVolReset', e); }
    }

    function muteSynthIfFileMusic() {
      const S = getSFX();
      if (!S || !S.ctx || !S.mus || !S.mus.g) return;
      const hasFile = !!(M.cur && !M.cur.ended && !M.cur.killed) || !!(S.fm && S.fm.name);
      if (hasFile && S.mus.g.gain.value > 0.0001) {
        try {
          const t = S.ctx.currentTime;
          S.mus.g.gain.cancelScheduledValues(t);
          S.mus.g.gain.setValueAtTime(0, t);
          M.n.synthMuted++;
        } catch (e) {}
      }
    }

    // Intercept AudioBufferSourceNode.prototype.start BEFORE fnds39.js and native start
    AudioBufferSourceNode.prototype.start = function () {
      const S = getSFX();
      const b = this.buffer;
      let isMusic = false;
      let pi = null;
      try {
        if (S && S.ctx && this.context === S.ctx && b && b.duration >= 4) {
          sanitizeMusVol();
          pi = musicPath(this);
          if (pi) isMusic = true;
        }
      } catch (e) { fail('musCheck', e); }

      if (isMusic && pi) {
        // Block any rogue looping music bed connecting directly to SFX.musVol (bypassing SFX.musBus)
        if (pi.bus === 'musVol' && this.loop) {
          try {
            d0.call(this);
            dsts.delete(this);
            for (let i = 0; i < pi.gains.length; i++) {
              try { pi.gains[i].gain.setValueAtTime(0, S.ctx.currentTime); d0.call(pi.gains[i]); } catch (e) {}
            }
          } catch (e) {}
          M.n.musBlocked++;
          note('block-direct-musVol', bufName(b) || b.duration.toFixed(1));
          return;
        }

        // Kill EVERY existing live music voice synchronously BEFORE starting the new one (same song OR different song)
        try {
          for (let i = voices.length - 1; i >= 0; i--) {
            const o = voices[i];
            if (!o.ended && !o.killed && o.s !== this) {
              killVoice(o, 'superseded');
            }
          }
        } catch (e) { fail('killPrev', e); }
      }

      const ret = s0.apply(this, arguments);

      if (isMusic && pi) {
        try {
          const nm = bufName(b) || ('dur=' + b.duration.toFixed(1));
          const v = { s: this, buf: b, name: nm, gains: pi.gains.slice(), gen: ++M.gen, ended: false, killed: false };
          this.addEventListener('ended', () => { v.ended = true; if (M.cur === v) M.cur = null; });
          voices.push(v);
          if (voices.length > 32) voices.splice(0, voices.length - 32);
          M.cur = v;
          M.n.musSwaps++;
          muteSynthIfFileMusic();
          note('start', nm, 'gen=' + v.gen);
        } catch (e) { fail('track', e); }
      }
      return ret;
    };

    // Light 120 ms invariant guard: ensure musVol is sanitized, synth is muted during file music, and <= 1 voice is live
    setInterval(() => {
      try {
        sanitizeMusVol();
        muteSynthIfFileMusic();
        const live = voices.filter(v => !v.ended && !v.killed);
        if (live.length > 1) {
          live.sort((a, b) => b.gen - a.gen);
          M.cur = live[0];
          for (let i = 1; i < live.length; i++) {
            killVoice(live[i], 'guard');
            M.n.guardKills++;
          }
        }
      } catch (e) { fail('guard', e); }
    }, 120);

    M.activeVoices = () => voices.filter(v => !v.ended && !v.killed).map(v => ({ name: v.name, gen: v.gen }));
    // Run immediately in case SFX.ctx already exists
    sanitizeMusVol();
  }
})();
