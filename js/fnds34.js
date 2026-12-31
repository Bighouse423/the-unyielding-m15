// fndS34a - THROWABLE SPELL FLASKS (owner: "throw different types of spells... more like grenades, limited and use a lot of mana. they clear a room... like a holy water grenade... or they get better")
//   ?fndS34=0        master switch (the game is exactly fndS33a)
//   ?fndS34fx=0      the layered explosion (flash / bloom / shockwave ring / debris / embers / smoke / light pool) -> a plain fndS32b boom only
//   ?fndS34drop=0    no flask drops (elites / rare kills from stage 2) and no shrine refill
//   ?fndS34card=0    no flask cards in the pick screen (new types + upgrades)
//   ?fndS34hud=0     no charge pips by the MP bar
//   ?fndS34snd=0     no ElevenLabs flask sounds (game sounds only)
//   ?fndS34hint=0    no first-time hint / controls line
// Controls: T throws the flask you carry, B swaps type (when you own more than one). Pad: D-PAD DOWN throws, hold it to swap (not when quick-turn is on the D-pad).
// 30 mana a throw. 2 charges at the start of a run, max 2 (+1 per BANDOLIER card, up to 4). Refill: elites / rare kills and shrines, stage 2 on only.
// Damage scales with the stage's enemy health (stage HP multiplier x a roster factor 1-2.2); bosses take 35%, the stage-1 boss takes nothing.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS34');
  const K = {}; for (const k of ['fx', 'drop', 'card', 'hud', 'snd', 'hint']) K[k] = !off && !z('fndS34' + k);
  const M = window.FNDS34 = { on: !off, k: K, n: {}, err: [], v: 'fndS34a', st: { thrown: 0, hits: 0, kills: 0, trashDmg: 0, bossDmg: 0, bossRaw: 0, heal: 0 } };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 30) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const now = () => performance.now() / 1000;
  const R = (a, b) => a + Math.random() * (b - a);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const playing = () => typeof G !== 'undefined' && G.state === 'play' && !G.paused && typeof RUN !== 'undefined' && RUN.on && !RUN.hub && typeof P !== 'undefined' && P.hp > 0;
  const q = () => (typeof GFX !== 'undefined' ? GFX.q : 2), qs = () => q() >= 2 ? 1 : q() === 1 ? 0.5 : 0.25;

  // ---------------------------------------------------------------- the four flasks
  const MANA = 30;
  const T = {
    holy:  { n: 'HOLY WATER',  c: [255, 220, 130], c2: [185, 228, 255], dmg: 170, rad: 3.2, undead: 1.6, pool: { dur: 3, rad: 1.9, tick: 8 }, desc: 'A room-clearing burst. x1.6 vs the undead, leaves a burning holy pool.' },
    fire:  { n: 'FIRE VIAL',   c: [255, 140, 40],  c2: [255, 230, 120], dmg: 105, rad: 2.9, pool: { dur: 5, rad: 2.6, tick: 14 }, desc: 'Bursts into a sea of flame that burns for 5 s.' },
    frost: { n: 'FROST SIGIL', c: [90, 190, 255], c2: [200, 245, 255], dmg: 70,  rad: 3.0, shatter: 140, freeze: 1.6, desc: 'Freezes everything in the blast solid, then shatters them.' },
    blood: { n: 'BLOOD BOMB',  c: [255, 40, 70],   c2: [255, 150, 160], dmg: 150, rad: 2.8, steal: 0.25, cap: 40, desc: 'A dark burst that bleeds them. You drink a quarter of the damage.' },
  };
  M.T = T; M.MANA = MANA;
  const UNDEAD = /zombie|ghoul|wight|wraith|thrall|wisp|skelet|ghost|lich|revenant|cantor|abbess|bastion|royalguard|arbalest|vknight/;
  // first boss stays exactly as hard: grenades skip the stage-1 boss (no damage, no freeze); other bosses take 35%
  const bossMul = e => !(e.d && e.d.boss) ? 1 : (typeof RUN !== 'undefined' && RUN.stage === 1 && !RUN.cfg?.endless ? 0 : 0.35);
  M.bossMul = e => bossMul(e);
  const isUndead = e => e.d && (e.d.mat === 'bone' || e.d.mat === 'ecto' || UNDEAD.test(e.type || ''));

  // per-run state (lives on RUN, so it carries across stages and resets on a new run)
  function S() {
    if (typeof RUN === 'undefined' || !RUN.on) return null;
    if (!RUN.s34 || RUN.s34.seed !== RUN.seed) RUN.s34 = { seed: RUN.seed, ch: 2, max: 2, own: ['holy'], cur: 'holy', rad: 1, ling: 0, band: 0, wide: 0, shr: -1 };
    return RUN.s34;
  }
  M.S = S;
  // damage scale: the level's median trash health vs stage 1 (cached per level)
  let lvKey = null, lvS = 1;
  function scale() {
    if (typeof LEVEL === 'undefined' || !LEVEL) return 1;
    if (lvKey === LEVEL) return lvS;
    // the level's roster health: median of every non-boss maxhp in the level (elites counted at their base, /1.7), so it does not depend on what is alive
    const hp = []; for (const e of (G.enemies || [])) if (e.d && !e.d.boss && e.maxhp > 0) hp.push(e.maxhp / (e.elite ? 1.7 : 1));
    if (hp.length < 6) return Math.max(1, lvS);
    hp.sort((a, b) => a - b); const ch = (RUN.cfg && RUN.cfg.hp) || 1, base = ch / 1.07, ros = cl(hp[hp.length >> 1] / ch / 54, 1, 2.2); lvS = cl(base * ros, 1, 14); lvKey = LEVEL; M.scale = lvS; M.scaleParts = [base, ros]; return lvS;
  }

  // ---------------------------------------------------------------- art (12x16 pixel flasks / sigil, embedded)
  const ART = {"s34_holy": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAArElEQVR4nGNkQAMaUjr/kfk3nl1hROYzoWtgYGBgyPMSYMjzEsAmhV0DPoBiHbpzcDkLBWhI6fy/8/r////////HZgDlTtpy8TLDrjcIsUnOuihOYsKnmIGBgSFv72UUvzEhK1YWQSjMVL6MVROKH6bfQFUMozdsfQ5XA9eA7JTpd3VRaGTAgiGCBJBNxrABXRKb6QwMSMGqIaXzX65oF1ZFj/rc4EFLedIgBACwU0t7Fk3y/QAAAABJRU5ErkJggg==", "s34_fire": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAvUlEQVR4nGNkQAM6QgL/kflX3n1gROYzoWtgYGBgcDKRYHAykcAmhV0DPoBiHbpzcDkLBegICfz//+zE////n/3HZgDJTsJu+jQNOEa3hQlZ8eUrOxgYNiSgGHK5RQLFb0woiiXlECqjArBqQvXDdCcMxQwMDAwnl73BdBK6UxhuHMHQiGkDzPQbR7CajqIBLrFsAwPDuTcMDOfeMJz0mYNhHjwGdYQE/s/RYsFQwMDAwJBy7Q88tilPGoQAAGR3UEKZR1g8AAAAAElFTkSuQmCC", "s34_frost": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAw0lEQVR4nM1SsRGDMAx83WUEZwengDHMBsxCJoAhmCAbwBhQhB3CDp8CyycbmnTRnQu99HrJkqAw5wOtv2+zWF/KxM97wnM9sL4C7o/mTHQ+kCS75XjOBzofkk8eGADclPRcgbFtsG+zdAsJAEMt4nwgXlPes1ZVTCtf5SQFW7mvImiUAOQtdQupiXZoS8wIQy2CQkGJQy1JPRGcD4zSZSun3ZwGt0OXsaTQV0D8Po5tk+bS2Bjzft50didX/Za39If2BS2nlOi/elQmAAAAAElFTkSuQmCC", "s34_blood": "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAvElEQVR4nGNkQANyHDz/kfmPfnxhROYzoWtgYGBgsDFRY7AxUcMmhV0DPoBiHbpzcDkLBchx8Pz/f+LE//8fPvzHZgDJTsJq+gkRDThGt4UJWfHDA3sYTvokoBiyikcGxW9MyIoZNDTgCs1TorBqQvHDSRULDMUMDAwMy968wXQSzCnIitE1YtjAwMDAcHLOMjg7v2MSiukMDAwMLMjWRomIYGhCB/AYlOPg+R/wgwOrog0cP+CxTXnSIAQAsYBK/F5Xr+MAAAAASUVORK5CYII="};
  let artN = 0;
  poll(() => {
    if (typeof Engine === 'undefined' || !Engine.tex || !Engine.imgs) return false;
    for (const n in ART) { const im = new Image(); im.onload = () => { try { for (const [k, s] of [[n, 1], ['s34c_' + n.slice(4), 4]]) { const c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height); Engine.imgs[k] = c; Engine.tex[k] = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }; } artN++; M.art = artN; } catch (e) { fail('art', e); } }; im.src = 'data:image/png;base64,' + ART[n]; }
    return true;
  });

  // ---------------------------------------------------------------- sounds (ElevenLabs, lazy, own bus)
  let A = null, sndLoad = 0;
  function graph() { if (A) return A; if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.master) return null; A = { ctx: SFX.ctx, buf: {} }; A.bus = A.ctx.createGain(); A.bus.gain.value = 1; A.bus.connect(SFX.sfxBus || SFX.master); return A; }
  function loadSnd() {
    if (sndLoad || !graph()) return; sndLoad = 1;
    const go = () => { const SS = window.FNDS34S || {}; for (const n of Object.keys(SS)) { try { const b = atob(SS[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); A.ctx.decodeAudioData(u.buffer, x => { A.buf[n] = x; }, () => { }); } catch (e) { } } };
    if (window.FNDS34S) { go(); return; }
    const s = document.createElement('script'); s.src = 'js/fnds34snd.js?v=fndS34a'; s.onload = go; s.onerror = () => fail('snd', 'load'); document.head.appendChild(s);
  }
  function snd(n, v, fb) {
    try { if (!K.snd || !graph()) { if (fb && typeof SFX !== 'undefined') SFX.play(fb, 0.8); return; } loadSnd(); const b = A.buf[n]; if (!b) { if (fb) SFX.play(fb, 0.8); return; }
      const s = A.ctx.createBufferSource(); s.buffer = b; const g = A.ctx.createGain(); g.gain.value = v == null ? 0.7 : v; s.connect(g); g.connect(A.bus); s.start(); cnt('snd_' + n); } catch (e) { fail('snd', e); }
  }
  M.snd = snd;
  poll(() => { if (typeof SFX === 'undefined' || !SFX.ctx) return false; if (K.snd) loadSnd(); return true; }, 1500);

  // ---------------------------------------------------------------- flight, explosions, pools
  const PR = [], FX = [], POOLS = [], LATE = [];
  M.PR = PR; M.FX = FX; M.POOLS = POOLS;
  function msg(a, b, c) { try { toast(a, b || '', c || '#c8d8ff', 1.6); } catch (e) { } }
  let lastNo = 0;
  function throwIt() {
    if (!playing()) return false; const s = S(); if (!s) return false;
    if (s.ch <= 0) { if (now() - lastNo > 1.2) { lastNo = now(); msg('NO SPELL FLASKS', RUN.stage >= 2 ? 'Elites and shrines refill them.' : 'Elites and shrines refill them, from stage 2.'); try { SFX.play('clink', 0.5); } catch (e) { } } cnt('noCharge'); return false; }
    if (P.mana < MANA) { if (now() - lastNo > 1.2) { lastNo = now(); msg('NOT ENOUGH MANA', MANA + ' mana to throw a flask.', '#9fd0ff'); } cnt('noMana'); return false; }
    P.mana -= MANA; s.ch--;
    const a = (typeof aimVec === 'function') ? aimVec() : { x: Math.cos(P.ang), y: Math.sin(P.ang), z: 0 };
    const ez = (typeof eyeZ === 'function') ? eyeZ() : P.z + 0.62, sp = 9.5;
    PR.push({ ty: s.cur, x: P.x + a.x * 0.45, y: P.y + a.y * 0.45, z: ez - 0.12, vx: a.x * sp, vy: a.y * sp, vz: a.z * sp + 2.6, t: 0, tr: [] });
    M.st.thrown++; cnt('throw_' + s.cur); snd('s34_throw', 0.55, 'whoosh');
    try { P.kick += -3; } catch (e) { }
    return true;
  }
  M.throwIt = throwIt;
  function cycle() { const s = S(); if (!s || s.own.length < 2) return; s.cur = s.own[(s.own.indexOf(s.cur) + 1) % s.own.length]; msg(T[s.cur].n, 'Next throw: ' + T[s.cur].n.toLowerCase(), rgbs(T[s.cur].c)); try { SFX.play('clink', 0.4); } catch (e) { } cnt('cycle'); }
  M.cycle = cycle;
  const rgbs = c => 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  const RG = c => (typeof RGB === 'function' ? RGB(c[0], c[1], c[2]) : c);

  function updProj(dt) {
    for (let i = PR.length - 1; i >= 0; i--) {
      const p = PR[i]; p.t += dt; let hit = p.t > 2.5;
      const n = 3;
      for (let k = 0; k < n && !hit; k++) {
        const h = dt / n; p.vz -= 12 * h; const nx = p.x + p.vx * h, ny = p.y + p.vy * h, nz = p.z + p.vz * h;
        const f = floorAt(nx, ny);
        if (f > nz) { hit = true; if (f > p.z + 0.4) { p.x -= p.vx * h * 0.6; p.y -= p.vy * h * 0.6; } else { p.x = nx; p.y = ny; p.z = f + 0.05; } break; }
        p.x = nx; p.y = ny; p.z = nz;
        for (const e of G.enemies) { if (!e.alive || e.hidden) continue; if (Math.hypot(e.x - p.x, e.y - p.y) < (e.r || 0.3) + 0.25 && p.z > e.z - 0.2 && p.z < e.z + (e.h || 1) + 0.25) { hit = true; break; } }
      }
      p.tr.push(p.x, p.y, p.z); if (p.tr.length > 30) p.tr.splice(0, 3);
      if (hit) { PR.splice(i, 1); explode(p.x, p.y, Math.max(p.z, floorAt(p.x, p.y) + 0.1), p.ty); }
    }
  }

  function hitAll(x, y, z, ty, rad, mul, o2) {
    const D = T[ty], sc = scale(); const hits = [];
    for (const e of G.enemies) {
      if (!e.alive || e.hidden) continue;
      const d = Math.hypot(e.x - x, e.y - y); if (d > rad + (e.r || 0.3) || Math.abs((e.z || 0) - z) > 2.6) continue;
      if (typeof losTo === 'function' && d > 0.6 && !losTo(x, y, e.x, e.y)) continue;
      let dm = D.dmg * sc * mul * (1 - 0.3 * cl(d / rad, 0, 1));
      if (D.undead && isUndead(e)) dm *= D.undead;
      const boss = !!(e.d && e.d.boss), bm = bossMul(e); if (!bm) { cnt('boss1skip'); continue; }
      dm *= bm;
      const hp0 = e.hp;
      try { damageEnemy(e, dm, Object.assign({ src: 's34', heavy: true, kb: 3.2, col: rgbs(D.c2), interrupt: true }, o2 || {})); } catch (er) { fail('dmg', er); }
      const dealt = Math.max(0, hp0 - Math.max(0, e.hp));
      if (boss) { M.st.bossDmg += dealt; M.st.bossRaw += dealt / 0.35; } else M.st.trashDmg += dealt;
      M.st.hits++; if (!e.alive) M.st.kills++;
      hits.push({ e, dealt });
    }
    return hits;
  }

  function explode(x, y, z, ty) {
    const s = S() || { rad: 1, ling: 0 }, D = T[ty], rad = D.rad * s.rad;
    cnt('boom_' + ty); M.lastBoom = { x, y, z, ty, t: now() };
    fxBurst(x, y, z, ty, rad);
    snd('s34_' + ty, 0.85, 'gib');
    const hits = hitAll(x, y, z, ty, rad, 1);
    if (ty === 'blood') { let dealt = 0; for (const h of hits) { dealt += h.dealt; if (h.e.alive) { h.e.bleedT = Math.max(h.e.bleedT || 0, 3); h.e.bleed = Math.max(h.e.bleed || 1, 2); } } const hl = Math.min(D.cap, dealt * D.steal); if (hl > 0) { P.hp = Math.min(P.maxhp, P.hp + hl); M.st.heal += hl; try { dmgNum(P.x + Math.cos(P.ang) * 0.6, P.y + Math.sin(P.ang) * 0.6, P.z + 1.0, '+' + Math.round(hl), '#ff6070'); } catch (e) { } } }
    if (ty === 'fire') for (const h of hits) if (h.e.alive) h.e.burnT = Math.max(h.e.burnT || 0, 3);
    if (ty === 'frost') { const fz = []; for (const h of hits) if (h.e.alive) { h.e.iceT = Math.max(h.e.iceT || 0, h.e.d.boss ? 0.5 : D.freeze); h.e.chill = 0; fz.push(h.e); } LATE.push({ t: 1.2, f: () => shatter(x, y, z, fz, rad) }); }
    const ling = s.ling ? 1.6 : 1;
    if (D.pool) POOLS.push({ x, y, z: floorAt(x, y), ty, rad: D.pool.rad * s.rad, dur: D.pool.dur * ling, t: 0, tk: 0, tick: D.pool.tick });
    else if (s.ling) POOLS.push({ x, y, z: floorAt(x, y), ty, rad: rad * 0.7, dur: 3, t: 0, tk: 0, tick: ty === 'blood' ? 9 : 5 });
  }
  M.explode = explode;
  function shatter(x, y, z, list, rad) {
    const D = T.frost, sc = scale(); let n = 0;
    for (const e of list) { if (!e.alive || !bossMul(e)) continue; e.iceT = 0; e.shattered = true; let dm = D.shatter * sc * bossMul(e); const hp0 = e.hp;
      try { damageEnemy(e, dm, { src: 's34', heavy: true, kb: 2, col: '#e0f6ff' }); } catch (er) { fail('sh', er); }
      const dealt = Math.max(0, hp0 - Math.max(0, e.hp)); if (e.d.boss) { M.st.bossDmg += dealt; M.st.bossRaw += dealt / 0.35; } else M.st.trashDmg += dealt; if (!e.alive) M.st.kills++;
      shards(e.x, e.y, e.z + (e.h || 1) * 0.5, 1); n++; }
    if (n) { try { SFX.play('clink', 0.9); } catch (e) { } FX.push({ x, y, z, ty: 'frost', rad: rad * 0.8, t: 0, dur: 0.5, k: 'ring' }); G.shake += 3; cnt('shatter'); }
  }
  function shards(x, y, z, m) { const n = Math.round(14 * qs() * m) + 2; for (let i = 0; i < n; i++) addP({ k: 'spark', x, y, z, vx: R(-3.2, 3.2), vy: R(-3.2, 3.2), vz: R(1, 4.2), size: R(0.03, 0.065), col: RG(i % 2 ? [200, 240, 255] : [255, 255, 255]), life: R(0.35, 0.7) }); }

  // the layered blast: flash -> bloom -> shockwave ring -> debris + embers -> smoke -> floor light pool (+ a type flourish)
  function fxBurst(x, y, z, ty, rad) {
    const D = T[ty], sc = qs();
    try { G.shake += 9; G.hitstop = Math.max(G.hitstop || 0, 0.06); } catch (e) { }
    if (window.FNDS32B && FNDS32B.boom) try { FNDS32B.boom(x, y, z + 0.2, D.c, 1.6); } catch (e) { }
    if (!K.fx) return;
    FX.push({ x, y, z, ty, rad, t: 0, dur: 1.1, k: 'blast' });
    const C = RG(D.c), C2 = RG(D.c2), W = RG([255, 250, 235]), SM = RG(ty === 'holy' ? [200, 200, 215] : ty === 'frost' ? [210, 235, 250] : [60, 52, 58]);
    for (let i = 0; i < Math.round(36 * sc); i++) { const a = R(0, 6.283), v = R(2, 6.5); addP({ k: 'spark', x, y, z: z + 0.15, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(1.2, 5.5), size: R(0.03, 0.06), col: i % 4 ? C : W, life: R(0.35, 0.8) }); }
    for (let i = 0; i < Math.round(20 * sc); i++) addP({ k: 'ember', x: x + R(-0.5, 0.5), y: y + R(-0.5, 0.5), z: z + 0.2, vx: R(-1.6, 1.6), vy: R(-1.6, 1.6), vz: R(0.8, 2.4), size: R(0.03, 0.06), col: i % 2 ? C : C2, life: R(0.7, 1.5) });
    for (let i = 0; i < Math.max(2, Math.round(10 * sc)); i++) addP({ k: 'smoke', x: x + R(-0.6, 0.6), y: y + R(-0.6, 0.6), z: z + R(0.1, 0.6), vx: R(-0.6, 0.6), vy: R(-0.6, 0.6), vz: R(0.25, 0.8), size: R(0.2, 0.38), col: SM, life: R(0.9, 1.6) });
    // debris: glass shards (flask) / ice (sigil), heavy and bouncing low
    for (let i = 0; i < Math.round(16 * sc); i++) { const a = R(0, 6.283), v = R(1.5, 4); addP({ k: 'spark', x, y, z: z + 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(2, 4), size: R(0.045, 0.08), col: RG(ty === 'frost' ? [235, 250, 255] : [230, 240, 255]), life: R(0.5, 0.9) }); }
    if (ty === 'blood' && typeof spray === 'function') try { spray(x, y, z + 0.3, 0, 0, 0.8, Math.round(70 * sc) + 10, 5, Math.PI, 'flesh', 1.4); for (let i = 0; i < 6 && typeof paintFloor === 'function'; i++) paintFloor(x + R(-rad * 0.6, rad * 0.6), y + R(-rad * 0.6, rad * 0.6), R(0.2, 0.5), 200); } catch (e) { }
    if (ty === 'frost') shards(x, y, z + 0.3, 2);
    if (ty === 'holy') for (let i = 0; i < Math.round(24 * sc); i++) addP({ k: 'ember', x: x + R(-rad * 0.7, rad * 0.7), y: y + R(-rad * 0.7, rad * 0.7), z: z + R(0, 0.3), vx: 0, vy: 0, vz: R(1.2, 2.6), size: R(0.03, 0.05), col: RG(i % 2 ? [255, 240, 180] : [190, 230, 255]), life: R(0.9, 1.6) });
  }
  M.fxBurst = fxBurst;

  function updPools(dt) {
    for (let i = LATE.length - 1; i >= 0; i--) { LATE[i].t -= dt; if (LATE[i].t <= 0) { const f = LATE[i].f; LATE.splice(i, 1); try { f(); } catch (e) { fail('late', e); } } }
    for (let i = FX.length - 1; i >= 0; i--) { FX[i].t += dt; if (FX[i].t > FX[i].dur) FX.splice(i, 1); }
    for (let i = POOLS.length - 1; i >= 0; i--) {
      const p = POOLS[i]; p.t += dt; p.tk += dt; if (p.t > p.dur) { POOLS.splice(i, 1); continue; }
      const D = T[p.ty];
      if (p.tk >= 0.5) { p.tk -= 0.5; const sc = scale();
        for (const e of G.enemies) { if (!e.alive || e.hidden) continue; if (Math.hypot(e.x - p.x, e.y - p.y) > p.rad + (e.r || 0.3) || Math.abs((e.z || 0) - p.z) > 1.5) continue;
          if (!bossMul(e)) continue; let dm = p.tick * sc * bossMul(e); if (D.undead && isUndead(e)) dm *= D.undead; const hp0 = e.hp;
          try { damageEnemy(e, dm, { dot: true, src: p.ty === 'fire' ? 'burn' : 's34', col: rgbs(D.c2) }); } catch (er) { fail('pool', er); }
          const dealt = Math.max(0, hp0 - Math.max(0, e.hp)); if (e.d.boss) { M.st.bossDmg += dealt; M.st.bossRaw += dealt / 0.35; } else M.st.trashDmg += dealt; if (!e.alive) M.st.kills++;
          if (p.ty === 'fire' && e.alive) e.burnT = Math.max(e.burnT || 0, 1); if (p.ty === 'frost' && e.alive) e.chillT = Math.max(e.chillT || 0, 0.8);
          if (p.ty === 'blood' && dealt > 0) { const hl = Math.min(3, dealt * 0.1); P.hp = Math.min(P.maxhp, P.hp + hl); M.st.heal += hl; } }
      }
      if (Math.random() < dt * 14 * qs()) { const a = R(0, 6.283), r = Math.sqrt(Math.random()) * p.rad; addP({ k: 'ember', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z: p.z + 0.05, vx: 0, vy: 0, vz: R(0.6, 1.6), size: R(0.03, 0.05), col: RG(Math.random() < 0.5 ? D.c : D.c2), life: R(0.5, 1.0) }); }
    }
  }

  // ---------------------------------------------------------------- sprites (trail, flask, blast layers, pools)
  poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { if (S0 && S0.push && (PR.length || FX.length || POOLS.length)) draw(S0); } catch (e) { fail('cs', e); }
      return S0;
    };
    cp(_cs, collectSprites); return true;
  });
  function draw(S0) {
    const t = (typeof G !== 'undefined' ? G.t : now()), lv = q();
    for (const p of PR) {
      const D = T[p.ty], tr = p.tr, n = tr.length / 3;
      for (let i = 0; i < n; i += (lv >= 2 ? 1 : 2)) { const k = i / n, w = 0.08 + 0.2 * k; S0.push({ tex: 'glow_w', x: tr[i * 3], y: tr[i * 3 + 1], z: tr[i * 3 + 2] - w / 2, w, h: w, add: true, alpha: 0.55 * k, lit: false, tint: [D.c[0], D.c[1], D.c[2], 1] }); }
      S0.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z - 0.3, w: 0.6, h: 0.6, add: true, alpha: 0.55, lit: false, tint: [D.c[0], D.c[1], D.c[2], 1] });
      const bob = ((p.t * 14) | 0) % 2; S0.push({ tex: 's34_' + p.ty, x: p.x, y: p.y, z: p.z - 0.13, w: bob ? 0.2 : 0.17, h: 0.27, lit: false, glow: 0.4 });
    }
    for (const f of FX) {
      const D = T[f.ty], a = f.t / f.dur, c = D.c, c2 = D.c2;
      if (f.k === 'blast') {
        if (f.t < 0.1) { const w = (0.9 + f.t * 12) * Math.min(1.3, f.rad / 2.6); S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z + 0.3 - w / 2, w, h: w, add: true, alpha: 0.85 * (1 - f.t / 0.1), lit: false, tint: [255, 252, 240, 1] }); }
        if (f.t < 0.7) { const b = f.t / 0.7, w = f.rad * (1.1 + b * 1.1); S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z + 0.35 - w / 2, w, h: w, add: true, alpha: Math.pow(1 - b, 1.5), lit: false, tint: [c[0], c[1], c[2], 1] }); S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z + 0.4 - w * 0.25, w: w * 0.5, h: w * 0.5, add: true, alpha: 0.9 * (1 - b), lit: false, tint: [c2[0], c2[1], c2[2], 1] }); }
        if (f.t < 0.45) ring(S0, f, f.rad * (0.15 + 0.85 * Math.sqrt(f.t / 0.45)), 1 - f.t / 0.45, lv);
        { const w = f.rad * 2.2; S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: floorAt(f.x, f.y) + 0.02, w, h: 0.35, add: true, alpha: 0.6 * (1 - a), lit: false, tint: [c[0], c[1], c[2], 1] }); }
        if (f.ty === 'holy' && f.t < 0.8) { const b = f.t / 0.8; S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z, w: 0.7 * (1 - b * 0.5), h: 3.2 + b * 1.5, add: true, alpha: 0.75 * (1 - b), lit: false, tint: [255, 245, 210, 1] }); }
        if (f.t < 0.55) { const b = f.t / 0.55, al = (f.ty === 'fire' ? 0.45 : 0.75) * (1 - b); for (let j = 0; j < (lv >= 1 ? 3 : 1); j++) { const w = f.rad * (0.9 + 0.5 * b) * (1 - j * 0.2); S0.push({ tex: 'glow_w', x: f.x, y: f.y, z: f.z + 0.1 + j * 0.55 + b * 0.4 - w / 2 + 0.3, w, h: w, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] }); } }
        core(S0, f, lv);
      } else if (f.k === 'ring') ring(S0, f, f.rad * (0.2 + 0.8 * a), 1 - a, lv);
    }
    for (const p of POOLS) {
      const D = T[p.ty], fa = Math.min(1, p.t / 0.2) * Math.min(1, (p.dur - p.t) / 0.6), fl = 1 + 0.07 * Math.sin(t * 9 + p.x);
      S0.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z + 0.02, w: p.rad * 2.1 * fl, h: 0.3, add: true, alpha: 0.55 * fa, lit: false, tint: [D.c[0], D.c[1], D.c[2], 1] });
      S0.push({ tex: 'glow_w', x: p.x, y: p.y, z: p.z, w: p.rad * 1.4, h: 0.9, add: true, alpha: 0.25 * fa, lit: false, tint: [D.c2[0], D.c2[1], D.c2[2], 1] });
      const n = lv >= 2 ? 9 : lv === 1 ? 5 : 3;
      for (let i = 0; i < n; i++) { const a = i * 2.399 + p.x, r = p.rad * Math.sqrt((i + 0.5) / n), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
        if (p.ty === 'fire' || p.ty === 'holy') { const fi = ((t * 12 + i * 1.3) | 0) % 4, h = (p.ty === 'fire' ? 0.5 : 0.32) * fa * (1 + 0.15 * Math.sin(t * 11 + i)); if (Engine.tex['flame' + fi]) S0.push({ tex: 'flame' + fi, x, y, z: p.z, w: h * 0.6, h, lit: false, glow: 0.4, tint: p.ty === 'holy' ? [170, 220, 255, 0.55] : undefined }); }
        else S0.push({ tex: 'glow_w', x, y, z: p.z + 0.05, w: 0.35, h: 0.35, add: true, alpha: 0.4 * fa, lit: false, tint: [D.c2[0], D.c2[1], D.c2[2], 1] });
      }
    }
  }
  // type cores: fire = a rolling ball of flame, frost = ice spikes that hold until the shatter, blood = a dark red cloud, holy = gold motes ring
  function core(S0, f, lv) {
    const D = T[f.ty], n = lv >= 2 ? 12 : lv === 1 ? 7 : 4, t = f.t, fz = floorAt(f.x, f.y);
    if (f.ty === 'fire' && t < 0.75) { const b = t / 0.75; for (let i = 0; i < n; i++) { const a = i * 2.399, r = f.rad * 0.55 * Math.sqrt((i + 0.5) / n) * (0.4 + b), h = (0.9 + 0.6 * b) * (1 - b * 0.6), fi = ((t * 14 + i) | 0) % 4; if (Engine.tex['flame' + fi]) S0.push({ tex: 'flame' + fi, x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz + b * 0.6 * ((i % 3) / 2), w: h * 0.7, h, lit: false, glow: 0.6 }); } }
    if (f.ty === 'frost' && t < 1.1) { const up = Math.min(1, t / 0.08), fade = t > 0.9 ? 1 - (t - 0.9) / 0.2 : 1; for (let i = 0; i < n; i++) { const a = i * 2.399 + 0.5, r = f.rad * 0.6 * Math.sqrt((i + 0.5) / n), h = (0.5 + 0.5 * ((i * 7) % 5) / 4) * up; S0.push({ tex: 'glow_w', x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz, w: 0.22, h: h * 1.6, add: true, alpha: 1.0 * fade, lit: false, tint: [140, 215, 255, 1] }); S0.push({ tex: 'glow_w', x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz + 0.05, w: 0.1, h: h * 1.3, add: true, alpha: 0.9 * fade, lit: false, tint: [255, 255, 255, 1] }); S0.push({ tex: 'glow_w', x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz + h * 0.5, w: 0.3, h: 0.3, add: true, alpha: 0.5 * fade, lit: false, tint: [255, 255, 255, 1] }); } }
    if (f.ty === 'blood' && t < 0.9) { const b = t / 0.9; for (let i = 0; i < Math.ceil(n / 2); i++) { const a = i * 2.399, r = f.rad * 0.4 * b, w = f.rad * (0.5 + b * 0.5); S0.push({ tex: 'glow_w', x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz + 0.2 + b * 0.5, w, h: w * 0.8, add: true, alpha: 0.85 * (1 - b), lit: false, tint: [255, 30, 60, 1] }); } }
    if (f.ty === 'holy' && t < 0.9) { const b = t / 0.9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * 2, r = f.rad * (0.3 + 0.6 * b); S0.push({ tex: 'glow_w', x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz + 0.3 + b * 1.4, w: 0.5, h: 0.5, add: true, alpha: 1.0 * (1 - b), lit: false, tint: [255, 230, 150, 1] }); } }
  }
  function ring(S0, f, r, al, lv) {
    const D = T[f.ty], n = lv >= 2 ? 18 : lv === 1 ? 11 : 7, fz = floorAt(f.x, f.y) + 0.15;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; S0.push({ tex: 'glow_w', x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, z: fz, w: 0.55, h: 0.4, add: true, alpha: 0.75 * al, lit: false, tint: [D.c2[0], D.c2[1], D.c2[2], 1] }); }
  }

  // ---------------------------------------------------------------- per-frame (play only: rides updatePickups), input, refills
  let padPrev = false, padT = 0, padCyc = false;
  function padTick(dt) {
    try { if (typeof PADCFG !== 'undefined' && PADCFG.turn === 'DPAD') return; const l = navigator.getGamepads ? navigator.getGamepads() : []; let dn = false;
      for (const g of l) if (g && g.connected && g.buttons && g.buttons[13] && (g.buttons[13].pressed || g.buttons[13].value > 0.5)) dn = true;
      if (dn) { padT += dt; if (!padCyc && padT > 0.45) { padCyc = true; cycle(); } }
      else { if (padPrev && !padCyc) throwIt(); padT = 0; padCyc = false; }
      padPrev = dn; } catch (e) { }
  }
  function shrineTick() {
    if (!K.drop) return; const s = S(); if (!s || !RUN.exp || !RUN.exp.shrine) return; const n = Object.keys(RUN.exp.shrine).length;
    if (s.shr < 0) { s.shr = n; return; }
    if (n > s.shr) { s.shr = n; if (RUN.stage >= 2 && s.ch < s.max) { s.ch++; msg('SPELL FLASK +1', 'The shrine refills a flask.', '#b8e0ff'); cnt('shrineRefill'); } }
  }
  let hinted = false;
  function hintTick() {
    if (hinted || !K.hint) return; hinted = true;
    try { let key = 'fnds34_hint'; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && /tu_save$/.test(k)) { key = k.replace(/tu_save$/, 'fnds34_hint'); break; } }
      if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) { }
    setTimeout(() => { try { const pad = G.inputMode === 'pad'; toast('SPELL FLASKS', (pad ? 'D-PAD DOWN' : ((codeOf(AT) && window.OPT) ? OPT.keyName(codeOf(AT)) : 'T')) + ' throws holy water (' + MANA + ' mana). Two charges - it clears a room.', '#b8e0ff', 6); cnt('hint'); } catch (e) { } }, 9000);
  }
  poll(() => {
    if (typeof updatePickups !== 'function') return false;
    const _up = updatePickups;
    updatePickups = function (dt) {
      const r = _up.apply(this, arguments);
      try { if (typeof RUN !== 'undefined' && RUN.on && !RUN.hub) { S(); updProj(dt); updPools(dt); padTick(dt); shrineTick(); hintTick(); if (G.time > 2) scale(); } } catch (e) { fail('up', e); }
      return r;
    };
    cp(_up, updatePickups); return true;
  });
  // keys: two rebindable rows in SETTINGS > KEYS (OPT.ACTS); a key some other action already uses wins over the flask default
  const AT = ['s34throw', 'THROW SPELL FLASK', 'KeyT'], AS = ['s34swap', 'SWAP SPELL FLASK', 'KeyB'];
  poll(() => { if (!window.OPT || !OPT.ACTS) return false; if (!OPT.ACTS.some(a => a[0] === AT[0])) OPT.ACTS.push(AT, AS); return true; });
  function codeOf(a) { try { if (window.OPT && OPT.bindOf) { const c = OPT.bindOf(a); if (OPT.ACTS.some(x => x !== a && x[0] !== AT[0] && x[0] !== AS[0] && OPT.bindOf(x) === c)) return null; return c; } } catch (e) { } return a[2]; }
  M.codeOf = codeOf; M.AT = AT; M.AS = AS;
  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || (window.OPT && OPT.open)) return;
    if (e.code === codeOf(AT)) { if (playing()) throwIt(); }
    else if (e.code === codeOf(AS)) { if (playing()) cycle(); }
  });

  // ---------------------------------------------------------------- drops (stage 2 on: ~2.5% of kills, 30% of elites) + the flask pickup
  poll(() => {
    if (typeof PICK === 'undefined' || typeof killEnemy !== 'function' || typeof mkPickup !== 'function') return false;
    PICK.s34flask = { tex: 's34_holy', h: 0.34, gc: [150, 215, 255], f(p) { const s = S(); if (!s || s.ch >= s.max) return false; s.ch++; toast('SPELL FLASK +1', s.ch + ' / ' + s.max + ' charges', '#b8e0ff', 1.6); cnt('pickFlask'); return true; } };
    if (!K.drop) return true;
    const _ke = killEnemy;
    killEnemy = function (e) {
      const was = e && e.alive; const r = _ke.apply(this, arguments);
      try { if (was && RUN.on && !RUN.hub && RUN.stage >= 2 && e.d && !e.d.boss && !e.summoned && Math.random() < (e.elite ? 0.30 : 0.025)) { G.pickups.push(mkPickup('s34flask', e.x, e.y)); cnt('drop'); } } catch (er) { fail('ke', er); }
      return r;
    };
    cp(_ke, killEnemy); return true;
  });

  // ---------------------------------------------------------------- pick cards (stage 2 on): new flasks + upgrades
  function cards() {
    const s = S(); if (!s) return [];
    const L = [];
    for (const ty of ['fire', 'frost', 'blood']) if (!s.own.includes(ty)) L.push({ id: 's34_' + ty, kind: 'RELIC', r: 'rare', name: T[ty].n, icon: 's34c_' + ty, desc: T[ty].desc + ' Your throw becomes this (B swaps). +1 flask.', ok: () => true, take() { s.own.push(ty); s.cur = ty; s.ch = Math.min(s.max, s.ch + 1); cnt('take_' + ty); } });
    if (s.wide < 2) L.push({ id: 's34_wide', kind: 'RELIC', r: 'common', name: 'WIDE FLASK', icon: 's34c_' + s.cur, desc: 'Spell flask blasts and pools reach 25% further.', ok: () => true, take() { s.wide++; s.rad = 1 + 0.25 * s.wide; cnt('take_wide'); } });
    if (s.band < 2) L.push({ id: 's34_band', kind: 'RELIC', r: 'rare', name: 'BANDOLIER', icon: 's34c_' + s.cur, desc: 'Carry one more spell flask (and gain it now).', ok: () => true, take() { s.band++; s.max++; s.ch++; cnt('take_band'); } });
    if (!s.ling) L.push({ id: 's34_ling', kind: 'RELIC', r: 'rare', name: 'LINGERING RITE', icon: 's34c_' + s.cur, desc: 'Flask pools last 60% longer; frost and blood leave a pool too.', ok: () => true, take() { s.ling = 1; cnt('take_ling'); } });
    return L;
  }
  M.cards = cards;
  if (K.card) poll(() => {
    if (typeof rollChoices !== 'function') return false;
    const _rc = rollChoices;
    rollChoices = function (mini) {
      const out = _rc.apply(this, arguments);
      try {
        if (mini || !out || !out.length || !RUN || !RUN.on || RUN.stage < 2) return out;
        if (out.some(u => u && /^s34_/.test(u.id || ''))) return out;
        const L = cards(); if (!L.length || Math.random() > 0.4) return out;
        const ri = out.findIndex(u => u && u.kind === 'RELIC' && u.r !== 'legendary'); if (ri < 0) return out;
        out[ri] = L[(Math.random() * L.length) | 0]; cnt('cardOffer');
      } catch (e) { fail('rc', e); }
      return out;
    };
    cp(_rc, rollChoices); try { if (window.GAME && GAME.rogue) GAME.rogue.rollChoices = rollChoices; } catch (e) { } return true;
  });

  // ---------------------------------------------------------------- HUD pips (right of the MP bar) + controls line
  poll(() => {
    if (typeof drawHUD !== 'function') return false;
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      const r = _dh.apply(this, arguments);
      try { if (K.hud && typeof G !== 'undefined' && G.state === 'play' && RUN.on && !RUN.hub && !G.paused && !(window.OPT && OPT.open) && !(window.M9 && ((M9.ui && M9.ui.kind) || M9.codex))) pips(ctx); } catch (e) { fail('hud', e); }
      return r;
    };
    cp(_dh, drawHUD); return true;
  });
  function pips(ctx) {
    const s = S(); if (!s) return; const py = H - ((window.M21C && M21C.chromeH) ? M21C.chromeH() : 33);
    const D = T[s.cur], im = Engine.imgs['s34_' + s.cur]; const x0 = 139, y0 = py + 18; const low = P.mana < MANA;
    for (let i = 0; i < s.max; i++) {
      const x = x0 + i * 6;
      if (i < s.ch && im) { ctx.globalAlpha = low ? 0.45 : 1; ctx.drawImage(im, 3, 2, 6, 13, x, y0 - 1, 5, 9); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y0 + 1, 5, 8); ctx.fillStyle = 'rgba(160,140,190,0.55)'; ctx.fillRect(x, y0 + 1, 5, 1); ctx.fillRect(x, y0 + 8, 5, 1); ctx.fillRect(x, y0 + 1, 1, 8); ctx.fillRect(x + 4, y0 + 1, 1, 8); }
    }
    M.pipDrawn = (M.pipDrawn || 0) + 1;
  }
  if (K.hint) poll(() => {
    if (typeof drawTitle !== 'function' || !window.M12 || !M12.TM) return false;
    const _dt = drawTitle;
    drawTitle = function (ctx) {
      const up = !!(M12.TM.ctrl && G.state === 'title'); if (up) { ctx.save(); ctx.translate(0, -5); }
      let r; try { r = _dt.apply(this, arguments); } finally { if (up) ctx.restore(); }
      try { if (up) { ctx.fillStyle = 'rgba(10,0,10,0.85)'; ctx.fillRect(0, H - 5, W, 5); const pad = G.inputMode === 'pad'; const tx = typeof text === 'function' ? text : null; if (tx) { const kn = a => { const c = codeOf(a); return c && window.OPT ? OPT.keyName(c) : '-'; }; tx(ctx, pad ? 'D-PAD DOWN' : kn(AT) + ' / ' + kn(AS), 286, 260, '#f0c040', 'right'); tx(ctx, pad ? 'spell flask (hold = swap)' : 'spell flask: throw / swap', 294, 260, '#e8e0f0'); } } } catch (e) { fail('ctl', e); }
      return r;
    };
    cp(_dt, drawTitle); return true;
  });
})();
