// fndS50a - HUB NPC GREETING VOICES (owner: "in the hub the characters all have the same voice. its like a strange hello.
// give them all their own greeting voice based upon the type of character they are")
// The shared hub greeting is the fndS33 Chapel-spirit "nod" sound (s33_nod), played for EVERY spirit when you walk up to it (d < 2.3).
// fndS50a gives each of the 8 Chapel spirits its own short ElevenLabs (eleven_v3) greeting, matched to its archetype:
//   wick     Brother Wick, the dry sexton           "Ah. Back again."        (George)
//   auberon  Auberon Kael, stern old First Baron    "Stand straight, boy."   (SB Cael gold saint)
//   brannoch Brannoch, the gruff smith              "Hmph. Need steel?"      (Harry)
//   cecily   Saint Cecily, the serene bell-saint    "Be at peace."           (Bella)
//   isolde   Isolde Vane, the shy penitent          "Oh... you came."        (SB Asha)
//   ansel    Ansel, the candle-child                "Hi! It's you!"          (Laura)
//   ozmeth   Ozmeth, the sly infernal debtor        "Well, well, well."      (Callum)
//   baron    The Black Baron, weary kneeling knight "...You returned."      (Roger)
// Triggers: (1) walking up to a spirit (same d < 2.3 edge as the nod; that nod is not started - the altar-buy bow keeps its nod),
// (2) opening a conversation with a spirit (only if that spirit did not just greet you on approach).
// Audio lives in audio/sfx/hub_greet_pack.json (pure-ASCII base64 JSON of the 8 hub_greet_<id>.ogg clips), fetched ONCE and decoded into buffers owned by this module (NOT added to the SFX table, so sfxchk's nbuf is
// unchanged). Routed source -> gain -> SFX.sfxBus (SFX volume) -> SFX.master -> SFX.out (master volume); silent while SFX.muted.
// One greeting at a time (a new one fades the previous over 80 ms), per-spirit cooldown 12 s, tiny +-3% pitch variation on repeat visits.
// If a clip is not decoded yet (or failed), the original nod plays as before.
// Switch: ?fndS50=0 -> nothing is hooked or loaded; exactly fndS49a.
(function () {
  const Q = location.search || '', off = /[?&]fndS50=0(&|$)/.test(Q);
  const IDS = ['wick', 'auberon', 'brannoch', 'cecily', 'isolde', 'ansel', 'ozmeth', 'baron'];
  const M = window.FNDS50 = {
    v: 'fndS50a', on: !off, map: {}, voices: {}, loaded: 0, failed: [], last: null, log: [], n: {}, err: [],
    near: 2.3, cooldown: 12, vol: 0.85
  };
  const VOICE = { wick: 'George - Warm, Captivating Storyteller', auberon: 'SB Cael gold saint', brannoch: 'Harry - Fierce Warrior', cecily: 'Bella - Professional, Bright, Warm',
    isolde: 'SB Asha small executioner', ansel: 'Laura - Enthusiast, Quirky Attitude', ozmeth: 'Callum - Husky Trickster', baron: 'Roger - Laid-Back, Casual, Resonant' };
  const LINE = { wick: 'Ah. Back again.', auberon: 'Stand straight, boy.', brannoch: 'Hmph. Need steel?', cecily: 'Be at peace.', isolde: 'Oh... you came.', ansel: "Hi! It's you!", ozmeth: 'Well, well, well.', baron: '...You returned.' };
  for (const id of IDS) { M.map[id] = 'audio/sfx/hub_greet_' + id + '.ogg'; M.voices[id] = { voice: VOICE[id], line: LINE[id], file: M.map[id] }; }
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (f, g) => { try { Object.assign(g, f); } catch (e) { } for (const x of Object.keys(f)) try { if (!(x in g)) g[x] = f[x]; } catch (e) { } return g; };
  const now = () => performance.now() / 1000;
  const hub = () => typeof RUN !== 'undefined' && RUN.hub && typeof LEVEL !== 'undefined' && LEVEL && LEVEL.kind === 'hub';

  // ---- buffers (own, lazy: fetched the first time the hub is entered) ----
  const BUF = {}, tries = {}; let started = 0;
  const PACK = 'audio/sfx/hub_greet_pack.json?v=fndS50a'; let packState = '';
  M.pack = PACK; M.packFetches = 0;
  function decodeOne(id, b64) {
    try {
      if (typeof b64 !== 'string') throw new Error('missing ' + id);
      const bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      new Promise((ok, no) => SFX.ctx.decodeAudioData(u8.buffer.slice(0), ok, no))
        .then(b => { BUF[id] = b; M.loaded = Object.keys(BUF).length; tries[id] = 'ok'; })
        .catch(e => { tries[id] = 'fail'; M.failed.push(id); fail('load ' + id, e); });
    } catch (e) { tries[id] = 'fail'; M.failed.push(id); fail('load ' + id, e); }
  }
  function load() {
    if (typeof SFX === 'undefined' || !SFX.ctx) return;
    if (packState) return;                                  // the pack is fetched exactly once
    packState = 'busy'; M.packFetches++;
    for (const id of IDS) tries[id] = 'busy';
    fetch(PACK).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(pk => { packState = 'ok'; for (const id of IDS) decodeOne(id, pk && pk[id]); })
      .catch(e => { packState = 'fail'; for (const id of IDS) { tries[id] = 'fail'; M.failed.push(id); } fail('load pack', e); });
  }
  M.buffers = () => { const o = {}; for (const id of IDS) { const b = BUF[id]; if (!b) { o[id] = null; continue; } const d = b.getChannelData(0); let pk = 0, sq = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; sq += d[i] * d[i]; } o[id] = { dur: +b.duration.toFixed(3), ch: b.numberOfChannels, sr: b.sampleRate, peak: +pk.toFixed(3), rms: +Math.sqrt(sq / d.length).toFixed(4) }; } return o; };

  // ---- playback ----
  let cur = null; const lastAt = {}, plays = {};
  function stopCur(fade) {
    if (!cur) return; const c = cur; cur = null;
    try { const t = SFX.ctx.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, (fade || 0.08) / 3); c.s.stop(t + (fade || 0.08) + 0.02); } catch (e) { }
  }
  // returns true if the greeting played (or is intentionally covered by cooldown / mute), false if the caller should keep the original sound
  function greet(id, why, force) {
    try {
      if (IDS.indexOf(id) < 0) return false;
      if (typeof SFX === 'undefined' || !SFX.ctx) return false;
      load();
      const b = BUF[id]; if (!b) { cnt('notReady'); return false; }
      if (SFX.muted) { cnt('muted'); M.last = { npc: id, clip: M.map[id], why, muted: true, t: +now().toFixed(2) }; return true; }
      const t = now();
      if (!force && lastAt[id] && t - lastAt[id] < M.cooldown) { cnt('cooldown'); return true; }
      stopCur(0.08);
      const k = plays[id] = (plays[id] || 0) + 1;
      const rate = k > 1 ? 0.97 + Math.random() * 0.06 : 1;
      const s = SFX.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
      const g = SFX.ctx.createGain(); g.gain.value = M.vol;
      s.connect(g); g.connect(SFX.sfxBus || SFX.master);
      s.start();
      const me = cur = { s, g, id };
      s.onended = () => { if (cur === me) cur = null; };
      lastAt[id] = t;
      M.last = { npc: id, clip: M.map[id], why, rate: +rate.toFixed(3), t: +t.toFixed(2) };
      M.log.push(M.last); if (M.log.length > 40) M.log.shift();
      cnt('greet'); cnt('greet_' + why);
      return true;
    } catch (e) { fail('greet', e); return false; }
  }
  M.greet = (id, why) => greet(id, why || 'debug', true);
  M.playing = () => cur ? cur.id : null;

  // ---- (1) approach: the fndS33 nod ----
  // fndS33 calls its own private snd() for the nod, so FNDS33.snd cannot be intercepted. Instead the nod is caught where it starts:
  // AudioBufferSourceNode.start, identified by the nod buffer's duration (0.75 s) + a sample fingerprint, played in the
  // hub at gain 0.35 (the altar-buy bow uses the same clip at gain 0.5 and is left alone). When the spirit's own greeting plays (or is on
  // its cooldown / muted), that nod is not started; if the clip is not decoded yet the nod plays as before.
  let curNear = null; let pending = null, hooked = false;
  const outs = new WeakMap();
  function hookStart() {
    if (hooked || typeof AudioBufferSourceNode === 'undefined') return; hooked = true;
    const oc = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dst) { try { if (dst instanceof AudioNode) outs.set(this, dst); } catch (e) { } return oc.apply(this, arguments); };
    const os = AudioBufferSourceNode.prototype.start;
    const w = function () {
      try {
        const b = this.buffer;
        if (b && Math.abs(b.duration - 0.75) < 0.01 && b.numberOfChannels === 1 && hub()) {
          const d = b.getChannelData(0);
          const sr = b.sampleRate, i1 = Math.round(6000 * sr / 44100), i2 = Math.round(4500 * sr / 44100);
          if (Math.abs(b.duration - 0.75) < 0.01 && Math.abs(d[i1] - 0.1027) < 0.03 && Math.abs(d[i2] + 0.0476) < 0.03) {
            const g = outs.get(this), gv = g && g.gain ? g.gain.value : -1;
            if (Math.abs(gv - 0.35) < 0.01) {
              cnt('nodSeen');
              const pd = pending; pending = null;
              const id = pd && now() - pd.t < 0.3 ? pd.id : nearestMet();
              if (id && greet(id, 'approach')) { cnt('nodReplaced'); return undefined; }   // nod not started
              cnt('nodKept');
            }
          }
        }
      } catch (e) { fail('start', e); }
      return os.apply(this, arguments);
    };
    AudioBufferSourceNode.prototype.start = cp(os, w);
  }
  const met = (S, id) => !!(S && S.met && S.met[id]);
  function nearestMet() {
    try {
      const S = M20.npcSv(); let best = null, bd = M.near + 0.3;
      for (const id of IDS) { if (!met(S, id)) continue; const n = M20.NPC[id]; const dd = Math.hypot(P.x - n.slot[0], P.y - n.slot[1]); if (dd < bd) { bd = dd; best = id; } }
      return best;
    } catch (e) { return null; }
  }
  function approachTick() {
    if (!hub() || typeof P === 'undefined' || !window.M20 || !M20.NPC || !M20.npcSv) { curNear = null; return; }
    if (!started) { started = 1; load(); }
    let S; try { S = M20.npcSv(); } catch (e) { return; }
    // spirits stand closer than 2 x 2.3 in places (e.g. Wick / Black Baron, 2.45 apart), so an approach belongs to the NEAREST spirit in range;
    // it fires when that nearest spirit changes (walking from one spirit straight to a neighbour still greets the neighbour).
    let best = null, bd = M.near;
    for (const id of IDS) {
      if (!met(S, id)) continue; const n = M20.NPC[id]; if (!n) continue;
      const dd = Math.hypot(P.x - n.slot[0], P.y - n.slot[1]);
      if (dd < bd) { bd = dd; best = id; }
    }
    if (best && best !== curNear) { pending = { id: best, t: now() }; cnt('approach'); greet(best, 'approach'); }
    curNear = best;
  }

  // ---- (2) interact: opening a conversation (m20npc calls its private openTalk, so watch the talk UI instead) ----
  let talkWas = null;
  function talkTick() {
    const ui = window.M20 && M20.ui; if (!ui) return;
    const k = ui.kind === 'talk' && hub() ? (ui.npc || null) : null;
    if (k && k !== talkWas && !ui.replay) {
      const t = now();
      if (lastAt[k] && t - lastAt[k] < 4) cnt('talkSkipApproach');
      else greet(k, 'talk');
    }
    talkWas = k;
  }

  function tick() { try { hookStart(); approachTick(); talkTick(); } catch (e) { fail('tick', e); } }
  const iv = setInterval(tick, 30);
  M.stop = () => clearInterval(iv);
})();
