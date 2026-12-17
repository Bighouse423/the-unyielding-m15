// fndS42a - CUSTOM ELEVENLABS SFX UPGRADE (owner pt827u "DO EM ALL"; ElevenLabs sound effects v3, owner's paid account).
//   ?fndS42=0        master switch (the game sounds exactly like fndS41a)
//   ?fndS42hit=0     keep the old hit / heavy / swing / finisher clips and no halberd shock crackle layer
//   ?fndS42parry=0   keep the old parry ring
//   ?fndS42boss=0    keep the synth roar and no boss phase-2 sting
//   ?fndS42sec=0     keep the old secret chime, door and synth stone grind
// HOW IT HOOKS (non-invasive, sfxchk-safe):
//   * New clips live in this module's own table (FNDS42.buf), NEVER as new keys in SFX.buf, so the sfxchk counts
//     (base >= 181, a2_ == 23, fndA26 31 = 235) and the durations it reads from SFX.buf stay exactly the same.
//   * SFX.play / SFX.ev are wrapped. For an upgraded name the wrapper swaps a fresh take into SFX.buf[name] for the
//     length of ONE synchronous call to the original function and restores it in finally{}. So every engine rule still
//     applies (mute, capture, hush, 28 ms throttle, voice cap of 3 / 18, pitch +-6 % jitter, fileVol, duck, sfxBus route)
//     and nothing outside the call can ever observe the swap. Takes rotate round-robin (no back-to-back repeats).
//   * Halberd shock crackle and boss phase-2 sting are extra layers: one light 50 ms timer compares two integers
//     (FNDS37.n.shock / shock_big) and, 4x a second, checks e.phase2 on the bosses in G.enemies. Nothing else per frame.
//   * Clips (mono 44.1 kHz 48 kbps mp3, base64 in js/fnds42snd.js, ~0.13 MB) load only after SFX.ctx exists (first
//     user gesture), off the title / play hot path, and decode one by one with decodeAudioData (async, off the main
//     thread) spaced 60 ms apart; the base64 strings are dropped right after. Until a clip is ready the old sound plays.
//   No gameplay, timing, AI, hitbox, visual or RNG change (round-robin only; never the seeded RNG).
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS42');
  const K = {}; for (const k of ['hit', 'parry', 'boss', 'sec']) K[k] = !off && !z('fndS42' + k);
  const M = window.FNDS42 = { v: 'fndS42a', on: !off, k: K, n: {}, err: [], ready: 0, bufs: 0, hooked: 0, loading: 0 };
  M.st = () => ({ v: M.v, on: M.on, k: Object.assign({}, K), n: Object.assign({}, M.n), err: M.err.slice(), ready: M.ready, bufs: M.bufs, hooked: M.hooked });
  if (off || !(K.hit || K.parry || K.boss || K.sec)) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + String(e && e.message || e)); };

  // engine name -> [category, takes, volume multiplier]. '@' = the game's original clip stays in the rotation.
  const MAP = {
    hit:      ['hit',   ['s42_hit_0', 's42_hit_1'], 1],
    heavy:    ['hit',   ['s42_heavy_0', 's42_heavy_1'], 1],
    swing:    ['hit',   ['s42_swing_1', '@'], 1],
    finisher: ['hit',   ['s42_finisher_0'], 1],
    parry:    ['parry', ['s42_parry_0', 's42_parry_1'], 1],
    roar:     ['boss',  ['s42_roar_0', 's42_roar_1'], 0.75],     // was synth-only
    secret:   ['sec',   ['s42_secret_0'], 1],
    door:     ['sec',   ['s42_stone_0', 's42_stone_1'], 1],
    stone:    ['sec',   ['s42_stone_1', 's42_stone_0'], 0.7]      // was synth-only (gates, lids, floors, golem slams)
  };
  const LAYER = { shock: ['hit', 's42_shock_0', 0.7], p2: ['boss', 's42_phase2_1', 0.85] };
  const B = M.buf = {};            // decoded AudioBuffers, keyed s42_*
  const rr = {};                   // round-robin index per engine name
  function pick(name) {
    const m = MAP[name]; if (!m || !K[m[0]]) return null;
    const L = m[1], n = L.length; let i = rr[name] == null ? (Math.random() * n) | 0 : rr[name];
    for (let k = 0; k < n; k++) { const id = L[(i + k) % n]; if (id === '@' || B[id]) { rr[name] = (i + k + 1) % n; return id; } }
    return null;
  }
  // run fn with SFX.buf[name] temporarily = take; always restored (no key added / removed outside this call)
  function swapCall(S, name, fn) {
    const id = pick(name); if (!id || id === '@') return fn();
    const bf = S.buf, had = Object.prototype.hasOwnProperty.call(bf, name), old = bf[name];
    bf[name] = B[id]; cnt(name);
    try { return fn(); } finally { if (had) bf[name] = old; else delete bf[name]; }
  }

  function hook() {
    if (typeof SFX === 'undefined' || !SFX.buf || typeof SFX.play !== 'function') return false;
    if (SFX.play.__f42) return true;
    const P0 = SFX.play, E0 = SFX.ev;
    const play = function (name, vol) {
      if (M.ready && MAP[name] && this.ctx && !this.muted && !this.cap) {
        const v = (vol === undefined ? 1 : vol) * MAP[name][2];
        try { return swapCall(this, name, () => P0.call(this, name, v)); } catch (e) { fail('play', e); }
      }
      return P0.apply(this, arguments);
    };
    play.__f42 = 1; SFX.play = play;
    if (typeof E0 === 'function') {
      const ev = function (name, vol) {
        // only where the game already has the sample: ev() keeps returning false exactly as before when it is missing
        if (M.ready && MAP[name] && this.buf && this.buf[name] && this.ctx && !this.muted) {
          const a = arguments; try { return swapCall(this, name, () => E0.apply(this, a)); } catch (e) { fail('ev', e); }
        }
        return E0.apply(this, arguments);
      };
      ev.__f42 = 1; SFX.ev = ev;
    }
    M.hooked = 1; return true;
  }

  // extra layer voice (shock crackle / phase-2 sting): own source on the SFX bus, respects mute, max 1 of each at a time
  const live = {};
  function layer(key) {
    try {
      const L = LAYER[key]; if (!L || !K[L[0]] || !B[L[1]] || typeof SFX === 'undefined' || !SFX.ctx || SFX.muted) return;
      const c = SFX.ctx, t = c.currentTime;
      if (live[key] && live[key].end > t) { try { live[key].s.stop(); } catch (e) { } }
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = B[L[1]]; s.playbackRate.value = 0.96 + Math.random() * 0.08;
      g.gain.value = L[2]; s.connect(g); g.connect(SFX.sfxBus || SFX.master); s.start();
      live[key] = { s, end: t + s.buffer.duration }; cnt(key);
    } catch (e) { fail('layer', e); }
  }

  // ---- light watcher (50 ms): halberd shock counters + boss phase-2 flags. Only reads, never writes game state.
  let shockN = -1, tick = 0; const seen = new WeakSet(), p2done = new WeakSet();
  function watch() {
    try {
      if (!M.ready || typeof G === 'undefined' || G.state !== 'play') return;
      if (K.hit && window.FNDS37 && FNDS37.n) { const n = (FNDS37.n.shock || 0) + (FNDS37.n.shock_big || 0); if (shockN >= 0 && n > shockN) layer('shock'); shockN = n; }
      if (K.boss && (++tick & 3) === 0 && G.enemies) {
        for (const e of G.enemies) {
          if (!e || !e.d || !e.d.boss) continue;
          if (!seen.has(e)) { seen.add(e); if (e.phase2) p2done.add(e); continue; }   // spawned already in phase 2: no sting
          if (e.phase2 && !p2done.has(e)) { p2done.add(e); if (e.alive !== false && e.hp > 0) layer('p2'); }
        }
      }
    } catch (e) { fail('watch', e); }
  }

  // ---- lazy load + decode (after the first gesture created SFX.ctx)
  function b64ab(s) { const bin = atob(s), n = bin.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function decodeAll() {
    const T = window.FNDS42S; if (!T) { fail('snd', 'missing'); return; }
    const want = {}; for (const m of Object.values(MAP)) if (K[m[0]]) for (const id of m[1]) if (id !== '@') want[id] = 1;
    for (const L of Object.values(LAYER)) if (K[L[0]]) want[L[1]] = 1;
    const q = Object.keys(want).filter(id => T[id]);
    const next = () => {
      if (!q.length) { M.ready = 1; try { delete window.FNDS42S; } catch (e) { window.FNDS42S = null; } return; }
      const id = q.shift();
      try {
        new Promise((ok, no) => SFX.ctx.decodeAudioData(b64ab(T[id]), ok, no))
          .then(b => { B[id] = b; M.bufs++; M.ready = 1; }, e => fail('dec ' + id, e))
          .then(() => setTimeout(next, 60));
      } catch (e) { fail('dec ' + id, e); setTimeout(next, 60); }
    };
    next();
  }
  function load() {
    if (M.loading) return true;
    if (typeof SFX === 'undefined' || !SFX.ctx) return false;
    if (typeof G !== 'undefined' && G.state === 'play' && G.time != null && !M.waited) { M.waited = 1; return false; }   // let a fresh stage settle one poll
    M.loading = 1;
    const s = document.createElement('script'); s.src = 'js/fnds42snd.js?v=fndS42a'; s.async = true;
    s.onload = () => setTimeout(decodeAll, 30); s.onerror = () => fail('snd', 'load');
    document.head.appendChild(s); return true;
  }

  const poll = (fn, ms, max) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < max) setTimeout(go, ms); }; setTimeout(go, ms); };
  poll(hook, 200, 600);
  poll(load, 500, 7200);           // up to an hour waiting for the first gesture
  setInterval(watch, 50);
})();
