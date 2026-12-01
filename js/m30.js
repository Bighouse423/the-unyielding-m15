'use strict';
// ===== m30: polish toward strict 9.5 (no balance / design changes). Kill: ?m30=0 (all) or per item:
//   ?m30read=0    stage readability: on bone-heavy stages (THE LICH'S THRONE, THE BLOOD OSSUARY) wall textures are
//                 desaturated and their highlights compressed so bone-coloured foes stand out; foes there get a small light lift.
//                 Sprites, hands and weapons are never changed (wall copies only; the original textures stay untouched).
//   ?m30audio=0   all m30 audio, or one part:
//     ?m30hits=0  a quiet material layer on every hit, by what you hit: bone clatter (skeletons, lich, guards of bone),
//                 armour ring (knights, bastions, clockwork), wet thud (zombies, beasts), airy shimmer (ghosts, cantors).
//     ?m30amb=0   procedural room tone per stage (drips + far chains underground, wind + far bell up top, ticking in the
//                 Clockworks, a low choir in the Throne). Very quiet, follows the SFX volume, fades out when paused. The Abyss
//                 keeps its own bed. His music tracks are untouched.
//   ?m30hubtext=0 Chapel arrival text no longer stacks: the NEXT-goal plaque steps aside while a toast / big card is up, and the
//                 Chapel sign waits until a 'new spirit' card has finished.
//   ?m30key=0     the reliquary key (boss drop) glides to you if it has lain 2.5 s within 9 m in line of sight
//                 (it can land among gibs / behind the corpse). Timing of the death cinematic is unchanged.
//   ?m30pick=0    after you choose a card, ENTER / click / CROSS skips the rest of the 0.9 s hold (from 0.3 s).
//   ?m30bossgov=0 quality governor (Auto only) near an awake boss / mini-boss / big foe: never climbs back up mid-fight, and
//                 drops one notch within ~0.7 s when frames are clearly missing (instead of ~1-2 s). Released 4 s after the fight.
//     ?m30sting=0 a short stinger + music dip when a side-floor mini-boss first notices you (main bosses keep their intros).
(function () {
  const q = location.search;
  const off = /[?&]m30=0(&|$)/.test(q);
  const k = n => !off && !new RegExp('[?&]m30' + n + '=0(&|$)').test(q);
  const M = window.M30 = { on: !off, k: { read: k('read'), audio: k('audio'), hits: k('audio') && k('hits'), amb: k('audio') && k('amb'), sting: k('audio') && k('sting'), hubtext: k('hubtext'), key: k('key'), pick: k('pick'), gov: k('bossgov') }, n: {}, err: [] };
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };
  const copy = (a, b) => { try { for (const x of Object.keys(a)) b[x] = a[x]; } catch (e) { } return b; };
  M.copy = copy; M.poll = poll; M.inc = inc; M.fail = fail;
  if (off) return;

  // ---------- 1) readability on bone-heavy stages ----------
  const READ = { throne: { sat: 0.6, hi: 0.66, dark: 0.88, lift: 0.08, rim: 1.9, dec: 0.32 }, ossuary: { sat: 0.72, hi: 0.72, dark: 0.93, lift: 0.06, rim: 1.6, dec: 0.22 } };
  const BONE = /bone|skull|rib|corpse|cadaver|ossu|remains/i;
  const cache = new WeakMap();
  function proc(t, P) {
    if (!t || !t.d) return t; let m = cache.get(t); if (!m) { m = {}; cache.set(t, m); }
    const key = P.sat + ':' + P.hi + ':' + P.dark; if (m[key]) return m[key];
    const d = t.d, o = new Uint32Array(d.length);
    for (let i = 0; i < d.length; i++) {
      const v = d[i], a = v >>> 24; if (!a) { o[i] = v; continue; }
      let r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255;
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      r = l + (r - l) * P.sat; g = l + (g - l) * P.sat; b = l + (b - l) * P.sat;
      // compress highlights above hi*255 (bone whites / skull yellows recede), then a mild overall darken
      const H = P.hi * 255, cmp = x => (x > H ? H + (x - H) * 0.45 : x) * P.dark;
      r = cmp(r); g = cmp(g); b = cmp(b);
      o[i] = (a << 24) | ((Math.min(255, b) | 0) << 16) | ((Math.min(255, g) | 0) << 8) | (Math.min(255, r) | 0);
    }
    const c = Object.assign({}, t, { d: o, m30: 1 }); m[key] = c; inc('tex'); return c;
  }
  function theme() { try { return RUN.on && !RUN.hub && typeof curTheme === 'function' ? curTheme().variant : null; } catch (e) { return null; } }
  M.readP = () => { if (M.readOff) return null; const v = theme(); return (v && READ[v]) || null; };
  // test hook: same frame with / without (walls swap back to the untouched originals)
  M.setRead = on => { M.readOff = !on; if (M._wd && WALLDEFS === M._wd[on ? 0 : 1]) WALLDEFS = M._wd[on ? 1 : 0]; return !!on; };
  if (M.k.read) poll(() => {
    if (typeof buildStage !== 'function' || typeof drawSprites !== 'function') return false;
    const _bs = buildStage;
    buildStage = function () {
      const r = _bs.apply(this, arguments);
      try {
        const P = M.readP();
        if (P && Array.isArray(WALLDEFS) && !(window.M20 && M20.FL && M20.FL.cur)) {
          const W0 = WALLDEFS; WALLDEFS = WALLDEFS.map(d => {
            if (!d || !d.base) return d; const nd = Object.assign({}, d, { base: proc(d.base, P) });
            if (d.tall && d.tall.name && Engine.tex[d.tall.name]) { const nn = d.tall.name + '_m30r'; if (!Engine.tex[nn]) Engine.tex[nn] = proc(Engine.tex[d.tall.name], P); nd.tall = Object.assign({}, d.tall, { name: nn }); }
            return nd;
          });
          M._wd = [W0, WALLDEFS];
          inc('stage_' + theme());
        }
      } catch (e) { fail('read', e); }
      return r;
    }; copy(_bs, buildStage);
    const _ds = drawSprites;
    drawSprites = function (cam, S) {
      const P = M.readP();
      if (!P || !S || !S.length || (window.M20 && M20.FL && M20.FL.cur)) return _ds.apply(this, arguments);
      const ch = [];
      for (const s of S) {
        if (!s) continue;
        if (s.ent && s.lit !== false) { ch.push([s, s.glow, s.rim, s.tint]); s.glow = (s.glow || 0) + P.lift; s.rim = (s.rim === undefined ? 1 : s.rim) * P.rim; }
        else if (!s.ent && s.lit !== false && !s.add && !s.tint && BONE.test(s.tex || '')) { ch.push([s, s.glow, s.rim, s.tint]); s.tint = [26, 20, 34, P.dec]; }
      }
      try { return _ds.apply(this, arguments); } finally { for (const [s, g, r, t] of ch) { if (g === undefined) delete s.glow; else s.glow = g; if (r === undefined) delete s.rim; else s.rim = r; if (t === undefined) delete s.tint; else s.tint = t; } }
    }; copy(_ds, drawSprites);
    return true;
  }, 300, 100);
  // ---------- 2) audio polish ----------
  const RND = () => (typeof ARND === 'function' ? ARND() : 0.5);
  const A = M.A = { last: {}, amb: null, nextEv: 0, stung: new WeakSet() };
  const ok = () => typeof SFX !== 'undefined' && SFX.ctx && !SFX.muted && SFX.master && SFX.noise;
  function noise(t, dur, type, f0, f1, q, peak, att, dest) {
    const c = SFX.ctx, s = c.createBufferSource(); s.buffer = SFX.noise; s.playbackRate.value = 0.8 + RND() * 0.4;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + (att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + (att || 0.003) + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || SFX.master); s.start(t, RND()); s.stop(t + dur + 0.1);
  }
  function tone(t, dur, type, f0, f1, peak, att, dest) {
    const c = SFX.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + (att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + (att || 0.004) + dur);
    o.connect(g); g.connect(dest || SFX.master); o.start(t); o.stop(t + dur + 0.1); return o;
  }
  M.noise = noise; M.tone = tone;
  // 2a) material hit layer
  const FAM = [
    ['bone', /skel|lich|bone|royalguard|ossu|colossus|acolyte|penitent|reaper|cantor_bone/],
    ['metal', /knight|guard|bastion|oath|assembler|clock|captain|champion|forge|spire|automat|golem|sentinel|warden|matron/],
    ['spirit', /ghost|wraith|cantor|banshee|shade|spirit|wisp|witch/],
    ['flesh', /./]];
  const famOf = e => { const ty = (e && e.type) || ''; if (e && e._m30f) return e._m30f; const f = FAM.find(([, re]) => re.test(ty))[0]; try { e._m30f = f; } catch (er) { } return f; };
  function hitLayer(e, big) {
    if (!ok()) return; const f = famOf(e), c = SFX.ctx, t = c.currentTime;
    if ((A.last[f] || 0) > t - 0.055) return; A.last[f] = t; inc('hit_' + f);
    const v = (big ? 1.25 : 1) * 0.55, p = 0.9 + RND() * 0.2;
    if (f === 'bone') { for (let i = 0; i < 3; i++) noise(t + i * 0.022 + RND() * 0.01, 0.035, 'bandpass', (2600 + i * 500) * p, 1800 * p, 6, 0.16 * v, 0.001); tone(t, 0.05, 'square', 1400 * p, 900 * p, 0.03 * v, 0.001); }
    else if (f === 'metal') { tone(t, 0.22, 'triangle', 1560 * p, 1490 * p, 0.09 * v, 0.001); tone(t, 0.14, 'square', 2350 * p, 2290 * p, 0.025 * v, 0.001); noise(t, 0.05, 'highpass', 3500, 5000, 1, 0.12 * v, 0.001); }
    else if (f === 'spirit') { tone(t, 0.3, 'sine', 820 * p, 1300 * p, 0.05 * v, 0.01); noise(t, 0.25, 'highpass', 4000, 7000, 1, 0.05 * v, 0.02); }
    else { noise(t, 0.12, 'lowpass', 900 * p, 140, 1, 0.2 * v, 0.002); tone(t, 0.1, 'sine', 95 * p, 45, 0.16 * v, 0.002); }
  }
  M.hitLayer = hitLayer;
  if (M.k.hits) poll(() => {
    if (typeof damageEnemy !== 'function') return false;
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      const was = e && e.alive, hp0 = e ? e.hp : 0;
      const r = _de.apply(this, arguments);
      try { if (was && e.hp < hp0) hitLayer(e, dmg >= 30 || !e.alive); } catch (er) { fail('hit', er); }
      return r;
    }; copy(_de, damageEnemy);
    return true;
  }, 300, 100);
  // 2b) per-stage room tone
  const AMB = {
    crypt: { bed: [180, 0.035], ev: ['drip', 'drip', 'chain', 'groan'] }, ossuary: { bed: [160, 0.035], ev: ['drip', 'drip', 'chain', 'groan'] },
    necropolis: { bed: [220, 0.03], ev: ['drip', 'chain', 'wind'] }, castle: { bed: [260, 0.025], ev: ['wind', 'chain', 'drip'] },
    courtyard: { bed: [420, 0.04], ev: ['wind', 'wind', 'bell'] }, belfry: { bed: [520, 0.04], ev: ['wind', 'bell', 'bell'] },
    cathedral: { bed: [300, 0.03], ev: ['bell', 'wind', 'choir'] }, kennels: { bed: [200, 0.03], ev: ['chain', 'groan', 'drip'] },
    arena: { bed: [240, 0.025], ev: ['chain', 'wind'] }, throne: { bed: [140, 0.03], ev: ['choir', 'choir', 'wind'] }, clock: { bed: [240, 0.025], ev: ['tick', 'tick', 'chain'] } };
  function ambKey() {
    try {
      if (!RUN.on || RUN.hub) return null;
      if (window.M20 && M20.FL && M20.FL.cur) { const d = M20.FL.defs[M20.FL.cur]; const nm = ((d && d.name) || '').toUpperCase(); if (/CLOCK/.test(nm)) return 'clock'; return d && d.which === 'down' ? 'crypt' : 'belfry'; }
      const th = curTheme(); const v = th.variant || ''; if (v === 'abyss') return null; if (AMB[v]) return v;
      const nm = (th.name || '').toUpperCase(); if (/CATACOMB|CRYPT|UNDERCROFT/.test(nm)) return 'crypt'; if (/CLOCK/.test(nm)) return 'clock'; return 'castle';
    } catch (e) { return null; }
  }
  function ambEvent(kind, t, d) {
    const pan = SFX.ctx.createStereoPanner ? SFX.ctx.createStereoPanner() : null; if (pan) { pan.pan.value = RND() * 1.6 - 0.8; pan.connect(d); d = pan; }
    if (kind === 'drip') { const f = 900 + RND() * 900; tone(t, 0.09, 'sine', f, f * 0.55, 0.05, 0.002, d); tone(t + 0.16, 0.07, 'sine', f * 0.8, f * 0.45, 0.018, 0.002, d); }
    else if (kind === 'chain') { for (let i = 0; i < 4; i++) tone(t + i * 0.09 + RND() * 0.04, 0.12, 'triangle', 1700 + RND() * 500, 1500, 0.012, 0.001, d); }
    else if (kind === 'groan') { tone(t, 1.6, 'sawtooth', 48 + RND() * 10, 38, 0.02, 0.4, d); noise(t, 1.4, 'lowpass', 260, 90, 1, 0.03, 0.4, d); }
    else if (kind === 'wind') { noise(t, 2.6, 'bandpass', 380 + RND() * 300, 900 + RND() * 400, 0.8, 0.05, 0.9, d); }
    else if (kind === 'bell') { const f = [196, 220, 174.6][(RND() * 3) | 0]; for (const [m, a] of [[1, 0.025], [2.01, 0.012], [2.76, 0.008], [4.07, 0.005]]) tone(t, 3.2 / m + 0.6, 'sine', f * m, f * m * 0.998, a, 0.004, d); }
    else if (kind === 'choir') { const f = [110, 98, 130.8][(RND() * 3) | 0]; for (const m of [1, 1.5, 2.003]) tone(t, 3.4, 'sine', f * m, f * m * 1.002, 0.012, 1.2, d); }
    else if (kind === 'tick') { for (let i = 0; i < 6; i++) noise(t + i * 0.5, 0.02, 'highpass', i % 2 ? 2600 : 3400, 3000, 2, 0.03, 0.001, d); }
  }
  if (M.k.amb) setInterval(() => {
    try {
      if (!ok()) return; const c = SFX.ctx, t = c.currentTime;
      const want = (typeof G !== 'undefined' && G.state === 'play' && !G.paused) ? ambKey() : null;
      if (A.amb && A.amb.key !== want) { const a = A.amb; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0.0001, t, 0.6); setTimeout(() => { try { a.s.stop(); } catch (e) { } }, 3000); A.amb = null; }
      if (want && !A.amb) {
        const P = AMB[want], s = c.createBufferSource(); s.buffer = SFX.noise; s.loop = true; s.playbackRate.value = 0.5;
        const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = P.bed[0]; fl.Q.value = 0.7;
        const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07 + RND() * 0.05; lg.gain.value = P.bed[0] * 0.35; lfo.connect(lg); lg.connect(fl.frequency); lfo.start();
        const g = c.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(P.bed[1], t, 1.2);
        s.connect(fl); fl.connect(g); g.connect(SFX.master); s.start(); A.amb = { key: want, s, g, lfo }; A.nextEv = t + 2 + RND() * 3; inc('amb_' + want);
      }
      if (A.amb && t > A.nextEv) { const P = AMB[A.amb.key]; ambEvent(P.ev[(RND() * P.ev.length) | 0], t + 0.05, SFX.master); A.nextEv = t + 3.5 + RND() * 6; inc('ambev'); }
    } catch (e) { fail('amb', e); }
  }, 250);
  // 2c) mini-boss stinger (side-floor tough foe wakes up)
  function sting(big) {
    if (!ok()) return; const c = SFX.ctx, t = c.currentTime; inc('sting');
    tone(t, 1.3, 'sine', 62, 31, 0.5, 0.004); noise(t, 0.6, 'lowpass', 1800, 70, 1, 0.45, 0.002);
    for (const f of [110, 130.8, 164.8]) { const o = tone(t + 0.02, 0.9, 'sawtooth', f, f * 0.985, 0.05, 0.02); }
    for (const [m, a] of [[1, 0.09], [2.01, 0.05], [2.76, 0.03], [4.07, 0.02]]) tone(t + 0.05, 2.4 / m + 0.5, 'sine', 73.4 * m, 73.4 * m * 0.998, a, 0.003);
    try { if (SFX.musBus) { const mg = SFX.musBus.gain; mg.cancelScheduledValues(t); mg.setTargetAtTime(0.45, t, 0.05); mg.setTargetAtTime(1, t + 1.4, 0.5); } } catch (e) { }
  }
  M.sting = sting;
  if (M.k.sting) setInterval(() => {
    try {
      if (typeof G === 'undefined' || G.state !== 'play' || G.paused || !window.M20 || !M20.FL || !M20.FL.cur) return;
      const b = M20.FL.boss; if (!b || !b.alive || A.stung.has(b)) return;
      if (b.awake && Math.hypot(b.x - P.x, b.y - P.y) < 16) { A.stung.add(b); M.sting(); }
    } catch (e) { fail('sting', e); }
  }, 150);
  // ---------- 3) chapel arrival text (no stacking) ----------
  if (M.k.hubtext) poll(() => {
    if (typeof drawHubHUD !== 'function' || !window.M21J || !(window.M9 && M9.on)) return false;
    const _dh = drawHubHUD;
    drawHubHUD = function (ctx) {
      const busy = (G.toasts && G.toasts.length) || G.bigText, was = M21J.hubgoal;
      if (busy && was) { M21J.hubgoal = false; inc('plaqueHide'); }
      try { return _dh.apply(this, arguments); } finally { M21J.hubgoal = was; }
    }; copy(_dh, drawHubHUD);
    M9.on('tick', () => {
      try {
        if (!RUN.hub || !LEVEL || !LEVEL.signs) return;
        for (const sg of LEVEL.signs) {
          if (G.bigText && !sg.shown && !sg._m21oHold) { sg.shown = true; sg._m30h = 1; inc('signWait'); }
          else if (!G.bigText && sg._m30h) { sg._m30h = 0; sg.shown = false; }
        }
      } catch (e) { fail('hubtext', e); }
    });
    return true;
  }, 300, 100);
  // ---------- 4) pacing between stages ----------
  if (M.k.key || M.k.pick) poll(() => {
    if (!(window.M9 && M9.on) || typeof pickInput !== 'function') return false;
    if (M.k.key) M9.on('tick', dt => {
      try {
        if (G.state !== 'play' || !G.pickups) return;
        for (const k of G.pickups) {
          if (k.type !== 'key' || k.taken || k.drop) continue;
          k._m30t = (k._m30t || 0) + dt; if (k._m30t < 2.5) continue;
          const dx = P.x - k.x, dy = P.y - k.y, d = Math.hypot(dx, dy); if (d > 9 || d < 0.3) continue;
          if (typeof losTo === 'function' && !losTo(k.x, k.y, P.x, P.y)) continue;
          const st = Math.min(d, (3 + k._m30t) * dt), nx = k.x + dx / d * st, ny = k.y + dy / d * st;
          if (typeof SOLID !== 'undefined' && SOLID[Math.floor(ny) * MW + Math.floor(nx)]) continue;
          k.x = nx; k.y = ny; k.z = floorAt(nx, ny); if (!k._m30g) { k._m30g = 1; inc('keyGlide'); }
        }
      } catch (e) { fail('key', e); }
    });
    if (M.k.pick) {
      const _pi = pickInput;
      pickInput = function (rdt) {
        try { if (RUN.picked && RUN.picked.t > 0.3 && RUN.picked.t < 0.9 && (KP.Enter || KP.Space || KP.PadOK || MBP[0])) { RUN.picked.t = 0.9; inc('pickSkip'); } } catch (e) { fail('pick', e); }
        return _pi.apply(this, arguments);
      }; copy(_pi, pickInput);
    }
    return true;
  }, 300, 100);
  // ---------- 5) boss-aware quality governor (weak machines) ----------
  if (M.k.gov) poll(() => {
    if (!window.M20L || !M20L.gov || typeof M20L.apply !== 'function') return false;
    const GVS = M.gov = { hold: -1, nearT: -1e9, lastDrop: 0, ivs: new Float32Array(24), n: 0, last: 0 };
    const loop = t => { if (GVS.last) GVS.ivs[GVS.n++ % 24] = t - GVS.last; GVS.last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const auto = () => { const v = window.OPT && OPT.S && OPT.S.m20lqual; return !v || v === 'auto'; };
    const bigNear = () => {
      const near = e => e && e.alive && e.awake && Math.hypot(e.x - P.x, e.y - P.y) < 16;
      if (near(G.boss)) return true;
      if (window.M20 && M20.FL && near(M20.FL.boss)) return true;
      for (const e of G.enemies) if (e.alive && e.awake && (e.maxhp >= 600 || (e.d && e.d.boss)) && Math.hypot(e.x - P.x, e.y - P.y) < 12) return true;
      return false;
    };
    setInterval(() => {
      try {
        const now = performance.now();
        if (G.state !== 'play' || G.paused || document.hidden || !auto()) { GVS.hold = -1; return; }
        if (bigNear()) GVS.nearT = now;
        if (now - GVS.nearT > 4000) { if (GVS.hold >= 0) inc('govRelease'); GVS.hold = -1; return; }
        if (GVS.hold < 0) { GVS.hold = M20L.level | 0; inc('govFight'); }
        if ((M20L.level | 0) < GVS.hold) { M20L.level = GVS.hold; M20L.apply(); inc('govHold'); }
        const k = Math.min(GVS.n, 24); if (k < 20) return;
        let sum = 0, hard = 0; for (let i = 0; i < k; i++) { const v = GVS.ivs[i]; sum += v; if (v > 34) hard++; }
        if (sum / k > 26 && hard >= 5 && (M20L.level | 0) < 3 && now - GVS.lastDrop > 700) {
          M20L.level = (M20L.level | 0) + 1; M20L.apply(); GVS.hold = M20L.level; GVS.lastDrop = now; GVS.n = 0; inc('govDrop');
        }
      } catch (e) { fail('gov', e); }
    }, 100);
    return true;
  }, 300, 100);
})();
