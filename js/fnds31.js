// fndS31a: fight chatter fix + combat mix.
// Cause: the fndS26 room echo (js/fnda26.js, 4 feedback combs) uses feedback 0.80 in "hall" areas (stage 1 nave, stage 5 belfry).
// Every footstep / wingbeat / swing / hit sets off a ~2 s metallic ring at fixed high pitches (3-4.5 kHz); in a fight the rings overlap into a
// steady chattering tone. Its output also went straight to SFX.out, bypassing the player's SFX volume.
//   verb   hall feedback 0.80 -> 0.40, crypt 0.56 -> 0.42; echo wet level 0.80 -> 0.55.
//   vol    echo output is scaled by the SFX volume (SFX.master.gain), like every other sound effect.
//   mix    while fighting (combat / boss music, or the boss awake) the sound effects bus is lowered 4.5 dB (about 3-4 dB overall) so the music sits on top;
//          boss attack tells (fndS26 tell cues), boss voices and enemy wind-up cues are exempt and keep their level.
// Switches: ?fndS31=0 (exactly fndS29a), ?fndS31verb=0, ?fndS31vol=0, ?fndS31mix=0.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS31');
  const M = window.FNDS31 = { v: 'fndS31a', on: !off, k: {}, n: {}, err: [], found: false, duck: 1, fighting: false };
  for (const k of ['verb', 'vol', 'mix']) M.k[k] = !off && !z('fndS31' + k);
  if (off || !(M.k.verb || M.k.vol || M.k.mix)) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  // ---- track node connections (to find the fndS26 echo nodes, which are private) ----
  const outs = new WeakMap(), ins = new WeakMap();
  const add = (m, a, b) => { let l = m.get(a); if (!l) m.set(a, l = []); if (l.indexOf(b) < 0) l.push(b); };
  const oc = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst) { const r = oc.apply(this, arguments); try { if (dst instanceof AudioNode) { add(outs, this, dst); add(ins, dst, this); } } catch (e) { } return r; };
  const od = AudioNode.prototype.disconnect;
  AudioNode.prototype.disconnect = function (dst) { try { if (dst instanceof AudioNode) { let l = outs.get(this); if (l) { const i = l.indexOf(dst); if (i >= 0) l.splice(i, 1); } l = ins.get(dst); if (l) { const i = l.indexOf(this); if (i >= 0) l.splice(i, 1); } } else if (dst === undefined) { for (const o of (outs.get(this) || [])) { const l = ins.get(o); if (l) { const i = l.indexOf(this); if (i >= 0) l.splice(i, 1); } } outs.delete(this); } } catch (e) { } return od.apply(this, arguments); };
  const O = n => outs.get(n) || [], I = n => ins.get(n) || [];
  const is = (n, t) => n && n.constructor && n.constructor.name === t;

  // ---- echo ----
  let V = null;   // { send, hp, combs:[{fb}], wet }
  const FB = { hall: 0.40, crypt: 0.42 };
  const WET = 0.55 / 0.80;
  function findVerb() {
    // preferred: fndA26 exposes its graph (M.A, set by fndS31a in js/fnda26.js)
    try {
      const GA = window.FNDA26 && FNDA26.A;
      if (GA && GA.combs && GA.wet && GA.combs.length === 4) { V = { send: GA.send, hp: GA.hp, combs: GA.combs, wet: GA.wet, direct: 1 }; M.found = true; cnt('foundDirect'); return; }
    } catch (e) { }
    // fallback: nodes found through tracked connections (only connections made after this file loaded)
    const S = typeof SFX !== 'undefined' ? SFX : null; if (!S || !S.master) return;
    for (const send of O(S.master)) {
      if (!is(send, 'GainNode')) continue;
      for (const hp of O(send)) {
        if (!is(hp, 'BiquadFilterNode') || hp.type !== 'highpass') continue;
        const dl = O(hp).filter(d => is(d, 'DelayNode')); if (dl.length !== 4) continue;
        const combs = []; let wet = null, ok = true;
        for (const d of dl) {
          const lp = O(d).find(x => is(x, 'BiquadFilterNode')); if (!lp) { ok = false; break; }
          const fb = O(lp).find(x => is(x, 'GainNode') && O(x).indexOf(d) >= 0);
          const w = O(lp).find(x => is(x, 'GainNode') && x !== fb);
          if (!fb || !w) { ok = false; break; }
          combs.push({ d, lp, fb }); wet = w;
        }
        if (ok && wet) { V = { send, hp, combs, wet }; M.found = true; cnt('foundWalk'); return; }
      }
    }
  }
  // remap the feedback targets fndA26 schedules on area change
  const areaOfFb = v => Math.abs(v - 0.80) < 0.005 ? 'hall' : Math.abs(v - 0.56) < 0.005 ? 'crypt' : null;
  if (M.k.verb) {
    for (const fn of ['setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime']) {
      const orig = AudioParam.prototype[fn];
      AudioParam.prototype[fn] = function (v) {
        try {
          if (V && typeof v === 'number') { const a = areaOfFb(v); if (a && V.combs.some(k => k.fb.gain === this)) { v = FB[a]; cnt('fb_' + a); } }
        } catch (e) { fail('fb', e); }
        const args = Array.prototype.slice.call(arguments); args[0] = v; return orig.apply(this, args);
      };
    }
  }
  function verbFix() {
    if (!V) { findVerb(); if (!V) return; }
    const t = V.wet.context.currentTime;
    if (M.k.verb) {   // in case the area was set before we hooked / found the nodes
      const a = window.FNDA26 && FNDA26.area;
      if (FB[a] !== undefined) for (const k of V.combs) { const cur = k.fb.gain.value; if (cur > FB[a] + 0.005 && (Math.abs(cur - 0.80) < 0.05 || Math.abs(cur - 0.56) < 0.05)) { k.fb.gain.cancelScheduledValues(t); k.fb.gain.setTargetAtTime(FB[a], t, 0.05); cnt('fbLate'); } }
    }
    const S = SFX, vol = M.k.vol && S.master ? S.master.gain.value : 1;
    const want = (M.k.verb ? WET : 1) * 0.8 * vol;
    if (Math.abs(V.wet.gain.value - want) > 0.002) { V.wet.gain.setTargetAtTime(want, t, 0.05); cnt('wet'); }
    M.wetNow = +V.wet.gain.value.toFixed(3); M.fbNow = V.combs.map(k => +k.fb.gain.value.toFixed(3));
  }

  // ---- combat mix ----
  const DUCK = Math.pow(10, -4.5 / 20);   // -4.5 dB on the bus lands at about -3 to -4 dB overall (exempt tells, intro sounds)
  let DG = null, lastFight = -1e9;
  const TELLD = [0.748, 1.297, 0.998, 1.098];
  const isTellDur = d => TELLD.some(x => Math.abs(d - x) < 0.012);
  const EXEMPT = /^(roar|howl|m36_sting|boss)/;
  function mixInit() {
    const S = typeof SFX !== 'undefined' ? SFX : null; if (DG || !S || !S.sfxBus || !S.master) return;
    DG = S.ctx.createGain(); DG.gain.value = 1;
    try { S.sfxBus.disconnect(S.master); } catch (e) { }
    oc.call(S.sfxBus, DG); oc.call(DG, S.master); cnt('mixInit');
  }
  function fighting() {
    try {
      if (typeof G === 'undefined' || typeof P === 'undefined' || G.state !== 'play') return false;
      const st = (window.M16 && M16.state) || '';
      if (st === 'combat' || st === 'fight' || st === 'sting') return true;
      const b = G.boss; if (b && b.alive !== false && b.awake && !b.dead) return true;
      if (G.enemies) for (const e of G.enemies) { if (!e.alive || !e.awake || e.dead || (e.d && e.d.boss)) continue; if (e.state !== 'idle' && Math.hypot(e.x - P.x, e.y - P.y) < 10) return true; }
    } catch (e) { }
    return false;
  }
  function mixTick() {
    if (!M.k.mix) return; mixInit(); if (!DG) return;
    const now = performance.now();
    if (fighting()) lastFight = now;
    const f = now - lastFight < 3000; M.fighting = f;
    const want = f ? DUCK : 1;
    if (Math.abs(M.duck - want) > 1e-4) { DG.gain.setTargetAtTime(want, DG.context.currentTime, f ? 0.25 : 0.8); M.duck = want; cnt(f ? 'duckOn' : 'duckOff'); }
  }
  if (M.k.mix) {
    // boss tells / boss voices / wind-up cues: add back what the duck removes, on their own voice gain
    const bs = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () {
      const r = bs.apply(this, arguments);
      try {
        if (DG && DG.gain.value < 0.99) {
          const b = this.buffer; let tell = !!(b && isTellDur(b.duration)), nm = '';
          if (!tell && b && typeof SFX !== 'undefined' && SFX.buf) { for (const k in SFX.buf) if (SFX.buf[k] === b) { nm = k; break; } if (nm && (EXEMPT.test(nm) || /windup/.test(nm))) tell = true; }
          if (tell) {
            let cur = this, g = null;
            for (let d = 0; d < 5 && cur && !g; d++) { const nx = O(cur)[0]; if (!nx) break; if (is(nx, 'GainNode')) g = nx; cur = nx; }
            if (g) { const k = 1 / Math.max(DUCK, DG.gain.value); g.gain.value = g.gain.value * k; cnt('tellKeep'); }
          }
        }
      } catch (e) { fail('tell', e); }
      return r;
    };
  }
  setInterval(() => { try { if (typeof SFX !== 'undefined' && SFX.ctx) { if (M.k.verb || M.k.vol) verbFix(); mixTick(); } } catch (e) { fail('tick', e); } }, 100);
  M.st = () => ({ v: M.v, k: M.k, n: M.n, found: M.found, wet: M.wetNow, fb: M.fbNow, duck: M.duck, fighting: M.fighting, area: window.FNDA26 && FNDA26.area, err: M.err });
})();
