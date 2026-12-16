// ===== fndS30 (owner pt753u + "do it all!" on the fun shortlist): fun pass. Master ?fndS30=0 = fndS27a exactly.
// Parts (each =0 turns that one off):
//   ?fndS30hit=0    directional hit reactions + short-lived hit marks on regular foes (drawn only: e.hurtSide, which only feeds the flinch
//                   pose / hurt frames, now follows the blow instead of a coin flip; a sideways drawn shove; heavy hits hold a slumped pose a
//                   moment). Lasting wound marks exist but are OFF unless ?fndS30marks=1 (owner flagged red blotches on hurt foes, t759u). Damage, timing, hitboxes, AI and bosses untouched.
//   ?fndS30style=0  style rank: after a fight calms down (no awake foe near for 1.6 s, 3+ kills), one toast "STYLE  A" (D C B A S SS) scored on
//                   variety, parries, perfect dodges, finishers, ripostes, multi-kills and damage taken. Nothing shows during a fight.
//                   The run's best rank is one extra line on the RUN HIGHLIGHTS results page. Display only, no rewards.
//   ?fndS30chase=0  Codex RECORD page 2: vault mark, errand-token mark and a gold star per full stage row; feats PACKRAT / NO REST / SKINFLINT;
//                   mythic first finds (stage 5 vault Thornwheel, stage 8 vault Vesper Rose: exp01.js; Black Baron Hollow Crown: here).
//   ?fndS30medal=0  boss medals: best kill time + most parries per boss (11), gold / silver / bronze, on Codex RECORD page 3 + a toast at the kill.
//   ?fndS30parry=0  perfect parry / perfect dodge payoff: gold-white ring (scaled by the Screen Flashes setting), a crisp ting, +0.035 s hit-stop on
//                   the next riposte hit (inside the m62 0.22 s cap). Parry / dodge windows and timings untouched.
//   ?fndS30flour=0  weapon flourish: the first time (per save) a weapon card is taken, a short glint + rising motes on that hand + its own sound
//                   when play resumes. Cosmetic: input is never blocked.
//   ?fndS30crypt=0  (fndv.js) Sealed Crypt: once per run, the vial becomes a reliquary that opens the usual 3-card boon pick.
//   ?fndS30puz=0    (exp01.js) stage 7-10 puzzle rooms pay 8-10 shards (the lore page already sits in the reward niche); stage 10 chains need
//                   the order shown by which chain glows first (0.8 s each).
//   ?fndS30gate=0   (exp01.js) stage 7 run gate open 2.2 s (was 3.2 s).
//   ?fndS30chapel=0 (fndv.js) Quiet Chapel heals 15% of max HP (was 30%).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS30');
  const K = {}; for (const k of ['hit', 'style', 'chase', 'medal', 'parry', 'flour', 'crypt', 'puz', 'gate', 'chapel']) K[k] = !off && !z('fndS30' + k);
  const M = window.FNDS30 = { on: !off, k: K, n: {}, err: [], v: 'fndS30a', best: -1 };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 30) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const DBG = () => !!window.DEBUGRUN || /[?&](boss|stage|kit|depth)=/.test(Q);
  const play = () => typeof G !== 'undefined' && G.state === 'play';
  const SV = () => { try { if (!SAVE.fnd30 || typeof SAVE.fnd30 !== 'object') SAVE.fnd30 = {}; const s = SAVE.fnd30; s.mf = s.mf || {}; s.boss = s.boss || {}; s.fl = s.fl || {}; return s; } catch (e) { return { mf: {}, boss: {}, fl: {} }; } };
  const save = () => { if (DBG()) return; try { writeSave(); } catch (e) { } };
  const fk = () => { try { return window.OPT && OPT.flashK ? Math.max(0, Math.min(1, OPT.flashK())) : 1; } catch (e) { return 1; } };

  // ---------------------------------------------------------------- sounds (ElevenLabs, lazy, own tiny bus)
  let A = null, sndLoad = 0;
  function graph() { if (A) return A; if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.master) return null; A = { ctx: SFX.ctx, buf: {} }; A.bus = A.ctx.createGain(); A.bus.gain.value = 1; A.bus.connect(SFX.sfxBus || SFX.master); return A; }
  function loadSnd() {
    if (sndLoad || !graph()) return; sndLoad = 1;
    const go = () => { const S = window.FNDS30S || {}; for (const n of Object.keys(S)) { try { const b = atob(S[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); A.ctx.decodeAudioData(u.buffer, x => { A.buf[n] = x; cnt('dec'); }, er => fail('dec ' + n, er)); } catch (e) { fail('b64', e); } } try { delete window.FNDS30S; } catch (e) { } };
    if (window.FNDS30S) { go(); return; }
    const s = document.createElement('script'); s.src = 'js/fnds30snd.js?v=fndS30a'; s.onload = go; s.onerror = () => fail('snd', 'load'); document.head.appendChild(s);
  }
  function snd(n, g) { try { if (!graph()) return; loadSnd(); const b = A.buf[n]; if (!b) return; const s = A.ctx.createBufferSource(); s.buffer = b; const gg = A.ctx.createGain(); gg.gain.value = g; s.connect(gg); gg.connect(A.bus); s.start(); cnt('snd_' + n); } catch (e) { fail('snd', e); } }
  if (K.parry || K.flour || K.style || K.medal) poll(() => { if (!graph()) return false; setTimeout(loadSnd, 6000); return true; }, 2000);

  // ---------------------------------------------------------------- shared per-frame state
  const S = M.S = { pf: 0, pun: 0, payT: -9, payArm: 0, rings: [], fl: null, flQ: null };
  const right = () => [-Math.sin(P.ang), Math.cos(P.ang)];   // camera right (same as collectSprites / the fndA26 pan)

  // ---------------------------------------------------------------- 1. hit reactions + marks
  const MARKS = /[?&]fndS30marks=1(&|$)/.test(Q);
  if (K.hit) {
    if (typeof mkTex === 'undefined') { /* own tiny textures */ }
    const tex = (name, rows, pal) => { try { if (Engine.tex[name]) return; const h = rows.length, w = rows[0].length, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const k = r[i]; if (k !== '.') { x.fillStyle = pal[k]; x.fillRect(i, j, 1, 1); } } }); Engine.imgs[name] = c; const d = x.getImageData(0, 0, w, h); Engine.tex[name] = { w, h, d: new Uint32Array(d.data.buffer) }; } catch (e) { fail('tex', e); } };
    poll(() => { if (typeof Engine === 'undefined' || !Engine.tex) return false;
      tex('s30_wound', ['....12', '..122.', '.122..', '122...'], { 1: '#5a0610', 2: '#a01822' });
      tex('s30_chip', ['....12', '..12..', '.12...', '12....'], { 1: '#6a6458', 2: '#d8d0bc' }); return true; }, 500);
    const sideOf = (e, o) => {
      const s = o && o.src, rv = right();
      if (s === 'sword' && P.sw && SWING[P.sw.step]) { const sd = SWING[P.sw.step].side; if (sd) return sd; }
      else if (s === 'whip') return 1;
      let dx = o && typeof o.dx === 'number' ? o.dx : e.x - P.x, dy = o && typeof o.dy === 'number' ? o.dy : e.y - P.y; const l = Math.hypot(dx, dy) || 1;
      const lat = (dx * rv[0] + dy * rv[1]) / l; return lat > 0.3 ? 1 : lat < -0.3 ? -1 : 0;
    };
    poll(() => {
      if (typeof damageEnemy !== 'function' || typeof enemyVisual !== 'function' || typeof collectSprites !== 'function' || !enemyVisual._fndC3) return false;
      const _de = damageEnemy;
      damageEnemy = function (e, dmg, o) {
        const h0 = e && e.hurtT, hp0 = e && e.hp; const r = _de.apply(this, arguments);
        try {
          if (e && e.d && !e.d.boss && !(o && o.dot) && e.hurtT > 0 && (e.hurtT !== h0 || e.hp !== hp0) && e.hurtT >= (e.hurtMax || 0.3) - 0.001) {
            const sd = sideOf(e, o || {}); if (sd) e.hurtSide = sd;
            const big = !!(e.hurtBig || (o && (o.heavy || o.finisher || o.src === 'm63')));
            e.s30 = { t0: G.t || 0, sd, big, hold: big ? 0.26 : 0 }; cnt('react');
            if (MARKS && e.alive && e.d.mat !== 'ecto' && (o && o.src) !== 'burn') {   // marks are opt-in (?fndS30marks=1): owner t759u flagged red blotches on hurt foes
              const mk = e.s30m || (e.s30m = []); if (mk.length >= 3) mk.shift();
              mk.push({ t0: G.t || 0, lat: (sd || (Math.random() < 0.5 ? -1 : 1)) * (0.12 + 0.14 * Math.random()), hz: 0.45 + 0.3 * Math.random(), bone: e.d.mat === 'bone' || e.d.mat === 'stone', big }); cnt('mark');
            }
          }
        } catch (er) { fail('de', er); }
        return r;
      };
      cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
      const _ev = enemyVisual;
      enemyVisual = function (e) {
        const v = _ev.apply(this, arguments);
        try {
          const s = e && e.s30; if (!v || !s || !e.alive || e.d.boss || !play()) return v;
          const a = ((G.t || 0) - s.t0);
          if (s.sd && a >= 0 && a < 0.16) { const k = 1 - a / 0.16, m = (s.big ? 0.11 : 0.07) * k * k, rv = right(); v.x += rv[0] * s.sd * m; v.y += rv[1] * s.sd * m; }
          if (s.hold && !(e.hurtT > 0) && a < 0.36 + s.hold) { const k = Math.max(0, 1 - Math.max(0, a - 0.36) / s.hold); v.lean = (v.lean || 0) - 0.14 * k; v.skew = (v.skew || 0) + (s.sd || 0) * 0.08 * k; v.h *= 1 - 0.05 * k; }
        } catch (er) { fail('ev', er); }
        return v;
      };
      cp(_ev, enemyVisual); try { GAME.dbg.enemyVisual = enemyVisual; } catch (er) { }
      const _cs = collectSprites;
      collectSprites = function (cam) {
        const S0 = _cs.apply(this, arguments);
        try {
          if (S0 && S0.push && play() && Engine.tex.s30_wound) {
            const t = G.t || 0, rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang);
            for (const e of G.enemies) {
              const mk = e.s30m; if (!mk || !mk.length) continue;
              if (!e.alive || e.hidden || e.dead) { e.s30m = null; continue; }
              const dx = cam.x - e.x, dy = cam.y - e.y, d = Math.hypot(dx, dy); if (d > 9 || d < 0.4) continue;
              const ux = dx / d, uy = dy / d, rr = (e.r || 0.3) * 0.9;
              for (let i = mk.length - 1; i >= 0; i--) { const m = mk[i], a = t - m.t0; if (a > 6) { mk.splice(i, 1); continue; }
                const al = (a < 4.5 ? 1 : 1 - (a - 4.5) / 1.5) * (m.big ? 0.95 : 0.8), w = (e.w || 1) * 0.11 * (m.big ? 1.3 : 1);
                S0.push({ tex: m.bone ? 's30_chip' : 's30_wound', x: e.x + ux * rr + rx * m.lat * (e.w || 1), y: e.y + uy * rr + ry * m.lat * (e.w || 1), z: e.z + (e.h || 1.3) * m.hz, w, h: w * 0.66, alpha: al, lit: true, shadow: false }); }
            }
          }
        } catch (er) { fail('cs', er); }
        return S0;
      };
      cp(_cs, collectSprites); M.hitHooked = 1; return true;
    }, 6000);
  }

  // ---------------------------------------------------------------- 2. style rank
  const RANKS = [['D', 0, '#908890'], ['C', 3, '#c0d0e0'], ['B', 4.5, '#80d0ff'], ['A', 6, '#ffe080'], ['S', 8, '#ffb040'], ['SS', 10, '#ff60c0']];
  const F = { on: false, kills: 0, pts: 0, taken: 0, srcs: new Set(), parry: 0, dodge: 0, fin: 0, calm: 0, lastK: -9, multi: 0 };
  const fReset = () => { F.on = false; F.kills = 0; F.pts = 0; F.taken = 0; F.srcs.clear(); F.parry = 0; F.dodge = 0; F.fin = 0; F.calm = 0; F.multi = 0; };
  M.bestRow = () => [M.best >= 0 ? 'BEST STYLE' : 'BEST STYLE', M.best >= 0 ? RANKS[M.best][0] : '-', M.best >= 0 ? RANKS[M.best][2] : '#a090b0'];
  if (!K.style) M.bestRow = null;
  const bossFight = () => { const b = G.boss; return !!(b && b.alive && b.awake && !b.dead && b.state !== 'dormant'); };
  if (K.style) poll(() => {
    if (!window.M9 || !M9.on || typeof killEnemy !== 'function') return false;
    M9.on('runStart', () => { M.best = -1; fReset(); });
    M9.on('stage', () => fReset());
    M9.on('kill', (e, o) => { try { if (!RUN.on || RUN.hub || !e || !e.d || e.d.boss) return; F.on = true; F.kills++; const t = G.t || 0; F.pts += 3; if (t - F.lastK < 0.7) { F.multi++; F.pts += 1.5; } F.lastK = t; if (o && (o.finisher || o.src === 'finisher')) { F.fin++; F.pts += 3; } } catch (er) { fail('kill', er); } });
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) { const was = e && e.alive; const r = _de.apply(this, arguments); try { if (was && F.on !== null && RUN.on && e.d && !e.d.boss && o && o.src && !o.dot) { if (!F.srcs.has(o.src)) { F.srcs.add(o.src); if (F.srcs.size > 1) F.pts += 2; } if (P.punish > 0) F.pts += 0.6; } } catch (er) { fail('sde', er); } return r; };
    cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
    let hp0 = -1;
    M9.on('tick', dt => { try {
      if (!RUN.on || RUN.hub || !play()) { hp0 = -1; return; }
      if (hp0 >= 0 && P.hp < hp0 && F.on) { F.taken += hp0 - P.hp; } hp0 = P.hp;
      if (!F.on) return;
      let near = 0; for (const e of G.enemies) { if (!e.alive || e.hidden || !e.awake || (e.d && e.d.boss)) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < 144) { near = 1; break; } }
      if (near || bossFight()) { F.calm = 0; return; }
      F.calm += dt; if (F.calm < 1.6) return;
      if (F.kills >= 3) {
        const avg = (F.pts + F.parry * 4 + F.dodge * 3 - F.taken * 0.12) / F.kills;
        let ri = 0; for (let i = 0; i < RANKS.length; i++) if (avg >= RANKS[i][1]) ri = i; if (ri === 5 && F.taken > 0) ri = 4;
        const why = []; if (F.parry) why.push(F.parry > 1 ? F.parry + ' PARRIES' : 'PARRY'); if (F.dodge) why.push('PERFECT DODGE'); if (F.fin) why.push(F.fin > 1 ? F.fin + ' FINISHERS' : 'FINISHER'); if (!F.taken) why.push('UNTOUCHED'); if (F.srcs.size >= 3) why.push('VARIETY');
        toast('STYLE  ' + RANKS[ri][0], why.slice(0, 3).join('   '), RANKS[ri][2], 2.2); if (ri >= 4) snd('s30_chime', 0.35);
        if (ri > M.best) M.best = ri; M.last = { r: RANKS[ri][0], avg: Math.round(avg * 10) / 10, k: F.kills }; cnt('style_' + RANKS[ri][0]);
      }
      fReset();
    } catch (er) { fail('stick', er); } });
    return true;
  }, 6200);

  // ---------------------------------------------------------------- 5. parry / perfect dodge payoff (+ events the style rank uses)
  poll(() => {
    if (!window.M9 || !M9.on || typeof drawHUD !== 'function' || typeof damageEnemy !== 'function') return false;
    M9.on('tick', () => { try {
      const pf = P.parryFlash || 0, pu = P.punish || 0;
      const parry = pf > S.pf + 0.5, dodge = pu > S.pun + 1.0 && P.dodgeAge < 0.6; S.pf = pf; S.pun = pu;
      if (!play() || !RUN.on) return;
      if (parry) { if (F.on || K.style) F.parry++; }
      if (dodge) { if (F.on || K.style) F.dodge++; }
      if (K.parry && (parry || dodge)) { S.rings.push({ t0: performance.now(), big: parry }); if (S.rings.length > 3) S.rings.shift(); snd('s30_ting', parry ? 0.42 : 0.32); S.payT = G.t || 0; S.payArm = 1; cnt(parry ? 'payParry' : 'payDodge'); }
    } catch (er) { fail('ptick', er); } });
    if (K.parry) {
      const _de = damageEnemy;
      damageEnemy = function (e, dmg, o) { const r = _de.apply(this, arguments); try { if (S.payArm && o && (o.src === 'sword' || o.src === 'whip' || o.src === 'finisher' || o.src === 'bash' || o.src === 'm63') && ((G.t || 0) - S.payT < 1.4 || P.punish > 0)) { S.payArm = 0; G.hitstop = Math.min(0.22, Math.max(G.hitstop || 0, 0.05) + 0.035); cnt('payHS'); } } catch (er) { fail('pde', er); } return r; };
      cp(_de, damageEnemy); try { GAME.dbg.damageEnemy = damageEnemy; } catch (er) { }
    }
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      const r = _dh.apply(this, arguments);
      try {
        if (S.rings.length && play()) { const now = performance.now(), k0 = fk(); ctx.save();
          for (let i = S.rings.length - 1; i >= 0; i--) { const q = S.rings[i], a = (now - q.t0) / 380; if (a >= 1) { S.rings.splice(i, 1); continue; }
            const rad = 6 + (q.big ? 46 : 36) * (1 - (1 - a) * (1 - a)), al = (1 - a) * 0.85 * (0.35 + 0.65 * k0);
            ctx.globalAlpha = al; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, rad, 0, Math.PI * 2); ctx.stroke();
            ctx.globalAlpha = al * 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(W / 2, H / 2, rad - 2, 0, Math.PI * 2); ctx.stroke(); }
          ctx.restore(); cnt('ringDraw'); }
        if (S.fl && play()) drawFlourish(ctx);
      } catch (er) { fail('hud', er); }
      return r;
    };
    cp(_dh, drawHUD); return true;
  }, 6400);

  // ---------------------------------------------------------------- 6. weapon flourish
  function drawFlourish(ctx) {
    const q = S.fl, a = (performance.now() - q.t0) / 900; if (a >= 1) { S.fl = null; return; }
    const left = q.left, cx = left ? W * 0.27 : W * 0.73, k0 = fk();
    ctx.save();
    // a glint that runs up the weapon side
    const gy = H - 20 - a * (H * 0.55), gx = cx + (left ? -1 : 1) * a * 30;
    ctx.globalAlpha = Math.sin(a * Math.PI) * (0.35 + 0.45 * k0); ctx.fillStyle = '#fff6d0';
    ctx.fillRect(gx - 9, gy, 18, 1); ctx.fillRect(gx - 4, gy - 1, 8, 3); ctx.fillRect(gx - 1, gy - 4, 2, 9);
    for (const m of q.motes) { const t = a * 0.9 + m.d; if (t < 0 || t > 1) continue; ctx.globalAlpha = (1 - t) * 0.8; ctx.fillStyle = m.c; ctx.fillRect(Math.round(cx + m.x + Math.sin(t * 6 + m.d * 9) * 3), Math.round(H - 30 - t * m.v), m.s, m.s); }
    ctx.restore();
  }
  if (K.flour) poll(() => {
    if (typeof choose !== 'function') return false;
    const _ch = choose;
    choose = function (i) {
      const u = RUN && RUN.choices && RUN.choices[i], was = !!RUN.picked; const r = _ch.apply(this, arguments);
      try { if (u && !was && RUN.picked && u.kind === 'WEAPON' && !DBG()) { const s = SV(); if (!s.fl[u.id]) { s.fl[u.id] = 1; save(); S.flQ = { id: u.id, left: u.slot === 'shield' || /whip|shield/i.test(u.id) || u.id === 'm63shield', t: performance.now() }; cnt('flQ'); } } } catch (e) { fail('ch', e); }
      return r;
    };
    cp(_ch, choose);
    M9.on('tick', () => { try { const q = S.flQ; if (!q || !play()) return; if (performance.now() - q.t > 25000) { S.flQ = null; return; }
      if (G.toasts && G.toasts.length > 1) return;
      S.flQ = null; const motes = []; for (let j = 0; j < 14; j++) motes.push({ x: (Math.random() - 0.5) * 60, v: 50 + Math.random() * 90, d: -Math.random() * 0.4, s: Math.random() < 0.3 ? 2 : 1, c: Math.random() < 0.5 ? '#ffd860' : '#fff4c0' });
      S.fl = { t0: performance.now(), left: q.left, motes }; try { P.kick = (P.kick || 0) - 7; } catch (e) { } snd('s30_flourish', 0.45); cnt('flourish');
    } catch (e) { fail('fl', e); } });
    return true;
  }, 6600);

  // ---------------------------------------------------------------- 7. crypt reliquary pickup (fndv.js decides when)
  poll(() => {
    if (typeof PICK === 'undefined' || typeof rollChoices !== 'function') return false;
    PICK.fnd30crypt = { tex: 'p_reliq', h: 0.62, gc: [255, 210, 60], f(p) {
      setTimeout(() => { try { if (G.state !== 'play') return; const c = rollChoices(false); if (!c || !c.length) { if (typeof shardGain === 'function') shardGain(20, null); return; }
        RUN.mini = true; RUN.m36keep = false; RUN.choices = c; RUN.sel = 0; RUN.pickT = 0; RUN.picked = null; G.state = 'pick'; try { releaseAll && releaseAll(); } catch (e) { } if (document.exitPointerLock) document.exitPointerLock(); try { SFX.play('secret'); } catch (e) { } cnt('cryptPick'); } catch (e) { fail('crypt', e); } }, 250);
      return true; } };
    return true;
  }, 400);

  // ---------------------------------------------------------------- 3. secrets chase: feats, Hollow Crown first find, Codex marks
  if (K.chase) poll(() => {
    if (!window.ACH || !ACH.list || !window.M9 || !M9.on || typeof rollChoices !== 'function') return false;
    for (const [id, n, d] of [['s30_packrat', 'PACKRAT', 'Open every vault you pass in one winning run.'], ['s30_norest', 'NO REST', 'Win a run without a single REST at a shrine.'], ['s30_skinflint', 'SKINFLINT', 'Clear a stage under a CURSE PACT.']]) if (!ACH.list.find(a => a.id === id)) ACH.list.push({ id, n, d });
    const unlock = id => { try { if (DBG() || (RUN.m12daily) ) return; if (ACH.unlock(id)) cnt('feat_' + id); } catch (e) { fail('ach', e); } };
    let wonSeen = false, lastSt = 0;
    M9.on('runStart', () => { wonSeen = false; lastSt = 1; });
    M9.on('stage', () => { try { const E = RUN.exp; const prev = lastSt; lastSt = RUN.stage | 0; if (E && E.seed === RUN.seed && prev && (RUN.stage | 0) === prev + 1 && E.shrine && E.shrine[prev] === 'curse') unlock('s30_skinflint'); } catch (e) { fail('skin', e); } });
    let acc = 0;
    M9.on('tick', dt => { acc += dt; if (acc < 0.5) return; acc = 0; try {
      if (!RUN.on) return; const E = RUN.exp && RUN.exp.seed === RUN.seed ? RUN.exp : null;
      const LX = typeof LEVEL !== 'undefined' && LEVEL.exp01; if (E && LX && LX.vault && LX.st) { const vs = E.s30vs || (E.s30vs = {}); vs[LX.st] = 1; }
      if (RUN.won && !wonSeen) { wonSeen = true; if (E && !(E.rest > 0)) unlock('s30_norest');
        if (E && E.s30vs) { const ks = Object.keys(E.s30vs); M.pack = { n: ks.length, open: ks.filter(k => E.vault && E.vault[k]).length }; if (ks.length >= 3 && M.pack.open === ks.length) unlock('s30_packrat'); } }
    } catch (e) { fail('ftick', e); } });
    // Hollow Crown: the first full pick after the Black Baron falls offers it once (the Lich-win unlock stays as the fallback)
    let crownPend = false;
    M9.on('kill', e => { try { if (e && e.type === 'blackbaron' && !DBG()) crownPend = true; } catch (er) { } });
    const _rc = rollChoices;
    rollChoices = function (mini) { const out = _rc.apply(this, arguments); try {
      if (!mini && crownPend && out && out.push) { crownPend = false; const s = SV(), M6 = window.M64C, it = M6 && M6.items && M6.items.find(q => q.id === 'm64crown');
        if (it && !s.mf.m64crown && M6.unlocked && M6.unlocked('m64crown') && !(P.mods && P.mods.m64crown) && !out.includes(it)) { s.mf.m64crown = 1; const wi = out.findIndex(u => u && u.kind === 'WEAPON'); if (wi >= 0) out[wi] = it; else if (out.length >= 3) out[2] = it; else out.push(it); save(); cnt('crown'); } }
    } catch (e) { fail('rc', e); } return out; };
    cp(_rc, rollChoices); try { if (GAME.rogue) GAME.rogue.rollChoices = rollChoices; } catch (e) { }
    return true;
  }, 7000);

  // ---------------------------------------------------------------- 4. boss medals
  const BOSS = [['vknight', 'VAMPIRE KNIGHT', 75], ['spider', 'BROOD MOTHER', 85], ['colossus', 'OSSUARY COLOSSUS', 95], ['alphawolf', 'BLOOD MOON ALPHA', 95], ['matriarch', 'GARGOYLE MATRIARCH', 100],
    ['minotaur', 'THE MINOTAUR', 110], ['witch', 'MORWEN THE WITCH', 110], ['cerberax', 'CERBERAX', 115], ['uknight', 'SIR VALCOR', 120], ['lich', 'THE LICH KING', 170], ['blackbaron', 'THE BLACK BARON', 140]];
  const medalOf = (id, t) => { const b = BOSS.find(q => q[0] === id); if (!b || !(t > 0)) return 0; return t <= b[2] ? 3 : t <= b[2] * 1.6 ? 2 : 1; };
  const MC = ['#806890', '#d08850', '#d8d8e8', '#ffd848'], MN = ['-', 'BRONZE', 'SILVER', 'GOLD'];
  M.medalOf = medalOf; M.BOSS = BOSS;
  if (K.medal) poll(() => {
    if (!window.M9 || !M9.on) return false;
    let fight = null;
    M9.on('tick', dt => { try {
      const b = G.boss; if (!RUN.on || RUN.hub) { fight = null; return; }
      if (b && b.alive && b.awake && !b.dead && b.state !== 'dormant' && BOSS.find(q => q[0] === b.type)) { if (!fight || fight.b !== b) fight = { b, t: 0, p: 0, pf: P.parryFlash || 0 }; if (play()) fight.t += dt; const pf = P.parryFlash || 0; if (pf > fight.pf + 0.5) fight.p++; fight.pf = pf; return; }
      if (fight && fight.b === b && b && (!b.alive || b.dead)) {
        const id = b.type, t = fight.t, p = fight.p; fight = null; if (DBG() || !(t > 3)) return;
        const s = SV(), r = s.boss[id] || (s.boss[id] = {}); const nb = !(r.t > 0) || t < r.t, np = !(r.p >= 0) || p > r.p; if (nb) r.t = Math.round(t * 10) / 10; if (np) r.p = p; r.k = (r.k | 0) + 1; save();
        const md = medalOf(id, t); const f = x => ((x / 60) | 0) + ':' + String((x | 0) % 60).padStart(2, '0');
        setTimeout(() => { try { toast(MN[md] + (nb && r.k > 1 ? '  NEW BEST' : ''), f(t) + '   ' + p + (p === 1 ? ' PARRY' : ' PARRIES'), MC[md], 3); if (md === 3) snd('s30_chime', 0.4); } catch (e) { } }, 2600); cnt('medal_' + MN[md]);
      } else if (fight && (!b || fight.b !== b)) fight = null;
    } catch (e) { fail('mtick', e); } });
    return true;
  }, 7200);

  // ---------------------------------------------------------------- Codex: page 2 marks (chase) + page 3 medals
  if (K.chase || K.medal) poll(() => {
    if (!window.M9 || !M9.ui || typeof M9.codexDraw !== 'function' || !M9.codexDraw._fndD || !window.FNDD || !FNDD.stageInfo) return false;
    const UI = M9.ui, isRec = () => !!(M9.TABS && M9.TABS[UI.tab] === 'RECORD');   // same test as fndd.js
    const PX = 20, PY = 8, CY = PY + 42, RH = 13, cx = PX + 12;
    const rowsOf = n => { try { const r = SAVE.exp && SAVE.exp.rows && SAVE.exp.rows['s' + n]; return r || {}; } catch (e) { return {}; } };
    const star = (ctx, x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x + 3, y, 1, 2); ctx.fillRect(x, y + 2, 7, 1); ctx.fillRect(x + 1, y + 3, 5, 1); ctx.fillRect(x + 2, y + 4, 3, 1); ctx.fillRect(x + 1, y + 5, 2, 1); ctx.fillRect(x + 4, y + 5, 2, 1); ctx.fillRect(x, y + 6, 2, 1); ctx.fillRect(x + 5, y + 6, 2, 1); };
    const icon = (ctx, n, x, y, on) => { const im = Engine.imgs && Engine.imgs[n]; if (!im) return; ctx.globalAlpha = on ? 1 : 0.2; ctx.drawImage(im, x, y, 7, 8); ctx.globalAlpha = 1; };
    function marks(ctx) {
      const xs = cx + 370; text(ctx, 'V', xs + 1, CY, '#f0c040', 'left'); text(ctx, 'T', xs + 14, CY, '#f0c040', 'left'); star(ctx, xs + 27, CY + 1, '#f0c040');
      for (let n = 1; n <= 10; n++) { const y = CY + n * RH, r = rowsOf(n), i = FNDD.stageInfo(n);
        icon(ctx, 'p_reliq', xs, y, !!r.vault);
        const tok = n === 3 ? 'p_excandle' : (n >= 4 && n <= 6) ? 'p_bell' : null; if (tok) icon(ctx, tok, xs + 13, y, !!(r.candle || r.bell));
        const full = (i.has ? (i.key && i.puz && i.rest) : true) && i.seen && i.st > 0 && i.sf >= i.st;   // i.rest already counts the vault where a stage has one
        if (full) star(ctx, xs + 27, y + 1, '#ffd848'); else star(ctx, xs + 27, y + 1, '#3a2048'); }
    }
    function medals(ctx) {
      const PW = W - 40, fb = (s, x, y, w, col, al) => fitBlock(ctx, s, x, y, w, 9, col, al || 'left'), s = SV(); let g = 0;
      const X = [cx + 6, cx + 176, cx + 236, cx + 306];
      ['BOSS', 'BEST TIME', 'MEDAL', 'PARRIES'].forEach((t, i) => fb(t, X[i], CY, i === 0 ? 160 : 66, '#f0c040'));
      const f = x => ((x / 60) | 0) + ':' + String((x | 0) % 60).padStart(2, '0');
      BOSS.forEach(([id, nm], j) => { const y = CY + (j + 1) * RH, r = s.boss[id]; const seen = r && r.t > 0, md = seen ? medalOf(id, r.t) : 0; if (md === 3) g++;
        fb(seen ? nm : '???', X[0], y, 160, seen ? '#e8e0f0' : '#806890'); fb(seen ? f(r.t) : '-', X[1], y, 56, '#ffffff'); fb(MN[md], X[2], y, 66, MC[md]); fb(seen ? String(r.p | 0) : '-', X[3], y, 50, '#b8e8ff'); });
      fb(g + ' / ' + BOSS.length + ' GOLD', X[0], CY + 12 * RH + 7, 160, '#ffd848');
      text(ctx, 'UP - SECRETS', W / 2, PY + (H - 16) - 28, '#806890', 'center');
    }
    const _i = M9.codexInput;
    M9.codexInput = function () {
      try { if (K.medal && isRec()) {
        if (UI.fndDpg === 1 && (KP.ArrowDown || KP.KeyS)) { UI.s30pg = 1; delete KP.ArrowDown; delete KP.KeyS; try { SFX.play('clink', 0.25); } catch (e) { } return; }
        if (UI.s30pg && (KP.ArrowUp || KP.KeyW)) { UI.s30pg = 0; UI.fndDpg = 1; delete KP.ArrowUp; delete KP.KeyW; try { SFX.play('clink', 0.25); } catch (e) { } return; }
        if (UI.s30pg && (KP.ArrowDown || KP.KeyS)) { delete KP.ArrowDown; delete KP.KeyS; return; }
      } else UI.s30pg = 0; } catch (e) { fail('cin', e); }
      return _i.apply(this, arguments);
    }; cp(_i, M9.codexInput);
    const _d = M9.codexDraw;
    M9.codexDraw = function (ctx) {
      let pg = 0; try { pg = isRec() ? (UI.s30pg ? 3 : UI.fndDpg === 1 ? 2 : 0) : 0; } catch (e) { }
      if (pg !== 3) { const r = _d.apply(this, arguments); try { if (pg === 2) { ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * OPT.anim; if (K.chase) marks(ctx); if (K.medal) text(ctx, 'DOWN - MEDALS', PX + (W - 40) - 14, PY + (H - 16) - 28, '#806890', 'right'); ctx.restore(); } } catch (e) { fail('m2', e); } return r; }
      const _t = text, _f = fitBlock, y0 = CY - 6, y1 = PY + (H - 16) - 8, mute = y => typeof y === 'number' && y >= y0 && y < y1;
      text = function (c, s, x, y) { if (mute(y)) return; return _t.apply(this, arguments); };
      fitBlock = function (c, s, x, y) { if (mute(y)) return; return _f.apply(this, arguments); };
      let r; const keep = UI.fndDpg; try { UI.fndDpg = 1; r = _d.apply(this, arguments); } finally { text = _t; fitBlock = _f; UI.fndDpg = keep; }
      try { ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * OPT.anim; medals(ctx); ctx.restore(); cnt('page3'); } catch (e) { fail('m3', e); }
      return r;
    }; cp(_d, M9.codexDraw); M9.codexDraw._fndS30 = 1; return true;
  }, 7400);
})();
