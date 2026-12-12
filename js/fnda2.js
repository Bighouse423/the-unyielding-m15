'use strict';
// ===== fndA2: audio pass (owner pt697u, round 2). Master ?fndA2=0 = fndW1 exactly (nothing below runs, the new sounds stay unused).
//   ?fndA2amb=0   STAGE AMBIENCE: each stage gets its own quiet background bed (ruined nave wind and drips, the catacomb stacks,
//                 ossuary drips, courtyard night, belfry wind, empty arena, necropolis fog, forge kennels, cathedral storm, the throne drone).
//                 It sits on the SFX bus well under the music, dips further while a boss is awake, fades between stages, and is decoded
//                 only when its stage starts (behind the stage fade). The Abyss keeps its own bed; hub, title and results stay silent.
//   ?fndA2var=0   REPEATS: footsteps rotate between the original step and two new takes (never the same take twice in a row) with a
//                 wider pitch/volume spread; sword hits rotate between the original hit and two new takes. Swings and heavy hits keep
//                 the existing m21k spread (the generated alternates did not match the approved sounds closely enough).
//   ?fndA2boss=0  BOSS CUES: the intro stings were already in (intro_*); each boss now also gets its own phase-change sting when it
//                 drops to half health (the Lich keeps his own phase sounds) and a short low warning cue as it winds up one of its
//                 big attacks (throttled). Timings, damage and patterns are untouched - sound only.
// New sounds: ElevenLabs Sound Effects v3 (js/fnda2_amb.js, js/fnda2_cue.js). The 181 existing buffers and the music are unchanged.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndA2');
  const K = { amb: !off && !z('fndA2amb'), vari: !off && !z('fndA2var'), boss: !off && !z('fndA2boss') };
  const M = window.FNDA2 = { on: !off, k: K, n: {}, err: [], v: 'fndA2a', amb: null, cues: 0 };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 3000) setTimeout(go, 200); }; setTimeout(go, d0 || 300); };
  const rnd = () => (typeof ARND === 'function' ? ARND() : Math.random());
  const D = () => window.FNDA2_SND || {};
  const bytes = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const decode = (c, k) => new Promise((ok, no) => { const b = D()[k]; if (!b) return no(new Error('no ' + k)); try { c.decodeAudioData(bytes(b), ok, no); } catch (e) { no(e); } });

  // ---------- cues + alternate takes -> SFX.buf (so they share playBuf's voice limits, buses and volume settings) ----------
  const ALT = { step: ['a2_step_b_a', 'a2_step_b_b'], hit: ['a2_hit_b_a', 'a2_hit_b_b'] };
  const BIG = { plunge: 1, wave: 1, spikes: 1, sweep: 1, slam: 1, drop: 1, brood: 1, raise: 1, nova: 1, storm: 1, spears: 1, reap: 1, blades: 1, lunge: 1, mist: 1, drain: 1, venom: 1, charge: 1, gore: 1, stomp: 1, pounce: 1, rend: 1, swoop: 1, rubble: 1, toll: 1, breath: 1, erupt: 1 };
  function loadCues(S) {
    const want = [];
    for (const k of Object.keys(D())) {
      if (k.startsWith('amb')) continue;
      const isAlt = k.startsWith('step_') || k.startsWith('hit_');
      if (isAlt ? !K.vari : !K.boss) continue;
      want.push(k);
    }
    let i = 0;
    const next = () => {
      if (i >= want.length) return; const k = want[i++], name = 'a2_' + k;
      decode(S.ctx, k).then(b => {
        S.buf[name] = b;
        if (k.startsWith('ph_')) { S.fileVol[name] = 0.8; S.sfxMeta[name] = { fixed: true, duck: 0.72, max: 1, loop: false }; }
        else if (k.startsWith('tell_')) { S.fileVol[name] = 0.5; S.sfxMeta[name] = { fixed: false, duck: 0, max: 1, loop: false }; }
        else { const o = k.startsWith('step_') ? 'step' : 'hit'; S.fileVol[name] = S.fileVol[o] ?? 1; S.sfxMeta[name] = Object.assign({}, S.sfxMeta[o] || {}); }
        M.cues++;
      }).catch(e => fail('cue ' + k, e)).finally(() => setTimeout(next, 40));
    };
    next();
  }
  function hookPlay(S) {
    const _pb = S.playBuf; if (!_pb || _pb._a2) return;
    const last = {};
    S.playBuf = function (name, vol) {
      try {
        if (K.vari && ALT[name] && !this.cap) {
          const pool = [name].concat(ALT[name].filter(n => this.buf[n]));
          if (pool.length > 1) {
            let pick = pool[(rnd() * pool.length) | 0]; if (pick === last[name]) pick = pool[(pool.indexOf(pick) + 1 + ((rnd() * (pool.length - 1)) | 0)) % pool.length];
            last[name] = pick;
            if (name === 'step') { this.pv = 0.9 + rnd() * 0.2; vol *= 0.85 + rnd() * 0.3; }
            else if (pick !== name) this.pv = 0.9 + rnd() * 0.2;
            if (pick !== name) { cnt('alt'); return _pb.call(this, pick, vol); }
          } else if (name === 'step') { this.pv = 0.9 + rnd() * 0.2; }
        }
      } catch (e) { fail('pb', e); }
      return _pb.call(this, name, vol);
    };
    for (const x of Object.keys(_pb)) try { S.playBuf[x] = _pb[x]; } catch (e) { }
    S.playBuf._a2 = 1;
  }

  // ---------- stage ambience ----------
  const AMB = { castle: 'amb01', crypt: 'amb02', ossuary: 'amb03', courtyard: 'amb04', belfry: 'amb05', arena: 'amb06', necropolis: 'amb07', kennels: 'amb08', cathedral: 'amb09', throne: 'amb10' };
  const LVL = 0.16, BOSSDIP = 0.45;
  const loops = {}, busy = {};
  // seamless loop: drop the mp3 edges, then fold the last 0.4 s over the first 0.4 s (equal-power) into one buffer
  function bake(c, b) {
    const sr = b.sampleRate, x = b.getChannelData(0), e = Math.floor(sr * 0.05), L = Math.floor(sr * 0.4), N = x.length - 2 * e - L;
    if (N < sr) return b;
    const o = c.createBuffer(1, N, sr), y = o.getChannelData(0);
    for (let i = 0; i < N; i++) y[i] = x[e + i];
    for (let i = 0; i < L; i++) { const t = i / L; y[i] = x[e + i] * Math.sin(t * Math.PI / 2) + x[e + N + i] * Math.cos(t * Math.PI / 2); }
    return o;
  }
  function getLoop(S, k) {
    if (loops[k] || busy[k]) return loops[k] || null;
    busy[k] = 1; decode(S.ctx, k).then(b => { loops[k] = bake(S.ctx, b); cnt('ambLoad'); }).catch(e => fail('amb ' + k, e)).finally(() => { busy[k] = 0; });
    return null;
  }
  let cur = null;   // { k, s, g }
  function stopAmb(S, t) { if (!cur) return; const a = cur; cur = null; try { a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, 0.6); setTimeout(() => { try { a.s.stop(); } catch (e) { } }, 4000); } catch (e) { fail('stop', e); } }
  function ambTick(S) {
    const c = S.ctx; if (!c || typeof G === 'undefined') return;
    const t = c.currentTime, key = S.stageKey, k = AMB[key];
    const inRun = typeof RUN !== 'undefined' && RUN.on && !RUN.hub;
    const want = K.amb && k && inRun && (G.state === 'play' || G.state === 'pick' || G.state === 'dead') && !S.muted && !G.paused;
    if (k && inRun) getLoop(S, k);   // decode as soon as the stage key is known (stage start, behind the fade)
    if (!want) { if (cur) stopAmb(S, t); M.amb = null; return; }
    if (cur && cur.k !== k) stopAmb(S, t);
    if (!cur) {
      const b = loops[k]; if (!b) return;
      const s = c.createBufferSource(); s.buffer = b; s.loop = true;
      const g = c.createGain(); g.gain.value = 0.0001; s.connect(g); g.connect(S.sfxBus || S.master);
      s.start(t, rnd() * Math.max(0, b.duration - 1)); cur = { k, s, g, lvl: 0 }; cnt('ambStart');
    }
    const boss = G.boss && G.boss.alive !== false && G.boss.awake && !G.boss.dead;
    const lvl = LVL * (boss ? BOSSDIP : 1);
    if (Math.abs(lvl - cur.lvl) > 1e-4) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setTargetAtTime(lvl, t, boss ? 0.8 : 1.6); cur.lvl = lvl; }
    M.amb = { k, lvl: +lvl.toFixed(3) };
  }

  // ---------- boss phase + big-attack cues ----------
  let tellT = 0;
  function bossTick(S) {
    if (!K.boss || typeof G === 'undefined' || G.state !== 'play') return;
    const e = G.boss; if (!e || !e.alive || !e.awake || !e.d || !e.d.boss) return;
    const ty = e.type;
    if (e.phase2 && !e._a2ph) { e._a2ph = 1; if (S.buf['a2_ph_' + ty] && S.ev('a2_ph_' + ty, 1)) cnt('phase'); }
    if (e.state === 'windup' && e.atk && BIG[e.atk]) {
      const id = e.atk + ':' + (e.lockA || 0).toFixed(3);
      const now = S.ctx.currentTime;
      if (e._a2w !== id && now - tellT > 2.5) { e._a2w = id; tellT = now; if (S.buf['a2_tell_' + ty] && S.ev('a2_tell_' + ty, 1)) cnt('tell'); }
    } else if (e.state !== 'windup') e._a2w = null;
  }

  poll(() => {
    if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.buf) return false;
    const S = SFX;
    hookPlay(S); loadCues(S);
    setInterval(() => { try { ambTick(S); } catch (e) { fail('amb', e); } try { bossTick(S); } catch (e) { fail('boss', e); } }, 100);
    M.hooked = 1; return true;
  });
})();
