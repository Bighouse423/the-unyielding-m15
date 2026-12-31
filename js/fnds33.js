// fndS33a - GUIDANCE + CHARM (friend playtest: "UI a little hard to navigate, not sure where to go at the start"; owner: "a little more feel, a little more charm, especially for all the chars and NPCs")
//   ?fndS33=0        master switch (everything below off; the game is exactly fndS32b)
//   ?fndS33guide=0   glowing guide: hub (pulsing ring + rising motes on the altar / the descent door, off-screen edge chevron) and stages 1-3 (wisps along the
//                    walkable route toward the boss gate while you have not found it; a soft beacon at the gate). Main goal only: secrets / hidden walls stay hidden
//   ?fndS33hint=0    short first-time hint lines, once per profile (saved in the profile's localStorage), + controls hints on the title / pause / altar menus
//   ?fndS33menu=0    clearer selection highlight on the title / pause / altar menus (gold side bar + soft glow behind the selected row)
//   ?fndS33idle=0    idle nudge: after ~22 s wandering without exploring anything new, a small objective line + the guide brightens
//   ?fndS33npc=0     Chapel spirits: breathing, glances toward you, small fidgets, a nod when you walk up, a bow-glow when you buy at the altar (+ tiny sound)
//   ?fndS33enemy=0   enemies: alert hop + "!" when they spot you, taunt idle sway, varied flinches, death flourish particles, per-type alert grunts
//   ?fndS33player=0  player: a little more viewmodel sway, weapon flourish on pickup / reforge, heal sparkle, low-HP heartbeat vignette pulse
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndS33');
  const K = {}; for (const k of ['guide', 'hint', 'menu', 'idle', 'npc', 'enemy', 'player']) K[k] = !off && !z('fndS33' + k);
  const M = window.FNDS33 = { on: !off, k: K, n: {}, err: [], v: 'fndS33a', lost: [] };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 30) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 900) setTimeout(go, 100); }; setTimeout(go, d0 || 300); };
  const now = () => performance.now() / 1000;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angd = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const hub = () => typeof RUN !== 'undefined' && RUN.hub && typeof LEVEL !== 'undefined' && LEVEL && LEVEL.kind === 'hub';
  const playing = () => typeof G !== 'undefined' && G.state === 'play' && !G.paused;

  // ---------------------------------------------------------------- per-profile "seen once" store (same localStorage namespace as the profile's save)
  const seenKey = k => { try { const s = localStorage.getItem('tu_settings'); } catch (e) { } return 'fnds33_' + k; };
  function seen(k) { try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key && /fnds33_seen$/.test(key)) { const o = JSON.parse(localStorage.getItem(key) || '{}'); return !!o[k]; } } } catch (e) { } return !!MEM[k]; }
  const MEM = {};
  function mark(k) { MEM[k] = 1; try { let key = null; for (let i = 0; i < localStorage.length; i++) { const q = localStorage.key(i); if (q && /tu_save$/.test(q)) { key = q.replace(/tu_save$/, 'fnds33_seen'); break; } } key = key || 'fnds33_seen'; const o = JSON.parse(localStorage.getItem(key) || '{}'); o[k] = 1; localStorage.setItem(key, JSON.stringify(o)); } catch (e) { } }

  // ---------------------------------------------------------------- sounds (ElevenLabs, lazy, own bus - like fndS32)
  let A = null, sndLoad = 0;
  function graph() { if (A) return A; if (typeof SFX === 'undefined' || !SFX.ctx || !SFX.master) return null; A = { ctx: SFX.ctx, buf: {} }; A.bus = A.ctx.createGain(); A.bus.gain.value = 1; A.bus.connect(SFX.sfxBus || SFX.master); return A; }
  function loadSnd() {
    if (sndLoad || !graph()) return; sndLoad = 1;
    const go = () => { const S = window.FNDS33S || {}; for (const n of Object.keys(S)) { try { const b = atob(S[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); A.ctx.decodeAudioData(u.buffer, x => { A.buf[n] = x; }, () => { }); } catch (e) { } } };
    if (window.FNDS33S) { go(); return; }
    const s = document.createElement('script'); s.src = 'js/fnds33snd.js?v=fndS33a'; s.onload = go; s.onerror = () => fail('snd', 'load'); document.head.appendChild(s);
  }
  const lastPlay = {};
  function snd(n, v, gap) { try { if (!graph()) return; loadSnd(); const t = now(); if (lastPlay[n] && t - lastPlay[n] < (gap || 0.3)) return; const b = A.buf[n]; if (!b) return; lastPlay[n] = t; const s = A.ctx.createBufferSource(); s.buffer = b; const g = A.ctx.createGain(); g.gain.value = v == null ? 0.5 : v; s.connect(g); g.connect(A.bus); s.start(); cnt('snd_' + n); } catch (e) { fail('snd', e); } }
  M.snd = snd;

  // ---------------------------------------------------------------- hint lines (top band, same look as the game's toasts; once per profile)
  const HINTS = {
    hub: ['THE CHAPEL', 'The altar is ahead. The iron door behind you leads down.'],
    altar: ['ALTAR', 'Spend shards here between runs. W/S pick, ENTER buy, ESC leave.'],
    s1: ['THE WAY DOWN', 'Follow the glowing wisps. They drift toward the boss gate.'],
    s2: ['DEEPER', 'The glowing wisps drift toward the boss gate.'],
    s3: ['DEEPER', 'The glowing wisps drift toward the boss gate.'],
    pick: ['CHOOSE A BOON', 'Left / right to choose, ENTER to take.'],
    map: ['MAP', 'TAB opens the map. Gold marks the gate.'],
  };
  const hintQ = []; let hintCur = null;
  function hint(k) { if (!K.hint || seen(k) || hintQ.includes(k) || (hintCur && hintCur.k === k)) return; hintQ.push(k); }
  function hintTick(dt) {
    if (hintCur && playing()) { hintCur.t += dt; if (hintCur.t > 5.2) hintCur = null; }
    if (!hintCur && hintQ.length && playing()) { const k = hintQ.shift(); mark(k); hintCur = { k, t: 0 }; cnt('hint_' + k); }
  }
  function drawHint(ctx) {
    if (!hintCur || !playing()) return; const HH = HINTS[hintCur.k]; if (!HH) return;
    const a = Math.min(1, hintCur.t * 3, (5.2 - hintCur.t) * 2), VW = ctx.canvas.width, x = VW / 2;
    const w1 = HH[0].length * 8 * 0.8, w2 = HH[1].length * 8 * 0.62, w = Math.min(VW - 8, Math.round(Math.max(w1, w2) * 1.12 + 30)), h = 25;
    const y = 160;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(12,4,16,0.86)'; ctx.fillRect(x - w / 2, y, w, h); ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2 + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = '#ffe080'; ctx.fillRect(x - w / 2, y, 2, h); ctx.fillRect(x + w / 2 - 2, y, 2, h);
    text(ctx, HH[0], x, y + 3, '#ffe080', 'center', 0.8); text(ctx, HH[1], x, y + 13, '#ece0f4', 'center', 0.62); ctx.restore(); cnt('hintDraw');
  }

  // ---------------------------------------------------------------- guide: goal tracking
  const GD = { path: [], pt: 0, key: '', goal: null, label: '', lost: 0, lx: 0, ly: 0, cells: new Set(), lvl: null, nudge: 0, seenGate: false };
  M.GD = GD;
  function goalNow() {
    if (hub()) {
      const g = LEVEL.doors && LEVEL.doors.gate; const altarDone = seen('altar') || (typeof SAVE !== 'undefined' && SAVE.stats && SAVE.stats.runs > 0);
      if (!altarDone && Math.hypot(P.x - 10.5, P.y - 4.5) > 2.2) return { x: 10.5, y: 5.4, label: 'ALTAR', kind: 'altar' };
      return { x: 10.5, y: g ? g.y + 0.5 : 21.5, label: 'THE DESCENT', kind: 'descent' };
    }
    if (typeof RUN === 'undefined' || !RUN.on || RUN.stage > 3) return null;
    const g = LEVEL && LEVEL.doors && LEVEL.doors.gate, cp = LEVEL && LEVEL.checkpoints && LEVEL.checkpoints[1];
    if (!g || !cp) return null;
    return { x: cp.x, y: cp.y, label: g.state === 'open' ? 'THE WAY ON' : 'BOSS GATE', kind: 'gate', open: g.state === 'open' };
  }
  function bfs(tx, ty) {
    const out = []; try {
      const s = (P.y | 0) * MW + (P.x | 0), t = (ty | 0) * MW + (tx | 0); if (s === t) return out;
      const prev = new Int32Array(MW * MH).fill(-1); const q = [s]; prev[s] = s; let h = 0;
      while (h < q.length) { const c = q[h++]; if (c === t) break; const cx = c % MW, cy = (c / MW) | 0;
        for (let k = 0; k < 4; k++) { const nx = cx + (k === 0) - (k === 1), ny = cy + (k === 2) - (k === 3); if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const n = ny * MW + nx; if (prev[n] >= 0 || SOLID[n] === 1) continue; prev[n] = c; q.push(n); } }
      if (prev[t] < 0) return out; for (let c = t; c !== s; c = prev[c]) out.push(c); out.reverse();
    } catch (e) { fail('bfs', e); }
    return out;
  }
  let lastT = now();
  function guideTick() {
    M.ticks = (M.ticks || 0) + 1;
    const t = now(), dt = Math.min(0.1, t - lastT); lastT = t;
    hintTick(dt);
    if (!playing()) return;
    const LK = LEVEL && [LEVEL, hub() ? 'h' : (typeof RUN !== 'undefined' && RUN.on ? 'r' + RUN.stage : 'x')]; if (GD.lvl !== LEVEL || GD.lk !== (LK && LK[1])) { GD.lk = LK && LK[1]; GD.lvl = LEVEL; GD.cells = new Set(); GD.lost = 0; GD.lx = P.x; GD.ly = P.y; GD.seenGate = false; GD.nudge = 0; if (hub()) { hint('hub'); } else if (RUN.on && RUN.stage >= 1 && RUN.stage <= 3 && !RUN.hub) hint('s' + RUN.stage); }
    GD.cells.add((P.y | 0) * MW + (P.x | 0));
    const goal = goalNow(); GD.goal = goal;
    if (Math.hypot(P.x - GD.lx, P.y - GD.ly) > 0.05) { GD.lx = P.x; GD.ly = P.y; }
    // idle / wandering: cells explored recently
    if (!GD.nc) GD.nc = GD.cells.size; if (GD.cells.size > GD.nc) { GD.nc = GD.cells.size; GD.lost = 0; GD.nudge = 0; } else GD.lost += dt;
    if (hub() && goal && goal.kind === 'altar' && Math.hypot(P.x - 10.5, P.y - 4.5) < 2.2) mark('altar');
    if (!hub() && goal && Math.hypot(goal.x - P.x, goal.y - P.y) < 9) GD.seenGate = true;
    if (K.idle && goal && GD.lost > 22 && !GD.nudge) { GD.nudge = 1; cnt('nudge'); }
    if (K.guide && goal && t - GD.pt > 0.5) { GD.pt = t; GD.path = bfs(goal.x, goal.y); }
  }
  function guideSprites(S0) { if (K.guide && S0 && playing() && GD.goal) { cnt("marker"); } }
  function edgeChevron(ctx, tx, ty, col, label) {
    const o = angd(Math.atan2(ty - P.y, tx - P.x) - P.ang); if (Math.abs(o) < 0.7) return;
    const VW = ctx.canvas.width, VH = ctx.canvas.height, side = o > 0 ? 1 : -1, x = VW / 2 + side * (VW / 2 - 18), y = VH / 2 - 6;
    ctx.save(); ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now() * 4); ctx.fillStyle = '#1a0612';
    const tri = (dx, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + side * 6 + dx, y + dx * 0); ctx.lineTo(x - side * 4 + dx, y - 6); ctx.lineTo(x - side * 4 + dx, y + 6); ctx.closePath(); ctx.fill(); };
    tri(1, '#1a0612'); tri(0, col); if (label) text(ctx, label, x - side * 8, y + 9, col, side > 0 ? 'right' : 'left', 0.6); ctx.restore(); cnt('chev');
  }

  // ---------------------------------------------------------------- NPC charm (Chapel spirits)
  const NP = {}; M.NP = NP;
  const EYES = { auberon: [[36, 14, 38, 14], [42, 14, 44, 14]], brannoch: [[47, 17, 50, 19], [54, 17, 57, 19]], ansel: [[22, 16, 24, 17], [29, 16, 31, 17]], isolde: [[45, 20, 48, 21], [52, 20, 55, 21]] };   // wick (candle hood), cecily (downcast), ozmeth (caged) have no readable eyes
  function blinkTex(name, id) {
    const bn = name + '@b33'; if (Engine.tex[bn]) return bn; const T = Engine.tex[name], R = EYES[id]; if (!T || !R || T.w < 40) return null;
    const d = new Uint32Array(T.d);
    for (const [x0, y0, x1, y1] of R) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * T.w + x, v = d[i]; if ((v >>> 24) === 0) continue;
      if (y === y1 && x > x0 && x < x1) { d[i] = (v & 0xff000000) | (40 << 16) | (18 << 8) | 30; continue; }
      const u = T.d[(y0 - 2) * T.w + x], r = (u & 255) * 0.85, g = ((u >> 8) & 255) * 0.85, b = ((u >> 16) & 255) * 0.85; d[i] = (v & 0xff000000) | (b << 16) | (g << 8) | r;
    }
    Engine.tex[bn] = { w: T.w, h: T.h, d }; cnt('blinkTex'); return bn;
  }
  function npcSprites(S0) {
    if (!K.npc || !S0 || !hub() || !window.M20 || !M20.NPC) return;
    const t = now();
    for (const s of S0) {
      if (!s || !s.tex || String(s.tex).indexOf('s_m20_') !== 0 || s.add) continue;
      const id = String(s.tex).slice(6), st = NP[id] || (NP[id] = { ph: Math.random() * 6, nod: 0, was: 0, fid: 0, ft: 2 + Math.random() * 4 });
      const dx = P.x - s.x, dy = P.y - s.y, d = Math.hypot(dx, dy);
      // blink: every 2.5-6 s, ~0.13 s (sometimes a double blink)
      if (st.bt == null) st.bt = 1 + Math.random() * 4;
      st.bt -= 1 / 60; if (st.bt <= 0) { st.bk = 0.13; st.bt = Math.random() < 0.18 ? 0.28 : 2.5 + Math.random() * 3.5; }
      if (st.bk > 0) { st.bk -= 1 / 60; const bn = blinkTex(s.tex, id.replace(/^m20_/, '')); if (bn) { s.tex = bn; cnt('blink'); } }
      // breathing
      s.h *= 1 + 0.012 * Math.sin(t * 1.7 + st.ph);
      // glance toward the player when near: small lean / shift toward you
      if (d < 5) { const side = Math.sign(Math.cos(P.ang) * dy - Math.sin(P.ang) * dx) || 1; s.skew = (s.skew || 0) + side * 0.035 * (1 - d / 5) * Math.sin(t * 0.9 + st.ph); }
      // fidget every few seconds
      st.ft -= 1 / 60; if (st.ft <= 0) { st.fid = 0.6; st.ft = 4 + Math.random() * 5; }
      if (st.fid > 0) { st.fid -= 1 / 60; s.skew = (s.skew || 0) + Math.sin(st.fid * 20) * 0.025; }
      // nod when you walk up
      const near = d < 2.3; if (near && !st.was) { st.nod = 0.7; snd('s33_nod', 0.35, 1.5); cnt('npcNod'); } st.was = near ? 1 : 0;
      if (st.nod > 0) { st.nod -= 1 / 60; const k = Math.sin(Math.PI * (1 - st.nod / 0.7)); s.h *= 1 - 0.05 * k; s.z -= 0.03 * k * s.h; }
      cnt('npcCharm');
    }
  }
  if (K.npc) poll(() => {
    if (typeof altarBuy !== 'function') return false;
    const _ab = altarBuy; altarBuy = function () { const before = typeof SAVE !== 'undefined' ? SAVE.shards : 0; const r = _ab.apply(this, arguments); try { if (SAVE.shards < before) { M.bow = now(); snd('s33_nod', 0.5, 0.5); cnt('buyBow'); } } catch (e) { } return r; }; cp(_ab, altarBuy);
    return true;
  }, 3000);

  // ---------------------------------------------------------------- enemy personality
  const alertOf = ty => { ty = String(ty || ''); return /wolf|hound|bat|garg|spider|rat|beast|cerber|boar|bear|serpent|worm/.test(ty) ? 's33_alert_beast' : /imp|ghoul|witch|demon|goblin|jester/.test(ty) ? 's33_taunt' : 's33_alert_bone'; };
  let tauntT = 0;
  function enemyTick() {
    if (!K.enemy || typeof G === 'undefined' || !G.enemies || G.state !== 'play' || hub()) return;
    const t = now();
    for (const e of G.enemies) {
      if (e.d && e.d.boss) continue;
      if (e.alive && e.awake && !e._s33aw) { e._s33aw = 1; if (!e.hidden) { e._s33al = t; cnt('alert'); if (Math.hypot(e.x - P.x, e.y - P.y) < 11) snd(alertOf(e.type), 0.28, 0.8); } }
      if (e.alive && e._s33hp != null && e.hp < e._s33hp - 0.01) { e._s33fl = t; e._s33fk = (e._s33fk == null ? (Math.random() * 3) | 0 : (e._s33fk + 1 + ((Math.random() * 2) | 0)) % 3); cnt('flinch' + e._s33fk); }
      e._s33hp = e.hp;
      if (e.alive && e.awake && t - tauntT > 9 && Math.random() < 0.004 && Math.hypot(e.x - P.x, e.y - P.y) < 7 && !(e._s33fl && t - e._s33fl < 1)) { tauntT = t; e._s33ta = t; cnt('taunt'); snd(alertOf(e.type) === 's33_alert_beast' ? 's33_alert_beast' : 's33_taunt', 0.22, 4); }
      if (!e.alive && e._s33aw && !e._s33dd) { e._s33dd = 1; cnt('deathFl'); try { const c = typeof RGB === 'function' ? RGB(200, 170, 255) : [200, 170, 255]; for (let i = 0; i < 5; i++) addP({ k: 'mote', x: e.x, y: e.y, z: e.z + e.h * 0.5, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2, vz: 0.6 + Math.random() * 0.8, size: 0.05, col: c, life: 0.7 }); } catch (er) { } }
    }
  }
  function enemyCharm(S0) {
    if (!K.enemy || !S0 || !G.enemies || hub()) return;
    const t = now();
    for (let i = 0, n = S0.length; i < n; i++) {
      const s = S0[i];
      if (!s || s.add || s.npc || !s.ent) continue;
      const e = s.ent;
      if (e.d && e.d.boss) continue;
      if (e._s33fl && t - e._s33fl < 0.2 && e.alive) { const k = (t - e._s33fl) / 0.2, f = Math.sin(Math.PI * k);
        if (e._s33fk === 0) s.skew = (s.skew || 0) + 0.09 * f;                                   // jolt back
        else if (e._s33fk === 1) { s.h *= 1 - 0.07 * f; s.w = (s.w || 0) * (1 + 0.05 * f); }     // squash
        else s.skew = (s.skew || 0) + Math.sin(k * 26) * 0.05 * (1 - k);                         // shudder
      }
      else if (e._s33ta && t - e._s33ta < 0.9 && e.alive) { const k = (t - e._s33ta) / 0.9; s.skew = (s.skew || 0) + Math.sin(k * Math.PI * 4) * 0.045 * (1 - k); s.z += Math.abs(Math.sin(k * Math.PI * 3)) * 0.04 * (1 - k); }
      else if (e._s33al && t - e._s33al < 0.55 && e.alive) { const k = (t - e._s33al) / 0.55; s.z += Math.sin(Math.PI * k) * 0.18 * e.h; s.h *= 1 + 0.08 * Math.sin(Math.PI * k); }
      else if (e.alive && e.awake && e.state === 'chase' && !e.d.ranged) { s.skew = (s.skew || 0) + Math.sin(t * 7 + e.x) * 0.012; }
      else if (e.alive && e.state === 'idle' && e.awake) { s.skew = (s.skew || 0) + Math.sin(t * 1.3 + e.y) * 0.03; }
    }
  }
  function alertMarks(S0) {
    if (!K.enemy || !S0 || !S0.push || !G.enemies || hub()) return; const t = now();
    for (const e of G.enemies) { if (e._s33al && t - e._s33al < 0.8 && e.alive && !e.hidden) { const k = (t - e._s33al) / 0.8; S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: e.z + e.h + 0.35 + k * 0.2, w: 0.07, h: 0.26, add: true, alpha: 0.9 * (1 - k), lit: false, tint: [255, 70, 60, 1] }); S0.push({ tex: 'glow_w', x: e.x, y: e.y, z: e.z + e.h + 0.22, w: 0.07, h: 0.07, add: true, alpha: 0.9 * (1 - k), lit: false, tint: [255, 70, 60, 1] }); } }
  }

  // ---------------------------------------------------------------- player charm
  const PL = { fl: 0, lastHp: -1, heal: 0, lowT: 0 };
  if (K.player) poll(() => {
    if (typeof drawViewModel !== 'function') return false;
    const _vm = drawViewModel; let sw = 0;
    drawViewModel = function (ctx) {
      if (!ctx || !ctx.canvas || typeof P === 'undefined' || G.finisher) return _vm.apply(this, arguments);
      const t = now(), VW = ctx.canvas.width, VH = ctx.canvas.height, u = VW / 640;
      sw += (clamp(-(P.turnV || 0) * 2.2, -5, 5) - sw) * 0.08;
      let dx = sw * u + Math.sin(t * 0.83) * 0.9 * u, dy = Math.sin(t * 1.21) * 0.7 * u, rot = sw * 0.0015;
      const fk = (t - PL.fl) / 0.55; if (fk >= 0 && fk < 1) { const f = Math.sin(Math.PI * fk); dy -= 9 * u * f; rot -= 0.035 * f; }
      ctx.save(); ctx.translate(VW / 2 + dx, VH + dy); ctx.rotate(rot); ctx.translate(-VW / 2, -VH);
      try { return _vm.apply(this, arguments); } finally { ctx.restore(); cnt('vmSway'); }
    };
    cp(_vm, drawViewModel); M.vmHooked = 1; return true;
  }, 3000);
  function flourishFx(ctx) {
    const k = (now() - PL.fl) / 0.7; if (!K.player || k < 0 || k >= 1) return;
    const VW = ctx.canvas.width, VH = ctx.canvas.height, cx = VW * 0.74, cy = VH * 0.62;
    ctx.save();
    for (let i = 0; i < 7; i++) { const a = -2.3 + i * 0.32 + k * 0.9, r = VH * (0.18 + 0.1 * k); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r - k * 10, al = (1 - k) * (0.5 + 0.5 * Math.sin(i * 2.1 + k * 9)); if (al > 0.05) diamond(ctx, Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1.2, i % 2 ? '#ffe7a0' : '#fff8e0', al); }
    ctx.restore(); cnt('flourishFx');
  }
  function healFx(ctx) {
    const k = (now() - PL.heal) / 0.6; if (!K.player || k < 0 || k >= 1) return;
    const VW = ctx.canvas.width, VH = ctx.canvas.height; ctx.save(); ctx.globalAlpha = 0.16 * Math.sin(Math.PI * k); ctx.fillStyle = '#60ff9c'; ctx.fillRect(0, VH - 4, VW, 4); ctx.fillRect(0, 0, VW, 3); ctx.restore(); cnt('healHud');
  }
  function playerTick() {
    if (!K.player || typeof P === 'undefined' || typeof G === 'undefined') return;
    if (PL.lastHp >= 0 && P.hp > PL.lastHp + 0.5 && G.state === 'play') { PL.heal = now(); snd('s33_heal', 0.35, 1.0); cnt('healFx'); try { for (let i = 0; i < 8; i++) addP({ k: 'mote', x: P.x + (Math.random() - 0.5) * 0.6, y: P.y + (Math.random() - 0.5) * 0.6, z: P.z + 0.2 + Math.random() * 0.8, vx: 0, vy: 0, vz: 0.8, size: 0.05, col: typeof RGB === 'function' ? RGB(120, 255, 160) : [120, 255, 160], life: 0.8 }); } catch (e) { } }
    PL.lastHp = P.hp;
  }
  // pickup / reforge flourish: watch the sword key change
  let lastW = null;
  function flourishTick() {
    if (!K.player || typeof P === 'undefined' || !P.wpn) return;
    const w = P.wpn.sword + '|' + P.wpn.whip + '|' + (P.s32 ? P.s32.mat : '');
    if (lastW !== null && w !== lastW && typeof RUN !== 'undefined' && RUN.on) { PL.fl = now(); snd('s33_flourish', 0.45, 0.5); cnt('flourish'); }
    lastW = w;
  }

  // ---------------------------------------------------------------- hooks: sprites, HUD, menus
  poll(() => {
    if (typeof collectSprites !== 'function' || typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.glow_w) return false;
    const _cs = collectSprites;
    collectSprites = function () {
      const S0 = _cs.apply(this, arguments);
      try { guideTick(); playerTick(); flourishTick(); enemyTick(); guideSprites(S0); npcSprites(S0); enemyCharm(S0); alertMarks(S0);
        if (K.npc && M.bow && now() - M.bow < 0.8 && S0 && hub()) { for (const s of S0) if (s && s.tex && String(s.tex).indexOf('s_m20_') === 0 && !s.add && Math.hypot(s.x - P.x, s.y - P.y) < 6) { const k = (now() - M.bow) / 0.8; s.h *= 1 - 0.06 * Math.sin(Math.PI * k); } }
      } catch (e) { fail('cs', e); }
      return S0;
    };
    cp(_cs, collectSprites); M.csHooked = 1; return true;
  }, 2000);

  // ---------------------------------------------------------------- fndS33a: screen-space guide overlay (projected with the frame camera, occluded by walls via ZB)
  let CAM = null;
  function projS(x, y, z) {
    const c = CAM; if (!c) return null; const dx = Math.cos(c.ang), dy = Math.sin(c.ang), rx = x - c.x, ry = y - c.y;
    const depth = rx * dx + ry * dy; if (depth < 0.3) return null; const lat = -rx * dy + ry * dx, sc = PROJ / depth;
    return { x: W / 2 + lat * sc, y: H / 2 + c.pitch - (z - c.eye) * sc, d: depth, s: sc };
  }
  // visibility: 2D line of sight from the player through open cells (ZB can't be used: floors / ceilings write their distance into it)
  function losOK(x, y) {
    try { const d = Math.hypot(x - P.x, y - P.y), n = Math.ceil(d * 5); for (let i = 1; i < n; i++) { const t = i / n, sx = P.x + (x - P.x) * t, sy = P.y + (y - P.y) * t; const c = cellAt(sx, sy); if (c < 0) return false; if (SOLID[c] === 1 && Math.hypot(sx - x, sy - y) > 0.8) return false; } return true; } catch (e) { return true; }
  }
  function visible(p, x, y) { return losOK(x, y); }
  const fz = (x, y) => { const f = typeof floorAt === 'function' ? floorAt(x, y) : 0; return f > 50 ? 0 : f; };
  function diamond(ctx, x, y, r, col, a) { ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#0a0410'; ctx.beginPath(); ctx.moveTo(x, y - r - 1); ctx.lineTo(x + r + 1, y); ctx.lineTo(x, y + r + 1); ctx.lineTo(x - r - 1, y); ctx.closePath(); ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); }
  function guideOverlay(ctx) {
    if (!K.guide || !CAM || !playing() || !GD.goal) return;
    const goal = GD.goal, t = now(), boost = GD.nudge ? 1.5 : 1;
    const col = goal.kind === 'altar' ? '#ffd070' : goal.kind === 'descent' ? '#8cffb4' : goal.open ? '#ffd27a' : '#a0ffc8';
    ctx.save();
    // path wisps: small glowing diamonds floating above the floor along the walkable route, drifting toward the goal
    const showPath = hub() || !GD.seenGate || GD.nudge;
    if (showPath && GD.path.length > 2) {
      const pts = [[P.x, P.y]]; for (const c of GD.path) pts.push([(c % MW) + 0.5, ((c / MW) | 0) + 0.5]);
      const N = Math.min(pts.length - 1, 16), ph = (t * 1.6) % 1;
      for (let j = 0; j < N; j++) {
        const f = j + ph; if (f < 0.6) continue; const i0 = Math.min(pts.length - 2, Math.floor(f)), k = f - i0;
        const x = pts[i0][0] + (pts[i0 + 1][0] - pts[i0][0]) * k, y = pts[i0][1] + (pts[i0 + 1][1] - pts[i0][1]) * k;
        if (Math.hypot(goal.x - x, goal.y - y) < 1.1) continue;
        const p = projS(x, y, fz(x, y) + 0.32 + 0.07 * Math.sin(t * 3 - j)); if (!p || !visible(p, x, y)) continue;
        const a = clamp(Math.min(1, (f - 0.6) / 1.2) * (1 - j / (N + 3)) * 0.85 * boost, 0, 0.9) * clamp(p.d / 1.5, 0.3, 1);
        diamond(ctx, Math.round(p.x), Math.round(p.y), Math.max(1.2, Math.min(3.2, 0.07 * p.s)), hub() && goal.kind === 'altar' ? '#ffe0a0' : col, a);
      }
      cnt('pathDraw');
    }
    // goal marker: a bobbing diamond over the goal with a soft glow, plus its name
    const near = Math.hypot(goal.x - P.x, goal.y - P.y);
    if (near > 1.4) {
      const zb = fz(goal.x, goal.y), bob = 0.08 * Math.sin(t * 2.6);
      const p = projS(goal.x, goal.y, zb + 1.55 + bob);
      M.dbg = { near, zb, p, cam: CAM && [CAM.x, CAM.y, CAM.ang, CAM.eye, CAM.pitch], vis: p ? visible(p) : null, EW, EH };
      if (p && p.x > -20 && p.x < W + 20 && visible(p, goal.x, goal.y)) {
        const pu = 0.5 + 0.5 * Math.sin(t * 2.6), a = clamp((0.75 + 0.2 * pu) * boost, 0, 1);
        const r = Math.max(2.5, Math.min(6, 0.11 * p.s));
        const g0 = projS(goal.x, goal.y, zb + 0.05);
        if (g0 && visible(g0, goal.x, goal.y)) { ctx.globalAlpha = 0.35 + 0.2 * pu; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(g0.x, g0.y, Math.max(3, 0.55 * g0.s), Math.max(1.2, 0.2 * g0.s), 0, 0, Math.PI * 2); ctx.stroke(); }
        diamond(ctx, Math.round(p.x), Math.round(p.y), r, col, a);
        ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#fff8e0'; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
        if (p.d < 16) { ctx.globalAlpha = 0.85; text(ctx, goal.kind === 'altar' ? 'ALTAR' : goal.kind === 'descent' ? 'THE DESCENT' : goal.open ? 'THE WAY ON' : 'BOSS GATE', Math.round(p.x), Math.round(p.y - r - 10), col, 'center', 0.6); }
        cnt('markerDraw');
      }
    }
    ctx.restore();
  }
  // HUD overlay: hints, edge chevrons, nudge line, menu highlight + controls, low-HP pulse
  function hud(ctx, cam) {
    CAM = cam || CAM;
    try {
      guideOverlay(ctx);
      const st = G.state;
      if (playing() && GD.goal) {
        const g = GD.goal;
        if (hub() || GD.nudge || !GD.seenGate) edgeChevron(ctx, g.x, g.y, g.kind === 'altar' ? '#ffd070' : '#a0ffd0', hub() ? g.label : (GD.nudge ? g.label : ''));
        if (K.idle && GD.nudge && GD.lost < 40) { const VW = ctx.canvas.width, VH = ctx.canvas.height; ctx.save(); ctx.globalAlpha = 0.85; text(ctx, hub() ? ('FOLLOW THE WISPS TO ' + g.label) : 'LOST? FOLLOW THE WISPS TO THE BOSS GATE', VW / 2, VH - 62, '#a0ffd0', 'center', 0.7); ctx.restore(); }
      }
      drawHint(ctx); if (st === 'play') { flourishFx(ctx); healFx(ctx); }
      if (K.player && P.hp > 0 && P.maxhp && P.hp / P.maxhp < 0.3 && st === 'play') { const b = Math.pow(Math.max(0, Math.sin(now() * 5.2)), 6); if (b > 0.02) { const VW = ctx.canvas.width, VH = ctx.canvas.height; ctx.save(); ctx.globalAlpha = 0.22 * b; ctx.fillStyle = '#a00018'; ctx.fillRect(0, 0, VW, 6); ctx.fillRect(0, VH - 6, VW, 6); ctx.fillRect(0, 0, 6, VH); ctx.fillRect(VW - 6, 0, 6, VH); ctx.restore(); } }
    } catch (e) { fail('hud', e); }
  }
  poll(() => {
    if (typeof drawHUD !== 'function') return false;
    const _h = drawHUD; drawHUD = function (ctx) { const r = _h.apply(this, arguments); hud(ctx, arguments[1]); return r; }; cp(_h, drawHUD); M.hudHooked = 1; return true;
  }, 2200);

  // clearer selection highlight: gold frame + corner ticks around the selected row, drawn on the screen canvas after the frame (title, pause, altar)
  function box(ctx, x, y, w, h, pu) {
    ctx.save(); ctx.globalAlpha = 0.16 + 0.08 * pu; ctx.fillStyle = '#ffd070'; ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 0.75 + 0.25 * pu; ctx.strokeStyle = '#ffe080'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = '#fff4c0'; const t = 3;
    for (const [cx0, cy0, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.fillRect(sx > 0 ? cx0 : cx0 - t, sy > 0 ? cy0 : cy0 - 1, t, 1); ctx.fillRect(sx > 0 ? cx0 : cx0 - 1, sy > 0 ? cy0 : cy0 - t, 1, t); }
    ctx.restore();
  }
  function menuOverlay(ctx) {
    try {
      if (typeof G === 'undefined' || (window.OPT && OPT.open)) return;
      const t = now(), pu = 0.6 + 0.4 * Math.sin(t * 4), st = G.state;
      if (st === 'title' && window.M12 && M12.TM && M12.MENU && !M12.TM.hide) {
        const TM = M12.TM; if (TM.ctrl) return;
        const i = TM.sel | 0, y = TM.y0 + i * TM.rh;
        if (K.menu) { box(ctx, 222, y - 3, 136, 13, pu); cnt('menuHi'); }
        if (K.hint) { const n = M12.MENU.filter(m => m).length, yb = TM.y0 + n * TM.rh + 6; const pad = G.inputMode === 'pad';
          if (i === 0 && M12.mode && !(TM.msgT > 0)) { ctx.save(); ctx.globalAlpha = 0.95; text(ctx, pad ? 'D-PAD choose   A select' : 'UP/DOWN choose   ENTER select', 290, yb + 10, '#e8d8a0', 'center'); ctx.restore(); cnt('menuCtl'); } }
      } else if (G.paused && st === 'play' && !G.pmHide && !(window.FNDS49 && FNDS49.ledgerOpen)) {
        const padPg = G.pmPage === 'pad', TFX = !!(window.M21X && M21X.textfix), L = pmList(), fy = padPg ? (TFX ? 6 : 30) : Math.max(20, 48 - Math.max(0, L.length - 6) * 7), fh = padPg ? (TFX ? H - 12 : 210) : Math.min(H - fy - 24, 168 + Math.max(0, L.length - 6) * 14), stepY = padPg ? (TFX ? Math.min(16, Math.floor((fh - 36 - 36) / Math.max(1, L.length))) : 16) : Math.min(15, Math.floor((fh - 68) / Math.max(1, L.length)));
        const yy = fy + 36 + (G.pmSel || 0) * stepY;
        if (K.menu) { box(ctx, W / 2 - 119, yy - 4, 238, 14, pu); cnt('pauseHi'); }
      } else if (st === 'altar' && typeof ALTARUI !== 'undefined') {
        const fx = 22, fy = 6, fw = W - 44;
        if (window.M31 && M31.AG && M31.AG.show) { const y = fy + 66 + (M31.AG.sel | 0) * 36; if (K.menu) { box(ctx, fx + 19, y - 4, fw - 38, 32, pu); cnt('altarHi'); } }
        else if (window.AG31 && AG31.show) { }
        else { const L = altarList(), top = ALTARUI.top || 0, i = ALTARUI.sel | 0; if (i >= top && i < top + 8) { const y = fy + 44 + (i - top) * 16; if (K.menu) { box(ctx, fx + 9, y - 3, fw - 18, 17, pu); cnt('altarHi'); } } }
        if (K.hint && !seen('altar')) { hint('altar'); }
      }
    } catch (e) { fail('menu', e); }
  }
  M.menuOverlay = menuOverlay;
  poll(() => {
    if (typeof render !== 'function' || typeof sctx === 'undefined') return false;
    const _r = render; render = function () { const r = _r.apply(this, arguments); try { sctx.save(); sctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); menuOverlay(sctx); if (G.state === 'altar' && hintCur && hintCur.k === 'altar') { } sctx.restore(); } catch (e) { fail('r', e); } return r; }; cp(_r, render); M.rHooked = 1; return true;
  }, 2600);
  poll(() => {
    if (typeof drawTitle === 'function') { const _t = drawTitle; drawTitle = function (ctx) { const r = _t.apply(this, arguments); menuOverlay(ctx); return r; }; cp(_t, drawTitle); M.titleHooked = 1; return true; }
    return false;
  }, 2400);
})();
