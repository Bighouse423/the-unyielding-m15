// fndS26 (fndA26a): sound pass that follows the fndW25 walk cycles. Sound and a tiny camera shake only: no gameplay, AI, timing or hitbox change.
//   steps  footsteps on the fndW25 gait contact frames (every half cycle of e.walk*kOf, the same phase the frames use), per body type:
//          zombie drag-scuffs, skeleton bone clicks, padded paws, spider skitter, armour clank, bare demon feet, wingbeats for flyers,
//          a rare faint whisper for ghosts, heavy stomps (+ small short shake when near) for colossus / minotaur. 3 ElevenLabs variants
//          per type, pitch jitter, stereo pan + distance falloff, only the nearest few voices (cap 5).
//   tells  one cue per fndR24 tell family (sw sweep, ov overhead/slam, th lunge/charge, ca cast), fired when a boss enters 'windup';
//          same cue across bosses, pitched / tinted per boss so you can dodge by ear.
//   verb   one shared SFX-only room send (4 cheap feedback combs, no convolver) whose tuning changes by area: crypt / tunnel, large hall, outdoor.
// Switches: ?fndS26=0 (exactly fndS25a), ?fndA26steps=0, ?fndA26tells=0, ?fndA26verb=0. Sounds are mp3 embedded in js/fnda26snd.js (lazy).
(function () {
  const q = new URLSearchParams(location.search), z = k => q.get(k) === '0';
  const off = z('fndS26');
  const M = window.FNDA26 = { v: 'fndA26a', on: !off, steps: !off && !z('fndA26steps'), tells: !off && !z('fndA26tells'), verb: !off && !z('fndA26verb'), n: {}, err: [], ready: 0, bufs: 0, area: null, theme: null, live: 0, cats: {} };
  M.st = () => ({ v: M.v, on: M.on, steps: M.steps, tells: M.tells, verb: M.verb, n: Object.assign({}, M.n), err: M.err.slice(), ready: M.ready, bufs: M.bufs, area: M.area, theme: M.theme, live: M.live });
  if (off || !(M.steps || M.tells || M.verb)) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const TAU = Math.PI * 2;
  const kOf = d => Math.max(0.55, Math.min(1.2, 1.25 / (0.7 + 0.25 * (d.speed || 1.5)))) * (d.boss ? 0.8 : 1);   // same as fndW25
  const FLYR = { bat: 15, ghost: 3.5, imp: 10 };
  const RND = Math.random;   // audio only: never the game's seeded RNG

  // ---- body type -> footstep category ----
  const CAT = { // gain, pitch, variants prefix
    zombie: { g: 0.30, p: 1.0 }, bone: { g: 0.30, p: 1.0 }, paw: { g: 0.34, p: 1.0 }, skit: { g: 0.26, p: 1.0 }, armor: { g: 0.26, p: 1.0 },
    flesh: { g: 0.26, p: 1.0 }, wing: { g: 0.22, p: 1.0 }, ghost: { g: 0.10, p: 1.0 }, stomp: { g: 0.42, p: 1.0 }
  };
  const BOSSC = { colossus: ['stomp', 0.85], minotaur: ['stomp', 1.0], vknight: ['armor', 0.8], uknight: ['armor', 0.72], blackbaron: ['armor', 0.66],
    alphawolf: ['paw', 0.75], cerberax: ['paw', 0.62], spider: ['skit', 0.7], matriarch: ['wing', 0.62], witch: ['ghost', 0.8], lich: ['ghost', 0.7] };
  function catOf(e) {
    const t = e.type, d = e.d || {};
    if (M.cats[t]) return M.cats[t];
    let c, p = 1;
    if (BOSSC[t]) { c = BOSSC[t][0]; p = BOSSC[t][1]; }
    else if (/ghost|wraith|wisp|spirit|shade|phantom/.test(t)) c = 'ghost';
    else if (d.fly || /bat|imp|gargoyle|murder|crow/.test(t)) c = 'wing';
    else if (/spider/.test(t)) { c = 'skit'; p = /ling/.test(t) ? 1.35 : 1; }
    else if (/zombie|thrall|ghoul|gravedigger|butcher|corpse/.test(t)) c = 'zombie';
    else if (/skel|bone|wight|ossu|lich/.test(t)) c = 'bone';
    else if (/wolf|hound|cerb|kennel|beast|leaper|stalker/.test(t)) c = 'paw';
    else if (/knight|guard|gladiator|bastion|ferrum|arbalest|sentinel|templar|paladin|hurler|bellringer|warden|soldier/.test(t) || d.shield) c = 'armor';
    else c = 'flesh';
    if (d.boss && !BOSSC[t]) p = 0.75;
    return (M.cats[t] = [c, p]);
  }

  // ---- audio graph ----
  let A = null;   // { ctx, bus, send, cv, buf:{} }
  function graph() {
    if (A) return A;
    if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.master) return null;
    const c = SFX.ctx; A = { ctx: c, buf: {} };
    A.bus = c.createGain(); A.bus.gain.value = 1; A.bus.connect(SFX.sfxBus || SFX.master); M.A = A;
    if (M.verb) {   // cheap shared SFX room bus: 4 feedback combs (delay + lowpass + gain), retuned per area; no convolver
      A.send = c.createGain(); A.send.gain.value = 0; A.hp = c.createBiquadFilter(); A.hp.type = 'highpass'; A.hp.frequency.value = 280;
      A.wet = c.createGain(); A.wet.gain.value = 0.8; A.combs = [];
      SFX.master.connect(A.send); A.send.connect(A.hp);
      for (let i = 0; i < 4; i++) {
        const d = c.createDelay(0.5), lp = c.createBiquadFilter(), fb = c.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 4000; d.delayTime.value = 0.05 + i * 0.013; fb.gain.value = 0;
        A.hp.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(A.wet); A.combs.push({ d, lp, fb });
      }
      A.wet.connect(SFX.out || c.destination); A.wetFrom = SFX.out || c.destination;
    }
    return A;
  }
  // area tunings: comb delays (s), feedback, lowpass, send level
  const AREA = { crypt: { dl: [0.029, 0.037, 0.043, 0.051], fb: 0.56, lp: 2600, send: 0.20 }, hall: { dl: [0.053, 0.067, 0.079, 0.097], fb: 0.80, lp: 4200, send: 0.16 },
    outdoor: { dl: [0.140, 0.211, 0.0, 0.0], fb: 0.16, lp: 5200, send: 0.20 } };
  function themeKey() {
    try {
      if (typeof RUN !== 'undefined' && RUN.hub) return 'hub';
      if (window.ART && ART.theme) return ART.theme;
      if (window.M11 && M11.L2 && M11.L2.themeKey) return M11.L2.themeKey();
      if (typeof RUN !== 'undefined' && RUN.cfg && RUN.cfg.theme) return RUN.cfg.theme;
    } catch (e) { }
    return 'nave';
  }
  const areaOf = th => /ossuary|crypt|catacomb|tunnel|sewer|kennel|mine|cave|vault|dungeon|cell|abyss/.test(th) ? 'crypt'
    : /arena|necropolis|court|yard|garden|out|grave|rampart|bridge|wall|roof|forest|field|cliff/.test(th) ? 'outdoor' : 'hall';
  function verbTick() {
    if (!M.verb || !A || !A.combs) return;
    const th = themeKey(); if (th === M.theme) return;
    M.theme = th; const ar = areaOf(th), T = AREA[ar], t = A.ctx.currentTime;
    A.send.gain.cancelScheduledValues(t); A.send.gain.setTargetAtTime(0, t, 0.05);
    A.combs.forEach((k, i) => { const on = T.dl[i] > 0; k.d.delayTime.setTargetAtTime(on ? T.dl[i] : 0.05, t + 0.2, 0.02); k.fb.gain.setTargetAtTime(on ? T.fb : 0, t + 0.2, 0.02); k.lp.frequency.setTargetAtTime(T.lp, t + 0.2, 0.02); });
    A.send.gain.setTargetAtTime(T.send, t + 0.35, 0.4); M.area = ar; cnt('area');
  }

  // ---- sound data (lazy) ----
  let loading = 0;
  function loadSnd() {
    if (loading || !(M.steps || M.tells)) return; loading = 1;
    const go = () => {
      const S = window.FNDA26S || {}; const names = Object.keys(S); let left = names.length;
      if (!left) { fail('snd', 'empty'); return; }
      for (const n of names) {
        try {
          const bin = atob(S[n]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          A.ctx.decodeAudioData(u.buffer, b => { A.buf[n] = b; M.bufs++; if (--left === 0) { M.ready = 1; try { delete window.FNDA26S; } catch (e) { } } }, er => { fail('dec ' + n, er); if (--left === 0) M.ready = 1; });
        } catch (e) { fail('b64 ' + n, e); left--; }
      }
    };
    if (window.FNDA26S) { go(); return; }
    const s = document.createElement('script'); s.src = 'js/fnda26snd.js?v=fndS26a'; s.onload = go; s.onerror = () => fail('snd', 'load'); document.head.appendChild(s);
  }

  // ---- voices ----
  const VOICES = []; const CAP = 5;
  function play(name, gain, rate, pan, lpHz) {
    const b = A.buf[name]; if (!b) return false;
    const c = A.ctx, t = c.currentTime;
    for (let i = VOICES.length - 1; i >= 0; i--) if (VOICES[i].end < t) VOICES.splice(i, 1);
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = gain; let node = s;
    if (lpHz) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpHz; s.connect(f); node = f; }
    node.connect(g);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(A.bus); } else g.connect(A.bus);
    s.start(t); VOICES.push({ end: t + b.duration / rate }); M.live = VOICES.length; return true;
  }
  function rel(e) {
    const dx = e.x - P.x, dy = e.y - P.y, dist = Math.hypot(dx, dy) || 0.001;
    const a = Math.atan2(dy, dx) - P.ang; return { dist, pan: Math.max(-0.85, Math.min(0.85, Math.sin(a) * Math.min(1, dist / 1.5))), behind: Math.cos(a) < 0 };
  }
  const RANGE = 13;
  // ---- fndS28a: quiet the constant background rattle ----
  // Measured on stage 1: bats flap on a clock (e.t) even while asleep / perched and standing still, and "idle" enemies that are really
  // wandering play steps; with a 13-tile range this ran ~5-8 step/wing sounds per second almost everywhere.
  //   move  ground enemies only step while actually moving (> 0.12 tiles/s, smoothed); flyers only flap while awake, or while moving.
  //   seen  no steps from hidden (ambush) or still-rising enemies, or from enemies with no line of sight to the player.
  //   gap   at least 0.3 s between steps of the same enemy.
  //   dist  range 13 -> 9 tiles, steeper falloff; bone / skitter steps (the clicky, rattly ones) a bit softer.
  // Switches: ?fndS28=0 (exactly fndS27a), ?fndS28move=0, ?fndS28seen=0, ?fndS28gap=0, ?fndS28dist=0.
  const S28OFF = z('fndS28');
  const K28 = { move: !S28OFF && !z('fndS28move'), seen: !S28OFF && !z('fndS28seen'), gap: !S28OFF && !z('fndS28gap'), dist: !S28OFF && !z('fndS28dist') };
  M.s28 = { v: 'fndS28a', k: K28, n: {} };
  const c28 = k => { M.s28.n[k] = (M.s28.n[k] || 0) + 1; };
  const RANGE28 = K28.dist ? 9 : RANGE;
  function gate28(e, cat, now) {
    const dt = Math.max(0.001, (now - (e._s28t || now)) / 1000);
    const moved = e._s28x === undefined ? 0 : Math.hypot(e.x - e._s28x, e.y - e._s28y);
    e._s28x = e.x; e._s28y = e.y; e._s28t = now;
    const inst = moved > 1.5 ? 0 : moved / dt;            // ignore teleports / pulls
    e._s28sp = (e._s28sp || 0) * 0.6 + inst * 0.4;
    if (K28.seen) {
      if (e.hidden || (e.riseT !== undefined && e.riseT < 1)) { c28('skipHidden'); return false; }
      try { if (typeof losTo === 'function' && !losTo(e.x, e.y, P.x, P.y)) { c28('skipLos'); return false; } } catch (er) { }
    }
    if (K28.move) {
      if (cat[0] === 'wing') { if (!e.awake && e._s28sp < 0.12) { c28('skipStillWing'); return false; } }
      else if (e._s28sp < 0.12) { c28('skipStill'); return false; }
    }
    if (K28.gap && e._s28last !== undefined && now - e._s28last < 300) { c28('skipGap'); return false; }
    return true;
  }
  const PEND = [];
  function stepTick() {
    const es = G.enemies; PEND.length = 0;
    for (let i = 0; i < es.length; i++) {
      const e = es[i]; if (!e || !e.alive || e.hidden || e.dead || !e.d) continue;
      const st = e.state, d = e.d;
      if (st !== 'chase' && st !== 'idle') { e._a26h = undefined; continue; }
      const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy > RANGE28 * RANGE28) { e._a26h = undefined; continue; }
      const cat = catOf(e);
      let h;
      if (d.fly || cat[0] === 'ghost' && !d.boss) { if (st === 'idle' && cat[0] !== 'wing') continue; h = Math.floor((e.t || 0) * (FLYR[e.type] || 9) / TAU); }
      else h = Math.floor((e.walk || 0) * kOf(d) / Math.PI);
      if (e._a26h === undefined) { e._a26h = h; continue; }
      if (h === e._a26h) continue; e._a26h = h;
      if (!S28OFF && !gate28(e, cat, performance.now())) continue;
      if (cat[0] === 'ghost' && RND() > 0.3) continue;
      PEND.push([dx * dx + dy * dy, e, cat]);
    }
    if (!PEND.length) return;
    PEND.sort((a, b) => a[0] - b[0]);
    const t = A.ctx.currentTime; let live = 0; for (const v of VOICES) if (v.end >= t) live++;
    for (let i = 0; i < PEND.length && live < CAP; i++) {
      const [, e, cat] = PEND[i], C = CAT[cat[0]], r = rel(e);
      const fall = K28.dist ? Math.pow(Math.max(0, 1 - r.dist / RANGE28), 2.0) / (1 + 0.08 * r.dist * r.dist) : Math.pow(Math.max(0, 1 - r.dist / RANGE), 1.7) / (1 + 0.04 * r.dist * r.dist);
      const soft = K28.dist && (cat[0] === 'bone' || cat[0] === 'skit') ? 0.7 : 1;
      if (fall < 0.01) continue;
      const big = (e.d.boss ? 1.25 : 1);
      if (play('a26_' + cat[0] + ((RND() * 3) | 0), C.g * fall * big * soft, cat[1] * (0.93 + RND() * 0.14), r.pan, r.behind ? 2800 : 0)) {
        if (!S28OFF) e._s28last = performance.now();
        live++; cnt('step'); cnt('s_' + cat[0]);
        if (cat[0] === 'stomp' && r.dist < 7) { G.shake = Math.max(G.shake || 0, 1.6 * (1 - r.dist / 7)); cnt('shake'); }
      }
    }
  }
  // ---- boss tells ----
  const BT = { vknight: [1.0, 0], spider: [1.18, 4200], colossus: [0.72, 1800], alphawolf: [1.08, 0], matriarch: [1.25, 0], minotaur: [0.82, 2600], witch: [1.3, 0], cerberax: [0.9, 3000], uknight: [0.94, 3600], lich: [0.86, 0], blackbaron: [0.78, 2400] };
  const FAMK = a => /sweep|combo|cleave|claw|volley/.test(a) ? 'sw' : /slam|plunge|stomp|swoop|rend|raise|nova|pounce/.test(a) ? 'ov' : /charge|bite|gore|lunge|spear|pounce/.test(a) ? 'th' : 'ca';
  function tellTick() {
    const es = G.enemies;
    for (let i = 0; i < es.length; i++) {
      const e = es[i]; if (!e || !e.d || !e.d.boss || !e.alive || e.hidden) continue;
      const w = e.state === 'windup';
      if (w && !e._a26w) {
        let fam = null; try { const R = window.FNDR24 && FNDR24.api && FNDR24.api.RIG[e.type]; fam = R && R.atk && R.atk[e.atk]; } catch (er) { }
        fam = fam || FAMK(String(e.atk || ''));
        const r = rel(e), b = BT[e.type] || [1, 0], fall = Math.max(0.45, Math.min(1, 1.2 - r.dist / 16));
        if (play('a26_t' + fam, 0.5 * fall, b[0], r.pan * 0.6, b[1])) { cnt('tell'); cnt('t_' + fam); }
      }
      e._a26w = w;
    }
  }
  // ---- loop ----
  let last = 0;
  function tick(ts) {
    requestAnimationFrame(tick);
    if (ts - last < 15) return; last = ts;
    try {
      if (!graph()) return;
      if (!loading) loadSnd();
      if (typeof G === 'undefined' || typeof P === 'undefined') return;
      if (M.verb) verbTick();
      if (G.state !== 'play' || SFX.muted || !M.ready || A.ctx.state !== 'running') return;
      if (!G.enemies) return;
      if (M.steps) stepTick();
      if (M.tells) tellTick();
    } catch (e) { fail('tick', e); }
  }
  requestAnimationFrame(tick);
})();
