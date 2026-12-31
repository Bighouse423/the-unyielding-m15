// fndS35a - SKILL PASS (owner: "love the use of skill. keep everything, but make this very much a skill base game. it already is, just intensify it ever so slightly." + dodging abilities that upgrade over a run and leave a trail)
//   ?fndS35=0        master switch (the game is exactly fndS34a)
//   ?fndS35skill=0   no skill payoffs (perfect parry / perfect dodge / riposte / finisher / combo milestones / UNTOUCHED rooms / sneak + counter hits)
//   ?fndS35dodge=0   no dodge upgrade cards (GHOST STEP / TWIN SHADE / VEILED COUNTER / WRAITH WAKE) and no roll-charge pips
//   ?fndS35trail=0   no ghostly afterimage trail on rolls (world ghosts + screen echo)
//   ?fndS35tell=0    no extra wind-up glint (head flash at wind-up start, a sharp "now" glint just before the blow, boss floor ring, elite/boss ping)
//   ?fndS35flask=0   no spell flask timing bonus (x1.2 vs a foe that is winding up, mana back for 3+ foes in one blast)
//   ?fndS35snd=0     no ElevenLabs skill sounds (game sounds only)
//   ?fndS35hint=0    no first-time hints
// Everything here only ADDS a little on skilled play; nothing is taken away, so average play is not harder. Stage 1 boss: counter / wake deal 0 to it.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS35');
  const K = {}; for (const k of ['skill', 'dodge', 'trail', 'tell', 'flask', 'snd', 'hint']) K[k] = !off && !z('fndS35' + k);
  const M = window.FNDS35 = { on: !off, k: K, n: {}, err: [], v: 'fndS35a', st: { pd: 0, pp: 0, rip: 0, fin: 0, c8: 0, c15: 0, unt: 0, sneak: 0, counter: 0, fcounter: 0, multi: 0, mana: 0, mpOffer: 0, heal: 0, bonusDmg: 0, shade: 0, wake: 0, bossExtra: 0 } };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 30) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const R = (a, b) => a + Math.random() * (b - a);
  const play = () => typeof G !== 'undefined' && G.state === 'play' && typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof P !== 'undefined' && P.hp > 0;
  const fk = () => { try { return window.OPT && OPT.flashK ? cl(OPT.flashK(), 0, 1) : 1; } catch (e) { return 1; } };
  const qs = () => { const q = typeof GFX !== 'undefined' ? GFX.q : 2; return q >= 2 ? 1 : q === 1 ? 0.5 : 0.25; };
  const MELEE = { sword: 1, whip: 1, bash: 1, finisher: 1, m63: 1 };
  const boss = e => !!(e && e.d && e.d.boss);
  // stage-1 boss stays exactly as hard: shade counter / wraith wake deal nothing to it; other bosses take 35% (same rule as the flasks)
  const bossMul = e => !boss(e) ? 1 : (RUN.stage === 1 && !(RUN.cfg && RUN.cfg.endless) ? 0 : 0.35);
  const scale = () => { const s = window.FNDS34 && FNDS34.scale; if (s) return s; return Math.max(1, ((RUN.cfg && RUN.cfg.hp) || 1) / 1.07); };

  // per-run state
  function S() {
    if (typeof RUN === 'undefined' || !RUN.on) return null;
    if (!RUN.s35 || RUN.s35.seed !== RUN.seed) RUN.s35 = { seed: RUN.seed, tier: 0, ch: 1, max: 1, rc: 0 };
    return RUN.s35;
  }
  M.S = S;
  const TIER = [
    { c: [185, 200, 230], a: 0.40 },
    { c: [160, 212, 245], a: 0.52 },
    { c: [125, 235, 255], a: 0.62 },
    { c: [185, 150, 255], a: 0.72 },
    { c: [130, 255, 220], a: 0.82 },
  ];
  M.TIER = TIER;
  const tier = () => { const s = S(); return s && K.dodge ? s.tier : 0; };

  // ---------------------------------------------------------------- art
  const ART = {"s35_ghost": "iVBORw0KGgoAAAANSUhEUgAAABAAAAAcCAYAAABoMT8aAAABKElEQVR4nK1UMVLDQAzUevIJWqotUqTJE5g01JRJnTqTV2RooaalpuEl1g8grXmAaKzMWXfnOOCtdJJ2b6XzGFKBmVl6BoBS36JGVtXXmKuJZOS2bV8swHOTBLyxFl8dIVoeu7kpJX3+9Na4E8dgKaXlRZDcp8u8OJhCdifpSM0t5JJItgOS+zH7MdfEBgAoNdZqi9hwzT4AZDv4DxpXvZXonIw49iKlMecZYcrtIvlHNL+Dv+CyEDP7UtW3KSSSOwB3IsP/wVlEutD4JCKiqu9B4+xBFPhJyI8AVr27T1X9KAk0IdmJSEdyDWDjBQAbkmuvjwqQXALYmtnJC2Z2ArAluYwC6QjfJO8BHP2c1nonRzM7pLWBAwDPpTnTuO9Ja2WY2UMpnh2/eHviFZO0jt4AAAAASUVORK5CYII=", "s35_t1": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAiUlEQVR4nGNgoDVgROZULNgRy8DAwCCnobcIWTzLQgqujomQYgYGBoZpJ579x7AKpmHaiWf/KxbsiP0PBegaGNE1YLMB2VlMxChGtoWRGMXIgImBgYGhI8FjMQMDA8OjG5ficCmEO4kYxciamAgpwuokUjyN04ZHNy7FYXMmVg1ZFlKMpPiNugAABqlIA4dTDrwAAAAASUVORK5CYII=", "s35_t2": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAkElEQVR4nGNgoDVgZGBgYIjYccYSyldhYGBgENMzXoSsaJIUIyOMzURIMQMDA0Pes///4RoYGBgYVniYHIfy7zAwMDC8unQ2bqIkA8NESVTTGRgYGBiJsQHZWUzEKEZ2FhMxipE1wWyAux2XYmQnEVSMrImJkCJ0QJansYJXl87GYXMmVg2vLp21YiDBb9QFAOJjOU6P0w/xAAAAAElFTkSuQmCC", "s35_t3": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAjElEQVR4nGNgoDVg7Cg4o8nAwCAA5aswMDAwKMkYL0JWFFbCyAhjMxFSzMDAwLCq5/9/GJsFSn+A0ncYGBgY7j05G1feD9HIyMjIiE0Dhi2rezFNhzkJr3PQncVEjGJkTTAb4G7HpRgWUkzEKEbWxERIETogy9NYwb0nZ+OwOROrhntPzloxkOA36gIA++c67aOOZU4AAAAASUVORK5CYII=", "s35_t4": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAnUlEQVR4nLWPsQ3CMBREny0GoKRPGiQ6OoaJGCOZIIyBMkHGoMCdS9O7ZINPYyOTOMRC4pqzpbt/d/BvqPN93APb8K8BdsfDkIouqlbxrdfEAK04SQ0Az8AOwBvb9FT0VB/XATaBZykdj9n1NGGxzrSWLhGnppjw7r4kjlt0iTg16TXRFD+NzsIb2+RqZg3e2BPftrXirsUsIjegmF+hSGCWV9jysgAAAABJRU5ErkJggg=="};
  poll(() => {
    if (typeof Engine === 'undefined' || !Engine.tex || !Engine.imgs) return false;
    for (const n in ART) { const im = new Image(); im.onload = () => { try { const sc = n === 's35_ghost' ? [[n, 1]] : [[n, 1], ['s35c_' + n.slice(4), 4]]; for (const [k, s] of sc) { const c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height); Engine.imgs[k] = c; Engine.tex[k] = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }; } M.art = (M.art || 0) + 1; } catch (e) { fail('art', e); } }; im.src = 'data:image/png;base64,' + ART[n]; }
    return true;
  });

  // ---------------------------------------------------------------- sounds (ElevenLabs, lazy, own bus)
  let A = null, sndLoad = 0;
  function graph() { if (A) return A; if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.master) return null; A = { ctx: SFX.ctx, buf: {} }; A.bus = A.ctx.createGain(); A.bus.gain.value = 1; A.bus.connect(SFX.sfxBus || SFX.master); return A; }
  function loadSnd() {
    if (sndLoad || !graph()) return; sndLoad = 1;
    const go = () => { const SS = window.FNDS35S || {}; for (const n of Object.keys(SS)) { try { const b = atob(SS[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); A.ctx.decodeAudioData(u.buffer, x => { A.buf[n] = x; }, () => { }); } catch (e) { } } };
    if (window.FNDS35S) { go(); return; }
    const s = document.createElement('script'); s.src = 'js/fnds35snd.js?v=fndS35a'; s.onload = go; s.onerror = () => fail('snd', 'load'); document.head.appendChild(s);
  }
  const lastSnd = {};
  function snd(n, v, fb, gap) {
    try { const t = performance.now(); if (gap && t - (lastSnd[n] || 0) < gap) return; lastSnd[n] = t;
      if (!K.snd || !graph()) { if (fb && typeof SFX !== 'undefined') SFX.play(fb, 0.6); return; } loadSnd(); const b = A.buf[n]; if (!b) { if (fb) SFX.play(fb, 0.6); return; }
      const s = A.ctx.createBufferSource(); s.buffer = b; const g = A.ctx.createGain(); g.gain.value = v == null ? 0.6 : v; s.connect(g); g.connect(A.bus); s.start(); cnt('snd_' + n); } catch (e) { fail('snd', e); }
  }
  M.snd = snd;
  poll(() => { if (typeof SFX === 'undefined' || !SFX.ctx) return false; if (K.snd) loadSnd(); return true; }, 1600);

  // ---------------------------------------------------------------- payoffs
  const FL = []; // HUD edge flashes {c, t0, a}
  const MLBL = []; M.MLBL = MLBL; // multi-hit labels, drawn clamped on screen
  function flash(c, a) { FL.push({ c, t0: performance.now(), a }); if (FL.length > 3) FL.shift(); }
  function give(mp, hp, txt, col) {
    let gm = 0, gh = 0;
    if (mp) { M.st.mpOffer += mp; const m0 = P.mana; P.mana = Math.min(P.maxmana, P.mana + mp); gm = P.mana - m0; M.st.mana += gm; }
    if (hp) { const h0 = P.hp; P.hp = Math.min(P.maxhp, P.hp + hp); gh = P.hp - h0; M.st.heal += gh; }
    if (txt) try { dmgNum(P.x + Math.cos(P.ang) * 1.1, P.y + Math.sin(P.ang) * 1.1, P.z + 1.35, txt, col || '#9fe8ff'); } catch (e) { }
    return gm + gh;
  }
  M.give = give;
  function hitstop(s) { try { G.hitstop = Math.min(0.22, Math.max(G.hitstop || 0, s)); } catch (e) { } }

  let rollId = 0, pdRoll = -1, ripArm = 0;
  function perfectDodge(src, late) {
    if (pdRoll === rollId) return; pdRoll = rollId; M.st.pd++; cnt('pd');
    if (late) { G.slow = 0.35; P.punish = 2.0; try { toast('PERFECT DODGE', 'Next strike deals double', '#ff6070', 1.4); SFX.play('glint'); } catch (e) { } cnt('pdLate'); }
    ripArm = 1;
    if (K.skill) { give(6, 0, '+6 MP', '#9fe8ff'); hitstop(0.05); flash([120, 230, 255], 0.22); snd('s35_perfect', 0.5, 'glint', 120); }
    if (tier() >= 3 && src && src.alive && !src.hidden) shade(src);
  }
  function perfectParry() {
    M.st.pp++; cnt('pp'); ripArm = 1;
    if (!K.skill) return;
    give(4, 3, '+4 MP  +3', '#fff0a0'); flash([255, 230, 150], 0.22); snd('s35_perfect', 0.42, null, 120);
  }
  // T3 shade counter: your afterimage lunges at whoever swung
  function shade(e) {
    const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 4.5) return;
    const bm = bossMul(e); const c = TIER[4].c;
    for (let i = 2; i < 7; i++) GH.push({ x: P.x + (e.x - P.x) * i / 7, y: P.y + (e.y - P.y) * i / 6, z: P.z, t: 0, life: 0.45, tr: 3, shade: 1 });
    try { for (let i = 0; i < Math.round(18 * qs()) + 4; i++) addP({ k: 'spark', x: e.x, y: e.y, z: (e.z || 0) + (e.h || 1) * 0.6, vx: R(-3, 3), vy: R(-3, 3), vz: R(0.5, 3), size: R(0.03, 0.06), col: RGB(175 + R(-20, 20) | 0, 140, 255), life: R(0.3, 0.6) }); } catch (er) { }
    snd('s35_ghost', 0.5, 'dodge');
    if (!bm) { cnt('shadeBoss1'); return; }
    const dm = 30 * scale() * bm, hp0 = e.hp;
    try { damageEnemy(e, dm, { src: 's35shade', kb: 2.2, col: 'rgb(200,170,255)', dx: e.x - P.x, dy: e.y - P.y }); } catch (er) { fail('shade', er); }
    const dealt = Math.max(0, hp0 - Math.max(0, e.hp)); M.st.shade += dealt; if (boss(e)) M.st.bossExtra += dealt;
    if (e.alive && !boss(e)) { e.stagger = Math.max(e.stagger || 0, 0.8); e.state = 'stagger'; e.st = 0; e.atk = null; }
    cnt('shade');
  }

  // hurtPlayer (outermost): perfect dodge / parry payoffs + T3 wider perfect window
  poll(() => {
    if (typeof hurtPlayer !== 'function' || !window.M9 || !M9.on) return false;
    const _hp = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      const age = typeof P !== 'undefined' && typeof P.dodgeAge === 'number' ? P.dodgeAge : 9;
      const r = _hp.apply(this, arguments);
      try {
        if (play()) { const o = opt || {};
          if (r === 'dodged' && !o.nopd) { if (age < 0.2) perfectDodge(o.src, false); else if (age < 0.28 && tier() >= 3) perfectDodge(o.src, true); }
          else if (r === 'parry') perfectParry();
        }
      } catch (e) { fail('hp', e); }
      return r;
    };
    cp(_hp, hurtPlayer); return true;
  }, 7000);

  // damageEnemy (outermost): sneak hits, counter-hits on a wind-up, combo edge, riposte mana, flask timing bonus
  let fid = 0; const BK = { f: -1, n: 0, x: 0, y: 0 };
  poll(() => {
    if (typeof damageEnemy !== 'function' || !window.M9 || !M9.on) return false;
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      try {
        if (e && e.alive && e.d && o && !o.dot && play()) {
          const src = o.src, b = boss(e);
          if (K.skill && MELEE[src] && !b) {
            let m = 1, tag = null;
            if (!e.awake && !e.summoned) { m *= 1.25; tag = 'SNEAK'; M.st.sneak++; }
            else if (e.state === 'windup') { m *= 1.15; tag = 'COUNTER'; M.st.counter++; }
            if (G.combo >= 15) m *= 1.08; else if (G.combo >= 8) m *= 1.04;
            if (m > 1) { M.st.bonusDmg += dmg * (m - 1); dmg *= m; }
            if (tag) { try { dmgNum(e.x, e.y, e.z + e.h + 0.45, tag, tag === 'SNEAK' ? '#c0a0ff' : '#ffd060'); } catch (er) { } hitstop(0.07); cnt(tag); }
          }
          if (K.flask && src === 's34') {
            if (!b && e.state === 'windup') { dmg *= 1.2; M.st.fcounter++; try { dmgNum(e.x, e.y, e.z + e.h + 0.45, 'COUNTER', '#ffd060'); } catch (er) { } cnt('fcounter'); }
            if (!b && !o.s35sh) { if (BK.f !== fid) { BK.f = fid; BK.n = 0; } BK.n++; BK.x = e.x; BK.y = e.y; }
          }
          if (K.skill && ripArm && MELEE[src] && P.punish > 0) { ripArm = 0; M.st.rip++; give(3, 0, '+3 MP', '#ff9aa8'); cnt('rip'); }
        }
      } catch (er) { fail('de', er); }
      return _de.call(this, e, dmg, o);
    };
    cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
    return true;
  }, 7000);

  // toast: the existing STYLE rank pays out a little when the room was UNTOUCHED (no hit taken) or ranked S / SS
  poll(() => {
    if (typeof toast !== 'function') return false;
    const _t = toast;
    toast = function (t1, t2) {
      const r = _t.apply(this, arguments);
      try {
        if (K.skill && play() && typeof t1 === 'string' && t1.indexOf('STYLE  ') === 0) {
          const rk = t1.slice(7).trim(), unt = typeof t2 === 'string' && t2.indexOf('UNTOUCHED') >= 0;
          let mp = 0, hp = 0; if (unt) { mp += 10; hp += Math.max(4, Math.round(P.maxhp * 0.04)); M.st.unt++; } if (rk === 'S' || rk === 'SS') mp += 5;
          if (mp) { give(mp, hp, (unt ? 'UNTOUCHED  ' : '') + '+' + mp + ' MP' + (hp ? '  +' + hp : ''), '#ffe9a0'); snd('s35_reward', 0.4, null, 500); flash([255, 220, 140], 0.16); cnt('style_pay'); }
        }
      } catch (e) { fail('toast', e); }
      return r;
    };
    cp(_t, toast); return true;
  }, 7000);

  // finisher kills + combo milestones
  poll(() => {
    if (!window.M9 || !M9.on) return false;
    M9.on('kill', (e, o) => { try { if (!K.skill || !play() || !e || !e.d) return; if (o && (o.finisher || o.src === 'finisher')) { M.st.fin++; give(5, 3, 'FINISHER  +5 MP  +3', '#fff6d0'); hitstop(0.06); snd('s35_perfect', 0.3, null, 150); cnt('fin'); } } catch (er) { fail('kill', er); } });
    let lastC = 0;
    M9.on('tick', dt => { try { tick(dt); } catch (er) { fail('tick', er); }
      try { if (K.skill && play()) { const c = G.combo || 0; if (c >= 8 && lastC < 8) { M.st.c8++; give(4, 0, 'BRUTAL  +4 MP', '#ff8090'); hitstop(0.04); snd('s35_tell', 0.25, null, 200); } if (c >= 15 && lastC < 15) { M.st.c15++; give(6, 0, 'MERCILESS  +6 MP', '#ff70ff'); hitstop(0.05); snd('s35_perfect', 0.3, null, 200); flash([255, 110, 255], 0.14); } lastC = c; } } catch (er) { fail('combo', er); } });
    return true;
  }, 7000);

  // ---------------------------------------------------------------- dodge upgrades + afterimages
  const GH = []; M.GH = GH;   // world ghosts {x,y,z,t,life,tr}
  let lastRolls = -1, sampT = 0, echo = null, echoReq = 0, wakeHit = new Map();
  function onRoll() {
    rollId++; const s = S(), t = tier(); cnt('roll');
    if (t >= 1) P.iframes += 0.08;
    if (t >= 2 && s) { if (s.ch > 0) s.ch--; if (s.ch > 0) P.dodgeCD = Math.min(P.dodgeCD, 0.16); }
    if (K.trail) { echoReq = 1; sampT = 0; snd('s35_ghost', 0.16 + 0.05 * t, null, 90); }
    wakeHit = new Map();
  }
  function tick(dt) {
    fid++;
    if (BK.f === fid - 1 && BK.n >= 3 && K.flask && play()) { const mp = Math.min(12, 3 * (BK.n - 2)); M.st.multi++; give(mp, 0, null); MLBL.push({ txt: 'MULTI-HIT x' + BK.n + '  +' + mp + ' MP', t: 0 }); if (MLBL.length > 2) MLBL.shift(); BK.n = 0; cnt('multi'); }
    if (!play()) { lastRolls = P && P.rolls || 0; return; }
    const s = S(); if (!s) return;
    const r = P.rolls || 0; if (lastRolls >= 0 && r > lastRolls) onRoll(); lastRolls = r;
    if (s.tier >= 2) { s.max = 2; if (s.ch < s.max) { s.rc += dt; if (s.rc >= 1.5) { s.rc = 0; s.ch++; } } else s.rc = 0; }
    // world ghosts along the roll
    if (K.trail && P.dodgeT > 0) { sampT -= dt; if (sampT <= 0) { sampT = 0.05; GH.push({ x: P.x, y: P.y, z: P.z, t: 0, life: 0.38 + 0.06 * tier(), tr: tier() }); if (GH.length > 40) GH.shift(); } }
    for (let i = GH.length - 1; i >= 0; i--) { const g = GH[i]; g.t += dt; if (g.t > g.life) GH.splice(i, 1); }
    // T4 wraith wake: your fresh ghosts burn foes they touch (each foe at most twice a roll)
    if (tier() >= 4 && K.dodge && GH.length) {
      for (const e of G.enemies) { if (!e.alive || e.hidden) continue; const n = wakeHit.get(e) || 0; if (n >= 2) continue;
        for (const g of GH) { if (g.shade || g.t > 0.3 || g.tick === rollId + ':' + n) continue; if (Math.hypot(e.x - g.x, e.y - g.y) < 0.75 + (e.r || 0.3) && Math.abs((e.z || 0) - g.z) < 1.6) {
          wakeHit.set(e, n + 1); const bm = bossMul(e); if (!bm) break; const hp0 = e.hp;
          try { damageEnemy(e, 12 * scale() * bm, { dot: true, src: 's35wake', col: 'rgb(140,255,220)' }); } catch (er) { fail('wake', er); }
          const dealt = Math.max(0, hp0 - Math.max(0, e.hp)); M.st.wake += dealt; if (boss(e)) M.st.bossExtra += dealt; cnt('wake');
          try { for (let i = 0; i < 6; i++) addP({ k: 'ember', x: e.x + R(-0.3, 0.3), y: e.y + R(-0.3, 0.3), z: (e.z || 0) + R(0.2, 1), vx: 0, vy: 0, vz: R(0.6, 1.6), size: 0.04, col: RGB(140, 255, 220), life: R(0.4, 0.8) }); } catch (er) { }
          break; } }
      }
    }
    if (K.tell) tells();
    hintTick();
  }

  // cards (stage 2 on): the next dodge tier
  const CARDS = [null,
    { id: 's35_dodge1', r: 'rare', name: 'GHOST STEP', desc: 'Your rolls stay untouchable 20% longer. Your afterimage burns brighter.' },
    { id: 's35_dodge2', r: 'rare', name: 'TWIN SHADE', desc: 'Two roll charges: roll again at once. A charge returns every 1.5 s.' },
    { id: 's35_dodge3', r: 'epic', name: 'VEILED COUNTER', desc: 'Perfect-dodge window 40% wider. A perfect dodge sends your shade to strike the attacker.' },
    { id: 's35_dodge4', r: 'epic', name: 'WRAITH WAKE', desc: 'Your roll trail burns: foes caught in your afterimages take spectral damage.' },
  ];
  function card() {
    const s = S(); if (!s || s.tier >= 4) return null; const c = CARDS[s.tier + 1], t = s.tier + 1;
    return { id: c.id, kind: 'RELIC', r: c.r, name: c.name, icon: 's35c_t' + t, desc: c.desc, ok: () => true, take() { const s2 = S(); if (!s2 || s2.tier >= t) return; s2.tier = t; if (t >= 2) { s2.max = 2; s2.ch = 2; } cnt('take_dodge' + t); M.lastTake = { t, at: performance.now() }; } };
  }
  M.card = card;
  if (K.dodge) poll(() => {
    if (typeof rollChoices !== 'function') return false;
    const _rc = rollChoices;
    rollChoices = function (mini) {
      const out = _rc.apply(this, arguments);
      try {
        if (mini || !out || !out.length || !RUN || !RUN.on || RUN.stage < 2) return out;
        if (out.some(u => u && /^s35_/.test(u.id || ''))) return out;
        const c = card(); if (!c || Math.random() > 0.35) return out;
        const ri = out.findIndex(u => u && u.kind === 'RELIC' && u.r !== 'legendary' && !/^s34_/.test(u.id || '')); if (ri < 0) return out;
        out[ri] = c; cnt('cardOffer');
      } catch (e) { fail('rc', e); }
      return out;
    };
    cp(_rc, rollChoices); try { if (window.GAME && GAME.rogue) GAME.rogue.rollChoices = rollChoices; } catch (e) { } return true;
  });

  // ---------------------------------------------------------------- tells: wind-up start glint + "now" glint + boss ring + elite/boss ping
  const TW = []; M.TW = TW;
  function tells() {
    for (const e of G.enemies) {
      if (!e.alive || e.hidden) { e._s35w = 0; continue; }
      if (e.state === 'windup') {
        if (!e._s35w) { e._s35w = 1; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < 16) { cnt('tell'); if ((boss(e) || e.elite) && d < 14) snd('s35_tell', boss(e) ? 0.32 : 0.22, null, 220); } }
      } else e._s35w = 0;
    }
  }
  const tcol = e => { const d = e.d; if (d.boss) { const a = e.atk; return a === 'thrust' ? [255, 220, 80] : a === 'sweep' ? [255, 60, 60] : a === 'combo' ? [255, 140, 60] : a === 'mist' ? [200, 90, 255] : a === 'plunge' ? [255, 255, 255] : [255, 80, 170]; } return d.ranged ? [255, 170, 60] : [255, 240, 170]; };
  function drawTells(S0) {
    let wu0 = null; try { wu0 = BOSS_WU; } catch (er) { }
    for (const e of G.enemies) {
      if (!e.alive || e.hidden || e.state !== 'windup') continue;
      const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy > 256) continue;
      const b = boss(e), wu = b ? ((wu0 && wu0[e.atk]) || 0.7) / (e.phase2 ? 1.25 : 1) : (e.d.windup || 0.5), k = cl(e.st / wu, 0, 1), c = tcol(e), hz = (e.z || 0) + (e.h || 1) * 0.86;
      if (e.st < 0.16) { const a = 1 - e.st / 0.16, w = (b ? 0.9 : 0.5) * (0.6 + 0.6 * a); S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: hz - w / 2, w, h: w, add: true, alpha: 0.85 * a, lit: false, tint: [c[0], c[1], c[2], 1] }); S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: hz - 0.03, w: w * 1.8, h: 0.06, add: true, alpha: 0.9 * a, lit: false, tint: [255, 255, 255, 1] }); }
      if (k > 0.8 && k < 0.97) { const a = Math.sin((k - 0.8) / 0.17 * Math.PI); S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: hz - 0.25, w: 0.07, h: 0.5, add: true, alpha: 0.9 * a, lit: false, tint: [255, 255, 255, 1] }); S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: hz - 0.03, w: 0.5, h: 0.06, add: true, alpha: 0.9 * a, lit: false, tint: [255, 255, 255, 1] }); }
      if (b) { const w = (e.r || 0.8) * 2.6 * (0.7 + 0.3 * k); S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: (typeof floorAt === 'function' ? floorAt(e.x, e.y) : e.z || 0) + 0.02, w, h: 0.22, add: true, alpha: 0.18 + 0.3 * k, lit: false, tint: [c[0], c[1], c[2], 1] }); }
    }
  }

  // ---------------------------------------------------------------- world sprites: ghosts + tells
  poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { if (S0 && S0.push && play()) { if (GH.length && K.trail) drawGhosts(S0); if (K.tell) drawTells(S0); } } catch (e) { fail('cs', e); }
      return S0;
    };
    cp(_cs, collectSprites); return true;
  });
  function drawGhosts(S0) {
    const hasG = !!Engine.tex.s35_ghost;
    for (const g of GH) {
      const T = TIER[g.tr], d = Math.hypot(g.x - P.x, g.y - P.y), near = cl((d - 0.9) / 1.0, 0, 1); if (near <= 0) continue;
      const f = 1 - g.t / g.life, a = T.a * f * near, fz = typeof floorAt === 'function' ? floorAt(g.x, g.y) : g.z;
      if (hasG) S0.push({ tex: 's35_ghost', x: g.x, y: g.y, z: fz + 0.05, w: 0.6, h: 1.15, add: true, alpha: a, lit: false, tint: [T.c[0], T.c[1], T.c[2], 1] });
      if (g.tr >= 0) S0.push({ tex: 'glow_w', x: g.x, y: g.y, z: fz + 0.25, w: 0.75, h: 0.75, add: true, alpha: a * (g.tr >= 3 ? 0.75 : 0.55), lit: false, tint: [T.c[0], T.c[1], T.c[2], 1] });
      if (g.tr >= 4) S0.push({ tex: 'glow_w', x: g.x, y: g.y, z: fz + 0.02, w: 1.1, h: 0.18, add: true, alpha: a * 0.9, lit: false, tint: [T.c[0], T.c[1], T.c[2], 1] });
    }
  }

  // ---------------------------------------------------------------- HUD: screen echo (afterimage of where you were), edge flashes, roll pips
  let EC = null;
  poll(() => {
    if (typeof drawHUD !== 'function') return false;
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      try { if (play() && K.trail) screenEcho(ctx); } catch (e) { fail('echo', e); }
      const r = _dh.apply(this, arguments);
      try { if (play()) { if (FL.length) flashes(ctx); if (MLBL.length) multiLbl(ctx); if (K.dodge) rollPips(ctx); } } catch (e) { fail('hud', e); }
      return r;
    };
    cp(_dh, drawHUD); return true;
  });
  function screenEcho(ctx) {
    const cv = ctx.canvas; if (!cv) return; const t = tier(), T = TIER[t];
    if (echoReq) { echoReq = 0;
      if (!EC || EC.width !== cv.width || EC.height !== cv.height) { EC = document.createElement('canvas'); EC.width = cv.width; EC.height = cv.height; }
      const x = EC.getContext('2d'); x.globalCompositeOperation = 'copy'; x.globalAlpha = 1; x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.55; x.fillStyle = 'rgb(' + T.c.join(',') + ')'; x.fillRect(0, 0, EC.width, EC.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      echo = { t0: performance.now(), side: P.dodgeSide || 0, fw: P.dodgeF || 0, tr: t }; cnt('echo');
    }
    if (!echo) return; const a = (performance.now() - echo.t0) / 360; if (a >= 1) { echo = null; return; }
    const sc = cv.width / (typeof W !== 'undefined' ? W : cv.width), E = TIER[echo.tr];
    const n = echo.tr >= 2 ? 2 : 1; ctx.save(); ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < n; i++) { const k = a * (1 + i * 0.6), off = (-echo.side * 34 * k) * sc, sy = 1 + 0.06 * echo.fw * k;
      ctx.globalAlpha = E.a * 0.6 * (1 - a) * (i ? 0.55 : 1) * (0.5 + 0.5 * fk());
      ctx.setTransform(sy, 0, 0, sy, off + cv.width * (1 - sy) / 2, cv.height * (1 - sy) / 2); ctx.drawImage(EC, 0, 0); }
    ctx.restore(); M.echoDrawn = (M.echoDrawn || 0) + 1;
  }
  function flashes(ctx) {
    const now = performance.now(), k0 = 0.35 + 0.65 * fk(); ctx.save();
    for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i], a = (now - f.t0) / 300; if (a >= 1) { FL.splice(i, 1); continue; }
      const al = f.a * (1 - a) * k0, c = 'rgb(' + f.c.join(',') + ')'; ctx.globalAlpha = al; ctx.fillStyle = c; const w = 10 + 6 * (1 - a);
      ctx.fillRect(0, 0, W, 2); ctx.fillRect(0, H - 2, W, 2); ctx.globalAlpha = al * 0.55; ctx.fillRect(0, 0, w, H); ctx.fillRect(W - w, 0, w, H); ctx.globalAlpha = al * 0.3; ctx.fillRect(w, 0, 6, H); ctx.fillRect(W - w - 6, 0, 6, H); }
    ctx.restore();
  }
  function multiLbl(ctx) {
    for (let i = MLBL.length - 1; i >= 0; i--) { const m = MLBL[i]; m.t += 1 / 60; if (m.t > 1.1) { MLBL.splice(i, 1); continue; }
      let x = W / 2, y = H * 0.36;
      try { const c = typeof cam !== 'undefined' ? cam : null; if (c && typeof project === 'function') { const pr = project(c, P.x + Math.cos(P.ang) * 1.1, P.y + Math.sin(P.ang) * 1.1, P.z + 1.35 + m.t * 0.6); if (pr) { x = pr.x; y = pr.y - 4; } } } catch (e) { }
      const w = m.txt.length * 4 + 6; x = cl(x, w / 2 + 2, W - w / 2 - 2); y = cl(y - i * 9, 14, H - 44);
      ctx.save(); ctx.globalAlpha = Math.min(1, (1.1 - m.t) * 3); if (typeof text === 'function') text(ctx, m.txt, Math.round(x), Math.round(y), '#b8e0ff', 'center'); ctx.restore(); M.mlDrawn = (M.mlDrawn || 0) + 1; }
  }
  function rollPips(ctx) {
    if (G.paused || (window.OPT && OPT.open) || (window.M9 && ((M9.ui && M9.ui.kind) || M9.codex))) return;
    const s = S(); if (!s || s.tier < 2) return; const s34 = RUN.s34, x0 = 139 + (s34 && window.FNDS34 && FNDS34.on ? s34.max * 6 + 4 : 0);
    const py = H - ((window.M21C && M21C.chromeH) ? M21C.chromeH() : 33), y0 = py + 18, T = TIER[s.tier];
    for (let i = 0; i < s.max; i++) { const x = x0 + i * 5; if (i < s.ch) { ctx.fillStyle = 'rgb(' + T.c.join(',') + ')'; ctx.globalAlpha = 0.9; ctx.fillRect(x, y0, 3, 8); ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y0 + 1, 1, 2); }
      else { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y0, 3, 8); ctx.fillStyle = 'rgba(160,190,220,0.6)'; const h = Math.round(8 * cl(s.rc / 1.5, 0, 1)); ctx.fillRect(x, y0 + 8 - h, 3, h); } }
    M.pipDrawn = (M.pipDrawn || 0) + 1;
  }

  // ---------------------------------------------------------------- first-time hints (once per profile)
  const MEM = {};
  function seen(k) { try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key && /fnds35_seen$/.test(key)) { const o = JSON.parse(localStorage.getItem(key) || '{}'); return !!o[k] || !!MEM[k]; } } } catch (e) { } return !!MEM[k]; }
  function mark(k) { MEM[k] = 1; try { let key = null; for (let i = 0; i < localStorage.length; i++) { const q = localStorage.key(i); if (q && /tu_save$/.test(q)) { key = q.replace(/tu_save$/, 'fnds35_seen'); break; } } key = key || 'fnds35_seen'; const o = JSON.parse(localStorage.getItem(key) || '{}'); o[k] = 1; localStorage.setItem(key, JSON.stringify(o)); } catch (e) { } }
  let hT = 0;
  function hintTick() {
    if (!K.hint || !play()) return; hT += 1;
    if (hT % 30) return;
    if (M.st.pd + M.st.pp > 0 && !seen('pay')) { mark('pay'); setTimeout(() => { try { if (play()) toast('TIMING PAYS', 'Perfect dodges, parries and finishers give back mana', '#9fe8ff', 2.6); } catch (e) { } }, 1600); cnt('hintPay'); }
    const s = S(); if (s && s.tier >= 1 && !seen('dodge')) { mark('dodge'); toast(CARDS[s.tier].name, 'Your rolls upgrade as you find more of these', '#b0e8ff', 2.4); cnt('hintDodge'); }
  }
})();
