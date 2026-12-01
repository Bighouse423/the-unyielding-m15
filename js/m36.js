// ===== m36 (t353u "make them. do it all. get it to a 9+", t354u Seraph's Scourge icon) =====
// Master kill: ?m36=0
// AUDIO (samples: js/m36sfx.js, ElevenLabs flow vfgDEgM7Z3V89POov5m6, sources reports/m36/audio_src). Music files untouched.
//   ?m36audio=0  -> all m36 sounds off (every sub-switch below)
//   ?m36stings=0 -> no boss stings (wake / phase / death) and the old synth mini-boss sting
//   ?m36hits=0   -> no per-material hit layers / extra per-family death cries
//   ?m36steps=0  -> old single footstep (not floor-matched)
//   ?m36mix=0    -> no output limiter (the m36 mix guard that stops clipping when stings + combat stack)
// PICK SCREEN (t355u, approved)
//   ?m36keep=0   -> no KEEP MY SETUP option. It only appears when every card on a pick screen would replace a weapon you hold
//                   (m29's SWAP/KEEP then only went back to the cards = forced swap). Skipping takes nothing, costs nothing, the run goes on.
// CONTROLLER
//   ?m36pad=0    -> one rumble for every sword and one for every whip (m36: each weapon has its own feel; strength still = PAD VIBRATION setting)
// ONBOARDING
//   ?m36unlocktxt=0 -> locked altar items say 'SEALED - BRANNOCH II' again (m36: the plain requirement, 'SEALED - REACH STAGE 6', t340u)
// PACING / BUG
//   ?m36colo=0   -> old behaviour: a parry-stagger during the Ossuary Colossus' half-health COLLAPSE skipped its reform and left it
//                   intangible for good (unkillable = the 'stage 3 colossus stall'). m36 lets the collapse finish; nothing else changes.
// ICON
//   ?m36scourgeicon=0 -> Seraph's Scourge keeps the gold-tinted censer icon (t354u: it looked the same as the Censer Flail)
// Does not touch bosses, vials, difficulty, hand poses or weapon pixels. Saves untouched.
(function () {
  const Q = location.search;
  const off = /[?&]m36=0(&|$)/.test(Q);
  const k = (n, def) => { const m = new RegExp('[?&]m36' + n + '=([01])(&|$)').exec(Q); return off ? false : (m ? m[1] === '1' : def); };
  const au = k('audio', true);
  const M = window.M36 = { on: !off, k: { audio: au, stings: au && k('stings', true), hits: au && k('hits', true), steps: au && k('steps', true), mix: au && k('mix', true), scourgeicon: k('scourgeicon', true), keep: k('keep', true), pad: k('pad', true), unlocktxt: k('unlocktxt', true), colo: k('colo', true) },
    n: { wake: 0, phase: 0, death: 0, mini: 0, hit: 0, death2: 0, step: 0, stepSurf: {} }, loaded: 0, err: [] };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  if (off) return;
  M.fail = fail;

  // ================= AUDIO =================
  if (au && typeof SFX !== 'undefined') (function () {
    const P_ = 'm36_';
    const has = n => !!(SFX.ctx && SFX.buf[P_ + n]);
    const play = (n, vol = 1) => { try { if (!SFX.ctx || SFX.muted || !has(n)) return false; SFX.pv = 1; SFX.playBuf(P_ + n, vol); return true; } catch (e) { fail('play ' + n, e); return false; } };
    const pick = (base, last) => { const L = []; for (let i = 1; i <= 6; i++) if (has(base + '_' + i)) L.push(base + '_' + i); if (!L.length) return null; let c = L[(Math.random() * L.length) | 0]; if (L.length > 1 && c === last) c = L[(L.indexOf(c) + 1) % L.length]; return c; };
    // per-file levels (the mix pass): stings sit just under the boss roars they layer on; hits under the generic hit; steps match the old step
    function meta(name) {
      if (/^sting_/.test(name)) return { fixed: 1, duck: 0.3, max: 1, vol: /^sting_wake/.test(name) ? 0.8 : /^sting_phase/.test(name) ? 0.78 : /^sting_death/.test(name) ? 0.85 : 0.75 };
      if (/^hit_/.test(name)) return { max: 3, vol: 0.5 };
      if (/^death2_/.test(name)) return { max: 3, vol: 1 };
      if (/^step_/.test(name)) return { max: 2, vol: 0.62 };
      return { vol: 1 };
    }
    function decodeAll() {
      const D = window.M36SFX; if (!D || !SFX.ctx || M._dec) return !!M._dec; M._dec = 1;
      for (const [name, uri] of Object.entries(D)) {
        try {
          const b64 = uri.slice(uri.indexOf(',') + 1), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          const m = meta(name); SFX.sfxMeta[P_ + name] = { fixed: !!m.fixed, duck: m.duck || 0, max: m.max || 0, loop: false }; SFX.fileVol[P_ + name] = m.vol;
          SFX.ctx.decodeAudioData(u.buffer, b => { SFX.buf[P_ + name] = b; M.loaded++; }, e => fail('decode ' + name, e));
        } catch (e) { fail('dec ' + name, e); }
      }
      return true;
    }
    // lazy-load the sample file once the page is up (it is ~1.3 MB of text; nothing waits on it)
    function inject() { if (window.M36SFX || document.getElementById('m36sfx')) return; const s = document.createElement('script'); s.id = 'm36sfx'; s.src = 'js/m36sfx.js?v=m36'; s.onload = () => { M.sfxReady = 1; }; s.onerror = () => fail('m36sfx', 'load failed'); document.head.appendChild(s); }
    setTimeout(inject, 1200);
    // mix guard: brick-wall limiter after the existing glue compressor. Engages only above -1.5 dBFS, so normal levels are untouched.
    function mixGuard() {
      if (!M.k.mix || M._lim || !SFX.ctx || !SFX.out) return; const c = SFX.ctx;
      try {
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
        SFX.out.disconnect(); SFX.out.connect(comp); comp.connect(lim); lim.connect(c.destination); M._lim = lim;
        const an = c.createAnalyser(); an.fftSize = 2048; lim.connect(an); M._an = an;   // peak meter for the regression (output is not changed)
      } catch (e) { fail('mix', e); }
    }
    M.peak = () => { const an = M._an; if (!an) return null; const a = new Float32Array(an.fftSize); an.getFloatTimeDomainData(a); let p = 0; for (const v of a) p = Math.max(p, Math.abs(v)); return p; };
    setInterval(() => { try { if (SFX.ctx) { decodeAll(); mixGuard(); } } catch (e) { fail('tick', e); } }, 250);

    // ---- boss stings ----
    const WAKE = { vknight: 1, spider: 1, colossus: 1, alphawolf: 1, matriarch: 1, minotaur: 1, witch: 1, hellhound: 1, uknight: 1, lich: 1 };
    const PHASE = { vknight: 'a', uknight: 'a', spider: 'b', alphawolf: 'b', hellhound: 'b', colossus: 'c', matriarch: 'c', minotaur: 'd', witch: 'e', lich: 'e' };
    const DEATH = { lich: 'lich', spider: 'b', alphawolf: 'b', matriarch: 'b', hellhound: 'b', colossus: 'b', minotaur: 'b' };
    const curBoss = () => (typeof G !== 'undefined' && G.boss) || (window.M20 && M20.FL && M20.FL.boss) || null;
    const _ev = SFX.ev;
    let d2 = 0;
    SFX.ev = function (name, vol, hush, hd) {
      if (typeof name === 'string') {
        try {
          if (M.k.stings && name.startsWith('intro_') && WAKE[name.slice(6)]) {
            const key = name.slice(6), b = curBoss(); if (b) b._m36s = key;
            const r = _ev.apply(this, arguments);
            if (play('sting_wake_' + key)) { M.n.wake++; if (b) b._m36w = 1; }
            return r;
          }
          if (M.k.stings && name === 'boss_death') {
            const b = curBoss(), key = (b && b._m36s) || '', dn = 'sting_death_' + (DEATH[key] || 'a');
            const r = _ev.apply(this, arguments);
            if (b && b._m36d) return r; if (b) b._m36d = 1;
            setTimeout(() => { if (play(dn)) M.n.death++; }, 140);
            return r;
          }
          if (M.k.hits && name.startsWith('death_')) {
            const f = name.slice(6);
            if (has('death2_' + f) && (d2++ & 1)) { const r = _ev.call(this, P_ + 'death2_' + f, vol, hush, hd); if (r) { M.n.death2++; return r; } }
          }
        } catch (e) { fail('ev', e); }
      }
      return _ev.apply(this, arguments);
    };
    // phase stings + side-floor boss wake/death (poll; bosses set e.phase2 / lich e.ph themselves, nothing here changes them)
    setInterval(() => {
      try {
        if (!M.k.stings || typeof G === 'undefined' || G.state !== 'play') return;
        const L = new Set(); if (G.boss) L.add(G.boss); if (window.M20 && M20.FL && M20.FL.boss) L.add(M20.FL.boss);
        for (const e of L) {
          if (!e) continue;
          const key = e._m36s || e.type;
          if (e.alive && e.awake && e.phase2 && !e._m36p) { e._m36p = 1; if (play('sting_phase_' + (PHASE[key] || 'a'))) M.n.phase++; }
          if (e.alive && e.awake && key === 'lich' && (e.ph || 0) >= 3 && !e._m36p3) { e._m36p3 = 1; if (play('sting_phase_e', 0.9)) M.n.phase++; }
          if (e._m36al && !e.alive && !e._m36d && e !== G.boss) { e._m36d = 1; if (play('sting_death_b', 0.8)) M.n.death++; }
          e._m36al = e.alive;
        }
      } catch (e) { fail('phase', e); }
    }, 100);
    // mini-boss sting: ElevenLabs takes replace m30's synth one (rotates 3); synth stays as the fallback until the samples decode
    let mi = 0;
    const hookMini = () => {
      if (!window.M30 || typeof M30.sting !== 'function') return false; const _s = M30.sting;
      M30.sting = function (big) { if (M.k.stings) { const n = 'sting_mini_' + (1 + (mi % 3)); if (play(n)) { mi++; M.n.mini++; try { const c = SFX.ctx, t = c.currentTime, mg = SFX.musBus && SFX.musBus.gain; if (mg) { mg.cancelScheduledValues(t); mg.setTargetAtTime(0.4, t, 0.05); mg.setTargetAtTime(1, t + 1.6, 0.5); } } catch (e) { } return; } } return _s.apply(this, arguments); };
      return true;
    };
    if (!hookMini()) { const id = setInterval(() => { if (hookMini()) clearInterval(id); }, 200); }

    // ---- per-material hit layers ----
    const ARM = { gladiator: 1, royalguard: 1, vknight: 1, uknight: 1 };
    const MAT = { flesh: 'flesh', bone: 'bone', ecto: 'ecto', ichor: 'ichor', stone: 'stone', imp: 'flesh' };
    let HCTX = null; const lastL = {};
    if (M.k.hits && typeof damageEnemy === 'function') {
      const _de = damageEnemy;
      damageEnemy = function (e, dmg, o) { const p = HCTX; HCTX = { e, heavy: !!(o && o.heavy) }; try { return _de.apply(this, arguments); } finally { HCTX = p; } };
      for (const x of Object.keys(_de)) damageEnemy[x] = _de[x];
    }
    function hitLayer(name) {
      const h = HCTX; if (!h || !h.e) return; const e = h.e, t = SFX.ctx.currentTime;
      const mat = (ARM[e.type] || SFX.FAM[e.type] === 'armored') ? 'metal' : (MAT[e.d && e.d.mat] || 'flesh');
      if (t - (lastL[mat] || -1) < 0.05) return; lastL[mat] = t;
      const n = pick('hit_' + mat, lastL[mat + '_n']); if (!n) return; lastL[mat + '_n'] = n;
      if (play(n, name === 'heavy' || h.heavy ? 0.72 : 0.5)) M.n.hit++;
    }
    // ---- floor-matched footsteps (player only) ----
    let INP = false;
    if (M.k.steps && typeof updatePlayer === 'function') {
      const _up = updatePlayer;
      updatePlayer = function () { INP = true; try { return _up.apply(this, arguments); } finally { INP = false; } };
      for (const x of Object.keys(_up)) updatePlayer[x] = _up[x];
    }
    let rev = null, revN = 0;
    const surfOfName = s => /wood|plank|board|pew/i.test(s) ? 'wood' : /carpet|rug|runner/i.test(s) ? 'carpet' : /blood|water|wet|puddle|bog|swamp/i.test(s) ? 'wet' : /grass|dirt|earth|soil|mud|moss/i.test(s) ? 'dirt' : /oss|bone|skull/i.test(s) ? 'bone' : /grate|metal|iron|steel/i.test(s) ? 'metal' : 'stone';
    const surfCache = new Map();
    function surfAt(x, y) {
      try {
        if (typeof FT === 'undefined' || !FT || typeof MW === 'undefined') return 'stone';
        const ci = (y | 0) * MW + (x | 0);
        const T = (typeof M34V !== 'undefined' && M34V.f && M34V.f[ci]) || (FLOORTEX && FLOORTEX[FT[ci]]); if (!T) return 'stone';
        if (surfCache.has(T)) return surfCache.get(T);
        const tx = (typeof Engine !== 'undefined' && Engine.tex) || {}; const keys = Object.keys(tx);
        if (!rev || revN !== keys.length) { rev = new Map(); for (const kk of keys) rev.set(tx[kk], kk); revN = keys.length; }
        const nameOf = t => { let s0 = t, n0 = 0, nm0 = rev.get(t); while (!nm0 && s0 && n0 < 6) { const nx = s0.m21src || s0.src; if (!nx) break; s0 = nx; nm0 = rev.get(s0); n0++; } return nm0 || ''; };
        let nm = nameOf(T);
        if (!nm) { const base = FLOORTEX && FLOORTEX[FT[ci]]; if (base && base !== T) nm = nameOf(base); }   // m34 trimmed copy -> its source floor
        if (!nm && T.d) {   // m14d weathered variant (no source link): the named floor whose luminance pattern matches best
          const lum = (t, i) => { const v = t.d[i]; return (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255); }; let best = -2;
          for (const c of FLOORTEX) { if (!c || c === T || !c.d || c.w !== T.w || c.h !== T.h) continue; const cn = nameOf(c); if (!cn) continue;
            let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0, n = 0; for (let i = 0; i < T.d.length; i += 7) { const a = lum(T, i), b2 = lum(c, i); sa += a; sb += b2; sab += a * b2; saa += a * a; sbb += b2 * b2; n++; }
            const cv = (sab - sa * sb / n) / Math.sqrt(Math.max(1e-9, (saa - sa * sa / n) * (sbb - sb * sb / n))); if (cv > best) { best = cv; nm = cn; } }
        }
        const s = surfOfName(nm); surfCache.set(T, s); return s;
      } catch (e) { return 'stone'; }
    }
    M.surfAt = surfAt;
    let lastStep = null;
    const _play = SFX.play;
    SFX.play = function (name, vol) {
      if (name === 'step' && INP && M.k.steps && this.ctx && !this.muted && !this.cap && typeof P !== 'undefined') {
        try {
          const s = surfAt(P.x, P.y), n = pick('step_' + s, lastStep) || pick('step_stone', lastStep);
          if (n) { const t = this.ctx.currentTime; if (t - (this.last.step || -1) < 0.028) return; this.last.step = t; lastStep = n; play(n, vol == null ? 1 : vol); M.n.step++; M.n.stepSurf[s] = (M.n.stepSurf[s] || 0) + 1; return; }
        } catch (e) { fail('step', e); }
      }
      const r = _play.apply(this, arguments);
      if ((name === 'hit' || name === 'heavy') && M.k.hits && HCTX && this.ctx && !this.muted) { try { hitLayer(name); } catch (e) { fail('hit', e); } }
      return r;
    };
  })();
  // ================= SERAPH'S SCOURGE ICON (t354u) =================
  // Own 69x74 pixel icon (same size as the Censer Flail's): winged gold grip, halo, three chain lashes with star weights.
  // Replaces only ic_m20nettrident (Engine.imgs for HUD / altar / Armory / loadout / pick cards / Codex, Engine.tex for world sprites).
  if (M.k.scourgeicon) (function () {
    const SRC = 'data:image/png;base64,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';
    const img = new Image(); let ready = false; img.onload = () => { ready = true; }; img.src = SRC;
    let cvs = null, texd = null;
    function apply() {
      if (!ready || typeof Engine === 'undefined' || !Engine.imgs) return false;
      if (window.M27 && M27.k && M27.k.scourge && !M27.sHooked) return false;   // let m27 install its version first, then replace it
      if (!cvs) { cvs = document.createElement('canvas'); cvs.width = img.width; cvs.height = img.height; const x = cvs.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, cvs.width, cvs.height); texd = { w: cvs.width, h: cvs.height, d: new Uint32Array(d.data.buffer) }; cvs.m36 = 1; }
      const E = Engine.imgs; if (E.ic_m20nettrident !== cvs) { M.scIconOld = E.ic_m20nettrident; E.ic_m20nettrident = cvs; if (Engine.tex) Engine.tex.ic_m20nettrident = texd; M.n.scicon = (M.n.scicon || 0) + 1; }
      return false;   // keep re-asserting (cheap identity check) in case a later module rebuilds the icon
    }
    setInterval(() => { try { apply(); } catch (e) { fail('scicon', e); } }, 250);
    M.scIcon = () => cvs;
  })();
  // ================= KEEP MY SETUP on all-swap pick screens (t355u) =================
  // Floor caches (m29) and floor weapons (m28) already have KEEP = walk away. The stage-clear / boss-reward pick did not:
  // when every card would replace a weapon, m29's KEEP only returned to the cards. Now a KEEP MY SETUP bar sits under
  // the cards. Keys: DOWN / S / 4 / ESC / BACKSPACE; pad: d-pad down then A, or B; mouse: click. Nothing is taken or spent.
  if (M.k.keep) (function () {
    M.keepN = { shown: 0, kept: 0, checks: 0 };
    const KEEPU = { id: 'm36keep', kind: 'KEEP', name: 'KEEP MY SETUP', desc: '', r: 'common', icon: null, take() { } };
    const swaps = u => { try { if (!u || u.kind !== 'WEAPON') return false; return !!(window.M29 && M29.probe && M29.probe(u)); } catch (e) { fail('kprobe', e); return false; } };
    function evalKeep() {
      M.keepN.checks++;
      const C = RUN.choices || [];
      RUN.m36keep = !!(G.state === 'pick' && C.length && window.M29 && M29.k && M29.k.swap && C.every(swaps));
      RUN.m36ksel = false; RUN.m36kbox = null; if (RUN.m36keep) M.keepN.shown++;
    }
    M.evalKeep = evalKeep;
    const active = () => !!(RUN && RUN.m36keep && G.state === 'pick' && !RUN.picked && !(window.M29 && M29.q));
    function doKeep() {
      if (!active()) return;
      RUN.m36ksel = true; RUN.picked = { u: KEEPU, t: 0, i: -1 }; M.keepN.kept++;
      try { SFX.play('pickup', 0.6); } catch (e) { }
      try { G.bigText = { img: null, t1: 'SETUP KEPT', t2: 'Your weapons stay as they are.', t: 0, dur: 1.6 }; } catch (e) { }
    }
    M.doKeep = doKeep;
    let prevSel = 0;
    const setK = on => { if (on === RUN.m36ksel) return; RUN.m36ksel = on; if (on) { prevSel = RUN.sel; RUN.sel = -1; } else RUN.sel = Math.max(0, Math.min((RUN.choices || []).length - 1, prevSel)); try { SFX.play('swing', 0.25); } catch (e) { } };
    function hook() {
      if (typeof startPick !== 'function' || typeof pickInput !== 'function' || typeof drawPick !== 'function' || !window.M29 || (M29.k && M29.k.swap && !M29.decide)) return false;
      const _sp = startPick; startPick = function () { const r = _sp.apply(this, arguments); try { evalKeep(); } catch (e) { fail('keep-sp', e); } return r; }; for (const x of Object.keys(_sp)) startPick[x] = _sp[x];
      if (window.GAME && GAME.rogue && GAME.rogue.startPick === _sp) GAME.rogue.startPick = startPick;
      const _pi = pickInput; pickInput = function (rdt) {
        try {
          if (active() && RUN.pickT >= 0.6) {
            if (KP.Escape || KP.Backspace || KP.PadBack || KP.Digit4) { for (const k of ['Escape', 'Backspace', 'PadBack', 'Digit4']) delete KP[k]; doKeep(); return; }
            if (KP.ArrowDown || KP.KeyS) { delete KP.ArrowDown; delete KP.KeyS; setK(true); }
            if (RUN.m36ksel) {
              if (KP.ArrowUp || KP.KeyW || KP.ArrowLeft || KP.KeyA || KP.ArrowRight || KP.KeyD) { for (const k of ['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD']) delete KP[k]; setK(false); return; }
              if (KP.Enter || KP.Space || KP.PadOK) { for (const k of ['Enter', 'Space', 'PadOK']) delete KP[k]; doKeep(); return; }
            }
            if (typeof MBP !== 'undefined' && MBP[0] && M._khover) { MBP[0] = false; doKeep(); return; }
          }
        } catch (e) { fail('keep-in', e); }
        return _pi.apply(this, arguments);
      }; for (const x of Object.keys(_pi)) pickInput[x] = _pi[x];
      const _dp = drawPick; drawPick = function (ctx) {
        const r = _dp.apply(this, arguments);
        try {
          if (RUN && RUN.m36keep && (active() || (RUN.picked && RUN.picked.i === -1)) && RUN.pickT > 0.6 && ctx) {
            const pk = RUN.picked, sel = !!RUN.m36ksel || M._khover, pad = G.inputMode === 'pad';
            const bh = 12, y = 255;
            ctx.save(); if (pk) ctx.globalAlpha = Math.max(0, 1 - pk.t * 2.2);
            // repaint the bottom hint row as: card controls (left) + KEEP MY SETUP bar (right)
            ctx.fillStyle = 'rgb(16,4,22)'; ctx.fillRect(0, y - 1, W, H - y + 1);
            if (!pk) { if (pad) promptRow(ctx, ['{DPAD}', ' choose  ', '{cross}', ' take'], 112, y + 5, '#e8e0f0', 'center'); else text(ctx, 'A/D choose   ENTER / 1-3 take', 112, y + 2, '#e8e0f0', 'center'); }
            const lbl = 'KEEP MY SETUP - SKIP', bw = 196, x = 236; RUN.m36kbox = [x, y, bw, bh];
            if (sel) { ctx.fillStyle = 'rgba(240,192,64,' + (0.35 + 0.15 * Math.sin(G.t * 6)).toFixed(3) + ')'; ctx.fillRect(x - 3, y - 3, bw + 6, bh + 6); }
            ctx.fillStyle = sel ? '#f0c040' : '#8a6aa0'; ctx.fillRect(x - 1, y - 1, bw + 2, bh + 2);
            ctx.fillStyle = sel ? '#4a2068' : '#1a0a22'; ctx.fillRect(x, y, bw, bh);
            if (pad) promptRow(ctx, ['{circle}', ' ' + lbl], x + bw / 2, y + 5, sel ? '#ffffff' : '#ffe080', 'center');
            else text(ctx, (sel ? 'ENTER  ' : '4 / ESC  ') + lbl, x + bw / 2, y + 2, sel ? '#ffffff' : '#ffe080', 'center');
            ctx.restore();
          }
        } catch (e) { fail('keep-draw', e); }
        return r;
      }; for (const x of Object.keys(_dp)) drawPick[x] = _dp[x];
      addEventListener('mousemove', e => { try { M._khover = false; if (!active() || !RUN.m36kbox) return; const r = screen.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, b = RUN.m36kbox; M._khover = x >= b[0] && x <= b[0] + b[2] && y >= b[1] - 2 && y <= b[1] + b[3] + 2; } catch (er) { } });
      M.keepHooked = 1; return true;
    }
    if (!hook()) { const id = setInterval(() => { try { if (hook()) clearInterval(id); } catch (e) { fail('keep-hook', e); clearInterval(id); } }, 150); }
  })();
  // ================= PER-WEAPON VIBRATION =================
  // Only reshapes the weapon rumbles (strike 'sword'/'swordHeavy', lash 'whip'); same overall budget, PADCFG.vib still scales all of it.
  if (M.k.pad) (function () {
    const SW = {
      light: [[0.08, 0.7, 38, 0]],                                   // rapier, trident
      blade: null,                                                   // longswords keep the original
      storm: [[0.18, 0.5, 45, 0], [0.04, 0.65, 25, 55], [0.04, 0.45, 22, 95]],   // crackle
      heavy: [[0.62, 0.38, 95, 0]],                                  // greatsword, axe, skull blade
      hammer: [[0.95, 0.3, 115, 0], [0.32, 0.1, 90, 125]],           // forge hammer, maul, spade: thud + after-ring
      void: [[0.32, 0.32, 70, 0], [0.62, 0.2, 60, 85]],              // void reaver / halberd: pulse
      halberd: [[0.45, 0.42, 75, 0], [0.1, 0.5, 30, 90]],
    };
    const WH = {
      base: null,
      fire: [[0.08, 0.8, 35, 0], [0.32, 0.42, 75, 45]],              // whoosh-crack
      chain: [[0.14, 0.9, 30, 0], [0.58, 0.3, 40, 40], [0.28, 0.12, 30, 90]],    // rattle
      blood: [[0.05, 0.8, 35, 0], [0.55, 0.22, 65, 50]],             // wet snap
      censer: [[0.5, 0.48, 40, 0], [0.82, 0.3, 95, 60]],             // heavy pot swing
      scourge: [[0.1, 1, 28, 0], [0.7, 0.5, 55, 45], [0.18, 0.8, 38, 120]],      // bright triple crack
    };
    const swKind = () => { const m = P.mods || {}, s = (P.wpn && P.wpn.sword) || 'base';
      if (m.m20forge || m.m20maul || m.m20spade) return 'hammer'; if (m.m20halberd) return 'halberd'; if (m.m20trident) return 'light';
      if (/void/.test(s)) return 'void'; if (s === 'rapier') return 'light'; if (s === 'storm') return 'storm'; if (/great|axe|skull/.test(s)) return 'heavy'; return 'blade'; };
    const whKind = () => { const m = P.mods || {}, w = (P.wpn && P.wpn.whip) || 'base';
      if (m.m20net && w === 'chain') return 'scourge'; if (m.m20censer) return 'censer'; return WH[w] !== undefined ? w : 'base'; };
    M.padKind = () => ({ sword: swKind(), whip: whKind() });
    M.n.rum = {};
    function hook() {
      if (typeof rumbleFx !== 'function' || typeof RUMBLE === 'undefined') return false;
      const _r = rumbleFx;
      rumbleFx = function (name, scale) {
        try {
          if (typeof P !== 'undefined' && P && P.wpn && (name === 'sword' || name === 'swordHeavy' || name === 'whip')) {
            let seq = null, kk;
            if (name === 'whip') { kk = 'wh_' + whKind(); seq = WH[whKind()]; }
            else { kk = 'sw_' + swKind(); seq = SW[swKind()]; if (seq && name === 'swordHeavy') seq = seq.map(([a, b, ms, d]) => [Math.min(1, a * 1.25), b, ms * 1.3 | 0, d]).concat([[0.3, 0.2, 70, 110 + (seq[seq.length - 1][3] || 0)]]); }
            M.n.rum[kk] = (M.n.rum[kk] || 0) + 1;
            if (seq) { const sc = scale == null ? 1 : scale; for (const [s_, w_, ms, d] of seq) { if (d) setTimeout(() => rumble(s_ * sc, w_ * sc, ms, true), d); else rumble(s_ * sc, w_ * sc, ms, true); } return; }
          }
        } catch (e) { fail('rum', e); }
        return _r.apply(this, arguments);
      };
      for (const x of Object.keys(_r)) rumbleFx[x] = _r[x];
      return true;
    }
    if (!hook()) { const id = setInterval(() => { if (hook()) clearInterval(id); }, 200); }
  })();
  // ================= PLAIN UNLOCK TEXT (t340u 'what does brannoch 1 2 and 3 mean') =================
  if (M.k.unlocktxt) (function () {
    const SHORT = {
      wick: ['TALK TO WICK', 'FINISH 5 RUNS', 'WIN A RUN'], auberon: ['FALL ONCE', 'REACH STAGE 6', 'REACH STAGE 8'],
      brannoch: ['REACH STAGE 3', 'REACH STAGE 6', 'REACH STAGE 8', 'WIN A RUN'], cecily: ['BEAT STAGE 5 BOSS', 'WIN A RUN', 'WIN 3 RUNS'],
      isolde: ['BEAT STAGE 7 BOSS', 'WIN A RUN'], ozmeth: ['BEAT STAGE 8 BOSS', 'REACH STAGE 9'], ansel: ['FIND 3 SECRETS', 'FIND 8 SECRETS', 'REACH STAGE 8'],
    };
    M.SHORT = SHORT; M.n.utxt = 0;
    function hook() {
      if (typeof G === 'undefined' || G.state !== 'title' || typeof altarState !== 'function') return false;
      const _as = altarState;
      altarState = function (it) {
        const st = _as.apply(this, arguments);
        try { if (st && st.sealed && Array.isArray(st.sealed)) { const [npc, r] = st.sealed, L = SHORT[npc], t = L && L[(r | 0) - 1]; if (t) { M.n.utxt++; return Object.assign({}, st, { label: 'SEALED - ' + t, m36old: st.label }); } } } catch (e) { fail('utxt', e); }
        return st;
      };
      for (const x of Object.keys(_as)) altarState[x] = _as[x];
      M.utxtHooked = 1; return true;
    }
    const id = setInterval(() => { try { if (hook()) clearInterval(id); } catch (e) { fail('utxt-hook', e); clearInterval(id); } }, 200);
  })();
  // ================= COLOSSUS COLLAPSE LATCH FIX =================
  // golem.js: phase 2 sets intangible=true + state 'collapse'; only the collapse case clears it (reform at 1.4 s). The stagger branch
  // (line 65) runs first and returns, so a stagger landing mid-collapse (game.js:308 parry of a still-flying skull / ring) ended in
  // 'chase' with intangible still true and reformed false -> damageEnemy ignores it forever. Guard: the collapse cannot be interrupted.
  if (M.k.colo) (function () {
    M.n.colo = 0;
    const guard = e => {
      if (e && e.type === 'colossus' && e.alive && e.phase2 && e.intangible && !e.reformed && e.state !== 'collapse') {
        e.stagger = 0; e.stunned = false; e.state = 'collapse'; e.atk = null; M.n.colo++;
      }
    };
    function hook() {
      if (typeof updateGolem !== 'function') return false;   // game.js:876 dispatches the colossus straight to updateGolem
      const _ug = updateGolem;
      updateGolem = function (e, dt) { try { guard(e); } catch (er) { fail('colo', er); } const r = _ug.apply(this, arguments); try { guard(e); } catch (er) { } return r; };
      for (const x of Object.keys(_ug)) updateGolem[x] = _ug[x];
      return true;
    }
    if (!hook()) { const id = setInterval(() => { if (hook()) clearInterval(id); }, 200); }
  })();
})();
