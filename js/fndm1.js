// ===== fndM1 (owner t670u): music audit fixes - one music director =====
// Master ?fndM1=0 (= fndZ2/fndZ3 music). Parts: ?fndM1title=0 ?fndM1dir=0 ?fndM1cut=0 ?fndM1loop=0
//  title: the audio engine is created at load (suspended until the first input where the browser asks for one) so the
//         title song is decoded and waiting; the title always plays the Nov 28 main theme from its top (no "Unyielding"
//         pre-roll), and it is re-decoded from kept bytes whenever you come back to the title (the run used to purge it
//         for memory and it could never load again -> silent title).
//  dir:   one director owns every song change: equal-power crossfades (2.5-3 s), no 9 s interlude stubs, the playing
//         song holds while the next one decodes, a boss sting plays once per fight. The old watchdogs (m195aud, m20e
//         seam booking / revive / gap bed) are retired while the director runs; the ctx-resume part of m195aud stays.
//  cut:   deliberate cuts: boss reveal (song cut, 0.5 s of silence, then the sting), death (cut, silence under the death
//         sound, results bed after 2.2 s), boss kill (cut, 3 s of silence, the stage song fades back in).
//  loop:  loops are sample-accurate (native loop points) with the crossfade baked into the buffer, so a seam can't
//         slip on a slow frame; cut beds loop on their bar-aligned body.
// SFX levels and song choices (musicWant / m16 map) are unchanged; musicWant is still called every tick.
(function () {
  'use strict';
  const Q = location.search, off = k => new RegExp('[?&]' + k + '=0(?:&|$)').test(Q);
  const D = window.FNDM1 = { on: !off('fndM1'), log: [], n: { xf: 0, hold: 0, cut: 0, tload: 0, sting: 0, stingSkip: 0, bake: 0 }, err: [], pos: {} };
  if (!D.on || typeof SFX === 'undefined') return;
  D.title = !off('fndM1title'); D.dir = !off('fndM1dir'); D.cut = D.dir && !off('fndM1cut'); D.loop = D.dir && !off('fndM1loop');
  const ER = (w, e) => { if (D.err.length < 30) D.err.push(w + ': ' + String(e && e.message || e)); };
  const now = () => SFX.ctx ? SFX.ctx.currentTime : 0;
  const L = (...a) => { D.log.push([+now().toFixed(2)].concat(a)); if (D.log.length > 120) D.log.shift(); };
  const TT = 'trk:menutheme';
  const titleOn = () => D.title && window.MENUTHEME && MENUTHEME.on;
  const gs = () => (typeof G !== 'undefined' ? G.state : '');

  // ---------------- title: engine at load, gesture resume, re-decodable title song ----------------
  if (D.title) {
    const boot = () => { try { if (typeof G !== 'undefined' && G.state === 'title' && !SFX.ctx) { SFX.init(); D.bootCtx = SFX.ctx ? SFX.ctx.state : 'none'; L('boot-ctx', D.bootCtx); } } catch (e) { ER('boot', e); } };
    const bi = setInterval(() => { boot(); if (SFX.ctx || (typeof G !== 'undefined' && G.state !== 'title' && G.state !== 'loading')) clearInterval(bi); }, 200);
    const resume = () => { try { if (SFX.ctx && SFX.ctx.state !== 'running') SFX.ctx.resume(); } catch (e) { } };
    for (const ev of ['keydown', 'pointerdown', 'touchstart', 'mousedown']) addEventListener(ev, resume, { capture: true, passive: true });
    let busy = false;
    const decode = ab => new Promise((ok, no) => { try { const p = SFX.ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); } catch (e) { no(e); } });
    const scriptBytes = () => new Promise((ok, no) => {
      window.MENUTHEME_B64 = []; let n = 0; const parts = ['js/menutheme_a0.js', 'js/menutheme_a1.js'];
      for (const src of parts) { const s = document.createElement('script'); s.src = src + '?v=m22'; s.onload = () => { s.remove(); if (++n === parts.length) { const A = window.MENUTHEME_B64; window.MENUTHEME_B64 = null; if (!A || A.length < 2) return no(new Error('b64')); fetch('data:application/octet-stream;base64,' + A.join('')).then(r => r.arrayBuffer()).then(ok, no); } }; s.onerror = () => no(new Error('script')); document.head.appendChild(s); }
    });
    D.ensureTitle = function () {
      if (!titleOn() || !SFX.ctx || SFX.buf[TT] || busy) return;
      if (!D.tbytes && !MENUTHEME.src) return;   // first load is still in menutheme.js's hands
      busy = true; const t0 = performance.now();
      const bytes = D.tbytes ? Promise.resolve(D.tbytes)
        : MENUTHEME.src === 'data' ? scriptBytes() : fetch('audio/title_menutheme.m4a').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => scriptBytes());
      bytes.then(ab => { D.tbytes = ab; return decode(ab.slice(0)); }).then(b => {
        busy = false; if (gs() !== 'title') return;
        SFX.buf[TT] = b; SFX.fileVol[TT] = MENUTHEME.vol || 0.6; SFX.fileXF[TT] = (MENUTHEME.loop && MENUTHEME.loop.xf) || 1.692;
        D.n.tload++; L('title-decoded', Math.round(performance.now() - t0) + 'ms');
        try { SFX.fileMusic(false); } catch (e) { }
      }).catch(e => { busy = false; ER('tload', e); });
    };
  }
  if (!D.dir) return;

  // ---------------- loop points ----------------
  function loopOf(name, b) {
    if (!b) return null;
    if (/_st$/.test(name) || /^trk:m19_ix_/.test(name)) return null;   // stings / stubs play once
    if (name === TT && window.MENUTHEME && MENUTHEME.loop) return { ls: MENUTHEME.loop.start, le: Math.min(MENUTHEME.loop.end, b.duration), xf: MENUTHEME.loop.xf };
    if (name === 'trk:unyielding' && window.M15TH && M15TH.loop) return { ls: M15TH.loop.start, le: Math.min(M15TH.loop.end, b.duration), xf: M15TH.loop.xf };
    const k = name.replace(/^trk:(m16_)?/, ''), S = window.M16_SEGS && M16_SEGS[k];
    if (S && /^trk:m16_/.test(name) && Math.abs(b.duration - (S[2] + S[3])) < 0.6) return { ls: 0, le: S[2], xf: 0, cut: 1 };   // cut bed: tail = copy of its head
    const xf = Math.min(2.0, b.duration / 6);
    return { ls: xf, le: b.duration, xf, whole: 1 };
  }
  // bake an equal-power crossfade into the samples just before loopEnd, mixing in what precedes loopStart (whole-file
  // loops mix in the file's head). Then a native loop from ls to le is seamless and sample accurate.
  function bake(name, b, lp) {
    if (!D.loop || !lp || lp.cut || !lp.xf || b.__m1bake) return;
    try {
      const sr = b.sampleRate, n = Math.floor(lp.xf * sr), e = Math.floor(lp.le * sr), s = Math.floor(lp.ls * sr);
      if (n < 64 || e - n < s || s - n < 0) return;
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < n; i++) { const x = (i + 0.5) / n; d[e - n + i] = d[e - n + i] * Math.cos(x * Math.PI / 2) + d[s - n + i] * Math.sin(x * Math.PI / 2); }
      }
      b.__m1bake = 1; D.n.bake++;
    } catch (e) { ER('bake ' + name, e); }
  }

  // ---------------- the director ----------------
  const vol = n => (SFX.muted || !SFX.musicOn ? 0 : (SFX.fileVol[n] ?? 0.5));
  const curve = (a, b, up) => { const N = 32, c = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1); c[i] = up ? a + (b - a) * Math.sin(x * Math.PI / 2) : b + (a - b) * Math.cos(x * Math.PI / 2); } return c; };
  const FAKE = { duration: 1e9 };   // watchdogs that still look at fm.buf.duration see a live voice
  function posOf(fm) {
    if (!fm || !fm.m1) return 0; const t = now() - fm.m1.t0 + fm.m1.off, lp = fm.m1.lp;
    if (lp && t > lp.le) return lp.ls + ((t - lp.ls) % Math.max(0.5, lp.le - lp.ls));
    return Math.max(0, t);
  }
  function fadeOutFm(fm, dur, tag) {
    if (!fm) return; const t = now();
    try {
      const g = fm.g.gain, v0 = Math.max(0.0001, g.value); g.cancelScheduledValues(t); g.setValueAtTime(v0, t);
      if (dur <= 0.2) g.linearRampToValueAtTime(0.0001, t + Math.max(0.03, dur)); else g.setValueCurveAtTime(curve(v0, 0.0001, false), t, dur);
    } catch (e) { ER('fo', e); }
    const vs = fm.v || [];
    for (const v of vs) { try { v.s.stop(t + dur + 0.15); } catch (e) { } }
    setTimeout(() => { try { fm.g.disconnect(); } catch (e) { } }, (dur + 0.4) * 1000);
    if (fm.m1 && !/_st$/.test(fm.name) && fm.name !== TT) D.pos[fm.name] = posOf(fm);
    if (tag) L('out', fm.name, tag, dur);
  }
  function startFm(name, inDur, offset, delay) {
    const c = SFX.ctx, b = SFX.buf[name]; if (!b) return null;
    const lp = loopOf(name, b); bake(name, b, lp);
    const t0 = now() + 0.03 + (delay || 0);
    const g = c.createGain(); g.connect(SFX.musBus || SFX.master);
    const s = c.createBufferSource(); s.buffer = b;
    if (lp) { s.loop = true; s.loopStart = lp.ls; s.loopEnd = lp.le; }
    let off = Math.max(0, offset || 0); if (off > b.duration - 1) off = 0;
    s.connect(g); s.start(t0, off);
    const tv = vol(name);
    try { g.gain.setValueAtTime(0.0001, now()); g.gain.setValueAtTime(0.0001, t0); if (inDur <= 0.1) g.gain.linearRampToValueAtTime(Math.max(0.0001, tv), t0 + 0.05); else g.gain.setValueCurveAtTime(curve(0.0001, Math.max(0.0001, tv), true), t0, inDur); } catch (e) { g.gain.value = tv; }
    const v = { s, g, t0, next: true, off };
    const fm = { name, g, buf: FAKE, real: b, v: [v], xf: 0, off: 0, m1: { t0, off, lp, fadeUntil: t0 + inDur + 0.05 } };
    s.onended = () => { if (SFX.fm === fm && !lp) fm.ended = true; };
    return fm;
  }
  const isSting = n => /_st$/.test(n || '');
  const isResults = n => /results/.test(n || '') || /m19_ix_death/.test(n || '');
  const bossDead = () => { try { return !!(G.boss && (G.boss.alive === false || G.boss.dead || (G.boss.hp || 0) <= 0)); } catch (e) { return false; } };
  let lastState = '', wasBoss = false, fightKey = '', stingsDone = {}, pending = null, holdT = 0;
  D.st = () => ({ fm: SFX.fm && SFX.fm.name, pending, hold: holdT ? +(holdT - now()).toFixed(2) : 0, n: D.n, err: D.err.slice(), log: D.log.slice(-15) });

  function offsetFor(name) {
    if (name === TT || isSting(name) || isResults(name)) return 0;
    if (D.pos[name] != null) return D.pos[name];
    try { const X = window.M19 && M19.xf; if (X && X.resume && X.resume[name] != null) return X.resume[name]; } catch (e) { }
    return 0;
  }
  function direct(boss) {
    const c = SFX.ctx; if (!c) return false;
    let want = null; try { want = SFX.musicWant(boss); } catch (e) { ER('want', e); }   // keeps m16/m13e pick + decode queue alive
    const st = gs(), t = now(), fm = SFX.fm;
    if (D.title && st === 'title' && titleOn()) { want = TT; if (!SFX.buf[TT]) D.ensureTitle && D.ensureTitle(); }
    // ---- deliberate cuts (state edges) ----
    if (D.cut) {
      if (st === 'dead' && lastState !== 'dead' && lastState !== '' && fm) { fadeOutFm(fm, 0.12, 'cut-death'); SFX.fm = null; holdT = t + 2.2; D.n.cut++; }
      const bossNow = !!boss;
      if (wasBoss && !bossNow && st === 'play' && bossDead() && fm) { fadeOutFm(fm, 0.15, 'cut-bosskill'); SFX.fm = null; holdT = t + 3.0; D.n.cut++; D.killFade = 1; }
      wasBoss = bossNow;
    } else wasBoss = !!boss;
    if (st === 'title' && lastState && lastState !== 'title') { holdT = 0; }
    lastState = st;
    const cur = SFX.fm;
    if (holdT && t < holdT) { D.n.hold++; return true; }
    holdT = 0;
    // sting once per fight
    if (want && isSting(want)) {
      const fk = (typeof RUN !== 'undefined' ? RUN.stage : 0) + ':' + (SFX.bossKey || '') + ':' + want;
      if (fk !== fightKey) { fightKey = fk; }
      if (stingsDone[fk] && !(cur && cur.name === want)) { D.n.stingSkip++; return true; }
    } else if (!boss) { fightKey = ''; stingsDone = {}; }
    const unfit = f => f && (((isSting(f.name) || /m16_(boss|bob|bsb|mini|abyssc)$/.test(f.name)) && !boss) || (isResults(f.name) && st !== 'results' && st !== 'dead'));
    if (!want) { if (unfit(cur)) { fadeOutFm(cur, 2.5, 'unfit'); SFX.fm = null; } else D.n.hold++; return true; }   // a stage change reports no song for a moment: hold
    if (cur && cur.name === want) {
      if (cur.m1 && t > cur.m1.fadeUntil) { try { const g = cur.g.gain; const tv = vol(want); if (Math.abs(g.value - tv) > 0.01) g.setTargetAtTime(tv, t, 0.25); } catch (e) { } }
      if (cur.ended && isSting(want)) { /* sting finished; m16 moves on to the fight loop */ }
      return true;
    }
    if (!SFX.buf[want]) {
      // not decoded yet: hold the playing song, unless it no longer fits (a boss song after the fight, results after leaving)
      pending = want; D.n.hold++;
      if (unfit(cur)) { fadeOutFm(cur, 2.5, 'unfit'); SFX.fm = null; }
      return true;
    }
    pending = null;
    // ---- switch ----
    let outD = 2.6, inD = 2.6, delay = 0;
    if (isSting(want)) { stingsDone[fightKey] = 1; D.n.sting++; if (D.cut) { outD = 0.1; inD = 0.05; delay = 0.5; D.n.cut++; L('cut-reveal'); } else { outD = 0.6; inD = 0.3; } }
    else if (cur && isSting(cur.name)) { outD = 1.2; inD = 0.9; }   // sting -> fight loop
    else if (boss) { outD = 1.6; inD = 1.2; }
    else if (want === TT) { outD = 2.0; inD = cur ? 2.4 : 1.6; }
    else if (isResults(want)) { outD = 1.0; inD = 2.0; }
    else if (D.killFade) { inD = 3.5; D.killFade = 0; }
    if (!cur) outD = 0;
    const off = offsetFor(want);
    const nfm = startFm(want, inD, off, delay);
    if (!nfm) return true;
    if (cur) fadeOutFm(cur, outD, 'xf');
    SFX.fm = nfm; D.n.xf++; L('in', want, 'off', +off.toFixed(1), 'xf', inD, 'from', cur && cur.name);
    return true;
  }
  function install() {
    if (SFX.fileMusic && SFX.fileMusic._fndm1) return;
    const inner = SFX.fileMusic;
    const f = function (boss) { try { return direct.call(this, boss); } catch (e) { ER('direct', e); try { return inner.call(this, boss); } catch (e2) { return false; } } };
    f._fndm1 = 1; f._menutheme = 1; f._m21l = 1; SFX.fileMusic = f; SFX._m21fIx = 1;
    // a fm left over from the old chain (title song started before this file loaded) is faded into ours on the next switch
    if (SFX.fm && !SFX.fm.m1) { const o = SFX.fm; SFX.fm = null; try { fadeOutFm(o, 1.0); } catch (e) { } }
  }
  install(); setTimeout(install, 0); setTimeout(install, 100);
  // retire the old watchdogs (they re-start voices they think have died and fill holes with a filtered bed);
  // keep m195aud's AudioContext resume / iOS chip part.
  function retire() {
    try { if (window.M20E && M20E.iv) { clearInterval(M20E.iv); M20E.iv = 0; D.retiredM20E = 1; } } catch (e) { ER('m20e', e); }
    try { const A = window.M195 && M195.aud; if (A && A.iv && !D.retired195) { clearInterval(A.iv); D.retired195 = 1; A.iv = setInterval(() => { try { if (SFX.ctx && SFX.ctx.state !== 'running') A.tick(); else if (SFX.musBus && SFX.musBus.gain.value < 0.9 && now() - (A.lastDuck || -99) > 4.5) { const g = SFX.musBus.gain; g.cancelScheduledValues(now()); g.setTargetAtTime(1, now(), 0.25); } } catch (e) { } }, 500); } } catch (e) { ER('m195', e); }
  }
  retire(); setTimeout(retire, 0);
  setInterval(() => { try { if (SFX.ctx && SFX.fileMusic._fndm1) SFX.fileMusic(!!(SFX.mus && SFX.mus.boss)); } catch (e) { ER('iv', e); } }, 200);
})();
