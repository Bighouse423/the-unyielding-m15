// ===== fndS39a (owner t823u/pt824u): music never plays over itself =====
// Master switch ?fndS39=0 = exact previous behaviour (fndS38a). Tune: ?fndS39fo=280 (fade-out ms), ?fndS39fi=160 (fade-in ms).
//  - Two different songs never sound together: when a new song's voice starts while another song is still audible, the old
//    song(s) get a quick fade-out (~0.28 s) and a hard stop, and the new song is held silent until they are gone, then fades in.
//  - Every music voice (song buffer >= 5 s, or looping, routed to SFX.musBus / SFX.musVol) is tracked from its start().
//    Voices that belong to a song that is no longer the current one and were never faded by their owner (orphans from
//    interrupted crossfades / stale starts) are faded out and stopped by a light guard (every 150 ms).
//  - Every start gets a monotonic generation; a held voice whose generation is older than a newer song's start never un-holds.
//  - m36 intensity layer (1.5 s noise), ambience and all SFX are not music voices and are never touched.
(function () {
  'use strict';
  const Q = location.search || '';
  if (/[?&]fndS39=0(?:&|$)/.test(Q) || typeof SFX === 'undefined') { window.FNDS39 = { on: false }; return; }
  const num = (k, d) => { const m = new RegExp('[?&]' + k + '=(\\d+)').exec(Q); return m ? +m[1] : d; };
  const FO = Math.max(0.05, num('fndS39fo', 280) / 1000), FI = Math.max(0.02, num('fndS39fi', 160) / 1000);
  const M = window.FNDS39 = { on: true, v: 'fndS39a', gen: 0, fo: FO, fi: FI, n: { starts: 0, seq: 0, preh: 0, killed: 0, orphan: 0, stale: 0, guard: 0 }, log: [], err: [] };
  const ER = e => { if (M.err.length < 20) M.err.push(String(e && e.message || e)); };
  const L = (...a) => { M.log.push(a); if (M.log.length > 80) M.log.shift(); };
  const dsts = new WeakMap();
  const c0 = AudioNode.prototype.connect;
  const nc = (a, b) => c0.call(a, b);
  AudioNode.prototype.connect = function (d) { try { let a = dsts.get(this); if (!a) dsts.set(this, a = []); if (a.indexOf(d) < 0) a.push(d); } catch (e) { } return c0.apply(this, arguments); };
  const d0 = AudioNode.prototype.disconnect;
  AudioNode.prototype.disconnect = function () { try { if (!arguments.length) dsts.delete(this); else { const a = dsts.get(this); if (a) { const i = a.indexOf(arguments[0]); if (i >= 0) a.splice(i, 1); } } } catch (e) { } return d0.apply(this, arguments); };
  const nameOf = b => { try { for (const k in SFX.buf) if (SFX.buf[k] === b) return k; } catch (e) { } return null; };
  function musicPath(node) {   // returns the gain nodes on the way from node to the music bus, or null if it doesn't reach it
    const gains = []; const seen = new Set();
    const walk = (x, depth) => {
      if (!x || seen.has(x) || depth > 10) return null; seen.add(x);
      if (x === SFX.musBus || x === SFX.musVol) return gains;
      if (x instanceof GainNode) gains.push(x);
      for (const y of (dsts.get(x) || [])) { const r = walk(y, depth + 1); if (r) return r; }
      if (x instanceof GainNode) gains.pop();
      return null;
    };
    return walk(node, 0);
  }
  const voices = [];   // {s, buf, name, g, gains, gen, t, ended, killed, held, holdG, song}
  let cur = null;      // current song voice (latest started song)
  const ctxNow = () => SFX.ctx ? SFX.ctx.currentTime : 0;
  const live = v => !v.ended && !v.killed;
  function level(v) { let g = 1; for (const x of v.gains) g *= Math.abs(x.gain.value); return g; }
  // the director may re-schedule automation on a gain we are fading (e.g. it fades the old song itself right after
  // starting the new one). For a short window after our kill, pin the killed voice's gains at/under our fade so it cannot come back.
  function enforce(v) {
    const until = performance.now() + 4000;
    const tick = () => {
      if (v.ended) return;
      const t = ctxNow();
      try {
        for (const gn of v.gains) {
          const g = gn.gain;
          if (performance.now() >= v.killAt) { if (g.value > 0.0002) { g.cancelScheduledValues(t); g.setValueAtTime(0, t); } }
          else { const left = Math.max(0, (v.killAt - performance.now()) / 1000 / FO); if (g.value > left + 0.02) { g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0, left), t); } }
        }
        if (performance.now() >= v.killAt && !v.cut) {
          v.cut = 1; try { v.s.stop(); } catch (e) { }
          // hard cut: detach the voice chain from the music bus so no later automation can bring it back
          const tail = v.gains.length ? v.gains[v.gains.length - 1] : v.s;
          for (const d of (dsts.get(tail) || []).slice()) { try { d0.call(tail, d); } catch (e) { } }
          try { d0.call(tail); } catch (e) { }
        }
      } catch (e) { ER(e); }
      if (performance.now() < until) setTimeout(tick, 20);
    };
    setTimeout(tick, 15);
  }
  function stopVoice(v, fade, why) {
    if (v.killed || v.ended) return; v.killed = 1; const t = ctxNow();
    try {
      const g = v.g.gain, v0 = Math.max(0.0001, g.value);
      g.cancelScheduledValues(t); g.setValueAtTime(v0, t); g.linearRampToValueAtTime(0.0001, t + fade);
    } catch (e) { ER(e); }
    try { v.s.stop(t + fade + 0.02); } catch (e) { }
    v.killAt = performance.now() + fade * 1000 + 30; v.killT = t;
    enforce(v);
    setTimeout(() => { try { v.s.disconnect(); } catch (e) { } try { if (v.g !== v.s) v.g.disconnect(); } catch (e) { } }, (fade + 0.4) * 1000);
    L(+(performance.now() / 1000).toFixed(2), 'stop', v.name, why); M.n.killed++;
  }
  function targetOf(v) {
    try { const nm = nameOf(v.buf) || v.name; const fv = SFX.fileVol && SFX.fileVol[nm]; if (fv != null) return fv; } catch (e) { }
    return 0.5;
  }
  // hold = our own gate gain inserted after the voice, so the director's own envelope on the voice stays intact
  function holdVoice(v, untilCtx) {
    try {
      const t = ctxNow();
      if (!v.gate) {
        const gate = SFX.ctx.createGain(); const ds = (dsts.get(v.g) || []).slice();
        for (const d of ds) { try { d0.call(v.g, d); const a = dsts.get(v.g); if (a) { const i = a.indexOf(d); if (i >= 0) a.splice(i, 1); } } catch (e) { } nc(gate, d); { const ga = dsts.get(gate) || []; if (ga.indexOf(d) < 0) ga.push(d); dsts.set(gate, ga); } }
        nc(v.g, gate); const a = dsts.get(v.g) || []; if (a.indexOf(gate) < 0) a.push(gate); dsts.set(v.g, a);
        v.gate = gate; v.gains = v.gains.concat([gate]);
      }
      v.held = 1; v.holdUntil = untilCtx;
      v.gate.gain.cancelScheduledValues(t); v.gate.gain.setValueAtTime(0, t);
    } catch (e) { ER(e); }
  }
  function releaseHeld(v) {
    if (!v.held) return; v.held = 0;
    if (v.killed || v.ended) return;
    if (v.gen < M.gen && cur && cur.song !== v.song) { M.n.stale++; stopVoice(v, 0.02, 'stale-held'); return; }
    try { const t = ctxNow(), g = v.gate.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.0001, t); g.linearRampToValueAtTime(1, t + FI); } catch (e) { ER(e); }
    L(+(performance.now() / 1000).toFixed(2), 'release', v.name);
  }
  const s0 = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function () {
    let pre = null;
    try { pre = preHold(this, arguments[0]); } catch (e) { ER(e); }
    const ret = s0.apply(this, arguments);
    try {
      const b = this.buffer; if (!b || !SFX.ctx || this.context !== SFX.ctx) return ret;
      if (!(b.duration >= 5 || this.loop) || b.duration < 5) return ret;
      const gains = musicPath(this); if (!gains) return ret;
      const nm = nameOf(b) || '?';
      const v = { s: this, buf: b, name: nm, gains: gains.length ? gains : [], g: gains.length ? gains[0] : null, gen: 0, t: performance.now() / 1000, ended: 0, killed: 0, held: 0 };
      if (!v.g) { // source connected straight to the bus: give it its own gain
        const g = SFX.ctx.createGain(); const ds = (dsts.get(this) || []).slice();
        for (const d of ds) { try { d0.call(this, d); } catch (e) { } nc(g, d); { const ga = dsts.get(g) || []; ga.push(d); dsts.set(g, ga); } } dsts.set(this, [g]); nc(this, g); v.g = g; v.gains = [g];
      }
      this.addEventListener('ended', () => { v.ended = 1; });
      voices.push(v); if (voices.length > 40) voices.splice(0, voices.length - 40);
      M.n.starts++;
      if (pre) { v.gate = pre.gate; v.gains = v.gains.concat([pre.gate]); }
      onStart(v, arguments[0]);
    } catch (e) { ER(e); }
    return ret;
  };
  function songOf(v) { return v.buf; }
  // close the gate BEFORE the source starts, so a new song cannot sound even for one render quantum while another song is audible
  function preHold(node, when) {
    const b = node.buffer; if (!b || !SFX.ctx || node.context !== SFX.ctx || b.duration < 5) return null;
    const others = voices.filter(o => live(o) && o.buf !== b && (level(o) > 0.0005 || o.held));
    const pend = voices.filter(o => o.killed && !o.cut && o.buf !== b);
    if (!others.length && !pend.length) return null;
    const gains = musicPath(node); if (!gains || !gains.length) return null;
    const vg = gains[0], t = ctxNow();
    const gate = SFX.ctx.createGain(); const ds = (dsts.get(vg) || []).slice();
    for (const d of ds) { try { d0.call(vg, d); const a = dsts.get(vg); if (a) { const i = a.indexOf(d); if (i >= 0) a.splice(i, 1); } } catch (e) { } nc(gate, d); { const ga = dsts.get(gate) || []; if (ga.indexOf(d) < 0) ga.push(d); dsts.set(gate, ga); } }
    nc(vg, gate); dsts.set(vg, [gate]);
    gate.gain.setValueAtTime(0, t);
    M.n.preh++;
    return { gate };
  }
  function onStart(v) {
    v.song = songOf(v);
    // same song again (loop voice) -> just track it
    if (cur && live(cur) && cur.song === v.song) { v.gen = cur.gen; return; }
    const others = voices.filter(o => o !== v && live(o) && o.song !== v.song);
    v.gen = ++M.gen;
    const prev = cur; cur = v;
    const audible = others.filter(o => level(o) > 0.0005 || o.held || ctxNow() < (o.startedAt || 0));
    if (!audible.length) {
      const pend = voices.filter(o => o !== v && o.killed && !o.cut && o.song !== v.song);
      if (v.gate && pend.length) { holdVoice(v, ctxNow() + FO + 0.04); M.n.seq++; }
      else if (v.gate) { const t = ctxNow(); v.gate.gain.cancelScheduledValues(t); v.gate.gain.setValueAtTime(1, t); }
      return;
    }
    M.n.seq++;
    let end = ctxNow();
    for (const o of audible) {
      const already = o.fading && ctxNow() > o.fading - FO - 0.01 && false;
      stopVoice(o, FO, 'seq-out'); o.fading = ctxNow() + FO;
    }
    holdVoice(v, ctxNow() + FO + 0.04);
    L(+(performance.now() / 1000).toFixed(2), 'seq', v.name, 'after', audible.map(o => o.name).join(','));
  }
  // guard: release held voices on time; scrub orphans (song voices not of the current song that are still audible)
  setInterval(() => {
    try {
      if (!SFX.ctx) return; const t = ctxNow(); M.n.guard++;
      for (const v of voices) {
        if (v.held && !v.killed && !v.ended) {
          const blockers = voices.filter(o => o !== v && live(o) && o.song !== v.song && level(o) > 0.0005);
          if (t >= v.holdUntil && !blockers.length) releaseHeld(v);
          else if (t > v.holdUntil + 1.0) { for (const o of blockers) stopVoice(o, 0.05, 'blocker'); releaseHeld(v); }
        }
      }
      if (cur) for (const v of voices) {
        if (v === cur || !live(v) || v.song === cur.song || v.held) continue;
        if (!v.orphanT) v.orphanT = performance.now();
        else if (performance.now() - v.orphanT > 120) { M.n.orphan++; stopVoice(v, FO, 'orphan'); }
      }
    } catch (e) { ER(e); }
  }, 50);
  M.dbg = () => voices.map(v => [v.name, (dsts.get(v.s)||[]).length, (dsts.get(v.g)||[]).map(d=>d===v.gate?'gate':d.constructor.name), v.gate?+v.gate.gain.value.toFixed(3):null, v.g===v.s]);
  M.voices = () => voices.map(v => [v.name, +level(v).toFixed(4), v.gen, live(v) ? 1 : 0, v.held, cur === v ? 'cur' : '']);
})();
